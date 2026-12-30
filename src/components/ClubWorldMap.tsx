import React, { useState } from 'react';
import { Disc3, Play, Radio, Sliders } from 'lucide-react';
import { CLUBS } from '../audio/clubs';
import type { ClubDefinition, WorldRegion } from '../types';

interface ClubWorldMapProps {
  activeClubId: string;
  playedClubs: string[];
  onEnterClub: (club: ClubDefinition, autoPlay: boolean) => void;
}

const REGIONS: ('All' | WorldRegion)[] = ['All', 'Africa', 'Europe', 'Americas', 'Asia'];

export const ClubWorldMap: React.FC<ClubWorldMapProps> = ({
  activeClubId,
  playedClubs,
  onEnterClub,
}) => {
  const [regionFilter, setRegionFilter] = useState<'All' | WorldRegion>('All');
  const [hoveredClubId, setHoveredClubId] = useState<string | null>(null);

  const visibleClubs =
    regionFilter === 'All'
      ? CLUBS
      : CLUBS.filter((c) => c.region === regionFilter);

  const spotlightClub =
    CLUBS.find((c) => c.id === (hoveredClubId || activeClubId)) || CLUBS[0];

  return (
    <section className="main-content">
      <div className="clubs-hero">
        <div className="clubs-hero-copy">
          <h1>Ten Iconic Clubs. One Global Groovebox.</h1>
          <p>
            Pick a city, load authentic beat-synced stems on the 8-track timeline, cross-mix
            Johannesburg log drums with London breakbeats or Ibiza pianos, perform live DJ FX,
            export studio WAV masters, and publish to the global charts.
          </p>
          <div className="hero-metrics">
            <div className="metric-chip">
              <strong>10</strong>
              <span>Global Scenes</span>
            </div>
            <div className="metric-chip">
              <strong>58+</strong>
              <span>Synthesized Loops</span>
            </div>
            <div className="metric-chip">
              <strong>16-Bit</strong>
              <span>WAV Master Export</span>
            </div>
            <div className="metric-chip">
              <strong>{playedClubs.length}/10</strong>
              <span>Clubs Visited</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              id="hero-enter-studio-btn"
              type="button"
              className="btn btn-primary"
              onClick={() => onEnterClub(spotlightClub, true)}
            >
              <Play size={15} />
              Drop Into {spotlightClub.city} ({spotlightClub.genre})
            </button>
            <button
              id="hero-open-studio-btn"
              type="button"
              className="btn"
              onClick={() => onEnterClub(spotlightClub, false)}
            >
              <Sliders size={15} />
              Open Studio Deck
            </button>
          </div>
        </div>

        <div className="world-radar" aria-label="Interactive global club map">
          <svg viewBox="0 0 100 58" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <radialGradient id="radarGlow" cx="50%" cy="50%" r="55%">
                <stop offset="0%" stopColor="rgba(245,158,11,0.14)" />
                <stop offset="100%" stopColor="rgba(6,182,212,0.0)" />
              </radialGradient>
            </defs>
            <rect x="0" y="0" width="100" height="58" fill="url(#radarGlow)" />
            {/* Stylized continent silhouettes */}
            <path
              d="M9 14 L26 11 L31 20 L27 29 L22 31 L16 25 L10 21 Z"
              fill="rgba(148,163,184,0.14)"
              stroke="rgba(148,163,184,0.25)"
              strokeWidth="0.3"
            />
            <path
              d="M25 32 L33 34 L35 44 L29 53 L25 46 L23 37 Z"
              fill="rgba(148,163,184,0.14)"
              stroke="rgba(148,163,184,0.25)"
              strokeWidth="0.3"
            />
            <path
              d="M44 13 L58 12 L61 22 L46 24 L43 18 Z"
              fill="rgba(148,163,184,0.14)"
              stroke="rgba(148,163,184,0.25)"
              strokeWidth="0.3"
            />
            <path
              d="M45 25 L59 26 L62 38 L55 50 L49 48 L45 36 Z"
              fill="rgba(148,163,184,0.16)"
              stroke="rgba(148,163,184,0.28)"
              strokeWidth="0.3"
            />
            <path
              d="M61 13 L86 15 L88 28 L76 34 L63 28 Z"
              fill="rgba(148,163,184,0.14)"
              stroke="rgba(148,163,184,0.25)"
              strokeWidth="0.3"
            />
            <path
              d="M78 39 L89 40 L90 49 L80 50 Z"
              fill="rgba(148,163,184,0.14)"
              stroke="rgba(148,163,184,0.25)"
              strokeWidth="0.3"
            />
            {/* Connection arcs from Johannesburg */}
            {CLUBS.map((club) => (
              <line
                key={`arc-${club.id}`}
                x1={56}
                y1={44}
                x2={club.coords.x}
                y2={club.coords.y * 0.58}
                stroke={club.id === spotlightClub.id ? club.theme.accent : 'rgba(255,255,255,0.08)'}
                strokeWidth={club.id === spotlightClub.id ? '0.45' : '0.2'}
                strokeDasharray="1.2 1.2"
              />
            ))}
          </svg>

          {CLUBS.map((club) => {
            const isSelected = club.id === activeClubId;
            return (
              <button
                key={club.id}
                type="button"
                className={`map-pin ${isSelected ? 'active' : ''}`}
                style={{ left: `${club.coords.x}%`, top: `${club.coords.y}%` }}
                onMouseEnter={() => setHoveredClubId(club.id)}
                onMouseLeave={() => setHoveredClubId(null)}
                onClick={() => onEnterClub(club, true)}
                title={`${club.city} — ${club.genre} (${club.bpm} BPM)`}
              >
                <span
                  className="map-pin-dot"
                  style={{ background: club.theme.accent }}
                />
                <span className="map-pin-label">{club.city}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="region-filter-bar">
        <div>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>
            Select Your Club Scene
          </h2>
          <p className="section-sub">
            Classic Clubworld cities plus fresh South African &amp; modern underground genres.
          </p>
        </div>

        <div className="filter-pills" role="tablist" aria-label="Filter clubs by region">
          {REGIONS.map((region) => (
            <button
              key={region}
              type="button"
              className={`filter-pill ${regionFilter === region ? 'active' : ''}`}
              onClick={() => setRegionFilter(region)}
            >
              {region}
            </button>
          ))}
        </div>
      </div>

      <div className="clubs-grid">
        {visibleClubs.map((club) => {
          const isCurrent = club.id === activeClubId;
          return (
            <article
              key={club.id}
              className={`club-card ${isCurrent ? 'selected' : ''}`}
              onMouseEnter={() => setHoveredClubId(club.id)}
              onMouseLeave={() => setHoveredClubId(null)}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="club-card-top">
                  <div>
                    <h3 className="club-city">{club.city}</h3>
                    <div className="club-venue">
                      {club.clubName} · {club.country}
                    </div>
                  </div>
                  <span
                    className="club-badge"
                    style={{
                      color: club.theme.accent,
                      background: club.theme.accentSoft,
                    }}
                  >
                    {club.badge}
                  </span>
                </div>

                <div className="club-genre-line">
                  <span className="club-swatch" style={{ background: club.theme.accent }} />
                  <span>{club.genre}</span>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 500, fontSize: '0.8rem' }}>
                    · {club.subgenre}
                  </span>
                </div>

                <p className="club-desc">{club.description}</p>

                <div className="club-specs">
                  <span>{club.bpm} BPM</span>
                  <span>·</span>
                  <span>{club.musicalKey}</span>
                  <span>·</span>
                  <span>{club.loops.length} Stems</span>
                </div>
              </div>

              <div className="club-card-actions">
                <button
                  id={`play-club-${club.id}`}
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1, background: club.theme.accent }}
                  onClick={() => onEnterClub(club, true)}
                >
                  <Disc3 size={14} />
                  Play Groove
                </button>
                <button
                  id={`open-club-${club.id}`}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onEnterClub(club, false)}
                >
                  <Radio size={14} />
                  Enter Studio
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
