# Club World — PS2 eJay-Style Global Music Workstation

**Club World** is a full-viewport, browser-based music creation workstation faithfully modeled after **eJay Clubworld (PS2)** — featuring a tactile pointer-driven **3D Sound-Block Drag & Drop Arranger**, **16 stereo & generator tracks** (`01–12`, `G1–G2`, `H1–H2`), an interactive **3D Rotating Clubworld Globe**, and **14 global clubs (112 synthesized loops)** blending classic PS2 venues with South African and 2026 underground genres.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/clarkelucianot2-eng/club-world)

## 14 Global Clubs & Genres (112 Synthesized Sound Bricks)

- **South Africa & Latest 2026 Scenes**
  - **Johannesburg** (*Konka / Maboneng*) — **Amapiano & Sgija** (`113 BPM`, F Minor)
  - **Cape Town** (*Modular / Clifton*) — **Afro Tech & 3-Step** (`120 BPM`, G Minor)
  - **Durban** (*Greyville Warehouse*) — **Durban Gqom** (`127 BPM`, C Minor)
  - **East London** (*Hackney Pirate Vault*) — **UK Garage & Speed Garage** (`134 BPM`, C Minor)
  - **Atlanta** (*Midnight Drift Pit*) — **Drift Phonk & Hard Trap** (`142 BPM`, C# Minor)
  - **Rio × Newark** (*Favela Club Arena*) — **Baile Funk & Jersey Club** (`138 BPM`, D Minor)
  - **Lagos** (*Victoria Island Deck*) — **Afrobeats & Alté** (`104 BPM`, A Minor)
  - **Miami** (*Ocean Drive Arena*) — **Future Bass & Hyperpop** (`152 BPM`, G Major)
- **Classic PS2 Clubworld Venues Reborn**
  - **Ibiza** (*Amnesia Terrace*) — **Classic House** (`125 BPM`, A Minor)
  - **Berlin** (*U60311 Vault*) — **Melodic & Acid Techno** (`132 BPM`, D Minor)
  - **London** (*The End Basement*) — **Drum & Bass / Jungle** (`174 BPM`, F Minor)
  - **Brooklyn** (*Brooklyn Bridge Crate*) — **Hip-Hop & Boom-Bap** (`94 BPM`, B Minor)
  - **Tokyo** (*Zouk × Shibuya 99*) — **Trance & Synthwave** (`138 BPM`, E Minor)
  - **Paris** (*Queen Club*) — **French Touch & Filter House** (`123 BPM`, F# Minor)

## Studio Modes

1. **Arranger (16 Tracks)**: Custom pointer-event drag & drop Sound-Block Vault (`DRUMS`, `BASS`, `KEYS`, `LEADS`, `VOX/FX`, `USER [G/H]`), snapping drop-zone ghost, left/right edge trim & loop-extension with visual cycle notches, smart overlap trimming, sub-bar snapping (`1B`, `1/2`, `1/4`), loop braces, Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), and live channel trigger LEDs.
2. **3D Club World Globe**: Drag-to-spin orthographic Earth globe with 14 club beacons and venue dossiers.
3. **Groove Generator `[G]`**: 8-channel × 16-step drum & pitched Amapiano log-drum sequencer — save custom blocks directly onto Track `G1`.
4. **Hyper Generator `[H]`**: 2-octave × 16-step synth & chord piano roll — save custom riffs directly onto Track `H1`.
5. **Scratch Turntables**: Twin vinyl decks with live Arranger Deck A playback, real pointer-scrubbed Scratch Deck B, 6 selectable scratch records, crossfader, and transformer cut.
6. **Live Jam Pads**: 16 MPC performance pads (`1-4 / Q-R / A-F / Z-V`), reactive Club Stage visualizer, and `REC TO ARRANGER`.
7. **Global Charts & DJ Vault**: Save unlimited mixes, publish to Global Charts, like/remix community tracks, earn Producer XP, and export **16-bit Stereo WAV** masters offline.

## Local Development

```bash
npm install
npm run dev
```
