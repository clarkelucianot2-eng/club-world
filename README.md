# Club World

**Club World** is an interactive multi-genre DJ studio, 8-track loop arranger, and global club music platform inspired by *eJay Clubworld* — expanded with fresh South African and modern underground genres.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/clarkelucianot2-eng/club-world)

## Global Clubs & Genres (10 Scenes)

- **Johannesburg, South Africa** — **Amapiano** (`113 BPM`, F Minor) · Signature Log Drum synth, Jozi shaker pockets, Private School Rhodes
- **Cape Town, South Africa** — **Afro House & Gqom** (`120 BPM`, G Minor) · Tribal congas, marimba hooks, broken Gqom bounce
- **Ibiza, Spain** — **Classic House** (`124 BPM`, A Minor) · 909 terrace groove, euphoric house piano, Balearic funk bass
- **Berlin, Germany** — **Melodic Techno** (`130 BPM`, D Minor) · Warehouse rumble kicks, 303 rolling acid bass, hypnotic arps
- **London, UK** — **Drum & Bass** (`174 BPM`, F Minor) · Two-step Amen breaks, detuned Reese bass, liquid Rhodes
- **East London, UK** — **UK Garage / 2-Step** (`132 BPM`, C Minor) · Swung 2-step drums, M1 organ bass, vocal chops
- **Tokyo, Japan** — **Trance & Synthwave** (`138 BPM`, E Minor) · Rolling off-beat bass, neon supersaws, cyberpunk arps
- **Atlanta, USA** — **Trap & Phonk** (`140 BPM`, C# Minor) · 808 slides, rattling trap hats, Drift Phonk Memphis cowbell
- **Detroit, USA** — **Classic Hip-Hop** (`94 BPM`, B Minor) · Swung MPC boom-bap, warm upright bass, vinyl scratches
- **Miami, USA** — **Future Bass & Hyperpop** (`150 BPM`, G Major) · Festival halftime drums, pumping supersaws, glitch arps

## Features

- **Real-Time Polyphonic Web Audio Engine**: Zero external audio dependencies — synthesizes authentic Log Drums, 808/909/Gqom kicks, Reese/Acid/Organ basslines, Rhodes/Piano/Supersaw chords, and club FX directly in the browser.
- **8-Track Color-Coded Loop Arranger**: Drag-and-drop stems across bars and tracks, cross-mix genres freely, mute/solo/gain per track, resize/duplicate clips, or auto-remix with one click.
- **16-Step Beatmaker & Log Drum Lab**: Layer custom drums and pitched Amapiano log drums live over any arrangement.
- **Live Club Stage & DJ FX Rack**: Audio-reactive Canvas club stage with dual turntables, spectrum wall, dancing crowd silhouettes, DJ LP/HP filter, club reverb, tempo-synced dub delay, and 6 live performance pads (Stutter 1/8, Sub Filter, Vinyl Brake, Dub Siren, Club Riser, Scratch Cut).
- **16-Bit Stereo WAV Export**: Offline Web Audio rendering exports real `.wav` masters.
- **Cloud Vault, Global Charts & Remixing**: Sign in with Google to save private mixes, publish to the Global Charts, like tracks, earn Producer XP, and remix other DJs' arrangements.

## Deploy to Render

This repository includes a [`render.yaml`](./render.yaml) Blueprint for one-click deployment on Render:

1. Click the **Deploy to Render** button above (or open `https://render.com/deploy?repo=https://github.com/clarkelucianot2-eng/club-world`).
2. Confirm the Blueprint (`club-world` Node Web Service) and click **Apply**.
3. Once Render gives you your live URL (e.g. `https://club-world.onrender.com`), add that domain to **Firebase Authentication → Settings → Authorized domains** so Google Sign-In works on your Render URL.

## Local Development

```bash
npm install
npm run dev
```

To build and run the production Node server locally:

```bash
npm run build
npm start
```
