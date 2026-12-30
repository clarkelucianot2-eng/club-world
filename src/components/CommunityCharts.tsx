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
    for (const lk of likes) {
      map[lk.mixId] = (map[lk.mixId] || 0) + 1;
    }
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
    <section className="main-content">
      <div className="section-header">
        <div>
          <h1>Global Club Charts</h1>
          <p className="section-sub">
            Stream community arrangements live in your browser, drop likes, or fork any mix straight into your Studio.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              id="charts-search-input"
              type="search"
              className="text-input"
              style={{ paddingLeft: 30, width: 210 }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search title, DJ, genre..."
            />
          </div>

          <select
            id="charts-club-filter"
            className="crate-select"
            style={{ width: 'auto' }}
            value={clubFilter}
            onChange={(e) => setClubFilter(e.target.value)}
            aria-label="Filter charts by club"
          >
            <option value="all">All 10 Clubs</option>
            {CLUBS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.city} — {c.genre}
              </option>
            ))}
          </select>

          <select
            id="charts-sort-select"
            className="crate-select"
            style={{ width: 'auto' }}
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
        <div className="empty-state">
          <TrendingUp size={32} style={{ marginBottom: 10, opacity: 0.6 }} />
          <h3 style={{ margin: '0 0 6px', color: 'var(--text-primary)' }}>
            No published mixes match yet
          </h3>
          <p style={{ margin: '0 0 16px', fontSize: '0.88rem' }}>
            Be the first DJ to drop a track onto the Club World global chart.
          </p>
          <button type="button" className="btn btn-primary" onClick={onGoToStudio}>
            Open Studio &amp; Publish First Track
          </button>
        </div>
      ) : (
        <div className="mixes-grid">
          {filtered.map((mix) => {
            const club = CLUB_BY_ID[mix.clubId] || CLUBS[0];
            const mixId = mix.id || '';
            const count = likeCounts[mixId] || 0;
            const liked = userLikedIds.has(mixId);
            const activeHere = isPlaying && playingMixId === mixId;

            return (
              <article key={mixId} className="mix-card">
                <div className="mix-card-head">
                  <div>
                    <h3 className="mix-card-title">{mix.title}</h3>
                    <div className="mix-card-author">
                      by <strong>{mix.ownerName}</strong>
                      {mix.remixedFromTitle ? ` · Remix of ${mix.remixedFromTitle}` : ''}
                    </div>
                  </div>
                  <span
                    className="club-badge"
                    style={{
                      color: club.theme.accent,
                      background: club.theme.accentSoft,
                    }}
                  >
                    {club.city}
                  </span>
                </div>

                <div className="mix-tags">
                  <span className="mix-tag">{mix.genre}</span>
                  <span className="mix-tag">{mix.bpm} BPM</span>
                  <span className="mix-tag">{mix.bars} Bars</span>
                  <span className="mix-tag">{mix.clips.length} Clips</span>
                </div>

                <div className="mix-card-footer">
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${activeHere ? 'btn-primary' : ''}`}
                      onClick={() => onPlayMix(mix)}
                    >
                      {activeHere ? <Square size={13} /> : <Play size={13} />}
                      {activeHere ? 'Playing' : 'Stream'}
                    </button>

                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onRemixMix(mix)}
                      title="Load this arrangement into your Studio to remix"
                    >
                      <GitFork size={13} />
                      Remix
                    </button>
                  </div>

                  <button
                    type="button"
                    className={`btn btn-sm ${liked ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => onToggleLike(mixId, liked)}
                    title={liked ? 'Unlike track' : 'Like track'}
                  >
                    <Heart size={13} fill={liked ? 'currentColor' : 'none'} />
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
