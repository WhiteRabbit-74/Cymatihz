import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CymaticsAudioEngine } from './audio/audioEngine';
import {
  CHORD_INTERVALS,
  MYSTERY_PRESETS,
  SCALES,
  getChordFrequencies,
  loadCustomMysteries,
  parseCustomMysteryFromHash,
  parseHashState,
  saveCustomMysteries,
  serializeStateToHash,
} from './audio/musicTheory';
import { CHAKRA_PRESETS, ChakraPreset } from './audio/chakras';
import { ChakraOverlay } from './components/ChakraOverlay';
import { IntroParticles } from './components/IntroParticles';
import { PlaygroundUI } from './components/PlaygroundUI';
import { SandTableCanvas } from './components/SandTableCanvas';
import { CymaticsCanvas } from './engine/CymaticsCanvas';
import { UI_STRINGS } from './i18n/translations';
import {
  DEFAULT_SAND_TABLE_CONFIG,
  SAND_RATIO_PRESETS,
  SAND_RIM_THEMES,
  SandPatternMode,
  SandRimMode,
  SandTableConfig,
} from './engine/sandTableMath';
import {
  ParsedGlbMesh,
  SampledGeometryData,
  parseAndVoxelizeGLB,
  sampleParsedGlbPoints,
} from './engine/meshSampler';
import {
  ChordName,
  ContainerShape,
  CymaticsState,
  DEFAULT_STATE,
  GRAINS_COUNT_MAP,
  MirrorMode,
  MusicFeatures,
  MusicSourceType,
  MysteryPreset,
  OrbitMode,
  QualityPreset,
  ScaleName,
} from './types/cymatics';

const INITIAL_MUSIC_FEATURES: MusicFeatures = {
  active: false,
  dominantFreq: 117,
  harmonicFreq: 234,
  subEnergy: 0,
  midEnergy: 0,
  highEnergy: 0,
  overallEnergy: 0,
  beatPulse: 0,
  spectralCentroidHz: 220,
  highRealHz: 3200,
  inputDbfs: -96,
  shortTermLufs: -70,
  bandFreqs: [65, 220, 440, 320],
  bandEnergies: [0, 0, 0, 0],
};

function mergeCustomMysteryList(list: MysteryPreset[], shared: MysteryPreset | null): MysteryPreset[] {
  if (!shared) return list;
  const exists = list.some(
    (m) =>
      m.id === shared.id ||
      (m.name === shared.name &&
        Math.abs(m.freqHz - shared.freqHz) < 0.01 &&
        m.recommendedShape === shared.recommendedShape)
  );
  if (exists) return list;
  const next = [shared, ...list];
  saveCustomMysteries(next);
  return next;
}

function mergeParsedHash(
  base: CymaticsState,
  parsed: Partial<CymaticsState>,
  rawHash: string,
  availableMysteries: MysteryPreset[] = MYSTERY_PRESETS
): CymaticsState {
  const next: CymaticsState = { ...base, ...parsed };
  const hasExplicitFreq = /[?#&]f=/.test(rawHash);
  const hasExplicitShape = /[?#&]shape=/.test(rawHash);
  if (next.mode === 'chakras') {
    const ch = CHAKRA_PRESETS.find((c) => c.id === next.chakraId) ?? CHAKRA_PRESETS[0];
    if (!hasExplicitFreq) next.freqHz = ch.freqHz;
    if (!/[?#&]color=/.test(rawHash)) next.particleColor = ch.color;
    next.colorTheme = 'custom';
  } else if (next.mode === 'mysteries') {
    const m = availableMysteries.find((p) => p.id === next.mysteryId);
    if (m) {
      if (!hasExplicitFreq) next.freqHz = m.freqHz;
      if (!hasExplicitShape) next.shape = m.recommendedShape;
    }
  }
  if (next.shape === 'chladni_circle' || next.shape === 'chladni_square') {
    next.chordLayout = 'layers';
    next.gridFocusBand = 'all';
    next.orbit = 'still';
    if (next.shape === 'chladni_square') {
      next.plateMedium = 'metal';
    }
  }
  return next;
}

export function App() {
  const initialCustomMysteries = useMemo(() => {
    const local = loadCustomMysteries();
    const shared = parseCustomMysteryFromHash();
    return mergeCustomMysteryList(local, shared);
  }, []);

  const [state, setState] = useState<CymaticsState>(() => {
    let savedLang: 'it' | 'en' = 'it';
    try {
      const qLang = new URLSearchParams(window.location.search).get('lang');
      if (qLang === 'en' || qLang === 'it') {
        savedLang = qLang;
      } else {
        const stored =
          window.localStorage.getItem('cymatihz_lang_v1') ??
          window.localStorage.getItem('psymatic_orbs_lang_v1');
        if (stored === 'en' || stored === 'it') savedLang = stored;
      }
    } catch {
      // ignore
    }
    return mergeParsedHash(
      { ...DEFAULT_STATE, language: savedLang },
      parseHashState(),
      window.location.hash,
      [...initialCustomMysteries, ...MYSTERY_PRESETS]
    );
  });

  useEffect(() => {
    document.documentElement.lang = state.language;
    try {
      window.localStorage.setItem('cymatihz_lang_v1', state.language);
    } catch {
      // ignore
    }
  }, [state.language]);

  const handlePauseMusicRef = useRef<() => void>(() => {});

  const [customMysteries, setCustomMysteries] = useState<MysteryPreset[]>(initialCustomMysteries);

  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseHashState();
      const shared = parseCustomMysteryFromHash(window.location.hash);
      if (shared) {
        setCustomMysteries((prev) => mergeCustomMysteryList(prev, shared));
      }
      if (Object.keys(parsed).length > 0 || shared) {
        if (parsed.mode === 'freqs' || parsed.mode === 'mysteries' || parsed.mode === 'chakras' || parsed.mode === 'tools') {
          handlePauseMusicRef.current();
        }
        const avail = [...(shared ? [shared] : []), ...customMysteries, ...MYSTERY_PRESETS];
        setState((prev) =>
          mergeParsedHash(
            { ...DEFAULT_STATE, language: prev.language },
            parsed,
            window.location.hash,
            avail
          )
        );
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [customMysteries]);
  const allMysteries = useMemo(
    () => [...customMysteries, ...MYSTERY_PRESETS],
    [customMysteries]
  );

  const audioEngine = useMemo(() => new CymaticsAudioEngine(), []);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sandCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const [sandTableConfig, setSandTableConfig] = useState<SandTableConfig>(DEFAULT_SAND_TABLE_CONFIG);
  const [sandIsDrawing, setSandIsDrawing] = useState(false);
  const [sandSmoothSignal, setSandSmoothSignal] = useState(0);
  const [sandFinishSignal, setSandFinishSignal] = useState(0);
  const [sandProgressPct, setSandProgressPct] = useState(0);

  const [musicFeatures, setMusicFeatures] = useState<MusicFeatures>(INITIAL_MUSIC_FEATURES);
  const [musicSource, setMusicSource] = useState<MusicSourceType>('none');
  const [loadedTrackName, setLoadedTrackName] = useState<string | null>(null);
  const [isTrackPlaying, setIsTrackPlaying] = useState(false);
  const [trackProgress, setTrackProgress] = useState({ current: 0, duration: 0 });

  const [customGlbParsed, setCustomGlbParsed] = useState<ParsedGlbMesh | null>(null);
  const customGlbData: SampledGeometryData | null = useMemo(
    () => (customGlbParsed ? sampleParsedGlbPoints(customGlbParsed, GRAINS_COUNT_MAP[state.grains]) : null),
    [customGlbParsed, state.grains]
  );
  const [loadedGlbName, setLoadedGlbName] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [showIntro, setShowIntro] = useState(() => {
    try {
      return !window.location.hash.includes('mode=') && !window.location.search.includes('skipIntro=1');
    } catch {
      return true;
    }
  });
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [isSweeping, setIsSweeping] = useState(false);
  const sweepFreqRef = useRef(state.freqHz);
  const toastTimerRef = useRef<number>(0);
  const [lastImpulseAt, setLastImpulseAt] = useState(0);
  const [effectiveQuality, setEffectiveQuality] = useState<Exclude<QualityPreset, 'auto'>>('low');
  const [cameraMoved, setCameraMoved] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const resetCameraRef = useRef<(() => void) | null>(null);

  const showToast = useCallback((msg: string) => {
    setStatusToast(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setStatusToast((cur) => (cur === msg ? null : cur));
    }, 2800);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);

  const handleDismissIntro = useCallback(() => setShowIntro(false), []);

  // Reset Sand Table drawing/finish signals whenever entering or leaving a Tool workspace so tools ALWAYS start paused & fresh
  useEffect(() => {
    setSandIsDrawing(false);
    setSandFinishSignal(0);
  }, [state.mode, state.activeTool]);

  useEffect(() => {
    if (!isSweeping) {
      sweepFreqRef.current = state.freqHz;
    }
  }, [isSweeping, state.freqHz]);

  // Reset 4-Orb chord layout when leaving Music/Freqs mode so other modes never stay stuck in 2x2 split
  useEffect(() => {
    const allowsGrid = state.mode === 'music' || state.mode === 'freqs';
    if (!allowsGrid && (state.chordLayout !== 'layers' || state.gridFocusBand !== 'all')) {
      setState((prev) =>
        prev.mode !== 'music' &&
        prev.mode !== 'freqs' &&
        (prev.chordLayout !== 'layers' || prev.gridFocusBand !== 'all')
          ? { ...prev, chordLayout: 'layers', gridFocusBand: 'all' }
          : prev
      );
    }
  }, [state.mode, state.chordLayout, state.gridFocusBand]);

  // Smooth continuous frequency Auto-Sweep (only active in Freqs mode)
  useEffect(() => {
    if (state.mode !== 'freqs' && isSweeping) {
      setIsSweeping(false);
    }
  }, [state.mode, isSweeping]);

  useEffect(() => {
    if (!isSweeping || state.mode !== 'freqs') return;
    let rafId = 0;
    let dir = 1;
    let lastTs = performance.now();
    let lastUiSync = lastTs;
    let lastAudioSync = lastTs;

    const step = (now: number) => {
      const dt = Math.min(Math.max((now - lastTs) / 1000, 0), 0.05);
      lastTs = now;

      let next = sweepFreqRef.current * Math.pow(2, dir * dt * 0.16);
      if (next > 2000) {
        next = 2000;
        dir = -1;
      } else if (next < 20) {
        next = 20;
        dir = 1;
      }
      sweepFreqRef.current = next;

      if (state.soundOn && now - lastAudioSync >= 45) {
        lastAudioSync = now;
        const freqs = getChordFrequencies(next, state.chord, state.scale, state.tuningHz);
        audioEngine.updateSynth({
          enabled: true,
          frequencies: freqs,
          instrument: state.instrument,
          detuneHz: state.detuneHz,
          reverb: state.reverb,
          pulse: state.pulse,
        });
      }

      if (now - lastUiSync >= 140) {
        lastUiSync = now;
        setState((prev) => (prev.mode === 'freqs' ? { ...prev, freqHz: next } : prev));
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [
    isSweeping,
    state.mode,
    state.soundOn,
    state.chord,
    state.scale,
    state.tuningHz,
    state.instrument,
    state.detuneHz,
    state.reverb,
    state.pulse,
    audioEngine,
  ]);

  const handleStopSweep = useCallback(() => {
    setIsSweeping(false);
    const landedHz = sweepFreqRef.current;
    setState((prev) => (prev.mode === 'freqs' ? { ...prev, freqHz: landedHz } : prev));
  }, []);

  const handleToggleSweep = useCallback(() => {
    if (isSweeping) {
      handleStopSweep();
    } else {
      sweepFreqRef.current = 20;
      setState((p) => ({ ...p, mode: 'freqs', freqHz: 20 }));
      setIsSweeping(true);
    }
  }, [handleStopSweep, isSweeping]);

  const handleTriggerKeyNote = useCallback(
    (freqHz: number) => {
      setIsSweeping(false);
      setLastImpulseAt(performance.now());
      setState((prev) => ({ ...prev, mode: 'freqs', freqHz }));
      audioEngine.triggerKeyNote(freqHz, state.instrument, state.reverb);
    },
    [audioEngine, state.instrument, state.reverb]
  );

  useEffect(() => {
    if (isSweeping) return;
    const isMusicPlaybackRunning =
      musicSource === 'demo' ||
      musicSource === 'mic' ||
      (musicSource === 'file' && isTrackPlaying);
    const shouldPlaySynth =
      state.soundOn &&
      state.mode !== 'music' &&
      state.mode !== 'chakras' &&
      state.mode !== 'tools' &&
      !isMusicPlaybackRunning;
    const activeFreqHz = isSweeping ? sweepFreqRef.current : state.freqHz;
    const isMysteryMode = state.mode === 'mysteries';
    const freqs =
      isMysteryMode
        ? [activeFreqHz]
        : getChordFrequencies(activeFreqHz, state.chord, state.scale, state.tuningHz);

    audioEngine.updateSynth({
      enabled: shouldPlaySynth,
      frequencies: freqs,
      instrument: isMysteryMode ? 'pure' : state.instrument,
      detuneHz: isMysteryMode ? 0 : state.detuneHz,
      reverb: state.reverb,
      pulse: isMysteryMode ? false : state.pulse,
    });

    const activeChakra =
      CHAKRA_PRESETS.find((c) => c.id === state.chakraId) ?? CHAKRA_PRESETS[3];
    const resolvedAmbience =
      state.chakraAmbience === 'auto' ? activeChakra.defaultAmbience : state.chakraAmbience;

    audioEngine.setTuningHz(state.tuningHz);
    audioEngine.updateChakraSoundscape({
      enabled: state.soundOn && state.mode === 'chakras' && !isMusicPlaybackRunning,
      freqHz: state.freqHz,
      omEnabled: state.chakraOm,
      ambience: resolvedAmbience,
      volume: state.chakraVolume,
    });
  }, [
    audioEngine,
    state.soundOn,
    state.mode,
    musicSource,
    isTrackPlaying,
    state.freqHz,
    state.chord,
    state.scale,
    state.tuningHz,
    state.instrument,
    state.detuneHz,
    state.reverb,
    state.pulse,
    state.chakraId,
    state.chakraOm,
    state.chakraAmbience,
    state.chakraVolume,
  ]);

  useEffect(() => {
    audioEngine.setTuningHz(state.tuningHz);
  }, [audioEngine, state.tuningHz]);

  useEffect(() => {
    audioEngine.setMusicReverb(state.reverb);
  }, [audioEngine, state.reverb]);

  useEffect(() => {
    audioEngine.setMasterVolume(state.masterVolume);
  }, [audioEngine, state.masterVolume]);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const w = window as unknown as { __cymatihzAudioDebug?: () => ReturnType<typeof audioEngine.getDebugInfo> };
    w.__cymatihzAudioDebug = () => audioEngine.getDebugInfo();
    return () => {
      delete w.__cymatihzAudioDebug;
    };
  }, [audioEngine]);

  useEffect(() => {
    audioEngine.setMonumentAcoustics(state.shape);
  }, [audioEngine, state.shape]);

  useEffect(() => {
    if (isSweeping) return;
    const activeCustom =
      state.mode === 'mysteries'
        ? customMysteries.find((m) => m.id === state.mysteryId) ?? null
        : null;
    const hash = serializeStateToHash(state, activeCustom);
    if (window.location.hash !== hash) {
      window.history.replaceState(null, '', hash);
    }
  }, [state, isSweeping, customMysteries]);

  useEffect(() => {
    if (musicSource !== 'file') return;
    const id = window.setInterval(() => {
      const el = audioEngine.getAudioElement();
      if (el) {
        setIsTrackPlaying(!el.paused);
        setTrackProgress({
          current: Number.isFinite(el.currentTime) ? el.currentTime : 0,
          duration: Number.isFinite(el.duration) ? el.duration : 0,
        });
      }
    }, 250);
    return () => clearInterval(id);
  }, [audioEngine, musicSource]);

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      audioEngine.dispose();
    };
  }, [audioEngine]);

  const handleAddCustomMystery = useCallback(
    (preset: Omit<MysteryPreset, 'id' | 'isCustom'>) => {
      const created: MysteryPreset = {
        ...preset,
        id: `custom-${Date.now()}`,
        isCustom: true,
      };
      setCustomMysteries((prev) => {
        const next = [created, ...prev];
        saveCustomMysteries(next);
        return next;
      });
      setState((prev) => ({
        ...prev,
        mode: 'mysteries',
        mysteryId: created.id,
        freqHz: created.freqHz,
        shape: created.recommendedShape,
      }));
      showToast(
        state.language === 'en'
          ? `Added to Mysteries: ${created.name}`
          : `Aggiunto in Mysteries: ${created.name}`
      );
    },
    [showToast, state.language]
  );

  const handleDeleteCustomMystery = useCallback(
    (id: string) => {
      setCustomMysteries((prev) => {
        const next = prev.filter((item) => item.id !== id);
        saveCustomMysteries(next);
        if (state.mysteryId === id) {
          const fallback = next[0] ?? MYSTERY_PRESETS[0];
          const fbPlate =
            fallback.recommendedShape === 'chladni_circle' ||
            fallback.recommendedShape === 'chladni_square';
          setState((p) => ({
            ...p,
            mysteryId: fallback.id,
            freqHz: fallback.freqHz,
            shape: fallback.recommendedShape,
            chord: 'Single',
            chordLayout: 'layers',
            angle: fbPlate ? 'above' : p.angle === 'above' ? 'symmetrical' : p.angle,
            orbit: fbPlate ? 'still' : p.orbit,
          }));
        }
        return next;
      });
      showToast(state.language === 'en' ? 'Preset deleted' : 'Preset eliminato');
    },
    [showToast, state.language, state.mysteryId]
  );

  const handleExportCustomMysteries = useCallback(() => {
    const blob = new Blob([JSON.stringify(customMysteries, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cymatihz-admin-presets-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      state.language === 'en'
        ? 'Admin preset library exported (.json)'
        : 'Libreria Admin esportata (.json)'
    );
  }, [customMysteries, showToast, state.language]);

  const handleImportCustomMysteries = useCallback(
    async (file: File) => {
      try {
        const txt = await file.text();
        const parsed = JSON.parse(txt);
        if (!Array.isArray(parsed)) throw new Error('Invalid JSON');
        const valid: MysteryPreset[] = parsed
          .filter((p) => p && typeof p.name === 'string' && typeof p.freqHz === 'number')
          .map((p, idx) => ({
            id: p.id || `imported-${Date.now()}-${idx}`,
            category: p.category || 'monuments',
            evidenceType: p.evidenceType || 'symbolic',
            name: p.name,
            subtitle: p.subtitle || `${p.freqHz} Hz`,
            freqHz: p.freqHz,
            recommendedShape: p.recommendedShape || 'sphere',
            description: p.description || '',
            isCustom: true,
          }));
        setCustomMysteries((prev) => {
          const next = [...valid, ...prev];
          saveCustomMysteries(next);
          return next;
        });
        showToast(
          state.language === 'en'
            ? `Imported ${valid.length} presets`
            : `Importati ${valid.length} preset`
        );
      } catch {
        showToast(
          state.language === 'en'
            ? 'Could not import JSON file'
            : 'Impossibile importare il file JSON'
        );
      }
    },
    [showToast, state.language]
  );

  const handleUploadAudio = useCallback(
    async (file: File) => {
      try {
        await audioEngine.loadAudioFile(file);
        setMusicSource('file');
        setLoadedTrackName(file.name);
        setIsTrackPlaying(true);
        setState((prev) => ({
          ...prev,
          mode: prev.mode === 'tools' ? 'tools' : 'music',
          soundOn: false,
        }));
        showToast(
          state.language === 'en' ? `Playing: ${file.name}` : `In riproduzione: ${file.name}`
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const friendly =
          msg === 'AUDIO_CONTEXT_SUSPENDED'
            ? state.language === 'en'
              ? 'Audio output suspended by browser — click once and retry'
              : 'Audio sospeso dal browser — clicca nella pagina e riprova'
            : msg.startsWith('AUDIO_DECODE_ERROR')
            ? state.language === 'en'
              ? 'Unsupported or corrupted audio file (MP3/WAV/OGG/FLAC required)'
              : 'File audio non decodificabile o corrotto (usa MP3/WAV/OGG/FLAC)'
            : state.language === 'en'
            ? `Could not read audio file: ${msg}`
            : `Impossibile leggere il file audio: ${msg}`;
        showToast(friendly);
      }
    },
    [audioEngine, showToast, state.language]
  );

  const handleToggleDemoTrack = useCallback(() => {
    if (audioEngine.isDemoPlaying()) {
      audioEngine.stopDemo();
      setMusicSource('none');
      setMusicFeatures(INITIAL_MUSIC_FEATURES);
      showToast(state.language === 'en' ? 'Demo stopped' : 'Demo fermata');
    } else {
      audioEngine.startDemoTrack();
      setMusicSource('demo');
      setLoadedTrackName(null);
      setState((prev) => ({
        ...prev,
        mode: prev.mode === 'tools' ? 'tools' : 'music',
        soundOn: false,
      }));
      showToast(state.language === 'en' ? 'Demo track started' : 'Traccia Demo avviata');
    }
  }, [audioEngine, showToast, state.language]);

  const handleToggleMic = useCallback(async () => {
    if (musicSource === 'mic') {
      audioEngine.stopMic();
      setMusicSource('none');
      setMusicFeatures(INITIAL_MUSIC_FEATURES);
      showToast(state.language === 'en' ? 'Microphone stopped' : 'Microfono disattivato');
      return;
    }
    try {
      await audioEngine.startMicrophone();
      setMusicSource('mic');
      setLoadedTrackName(null);
      setState((prev) => ({
        ...prev,
        mode: prev.mode === 'tools' ? 'tools' : 'music',
        soundOn: false,
      }));
      showToast(state.language === 'en' ? 'Microphone active' : 'Microfono attivo');
    } catch {
      showToast(
        state.language === 'en'
          ? 'Microphone permission denied or unavailable'
          : 'Permesso microfono negato o non disponibile'
      );
    }
  }, [audioEngine, musicSource, showToast, state.language]);

  const handlePauseMusicForMode = useCallback(() => {
    if (musicSource === 'file') {
      const el = audioEngine.getAudioElement();
      if (el && !el.paused) {
        el.pause();
        setIsTrackPlaying(false);
      }
    } else if (musicSource === 'demo') {
      audioEngine.stopDemo();
      setMusicSource('none');
      setMusicFeatures(INITIAL_MUSIC_FEATURES);
    } else if (musicSource === 'mic') {
      audioEngine.stopMic();
      setMusicSource('none');
      setMusicFeatures(INITIAL_MUSIC_FEATURES);
    }
  }, [audioEngine, musicSource]);
  handlePauseMusicRef.current = handlePauseMusicForMode;

  const handleResetCamera = useCallback(() => {
    resetCameraRef.current?.();
  }, []);

  const handleStopMusic = useCallback(() => {
    audioEngine.stopAllMusic();
    setMusicSource('none');
    setIsTrackPlaying(false);
    setLoadedTrackName(null);
    setMusicFeatures(INITIAL_MUSIC_FEATURES);
    showToast(state.language === 'en' ? 'Music stopped' : 'Musica fermata');
  }, [audioEngine, showToast, state.language]);

  const handleTogglePlayPauseTrack = useCallback(() => {
    const el = audioEngine.getAudioElement();
    if (!el) return;
    if (el.paused) {
      audioEngine.ensureContext();
      el.play()
        .then(() => {
          setIsTrackPlaying(true);
          setState((p) => (p.soundOn ? { ...p, soundOn: false } : p));
        })
        .catch(() => {
          showToast(
            state.language === 'en'
              ? 'Audio playback blocked — click once and retry'
              : 'Riproduzione audio bloccata — clicca e riprova'
          );
        });
    } else {
      el.pause();
      setIsTrackPlaying(false);
    }
  }, [audioEngine, showToast, state.language]);

  const handleListenMysteryPreset = useCallback(
    (preset?: MysteryPreset) => {
      if (musicSource === 'file') {
        const el = audioEngine.getAudioElement();
        if (el && !el.paused) {
          el.pause();
          setIsTrackPlaying(false);
        }
      } else if (musicSource === 'demo') {
        audioEngine.stopDemo();
        setMusicSource('none');
        setMusicFeatures(INITIAL_MUSIC_FEATURES);
      } else if (musicSource === 'mic') {
        audioEngine.stopMic();
        setMusicSource('none');
        setMusicFeatures(INITIAL_MUSIC_FEATURES);
      }
      setLastImpulseAt(performance.now());
      if (preset) {
        const isPlate =
          preset.recommendedShape === 'chladni_circle' ||
          preset.recommendedShape === 'chladni_square';
        setState((prev) => ({
          ...prev,
          mode: 'mysteries',
          mysteryId: preset.id,
          freqHz: preset.freqHz,
          shape: preset.recommendedShape,
          chord: 'Single',
          soundOn: true,
          ...(isPlate ? { angle: 'above', orbit: 'still', chordLayout: 'layers' } : {}),
        }));
      } else {
        setState((prev) => ({ ...prev, soundOn: !prev.soundOn }));
      }
    },
    [audioEngine, musicSource]
  );

  const handleSelectChakra = useCallback(
    (chakra: ChakraPreset, forcePlay = false) => {
      if (musicSource === 'file') {
        const el = audioEngine.getAudioElement();
        if (el && !el.paused) {
          el.pause();
          setIsTrackPlaying(false);
        }
      } else if (musicSource === 'demo') {
        audioEngine.stopDemo();
        setMusicSource('none');
        setMusicFeatures(INITIAL_MUSIC_FEATURES);
      } else if (musicSource === 'mic') {
        audioEngine.stopMic();
        setMusicSource('none');
        setMusicFeatures(INITIAL_MUSIC_FEATURES);
      }
      audioEngine.ensureContext();
      setLastImpulseAt(performance.now());
      setState((prev) => {
        const isSameChakra = prev.mode === 'chakras' && prev.chakraId === chakra.id;
        const nextSoundOn = forcePlay ? true : isSameChakra ? !prev.soundOn : true;
        return {
          ...prev,
          mode: 'chakras',
          chakraId: chakra.id,
          freqHz: chakra.freqHz,
          chord: 'Single',
          chordLayout: 'layers',
          colorTheme: 'custom',
          particleColor: chakra.color,
          soundOn: nextSoundOn,
        };
      });
    },
    [audioEngine, musicSource]
  );

  const handleExportPng = useCallback(() => {
    const tUi = UI_STRINGS[state.language];
    const isSandTool = state.mode === 'tools' && state.activeTool === 'sand_table';
    const canvas = isSandTool ? sandCanvasRef.current : canvasRef.current;
    if (!canvas || canvas.width <= 0 || canvas.height <= 0) {
      showToast(tUi.exportPngErrorToast);
      return;
    }
    try {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = isSandTool
        ? `cymatihz-sand-table-${sandTableConfig.patternMode}.png`
        : `cymatihz-${state.shape}-${Math.round(state.freqHz)}hz.png`;
      a.click();
      showToast(tUi.exportPngToast);
    } catch {
      showToast(tUi.exportPngErrorToast);
    }
  }, [sandTableConfig.patternMode, showToast, state.activeTool, state.freqHz, state.language, state.mode, state.shape]);

  const handleSeekTrack = useCallback(
    (timeSec: number) => {
      const el = audioEngine.getAudioElement();
      if (el) {
        el.currentTime = timeSec;
        setTrackProgress((prev) => ({
          current: timeSec,
          duration: Number.isFinite(el.duration) ? el.duration : prev.duration,
        }));
      }
    },
    [audioEngine]
  );

  const handleUploadGlb = useCallback(
    async (file: File) => {
      try {
        showToast(
          state.language === 'en'
            ? `Loading & voxelizing 3D mesh: ${file.name}…`
            : `Caricamento e voxelizzazione 3D: ${file.name}…`
        );
        const parsed = await parseAndVoxelizeGLB(file);
        setCustomGlbParsed(parsed);
        setLoadedGlbName(file.name);
        setState((p) => ({ ...p, shape: 'custom_glb', showWireframe: true }));
        showToast(
          state.language === 'en'
            ? `3D model ready (FDTD & SDF active): ${file.name}`
            : `Modello 3D pronto (FDTD & SDF attivi): ${file.name}`
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        showToast(
          msg === 'GLB_DRACO_UNSUPPORTED'
            ? state.language === 'en'
              ? 'Draco-compressed .glb is not supported offline — export uncompressed GLB'
              : 'File .glb compresso Draco non supportato offline — esporta GLB senza Draco'
            : state.language === 'en'
            ? `Error loading .glb: ${msg}`
            : `Errore caricamento .glb: ${msg}`
        );
      }
    },
    [showToast, state.language]
  );

  const handleUnloadGlb = useCallback(() => {
    setCustomGlbParsed(null);
    setLoadedGlbName(null);
    setState((p) => ({
      ...p,
      shape: p.shape === 'custom_glb' ? 'sphere' : p.shape,
      showWireframe: false,
    }));
    showToast(state.language === 'en' ? '3D model removed' : 'Modello 3D rimosso');
  }, [showToast, state.language]);

  const handleToggleRecord = useCallback(() => {
    if (isRecording && recorderRef.current) {
      recorderRef.current.stop();
      setIsRecording(false);
      return;
    }
    const isSandTool = state.mode === 'tools' && state.activeTool === 'sand_table';
    const canvas = isSandTool ? sandCanvasRef.current : canvasRef.current;
    if (!canvas) return;

    try {
      audioEngine.ensureContext();
      const videoStream = canvas.captureStream(60);
      const audioStream = audioEngine.getRecordStream();
      const tracks = [...videoStream.getTracks(), ...(audioStream ? audioStream.getAudioTracks() : [])];
      const combined = new MediaStream(tracks);

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(combined, {
          mimeType,
          videoBitsPerSecond: 16_000_000,
          audioBitsPerSecond: 256_000,
        });
      } catch {
        recorder = new MediaRecorder(combined, { mimeType });
      }
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        for (const t of videoStream.getTracks()) t.stop();
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cymatihz-orbs-${Date.now()}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        showToast(
          state.language === 'en'
            ? 'Video recorded & downloaded (.webm)'
            : 'Video registrato e scaricato (.webm)'
        );
      };

      recorder.start();
      recorderRef.current = recorder;
      setIsRecording(true);
      showToast(state.language === 'en' ? 'Recording started…' : 'Registrazione avviata…');
    } catch {
      showToast(
        state.language === 'en'
          ? 'Recording not supported in this browser'
          : 'Registrazione non supportata in questo browser'
      );
    }
  }, [audioEngine, isRecording, showToast, state.activeTool, state.language, state.mode]);

  const handleRandomize = useCallback(() => {
    if (state.mode === 'tools' && state.activeTool === 'sand_table') {
      const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
      const patterns: SandPatternMode[] = ['two_tone', 'sound_ripple', 'rose'];
      const rims: SandRimMode[] = ['plain', 'your_color', 'follow_ball', 'two_colors', 'theme'];
      setSandTableConfig((prev) => ({
        ...prev,
        patternMode: pick(patterns),
        ratioId: pick(SAND_RATIO_PRESETS).id,
        turns: 24 + Math.floor(Math.random() * 55),
        toneHz: 220 + Math.floor(Math.random() * 880),
        rings: 12 + Math.floor(Math.random() * 20),
        waveDepth: Number((0.15 + Math.random() * 0.45).toFixed(2)),
        petals: 3 + Math.floor(Math.random() * 14),
        drift: Number((0.02 + Math.random() * 0.1).toFixed(2)),
        rimMode: pick(rims),
        rimTheme: pick(SAND_RIM_THEMES).id,
        rimColor2: prev.rimColor2 || '#ff7a3d',
      }));
      setSandIsDrawing(true);
      return;
    }
    const shapes: ContainerShape[] = [
      'sphere',
      'cube',
      'cylinder',
      'pyramid',
      'torus',
      'chladni_circle',
      'chladni_square',
      'cheops',
      'khafre_malanga',
      'giza_plateau',
      'bent_pyramid',
      'red_pyramid',
      'djoser_saqqara',
      'gobekli_tepe',
      'newgrange',
      'step_pyramid',
      'dome_temple',
      'hypogeum',
      'chavin_huantar',
      'epidaurus',
      'hagia_sophia',
      'pisa_baptistery',
      'gol_gumbaz',
      'merkaba',
      'megalith',
    ];
    const scales = Object.keys(SCALES) as ScaleName[];
    const chords = Object.keys(CHORD_INTERVALS) as ChordName[];
    const mirrors: MirrorMode[] = ['two', 'four', 'off'];
    const orbits: OrbitMode[] = ['sway', 'tumble', 'turn', 'fly'];

    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    const randomFreq = Math.round((55 + Math.random() * 520) * 10) / 10;
    const chosenShape = pick(shapes);
    const isPlate = chosenShape === 'chladni_circle' || chosenShape === 'chladni_square';

    setState((prev) => {
      if (prev.mode === 'chakras') {
        const chosenChakra = pick(CHAKRA_PRESETS);
        return {
          ...prev,
          chakraId: chosenChakra.id,
          freqHz: chosenChakra.freqHz,
          shape: chosenShape,
          chord: 'Single',
          mirror: pick(mirrors),
          orbit: isPlate ? 'still' : pick(orbits),
          angle:
            isPlate && chosenShape === 'chladni_circle' && prev.plateMedium === 'water3d'
              ? 'high'
              : isPlate
              ? 'above'
              : prev.angle,
          colorTheme: 'custom',
          particleColor: chosenChakra.color,
        };
      }
      if (prev.mode === 'mysteries' && allMysteries.length > 0) {
        const chosenMystery = pick(allMysteries);
        const mysteryPlate =
          chosenMystery.recommendedShape === 'chladni_circle' ||
          chosenMystery.recommendedShape === 'chladni_square';
        return {
          ...prev,
          mysteryId: chosenMystery.id,
          freqHz: chosenMystery.freqHz,
          shape: chosenMystery.recommendedShape,
          chord: 'Single',
          mirror: pick(mirrors),
          orbit: mysteryPlate ? 'still' : pick(orbits),
          angle:
            mysteryPlate &&
            chosenMystery.recommendedShape === 'chladni_circle' &&
            prev.plateMedium === 'water3d'
              ? 'high'
              : mysteryPlate
              ? 'above'
              : prev.angle,
        };
      }
      return {
        ...prev,
        shape: chosenShape,
        chordLayout: isPlate ? 'layers' : prev.chordLayout,
        gridFocusBand: isPlate ? 'all' : prev.gridFocusBand,
        scale: pick(scales),
        chord: prev.mode === 'music' ? prev.chord : pick(chords),
        mirror: pick(mirrors),
        orbit: isPlate ? 'still' : pick(orbits),
        angle:
          isPlate && chosenShape === 'chladni_circle' && prev.plateMedium === 'water3d'
            ? 'high'
            : isPlate
            ? 'above'
            : prev.angle,
        freqHz: randomFreq,
      };
    });
  }, [allMysteries, state.activeTool, state.mode]);

  const handleShare = useCallback(() => {
    const url = window.location.href;
    navigator.clipboard?.writeText(url).then(
      () =>
        showToast(
          state.language === 'en'
            ? 'Configuration link copied to clipboard'
            : 'Link configurazione copiato negli appunti'
        ),
      () =>
        showToast(
          state.language === 'en'
            ? 'URL updated in address bar'
            : 'URL aggiornato nella barra indirizzi'
        )
    );
  }, [showToast, state.language]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files?.[0];
      if (!file) return;
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.glb') || lower.endsWith('.gltf')) {
        void handleUploadGlb(file);
      } else if (
        file.type.startsWith('audio/') ||
        /\.(mp3|wav|ogg|flac|m4a)$/i.test(lower)
      ) {
        void handleUploadAudio(file);
      } else {
        showToast(
          state.language === 'en'
            ? 'Drop an audio file (.mp3/.wav) or a 3D model (.glb)'
            : 'Trascina un file audio (.mp3/.wav) o un modello 3D (.glb)'
        );
      }
    },
    [handleUploadAudio, handleUploadGlb, showToast, state.language]
  );

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      style={{ position: 'fixed', inset: 0, background: '#000' }}
    >
      <CymaticsCanvas
        state={state}
        audioEngine={audioEngine}
        customGlbData={customGlbData}
        isSweeping={isSweeping}
        sweepFreqRef={sweepFreqRef}
        lastImpulseAt={lastImpulseAt}
        onMusicFeatures={setMusicFeatures}
        onPointerFreqChange={(f) => setState((p) => ({ ...p, freqHz: f }))}
        onEffectiveQualityChange={setEffectiveQuality}
        onCameraOffsetChange={setCameraMoved}
        overlayOpen={overlayOpen}
        resetCameraRef={resetCameraRef}
        canvasRefOut={canvasRef}
      />
      {state.mode === 'tools' && state.activeTool === 'sand_table' && !showIntro && (
        <SandTableCanvas
          config={sandTableConfig}
          isDrawing={sandIsDrawing}
          smoothSignal={sandSmoothSignal}
          finishSignal={sandFinishSignal}
          musicFeatures={musicFeatures}
          onProgressChange={(pct) => {
            setSandProgressPct(pct);
            if (pct >= 100) setSandIsDrawing(false);
          }}
          canvasRefOut={sandCanvasRef}
        />
      )}
      <ChakraOverlay
        visible={state.mode === 'chakras' && !showIntro}
        chakra={CHAKRA_PRESETS.find((c) => c.id === state.chakraId) ?? CHAKRA_PRESETS[3]}
        showLotusBg={state.chakraLotusBg}
        showBreathGuide={state.chakraBreathGuide}
        breathActive={state.soundOn}
        lang={state.language}
        breathInLabel={state.language === 'en' ? 'Breathe in · 4s' : 'Inspira · 4s'}
        breathOutLabel={state.language === 'en' ? 'Breathe out · 6s' : 'Espira · 6s'}
      />
      <PlaygroundUI
        state={state}
        setState={setState}
        effectiveQuality={effectiveQuality}
        introVisible={showIntro}
        allMysteries={allMysteries}
        customMysteries={customMysteries}
        onAddCustomMystery={handleAddCustomMystery}
        onDeleteCustomMystery={handleDeleteCustomMystery}
        onExportCustomMysteries={handleExportCustomMysteries}
        onImportCustomMysteries={handleImportCustomMysteries}
        musicFeatures={musicFeatures}
        musicSource={musicSource}
        loadedTrackName={loadedTrackName}
        loadedGlbName={loadedGlbName}
        isTrackPlaying={isTrackPlaying}
        trackProgress={trackProgress}
        isRecording={isRecording}
        statusToast={statusToast}
        isSweeping={isSweeping}
        onStopSweep={handleStopSweep}
        onToggleSweep={handleToggleSweep}
        onTriggerKeyNote={handleTriggerKeyNote}
        onUploadAudio={handleUploadAudio}
        onToggleDemoTrack={handleToggleDemoTrack}
        onToggleMic={handleToggleMic}
        onTogglePlayPauseTrack={handleTogglePlayPauseTrack}
        onSeekTrack={handleSeekTrack}
        onStopMusic={handleStopMusic}
        onPauseMusic={handlePauseMusicForMode}
        onOverlayOpenChange={setOverlayOpen}
        cameraMoved={cameraMoved}
        onResetCamera={handleResetCamera}
        onListenMysteryPreset={handleListenMysteryPreset}
        onSelectChakra={handleSelectChakra}
        onExportPng={handleExportPng}
        onUploadGlb={handleUploadGlb}
        onUnloadGlb={handleUnloadGlb}
        onToggleRecord={handleToggleRecord}
        onRandomize={handleRandomize}
        onShare={handleShare}
        sandTableConfig={sandTableConfig}
        setSandTableConfig={setSandTableConfig}
        sandIsDrawing={sandIsDrawing}
        onToggleSandDrawing={() => {
          if (!sandIsDrawing && sandProgressPct >= 100) {
            setSandSmoothSignal((s) => s + 1);
            setSandIsDrawing(true);
          } else {
            setSandIsDrawing((v) => !v);
          }
        }}
        onSmoothSand={() => {
          setSandSmoothSignal((s) => s + 1);
          setSandIsDrawing(false);
        }}
        onFinishSand={() => {
          setSandFinishSignal((s) => s + 1);
          setSandIsDrawing(false);
        }}
        sandProgressPct={sandProgressPct}
      />
      {showIntro && <IntroParticles onDismiss={handleDismissIntro} />}
    </div>
  );
}

export default App;
