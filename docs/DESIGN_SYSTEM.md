# Psymatic Orbs — Design System & Continuity Guide

This document defines the **visual language, UX layout rules, shader invariants, and code conventions** so every future update stays cohesive and nothing gets accidentally broken or buried.

---

## 1. Visual & Color Palette

| Token | Value | Usage |
| :--- | :--- | :--- |
| Canvas Background | `#000000` | Pure black void behind all 3D particles & plates |
| Primary Sand Grains | `rgb(0.88..1.0, 0.90..1.0, 0.95..1.0)` | Monochrome silver/white additive particles |
| Structure Wireframe | `#ffffff` at `0.12–0.24` opacity | Outer shape & monument wireframe guides |
| Accent Chamber Wireframe | `#aec8ff` at `0.36` opacity | Internal chambers, corridors, twin monoliths |
| Glass Drawers | `rgba(8, 8, 10, 0.86)` + `blur(18px)` | Floating UI drawers & modals |
| Panel Borders | `rgba(255, 255, 255, 0.14)` | Crisp subtle hairline outlines |
| Active Chip | `rgba(255, 255, 255, 0.92)` on `#000` text | Selected controls |
| Evidence: Measured | `rgba(130, 235, 175, 0.85)` | Real measured archaeoacoustic peaks |
| Evidence: Physics | `rgba(145, 200, 255, 0.85)` | Physical/biological rhythms |
| Evidence: Symbolic | `rgba(255, 255, 255, 0.45)` | Artistic/molar-mass/octave mappings |

**Typography**
- Display / Headers: `'Gowun Batang', Georgia, serif` (`.font-serif-display`)
- UI Controls / Body: `'Hanken Grotesk', system-ui, sans-serif`

---

## 2. UI Layout & Drawer Continuity Rules

1. **4-Corner Minimalist HUD**:
   - **Top-Left**: Active Frequency / Preset / Live Song Readout + Energy Mini-Bars.
   - **Top-Right**: `IT / EN` Switch · `Admin` · `A4 = 440/432 Hz` · `Record` · `Sound on/Muted`.
   - **Bottom-Left**: Mode (`Freqs` / `Mysteries` / `Music`) · Options (`...`) · `Roll the dice` · `Tasti & Morph`.
   - **Bottom-Right**: `Top Cimatica` · `Shapes` · `Camera Angle` · `1 Orb / 4 Orbs` · `Full / Square` · `Lock` · `Share`.
   - **Auto-Fade**: Controls fade out after `4.5s` of inactivity whenever no drawer or keyboard dock is open.
   - **No custom cursor dot**: Always use native OS `grab` / `grabbing` cursor on canvas.

2. **Never Bury Controls Below Long Lists**:
   - Any drawer with a long list (like `Mysteries` or `Music`) **must** group controls cleanly into **sub-tabs** or **numbered card sections**:
     - `Music`: `1. Audio Source` → `2. Cymatics View & Plate` → `3. Frequency Analysis & Sensitivity`.
     - `Mysteries`: Sub-tabs **`Catalog & Search`** vs **`Grains, Mirror & Orbit`** (so visual controls are always 1 click away).

3. **Full Bilingual Parity (`IT` & `EN`)**:
   - All new UI labels, shapes, camera angles, evidence badges, and presets must be added to `src/i18n/translations.ts` in **both** `it` and `en`.

---

## 3. WebGL / GLSL Shader & Containment Invariants

1. **Strict Shape Containment**:
   - Every container `uShapeType` (`0..18`) in `src/engine/CymaticsCanvas.tsx` (`SHAPE_TO_INDEX`) **must** have a matching analytical branch in `clampToContainer(vec3 p, int shapeType)` inside `src/engine/cymaticsShaders.ts`.
   - `clampToContainer` is called after **every** gradient projection iteration and after final high-frequency shimmer so particles **never escape** container walls.
2. **Inner Resonant Orb**:
   - `innerOrbPoints` runs with `uShapeType = 0` (`sphere`) and is positioned/scaled strictly inside each Level-2 structure's chamber via `getInnerOrbTransform(shape)` in `src/engine/meshSampler.ts`.
3. **Timbre → Visual Overtones**:
   - When `chord === 'Single'`, `getInstrumentVisualOvertones(freq, instrument)` feeds each instrument's physical partial ratios & weights into `uFreqs` / `uWeights` so switching instruments visibly reshapes the standing-wave geometry.

---

## 4. Local Private Notes Folder

- `FILE DI TESTO/` at repository root is explicitly ignored in `.gitignore` for personal notes, drafts, and local text files that should **never** be committed to Git.
