import React, { useEffect, useRef, useState } from 'react';
import { Grid3x3, Play, PlusSquare, Save, Square, Trash2 } from 'lucide-react';
import { audioEngine } from '../audio/engine';
import type { LoopDefinition, StepEvent, SynthInstrument } from '../types';

interface GrooveGeneratorProps {
  clubId: string;
  bpm: number;
  userLoops: LoopDefinition[];
  onSaveUserLoop: (loop: LoopDefinition, dropOnTrackIndex?: number) => void;
}

interface DrumRowSpec {
  id: string;
  label: string;
  instrument: SynthInstrument;
  defaultNote?: number;
  color: string;
}

const DRUM_ROWS: DrumRowSpec[] = [
  { id: 'kick909', label: '909 KICK', instrument: 'kick909', color: '#ea580c' },
  { id: 'kickGqom', label: 'GQOM/808', instrument: 'kickGqom', color: '#f97316' },
  { id: 'logdrum', label: 'LOG DRUM', instrument: 'logdrum', defaultNote: 41, color: '#f59e0b' },
  { id: 'snare', label: 'SNARE', instrument: 'snare', color: '#06b6d4' },
  { id: 'clap', label: 'CLAP/RIM', instrument: 'clap', color: '#0ea5e9' },
  { id: 'hatClosed', label: 'HI-HAT C', instrument: 'hatClosed', color: '#10b981' },
  { id: 'shaker', label: 'SHAKER', instrument: 'shaker', color: '#22c55e' },
  { id: 'cowbell', label: 'COWBELL', instrument: 'cowbell', defaultNote: 61, color: '#e11d48' },
];

const LOG_NOTES = [36, 38, 41, 43, 44, 46, 48, 51];
const NOTE_NAMES: Record<number, string> = {
  36: 'C2',
  38: 'D2',
  41: 'F2',
  43: 'G2',
  44: 'G#2',
  46: 'A#2',
  48: 'C3',
  51: 'D#3',
};

function makeEmptyMatrix(): boolean[][] {
  return DRUM_ROWS.map(() => new Array<boolean>(16).fill(false));
}

function makePreset(id: 'amapiano' | 'gqom' | 'jersey' | 'dnb'): { matrix: boolean[][]; notes: number[]; swing: number; name: string } {
  const m = makeEmptyMatrix();
  const n = new Array<number>(16).fill(41);
  if (id === 'amapiano') {
    [0, 4, 8, 12].forEach((s) => (m[0][s] = true));
    [0, 3, 6, 10, 13, 14].forEach((s) => (m[2][s] = true));
    n[3] = 44; n[10] = 48; n[13] = 44;
    [4, 12].forEach((s) => (m[4][s] = true));
    [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15].forEach((s) => (m[6][s] = true));
    return { matrix: m, notes: n, swing: 0.14, name: 'Jozi Log Groove' };
  }
  if (id === 'gqom') {
    [0, 3, 6, 10, 14].forEach((s) => (m[1][s] = true));
    [8, 13, 15].forEach((s) => (m[3][s] = true));
    [4, 12].forEach((s) => (m[4][s] = true));
    [2, 6, 10, 14].forEach((s) => (m[7][s] = true));
    return { matrix: m, notes: n, swing: 0.08, name: 'KZN Gqom Hit' };
  }
  if (id === 'jersey') {
    [0, 4, 8, 11, 14].forEach((s) => (m[0][s] = true));
    [4, 12].forEach((s) => (m[4][s] = true));
    [2, 6, 10, 14].forEach((s) => (m[5][s] = true));
    return { matrix: m, notes: n, swing: 0.04, name: 'Jersey 5-Kick' };
  }
  // dnb
  [0, 10].forEach((s) => (m[0][s] = true));
  [4, 7, 9, 12, 15].forEach((s) => (m[3][s] = true));
  [0, 2, 4, 6, 8, 10, 12, 14].forEach((s) => (m[5][s] = true));
  return { matrix: m, notes: n, swing: 0, name: 'Amen Stepper' };
}

function buildEvents(matrix: boolean[][], logNotes: number[]): StepEvent[] {
  const events: StepEvent[] = [];
  DRUM_ROWS.forEach((row, rIdx) => {
    for (let s = 0; s < 16; s++) {
      if (!matrix[rIdx][s]) continue;
      events.push({
        step: s,
        instrument: row.instrument,
        note: row.id === 'logdrum' ? logNotes[s] : row.defaultNote,
        velocity: row.id === 'kick909' || row.id === 'kickGqom' || row.id === 'logdrum' ? 0.94 : 0.76,
        lengthSteps: row.id === 'logdrum' ? 2 : 1,
      });
    }
  });
  return events;
}

function makePreview(events: StepEvent[]): number[] {
  const buckets = new Array<number>(16).fill(0.14);
  for (const ev of events) {
    buckets[ev.step] = Math.max(buckets[ev.step], ev.velocity ?? 0.8);
  }
  return buckets.map((n) => Number(n.toFixed(2)));
}

export const GrooveGenerator: React.FC<GrooveGeneratorProps> = ({
  clubId,
  bpm,
  userLoops,
  onSaveUserLoop,
}) => {
  const initial = makePreset('amapiano');
  const [name, setName] = useState(initial.name);
  const [matrix, setMatrix] = useState<boolean[][]>(initial.matrix);
  const [logNotes, setLogNotes] = useState<number[]>(initial.notes);
  const [swing, setSwing] = useState<number>(initial.swing);
  const [auditioning, setAuditioning] = useState(false);
  const [playStep, setPlayStep] = useState(-1);

  const timerRef = useRef<number | null>(null);
  const stateRef = useRef({ matrix, logNotes, swing, bpm });
  stateRef.current = { matrix, logNotes, swing, bpm };

  const stopAudition = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setAuditioning(false);
    setPlayStep(-1);
  };

  useEffect(() => () => stopAudition(), []);

  const toggleAudition = () => {
    if (auditioning) {
      stopAudition();
      return;
    }
    setAuditioning(true);
    let step = 0;
    const tick = () => {
      const { matrix: m, logNotes: n, bpm: curBpm } = stateRef.current;
      setPlayStep(step);
      DRUM_ROWS.forEach((row, rIdx) => {
        if (m[rIdx][step]) {
          audioEngine.triggerSingleEvent({
            step,
            instrument: row.instrument,
            note: row.id === 'logdrum' ? n[step] : row.defaultNote,
            velocity: row.id === 'logdrum' || row.id === 'kick909' ? 0.92 : 0.72,
            lengthSteps: row.id === 'logdrum' ? 2 : 1,
          });
        }
      });
      const stepMs = (60 / curBpm / 4) * 1000;
      const swingMs = step % 2 === 0 ? stateRef.current.swing * stepMs * 0.45 : -stateRef.current.swing * stepMs * 0.45;
      step = (step + 1) % 16;
      timerRef.current = window.setTimeout(tick, Math.max(40, stepMs + swingMs));
    };
    tick();
  };

  const toggleCell = (rIdx: number, step: number) => {
    setMatrix((prev) => {
      const next = prev.map((row) => [...row]);
      next[rIdx][step] = !next[rIdx][step];
      if (next[rIdx][step]) {
        const row = DRUM_ROWS[rIdx];
        audioEngine.triggerSingleEvent({
          step,
          instrument: row.instrument,
          note: row.id === 'logdrum' ? logNotes[step] : row.defaultNote,
          velocity: 0.85,
          lengthSteps: row.id === 'logdrum' ? 2 : 1,
        });
      }
      return next;
    });
  };

  const cycleLogNote = (step: number) => {
    setLogNotes((prev) => {
      const next = [...prev];
      const curIdx = LOG_NOTES.indexOf(next[step]);
      const note = LOG_NOTES[(curIdx + 1) % LOG_NOTES.length];
      next[step] = note;
      audioEngine.triggerSingleEvent({ step, instrument: 'logdrum', note, velocity: 0.88, lengthSteps: 2 });
      return next;
    });
  };

  const handleSave = (dropOnTrack?: number) => {
    const events = buildEvents(matrix, logNotes);
    if (events.length === 0) return;
    const existingCount = userLoops.filter((l) => l.userSource === 'G').length;
    const loop: LoopDefinition = {
      id: `user-g-${Date.now().toString(36)}`,
      code: `G-${String(existingCount + 1).padStart(2, '0')}`,
      clubId,
      name: (name.trim() || `Groove ${existingCount + 1}`).slice(0, 32),
      category: 'user',
      bars: 1,
      swing,
      energy: 4,
      userSource: 'G',
      events,
      previewBars: makePreview(events),
    };
    onSaveUserLoop(loop, dropOnTrack);
  };

  return (
    <section className="mode-panel" aria-label="Groove Generator Drum Machine">
      <div className="mode-header">
        <div className="mode-title-group">
          <span className="mode-badge g">G</span>
          <div>
            <h1>Groove Generator</h1>
            <p>8-channel drum &amp; pitched Amapiano log-drum step machine. Stamp straight onto Arranger Track G1.</p>
          </div>
        </div>

        <div className="mode-controls">
          <input
            type="text"
            className="hw-input"
            style={{ width: 170 }}
            value={name}
            maxLength={32}
            onChange={(e) => setName(e.target.value)}
            placeholder="Groove block name"
          />
          <button type="button" className={`btn btn-sm ${auditioning ? 'btn-primary' : ''}`} onClick={toggleAudition}>
            {auditioning ? <Square size={12} /> : <Play size={12} />}
            {auditioning ? 'Stop Loop' : 'Play Pattern'}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => handleSave()}>
            <Save size={12} /> Save to [G] Crate
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSave(12)}>
            <PlusSquare size={12} /> Save &amp; Drop on G1
          </button>
        </div>
      </div>

      <div className="mode-subbar">
        <div className="seg-group">
          {([
            ['amapiano', 'Amapiano'],
            ['gqom', 'Durban Gqom'],
            ['jersey', 'Jersey 5-Kick'],
            ['dnb', 'DnB Break'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="seg-btn"
              onClick={() => {
                const p = makePreset(id);
                setMatrix(p.matrix);
                setLogNotes(p.notes);
                setSwing(p.swing);
                setName(p.name);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="inline-fx">
          <label htmlFor="groove-swing">SWING</label>
          <input
            id="groove-swing"
            type="range"
            min={0}
            max={0.28}
            step={0.02}
            value={swing}
            onChange={(e) => setSwing(Number(e.target.value))}
          />
          <span>{Math.round(swing * 100)}%</span>
        </div>

        <button
          type="button"
          className="hw-tool-btn"
          onClick={() => setMatrix(makeEmptyMatrix())}
        >
          <Trash2 size={12} /> Clear Matrix
        </button>
      </div>

      <div className="groove-matrix-wrap">
        <div className="groove-matrix">
          <div className="gm-header-row">
            <span className="gm-label">CHANNEL</span>
            {Array.from({ length: 16 }, (_, s) => (
              <span
                key={s}
                className={`gm-step-num ${s % 4 === 0 ? 'beat' : ''} ${playStep === s ? 'active' : ''}`}
              >
                {s + 1}
              </span>
            ))}
          </div>

          {DRUM_ROWS.map((row, rIdx) => (
            <div key={row.id} className="gm-row">
              <button
                type="button"
                className="gm-label-btn"
                onClick={() =>
                  audioEngine.triggerSingleEvent({
                    step: 0,
                    instrument: row.instrument,
                    note: row.defaultNote,
                    velocity: 0.9,
                    lengthSteps: row.id === 'logdrum' ? 2 : 1,
                  })
                }
              >
                <span className="cat-pip" style={{ background: row.color }} />
                {row.label}
              </button>

              {Array.from({ length: 16 }, (_, s) => {
                const on = matrix[rIdx][s];
                return (
                  <button
                    key={s}
                    type="button"
                    className={`gm-pad ${on ? 'on' : ''} ${s % 4 === 0 ? 'beat-start' : ''} ${playStep === s ? 'playhead' : ''}`}
                    style={on ? { background: row.color, borderColor: row.color } : undefined}
                    onClick={() => toggleCell(rIdx, s)}
                    aria-label={`${row.label} step ${s + 1}`}
                  />
                );
              })}
            </div>
          ))}

          {/* Log Drum Pitch Row */}
          <div className="gm-row pitch-row">
            <span className="gm-label">
              <Grid3x3 size={11} /> LOG PITCH
            </span>
            {logNotes.map((n, s) => (
              <button
                key={s}
                type="button"
                className={`gm-pitch-btn ${matrix[2][s] ? 'active' : ''}`}
                onClick={() => cycleLogNote(s)}
                title="Click to cycle Log Drum MIDI note"
              >
                {NOTE_NAMES[n] || n}
              </button>
            ))}
          </div>
        </div>
      </div>

      {userLoops.filter((l) => l.userSource === 'G').length > 0 && (
        <div className="saved-user-row">
          <span className="toolbar-label">SAVED [G] BLOCKS:</span>
          {userLoops
            .filter((l) => l.userSource === 'G')
            .map((l) => (
              <span key={l.id} className="saved-user-chip g">
                <strong>{l.code}</strong> {l.name}
              </span>
            ))}
        </div>
      )}
    </section>
  );
};
