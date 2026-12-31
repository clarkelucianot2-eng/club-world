import React, { useEffect, useRef, useState } from 'react';
import { Disc3, Play, Scissors, Square } from 'lucide-react';
import { audioEngine } from '../audio/engine';
import type { ClubDefinition, ScratchSampleId } from '../types';

interface ScratchDeckProps {
  activeClub: ClubDefinition;
  isPlaying: boolean;
  bpm: number;
  onPlayToggle: () => void;
}

const SCRATCH_RECORDS: { id: ScratchSampleId; label: string; desc: string }[] = [
  { id: 'freshVocal', label: 'CLASSIC FRESH', desc: 'Formant vocal cut' },
  { id: 'brassHit', label: 'BRASS STAB', desc: 'Old-school hip-hop horn' },
  { id: 'logHit', label: 'LOG PUNCH', desc: 'Jozi Amapiano stab' },
  { id: 'raveHoover', label: 'RAVE HOOVER', desc: '90s UK detuned saw' },
  { id: 'dubSiren', label: 'DUB SIREN', desc: 'Sound-system alarm' },
  { id: 'subDrop', label: '808 DROP', desc: 'Pitch-sweep sub hit' },
];

export const ScratchDeck: React.FC<ScratchDeckProps> = ({
  activeClub,
  isPlaying,
  bpm,
  onPlayToggle,
}) => {
  const deckARef = useRef<HTMLCanvasElement | null>(null);
  const deckBRef = useRef<HTMLCanvasElement | null>(null);

  const [sampleId, setSampleId] = useState<ScratchSampleId>('freshVocal');
  const [crossfader, setCrossfader] = useState(0);
  const [cutActive, setCutActive] = useState(false);

  const angleARef = useRef(0);
  const angleBRef = useRef(0);
  const dragRef = useRef<{ active: boolean; lastAngle: number; lastTime: number }>({
    active: false,
    lastAngle: 0,
    lastTime: 0,
  });

  useEffect(() => {
    audioEngine.setScratchSample(sampleId);
  }, [sampleId]);

  useEffect(() => {
    audioEngine.setDeckCrossfader(crossfader);
    return () => {
      audioEngine.setDeckCrossfader(0);
      audioEngine.setTransformerGate(false);
    };
  }, [crossfader]);

  useEffect(() => {
    let rafId = 0;

    const drawPlatter = (canvas: HTMLCanvasElement | null, angle: number, accent: string, title: string) => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = 240;
      if (canvas.width !== size * dpr) {
        canvas.width = size * dpr;
        canvas.height = size * dpr;
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const c = size / 2;
      // Outer metallic platter rim
      ctx.beginPath();
      ctx.arc(c, c, 112, 0, Math.PI * 2);
      ctx.fillStyle = '#0f131a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Strobe dots
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2 + angle * 0.2;
        ctx.beginPath();
        ctx.arc(c + Math.cos(a) * 105, c + Math.sin(a) * 105, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = i % 3 === 0 ? accent : 'rgba(255,255,255,0.28)';
        ctx.fill();
      }

      // Vinyl record body
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(angle);

      ctx.beginPath();
      ctx.arc(0, 0, 96, 0, Math.PI * 2);
      ctx.fillStyle = '#08090c';
      ctx.fill();

      // Vinyl grooves
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for (let r = 42; r <= 90; r += 7) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Vinyl center label
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();

      ctx.fillStyle = '#0b0d11';
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(title, 0, -10);

      // White scratch cue marker
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(0, -90);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Spindle
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();

      ctx.restore();
      ctx.restore();
    };

    const tick = () => {
      if (isPlaying) {
        angleARef.current += (bpm / 120) * 0.045;
      }
      if (!dragRef.current.active) {
        angleBRef.current += 0.004;
      }
      drawPlatter(deckARef.current, angleARef.current, '#06b6d4', 'MIX A');
      drawPlatter(deckBRef.current, angleBRef.current, activeClub.theme.accent, 'SCRATCH B');
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, bpm, activeClub.theme.accent]);

  const getPointerAngle = (e: React.PointerEvent<HTMLCanvasElement>): number => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return Math.atan2(e.clientY - cy, e.clientX - cx);
  };

  const onDeckBDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      lastAngle: getPointerAngle(e),
      lastTime: performance.now(),
    };
  };

  const onDeckBMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const now = performance.now();
    const angle = getPointerAngle(e);
    let delta = angle - dragRef.current.lastAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;

    const dt = Math.max(8, now - dragRef.current.lastTime);
    const vel = (delta / dt) * 140; // normalized angular velocity
    angleBRef.current += delta;
    dragRef.current.lastAngle = angle;
    dragRef.current.lastTime = now;

    audioEngine.scrubScratch(vel);
  };

  const onDeckBUp = () => {
    dragRef.current.active = false;
  };

  return (
    <section className="mode-panel" aria-label="Twin Turntable Scratch Mode">
      <div className="mode-header">
        <div className="mode-title-group">
          <span className="mode-badge s">DJ</span>
          <div>
            <h1>Scratch Turntables</h1>
            <p>Deck A plays your Arranger mix. Grab and scrub Vinyl Deck B back and forth with mouse or touch.</p>
          </div>
        </div>

        <div className="mode-controls">
          <button type="button" className={`btn btn-sm ${isPlaying ? 'btn-primary' : ''}`} onClick={onPlayToggle}>
            {isPlaying ? <Square size={12} /> : <Play size={12} />}
            {isPlaying ? 'Pause Deck A' : 'Play Deck A'}
          </button>
        </div>
      </div>

      <div className="scratch-decks-grid">
        <div className="deck-card">
          <div className="deck-card-head">
            <span><Disc3 size={13} /> DECK A · ARRANGER MIX</span>
            <em>{bpm} BPM</em>
          </div>
          <canvas ref={deckARef} className="vinyl-canvas" />
          <div className="deck-status">{isPlaying ? 'PLAYING ARRANGEMENT' : 'READY — HIT PLAY'}</div>
        </div>

        <div className="deck-mixer-center">
          <div className="scratch-select-list">
            {SCRATCH_RECORDS.map((rec) => (
              <button
                key={rec.id}
                type="button"
                className={`scratch-rec-btn ${sampleId === rec.id ? 'active' : ''}`}
                onClick={() => {
                  setSampleId(rec.id);
                  audioEngine.setScratchSample(rec.id);
                  audioEngine.scrubScratch(1.1);
                }}
              >
                <strong>{rec.label}</strong>
                <span>{rec.desc}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`transformer-btn ${cutActive ? 'active' : ''}`}
            onPointerDown={() => {
              setCutActive(true);
              audioEngine.setTransformerGate(true);
            }}
            onPointerUp={() => {
              setCutActive(false);
              audioEngine.setTransformerGate(false);
            }}
            onPointerLeave={() => {
              setCutActive(false);
              audioEngine.setTransformerGate(false);
            }}
          >
            <Scissors size={14} /> HOLD: TRANSFORMER CUT
          </button>

          <div className="crossfader-box">
            <div className="cf-labels">
              <span>DECK A</span>
              <span>CENTER</span>
              <span>DECK B</span>
            </div>
            <input
              type="range"
              className="cf-slider"
              min={-1}
              max={1}
              step={0.02}
              value={crossfader}
              onChange={(e) => setCrossfader(Number(e.target.value))}
              aria-label="DJ Crossfader"
            />
          </div>
        </div>

        <div className="deck-card">
          <div className="deck-card-head">
            <span><Disc3 size={13} /> DECK B · SCRATCH PLATTER</span>
            <em>LIVE</em>
          </div>
          <canvas
            ref={deckBRef}
            className="vinyl-canvas scratchable"
            onPointerDown={onDeckBDown}
            onPointerMove={onDeckBMove}
            onPointerUp={onDeckBUp}
            onPointerCancel={onDeckBUp}
          />
          <div className="deck-status">DRAG PLATTER FORWARD / BACK TO SCRATCH</div>
        </div>
      </div>
    </section>
  );
};
