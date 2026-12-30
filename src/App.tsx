import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { CLUB_BY_ID, CLUBS, LOOP_BY_ID } from './audio/clubs';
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
import { ClubWorldMap } from './components/ClubWorldMap';
import { SampleCrate } from './components/SampleCrate';
import { TimelineArranger } from './components/TimelineArranger';
import { ClubStageBooth } from './components/ClubStageBooth';
import { CommunityCharts } from './components/CommunityCharts';
import { DjVault } from './components/DjVault';
import { SaveMixModal } from './components/SaveMixModal';
import type {
  AppView,
  ClubDefinition,
  CustomPattern,
  DjProfile,
  FxState,
  LoopDefinition,
  MixDocument,
  MixLike,
  TimelineClip,
  TrackState,
} from './types';

function makeDefaultTracks(): TrackState[] {
  const names = [
    'TRK 1 · DRUMS',
    'TRK 2 · CHORDS',
    'TRK 3 · BASS',
    'TRK 4 · LOG/LEAD',
    'TRK 5 · PERC',
    'TRK 6 · MELODY',
    'TRK 7 · FX/VOX',
    'TRK 8 · BONUS',
  ];
  return names.map((name, index) => ({
    index,
    name,
    gain: 0.88,
    pan: 0,
    muted: false,
    solo: false,
  }));
}

function makeDefaultCustomPattern(): CustomPattern {
  return {
    enabled: false,
    name: 'Custom Log Beat',
    kick: [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
    snare: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
    hat: [false, false, true, false, false, false, true, false, false, false, true, false, false, false, true, false],
    logdrum: [true, false, false, true, false, false, true, false, false, false, true, false, false, true, false, false],
    logdrumNotes: [41, 41, 41, 44, 41, 41, 41, 41, 41, 41, 48, 41, 41, 44, 41, 41],
  };
}

function clipsFromClub(club: ClubDefinition): TimelineClip[] {
  return club.starterArrangement.map((item, idx) => ({
    ...item,
    id: `clip-${club.id}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
  }));
}

export const App: React.FC = () => {
  const [activeView, setActiveView] = useState<AppView>('clubs');
  const [activeClubId, setActiveClubId] = useState<string>('joburg-amapiano');
  const [mixTitle, setMixTitle] = useState<string>('Maboneng Sunset Groove');
  const [editingMixId, setEditingMixId] = useState<string | undefined>(undefined);
  const [editingIsPublic, setEditingIsPublic] = useState<boolean>(true);
  const [remixedFrom, setRemixedFrom] = useState<{ id: string; title: string } | null>(null);

  const [bpm, setBpm] = useState<number>(113);
  const [transpose, setTranspose] = useState<number>(0);
  const [bars, setBars] = useState<number>(8);
  const [clips, setClips] = useState<TimelineClip[]>(() => clipsFromClub(CLUBS[0]));
  const [trackStates, setTrackStates] = useState<TrackState[]>(makeDefaultTracks);
  const [fxState, setFxState] = useState<FxState>({
    filter: 0,
    resonance: 0.25,
    reverb: 0.2,
    delay: 0.14,
    masterGain: 0.88,
  });
  const [customPattern, setCustomPattern] = useState<CustomPattern>(makeDefaultCustomPattern);

  // Playback UI state
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopEnabled, setLoopEnabled] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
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
  const [authBanner, setAuthBanner] = useState<{ message: string; standaloneUrl?: string } | null>(
    null,
  );
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const activeClub = CLUB_BY_ID[activeClubId] || CLUBS[0];

  const showToast = useCallback((text: string, kind: 'success' | 'error' = 'success') => {
    setToast({ text, kind });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  }, []);

  // Sync theme accent CSS variable to active club
  useEffect(() => {
    document.documentElement.style.setProperty('--club-accent', activeClub.theme.accent);
  }, [activeClub]);

  // Sync studio state into Web Audio Engine
  useEffect(() => {
    audioEngine.updateState({
      bpm,
      transpose,
      bars,
      clips,
      trackStates,
      fxState,
      customPattern,
      loopEnabled,
    });
  }, [bpm, transpose, bars, clips, trackStates, fxState, customPattern, loopEnabled]);

  // Subscribe to step updates from audio engine
  useEffect(() => {
    return audioEngine.subscribeStep((step) => {
      setCurrentStep(step);
      setIsPlaying(audioEngine.getPlaying());
    });
  }, []);

  // Spacebar play/pause shortcut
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
          audioEngine.start();
          setIsPlaying(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Public Community Charts listener (filtered with where('isPublic', '==', true))
  useEffect(() => {
    const unsubPublic = subscribePublicMixes(
      (rows) => setPublicMixes(rows),
      (err) => console.warn('Public mixes subscription warning:', err.message),
    );
    return () => unsubPublic();
  }, []);

  // Auth-gated listeners (user vault, DJ profile, community likes)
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
        currentUser.displayName || currentUser.email?.split('@')[0] || 'Resident DJ',
      )
        .then((prof) => setProfile(prof))
        .catch((err) => console.warn('Profile load failed:', err));

      unsubUserMixes = subscribeUserMixes(
        currentUser.uid,
        (rows) => setUserMixes(rows),
        (err) => console.warn('User mixes error:', err.message),
      );

      unsubLikes = subscribeMixLikes(
        (rows) => setMixLikes(rows),
        (err) => console.warn('Likes error:', err.message),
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
        playedClubs: Array.from(new Set([...profile.playedClubs, clubIdToRecord])),
        updatedAt: new Date().toISOString(),
      };
      setProfile(updated);
      try {
        await saveDjProfile(updated);
      } catch {
        // Non-blocking XP update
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

  const handleSignOut = async () => {
    await signOutUser();
    showToast('Signed out');
  };

  const handleEnterClub = (club: ClubDefinition, autoPlay: boolean) => {
    audioEngine.stopPreview();
    setPreviewLoopId(null);
    setPlayingChartMixId(null);
    setActiveClubId(club.id);
    setBpm(club.bpm);
    setTranspose(0);
    setBars(8);
    setClips(clipsFromClub(club));
    setTrackStates(makeDefaultTracks());
    setMixTitle(`${club.city} ${club.genre} Session`);
    setEditingMixId(undefined);
    setRemixedFrom(null);
    setActiveView('studio');

    void awardXpAndClub(15, club.id);

    if (autoPlay) {
      audioEngine.stop();
      window.setTimeout(() => {
        audioEngine.start();
        setIsPlaying(true);
      }, 40);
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

  const handleAddLoopToTimeline = (loop: LoopDefinition) => {
    const preferredTrack =
      loop.category === 'drums'
        ? 0
        : loop.category === 'chords'
          ? 1
          : loop.category === 'bass'
            ? 2
            : loop.category === 'lead'
              ? 3
              : 6;

    // Find next open bar on preferred track or fallback lane
    let chosenTrack = preferredTrack;
    let chosenBar = 0;
    const occupied = (t: number, b: number) =>
      clips.some((c) => c.trackIndex === t && b >= c.startBar && b < c.startBar + c.lengthBars);

    let found = false;
    for (let b = 0; b < bars; b += loop.bars) {
      if (!occupied(preferredTrack, b)) {
        chosenBar = b;
        found = true;
        break;
      }
    }
    if (!found) {
      for (let t = 0; t < 8; t++) {
        if (!occupied(t, 0)) {
          chosenTrack = t;
          chosenBar = 0;
          break;
        }
      }
    }

    const newClip: TimelineClip = {
      id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      loopId: loop.id,
      trackIndex: chosenTrack,
      startBar: chosenBar,
      lengthBars: Math.min(loop.bars * 2, bars - chosenBar),
    };
    setClips((prev) => [...prev, newClip]);
    showToast(`Added "${loop.name}" to Track ${chosenTrack + 1}`);
  };

  const handleDropLoopAt = (loopId: string, trackIndex: number, startBar: number) => {
    const loopDef = LOOP_BY_ID[loopId];
    if (!loopDef) return;
    const newClip: TimelineClip = {
      id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      loopId,
      trackIndex,
      startBar,
      lengthBars: Math.min(loopDef.bars * 2, bars - startBar),
    };
    setClips((prev) => [...prev, newClip]);
  };

  const handleMoveClip = (clipId: string, trackIndex: number, startBar: number) => {
    setClips((prev) =>
      prev.map((c) =>
        c.id === clipId
          ? {
              ...c,
              trackIndex,
              startBar: Math.max(0, Math.min(bars - 1, startBar)),
              lengthBars: Math.min(c.lengthBars, bars - startBar),
            }
          : c,
      ),
    );
  };

  const handleResizeClip = (clipId: string, deltaBars: number) => {
    setClips((prev) =>
      prev.map((c) => {
        if (c.id !== clipId) return c;
        const maxLen = Math.min(16, bars - c.startBar);
        const nextLen = Math.max(1, Math.min(maxLen, c.lengthBars + deltaBars));
        return { ...c, lengthBars: nextLen };
      }),
    );
  };

  const handleDuplicateClip = (clipId: string) => {
    const src = clips.find((c) => c.id === clipId);
    if (!src) return;
    const nextStart = src.startBar + src.lengthBars;
    if (nextStart >= bars) {
      showToast('Extend bar length to duplicate past the end of the timeline.', 'error');
      return;
    }
    setClips((prev) => [
      ...prev,
      {
        ...src,
        id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        startBar: nextStart,
        lengthBars: Math.min(src.lengthBars, bars - nextStart),
      },
    ]);
  };

  const handleDeleteClip = (clipId: string) => {
    setClips((prev) => prev.filter((c) => c.id !== clipId));
  };

  const handleAutoRemix = () => {
    const club = activeClub;
    const drums = club.loops.filter((l) => l.category === 'drums');
    const bass = club.loops.filter((l) => l.category === 'bass');
    const chords = club.loops.filter((l) => l.category === 'chords');
    const leads = club.loops.filter((l) => l.category === 'lead');
    const fx = club.loops.filter((l) => l.category === 'fx');

    const pick = <T,>(arr: T[]): T | undefined => arr[Math.floor(Math.random() * arr.length)];
    const generated: TimelineClip[] = [];
    const push = (l: LoopDefinition | undefined, trackIndex: number, startBar: number, lengthBars: number) => {
      if (!l || startBar >= bars) return;
      generated.push({
        id: `remix-${trackIndex}-${startBar}-${Math.random().toString(36).slice(2, 6)}`,
        loopId: l.id,
        trackIndex,
        startBar,
        lengthBars: Math.min(lengthBars, bars - startBar),
      });
    };

    push(pick(drums), 0, 0, bars);
    push(pick(chords), 1, 0, bars);
    push(pick(bass), 2, 2, bars - 2);
    push(pick(leads), 3, 4, bars - 4);
    push(pick(fx), 4, Math.max(0, bars - 2), 2);
    // Cross-genre spice: layer a surprise drum/bass accent from another club!
    const otherClub = CLUBS[Math.floor(Math.random() * CLUBS.length)];
    push(pick(otherClub.loops.filter((l) => l.category === 'fx' || l.category === 'drums')), 5, 4, Math.min(4, bars - 4));

    setClips(generated);
    showToast(`Auto-remixed with a ${otherClub.city} cross-genre layer!`);
  };

  const handleExportWav = async () => {
    if (clips.length === 0 && !customPattern.enabled) {
      showToast('Add at least one loop clip before exporting WAV.', 'error');
      return;
    }
    setIsExporting(true);
    try {
      const blob = await audioEngine.exportWav();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeName = (mixTitle || 'club-world-mix').replace(/[^a-z0-9-_]+/gi, '_').toLowerCase();
      a.href = url;
      a.download = `${safeName}_${bpm}bpm.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Exported 16-bit stereo WAV master!');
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
        activeUser.email?.split('@')[0] ||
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
      showToast(
        isPublic ? 'Published to Global Charts! (+50 XP)' : 'Saved to My Vault! (+30 XP)',
      );
      void awardXpAndClub(isPublic ? 50 : 30, activeClub.id);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not save mix. Please try again.',
        'error',
      );
    }
  };

  const loadMixIntoStudio = (mix: MixDocument, asRemix: boolean, switchToStudio: boolean) => {
    setActiveClubId(CLUB_BY_ID[mix.clubId] ? mix.clubId : 'joburg-amapiano');
    setBpm(mix.bpm);
    setTranspose(mix.transpose ?? 0);
    setBars(mix.bars);
    setClips(mix.clips);
    setTrackStates(mix.trackStates?.length === 8 ? mix.trackStates : makeDefaultTracks());
    setFxState(mix.fxState || { filter: 0, resonance: 0.25, reverb: 0.2, delay: 0.14, masterGain: 0.88 });
    if (mix.customPattern) {
      setCustomPattern(mix.customPattern);
    }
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
    if (switchToStudio) {
      setActiveView('studio');
    }
  };

  const handlePlayChartMix = (mix: MixDocument) => {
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
  };

  const handleToggleLike = async (mixId: string, currentlyLiked: boolean) => {
    let activeUser = user;
    if (!activeUser) {
      activeUser = await handleSignIn();
      if (!activeUser) return;
    }
    try {
      await toggleMixLike(mixId, activeUser.uid, currentlyLiked);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update like.', 'error');
    }
  };

  const djDisplayName =
    profile?.djName || user?.displayName || user?.email?.split('@')[0] || 'Guest DJ';

  return (
    <div className="app-shell">
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        activeClub={activeClub}
        isPlaying={isPlaying}
        loopEnabled={loopEnabled}
        currentStep={currentStep}
        bpm={bpm}
        transpose={transpose}
        isExporting={isExporting}
        user={user}
        djName={djDisplayName}
        onPlayToggle={handlePlayToggle}
        onStop={handleStop}
        onLoopToggle={() => setLoopEnabled((v) => !v)}
        onBpmChange={setBpm}
        onTransposeChange={setTranspose}
        onExportWav={() => void handleExportWav()}
        onOpenSaveModal={() => setShowSaveModal(true)}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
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
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setAuthBanner(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {activeView === 'clubs' && (
          <ClubWorldMap
            activeClubId={activeClub.id}
            playedClubs={profile?.playedClubs || [activeClub.id]}
            onEnterClub={handleEnterClub}
          />
        )}

        {activeView === 'studio' && (
          <section className="main-content">
            <div className="studio-layout">
              <SampleCrate
                activeClubId={activeClub.id}
                previewLoopId={previewLoopId}
                onPreviewToggle={handlePreviewToggle}
                onAddLoopToTimeline={handleAddLoopToTimeline}
                onDragStartLoop={() => {
                  /* drag data handled in crate */
                }}
              />

              <div className="studio-main-col">
                <TimelineArranger
                  activeClub={activeClub}
                  mixTitle={mixTitle}
                  onMixTitleChange={setMixTitle}
                  bars={bars}
                  onBarsChange={(nextBars) => {
                    setBars(nextBars);
                    setClips((prev) =>
                      prev
                        .filter((c) => c.startBar < nextBars)
                        .map((c) => ({
                          ...c,
                          lengthBars: Math.min(c.lengthBars, nextBars - c.startBar),
                        })),
                    );
                  }}
                  clips={clips}
                  trackStates={trackStates}
                  currentStep={currentStep}
                  isPlaying={isPlaying}
                  customPattern={customPattern}
                  onUpdateCustomPattern={setCustomPattern}
                  onSeekBar={(b) => audioEngine.seekToBar(b)}
                  onDropLoopAt={handleDropLoopAt}
                  onMoveClip={handleMoveClip}
                  onResizeClip={handleResizeClip}
                  onDuplicateClip={handleDuplicateClip}
                  onDeleteClip={handleDeleteClip}
                  onUpdateTrack={(trackIndex, patch) =>
                    setTrackStates((prev) =>
                      prev.map((t) => (t.index === trackIndex ? { ...t, ...patch } : t)),
                    )
                  }
                  onLoadStarterGroove={() => {
                    setClips(clipsFromClub(activeClub));
                    setBpm(activeClub.bpm);
                    showToast(`Loaded ${activeClub.city} starter arrangement`);
                  }}
                  onAutoRemix={handleAutoRemix}
                  onClearTimeline={() => {
                    setClips([]);
                    showToast('Cleared timeline');
                  }}
                />

                <ClubStageBooth
                  activeClub={activeClub}
                  isPlaying={isPlaying}
                  bpm={bpm}
                  fxState={fxState}
                  onFxChange={(patch) => setFxState((prev) => ({ ...prev, ...patch }))}
                />
              </div>
            </div>
          </section>
        )}

        {activeView === 'charts' && (
          <CommunityCharts
            mixes={publicMixes}
            likes={mixLikes}
            currentUserId={user?.uid || null}
            playingMixId={playingChartMixId}
            isPlaying={isPlaying}
            onPlayMix={handlePlayChartMix}
            onRemixMix={(mix) => {
              loadMixIntoStudio(mix, true, true);
              showToast(`Loaded "${mix.title}" into Studio for remixing!`);
            }}
            onToggleLike={(mixId, liked) => void handleToggleLike(mixId, liked)}
            onGoToStudio={() => setActiveView('studio')}
          />
        )}

        {activeView === 'vault' && (
          <DjVault
            user={user}
            profile={profile}
            userMixes={userMixes}
            onSignIn={() => void handleSignIn()}
            onSaveProfile={async (next) => {
              await saveDjProfile(next);
              setProfile(next);
              showToast('DJ Profile updated!');
            }}
            onLoadMix={(mix) => {
              loadMixIntoStudio(mix, false, true);
              showToast(`Opened "${mix.title}" in Studio`);
            }}
            onTogglePublic={async (mixId, nextPub) => {
              await toggleMixVisibility(mixId, nextPub);
              showToast(nextPub ? 'Published to Global Charts!' : 'Moved to Private Vault');
            }}
            onDeleteMix={async (mixId) => {
              await deleteMixFromCloud(mixId);
              if (editingMixId === mixId) setEditingMixId(undefined);
              showToast('Deleted mix from Vault');
            }}
          />
        )}
      </main>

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
