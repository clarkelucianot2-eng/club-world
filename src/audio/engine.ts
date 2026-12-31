import { resolveLoop } from './clubs';
import type {
  CustomPattern,
  FxState,
  LoopDefinition,
  ScratchSampleId,
  StepEvent,
  SynthInstrument,
  TimelineClip,
  TrackState,
} from '../types';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createNoiseBuffer(ctx: BaseAudioContext, seconds = 1.5): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function createReverbImpulse(ctx: BaseAudioContext, duration = 2.0, decay = 2.6): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * duration);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      channelData[i] = (Math.random() * 2 - 1) * env;
    }
  }
  return impulse;
}

function makeSoftClipCurve(amount = 24): Float32Array<ArrayBuffer> {
  const n = 256;
  const buffer = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buffer);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

export interface EngineStateSnapshot {
  bpm: number;
  transpose: number;
  bars: number;
  loopStartBar: number;
  loopEndBar: number;
  clips: TimelineClip[];
  userLoops: LoopDefinition[];
  trackStates: TrackState[];
  fxState: FxState;
  customPattern: CustomPattern;
  loopEnabled: boolean;
}

export type LiveFxPadId = 'stutter' | 'brake' | 'filterDrop' | 'siren' | 'riser' | 'scratch';

class ClubWorldAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private distCurve: Float32Array<ArrayBuffer> = makeSoftClipCurve(24);

  // Master graph nodes
  private preMasterGain: GainNode | null = null;
  private deckAGain: GainNode | null = null;
  private deckBGain: GainNode | null = null;
  private transformerGain: GainNode | null = null;
  private djFilter: BiquadFilterNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private stutterGate: GainNode | null = null;

  // Scratch Deck state
  private scratchBuffers: Partial<Record<ScratchSampleId, AudioBuffer>> = {};
  private activeScratchSample: ScratchSampleId = 'freshVocal';
  private crossfader = 0; // -1 Deck A only, 0 both, +1 Deck B only
  private lastScrubTime = 0;

  // Transport state
  private isPlaying = false;
  private currentStep = 0;
  private displayStep = 0;
  private nextStepTime = 0;
  private scheduledSteps: { step: number; time: number; dur: number }[] = [];
  private energyBins = new Uint8Array(64);
  private timerId: number | null = null;
  private previewTimerId: number | null = null;
  private previewLoopId: string | null = null;
  private previewStep = 0;
  private activeStutter = false;
  private activeFilterDrop = false;

  private state: EngineStateSnapshot = {
    bpm: 113,
    transpose: 0,
    bars: 16,
    loopStartBar: 0,
    loopEndBar: 16,
    clips: [],
    userLoops: [],
    trackStates: [],
    fxState: { filter: 0, resonance: 0.25, reverb: 0.18, delay: 0.12, masterGain: 0.9 },
    customPattern: {
      enabled: false,
      name: 'Custom Groove',
      kick: new Array(16).fill(false),
      snare: new Array(16).fill(false),
      hat: new Array(16).fill(false),
      logdrum: new Array(16).fill(false),
      logdrumNotes: new Array(16).fill(41),
    },
    loopEnabled: true,
  };

  private onStepListeners = new Set<(step: number, totalSteps: number) => void>();
  private onTrackActivityListeners = new Set<(tracks: Set<number>) => void>();

  public subscribeStep(cb: (step: number, totalSteps: number) => void): () => void {
    this.onStepListeners.add(cb);
    return () => this.onStepListeners.delete(cb);
  }

  public subscribeTrackActivity(cb: (tracks: Set<number>) => void): () => void {
    this.onTrackActivityListeners.add(cb);
    return () => this.onTrackActivityListeners.delete(cb);
  }

  public updateState(partial: Partial<EngineStateSnapshot>): void {
    this.state = { ...this.state, ...partial };
    this.applyMasterFx();
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  public getCurrentStep(): number {
    return this.displayStep;
  }

  /** Smooth 60fps audio-clock interpolated playhead position in bars (0 .. state.bars) */
  public getContinuousPlayheadBar(): number {
    if (!this.isPlaying || !this.ctx || this.scheduledSteps.length === 0) {
      return this.displayStep / 16;
    }
    const now = this.ctx.currentTime;
    let active: { step: number; time: number; dur: number } | null = null;
    for (let i = this.scheduledSteps.length - 1; i >= 0; i--) {
      if (this.scheduledSteps[i].time <= now) {
        active = this.scheduledSteps[i];
        break;
      }
    }
    if (!active) {
      return this.displayStep / 16;
    }
    const frac = Math.max(0, Math.min(0.999, (now - active.time) / active.dur));
    return (active.step + frac) / 16;
  }

  /** Returns normalized bass/mid/overall audio energy (0..1) for reactive visuals */
  public getAudioEnergy(): { overall: number; bass: number; mid: number; high: number } {
    if (!this.analyser || (!this.isPlaying && !this.previewLoopId)) {
      return { overall: 0, bass: 0, mid: 0, high: 0 };
    }
    this.analyser.getByteFrequencyData(this.energyBins);
    let bass = 0;
    let mid = 0;
    let high = 0;
    for (let i = 0; i < 8; i++) bass += this.energyBins[i];
    for (let i = 8; i < 24; i++) mid += this.energyBins[i];
    for (let i = 24; i < 48; i++) high += this.energyBins[i];
    bass /= 8 * 255;
    mid /= 16 * 255;
    high /= 24 * 255;
    const overall = Math.min(1, bass * 0.5 + mid * 0.35 + high * 0.15);
    return { overall, bass, mid, high };
  }

  public seekToBar(bar: number): void {
    const clamped = Math.max(0, Math.min(this.state.bars - 0.25, bar));
    const step = Math.round(clamped * 16);
    this.currentStep = step;
    this.displayStep = step;
    this.scheduledSteps = [];
    if (this.isPlaying && this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.025;
    }
    this.emitStep();
  }

  public seekByBars(deltaBars: number): void {
    const currBar = this.getContinuousPlayheadBar();
    const target = Math.max(0, Math.min(this.state.bars - 1, Math.floor(currBar + deltaBars)));
    this.seekToBar(target);
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.noiseBuffer = createNoiseBuffer(this.ctx, 1.5);

      this.preMasterGain = this.ctx.createGain();
      this.preMasterGain.gain.value = 0.85;

      this.deckAGain = this.ctx.createGain();
      this.deckAGain.gain.value = 1;

      this.deckBGain = this.ctx.createGain();
      this.deckBGain.gain.value = 1;

      this.transformerGain = this.ctx.createGain();
      this.transformerGain.gain.value = 1;

      this.stutterGate = this.ctx.createGain();
      this.stutterGate.gain.value = 1;

      this.djFilter = this.ctx.createBiquadFilter();
      this.djFilter.type = 'lowpass';
      this.djFilter.frequency.value = 20000;
      this.djFilter.Q.value = 1;

      this.reverbConvolver = this.ctx.createConvolver();
      this.reverbConvolver.buffer = createReverbImpulse(this.ctx, 1.9, 2.5);
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.18;

      this.delayNode = this.ctx.createDelay(2.0);
      this.delayNode.delayTime.value = 0.375;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.36;
      this.delaySend = this.ctx.createGain();
      this.delaySend.gain.value = 0.12;

      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 3200;

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 14;
      this.compressor.ratio.value = 5;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.16;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.78;

      // Routing
      this.preMasterGain.connect(this.deckAGain);
      this.deckAGain.connect(this.stutterGate);
      this.deckBGain.connect(this.transformerGain);
      this.transformerGain.connect(this.stutterGate);

      this.stutterGate.connect(this.djFilter);
      this.djFilter.connect(this.compressor);

      // Sends
      this.djFilter.connect(this.reverbSend);
      this.reverbSend.connect(this.reverbConvolver);
      this.reverbConvolver.connect(this.compressor);

      this.djFilter.connect(this.delaySend);
      this.delaySend.connect(this.delayNode);
      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.compressor);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.applyMasterFx();
      this.setDeckCrossfader(this.crossfader);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private applyMasterFx(): void {
    if (
      !this.ctx ||
      !this.djFilter ||
      !this.reverbSend ||
      !this.delaySend ||
      !this.delayNode ||
      !this.masterGain
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    const fx = this.state.fxState;
    const filterVal = this.activeFilterDrop ? -0.78 : fx.filter;

    if (Math.abs(filterVal) < 0.04) {
      this.djFilter.type = 'lowpass';
      this.djFilter.frequency.setTargetAtTime(20000, now, 0.03);
      this.djFilter.Q.setTargetAtTime(0.7, now, 0.03);
    } else if (filterVal < 0) {
      this.djFilter.type = 'lowpass';
      const freq = 180 * Math.pow(95, 1 + filterVal);
      this.djFilter.frequency.setTargetAtTime(Math.max(140, Math.min(18000, freq)), now, 0.025);
      this.djFilter.Q.setTargetAtTime(1 + fx.resonance * 10, now, 0.03);
    } else {
      this.djFilter.type = 'highpass';
      const freq = 60 * Math.pow(85, filterVal);
      this.djFilter.frequency.setTargetAtTime(Math.max(50, Math.min(6000, freq)), now, 0.025);
      this.djFilter.Q.setTargetAtTime(1 + fx.resonance * 8, now, 0.03);
    }

    this.reverbSend.gain.setTargetAtTime(fx.reverb * 0.72, now, 0.03);
    this.delaySend.gain.setTargetAtTime(fx.delay * 0.6, now, 0.03);
    const dottedEighth = (60 / this.state.bpm) * 0.75;
    this.delayNode.delayTime.setTargetAtTime(Math.min(1.5, Math.max(0.1, dottedEighth)), now, 0.05);
    this.masterGain.gain.setTargetAtTime(fx.masterGain, now, 0.025);
  }

  public start(): void {
    this.stopPreview();
    const ctx = this.ensureContext();
    if (this.isPlaying) return;
    this.isPlaying = true;
    const loopStartStep = Math.round(this.state.loopStartBar * 16);
    const loopEndStep = Math.round(this.state.loopEndBar * 16);
    if (this.state.loopEnabled && (this.displayStep < loopStartStep || this.displayStep >= loopEndStep)) {
      this.currentStep = loopStartStep;
      this.displayStep = loopStartStep;
    } else {
      this.currentStep = this.displayStep;
    }
    this.scheduledSteps = [];
    this.nextStepTime = ctx.currentTime + 0.025;
    this.schedulerLoop();
  }

  public pause(): void {
    if (this.isPlaying) {
      const exactBar = this.getContinuousPlayheadBar();
      this.displayStep = Math.max(0, Math.min(this.state.bars * 16 - 1, Math.floor(exactBar * 16)));
      this.currentStep = this.displayStep;
    }
    this.isPlaying = false;
    this.scheduledSteps = [];
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.emitStep();
  }

  public stop(): void {
    this.isPlaying = false;
    this.scheduledSteps = [];
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    const resetStep = Math.round(this.state.loopStartBar * 16);
    this.currentStep = resetStep;
    this.displayStep = resetStep;
    this.emitStep();
    for (const cb of this.onTrackActivityListeners) {
      cb(new Set());
    }
  }

  public previewLoop(loopId: string): void {
    if (this.previewLoopId === loopId) {
      this.stopPreview();
      return;
    }
    this.stopPreview();
    const loopDef = resolveLoop(loopId, this.state.userLoops);
    if (!loopDef) return;
    const ctx = this.ensureContext();
    this.previewLoopId = loopId;
    this.previewStep = 0;

    const totalSteps = loopDef.bars * 16;
    const stepDur = 60 / this.state.bpm / 4;

    const tick = () => {
      if (this.previewLoopId !== loopId) return;
      const t = ctx.currentTime + 0.02;
      const swingOffset = this.previewStep % 2 === 1 ? (loopDef.swing ?? 0) * stepDur * 0.45 : 0;
      for (const ev of loopDef.events) {
        if (ev.step === this.previewStep) {
          this.triggerEvent(ctx, this.preMasterGain!, this.noiseBuffer!, ev, t + swingOffset, stepDur, 0.92, 0);
        }
      }
      this.previewStep = (this.previewStep + 1) % totalSteps;
      this.previewTimerId = window.setTimeout(tick, stepDur * 1000);
    };
    tick();
  }

  public triggerSingleEvent(ev: StepEvent, gain = 0.92): void {
    const ctx = this.ensureContext();
    const stepDur = 60 / this.state.bpm / 4;
    this.triggerEvent(ctx, this.preMasterGain!, this.noiseBuffer!, ev, ctx.currentTime + 0.01, stepDur, gain, 0);
  }

  public triggerLoopImmediate(loopDef: LoopDefinition): void {
    const ctx = this.ensureContext();
    const stepDur = 60 / this.state.bpm / 4;
    const startT = ctx.currentTime + 0.01;
    const limit = Math.min(16, loopDef.bars * 16);
    for (const ev of loopDef.events) {
      if (ev.step < limit) {
        const swingOffset = ev.step % 2 === 1 ? (loopDef.swing ?? 0) * stepDur * 0.45 : 0;
        this.triggerEvent(
          ctx,
          this.preMasterGain!,
          this.noiseBuffer!,
          ev,
          startT + ev.step * stepDur + swingOffset,
          stepDur,
          0.88,
          0,
        );
      }
    }
  }

  public stopPreview(): void {
    this.previewLoopId = null;
    if (this.previewTimerId !== null) {
      window.clearTimeout(this.previewTimerId);
      this.previewTimerId = null;
    }
  }

  public getPreviewLoopId(): string | null {
    return this.previewLoopId;
  }

  // ==================== SCRATCH TURNTABLE ENGINE ====================
  public setScratchSample(sampleId: ScratchSampleId): void {
    this.activeScratchSample = sampleId;
  }

  public setDeckCrossfader(val: number): void {
    this.crossfader = Math.max(-1, Math.min(1, val));
    if (!this.ctx || !this.deckAGain || !this.deckBGain) return;
    const now = this.ctx.currentTime;
    // Equal-power-like DJ curve: full both in center
    const gainA = this.crossfader <= 0 ? 1 : Math.max(0, 1 - this.crossfader);
    const gainB = this.crossfader >= 0 ? 1 : Math.max(0, 1 + this.crossfader);
    this.deckAGain.gain.setTargetAtTime(gainA, now, 0.015);
    this.deckBGain.gain.setTargetAtTime(gainB, now, 0.015);
  }

  public setTransformerGate(cut: boolean): void {
    const ctx = this.ensureContext();
    if (!this.transformerGain) return;
    this.transformerGain.gain.setTargetAtTime(cut ? 0.0 : 1.0, ctx.currentTime, 0.004);
  }

  private getOrRenderScratchBuffer(sampleId: ScratchSampleId): AudioBuffer {
    const ctx = this.ensureContext();
    if (this.scratchBuffers[sampleId]) return this.scratchBuffers[sampleId]!;

    const sampleRate = ctx.sampleRate;
    const duration = 0.65;
    const buf = ctx.createBuffer(1, Math.floor(sampleRate * duration), sampleRate);
    const d = buf.getChannelData(0);

    for (let i = 0; i < d.length; i++) {
      const t = i / sampleRate;
      const env = Math.exp(-t * 3.8);
      if (sampleId === 'freshVocal') {
        const formant1 = Math.sin(2 * Math.PI * (340 + 480 * Math.exp(-t * 9)) * t);
        const formant2 = Math.sin(2 * Math.PI * (1200 + 600 * Math.sin(t * 14)) * t) * 0.45;
        const grit = (Math.random() * 2 - 1) * 0.14;
        d[i] = (formant1 * 0.65 + formant2 + grit) * env;
      } else if (sampleId === 'brassHit') {
        const f = 220;
        const saw =
          ((t * f) % 1) * 2 -
          1 +
          (((t * f * 1.25) % 1) * 2 - 1) * 0.6 +
          (((t * f * 1.5) % 1) * 2 - 1) * 0.6;
        d[i] = Math.tanh(saw * 0.55) * env * 0.9;
      } else if (sampleId === 'logHit') {
        const pitch = 110 + 180 * Math.exp(-t * 24);
        d[i] = Math.tanh(Math.sin(2 * Math.PI * pitch * t) * 2.1) * Math.exp(-t * 4.5);
      } else if (sampleId === 'raveHoover') {
        const p = 180 + 220 * t;
        d[i] = Math.tanh((((t * p) % 1) * 2 - 1 + ((t * p * 1.02) % 1) * 2 - 1) * 0.55) * env;
      } else if (sampleId === 'dubSiren') {
        const f = 620 + Math.sin(t * 22) * 240;
        d[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 2.2) * 0.65;
      } else {
        const pitch = 160 * Math.exp(-t * 6.5) + 42;
        d[i] = Math.sin(2 * Math.PI * pitch * t) * Math.exp(-t * 3.1) * 0.95;
      }
    }

    this.scratchBuffers[sampleId] = buf;
    return buf;
  }

  public scrubScratch(angularVelocity: number): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    if (now - this.lastScrubTime < 0.022) return;
    this.lastScrubTime = now;

    const absVel = Math.min(3.2, Math.abs(angularVelocity));
    if (absVel < 0.06) return;

    const rawBuf = this.getOrRenderScratchBuffer(this.activeScratchSample);
    const reverse = angularVelocity < 0;

    // Create grain buffer (reversed on back-spin)
    let playBuf = rawBuf;
    if (reverse) {
      playBuf = ctx.createBuffer(1, rawBuf.length, rawBuf.sampleRate);
      const srcData = rawBuf.getChannelData(0);
      const dstData = playBuf.getChannelData(0);
      for (let i = 0; i < srcData.length; i++) {
        dstData[i] = srcData[srcData.length - 1 - i];
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = playBuf;
    src.playbackRate.value = Math.max(0.45, Math.min(2.6, 0.55 + absVel * 0.85));

    const bp = ctx.createBiquadFilter();
    bp.type = 'lowpass';
    bp.frequency.value = Math.min(7200, 950 + absVel * 2200);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(Math.min(0.95, 0.35 + absVel * 0.28), now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.deckBGain!);
    src.start(now, reverse ? 0.08 : 0.0, 0.16);
  }

  public triggerLiveFx(pad: LiveFxPadId, active: boolean): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const stepDur = 60 / this.state.bpm / 4;

    if (pad === 'stutter') {
      this.activeStutter = active;
      if (this.stutterGate) {
        this.stutterGate.gain.cancelScheduledValues(now);
        if (!active) {
          this.stutterGate.gain.setTargetAtTime(1, now, 0.015);
        }
      }
      return;
    }

    if (pad === 'filterDrop') {
      this.activeFilterDrop = active;
      this.applyMasterFx();
      return;
    }

    if (!active) return;

    if (pad === 'brake' && this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.state.fxState.masterGain, now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.02, now + 0.42);
      this.masterGain.gain.setValueAtTime(this.state.fxState.masterGain, now + 0.55);
      this.triggerEvent(
        ctx,
        this.preMasterGain!,
        this.noiseBuffer!,
        { step: 0, instrument: 'vinylScratch', note: 54, velocity: 0.85, lengthSteps: 4 },
        now,
        stepDur,
        0.95,
        0,
      );
    } else if (pad === 'siren') {
      this.triggerEvent(
        ctx,
        this.preMasterGain!,
        this.noiseBuffer!,
        { step: 0, instrument: 'siren', note: 74, velocity: 0.72, lengthSteps: 6 },
        now,
        stepDur,
        0.9,
        0,
      );
    } else if (pad === 'riser') {
      this.triggerEvent(
        ctx,
        this.preMasterGain!,
        this.noiseBuffer!,
        { step: 0, instrument: 'riser', note: 62, velocity: 0.75, lengthSteps: 8 },
        now,
        stepDur,
        0.9,
        0,
      );
    } else if (pad === 'scratch') {
      this.triggerEvent(
        ctx,
        this.preMasterGain!,
        this.noiseBuffer!,
        { step: 0, instrument: 'vinylScratch', note: 62, velocity: 0.9, lengthSteps: 2 },
        now,
        stepDur,
        1.0,
        0,
      );
    }
  }

  private emitStep(): void {
    const total = this.state.bars * 16;
    for (const cb of this.onStepListeners) {
      cb(this.displayStep, total);
    }
  }

  private schedulerLoop = (): void => {
    if (!this.isPlaying || !this.ctx) return;

    const scheduleAhead = 0.14;
    const stepDur = 60 / this.state.bpm / 4;
    const totalSteps = this.state.bars * 16;
    const loopStartStep = Math.round(Math.max(0, Math.min(this.state.bars - 1, this.state.loopStartBar)) * 16);
    const loopEndStep = Math.round(
      Math.max(this.state.loopStartBar + 1, Math.min(this.state.bars, this.state.loopEndBar)) * 16,
    );

    // Prune past scheduled step records older than 0.6s
    const pruneBefore = this.ctx.currentTime - 0.6;
    while (this.scheduledSteps.length > 2 && this.scheduledSteps[0].time < pruneBefore) {
      this.scheduledSteps.shift();
    }

    while (this.nextStepTime < this.ctx.currentTime + scheduleAhead) {
      const triggeredTracks = this.scheduleStep(
        this.ctx,
        this.preMasterGain!,
        this.noiseBuffer!,
        this.currentStep,
        this.nextStepTime,
        stepDur,
      );

      if (this.activeStutter && this.stutterGate) {
        const gateVal = this.currentStep % 2 === 0 ? 1.0 : 0.08;
        this.stutterGate.gain.setValueAtTime(gateVal, this.nextStepTime);
      }

      const stepCopy = this.currentStep;
      this.scheduledSteps.push({ step: stepCopy, time: this.nextStepTime, dur: stepDur });

      const delayMs = Math.max(0, (this.nextStepTime - this.ctx.currentTime) * 1000);
      window.setTimeout(() => {
        if (this.isPlaying) {
          this.displayStep = stepCopy;
          for (const cb of this.onStepListeners) {
            cb(stepCopy, totalSteps);
          }
          for (const cb of this.onTrackActivityListeners) {
            cb(triggeredTracks);
          }
        }
      }, delayMs);

      this.nextStepTime += stepDur;
      this.currentStep++;

      if (this.state.loopEnabled && this.currentStep >= loopEndStep) {
        this.currentStep = loopStartStep;
      } else if (this.currentStep >= totalSteps) {
        if (this.state.loopEnabled) {
          this.currentStep = loopStartStep;
        } else {
          this.isPlaying = false;
          this.currentStep = 0;
          this.displayStep = 0;
          this.scheduledSteps = [];
          this.emitStep();
          return;
        }
      }
    }

    this.timerId = window.setTimeout(this.schedulerLoop, 26);
  };

  private scheduleStep(
    ctx: BaseAudioContext,
    destination: AudioNode,
    noiseBuffer: AudioBuffer,
    globalStep: number,
    time: number,
    stepDur: number,
  ): Set<number> {
    const activeTracks = new Set<number>();
    const hasSolo = this.state.trackStates.some((t) => t.solo);

    for (const clip of this.state.clips) {
      const clipStartStep = Math.round(clip.startBar * 16);
      const clipEndStep = Math.round((clip.startBar + clip.lengthBars) * 16);
      if (globalStep < clipStartStep || globalStep >= clipEndStep) {
        continue;
      }

      const track = this.state.trackStates[clip.trackIndex];
      if (track) {
        if (track.muted) continue;
        if (hasSolo && !track.solo) continue;
      }

      const loopDef = resolveLoop(clip.loopId, this.state.userLoops);
      if (!loopDef) continue;

      const loopTotalSteps = loopDef.bars * 16;
      const loopStep = (globalStep - clipStartStep) % loopTotalSteps;
      const swingOffset = loopStep % 2 === 1 ? (loopDef.swing ?? 0) * stepDur * 0.45 : 0;
      const trackGain = track ? track.gain : 0.85;
      const trackPan = track ? track.pan : 0;

      for (const ev of loopDef.events) {
        if (ev.step === loopStep) {
          this.triggerEvent(
            ctx,
            destination,
            noiseBuffer,
            ev,
            time + swingOffset,
            stepDur,
            trackGain,
            trackPan,
          );
          activeTracks.add(clip.trackIndex);
        }
      }
    }

    // Legacy custom pattern overlay (kept for backwards mix compatibility)
    const cp = this.state.customPattern;
    if (cp.enabled) {
      const stepInBar = globalStep % 16;
      if (cp.kick[stepInBar]) {
        this.triggerEvent(ctx, destination, noiseBuffer, { step: stepInBar, instrument: 'kick909', velocity: 0.9 }, time, stepDur, 0.9, 0);
      }
      if (cp.snare[stepInBar]) {
        this.triggerEvent(ctx, destination, noiseBuffer, { step: stepInBar, instrument: 'snare', velocity: 0.85 }, time, stepDur, 0.85, 0);
      }
      if (cp.hat[stepInBar]) {
        this.triggerEvent(ctx, destination, noiseBuffer, { step: stepInBar, instrument: 'hatClosed', velocity: 0.65 }, time, stepDur, 0.8, 0.1);
      }
      if (cp.logdrum[stepInBar]) {
        this.triggerEvent(
          ctx,
          destination,
          noiseBuffer,
          { step: stepInBar, instrument: 'logdrum', note: cp.logdrumNotes[stepInBar] ?? 41, velocity: 0.9, lengthSteps: 2 },
          time,
          stepDur,
          0.9,
          0,
        );
      }
    }

    return activeTracks;
  }

  public async exportWav(): Promise<Blob> {
    const sampleRate = 44100;
    const stepDur = 60 / this.state.bpm / 4;
    const totalSteps = this.state.bars * 16;
    const tailSeconds = 1.6;
    const totalDuration = totalSteps * stepDur + tailSeconds;
    const offline = new OfflineAudioContext(2, Math.ceil(totalDuration * sampleRate), sampleRate);

    const noise = createNoiseBuffer(offline, 1.5);
    const preMaster = offline.createGain();
    preMaster.gain.value = 0.85;

    const filter = offline.createBiquadFilter();
    const fx = this.state.fxState;
    if (Math.abs(fx.filter) < 0.04) {
      filter.type = 'lowpass';
      filter.frequency.value = 20000;
    } else if (fx.filter < 0) {
      filter.type = 'lowpass';
      filter.frequency.value = Math.max(140, Math.min(18000, 180 * Math.pow(95, 1 + fx.filter)));
      filter.Q.value = 1 + fx.resonance * 10;
    } else {
      filter.type = 'highpass';
      filter.frequency.value = Math.max(50, Math.min(6000, 60 * Math.pow(85, fx.filter)));
      filter.Q.value = 1 + fx.resonance * 8;
    }

    const convolver = offline.createConvolver();
    convolver.buffer = createReverbImpulse(offline, 1.9, 2.5);
    const revSend = offline.createGain();
    revSend.gain.value = fx.reverb * 0.72;

    const delay = offline.createDelay(2.0);
    delay.delayTime.value = Math.min(1.5, Math.max(0.1, (60 / this.state.bpm) * 0.75));
    const fb = offline.createGain();
    fb.gain.value = 0.36;
    const delSend = offline.createGain();
    delSend.gain.value = fx.delay * 0.6;

    const comp = offline.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.ratio.value = 5;

    const master = offline.createGain();
    master.gain.value = fx.masterGain;

    preMaster.connect(filter);
    filter.connect(comp);
    filter.connect(revSend);
    revSend.connect(convolver);
    convolver.connect(comp);
    filter.connect(delSend);
    delSend.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(comp);
    comp.connect(master);
    master.connect(offline.destination);

    for (let s = 0; s < totalSteps; s++) {
      this.scheduleStep(offline, preMaster, noise, s, 0.05 + s * stepDur, stepDur);
    }

    const rendered = await offline.startRendering();
    return encodeWav(rendered);
  }

  private triggerEvent(
    ctx: BaseAudioContext,
    destination: AudioNode,
    noiseBuffer: AudioBuffer,
    ev: StepEvent,
    time: number,
    stepDur: number,
    trackGain: number,
    trackPan: number,
  ): void {
    const vel = (ev.velocity ?? 0.8) * trackGain;
    if (vel <= 0.002) return;

    const dur = Math.max(0.05, (ev.lengthSteps ?? 1) * stepDur);
    const transpose = this.state.transpose;
    const note = ev.note !== undefined ? ev.note + transpose : 60;
    const slideTo = ev.slideTo !== undefined ? ev.slideTo + transpose : undefined;

    let outNode: AudioNode = destination;
    if (Math.abs(trackPan) > 0.02 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, trackPan)), time);
      panner.connect(destination);
      outNode = panner;
    }

    const inst: SynthInstrument = ev.instrument;

    switch (inst) {
      case 'kick909':
      case 'kick808':
      case 'kickBoom':
      case 'kickGqom': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startF = inst === 'kick909' ? 165 : inst === 'kickGqom' ? 148 : inst === 'kickBoom' ? 128 : 150;
        const endF = inst === 'kick808' ? 38 : inst === 'kickGqom' ? 46 : 44;
        const decay = inst === 'kick808' ? 0.42 : inst === 'kickGqom' ? 0.28 : 0.24;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(startF, time);
        osc.frequency.exponentialRampToValueAtTime(endF, time + 0.065);
        gain.gain.setValueAtTime(vel * 0.95, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + decay);

        if (inst === 'kickGqom' || inst === 'kick909') {
          const shaper = ctx.createWaveShaper();
          shaper.curve = this.distCurve;
          osc.connect(shaper);
          shaper.connect(gain);
        } else {
          osc.connect(gain);
        }
        gain.connect(outNode);
        osc.start(time);
        osc.stop(time + decay + 0.02);
        return;
      }

      case 'logdrum': {
        const baseFreq = midiToFreq(note);
        const body = ctx.createOscillator();
        const bodyGain = ctx.createGain();
        body.type = 'sine';
        body.frequency.setValueAtTime(baseFreq * 2.4, time);
        body.frequency.exponentialRampToValueAtTime(baseFreq, time + 0.042);

        const knock = ctx.createOscillator();
        const knockGain = ctx.createGain();
        knock.type = 'triangle';
        knock.frequency.setValueAtTime(baseFreq * 5.2, time);
        knock.frequency.exponentialRampToValueAtTime(baseFreq * 1.4, time + 0.022);
        knockGain.gain.setValueAtTime(vel * 0.42, time);
        knockGain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

        const shaper = ctx.createWaveShaper();
        shaper.curve = this.distCurve;
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(750, time);
        lpf.frequency.exponentialRampToValueAtTime(220, time + 0.24);

        const decay = Math.max(0.24, dur * 1.15);
        bodyGain.gain.setValueAtTime(0.001, time);
        bodyGain.gain.linearRampToValueAtTime(vel * 0.88, time + 0.006);
        bodyGain.gain.exponentialRampToValueAtTime(0.001, time + decay);

        body.connect(shaper);
        knock.connect(knockGain);
        knockGain.connect(shaper);
        shaper.connect(lpf);
        lpf.connect(bodyGain);
        bodyGain.connect(outNode);

        body.start(time);
        knock.start(time);
        body.stop(time + decay + 0.03);
        knock.stop(time + 0.06);
        return;
      }

      case 'snare': {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1950, time);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(vel * 0.52, time);
        ng.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(outNode);
        src.start(time);
        src.stop(time + 0.18);

        const tone = ctx.createOscillator();
        const tg = ctx.createGain();
        tone.type = 'triangle';
        tone.frequency.setValueAtTime(215, time);
        tone.frequency.exponentialRampToValueAtTime(120, time + 0.07);
        tg.gain.setValueAtTime(vel * 0.45, time);
        tg.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
        tone.connect(tg);
        tg.connect(outNode);
        tone.start(time);
        tone.stop(time + 0.12);
        return;
      }

      case 'clap': {
        for (let burst = 0; burst < 3; burst++) {
          const offset = burst * 0.011;
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(1350, time + offset);
          bp.Q.value = 1.6;
          const g = ctx.createGain();
          g.gain.setValueAtTime(vel * (burst === 2 ? 0.52 : 0.34), time + offset);
          g.gain.exponentialRampToValueAtTime(0.001, time + offset + (burst === 2 ? 0.16 : 0.035));
          src.connect(bp);
          bp.connect(g);
          g.connect(outNode);
          src.start(time + offset);
          src.stop(time + offset + 0.18);
        }
        return;
      }

      case 'hatClosed':
      case 'hatOpen':
      case 'shaker':
      case 'shekere': {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = inst === 'shaker' || inst === 'shekere' ? 'bandpass' : 'highpass';
        hp.frequency.setValueAtTime(
          inst === 'shekere' ? 5400 : inst === 'shaker' ? 6800 : 7800,
          time,
        );
        if (inst === 'shaker' || inst === 'shekere') hp.Q.value = 1.6;
        const g = ctx.createGain();
        const decay =
          inst === 'hatOpen' ? 0.22 : inst === 'shekere' ? 0.085 : inst === 'shaker' ? 0.065 : 0.042;
        const amp = inst === 'shaker' || inst === 'shekere' ? 0.26 : 0.3;
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(vel * amp, time + (inst === 'shaker' || inst === 'shekere' ? 0.012 : 0.003));
        g.gain.exponentialRampToValueAtTime(0.001, time + decay);
        src.connect(hp);
        hp.connect(g);
        g.connect(outNode);
        src.start(time);
        src.stop(time + decay + 0.02);
        return;
      }

      case 'rim': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(840, time);
        osc.frequency.exponentialRampToValueAtTime(420, time + 0.028);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1400;
        g.gain.setValueAtTime(vel * 0.42, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
        osc.connect(bp);
        bp.connect(g);
        g.connect(outNode);
        osc.start(time);
        osc.stop(time + 0.05);
        return;
      }

      case 'conga': {
        const f = midiToFreq(note);
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * 1.35, time);
        osc.frequency.exponentialRampToValueAtTime(f, time + 0.035);
        g.gain.setValueAtTime(vel * 0.48, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
        osc.connect(g);
        g.connect(outNode);
        osc.start(time);
        osc.stop(time + 0.18);
        return;
      }

      case 'cowbell': {
        const f = midiToFreq(note);
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        o1.type = 'square';
        o2.type = 'square';
        o1.frequency.setValueAtTime(f, time);
        o2.frequency.setValueAtTime(f * 1.495, time);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(f * 1.5, time);
        bp.Q.value = 2.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(vel * 0.34, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + Math.min(0.32, dur * 1.2));
        o1.connect(bp);
        o2.connect(bp);
        bp.connect(g);
        g.connect(outNode);
        o1.start(time);
        o2.start(time);
        o1.stop(time + 0.35);
        o2.stop(time + 0.35);
        return;
      }

      case 'bedSqueak': {
        const f = midiToFreq(note);
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * 1.4, time);
        osc.frequency.exponentialRampToValueAtTime(f * 0.72, time + 0.09);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(vel * 0.28, time + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
        osc.connect(g);
        g.connect(outNode);
        osc.start(time);
        osc.stop(time + 0.13);
        return;
      }

      case 'airhorn': {
        const f = midiToFreq(note);
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(3400, time);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(vel * 0.26, time + 0.01);
        g.gain.setValueAtTime(vel * 0.24, time + dur * 0.8);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.12);
        lpf.connect(g);
        g.connect(outNode);
        for (const mult of [1, 1.012, 1.498, 2.0]) {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f * mult, time);
          osc.connect(lpf);
          osc.start(time);
          osc.stop(time + dur + 0.14);
        }
        return;
      }

      case 'subBass':
      case 'uprightBass': {
        const f = midiToFreq(note);
        const osc = ctx.createOscillator();
        osc.type = inst === 'subBass' ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, time);
        if (slideTo !== undefined) {
          osc.frequency.exponentialRampToValueAtTime(midiToFreq(slideTo), time + dur * 0.75);
        }
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(inst === 'subBass' ? 280 : 480, time);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(vel * 0.68, time + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.06);
        osc.connect(lpf);
        lpf.connect(g);
        g.connect(outNode);
        osc.start(time);
        osc.stop(time + dur + 0.08);
        return;
      }

      case 'reeseBass':
      case 'hoover': {
        const f = midiToFreq(note);
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        o1.type = 'sawtooth';
        o2.type = 'sawtooth';
        o1.frequency.setValueAtTime(f, time);
        o2.frequency.setValueAtTime(f * (inst === 'hoover' ? 1.018 : 1.008), time);
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        const baseF = inst === 'hoover' ? 1600 : 520;
        lpf.frequency.setValueAtTime(baseF, time);
        lpf.frequency.linearRampToValueAtTime(baseF * 1.7, time + dur * 0.5);
        lpf.frequency.linearRampToValueAtTime(340, time + dur);
        lpf.Q.value = 3.5;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(vel * 0.34, time + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.06);
        o1.connect(lpf);
        o2.connect(lpf);
        lpf.connect(g);
        g.connect(outNode);
        o1.start(time);
        o2.start(time);
        o1.stop(time + dur + 0.08);
        o2.stop(time + dur + 0.08);
        return;
      }

      case 'organBass':
      case 'funkBass':
      case 'slapBass':
      case 'acidBass': {
        const f = midiToFreq(note);
        const osc = ctx.createOscillator();
        osc.type = inst === 'organBass' ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(f, time);
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        const peakFreq =
          inst === 'acidBass' ? 2200 : inst === 'slapBass' ? 1900 : inst === 'organBass' ? 1400 : 1100;
        lpf.frequency.setValueAtTime(peakFreq, time);
        lpf.frequency.exponentialRampToValueAtTime(240, time + Math.min(0.22, dur));
        lpf.Q.value = inst === 'acidBass' ? 6.5 : inst === 'slapBass' ? 3.2 : 2.2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(vel * 0.42, time + 0.006);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.04);
        osc.connect(lpf);
        lpf.connect(g);
        g.connect(outNode);
        osc.start(time);
        osc.stop(time + dur + 0.06);
        if (inst === 'organBass') {
          const harm = ctx.createOscillator();
          const hg = ctx.createGain();
          harm.type = 'sine';
          harm.frequency.setValueAtTime(f * 3, time);
          hg.gain.setValueAtTime(vel * 0.16, time);
          hg.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
          harm.connect(hg);
          hg.connect(outNode);
          harm.start(time);
          harm.stop(time + 0.09);
        }
        return;
      }

      case 'rhodes':
      case 'pianoHouse':
      case 'supersaw':
      case 'pad':
      case 'brassHit': {
        const notes = (ev.chord ?? [ev.note ?? 60]).map((n) => n + transpose);
        const perNoteGain =
          (vel * (inst === 'supersaw' ? 0.14 : inst === 'pad' ? 0.11 : 0.16)) /
          Math.sqrt(notes.length);
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        const openF =
          inst === 'supersaw'
            ? 4200
            : inst === 'pianoHouse'
              ? 3600
              : inst === 'brassHit'
                ? 2800
                : inst === 'rhodes'
                  ? 1900
                  : 1200;
        lpf.frequency.setValueAtTime(openF, time);
        if (inst === 'pianoHouse' || inst === 'rhodes') {
          lpf.frequency.exponentialRampToValueAtTime(750, time + Math.max(0.25, dur));
        }
        const g = ctx.createGain();
        const atk = inst === 'pad' ? 0.18 : inst === 'brassHit' ? 0.025 : 0.009;
        const rel = inst === 'pad' ? 0.35 : 0.12;
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(perNoteGain, time + atk);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur + rel);
        lpf.connect(g);
        g.connect(outNode);

        for (const n of notes) {
          const f = midiToFreq(n);
          const osc = ctx.createOscillator();
          osc.type =
            inst === 'rhodes' ? 'sine' : inst === 'pianoHouse' ? 'triangle' : 'sawtooth';
          osc.frequency.setValueAtTime(f, time);
          osc.connect(lpf);
          osc.start(time);
          osc.stop(time + dur + rel + 0.03);

          if (inst === 'supersaw' || inst === 'pad') {
            const det = ctx.createOscillator();
            det.type = 'sawtooth';
            det.frequency.setValueAtTime(f * 1.006, time);
            det.connect(lpf);
            det.start(time);
            det.stop(time + dur + rel + 0.03);
          } else if (inst === 'rhodes') {
            const tine = ctx.createOscillator();
            const tg = ctx.createGain();
            tine.type = 'triangle';
            tine.frequency.setValueAtTime(f * 2, time);
            tg.gain.setValueAtTime(0.22, time);
            tg.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
            tine.connect(tg);
            tg.connect(lpf);
            tine.start(time);
            tine.stop(time + 0.14);
          }
        }
        return;
      }

      case 'marimba':
      case 'guitarPluck':
      case 'pluckedSynth':
      case 'acidLead':
      case 'whistleLead':
      case 'talkbox':
      case 'chipArp': {
        const f = midiToFreq(note);
        const osc = ctx.createOscillator();
        osc.type =
          inst === 'marimba' || inst === 'whistleLead'
            ? 'sine'
            : inst === 'chipArp'
              ? 'square'
              : inst === 'guitarPluck'
                ? 'triangle'
                : 'sawtooth';
        osc.frequency.setValueAtTime(f, time);
        const lpf = ctx.createBiquadFilter();
        lpf.type = inst === 'talkbox' ? 'bandpass' : 'lowpass';
        lpf.frequency.setValueAtTime(
          inst === 'talkbox' ? 1100 : inst === 'acidLead' ? 3200 : inst === 'marimba' ? 2200 : 3800,
          time,
        );
        if (inst === 'talkbox') {
          lpf.frequency.linearRampToValueAtTime(1900, time + dur * 0.6);
          lpf.Q.value = 5.0;
        } else {
          lpf.frequency.exponentialRampToValueAtTime(600, time + Math.min(0.24, dur));
          lpf.Q.value = inst === 'acidLead' ? 5.5 : 1.4;
        }
        const g = ctx.createGain();
        const atk = inst === 'whistleLead' ? 0.045 : 0.005;
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(vel * (inst === 'chipArp' ? 0.2 : 0.29), time + atk);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur + (inst === 'guitarPluck' ? 0.16 : 0.08));
        osc.connect(lpf);
        lpf.connect(g);
        g.connect(outNode);
        osc.start(time);
        osc.stop(time + dur + 0.18);
        return;
      }

      case 'vocalChop': {
        const f = midiToFreq(note);
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, time);
        const f1 = ctx.createBiquadFilter();
        f1.type = 'bandpass';
        f1.frequency.setValueAtTime(900, time);
        f1.frequency.linearRampToValueAtTime(1450, time + dur * 0.7);
        f1.Q.value = 4.5;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(vel * 0.34, time + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.05);
        osc.connect(f1);
        f1.connect(g);
        g.connect(outNode);
        osc.start(time);
        osc.stop(time + dur + 0.08);
        return;
      }

      case 'riser': {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        src.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(320, time);
        bp.frequency.exponentialRampToValueAtTime(4800, time + dur);
        bp.Q.value = 2.6;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(vel * 0.36, time + dur * 0.92);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.04);
        src.connect(bp);
        bp.connect(g);
        g.connect(outNode);
        src.start(time);
        src.stop(time + dur + 0.05);
        return;
      }

      case 'siren': {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        const base = midiToFreq(note);
        osc.frequency.setValueAtTime(base, time);
        osc.frequency.exponentialRampToValueAtTime(base * 1.45, time + dur * 0.45);
        osc.frequency.exponentialRampToValueAtTime(base * 0.85, time + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(vel * 0.25, time + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.08);
        osc.connect(g);
        g.connect(outNode);
        osc.start(time);
        osc.stop(time + dur + 0.1);
        return;
      }

      case 'vinylScratch': {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(900, time);
        bp.frequency.exponentialRampToValueAtTime(3400, time + dur * 0.35);
        bp.frequency.exponentialRampToValueAtTime(650, time + dur * 0.75);
        bp.Q.value = 5;
        const g = ctx.createGain();
        g.gain.setValueAtTime(vel * 0.42, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur);
        src.connect(bp);
        bp.connect(g);
        g.connect(outNode);
        src.start(time);
        src.stop(time + dur + 0.03);
        return;
      }

      case 'dropImpact': {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(110, time);
        osc.frequency.exponentialRampToValueAtTime(32, time + 0.55);
        const g = ctx.createGain();
        g.gain.setValueAtTime(vel * 0.72, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.6);
        osc.connect(g);
        g.connect(outNode);
        osc.start(time);
        osc.stop(time + 0.62);
        return;
      }
    }
  }
}

function encodeWav(audioBuffer: AudioBuffer): Blob {
  const numChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const length = audioBuffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = length * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(audioBuffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export const audioEngine = new ClubWorldAudioEngine();
