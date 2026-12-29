import type { ChakraId } from '../audio/chakras';

export type PlayMode = 'freqs' | 'mysteries' | 'music' | 'chakras' | 'tools';

export type ToolId = 'sand_table';

export type ContainerShape =
  | 'sphere'
  | 'cube'
  | 'cylinder'
  | 'pyramid'
  | 'torus'
  | 'chladni_circle'
  | 'chladni_square'
  | 'cheops'
  | 'khafre_malanga'
  | 'giza_plateau'
  | 'bent_pyramid'
  | 'red_pyramid'
  | 'djoser_saqqara'
  | 'gobekli_tepe'
  | 'newgrange'
  | 'step_pyramid'
  | 'dome_temple'
  | 'hypogeum'
  | 'chavin_huantar'
  | 'epidaurus'
  | 'hagia_sophia'
  | 'pisa_baptistery'
  | 'gol_gumbaz'
  | 'merkaba'
  | 'megalith'
  | 'custom_glb';

export type CameraAngle =
  | 'symmetrical'
  | 'front'
  | 'above'
  | 'edge'
  | 'high'
  | 'threeQuarter';

export type OrbitMode = 'tumble' | 'sway' | 'still' | 'fly' | 'turn';

export type MirrorMode = 'off' | 'two' | 'four';

export type GrainsLevel = 'few' | 'some' | 'more' | 'many';

export type QualityPreset = 'auto' | 'low' | 'medium' | 'high';

export type ChordLayout = 'layers' | 'grid';

export type InstrumentType =
  | 'pure'
  | 'tanpura'
  | 'bowl'
  | 'handpan'
  | 'bansuri'
  | 'piano'
  | 'koto'
  | 'synth'
  | 'pluck';

export type ScaleName =
  | 'Any pitch'
  | 'Chromatic'
  | 'Major'
  | 'Minor'
  | 'Pentatonic'
  | 'Hirajoshi'
  | 'Raga Bhairav'
  | 'Raga Yaman'
  | 'Dorian'
  | 'Solfeggio';

export type ChordName =
  | 'Single'
  | 'Octave'
  | 'Fifth'
  | 'Major'
  | 'Minor'
  | 'Sus4'
  | 'Maj7'
  | 'Min7';

export type TuningStandard = 440 | 432;

export type MusicAnalysisMode = 'clean' | 'raw';

export type MusicSourceType = 'none' | 'file' | 'demo' | 'mic';

export type ChakraAmbience =
  | 'auto'
  | 'off'
  | 'ocean'
  | 'brook'
  | 'campfire'
  | 'meadow'
  | 'bowl'
  | 'space'
  | 'tambura';

export type MysteryCategory = 'all' | 'monuments' | 'molecules' | 'cosmos' | 'brainwaves';

export type EvidenceType = 'measured' | 'physics' | 'symbolic';

export interface MysteryPreset {
  id: string;
  category: Exclude<MysteryCategory, 'all'>;
  evidenceType: EvidenceType;
  name: string;
  subtitle: string;
  freqHz: number;
  recommendedShape: ContainerShape;
  description: string;
  isCustom?: boolean;
}

export type Language = 'it' | 'en';

export type GridFocusBand = 'all' | 0 | 1 | 2 | 3;

export type PlateMedium = 'metal' | 'fluid' | 'water3d';

export type ColorTheme =
  | 'custom'
  | 'cyan'
  | 'rainbow'
  | 'fire'
  | 'earth'
  | 'gold'
  | 'ripples'
  | 'split'
  | 'comet';

export interface CymaticsState {
  language: Language;
  mode: PlayMode;
  freqHz: number;
  tuningHz: TuningStandard;
  scale: ScaleName;
  chord: ChordName;
  grains: GrainsLevel;
  quality: QualityPreset;
  mirror: MirrorMode;
  orbit: OrbitMode;
  shape: ContainerShape;
  angle: CameraAngle;
  chordLayout: ChordLayout;
  gridFocusBand: GridFocusBand;
  instrument: InstrumentType;
  detuneHz: number;
  pulse: boolean;
  reverb: boolean;
  soundOn: boolean;
  locked: boolean;
  showWireframe: boolean;
  innerOrbInsideShapes: boolean;
  mysteryId: string;
  chakraId: ChakraId;
  chakraOm: boolean;
  chakraBreathGuide: boolean;
  chakraLotusBg: boolean;
  chakraAmbience: ChakraAmbience;
  chakraVolume: number;
  musicAnalysisMode: MusicAnalysisMode;
  musicSensitivity: number;
  particleColor: string;
  colorTheme: ColorTheme;
  plateMedium: PlateMedium;
  activeTool: ToolId;
}

export interface MusicFeatures {
  active: boolean;
  dominantFreq: number;
  harmonicFreq: number;
  subEnergy: number;
  midEnergy: number;
  highEnergy: number;
  overallEnergy: number;
  beatPulse: number;
  spectralCentroidHz: number;
  bandFreqs: [number, number, number, number];
  bandEnergies: [number, number, number, number];
}

export const GRAINS_COUNT_MAP: Record<GrainsLevel, number> = {
  few: 18000,
  some: 48000,
  more: 76000,
  many: 110000,
};

export const SHAPE_LABELS: Record<ContainerShape, string> = {
  sphere: 'Sphere (Orb)',
  cube: 'Cube',
  cylinder: 'Cylinder',
  pyramid: 'Pyramid',
  torus: 'Torus',
  chladni_circle: 'Piastra Cimatica (Cerchio)',
  chladni_square: 'Piastra Cimatica (Quadrata)',
  cheops: 'Cheope (Khufu, Giza)',
  khafre_malanga: 'Chefren · Studio di Malanga (SAR)',
  giza_plateau: 'Piana di Giza (3 Piramidi)',
  bent_pyramid: 'Piramide Romboidale (Dahshur)',
  red_pyramid: 'Piramide Rossa (Dahshur)',
  djoser_saqqara: 'Piramide di Djoser (Saqqara)',
  gobekli_tepe: 'Göbekli Tepe (Recinto D)',
  newgrange: 'Newgrange (Tomba a Corridoio)',
  step_pyramid: 'Kukulcán (Chichén Itzá)',
  dome_temple: 'Cupola / Pantheon',
  hypogeum: 'Hypogeum di Malta (Ħal Saflieni)',
  chavin_huantar: 'Chavín de Huántar (Perù)',
  epidaurus: 'Teatro di Epidauro (Grecia)',
  hagia_sophia: 'Santa Sofia / Hagia Sophia',
  pisa_baptistery: 'Battistero di Pisa',
  gol_gumbaz: 'Gol Gumbaz (Bijapur, India)',
  merkaba: 'Merkaba (Stella 3D)',
  megalith: 'Stonehenge (Cerchio)',
  custom_glb: 'Modello 3D (.glb)',
};

export const ANGLE_LABELS: Record<CameraAngle, string> = {
  symmetrical: 'Symmetrical side',
  front: 'Front',
  above: 'Above (Top-Down)',
  edge: 'Edge',
  high: 'High up',
  threeQuarter: 'Three-quarter',
};

export const DEFAULT_STATE: CymaticsState = {
  language: 'it',
  mode: 'freqs',
  freqHz: 233.08,
  tuningHz: 440,
  scale: 'Hirajoshi',
  chord: 'Single',
  grains: 'some',
  quality: 'auto',
  mirror: 'off',
  orbit: 'still',
  shape: 'sphere',
  angle: 'symmetrical',
  chordLayout: 'layers',
  gridFocusBand: 'all',
  instrument: 'pure',
  detuneHz: 0,
  pulse: false,
  reverb: true,
  soundOn: false,
  locked: false,
  showWireframe: false,
  innerOrbInsideShapes: true,
  mysteryId: 'kings-chamber',
  chakraId: 'heart',
  chakraOm: true,
  chakraBreathGuide: true,
  chakraLotusBg: true,
  chakraAmbience: 'auto',
  chakraVolume: 0.75,
  musicAnalysisMode: 'clean',
  musicSensitivity: 1.0,
  particleColor: '#ffffff',
  colorTheme: 'custom',
  plateMedium: 'metal',
  activeTool: 'sand_table',
};
