import React, { useEffect, useState } from 'react';
import { Award, Eye, EyeOff, FolderOpen, HardDrive, LogIn, Save, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import { CLUB_BY_ID, CLUBS } from '../audio/clubs';
import type { DjProfile, MixDocument } from '../types';

interface DjVaultProps {
  user: User | null;
  profile: DjProfile | null;
  userMixes: MixDocument[];
  onSignIn: () => void;
  onSaveProfile: (next: DjProfile) => Promise<void>;
  onLoadMix: (mix: MixDocument) => void;
  onTogglePublic: (mixId: string, nextPublic: boolean) => Promise<void>;
  onDeleteMix: (mixId: string) => Promise<void>;
}

export const DjVault: React.FC<DjVaultProps> = ({
  user,
  profile,
  userMixes,
  onSignIn,
  onSaveProfile,
  onLoadMix,
  onTogglePublic,
  onDeleteMix,
}) => {
  const [djName, setDjName] = useState(profile?.djName || '');
  const [homeClubId, setHomeClubId] = useState(profile?.homeClubId || 'joburg-amapiano');
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setDjName(profile.djName);
      setHomeClubId(profile.homeClubId);
      setBio(profile.bio);
    }
  }, [profile]);

  if (!user) {
    return (
      <section className="mode-panel scrollable-page">
        <div className="empty-hardware-box" style={{ maxWidth: 480, margin: '48px auto' }}>
          <Award size={32} color="var(--club-accent)" />
          <h3>Sign In to Open Your Memory Card Vault</h3>
          <p>
            Save unlimited 16-track arrangements, custom [G] beats, and [H] synth riffs across all 14 global clubs.
          </p>
          <button id="vault-signin-btn" type="button" className="btn btn-primary" onClick={onSignIn}>
            <LogIn size={14} /> Sign in with Google
          </button>
        </div>
      </section>
    );
  }

  const xp = profile?.xp ?? 100;
  const level = Math.floor(xp / 250) + 1;
  const levelProgress = Math.round(((xp % 250) / 250) * 100);
  const rankTitle =
    level >= 8 ? 'Global Headliner' : level >= 5 ? 'Club Resident' : level >= 3 ? 'Crate Digger' : 'Selector';

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      await onSaveProfile({
        ...profile,
        djName: djName.trim() || 'Resident DJ',
        homeClubId,
        bio: bio.trim(),
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mode-panel scrollable-page">
      <div className="mode-header">
        <div className="mode-title-group">
          <span className="mode-badge v">
            <HardDrive size={16} />
          </span>
          <div>
            <h1>Studio Vault &amp; Producer Profile</h1>
            <p>Manage saved multi-track mixes, publish tracks to Global Charts, and track your Club World badges.</p>
          </div>
        </div>
      </div>

      <div className="vault-grid-layout">
        <form className="vault-profile-box" onSubmit={handleProfileSubmit}>
          <div className="vpb-head">
            <span>DJ PASS · LVL {level}</span>
            <em>{rankTitle}</em>
          </div>

          <div className="xp-wrap">
            <div className="xp-labels">
              <span>PRODUCER XP</span>
              <strong>{xp} XP</strong>
            </div>
            <div className="xp-bar-track">
              <div className="xp-bar-fill" style={{ width: `${levelProgress}%` }} />
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="dj-name-input">DJ Alias</label>
            <input
              id="dj-name-input"
              type="text"
              className="hw-input"
              maxLength={60}
              value={djName}
              onChange={(e) => setDjName(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="home-club-select">Home Club</label>
            <select
              id="home-club-select"
              className="hw-select"
              value={homeClubId}
              onChange={(e) => setHomeClubId(e.target.value)}
            >
              {CLUBS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.city} — {c.genre}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="dj-bio-input">Bio</label>
            <textarea
              id="dj-bio-input"
              className="hw-textarea"
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            <Save size={13} /> {saving ? 'Saving...' : 'Save Profile'}
          </button>

          <div className="badge-shelf">
            <span className="toolbar-label">
              VISITED CLUBS ({profile?.playedClubs.length ?? 0}/14)
            </span>
            <div className="badge-list">
              {(profile?.playedClubs || []).map((cid) => {
                const c = CLUB_BY_ID[cid];
                if (!c) return null;
                return (
                  <span
                    key={cid}
                    className="chart-club-chip"
                    style={{ color: c.theme.accent, background: c.theme.accentSoft }}
                  >
                    {c.city}
                  </span>
                );
              })}
            </div>
          </div>
        </form>

        <div>
          {userMixes.length === 0 ? (
            <div className="empty-hardware-box">
              <FolderOpen size={28} style={{ opacity: 0.55 }} />
              <h3>No saved tracks yet</h3>
              <p>Click <strong>SAVE</strong> in the top transport bar to store your first arrangement.</p>
            </div>
          ) : (
            <div className="charts-grid">
              {userMixes.map((mix) => {
                const club = CLUB_BY_ID[mix.clubId] || CLUBS[0];
                const mixId = mix.id || '';
                return (
                  <article key={mixId} className="chart-card">
                    <div className="chart-card-head">
                      <div>
                        <h3>{mix.title}</h3>
                        <div className="chart-author">
                          {club.city} · {mix.genre}
                        </div>
                      </div>
                      <span
                        className="chart-club-chip"
                        style={{
                          color: mix.isPublic ? '#10b981' : '#94a3b8',
                          background: mix.isPublic
                            ? 'rgba(16, 185, 129, 0.16)'
                            : 'rgba(148, 163, 184, 0.12)',
                        }}
                      >
                        {mix.isPublic ? 'PUBLIC' : 'PRIVATE'}
                      </span>
                    </div>

                    <div className="chart-meta-row">
                      <span>{mix.bpm} BPM</span>
                      <span>{mix.bars} BARS</span>
                      <span>{mix.clips.length} BLK</span>
                    </div>

                    <div className="chart-card-foot">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onLoadMix(mix)}
                      >
                        <FolderOpen size={12} /> Open
                      </button>

                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onTogglePublic(mixId, !mix.isPublic)}
                        >
                          {mix.isPublic ? <EyeOff size={12} /> : <Eye size={12} />}
                          {mix.isPublic ? 'Hide' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => onDeleteMix(mixId)}
                          aria-label="Delete mix"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
