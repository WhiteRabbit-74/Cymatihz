<div align="center">

# PSYMATIC ORBS

### Cimatica 3D GPU in Tempo Reale, Sintesi Sonora & Sculture Reattive alla Musica

[English](README.md) · **Italiano**

[![Licenza: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/Licenza-PolyForm%20Noncommercial%201.0.0-white.svg?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-white.svg?style=flat-square)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/WebGL-Three.js-white.svg?style=flat-square)](https://threejs.org/)
[![Web Audio API](https://img.shields.io/badge/Audio-Web%20Audio%20API-white.svg?style=flat-square)](#)

<br />

![Preview Animata Psymatic Orbs](docs/images/preview-morph.gif)

*Simulatore WebGL da 15.000 a 110.000 particelle che risolve onde stazionarie 3D e piastre di Chladni in tempo reale da frequenze pure, strumenti acustici, canzoni intere o architetture antiche.*

</div>

---

## Cos'è

**Psymatic Orbs** è un playground open-source di cimatica 3D nel browser, costruito con **React**, **TypeScript**, **Three.js (shader GLSL custom)** e **Web Audio API**.

Le particelle si spostano sulla GPU verso le zone nodali ($W(p) \approx 0$) delle onde stazionarie 3D e restano contenute all'interno delle pareti reali della forma o del monumento scelto.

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
      <br /><sub><b>Piastra Cimatica dall'Alto</b> · Pattern reattivo alla musica</sub>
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
      <br /><sub><b>Tasti & Morph</b> · Tastiera suonabile + Auto-Sweep</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/images/music-grid.png" alt="Griglia 4 Orbs Musica" width="75%" />
      <br /><sub><b>Griglia 2×2 (4 Orbs)</b> · Sub/Kick · Melodia · Armonia · Alti</sub>
    </td>
  </tr>
</table>

> Video `.mp4` della trasformazione tra frequenze: [`docs/images/preview-morph.mp4`](docs/images/preview-morph.mp4).

---

## Funzionalità

### 1. Canzone -> Orbs & Piastre Cimatiche (`Music Mode`)
Mandare lo spettro grezzo di una canzone dentro una formula cimatica produce solo confusione visiva. Per questo `src/audio/audioEngine.ts` estrae separatamente:
- **Melodia / Pitch dominante** (interpolazione parabolica + smoothing)
- **Armonia / Picco secondario**
- **Sub-Bass & Kick detector** (`28-125 Hz`)
- **Alti / Brillio** (`1.8-9 kHz`)

Puoi unire tutto in **1 Orb Unito**, dividere le bande in **4 Orbs Divisi** (Griglia 2x2), oppure passare alla **Piastra Cimatica dall'Alto** (cerchio o quadrato). Supporta drag-and-drop / caricamento **MP3/WAV/OGG/FLAC**, **Microfono live** e **Demo Track**.

### 2. Strumenti, Scale & Tasti (`Tasti & Morph`)
- **Il timbro cambia la geometria**: ogni strumento invia i propri rapporti armonici nello shader (`pure` onda pura di default, `bowl` `1x, 2.756x, 5.404x`, `tanpura` `1x, 1.5x, 2x, 3x`, `pluck` armoniche dispari, ecc.), modificando la forma di Orb e Piastra.
- **9 Strumenti sintetizzati**: `pure`, `bowl`, `tanpura`, `handpan`, `bansuri`, `piano`, `koto`, `synth`, `pluck`.
- **Accordatura, Scale & IT/EN**: switch istantaneo **IT / EN**, **A4 = 440 Hz / 432 Hz**, scale `Hirajoshi`, `Raga Bhairav`, `Raga Yaman`, `Pentatonic`, `Major`, `Minor`, `Dorian`, `Solfeggio`.
- **Slider continuo + `Auto Sweep`**: scorri da `20` a `1200 Hz` o lascia avanzare le frequenze in automatico.
- **Tasti suonabili (`A`-`K`)**: suona le note direttamente da tastiera o mouse.

### 3. Geometrie Base, Piramidi d'Egitto & Monumenti Antichi
- **Livello 1**: `Sphere (Orb)`, `Cube`, `Cylinder`, `Pyramid`, `Torus`, `Piastra Cimatica (Cerchio)`, `Piastra Cimatica (Quadrata)`.
- **Livello 2**: `Piramide di Cheope`, `Chefren · Studio di Malanga (SAR)`, `Piana di Giza (3 Piramidi)`, `Piramide Romboidale (Dahshur)`, `Piramide Rossa (Dahshur)`, `Piramide di Djoser (Saqqara)`, `Göbekli Tepe (Recinto D)`, `Newgrange`, `Kukulcán`, `Cupola / Pantheon`, `Merkaba`, `Stonehenge` + **caricamento `.glb / .gltf`**.
- **Orb Interno**: mantiene un Orb sferico risonante dentro le camere della struttura scelta.

### 4. Catalogo `Mysteries` + Pannello `Admin`
- **40 Preset inclusi** divisi tra *Monumenti & Egitto*, *Sostanze & Molecole*, *Cosmo & Natura* e *Onde Cerebrali*, con indicazione trasparente tra **`Acustica Misurata`**, **`Fisica / Natura`** e **`Mappatura Simbolica`**.
- **Pannello `Admin`**: crea i tuoi preset salvati nel browser (`localStorage`) con **Esporta / Importa JSON**.

---

## Cosa ci puoi fare

1. **Esplorazione di Audio, Fisica & Acustica**: vedere dal vivo nodi stazionari, piastre di Chladni, armoniche, separazione tra melodia e armonia e confronto `440 Hz` vs `432 Hz`.
2. **Ascolto & Paesaggi Sonori**: seguire frequenze lente o bordoni (`pure`, `tanpura`, `bowl`) abbinati a figure simmetriche in 3D.
3. **Visuals & Registrazione**: registrare clip `.webm` con audio direttamente dalla barra in alto (`Record`).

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

- **Uso gratuito consentito (con attribuzione)**: studio personale, sperimentazione, didattica e progetti hobbistici non commerciali, mantenendo l'attribuzione a **WhiteRabbit-74**.
- **Uso commerciale vietato senza consenso**: qualsiasi uso commerciale o a scopo di lucro richiede autorizzazione scritta dell'autore tramite [GitHub (`WhiteRabbit-74/Cymatihz`)](https://github.com/WhiteRabbit-74/Cymatihz).
