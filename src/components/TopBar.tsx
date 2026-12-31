import React, { useEffect, useRef } from 'react';
import {
  Disc3,
  Download,
  Globe2,
  Grid3x3,
  HardDrive,
  Layers,
  LogIn,
  LogOut,
  Pause,
  Piano,
  Play,
  Radio,
  Repeat,
  Save,
  Square,
  TrendingUp,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { audioEngine } from '../audio/engine';
import type { ClubDefinition, StudioMode } from '../types';

interface TopBarProps {
  activeMode: StudioMode;
  onChangeMode: (mode: StudioMode) => void;
  activeClub: ClubDefinition;
  onOpenGlobe: () => void;
  isPlaying: boolean;
  loopEnabled: boolean;
  currentStep: number;
  bpm: number;
  transpose: number;
  isExporting: boolean;
  user: User | null;
  djName: string;
  onPlayToggle: () => void;
  onStop: () => void;
  onLoopToggle: () => void;
  onBpmChange: (bpm: number) => void;
  onTransposeChange: (semitones: number) => void;
  onExportWav: () => void;
  onOpenSaveModal: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeMode,
  onChangeMode,
  activeClub,
  onOpenGlobe,
  isPlaying,
  loopEnabled,
  currentStep,
  bpm,
  transpose,
  isExporting,
  user,
  djName,
  onPlayToggle,
  onStop,
  onLoopToggle,
  onBpmChange,
  onTransposeChange,
  onExportWav,
  onOpenSaveModal,
  onSignIn,
  onSignOut,
}) => {
  const vuRef = useRef<HTMLCanvasElement | null>(null);
  const bar = Math.floor(currentStep / 16) + 1;
  const beat = Math.floor((currentStep % 16) / 4) + 1;
  const sixteenth = (currentStep % 4) + 1;

  // Compact live Stereo VU meter in hardware top bar
  useEffect(() => {
    const canvas = vuRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const bins = new Uint8Array(64);
    let levelL = 0;
    let levelR = 0;

    const render = () => {
      const analyser = audioEngine.getAnalyser();
      let energy = 0;
      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(bins);
        for (let i = 0; i < 24; i++) energy += bins[i];
        energy /= 24 * 255;
      }
      levelL = levelL * 0.72 + Math.min(1, energy * 1.45) * 0.28;
      levelR = levelR * 0.74 + Math.min(1, energy * 1.38) * 0.26;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const segs = 10;
      const segW = 4;
      const gap = 1;
      for (let i = 0; i < segs; i++) {
        const thresh = (i + 1) / segs;
        const color = i >= 8 ? '#ef4444' : i >= 6 ? '#f59e0b' : '#10b981';
        ctx.fillStyle = levelL >= thresh ? color : 'rgba(255,255,255,0.08)';
        ctx.fillRect(i * (segW + gap), 3, segW, 5);
        ctx.fillStyle = levelR >= thresh ? color : 'rgba(255,255,255,0.08)';
        ctx.fillRect(i * (segW + gap), 11, segW, 5);
      }
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying]);

  return (
    <header className="hw-topbar">
      {/* Left: Brand & Club Globe Trigger */}
      <div className="tb-left">
        <button
          id="open-globe-btn"
          type="button"
          className="club-switcher-btn"
          onClick={onOpenGlobe}
          title="Open 3D Club World Globe (14 Global Clubs)"
        >
          <span className={`brand-disc-sm ${isPlaying ? 'spinning' : ''}`} />
          <div className="cs-text">
            <span className="cs-brand">CLUB WORLD</span>
            <span className="cs-club">
              <Globe2 size={10} /> {activeClub.city} · {activeClub.genre}
            </span>
          </div>
        </button>
      </div>

      {/* Center: PS2 Clubworld Mode Tabs */}
      <nav className="tb-modes" aria-label="Studio modes">
        <button
          id="mode-arranger"
          type="button"
          className={`mode-tab ${activeMode === 'arranger' ? 'active' : ''}`}
          onClick={() => onChangeMode('arranger')}
        >
          <Layers size={13} /> ARRANGER
        </button>
        <button
          id="mode-groove"
          type="button"
          className={`mode-tab ${activeMode === 'groove' ? 'active' : ''}`}
          onClick={() => onChangeMode('groove')}
        >
          <Grid3x3 size={13} /> GROOVE <em>G</em>
        </button>
        <button
          id="mode-hyper"
          type="button"
          className={`mode-tab ${activeMode === 'hyper' ? 'active' : ''}`}
          onClick={() => onChangeMode('hyper')}
        >
          <Piano size={13} /> HYPER <em>H</em>
        </button>
        <button
          id="mode-scratch"
          type="button"
          className={`mode-tab ${activeMode === 'scratch' ? 'active' : ''}`}
          onClick={() => onChangeMode('scratch')}
        >
          <Disc3 size={13} /> SCRATCH
        </button>
        <button
          id="mode-jam"
          type="button"
          className={`mode-tab ${activeMode === 'jam' ? 'active' : ''}`}
          onClick={() => onChangeMode('jam')}
        >
          <Radio size={13} /> JAM
        </button>
        <button
          id="mode-charts"
          type="button"
          className={`mode-tab ${activeMode === 'charts' ? 'active' : ''}`}
          onClick={() => onChangeMode('charts')}
        >
          <TrendingUp size={13} /> CHARTS
        </button>
        <button
          id="mode-vault"
          type="button"
          className={`mode-tab ${activeMode === 'vault' ? 'active' : ''}`}
          onClick={() => onChangeMode('vault')}
        >
          <HardDrive size={13} /> VAULT
        </button>
      </nav>

      {/* Right: Transport OLED + VU + Export/Save/Auth */}
      <div className="tb-right">
        <div className="transport-strip">
          <button
            id="transport-play-btn"
            type="button"
            className={`tp-btn ${isPlaying ? 'playing' : ''}`}
            onClick={onPlayToggle}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
          </button>
          <button
            id="transport-stop-btn"
            type="button"
            className="tp-btn"
            onClick={onStop}
            title="Stop & Rewind"
          >
            <Square size={11} />
          </button>
          <button
            id="transport-loop-btn"
            type="button"
            className={`tp-btn ${loopEnabled ? 'loop-on' : ''}`}
            onClick={onLoopToggle}
            title="Toggle Loop Brace"
          >
            <Repeat size={12} />
          </button>

          <div className="oled-strip">
            <span className="oled-num">
              {String(bar).padStart(2, '0')}:{beat}.{sixteenth}
            </span>
            <input
              id="bpm-slider"
              type="number"
              min={70}
              max={190}
              className="oled-bpm-input"
              value={bpm}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v)) onBpmChange(Math.max(70, Math.min(190, v)));
              }}
              aria-label="Tempo BPM"
              title="Tempo BPM"
            />
            <select
              id="transpose-select"
              className="oled-key-select"
              value={transpose}
              onChange={(e) => onTransposeChange(Number(e.target.value))}
              aria-label="Key transpose"
              title="Semitone Key Transpose"
            >
              {[-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map((st) => (
                <option key={st} value={st}>
                  {st === 0 ? 'K0' : st > 0 ? `K+${st}` : `K${st}`}
                </option>
              ))}
            </select>
          </div>

          <canvas ref={vuRef} width={50} height={19} className="vu-meter" aria-hidden="true" />
        </div>

        <button
          id="export-wav-btn"
          type="button"
          className="hw-action-btn"
          onClick={onExportWav}
          disabled={isExporting}
          title="Export 16-bit Stereo WAV Master"
        >
          <Download size={13} />
          {isExporting ? '...' : 'WAV'}
        </button>

        <button
          id="save-mix-btn"
          type="button"
          className="hw-action-btn primary"
          onClick={onOpenSaveModal}
        >
          <Save size={13} />
          SAVE
        </button>

        {user ? (
          <button
            id="sign-out-btn"
            type="button"
            className="hw-action-btn ghost"
            onClick={onSignOut}
            title={`Signed in as ${djName} — click to sign out`}
          >
            <LogOut size={13} />
            <span>{djName.split(' ')[0]}</span>
          </button>
        ) : (
          <button
            id="sign-in-btn"
            type="button"
            className="hw-action-btn"
            onClick={onSignIn}
          >
            <LogIn size={13} />
            SIGN IN
          </button>
        )}
      </div>
    </header>
  );
};
