import React, { useEffect, useRef, useState } from 'react';
import { UI_STRINGS } from '../i18n/translations';
import { Language } from '../types/cymatics';

interface IntroParticlesProps {
  lang: Language;
  onEnter: () => void;
}

interface TextParticle {
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  size: number;
  baseAlpha: number;
}

interface SpaceParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
}

export const IntroParticles: React.FC<IntroParticlesProps> = ({ lang, onEnter }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });
  const [fadingOut, setFadingOut] = useState(false);
  const t = UI_STRINGS[lang];

  const triggerEnter = () => {
    if (fadingOut) return;
    setFadingOut(true);
    window.setTimeout(() => onEnter(), 280);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerEnter();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let textParticles: TextParticle[] = [];
    let spaceParticles: SpaceParticle[] = [];

    const buildParticles = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      // Subtle slow space dust in background (low opacity so particle text reads effortlessly)
      const starCount = Math.min(130, Math.max(55, Math.floor((width * height) / 14000)));
      spaceParticles = Array.from({ length: starCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        radius: 0.7 + Math.random() * 1.15,
        alpha: 0.1 + Math.random() * 0.22,
      }));

      // Offscreen rasterization of borderless particle wordmark ("CYMATIHZ" + "O R B S")
      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const octx = off.getContext('2d');
      if (!octx) return;

      const mainSize = Math.max(44, Math.min(136, Math.floor(width * 0.105)));
      const subSize = Math.max(14, Math.floor(mainSize * 0.22));
      const cx = width * 0.5;
      const cy = height * 0.45;

      octx.clearRect(0, 0, width, height);
      octx.fillStyle = '#ffffff';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.font = `600 ${mainSize}px "Cormorant Garamond", Georgia, serif`;
      octx.fillText('CYMATIHZ', cx, cy - subSize * 0.65);

      octx.font = `500 ${subSize}px "Inter", system-ui, sans-serif`;
      octx.fillText('O  R  B  S', cx, cy + mainSize * 0.58);

      const img = octx.getImageData(0, 0, width, height).data;
      const step = width >= 1100 ? 4 : 3;
      const next: TextParticle[] = [];

      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          const idx = (y * width + x) * 4 + 3;
          const a = img[idx];
          if (a > 90) {
            // Slight random sub-pixel jitter + initial inward scatter for soft magnetic settle
            const ox = x + (Math.random() - 0.5) * 1.4;
            const oy = y + (Math.random() - 0.5) * 1.4;
            next.push({
              x: ox + (Math.random() - 0.5) * 90,
              y: oy + (Math.random() - 0.5) * 90,
              ox,
              oy,
              vx: 0,
              vy: 0,
              size: step >= 4 ? 1.45 : 1.25,
              baseAlpha: (a / 255) * (0.72 + Math.random() * 0.28),
            });
          }
        }
      }
      textParticles = next;
    };

    buildParticles();
    window.addEventListener('resize', buildParticles);

    let rafId = 0;
    const render = () => {
      rafId = requestAnimationFrame(render);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      const ptr = pointerRef.current;
      const repelRadius = 105;
      const repelR2 = repelRadius * repelRadius;

      // Space backdrop particles
      for (let i = 0; i < spaceParticles.length; i++) {
        const s = spaceParticles[i];
        s.x += s.vx;
        s.y += s.vy;
        if (s.x < 0) s.x += width;
        else if (s.x > width) s.x -= width;
        if (s.y < 0) s.y += height;
        else if (s.y > height) s.y -= height;

        if (ptr.active) {
          const dx = s.x - ptr.x;
          const dy = s.y - ptr.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < repelR2 && d2 > 0.5) {
            const d = Math.sqrt(d2);
            const push = ((repelRadius - d) / repelRadius) * 0.9;
            s.x += (dx / d) * push;
            s.y += (dy / d) * push;
          }
        }

        ctx.fillStyle = `rgba(218, 232, 255, ${s.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Magnetic particle wordmark ("CYMATIHZ ORBS")
      for (let i = 0; i < textParticles.length; i++) {
        const p = textParticles[i];

        if (ptr.active) {
          const dx = p.x - ptr.x;
          const dy = p.y - ptr.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < repelR2 && d2 > 0.25) {
            const d = Math.sqrt(d2);
            const force = ((repelRadius - d) / repelRadius) * 7.2;
            const nx = dx / d;
            const ny = dy / d;
            // Radial push + subtle magnetic curl interference
            p.vx += nx * force - ny * force * 0.28;
            p.vy += ny * force + nx * force * 0.28;
          }
        }

        // Magnetic return spring to resting letter anchor
        p.vx += (p.ox - p.x) * 0.068;
        p.vy += (p.oy - p.y) * 0.068;
        p.vx *= 0.81;
        p.vy *= 0.81;
        p.x += p.vx;
        p.y += p.vy;

        const speed = Math.abs(p.vx) + Math.abs(p.vy);
        const lum = Math.min(1, p.baseAlpha + speed * 0.045);
        ctx.fillStyle = `rgba(255, 255, 255, ${lum.toFixed(3)})`;
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', buildParticles);
    };
  }, []);

  return (
    <div
      onPointerMove={(e) => {
        pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: '#000000',
        opacity: fadingOut ? 0 : 1,
        transition: 'opacity 280ms ease',
        userSelect: 'none',
      }}
    >
      <canvas ref={canvasRef} onClick={triggerEnter} style={{ display: 'block', cursor: 'pointer' }} />

      <div
        style={{
          position: 'fixed',
          bottom: 44,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          pointerEvents: 'auto',
        }}
      >
        <button
          type="button"
          onClick={triggerEnter}
          className="pill-btn"
          style={{
            padding: '8px 20px',
            borderRadius: 999,
            border: '1px solid rgba(255,255,255,0.22)',
            background: 'rgba(255,255,255,0.06)',
            color: '#ffffff',
            fontSize: 13,
            letterSpacing: '0.06em',
          }}
        >
          {t.introEnterBtn}
        </button>
        <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.42)', textAlign: 'center' }}>
          {t.introHint}
        </span>
      </div>
    </div>
  );
};
