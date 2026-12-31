import React, { useEffect, useRef } from 'react';
import {
  FastForward,
  Minus,
  MoveHorizontal,
  Pause,
  Play,
  Plus,
  Repeat,
  Rewind,
  SkipBack,
  Square,
} from 'lucide-react';
import { CATEGORY_META, resolveLoop } from '../audio/clubs';
import { audioEngine } from '../audio/engine';
import type { LoopDefinition, TimelineClip } from '../types';

interface TransportDeckProps {
  isPlaying: boolean;
  loopEnabled: boolean;
  followTrack: boolean;
  bpm: number;
  transpose: number;
  bars: number;
  loopStartBar: number;
  loopEndBar: number;
  clips: TimelineClip[];
  userLoops: LoopDefinition[];
  onPlayToggle: () => void;
  onStop: () => void;
  onRewindStart: () => void;
  onSeekByBars: (delta: number) => void;
  onSeekBar: (bar: number) => void;
  onLoopToggle: () => void;
  onFollowToggle: () => void;
  onBpmChange: (bpm: number) => void;
  onTransposeChange: (semitones: number) => void;
}

export const TransportDeck: React.FC<TransportDeckProps> = ({
  isPlaying,
  loopEnabled,
  followTrack,
  bpm,
  transpose,
  bars,
  loopStartBar,
  loopEndBar,
  clips,
  userLoops,
  onPlayToggle,
  onStop,
  onRewindStart,
  onSeekByBars,
  onSeekBar,
  onLoopToggle,
  onFollowToggle,
  onBpmChange,
  onTransposeChange,
}) => {
  const timeTextRef = useRef<HTMLSpanElement | null>(null);
  const barTextRef = useRef<HTMLSpanElement | null>(null);
  const minimapNeedleRef = useRef<HTMLDivElement | null>(null);
  const minimapWrapRef = useRef<HTMLDivElement | null>(null);
  const vuRef = useRef<HTMLCanvasElement | null>(null);
  const scrubbingRef = useRef(false);

  // 60fps LCD telemetry, stereo spectrum/VU meter & minimap playhead needle
  useEffect(() => {
    const vuCanvas = vuRef.current;
    const vuCtx = vuCanvas?.getContext('2d') ?? null;
    const bins = new Uint8Array(64);
    let levelL = 0;
    let levelR = 0;
    let rafId = 0;

    const frame = () => {
      const barPos = audioEngine.getContinuousPlayheadBar();
      const clampedBar = Math.max(0, Math.min(bars, barPos));

      // Elapsed time mm:ss.d
      const secondsPerBar = (60 / bpm) * 4;
      const secs = clampedBar * secondsPerBar;
      const mins = Math.floor(secs / 60);
      const rem = secs % 60;
      const wholeSec = Math.floor(rem);
      const tenth = Math.floor((rem - wholeSec) * 10);

      if (timeTextRef.current) {
        timeTextRef.current.textContent = `${String(mins).padStart(2, '0')}:${String(wholeSec).padStart(2, '0')}.${tenth}`;
      }

      const barNum = Math.min(bars, Math.floor(clampedBar) + 1);
      const beatNum = Math.floor((clampedBar - Math.floor(clampedBar)) * 4) + 1;
      if (barTextRef.current) {
        barTextRef.current.textContent = `BAR ${String(barNum).padStart(2, '0')}:${beatNum}`;
      }

      if (minimapNeedleRef.current) {
        const pct = bars > 0 ? (clampedBar / bars) * 100 : 0;
        minimapNeedleRef.current.style.left = `${pct}%`;
      }

      // Twin Stereo Hardware LED Peak Meter
      if (vuCanvas && vuCtx) {
        const analyser = audioEngine.getAnalyser();
        let lowE = 0;
        let midE = 0;
        if (analyser && isPlaying) {
          analyser.getByteFrequencyData(bins);
          for (let i = 0; i < 16; i++) lowE += bins[i];
          for (let i = 8; i < 32; i++) midE += bins[i];
          lowE /= 16 * 255;
          midE /= 24 * 255;
        }
        levelL = levelL * 0.7 + Math.min(1, lowE * 1.45) * 0.3;
        levelR = levelR * 0.72 + Math.min(1, (lowE * 0.7 + midE * 0.6) * 1.4) * 0.28;

        vuCtx.clearRect(0, 0, vuCanvas.width, vuCanvas.height);
        const segs = 14;
        const segW = 4;
        const gap = 2;
        for (let i = 0; i < segs; i++) {
          const thresh = (i + 1) / segs;
          const color = i >= 12 ? '#ef4444' : i >= 9 ? '#f59e0b' : '#22c55e';
          vuCtx.fillStyle = levelL >= thresh ? color : 'rgba(255,255,255,0.08)';
          vuCtx.fillRect(i * (segW + gap), 3, segW, 7);
          vuCtx.fillStyle = levelR >= thresh ? color : 'rgba(255,255,255,0.08)';
          vuCtx.fillRect(i * (segW + gap), 13, segW, 7);
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [bpm, bars, isPlaying]);

  const seekFromClientX = (clientX: number) => {
    const el = minimapWrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(0.999, (clientX - rect.left) / rect.width));
    const targetBar = Math.floor(ratio * bars * 4) / 4;
    onSeekBar(targetBar);
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!scrubbingRef.current) return;
      seekFromClientX(e.clientX);
    };
    const onUp = () => {
      scrubbingRef.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  });

  return (
    <section className="ejay-transport-deck" aria-label="eJay Master Transport Deck">
      {/* LEFT: BIG UNMISTAKABLE EJAY PLAY / STOP / RW / FF / LOOP DECK */}
      <div className="ejay-tp-controls">
        <button
          id="transport-play-btn"
          type="button"
          className={`ejay-play-hero ${isPlaying ? 'playing' : ''}`}
          onClick={onPlayToggle}
          title={isPlaying ? 'Pause Song (Space)' : 'Play Complete Track (Space)'}
        >
          <span className="play-led-dot" />
          {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          <span>{isPlaying ? 'PAUSE' : 'PLAY'}</span>
        </button>

        <button
          id="transport-stop-btn"
          type="button"
          className="ejay-hw-key stop"
          onClick={onStop}
          title="Stop & Reset to Loop Start"
        >
          <Square size={13} fill="currentColor" />
          <span>STOP</span>
        </button>

        <div className="ejay-nav-cluster">
          <button
            id="transport-rew-start"
            type="button"
            className="ejay-hw-key icon-only"
            onClick={onRewindStart}
            title="Jump to Bar 1"
          >
            <SkipBack size={14} />
          </button>
          <button
            id="transport-rew-bar"
            type="button"
            className="ejay-hw-key icon-only"
            onClick={() => onSeekByBars(-1)}
            title="Rewind 1 Bar"
          >
            <Rewind size={14} />
          </button>
          <button
            id="transport-ff-bar"
            type="button"
            className="ejay-hw-key icon-only"
            onClick={() => onSeekByBars(1)}
            title="Fast Forward 1 Bar"
          >
            <FastForward size={14} />
          </button>
        </div>

        <button
          id="transport-loop-btn"
          type="button"
          className={`ejay-hw-key toggle ${loopEnabled ? 'loop-on' : ''}`}
          onClick={onLoopToggle}
          title="Toggle Loop Playback"
        >
          <Repeat size={13} />
          <span>LOOP</span>
        </button>

        <button
          id="transport-follow-btn"
          type="button"
          className={`ejay-hw-key toggle ${followTrack ? 'follow-on' : ''}`}
          onClick={onFollowToggle}
          title="Auto-Scroll Complete Track During Playback"
        >
          <MoveHorizontal size={13} />
          <span>MOVING</span>
        </button>
      </div>

      {/* CENTER: RECESSED EJAY LCD SCREEN (TIME, BAR, BPM, KEY, STEREO PEAK) */}
      <div className="ejay-lcd-bay">
        <div className="lcd-readout-block">
          <span ref={timeTextRef} className="lcd-time">
            00:00.0
          </span>
          <span ref={barTextRef} className="lcd-bar">
            BAR 01:1
          </span>
        </div>

        <div className="lcd-divider" />

        <div className="lcd-bpm-block">
          <span className="lcd-mini-lbl">BPM</span>
          <button
            type="button"
            className="lcd-step-btn"
            onClick={() => onBpmChange(Math.max(70, bpm - 1))}
            aria-label="Decrease BPM"
          >
            <Minus size={11} />
          </button>
          <input
            id="bpm-slider"
            type="number"
            min={70}
            max={190}
            className="lcd-bpm-input"
            value={bpm}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (!Number.isNaN(v)) onBpmChange(Math.max(70, Math.min(190, v)));
            }}
            aria-label="Tempo BPM"
          />
          <button
            type="button"
            className="lcd-step-btn"
            onClick={() => onBpmChange(Math.min(190, bpm + 1))}
            aria-label="Increase BPM"
          >
            <Plus size={11} />
          </button>
        </div>

        <div className="lcd-divider" />

        <select
          id="transpose-select"
          className="lcd-key-select"
          value={transpose}
          onChange={(e) => onTransposeChange(Number(e.target.value))}
          aria-label="Key transpose"
          title="Master Semitone Key Transpose"
        >
          {[-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map((st) => (
            <option key={st} value={st}>
              {st === 0 ? 'KEY 0' : st > 0 ? `KEY +${st}` : `KEY ${st}`}
            </option>
          ))}
        </select>

        <canvas
          ref={vuRef}
          width={84}
          height={23}
          className="ejay-vu-canvas"
          aria-hidden="true"
        />
      </div>

      {/* RIGHT: COMPLETE SONG OVERVIEW MINIMAP / CLICK-TO-SEEK BAR */}
      <div className="ejay-minimap-shell" title="Complete Song Overview — Click or drag to jump anywhere">
        <span className="minimap-tag">SONG MAP ({bars}B)</span>
        <div
          ref={minimapWrapRef}
          className="ejay-minimap"
          onPointerDown={(e) => {
            e.preventDefault();
            scrubbingRef.current = true;
            seekFromClientX(e.clientX);
          }}
        >
          {/* Loop Highlight Region */}
          <div
            className="minimap-loop-band"
            style={{
              left: `${(loopStartBar / bars) * 100}%`,
              width: `${Math.max(4, ((loopEndBar - loopStartBar) / bars) * 100)}%`,
            }}
          />

          {/* Phrase Quarter Markers */}
          {[0.25, 0.5, 0.75].map((f) => (
            <span key={f} className="minimap-quarter" style={{ left: `${f * 100}%` }} />
          ))}

          {/* Mini Colored Sound Bricks */}
          {clips.map((c) => {
            const loopDef = resolveLoop(c.loopId, userLoops);
            if (!loopDef) return null;
            const color = CATEGORY_META[loopDef.category].color;
            const topPct = Math.min(84, (c.trackIndex / 16) * 100);
            return (
              <span
                key={c.id}
                className="minimap-brick"
                style={{
                  left: `${(c.startBar / bars) * 100}%`,
                  width: `${Math.max(1.5, (c.lengthBars / bars) * 100)}%`,
                  top: `${topPct}%`,
                  background: color,
                }}
              />
            );
          })}

          {/* 60fps Moving Playhead Needle */}
          <div ref={minimapNeedleRef} className="minimap-needle" />
        </div>
      </div>
    </section>
  );
};
