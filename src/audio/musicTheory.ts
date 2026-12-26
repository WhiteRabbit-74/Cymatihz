import {
  ChordName,
  CymaticsState,
  DEFAULT_STATE,
  InstrumentType,
  MysteryPreset,
  ScaleName,
  TuningStandard,
} from '../types/cymatics';

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

export const SCALES: Record<ScaleName, number[] | null> = {
  'Any pitch': null,
  Chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  Major: [0, 2, 4, 5, 7, 9, 11],
  Minor: [0, 2, 3, 5, 7, 8, 10],
  Pentatonic: [0, 2, 4, 7, 9],
  Hirajoshi: [0, 2, 3, 7, 8],
  'Raga Bhairav': [0, 1, 4, 5, 7, 8, 11],
  'Raga Yaman': [0, 2, 4, 6, 7, 9, 11],
  Dorian: [0, 2, 3, 5, 7, 9, 10],
  Solfeggio: null,
};

export const SOLFEGGIO_FREQS = [174, 285, 396, 417, 528, 639, 741, 852, 963];

export const CHORD_INTERVALS: Record<ChordName, number[]> = {
  Single: [0],
  Octave: [0, 12],
  Fifth: [0, 7, 12],
  Major: [0, 4, 7, 12],
  Minor: [0, 3, 7, 12],
  Sus4: [0, 5, 7, 12],
  Maj7: [0, 4, 7, 11],
  Min7: [0, 3, 7, 10],
};

export const MYSTERY_PRESETS: MysteryPreset[] = [
  // ==================== MONUMENTI & ARCHEOACUSTICA ====================
  {
    id: 'kings-chamber',
    category: 'monuments',
    evidenceType: 'measured',
    name: "King's Chamber (Cheope)",
    subtitle: '117 Hz · Grande Piramide di Giza',
    freqHz: 117,
    recommendedShape: 'cheops',
    description:
      'Risonanza acustica nella Camera del Re (~117–121 Hz dovuta alle dimensioni della stanza in granito). L’Orb interno risuona dentro la camera.',
  },
  {
    id: 'studio-malanga-khafre',
    category: 'monuments',
    evidenceType: 'symbolic',
    name: 'Studio di Malanga (Khafre SAR)',
    subtitle: '117 Hz · Tomografia Doppler Biondi & Malanga',
    freqHz: 117,
    recommendedShape: 'khafre_malanga',
    description:
      'Modello 3D del Khafre Project (Corrado Malanga & Filippo Biondi): Piramide di Chefren con gli 8 pozzi verticali a spirale e le camere cubiche sotterranee.',
  },
  {
    id: 'malanga-spirals',
    category: 'monuments',
    evidenceType: 'symbolic',
    name: 'Khafre · Spirali & Camere Cubiche (Malanga)',
    subtitle: '7.83 Hz · Micro-vibrazioni & Pozzi Sotterranei',
    freqHz: 7.83,
    recommendedShape: 'khafre_malanga',
    description:
      'Modo a bassa frequenza sulle micro-vibrazioni sismiche/Doppler lungo le colonne a spirale e le camere sotterranee sotto Chefren.',
  },
  {
    id: 'laser-vibrometry-sphere',
    category: 'cosmos',
    evidenceType: 'physics',
    name: 'Sfera Laser / Vibrometria Acustica',
    subtitle: '110 Hz · Interferenza Laser su Membrana',
    freqHz: 110,
    recommendedShape: 'sphere',
    description:
      'Figure nodali corrispondenti agli esperimenti di vibrometria laser e proiezione su membrana oscillante.',
  },
  {
    id: 'giza-complex',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Piana di Giza (3 Piramidi)',
    subtitle: '117 Hz · Khufu, Khafre, Menkaure',
    freqHz: 117,
    recommendedShape: 'giza_plateau',
    description:
      'Complesso completo delle tre piramidi di Giza. Puoi fare zoom indietro con la rotella per vedere l’intero altopiano.',
  },
  {
    id: 'bent-pyramid',
    category: 'monuments',
    evidenceType: 'symbolic',
    name: 'Piramide Romboidale (Dahshur)',
    subtitle: '108 Hz · Snefru 54°27′ → 43°22′',
    freqHz: 108,
    recommendedShape: 'bent_pyramid',
    description:
      'Unica piramide con cambio di pendenza a metà costruzione (da 54°27′ a 43°22′) e due sistemi di camere indipendenti (Nord e Ovest).',
  },
  {
    id: 'red-pyramid',
    category: 'monuments',
    evidenceType: 'symbolic',
    name: 'Piramide Rossa (Dahshur)',
    subtitle: '98 Hz · Snefru 43°22′ · 3 Camere a mensola',
    freqHz: 98,
    recommendedShape: 'red_pyramid',
    description:
      'Prima piramide a facce lisce riuscita (~220m base, 105m altezza) con 3 alte camere a soffitto a mensola (corbelled) allineate al suolo.',
  },
  {
    id: 'djoser-saqqara',
    category: 'monuments',
    evidenceType: 'symbolic',
    name: 'Piramide di Djoser (Saqqara)',
    subtitle: '84 Hz · 6 Gradoni & Pozzo da 28 m',
    freqHz: 84,
    recommendedShape: 'djoser_saqqara',
    description:
      'La più antica piramide egizia (Imhotep, ~2670 a.C.): 6 gradoni sovrapposti sopra un pozzo verticale profondo 28 m e labirinti sotterranei.',
  },
  {
    id: 'gobekli-tepe',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Göbekli Tepe (Recinto D)',
    subtitle: '69 Hz · Turchia ~9500 a.C.',
    freqHz: 69,
    recommendedShape: 'gobekli_tepe',
    description:
      'Studi archeoacustici (SB Research Group vicino al Pilastro 18) hanno rilevato modi di risonanza tra 65 e 145 Hz, con picco basale attorno a 69 Hz.',
  },
  {
    id: 'newgrange',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Newgrange (Camera Cruciforme)',
    subtitle: '110 Hz · Irlanda ~3200 a.C.',
    freqHz: 110,
    recommendedShape: 'newgrange',
    description:
      'Misurazione Princeton / Jahn & Devereux (1994): il corridoio e la camera megalitica formano un’onda stazionaria netta proprio a ~110 Hz (La2).',
  },
  {
    id: 'hypogeum',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Hypogeum di Malta (Oracolo)',
    subtitle: '114 Hz · Tempio sotterraneo',
    freqHz: 114,
    recommendedShape: 'dome_temple',
    description:
      'Nella Camera dell’Oracolo di Ħal Saflieni le misurazioni acustiche hanno rilevato una doppia risonanza attorno a 70 Hz e 114 Hz.',
  },
  {
    id: 'hypogeum-low',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Hypogeum di Malta (Sub)',
    subtitle: '70 Hz · Risonanza grave',
    freqHz: 70,
    recommendedShape: 'dome_temple',
    description:
      'Secondo picco risonante grave misurato nella camera sotterranea dell’Ipogeo di Malta.',
  },
  {
    id: 'stonehenge',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Stonehenge (Cerchio Megalitico)',
    subtitle: '110 Hz · Analisi acustica Salford',
    freqHz: 110,
    recommendedShape: 'megalith',
    description:
      'Modellazioni acustiche su scala provano che il cerchio di megaliti riflette e amplifica le frequenze vocali al centro.',
  },
  {
    id: 'chichen-itza',
    category: 'monuments',
    evidenceType: 'symbolic',
    name: 'Piramide di Kukulcán',
    subtitle: '136.1 Hz · Chichén Itzá (Maya)',
    freqHz: 136.1,
    recommendedShape: 'step_pyramid',
    description:
      'Celebre per l’eco chirurgica sulle scalinate a gradoni (che trasforma un battito di mani nel verso del quetzal).',
  },
  {
    id: 'pantheon',
    category: 'monuments',
    evidenceType: 'symbolic',
    name: 'Cupola del Pantheon',
    subtitle: '96 Hz · Rotonda Emisferica',
    freqHz: 96,
    recommendedShape: 'dome_temple',
    description:
      'Sfera perfetta inscritta nella rotonda romana con oculo zenitale aperto.',
  },

  // ==================== MOLECOLE & NEUROCHIMICA ====================
  {
    id: 'dmt',
    category: 'molecules',
    evidenceType: 'symbolic',
    name: 'DMT (C₁₂H₁₆N₂)',
    subtitle: '188.27 Hz · Massa molare 188.27 g/mol',
    freqHz: 188.27,
    recommendedShape: 'merkaba',
    description:
      'Mappatura simbolica della massa molare della N,N-dimetiltriptamina (188.27 g/mol → Hz).',
  },
  {
    id: 'lsd',
    category: 'molecules',
    evidenceType: 'symbolic',
    name: 'LSD (C₂₀H₂₅N₃O)',
    subtitle: '323.44 Hz · Massa molare 323.44 g/mol',
    freqHz: 323.44,
    recommendedShape: 'sphere',
    description:
      'Mappatura simbolica dalla massa molare della dietilamide dell’acido lisergico (323.44 g/mol → Hz).',
  },
  {
    id: 'psilocybin',
    category: 'molecules',
    evidenceType: 'symbolic',
    name: 'Psilocibina (C₁₂H₁₇N₂O₄P)',
    subtitle: '284.25 Hz · Massa molare 284.25 g/mol',
    freqHz: 284.25,
    recommendedShape: 'sphere',
    description:
      'Mappatura simbolica della massa molare della psilocibina (284.25 g/mol → Hz).',
  },
  {
    id: 'mescaline',
    category: 'molecules',
    evidenceType: 'symbolic',
    name: 'Mescalina (C₁₁H₁₇NO₃)',
    subtitle: '211.26 Hz · Massa molare 211.26 g/mol',
    freqHz: 211.26,
    recommendedShape: 'sphere',
    description:
      'Mappatura simbolica della massa molare della mescalina (211.26 g/mol → Hz).',
  },
  {
    id: 'ketamine',
    category: 'molecules',
    evidenceType: 'symbolic',
    name: 'Ketamina (C₁₃H₁₆ClNO)',
    subtitle: '237.73 Hz · Massa molare 237.73 g/mol',
    freqHz: 237.73,
    recommendedShape: 'cube',
    description:
      'Mappatura simbolica della massa molare della ketamina base libera (237.73 g/mol → Hz).',
  },
  {
    id: 'anandamide',
    category: 'molecules',
    evidenceType: 'symbolic',
    name: 'Anandamide (C₂₂H₃₇NO₂)',
    subtitle: '347.54 Hz · Endocannabinoide',
    freqHz: 347.54,
    recommendedShape: 'sphere',
    description:
      'Mappatura simbolica della “molecola della beatitudine” endogena (347.54 g/mol → Hz).',
  },
  {
    id: 'serotonin',
    category: 'molecules',
    evidenceType: 'symbolic',
    name: 'Serotonina (C₁₀H₁₂N₂O)',
    subtitle: '176.22 Hz · Neurotrasmettitore 5-HT',
    freqHz: 176.22,
    recommendedShape: 'sphere',
    description:
      'Mappatura simbolica del neurotrasmettitore dell’umore e regolazione emotiva (176.22 g/mol → Hz).',
  },
  {
    id: 'dopamine',
    category: 'molecules',
    evidenceType: 'symbolic',
    name: 'Dopamina (C₈H₁₁NO₂)',
    subtitle: '153.18 Hz · Motivazione & Ricompensa',
    freqHz: 153.18,
    recommendedShape: 'sphere',
    description:
      'Mappatura simbolica della dopamina (153.18 g/mol → Hz) in geometria nodale sferica.',
  },
  {
    id: 'melatonin',
    category: 'molecules',
    evidenceType: 'symbolic',
    name: 'Melatonina (C₁₃H₁₆N₂O₂)',
    subtitle: '232.28 Hz · Ritmo Circadiano',
    freqHz: 232.28,
    recommendedShape: 'sphere',
    description:
      'Mappatura simbolica dell’ormone del sonno (232.28 g/mol → Hz).',
  },
  {
    id: 'caffeine',
    category: 'molecules',
    evidenceType: 'symbolic',
    name: 'Caffeina (C₈H₁₀N₄O₂)',
    subtitle: '194.19 Hz · Massa molare 194.19 g/mol',
    freqHz: 194.19,
    recommendedShape: 'sphere',
    description:
      'Mappatura simbolica della caffeina (194.19 g/mol → Hz). Curiosamente vicina al giorno terrestre (194.18 Hz).',
  },
  {
    id: 'adrenaline',
    category: 'molecules',
    evidenceType: 'symbolic',
    name: 'Adrenalina (C₉H₁₃NO₃)',
    subtitle: '183.21 Hz · Epinefrina',
    freqHz: 183.21,
    recommendedShape: 'pyramid',
    description:
      'Mappatura simbolica dell’adrenalina (183.21 g/mol → Hz).',
  },
  {
    id: 'gaba',
    category: 'molecules',
    evidenceType: 'symbolic',
    name: 'GABA (C₄H₉NO₂)',
    subtitle: '103.12 Hz · Inibitore neurale',
    freqHz: 103.12,
    recommendedShape: 'sphere',
    description:
      'Mappatura simbolica del principale neurotrasmettitore calmante/inibitorio (103.12 g/mol → Hz).',
  },

  // ==================== NATURA, FISICA & COSMO ====================
  {
    id: 'schumann',
    category: 'cosmos',
    evidenceType: 'physics',
    name: "Earth's Resonance (Schumann)",
    subtitle: '7.83 Hz · Cavità Terra-Ionosfera',
    freqHz: 7.83,
    recommendedShape: 'sphere',
    description:
      'Frequenza elettromagnetica fondamentale misurata nella cavità tra la superficie terrestre e la ionosfera.',
  },
  {
    id: 'earth-day',
    category: 'cosmos',
    evidenceType: 'symbolic',
    name: 'Earth Day (Rotazione 24h)',
    subtitle: '194.18 Hz · Ottava udibile (×2²⁴)',
    freqHz: 194.18,
    recommendedShape: 'sphere',
    description:
      'Periodo di rotazione terrestre di 24 ore moltiplicato per 24 ottave fino al registro udibile.',
  },
  {
    id: 'earth-year',
    category: 'cosmos',
    evidenceType: 'symbolic',
    name: 'Earth Year (Orbita Om)',
    subtitle: '136.10 Hz · 365 giorni in ottave',
    freqHz: 136.1,
    recommendedShape: 'merkaba',
    description:
      'Periodo orbitale terrestre attorno al Sole scalato per ottave fino al registro musicale (Do♯3).',
  },
  {
    id: 'cats-purr',
    category: 'cosmos',
    evidenceType: 'physics',
    name: "Cat's Purr",
    subtitle: '25 Hz · Fusa feline',
    freqHz: 25,
    recommendedShape: 'sphere',
    description:
      'Frequenza fondamentale misurata nelle fusa dei gatti domestici (25–50 Hz).',
  },
  {
    id: 'solfeggio-396',
    category: 'cosmos',
    evidenceType: 'symbolic',
    name: 'Solfeggio 396 Hz',
    subtitle: '396 Hz · Scala Solfeggio',
    freqHz: 396,
    recommendedShape: 'chladni_circle',
    description:
      'Frequenza della tradizione Solfeggio ideale da osservare sulla Piastra Cimatica dall’alto.',
  },
  {
    id: 'solfeggio-528',
    category: 'cosmos',
    evidenceType: 'symbolic',
    name: 'Solfeggio 528 Hz',
    subtitle: '528 Hz · Geometria complessa',
    freqHz: 528,
    recommendedShape: 'chladni_circle',
    description:
      'Onda pura a 528 Hz che produce mandala nodali ad alta simmetria.',
  },
  {
    id: 'verdi-a',
    category: 'cosmos',
    evidenceType: 'physics',
    name: "Verdi's A (432 Hz)",
    subtitle: '432 Hz · Accordatura storica',
    freqHz: 432,
    recommendedShape: 'sphere',
    description:
      'Diapason storico alternativo allo standard 440 Hz (-31.8 cent su tutta la scala).',
  },
  {
    id: 'mains-hum',
    category: 'cosmos',
    evidenceType: 'physics',
    name: 'Ronzio Rete Elettrica EU',
    subtitle: '50 Hz · Corrente alternata',
    freqHz: 50,
    recommendedShape: 'cube',
    description:
      'Frequenza reale della rete elettrica europea a 50 Hz.',
  },

  // ==================== ONDE CEREBRALI & STATI ====================
  {
    id: 'delta-wave',
    category: 'brainwaves',
    evidenceType: 'physics',
    name: 'Onde Delta (Sonno)',
    subtitle: '2.5 Hz · Sonno profondo (0.5–4 Hz)',
    freqHz: 2.5,
    recommendedShape: 'sphere',
    description:
      'Oscillazione neurale lenta associata al sonno profondo senza sogni.',
  },
  {
    id: 'theta-wave',
    category: 'brainwaves',
    evidenceType: 'physics',
    name: 'Onde Theta (Meditazione)',
    subtitle: '6.0 Hz · Sogno & Meditazione (4–8 Hz)',
    freqHz: 6.0,
    recommendedShape: 'sphere',
    description:
      'Frequenza centrale Theta, spesso combinata con battimenti binaurali in cuffia.',
  },
  {
    id: 'alpha-wave',
    category: 'brainwaves',
    evidenceType: 'physics',
    name: 'Onde Alpha (Quiete)',
    subtitle: '10.0 Hz · Veglia rilassata (8–12 Hz)',
    freqHz: 10.0,
    recommendedShape: 'sphere',
    description:
      'Ritmo cerebrale dominante nello stato di calma ad occhi chiusi.',
  },
  {
    id: 'beta-wave',
    category: 'brainwaves',
    evidenceType: 'physics',
    name: 'Onde Beta (Attenzione)',
    subtitle: '18.0 Hz · Pensiero attivo (13–30 Hz)',
    freqHz: 18.0,
    recommendedShape: 'cube',
    description:
      'Frequenza associata alla veglia attiva e al ragionamento analitico.',
  },
  {
    id: 'gamma-wave',
    category: 'brainwaves',
    evidenceType: 'physics',
    name: 'Onde Gamma (Coerenza)',
    subtitle: '40.0 Hz · Alta sincronia (>30 Hz)',
    freqHz: 40.0,
    recommendedShape: 'merkaba',
    description:
      'Ritmo Gamma a 40 Hz studiato nelle neuroscienze per binding cognitivo e focus.',
  },
];

const CUSTOM_MYSTERIES_STORAGE_KEY = 'psymatic_orbs_custom_mysteries_v1';

export function loadCustomMysteries(): MysteryPreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_MYSTERIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((p) => ({ ...p, isCustom: true }));
  } catch {
    return [];
  }
}

export function saveCustomMysteries(list: MysteryPreset[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_MYSTERIES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

export function freqToMidi(freq: number, tuningHz: TuningStandard): number {
  const safe = Math.max(1, freq);
  return 69 + 12 * Math.log2(safe / tuningHz);
}

export function midiToFreq(midi: number, tuningHz: TuningStandard): number {
  return tuningHz * Math.pow(2, (midi - 69) / 12);
}

export function formatNoteAndFreq(freqHz: number, tuningHz: TuningStandard): string {
  if (freqHz < 1) {
    const secs = 1 / Math.max(0.01, freqHz);
    return `Once every ${secs.toFixed(1)} s · ${freqHz.toFixed(2)} Hz`;
  }
  const midiFloat = freqToMidi(freqHz, tuningHz);
  const midi = Math.round(midiFloat);
  const noteName = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  const hzText = freqHz >= 100 ? Math.round(freqHz).toString() : freqHz.toFixed(1);
  return `${noteName}${octave}, ${hzText} Hz`;
}

export function quantizeFreqToScale(
  rawFreq: number,
  scale: ScaleName,
  tuningHz: TuningStandard
): number {
  if (scale === 'Any pitch') {
    return rawFreq;
  }
  if (scale === 'Solfeggio') {
    let best = SOLFEGGIO_FREQS[0];
    let bestDist = Math.abs(rawFreq - best);
    for (const f of SOLFEGGIO_FREQS) {
      const d = Math.abs(rawFreq - f);
      if (d < bestDist) {
        best = f;
        bestDist = d;
      }
    }
    return best;
  }
  const intervals = SCALES[scale];
  if (!intervals) return rawFreq;

  const midi = freqToMidi(rawFreq, tuningHz);
  const baseOctave = Math.floor(midi / 12);
  let bestMidi = Math.round(midi);
  let minDiff = Infinity;

  for (let oct = baseOctave - 1; oct <= baseOctave + 1; oct++) {
    for (const step of intervals) {
      const candidate = oct * 12 + step;
      const diff = Math.abs(candidate - midi);
      if (diff < minDiff) {
        minDiff = diff;
        bestMidi = candidate;
      }
    }
  }
  return midiToFreq(bestMidi, tuningHz);
}

export function getChordFrequencies(
  baseFreq: number,
  chord: ChordName,
  scale: ScaleName,
  tuningHz: TuningStandard
): number[] {
  const root = quantizeFreqToScale(baseFreq, scale, tuningHz);
  const intervals = CHORD_INTERVALS[chord] ?? [0];
  return intervals.map((semitones) => root * Math.pow(2, semitones / 12));
}

/**
 * Maps each instrument's physical acoustic timbre (harmonic/inharmonic partials)
 * into cymatics standing-wave frequencies & weights so changing Instrument visually shapes the Orb.
 */
export function getInstrumentVisualOvertones(
  baseFreq: number,
  instrument: InstrumentType
): { freqs: [number, number, number, number]; weights: [number, number, number, number] } {
  switch (instrument) {
    case 'bowl':
      return {
        freqs: [baseFreq, baseFreq * 2.756, baseFreq * 5.404, 0],
        weights: [1.0, 0.45, 0.2, 0],
      };
    case 'tanpura':
      return {
        freqs: [baseFreq, baseFreq * 1.498, baseFreq * 2.0, baseFreq * 3.004],
        weights: [1.0, 0.55, 0.42, 0.26],
      };
    case 'handpan':
      return {
        freqs: [baseFreq, baseFreq * 2.0, baseFreq * 2.98, 0],
        weights: [1.0, 0.46, 0.24, 0],
      };
    case 'bansuri':
      return {
        freqs: [baseFreq, baseFreq * 2.0, 0, 0],
        weights: [1.0, 0.3, 0, 0],
      };
    case 'piano':
      return {
        freqs: [baseFreq, baseFreq * 2.0, baseFreq * 3.0, 0],
        weights: [1.0, 0.48, 0.24, 0],
      };
    case 'koto':
      return {
        freqs: [baseFreq, baseFreq * 2.0, baseFreq * 3.0, baseFreq * 4.0],
        weights: [1.0, 0.55, 0.32, 0.16],
      };
    case 'synth':
      return {
        freqs: [baseFreq, baseFreq * 1.007, baseFreq * 2.0, 0],
        weights: [1.0, 0.72, 0.38, 0],
      };
    case 'pluck':
      // Square-wave odd harmonic spectrum (1f, 3f, 5f)
      return {
        freqs: [baseFreq, baseFreq * 3.0, baseFreq * 5.0, 0],
        weights: [1.0, 0.46, 0.22, 0],
      };
    case 'pure':
    default:
      return {
        freqs: [baseFreq, 0, 0, 0],
        weights: [1.0, 0, 0, 0],
      };
  }
}

const VALID_SHAPES = new Set([
  'sphere',
  'cube',
  'cylinder',
  'pyramid',
  'torus',
  'chladni_circle',
  'chladni_square',
  'cheops',
  'khafre_malanga',
  'giza_plateau',
  'bent_pyramid',
  'red_pyramid',
  'djoser_saqqara',
  'gobekli_tepe',
  'newgrange',
  'step_pyramid',
  'dome_temple',
  'merkaba',
  'megalith',
  'custom_glb',
]);

export function parseHashState(): Partial<CymaticsState> {
  if (typeof window === 'undefined' || !window.location.hash) return {};
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw) return {};
  const params = new URLSearchParams(raw);
  const out: Partial<CymaticsState> = {};

  const f = Number(params.get('f'));
  if (!Number.isNaN(f) && f >= 0.05 && f <= 20000) out.freqHz = f;

  const tuning = Number(params.get('tuning'));
  if (tuning === 440 || tuning === 432) out.tuningHz = tuning;

  const shape = params.get('shape');
  if (shape && VALID_SHAPES.has(shape)) {
    out.shape = shape as CymaticsState['shape'];
  }

  const mirror = params.get('mirror');
  if (mirror === 'off' || mirror === 'two' || mirror === 'four') out.mirror = mirror;

  const orbit = params.get('orbit');
  if (orbit === 'tumble' || orbit === 'sway' || orbit === 'still' || orbit === 'fly' || orbit === 'turn') {
    out.orbit = orbit;
  }

  const grains = params.get('grains');
  if (grains === 'few' || grains === 'some' || grains === 'more' || grains === 'many') {
    out.grains = grains;
  }

  const layout = params.get('layout');
  if (layout === 'layers' || layout === 'grid') out.chordLayout = layout;

  const mode = params.get('mode');
  if (mode === 'freqs' || mode === 'mysteries' || mode === 'music') out.mode = mode;

  const angle = params.get('angle');
  if (
    angle === 'symmetrical' ||
    angle === 'front' ||
    angle === 'above' ||
    angle === 'edge' ||
    angle === 'high' ||
    angle === 'threeQuarter'
  ) {
    out.angle = angle;
  }

  const inst = params.get('inst');
  if (
    inst === 'bowl' ||
    inst === 'tanpura' ||
    inst === 'handpan' ||
    inst === 'bansuri' ||
    inst === 'piano' ||
    inst === 'pure' ||
    inst === 'koto' ||
    inst === 'synth' ||
    inst === 'pluck'
  ) {
    out.instrument = inst;
  }

  const chord = params.get('chord');
  if (chord && chord in CHORD_INTERVALS) {
    out.chord = chord as ChordName;
  }

  const scale = params.get('scale');
  if (scale && scale in SCALES) {
    out.scale = scale as ScaleName;
  }

  const mystery = params.get('mystery');
  if (mystery) out.mysteryId = mystery;

  const inner = params.get('inner');
  if (inner === '0' || inner === '1') out.innerOrbInsideShapes = inner === '1';

  return out;
}

export function serializeStateToHash(state: CymaticsState): string {
  const params = new URLSearchParams();
  if (state.mode !== DEFAULT_STATE.mode) params.set('mode', state.mode);
  params.set('f', state.freqHz.toFixed(2));
  if (state.tuningHz !== DEFAULT_STATE.tuningHz) params.set('tuning', String(state.tuningHz));
  params.set('shape', state.shape);
  if (state.angle !== DEFAULT_STATE.angle) params.set('angle', state.angle);
  if (state.instrument !== DEFAULT_STATE.instrument) params.set('inst', state.instrument);
  if (state.chord !== DEFAULT_STATE.chord) params.set('chord', state.chord);
  if (state.scale !== DEFAULT_STATE.scale) params.set('scale', state.scale);
  if (state.mode === 'mysteries') params.set('mystery', state.mysteryId);
  if (!state.innerOrbInsideShapes) params.set('inner', '0');
  params.set('mirror', state.mirror);
  params.set('orbit', state.orbit);
  params.set('grains', state.grains);
  if (state.chordLayout !== DEFAULT_STATE.chordLayout) params.set('layout', state.chordLayout);
  return `#${params.toString()}`;
}
