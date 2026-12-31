import React, { useEffect, useRef, useState } from 'react';
import { Piano, Play, PlusSquare, Save, Square, Trash2 } from 'lucide-react';
import { audioEngine } from '../audio/engine';
import type { LoopDefinition, StepEvent, SynthInstrument } from '../types';

interface HyperGeneratorProps {
  clubId: string;
  bpm: number;
  userLoops: LoopDefinition[];
  onSaveUserLoop: (loop: LoopDefinition, dropOnTrackIndex?: number) => void;
}

const PATCHES: { id: SynthInstrument; label: string }[] = [
  { id: 'rhodes', label: 'Rhodes Keys' },
  { id: 'pianoHouse', label: 'House Piano' },
  { id: 'supersaw', label: 'Supersaw Lead' },
  { id: 'acidLead', label: '303 Acid Lead' },
  { id: 'logdrum', label: 'Log Drum Bass' },
  { id: 'organBass', label: 'M1 Organ Bass' },
  { id: 'cowbell', label: 'Phonk Cowbell' },
  { id: 'pluckedSynth', label: 'Club Pluck' },
];

// 16 F-minor/C-minor friendly pitches spanning 2 octaves (top = high)
const PITCH_ROWS = [
  { midi: 77, label: 'F5' },
  { midi: 75, label: 'D#5' },
  { midi: 74, label: 'D5' },
  { midi: 72, label: 'C5' },
  { midi: 70, label: 'A#4' },
  { midi: 68, label: 'G#4' },
  { midi: 67, label: 'G4' },
  { midi: 65, label: 'F4' },
  { midi: 63, label: 'D#4' },
  { midi: 62, label: 'D4' },
  { midi: 60, label: 'C4' },
  { midi: 58, label: 'A#3' },
  { midi: 56, label: 'G#3' },
  { midi: 55, label: 'G3' },
  { midi: 53, label: 'F3' },
  { midi: 48, label: 'C3' },
];

interface RollNote {
  id: string;
  step: number;
  midi: number;
  lengthSteps: number;
}

function makePresetRiff(id: 'amapiano' | 'trance' | 'phonk'): { notes: RollNote[]; patch: SynthInstrument; name: string } {
  if (id === 'trance') {
    return {
      name: 'Skyline Arp',
      patch: 'supersaw',
      notes: [
        { id: 't1', step: 0, midi: 65, lengthSteps: 2 },
        { id: 't2', step: 2, midi: 68, lengthSteps: 2 },
        { id: 't3', step: 4, midi: 72, lengthSteps: 2 },
        { id: 't4', step: 6, midi: 77, lengthSteps: 2 },
        { id: 't5', step: 8, midi: 75, lengthSteps: 2 },
        { id: 't6', step: 10, midi: 72, lengthSteps: 2 },
        { id: 't7', step: 12, midi: 68, lengthSteps: 2 },
        { id: 't8', step: 14, midi: 72, lengthSteps: 2 },
      ],
    };
  }
  if (id === 'phonk') {
    return {
      name: 'Drift Cowbell',
      patch: 'cowbell',
      notes: [
        { id: 'p1', step: 0, midi: 60, lengthSteps: 2 },
        { id: 'p2', step: 3, midi: 63, lengthSteps: 2 },
        { id: 'p3', step: 6, midi: 67, lengthSteps: 2 },
        { id: 'p4', step: 8, midi: 63, lengthSteps: 2 },
        { id: 'p5', step: 11, midi: 60, lengthSteps: 2 },
        { id: 'p6', step: 14, midi: 58, lengthSteps: 2 },
      ],
    };
  }
  return {
    name: 'Maboneng Keys',
    patch: 'rhodes',
    notes: [
      { id: 'a1', step: 0, midi: 60, lengthSteps: 4 },
      { id: 'a2', step: 0, midi: 63, lengthSteps: 4 },
      { id: 'a3', step: 0, midi: 67, lengthSteps: 4 },
      { id: 'a4', step: 6, midi: 65, lengthSteps: 2 },
      { id: 'a5', step: 8, midi: 58, lengthSteps: 4 },
      { id: 'a6', step: 8, midi: 62, lengthSteps: 4 },
      { id: 'a7', step: 12, midi: 63, lengthSteps: 4 },
    ],
  };
}

export const HyperGenerator: React.FC<HyperGeneratorProps> = ({
  clubId,
  bpm,
  userLoops,
  onSaveUserLoop,
}) => {
  const initial = makePresetRiff('amapiano');
  const [name, setName] = useState(initial.name);
  const [patch, setPatch] = useState<SynthInstrument>(initial.patch);
  const [notes, setNotes] = useState<RollNote[]>(initial.notes);
  const [noteLen, setNoteLen] = useState<number>(2);
  const [auditioning, setAuditioning] = useState(false);
  const [playStep, setPlayStep] = useState(-1);

  const timerRef = useRef<number | null>(null);
  const stateRef = useRef({ notes, patch, bpm });
  stateRef.current = { notes, patch, bpm };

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
      const { notes: curNotes, patch: curPatch, bpm: curBpm } = stateRef.current;
      setPlayStep(step);
      for (const n of curNotes) {
        if (n.step === step) {
          audioEngine.triggerSingleEvent({
            step,
            instrument: curPatch,
            note: curPatch === 'logdrum' || curPatch === 'organBass' ? n.midi - 12 : n.midi,
            velocity: 0.82,
            lengthSteps: n.lengthSteps,
          });
        }
      }
      const stepMs = (60 / curBpm / 4) * 1000;
      step = (step + 1) % 16;
      timerRef.current = window.setTimeout(tick, stepMs);
    };
    tick();
  };

  const handleCellClick = (step: number, midi: number) => {
    const existing = notes.find(
      (n) => n.midi === midi && step >= n.step && step < n.step + n.lengthSteps,
    );
    if (existing) {
      setNotes((prev) => prev.filter((n) => n.id !== existing.id));
      return;
    }
    const fresh: RollNote = {
      id: `hn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      step,
      midi,
      lengthSteps: Math.min(noteLen, 16 - step),
    };
    setNotes((prev) => [...prev, fresh]);
    audioEngine.triggerSingleEvent({
      step,
      instrument: patch,
      note: patch === 'logdrum' || patch === 'organBass' ? midi - 12 : midi,
      velocity: 0.84,
      lengthSteps: fresh.lengthSteps,
    });
  };

  const handleSave = (dropOnTrack?: number) => {
    if (notes.length === 0) return;
    const events: StepEvent[] = notes.map((n) => ({
      step: n.step,
      instrument: patch,
      note: patch === 'logdrum' || patch === 'organBass' ? n.midi - 12 : n.midi,
      velocity: 0.82,
      lengthSteps: n.lengthSteps,
    }));
    const previewBars = new Array<number>(16).fill(0.12);
    for (const ev of events) {
      previewBars[ev.step] = Math.min(1, Math.max(previewBars[ev.step], 0.85));
    }
    const existingCount = userLoops.filter((l) => l.userSource === 'H').length;
    const loop: LoopDefinition = {
      id: `user-h-${Date.now().toString(36)}`,
      code: `H-${String(existingCount + 1).padStart(2, '0')}`,
      clubId,
      name: (name.trim() || `Hyper Riff ${existingCount + 1}`).slice(0, 32),
      category: 'user',
      bars: 1,
      energy: 4,
      userSource: 'H',
      events,
      previewBars,
    };
    onSaveUserLoop(loop, dropOnTrack);
  };

  return (
    <section className="mode-panel" aria-label="Hyper Generator Synth Piano Roll">
      <div className="mode-header">
        <div className="mode-title-group">
          <span className="mode-badge h">H</span>
          <div>
            <h1>Hyper Generator</h1>
            <p>16-step synth &amp; chord piano roll. Compose custom hooks and drop onto Arranger Track H1.</p>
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
            placeholder="Synth riff name"
          />
          <button type="button" className={`btn btn-sm ${auditioning ? 'btn-primary' : ''}`} onClick={toggleAudition}>
            {auditioning ? <Square size={12} /> : <Play size={12} />}
            {auditioning ? 'Stop Riff' : 'Play Riff'}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => handleSave()}>
            <Save size={12} /> Save to [H] Crate
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSave(14)}>
            <PlusSquare size={12} /> Save &amp; Drop on H1
          </button>
        </div>
      </div>

      <div className="mode-subbar">
        <select
          className="hw-select"
          value={patch}
          onChange={(e) => setPatch(e.target.value as SynthInstrument)}
          aria-label="Synth patch"
        >
          {PATCHES.map((p) => (
            <option key={p.id} value={p.id}>
              PATCH: {p.label}
            </option>
          ))}
        </select>

        <div className="seg-group" aria-label="Note length">
          {[1, 2, 4].map((len) => (
            <button
              key={len}
              type="button"
              className={`seg-btn ${noteLen === len ? 'active' : ''}`}
              onClick={() => setNoteLen(len)}
            >
              {len}S
            </button>
          ))}
        </div>

        <div className="seg-group">
          {([
            ['amapiano', 'Piano Chords'],
            ['trance', 'Trance Arp'],
            ['phonk', 'Phonk Cowbell'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="seg-btn"
              onClick={() => {
                const p = makePresetRiff(id);
                setNotes(p.notes);
                setPatch(p.patch);
                setName(p.name);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <button type="button" className="hw-tool-btn" onClick={() => setNotes([])}>
          <Trash2 size={12} /> Clear Notes
        </button>
      </div>

      <div className="piano-roll-wrap">
        <div className="piano-roll">
          <div className="pr-header">
            <span className="pr-key-col">
              <Piano size={11} /> KEY
            </span>
            {Array.from({ length: 16 }, (_, s) => (
              <span
                key={s}
                className={`gm-step-num ${s % 4 === 0 ? 'beat' : ''} ${playStep === s ? 'active' : ''}`}
              >
                {s + 1}
              </span>
            ))}
          </div>

          {PITCH_ROWS.map((row) => {
            const isSharp = row.label.includes('#');
            return (
              <div key={row.midi} className="pr-row">
                <button
                  type="button"
                  className={`pr-key ${isSharp ? 'sharp' : ''}`}
                  onClick={() =>
                    audioEngine.triggerSingleEvent({
                      step: 0,
                      instrument: patch,
                      note: patch === 'logdrum' || patch === 'organBass' ? row.midi - 12 : row.midi,
                      velocity: 0.85,
                      lengthSteps: 2,
                    })
                  }
                >
                  {row.label}
                </button>

                <div className="pr-cells">
                  {Array.from({ length: 16 }, (_, s) => (
                    <button
                      key={s}
                      type="button"
                      className={`pr-cell ${s % 4 === 0 ? 'beat-start' : ''} ${playStep === s ? 'playhead' : ''}`}
                      onClick={() => handleCellClick(s, row.midi)}
                      aria-label={`${row.label} step ${s + 1}`}
                    />
                  ))}

                  {notes
                    .filter((n) => n.midi === row.midi)
                    .map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        className="pr-note-block"
                        style={{
                          left: `calc(${(n.step / 16) * 100}% + 1px)`,
                          width: `calc(${(n.lengthSteps / 16) * 100}% - 2px)`,
                        }}
                        onClick={() => handleCellClick(n.step, row.midi)}
                        title={`${row.label} · click to delete`}
                      />
                    ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {userLoops.filter((l) => l.userSource === 'H').length > 0 && (
        <div className="saved-user-row">
          <span className="toolbar-label">SAVED [H] BLOCKS:</span>
          {userLoops
            .filter((l) => l.userSource === 'H')
            .map((l) => (
              <span key={l.id} className="saved-user-chip h">
                <strong>{l.code}</strong> {l.name}
              </span>
            ))}
        </div>
      )}
    </section>
  );
};
