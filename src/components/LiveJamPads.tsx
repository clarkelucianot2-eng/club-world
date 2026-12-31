import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CircleDot, Flame, Play, Square } from 'lucide-react';
import { ALL_LOOPS, CATEGORY_META } from '../audio/clubs';
import { audioEngine } from '../audio/engine';
import type { ClubDefinition, LoopDefinition } from '../types';

interface LiveJamPadsProps {
  activeClub: ClubDefinition;
  userLoops: LoopDefinition[];
  isPlaying: boolean;
  bpm: number;
  currentStep: number;
  onPlayToggle: () => void;
  onStampLiveHit: (loop: LoopDefinition, bar: number) => void;
}

const KEY_LABELS = ['1', '2', '3', '4', 'Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F', 'Z', 'X', 'C', 'V'];

export const LiveJamPads: React.FC<LiveJamPadsProps> = ({
  activeClub,
  userLoops,
  isPlaying,
  bpm,
  currentStep,
  onPlayToggle,
  onStampLiveHit,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [recording, setRecording] = useState(false);
  const [flashingPad, setFlashingPad] = useState<number | null>(null);

  const pads = useMemo(() => {
    const merged = [...activeClub.loops, ...userLoops, ...ALL_LOOPS];
    const seen = new Set<string>();
    const out: LoopDefinition[] = [];
    for (const l of merged) {
      if (seen.has(l.id)) continue;
      seen.add(l.id);
      out.push(l);
      if (out.length === 16) break;
    }
    return out;
  }, [activeClub.loops, userLoops]);

  const firePad = (idx: number) => {
    const loop = pads[idx];
    if (!loop) return;
    setFlashingPad(idx);
    window.setTimeout(() => setFlashingPad((p) => (p === idx ? null : p)), 260);
    audioEngine.triggerLoopImmediate(loop);
    if (recording) {
      const bar = Math.floor(currentStep / 16);
      onStampLiveHit(loop, bar);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const idx = KEY_LABELS.indexOf(e.key.toUpperCase());
      if (idx !== -1) {
        e.preventDefault();
        firePad(idx);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Audio-reactive Club Stage Visualizer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let angle = 0;
    let smoothBass = 0;
    const freqData = new Uint8Array(128);

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.max(280, Math.floor(rect.width * dpr));
        canvas.height = Math.max(180, Math.floor(rect.height * dpr));
      }
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.save();
      ctx.scale(dpr, dpr);

      const analyser = audioEngine.getAnalyser();
      let bass = 0;
      if (analyser) {
        analyser.getByteFrequencyData(freqData);
        for (let i = 0; i < 12; i++) bass += freqData[i];
        bass /= 12 * 255;
      }
      smoothBass = smoothBass * 0.78 + bass * 0.22;

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, activeClub.theme.stageBgTop);
      grad.addColorStop(1, activeClub.theme.stageBgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      angle += isPlaying ? (bpm / 120) * 0.032 : 0.008;

      for (let b = 0; b < 4; b++) {
        const ox = (w / 5) * (b + 1);
        const sweep = Math.sin(angle + b * 1.45) * 80;
        ctx.beginPath();
        ctx.moveTo(ox, 0);
        ctx.lineTo(ox + sweep - 28, h);
        ctx.lineTo(ox + sweep + 28, h);
        ctx.closePath();
        ctx.fillStyle = `${b % 2 === 0 ? activeClub.theme.laserColor : activeClub.theme.secondary}${Math.round(14 + smoothBass * 32).toString(16).padStart(2, '0')}`;
        ctx.fill();
      }

      const barCount = 32;
      const bw = (w * 0.88) / barCount - 3;
      const sx = w * 0.06;
      for (let i = 0; i < barCount; i++) {
        const val = freqData[Math.min(127, i * 2)] / 255;
        const bh = Math.max(4, val * h * 0.6);
        ctx.fillStyle = i % 3 === 0 ? activeClub.theme.secondary : activeClub.theme.accent;
        ctx.fillRect(sx + i * (bw + 3), h * 0.82 - bh, bw, bh);
      }

      const dancers = 16;
      for (let d = 0; d < dancers; d++) {
        const dx = ((d + 0.5) / dancers) * w;
        const bounce = isPlaying ? Math.abs(Math.sin(angle * 3 + d)) * (6 + smoothBass * 22) : 2;
        ctx.fillStyle = '#06080b';
        ctx.beginPath();
        ctx.arc(dx, h - 22 - bounce, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(dx - 8, h - 16 - bounce, 16, 26, 6);
        ctx.fill();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeClub, isPlaying, bpm]);

  return (
    <section className="mode-panel" aria-label="Live Jam 16-Pad Performance Mode">
      <div className="mode-header">
        <div className="mode-title-group">
          <span className="mode-badge j">JAM</span>
          <div>
            <h1>Live Jam Pads &amp; Club Stage</h1>
            <p>Play 16 MPC sound pads using mouse, touch, or keyboard (1-4 / Q-R / A-F / Z-V). Enable REC to stamp hits straight onto the Arranger.</p>
          </div>
        </div>

        <div className="mode-controls">
          <button
            type="button"
            className={`btn btn-sm ${recording ? 'btn-danger' : ''}`}
            onClick={() => setRecording((v) => !v)}
          >
            <CircleDot size={13} />
            {recording ? 'REC ARMED — STAMPING' : 'Rec to Arranger'}
          </button>
          <button type="button" className={`btn btn-sm ${isPlaying ? 'btn-primary' : ''}`} onClick={onPlayToggle}>
            {isPlaying ? <Square size={12} /> : <Play size={12} />}
            {isPlaying ? 'Pause Beat' : 'Play Beat'}
          </button>
        </div>
      </div>

      <div className="live-jam-layout">
        <div className="mpc-grid">
          {pads.map((loop, idx) => {
            const meta = CATEGORY_META[loop.category];
            return (
              <button
                key={`${loop.id}-${idx}`}
                type="button"
                className={`mpc-pad ${flashingPad === idx ? 'flashing' : ''}`}
                style={{ ['--pad-color' as string]: meta.color }}
                onPointerDown={() => firePad(idx)}
              >
                <div className="mpc-pad-top">
                  <span className="mpc-key">{KEY_LABELS[idx]}</span>
                  <span className="mpc-code">{loop.code}</span>
                </div>
                <strong className="mpc-name">{loop.name}</strong>
              </button>
            );
          })}
        </div>

        <div className="jam-stage-box">
          <div className="deck-card-head">
            <span><Flame size={13} /> {activeClub.clubName.toUpperCase()}</span>
            <em>{activeClub.city} · {bpm} BPM</em>
          </div>
          <canvas ref={canvasRef} className="jam-stage-canvas" />
        </div>
      </div>
    </section>
  );
};
