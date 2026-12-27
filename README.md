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

*Zero-freeze interactive Canvas 2D magnetic particle intro & WebGL2 GPU cymatics playground (18k to 110k grains, FDTD 32³ / 48³ 3D wave solver, exact Kirchhoff-Love plate modes & Bessel CymaScope fluid waves) driven by pure tones, instruments, uploaded songs, and ancient architectural structures.*

</div>

---

## What it does

**Cymatihz Orbs** is a browser-based 3D & 2D cymatics playground built with **React**, **TypeScript**, **Three.js (custom GLSL shaders + WebGL2 FDTD / FBO compute)**, and the **Web Audio API**.

- **Magnetic Particle Intro & Zero-Lag Startup (`IntroParticles.tsx`)**: Launches instantly at 60 FPS with a borderless particle wordmark floating over deep space dust; moving the pointer scatters letters radially with curl interference and lets them snap magnetically back into shape before entering the 3D GPU simulator.
- **Physical Standing Waves, FDTD & Particle Sim GPU Engine**: When silent, particles rest on exact standing-wave nodal surfaces ($W(p) \approx 0$). When audio, keys, or music play, a **WebGL2 Ping-Pong Particle Simulator (`ParticleSimFbo`)** coupled with a **3D Wave Equation FDTD solver (`32³` / `48³` voxel atlas)** and **3D Signed Distance Field (`.glb` SDF)** containment propagates pressure waves inside rooms, pillars, shafts, and stepped pyramids.
- **Dual-Medium Circular & Square Chladni Plates (`chladniPhysics.ts` + `plateWave2d.ts`)**:
  - **Aluminum (Kirchhoff)**: Precomputed free-edge Kirchhoff-Love circular eigenmodes $R_{mn}(r)\cos(m\theta)$ (`Q = 38` crisp modal separation) and D4 Rayleigh-Ritz square plate modes, coupled in Music mode with a **256×256 2D radial Wave PDE ripple solver**.
  - **Fluid (CymaScope)**: Continuous polar Bessel $J_0 / J_m(kr)\cos(m\theta)$ capillary-gravity standing waves switchable live from the top-right context stack.
- **Monument Room Acoustics (`ConvolverNode`)**: Switching structures dynamically loads a procedural acoustic Impulse Response tailored to each monument (Cheops `~1.9 s`, Pantheon `4.2 s`, Red Pyramid `2.72 s`, Stonehenge `~0.68 s`, Kukulcán `91`-step Bragg chirp, Hagia Sophia `6.5 s` / `~10.5 s` tail, Pisa Baptistery `7.2 s`, Gol Gumbaz `11` gallery echoes, Chavín cross-ducts, Epidaurus `500 Hz` diffraction filter).
- **Persistent Music Player across Modes**: Load an **MP3 / WAV / OGG / FLAC**, Demo track, or live Microphone in `Music`, then freely browse `Mysteries` — a compact bottom **Mini-Player** keeps your song running and driving the 3D orbs inside any chosen monument.

---

## Gallery

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/hero-orb.png" alt="Sphere Orb" />
      <br /><sub><b>Sphere (Orb)</b> · 3D standing-wave sand cloud</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/cymatics-plate.png" alt="Circular Chladni Plate Kirchhoff & Music" />
      <br /><sub><b>Circular Chladni Plate</b> · Kirchhoff Aluminum &amp; Fluid CymaScope modes</sub>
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
      <br /><sub><b>Sources &amp; Studies Modal</b> · Research citations &amp; direct source links</sub>
    </td>
  </tr>
</table>

> Full `.mp4` preview clip: [`docs/images/preview-morph.mp4`](docs/images/preview-morph.mp4).

---

## Core Architecture

### 1. Adaptive Music -> Orbs & Chladni Plates (`audioEngine.ts`)
`src/audio/audioEngine.ts` combines **time-domain YIN fundamental pitch tracking (`50–950 Hz`)**, **Spectral Flux onset detection**, and **per-band rolling AGC peak normalization** (`Sub`, `Melody`, `Low-Mid`, `High-Mid`, `High`) so both soft ambient/classical tracks and heavy trap mixes drive full `[0..1]` visual amplitude linearly with `Sensitivity`:
- **Dominant Melody Pitch** (YIN pitch lock + parabolic FFT peak refinement)
- **Secondary Harmonic Peak** (harmony / chords)
- **Sub-Bass & Kick Onset Detector** (`28–125 Hz`)
- **High-Frequency Energy** (`1.8–9.5 kHz`)

Switch between **1 Unified Orb**, **4 Split Orbs** (`2x2 Grid` with top-right per-band isolation: `All (4)`, `Sub Only`, `Melody`, `Harmony`, `Highs`), **Circular / Square Chladni Plates** (`Aluminum (Kirchhoff)` or `Fluid (CymaScope)`), customize particle colors via the **Color Picker**, record HD **16 Mbps VP9 WebM** clips with synced audio (`Record`), or jump directly into **Mysteries** while your song stays active in the floating **Mini-Player** (with live **A4 = 432 Hz** pitch shift).

### 2. Acoustic Instruments, Scales & Playable Keys (`Keys & Morph`)
- **9 Synthesized Instruments** (`pure` sine by default, `bowl`, `tanpura`, `handpan`, `bansuri`, `piano`, `koto`, `synth`, `pluck`): changing timbre alters both audio partials and the 3D harmonic field.
- **IT / EN Switch**, **A4 = 440 Hz / 432 Hz**, 10 scales (`Hirajoshi`, `Raga Bhairav`, `Raga Yaman`, `Pentatonic`, `Solfeggio`, etc.), continuous `20–1200 Hz` slider, `Auto Sweep` (starting cleanly from `20 Hz`), and playable keyboard keys (`A`–`K`).

### 3. Unified Visuals, Shapes & Mysteries (`45 Presets`)
- **Dedicated `Visuals & 3D Physics` Panel (`bottom-right`)**: Unified across `Freqs`, `Mysteries`, and `Music` for adjusting **Grains** (`18k / 48k / 76k / 110k`), **3D Physics Quality** (`Auto / Low / Med 32³ / High 48³`), **Mirror**, **Orbit**, **Inner Orb**, and **Wireframe**.
- **Bottom-Right `Shapes`**: Base containers (`Sphere`, `Cube`, `Cylinder`, `Pyramid`, `Torus`, `Merkaba`, `Circular / Square Chladni Plate`) + **custom `.glb / .gltf` 3D upload** with automatic SDF/voxelization.
- **`Mysteries` (45 Presets)**: Ancient archaeoacoustic structures (`Cheops`, `Khafre · Malanga SAR`, `Giza Plateau`, `Bent & Red Pyramids`, `Djoser`, `Göbekli Tepe`, `Newgrange`, `Ħal Saflieni Hypogeum`, `Chavín de Huántar`, `Epidaurus`, `Hagia Sophia`, `Pisa Baptistery`, `Gol Gumbaz`, `Kukulcán`, `Pantheon`, `Stonehenge`), **12 Molecules octave-folded from measured IR/Raman spectra ($\text{cm}^{-1}$)**, Earth/Physics references, and Brainwaves.
- **`Sources` Modal, Direct Links & GitHub Update Shield**: Click **`Sources`** (`Fonti` in IT) to inspect cited studies and open direct external links (`Source ↗` / `Fonte ↗`). An amber **Shield** icon notifies users in the top-right bar if a newer version is published on GitHub.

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
| Scatter / interact on Intro | Move pointer across `CYMATIHZ ORBS` · Click or `Enter` to start |
| Rotate / zoom 3D view | Click & drag · Mouse wheel / trackpad |
| Shift-bend frequency | `Shift` + horizontal drag (in `Freqs` mode) |
| Load song or 3D model | Drag & drop `.mp3 / .wav / .glb` onto the window |
| Adjust Grains / FDTD Quality / Mirror | Bottom-right `Visuals & 3D Physics` icon (available in all modes) |
| Play scale notes | Open `Keys & Morph` and press `A`–`K` |

---

## Project Structure

```text
src/
├── audio/
│   ├── audioEngine.ts       # Web Audio synth, YIN + Spectral Flux + AGC, monument Convolver IRs
│   ├── musicTheory.ts       # 440/432 Hz tuning, scales, 45 Mysteries catalog
│   └── mysterySources.ts    # Scientific studies, external DOIs/URLs & notes for all 45 presets
├── components/
│   ├── IntroParticles.tsx   # Canvas 2D magnetic particle wordmark intro & space dust backdrop
│   └── PlaygroundUI.tsx     # Minimal HUD, Top-Right context stack, Visuals panel, Sources & Update modal
├── engine/
│   ├── CymaticsCanvas.tsx   # Three.js renderer, auto-FPS quality tiering, 2x2 grid, 16 Mbps WebM record
│   ├── chladniPhysics.ts    # Exact Kirchhoff circular R_{mn}(r) & D4 Rayleigh-Ritz square eigenmodes
│   ├── plateWave2d.ts       # WebGL2 256x256 2D radial Wave PDE ping-pong tank for Music plates
│   ├── particleSimFbo.ts    # WebGL2 Ping-Pong position/velocity FBO particle physics simulator
│   ├── waveFieldFdtd.ts     # WebGL2 3D FDTD wave equation ping-pong GPU solver (32³ / 48³)
│   ├── cymaticsShaders.ts   # GLSL standing waves, Bessel J_m CymaScope fluid, boundary & SDF clamping
│   └── meshSampler.ts       # Parametric volumes, ancient archaeoacoustic structures & GLB voxel/SDF loader
├── i18n/translations.ts     # Full IT / EN dictionary
└── types/cymatics.ts        # App state, QualityPreset, PlateMedium & preset TypeScript definitions
```

---

## License

Released under the **[PolyForm Noncommercial License 1.0.0](LICENSE)** (`Copyright (c) 2026 WhiteRabbit-74`).

- **Free for non-commercial use (with attribution)**: personal study, experiments, teaching, and hobby projects must keep the attribution notice to **WhiteRabbit-74**.
- **No commercial use without permission**: any commercial product or monetization requires prior written consent from the author via [GitHub (`WhiteRabbit-74/Cymatihz`)](https://github.com/WhiteRabbit-74/Cymatihz).
