<div align="center">

# PSYMATIC ORBS

### Cimatica 3D GPU in Tempo Reale, Paesaggi Sonori & Sculture Reattive alla Musica

[English](README.md) · **Italiano**

[![Licenza: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/Licenza-PolyForm%20Noncommercial%201.0.0-white.svg?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-white.svg?style=flat-square)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/WebGL-Three.js-white.svg?style=flat-square)](https://threejs.org/)
[![Web Audio API](https://img.shields.io/badge/Audio-Web%20Audio%20API-white.svg?style=flat-square)](#)

<br />

![Preview Animata Psymatic Orbs](docs/images/preview-morph.gif)

*Fino a 120.000 particelle GPU che calcolano onde stazionarie 3D e piastre di Chladni a 60 FPS — guidate da frequenze pure, strumenti meditativi, canzoni MP3/WAV o antiche architetture 3D.*

</div>

---

## Cos'è

**Psymatic Orbs** è un playground open-source di cimatica 3D su sfondo nero puro (`#000`), costruito con **React**, **TypeScript**, **Three.js (shader GLSL custom)** e **Web Audio API**.

Ogni particella si muove lungo il gradiente $-\nabla |W(p)|$ verso le superfici nodali ($W(p) \approx 0$) delle onde stazionarie 3D e viene contenuta analiticamente all'interno delle pareti della forma o del monumento scelto.

---

## Galleria

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/hero-orb.png" alt="Sphere Orb" />
      <br /><sub><b>Sphere (Orb)</b> · Nuvola 3D a onde stazionarie</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/cymatics-plate.png" alt="Piastra Cimatica dall'Alto" />
      <br /><sub><b>Piastra Cimatica dall'Alto</b> · Mandala reattivo alla musica</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/cheops-117hz.png" alt="Piramide di Cheope" />
      <br /><sub><b>Piramide di Cheope (117 Hz)</b> · Orb risonante nella Camera del Re</sub>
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
      <br /><sub><b>Tasti & Morph</b> · Tanpura / Campana Tibetana + Auto-Sweep</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/images/music-grid.png" alt="Griglia 4 Orbs Musica" width="75%" />
      <br /><sub><b>Griglia 2×2 (4 Orbs)</b> · Sub/Kick · Melodia · Armonia · Alti</sub>
    </td>
  </tr>
</table>

> È disponibile anche la clip `.mp4` completa del morphing in [`docs/images/preview-morph.mp4`](docs/images/preview-morph.mp4).

---

## Funzionalità Principali

### 1. Canzone → Orbs & Piastre Cimatiche (`Music Mode`)
Inviare lo spettro grezzo di una canzone dentro una formula cimatica genera solo rumore caotico. Per questo il motore audio (`src/audio/audioEngine.ts`) estrae separatamente:
- **Melodia / Pitch dominante** (interpolazione parabolica + smoothing temporale)
- **Armonia / Picco secondario**
- **Sub-Bass & Beat / Kick detector** (`28–125 Hz`)
- **Alti / Brillio** (`1.8–9 kHz`)

Puoi scegliere tra **1 Orb Unito** (melodia + armonia insieme) e **4 Orbs Divisi** (Griglia 2×2), oppure passare alla **Piastra Cimatica dall'Alto** (cerchio o quadrato). Supporta upload/drag-and-drop **MP3/WAV/OGG/FLAC**, **Microfono live** e **Demo Track** integrata.

### 2. Strumenti Reali/Meditativi + Tasti & Morph Slider
- **Il Timbro modella la Geometria**: cambiare strumento non cambia solo l'audio, ma invia i reali parziali armonici/inarmonici dello strumento nello shader (`bowl` `1×, 2.756×, 5.404×`, `tanpura` `1×, 1.5×, 2×, 3×`, `pluck` armoniche dispari, `pure` onda pura, ecc.), trasformando visivamente l'Orb e la Piastra!
- **9 Strumenti sintetizzati**: `bowl` (Campana Tibetana), `tanpura` (bordone indiano stile meditativo/Bhagavad Gita con corde simpatiche), `handpan`, `bansuri` (flauto), `piano`, `pure`, `koto`, `synth`, `pluck`.
- **Scale, Accordatura & Switch IT/EN**: switch istantaneo **IT / EN** in alto a destra, **A4 = 440 Hz / 432 Hz**, scale `Hirajoshi`, `Raga Bhairav`, `Raga Yaman`, `Pentatonic`, `Major`, `Minor`, `Dorian`, `Solfeggio`.
- **Slider continuo + `Auto Sweep`**: guarda le figure trasformarsi lentamente frequenza dopo frequenza.
- **Tasti suonabili (`[A]`–`[K]`)**: suona le note della scala direttamente da tastiera o mouse.

### 3. Geometrie Base + Piramidi d'Egitto & Monumenti Antichi
- **Livello 1**: `Sphere (Orb)`, `Cube`, `Cylinder`, `Pyramid`, `Torus`, `Piastra Cimatica (Cerchio)`, `Piastra Cimatica (Quadrata)`.
- **Livello 2**: `Piramide di Cheope`, `Piana di Giza (3 Piramidi)`, `Piramide Romboidale (Dahshur 54°27′→43°22′)`, `Piramide Rossa (Dahshur)`, `Piramide di Djoser (Saqqara)`, `Göbekli Tepe (Recinto D)`, `Newgrange`, `Kukulcán`, `Cupola / Pantheon`, `Merkaba`, `Stonehenge` + **upload `.glb / .gltf`**.
- **Orb Interno**: puoi mantenere l'Orb sferico risonante *dentro* le camere della struttura scelta.

### 4. Catalogo `Mysteries` + Centro Comando `Admin`
- **38 Preset inclusi** divisi in *Monumenti & Egitto*, *Sostanze & Molecole*, *Cosmo & Natura* e *Onde Cerebrali*, ciascuno etichettato onestamente come **`Acustica Misurata`**, **`Fisica / Natura`** o **`Mappatura Simbolica`**.
- **Centro Comando `Admin`** in alto a destra: aggiungi preset personalizzati salvati nel browser (`localStorage`) con **Esporta / Importa JSON**.

---

## Onestà Scientifica & Utilità Reale

* **Cosa NON fa**: nessun suono da altoparlante "cura" malattie o riprogramma il DNA, e frequenze come `188.27 Hz` (massa molare della DMT) o `323.44 Hz` (LSD) sono **mappature simboliche/artistiche**, non effetti farmacologici. Le onde dentro le piramidi sono **visualizzazioni matematiche in tempo reale**, non simulazioni ingegneristiche FEM.
* **Dove aiuta davvero le persone**:
  1. **Meditazione, respiro e gestione dello stress**: fissare una geometria simmetrica lenta (`6 Hz` Theta / `10 Hz` Alpha) con suoni di Campana Tibetana o Tanpura è un ottimo supporto visivo (*visual anchor* / mindfulness).
  2. **Didattica su Musica, Fisica e Acustica**: rende visibili nodi, armoniche, differenza tra melodia e armonia e standard `440 Hz` vs `432 Hz`.
  3. **Visuals & Creatività**: registrazione diretta `.webm` con audio per musicisti e visual artist.

---

## Avvio Rapido

```bash
git clone https://github.com/WhiteRabbit-74/Cymatihz.git
cd Cymatihz
npm install
npm run dev
```

Apri `http://localhost:5173/` nel browser.

---

## Licenza

Distribuito sotto **[PolyForm Noncommercial License 1.0.0](LICENSE)** (`Copyright (c) 2026 WhiteRabbit-74`).

- **Uso gratuito consentito (con attribuzione)**: studio personale, sperimentazione, ricerca, didattica e progetti hobbistici non commerciali, mantenendo obbligatoriamente la dicitura di attribuzione a **WhiteRabbit-74**.
- **Uso commerciale vietato senza consenso**: per qualsiasi utilizzo commerciale o integrazione a scopo di lucro è obbligatorio contattare prima l'autore su [GitHub (`WhiteRabbit-74/Cymatihz`)](https://github.com/WhiteRabbit-74/Cymatihz) per ottenere una licenza commerciale separata.
