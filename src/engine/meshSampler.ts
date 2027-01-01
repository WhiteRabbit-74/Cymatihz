import * as THREE from 'three';
import { ContainerShape } from '../types/cymatics';

export interface SampledGeometryData {
  positions: Float32Array;
  wireframePositions: Float32Array;
  accentWireframePositions: Float32Array;
  accentWeights: Float32Array;
  customVoxelWalls32?: Uint8Array;
  customVoxelWalls48?: Uint8Array;
  customSdfAtlas32?: Uint8Array;
}

export interface ParsedGlbMesh {
  wireframePositions: Float32Array;
  triangles: { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; normal: THREE.Vector3; area: number }[];
  cdf: Float32Array;
  customVoxelWalls32: Uint8Array;
  customVoxelWalls48: Uint8Array;
  customSdfAtlas32: Uint8Array;
  interiorCoords: Float32Array;
}

export interface InnerOrbTransform {
  position: [number, number, number];
  scale: number;
}

export function isLevel2Structure(shape: ContainerShape): boolean {
  return (
    shape === 'cheops' ||
    shape === 'khafre_malanga' ||
    shape === 'giza_plateau' ||
    shape === 'bent_pyramid' ||
    shape === 'red_pyramid' ||
    shape === 'djoser_saqqara' ||
    shape === 'gobekli_tepe' ||
    shape === 'newgrange' ||
    shape === 'step_pyramid' ||
    shape === 'dome_temple' ||
    shape === 'hypogeum' ||
    shape === 'chavin_huantar' ||
    shape === 'epidaurus' ||
    shape === 'hagia_sophia' ||
    shape === 'pisa_baptistery' ||
    shape === 'gol_gumbaz' ||
    shape === 'merkaba' ||
    shape === 'megalith' ||
    shape === 'custom_glb'
  );
}

export function isChladniPlate(shape: ContainerShape): boolean {
  return shape === 'chladni_circle' || shape === 'chladni_square';
}

/**
 * Sized & positioned strictly INSIDE the physical chamber walls of each 3D structure
 * so the resonant Inner Orb never leaks outside the outer slopes/roof.
 */
export function getInnerOrbTransform(shape: ContainerShape): InnerOrbTransform {
  switch (shape) {
    case 'cheops':
      return { position: [0, 0.01, 0.02], scale: 0.20 };
    case 'khafre_malanga':
      return { position: [0, -0.04, 0], scale: 0.22 };
    case 'giza_plateau':
      return { position: [0, -0.26, 0], scale: 0.17 };
    case 'bent_pyramid':
      return { position: [0, -0.25, 0], scale: 0.25 };
    case 'red_pyramid':
      return { position: [0, -0.24, 0], scale: 0.24 };
    case 'djoser_saqqara':
      return { position: [0, -0.22, 0], scale: 0.24 };
    case 'gobekli_tepe':
      return { position: [0, -0.14, 0], scale: 0.30 };
    case 'newgrange':
      return { position: [0, -0.20, 0.06], scale: 0.20 };
    case 'step_pyramid':
      return { position: [0, -0.22, 0], scale: 0.26 };
    case 'dome_temple':
      return { position: [0, -0.14, 0], scale: 0.38 };
    case 'hypogeum':
      return { position: [-0.22, -0.08, 0.04], scale: 0.22 };
    case 'chavin_huantar':
      return { position: [0, 0.04, 0], scale: 0.16 };
    case 'epidaurus':
      return { position: [0, -0.22, 0.0], scale: 0.24 };
    case 'hagia_sophia':
      return { position: [0, 0.24, 0], scale: 0.28 };
    case 'pisa_baptistery':
      return { position: [0, 0.02, 0], scale: 0.34 };
    case 'gol_gumbaz':
      return { position: [0, 0.22, 0], scale: 0.34 };
    case 'merkaba':
      return { position: [0, 0, 0], scale: 0.32 };
    case 'megalith':
      return { position: [0, -0.12, 0], scale: 0.36 };
    case 'custom_glb':
      return { position: [0, 0, 0], scale: 0.32 };
    default:
      return { position: [0, 0, 0], scale: 1.0 };
  }
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pushBoxLines(
  arr: number[],
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number
) {
  const hx = sx * 0.5;
  const hy = sy * 0.5;
  const hz = sz * 0.5;
  const v = [
    [cx - hx, cy - hy, cz - hz],
    [cx + hx, cy - hy, cz - hz],
    [cx + hx, cy - hy, cz + hz],
    [cx - hx, cy - hy, cz + hz],
    [cx - hx, cy + hy, cz - hz],
    [cx + hx, cy + hy, cz - hz],
    [cx + hx, cy + hy, cz + hz],
    [cx - hx, cy + hy, cz + hz],
  ];
  for (let i = 0; i < 4; i++) {
    const n = (i + 1) % 4;
    arr.push(...v[i], ...v[n], ...v[i + 4], ...v[n + 4], ...v[i], ...v[i + 4]);
  }
}

function pushPyramidWireframe(
  arr: number[],
  cx: number,
  baseY: number,
  cz: number,
  halfBase: number,
  height: number
) {
  const apex: [number, number, number] = [cx, baseY + height, cz];
  const basePts: [number, number, number][] = [
    [cx - halfBase, baseY, cz - halfBase],
    [cx + halfBase, baseY, cz - halfBase],
    [cx + halfBase, baseY, cz + halfBase],
    [cx - halfBase, baseY, cz + halfBase],
  ];
  for (let i = 0; i < 4; i++) {
    const n = (i + 1) % 4;
    arr.push(...apex, ...basePts[i], ...basePts[i], ...basePts[n]);
  }
}

function pushGroundGrid(arr: number[], y: number, span: number, steps: number) {
  for (let i = -steps; i <= steps; i++) {
    const c = (i / steps) * span;
    arr.push(c, y, -span, c, y, span);
    arr.push(-span, y, c, span, y, c);
  }
}

export function buildContainerSamples(
  shape: Exclude<ContainerShape, 'custom_glb'>,
  count: number
): SampledGeometryData {
  switch (shape) {
    case 'chladni_circle':
      return buildChladniPlateData('circle', count);
    case 'chladni_square':
      return buildChladniPlateData('square', count);
    case 'cheops':
      return buildCheopsPyramidData(count);
    case 'khafre_malanga':
      return buildKhafreMalangaData(count);
    case 'giza_plateau':
      return buildGizaPlateauData(count);
    case 'bent_pyramid':
      return buildBentPyramidData(count);
    case 'red_pyramid':
      return buildRedPyramidData(count);
    case 'djoser_saqqara':
      return buildDjoserSaqqaraData(count);
    case 'gobekli_tepe':
      return buildGobekliTepeData(count);
    case 'newgrange':
      return buildNewgrangeData(count);
    case 'step_pyramid':
      return buildStepPyramidData(count);
    case 'dome_temple':
      return buildDomeTempleData(count);
    case 'hypogeum':
      return buildHypogeumData(count);
    case 'chavin_huantar':
      return buildChavinHuantarData(count);
    case 'epidaurus':
      return buildEpidaurusData(count);
    case 'hagia_sophia':
      return buildHagiaSophiaData(count);
    case 'pisa_baptistery':
      return buildPisaBaptisteryData(count);
    case 'gol_gumbaz':
      return buildGolGumbazData(count);
    case 'merkaba':
      return buildMerkabaData(count);
    case 'megalith':
      return buildMegalithData(count);
    default:
      break;
  }

  const rand = mulberry32(1337 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    let x = 0;
    let y = 0;
    let z = 0;

    if (shape === 'sphere') {
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      // True uniform volumetric sphere distribution (zero artificial outer 2-shell separation)
      const r = Math.cbrt(rand()) * 0.95;
      x = r * Math.sin(phi) * Math.cos(theta);
      y = r * Math.cos(phi);
      z = r * Math.sin(phi) * Math.sin(theta);
    } else if (shape === 'cube') {
      x = (rand() * 2 - 1) * 0.85;
      y = (rand() * 2 - 1) * 0.85;
      z = (rand() * 2 - 1) * 0.85;
    } else if (shape === 'cylinder') {
      const angle = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 0.83;
      x = r * Math.cos(angle);
      z = r * Math.sin(angle);
      y = (rand() * 2 - 1) * 0.85;
    } else if (shape === 'pyramid') {
      const h = rand();
      const yNorm = 0.85 - Math.cbrt(h) * 1.70;
      const halfSpan = ((0.85 - yNorm) / 1.70) * 0.88;
      x = (rand() * 2 - 1) * halfSpan;
      z = (rand() * 2 - 1) * halfSpan;
      y = yNorm;
    } else if (shape === 'torus') {
      const R = 0.66;
      const tubeMax = 0.31;
      const u = rand() * Math.PI * 2;
      const v = rand() * Math.PI * 2;
      const rTube = Math.sqrt(rand()) * tubeMax;
      x = (R + rTube * Math.cos(v)) * Math.cos(u);
      z = (R + rTube * Math.cos(v)) * Math.sin(u);
      y = rTube * Math.sin(v);
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    accentWeights[i] = 0;
  }

  return {
    positions,
    wireframePositions: buildParametricWireframe(shape),
    accentWireframePositions: new Float32Array(0),
    accentWeights,
  };
}

function buildParametricWireframe(
  shape: 'sphere' | 'cube' | 'cylinder' | 'pyramid' | 'torus'
): Float32Array {
  const lines: number[] = [];
  if (shape === 'cube') {
    pushBoxLines(lines, 0, 0, 0, 1.74, 1.74, 1.74);
  } else if (shape === 'pyramid') {
    pushPyramidWireframe(lines, 0, -0.86, 0, 0.89, 1.72);
  } else if (shape === 'cylinder') {
    const segs = 48;
    const r = 0.84;
    const y = 0.86;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      lines.push(r * Math.cos(a0), y, r * Math.sin(a0), r * Math.cos(a1), y, r * Math.sin(a1));
      lines.push(r * Math.cos(a0), -y, r * Math.sin(a0), r * Math.cos(a1), -y, r * Math.sin(a1));
    }
  } else if (shape === 'sphere') {
    const segs = 72;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      lines.push(Math.cos(a0), 0, Math.sin(a0), Math.cos(a1), 0, Math.sin(a1));
      lines.push(Math.cos(a0), Math.sin(a0), 0, Math.cos(a1), Math.sin(a1), 0);
    }
  } else if (shape === 'torus') {
    const segs = 64;
    const R = 0.66;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      lines.push(R * Math.cos(a0), 0, R * Math.sin(a0), R * Math.cos(a1), 0, R * Math.sin(a1));
    }
  }
  return new Float32Array(lines);
}

/**
 * Classic Top-Down Chladni Cymatics Plates (Circular & Square)
 */
function buildChladniPlateData(kind: 'circle' | 'square', count: number): SampledGeometryData {
  const rand = mulberry32(kind === 'circle' ? 2121 : 2222);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    let x = 0;
    let z = 0;
    if (kind === 'circle') {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 0.94;
      x = r * Math.cos(a);
      z = r * Math.sin(a);
    } else {
      x = (rand() * 2 - 1) * 0.91;
      z = (rand() * 2 - 1) * 0.91;
    }
    positions[i * 3] = x;
    positions[i * 3 + 1] = (rand() * 2 - 1) * 0.008;
    positions[i * 3 + 2] = z;
    accentWeights[i] = 0.2;
  }

  const wire: number[] = [];
  if (kind === 'circle') {
    const segs = 96;
    const r = 0.96;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      wire.push(r * Math.cos(a0), 0, r * Math.sin(a0), r * Math.cos(a1), 0, r * Math.sin(a1));
    }
  } else {
    const s = 0.93;
    wire.push(-s, 0, -s, s, 0, -s, s, 0, -s, s, 0, s, s, 0, s, -s, 0, s, -s, 0, s, -s, 0, -s);
  }

  return {
    positions,
    wireframePositions: new Float32Array(wire),
    accentWireframePositions: new Float32Array(0),
    accentWeights,
  };
}

/**
 * Great Pyramid of Cheops (Khufu)
 */
export function buildCheopsPyramidData(count: number): SampledGeometryData {
  const rand = mulberry32(4242 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const baseHalf = 0.94;
  const baseY = -0.62;
  const apexY = 0.60;
  const totalH = apexY - baseY;

  for (let i = 0; i < count; i++) {
    const roll = rand();
    let x = 0;
    let y = 0;
    let z = 0;
    let accent = 0;

    if (roll < 0.24) {
      x = (rand() * 2 - 1) * 0.10;
      y = -0.04 + rand() * 0.13;
      z = (rand() * 2 - 1) * 0.12;
      accent = 1.0;
    } else if (roll < 0.36) {
      const t = rand();
      x = (rand() * 2 - 1) * 0.05;
      y = -0.35 + t * 0.30;
      z = -0.30 + t * 0.26 + (rand() * 2 - 1) * 0.03;
      accent = 0.7;
    } else if (roll < 0.43) {
      const angle = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 0.075;
      x = r * Math.cos(angle);
      z = r * Math.sin(angle);
      y = baseY - rand() * 0.40;
      accent = 0.6;
    } else {
      const h = rand();
      const yNorm = apexY - Math.cbrt(h) * totalH;
      const halfSpan = ((apexY - yNorm) / totalH) * baseHalf;
      x = (rand() * 2 - 1) * halfSpan;
      z = (rand() * 2 - 1) * halfSpan;
      y = yNorm;
      accent = 0.15;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    accentWeights[i] = accent;
  }

  const outer: number[] = [];
  pushPyramidWireframe(outer, 0, baseY, 0, baseHalf, totalH);
  for (const frac of [0.22, 0.45, 0.68, 0.86]) {
    const y = baseY + frac * totalH;
    const s = (1 - frac) * baseHalf;
    outer.push(-s, y, -s, s, y, -s, s, y, -s, s, y, s, s, y, s, -s, y, s, -s, y, s, -s, y, -s);
  }
  pushGroundGrid(outer, baseY, 1.8, 9);

  const accent: number[] = [];
  pushBoxLines(accent, 0, -0.02, 0.04, 0.20, 0.13, 0.30);
  pushBoxLines(accent, 0, 0.11, 0.04, 0.20, 0.09, 0.30);
  pushBoxLines(accent, 0, -0.34, 0.0, 0.15, 0.11, 0.17);
  accent.push(0, -0.34, -0.45, 0, -0.05, -0.1, 0, -0.05, -0.1, 0, -0.02, 0.04);
  pushBoxLines(accent, 0, baseY - 0.22, 0, 0.15, 0.44, 0.15);
  accent.push(0, 0.0, 0.15, 0, 0.24, 0.40, 0, 0.0, -0.08, 0, 0.24, -0.40);

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Khafre Pyramid & Subterranean Spiral Shafts / Chambers (Biondi & Malanga SAR Doppler Study)
 */
function buildKhafreMalangaData(count: number): SampledGeometryData {
  const rand = mulberry32(4399 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const baseY = -0.35;
  const apexY = 0.78;
  const baseHalf = 0.84;
  const totalH = apexY - baseY;

  const shafts: [number, number][] = [
    [-0.28, -0.28],
    [0.28, -0.28],
    [-0.28, 0.28],
    [0.28, 0.28],
    [0.0, 0.0],
  ];

  for (let i = 0; i < count; i++) {
    const roll = rand();
    if (roll < 0.34) {
      // Subterranean vertical spiral shafts below Khafre (strictly inside 0.14-wide shaft boxes)
      const s = shafts[Math.floor(rand() * shafts.length)];
      const t = rand();
      const angle = t * Math.PI * 10.0 + (rand() * 2 - 1) * 0.25;
      const rad = 0.025 + rand() * 0.036;
      positions[i * 3] = s[0] + rad * Math.cos(angle);
      positions[i * 3 + 1] = baseY - t * 0.56;
      positions[i * 3 + 2] = s[1] + rad * Math.sin(angle);
      accentWeights[i] = 0.95;
    } else if (roll < 0.48) {
      // Deep cubic subterranean chambers at the base of the shafts (y in [-1.13, -0.93])
      positions[i * 3] = (rand() * 2 - 1) * 0.39;
      positions[i * 3 + 1] = -1.13 + rand() * 0.20;
      positions[i * 3 + 2] = (rand() * 2 - 1) * 0.39;
      accentWeights[i] = 0.85;
    } else {
      // Khafre pyramid upper volume (strictly inside 0.84 slope)
      const h = rand();
      const y = apexY - 0.015 - Math.cbrt(h) * (totalH - 0.015);
      const hs = ((apexY - y) / totalH) * 0.81;
      positions[i * 3] = (rand() * 2 - 1) * hs;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = (rand() * 2 - 1) * hs;
      accentWeights[i] = y > 0.46 ? 0.65 : 0.2;
    }
  }

  const outer: number[] = [];
  pushPyramidWireframe(outer, 0, baseY, 0, baseHalf, totalH);
  // Khafre smooth limestone cap ring near top
  const capFrac = 0.74;
  const capY = baseY + capFrac * totalH;
  const capS = (1 - capFrac) * baseHalf;
  outer.push(
    -capS, capY, -capS, capS, capY, -capS,
    capS, capY, -capS, capS, capY, capS,
    capS, capY, capS, -capS, capY, capS,
    -capS, capY, capS, -capS, capY, -capS
  );
  pushGroundGrid(outer, baseY, 1.75, 9);

  const accent: number[] = [];
  // Spiral coil wireframe inside each vertical subterranean shaft
  for (const [sx, sz] of shafts) {
    const segs = 44;
    const r = 0.062;
    for (let k = 0; k < segs; k++) {
      const t0 = k / segs;
      const t1 = (k + 1) / segs;
      const a0 = t0 * Math.PI * 10.0;
      const a1 = t1 * Math.PI * 10.0;
      accent.push(
        sx + r * Math.cos(a0), baseY - t0 * 0.57, sz + r * Math.sin(a0),
        sx + r * Math.cos(a1), baseY - t1 * 0.57, sz + r * Math.sin(a1)
      );
    }
    pushBoxLines(accent, sx, baseY - 0.285, sz, 0.14, 0.57, 0.14);
  }
  // Subterranean cubic chambers at the bottom
  pushBoxLines(accent, 0, -1.03, 0, 0.84, 0.22, 0.84);
  pushBoxLines(accent, 0, -0.18, 0, 0.22, 0.14, 0.22); // Belzoni chamber

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Full Giza Plateau: Khufu (Cheops), Khafre, Menkaure + Causeways + Sphinx
 */
function buildGizaPlateauData(count: number): SampledGeometryData {
  const rand = mulberry32(4343 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const baseY = -0.52;
  const pyramids = [
    { cx: 0.0, cz: 0.0, hs: 0.52, h: 0.66, weight: 0.46 },
    { cx: -0.72, cz: -0.62, hs: 0.48, h: 0.64, weight: 0.84 },
    { cx: 0.68, cz: 0.64, hs: 0.28, h: 0.34, weight: 1.0 },
  ];

  for (let i = 0; i < count; i++) {
    const roll = rand();
    const pyr = roll < pyramids[0].weight ? pyramids[0] : roll < pyramids[1].weight ? pyramids[1] : pyramids[2];
    const hFrac = rand();
    const y = baseY + pyr.h - Math.cbrt(hFrac) * pyr.h;
    const hs = ((baseY + pyr.h - y) / pyr.h) * pyr.hs;
    positions[i * 3] = pyr.cx + (rand() * 2 - 1) * hs;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = pyr.cz + (rand() * 2 - 1) * hs;
    accentWeights[i] = pyr === pyramids[0] ? 0.85 : 0.45;
  }

  const outer: number[] = [];
  for (const p of pyramids) {
    pushPyramidWireframe(outer, p.cx, baseY, p.cz, p.hs, p.h);
  }
  pushGroundGrid(outer, baseY, 2.2, 11);

  const accent: number[] = [];
  // Causeways + Sphinx silhouette (outstretched forepaws, crouching body, chest & royal nemes headdress) east of Khafre
  accent.push(0.0, baseY + 0.01, 0.52, 0.0, baseY + 0.01, 1.35);
  accent.push(-0.72, baseY + 0.01, -0.14, -0.25, baseY + 0.01, 0.95);
  pushBoxLines(accent, -0.22, baseY + 0.045, 0.98, 0.12, 0.09, 0.24); // crouching lion body
  pushBoxLines(accent, -0.22, baseY + 0.02, 1.15, 0.11, 0.035, 0.12); // outstretched forepaws
  pushBoxLines(accent, -0.22, baseY + 0.11, 1.07, 0.085, 0.085, 0.08); // royal head & nemes
  pushBoxLines(accent, 0, baseY + 0.22, 0, 0.13, 0.09, 0.18); // King's chamber inside Khufu

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Bent Pyramid of Sneferu (Dahshur): 54°27' lower slope -> 43°22' upper slope + twin chambers
 */
function buildBentPyramidData(count: number): SampledGeometryData {
  const rand = mulberry32(4545 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const baseY = -0.62;
  const bendY = -0.16;
  const apexY = 0.43;
  const baseHalf = 0.94;
  const bendHalf = 0.62;

  for (let i = 0; i < count; i++) {
    const isLower = rand() < 0.68;
    let y = 0;
    let hs = 0;
    if (isLower) {
      const t = rand();
      y = baseY + t * (bendY - baseY);
      hs = baseHalf + t * (bendHalf - baseHalf);
    } else {
      const t = 1 - Math.cbrt(rand());
      y = bendY + t * (apexY - bendY);
      hs = bendHalf * (1 - t);
    }
    positions[i * 3] = (rand() * 2 - 1) * hs;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = (rand() * 2 - 1) * hs;
    accentWeights[i] = Math.abs(y - bendY) < 0.12 ? 0.8 : 0.25;
  }

  const outer: number[] = [];
  const basePts = [
    [-baseHalf, baseY, -baseHalf],
    [baseHalf, baseY, -baseHalf],
    [baseHalf, baseY, baseHalf],
    [-baseHalf, baseY, baseHalf],
  ];
  const bendPts = [
    [-bendHalf, bendY, -bendHalf],
    [bendHalf, bendY, -bendHalf],
    [bendHalf, bendY, bendHalf],
    [-bendHalf, bendY, bendHalf],
  ];
  for (let i = 0; i < 4; i++) {
    const n = (i + 1) % 4;
    outer.push(...basePts[i], ...basePts[n]);
    outer.push(...bendPts[i], ...bendPts[n]);
    outer.push(...basePts[i], ...bendPts[i]);
    outer.push(...bendPts[i], 0, apexY, 0);
  }
  pushGroundGrid(outer, baseY, 1.7, 8);

  const accent: number[] = [];
  // North chamber system & West chamber system
  pushBoxLines(accent, 0.0, -0.44, -0.04, 0.18, 0.16, 0.18);
  pushBoxLines(accent, -0.10, -0.22, 0.08, 0.16, 0.18, 0.16);
  accent.push(0, -0.44, -0.78, 0, -0.44, -0.04); // North descending corridor
  accent.push(-0.68, -0.12, 0.08, -0.10, -0.22, 0.08); // West corridor

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Red Pyramid of Sneferu (Dahshur): shallow 43°22' slope + 3 ground-level corbelled chambers
 */
function buildRedPyramidData(count: number): SampledGeometryData {
  const rand = mulberry32(4646 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const baseY = -0.56;
  const apexY = 0.41;
  const baseHalf = 1.02;
  const totalH = apexY - baseY;

  for (let i = 0; i < count; i++) {
    if (rand() < 0.25) {
      // Concentration inside the 3 ground-level corbelled chambers
      const ch = Math.floor(rand() * 3);
      const cz = ch === 0 ? -0.24 : ch === 1 ? 0.0 : 0.24;
      positions[i * 3] = (rand() * 2 - 1) * 0.14;
      positions[i * 3 + 1] = baseY + rand() * 0.24;
      positions[i * 3 + 2] = cz + (rand() * 2 - 1) * 0.09;
      accentWeights[i] = 0.9;
    } else {
      const h = rand();
      const y = apexY - Math.cbrt(h) * totalH;
      const hs = ((apexY - y) / totalH) * baseHalf;
      positions[i * 3] = (rand() * 2 - 1) * hs;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = (rand() * 2 - 1) * hs;
      accentWeights[i] = 0.2;
    }
  }

  const outer: number[] = [];
  pushPyramidWireframe(outer, 0, baseY, 0, baseHalf, totalH);
  pushGroundGrid(outer, baseY, 1.8, 9);

  const accent: number[] = [];
  // Descending North passage + 3 aligned corbelled chambers
  accent.push(0, -0.22, -0.78, 0, baseY + 0.04, -0.24);
  pushBoxLines(accent, 0, baseY + 0.11, -0.24, 0.16, 0.22, 0.16);
  pushBoxLines(accent, 0, baseY + 0.11, 0.0, 0.16, 0.22, 0.16);
  pushBoxLines(accent, 0, baseY + 0.13, 0.24, 0.22, 0.26, 0.14);

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Step Pyramid of Djoser at Saqqara (6 mastaba tiers + 28m deep central shaft)
 */
function buildDjoserSaqqaraData(count: number): SampledGeometryData {
  const rand = mulberry32(4747 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const tiers = 6;
  const baseY = -0.58;
  const tierH = 0.155;

  for (let i = 0; i < count; i++) {
    if (rand() < 0.2) {
      // 28m vertical shaft & subterranean granite vault
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 0.12;
      positions[i * 3] = r * Math.cos(a);
      positions[i * 3 + 1] = baseY - rand() * 0.44;
      positions[i * 3 + 2] = r * Math.sin(a);
      accentWeights[i] = 0.9;
    } else {
      const tIdx = Math.floor(rand() * tiers);
      const span = 0.96 - tIdx * 0.13;
      positions[i * 3] = (rand() * 2 - 1) * span;
      positions[i * 3 + 1] = baseY + tIdx * tierH + rand() * tierH;
      positions[i * 3 + 2] = (rand() * 2 - 1) * (span * 0.91);
      accentWeights[i] = 0.25;
    }
  }

  const outer: number[] = [];
  for (let t = 0; t < tiers; t++) {
    const s = (0.96 - t * 0.13) * 2.0;
    const cy = baseY + (t + 0.5) * tierH;
    pushBoxLines(outer, 0, cy, 0, s, tierH, s * 0.91); // authentic slightly rectangular 121x109m ratio
  }
  pushGroundGrid(outer, baseY, 1.7, 8);

  const accent: number[] = [];
  // 28m vertical central shaft + granite burial vault + subterranean corridors
  pushBoxLines(accent, 0, baseY - 0.22, 0, 0.18, 0.44, 0.18);
  pushBoxLines(accent, 0, baseY - 0.40, 0, 0.34, 0.10, 0.34);
  accent.push(-0.55, baseY - 0.35, 0, 0.55, baseY - 0.35, 0);
  accent.push(0, baseY - 0.35, -0.55, 0, baseY - 0.35, 0.55);

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Göbekli Tepe (Enclosure D): 12 perimeter T-pillars + 2 giant 5.5m central T-pillars (#18 & #31)
 */
function buildGobekliTepeData(count: number): SampledGeometryData {
  const rand = mulberry32(4848 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const floorY = -0.56;
  const R = 0.92;
  const pillars = 12;

  for (let i = 0; i < count; i++) {
    const roll = rand();
    if (roll < 0.22) {
      // Halo around Pillar 18 & Pillar 31 (5.5m central twin monoliths, outside solid core)
      const cx = roll < 0.11 ? -0.24 : 0.24;
      const ang = rand() * Math.PI * 2;
      const dr = 0.075 + rand() * 0.055;
      positions[i * 3] = cx + Math.cos(ang) * dr;
      positions[i * 3 + 1] = floorY + rand() * 0.80;
      positions[i * 3 + 2] = Math.sin(ang) * dr;
      accentWeights[i] = 1.0;
    } else if (roll < 0.44) {
      // Halo around perimeter 12 T-pillars
      const idx = Math.floor(rand() * pillars);
      const a = (idx / pillars) * Math.PI * 2;
      const ang = rand() * Math.PI * 2;
      const dr = 0.065 + rand() * 0.045;
      positions[i * 3] = R * Math.cos(a) + Math.cos(ang) * dr;
      positions[i * 3 + 1] = floorY + rand() * 0.56;
      positions[i * 3 + 2] = R * Math.sin(a) + Math.sin(ang) * dr;
      accentWeights[i] = 0.65;
    } else {
      // Acoustic cavity inside Enclosure D (excluding solid twin/pillar cores)
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * (R * 0.90);
      let px = r * Math.cos(a);
      let pz = r * Math.sin(a);
      if (Math.hypot(px - 0.24, pz) < 0.07 || Math.hypot(px + 0.24, pz) < 0.07) {
        px *= 0.45;
      }
      positions[i * 3] = px;
      positions[i * 3 + 1] = floorY + rand() * 0.54;
      positions[i * 3 + 2] = pz;
      accentWeights[i] = 0.2;
    }
  }

  const pushTPillar = (arr: number[], x: number, z: number, h: number, w: number, rotY: number) => {
    // Vertical shaft + horizontal T-cap
    const c = Math.cos(rotY);
    const s = Math.sin(rotY);
    const sx = Math.abs(c * w * 0.35) + Math.abs(s * w * 0.2);
    const sz = Math.abs(s * w * 0.35) + Math.abs(c * w * 0.2);
    pushBoxLines(arr, x, floorY + h * 0.42, z, Math.max(0.08, sx), h * 0.84, Math.max(0.08, sz));
    const capX = Math.abs(c * w) + Math.abs(s * w * 0.35);
    const capZ = Math.abs(s * w) + Math.abs(c * w * 0.35);
    pushBoxLines(arr, x, floorY + h * 0.92, z, Math.max(0.14, capX), h * 0.18, Math.max(0.14, capZ));
  };

  const outer: number[] = [];
  for (let i = 0; i < pillars; i++) {
    const a = (i / pillars) * Math.PI * 2;
    pushTPillar(outer, R * Math.cos(a), R * Math.sin(a), 0.56, 0.18, a);
  }
  // Low circular quarry wall & bench
  const segs = 48;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    outer.push(
      R * Math.cos(a0), floorY + 0.28, R * Math.sin(a0),
      R * Math.cos(a1), floorY + 0.28, R * Math.sin(a1)
    );
  }
  pushGroundGrid(outer, floorY, 1.65, 8);

  const accent: number[] = [];
  // Central Twin Monoliths (Pillar 18 & Pillar 31, ~5.5m)
  pushTPillar(accent, -0.24, 0, 0.84, 0.24, 0);
  pushTPillar(accent, 0.24, 0, 0.84, 0.24, 0);

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Newgrange Passage Tomb (Ireland, c. 3200 BCE): Kerbed Mound + Long Passage + Cruciform Chamber
 */
function buildNewgrangeData(count: number): SampledGeometryData {
  const rand = mulberry32(4949 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const floorY = -0.48;
  const R = 0.94;

  for (let i = 0; i < count; i++) {
    if (rand() < 0.35) {
      // Concentration along the 19m stone passage + cruciform chamber (where 110 Hz standing wave forms)
      if (rand() < 0.5) {
        positions[i * 3] = (rand() * 2 - 1) * 0.09;
        positions[i * 3 + 1] = floorY + rand() * 0.24;
        positions[i * 3 + 2] = -0.90 + rand() * 0.95;
      } else {
        positions[i * 3] = (rand() * 2 - 1) * 0.22;
        positions[i * 3 + 1] = floorY + rand() * 0.38;
        positions[i * 3 + 2] = 0.05 + (rand() * 2 - 1) * 0.22;
      }
      accentWeights[i] = 0.95;
    } else {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * R;
      const domeH = 0.66 * Math.sqrt(Math.max(0, 1 - (r * r) / (R * R + 0.02)));
      positions[i * 3] = r * Math.cos(a);
      positions[i * 3 + 1] = floorY + rand() * domeH;
      positions[i * 3 + 2] = r * Math.sin(a);
      accentWeights[i] = 0.2;
    }
  }

  const outer: number[] = [];
  const ribs = 16;
  const segs = 12;
  for (let i = 0; i < ribs; i++) {
    const a = (i / ribs) * Math.PI * 2;
    for (let s = 0; s < segs; s++) {
      const r0 = (s / segs) * R;
      const r1 = ((s + 1) / segs) * R;
      const y0 = floorY + 0.66 * Math.sqrt(Math.max(0, 1 - (r0 * r0) / (R * R + 0.02)));
      const y1 = floorY + 0.66 * Math.sqrt(Math.max(0, 1 - (r1 * r1) / (R * R + 0.02)));
      outer.push(r0 * Math.cos(a), y0, r0 * Math.sin(a), r1 * Math.cos(a), y1, r1 * Math.sin(a));
    }
  }
  const ringSegs = 64;
  for (let i = 0; i < ringSegs; i++) {
    const a0 = (i / ringSegs) * Math.PI * 2;
    const a1 = ((i + 1) / ringSegs) * Math.PI * 2;
    outer.push(R * Math.cos(a0), floorY, R * Math.sin(a0), R * Math.cos(a1), floorY, R * Math.sin(a1));
  }
  pushGroundGrid(outer, floorY, 1.6, 8);

  const accent: number[] = [];
  // Stone passage + Cruciform inner chamber
  pushBoxLines(accent, 0, floorY + 0.12, -0.44, 0.16, 0.24, 0.90);
  pushBoxLines(accent, 0, floorY + 0.20, 0.10, 0.44, 0.40, 0.20);
  pushBoxLines(accent, 0, floorY + 0.20, 0.12, 0.20, 0.40, 0.44);

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Mesoamerican Step Pyramid (Chichén Itzá / Kukulcán): 9 stepped limestone terraces + top sanctuary + 4 axial staircases
 */
function buildStepPyramidData(count: number): SampledGeometryData {
  const rand = mulberry32(5511 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const tiers = 9;
  const baseY = -0.64;
  const tierH = 0.12; // total height = 1.08 (apex +0.44)

  for (let i = 0; i < count; i++) {
    const tIdx = Math.floor(rand() * tiers);
    const span = 0.94 - tIdx * 0.092;
    positions[i * 3] = (rand() * 2 - 1) * span;
    positions[i * 3 + 1] = baseY + tIdx * tierH + rand() * tierH;
    positions[i * 3 + 2] = (rand() * 2 - 1) * span;
    accentWeights[i] = tIdx >= 6 ? 0.65 : 0.18;
  }

  const outer: number[] = [];
  for (let t = 0; t < tiers; t++) {
    const s = (0.95 - t * 0.092) * 2.0;
    const cy = baseY + (t + 0.5) * tierH;
    pushBoxLines(outer, 0, cy, 0, s, tierH, s);
  }
  pushGroundGrid(outer, baseY, 1.65, 8);

  const accent: number[] = [];
  const topY = baseY + tiers * tierH;
  pushBoxLines(accent, 0, topY + 0.09, 0, 0.30, 0.18, 0.30);
  // Four 91-step staircases with side alfardas/balustrades producing Bragg chirp
  for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
    const px = dz * 0.075;
    const pz = dx * 0.075;
    accent.push(
      dx * 0.98 + px, baseY, dz * 0.98 + pz, dx * 0.16 + px, topY, dz * 0.16 + pz,
      dx * 0.98 - px, baseY, dz * 0.98 - pz, dx * 0.16 - px, topY, dz * 0.16 - pz
    );
  }

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Ħal Saflieni Hypogeum (Malta, c. 3600–2500 BCE):
 * Subterranean carved limestone vaults — Main Hall, resonant Oracle Room + curved niche, Holy of Holies
 */
function buildHypogeumData(count: number): SampledGeometryData {
  const rand = mulberry32(6811 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const floorY = -0.36;

  for (let i = 0; i < count; i++) {
    const zone = rand();
    if (zone < 0.42) {
      // Main Oval Limestone Hall centered around (0.28, y, 0.0) matching cos(p) dome curve
      const a = rand() * Math.PI * 2;
      const r = Math.cbrt(rand());
      const yNorm = rand();
      const domeShrink = Math.sqrt(Math.max(0.0, 1 - yNorm * yNorm));
      positions[i * 3] = 0.28 + Math.cos(a) * r * 0.44 * domeShrink;
      positions[i * 3 + 1] = floorY + yNorm * 0.54;
      positions[i * 3 + 2] = Math.sin(a) * r * 0.34 * domeShrink;
      accentWeights[i] = 0.35;
    } else if (zone < 0.80) {
      // Oracle Room & acoustic ceiling vault around (-0.28, y, 0.04) matching cos(p) dome curve
      const a = rand() * Math.PI * 2;
      const r = Math.cbrt(rand());
      const yNorm = rand();
      const domeShrink = Math.sqrt(Math.max(0.0, 1 - yNorm * yNorm));
      positions[i * 3] = -0.28 + Math.cos(a) * r * 0.36 * domeShrink;
      positions[i * 3 + 1] = floorY + 0.03 + yNorm * 0.46;
      positions[i * 3 + 2] = 0.04 + Math.sin(a) * r * 0.28 * domeShrink;
      accentWeights[i] = 0.85;
    } else {
      // Connecting Holy of Holies passage & Oracle curved resonator niche (-0.76..-0.58)
      positions[i * 3] = -0.77 + rand() * 0.19;
      positions[i * 3 + 1] = floorY + 0.06 + rand() * 0.25;
      positions[i * 3 + 2] = 0.04 + (rand() * 2 - 1) * 0.09;
      accentWeights[i] = 1.0;
    }
  }

  const pushEllipsoidChamber = (
    arr: number[],
    cx: number,
    baseY: number,
    cz: number,
    rx: number,
    ry: number,
    rz: number
  ) => {
    const ribs = 12;
    const segs = 10;
    for (let r = 0; r < ribs; r++) {
      const a = (r / ribs) * Math.PI * 2;
      for (let s = 0; s < segs; s++) {
        const p0 = (s / segs) * (Math.PI * 0.5);
        const p1 = ((s + 1) / segs) * (Math.PI * 0.5);
        arr.push(
          cx + Math.cos(a) * Math.cos(p0) * rx, baseY + Math.sin(p0) * ry, cz + Math.sin(a) * Math.cos(p0) * rz,
          cx + Math.cos(a) * Math.cos(p1) * rx, baseY + Math.sin(p1) * ry, cz + Math.sin(a) * Math.cos(p1) * rz
        );
      }
    }
    const ringSegs = 40;
    for (const frac of [0, 0.42]) {
      const scale = Math.cos(frac * Math.PI * 0.5);
      const yy = baseY + Math.sin(frac * Math.PI * 0.5) * ry;
      for (let i = 0; i < ringSegs; i++) {
        const a0 = (i / ringSegs) * Math.PI * 2;
        const a1 = ((i + 1) / ringSegs) * Math.PI * 2;
        arr.push(
          cx + Math.cos(a0) * rx * scale, yy, cz + Math.sin(a0) * rz * scale,
          cx + Math.cos(a1) * rx * scale, yy, cz + Math.sin(a1) * rz * scale
        );
      }
    }
  };

  const outer: number[] = [];
  pushEllipsoidChamber(outer, 0.28, floorY, 0.0, 0.48, 0.58, 0.38); // Main Hall
  pushEllipsoidChamber(outer, -0.28, floorY + 0.02, 0.04, 0.40, 0.50, 0.32); // Oracle Room
  pushGroundGrid(outer, floorY, 1.55, 7);

  const accent: number[] = [];
  // Oracle curved resonator niche (-0.68) + Holy of Holies trilithon doorway + Red Ochre ceiling spiral cue
  pushBoxLines(accent, -0.68, floorY + 0.19, 0.04, 0.24, 0.28, 0.22);
  pushBoxLines(accent, 0.0, floorY + 0.18, 0.02, 0.12, 0.32, 0.22); // Connecting corridor threshold
  for (let s = 0; s < 28; s++) {
    const t0 = s / 28;
    const t1 = (s + 1) / 28;
    const r0 = 0.03 + t0 * 0.16;
    const r1 = 0.03 + t1 * 0.16;
    const a0 = t0 * Math.PI * 6;
    const a1 = t1 * Math.PI * 6;
    accent.push(
      -0.28 + r0 * Math.cos(a0), floorY + 0.46, 0.04 + r0 * Math.sin(a0),
      -0.28 + r1 * Math.cos(a1), floorY + 0.46, 0.04 + r1 * Math.sin(a1)
    );
  }

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Chavín de Huántar (Peru): Subterranean Lanzón Cruciform Gallery, Stone Acoustic Ducts & Circular Plaza
 */
function buildChavinHuantarData(count: number): SampledGeometryData {
  const rand = mulberry32(7101 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const floorY = -0.26;

  for (let i = 0; i < count; i++) {
    const roll = rand();
    if (roll < 0.26) {
      // Lanzón central cruciform chamber
      positions[i * 3] = (rand() * 2 - 1) * 0.19;
      positions[i * 3 + 1] = floorY + rand() * 0.62;
      positions[i * 3 + 2] = (rand() * 2 - 1) * 0.19;
      accentWeights[i] = 1.0;
    } else if (roll < 0.63) {
      // East-West granite gallery & side ducts
      positions[i * 3] = (rand() * 2 - 1) * 0.84;
      positions[i * 3 + 1] = floorY + rand() * 0.46;
      positions[i * 3 + 2] = (rand() * 2 - 1) * 0.12;
      accentWeights[i] = 0.55;
    } else {
      // North-South corridor toward Circular Plaza
      positions[i * 3] = (rand() * 2 - 1) * 0.13;
      positions[i * 3 + 1] = floorY + rand() * 0.46;
      positions[i * 3 + 2] = (rand() * 2 - 1) * 0.72;
      accentWeights[i] = 0.45;
    }
  }

  const outer: number[] = [];
  // Main stone corridors & stepped platform temple envelope
  pushBoxLines(outer, 0, floorY + 0.25, 0, 1.76, 0.50, 0.28);
  pushBoxLines(outer, 0, floorY + 0.25, 0, 0.30, 0.50, 1.48);
  pushBoxLines(outer, 0, floorY + 0.33, 0, 0.44, 0.66, 0.44); // Lanzón higher vault
  pushGroundGrid(outer, floorY, 1.65, 8);

  const accent: number[] = [];
  // Lanzón carved stela at center (0, floorY..+0.42, 0) & flanking acoustic vents + Circular Plaza arc
  pushBoxLines(accent, 0, floorY + 0.31, 0, 0.06, 0.62, 0.06);
  pushBoxLines(accent, -0.58, floorY + 0.24, 0, 0.08, 0.08, 0.52);
  pushBoxLines(accent, 0.58, floorY + 0.24, 0, 0.08, 0.08, 0.52);
  const segs = 36;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    outer.push(
      Math.cos(a0) * 0.36, floorY + 0.01, 0.86 + Math.sin(a0) * 0.36,
      Math.cos(a1) * 0.36, floorY + 0.01, 0.86 + Math.sin(a1) * 0.36
    );
  }

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Ancient Theatre of Epidaurus (Greece, c. 340 BCE): Concentric 55-Tier Limestone Cavea & Orchestra
 */
function buildEpidaurusData(count: number): SampledGeometryData {
  const rand = mulberry32(7202 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const baseY = -0.46;

  for (let i = 0; i < count; i++) {
    if (rand() < 0.30) {
      // Orchestra flat circle
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 0.33;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = baseY + rand() * 0.32;
      positions[i * 3 + 2] = Math.sin(a) * r;
      accentWeights[i] = 0.9;
    } else {
      // Semicircular limestone cavea (-PI..0 in z <= 0)
      const a = -Math.PI + rand() * Math.PI; // z = sin(a) <= 0
      const u = Math.sqrt(rand());
      const r = 0.34 + u * 0.58;
      const stepFloor = baseY + ((r - 0.34) / 0.60) * 0.52;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = stepFloor + rand() * 0.28;
      positions[i * 3 + 2] = Math.sin(a) * r;
      accentWeights[i] = 0.35;
    }
  }

  const outer: number[] = [];
  const tiers = 14;
  const arcSegs = 28;
  for (let t = 0; t <= tiers; t++) {
    const f = t / tiers;
    const r = 0.34 + f * 0.60;
    const yy = baseY + f * 0.54;
    for (let s = 0; s < arcSegs; s++) {
      const a0 = -Math.PI - 0.14 + (s / arcSegs) * (Math.PI + 0.28);
      const a1 = -Math.PI - 0.14 + ((s + 1) / arcSegs) * (Math.PI + 0.28);
      outer.push(
        Math.cos(a0) * r, yy, Math.sin(a0) * r,
        Math.cos(a1) * r, yy, Math.sin(a1) * r
      );
    }
  }
  // Radial stair aisles (klimakes)
  for (let k = 0; k <= 10; k++) {
    const a = -Math.PI - 0.14 + (k / 10) * (Math.PI + 0.28);
    outer.push(
      Math.cos(a) * 0.34, baseY, Math.sin(a) * 0.34,
      Math.cos(a) * 0.94, baseY + 0.54, Math.sin(a) * 0.94
    );
  }
  pushGroundGrid(outer, baseY, 1.6, 8);

  const accent: number[] = [];
  const orchSegs = 48;
  for (let i = 0; i < orchSegs; i++) {
    const a0 = (i / orchSegs) * Math.PI * 2;
    const a1 = ((i + 1) / orchSegs) * Math.PI * 2;
    accent.push(
      Math.cos(a0) * 0.34, baseY + 0.008, Math.sin(a0) * 0.34,
      Math.cos(a1) * 0.34, baseY + 0.008, Math.sin(a1) * 0.34
    );
  }
  pushBoxLines(accent, 0, baseY + 0.10, 0.44, 0.72, 0.20, 0.12); // Skene backdrop wall

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Hagia Sophia (Istanbul, 537 CE): Central 31.8m Pendentive Dome + Flanking Axial Half-Domes
 */
function buildHagiaSophiaData(count: number): SampledGeometryData {
  const rand = mulberry32(7303 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const floorY = -0.56;
  const springY = 0.18;
  const domeR = 0.45;

  for (let i = 0; i < count; i++) {
    const zone = rand();
    if (zone < 0.38) {
      // Main hemispherical pendentive dome
      const a = rand() * Math.PI * 2;
      const yn = rand();
      const rad = Math.cbrt(rand()) * domeR * Math.sqrt(Math.max(0, 1 - yn * yn));
      positions[i * 3] = Math.cos(a) * rad;
      positions[i * 3 + 1] = springY + yn * (domeR * 0.96);
      positions[i * 3 + 2] = Math.sin(a) * rad;
      accentWeights[i] = 0.9;
    } else if (zone < 0.74) {
      // Central tall square nave bay beneath dome
      positions[i * 3] = (rand() * 2 - 1) * 0.43;
      positions[i * 3 + 1] = floorY + rand() * (springY - floorY);
      positions[i * 3 + 2] = (rand() * 2 - 1) * 0.43;
      accentWeights[i] = 0.35;
    } else {
      // East & West axial semidome apses
      const side = rand() < 0.5 ? -1 : 1;
      const a = rand() * Math.PI * 2;
      const yn = rand();
      const rMax = 0.35 * (yn > 0.65 ? Math.sqrt(Math.max(0, 1 - Math.pow((yn - 0.65) / 0.35, 2))) : 1);
      const rad = Math.sqrt(rand()) * rMax;
      positions[i * 3] = side * 0.47 + Math.cos(a) * rad;
      positions[i * 3 + 1] = floorY + yn * 0.74;
      positions[i * 3 + 2] = Math.sin(a) * rad;
      accentWeights[i] = 0.55;
    }
  }

  const outer: number[] = [];
  const ribs = 16;
  const segs = 12;
  for (let r = 0; r < ribs; r++) {
    const a = (r / ribs) * Math.PI * 2;
    for (let s = 0; s < segs; s++) {
      const p0 = (s / segs) * Math.PI * 0.5;
      const p1 = ((s + 1) / segs) * Math.PI * 0.5;
      outer.push(
        domeR * Math.cos(p0) * Math.cos(a), springY + domeR * Math.sin(p0), domeR * Math.cos(p0) * Math.sin(a),
        domeR * Math.cos(p1) * Math.cos(a), springY + domeR * Math.sin(p1), domeR * Math.cos(p1) * Math.sin(a)
      );
    }
  }
  const ringSegs = 48;
  for (let i = 0; i < ringSegs; i++) {
    const a0 = (i / ringSegs) * Math.PI * 2;
    const a1 = ((i + 1) / ringSegs) * Math.PI * 2;
    outer.push(
      domeR * Math.cos(a0), springY, domeR * Math.sin(a0),
      domeR * Math.cos(a1), springY, domeR * Math.sin(a1)
    );
  }
  pushBoxLines(outer, 0, (floorY + springY) * 0.5, 0, 0.90, springY - floorY, 0.90);
  // Twin flanking axial half-domes
  for (const side of [-1, 1]) {
    const cx = side * 0.48;
    const rAps = 0.37;
    const yTop = floorY + 0.50;
    for (let r = 0; r <= 6; r++) {
      const a = (side > 0 ? -0.5 : 0.5) * Math.PI + (r / 6) * Math.PI;
      outer.push(cx + rAps * Math.cos(a), floorY, rAps * Math.sin(a), cx + rAps * Math.cos(a), yTop, rAps * Math.sin(a));
      for (let s = 0; s < 6; s++) {
        const p0 = (s / 6) * Math.PI * 0.5;
        const p1 = ((s + 1) / 6) * Math.PI * 0.5;
        outer.push(
          cx + rAps * Math.cos(p0) * Math.cos(a), yTop + rAps * 0.72 * Math.sin(p0), rAps * Math.cos(p0) * Math.sin(a),
          cx + rAps * Math.cos(p1) * Math.cos(a), yTop + rAps * 0.72 * Math.sin(p1), rAps * Math.cos(p1) * Math.sin(a)
        );
      }
    }
  }
  pushGroundGrid(outer, floorY, 1.65, 8);

  const accent: number[] = [];
  // 4 Great piers supporting pendentive square
  for (const sx of [-0.45, 0.45]) {
    for (const sz of [-0.45, 0.45]) {
      pushBoxLines(accent, sx, (floorY + springY) * 0.5, sz, 0.08, springY - floorY, 0.08);
    }
  }

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Pisa Baptistery (1152 CE): Cylindrical Marble Rotunda + Dual Inner Conical & Outer Hemispherical Vault
 */
function buildPisaBaptisteryData(count: number): SampledGeometryData {
  const rand = mulberry32(7404 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const floorY = -0.58;
  const springY = 0.04;
  const R = 0.70;
  const domeH = 0.68;

  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    if (rand() < 0.52) {
      // Lower marble drum cylinder
      const rad = Math.sqrt(rand()) * R;
      positions[i * 3] = rad * Math.cos(a);
      positions[i * 3 + 1] = floorY + rand() * (springY - floorY);
      positions[i * 3 + 2] = rad * Math.sin(a);
      accentWeights[i] = 0.35;
    } else {
      // Upper dual-vault dome
      const yn = rand();
      const shrink = Math.sqrt(Math.max(0, 1 - yn * yn));
      const rad = Math.sqrt(rand()) * R * shrink;
      positions[i * 3] = rad * Math.cos(a);
      positions[i * 3 + 1] = springY + yn * domeH;
      positions[i * 3 + 2] = rad * Math.sin(a);
      accentWeights[i] = rad < 0.28 ? 0.9 : 0.45;
    }
  }

  const outer: number[] = [];
  const ribs = 16;
  const segs = 14;
  for (let r = 0; r < ribs; r++) {
    const a = (r / ribs) * Math.PI * 2;
    outer.push(R * Math.cos(a), floorY, R * Math.sin(a), R * Math.cos(a), springY, R * Math.sin(a));
    for (let s = 0; s < segs; s++) {
      const p0 = (s / segs) * Math.PI * 0.5;
      const p1 = ((s + 1) / segs) * Math.PI * 0.5;
      outer.push(
        R * Math.cos(p0) * Math.cos(a), springY + domeH * Math.sin(p0), R * Math.cos(p0) * Math.sin(a),
        R * Math.cos(p1) * Math.cos(a), springY + domeH * Math.sin(p1), R * Math.cos(p1) * Math.sin(a)
      );
    }
  }
  const ringSegs = 48;
  for (const yy of [floorY, springY]) {
    for (let i = 0; i < ringSegs; i++) {
      const a0 = (i / ringSegs) * Math.PI * 2;
      const a1 = ((i + 1) / ringSegs) * Math.PI * 2;
      outer.push(R * Math.cos(a0), yy, R * Math.sin(a0), R * Math.cos(a1), yy, R * Math.sin(a1));
    }
  }
  pushGroundGrid(outer, floorY, 1.5, 7);

  // Inner truncated conical resonator vault characteristic of Pisa Baptistery
  const accent: number[] = [];
  const rConeBot = 0.34;
  const rConeTop = 0.14;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    accent.push(
      rConeBot * Math.cos(a), floorY + 0.04, rConeBot * Math.sin(a),
      rConeTop * Math.cos(a), springY + domeH * 0.96, rConeTop * Math.sin(a)
    );
  }
  for (let i = 0; i < ringSegs; i++) {
    const a0 = (i / ringSegs) * Math.PI * 2;
    const a1 = ((i + 1) / ringSegs) * Math.PI * 2;
    accent.push(
      rConeTop * Math.cos(a0), springY + domeH * 0.96, rConeTop * Math.sin(a0),
      rConeTop * Math.cos(a1), springY + domeH * 0.96, rConeTop * Math.sin(a1)
    );
  }

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Gol Gumbaz (Bijapur, India, 1656 CE): Square Hall + Cross-Arch Squinches + 37m Circular Whispering Gallery Dome
 */
function buildGolGumbazData(count: number): SampledGeometryData {
  const rand = mulberry32(7505 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const floorY = -0.62;
  const drumY = 0.16;
  const domeR = 0.62;

  for (let i = 0; i < count; i++) {
    if (rand() < 0.50) {
      // Lower massive square chamber
      positions[i * 3] = (rand() * 2 - 1) * 0.65;
      positions[i * 3 + 1] = floorY + rand() * (drumY - floorY);
      positions[i * 3 + 2] = (rand() * 2 - 1) * 0.65;
      accentWeights[i] = 0.25;
    } else {
      // Upper circular whispering gallery + hemispherical dome
      const a = rand() * Math.PI * 2;
      const yn = rand();
      const shrink = Math.sqrt(Math.max(0, 1 - yn * yn));
      const biasRim = rand() < 0.42 ? 0.86 + rand() * 0.12 : Math.sqrt(rand());
      const rad = biasRim * domeR * shrink;
      positions[i * 3] = rad * Math.cos(a);
      positions[i * 3 + 1] = drumY + yn * (domeR * 0.98);
      positions[i * 3 + 2] = rad * Math.sin(a);
      accentWeights[i] = biasRim > 0.8 ? 0.95 : 0.45;
    }
  }

  const outer: number[] = [];
  pushBoxLines(outer, 0, (floorY + drumY) * 0.5, 0, 1.36, drumY - floorY, 1.36);
  const ribs = 16;
  const segs = 14;
  for (let r = 0; r < ribs; r++) {
    const a = (r / ribs) * Math.PI * 2;
    for (let s = 0; s < segs; s++) {
      const p0 = (s / segs) * Math.PI * 0.5;
      const p1 = ((s + 1) / segs) * Math.PI * 0.5;
      outer.push(
        domeR * Math.cos(p0) * Math.cos(a), drumY + domeR * Math.sin(p0), domeR * Math.cos(p0) * Math.sin(a),
        domeR * Math.cos(p1) * Math.cos(a), drumY + domeR * Math.sin(p1), domeR * Math.cos(p1) * Math.sin(a)
      );
    }
  }
  pushGroundGrid(outer, floorY, 1.6, 8);

  // Whispering gallery ring & octagonal corner turrets silhouette
  const accent: number[] = [];
  const ringSegs = 64;
  for (const yy of [drumY, drumY + 0.08]) {
    for (let i = 0; i < ringSegs; i++) {
      const a0 = (i / ringSegs) * Math.PI * 2;
      const a1 = ((i + 1) / ringSegs) * Math.PI * 2;
      accent.push(
        domeR * Math.cos(a0), yy, domeR * Math.sin(a0),
        domeR * Math.cos(a1), yy, domeR * Math.sin(a1)
      );
    }
  }

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}
function buildDomeTempleData(count: number): SampledGeometryData {
  const rand = mulberry32(6611 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const R = 0.89;
  const floorY = -0.58;
  const springY = -0.05;

  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    if (rand() < 0.55) {
      const phi = rand() * Math.PI * 0.5;
      const rad = Math.cbrt(rand()) * R;
      positions[i * 3] = rad * Math.sin(phi) * Math.cos(angle);
      positions[i * 3 + 1] = springY + rad * Math.cos(phi);
      positions[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(angle);
      accentWeights[i] = rad < 0.35 ? 0.8 : 0.2;
    } else {
      const rad = Math.sqrt(rand()) * R;
      positions[i * 3] = rad * Math.cos(angle);
      positions[i * 3 + 1] = floorY + rand() * (springY - floorY);
      positions[i * 3 + 2] = rad * Math.sin(angle);
      accentWeights[i] = 0.3;
    }
  }

  const outer: number[] = [];
  const ribs = 16;
  const arcSegs = 20;
  for (let r = 0; r < ribs; r++) {
    const a = (r / ribs) * Math.PI * 2;
    outer.push(R * Math.cos(a), floorY, R * Math.sin(a), R * Math.cos(a), springY, R * Math.sin(a));
    for (let s = 0; s < arcSegs; s++) {
      const p0 = (s / arcSegs) * (Math.PI * 0.43);
      const p1 = ((s + 1) / arcSegs) * (Math.PI * 0.43);
      outer.push(
        R * Math.cos(p0) * Math.cos(a),
        springY + R * Math.sin(p0),
        R * Math.cos(p0) * Math.sin(a),
        R * Math.cos(p1) * Math.cos(a),
        springY + R * Math.sin(p1),
        R * Math.cos(p1) * Math.sin(a)
      );
    }
  }
  const ringSegs = 64;
  for (const lat of [0, 0.22, 0.43]) {
    const rr = R * Math.cos(lat * Math.PI);
    const yy = springY + R * Math.sin(lat * Math.PI);
    for (let i = 0; i < ringSegs; i++) {
      const a0 = (i / ringSegs) * Math.PI * 2;
      const a1 = ((i + 1) / ringSegs) * Math.PI * 2;
      outer.push(rr * Math.cos(a0), yy, rr * Math.sin(a0), rr * Math.cos(a1), yy, rr * Math.sin(a1));
    }
  }
  pushGroundGrid(outer, floorY, 1.5, 7);

  const accent: number[] = [];
  accent.push(0, floorY, 0, 0, springY + R, 0);

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Merkaba (Interlocked Star Tetrahedron)
 */
function buildMerkabaData(count: number): SampledGeometryData {
  const rand = mulberry32(7711 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const s = 0.68;
  const tetA: [number, number, number][] = [
    [s, s, s],
    [s, -s, -s],
    [-s, s, -s],
    [-s, -s, s],
  ];
  const tetB: [number, number, number][] = [
    [-s, -s, -s],
    [-s, s, s],
    [s, -s, s],
    [s, s, -s],
  ];

  const sampleTet = (verts: [number, number, number][]) => {
    let a = rand();
    let b = rand();
    let c = rand();
    let d = rand();
    const sum = a + b + c + d + 0.0001;
    a /= sum;
    b /= sum;
    c /= sum;
    d /= sum;
    return [
      verts[0][0] * a + verts[1][0] * b + verts[2][0] * c + verts[3][0] * d,
      verts[0][1] * a + verts[1][1] * b + verts[2][1] * c + verts[3][1] * d,
      verts[0][2] * a + verts[1][2] * b + verts[2][2] * c + verts[3][2] * d,
    ];
  };

  for (let i = 0; i < count; i++) {
    const pt = i % 2 === 0 ? sampleTet(tetA) : sampleTet(tetB);
    positions[i * 3] = pt[0];
    positions[i * 3 + 1] = pt[1];
    positions[i * 3 + 2] = pt[2];
    accentWeights[i] = 0.4;
  }

  const outer: number[] = [];
  const addTetEdges = (arr: number[], v: [number, number, number][]) => {
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        arr.push(...v[i], ...v[j]);
      }
    }
  };
  addTetEdges(outer, tetA);

  const accent: number[] = [];
  addTetEdges(accent, tetB);

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Megalithic Stone Circle (Stonehenge)
 */
function buildMegalithData(count: number): SampledGeometryData {
  const rand = mulberry32(8811 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const floorY = -0.56;
  const R = 0.92;
  const pillars = 10;

  for (let i = 0; i < count; i++) {
    if (rand() < 0.35) {
      const idx = Math.floor(rand() * pillars);
      const a = (idx / pillars) * Math.PI * 2;
      const innerR = R - 0.11 + (rand() * 2 - 1) * 0.04;
      positions[i * 3] = innerR * Math.cos(a);
      positions[i * 3 + 1] = floorY + rand() * 0.68;
      positions[i * 3 + 2] = innerR * Math.sin(a);
      accentWeights[i] = 0.65;
    } else {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 0.84;
      positions[i * 3] = r * Math.cos(a);
      positions[i * 3 + 1] = floorY + rand() * 0.72;
      positions[i * 3 + 2] = r * Math.sin(a);
      accentWeights[i] = 0.2;
    }
  }

  const outer: number[] = [];
  const accent: number[] = [];
  for (let i = 0; i < pillars; i++) {
    const a = (i / pillars) * Math.PI * 2;
    const cx = R * Math.cos(a);
    const cz = R * Math.sin(a);
    pushBoxLines(outer, cx, floorY + 0.34, cz, 0.14, 0.68, 0.14);
    if (i % 2 === 0) {
      const a2 = ((i + 1) / pillars) * Math.PI * 2;
      const mx = (cx + R * Math.cos(a2)) * 0.5;
      const mz = (cz + R * Math.sin(a2)) * 0.5;
      pushBoxLines(accent, mx, floorY + 0.72, mz, 0.45, 0.1, 0.2);
    }
  }
  pushBoxLines(accent, 0, floorY + 0.05, 0, 0.28, 0.1, 0.18);
  pushGroundGrid(outer, floorY, 1.6, 8);

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

function pointToTriangleDistSq(
  px: number,
  py: number,
  pz: number,
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3
): number {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
  const acx = c.x - a.x, acy = c.y - a.y, acz = c.z - a.z;
  const apx = px - a.x, apy = py - a.y, apz = pz - a.z;

  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) return apx * apx + apy * apy + apz * apz;

  const bpx = px - b.x, bpy = py - b.y, bpz = pz - b.z;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return bpx * bpx + bpy * bpy + bpz * bpz;

  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    const dx = a.x + abx * v - px, dy = a.y + aby * v - py, dz = a.z + abz * v - pz;
    return dx * dx + dy * dy + dz * dz;
  }

  const cpx = px - c.x, cpy = py - c.y, cpz = pz - c.z;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return cpx * cpx + cpy * cpy + cpz * cpz;

  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    const dx = a.x + acx * w - px, dy = a.y + acy * w - py, dz = a.z + acz * w - pz;
    return dx * dx + dy * dy + dz * dz;
  }

  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    const dx = b.x + (c.x - b.x) * w - px, dy = b.y + (c.y - b.y) * w - py, dz = b.z + (c.z - b.z) * w - pz;
    return dx * dx + dy * dy + dz * dz;
  }

  const denom = 1.0 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  const dx = a.x + abx * v + acx * w - px;
  const dy = a.y + aby * v + acy * w - py;
  const dz = a.z + abz * v + acz * w - pz;
  return dx * dx + dy * dy + dz * dz;
}

function computeGlbInteriorGrid(
  triangles: { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; normal: THREE.Vector3; area: number }[],
  N: number
): { inside: Uint8Array; walls: Uint8Array } {
  const total = N * N * N;
  const voxelStep = 2.4 / (N - 1);
  const minDistSq = new Float32Array(total).fill(1e6);

  const C = 8;
  const buckets: number[][] = Array.from({ length: C * C * C }, () => []);
  const stride = Math.max(1, Math.floor(triangles.length / 4500));
  const worldToCoarse = (v: number) => Math.max(0, Math.min(C - 1, Math.floor(((v + 1.2) / 2.4) * C)));

  for (let ti = 0; ti < triangles.length; ti += stride) {
    const tri = triangles[ti];
    const minX = Math.min(tri.a.x, tri.b.x, tri.c.x) - voxelStep * 2;
    const maxX = Math.max(tri.a.x, tri.b.x, tri.c.x) + voxelStep * 2;
    const minY = Math.min(tri.a.y, tri.b.y, tri.c.y) - voxelStep * 2;
    const maxY = Math.max(tri.a.y, tri.b.y, tri.c.y) + voxelStep * 2;
    const minZ = Math.min(tri.a.z, tri.b.z, tri.c.z) - voxelStep * 2;
    const maxZ = Math.max(tri.a.z, tri.b.z, tri.c.z) + voxelStep * 2;
    const cx0 = worldToCoarse(minX), cx1 = worldToCoarse(maxX);
    const cy0 = worldToCoarse(minY), cy1 = worldToCoarse(maxY);
    const cz0 = worldToCoarse(minZ), cz1 = worldToCoarse(maxZ);
    for (let cz = cz0; cz <= cz1; cz++) {
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          buckets[(cz * C + cy) * C + cx].push(ti);
        }
      }
    }
  }

  for (let iz = 0; iz < N; iz++) {
    const wz = (iz / (N - 1)) * 2.4 - 1.2;
    const cz = Math.min(C - 1, Math.floor((iz / N) * C));
    for (let iy = 0; iy < N; iy++) {
      const wy = (iy / (N - 1)) * 2.4 - 1.2;
      const cy = Math.min(C - 1, Math.floor((iy / N) * C));
      for (let ix = 0; ix < N; ix++) {
        const wx = (ix / (N - 1)) * 2.4 - 1.2;
        const cx = Math.min(C - 1, Math.floor((ix / N) * C));
        const list = buckets[(cz * C + cy) * C + cx];
        if (list.length === 0) continue;
        let best = 1e6;
        for (let k = 0; k < list.length; k++) {
          const tri = triangles[list[k]];
          const d2 = pointToTriangleDistSq(wx, wy, wz, tri.a, tri.b, tri.c);
          if (d2 < best) best = d2;
        }
        minDistSq[(iz * N + iy) * N + ix] = best;
      }
    }
  }

  const shellThreshSq = (voxelStep * 1.15) * (voxelStep * 1.15);
  const shell = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (minDistSq[i] <= shellThreshSq) shell[i] = 1;
  }

  const outside = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;
  const tryPush = (idx: number) => {
    if (!shell[idx] && !outside[idx]) {
      outside[idx] = 1;
      queue[qTail++] = idx;
    }
  };
  for (let iz = 0; iz < N; iz++) {
    for (let iy = 0; iy < N; iy++) {
      for (let ix = 0; ix < N; ix++) {
        if (ix === 0 || ix === N - 1 || iy === 0 || iy === N - 1 || iz === 0 || iz === N - 1) {
          tryPush((iz * N + iy) * N + ix);
        }
      }
    }
  }
  while (qHead < qTail) {
    const idx = queue[qHead++];
    const iz = Math.floor(idx / (N * N));
    const rem = idx - iz * N * N;
    const iy = Math.floor(rem / N);
    const ix = rem - iy * N;
    if (ix + 1 < N) tryPush(idx + 1);
    if (ix - 1 >= 0) tryPush(idx - 1);
    if (iy + 1 < N) tryPush(idx + N);
    if (iy - 1 >= 0) tryPush(idx - N);
    if (iz + 1 < N) tryPush(idx + N * N);
    if (iz - 1 >= 0) tryPush(idx - N * N);
  }

  let closedInteriorCount = 0;
  for (let i = 0; i < total; i++) {
    if (!outside[i] && !shell[i]) closedInteriorCount++;
  }

  const inside = new Uint8Array(total);
  const walls = new Uint8Array(total);
  const openShellThreshSq = (voxelStep * 1.95) * (voxelStep * 1.95);
  const minClosed = Math.round(320 * Math.pow(N / 32, 3));
  const useClosedInterior = closedInteriorCount >= minClosed;
  for (let i = 0; i < total; i++) {
    const isIn = useClosedInterior ? (!outside[i] ? 1 : 0) : minDistSq[i] <= openShellThreshSq ? 1 : 0;
    inside[i] = isIn;
    walls[i] = isIn ? 0 : 1;
  }
  return { inside, walls };
}

/**
 * Voxelize arbitrary .glb triangles on 32³ & 48³ domains ([-1.2, 1.2]³) + 6-neighbor exterior flood fill
 * + 3D Chamfer distance transform so FDTD walls (Med & High) and GLSL clamping stay faithfully inside the loaded mesh.
 */
function buildGlbVoxelField(
  triangles: { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; normal: THREE.Vector3; area: number }[]
): {
  customVoxelWalls32: Uint8Array;
  customVoxelWalls48: Uint8Array;
  customSdfAtlas32: Uint8Array;
  interiorCoords: Float32Array;
} {
  const N = 32;
  const total = N * N * N;
  const voxelStep = 2.4 / (N - 1);
  const { inside, walls: customVoxelWalls32 } = computeGlbInteriorGrid(triangles, 32);
  const { walls: customVoxelWalls48 } = computeGlbInteriorGrid(triangles, 48);

  const interiorList: number[] = [];
  for (let iz = 0; iz < N; iz++) {
    for (let iy = 0; iy < N; iy++) {
      for (let ix = 0; ix < N; ix++) {
        const idx = (iz * N + iy) * N + ix;
        if (inside[idx]) {
          interiorList.push(
            (ix / (N - 1)) * 2.4 - 1.2,
            (iy / (N - 1)) * 2.4 - 1.2,
            (iz / (N - 1)) * 2.4 - 1.2
          );
        }
      }
    }
  }

  // Two-pass 3D Chamfer distance transform for fast SDF outside & inside distances
  const distOut = new Float32Array(total);
  const distIn = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    distOut[i] = inside[i] ? 0 : 12;
    distIn[i] = inside[i] ? 12 : 0;
  }
  const sweepDist = (arr: Float32Array) => {
    const d1 = voxelStep;
    const d2 = voxelStep * 1.4142;
    for (let pass = 0; pass < 2; pass++) {
      const zStart = pass === 0 ? 0 : N - 1, zEnd = pass === 0 ? N : -1, dzStep = pass === 0 ? 1 : -1;
      const yStart = pass === 0 ? 0 : N - 1, yEnd = pass === 0 ? N : -1, dyStep = pass === 0 ? 1 : -1;
      const xStart = pass === 0 ? 0 : N - 1, xEnd = pass === 0 ? N : -1, dxStep = pass === 0 ? 1 : -1;
      for (let iz = zStart; iz !== zEnd; iz += dzStep) {
        for (let iy = yStart; iy !== yEnd; iy += dyStep) {
          for (let ix = xStart; ix !== xEnd; ix += dxStep) {
            const idx = (iz * N + iy) * N + ix;
            let best = arr[idx];
            if (best === 0) continue;
            if (ix - dxStep >= 0 && ix - dxStep < N) best = Math.min(best, arr[idx - dxStep] + d1);
            if (iy - dyStep >= 0 && iy - dyStep < N) best = Math.min(best, arr[idx - dyStep * N] + d1);
            if (iz - dzStep >= 0 && iz - dzStep < N) best = Math.min(best, arr[idx - dzStep * N * N] + d1);
            if (ix - dxStep >= 0 && ix - dxStep < N && iy - dyStep >= 0 && iy - dyStep < N) {
              best = Math.min(best, arr[idx - dxStep - dyStep * N] + d2);
            }
            if (ix - dxStep >= 0 && ix - dxStep < N && iz - dzStep >= 0 && iz - dzStep < N) {
              best = Math.min(best, arr[idx - dxStep - dzStep * N * N] + d2);
            }
            if (iy - dyStep >= 0 && iy - dyStep < N && iz - dzStep >= 0 && iz - dzStep < N) {
              best = Math.min(best, arr[idx - dyStep * N - dzStep * N * N] + d2);
            }
            arr[idx] = best;
          }
        }
      }
    }
  };
  sweepDist(distOut);
  sweepDist(distIn);

  const phi = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    phi[i] = inside[i] ? -distIn[i] : distOut[i];
  }

  // Pack 32³ SDF gradient + signed distance into 8x4 Z-tile atlas (256x128 RGBA)
  const tilesX = 8;
  const atlasW = tilesX * N;
  const atlasH = 4 * N;
  const customSdfAtlas32 = new Uint8Array(atlasW * atlasH * 4);
  const samplePhi = (ix: number, iy: number, iz: number) =>
    phi[Math.max(0, Math.min(N - 1, iz)) * N * N + Math.max(0, Math.min(N - 1, iy)) * N + Math.max(0, Math.min(N - 1, ix))];

  for (let iz = 0; iz < N; iz++) {
    const tileX = iz % tilesX;
    const tileY = Math.floor(iz / tilesX);
    for (let iy = 0; iy < N; iy++) {
      const py = tileY * N + iy;
      for (let ix = 0; ix < N; ix++) {
        const px = tileX * N + ix;
        const idx = (iz * N + iy) * N + ix;
        const outIdx = (py * atlasW + px) * 4;
        let gx = samplePhi(ix + 1, iy, iz) - samplePhi(ix - 1, iy, iz);
        let gy = samplePhi(ix, iy + 1, iz) - samplePhi(ix, iy - 1, iz);
        let gz = samplePhi(ix, iy, iz + 1) - samplePhi(ix, iy, iz - 1);
        const glen = Math.hypot(gx, gy, gz) || 1;
        gx /= glen;
        gy /= glen;
        gz /= glen;
        const normDist = Math.max(-1, Math.min(1, phi[idx] / 1.2));
        customSdfAtlas32[outIdx] = Math.round((gx * 0.5 + 0.5) * 255);
        customSdfAtlas32[outIdx + 1] = Math.round((gy * 0.5 + 0.5) * 255);
        customSdfAtlas32[outIdx + 2] = Math.round((gz * 0.5 + 0.5) * 255);
        customSdfAtlas32[outIdx + 3] = Math.round((normDist * 0.5 + 0.5) * 255);
      }
    }
  }

  return {
    customVoxelWalls32,
    customVoxelWalls48,
    customSdfAtlas32,
    interiorCoords: new Float32Array(interiorList),
  };
}

/**
 * Parses and voxelizes a .glb / .gltf file ONCE (cached for instant Grain-count resamples)
 */
export async function parseAndVoxelizeGLB(file: File): Promise<ParsedGlbMesh> {
  // Fast pre-flight check on binary GLB header for Draco extension before loading
  const headSlice = await file.slice(0, Math.min(file.size, 65536)).arrayBuffer();
  if (headSlice.byteLength >= 20) {
    const view = new DataView(headSlice);
    if (view.getUint32(0, true) === 0x46546c67) {
      const jsonLen = Math.min(view.getUint32(12, true), headSlice.byteLength - 20);
      if (jsonLen > 0) {
        const jsonTxt = new TextDecoder().decode(new Uint8Array(headSlice, 20, jsonLen));
        if (jsonTxt.includes('KHR_draco_mesh_compression')) {
          throw new Error('GLB_DRACO_UNSUPPORTED');
        }
      }
    }
  }

  const url = URL.createObjectURL(file);
  const loadedGeoms: THREE.BufferGeometry[] = [];
  try {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    const loader = new GLTFLoader();
    let gltf;
    try {
      gltf = await loader.loadAsync(url);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/DRACOLoader|KHR_draco_mesh_compression/i.test(msg)) {
        throw new Error('GLB_DRACO_UNSUPPORTED');
      }
      throw err;
    }

    const meshes: THREE.Mesh[] = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        meshes.push(m);
        if (m.geometry) loadedGeoms.push(m.geometry);
      }
    });

    if (meshes.length === 0) {
      throw new Error('Nessuna mesh 3D trovata nel file .glb');
    }

    const box = new THREE.Box3().setFromObject(gltf.scene);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
    const normScale = 1.66 / maxDim;

    const triangles: ParsedGlbMesh['triangles'] = [];
    const wireLines: number[] = [];
    let totalArea = 0;

    for (const mesh of meshes) {
      const geom = mesh.geometry;
      const posAttr = geom.getAttribute('position');
      if (!posAttr) continue;

      const edges = new THREE.EdgesGeometry(geom, 24);
      const edgePos = edges.getAttribute('position');
      for (let i = 0; i < edgePos.count; i++) {
        const v = new THREE.Vector3(edgePos.getX(i), edgePos.getY(i), edgePos.getZ(i));
        v.applyMatrix4(mesh.matrixWorld).sub(center).multiplyScalar(normScale);
        wireLines.push(v.x, v.y, v.z);
      }
      edges.dispose();

      const index = geom.getIndex();
      const triCount = index ? index.count / 3 : posAttr.count / 3;
      const getV = (idx: number) =>
        new THREE.Vector3(posAttr.getX(idx), posAttr.getY(idx), posAttr.getZ(idx))
          .applyMatrix4(mesh.matrixWorld)
          .sub(center)
          .multiplyScalar(normScale);

      for (let t = 0; t < triCount; t++) {
        const i0 = index ? index.getX(t * 3) : t * 3;
        const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
        const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
        const a = getV(i0);
        const b = getV(i1);
        const c = getV(i2);
        const ab = new THREE.Vector3().subVectors(b, a);
        const ac = new THREE.Vector3().subVectors(c, a);
        const cross = ab.cross(ac);
        const len = cross.length();
        const area = len * 0.5;
        if (area > 1e-8) {
          triangles.push({ a, b, c, normal: cross.divideScalar(len), area });
          totalArea += area;
        }
      }
    }

    if (triangles.length === 0) {
      throw new Error('La mesh non contiene triangoli validi');
    }

    const cdf = new Float32Array(triangles.length);
    let acc = 0;
    for (let i = 0; i < triangles.length; i++) {
      acc += triangles[i].area / totalArea;
      cdf[i] = acc;
    }

    const { customVoxelWalls32, customVoxelWalls48, customSdfAtlas32, interiorCoords } =
      buildGlbVoxelField(triangles);

    return {
      wireframePositions: new Float32Array(wireLines),
      triangles,
      cdf,
      customVoxelWalls32,
      customVoxelWalls48,
      customSdfAtlas32,
      interiorCoords,
    };
  } finally {
    for (const g of loadedGeoms) g.dispose();
    URL.revokeObjectURL(url);
  }
}

export function sampleParsedGlbPoints(parsed: ParsedGlbMesh, count: number): SampledGeometryData {
  const rand = mulberry32(9001 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);
  const voxCount = parsed.interiorCoords.length / 3;
  const { triangles, cdf } = parsed;
  const halfStep = (2.4 / 31) * 0.45;

  for (let i = 0; i < count; i++) {
    if (voxCount > 0 && rand() < 0.65) {
      // Sample strictly inside valid voxelized interior/cavity volume
      const vIdx = Math.floor(rand() * voxCount) * 3;
      positions[i * 3] = parsed.interiorCoords[vIdx] + (rand() * 2 - 1) * halfStep;
      positions[i * 3 + 1] = parsed.interiorCoords[vIdx + 1] + (rand() * 2 - 1) * halfStep;
      positions[i * 3 + 2] = parsed.interiorCoords[vIdx + 2] + (rand() * 2 - 1) * halfStep;
      accentWeights[i] = 0.72;
    } else {
      const target = rand();
      let lo = 0;
      let hi = triangles.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cdf[mid] < target) lo = mid + 1;
        else hi = mid;
      }
      const tri = triangles[lo];
      let r1 = rand();
      let r2 = rand();
      if (r1 + r2 > 1) {
        r1 = 1 - r1;
        r2 = 1 - r2;
      }
      const r0 = 1 - r1 - r2;
      const sx = tri.a.x * r0 + tri.b.x * r1 + tri.c.x * r2;
      const sy = tri.a.y * r0 + tri.b.y * r1 + tri.c.y * r2;
      const sz = tri.a.z * r0 + tri.b.z * r1 + tri.c.z * r2;
      // Offset gently inward along triangle normal instead of pulling blindly toward origin
      const inset = rand() * 0.025;
      positions[i * 3] = sx - tri.normal.x * inset;
      positions[i * 3 + 1] = sy - tri.normal.y * inset;
      positions[i * 3 + 2] = sz - tri.normal.z * inset;
      accentWeights[i] = 0.18;
    }
  }

  return {
    positions,
    wireframePositions: parsed.wireframePositions,
    accentWireframePositions: new Float32Array(0),
    accentWeights,
    customVoxelWalls32: parsed.customVoxelWalls32,
    customVoxelWalls48: parsed.customVoxelWalls48,
    customSdfAtlas32: parsed.customSdfAtlas32,
  };
}

/**
 * Custom .glb / .gltf Loader
 */
export async function loadAndSampleGLB(
  file: File,
  count: number
): Promise<SampledGeometryData> {
  const parsed = await parseAndVoxelizeGLB(file);
  return sampleParsedGlbPoints(parsed, count);
}
