import * as THREE from 'three';

/**
 * Physical Reference Plate: Aluminum 6061, 300 mm x 1.0 mm (R = 0.15 m, L = 0.30 m)
 * E = 69 GPa, rho = 2700 kg/m^3, Poisson's ratio nu = 0.33, free perimeter edges (Kirchhoff-Love).
 */
export interface CircleModeDef {
  freqHz: number;
  m: number; // nodal diameters
  n: number; // internal nodal circles
  lam: number; // dimensionless Kirchhoff eigenvalue (beta * R)
  ca: number; // modified-to-regular Bessel amplitude ratio C_m / A_m
}

export interface SquareModeDef {
  freqHz: number;
  label: string; // Classic center-clamped Chladni mode (n, m, sign)
  n: number;
  m: number;
  sign: 1 | -1;
}

export interface SphereModeDef {
  freqHz: number; // Exact Neumann eigenfrequency f = (c * x_{nl}) / (2*pi*a) for rigid sphere a = 0.7785 m
  x: number;      // Root of j'_l(x) = 0
  l: number;      // Spherical harmonic degree
  m: number;      // Canonical azimuthal order (selected in (2l+1)-degenerate eigenspace)
  n: number;      // Radial shell index
}

export const SPHERE_MODES: SphereModeDef[] = [
  { freqHz: 145.98, x: 2.081576, l: 1, m: 1, n: 1 },
  { freqHz: 234.38, x: 3.342094, l: 2, m: 2, n: 1 },
  { freqHz: 316.57, x: 4.514100, l: 3, m: 2, n: 1 },
  { freqHz: 396.00, x: 5.646704, l: 4, m: 4, n: 1 },
  { freqHz: 416.59, x: 5.940370, l: 1, m: 1, n: 2 },
  { freqHz: 473.82, x: 6.756456, l: 5, m: 3, n: 1 },
  { freqHz: 511.24, x: 7.289932, l: 2, m: 2, n: 2 },
  { freqHz: 550.59, x: 7.851078, l: 6, m: 4, n: 1 },
  { freqHz: 601.97, x: 8.583755, l: 3, m: 3, n: 2 },
  { freqHz: 645.60, x: 9.205840, l: 1, m: 1, n: 3 },
  { freqHz: 690.10, x: 9.840446, l: 4, m: 2, n: 2 },
  { freqHz: 744.34, x: 10.613855, l: 2, m: 2, n: 3 },
  { freqHz: 776.34, x: 11.070207, l: 5, m: 4, n: 2 },
  { freqHz: 839.64, x: 11.972730, l: 3, m: 3, n: 3 },
  { freqHz: 861.14, x: 12.279334, l: 6, m: 6, n: 2 },
  { freqHz: 932.40, x: 13.295564, l: 4, m: 4, n: 3 },
  { freqHz: 971.01, x: 13.846112, l: 2, m: 2, n: 4 },
  { freqHz: 1023.22, x: 14.590552, l: 5, m: 5, n: 3 },
  { freqHz: 1069.08, x: 15.244514, l: 3, m: 3, n: 4 },
];

export const CIRCLE_MODES: CircleModeDef[] = [
  { freqHz: 57.54, m: 2, n: 0, lam: 2.29391, ca: 0.22190516 },
  { freqHz: 99.17, m: 0, n: 1, lam: 3.01146, ca: -0.08380985 },
  { freqHz: 133.89, m: 3, n: 0, lam: 3.49913, ca: 0.096356899 },
  { freqHz: 224.31, m: 1, n: 1, lam: 4.52914, ca: -0.019007158 },
  { freqHz: 235.4, m: 4, n: 0, lam: 4.63974, ca: 0.045824584 },
  { freqHz: 361.54, m: 5, n: 0, lam: 5.74994, ca: 0.022795918 },
  { freqHz: 385.38, m: 2, n: 1, lam: 5.93654, ca: -0.005565362 },
  { freqHz: 421.08, m: 0, n: 2, lam: 6.2054, ca: 0.0031191407 },
  { freqHz: 511.86, m: 6, n: 0, lam: 6.84169, ca: 0.011660547 },
  { freqHz: 578.7, m: 3, n: 1, lam: 7.27468, ca: -0.0018637187 },
  { freqHz: 654.57, m: 1, n: 2, lam: 7.73686, ca: 0.00070499264 },
  { freqHz: 686.07, m: 7, n: 0, lam: 7.92082, ca: 0.006080577 },
  { freqHz: 802.41, m: 4, n: 1, lam: 8.56611, ca: -0.00067890454 },
  { freqHz: 883.92, m: 8, n: 0, lam: 8.99069, ca: 0.0032162305 },
  { freqHz: 922.67, m: 2, n: 2, lam: 9.18564, ca: 0.00018982197 },
  { freqHz: 960.25, m: 0, n: 3, lam: 9.37084, ca: -0.00012769549 },
  { freqHz: 1055.33, m: 5, n: 1, lam: 9.82382, ca: -0.00026225488 },
  { freqHz: 1223.69, m: 3, n: 2, lam: 10.57846, ca: 5.7156512e-05 },
  { freqHz: 1301.38, m: 1, n: 3, lam: 10.9091, ca: -2.8447327e-05 },
  { freqHz: 1336.65, m: 6, n: 1, lam: 11.05592, ca: -0.0001058392 },
  { freqHz: 1556.39, m: 4, n: 2, lam: 11.93016, ca: 1.861714e-05 },
  { freqHz: 1645.74, m: 7, n: 1, lam: 12.26783, ca: -4.4198108e-05 },
  { freqHz: 1676.68, m: 2, n: 3, lam: 12.3826, ca: -7.2582231e-06 },
  { freqHz: 1715.51, m: 0, n: 4, lam: 12.52518, ca: 5.3683626e-06 },
];

export const SQUARE_MODES: SquareModeDef[] = [
  { freqHz: 36.0, label: '(0,1)−', n: 0, m: 1, sign: -1 },
  { freqHz: 58.0, label: '(0,1)+', n: 0, m: 1, sign: 1 },
  { freqHz: 85.0, label: '(1,2)−', n: 1, m: 2, sign: -1 },
  { freqHz: 118.0, label: '(1,2)+', n: 1, m: 2, sign: 1 },
  { freqHz: 158.0, label: '(0,2)−', n: 0, m: 2, sign: -1 },
  { freqHz: 196.0, label: '(2,3)−', n: 2, m: 3, sign: -1 },
  { freqHz: 233.0, label: '(1,3)−', n: 1, m: 3, sign: -1 },
  { freqHz: 278.0, label: '(1,3)+', n: 1, m: 3, sign: 1 },
  { freqHz: 332.0, label: '(2,4)−', n: 2, m: 4, sign: -1 },
  { freqHz: 386.0, label: '(0,3)−', n: 0, m: 3, sign: -1 },
  { freqHz: 440.0, label: '(2,4)+', n: 2, m: 4, sign: 1 },
  { freqHz: 528.0, label: '(3,5)−', n: 3, m: 5, sign: -1 },
  { freqHz: 605.0, label: '(3,4)+', n: 3, m: 4, sign: 1 },
  { freqHz: 690.0, label: '(2,5)−', n: 2, m: 5, sign: -1 },
  { freqHz: 790.0, label: '(4,6)−', n: 4, m: 6, sign: -1 },
  { freqHz: 895.0, label: '(3,6)+', n: 3, m: 6, sign: 1 },
  { freqHz: 1010.0, label: '(4,7)−', n: 4, m: 7, sign: -1 },
  { freqHz: 1140.0, label: '(5,7)−', n: 5, m: 7, sign: -1 },
];

function besselJ(m: number, x: number): number {
  // Exact Bessel integral quadrature (1/pi) * int_0^pi cos(x*sin(t) - m*t) dt
  // Strictly bounded in [-1, 1] with ~1e-14 accuracy across all x in [0, 30], avoiding power-series cancellation overflow.
  const N = 96;
  let sum = 0;
  for (let i = 0; i < N; i++) {
    const t = ((i + 0.5) * Math.PI) / N;
    sum += Math.cos(x * Math.sin(t) - m * t);
  }
  return sum / N;
}

function modBesselI(m: number, x: number): number {
  const halfX = 0.5 * x;
  let factM = 1;
  for (let i = 2; i <= m; i++) factM *= i;
  let term = Math.pow(halfX, m) / factM;
  let sum = term;
  const halfX2 = halfX * halfX;
  for (let k = 1; k <= 36; k++) {
    term *= halfX2 / (k * (k + m));
    sum += term;
    if (Math.abs(term) < 1e-13 * (Math.abs(sum) + 1e-12)) break;
  }
  return sum;
}

let cachedCircleTex: THREE.DataTexture | null = null;
let cachedSquareTex: THREE.DataTexture | null = null;

function sphBesselJ(l: number, x: number): number {
  if (x < 1e-5) return l === 0 ? 1.0 : 0.0;
  // Miller's downward recurrence for spherical Bessel functions j_l(x) to machine precision
  const L = Math.max(l + 24, Math.ceil(x) + 28);
  const j = new Float64Array(L + 2);
  j[L] = 1e-30;
  for (let k = L - 1; k >= 0; k--) {
    j[k] = ((2 * k + 3) / x) * j[k + 1] - j[k + 2];
  }
  const j0 = Math.sin(x) / x;
  return j[l] * (j0 / j[0]);
}

/**
 * Generates a 128 x 41 HalfFloat RGBA DataTexture:
 *  - rows 0..23: Kirchhoff free-edge circular radial profiles R_{mn}(r) across r in [0, 1]
 *  - rows 24..32: Cylindrical Bessel functions J_0(x)..J_8(x) across x in [0, 30]
 *  - rows 33..40: Peak-normalized spherical Bessel eigenfunctions j_0(x)..j_7(x) across x in [0, 24]
 */
export function getCircleModesTexture(): THREE.DataTexture {
  if (cachedCircleTex) return cachedCircleTex;
  const W = 128;
  const H = 41;
  const data = new Uint16Array(W * H * 4);
  const oneHalf = THREE.DataUtils.toHalfFloat(1.0);

  for (let row = 0; row < CIRCLE_MODES.length; row++) {
    const { m, lam, ca } = CIRCLE_MODES[row];
    const raw = new Float32Array(W);
    let maxAbs = 1e-6;
    for (let i = 0; i < W; i++) {
      const r = i / (W - 1);
      const val = besselJ(m, lam * r) + ca * modBesselI(m, lam * r);
      raw[i] = val;
      if (Math.abs(val) > maxAbs) maxAbs = Math.abs(val);
    }
    for (let i = 0; i < W; i++) {
      const idx = (row * W + i) * 4;
      const hNorm = THREE.DataUtils.toHalfFloat(raw[i] / maxAbs);
      data[idx] = hNorm;
      data[idx + 1] = hNorm;
      data[idx + 2] = hNorm;
      data[idx + 3] = oneHalf;
    }
  }

  for (let m = 0; m <= 8; m++) {
    const row = 24 + m;
    for (let i = 0; i < W; i++) {
      const x = (i / (W - 1)) * 30.0;
      const hVal = THREE.DataUtils.toHalfFloat(besselJ(m, x));
      const idx = (row * W + i) * 4;
      data[idx] = hVal;
      data[idx + 1] = hVal;
      data[idx + 2] = hVal;
      data[idx + 3] = oneHalf;
    }
  }

  for (let l = 0; l <= 7; l++) {
    const row = 33 + l;
    const raw = new Float32Array(W);
    let maxAbs = 1e-6;
    for (let i = 0; i < W; i++) {
      const x = (i / (W - 1)) * 24.0;
      const val = sphBesselJ(l, x);
      raw[i] = val;
      if (Math.abs(val) > maxAbs) maxAbs = Math.abs(val);
    }
    for (let i = 0; i < W; i++) {
      const hVal = THREE.DataUtils.toHalfFloat(raw[i] / maxAbs);
      const idx = (row * W + i) * 4;
      data[idx] = hVal;
      data[idx + 1] = hVal;
      data[idx + 2] = hVal;
      data[idx + 3] = oneHalf;
    }
  }

  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cachedCircleTex = tex;
  return tex;
}

/**
 * Returns a lightweight cached placeholder DataTexture (square modes are evaluated
 * analytically in GLSL with exact C^infty cosines and zero grid quantization).
 */
export function getSquareModesTexture(): THREE.DataTexture {
  if (cachedSquareTex) return cachedSquareTex;
  const tex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  cachedSquareTex = tex;
  return tex;
}

export interface SphereModalState {
  modeA: [number, number, number, number]; // [x, l, m, weight]
  modeB: [number, number, number, number]; // [x, l, m, weight]
}

/**
 * Exact Cosmic-Octave scaling for sub-audible frequencies (< 20 Hz such as Schumann 7.83 Hz,
 * Delta/Theta/Alpha brainwaves, or planetary rhythms) so 3D cavities & FDTD display
 * crisp resonant standing waves while HUD transparently notes the octave shift.
 */
export function mapSubAudibleToOctave(freqHz: number): { visualHz: number; octaveShift: number } {
  let visualHz = Math.max(0.05, freqHz);
  let octaveShift = 0;
  if (visualHz < 20) {
    while (visualHz < 75 && octaveShift < 14) {
      visualHz *= 2;
      octaveShift++;
    }
  }
  return { visualHz, octaveShift };
}

/**
 * Computes Lorentzian cavity resonance weights across exact rigid-sphere Neumann roots
 * (j'_l(x_{nl}) = 0) so Sphere 3D harmonics transition smoothly without discrete jumps.
 */
export function computeSphereModalState(freqHz: number, qFactor = 16.0): SphereModalState {
  const { visualHz } = mapSubAudibleToOctave(freqHz);
  if (visualHz < SPHERE_MODES[0].freqHz) {
    const t = Math.max(0, Math.min(1, (visualHz - 20) / (SPHERE_MODES[0].freqHz - 20)));
    return {
      modeA: [SPHERE_MODES[0].x + t * 0.45, 2, 2, 0.72],
      modeB: [SPHERE_MODES[1].x * (0.72 + t * 0.22), 1, 1, 0.28],
    };
  }
  const ranked: Array<{ mode: SphereModeDef; score: number }> = [];
  for (let k = 0; k < SPHERE_MODES.length; k++) {
    const mode = SPHERE_MODES[k];
    const ratio = visualHz / mode.freqHz;
    const detune = ratio * ratio - 1.0;
    const damp = ratio / qFactor;
    const score = 1.0 / Math.sqrt(detune * detune + damp * damp);
    ranked.push({ mode, score });
  }
  ranked.sort((a, b) => b.score - a.score);
  const a = ranked[0];
  const b = ranked[1] ?? ranked[0];
  const bWeightRaw = b.score > a.score * 0.16 ? b.score : 0;
  const sum = a.score + bWeightRaw || 1;
  return {
    modeA: [a.mode.x, a.mode.l, a.mode.m, a.score / sum],
    modeB: [b.mode.x, b.mode.l, b.mode.m, bWeightRaw / sum],
  };
}

export interface ChladniModalState {
  modeIdx: [number, number, number, number];
  modeWeight: [number, number, number, number];
  modeM: [number, number, number, number];
  resonance: number; // 0.08..1.0 (1.0 when sitting directly on a true eigenfrequency)
  dominantFreqHz: number;
  dominantLabel: string;
}

/**
 * Computes Lorentzian forced-resonance modal superposition (Q ~ 13) for active frequencies
 * on either the 300mm x 1.0mm Aluminum Circular or Square Kirchhoff plate.
 */
export function computeChladniModalState(
  shape: 'chladni_circle' | 'chladni_square',
  freqs: [number, number, number, number],
  weights: [number, number, number, number],
  qFactor = 20.0,
  allowAsymmetricM1 = false
): ChladniModalState {
  const isCircle = shape === 'chladni_circle';
  const count = isCircle ? CIRCLE_MODES.length : SQUARE_MODES.length;
  const scores = new Float32Array(count);

  let totalWeight = 0;
  for (let fi = 0; fi < 4; fi++) {
    const f = freqs[fi];
    const w = weights[fi];
    if (w <= 0.001 || f <= 0.1) continue;
    totalWeight += w;

    for (let k = 0; k < count; k++) {
      // On a center-driven circular plate, suppress m=1 asymmetric dipole tilt modes;
      // unlock m=1 whenever the physical transducer is shifted off-center (Edge / Stereo).
      if (isCircle && !allowAsymmetricM1 && CIRCLE_MODES[k].m === 1) continue;
      const fMode = isCircle ? CIRCLE_MODES[k].freqHz : SQUARE_MODES[k].freqHz;
      const ratio = f / fMode;
      const detune = ratio * ratio - 1.0;
      const damp = ratio / qFactor;
      const admittance = 1.0 / Math.sqrt(detune * detune + damp * damp);

      // Physical driver coupling: on circular plates m=0 couples strongest;
      // on square plates crisp minus (clamped-center) crosses & plus rings couple equally cleanly.
      let coupling = 1.0;
      if (isCircle) {
        const m = CIRCLE_MODES[k].m;
        coupling = m === 0 ? 1.0 : Math.max(0.68, 0.96 - m * 0.032);
      } else {
        coupling = SQUARE_MODES[k].sign === -1 ? 1.0 : 0.92;
      }

      // Normalize admittance by Q so exact peak admittance * coupling ~ 1.0
      scores[k] += (admittance / qFactor) * coupling * w;
    }
  }

  if (totalWeight > 0.001) {
    for (let k = 0; k < count; k++) scores[k] /= totalWeight;
  }

  // Pick top 4 eigenmodes by Lorentzian score
  const ranked: Array<{ idx: number; score: number }> = [];
  for (let k = 0; k < count; k++) {
    ranked.push({ idx: k, score: scores[k] });
  }
  ranked.sort((a, b) => b.score - a.score);

  const top4 = ranked.slice(0, 4);
  const topScore = top4[0]?.score ?? 0.18;
  const resonance = Math.max(0.18, Math.min(1.0, topScore * 1.24));

  if (!isCircle) {
    const dom0 = SQUARE_MODES[top4[0]?.idx ?? 0];
    const cand1Idx = top4[1]?.idx ?? top4[0]?.idx ?? 0;
    const dom1 = SQUARE_MODES[cand1Idx];
    const compat1 =
      top4[1] && top4[1].score > topScore * 0.18 && dom1.sign === dom0.sign ? top4[1].score : 0;
    const sumSq = (top4[0]?.score ?? 1) + compat1 || 1;
    return {
      modeIdx: [dom0.n, dom0.m, dom0.sign, dom1.n],
      modeWeight: [(top4[0]?.score ?? 1) / sumSq, compat1 / sumSq, 0, 0],
      modeM: [dom1.m, dom1.sign, 0, 0],
      resonance,
      dominantFreqHz: dom0.freqHz,
      dominantLabel: dom0.label,
    };
  }

  const domM = CIRCLE_MODES[top4[0]?.idx ?? 0].m;

  // Keep only symmetry-compatible co-oscillating modes on the circular plate:
  // matching angular order m === domM preserves exact concentric circles for m=0
  // and exact centered m-stars without elliptical cos(2*theta) or odd/even skew.
  const rawW = top4.map((entry, idx) => {
    if (idx === 0) return entry.score;
    if (entry.score <= topScore * 0.12) return 0;
    return CIRCLE_MODES[entry.idx].m === domM ? entry.score : 0;
  });
  const sumW = rawW.reduce((a, b) => a + b, 0) || 1;

  const modeIdx: [number, number, number, number] = [
    top4[0]?.idx ?? 0,
    top4[1]?.idx ?? 0,
    top4[2]?.idx ?? 0,
    top4[3]?.idx ?? 0,
  ];
  const modeWeight: [number, number, number, number] = [
    rawW[0] / sumW,
    rawW[1] / sumW,
    rawW[2] / sumW,
    rawW[3] / sumW,
  ];
  const modeM: [number, number, number, number] = [
    CIRCLE_MODES[modeIdx[0]].m,
    CIRCLE_MODES[modeIdx[1]].m,
    CIRCLE_MODES[modeIdx[2]].m,
    CIRCLE_MODES[modeIdx[3]].m,
  ];

  const domIdx = modeIdx[0];
  return {
    modeIdx,
    modeWeight,
    modeM,
    resonance,
    dominantFreqHz: CIRCLE_MODES[domIdx].freqHz,
    dominantLabel: `(${CIRCLE_MODES[domIdx].m},${CIRCLE_MODES[domIdx].n})`,
  };
}

export interface PlateResonanceMatch {
  freqHz: number;
  label: string;
  m: number;
  n: number;
}

/**
 * Finds the nearest exact Chladni plate eigenmode (circular Kirchhoff-Bessel or square Chladni).
 */
export function snapFreqToPlateMode(
  freqHz: number,
  shape: 'chladni_circle' | 'chladni_square',
  allowAsymmetricM1 = false
): PlateResonanceMatch {
  const safeHz = Math.max(20, Math.min(2000, freqHz));
  if (shape === 'chladni_circle') {
    let best = CIRCLE_MODES[0];
    let bestDist = Infinity;
    for (let i = 0; i < CIRCLE_MODES.length; i++) {
      if (!allowAsymmetricM1 && CIRCLE_MODES[i].m === 1) continue;
      const dist = Math.abs(Math.log2(CIRCLE_MODES[i].freqHz / safeHz));
      if (dist < bestDist) {
        bestDist = dist;
        best = CIRCLE_MODES[i];
      }
    }
    return {
      freqHz: best.freqHz,
      label: `(${best.m},${best.n})`,
      m: best.m,
      n: best.n,
    };
  }

  let best = SQUARE_MODES[0];
  let bestDist = Infinity;
  for (let i = 0; i < SQUARE_MODES.length; i++) {
    const dist = Math.abs(Math.log2(SQUARE_MODES[i].freqHz / safeHz));
    if (dist < bestDist) {
      bestDist = dist;
      best = SQUARE_MODES[i];
    }
  }
  return {
    freqHz: best.freqHz,
    label: best.label,
    m: best.m,
    n: best.n,
  };
}
