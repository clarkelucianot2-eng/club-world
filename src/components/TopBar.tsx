import React from 'react';
import {
  Disc3,
  Download,
  Globe2,
  Grid3x3,
  HardDrive,
  Layers,
  LogIn,
  LogOut,
  Piano,
  Radio,
  Save,
  TrendingUp,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { ClubDefinition, StudioMode } from '../types';

interface TopBarProps {
  activeMode: StudioMode;
  onChangeMode: (mode: StudioMode) => void;
  activeClub: ClubDefinition;
  onOpenGlobe: () => void;
  isPlaying: boolean;
  isExporting: boolean;
  user: User | null;
  djName: string;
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
  isExporting,
  user,
  djName,
  onExportWav,
  onOpenSaveModal,
  onSignIn,
  onSignOut,
}) => {
  return (
    <header className="hw-topbar">
      {/* Left: eJay Club World Metallic Brand & 14-Club Globe Switcher */}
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
            <span className="cs-brand">
              CLUB WORLD <em>PS</em>
            </span>
            <span className="cs-club">
              <Globe2 size={10} /> {activeClub.city} · {activeClub.genre}
            </span>
          </div>
        </button>
      </div>

      {/* Center: Classic eJay Clubworld Mode Switcher */}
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

      {/* Right: Export / Save / Account */}
      <div className="tb-right">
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
