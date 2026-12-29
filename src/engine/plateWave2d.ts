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

    // Multi-band physical acoustic drivers so Bass, Vocals/Melody, and Treble weave evolving standing waves
    float theta = atan(p.y, p.x);

    // 1. Center Bass / 808 piston transducer (smooth capillary standing wave drive)
    float bassW = 4.2 + clamp((uBassHz - 35.0) * 0.075, 0.0, 5.2);
    float centerAmp = (0.22 + uSubEnergy * 0.90 + uBeatPulse * 1.15) * uAudioActive;
    float srcBass = exp(-dot(p, p) / 0.0055) * sin(uTime * bassW) * centerAmp;

    // 2. Perimeter meniscus / rim acoustic coupling (excites inward circular & angular standing modes all the way from rim r=0.96)
    float rimW = uIsCircle > 0.5 ? exp(-pow(r - 0.955, 2.0) / 0.0055) : exp(-pow(max(abs(p.x), abs(p.y)) - 0.955, 2.0) / 0.0055);
    float melCont = clamp((uMelHz - 130.0) / 115.0 + 2.0, 2.0, 7.0);
    float m0 = floor(melCont);
    float mt = smoothstep(0.0, 1.0, fract(melCont));
    float melOmega = 6.5 + clamp((uMelHz - 140.0) * 0.018, 0.0, 7.8);
    float angMel = mix(cos(m0 * theta), cos((m0 + 1.0) * theta), mt);
    float srcMel = (rimW * 0.90 + exp(-pow(r - 0.38, 2.0) / 0.009) * 0.68) * angMel * sin(uTime * melOmega) * (0.24 + uMidEnergy * 0.85 + uBeatPulse * 0.38) * uAudioActive;

    // 3. Treble / Hi-Hat fine outer-mid interference driver
    float hCont = clamp((uHighHz - 220.0) / 85.0 + 4.0, 4.0, 9.0);
    float h0 = floor(hCont);
    float ht = smoothstep(0.0, 1.0, fract(hCont));
    float highRing = exp(-pow(r - 0.58, 2.0) / 0.008);
    float highOmega = 10.0 + clamp((uHighHz - 200.0) * 0.018, 0.0, 8.5);
    float angHigh = mix(cos(h0 * theta + 0.5), cos((h0 + 1.0) * theta + 0.5), ht);
    float srcHigh = highRing * angHigh * sin(uTime * highOmega) * (0.10 + uHighEnergy * 0.62) * uAudioActive;

    // Uniform light fluid viscosity so waves reflect cleanly off free rim (no artificial rim sink)
    float damp = 0.9955;
    float quietDecay = mix(0.95, 1.0, uAudioActive);

    float c2 = 0.21;
    float uNext = ((2.0 * uCurr - uPrev) + c2 * lap + (srcBass + srcMel + srcHigh) * 0.14) * damp * quietDecay;
    uNext = clamp(uNext, -2.5, 2.5);

    float instEnergy = abs(uNext) * 2.2 + abs(uNext - uCurr) * 1.4;
    float rmsNext = uAudioActive > 0.5
      ? clamp(mix(prevRms, instEnergy, 0.11), 0.0, 2.5)
      : prevRms;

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
    substeps = 6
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
