export type LoopCategory = 'drums' | 'bass' | 'chords' | 'lead' | 'fx';

export type WorldRegion = 'Africa' | 'Europe' | 'Americas' | 'Asia';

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
  | 'hatClosed'
  | 'hatOpen'
  | 'conga'
  | 'cowbell'
  | 'subBass'
  | 'reeseBass'
  | 'organBass'
  | 'acidBass'
  | 'funkBass'
  | 'uprightBass'
  | 'rhodes'
  | 'pianoHouse'
  | 'supersaw'
  | 'pad'
  | 'marimba'
  | 'pluckedSynth'
  | 'acidLead'
  | 'whistleLead'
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
  clubId: string;
  name: string;
  category: LoopCategory;
  bars: 1 | 2;
  swing?: number;
  energy: 1 | 2 | 3 | 4 | 5;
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
  genre: string;
  subgenre: string;
  badge: 'NEW GENRE' | 'CLASSIC CLUB' | 'SOUTH AFRICA';
  bpm: number;
  musicalKey: string;
  description: string;
  coords: { x: number; y: number }; // 0..100 percentage on stylized world map
  theme: ClubTheme;
  loops: LoopDefinition[];
  starterArrangement: Omit<TimelineClip, 'id'>[];
}

export interface TimelineClip {
  id: string;
  loopId: string;
  trackIndex: number; // 0..7
  startBar: number; // 0..(bars - 1)
  lengthBars: number; // 1..8
}

export interface TrackState {
  index: number;
  name: string;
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

export type AppView = 'clubs' | 'studio' | 'charts' | 'vault';
