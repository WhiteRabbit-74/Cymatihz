import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CymaticsAudioEngine } from '../audio/audioEngine';
import { getChakraBreathState } from '../audio/chakras';
import { getChordFrequencies, getFreqGridSlots, getInstrumentVisualOvertones } from '../audio/musicTheory';
import {
  CameraAngle,
  ColorTheme,
  ContainerShape,
  CymaticsState,
  GRAINS_COUNT_MAP,
  MirrorMode,
  MusicFeatures,
  QualityPreset,
} from '../types/cymatics';
import {
  CYMATICS_FRAGMENT_SHADER,
  CYMATICS_VERTEX_SHADER,
  INNER_ORB_VERTEX_SHADER,
  WATER3D_FRAGMENT_SHADER,
  WATER3D_VERTEX_SHADER,
} from './cymaticsShaders';
import {
  computeChladniModalState,
  computeSphereModalState,
  getCircleModesTexture,
  getSquareModesTexture,
  mapSubAudibleToOctave,
} from './chladniPhysics';
import { ParticleSimFbo } from './particleSimFbo';
import { PlateWave2DFbo } from './plateWave2d';
import { WaveFieldFdtd } from './waveFieldFdtd';
import { probeFloatRenderTargetType } from './fboGuard';
import {
  SampledGeometryData,
  buildContainerSamples,
  getInnerOrbTransform,
  isChladniPlate,
  isLevel2Structure,
} from './meshSampler';

interface CymaticsCanvasProps {
  state: CymaticsState;
  audioEngine: CymaticsAudioEngine;
  customGlbData: SampledGeometryData | null;
  isSweeping?: boolean;
  sweepFreqRef?: React.MutableRefObject<number>;
  lastImpulseAt?: number;
  onMusicFeatures?: (features: MusicFeatures) => void;
  onPointerFreqChange?: (freqHz: number) => void;
  onEffectiveQualityChange?: (tier: Exclude<QualityPreset, 'auto'>) => void;
  onCameraOffsetChange?: (moved: boolean) => void;
  overlayOpen?: boolean;
  resetCameraRef?: React.MutableRefObject<(() => void) | null>;
  canvasRefOut?: React.MutableRefObject<HTMLCanvasElement | null>;
}

function getMonumentMetricScale(shape: ContainerShape): [number, number, number] {
  switch (shape) {
    case 'cheops':
      return [0.65, 1.18, 1.30]; // King's Chamber 10.47 x 5.81 x 5.23 m
    case 'red_pyramid':
      return [1.05, 0.72, 1.32]; // Tall corbelled chambers
    case 'bent_pyramid':
      return [1.12, 0.88, 1.12];
    case 'djoser_saqqara':
      return [1.18, 0.65, 1.18]; // 28 m vertical burial shaft
    case 'khafre_malanga':
      return [1.08, 0.74, 1.08]; // Vertical spirals & lower chambers
    case 'newgrange':
      return [1.22, 1.32, 0.72]; // 19 m entrance passage + cruciform chamber
    case 'gobekli_tepe':
      return [0.85, 1.48, 0.85]; // 20 m wide enclosure x ~5.5 m monolith height
    case 'megalith':
      return [0.82, 1.42, 0.82]; // 30 m Stonehenge circle
    case 'dome_temple':
      return [1.0, 1.0, 1.0];
    case 'hypogeum':
      return [1.26, 0.85, 1.05]; // Elongated rock-cut Oracle Room + Main Hall
    case 'chavin_huantar':
      return [1.35, 0.90, 1.25];
    case 'epidaurus':
      return [1.22, 0.85, 1.22];
    case 'hagia_sophia':
      return [1.25, 1.38, 1.05];
    case 'pisa_baptistery':
      return [1.0, 1.28, 1.0];
    case 'gol_gumbaz':
      return [1.18, 1.25, 1.18];
    case 'step_pyramid':
      return [0.95, 1.25, 0.95]; // El Castillo 55 m base x 30 m height
    default:
      return [1.0, 1.0, 1.0];
  }
}

const SHAPE_TO_INDEX: Record<ContainerShape, number> = {
  sphere: 0,
  cube: 1,
  cylinder: 2,
  pyramid: 3,
  torus: 4,
  cheops: 5,
  custom_glb: 6,
  chladni_circle: 7,
  chladni_square: 8,
  bent_pyramid: 9,
  djoser_saqqara: 10,
  dome_temple: 11,
  hypogeum: 20,
  chavin_huantar: 21,
  epidaurus: 22,
  hagia_sophia: 23,
  pisa_baptistery: 24,
  gol_gumbaz: 25,
  gobekli_tepe: 12,
  red_pyramid: 13,
  giza_plateau: 14,
  newgrange: 15,
  step_pyramid: 16,
  merkaba: 17,
  megalith: 18,
  khafre_malanga: 19,
};

const MIRROR_TO_INDEX: Record<MirrorMode, number> = {
  off: 0,
  two: 1,
  four: 2,
};

const COLOR_THEME_TO_INDEX: Record<ColorTheme, number> = {
  custom: 0,
  cyan: 1,
  rainbow: 2,
  fire: 3,
  earth: 4,
  gold: 5,
  ripples: 6,
  split: 7,
  comet: 8,
};

function getCameraAngleSpherical(
  angle: CameraAngle,
  shape: ContainerShape,
  mode: CymaticsState['mode']
): { theta: number; phi: number; dist: number } {
  let defaultDist = shape === 'giza_plateau' ? 3.85 : 2.95;
  if (mode === 'chakras') {
    const tallOrWide =
      shape === 'pyramid' ||
      shape === 'cube' ||
      shape === 'cylinder' ||
      shape === 'merkaba';
    defaultDist = tallOrWide ? 4.05 : shape === 'giza_plateau' ? 4.2 : 3.25;
  } else if (shape === 'pyramid') {
    defaultDist = 3.25;
  }
  switch (angle) {
    case 'symmetrical':
      return { theta: 0, phi: Math.PI * 0.5, dist: defaultDist };
    case 'front':
      return { theta: Math.PI * 0.25, phi: Math.PI * 0.48, dist: defaultDist };
    case 'above':
      return { theta: 0.0001, phi: 0.0005, dist: defaultDist + 0.15 };
    case 'edge':
      return { theta: Math.PI * 0.5, phi: Math.PI * 0.5, dist: defaultDist };
    case 'high':
      return { theta: Math.PI * 0.22, phi: Math.PI * 0.28, dist: defaultDist + 0.25 };
    case 'threeQuarter':
      return { theta: Math.PI * 0.34, phi: Math.PI * 0.38, dist: defaultDist + 0.1 };
  }
}

export const CymaticsCanvas: React.FC<CymaticsCanvasProps> = ({
  state,
  audioEngine,
  customGlbData,
  isSweeping = false,
  sweepFreqRef,
  lastImpulseAt = 0,
  onMusicFeatures,
  onPointerFreqChange,
  onEffectiveQualityChange,
  onCameraOffsetChange,
  overlayOpen = false,
  resetCameraRef,
  canvasRefOut,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [draggingCursor, setDraggingCursor] = useState(false);
  const [webglError, setWebglError] = useState<'init_failed' | 'context_lost' | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const stateRef = useRef(state);
  stateRef.current = state;

  const isSweepingRef = useRef(isSweeping);
  isSweepingRef.current = isSweeping;

  const sweepFreqPropRef = useRef(sweepFreqRef);
  sweepFreqPropRef.current = sweepFreqRef;

  const lastImpulseAtRef = useRef(lastImpulseAt);
  lastImpulseAtRef.current = lastImpulseAt;

  const customGlbRef = useRef(customGlbData);
  customGlbRef.current = customGlbData;

  const onMusicFeaturesRef = useRef(onMusicFeatures);
  onMusicFeaturesRef.current = onMusicFeatures;

  const onPointerFreqChangeRef = useRef(onPointerFreqChange);
  onPointerFreqChangeRef.current = onPointerFreqChange;

  const onEffectiveQualityChangeRef = useRef(onEffectiveQualityChange);
  onEffectiveQualityChangeRef.current = onEffectiveQualityChange;

  const onCameraOffsetChangeRef = useRef(onCameraOffsetChange);
  onCameraOffsetChangeRef.current = onCameraOffsetChange;

  const overlayOpenRef = useRef(overlayOpen);
  overlayOpenRef.current = overlayOpen;

  const resetCameraRefProp = useRef(resetCameraRef);
  resetCameraRefProp.current = resetCameraRef;

  const engineRefs = useRef<{
    scene?: THREE.Scene;
    points?: THREE.Points;
    innerOrbPoints?: THREE.Points;
    wireframe?: THREE.LineSegments;
    accentWireframe?: THREE.LineSegments;
    rebuildGeometry?: (shape: ContainerShape, count: number, glb: SampledGeometryData | null) => void;
    resetCameraDrag?: () => void;
  }>({});

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setWebglError(null);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglError('init_failed');
      onEffectiveQualityChangeRef.current?.('low');
      return;
    }
    const isWebGL2 = renderer.capabilities.isWebGL2;
    const hasVertexTex = (renderer.capabilities.maxVertexTextures ?? 0) > 0;
    const probedFboType = probeFloatRenderTargetType(renderer, false);
    const fboHardwareSupported = isWebGL2 && probedFboType !== null;
    const simHardwareSupported = isWebGL2 && hasVertexTex && probedFboType !== null;

    let fdtd: WaveFieldFdtd | null = null;
    let plateWave2d: PlateWave2DFbo | null = null;
    let particleSim: ParticleSimFbo | null = null;
    const gridSims: Array<ParticleSimFbo | null> = [null, null, null, null];
    let gridSimsSupported = false;
    let gridNeedsReseed = true;
    let prevIsGridSplit = false;
    let pendingCustomVoxelMask: Uint8Array | null = null;
    let pendingCustomVoxelMask48: Uint8Array | null = null;
    let contextLost = false;

    const getDprCap = (tier: Exclude<QualityPreset, 'auto'>) => {
      const native = window.devicePixelRatio || 1;
      if (tier === 'low') return Math.min(native, 1.0);
      if (tier === 'medium') return Math.min(native, 1.25);
      return Math.min(native, 2.0);
    };

    // Always boot fast in Low tier on Frame 0 for instant 0-freeze launch; Auto steps smoothly to Medium after 45 frames
    const initialTier: Exclude<QualityPreset, 'auto'> =
      stateRef.current.quality === 'auto'
        ? 'low'
        : !fboHardwareSupported && stateRef.current.quality !== 'low'
        ? 'low'
        : stateRef.current.quality;
    let activeTier: Exclude<QualityPreset, 'auto'> = initialTier;
    onEffectiveQualityChangeRef.current?.(activeTier);

    const circleModesTex = getCircleModesTexture();
    const squareModesTex = getSquareModesTexture();
    const dummyWaveTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
    dummyWaveTex.needsUpdate = true;
    const dummySdfTex = new THREE.DataTexture(new Uint8Array([128, 128, 128, 0]), 1, 1, THREE.RGBAFormat);
    dummySdfTex.needsUpdate = true;
    let activeCustomSdfTex: THREE.DataTexture | null = null;
    let prevMusicPlateActive = false;

    let dpr = getDprCap(activeTier);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 1);
    renderer.setScissorTest(false);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    if (canvasRefOut) {
      canvasRefOut.current = renderer.domElement;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    camera.position.set(0, 0, 2.95);

    const uniforms = {
      uTime: { value: 0 },
      uFreqs: { value: new THREE.Vector4(233.08, 0, 0, 0) },
      uWeights: { value: new THREE.Vector4(1, 0, 0, 0) },
      uMirror: { value: MIRROR_TO_INDEX[stateRef.current.mirror] },
      uShapeType: { value: SHAPE_TO_INDEX[stateRef.current.shape] },
      uBeatPulse: { value: 0 },
      uSubEnergy: { value: 0 },
      uMidEnergy: { value: 0 },
      uHighEnergy: { value: 0 },
      uPointScale: { value: 3.1 * dpr },
      uMetricScale: { value: new THREE.Vector3(...getMonumentMetricScale(stateRef.current.shape)) },
      uGradientIters: { value: activeTier === 'low' ? 1 : 2 },
      uWaveTex: { value: dummyWaveTex as THREE.Texture },
      uWaveEnabled: { value: 0.0 },
      uGridN: { value: 32.0 },
      uTilesX: { value: 8.0 },
      uTilesY: { value: 4.0 },
      uAudioActive: { value: 0.0 },
      uCustomSdfTex: { value: dummySdfTex as THREE.Texture },
      uHasCustomSdf: { value: 0.0 },
      uCircleModesTex: { value: circleModesTex as THREE.Texture },
      uSquareModesTex: { value: squareModesTex as THREE.Texture },
      uChladniModeIdx: { value: new THREE.Vector4(0, 1, 2, 3) },
      uChladniModeWeight: { value: new THREE.Vector4(1, 0, 0, 0) },
      uChladniModeM: { value: new THREE.Vector4(2, 0, 3, 1) },
      uChladniResonance: { value: 1.0 },
      uPlateWaveTex: { value: dummyWaveTex as THREE.Texture },
      uPlateWaveActive: { value: 0.0 },
      uPlateMedium: { value: stateRef.current.plateMedium === 'metal' ? 0.0 : 1.0 },
      uSimPosTex: { value: dummyWaveTex as THREE.Texture },
      uUseSimFbo: { value: 0.0 },
      uWaterQuality: { value: activeTier === 'low' ? 0.0 : activeTier === 'high' ? 2.0 : 1.0 },
      uColor: { value: new THREE.Color(stateRef.current.particleColor || '#ffffff') },
      uColorTheme: { value: COLOR_THEME_TO_INDEX[stateRef.current.colorTheme] ?? 0 },
      uSphereModeA: { value: new THREE.Vector4(3.342094, 2, 2, 1) },
      uSphereModeB: { value: new THREE.Vector4(2.081576, 1, 1, 0) },
      uSweepRate: { value: 0.0 },
      uGrainCount: { value: GRAINS_COUNT_MAP[stateRef.current.grains] },
      uSphereSliceMode: { value: 0.0 },
      uSphereSliceOffset: { value: 0.0 },
      uSpeakerMode: { value: 0 },
      uSpeakerPos: { value: new THREE.Vector3(0, 0, 0) },
      uInnerOrbScale: { value: 0.32 },
      uInnerOrbOffset: { value: new THREE.Vector3(0, 0, 0) },
    };

    const innerOrbUniforms = {
      uTime: { value: 0 },
      uFreqs: { value: new THREE.Vector4(233.08, 0, 0, 0) },
      uWeights: { value: new THREE.Vector4(1, 0, 0, 0) },
      uMirror: { value: MIRROR_TO_INDEX[stateRef.current.mirror] },
      uShapeType: { value: 0 }, // Always Sphere Orb!
      uBeatPulse: { value: 0 },
      uSubEnergy: { value: 0 },
      uMidEnergy: { value: 0 },
      uHighEnergy: { value: 0 },
      uPointScale: { value: 2.6 * dpr },
      uMetricScale: { value: new THREE.Vector3(1, 1, 1) },
      uGradientIters: { value: activeTier === 'low' ? 1 : 2 },
      uWaveTex: { value: dummyWaveTex as THREE.Texture },
      uWaveEnabled: { value: 0.0 },
      uGridN: { value: 32.0 },
      uTilesX: { value: 8.0 },
      uTilesY: { value: 4.0 },
      uAudioActive: { value: 0.0 },
      uCustomSdfTex: { value: dummySdfTex as THREE.Texture },
      uHasCustomSdf: { value: 0.0 },
      uCircleModesTex: { value: circleModesTex as THREE.Texture },
      uSquareModesTex: { value: squareModesTex as THREE.Texture },
      uChladniModeIdx: { value: new THREE.Vector4(0, 1, 2, 3) },
      uChladniModeWeight: { value: new THREE.Vector4(1, 0, 0, 0) },
      uChladniModeM: { value: new THREE.Vector4(2, 0, 3, 1) },
      uChladniResonance: { value: 1.0 },
      uPlateWaveTex: { value: dummyWaveTex as THREE.Texture },
      uPlateWaveActive: { value: 0.0 },
      uPlateMedium: { value: stateRef.current.plateMedium === 'metal' ? 0.0 : 1.0 },
      uSimPosTex: { value: dummyWaveTex as THREE.Texture },
      uUseSimFbo: { value: 0.0 },
      uWaterQuality: { value: activeTier === 'low' ? 0.0 : activeTier === 'high' ? 2.0 : 1.0 },
      uColor: { value: new THREE.Color(stateRef.current.particleColor || '#ffffff') },
      uColorTheme: { value: COLOR_THEME_TO_INDEX[stateRef.current.colorTheme] ?? 0 },
      uSphereModeA: { value: new THREE.Vector4(3.342094, 2, 2, 1) },
      uSphereModeB: { value: new THREE.Vector4(2.081576, 1, 1, 0) },
      uSweepRate: { value: 0.0 },
      uGrainCount: { value: GRAINS_COUNT_MAP[stateRef.current.grains] },
      uSphereSliceMode: { value: 0.0 },
      uSphereSliceOffset: { value: 0.0 },
      uSpeakerMode: { value: 0 },
      uSpeakerPos: { value: new THREE.Vector3(0, 0, 0) },
      uInnerOrbScale: { value: 0.32 },
      uInnerOrbOffset: { value: new THREE.Vector3(0, 0, 0) },
    };

    let latestSampledPositions: ArrayLike<number> = [];
    let latestSampledCount = 0;
    let prevUseSim = false;
    let prevFocusBand: number | null = null;
    let prevPlateMedium = stateRef.current.plateMedium;
    let prevChakraId = stateRef.current.chakraId;
    let prevSpeakerMode = stateRef.current.speakerPosition;
    let forcePlateReseed = false;
    let prevLiveFreqHz = stateRef.current.freqHz;
    let smoothedSweepRate = 0;
    let smoothedAudioActive = 0;
    let simHasSeeded = false;
    let smoothedMetalFreq = 180;
    let smoothedWaterFreq = 180;
    let smoothedWaterPulse = 0;
    let smoothedSphereFreq = 220;
    const prevBandFreqs = [65, 220, 440, 320];
    const smoothedBandFreqs = [65, 220, 440, 320];

    const ensureFdtd = (shape: ContainerShape): WaveFieldFdtd | null => {
      if (!fboHardwareSupported || contextLost) return null;
      if (!fdtd) {
        fdtd = new WaveFieldFdtd(renderer, activeTier === 'high' ? 48 : 32);
        if (pendingCustomVoxelMask || pendingCustomVoxelMask48) {
          fdtd.setCustomVoxelMask(pendingCustomVoxelMask, pendingCustomVoxelMask48);
        }
        fdtd.rebuildWallMask(shape, pendingCustomVoxelMask, pendingCustomVoxelMask48);
      }
      return fdtd;
    };

    const ensurePlateWave2d = (): PlateWave2DFbo | null => {
      if (!fboHardwareSupported || contextLost) return null;
      if (!plateWave2d) plateWave2d = new PlateWave2DFbo(renderer);
      return plateWave2d;
    };

    const ensureParticleSim = (): ParticleSimFbo | null => {
      if (!simHardwareSupported || contextLost) return null;
      const shapeIdx = SHAPE_TO_INDEX[stateRef.current.shape];
      if (!particleSim) {
        particleSim = new ParticleSimFbo(renderer, uniforms, shapeIdx);
        if (latestSampledCount > 0) {
          particleSim.seedPositions(latestSampledPositions, latestSampledCount);
        }
      } else {
        particleSim.setActiveShape(shapeIdx);
      }
      return particleSim;
    };

    const ensureGridSims = (): boolean => {
      if (!simHardwareSupported || contextLost) return false;
      const shapeIdx = SHAPE_TO_INDEX[stateRef.current.shape];
      const primary = ensureParticleSim();
      if (!primary || !primary.supported) return false;
      gridSims[0] = primary;
      let allOk = true;
      for (let i = 1; i < 4; i++) {
        if (!gridSims[i]) {
          gridSims[i] = new ParticleSimFbo(renderer, uniforms, shapeIdx);
        } else {
          gridSims[i]!.setActiveShape(shapeIdx);
        }
        if (!gridSims[i]!.supported) allOk = false;
      }
      gridSimsSupported = allOk;
      return allOk;
    };

    const simParticleMats = new Map<number, THREE.ShaderMaterial>();
    const getSimParticleMat = (shapeIdx: number): THREE.ShaderMaterial => {
      let mat = simParticleMats.get(shapeIdx);
      if (!mat) {
        mat = new THREE.ShaderMaterial({
          defines: { USE_SIM_FBO: 1, ACTIVE_SHAPE: shapeIdx },
          uniforms,
          vertexShader: CYMATICS_VERTEX_SHADER,
          fragmentShader: CYMATICS_FRAGMENT_SHADER,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        simParticleMats.set(shapeIdx, mat);
      }
      return mat;
    };
    const lowParticleMats = new Map<number, THREE.ShaderMaterial>();
    const getLowParticleMat = (shapeIdx: number): THREE.ShaderMaterial => {
      let mat = lowParticleMats.get(shapeIdx);
      if (!mat) {
        mat = new THREE.ShaderMaterial({
          defines: { USE_SIM_FBO: 0, ACTIVE_SHAPE: shapeIdx },
          uniforms,
          vertexShader: CYMATICS_VERTEX_SHADER,
          fragmentShader: CYMATICS_FRAGMENT_SHADER,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        lowParticleMats.set(shapeIdx, mat);
      }
      return mat;
    };
    const getTargetParticleMat = (simFlag: number, shapeIdx: number): THREE.ShaderMaterial =>
      simFlag === 1 ? getSimParticleMat(shapeIdx) : getLowParticleMat(shapeIdx);

    const innerOrbMat = new THREE.ShaderMaterial({
      uniforms: innerOrbUniforms,
      vertexShader: INNER_ORB_VERTEX_SHADER,
      fragmentShader: CYMATICS_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const wireMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.2,
    });

    const accentWireMat = new THREE.LineBasicMaterial({
      color: 0xaec8ff,
      transparent: true,
      opacity: 0.36,
    });

    const waterMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: uniforms.uTime,
        uFreqs: uniforms.uFreqs,
        uWeights: uniforms.uWeights,
        uChladniModeM: uniforms.uChladniModeM,
        uCircleModesTex: uniforms.uCircleModesTex,
        uPlateWaveTex: uniforms.uPlateWaveTex,
        uPlateWaveActive: uniforms.uPlateWaveActive,
        uAudioActive: uniforms.uAudioActive,
        uSubEnergy: uniforms.uSubEnergy,
        uMidEnergy: uniforms.uMidEnergy,
        uBeatPulse: uniforms.uBeatPulse,
        uWaterQuality: uniforms.uWaterQuality,
        uSpeakerMode: uniforms.uSpeakerMode,
        uColor: uniforms.uColor,
        uColorTheme: uniforms.uColorTheme,
      },
      vertexShader: WATER3D_VERTEX_SHADER,
      fragmentShader: WATER3D_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
    });
    const waterGeo = new THREE.RingGeometry(0.001, 0.955, 160, 80);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.visible = false;
    scene.add(waterMesh);

    // Physical dark metallic dish rim enclosing the 3D Water container (CymaVis-style bezel)
    const waterRimGeo = new THREE.TorusGeometry(0.968, 0.024, 16, 128);
    waterRimGeo.rotateX(Math.PI / 2);
    const waterRimMat = new THREE.MeshStandardMaterial({
      color: 0x161b22,
      metalness: 0.72,
      roughness: 0.36,
    });
    const waterRimMesh = new THREE.Mesh(waterRimGeo, waterRimMat);
    waterRimMesh.visible = false;
    scene.add(waterRimMesh);

    const dishKeyLight = new THREE.DirectionalLight(0xcbe8ff, 1.15);
    dishKeyLight.position.set(2.2, 4.0, 2.0);
    scene.add(dishKeyLight);
    scene.add(new THREE.AmbientLight(0x223344, 0.6));

    let lastInnerCount = -1;
    const sampledCache = new Map<string, SampledGeometryData>();
    const simUvsCache = new Map<string, Float32Array>();

    const getCachedSimUvs = (count: number, simSide: number): Float32Array => {
      const key = `${count}:${simSide}`;
      const hit = simUvsCache.get(key);
      if (hit) return hit;
      const arr = new Float32Array(count * 2);
      for (let i = 0; i < count; i++) {
        arr[i * 2] = ((i % simSide) + 0.5) / simSide;
        arr[i * 2 + 1] = (Math.floor(i / simSide) + 0.5) / simSide;
      }
      simUvsCache.set(key, arr);
      return arr;
    };

    const getCachedSamples = (
      targetShape: Exclude<ContainerShape, 'custom_glb'>,
      count: number
    ): SampledGeometryData => {
      const key = `${targetShape}:${count}`;
      const existing = sampledCache.get(key);
      if (existing) return existing;
      const built = buildContainerSamples(targetShape, count);
      if (sampledCache.size >= 10) {
        const oldestKey = sampledCache.keys().next().value;
        if (oldestKey) sampledCache.delete(oldestKey);
      }
      sampledCache.set(key, built);
      return built;
    };

    const rebuildGeometry = (
      shape: ContainerShape,
      count: number,
      glbData: SampledGeometryData | null
    ) => {
      if (engineRefs.current.points) {
        scene.remove(engineRefs.current.points);
        engineRefs.current.points.geometry.dispose();
      }
      if (engineRefs.current.wireframe) {
        scene.remove(engineRefs.current.wireframe);
        engineRefs.current.wireframe.geometry.dispose();
      }
      if (engineRefs.current.accentWireframe) {
        scene.remove(engineRefs.current.accentWireframe);
        engineRefs.current.accentWireframe.geometry.dispose();
      }

      const sampled: SampledGeometryData =
        shape === 'custom_glb' && glbData
          ? glbData
          : getCachedSamples(shape === 'custom_glb' ? 'sphere' : shape, count);

      if (shape === 'custom_glb' && sampled.customSdfAtlas32) {
        if (activeCustomSdfTex) activeCustomSdfTex.dispose();
        activeCustomSdfTex = new THREE.DataTexture(
          sampled.customSdfAtlas32,
          256,
          128,
          THREE.RGBAFormat
        );
        activeCustomSdfTex.minFilter = THREE.NearestFilter;
        activeCustomSdfTex.magFilter = THREE.NearestFilter;
        activeCustomSdfTex.wrapS = THREE.ClampToEdgeWrapping;
        activeCustomSdfTex.wrapT = THREE.ClampToEdgeWrapping;
        activeCustomSdfTex.needsUpdate = true;
        uniforms.uCustomSdfTex.value = activeCustomSdfTex;
        uniforms.uHasCustomSdf.value = 1.0;
        pendingCustomVoxelMask = sampled.customVoxelWalls32 ?? null;
        pendingCustomVoxelMask48 = sampled.customVoxelWalls48 ?? null;
        if (fdtd) fdtd.setCustomVoxelMask(pendingCustomVoxelMask, pendingCustomVoxelMask48);
      } else {
        uniforms.uCustomSdfTex.value = dummySdfTex;
        uniforms.uHasCustomSdf.value = 0.0;
        pendingCustomVoxelMask = null;
        pendingCustomVoxelMask48 = null;
        if (fdtd) fdtd.setCustomVoxelMask(null, null);
      }

      const simSide = particleSim
        ? particleSim.seedPositions(sampled.positions, count)
        : Math.max(8, Math.ceil(Math.sqrt(count)));
      simHasSeeded = Boolean(particleSim);
      gridNeedsReseed = true;
      latestSampledPositions = sampled.positions;
      latestSampledCount = count;
      uniforms.uGrainCount.value = count;

      const simUvs = getCachedSimUvs(count, simSide);

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(sampled.positions, 3));
      geom.setAttribute('aAccent', new THREE.BufferAttribute(sampled.accentWeights, 1));
      geom.setAttribute('aSimUv', new THREE.BufferAttribute(simUvs, 2));
      const initialSimFlag =
        activeTier !== 'low' && simHardwareSupported && !contextLost && !(shape === 'chladni_circle' && stateRef.current.plateMedium === 'water3d')
          ? 1
          : 0;
      const points = new THREE.Points(geom, getTargetParticleMat(initialSimFlag, SHAPE_TO_INDEX[shape]));
      scene.add(points);
      engineRefs.current.points = points;

      // Dedicated Sphere Orb nested strictly inside Level-2 3D structures (reused across shape changes)
      const innerCount = Math.min(24000, Math.max(10000, Math.floor(count * 0.4)));
      if (!engineRefs.current.innerOrbPoints || innerCount !== lastInnerCount) {
        if (engineRefs.current.innerOrbPoints) {
          scene.remove(engineRefs.current.innerOrbPoints);
          engineRefs.current.innerOrbPoints.geometry.dispose();
        }
        const innerSampled = buildContainerSamples('sphere', innerCount);
        const innerGeom = new THREE.BufferGeometry();
        innerGeom.setAttribute('position', new THREE.BufferAttribute(innerSampled.positions, 3));
        innerGeom.setAttribute('aAccent', new THREE.BufferAttribute(innerSampled.accentWeights, 1));
        innerGeom.setAttribute('aSimUv', new THREE.BufferAttribute(new Float32Array(innerCount * 2), 2));
        const innerOrbPoints = new THREE.Points(innerGeom, innerOrbMat);
        scene.add(innerOrbPoints);
        engineRefs.current.innerOrbPoints = innerOrbPoints;
        lastInnerCount = innerCount;
      }
      const innerXform = getInnerOrbTransform(shape);
      engineRefs.current.innerOrbPoints.position.set(...innerXform.position);
      engineRefs.current.innerOrbPoints.scale.setScalar(innerXform.scale);
      innerOrbUniforms.uInnerOrbScale.value = innerXform.scale;
      innerOrbUniforms.uInnerOrbOffset.value.set(...innerXform.position);

      const wireGeom = new THREE.BufferGeometry();
      wireGeom.setAttribute('position', new THREE.BufferAttribute(sampled.wireframePositions, 3));
      const wireframe = new THREE.LineSegments(wireGeom, wireMat);
      scene.add(wireframe);
      engineRefs.current.wireframe = wireframe;

      const accentGeom = new THREE.BufferGeometry();
      accentGeom.setAttribute(
        'position',
        new THREE.BufferAttribute(sampled.accentWireframePositions, 3)
      );
      const accentWireframe = new THREE.LineSegments(accentGeom, accentWireMat);
      scene.add(accentWireframe);
      engineRefs.current.accentWireframe = accentWireframe;
    };

    engineRefs.current = {
      scene,
      rebuildGeometry,
    };

    rebuildGeometry(
      stateRef.current.shape,
      GRAINS_COUNT_MAP[stateRef.current.grains],
      customGlbRef.current
    );

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    // Smooth camera drag + mouse wheel zoom (allows zooming far out or close in)
    let isDragging = false;
    let dragOffsetTheta = 0;
    let dragOffsetPhi = 0;
    let zoomOffset = 0;
    let targetZoomOffset = 0;
    let lastX = 0;
    let lastY = 0;

    let lastCameraMoved = false;
    const notifyCameraOffset = () => {
      const moved =
        Math.abs(dragOffsetTheta) > 0.015 ||
        Math.abs(dragOffsetPhi) > 0.015 ||
        Math.abs(targetZoomOffset) > 0.04;
      if (moved !== lastCameraMoved) {
        lastCameraMoved = moved;
        onCameraOffsetChangeRef.current?.(moved);
      }
    };

    const doResetCameraDrag = () => {
      dragOffsetTheta = 0;
      dragOffsetPhi = 0;
      zoomOffset = 0;
      targetZoomOffset = 0;
      notifyCameraOffset();
    };
    engineRefs.current.resetCameraDrag = doResetCameraDrag;
    if (resetCameraRefProp.current) {
      resetCameraRefProp.current.current = doResetCameraDrag;
    }

    const onPointerDown = (e: PointerEvent) => {
      if (stateRef.current.locked || overlayOpenRef.current) return;
      isDragging = true;
      setDraggingCursor(true);
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (stateRef.current.locked || overlayOpenRef.current || !isDragging) return;
      const w = container.clientWidth || window.innerWidth;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      dragOffsetTheta -= dx * 0.006;
      dragOffsetPhi = Math.max(-1.45, Math.min(1.45, dragOffsetPhi - dy * 0.006));
      notifyCameraOffset();

      if (stateRef.current.mode === 'freqs' && e.shiftKey && onPointerFreqChangeRef.current) {
        const minLog = Math.log2(20);
        const maxLog = Math.log2(2000);
        const norm = Math.max(0, Math.min(1, e.clientX / w));
        const freq = Math.pow(2, minLog + norm * (maxLog - minLog));
        onPointerFreqChangeRef.current(freq);
      }
    };

    const onPointerUp = () => {
      isDragging = false;
      setDraggingCursor(false);
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (stateRef.current.locked || overlayOpenRef.current) return;
      targetZoomOffset = Math.max(-1.7, Math.min(8.5, targetZoomOffset + e.deltaY * 0.0028));
      notifyCameraOffset();
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let rafId = 0;
    const clock = new THREE.Clock();
    let musicEmitTimer = 0;
    let lastFdtdShape: ContainerShape = stateRef.current.shape;
    let autoDowngraded = false;
    let avgFrameMs = 16.6;
    let autoSampleCount = 0;

    const applyTier = (nextTier: Exclude<QualityPreset, 'auto'>) => {
      if (nextTier === activeTier) return;
      const sim = simHardwareSupported && !contextLost ? ensureParticleSim() : null;
      if (nextTier !== 'low') {
        const f = ensureFdtd(stateRef.current.shape);
        if (!f || !f.supported || !sim || !sim.supported) {
          autoDowngraded = true;
          activeTier = 'low';
          uniforms.uWaveEnabled.value = 0.0;
          uniforms.uUseSimFbo.value = sim && sim.supported ? 1.0 : 0.0;
          uniforms.uPlateWaveActive.value = 0.0;
          onEffectiveQualityChangeRef.current?.('low');
          return;
        }
        f.setResolution(nextTier === 'high' ? 48 : 32);
      } else {
        if (fdtd && fdtd.supported) {
          fdtd.reset();
        }
        uniforms.uWaveEnabled.value = 0.0;
      }
      if (sim && sim.supported && !simHasSeeded && latestSampledCount > 0) {
        sim.seedPositions(latestSampledPositions, latestSampledCount);
        simHasSeeded = true;
      }
      activeTier = nextTier;
      dpr = getDprCap(activeTier);
      renderer.setPixelRatio(dpr);
      const wNow = container.clientWidth || window.innerWidth;
      const hNow = container.clientHeight || window.innerHeight;
      renderer.setSize(wNow, hNow, false);
      uniforms.uPointScale.value = 3.1 * dpr;
      innerOrbUniforms.uPointScale.value = 2.6 * dpr;
      uniforms.uGradientIters.value = activeTier === 'low' ? 1 : 2;
      innerOrbUniforms.uGradientIters.value = activeTier === 'low' ? 1 : 2;
      uniforms.uWaterQuality.value = activeTier === 'low' ? 0.0 : activeTier === 'high' ? 2.0 : 1.0;
      if (plateWave2d && plateWave2d.supported) {
        plateWave2d.reset();
      }
      onEffectiveQualityChangeRef.current?.(activeTier);
    };

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      contextLost = true;
      autoDowngraded = true;
      activeTier = 'low';
      uniforms.uWaveEnabled.value = 0.0;
      uniforms.uUseSimFbo.value = 0.0;
      uniforms.uPlateWaveActive.value = 0.0;
      uniforms.uWaterQuality.value = 0.0;
      onEffectiveQualityChangeRef.current?.('low');
      setWebglError('context_lost');
    };
    const onContextRestored = () => {
      contextLost = false;
      setWebglError(null);
    };
    domEl.addEventListener('webglcontextlost', onContextLost);
    domEl.addEventListener('webglcontextrestored', onContextRestored);

    const syncInnerUniforms = () => {
      innerOrbUniforms.uTime.value = uniforms.uTime.value;
      innerOrbUniforms.uFreqs.value.copy(uniforms.uFreqs.value);
      innerOrbUniforms.uWeights.value.copy(uniforms.uWeights.value);
      innerOrbUniforms.uMirror.value = uniforms.uMirror.value;
      innerOrbUniforms.uBeatPulse.value = uniforms.uBeatPulse.value;
      innerOrbUniforms.uSubEnergy.value = uniforms.uSubEnergy.value;
      innerOrbUniforms.uMidEnergy.value = uniforms.uMidEnergy.value;
      innerOrbUniforms.uHighEnergy.value = uniforms.uHighEnergy.value;
      innerOrbUniforms.uAudioActive.value = uniforms.uAudioActive.value;
      innerOrbUniforms.uColor.value.copy(uniforms.uColor.value);
      innerOrbUniforms.uColorTheme.value = uniforms.uColorTheme.value;
      innerOrbUniforms.uSphereModeA.value.copy(uniforms.uSphereModeA.value);
      innerOrbUniforms.uSphereModeB.value.copy(uniforms.uSphereModeB.value);
      innerOrbUniforms.uSweepRate.value = uniforms.uSweepRate.value;
      innerOrbUniforms.uSpeakerMode.value = uniforms.uSpeakerMode.value;
      innerOrbUniforms.uSpeakerPos.value.copy(uniforms.uSpeakerPos.value);
      innerOrbUniforms.uCustomSdfTex.value = uniforms.uCustomSdfTex.value;
      innerOrbUniforms.uHasCustomSdf.value = uniforms.uHasCustomSdf.value;
      innerOrbUniforms.uGrainCount.value = 18000;
    };

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const s = stateRef.current;
      const rawDelta = clock.getDelta();
      if (s.mode === 'tools') {
        const dtTools = Math.min(rawDelta, 0.05);
        if (audioEngine.getSourceType() !== 'none') {
          const mfTools = audioEngine.sampleMusicFeatures(s.musicAnalysisMode, s.musicSensitivity);
          musicEmitTimer += dtTools;
          if (musicEmitTimer > 0.05 && onMusicFeaturesRef.current) {
            musicEmitTimer = 0;
            onMusicFeaturesRef.current(mfTools);
          }
        }
        return;
      }
      const dt = Math.min(rawDelta, 0.05);
      const t = clock.elapsedTime;

      // Resolve requested quality or auto-step smoothly from fast Low boot to Medium on capable GPUs
      if (s.quality !== 'auto') {
        autoDowngraded = false;
        const target: Exclude<QualityPreset, 'auto'> =
          (!fboHardwareSupported || contextLost) && s.quality !== 'low' ? 'low' : s.quality;
        applyTier(target);
      } else if (!contextLost) {
        const ms = rawDelta * 1000;
        if (ms > 1 && ms < 120) {
          avgFrameMs = avgFrameMs * 0.92 + ms * 0.08;
          autoSampleCount++;
          if (autoSampleCount > 90 && avgFrameMs > 38 && activeTier !== 'low') {
            autoDowngraded = true;
            applyTier('low');
          } else if (
            autoSampleCount >= 60 &&
            avgFrameMs < 22 &&
            !autoDowngraded &&
            simHardwareSupported &&
            activeTier === 'low'
          ) {
            applyTier('medium');
          }
        }
      }

      if (s.shape !== lastFdtdShape) {
        lastFdtdShape = s.shape;
        uniforms.uMetricScale.value.set(...getMonumentMetricScale(s.shape));
        if (fdtd && fdtd.supported) {
          fdtd.rebuildWallMask(s.shape, pendingCustomVoxelMask, pendingCustomVoxelMask48);
        }
        if (plateWave2d && plateWave2d.supported) {
          plateWave2d.reset();
        }
      }
      if (s.speakerPosition !== prevSpeakerMode) {
        prevSpeakerMode = s.speakerPosition;
        if (fdtd && fdtd.supported) {
          fdtd.reset();
        }
        if (plateWave2d && plateWave2d.supported) {
          plateWave2d.reset();
        }
      }

      zoomOffset += (targetZoomOffset - zoomOffset) * 0.12;

      uniforms.uTime.value = t;
      uniforms.uMirror.value = MIRROR_TO_INDEX[s.mirror];
      const activeShapeIdx = SHAPE_TO_INDEX[s.shape];
      uniforms.uShapeType.value = activeShapeIdx;
      const level2 = isLevel2Structure(s.shape);
      const plate = isChladniPlate(s.shape);
      const isWater3d = s.shape === 'chladni_circle' && s.plateMedium === 'water3d';
      const focusBand =
        s.chordLayout === 'grid' && typeof s.gridFocusBand === 'number' ? s.gridFocusBand : null;
      const isGridSplit = s.chordLayout === 'grid' && focusBand === null;

      if (prevIsGridSplit && !isGridSplit) {
        forcePlateReseed = true;
      }

      const useGridFbo =
        isGridSplit &&
        activeTier !== 'low' &&
        simHardwareSupported &&
        !contextLost &&
        ensureGridSims() &&
        gridSimsSupported;

      const desiredSimFlag = isGridSplit
        ? useGridFbo
          ? 1
          : 0
        : activeTier !== 'low' && simHardwareSupported && !contextLost && !isWater3d
        ? 1
        : 0;
      const desiredMat = getTargetParticleMat(desiredSimFlag, activeShapeIdx);
      if (engineRefs.current.points && engineRefs.current.points.material !== desiredMat) {
        engineRefs.current.points.material = desiredMat;
      }
      if (isGridSplit && useGridFbo) {
        for (let i = 0; i < 4; i++) gridSims[i]?.setActiveShape(activeShapeIdx);
      } else {
        particleSim?.setActiveShape(activeShapeIdx);
      }
      uniforms.uPlateMedium.value = s.plateMedium === 'metal' ? 0.0 : 1.0;
      uniforms.uColorTheme.value = COLOR_THEME_TO_INDEX[s.colorTheme] ?? 0;
      const spkIdx = s.speakerPosition === 'edge' ? 1 : s.speakerPosition === 'stereo' ? 2 : 0;
      uniforms.uSpeakerMode.value = spkIdx;
      if (fdtd && fdtd.supported) {
        uniforms.uSpeakerPos.value.copy(fdtd.getSpeakerWorldPos(s.speakerPosition));
      } else {
        uniforms.uSpeakerPos.value.set(spkIdx === 1 ? 0.65 : 0.0, 0.0, 0.0);
      }
      try {
        uniforms.uColor.value.set(s.particleColor || '#ffffff');
      } catch {
        uniforms.uColor.value.set('#ffffff');
      }

      waterMesh.visible = isWater3d && !isGridSplit;
      waterRimMesh.visible = isWater3d && !isGridSplit;
      if (engineRefs.current.points) {
        engineRefs.current.points.visible = !(isWater3d && !isGridSplit);
      }
      if (engineRefs.current.wireframe) {
        engineRefs.current.wireframe.visible = !isWater3d && (s.showWireframe || level2 || plate);
        wireMat.opacity = level2 ? 0.24 : plate ? 0.08 : 0.12;
      }
      if (engineRefs.current.accentWireframe) {
        engineRefs.current.accentWireframe.visible = level2;
      }
      if (engineRefs.current.innerOrbPoints) {
        engineRefs.current.innerOrbPoints.visible = level2 && s.innerOrbInsideShapes;
      }

      const baseCam = getCameraAngleSpherical(s.angle, s.shape, s.mode);
      let theta = baseCam.theta + dragOffsetTheta;
      let phi = baseCam.phi + dragOffsetPhi;
      let dist = Math.max(1.15, baseCam.dist + zoomOffset);

      if (!plate) {
        if (s.orbit === 'sway') {
          theta += Math.sin(t * 0.35) * 0.32;
          phi += Math.sin(t * 0.23) * 0.12;
        } else if (s.orbit === 'tumble') {
          theta += t * 0.24;
          phi += Math.sin(t * 0.31) * 0.36;
        } else if (s.orbit === 'turn') {
          theta += t * 0.32;
        } else if (s.orbit === 'fly') {
          theta += t * 0.18;
          dist = Math.max(1.15, dist + Math.sin(t * 0.45) * 0.55);
        }
      }

      phi = Math.max(0.01, Math.min(Math.PI - 0.01, phi));
      camera.position.set(
        dist * Math.sin(phi) * Math.sin(theta),
        dist * Math.cos(phi),
        dist * Math.sin(phi) * Math.cos(theta)
      );
      camera.lookAt(0, 0, 0);

      let musicFeat: MusicFeatures | null = null;
      const hasMusicSrc = audioEngine.getSourceType() !== 'none';
      if (hasMusicSrc) {
        musicFeat = audioEngine.sampleMusicFeatures(s.musicAnalysisMode, s.musicSensitivity);
        musicEmitTimer += dt;
        if (musicEmitTimer > 0.14 && onMusicFeaturesRef.current) {
          musicEmitTimer = 0;
          onMusicFeaturesRef.current(musicFeat);
        }
      }

      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const isMusicActive = Boolean(hasMusicSrc && musicFeat?.active);
      const impulseOngoing = performance.now() - lastImpulseAtRef.current < 1800;
      const targetAudioActive =
        isMusicActive ||
        (s.soundOn && s.mode !== 'music') ||
        isSweepingRef.current ||
        impulseOngoing
          ? 1.0
          : s.mode === 'chakras'
          ? 0.35
          : 0.0;
      const activeRamp = targetAudioActive > smoothedAudioActive ? 7.5 : 3.2;
      smoothedAudioActive += (targetAudioActive - smoothedAudioActive) * Math.min(1, dt * activeRamp);
      if (smoothedAudioActive < 0.002 && targetAudioActive === 0) smoothedAudioActive = 0;
      const audioActiveVal = smoothedAudioActive;
      uniforms.uAudioActive.value = audioActiveVal;

      const liveFreqHz =
        isSweepingRef.current && sweepFreqPropRef.current ? sweepFreqPropRef.current.current : s.freqHz;
      if (!isMusicActive) {
        const rawRate = Math.abs(liveFreqHz - prevLiveFreqHz) / Math.max(0.008, dt);
        prevLiveFreqHz = liveFreqHz;
        const targetSweep = isSweepingRef.current
          ? Math.max(0.28, Math.min(1.0, rawRate / 65.0))
          : Math.min(1.0, rawRate / 85.0);
        const sweepRamp = targetSweep > smoothedSweepRate ? 18.0 : 2.8;
        smoothedSweepRate += (targetSweep - smoothedSweepRate) * Math.min(1, dt * sweepRamp);
        uniforms.uSweepRate.value = smoothedSweepRate;
      }

      if (isGridSplit) {
        // Keep each 2x2 Grid quadrant strictly independent via dedicated FBOs (Med/High) or multi-step Low projection
        uniforms.uWaveEnabled.value = 0.0;
        uniforms.uPlateWaveActive.value = 0.0;
        prevUseSim = false;
        prevFocusBand = null;
        prevMusicPlateActive = false;

        if (useGridFbo && (!prevIsGridSplit || gridNeedsReseed) && latestSampledCount > 0) {
          for (let i = 0; i < 4; i++) {
            gridSims[i]?.seedPositions(latestSampledPositions, latestSampledCount);
          }
          simHasSeeded = true;
          gridNeedsReseed = false;
        }
        prevIsGridSplit = true;

        renderer.setScissorTest(true);
        renderer.setClearColor(0x000000, 1);
        renderer.clear();

        const halfW = Math.floor(w / 2);
        const halfH = Math.floor(h / 2);
        const gridSlots = getFreqGridSlots(
          liveFreqHz,
          s.chord,
          s.scale,
          s.tuningHz,
          s.instrument,
          s.mode
        );

        const viewports = [
          { x: 0, y: halfH, w: halfW, h: h - halfH },
          { x: halfW, y: halfH, w: w - halfW, h: h - halfH },
          { x: 0, y: 0, w: halfW, h: halfH },
          { x: halfW, y: 0, w: w - halfW, h: h - halfH },
        ];

        for (let idx = 0; idx < 4; idx++) {
          const vp = viewports[idx];
          renderer.setViewport(vp.x, vp.y, vp.w, vp.h);
          renderer.setScissor(vp.x, vp.y, vp.w, vp.h);
          camera.aspect = vp.w / Math.max(1, vp.h);
          camera.updateProjectionMatrix();

          if (isMusicActive && musicFeat) {
            const bandGlide = s.musicAnalysisMode === 'raw' ? 9.5 : 5.2;
            smoothedBandFreqs[idx] += (musicFeat.bandFreqs[idx] - smoothedBandFreqs[idx]) * Math.min(1, dt * bandGlide);
            const bandF = smoothedBandFreqs[idx];
            const bandE = musicFeat.bandEnergies[idx];
            const bandRate = Math.abs(bandF - prevBandFreqs[idx]) / Math.max(0.008, dt);
            prevBandFreqs[idx] = bandF;
            uniforms.uSweepRate.value = Math.min(1.0, bandRate / 110.0);
            uniforms.uFreqs.value.set(bandF, 0, 0, 0);
            uniforms.uWeights.value.set(1, 0, 0, 0);
            uniforms.uBeatPulse.value = idx === 0 ? musicFeat.beatPulse * 1.15 : bandE * 0.72;
            uniforms.uSubEnergy.value = bandE;
            uniforms.uMidEnergy.value = bandE * 0.85;
            uniforms.uHighEnergy.value = bandE * (idx === 3 ? 0.95 : 0.45);
          } else {
            const slotF =
              s.mode === 'mysteries' || s.mode === 'chakras'
                ? liveFreqHz
                : gridSlots[idx]?.freqHz ?? liveFreqHz;
            uniforms.uFreqs.value.set(slotF, 0, 0, 0);
            uniforms.uWeights.value.set(1, 0, 0, 0);
            uniforms.uBeatPulse.value = 0;
            uniforms.uSubEnergy.value = 0;
            uniforms.uMidEnergy.value = 0;
            uniforms.uHighEnergy.value = 0;
          }

          const allowM1 = s.speakerPosition !== 'center';
          if (plate) {
            const modal = computeChladniModalState(
              s.shape as 'chladni_circle' | 'chladni_square',
              [uniforms.uFreqs.value.x, uniforms.uFreqs.value.y, uniforms.uFreqs.value.z, uniforms.uFreqs.value.w],
              [uniforms.uWeights.value.x, uniforms.uWeights.value.y, uniforms.uWeights.value.z, uniforms.uWeights.value.w],
              20.0,
              allowM1
            );
            uniforms.uChladniModeIdx.value.set(...modal.modeIdx);
            uniforms.uChladniModeWeight.value.set(...modal.modeWeight);
            uniforms.uChladniModeM.value.set(...modal.modeM);
            uniforms.uChladniResonance.value = modal.resonance;
          } else {
            const spModal = computeSphereModalState(uniforms.uFreqs.value.x);
            uniforms.uSphereModeA.value.set(...spModal.modeA);
            uniforms.uSphereModeB.value.set(...spModal.modeB);
            uniforms.uSphereSliceMode.value = 0.0;
            uniforms.uSphereSliceOffset.value = 0.0;
          }

          if (useGridFbo) {
            const qSim = gridSims[idx];
            const qTex = qSim ? qSim.step(dt) : null;
            if (qTex) {
              uniforms.uSimPosTex.value = qTex;
              uniforms.uUseSimFbo.value = 1.0;
            } else {
              uniforms.uUseSimFbo.value = 0.0;
            }
          } else {
            uniforms.uUseSimFbo.value = 0.0;
          }

          syncInnerUniforms();
          renderer.render(scene, camera);
        }
      } else {
        prevIsGridSplit = false;
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, w, h);
        camera.aspect = w / Math.max(1, h);
        camera.updateProjectionMatrix();

        if (isMusicActive && musicFeat) {
          const musicGlide = s.musicAnalysisMode === 'raw' ? 9.5 : 5.2;
          if (focusBand !== null) {
            smoothedBandFreqs[focusBand] += (musicFeat.bandFreqs[focusBand] - smoothedBandFreqs[focusBand]) * Math.min(1, dt * musicGlide);
            const bf = smoothedBandFreqs[focusBand];
            const be = musicFeat.bandEnergies[focusBand];
            uniforms.uFreqs.value.set(bf, 0, 0, 0);
            uniforms.uWeights.value.set(1, 0, 0, 0);
            uniforms.uBeatPulse.value = focusBand === 0 ? Math.min(0.85, musicFeat.beatPulse * 0.55) : be * 0.65;
            uniforms.uSubEnergy.value = be;
            uniforms.uMidEnergy.value = be * 0.85;
            uniforms.uHighEnergy.value = be * (focusBand === 3 ? 0.95 : 0.45);
          } else if (plate) {
            // Flat Chladni / Water3D plate driven by unified smoothed pitch so uFreqs & eigenmodes never desync
            if (isWater3d) {
              smoothedWaterFreq += (musicFeat.dominantFreq - smoothedWaterFreq) * Math.min(1, dt * musicGlide);
              smoothedWaterPulse += (musicFeat.beatPulse - smoothedWaterPulse) * Math.min(1, dt * 7.5);
              uniforms.uFreqs.value.set(smoothedWaterFreq, smoothedWaterFreq * 1.5, 0, 0);
              uniforms.uWeights.value.set(1.0, 0.22 + musicFeat.midEnergy * 0.25, 0, 0);
              uniforms.uBeatPulse.value = Math.min(0.95, smoothedWaterPulse * 0.85);
            } else {
              smoothedMetalFreq += (musicFeat.dominantFreq - smoothedMetalFreq) * Math.min(1, dt * musicGlide);
              uniforms.uFreqs.value.set(smoothedMetalFreq, Math.max(smoothedMetalFreq * 1.5, musicFeat.harmonicFreq), 0, 0);
              uniforms.uWeights.value.set(1.0, 0.24 + musicFeat.midEnergy * 0.32, 0, 0);
              uniforms.uBeatPulse.value = Math.min(0.85, musicFeat.beatPulse * 0.55);
            }
            uniforms.uSubEnergy.value = musicFeat.subEnergy;
            uniforms.uMidEnergy.value = musicFeat.midEnergy;
            uniforms.uHighEnergy.value = musicFeat.highEnergy * 0.5;
          } else {
            // Smooth pitch tracking for coherent 3D 1-Orb standing cavity harmonics without violent flicker
            smoothedSphereFreq += (musicFeat.dominantFreq - smoothedSphereFreq) * Math.min(1, dt * musicGlide);
            uniforms.uFreqs.value.set(
              smoothedSphereFreq,
              musicFeat.harmonicFreq,
              musicFeat.bandFreqs[0],
              0
            );
            uniforms.uWeights.value.set(
              1.0,
              0.16 + musicFeat.midEnergy * 0.18,
              0.08 + musicFeat.subEnergy * 0.14,
              0.0
            );
            uniforms.uBeatPulse.value = Math.min(0.75, musicFeat.beatPulse * 0.50);
            uniforms.uSubEnergy.value = musicFeat.subEnergy;
            uniforms.uMidEnergy.value = musicFeat.midEnergy;
            uniforms.uHighEnergy.value = musicFeat.highEnergy * 0.75;
          }
          const musicRate = Math.abs(uniforms.uFreqs.value.x - prevLiveFreqHz) / Math.max(0.008, dt);
          prevLiveFreqHz = uniforms.uFreqs.value.x;
          const targetMusicSweep = Math.min(1.0, musicRate / 95.0);
          smoothedSweepRate += (targetMusicSweep - smoothedSweepRate) * Math.min(1, dt * 8.5);
          uniforms.uSweepRate.value = smoothedSweepRate;
        } else if (s.mode === 'chakras') {
          const { phase: breathWave } = getChakraBreathState(performance.now());
          const shimmerWave = 0.5 + 0.5 * Math.sin(t * 2.1);
          const ampDrive = s.soundOn ? 0.34 + 0.42 * breathWave : 0.16 + 0.18 * breathWave;
          uniforms.uFreqs.value.set(
            s.freqHz,
            s.chakraOm && s.soundOn ? 136.1 : 0,
            0,
            0
          );
          uniforms.uWeights.value.set(1.0, s.chakraOm && s.soundOn ? 0.14 : 0.0, 0, 0);
          uniforms.uBeatPulse.value = s.soundOn ? 0.16 + 0.22 * breathWave : 0.04;
          uniforms.uSubEnergy.value = ampDrive;
          uniforms.uMidEnergy.value = ampDrive * (0.72 + 0.28 * shimmerWave);
          uniforms.uHighEnergy.value = (s.soundOn ? 0.24 : 0.09) * shimmerWave;
        } else {
          const visualHz = plate ? liveFreqHz : mapSubAudibleToOctave(liveFreqHz).visualHz;
          const chordFreqs =
            s.mode === 'mysteries'
              ? [visualHz]
              : getChordFrequencies(visualHz, s.chord, s.scale, s.tuningHz);
          if (s.mode === 'mysteries') {
            uniforms.uFreqs.value.set(visualHz, 0, 0, 0);
            uniforms.uWeights.value.set(1, 0, 0, 0);
          } else if (focusBand !== null) {
            const focusSlots = getFreqGridSlots(
              visualHz,
              s.chord,
              s.scale,
              s.tuningHz,
              s.instrument,
              s.mode
            );
            const f = focusSlots[focusBand % 4]?.freqHz ?? liveFreqHz;
            uniforms.uFreqs.value.set(f, 0, 0, 0);
            uniforms.uWeights.value.set(1, 0, 0, 0);
          } else if (chordFreqs.length === 1) {
            const ov = getInstrumentVisualOvertones(chordFreqs[0] ?? liveFreqHz, s.instrument);
            uniforms.uFreqs.value.set(...ov.freqs);
            uniforms.uWeights.value.set(...ov.weights);
          } else {
            uniforms.uFreqs.value.set(
              chordFreqs[0] ?? liveFreqHz,
              chordFreqs[1] ?? 0,
              chordFreqs[2] ?? 0,
              chordFreqs[3] ?? 0
            );
            uniforms.uWeights.value.set(
              1,
              chordFreqs.length > 1 ? 0.72 : 0,
              chordFreqs.length > 2 ? 0.62 : 0,
              chordFreqs.length > 3 ? 0.52 : 0
            );
          }
          uniforms.uBeatPulse.value = 0;
          uniforms.uSubEnergy.value = 0;
          uniforms.uMidEnergy.value = 0;
          uniforms.uHighEnergy.value = 0;
        }

        // Drive 2D Chladni plates:
        // - Metal plates (Alluminio / Quadrata): pure Kirchhoff-Love / Rayleigh-Ritz standing eigenmodes (no 2D water-tank smear)
        // - Liquid plates (Fluido / Acqua 3D): real 256x256 Wave PDE ripples active in Freqs, Chakras, and Music on Med/High (off on Low)
        const isLiquidCircle = s.shape === 'chladni_circle' && s.plateMedium !== 'metal';
        const allowM1 = s.speakerPosition !== 'center';
        const useLiquidWave2d = isLiquidCircle && activeTier !== 'low' && focusBand === null;
        if (useLiquidWave2d) {
          if (!prevMusicPlateActive && plateWave2d && plateWave2d.supported) {
            plateWave2d.reset();
          }
          const pwSolver = ensurePlateWave2d();
          const plateSubsteps = activeTier === 'high' ? 8 : 5;
          if (hasMusicSrc && musicFeat && isMusicActive) {
            if (pwSolver && pwSolver.supported) {
              const pwTex = pwSolver.step(
                true,
                dt,
                t,
                musicFeat.subEnergy,
                musicFeat.midEnergy,
                musicFeat.highEnergy,
                musicFeat.beatPulse,
                musicFeat.dominantFreq * 0.5,
                musicFeat.dominantFreq,
                musicFeat.harmonicFreq,
                audioActiveVal,
                plateSubsteps,
                s.speakerPosition
              );
              if (pwTex) uniforms.uPlateWaveTex.value = pwTex;
            }
            const modal = computeChladniModalState(
              'chladni_circle',
              [musicFeat.dominantFreq, musicFeat.dominantFreq * 2.0, 0, 0],
              [1.0, 0.28 * musicFeat.midEnergy, 0, 0],
              28.0,
              allowM1
            );
            uniforms.uChladniModeIdx.value.set(...modal.modeIdx);
            uniforms.uChladniModeWeight.value.set(...modal.modeWeight);
            uniforms.uChladniModeM.value.set(...modal.modeM);
            uniforms.uChladniResonance.value = 1.0;
          } else {
            const plateDrive = s.mode === 'music' ? audioActiveVal : Math.max(audioActiveVal, 0.72);
            const melHz = uniforms.uFreqs.value.y > 20 ? uniforms.uFreqs.value.y : uniforms.uFreqs.value.x * 1.5;
            const highHz = uniforms.uFreqs.value.z > 20 ? uniforms.uFreqs.value.z : uniforms.uFreqs.value.x * 2.0;
            if (pwSolver && pwSolver.supported) {
              const pwTex = pwSolver.step(
                true,
                dt,
                t,
                uniforms.uSubEnergy.value,
                uniforms.uMidEnergy.value,
                uniforms.uHighEnergy.value,
                uniforms.uBeatPulse.value,
                uniforms.uFreqs.value.x,
                melHz,
                highHz,
                plateDrive,
                plateSubsteps,
                s.speakerPosition
              );
              if (pwTex) uniforms.uPlateWaveTex.value = pwTex;
            }
            const modal = computeChladniModalState(
              'chladni_circle',
              [uniforms.uFreqs.value.x, uniforms.uFreqs.value.y, 0, 0],
              [1, 0.35, 0, 0],
              20.0,
              allowM1
            );
            uniforms.uChladniModeIdx.value.set(...modal.modeIdx);
            uniforms.uChladniModeWeight.value.set(...modal.modeWeight);
            uniforms.uChladniModeM.value.set(...modal.modeM);
            uniforms.uChladniResonance.value = 1.0;
          }
          uniforms.uPlateWaveActive.value = Boolean(pwSolver?.supported) ? 1.0 : 0.0;
          prevMusicPlateActive = true;
        } else {
          uniforms.uPlateWaveActive.value = 0.0;
          prevMusicPlateActive = false;
          if (plate) {
            if (hasMusicSrc && musicFeat && isMusicActive) {
              const plateF = focusBand !== null ? uniforms.uFreqs.value.x : smoothedMetalFreq;
              const modal = computeChladniModalState(
                s.shape as 'chladni_circle' | 'chladni_square',
                [plateF, plateF * 2.0, 0, 0],
                [1.0, 0.24 * musicFeat.midEnergy, 0, 0],
                24.0,
                allowM1
              );
              uniforms.uChladniModeIdx.value.set(...modal.modeIdx);
              uniforms.uChladniModeWeight.value.set(...modal.modeWeight);
              uniforms.uChladniModeM.value.set(...modal.modeM);
              uniforms.uChladniResonance.value = Math.min(1.0, Math.max(0.70, modal.resonance * 0.45 + 0.50 + musicFeat.overallEnergy * 0.18));
            } else {
              const modal = computeChladniModalState(
                s.shape as 'chladni_circle' | 'chladni_square',
                [uniforms.uFreqs.value.x, uniforms.uFreqs.value.y, uniforms.uFreqs.value.z, uniforms.uFreqs.value.w],
                [uniforms.uWeights.value.x, uniforms.uWeights.value.y, uniforms.uWeights.value.z, uniforms.uWeights.value.w],
                20.0,
                allowM1
              );
              uniforms.uChladniModeIdx.value.set(...modal.modeIdx);
              uniforms.uChladniModeWeight.value.set(...modal.modeWeight);
              uniforms.uChladniModeM.value.set(...modal.modeM);
              uniforms.uChladniResonance.value = isLiquidCircle ? 1.0 : modal.resonance;
            }
          }
        }
        if (plate) {
          if (s.plateMedium !== prevPlateMedium) {
            forcePlateReseed = true;
          }
          prevPlateMedium = s.plateMedium;
        } else {
          const spModal = computeSphereModalState(uniforms.uFreqs.value.x);
          uniforms.uSphereModeA.value.set(...spModal.modeA);
          uniforms.uSphereModeB.value.set(...spModal.modeB);
          uniforms.uSphereSliceMode.value =
            s.shape === 'sphere'
              ? s.sphereSliceMode === 'half'
                ? 1.0
                : s.sphereSliceMode === 'slab'
                ? 2.0
                : 0.0
              : 0.0;
          uniforms.uSphereSliceOffset.value = s.sphereSliceOffset ?? 0.0;
        }
        if (s.mode === 'chakras' && s.chakraId !== prevChakraId) {
          forcePlateReseed = true;
          prevChakraId = s.chakraId;
        }

        const fdtdSolver = activeTier !== 'low' && focusBand === null && !plate ? ensureFdtd(s.shape) : null;
        if (fdtdSolver && fdtdSolver.supported) {
          const fdtdDrive = s.mode === 'music' ? audioActiveVal : Math.max(audioActiveVal, 0.72);
          uniforms.uSpeakerPos.value.copy(fdtdSolver.getSpeakerWorldPos(s.speakerPosition));
          const wTex = fdtdSolver.step(
            t,
            uniforms.uFreqs.value,
            uniforms.uWeights.value,
            uniforms.uBeatPulse.value,
            fdtdDrive,
            activeTier === 'high' ? 2 : 1,
            s.speakerPosition
          );
          if (wTex) {
            const lay = fdtdSolver.getLayout();
            uniforms.uWaveTex.value = wTex;
            uniforms.uWaveEnabled.value = 1.0;
            uniforms.uGridN.value = lay.gridN;
            uniforms.uTilesX.value = lay.tilesX;
            uniforms.uTilesY.value = lay.tilesY;
          } else {
            uniforms.uWaveEnabled.value = 0.0;
          }
        } else {
          uniforms.uWaveEnabled.value = 0.0;
        }

        const activeSim =
          activeTier !== 'low' && simHardwareSupported && !contextLost && !isWater3d
            ? ensureParticleSim()
            : null;
        const useSimNow = Boolean(activeSim && activeSim.supported);
        if (useSimNow && activeSim) {
          if ((!prevUseSim || focusBand !== prevFocusBand || forcePlateReseed) && latestSampledCount > 0) {
            activeSim.seedPositions(latestSampledPositions, latestSampledCount);
            simHasSeeded = true;
            forcePlateReseed = false;
          }
          const simSubsteps = activeTier === 'high' ? 3 : 2;
          const subDt = dt / simSubsteps;
          let simTex: THREE.Texture | null = null;
          for (let sStep = 0; sStep < simSubsteps; sStep++) {
            simTex = activeSim.step(subDt);
          }
          if (simTex) {
            uniforms.uSimPosTex.value = simTex;
            uniforms.uUseSimFbo.value = 1.0;
          } else {
            uniforms.uUseSimFbo.value = 0.0;
          }
        } else {
          uniforms.uUseSimFbo.value = 0.0;
        }
        prevUseSim = useSimNow;
        prevFocusBand = focusBand;

        syncInnerUniforms();
        renderer.render(scene, camera);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      if (resetCameraRefProp.current?.current === doResetCameraDrag) {
        resetCameraRefProp.current.current = null;
      }
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('wheel', onWheel);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (engineRefs.current.points) engineRefs.current.points.geometry.dispose();
      if (engineRefs.current.innerOrbPoints) engineRefs.current.innerOrbPoints.geometry.dispose();
      if (engineRefs.current.wireframe) engineRefs.current.wireframe.geometry.dispose();
      if (engineRefs.current.accentWireframe) engineRefs.current.accentWireframe.geometry.dispose();
      simParticleMats.forEach((m) => m.dispose());
      simParticleMats.clear();
      lowParticleMats.forEach((m) => m.dispose());
      lowParticleMats.clear();
      innerOrbMat.dispose();
      wireMat.dispose();
      accentWireMat.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      waterRimGeo.dispose();
      waterRimMat.dispose();
      fdtd?.dispose();
      plateWave2d?.dispose();
      for (let i = 1; i < gridSims.length; i++) {
        gridSims[i]?.dispose();
        gridSims[i] = null;
      }
      particleSim?.dispose();
      dummyWaveTex.dispose();
      dummySdfTex.dispose();
      if (activeCustomSdfTex) activeCustomSdfTex.dispose();
      renderer.dispose();
    };
  }, [audioEngine, canvasRefOut, retryNonce]);

  useEffect(() => {
    const count = GRAINS_COUNT_MAP[state.grains];
    engineRefs.current.rebuildGeometry?.(state.shape, count, customGlbData);
  }, [state.shape, state.grains, customGlbData]);

  useEffect(() => {
    engineRefs.current.resetCameraDrag?.();
  }, [state.angle]);

  const isEn = state.language === 'en';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: '#000000',
        visibility: state.mode === 'tools' ? 'hidden' : 'visible',
        pointerEvents: state.mode === 'tools' ? 'none' : 'auto',
        cursor: state.locked ? 'default' : draggingCursor ? 'grabbing' : 'grab',
      }}
    >
      <div
        ref={containerRef}
        style={{
          position: 'absolute',
          inset: 0,
        }}
      />
      {webglError && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            background: 'rgba(0, 0, 0, 0.88)',
            color: '#ffffff',
          }}
        >
          <div
            className="glass-panel"
            style={{
              maxWidth: 440,
              padding: 20,
              border: '1px solid rgba(245, 158, 11, 0.45)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            <div className="font-serif-display" style={{ fontSize: 19, color: '#fbbf24' }}>
              {isEn
                ? webglError === 'context_lost'
                  ? 'GPU Context Lost (WebGL paused)'
                  : 'WebGL / GPU Disabled by Browser'
                : webglError === 'context_lost'
                ? 'Contesto GPU perso (WebGL interrotto)'
                : 'WebGL / GPU disabilitato dal browser'}
            </div>
            <div style={{ color: 'rgba(255,255,255,0.82)', fontSize: 12 }}>
              {isEn
                ? 'Your browser blocked or reset the 3D GPU process (for example Brave "GPU crash limit reached" or disabled Hardware Acceleration).'
                : 'Il browser ha bloccato o riavviato il processo GPU 3D (es. su Brave "GPU crash limit reached" oppure accelerazione hardware disattivata).'}
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>
              <li>
                {isEn
                  ? 'Close ALL Brave / browser windows and reopen.'
                  : 'Chiudi TUTTE le finestre di Brave / browser e riapri.'}
              </li>
              <li>
                {isEn
                  ? 'Check Settings → System → Use graphics acceleration when available.'
                  : 'Controlla Impostazioni → Sistema → Usa accelerazione grafica.'}
              </li>
            </ul>
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                className="option-chip active"
                onClick={() => setRetryNonce((n) => n + 1)}
              >
                {isEn ? 'Retry 3D Engine' : 'Riprova Motore 3D'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
