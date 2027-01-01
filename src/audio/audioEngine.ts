import {
  ChakraAmbience,
  ContainerShape,
  InstrumentType,
  MusicAnalysisMode,
  MusicFeatures,
  MusicSourceType,
  TuningStandard,
} from '../types/cymatics';

interface ActiveVoice {
  oscs: OscillatorNode[];
  lfo?: OscillatorNode;
  lfoGain?: GainNode;
  filter: BiquadFilterNode;
  gain: GainNode;
  panner?: StereoPannerNode;
}

export class CymaticsAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private synthGain: GainNode | null = null;
  private musicOutGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private musicReverbSend: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private musicReverbEnabled = true;
  private synthReverbEnabled = true;
  private masterVolume = 0.88;
  private monumentIrCache = new Map<ContainerShape, AudioBuffer>();
  private currentMonumentShape: ContainerShape = 'sphere';
  private analyser: AnalyserNode | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;

  private activeVoices: ActiveVoice[] = [];
  private lastInstrument: InstrumentType = 'pure';

  private chakraMasterGain: GainNode | null = null;
  private chakraPadFilter: BiquadFilterNode | null = null;
  private chakraPadOscs: OscillatorNode[] = [];
  private chakraOmGain: GainNode | null = null;
  private chakraOmOscs: OscillatorNode[] = [];
  private chakraAmbGain: GainNode | null = null;
  private chakraAmbNodes: AudioNode[] = [];
  private chakraAmbStops: Array<() => void> = [];
  private chakraSpaceOscs: Array<{ osc: OscillatorNode; mul: number }> = [];
  private chakraAmbTimer: number | null = null;
  private chakraShutdownTimer: number | null = null;
  private synthShutdownTimer: number | null = null;
  private monumentSwapTimer: number | null = null;
  private chakraCurrentAmb: ChakraAmbience | null = null;
  private chakraCurrentFreq = 0;

  private pulseInterval: number | null = null;
  private pulsePhase = 0;

  private audioEl: HTMLAudioElement | null = null;
  private mediaElSource: MediaElementAudioSourceNode | null = null;
  private objectUrl: string | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micRecordGain: GainNode | null = null;

  private demoTimer: number | null = null;
  private demoPlaying = false;
  private demoStep = 0;
  private demoMasterGain: GainNode | null = null;
  private tuningRatio = 1.0;

  private sourceType: MusicSourceType = 'none';
  private freqBins: Float32Array<ArrayBuffer> = new Float32Array(new ArrayBuffer(4096 * 4));
  private prevFreqBins: Float32Array<ArrayBuffer> = new Float32Array(new ArrayBuffer(4096 * 4));
  private timeBins: Float32Array<ArrayBuffer> = new Float32Array(new ArrayBuffer(8192 * 4));
  private yinBuffer: Float32Array = new Float32Array(3600);

  private smoothSubFreq = 62;
  private smoothDomFreq = 160;
  private smoothMelFreq = 220;
  private smoothHarmFreq = 320;
  private smoothHighFreq = 340;
  private smoothHighRealFreq = 3200;
  private smoothSub = 0;
  private smoothLowMid = 0;
  private smoothHighMid = 0;
  private smoothMid = 0;
  private smoothHigh = 0;
  private avgSub = 0.05;
  private beatPulse = 0;
  private smoothInputDbfs = -96;
  private smoothLufs = -70;
  // Adaptive per-band rolling AGC peak envelopes (BS.1770-inspired Float32 scale) so -35 LUFS classical & -6 LUFS trap use full range
  private agcSubPeak = 0.14;
  private agcDomPeak = 0.14;
  private agcMelPeak = 0.14;
  private agcLowMidPeak = 0.14;
  private agcHighMidPeak = 0.14;
  private agcHighPeak = 0.12;

  private resetAgc(): void {
    this.agcSubPeak = 0.12;
    this.agcDomPeak = 0.12;
    this.agcMelPeak = 0.12;
    this.agcLowMidPeak = 0.12;
    this.agcHighMidPeak = 0.12;
    this.agcHighPeak = 0.10;
    this.avgSub = 0.03;
    this.beatPulse = 0;
    this.smoothSub = 0;
    this.smoothLowMid = 0;
    this.smoothHighMid = 0;
    this.smoothMid = 0;
    this.smoothHigh = 0;
    this.smoothInputDbfs = -96;
    this.smoothLufs = -70;
    this.prevFreqBins.fill(0);
  }

  public ensureContext(): AudioContext {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    }

    const ctx = new AudioContext();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 4;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.masterVolume;

    const synthGain = ctx.createGain();
    synthGain.gain.value = 0.0;

    const musicOutGain = ctx.createGain();
    musicOutGain.gain.value = 1.0;

    const analyser = ctx.createAnalyser();
    // Sample-rate-invariant FFT bin resolution (~5.4–5.9 Hz/bin across 44.1 / 48 / 96 kHz)
    analyser.fftSize = ctx.sampleRate >= 80000 ? 16384 : 8192;
    analyser.minDecibels = -96;
    analyser.maxDecibels = -3;
    analyser.smoothingTimeConstant = 0.72;
    this.freqBins = new Float32Array(new ArrayBuffer(analyser.frequencyBinCount * 4));
    this.prevFreqBins = new Float32Array(new ArrayBuffer(analyser.frequencyBinCount * 4));
    this.timeBins = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
    this.yinBuffer = new Float32Array(Math.max(2200, Math.ceil(ctx.sampleRate / 26) + 8));

    const reverbNode = ctx.createConvolver();
    reverbNode.buffer = this.buildMonumentImpulse(ctx, this.currentMonumentShape);
    const reverbSend = ctx.createGain();
    reverbSend.gain.value = this.synthReverbEnabled ? 0.42 : 0.0;
    const musicReverbSend = ctx.createGain();
    musicReverbSend.gain.value = this.musicReverbEnabled ? 0.34 : 0.0;

    const recordDest = ctx.createMediaStreamDestination();

    synthGain.connect(masterGain);
    synthGain.connect(reverbSend);
    reverbSend.connect(reverbNode);
    musicReverbSend.connect(reverbNode);
    reverbNode.connect(masterGain);

    // Sidechain analyser tap before reverb so Monument IR enriches playback without smearing FFT onset tracking
    musicOutGain.connect(analyser);
    musicOutGain.connect(musicReverbSend);
    musicOutGain.connect(masterGain);

    masterGain.connect(compressor);
    compressor.connect(ctx.destination);
    compressor.connect(recordDest);

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.synthGain = synthGain;
    this.musicOutGain = musicOutGain;
    this.reverbSend = reverbSend;
    this.musicReverbSend = musicReverbSend;
    this.reverbNode = reverbNode;
    this.analyser = analyser;
    this.recordDest = recordDest;

    return ctx;
  }

  public setTuningHz(tuningHz: TuningStandard): void {
    this.tuningRatio = tuningHz === 432 ? 432 / 440 : 1.0;
    // Keep uploaded/loaded audio tracks at native 1.0x pitch & speed so 432 Hz tunes Freqs/Synth cleanly
    if (this.audioEl) {
      const el = this.audioEl as HTMLAudioElement & {
        webkitPreservesPitch?: boolean;
        mozPreservesPitch?: boolean;
      };
      el.preservesPitch = true;
      el.webkitPreservesPitch = true;
      el.mozPreservesPitch = true;
      el.playbackRate = 1.0;
    }
  }

  public setMusicReverb(enabled: boolean): void {
    this.musicReverbEnabled = enabled;
    this.synthReverbEnabled = enabled;
    if (!this.ctx) return;
    if (this.musicReverbSend) {
      this.musicReverbSend.gain.setTargetAtTime(enabled ? 0.34 : 0.0, this.ctx.currentTime, 0.08);
    }
    if (this.reverbSend) {
      this.reverbSend.gain.setTargetAtTime(enabled ? 0.42 : 0.0, this.ctx.currentTime, 0.08);
    }
  }

  public setMasterVolume(volume: number): void {
    const safeVol = Math.max(0.05, Math.min(1.0, volume));
    this.masterVolume = safeVol;
    if (!this.ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime(safeVol, this.ctx.currentTime, 0.04);
  }

  public getDebugInfo(): {
    sampleRate: number;
    fftSize: number;
    contextState: AudioContextState | 'uninitialized';
    playbackRate: number;
    preservesPitch: boolean;
    musicReverbGain: number;
    synthReverbGain: number;
    masterGain: number;
    musicReverbEnabled: boolean;
    activeSynthVoices: number;
    activeChakraOscs: number;
    micRoutedToRecord: boolean;
  } {
    const el = this.audioEl as (HTMLAudioElement & { preservesPitch?: boolean }) | null;
    return {
      sampleRate: this.ctx?.sampleRate ?? 0,
      fftSize: this.analyser?.fftSize ?? 0,
      contextState: this.ctx?.state ?? 'uninitialized',
      playbackRate: el?.playbackRate ?? 1.0,
      preservesPitch: el?.preservesPitch ?? true,
      musicReverbGain: this.musicReverbSend?.gain.value ?? 0,
      synthReverbGain: this.reverbSend?.gain.value ?? 0,
      masterGain: this.masterGain?.gain.value ?? this.masterVolume,
      musicReverbEnabled: this.musicReverbEnabled,
      activeSynthVoices: this.activeVoices.length,
      activeChakraOscs: this.chakraPadOscs.length + this.chakraOmOscs.length,
      micRoutedToRecord: Boolean(this.micRecordGain),
    };
  }

  public setMonumentAcoustics(shape: ContainerShape): void {
    this.currentMonumentShape = shape;
    if (!this.ctx || !this.reverbNode) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const nextBuf = this.buildMonumentImpulse(ctx, shape);
    if (this.reverbNode.buffer === nextBuf) return;

    if (this.monumentSwapTimer !== null) {
      clearTimeout(this.monumentSwapTimer);
      this.monumentSwapTimer = null;
    }

    // Softly dip wet sends across 12ms before swapping the ConvolverNode IR buffer to avoid audio clicks
    const synthTarget = this.reverbSend?.gain.value ?? 0.42;
    const musicTarget = this.musicReverbEnabled ? 0.34 : 0.0;
    this.reverbSend?.gain.cancelScheduledValues(now);
    this.reverbSend?.gain.setValueAtTime(this.reverbSend.gain.value, now);
    this.reverbSend?.gain.linearRampToValueAtTime(0.0001, now + 0.012);
    this.musicReverbSend?.gain.cancelScheduledValues(now);
    this.musicReverbSend?.gain.setValueAtTime(this.musicReverbSend.gain.value, now);
    this.musicReverbSend?.gain.linearRampToValueAtTime(0.0001, now + 0.012);

    this.monumentSwapTimer = window.setTimeout(() => {
      this.monumentSwapTimer = null;
      if (!this.ctx || !this.reverbNode) return;
      this.reverbNode.buffer = nextBuf;
      const tRestore = this.ctx.currentTime;
      this.reverbSend?.gain.setTargetAtTime(synthTarget > 0.01 ? 0.42 : 0.0, tRestore, 0.025);
      this.musicReverbSend?.gain.setTargetAtTime(musicTarget, tRestore, 0.025);
    }, 18);
  }

  /**
   * Generates a real procedural Impulse Response tailored to each monument's
   * measured/architectural RT60, stone damping, corridor echoes, or Bragg diffraction steps.
   */
  private buildMonumentImpulse(ctx: AudioContext, shape: ContainerShape): AudioBuffer {
    const cached = this.monumentIrCache.get(shape);
    if (cached && cached.sampleRate === ctx.sampleRate) {
      return cached;
    }

    const sr = ctx.sampleRate;
    let duration = 0.9;
    let decay = 2.8;
    let dampingAlpha = 0.18;
    let modalHz = 0;

    switch (shape) {
      case 'cheops':
        duration = 1.9;
        decay = 2.5;
        dampingAlpha = 0.28; // hard granite chamber
        modalHz = 117;
        break;
      case 'dome_temple':
        duration = 4.2;
        decay = 1.85;
        dampingAlpha = 0.22; // marble/concrete rotunda, open oculus HF air absorption
        modalHz = 64;
        break;
      case 'hypogeum':
        duration = 2.6;
        decay = 2.0;
        dampingAlpha = 0.17; // carved coralline limestone chambers + resonant Oracle Niche
        modalHz = 114;
        break;
      case 'newgrange':
        duration = 1.6;
        decay = 2.4;
        dampingAlpha = 0.14; // strong ~110 Hz passage chamber resonance
        modalHz = 110;
        break;
      case 'red_pyramid':
        duration = 2.72;
        decay = 2.1;
        dampingAlpha = 0.2;
        modalHz = 47;
        break;
      case 'khafre_malanga':
      case 'djoser_saqqara':
      case 'bent_pyramid':
        duration = 2.15;
        decay = 2.3;
        dampingAlpha = 0.16;
        modalHz = 84;
        break;
      case 'gobekli_tepe':
        duration = 0.72;
        decay = 3.2;
        dampingAlpha = 0.12;
        modalHz = 69;
        break;
      case 'giza_plateau':
        duration = 1.45;
        decay = 2.6;
        dampingAlpha = 0.22;
        modalHz = 117;
        break;
      case 'megalith':
        // Stonehenge (Salford Cox 2020: RT60 ~0.68 s broadband early-reflection reinforcement)
        duration = 0.72;
        decay = 3.1;
        dampingAlpha = 0.2;
        break;
      case 'step_pyramid':
        // Kukulcan (Bragg diffraction chirp off 91 stepped risers)
        duration = 0.78;
        decay = 3.4;
        dampingAlpha = 0.42;
        break;
      case 'chavin_huantar':
        duration = 1.65;
        decay = 2.6;
        dampingAlpha = 0.24;
        modalHz = 300;
        break;
      case 'epidaurus':
        // Open-air limestone 55-stepped cavea (~500 Hz diffraction clarity, minimal mud)
        duration = 0.58;
        decay = 3.6;
        dampingAlpha = 0.45;
        modalHz = 500;
        break;
      case 'hagia_sophia':
        // Stanford Icons of Sound measured RT60 ~10.5 s (4.4s smooth buffer tail keeps click response instant)
        duration = 4.4;
        decay = 1.65;
        dampingAlpha = 0.19;
        modalHz = 110;
        break;
      case 'pisa_baptistery':
        // Pisa Baptistery extreme 12-14 s decay centered ~415 Hz (4.6s smooth buffer tail)
        duration = 4.6;
        decay = 1.55;
        dampingAlpha = 0.16;
        modalHz = 415;
        break;
      case 'gol_gumbaz':
        // 37m whispering gallery 10-12 echoes (~130 ms spacing)
        duration = 2.3;
        decay = 2.15;
        dampingAlpha = 0.25;
        modalHz = 180;
        break;
      default:
        duration = 0.85;
        decay = 2.9;
        dampingAlpha = 0.22;
        break;
    }

    const length = Math.max(1024, Math.floor(sr * duration));
    const impulse = ctx.createBuffer(2, length, sr);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      const stereoOffset = ch === 0 ? 0.0 : 0.0017;
      const omega = modalHz > 0 ? (2 * Math.PI * modalHz) / sr : 0;
      const rotCos = omega > 0 ? Math.cos(omega) : 1;
      const rotSin = omega > 0 ? Math.sin(omega) : 0;
      let phSin = omega > 0 ? Math.sin(2 * Math.PI * modalHz * stereoOffset) : 0;
      let phCos = omega > 0 ? Math.cos(2 * Math.PI * modalHz * stereoOffset) : 1;
      const modalMax = Math.min(length, Math.floor(sr * 1.2));
      const modalDecayPerSample = Math.exp(-2.2 / sr);
      let modalEnv = 0.14;
      let seed = (ch === 0 ? 1337 : 7331) + Math.floor(duration * 1000);

      for (let i = 0; i < length; i++) {
        seed = (seed * 1664525 + 1013904223) | 0;
        const rnd = (seed >>> 8) / 8388608 - 1.0;
        const env = Math.pow(Math.max(0, 1 - i / length), decay);
        let white = rnd * env;

        // Add physical chamber modal coloration using fast phasor recurrence
        if (omega > 0 && i < modalMax) {
          white += phSin * env * modalEnv;
          const nextSin = phSin * rotCos + phCos * rotSin;
          phCos = phCos * rotCos - phSin * rotSin;
          phSin = nextSin;
          modalEnv *= modalDecayPerSample;
        }

        // Low-pass air/stone HF rolloff
        lp = lp + dampingAlpha * (white - lp);
        data[i] = lp;
      }

      // Discrete early reflections matching chamber walls / pillars / steps
      if (shape === 'step_pyramid') {
        // 91 limestone step echoes producing characteristic descending chirp (~1800 -> ~800 Hz)
        for (let step = 0; step < 91; step++) {
          const u = step / 90;
          const echoTime = 0.008 + step * 0.00072 + 0.000006 * step * step;
          const idx = Math.floor(echoTime * sr);
          if (idx < length) {
            const tapAmp = 0.22 * (1 - u * 0.6);
            data[idx] += tapAmp;
            if (idx + 1 < length) data[idx + 1] -= tapAmp * 0.35;
          }
        }
      } else if (shape === 'gobekli_tepe' || shape === 'megalith') {
        // Ring of stone pillars: discrete early echoes from ~14-60 ms
        const tapTimes = [0.015, 0.023, 0.031, 0.042, 0.055];
        for (let k = 0; k < tapTimes.length; k++) {
          const idx = Math.floor((tapTimes[k] + (ch === 1 ? 0.002 : 0)) * sr);
          if (idx < length) data[idx] += 0.26 * Math.pow(0.76, k);
        }
      } else if (shape === 'newgrange') {
        // 19 m entrance passage slap echo around ~55 ms + chamber return ~95 ms
        const echoes = [0.028, 0.056, 0.094];
        for (let k = 0; k < echoes.length; k++) {
          const idx = Math.floor((echoes[k] + (ch === 1 ? 0.0015 : 0)) * sr);
          if (idx < length) data[idx] += 0.32 * Math.pow(0.7, k);
        }
      } else if (shape === 'gol_gumbaz') {
        // 11 discrete whispering-gallery creeping echoes spaced ~130 ms along the 37m drum
        for (let k = 1; k <= 11; k++) {
          const idx = Math.floor((k * 0.13 + (ch === 1 ? 0.003 : 0)) * sr);
          if (idx < length) data[idx] += 0.38 * Math.pow(0.78, k - 1);
        }
      } else if (shape === 'chavin_huantar') {
        // Tight intersecting gallery cross-duct reflections (~18-48 ms)
        const taps = [0.018, 0.029, 0.044, 0.068];
        for (let k = 0; k < taps.length; k++) {
          const idx = Math.floor((taps[k] + (ch === 1 ? 0.0018 : 0)) * sr);
          if (idx < length) data[idx] += 0.30 * Math.pow(0.72, k);
        }
      }
    }

    this.monumentIrCache.set(shape, impulse);
    return impulse;
  }

  public getRecordStream(): MediaStream | null {
    return this.recordDest ? this.recordDest.stream : null;
  }

  private getPartialRatios(inst: InstrumentType): { ratio: number; type: OscillatorType; amp: number }[] {
    switch (inst) {
      case 'tanpura':
        // Rich meditative Indian drone (Sa + Pa 1.5x + Sa octave 2x + shimmering jawari 3x)
        return [
          { ratio: 1.0, type: 'sawtooth', amp: 0.48 },
          { ratio: 1.498, type: 'triangle', amp: 0.28 },
          { ratio: 2.0, type: 'sawtooth', amp: 0.22 },
          { ratio: 3.004, type: 'sine', amp: 0.14 },
        ];
      case 'bowl':
        // Tibetan Singing Bowl metallic inharmonic partials
        return [
          { ratio: 1.0, type: 'sine', amp: 0.65 },
          { ratio: 2.756, type: 'sine', amp: 0.22 },
          { ratio: 5.404, type: 'sine', amp: 0.08 },
          { ratio: 1.003, type: 'sine', amp: 0.25 },
        ];
      case 'handpan':
        return [
          { ratio: 1.0, type: 'sine', amp: 0.64 },
          { ratio: 2.0, type: 'sine', amp: 0.28 },
          { ratio: 2.98, type: 'triangle', amp: 0.12 },
        ];
      case 'bansuri':
        return [
          { ratio: 1.0, type: 'triangle', amp: 0.62 },
          { ratio: 2.0, type: 'sine', amp: 0.16 },
        ];
      case 'piano':
        return [
          { ratio: 1.0, type: 'triangle', amp: 0.58 },
          { ratio: 2.0, type: 'sine', amp: 0.28 },
          { ratio: 3.0, type: 'sine', amp: 0.12 },
        ];
      case 'koto':
        return [
          { ratio: 1.0, type: 'sawtooth', amp: 0.5 },
          { ratio: 2.0, type: 'triangle', amp: 0.28 },
        ];
      case 'synth':
        return [
          { ratio: 1.0, type: 'sawtooth', amp: 0.45 },
          { ratio: 1.005, type: 'sawtooth', amp: 0.45 },
        ];
      case 'pluck':
        return [
          { ratio: 1.0, type: 'square', amp: 0.35 },
          { ratio: 2.0, type: 'triangle', amp: 0.35 },
        ];
      case 'pure':
      default:
        return [{ ratio: 1.0, type: 'sine', amp: 0.78 }];
    }
  }

  private getFilterCutoff(inst: InstrumentType, freq: number): { cutoff: number; q: number } {
    switch (inst) {
      case 'tanpura':
        return { cutoff: Math.min(2200, Math.max(420, freq * 4.5)), q: 1.6 };
      case 'bowl':
        return { cutoff: Math.min(5500, Math.max(380, freq * 7.0)), q: 1.1 };
      case 'bansuri':
        return { cutoff: Math.min(2600, Math.max(360, freq * 3.8)), q: 0.9 };
      case 'piano':
        return { cutoff: Math.min(3400, Math.max(380, freq * 4.8)), q: 1.2 };
      case 'handpan':
        return { cutoff: Math.min(3800, Math.max(380, freq * 5.2)), q: 1.3 };
      case 'koto':
        return { cutoff: Math.min(3800, Math.max(380, freq * 4.8)), q: 2.2 };
      case 'synth':
        return { cutoff: Math.min(2200, Math.max(360, freq * 3.4)), q: 2.0 };
      case 'pluck':
        return { cutoff: Math.min(1800, Math.max(360, freq * 2.8)), q: 2.6 };
      default:
        return { cutoff: 12000, q: 0.7 };
    }
  }

  public updateSynth(params: {
    enabled: boolean;
    frequencies: number[];
    instrument: InstrumentType;
    detuneHz: number;
    reverb: boolean;
    pulse: boolean;
  }): void {
    if (!params.enabled) {
      if (this.pulseInterval !== null) {
        clearInterval(this.pulseInterval);
        this.pulseInterval = null;
      }
      if (this.ctx) {
        const now = this.ctx.currentTime;
        if (this.synthGain) {
          this.synthGain.gain.setTargetAtTime(0, now, 0.06);
        }
        for (const v of this.activeVoices) {
          v.panner?.pan.setTargetAtTime(0, now, 0.05);
        }
        if (this.synthShutdownTimer === null && this.activeVoices.length > 0) {
          this.synthShutdownTimer = window.setTimeout(() => {
            this.synthShutdownTimer = null;
            this.clearSynthVoices();
          }, 220);
        }
      } else {
        this.clearSynthVoices();
      }
      return;
    }

    if (this.synthShutdownTimer !== null) {
      clearTimeout(this.synthShutdownTimer);
      this.synthShutdownTimer = null;
    }

    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    if (this.reverbSend) {
      this.reverbSend.gain.setTargetAtTime(params.reverb ? 0.42 : 0, now, 0.08);
    }
    if (this.synthGain) {
      this.synthGain.gain.setTargetAtTime(0.46, now, 0.08);
    }

    const freqs = params.frequencies.slice(0, 4).map((f) => Math.max(20, Math.min(8000, f)));
    const partials = this.getPartialRatios(params.instrument);
    const rebuildNeeded =
      this.activeVoices.length !== freqs.length ||
      this.lastInstrument !== params.instrument ||
      (this.activeVoices[0] &&
        this.activeVoices[0].oscs.length !== partials.length * (params.detuneHz > 0 ? 2 : 1));

    if (rebuildNeeded) {
      this.clearSynthVoices();
      this.lastInstrument = params.instrument;

      for (let i = 0; i < freqs.length; i++) {
        const f = freqs[i];
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        const fc = this.getFilterCutoff(params.instrument, f);
        filter.frequency.value = fc.cutoff;
        filter.Q.value = fc.q;

        const voiceGain = ctx.createGain();
        const targetVoiceGain = 0.28 / Math.sqrt(freqs.length);
        voiceGain.gain.setValueAtTime(0.0001, now);
        voiceGain.gain.linearRampToValueAtTime(targetVoiceGain, now + 0.010);
        const panner = ctx.createStereoPanner();

        const oscs: OscillatorNode[] = [];
        for (const part of partials) {
          const osc = ctx.createOscillator();
          const pGain = ctx.createGain();
          osc.type = part.type;
          osc.frequency.value = f * part.ratio;
          pGain.gain.value = part.amp;
          osc.connect(pGain);
          pGain.connect(filter);
          osc.start(now);
          oscs.push(osc);

          if (params.detuneHz > 0) {
            const oscDet = ctx.createOscillator();
            const dGain = ctx.createGain();
            oscDet.type = part.type;
            oscDet.frequency.value = (f + params.detuneHz) * part.ratio;
            dGain.gain.value = part.amp * 0.7;
            oscDet.connect(dGain);
            dGain.connect(filter);
            oscDet.start(now);
            oscs.push(oscDet);
          }
        }

        let lfo: OscillatorNode | undefined;
        let lfoGain: GainNode | undefined;
        if (params.instrument === 'bansuri' || params.instrument === 'tanpura') {
          lfo = ctx.createOscillator();
          lfoGain = ctx.createGain();
          lfo.frequency.value = params.instrument === 'bansuri' ? 4.4 : 0.65;
          lfoGain.gain.value = params.instrument === 'bansuri' ? 3.2 : 120;
          lfo.connect(lfoGain);
          if (params.instrument === 'bansuri') {
            for (const o of oscs) {
              lfoGain.connect(o.frequency);
            }
          } else {
            lfoGain.connect(filter.frequency);
          }
          lfo.start(now);
        }

        filter.connect(voiceGain);
        voiceGain.connect(panner);
        panner.connect(this.synthGain!);

        this.activeVoices.push({ oscs, lfo, lfoGain, filter, gain: voiceGain, panner });
      }
    } else {
      for (let i = 0; i < freqs.length; i++) {
        const f = freqs[i];
        const voice = this.activeVoices[i];
        const fc = this.getFilterCutoff(params.instrument, f);
        voice.filter.frequency.setTargetAtTime(fc.cutoff, now, 0.05);

        let oscIdx = 0;
        for (const part of partials) {
          if (voice.oscs[oscIdx]) {
            voice.oscs[oscIdx].frequency.setTargetAtTime(f * part.ratio, now, 0.045);
            oscIdx++;
          }
          if (params.detuneHz > 0 && voice.oscs[oscIdx]) {
            voice.oscs[oscIdx].frequency.setTargetAtTime(
              (f + params.detuneHz) * part.ratio,
              now,
              0.045
            );
            oscIdx++;
          }
        }
      }
    }

    if (params.pulse && this.pulseInterval === null) {
      this.pulseInterval = window.setInterval(() => {
        if (!this.ctx) return;
        this.pulsePhase += 0.14;
        const pan = Math.sin(this.pulsePhase) * 0.75;
        for (const v of this.activeVoices) {
          v.panner?.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.05);
        }
      }, 40);
    } else if (!params.pulse && this.pulseInterval !== null) {
      clearInterval(this.pulseInterval);
      this.pulseInterval = null;
      for (const v of this.activeVoices) {
        v.panner?.pan.setTargetAtTime(0, now, 0.05);
      }
    }
  }

  /**
   * Plays a crisp, expressive acoustic one-shot note when clicking keyboard keys (Tasti).
   */
  public triggerKeyNote(freqHz: number, instrument: InstrumentType, reverb: boolean): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const partials = this.getPartialRatios(instrument);
    const fc = this.getFilterCutoff(instrument, freqHz);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(9000, fc.cutoff * 1.4), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, fc.cutoff * 0.65), now + 1.4);
    filter.Q.value = fc.q;

    const env = ctx.createGain();
    const dur =
      instrument === 'bowl' || instrument === 'tanpura'
        ? 3.4
        : instrument === 'handpan' || instrument === 'piano'
        ? 2.1
        : 1.5;

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.32, now + (instrument === 'bansuri' ? 0.08 : 0.015));
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    filter.connect(env);
    if (this.masterGain) {
      env.connect(this.masterGain);
    } else {
      env.connect(ctx.destination);
    }
    if (reverb && this.reverbSend) {
      env.connect(this.reverbSend);
    }

    for (const part of partials) {
      const osc = ctx.createOscillator();
      const pGain = ctx.createGain();
      osc.type = part.type;
      osc.frequency.setValueAtTime(freqHz * part.ratio, now);
      pGain.gain.value = part.amp;
      osc.connect(pGain);
      pGain.connect(filter);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
  }

  private clearSynthVoices(): void {
    const voices = this.activeVoices;
    this.activeVoices = [];
    if (voices.length === 0) return;

    const ctx = this.ctx;
    const now = ctx?.currentTime ?? 0;
    const fadeSec = 0.012;

    for (const v of voices) {
      try {
        if (ctx) {
          v.gain.gain.cancelScheduledValues(now);
          v.gain.gain.setValueAtTime(Math.max(0.0001, v.gain.gain.value), now);
          v.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
          for (const o of v.oscs) o.stop(now + fadeSec + 0.004);
          v.lfo?.stop(now + fadeSec + 0.004);
        } else {
          for (const o of v.oscs) o.stop();
          v.lfo?.stop();
        }
      } catch {
        // ignore
      }
    }

    window.setTimeout(() => {
      for (const v of voices) {
        try {
          for (const o of v.oscs) o.disconnect();
          v.lfo?.disconnect();
          v.lfoGain?.disconnect();
          v.filter.disconnect();
          v.gain.disconnect();
          v.panner?.disconnect();
        } catch {
          // ignore
        }
      }
    }, 30);
  }

  public getSourceType(): MusicSourceType {
    return this.sourceType;
  }

  public getAudioElement(): HTMLAudioElement | null {
    return this.audioEl;
  }

  public async loadAudioFile(file: File): Promise<HTMLAudioElement> {
    this.stopDemo();
    this.stopMic();
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        throw new Error('AUDIO_CONTEXT_SUSPENDED');
      }
    }

    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.objectUrl = URL.createObjectURL(file);
    this.resetAgc();

    if (!this.audioEl) {
      const el = new Audio();
      el.crossOrigin = 'anonymous';
      el.loop = true;
      this.audioEl = el;
      this.mediaElSource = ctx.createMediaElementSource(el);
      this.mediaElSource.connect(this.musicOutGain!);
    }

    const el = this.audioEl;
    const tunedEl = el as HTMLAudioElement & {
      webkitPreservesPitch?: boolean;
      mozPreservesPitch?: boolean;
    };
    tunedEl.preservesPitch = true;
    tunedEl.webkitPreservesPitch = true;
    tunedEl.mozPreservesPitch = true;
    tunedEl.playbackRate = 1.0;
    this.sourceType = 'file';

    await new Promise<void>((resolve, reject) => {
      const cleanup = () => {
        el.removeEventListener('canplay', onReady);
        el.removeEventListener('loadeddata', onReady);
        el.removeEventListener('error', onError);
      };
      const onReady = () => {
        cleanup();
        resolve();
      };
      const onError = () => {
        cleanup();
        const code = el.error?.code ?? 0;
        reject(new Error(`AUDIO_DECODE_ERROR_${code}`));
      };
      el.addEventListener('canplay', onReady, { once: true });
      el.addEventListener('loadeddata', onReady, { once: true });
      el.addEventListener('error', onError, { once: true });
      el.src = this.objectUrl!;
      el.load();
    });

    await el.play();
    return el;
  }

  public startDemoTrack(): void {
    this.stopMic();
    if (this.audioEl) {
      this.audioEl.pause();
    }
    const ctx = this.ensureContext();
    this.stopDemo();
    this.resetAgc();

    const demoGain = ctx.createGain();
    demoGain.gain.value = 0.85;
    demoGain.connect(this.musicOutGain!);
    this.demoMasterGain = demoGain;
    this.demoPlaying = true;
    this.demoStep = 0;
    this.sourceType = 'demo';

    // Pre-build white-noise buffer once for crisp hi-hats & claps (2-9 kHz highs orb showcase)
    const noiseLen = Math.floor(ctx.sampleRate * 0.25);
    const noiseBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      noiseData[i] = Math.random() * 2 - 1;
    }

    const playNoiseHit = (
      startTime: number,
      dur: number,
      filterType: BiquadFilterType,
      freqHz: number,
      q: number,
      amp: number
    ) => {
      if (!this.ctx || !this.demoMasterGain) return;
      const src = this.ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freqHz, startTime);
      filter.Q.value = q;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(amp, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.demoMasterGain);
      src.start(startTime);
      src.stop(startTime + dur + 0.02);
    };

    // 4-bar full-spectrum showcase: deep 808 sub drops + warm chords + wide melodic sweep + crisp hats/snare
    const chords = [
      [146.83, 220.0, 261.63, 349.23], // Dm7
      [116.54, 174.61, 233.08, 293.66], // Bbmaj7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
    ];
    const bassNotes = [73.42, 58.27, 43.65, 65.41, 82.41, 55.0, 49.0, 61.74];
    const melodySeq = [
      293.66, 440.0, 523.25, 349.23, 220.0, 587.33, 659.25, 392.0,
      233.08, 349.23, 466.16, 587.33, 293.66, 783.99, 698.46, 523.25,
    ];

    const triggerStep = () => {
      if (!this.demoPlaying || !this.ctx || !this.demoMasterGain) return;
      const now = this.ctx.currentTime;
      const stepInBar = this.demoStep % 16;
      const bar = Math.floor(this.demoStep / 16) % chords.length;

      // Kick + 808 Sub-Bass punch (drives Sub / Kick & uBeatPulse)
      if (stepInBar === 0 || stepInBar === 6 || stepInBar === 8 || stepInBar === 14) {
        const kick = this.ctx.createOscillator();
        const kGain = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(135 * this.tuningRatio, now);
        kick.frequency.exponentialRampToValueAtTime(38 * this.tuningRatio, now + 0.16);
        kGain.gain.setValueAtTime(0.62, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        kick.connect(kGain);
        kGain.connect(this.demoMasterGain);
        kick.start(now);
        kick.stop(now + 0.30);

        const subFreq = bassNotes[(bar * 2 + (stepInBar >= 8 ? 1 : 0)) % bassNotes.length] * this.tuningRatio;
        this.playDemoTone(subFreq, now, 0.38, 'triangle', 0.45, 130);
      }

      // Snare / Clap transient (Mid + Highs burst on beats 2 & 4)
      if (stepInBar === 4 || stepInBar === 12) {
        playNoiseHit(now, 0.16, 'bandpass', 2400, 1.3, 0.38);
        this.playDemoTone(185 * this.tuningRatio, now, 0.11, 'triangle', 0.26, 900);
      }

      // Crisp 16th/8th Hi-Hats (3-9 kHz highs orb showcase)
      if (stepInBar % 2 === 1 || stepInBar % 4 === 2) {
        playNoiseHit(now, stepInBar % 4 === 2 ? 0.09 : 0.045, 'highpass', 6200, 1.4, 0.24);
      }

      // Lush Harmony Chords (start of bar & mid-bar swell)
      if (stepInBar === 0 || stepInBar === 8) {
        for (const f of chords[bar]) {
          this.playDemoTone(f * this.tuningRatio, now, 1.05, 'sawtooth', 0.095, 1650);
        }
      }

      // Sweeping Lead Melody across low -> mid -> high octaves (clean YIN pitch tracking)
      if (stepInBar % 2 === 0) {
        const melFreq = melodySeq[(this.demoStep / 2) % melodySeq.length] * this.tuningRatio;
        this.playDemoTone(melFreq, now, 0.26, 'triangle', 0.22, 4200);
      }

      this.demoStep++;
    };

    triggerStep();
    this.demoTimer = window.setInterval(triggerStep, 125); // 120 BPM 16th grid
  }

  private playDemoTone(
    freq: number,
    startTime: number,
    dur: number,
    type: OscillatorType,
    amp: number,
    cutoff: number
  ): void {
    if (!this.ctx || !this.demoMasterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(amp, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.demoMasterGain);

    osc.start(startTime);
    osc.stop(startTime + dur + 0.04);
  }

  public stopDemo(): void {
    this.demoPlaying = false;
    if (this.demoTimer !== null) {
      clearInterval(this.demoTimer);
      this.demoTimer = null;
    }
    const fadingGain = this.demoMasterGain;
    this.demoMasterGain = null;
    if (fadingGain) {
      const ctx = this.ctx;
      if (ctx) {
        const now = ctx.currentTime;
        fadingGain.gain.cancelScheduledValues(now);
        fadingGain.gain.setValueAtTime(Math.max(0.0001, fadingGain.gain.value), now);
        fadingGain.gain.linearRampToValueAtTime(0.0001, now + 0.012);
        window.setTimeout(() => {
          try {
            fadingGain.disconnect();
          } catch {
            // ignore
          }
        }, 30);
      } else {
        try {
          fadingGain.disconnect();
        } catch {
          // ignore
        }
      }
    }
    if (this.sourceType === 'demo') {
      this.sourceType = 'none';
    }
  }

  public isDemoPlaying(): boolean {
    return this.demoPlaying;
  }

  public async startMicrophone(): Promise<void> {
    this.stopDemo();
    if (this.audioEl) {
      this.audioEl.pause();
    }
    const ctx = this.ensureContext();
    this.stopMic();
    this.resetAgc();

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const src = ctx.createMediaStreamSource(stream);
    src.connect(this.analyser!);
    if (this.recordDest) {
      const micRecGain = ctx.createGain();
      micRecGain.gain.value = 1.0;
      src.connect(micRecGain);
      micRecGain.connect(this.recordDest);
      this.micRecordGain = micRecGain;
    }
    this.micStream = stream;
    this.micSource = src;
    this.sourceType = 'mic';
  }

  public stopMic(): void {
    if (this.micRecordGain) {
      try {
        this.micRecordGain.disconnect();
      } catch {
        // ignore
      }
      this.micRecordGain = null;
    }
    if (this.micSource) {
      try {
        this.micSource.disconnect();
      } catch {
        // ignore
      }
      this.micSource = null;
    }
    if (this.micStream) {
      for (const t of this.micStream.getTracks()) t.stop();
      this.micStream = null;
    }
    if (this.sourceType === 'mic') {
      this.sourceType = 'none';
    }
  }

  public stopAllMusic(): void {
    this.stopDemo();
    this.stopMic();
    if (this.audioEl) {
      this.audioEl.pause();
    }
    this.sourceType = 'none';
  }

  /**
   * Time-domain YIN fundamental frequency tracker (30-1000 Hz) normalized by sample rate (44.1/48/96 kHz).
   */
  private detectPitchYin(sampleRate: number): { freqHz: number; confidence: number; rms: number } {
    if (!this.analyser || this.timeBins.length < 4096) {
      return { freqHz: 0, confidence: 0, rms: 0 };
    }
    this.analyser.getFloatTimeDomainData(this.timeBins);
    const tauMin = Math.max(8, Math.floor(sampleRate / 1000));
    const tauMax = Math.min(this.yinBuffer.length - 2, Math.ceil(sampleRate / 30));
    // Fixed ~22 ms integration window regardless of 44.1 / 48 / 96 kHz
    const desiredWindow = Math.max(960, Math.round(sampleRate * 0.022));
    const windowSize = Math.min(desiredWindow, Math.max(512, this.timeBins.length - tauMax - 2));
    const start = Math.max(0, this.timeBins.length - (windowSize + tauMax));

    let rmsSq = 0;
    let dcMean = 0;
    const totalN = windowSize + tauMax;
    for (let i = 0; i < totalN; i++) {
      const s = this.timeBins[start + i];
      dcMean += s;
      rmsSq += s * s;
    }
    dcMean /= totalN;
    const rms = Math.sqrt(Math.max(0, rmsSq / totalN - dcMean * dcMean));
    // Allow quiet acoustic passages (-35 LUFS ~ 0.0022 RMS) while rejecting digital silence
    if (rms < 0.0022) {
      return { freqHz: 0, confidence: 0, rms };
    }

    const yin = this.yinBuffer;
    yin[0] = 1;
    let runningSum = 0;
    let minTau = -1;
    let belowThresh = false;
    let globalMinVal = 10;
    let globalMinTau = tauMin;

    for (let tau = 1; tau <= tauMax; tau++) {
      let diff = 0;
      for (let j = 0; j < windowSize; j++) {
        const a = this.timeBins[start + j] - dcMean;
        const b = this.timeBins[start + j + tau] - dcMean;
        const d = a - b;
        diff += d * d;
      }
      runningSum += diff;
      const cmnd = runningSum > 1e-8 ? (diff * tau) / runningSum : 1;
      yin[tau] = cmnd;

      if (tau >= tauMin) {
        if (cmnd < globalMinVal) {
          globalMinVal = cmnd;
          globalMinTau = tau;
        }
        if (minTau < 0) {
          if (cmnd < 0.16) {
            belowThresh = true;
          } else if (belowThresh) {
            minTau = tau - 1;
          }
          if (belowThresh && tau > tauMin && cmnd > yin[tau - 1]) {
            minTau = tau - 1;
          }
        }
      }
    }

    const bestTau = minTau >= tauMin ? minTau : globalMinVal < 0.25 ? globalMinTau : -1;
    if (bestTau < tauMin || bestTau >= tauMax) {
      return { freqHz: 0, confidence: 0, rms };
    }

    const y0 = yin[bestTau - 1];
    const y1 = yin[bestTau];
    const y2 = yin[bestTau + 1];
    const denom = 2 * (y0 - 2 * y1 + y2);
    const shift = Math.abs(denom) > 1e-5 ? (y0 - y2) / denom : 0;
    const refinedTau = bestTau + Math.max(-0.5, Math.min(0.5, shift));

    return {
      freqHz: sampleRate / refinedTau,
      confidence: Math.max(0, Math.min(1, 1 - yin[bestTau])),
      rms,
    };
  }

  public sampleMusicFeatures(mode: MusicAnalysisMode, sensitivity: number): MusicFeatures {
    const isFilePaused =
      this.sourceType === 'file' &&
      (!this.audioEl || this.audioEl.paused || this.audioEl.ended);
    const isDemoStopped = this.sourceType === 'demo' && !this.demoPlaying;
    if (!this.ctx || !this.analyser || this.sourceType === 'none' || isFilePaused || isDemoStopped) {
      this.smoothSub *= 0.84;
      this.smoothLowMid *= 0.84;
      this.smoothHighMid *= 0.84;
      this.smoothMid *= 0.84;
      this.smoothHigh *= 0.84;
      this.beatPulse *= 0.8;
      if (this.smoothSub < 0.002) this.smoothSub = 0;
      if (this.smoothMid < 0.002) this.smoothMid = 0;
      if (this.smoothHigh < 0.002) this.smoothHigh = 0;
      if (this.beatPulse < 0.002) this.beatPulse = 0;
      this.smoothInputDbfs += (-96 - this.smoothInputDbfs) * 0.25;
      this.smoothLufs += (-70 - this.smoothLufs) * 0.14;
      this.prevFreqBins.fill(0);
      return {
        active: false,
        dominantFreq: this.smoothDomFreq,
        harmonicFreq: this.smoothHarmFreq,
        subEnergy: this.smoothSub,
        midEnergy: this.smoothMid,
        highEnergy: this.smoothHigh,
        overallEnergy: 0,
        beatPulse: this.beatPulse,
        spectralCentroidHz: 220,
        highRealHz: this.smoothHighRealFreq,
        inputDbfs: this.smoothInputDbfs,
        shortTermLufs: this.smoothLufs,
        bandFreqs: [
          this.smoothSubFreq,
          Math.max(140, this.smoothMelFreq),
          Math.max(190, this.smoothHarmFreq),
          this.smoothHighFreq,
        ],
        bandEnergies: [this.smoothSub, this.smoothLowMid, this.smoothHighMid, this.smoothHigh],
      };
    }

    this.analyser.smoothingTimeConstant = mode === 'clean' ? 0.68 : 0.30;
    this.analyser.getFloatFrequencyData(this.freqBins);

    const nyquist = this.ctx.sampleRate / 2;
    const binHz = nyquist / this.freqBins.length;
    const sens = Math.max(0.4, Math.min(2.2, sensitivity));

    // Perceptual K-weighted Float32 dBFS -> magnitude mapping (-82 dBFS floor .. -3 dBFS ceiling)
    const dbToMag = (idx: number, hz: number): number => {
      const db = this.freqBins[idx];
      if (!Number.isFinite(db) || db <= -82) return 0;
      // Simplified ITU-R BS.1770 K-weighting curve (sub-32 Hz gentle roll-off + +2.5 dB presence shelf above 1.5 kHz)
      const kOffset = hz < 35 ? -3.0 * (1 - hz / 35) : hz > 1500 ? Math.min(2.5, ((hz - 1500) / 3500) * 2.5) : 0;
      const adjDb = db + kOffset;
      if (adjDb <= -80) return 0;
      const normDb = Math.max(0, Math.min(1, (adjDb + 80) / 77));
      return Math.pow(normDb, 1.45);
    };

    // Spectral Flux onset detector (kicks in 28-185 Hz + snappy transients across 1.5-9.5 kHz)
    let spectralFluxLow = 0;
    let spectralFluxHigh = 0;
    const maxFluxBin = Math.min(this.freqBins.length - 1, Math.ceil(9500 / binHz));
    for (let i = 1; i <= maxFluxBin; i++) {
      const hz = i * binHz;
      const v = dbToMag(i, hz);
      const posDiff = v - this.prevFreqBins[i];
      if (posDiff > 0.012) {
        if (hz <= 185) spectralFluxLow += posDiff;
        else if (hz >= 1500) spectralFluxHigh += posDiff;
      }
      this.prevFreqBins[i] = v;
    }

    const energyInRange = (
      minHz: number,
      maxHz: number,
      prevPeak: number,
      floorPeak: number
    ): { energy: number; rawLevel: number; peakHz: number; centroidHz: number; nextPeak: number } => {
      const start = Math.max(1, Math.floor(minHz / binHz));
      const end = Math.min(this.freqBins.length - 2, Math.ceil(maxHz / binHz));
      let sum = 0;
      let sumSq = 0;
      let weightedHz = 0;
      let maxVal = 0;
      let maxIdx = start;

      for (let i = start; i <= end; i++) {
        const hz = i * binHz;
        const v = this.prevFreqBins[i] || dbToMag(i, hz);
        sum += v;
        sumSq += v * v;
        weightedHz += v * hz;
        if (v > maxVal) {
          maxVal = v;
          maxIdx = i;
        }
      }
      const count = Math.max(1, end - start + 1);
      const y1 = dbToMag(Math.max(0, maxIdx - 1), Math.max(0, maxIdx - 1) * binHz);
      const y2 = dbToMag(maxIdx, maxIdx * binHz);
      const y3 = dbToMag(Math.min(this.freqBins.length - 1, maxIdx + 1), Math.min(this.freqBins.length - 1, maxIdx + 1) * binHz);
      const denom = y1 - 2 * y2 + y3;
      const delta = Math.abs(denom) > 1e-5 ? (0.5 * (y1 - y3)) / denom : 0;
      const peakHz = (maxIdx + Math.max(-0.5, Math.min(0.5, delta))) * binHz;
      const centroidHz = sum > 0.001 ? weightedHz / sum : (minHz + maxHz) * 0.5;
      const rmsBand = Math.sqrt(sumSq / count);
      // Wide-dynamic-range dual-envelope AGC (handles -35 LUFS classical to -6 LUFS trap without freezing or saturating)
      const rawLevel = Math.min(1, maxVal * 0.54 + Math.min(1, rmsBand * 2.2) * 0.46);
      const releaseAlpha = rawLevel < prevPeak * 0.42 ? 0.075 : 0.020;
      const nextPeak =
        rawLevel > prevPeak
          ? prevPeak * 0.60 + rawLevel * 0.40
          : Math.max(floorPeak, prevPeak * (1.0 - releaseAlpha) + rawLevel * releaseAlpha);
      const normLevel = Math.min(1.30, rawLevel / Math.max(floorPeak, nextPeak));
      const logBoost = Math.log1p(normLevel * 2.1) / Math.log1p(2.1);
      const kneed = Math.tanh(logBoost * (0.64 + 0.38 * sens));
      const shaped = rawLevel > 0.008 ? Math.min(0.98, kneed) : 0;
      return {
        energy: shaped,
        rawLevel,
        peakHz,
        centroidHz,
        nextPeak,
      };
    };

    const sub = energyInRange(28, 130, this.agcSubPeak, 0.025);
    const melBand = energyInRange(140, 1250, this.agcMelPeak, 0.025);
    const lowMid = energyInRange(130, 520, this.agcLowMidPeak, 0.025);
    const highMid = energyInRange(520, 1800, this.agcHighMidPeak, 0.025);
    const high = energyInRange(1800, 9500, this.agcHighPeak, 0.020);
    this.agcSubPeak = sub.nextPeak;
    this.agcMelPeak = melBand.nextPeak;
    this.agcLowMidPeak = lowMid.nextPeak;
    this.agcHighMidPeak = highMid.nextPeak;
    this.agcHighPeak = high.nextPeak;

    const pitchRange = energyInRange(34, 1100, this.agcDomPeak, 0.022);
    this.agcDomPeak = pitchRange.nextPeak;

    const startH = Math.max(1, Math.floor(190 / binHz));
    const endH = Math.min(this.freqBins.length - 2, Math.ceil(2200 / binHz));
    let secVal = 0;
    let secHz = Math.max(190, melBand.peakHz * 1.5);
    for (let i = startH; i <= endH; i++) {
      const hz = i * binHz;
      if (Math.abs(hz - melBand.peakHz) < melBand.peakHz * 0.25) continue;
      const v = this.prevFreqBins[i] || dbToMag(i, hz);
      if (v > secVal) {
        secVal = v;
        secHz = hz;
      }
    }

    const alphaFreq = mode === 'clean' ? 0.16 : 0.36;
    const alphaSubFreq = mode === 'clean' ? 0.15 : 0.32;
    const yinPitch = this.detectPitchYin(this.ctx.sampleRate);

    // Gate frequency updates by real band energy & YIN fundamental so sub-bass kicks actually drive low-order modes
    if (sub.energy > 0.06) {
      const clampedSub = Math.max(30, Math.min(128, sub.peakHz));
      this.smoothSubFreq += (clampedSub - this.smoothSubFreq) * alphaSubFreq;
    }

    const subDominates =
      sub.energy > 0.16 &&
      sub.rawLevel >= melBand.rawLevel * 0.78;

    if (yinPitch.confidence >= 0.72 && yinPitch.freqHz >= 32 && yinPitch.freqHz <= 950) {
      const targetDom =
        subDominates && yinPitch.freqHz > 140
          ? this.smoothSubFreq * 0.65 + yinPitch.freqHz * 0.35
          : yinPitch.freqHz;
      this.smoothDomFreq += (targetDom - this.smoothDomFreq) * Math.max(0.20, alphaFreq);
      if (yinPitch.freqHz >= 135) {
        this.smoothMelFreq += (yinPitch.freqHz - this.smoothMelFreq) * Math.max(0.22, alphaFreq);
      } else if (melBand.energy > 0.05) {
        this.smoothMelFreq += (Math.max(140, melBand.peakHz) - this.smoothMelFreq) * alphaFreq;
      }
    } else {
      if (subDominates) {
        this.smoothDomFreq += (this.smoothSubFreq - this.smoothDomFreq) * Math.max(0.22, alphaFreq);
      } else if (pitchRange.energy > 0.06) {
        this.smoothDomFreq += (pitchRange.peakHz - this.smoothDomFreq) * alphaFreq;
      }
      if (melBand.energy > 0.05) {
        this.smoothMelFreq += (Math.max(140, melBand.peakHz) - this.smoothMelFreq) * alphaFreq;
      }
    }
    if (secVal > 0.04) {
      this.smoothHarmFreq += (secHz - this.smoothHarmFreq) * alphaFreq;
    }
    if (high.energy > 0.06) {
      this.smoothHighRealFreq += (high.centroidHz - this.smoothHighRealFreq) * alphaFreq;
      const mappedHigh =
        220 + (Math.max(0, Math.min(1, (high.centroidHz - 1800) / 6200))) * 400;
      this.smoothHighFreq += (mappedHigh - this.smoothHighFreq) * alphaFreq;
    }

    const envFollow = (cur: number, target: number) => {
      const atk = mode === 'clean' ? 0.56 : 0.80;
      const rel = mode === 'clean' ? 0.18 : 0.40;
      return cur + (target - cur) * (target > cur ? atk : rel);
    };

    this.smoothSub = envFollow(this.smoothSub, sub.energy);
    this.smoothLowMid = envFollow(this.smoothLowMid, lowMid.energy);
    this.smoothHighMid = envFollow(this.smoothHighMid, highMid.energy);
    const midAvg = (this.smoothLowMid + this.smoothHighMid) * 0.5;
    this.smoothMid = envFollow(this.smoothMid, midAvg);
    this.smoothHigh = envFollow(this.smoothHigh, high.energy);

    this.avgSub = this.avgSub * 0.94 + sub.rawLevel * 0.06;
    const diff = Math.max(0, sub.rawLevel - this.avgSub * 1.08) * sens;
    const fluxImpulse = Math.min(1.15, (spectralFluxLow * 0.18 + spectralFluxHigh * 0.028) * sens);
    const onsetEnergy = Math.max(diff * 3.8, fluxImpulse);
    this.beatPulse = Math.max(this.beatPulse * 0.87, Math.min(1.0, onsetEnergy));

    const overall = Math.min(1, this.smoothSub * 0.42 + this.smoothMid * 0.38 + this.smoothHigh * 0.2);

    // Real instantaneous PCM dBFS & BS.1770 K-weighted short-term LUFS estimate
    const rawRms = Math.max(1.58e-5, yinPitch.rms);
    const instDbfs = Math.max(-96, Math.min(0, 20 * Math.log10(rawRms)));
    // K-weighting tilt: high presence boosts perceived loudness slightly while deep sub rolls off
    const kTiltDb = (this.smoothHigh - this.smoothSub) * 2.2 - 0.691;
    const instLufs = Math.max(-70, Math.min(0, instDbfs + kTiltDb));
    this.smoothInputDbfs += (instDbfs - this.smoothInputDbfs) * (instDbfs > this.smoothInputDbfs ? 0.55 : 0.16);
    this.smoothLufs += (instLufs - this.smoothLufs) * (instLufs > this.smoothLufs ? 0.14 : 0.05);

    return {
      active: true,
      dominantFreq: this.smoothDomFreq,
      harmonicFreq: this.smoothHarmFreq,
      subEnergy: this.smoothSub,
      midEnergy: this.smoothMid,
      highEnergy: this.smoothHigh,
      overallEnergy: overall,
      beatPulse: this.beatPulse,
      spectralCentroidHz: (lowMid.centroidHz + highMid.centroidHz) * 0.5,
      highRealHz: this.smoothHighRealFreq,
      inputDbfs: this.smoothInputDbfs,
      shortTermLufs: this.smoothLufs,
      bandFreqs: [
        this.smoothSubFreq,
        Math.max(140, this.smoothMelFreq),
        Math.max(190, this.smoothHarmFreq),
        this.smoothHighFreq,
      ],
      bandEnergies: [this.smoothSub, this.smoothLowMid, this.smoothHighMid, this.smoothHigh],
    };
  }

  public dispose(): void {
    if (this.monumentSwapTimer !== null) {
      clearTimeout(this.monumentSwapTimer);
      this.monumentSwapTimer = null;
    }
    if (this.chakraShutdownTimer !== null) {
      clearTimeout(this.chakraShutdownTimer);
      this.chakraShutdownTimer = null;
    }
    if (this.synthShutdownTimer !== null) {
      clearTimeout(this.synthShutdownTimer);
      this.synthShutdownTimer = null;
    }
    this.clearSynthVoices();
    this.stopChakraSoundscape();
    this.stopAllMusic();
    if (this.pulseInterval !== null) {
      clearInterval(this.pulseInterval);
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private buildPinkNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
      // Smooth 40ms crossfade at seam so loop never clicks
      const fade = Math.min(2048, Math.floor(len * 0.04));
      for (let i = 0; i < fade; i++) {
        const t = i / fade;
        data[i] = data[i] * t + data[len - fade + i] * (1 - t);
      }
    }
    return buf;
  }

  public stopChakraSoundscape(): void {
    if (this.chakraAmbTimer !== null) {
      clearInterval(this.chakraAmbTimer);
      this.chakraAmbTimer = null;
    }
    for (const stopFn of this.chakraAmbStops) {
      try {
        stopFn();
      } catch {
        // ignore
      }
    }
    this.chakraAmbStops = [];
    for (const node of this.chakraAmbNodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.chakraAmbNodes = [];
    for (const osc of [...this.chakraPadOscs, ...this.chakraOmOscs]) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore
      }
    }
    this.chakraPadOscs = [];
    this.chakraOmOscs = [];
    try {
      this.chakraAmbGain?.disconnect();
      this.chakraOmGain?.disconnect();
      this.chakraMasterGain?.disconnect();
    } catch {
      // ignore
    }
    this.chakraAmbGain = null;
    this.chakraOmGain = null;
    this.chakraMasterGain = null;
    this.chakraCurrentAmb = null;
    this.chakraCurrentFreq = 0;
  }

  /**
   * Lush soothing Chakra soundscape:
   * - Soft velvet harmonic pad tuned to chakraHz (zero harsh high-frequency ringing)
   * - Toggleable 136.1 Hz + 68.05 Hz Om drone layer
   * - Procedural stereo ambience: Ocean waves, Forest Brook, Campfire, Spring Meadow, Singing Bowl, Space, Tambura
   */
  public updateChakraSoundscape(params: {
    enabled: boolean;
    freqHz: number;
    omEnabled: boolean;
    ambience: Exclude<ChakraAmbience, 'auto'>;
    volume: number;
  }): void {
    if (!params.enabled) {
      if (this.chakraMasterGain && this.ctx) {
        this.chakraMasterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.045);
        if (this.chakraShutdownTimer === null) {
          this.chakraShutdownTimer = window.setTimeout(() => {
            this.chakraShutdownTimer = null;
            this.stopChakraSoundscape();
          }, 190);
        }
      } else {
        this.stopChakraSoundscape();
      }
      if (this.chakraAmbTimer !== null) {
        clearInterval(this.chakraAmbTimer);
        this.chakraAmbTimer = null;
      }
      return;
    }

    if (this.chakraShutdownTimer !== null) {
      clearTimeout(this.chakraShutdownTimer);
      this.chakraShutdownTimer = null;
    }

    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const vol = Math.max(0, Math.min(1, params.volume));
    const safeHz = Math.max(60, Math.min(1600, params.freqHz));

    if (!this.chakraMasterGain) {
      const m = ctx.createGain();
      m.gain.setValueAtTime(0.0001, now);
      m.connect(this.masterGain!);
      if (this.reverbSend) {
        m.connect(this.reverbSend);
      }
      this.chakraMasterGain = m;

      // Soft warm Chakra harmonic pad (fundamental + gentle sub-octave/octave + +-1.1Hz spatial warmth)
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = Math.min(2200, Math.max(520, safeHz * 2.4));
      padFilter.Q.value = 0.65;
      this.chakraPadFilter = padFilter;
      const padGain = ctx.createGain();
      padGain.gain.value = 0.24;
      padFilter.connect(padGain);
      padGain.connect(m);

      const padDefs: Array<{ mul: number; detune: number; amp: number; type: OscillatorType }> = [
        { mul: 1.0, detune: -1.1, amp: 0.48, type: 'sine' },
        { mul: 1.0, detune: 1.1, amp: 0.48, type: 'sine' },
        { mul: 0.5, detune: 0, amp: 0.26, type: 'sine' },
        { mul: 1.498, detune: 0, amp: 0.08, type: 'sine' },
        { mul: 2.0, detune: 0, amp: 0.07, type: 'sine' },
      ];
      for (const d of padDefs) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = d.type;
        osc.frequency.value = safeHz * d.mul + d.detune;
        g.gain.value = d.amp;
        osc.connect(g);
        g.connect(padFilter);
        osc.start(now);
        this.chakraPadOscs.push(osc);
      }

      // Smooth breathing swell on Om & pad (~0.1 Hz 10s cycle)
      const omGain = ctx.createGain();
      omGain.gain.value = params.omEnabled ? 0.16 : 0.0001;
      const omFilter = ctx.createBiquadFilter();
      omFilter.type = 'lowpass';
      omFilter.frequency.value = 340;
      omFilter.connect(omGain);
      omGain.connect(m);
      this.chakraOmGain = omGain;

      for (const [hz, amp, type] of [
        [136.1, 0.55, 'sine'],
        [68.05, 0.45, 'sine'],
        [204.15, 0.14, 'triangle'],
      ] as Array<[number, number, OscillatorType]>) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.value = hz;
        g.gain.value = amp;
        osc.connect(g);
        g.connect(omFilter);
        osc.start(now);
        this.chakraOmOscs.push(osc);
      }

      const ambGain = ctx.createGain();
      ambGain.gain.value = 0.34;
      ambGain.connect(m);
      this.chakraAmbGain = ambGain;
      this.chakraAmbNodes.push(padFilter, padGain, omFilter);
      this.chakraCurrentFreq = safeHz;
    }

    // Update target volume, Om toggle, and smooth chakra pitch glide
    this.chakraMasterGain.gain.setTargetAtTime(vol * 0.72, now, 0.16);
    if (this.chakraOmGain) {
      this.chakraOmGain.gain.setTargetAtTime(params.omEnabled ? 0.18 : 0.0, now, 0.22);
    }

    if (Math.abs(this.chakraCurrentFreq - safeHz) > 0.2 && this.chakraPadOscs.length >= 5) {
      const mulDet = [
        [1.0, -1.1],
        [1.0, 1.1],
        [0.5, 0],
        [1.498, 0],
        [2.0, 0],
      ];
      for (let i = 0; i < 5; i++) {
        this.chakraPadOscs[i].frequency.setTargetAtTime(safeHz * mulDet[i][0] + mulDet[i][1], now, 0.18);
      }
      if (this.chakraPadFilter) {
        this.chakraPadFilter.frequency.setTargetAtTime(
          Math.min(2200, Math.max(520, safeHz * 2.4)),
          now,
          0.18
        );
      }
      for (const sOsc of this.chakraSpaceOscs) {
        sOsc.osc.frequency.setTargetAtTime(safeHz * sOsc.mul, now, 0.18);
      }
      this.chakraCurrentFreq = safeHz;
    }

    // Rebuild ambient background texture only when ambience mode changes or timer paused
    if (this.chakraCurrentAmb !== params.ambience || (params.ambience !== 'off' && this.chakraAmbTimer === null && (params.ambience === 'campfire' || params.ambience === 'meadow' || params.ambience === 'bowl' || params.ambience === 'tambura'))) {
      if (this.chakraAmbTimer !== null) {
        clearInterval(this.chakraAmbTimer);
        this.chakraAmbTimer = null;
      }
      for (const stopFn of this.chakraAmbStops) {
        try {
          stopFn();
        } catch {
          // ignore
        }
      }
      this.chakraAmbStops = [];
      this.chakraSpaceOscs = [];
      this.chakraCurrentAmb = params.ambience;

      const ambGain = this.chakraAmbGain;
      if (ambGain && params.ambience !== 'off') {
        const pink = this.buildPinkNoiseBuffer(ctx, 5);
        const startNoise = (filterType: BiquadFilterType, freq: number, q: number, level: number) => {
          const src = ctx.createBufferSource();
          src.buffer = pink;
          src.loop = true;
          const flt = ctx.createBiquadFilter();
          flt.type = filterType;
          flt.frequency.value = freq;
          flt.Q.value = q;
          const g = ctx.createGain();
          g.gain.value = level;
          src.connect(flt);
          flt.connect(g);
          g.connect(ambGain);
          src.start(now);
          this.chakraAmbStops.push(() => {
            src.stop();
            src.disconnect();
            flt.disconnect();
            g.disconnect();
          });
          return { flt, g };
        };

        if (params.ambience === 'ocean') {
          const { flt, g } = startNoise('lowpass', 360, 0.7, 0.55);
          const lfo = ctx.createOscillator();
          lfo.frequency.value = 0.11; // ~9s ocean surf swell
          const fMod = ctx.createGain();
          fMod.gain.value = 260;
          const gMod = ctx.createGain();
          gMod.gain.value = 0.34;
          lfo.connect(fMod);
          lfo.connect(gMod);
          fMod.connect(flt.frequency);
          gMod.connect(g.gain);
          lfo.start(now);
          this.chakraAmbStops.push(() => {
            lfo.stop();
            lfo.disconnect();
            fMod.disconnect();
            gMod.disconnect();
          });
        } else if (params.ambience === 'brook') {
          const { flt } = startNoise('bandpass', 920, 1.4, 0.45);
          startNoise('lowpass', 420, 0.6, 0.30);
          const lfo = ctx.createOscillator();
          lfo.frequency.value = 1.9;
          const fMod = ctx.createGain();
          fMod.gain.value = 280;
          lfo.connect(fMod);
          fMod.connect(flt.frequency);
          lfo.start(now);
          this.chakraAmbStops.push(() => {
            lfo.stop();
            lfo.disconnect();
            fMod.disconnect();
          });
        } else if (params.ambience === 'campfire') {
          startNoise('lowpass', 240, 0.6, 0.48);
          this.chakraAmbTimer = window.setInterval(() => {
            if (!this.ctx || !this.chakraAmbGain) return;
            if (Math.random() > 0.45) return;
            const tNow = this.ctx.currentTime;
            const click = this.ctx.createBufferSource();
            click.buffer = pink;
            const hp = this.ctx.createBiquadFilter();
            hp.type = 'bandpass';
            hp.frequency.value = 1800 + Math.random() * 2400;
            hp.Q.value = 3.5;
            const cg = this.ctx.createGain();
            cg.gain.setValueAtTime(0.0001, tNow);
            cg.gain.linearRampToValueAtTime(0.18 + Math.random() * 0.14, tNow + 0.004);
            cg.gain.exponentialRampToValueAtTime(0.0001, tNow + 0.045);
            click.connect(hp);
            hp.connect(cg);
            cg.connect(this.chakraAmbGain);
            click.start(tNow, Math.random() * 2.5, 0.06);
          }, 190);
        } else if (params.ambience === 'meadow') {
          const { flt } = startNoise('bandpass', 520, 0.9, 0.25);
          const lfo = ctx.createOscillator();
          lfo.frequency.value = 0.22;
          const fMod = ctx.createGain();
          fMod.gain.value = 190;
          lfo.connect(fMod);
          fMod.connect(flt.frequency);
          lfo.start(now);
          this.chakraAmbStops.push(() => {
            lfo.stop();
            lfo.disconnect();
            fMod.disconnect();
          });
          this.chakraAmbTimer = window.setInterval(() => {
            if (!this.ctx || !this.chakraAmbGain) return;
            const tNow = this.ctx.currentTime;
            const base = this.chakraCurrentFreq || safeHz;
            const note = base * [1, 1.25, 1.5, 2][Math.floor(Math.random() * 4)];
            const o = this.ctx.createOscillator();
            const og = this.ctx.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(note, tNow);
            og.gain.setValueAtTime(0.0001, tNow);
            og.gain.linearRampToValueAtTime(0.06, tNow + 0.35);
            og.gain.exponentialRampToValueAtTime(0.0001, tNow + 2.8);
            o.connect(og);
            og.connect(this.chakraAmbGain);
            o.start(tNow);
            o.stop(tNow + 2.9);
          }, 3200);
        } else if (params.ambience === 'bowl') {
          const hitBowl = () => {
            if (!this.ctx || !this.chakraAmbGain) return;
            const tNow = this.ctx.currentTime;
            const base = this.chakraCurrentFreq || safeHz;
            for (const [ratio, amp] of [
              [1.0, 0.14],
              [2.0, 0.05],
              [3.0, 0.025],
            ] as Array<[number, number]>) {
              const o = this.ctx.createOscillator();
              const og = this.ctx.createGain();
              o.type = 'sine';
              o.frequency.setValueAtTime(base * 0.5 * ratio, tNow);
              og.gain.setValueAtTime(0.0001, tNow);
              og.gain.linearRampToValueAtTime(amp, tNow + 0.08);
              og.gain.exponentialRampToValueAtTime(0.0001, tNow + 4.4);
              o.connect(og);
              og.connect(this.chakraAmbGain);
              o.start(tNow);
              o.stop(tNow + 4.5);
            }
          };
          hitBowl();
          this.chakraAmbTimer = window.setInterval(hitBowl, 4600);
        } else if (params.ambience === 'space') {
          startNoise('lowpass', 220, 0.5, 0.24);
          for (const mul of [0.25, 0.75, 1.25]) {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = 'sine';
            o.frequency.value = safeHz * mul;
            g.gain.value = 0.07;
            o.connect(g);
            g.connect(ambGain);
            o.start(now);
            this.chakraSpaceOscs.push({ osc: o, mul });
            this.chakraAmbStops.push(() => {
              o.stop();
              o.disconnect();
              g.disconnect();
            });
          }
        } else if (params.ambience === 'tambura') {
          const pluckTanpura = () => {
            if (!this.ctx || !this.chakraAmbGain) return;
            const tNow = this.ctx.currentTime;
            const base = this.chakraCurrentFreq || safeHz;
            const freqs = [base * 0.5, base * 0.75, base * 0.5, base * 0.25];
            freqs.forEach((fVal, idx) => {
              const start = tNow + idx * 0.55;
              const o = this.ctx!.createOscillator();
              const flt = this.ctx!.createBiquadFilter();
              const og = this.ctx!.createGain();
              o.type = 'triangle';
              o.frequency.setValueAtTime(fVal, start);
              flt.type = 'lowpass';
              flt.frequency.setValueAtTime(880, start);
              og.gain.setValueAtTime(0.0001, start);
              og.gain.linearRampToValueAtTime(0.11, start + 0.14);
              og.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);
              o.connect(flt);
              flt.connect(og);
              og.connect(this.chakraAmbGain!);
              o.start(start);
              o.stop(start + 2.3);
            });
          };
          pluckTanpura();
          this.chakraAmbTimer = window.setInterval(pluckTanpura, 2600);
        }
      }
    }
  }
}
