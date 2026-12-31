import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Eraser,
  Hand,
  Minus,
  MousePointerClick,
  Play,
  Plus,
  Redo2,
  Shuffle,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Volume2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ALL_LOOPS, CATEGORY_META, CLUB_BY_ID, CLUBS, resolveLoop } from '../audio/clubs';
import { audioEngine } from '../audio/engine';
import type {
  ClubDefinition,
  FxState,
  LoopCategory,
  LoopDefinition,
  SnapResolution,
  TimelineClip,
  ToolMode,
  TrackState,
} from '../types';

interface EjayArrangerProps {
  activeClub: ClubDefinition;
  mixTitle: string;
  onMixTitleChange: (title: string) => void;
  bars: number;
  onBarsChange: (bars: number) => void;
  loopStartBar: number;
  loopEndBar: number;
  onLoopRangeChange: (start: number, end: number) => void;
  clips: TimelineClip[];
  userLoops: LoopDefinition[];
  trackStates: TrackState[];
  activeTracks: Set<number>;
  currentStep: number;
  isPlaying: boolean;
  followTrack: boolean;
  previewLoopId: string | null;
  fxState: FxState;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onPreviewToggle: (loopId: string) => void;
  onSeekBar: (bar: number) => void;
  onPlaceClip: (loopId: string, trackIndex: number, startBar: number, lengthBars?: number) => void;
  onMoveClip: (clipId: string, trackIndex: number, startBar: number, clone: boolean) => void;
  onResizeClip: (clipId: string, newStartBar: number, newLengthBars: number) => void;
  onDeleteClip: (clipId: string) => void;
  onDuplicateClip: (clipId: string) => void;
  onUpdateTrack: (trackIndex: number, patch: Partial<TrackState>) => void;
  onFxChange: (patch: Partial<FxState>) => void;
  onLoadStarterGroove: () => void;
  onAutoRemix: () => void;
  onClearTimeline: () => void;
  onOpenMode: (mode: 'groove' | 'hyper') => void;
}

const ZOOM_LEVELS = [76, 108, 144, 192];
const TRACK_HEIGHT = 46;
const RULER_HEIGHT = 36;
const HEADER_WIDTH = 186;

const CATEGORY_TABS: ('all' | LoopCategory)[] = [
  'all',
  'drums',
  'bass',
  'chords',
  'lead',
  'fx',
  'user',
];

type DragSession =
  | {
      kind: 'vault';
      loop: LoopDefinition;
      startX: number;
      startY: number;
      clientX: number;
      clientY: number;
      moved: boolean;
      targetTrack: number | null;
      targetBar: number | null;
    }
  | {
      kind: 'move';
      clip: TimelineClip;
      loop: LoopDefinition;
      grabOffsetBars: number;
      clone: boolean;
      startX: number;
      startY: number;
      clientX: number;
      clientY: number;
      moved: boolean;
      targetTrack: number | null;
      targetBar: number | null;
    }
  | {
      kind: 'resize-right' | 'resize-left';
      clip: TimelineClip;
      loop: LoopDefinition;
      startX: number;
      origStartBar: number;
      origLengthBars: number;
      previewStartBar: number;
      previewLengthBars: number;
    }
  | {
      kind: 'loop-start' | 'loop-end';
      startX: number;
      origStart: number;
      origEnd: number;
    };

function formatBarPos(bar: number): string {
  const whole = Math.floor(bar) + 1;
  const frac = Math.round((bar - Math.floor(bar)) * 4);
  return frac === 0 ? `${whole}.1` : `${whole}.${frac + 1}`;
}

export const EjayArranger: React.FC<EjayArrangerProps> = ({
  activeClub,
  mixTitle,
  onMixTitleChange,
  bars,
  onBarsChange,
  loopStartBar,
  loopEndBar,
  onLoopRangeChange,
  clips,
  userLoops,
  trackStates,
  activeTracks,
  currentStep,
  isPlaying,
  followTrack,
  previewLoopId,
  fxState,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onPreviewToggle,
  onSeekBar,
  onPlaceClip,
  onMoveClip,
  onResizeClip,
  onDeleteClip,
  onDuplicateClip,
  onUpdateTrack,
  onFxChange,
  onLoadStarterGroove,
  onAutoRemix,
  onClearTimeline,
  onOpenMode,
}) => {
  const [vaultOpen, setVaultOpen] = useState(true);
  const [clubFilter, setClubFilter] = useState<string>(activeClub.id);
  const [categoryFilter, setCategoryFilter] = useState<'all' | LoopCategory>('all');
  const [barFilter, setBarFilter] = useState<'all' | 1 | 2>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [armedLoopId, setArmedLoopId] = useState<string | null>(null);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [toolMode, setToolMode] = useState<ToolMode>('grab');
  const [snap, setSnap] = useState<SnapResolution>(0.5);
  const [zoomIdx, setZoomIdx] = useState(2);
  const [cloneToggle, setCloneToggle] = useState(false);
  const [drag, setDrag] = useState<DragSession | null>(null);

  const timelineScrollRef = useRef<HTMLDivElement | null>(null);
  const lanesRef = useRef<HTMLDivElement | null>(null);
  const playheadHeadRef = useRef<HTMLDivElement | null>(null);
  const playheadLineRef = useRef<HTMLDivElement | null>(null);
  const vaporCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastBarRef = useRef<number>(-1);
  const dragRef = useRef<DragSession | null>(null);
  dragRef.current = drag;

  const barWidth = ZOOM_LEVELS[zoomIdx];
  const timelineWidth = bars * barWidth;
  const currentBarFrac = currentStep / 16;

  // Keep vault filter aligned when switching clubs via Globe
  useEffect(() => {
    setClubFilter(activeClub.id);
  }, [activeClub.id]);

  // 60fps Continuous Playhead + Smooth Conveyor-Belt Moving Track + Vaporous Club Lights Canvas
  useEffect(() => {
    let rafId = 0;
    let phase = 0;

    const tick = () => {
      const barPos = audioEngine.getContinuousPlayheadBar();
      const px = Math.max(0, Math.min(timelineWidth, barPos * barWidth));

      // 1. Direct DOM playhead transform (butter-smooth 60fps)
      if (playheadHeadRef.current) {
        playheadHeadRef.current.style.transform = `translate3d(${px}px, 0, 0)`;
      }
      if (playheadLineRef.current) {
        playheadLineRef.current.style.transform = `translate3d(${px}px, 0, 0)`;
      }

      // 2. Smooth Moving Track auto-scroll (complete track smoothly glides right-to-left)
      const scroller = timelineScrollRef.current;
      const prevBar = lastBarRef.current;
      if (scroller && !dragRef.current) {
        const visibleLanesW = Math.max(160, scroller.clientWidth - HEADER_WIDTH);
        const maxScroll = Math.max(0, timelineWidth - visibleLanesW);
        if (maxScroll > 4) {
          const anchorX = visibleLanesW * 0.18;
          const desired = Math.max(0, Math.min(maxScroll, px - anchorX));
          if (isPlaying && followTrack) {
            const wrappedBack = prevBar > barPos + 0.75;
            if (wrappedBack || Math.abs(desired - scroller.scrollLeft) > visibleLanesW * 0.75) {
              scroller.scrollLeft = desired;
            } else {
              scroller.scrollLeft += (desired - scroller.scrollLeft) * 0.24;
            }
          } else if (prevBar >= 0 && Math.abs(barPos - prevBar) > 0.2) {
            // User clicked STOP, REW, or jumped via Song Map while paused -> bring playhead cleanly into view
            scroller.scrollLeft = desired;
          }
        }
      }
      lastBarRef.current = barPos;

      // 3. Live audio pulse CSS variable for pulsing sound-brick frequency waves
      const energy = audioEngine.getAudioEnergy();
      if (lanesRef.current) {
        const pulseScale = isPlaying ? 0.72 + energy.overall * 0.75 : 1;
        lanesRef.current.style.setProperty('--brick-pulse', pulseScale.toFixed(3));
        lanesRef.current.style.setProperty('--bass-glow', energy.bass.toFixed(3));
      }

      // 4. eJay Clubworld PS2 Vaporous Animated Club Backdrop Canvas
      const canvas = vaporCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          phase += isPlaying ? 0.022 + energy.bass * 0.05 : 0.006;

          ctx.clearRect(0, 0, w, h);

          // Deep metallic club studio steel-blue ambient wash
          const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
          bgGrad.addColorStop(0, '#07101c');
          bgGrad.addColorStop(0.5, '#091423');
          bgGrad.addColorStop(1, '#060c14');
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, w, h);

          // Drifting vaporous club spotlight plumes tinted by active club lighting
          const glow1X = w * (0.25 + 0.18 * Math.sin(phase * 0.7));
          const glow1Y = h * (0.35 + 0.2 * Math.cos(phase * 0.5));
          const r1 = Math.max(w, h) * (0.36 + energy.bass * 0.16);
          const g1 = ctx.createRadialGradient(glow1X, glow1Y, 8, glow1X, glow1Y, r1);
          g1.addColorStop(0, `${activeClub.theme.accent}33`);
          g1.addColorStop(0.55, `${activeClub.theme.accent}10`);
          g1.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g1;
          ctx.fillRect(0, 0, w, h);

          const glow2X = w * (0.74 + 0.18 * Math.cos(phase * 0.6));
          const glow2Y = h * (0.65 + 0.2 * Math.sin(phase * 0.8));
          const r2 = Math.max(w, h) * (0.34 + energy.mid * 0.15);
          const g2 = ctx.createRadialGradient(glow2X, glow2Y, 8, glow2X, glow2Y, r2);
          g2.addColorStop(0, `${activeClub.theme.secondary}2e`);
          g2.addColorStop(0.55, `${activeClub.theme.secondary}0d`);
          g2.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g2;
          ctx.fillRect(0, 0, w, h);

          // Signature eJay Y2K undulating vaporous equalizer horizon ribbons
          for (let wave = 0; wave < 2; wave++) {
            ctx.beginPath();
            const baseY = h * (0.42 + wave * 0.22);
            const amp = (14 + wave * 10) * (0.55 + energy.overall * 1.45);
            for (let x = 0; x <= w; x += 18) {
              const nx = x / w;
              const y =
                baseY +
                Math.sin(nx * 7.5 + phase * (1.2 + wave * 0.4)) * amp +
                Math.cos(nx * 14 - phase * 0.9) * (amp * 0.35);
              if (x === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle =
              wave === 0 ? `${activeClub.theme.laserColor}26` : 'rgba(56, 189, 248, 0.12)';
            ctx.lineWidth = wave === 0 ? 2 : 1.5;
            ctx.stroke();
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [barWidth, timelineWidth, isPlaying, followTrack, activeClub]);

  // Delete selected clip via Delete / Backspace
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedClipId) {
        e.preventDefault();
        onDeleteClip(selectedClipId);
        setSelectedClipId(null);
      } else if (e.key === 'Escape') {
        setDrag(null);
        setArmedLoopId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedClipId, onDeleteClip]);

  const snapValue = useCallback(
    (rawBar: number) => Math.round(rawBar / snap) * snap,
    [snap],
  );

  const computeGridTarget = useCallback(
    (clientX: number, clientY: number, grabOffsetBars = 0): { track: number; bar: number } | null => {
      const scroller = timelineScrollRef.current;
      const lanes = lanesRef.current;
      if (!scroller || !lanes) return null;

      const sRect = scroller.getBoundingClientRect();
      if (
        clientX < sRect.left + HEADER_WIDTH - 4 ||
        clientX > sRect.right + 12 ||
        clientY < sRect.top + RULER_HEIGHT - 6 ||
        clientY > sRect.bottom + 8
      ) {
        return null;
      }

      const lRect = lanes.getBoundingClientRect();
      const relX = clientX - lRect.left;
      const relY = clientY - lRect.top;
      const track = Math.floor(relY / TRACK_HEIGHT);
      if (track < 0 || track >= trackStates.length) return null;

      const rawBar = relX / barWidth - grabOffsetBars;
      const bar = Math.max(0, Math.min(bars - snap, snapValue(rawBar)));
      return { track, bar };
    },
    [barWidth, bars, snap, snapValue, trackStates.length],
  );

  // Global pointer drag handler
  useEffect(() => {
    if (!drag) return;

    const handleMove = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current) return;

      if (current.kind === 'vault') {
        const dx = e.clientX - current.startX;
        const dy = e.clientY - current.startY;
        const moved = current.moved || Math.hypot(dx, dy) > 4;
        const target = moved ? computeGridTarget(e.clientX, e.clientY, 0) : null;

        // Auto-edge scroll timeline horizontally
        const scroller = timelineScrollRef.current;
        if (moved && scroller) {
          const r = scroller.getBoundingClientRect();
          if (e.clientX > r.right - 40) scroller.scrollLeft += 18;
          else if (e.clientX < r.left + HEADER_WIDTH + 40 && e.clientX > r.left + HEADER_WIDTH) {
            scroller.scrollLeft -= 18;
          }
        }

        setDrag({
          ...current,
          clientX: e.clientX,
          clientY: e.clientY,
          moved,
          targetTrack: target ? target.track : null,
          targetBar: target ? target.bar : null,
        });
      } else if (current.kind === 'move') {
        const dx = e.clientX - current.startX;
        const dy = e.clientY - current.startY;
        const moved = current.moved || Math.hypot(dx, dy) > 4;
        const target = moved ? computeGridTarget(e.clientX, e.clientY, current.grabOffsetBars) : null;
        setDrag({
          ...current,
          clientX: e.clientX,
          clientY: e.clientY,
          moved,
          clone: current.clone || e.altKey,
          targetTrack: target ? target.track : null,
          targetBar: target ? target.bar : null,
        });
      } else if (current.kind === 'resize-right') {
        const deltaBars = snapValue((e.clientX - current.startX) / barWidth);
        const maxLen = Math.min(16, bars - current.origStartBar);
        const nextLen = Math.max(snap, Math.min(maxLen, current.origLengthBars + deltaBars));
        setDrag({ ...current, previewLengthBars: nextLen });
      } else if (current.kind === 'resize-left') {
        const deltaBars = snapValue((e.clientX - current.startX) / barWidth);
        const clampedStart = Math.max(
          0,
          Math.min(current.origStartBar + current.origLengthBars - snap, current.origStartBar + deltaBars),
        );
        const nextLen = current.origLengthBars - (clampedStart - current.origStartBar);
        setDrag({
          ...current,
          previewStartBar: clampedStart,
          previewLengthBars: Math.max(snap, nextLen),
        });
      } else if (current.kind === 'loop-start') {
        const deltaBars = Math.round((e.clientX - current.startX) / barWidth);
        const nextStart = Math.max(0, Math.min(current.origEnd - 1, current.origStart + deltaBars));
        onLoopRangeChange(nextStart, current.origEnd);
      } else if (current.kind === 'loop-end') {
        const deltaBars = Math.round((e.clientX - current.startX) / barWidth);
        const nextEnd = Math.max(current.origStart + 1, Math.min(bars, current.origEnd + deltaBars));
        onLoopRangeChange(current.origStart, nextEnd);
      }
    };

    const handleUp = () => {
      const current = dragRef.current;
      setDrag(null);
      if (!current) return;

      if (current.kind === 'vault') {
        if (!current.moved) {
          setArmedLoopId((prev) => (prev === current.loop.id ? null : current.loop.id));
        } else if (current.targetTrack !== null && current.targetBar !== null) {
          const defaultLen = Math.min(current.loop.bars * 2, bars - current.targetBar);
          onPlaceClip(
            current.loop.id,
            current.targetTrack,
            current.targetBar,
            Math.max(snap, defaultLen),
          );
          setArmedLoopId(current.loop.id);
        }
      } else if (current.kind === 'move') {
        if (!current.moved) {
          setSelectedClipId(current.clip.id);
        } else if (current.targetTrack !== null && current.targetBar !== null) {
          onMoveClip(current.clip.id, current.targetTrack, current.targetBar, current.clone);
        } else {
          // Dropping outside timeline removes the placed sound brick (classic eJay gesture)
          if (!current.clone) {
            onDeleteClip(current.clip.id);
            if (selectedClipId === current.clip.id) setSelectedClipId(null);
          }
        }
      } else if (current.kind === 'resize-right' || current.kind === 'resize-left') {
        if (
          current.previewStartBar !== current.origStartBar ||
          current.previewLengthBars !== current.origLengthBars
        ) {
          onResizeClip(current.clip.id, current.previewStartBar, current.previewLengthBars);
        }
      }
    };

    const handleCancel = () => setDrag(null);

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
    };
  }, [
    drag,
    barWidth,
    bars,
    snap,
    snapValue,
    computeGridTarget,
    onPlaceClip,
    onMoveClip,
    onResizeClip,
    onDeleteClip,
    onLoopRangeChange,
    selectedClipId,
  ]);

  // Filtered vault sound bricks
  const combinedSourceLoops = useMemo(() => {
    if (categoryFilter === 'user') return userLoops;
    const base =
      clubFilter === 'all'
        ? [...ALL_LOOPS, ...userLoops]
        : [
            ...(CLUB_BY_ID[clubFilter]?.loops || []),
            ...userLoops.filter((l) => clubFilter === activeClub.id || l.clubId === clubFilter),
          ];
    return base;
  }, [clubFilter, categoryFilter, userLoops, activeClub.id]);

  const categoryCounts = useMemo(() => {
    const base =
      clubFilter === 'all' ? ALL_LOOPS : CLUB_BY_ID[clubFilter]?.loops || [];
    const counts: Record<string, number> = {
      all: base.length + userLoops.length,
      drums: 0,
      bass: 0,
      chords: 0,
      lead: 0,
      fx: 0,
      user: userLoops.length,
    };
    for (const l of base) {
      counts[l.category] = (counts[l.category] || 0) + 1;
    }
    return counts;
  }, [clubFilter, userLoops]);

  const visibleBricks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return combinedSourceLoops.filter((l) => {
      if (categoryFilter !== 'all' && categoryFilter !== 'user' && l.category !== categoryFilter) {
        return false;
      }
      if (barFilter !== 'all' && l.bars !== barFilter) return false;
      if (!q) return true;
      const clubName = CLUB_BY_ID[l.clubId]?.city.toLowerCase() || '';
      return (
        l.name.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q) ||
        clubName.includes(q)
      );
    });
  }, [combinedSourceLoops, categoryFilter, barFilter, searchTerm]);

  const armedLoop = useMemo(
    () => (armedLoopId ? resolveLoop(armedLoopId, userLoops) : undefined),
    [armedLoopId, userLoops],
  );

  const hasSolo = trackStates.some((t) => t.solo);

  const handleLanePointerDown = (e: React.PointerEvent<HTMLDivElement>, trackIndex: number) => {
    if (e.button !== 0) return;
    if (toolMode !== 'stamp' || !armedLoop) return;
    const lanes = lanesRef.current;
    if (!lanes) return;
    const rect = lanes.getBoundingClientRect();
    const rawBar = (e.clientX - rect.left) / barWidth;
    const startBar = Math.max(0, Math.min(bars - snap, snapValue(rawBar)));
    onPlaceClip(armedLoop.id, trackIndex, startBar, Math.min(armedLoop.bars, bars - startBar));
  };

  const handleQuickAddBrick = (loop: LoopDefinition) => {
    const preferredTrack =
      loop.userSource === 'G'
        ? 12
        : loop.userSource === 'H'
          ? 14
          : loop.category === 'drums'
            ? 0
            : loop.category === 'chords'
              ? 2
              : loop.category === 'bass'
                ? 3
                : loop.category === 'lead'
                  ? 5
                  : 6;

    const occupied = (t: number, b: number) =>
      clips.some((c) => c.trackIndex === t && b >= c.startBar && b < c.startBar + c.lengthBars);

    let chosenTrack = preferredTrack;
    let chosenBar = 0;
    let placed = false;

    for (let b = 0; b < bars; b += loop.bars) {
      if (!occupied(preferredTrack, b)) {
        chosenBar = b;
        placed = true;
        break;
      }
    }
    if (!placed) {
      for (let t = 0; t < trackStates.length; t++) {
        if (!occupied(t, 0)) {
          chosenTrack = t;
          chosenBar = 0;
          break;
        }
      }
    }
    onPlaceClip(loop.id, chosenTrack, chosenBar, Math.min(loop.bars * 2, bars - chosenBar));
  };

  const filterLabel =
    Math.abs(fxState.filter) < 0.04
      ? 'FLAT'
      : fxState.filter < 0
        ? `LPF ${Math.round((1 + fxState.filter) * 100)}%`
        : `HPF ${Math.round(fxState.filter * 100)}%`;

  return (
    <div className="arranger-shell">
      {/* ==================== TOP SOUND-BLOCK VAULT ==================== */}
      <section className={`sound-vault ${vaultOpen ? '' : 'collapsed'}`} aria-label="eJay Sound Block Vault">
        <div className="vault-topbar">
          <div className="vault-filters">
            <button
              type="button"
              className="hw-icon-btn"
              onClick={() => setVaultOpen((v) => !v)}
              title={vaultOpen ? 'Collapse Sound Vault' : 'Expand Sound Vault'}
            >
              {vaultOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            <span className="vault-heading">SOUND VAULT</span>

            <select
              id="vault-club-select"
              className="hw-select"
              value={clubFilter}
              onChange={(e) => setClubFilter(e.target.value)}
              aria-label="Filter sound blocks by club pack"
            >
              <option value="all">ALL 14 CLUBS ({ALL_LOOPS.length + userLoops.length})</option>
              {CLUBS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.city} — {c.genre} ({c.bpm})
                </option>
              ))}
            </select>

            <input
              id="vault-search-input"
              type="search"
              className="hw-input vault-search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search blocks..."
              aria-label="Search sound blocks"
            />

            <div className="seg-group" role="group" aria-label="Bar length filter">
              {(['all', 1, 2] as const).map((bf) => (
                <button
                  key={bf}
                  type="button"
                  className={`seg-btn ${barFilter === bf ? 'active' : ''}`}
                  onClick={() => setBarFilter(bf)}
                >
                  {bf === 'all' ? 'ALL' : `${bf}B`}
                </button>
              ))}
            </div>
          </div>

          <div className="vault-status-right">
            {armedLoop ? (
              <span
                className="armed-pill"
                style={{ background: CATEGORY_META[armedLoop.category].color }}
              >
                ARMED: {armedLoop.code} · {armedLoop.name}
                <button type="button" onClick={() => setArmedLoopId(null)} aria-label="Disarm block">
                  ×
                </button>
              </span>
            ) : (
              <span className="vault-hint">
                DRAG ANY 3D BRICK DOWN TO A TRACK · CLICK TO ARM FOR STAMP
              </span>
            )}
          </div>
        </div>

        {vaultOpen && (
          <div className="vault-body">
            <div className="vault-cat-rail" role="tablist" aria-label="Sound categories">
              {CATEGORY_TABS.map((cat) => {
                const isAll = cat === 'all';
                const color = isAll ? '#94a3b8' : CATEGORY_META[cat].color;
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`vault-cat-btn ${categoryFilter === cat ? 'active' : ''}`}
                    onClick={() => setCategoryFilter(cat)}
                  >
                    <span className="cat-pip" style={{ background: color }} />
                    <span className="cat-name">{isAll ? 'ALL BLOCKS' : CATEGORY_META[cat].short}</span>
                    <span className="cat-count">{categoryCounts[cat] ?? 0}</span>
                  </button>
                );
              })}

              <div className="vault-gen-shortcuts">
                <button type="button" className="hw-mini-gen g" onClick={() => onOpenMode('groove')}>
                  + NEW [G] BEAT
                </button>
                <button type="button" className="hw-mini-gen h" onClick={() => onOpenMode('hyper')}>
                  + NEW [H] RIFF
                </button>
              </div>
            </div>

            <div className="brick-tray">
              {visibleBricks.length === 0 ? (
                <div className="brick-tray-empty">
                  {categoryFilter === 'user' ? (
                    <>
                      No custom <strong>[G] Groove</strong> or <strong>[H] Hyper</strong> blocks yet.
                      Create one in Groove Generator or Hyper Generator!
                    </>
                  ) : (
                    'No matching sound blocks.'
                  )}
                </div>
              ) : (
                visibleBricks.map((loop) => {
                  const meta = CATEGORY_META[loop.category];
                  const isPreviewing = previewLoopId === loop.id;
                  const isArmed = armedLoopId === loop.id;
                  const club = CLUB_BY_ID[loop.clubId];
                  return (
                    <div
                      key={loop.id}
                      className={`sound-brick ${isArmed ? 'armed' : ''} ${isPreviewing ? 'previewing' : ''}`}
                      style={{
                        ['--brick-color' as string]: meta.color,
                        ['--brick-dark' as string]: meta.dark,
                      }}
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        if ((e.target as HTMLElement).closest('button')) return;
                        e.preventDefault();
                        setDrag({
                          kind: 'vault',
                          loop,
                          startX: e.clientX,
                          startY: e.clientY,
                          clientX: e.clientX,
                          clientY: e.clientY,
                          moved: false,
                          targetTrack: null,
                          targetBar: null,
                        });
                      }}
                      title={`${loop.name} (${loop.bars} bar) — drag onto any track below`}
                    >
                      <div className="brick-top-row">
                        <span className="brick-code">{loop.code}</span>
                        <span className="brick-len">{loop.bars}B</span>
                      </div>

                      <div className="brick-title">{loop.name}</div>

                      <div className="brick-wave" aria-hidden="true">
                        {loop.previewBars.map((h, i) => (
                          <span
                            key={i}
                            style={{ height: `${Math.max(18, Math.round(h * 100))}%` }}
                          />
                        ))}
                      </div>

                      <div className="brick-foot">
                        <span className="brick-club">{club?.city || 'Custom'}</span>
                        <div className="brick-btns">
                          <button
                            type="button"
                            className={`brick-ctrl-btn ${isPreviewing ? 'active' : ''}`}
                            onClick={() => onPreviewToggle(loop.id)}
                            title={isPreviewing ? 'Stop audition' : 'Preview loop'}
                          >
                            {isPreviewing ? <Square size={10} /> : <Play size={10} />}
                          </button>
                          <button
                            type="button"
                            className="brick-ctrl-btn"
                            onClick={() => handleQuickAddBrick(loop)}
                            title="Quick-drop onto next open slot"
                          >
                            <Plus size={11} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </section>

      {/* ==================== ARRANGER TOOLBAR ==================== */}
      <div className="arranger-toolbar" role="toolbar" aria-label="Arranger editing controls">
        <div className="toolbar-group">
          <input
            id="mix-title-input"
            type="text"
            className="hw-input title-input"
            value={mixTitle}
            maxLength={80}
            onChange={(e) => onMixTitleChange(e.target.value)}
            placeholder="Track Title..."
            aria-label="Track title"
          />

          <div className="seg-group" role="group" aria-label="Pointer tool">
            <button
              id="tool-grab"
              type="button"
              className={`seg-btn ${toolMode === 'grab' ? 'active' : ''}`}
              onClick={() => setToolMode('grab')}
              title="Grab & drag blocks"
            >
              <Hand size={12} /> GRAB
            </button>
            <button
              id="tool-stamp"
              type="button"
              className={`seg-btn ${toolMode === 'stamp' ? 'active' : ''}`}
              onClick={() => setToolMode('stamp')}
              title="Click track lanes to stamp armed block"
            >
              <MousePointerClick size={12} /> STAMP
            </button>
            <button
              id="tool-erase"
              type="button"
              className={`seg-btn ${toolMode === 'erase' ? 'active erase' : ''}`}
              onClick={() => setToolMode('erase')}
              title="Click blocks to erase"
            >
              <Eraser size={12} /> ERASE
            </button>
          </div>

          <button
            type="button"
            className={`hw-tool-btn ${cloneToggle ? 'active' : ''}`}
            onClick={() => setCloneToggle((v) => !v)}
            title="Duplicate blocks when dragging (or hold Alt)"
          >
            <Copy size={12} /> CLONE
          </button>
        </div>

        <div className="toolbar-group">
          <span className="toolbar-label">SNAP</span>
          <div className="seg-group" role="group" aria-label="Grid snap resolution">
            {([
              [1, '1B'],
              [0.5, '1/2'],
              [0.25, '1/4'],
            ] as const).map(([val, label]) => (
              <button
                key={label}
                type="button"
                className={`seg-btn ${snap === val ? 'active' : ''}`}
                onClick={() => setSnap(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            id="bars-length-select"
            className="hw-select compact"
            value={bars}
            onChange={(e) => onBarsChange(Number(e.target.value))}
            aria-label="Total bars"
          >
            <option value={8}>8 BARS</option>
            <option value={16}>16 BARS</option>
            <option value={32}>32 BARS</option>
          </select>

          <div className="zoom-group">
            <button
              type="button"
              className="hw-icon-btn"
              onClick={() => setZoomIdx((i) => Math.max(0, i - 1))}
              disabled={zoomIdx === 0}
              title="Zoom out"
            >
              <ZoomOut size={13} />
            </button>
            <button
              type="button"
              className="hw-icon-btn"
              onClick={() => setZoomIdx((i) => Math.min(ZOOM_LEVELS.length - 1, i + 1))}
              disabled={zoomIdx === ZOOM_LEVELS.length - 1}
              title="Zoom in"
            >
              <ZoomIn size={13} />
            </button>
          </div>
        </div>

        <div className="toolbar-group">
          <button
            type="button"
            className="hw-icon-btn"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={13} />
          </button>
          <button
            type="button"
            className="hw-icon-btn"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 size={13} />
          </button>
          <button
            id="load-starter-btn"
            type="button"
            className="hw-tool-btn"
            onClick={onLoadStarterGroove}
            title={`Load ${activeClub.city} starter song`}
          >
            <Sparkles size={12} /> STARTER
          </button>
          <button
            id="auto-remix-btn"
            type="button"
            className="hw-tool-btn"
            onClick={onAutoRemix}
            title="Generate fresh remix with cross-club spice"
          >
            <Shuffle size={12} /> REMIX
          </button>
          <button
            id="clear-timeline-btn"
            type="button"
            className="hw-icon-btn danger"
            onClick={onClearTimeline}
            title="Clear all blocks from timeline"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* ==================== 16-TRACK TIMELINE WORKSPACE ==================== */}
      <div className="timeline-stage-wrap">
        <canvas
          ref={vaporCanvasRef}
          width={640}
          height={360}
          className="tl-vapor-canvas"
          aria-hidden="true"
        />
        <div className="timeline-viewport" ref={timelineScrollRef}>
          <div
            className="timeline-inner"
            style={{ width: `${HEADER_WIDTH + timelineWidth}px` }}
          >
            {/* Sticky Ruler Row */}
            <div className="tl-ruler-row" style={{ height: RULER_HEIGHT }}>
              <div className="tl-corner" style={{ width: HEADER_WIDTH }}>
                <span>16 TRACKS · {clips.length} BLK</span>
              </div>

              <div className="tl-ruler-bars" style={{ width: timelineWidth }}>
                {/* Loop Region Brace */}
                <div
                  className="loop-brace"
                  style={{
                    left: loopStartBar * barWidth,
                    width: Math.max(barWidth, (loopEndBar - loopStartBar) * barWidth),
                  }}
                >
                  <div
                    className="loop-handle left"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setDrag({
                        kind: 'loop-start',
                        startX: e.clientX,
                        origStart: loopStartBar,
                        origEnd: loopEndBar,
                      });
                    }}
                    title="Drag to set loop start"
                  />
                  <div
                    className="loop-handle right"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setDrag({
                        kind: 'loop-end',
                        startX: e.clientX,
                        origStart: loopStartBar,
                        origEnd: loopEndBar,
                      });
                    }}
                    title="Drag to set loop end"
                  />
                </div>

                {Array.from({ length: bars }, (_, b) => {
                  const isCurr = Math.floor(currentBarFrac) === b;
                  const inLoop = b >= loopStartBar && b < loopEndBar;
                  const sectionTag =
                    b === 0
                      ? 'INTRO'
                      : b === 4
                        ? 'BUILD'
                        : b === 8
                          ? 'DROP'
                          : b === 12
                            ? 'PEAK'
                            : b === 16
                              ? 'BREAK'
                              : b === 24
                                ? 'FINALE'
                                : null;
                  return (
                    <button
                      key={b}
                      type="button"
                      className={`tl-bar-btn ${isCurr ? 'current' : ''} ${inLoop ? 'in-loop' : ''}`}
                      style={{ width: barWidth, left: b * barWidth }}
                      onClick={() => onSeekBar(b)}
                    >
                      <span className="bar-num-wrap">
                        {b + 1}
                        {sectionTag && <strong className="section-tag">{sectionTag}</strong>}
                      </span>
                      {barWidth >= 96 && <em className="sub-tick">.3</em>}
                    </button>
                  );
                })}

                <div ref={playheadHeadRef} className="tl-playhead-head" />
              </div>
            </div>

          {/* Track Columns Wrapper */}
          <div className="tl-body">
            {/* Sticky Left Channel Strips */}
            <div className="tl-headers" style={{ width: HEADER_WIDTH }}>
              {trackStates.map((track) => {
                const isTriggered = isPlaying && activeTracks.has(track.index);
                const isAudible = !track.muted && (!hasSolo || track.solo);
                const isSpecial = track.kind === 'G' || track.kind === 'H';
                return (
                  <div
                    key={track.index}
                    className={`trk-strip ${isSpecial ? `special-${track.kind}` : ''} ${!isAudible ? 'dimmed' : ''}`}
                    style={{ height: TRACK_HEIGHT }}
                  >
                    <div className="trk-strip-row1">
                      <span
                        className={`trk-badge ${isSpecial ? `badge-${track.kind}` : ''}`}
                      >
                        {track.kind === 'G'
                          ? `G${track.index - 11}`
                          : track.kind === 'H'
                            ? `H${track.index - 13}`
                            : String(track.index + 1).padStart(2, '0')}
                      </span>
                      <span className={`trk-led ${isTriggered ? 'lit' : ''}`} />
                      <span className="trk-name" title={track.name}>
                        {track.name}
                      </span>
                      <div className="trk-ms">
                        <button
                          type="button"
                          className={`ms-chip ${track.muted ? 'muted' : ''}`}
                          onClick={() => onUpdateTrack(track.index, { muted: !track.muted })}
                          title="Mute track"
                        >
                          M
                        </button>
                        <button
                          type="button"
                          className={`ms-chip ${track.solo ? 'solo' : ''}`}
                          onClick={() => onUpdateTrack(track.index, { solo: !track.solo })}
                          title="Solo track"
                        >
                          S
                        </button>
                      </div>
                    </div>

                    <div className="trk-strip-row2">
                      <Volume2 size={10} className="trk-vol-icon" />
                      <input
                        type="range"
                        className="trk-slider vol"
                        min={0}
                        max={1.2}
                        step={0.05}
                        value={track.gain}
                        onChange={(e) => onUpdateTrack(track.index, { gain: Number(e.target.value) })}
                        aria-label={`${track.name} volume`}
                      />
                      <input
                        type="range"
                        className="trk-slider pan"
                        min={-1}
                        max={1}
                        step={0.1}
                        value={track.pan}
                        onChange={(e) => onUpdateTrack(track.index, { pan: Number(e.target.value) })}
                        title={`Pan: ${Math.round(track.pan * 100)}%`}
                        aria-label={`${track.name} pan`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Track Lanes Canvas */}
            <div
              className={`tl-lanes mode-${toolMode}`}
              ref={lanesRef}
              style={{ width: timelineWidth, height: trackStates.length * TRACK_HEIGHT }}
            >
              {/* Vertical Bar & Beat Grid */}
              <div className="tl-grid-bg" aria-hidden="true">
                {Array.from({ length: bars }, (_, b) => (
                  <div
                    key={b}
                    className={`tl-grid-bar ${b % 4 === 0 ? 'phrase' : ''}`}
                    style={{ left: b * barWidth, width: barWidth }}
                  >
                    <span className="tl-subline half" />
                    {barWidth >= 96 && (
                      <>
                        <span className="tl-subline q1" />
                        <span className="tl-subline q3" />
                      </>
                    )}
                  </div>
                ))}
              </div>

              {/* Track Row Slots */}
              {trackStates.map((track) => {
                const isDropRow =
                  drag &&
                  (drag.kind === 'vault' || drag.kind === 'move') &&
                  drag.moved &&
                  drag.targetTrack === track.index;
                const isSpecial = track.kind === 'G' || track.kind === 'H';
                return (
                  <div
                    key={track.index}
                    className={`tl-lane-row ${isSpecial ? `special-${track.kind}` : ''} ${isDropRow ? 'drop-row' : ''}`}
                    style={{ height: TRACK_HEIGHT, top: track.index * TRACK_HEIGHT }}
                    onPointerDown={(e) => handleLanePointerDown(e, track.index)}
                  />
                );
              })}

              {/* Snapping Drop-Zone Ghost Preview */}
              {drag &&
                (drag.kind === 'vault' || drag.kind === 'move') &&
                drag.moved &&
                drag.targetTrack !== null &&
                drag.targetBar !== null && (
                  <div
                    className="snap-ghost"
                    style={{
                      left: drag.targetBar * barWidth + 1,
                      top: drag.targetTrack * TRACK_HEIGHT + 3,
                      width:
                        Math.min(
                          drag.kind === 'vault' ? drag.loop.bars * 2 : drag.clip.lengthBars,
                          bars - drag.targetBar,
                        ) *
                          barWidth -
                        2,
                      height: TRACK_HEIGHT - 6,
                      borderColor: CATEGORY_META[drag.loop.category].color,
                      background: CATEGORY_META[drag.loop.category].bg,
                    }}
                  >
                    <span>
                      {drag.kind === 'move' && drag.clone ? 'CLONE · ' : ''}
                      TRK {drag.targetTrack + 1} · BAR {formatBarPos(drag.targetBar)}
                    </span>
                  </div>
                )}

              {/* Placed 3D eJay Sound Bricks */}
              {clips.map((clip) => {
                const loopDef = resolveLoop(clip.loopId, userLoops);
                if (!loopDef) return null;
                const meta = CATEGORY_META[loopDef.category];
                const track = trackStates[clip.trackIndex];
                const isAudible = track && !track.muted && (!hasSolo || track.solo);

                const isResizing =
                  drag &&
                  (drag.kind === 'resize-right' || drag.kind === 'resize-left') &&
                  drag.clip.id === clip.id;
                const isBeingMoved =
                  drag && drag.kind === 'move' && drag.moved && drag.clip.id === clip.id && !drag.clone;

                const drawStart = isResizing ? drag.previewStartBar : clip.startBar;
                const drawLen = isResizing ? drag.previewLengthBars : clip.lengthBars;
                const isSelected = selectedClipId === clip.id;
                const isUnderPlayhead =
                  isPlaying &&
                  isAudible &&
                  currentBarFrac >= drawStart &&
                  currentBarFrac < drawStart + drawLen;

                const widthPx = Math.max(24, drawLen * barWidth - 2);
                const cycleCount = Math.floor(drawLen / loopDef.bars);

                return (
                  <div
                    key={clip.id}
                    className={`placed-brick ${isSelected ? 'selected' : ''} ${isUnderPlayhead ? 'pulsing' : ''} ${!isAudible ? 'muted' : ''}`}
                    style={{
                      left: drawStart * barWidth + 1,
                      top: clip.trackIndex * TRACK_HEIGHT + 3,
                      width: widthPx,
                      height: TRACK_HEIGHT - 6,
                      opacity: isBeingMoved ? 0.35 : undefined,
                      ['--brick-color' as string]: meta.color,
                      ['--brick-dark' as string]: meta.dark,
                    }}
                    onPointerDown={(e) => {
                      if (e.button === 2) return;
                      if ((e.target as HTMLElement).closest('button, .resize-handle')) return;
                      e.stopPropagation();
                      e.preventDefault();

                      if (toolMode === 'erase') {
                        onDeleteClip(clip.id);
                        return;
                      }

                      const lanes = lanesRef.current;
                      const grabOffsetBars = lanes
                        ? (e.clientX - lanes.getBoundingClientRect().left) / barWidth - clip.startBar
                        : 0;

                      setSelectedClipId(clip.id);
                      setDrag({
                        kind: 'move',
                        clip,
                        loop: loopDef,
                        grabOffsetBars,
                        clone: cloneToggle || e.altKey,
                        startX: e.clientX,
                        startY: e.clientY,
                        clientX: e.clientX,
                        clientY: e.clientY,
                        moved: false,
                        targetTrack: clip.trackIndex,
                        targetBar: clip.startBar,
                      });
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      onDeleteClip(clip.id);
                      if (selectedClipId === clip.id) setSelectedClipId(null);
                    }}
                    title={`${loopDef.code} ${loopDef.name} (${drawLen}B) — drag to move, drag edges to loop, right-click to delete`}
                  >
                    {/* Left Trim Handle */}
                    <div
                      className="resize-handle left"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setSelectedClipId(clip.id);
                        setDrag({
                          kind: 'resize-left',
                          clip,
                          loop: loopDef,
                          startX: e.clientX,
                          origStartBar: clip.startBar,
                          origLengthBars: clip.lengthBars,
                          previewStartBar: clip.startBar,
                          previewLengthBars: clip.lengthBars,
                        });
                      }}
                    />

                    {/* Loop Cycle Repetition Notches */}
                    {cycleCount > 1 &&
                      Array.from({ length: cycleCount - 1 }, (_, i) => {
                        const pct = (((i + 1) * loopDef.bars) / drawLen) * 100;
                        return (
                          <span
                            key={i}
                            className="loop-notch"
                            style={{ left: `${pct}%` }}
                            aria-hidden="true"
                          />
                        );
                      })}

                    <div className="placed-top">
                      <span className="placed-title">
                        <strong>{loopDef.code}</strong> {loopDef.name}
                      </span>
                      {widthPx > 96 && (
                        <div className="placed-actions">
                          <button
                            type="button"
                            className="placed-mini-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDuplicateClip(clip.id);
                            }}
                            title="Duplicate block next to itself"
                          >
                            <Copy size={9} />
                          </button>
                          <button
                            type="button"
                            className="placed-mini-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteClip(clip.id);
                            }}
                            title="Delete block"
                          >
                            ×
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="placed-wave" aria-hidden="true">
                      {Array.from({ length: Math.min(48, Math.max(8, Math.round(drawLen / loopDef.bars) * 8)) }, (_, idx) => {
                        const h = loopDef.previewBars[idx % loopDef.previewBars.length];
                        return (
                          <span
                            key={idx}
                            style={{ height: `${Math.max(18, Math.round(h * 100))}%` }}
                          />
                        );
                      })}
                    </div>

                    {/* Right Loop-Extend Handle */}
                    <div
                      className="resize-handle right"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setSelectedClipId(clip.id);
                        setDrag({
                          kind: 'resize-right',
                          clip,
                          loop: loopDef,
                          startX: e.clientX,
                          origStartBar: clip.startBar,
                          origLengthBars: clip.lengthBars,
                          previewStartBar: clip.startBar,
                          previewLengthBars: clip.lengthBars,
                        });
                      }}
                    />
                  </div>
                );
              })}

              {/* Continuous 60fps Playhead Laser */}
              <div ref={playheadLineRef} className="tl-playhead-line" />
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* ==================== BOTTOM HARDWARE MASTER FX & HINT STRIP ==================== */}
      <footer className="arranger-footer">
        <div className="footer-fx-strip">
          <div className="inline-fx">
            <label htmlFor="arr-filter">FILTER</label>
            <input
              id="arr-filter"
              type="range"
              min={-1}
              max={1}
              step={0.02}
              value={fxState.filter}
              onChange={(e) => onFxChange({ filter: Number(e.target.value) })}
            />
            <span>{filterLabel}</span>
          </div>

          <div className="inline-fx">
            <label htmlFor="arr-reverb">REVERB</label>
            <input
              id="arr-reverb"
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={fxState.reverb}
              onChange={(e) => onFxChange({ reverb: Number(e.target.value) })}
            />
            <span>{Math.round(fxState.reverb * 100)}%</span>
          </div>

          <div className="inline-fx">
            <label htmlFor="arr-delay">DELAY</label>
            <input
              id="arr-delay"
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={fxState.delay}
              onChange={(e) => onFxChange({ delay: Number(e.target.value) })}
            />
            <span>{Math.round(fxState.delay * 100)}%</span>
          </div>

          <button
            type="button"
            className="hw-tool-btn"
            onClick={() => onFxChange({ filter: 0, resonance: 0.25, reverb: 0.18, delay: 0.12 })}
          >
            <Minus size={11} /> RESET FX
          </button>
        </div>

        <div className="footer-legend">
          <span><strong>Drag Brick</strong> → Drop on Track</span>
          <span><strong>Drag Edge</strong> → Loop/Trim</span>
          <span><strong>Alt+Drag</strong> → Clone</span>
          <span><strong>Right-Click</strong> → Erase</span>
          <span><strong>Space</strong> → Play</span>
          <span><strong>Ctrl+Z</strong> → Undo</span>
        </div>
      </footer>

      {/* ==================== FLOATING 3D DRAG GHOST ==================== */}
      {drag && (drag.kind === 'vault' || drag.kind === 'move') && drag.moved && (
        <div
          className="floating-brick-ghost"
          style={{
            left: drag.clientX + 10,
            top: drag.clientY - 18,
            ['--brick-color' as string]: CATEGORY_META[drag.loop.category].color,
            ['--brick-dark' as string]: CATEGORY_META[drag.loop.category].dark,
          }}
        >
          <strong>{drag.loop.code}</strong>
          <span>{drag.loop.name}</span>
          <em>{drag.kind === 'move' && drag.clone ? 'COPY' : `${drag.loop.bars}B`}</em>
        </div>
      )}
    </div>
  );
};
