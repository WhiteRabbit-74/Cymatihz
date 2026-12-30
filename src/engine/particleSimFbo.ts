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

const VEL_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uPosTex;
  uniform sampler2D uVelTex;
  uniform sampler2D uSeedPosTex;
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

    float eps = 0.020;
    float w0 = combinedWave(p);
    float wA = isFlatPlate ? w0 : combinedWaveAnalytic(p);
    vec3 grad = vec3(
      combinedWaveAnalytic(p + vec3(eps, 0.0, 0.0)) - wA,
      isFlatPlate ? 0.0 : (combinedWaveAnalytic(p + vec3(0.0, eps, 0.0)) - wA),
      combinedWaveAnalytic(p + vec3(0.0, 0.0, eps)) - wA
    ) / eps;

    if (inNarrowShaft) {
      grad.xz *= 0.22;
    }

    float gLen = length(grad) + 0.0001;
    vec3 stepDir = grad / gLen;

    // Acoustic radiation force -W * grad(W) with tight nodal-ribbon bandwidth on metal Chladni plates
    // and luminous capillary wave dispersion + circulation on Fluid (CymaScope) so sweeping never collapses to 1px
    float absW = abs(w0);
    bool isMetalPlate = isFlatPlate && uPlateMedium < 0.5;
    float deadBand = isMetalPlate ? 0.005 : (isFlatPlate ? 0.056 : 0.014);
    float nodeErr = sign(w0) * max(0.0, absW - deadBand);
    float clampedW = clamp(nodeErr, -1.6, 1.6);
    float energyDrive = clamp(uSubEnergy * 2.2 + uMidEnergy * 2.0 + uBeatPulse * 1.6, 0.0, 4.5);
    float driveScale = isMetalPlate
      ? mix(9.2, 13.4 + energyDrive, uAudioActive)
      : isFlatPlate
      ? mix(1.8, 4.4 + energyDrive, uAudioActive)
      : mix(4.2, 10.6 + energyDrive, uAudioActive);
    vec3 fNodal = -clampedW * stepDir * driveScale;

    // Orthogonal surface tether for 3D volumes (!isFlatPlate):
    // Keeps particles free to move along grad(W) onto exact nodal shells while preventing long-term lateral collapse into dead origin/corner piles!
    vec3 fTangentRestore = vec3(0.0);
    if (!isFlatPlate) {
      vec3 toSeed = seedPos - p;
      vec3 tangentOffset = toSeed - dot(toSeed, stepDir) * stepDir;
      fTangentRestore = tangentOffset * 0.65;
    }

    // Physical antinode vibration & beat impulse agitation so drums/808 & Sensitivity scatter sand clearly
    float antinode = smoothstep(0.04, 0.65, absW);
    vec3 rnd = hash33(p * 17.3 + vec3(vUv * 39.1, fract(uTime) * 19.7)) * 2.0 - 1.0;
    if (isFlatPlate) rnd.y = 0.0;

    float offRes = (isMetalPlate && uPlateWaveActive < 0.5) ? (1.0 - uChladniResonance) * 0.62 : 0.0;
    float baseKin = (isFlatPlate && !isMetalPlate) ? 0.56 : 0.08;
    float kineticAmp = uAudioActive * (baseKin + offRes + uBeatPulse * 3.1 + uHighEnergy * 1.9 + uMidEnergy * 1.1 + uSubEnergy * 0.95);
    float radialRipple = 0.0;
    vec2 radialDir = vec2(0.0);
    if (isFlatPlate) {
      float rr = length(p.xz) + 0.0001;
      radialDir = p.xz / rr;
      // Traveling wavefront propagating outward from the center transducer all the way to the rim (r = 0.95)
      float frontPhase = rr * 13.5 - uTime * 9.8;
      float travelFront = pow(0.5 + 0.5 * sin(frontPhase), 2.0) * exp(-rr * 0.42);
      float rimWave = smoothstep(0.52, 0.95, rr) * (0.35 + uSubEnergy * 0.95 + uBeatPulse * 1.25);
      radialRipple = (travelFront + rimWave * 0.45) * (uBeatPulse * 1.35 + uSubEnergy * 0.95 + uMidEnergy * 0.55) * uAudioActive;
    }
    vec3 fScatter = rnd * kineticAmp * (isFlatPlate ? (isMetalPlate ? (0.02 + antinode * 0.30 + offRes * 0.22) : (0.16 + antinode * 0.56)) : (0.04 + antinode * 0.34));
    if (isFlatPlate) {
      float rippleGain = isMetalPlate ? 0.16 : 0.35;
      fScatter.xz += radialDir * radialRipple * (rippleGain + antinode * (isMetalPlate ? 0.35 : 0.85));
      if (!isMetalPlate && uAudioActive > 0.01) {
        // Gentle Faraday capillary streaming circulation keeps liquid grains dispersed along wave troughs during sweeps
        vec2 tangDir = vec2(-radialDir.y, radialDir.x);
        float rrS = length(p.xz);
        fScatter.xz += tangDir * (0.16 * uAudioActive * sin(rrS * 9.0 - uTime * 2.1));
      }
    }

    // Time-independent exponential damping so 120Hz/144Hz/240Hz GPUs converge just as fast as 60Hz
    float dtNorm = clamp(uDt * 60.0, 0.25, 2.5);
    float drag = pow(mix(0.76, 0.84, uAudioActive), dtNorm);
    vec3 vNext = (v + (fNodal + fTangentRestore + fScatter) * uDt) * drag;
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
      : 4.1;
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

  private orthoScene: THREE.Scene;
  private orthoCam: THREE.OrthographicCamera;
  private quadMesh: THREE.Mesh;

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
    });

    this.velUniforms = {
      ...cloneShared(),
      uPosTex: { value: this.posA.texture },
      uVelTex: { value: this.velA.texture },
      uSeedPosTex: { value: this.seedPosTex.texture },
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
    this.quadMesh.geometry.dispose();
    this.seedMat.dispose();
    this.shapeMaterials.forEach(({ velMat, posMat }) => {
      velMat.dispose();
      posMat.dispose();
    });
    this.shapeMaterials.clear();
  }
}
