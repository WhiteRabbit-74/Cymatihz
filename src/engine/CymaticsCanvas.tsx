import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CymaticsAudioEngine } from '../audio/audioEngine';
import { getChordFrequencies, getInstrumentVisualOvertones } from '../audio/musicTheory';
import {
  CameraAngle,
  ContainerShape,
  CymaticsState,
  GRAINS_COUNT_MAP,
  MirrorMode,
  MusicFeatures,
} from '../types/cymatics';
import { CYMATICS_FRAGMENT_SHADER, CYMATICS_VERTEX_SHADER } from './cymaticsShaders';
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
  onMusicFeatures?: (features: MusicFeatures) => void;
  onPointerFreqChange?: (freqHz: number) => void;
  canvasRefOut?: React.MutableRefObject<HTMLCanvasElement | null>;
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

function getCameraAngleSpherical(
  angle: CameraAngle,
  shape: ContainerShape
): { theta: number; phi: number; dist: number } {
  const defaultDist = shape === 'giza_plateau' ? 3.85 : 2.95;
  switch (angle) {
    case 'symmetrical':
      return { theta: 0, phi: Math.PI * 0.5, dist: defaultDist };
    case 'front':
      return { theta: Math.PI * 0.25, phi: Math.PI * 0.48, dist: defaultDist };
    case 'above':
      return { theta: 0.0001, phi: 0.012, dist: defaultDist + 0.15 };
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
  onMusicFeatures,
  onPointerFreqChange,
  canvasRefOut,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [draggingCursor, setDraggingCursor] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;

  const customGlbRef = useRef(customGlbData);
  customGlbRef.current = customGlbData;

  const onMusicFeaturesRef = useRef(onMusicFeatures);
  onMusicFeaturesRef.current = onMusicFeatures;

  const onPointerFreqChangeRef = useRef(onPointerFreqChange);
  onPointerFreqChangeRef.current = onPointerFreqChange;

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

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
    };

    const particleMat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: CYMATICS_VERTEX_SHADER,
      fragmentShader: CYMATICS_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const innerOrbMat = new THREE.ShaderMaterial({
      uniforms: innerOrbUniforms,
      vertexShader: CYMATICS_VERTEX_SHADER,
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

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(sampled.positions, 3));
      geom.setAttribute('aAccent', new THREE.BufferAttribute(sampled.accentWeights, 1));
      const points = new THREE.Points(geom, particleMat);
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
        const minLog = Math.log2(40);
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

    const syncInnerUniforms = () => {
      innerOrbUniforms.uTime.value = uniforms.uTime.value;
      innerOrbUniforms.uFreqs.value.copy(uniforms.uFreqs.value);
      innerOrbUniforms.uWeights.value.copy(uniforms.uWeights.value);
      innerOrbUniforms.uMirror.value = uniforms.uMirror.value;
      innerOrbUniforms.uBeatPulse.value = uniforms.uBeatPulse.value;
      innerOrbUniforms.uSubEnergy.value = uniforms.uSubEnergy.value;
      innerOrbUniforms.uMidEnergy.value = uniforms.uMidEnergy.value;
      innerOrbUniforms.uHighEnergy.value = uniforms.uHighEnergy.value;
    };

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const s = stateRef.current;

      zoomOffset += (targetZoomOffset - zoomOffset) * 0.12;

      uniforms.uTime.value = t;
      uniforms.uMirror.value = MIRROR_TO_INDEX[s.mirror];
      uniforms.uShapeType.value = SHAPE_TO_INDEX[s.shape];

      const level2 = isLevel2Structure(s.shape);
      const plate = isChladniPlate(s.shape);
      if (engineRefs.current.wireframe) {
        engineRefs.current.wireframe.visible = s.showWireframe || level2 || plate;
        wireMat.opacity = level2 ? 0.24 : plate ? 0.22 : 0.12;
      }
      if (engineRefs.current.accentWireframe) {
        engineRefs.current.accentWireframe.visible = level2;
      }
      if (engineRefs.current.innerOrbPoints) {
        engineRefs.current.innerOrbPoints.visible = level2 && s.innerOrbInsideShapes;
      }

      const baseCam = getCameraAngleSpherical(s.angle, s.shape);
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
      if (s.mode === 'music') {
        musicFeat = audioEngine.sampleMusicFeatures(s.musicAnalysisMode, s.musicSensitivity);
        musicEmitTimer += dt;
        if (musicEmitTimer > 0.075 && onMusicFeaturesRef.current) {
          musicEmitTimer = 0;
          onMusicFeaturesRef.current(musicFeat);
        }
      }

      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const isMusicActive = s.mode === 'music' && musicFeat?.active;

      if (s.chordLayout === 'grid') {
        renderer.setScissorTest(true);
        renderer.setClearColor(0x000000, 1);
        renderer.clear();

        const halfW = Math.floor(w / 2);
        const halfH = Math.floor(h / 2);
        const chordFreqs = getChordFrequencies(s.freqHz, s.chord, s.scale, s.tuningHz);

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
            uniforms.uBeatPulse.value = idx === 0 ? musicFeat.beatPulse * 1.4 : bandE * 0.45;
            uniforms.uSubEnergy.value = bandE;
            uniforms.uMidEnergy.value = bandE * 0.6;
            uniforms.uHighEnergy.value = idx === 3 ? bandE : 0;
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

          syncInnerUniforms();
          renderer.render(scene, camera);
        }
      } else {
        renderer.setScissorTest(false);
        let vx = 0;
        let vy = 0;
        let vw = w;
        let vh = h;
        if (s.framing === 'square') {
          const side = Math.min(w, h);
          vx = Math.floor((w - side) / 2);
          vy = Math.floor((h - side) / 2);
          vw = side;
          vh = side;
          renderer.setScissorTest(true);
          renderer.setClearColor(0x000000, 1);
          renderer.clear();
          renderer.setScissor(vx, vy, vw, vh);
        }
        renderer.setViewport(vx, vy, vw, vh);
        camera.aspect = vw / Math.max(1, vh);
        camera.updateProjectionMatrix();

        if (isMusicActive && musicFeat) {
          uniforms.uFreqs.value.set(
            musicFeat.dominantFreq,
            musicFeat.harmonicFreq,
            musicFeat.bandFreqs[0],
            musicFeat.bandFreqs[3]
          );
          uniforms.uWeights.value.set(
            1.0,
            0.35 + musicFeat.midEnergy * 0.55,
            0.25 + musicFeat.subEnergy * 0.45,
            0.12 + musicFeat.highEnergy * 0.35
          );
          uniforms.uBeatPulse.value = musicFeat.beatPulse;
          uniforms.uSubEnergy.value = musicFeat.subEnergy;
          uniforms.uMidEnergy.value = musicFeat.midEnergy;
          uniforms.uHighEnergy.value = musicFeat.highEnergy;
        } else {
          const chordFreqs = getChordFrequencies(s.freqHz, s.chord, s.scale, s.tuningHz);
          if (chordFreqs.length === 1) {
            const ov = getInstrumentVisualOvertones(chordFreqs[0] ?? s.freqHz, s.instrument);
            uniforms.uFreqs.value.set(...ov.freqs);
            uniforms.uWeights.value.set(...ov.weights);
          } else {
            uniforms.uFreqs.value.set(
              chordFreqs[0] ?? s.freqHz,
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

        syncInnerUniforms();
        renderer.render(scene, camera);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (engineRefs.current.points) engineRefs.current.points.geometry.dispose();
      if (engineRefs.current.innerOrbPoints) engineRefs.current.innerOrbPoints.geometry.dispose();
      if (engineRefs.current.wireframe) engineRefs.current.wireframe.geometry.dispose();
      if (engineRefs.current.accentWireframe) engineRefs.current.accentWireframe.geometry.dispose();
      particleMat.dispose();
      innerOrbMat.dispose();
      wireMat.dispose();
      accentWireMat.dispose();
      renderer.dispose();
    };
  }, [audioEngine, canvasRefOut]);

  useEffect(() => {
    const count = GRAINS_COUNT_MAP[state.grains];
    engineRefs.current.rebuildGeometry?.(state.shape, count, customGlbData);
  }, [state.shape, state.grains, customGlbData]);

  useEffect(() => {
    engineRefs.current.resetCameraDrag?.();
  }, [state.angle]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        inset: 0,
        background: '#000000',
        cursor: state.locked ? 'default' : draggingCursor ? 'grabbing' : 'grab',
      }}
    />
  );
};
