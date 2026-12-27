<div align="center">

# CYMATIHZ ORBS

### Cimatica 3D GPU in Tempo Reale, Acustica dei Monumenti & Geometrie Reattive alla Musica

[English](README.md) · **Italiano**

[![Licenza: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/Licenza-PolyForm%20Noncommercial%201.0.0-white.svg?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-white.svg?style=flat-square)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/WebGL-Three.js-white.svg?style=flat-square)](https://threejs.org/)
[![Web Audio API](https://img.shields.io/badge/Audio-Web%20Audio%20API-white.svg?style=flat-square)](#)

<br />

![Preview Animata Cymatihz Orbs](docs/images/preview-morph.gif)

*Intro interattiva magnetica a particelle Canvas 2D (0 ms di attesa all'avvio) e simulatore WebGL2 da 18.000 a 110.000 grani con solver d'onda 3D FDTD (32³ / 48³), modi fisici di Kirchhoff-Love e onde fluide di Bessel CymaScope: frequenze pure, strumenti acustici, canzoni intere e architetture antiche.*

</div>

---

## Cos'è

**Cymatihz Orbs** è un playground open-source di cimatica 3D e 2D nel browser, costruito con **React**, **TypeScript**, **Three.js (shader GLSL + solver FDTD / FBO WebGL2)** e **Web Audio API**.

- **Intro Magnetica a Particelle (`IntroParticles.tsx`)**: si apre istantaneamente a 60 FPS su nero puro con polvere spaziale e scritta **`CYMATIHZ ORBS`** disegnata interamente da particelle senza cornici; passando col cursore si disperdono per poi ricomporsi magneticamente prima di avviare il motore 3D.
- **Onde Stazionarie, Solver FDTD & Simulatore Particellare FBO**: a audio spento i grani restano fermi sui nodi ($W(p) \approx 0$). Con audio, tasti o musica, un **simulatore WebGL2 Ping-Pong (`ParticleSimFbo`)** accoppiato al **solver 3D FDTD (`32³` o `48³`)** e al **Signed Distance Field (`.glb` SDF)** propaga onde che rimbalzano su pareti, pilastri, pozzi e gradoni.
- **Piastre Cimatiche Circolari & Quadrate (`chladniPhysics.ts` + `plateWave2d.ts`)**:
  - **Alluminio (Kirchhoff)**: automodi esatti a bordo libero $R_{mn}(r)\cos(m\theta)$ (`Q = 38`) e modi D4 Rayleigh-Ritz per piastra quadrata, accoppiati in `Music` con un **Wave PDE 2D radiale `256×256`**.
  - **Fluido (CymaScope)**: onde capillari/Faraday con funzioni di **Bessel $J_0 / J_m(kr)\cos(m\theta)$**, selezionabile in alto a destra sulla piastra circolare.
- **Acustica Reale per Monumento (`ConvolverNode`)**: ogni monumento carica una risposta all'impulso dedicata (Cheope `~1.9 s`, Pantheon `4.2 s`, Piramide Rossa `2.72 s`, Stonehenge `~0.68 s`, `91` gradini di Kukulcán con chirp di Bragg, Hagia Sophia `6.5 s`, Battistero di Pisa `7.2 s`, `11` echi di Gol Gumbaz, gallerie di Chavín e filtro a `500 Hz` di Epidauro).
- **Player Musicale Persistente tra le Schede**: carica un **MP3 / WAV / OGG / FLAC**, Demo o Microfono in `Music` e poi esplora liberamente `Mysteries` — un **Mini-Player** in basso tiene viva la canzone dentro qualsiasi monumento scelto.

---

## Galleria

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/hero-orb.png" alt="Sphere Orb" />
      <br /><sub><b>Sphere (Orb)</b> · Nuvola 3D a onde stazionarie</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/cymatics-plate.png" alt="Piastra Cimatica Circolare Kirchhoff e Musica" />
      <br /><sub><b>Piastra Cimatica Circolare</b> · Alluminio (Kirchhoff) &amp; Fluido (CymaScope)</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/cheops-117hz.png" alt="Piramide di Cheope" />
      <br /><sub><b>Cheope (117 Hz)</b> · Orb nella Camera del Re + onde lungo il pozzo inferiore</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/giza-plateau.png" alt="Piana di Giza" />
      <br /><sub><b>Piana di Giza</b> · Tutte e 3 le Piramidi + Zoom con rotella</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/gobekli-tepe.png" alt="Gobekli Tepe Recinto D" />
      <br /><sub><b>Göbekli Tepe (Recinto D · 69 Hz)</b> · 12 pilastri a T + Monoliti centrali</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/tasti-morph.png" alt="Tasti & Morph Dock" />
      <br /><sub><b>Tasti & Morph</b> · Tastiera suonabile + Auto-Sweep</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/music-grid.png" alt="Griglia 4 Orbs Musica" />
      <br /><sub><b>Griglia 2×2 (4 Orbs)</b> · Sub/Kick · Melodia · Armonia · Alti</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/fonti-sources.png" alt="Modal Fonti & Studi" />
      <br /><sub><b>Modal Fonti &amp; Studi</b> · Tutte le 45 ricerche con link diretti <code>Fonte ↗</code></sub>
    </td>
  </tr>
</table>

> Video `.mp4` della trasformazione tra frequenze: [`docs/images/preview-morph.mp4`](docs/images/preview-morph.mp4).

---

## Funzionalità Principali

### 1. Estrazione Musicale Adattiva con AGC Multi-Banda (`audioEngine.ts`)
`src/audio/audioEngine.ts` integra **Pitch Tracking YIN nel dominio del tempo (`50–950 Hz`)**, **Spectral Flux onset detector** e **normalizzazione dinamica AGC per banda** (`Sub`, `Melodia`, `Armonia`, `Alti`), così sia brani ambient/classici a basso volume sia mix moderni sfruttano l'intera escursione `[0..1]` in modo coerente con `Sensibilità`:
- **Melodia / Pitch dominante** (aggancio YIN + picco parabolico)
- **Armonia / Picco secondario**
- **Sub-Bass & Kick detector** (`28–125 Hz`)
- **Alti / Brillio** (`1.8–9.5 kHz`)

Passa tra **1 Orb Unito**, **4 Orbs Divisi** (Griglia 2×2 con filtri banda in alto a destra senza collisioni: `Tutti (4)`, `Solo Bassi`, `Melodia`, `Armonia`, `Alti`), **Piastra Cimatica Circolare (`Alluminio` o `Fluido`) / Quadrata**, registra video **WebM VP9 HD a 16 Mbps** (`Record`), oppure entra in **Mysteries** con il brano sempre attivo nel **Mini-Player** (anche con pitch shift reale **A4 = 432 Hz**).

### 2. Strumenti, Scale & Tasti (`Tasti & Morph`)
- **9 Strumenti sintetizzati** (`pure` onda pura di default, `bowl`, `tanpura`, `handpan`, `bansuri`, `piano`, `koto`, `synth`, `pluck`): il timbro invia i rapporti armonici reali allo shader modificando Orb e Piastra.
- **Switch IT / EN**, **A4 = 440 Hz / 432 Hz**, 10 scale, slider continuo, `Auto Sweep` (partenza da `20 Hz`) e tasti suonabili (`A`–`K`).

### 3. Pannello Visuale Unificato, Forme & Catalogo `Mysteries` (45 Preset)
- **Pannello `Visuale & Fisica 3D` unificato (in basso a destra)**: accessibile allo stesso modo in `Freqs`, `Mysteries` e `Music` per regolare **Grani** (`18k / 48k / 76k / 110k`), **Qualità Fisica 3D** (`Auto / Low / Med 32³ / High 48³`), **Specchio**, **Orbita**, **Inner Orb** e **Wireframe**.
- **Menu Forme**: forme geometriche base (`Sphere`, `Cube`, `Cylinder`, `Pyramid`, `Torus`, `Merkaba`, `Piastra Cerchio / Quadrata`) + caricamento **modello 3D `.glb / .gltf`** con voxelizzazione/SDF 3D automatica.
- **`Mysteries` (45 Preset)**: catalogazione completa di strutture archeoacustiche (`Cheope`, `Chefren · Studio di Malanga SAR`, `Piana di Giza`, `Romboidale`, `Rossa`, `Djoser`, `Göbekli Tepe`, `Newgrange`, `Ipogeo di Malta`, `Chavín de Huántar`, `Epidauro`, `Santa Sofia`, `Battistero di Pisa`, `Gol Gumbaz`, `Kukulcán`, `Pantheon`, `Stonehenge`), **12 Molecole da picchi reali IR/Raman ($\text{cm}^{-1}$ ÷ ottave)**, Fisica e Onde Cerebrali.
- **Modal `Fonti` con link diretti, `Admin` & Scudo Aggiornamenti**: clicca **`Fonti`** per consultare gli studi e aprire direttamente **`Fonte ↗`**, usa **`Admin`** per preset JSON personalizzati, e ricevi un avviso discreto (scudo arancione in alto a destra) se su GitHub è uscita una versione più recente.

---

## Avvio Rapido

```bash
git clone https://github.com/WhiteRabbit-74/Cymatihz.git
cd Cymatihz
npm install
npm run dev
```

Apri `http://localhost:5173/` nel browser.

### Controlli
| Azione | Controllo |
| :--- | :--- |
| Interagisci con l'Intro magnetica | Passa il mouse su `CYMATIHZ ORBS` · Clicca o premi `Invio` |
| Ruota / Zooma vista 3D | Click e trascina · Rotella mouse / trackpad |
| Piega frequenza continua | `Shift` + trascinamento orizzontale (in modalità `Freqs`) |
| Carica canzone o modello 3D | Trascina `.mp3 / .wav / .glb` direttamente sulla finestra |
| Regola Grani / Qualità FDTD / Specchio | Icona `Visuale & Fisica 3D` in basso a destra (in tutte le modalità) |
| Suona le note della scala | Apri `Tasti & Morph` e usa i tasti `A`–`K` |

---

## Struttura del Progetto

```text
src/
├── audio/
│   ├── audioEngine.ts       # Synth Web Audio, YIN + Spectral Flux + AGC, Impulse Response monumenti
│   ├── musicTheory.ts       # Accordatura 440/432 Hz, scale e catalogo 45 Mysteries
│   └── mysterySources.ts    # Riferimenti scientifici, DOI/URL diretti e note fisiche dei 45 preset
├── components/
│   ├── IntroParticles.tsx   # Intro Canvas 2D con scritta magnetica a particelle e sfondo spaziale
│   └── PlaygroundUI.tsx     # HUD minimal, stack contesto in alto a destra, pannello Visuale, Fonti & Update
├── engine/
│   ├── CymaticsCanvas.tsx   # Renderer Three.js, tier FPS auto, griglia 2x2 e Record WebM HD (16 Mbps)
│   ├── chladniPhysics.ts    # Automodi circolari Kirchhoff R_{mn}(r) e quadrati Rayleigh-Ritz D4
│   ├── plateWave2d.ts       # Solver GPU 2D Wave PDE radial-wave 256x256 per piastre musicali
│   ├── particleSimFbo.ts    # Simulatore particellare Ping-Pong GPU WebGL2 (posizione + velocità)
│   ├── waveFieldFdtd.ts     # Solver GPU 3D FDTD WebGL2 ping-pong (32³ / 48³)
│   ├── cymaticsShaders.ts   # Shader GLSL onde stazionarie, fluido CymaScope Bessel e containment SDF
│   └── meshSampler.ts       # Volumi parametrici, monumenti antichi e voxelizer/SDF per .glb
├── i18n/translations.ts     # Dizionario completo IT / EN
└── types/cymatics.ts        # Tipi TypeScript per stato, QualityPreset, PlateMedium e preset
```

---

## Licenza

Distribuito sotto **[PolyForm Noncommercial License 1.0.0](LICENSE)** (`Copyright (c) 2026 WhiteRabbit-74`).

- **Uso gratuito consentito (con attribuzione)**: studio personale, sperimentazione, didattica e progetti hobbistici non commerciali, mantenendo l'attribuzione a **WhiteRabbit-74**.
- **Uso commerciale vietato senza consenso**: qualsiasi uso commerciale o a scopo di lucro richiede autorizzazione scritta dell'autore tramite [GitHub (`WhiteRabbit-74/Cymatihz`)](https://github.com/WhiteRabbit-74/Cymatihz).
