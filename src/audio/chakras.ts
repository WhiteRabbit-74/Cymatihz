import type { ChakraAmbience } from '../types/cymatics';

export type ChakraId =
  | 'root'
  | 'sacral'
  | 'solar_plexus'
  | 'heart'
  | 'throat'
  | 'third_eye'
  | 'crown';

export interface ChakraPreset {
  id: ChakraId;
  freqHz: number;
  color: string;
  petals: number;
  defaultAmbience: Exclude<ChakraAmbience, 'auto' | 'off'>;
  nameIt: string;
  focusIt: string;
  cueIt: string;
  nameEn: string;
  focusEn: string;
  cueEn: string;
  soundLabelIt: string;
  soundLabelEn: string;
}

export const CHAKRA_PRESETS: ChakraPreset[] = [
  {
    id: 'root',
    freqHz: 396,
    color: '#ef4444',
    petals: 4,
    defaultAmbience: 'tambura',
    nameIt: 'Radice',
    focusIt: 'Radicamento',
    cueIt: 'Nota il sostegno stabile sotto di te.',
    nameEn: 'Root',
    focusEn: 'Grounding',
    cueEn: 'Notice the steady support beneath you.',
    soundLabelIt: '396 Hz · Bordone Tanpura',
    soundLabelEn: '396 Hz · Tanpura Drone',
  },
  {
    id: 'sacral',
    freqHz: 417,
    color: '#f97316',
    petals: 6,
    defaultAmbience: 'brook',
    nameIt: 'Sacrale',
    focusIt: 'Creatività',
    cueIt: 'Lascia scorrere l’attenzione senza forzare direzione.',
    nameEn: 'Sacral',
    focusEn: 'Creativity',
    cueEn: 'Let attention move without forcing a direction.',
    soundLabelIt: '417 Hz · Ruscello nel Bosco',
    soundLabelEn: '417 Hz · Forest Brook',
  },
  {
    id: 'solar_plexus',
    freqHz: 528,
    color: '#eab308',
    petals: 10,
    defaultAmbience: 'campfire',
    nameIt: 'Plesso Solare',
    focusIt: 'Fiducia',
    cueIt: 'Riposa in una sensazione calma di calore e intenzione.',
    nameEn: 'Solar Plexus',
    focusEn: 'Confidence',
    cueEn: 'Rest with a quiet sense of warmth and intention.',
    soundLabelIt: '528 Hz · Fuoco Caldo',
    soundLabelEn: '528 Hz · Campfire Warmth',
  },
  {
    id: 'heart',
    freqHz: 639,
    color: '#22c55e',
    petals: 12,
    defaultAmbience: 'meadow',
    nameIt: 'Cuore',
    focusIt: 'Compassione',
    cueIt: 'Fai spazio a leggerezza, equilibrio e apertura.',
    nameEn: 'Heart',
    focusEn: 'Compassion',
    cueEn: 'Make room for ease, balance and compassion.',
    soundLabelIt: '639 Hz · Prato Primaverile',
    soundLabelEn: '639 Hz · Spring Meadow',
  },
  {
    id: 'throat',
    freqHz: 741,
    color: '#06b6d4',
    petals: 16,
    defaultAmbience: 'bowl',
    nameIt: 'Gola',
    focusIt: 'Espressione',
    cueIt: 'Ascolta prima, poi lascia arrivare la voce con naturalezza.',
    nameEn: 'Throat',
    focusEn: 'Expression',
    cueEn: 'Listen first, then let expression arrive in its own time.',
    soundLabelIt: '741 Hz · Campana Tibetana',
    soundLabelEn: '741 Hz · Singing Bowl',
  },
  {
    id: 'third_eye',
    freqHz: 852,
    color: '#6366f1',
    petals: 2,
    defaultAmbience: 'ocean',
    nameIt: 'Terzo Occhio',
    focusIt: 'Riflessione',
    cueIt: 'Osserva i pensieri passare senza doverli inseguire.',
    nameEn: 'Third Eye',
    focusEn: 'Reflection',
    cueEn: 'Watch thoughts pass without needing to follow them.',
    soundLabelIt: '852 Hz · Onde Oceaniche',
    soundLabelEn: '852 Hz · Ocean Waves',
  },
  {
    id: 'crown',
    freqHz: 963,
    color: '#a855f7',
    petals: 24,
    defaultAmbience: 'space',
    nameIt: 'Corona',
    focusIt: 'Consapevolezza',
    cueIt: 'Lascia che la percezione si apra senza fretta.',
    nameEn: 'Crown',
    focusEn: 'Awareness',
    cueEn: 'Let awareness feel open, spacious and unhurried.',
    soundLabelIt: '963 Hz · Spazio Aperto',
    soundLabelEn: '963 Hz · Floating Space',
  },
];

/**
 * Deterministic 4s inhale / 6s exhale (10s period) breathing phase shared between
 * the 2D ChakraOverlay ring and the 3D CymaticsCanvas particle Orb.
 */
export function getChakraBreathState(nowMs: number): {
  isInhale: boolean;
  phase: number;
} {
  const cycle = ((nowMs % 10000) + 10000) % 10000 / 1000;
  const isInhale = cycle < 4;
  const phase = isInhale
    ? 0.5 - 0.5 * Math.cos((cycle / 4) * Math.PI)
    : 0.5 + 0.5 * Math.cos(((cycle - 4) / 6) * Math.PI);
  return { isInhale, phase };
}
