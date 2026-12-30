import React, { useEffect, useRef, useState } from 'react';
import { Flame, Sliders, Volume2 } from 'lucide-react';
import { audioEngine, type LiveFxPadId } from '../audio/engine';
import type { ClubDefinition, FxState } from '../types';

interface ClubStageBoothProps {
  activeClub: ClubDefinition;
  isPlaying: boolean;
  bpm: number;
  fxState: FxState;
  onFxChange: (patch: Partial<FxState>) => void;
}

const LIVE_PADS: { id: LiveFxPadId; label: string; hold: boolean }[] = [
  { id: 'stutter', label: 'Stutter 1/8', hold: true },
  { id: 'filterDrop', label: 'Sub Filter', hold: true },
  { id: 'brake', label: 'Vinyl Brake', hold: false },
  { id: 'siren', label: 'Dub Siren', hold: false },
  { id: 'riser', label: 'Club Riser', hold: false },
  { id: 'scratch', label: 'Scratch Cut', hold: false },
];

export const ClubStageBooth: React.FC<ClubStageBoothProps> = ({
  activeClub,
  isPlaying,
  bpm,
  fxState,
  onFxChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activePads, setActivePads] = useState<Record<string, boolean>>({});
  const [hypeLevel, setHypeLevel] = useState(42);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let angle = 0;
    let smoothedBass = 0;
    const freqData = new Uint8Array(128);

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.max(300, Math.floor(rect.width * dpr));
        canvas.height = Math.max(180, Math.floor(rect.height * dpr));
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.save();
      ctx.scale(dpr, dpr);
      const vw = w / dpr;
      const vh = h / dpr;

      const analyser = audioEngine.getAnalyser();
      let bassEnergy = 0;
      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 0; i < 12; i++) sum += freqData[i];
        bassEnergy = sum / (12 * 255);
      } else {
        freqData.fill(0);
      }
      smoothedBass = smoothedBass * 0.78 + bassEnergy * 0.22;

      // Stage gradient backdrop
      const grad = ctx.createLinearGradient(0, 0, 0, vh);
      grad.addColorStop(0, activeClub.theme.stageBgTop);
      grad.addColorStop(1, activeClub.theme.stageBgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, vw, vh);

      // Sweeping club spotlights
      angle += isPlaying ? (bpm / 120) * 0.028 : 0.006;
      for (let beam = 0; beam < 4; beam++) {
        const originX = (vw / 5) * (beam + 1);
        const sweep = Math.sin(angle + beam * 1.4) * 75;
        ctx.beginPath();
        ctx.moveTo(originX, 0);
        ctx.lineTo(originX + sweep - 26, vh);
        ctx.lineTo(originX + sweep + 26, vh);
        ctx.closePath();
        ctx.fillStyle =
          beam % 2 === 0
            ? `${activeClub.theme.laserColor}${Math.round(14 + smoothedBass * 28).toString(16).padStart(2, '0')}`
            : `${activeClub.theme.secondary}${Math.round(10 + smoothedBass * 22).toString(16).padStart(2, '0')}`;
        ctx.fill();
      }

      // LED Spectrum wall behind DJ booth
      const barCount = 36;
      const wallW = vw * 0.86;
      const startX = (vw - wallW) / 2;
      const barW = wallW / barCount - 3;
      const baseLine = vh * 0.78;
      for (let i = 0; i < barCount; i++) {
        const raw = isPlaying ? freqData[Math.min(127, i * 2)] / 255 : 0.06 + Math.sin(angle * 2 + i * 0.3) * 0.03;
        const barH = Math.max(4, raw * (vh * 0.56));
        const x = startX + i * (barW + 3);
        ctx.fillStyle = i % 3 === 0 ? activeClub.theme.secondary : activeClub.theme.accent;
        ctx.globalAlpha = 0.78;
        ctx.fillRect(x, baseLine - barH, barW, barH);
      }
      ctx.globalAlpha = 1;

      // Twin spinning DJ turntables
      const deckY = vh * 0.79;
      const drawDeck = (cx: number) => {
        ctx.beginPath();
        ctx.arc(cx, deckY, 24, 0, Math.PI * 2);
        ctx.fillStyle = '#0e1117';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, deckY, 8, 0, Math.PI * 2);
        ctx.fillStyle = activeClub.theme.accent;
        ctx.fill();

        const markerAngle = angle * 3.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(markerAngle) * 10, deckY + Math.sin(markerAngle) * 10);
        ctx.lineTo(cx + Math.cos(markerAngle) * 21, deckY + Math.sin(markerAngle) * 21);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      };
      drawDeck(vw * 0.34);
      drawDeck(vw * 0.66);

      // Dancing club crowd silhouettes reacting to bass energy
      const dancers = 18;
      for (let d = 0; d < dancers; d++) {
        const dx = ((d + 0.5) / dancers) * vw;
        const bounce = isPlaying
          ? Math.abs(Math.sin(angle * 3.2 + d * 0.9)) * (6 + smoothedBass * 18)
          : 1;
        const headY = vh - 22 - bounce;
        ctx.fillStyle = '#07090d';
        ctx.beginPath();
        ctx.arc(dx, headY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(dx - 8, headY + 6, 16, 26, 6);
        ctx.fill();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeClub, isPlaying, bpm]);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      const fxBoost = Math.abs(fxState.filter) * 12 + fxState.reverb * 8 + fxState.delay * 8;
      setHypeLevel(Math.min(100, Math.round(68 + fxBoost + Math.random() * 14)));
    }, 850);
    return () => window.clearInterval(id);
  }, [isPlaying, fxState.filter, fxState.reverb, fxState.delay]);

  const handlePadDown = (pad: (typeof LIVE_PADS)[number]) => {
    setActivePads((prev) => ({ ...prev, [pad.id]: true }));
    audioEngine.triggerLiveFx(pad.id, true);
    if (!pad.hold) {
      window.setTimeout(() => {
        setActivePads((prev) => ({ ...prev, [pad.id]: false }));
      }, 320);
    }
  };

  const handlePadUp = (pad: (typeof LIVE_PADS)[number]) => {
    if (!pad.hold) return;
    setActivePads((prev) => ({ ...prev, [pad.id]: false }));
    audioEngine.triggerLiveFx(pad.id, false);
  };

  const filterLabel =
    Math.abs(fxState.filter) < 0.04
      ? 'BYPASS'
      : fxState.filter < 0
        ? `LPF ${Math.round((1 + fxState.filter) * 100)}%`
        : `HPF ${Math.round(fxState.filter * 100)}%`;

  return (
    <div className="stage-mixer-grid">
      <section className="hardware-panel" aria-label="Live Club Stage Visualizer">
        <div className="panel-header">
          <div className="panel-title">
            <Flame size={15} />
            {activeClub.clubName} · Live Stage
          </div>
          <span
            className="led-value"
            style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}
          >
            CROWD HYPE {isPlaying ? `${hypeLevel}%` : 'STANDBY'}
          </span>
        </div>

        <div className="stage-canvas-wrap">
          <canvas ref={canvasRef} />
          <div className="stage-overlay-hud">
            <span className="hud-pill">
              {activeClub.city.toUpperCase()} · {activeClub.genre.toUpperCase()}
            </span>
            <span className="hud-pill">
              {bpm} BPM · {activeClub.musicalKey}
            </span>
          </div>
        </div>
      </section>

      <section className="hardware-panel" aria-label="Live DJ FX Mixer Rack">
        <div className="panel-header">
          <div className="panel-title">
            <Sliders size={15} />
            DJ FX &amp; Performance Pads
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() =>
              onFxChange({ filter: 0, resonance: 0.25, reverb: 0.2, delay: 0.14, masterGain: 0.88 })
            }
          >
            Reset FX
          </button>
        </div>

        <div className="dj-rack-body">
          <div className="fx-sliders-grid">
            <div className="fx-slider-group">
              <div className="fx-slider-head">
                <span>DJ FILTER (LP/HP)</span>
                <span>{filterLabel}</span>
              </div>
              <input
                id="fx-filter-slider"
                type="range"
                min={-1}
                max={1}
                step={0.02}
                value={fxState.filter}
                onChange={(e) => onFxChange({ filter: Number(e.target.value) })}
              />
            </div>

            <div className="fx-slider-group">
              <div className="fx-slider-head">
                <span>CLUB REVERB</span>
                <span>{Math.round(fxState.reverb * 100)}%</span>
              </div>
              <input
                id="fx-reverb-slider"
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={fxState.reverb}
                onChange={(e) => onFxChange({ reverb: Number(e.target.value) })}
              />
            </div>

            <div className="fx-slider-group">
              <div className="fx-slider-head">
                <span>DUB DELAY</span>
                <span>{Math.round(fxState.delay * 100)}%</span>
              </div>
              <input
                id="fx-delay-slider"
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={fxState.delay}
                onChange={(e) => onFxChange({ delay: Number(e.target.value) })}
              />
            </div>

            <div className="fx-slider-group">
              <div className="fx-slider-head">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Volume2 size={12} /> MASTER OUT
                </span>
                <span>{Math.round(fxState.masterGain * 100)}%</span>
              </div>
              <input
                id="fx-master-slider"
                type="range"
                min={0}
                max={1.2}
                step={0.02}
                value={fxState.masterGain}
                onChange={(e) => onFxChange({ masterGain: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="fx-pads-grid">
            {LIVE_PADS.map((pad) => (
              <button
                key={pad.id}
                type="button"
                className={`fx-pad ${activePads[pad.id] ? 'active' : ''}`}
                onMouseDown={() => handlePadDown(pad)}
                onMouseUp={() => handlePadUp(pad)}
                onMouseLeave={() => handlePadUp(pad)}
                onTouchStart={(e) => {
                  e.preventDefault();
                  handlePadDown(pad);
                }}
                onTouchEnd={() => handlePadUp(pad)}
              >
                {pad.label}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
