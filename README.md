<div align="center">

# CYMATIHZ ORBS

### Real-Time GPU 3D Wave Cymatics, Monument Acoustics & Music-Reactive Geometries

**English** · [Italiano](README.it.md)

[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm%20Noncommercial%201.0.0-white.svg?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-white.svg?style=flat-square)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/WebGL-Three.js-white.svg?style=flat-square)](https://threejs.org/)
[![Web Audio API](https://img.shields.io/badge/Audio-Web%20Audio%20API-white.svg?style=flat-square)](#)

<br />

![Cymatihz Orbs Live Morph Preview](docs/images/preview-morph.gif)

*Real-time WebGL2 particle & 3D wave simulator (15k to 110k grains, FDTD 32³ / 48³ GPU wave solver) driven by pure tones, instruments, uploaded songs, and ancient architectural structures.*

</div>

---

## What it does

**Cymatihz Orbs** is a browser-based 3D cymatics playground built with **React**, **TypeScript**, **Three.js (custom GLSL shaders + WebGL2 FDTD solver)**, and the **Web Audio API**.

- **Physical Standing Waves, FDTD & Particle Sim GPU Engine**: When silent, particles rest calmly on the exact standing-wave nodal surfaces ($W(p) \approx 0$). When audio, keys, or music play, a **WebGL2 Ping-Pong Particle Simulator (`ParticleSimFbo`)** coupled with a **3D Wave Equation FDTD solver (`32³` / `48³` voxel atlas)** and **3D Signed Distance Field (`.glb` SDF)** containment propagates pressure waves reflecting off walls, stone pillars, subterranean shafts, and stepped pyramids, alongside **Bessel $J_n$** circular Chladni modes expanding from the center focal hub.
- **Monument Room Acoustics (`ConvolverNode`)**: Switching structures dynamically loads a procedural acoustic Impulse Response tailored to each monument (Cheops `~1.9 s`, Pantheon `4.2 s`, Red Pyramid `2.72 s`, Stonehenge `~0.68 s`, Kukulcán `91`-step Bragg chirp, Hagia Sophia `6.5 s` / `~10.5 s` tail, Pisa Baptistery `7.2 s`, Gol Gumbaz `11` gallery echoes, Chavín cross-ducts, Epidaurus `500 Hz` diffraction filter).
- **Persistent Music Player across Modes**: Load an **MP3 / WAV / OGG / FLAC**, Demo track, or live Microphone in `Music`, then freely browse `Mysteries` (Cheops, Khafre/Malanga, Göbekli Tepe, etc.) — a compact bottom **Mini-Player** keeps your song running and driving the 3D orbs inside any chosen monument, with a quick gear shortcut back to `Music` settings.

---

## Gallery

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/hero-orb.png" alt="Sphere Orb" />
      <br /><sub><b>Sphere (Orb)</b> · 3D standing-wave sand cloud</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/cymatics-plate.png" alt="Top-Down Bessel Chladni Plate" />
      <br /><sub><b>Circular Chladni Plate</b> · Bessel Jₙ modes & music response</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/cheops-117hz.png" alt="Great Pyramid of Cheops" />
      <br /><sub><b>Cheops (117 Hz)</b> · King's Chamber Inner Orb + lower shaft waves</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/giza-plateau.png" alt="Giza Plateau" />
      <br /><sub><b>Giza Plateau</b> · All 3 Pyramids + scroll zoom out</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/gobekli-tepe.png" alt="Gobekli Tepe Enclosure D" />
      <br /><sub><b>Göbekli Tepe (Enclosure D · 69 Hz)</b> · 12 T-Pillars + Twin Monoliths</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/tasti-morph.png" alt="Keys & Morph Dock" />
      <br /><sub><b>Keys & Morph</b> · Playable scale keys + Auto-Sweep</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/music-grid.png" alt="4-Orb Music Grid" />
      <br /><sub><b>2×2 Music Grid (4 Orbs)</b> · Sub/Kick · Melody · Harmony · Highs</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/fonti-sources.png" alt="Sources & Studies Modal" />
      <br /><sub><b>Sources &amp; Studies Modal</b> · Research basis for all 45 presets</sub>
    </td>
  </tr>
</table>

> Full `.mp4` preview clip: [`docs/images/preview-morph.mp4`](docs/images/preview-morph.mp4).

---

## Core Architecture

### 1. Music -> Orbs & Chladni Plates (Persistent Across Modes)
`src/audio/audioEngine.ts` extracts real-time features using **time-domain YIN fundamental pitch tracking (`50–950 Hz`)** and **Spectral Flux kick/high-hat onset detection**:
- **Dominant Melody Pitch** (YIN pitch lock + parabolic FFT peak refinement)
- **Secondary Harmonic Peak** (harmony / chords)
- **Sub-Bass & Kick Onset Detector** (`28–125 Hz`)
- **High-Frequency Energy** (`1.8–9.5 kHz`)

Switch between **1 Unified Orb**, **4 Split Orbs** (`2x2 Grid` with per-band isolation: `All`, `Sub Only`, `Melody`, `Harmony`, `Highs`), **Top-Down Chladni Plates**, customize particle colors via the **Color Picker** (`bottom-right`), or jump directly into **Mysteries** while your song stays active in the floating **Mini-Player** (supporting live **A4 = 432 Hz** pitch shift on uploaded audio files).

### 2. Acoustic Instruments, Scales & Playable Keys (`Keys & Morph`)
- **9 Synthesized Instruments** (`pure` sine by default, `bowl`, `tanpura`, `handpan`, `bansuri`, `piano`, `koto`, `synth`, `pluck`): changing timbre alters both audio partials and the 3D harmonic field.
- **IT / EN Switch**, **A4 = 440 Hz / 432 Hz**, 10 scales (`Hirajoshi`, `Raga Bhairav`, `Raga Yaman`, `Pentatonic`, `Solfeggio`, etc.), continuous `20–1200 Hz` slider, `Auto Sweep` (starting cleanly from `20 Hz`), and playable keyboard keys (`A`–`K`).

### 3. Clean Containers (`Shapes`) vs Ancient Monuments (`Mysteries` · 45 Presets)
- **Bottom-Right `Shapes`**: Base containers (`Sphere`, `Cube`, `Cylinder`, `Pyramid`, `Torus`, `Merkaba`, `Circular / Square Chladni Plate`) + **custom `.glb / .gltf` 3D upload** with automatic SDF/voxelization and unload button.
- **`Mysteries` (45 Presets)**: Centralized catalog of Egyptian & world archaeoacoustic structures (`Cheops`, `Khafre · Malanga SAR`, `Giza Plateau`, `Bent & Red Pyramids`, `Djoser`, `Göbekli Tepe`, `Newgrange`, `Ħal Saflieni Hypogeum`, `Chavín de Huántar`, `Epidaurus`, `Hagia Sophia`, `Pisa Baptistery`, `Gol Gumbaz`, `Kukulcán`, `Pantheon`, `Stonehenge`), **12 Molecules octave-folded from measured IR/Raman vibrational spectra ($\text{cm}^{-1}$)**, Earth/Physics references, and Brainwaves.
- **`Fonti / Sources` Modal & Local `Admin`**: Click **`Sources`** (`Fonti` in IT) in the top-right bar to expand study citations (active preset first or full catalog) for all 45 presets, or open **`Admin`** to add/export/import custom JSON presets and adjust GPU Physics Quality (`Auto / Low / Med 32³ / High 48³`).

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
| Rotate / zoom 3D view | Click & drag · Mouse wheel / trackpad |
| Shift-bend frequency | `Shift` + horizontal drag (in `Freqs` mode) |
| Load song or 3D model | Drag & drop `.mp3 / .wav / .glb` onto the window |
| Play scale notes | Open `Keys & Morph` and press `A`–`K` |

---

## Project Structure

```text
src/
├── audio/
│   ├── audioEngine.ts       # Web Audio synth, YIN + Spectral Flux extractor, monument Convolver IRs
│   ├── musicTheory.ts       # 440/432 Hz tuning, scales, 45 Mysteries catalog
│   └── mysterySources.ts    # Scientific studies, IR/Raman & archaeoacoustic notes for 45 presets
├── components/
│   └── PlaygroundUI.tsx     # Minimal UI, persistent Mini-Player, Color Picker, Sources & Admin
├── engine/
│   ├── CymaticsCanvas.tsx   # Three.js renderer, auto-FPS quality tiering, 2x2 grid, WebM record
│   ├── particleSimFbo.ts    # WebGL2 Ping-Pong position/velocity FBO particle physics simulator
│   ├── waveFieldFdtd.ts     # WebGL2 3D FDTD wave equation ping-pong GPU solver (32³ / 48³)
│   ├── cymaticsShaders.ts   # GLSL standing waves, Bessel J_n plate, boundary & SDF clamping
│   └── meshSampler.ts       # Parametric volumes, 19 archaeoacoustic monuments, GLB voxel/SDF loader
├── i18n/translations.ts     # Full IT / EN dictionary
└── types/cymatics.ts        # App state, QualityPreset & preset TypeScript definitions
```

---

## License

Released under the **[PolyForm Noncommercial License 1.0.0](LICENSE)** (`Copyright (c) 2026 WhiteRabbit-74`).

- **Free for non-commercial use (with attribution)**: personal study, experiments, teaching, and hobby projects must keep the attribution notice to **WhiteRabbit-74**.
- **No commercial use without permission**: any commercial product or monetization requires prior written consent from the author via [GitHub (`WhiteRabbit-74/Cymatihz`)](https://github.com/WhiteRabbit-74/Cymatihz).
