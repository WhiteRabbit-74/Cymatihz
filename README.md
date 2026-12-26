<div align="center">

# PSYMATIC ORBS

### Interactive 3D Cymatics, Sound Synthesis & Music-Reactive Geometries

**English** · [Italiano](README.it.md)

[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm%20Noncommercial%201.0.0-white.svg?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-white.svg?style=flat-square)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/WebGL-Three.js-white.svg?style=flat-square)](https://threejs.org/)
[![Web Audio API](https://img.shields.io/badge/Audio-Web%20Audio%20API-white.svg?style=flat-square)](#)

<br />

![Psymatic Orbs Live Morph Preview](docs/images/preview-morph.gif)

*Real-time WebGL particle simulator (15k to 110k particles) solving 3D standing waves and Chladni plates from pure tones, instruments, full songs, or ancient 3D structures.*

</div>

---

## What it does

**Psymatic Orbs** is a browser-based 3D cymatics playground built with **React**, **TypeScript**, **Three.js (custom GLSL shaders)**, and the **Web Audio API**.

Instead of a decorative audio visualizer, particles migrate on the GPU along the nodal surfaces ($W(p) \approx 0$) of 3D standing waves and stay physically inside the geometry or monument you select.

---

## Gallery

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/hero-orb.png" alt="Sphere Orb" />
      <br /><sub><b>Sphere (Orb)</b> · 3D standing-wave sand cloud</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/cymatics-plate.png" alt="Top-Down Cymatics Plate" />
      <br /><sub><b>Top-Down Chladni Plate</b> · Music-reactive pattern</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/cheops-117hz.png" alt="Great Pyramid of Cheops" />
      <br /><sub><b>Great Pyramid of Cheops (117 Hz)</b> · Resonant Inner Orb</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/giza-plateau.png" alt="Giza Plateau" />
      <br /><sub><b>Giza Plateau</b> · All 3 Pyramids + Scroll zoom out</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/gobekli-tepe.png" alt="Gobekli Tepe Enclosure D" />
      <br /><sub><b>Göbekli Tepe (Enclosure D · 69 Hz)</b> · 12 T-Pillars + Twin Monoliths</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/tasti-morph.png" alt="Tasti & Morph Dock" />
      <br /><sub><b>Keys & Morph</b> · Playable scale keys + Auto-Sweep</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/images/music-grid.png" alt="4-Orb Music Grid" width="75%" />
      <br /><sub><b>2×2 Music Grid (4 Orbs)</b> · Sub/Kick · Melody · Harmony · Highs</sub>
    </td>
  </tr>
</table>

> Full `.mp4` preview clip: [`docs/images/preview-morph.mp4`](docs/images/preview-morph.mp4).

---

## Features

### 1. Music -> Orbs & Chladni Plates (`Music Mode`)
Sending a raw song spectrum straight into a cymatics formula turns everything into noise. To keep patterns readable, `src/audio/audioEngine.ts` separates four bands in real time:
- **Dominant Melody Pitch** (parabolic peak interpolation + smoothing)
- **Secondary Harmonic Peak** (harmony / accompaniment)
- **Sub-Bass & Kick Detector** (`28-125 Hz`)
- **High-Frequency Energy** (`1.8-9 kHz`)

You can merge them into **1 Unified Orb** (`Layers`), split them across **4 Orbs** (`2x2 Grid`), or view a flat **Top-Down Chladni Plate** (circle or square). Supports **MP3/WAV/OGG/FLAC upload**, drag-and-drop, **live microphone**, and a built-in demo track.

### 2. Instruments, Scales & Playable Keys (`Keys & Morph`)
- **Timbre changes geometry**: each instrument drives the shader with its actual partial ratios (`pure` single sine by default, `bowl` `1x, 2.756x, 5.404x`, `tanpura` `1x, 1.5x, 2x, 3x`, `pluck` odd harmonics, etc.), changing how the orb and plate form.
- **9 Synthesized Instruments**: `pure`, `bowl`, `tanpura`, `handpan`, `bansuri`, `piano`, `koto`, `synth`, `pluck`.
- **Tunings, Scales & IT/EN Language**: switch **IT / EN** and **A4 = 440 Hz / 432 Hz** in one click, with scales including `Hirajoshi`, `Raga Bhairav`, `Raga Yaman`, `Pentatonic`, `Major`, `Minor`, `Dorian`, and `Solfeggio`.
- **Continuous Slider + `Auto Sweep`**: scrub `20-1200 Hz` smoothly or let `Auto Sweep` scan through frequencies.
- **Playable Keys (`A`-`K`)**: trigger notes directly from your keyboard or mouse.

### 3. 3D Shapes, Egyptian Pyramids & Ancient Sites
- **Level 1**: `Sphere (Orb)`, `Cube`, `Cylinder`, `Pyramid`, `Torus`, `Circular Chladni Plate`, `Square Chladni Plate`.
- **Level 2**:
  - **Great Pyramid of Cheops** (King's & Queen's Chambers, Grand Gallery, Subterranean Shaft)
  - **Khafre · Malanga SAR Study** (8 underground vertical spirals + lower cubic chambers)
  - **Giza Plateau** (Khufu, Khafre, Menkaure, Causeways, Sphinx)
  - **Bent Pyramid** (`54°27' -> 43°22'`) & **Red Pyramid** (Dahshur)
  - **Step Pyramid of Djoser** (Saqqara)
  - **Göbekli Tepe (Enclosure D)**, **Newgrange**, **Kukulcán (Chichén Itzá)**, **Pantheon Dome**, **Merkaba**, **Stonehenge**, plus **custom `.glb/.gltf` upload**.
- **Inner Orb**: keeps a spherical cymatic orb inside the chambers of Level 2 structures.

### 4. `Mysteries` Catalog + Local `Admin`
- **40 Built-in Presets** grouped into Monuments & Egypt, Substances & Molecules, Cosmos & Nature, and Brainwaves, each tagged with its source basis (`Measured Acoustics`, `Physics / Nature`, or `Symbolic Mapping`).
- **Local `Admin` Panel**: add your own presets (saved in browser `localStorage`) and **Export / Import JSON** libraries.

---

## Use Cases

1. **Audio & Acoustics Exploration**: visualize standing waves, Chladni nodal patterns, harmonic overtones, melody vs harmony separation, and `440 Hz` vs `432 Hz` tuning.
2. **Focus & Visual Soundscapes**: pair slow frequency sweeps or acoustic drones (`pure`, `tanpura`, `bowl`) with symmetric 3D nodal forms.
3. **Visuals & Recording**: capture `.webm` video clips with live audio straight from the top bar (`Record`).

---

## Quick Start

```bash
git clone https://github.com/WhiteRabbit-74/Cymatihz.git
cd Cymatihz
npm install
npm run dev
```

Open `http://localhost:5173/` in a modern WebGL2 browser.

### Controls
| Action | Control |
| :--- | :--- |
| Rotate 3D view | Click & drag |
| Zoom in / out | Mouse wheel / trackpad scroll |
| Shift-bend frequency | `Shift` + horizontal drag (in `Freqs` mode) |
| Load song or 3D model | Drag & drop `.mp3 / .wav / .glb` onto the page |
| Play scale notes | Open `Keys & Morph` and press `A`-`K` |

---

## Project Structure

```text
src/
├── audio/
│   ├── audioEngine.ts       # Web Audio synth, demo track, FFT harmonic extractor
│   └── musicTheory.ts       # 440/432 Hz tuning, scales, Mysteries catalog
├── components/
│   └── PlaygroundUI.tsx     # Controls, Keys & Morph dock, Mysteries, Admin panel
├── engine/
│   ├── CymaticsCanvas.tsx   # Three.js renderer, 2x2 grid viewports, zoom, Inner Orb, WebM record
│   ├── cymaticsShaders.ts   # GLSL standing-wave nodal projection & shape containment
│   └── meshSampler.ts       # Parametric volumes, Chladni plates, monuments, GLB loader
└── types/cymatics.ts        # App state & preset types
```

---

## License

Released under the **[PolyForm Noncommercial License 1.0.0](LICENSE)** (`Copyright (c) 2026 WhiteRabbit-74`).

- **Free for non-commercial use (with attribution)**: personal study, experiments, teaching, and hobby projects must keep the attribution notice to **WhiteRabbit-74**.
- **No commercial use without permission**: any commercial product or monetization requires prior written consent from the author via [GitHub (`WhiteRabbit-74/Cymatihz`)](https://github.com/WhiteRabbit-74/Cymatihz).
