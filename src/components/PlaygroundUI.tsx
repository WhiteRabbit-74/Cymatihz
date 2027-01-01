import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Box,
  Camera,
  ChevronDown,
  ChevronRight,
  Circle,
  Cuboid,
  Dices,
  Disc,
  Download,
  Eye,
  GraduationCap,
  Grid2x2,
  Info,
  Languages,
  Layers,
  Lock,
  Mic,
  MoreHorizontal,
  Music,
  Pause,
  Piano,
  Play,
  Plus,
  Pyramid,
  RotateCcw,
  Settings2,
  Share2,
  Shield,
  SlidersHorizontal,
  Square,
  Trash2,
  Unlock,
  Upload,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import { CHAKRA_PRESETS, ChakraPreset } from '../audio/chakras';
import { LEARN_GUIDES, LEARN_SECTION_LABELS, LearnGuide } from '../audio/learnGuides';
import {
  CHORD_INTERVALS,
  SCALES,
  SOLFEGGIO_FREQS,
  formatNoteAndFreq,
  getChordFrequencies,
  getFreqGridSlots,
  getInstrumentVisualOvertones,
  midiToFreq,
  quantizeFreqToScale,
} from '../audio/musicTheory';
import { MYSTERY_SOURCES } from '../audio/mysterySources';
import {
  ANGLE_LABELS_I18N,
  EVIDENCE_LABELS_I18N,
  MYSTERY_CATEGORIES_I18N,
  MYSTERY_TEXT_EN,
  SHAPE_LABELS_I18N,
  UI_STRINGS,
} from '../i18n/translations';
import {
  CameraAngle,
  ChakraAmbience,
  ChordName,
  ColorTheme,
  ContainerShape,
  CymaticsState,
  EvidenceType,
  GrainsLevel,
  InstrumentType,
  MirrorMode,
  MusicFeatures,
  MusicSourceType,
  MysteryCategory,
  MysteryPreset,
  OrbitMode,
  PlayMode,
  QualityPreset,
  ScaleName,
  SpeakerPosition,
  SphereSliceMode,
} from '../types/cymatics';
import {
  CIRCLE_MODES,
  computeChladniModalState,
  mapSubAudibleToOctave,
  snapFreqToPlateMode,
  SQUARE_MODES,
} from '../engine/chladniPhysics';
import { SAND_RATIO_PRESETS, SandTableConfig } from '../engine/sandTableMath';
import { SandTableUI } from './SandTableUI';

interface PlaygroundUIProps {
  state: CymaticsState;
  setState: React.Dispatch<React.SetStateAction<CymaticsState>>;
  effectiveQuality: Exclude<QualityPreset, 'auto'>;
  introVisible?: boolean;
  allMysteries: MysteryPreset[];
  customMysteries: MysteryPreset[];
  onAddCustomMystery: (preset: Omit<MysteryPreset, 'id' | 'isCustom'>) => void;
  onDeleteCustomMystery: (id: string) => void;
  onExportCustomMysteries: () => void;
  onImportCustomMysteries: (file: File) => void;
  musicFeatures: MusicFeatures;
  musicSource: MusicSourceType;
  loadedTrackName: string | null;
  loadedGlbName: string | null;
  isTrackPlaying: boolean;
  trackProgress: { current: number; duration: number };
  isRecording: boolean;
  statusToast: string | null;
  isSweeping: boolean;
  onStopSweep: () => void;
  onToggleSweep: () => void;
  onTriggerKeyNote: (freqHz: number) => void;
  onUploadAudio: (file: File) => void;
  onToggleDemoTrack: () => void;
  onToggleMic: () => void;
  onTogglePlayPauseTrack: () => void;
  onSeekTrack: (timeSec: number) => void;
  onStopMusic: () => void;
  onPauseMusic?: () => void;
  onOverlayOpenChange?: (open: boolean) => void;
  cameraMoved?: boolean;
  onResetCamera?: () => void;
  onListenMysteryPreset: (preset?: MysteryPreset) => void;
  onSelectChakra: (chakra: ChakraPreset, forcePlay?: boolean) => void;
  onExportPng: () => void;
  onUploadGlb: (file: File) => void;
  onUnloadGlb: () => void;
  onToggleRecord: () => void;
  onRandomize: () => void;
  onShare: () => void;
  sandTableConfig: SandTableConfig;
  setSandTableConfig: React.Dispatch<React.SetStateAction<SandTableConfig>>;
  sandIsDrawing: boolean;
  onToggleSandDrawing: () => void;
  onSmoothSand: () => void;
  onFinishSand: () => void;
  sandProgressPct: number;
}

const LEVEL1_SHAPES: ContainerShape[] = [
  'sphere',
  'cube',
  'cylinder',
  'pyramid',
  'torus',
  'merkaba',
  'chladni_circle',
  'chladni_square',
];

const ALL_ANGLES: CameraAngle[] = [
  'symmetrical',
  'front',
  'above',
  'edge',
  'high',
  'threeQuarter',
];

const ALL_GRAINS: GrainsLevel[] = ['few', 'some', 'more', 'many'];
const ALL_MIRRORS: MirrorMode[] = ['off', 'two', 'four'];
const ALL_ORBITS: OrbitMode[] = ['sway', 'tumble', 'turn', 'fly', 'still'];
const ALL_INSTRUMENTS: InstrumentType[] = [
  'pure',
  'bowl',
  'tanpura',
  'handpan',
  'bansuri',
  'piano',
  'koto',
  'synth',
  'pluck',
];
const ALL_DETUNES = [0, 3, 6, 10, 18, 40];
const KEY_BINDINGS = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k'];
const PRESET_PARTICLE_COLORS = [
  '#ffffff',
  '#d8e6ff',
  '#7cb8ff',
  '#4ee6d4',
  '#74f29e',
  '#f7df7a',
  '#ff9d5c',
  '#ff6b7a',
  '#b68cff',
];

const COLOR_THEMES: { id: ColorTheme; labelIt: string; labelEn: string }[] = [
  { id: 'custom', labelIt: 'Solido', labelEn: 'Solid' },
  { id: 'cyan', labelIt: 'Cyan', labelEn: 'Cyan' },
  { id: 'rainbow', labelIt: 'Arcobaleno', labelEn: 'Rainbow' },
  { id: 'fire', labelIt: 'Fuoco', labelEn: 'Fire' },
  { id: 'earth', labelIt: 'Terra', labelEn: 'Earth' },
  { id: 'gold', labelIt: 'Oro', labelEn: 'Gold' },
  { id: 'ripples', labelIt: 'Onde', labelEn: 'Ripples' },
  { id: 'split', labelIt: 'Poli', labelEn: 'Split' },
  { id: 'comet', labelIt: 'Cometa', labelEn: 'Comet' },
];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const PlaygroundUI: React.FC<PlaygroundUIProps> = ({
  state,
  setState,
  effectiveQuality,
  introVisible = false,
  allMysteries,
  customMysteries,
  onAddCustomMystery,
  onDeleteCustomMystery,
  onExportCustomMysteries,
  onImportCustomMysteries,
  musicFeatures,
  musicSource,
  loadedTrackName,
  loadedGlbName,
  isTrackPlaying,
  trackProgress,
  isRecording,
  statusToast,
  isSweeping,
  onStopSweep,
  onToggleSweep,
  onTriggerKeyNote,
  onUploadAudio,
  onToggleDemoTrack,
  onToggleMic,
  onTogglePlayPauseTrack,
  onSeekTrack,
  onStopMusic,
  onPauseMusic,
  onOverlayOpenChange,
  cameraMoved = false,
  onResetCamera,
  onListenMysteryPreset,
  onSelectChakra,
  onExportPng,
  onUploadGlb,
  onUnloadGlb,
  onToggleRecord,
  onRandomize,
  onShare,
  sandTableConfig,
  setSandTableConfig,
  sandIsDrawing,
  onToggleSandDrawing,
  onSmoothSand,
  onFinishSand,
  sandProgressPct,
}) => {
  const lang = state.language;
  const t = UI_STRINGS[lang];
  const shapeLabels = SHAPE_LABELS_I18N[lang];
  const angleLabels = ANGLE_LABELS_I18N[lang];
  const evidenceLabels = EVIDENCE_LABELS_I18N[lang];
  const mysteryCategories = MYSTERY_CATEGORIES_I18N[lang];

  const getMysteryCopy = (m: MysteryPreset) => {
    if (lang === 'en' && !m.isCustom && MYSTERY_TEXT_EN[m.id]) {
      return MYSTERY_TEXT_EN[m.id];
    }
    return { name: m.name, subtitle: m.subtitle, description: m.description };
  };

  const [idleHidden, setIdleHidden] = useState(false);
  const [showKeyboardDock, setShowKeyboardDock] = useState(false);
  const [sandMobilePanelOpen, setSandMobilePanelOpen] = useState(false);
  const [openDrawer, setOpenDrawer] = useState<
    | 'none'
    | 'options'
    | 'mode'
    | 'toolsCatalog'
    | 'shapes'
    | 'visuals'
    | 'color'
    | 'freqInput'
    | 'admin'
    | 'sources'
    | 'learn'
    | 'toolInfo'
    | 'update'
  >('none');
  const [learnSection, setLearnSection] = useState<'all' | LearnGuide['section']>('all');
  const [learnSearch, setLearnSearch] = useState('');
  const [expandedLearnId, setExpandedLearnId] = useState<string | null>('chladni-plates');
  const [updateInfo, setUpdateInfo] = useState<{ current: string; latest: string } | null>(null);

  useEffect(() => {
    const parseVer = (v: string) =>
      v
        .replace(/^v/i, '')
        .split('.')
        .map((n) => parseInt(n, 10) || 0);
    const isRemoteNewer = (remote: string, local: string) => {
      const r = parseVer(remote);
      const l = parseVer(local);
      for (let i = 0; i < Math.max(r.length, l.length); i++) {
        const rv = r[i] ?? 0;
        const lv = l[i] ?? 0;
        if (rv > lv) return true;
        if (rv < lv) return false;
      }
      return false;
    };

    const controller = new AbortController();
    fetch('https://raw.githubusercontent.com/WhiteRabbit-74/Cymatihz/main/package.json', {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((pkg: { version?: string } | null) => {
        if (pkg?.version && isRemoteNewer(pkg.version, __APP_VERSION__)) {
          setUpdateInfo({ current: __APP_VERSION__, latest: pkg.version });
        }
      })
      .catch(() => {
        // Silent network fallback when offline or blocked
      });
    return () => controller.abort();
  }, []);
  const [mysteryCat, setMysteryCat] = useState<MysteryCategory>('all');
  const [mysterySearch, setMysterySearch] = useState('');
  const [sourcesSearch, setSourcesSearch] = useState('');
  const [expandedSourceId, setExpandedSourceId] = useState<string | null>(null);
  const [showAllSources, setShowAllSources] = useState(false);
  const [cameFromMusic, setCameFromMusic] = useState(false);
  const [freqInputValue, setFreqInputValue] = useState(String(Math.round(state.freqHz)));
  const [chakraMinutes, setChakraMinutes] = useState<3 | 5 | 10>(5);
  const [chakraSecondsLeft, setChakraSecondsLeft] = useState(5 * 60);
  const [chakraSessionActive, setChakraSessionActive] = useState(false);

  const activeChakra =
    CHAKRA_PRESETS.find((c) => c.id === state.chakraId) ?? CHAKRA_PRESETS[3];

  useEffect(() => {
    if ((state.mode !== 'chakras' || !state.soundOn) && chakraSessionActive) {
      setChakraSessionActive(false);
    }
  }, [state.mode, state.soundOn, chakraSessionActive]);

  useEffect(() => {
    if (!chakraSessionActive || state.mode !== 'chakras') return;
    const id = window.setInterval(() => {
      setChakraSecondsLeft((sec) => {
        if (sec <= 1) {
          setChakraSessionActive(false);
          setState((p) => ({ ...p, soundOn: false }));
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [chakraSessionActive, state.mode, setState]);

  useEffect(() => {
    if (
      (state.mode !== 'freqs' || musicSource !== 'none' || musicFeatures.active) &&
      showKeyboardDock
    ) {
      setShowKeyboardDock(false);
    }
  }, [state.mode, musicSource, musicFeatures.active, showKeyboardDock]);

  useEffect(() => {
    onOverlayOpenChange?.(openDrawer !== 'none');
  }, [openDrawer, onOverlayOpenChange]);

  useEffect(() => {
    if (
      state.mode === 'tools' &&
      openDrawer !== 'none' &&
      openDrawer !== 'mode' &&
      openDrawer !== 'toolsCatalog' &&
      openDrawer !== 'learn' &&
      openDrawer !== 'toolInfo' &&
      openDrawer !== 'update'
    ) {
      setOpenDrawer('none');
    }
  }, [state.mode, openDrawer]);

  const [adminName, setAdminName] = useState('');
  const [adminFreq, setAdminFreq] = useState('117');
  const [adminCat, setAdminCat] = useState<Exclude<MysteryCategory, 'all'>>('monuments');
  const [adminEvidence, setAdminEvidence] = useState<EvidenceType>('symbolic');
  const [adminShape, setAdminShape] = useState<ContainerShape>('sphere');
  const [adminDesc, setAdminDesc] = useState('');

  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const glbInputRef = useRef<HTMLInputElement | null>(null);
  const jsonImportRef = useRef<HTMLInputElement | null>(null);
  const colorPickerRef = useRef<HTMLInputElement | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const last3dViewRef = useRef<{ angle: CameraAngle; orbit: OrbitMode }>({
    angle: state.angle === 'above' ? 'symmetrical' : state.angle,
    orbit: state.orbit,
  });

  useEffect(() => {
    const resetIdle = () => {
      setIdleHidden(false);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      if (openDrawer === 'none' && !showKeyboardDock) {
        idleTimerRef.current = window.setTimeout(() => {
          setIdleHidden(true);
        }, 4500);
      }
    };

    window.addEventListener('pointermove', resetIdle);
    window.addEventListener('pointerdown', resetIdle);
    window.addEventListener('wheel', resetIdle);
    resetIdle();

    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      window.removeEventListener('pointermove', resetIdle);
      window.removeEventListener('pointerdown', resetIdle);
      window.removeEventListener('wheel', resetIdle);
    };
  }, [openDrawer, showKeyboardDock]);

  const playableKeys = React.useMemo(() => {
    if (state.scale === 'Solfeggio') {
      return SOLFEGGIO_FREQS.slice(0, 8).map((hz, i) => ({
        keyChar: KEY_BINDINGS[i]?.toUpperCase() ?? '',
        label: `${hz} Hz`,
        freqHz: hz,
      }));
    }
    const intervals = SCALES[state.scale] ?? [0, 2, 4, 5, 7, 9, 11];
    const baseMidi = 60;
    const out: { keyChar: string; label: string; freqHz: number }[] = [];
    for (let i = 0; i < 8; i++) {
      const oct = Math.floor(i / intervals.length);
      const step = intervals[i % intervals.length];
      const hz = midiToFreq(baseMidi + oct * 12 + step, state.tuningHz);
      out.push({
        keyChar: KEY_BINDINGS[i]?.toUpperCase() ?? '',
        label: formatNoteAndFreq(hz, state.tuningHz, lang).split(',')[0],
        freqHz: hz,
      });
    }
    return out;
  }, [state.scale, state.tuningHz, lang]);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDrawer('none');
        setShowKeyboardDock(false);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, []);

  useEffect(() => {
    if (!showKeyboardDock || state.mode !== 'freqs' || musicSource !== 'none' || musicFeatures.active)
      return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.repeat ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const idx = KEY_BINDINGS.indexOf(e.key.toLowerCase());
      if (idx >= 0 && playableKeys[idx]) {
        onTriggerKeyNote(playableKeys[idx].freqHz);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showKeyboardDock, state.mode, musicSource, musicFeatures.active, playableKeys, onTriggerKeyNote]);

  const focusedBandIdx =
    state.chordLayout === 'grid' && typeof state.gridFocusBand === 'number'
      ? state.gridFocusBand
      : null;
  const bandLabels = [t.bandSub, t.bandMel, t.bandHarm, t.bandHigh];
  const focusedBandHzText =
    focusedBandIdx === 3
      ? musicFeatures.highRealHz >= 1000
        ? `${(musicFeatures.highRealHz / 1000).toFixed(1)} kHz`
        : `${Math.round(musicFeatures.highRealHz)} Hz`
      : focusedBandIdx !== null
      ? formatNoteAndFreq(musicFeatures.bandFreqs[focusedBandIdx], state.tuningHz, lang)
      : '';
  const chordFreqs =
    state.mode === 'mysteries'
      ? [state.freqHz]
      : getChordFrequencies(state.freqHz, state.chord, state.scale, state.tuningHz);
  const freqGridSlots = getFreqGridSlots(
    state.freqHz,
    state.chord,
    state.scale,
    state.tuningHz,
    state.instrument,
    state.mode
  );
  const activeVisualOvertones =
    state.mode === 'freqs' && state.chord === 'Single'
      ? getInstrumentVisualOvertones(state.freqHz, state.instrument)
      : null;
  const focusedSlot =
    focusedBandIdx !== null && state.mode === 'freqs' ? freqGridSlots[focusedBandIdx] : null;
  const formatGridSlotLabel = (slot: { kind: 'chord' | 'partial' | 'harmonic'; index: number }) =>
    slot.kind === 'chord'
      ? `${t.gridNoteLabel} ${slot.index + 1}`
      : slot.index === 0
      ? t.gridFundLabel
      : slot.kind === 'partial'
      ? `${t.gridPartLabel} ${slot.index + 1}`
      : `${t.harmShort} ${slot.index + 1}`;
  const activeFreqDisplay =
    musicFeatures.active
      ? focusedBandIdx !== null
        ? `${bandLabels[focusedBandIdx]} · ${focusedBandHzText}`
        : `${formatNoteAndFreq(musicFeatures.dominantFreq, state.tuningHz, lang)} · ${t.harmShort} ${Math.round(
            musicFeatures.harmonicFreq
          )} Hz`
      : focusedSlot
      ? `${formatGridSlotLabel(focusedSlot)} · ${formatNoteAndFreq(focusedSlot.freqHz, state.tuningHz, lang)}`
      : formatNoteAndFreq(state.freqHz, state.tuningHz, lang);
  const activeNotePart =
    focusedBandIdx !== null
      ? focusedBandHzText
      : formatNoteAndFreq(musicFeatures.dominantFreq, state.tuningHz, lang);
  const activeHarmPart =
    focusedBandIdx !== null
      ? bandLabels[focusedBandIdx]
      : `${t.harmShort} ${Math.round(musicFeatures.harmonicFreq)} Hz`;
  const isMusicPlayingNow =
    musicFeatures.active ||
    musicSource === 'demo' ||
    musicSource === 'mic' ||
    (musicSource === 'file' && isTrackPlaying);

  const plateModalFreqs: [number, number, number, number] = focusedSlot
    ? [focusedSlot.freqHz, 0, 0, 0]
    : activeVisualOvertones
    ? activeVisualOvertones.freqs
    : [chordFreqs[0] ?? state.freqHz, chordFreqs[1] ?? 0, chordFreqs[2] ?? 0, chordFreqs[3] ?? 0];
  const plateModalWeights: [number, number, number, number] = focusedSlot
    ? [1, 0, 0, 0]
    : activeVisualOvertones
    ? activeVisualOvertones.weights
    : [1, chordFreqs.length > 1 ? 0.72 : 0, chordFreqs.length > 2 ? 0.62 : 0, chordFreqs.length > 3 ? 0.52 : 0];
  const plateModalInfo =
    state.shape === 'chladni_circle' || state.shape === 'chladni_square'
      ? computeChladniModalState(
          state.shape,
          plateModalFreqs,
          plateModalWeights,
          20.0,
          state.speakerPosition !== 'center'
        )
      : null;
  const activeMystery = allMysteries.find((m) => m.id === state.mysteryId) ?? allMysteries[0];
  const activeMysteryCopy = getMysteryCopy(activeMystery);
  const filteredMysteries = allMysteries.filter((m) => {
    if (mysteryCat !== 'all' && m.category !== mysteryCat) return false;
    if (!mysterySearch.trim()) return true;
    const q = mysterySearch.toLowerCase();
    const copy = getMysteryCopy(m);
    return (
      copy.name.toLowerCase().includes(q) ||
      copy.subtitle.toLowerCase().includes(q) ||
      copy.description.toLowerCase().includes(q) ||
      String(m.freqHz).includes(q)
    );
  });

  const handleFreqSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(freqInputValue.replace(',', '.'));
    if (!Number.isNaN(parsed) && parsed >= 0.05 && parsed <= 20000) {
      setState((prev) => ({
        ...prev,
        freqHz:
          prev.mode === 'freqs' && prev.scale !== 'Any pitch'
            ? quantizeFreqToScale(parsed, prev.scale, prev.tuningHz)
            : parsed,
      }));
    }
    setOpenDrawer('none');
  };

  const handleAdminAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const hz = Number(adminFreq.replace(',', '.'));
    if (!adminName.trim() || Number.isNaN(hz) || hz < 0.05 || hz > 20000) return;

    onAddCustomMystery({
      name: adminName.trim(),
      subtitle: `${hz} Hz · Admin`,
      freqHz: hz,
      category: adminCat,
      evidenceType: adminEvidence,
      recommendedShape: adminShape,
      description:
        adminDesc.trim() ||
        (lang === 'en'
          ? `Custom preset created in Admin Command Center (${hz} Hz).`
          : `Preset personalizzato creato nel Centro Comando (${hz} Hz).`),
    });
    setAdminName('');
    setAdminDesc('');
  };

  const cycleAngle = () => {
    const idx = ALL_ANGLES.indexOf(state.angle);
    const next = ALL_ANGLES[(idx + 1) % ALL_ANGLES.length];
    setState((prev) => ({ ...prev, angle: next }));
  };

  const applyMysterySync = (prev: CymaticsState, m: MysteryPreset): CymaticsState => {
    const isTargetPlate =
      m.recommendedShape === 'chladni_circle' || m.recommendedShape === 'chladni_square';
    return {
      ...prev,
      mode: 'mysteries',
      mysteryId: m.id,
      freqHz: m.freqHz,
      shape: m.recommendedShape,
      chord: 'Single',
      chordLayout: 'layers',
      angle:
        isTargetPlate && m.recommendedShape === 'chladni_circle' && prev.plateMedium === 'water3d'
          ? 'high'
          : isTargetPlate
          ? 'above'
          : prev.angle === 'above' || prev.angle === 'high'
          ? 'symmetrical'
          : prev.angle,
      orbit: isTargetPlate ? 'still' : prev.orbit,
    };
  };

  const selectShape = (sh: ContainerShape) => {
    const wasPlate = state.shape === 'chladni_circle' || state.shape === 'chladni_square';
    const isPlate = sh === 'chladni_circle' || sh === 'chladni_square';
    if (!wasPlate && isPlate) {
      last3dViewRef.current = { angle: state.angle, orbit: state.orbit };
    }
    const hasActiveMusic = musicSource !== 'none' || musicFeatures.active;
    const leavingMysteryShape =
      state.mode === 'mysteries' && sh !== activeMystery.recommendedShape;

    setState((p) => ({
      ...p,
      shape: sh,
      ...(leavingMysteryShape ? { mode: hasActiveMusic ? 'music' : 'freqs' } : {}),
      ...(sh === 'chladni_square' ? { plateMedium: 'metal' } : {}),
      ...(isPlate
        ? {
            chordLayout: 'layers',
            gridFocusBand: 'all',
            angle: sh === 'chladni_circle' && p.plateMedium === 'water3d' ? 'high' : 'above',
            orbit: 'still',
          }
        : wasPlate && (p.angle === 'above' || p.angle === 'high') && p.orbit === 'still'
        ? last3dViewRef.current
        : {}),
    }));
    setOpenDrawer('none');
  };

  const uiVisibleClass = `ui-fade ${
    state.mode !== 'tools' && idleHidden && openDrawer === 'none' && !showKeyboardDock ? 'idle-hidden' : ''
  }`;

  return (
    <>
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUploadAudio(f);
          e.target.value = '';
        }}
      />
      <input
        ref={glbInputRef}
        type="file"
        accept=".glb,.gltf"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUploadGlb(f);
          e.target.value = '';
        }}
      />
      <input
        ref={jsonImportRef}
        type="file"
        accept=".json"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportCustomMysteries(f);
          e.target.value = '';
        }}
      />

      {/* 2x2 Grid Overlay Labels */}
      {state.chordLayout === 'grid' && state.gridFocusBand === 'all' && (
        <div
          className={uiVisibleClass}
          style={{
            position: 'fixed',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 10,
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gridTemplateRows: '1fr 1fr',
          }}
        >
          {(isMusicPlayingNow || musicSource !== 'none'
            ? [
                `${t.bandSub} · ${Math.round(musicFeatures.bandFreqs[0])} Hz`,
                `${t.bandMel} · ${Math.round(musicFeatures.bandFreqs[1])} Hz`,
                `${t.bandHarm} · ${Math.round(musicFeatures.bandFreqs[2])} Hz`,
                `${t.bandHigh} · ${
                  musicFeatures.highRealHz >= 1000
                    ? `${(musicFeatures.highRealHz / 1000).toFixed(1)} kHz`
                    : `${Math.round(musicFeatures.highRealHz)} Hz`
                }`,
              ]
            : freqGridSlots.map((slot) => `${formatGridSlotLabel(slot)} · ${formatNoteAndFreq(slot.freqHz, state.tuningHz, lang)}`)
          ).map((label, idx) => (
            <div
              key={idx}
              style={{
                border: '1px solid rgba(255,255,255,0.05)',
                display: 'flex',
                alignItems: idx < 2 ? 'flex-end' : 'flex-start',
                justifyContent: 'center',
                paddingBottom: idx < 2 ? 12 : 0,
                paddingTop: idx >= 2 ? 12 : 0,
                fontSize: 11,
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: '0.06em',
                color: 'rgba(255,255,255,0.48)',
              }}
            >
              {label}
            </div>
          ))}
        </div>
      )}

      {/* TOP-LEFT: Frequency / Mode Readout (hidden cleanly behind initial intro wordmark) */}
      {!introVisible && (
      <div
        className={`${uiVisibleClass} hud-top-left`}
        style={{ position: 'fixed', zIndex: 30 }}
      >
        <button
          onClick={() => {
            if (state.mode === 'tools') {
              setOpenDrawer((d) => (d === 'toolsCatalog' ? 'none' : 'toolsCatalog'));
            } else if (musicSource !== 'none' || musicFeatures.active) {
              setState((p) => ({ ...p, mode: 'music' }));
              setOpenDrawer((d) => (d === 'options' ? 'none' : 'options'));
            } else if (state.mode === 'freqs') {
              setFreqInputValue(
                state.freqHz >= 10 ? String(Math.round(state.freqHz)) : state.freqHz.toFixed(2)
              );
              setOpenDrawer((d) => (d === 'freqInput' ? 'none' : 'freqInput'));
            } else {
              setOpenDrawer((d) => (d === 'options' ? 'none' : 'options'));
            }
          }}
          className="pill-btn"
          style={{
            padding: 0,
            textAlign: 'left',
            fontSize: 14,
            color: 'rgba(255,255,255,0.9)',
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
          title={state.mode === 'freqs' ? t.clickExactFreq : undefined}
        >
          <span className="font-serif-display" style={{ fontSize: 15 }}>
            {state.mode === 'tools'
              ? t.toolSandTableTitle
              : state.mode === 'mysteries'
              ? activeMysteryCopy.name
              : state.mode === 'chakras'
              ? `${lang === 'en' ? activeChakra.nameEn : activeChakra.nameIt} · ${activeChakra.freqHz} Hz`
              : state.mode === 'music'
              ? musicSource === 'none'
                ? t.musicModeEmpty
                : loadedTrackName ??
                  (musicSource === 'demo' ? t.demoTrackName : t.micTrackName)
              : musicFeatures.active
              ? loadedTrackName ?? (musicSource === 'demo' ? t.demoTrackName : t.micTrackName)
              : activeFreqDisplay}
          </span>
          <span
            style={{
              fontSize: 12,
              color: 'rgba(255,255,255,0.5)',
              fontVariantNumeric: 'tabular-nums',
              whiteSpace: 'nowrap',
            }}
          >
            {state.mode === 'tools' ? (
              sandTableConfig.patternMode === 'two_tone' ? (
                `${t.sandTabTwoTone} · ${
                  (
                    SAND_RATIO_PRESETS.find((r) => r.id === sandTableConfig.ratioId) ??
                    SAND_RATIO_PRESETS[0]
                  ).label
                } · ${sandTableConfig.turns} ${t.sandTurnsLabel.toLowerCase()}`
              ) : sandTableConfig.patternMode === 'sound_ripple' ? (
                `${t.sandTabRipple} · ${sandTableConfig.toneHz} Hz · ${sandTableConfig.rings} ${t.sandRingsLabel.toLowerCase()}`
              ) : (
                `${t.sandTabRose} · ${sandTableConfig.petals} ${t.sandPetalsLabel.toLowerCase()}`
              )
            ) : musicFeatures.active ? (
              <>
                <span style={{ display: 'inline-block', minWidth: 96 }}>♪ {activeNotePart}</span>
                <span style={{ margin: '0 6px' }}>·</span>
                <span style={{ display: 'inline-block', minWidth: 78 }}>{activeHarmPart}</span>
                <span style={{ margin: '0 6px' }}>·</span>
                <span>{shapeLabels[state.shape]}</span>
              </>
            ) : state.mode === 'chakras' ? (
              `${lang === 'en' ? activeChakra.focusEn : activeChakra.focusIt} · ${
                lang === 'en' ? activeChakra.soundLabelEn : activeChakra.soundLabelIt
              } · ${shapeLabels[state.shape]}`
            ) : state.mode === 'mysteries' ? (
              state.shape === 'chladni_circle' && state.plateMedium === 'water3d' ? (
                `${activeMysteryCopy.subtitle} · ${t.plateMediumWater3d} · Faraday Bessel`
              ) : state.shape === 'chladni_circle' && state.plateMedium === 'fluid' ? (
                `${activeMysteryCopy.subtitle} · ${t.plateMediumFluid} · Bessel Jₘ(kr)`
              ) : plateModalInfo ? (
                `${activeMysteryCopy.subtitle} · Al 300×1mm ${plateModalInfo.dominantLabel} (${Math.round(
                  plateModalInfo.dominantFreqHz
                )} Hz · ${Math.round(plateModalInfo.resonance * 100)}%)`
              ) : (
                `${activeMysteryCopy.subtitle} · ${shapeLabels[state.shape]}${
                  state.freqHz < 20
                    ? ` · ${t.subOctaveTag}: ${Math.round(mapSubAudibleToOctave(state.freqHz).visualHz)} Hz`
                    : ''
                }`
              )
            ) : state.shape === 'chladni_circle' && state.plateMedium === 'water3d' ? (
              `${shapeLabels[state.shape]} · ${t.plateMediumWater3d} · Faraday Bessel`
            ) : state.shape === 'chladni_circle' && state.plateMedium === 'fluid' ? (
              `${shapeLabels[state.shape]} · ${t.plateMediumFluid} · Bessel Jₘ(kr)`
            ) : plateModalInfo ? (
              `${shapeLabels[state.shape]} · Al 300×1mm ${plateModalInfo.dominantLabel} (${Math.round(
                plateModalInfo.dominantFreqHz
              )} Hz · ${Math.round(plateModalInfo.resonance * 100)}%)`
            ) : (
              (() => {
                const instLabel = t.instrumentLabels[state.instrument] ?? state.instrument;
                const ovExtras =
                  activeVisualOvertones
                    ? activeVisualOvertones.freqs
                        .slice(1)
                        .filter((f) => f > 0)
                        .map((f) => Math.round(f))
                    : [];
                const overtoneTag =
                  ovExtras.length > 0
                    ? ` · ${t.harmShort} ${ovExtras.join('/')} Hz`
                    : state.mode === 'freqs' && chordFreqs.length > 1
                    ? ` · ${t.chordLabels[state.chord] ?? state.chord} (${chordFreqs
                        .slice(0, 4)
                        .map((f) => Math.round(f))
                        .join('/')} Hz)`
                    : '';
                const subTag =
                  state.freqHz < 20
                    ? ` · ${t.subOctaveTag}: ${Math.round(mapSubAudibleToOctave(state.freqHz).visualHz)} Hz`
                    : '';
                return `${shapeLabels[state.shape]} · ${instLabel} · A4 = ${state.tuningHz} Hz${overtoneTag}${subTag}`;
              })()
            )}
          </span>
        </button>

        {musicFeatures.active && state.mode !== 'tools' && (
          <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}>
            {[
              { label: 'SUB', val: musicFeatures.subEnergy },
              { label: 'MID', val: musicFeatures.midEnergy },
              { label: 'HIGH', val: musicFeatures.highEnergy },
            ].map((b) => (
              <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.45)' }}>{b.label}</span>
                <div
                  style={{
                    width: 34,
                    height: 3,
                    background: 'rgba(255,255,255,0.12)',
                    borderRadius: 2,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(100, Math.round(b.val * 100))}%`,
                      height: '100%',
                      background: '#ffffff',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* TOP-RIGHT: IT/EN Language Switch, Admin Studio, Tuning 440/432, Record, Sound */}
      <div
        className={`${uiVisibleClass} hud-top-right`}
        style={{
          position: 'fixed',
          zIndex: 30,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        {(state.mode === 'mysteries' || state.mode === 'chakras') && (
          <button
            onClick={() => {
              if (openDrawer === 'sources') {
                setOpenDrawer('none');
              } else {
                setShowAllSources(false);
                setExpandedSourceId(
                  state.mode === 'mysteries' ? state.mysteryId : 'chakras-solfeggio'
                );
                setSourcesSearch('');
                setOpenDrawer('sources');
              }
            }}
            className="pill-btn"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              border: '1px solid rgba(255,255,255,0.16)',
              borderRadius: 999,
              padding: '4px 10px',
              fontSize: 12,
              color: openDrawer === 'sources' ? '#ffffff' : 'rgba(255,255,255,0.85)',
            }}
            title={t.sourcesTooltip}
          >
            <BookOpen size={13} />
            <span>{t.sourcesBtn}</span>
          </button>
        )}

        {state.mode === 'tools' && (
          <button
            onClick={() => setOpenDrawer((d) => (d === 'toolInfo' ? 'none' : 'toolInfo'))}
            className="pill-btn"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              border: '1px solid rgba(255,255,255,0.16)',
              borderRadius: 999,
              padding: '4px 10px',
              fontSize: 12,
              color: openDrawer === 'toolInfo' ? '#ffffff' : 'rgba(255,255,255,0.85)',
            }}
            title={t.toolInfoTooltip}
          >
            <Info size={13} />
            <span>{t.toolInfoBtn}</span>
          </button>
        )}

        <button
          onClick={() => setOpenDrawer((d) => (d === 'learn' ? 'none' : 'learn'))}
          className="pill-btn"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            border: '1px solid rgba(255,255,255,0.16)',
            borderRadius: 999,
            padding: '4px 10px',
            fontSize: 12,
            color: openDrawer === 'learn' ? '#ffffff' : 'rgba(255,255,255,0.85)',
          }}
          title={t.learnTooltip}
        >
          <GraduationCap size={13} />
          <span>{t.learnBtn}</span>
        </button>

        <button
          onClick={() =>
            setState((prev) => ({ ...prev, language: prev.language === 'it' ? 'en' : 'it' }))
          }
          className="pill-btn"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            border: '1px solid rgba(255,255,255,0.16)',
            borderRadius: 999,
            padding: '4px 10px',
            fontSize: 12,
            color: 'rgba(255,255,255,0.88)',
          }}
          title="Switch language / Cambia lingua (IT / EN)"
        >
          <Languages size={13} />
          <span>{lang.toUpperCase()}</span>
        </button>

        {state.mode !== 'tools' && (
          <button
            onClick={() => setOpenDrawer((d) => (d === 'admin' ? 'none' : 'admin'))}
            className="pill-btn"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              border: '1px solid rgba(255,255,255,0.16)',
              borderRadius: 999,
              padding: '4px 10px',
              fontSize: 12,
              color: openDrawer === 'admin' ? '#ffffff' : 'rgba(255,255,255,0.8)',
            }}
            title={t.adminTooltip}
          >
            <Settings2 size={13} />
            <span>{t.adminBtn}</span>
          </button>
        )}

        {(state.mode === 'freqs' || state.mode === 'music') && (
          <button
            onClick={() =>
              setState((prev) => {
                const nextTuning: 440 | 432 = prev.tuningHz === 440 ? 432 : 440;
                const nextFreq =
                  prev.mode === 'freqs'
                    ? Math.max(20, Math.min(2000, prev.freqHz * (nextTuning / prev.tuningHz)))
                    : prev.freqHz;
                return { ...prev, tuningHz: nextTuning, freqHz: nextFreq };
              })
            }
            className="pill-btn"
            style={{
              border: '1px solid rgba(255,255,255,0.16)',
              borderRadius: 999,
              padding: '4px 10px',
              fontSize: 12,
              color: 'rgba(255,255,255,0.85)',
            }}
            title={t.tuningTooltip}
          >
            A4 = {state.tuningHz} Hz
          </button>
        )}

        <button
          onClick={onToggleRecord}
            className="pill-btn"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              color: isRecording ? '#ff5b5b' : 'rgba(255,255,255,0.82)',
            }}
            title={t.recordTooltip}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: isRecording ? '#ff5b5b' : 'transparent',
                border: `1.5px solid ${isRecording ? '#ff5b5b' : 'rgba(255,255,255,0.8)'}`,
              }}
            />
            {isRecording ? t.recordStop : t.recordStart}
          </button>

        <button
          onClick={onExportPng}
          className="pill-btn"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            border: '1px solid rgba(255,255,255,0.16)',
            borderRadius: 999,
            padding: '4px 10px',
            fontSize: 12,
            color: 'rgba(255,255,255,0.85)',
          }}
          title={t.exportPngTooltip}
        >
          <Camera size={13} />
          <span>{t.exportPngBtn}</span>
        </button>

        {state.mode !== 'music' && state.mode !== 'tools' && !isMusicPlayingNow && (
          <button
            onClick={() => setState((prev) => ({ ...prev, soundOn: !prev.soundOn }))}
            className="pill-btn"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              color: state.soundOn ? '#ffffff' : 'rgba(255,255,255,0.58)',
            }}
            title={state.soundOn ? t.muteTooltipOn : t.muteTooltipOff}
          >
            {state.soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
            <span style={{ fontSize: 12 }}>{state.soundOn ? t.soundOn : t.muted}</span>
          </button>
        )}

        {updateInfo && (
          <button
            type="button"
            onClick={() => setOpenDrawer((d) => (d === 'update' ? 'none' : 'update'))}
            className="pill-btn"
            title={`${t.updateAvailableTitle} (v${updateInfo.latest})`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              border: '1px solid rgba(245, 158, 11, 0.55)',
              background: 'rgba(245, 158, 11, 0.14)',
              borderRadius: 999,
              padding: '4px 10px',
              fontSize: 11,
              color: '#fbbf24',
            }}
          >
            <Shield size={13} color="#f59e0b" />
            <span>{updateInfo.latest}</span>
          </button>
        )}
        {state.mode !== 'tools' && state.chordLayout === 'grid' && (
          <div
            style={{
              flexBasis: '100%',
              display: 'flex',
              justifyContent: 'flex-end',
            }}
          >
            <div
              className="glass-panel"
              style={{
                padding: '4px 7px',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                flexWrap: 'wrap',
              }}
            >
              {(
                isMusicPlayingNow || musicSource !== 'none'
                  ? [
                      { id: 'all' as const, label: t.gridAllBands },
                      { id: 0 as const, label: t.gridSubOnly },
                      { id: 1 as const, label: t.gridMelOnly },
                      { id: 2 as const, label: t.gridHarmOnly },
                      { id: 3 as const, label: t.gridHighOnly },
                    ]
                  : freqGridSlots.reduce<Array<{ id: 'all' | 0 | 1 | 2 | 3; label: string }>>(
                      (acc, slot, i) => {
                        acc.push({ id: i as 0 | 1 | 2 | 3, label: formatGridSlotLabel(slot) });
                        return acc;
                      },
                      [{ id: 'all' as const, label: t.gridAllBands }]
                    )
              ).map((band) => (
                <button
                  key={String(band.id)}
                  type="button"
                  className={`option-chip ${state.gridFocusBand === band.id ? 'active' : ''}`}
                  onClick={() => setState((p) => ({ ...p, gridFocusBand: band.id }))}
                  style={{ fontSize: 10, padding: '3px 7px' }}
                >
                  {band.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* SOURCES & STUDIES MODAL (ALL 45 ITEMS) */}
      {openDrawer === 'sources' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.74)',
            backdropFilter: 'blur(8px)',
            zIndex: 55,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setOpenDrawer('none')}
        >
          <div
            className="glass-panel"
            style={{
              padding: 22,
              width: 'min(640px, 100%)',
              maxHeight: '85vh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <div className="font-serif-display" style={{ fontSize: 18 }}>
                  {t.sourcesTitle}
                </div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)' }}>
                  {showAllSources
                    ? t.sourcesSubtitle
                    : state.mode === 'chakras'
                    ? t.modeChakrasFull
                    : activeMysteryCopy.name}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {state.mode === 'mysteries' && !showAllSources && (
                  <button
                    className="option-chip"
                    onClick={() => {
                      setShowAllSources(true);
                      setExpandedSourceId(state.mysteryId);
                    }}
                    style={{ fontSize: 11 }}
                  >
                    {t.viewAllSources} ({allMysteries.length})
                  </button>
                )}
                {state.mode === 'mysteries' && showAllSources && (
                  <button
                    className="option-chip"
                    onClick={() => {
                      setShowAllSources(false);
                      setExpandedSourceId(state.mysteryId);
                      setSourcesSearch('');
                    }}
                    style={{ fontSize: 11 }}
                  >
                    {t.viewActiveSourceOnly}
                  </button>
                )}
                <button className="pill-btn" onClick={() => setOpenDrawer('none')}>
                  {t.close}
                </button>
              </div>
            </div>

            {showAllSources && (
              <input
                type="text"
                placeholder={t.sourcesSearchPlaceholder}
                value={sourcesSearch}
                onChange={(e) => setSourcesSearch(e.target.value)}
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  borderRadius: 8,
                  padding: '7px 11px',
                  fontSize: 12,
                  outline: 'none',
                }}
              />
            )}

            {!showAllSources && state.mode === 'chakras' && MYSTERY_SOURCES['chakras-solfeggio'] && (
              <div
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.22)',
                  borderRadius: 9,
                  padding: '12px 14px',
                  fontSize: 12,
                  lineHeight: 1.5,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 600 }}>
                  {lang === 'en'
                    ? MYSTERY_SOURCES['chakras-solfeggio'].titleEn
                    : MYSTERY_SOURCES['chakras-solfeggio'].titleIt}
                </div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)' }}>
                  {t.chakrasEvidenceBadge}
                </div>
                <div style={{ color: 'rgba(255,255,255,0.8)' }}>
                  {lang === 'en'
                    ? MYSTERY_SOURCES['chakras-solfeggio'].findingEn
                    : MYSTERY_SOURCES['chakras-solfeggio'].findingIt}
                </div>
                <div style={{ color: 'rgba(255,255,255,0.68)' }}>
                  {lang === 'en'
                    ? MYSTERY_SOURCES['chakras-solfeggio'].appNoteEn
                    : MYSTERY_SOURCES['chakras-solfeggio'].appNoteIt}
                </div>
                {(() => {
                  const chakraSrc = MYSTERY_SOURCES['chakras-solfeggio'];
                  const chakraLinks = chakraSrc.links?.length
                    ? chakraSrc.links
                    : chakraSrc.url
                    ? [{ labelIt: chakraSrc.citation, labelEn: chakraSrc.citation, url: chakraSrc.url }]
                    : [];
                  return chakraLinks.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 4 }}>
                      {chakraLinks.map((lnk, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            padding: '5px 8px',
                            borderRadius: 7,
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid rgba(255,255,255,0.1)',
                          }}
                        >
                          <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.84)', lineHeight: 1.35 }}>
                            {lang === 'en' ? lnk.labelEn : lnk.labelIt}
                          </span>
                          <a
                            href={lnk.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              color: '#7cb8ff',
                              textDecoration: 'underline',
                              textUnderlineOffset: '3px',
                              fontSize: 11,
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            <span>{t.sourcesOpenLink}</span>
                            <ArrowUpRight size={12} />
                          </a>
                        </div>
                      ))}
                    </div>
                  ) : null;
                })()}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {(state.mode === 'chakras' && !showAllSources
                ? []
                : showAllSources
                ? [
                    ...allMysteries.filter((m) => m.id === state.mysteryId),
                    ...allMysteries.filter((m) => m.id !== state.mysteryId),
                  ].filter((m) => {
                    if (!sourcesSearch.trim()) return true;
                    const q = sourcesSearch.toLowerCase();
                    const copy = getMysteryCopy(m);
                    const src = MYSTERY_SOURCES[m.id];
                    return (
                      copy.name.toLowerCase().includes(q) ||
                      copy.subtitle.toLowerCase().includes(q) ||
                      (src &&
                        (src.citation.toLowerCase().includes(q) ||
                          src.titleIt.toLowerCase().includes(q) ||
                          src.titleEn.toLowerCase().includes(q)))
                    );
                  })
                : [activeMystery]
              ).map((m) => {
                  const copy = getMysteryCopy(m);
                  const ev = evidenceLabels[m.evidenceType];
                  const src = MYSTERY_SOURCES[m.id];
                  const isExpanded = !showAllSources || expandedSourceId === m.id;
                  const isCurrent = m.id === state.mysteryId && state.mode === 'mysteries';

                  return (
                    <div
                      key={m.id}
                      style={{
                        background: isCurrent ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)',
                        border: `1px solid ${
                          isCurrent ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.1)'
                        }`,
                        borderRadius: 9,
                        overflow: 'hidden',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedSourceId(isExpanded ? null : m.id)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          background: 'transparent',
                          border: 'none',
                          padding: '10px 12px',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 13, fontWeight: 500, color: '#ffffff' }}>
                              {copy.name}
                            </span>
                            {isCurrent && (
                              <span
                                style={{
                                  fontSize: 10,
                                  padding: '1px 6px',
                                  borderRadius: 999,
                                  background: 'rgba(255,255,255,0.16)',
                                  color: '#ffffff',
                                }}
                              >
                                {t.sourcesActiveBadge}
                              </span>
                            )}
                            <span style={{ fontSize: 11, color: ev.color }}>{ev.label}</span>
                          </div>
                          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.58)', marginTop: 2 }}>
                            {m.freqHz} Hz · {src ? src.citation : copy.subtitle}
                          </div>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11,
                            color: 'rgba(255,255,255,0.75)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          <span>{isExpanded ? t.sourcesHide : t.sourcesClickToView}</span>
                        </div>
                      </button>

                      {isExpanded && (
                        <div
                          style={{
                            padding: '0 12px 12px 12px',
                            borderTop: '1px solid rgba(255,255,255,0.08)',
                            paddingTop: 10,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 6,
                            fontSize: 12,
                            color: 'rgba(255,255,255,0.78)',
                          }}
                        >
                          <div style={{ fontWeight: 500, color: '#ffffff' }}>
                            {src ? (lang === 'en' ? src.titleEn : src.titleIt) : copy.name}
                          </div>
                          <div>
                            <span style={{ color: 'rgba(255,255,255,0.5)' }}>{t.sourcesRealFinding} </span>
                            {src ? (lang === 'en' ? src.findingEn : src.findingIt) : copy.description}
                          </div>
                          <div>
                            <span style={{ color: 'rgba(255,255,255,0.5)' }}>{t.sourcesAppBehavior} </span>
                            {src ? (lang === 'en' ? src.appNoteEn : src.appNoteIt) : shapeLabels[m.recommendedShape]}
                          </div>
                          {(() => {
                            const entryLinks = src?.links?.length
                              ? src.links
                              : src?.url
                              ? [{ labelIt: src.citation, labelEn: src.citation, url: src.url }]
                              : [];
                            return entryLinks.length > 0 ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 4 }}>
                                {entryLinks.map((lnk, idx) => (
                                  <div
                                    key={idx}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      gap: 10,
                                      padding: '5px 8px',
                                      borderRadius: 7,
                                      background: 'rgba(255,255,255,0.04)',
                                      border: '1px solid rgba(255,255,255,0.1)',
                                    }}
                                  >
                                    <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.82)', lineHeight: 1.35 }}>
                                      {lang === 'en' ? lnk.labelEn : lnk.labelIt}
                                    </span>
                                    <a
                                      href={lnk.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 3,
                                        fontSize: 11,
                                        color: '#7cb8ff',
                                        textDecoration: 'underline',
                                        textUnderlineOffset: '3px',
                                        whiteSpace: 'nowrap',
                                        flexShrink: 0,
                                      }}
                                    >
                                      <span>{t.sourcesOpenLink}</span>
                                      <ArrowUpRight size={13} />
                                    </a>
                                  </div>
                                ))}
                              </div>
                            ) : null;
                          })()}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* UPDATE AVAILABLE MINI-MODAL */}
      {openDrawer === 'update' && updateInfo && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.62)',
            backdropFilter: 'blur(6px)',
            zIndex: 56,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setOpenDrawer('none')}
        >
          <div
            className="glass-panel"
            style={{
              padding: 20,
              width: 'min(380px, 100%)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              border: '1px solid rgba(245, 158, 11, 0.35)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Shield size={16} color="#f59e0b" />
                <span className="font-serif-display" style={{ fontSize: 16 }}>
                  {t.updateAvailableTitle}
                </span>
              </div>
              <button className="pill-btn" onClick={() => setOpenDrawer('none')}>
                {t.close}
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 12,
                padding: '8px 10px',
                borderRadius: 8,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <span style={{ color: 'rgba(255,255,255,0.65)' }}>
                {t.updateCurrentVer}: <strong style={{ color: '#fff' }}>v{updateInfo.current}</strong>
              </span>
              <span style={{ color: '#fbbf24' }}>
                {t.updateLatestVer}: <strong>v{updateInfo.latest}</strong>
              </span>
            </div>

            <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: 'rgba(255,255,255,0.72)' }}>
              {t.updateDesc}
            </p>

            <div>
              <a
                href="https://github.com/WhiteRabbit-74/Cymatihz"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12,
                  color: '#fbbf24',
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                }}
              >
                <span>{t.updateDownloadLink}</span>
                <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN COMMAND CENTER MODAL */}
      {openDrawer === 'admin' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.72)',
            backdropFilter: 'blur(8px)',
            zIndex: 55,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setOpenDrawer('none')}
        >
          <div
            className="glass-panel"
            style={{
              padding: 22,
              width: 'min(580px, 100%)',
              maxHeight: '85vh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="font-serif-display" style={{ fontSize: 18 }}>
                  {t.adminTitle}
                </div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)' }}>
                  {t.adminSubtitle}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button className="pill-btn" onClick={() => setOpenDrawer('none')}>
                  {t.close}
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                background: 'rgba(255,255,255,0.03)',
                padding: 12,
                borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.09)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                <span style={{ color: 'rgba(255,255,255,0.85)', fontWeight: 500 }}>{t.qualityLabel}</span>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }}>
                  {state.quality === 'auto'
                    ? `Auto → ${
                        effectiveQuality === 'high'
                          ? t.qualityHigh
                          : effectiveQuality === 'medium'
                          ? t.qualityMedium
                          : t.qualityLow
                      }`
                    : t.qualityHint}
                </span>
              </div>
              <div className="admin-quality-grid">
                {(
                  [
                    { id: 'auto', label: t.qualityAuto },
                    { id: 'low', label: t.qualityLow },
                    { id: 'medium', label: t.qualityMedium },
                    { id: 'high', label: t.qualityHigh },
                  ] as { id: QualityPreset; label: string }[]
                ).map((qOpt) => (
                  <button
                    key={qOpt.id}
                    type="button"
                    className={`option-chip ${state.quality === qOpt.id ? 'active' : ''}`}
                    onClick={() => setState((p) => ({ ...p, quality: qOpt.id }))}
                    style={{ width: '100%', textAlign: 'center', fontSize: 11, padding: '5px 4px', whiteSpace: 'nowrap' }}
                  >
                    {qOpt.label}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleAdminAdd}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                background: 'rgba(255,255,255,0.03)',
                padding: 14,
                borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.09)',
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
                <input
                  type="text"
                  placeholder={t.namePlaceholder}
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  required
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.18)',
                    borderRadius: 7,
                    padding: '8px 10px',
                    fontSize: 13,
                    outline: 'none',
                  }}
                />
                <input
                  type="number"
                  step="0.01"
                  min="0.05"
                  max="20000"
                  placeholder="Hz"
                  value={adminFreq}
                  onChange={(e) => setAdminFreq(e.target.value)}
                  required
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.18)',
                    borderRadius: 7,
                    padding: '8px 10px',
                    fontSize: 13,
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
                <select
                  value={adminCat}
                  onChange={(e) => setAdminCat(e.target.value as Exclude<MysteryCategory, 'all'>)}
                  style={{
                    background: '#121216',
                    border: '1px solid rgba(255,255,255,0.18)',
                    borderRadius: 7,
                    padding: '7px 8px',
                    fontSize: 12,
                  }}
                >
                  {mysteryCategories
                    .filter((c) => c.id !== 'all')
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                </select>

                <select
                  value={adminEvidence}
                  onChange={(e) => setAdminEvidence(e.target.value as EvidenceType)}
                  style={{
                    background: '#121216',
                    border: '1px solid rgba(255,255,255,0.18)',
                    borderRadius: 7,
                    padding: '7px 8px',
                    fontSize: 12,
                  }}
                >
                  <option value="measured">{evidenceLabels.measured.label}</option>
                  <option value="physics">{evidenceLabels.physics.label}</option>
                  <option value="symbolic">{evidenceLabels.symbolic.label}</option>
                </select>

                <select
                  value={adminShape}
                  onChange={(e) => setAdminShape(e.target.value as ContainerShape)}
                  style={{
                    background: '#121216',
                    border: '1px solid rgba(255,255,255,0.18)',
                    borderRadius: 7,
                    padding: '7px 8px',
                    fontSize: 12,
                  }}
                >
                  {(Object.keys(shapeLabels) as ContainerShape[]).map((sh) => (
                    <option key={sh} value={sh}>
                      {shapeLabels[sh]}
                    </option>
                  ))}
                </select>
              </div>

              <input
                type="text"
                placeholder={t.descPlaceholder}
                value={adminDesc}
                onChange={(e) => setAdminDesc(e.target.value)}
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.18)',
                  borderRadius: 7,
                  padding: '8px 10px',
                  fontSize: 12,
                  outline: 'none',
                }}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="option-chip"
                    onClick={onExportCustomMysteries}
                    style={{ display: 'flex', alignItems: 'center', gap: 5 }}
                  >
                    <Download size={12} /> {t.exportJson}
                  </button>
                  <button
                    type="button"
                    className="option-chip"
                    onClick={() => jsonImportRef.current?.click()}
                    style={{ display: 'flex', alignItems: 'center', gap: 5 }}
                  >
                    <Upload size={12} /> {t.importJson}
                  </button>
                </div>

                <button
                  type="submit"
                  className="option-chip active"
                  style={{ display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  <Plus size={13} /> {t.addInMysteries}
                </button>
              </div>
            </form>

            <div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>
                {t.customPresetsTitle} ({customMysteries.length})
              </div>
              {customMysteries.length === 0 ? (
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>
                  {t.noCustomPresets}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {customMysteries.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: 'rgba(255,255,255,0.04)',
                        padding: '8px 10px',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    >
                      <button
                        onClick={() => {
                          setState((p) => applyMysterySync(p, item));
                          setOpenDrawer('none');
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          textAlign: 'left',
                          cursor: 'pointer',
                          flex: 1,
                        }}
                      >
                        <strong>{item.name}</strong> · {item.freqHz} Hz ·{' '}
                        {shapeLabels[item.recommendedShape]}
                      </button>
                      <button
                        className="pill-btn"
                        onClick={() => onDeleteCustomMystery(item.id)}
                        title={t.deletePreset}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CENTER DIRECT FREQUENCY INPUT MODAL */}
      {openDrawer === 'freqInput' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.68)',
            backdropFilter: 'blur(8px)',
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onClick={() => setOpenDrawer('none')}
        >
          <form
            onSubmit={handleFreqSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel"
            style={{ padding: 24, width: 340, display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div className="font-serif-display" style={{ fontSize: 18 }}>
              {t.freqModalTitle}
            </div>
            <input
              type="number"
              step="0.01"
              min="0.05"
              max="20000"
              autoFocus
              value={freqInputValue}
              onChange={(e) => setFreqInputValue(e.target.value)}
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.22)',
                borderRadius: 8,
                padding: '10px 12px',
                fontSize: 18,
                outline: 'none',
              }}
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {[7.83, 69, 110, 117, 188.27, 323.44, 432, 528].map((f) => (
                <button
                  type="button"
                  key={f}
                  className="option-chip"
                  onClick={() => {
                    setState((prev) => ({ ...prev, freqHz: f }));
                    setOpenDrawer('none');
                  }}
                >
                  {f} Hz
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="pill-btn" onClick={() => setOpenDrawer('none')}>
                {t.cancel}
              </button>
              <button type="submit" className="option-chip active">
                {t.apply}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* BOTTOM-LEFT DRAWERS: Mode / Options / Mysteries / Music */}
      {openDrawer === 'mode' && (
        <div
          className="glass-panel"
          style={{
            position: 'fixed',
            bottom: 68,
            left: 24,
            zIndex: 40,
            padding: 14,
            width: 325,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', letterSpacing: '0.08em' }}>
            {t.whatToPlay}
          </div>
          {[
            {
              id: 'freqs' as PlayMode,
              title: t.modeFreqs,
              desc: t.modeFreqsDesc,
            },
            {
              id: 'mysteries' as PlayMode,
              title: t.modeMysteries,
              desc: t.modeMysteriesDesc,
            },
            {
              id: 'music' as PlayMode,
              title: t.modeMusicFull,
              desc: t.modeMusicDesc,
            },
            {
              id: 'chakras' as PlayMode,
              title: t.modeChakrasFull,
              desc: t.modeChakrasDesc,
            },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => {
                setCameFromMusic(false);
                if (m.id === 'chakras') {
                  if (musicSource !== 'none' || musicFeatures.active) {
                    onStopMusic();
                  }
                  setState((prev) => ({
                    ...prev,
                    mode: 'chakras',
                    freqHz: activeChakra.freqHz,
                    chord: 'Single',
                    chordLayout: 'layers',
                    colorTheme: 'custom',
                    particleColor: activeChakra.color,
                    soundOn: false,
                  }));
                  setOpenDrawer('none');
                } else if (m.id === 'mysteries') {
                  setState((prev) => applyMysterySync(prev, activeMystery));
                  setOpenDrawer('options');
                } else {
                  setState((prev) => ({ ...prev, mode: m.id }));
                  setOpenDrawer(m.id === 'freqs' ? 'none' : 'options');
                }
              }}
              style={{
                textAlign: 'left',
                background: state.mode === m.id ? 'rgba(255,255,255,0.12)' : 'transparent',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8,
                padding: '9px 12px',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 500 }}>{m.title}</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)', marginTop: 2 }}>
                {m.desc}
              </div>
            </button>
          ))}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', marginTop: 2, paddingTop: 6 }}>
            <button
              type="button"
              onClick={() => setOpenDrawer('toolsCatalog')}
              style={{
                width: '100%',
                textAlign: 'left',
                background: state.mode === 'tools' ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.16)',
                borderRadius: 8,
                padding: '9px 12px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#ffffff' }}>{t.modeToolsTitle}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.58)', marginTop: 2 }}>
                  {t.modeToolsDesc}
                </div>
              </div>
              <ChevronRight size={15} color="rgba(255,255,255,0.65)" />
            </button>
          </div>
        </div>
      )}

      {/* TOOLS STUDIO CATALOG DRAWER (Mysteries-style list for standalone tools) */}
      {openDrawer === 'toolsCatalog' && (
        <div
          className="glass-panel"
          style={{
            position: 'fixed',
            bottom: 68,
            left: 24,
            zIndex: 42,
            padding: 16,
            width: 'min(480px, calc(100vw - 48px))',
            maxHeight: '72vh',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div className="font-serif-display" style={{ fontSize: 18 }}>
                {t.toolsCatalogTitle}
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)' }}>
                {t.toolsCatalogSubtitle}
              </div>
            </div>
            <button type="button" className="pill-btn" onClick={() => setOpenDrawer('none')}>
              <X size={15} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <button
              type="button"
              onClick={() => {
                setCameFromMusic(false);
                if (musicSource !== 'none' || musicFeatures.active) {
                  onStopMusic();
                }
                setState((prev) => ({
                  ...prev,
                  mode: 'tools',
                  activeTool: 'sand_table',
                  soundOn: false,
                }));
                setOpenDrawer('none');
              }}
              style={{
                textAlign: 'left',
                background:
                  state.mode === 'tools' && state.activeTool === 'sand_table'
                    ? 'rgba(226, 199, 153, 0.16)'
                    : 'rgba(255,255,255,0.04)',
                border:
                  state.mode === 'tools' && state.activeTool === 'sand_table'
                    ? '1px solid rgba(226, 199, 153, 0.65)'
                    : '1px solid rgba(255,255,255,0.12)',
                borderRadius: 10,
                padding: '11px 13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#ffffff' }}>
                  {t.toolSandTableTitle}
                </div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.62)', marginTop: 3 }}>
                  {t.toolSandTableDesc}
                </div>
              </div>
              <Disc size={18} color="#e2c799" style={{ flexShrink: 0 }} />
            </button>
          </div>
        </div>
      )}

      {openDrawer === 'options' && (
        <div
          className="glass-panel"
          style={{
            position: 'fixed',
            bottom: 68,
            left: 24,
            zIndex: 40,
            padding: 16,
            width: 'min(580px, calc(100vw - 48px))',
            maxHeight: '72vh',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {/* MUSIC MODE PANEL */}
          {state.mode === 'music' && (() => {
            return (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="font-serif-display" style={{ fontSize: 16 }}>
                  {t.musicPanelTitle}
                </span>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }}>
                  {t.musicDropHint}
                </span>
              </div>

              {/* 1. AUDIO SOURCE */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7,
                  background: 'rgba(255,255,255,0.025)',
                  padding: '10px 12px',
                  borderRadius: 9,
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.48)', letterSpacing: '0.07em' }}>
                  {t.musicStepSource}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button
                    className={`option-chip ${musicSource === 'file' ? 'active' : ''}`}
                    onClick={() => audioInputRef.current?.click()}
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Upload size={13} /> {t.uploadSong}
                  </button>
                  <button
                    className={`option-chip ${musicSource === 'demo' ? 'active' : ''}`}
                    onClick={onToggleDemoTrack}
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Music size={13} /> {musicSource === 'demo' ? t.stopDemo : t.startDemo}
                  </button>
                  <button
                    className={`option-chip ${musicSource === 'mic' ? 'active' : ''}`}
                    onClick={onToggleMic}
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Mic size={13} /> {musicSource === 'mic' ? t.stopMic : t.micBtn}
                  </button>
                </div>

                {musicSource === 'file' && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      background: 'rgba(255,255,255,0.05)',
                      padding: '6px 10px',
                      borderRadius: 7,
                      marginTop: 2,
                    }}
                  >
                    <button className="option-chip" onClick={onTogglePlayPauseTrack}>
                      {isTrackPlaying ? <Pause size={13} /> : <Play size={13} />}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(1, trackProgress.duration)}
                      value={trackProgress.current}
                      onChange={(e) => onSeekTrack(Number(e.target.value))}
                      style={{ flex: 1, accentColor: '#ffffff' }}
                    />
                    <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>
                      {formatTime(trackProgress.current)} / {formatTime(trackProgress.duration)}
                    </span>
                  </div>
                )}
              </div>

              {/* 2. CYMATICS VIEW & PLATE */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7,
                  background: 'rgba(255,255,255,0.025)',
                  padding: '10px 12px',
                  borderRadius: 9,
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.48)', letterSpacing: '0.07em' }}>
                  {t.musicStepView}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
                    <button
                      className={`option-chip ${
                        state.chordLayout === 'layers' &&
                        state.shape !== 'chladni_circle' &&
                        state.shape !== 'chladni_square'
                          ? 'active'
                          : ''
                      }`}
                      onClick={() =>
                        setState((p) => ({
                          ...p,
                          chordLayout: 'layers',
                          shape:
                            p.shape === 'chladni_circle' || p.shape === 'chladni_square'
                              ? 'sphere'
                              : p.shape,
                          angle:
                            p.shape === 'chladni_circle' || p.shape === 'chladni_square'
                              ? 'symmetrical'
                              : p.angle,
                          orbit:
                            p.shape === 'chladni_circle' || p.shape === 'chladni_square'
                              ? last3dViewRef.current.orbit
                              : p.orbit,
                        }))
                      }
                      style={{ width: '100%', textAlign: 'center', justifyContent: 'center' }}
                    >
                      {t.oneOrbUnified}
                    </button>
                    <button
                      className={`option-chip ${state.chordLayout === 'grid' ? 'active' : ''}`}
                      onClick={() =>
                        setState((p) => {
                          const wasPlate =
                            p.shape === 'chladni_circle' || p.shape === 'chladni_square';
                          return {
                            ...p,
                            chordLayout: 'grid',
                            shape: wasPlate ? 'sphere' : p.shape,
                            angle: wasPlate ? 'symmetrical' : p.angle,
                            orbit: wasPlate ? last3dViewRef.current.orbit : p.orbit,
                          };
                        })
                      }
                      style={{ width: '100%', textAlign: 'center', justifyContent: 'center' }}
                    >
                      {t.fourOrbsSplit}
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
                    <button
                      className={`option-chip ${
                        state.chordLayout === 'layers' && state.shape === 'chladni_circle'
                          ? 'active'
                          : ''
                      }`}
                      onClick={() =>
                        setState((p) => ({
                          ...p,
                          chordLayout: 'layers',
                          shape: 'chladni_circle',
                          angle: p.plateMedium === 'water3d' ? 'high' : 'above',
                          orbit: 'still',
                        }))
                      }
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, width: '100%' }}
                    >
                      <Disc size={12} /> {t.topPlateBtn}
                    </button>
                    <button
                      className={`option-chip ${
                        state.chordLayout === 'layers' && state.shape === 'chladni_square'
                          ? 'active'
                          : ''
                      }`}
                      onClick={() =>
                        setState((p) => ({
                          ...p,
                          chordLayout: 'layers',
                          shape: 'chladni_square',
                          plateMedium: 'metal',
                          angle: 'above',
                          orbit: 'still',
                        }))
                      }
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, width: '100%' }}
                    >
                      <Square size={12} /> {t.topSquarePlateBtn}
                    </button>
                    <button
                      className="option-chip"
                      onClick={() => {
                        setCameFromMusic(true);
                        setState((p) => applyMysterySync(p, activeMystery));
                        setOpenDrawer('options');
                      }}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, width: '100%' }}
                    >
                      <Pyramid size={12} /> {t.browseMonumentsBtn}
                    </button>
                  </div>
                </div>
              </div>

              {/* 3. FREQUENCY ANALYSIS & SENSITIVITY */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  background: 'rgba(255,255,255,0.025)',
                  padding: '10px 12px',
                  borderRadius: 9,
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.48)', letterSpacing: '0.07em' }}>
                  {t.musicStepAnalysis}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
                  <button
                    className={`option-chip ${state.musicAnalysisMode === 'clean' ? 'active' : ''}`}
                    onClick={() => setState((p) => ({ ...p, musicAnalysisMode: 'clean' }))}
                    style={{ width: '100%', textAlign: 'center', justifyContent: 'center' }}
                  >
                    {t.cleanHarmonic}
                  </button>
                  <button
                    className={`option-chip ${state.musicAnalysisMode === 'raw' ? 'active' : ''}`}
                    onClick={() => setState((p) => ({ ...p, musicAnalysisMode: 'raw' }))}
                    style={{ width: '100%', textAlign: 'center', justifyContent: 'center' }}
                  >
                    {t.rawSpectrum}
                  </button>
                </div>
                <button
                  className={`option-chip ${state.reverb ? 'active' : ''}`}
                  onClick={() => setState((p) => ({ ...p, reverb: !p.reverb }))}
                  style={{ width: '100%', textAlign: 'center', justifyContent: 'center' }}
                >
                  {t.reverbLabel}: {state.reverb ? t.onLabel : t.offLabel}
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', width: 88 }}>
                    {t.sensitivity}
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.05}
                    value={state.musicSensitivity}
                    onChange={(e) =>
                      setState((p) => ({ ...p, musicSensitivity: Number(e.target.value) }))
                    }
                    style={{ flex: 1, accentColor: '#ffffff' }}
                  />
                  <span style={{ fontSize: 12, width: 34 }}>{state.musicSensitivity.toFixed(1)}×</span>
                </div>
                {(() => {
                  const meterActive = musicFeatures.active || musicSource !== 'none';
                  const dbfsVal = meterActive ? musicFeatures.inputDbfs : -96;
                  const lufsVal = meterActive ? musicFeatures.shortTermLufs : -70;
                  const dbfsNorm = Math.max(0, Math.min(100, ((dbfsVal + 72) / 72) * 100));
                  const meterColor =
                    dbfsVal > -1.5 ? '#ff5b5b' : dbfsVal > -6 ? '#fbbf24' : '#4ee6d4';
                  return (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                        paddingTop: 4,
                        borderTop: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                        <span style={{ color: 'rgba(255,255,255,0.56)' }}>{t.inputMeterLabel}</span>
                        <span style={{ fontVariantNumeric: 'tabular-nums', color: 'rgba(255,255,255,0.9)', fontWeight: 600 }}>
                          {meterActive && dbfsVal > -94
                            ? `${dbfsVal.toFixed(1)} dBFS · ${lufsVal.toFixed(1)} LUFS`
                            : '−∞ dBFS · −70.0 LUFS'}
                        </span>
                      </div>
                      <div
                        style={{
                          width: '100%',
                          height: 4,
                          borderRadius: 99,
                          background: 'rgba(255,255,255,0.1)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${dbfsNorm}%`,
                            height: '100%',
                            background: meterColor,
                            transition: 'width 80ms linear',
                          }}
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>
              <MasterVolumeRow
                label={t.masterVolumeLabel}
                value={state.masterVolume}
                onChange={(v) => setState((p) => ({ ...p, masterVolume: v }))}
              />
            </>
          );
          })()}

          {/* MYSTERIES PANEL */}
          {state.mode === 'mysteries' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {(cameFromMusic || musicSource !== 'none' || musicFeatures.active) && (
                    <button
                      className="option-chip"
                      onClick={() => {
                        setCameFromMusic(false);
                        setState((p) => ({ ...p, mode: 'music' }));
                        setOpenDrawer('options');
                      }}
                      style={{ fontSize: 11, padding: '3px 8px' }}
                    >
                      {t.backToMusic}
                    </button>
                  )}
                  <div className="font-serif-display" style={{ fontSize: 16 }}>
                    {t.modeMysteries} ({filteredMysteries.length})
                  </div>
                </div>
                {!cameFromMusic && !isMusicPlayingNow && musicSource === 'none' && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      className={`option-chip ${state.soundOn ? 'active' : ''}`}
                      onClick={() => onListenMysteryPreset()}
                      style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}
                      title={t.mysteriesListenPreset}
                    >
                      {state.soundOn ? (
                        <>
                          <Volume2 size={11} /> {t.mysteriesSilencePreset}
                        </>
                      ) : (
                        <>
                          <Play size={11} /> {Math.round(state.freqHz)} Hz
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <input
                type="text"
                placeholder={t.mysteriesSearchPlaceholder}
                    value={mysterySearch}
                    onChange={(e) => setMysterySearch(e.target.value)}
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.16)',
                      borderRadius: 8,
                      padding: '7px 11px',
                      fontSize: 12,
                      outline: 'none',
                    }}
                  />
                  <div className="mystery-cats-grid">
                    {mysteryCategories.map((cat) => (
                      <button
                        key={cat.id}
                        title={cat.label}
                        className={`option-chip ${mysteryCat === cat.id ? 'active' : ''}`}
                        onClick={() => setMysteryCat(cat.id)}
                        style={{
                          width: '100%',
                          textAlign: 'center',
                          fontSize: 10,
                          padding: '5px 3px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                  <MasterVolumeRow
                    label={t.masterVolumeLabel}
                    value={state.masterVolume}
                    onChange={(v) => setState((p) => ({ ...p, masterVolume: v }))}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    {filteredMysteries.length === 0 ? (
                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', padding: '8px 0' }}>
                        {t.mysteriesNoResults}
                      </div>
                    ) : (
                      filteredMysteries.map((m) => {
                        const ev = evidenceLabels[m.evidenceType];
                        const copy = getMysteryCopy(m);
                        const isThisPlaying = !isMusicPlayingNow && state.soundOn && state.mysteryId === m.id;
                        return (
                          <div
                            key={m.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => setState((prev) => applyMysterySync(prev, m))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setState((prev) => applyMysterySync(prev, m));
                              }
                            }}
                            style={{
                              textAlign: 'left',
                              background:
                                state.mysteryId === m.id
                                  ? 'rgba(255,255,255,0.12)'
                                  : 'rgba(255,255,255,0.03)',
                              border: '1px solid rgba(255,255,255,0.1)',
                              borderRadius: 8,
                              padding: '10px 12px',
                              cursor: 'pointer',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 8,
                              }}
                            >
                              <span style={{ fontSize: 13, fontWeight: 500 }}>{copy.name}</span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                                {!cameFromMusic && !isMusicPlayingNow && musicSource === 'none' && (
                                  <button
                                    type="button"
                                    className={`option-chip ${isThisPlaying ? 'active' : ''}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (isThisPlaying) {
                                        setState((p) => ({ ...p, soundOn: false }));
                                      } else {
                                        onListenMysteryPreset(m);
                                      }
                                    }}
                                    style={{
                                      padding: '2px 7px',
                                      fontSize: 10,
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 3,
                                    }}
                                    title={
                                      isThisPlaying ? t.mysteriesSilencePreset : `${t.mysteriesListenPreset} (${m.freqHz} Hz)`
                                    }
                                  >
                                    {isThisPlaying ? <Pause size={9} /> : <Play size={9} />}
                                    <span>{m.freqHz} Hz</span>
                                  </button>
                                )}
                                <span style={{ fontSize: 11, color: ev.color }}>{ev.label}</span>
                              </div>
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: 'rgba(255,255,255,0.68)',
                                marginTop: 2,
                              }}
                            >
                              {m.freqHz} Hz · {shapeLabels[m.recommendedShape]}
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: 'rgba(255,255,255,0.52)',
                                marginTop: 3,
                              }}
                            >
                              {copy.description}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
            </div>
          )}

          {/* CHAKRAS OPTIONS PANEL */}
          {state.mode === 'chakras' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div className="font-serif-display" style={{ fontSize: 16 }}>
                    {t.chakrasTitle}
                  </div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)' }}>
                    {t.chakrasSubtitle}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 12, color: activeChakra.color, fontStyle: 'italic' }}>
                “{lang === 'en' ? activeChakra.cueEn : activeChakra.cueIt}”
              </div>
              <div className="chakra-cards-grid">
                {CHAKRA_PRESETS.map((c) => {
                  const sel = state.chakraId === c.id;
                  const activePlaying = sel && state.soundOn;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectChakra(c)}
                      style={{
                        background: activePlaying
                          ? `${c.color}28`
                          : sel
                          ? `${c.color}12`
                          : 'rgba(255,255,255,0.04)',
                        border: `1px solid ${
                          activePlaying ? c.color : sel ? `${c.color}70` : 'rgba(255,255,255,0.12)'
                        }`,
                        borderRadius: 8,
                        padding: '8px 4px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 3,
                        color: '#ffffff',
                      }}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: sel && !state.soundOn ? `${c.color}66` : c.color,
                        }}
                      />
                      <span style={{ fontSize: 10, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                        {lang === 'en' ? c.nameEn : c.nameIt}
                      </span>
                      <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.62)' }}>
                        {c.freqHz} Hz
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* FREQS PANEL */}
          {state.mode === 'freqs' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', width: 76 }}>
                  {t.frequency}
                </span>
                <input
                  type="range"
                  min={Math.log2(20)}
                  max={Math.log2(2000)}
                  step={0.005}
                  value={Math.log2(Math.max(20, Math.min(2000, state.freqHz)))}
                  onChange={(e) => {
                    const rawHz = Math.pow(2, Number(e.target.value));
                    setState((p) => ({
                      ...p,
                      freqHz:
                        p.scale !== 'Any pitch'
                          ? quantizeFreqToScale(rawHz, p.scale, p.tuningHz)
                          : rawHz,
                    }));
                  }}
                  style={{ flex: 1, accentColor: '#ffffff' }}
                />
                <span style={{ fontSize: 12, width: 64, textAlign: 'right' }}>
                  {Math.round(state.freqHz)} Hz
                </span>
              </div>

              {(state.shape === 'chladni_square' ||
                (state.shape === 'chladni_circle' && state.plateMedium !== 'water3d')) && (() => {
                const plateKind = state.shape === 'chladni_square' ? 'chladni_square' : 'chladni_circle';
                const allowAsymmetricM1 = state.speakerPosition !== 'center';
                const nearest = snapFreqToPlateMode(state.freqHz, plateKind, allowAsymmetricM1);
                const isCirclePad = plateKind === 'chladni_circle';
                const padModes = isCirclePad
                  ? allowAsymmetricM1
                    ? CIRCLE_MODES
                    : CIRCLE_MODES.filter((m) => m.m !== 1)
                  : SQUARE_MODES;
                const padCols = isCirclePad ? (allowAsymmetricM1 ? 4 : 3) : 3;
                const isSnapped = Math.abs(state.freqHz - nearest.freqHz) < 0.8;
                return (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                      background: 'rgba(255,255,255,0.03)',
                      padding: '8px 10px',
                      borderRadius: 9,
                      border: '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.07em' }}>
                        {t.plateModePadTitle}
                      </span>
                      <button
                        type="button"
                        className={`option-chip ${isSnapped ? 'active' : ''}`}
                        onClick={() =>
                          setState((p) => ({
                            ...p,
                            freqHz: nearest.freqHz,
                            scale: 'Any pitch',
                          }))
                        }
                        style={{ padding: '3px 9px', fontSize: 10.5, whiteSpace: 'nowrap' }}
                      >
                        {t.snapResonanceBtn} · {Math.round(nearest.freqHz)} Hz {nearest.label}
                      </button>
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: `repeat(${padCols}, minmax(0, 1fr))`,
                        gap: 4,
                        maxHeight: 132,
                        overflowY: 'auto',
                      }}
                    >
                      {padModes.map((mode) => {
                        const modeLabel = 'label' in mode ? mode.label : `(${mode.m},${mode.n})`;
                        const activeMode = Math.abs(state.freqHz - mode.freqHz) < 0.8;
                        return (
                          <button
                            key={`${modeLabel}-${mode.freqHz}`}
                            type="button"
                            className={`option-chip ${activeMode ? 'active' : ''}`}
                            onClick={() =>
                              setState((p) => ({
                                ...p,
                                freqHz: mode.freqHz,
                                scale: 'Any pitch',
                              }))
                            }
                            style={{
                              width: '100%',
                              textAlign: 'center',
                              fontSize: 10,
                              padding: '4px 3px',
                              fontVariantNumeric: 'tabular-nums',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {modeLabel} · {Math.round(mode.freqHz)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              <OptionRow
                label={t.scale}
                options={Object.keys(SCALES) as ScaleName[]}
                value={state.scale}
                columns={2}
                formatOption={(v) => t.scaleLabels[v] ?? v}
                onChange={(scale) =>
                  setState((p) => ({
                    ...p,
                    scale,
                    freqHz:
                      scale !== 'Any pitch'
                        ? quantizeFreqToScale(p.freqHz, scale, p.tuningHz)
                        : p.freqHz,
                  }))
                }
              />
              <OptionRow
                label={t.chord}
                options={Object.keys(CHORD_INTERVALS) as ChordName[]}
                value={state.chord}
                columns={4}
                formatOption={(v) => t.chordLabels[v] ?? v}
                onChange={(chord) => setState((p) => ({ ...p, chord }))}
              />
              {musicSource === 'none' && !musicFeatures.active && (
                <>
                  <OptionRow
                    label={t.instrument}
                    options={ALL_INSTRUMENTS}
                    value={state.instrument}
                    columns={3}
                    formatOption={(v) => t.instrumentLabels[v] ?? v}
                    onChange={(instrument) => setState((p) => ({ ...p, instrument }))}
                  />
                  <OptionRow
                    label={t.detune}
                    options={ALL_DETUNES.map((d) => (d === 0 ? 'Off' : `${d} Hz`))}
                    value={state.detuneHz === 0 ? 'Off' : `${state.detuneHz} Hz`}
                    columns={3}
                    formatOption={(v) => (v === 'Off' ? t.detuneOff : v)}
                    onChange={(v) =>
                      setState((p) => ({
                        ...p,
                        detuneHz: v === 'Off' ? 0 : Number(v.replace(' Hz', '')),
                      }))
                    }
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 4 }}>
                    <button
                      className={`option-chip ${state.reverb ? 'active' : ''}`}
                      onClick={() => setState((p) => ({ ...p, reverb: !p.reverb }))}
                      style={{ width: '100%', textAlign: 'center', justifyContent: 'center' }}
                    >
                      {t.reverbLabel}: {state.reverb ? t.onLabel : t.offLabel}
                    </button>
                    <button
                      className={`option-chip ${state.pulse ? 'active' : ''}`}
                      onClick={() => setState((p) => ({ ...p, pulse: !p.pulse }))}
                      style={{ width: '100%', textAlign: 'center', justifyContent: 'center' }}
                    >
                      {t.pulseLabel}: {state.pulse ? t.onLabel : t.offLabel}
                    </button>
                  </div>
                </>
              )}
              <MasterVolumeRow
                label={t.masterVolumeLabel}
                value={state.masterVolume}
                onChange={(v) => setState((p) => ({ ...p, masterVolume: v }))}
              />
            </>
          )}
        </div>
      )}

      {/* BOTTOM-RIGHT: SHAPES, CHLADNI PLATES & CUSTOM 3D MODEL DRAWER */}
      {openDrawer === 'shapes' && (
        <div
          className="glass-panel"
          style={{
            position: 'fixed',
            bottom: 68,
            right: 24,
            zIndex: 40,
            padding: 14,
            width: 'min(395px, calc(100vw - 48px))',
            maxHeight: '72vh',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 9,
          }}
        >
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', letterSpacing: '0.08em' }}>
            {t.shapesAndPlatesTitle}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
            {LEVEL1_SHAPES.map((sh) => (
              <button
                key={sh}
                className={`option-chip ${state.shape === sh ? 'active' : ''}`}
                onClick={() => selectShape(sh)}
                style={{ width: '100%', textAlign: 'center', fontSize: 11 }}
              >
                {shapeLabels[sh]}
              </button>
            ))}
          </div>

          <div
            style={{
              fontSize: 11,
              color: 'rgba(255,255,255,0.45)',
              letterSpacing: '0.08em',
              marginTop: 4,
            }}
            title={t.plateMediumTooltip}
          >
            {t.plateMediumSectionTitle}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
            {(
              [
                { id: 'metal' as const, label: t.plateMediumMetal },
                { id: 'fluid' as const, label: t.plateMediumFluid },
                { id: 'water3d' as const, label: t.plateMediumWater3d },
              ]
            ).map((med) => (
              <button
                key={med.id}
                type="button"
                className={`option-chip ${
                  state.shape === 'chladni_circle' && state.plateMedium === med.id ? 'active' : ''
                }`}
                onClick={() => {
                  const wasPlate =
                    state.shape === 'chladni_circle' || state.shape === 'chladni_square';
                  if (!wasPlate) {
                    last3dViewRef.current = { angle: state.angle, orbit: state.orbit };
                  }
                  const hasActiveMusic = musicSource !== 'none' || musicFeatures.active;
                  const leavingMystery =
                    state.mode === 'mysteries' && activeMystery.recommendedShape !== 'chladni_circle';
                  setState((p) => ({
                    ...p,
                    shape: 'chladni_circle',
                    plateMedium: med.id,
                    chordLayout: 'layers',
                    gridFocusBand: 'all',
                    angle: med.id === 'water3d' ? 'high' : 'above',
                    orbit: 'still',
                    ...(leavingMystery ? { mode: hasActiveMusic ? 'music' : 'freqs' } : {}),
                  }));
                }}
                style={{ width: '100%', textAlign: 'center', fontSize: 10, padding: '6px 4px' }}
              >
                {med.label}
              </button>
            ))}
          </div>

          <div
            style={{
              fontSize: 11,
              color: 'rgba(255,255,255,0.45)',
              letterSpacing: '0.08em',
              marginTop: 4,
            }}
          >
            {t.customModelTitle}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                className={`option-chip ${state.shape === 'custom_glb' ? 'active' : ''}`}
                onClick={() => glbInputRef.current?.click()}
                style={{
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  flex: 1,
                  minWidth: 0,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                <Cuboid size={13} style={{ flexShrink: 0 }} />{' '}
                {loadedGlbName ? `${t.modelLoaded}: ${loadedGlbName}` : t.uploadGlb}
              </button>
              {loadedGlbName && (
                <button
                  type="button"
                  className="option-chip"
                  onClick={onUnloadGlb}
                  title={t.unloadGlbTooltip}
                  style={{ padding: '6px 8px', flexShrink: 0, display: 'flex', alignItems: 'center' }}
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <button
              className="option-chip"
              onClick={() => {
                if (state.mode === 'music' || musicSource !== 'none' || musicFeatures.active) {
                  setCameFromMusic(true);
                }
                setState((p) => applyMysterySync(p, activeMystery));
                setOpenDrawer('options');
              }}
              style={{ textAlign: 'left', display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Pyramid size={13} /> {t.browseMonumentsBtn}
            </button>
          </div>
        </div>
      )}

      {/* DEDICATED UNIFIED VISUALS & 3D PHYSICS DRAWER (consistent across Freqs / Mysteries / Music) */}
      {openDrawer === 'visuals' && (
        <div
          className="glass-panel"
          style={{
            position: 'fixed',
            bottom: 68,
            right: 24,
            zIndex: 40,
            padding: 14,
            width: 'min(420px, calc(100vw - 48px))',
            maxHeight: '72vh',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.52)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            {t.visualsPanelTitle}
          </div>
          <OptionRow
            label={t.grains}
            options={ALL_GRAINS}
            value={state.grains}
            columns={4}
            formatOption={(v) => t.grainLabels[v] ?? v}
            onChange={(grains) => setState((p) => ({ ...p, grains }))}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', width: 76, flexShrink: 0 }}>
              {t.qualityLabel}
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6, flex: 1 }}>
              {(
                [
                  {
                    id: 'auto',
                    label: t.qualityAuto,
                    tip: `${t.qualityAuto} (${
                      effectiveQuality === 'low'
                        ? t.qualityLowShort
                        : effectiveQuality === 'medium'
                        ? t.qualityMedShort
                        : t.qualityHighShort
                    })`,
                  },
                  { id: 'low', label: t.qualityLowShort, tip: t.qualityLow },
                  { id: 'medium', label: t.qualityMedShort, tip: t.qualityMedium },
                  { id: 'high', label: t.qualityHighShort, tip: t.qualityHigh },
                ] as { id: QualityPreset; label: string; tip: string }[]
              ).map((qOpt) => (
                <button
                  key={qOpt.id}
                  title={qOpt.tip}
                  className={`option-chip ${state.quality === qOpt.id ? 'active' : ''}`}
                  onClick={() => setState((p) => ({ ...p, quality: qOpt.id }))}
                  style={{ width: '100%', textAlign: 'center', padding: '5px 4px', fontSize: 11, whiteSpace: 'nowrap' }}
                >
                  {qOpt.label}
                </button>
              ))}
            </div>
          </div>
          <OptionRow
            label={t.mirror}
            options={ALL_MIRRORS}
            value={state.mirror}
            columns={3}
            formatOption={(v) => t.mirrorLabels[v] ?? v}
            onChange={(mirror) => setState((p) => ({ ...p, mirror }))}
          />
          <OptionRow
            label={t.orbit}
            options={ALL_ORBITS}
            value={
              state.shape === 'chladni_circle' || state.shape === 'chladni_square'
                ? 'still'
                : state.orbit
            }
            columns={5}
            disabledOptions={
              state.shape === 'chladni_circle' || state.shape === 'chladni_square'
                ? ALL_ORBITS.filter((o) => o !== 'still')
                : undefined
            }
            disabledTooltip={t.orbitPlateLockedHint}
            formatOption={(v) => t.orbitLabels[v] ?? v}
            onChange={(orbit) => setState((p) => ({ ...p, orbit }))}
          />
          <OptionRow
            label={t.speakerPosLabel}
            options={['center', 'edge', 'stereo'] as SpeakerPosition[]}
            value={
              state.shape === 'chladni_square' ||
              (state.mode === 'music' && state.chordLayout === 'grid')
                ? 'center'
                : state.speakerPosition
            }
            columns={3}
            disabledOptions={
              state.shape === 'chladni_square' ||
              (state.mode === 'music' && state.chordLayout === 'grid')
                ? (['edge', 'stereo'] as SpeakerPosition[])
                : undefined
            }
            disabledTooltip={t.speakerDisabledTooltip}
            formatOption={(v) =>
              v === 'center' ? t.speakerCenter : v === 'edge' ? t.speakerEdge : t.speakerStereo
            }
            onChange={(speakerPosition) => setState((p) => ({ ...p, speakerPosition }))}
          />
          <div
            style={{
              borderTop: '1px solid rgba(255,255,255,0.1)',
              paddingTop: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            {state.shape === 'sphere' && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  marginBottom: 4,
                  paddingBottom: 8,
                  borderBottom: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.48)', letterSpacing: '0.07em' }}>
                  {t.sphereSliceTitle}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
                  {(
                    [
                      { id: 'off' as SphereSliceMode, label: t.sphereSliceOff },
                      { id: 'half' as SphereSliceMode, label: t.sphereSliceHalf },
                      { id: 'slab' as SphereSliceMode, label: t.sphereSliceSlab },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`option-chip ${state.sphereSliceMode === opt.id ? 'active' : ''}`}
                      onClick={() => setState((p) => ({ ...p, sphereSliceMode: opt.id }))}
                      style={{ width: '100%', textAlign: 'center', fontSize: 11, padding: '5px 4px' }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {state.sphereSliceMode !== 'off' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.58)', width: 62 }}>
                      {t.sphereSlicePosLabel}
                    </span>
                    <input
                      type="range"
                      min={-0.85}
                      max={0.85}
                      step={0.02}
                      value={state.sphereSliceOffset}
                      onChange={(e) =>
                        setState((p) => ({ ...p, sphereSliceOffset: Number(e.target.value) }))
                      }
                      style={{ flex: 1, accentColor: '#ffffff' }}
                    />
                    <span style={{ fontSize: 11, width: 38, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {state.sphereSliceOffset.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            )}
            <button
              className={`option-chip ${state.innerOrbInsideShapes ? 'active' : ''}`}
              onClick={() =>
                setState((p) => ({ ...p, innerOrbInsideShapes: !p.innerOrbInsideShapes }))
              }
            >
              {t.innerOrbToggle}: {state.innerOrbInsideShapes ? t.onLabel : t.offLabel}
            </button>
            <button
              className={`option-chip ${state.showWireframe ? 'active' : ''}`}
              onClick={() => setState((p) => ({ ...p, showWireframe: !p.showWireframe }))}
            >
              {t.wireframeToggle}: {state.showWireframe ? t.visible : t.hidden}
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT BAR */}
      <div
        className={`${uiVisibleClass} hud-bottom-left ${state.mode === 'tools' ? 'hud-tools' : ''}`}
        style={{
          position: 'fixed',
          zIndex: 30,
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          maxWidth: state.mode === 'tools' ? 'calc(100vw - 48px)' : 'calc(100vw - 196px)',
          gap: 10,
        }}
      >
        <button
          className={`pill-btn ${openDrawer === 'mode' ? 'active' : ''}`}
          onClick={() => setOpenDrawer((d) => (d === 'mode' ? 'none' : 'mode'))}
          style={{ fontSize: 15, color: '#ffffff' }}
        >
          {state.mode === 'freqs'
            ? t.modeFreqs
            : state.mode === 'mysteries'
            ? t.modeMysteries
            : state.mode === 'music'
            ? t.modeMusic
            : state.mode === 'chakras'
            ? t.modeChakras
            : t.modeToolsSand}
        </button>

        {state.mode !== 'tools' && (
          <button
            className={`pill-btn ${openDrawer === 'options' ? 'active' : ''}`}
            onClick={() => setOpenDrawer((d) => (d === 'options' ? 'none' : 'options'))}
            title={t.optionsTooltip}
          >
            <MoreHorizontal size={18} />
          </button>
        )}

        {state.mode === 'tools' && (
          <button
            className={`pill-btn ${openDrawer === 'toolsCatalog' ? 'active' : ''}`}
            onClick={() =>
              setOpenDrawer((d) => (d === 'toolsCatalog' ? 'none' : 'toolsCatalog'))
            }
            title={t.toolsCatalogTitle}
          >
            <MoreHorizontal size={18} />
          </button>
        )}

        {state.mode === 'music' && (
          <button
            className="option-chip"
            onClick={() => audioInputRef.current?.click()}
            style={{ display: 'flex', alignItems: 'center', gap: 5 }}
          >
            <Upload size={12} /> MP3 / WAV
          </button>
        )}

        <button className="pill-btn" onClick={onRandomize} title={t.randomizeTooltip}>
          <Dices size={17} />
        </button>

        {state.mode === 'freqs' && musicSource === 'none' && !musicFeatures.active && (
          <button
            className={`pill-btn ${showKeyboardDock ? 'active' : ''}`}
            onClick={() => {
              setShowKeyboardDock((v) => {
                const next = !v;
                if (next) setOpenDrawer('none');
                return next;
              });
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: 999,
              padding: '4px 10px',
              fontSize: 11,
              color: showKeyboardDock ? '#ffffff' : 'rgba(255,255,255,0.8)',
            }}
            title={t.tastiMorphTooltip}
          >
            <Piano size={13} />
            <span>{t.tastiMorph}</span>
          </button>
        )}
      </div>

      {/* FLOATING CYMATICS MORPH SLIDER & PLAYABLE KEYS DOCK (Freqs mode only, no song active) */}
      {showKeyboardDock &&
        openDrawer === 'none' &&
        state.mode === 'freqs' &&
        musicSource === 'none' &&
        !musicFeatures.active && (
        <div
          className="glass-panel"
          style={{
            position: 'fixed',
            bottom: 66,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 28,
            padding: '10px 14px',
            width: 'min(640px, calc(100vw - 40px))',
            display: 'flex',
            flexDirection: 'column',
            gap: 9,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              className={`option-chip ${isSweeping ? 'active' : ''}`}
              onClick={onToggleSweep}
              style={{ display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}
              title={t.autoSweepTooltip}
            >
              <Waves size={12} /> {isSweeping ? t.stopSweep : t.autoSweep}
            </button>

            <input
              type="range"
              min={Math.log2(20)}
              max={Math.log2(2000)}
              step={0.005}
              value={Math.log2(Math.max(20, Math.min(2000, state.freqHz)))}
              onChange={(e) => {
                onStopSweep();
                const rawHz = Math.pow(2, Number(e.target.value));
                setState((p) => ({
                  ...p,
                  mode: 'freqs',
                  freqHz:
                    p.scale !== 'Any pitch'
                      ? quantizeFreqToScale(rawHz, p.scale, p.tuningHz)
                      : rawHz,
                }));
              }}
              style={{ flex: 1, accentColor: '#ffffff' }}
            />

            <span style={{ fontSize: 12, width: 62, textAlign: 'right', opacity: 0.85 }}>
              {state.freqHz >= 10 ? `${Math.round(state.freqHz)} Hz` : `${state.freqHz.toFixed(1)} Hz`}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)', marginRight: 2 }}>
              {t.soundLabel}
            </span>
            {ALL_INSTRUMENTS.map(
              (inst) => (
                <button
                  key={inst}
                  className={`option-chip ${state.instrument === inst ? 'active' : ''}`}
                  onClick={() => setState((p) => ({ ...p, instrument: inst }))}
                  style={{ padding: '2px 8px', fontSize: 11 }}
                >
                  {t.instrumentLabels[inst] ?? inst}
                </button>
              )
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 5 }}>
            {playableKeys.map((k, idx) => (
              <button
                key={idx}
                onClick={() => onTriggerKeyNote(k.freqHz)}
                className="option-chip"
                style={{
                  borderRadius: 7,
                  padding: '8px 4px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 2,
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 600, color: '#ffffff' }}>{k.label}</span>
                <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.45)' }}>
                  [{k.keyChar}]
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* BOTTOM-RIGHT BAR (Orbs / Chladni only — cleanly hidden inside standalone Tools Studio) */}
      {state.mode !== 'tools' && (
      <div
        className={`${uiVisibleClass} hud-bottom-right`}
        style={{
          position: 'fixed',
          zIndex: 30,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          flexWrap: 'wrap',
          maxWidth: 'calc(100vw - 48px)',
          gap: 8,
        }}
      >
        <button
          className={`pill-btn ${openDrawer === 'shapes' ? 'active' : ''}`}
          onClick={() => setOpenDrawer((d) => (d === 'shapes' ? 'none' : 'shapes'))}
          title={shapeLabels[state.shape]}
          style={{ display: 'flex', alignItems: 'center', gap: 5 }}
        >
          {state.shape === 'sphere' ? (
            <Circle size={17} />
          ) : state.shape.includes('pyramid') ||
            state.shape === 'cheops' ||
            state.shape === 'khafre_malanga' ||
            state.shape === 'giza_plateau' ||
            state.shape === 'djoser_saqqara' ? (
            <Pyramid size={17} />
          ) : (
            <Box size={17} />
          )}
        </button>

        <button
          className={`pill-btn ${openDrawer === 'visuals' ? 'active' : ''}`}
          onClick={() => setOpenDrawer((d) => (d === 'visuals' ? 'none' : 'visuals'))}
          title={t.visualsBtnTooltip}
          aria-label={t.visualsBtnTooltip}
        >
          <SlidersHorizontal size={16} />
        </button>

        <button
          className="pill-btn"
          onClick={cycleAngle}
          title={angleLabels[state.angle]}
        >
          <Eye size={17} />
        </button>

        {cameraMoved && onResetCamera && (
          <button
            className="pill-btn"
            onClick={onResetCamera}
            title={t.resetViewTooltip}
            aria-label={t.resetViewTooltip}
          >
            <RotateCcw size={15} />
          </button>
        )}

        {(state.mode === 'music' || state.mode === 'freqs') && (
          <button
            className="pill-btn"
            onClick={() =>
              setState((p) => {
                const toGrid = p.chordLayout === 'layers';
                const wasPlate =
                  p.shape === 'chladni_circle' || p.shape === 'chladni_square';
                return {
                  ...p,
                  chordLayout: toGrid ? 'grid' : 'layers',
                  gridFocusBand: 'all',
                  ...(toGrid && wasPlate
                    ? {
                        shape: 'sphere',
                        angle: 'symmetrical',
                        orbit: last3dViewRef.current.orbit,
                      }
                    : {}),
                };
              })
            }
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: 999,
              padding: '4px 10px',
              fontSize: 11,
              color: 'rgba(255,255,255,0.85)',
            }}
            title={state.chordLayout === 'layers' ? t.oneOrbUnified : t.fourOrbsSplit}
          >
            {state.chordLayout === 'layers' ? <Layers size={14} /> : <Grid2x2 size={14} />}
            <span>{state.chordLayout === 'layers' ? t.oneOrb : t.fourOrbs}</span>
          </button>
        )}

        <button
          className="pill-btn"
          onClick={() => setState((p) => ({ ...p, locked: !p.locked }))}
          title={t.lockTooltip}
        >
          {state.locked ? <Lock size={16} /> : <Unlock size={16} />}
        </button>

        <button
          className={`pill-btn ${openDrawer === 'color' ? 'active' : ''}`}
          onClick={() => setOpenDrawer((d) => (d === 'color' ? 'none' : 'color'))}
          title={t.particleColorTooltip}
          aria-label={t.particleColorTooltip}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '5px',
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: '50%',
              background: state.particleColor || '#ffffff',
              border: '1.5px solid rgba(255,255,255,0.6)',
              boxShadow:
                openDrawer === 'color' ? '0 0 0 2px rgba(255,255,255,0.35)' : 'none',
            }}
          />
        </button>

        <button className="pill-btn" onClick={onShare} title={t.shareTooltip}>
          <Share2 size={16} />
        </button>
      </div>
      )}

      {/* BOTTOM-RIGHT COLOR PICKER & CYMATICS COLOR THEMES POPOVER */}
      {openDrawer === 'color' && (
        <div
          className="glass-panel"
          style={{
            position: 'fixed',
            bottom: 68,
            right: 24,
            zIndex: 40,
            padding: 14,
            width: 'min(300px, calc(100vw - 48px))',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.48)', letterSpacing: '0.08em' }}>
            {t.colorThemesTitle}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
            {COLOR_THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                className={`option-chip ${state.colorTheme === theme.id ? 'active' : ''}`}
                onClick={() => setState((p) => ({ ...p, colorTheme: theme.id }))}
                style={{ width: '100%', textAlign: 'center', fontSize: 11, padding: '5px 4px' }}
              >
                {lang === 'en' ? theme.labelEn : theme.labelIt}
              </button>
            ))}
          </div>

          <div
            style={{
              fontSize: 10,
              color: 'rgba(255,255,255,0.48)',
              letterSpacing: '0.08em',
              marginTop: 2,
            }}
          >
            {t.colorSolidTitle}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            {PRESET_PARTICLE_COLORS.map((hex) => {
              const active =
                state.colorTheme === 'custom' &&
                (state.particleColor || '#ffffff').toLowerCase() === hex;
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() =>
                    setState((p) => ({ ...p, colorTheme: 'custom', particleColor: hex }))
                  }
                  aria-label={`Color ${hex}`}
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    background: hex,
                    border: active ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.28)',
                    boxShadow: active ? '0 0 0 2px rgba(255,255,255,0.35)' : 'none',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                />
              );
            })}

            {/* Last dot: native custom color picker */}
            <button
              type="button"
              onClick={() => colorPickerRef.current?.click()}
              title={t.customColorBtnTooltip}
              aria-label={t.customColorBtnTooltip}
              style={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                background:
                  'conic-gradient(from 0deg, #ff4d6d, #ffb703, #4ee6d4, #6c7cff, #c77dff, #ff4d6d)',
                border: '1.5px solid rgba(255,255,255,0.75)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#000000',
                fontWeight: 700,
                fontSize: 12,
                cursor: 'pointer',
                padding: 0,
                position: 'relative',
              }}
            >
              <Plus size={11} strokeWidth={2.75} />
              <input
                ref={colorPickerRef}
                type="color"
                value={state.particleColor || '#ffffff'}
                onChange={(e) => {
                  const next = e.target.value.toLowerCase();
                  setState((p) => ({ ...p, colorTheme: 'custom', particleColor: next }));
                }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  opacity: 0,
                  width: '100%',
                  height: '100%',
                  cursor: 'pointer',
                }}
              />
            </button>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATION */}
      {statusToast && (
        <div
          className="glass-panel"
          style={{
            position: 'fixed',
            top: 22,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 70,
            padding: '7px 14px',
            fontSize: 12,
            color: '#ffffff',
          }}
        >
          {statusToast}
        </div>
      )}

      {/* FLOATING MINI MUSIC PLAYER (persists across Mysteries & Freqs whenever music is loaded & drawers closed) */}
      {musicSource !== 'none' &&
        state.mode !== 'chakras' &&
        state.mode !== 'tools' &&
        !showKeyboardDock &&
        openDrawer === 'none' && (
          <div
            className="glass-panel"
            style={{
              position: 'fixed',
              bottom: 68,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 32,
              padding: '7px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              maxWidth: 'min(520px, calc(100vw - 40px))',
              fontSize: 12,
            }}
          >
            <Music size={14} style={{ opacity: 0.78, flexShrink: 0 }} />
            <span
              style={{
                maxWidth: 185,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                color: '#ffffff',
              }}
              title={loadedTrackName ?? ''}
            >
              {musicSource === 'file'
                ? loadedTrackName ?? t.audioFileLabel
                : musicSource === 'demo'
                ? t.demoTrackName
                : t.micTrackName}
            </span>

            {musicSource === 'file' && (
              <>
                <button
                  className="option-chip"
                  onClick={onTogglePlayPauseTrack}
                  style={{ padding: '4px 8px', display: 'flex', alignItems: 'center' }}
                  title={isTrackPlaying ? t.pauseBtn : t.playBtn}
                >
                  {isTrackPlaying ? <Pause size={12} /> : <Play size={12} />}
                </button>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', whiteSpace: 'nowrap' }}>
                  {formatTime(trackProgress.current)} / {formatTime(trackProgress.duration)}
                </span>
              </>
            )}

            <button
              className="option-chip"
              onClick={() => {
                setState((p) => ({ ...p, mode: 'music' }));
                setOpenDrawer('options');
              }}
              style={{ padding: '4px 8px', display: 'flex', alignItems: 'center', gap: 4 }}
              title={t.openMusicPanelTooltip}
            >
              <Settings2 size={12} />
            </button>

            <button
              className="option-chip"
              onClick={onStopMusic}
              style={{ padding: '4px 8px', display: 'flex', alignItems: 'center' }}
              title={t.stopMusicTooltip}
            >
              <X size={12} />
            </button>
          </div>
        )}

      {/* FLOATING 7 CHAKRA MEDITATION CARDS BAR (4th Tab, click any Chakra card to immediately play Hz) */}
      {state.mode === 'chakras' && openDrawer === 'none' && !showKeyboardDock && (
        <div
          className="glass-panel chakra-floating-bar"
          style={{
            position: 'fixed',
            bottom: 68,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 31,
            padding: '10px 12px',
            width: 'min(820px, calc(100vw - 36px))',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              flexWrap: 'wrap',
              fontSize: 11,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className={`option-chip ${chakraSessionActive ? 'active' : ''}`}
                onClick={() => {
                  if (chakraSessionActive) {
                    setChakraSessionActive(false);
                    setState((p) => ({ ...p, soundOn: false }));
                  } else {
                    setChakraSecondsLeft(chakraMinutes * 60);
                    setChakraSessionActive(true);
                    onSelectChakra(activeChakra, true);
                  }
                }}
                style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}
              >
                {chakraSessionActive ? <Pause size={11} /> : <Play size={11} />}
                <span>
                  {chakraSessionActive
                    ? `${t.chakrasSessionPause} · ${formatTime(chakraSecondsLeft)}`
                    : t.chakrasSessionStart}
                </span>
              </button>

              {([3, 5, 10] as const).map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={chakraSessionActive}
                  className={`option-chip ${chakraMinutes === mins ? 'active' : ''}`}
                  onClick={() => {
                    setChakraMinutes(mins);
                    setChakraSecondsLeft(mins * 60);
                  }}
                  style={{ fontSize: 10, padding: '3px 7px', opacity: chakraSessionActive ? 0.5 : 1 }}
                >
                  {mins}m
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`option-chip ${state.chakraOm ? 'active' : ''}`}
                onClick={() => setState((p) => ({ ...p, chakraOm: !p.chakraOm }))}
                style={{ fontSize: 10, padding: '3px 8px' }}
              >
                {t.chakrasOmLabel}
              </button>
              <button
                type="button"
                className={`option-chip ${state.chakraBreathGuide ? 'active' : ''}`}
                onClick={() =>
                  setState((p) => ({ ...p, chakraBreathGuide: !p.chakraBreathGuide }))
                }
                style={{ fontSize: 10, padding: '3px 8px' }}
              >
                {t.chakrasBreathLabel}
              </button>
              <button
                type="button"
                className={`option-chip ${state.chakraLotusBg ? 'active' : ''}`}
                onClick={() => setState((p) => ({ ...p, chakraLotusBg: !p.chakraLotusBg }))}
                style={{ fontSize: 10, padding: '3px 8px' }}
              >
                {t.chakrasLotusBgLabel}
              </button>
              <select
                aria-label={t.chakrasAmbienceLabel}
                value={state.chakraAmbience}
                onChange={(e) =>
                  setState((p) => ({ ...p, chakraAmbience: e.target.value as ChakraAmbience }))
                }
                style={{
                  background: 'rgba(18, 18, 22, 0.92)',
                  color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.18)',
                  borderRadius: 999,
                  padding: '3px 8px',
                  fontSize: 10,
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                {(lang === 'en'
                  ? [
                      { id: 'auto', label: 'Ambience: Auto' },
                      { id: 'ocean', label: 'Ocean Waves' },
                      { id: 'brook', label: 'Forest Brook' },
                      { id: 'campfire', label: 'Campfire' },
                      { id: 'meadow', label: 'Spring Meadow' },
                      { id: 'bowl', label: 'Singing Bowl' },
                      { id: 'space', label: 'Floating Space' },
                      { id: 'tambura', label: 'Tambura Drone' },
                      { id: 'off', label: 'Ambience: Off' },
                    ]
                  : [
                      { id: 'auto', label: 'Sottofondo: Auto' },
                      { id: 'ocean', label: 'Onde Oceano' },
                      { id: 'brook', label: 'Ruscello Bosco' },
                      { id: 'campfire', label: 'Fuoco Caldo' },
                      { id: 'meadow', label: 'Prato' },
                      { id: 'bowl', label: 'Campana' },
                      { id: 'space', label: 'Spazio' },
                      { id: 'tambura', label: 'Tambura' },
                      { id: 'off', label: 'Sottofondo: Off' },
                    ]
                ).map((amb) => (
                  <option key={amb.id} value={amb.id}>
                    {amb.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={`option-chip ${state.reverb ? 'active' : ''}`}
                onClick={() => setState((p) => ({ ...p, reverb: !p.reverb }))}
                style={{ fontSize: 10, padding: '3px 8px' }}
              >
                {t.reverbLabel}: {state.reverb ? t.onLabel : t.offLabel}
              </button>
              <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'rgba(255,255,255,0.65)' }}>
                <span>{t.chakrasVolumeLabel}</span>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={state.chakraVolume}
                  onChange={(e) =>
                    setState((p) => ({ ...p, chakraVolume: Number(e.target.value) }))
                  }
                  style={{ width: 58, accentColor: activeChakra.color }}
                />
              </label>
            </div>
          </div>

          <div className="chakra-cards-grid">
            {CHAKRA_PRESETS.map((c) => {
              const selected = state.chakraId === c.id;
              const activePlaying = selected && state.soundOn;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectChakra(c)}
                  style={{
                    background: activePlaying
                      ? `${c.color}2a`
                      : selected
                      ? `${c.color}12`
                      : 'rgba(255,255,255,0.035)',
                    border: `1px solid ${
                      activePlaying ? c.color : selected ? `${c.color}70` : 'rgba(255,255,255,0.12)'
                    }`,
                    boxShadow: activePlaying ? `0 0 12px ${c.color}33` : 'none',
                    borderRadius: 9,
                    padding: '8px 6px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 3,
                    color: '#ffffff',
                    transition: 'all 140ms ease',
                  }}
                >
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: '50%',
                      background: selected && !state.soundOn ? `${c.color}66` : c.color,
                      boxShadow: activePlaying ? `0 0 6px ${c.color}` : 'none',
                    }}
                  />
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                    }}
                  >
                    {lang === 'en' ? c.nameEn : c.nameIt}
                  </span>
                  <span style={{ fontSize: 9.5, color: 'rgba(255,255,255,0.56)' }}>
                    {lang === 'en' ? c.focusEn : c.focusIt}
                  </span>
                  <span style={{ fontSize: 10, color: c.color, fontVariantNumeric: 'tabular-nums' }}>
                    {c.freqHz} Hz
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* LEARN / GUIDES MODAL (IT & EN, inspired by CymaVis Learn) */}
      {openDrawer === 'learn' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.74)',
            backdropFilter: 'blur(8px)',
            zIndex: 55,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setOpenDrawer('none')}
        >
          <div
            className="glass-panel"
            style={{
              padding: 22,
              width: 'min(680px, 100%)',
              maxHeight: '86vh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <div className="font-serif-display" style={{ fontSize: 19 }}>
                  {t.learnTitle}
                </div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)' }}>
                  {t.learnSubtitle}
                </div>
              </div>
              <button className="pill-btn" onClick={() => setOpenDrawer('none')}>
                {t.close}
              </button>
            </div>

            <input
              type="text"
              placeholder={t.learnSearchPlaceholder}
              value={learnSearch}
              onChange={(e) => setLearnSearch(e.target.value)}
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.16)',
                borderRadius: 8,
                padding: '7px 11px',
                fontSize: 12,
                outline: 'none',
              }}
            />

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(['all', 'foundations', 'audio', 'monuments', 'app'] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  className={`option-chip ${learnSection === sec ? 'active' : ''}`}
                  onClick={() => setLearnSection(sec)}
                  style={{ fontSize: 11 }}
                >
                  {LEARN_SECTION_LABELS[lang][sec]}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {LEARN_GUIDES.filter((g) => {
                if (learnSection !== 'all' && g.section !== learnSection) return false;
                if (!learnSearch.trim()) return true;
                const q = learnSearch.toLowerCase();
                const title = lang === 'en' ? g.titleEn : g.titleIt;
                const sum = lang === 'en' ? g.summaryEn : g.summaryIt;
                return title.toLowerCase().includes(q) || sum.toLowerCase().includes(q);
              }).map((g) => {
                const isOpen = expandedLearnId === g.id;
                const title = lang === 'en' ? g.titleEn : g.titleIt;
                const sum = lang === 'en' ? g.summaryEn : g.summaryIt;
                const body = lang === 'en' ? g.bodyEn : g.bodyIt;
                const actLbl = lang === 'en' ? g.actionLabelEn : g.actionLabelIt;

                return (
                  <div
                    key={g.id}
                    style={{
                      background: isOpen ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 9,
                      overflow: 'hidden',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedLearnId(isOpen ? null : g.id)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        background: 'transparent',
                        border: 'none',
                        padding: '10px 12px',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 500, color: '#ffffff' }}>
                          {title}
                        </div>
                        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.58)', marginTop: 2 }}>
                          {sum}
                        </div>
                      </div>
                      <div style={{ color: 'rgba(255,255,255,0.55)', flexShrink: 0 }}>
                        {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                      </div>
                    </button>

                    {isOpen && (
                      <div
                        style={{
                          padding: '0 12px 12px',
                          borderTop: '1px solid rgba(255,255,255,0.08)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                          fontSize: 12,
                          lineHeight: 1.5,
                          color: 'rgba(255,255,255,0.8)',
                        }}
                      >
                        {body.map((line, i) => (
                          <div key={i} style={{ marginTop: i === 0 ? 8 : 0 }}>
                            {line}
                          </div>
                        ))}
                        {g.action && actLbl && (
                          <div style={{ marginTop: 4 }}>
                            <button
                              type="button"
                              className="option-chip active"
                              onClick={() => {
                                const act = g.action!;
                                if (act.mode && act.mode !== 'music') {
                                  onPauseMusic?.();
                                }
                                setState((p) => ({
                                  ...p,
                                  ...(act.mode ? { mode: act.mode } : {}),
                                  ...(act.shape ? { shape: act.shape } : {}),
                                  ...(act.plateMedium ? { plateMedium: act.plateMedium } : {}),
                                  ...(act.freqHz ? { freqHz: act.freqHz } : {}),
                                  ...(act.plateMedium === 'water3d'
                                    ? { angle: 'high', orbit: 'still' }
                                    : act.shape === 'chladni_circle' || act.shape === 'chladni_square'
                                    ? { angle: 'above', orbit: 'still' }
                                    : {}),
                                }));
                                setOpenDrawer('none');
                              }}
                              style={{ fontSize: 11 }}
                            >
                              {actLbl}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {!introVisible &&
        state.mode === 'tools' &&
        state.activeTool === 'sand_table' &&
        openDrawer !== 'mode' &&
        openDrawer !== 'toolsCatalog' &&
        openDrawer !== 'learn' &&
        openDrawer !== 'toolInfo' &&
        openDrawer !== 'update' && (
          <SandTableUI
            lang={lang}
            config={sandTableConfig}
            setConfig={setSandTableConfig}
            isDrawing={sandIsDrawing}
            onToggleDrawing={onToggleSandDrawing}
            onSmoothSand={onSmoothSand}
            onFinishNow={onFinishSand}
            progressPct={sandProgressPct}
            mobilePanelOpen={sandMobilePanelOpen}
            setMobilePanelOpen={setSandMobilePanelOpen}
            musicFeatures={musicFeatures}
            musicSource={musicSource}
            hasActiveMusic={musicSource !== 'none' || musicFeatures.active}
            isTrackPlaying={isTrackPlaying}
            trackProgress={
              trackProgress.duration > 0
                ? Math.min(1, Math.max(0, trackProgress.current / trackProgress.duration))
                : 0
            }
            loadedTrackName={loadedTrackName ?? undefined}
            onUploadAudio={onUploadAudio}
            onToggleDemoTrack={onToggleDemoTrack}
            onToggleMic={onToggleMic}
            onTogglePlayPauseTrack={onTogglePlayPauseTrack}
            onSeekTrack={(frac) => {
              if (trackProgress.duration > 0) onSeekTrack(frac * trackProgress.duration);
            }}
          />
        )}

      {/* TOOL INFO MODAL ("Come funziona / What this tool does", shown in Top-Right for Tools Studio) */}
      {openDrawer === 'toolInfo' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.74)',
            backdropFilter: 'blur(8px)',
            zIndex: 55,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setOpenDrawer('none')}
        >
          <div
            className="glass-panel"
            style={{
              padding: 22,
              width: 'min(640px, 100%)',
              maxHeight: '86vh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="font-serif-display" style={{ fontSize: 20 }}>
                  {t.sandInfoTitle}
                </div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.58)' }}>
                  {t.sandInfoSubtitle}
                </div>
              </div>
              <button className="pill-btn" onClick={() => setOpenDrawer('none')}>
                {t.close}
              </button>
            </div>

            {(lang === 'en'
              ? [
                  {
                    heading: 'Two Ways to Draw in Sand (Chladni vs Kinetic Table)',
                    body: 'On a Chladni metal plate, real acoustic vibration pushes grains onto quiet nodal lines. On a kinetic sand table (Sisyphus style), a magnet guides a steel ball along polar math curves (θ, ρ) and its path carves concentric grooves and ridges in the sand.',
                  },
                  {
                    heading: 'The 3 Pattern Generators',
                    body: '• Two-tone curve: blends two rotating angles at ratio k. Closed ratios (3:2, 5:4) repeat cleanly after a few turns, while irrational ratios (π, φ, e, √2) never close and keep weaving dense symmetry.\n• Sound ripple: spirals from center to rim adding lobes proportional to Hz (440 Hz = 10 lobes per turn — an artistic mapping, not physical vibration).\n• Rose: a polar petal curve where Drift slowly rotates each petal round after round.',
                  },
                  {
                    heading: 'LED Rim Lighting',
                    body: 'Simulates colored perimeter LED strips lighting the sand dish from the rim — plain warm sand, fixed color, follow ball spotlight, opposing two-color gradient, or 12 preset lighting themes.',
                  },
                ]
              : [
                  {
                    heading: 'Due modi di disegnare nella sabbia (Chladni vs Tavolo Cinetico)',
                    body: 'Su una piastra di Chladni la vibrazione acustica reale sposta la sabbia lungo i nodi fermi. Su un tavolo cinetico (stile Sisyphus), una calamita trascina una sfera d’acciaio lungo formule polari matematiche (θ, ρ), scavando solchi nella sabbia.',
                  },
                  {
                    heading: 'I 3 Generatori di Tracciato',
                    body: '• Curva a 2 Toni: combina due rotazioni al rapporto k. I rapporti razionali (3:2, 5:4) si chiudono dopo pochi giri; quelli irrazionali (π, φ, e, √2) non si chiudono mai e continuano a intessere geometrie dense.\n• Onda Sonora: spirale dal centro al bordo modulata da una frequenza (440 Hz = 10 lobi per giro — mappatura artistica visiva, non onda fisica nella sabbia).\n• Rosa: curva a petali in cui il cursore Deriva ruota progressivamente ogni giro.',
                  },
                  {
                    heading: 'Luce LED sul Bordo (Rim Lighting)',
                    body: 'Simula la striscia LED intorno al piatto reale: sabbia naturale, colore fisso, fascio che segue la biglia, sfumatura bicolore o 12 temi luminosi regolabili.',
                  },
                ]
            ).map((sec, idx) => (
              <div
                key={idx}
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 9,
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 600, color: '#e2c799' }}>{sec.heading}</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.82)', lineHeight: 1.5, whiteSpace: 'pre-line' }}>
                  {sec.body}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {state.mode === 'music' && musicSource === 'none' && openDrawer === 'none' && (
        <div
          className="glass-panel"
          style={{
            position: 'fixed',
            bottom: 72,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 25,
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontSize: 12,
          }}
        >
          <Activity size={15} />
          <span>{t.dropBannerText}</span>
          <button className="option-chip active" onClick={() => audioInputRef.current?.click()}>
            {t.chooseSong}
          </button>
          <button className="option-chip" onClick={onToggleDemoTrack}>
            {t.startDemoShort}
          </button>
        </div>
      )}
    </>
  );
};

interface OptionRowProps<T extends string> {
  label: string;
  options: T[];
  value: T;
  columns?: number;
  disabledOptions?: T[];
  disabledTooltip?: string;
  formatOption?: (val: T) => string;
  onChange: (val: T) => void;
}

function OptionRow<T extends string>({
  label,
  options,
  value,
  columns,
  disabledOptions,
  disabledTooltip,
  formatOption,
  onChange,
}: OptionRowProps<T>) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', width: 76, flexShrink: 0 }}>
        {label}
      </span>
      <div
        style={
          columns
            ? {
                display: 'grid',
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                gap: 6,
                flex: 1,
              }
            : { display: 'flex', flexWrap: 'wrap', gap: 6, flex: 1 }
        }
      >
        {options.map((opt) => {
          const isDisabled = Boolean(disabledOptions?.includes(opt));
          return (
            <button
              key={opt}
              type="button"
              disabled={isDisabled}
              title={isDisabled ? disabledTooltip : undefined}
              className={`option-chip ${value === opt ? 'active' : ''}`}
              onClick={() => {
                if (!isDisabled) onChange(opt);
              }}
              style={{
                ...(columns
                  ? { width: '100%', textAlign: 'center', padding: '5px 4px', fontSize: 11 }
                  : {}),
                ...(isDisabled ? { opacity: 0.35, cursor: 'not-allowed' } : {}),
              }}
            >
              {formatOption ? formatOption(opt) : opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MasterVolumeRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 2 }}>
      <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', width: 76, flexShrink: 0 }}>
        {label}
      </span>
      <input
        type="range"
        min={0.05}
        max={1}
        step={0.02}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ flex: 1, accentColor: '#ffffff' }}
      />
      <span style={{ fontSize: 12, width: 42, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
        {Math.round(value * 100)}%
      </span>
    </div>
  );
}
