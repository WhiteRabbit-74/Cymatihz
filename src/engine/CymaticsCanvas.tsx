import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CymaticsAudioEngine } from '../audio/audioEngine';
import { getChordFrequencies, getInstrumentVisualOvertones } from '../audio/musicTheory';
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
    let pendingCustomVoxelMask: Uint8Array | null = null;
    let contextLost = false;

    const getDprCap = (tier: Exclude<QualityPreset, 'auto'>) => {
      const native = window.devicePixelRatio || 1;
      if (tier === 'low') return Math.min(native, 1.0);
      if (tier === 'medium') return Math.min(native, 1.25);
      return Math.min(native, 1.6);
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
    };

    let latestSampledPositions: ArrayLike<number> = [];
    let latestSampledCount = 0;
    let prevUseSim = false;
    let prevFocusBand: number | null = null;
    let prevPlateMedium = stateRef.current.plateMedium;
    let prevChakraId = stateRef.current.chakraId;
    let forcePlateReseed = false;
    let lastPlateReseedFreq = stateRef.current.freqHz;
    let simHasSeeded = false;
    let smoothedMetalFreq = 180;

    const ensureFdtd = (shape: ContainerShape): WaveFieldFdtd | null => {
      if (!fboHardwareSupported || contextLost) return null;
      if (!fdtd) {
        fdtd = new WaveFieldFdtd(renderer, activeTier === 'high' ? 48 : 32);
        if (pendingCustomVoxelMask) fdtd.setCustomVoxelMask(pendingCustomVoxelMask);
        fdtd.rebuildWallMask(shape);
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

    const simParticleMat = new THREE.ShaderMaterial({
      defines: { USE_SIM_FBO: 1 },
      uniforms,
      vertexShader: CYMATICS_VERTEX_SHADER,
      fragmentShader: CYMATICS_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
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
      simFlag === 1 ? simParticleMat : getLowParticleMat(shapeIdx);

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
          : buildContainerSamples(shape === 'custom_glb' ? 'sphere' : shape, count);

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
        if (fdtd) fdtd.setCustomVoxelMask(pendingCustomVoxelMask);
      } else {
        uniforms.uCustomSdfTex.value = dummySdfTex;
        uniforms.uHasCustomSdf.value = 0.0;
        pendingCustomVoxelMask = null;
        if (fdtd) fdtd.setCustomVoxelMask(null);
      }

      const simSide = particleSim
        ? particleSim.seedPositions(sampled.positions, count)
        : Math.max(8, Math.ceil(Math.sqrt(count)));
      simHasSeeded = Boolean(particleSim);
      latestSampledPositions = sampled.positions;
      latestSampledCount = count;

      const simUvs = new Float32Array(count * 2);
      for (let i = 0; i < count; i++) {
        simUvs[i * 2] = ((i % simSide) + 0.5) / simSide;
        simUvs[i * 2 + 1] = (Math.floor(i / simSide) + 0.5) / simSide;
      }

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

    engineRefs.current.resetCameraDrag = () => {
      dragOffsetTheta = 0;
      dragOffsetPhi = 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (stateRef.current.locked) return;
      isDragging = true;
      setDraggingCursor(true);
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (stateRef.current.locked || !isDragging) return;
      const w = container.clientWidth || window.innerWidth;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      dragOffsetTheta -= dx * 0.006;
      dragOffsetPhi = Math.max(-1.45, Math.min(1.45, dragOffsetPhi - dy * 0.006));

      if (stateRef.current.mode === 'freqs' && e.shiftKey && onPointerFreqChangeRef.current) {
        const minLog = Math.log2(20);
        const maxLog = Math.log2(1200);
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
      if (stateRef.current.locked) return;
      targetZoomOffset = Math.max(-1.7, Math.min(8.5, targetZoomOffset + e.deltaY * 0.0028));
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
    };

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const s = stateRef.current;
      if (s.mode === 'tools') {
        clock.getDelta();
        return;
      }
      const rawDelta = clock.getDelta();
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
          fdtd.rebuildWallMask(s.shape);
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
      const desiredSimFlag = activeTier !== 'low' && simHardwareSupported && !contextLost && !isWater3d ? 1 : 0;
      const desiredMat = getTargetParticleMat(desiredSimFlag, activeShapeIdx);
      if (engineRefs.current.points && engineRefs.current.points.material !== desiredMat) {
        engineRefs.current.points.material = desiredMat;
      }
      particleSim?.setActiveShape(activeShapeIdx);
      uniforms.uPlateMedium.value = s.plateMedium === 'metal' ? 0.0 : 1.0;
      uniforms.uColorTheme.value = COLOR_THEME_TO_INDEX[s.colorTheme] ?? 0;
      try {
        uniforms.uColor.value.set(s.particleColor || '#ffffff');
      } catch {
        uniforms.uColor.value.set('#ffffff');
      }

      waterMesh.visible = isWater3d;
      waterRimMesh.visible = isWater3d;
      if (engineRefs.current.points) {
        engineRefs.current.points.visible = !isWater3d;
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
      const audioActiveVal =
        isMusicActive ||
        (s.soundOn && s.mode !== 'music') ||
        isSweepingRef.current ||
        impulseOngoing
          ? 1.0
          : s.mode === 'chakras'
          ? 0.35
          : 0.0;
      uniforms.uAudioActive.value = audioActiveVal;

      const focusBand =
        s.chordLayout === 'grid' && typeof s.gridFocusBand === 'number' ? s.gridFocusBand : null;
      const liveFreqHz =
        isSweepingRef.current && sweepFreqPropRef.current ? sweepFreqPropRef.current.current : s.freqHz;

      if (s.chordLayout === 'grid' && focusBand === null) {
        // Keep each 2x2 Grid quadrant strictly independent (no cross-bleed from Melody's FDTD/FBO tank)
        uniforms.uWaveEnabled.value = 0.0;
        uniforms.uPlateWaveActive.value = 0.0;
        uniforms.uUseSimFbo.value = 0.0;
        prevUseSim = false;
        prevFocusBand = null;
        prevMusicPlateActive = false;

        renderer.setScissorTest(true);
        renderer.setClearColor(0x000000, 1);
        renderer.clear();

        const halfW = Math.floor(w / 2);
        const halfH = Math.floor(h / 2);
        const chordFreqs =
          s.mode === 'mysteries' || s.mode === 'chakras'
            ? [liveFreqHz]
            : getChordFrequencies(liveFreqHz, s.chord, s.scale, s.tuningHz);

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
            const bandF = musicFeat.bandFreqs[idx];
            const bandE = musicFeat.bandEnergies[idx];
            uniforms.uFreqs.value.set(bandF, 0, 0, 0);
            uniforms.uWeights.value.set(1, 0, 0, 0);
            uniforms.uBeatPulse.value = idx === 0 ? musicFeat.beatPulse * 1.15 : bandE * 0.72;
            uniforms.uSubEnergy.value = bandE;
            uniforms.uMidEnergy.value = bandE * 0.85;
            uniforms.uHighEnergy.value = bandE * (idx === 3 ? 0.95 : 0.45);
          } else {
            const f = chordFreqs[idx % chordFreqs.length];
            if (chordFreqs.length === 1) {
              const ov = getInstrumentVisualOvertones(f, s.instrument);
              uniforms.uFreqs.value.set(...ov.freqs);
              uniforms.uWeights.value.set(...ov.weights);
            } else {
              uniforms.uFreqs.value.set(f, 0, 0, 0);
              uniforms.uWeights.value.set(1, 0, 0, 0);
            }
            uniforms.uBeatPulse.value = 0;
            uniforms.uSubEnergy.value = 0;
            uniforms.uMidEnergy.value = 0;
            uniforms.uHighEnergy.value = 0;
          }

          if (plate) {
            const modal = computeChladniModalState(
              s.shape as 'chladni_circle' | 'chladni_square',
              [uniforms.uFreqs.value.x, uniforms.uFreqs.value.y, uniforms.uFreqs.value.z, uniforms.uFreqs.value.w],
              [uniforms.uWeights.value.x, uniforms.uWeights.value.y, uniforms.uWeights.value.z, uniforms.uWeights.value.w]
            );
            uniforms.uChladniModeIdx.value.set(...modal.modeIdx);
            uniforms.uChladniModeWeight.value.set(...modal.modeWeight);
            uniforms.uChladniModeM.value.set(...modal.modeM);
            uniforms.uChladniResonance.value = modal.resonance;
          } else {
            const spModal = computeSphereModalState(uniforms.uFreqs.value.x);
            uniforms.uSphereModeA.value.set(...spModal.modeA);
            uniforms.uSphereModeB.value.set(...spModal.modeB);
          }

          syncInnerUniforms();
          renderer.render(scene, camera);
        }
      } else {
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, w, h);
        camera.aspect = w / Math.max(1, h);
        camera.updateProjectionMatrix();

        if (isMusicActive && musicFeat) {
          if (focusBand !== null) {
            const bf = musicFeat.bandFreqs[focusBand];
            const be = musicFeat.bandEnergies[focusBand];
            uniforms.uFreqs.value.set(bf, 0, 0, 0);
            uniforms.uWeights.value.set(1, 0, 0, 0);
            uniforms.uBeatPulse.value = focusBand === 0 ? musicFeat.beatPulse * 1.18 : be * 0.82;
            uniforms.uSubEnergy.value = be;
            uniforms.uMidEnergy.value = be * 0.85;
            uniforms.uHighEnergy.value = be * (focusBand === 3 ? 0.95 : 0.45);
          } else if (plate) {
            // Flat Chladni plate driven coherently from center transducer (dominant + 1st harmonic) so patterns expand crisply instead of smearing 4 uncorrelated bands
            uniforms.uFreqs.value.set(musicFeat.dominantFreq, musicFeat.harmonicFreq, 0, 0);
            uniforms.uWeights.value.set(1.0, 0.25 + musicFeat.midEnergy * 0.35, 0, 0);
            uniforms.uBeatPulse.value = musicFeat.beatPulse;
            uniforms.uSubEnergy.value = musicFeat.subEnergy;
            uniforms.uMidEnergy.value = musicFeat.midEnergy;
            uniforms.uHighEnergy.value = musicFeat.highEnergy * 0.5;
          } else {
            // Keep 3D 1-Orb shapes coherent around the tracked dominant frequency + harmonic & sub anchor
            const highSpark = musicFeat.highEnergy > 0.35 ? (musicFeat.highEnergy - 0.35) * 0.28 : 0.0;
            uniforms.uFreqs.value.set(
              musicFeat.dominantFreq,
              musicFeat.harmonicFreq,
              musicFeat.bandFreqs[0],
              musicFeat.bandFreqs[3]
            );
            uniforms.uWeights.value.set(
              1.0,
              0.20 + musicFeat.midEnergy * 0.26,
              0.12 + musicFeat.subEnergy * 0.24,
              highSpark
            );
            uniforms.uBeatPulse.value = musicFeat.beatPulse;
            uniforms.uSubEnergy.value = musicFeat.subEnergy;
            uniforms.uMidEnergy.value = musicFeat.midEnergy;
            uniforms.uHighEnergy.value = musicFeat.highEnergy;
          }
        } else if (s.mode === 'chakras') {
          const breathWave = 0.5 - 0.5 * Math.cos(t * 0.628318);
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
          const chordFreqs =
            s.mode === 'mysteries'
              ? [liveFreqHz]
              : getChordFrequencies(liveFreqHz, s.chord, s.scale, s.tuningHz);
          if (focusBand !== null) {
            const f = chordFreqs[focusBand % chordFreqs.length] ?? liveFreqHz;
            if (chordFreqs.length === 1) {
              const ov = getInstrumentVisualOvertones(f, s.instrument);
              uniforms.uFreqs.value.set(...ov.freqs);
              uniforms.uWeights.value.set(...ov.weights);
            } else {
              uniforms.uFreqs.value.set(f, 0, 0, 0);
              uniforms.uWeights.value.set(1, 0, 0, 0);
            }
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
        // - Liquid plates (Fluido / Acqua 3D): coupled with 256x256 2D Wave PDE ripples in Music/Chakras
        const isLiquidCircle = s.shape === 'chladni_circle' && s.plateMedium !== 'metal';
        const useMusicWave2d = isLiquidCircle && (s.mode === 'music' || isMusicActive || s.mode === 'chakras');
        if (useMusicWave2d) {
          if ((!prevMusicPlateActive || (!hasMusicSrc && s.mode !== 'chakras')) && plateWave2d && plateWave2d.supported) {
            plateWave2d.reset();
          }
          if (hasMusicSrc && musicFeat && isMusicActive) {
            const pwSolver = ensurePlateWave2d();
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
                audioActiveVal
              );
              if (pwTex) uniforms.uPlateWaveTex.value = pwTex;
            }
            const modal = computeChladniModalState(
              'chladni_circle',
              [musicFeat.dominantFreq, musicFeat.dominantFreq * 2.0, 0, 0],
              [1.0, 0.28 * musicFeat.midEnergy, 0, 0],
              28.0
            );
            uniforms.uChladniModeIdx.value.set(...modal.modeIdx);
            uniforms.uChladniModeWeight.value.set(...modal.modeWeight);
            uniforms.uChladniModeM.value.set(...modal.modeM);
            uniforms.uChladniResonance.value = 1.0;
          } else {
            if (s.mode === 'chakras') {
              const pwSolver = ensurePlateWave2d();
              if (pwSolver && pwSolver.supported) {
                const pwTex = pwSolver.step(
                  true,
                  dt,
                  t,
                  uniforms.uSubEnergy.value,
                  uniforms.uMidEnergy.value,
                  uniforms.uHighEnergy.value,
                  uniforms.uBeatPulse.value,
                  liveFreqHz * 0.5,
                  liveFreqHz,
                  liveFreqHz * 2.0,
                  audioActiveVal
                );
                if (pwTex) uniforms.uPlateWaveTex.value = pwTex;
              }
            }
            const modal = computeChladniModalState(
              'chladni_circle',
              [uniforms.uFreqs.value.x, uniforms.uFreqs.value.y, 0, 0],
              [1, 0.35, 0, 0]
            );
            uniforms.uChladniModeIdx.value.set(...modal.modeIdx);
            uniforms.uChladniModeWeight.value.set(...modal.modeWeight);
            uniforms.uChladniModeM.value.set(...modal.modeM);
            uniforms.uChladniResonance.value = 1.0;
          }
          uniforms.uPlateWaveActive.value =
            (hasMusicSrc || s.mode === 'chakras') && Boolean(plateWave2d?.supported) ? 1.0 : 0.0;
          prevMusicPlateActive = true;
        } else {
          uniforms.uPlateWaveActive.value = 0.0;
          prevMusicPlateActive = false;
          if (plate) {
            if (hasMusicSrc && musicFeat && isMusicActive) {
              smoothedMetalFreq += (musicFeat.dominantFreq - smoothedMetalFreq) * Math.min(1, dt * 4.5);
              const modal = computeChladniModalState(
                s.shape as 'chladni_circle' | 'chladni_square',
                [smoothedMetalFreq, smoothedMetalFreq * 2.0, 0, 0],
                [1.0, 0.24 * musicFeat.midEnergy, 0, 0],
                28.0
              );
              uniforms.uChladniModeIdx.value.set(...modal.modeIdx);
              uniforms.uChladniModeWeight.value.set(...modal.modeWeight);
              uniforms.uChladniModeM.value.set(...modal.modeM);
              uniforms.uChladniResonance.value = Math.min(1.0, 0.84 + musicFeat.overallEnergy * 0.20);
            } else {
              const modal = computeChladniModalState(
                s.shape as 'chladni_circle' | 'chladni_square',
                [uniforms.uFreqs.value.x, uniforms.uFreqs.value.y, uniforms.uFreqs.value.z, uniforms.uFreqs.value.w],
                [uniforms.uWeights.value.x, uniforms.uWeights.value.y, uniforms.uWeights.value.z, uniforms.uWeights.value.w]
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
          if (
            !isMusicActive &&
            s.mode !== 'music' &&
            !isSweepingRef.current &&
            Math.abs(liveFreqHz - lastPlateReseedFreq) > 10.0
          ) {
            forcePlateReseed = true;
          }
          lastPlateReseedFreq = liveFreqHz;
          prevPlateMedium = s.plateMedium;
        } else {
          lastPlateReseedFreq = liveFreqHz;
          const spModal = computeSphereModalState(uniforms.uFreqs.value.x);
          uniforms.uSphereModeA.value.set(...spModal.modeA);
          uniforms.uSphereModeB.value.set(...spModal.modeB);
        }
        if (s.mode === 'chakras' && s.chakraId !== prevChakraId) {
          forcePlateReseed = true;
          prevChakraId = s.chakraId;
        }

        const fdtdSolver = activeTier !== 'low' && focusBand === null && !plate ? ensureFdtd(s.shape) : null;
        if (fdtdSolver && fdtdSolver.supported) {
          const wTex = fdtdSolver.step(
            t,
            uniforms.uFreqs.value,
            uniforms.uWeights.value,
            uniforms.uBeatPulse.value,
            audioActiveVal,
            activeTier === 'high' ? 2 : 1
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

    let prewarmCancelled = false;
    const prewarmTimer = window.setTimeout(() => {
      if (prewarmCancelled || contextLost) return;
      const batch1: ContainerShape[] = ['pyramid', 'chladni_circle', 'chladni_square', 'cheops'];
      const batch2: ContainerShape[] = ['khafre_malanga', 'cube', 'torus', 'hypogeum'];
      void (async () => {
        const compileFn = (
          renderer as unknown as {
            compileAsync?: (obj: THREE.Object3D, cam: THREE.Camera) => Promise<THREE.Object3D>;
          }
        ).compileAsync;
        const sim =
          stateRef.current.quality !== 'low' && simHardwareSupported
            ? particleSim ?? ensureParticleSim()
            : null;
        if (sim && sim.supported) {
          await Promise.all(batch1.map((sh) => sim.prewarmShape(SHAPE_TO_INDEX[sh])));
          if (prewarmCancelled || contextLost) return;
          await Promise.all(batch2.map((sh) => sim.prewarmShape(SHAPE_TO_INDEX[sh])));
        }
        if (prewarmCancelled || contextLost || typeof compileFn !== 'function') return;
        const lowPromises: Array<Promise<unknown>> = [];
        const tmpGeoms: THREE.BufferGeometry[] = [];
        for (const sh of [...batch1, ...batch2]) {
          const idx = SHAPE_TO_INDEX[sh];
          const tmpGeom = new THREE.BufferGeometry();
          tmpGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
          tmpGeom.setAttribute('aAccent', new THREE.BufferAttribute(new Float32Array([0]), 1));
          tmpGeom.setAttribute('aSimUv', new THREE.BufferAttribute(new Float32Array([0.5, 0.5]), 2));
          tmpGeoms.push(tmpGeom);
          const tmpScene = new THREE.Scene();
          tmpScene.add(new THREE.Points(tmpGeom, getLowParticleMat(idx)));
          lowPromises.push(compileFn.call(renderer, tmpScene, camera));
        }
        try {
          await Promise.all(lowPromises);
        } finally {
          tmpGeoms.forEach((g) => g.dispose());
        }
      })();
    }, 150);

    return () => {
      prewarmCancelled = true;
      window.clearTimeout(prewarmTimer);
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
      simParticleMat.dispose();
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
