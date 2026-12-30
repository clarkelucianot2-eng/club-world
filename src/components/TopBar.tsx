import React from 'react';
import {
  Download,
  Globe2,
  HardDrive,
  LogIn,
  LogOut,
  Pause,
  Play,
  Repeat,
  Save,
  Sliders,
  Square,
  TrendingUp,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppView, ClubDefinition } from '../types';

interface TopBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  activeClub: ClubDefinition;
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
  activeView,
  onChangeView,
  activeClub,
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
  const bar = Math.floor(currentStep / 16) + 1;
  const beat = Math.floor((currentStep % 16) / 4) + 1;
  const sixteenth = (currentStep % 4) + 1;

  return (
    <header className="top-bar">
      <div className="brand-cluster">
        <button
          id="brand-home-btn"
          type="button"
          className="brand-logo"
          onClick={() => onChangeView('clubs')}
        >
          <div className={`brand-disc ${isPlaying ? 'spinning' : ''}`} />
          <div>
            <div className="brand-title">Club World</div>
            <div className="brand-sub">
              {activeClub.city} · {activeClub.genre}
            </div>
          </div>
        </button>

        <nav className="nav-tabs" aria-label="Primary navigation">
          <button
            id="nav-clubs"
            type="button"
            className={`nav-tab ${activeView === 'clubs' ? 'active' : ''}`}
            onClick={() => onChangeView('clubs')}
          >
            <Globe2 size={15} />
            Clubs
          </button>
          <button
            id="nav-studio"
            type="button"
            className={`nav-tab ${activeView === 'studio' ? 'active' : ''}`}
            onClick={() => onChangeView('studio')}
          >
            <Sliders size={15} />
            Studio
          </button>
          <button
            id="nav-charts"
            type="button"
            className={`nav-tab ${activeView === 'charts' ? 'active' : ''}`}
            onClick={() => onChangeView('charts')}
          >
            <TrendingUp size={15} />
            Charts
          </button>
          <button
            id="nav-vault"
            type="button"
            className={`nav-tab ${activeView === 'vault' ? 'active' : ''}`}
            onClick={() => onChangeView('vault')}
          >
            <HardDrive size={15} />
            My Vault
          </button>
        </nav>
      </div>

      <div className="transport-deck" aria-label="Transport controls">
        <button
          id="transport-play-btn"
          type="button"
          className={`transport-btn ${isPlaying ? 'play-active' : ''}`}
          onClick={onPlayToggle}
          title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
        >
          {isPlaying ? <Pause size={15} /> : <Play size={15} />}
        </button>
        <button
          id="transport-stop-btn"
          type="button"
          className="transport-btn"
          onClick={onStop}
          title="Stop & Rewind"
        >
          <Square size={14} />
        </button>
        <button
          id="transport-loop-btn"
          type="button"
          className={`transport-btn ${loopEnabled ? 'loop-active' : ''}`}
          onClick={onLoopToggle}
          title="Toggle Loop Cycle"
        >
          <Repeat size={14} />
        </button>

        <div className="led-readout">
          <div className="led-cell">
            <span className="led-label">BAR:BEAT</span>
            <span className="led-value">
              {String(bar).padStart(2, '0')}:{beat}.{sixteenth}
            </span>
          </div>
          <div className="led-cell">
            <span className="led-label">BPM</span>
            <span className="led-value cyan">{bpm}</span>
          </div>
        </div>

        <div className="bpm-control">
          <input
            id="bpm-slider"
            type="range"
            min={75}
            max={185}
            value={bpm}
            onChange={(e) => onBpmChange(Number(e.target.value))}
            aria-label="Tempo BPM"
          />
        </div>

        <select
          id="transpose-select"
          className="crate-select"
          style={{ width: 'auto', padding: '5px 8px', fontSize: '0.75rem' }}
          value={transpose}
          onChange={(e) => onTransposeChange(Number(e.target.value))}
          aria-label="Key transpose"
          title="Key Transpose (semitones)"
        >
          {[-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map((st) => (
            <option key={st} value={st}>
              Key {st === 0 ? '0' : st > 0 ? `+${st}` : st}
            </option>
          ))}
        </select>
      </div>

      <div className="action-cluster">
        <button
          id="export-wav-btn"
          type="button"
          className="btn btn-sm"
          onClick={onExportWav}
          disabled={isExporting}
          title="Render stereo 16-bit WAV audio file"
        >
          <Download size={14} />
          {isExporting ? 'Rendering...' : 'WAV'}
        </button>
        <button
          id="save-mix-btn"
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onOpenSaveModal}
        >
          <Save size={14} />
          Save Mix
        </button>

        {user ? (
          <button
            id="sign-out-btn"
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onSignOut}
            title={`Signed in as ${djName} — click to sign out`}
          >
            <LogOut size={14} />
            {djName.split(' ')[0]}
          </button>
        ) : (
          <button
            id="sign-in-btn"
            type="button"
            className="btn btn-sm"
            onClick={onSignIn}
          >
            <LogIn size={14} />
            Sign in with Google
          </button>
        )}
      </div>
    </header>
  );
};
