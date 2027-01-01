import * as THREE from 'three';
import { ContainerShape } from '../types/cymatics';
import { probeFloatRenderTargetType, verifyRenderTargetComplete } from './fboGuard';

export type FdtdResolution = 32 | 48;

interface AtlasLayout {
  gridN: FdtdResolution;
  tilesX: number;
  tilesY: number;
  width: number;
  height: number;
}

const ATLAS_LAYOUTS: Record<FdtdResolution, AtlasLayout> = {
  32: { gridN: 32, tilesX: 8, tilesY: 4, width: 256, height: 128 },
  48: { gridN: 48, tilesX: 8, tilesY: 6, width: 384, height: 288 },
};

const FDTD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FDTD_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uPrevState;
  uniform sampler2D uWallMask;
  uniform float uGridN;
  uniform float uTilesX;
  uniform float uTilesY;
  uniform float uTime;
  uniform vec4 uFreqs;
  uniform vec4 uWeights;
  uniform float uBeatPulse;
  uniform float uAudioActive;
  uniform vec3 uSourcePos;
  uniform vec3 uSourceEdge;
  uniform vec3 uSourceStereo;
  uniform int uSpeakerMode;
  uniform float uTorusRingSrc;
  uniform float uSubstepDampExp; // 0 = center, 1 = edge, 2 = stereo dual driver

  varying vec2 vUv;

  vec4 fetchVoxel(float ix, float iy, float iz) {
    float cx = clamp(ix, 0.0, uGridN - 1.0);
    float cy = clamp(iy, 0.0, uGridN - 1.0);
    float cz = clamp(iz, 0.0, uGridN - 1.0);

    float tileX = mod(cz, uTilesX);
    float tileY = floor(cz / uTilesX);

    vec2 atlasSize = vec2(uGridN * uTilesX, uGridN * uTilesY);
    vec2 px = vec2(tileX * uGridN + cx + 0.5, tileY * uGridN + cy + 0.5);
    return texture2D(uPrevState, px / atlasSize);
  }

  float fetchWall(float ix, float iy, float iz) {
    if (ix < 0.0 || ix >= uGridN || iy < 0.0 || iy >= uGridN || iz < 0.0 || iz >= uGridN) {
      return 1.0;
    }
    float tileX = mod(iz, uTilesX);
    float tileY = floor(iz / uTilesX);
    vec2 atlasSize = vec2(uGridN * uTilesX, uGridN * uTilesY);
    vec2 px = vec2(tileX * uGridN + ix + 0.5, tileY * uGridN + iy + 0.5);
    return texture2D(uWallMask, px / atlasSize).r;
  }

  float freqToDriveOmega(float hz) {
    // Map full spectral range (0.5..1600 Hz) smoothly onto resolvable FDTD angular frequencies below grid Nyquist
    float norm = clamp((log2(max(0.5, hz)) - log2(0.5)) / (log2(1600.0) - log2(0.5)), 0.0, 1.0);
    return mix(0.14, 1.58, norm);
  }

  void main() {
    vec2 atlasSize = vec2(uGridN * uTilesX, uGridN * uTilesY);
    vec2 coord = floor(vUv * atlasSize);

    float tileX = floor(coord.x / uGridN);
    float tileY = floor(coord.y / uGridN);
    float ix = coord.x - tileX * uGridN;
    float iy = coord.y - tileY * uGridN;
    float iz = tileY * uTilesX + tileX;

    vec2 maskSample = texture2D(uWallMask, (coord + 0.5) / atlasSize).rg;
    float wall = maskSample.r;
    float sponge = maskSample.g;

    if (wall > 0.5) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
      return;
    }

    vec4 center = texture2D(uPrevState, (coord + 0.5) / atlasSize);
    float pCurr = center.r;
    float pPrev = center.g;
    float rmsPrev = center.b;

    // 6-neighbor Laplacian with exact Neumann rigid-wall reflection (dp/dn = 0 => nb = pCurr)
    float pxP = fetchWall(ix + 1.0, iy, iz) > 0.5 ? pCurr : fetchVoxel(ix + 1.0, iy, iz).r;
    float pxN = fetchWall(ix - 1.0, iy, iz) > 0.5 ? pCurr : fetchVoxel(ix - 1.0, iy, iz).r;
    float pyP = fetchWall(ix, iy + 1.0, iz) > 0.5 ? pCurr : fetchVoxel(ix, iy + 1.0, iz).r;
    float pyN = fetchWall(ix, iy - 1.0, iz) > 0.5 ? pCurr : fetchVoxel(ix, iy - 1.0, iz).r;
    float pzP = fetchWall(ix, iy, iz + 1.0) > 0.5 ? pCurr : fetchVoxel(ix, iy, iz + 1.0).r;
    float pzN = fetchWall(ix, iy, iz - 1.0) > 0.5 ? pCurr : fetchVoxel(ix, iy, iz - 1.0).r;

    float lap = (pxP + pxN + pyP + pyN + pzP + pzN) - 6.0 * pCurr;

    // Voxel world coordinate in [-1.2, +1.2]^3
    vec3 pos = (vec3(ix, iy, iz) / max(1.0, uGridN - 1.0)) * 2.4 - 1.2;

    // Multi-harmonic acoustic transducer injection (Center, Edge, or Twin Stereo Opposed Drivers)
    float wSum = max(0.0001, uWeights.x + uWeights.y + uWeights.z + uWeights.w);
    float d0 = uWeights.x > 0.01 && uFreqs.x > 0.5 ? uWeights.x * sin(uTime * freqToDriveOmega(uFreqs.x) * 18.0) : 0.0;
    float d1 = uWeights.y > 0.01 && uFreqs.y > 0.5 ? uWeights.y * sin(uTime * freqToDriveOmega(uFreqs.y) * 18.0) : 0.0;
    float d2 = uWeights.z > 0.01 && uFreqs.z > 0.5 ? uWeights.z * sin(uTime * freqToDriveOmega(uFreqs.z) * 18.0) : 0.0;
    float d3 = uWeights.w > 0.01 && uFreqs.w > 0.5 ? uWeights.w * sin(uTime * freqToDriveOmega(uFreqs.w) * 18.0) : 0.0;
    float drive = ((d0 + d1 + d2 + d3) / wSum) * (1.0 + min(uBeatPulse, 1.0) * 0.22) * uAudioActive;

    float srcInject = 0.0;
    if (uSpeakerMode == 1) {
      vec3 dEdge = pos - uSourceEdge;
      srcInject = exp(-dot(dEdge, dEdge) * 16.0) * drive;
    } else if (uSpeakerMode == 2) {
      vec3 dL = pos - uSourceEdge;
      vec3 dR = pos - uSourceStereo;
      float driveL = uWeights.y + uWeights.z > 0.02 ? (d0 + d2) / max(0.0001, uWeights.x + uWeights.z) * (1.0 + min(uBeatPulse, 1.0) * 0.22) * uAudioActive : drive;
      float driveR = uWeights.y + uWeights.w > 0.02 ? (d1 + d3) / max(0.0001, uWeights.y + uWeights.w) * (1.0 + min(uBeatPulse, 1.0) * 0.22) * uAudioActive : -drive * 0.85;
      srcInject = exp(-dot(dL, dL) * 18.0) * driveL * 0.75 + exp(-dot(dR, dR) * 18.0) * driveR * 0.75;
    } else if (uTorusRingSrc > 0.5) {
      float dr = length(pos.xz) - 0.66;
      srcInject = exp(-(dr * dr + pos.y * pos.y) * 28.0) * drive * 0.65;
    } else {
      vec3 dSrc = pos - uSourcePos;
      srcInject = exp(-dot(dSrc, dSrc) * 15.0) * drive;
    }

    // Courant-stable wave step (c^2 = 0.25 <= 1/3) + substep-invariant Q when active, swift decay on audio stop
    float c2 = 0.25;
    float baseDamp = pow(mix(0.950, 0.995, clamp(uAudioActive, 0.0, 1.0)), uSubstepDampExp);
    float damping = mix(baseDamp, 0.84, sponge);
    float pNext = (2.0 * pCurr - pPrev + c2 * lap) * damping + srcInject * (0.38 * uSubstepDampExp + 0.04);
    pNext = clamp(pNext, -2.5, 2.5);

    // Standing pressure RMS envelope (0.0 strictly at nodal planes, peak at antinodes)
    float rmsNext = mix(rmsPrev, abs(pNext), 0.065);

    gl_FragColor = vec4(pNext, pCurr, clamp(rmsNext, 0.0, 2.0), 1.0);
  }
`;

/**
 * Evaluates whether voxel p in [-1.2, 1.2]^3 is solid stone/wall (1) or air cavity (0),
 * plus whether it belongs to an open-air absorbing sponge edge (g channel).
 */
function sampleMonumentVoxel(
  shape: ContainerShape,
  x: number,
  y: number,
  z: number
): { wall: number; sponge: number } {
  const edgeDist = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  const sponge = edgeDist > 1.02 ? Math.min(1, (edgeDist - 1.02) / 0.18) : 0;

  switch (shape) {
    case 'sphere': {
      const r = Math.hypot(x, y, z);
      // Soft radial wall past 1.06 keeps 32^3/48^3 FDTD free of voxel stairsteps with smooth boundary damping
      const rimSponge = r > 0.88 ? Math.min(1, (r - 0.88) / 0.18) : 0;
      return { wall: r > 1.06 ? 1 : 0, sponge: rimSponge };
    }
    case 'merkaba': {
      const hs = 0.88;
      const inTetA =
        x + y + z <= hs &&
        x - y - z <= hs &&
        -x + y - z <= hs &&
        -x - y + z <= hs;
      const inTetB =
        -x - y - z <= hs &&
        -x + y + z <= hs &&
        x - y + z <= hs &&
        x + y - z <= hs;
      return { wall: inTetA || inTetB ? 0 : 1, sponge: 0 };
    }
    case 'cube': {
      return { wall: Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > 0.92 ? 1 : 0, sponge: 0 };
    }
    case 'cylinder': {
      const r = Math.hypot(x, z);
      return { wall: r > 0.86 || Math.abs(y) > 0.87 ? 1 : 0, sponge: 0 };
    }
    case 'pyramid': {
      const apex = 0.92;
      const base = -0.82;
      if (y < base || y > apex) return { wall: 1, sponge: 0 };
      const hs = ((apex - y) / (apex - base)) * 0.92;
      return { wall: Math.abs(x) > hs || Math.abs(z) > hs ? 1 : 0, sponge: 0 };
    }
    case 'torus': {
      const q = Math.hypot(x, z) - 0.66;
      const d = Math.hypot(q, y);
      return { wall: d > 0.34 ? 1 : 0, sponge: 0 };
    }
    case 'chladni_circle': {
      const r = Math.hypot(x, z);
      return { wall: r > 0.96 || Math.abs(y) > 0.16 ? 1 : 0, sponge };
    }
    case 'chladni_square': {
      return {
        wall: Math.abs(x) > 0.92 || Math.abs(z) > 0.92 || Math.abs(y) > 0.16 ? 1 : 0,
        sponge,
      };
    }
    case 'cheops': {
      const apex = 0.60;
      const base = -0.62;
      // Open subterranean shaft below Cheops base (matching wireframe & shader clamp [-1.04, -0.62])
      if (y < base) {
        if (y < -1.06) return { wall: 1, sponge: 0 };
        return { wall: Math.abs(x) > 0.095 || Math.abs(z) > 0.095 ? 1 : 0, sponge: 0 };
      }
      if (y > apex) return { wall: 1, sponge: 0 };
      const hs = ((apex - y) / (apex - base)) * 0.94;
      if (Math.abs(x) > hs || Math.abs(z) > hs) return { wall: 1, sponge: 0 };
      // Subtle internal King's Chamber granite box shell with Grand Gallery opening
      const inKingBox = Math.abs(x) <= 0.16 && y >= -0.09 && y <= 0.15 && Math.abs(z) <= 0.18;
      const onKingShell =
        inKingBox && (Math.abs(x) > 0.12 || Math.abs(z) > 0.14 || y > 0.11 || y < -0.06);
      const galleryOpening = Math.abs(x) < 0.06 && z < -0.06 && y >= -0.08 && y <= 0.06;
      return { wall: onKingShell && !galleryOpening ? 1 : 0, sponge: 0 };
    }
    case 'djoser_saqqara': {
      const baseY = -0.58;
      if (y < baseY) {
        if (y < -1.03) return { wall: 1, sponge: 0 };
        const span = y <= -0.92 ? 0.18 : 0.105; // burial vault & 28 m vertical shaft
        return { wall: Math.abs(x) > span || Math.abs(z) > span ? 1 : 0, sponge: 0 };
      }
      const tierH = 0.155;
      if (y > baseY + 6 * tierH) return { wall: 1, sponge: 0 };
      const tierIdx = Math.min(5, Math.max(0, Math.floor((y - baseY) / tierH)));
      const hs = 0.96 - tierIdx * 0.13;
      return { wall: Math.abs(x) > hs || Math.abs(z) > hs * 0.91 ? 1 : 0, sponge: 0 };
    }
    case 'bent_pyramid': {
      const baseY = -0.62;
      const bendY = -0.16;
      const apexY = 0.43;
      if (y < baseY || y > apexY) return { wall: 1, sponge: 0 };
      const hs =
        y <= bendY
          ? 0.94 + ((y - baseY) / (bendY - baseY)) * (0.62 - 0.94)
          : 0.62 * (1 - (y - bendY) / (apexY - bendY));
      return { wall: Math.abs(x) > hs || Math.abs(z) > hs ? 1 : 0, sponge: 0 };
    }
    case 'red_pyramid': {
      const baseY = -0.56;
      const apexY = 0.41;
      if (y < baseY || y > apexY) return { wall: 1, sponge: 0 };
      const hs = ((apexY - y) / (apexY - baseY)) * 1.02;
      return { wall: Math.abs(x) > hs || Math.abs(z) > hs ? 1 : 0, sponge: 0 };
    }
    case 'khafre_malanga': {
      const baseY = -0.35;
      const apexY = 0.78;
      if (y >= baseY) {
        if (y > apexY) return { wall: 1, sponge: 0 };
        const hs = ((apexY - y) / (apexY - baseY)) * 0.84;
        return { wall: Math.abs(x) > hs || Math.abs(z) > hs ? 1 : 0, sponge: 0 };
      }
      if (y < -1.14) return { wall: 1, sponge: 0 };
      if (y <= -0.88) {
        // Subterranean chambers
        return { wall: Math.abs(x) > 0.44 || Math.abs(z) > 0.44 ? 1 : 0, sponge: 0 };
      }
      // 5 vertical spiral shafts connecting pyramid base to underground chambers
      const centers = [
        [0, 0],
        [-0.28, -0.28],
        [0.28, -0.28],
        [-0.28, 0.28],
        [0.28, 0.28],
      ];
      const inShaft = centers.some(([cx, cz]) => Math.hypot(x - cx, z - cz) <= 0.13);
      return { wall: inShaft ? 0 : 1, sponge: 0 };
    }
    case 'gobekli_tepe': {
      if (y < -0.58 || y > 0.35 || Math.hypot(x, z) > 1.05) return { wall: 1, sponge };
      // Exact 12 limestone perimeter T-pillars at R=0.92 + twin monoliths at x=±0.24
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const px = Math.cos(a) * 0.92;
        const pz = Math.sin(a) * 0.92;
        if (Math.hypot(x - px, z - pz) < 0.055 && y < 0.04) {
          return { wall: 1, sponge: 0 };
        }
      }
      if ((Math.hypot(x - 0.24, z) < 0.06 && Math.hypot(x + 0.24, z) < 0.06 ? false : (Math.hypot(x - 0.24, z) < 0.065 || Math.hypot(x + 0.24, z) < 0.065)) && y < 0.28) {
        return { wall: 1, sponge: 0 };
      }
      return { wall: 0, sponge };
    }
    case 'megalith': {
      const r = Math.hypot(x, z);
      if (y < -0.57 || y > 0.45 || r > 1.04) return { wall: 1, sponge };
      // Stonehenge sarsen stone ring at R=0.92 (Cox acoustic reflector array)
      if (r > 0.86 && r < 0.97 && y < 0.22) {
        const theta = Math.atan2(z, x);
        if (Math.cos(theta * 10.0) > 0.35) {
          return { wall: 1, sponge: 0 };
        }
      }
      return { wall: 0, sponge };
    }
    case 'dome_temple': {
      const r = Math.hypot(x, z);
      if (y < -0.62) return { wall: 1, sponge: 0 };
      if (y <= 0.05) return { wall: r > 0.88 ? 1 : 0, sponge: 0 };
      // Upper hemisphere + open zenith oculus at top (r < 0.15, y > 0.72)
      const inOculus = r < 0.16 && y > 0.72;
      if (inOculus) return { wall: 0, sponge: 1 };
      return { wall: Math.hypot(x, y, z) > 0.88 ? 1 : 0, sponge: 0 };
    }
    case 'newgrange': {
      const floorY = -0.48;
      const R = 0.96;
      const r = Math.hypot(x, z);
      if (y < floorY || r > R) return { wall: 1, sponge: 0 };
      const domeH = 0.68 * Math.sqrt(Math.max(0, 1 - (r * r) / (R * R + 0.02)));
      return { wall: y > floorY + domeH + 0.02 ? 1 : 0, sponge: 0 };
    }
    case 'step_pyramid': {
      const base = -0.64;
      const apex = 0.44;
      if (y < base || y > apex) return { wall: 1, sponge };
      const normY = (y - base) / (apex - base);
      const tierIdx = Math.min(8, Math.max(0, Math.floor(normY * 9.0)));
      const hs = 0.96 - tierIdx * 0.092;
      // Hollow stepped Maya sanctuary cavity bounded by 9 tiered limestone walls
      const insideCavity = Math.abs(x) <= hs && Math.abs(z) <= hs;
      return { wall: insideCavity ? 0 : 1, sponge };
    }
    case 'giza_plateau': {
      const baseY = -0.52;
      if (y < baseY) return { wall: 1, sponge: 0 };
      const pyramids = [
        { cx: 0.0, cz: 0.0, hs: 0.52, h: 0.66 },
        { cx: -0.72, cz: -0.62, hs: 0.48, h: 0.64 },
        { cx: 0.68, cz: 0.64, hs: 0.28, h: 0.34 },
      ];
      for (const p of pyramids) {
        if (y <= baseY + p.h) {
          const hs = ((baseY + p.h - y) / p.h) * p.hs;
          if (Math.abs(x - p.cx) <= hs && Math.abs(z - p.cz) <= hs) {
            return { wall: 0, sponge: 0 };
          }
        }
      }
      return { wall: 1, sponge: 0 };
    }
    case 'hypogeum': {
      const floorY = -0.36;
      if (y < floorY || y > 0.24) return { wall: 1, sponge: 0 };
      // Main Oval Hall around (0.28, y, 0.0)
      const yn1 = Math.max(0, (y - floorY) / 0.58);
      const s1 = Math.sqrt(Math.max(0.01, 1 - yn1 * yn1));
      const inMain =
        yn1 <= 1 && Math.hypot((x - 0.28) / (0.48 * s1), z / (0.38 * s1)) <= 1.0;
      // Oracle Room around (-0.28, y, 0.04)
      const yn2 = Math.max(0, (y - (floorY + 0.02)) / 0.50);
      const s2 = Math.sqrt(Math.max(0.01, 1 - yn2 * yn2));
      const inOracle =
        y >= floorY + 0.02 &&
        yn2 <= 1 &&
        Math.hypot((x + 0.28) / (0.40 * s2), (z - 0.04) / (0.32 * s2)) <= 1.0;
      // Resonator Niche & connecting corridor
      const inNicheOrCorridor =
        x >= -0.80 && x <= 0.05 && Math.abs(z - 0.04) <= 0.11 && y >= floorY + 0.04 && y <= floorY + 0.33;
      return { wall: inMain || inOracle || inNicheOrCorridor ? 0 : 1, sponge: 0 };
    }
    case 'gol_gumbaz': {
      const floorY = -0.62;
      const drumY = 0.16;
      const R = 0.62;
      if (y < floorY || y > drumY + R) return { wall: 1, sponge: 0 };
      if (y <= drumY) {
        return { wall: Math.abs(x) > 0.68 || Math.abs(z) > 0.68 ? 1 : 0, sponge: 0 };
      }
      const yn = (y - drumY) / R;
      const maxR = R * Math.sqrt(Math.max(0.01, 1 - yn * yn));
      return { wall: Math.hypot(x, z) > maxR ? 1 : 0, sponge: 0 };
    }
    case 'pisa_baptistery': {
      const floorY = -0.58;
      const springY = 0.04;
      const R = 0.70;
      const domeH = 0.68;
      if (y < floorY || y > springY + domeH) return { wall: 1, sponge: 0 };
      const yn = y > springY ? (y - springY) / domeH : 0;
      const maxR = y > springY ? R * Math.sqrt(Math.max(0.01, 1 - yn * yn)) : R;
      return { wall: Math.hypot(x, z) > maxR ? 1 : 0, sponge: 0 };
    }
    case 'hagia_sophia': {
      const floorY = -0.56;
      const springY = 0.18;
      if (y < floorY || y > springY + 0.45) return { wall: 1, sponge: 0 };
      if (Math.abs(x) <= 0.45 && Math.abs(z) <= 0.45) {
        if (y <= springY) return { wall: 0, sponge: 0 };
        const yn = (y - springY) / 0.45;
        const maxR = 0.45 * Math.sqrt(Math.max(0.01, 1 - yn * yn));
        return { wall: Math.hypot(x, z) > maxR ? 1 : 0, sponge: 0 };
      }
      const cx = x >= 0 ? 0.48 : -0.48;
      if (y > floorY + 0.75) return { wall: 1, sponge: 0 };
      const yn = y > floorY + 0.50 ? (y - (floorY + 0.50)) / 0.25 : 0;
      const maxR = 0.37 * (yn > 0 ? Math.sqrt(Math.max(0.01, 1 - yn * yn)) : 1);
      return { wall: Math.hypot(x - cx, z) > maxR ? 1 : 0, sponge: 0 };
    }
    case 'chavin_huantar': {
      if (y < -0.26 || y > 0.39) return { wall: 1, sponge: 0 };
      const inSanctum = Math.abs(x) <= 0.22 && Math.abs(z) <= 0.22;
      const inEW = y <= 0.24 && Math.abs(x) <= 0.88 && Math.abs(z) <= 0.14;
      const inNS = y <= 0.24 && Math.abs(x) <= 0.15 && Math.abs(z) <= 0.74;
      return { wall: inSanctum || inEW || inNS ? 0 : 1, sponge: 0 };
    }
    case 'epidaurus': {
      const baseY = -0.46;
      const r = Math.hypot(x, z);
      if (r > 0.94) return { wall: 1, sponge };
      if (z > 0.08 && r > 0.34) return { wall: 1, sponge };
      const seatFloor = r <= 0.34 ? baseY : baseY + ((r - 0.34) / 0.60) * 0.54;
      return { wall: y < seatFloor || y > seatFloor + 0.38 ? 1 : 0, sponge };
    }
    default: {
      // Fallback for custom_glb when no voxel mask is available
      const apex = 0.85;
      const base = -0.78;
      if (y < base || y > apex) return { wall: 1, sponge: 0 };
      const hs = ((apex - y) / (apex - base)) * 0.94;
      return { wall: Math.abs(x) > hs || Math.abs(z) > hs ? 1 : 0, sponge: 0 };
    }
  }
}

function getSourceOrigin(shape: ContainerShape): THREE.Vector3 {
  switch (shape) {
    case 'torus':
      return new THREE.Vector3(0.66, 0, 0); // Inside ring tube cavity (center (0,0,0) is outside hole)
    case 'cheops':
      return new THREE.Vector3(0, 0.01, 0.02); // King's Chamber air core
    case 'khafre_malanga':
      return new THREE.Vector3(0, 0.05, 0);
    case 'newgrange':
      return new THREE.Vector3(0, -0.24, -0.10); // Entrance of passage/chamber
    case 'step_pyramid':
      return new THREE.Vector3(0, -0.18, 0); // Stepped pyramid inner resonator focal cavity
    case 'gobekli_tepe':
      return new THREE.Vector3(0, 0.05, 0);
    case 'hypogeum':
      return new THREE.Vector3(-0.30, -0.08, 0.04); // Oracle Room resonator focal cavity
    case 'giza_plateau':
      return new THREE.Vector3(0, -0.24, 0);
    case 'chavin_huantar':
      return new THREE.Vector3(0, 0.04, 0);
    case 'epidaurus':
      return new THREE.Vector3(0, -0.32, 0.05); // Center of Orchestra
    case 'hagia_sophia':
    case 'pisa_baptistery':
    case 'gol_gumbaz':
      return new THREE.Vector3(0, -0.15, 0);
    default:
      return new THREE.Vector3(0, 0, 0);
  }
}

function getEdgeSourceOrigin(shape: ContainerShape): THREE.Vector3 {
  switch (shape) {
    case 'torus':
      return new THREE.Vector3(0.84, 0, 0);
    case 'cheops':
      return new THREE.Vector3(0.46, -0.38, 0.02);
    case 'khafre_malanga':
      return new THREE.Vector3(0.36, -0.14, 0.36);
    case 'newgrange':
      return new THREE.Vector3(0.55, -0.34, 0.0);
    case 'step_pyramid':
      return new THREE.Vector3(0.52, -0.44, 0.0);
    case 'gobekli_tepe':
      return new THREE.Vector3(0.65, -0.22, 0.0);
    case 'hypogeum':
      return new THREE.Vector3(0.28, -0.08, 0.0);
    case 'giza_plateau':
      return new THREE.Vector3(-0.72, -0.24, -0.62);
    case 'chavin_huantar':
      return new THREE.Vector3(0.48, -0.05, 0.0);
    case 'epidaurus':
      return new THREE.Vector3(0.42, -0.28, -0.22);
    case 'hagia_sophia':
    case 'pisa_baptistery':
    case 'gol_gumbaz':
    case 'dome_temple':
      return new THREE.Vector3(0.58, -0.22, 0.0);
    default:
      return new THREE.Vector3(0.62, 0, 0);
  }
}

export class WaveFieldFdtd {
  public readonly supported: boolean;
  private renderer: THREE.WebGLRenderer;
  private resolution: FdtdResolution;
  private rtA: THREE.WebGLRenderTarget;
  private rtB: THREE.WebGLRenderTarget;
  private wallTex: THREE.DataTexture;
  private ping = 0;

  private orthoScene: THREE.Scene;
  private orthoCam: THREE.OrthographicCamera;
  private quadMesh: THREE.Mesh;
  private simMat: THREE.ShaderMaterial;
  private currentShape: ContainerShape = 'sphere';
  private customWalls32: Uint8Array | null = null;
  private customWalls48: Uint8Array | null = null;
  private wallMaskCache = new Map<string, Uint8Array>();
  private activeSourceCenter = new THREE.Vector3(0, 0, 0);
  private activeSourceEdge = new THREE.Vector3(0.62, 0, 0);
  private activeSourceStereo = new THREE.Vector3(-0.62, 0, 0);

  constructor(renderer: THREE.WebGLRenderer, initialResolution: FdtdResolution = 32) {
    this.renderer = renderer;
    this.resolution = initialResolution;

    const isWebGL2 = renderer.capabilities.isWebGL2;
    const hasVertexTex = (renderer.capabilities.maxVertexTextures ?? 0) > 0;
    const probedType = probeFloatRenderTargetType(renderer, false);

    const layout = ATLAS_LAYOUTS[this.resolution];
    const rtOpts: THREE.RenderTargetOptions = {
      type: probedType ?? THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
    };

    this.rtA = new THREE.WebGLRenderTarget(layout.width, layout.height, rtOpts);
    this.rtB = new THREE.WebGLRenderTarget(layout.width, layout.height, rtOpts);
    this.supported =
      isWebGL2 &&
      hasVertexTex &&
      probedType !== null &&
      verifyRenderTargetComplete(renderer, this.rtA) &&
      verifyRenderTargetComplete(renderer, this.rtB);

    this.wallTex = new THREE.DataTexture(
      new Uint8Array(layout.width * layout.height * 4),
      layout.width,
      layout.height,
      THREE.RGBAFormat
    );
    this.wallTex.minFilter = THREE.NearestFilter;
    this.wallTex.magFilter = THREE.NearestFilter;
    this.wallTex.wrapS = THREE.ClampToEdgeWrapping;
    this.wallTex.wrapT = THREE.ClampToEdgeWrapping;

    this.simMat = new THREE.ShaderMaterial({
      uniforms: {
        uPrevState: { value: this.rtA.texture },
        uWallMask: { value: this.wallTex },
        uGridN: { value: layout.gridN },
        uTilesX: { value: layout.tilesX },
        uTilesY: { value: layout.tilesY },
        uTime: { value: 0 },
        uFreqs: { value: new THREE.Vector4(233.08, 0, 0, 0) },
        uWeights: { value: new THREE.Vector4(1, 0, 0, 0) },
        uBeatPulse: { value: 0 },
        uAudioActive: { value: 0 },
        uSourcePos: { value: new THREE.Vector3(0, 0, 0) },
        uSourceEdge: { value: new THREE.Vector3(0.62, 0, 0) },
        uSourceStereo: { value: new THREE.Vector3(-0.62, 0, 0) },
        uSpeakerMode: { value: 0 },
        uTorusRingSrc: { value: 0.0 },
        uSubstepDampExp: { value: 1.0 },
      },
      vertexShader: FDTD_VERT,
      fragmentShader: FDTD_FRAG,
      depthTest: false,
      depthWrite: false,
    });

    this.orthoScene = new THREE.Scene();
    this.orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.simMat);
    this.orthoScene.add(this.quadMesh);

    this.rebuildWallMask('sphere');
  }

  public reset(): void {
    if (!this.supported) return;
    const prevTarget = this.renderer.getRenderTarget();
    const prevCol = this.renderer.getClearColor(new THREE.Color());
    const prevAlpha = this.renderer.getClearAlpha();
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setRenderTarget(this.rtA);
    this.renderer.clear();
    this.renderer.setRenderTarget(this.rtB);
    this.renderer.clear();
    this.renderer.setClearColor(prevCol, prevAlpha);
    this.renderer.setRenderTarget(prevTarget);
    this.ping = 0;
  }

  public setResolution(res: FdtdResolution): void {
    if (this.resolution === res) return;
    this.resolution = res;
    const layout = ATLAS_LAYOUTS[res];

    this.rtA.setSize(layout.width, layout.height);
    this.rtB.setSize(layout.width, layout.height);
    this.reset();

    this.wallTex.dispose();
    this.wallTex = new THREE.DataTexture(
      new Uint8Array(layout.width * layout.height * 4),
      layout.width,
      layout.height,
      THREE.RGBAFormat
    );
    this.wallTex.minFilter = THREE.NearestFilter;
    this.wallTex.magFilter = THREE.NearestFilter;
    this.wallTex.wrapS = THREE.ClampToEdgeWrapping;
    this.wallTex.wrapT = THREE.ClampToEdgeWrapping;

    this.simMat.uniforms.uWallMask.value = this.wallTex;
    this.simMat.uniforms.uGridN.value = layout.gridN;
    this.simMat.uniforms.uTilesX.value = layout.tilesX;
    this.simMat.uniforms.uTilesY.value = layout.tilesY;

    this.rebuildWallMask(this.currentShape, this.customWalls32, this.customWalls48);
  }

  public getLayout(): AtlasLayout {
    return ATLAS_LAYOUTS[this.resolution];
  }

  public setCustomVoxelMask(walls32: Uint8Array | null, walls48?: Uint8Array | null): void {
    this.customWalls32 = walls32;
    this.customWalls48 = walls48 ?? null;
    if (this.currentShape === 'custom_glb') {
      this.rebuildWallMask('custom_glb', walls32, this.customWalls48);
    }
  }

  public getSpeakerWorldPos(mode: 'center' | 'edge' | 'stereo'): THREE.Vector3 {
    if (mode === 'edge') return this.activeSourceEdge;
    return this.activeSourceCenter;
  }

  public rebuildWallMask(
    shape: ContainerShape,
    customWallsOverride?: Uint8Array | null,
    customWalls48Override?: Uint8Array | null
  ): void {
    this.currentShape = shape;
    if (customWallsOverride !== undefined) {
      this.customWalls32 = customWallsOverride;
    }
    if (customWalls48Override !== undefined) {
      this.customWalls48 = customWalls48Override;
    }
    if (!this.supported) return;

    const layout = ATLAS_LAYOUTS[this.resolution];
    const { gridN, tilesX, width, height } = layout;
    const cacheKey = shape !== 'custom_glb' ? `${this.resolution}:${shape}` : null;
    const cached = cacheKey ? this.wallMaskCache.get(cacheKey) : undefined;
    let buf: Uint8Array;
    if (cached) {
      buf = cached;
    } else {
      buf = new Uint8Array(width * height * 4);
      const walls32 = shape === 'custom_glb' ? this.customWalls32 : null;
      const walls48 = shape === 'custom_glb' && gridN === 48 ? this.customWalls48 : null;

      for (let iz = 0; iz < gridN; iz++) {
        const tileX = iz % tilesX;
        const tileY = Math.floor(iz / tilesX);
        const wz = (iz / (gridN - 1)) * 2.4 - 1.2;

        for (let iy = 0; iy < gridN; iy++) {
          const wy = (iy / (gridN - 1)) * 2.4 - 1.2;
          const py = tileY * gridN + iy;

          for (let ix = 0; ix < gridN; ix++) {
            const wx = (ix / (gridN - 1)) * 2.4 - 1.2;
            const px = tileX * gridN + ix;
            const idx = (py * width + px) * 4;

            let wall = 0;
            let sponge = 0;
            if (walls48 && walls48.length === 48 * 48 * 48) {
              wall = walls48[(iz * 48 + iy) * 48 + ix];
            } else if (walls32 && walls32.length === 32 * 32 * 32) {
              const sx = Math.max(0, Math.min(31, Math.round((ix / (gridN - 1)) * 31)));
              const sy = Math.max(0, Math.min(31, Math.round((iy / (gridN - 1)) * 31)));
              const sz = Math.max(0, Math.min(31, Math.round((iz / (gridN - 1)) * 31)));
              wall = walls32[(sz * 32 + sy) * 32 + sx];
            } else {
              const res = sampleMonumentVoxel(shape, wx, wy, wz);
              wall = res.wall;
              sponge = res.sponge;
            }
            buf[idx] = wall > 0.5 ? 255 : 0;
            buf[idx + 1] = Math.round(sponge * 255);
            buf[idx + 2] = 0;
            buf[idx + 3] = 255;
          }
        }
      }
      if (cacheKey) {
        if (this.wallMaskCache.size >= 10) {
          const oldest = this.wallMaskCache.keys().next().value;
          if (oldest) this.wallMaskCache.delete(oldest);
        }
        this.wallMaskCache.set(cacheKey, buf);
      }
    }

    this.wallTex.image = { data: buf, width, height } as unknown as ImageData;
    this.wallTex.needsUpdate = true;

    const cPos = getSourceOrigin(shape).clone();
    const ePos = getEdgeSourceOrigin(shape).clone();
    // Mirror speaker pair cleanly around acoustic center (for torus, place stereo pair at opposite ends of ring)
    const sPos = shape === 'torus' ? new THREE.Vector3(-0.66, 0, 0) : cPos.clone().multiplyScalar(2).sub(ePos);

    if (shape === 'custom_glb') {
      // Snap each transducer to the nearest interior open-air voxel (wall == 0) so drivers never stall inside walls
      const snapToAir = (target: THREE.Vector3) => {
        let bestDist = Infinity;
        let bestX = target.x, bestY = target.y, bestZ = target.z;
        for (let iz = 1; iz < gridN - 1; iz++) {
          const tileX = iz % tilesX;
          const tileY = Math.floor(iz / tilesX);
          const wz = (iz / (gridN - 1)) * 2.4 - 1.2;
          for (let iy = 1; iy < gridN - 1; iy++) {
            const py = tileY * gridN + iy;
            const wy = (iy / (gridN - 1)) * 2.4 - 1.2;
            for (let ix = 1; ix < gridN - 1; ix++) {
              const px = tileX * gridN + ix;
              if (buf[(py * width + px) * 4] === 0) {
                const wx = (ix / (gridN - 1)) * 2.4 - 1.2;
                const d = (wx - target.x) ** 2 + (wy - target.y) ** 2 + (wz - target.z) ** 2;
                if (d < bestDist) {
                  bestDist = d;
                  bestX = wx; bestY = wy; bestZ = wz;
                }
              }
            }
          }
        }
        target.set(bestX, bestY, bestZ);
      };
      snapToAir(cPos);
      snapToAir(ePos);
      snapToAir(sPos);
    }

    this.activeSourceCenter.copy(cPos);
    this.activeSourceEdge.copy(ePos);
    this.activeSourceStereo.copy(sPos);
    this.simMat.uniforms.uSourcePos.value.copy(cPos);
    this.simMat.uniforms.uSourceEdge.value.copy(ePos);
    this.simMat.uniforms.uSourceStereo.value.copy(sPos);

    // Clear previous standing energy on monument switch so new cavity echoes build cleanly
    const prevTarget = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.rtA);
    this.renderer.clearColor();
    this.renderer.setRenderTarget(this.rtB);
    this.renderer.clearColor();
    this.renderer.setRenderTarget(prevTarget);
  }

  public step(
    time: number,
    freqs: THREE.Vector4,
    weights: THREE.Vector4,
    beatPulse: number,
    audioActive: number,
    substeps = 2,
    speakerMode: 'center' | 'edge' | 'stereo' = 'center'
  ): THREE.Texture | null {
    if (!this.supported) return null;

    const prevTarget = this.renderer.getRenderTarget();
    const prevScissor = this.renderer.getScissorTest();
    this.renderer.setScissorTest(false);

    this.simMat.uniforms.uFreqs.value.copy(freqs);
    this.simMat.uniforms.uWeights.value.copy(weights);
    this.simMat.uniforms.uBeatPulse.value = beatPulse;
    this.simMat.uniforms.uAudioActive.value = audioActive;
    this.simMat.uniforms.uSpeakerMode.value =
      speakerMode === 'edge' ? 1 : speakerMode === 'stereo' ? 2 : 0;
    this.simMat.uniforms.uTorusRingSrc.value =
      this.currentShape === 'torus' && speakerMode === 'center' ? 1.0 : 0.0;
    this.simMat.uniforms.uSubstepDampExp.value = 1.0 / Math.max(1, substeps);

    for (let s = 0; s < substeps; s++) {
      this.simMat.uniforms.uTime.value = time + s * 0.008;
      const src = this.ping === 0 ? this.rtA : this.rtB;
      const dst = this.ping === 0 ? this.rtB : this.rtA;
      this.simMat.uniforms.uPrevState.value = src.texture;
      this.renderer.setRenderTarget(dst);
      this.renderer.render(this.orthoScene, this.orthoCam);
      this.ping = 1 - this.ping;
    }

    this.renderer.setRenderTarget(prevTarget);
    this.renderer.setScissorTest(prevScissor);

    return this.ping === 0 ? this.rtA.texture : this.rtB.texture;
  }

  public dispose(): void {
    this.rtA.dispose();
    this.rtB.dispose();
    this.wallTex.dispose();
    this.quadMesh.geometry.dispose();
    this.simMat.dispose();
  }
}
