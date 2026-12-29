import React, { useEffect, useRef, useState } from 'react';

interface IntroParticlesProps {
  onDismiss: () => void;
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

/**
 * Borderless magnetic Canvas 2D particle title ("CYMATIHZ ORBS") floating transparently
 * over the already-live 3D playground so all controls & presets respond on frame 0.
 */
export const IntroParticles: React.FC<IntroParticlesProps> = ({ onDismiss }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    let timer = 0;
    let dismissed = false;
    const triggerDismiss = () => {
      if (dismissed) return;
      dismissed = true;
      setFadingOut(true);
      timer = window.setTimeout(() => onDismissRef.current(), 360);
    };

    const onPointerDown = () => triggerDismiss();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        triggerDismiss();
      }
    };

    window.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
    window.addEventListener('keydown', onKeyDown, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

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

      const starCount = Math.min(95, Math.max(45, Math.floor((width * height) / 16000)));
      spaceParticles = Array.from({ length: starCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.2,
        vy: (Math.random() - 0.5) * 0.2,
        radius: 0.7 + Math.random() * 1.1,
        alpha: 0.08 + Math.random() * 0.18,
      }));

      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const octx = off.getContext('2d');
      if (!octx) return;

      const mainSize = Math.max(42, Math.min(126, Math.floor(width * 0.095)));
      const subSize = Math.max(17, Math.floor(mainSize * 0.25));
      const cx = width * 0.5;
      const cy = height * 0.44;

      octx.clearRect(0, 0, width, height);
      octx.fillStyle = '#ffffff';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.font = `700 ${mainSize}px "Cormorant Garamond", Georgia, serif`;
      octx.fillText('CYMATIHZ', cx, cy - subSize * 0.62);

      octx.font = `700 ${subSize}px "Inter", system-ui, sans-serif`;
      octx.fillText('O  R  B  S', cx, cy + mainSize * 0.58);

      const img = octx.getImageData(0, 0, width, height).data;
      const step = width >= 1100 ? 4 : 3;
      const next: TextParticle[] = [];

      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          const idx = (y * width + x) * 4 + 3;
          const a = img[idx];
          if (a > 55) {
            const ox = x + (Math.random() - 0.5) * 1.1;
            const oy = y + (Math.random() - 0.5) * 1.1;
            next.push({
              x: ox + (Math.random() - 0.5) * 80,
              y: oy + (Math.random() - 0.5) * 80,
              ox,
              oy,
              vx: 0,
              vy: 0,
              size: step >= 4 ? 1.85 : 1.55,
              baseAlpha: Math.min(1, (a / 255) * (0.9 + Math.random() * 0.1)),
            });
          }
        }
      }
      textParticles = next;
    };

    const onMove = (e: PointerEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
    };
    const onLeave = () => {
      pointerRef.current.active = false;
    };

    buildParticles();
    window.addEventListener('resize', buildParticles);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave, { passive: true });

    let rafId = 0;
    const render = () => {
      rafId = requestAnimationFrame(render);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Subtle soft halo behind the title so background sphere stays softly visible without clashing with O R B S
      const rad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.45,
        10,
        width * 0.5,
        height * 0.45,
        Math.max(180, Math.min(width, height) * 0.36)
      );
      rad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
      rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, width, height);

      const ptr = pointerRef.current;
      const repelRadius = 105;
      const repelR2 = repelRadius * repelRadius;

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
            const push = ((repelRadius - d) / repelRadius) * 0.85;
            s.x += (dx / d) * push;
            s.y += (dy / d) * push;
          }
        }

        ctx.fillStyle = `rgba(218, 232, 255, ${s.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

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
            p.vx += nx * force - ny * force * 0.28;
            p.vy += ny * force + nx * force * 0.28;
          }
        }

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
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 24,
        background: 'transparent',
        pointerEvents: 'none',
        opacity: fadingOut ? 0 : 1,
        transition: 'opacity 360ms ease',
        userSelect: 'none',
      }}
    >
      <canvas ref={canvasRef} style={{ display: 'block' }} />
    </div>
  );
};
