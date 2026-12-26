<div align="center">

# PSYMATIC ORBS

### Real-Time 3D GPU Cymatics, Acoustic Soundscapes & Music-Reactive Sculptures

**English** · [Italiano](README.it.md)

[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm%20Noncommercial%201.0.0-white.svg?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-white.svg?style=flat-square)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/WebGL-Three.js-white.svg?style=flat-square)](https://threejs.org/)
[![Web Audio API](https://img.shields.io/badge/Audio-Web%20Audio%20API-white.svg?style=flat-square)](#)

<br />

![Psymatic Orbs Live Morph Preview](docs/images/preview-morph.gif)

*Up to 120,000 GPU particles solving 3D standing-wave & Chladni nodal fields at 60 FPS — driven by pure frequencies, meditative instruments, uploaded songs, or ancient architectural containers.*

</div>

---

## Overview

**Psymatic Orbs** is an open-source, pure-black (`#000`) interactive 3D cymatics playground built with **React**, **TypeScript**, **Three.js (custom GLSL shaders)**, and the **Web Audio API**.

Unlike static audio visualizers, every particle migrates along the negative gradient $-\nabla |W(p)|$ toward the quiet nodal surfaces ($W(p) \approx 0$) of 3D standing waves, and is strictly clamped inside the mathematical walls of the chosen container.

---

## Gallery

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/hero-orb.png" alt="Sphere Orb" />
      <br /><sub><b>Sphere (Orb)</b> · 3D Standing-Wave Sand Cloud</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/cymatics-plate.png" alt="Top-Down Cymatics Plate" />
      <br /><sub><b>Top-Down Chladni Plate</b> · Music-Reactive Mandala</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/cheops-117hz.png" alt="Great Pyramid of Cheops" />
      <br /><sub><b>Great Pyramid of Cheops (117 Hz)</b> · Resonant Inner Orb</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/giza-plateau.png" alt="Giza Plateau" />
      <br /><sub><b>Giza Plateau</b> · All 3 Pyramids + Scroll Zoom Out</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/gobekli-tepe.png" alt="Gobekli Tepe Enclosure D" />
      <br /><sub><b>Göbekli Tepe (Enclosure D · 69 Hz)</b> · 12 T-Pillars + Twin Monoliths</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/tasti-morph.png" alt="Tasti & Morph Dock" />
      <br /><sub><b>Tasti & Morph Dock</b> · Tanpura / Bowl Keys + Auto-Sweep</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/images/music-grid.png" alt="4-Orb Music Grid" width="75%" />
      <br /><sub><b>2×2 Music Grid (4 Orbs)</b> · Sub/Kick · Melody · Harmony · Highs</sub>
    </td>
  </tr>
</table>

> A full `.mp4` clip of the frequency morph is also available at [`docs/images/preview-morph.mp4`](docs/images/preview-morph.mp4).

---

## Core Features

### 1. Music → Orbs & Chladni Plates (Smart Multi-Band Analysis)
Feeding a raw FFT spectrum straight into a cymatics formula turns complex music into noisy static. Instead, the **Music Engine** (`src/audio/audioEngine.ts`) separates:
- **Dominant Melody Pitch** (parabolic peak interpolation + exponential smoothing)
- **Secondary Harmonic Peak** (chords / counterpoint)
- **Sub-Bass & Kick Onset Detector** (`28–125 Hz`)
- **High-Frequency Shimmer** (`1.8–9 kHz`)

Switch seamlessly between **1 Unified Orb** (`Layers` — melody + harmony merged) and **4 Split Orbs** (`2×2 Grid`), or snap to **Top Cimatica** on a **Circular / Square Chladni Plate**. Supports **MP3/WAV/OGG/FLAC upload**, drag-and-drop, **Microphone live input**, and a built-in **Ambient Demo Track**.

### 2. Acoustic & Meditative Synthesizer + Playable Keys (`Keys & Morph`)
- **Timbre Shapes the Visuals**: Switching instruments does not just change audio—each instrument's real harmonic/inharmonic partial spectrum (`bowl` `1×, 2.756×, 5.404×`, `tanpura` `1×, 1.5×, 2×, 3×`, `pluck` odd harmonics, `pure` single fundamental, etc.) drives the 3D standing-wave field, morphing the Orb/Chladni pattern physically.
- **9 Synthesized Instruments**: `bowl` (Tibetan Singing Bowl), `tanpura` (Indian drone), `handpan`, `bansuri` (flute), `piano`, `pure` (sine), `koto`, `synth`, `pluck`.
- **10 Scales, Tuning & Bilingual UI**: Instant **IT / EN** switch, **A4 = 440 Hz / 432 Hz** toggle, plus `Hirajoshi`, `Raga Bhairav`, `Raga Yaman`, `Pentatonic`, `Major`, `Minor`, `Dorian`, and `Solfeggio`.
- **Live Morph Slider & Auto-Sweep**: Scrub `20–1200 Hz` continuously or toggle `Auto Sweep` to watch nodal shells and Chladni patterns evolve organically.
- **Playable Scale Keys (`[A]`–`[K]`)**: Trigger expressive acoustic notes directly from your keyboard.

### 3. Level 1 & Level 2 3D Geometries (With Strict Particle Containment)
- **Level 1 (Parametric & Chladni)**: `Sphere (Orb)`, `Cube`, `Cylinder`, `Pyramid`, `Torus`, `Circular Chladni Plate`, `Square Chladni Plate`.
- **Level 2 (Egyptian Pyramids, Ancient Sites & `.glb`)**:
  - **Great Pyramid of Cheops** (King's & Queen's Chambers, Grand Gallery, Subterranean Shaft)
  - **Giza Plateau** (Khufu, Khafre, Menkaure, Causeways, Sphinx)
  - **Bent Pyramid of Sneferu** (Dahshur `54°27′ → 43°22′` double slope & twin chambers)
  - **Red Pyramid of Sneferu** (Dahshur `43°22′` & 3 corbelled chambers)
  - **Step Pyramid of Djoser** (Saqqara 6 mastaba tiers & 28 m shaft)
  - **Göbekli Tepe (Enclosure D)** (12 perimeter T-pillars + twin 5.5 m monoliths)
  - **Newgrange** (kerbed mound, passage & cruciform chamber)
  - **Kukulcán (Chichén Itzá)**, **Pantheon Dome**, **Merkaba (Star Tetrahedron)**, **Stonehenge**, plus **custom `.glb/.gltf` 3D model upload**.
- **Resonant Inner Orb**: Nest a live cymatic Sphere Orb directly inside any Level 2 structure's chamber.

### 4. `Mysteries` Catalog + Local `Admin` Studio
- **38 Built-in Presets** across `Monuments & Egypt`, `Molecules & Neurochemistry`, `Cosmos & Nature`, and `Brainwaves`, each tagged transparently with its evidence basis (`Measured Acoustics`, `Physics / Nature`, or `Symbolic Mapping`).
- **Admin Command Center**: Add custom frequencies, monuments, or molecules in the browser (`localStorage`), and **Export / Import JSON** libraries.

---

## Scientific Honesty & Real-World Applications

We deliberately avoid pseudoscientific claims:
- **What this is NOT**: Speakers playing `528 Hz` or `188.27 Hz` (molar mass of DMT mapped symbolically to Hz) do **not** cure medical conditions, alter DNA, or induce pharmacological effects. Likewise, the 3D wave equations inside pyramids are **real-time artistic/mathematical standing-wave approximations**, not finite-element engineering solvers (FEM/FDTD).
- **Where it genuinely helps**:
  1. **Mindfulness, Breathwork & Focus**: Watching slow symmetric geometries (`6 Hz` Theta / `10 Hz` Alpha) paired with Singing Bowl / Tanpura drones or gentle binaural detuning serves as a calming visual anchor for stress reduction and meditation.
  2. **Physics, Music & Acoustics Education**: Makes abstract concepts immediately visible — standing-wave nodes, Chladni plates, harmonic overtones, melody vs. harmony separation, and `440 Hz` vs `432 Hz` tuning.
  3. **Creative Audio-Visuals & VJing**: Generate clean monochrome reactive visuals for music tracks and export `.webm` recordings directly from the browser.

---

## Quick Start

```bash
git clone https://github.com/WhiteRabbit-74/Cymatihz.git
cd Cymatihz
npm install
npm run dev
```

Open `http://localhost:5173/` in any modern WebGL2-capable browser.

### Controls Cheat Sheet
| Action | Control |
| :--- | :--- |
| Rotate 3D view | Click & drag anywhere |
| Zoom in / far out | Mouse wheel / trackpad scroll |
| Shift-bend frequency | `Shift` + horizontal drag (in `Freqs` mode) |
| Load song or 3D model | Drag & drop `.mp3 / .wav / .glb` onto the window |
| Play scale notes | Open `Tasti & Morph` and press `A`–`K` |

---

## Project Structure

```text
src/
├── audio/
│   ├── audioEngine.ts       # Web Audio multi-partial synth, demo track, FFT harmonic extractor
│   └── musicTheory.ts       # 440/432 Hz tuning, Raga/Solfeggio scales, Mysteries catalog
├── components/
│   └── PlaygroundUI.tsx     # Minimalist auto-fading UI, Tasti & Morph dock, Admin Studio
├── engine/
│   ├── CymaticsCanvas.tsx   # Three.js renderer, 2x2 grid viewports, zoom, Inner Orb, WebM record
│   ├── cymaticsShaders.ts   # GLSL standing-wave nodal projection & strict boundary containment
│   └── meshSampler.ts       # Parametric volumes, Chladni plates, ancient monuments, GLB sampler
└── types/cymatics.ts        # State & preset TypeScript definitions
```

---

## License

Released under the **[PolyForm Noncommercial License 1.0.0](LICENSE)** (`Copyright (c) 2026 WhiteRabbit-74`).

- **Permitted for free (with attribution)**: Personal study, experimentation, research, education, non-profit use, and hobby projects — you must keep the `Required Notice` credit to **WhiteRabbit-74**.
- **Commercial use prohibited without permission**: Any commercial product, monetization, or business deployment requires prior written permission from the author via [GitHub (`WhiteRabbit-74/Cymatihz`)](https://github.com/WhiteRabbit-74/Cymatihz).
