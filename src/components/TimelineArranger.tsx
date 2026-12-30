import React, { useState } from 'react';
import {
  Copy,
  Layers,
  Minus,
  Plus,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CATEGORY_META, LOOP_BY_ID } from '../audio/clubs';
import type { ClubDefinition, CustomPattern, TimelineClip, TrackState } from '../types';

interface TimelineArrangerProps {
  activeClub: ClubDefinition;
  mixTitle: string;
  onMixTitleChange: (title: string) => void;
  bars: number;
  onBarsChange: (bars: number) => void;
  clips: TimelineClip[];
  trackStates: TrackState[];
  currentStep: number;
  isPlaying: boolean;
  customPattern: CustomPattern;
  onUpdateCustomPattern: (pattern: CustomPattern) => void;
  onSeekBar: (bar: number) => void;
  onDropLoopAt: (loopId: string, trackIndex: number, startBar: number) => void;
  onMoveClip: (clipId: string, trackIndex: number, startBar: number) => void;
  onResizeClip: (clipId: string, deltaBars: number) => void;
  onDuplicateClip: (clipId: string) => void;
  onDeleteClip: (clipId: string) => void;
  onUpdateTrack: (trackIndex: number, patch: Partial<TrackState>) => void;
  onLoadStarterGroove: () => void;
  onAutoRemix: () => void;
  onClearTimeline: () => void;
}

const LOGDRUM_PITCHES = [38, 41, 43, 44, 46, 48, 51];

export const TimelineArranger: React.FC<TimelineArrangerProps> = ({
  activeClub,
  mixTitle,
  onMixTitleChange,
  bars,
  onBarsChange,
  clips,
  trackStates,
  currentStep,
  isPlaying,
  customPattern,
  onUpdateCustomPattern,
  onSeekBar,
  onDropLoopAt,
  onMoveClip,
  onResizeClip,
  onDuplicateClip,
  onDeleteClip,
  onUpdateTrack,
  onLoadStarterGroove,
  onAutoRemix,
  onClearTimeline,
}) => {
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ track: number; bar: number } | null>(null);
  const [showBeatmaker, setShowBeatmaker] = useState(false);

  const currentBar = Math.floor(currentStep / 16);
  const currentStepInBar = currentStep % 16;
  const playheadPercent = ((currentStep / (bars * 16)) * 100).toFixed(3);

  const togglePatternStep = (row: 'kick' | 'snare' | 'hat' | 'logdrum', stepIdx: number) => {
    const nextRow = [...customPattern[row]];
    nextRow[stepIdx] = !nextRow[stepIdx];
    onUpdateCustomPattern({
      ...customPattern,
      enabled: true,
      [row]: nextRow,
    });
  };

  const cycleLogNote = (stepIdx: number) => {
    const current = customPattern.logdrumNotes[stepIdx] ?? 41;
    const idx = LOGDRUM_PITCHES.indexOf(current);
    const nextNote = LOGDRUM_PITCHES[(idx + 1) % LOGDRUM_PITCHES.length];
    const nextNotes = [...customPattern.logdrumNotes];
    nextNotes[stepIdx] = nextNote;
    onUpdateCustomPattern({ ...customPattern, logdrumNotes: nextNotes });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section className="hardware-panel" aria-label="8-Track Loop Timeline Arranger">
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="panel-title">
              <Layers size={15} />
              8-Track Arranger
            </div>
            <input
              id="mix-title-input"
              type="text"
              className="text-input"
              style={{ width: 210, padding: '5px 9px', fontSize: '0.82rem', fontWeight: 600 }}
              value={mixTitle}
              maxLength={80}
              onChange={(e) => onMixTitleChange(e.target.value)}
              placeholder="Track Title..."
              aria-label="Mix title"
            />
          </div>

          <div className="timeline-toolbar">
            <select
              id="bars-length-select"
              className="crate-select"
              style={{ width: 'auto', padding: '5px 8px', fontSize: '0.76rem' }}
              value={bars}
              onChange={(e) => onBarsChange(Number(e.target.value))}
              aria-label="Arrangement length in bars"
            >
              <option value={8}>8 Bars</option>
              <option value={16}>16 Bars</option>
              <option value={32}>32 Bars</option>
            </select>

            <button
              id="load-starter-btn"
              type="button"
              className="btn btn-sm"
              onClick={onLoadStarterGroove}
              title={`Load ${activeClub.city} starter arrangement`}
            >
              <Sparkles size={13} />
              Club Starter
            </button>

            <button
              id="auto-remix-btn"
              type="button"
              className="btn btn-sm"
              onClick={onAutoRemix}
              title="Generate a fresh beat-synced remix arrangement"
            >
              <Shuffle size={13} />
              Auto-Remix
            </button>

            <button
              id="toggle-beatmaker-btn"
              type="button"
              className={`btn btn-sm ${showBeatmaker || customPattern.enabled ? 'btn-primary' : ''}`}
              onClick={() => setShowBeatmaker((v) => !v)}
            >
              <SlidersHorizontal size={13} />
              16-Step Lab {customPattern.enabled ? '●' : ''}
            </button>

            <button
              id="clear-timeline-btn"
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onClearTimeline}
              title="Clear all clips"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        <div className="timeline-scroll">
          <div className="timeline-grid" style={{ minWidth: `${Math.max(760, bars * 78 + 168)}px` }}>
            {/* Ruler */}
            <div className="timeline-ruler">
              <div className="ruler-corner">TRACKS / MIX</div>
              <div
                className="ruler-bars"
                style={{ gridTemplateColumns: `repeat(${bars}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: bars }, (_, b) => (
                  <button
                    key={b}
                    type="button"
                    className={`ruler-bar-cell ${b === currentBar ? 'current-bar' : ''}`}
                    onClick={() => onSeekBar(b)}
                  >
                    BAR {b + 1}
                  </button>
                ))}
                <div className="playhead-line" style={{ left: `${playheadPercent}%` }} />
              </div>
            </div>

            {/* 8 Tracks */}
            {trackStates.map((track) => {
              const trackClips = clips.filter((c) => c.trackIndex === track.index);
              return (
                <div key={track.index} className="track-row">
                  <div className="track-header">
                    <div className="track-header-top">
                      <span className="track-label">{track.name}</span>
                      <div className="track-ms-btns">
                        <button
                          type="button"
                          className={`ms-btn ${track.muted ? 'muted' : ''}`}
                          onClick={() => onUpdateTrack(track.index, { muted: !track.muted })}
                          title="Mute track"
                        >
                          M
                        </button>
                        <button
                          type="button"
                          className={`ms-btn ${track.solo ? 'solo' : ''}`}
                          onClick={() => onUpdateTrack(track.index, { solo: !track.solo })}
                          title="Solo track"
                        >
                          S
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      className="track-fader"
                      min={0}
                      max={1.2}
                      step={0.05}
                      value={track.gain}
                      onChange={(e) => onUpdateTrack(track.index, { gain: Number(e.target.value) })}
                      aria-label={`${track.name} volume`}
                    />
                  </div>

                  <div
                    className="track-lane"
                    style={{ gridTemplateColumns: `repeat(${bars}, minmax(0, 1fr))` }}
                  >
                    {Array.from({ length: bars }, (_, b) => {
                      const isOver =
                        dropTarget?.track === track.index && dropTarget?.bar === b;
                      return (
                        <div
                          key={b}
                          className={`lane-cell ${isOver ? 'drop-over' : ''}`}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDropTarget({ track: track.index, bar: b });
                          }}
                          onDragLeave={() => setDropTarget(null)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setDropTarget(null);
                            const payload = e.dataTransfer.getData('text/plain');
                            if (!payload) return;
                            if (payload.startsWith('clip:')) {
                              onMoveClip(payload.slice(5), track.index, b);
                            } else {
                              onDropLoopAt(payload, track.index, b);
                            }
                          }}
                        />
                      );
                    })}

                    <div className="playhead-line" style={{ left: `${playheadPercent}%` }} />

                    {trackClips.map((clip) => {
                      const loopDef = LOOP_BY_ID[clip.loopId];
                      if (!loopDef) return null;
                      const meta = CATEGORY_META[loopDef.category];
                      const leftPct = (clip.startBar / bars) * 100;
                      const widthPct = (Math.min(clip.lengthBars, bars - clip.startBar) / bars) * 100;
                      const isSelected = selectedClipId === clip.id;

                      return (
                        <div
                          key={clip.id}
                          className={`clip-block ${isSelected ? 'selected' : ''}`}
                          style={{
                            left: `calc(${leftPct}% + 2px)`,
                            width: `calc(${widthPct}% - 4px)`,
                            background: `linear-gradient(180deg, ${meta.color}dd 0%, ${meta.color}99 100%)`,
                            opacity: track.muted ? 0.35 : 1,
                          }}
                          draggable
                          onClick={() => setSelectedClipId(clip.id)}
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', `clip:${clip.id}`);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          title={`${loopDef.name} (${clip.lengthBars} bars) — drag to move`}
                        >
                          <div className="clip-top">
                            <span className="clip-title">{loopDef.name}</span>
                            <div className="clip-controls">
                              <button
                                type="button"
                                className="clip-mini-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onResizeClip(clip.id, -1);
                                }}
                                title="Shorten by 1 bar"
                              >
                                <Minus size={10} />
                              </button>
                              <button
                                type="button"
                                className="clip-mini-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onResizeClip(clip.id, 1);
                                }}
                                title="Extend by 1 bar"
                              >
                                <Plus size={10} />
                              </button>
                              <button
                                type="button"
                                className="clip-mini-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDuplicateClip(clip.id);
                                }}
                                title="Duplicate clip"
                              >
                                <Copy size={10} />
                              </button>
                              <button
                                type="button"
                                className="clip-mini-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteClip(clip.id);
                                }}
                                title="Remove clip"
                              >
                                ×
                              </button>
                            </div>
                          </div>

                          <div className="clip-wave" aria-hidden="true">
                            {loopDef.previewBars.map((h, idx) => (
                              <span
                                key={idx}
                                style={{ height: `${Math.max(20, Math.round(h * 100))}%` }}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {showBeatmaker && (
        <section className="hardware-panel" aria-label="16-Step Custom Beatmaker Lab">
          <div className="panel-header">
            <div className="panel-title">
              <SlidersHorizontal size={15} />
              16-Step Beatmaker &amp; Log Drum Lab
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={customPattern.enabled}
                  onChange={(e) =>
                    onUpdateCustomPattern({ ...customPattern, enabled: e.target.checked })
                  }
                />
                Layer Over Mix
              </label>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  onUpdateCustomPattern({
                    ...customPattern,
                    kick: new Array(16).fill(false),
                    snare: new Array(16).fill(false),
                    hat: new Array(16).fill(false),
                    logdrum: new Array(16).fill(false),
                  })
                }
              >
                Clear Steps
              </button>
            </div>
          </div>

          <div className="beatmaker-body">
            {(
              [
                { key: 'kick', label: '909 KICK', cls: 'on-kick' },
                { key: 'snare', label: 'SNARE', cls: 'on-snare' },
                { key: 'hat', label: 'HI-HAT', cls: 'on-hat' },
                { key: 'logdrum', label: 'LOG DRUM', cls: 'on-log' },
              ] as const
            ).map((row) => (
              <div key={row.key} className="step-row">
                <span className="step-row-label">{row.label}</span>
                {customPattern[row.key].map((active, stepIdx) => (
                  <button
                    key={stepIdx}
                    type="button"
                    className={`step-pad ${active ? row.cls : ''} ${
                      isPlaying && currentStepInBar === stepIdx ? 'active-step' : ''
                    }`}
                    onClick={() => togglePatternStep(row.key, stepIdx)}
                    onContextMenu={(e) => {
                      if (row.key === 'logdrum') {
                        e.preventDefault();
                        cycleLogNote(stepIdx);
                      }
                    }}
                    title={
                      row.key === 'logdrum'
                        ? `Step ${stepIdx + 1} (MIDI ${customPattern.logdrumNotes[stepIdx]}) — right-click to change pitch`
                        : `${row.label} step ${stepIdx + 1}`
                    }
                  />
                ))}
              </div>
            ))}
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Tip: Toggle steps to layer custom drums and Amapiano log drums live over your arrangement. Right-click a Log Drum step to shift its pitch.
            </span>
          </div>
        </section>
      )}
    </div>
  );
};
