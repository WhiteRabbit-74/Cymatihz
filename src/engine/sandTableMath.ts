export type SandPatternMode = 'two_tone' | 'sound_ripple' | 'rose';

export type SandRimMode = 'plain' | 'your_color' | 'follow_ball' | 'two_colors' | 'theme';

export type SandThemeId =
  | 'cyan'
  | 'rainbow'
  | 'fire'
  | 'earth'
  | 'white'
  | 'gold'
  | 'rho_fade'
  | 'spread'
  | 'split'
  | 'fan'
  | 'ripples'
  | 'comet';

export interface SandRatioPreset {
  id: string;
  label: string;
  ratio: number;
  closes: boolean;
}

export const SAND_RATIO_PRESETS: SandRatioPreset[] = [
  { id: 'pi', label: 'π', ratio: Math.PI, closes: false },
  { id: 'phi', label: 'φ', ratio: (1 + Math.sqrt(5)) / 2, closes: false },
  { id: 'e', label: 'e', ratio: Math.E, closes: false },
  { id: 'sqrt2', label: '√2', ratio: Math.SQRT2, closes: false },
  { id: '3_2', label: '3 : 2', ratio: 1.5, closes: true },
  { id: '5_4', label: '5 : 4', ratio: 1.25, closes: true },
  { id: '22_7', label: '22 : 7', ratio: 22 / 7, closes: true },
  { id: '355_113', label: '355 : 113', ratio: 355 / 113, closes: true },
];

export const SAND_RIM_THEMES: Array<{
  id: SandThemeId;
  label: string;
  labelIt: string;
  preview: string;
}> = [
  { id: 'cyan', label: 'Cyan', labelIt: 'Ciano', preview: '#22d3ee' },
  { id: 'rainbow', label: 'Rainbow', labelIt: 'Arcobaleno', preview: 'linear-gradient(90deg,#f43f5e,#f59e0b,#10b981,#3b82f6)' },
  { id: 'fire', label: 'Fire', labelIt: 'Fuoco', preview: 'linear-gradient(90deg,#ea580c,#fbbf24)' },
  { id: 'earth', label: 'Earth', labelIt: 'Terra', preview: 'linear-gradient(90deg,#a16207,#65a30d)' },
  { id: 'white', label: 'White', labelIt: 'Bianco', preview: '#f8fafc' },
  { id: 'gold', label: 'Gold', labelIt: 'Oro', preview: 'linear-gradient(90deg,#ca8a04,#fde047)' },
  { id: 'rho_fade', label: 'Rho Fade', labelIt: 'Sfumato', preview: 'linear-gradient(90deg,#8b5cf6,#ec4899)' },
  { id: 'spread', label: 'Spread', labelIt: 'Spettro', preview: 'linear-gradient(90deg,#06b6d4,#a855f7)' },
  { id: 'split', label: 'Split', labelIt: 'Bicolore', preview: 'linear-gradient(90deg,#3b82f6 50%,#f97316 50%)' },
  { id: 'fan', label: 'Fan', labelIt: 'Ventaglio', preview: 'linear-gradient(90deg,#14b8a6,#f43f5e)' },
  { id: 'ripples', label: 'Ripples', labelIt: 'Onde', preview: 'linear-gradient(90deg,#38bdf8,#818cf8)' },
  { id: 'comet', label: 'Comet', labelIt: 'Cometa', preview: 'linear-gradient(90deg,#1e3a8a,#bae6fd)' },
];

export const SAND_COLOR_SWATCHES = [
  '#3d8bff',
  '#9b6bff',
  '#ff5e8a',
  '#ffb347',
  '#5be37a',
  '#22d3c5',
];

export interface SandTableConfig {
  patternMode: SandPatternMode;
  ratioId: string;
  turns: number;
  toneHz: number;
  rings: number;
  waveDepth: number;
  petals: number;
  drift: number;
  speedExp: number; // -2..4 => 0.25x..16x
  rimMode: SandRimMode;
  rimTheme: SandThemeId;
  rimColor: string;
  rimBrightness: number; // 0.2..1.0
  audioSync: boolean;
}

export const DEFAULT_SAND_TABLE_CONFIG: SandTableConfig = {
  patternMode: 'two_tone',
  ratioId: 'pi',
  turns: 60,
  toneHz: 440,
  rings: 24,
  waveDepth: 0.35,
  petals: 7,
  drift: 0.04,
  speedExp: 0,
  rimMode: 'plain',
  rimTheme: 'cyan',
  rimColor: '#3d8bff',
  rimBrightness: 0.85,
  audioSync: false,
};

export interface SandPoint {
  x: number;
  y: number;
  rho: number;
  theta: number;
}

/**
 * Generates normalized polar points inside the unit sand disk (rho <= 0.955).
 * Matches CymaVis kinetic ball geometry for Two-tone curve, Sound ripple, and Rose.
 */
export function generateSandPath(cfg: SandTableConfig): SandPoint[] {
  const pts: SandPoint[] = [];

  if (cfg.patternMode === 'two_tone') {
    const preset = SAND_RATIO_PRESETS.find((r) => r.id === cfg.ratioId) ?? SAND_RATIO_PRESETS[0];
    const k = preset.ratio;
    const turns = Math.max(2, Math.min(120, Math.round(cfg.turns)));
    const stepsPerTurn = 420;
    const totalSteps = turns * stepsPerTurn;
    const arm = 0.475;
    for (let i = 0; i <= totalSteps; i++) {
      const t = (i / stepsPerTurn) * Math.PI * 2;
      const x = arm * (Math.cos(t) + Math.cos(k * t));
      const y = arm * (Math.sin(t) + Math.sin(k * t));
      const rho = Math.hypot(x, y);
      const theta = Math.atan2(y, x);
      pts.push({ x, y, rho, theta });
    }
    return pts;
  }

  if (cfg.patternMode === 'sound_ripple') {
    const rings = Math.max(4, Math.min(40, Math.round(cfg.rings)));
    const lobes = Math.max(1, cfg.toneHz / 44);
    const depth = Math.max(0.05, Math.min(0.8, cfg.waveDepth));
    const stepsPerRing = Math.max(280, Math.ceil(lobes * 22));
    const totalSteps = rings * stepsPerRing;
    const maxT = rings * Math.PI * 2;
    const ampScale = (depth / rings) * 0.72;
    for (let i = 0; i <= totalSteps; i++) {
      const frac = i / totalSteps;
      const t = frac * maxT;
      const baseR = frac * 0.93;
      const env = Math.sin(Math.PI * Math.min(1, frac * 1.02));
      const r = Math.max(0, Math.min(0.955, baseR + ampScale * env * Math.sin(lobes * t)));
      pts.push({
        x: r * Math.cos(t),
        y: r * Math.sin(t),
        rho: r,
        theta: t,
      });
    }
    return pts;
  }

  // Polar Rose with phase precession (Drift)
  const petals = Math.max(2, Math.min(24, Math.round(cfg.petals)));
  const drift = Math.max(0, Math.min(0.2, cfg.drift));
  const turns = drift < 0.005 ? Math.max(4, petals) : Math.round(28 + drift * 220);
  const stepsPerTurn = 360;
  const totalSteps = turns * stepsPerTurn;
  const freqFactor = petals * (1 - drift * 0.14);
  for (let i = 0; i <= totalSteps; i++) {
    const t = (i / stepsPerTurn) * Math.PI * 2;
    const wave = 0.5 + 0.5 * Math.cos(freqFactor * t);
    const r = 0.08 + 0.87 * Math.pow(wave, 0.85);
    pts.push({
      x: r * Math.cos(t),
      y: r * Math.sin(t),
      rho: r,
      theta: t,
    });
  }
  return pts;
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [61, 139, 255];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function hslToCss(h: number, s: number, l: number, a = 1): string {
  return `hsla(${((h % 360) + 360) % 360}, ${s}%, ${l}%, ${a})`;
}

/**
 * Returns a luminous LED rim color for a canvas angle/radius given active Rim lighting mode.
 */
export function getRimLedCss(
  cfg: SandTableConfig,
  angleRad: number,
  ballAngleRad: number,
  alpha = 1
): string {
  if (cfg.rimMode === 'plain') {
    return `rgba(255, 240, 214, ${alpha})`;
  }
  if (cfg.rimMode === 'your_color') {
    const [r, g, b] = hexToRgb(cfg.rimColor);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (cfg.rimMode === 'two_colors') {
    const [r1, g1, b1] = hexToRgb(cfg.rimColor);
    // Warm complementary opposite color
    const r2 = Math.min(255, 255 - r1 * 0.4 + 40);
    const g2 = Math.min(255, Math.round(g1 * 0.55 + 90));
    const b2 = Math.min(255, 255 - b1 * 0.65);
    const side = 0.5 + 0.5 * Math.cos(angleRad);
    const r = Math.round(r1 * side + r2 * (1 - side));
    const g = Math.round(g1 * side + g2 * (1 - side));
    const b = Math.round(b1 * side + b2 * (1 - side));
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (cfg.rimMode === 'follow_ball') {
    const [r, g, b] = hexToRgb(cfg.rimColor);
    let diff = Math.abs(angleRad - ballAngleRad) % (Math.PI * 2);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const focus = Math.pow(Math.max(0, 1 - diff / (Math.PI * 0.65)), 1.6);
    const a = alpha * (0.14 + 0.86 * focus);
    return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
  }

  // Color theme modes
  const deg = (angleRad * 180) / Math.PI;
  switch (cfg.rimTheme) {
    case 'cyan':
      return `rgba(34, 211, 238, ${alpha})`;
    case 'white':
      return `rgba(248, 250, 252, ${alpha})`;
    case 'fire':
      return hslToCss(18 + 26 * Math.sin(angleRad * 2), 95, 58, alpha);
    case 'earth':
      return hslToCss(42 + 45 * Math.sin(angleRad * 2), 68, 48, alpha);
    case 'gold':
      return hslToCss(44 + 10 * Math.cos(angleRad * 3), 92, 60, alpha);
    case 'rainbow':
      return hslToCss(deg + 180, 90, 62, alpha);
    case 'rho_fade':
      return hslToCss(275 + 45 * Math.sin(angleRad), 85, 64, alpha);
    case 'spread':
      return hslToCss(195 + 85 * Math.sin(angleRad * 2), 88, 60, alpha);
    case 'split':
      return Math.cos(angleRad) >= 0
        ? `rgba(59, 130, 246, ${alpha})`
        : `rgba(249, 115, 22, ${alpha})`;
    case 'fan':
      return hslToCss(170 + 170 * (0.5 + 0.5 * Math.sin(angleRad * 3)), 86, 58, alpha);
    case 'ripples':
      return hslToCss(208 + 38 * Math.sin(angleRad * 5), 90, 64, alpha);
    case 'comet': {
      let diff = Math.abs(angleRad - ballAngleRad) % (Math.PI * 2);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      const tail = Math.pow(Math.max(0, 1 - diff / Math.PI), 1.5);
      return `rgba(147, 197, 253, ${(alpha * (0.2 + 0.8 * tail)).toFixed(3)})`;
    }
    default:
      return `rgba(34, 211, 238, ${alpha})`;
  }
}
