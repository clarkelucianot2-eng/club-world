import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { buildStarterArrangement16, CLUB_BY_ID, CLUBS } from './audio/clubs';
import { audioEngine } from './audio/engine';
import { auth, getStandaloneBrowserUrl, signInWithGoogle, signOutUser } from './firebase';
import {
  deleteMixFromCloud,
  loadOrInitDjProfile,
  saveDjProfile,
  saveMixToCloud,
  subscribeMixLikes,
  subscribePublicMixes,
  subscribeUserMixes,
  toggleMixLike,
  toggleMixVisibility,
} from './services/firestoreService';
import { TopBar } from './components/TopBar';
import { TransportDeck } from './components/TransportDeck';
import { EjayArranger } from './components/EjayArranger';
import { ClubWorldGlobe } from './components/ClubWorldGlobe';
import { GrooveGenerator } from './components/GrooveGenerator';
import { HyperGenerator } from './components/HyperGenerator';
import { ScratchDeck } from './components/ScratchDeck';
import { LiveJamPads } from './components/LiveJamPads';
import { CommunityCharts } from './components/CommunityCharts';
import { DjVault } from './components/DjVault';
import { SaveMixModal } from './components/SaveMixModal';
import type {
  ClubDefinition,
  CustomPattern,
  DjProfile,
  FxState,
  LoopDefinition,
  MixDocument,
  MixLike,
  StudioMode,
  TimelineClip,
  TrackState,
} from './types';

function makeDefaultTracks(): TrackState[] {
  const specs: { name: string; kind: 'audio' | 'G' | 'H' }[] = [
    { name: 'DRUMS A', kind: 'audio' },
    { name: 'PERC B', kind: 'audio' },
    { name: 'KEYS / PAD', kind: 'audio' },
    { name: 'SUB / PAD', kind: 'audio' },
    { name: 'LOG / BASS', kind: 'audio' },
    { name: 'LEAD / ARP', kind: 'audio' },
    { name: 'VOX / FX', kind: 'audio' },
    { name: 'STABS', kind: 'audio' },
    { name: 'LAYER 09', kind: 'audio' },
    { name: 'LAYER 10', kind: 'audio' },
    { name: 'LAYER 11', kind: 'audio' },
    { name: 'LAYER 12', kind: 'audio' },
    { name: 'GROOVE A', kind: 'G' },
    { name: 'GROOVE B', kind: 'G' },
    { name: 'HYPER A', kind: 'H' },
    { name: 'HYPER B', kind: 'H' },
  ];
  return specs.map((s, index) => ({
    index,
    name: s.name,
    kind: s.kind,
    gain: 0.88,
    pan: 0,
    muted: false,
    solo: false,
  }));
}

function normalizeTracks(incoming?: TrackState[]): TrackState[] {
  const base = makeDefaultTracks();
  if (!incoming || incoming.length === 0) return base;
  return base.map((def, i) => {
    const src = incoming[i];
    if (!src) return def;
    return {
      ...def,
      gain: typeof src.gain === 'number' ? src.gain : def.gain,
      pan: typeof src.pan === 'number' ? src.pan : def.pan,
      muted: Boolean(src.muted),
      solo: Boolean(src.solo),
    };
  });
}

function makeEmptyCustomPattern(): CustomPattern {
  return {
    enabled: false,
    name: 'Legacy',
    kick: new Array(16).fill(false),
    snare: new Array(16).fill(false),
    hat: new Array(16).fill(false),
    logdrum: new Array(16).fill(false),
    logdrumNotes: new Array(16).fill(41),
  };
}

function clipsFromClub(club: ClubDefinition): TimelineClip[] {
  return buildStarterArrangement16(club).map((item, idx) => ({
    ...item,
    id: `clip-${club.id}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
  }));
}

/** Smart overlap resolution on a single track so sound bricks never pile on top of each other */
function resolveTrackOverlaps(
  existing: TimelineClip[],
  incoming: TimelineClip,
): TimelineClip[] {
  const inStart = incoming.startBar;
  const inEnd = incoming.startBar + incoming.lengthBars;
  const out: TimelineClip[] = [];

  for (const c of existing) {
    if (c.id === incoming.id) continue;
    if (c.trackIndex !== incoming.trackIndex) {
      out.push(c);
      continue;
    }
    const cStart = c.startBar;
    const cEnd = c.startBar + c.lengthBars;
    if (cEnd <= inStart || cStart >= inEnd) {
      out.push(c);
      continue;
    }
    // Trim left portion if it protrudes before incoming block
    if (cStart < inStart) {
      const leftLen = Number((inStart - cStart).toFixed(2));
      if (leftLen >= 0.25) {
        out.push({ ...c, lengthBars: leftLen });
      }
    }
    // Trim right portion if it protrudes after incoming block
    if (cEnd > inEnd) {
      const rightLen = Number((cEnd - inEnd).toFixed(2));
      if (rightLen >= 0.25) {
        out.push({
          ...c,
          id: `${c.id}-r-${Math.random().toString(36).slice(2, 5)}`,
          startBar: Number(inEnd.toFixed(2)),
          lengthBars: rightLen,
        });
      }
    }
  }

  out.push(incoming);
  return out;
}

const MAX_HISTORY = 30;

export const App: React.FC = () => {
  const [activeMode, setActiveMode] = useState<StudioMode>('arranger');
  const [showGlobe, setShowGlobe] = useState(false);
  const [activeClubId, setActiveClubId] = useState<string>('joburg-amapiano');
  const [mixTitle, setMixTitle] = useState<string>('Konka Sunset Session');
  const [editingMixId, setEditingMixId] = useState<string | undefined>(undefined);
  const [editingIsPublic, setEditingIsPublic] = useState<boolean>(true);
  const [remixedFrom, setRemixedFrom] = useState<{ id: string; title: string } | null>(null);

  const [bpm, setBpm] = useState<number>(113);
  const [transpose, setTranspose] = useState<number>(0);
  const [bars, setBars] = useState<number>(16);
  const [loopStartBar, setLoopStartBar] = useState<number>(0);
  const [loopEndBar, setLoopEndBar] = useState<number>(16);
  const [followTrack, setFollowTrack] = useState<boolean>(true);

  const [clips, setClips] = useState<TimelineClip[]>(() => clipsFromClub(CLUBS[0]));
  const [userLoops, setUserLoops] = useState<LoopDefinition[]>([]);
  const [trackStates, setTrackStates] = useState<TrackState[]>(makeDefaultTracks);
  const [fxState, setFxState] = useState<FxState>({
    filter: 0,
    resonance: 0.25,
    reverb: 0.18,
    delay: 0.12,
    masterGain: 0.9,
  });
  const [customPattern, setCustomPattern] = useState<CustomPattern>(makeEmptyCustomPattern);

  // Undo / Redo clip history
  const [historyPast, setHistoryPast] = useState<TimelineClip[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<TimelineClip[][]>([]);

  const commitClips = useCallback((updater: (prev: TimelineClip[]) => TimelineClip[]) => {
    setClips((prev) => {
      const next = updater(prev);
      setHistoryPast((past) => [...past.slice(-(MAX_HISTORY - 1)), prev]);
      setHistoryFuture([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setHistoryFuture((fut) => [clips, ...fut.slice(0, MAX_HISTORY - 1)]);
      setClips(previous);
      return past.slice(0, -1);
    });
  }, [clips]);

  const handleRedo = useCallback(() => {
    setHistoryFuture((fut) => {
      if (fut.length === 0) return fut;
      const next = fut[0];
      setHistoryPast((past) => [...past.slice(-(MAX_HISTORY - 1)), clips]);
      setClips(next);
      return fut.slice(1);
    });
  }, [clips]);

  // Playback UI state
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopEnabled, setLoopEnabled] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const [activeTracks, setActiveTracks] = useState<Set<number>>(new Set());
  const [previewLoopId, setPreviewLoopId] = useState<string | null>(null);
  const [playingChartMixId, setPlayingChartMixId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Auth & Cloud state
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<DjProfile | null>(null);
  const [publicMixes, setPublicMixes] = useState<MixDocument[]>([]);
  const [userMixes, setUserMixes] = useState<MixDocument[]>([]);
  const [mixLikes, setMixLikes] = useState<MixLike[]>([]);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [authBanner, setAuthBanner] = useState<{ message: string; standaloneUrl?: string } | null>(null);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const activeClub = CLUB_BY_ID[activeClubId] || CLUBS[0];
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, kind: 'success' | 'error' = 'success') => {
    setToast({ text, kind });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty('--club-accent', activeClub.theme.accent);
  }, [activeClub]);

  useEffect(() => {
    audioEngine.updateState({
      bpm,
      transpose,
      bars,
      loopStartBar,
      loopEndBar,
      clips,
      userLoops,
      trackStates,
      fxState,
      customPattern,
      loopEnabled,
    });
  }, [bpm, transpose, bars, loopStartBar, loopEndBar, clips, userLoops, trackStates, fxState, customPattern, loopEnabled]);

  useEffect(() => {
    const unsubStep = audioEngine.subscribeStep((step) => {
      setCurrentStep(step);
      setIsPlaying(audioEngine.getPlaying());
    });
    const unsubTrk = audioEngine.subscribeTrackActivity((tracks) => {
      setActiveTracks(new Set(tracks));
    });
    return () => {
      unsubStep();
      unsubTrk();
    };
  }, []);

  // Global Keyboard Shortcuts: Space (Play/Pause), Ctrl+Z (Undo), Ctrl+Y / Ctrl+Shift+Z (Redo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (audioEngine.getPlaying()) {
          audioEngine.pause();
          setIsPlaying(false);
        } else {
          setPreviewLoopId(null);
          audioEngine.start();
          setIsPlaying(true);
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Public Community Charts listener
  useEffect(() => {
    const unsubPublic = subscribePublicMixes(
      (rows) => setPublicMixes(rows),
      (err) => console.warn('Public mixes warning:', err.message),
    );
    return () => unsubPublic();
  }, []);

  // Auth-gated listeners
  useEffect(() => {
    let unsubUserMixes: (() => void) | null = null;
    let unsubLikes: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      unsubUserMixes?.();
      unsubLikes?.();
      unsubUserMixes = null;
      unsubLikes = null;

      setUser(currentUser);
      if (!currentUser) {
        setProfile(null);
        setUserMixes([]);
        setMixLikes([]);
        return;
      }
      setAuthBanner(null);

      void loadOrInitDjProfile(
        currentUser.uid,
        currentUser.displayName || 'Resident DJ',
      )
        .then((prof) => setProfile(prof))
        .catch((err) => console.warn('Profile load warning:', err));

      unsubUserMixes = subscribeUserMixes(
        currentUser.uid,
        (rows) => setUserMixes(rows),
        (err) => console.warn('User mixes warning:', err.message),
      );
      unsubLikes = subscribeMixLikes(
        (rows) => setMixLikes(rows),
        (err) => console.warn('Likes warning:', err.message),
      );
    });

    return () => {
      unsubUserMixes?.();
      unsubLikes?.();
      unsubAuth();
    };
  }, []);

  const awardXpAndClub = useCallback(
    async (xpGain: number, clubIdToRecord: string) => {
      if (!user || !profile) return;
      const updated: DjProfile = {
        ...profile,
        xp: profile.xp + xpGain,
        playedClubs: Array.from(new Set([...profile.playedClubs, clubIdToRecord])).slice(0, 20),
        updatedAt: new Date().toISOString(),
      };
      setProfile(updated);
      try {
        await saveDjProfile(updated);
      } catch {
        // non-blocking
      }
    },
    [user, profile],
  );

  const handleSignIn = async (): Promise<User | null> => {
    const res = await signInWithGoogle();
    if (res.user) {
      setAuthBanner(null);
      showToast(`Signed in as ${res.user.displayName || 'DJ'}`);
      return res.user;
    }
    if (res.needsStandaloneTab || res.errorMessage) {
      setAuthBanner({
        message: res.errorMessage || 'Open Club World in a browser tab to sign in with Google.',
        standaloneUrl: res.standaloneUrl || getStandaloneBrowserUrl(),
      });
    }
    return null;
  };

  const handleSelectClubFromGlobe = (
    club: ClubDefinition,
    loadStarter: boolean,
    autoPlay: boolean,
  ) => {
    audioEngine.stopPreview();
    setPreviewLoopId(null);
    setPlayingChartMixId(null);
    setActiveClubId(club.id);
    setShowGlobe(false);
    setActiveMode('arranger');
    void awardXpAndClub(15, club.id);

    if (loadStarter) {
      setBpm(club.bpm);
      setTranspose(0);
      setBars(16);
      setLoopStartBar(0);
      setLoopEndBar(16);
      commitClips(() => clipsFromClub(club));
      setTrackStates(makeDefaultTracks());
      setMixTitle(`${club.city} ${club.genre} Session`);
      setEditingMixId(undefined);
      setRemixedFrom(null);
      showToast(`Loaded ${club.city} (${club.clubName}) 16-bar song`);
    } else {
      showToast(`Switched crate to ${club.city} · ${club.genre}`);
    }

    if (autoPlay) {
      audioEngine.stop();
      window.setTimeout(() => {
        audioEngine.start();
        setIsPlaying(true);
      }, 45);
    }
  };

  const handlePlayToggle = () => {
    if (isPlaying) {
      audioEngine.pause();
      setIsPlaying(false);
    } else {
      setPreviewLoopId(null);
      audioEngine.start();
      setIsPlaying(true);
    }
  };

  const handleStop = () => {
    audioEngine.stop();
    setIsPlaying(false);
    setPlayingChartMixId(null);
  };

  const handlePreviewToggle = (loopId: string) => {
    if (previewLoopId === loopId) {
      audioEngine.stopPreview();
      setPreviewLoopId(null);
    } else {
      if (isPlaying) {
        audioEngine.pause();
        setIsPlaying(false);
      }
      audioEngine.previewLoop(loopId);
      setPreviewLoopId(loopId);
    }
  };

  // Arranger Clip Mutations (with Smart Overlap Resolution + Undo History)
  const handlePlaceClip = (
    loopId: string,
    trackIndex: number,
    startBar: number,
    lengthBars = 2,
  ) => {
    const safeStart = Math.max(0, Math.min(bars - 0.25, Number(startBar.toFixed(2))));
    const safeLen = Math.max(0.25, Math.min(bars - safeStart, Number(lengthBars.toFixed(2))));
    const newClip: TimelineClip = {
      id: `clip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      loopId,
      trackIndex,
      startBar: safeStart,
      lengthBars: safeLen,
    };
    commitClips((prev) => resolveTrackOverlaps(prev, newClip));
  };

  const handleMoveClip = (
    clipId: string,
    trackIndex: number,
    startBar: number,
    clone: boolean,
  ) => {
    const src = clips.find((c) => c.id === clipId);
    if (!src) return;
    const safeStart = Math.max(0, Math.min(bars - 0.25, Number(startBar.toFixed(2))));
    const safeLen = Math.max(0.25, Math.min(bars - safeStart, src.lengthBars));
    const moved: TimelineClip = {
      ...src,
      id: clone ? `clip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}` : src.id,
      trackIndex,
      startBar: safeStart,
      lengthBars: safeLen,
    };
    commitClips((prev) => resolveTrackOverlaps(clone ? prev : prev.filter((c) => c.id !== src.id), moved));
  };

  const handleResizeClip = (clipId: string, newStartBar: number, newLengthBars: number) => {
    const src = clips.find((c) => c.id === clipId);
    if (!src) return;
    const safeStart = Math.max(0, Math.min(bars - 0.25, Number(newStartBar.toFixed(2))));
    const safeLen = Math.max(0.25, Math.min(bars - safeStart, Number(newLengthBars.toFixed(2))));
    const updated: TimelineClip = { ...src, startBar: safeStart, lengthBars: safeLen };
    commitClips((prev) => resolveTrackOverlaps(prev, updated));
  };

  const handleDuplicateClip = (clipId: string) => {
    const src = clips.find((c) => c.id === clipId);
    if (!src) return;
    const nextStart = Number((src.startBar + src.lengthBars).toFixed(2));
    if (nextStart >= bars) {
      showToast('Extend bar length to duplicate past the end.', 'error');
      return;
    }
    const copy: TimelineClip = {
      ...src,
      id: `clip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      startBar: nextStart,
      lengthBars: Math.min(src.lengthBars, bars - nextStart),
    };
    commitClips((prev) => resolveTrackOverlaps(prev, copy));
  };

  const handleDeleteClip = (clipId: string) => {
    commitClips((prev) => prev.filter((c) => c.id !== clipId));
  };

  const handleSaveUserLoop = (loop: LoopDefinition, dropOnTrackIndex?: number) => {
    setUserLoops((prev) => [loop, ...prev.slice(0, 23)]);
    if (typeof dropOnTrackIndex === 'number') {
      handlePlaceClip(loop.id, dropOnTrackIndex, 0, Math.min(4, bars));
      setActiveMode('arranger');
      showToast(`Saved ${loop.code} "${loop.name}" & dropped onto Track ${loop.userSource === 'G' ? 'G1' : 'H1'}!`);
    } else {
      showToast(`Saved ${loop.code} "${loop.name}" to USER [G/H] Crate!`);
    }
  };

  const handleAutoRemix = () => {
    const club = activeClub;
    const drums = club.loops.filter((l) => l.category === 'drums');
    const bass = club.loops.filter((l) => l.category === 'bass');
    const chords = club.loops.filter((l) => l.category === 'chords');
    const leads = club.loops.filter((l) => l.category === 'lead');
    const fx = club.loops.filter((l) => l.category === 'fx');
    const pick = <T,>(arr: T[]): T | undefined => arr[Math.floor(Math.random() * arr.length)];

    const next: TimelineClip[] = [];
    const push = (l: LoopDefinition | undefined, trackIndex: number, startBar: number, lengthBars: number) => {
      if (!l || startBar >= bars) return;
      next.push({
        id: `remix-${trackIndex}-${startBar}-${Math.random().toString(36).slice(2, 6)}`,
        loopId: l.id,
        trackIndex,
        startBar,
        lengthBars: Math.min(lengthBars, bars - startBar),
      });
    };

    push(pick(drums), 0, 0, bars);
    push(pick(chords), 2, 0, bars);
    push(pick(bass), 3, 2, bars - 2);
    push(pick(leads), 5, 4, bars - 4);
    push(pick(fx), 6, Math.max(0, bars - 2), 2);
    const spiceClub = CLUBS[Math.floor(Math.random() * CLUBS.length)];
    push(pick(spiceClub.loops.filter((l) => l.category === 'drums' || l.category === 'lead')), 7, 4, Math.min(4, bars - 4));

    commitClips(() => next);
    showToast(`Remixed with ${spiceClub.city} (${spiceClub.genre}) flavor!`);
  };

  const handleExportWav = async () => {
    if (clips.length === 0 && !customPattern.enabled) {
      showToast('Drop at least one sound brick onto the timeline first.', 'error');
      return;
    }
    setIsExporting(true);
    try {
      const blob = await audioEngine.exportWav();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(mixTitle || 'club-world').replace(/[^a-z0-9-_]+/gi, '_').toLowerCase()}_${bpm}bpm.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Rendered 16-bit Stereo WAV master!');
      void awardXpAndClub(35, activeClubId);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'WAV export failed.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleConfirmSaveMix = async (title: string, isPublic: boolean, saveAsNew: boolean) => {
    let activeUser = user;
    if (!activeUser) {
      activeUser = await handleSignIn();
      if (!activeUser) return;
    }
    const now = new Date().toISOString();
    const payload: Omit<MixDocument, 'id'> = {
      ownerId: activeUser.uid,
      ownerName:
        profile?.djName ||
        activeUser.displayName ||
        'Resident DJ',
      title,
      clubId: activeClub.id,
      genre: activeClub.genre,
      bpm,
      transpose,
      bars,
      clips,
      trackStates,
      fxState,
      customPattern,
      userLoops,
      loopStartBar,
      loopEndBar,
      isPublic,
      remixedFromId: remixedFrom?.id,
      remixedFromTitle: remixedFrom?.title,
      createdAt: now,
      updatedAt: now,
    };

    try {
      const savedId = await saveMixToCloud(payload, saveAsNew ? undefined : editingMixId);
      setEditingMixId(savedId);
      setMixTitle(title);
      setEditingIsPublic(isPublic);
      setShowSaveModal(false);
      showToast(isPublic ? 'Published to Global Charts (+50 XP)' : 'Saved to Vault (+30 XP)');
      void awardXpAndClub(isPublic ? 50 : 30, activeClub.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save mix.', 'error');
    }
  };

  const loadMixIntoStudio = (mix: MixDocument, asRemix: boolean, switchMode: boolean) => {
    setActiveClubId(CLUB_BY_ID[mix.clubId] ? mix.clubId : 'joburg-amapiano');
    setBpm(mix.bpm);
    setTranspose(mix.transpose ?? 0);
    setBars(mix.bars);
    setLoopStartBar(mix.loopStartBar ?? 0);
    setLoopEndBar(mix.loopEndBar ?? mix.bars);
    commitClips(() => mix.clips);
    setUserLoops(mix.userLoops || []);
    setTrackStates(normalizeTracks(mix.trackStates));
    setFxState(mix.fxState || { filter: 0, resonance: 0.25, reverb: 0.18, delay: 0.12, masterGain: 0.9 });
    if (mix.customPattern) setCustomPattern(mix.customPattern);

    if (asRemix) {
      setMixTitle(`${mix.title} (Remix)`);
      setEditingMixId(undefined);
      setEditingIsPublic(true);
      setRemixedFrom(mix.id ? { id: mix.id, title: mix.title } : null);
    } else {
      setMixTitle(mix.title);
      setEditingMixId(mix.ownerId === user?.uid ? mix.id : undefined);
      setEditingIsPublic(mix.isPublic);
      setRemixedFrom(
        mix.remixedFromId && mix.remixedFromTitle
          ? { id: mix.remixedFromId, title: mix.remixedFromTitle }
          : null,
      );
    }
    if (switchMode) setActiveMode('arranger');
  };

  const djDisplayName =
    profile?.djName || user?.displayName || 'Guest DJ';

  return (
    <div className="daw-shell">
      <TopBar
        activeMode={activeMode}
        onChangeMode={setActiveMode}
        activeClub={activeClub}
        onOpenGlobe={() => setShowGlobe(true)}
        isPlaying={isPlaying}
        isExporting={isExporting}
        user={user}
        djName={djDisplayName}
        onExportWav={() => void handleExportWav()}
        onOpenSaveModal={() => setShowSaveModal(true)}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void signOutUser()}
      />

      <TransportDeck
        isPlaying={isPlaying}
        loopEnabled={loopEnabled}
        followTrack={followTrack}
        bpm={bpm}
        transpose={transpose}
        bars={bars}
        loopStartBar={loopStartBar}
        loopEndBar={loopEndBar}
        clips={clips}
        userLoops={userLoops}
        onPlayToggle={handlePlayToggle}
        onStop={handleStop}
        onRewindStart={() => audioEngine.seekToBar(0)}
        onSeekByBars={(delta) => audioEngine.seekByBars(delta)}
        onSeekBar={(b) => audioEngine.seekToBar(b)}
        onLoopToggle={() => setLoopEnabled((v) => !v)}
        onFollowToggle={() => setFollowTrack((v) => !v)}
        onBpmChange={setBpm}
        onTransposeChange={setTranspose}
      />

      {authBanner && (
        <div className="auth-alert" role="alert">
          <span>{authBanner.message}</span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {authBanner.standaloneUrl && (
              <a href={authBanner.standaloneUrl} target="_blank" rel="noopener noreferrer">
                Open in Browser to Sign In
              </a>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAuthBanner(null)}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="daw-main">
        {activeMode === 'arranger' && (
          <EjayArranger
            activeClub={activeClub}
            mixTitle={mixTitle}
            onMixTitleChange={setMixTitle}
            bars={bars}
            onBarsChange={(nextBars) => {
              setBars(nextBars);
              setLoopEndBar((e) => Math.min(nextBars, e === bars ? nextBars : e));
              setLoopStartBar((s) => Math.min(nextBars - 1, s));
              commitClips((prev) =>
                prev
                  .filter((c) => c.startBar < nextBars)
                  .map((c) => ({ ...c, lengthBars: Math.min(c.lengthBars, nextBars - c.startBar) })),
              );
            }}
            loopStartBar={loopStartBar}
            loopEndBar={loopEndBar}
            onLoopRangeChange={(s, e) => {
              setLoopStartBar(s);
              setLoopEndBar(e);
            }}
            clips={clips}
            userLoops={userLoops}
            trackStates={trackStates}
            activeTracks={activeTracks}
            currentStep={currentStep}
            isPlaying={isPlaying}
            followTrack={followTrack}
            previewLoopId={previewLoopId}
            fxState={fxState}
            canUndo={historyPast.length > 0}
            canRedo={historyFuture.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onPreviewToggle={handlePreviewToggle}
            onSeekBar={(b) => audioEngine.seekToBar(b)}
            onPlaceClip={handlePlaceClip}
            onMoveClip={handleMoveClip}
            onResizeClip={handleResizeClip}
            onDeleteClip={handleDeleteClip}
            onDuplicateClip={handleDuplicateClip}
            onUpdateTrack={(trackIndex, patch) =>
              setTrackStates((prev) =>
                prev.map((t) => (t.index === trackIndex ? { ...t, ...patch } : t)),
              )
            }
            onFxChange={(patch) => setFxState((prev) => ({ ...prev, ...patch }))}
            onLoadStarterGroove={() => {
              setBars(16);
              setBpm(activeClub.bpm);
              setLoopStartBar(0);
              setLoopEndBar(16);
              commitClips(() => clipsFromClub(activeClub));
              showToast(`Loaded ${activeClub.city} 16-bar song`);
            }}
            onAutoRemix={handleAutoRemix}
            onClearTimeline={() => {
              commitClips(() => []);
              showToast('Timeline cleared (Ctrl+Z to undo)');
            }}
            onOpenMode={(mode) => setActiveMode(mode)}
          />
        )}

        {activeMode === 'groove' && (
          <GrooveGenerator
            clubId={activeClub.id}
            bpm={bpm}
            userLoops={userLoops}
            onSaveUserLoop={handleSaveUserLoop}
          />
        )}

        {activeMode === 'hyper' && (
          <HyperGenerator
            clubId={activeClub.id}
            bpm={bpm}
            userLoops={userLoops}
            onSaveUserLoop={handleSaveUserLoop}
          />
        )}

        {activeMode === 'scratch' && (
          <ScratchDeck
            activeClub={activeClub}
            isPlaying={isPlaying}
            bpm={bpm}
            onPlayToggle={handlePlayToggle}
          />
        )}

        {activeMode === 'jam' && (
          <LiveJamPads
            activeClub={activeClub}
            userLoops={userLoops}
            isPlaying={isPlaying}
            bpm={bpm}
            currentStep={currentStep}
            onPlayToggle={handlePlayToggle}
            onStampLiveHit={(loop, bar) => {
              const targetTrack =
                loop.category === 'drums' ? 0 : loop.category === 'bass' ? 3 : loop.category === 'chords' ? 2 : 5;
              handlePlaceClip(loop.id, targetTrack, bar, Math.min(loop.bars, bars - bar));
              showToast(`REC: Stamped ${loop.code} at Bar ${bar + 1}`);
            }}
          />
        )}

        {activeMode === 'charts' && (
          <CommunityCharts
            mixes={publicMixes}
            likes={mixLikes}
            currentUserId={user?.uid || null}
            playingMixId={playingChartMixId}
            isPlaying={isPlaying}
            onPlayMix={(mix) => {
              if (isPlaying && playingChartMixId === mix.id) {
                handleStop();
                return;
              }
              loadMixIntoStudio(mix, false, false);
              setPlayingChartMixId(mix.id || null);
              audioEngine.stop();
              window.setTimeout(() => {
                audioEngine.start();
                setIsPlaying(true);
              }, 50);
            }}
            onRemixMix={(mix) => {
              loadMixIntoStudio(mix, true, true);
              showToast(`Forked "${mix.title}" into Arranger!`);
            }}
            onToggleLike={async (mixId, liked) => {
              let u = user;
              if (!u) {
                u = await handleSignIn();
                if (!u) return;
              }
              try {
                await toggleMixLike(mixId, u.uid, liked);
              } catch (err) {
                showToast(err instanceof Error ? err.message : 'Unable to update like.', 'error');
              }
            }}
            onGoToStudio={() => setActiveMode('arranger')}
          />
        )}

        {activeMode === 'vault' && (
          <DjVault
            user={user}
            profile={profile}
            userMixes={userMixes}
            onSignIn={() => void handleSignIn()}
            onSaveProfile={async (next) => {
              await saveDjProfile(next);
              setProfile(next);
              showToast('Profile saved');
            }}
            onLoadMix={(mix) => {
              loadMixIntoStudio(mix, false, true);
              showToast(`Loaded "${mix.title}"`);
            }}
            onTogglePublic={async (mixId, nextPub) => {
              await toggleMixVisibility(mixId, nextPub);
              showToast(nextPub ? 'Published to Charts' : 'Hidden from Charts');
            }}
            onDeleteMix={async (mixId) => {
              await deleteMixFromCloud(mixId);
              if (editingMixId === mixId) setEditingMixId(undefined);
              showToast('Deleted mix');
            }}
          />
        )}
      </main>

      {showGlobe && (
        <ClubWorldGlobe
          activeClubId={activeClub.id}
          playedClubs={profile?.playedClubs || [activeClub.id]}
          onSelectClub={handleSelectClubFromGlobe}
          onClose={() => setShowGlobe(false)}
        />
      )}

      {showSaveModal && (
        <SaveMixModal
          initialTitle={mixTitle}
          initialIsPublic={editingIsPublic}
          isEditingExisting={Boolean(editingMixId)}
          user={user}
          onClose={() => setShowSaveModal(false)}
          onConfirmSave={handleConfirmSaveMix}
        />
      )}

      {toast && (
        <div className={`toast-bar ${toast.kind}`} role="status">
          {toast.text}
        </div>
      )}
    </div>
  );
};
