import React, { useRef } from 'react';
import { FastForward, Mic, Music, Pause, Play, RotateCcw, SlidersHorizontal, Upload, Volume2, X } from 'lucide-react';
import { UI_STRINGS } from '../i18n/translations';
import { Language, MusicFeatures, MusicSourceType } from '../types/cymatics';
import {
  SAND_COLOR_SWATCHES,
  SAND_RATIO_PRESETS,
  SAND_RIM_THEMES,
  SandPatternMode,
  SandTableConfig,
} from '../engine/sandTableMath';

interface SandTableUIProps {
  lang: Language;
  config: SandTableConfig;
  setConfig: React.Dispatch<React.SetStateAction<SandTableConfig>>;
  isDrawing: boolean;
  onToggleDrawing: () => void;
  onSmoothSand: () => void;
  onFinishNow: () => void;
  progressPct: number;
  mobilePanelOpen: boolean;
  setMobilePanelOpen: React.Dispatch<React.SetStateAction<boolean>>;
  musicFeatures?: MusicFeatures;
  musicSource?: MusicSourceType;
  hasActiveMusic?: boolean;
  isTrackPlaying?: boolean;
  trackProgress?: number;
  loadedTrackName?: string;
  onUploadAudio?: (file: File) => void;
  onToggleDemoTrack?: () => void;
  onToggleMic?: () => void;
  onTogglePlayPauseTrack?: () => void;
  onSeekTrack?: (fraction: number) => void;
}

/**
 * Dedicated standalone controls & playback action bar for the Kinetic Sand Table tool.
 * Completely isolated from Orbs 3D controls (no Grains / Mirror / 4-Orbs clutter).
 */
export const SandTableUI: React.FC<SandTableUIProps> = ({
  lang,
  config,
  setConfig,
  isDrawing,
  onToggleDrawing,
  onSmoothSand,
  onFinishNow,
  progressPct,
  mobilePanelOpen,
  setMobilePanelOpen,
  musicFeatures,
  musicSource = 'none',
  hasActiveMusic,
  isTrackPlaying,
  trackProgress = 0,
  loadedTrackName,
  onUploadAudio,
  onToggleDemoTrack,
  onToggleMic,
  onTogglePlayPauseTrack,
  onSeekTrack,
}) => {
  const sandAudioInputRef = useRef<HTMLInputElement | null>(null);
  const t = UI_STRINGS[lang];
  const [isNarrow, setIsNarrow] = React.useState(
    () => typeof window !== 'undefined' && window.innerWidth < 980
  );
  React.useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 980);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const activeRatio =
    SAND_RATIO_PRESETS.find((r) => r.id === config.ratioId) ?? SAND_RATIO_PRESETS[0];
  const speedMult = Math.pow(2, Math.round(config.speedExp));
  const speedLabel = `${Number(speedMult.toFixed(2))}×`;
  const lobesPerRing = (config.toneHz / 44).toFixed(1).replace(/\.0$/, '');

  const showControls = !isNarrow || mobilePanelOpen;

  return (
    <>
      {/* FLOATING KINETIC PLAYBACK BAR (centered under the Sand Table dish) */}
      <div
        className="glass-panel"
        style={{
          position: 'fixed',
          bottom: isNarrow ? 54 : 22,
          left: isNarrow ? '50%' : 'calc((100vw - 263px) * 0.5)',
          transform: 'translateX(-50%)',
          zIndex: 31,
          padding: isNarrow ? '6px 8px' : '7px 10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isNarrow ? 5 : 7,
          flexWrap: 'wrap',
          width: isNarrow ? 'calc(100vw - 24px)' : undefined,
          maxWidth: 'calc(100vw - 24px)',
        }}
      >
        <button
          type="button"
          className={`option-chip ${isDrawing && progressPct < 100 ? 'active' : ''}`}
          onClick={() => {
            if (progressPct >= 100) {
              onSmoothSand();
            } else {
              onToggleDrawing();
            }
          }}
          style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, padding: '5px 10px' }}
        >
          {isDrawing && progressPct < 100 ? <Pause size={12} /> : <Play size={12} />}
          <span>{isDrawing && progressPct < 100 ? t.sandPauseBtn : t.sandDrawBtn}</span>
        </button>

        <button
          type="button"
          className="option-chip"
          onClick={onSmoothSand}
          style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, padding: '5px 10px' }}
        >
          <RotateCcw size={12} />
          <span>{t.sandSmoothBtn}</span>
        </button>

        <button
          type="button"
          className="option-chip"
          onClick={onFinishNow}
          style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, padding: '5px 10px' }}
        >
          <FastForward size={12} />
          <span>{t.sandFinishBtn}</span>
        </button>

        <span
          style={{
            fontSize: 11,
            color: 'rgba(255,255,255,0.65)',
            fontVariantNumeric: 'tabular-nums',
            paddingLeft: 4,
            paddingRight: 4,
          }}
        >
          {progressPct}%
        </span>

        {isNarrow && (
          <button
            type="button"
            className={`option-chip ${mobilePanelOpen ? 'active' : ''}`}
            onClick={() => setMobilePanelOpen((v) => !v)}
            style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, padding: '5px 9px' }}
          >
            <SlidersHorizontal size={12} />
            <span>{t.sandControlsToggleBtn}</span>
          </button>
        )}
      </div>

      {/* RIGHT CONTROL PANEL: Pattern + Rim Lighting */}
      {showControls && (
        <div
          className="glass-panel"
          style={{
            position: 'fixed',
            top: 68,
            right: 24,
            zIndex: 35,
            width: isNarrow ? 'min(340px, calc(100vw - 48px))' : 292,
            maxHeight: isNarrow ? 'calc(100vh - 208px)' : 'calc(100vh - 96px)',
            overflowY: 'auto',
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.48)', letterSpacing: '0.09em' }}>
              {t.sandPatternSection}
            </div>
            {isNarrow && (
              <button
                type="button"
                className="pill-btn"
                onClick={() => setMobilePanelOpen(false)}
                style={{ padding: 2 }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* 3 Pattern Generator Tabs (Symmetric 3-col grid) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 5 }}>
            {(
              [
                { id: 'two_tone' as SandPatternMode, label: t.sandTabTwoTone },
                { id: 'sound_ripple' as SandPatternMode, label: t.sandTabRipple },
                { id: 'rose' as SandPatternMode, label: t.sandTabRose },
              ]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`option-chip ${config.patternMode === tab.id ? 'active' : ''}`}
                onClick={() => setConfig((p) => ({ ...p, patternMode: tab.id }))}
                style={{
                  width: '100%',
                  textAlign: 'center',
                  fontSize: 10.5,
                  padding: '6px 4px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Pattern Mode Specific Sliders */}
          {config.patternMode === 'two_tone' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.72)' }}>{t.sandRatioLabel}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 5 }}>
                {SAND_RATIO_PRESETS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`option-chip ${config.ratioId === r.id ? 'active' : ''}`}
                    onClick={() => setConfig((p) => ({ ...p, ratioId: r.id }))}
                    style={{ width: '100%', textAlign: 'center', fontSize: 11, padding: '5px 2px' }}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', color: 'rgba(255,255,255,0.78)' }}>
                  <span>{t.sandTurnsLabel}</span>
                  <span>{config.turns}</span>
                </span>
                <input
                  type="range"
                  min={2}
                  max={120}
                  step={1}
                  value={config.turns}
                  onChange={(e) => setConfig((p) => ({ ...p, turns: Number(e.target.value) }))}
                  style={{ width: '100%', accentColor: '#e2c799' }}
                />
              </label>
              <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.52)', lineHeight: 1.35 }}>
                {activeRatio.closes ? t.sandClosedRatioNote : t.sandOpenRatioNote}
              </div>
            </div>
          )}

          {config.patternMode === 'sound_ripple' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', color: 'rgba(255,255,255,0.78)' }}>
                  <span>{t.sandToneLabel}</span>
                  <span>{config.toneHz} Hz</span>
                </span>
                <input
                  type="range"
                  min={110}
                  max={1760}
                  step={1}
                  value={config.toneHz}
                  onChange={(e) => setConfig((p) => ({ ...p, toneHz: Number(e.target.value) }))}
                  style={{ width: '100%', accentColor: '#e2c799' }}
                />
              </label>
              <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.52)', lineHeight: 1.35 }}>
                {lang === 'en'
                  ? `${lobesPerRing} lobes per ring (1 per 44 Hz — artistic mapping)`
                  : `${lobesPerRing} lobi per giro (1 ogni 44 Hz — mappatura artistica)`}
              </div>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', color: 'rgba(255,255,255,0.78)' }}>
                  <span>{t.sandRingsLabel}</span>
                  <span>{config.rings}</span>
                </span>
                <input
                  type="range"
                  min={4}
                  max={40}
                  step={1}
                  value={config.rings}
                  onChange={(e) => setConfig((p) => ({ ...p, rings: Number(e.target.value) }))}
                  style={{ width: '100%', accentColor: '#e2c799' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', color: 'rgba(255,255,255,0.78)' }}>
                  <span>{t.sandWaveDepthLabel}</span>
                  <span>{config.waveDepth.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0.05}
                  max={0.8}
                  step={0.01}
                  value={config.waveDepth}
                  onChange={(e) => setConfig((p) => ({ ...p, waveDepth: Number(e.target.value) }))}
                  style={{ width: '100%', accentColor: '#e2c799' }}
                />
              </label>
            </div>
          )}

          {config.patternMode === 'rose' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', color: 'rgba(255,255,255,0.78)' }}>
                  <span>{t.sandPetalsLabel}</span>
                  <span>{config.petals}</span>
                </span>
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={1}
                  value={config.petals}
                  onChange={(e) => setConfig((p) => ({ ...p, petals: Number(e.target.value) }))}
                  style={{ width: '100%', accentColor: '#e2c799' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', color: 'rgba(255,255,255,0.78)' }}>
                  <span>{t.sandDriftLabel}</span>
                  <span>{config.drift.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={0.2}
                  step={0.01}
                  value={config.drift}
                  onChange={(e) => setConfig((p) => ({ ...p, drift: Number(e.target.value) }))}
                  style={{ width: '100%', accentColor: '#e2c799' }}
                />
              </label>
            </div>
          )}

          {/* Ball Speed */}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
            <span style={{ display: 'flex', justifyContent: 'space-between', color: 'rgba(255,255,255,0.78)' }}>
              <span>{t.sandSpeedLabel}</span>
              <span>{speedLabel}</span>
            </span>
            <input
              type="range"
              min={-2}
              max={4}
              step={1}
              value={Math.round(config.speedExp)}
              onChange={(e) => setConfig((p) => ({ ...p, speedExp: Number(e.target.value) }))}
              style={{ width: '100%', accentColor: '#e2c799' }}
            />
          </label>

          {/* Optional Live Audio Sync */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button
              type="button"
              className={`option-chip ${config.audioSync ? 'active' : ''}`}
              onClick={() => setConfig((p) => ({ ...p, audioSync: !p.audioSync }))}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 11,
                padding: '6px 9px',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Volume2 size={12} />
                <span>{t.sandAudioSyncLabel}</span>
              </span>
              <span style={{ opacity: 0.85, fontVariantNumeric: 'tabular-nums' }}>
                {config.audioSync
                  ? musicFeatures?.active
                    ? `${musicFeatures.inputDbfs.toFixed(0)} dBFS`
                    : t.onLabel
                  : t.offLabel}
              </span>
            </button>
            {config.audioSync && (
              <>
                <input
                  ref={sandAudioInputRef}
                  type="file"
                  accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f && onUploadAudio) onUploadAudio(f);
                    e.target.value = '';
                  }}
                />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 5 }}>
                  <button
                    type="button"
                    className={`option-chip ${musicSource === 'file' ? 'active' : ''}`}
                    onClick={() => sandAudioInputRef.current?.click()}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 10, padding: '5px 3px', whiteSpace: 'nowrap' }}
                  >
                    <Upload size={11} /> MP3/WAV
                  </button>
                  <button
                    type="button"
                    className={`option-chip ${musicSource === 'demo' ? 'active' : ''}`}
                    onClick={() => onToggleDemoTrack?.()}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 10, padding: '5px 3px' }}
                  >
                    <Music size={11} /> {musicSource === 'demo' ? t.pauseBtn : 'Demo'}
                  </button>
                  <button
                    type="button"
                    className={`option-chip ${musicSource === 'mic' ? 'active' : ''}`}
                    onClick={() => onToggleMic?.()}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 10, padding: '5px 3px' }}
                  >
                    <Mic size={11} /> {musicSource === 'mic' ? t.offLabel : 'Mic'}
                  </button>
                </div>
                {musicSource === 'file' && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      padding: '6px 8px',
                      borderRadius: 7,
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.09)',
                    }}
                  >
                    {loadedTrackName && (
                      <div
                        style={{
                          fontSize: 10.5,
                          color: 'rgba(255,255,255,0.78)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={loadedTrackName}
                      >
                        {loadedTrackName}
                      </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <button
                        type="button"
                        className={`option-chip ${isTrackPlaying ? 'active' : ''}`}
                        onClick={() => onTogglePlayPauseTrack?.()}
                        style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10.5, padding: '4px 8px', flexShrink: 0 }}
                      >
                        {isTrackPlaying ? <Pause size={11} /> : <Play size={11} />}
                        <span>{isTrackPlaying ? t.pauseBtn : t.playBtn}</span>
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.002}
                        value={trackProgress}
                        onChange={(e) => onSeekTrack?.(Number(e.target.value))}
                        aria-label="Audio Seek"
                        style={{ flex: 1, accentColor: '#e2c799', cursor: 'pointer' }}
                      />
                    </div>
                  </div>
                )}
                {!hasActiveMusic && (
                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.52)', lineHeight: 1.35 }}>
                    {t.sandAudioSyncIdle}
                  </div>
                )}
              </>
            )}
          </div>

          {/* RIM LIGHTING (LED) SECTION */}
          <div
            style={{
              borderTop: '1px solid rgba(255,255,255,0.1)',
              paddingTop: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 9,
            }}
          >
            <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.48)', letterSpacing: '0.09em' }}>
              {t.sandRimSection}
            </div>

            {/* 4 Rim Modes (2x2 symmetric grid) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 5 }}>
              {(
                [
                  { id: 'plain' as const, label: t.sandRimPlain },
                  { id: 'your_color' as const, label: t.sandRimYourColor },
                  { id: 'follow_ball' as const, label: t.sandRimFollow },
                  { id: 'two_colors' as const, label: t.sandRimTwoColors },
                ]
              ).map((rm) => (
                <button
                  key={rm.id}
                  type="button"
                  className={`option-chip ${config.rimMode === rm.id ? 'active' : ''}`}
                  onClick={() => setConfig((p) => ({ ...p, rimMode: rm.id }))}
                  style={{ width: '100%', textAlign: 'center', fontSize: 10.5, padding: '5px 4px' }}
                >
                  {rm.label}
                </button>
              ))}
            </div>

            {/* Color picker & swatches for custom rim light modes */}
            {(config.rimMode === 'your_color' ||
              config.rimMode === 'follow_ball' ||
              config.rimMode === 'two_colors') && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.7)' }}>
                    {config.rimMode === 'two_colors' ? t.sandLightColor1Label : t.sandLightColorLabel}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    {SAND_COLOR_SWATCHES.map((hex) => (
                      <button
                        key={`c1-${hex}`}
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, rimColor: hex }))}
                        aria-label={hex}
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          background: hex,
                          border:
                            config.rimColor.toLowerCase() === hex.toLowerCase()
                              ? '2px solid #ffffff'
                              : '1px solid rgba(255,255,255,0.28)',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      />
                    ))}
                    <input
                      type="color"
                      value={config.rimColor}
                      onChange={(e) => setConfig((p) => ({ ...p, rimColor: e.target.value }))}
                      aria-label={config.rimMode === 'two_colors' ? t.sandLightColor1Label : t.sandLightColorLabel}
                      style={{
                        width: 20,
                        height: 20,
                        padding: 0,
                        border: '1px solid rgba(255,255,255,0.3)',
                        borderRadius: 4,
                        background: 'transparent',
                        cursor: 'pointer',
                      }}
                    />
                  </div>
                </div>
                {config.rimMode === 'two_colors' && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <span style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.7)' }}>
                      {t.sandLightColor2Label}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      {SAND_COLOR_SWATCHES.map((hex) => (
                        <button
                          key={`c2-${hex}`}
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, rimColor2: hex }))}
                          aria-label={hex}
                          style={{
                            width: 16,
                            height: 16,
                            borderRadius: '50%',
                            background: hex,
                            border:
                              config.rimColor2.toLowerCase() === hex.toLowerCase()
                                ? '2px solid #ffffff'
                                : '1px solid rgba(255,255,255,0.28)',
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        />
                      ))}
                      <input
                        type="color"
                        value={config.rimColor2}
                        onChange={(e) => setConfig((p) => ({ ...p, rimColor2: e.target.value }))}
                        aria-label={t.sandLightColor2Label}
                        style={{
                          width: 20,
                          height: 20,
                          padding: 0,
                          border: '1px solid rgba(255,255,255,0.3)',
                          borderRadius: 4,
                          background: 'transparent',
                          cursor: 'pointer',
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 12 LED Color Themes (4x3 symmetric grid) */}
            <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.65)' }}>{t.sandThemesTitle}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 5 }}>
              {SAND_RIM_THEMES.map((th) => {
                const active = config.rimMode === 'theme' && config.rimTheme === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    className={`option-chip ${active ? 'active' : ''}`}
                    onClick={() => setConfig((p) => ({ ...p, rimMode: 'theme', rimTheme: th.id }))}
                    style={{
                      width: '100%',
                      fontSize: 10,
                      padding: '4px 5px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 6,
                        borderRadius: 3,
                        background: th.preview,
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {lang === 'it' ? th.labelIt : th.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {config.rimMode !== 'plain' && (
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', color: 'rgba(255,255,255,0.78)' }}>
                  <span>{t.sandBrightnessLabel}</span>
                  <span>{Math.round(config.rimBrightness * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={config.rimBrightness}
                  onChange={(e) => setConfig((p) => ({ ...p, rimBrightness: Number(e.target.value) }))}
                  style={{ width: '100%', accentColor: '#e2c799' }}
                />
              </label>
            )}
          </div>
        </div>
      )}
    </>
  );
};
