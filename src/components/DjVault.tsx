import React, { useEffect, useState } from 'react';
import { Award, Eye, EyeOff, FolderOpen, LogIn, Save, Trash2 } from 'lucide-react';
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
      <section className="main-content">
        <div className="empty-state" style={{ maxWidth: 540, margin: '40px auto' }}>
          <Award size={36} style={{ marginBottom: 10, color: 'var(--accent-amber)' }} />
          <h2 style={{ margin: '0 0 8px', color: 'var(--text-primary)' }}>
            Sign In to Open Your Studio Vault
          </h2>
          <p style={{ margin: '0 0 18px', fontSize: '0.9rem' }}>
            Save unlimited private and public multi-track arrangements, build your DJ Producer profile, and track Club World XP across all 10 global scenes.
          </p>
          <button id="vault-signin-btn" type="button" className="btn btn-primary" onClick={onSignIn}>
            <LogIn size={15} />
            Sign in with Google
          </button>
        </div>
      </section>
    );
  }

  const xp = profile?.xp ?? 100;
  const level = Math.floor(xp / 250) + 1;
  const levelProgress = Math.round(((xp % 250) / 250) * 100);
  const rankTitle =
    level >= 8 ? 'Global Headliner' : level >= 5 ? 'Club Resident' : level >= 3 ? 'Crate Digger' : 'Bedroom Selector';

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
    <section className="main-content">
      <div className="section-header">
        <div>
          <h1>My Studio Vault &amp; DJ Profile</h1>
          <p className="section-sub">
            Manage your saved arrangements, publish tracks to the Global Charts, and customize your producer identity.
          </p>
        </div>
      </div>

      <div className="vault-layout">
        <aside className="hardware-panel">
          <div className="panel-header">
            <div className="panel-title">
              <Award size={15} />
              DJ Producer Card
            </div>
            <span className="mix-tag" style={{ color: 'var(--accent-amber)' }}>
              LVL {level} · {rankTitle}
            </span>
          </div>

          <form className="profile-card" onSubmit={handleProfileSubmit}>
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.72rem',
                  marginBottom: 6,
                }}
              >
                <span>PRODUCER XP</span>
                <span style={{ color: 'var(--accent-amber)' }}>{xp} XP</span>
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
                className="text-input"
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
                className="crate-select"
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
                className="text-area"
                maxLength={240}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={14} />
              {saving ? 'Saving Profile...' : 'Save DJ Profile'}
            </button>

            <div>
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 6,
                }}
              >
                Club Badges Unlocked ({profile?.playedClubs.length ?? 0}/10)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {(profile?.playedClubs || []).map((cid) => {
                  const c = CLUB_BY_ID[cid];
                  if (!c) return null;
                  return (
                    <span
                      key={cid}
                      className="club-badge"
                      style={{ color: c.theme.accent, background: c.theme.accentSoft }}
                    >
                      {c.city}
                    </span>
                  );
                })}
              </div>
            </div>
          </form>
        </aside>

        <div>
          {userMixes.length === 0 ? (
            <div className="empty-state">
              <FolderOpen size={30} style={{ marginBottom: 8, opacity: 0.6 }} />
              <h3 style={{ margin: '0 0 6px', color: 'var(--text-primary)' }}>
                Your Vault is empty
              </h3>
              <p style={{ margin: 0, fontSize: '0.88rem' }}>
                Hit <strong>Save Mix</strong> in the Studio top bar to store your first arrangement here.
              </p>
            </div>
          ) : (
            <div className="mixes-grid">
              {userMixes.map((mix) => {
                const club = CLUB_BY_ID[mix.clubId] || CLUBS[0];
                const mixId = mix.id || '';
                return (
                  <article key={mixId} className="mix-card">
                    <div className="mix-card-head">
                      <div>
                        <h3 className="mix-card-title">{mix.title}</h3>
                        <div className="mix-card-author">
                          {club.city} · {mix.genre}
                        </div>
                      </div>
                      <span
                        className="club-badge"
                        style={{
                          color: mix.isPublic ? 'var(--accent-emerald)' : 'var(--text-secondary)',
                          background: mix.isPublic
                            ? 'rgba(16, 185, 129, 0.16)'
                            : 'rgba(255,255,255,0.06)',
                        }}
                      >
                        {mix.isPublic ? 'PUBLIC' : 'PRIVATE'}
                      </span>
                    </div>

                    <div className="mix-tags">
                      <span className="mix-tag">{mix.bpm} BPM</span>
                      <span className="mix-tag">{mix.bars} Bars</span>
                      <span className="mix-tag">{mix.clips.length} Clips</span>
                    </div>

                    <div className="mix-card-footer">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onLoadMix(mix)}
                      >
                        <FolderOpen size={13} />
                        Open in Studio
                      </button>

                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onTogglePublic(mixId, !mix.isPublic)}
                          title={mix.isPublic ? 'Make Private' : 'Publish to Global Charts'}
                        >
                          {mix.isPublic ? <EyeOff size={13} /> : <Eye size={13} />}
                          {mix.isPublic ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => onDeleteMix(mixId)}
                          title="Delete mix permanently"
                        >
                          <Trash2 size={13} />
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
