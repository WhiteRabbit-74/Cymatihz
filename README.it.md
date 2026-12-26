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

*Simulatore WebGL2 da 15.000 a 110.000 particelle con solver fisico d'onda 3D FDTD (32³ / 48³) su GPU: frequenze pure, strumenti acustici, canzoni intere e architetture antiche.*

</div>

---

## Cos'è

**Cymatihz Orbs** è un playground open-source di cimatica 3D nel browser, costruito con **React**, **TypeScript**, **Three.js (shader GLSL + solver FDTD WebGL2)** e **Web Audio API**.

- **Onde Stazionarie, Solver FDTD & Simulatore Particellare FBO**: a audio spento i grani restano fermi sui nodi ($W(p) \approx 0$). Con audio, tasti o musica, un **simulatore WebGL2 Ping-Pong (`ParticleSimFbo`)** accoppiato al **solver 3D FDTD (`32³` o `48³`)** e al **Signed Distance Field (`.glb` SDF)** fa rimbalzare le onde su pareti, pilastri, pozzi e gradoni, mentre le piastre di **Bessel $J_n$** si espandono dal punto focale centrale.
- **Acustica Reale per Monumento (`ConvolverNode`)**: ogni monumento carica una risposta all'impulso dedicata nell'audio engine (Cheope `~1.9 s`, Pantheon `4.2 s`, Piramide Rossa `2.72 s`, Stonehenge `~0.68 s`, `91` gradini di Kukulcán con chirp di Bragg, Hagia Sophia `6.5 s`, Battistero di Pisa `7.2 s`, `11` echi di Gol Gumbaz, gallerie di Chavín e filtro a `500 Hz` di Epidauro).
- **Player Musicale Persistente tra le Schede**: carica un **MP3 / WAV / OGG / FLAC**, Demo o Microfono in `Music` e poi esplora liberamente `Mysteries` (Cheope, Chefren/Malanga, Göbekli Tepe, ecc.) — un **Mini-Player** in basso tiene viva la canzone dentro qualsiasi monumento scelto, con tasto rapido per tornare alle impostazioni `Music`.

---

## Galleria

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/hero-orb.png" alt="Sphere Orb" />
      <br /><sub><b>Sphere (Orb)</b> · Nuvola 3D a onde stazionarie</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/cymatics-plate.png" alt="Piastra Cimatica Circolare Bessel" />
      <br /><sub><b>Piastra Cimatica Circolare</b> · Modi di Bessel Jₙ reattivi alla musica</sub>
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
      <br /><sub><b>Modal Fonti &amp; Studi</b> · Tutte le 45 ricerche e note fisiche</sub>
    </td>
  </tr>
</table>

> Video `.mp4` della trasformazione tra frequenze: [`docs/images/preview-morph.mp4`](docs/images/preview-morph.mp4).

---

## Funzionalità Principali

### 1. Canzone -> Orbs, Piastre & Monumenti (Audio Persistente)
`src/audio/audioEngine.ts` estrae in tempo reale la musica con **Pitch Tracking YIN nel dominio del tempo (`50-950 Hz`)** e **Spectral Flux onset detector**:
- **Melodia / Pitch dominante** (aggancio YIN + picco parabolico)
- **Armonia / Picco secondario**
- **Sub-Bass & Kick detector** (`28-125 Hz`)
- **Alti / Brillio** (`1.8-9.5 kHz`)

Puoi visualizzare **1 Orb Unito**, **4 Orbs Divisi** (Griglia 2×2 con isolamento per banda: `Tutti`, `Solo Bassi`, `Melodia`, `Armonia`, `Alti`), **Piastra Cimatica dall'Alto**, cambiare colore con il **Color Picker** in basso a destra, oppure entrare in **Mysteries** facendo risuonare il brano (anche con **A4 = 432 Hz** reale sull'MP3) dentro qualsiasi piramide o sito megalitico tramite il **Mini-Player** in basso.

### 2. Strumenti, Scale & Tasti (`Tasti & Morph`)
- **9 Strumenti sintetizzati** (`pure` onda pura di default, `bowl`, `tanpura`, `handpan`, `bansuri`, `piano`, `koto`, `synth`, `pluck`): il timbro invia i rapporti armonici reali allo shader modificando Orb e Piastra.
- **Switch IT / EN**, **A4 = 440 Hz / 432 Hz**, 10 scale, slider continuo, `Auto Sweep` (partenza pulita da `20 Hz`) e tasti suonabili (`A`-`K`).

### 3. Contenitori Puliti (`Forme`) vs Catalogo Unico (`Mysteries` · 45 Preset)
- **Menu Forme in basso a destra**: solo forme base (`Sphere`, `Cube`, `Cylinder`, `Pyramid`, `Torus`, `Merkaba`, `Piastra Cerchio / Quadrata`) + caricamento **modello 3D `.glb / .gltf`** con SDF/voxelizzazione 3D automatica e tasto di rimozione.
- **`Mysteries` (45 Preset)**: casa unica di tutti i monumenti antichi (`Cheope`, `Chefren · Studio di Malanga SAR`, `Piana di Giza`, `Romboidale`, `Rossa`, `Djoser`, `Göbekli Tepe`, `Newgrange`, `Ipogeo di Malta`, `Chavín de Huántar`, `Epidauro`, `Santa Sofia`, `Battistero di Pisa`, `Gol Gumbaz`, `Kukulcán`, `Pantheon`, `Stonehenge`), **12 Molecole da picchi spettroscopici reali IR/Raman ($\text{cm}^{-1}$ ÷ ottave)**, Fisica e Onde Cerebrali.
- **Modal `Fonti` / `Sources` & `Admin`**: premi **`Fonti`** vicino alla lingua in alto a destra per aprire subito lo studio della voce attiva o tutte e 45 le fonti scientifiche, oppure **`Admin`** per preset JSON personalizzati e controllo **`Qualità Fisica 3D`**.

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
