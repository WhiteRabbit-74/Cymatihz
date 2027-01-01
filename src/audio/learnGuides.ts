export interface LearnGuide {
  id: string;
  section: 'foundations' | 'audio' | 'monuments' | 'app';
  titleIt: string;
  summaryIt: string;
  bodyIt: string[];
  titleEn: string;
  summaryEn: string;
  bodyEn: string[];
  actionLabelIt?: string;
  actionLabelEn?: string;
  action?: {
    mode?: 'freqs' | 'mysteries' | 'music' | 'chakras';
    shape?: 'sphere' | 'chladni_circle' | 'chladni_square' | 'cheops';
    plateMedium?: 'metal' | 'fluid' | 'water3d';
    freqHz?: number;
  };
}

export const LEARN_SECTION_LABELS = {
  it: {
    all: 'Tutte le guide',
    foundations: 'Fisica Onde & Cimatica',
    audio: 'Frequenze, 432 Hz & Chakra',
    monuments: 'Monumenti & Archeoacustica',
    app: 'Come Usare Cymatihz',
  },
  en: {
    all: 'All Guides',
    foundations: 'Wave & Cymatics Physics',
    audio: 'Audio, 432 Hz & Chakras',
    monuments: 'Monuments & Archaeoacoustics',
    app: 'How to Use Cymatihz',
  },
} as const;

export const LEARN_GUIDES: LearnGuide[] = [
  {
    id: 'chladni-plates',
    section: 'foundations',
    titleIt: 'Piastre di Chladni: Perché si formano le linee nodali',
    summaryIt: 'Lamine di alluminio (Kirchhoff / Rayleigh-Ritz) dove la sabbia scappa dai picchi e resta ferma nei nodi.',
    bodyIt: [
      'Quando una piastra rigida vibra a una frequenza di risonanza propria (automodo), alcune zone oscillano su e giù al massimo (antinodi) mentre altre restano ferme (linee nodali, spostamento ≈ 0).',
      'I granelli di sabbia rimbalzano via dagli antinodi e si accumulano lungo le linee nodali disegnando anelli concentrici, croci, stelle o griglie simmetriche.',
      'Su Piastra Circolare (Alluminio) l’app usa le funzioni radiali e angolari di Kirchhoff; su Piastra Quadrata usa gli automodi Rayleigh-Ritz a bordo libero.',
    ],
    titleEn: 'Chladni Plates: How Nodal Lines Form',
    summaryEn: 'Metal Kirchhoff / Rayleigh-Ritz plates where sand bounces off vibrating antinodes and settles on still nodal lines.',
    bodyEn: [
      'When a rigid metal plate is driven at an eigenfrequency, antinodes oscillate strongly while nodal lines remain nearly stationary (displacement ≈ 0).',
      'Sand grains scatter off antinodes and collect cleanly along the nodal contours, tracing rings, crosses, or symmetric grids.',
      'Circle Plate (Aluminum) uses Kirchhoff radial-angular eigenmodes; Square Plate uses free-edge Rayleigh-Ritz eigenmodes.',
    ],
    actionLabelIt: 'Prova Piastra Alluminio →',
    actionLabelEn: 'Try Aluminum Plate →',
    action: { mode: 'freqs', shape: 'chladni_circle', plateMedium: 'metal', freqHz: 440 },
  },
  {
    id: 'faraday-water3d',
    section: 'foundations',
    titleIt: 'Onde di Faraday & Acqua 3D (Bessel / CymaScope)',
    summaryIt: 'Come il suono crea increspature e petali concentrici sull’acqua in un contenitore rotondo.',
    bodyIt: [
      'Nell’acqua o su una membrana liquida, le onde partono dal centro e si riflettono sul bordo circolare interferendo tra loro (onde di Faraday).',
      'Le creste e i ventri seguono le funzioni di Bessel Jₘ(k·r)·cos(m·θ): il parametro m decide quanti petali compaiono attorno al centro, k decide gli anelli concentrici.',
      'In Forme & Piastre trovi sia Fluido (CymaScope a grani) sia Acqua 3D (superficie liquida con riflessi e altezza d’onda reale).',
    ],
    titleEn: 'Faraday Waves & 3D Water (Bessel / CymaScope)',
    summaryEn: 'Why vibrating water in a round dish builds concentric rings and radial petals.',
    bodyEn: [
      'In a circular water dish, radial waves reflect off the rim and interfere into crisp standing Faraday patterns.',
      'Crests and troughs follow Bessel functions Jₘ(k·r)·cos(m·θ), where m controls radial petals and k controls concentric rings.',
      'Inside Shapes & Plates you can switch between Fluid particles (CymaScope) and the 3D Water surface mesh.',
    ],
    actionLabelIt: 'Apri Acqua 3D →',
    actionLabelEn: 'Open 3D Water →',
    action: { mode: 'freqs', shape: 'chladni_circle', plateMedium: 'water3d', freqHz: 440 },
  },
  {
    id: '432-vs-440',
    section: 'audio',
    titleIt: '432 Hz vs 440 Hz: Cosa cambia davvero',
    summaryIt: 'La differenza fisica di intonazione (-31.8 cent, circa -1.8%) spiegata senza miti.',
    bodyIt: [
      'Nel 1955 l’ISO ha fissato il La4 (A4) a 440 Hz come standard internazionale di accordatura orchestrale.',
      'Abbassare il riferimento ad A4 = 432 Hz sposta tutte le note di circa -1.82% (un terzo di semitono), rendendo leggermente più scuro il registro ed entrando in modi nodali vicini ma leggermente traslati sulle piastre.',
      'In alto a destra puoi passare istantaneamente tra A4 = 440 Hz e A4 = 432 Hz su sintetizzatore, tastiera, scale ed etichette note (i brani MP3/WAV caricati mantengono velocità e intonazione originali a 1.0×).',
    ],
    titleEn: '432 Hz vs 440 Hz: The Real Physical Difference',
    summaryEn: 'Understanding the exact -1.82% pitch shift (-31.8 cents) on music and standing waves.',
    bodyEn: [
      'ISO standardized concert A4 = 440 Hz internationally so ensembles match pitch reliably.',
      'Switching to A4 = 432 Hz shifts frequencies down by ~1.82% (-31.8 cents), slightly warming timbre and shifting resonant plate modes accordingly.',
      'Use the Top-Right A4 = 440 / 432 Hz pill to compare both references live across the synth, keyboard, scales, and note readouts (uploaded MP3/WAV files keep native 1.0× speed & pitch).',
    ],
  },
  {
    id: 'chakras-solfeggio-guide',
    section: 'audio',
    titleIt: '7 Chakra & Scala Solfeggio (396–963 Hz)',
    summaryIt: 'Come funziona la scheda Chakras e cosa appartiene alla tradizione meditativa vs fisica.',
    bodyIt: [
      'I 7 Chakra della tradizione yogica vengono associati nella musica meditativa moderna alle frequenze Solfeggio (396, 417, 528, 639, 741, 852, 963 Hz).',
      'Nota trasparente: queste corrispondenze sono simboliche/meditative e non rappresentano frequenze mediche misurate su organi umani.',
      'Nella scheda Chakras trovi toni armonici morbidi, strato Om opzionale (136.1 Hz), suoni naturali (Oceano, Ruscello, Fuoco, Prato) e guida respiratoria 4s/6s.',
    ],
    titleEn: '7 Chakras & Solfeggio Scale (396–963 Hz)',
    summaryEn: 'How the Chakras tab works and the honest distinction between meditative tradition and physics.',
    bodyEn: [
      'Modern sound meditation pairs the 7 yogic chakras with Solfeggio tones from 396 Hz (Root) up to 963 Hz (Crown).',
      'Transparently: these pairings come from contemplative tradition, not peer-reviewed biophysical measurements.',
      'The Chakras tab pairs soft harmonic tones with an optional 136.1 Hz Om drone, nature ambience (Ocean, Brook, Campfire, Meadow), and 4s/6s breath pacing.',
    ],
    actionLabelIt: 'Apri 7 Chakra →',
    actionLabelEn: 'Open 7 Chakras →',
    action: { mode: 'chakras' },
  },
  {
    id: 'archaeoacoustics',
    section: 'monuments',
    titleIt: 'Archeoacustica: Perché Cheope risuona a ~117 Hz',
    summaryIt: 'Cavità in pietra, modi assiali di stanza (c / 2L) e la differenza tra misure reali e ipotesi simboliche.',
    bodyIt: [
      'Ogni stanza chiusa in pietra rigida (come la Camera del Re a Cheope, 10.47 × 5.23 × 5.81 m, o l’Oracolo ipogeo a Malta a ~114 Hz e Newgrange a ~110 Hz) amplifica le frequenze la cui lunghezza d’onda coincide con le pareti.',
      'Nel menu Fonti, ogni voce di Mysteries indica chiaramente se deriva da Acustica Misurata (rilievi con microfoni in loco), Fisica/Natura (es. Schumann 7.83 Hz) oppure Mappatura Simbolica.',
      'Il motore FDTD 3D calcola le riflessioni reali sulle pareti della cavità e applica in Web Audio un riverbero a convoluzione calibrato sul monumento scelto.',
    ],
    titleEn: 'Archaeoacoustics: Why Cheops Resonates near ~117 Hz',
    summaryEn: 'Stone room axial eigenmodes (c / 2L) and transparent separation between field data and symbolic presets.',
    bodyEn: [
      'Rigid stone chambers such as Cheops’ King’s Chamber (10.47 × 5.23 × 5.81 m), Malta Hypogeum (~114 Hz), and Newgrange (~110 Hz) reinforce standing waves matching their dimensions.',
      'Inside Sources, every preset clearly labels whether it is Measured Acoustics, Physics/Nature, or Symbolic Mapping.',
      'The 3D FDTD solver models reflections off chamber walls while Web Audio applies a calibrated monument impulse response.',
    ],
    actionLabelIt: 'Esplora Cheope 117 Hz →',
    actionLabelEn: 'Explore Cheops 117 Hz →',
    action: { mode: 'mysteries', shape: 'cheops', freqHz: 117 },
  },
  {
    id: 'app-workflow',
    section: 'app',
    titleIt: '1 Orb vs 4 Orbs, Clean vs Raw & Modelli 3D (.glb)',
    summaryIt: 'Come sfruttare al massimo musica MP3, bande separate e file .glb personalizzati.',
    bodyIt: [
      '1 Orb mostra il centro tonale unito; 4 Orbs divide lo schermo in Sub/Kick, Melodia, Armonia e Alti in tempo reale (puoi anche isolare una banda sola dal menu in alto a destra).',
      'Clean Harmonic stabilizza il tracciamento YIN per pattern più leggibili su brani densi; Raw Spectrum reagisce a ogni picco grezzo ed è ideale per musica elettronica percussiva.',
      'Caricando un file .glb in Forme & Piastre, l’app voxelizza il modello 3D costruendo un campo SDF reale per tenere i grani dentro la tua mesh.',
    ],
    titleEn: '1 Orb vs 4 Orbs, Clean vs Raw & Custom .glb Models',
    summaryEn: 'Practical tips for getting sharp cymatic patterns from songs and 3D meshes.',
    bodyEn: [
      '1 Orb shows the unified tonal core; 4 Orbs splits the view into Sub/Kick, Melody, Harmony, and Highs independently.',
      'Clean Harmonic smooths YIN pitch tracking for legible geometry; Raw Spectrum reacts aggressively to fast transients.',
      'Uploading a .glb inside Shapes voxelizes the mesh and builds a 3D Signed Distance Field (SDF) to keep particles bounded inside.',
    ],
  },
];
