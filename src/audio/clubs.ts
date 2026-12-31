import type { ClubDefinition, LoopCategory, LoopDefinition, StepEvent } from '../types';

function makePreview(events: StepEvent[], bars: 1 | 2): number[] {
  const bins = 16;
  const totalSteps = bars * 16;
  const buckets = new Array<number>(bins).fill(0.12);
  for (const ev of events) {
    const idx = Math.min(bins - 1, Math.floor((ev.step / totalSteps) * bins));
    const v = ev.velocity ?? 0.8;
    const weight = ev.chord ? Math.min(1, v * 1.15) : v;
    buckets[idx] = Math.min(1, Math.max(buckets[idx], weight));
  }
  return buckets.map((n) => Number(n.toFixed(2)));
}

function makeBrick(
  clubId: string,
  code: string,
  slug: string,
  name: string,
  category: LoopCategory,
  bars: 1 | 2,
  energy: LoopDefinition['energy'],
  events: StepEvent[],
  swing = 0,
): LoopDefinition {
  return {
    id: `${clubId}__${slug}`,
    code,
    clubId,
    name,
    category,
    bars,
    swing,
    energy,
    events,
    previewBars: makePreview(events, bars),
  };
}

export const CLUBS: ClubDefinition[] = [
  // ==================== 1. JOHANNESBURG — AMAPIANO & SGIJA ====================
  {
    id: 'joburg-amapiano',
    city: 'Johannesburg',
    country: 'South Africa',
    region: 'Africa',
    clubName: 'Konka / Maboneng',
    residentDj: 'DJ Mphoza',
    capacity: '1,800',
    genre: 'Amapiano & Sgija',
    subgenre: 'Private School & Log Drum',
    era: 'SA UNDERGROUND',
    bpm: 113,
    musicalKey: 'F Minor',
    description:
      'Hypnotic 113 BPM Jozi shaker pockets, warm Fender Rhodes jazz voicings, Sgija syncopation, and thunderous pitched log drums.',
    coords: { x: 56, y: 76 },
    latLon: { lat: -26.2, lon: 28.0 },
    theme: {
      accent: '#f59e0b',
      accentSoft: 'rgba(245, 158, 11, 0.16)',
      secondary: '#ea580c',
      stageBgTop: '#1f1508',
      stageBgBottom: '#0a0b0f',
      laserColor: '#fbbf24',
    },
    loops: [
      makeBrick('joburg-amapiano', 'DRM-01', 'shaker-pocket', 'Jozi Shaker Pocket', 'drums', 1, 3, [
        { step: 0, instrument: 'kick909', velocity: 0.8 },
        { step: 0, instrument: 'shaker', velocity: 0.64 },
        { step: 2, instrument: 'shaker', velocity: 0.42 },
        { step: 3, instrument: 'shaker', velocity: 0.78 },
        { step: 4, instrument: 'kick909', velocity: 0.78 },
        { step: 4, instrument: 'shaker', velocity: 0.6 },
        { step: 6, instrument: 'shaker', velocity: 0.48 },
        { step: 7, instrument: 'shaker', velocity: 0.82 },
        { step: 8, instrument: 'kick909', velocity: 0.82 },
        { step: 8, instrument: 'shaker', velocity: 0.62 },
        { step: 10, instrument: 'rim', velocity: 0.56 },
        { step: 11, instrument: 'shaker', velocity: 0.8 },
        { step: 12, instrument: 'kick909', velocity: 0.8 },
        { step: 12, instrument: 'shaker', velocity: 0.6 },
        { step: 14, instrument: 'conga', note: 53, velocity: 0.58 },
        { step: 15, instrument: 'shaker', velocity: 0.84 },
      ], 0.14),
      makeBrick('joburg-amapiano', 'DRM-02', 'sgija-perc', 'Soweto Sgija Perc', 'drums', 1, 4, [
        { step: 0, instrument: 'kick909', velocity: 0.85 },
        { step: 2, instrument: 'conga', note: 56, velocity: 0.6 },
        { step: 4, instrument: 'kick909', velocity: 0.82 },
        { step: 4, instrument: 'clap', velocity: 0.52 },
        { step: 6, instrument: 'rim', velocity: 0.7 },
        { step: 8, instrument: 'kick909', velocity: 0.84 },
        { step: 9, instrument: 'conga', note: 53, velocity: 0.64 },
        { step: 11, instrument: 'conga', note: 58, velocity: 0.68 },
        { step: 12, instrument: 'kick909', velocity: 0.86 },
        { step: 12, instrument: 'clap', velocity: 0.55 },
        { step: 14, instrument: 'rim', velocity: 0.66 },
        { step: 15, instrument: 'hatOpen', velocity: 0.45 },
      ], 0.12),
      makeBrick('joburg-amapiano', 'BAS-01', 'logdrum-bounce', 'Signature Log Drum', 'bass', 2, 5, [
        { step: 0, instrument: 'logdrum', note: 41, velocity: 0.96, lengthSteps: 2 },
        { step: 3, instrument: 'logdrum', note: 44, velocity: 0.88, lengthSteps: 2 },
        { step: 6, instrument: 'logdrum', note: 41, velocity: 0.92, lengthSteps: 2 },
        { step: 10, instrument: 'logdrum', note: 48, velocity: 0.9, lengthSteps: 2 },
        { step: 13, instrument: 'logdrum', note: 44, velocity: 0.84, lengthSteps: 2 },
        { step: 14, instrument: 'logdrum', note: 41, velocity: 0.94, lengthSteps: 2 },
        { step: 16, instrument: 'logdrum', note: 39, velocity: 0.96, lengthSteps: 2 },
        { step: 19, instrument: 'logdrum', note: 44, velocity: 0.88, lengthSteps: 2 },
        { step: 22, instrument: 'logdrum', note: 46, velocity: 0.92, lengthSteps: 2 },
        { step: 25, instrument: 'logdrum', note: 48, velocity: 0.9, lengthSteps: 1 },
        { step: 26, instrument: 'logdrum', note: 46, velocity: 0.86, lengthSteps: 1 },
        { step: 28, instrument: 'logdrum', note: 41, velocity: 0.96, lengthSteps: 2 },
        { step: 30, instrument: 'logdrum', note: 44, velocity: 0.9, lengthSteps: 2 },
      ], 0.1),
      makeBrick('joburg-amapiano', 'BAS-02', 'deep-sub', 'Warm Piano Sub', 'bass', 2, 3, [
        { step: 0, instrument: 'subBass', note: 41, velocity: 0.84, lengthSteps: 10 },
        { step: 12, instrument: 'subBass', note: 44, velocity: 0.8, lengthSteps: 4 },
        { step: 16, instrument: 'subBass', note: 39, velocity: 0.84, lengthSteps: 10 },
        { step: 28, instrument: 'subBass', note: 43, velocity: 0.8, lengthSteps: 4 },
      ]),
      makeBrick('joburg-amapiano', 'KEY-01', 'rhodes-private', 'Private School Rhodes', 'chords', 2, 3, [
        { step: 0, instrument: 'rhodes', chord: [53, 56, 60, 63, 67], velocity: 0.74, lengthSteps: 10 },
        { step: 12, instrument: 'rhodes', chord: [56, 60, 63, 67], velocity: 0.68, lengthSteps: 4 },
        { step: 16, instrument: 'rhodes', chord: [51, 55, 58, 62, 65], velocity: 0.74, lengthSteps: 10 },
        { step: 28, instrument: 'rhodes', chord: [55, 58, 62, 65], velocity: 0.68, lengthSteps: 4 },
      ]),
      makeBrick('joburg-amapiano', 'KEY-02', 'konka-pads', 'Maboneng Lush Pad', 'chords', 2, 2, [
        { step: 0, instrument: 'pad', chord: [53, 60, 63, 68], velocity: 0.58, lengthSteps: 16 },
        { step: 16, instrument: 'pad', chord: [51, 58, 62, 65], velocity: 0.58, lengthSteps: 16 },
      ]),
      makeBrick('joburg-amapiano', 'LED-01', 'whistle-lead', 'Airy Whistle Melody', 'lead', 2, 4, [
        { step: 2, instrument: 'whistleLead', note: 72, velocity: 0.66, lengthSteps: 4 },
        { step: 7, instrument: 'whistleLead', note: 75, velocity: 0.64, lengthSteps: 3 },
        { step: 10, instrument: 'whistleLead', note: 77, velocity: 0.7, lengthSteps: 4 },
        { step: 18, instrument: 'whistleLead', note: 75, velocity: 0.64, lengthSteps: 4 },
        { step: 23, instrument: 'whistleLead', note: 72, velocity: 0.62, lengthSteps: 3 },
        { step: 26, instrument: 'whistleLead', note: 70, velocity: 0.66, lengthSteps: 5 },
      ]),
      makeBrick('joburg-amapiano', 'SFX-01', 'vocal-chant', 'Jozi Vocal Chop FX', 'fx', 2, 3, [
        { step: 4, instrument: 'vocalChop', note: 65, velocity: 0.64, lengthSteps: 3 },
        { step: 12, instrument: 'vocalChop', note: 68, velocity: 0.66, lengthSteps: 3 },
        { step: 20, instrument: 'vocalChop', note: 63, velocity: 0.64, lengthSteps: 3 },
        { step: 28, instrument: 'riser', note: 60, velocity: 0.48, lengthSteps: 4 },
      ]),
    ],
    starterArrangement: [
      { loopId: 'joburg-amapiano__shaker-pocket', trackIndex: 0, startBar: 0, lengthBars: 8 },
      { loopId: 'joburg-amapiano__sgija-perc', trackIndex: 1, startBar: 2, lengthBars: 6 },
      { loopId: 'joburg-amapiano__rhodes-private', trackIndex: 2, startBar: 0, lengthBars: 8 },
      { loopId: 'joburg-amapiano__deep-sub', trackIndex: 3, startBar: 2, lengthBars: 6 },
      { loopId: 'joburg-amapiano__logdrum-bounce', trackIndex: 4, startBar: 4, lengthBars: 4 },
      { loopId: 'joburg-amapiano__whistle-lead', trackIndex: 5, startBar: 4, lengthBars: 4 },
      { loopId: 'joburg-amapiano__vocal-chant', trackIndex: 6, startBar: 2, lengthBars: 6 },
    ],
  },

  // ==================== 2. CAPE TOWN — AFRO TECH & 3-STEP ====================
  {
    id: 'capetown-afrohouse',
    city: 'Cape Town',
    country: 'South Africa',
    region: 'Africa',
    clubName: 'Modular / Clifton',
    residentDj: 'Shimza Select',
    capacity: '1,200',
    genre: 'Afro Tech & 3-Step',
    subgenre: 'Deep Tribal & Atlantic Groove',
    era: 'SA UNDERGROUND',
    bpm: 120,
    musicalKey: 'G Minor',
    description:
      'Sunset-to-sunrise Cape Town 3-step kick syncopation, interlocking conga polyrhythms, woody marimbas, and rolling Afro-tech subs.',
    coords: { x: 53, y: 80 },
    latLon: { lat: -33.9, lon: 18.4 },
    theme: {
      accent: '#14b8a6',
      accentSoft: 'rgba(20, 184, 166, 0.16)',
      secondary: '#f97316',
      stageBgTop: '#082022',
      stageBgBottom: '#090b0f',
      laserColor: '#2dd4bf',
    },
    loops: [
      makeBrick('capetown-afrohouse', 'DRM-01', 'tribal-drums', 'Table Mountain Congas', 'drums', 1, 3, [
        { step: 0, instrument: 'kick909', velocity: 0.9 },
        { step: 2, instrument: 'shaker', velocity: 0.56 },
        { step: 3, instrument: 'conga', note: 55, velocity: 0.74 },
        { step: 4, instrument: 'kick909', velocity: 0.88 },
        { step: 6, instrument: 'conga', note: 58, velocity: 0.66 },
        { step: 7, instrument: 'shaker', velocity: 0.62 },
        { step: 8, instrument: 'kick909', velocity: 0.9 },
        { step: 10, instrument: 'conga', note: 62, velocity: 0.72 },
        { step: 11, instrument: 'rim', velocity: 0.64 },
        { step: 12, instrument: 'kick909', velocity: 0.9 },
        { step: 14, instrument: 'conga', note: 55, velocity: 0.76 },
        { step: 15, instrument: 'hatOpen', velocity: 0.46 },
      ], 0.08),
      makeBrick('capetown-afrohouse', 'DRM-02', 'threestep-groove', '3-Step Afro Bounce', 'drums', 1, 4, [
        { step: 0, instrument: 'kick909', velocity: 0.95 },
        { step: 3, instrument: 'shekere', velocity: 0.65 },
        { step: 6, instrument: 'kick909', velocity: 0.9 },
        { step: 8, instrument: 'clap', velocity: 0.68 },
        { step: 11, instrument: 'kick909', velocity: 0.88 },
        { step: 13, instrument: 'rim', velocity: 0.72 },
        { step: 15, instrument: 'shekere', velocity: 0.7 },
      ], 0.1),
      makeBrick('capetown-afrohouse', 'BAS-01', 'afro-bass', 'Deep Rolling Sub', 'bass', 2, 4, [
        { step: 0, instrument: 'subBass', note: 43, velocity: 0.92, lengthSteps: 3 },
        { step: 6, instrument: 'subBass', note: 43, velocity: 0.86, lengthSteps: 2 },
        { step: 10, instrument: 'subBass', note: 46, velocity: 0.9, lengthSteps: 3 },
        { step: 14, instrument: 'subBass', note: 45, velocity: 0.84, lengthSteps: 2 },
        { step: 16, instrument: 'subBass', note: 41, velocity: 0.92, lengthSteps: 3 },
        { step: 22, instrument: 'subBass', note: 41, velocity: 0.86, lengthSteps: 2 },
        { step: 26, instrument: 'subBass', note: 43, velocity: 0.9, lengthSteps: 4 },
      ]),
      makeBrick('capetown-afrohouse', 'BAS-02', 'tech-pulse', 'Modular Afro Pulse', 'bass', 1, 5, [
        { step: 2, instrument: 'acidBass', note: 43, velocity: 0.8, lengthSteps: 1 },
        { step: 5, instrument: 'acidBass', note: 43, velocity: 0.75, lengthSteps: 1 },
        { step: 10, instrument: 'acidBass', note: 46, velocity: 0.84, lengthSteps: 1 },
        { step: 14, instrument: 'acidBass', note: 43, velocity: 0.78, lengthSteps: 1 },
      ]),
      makeBrick('capetown-afrohouse', 'KEY-01', 'sunset-pads', 'Atlantic Sunset Chords', 'chords', 2, 2, [
        { step: 0, instrument: 'pad', chord: [55, 58, 62, 65], velocity: 0.68, lengthSteps: 16 },
        { step: 16, instrument: 'pad', chord: [53, 57, 60, 65], velocity: 0.68, lengthSteps: 16 },
      ]),
      makeBrick('capetown-afrohouse', 'LED-01', 'marimba-hook', 'Kalimba Marimba Hook', 'lead', 1, 4, [
        { step: 0, instrument: 'marimba', note: 67, velocity: 0.84, lengthSteps: 2 },
        { step: 3, instrument: 'marimba', note: 70, velocity: 0.8, lengthSteps: 2 },
        { step: 6, instrument: 'marimba', note: 74, velocity: 0.86, lengthSteps: 2 },
        { step: 8, instrument: 'marimba', note: 70, velocity: 0.76, lengthSteps: 2 },
        { step: 11, instrument: 'marimba', note: 72, velocity: 0.82, lengthSteps: 2 },
        { step: 14, instrument: 'marimba', note: 67, velocity: 0.8, lengthSteps: 2 },
      ]),
      makeBrick('capetown-afrohouse', 'LED-02', 'clifton-pluck', 'Clifton Sunset Pluck', 'lead', 2, 4, [
        { step: 0, instrument: 'guitarPluck', note: 67, velocity: 0.78, lengthSteps: 2 },
        { step: 6, instrument: 'guitarPluck', note: 70, velocity: 0.76, lengthSteps: 2 },
        { step: 12, instrument: 'guitarPluck', note: 74, velocity: 0.82, lengthSteps: 3 },
        { step: 18, instrument: 'guitarPluck', note: 72, velocity: 0.76, lengthSteps: 2 },
        { step: 24, instrument: 'guitarPluck', note: 70, velocity: 0.8, lengthSteps: 3 },
      ]),
      makeBrick('capetown-afrohouse', 'SFX-01', 'dub-siren', 'Afro Dub Vocal & Siren', 'fx', 2, 3, [
        { step: 0, instrument: 'vocalChop', note: 67, velocity: 0.68, lengthSteps: 4 },
        { step: 16, instrument: 'vocalChop', note: 70, velocity: 0.66, lengthSteps: 4 },
        { step: 28, instrument: 'siren', note: 74, velocity: 0.44, lengthSteps: 4 },
      ]),
    ],
    starterArrangement: [
      { loopId: 'capetown-afrohouse__tribal-drums', trackIndex: 0, startBar: 0, lengthBars: 8 },
      { loopId: 'capetown-afrohouse__sunset-pads', trackIndex: 1, startBar: 0, lengthBars: 8 },
      { loopId: 'capetown-afrohouse__afro-bass', trackIndex: 2, startBar: 2, lengthBars: 6 },
      { loopId: 'capetown-afrohouse__marimba-hook', trackIndex: 3, startBar: 2, lengthBars: 6 },
      { loopId: 'capetown-afrohouse__threestep-groove', trackIndex: 4, startBar: 4, lengthBars: 4 },
      { loopId: 'capetown-afrohouse__dub-siren', trackIndex: 5, startBar: 6, lengthBars: 2 },
    ],
  },

  // ==================== 3. DURBAN — GQOM ====================
  {
    id: 'durban-gqom',
    city: 'Durban',
    country: 'South Africa',
    region: 'Africa',
    clubName: 'Greyville Warehouse',
    residentDj: 'KZN Selector',
    capacity: '2,400',
    genre: 'Durban Gqom',
    subgenre: 'Dark Broken Bounce & Sirens',
    era: 'SA UNDERGROUND',
    bpm: 127,
    musicalKey: 'C Minor',
    description:
      'Raw KZN concrete pressure: broken syncopated kick triplets, snapping wooden snares, menacing bass swells, and taxi-horn sirens.',
    coords: { x: 58, y: 78 },
    latLon: { lat: -29.85, lon: 31.02 },
    theme: {
      accent: '#f97316',
      accentSoft: 'rgba(249, 115, 22, 0.16)',
      secondary: '#ef4444',
      stageBgTop: '#241008',
      stageBgBottom: '#08080a',
      laserColor: '#fb923c',
    },
    loops: [
      makeBrick('durban-gqom', 'DRM-01', 'gqom-triplet', 'Broken Gqom Bounce', 'drums', 1, 5, [
        { step: 0, instrument: 'kickGqom', velocity: 1.0 },
        { step: 3, instrument: 'kickGqom', velocity: 0.9 },
        { step: 6, instrument: 'kickGqom', velocity: 0.94 },
        { step: 8, instrument: 'clap', velocity: 0.78 },
        { step: 10, instrument: 'kickGqom', velocity: 0.92 },
        { step: 13, instrument: 'rim', velocity: 0.8 },
        { step: 14, instrument: 'kickGqom', velocity: 0.92 },
      ], 0.1),
      makeBrick('durban-gqom', 'DRM-02', 'kzn-snare', 'Umlazi Snare Roll', 'drums', 1, 4, [
        { step: 0, instrument: 'kickGqom', velocity: 0.92 },
        { step: 2, instrument: 'rim', velocity: 0.7 },
        { step: 5, instrument: 'snare', velocity: 0.76 },
        { step: 7, instrument: 'rim', velocity: 0.72 },
        { step: 10, instrument: 'kickGqom', velocity: 0.9 },
        { step: 12, instrument: 'snare', velocity: 0.86 },
        { step: 14, instrument: 'snare', velocity: 0.7 },
        { step: 15, instrument: 'snare', velocity: 0.85 },
      ], 0.08),
      makeBrick('durban-gqom', 'BAS-01', 'gqom-sub', 'Harbour Sub Pressure', 'bass', 2, 5, [
        { step: 0, instrument: 'subBass', note: 36, velocity: 0.98, lengthSteps: 6 },
        { step: 8, instrument: 'subBass', note: 39, velocity: 0.92, lengthSteps: 4, slideTo: 36 },
        { step: 16, instrument: 'subBass', note: 36, velocity: 0.98, lengthSteps: 6 },
        { step: 24, instrument: 'subBass', note: 34, velocity: 0.92, lengthSteps: 6 },
      ]),
      makeBrick('durban-gqom', 'BAS-02', 'dark-hoover', 'Warehouse Hoover Stabs', 'bass', 1, 5, [
        { step: 0, instrument: 'hoover', note: 48, velocity: 0.74, lengthSteps: 3 },
        { step: 6, instrument: 'hoover', note: 48, velocity: 0.7, lengthSteps: 2 },
        { step: 12, instrument: 'hoover', note: 51, velocity: 0.76, lengthSteps: 3 },
      ]),
      makeBrick('durban-gqom', 'KEY-01', 'dark-drone', 'Durban Dark Tension', 'chords', 2, 3, [
        { step: 0, instrument: 'pad', chord: [48, 51, 55], velocity: 0.7, lengthSteps: 16 },
        { step: 16, instrument: 'pad', chord: [46, 50, 55], velocity: 0.7, lengthSteps: 16 },
      ]),
      makeBrick('durban-gqom', 'LED-01', 'kzn-chant-lead', 'Stomping Brass Call', 'lead', 2, 5, [
        { step: 0, instrument: 'brassHit', chord: [48, 55, 60], velocity: 0.86, lengthSteps: 2 },
        { step: 6, instrument: 'brassHit', chord: [48, 55, 60], velocity: 0.8, lengthSteps: 2 },
        { step: 12, instrument: 'brassHit', chord: [51, 58, 63], velocity: 0.84, lengthSteps: 3 },
        { step: 22, instrument: 'brassHit', chord: [50, 55, 62], velocity: 0.84, lengthSteps: 4 },
      ]),
      makeBrick('durban-gqom', 'LED-02', 'taxi-whistle', 'Sgubhu Horn Hook', 'lead', 1, 4, [
        { step: 2, instrument: 'whistleLead', note: 72, velocity: 0.65, lengthSteps: 2 },
        { step: 6, instrument: 'whistleLead', note: 75, velocity: 0.68, lengthSteps: 2 },
        { step: 10, instrument: 'whistleLead', note: 72, velocity: 0.62, lengthSteps: 2 },
        { step: 14, instrument: 'whistleLead', note: 70, velocity: 0.64, lengthSteps: 2 },
      ]),
      makeBrick('durban-gqom', 'SFX-01', 'taxi-siren', 'KZN Airhorn & Siren', 'fx', 2, 5, [
        { step: 0, instrument: 'airhorn', note: 60, velocity: 0.72, lengthSteps: 4 },
        { step: 16, instrument: 'siren', note: 72, velocity: 0.58, lengthSteps: 8 },
        { step: 28, instrument: 'dropImpact', note: 36, velocity: 0.85, lengthSteps: 4 },
      ]),
    ],
    starterArrangement: [
      { loopId: 'durban-gqom__gqom-triplet', trackIndex: 0, startBar: 0, lengthBars: 8 },
      { loopId: 'durban-gqom__gqom-sub', trackIndex: 1, startBar: 0, lengthBars: 8 },
      { loopId: 'durban-gqom__dark-drone', trackIndex: 2, startBar: 0, lengthBars: 8 },
      { loopId: 'durban-gqom__kzn-snare', trackIndex: 3, startBar: 2, lengthBars: 6 },
      { loopId: 'durban-gqom__kzn-chant-lead', trackIndex: 4, startBar: 4, lengthBars: 4 },
      { loopId: 'durban-gqom__taxi-siren', trackIndex: 5, startBar: 6, lengthBars: 2 },
    ],
  },

  // ==================== 4. EAST LONDON — UK GARAGE & SPEED GARAGE ====================
  {
    id: 'london-ukg',
    city: 'East London',
    country: 'United Kingdom',
    region: 'Europe',
    clubName: 'Hackney Pirate Vault',
    residentDj: 'MC Selecta K',
    capacity: '900',
    genre: 'UK Garage',
    subgenre: '2-Step & Speed Garage',
    era: '2026 SCENE',
    bpm: 134,
    musicalKey: 'C Minor',
    description:
      'Skippy 134 BPM 2-step shuffle drums, iconic M1 organ basslines, glossy 9th Rhodes chords, and pirate-radio vocal chops.',
    coords: { x: 47, y: 29 },
    latLon: { lat: 51.54, lon: -0.05 },
    theme: {
      accent: '#eab308',
      accentSoft: 'rgba(234, 179, 8, 0.16)',
      secondary: '#06b6d4',
      stageBgTop: '#1f1b07',
      stageBgBottom: '#0a0b0f',
      laserColor: '#fde047',
    },
    loops: [
      makeBrick('london-ukg', 'DRM-01', 'twostep-skip', '2-Step Swung Shuffle', 'drums', 1, 4, [
        { step: 0, instrument: 'kick909', velocity: 0.94 },
        { step: 2, instrument: 'hatClosed', velocity: 0.56 },
        { step: 3, instrument: 'hatOpen', velocity: 0.54 },
        { step: 4, instrument: 'snare', velocity: 0.92 },
        { step: 6, instrument: 'hatClosed', velocity: 0.56 },
        { step: 7, instrument: 'rim', velocity: 0.62 },
        { step: 10, instrument: 'kick909', velocity: 0.9 },
        { step: 12, instrument: 'snare', velocity: 0.92 },
        { step: 14, instrument: 'hatOpen', velocity: 0.6 },
        { step: 15, instrument: 'rim', velocity: 0.6 },
      ], 0.22),
      makeBrick('london-ukg', 'DRM-02', 'four-speed', 'Speed Garage 4x4', 'drums', 1, 5, [
        { step: 0, instrument: 'kick909', velocity: 0.96 },
        { step: 2, instrument: 'hatOpen', velocity: 0.6 },
        { step: 4, instrument: 'kick909', velocity: 0.94 },
        { step: 4, instrument: 'clap', velocity: 0.78 },
        { step: 6, instrument: 'hatOpen', velocity: 0.6 },
        { step: 8, instrument: 'kick909', velocity: 0.96 },
        { step: 10, instrument: 'hatOpen', velocity: 0.62 },
        { step: 12, instrument: 'kick909', velocity: 0.94 },
        { step: 12, instrument: 'clap', velocity: 0.8 },
        { step: 14, instrument: 'hatOpen', velocity: 0.62 },
      ], 0.14),
      makeBrick('london-ukg', 'BAS-01', 'm1-organ', 'M1 Organ Bassline', 'bass', 2, 5, [
        { step: 0, instrument: 'organBass', note: 48, velocity: 0.94, lengthSteps: 2 },
        { step: 3, instrument: 'organBass', note: 48, velocity: 0.88, lengthSteps: 2 },
        { step: 6, instrument: 'organBass', note: 51, velocity: 0.9, lengthSteps: 2 },
        { step: 10, instrument: 'organBass', note: 55, velocity: 0.92, lengthSteps: 2 },
        { step: 13, instrument: 'organBass', note: 53, velocity: 0.86, lengthSteps: 2 },
        { step: 16, instrument: 'organBass', note: 44, velocity: 0.94, lengthSteps: 2 },
        { step: 19, instrument: 'organBass', note: 46, velocity: 0.88, lengthSteps: 2 },
        { step: 22, instrument: 'organBass', note: 48, velocity: 0.92, lengthSteps: 2 },
        { step: 26, instrument: 'organBass', note: 51, velocity: 0.9, lengthSteps: 3 },
        { step: 30, instrument: 'organBass', note: 46, velocity: 0.86, lengthSteps: 2 },
      ], 0.16),
      makeBrick('london-ukg', 'BAS-02', 'warped-sub', 'Warped Speed Bass', 'bass', 1, 5, [
        { step: 0, instrument: 'reeseBass', note: 48, velocity: 0.88, lengthSteps: 3 },
        { step: 6, instrument: 'reeseBass', note: 51, velocity: 0.84, lengthSteps: 2 },
        { step: 10, instrument: 'reeseBass', note: 46, velocity: 0.88, lengthSteps: 3 },
        { step: 14, instrument: 'reeseBass', note: 48, velocity: 0.84, lengthSteps: 2 },
      ], 0.14),
      makeBrick('london-ukg', 'KEY-01', 'garage-chords', 'Silk 9th Rhodes Stabs', 'chords', 2, 3, [
        { step: 0, instrument: 'rhodes', chord: [60, 63, 67, 70, 74], velocity: 0.78, lengthSteps: 4 },
        { step: 6, instrument: 'rhodes', chord: [60, 63, 67, 70], velocity: 0.7, lengthSteps: 3 },
        { step: 16, instrument: 'rhodes', chord: [56, 60, 63, 67, 70], velocity: 0.78, lengthSteps: 4 },
        { step: 22, instrument: 'rhodes', chord: [58, 62, 65, 70], velocity: 0.74, lengthSteps: 4 },
      ], 0.16),
      makeBrick('london-ukg', 'LED-01', 'chop-vocals', 'Pirate Radio Vocals', 'lead', 1, 4, [
        { step: 0, instrument: 'vocalChop', note: 72, velocity: 0.76, lengthSteps: 2 },
        { step: 3, instrument: 'vocalChop', note: 75, velocity: 0.74, lengthSteps: 2 },
        { step: 6, instrument: 'vocalChop', note: 74, velocity: 0.72, lengthSteps: 2 },
        { step: 10, instrument: 'vocalChop', note: 79, velocity: 0.8, lengthSteps: 2 },
        { step: 14, instrument: 'vocalChop', note: 75, velocity: 0.74, lengthSteps: 2 },
      ], 0.18),
      makeBrick('london-ukg', 'LED-02', 'ukg-hoover', '90s Rave Hoover Riff', 'lead', 1, 5, [
        { step: 0, instrument: 'hoover', note: 60, velocity: 0.7, lengthSteps: 2 },
        { step: 6, instrument: 'hoover', note: 63, velocity: 0.72, lengthSteps: 2 },
        { step: 12, instrument: 'hoover', note: 67, velocity: 0.74, lengthSteps: 3 },
      ], 0.14),
      makeBrick('london-ukg', 'SFX-01', 'rewind-fx', 'Wheel-Up Rewind FX', 'fx', 2, 4, [
        { step: 0, instrument: 'vinylScratch', note: 60, velocity: 0.68, lengthSteps: 2 },
        { step: 16, instrument: 'siren', note: 72, velocity: 0.48, lengthSteps: 4 },
        { step: 28, instrument: 'vinylScratch', note: 64, velocity: 0.72, lengthSteps: 2 },
      ]),
    ],
    starterArrangement: [
      { loopId: 'london-ukg__twostep-skip', trackIndex: 0, startBar: 0, lengthBars: 8 },
      { loopId: 'london-ukg__garage-chords', trackIndex: 1, startBar: 0, lengthBars: 8 },
      { loopId: 'london-ukg__m1-organ', trackIndex: 2, startBar: 2, lengthBars: 6 },
      { loopId: 'london-ukg__chop-vocals', trackIndex: 3, startBar: 4, lengthBars: 4 },
      { loopId: 'london-ukg__rewind-fx', trackIndex: 4, startBar: 4, lengthBars: 4 },
    ],
  },

  // ==================== 5. ATLANTA — DRIFT PHONK & HARD TRAP ====================
  {
    id: 'atlanta-phonk',
    city: 'Atlanta',
    country: 'United States',
    region: 'Americas',
    clubName: 'Midnight Drift Pit',
    residentDj: '808 Vandal',
    capacity: '2,200',
    genre: 'Drift Phonk & Trap',
    subgenre: '808 Slides & Memphis Cowbell',
    era: '2026 SCENE',
    bpm: 142,
    musicalKey: 'C# Minor',
    description:
      'Street-racing 142 BPM Trap & Drift Phonk: rattling hi-hat rolls, booming 808 sub slides, brass hits, and Memphis cowbell leads.',
    coords: { x: 24, y: 43 },
    latLon: { lat: 33.75, lon: -84.39 },
    theme: {
      accent: '#ef4444',
      accentSoft: 'rgba(239, 68, 68, 0.16)',
      secondary: '#f59e0b',
      stageBgTop: '#230909',
      stageBgBottom: '#09090b',
      laserColor: '#f87171',
    },
    loops: [
      makeBrick('atlanta-phonk', 'DRM-01', 'trap-drums', '808 Trap Hat Rolls', 'drums', 1, 5, [
        { step: 0, instrument: 'kick808', velocity: 0.98 },
        { step: 0, instrument: 'hatClosed', velocity: 0.62 },
        { step: 2, instrument: 'hatClosed', velocity: 0.56 },
        { step: 4, instrument: 'hatClosed', velocity: 0.62 },
        { step: 5, instrument: 'hatClosed', velocity: 0.48 },
        { step: 6, instrument: 'hatClosed', velocity: 0.54 },
        { step: 7, instrument: 'hatClosed', velocity: 0.46 },
        { step: 8, instrument: 'snare', velocity: 0.96 },
        { step: 8, instrument: 'clap', velocity: 0.74 },
        { step: 10, instrument: 'kick808', velocity: 0.92 },
        { step: 11, instrument: 'hatClosed', velocity: 0.6 },
        { step: 12, instrument: 'hatClosed', velocity: 0.62 },
        { step: 13, instrument: 'hatClosed', velocity: 0.5 },
        { step: 14, instrument: 'kick808', velocity: 0.9 },
        { step: 15, instrument: 'hatOpen', velocity: 0.6 },
      ]),
      makeBrick('atlanta-phonk', 'DRM-02', 'phonk-snare-fill', 'Memphis Double Kick', 'drums', 1, 5, [
        { step: 0, instrument: 'kick808', velocity: 1.0 },
        { step: 3, instrument: 'kick808', velocity: 0.85 },
        { step: 8, instrument: 'snare', velocity: 0.96 },
        { step: 12, instrument: 'kick808', velocity: 0.92 },
        { step: 13, instrument: 'snare', velocity: 0.7 },
        { step: 14, instrument: 'snare', velocity: 0.8 },
        { step: 15, instrument: 'snare', velocity: 0.92 },
      ]),
      makeBrick('atlanta-phonk', 'BAS-01', '808-slides', 'Booming 808 Sub Slides', 'bass', 2, 5, [
        { step: 0, instrument: 'subBass', note: 37, velocity: 0.98, lengthSteps: 6 },
        { step: 10, instrument: 'subBass', note: 37, velocity: 0.94, lengthSteps: 4, slideTo: 44 },
        { step: 14, instrument: 'subBass', note: 40, velocity: 0.92, lengthSteps: 2 },
        { step: 16, instrument: 'subBass', note: 33, velocity: 0.98, lengthSteps: 6 },
        { step: 26, instrument: 'subBass', note: 35, velocity: 0.94, lengthSteps: 4, slideTo: 37 },
      ]),
      makeBrick('atlanta-phonk', 'BAS-02', 'distorted-808', 'Overdriven Phonk Sub', 'bass', 1, 5, [
        { step: 0, instrument: 'reeseBass', note: 37, velocity: 0.9, lengthSteps: 4 },
        { step: 6, instrument: 'reeseBass', note: 37, velocity: 0.84, lengthSteps: 2 },
        { step: 10, instrument: 'reeseBass', note: 40, velocity: 0.88, lengthSteps: 3 },
      ]),
      makeBrick('atlanta-phonk', 'KEY-01', 'dark-brass', 'Arena Trap Brass Hits', 'chords', 2, 4, [
        { step: 0, instrument: 'brassHit', chord: [49, 56, 61, 64], velocity: 0.86, lengthSteps: 4 },
        { step: 16, instrument: 'brassHit', chord: [45, 52, 57, 61], velocity: 0.86, lengthSteps: 4 },
        { step: 24, instrument: 'brassHit', chord: [47, 54, 59, 63], velocity: 0.84, lengthSteps: 4 },
      ]),
      makeBrick('atlanta-phonk', 'LED-01', 'phonk-cowbell', 'Drift Phonk Cowbell', 'lead', 2, 5, [
        { step: 0, instrument: 'cowbell', note: 61, velocity: 0.88, lengthSteps: 2 },
        { step: 3, instrument: 'cowbell', note: 64, velocity: 0.84, lengthSteps: 2 },
        { step: 6, instrument: 'cowbell', note: 68, velocity: 0.9, lengthSteps: 2 },
        { step: 8, instrument: 'cowbell', note: 64, velocity: 0.82, lengthSteps: 2 },
        { step: 11, instrument: 'cowbell', note: 61, velocity: 0.86, lengthSteps: 2 },
        { step: 14, instrument: 'cowbell', note: 59, velocity: 0.84, lengthSteps: 2 },
        { step: 16, instrument: 'cowbell', note: 61, velocity: 0.88, lengthSteps: 2 },
        { step: 19, instrument: 'cowbell', note: 64, velocity: 0.86, lengthSteps: 2 },
        { step: 22, instrument: 'cowbell', note: 69, velocity: 0.92, lengthSteps: 2 },
        { step: 25, instrument: 'cowbell', note: 68, velocity: 0.88, lengthSteps: 2 },
        { step: 28, instrument: 'cowbell', note: 64, velocity: 0.84, lengthSteps: 2 },
      ]),
      makeBrick('atlanta-phonk', 'LED-02', 'talkbox-lead', 'West Coast Drift Lead', 'lead', 1, 4, [
        { step: 0, instrument: 'talkbox', note: 61, velocity: 0.72, lengthSteps: 3 },
        { step: 8, instrument: 'talkbox', note: 64, velocity: 0.74, lengthSteps: 3 },
        { step: 12, instrument: 'talkbox', note: 68, velocity: 0.78, lengthSteps: 3 },
      ]),
      makeBrick('atlanta-phonk', 'SFX-01', 'tape-fx', 'Vinyl Scratch & Drop', 'fx', 2, 4, [
        { step: 0, instrument: 'dropImpact', note: 37, velocity: 0.86, lengthSteps: 4 },
        { step: 14, instrument: 'vinylScratch', note: 56, velocity: 0.75, lengthSteps: 2 },
        { step: 30, instrument: 'vinylScratch', note: 61, velocity: 0.78, lengthSteps: 2 },
      ]),
    ],
    starterArrangement: [
      { loopId: 'atlanta-phonk__trap-drums', trackIndex: 0, startBar: 0, lengthBars: 8 },
      { loopId: 'atlanta-phonk__808-slides', trackIndex: 1, startBar: 0, lengthBars: 8 },
      { loopId: 'atlanta-phonk__phonk-cowbell', trackIndex: 2, startBar: 2, lengthBars: 6 },
      { loopId: 'atlanta-phonk__dark-brass', trackIndex: 3, startBar: 4, lengthBars: 4 },
      { loopId: 'atlanta-phonk__tape-fx', trackIndex: 4, startBar: 4, lengthBars: 4 },
    ],
  },

  // ==================== 6. RIO × NEWARK — BAILE FUNK & JERSEY CLUB ====================
  {
    id: 'rio-baileclub',
    city: 'Rio × Newark',
    country: 'Brazil / USA',
    region: 'Americas',
    clubName: 'Favela Club Arena',
    residentDj: 'MC Brickyard',
    capacity: '3,500',
    genre: 'Baile & Jersey Club',
    subgenre: 'Tamborzão & 5-Kick Bounce',
    era: '2026 SCENE',
    bpm: 138,
    musicalKey: 'D Minor',
    description:
      'Explosive 138 BPM cross-continental bounce: Brazilian Tamborzão rhythm, Newark Jersey 5-kick triplet, rhythmic bed-squeaks, and airhorns.',
    coords: { x: 32, y: 71 },
    latLon: { lat: -22.9, lon: -43.17 },
    theme: {
      accent: '#84cc16',
      accentSoft: 'rgba(132, 204, 22, 0.16)',
      secondary: '#eab308',
      stageBgTop: '#162107',
      stageBgBottom: '#080b08',
      laserColor: '#a3e635',
    },
    loops: [
      makeBrick('rio-baileclub', 'DRM-01', 'jersey-5kick', 'Jersey 5-Kick Bounce', 'drums', 1, 5, [
        { step: 0, instrument: 'kick909', velocity: 0.98 },
        { step: 4, instrument: 'kick909', velocity: 0.96 },
        { step: 8, instrument: 'kick909', velocity: 0.98 },
        { step: 11, instrument: 'kick909', velocity: 0.94 },
        { step: 14, instrument: 'kick909', velocity: 0.95 },
        { step: 4, instrument: 'clap', velocity: 0.6 },
        { step: 12, instrument: 'clap', velocity: 0.65 },
      ]),
      makeBrick('rio-baileclub', 'DRM-02', 'tamborzao', 'Rio Tamborzão Break', 'drums', 1, 5, [
        { step: 0, instrument: 'kickBoom', velocity: 0.96 },
        { step: 3, instrument: 'snare', velocity: 0.85 },
        { step: 6, instrument: 'conga', note: 50, velocity: 0.78 },
        { step: 8, instrument: 'kickBoom', velocity: 0.9 },
        { step: 10, instrument: 'snare', velocity: 0.88 },
        { step: 13, instrument: 'conga', note: 55, velocity: 0.8 },
        { step: 15, instrument: 'rim', velocity: 0.7 },
      ]),
      makeBrick('rio-baileclub', 'BAS-01', 'baile-808', 'Favela Sub Bounce', 'bass', 2, 5, [
        { step: 0, instrument: 'subBass', note: 38, velocity: 0.96, lengthSteps: 4 },
        { step: 6, instrument: 'subBass', note: 38, velocity: 0.9, lengthSteps: 2 },
        { step: 11, instrument: 'subBass', note: 41, velocity: 0.94, lengthSteps: 3 },
        { step: 14, instrument: 'subBass', note: 43, velocity: 0.92, lengthSteps: 2 },
        { step: 16, instrument: 'subBass', note: 38, velocity: 0.96, lengthSteps: 4 },
        { step: 27, instrument: 'subBass', note: 36, velocity: 0.94, lengthSteps: 4 },
      ]),
      makeBrick('rio-baileclub', 'BAS-02', 'funk-slap', 'Carioca Funk Bass', 'bass', 1, 4, [
        { step: 0, instrument: 'slapBass', note: 50, velocity: 0.88, lengthSteps: 2 },
        { step: 3, instrument: 'slapBass', note: 53, velocity: 0.85, lengthSteps: 2 },
        { step: 8, instrument: 'slapBass', note: 50, velocity: 0.88, lengthSteps: 2 },
        { step: 11, instrument: 'slapBass', note: 55, velocity: 0.9, lengthSteps: 2 },
      ]),
      makeBrick('rio-baileclub', 'KEY-01', 'club-stabs', 'Jersey Brass Stabs', 'chords', 1, 4, [
        { step: 0, instrument: 'brassHit', chord: [50, 53, 57], velocity: 0.82, lengthSteps: 2 },
        { step: 8, instrument: 'brassHit', chord: [50, 53, 57], velocity: 0.8, lengthSteps: 2 },
        { step: 11, instrument: 'brassHit', chord: [53, 57, 60], velocity: 0.82, lengthSteps: 2 },
      ]),
      makeBrick('rio-baileclub', 'LED-01', 'bed-squeak', 'Jersey Bed Squeak', 'lead', 1, 5, [
        { step: 2, instrument: 'bedSqueak', note: 74, velocity: 0.72, lengthSteps: 2 },
        { step: 6, instrument: 'bedSqueak', note: 74, velocity: 0.68, lengthSteps: 2 },
        { step: 10, instrument: 'bedSqueak', note: 77, velocity: 0.74, lengthSteps: 2 },
        { step: 14, instrument: 'bedSqueak', note: 74, velocity: 0.7, lengthSteps: 2 },
      ]),
      makeBrick('rio-baileclub', 'LED-02', 'baile-chant', 'Hyped Vocal Chops', 'lead', 1, 4, [
        { step: 0, instrument: 'vocalChop', note: 62, velocity: 0.78, lengthSteps: 2 },
        { step: 4, instrument: 'vocalChop', note: 65, velocity: 0.76, lengthSteps: 2 },
        { step: 11, instrument: 'vocalChop', note: 69, velocity: 0.8, lengthSteps: 2 },
        { step: 14, instrument: 'vocalChop', note: 65, velocity: 0.75, lengthSteps: 2 },
      ]),
      makeBrick('rio-baileclub', 'SFX-01', 'triple-airhorn', 'Reggaeton/Club Airhorn', 'fx', 2, 5, [
        { step: 0, instrument: 'airhorn', note: 62, velocity: 0.76, lengthSteps: 2 },
        { step: 3, instrument: 'airhorn', note: 62, velocity: 0.72, lengthSteps: 2 },
        { step: 6, instrument: 'airhorn', note: 62, velocity: 0.8, lengthSteps: 4 },
        { step: 24, instrument: 'riser', note: 62, velocity: 0.65, lengthSteps: 8 },
      ]),
    ],
    starterArrangement: [
      { loopId: 'rio-baileclub__jersey-5kick', trackIndex: 0, startBar: 0, lengthBars: 8 },
      { loopId: 'rio-baileclub__tamborzao', trackIndex: 1, startBar: 2, lengthBars: 6 },
      { loopId: 'rio-baileclub__baile-808', trackIndex: 2, startBar: 0, lengthBars: 8 },
      { loopId: 'rio-baileclub__bed-squeak', trackIndex: 3, startBar: 4, lengthBars: 4 },
      { loopId: 'rio-baileclub__club-stabs', trackIndex: 4, startBar: 2, lengthBars: 6 },
      { loopId: 'rio-baileclub__triple-airhorn', trackIndex: 5, startBar: 6, lengthBars: 2 },
    ],
  },

  // ==================== 7. LAGOS — AFROBEATS & ALTÉ ====================
  {
    id: 'lagos-afrobeats',
    city: 'Lagos',
    country: 'Nigeria',
    region: 'Africa',
    clubName: 'Victoria Island Deck',
    residentDj: 'DJ Eko Wave',
    capacity: '1,600',
    genre: 'Afrobeats & Alté',
    subgenre: 'Rimshot Bounce & Guitar Pluck',
    era: '2026 SCENE',
    bpm: 104,
    musicalKey: 'A Minor',
    description:
      'Infectious 104 BPM Lagos sunlight: tresillo rimshot bounce, crisp shekere sweeps, sparkling clean guitar plucks, and golden slap bass.',
    coords: { x: 49, y: 60 },
    latLon: { lat: 6.43, lon: 3.42 },
    theme: {
      accent: '#22c55e',
      accentSoft: 'rgba(34, 197, 94, 0.16)',
      secondary: '#f59e0b',
      stageBgTop: '#082112',
      stageBgBottom: '#090b0c',
      laserColor: '#4ade80',
    },
    loops: [
      makeBrick('lagos-afrobeats', 'DRM-01', 'eko-rimshot', 'Lagos Tresillo Rimshot', 'drums', 1, 3, [
        { step: 0, instrument: 'kick909', velocity: 0.9 },
        { step: 0, instrument: 'shekere', velocity: 0.62 },
        { step: 3, instrument: 'rim', velocity: 0.8 },
        { step: 4, instrument: 'shekere', velocity: 0.56 },
        { step: 6, instrument: 'rim', velocity: 0.72 },
        { step: 8, instrument: 'kick909', velocity: 0.88 },
        { step: 8, instrument: 'shekere', velocity: 0.64 },
        { step: 11, instrument: 'rim', velocity: 0.78 },
        { step: 12, instrument: 'shekere', velocity: 0.58 },
        { step: 14, instrument: 'conga', note: 57, velocity: 0.66 },
      ], 0.14),
      makeBrick('lagos-afrobeats', 'DRM-02', 'island-shaker', 'Shekere & Conga Roll', 'drums', 1, 3, [
        { step: 2, instrument: 'shekere', velocity: 0.65 },
        { step: 5, instrument: 'conga', note: 60, velocity: 0.64 },
        { step: 7, instrument: 'shekere', velocity: 0.7 },
        { step: 10, instrument: 'shekere', velocity: 0.65 },
        { step: 13, instrument: 'conga', note: 64, velocity: 0.68 },
        { step: 15, instrument: 'hatOpen', velocity: 0.45 },
      ], 0.12),
      makeBrick('lagos-afrobeats', 'BAS-01', 'eko-sub', 'Warm Island Sub', 'bass', 2, 4, [
        { step: 0, instrument: 'subBass', note: 45, velocity: 0.9, lengthSteps: 6 },
        { step: 8, instrument: 'subBass', note: 41, velocity: 0.88, lengthSteps: 6 },
        { step: 16, instrument: 'subBass', note: 43, velocity: 0.9, lengthSteps: 6 },
        { step: 24, instrument: 'subBass', note: 40, velocity: 0.88, lengthSteps: 6 },
      ]),
      makeBrick('lagos-afrobeats', 'BAS-02', 'afro-slap', 'Golden Slap Bass', 'bass', 2, 4, [
        { step: 0, instrument: 'slapBass', note: 45, velocity: 0.88, lengthSteps: 2 },
        { step: 6, instrument: 'slapBass', note: 48, velocity: 0.84, lengthSteps: 2 },
        { step: 10, instrument: 'slapBass', note: 41, velocity: 0.86, lengthSteps: 3 },
        { step: 16, instrument: 'slapBass', note: 43, velocity: 0.88, lengthSteps: 2 },
        { step: 22, instrument: 'slapBass', note: 47, velocity: 0.84, lengthSteps: 2 },
        { step: 26, instrument: 'slapBass', note: 40, velocity: 0.86, lengthSteps: 3 },
      ], 0.1),
      makeBrick('lagos-afrobeats', 'KEY-01', 'alte-rhodes', 'Alté Sunset Keys', 'chords', 2, 3, [
        { step: 0, instrument: 'rhodes', chord: [57, 60, 64, 67], velocity: 0.72, lengthSteps: 8 },
        { step: 8, instrument: 'rhodes', chord: [53, 57, 60, 64], velocity: 0.72, lengthSteps: 8 },
        { step: 16, instrument: 'rhodes', chord: [55, 59, 62, 67], velocity: 0.72, lengthSteps: 8 },
        { step: 24, instrument: 'rhodes', chord: [52, 55, 59, 64], velocity: 0.72, lengthSteps: 8 },
      ]),
      makeBrick('lagos-afrobeats', 'LED-01', 'guitar-riff', 'Lagos Clean Guitar', 'lead', 2, 4, [
        { step: 0, instrument: 'guitarPluck', note: 69, velocity: 0.82, lengthSteps: 2 },
        { step: 3, instrument: 'guitarPluck', note: 72, velocity: 0.78, lengthSteps: 2 },
        { step: 6, instrument: 'guitarPluck', note: 76, velocity: 0.84, lengthSteps: 2 },
        { step: 10, instrument: 'guitarPluck', note: 72, velocity: 0.76, lengthSteps: 2 },
        { step: 16, instrument: 'guitarPluck', note: 71, velocity: 0.8, lengthSteps: 2 },
        { step: 19, instrument: 'guitarPluck', note: 74, velocity: 0.82, lengthSteps: 2 },
        { step: 22, instrument: 'guitarPluck', note: 76, velocity: 0.86, lengthSteps: 3 },
      ], 0.12),
      makeBrick('lagos-afrobeats', 'LED-02', 'kalimba-top', 'Afro Marimba Top', 'lead', 1, 3, [
        { step: 2, instrument: 'marimba', note: 72, velocity: 0.74, lengthSteps: 2 },
        { step: 6, instrument: 'marimba', note: 76, velocity: 0.78, lengthSteps: 2 },
        { step: 11, instrument: 'marimba', note: 74, velocity: 0.76, lengthSteps: 2 },
        { step: 14, instrument: 'marimba', note: 69, velocity: 0.74, lengthSteps: 2 },
      ]),
      makeBrick('lagos-afrobeats', 'SFX-01', 'island-vox', 'Sunset Vocal Chop FX', 'fx', 2, 3, [
        { step: 4, instrument: 'vocalChop', note: 69, velocity: 0.65, lengthSteps: 3 },
        { step: 18, instrument: 'vocalChop', note: 72, velocity: 0.68, lengthSteps: 3 },
        { step: 28, instrument: 'riser', note: 64, velocity: 0.45, lengthSteps: 4 },
      ]),
    ],
    starterArrangement: [
      { loopId: 'lagos-afrobeats__eko-rimshot', trackIndex: 0, startBar: 0, lengthBars: 8 },
      { loopId: 'lagos-afrobeats__island-shaker', trackIndex: 1, startBar: 2, lengthBars: 6 },
      { loopId: 'lagos-afrobeats__alte-rhodes', trackIndex: 2, startBar: 0, lengthBars: 8 },
      { loopId: 'lagos-afrobeats__eko-sub', trackIndex: 3, startBar: 2, lengthBars: 6 },
      { loopId: 'lagos-afrobeats__guitar-riff', trackIndex: 4, startBar: 4, lengthBars: 4 },
    ],
  },

  // ==================== 8. MIAMI — FUTURE BASS & HYPERPOP ====================
  {
    id: 'miami-futurebass',
    city: 'Miami',
    country: 'United States',
    region: 'Americas',
    clubName: 'Ocean Drive Arena',
    residentDj: 'DJ Neon Tide',
    capacity: '4,000',
    genre: 'Future Bass & Hyperpop',
    subgenre: 'Festival Saw & Glitch Arp',
    era: '2026 SCENE',
    bpm: 152,
    musicalKey: 'G Major',
    description:
      'Festival-sized 152 BPM halftime drops: massive pumping supersaw chords, glittering hyperpop chip arps, and stadium risers.',
    coords: { x: 25, y: 48 },
    latLon: { lat: 25.76, lon: -80.19 },
    theme: {
      accent: '#10b981',
      accentSoft: 'rgba(16, 185, 129, 0.16)',
      secondary: '#0ea5e9',
      stageBgTop: '#082218',
      stageBgBottom: '#080c12',
      laserColor: '#34d399',
    },
    loops: [
      makeBrick('miami-futurebass', 'DRM-01', 'halftime-drop', 'Festival Halftime Drums', 'drums', 1, 5, [
        { step: 0, instrument: 'kick808', velocity: 0.98 },
        { step: 2, instrument: 'hatClosed', velocity: 0.56 },
        { step: 4, instrument: 'hatClosed', velocity: 0.6 },
        { step: 6, instrument: 'kick808', velocity: 0.9 },
        { step: 8, instrument: 'snare', velocity: 0.96 },
        { step: 8, instrument: 'clap', velocity: 0.84 },
        { step: 11, instrument: 'kick808', velocity: 0.88 },
        { step: 12, instrument: 'hatOpen', velocity: 0.66 },
        { step: 14, instrument: 'hatClosed', velocity: 0.6 },
      ]),
      makeBrick('miami-futurebass', 'DRM-02', 'hyper-break', 'Hyperpop Glitch Drums', 'drums', 1, 5, [
        { step: 0, instrument: 'kick909', velocity: 0.96 },
        { step: 3, instrument: 'hatClosed', velocity: 0.6 },
        { step: 5, instrument: 'snare', velocity: 0.72 },
        { step: 8, instrument: 'clap', velocity: 0.88 },
        { step: 10, instrument: 'kick909', velocity: 0.92 },
        { step: 14, instrument: 'snare', velocity: 0.8 },
        { step: 15, instrument: 'hatOpen', velocity: 0.68 },
      ]),
      makeBrick('miami-futurebass', 'BAS-01', 'stadium-sub', 'Festival 808 Sub', 'bass', 2, 5, [
        { step: 0, instrument: 'subBass', note: 43, velocity: 0.96, lengthSteps: 8 },
        { step: 8, instrument: 'subBass', note: 47, velocity: 0.94, lengthSteps: 8 },
        { step: 16, instrument: 'subBass', note: 48, velocity: 0.96, lengthSteps: 8 },
        { step: 24, instrument: 'subBass', note: 45, velocity: 0.94, lengthSteps: 8 },
      ]),
      makeBrick('miami-futurebass', 'BAS-02', 'saw-bass-drop', 'Crunch Saw Bassline', 'bass', 1, 5, [
        { step: 0, instrument: 'reeseBass', note: 43, velocity: 0.9, lengthSteps: 3 },
        { step: 4, instrument: 'reeseBass', note: 43, velocity: 0.86, lengthSteps: 3 },
        { step: 8, instrument: 'reeseBass', note: 47, velocity: 0.9, lengthSteps: 3 },
        { step: 12, instrument: 'reeseBass', note: 48, velocity: 0.92, lengthSteps: 3 },
      ]),
      makeBrick('miami-futurebass', 'KEY-01', 'wobble-saws', 'Pumping Supersaw Stack', 'chords', 2, 5, [
        { step: 0, instrument: 'supersaw', chord: [55, 59, 62, 66], velocity: 0.86, lengthSteps: 3 },
        { step: 4, instrument: 'supersaw', chord: [55, 59, 62, 66], velocity: 0.8, lengthSteps: 3 },
        { step: 8, instrument: 'supersaw', chord: [59, 62, 66, 69], velocity: 0.86, lengthSteps: 3 },
        { step: 12, instrument: 'supersaw', chord: [59, 62, 66, 69], velocity: 0.8, lengthSteps: 3 },
        { step: 16, instrument: 'supersaw', chord: [60, 64, 67, 71], velocity: 0.86, lengthSteps: 3 },
        { step: 20, instrument: 'supersaw', chord: [60, 64, 67, 71], velocity: 0.8, lengthSteps: 3 },
        { step: 24, instrument: 'supersaw', chord: [57, 62, 66, 69], velocity: 0.86, lengthSteps: 3 },
        { step: 28, instrument: 'supersaw', chord: [57, 62, 66, 69], velocity: 0.82, lengthSteps: 3 },
      ]),
      makeBrick('miami-futurebass', 'LED-01', 'hyper-arp', 'Hyperpop Glitch Arp', 'lead', 1, 4, [
        { step: 0, instrument: 'chipArp', note: 79, velocity: 0.74, lengthSteps: 1 },
        { step: 2, instrument: 'chipArp', note: 74, velocity: 0.72, lengthSteps: 1 },
        { step: 4, instrument: 'chipArp', note: 76, velocity: 0.76, lengthSteps: 1 },
        { step: 6, instrument: 'chipArp', note: 79, velocity: 0.8, lengthSteps: 1 },
        { step: 8, instrument: 'chipArp', note: 83, velocity: 0.84, lengthSteps: 1 },
        { step: 10, instrument: 'chipArp', note: 79, velocity: 0.76, lengthSteps: 1 },
        { step: 12, instrument: 'chipArp', note: 78, velocity: 0.74, lengthSteps: 1 },
        { step: 14, instrument: 'chipArp', note: 74, velocity: 0.76, lengthSteps: 1 },
      ]),
      makeBrick('miami-futurebass', 'LED-02', 'future-vocal', 'Sky High Vocal Lead', 'lead', 2, 4, [
        { step: 2, instrument: 'vocalChop', note: 79, velocity: 0.76, lengthSteps: 3 },
        { step: 10, instrument: 'vocalChop', note: 83, velocity: 0.78, lengthSteps: 3 },
        { step: 18, instrument: 'vocalChop', note: 81, velocity: 0.76, lengthSteps: 3 },
        { step: 26, instrument: 'vocalChop', note: 79, velocity: 0.8, lengthSteps: 4 },
      ]),
      makeBrick('miami-futurebass', 'SFX-01', 'arena-riser', 'Stadium Drop & Riser', 'fx', 2, 4, [
        { step: 0, instrument: 'dropImpact', note: 43, velocity: 0.86, lengthSteps: 4 },
        { step: 8, instrument: 'vocalChop', note: 79, velocity: 0.74, lengthSteps: 3 },
        { step: 20, instrument: 'riser', note: 67, velocity: 0.7, lengthSteps: 12 },
      ]),
    ],
    starterArrangement: [
      { loopId: 'miami-futurebass__halftime-drop', trackIndex: 0, startBar: 0, lengthBars: 8 },
      { loopId: 'miami-futurebass__wobble-saws', trackIndex: 1, startBar: 0, lengthBars: 8 },
      { loopId: 'miami-futurebass__stadium-sub', trackIndex: 2, startBar: 2, lengthBars: 6 },
      { loopId: 'miami-futurebass__hyper-arp', trackIndex: 3, startBar: 4, lengthBars: 4 },
      { loopId: 'miami-futurebass__arena-riser', trackIndex: 4, startBar: 6, lengthBars: 2 },
    ],
  },

  // ==================== 9. IBIZA — AMNESIA TERRACE (PS2 CLASSIC) ====================
  {
    id: 'ibiza-house',
    city: 'Ibiza',
    country: 'Spain',
    region: 'Europe',
    clubName: 'Amnesia Terrace',
    residentDj: 'DJ Sol Balearic',
    capacity: '5,000',
    genre: 'Classic House',
    subgenre: 'Balearic Piano & Disco',
    era: 'PS2 CLASSIC',
    bpm: 125,
    musicalKey: 'A Minor',
    description:
      'Sun-drenched Amnesia terrace house: crisp 909 hats, euphoric Italian piano stabs, and rubbery disco funk basslines.',
    coords: { x: 48, y: 40 },
    latLon: { lat: 38.98, lon: 1.43 },
    theme: {
      accent: '#06b6d4',
      accentSoft: 'rgba(6, 182, 212, 0.16)',
      secondary: '#f97316',
      stageBgTop: '#082032',
      stageBgBottom: '#0a0d12',
      laserColor: '#22d3ee',
    },
    loops: [
      makeBrick('ibiza-house', 'DRM-01', '909-groove', 'Terrace 909 Four-Floor', 'drums', 1, 3, [
        { step: 0, instrument: 'kick909', velocity: 0.94 },
        { step: 2, instrument: 'hatOpen', velocity: 0.64 },
        { step: 4, instrument: 'kick909', velocity: 0.92 },
        { step: 4, instrument: 'clap', velocity: 0.82 },
        { step: 6, instrument: 'hatOpen', velocity: 0.64 },
        { step: 8, instrument: 'kick909', velocity: 0.94 },
        { step: 10, instrument: 'hatOpen', velocity: 0.64 },
        { step: 12, instrument: 'kick909', velocity: 0.92 },
        { step: 12, instrument: 'clap', velocity: 0.84 },
        { step: 14, instrument: 'hatOpen', velocity: 0.66 },
        { step: 15, instrument: 'hatClosed', velocity: 0.46 },
      ], 0.06),
      makeBrick('ibiza-house', 'DRM-02', 'disco-hats', 'Shuffled Top Hats', 'drums', 1, 2, [
        { step: 0, instrument: 'hatClosed', velocity: 0.52 },
        { step: 2, instrument: 'hatOpen', velocity: 0.6 },
        { step: 3, instrument: 'shaker', velocity: 0.48 },
        { step: 4, instrument: 'hatClosed', velocity: 0.52 },
        { step: 6, instrument: 'hatOpen', velocity: 0.6 },
        { step: 8, instrument: 'hatClosed', velocity: 0.52 },
        { step: 10, instrument: 'hatOpen', velocity: 0.62 },
        { step: 11, instrument: 'rim', velocity: 0.5 },
        { step: 12, instrument: 'hatClosed', velocity: 0.52 },
        { step: 14, instrument: 'hatOpen', velocity: 0.62 },
      ], 0.12),
      makeBrick('ibiza-house', 'BAS-01', 'funk-bass', 'Balearic Funk Bass', 'bass', 2, 4, [
        { step: 0, instrument: 'funkBass', note: 45, velocity: 0.92, lengthSteps: 2 },
        { step: 3, instrument: 'funkBass', note: 45, velocity: 0.84, lengthSteps: 2 },
        { step: 6, instrument: 'funkBass', note: 48, velocity: 0.9, lengthSteps: 2 },
        { step: 10, instrument: 'funkBass', note: 50, velocity: 0.88, lengthSteps: 2 },
        { step: 14, instrument: 'funkBass', note: 48, velocity: 0.86, lengthSteps: 2 },
        { step: 16, instrument: 'funkBass', note: 41, velocity: 0.92, lengthSteps: 2 },
        { step: 19, instrument: 'funkBass', note: 41, velocity: 0.84, lengthSteps: 2 },
        { step: 22, instrument: 'funkBass', note: 43, velocity: 0.9, lengthSteps: 2 },
        { step: 26, instrument: 'funkBass', note: 45, velocity: 0.9, lengthSteps: 3 },
        { step: 30, instrument: 'funkBass', note: 43, velocity: 0.86, lengthSteps: 2 },
      ]),
      makeBrick('ibiza-house', 'BAS-02', 'octave-disco', 'Octave Disco Pump', 'bass', 1, 4, [
        { step: 0, instrument: 'slapBass', note: 45, velocity: 0.86, lengthSteps: 1 },
        { step: 2, instrument: 'slapBass', note: 57, velocity: 0.82, lengthSteps: 1 },
        { step: 4, instrument: 'slapBass', note: 45, velocity: 0.86, lengthSteps: 1 },
        { step: 6, instrument: 'slapBass', note: 57, velocity: 0.82, lengthSteps: 1 },
        { step: 8, instrument: 'slapBass', note: 48, velocity: 0.86, lengthSteps: 1 },
        { step: 10, instrument: 'slapBass', note: 60, velocity: 0.82, lengthSteps: 1 },
        { step: 12, instrument: 'slapBass', note: 43, velocity: 0.86, lengthSteps: 1 },
        { step: 14, instrument: 'slapBass', note: 55, velocity: 0.82, lengthSteps: 1 },
      ]),
      makeBrick('ibiza-house', 'KEY-01', 'piano-stabs', 'Euphoric House Piano', 'chords', 2, 5, [
        { step: 0, instrument: 'pianoHouse', chord: [57, 60, 64, 67], velocity: 0.84, lengthSteps: 3 },
        { step: 3, instrument: 'pianoHouse', chord: [57, 60, 64, 67], velocity: 0.8, lengthSteps: 3 },
        { step: 6, instrument: 'pianoHouse', chord: [57, 60, 64, 69], velocity: 0.84, lengthSteps: 2 },
        { step: 10, instrument: 'pianoHouse', chord: [60, 64, 67, 71], velocity: 0.8, lengthSteps: 3 },
        { step: 16, instrument: 'pianoHouse', chord: [53, 57, 60, 64], velocity: 0.84, lengthSteps: 3 },
        { step: 19, instrument: 'pianoHouse', chord: [53, 57, 60, 64], velocity: 0.8, lengthSteps: 3 },
        { step: 22, instrument: 'pianoHouse', chord: [55, 59, 62, 67], velocity: 0.86, lengthSteps: 4 },
        { step: 28, instrument: 'pianoHouse', chord: [55, 59, 62, 67], velocity: 0.8, lengthSteps: 3 },
      ]),
      makeBrick('ibiza-house', 'KEY-02', 'terrace-pad', 'Sunrise Warm Strings', 'chords', 2, 2, [
        { step: 0, instrument: 'pad', chord: [57, 60, 64, 69], velocity: 0.6, lengthSteps: 16 },
        { step: 16, instrument: 'pad', chord: [53, 57, 60, 64], velocity: 0.6, lengthSteps: 16 },
      ]),
      makeBrick('ibiza-house', 'LED-01', 'pluck-melody', 'Sunset Synth Pluck', 'lead', 1, 3, [
        { step: 0, instrument: 'pluckedSynth', note: 69, velocity: 0.78, lengthSteps: 2 },
        { step: 3, instrument: 'pluckedSynth', note: 72, velocity: 0.76, lengthSteps: 2 },
        { step: 6, instrument: 'pluckedSynth', note: 76, velocity: 0.82, lengthSteps: 2 },
        { step: 10, instrument: 'pluckedSynth', note: 74, velocity: 0.76, lengthSteps: 2 },
        { step: 12, instrument: 'pluckedSynth', note: 72, velocity: 0.78, lengthSteps: 2 },
        { step: 14, instrument: 'pluckedSynth', note: 71, velocity: 0.74, lengthSteps: 2 },
      ]),
      makeBrick('ibiza-house', 'SFX-01', 'terrace-riser', 'Uplifting Vocal & Sweep', 'fx', 2, 4, [
        { step: 0, instrument: 'dropImpact', note: 45, velocity: 0.72, lengthSteps: 4 },
        { step: 8, instrument: 'vocalChop', note: 69, velocity: 0.68, lengthSteps: 3 },
        { step: 24, instrument: 'riser', note: 64, velocity: 0.64, lengthSteps: 8 },
      ]),
    ],
    starterArrangement: [
      { loopId: 'ibiza-house__909-groove', trackIndex: 0, startBar: 0, lengthBars: 8 },
      { loopId: 'ibiza-house__piano-stabs', trackIndex: 1, startBar: 0, lengthBars: 8 },
      { loopId: 'ibiza-house__funk-bass', trackIndex: 2, startBar: 2, lengthBars: 6 },
      { loopId: 'ibiza-house__disco-hats', trackIndex: 3, startBar: 2, lengthBars: 6 },
      { loopId: 'ibiza-house__pluck-melody', trackIndex: 4, startBar: 4, lengthBars: 4 },
      { loopId: 'ibiza-house__terrace-riser', trackIndex: 5, startBar: 6, lengthBars: 2 },
    ],
  },

  // ==================== 10. FRANKFURT / BERLIN — U60311 VAULT (PS2 CLASSIC) ====================
  {
    id: 'berlin-techno',
    city: 'Berlin',
    country: 'Germany',
    region: 'Europe',
    clubName: 'U60311 Vault',
    residentDj: 'Klangwerk 04',
    capacity: '1,900',
    genre: 'Melodic & Acid Techno',
    subgenre: 'Warehouse Rumble & 303',
    era: 'PS2 CLASSIC',
    bpm: 132,
    musicalKey: 'D Minor',
    description:
      'Industrial German concrete inspired by U60311: pounding 909 warehouse kicks, hypnotic 303 acid lines, and towering saw arps.',
    coords: { x: 52, y: 31 },
    latLon: { lat: 52.52, lon: 13.4 },
    theme: {
      accent: '#38bdf8',
      accentSoft: 'rgba(56, 189, 248, 0.16)',
      secondary: '#e11d48',
      stageBgTop: '#0b1524',
      stageBgBottom: '#07080b',
      laserColor: '#7dd3fc',
    },
    loops: [
      makeBrick('berlin-techno', 'DRM-01', 'warehouse-kick', 'Industrial 909 Rumble', 'drums', 1, 5, [
        { step: 0, instrument: 'kick909', velocity: 1.0 },
        { step: 2, instrument: 'hatOpen', velocity: 0.74 },
        { step: 4, instrument: 'kick909', velocity: 0.98 },
        { step: 6, instrument: 'hatOpen', velocity: 0.74 },
        { step: 8, instrument: 'kick909', velocity: 1.0 },
        { step: 10, instrument: 'hatOpen', velocity: 0.74 },
        { step: 12, instrument: 'kick909', velocity: 0.98 },
        { step: 12, instrument: 'clap', velocity: 0.8 },
        { step: 14, instrument: 'hatOpen', velocity: 0.76 },
      ]),
      makeBrick('berlin-techno', 'DRM-02', 'ride-drive', 'Metallic 16th Hats', 'drums', 1, 3, [
        { step: 0, instrument: 'hatClosed', velocity: 0.54 },
        { step: 1, instrument: 'hatClosed', velocity: 0.36 },
        { step: 2, instrument: 'hatOpen', velocity: 0.66 },
        { step: 3, instrument: 'hatClosed', velocity: 0.44 },
        { step: 4, instrument: 'hatClosed', velocity: 0.56 },
        { step: 5, instrument: 'hatClosed', velocity: 0.36 },
        { step: 6, instrument: 'hatOpen', velocity: 0.66 },
        { step: 7, instrument: 'rim', velocity: 0.58 },
        { step: 8, instrument: 'hatClosed', velocity: 0.56 },
        { step: 10, instrument: 'hatOpen', velocity: 0.66 },
        { step: 12, instrument: 'hatClosed', velocity: 0.56 },
        { step: 14, instrument: 'hatOpen', velocity: 0.7 },
      ]),
      makeBrick('berlin-techno', 'BAS-01', 'rolling-303', '303 Acid Rolling Bass', 'bass', 1, 5, [
        { step: 0, instrument: 'acidBass', note: 38, velocity: 0.88, lengthSteps: 1 },
        { step: 1, instrument: 'acidBass', note: 38, velocity: 0.74, lengthSteps: 1 },
        { step: 2, instrument: 'acidBass', note: 45, velocity: 0.92, lengthSteps: 1 },
        { step: 3, instrument: 'acidBass', note: 38, velocity: 0.8, lengthSteps: 1 },
        { step: 5, instrument: 'acidBass', note: 41, velocity: 0.88, lengthSteps: 1 },
        { step: 6, instrument: 'acidBass', note: 38, velocity: 0.84, lengthSteps: 1 },
        { step: 7, instrument: 'acidBass', note: 45, velocity: 0.92, lengthSteps: 1 },
        { step: 9, instrument: 'acidBass', note: 38, velocity: 0.78, lengthSteps: 1 },
        { step: 10, instrument: 'acidBass', note: 48, velocity: 0.94, lengthSteps: 1 },
        { step: 11, instrument: 'acidBass', note: 45, velocity: 0.82, lengthSteps: 1 },
        { step: 13, instrument: 'acidBass', note: 41, velocity: 0.9, lengthSteps: 1 },
        { step: 14, instrument: 'acidBass', note: 43, velocity: 0.88, lengthSteps: 1 },
        { step: 15, instrument: 'acidBass', note: 38, velocity: 0.82, lengthSteps: 1 },
      ]),
      makeBrick('berlin-techno', 'BAS-02', 'sub-gallop', 'Sub Concrete Gallop', 'bass', 1, 4, [
        { step: 1, instrument: 'subBass', note: 38, velocity: 0.86, lengthSteps: 1 },
        { step: 2, instrument: 'subBass', note: 38, velocity: 0.92, lengthSteps: 1 },
        { step: 5, instrument: 'subBass', note: 38, velocity: 0.86, lengthSteps: 1 },
        { step: 6, instrument: 'subBass', note: 38, velocity: 0.92, lengthSteps: 1 },
        { step: 9, instrument: 'subBass', note: 38, velocity: 0.86, lengthSteps: 1 },
        { step: 10, instrument: 'subBass', note: 41, velocity: 0.92, lengthSteps: 1 },
        { step: 13, instrument: 'subBass', note: 38, velocity: 0.86, lengthSteps: 1 },
        { step: 14, instrument: 'subBass', note: 38, velocity: 0.92, lengthSteps: 1 },
      ]),
      makeBrick('berlin-techno', 'KEY-01', 'dark-drone', 'Cathedral Dark Drone', 'chords', 2, 3, [
        { step: 0, instrument: 'pad', chord: [50, 57, 62, 65], velocity: 0.7, lengthSteps: 16 },
        { step: 16, instrument: 'pad', chord: [46, 53, 58, 62], velocity: 0.7, lengthSteps: 16 },
      ]),
      makeBrick('berlin-techno', 'LED-01', 'melodic-arp', 'Hypnotic Afterlife Arp', 'lead', 2, 4, [
        { step: 0, instrument: 'acidLead', note: 62, velocity: 0.8, lengthSteps: 2 },
        { step: 3, instrument: 'acidLead', note: 65, velocity: 0.76, lengthSteps: 2 },
        { step: 6, instrument: 'acidLead', note: 69, velocity: 0.84, lengthSteps: 2 },
        { step: 10, instrument: 'acidLead', note: 70, velocity: 0.8, lengthSteps: 2 },
        { step: 13, instrument: 'acidLead', note: 69, velocity: 0.76, lengthSteps: 2 },
        { step: 16, instrument: 'acidLead', note: 65, velocity: 0.82, lengthSteps: 2 },
        { step: 19, instrument: 'acidLead', note: 69, velocity: 0.78, lengthSteps: 2 },
        { step: 22, instrument: 'acidLead', note: 74, velocity: 0.86, lengthSteps: 2 },
        { step: 26, instrument: 'acidLead', note: 72, velocity: 0.82, lengthSteps: 2 },
        { step: 29, instrument: 'acidLead', note: 69, velocity: 0.78, lengthSteps: 2 },
      ]),
      makeBrick('berlin-techno', 'LED-02', 'bunker-hoover', 'Bunker Hoover Stab', 'lead', 1, 5, [
        { step: 0, instrument: 'hoover', note: 50, velocity: 0.78, lengthSteps: 3 },
        { step: 10, instrument: 'hoover', note: 53, velocity: 0.76, lengthSteps: 2 },
      ]),
      makeBrick('berlin-techno', 'SFX-01', 'tension-sweep', 'Warehouse Tension Riser', 'fx', 2, 4, [
        { step: 0, instrument: 'dropImpact', note: 38, velocity: 0.88, lengthSteps: 4 },
        { step: 20, instrument: 'riser', note: 50, velocity: 0.72, lengthSteps: 12 },
      ]),
    ],
    starterArrangement: [
      { loopId: 'berlin-techno__warehouse-kick', trackIndex: 0, startBar: 0, lengthBars: 8 },
      { loopId: 'berlin-techno__rolling-303', trackIndex: 1, startBar: 0, lengthBars: 8 },
      { loopId: 'berlin-techno__dark-drone', trackIndex: 2, startBar: 0, lengthBars: 8 },
      { loopId: 'berlin-techno__ride-drive', trackIndex: 3, startBar: 2, lengthBars: 6 },
      { loopId: 'berlin-techno__melodic-arp', trackIndex: 4, startBar: 4, lengthBars: 4 },
      { loopId: 'berlin-techno__tension-sweep', trackIndex: 5, startBar: 6, lengthBars: 2 },
    ],
  },

  // ==================== 11. LONDON — THE END (PS2 CLASSIC) ====================
  {
    id: 'london-dnb',
    city: 'London',
    country: 'United Kingdom',
    region: 'Europe',
    clubName: 'The End Basement',
    residentDj: 'DJ Sub Zero',
    capacity: '1,100',
    genre: 'Drum & Bass',
    subgenre: 'Liquid & Neuro Breakbeat',
    era: 'PS2 CLASSIC',
    bpm: 174,
    musicalKey: 'F Minor',
    description:
      'High-octane 174 BPM London breakbeats straight from The End: snapping Amen breaks, snarling Reese basslines, and lush liquid Rhodes.',
    coords: { x: 46, y: 31 },
    latLon: { lat: 51.52, lon: -0.12 },
    theme: {
      accent: '#10b981',
      accentSoft: 'rgba(16, 185, 129, 0.16)',
      secondary: '#eab308',
      stageBgTop: '#071f17',
      stageBgBottom: '#080b0a',
      laserColor: '#34d399',
    },
    loops: [
      makeBrick('london-dnb', 'DRM-01', 'twostep-break', 'Two-Step Amen Break', 'drums', 1, 5, [
        { step: 0, instrument: 'kick909', velocity: 0.96 },
        { step: 0, instrument: 'hatClosed', velocity: 0.62 },
        { step: 2, instrument: 'hatClosed', velocity: 0.56 },
        { step: 4, instrument: 'snare', velocity: 0.96 },
        { step: 6, instrument: 'hatOpen', velocity: 0.58 },
        { step: 7, instrument: 'snare', velocity: 0.48 },
        { step: 9, instrument: 'snare', velocity: 0.44 },
        { step: 10, instrument: 'kick909', velocity: 0.94 },
        { step: 12, instrument: 'snare', velocity: 0.96 },
        { step: 14, instrument: 'hatClosed', velocity: 0.64 },
        { step: 15, instrument: 'snare', velocity: 0.5 },
      ]),
      makeBrick('london-dnb', 'DRM-02', 'jungle-fill', 'Jungle Ghost Shuffle', 'drums', 1, 4, [
        { step: 0, instrument: 'shaker', velocity: 0.56 },
        { step: 2, instrument: 'hatClosed', velocity: 0.62 },
        { step: 4, instrument: 'hatOpen', velocity: 0.68 },
        { step: 6, instrument: 'hatClosed', velocity: 0.56 },
        { step: 8, instrument: 'shaker', velocity: 0.62 },
        { step: 10, instrument: 'hatClosed', velocity: 0.62 },
        { step: 12, instrument: 'hatOpen', velocity: 0.7 },
        { step: 14, instrument: 'rim', velocity: 0.64 },
      ]),
      makeBrick('london-dnb', 'BAS-01', 'reese-monster', 'Detuned Reese Bassline', 'bass', 2, 5, [
        { step: 0, instrument: 'reeseBass', note: 41, velocity: 0.94, lengthSteps: 10 },
        { step: 10, instrument: 'reeseBass', note: 44, velocity: 0.9, lengthSteps: 6 },
        { step: 16, instrument: 'reeseBass', note: 39, velocity: 0.94, lengthSteps: 10 },
        { step: 26, instrument: 'reeseBass', note: 37, velocity: 0.92, lengthSteps: 6 },
      ]),
      makeBrick('london-dnb', 'BAS-02', 'jumpup-wobble', 'Jump-Up Foghorn Sub', 'bass', 1, 5, [
        { step: 0, instrument: 'subBass', note: 41, velocity: 0.96, lengthSteps: 4 },
        { step: 6, instrument: 'subBass', note: 44, velocity: 0.92, lengthSteps: 2 },
        { step: 10, instrument: 'subBass', note: 41, velocity: 0.94, lengthSteps: 4 },
      ]),
      makeBrick('london-dnb', 'KEY-01', 'liquid-rhodes', 'Liquid Midnight Chords', 'chords', 2, 3, [
        { step: 0, instrument: 'rhodes', chord: [53, 56, 60, 63], velocity: 0.74, lengthSteps: 14 },
        { step: 16, instrument: 'rhodes', chord: [51, 55, 58, 63], velocity: 0.74, lengthSteps: 14 },
      ]),
      makeBrick('london-dnb', 'LED-01', 'liquid-lead', 'Liquid Pluck Lead', 'lead', 2, 4, [
        { step: 2, instrument: 'pluckedSynth', note: 72, velocity: 0.76, lengthSteps: 3 },
        { step: 6, instrument: 'pluckedSynth', note: 75, velocity: 0.8, lengthSteps: 3 },
        { step: 10, instrument: 'pluckedSynth', note: 77, velocity: 0.82, lengthSteps: 4 },
        { step: 18, instrument: 'pluckedSynth', note: 75, velocity: 0.78, lengthSteps: 3 },
        { step: 22, instrument: 'pluckedSynth', note: 72, velocity: 0.74, lengthSteps: 3 },
        { step: 26, instrument: 'pluckedSynth', note: 70, velocity: 0.78, lengthSteps: 4 },
      ]),
      makeBrick('london-dnb', 'LED-02', 'neuro-arp', 'Roller Synth Pulse', 'lead', 1, 4, [
        { step: 0, instrument: 'acidLead', note: 65, velocity: 0.72, lengthSteps: 1 },
        { step: 4, instrument: 'acidLead', note: 68, velocity: 0.76, lengthSteps: 1 },
        { step: 8, instrument: 'acidLead', note: 72, velocity: 0.8, lengthSteps: 1 },
        { step: 12, instrument: 'acidLead', note: 70, velocity: 0.76, lengthSteps: 1 },
      ]),
      makeBrick('london-dnb', 'SFX-01', 'dub-fx', 'Sound System Dub Siren', 'fx', 2, 4, [
        { step: 0, instrument: 'siren', note: 77, velocity: 0.58, lengthSteps: 6 },
        { step: 16, instrument: 'vocalChop', note: 65, velocity: 0.68, lengthSteps: 4 },
        { step: 24, instrument: 'riser', note: 60, velocity: 0.6, lengthSteps: 8 },
      ]),
    ],
    starterArrangement: [
      { loopId: 'london-dnb__twostep-break', trackIndex: 0, startBar: 0, lengthBars: 8 },
      { loopId: 'london-dnb__liquid-rhodes', trackIndex: 1, startBar: 0, lengthBars: 8 },
      { loopId: 'london-dnb__reese-monster', trackIndex: 2, startBar: 2, lengthBars: 6 },
      { loopId: 'london-dnb__jungle-fill', trackIndex: 3, startBar: 2, lengthBars: 6 },
      { loopId: 'london-dnb__liquid-lead', trackIndex: 4, startBar: 4, lengthBars: 4 },
      { loopId: 'london-dnb__dub-fx', trackIndex: 5, startBar: 4, lengthBars: 4 },
    ],
  },

  // ==================== 12. BROOKLYN / DETROIT — BOOM-BAP (PS2 CLASSIC) ====================
  {
    id: 'detroit-hiphop',
    city: 'Brooklyn',
    country: 'United States',
    region: 'Americas',
    clubName: 'Brooklyn Bridge Crate',
    residentDj: 'DJ Wax Cut',
    capacity: '850',
    genre: 'Hip-Hop & Boom-Bap',
    subgenre: 'MPC Swing & Scratch Cuts',
    era: 'PS2 CLASSIC',
    bpm: 94,
    musicalKey: 'B Minor',
    description:
      'Classic Brooklyn Bridge turntablism: swung 94 BPM MPC boom-bap, warm upright bass, dusty jazz Rhodes chords, and crisp horn stabs.',
    coords: { x: 25, y: 37 },
    latLon: { lat: 40.7, lon: -73.99 },
    theme: {
      accent: '#d97706',
      accentSoft: 'rgba(217, 119, 6, 0.16)',
      secondary: '#84cc16',
      stageBgTop: '#1f160a',
      stageBgBottom: '#0a0a0c',
      laserColor: '#fbbf24',
    },
    loops: [
      makeBrick('detroit-hiphop', 'DRM-01', 'boombap-mpc', 'Swung MPC Boom-Bap', 'drums', 1, 4, [
        { step: 0, instrument: 'kickBoom', velocity: 0.96 },
        { step: 0, instrument: 'hatClosed', velocity: 0.6 },
        { step: 2, instrument: 'hatClosed', velocity: 0.54 },
        { step: 4, instrument: 'snare', velocity: 0.95 },
        { step: 6, instrument: 'hatClosed', velocity: 0.56 },
        { step: 7, instrument: 'kickBoom', velocity: 0.74 },
        { step: 8, instrument: 'hatClosed', velocity: 0.56 },
        { step: 10, instrument: 'kickBoom', velocity: 0.94 },
        { step: 12, instrument: 'snare', velocity: 0.96 },
        { step: 14, instrument: 'hatOpen', velocity: 0.54 },
        { step: 15, instrument: 'kickBoom', velocity: 0.68 },
      ], 0.2),
      makeBrick('detroit-hiphop', 'DRM-02', 'crate-break', 'Golden Era Break Fill', 'drums', 1, 3, [
        { step: 0, instrument: 'kickBoom', velocity: 0.9 },
        { step: 3, instrument: 'rim', velocity: 0.68 },
        { step: 4, instrument: 'snare', velocity: 0.9 },
        { step: 8, instrument: 'kickBoom', velocity: 0.88 },
        { step: 10, instrument: 'snare', velocity: 0.72 },
        { step: 12, instrument: 'snare', velocity: 0.92 },
        { step: 14, instrument: 'hatOpen', velocity: 0.6 },
      ], 0.18),
      makeBrick('detroit-hiphop', 'BAS-01', 'jazz-bass', 'Warm Upright Walk', 'bass', 2, 3, [
        { step: 0, instrument: 'uprightBass', note: 47, velocity: 0.9, lengthSteps: 4 },
        { step: 6, instrument: 'uprightBass', note: 50, velocity: 0.84, lengthSteps: 3 },
        { step: 10, instrument: 'uprightBass', note: 52, velocity: 0.86, lengthSteps: 4 },
        { step: 16, instrument: 'uprightBass', note: 43, velocity: 0.9, lengthSteps: 4 },
        { step: 22, instrument: 'uprightBass', note: 45, velocity: 0.84, lengthSteps: 3 },
        { step: 26, instrument: 'uprightBass', note: 47, velocity: 0.88, lengthSteps: 5 },
      ], 0.16),
      makeBrick('detroit-hiphop', 'BAS-02', 'g-funk-sub', 'Deep Boogie Sub', 'bass', 1, 4, [
        { step: 0, instrument: 'subBass', note: 47, velocity: 0.92, lengthSteps: 6 },
        { step: 10, instrument: 'subBass', note: 45, velocity: 0.88, lengthSteps: 4 },
      ], 0.12),
      makeBrick('detroit-hiphop', 'KEY-01', 'soul-chords', 'Dusty Vinyl Rhodes', 'chords', 2, 3, [
        { step: 0, instrument: 'rhodes', chord: [59, 62, 66, 69], velocity: 0.78, lengthSteps: 8 },
        { step: 10, instrument: 'rhodes', chord: [57, 61, 64, 69], velocity: 0.72, lengthSteps: 6 },
        { step: 16, instrument: 'rhodes', chord: [55, 59, 62, 66], velocity: 0.78, lengthSteps: 8 },
        { step: 26, instrument: 'rhodes', chord: [54, 57, 61, 66], velocity: 0.74, lengthSteps: 6 },
      ], 0.15),
      makeBrick('detroit-hiphop', 'LED-01', 'brass-stab', 'Golden Era Horn Stabs', 'lead', 2, 4, [
        { step: 4, instrument: 'brassHit', chord: [62, 66, 69], velocity: 0.7, lengthSteps: 2 },
        { step: 14, instrument: 'brassHit', chord: [61, 64, 69], velocity: 0.68, lengthSteps: 2 },
        { step: 20, instrument: 'brassHit', chord: [59, 62, 66], velocity: 0.72, lengthSteps: 2 },
      ], 0.14),
      makeBrick('detroit-hiphop', 'LED-02', 'west-whistle', 'Talkbox Lead Lick', 'lead', 2, 4, [
        { step: 2, instrument: 'talkbox', note: 71, velocity: 0.68, lengthSteps: 4 },
        { step: 10, instrument: 'talkbox', note: 74, velocity: 0.7, lengthSteps: 4 },
        { step: 20, instrument: 'talkbox', note: 69, velocity: 0.68, lengthSteps: 6 },
      ], 0.1),
      makeBrick('detroit-hiphop', 'SFX-01', 'turntable-cut', 'Turntable Scratch Cut', 'fx', 1, 3, [
        { step: 0, instrument: 'vinylScratch', note: 59, velocity: 0.76, lengthSteps: 2 },
        { step: 7, instrument: 'vinylScratch', note: 62, velocity: 0.68, lengthSteps: 1 },
        { step: 14, instrument: 'vinylScratch', note: 64, velocity: 0.78, lengthSteps: 2 },
      ]),
    ],
    starterArrangement: [
      { loopId: 'detroit-hiphop__boombap-mpc', trackIndex: 0, startBar: 0, lengthBars: 8 },
      { loopId: 'detroit-hiphop__soul-chords', trackIndex: 1, startBar: 0, lengthBars: 8 },
      { loopId: 'detroit-hiphop__jazz-bass', trackIndex: 2, startBar: 2, lengthBars: 6 },
      { loopId: 'detroit-hiphop__brass-stab', trackIndex: 3, startBar: 4, lengthBars: 4 },
      { loopId: 'detroit-hiphop__turntable-cut', trackIndex: 4, startBar: 4, lengthBars: 4 },
    ],
  },

  // ==================== 13. TOKYO / SINGAPORE — ZOUK × SHIBUYA (PS2 CLASSIC) ====================
  {
    id: 'tokyo-trance',
    city: 'Tokyo',
    country: 'Japan',
    region: 'Asia',
    clubName: 'Zouk × Shibuya 99',
    residentDj: 'DJ Akira Pulse',
    capacity: '3,200',
    genre: 'Trance & Synthwave',
    subgenre: 'Neon Supersaw & Cyber Arp',
    era: 'PS2 CLASSIC',
    bpm: 138,
    musicalKey: 'E Minor',
    description:
      'High-altitude 138 BPM euphoria inspired by Zouk & Shibuya: rolling off-beat trance bass, sparkling supersaws, and blazing arcade arps.',
    coords: { x: 84, y: 42 },
    latLon: { lat: 35.66, lon: 139.7 },
    theme: {
      accent: '#f43f5e',
      accentSoft: 'rgba(244, 63, 94, 0.16)',
      secondary: '#06b6d4',
      stageBgTop: '#240914',
      stageBgBottom: '#08090f',
      laserColor: '#fb7185',
    },
    loops: [
      makeBrick('tokyo-trance', 'DRM-01', 'trance-kick', 'Shibuya 138 Drive', 'drums', 1, 4, [
        { step: 0, instrument: 'kick909', velocity: 0.96 },
        { step: 2, instrument: 'hatOpen', velocity: 0.66 },
        { step: 4, instrument: 'kick909', velocity: 0.94 },
        { step: 4, instrument: 'clap', velocity: 0.82 },
        { step: 6, instrument: 'hatOpen', velocity: 0.66 },
        { step: 8, instrument: 'kick909', velocity: 0.96 },
        { step: 10, instrument: 'hatOpen', velocity: 0.66 },
        { step: 12, instrument: 'kick909', velocity: 0.94 },
        { step: 12, instrument: 'clap', velocity: 0.84 },
        { step: 14, instrument: 'hatOpen', velocity: 0.7 },
      ]),
      makeBrick('tokyo-trance', 'DRM-02', 'trance-build', '16th Snare Uplifter', 'drums', 1, 5, [
        { step: 0, instrument: 'kick909', velocity: 0.9 },
        { step: 2, instrument: 'snare', velocity: 0.5 },
        { step: 4, instrument: 'snare', velocity: 0.58 },
        { step: 6, instrument: 'snare', velocity: 0.64 },
        { step: 8, instrument: 'snare', velocity: 0.72 },
        { step: 10, instrument: 'snare', velocity: 0.78 },
        { step: 12, instrument: 'snare', velocity: 0.85 },
        { step: 14, instrument: 'snare', velocity: 0.92 },
        { step: 15, instrument: 'snare', velocity: 0.96 },
      ]),
      makeBrick('tokyo-trance', 'BAS-01', 'rolling-bass', 'Rolling Off-Beat Bass', 'bass', 2, 5, [
        { step: 1, instrument: 'acidBass', note: 40, velocity: 0.82, lengthSteps: 1 },
        { step: 2, instrument: 'acidBass', note: 40, velocity: 0.9, lengthSteps: 1 },
        { step: 3, instrument: 'acidBass', note: 40, velocity: 0.82, lengthSteps: 1 },
        { step: 5, instrument: 'acidBass', note: 40, velocity: 0.82, lengthSteps: 1 },
        { step: 6, instrument: 'acidBass', note: 40, velocity: 0.9, lengthSteps: 1 },
        { step: 7, instrument: 'acidBass', note: 40, velocity: 0.82, lengthSteps: 1 },
        { step: 9, instrument: 'acidBass', note: 43, velocity: 0.84, lengthSteps: 1 },
        { step: 10, instrument: 'acidBass', note: 43, velocity: 0.92, lengthSteps: 1 },
        { step: 11, instrument: 'acidBass', note: 43, velocity: 0.84, lengthSteps: 1 },
        { step: 13, instrument: 'acidBass', note: 45, velocity: 0.84, lengthSteps: 1 },
        { step: 14, instrument: 'acidBass', note: 45, velocity: 0.92, lengthSteps: 1 },
        { step: 15, instrument: 'acidBass', note: 45, velocity: 0.84, lengthSteps: 1 },
        { step: 17, instrument: 'acidBass', note: 36, velocity: 0.84, lengthSteps: 1 },
        { step: 18, instrument: 'acidBass', note: 36, velocity: 0.92, lengthSteps: 1 },
        { step: 19, instrument: 'acidBass', note: 36, velocity: 0.84, lengthSteps: 1 },
        { step: 21, instrument: 'acidBass', note: 36, velocity: 0.84, lengthSteps: 1 },
        { step: 22, instrument: 'acidBass', note: 36, velocity: 0.92, lengthSteps: 1 },
        { step: 23, instrument: 'acidBass', note: 36, velocity: 0.84, lengthSteps: 1 },
        { step: 25, instrument: 'acidBass', note: 38, velocity: 0.84, lengthSteps: 1 },
        { step: 26, instrument: 'acidBass', note: 38, velocity: 0.92, lengthSteps: 1 },
        { step: 27, instrument: 'acidBass', note: 38, velocity: 0.84, lengthSteps: 1 },
        { step: 29, instrument: 'acidBass', note: 38, velocity: 0.84, lengthSteps: 1 },
        { step: 30, instrument: 'acidBass', note: 38, velocity: 0.92, lengthSteps: 1 },
        { step: 31, instrument: 'acidBass', note: 38, velocity: 0.84, lengthSteps: 1 },
      ]),
      makeBrick('tokyo-trance', 'BAS-02', 'synthwave-pulse', 'Retro Synthwave Bass', 'bass', 1, 4, [
        { step: 0, instrument: 'funkBass', note: 40, velocity: 0.86, lengthSteps: 1 },
        { step: 2, instrument: 'funkBass', note: 40, velocity: 0.82, lengthSteps: 1 },
        { step: 4, instrument: 'funkBass', note: 40, velocity: 0.86, lengthSteps: 1 },
        { step: 6, instrument: 'funkBass', note: 40, velocity: 0.82, lengthSteps: 1 },
        { step: 8, instrument: 'funkBass', note: 43, velocity: 0.86, lengthSteps: 1 },
        { step: 10, instrument: 'funkBass', note: 43, velocity: 0.82, lengthSteps: 1 },
        { step: 12, instrument: 'funkBass', note: 45, velocity: 0.88, lengthSteps: 1 },
        { step: 14, instrument: 'funkBass', note: 45, velocity: 0.84, lengthSteps: 1 },
      ]),
      makeBrick('tokyo-trance', 'KEY-01', 'supersaw-anthem', 'Neon Supersaw Anthem', 'chords', 2, 5, [
        { step: 0, instrument: 'supersaw', chord: [52, 59, 64, 67], velocity: 0.8, lengthSteps: 6 },
        { step: 8, instrument: 'supersaw', chord: [55, 62, 67, 71], velocity: 0.8, lengthSteps: 6 },
        { step: 16, instrument: 'supersaw', chord: [48, 55, 60, 64], velocity: 0.8, lengthSteps: 6 },
        { step: 24, instrument: 'supersaw', chord: [50, 57, 62, 66], velocity: 0.82, lengthSteps: 6 },
      ]),
      makeBrick('tokyo-trance', 'LED-01', 'cyber-arp', 'Cyberpunk 16th Arp', 'lead', 1, 4, [
        { step: 0, instrument: 'pluckedSynth', note: 64, velocity: 0.78, lengthSteps: 1 },
        { step: 2, instrument: 'pluckedSynth', note: 67, velocity: 0.74, lengthSteps: 1 },
        { step: 4, instrument: 'pluckedSynth', note: 71, velocity: 0.8, lengthSteps: 1 },
        { step: 6, instrument: 'pluckedSynth', note: 76, velocity: 0.86, lengthSteps: 1 },
        { step: 8, instrument: 'pluckedSynth', note: 74, velocity: 0.78, lengthSteps: 1 },
        { step: 10, instrument: 'pluckedSynth', note: 71, velocity: 0.76, lengthSteps: 1 },
        { step: 12, instrument: 'pluckedSynth', note: 67, velocity: 0.74, lengthSteps: 1 },
        { step: 14, instrument: 'pluckedSynth', note: 71, velocity: 0.82, lengthSteps: 1 },
      ]),
      makeBrick('tokyo-trance', 'LED-02', 'zouk-hoover', 'Classic Zouk Hoover', 'lead', 1, 5, [
        { step: 0, instrument: 'hoover', note: 64, velocity: 0.74, lengthSteps: 4 },
        { step: 8, instrument: 'hoover', note: 67, velocity: 0.76, lengthSteps: 4 },
        { step: 12, instrument: 'hoover', note: 71, velocity: 0.78, lengthSteps: 3 },
      ]),
      makeBrick('tokyo-trance', 'SFX-01', 'skyline-sweep', 'Skyline Lift Riser', 'fx', 2, 4, [
        { step: 0, instrument: 'dropImpact', note: 40, velocity: 0.78, lengthSteps: 4 },
        { step: 16, instrument: 'riser', note: 64, velocity: 0.7, lengthSteps: 16 },
      ]),
    ],
    starterArrangement: [
      { loopId: 'tokyo-trance__trance-kick', trackIndex: 0, startBar: 0, lengthBars: 8 },
      { loopId: 'tokyo-trance__rolling-bass', trackIndex: 1, startBar: 0, lengthBars: 8 },
      { loopId: 'tokyo-trance__supersaw-anthem', trackIndex: 2, startBar: 2, lengthBars: 6 },
      { loopId: 'tokyo-trance__cyber-arp', trackIndex: 3, startBar: 4, lengthBars: 4 },
      { loopId: 'tokyo-trance__skyline-sweep', trackIndex: 4, startBar: 6, lengthBars: 2 },
    ],
  },

  // ==================== 14. PARIS — QUEEN CLUB (PS2 CLASSIC) ====================
  {
    id: 'paris-frenchtouch',
    city: 'Paris',
    country: 'France',
    region: 'Europe',
    clubName: 'Queen Club',
    residentDj: 'DJ Élysée Filter',
    capacity: '1,400',
    genre: 'French Touch',
    subgenre: 'Filter Disco & Talkbox Funk',
    era: 'PS2 CLASSIC',
    bpm: 123,
    musicalKey: 'F# Minor',
    description:
      'Champs-Élysées French Touch straight out of Queen Club: pumping filtered disco stabs, slap bass bounce, and vocoder-style talkbox leads.',
    coords: { x: 48, y: 34 },
    latLon: { lat: 48.87, lon: 2.3 },
    theme: {
      accent: '#ec4899',
      accentSoft: 'rgba(236, 72, 153, 0.16)',
      secondary: '#f59e0b',
      stageBgTop: '#240b19',
      stageBgBottom: '#0a090d',
      laserColor: '#f472b6',
    },
    loops: [
      makeBrick('paris-frenchtouch', 'DRM-01', 'french-909', 'Queen 909 Pump', 'drums', 1, 4, [
        { step: 0, instrument: 'kick909', velocity: 0.96 },
        { step: 2, instrument: 'hatOpen', velocity: 0.62 },
        { step: 4, instrument: 'kick909', velocity: 0.95 },
        { step: 4, instrument: 'snare', velocity: 0.8 },
        { step: 6, instrument: 'hatOpen', velocity: 0.62 },
        { step: 8, instrument: 'kick909', velocity: 0.96 },
        { step: 10, instrument: 'hatOpen', velocity: 0.62 },
        { step: 12, instrument: 'kick909', velocity: 0.95 },
        { step: 12, instrument: 'snare', velocity: 0.82 },
        { step: 14, instrument: 'hatOpen', velocity: 0.64 },
      ], 0.08),
      makeBrick('paris-frenchtouch', 'DRM-02', 'disco-clap', 'Champs Disco Perc', 'drums', 1, 3, [
        { step: 4, instrument: 'clap', velocity: 0.78 },
        { step: 7, instrument: 'rim', velocity: 0.56 },
        { step: 10, instrument: 'hatClosed', velocity: 0.6 },
        { step: 12, instrument: 'clap', velocity: 0.82 },
        { step: 14, instrument: 'shaker', velocity: 0.62 },
        { step: 15, instrument: 'shaker', velocity: 0.7 },
      ], 0.1),
      makeBrick('paris-frenchtouch', 'BAS-01', 'french-slap', 'Filter Disco Slap Bass', 'bass', 2, 5, [
        { step: 0, instrument: 'slapBass', note: 42, velocity: 0.92, lengthSteps: 2 },
        { step: 3, instrument: 'slapBass', note: 42, velocity: 0.84, lengthSteps: 2 },
        { step: 6, instrument: 'slapBass', note: 45, velocity: 0.9, lengthSteps: 2 },
        { step: 10, instrument: 'slapBass', note: 47, velocity: 0.88, lengthSteps: 2 },
        { step: 14, instrument: 'slapBass', note: 49, velocity: 0.88, lengthSteps: 2 },
        { step: 16, instrument: 'slapBass', note: 38, velocity: 0.92, lengthSteps: 2 },
        { step: 19, instrument: 'slapBass', note: 40, velocity: 0.86, lengthSteps: 2 },
        { step: 22, instrument: 'slapBass', note: 42, velocity: 0.92, lengthSteps: 3 },
        { step: 28, instrument: 'slapBass', note: 45, velocity: 0.88, lengthSteps: 3 },
      ]),
      makeBrick('paris-frenchtouch', 'BAS-02', 'pump-funk', 'Velvet Sub Groove', 'bass', 1, 3, [
        { step: 2, instrument: 'funkBass', note: 42, velocity: 0.86, lengthSteps: 2 },
        { step: 6, instrument: 'funkBass', note: 42, velocity: 0.84, lengthSteps: 2 },
        { step: 10, instrument: 'funkBass', note: 45, velocity: 0.88, lengthSteps: 2 },
        { step: 14, instrument: 'funkBass', note: 47, velocity: 0.86, lengthSteps: 2 },
      ]),
      makeBrick('paris-frenchtouch', 'KEY-01', 'disco-slice', 'Filtered Disco Strings', 'chords', 2, 4, [
        { step: 0, instrument: 'pianoHouse', chord: [54, 57, 61, 64], velocity: 0.8, lengthSteps: 2 },
        { step: 6, instrument: 'pianoHouse', chord: [54, 57, 61, 64], velocity: 0.78, lengthSteps: 2 },
        { step: 12, instrument: 'pianoHouse', chord: [57, 61, 64, 66], velocity: 0.82, lengthSteps: 2 },
        { step: 16, instrument: 'pianoHouse', chord: [50, 54, 57, 61], velocity: 0.8, lengthSteps: 2 },
        { step: 22, instrument: 'pianoHouse', chord: [52, 56, 59, 64], velocity: 0.82, lengthSteps: 3 },
      ]),
      makeBrick('paris-frenchtouch', 'LED-01', 'talkbox-funk', 'Robot Talkbox Hook', 'lead', 2, 5, [
        { step: 0, instrument: 'talkbox', note: 66, velocity: 0.78, lengthSteps: 3 },
        { step: 6, instrument: 'talkbox', note: 69, velocity: 0.76, lengthSteps: 3 },
        { step: 12, instrument: 'talkbox', note: 73, velocity: 0.82, lengthSteps: 3 },
        { step: 18, instrument: 'talkbox', note: 71, velocity: 0.78, lengthSteps: 3 },
        { step: 24, instrument: 'talkbox', note: 69, velocity: 0.8, lengthSteps: 4 },
      ]),
      makeBrick('paris-frenchtouch', 'LED-02', 'guitar-chop', 'Chic Rhythm Guitar', 'lead', 1, 4, [
        { step: 2, instrument: 'guitarPluck', note: 66, velocity: 0.78, lengthSteps: 1 },
        { step: 5, instrument: 'guitarPluck', note: 69, velocity: 0.74, lengthSteps: 1 },
        { step: 8, instrument: 'guitarPluck', note: 66, velocity: 0.8, lengthSteps: 1 },
        { step: 10, instrument: 'guitarPluck', note: 71, velocity: 0.82, lengthSteps: 1 },
        { step: 14, instrument: 'guitarPluck', note: 69, velocity: 0.78, lengthSteps: 1 },
      ]),
      makeBrick('paris-frenchtouch', 'SFX-01', 'filter-lift', 'Parisian Vocal Sweep', 'fx', 2, 4, [
        { step: 0, instrument: 'vocalChop', note: 66, velocity: 0.7, lengthSteps: 3 },
        { step: 16, instrument: 'riser', note: 61, velocity: 0.65, lengthSteps: 12 },
        { step: 28, instrument: 'dropImpact', note: 42, velocity: 0.78, lengthSteps: 4 },
      ]),
    ],
    starterArrangement: [
      { loopId: 'paris-frenchtouch__french-909', trackIndex: 0, startBar: 0, lengthBars: 8 },
      { loopId: 'paris-frenchtouch__disco-slice', trackIndex: 1, startBar: 0, lengthBars: 8 },
      { loopId: 'paris-frenchtouch__french-slap', trackIndex: 2, startBar: 2, lengthBars: 6 },
      { loopId: 'paris-frenchtouch__guitar-chop', trackIndex: 3, startBar: 2, lengthBars: 6 },
      { loopId: 'paris-frenchtouch__talkbox-funk', trackIndex: 4, startBar: 4, lengthBars: 4 },
      { loopId: 'paris-frenchtouch__filter-lift', trackIndex: 5, startBar: 6, lengthBars: 2 },
    ],
  },
];

export const CLUB_BY_ID: Record<string, ClubDefinition> = Object.fromEntries(
  CLUBS.map((c) => [c.id, c]),
);

export const ALL_LOOPS: LoopDefinition[] = CLUBS.flatMap((c) => c.loops);

export const LOOP_BY_ID: Record<string, LoopDefinition> = Object.fromEntries(
  ALL_LOOPS.map((l) => [l.id, l]),
);

export function resolveLoop(
  loopId: string,
  userLoops?: LoopDefinition[],
): LoopDefinition | undefined {
  if (LOOP_BY_ID[loopId]) return LOOP_BY_ID[loopId];
  return userLoops?.find((l) => l.id === loopId);
}

/**
 * Expands a club's starter arrangement into a full 16-bar evolving song
 * (Intro 1-4 -> Build 5-8 -> Full Drop 9-12 -> Peak & Switch-up 13-16)
 * so hitting PLAY immediately delivers a complete moving multitrack song.
 */
export function buildStarterArrangement16(
  club: ClubDefinition,
): Omit<import('../types').TimelineClip, 'id'>[] {
  const byCat = {
    drums: club.loops.filter((l) => l.category === 'drums'),
    bass: club.loops.filter((l) => l.category === 'bass'),
    chords: club.loops.filter((l) => l.category === 'chords'),
    lead: club.loops.filter((l) => l.category === 'lead'),
    fx: club.loops.filter((l) => l.category === 'fx'),
  };

  const d1 = byCat.drums[0];
  const d2 = byCat.drums[1] || d1;
  const b1 = byCat.bass[0];
  const b2 = byCat.bass[1] || b1;
  const c1 = byCat.chords[0];
  const c2 = byCat.chords[1] || c1;
  const l1 = byCat.lead[0];
  const l2 = byCat.lead[1] || l1;
  const fx1 = byCat.fx[0];

  const out: Omit<import('../types').TimelineClip, 'id'>[] = [];
  const push = (
    loop: LoopDefinition | undefined,
    trackIndex: number,
    startBar: number,
    lengthBars: number,
  ) => {
    if (!loop) return;
    out.push({ loopId: loop.id, trackIndex, startBar, lengthBars });
  };

  // Track 0: Main Drums (Intro 0-4, Full 4-10, Breakdown drop-out 10-12, Final Peak 12-16)
  push(d1, 0, 0, 10);
  push(d1, 0, 12, 4);

  // Track 1: Percussion / Top Groove (enters bar 2, peaks bar 8-16)
  push(d2, 1, 2, 6);
  push(d2, 1, 8, 8);

  // Track 2: Main Keys / Chords (anchor across whole 16 bars)
  push(c1, 2, 0, 8);
  push(c1, 2, 8, 8);

  // Track 3: Secondary Pad / Sub-Bass layer (builds into breakdown & peak)
  push(b2, 3, 2, 6);
  push(c2, 3, 10, 6);

  // Track 4: Signature Bass / Log Drum (hits hard on Build & Drops!)
  push(b1, 4, 4, 6);
  push(b1, 4, 12, 4);

  // Track 5: Lead / Whistle / Melody (enters bar 6, peaks bar 12-16)
  push(l1, 5, 6, 4);
  push(l1, 5, 12, 4);

  // Track 6: Vocals / Risers / Club FX (transitions at bars 4, 10, 14)
  push(fx1, 6, 2, 2);
  push(fx1, 6, 10, 2);
  push(fx1, 6, 14, 2);

  // Track 7: Secondary Lead / Stabs for final peak
  if (l2 && l2.id !== l1?.id) {
    push(l2, 7, 8, 2);
    push(l2, 7, 12, 4);
  } else if (c2 && c2.id !== c1?.id) {
    push(c2, 7, 4, 4);
  }

  return out;
}

export const CATEGORY_META: Record<
  LoopCategory,
  { label: string; color: string; bg: string; short: string; dark: string }
> = {
  drums: {
    label: 'Drums & Perc',
    color: '#ea580c',
    dark: '#9a3412',
    bg: 'rgba(234, 88, 12, 0.18)',
    short: 'DRUMS',
  },
  bass: {
    label: 'Bass & Log',
    color: '#d97706',
    dark: '#92400e',
    bg: 'rgba(217, 119, 6, 0.18)',
    short: 'BASS',
  },
  chords: {
    label: 'Keys & Synth',
    color: '#0891b2',
    dark: '#155e75',
    bg: 'rgba(8, 145, 178, 0.18)',
    short: 'KEYS',
  },
  lead: {
    label: 'Leads & Arps',
    color: '#059669',
    dark: '#065f46',
    bg: 'rgba(5, 150, 105, 0.18)',
    short: 'LEADS',
  },
  fx: {
    label: 'Vocals & FX',
    color: '#e11d48',
    dark: '#9f1239',
    bg: 'rgba(225, 29, 72, 0.18)',
    short: 'VOX/FX',
  },
  user: {
    label: 'User [G/H]',
    color: '#65a30d',
    dark: '#3f6212',
    bg: 'rgba(101, 163, 13, 0.18)',
    short: 'USER [G/H]',
  },
};
