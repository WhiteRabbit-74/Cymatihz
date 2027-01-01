<div align="center">

![Cymatihz Orbs Banner](docs/images/banner-hero.png)

# CYMATIHZ ORBS

### Real-Time GPU 3D Wave Cymatics, Monument Acoustics, Kinetic Sand Table & Music-Reactive Geometries

**English** · [Italiano](README.it.md)

[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm%20Noncommercial%201.0.0-white.svg?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-white.svg?style=flat-square)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/WebGL-Three.js-white.svg?style=flat-square)](https://threejs.org/)
[![Web Audio API](https://img.shields.io/badge/Audio-Web%20Audio%20API-white.svg?style=flat-square)](#)

<br />

![Cymatihz Orbs Live Morph Preview](docs/images/preview-morph.gif)

*Interactive Canvas 2D magnetic particle intro, WebGL2 GPU cymatics playground (`18k` to `110k` grains, FDTD `32³ / 48³` 3D wave solver, Kirchhoff-Love aluminum plates, Bessel CymaScope fluid, 3D Faraday water ripples, 7-Chakra meditation) and continuous `960×960` heightfield Kinetic Sand Table with perimeter Rim LEDs.*

</div>

<p align="center"><img src="docs/images/divider-wave.png" width="100%" alt="" /></p>

## What it does

**Cymatihz Orbs** is a browser-based 3D & 2D cymatics playground built with **React**, **TypeScript**, **Three.js (custom GLSL shaders + WebGL2 FDTD / FBO compute)**, and the **Web Audio API**.

- **Magnetic Particle Intro & Zero-Lag Startup (`IntroParticles.tsx`)**: Launches instantly at 60 FPS with a borderless particle wordmark floating over deep space dust; moving the pointer scatters letters radially with curl interference and lets them snap magnetically back into shape before entering the 3D GPU simulator.
- **Physical Standing Waves, Spherical Harmonics, FDTD & Safe GPU Tiering (`fboGuard.ts`)**: When silent, particles rest on exact standing-wave nodal surfaces ($W(p) \approx 0$). **`Sphere (Orb)`** solves rigid-cavity spherical Neumann eigenfunctions $j_\ell(x_{n\ell} r) Y_{\ell m}(\theta, \varphi)$ ($j_\ell'(x)=0$, $a=0.7785\text{ m}$), with **`3D Sphere Section`** (`Whole / Half / 2D Slice` + `Z` offset). **`Low`** launches fast with a zero-loop analytic Newton solver (`USE_SIM_FBO = 0`), while **`Medium 32³`** and **`High 48³`** couple the **WebGL2 Ping-Pong Particle Simulator (`ParticleSimFbo`, 2–3 substeps)** with the **3D Wave Equation FDTD solver (`78%` dominant in solid/monument cavities, driven by real `Speaker Pos`: `Center / Edge / Stereo`)** and **3D Signed Distance Field (`48³` voxel / `.glb` SDF with Draco detection)** containment inside chambers, shafts, and pyramids. Per-shape `ShaderMaterial` caching and streamlined single-primary spherical harmonic passes eliminate DX11 cold-boot stalls, and every FBO stage is verified via `FRAMEBUFFER_COMPLETE` (`fboGuard.ts`).
- **Tri-Medium Chladni Plates (`chladniPhysics.ts` + `plateWave2d.ts` + `water3d`)**: Switchable inside the bottom-right **`Shapes`** drawer:
  - **Aluminum (Kirchhoff)**: Centered free-edge Kirchhoff-Love circular eigenmodes $R_{mn}(r)\cos(m\theta)$ (`Q = 20`) plus direct **`(m, n)` Eigenmode Pad & `Snap to Resonance`** (`m=1` dipole modes dynamically active on `Edge / Stereo`, suppressed at `Center`) and D4 center-clamped square Chladni figures ($\cos(n\pi x)\cos(m\pi y) \pm \cos(m\pi x)\cos(n\pi y)$).
  - **Fluid (CymaScope)**: Subharmonic Faraday capillary-gravity dispersion waves solving $(gk + \frac{\sigma}{\rho}k^3)\tanh(kh) = (\pi f)^2$ via Bessel $J_0 / J_m(kr)\cos(m\theta)$ (extended above `x=30` via Hankel asymptotics, with zero hardcoded petal lock) coupled in `Freqs`, `Chakras`, and `Music` (`Med/High`) with a **`256×256` 2D Wave PDE solver** driven by `Speaker Pos`.
  - **3D Water (Faraday)**: Dark Snell-refractive specular liquid dish enclosed by a metallic bezel, deforming via synchronized vertex/fragment C2 Catmull-Rom Bessel normals, Tokuyoshi–Kaplanyan specular NDF anti-aliasing, continuous caustics, and `256×256` 2D wave ripples.
- **7 Chakras Mode (`chakras.ts` + `ChakraOverlay.tsx`)**: Dedicated 4th bottom-left tab featuring traditional `396–963 Hz` Solfeggio cards (click to play, re-click active card to mute), optional `Om 136 Hz`, camera-aligned centered lotus yantra & radial glow across all shapes, deterministic **`0.1 Hz (4s / 6s)`** synced breath guide ring↔Orb, inline **`Reverb`** & **`Volume`** controls, `3m / 5m / 10m` session timer, and 7 procedural Web Audio ambient textures (`Ocean`, `Brook`, `Campfire`, `Meadow`, `Singing Bowl`, `Space`, `Tambura`).
- **Kinetic Sand Table (`Tools Studio` · `SandTableCanvas.tsx`)**: Continuous `960×960` `Float32Array` heightfield using swept segment-capsule carving (crisp woven overlapping ribbons even at `120` turns with organic silica micro-grain), `Two-tone curve` (`8` ratios `π`, `φ`, `e`, `√2`, `3:2`, `5:4`, `22:7`, `355:113`), `Sound ripple` (`110–1760 Hz`), `Rose`, `24` perimeter LEDs across `12` themes, **`Your two colors` with dual independent color pickers**, **`Sync Audio Live`** (with inline MP3 `Play/Pause` + `Seek` bar), playback speed (`0.25×`–`16×`), `Smooth sand` (stays paused), `Finish now`, top-right **`Record`** & **`PNG`** export.
- **Monument Room Acoustics (`ConvolverNode`) & Persistent Mini-Player**: Switching structures loads a procedural Impulse Response (`Cheops`, `Pantheon`, `Red Pyramid`, `Kukulcán` Bragg chirp, `Hagia Sophia`, `Pisa Baptistery`, `Gol Gumbaz`, `Chavín`, `Epidaurus`), while loading **MP3 / WAV / OGG / FLAC**, Demo, or Microphone keeps playing across `Mysteries` via the compact bottom Mini-Player (preserving pure audio without stopping music when browsing monuments).

<p align="center"><img src="docs/images/divider-wave.png" width="100%" alt="" /></p>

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
      <img src="docs/images/water-3d.png" alt="3D Water Faraday Standing Waves" />
      <br /><sub><b>3D Water (Faraday)</b> · Live deforming specular surface mesh</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/color-themes.png" alt="9 Cymatics Color Themes & Solid Picker" />
      <br /><sub><b>9 Color Themes</b> · Solid, Cyan, Rainbow, Fire, Earth, Gold, Ripples, Split, Comet</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/chakras-lotus.png" alt="7 Chakras Centered Lotus & Breath Guide" />
      <br /><sub><b>7 Chakras</b> · Centered lotus yantra, 4s/6s breath ring &amp; procedural ambience</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/learn-guides.png" alt="Learn Interactive Guides Modal" />
      <br /><sub><b>Learn Modal</b> · 6 bilingual guides with one-click live launch</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/cheops-117hz.png" alt="Great Pyramid of Cheops" />
      <br /><sub><b>Great Pyramid of Cheops</b> · 3D FDTD chamber waves &amp; Inner Orb</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/giza-plateau.png" alt="Giza Plateau" />
      <br /><sub><b>Giza Plateau</b> · All 3 Pyramids + scroll zoom out</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/gobekli-tepe.png" alt="Gobekli Tepe Enclosure D" />
      <br /><sub><b>Göbekli Tepe (Enclosure D)</b> · 12 T-Pillars + FDTD cavity excitation</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/tasti-morph.png" alt="Keys & Morph Dock" />
      <br /><sub><b>Keys &amp; Morph</b> · Scale keys, (m, n) Mode Pad &amp; Auto-Sweep</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/music-grid.png" alt="4-Orb Music Grid" />
      <br /><sub><b>2×2 Orbs Grid (Music &amp; Freqs)</b> · Sub/Fund · Melody/Partial 2 · Harmony · Highs</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/fonti-sources.png" alt="Multi-Source Citations Modal" />
      <br /><sub><b>Multi-Link Sources Modal</b> · Labeled study citations &amp; direct links</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/sand-table.png" alt="Kinetic Sand Table Heightfield" />
      <br /><sub><b>Kinetic Sand Table</b> · Swept segment capsule `960×960` heightfield</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/sand-table-led.png" alt="Sand Table Sound Ripple and Rim LED" />
      <br /><sub><b>Sand Table Rim LEDs</b> · Sound Ripple, dual-color picker, MP3 Seek &amp; 12 LED themes</sub>
    </td>
  </tr>
</table>

> Smooth 30 FPS `.mp4` 9-scene promo (`20.4 s`): [`docs/images/preview-morph.mp4`](docs/images/preview-morph.mp4) (`preview-morph.gif` at `14 FPS`, 9 scenes).

---

## Core Architecture

### 1. Adaptive Music -> Orbs & Chladni Plates (`audioEngine.ts`)
`src/audio/audioEngine.ts` combines **Float32 K-weighted FFT (`8192/16384`)**, **time-domain YIN fundamental pitch tracking (`50–950 Hz`)**, **Spectral Flux onset detection (up to `9.5 kHz`)**, and **per-band rolling AGC peak normalization** (`Sub`, `Melody`, `Low-Mid`, `High-Mid`, `High` + real `dBFS / LUFS` meter) so both soft `-35 LUFS` classical tracks and `-6 LUFS` mixes drive smooth zero-jitter visual response without bass earthquakes:
- **Dominant Melody Pitch** (YIN pitch lock + parabolic FFT peak refinement)
- **Secondary Harmonic Peak** (harmony / chords)
- **Sub-Bass & Kick Onset Detector** (`28–125 Hz`)
- **High-Frequency Energy** (`1.8–9.5 kHz`)

Switch between **1 Unified Orb**, **4 Split Orbs** (`2x2 Grid` with top-right per-band isolation: `All (4)`, `Sub Only`, `Melody`, `Harmony`, `Highs`), **Circular / Square Chladni Plates** (`Aluminum`, `Fluid`, or `3D Water`), style particles via **9 Color Themes + custom hex Picker**, capture instant **`PNG`** snapshots, record HD **16 Mbps VP9 WebM** clips with synced audio (`Record`, including isolated Microphone and `Sand Table`), or jump into **Mysteries** while your song keeps playing cleanly at native `1.0×` speed/pitch in the floating **Mini-Player** (without distracting `▶ Hz` preset play buttons when music is active).

### 2. Acoustic Instruments, Scales, Keys & Chakras (`musicTheory.ts` + `chakras.ts`)
- **9 Synthesized Instruments** (`pure` sine by default, `bowl`, `tanpura`, `handpan`, `bansuri`, `piano`, `koto`, `synth`, `pluck`) with click-free `10–18 ms` voice/convolver transitions and real oscillator shutdown timers; changing timbre drives real instrument partials into both the Top-Left HUD and **4 Orbs Grid** in `Freqs`.
- **7 Chakra Presets (`chakras.ts`)**: `396–963 Hz` Solfeggio cards with click-to-play / re-click-to-mute toggle, optional `Om 136 Hz`, deterministic `0.1 Hz (4s/6s)` breath ring↔Orb sync, centered lotus overlay, `Reverb` toggle, `Volume` slider, timer (`3m / 5m / 10m`), and 7 ambient generators.
- **IT / EN Switch**, **A4 = 440 Hz / 432 Hz** (applied to `Freqs`/Synth while MP3s keep native pitch/speed), 10 quantized **`Scales`** (`Hirajoshi`, `Raga Bhairav`, `Raga Yaman`, `Pentatonic`, `Solfeggio`, etc.), continuous `20–2000 Hz` slider, `Auto Sweep` (`20–2000 Hz`, zero hysteresis), global `Volume` slider, and playable keyboard keys (`A`–`K`).

### 3. Unified Visuals, Shapes, Tools Studio, Learn & Mysteries (`45 Presets`)
- **Dedicated `Visuals & 3D Physics` Panel (`bottom-right`)**: Unified across all 4 Orbs modes (`Freqs`, `Mysteries`, `Music`, `Chakras`) for adjusting **Grains** (`18k / 48k / 76k / 110k`), **3D Physics Quality** (`Auto / Low / Med 32³ / High 48³`), **Speaker Pos** (`Center / Edge / Stereo` where physically active), **3D Sphere Section** (`Whole / Half / 2D Slice` + `Z`), **Mirror**, **Orbit** (auto-locked to `Still` on 2D plates), **Inner Orb**, and **Wireframe**.
- **Bottom-Right `Shapes`, `1/4 Orbs` & `Tools Studio`**: Base 3D/2D containers (`Sphere`, `Cube`, `Cylinder`, `Pyramid`, `Torus`, `Merkaba`, `Circular / Square Chladni Plate` with **Aluminum / Fluid / 3D Water**), **custom `.glb / .gltf` 3D upload** (`48³` voxelization & Draco compression toast), plus the dedicated **`Tools Studio →`** catalog housing isolated standalone workspaces (`Kinetic Sand Table`).
- **`Mysteries` (45 Presets)**: Ancient archaeoacoustic structures (`Cheops`, `Khafre · Malanga SAR`, `Giza Plateau`, `Bent & Red Pyramids`, `Djoser`, `Göbekli Tepe`, `Newgrange`, `Ħal Saflieni Hypogeum`, `Chavín de Huántar`, `Epidaurus`, `Hagia Sophia`, `Pisa Baptistery`, `Gol Gumbaz`, `Kukulcán`, `Pantheon`, `Stonehenge`), **12 Molecules octave-folded from measured IR/Raman spectra ($\text{cm}^{-1}$)**, Earth/Physics references, and Brainwaves — plus full portable **`Admin` preset sharing via URL `#hash` (`cm=`)**.
- **Context-Aware `Sources` / `Info`, `Learn` & Update Shield**: **`Sources`** (`Fonti` in IT) displays only inside `Mysteries` and `Chakras` with labeled multi-study citations; inside `Tools Studio` it turns into **`Info`**. **`Learn`** (`Impara`) includes 6 bilingual guides (`learnGuides.ts`), and an amber **Shield** alerts users when a newer GitHub release is available.

<p align="center"><img src="docs/images/divider-wave.png" width="100%" alt="" /></p>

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
| Switch Aluminum / Fluid / 3D Water | Bottom-right `Shapes` drawer |
| Open Kinetic Sand Table | Click `Tools Studio →` in the bottom-left bar |
| Toggle Chakra sound on/off | Click any Chakra card · Re-click active card to mute |
| Adjust Grains / FDTD Quality / Mirror | Bottom-right `Visuals & 3D Physics` icon (Orbs modes) |
| Export PNG or record WebM | Top-right `PNG` · `Record` buttons |
| Play scale notes | Open `Keys & Morph` and press `A`–`K` |

<p align="center"><img src="docs/images/divider-wave.png" width="100%" alt="" /></p>

## Project Structure

```text
src/
├── audio/
│   ├── audioEngine.ts       # Web Audio synth, YIN + Spectral Flux + AGC, monument Convolver IRs, Chakra ambience
│   ├── chakras.ts           # 7 Solfeggio Chakra definitions, petal counts & breath/ambient defaults
│   ├── learnGuides.ts       # 6 bilingual interactive guides for the Learn / Impara modal
│   ├── musicTheory.ts       # 440/432 Hz tuning, scales, 45 Mysteries catalog
│   └── mysterySources.ts    # Multi-study citations, labeled external DOIs/URLs & physical notes
├── components/
│   ├── ChakraOverlay.tsx    # Centered Chakra radial aura, lotus yantra Canvas 2D & 4s/6s breath ring
│   ├── IntroParticles.tsx   # Canvas 2D magnetic particle wordmark intro & space dust backdrop
│   ├── PlaygroundUI.tsx     # 4-corner HUD, Chakra dock, Tools Studio modal, Color Themes, Learn, Sources & Info
│   ├── SandTableCanvas.tsx  # 960×960 Float32 heightfield kinetic dish, slope shading & 24 perimeter Rim LEDs
│   └── SandTableUI.tsx      # Dedicated Sand Table pattern, Rim lighting & playback controls
├── engine/
│   ├── CymaticsCanvas.tsx   # Three.js renderer, auto-FPS quality tiering, 2x2 grid, 16 Mbps WebM & PNG capture
│   ├── chladniPhysics.ts    # Exact Kirchhoff circular R_{mn}(r) & D4 center-clamped square eigenmodes
│   ├── fboGuard.ts          # WebGL2 float-RT probing & FRAMEBUFFER_COMPLETE safety checks
│   ├── plateWave2d.ts       # WebGL2 256x256 2D radial Wave PDE ping-pong tank for Music plates
│   ├── particleSimFbo.ts    # WebGL2 Ping-Pong position/velocity FBO particle physics simulator
│   ├── sandTableMath.ts     # Two-tone 8 ratios, Sound ripple, Rose curves & 12 Rim LED palettes
│   ├── waveFieldFdtd.ts     # WebGL2 3D FDTD wave equation ping-pong GPU solver (32³ / 48³)
│   ├── cymaticsShaders.ts   # GLSL standing waves, Bessel CymaScope fluid, 3D Water Faraday & SDF clamping
│   └── meshSampler.ts       # Parametric volumes, ancient archaeoacoustic structures & GLB voxel/SDF loader
├── i18n/translations.ts     # Full IT / EN dictionary
└── types/cymatics.ts        # App state, ColorTheme, QualityPreset, PlateMedium & preset types
```

<p align="center"><img src="docs/images/divider-wave.png" width="100%" alt="" /></p>

## License

Released under the **[PolyForm Noncommercial License 1.0.0](LICENSE)** (`Copyright (c) 2026 WhiteRabbit-74`).

- **Free for non-commercial use (with attribution)**: personal study, experiments, teaching, and hobby projects must keep the attribution notice to **WhiteRabbit-74**.
- **No commercial use without permission**: any commercial product or monetization requires prior written consent from the author via [GitHub (`WhiteRabbit-74/Cymatihz`)](https://github.com/WhiteRabbit-74/Cymatihz).
