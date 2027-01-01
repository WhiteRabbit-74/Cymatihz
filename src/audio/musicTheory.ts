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
      'Modello 3D del Khafre Project (Corrado Malanga & Filippo Biondi): Piramide di Chefren con i 5 pozzi verticali a spirale e le camere cubiche sotterranee.',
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
    evidenceType: 'symbolic',
    name: 'Piana di Giza (3 Piramidi)',
    subtitle: '117 Hz rif. Cheope · Khufu, Khafre, Menkaure',
    freqHz: 117,
    recommendedShape: 'giza_plateau',
    description:
      'Vista dell’altopiano aperto con tutte e tre le piramidi. La risonanza misurata (~117 Hz) appartiene solo alla Camera del Re interna a Cheope, non all’area aperta.',
  },
  {
    id: 'bent-pyramid',
    category: 'monuments',
    evidenceType: 'symbolic',
    name: 'Piramide Romboidale (Dahshur)',
    subtitle: '108 Hz (simbolico) · Snefru 54°27′ → 43°22′',
    freqHz: 108,
    recommendedShape: 'bent_pyramid',
    description:
      'Unica piramide con cambio di pendenza a metà costruzione (da 54°27′ a 43°22′) e due sistemi di camere. Nessuno studio acustico pubblicato con frequenza fissa.',
  },
  {
    id: 'red-pyramid',
    category: 'monuments',
    evidenceType: 'symbolic',
    name: 'Piramide Rossa (Dahshur)',
    subtitle: '47 Hz (test sul campo) · RT60 ~2.7 s · 3 Camere',
    freqHz: 47,
    recommendedShape: 'red_pyramid',
    description:
      'Rilievi informali nelle tre alte camere a mensola hanno osservato riverbero ~2.7 s e risonanze gravi attorno a ~46–47 Hz (manca uno studio accademico completo).',
  },
  {
    id: 'djoser-saqqara',
    category: 'monuments',
    evidenceType: 'symbolic',
    name: 'Piramide di Djoser (Saqqara)',
    subtitle: '84 Hz (simbolico) · 6 Gradoni & Pozzo da 28 m',
    freqHz: 84,
    recommendedShape: 'djoser_saqqara',
    description:
      'La più antica piramide egizia (Imhotep, ~2670 a.C.): 6 gradoni sopra un pozzo da 28 m. Nessuna misura acustica pubblicata: 84 Hz è un riferimento simbolico.',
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
    subtitle: '114 Hz · Camera dell’Oracolo & Nicchia',
    freqHz: 114,
    recommendedShape: 'hypogeum',
    description:
      'Nella Camera dell’Oracolo di Ħal Saflieni le misurazioni acustiche hanno rilevato una doppia risonanza attorno a 70 Hz e 114 Hz.',
  },
  {
    id: 'hypogeum-low',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Hypogeum di Malta (Sub)',
    subtitle: '70 Hz · Risonanza grave ipogea',
    freqHz: 70,
    recommendedShape: 'hypogeum',
    description:
      'Secondo picco risonante grave misurato nella camera sotterranea dell’Ipogeo di Malta.',
  },
  {
    id: 'stonehenge',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Stonehenge (Cerchio Megalitico)',
    subtitle: 'RT60 ~0.68 s · +4 dB Voce (Salford, Cox)',
    freqHz: 125,
    recommendedShape: 'megalith',
    description:
      'Modello acustico 1:12 al laser (Prof. Trevor Cox, Univ. Salford): non ha una nota fissa, ma riflette la voce (+4 dB, RT60 ~0.68 s). 125 Hz simula una voce bassa nel cerchio.',
  },
  {
    id: 'chichen-itza',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Piramide di Kukulcán',
    subtitle: 'Chirp 800–1800 Hz (Bragg) · Chichén Itzá',
    freqHz: 960,
    recommendedShape: 'step_pyramid',
    description:
      'Studi JASA (Lubman 1998, Declercq 2004): la diffrazione di Bragg sui 91 gradini trasforma un battito di mani in un chirp discendente ~1800→800 Hz.',
  },
  {
    id: 'pantheon',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Cupola del Pantheon',
    subtitle: 'RT60 3–5+ s · Modi bassi Rotonda 43.3 m',
    freqHz: 64,
    recommendedShape: 'dome_temple',
    description:
      'Misure acustiche reali rilevano un riverbero lunghissimo (RT60 3–5+ s) su marmo/calcestruzzo e focalizzazione sotto la cupola emisferica da 43.3 m.',
  },
  {
    id: 'chavin-huantar',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Chavín de Huántar (Lanzón)',
    subtitle: '300 Hz · Trombe Pututu & Labirinto Andino',
    freqHz: 300,
    recommendedShape: 'chavin_huantar',
    description:
      'Studio Stanford CCRMA (Dr. Miriam Kolar): le gallerie sotterranee e i condotti in pietra amplificano di +10–20 dB i corni di conchiglia pututu (272–340 Hz).',
  },
  {
    id: 'epidaurus',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Teatro Antico di Epidauro',
    subtitle: 'Soglia 500 Hz · 55 Gradoni in Calcare',
    freqHz: 500,
    recommendedShape: 'epidaurus',
    description:
      'Studio Georgia Tech / JASA (Declercq & Dekeyser 2007): i 55 gradoni in calcare agiscono come filtro acustico che abbatte i disturbi sotto ~500 Hz.',
  },
  {
    id: 'hagia-sophia',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Santa Sofia (Icons of Sound)',
    subtitle: '110 Hz · Cupola 31.8 m & RT60 ~10.5 s',
    freqHz: 110,
    recommendedShape: 'hagia_sophia',
    description:
      'Progetto Stanford "Icons of Sound" (Pentcheva & Abel): risposta all’impulso misurata con RT60 ~10–11 s sotto la grande cupola sui 4 pennacchi.',
  },
  {
    id: 'pisa-baptistery',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Battistero di Pisa (Doppia Cupola)',
    subtitle: '415 Hz · RT60 12–14 s Risonanza Armonica',
    freqHz: 415,
    recommendedShape: 'pisa_baptistery',
    description:
      'Rilievi acustici rilevano un riverbero fino a 12–14 s con forte concentrazione modale attorno a ~400–430 Hz nella doppia volta conico-emisferica.',
  },
  {
    id: 'gol-gumbaz',
    category: 'monuments',
    evidenceType: 'measured',
    name: 'Gol Gumbaz (Galleria dei Sussurri)',
    subtitle: '180 Hz · 10–12 Echi (~130 ms) · Cupola 37 m',
    freqHz: 180,
    recommendedShape: 'gol_gumbaz',
    description:
      'Celebre galleria circolare dei sussurri larga 37 m: un battito di mani genera 10–12 echi distinti separati da ~130 ms lungo il tamburo.',
  },

  // ==================== MOLECOLE & SPETTROSCOPIA IR/RAMAN ====================
  {
    id: 'dmt',
    category: 'molecules',
    evidenceType: 'physics',
    name: 'DMT (C₁₂H₁₆N₂)',
    subtitle: '324.14 Hz · Picco IR 743 cm⁻¹ ÷ 2³⁶',
    freqHz: 324.14,
    recommendedShape: 'merkaba',
    description:
      'Picco vibrazionale IR reale del piegamento C–H indolico della DMT (743 cm⁻¹) scalato di 36 ottave nell’udibile (non udibile direttamente senza scala).',
  },
  {
    id: 'lsd',
    category: 'molecules',
    evidenceType: 'physics',
    name: 'LSD (C₂₀H₂₅N₃O)',
    subtitle: '359.91 Hz · Picco IR 1650 cm⁻¹ ÷ 2³⁷',
    freqHz: 359.91,
    recommendedShape: 'sphere',
    description:
      'Vibrazione reale di stiramento C=O ammidico dell’LSD (1650 cm⁻¹ in spettroscopia IR) divisa di 37 ottave fino al registro sonoro.',
  },
  {
    id: 'psilocybin',
    category: 'molecules',
    evidenceType: 'physics',
    name: 'Psilocibina (C₁₂H₁₇N₂O₄P)',
    subtitle: '462.43 Hz · Picco IR 1060 cm⁻¹ ÷ 2³⁶',
    freqHz: 462.43,
    recommendedShape: 'sphere',
    description:
      'Picco reale dello stiramento fosfato P–O (1060 cm⁻¹ in spettroscopia IR) scalato di 36 ottave in frequenza sonora.',
  },
  {
    id: 'mescaline',
    category: 'molecules',
    evidenceType: 'physics',
    name: 'Mescalina (C₁₁H₁₇NO₃)',
    subtitle: '514.78 Hz · Picco IR 1180 cm⁻¹ ÷ 2³⁶',
    freqHz: 514.78,
    recommendedShape: 'sphere',
    description:
      'Banda forte reale di stiramento C–O–C dei gruppi trimetossi (1180 cm⁻¹) scalata di 36 ottave.',
  },
  {
    id: 'ketamine',
    category: 'molecules',
    evidenceType: 'physics',
    name: 'Ketamina (C₁₃H₁₆ClNO)',
    subtitle: '377.36 Hz · Picco IR 1730 cm⁻¹ ÷ 2³⁷',
    freqHz: 377.36,
    recommendedShape: 'cube',
    description:
      'Picco IR reale del carbonile C=O del cicloesanone (1730 cm⁻¹) scalato di 37 ottave.',
  },
  {
    id: 'anandamide',
    category: 'molecules',
    evidenceType: 'physics',
    name: 'Anandamide (C₂₂H₃₇NO₂)',
    subtitle: '319.01 Hz · Picco FTIR 2925 cm⁻¹ ÷ 2³⁸',
    freqHz: 319.01,
    recommendedShape: 'sphere',
    description:
      'Banda FTIR reale più intensa della catena lipidica CH₂ (2925 cm⁻¹) scalata di 38 ottave.',
  },
  {
    id: 'serotonin',
    category: 'molecules',
    evidenceType: 'physics',
    name: 'Serotonina (C₁₀H₁₂N₂O)',
    subtitle: '269.39 Hz · Picco Raman 1235 cm⁻¹ ÷ 2³⁷',
    freqHz: 269.39,
    recommendedShape: 'sphere',
    description:
      'Picco Raman reale dello stiramento C–N dell’anello indolico (1235 cm⁻¹) scalato di 37 ottave.',
  },
  {
    id: 'dopamine',
    category: 'molecules',
    evidenceType: 'physics',
    name: 'Dopamina (C₈H₁₁NO₂)',
    subtitle: '277.89 Hz · Picco Raman 1274 cm⁻¹ ÷ 2³⁷',
    freqHz: 277.89,
    recommendedShape: 'sphere',
    description:
      'Picco Raman reale dello stiramento fenolico C–O della dopamina (1274 cm⁻¹) scalato di 37 ottave.',
  },
  {
    id: 'melatonin',
    category: 'molecules',
    evidenceType: 'physics',
    name: 'Melatonina (C₁₃H₁₆N₂O₂)',
    subtitle: '301.02 Hz · Picco Raman 1380 cm⁻¹ ÷ 2³⁷',
    freqHz: 301.02,
    recommendedShape: 'sphere',
    description:
      'Picco Raman reale dell’anello metossi-indolico della melatonina (1380 cm⁻¹) scalato di 37 ottave.',
  },
  {
    id: 'caffeine',
    category: 'molecules',
    evidenceType: 'physics',
    name: 'Caffeina (C₈H₁₀N₄O₂)',
    subtitle: '485.12 Hz · Picco Raman 556 cm⁻¹ ÷ 2³⁵',
    freqHz: 485.12,
    recommendedShape: 'sphere',
    description:
      'Modo Raman reale di respirazione dell’anello purinico/O=C–N (556 cm⁻¹) scalato di 35 ottave.',
  },
  {
    id: 'adrenaline',
    category: 'molecules',
    evidenceType: 'physics',
    name: 'Adrenalina (C₉H₁₃NO₃)',
    subtitle: '322.83 Hz · Picco Raman 1480 cm⁻¹ ÷ 2³⁷',
    freqHz: 322.83,
    recommendedShape: 'pyramid',
    description:
      'Vibrazione Raman reale C=C dell’anello catecolico (1480 cm⁻¹) scalata di 37 ottave.',
  },
  {
    id: 'gaba',
    category: 'molecules',
    evidenceType: 'physics',
    name: 'GABA (C₄H₉NO₂)',
    subtitle: '316.29 Hz · Picco Raman 1450 cm⁻¹ ÷ 2³⁷',
    freqHz: 316.29,
    recommendedShape: 'sphere',
    description:
      'Vibrazione Raman reale di bending CH₂ del neurotrasmettitore GABA (1450 cm⁻¹) scalata di 37 ottave.',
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

const CUSTOM_MYSTERIES_STORAGE_KEY = 'cymatihz_orbs_custom_mysteries_v1';
const LEGACY_CUSTOM_MYSTERIES_STORAGE_KEY = 'psymatic_orbs_custom_mysteries_v1';

export function loadCustomMysteries(): MysteryPreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw =
      window.localStorage.getItem(CUSTOM_MYSTERIES_STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_CUSTOM_MYSTERIES_STORAGE_KEY);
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

export function formatNoteAndFreq(
  freqHz: number,
  tuningHz: TuningStandard,
  lang: 'it' | 'en' = 'en'
): string {
  if (freqHz < 1) {
    const secs = 1 / Math.max(0.01, freqHz);
    return lang === 'it'
      ? `Ogni ${secs.toFixed(1)} s · ${freqHz.toFixed(2)} Hz`
      : `Once every ${secs.toFixed(1)} s · ${freqHz.toFixed(2)} Hz`;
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
  scale?: ScaleName,
  tuningHz?: TuningStandard
): number[] {
  const root = Math.max(0.05, baseFreq);
  const intervals = CHORD_INTERVALS[chord] ?? [0];
  const rawFreqs = intervals.map((semitones) => root * Math.pow(2, semitones / 12));
  if (!scale || scale === 'Any pitch' || !tuningHz) {
    return rawFreqs;
  }
  const snappedRoot = quantizeFreqToScale(root, scale, tuningHz);
  return intervals.map((semitones, idx) => {
    if (idx === 0) return snappedRoot;
    const rawTone = snappedRoot * Math.pow(2, semitones / 12);
    if (semitones % 12 === 0) return rawTone;
    return quantizeFreqToScale(rawTone, scale, tuningHz);
  });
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
      // Square odd harmonics + 2f triangle overtone matching getPartialRatios('pluck')
      return {
        freqs: [baseFreq, baseFreq * 2.0, baseFreq * 3.0, 0],
        weights: [1.0, 0.55, 0.28, 0],
      };
    case 'pure':
    default:
      return {
        freqs: [baseFreq, 0, 0, 0],
        weights: [1.0, 0, 0, 0],
      };
  }
}

export interface FreqGridSlot {
  freqHz: number;
  kind: 'chord' | 'partial' | 'harmonic';
  index: number;
}

export function getFreqGridSlots(
  baseFreq: number,
  chord: ChordName,
  scale: ScaleName,
  tuningHz: TuningStandard,
  instrument: InstrumentType,
  mode: CymaticsState['mode']
): FreqGridSlot[] {
  if (mode === 'mysteries' || mode === 'chakras') {
    return [0, 1, 2, 3].map((i) => ({ freqHz: baseFreq, kind: 'chord', index: i }));
  }
  const chordFreqs = getChordFrequencies(baseFreq, chord, scale, tuningHz);
  if (chordFreqs.length > 1) {
    return [0, 1, 2, 3].map((i) => ({
      freqHz: chordFreqs[i % chordFreqs.length],
      kind: 'chord',
      index: i,
    }));
  }
  const f0 = chordFreqs[0] ?? baseFreq;
  const ov = getInstrumentVisualOvertones(f0, instrument);
  return [0, 1, 2, 3].map((i) => {
    if (i === 0) return { freqHz: f0, kind: 'partial', index: 0 };
    if (ov.freqs[i] > 0) return { freqHz: ov.freqs[i], kind: 'partial', index: i };
    return { freqHz: f0 * (i + 1), kind: 'harmonic', index: i };
  });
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
  'hypogeum',
  'chavin_huantar',
  'epidaurus',
  'hagia_sophia',
  'pisa_baptistery',
  'gol_gumbaz',
  'merkaba',
  'megalith',
  'custom_glb',
]);

const VALID_MYSTERY_CATS = new Set(['monuments', 'molecules', 'cosmos', 'brainwaves']);
const VALID_EVIDENCE = new Set(['measured', 'physics', 'symbolic']);

function encodeCustomMysteryParam(preset: MysteryPreset): string {
  const payload = {
    id: preset.id,
    n: preset.name,
    s: preset.subtitle,
    f: preset.freqHz,
    c: preset.category,
    e: preset.evidenceType,
    sh: preset.recommendedShape,
    d: preset.description,
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function parseCustomMysteryFromHash(rawHash?: string): MysteryPreset | null {
  const h = rawHash ?? (typeof window !== 'undefined' ? window.location.hash : '');
  if (!h) return null;
  try {
    const raw = h.replace(/^#/, '');
    const cm = new URLSearchParams(raw).get('cm');
    if (!cm) return null;
    const pad = '='.repeat((4 - (cm.length % 4)) % 4);
    const b64 = (cm + pad).replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const data = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    const name = typeof data.n === 'string' ? data.n.trim() : '';
    const freqHz = typeof data.f === 'number' ? data.f : Number(data.f);
    const shape = typeof data.sh === 'string' && VALID_SHAPES.has(data.sh) ? data.sh : null;
    if (!name || Number.isNaN(freqHz) || freqHz < 0.05 || freqHz > 20000 || !shape) return null;
    const cat =
      typeof data.c === 'string' && VALID_MYSTERY_CATS.has(data.c)
        ? (data.c as MysteryPreset['category'])
        : 'monuments';
    const ev =
      typeof data.e === 'string' && VALID_EVIDENCE.has(data.e)
        ? (data.e as MysteryPreset['evidenceType'])
        : 'symbolic';
    return {
      id: typeof data.id === 'string' && data.id ? data.id : `custom-shared-${Math.round(freqHz)}`,
      name,
      subtitle: typeof data.s === 'string' && data.s ? data.s : `${freqHz} Hz · Shared`,
      freqHz,
      category: cat,
      evidenceType: ev,
      recommendedShape: shape as CymaticsState['shape'],
      description: typeof data.d === 'string' ? data.d : `${name} (${freqHz} Hz)`,
      isCustom: true,
    };
  } catch {
    return null;
  }
}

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

  const focus = params.get('focus');
  if (focus === 'all') out.gridFocusBand = 'all';
  else if (focus === '0' || focus === '1' || focus === '2' || focus === '3') {
    out.gridFocusBand = Number(focus) as 0 | 1 | 2 | 3;
  }

  const mode = params.get('mode');
  if (mode === 'freqs' || mode === 'mysteries' || mode === 'music' || mode === 'chakras' || mode === 'tools') {
    out.mode = mode;
  }

  const lang = params.get('lang');
  if (lang === 'it' || lang === 'en') out.language = lang;

  const tool = params.get('tool');
  if (tool === 'sand_table') {
    out.activeTool = tool;
  }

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

  const chakra = params.get('chakra');
  if (
    chakra === 'root' ||
    chakra === 'sacral' ||
    chakra === 'solar_plexus' ||
    chakra === 'heart' ||
    chakra === 'throat' ||
    chakra === 'third_eye' ||
    chakra === 'crown'
  ) {
    out.chakraId = chakra;
  }

  const chOm = params.get('ch_om');
  if (chOm === '0' || chOm === '1') out.chakraOm = chOm === '1';

  const chBreath = params.get('ch_br');
  if (chBreath === '0' || chBreath === '1') out.chakraBreathGuide = chBreath === '1';

  const chBg = params.get('ch_bg');
  if (chBg === '0' || chBg === '1') out.chakraLotusBg = chBg === '1';

  const chAmb = params.get('ch_amb');
  if (
    chAmb === 'auto' ||
    chAmb === 'off' ||
    chAmb === 'ocean' ||
    chAmb === 'brook' ||
    chAmb === 'campfire' ||
    chAmb === 'meadow' ||
    chAmb === 'bowl' ||
    chAmb === 'space' ||
    chAmb === 'tambura'
  ) {
    out.chakraAmbience = chAmb;
  }

  const inner = params.get('inner');
  if (inner === '0' || inner === '1') out.innerOrbInsideShapes = inner === '1';

  const q = params.get('q');
  if (q === 'auto' || q === 'low' || q === 'medium' || q === 'high') out.quality = q;

  const col = params.get('color');
  if (col && /^[0-9a-fA-F]{6}$/.test(col)) out.particleColor = `#${col.toLowerCase()}`;

  const theme = params.get('theme');
  if (
    theme === 'custom' ||
    theme === 'cyan' ||
    theme === 'rainbow' ||
    theme === 'fire' ||
    theme === 'earth' ||
    theme === 'gold' ||
    theme === 'ripples' ||
    theme === 'split' ||
    theme === 'comet'
  ) {
    out.colorTheme = theme;
  }

  const detune = Number(params.get('detune'));
  if (!Number.isNaN(detune) && detune >= 0 && detune <= 100) out.detuneHz = detune;

  const rev = params.get('rev');
  if (rev === '0' || rev === '1') out.reverb = rev === '1';

  const pulse = params.get('pulse');
  if (pulse === '0' || pulse === '1') out.pulse = pulse === '1';

  const ana = params.get('ana');
  if (ana === 'clean' || ana === 'raw') out.musicAnalysisMode = ana;

  const sens = Number(params.get('sens'));
  if (!Number.isNaN(sens) && sens >= 0.4 && sens <= 2.2) out.musicSensitivity = sens;

  const plate = params.get('plate');
  if (plate === 'metal' || plate === 'fluid' || plate === 'water3d') out.plateMedium = plate;

  const spk = params.get('spk');
  if (spk === 'center' || spk === 'edge' || spk === 'stereo') out.speakerPosition = spk;

  const slice = params.get('slice');
  if (slice === 'off' || slice === 'half' || slice === 'slab') out.sphereSliceMode = slice;

  const rawSliceZ = params.get('slice_z');
  if (rawSliceZ !== null) {
    const sz = Number(rawSliceZ);
    if (!Number.isNaN(sz) && sz >= -0.85 && sz <= 0.85) out.sphereSliceOffset = sz;
  }

  const rawChVol = params.get('ch_vol');
  if (rawChVol !== null) {
    const cv = Number(rawChVol);
    if (!Number.isNaN(cv) && cv >= 0 && cv <= 1) out.chakraVolume = cv;
  }

  const rawVol = params.get('vol');
  if (rawVol !== null) {
    const mv = Number(rawVol);
    if (!Number.isNaN(mv) && mv >= 0.05 && mv <= 1) out.masterVolume = mv;
  }

  const wire = params.get('wire');
  if (wire === '0' || wire === '1') out.showWireframe = wire === '1';

  if ((out.shape === 'chladni_circle' || out.shape === 'chladni_square') && !params.get('angle')) {
    out.angle = out.plateMedium === 'water3d' ? 'high' : 'above';
    if (!params.get('orbit')) out.orbit = 'still';
  }

  return out;
}

export function serializeStateToHash(
  state: CymaticsState,
  activeCustomMystery?: MysteryPreset | null
): string {
  const params = new URLSearchParams();
  if (state.mode !== DEFAULT_STATE.mode) params.set('mode', state.mode);
  if (state.language !== DEFAULT_STATE.language) params.set('lang', state.language);
  params.set('f', state.freqHz.toFixed(2));
  if (state.tuningHz !== DEFAULT_STATE.tuningHz) params.set('tuning', String(state.tuningHz));
  params.set('shape', state.shape);
  if (state.angle !== DEFAULT_STATE.angle) params.set('angle', state.angle);
  if (state.instrument !== DEFAULT_STATE.instrument) params.set('inst', state.instrument);
  if (state.chord !== DEFAULT_STATE.chord) params.set('chord', state.chord);
  if (state.scale !== DEFAULT_STATE.scale) params.set('scale', state.scale);
  if (state.mode === 'mysteries') {
    params.set('mystery', state.mysteryId);
    if (activeCustomMystery?.isCustom && activeCustomMystery.id === state.mysteryId) {
      params.set('cm', encodeCustomMysteryParam(activeCustomMystery));
    }
  }
  if (state.mode === 'chakras') {
    params.set('chakra', state.chakraId);
    if (!state.chakraOm) params.set('ch_om', '0');
    if (!state.chakraBreathGuide) params.set('ch_br', '0');
    if (!state.chakraLotusBg) params.set('ch_bg', '0');
    if (state.chakraAmbience !== 'auto') params.set('ch_amb', state.chakraAmbience);
    if (Math.abs(state.chakraVolume - DEFAULT_STATE.chakraVolume) > 0.01) {
      params.set('ch_vol', state.chakraVolume.toFixed(2));
    }
  }
  if (state.colorTheme !== DEFAULT_STATE.colorTheme) params.set('theme', state.colorTheme);
  if (!state.innerOrbInsideShapes) params.set('inner', '0');
  if (state.showWireframe) params.set('wire', '1');
  if (state.quality !== DEFAULT_STATE.quality) params.set('q', state.quality);
  params.set('mirror', state.mirror);
  params.set('orbit', state.orbit);
  params.set('grains', state.grains);
  if (state.chordLayout !== DEFAULT_STATE.chordLayout) params.set('layout', state.chordLayout);
  if (state.gridFocusBand !== 'all') params.set('focus', String(state.gridFocusBand));
  if (state.detuneHz !== DEFAULT_STATE.detuneHz) params.set('detune', String(state.detuneHz));
  if (state.reverb !== DEFAULT_STATE.reverb) params.set('rev', state.reverb ? '1' : '0');
  if (state.pulse !== DEFAULT_STATE.pulse) params.set('pulse', state.pulse ? '1' : '0');
  if (state.musicAnalysisMode !== DEFAULT_STATE.musicAnalysisMode) {
    params.set('ana', state.musicAnalysisMode);
  }
  if (Math.abs(state.musicSensitivity - DEFAULT_STATE.musicSensitivity) > 0.01) {
    params.set('sens', state.musicSensitivity.toFixed(2));
  }
  if (state.particleColor && state.particleColor.toLowerCase() !== '#ffffff') {
    params.set('color', state.particleColor.replace(/^#/, '').toLowerCase());
  }
  if (state.plateMedium !== DEFAULT_STATE.plateMedium) {
    params.set('plate', state.plateMedium);
  }
  if (state.speakerPosition !== DEFAULT_STATE.speakerPosition) {
    params.set('spk', state.speakerPosition);
  }
  if (state.sphereSliceMode !== DEFAULT_STATE.sphereSliceMode) {
    params.set('slice', state.sphereSliceMode);
    params.set('slice_z', state.sphereSliceOffset.toFixed(2));
  }
  if (state.mode === 'tools') {
    params.set('tool', state.activeTool);
  }
  if (Math.abs(state.masterVolume - DEFAULT_STATE.masterVolume) > 0.01) {
    params.set('vol', state.masterVolume.toFixed(2));
  }
  return `#${params.toString()}`;
}
