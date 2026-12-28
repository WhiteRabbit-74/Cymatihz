import React, { useEffect, useRef } from 'react';
import { ChakraPreset } from '../audio/chakras';

interface ChakraOverlayProps {
  visible: boolean;
  chakra: ChakraPreset;
  showLotusBg: boolean;
  showBreathGuide: boolean;
  breathActive: boolean;
  lang: 'it' | 'en';
  breathInLabel: string;
  breathOutLabel: string;
}

/**
 * Renders the Chakra meditation layer behind UI panels:
 * - Soft chakra-tinted radial atmospheric glow (toggleable)
 * - Concentric glowing lotus yantra canvas matching chakra petal count (4..24)
 * - Animated 4s inhale / 6s exhale breathing guide ring
 */
export const ChakraOverlay: React.FC<ChakraOverlayProps> = ({
  visible,
  chakra,
  showLotusBg,
  showBreathGuide,
  breathActive,
  breathInLabel,
  breathOutLabel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!visible) return;

    let rafId = 0;
    const startMs = performance.now();

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const elapsedSec = (performance.now() - startMs) * 0.001;
      const cycle = elapsedSec % 10; // 4s inhale, 6s exhale
      const isInhale = cycle < 4;
      const phase = isInhale
        ? 0.5 - 0.5 * Math.cos((cycle / 4) * Math.PI)
        : 0.5 + 0.5 * Math.cos(((cycle - 4) / 6) * Math.PI);

      if (showBreathGuide && ringRef.current) {
        const scale = breathActive ? 0.68 + phase * 0.36 : 0.82 + Math.sin(elapsedSec * 0.9) * 0.04;
        ringRef.current.style.transform = `scale(${scale.toFixed(3)})`;
      }
      if (showBreathGuide && textRef.current && breathActive) {
        textRef.current.textContent = isInhale ? breathInLabel : breathOutLabel;
      }

      const canvas = canvasRef.current;
      if (!canvas || !showLotusBg) return;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.46;
      const baseR = Math.min(w, h) * 0.31 * (0.94 + phase * 0.06);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(elapsedSec * 0.045);

      // Subtle concentric sacred rings
      ctx.strokeStyle = `${chakra.color}28`;
      ctx.lineWidth = 1.2;
      for (const frac of [0.34, 0.58, 0.86, 1.04]) {
        ctx.beginPath();
        ctx.arc(0, 0, baseR * frac, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Outer + inner lotus petals matched to active Chakra (4, 6, 10, 12, 16, 2, 24)
      const petals = Math.max(2, chakra.petals);
      for (let layer = 0; layer < 2; layer++) {
        const count = layer === 0 ? petals : Math.max(4, Math.min(24, petals * 2));
        const len = baseR * (layer === 0 ? 0.96 : 0.62);
        const widthRatio = petals <= 4 ? 0.42 : petals <= 8 ? 0.30 : petals <= 14 ? 0.22 : 0.14;
        ctx.strokeStyle = layer === 0 ? `${chakra.color}42` : `${chakra.color}2c`;
        ctx.fillStyle = layer === 0 ? `${chakra.color}0e` : `${chakra.color}09`;
        ctx.lineWidth = layer === 0 ? 1.35 : 1.0;

        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + (layer === 1 ? Math.PI / count : 0);
          ctx.save();
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(len * widthRatio, -len * 0.55, 0, -len);
          ctx.quadraticCurveTo(-len * widthRatio, -len * 0.55, 0, 0);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Luminous core bindu dot
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, baseR * 0.22);
      grad.addColorStop(0, `${chakra.color}55`);
      grad.addColorStop(1, `${chakra.color}00`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.22, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [visible, chakra.color, chakra.petals, showLotusBg, showBreathGuide, breathActive, breathInLabel, breathOutLabel]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 5,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      {/* Faint Chakra atmospheric aura blended smoothly into #000000 */}
      {showLotusBg && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(circle at 50% 46%, ${chakra.color}24 0%, ${chakra.color}0d 34%, rgba(0,0,0,0) 68%)`,
            transition: 'background 500ms ease',
          }}
        />
      )}

      {showLotusBg && <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0 }} />}

      {/* Animated Breathing Guide Ring */}
      {showBreathGuide && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            paddingBottom: '6vh',
          }}
        >
          <div
            ref={ringRef}
            style={{
              width: 'min(48vw, 44vh)',
              height: 'min(48vw, 44vh)',
              borderRadius: '50%',
              border: `1.5px solid ${chakra.color}66`,
              boxShadow: `0 0 32px ${chakra.color}1e, inset 0 0 28px ${chakra.color}12`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'border-color 300ms ease',
            }}
          >
            {breathActive && (
              <span
                ref={textRef}
                style={{
                  fontSize: 12,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'rgba(255,255,255,0.72)',
                  textShadow: '0 1px 10px rgba(0,0,0,0.9)',
                }}
              >
                {breathInLabel}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
