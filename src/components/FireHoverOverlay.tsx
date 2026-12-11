import React, { useEffect, useRef } from 'react';
import {
  RealisticFireParticle,
  renderFireParticles,
  updateFireParticles,
} from '../utils/fireRenderer';

/**
 * Renders realistic multi-layered fire tongues, warm smoke wisps, and streaking
 * ember sparks whenever the pointer moves across any `[data-fire-area]` region.
 * Interpolates rapid cursor sweeps for continuous ribbon flames and sleeps when idle.
 */
export const FireHoverOverlay: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const particles: RealisticFireParticle[] = [];
    let rafId = 0;
    let isRunning = false;
    let lastMs = performance.now();
    let accumSec = 0;
    let prevPointer: { x: number; y: number; time: number } | null = null;
    let activeAreaEl: HTMLElement | null = null;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };

    resize();
    window.addEventListener('resize', resize);

    const pushParticle = (pt: RealisticFireParticle) => {
      if (particles.length >= 210) particles.shift();
      particles.push(pt);
    };

    const spawnFireSweep = (
      fromX: number,
      fromY: number,
      toX: number,
      toY: number,
      speed: number,
      dx: number,
      dy: number
    ) => {
      const dist = Math.hypot(toX - fromX, toY - fromY);
      const steps = Math.min(5, Math.max(1, Math.floor(dist / 14)));
      const intensity = Math.min(1.9, 0.7 + speed * 0.02);

      for (let s = 0; s < steps; s++) {
        const u = steps === 1 ? 1 : (s + 1) / steps;
        const px = fromX + (toX - fromX) * u;
        const py = fromY + (toY - fromY) * u;

        // Primary sinuous fire tongue
        const tongueCount = s === steps - 1 && speed > 14 ? 2 : 1;
        for (let t = 0; t < tongueCount; t++) {
          const sx = px + (Math.random() - 0.5) * 10;
          const sy = py + (Math.random() - 0.5) * 6;
          pushParticle({
            x: sx,
            y: sy,
            prevX: sx,
            prevY: sy,
            vx: dx * 0.16 + (Math.random() - 0.5) * 24,
            vy: -(24 + Math.random() * 34 + intensity * 12) + dy * 0.06,
            life: 0,
            maxLife: 0.34 + Math.random() * 0.24,
            size: 6.5 + Math.random() * 5.5 + intensity * 1.8,
            stretch: 1.9 + Math.random() * 0.9,
            kind: 'tongue',
            seed: Math.random() * Math.PI * 2,
            swayFreq: 10 + Math.random() * 8,
          });
        }

        // Faint warm smoke wisp above faster/larger flames
        if (Math.random() < 0.35) {
          const wx = px + (Math.random() - 0.5) * 12;
          const wy = py - 8;
          pushParticle({
            x: wx,
            y: wy,
            prevX: wx,
            prevY: wy,
            vx: dx * 0.08 + (Math.random() - 0.5) * 18,
            vy: -(28 + Math.random() * 24),
            life: 0,
            maxLife: 0.55 + Math.random() * 0.35,
            size: 10 + Math.random() * 8,
            stretch: 1,
            kind: 'smoke',
            seed: Math.random() * Math.PI * 2,
            swayFreq: 4,
          });
        }

        // Fast glowing ember sparks
        const emberCount = Math.random() < 0.75 ? 2 : 1;
        for (let e = 0; e < emberCount; e++) {
          const ex = px + (Math.random() - 0.5) * 14;
          const ey = py + (Math.random() - 0.5) * 8;
          pushParticle({
            x: ex,
            y: ey,
            prevX: ex,
            prevY: ey,
            vx: dx * 0.28 + (Math.random() - 0.5) * 75,
            vy: -(48 + Math.random() * 82),
            life: 0,
            maxLife: 0.42 + Math.random() * 0.45,
            size: 1.4 + Math.random() * 1.5,
            stretch: 1,
            kind: 'ember',
            seed: Math.random() * Math.PI * 2,
            swayFreq: 12 + Math.random() * 10,
          });
        }
      }
    };

    const tick = (nowMs: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        isRunning = false;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.004, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      accumSec += dt;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      updateFireParticles(particles, dt, accumSec);
      renderFireParticles(ctx, particles, accumSec, 0.95);

      if (particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        isRunning = false;
      }
    };

    const ensureRunning = () => {
      if (!isRunning && !prefersReducedMotion) {
        isRunning = true;
        lastMs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const areaEl = target?.closest('[data-fire-area]') as HTMLElement | null;

      if (activeAreaEl && activeAreaEl !== areaEl) {
        activeAreaEl.style.setProperty('--fire-opacity', '0');
      }
      activeAreaEl = areaEl;

      if (!areaEl) {
        prevPointer = null;
        return;
      }

      const rect = areaEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const localX = ((e.clientX - rect.left) / rect.width) * 100;
        const localY = ((e.clientY - rect.top) / rect.height) * 100;
        areaEl.style.setProperty('--fire-x', `${localX.toFixed(2)}%`);
        areaEl.style.setProperty('--fire-y', `${localY.toFixed(2)}%`);
        areaEl.style.setProperty('--fire-opacity', '1');
      }

      if (prefersReducedMotion) return;

      const now = performance.now();
      const fromX = prevPointer ? prevPointer.x : e.clientX;
      const fromY = prevPointer ? prevPointer.y : e.clientY;
      const dx = e.clientX - fromX;
      const dy = e.clientY - fromY;
      const dtMs = prevPointer ? Math.max(8, now - prevPointer.time) : 16;
      const dist = Math.hypot(dx, dy);
      const speed = (dist / dtMs) * 16;

      if (dist >= 2 || !prevPointer) {
        spawnFireSweep(fromX, fromY, e.clientX, e.clientY, speed, dx, dy);
        prevPointer = { x: e.clientX, y: e.clientY, time: now };
        ensureRunning();
      }
    };

    const handlePointerLeaveWindow = () => {
      if (activeAreaEl) {
        activeAreaEl.style.setProperty('--fire-opacity', '0');
        activeAreaEl = null;
      }
      prevPointer = null;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeaveWindow);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeaveWindow);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[25]"
    />
  );
};
