import React, { useEffect, useRef } from 'react';
import {
  generateSandPath,
  getRimLedCss,
  hexToRgb,
  SandPoint,
  SandTableConfig,
} from '../engine/sandTableMath';
import { MusicFeatures } from '../types/cymatics';

interface SandTableCanvasProps {
  config: SandTableConfig;
  isDrawing: boolean;
  smoothSignal: number;
  finishSignal: number;
  musicFeatures?: MusicFeatures;
  onProgressChange?: (pct: number) => void;
  canvasRefOut?: React.MutableRefObject<HTMLCanvasElement | null>;
}

const TEX_SIZE = 960;
const TEX_HALF = TEX_SIZE * 0.5;
const DISK_TEX_R = TEX_SIZE * 0.472;
const PATH_TEX_R = TEX_SIZE * 0.452;

function parseCssColorToRgb(css: string): [number, number, number, number] {
  if (css.startsWith('rgba') || css.startsWith('rgb')) {
    const m = css.match(/[\d.]+/g);
    if (m && m.length >= 3) {
      return [Number(m[0]), Number(m[1]), Number(m[2]), m[3] !== undefined ? Number(m[3]) : 1];
    }
  }
  if (css.startsWith('hsla') || css.startsWith('hsl')) {
    const m = css.match(/[\d.-]+/g);
    if (m && m.length >= 3) {
      const h = (((Number(m[0]) % 360) + 360) % 360) / 360;
      const s = Number(m[1]) / 100;
      const l = Number(m[2]) / 100;
      const a = m[3] !== undefined ? Number(m[3]) : 1;
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      const hue2rgb = (t: number) => {
        let tt = t;
        if (tt < 0) tt += 1;
        if (tt > 1) tt -= 1;
        if (tt < 1 / 6) return p + (q - p) * 6 * tt;
        if (tt < 1 / 2) return q;
        if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
        return p;
      };
      return [
        Math.round(hue2rgb(h + 1 / 3) * 255),
        Math.round(hue2rgb(h) * 255),
        Math.round(hue2rgb(h - 1 / 3) * 255),
        a,
      ];
    }
  }
  const [r, g, b] = hexToRgb(css);
  return [r, g, b, 1];
}

/**
 * Renders the circular kinetic Sand Table onto a full-bleed #000000 canvas using
 * a continuous 640x640 heightfield buffer + directional slope normal shading.
 * Zero polyline cap artifacts ("blocchi"): overlapping curves smoothly carve and
 * displace sand ridges realistically while rim LEDs catch the carved 3D groove slopes.
 */
export const SandTableCanvas: React.FC<SandTableCanvasProps> = ({
  config,
  isDrawing,
  smoothSignal,
  finishSignal,
  musicFeatures,
  onProgressChange,
  canvasRefOut,
}) => {
  const displayRef = useRef<HTMLCanvasElement | null>(null);
  const litCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgDataRef = useRef<ImageData | null>(null);

  // Heightfield arrays (normalized 0..1; flat sand = 0.52)
  const heightBufRef = useRef<Float32Array | null>(null);
  const flatHeightBufRef = useRef<Float32Array | null>(null);
  const flatImgDataRef = useRef<Uint8ClampedArray | null>(null);
  const baseNoiseRef = useRef<Float32Array | null>(null);

  const pathRef = useRef<SandPoint[]>([]);
  const cursorFloatRef = useRef<number>(0);
  const drawnIdxRef = useRef<number>(0);
  const isDrawingRef = useRef<boolean>(isDrawing);
  const configRef = useRef<SandTableConfig>(config);
  const musicFeaturesRef = useRef<MusicFeatures | undefined>(musicFeatures);
  const lastReportedPctRef = useRef<number>(-1);
  const onProgressRef = useRef(onProgressChange);
  onProgressRef.current = onProgressChange;

  isDrawingRef.current = isDrawing;
  configRef.current = config;
  musicFeaturesRef.current = musicFeatures;

  const ensureHeightfield = () => {
    const total = TEX_SIZE * TEX_SIZE;
    if (!baseNoiseRef.current) {
      const noise = new Float32Array(total);
      let seed = 4242;
      for (let i = 0; i < total; i++) {
        seed = (seed * 16807) % 2147483647;
        noise[i] = ((seed - 1) / 2147483646 - 0.5) * 0.036;
      }
      baseNoiseRef.current = noise;
    }
    if (!heightBufRef.current) {
      heightBufRef.current = new Float32Array(total);
      resetHeightfield();
    }
    if (!litCanvasRef.current) {
      const c = document.createElement('canvas');
      c.width = TEX_SIZE;
      c.height = TEX_SIZE;
      litCanvasRef.current = c;
      const ctx = c.getContext('2d');
      if (ctx) {
        imgDataRef.current = ctx.createImageData(TEX_SIZE, TEX_SIZE);
      }
    }
  };

  const resetHeightfield = () => {
    const h = heightBufRef.current;
    const noise = baseNoiseRef.current;
    if (!h || !noise) return;
    if (flatHeightBufRef.current) {
      h.set(flatHeightBufRef.current);
      return;
    }
    const flat = new Float32Array(h.length);
    for (let i = 0; i < h.length; i++) {
      const v = 0.52 + noise[i];
      flat[i] = v;
      h[i] = v;
    }
    flatHeightBufRef.current = flat;
  };

  const restoreFlatSandInstant = () => {
    ensureHeightfield();
    resetHeightfield();
    const img = imgDataRef.current;
    const litCanvas = litCanvasRef.current;
    if (!img || !litCanvas) return;
    const ctx = litCanvas.getContext('2d');
    if (!ctx) return;
    if (flatImgDataRef.current) {
      img.data.set(flatImgDataRef.current);
      ctx.putImageData(img, 0, 0);
      return;
    }
    shadeRegion(0, 0, TEX_SIZE - 1, TEX_SIZE - 1);
    flatImgDataRef.current = new Uint8ClampedArray(img.data);
  };

  // Shades a rectangular region of the heightfield into imgData & updates litCanvas
  const shadeRegion = (minX: number, minY: number, maxX: number, maxY: number) => {
    const h = heightBufRef.current;
    const img = imgDataRef.current;
    const litCanvas = litCanvasRef.current;
    if (!h || !img || !litCanvas) return;
    const ctx = litCanvas.getContext('2d');
    if (!ctx) return;

    const x0 = Math.max(2, Math.floor(minX));
    const y0 = Math.max(2, Math.floor(minY));
    const x1 = Math.min(TEX_SIZE - 3, Math.ceil(maxX));
    const y1 = Math.min(TEX_SIZE - 3, Math.ceil(maxY));
    const data = img.data;
    const r2Max = DISK_TEX_R * DISK_TEX_R;
    const row2 = TEX_SIZE * 2;

    for (let y = y0; y <= y1; y++) {
      const dy = y - TEX_HALF;
      const rowOff = y * TEX_SIZE;
      for (let x = x0; x <= x1; x++) {
        const dx = x - TEX_HALF;
        const dist2 = dx * dx + dy * dy;
        const pIdx = (rowOff + x) * 4;

        if (dist2 > r2Max) {
          data[pIdx] = 0;
          data[pIdx + 1] = 0;
          data[pIdx + 2] = 0;
          data[pIdx + 3] = 0;
          continue;
        }

        // Smooth edge AA + slight inner-bowl AO shadow near metal bezel
        const dist = Math.sqrt(dist2);
        const rimFrac = dist / DISK_TEX_R;
        const edgeAlpha = dist > DISK_TEX_R - 1.8 ? Math.max(0, (DISK_TEX_R - dist) / 1.8) : 1;
        const rimAo = rimFrac > 0.9 ? 1 - ((rimFrac - 0.9) / 0.1) * 0.34 : 1;

        // Multi-tap height derivatives: sharp central weights keep dense high-turn ridges crisp
        const idx = rowOff + x;
        const gx = (h[idx + 1] - h[idx - 1]) * 0.82 + (h[idx + 2] - h[idx - 2]) * 0.18;
        const gy = (h[idx + TEX_SIZE] - h[idx - TEX_SIZE]) * 0.82 + (h[idx + row2] - h[idx - row2]) * 0.18;
        const heightVal = h[idx];

        // Primary upper-left directional relief + recessed trough ambient occlusion + fine silica grain
        const slopeDot = gx * -3.65 + gy * -4.15;
        const heightShade = 0.64 + (heightVal - 0.52) * 1.18;
        const lum = Math.max(0.24, Math.min(1.48, (heightShade + slopeDot) * rimAo));

        // Natural mineral silica sand base RGB (196, 165, 118)
        data[pIdx] = Math.min(255, Math.round(196 * lum));
        data[pIdx + 1] = Math.min(255, Math.round(165 * lum));
        data[pIdx + 2] = Math.min(255, Math.round(118 * lum));
        data[pIdx + 3] = Math.round(255 * edgeAlpha);
      }
    }

    ctx.putImageData(img, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  };

  // Precomputed 1D radial profile LUT indexed by normalized (d2 / rOuterSq) * 255
  // Preserves exact sub-pixel (cx, cy) continuity with ZERO Math.sqrt / Math.cos inside the carve loop.
  const lutCacheRef = useRef<{
    key: string;
    rTrough: number;
    rOuter: number;
    rOuterSq: number;
    rTroughSq: number;
    isTroughLut: Uint8Array;
    valLut: Float32Array;
  } | null>(null);

  const getProfileLut = (cfg: SandTableConfig) => {
    let rTrough = 2.65;
    let rOuter = 5.3;
    if (cfg.patternMode === 'two_tone') {
      if (cfg.turns >= 76) {
        rTrough = 2.05;
        rOuter = 4.15;
      } else if (cfg.turns >= 36) {
        rTrough = 2.35;
        rOuter = 4.75;
      } else {
        rTrough = 2.95;
        rOuter = 5.9;
      }
    } else if (cfg.patternMode === 'sound_ripple') {
      if (cfg.rings >= 28) {
        rTrough = 2.05;
        rOuter = 4.15;
      } else if (cfg.rings >= 16) {
        rTrough = 2.35;
        rOuter = 4.75;
      } else {
        rTrough = 2.95;
        rOuter = 5.95;
      }
    } else {
      if (cfg.drift >= 0.08) {
        rTrough = 2.1;
        rOuter = 4.25;
      } else {
        rTrough = 2.55;
        rOuter = 5.1;
      }
    }

    const key = `v2|${rTrough}|${rOuter}`;
    if (lutCacheRef.current?.key === key) return lutCacheRef.current;

    const SIZE = 256;
    const isTroughLut = new Uint8Array(SIZE);
    const valLut = new Float32Array(SIZE);
    const rOuterSq = rOuter * rOuter;
    const rTroughSq = rTrough * rTrough;

    for (let i = 0; i < SIZE; i++) {
      const fracSq = i / (SIZE - 1);
      const d = Math.sqrt(fracSq) * rOuter;
      if (d < rTrough) {
        const u = d / rTrough;
        isTroughLut[i] = 1;
        // Steep crisp U-channel floor that keeps dark trough interiors legible
        valLut[i] = 0.16 + 0.36 * Math.pow(0.5 - 0.5 * Math.cos(Math.PI * u), 1.15);
      } else {
        const u = (d - rTrough) / (rOuter - rTrough);
        const bell = 0.5 - 0.5 * Math.cos(2 * Math.PI * u);
        isTroughLut[i] = 0;
        // Bright lateral berm crest of pushed silica sand
        valLut[i] = 0.52 + 0.25 * bell;
      }
    }

    lutCacheRef.current = { key, rTrough, rOuter, rOuterSq, rTroughSq, isTroughLut, valLut };
    return lutCacheRef.current;
  };

  // Carves swept segment capsules from [fromIdx .. toIdx] so later passes slice cleanly over earlier
  // grooves (woven ribbon crossings, zero trailing self-erase, preserved silica micro-grain).
  const carveHeightfield = (fromIdx: number, toIdx: number, fullShade = false) => {
    const h = heightBufRef.current;
    const noise = baseNoiseRef.current;
    const pts = pathRef.current;
    if (!h || !noise || pts.length < 2 || toIdx <= fromIdx) return;

    const lut = getProfileLut(configRef.current);
    const { rOuter, rOuterSq, isTroughLut, valLut } = lut;
    const invOuterSqScale = 255 / rOuterSq;
    const margin = Math.ceil(rOuter + 4);

    let dirtyMinX = TEX_SIZE;
    let dirtyMinY = TEX_SIZE;
    let dirtyMaxX = 0;
    let dirtyMaxY = 0;

    const carveSegment = (ax: number, ay: number, bx: number, by: number) => {
      const segDx = bx - ax;
      const segDy = by - ay;
      const segLen = Math.hypot(segDx, segDy);
      if (segLen < 1e-4) return;
      const ux = segDx / segLen;
      const uy = segDy / segLen;

      const sx0 = Math.max(2, Math.floor(Math.min(ax, bx) - rOuter));
      const sy0 = Math.max(2, Math.floor(Math.min(ay, by) - rOuter));
      const sx1 = Math.min(TEX_SIZE - 3, Math.ceil(Math.max(ax, bx) + rOuter));
      const sy1 = Math.min(TEX_SIZE - 3, Math.ceil(Math.max(ay, by) + rOuter));

      if (sx0 < dirtyMinX) dirtyMinX = sx0;
      if (sy0 < dirtyMinY) dirtyMinY = sy0;
      if (sx1 > dirtyMaxX) dirtyMaxX = sx1;
      if (sy1 > dirtyMaxY) dirtyMaxY = sy1;

      for (let y = sy0; y <= sy1; y++) {
        const vy = y - ay;
        const rowOff = y * TEX_SIZE;
        for (let x = sx0; x <= sx1; x++) {
          const vx = x - ax;
          const proj = vx * ux + vy * uy;
          const tProj = proj < 0 ? 0 : proj > segLen ? segLen : proj;
          const px = ax + ux * tProj;
          const py = ay + uy * tProj;
          const dx = x - px;
          const dy = y - py;
          const d2 = dx * dx + dy * dy;
          if (d2 >= rOuterSq) continue;

          const lutIdx = (d2 * invOuterSqScale) | 0;
          const idx = rowOff + x;
          const targetVal = valLut[lutIdx] + noise[idx] * 0.55;

          if (proj < 0) {
            // Trailing cap: round corners smoothly only inside inner trough without creating rear ridge
            if (isTroughLut[lutIdx] && targetVal < h[idx]) {
              h[idx] = targetVal;
            }
          } else if (proj <= segLen) {
            // Strictly orthogonal to ball travel: new pass carves & pushes lateral berms over older tracks
            if (isTroughLut[lutIdx]) {
              h[idx] = targetVal;
            } else {
              h[idx] = h[idx] * 0.22 + Math.max(h[idx] * 0.85, targetVal) * 0.78;
            }
          } else {
            // Front bow cap ahead of ball tip
            if (isTroughLut[lutIdx]) {
              if (targetVal < h[idx]) h[idx] = targetVal;
            } else if (targetVal > h[idx]) {
              h[idx] = h[idx] * 0.45 + targetVal * 0.55;
            }
          }
        }
      }
    };

    const start = Math.max(1, fromIdx);
    const end = Math.min(pts.length - 1, toIdx);
    for (let i = start; i <= end; i++) {
      const ax = TEX_HALF + pts[i - 1].x * PATH_TEX_R;
      const ay = TEX_HALF + pts[i - 1].y * PATH_TEX_R;
      const bx = TEX_HALF + pts[i].x * PATH_TEX_R;
      const by = TEX_HALF + pts[i].y * PATH_TEX_R;
      carveSegment(ax, ay, bx, by);
    }

    if (fullShade) {
      shadeRegion(0, 0, TEX_SIZE - 1, TEX_SIZE - 1);
    } else if (dirtyMaxX >= dirtyMinX && dirtyMaxY >= dirtyMinY) {
      shadeRegion(
        dirtyMinX - margin,
        dirtyMinY - margin,
        dirtyMaxX + margin,
        dirtyMaxY + margin
      );
    }
  };

  // Rebuild path geometry when pattern parameters change
  const patternKey = `${config.patternMode}|${config.ratioId}|${config.turns}|${config.toneHz}|${config.rings}|${config.waveDepth}|${config.petals}|${config.drift}`;
  useEffect(() => {
    restoreFlatSandInstant();
    pathRef.current = generateSandPath(configRef.current);
    cursorFloatRef.current = 0;
    drawnIdxRef.current = 0;
    lastReportedPctRef.current = 0;
    onProgressRef.current?.(0);
  }, [patternKey]);

  // Smooth sand wipe trigger
  useEffect(() => {
    if (smoothSignal === 0) return;
    restoreFlatSandInstant();
    cursorFloatRef.current = 0;
    drawnIdxRef.current = 0;
    lastReportedPctRef.current = 0;
    onProgressRef.current?.(0);
  }, [smoothSignal]);

  // Finish instantly trigger (starts cleanly from smooth if untouched, zero freeze via precomputed kernel)
  useEffect(() => {
    if (finishSignal === 0) return;
    ensureHeightfield();
    const pts = pathRef.current;
    if (pts.length > 1 && drawnIdxRef.current < pts.length - 1) {
      carveHeightfield(Math.max(1, drawnIdxRef.current), pts.length - 1, true);
      drawnIdxRef.current = pts.length - 1;
      cursorFloatRef.current = pts.length - 1;
      lastReportedPctRef.current = 100;
      onProgressRef.current?.(100);
    }
  }, [finishSignal]);

  // Render loop
  useEffect(() => {
    const resizeDirtyRef = { dirty: true };
    const handleResize = () => {
      resizeDirtyRef.dirty = true;
    };
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && displayRef.current) {
      ro = new ResizeObserver(handleResize);
      ro.observe(displayRef.current);
    }
    window.addEventListener('resize', handleResize);

    restoreFlatSandInstant();
    let rafId = 0;
    let lastTime = performance.now();

    const frame = () => {
      rafId = requestAnimationFrame(frame);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;

      const pts = pathRef.current;
      const cfg = configRef.current;
      const mf = musicFeaturesRef.current;
      const audioLive = Boolean(cfg.audioSync && mf?.active);

      if (isDrawingRef.current && pts.length > 1 && drawnIdxRef.current < pts.length - 1) {
        const speedMult = Math.pow(2, Math.round(cfg.speedExp)); // 0.25x..16x
        const audioSpeedScale = audioLive
          ? 0.65 + (mf!.overallEnergy * 1.55) + (mf!.beatPulse * 0.85)
          : 1.0;
        const ptsPerSec = 220 * speedMult * audioSpeedScale;
        cursorFloatRef.current = Math.min(
          pts.length - 1,
          cursorFloatRef.current + ptsPerSec * dt
        );
        const targetIdx = Math.floor(cursorFloatRef.current);
        if (targetIdx > drawnIdxRef.current) {
          carveHeightfield(Math.max(1, drawnIdxRef.current), targetIdx);
          drawnIdxRef.current = targetIdx;
          const pct = Math.min(100, Math.round((targetIdx / (pts.length - 1)) * 100));
          if (pct !== lastReportedPctRef.current) {
            lastReportedPctRef.current = pct;
            onProgressRef.current?.(pct);
          }
        }
      }

      const canvas = displayRef.current;
      const litCanvas = litCanvasRef.current;
      if (!canvas || !litCanvas) return;

      if (canvasRefOut) {
        canvasRefOut.current = canvas;
      }

      const vw = canvas.clientWidth || window.innerWidth;
      const vh = canvas.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (resizeDirtyRef.dirty || canvas.width !== Math.floor(vw * dpr) || canvas.height !== Math.floor(vh * dpr)) {
        canvas.width = Math.floor(vw * dpr);
        canvas.height = Math.floor(vh * dpr);
        resizeDirtyRef.dirty = false;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, vw, vh);

      const rightPanelReserved = vw >= 980 ? 310 : 0;
      const centerX = (vw - rightPanelReserved * 0.85) * 0.5;
      const centerY = vh * 0.485;
      const dishDiameter = Math.min(
        (vw - rightPanelReserved - 64) * 0.92,
        (vh - 180) * 0.96,
        600
      );
      const half = Math.max(120, dishDiameter * 0.5);
      const diskVisualR = half * (DISK_TEX_R / TEX_HALF);
      const pathVisualR = half * (PATH_TEX_R / TEX_HALF);

      // Subtle outer glow on pure black (amplified when Audio Sync reacts to music)
      const audioGlowBoost = audioLive ? 0.04 + mf!.overallEnergy * 0.10 + mf!.beatPulse * 0.08 : 0.06;
      const outerHalo = ctx.createRadialGradient(
        centerX,
        centerY,
        diskVisualR * 0.94,
        centerX,
        centerY,
        diskVisualR * 1.12
      );
      outerHalo.addColorStop(0, `rgba(255,255,255,${audioGlowBoost.toFixed(3)})`);
      outerHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(centerX, centerY, diskVisualR * 1.12, 0, Math.PI * 2);
      ctx.fill();

      // Blit seamless heightfield-shaded sand dish
      ctx.drawImage(litCanvas, centerX - half, centerY - half, half * 2, half * 2);

      // Current ball coordinates
      const headIdx = Math.min(pts.length - 1, Math.max(0, Math.floor(cursorFloatRef.current)));
      const headPt = pts[headIdx] ?? { x: 0, y: 0, rho: 0, theta: 0 };
      const ballAngle = Math.atan2(headPt.y, headPt.x);
      const ballX = centerX + headPt.x * pathVisualR;
      const ballY = centerY + headPt.y * pathVisualR;

      // Crisp LED Rim lighting pass: tint silica grains vividly via 'color' / 'multiply' blend
      // so dark groove shadows stay deep instead of getting washed out ("sbiadito") by flat screen fog
      const audioRimFactor = audioLive ? 0.68 + mf!.overallEnergy * 0.80 + mf!.beatPulse * 0.45 : 1.0;
      if (cfg.rimMode !== 'plain' || audioLive) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, diskVisualR, 0, Math.PI * 2);
        ctx.clip();

        const b = Math.min(1.35, cfg.rimBrightness * audioRimFactor);
        const emitters = 24;
        // 1) Rich hue tint across lit sand surface (preserves trough luminance & groove edges)
        ctx.globalCompositeOperation = 'color';
        for (let s = 0; s < emitters; s++) {
          const ang = (s / emitters) * Math.PI * 2;
          const gx = centerX + Math.cos(ang) * diskVisualR;
          const gy = centerY + Math.sin(ang) * diskVisualR;
          const css =
            cfg.rimMode === 'plain'
              ? `rgba(226, 199, 153, ${(0.35 * b).toFixed(3)})`
              : getRimLedCss(cfg, ang, ballAngle, Math.min(0.95, 0.42 * b));
          const [r, g, bl, a] = parseCssColorToRgb(css);
          const ledGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, diskVisualR * 0.92);
          ledGrad.addColorStop(0, `rgba(${r},${g},${bl},${Math.min(0.95, a * 1.1).toFixed(3)})`);
          ledGrad.addColorStop(0.55, `rgba(${r},${g},${bl},${(a * 0.45).toFixed(3)})`);
          ledGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = ledGrad;
          ctx.beginPath();
          ctx.arc(centerX, centerY, diskVisualR, 0, Math.PI * 2);
          ctx.fill();
        }
        // 2) Crisp perimeter LED rim scatter (edge glow only, never washing out inner dish)
        ctx.globalCompositeOperation = 'lighter';
        for (let s = 0; s < emitters; s++) {
          const ang = (s / emitters) * Math.PI * 2;
          const gx = centerX + Math.cos(ang) * diskVisualR;
          const gy = centerY + Math.sin(ang) * diskVisualR;
          const css =
            cfg.rimMode === 'plain'
              ? `rgba(226, 199, 153, ${(0.12 * b).toFixed(3)})`
              : getRimLedCss(cfg, ang, ballAngle, 0.14 * b);
          const [r, g, bl, a] = parseCssColorToRgb(css);
          const rimGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, diskVisualR * 0.42);
          rimGrad.addColorStop(0, `rgba(${r},${g},${bl},${a.toFixed(3)})`);
          rimGrad.addColorStop(0.45, `rgba(${r},${g},${bl},${(a * 0.28).toFixed(3)})`);
          rimGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rimGrad;
          ctx.beginPath();
          ctx.arc(centerX, centerY, diskVisualR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Outer dark metallic rim bezel
      ctx.beginPath();
      ctx.arc(centerX, centerY, diskVisualR + 1.5, 0, Math.PI * 2);
      ctx.strokeStyle =
        cfg.rimMode === 'plain'
          ? 'rgba(255,255,255,0.16)'
          : getRimLedCss(cfg, ballAngle, ballAngle, 0.55 * cfg.rimBrightness);
      ctx.lineWidth = 3;
      ctx.stroke();

      // Glossy shaded metallic steel ball
      const ballR = Math.max(5.5, diskVisualR * 0.022);
      ctx.save();
      ctx.fillStyle = 'rgba(20, 14, 8, 0.45)';
      ctx.beginPath();
      ctx.arc(ballX + ballR * 0.25, ballY + ballR * 0.32, ballR * 1.05, 0, Math.PI * 2);
      ctx.fill();

      const ballGrad = ctx.createRadialGradient(
        ballX - ballR * 0.32,
        ballY - ballR * 0.34,
        ballR * 0.12,
        ballX,
        ballY,
        ballR
      );
      ballGrad.addColorStop(0, '#ffffff');
      ballGrad.addColorStop(0.35, '#cbd5e1');
      ballGrad.addColorStop(0.75, '#64748b');
      ballGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(ballX, ballY, ballR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [canvasRefOut]);

  return (
    <canvas
      ref={displayRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 6,
        display: 'block',
        background: '#000000',
      }}
    />
  );
};
