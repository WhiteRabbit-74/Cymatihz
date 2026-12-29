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
  label: string; // D4 symmetry sector (EE+, EE-, OO+, OO-, EO+)
  lam: number; // dimensionless Rayleigh-Ritz eigenvalue
  terms: Array<[number, number, number]>; // [beam_i, beam_j, coeff]
}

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
  { freqHz: 35.84, label: 'OO+', lam: 13.112, terms: [[1, 1, 0.9986], [1, 3, 0.0371], [3, 1, 0.0371]] },
  { freqHz: 49.33, label: 'EE-', lam: 18.043, terms: [[0, 2, 0.7066], [2, 0, -0.7066]] },
  { freqHz: 59.59, label: 'EE+', lam: 21.796, terms: [[0, 2, 0.7069], [2, 0, 0.7069]] },
  { freqHz: 91.76, label: 'EO+', lam: 33.567, terms: [[0, 3, 0.0532], [1, 2, 0.7034], [2, 1, 0.7034], [2, 3, 0.0475], [3, 0, 0.0532], [3, 2, 0.0475]] },
  { freqHz: 158.84, label: 'EO+', lam: 58.102, terms: [[0, 3, 0.7041], [1, 2, -0.0542], [2, 1, -0.0542], [3, 0, 0.7041]] },
  { freqHz: 171.36, label: 'EE+', lam: 62.681, terms: [[2, 2, -0.9948], [2, 4, 0.0663], [4, 2, 0.0663]] },
  { freqHz: 184.92, label: 'OO-', lam: 67.642, terms: [[1, 3, 0.7068], [3, 1, -0.7068]] },
  { freqHz: 202.59, label: 'OO+', lam: 74.105, terms: [[1, 1, 0.0516], [1, 3, -0.7022], [3, 1, -0.7022], [3, 3, -0.1037]] },
  { freqHz: 284.31, label: 'EO+', lam: 103.996, terms: [[1, 2, -0.044], [1, 4, 0.0869], [2, 1, -0.044], [2, 3, 0.6963], [3, 2, 0.6963], [3, 4, -0.065], [4, 1, 0.0869], [4, 3, -0.065]] },
  { freqHz: 312.03, label: 'EE-', lam: 114.14, terms: [[0, 4, -0.7041], [2, 4, -0.0536], [4, 0, 0.7041], [4, 2, 0.0536]] },
  { freqHz: 322.01, label: 'EE+', lam: 117.789, terms: [[0, 4, 0.7063], [4, 0, 0.7063]] },
  { freqHz: 350.02, label: 'EO+', lam: 128.035, terms: [[1, 4, 0.6985], [2, 3, -0.0803], [3, 2, -0.0803], [3, 4, 0.0592], [4, 1, 0.6985], [4, 3, 0.0592]] },
  { freqHz: 414.05, label: 'OO+', lam: 151.456, terms: [[1, 3, 0.0707], [1, 5, -0.0456], [3, 1, 0.0707], [3, 3, -0.9852], [3, 5, 0.0847], [5, 1, -0.0456], [5, 3, 0.0847]] },
  { freqHz: 434.68, label: 'EE-', lam: 159.002, terms: [[0, 4, 0.0536], [2, 4, -0.7049], [4, 0, -0.0536], [4, 2, 0.7049]] },
  { freqHz: 452.95, label: 'EE+', lam: 165.684, terms: [[2, 2, 0.0907], [2, 4, 0.693], [2, 6, -0.0315], [4, 2, 0.693], [4, 4, -0.1672], [6, 2, -0.0315]] },
  { freqHz: 529.28, label: 'EO+', lam: 193.608, terms: [[0, 5, 0.702], [3, 4, -0.0681], [4, 3, -0.0681], [5, 0, 0.702]] },
  { freqHz: 550.24, label: 'OO-', lam: 201.273, terms: [[1, 5, -0.7059], [5, 1, 0.7059]] },
  { freqHz: 569.33, label: 'OO+', lam: 208.256, terms: [[1, 5, -0.7012], [3, 3, 0.0483], [3, 5, -0.0819], [5, 1, -0.7012], [5, 3, -0.0819]] },
  { freqHz: 583.16, label: 'EO+', lam: 213.314, terms: [[0, 5, -0.0695], [1, 4, 0.0498], [2, 3, -0.0646], [2, 5, 0.0931], [3, 2, -0.0646], [3, 4, -0.6869], [3, 6, 0.0445], [4, 1, 0.0498], [4, 3, -0.6869], [4, 5, 0.0712], [5, 0, -0.0695], [5, 2, 0.0931], [5, 4, 0.0712], [6, 3, 0.0445]] },
  { freqHz: 654.23, label: 'EO+', lam: 239.314, terms: [[1, 6, -0.039], [2, 3, -0.0376], [2, 5, -0.6925], [3, 2, -0.0376], [3, 4, -0.0773], [4, 3, -0.0773], [4, 5, 0.0985], [5, 2, -0.6925], [5, 4, 0.0985], [6, 1, -0.039]] },
  { freqHz: 764.25, label: 'EE+', lam: 279.555, terms: [[0, 6, 0.1029], [2, 4, -0.1082], [2, 6, 0.0596], [4, 2, -0.1082], [4, 4, -0.9633], [4, 6, 0.0959], [6, 0, 0.1029], [6, 2, 0.0596], [6, 4, 0.0959]] },
  { freqHz: 789.08, label: 'OO-', lam: 288.638, terms: [[3, 5, -0.706], [5, 3, 0.706]] },
  { freqHz: 791.63, label: 'EE-', lam: 289.572, terms: [[0, 6, 0.7033], [2, 6, 0.061], [6, 0, -0.7033], [6, 2, -0.061]] },
  { freqHz: 801.91, label: 'EE+', lam: 293.331, terms: [[0, 6, 0.6988], [4, 4, 0.1377], [6, 0, 0.6988]] },
  { freqHz: 808.88, label: 'OO+', lam: 295.88, terms: [[1, 5, -0.0751], [3, 3, 0.1189], [3, 5, 0.6818], [3, 7, -0.0443], [5, 1, -0.0751], [5, 3, 0.6818], [5, 5, -0.1937], [7, 3, -0.0443]] },
  { freqHz: 825.25, label: 'EO+', lam: 301.87, terms: [[1, 6, 0.7025], [2, 5, -0.0315], [3, 6, 0.0518], [4, 5, 0.0384], [5, 2, -0.0315], [5, 4, 0.0384], [6, 1, 0.7025], [6, 3, 0.0518]] },
  { freqHz: 908.28, label: 'EE-', lam: 332.243, terms: [[0, 6, -0.0595], [2, 6, 0.7006], [4, 6, -0.0738], [6, 0, 0.0595], [6, 2, -0.7006], [6, 4, 0.0738]] },
  { freqHz: 927.23, label: 'EE+', lam: 339.171, terms: [[2, 4, -0.0343], [2, 6, -0.6939], [4, 2, -0.0343], [4, 4, -0.0568], [4, 6, 0.1209], [6, 2, -0.6939], [6, 4, 0.1209]] },
  { freqHz: 989.2, label: 'EO+', lam: 361.842, terms: [[2, 5, 0.0834], [3, 4, 0.0731], [3, 6, -0.1049], [4, 3, 0.0731], [4, 5, 0.6821], [4, 7, -0.0539], [5, 2, 0.0834], [5, 4, 0.6821], [5, 6, -0.0771], [6, 3, -0.1049], [6, 5, -0.0771], [7, 4, -0.0539]] },
  { freqHz: 1064.65, label: 'EO+', lam: 389.439, terms: [[0, 7, 0.0822], [1, 6, 0.0498], [2, 7, 0.0466], [3, 4, -0.0513], [3, 6, -0.6817], [4, 3, -0.0513], [4, 5, -0.0761], [5, 4, -0.0761], [5, 6, 0.1137], [6, 1, 0.0498], [6, 3, -0.6817], [6, 5, 0.1137], [7, 0, 0.0822], [7, 2, 0.0466]] },
  { freqHz: 1118.0, label: 'EO+', lam: 408.957, terms: [[0, 7, -0.7007], [3, 6, -0.0763], [6, 3, -0.0763], [7, 0, -0.7007]] },
  { freqHz: 1135.29, label: 'OO-', lam: 415.28, terms: [[1, 7, 0.7058], [7, 1, -0.7058]] },
];

const BEAM_MUS = [4.73004074, 7.85320462, 10.99560784, 14.13716549, 17.27875966, 20.42035225, 23.5619449, 26.70353756];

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

function evalFreeBeamPhis(s: number): number[] {
  const out = [1.0, Math.sqrt(3.0) * (2.0 * s - 1.0)];
  for (let b = 0; b < BEAM_MUS.length; b++) {
    const mu = BEAM_MUS[b];
    const em = Math.exp(-mu);
    const denF = 1.0 - em * em - 2.0 * em * Math.sin(mu);
    const C = (1.0 + em * em - 2.0 * em * Math.cos(mu)) / denF;
    const ap = (2.0 * (Math.cos(mu) - Math.sin(mu) - em)) / denF;
    const an = 1.0 + C;
    const hyp = 0.5 * (ap * Math.exp(-mu * (1.0 - s)) + an * Math.exp(-mu * s));
    out.push(Math.cos(mu * s) - C * Math.sin(mu * s) + hyp);
  }
  return out;
}

let cachedCircleTex: THREE.DataTexture | null = null;
let cachedSquareTex: THREE.DataTexture | null = null;

/**
 * Generates a 128 x 33 Float RGBA DataTexture:
 *  - rows 0..23: Kirchhoff free-edge circular radial profiles R_{mn}(r) across r in [0, 1]
 *  - rows 24..32: Cylindrical Bessel functions J_0(x)..J_8(x) across x in [0, 30] for fluid CymaScope mode
 */
export function getCircleModesTexture(): THREE.DataTexture {
  if (cachedCircleTex) return cachedCircleTex;
  const W = 128;
  const H = 33;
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
 * Generates a 384 x 192 (8 x 4 tiles of 48 x 48) HalfFloat RGBA DataTexture holding the
 * normalized D4-symmetrized Rayleigh-Ritz eigenmodes W(x, z) for a free square aluminum plate.
 */
export function getSquareModesTexture(): THREE.DataTexture {
  if (cachedSquareTex) return cachedSquareTex;
  const N = 48;
  const TILES_X = 8;
  const TILES_Y = 4;
  const W = N * TILES_X;
  const H = N * TILES_Y;
  const data = new Uint16Array(W * H * 4);
  const oneHalf = THREE.DataUtils.toHalfFloat(1.0);

  // Precompute normalized 1D beam basis on N samples s in [0, 1]
  const sPhis: number[][] = Array.from({ length: N }, (_, idx) => evalFreeBeamPhis(idx / (N - 1)));
  // Ensure each basis vector has unit L2 norm on s in [0,1] (same discrete normalization as Python solver)
  const basisCount = sPhis[0].length;
  for (let b = 0; b < basisCount; b++) {
    let norm2 = 0;
    for (let i = 0; i < N; i++) {
      const w = i === 0 || i === N - 1 ? 0.5 : 1.0;
      norm2 += w * sPhis[i][b] * sPhis[i][b];
    }
    const invNorm = 1.0 / Math.sqrt(norm2 / (N - 1));
    for (let i = 0; i < N; i++) sPhis[i][b] *= invNorm;
  }

  for (let mIdx = 0; mIdx < SQUARE_MODES.length; mIdx++) {
    const mode = SQUARE_MODES[mIdx];
    const tx = mIdx % TILES_X;
    const ty = Math.floor(mIdx / TILES_X);
    const grid = new Float32Array(N * N);
    let maxAbs = 1e-6;

    for (let iy = 0; iy < N; iy++) {
      const py = sPhis[iy];
      for (let ix = 0; ix < N; ix++) {
        const px = sPhis[ix];
        let val = 0;
        for (let k = 0; k < mode.terms.length; k++) {
          const [ti, tj, coeff] = mode.terms[k];
          val += coeff * px[ti] * py[tj];
        }
        grid[iy * N + ix] = val;
        if (Math.abs(val) > maxAbs) maxAbs = Math.abs(val);
      }
    }

    for (let iy = 0; iy < N; iy++) {
      for (let ix = 0; ix < N; ix++) {
        const outX = tx * N + ix;
        const outY = ty * N + iy;
        const outIdx = (outY * W + outX) * 4;
        const hNorm = THREE.DataUtils.toHalfFloat(grid[iy * N + ix] / maxAbs);
        data[outIdx] = hNorm;
        data[outIdx + 1] = hNorm;
        data[outIdx + 2] = hNorm;
        data[outIdx + 3] = oneHalf;
      }
    }
  }

  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cachedSquareTex = tex;
  return tex;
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
  qFactor = 20.0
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
      // On a center-driven circular plate, suppress m=1 asymmetric dipole tilt modes
      // so transitional frequencies (e.g. 220-233 Hz) form centered symmetric stars, not side blobs.
      if (isCircle && CIRCLE_MODES[k].m === 1) continue;
      const fMode = isCircle ? CIRCLE_MODES[k].freqHz : SQUARE_MODES[k].freqHz;
      const ratio = f / fMode;
      const detune = ratio * ratio - 1.0;
      const damp = ratio / qFactor;
      const admittance = 1.0 / Math.sqrt(detune * detune + damp * damp);

      // Physical driver coupling: axisymmetric / EE+ center-driven modes couple strongest,
      // while radial star modes (m >= 2) remain cleanly centered and crisp.
      let coupling = 1.0;
      if (isCircle) {
        const m = CIRCLE_MODES[k].m;
        coupling = m === 0 ? 1.0 : Math.max(0.68, 0.96 - m * 0.032);
      } else {
        const lbl = SQUARE_MODES[k].label;
        coupling = lbl === 'EE+' ? 1.0 : lbl === 'EO+' ? 0.78 : 0.66;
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
  const topScore = top4[0]?.score ?? 0.15;
  const resonance = Math.max(0.08, Math.min(1.0, topScore * 1.12));
  const domM = isCircle ? CIRCLE_MODES[top4[0]?.idx ?? 0].m : 0;

  // Keep only symmetry-compatible co-oscillating modes on the circular plate:
  // matching angular order m === domM preserves exact concentric circles for m=0
  // and exact centered m-stars without elliptical cos(2*theta) or odd/even skew.
  const rawW = top4.map((entry, idx) => {
    if (idx === 0) return entry.score;
    if (entry.score <= topScore * 0.12) return 0;
    if (!isCircle) return entry.score;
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
  const modeM: [number, number, number, number] = isCircle
    ? [
        CIRCLE_MODES[modeIdx[0]].m,
        CIRCLE_MODES[modeIdx[1]].m,
        CIRCLE_MODES[modeIdx[2]].m,
        CIRCLE_MODES[modeIdx[3]].m,
      ]
    : [0, 0, 0, 0];

  const domIdx = modeIdx[0];
  const dominantFreqHz = isCircle ? CIRCLE_MODES[domIdx].freqHz : SQUARE_MODES[domIdx].freqHz;
  const dominantLabel = isCircle
    ? `(${CIRCLE_MODES[domIdx].m},${CIRCLE_MODES[domIdx].n})`
    : SQUARE_MODES[domIdx].label;

  return {
    modeIdx,
    modeWeight,
    modeM,
    resonance,
    dominantFreqHz,
    dominantLabel,
  };
}
