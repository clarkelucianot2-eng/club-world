import React, { useMemo, useState } from 'react';
import { GitFork, Heart, Play, Search, Square, TrendingUp } from 'lucide-react';
import { CLUB_BY_ID, CLUBS } from '../audio/clubs';
import type { MixDocument, MixLike } from '../types';

interface CommunityChartsProps {
  mixes: MixDocument[];
  likes: MixLike[];
  currentUserId: string | null;
  playingMixId: string | null;
  isPlaying: boolean;
  onPlayMix: (mix: MixDocument) => void;
  onRemixMix: (mix: MixDocument) => void;
  onToggleLike: (mixId: string, currentlyLiked: boolean) => void;
  onGoToStudio: () => void;
}

export const CommunityCharts: React.FC<CommunityChartsProps> = ({
  mixes,
  likes,
  currentUserId,
  playingMixId,
  isPlaying,
  onPlayMix,
  onRemixMix,
  onToggleLike,
  onGoToStudio,
}) => {
  const [clubFilter, setClubFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'likes'>('latest');

  const likeCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const lk of likes) map[lk.mixId] = (map[lk.mixId] || 0) + 1;
    return map;
  }, [likes]);

  const userLikedIds = useMemo(() => {
    const set = new Set<string>();
    if (!currentUserId) return set;
    for (const lk of likes) {
      if (lk.ownerId === currentUserId) set.add(lk.mixId);
    }
    return set;
  }, [likes, currentUserId]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = mixes.filter((m) => {
      if (clubFilter !== 'all' && m.clubId !== clubFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.ownerName.toLowerCase().includes(q) ||
        m.genre.toLowerCase().includes(q)
      );
    });
    if (sortBy === 'likes') {
      return [...list].sort(
        (a, b) => (likeCounts[b.id || ''] || 0) - (likeCounts[a.id || ''] || 0),
      );
    }
    return list;
  }, [mixes, clubFilter, searchTerm, sortBy, likeCounts]);

  return (
    <section className="mode-panel scrollable-page">
      <div className="mode-header">
        <div className="mode-title-group">
          <span className="mode-badge c">
            <TrendingUp size={16} />
          </span>
          <div>
            <h1>Global Club Charts</h1>
            <p>Stream community sound-block arrangements live, drop likes, or fork any mix straight into your Arranger.</p>
          </div>
        </div>

        <div className="mode-controls">
          <div style={{ position: 'relative' }}>
            <Search
              size={13}
              style={{
                position: 'absolute',
                left: 9,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              id="charts-search-input"
              type="search"
              className="hw-input"
              style={{ paddingLeft: 28, width: 190 }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search title, DJ, genre..."
            />
          </div>

          <select
            id="charts-club-filter"
            className="hw-select"
            value={clubFilter}
            onChange={(e) => setClubFilter(e.target.value)}
            aria-label="Filter charts by club"
          >
            <option value="all">ALL 14 CLUBS</option>
            {CLUBS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.city} — {c.genre}
              </option>
            ))}
          </select>

          <select
            id="charts-sort-select"
            className="hw-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'latest' | 'likes')}
            aria-label="Sort mixes"
          >
            <option value="latest">Newest First</option>
            <option value="likes">Most Liked</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-hardware-box">
          <TrendingUp size={28} style={{ opacity: 0.55 }} />
          <h3>No published tracks match yet</h3>
          <p>Arrange sound blocks in the Studio and click <strong>SAVE</strong> to publish to the Global Charts.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={onGoToStudio}>
            Back to Arranger
          </button>
        </div>
      ) : (
        <div className="charts-grid">
          {filtered.map((mix) => {
            const club = CLUB_BY_ID[mix.clubId] || CLUBS[0];
            const mixId = mix.id || '';
            const count = likeCounts[mixId] || 0;
            const liked = userLikedIds.has(mixId);
            const activeHere = isPlaying && playingMixId === mixId;

            return (
              <article key={mixId} className="chart-card">
                <div className="chart-card-head">
                  <div>
                    <h3>{mix.title}</h3>
                    <div className="chart-author">
                      {mix.ownerName}
                      {mix.remixedFromTitle ? ` · Remix of ${mix.remixedFromTitle}` : ''}
                    </div>
                  </div>
                  <span className="chart-club-chip" style={{ color: club.theme.accent, background: club.theme.accentSoft }}>
                    {club.city}
                  </span>
                </div>

                <div className="chart-meta-row">
                  <span>{mix.genre}</span>
                  <span>{mix.bpm} BPM</span>
                  <span>{mix.bars} BARS</span>
                  <span>{mix.clips.length} BLK</span>
                </div>

                <div className="chart-card-foot">
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${activeHere ? 'btn-primary' : ''}`}
                      onClick={() => onPlayMix(mix)}
                    >
                      {activeHere ? <Square size={12} /> : <Play size={12} />}
                      {activeHere ? 'Stop' : 'Play'}
                    </button>
                    <button type="button" className="btn btn-sm" onClick={() => onRemixMix(mix)}>
                      <GitFork size={12} /> Remix
                    </button>
                  </div>

                  <button
                    type="button"
                    className={`btn btn-sm ${liked ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => onToggleLike(mixId, liked)}
                  >
                    <Heart size={12} fill={liked ? 'currentColor' : 'none'} />
                    {count}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
