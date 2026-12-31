export type LoopCategory = 'drums' | 'bass' | 'chords' | 'lead' | 'fx' | 'user';

export type WorldRegion = 'Africa' | 'Europe' | 'Americas' | 'Asia';

export type StudioMode =
  | 'arranger'
  | 'groove'
  | 'hyper'
  | 'scratch'
  | 'jam'
  | 'charts'
  | 'vault';

export type ToolMode = 'grab' | 'stamp' | 'erase';

export type SnapResolution = 1 | 0.5 | 0.25;

export type ScratchSampleId =
  | 'freshVocal'
  | 'brassHit'
  | 'logHit'
  | 'raveHoover'
  | 'dubSiren'
  | 'subDrop';

export type SynthInstrument =
  | 'logdrum'
  | 'kick808'
  | 'kick909'
  | 'kickBoom'
  | 'kickGqom'
  | 'snare'
  | 'clap'
  | 'rim'
  | 'shaker'
  | 'shekere'
  | 'hatClosed'
  | 'hatOpen'
  | 'conga'
  | 'cowbell'
  | 'bedSqueak'
  | 'airhorn'
  | 'subBass'
  | 'reeseBass'
  | 'organBass'
  | 'acidBass'
  | 'funkBass'
  | 'slapBass'
  | 'uprightBass'
  | 'rhodes'
  | 'pianoHouse'
  | 'supersaw'
  | 'hoover'
  | 'pad'
  | 'marimba'
  | 'guitarPluck'
  | 'pluckedSynth'
  | 'acidLead'
  | 'whistleLead'
  | 'talkbox'
  | 'brassHit'
  | 'chipArp'
  | 'riser'
  | 'siren'
  | 'vinylScratch'
  | 'vocalChop'
  | 'dropImpact';

export interface StepEvent {
  /** 16th-note step index within a 1-bar (0..15) or 2-bar (0..31) pattern */
  step: number;
  instrument: SynthInstrument;
  /** MIDI note number (optional for unpitched drums/percussion) */
  note?: number;
  /** Optional chord MIDI notes */
  chord?: number[];
  /** Velocity 0..1 */
  velocity?: number;
  /** Duration in 16th notes */
  lengthSteps?: number;
  /** Optional pitch slide target MIDI note */
  slideTo?: number;
}

export interface LoopDefinition {
  id: string;
  code: string;
  clubId: string;
  name: string;
  category: LoopCategory;
  bars: 1 | 2;
  swing?: number;
  energy: 1 | 2 | 3 | 4 | 5;
  userSource?: 'G' | 'H';
  events: StepEvent[];
  /** Normalized 16-bar preview heights for crisp UI waveform display */
  previewBars: number[];
}

export interface ClubTheme {
  accent: string;
  accentSoft: string;
  secondary: string;
  stageBgTop: string;
  stageBgBottom: string;
  laserColor: string;
}

export interface ClubDefinition {
  id: string;
  city: string;
  country: string;
  region: WorldRegion;
  clubName: string;
  residentDj: string;
  capacity: string;
  genre: string;
  subgenre: string;
  era: '2026 SCENE' | 'PS2 CLASSIC' | 'SA UNDERGROUND';
  bpm: number;
  musicalKey: string;
  description: string;
  coords: { x: number; y: number };
  latLon: { lat: number; lon: number };
  theme: ClubTheme;
  loops: LoopDefinition[];
  starterArrangement: Omit<TimelineClip, 'id'>[];
}

export interface TimelineClip {
  id: string;
  loopId: string;
  trackIndex: number; // 0..15 (12..13 G tracks, 14..15 H tracks)
  startBar: number; // supports 0.25 quarter-bar resolution
  lengthBars: number; // supports 0.25..16
}

export interface TrackState {
  index: number;
  name: string;
  kind?: 'audio' | 'G' | 'H';
  gain: number; // 0..1.2
  pan: number; // -1..1
  muted: boolean;
  solo: boolean;
}

export interface FxState {
  /** -1 = deep LP filter, 0 = neutral bypass, +1 = airy HP filter */
  filter: number;
  /** 0..1 resonance */
  resonance: number;
  /** 0..1 reverb wet send */
  reverb: number;
  /** 0..1 dub delay wet send */
  delay: number;
  /** 0..1.2 master gain */
  masterGain: number;
}

export interface CustomPattern {
  enabled: boolean;
  name: string;
  kick: boolean[];
  snare: boolean[];
  hat: boolean[];
  logdrum: boolean[];
  logdrumNotes: number[];
}

export interface MixDocument {
  id?: string;
  ownerId: string;
  ownerName: string;
  title: string;
  clubId: string;
  genre: string;
  bpm: number;
  transpose: number;
  bars: number;
  clips: TimelineClip[];
  trackStates: TrackState[];
  fxState: FxState;
  customPattern?: CustomPattern;
  userLoops?: LoopDefinition[];
  loopStartBar?: number;
  loopEndBar?: number;
  isPublic: boolean;
  remixedFromId?: string;
  remixedFromTitle?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DjProfile {
  ownerId: string;
  djName: string;
  homeClubId: string;
  bio: string;
  xp: number;
  playedClubs: string[];
  updatedAt: string;
}

export interface MixLike {
  id?: string;
  mixId: string;
  ownerId: string;
  createdAt: string;
}
