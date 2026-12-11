export interface RealisticFireParticle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  stretch: number;
  kind: 'tongue' | 'ember' | 'smoke';
  seed: number;
  swayFreq: number;
  /** Optional initial tilt in radians (0 = vertical upward; +-PI/2 = horizontal jet). Blends upward via buoyancy. */
  jetAngle?: number;
}

/**
 * Updates physics for realistic rising flame tongues, horizontal jet flames,
 * drifting embers, and gunsmoke/heat wisps.
 */
export function updateFireParticles(
  particles: RealisticFireParticle[],
  dt: number,
  timeSec: number,
  floorY?: number
): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life += dt;
    if (pt.life >= pt.maxLife) {
      particles.splice(i, 1);
      continue;
    }

    pt.prevX = pt.x;
    pt.prevY = pt.y;
    const t = pt.life / pt.maxLife;

    if (pt.kind === 'tongue') {
      const curl =
        Math.sin(timeSec * pt.swayFreq + pt.seed + t * 5.2) * 26 +
        Math.cos(timeSec * (pt.swayFreq * 0.6) + pt.seed * 1.7) * 12;
      pt.vx = pt.vx * Math.pow(0.22, dt) + curl * dt * 2.1;
      pt.vy -= (105 + t * 60) * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.jetAngle !== undefined) {
        // Buoyancy gradually lifts horizontal flame jets upward
        pt.jetAngle *= Math.pow(0.08, dt);
      }
      if (floorY !== undefined && pt.y > floorY) {
        pt.y = floorY;
      }
    } else if (pt.kind === 'ember') {
      const flutter = Math.sin(timeSec * (pt.swayFreq * 1.5) + pt.seed) * 44;
      pt.vx = pt.vx * Math.pow(0.42, dt) + flutter * dt;
      pt.vy -= 26 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    } else {
      const drift = Math.sin(timeSec * 3.5 + pt.seed) * 14;
      pt.vx *= Math.pow(0.45, dt);
      pt.x += (pt.vx + drift) * dt;
      pt.y += pt.vy * dt;
    }
  }
}

function traceFlameSilhouette(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lean: number,
  tipWave: number
): void {
  ctx.beginPath();
  ctx.moveTo(0, h * 0.28);
  ctx.bezierCurveTo(
    -w * 1.05,
    h * 0.22,
    -w * 0.85 + lean * 0.25,
    -h * 0.35,
    lean + tipWave,
    -h
  );
  ctx.bezierCurveTo(
    w * 0.85 + lean * 0.25,
    -h * 0.35,
    w * 1.05,
    h * 0.22,
    0,
    h * 0.28
  );
  ctx.closePath();
}

/**
 * Renders smoke wisps, layered blackbody fire tongues, and streaking glowing embers.
 */
export function renderFireParticles(
  ctx: CanvasRenderingContext2D,
  particles: RealisticFireParticle[],
  timeSec: number,
  intensity = 1
): void {
  if (particles.length === 0) return;

  // Pass 1: Gunsmoke & warm charcoal wisps
  ctx.save();
  for (const pt of particles) {
    if (pt.kind !== 'smoke') continue;
    const t = pt.life / pt.maxLife;
    const fade = Math.sin(t * Math.PI) * 0.16 * intensity;
    const r = pt.size * (0.7 + t * 1.5);
    const grad = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, r);
    grad.addColorStop(0, `rgba(74, 62, 56, ${fade.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(38, 32, 30, ${(fade * 0.55).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Pass 2: Additive luminous flame tongues + streaking embers
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (const pt of particles) {
    if (pt.kind === 'smoke') continue;
    const t = pt.life / pt.maxLife;

    if (pt.kind === 'tongue') {
      const lifeEnvelope = t < 0.16 ? t / 0.16 : Math.pow(1 - (t - 0.16) / 0.84, 1.35);
      const alpha = Math.max(0, Math.min(1, lifeEnvelope * intensity));
      if (alpha <= 0.01) continue;

      const flicker = 0.88 + 0.14 * Math.sin(timeSec * 24 + pt.seed);
      const w = pt.size * (1 - t * 0.52) * flicker;
      const h = pt.size * pt.stretch * (1.05 - t * 0.25) * flicker;
      const lean = pt.jetAngle !== undefined ? 0 : Math.max(-w * 1.2, Math.min(w * 1.2, pt.vx * 0.055));
      const tipWave = Math.sin(timeSec * pt.swayFreq * 1.6 + pt.seed + t * 8) * (w * 0.48);

      const haloR = Math.max(w, h * 0.6) * 1.35;
      const haloGrad = ctx.createRadialGradient(pt.x, pt.y - h * 0.12, 0.5, pt.x, pt.y - h * 0.12, haloR);
      haloGrad.addColorStop(0, `rgba(249, 115, 22, ${(0.22 * alpha).toFixed(3)})`);
      haloGrad.addColorStop(0.5, `rgba(220, 38, 38, ${(0.09 * alpha).toFixed(3)})`);
      haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y - h * 0.12, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(pt.x, pt.y);
      if (pt.jetAngle !== undefined) {
        ctx.rotate(pt.jetAngle);
      }

      const outerGrad = ctx.createLinearGradient(0, h * 0.25, lean + tipWave, -h);
      outerGrad.addColorStop(0, `rgba(251, 146, 60, ${(0.58 * alpha).toFixed(3)})`);
      outerGrad.addColorStop(0.45, `rgba(234, 88, 12, ${(0.45 * alpha).toFixed(3)})`);
      outerGrad.addColorStop(0.82, `rgba(185, 28, 28, ${(0.24 * alpha).toFixed(3)})`);
      outerGrad.addColorStop(1, 'rgba(127, 29, 29, 0)');
      ctx.fillStyle = outerGrad;
      traceFlameSilhouette(ctx, w, h, lean, tipWave);
      ctx.fill();

      const midGrad = ctx.createLinearGradient(0, h * 0.18, lean * 0.65, -h * 0.68);
      midGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.64 * alpha).toFixed(3)})`);
      midGrad.addColorStop(0.55, `rgba(245, 158, 11, ${(0.44 * alpha).toFixed(3)})`);
      midGrad.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = midGrad;
      traceFlameSilhouette(ctx, w * 0.56, h * 0.68, lean * 0.6, tipWave * 0.5);
      ctx.fill();

      if (t < 0.65) {
        const coreAlpha = alpha * (1 - t / 0.65) * 0.76;
        const coreGrad = ctx.createLinearGradient(0, h * 0.14, lean * 0.25, -h * 0.34);
        coreGrad.addColorStop(0, `rgba(255, 252, 238, ${coreAlpha.toFixed(3)})`);
        coreGrad.addColorStop(0.5, `rgba(254, 240, 138, ${(coreAlpha * 0.62).toFixed(3)})`);
        coreGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = coreGrad;
        traceFlameSilhouette(ctx, w * 0.28, h * 0.34, lean * 0.25, tipWave * 0.2);
        ctx.fill();
      }

      ctx.restore();
    } else {
      const fade = Math.pow(1 - t, 1.2);
      const shimmer = 0.55 + 0.45 * Math.sin(timeSec * 36 + pt.seed);
      const alpha = Math.max(0, Math.min(1, fade * shimmer * intensity));
      if (alpha <= 0.02) continue;

      const tailX = pt.x - (pt.x - pt.prevX) * 2.5;
      const tailY = pt.y - (pt.y - pt.prevY) * 2.5;

      ctx.strokeStyle =
        t < 0.35
          ? `rgba(254, 240, 138, ${(alpha * 0.94).toFixed(3)})`
          : `rgba(249, 115, 22, ${(alpha * 0.86).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.9, pt.size * (1 - t * 0.45));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 251, 235, ${(alpha * 0.95).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(0.6, pt.size * 0.48 * (1 - t * 0.4)), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
