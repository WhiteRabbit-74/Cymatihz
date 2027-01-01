import * as THREE from 'three';
import { probeFloatRenderTargetType, verifyRenderTargetComplete } from './fboGuard';

const WAVE2D_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const WAVE2D_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uPrevState;
  uniform float uTexelSize;
  uniform float uIsCircle;
  uniform float uTime;
  uniform float uAudioActive;
  uniform float uSubEnergy;
  uniform float uMidEnergy;
  uniform float uHighEnergy;
  uniform float uBeatPulse;
  uniform float uBassHz;
  uniform float uMelHz;
  uniform float uHighHz;
  uniform int uSpeakerMode;

  varying vec2 vUv;

  // Neumann free-edge boundary reflection inside circle (r <= 0.99) or square [-1, 1]^2
  float sampleU(vec2 uv) {
    vec2 p = uv * 2.0 - 1.0;
    if (uIsCircle > 0.5) {
      float r = length(p);
      if (r > 0.985) {
        p *= 0.985 / max(0.0001, r);
      }
    } else {
      p = clamp(p, vec2(-0.992), vec2(0.992));
    }
    vec2 clampedUv = clamp(p * 0.5 + 0.5, vec2(uTexelSize * 0.5), vec2(1.0 - uTexelSize * 0.5));
    return texture2D(uPrevState, clampedUv).r;
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (uIsCircle > 0.5 && r > 1.0) {
      gl_FragColor = vec4(0.0);
      return;
    }

    vec4 state = texture2D(uPrevState, vUv);
    float uCurr = state.r;
    float uPrev = state.g;
    float prevRms = state.b;

    float d = uTexelSize;
    float uN  = sampleU(vUv + vec2(0.0, d));
    float uS  = sampleU(vUv - vec2(0.0, d));
    float uE  = sampleU(vUv + vec2(d, 0.0));
    float uW  = sampleU(vUv - vec2(d, 0.0));
    float uNE = sampleU(vUv + vec2(d, d));
    float uNW = sampleU(vUv + vec2(-d, d));
    float uSE = sampleU(vUv + vec2(d, -d));
    float uSW = sampleU(vUv + vec2(-d, -d));

    // 9-point isotropic Laplacian preserves circular wave symmetry without square grid artifacts
    float lap = (4.0 * (uN + uS + uE + uW) + (uNE + uNW + uSE + uSW) - 20.0 * uCurr) / 6.0;

    // Transducer sources driven by actual speaker placement (Center, Edge, or Twin Stereo)
    float bassW = 4.2 + clamp((uBassHz - 35.0) * 0.068, 0.0, 6.2);
    float melW  = 6.0 + clamp((uMelHz  - 120.0) * 0.024, 0.0, 8.8);
    float highW = 9.5 + clamp((uHighHz - 220.0) * 0.020, 0.0, 9.5);

    float rimW = uIsCircle > 0.5
      ? exp(-pow(r - 0.955, 2.0) / 0.0055)
      : exp(-pow(max(abs(p.x), abs(p.y)) - 0.955, 2.0) / 0.0055);

    float mainAmp = (0.34 + uSubEnergy * 0.85 + uBeatPulse * 1.05) * uAudioActive;
    float midAmp  = (0.20 + uMidEnergy * 0.80 + uBeatPulse * 0.35) * uAudioActive;
    float hiAmp   = (0.08 + uHighEnergy * 0.58) * uAudioActive;

    float srcTotal = 0.0;
    if (uSpeakerMode == 1) {
      // Single off-center rim transducer launches asymmetric inward wavefronts + wall reflections
      vec2 dEdge = p - vec2(0.76, 0.0);
      vec2 dOpp  = p - vec2(0.42, 0.32);
      srcTotal += exp(-dot(dEdge, dEdge) / 0.0072) * (sin(uTime * bassW) * mainAmp + sin(uTime * melW) * midAmp * 0.72);
      srcTotal += exp(-dot(dOpp, dOpp) / 0.009) * sin(uTime * highW) * hiAmp * 0.65;
    } else if (uSpeakerMode == 2) {
      // Twin stereo opposed transducers generate hyperbolic interference fringes across dish
      vec2 dL = p - vec2(-0.70, 0.0);
      vec2 dR = p - vec2(0.70, 0.0);
      float wL = sin(uTime * bassW) * mainAmp + sin(uTime * melW) * midAmp * 0.45;
      float rightFreq = uMelHz > 25.0 ? melW : bassW;
      float wR = -sin(uTime * rightFreq) * (0.32 + uMidEnergy * 0.85 + uSubEnergy * 0.55) * uAudioActive;
      srcTotal += (exp(-dot(dL, dL) / 0.0068) * wL + exp(-dot(dR, dR) / 0.0068) * wR) * 0.88;
      srcTotal += rimW * sin(uTime * highW) * hiAmp * 0.35;
    } else {
      // Center axisymmetric vibrating piston + concentric boundary meniscus coupling
      srcTotal += exp(-dot(p, p) / 0.0055) * sin(uTime * bassW) * mainAmp;
      float theta = atan(p.y, p.x);
      float chordSpread = smoothstep(8.0, 45.0, abs(uMelHz - uBassHz));
      float harmAz = mix(1.0, cos(floor(clamp(uMelHz / 110.0, 2.0, 7.0)) * theta), chordSpread * clamp(uMidEnergy + 0.35, 0.0, 1.0));
      srcTotal += (rimW * 0.55 + exp(-pow(r - 0.42, 2.0) / 0.0085) * 0.45) * harmAz * sin(uTime * melW) * midAmp;
      srcTotal += exp(-pow(r - 0.64, 2.0) / 0.0075) * sin(uTime * highW) * hiAmp;
    }

    // Uniform light fluid viscosity so waves reflect cleanly off free rim (no artificial rim sink)
    float damp = 0.9958;
    float quietDecay = mix(0.945, 1.0, clamp(uAudioActive, 0.0, 1.0));

    float c2 = 0.21;
    float uNext = ((2.0 * uCurr - uPrev) + c2 * lap + srcTotal * 0.16) * damp * quietDecay;
    uNext = clamp(uNext, -2.5, 2.5);

    float instEnergy = abs(uNext) * 2.2 + abs(uNext - uCurr) * 1.4;
    float rmsNext = uAudioActive > 0.05
      ? clamp(mix(prevRms, instEnergy, 0.11), 0.0, 2.5)
      : prevRms * 0.96;

    gl_FragColor = vec4(uNext, uCurr, rmsNext, abs(uNext - uCurr));
  }
`;

/**
 * Real 256x256 GPU 2D Wave Equation Ping-Pong FBO Solver for Music mode on Chladni Plates.
 * Solves u_tt = c^2 * laplacian(u) with 9-point isotropic stencil, free-edge reflection,
 * multi-band audio excitation, and rolling RMS energy tracking.
 */
export class PlateWave2DFbo {
  public readonly supported: boolean;
  public readonly resolution = 256;

  private renderer: THREE.WebGLRenderer;
  private rtA: THREE.WebGLRenderTarget;
  private rtB: THREE.WebGLRenderTarget;
  private ping = 0;

  private orthoScene: THREE.Scene;
  private orthoCam: THREE.OrthographicCamera;
  private quadMesh: THREE.Mesh;
  private mat: THREE.ShaderMaterial;

  constructor(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer;
    const isWebGL2 = renderer.capabilities.isWebGL2;
    const probedType = probeFloatRenderTargetType(renderer, true);
    const hasFloatLin = Boolean(renderer.getContext().getExtension('OES_texture_float_linear'));
    const texType =
      probedType === THREE.FloatType && hasFloatLin ? THREE.FloatType : THREE.HalfFloatType;
    const opts: THREE.RenderTargetOptions = {
      type: texType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
    };

    this.rtA = new THREE.WebGLRenderTarget(this.resolution, this.resolution, opts);
    this.rtB = new THREE.WebGLRenderTarget(this.resolution, this.resolution, opts);
    this.supported =
      isWebGL2 &&
      probedType !== null &&
      verifyRenderTargetComplete(renderer, this.rtA) &&
      verifyRenderTargetComplete(renderer, this.rtB);

    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uPrevState: { value: this.rtA.texture },
        uTexelSize: { value: 1.0 / this.resolution },
        uIsCircle: { value: 1.0 },
        uTime: { value: 0 },
        uAudioActive: { value: 0 },
        uSubEnergy: { value: 0 },
        uMidEnergy: { value: 0 },
        uHighEnergy: { value: 0 },
        uBeatPulse: { value: 0 },
        uBassHz: { value: 65 },
        uMelHz: { value: 220 },
        uHighHz: { value: 440 },
        uSpeakerMode: { value: 0 },
      },
      vertexShader: WAVE2D_VERT,
      fragmentShader: WAVE2D_FRAG,
      depthTest: false,
      depthWrite: false,
    });

    this.orthoScene = new THREE.Scene();
    this.orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.orthoScene.add(this.quadMesh);
  }

  public reset(): void {
    if (!this.supported) return;
    const prevTarget = this.renderer.getRenderTarget();
    const prevClearCol = this.renderer.getClearColor(new THREE.Color());
    const prevClearAlpha = this.renderer.getClearAlpha();
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setRenderTarget(this.rtA);
    this.renderer.clear();
    this.renderer.setRenderTarget(this.rtB);
    this.renderer.clear();
    this.renderer.setClearColor(prevClearCol, prevClearAlpha);
    this.renderer.setRenderTarget(prevTarget);
    this.ping = 0;
  }

  public step(
    isCircle: boolean,
    dt: number,
    time: number,
    subEnergy: number,
    midEnergy: number,
    highEnergy: number,
    beatPulse: number,
    bassHz: number,
    melHz: number,
    highHz: number,
    audioActive: number,
    substeps = 6,
    speakerMode: 'center' | 'edge' | 'stereo' = 'center'
  ): THREE.Texture | null {
    if (!this.supported) return null;

    this.mat.uniforms.uIsCircle.value = isCircle ? 1.0 : 0.0;
    this.mat.uniforms.uAudioActive.value = audioActive;
    this.mat.uniforms.uSubEnergy.value = subEnergy;
    this.mat.uniforms.uMidEnergy.value = midEnergy;
    this.mat.uniforms.uHighEnergy.value = highEnergy;
    this.mat.uniforms.uBeatPulse.value = beatPulse;
    this.mat.uniforms.uBassHz.value = bassHz;
    this.mat.uniforms.uMelHz.value = melHz;
    this.mat.uniforms.uHighHz.value = highHz;
    this.mat.uniforms.uSpeakerMode.value =
      speakerMode === 'edge' ? 1 : speakerMode === 'stereo' ? 2 : 0;

    const prevTarget = this.renderer.getRenderTarget();
    const safeDt = Math.min(dt, 0.032);
    for (let s = 0; s < substeps; s++) {
      this.mat.uniforms.uTime.value = time + (s / substeps) * safeDt;
      const src = this.ping === 0 ? this.rtA : this.rtB;
      const dst = this.ping === 0 ? this.rtB : this.rtA;
      this.mat.uniforms.uPrevState.value = src.texture;
      this.renderer.setRenderTarget(dst);
      this.renderer.render(this.orthoScene, this.orthoCam);
      this.ping = 1 - this.ping;
    }
    this.renderer.setRenderTarget(prevTarget);

    return (this.ping === 0 ? this.rtA : this.rtB).texture;
  }

  public dispose(): void {
    this.rtA.dispose();
    this.rtB.dispose();
    this.mat.dispose();
    this.quadMesh.geometry.dispose();
  }
}
