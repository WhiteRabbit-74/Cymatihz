import * as THREE from 'three';
import { ContainerShape } from '../types/cymatics';

export interface SampledGeometryData {
  positions: Float32Array;
  wireframePositions: Float32Array;
  accentWireframePositions: Float32Array;
  accentWeights: Float32Array;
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
      return { position: [0, -0.08, 0.02], scale: 0.25 };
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
      const rRaw = rand();
      const r = rRaw < 0.28 ? 0.92 + 0.04 * rand() : Math.cbrt(rand()) * 0.95;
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
      x = (rand() * 2 - 1) * 0.12;
      y = -0.14 + rand() * 0.28;
      z = (rand() * 2 - 1) * 0.18;
      accent = 1.0;
    } else if (roll < 0.36) {
      const t = rand();
      x = (rand() * 2 - 1) * 0.08;
      y = -0.35 + t * 0.30;
      z = -0.30 + t * 0.34 + (rand() * 2 - 1) * 0.04;
      accent = 0.7;
    } else if (roll < 0.43) {
      const angle = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 0.10;
      x = r * Math.cos(angle);
      z = r * Math.sin(angle);
      y = baseY - rand() * 0.42;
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
  // Causeways & Sphinx outline east of Khafre
  accent.push(0.0, baseY + 0.01, 0.52, 0.0, baseY + 0.01, 1.35);
  accent.push(-0.72, baseY + 0.01, -0.14, -0.25, baseY + 0.01, 0.95);
  pushBoxLines(accent, -0.22, baseY + 0.06, 1.02, 0.14, 0.12, 0.32); // Sphinx monument box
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
      // Concentration around Pillar 18 & Pillar 31 (5.5m central twin monoliths)
      const cx = roll < 0.11 ? -0.24 : 0.24;
      positions[i * 3] = cx + (rand() * 2 - 1) * 0.10;
      positions[i * 3 + 1] = floorY + rand() * 0.82;
      positions[i * 3 + 2] = (rand() * 2 - 1) * 0.12;
      accentWeights[i] = 1.0;
    } else if (roll < 0.44) {
      // Perimeter 12 T-pillars
      const idx = Math.floor(rand() * pillars);
      const a = (idx / pillars) * Math.PI * 2;
      positions[i * 3] = R * Math.cos(a) + (rand() * 2 - 1) * 0.08;
      positions[i * 3 + 1] = floorY + rand() * 0.56;
      positions[i * 3 + 2] = R * Math.sin(a) + (rand() * 2 - 1) * 0.08;
      accentWeights[i] = 0.65;
    } else {
      // Acoustic cavity inside Enclosure D (bounded to perimeter stone wall height 0.56)
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * (R * 0.92);
      positions[i * 3] = r * Math.cos(a);
      positions[i * 3 + 1] = floorY + rand() * 0.54;
      positions[i * 3 + 2] = r * Math.sin(a);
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
 * Mesoamerican Step Pyramid (Chichen Itza / Kukulcan)
 */
function buildStepPyramidData(count: number): SampledGeometryData {
  const rand = mulberry32(5511 + count);
  const positions = new Float32Array(count * 3);
  const accentWeights = new Float32Array(count);

  const tiers = 5;
  const baseY = -0.60;
  const tierH = 0.20;

  for (let i = 0; i < count; i++) {
    const tIdx = Math.floor(rand() * tiers);
    const span = 0.95 - tIdx * 0.145;
    positions[i * 3] = (rand() * 2 - 1) * span;
    positions[i * 3 + 1] = baseY + tIdx * tierH + rand() * tierH;
    positions[i * 3 + 2] = (rand() * 2 - 1) * span;
    accentWeights[i] = tIdx >= 3 ? 0.65 : 0.15;
  }

  const outer: number[] = [];
  for (let t = 0; t < tiers; t++) {
    const s = (0.96 - t * 0.145) * 2.0;
    const cy = baseY + (t + 0.5) * tierH;
    pushBoxLines(outer, 0, cy, 0, s, tierH, s);
  }
  pushGroundGrid(outer, baseY, 1.65, 8);

  const accent: number[] = [];
  const topY = baseY + tiers * tierH;
  pushBoxLines(accent, 0, topY + 0.11, 0, 0.40, 0.22, 0.40);
  accent.push(0, baseY, 1.0, 0, topY, 0.20, 0, baseY, -1.0, 0, topY, -0.20);
  accent.push(1.0, baseY, 0, 0.20, topY, 0, -1.0, baseY, 0, -0.20, topY, 0);

  return {
    positions,
    wireframePositions: new Float32Array(outer),
    accentWireframePositions: new Float32Array(accent),
    accentWeights,
  };
}

/**
 * Pantheon / Hypogeum Ribbed Dome Temple
 */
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
      positions[i * 3] = R * Math.cos(a) + (rand() * 2 - 1) * 0.10;
      positions[i * 3 + 1] = floorY + rand() * 0.68;
      positions[i * 3 + 2] = R * Math.sin(a) + (rand() * 2 - 1) * 0.10;
      accentWeights[i] = 0.65;
    } else {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * (R * 0.95);
      positions[i * 3] = r * Math.cos(a);
      positions[i * 3 + 1] = floorY + rand() * 0.90;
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

/**
 * Custom .glb / .gltf Loader
 */
export async function loadAndSampleGLB(
  file: File,
  count: number
): Promise<SampledGeometryData> {
  const url = URL.createObjectURL(file);
  try {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(url);

    const meshes: THREE.Mesh[] = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        meshes.push(obj as THREE.Mesh);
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
    const normScale = 1.70 / maxDim;

    const triangles: { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; area: number }[] = [];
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
        const area = ab.cross(ac).length() * 0.5;
        if (area > 1e-8) {
          triangles.push({ a, b, c, area });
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

    const rand = mulberry32(9001 + count);
    const positions = new Float32Array(count * 3);
    const accentWeights = new Float32Array(count);

    for (let i = 0; i < count; i++) {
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

      const depth = rand() < 0.35 ? 0.96 : 0.20 + 0.76 * Math.cbrt(rand());
      positions[i * 3] = sx * depth;
      positions[i * 3 + 1] = sy * depth;
      positions[i * 3 + 2] = sz * depth;
      accentWeights[i] = depth < 0.65 ? 0.8 : 0.1;
    }

    return {
      positions,
      wireframePositions: new Float32Array(wireLines),
      accentWireframePositions: new Float32Array(0),
      accentWeights,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
