import React, { useState } from 'react';
import { Disc, Play, Plus, Square } from 'lucide-react';
import { CATEGORY_META, CLUBS } from '../audio/clubs';
import type { LoopCategory, LoopDefinition } from '../types';

interface SampleCrateProps {
  activeClubId: string;
  previewLoopId: string | null;
  onPreviewToggle: (loopId: string) => void;
  onAddLoopToTimeline: (loop: LoopDefinition) => void;
  onDragStartLoop: (loop: LoopDefinition) => void;
}

const CATEGORIES: ('all' | LoopCategory)[] = ['all', 'drums', 'bass', 'chords', 'lead', 'fx'];

export const SampleCrate: React.FC<SampleCrateProps> = ({
  activeClubId,
  previewLoopId,
  onPreviewToggle,
  onAddLoopToTimeline,
  onDragStartLoop,
}) => {
  const [crateClubId, setCrateClubId] = useState<string>(activeClubId);
  const [category, setCategory] = useState<'all' | LoopCategory>('all');

  // Sync crate selector if user switches main club via world map
  React.useEffect(() => {
    setCrateClubId(activeClubId);
  }, [activeClubId]);

  const selectedClub = CLUBS.find((c) => c.id === crateClubId) || CLUBS[0];
  const loops =
    category === 'all'
      ? selectedClub.loops
      : selectedClub.loops.filter((l) => l.category === category);

  return (
    <aside className="hardware-panel" aria-label="Loop Sample Crate">
      <div className="panel-header">
        <div className="panel-title">
          <Disc size={15} />
          Sample Crate
        </div>
        <span className="led-label" style={{ fontFamily: 'var(--font-mono)' }}>
          CROSS-MIX READY
        </span>
      </div>

      <div className="crate-controls">
        <select
          id="crate-club-select"
          className="crate-select"
          value={crateClubId}
          onChange={(e) => setCrateClubId(e.target.value)}
          aria-label="Browse loops by club genre"
        >
          {CLUBS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.city} — {c.genre} ({c.bpm} BPM)
            </option>
          ))}
        </select>

        <div className="category-tabs" role="tablist">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`cat-tab ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat === 'all' ? 'All' : CATEGORY_META[cat].short}
            </button>
          ))}
        </div>
      </div>

      <div className="loop-list">
        {loops.map((loop) => {
          const meta = CATEGORY_META[loop.category];
          const isPreviewing = previewLoopId === loop.id;
          return (
            <div
              key={loop.id}
              className="loop-item"
              style={{ borderLeftColor: meta.color }}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', loop.id);
                e.dataTransfer.effectAllowed = 'copy';
                onDragStartLoop(loop);
              }}
            >
              <div className="loop-item-head">
                <div style={{ minWidth: 0 }}>
                  <div className="loop-name">{loop.name}</div>
                  <div className="loop-meta">
                    {meta.label} · {loop.bars} {loop.bars === 1 ? 'Bar' : 'Bars'}
                  </div>
                </div>
                <span
                  className="mix-tag"
                  style={{
                    color: meta.color,
                    borderColor: 'transparent',
                    background: meta.bg,
                  }}
                >
                  {meta.short}
                </span>
              </div>

              <div className="loop-wave-row" aria-hidden="true">
                {loop.previewBars.map((h, i) => (
                  <span
                    key={i}
                    className="loop-wave-bar"
                    style={{
                      height: `${Math.max(18, Math.round(h * 100))}%`,
                      background: meta.color,
                    }}
                  />
                ))}
              </div>

              <div className="loop-actions">
                <button
                  type="button"
                  className={`btn btn-sm ${isPreviewing ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => onPreviewToggle(loop.id)}
                >
                  {isPreviewing ? <Square size={12} /> : <Play size={12} />}
                  {isPreviewing ? 'Stop' : 'Preview'}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onAddLoopToTimeline(loop)}
                  title="Drop loop onto arrangement timeline"
                >
                  <Plus size={13} />
                  Add
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
