<div align="center">

![Banner Cymatihz Orbs](docs/images/banner-hero.png)

# CYMATIHZ ORBS

### Cimatica 3D GPU in Tempo Reale, Acustica dei Monumenti, Sand Table Cinetica & Geometrie Reattive alla Musica

[English](README.md) · **Italiano**

[![Licenza: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/Licenza-PolyForm%20Noncommercial%201.0.0-white.svg?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-white.svg?style=flat-square)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/WebGL-Three.js-white.svg?style=flat-square)](https://threejs.org/)
[![Web Audio API](https://img.shields.io/badge/Audio-Web%20Audio%20API-white.svg?style=flat-square)](#)

<br />

![Preview Animata Cymatihz Orbs](docs/images/preview-morph.gif)

*Intro interattiva magnetica a particelle Canvas 2D, simulatore WebGL2 da `18k` a `110k` grani con solver d'onda 3D FDTD (`32³ / 48³`), piastre Kirchhoff-Love in alluminio, fluido Bessel CymaScope, acqua 3D Faraday, modalità 7 Chakra e Sand Table Cinetica con heightfield continuo `960×960` e LED perimetrali.*

</div>

<p align="center"><img src="docs/images/divider-wave.png" width="100%" alt="" /></p>

## Cos'è

**Cymatihz Orbs** è un playground open-source di cimatica 3D e 2D nel browser, costruito con **React**, **TypeScript**, **Three.js (shader GLSL + solver FDTD / FBO WebGL2)** e **Web Audio API**.

- **Intro Magnetica a Particelle (`IntroParticles.tsx`)**: si apre istantaneamente a 60 FPS su nero puro con polvere spaziale e scritta **`CYMATIHZ ORBS`** disegnata interamente da particelle senza cornici; passando col cursore si disperdono per poi ricomporsi magneticamente prima di avviare il motore 3D.
- **Onde Stazionarie, Armoniche Sferiche, Solver FDTD & Protezione GPU (`fboGuard.ts`)**: ad audio spento i grani si posano sui nodi reali ($W(p) \approx 0$). La **`Sfera (Orb)`** risolve autofunzioni acustiche sferiche di cavità rigida $j_\ell(x_{n\ell} r) Y_{\ell m}(\theta, \varphi)$ ($j_\ell'(x)=0$, $a=0.7785\text{ m}$), con **`Sezione Sfera 3D`** (`Intera / Metà / Fetta 2D` + taglio `Z`). **`Bassa`** avvia subito il rendering analitico veloce (`USE_SIM_FBO = 0`), mentre **`Media 32³`** e **`Alta 48³`** attivano il **simulatore WebGL2 Ping-Pong (`ParticleSimFbo`, 2–3 substep)** con **solver 3D FDTD (`78%` dominante in solidi/monumenti, guidato da `Altoparlante`: `Centro / Bordo / Stereo`)** e **Signed Distance Field (`48³` voxel / `.glb` SDF con rilevamento Draco)** dentro pareti, pilastri e pozzi. Cache `ShaderMaterial` per forma e calcolo ottimizzato a singolo modo primario eliminano i blocchi DX11 a freddo; ogni FBO è verificato con `FRAMEBUFFER_COMPLETE` (`fboGuard.ts`).
- **Piastre Cimatiche a 3 Mezzi (`chladniPhysics.ts` + `plateWave2d.ts` + `water3d`)**: selezionabili nel cassetto **`Forme e Piastre`** in basso a destra:
  - **Alluminio (Kirchhoff)**: automodi circolari esatti a bordo libero $R_{mn}(r)\cos(m\theta)$ (`Q = 20`), con **Pad diretto modi propri `(m, n)` e `Aggancia a Risonanza`** (modi di dipolo $m=1$ attivi su `Bordo / Stereo`, nascosti al `Centro`) e figure di Chladni classiche su piastra quadrata fissata al centro ($\cos(n\pi x)\cos(m\pi y) \pm \cos(m\pi x)\cos(n\pi y)$).
  - **Fluido (CymaScope)**: relazione di dispersione capillare-gravitazionale reale di Faraday $(gk + \frac{\sigma}{\rho}k^3)\tanh(kh) = (\pi f)^2$ su **Bessel $J_0 / J_m(kr)\cos(m\theta)$** (con estensione asintotica di Hankel oltre `x=30`, zero lobi forzati `3..7`) accoppiata in `Frequenze`, `Musica` e `Chakra` (`Med/Alta`) al **Wave PDE 2D `256×256`** guidato da `Altoparlante`.
  - **Acqua 3D (Faraday)**: piatto d'acqua scura speculare racchiuso da un bordo metallico, con normali vertex/fragment C2 Catmull-Rom sincronizzate, anti-aliasing speculare NDF (Tokuyoshi–Kaplanyan), rifrazione di Snell, caustiche continue e increspature `256×256`.
- **Modalità 7 Chakra (`chakras.ts` + `ChakraOverlay.tsx`)**: 4ª scheda in basso a sinistra con le 7 frequenze Solfeggio `396–963 Hz` (click per suonare, ri-click per silenziare), `Om 136 Hz`, loto yantra centrato, respiro deterministico **`0.1 Hz (4s / 6s)`** sincronizzato anello↔Orb, toggle **`Riverbero`** e slider **`Volume`** nella barra flottante, timer `3m / 5m / 10m` e 7 sottofondi procedurali Web Audio (`Oceano`, `Ruscello`, `Fuoco`, `Prato`, `Campana`, `Spazio`, `Tambura`).
- **Sand Table Cinetica (`Tools Studio` · `SandTableCanvas.tsx`)**: heightfield continuo `960×960` `Float32Array` con carving a capsula di segmento (solchi intrecciati nitidi anche a `120` giri con micro-grana silicea), modalità `Curva 2 Toni` (`8` rapporti `π`, `φ`, `e`, `√2`, `3:2`, `5:4`, `22:7`, `355:113`), `Onda Sonora` (`110–1760 Hz`), `Rosa`, `24` LED perimetrali in `12` temi, **`Bicolore` con 2 Color Picker indipendenti**, **`Sync Audio Live`** (con `Play/Pausa` + barra `Seek` MP3), velocità (`0.25×`–`16×`), `Spiana sabbia` (fermo in pausa), `Finisci subito`, **`Registra`** ed export `PNG`.
- **Acustica Reale per Monumento & Mini-Player Persistente**: ogni monumento carica la propria risposta all'impulso (`ConvolverNode`) mentre il Mini-Player mantiene viva la musica caricata (**MP3 / WAV / OGG / FLAC**, Demo o Microfono) mentre esplori `Misteri` (senza interrompere l'audio attivo).

<p align="center"><img src="docs/images/divider-wave.png" width="100%" alt="" /></p>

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
      <img src="docs/images/water-3d.png" alt="Acqua 3D Faraday" />
      <br /><sub><b>Acqua 3D (Faraday)</b> · Superficie fluida 3D speculare reattiva</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/color-themes.png" alt="9 Temi Colore Cimatica" />
      <br /><sub><b>9 Temi Colore</b> · Solido, Ciano, Arcobaleno, Fuoco, Terra, Oro, Onde, Split, Cometa</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/chakras-lotus.png" alt="7 Chakra Loto Centrato e Respiro" />
      <br /><sub><b>7 Chakra</b> · Loto centrato, respiro 4s/6s e sottofondo procedurale</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/learn-guides.png" alt="Modal Impara Guide" />
      <br /><sub><b>Modal Impara</b> · 6 guide bilingue con lancio diretto nelle modalità</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/cheops-117hz.png" alt="Piramide di Cheope" />
      <br /><sub><b>Piramide di Cheope</b> · Onde FDTD 3D in camera &amp; Inner Orb</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/giza-plateau.png" alt="Piana di Giza" />
      <br /><sub><b>Piana di Giza</b> · Tutte e 3 le Piramidi + Zoom con rotella</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/gobekli-tepe.png" alt="Gobekli Tepe Recinto D" />
      <br /><sub><b>Göbekli Tepe (Recinto D)</b> · 12 pilastri a T + eccitazione FDTD in cavità</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/tasti-morph.png" alt="Tasti & Morph Dock" />
      <br /><sub><b>Tasti &amp; Morph</b> · Tastiera suonabile, Pad modi (m, n) &amp; Auto-Sweep</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/music-grid.png" alt="Griglia 4 Orbs Musica" />
      <br /><sub><b>Griglia 2×2 (Musica &amp; Freqs)</b> · Sub/Fond. · Melodia/Parz. 2 · Armonia · Alti</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/fonti-sources.png" alt="Modal Fonti Multi-Link" />
      <br /><sub><b>Modal Fonti Multi-Link</b> · Studi descritti riga per riga con link diretti <code>Fonte ↗</code></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/sand-table.png" alt="Sand Table Cinetica Heightfield" />
      <br /><sub><b>Sand Table Cinetica</b> · Heightfield `960×960` a capsula di segmento</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/sand-table-led.png" alt="Sand Table Onda Sonora con LED perimetrali" />
      <br /><sub><b>Sand Table Rim LED</b> · Onda Sonora, doppio picker colore, Seek MP3 &amp; 12 temi LED</sub>
    </td>
  </tr>
</table>

> Video promo `.mp4` fluido a 30 FPS a 9 scene (`20.4 s`): [`docs/images/preview-morph.mp4`](docs/images/preview-morph.mp4) (`preview-morph.gif` a `14 FPS`, 9 scene).

---

## Funzionalità Principali

### 1. Estrazione Musicale Adattiva con AGC Multi-Banda (`audioEngine.ts`)
`src/audio/audioEngine.ts` integra **FFT K-weighted Float32 (`8192/16384`)**, **Pitch Tracking YIN nel dominio del tempo (`50–950 Hz`)**, **Spectral Flux onset detector (fino a `9.5 kHz`)** e **normalizzazione dinamica AGC per banda** (`Sub`, `Melodia`, `Armonia`, `Alti` + meter reale `dBFS / LUFS`), così sia passaggi acustici quieti (`-35 LUFS`) sia brani moderni saturi (`-6 LUFS`) guidano una risposta visiva fluida senza terremoti ai bassi:
- **Melodia / Pitch dominante** (aggancio YIN + picco parabolico)
- **Armonia / Picco secondario**
- **Sub-Bass & Kick detector** (`28–125 Hz`)
- **Alti / Brillio** (`1.8–9.5 kHz`)

Passa tra **1 Orb Unito**, **4 Orbs Divisi** (Griglia 2×2 con filtri banda in alto a destra senza collisioni: `Tutti (4)`, `Solo Bassi`, `Melodia`, `Armonia`, `Alti`), **Piastra Cimatica Circolare (`Alluminio`, `Fluido` o `Acqua 3D`) / Quadrata**, **9 Temi Colore + Picker**, scatta istantanee **`PNG`**, registra video **WebM VP9 HD a 16 Mbps** (`Registra`, incluso Microfono isolato e `Sand Table`), oppure entra in **Misteri** con il brano sempre attivo nel **Mini-Player** a velocità/intonazione `1.0×` native (senza bottoni `▶ Hz` che possano fermare la musica).

### 2. Strumenti, Scale, Tasti & Chakra (`musicTheory.ts` + `chakras.ts`)
- **9 Strumenti sintetizzati** (`pure` onda pura di default, `bowl`, `tanpura`, `handpan`, `bansuri`, `piano`, `koto`, `synth`, `pluck`) con rampe anti-click (`10–18 ms`) su cambio nota/convolver e spegnimento reale oscillatori inattivi: i rapporti armonici reali guidano sia l'HUD Top-Left sia **`4 Orbs` in `Frequenze`**.
- **7 Chakra (`chakras.ts`)**: schede `396–963 Hz` con click-to-play e ri-click per silenziare, `Om 136 Hz`, loto centrato, respiro deterministico `0.1 Hz (4s/6s)`, **`Riverbero`**, **`Volume`**, timer (`3m / 5m / 10m`) e 7 ambienti sonori.
- **Switch IT / EN**, **A4 = 440 Hz / 432 Hz** (solo su Frequenze/Synth; gli MP3 restano nativi), 10 **`Scale`** quantizzate, slider continuo **`20–2000 Hz`**, `Sweep Auto` (`20–2000 Hz`, zero isteresi), **`Volume`** globale e tasti suonabili (`A`–`K`).

### 3. Pannello Visuale Unificato, Forme, Tools Studio, Impara & Catalogo `Mysteries` (45 Preset)
- **Pannello `Visuale & Fisica 3D` unificato (in basso a destra)**: accessibile allo stesso modo in `Frequenze`, `Misteri`, `Musica` e `Chakra` per regolare **Grani** (`18k / 48k / 76k / 110k`), **Qualità Fisica 3D** (`Auto / Bassa / Media 32³ / Alta 48³`), **Altoparlante** (`Centro / Bordo / Stereo` dove attivo), **Sezione Sfera 3D** (`Intera / Metà / Fetta 2D` + taglio `Z`), **Specchio**, **Orbita** (ferma sulle piastre 2D), **Orb risonante** e **Fil di ferro**.
- **Menu Forme, `1/4 Orbs` & `Studio Strumenti`**: forme geometriche base (`Sfera (Orb)`, `Cubo`, `Cilindro`, `Piramide`, `Toroide`, `Merkaba`, `Piastra Cerchio / Quadrata` con **Alluminio / Fluido / Acqua 3D**), caricamento **modello 3D `.glb / .gltf`** (`48³` + avviso compressione Draco), più il pulsante **`Studio Strumenti →`** con strumenti dedicati isolati (`Tavolo a Sabbia · Cinetica`).
- **`Mysteries` (45 Preset)**: strutture archeoacustiche (`Cheope`, `Chefren · Studio di Malanga SAR`, `Piana di Giza`, `Romboidale`, `Rossa`, `Djoser`, `Göbekli Tepe`, `Newgrange`, `Ipogeo di Malta`, `Chavín de Huántar`, `Epidauro`, `Santa Sofia`, `Battistero di Pisa`, `Gol Gumbaz`, `Kukulcán`, `Pantheon`, `Stonehenge`), **12 Molecole da picchi reali IR/Raman ($\text{cm}^{-1}$ ÷ ottave)**, Fisica e Onde Cerebrali — più **condivisione portabile dei preset `Admin` via URL `#hash` (`cm=`)**.
- **`Fonti` contestuali, `Info`, `Impara` & Scudo Aggiornamenti**: **`Fonti`** compare SOLO in `Mysteries` e `Chakras` con link **`Fonte ↗`** multi-studio; dentro `Tools Studio` lascia il posto a **`Info`**. **`Impara`** raccoglie 6 guide bilingue (`learnGuides.ts`) e lo **Scudo arancione** segnala nuove release su GitHub.

<p align="center"><img src="docs/images/divider-wave.png" width="100%" alt="" /></p>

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
| Cambia Alluminio / Fluido / Acqua 3D | Cassetto `Forme e Piastre` in basso a destra |
| Apri Sand Table Cinetica | Clicca `Tools Studio →` nella barra in basso a sinistra |
| Accendi / spegni suono Chakra | Clicca un Chakra · Ri-clicca il Chakra attivo per mutarlo |
| Regola Grani / Qualità FDTD / Specchio | Icona `Visuale & Fisica 3D` in basso a destra (modalità Orbs) |
| Esporta PNG o registra WebM | Pulsanti `PNG` · `Record` in alto a destra |
| Suona le note della scala | Apri `Tasti & Morph` e usa i tasti `A`–`K` |

<p align="center"><img src="docs/images/divider-wave.png" width="100%" alt="" /></p>

## Struttura del Progetto

```text
src/
├── audio/
│   ├── audioEngine.ts       # Synth Web Audio, YIN + Spectral Flux + AGC, IR monumenti e ambienti Chakra
│   ├── chakras.ts           # 7 Chakra Solfeggio, petali loto e parametri respiro/sottofondo
│   ├── learnGuides.ts       # 6 guide interattive bilingue per il modal Impara / Learn
│   ├── musicTheory.ts       # Accordatura 440/432 Hz, scale e catalogo 45 Mysteries
│   └── mysterySources.ts    # Fonti multi-studio con etichette, DOI/URL diretti e note fisiche
├── components/
│   ├── ChakraOverlay.tsx    # Alone Chakra centrato, loto yantra Canvas 2D e cerchio respiro 4s/6s
│   ├── IntroParticles.tsx   # Intro Canvas 2D con scritta magnetica a particelle e sfondo spaziale
│   ├── PlaygroundUI.tsx     # HUD 4-angoli, barra Chakra, Tools Studio, Temi Colore, Impara, Fonti & Info
│   ├── SandTableCanvas.tsx  # Disco cinetico 960×960 Float32 heightfield, ombre solchi e 24 LED perimetrali
│   └── SandTableUI.tsx      # Pannello autonomo Sand Table per pattern, Rim lighting e controlli play/reset
├── engine/
│   ├── CymaticsCanvas.tsx   # Renderer Three.js, tier FPS auto, griglia 2x2, Record WebM 16 Mbps e PNG
│   ├── chladniPhysics.ts    # Automodi circolari Kirchhoff R_{mn}(r) e quadrati classici Chladni D4
│   ├── fboGuard.ts          # Probe float WebGL2 & controlli FRAMEBUFFER_COMPLETE sicuri
│   ├── plateWave2d.ts       # Solver GPU 2D Wave PDE radial-wave 256x256 per piastre musicali
│   ├── particleSimFbo.ts    # Simulatore particellare Ping-Pong GPU WebGL2 (posizione + velocità)
│   ├── sandTableMath.ts     # 8 rapporti Two-tone, Onda Sonora, curve Rose e 12 palette LED perimetrali
│   ├── waveFieldFdtd.ts     # Solver GPU 3D FDTD WebGL2 ping-pong (32³ / 48³)
│   ├── cymaticsShaders.ts   # Shader GLSL onde stazionarie, fluido CymaScope, Acqua 3D Faraday e SDF
│   └── meshSampler.ts       # Volumi parametrici, monumenti antichi e voxelizer/SDF per .glb
├── i18n/translations.ts     # Dizionario completo IT / EN
└── types/cymatics.ts        # Tipi TypeScript per stato, ColorTheme, QualityPreset, PlateMedium e preset
```

<p align="center"><img src="docs/images/divider-wave.png" width="100%" alt="" /></p>

## Licenza

Distribuito sotto **[PolyForm Noncommercial License 1.0.0](LICENSE)** (`Copyright (c) 2026 WhiteRabbit-74`).

- **Uso gratuito consentito (con attribuzione)**: studio personale, sperimentazione, didattica e progetti hobbistici non commerciali, mantenendo l'attribuzione a **WhiteRabbit-74**.
- **Uso commerciale vietato senza consenso**: qualsiasi uso commerciale o a scopo di lucro richiede autorizzazione scritta dell'autore tramite [GitHub (`WhiteRabbit-74/Cymatihz`)](https://github.com/WhiteRabbit-74/Cymatihz).
