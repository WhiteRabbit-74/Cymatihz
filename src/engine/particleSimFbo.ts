import * as THREE from 'three';
import { CYMATICS_FIELD_GLSL } from './cymaticsShaders';
import { probeFloatRenderTargetType, verifyRenderTargetComplete } from './fboGuard';

const QUAD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const SEED_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uSeedTex;
  varying vec2 vUv;
  void main() {
    gl_FragColor = texture2D(uSeedTex, vUv);
  }
`;

const DENSITY_VERT = /* glsl */ `
  attribute vec2 aSimUv;
  uniform sampler2D uPosTex;
  uniform int uProjPlane;

  void main() {
    vec3 p = texture2D(uPosTex, aSimUv).xyz;
    vec2 ndc = uProjPlane == 0 ? p.xz : (uProjPlane == 1 ? p.xy : p.zy);
    gl_Position = vec4(clamp(ndc, vec2(-1.02), vec2(1.02)), 0.0, 1.0);
    gl_PointSize = 6.0;
  }
`;

const DENSITY_FRAG = /* glsl */ `
  precision highp float;
  uniform int uProjPlane;
  uniform float uDensityWeight;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r2 = dot(c, c) * 4.0;
    float edgeMask = 1.0 - smoothstep(0.45, 0.98, r2);
    float falloff = exp(-r2 * 2.2) * edgeMask;
    float w = uDensityWeight * falloff;
    vec3 mask = uProjPlane == 0
      ? vec3(1.0, 0.0, 0.0)
      : (uProjPlane == 1 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0));
    gl_FragColor = vec4(mask * w, 1.0);
  }
`;

const VEL_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uPosTex;
  uniform sampler2D uVelTex;
  uniform sampler2D uSeedPosTex;
  uniform sampler2D uDensityTex;
  uniform float uDt;
  varying vec2 vUv;

  ${CYMATICS_FIELD_GLSL}

  vec3 hash33(vec3 p3) {
    p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yxz + 33.33);
    return fract((p3.xxy + p3.yxx) * p3.zyx);
  }

  void main() {
    vec4 posSample = texture2D(uPosTex, vUv);
    vec4 velSample = texture2D(uVelTex, vUv);
    vec3 seedPos = texture2D(uSeedPosTex, vUv).xyz;
    vec3 p = posSample.xyz;
    vec3 v = velSample.xyz;

    bool isFlatPlate = (uShapeType == 7 || uShapeType == 8);
    bool inNarrowShaft =
      (uShapeType == 5 && p.y < -0.60) ||
      (uShapeType == 10 && p.y < -0.58) ||
      (uShapeType == 19 && p.y < -0.35 && p.y > -0.92);

    float eps = 0.018;
    float w0 = combinedWave(p);
    vec3 grad = vec3(0.0);
    if (isFlatPlate) {
      float wBase = combinedWaveAnalytic(p);
      grad.x = (combinedWaveAnalytic(p + vec3(eps, 0.0, 0.0)) - wBase) / eps;
      grad.z = (combinedWaveAnalytic(p + vec3(0.0, 0.0, eps)) - wBase) / eps;
    } else {
      grad.x = (combinedWave(p + vec3(eps, 0.0, 0.0)) - w0) / eps;
      grad.y = (combinedWave(p + vec3(0.0, eps, 0.0)) - w0) / eps;
      grad.z = (combinedWave(p + vec3(0.0, 0.0, eps)) - w0) / eps;
    }

    if (inNarrowShaft) {
      grad.xz *= 0.22;
    }

    float gLen = length(grad) + 0.0001;
    vec3 boundedDir = grad / max(gLen, 0.75);
    vec3 stepDir = grad / gLen;

    // Acoustic radiation force driving grains onto standing-wave nodes
    float absW = abs(w0);
    bool isMetalPlate = isFlatPlate && uPlateMedium < 0.5;
    float deadBand = isMetalPlate ? 0.014 : (isFlatPlate ? 0.028 : 0.015);
    float nodeErr = sign(w0) * max(0.0, absW - deadBand);
    float clampedW = clamp(nodeErr, -1.6, 1.6);
    float energyDrive = clamp(uSubEnergy * 1.4 + uMidEnergy * 1.2 + uBeatPulse * 0.9, 0.0, 2.8);
    float baseDrive = isMetalPlate
      ? mix(10.8, 9.5 + energyDrive, uAudioActive)
      : isFlatPlate
      ? mix(3.4, 5.6 + energyDrive, uAudioActive)
      : mix(5.8, 9.8 + energyDrive, uAudioActive);
    float driveScale = baseDrive * (1.0 + uSweepRate * 0.55);
    vec3 fNodal = -clampedW * (isFlatPlate ? boundedDir : stepDir) * driveScale;

    // GPU spatial density-pressure gradient (-grad rho): wide smooth stencil prevents 64x64 grid ripples & stacking
    float h = 2.0 / 64.0;
    float rhoC = 0.0;
    vec3 gradRho = vec3(0.0);
    if (isFlatPlate) {
      vec2 uvXZ = clamp(p.xz * 0.5 + 0.5, vec2(h), vec2(1.0 - h));
      rhoC = texture2D(uDensityTex, uvXZ).r;
      float rR = texture2D(uDensityTex, uvXZ + vec2(h, 0.0)).r;
      float rL = texture2D(uDensityTex, uvXZ - vec2(h, 0.0)).r;
      float rU = texture2D(uDensityTex, uvXZ + vec2(0.0, h)).r;
      float rD = texture2D(uDensityTex, uvXZ - vec2(0.0, h)).r;
      gradRho = vec3((rR - rL) * 16.0, 0.0, (rU - rD) * 16.0);
    } else {
      vec2 uvXZ = clamp(p.xz * 0.5 + 0.5, vec2(h), vec2(1.0 - h));
      vec2 uvXY = clamp(p.xy * 0.5 + 0.5, vec2(h), vec2(1.0 - h));
      vec2 uvZY = clamp(p.zy * 0.5 + 0.5, vec2(h), vec2(1.0 - h));
      float rXZ = texture2D(uDensityTex, uvXZ).r;
      float rXY = texture2D(uDensityTex, uvXY).g;
      float rZY = texture2D(uDensityTex, uvZY).b;
      rhoC = (rXZ + rXY + rZY) * 0.333333;
      float dx = ((texture2D(uDensityTex, uvXZ + vec2(h, 0.0)).r - texture2D(uDensityTex, uvXZ - vec2(h, 0.0)).r)
                + (texture2D(uDensityTex, uvXY + vec2(h, 0.0)).g - texture2D(uDensityTex, uvXY - vec2(h, 0.0)).g)) * 8.0;
      float dy = ((texture2D(uDensityTex, uvXY + vec2(0.0, h)).g - texture2D(uDensityTex, uvXY - vec2(0.0, h)).g)
                + (texture2D(uDensityTex, uvZY + vec2(0.0, h)).b - texture2D(uDensityTex, uvZY - vec2(0.0, h)).b)) * 8.0;
      float dz = ((texture2D(uDensityTex, uvXZ + vec2(0.0, h)).r - texture2D(uDensityTex, uvXZ - vec2(0.0, h)).r)
                + (texture2D(uDensityTex, uvZY + vec2(h, 0.0)).b - texture2D(uDensityTex, uvZY - vec2(h, 0.0)).b)) * 8.0;
      gradRho = vec3(dx, dy, dz);
    }

    float crowd = smoothstep(0.35, 1.8, rhoC);
    float pressActivity = 0.22 + 0.78 * clamp(uAudioActive + uSweepRate, 0.0, 1.0);
    vec3 fPressRaw = -gradRho * (isFlatPlate ? 0.52 : 0.44) * (0.28 + crowd * 0.75) * pressActivity;
    float pLen = length(fPressRaw);
    if (pLen > 3.8) fPressRaw *= (3.8 / pLen);
    vec3 pressNormal = dot(fPressRaw, stepDir) * stepDir;
    vec3 fPressTang = fPressRaw - pressNormal;
    float normSpread = clamp(0.16 + max(0.0, rhoC - 0.95) * 0.26, 0.16, 0.46);
    vec3 fPressure = fPressTang * 0.88 + pressNormal * normSpread;

    // Gentle idle tangential anchor only in 3D when static (zero seedPos hysteresis during audio or Auto Sweep)
    vec3 toSeed = seedPos - p;
    vec3 tangentOffset = toSeed - dot(toSeed, stepDir) * stepDir;
    float sweepRelease = clamp(uSweepRate * 2.0 + uAudioActive * 0.85, 0.0, 1.0);
    vec3 fTangentRestore = isFlatPlate ? vec3(0.0) : (tangentOffset * 0.14 * (1.0 - sweepRelease));

    float antinode = smoothstep(0.04, 0.65, absW);
    float offRes = (isMetalPlate && uPlateWaveActive < 0.5) ? (1.0 - uChladniResonance) * 0.45 : 0.0;

    // Metal Chladni sand uses pure vertical acoustic chatter (zero fluid curl loops or worm filaments);
    // 3D & Fluid gently stir only during fast sweep transitions
    float ct = uTime * 1.45;
    float curlAmp = isMetalPlate ? 0.0 : (uSweepRate * 1.45 + offRes * 0.25);
    vec3 fCurl = vec3(0.0);
    if (curlAmp > 0.005) {
      if (isFlatPlate) {
        float cx1 = 5.3 * p.x + ct;
        float cz1 = 5.3 * p.z - ct * 0.83;
        float psiZ = -5.3 * sin(cx1) * sin(cz1);
        float psiX = 5.3 * cos(cx1) * cos(cz1);
        fCurl = vec3(psiZ, 0.0, -psiX) * 0.075 * curlAmp;
      } else {
        vec3 cp = p * 5.2 + vec3(ct, -ct * 0.77, ct * 0.61);
        fCurl = vec3(
          cos(cp.y) - sin(cp.z),
          cos(cp.z) - sin(cp.x),
          cos(cp.x) - sin(cp.y)
        ) * 0.22 * curlAmp;
      }
    }

    vec3 rnd = hash33(p * 17.3 + vec3(vUv * 39.1, fract(uTime) * 19.7)) * 2.0 - 1.0;
    if (isFlatPlate) rnd.y = 0.0;

    // Physical Chladni/acoustic radiation jitter strictly on off-node grains + sweep agitation (nodal lines stay calm)
    float baseKin = (isFlatPlate && !isMetalPlate) ? 0.22 : 0.06;
    float kineticAmp = uAudioActive * (baseKin + offRes + min(uBeatPulse, 1.0) * 0.24 + uHighEnergy * 0.30 + uMidEnergy * 0.22 + uSubEnergy * 0.18);
    float sweepAgitation = uSweepRate * (isMetalPlate ? 1.25 : 0.72);
    float antinodeWeight = pow(antinode, 1.4);
    vec3 fScatter = rnd * (kineticAmp * (isFlatPlate ? (isMetalPlate ? (antinodeWeight * 0.32 + offRes * 0.22) : (0.04 + antinodeWeight * 0.34)) : (antinodeWeight * 0.24)) + sweepAgitation * (0.14 + antinode * 0.28));

    float dtNorm = clamp(uDt * 60.0, 0.25, 2.5);
    float drag = pow(mix(0.76, 0.84, clamp(uAudioActive + uSweepRate, 0.0, 1.0)), dtNorm);
    vec3 vNext = (v + (fNodal + fPressure + fTangentRestore + fCurl + fScatter) * uDt) * drag;
    if (isFlatPlate) vNext.y = 0.0;

    float speed = length(vNext);
    if (speed > 3.2) {
      vNext *= (3.2 / speed);
    }

    gl_FragColor = vec4(vNext, clamp(absW, 0.0, 2.5));
  }
`;

const POS_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uPosTex;
  uniform sampler2D uVelTex;
  uniform float uDt;
  varying vec2 vUv;

  ${CYMATICS_FIELD_GLSL}

  void main() {
    vec4 posSample = texture2D(uPosTex, vUv);
    vec4 velSample = texture2D(uVelTex, vUv);
    vec3 p = posSample.xyz + velSample.xyz * uDt;
    p = clampToContainer(p, uShapeType);

    bool isFlatPlate = (uShapeType == 7 || uShapeType == 8);
    float absW = abs(combinedWave(p));
    float sharpK = isFlatPlate
      ? (uPlateMedium > 0.5 ? 4.4 : mix(4.2, 8.6, uChladniResonance))
      : 2.65;
    float nodalSharpness = exp(-absW * sharpK);
    float speedGlow = clamp(length(velSample.xyz) * 0.24, 0.0, 0.22);

    gl_FragColor = vec4(p, clamp(nodalSharpness + speedGlow, 0.0, 1.25));
  }
`;

/**
 * Stateful WebGL2 Ping-Pong FBO particle simulator (position + velocity with inertia,
 * Chladni radiation drift, beat scatter, and exact boundary clamping).
 */
export class ParticleSimFbo {
  public readonly supported: boolean;
  private renderer: THREE.WebGLRenderer;
  private side = 192;
  private ping = 0;

  private posA: THREE.WebGLRenderTarget;
  private posB: THREE.WebGLRenderTarget;
  private velA: THREE.WebGLRenderTarget;
  private velB: THREE.WebGLRenderTarget;
  private seedPosTex: THREE.WebGLRenderTarget;
  private densityRT: THREE.WebGLRenderTarget;
  private densitySupported = false;
  private grainCount = 0;
  private densitySide = 0;

  private orthoScene: THREE.Scene;
  private orthoCam: THREE.OrthographicCamera;
  private quadMesh: THREE.Mesh;

  private densityScene: THREE.Scene;
  private densityGeom: THREE.BufferGeometry;
  private densityMat: THREE.ShaderMaterial;
  private densityPoints: THREE.Points;

  private seedMat: THREE.ShaderMaterial;
  private velMat: THREE.ShaderMaterial;
  private posMat: THREE.ShaderMaterial;
  private velUniforms: Record<string, THREE.IUniform>;
  private posUniforms: Record<string, THREE.IUniform>;
  private shapeMaterials = new Map<
    number,
    { velMat: THREE.ShaderMaterial; posMat: THREE.ShaderMaterial }
  >();
  private activeShapeIdx: number;
  private disposed = false;

  constructor(
    renderer: THREE.WebGLRenderer,
    sharedUniforms: Record<string, THREE.IUniform>,
    initialShapeIdx = 0
  ) {
    this.renderer = renderer;
    this.activeShapeIdx = initialShapeIdx;
    const isWebGL2 = renderer.capabilities.isWebGL2;
    const hasVertexTex = (renderer.capabilities.maxVertexTextures ?? 0) > 0;
    const probedType = probeFloatRenderTargetType(renderer, true);

    const texType = probedType ?? THREE.HalfFloatType;
    const rtOpts: THREE.RenderTargetOptions = {
      type: texType,
      format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
    };

    this.posA = new THREE.WebGLRenderTarget(this.side, this.side, rtOpts);
    this.posB = new THREE.WebGLRenderTarget(this.side, this.side, rtOpts);
    this.velA = new THREE.WebGLRenderTarget(this.side, this.side, rtOpts);
    this.velB = new THREE.WebGLRenderTarget(this.side, this.side, rtOpts);
    this.seedPosTex = new THREE.WebGLRenderTarget(this.side, this.side, rtOpts);

    // HalfFloatType natively supports BOTH LinearFilter and AdditiveBlending in WebGL2 without EXT_float_blend
    this.densityRT = new THREE.WebGLRenderTarget(64, 64, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
    });
    this.densitySupported =
      isWebGL2 &&
      probedType !== null &&
      verifyRenderTargetComplete(renderer, this.densityRT);

    this.supported =
      isWebGL2 &&
      hasVertexTex &&
      probedType !== null &&
      verifyRenderTargetComplete(renderer, this.posA) &&
      verifyRenderTargetComplete(renderer, this.velA);

    const dummySeed = new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType);
    dummySeed.minFilter = THREE.NearestFilter;
    dummySeed.magFilter = THREE.NearestFilter;
    dummySeed.needsUpdate = true;

    this.seedMat = new THREE.ShaderMaterial({
      uniforms: { uSeedTex: { value: dummySeed } },
      vertexShader: QUAD_VERT,
      fragmentShader: SEED_FRAG,
      depthTest: false,
      depthWrite: false,
    });

    this.densityGeom = new THREE.BufferGeometry();
    this.densityGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
    this.densityGeom.setAttribute('aSimUv', new THREE.BufferAttribute(new Float32Array(2), 2));
    this.densityMat = new THREE.ShaderMaterial({
      uniforms: {
        uPosTex: { value: this.posA.texture },
        uProjPlane: { value: 0 },
        uDensityWeight: { value: 0.045 },
      },
      vertexShader: DENSITY_VERT,
      fragmentShader: DENSITY_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneFactor,
    });
    this.densityPoints = new THREE.Points(this.densityGeom, this.densityMat);
    this.densityPoints.frustumCulled = false;
    this.densityScene = new THREE.Scene();
    this.densityScene.add(this.densityPoints);

    const cloneShared = (): Record<string, THREE.IUniform> => ({
      uTime: sharedUniforms.uTime,
      uFreqs: sharedUniforms.uFreqs,
      uWeights: sharedUniforms.uWeights,
      uMirror: sharedUniforms.uMirror,
      uShapeType: sharedUniforms.uShapeType,
      uBeatPulse: sharedUniforms.uBeatPulse,
      uSubEnergy: sharedUniforms.uSubEnergy,
      uMidEnergy: sharedUniforms.uMidEnergy,
      uHighEnergy: sharedUniforms.uHighEnergy,
      uMetricScale: sharedUniforms.uMetricScale,
      uGradientIters: sharedUniforms.uGradientIters,
      uWaveTex: sharedUniforms.uWaveTex,
      uWaveEnabled: sharedUniforms.uWaveEnabled,
      uGridN: sharedUniforms.uGridN,
      uTilesX: sharedUniforms.uTilesX,
      uTilesY: sharedUniforms.uTilesY,
      uAudioActive: sharedUniforms.uAudioActive,
      uCustomSdfTex: sharedUniforms.uCustomSdfTex,
      uHasCustomSdf: sharedUniforms.uHasCustomSdf,
      uCircleModesTex: sharedUniforms.uCircleModesTex,
      uSquareModesTex: sharedUniforms.uSquareModesTex,
      uChladniModeIdx: sharedUniforms.uChladniModeIdx,
      uChladniModeWeight: sharedUniforms.uChladniModeWeight,
      uChladniModeM: sharedUniforms.uChladniModeM,
      uChladniResonance: sharedUniforms.uChladniResonance,
      uPlateWaveTex: sharedUniforms.uPlateWaveTex,
      uPlateWaveActive: sharedUniforms.uPlateWaveActive,
      uPlateMedium: sharedUniforms.uPlateMedium,
      uSphereModeA: sharedUniforms.uSphereModeA,
      uSphereModeB: sharedUniforms.uSphereModeB,
      uSweepRate: sharedUniforms.uSweepRate,
      uGrainCount: sharedUniforms.uGrainCount,
      uSpeakerMode: sharedUniforms.uSpeakerMode,
      uSpeakerPos: sharedUniforms.uSpeakerPos,
    });

    this.velUniforms = {
      ...cloneShared(),
      uPosTex: { value: this.posA.texture },
      uVelTex: { value: this.velA.texture },
      uSeedPosTex: { value: this.seedPosTex.texture },
      uDensityTex: { value: this.densityRT.texture },
      uDt: { value: 0.016 },
    };

    this.posUniforms = {
      ...cloneShared(),
      uPosTex: { value: this.posA.texture },
      uVelTex: { value: this.velB.texture },
      uDt: { value: 0.016 },
    };

    const initialMats = this.getOrCreateShapeMats(this.activeShapeIdx);
    this.velMat = initialMats.velMat;
    this.posMat = initialMats.posMat;

    this.orthoScene = new THREE.Scene();
    this.orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.velMat);
    this.orthoScene.add(this.quadMesh);
    dummySeed.dispose();
  }

  private getOrCreateShapeMats(shapeIdx: number): {
    velMat: THREE.ShaderMaterial;
    posMat: THREE.ShaderMaterial;
  } {
    const existing = this.shapeMaterials.get(shapeIdx);
    if (existing) return existing;
    const velMat = new THREE.ShaderMaterial({
      defines: { ACTIVE_SHAPE: shapeIdx },
      uniforms: this.velUniforms,
      vertexShader: QUAD_VERT,
      fragmentShader: VEL_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    const posMat = new THREE.ShaderMaterial({
      defines: { ACTIVE_SHAPE: shapeIdx },
      uniforms: this.posUniforms,
      vertexShader: QUAD_VERT,
      fragmentShader: POS_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    const pair = { velMat, posMat };
    this.shapeMaterials.set(shapeIdx, pair);
    return pair;
  }

  public getSide(): number {
    return this.side;
  }

  public setActiveShape(shapeIdx: number): void {
    if (this.activeShapeIdx === shapeIdx) return;
    this.activeShapeIdx = shapeIdx;
    const pair = this.getOrCreateShapeMats(shapeIdx);
    this.velMat = pair.velMat;
    this.posMat = pair.posMat;
  }

  public async prewarmShape(shapeIdx: number): Promise<void> {
    if (!this.supported || this.disposed) return;
    const pair = this.getOrCreateShapeMats(shapeIdx);
    const compileFn = (
      this.renderer as unknown as {
        compileAsync?: (scene: THREE.Object3D, cam: THREE.Camera) => Promise<THREE.Object3D>;
      }
    ).compileAsync;
    if (typeof compileFn !== 'function') return;
    const velScene = new THREE.Scene();
    velScene.add(new THREE.Mesh(this.quadMesh.geometry, pair.velMat));
    const posScene = new THREE.Scene();
    posScene.add(new THREE.Mesh(this.quadMesh.geometry, pair.posMat));
    // Match the non-null Float/HalfFloat render target used by step() so Three.js
    // caches programs with outputColorSpace = LinearSRGBColorSpace (zero recompile on first switch).
    const prevTarget = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.velB);
    const velPromise = compileFn.call(this.renderer, velScene, this.orthoCam);
    this.renderer.setRenderTarget(this.posB);
    const posPromise = compileFn.call(this.renderer, posScene, this.orthoCam);
    this.renderer.setRenderTarget(prevTarget);
    await Promise.all([velPromise, posPromise]);
  }

  public getPositionTexture(): THREE.Texture {
    return this.ping === 0 ? this.posA.texture : this.posB.texture;
  }

  public seedPositions(positions: ArrayLike<number>, count: number): number {
    const nextSide = Math.max(8, Math.ceil(Math.sqrt(count)));
    if (nextSide !== this.side) {
      this.side = nextSide;
      this.posA.setSize(nextSide, nextSide);
      this.posB.setSize(nextSide, nextSide);
      this.velA.setSize(nextSide, nextSide);
      this.velB.setSize(nextSide, nextSide);
      this.seedPosTex.setSize(nextSide, nextSide);
    }

    if (count !== this.grainCount || nextSide !== this.densitySide) {
      this.grainCount = count;
      this.densitySide = nextSide;
      const uvs = new Float32Array(count * 2);
      const zeros = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        uvs[i * 2] = ((i % nextSide) + 0.5) / nextSide;
        uvs[i * 2 + 1] = (Math.floor(i / nextSide) + 0.5) / nextSide;
      }
      this.densityGeom.setAttribute('position', new THREE.BufferAttribute(zeros, 3));
      this.densityGeom.setAttribute('aSimUv', new THREE.BufferAttribute(uvs, 2));
      this.densityGeom.setDrawRange(0, count);
      this.densityMat.uniforms.uDensityWeight.value = 0.016 * (48000.0 / Math.max(1000.0, count));
    }

    if (!this.supported) return this.side;

    const totalTexels = this.side * this.side;
    const rgba = new Float32Array(totalTexels * 4);
    for (let i = 0; i < count; i++) {
      rgba[i * 4] = positions[i * 3];
      rgba[i * 4 + 1] = positions[i * 3 + 1];
      rgba[i * 4 + 2] = positions[i * 3 + 2];
      rgba[i * 4 + 3] = 0.5;
    }

    const seedTex = new THREE.DataTexture(rgba, this.side, this.side, THREE.RGBAFormat, THREE.FloatType);
    seedTex.minFilter = THREE.NearestFilter;
    seedTex.magFilter = THREE.NearestFilter;
    seedTex.wrapS = THREE.ClampToEdgeWrapping;
    seedTex.wrapT = THREE.ClampToEdgeWrapping;
    seedTex.needsUpdate = true;

    const prevTarget = this.renderer.getRenderTarget();
    const prevScissor = this.renderer.getScissorTest();
    this.renderer.setScissorTest(false);

    this.seedMat.uniforms.uSeedTex.value = seedTex;
    this.quadMesh.material = this.seedMat;
    this.renderer.setRenderTarget(this.seedPosTex);
    this.renderer.render(this.orthoScene, this.orthoCam);
    this.renderer.setRenderTarget(this.posA);
    this.renderer.render(this.orthoScene, this.orthoCam);
    this.renderer.setRenderTarget(this.posB);
    this.renderer.render(this.orthoScene, this.orthoCam);

    this.renderer.setRenderTarget(this.velA);
    this.renderer.clearColor();
    this.renderer.setRenderTarget(this.velB);
    this.renderer.clearColor();

    this.renderer.setRenderTarget(prevTarget);
    this.renderer.setScissorTest(prevScissor);
    seedTex.dispose();
    this.ping = 0;

    return this.side;
  }

  public step(dt: number): THREE.Texture | null {
    if (!this.supported) return null;

    const clampedDt = Math.max(0.004, Math.min(0.026, dt));
    const prevTarget = this.renderer.getRenderTarget();
    const prevScissor = this.renderer.getScissorTest();
    this.renderer.setScissorTest(false);

    const posSrc = this.ping === 0 ? this.posA : this.posB;
    const posDst = this.ping === 0 ? this.posB : this.posA;
    const velSrc = this.ping === 0 ? this.velA : this.velB;
    const velDst = this.ping === 0 ? this.velB : this.velA;

    if (this.densitySupported && this.grainCount > 0) {
      this.densityMat.uniforms.uPosTex.value = posSrc.texture;
      this.renderer.setRenderTarget(this.densityRT);
      const prevAutoClear = this.renderer.autoClear;
      this.renderer.autoClear = false;
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.clearColor();

      this.densityMat.uniforms.uProjPlane.value = 0;
      this.renderer.render(this.densityScene, this.orthoCam);
      if (this.activeShapeIdx !== 7 && this.activeShapeIdx !== 8) {
        this.densityMat.uniforms.uProjPlane.value = 1;
        this.renderer.render(this.densityScene, this.orthoCam);
        this.densityMat.uniforms.uProjPlane.value = 2;
        this.renderer.render(this.densityScene, this.orthoCam);
      }
      this.renderer.autoClear = prevAutoClear;
    }

    this.velMat.uniforms.uPosTex.value = posSrc.texture;
    this.velMat.uniforms.uVelTex.value = velSrc.texture;
    this.velMat.uniforms.uDt.value = clampedDt;
    this.quadMesh.material = this.velMat;
    this.renderer.setRenderTarget(velDst);
    this.renderer.render(this.orthoScene, this.orthoCam);

    this.posMat.uniforms.uPosTex.value = posSrc.texture;
    this.posMat.uniforms.uVelTex.value = velDst.texture;
    this.posMat.uniforms.uDt.value = clampedDt;
    this.quadMesh.material = this.posMat;
    this.renderer.setRenderTarget(posDst);
    this.renderer.render(this.orthoScene, this.orthoCam);

    this.ping = 1 - this.ping;
    this.renderer.setRenderTarget(prevTarget);
    this.renderer.setScissorTest(prevScissor);

    return posDst.texture;
  }

  public dispose(): void {
    this.disposed = true;
    this.posA.dispose();
    this.posB.dispose();
    this.velA.dispose();
    this.velB.dispose();
    this.seedPosTex.dispose();
    this.densityRT.dispose();
    this.densityGeom.dispose();
    this.densityMat.dispose();
    this.quadMesh.geometry.dispose();
    this.seedMat.dispose();
    this.shapeMaterials.forEach(({ velMat, posMat }) => {
      velMat.dispose();
      posMat.dispose();
    });
    this.shapeMaterials.clear();
  }
}
