import React, { useEffect, useRef } from 'react';

export type WaveformVariation =
  | 'rifle-duel'
  | 'western-showdown'
  | 'sniper-overwatch'
  | 'shotgun-breach'
  | 'smg-crossfire'
  | 'stealth-silenced'
  | 'plasma-hangar'
  | 'railgun-pierce'
  | 'rocket-arena'
  | 'flamethrower-pit'
  | 'cyber-bow'
  | 'pixel-retro'
  | 'samurai-pistols'
  | 'shield-breaker';

export interface WaveformPointerState {
  hovering: boolean;
  x: number;
  y: number;
}

interface DotMatrixWaveformProps {
  sampleSpectrum: (out: Float32Array, timeSec: number) => void;
  active: boolean;
  pointerRef?: React.RefObject<WaveformPointerState>;
  variation?: WaveformVariation;
  intensity?: number;
  speed?: number;
  className?: string;
}

type FighterHeadgear = 'helmet' | 'cowboy' | 'hood' | 'visor' | 'pyro' | 'ronin' | 'pixel';
type WeaponStyle =
  | 'rifle'
  | 'revolver'
  | 'sniper'
  | 'shotgun'
  | 'smg'
  | 'plasma'
  | 'railgun'
  | 'rocket'
  | 'flame'
  | 'bow';

interface DuelConfig {
  leftSuit: string;
  leftTrim: string;
  rightSuit: string;
  rightTrim: string;
  headgear: FighterHeadgear;
  weapon: WeaponStyle;
  projColor: string;
  projCore: string;
  glowRgba: string;
  fireInterval: number;
  damage: number;
  projSpeed: number;
  pellets?: number;
  laserSight?: boolean;
  beamWeapon?: boolean;
  explosive?: boolean;
  flameJet?: boolean;
  hasShield?: boolean;
  pixelLook?: boolean;
}

interface FighterState {
  hp: number;
  shield: number;
  alive: boolean;
  collapse: number; // 0 = standing, 1 = flat on ground
  respawnTimer: number;
  recoil: number;
  hitFlash: number;
  muzzleFlash: number;
  aimTilt: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromSide: 'left' | 'right';
  damage: number;
  life: number;
  maxLife: number;
  beam?: boolean;
  rocket?: boolean;
  arrow?: boolean;
}

interface ImpactParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  rgb: [number, number, number];
  ring?: boolean;
}

const DUEL_CONFIGS: Record<WaveformVariation, DuelConfig> = {
  'rifle-duel': {
    leftSuit: '#334155',
    leftTrim: '#38bdf8',
    rightSuit: '#3f3f46',
    rightTrim: '#ef4444',
    headgear: 'helmet',
    weapon: 'rifle',
    projColor: '#fbbf24',
    projCore: '#fef9c3',
    glowRgba: 'rgba(245, 158, 11, ALPHA)',
    fireInterval: 0.28,
    damage: 52,
    projSpeed: 760,
  },
  'western-showdown': {
    leftSuit: '#451a03',
    leftTrim: '#f59e0b',
    rightSuit: '#27272a',
    rightTrim: '#f97316',
    headgear: 'cowboy',
    weapon: 'revolver',
    projColor: '#fde047',
    projCore: '#ffffff',
    glowRgba: 'rgba(245, 158, 11, ALPHA)',
    fireInterval: 0.42,
    damage: 100,
    projSpeed: 820,
  },
  'sniper-overwatch': {
    leftSuit: '#1e293b',
    leftTrim: '#ef4444',
    rightSuit: '#1f2937',
    rightTrim: '#f97316',
    headgear: 'hood',
    weapon: 'sniper',
    projColor: '#f87171',
    projCore: '#ffffff',
    glowRgba: 'rgba(239, 68, 68, ALPHA)',
    fireInterval: 0.48,
    damage: 100,
    projSpeed: 1050,
    laserSight: true,
  },
  'shotgun-breach': {
    leftSuit: '#292524',
    leftTrim: '#fb923c',
    rightSuit: '#1c1917',
    rightTrim: '#dc2626',
    headgear: 'helmet',
    weapon: 'shotgun',
    projColor: '#fdba74',
    projCore: '#fef3c7',
    glowRgba: 'rgba(249, 115, 22, ALPHA)',
    fireInterval: 0.42,
    damage: 36,
    projSpeed: 640,
    pellets: 4,
  },
  'smg-crossfire': {
    leftSuit: '#1e3a8a',
    leftTrim: '#60a5fa',
    rightSuit: '#7f1d1d',
    rightTrim: '#f87171',
    headgear: 'helmet',
    weapon: 'smg',
    projColor: '#fde047',
    projCore: '#fef9c3',
    glowRgba: 'rgba(250, 204, 21, ALPHA)',
    fireInterval: 0.14,
    damage: 34,
    projSpeed: 740,
  },
  'stealth-silenced': {
    leftSuit: '#0f172a',
    leftTrim: '#22d3ee',
    rightSuit: '#18181b',
    rightTrim: '#94a3b8',
    headgear: 'visor',
    weapon: 'rifle',
    projColor: '#67e8f9',
    projCore: '#ecfeff',
    glowRgba: 'rgba(34, 211, 238, ALPHA)',
    fireInterval: 0.3,
    damage: 55,
    projSpeed: 880,
    laserSight: true,
  },
  'plasma-hangar': {
    leftSuit: '#1e293b',
    leftTrim: '#38bdf8',
    rightSuit: '#27272a',
    rightTrim: '#f59e0b',
    headgear: 'visor',
    weapon: 'plasma',
    projColor: '#38bdf8',
    projCore: '#e0f2fe',
    glowRgba: 'rgba(56, 189, 248, ALPHA)',
    fireInterval: 0.28,
    damage: 52,
    projSpeed: 680,
  },
  'railgun-pierce': {
    leftSuit: '#111827',
    leftTrim: '#fbbf24',
    rightSuit: '#1e293b',
    rightTrim: '#38bdf8',
    headgear: 'visor',
    weapon: 'railgun',
    projColor: '#fde047',
    projCore: '#ffffff',
    glowRgba: 'rgba(250, 204, 21, ALPHA)',
    fireInterval: 0.45,
    damage: 100,
    projSpeed: 1200,
    beamWeapon: true,
  },
  'rocket-arena': {
    leftSuit: '#374151',
    leftTrim: '#ef4444',
    rightSuit: '#3f3f46',
    rightTrim: '#f59e0b',
    headgear: 'helmet',
    weapon: 'rocket',
    projColor: '#f97316',
    projCore: '#fef08a',
    glowRgba: 'rgba(239, 68, 68, ALPHA)',
    fireInterval: 0.5,
    damage: 100,
    projSpeed: 490,
    explosive: true,
  },
  'flamethrower-pit': {
    leftSuit: '#450a0a',
    leftTrim: '#f97316',
    rightSuit: '#27272a',
    rightTrim: '#fbbf24',
    headgear: 'pyro',
    weapon: 'flame',
    projColor: '#fb923c',
    projCore: '#fef08a',
    glowRgba: 'rgba(249, 115, 22, ALPHA)',
    fireInterval: 0.16,
    damage: 34,
    projSpeed: 430,
    flameJet: true,
  },
  'cyber-bow': {
    leftSuit: '#14532d',
    leftTrim: '#4ade80',
    rightSuit: '#312e81',
    rightTrim: '#f472b6',
    headgear: 'hood',
    weapon: 'bow',
    projColor: '#4ade80',
    projCore: '#ecfdf5',
    glowRgba: 'rgba(74, 222, 128, ALPHA)',
    fireInterval: 0.36,
    damage: 100,
    projSpeed: 720,
  },
  'pixel-retro': {
    leftSuit: '#2563eb',
    leftTrim: '#93c5fd',
    rightSuit: '#dc2626',
    rightTrim: '#fca5a5',
    headgear: 'pixel',
    weapon: 'rifle',
    projColor: '#facc15',
    projCore: '#ffffff',
    glowRgba: 'rgba(250, 204, 21, ALPHA)',
    fireInterval: 0.24,
    damage: 50,
    projSpeed: 690,
    pixelLook: true,
  },
  'samurai-pistols': {
    leftSuit: '#18181b',
    leftTrim: '#fb7185',
    rightSuit: '#1e293b',
    rightTrim: '#fbbf24',
    headgear: 'ronin',
    weapon: 'revolver',
    projColor: '#fda4af',
    projCore: '#fff1f2',
    glowRgba: 'rgba(251, 113, 133, ALPHA)',
    fireInterval: 0.34,
    damage: 100,
    projSpeed: 840,
  },
  'shield-breaker': {
    leftSuit: '#1e293b',
    leftTrim: '#38bdf8',
    rightSuit: '#292524',
    rightTrim: '#f59e0b',
    headgear: 'helmet',
    weapon: 'plasma',
    projColor: '#60a5fa',
    projCore: '#ffffff',
    glowRgba: 'rgba(56, 189, 248, ALPHA)',
    fireInterval: 0.22,
    damage: 38,
    projSpeed: 760,
    hasShield: true,
  },
};

function drawShooterMan(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  facing: 1 | -1,
  suitColor: string,
  trimColor: string,
  fighter: FighterState,
  cfg: DuelConfig
): { muzzleX: number; muzzleY: number } {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(facing, 1);

  // Subtle floor shadow under boots
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 12, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Collapse rotation backward around rear heel when shot & dying
  const fallAngle = -fighter.collapse * (Math.PI * 0.48);
  const knockBackX = -fighter.collapse * 7;
  const sinkY = fighter.collapse * 3.5;
  ctx.translate(knockBackX, sinkY);
  ctx.rotate(fallAngle);

  const hitTint = fighter.hitFlash > 0.2;
  const bodyColor = hitTint ? '#fecaca' : suitColor;
  const accent = hitTint ? '#ef4444' : trimColor;
  const recoilShift = fighter.recoil * 2.5;

  // Combat stance legs
  ctx.strokeStyle = bodyColor;
  ctx.lineWidth = cfg.pixelLook ? 3.2 : 2.8;
  ctx.lineCap = cfg.pixelLook ? 'butt' : 'round';
  ctx.beginPath();
  ctx.moveTo(-1, -10);
  ctx.lineTo(-5, 0);
  ctx.moveTo(1, -10);
  ctx.lineTo(5, 0);
  ctx.stroke();

  // Torso / Jacket / Armor
  ctx.fillStyle = bodyColor;
  if (cfg.pixelLook) {
    ctx.fillRect(-4.5, -20, 9, 11);
  } else {
    ctx.beginPath();
    ctx.roundRect(-4.5, -20, 9, 11, 2.5);
    ctx.fill();
  }

  // Chest trim / armor plate
  ctx.fillStyle = accent;
  ctx.fillRect(-2.5, -18.5, 5.5, 3);

  // Head & Headgear
  ctx.fillStyle = hitTint ? '#fee2e2' : '#d6d3d1';
  if (cfg.pixelLook) {
    ctx.fillRect(-3.5, -27, 7, 7);
  } else {
    ctx.beginPath();
    ctx.arc(0, -23.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  if (cfg.headgear === 'helmet' || cfg.headgear === 'pyro') {
    ctx.fillStyle = suitColor;
    ctx.beginPath();
    ctx.arc(0, -24.2, 4.1, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(1.2, -24.5, 3.2, 1.8);
  } else if (cfg.headgear === 'cowboy') {
    ctx.fillStyle = '#451a03';
    ctx.fillRect(-6.5, -26.2, 13, 1.8);
    ctx.fillRect(-3.5, -29.2, 7, 3.2);
  } else if (cfg.headgear === 'visor') {
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(0, -24, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(0.8, -24.8, 3.4, 1.8);
  } else if (cfg.headgear === 'hood') {
    ctx.fillStyle = suitColor;
    ctx.beginPath();
    ctx.moveTo(-4.5, -20);
    ctx.lineTo(-4, -27.5);
    ctx.lineTo(2.5, -27);
    ctx.lineTo(4, -23);
    ctx.closePath();
    ctx.fill();
  } else if (cfg.headgear === 'ronin') {
    // Classic conical kasa straw/iron hat
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-8, -25.2);
    ctx.lineTo(0, -29.5);
    ctx.lineTo(8, -25.2);
    ctx.closePath();
    ctx.fill();
  }

  // Aiming arm + Weapon (rotates upward/downward when dying)
  ctx.save();
  ctx.translate(1 - recoilShift, -16.5);
  ctx.rotate(fighter.aimTilt + fighter.collapse * 0.5);

  // Arm
  ctx.strokeStyle = bodyColor;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-1, 0);
  ctx.lineTo(8, 0.5);
  ctx.stroke();

  let barrelLen = 15;
  if (cfg.weapon === 'revolver') {
    barrelLen = 11;
    ctx.fillStyle = '#e4e4e7';
    ctx.fillRect(6, -1.5, 6, 2.2);
  } else if (cfg.weapon === 'sniper' || cfg.weapon === 'railgun') {
    barrelLen = 20;
    ctx.fillStyle = '#090a0d';
    ctx.fillRect(4, -1.8, 16, 2.4);
    ctx.fillStyle = accent;
    ctx.fillRect(8, -3.4, 5, 1.4);
  } else if (cfg.weapon === 'rocket') {
    barrelLen = 17;
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(-3, -3.2, 20, 4.4);
  } else if (cfg.weapon === 'bow') {
    barrelLen = 12;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(7, 0, 7, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(4, -1.8, 12, 2.6);
    ctx.fillStyle = accent;
    ctx.fillRect(9, -1.5, 4, 1.4);
  }

  // Bright muzzle flash when shooting
  if (fighter.muzzleFlash > 0.08 && fighter.alive) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = cfg.projCore;
    ctx.globalAlpha = fighter.muzzleFlash;
    ctx.beginPath();
    ctx.moveTo(barrelLen, 0);
    ctx.lineTo(barrelLen + 9 * fighter.muzzleFlash, -3.5);
    ctx.lineTo(barrelLen + 12 * fighter.muzzleFlash, 0);
    ctx.lineTo(barrelLen + 9 * fighter.muzzleFlash, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // Optional energy shield in front of alive fighter
  if (cfg.hasShield && fighter.alive && fighter.shield > 0) {
    ctx.strokeStyle = `rgba(56, 189, 248, ${(0.35 + 0.45 * (fighter.shield / 100)).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(10, -14, 13, -0.75, 0.75);
    ctx.stroke();
  }

  ctx.restore();

  // Overhead micro-health bar (while alive or recently hit)
  if (fighter.alive || fighter.collapse < 0.85) {
    const barW = 18;
    const barH = 2.5;
    const bx = x - barW / 2;
    const by = groundY - 34 + fighter.collapse * 18;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(bx, by, barW, barH);
    const pct = Math.max(0, fighter.hp / 100);
    ctx.fillStyle = pct > 0.5 ? '#22c55e' : pct > 0.25 ? '#f59e0b' : '#ef4444';
    ctx.fillRect(bx, by, barW * pct, barH);
  }

  return {
    muzzleX: x + facing * 15,
    muzzleY: groundY - 16.5,
  };
}

export const DotMatrixWaveform: React.FC<DotMatrixWaveformProps> = ({
  sampleSpectrum,
  active,
  pointerRef,
  variation = 'rifle-duel',
  intensity = 1,
  speed = 1,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>({ width: 560, height: 150 });
  const spectrumRef = useRef<Float32Array>(new Float32Array(64));
  const smoothPointerRef = useRef<{ x: number; y: number; strength: number; prevX: number }>({
    x: 0.5,
    y: 0.65,
    strength: 0,
    prevX: 0.5,
  });

  const duelRef = useRef<{
    left: FighterState;
    right: FighterState;
    projectiles: Projectile[];
    particles: ImpactParticle[];
    fireCooldown: number;
    autoShooter: 'left' | 'right';
  }>({
    left: { hp: 100, shield: 100, alive: true, collapse: 0, respawnTimer: 0, recoil: 0, hitFlash: 0, muzzleFlash: 0, aimTilt: 0 },
    right: { hp: 100, shield: 100, alive: true, collapse: 0, respawnTimer: 0, recoil: 0, hitFlash: 0, muzzleFlash: 0, aimTilt: 0 },
    projectiles: [],
    particles: [],
    fireCooldown: 0.1,
    autoShooter: 'left',
  });

  const propsRef = useRef({ sampleSpectrum, active, pointerRef, variation, intensity, speed });
  propsRef.current = { sampleSpectrum, active, pointerRef, variation, intensity, speed };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(200, Math.floor(rect.width));
      const height = Math.max(80, Math.floor(rect.height));
      sizeRef.current = { width, height };

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    updateCanvasSize();
    const observer = new ResizeObserver(updateCanvasSize);
    observer.observe(container);

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    const startMs = performance.now();
    let prevMs = startMs;
    let accumTime = 0;

    const spawnShot = (
      side: 'left' | 'right',
      leftX: number,
      rightX: number,
      groundY: number,
      cfg: DuelConfig
    ) => {
      const duel = duelRef.current;
      const shooter = side === 'left' ? duel.left : duel.right;
      if (!shooter.alive) return;

      shooter.recoil = 1;
      shooter.muzzleFlash = 1;

      const facing = side === 'left' ? 1 : -1;
      const startX = (side === 'left' ? leftX : rightX) + facing * 16;
      const startY = groundY - 16.5;
      const pellets = cfg.pellets ?? 1;

      for (let p = 0; p < pellets; p++) {
        const spreadVy = pellets > 1 ? (p - (pellets - 1) / 2) * 26 : (Math.random() - 0.5) * 12;
        duel.projectiles.push({
          x: startX,
          y: startY,
          vx: facing * cfg.projSpeed,
          vy: spreadVy,
          fromSide: side,
          damage: cfg.damage,
          life: 0,
          maxLife: 1.5,
          beam: cfg.beamWeapon,
          rocket: cfg.explosive,
          arrow: cfg.weapon === 'bow',
        });
      }

      // Eject brass shell casing / spark near shooter
      duel.particles.push({
        x: startX - facing * 8,
        y: startY - 2,
        vx: -facing * (25 + Math.random() * 30),
        vy: -(45 + Math.random() * 35),
        life: 0,
        maxLife: 0.45,
        size: 1.6,
        rgb: [250, 204, 21],
      });
    };

    const renderFrame = (nowMs: number) => {
      const {
        sampleSpectrum: sampler,
        active: isActive,
        pointerRef: currentPointerRef,
        variation: mode,
        intensity: gain,
        speed: speedMul,
      } = propsRef.current;
      const { width, height } = sizeRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (!isActive) {
        return;
      }

      const rawDt = Math.min(0.05, Math.max(0.004, (nowMs - prevMs) / 1000));
      prevMs = nowMs;
      const dt = rawDt * speedMul;
      accumTime += dt;
      const timeSec = prefersReducedMotion ? 1.8 : accumTime;
      const bins = spectrumRef.current;
      sampler(bins, timeSec);

      const ptr = currentPointerRef?.current;
      const smoothPtr = smoothPointerRef.current;
      const isHovering = Boolean(ptr?.hovering);
      const targetHover = isHovering ? 1 : 0;
      const targetX = ptr ? Math.max(0.04, Math.min(0.96, ptr.x)) : 0.5;
      const targetY = ptr ? Math.max(0, Math.min(1, ptr.y)) : 0.5;

      smoothPtr.prevX = smoothPtr.x;
      smoothPtr.x += (targetX - smoothPtr.x) * 0.35;
      smoothPtr.y += (targetY - smoothPtr.y) * 0.35;
      smoothPtr.strength += (targetHover - smoothPtr.strength) * 0.18;

      const cursorMoveSpeed = Math.abs(targetX - smoothPtr.prevX) / Math.max(0.008, rawDt);
      const avgBin = bins.reduce((acc, v) => acc + v, 0) / bins.length;
      const overallEnergy = Math.min(1.2, Math.max(avgBin + 0.18, 0.7 * smoothPtr.strength));

      const cfg = DUEL_CONFIGS[mode] ?? DUEL_CONFIGS['rifle-duel'];
      const duel = duelRef.current;

      // Arena floor positioned cleanly between top query text & bottom circular buttons
      const groundY = Math.max(76, height - 56);
      const leftX = Math.max(30, width * 0.075);
      const rightX = Math.min(width - 30, width * 0.925);

      // 1. Tactical Arena Floor & Corner Cover Blocks
      const glowCenter = isHovering ? smoothPtr.x * width : width * 0.5;
      const arenaGlow = ctx.createRadialGradient(glowCenter, groundY, 6, glowCenter, groundY, width * 0.42);
      arenaGlow.addColorStop(0, cfg.glowRgba.replace('ALPHA', (0.28 * overallEnergy).toFixed(3)));
      arenaGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = arenaGlow;
      ctx.fillRect(0, groundY - 46, width, 62);

      // Arena ledge line + subtle audio-reactive EQ ticks along floor
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(16, groundY + 1);
      ctx.lineTo(width - 16, groundY + 1);
      ctx.stroke();

      // Low tactical corner cover barriers
      ctx.fillStyle = '#1e222b';
      ctx.fillRect(leftX + 20, groundY - 9, 10, 9);
      ctx.fillRect(rightX - 30, groundY - 9, 10, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(leftX + 20, groundY - 9, 10, 1.5);
      ctx.fillRect(rightX - 30, groundY - 9, 10, 1.5);

      // 2. Duel State Update ("one shoots, one dies while moving hover")
      if (!prefersReducedMotion) {
        const updateFighter = (f: FighterState) => {
          f.recoil = Math.max(0, f.recoil - dt * 6);
          f.hitFlash = Math.max(0, f.hitFlash - dt * 4.5);
          f.muzzleFlash = Math.max(0, f.muzzleFlash - dt * 8.5);
          if (!f.alive) {
            f.collapse = Math.min(1, f.collapse + dt * 5.2);
            f.respawnTimer += dt;
            if (f.respawnTimer > 0.95) {
              f.alive = true;
              f.hp = 100;
              f.shield = 100;
              f.collapse = 0;
              f.respawnTimer = 0;
            }
          }
        };
        updateFighter(duel.left);
        updateFighter(duel.right);

        // Determine active shooter from hovered side (left half -> left man shoots right man; right half -> right man shoots left man)
        const activeSide: 'left' | 'right' = isHovering
          ? smoothPtr.x < 0.5
            ? 'left'
            : 'right'
          : duel.autoShooter;

        const activeFighter = activeSide === 'left' ? duel.left : duel.right;
        const targetFighter = activeSide === 'left' ? duel.right : duel.left;

        // Slight aim tilt following hover Y
        activeFighter.aimTilt = isHovering ? (smoothPtr.y - 0.5) * 0.28 : 0;

        // Moving hover triggers faster shooting!
        const motionFireMult = isHovering ? 1.15 + Math.min(3.5, cursorMoveSpeed * 1.4) : 0.75 + avgBin * 0.9;
        duel.fireCooldown -= dt * motionFireMult;

        if (duel.fireCooldown <= 0 && activeFighter.alive && targetFighter.alive) {
          spawnShot(activeSide, leftX, rightX, groundY, cfg);
          duel.fireCooldown = cfg.fireInterval / Math.max(0.6, gain * 0.95);
        }

        // If hovering and target just died, keep switching/respawning smoothly; if auto-mode, swap sides when target dies
        if (!isHovering && !targetFighter.alive && targetFighter.respawnTimer > 0.88) {
          duel.autoShooter = duel.autoShooter === 'left' ? 'right' : 'left';
        }

        // Update Projectiles & Hit Detection
        for (let i = duel.projectiles.length - 1; i >= 0; i--) {
          const proj = duel.projectiles[i];
          proj.life += dt;
          proj.x += proj.vx * dt;
          proj.y += proj.vy * dt;

          // Smoke trail on rockets or flames
          if ((proj.rocket || cfg.flameJet) && Math.random() < 0.7) {
            duel.particles.push({
              x: proj.x,
              y: proj.y + (Math.random() - 0.5) * 3,
              vx: -proj.vx * 0.08,
              vy: -(12 + Math.random() * 18),
              life: 0,
              maxLife: 0.28,
              size: cfg.flameJet ? 4.2 : 2.8,
              rgb: cfg.flameJet ? [251, 146, 60] : [161, 161, 170],
            });
          }

          const target = proj.fromSide === 'left' ? duel.right : duel.left;
          const targetX = proj.fromSide === 'left' ? rightX : leftX;
          const hit =
            (proj.fromSide === 'left' && proj.x >= targetX - 8) ||
            (proj.fromSide === 'right' && proj.x <= targetX + 8);

          if (hit) {
            if (target.alive) {
              target.hitFlash = 1;
              if (cfg.hasShield && target.shield > 0) {
                target.shield = Math.max(0, target.shield - proj.damage * 1.4);
              } else {
                target.hp = Math.max(0, target.hp - proj.damage);
              }
              if (target.hp <= 0) {
                target.alive = false;
                target.respawnTimer = 0;
              }
            }

            // Impact burst sparks / explosion
            const burstCount = proj.rocket ? 18 : 8;
            for (let b = 0; b < burstCount; b++) {
              duel.particles.push({
                x: targetX,
                y: groundY - 16 + (Math.random() - 0.5) * 8,
                vx: (Math.random() - 0.5) * (proj.rocket ? 180 : 110),
                vy: -(20 + Math.random() * (proj.rocket ? 110 : 70)),
                life: 0,
                maxLife: proj.rocket ? 0.55 : 0.34,
                size: proj.rocket ? 2.6 : 1.7,
                rgb: proj.rocket || cfg.flameJet ? [251, 146, 60] : [253, 224, 71],
              });
            }
            if (proj.rocket || cfg.weapon === 'plasma' || cfg.beamWeapon) {
              duel.particles.push({
                x: targetX,
                y: groundY - 16,
                vx: 0,
                vy: 0,
                life: 0,
                maxLife: 0.28,
                size: proj.rocket ? 24 : 15,
                rgb: proj.rocket ? [239, 68, 68] : [56, 189, 248],
                ring: true,
              });
            }

            duel.projectiles.splice(i, 1);
            continue;
          }

          if (proj.life >= proj.maxLife || proj.x < 0 || proj.x > width) {
            duel.projectiles.splice(i, 1);
          }
        }

        // Update Particles
        for (let i = duel.particles.length - 1; i >= 0; i--) {
          const pt = duel.particles[i];
          pt.life += dt;
          if (!pt.ring) {
            pt.vy += 190 * dt;
            pt.x += pt.vx * dt;
            pt.y = Math.min(groundY, pt.y + pt.vy * dt);
          }
          if (pt.life >= pt.maxLife) {
            duel.particles.splice(i, 1);
          }
        }
      }

      // 3. Laser Sight Beam (for Sniper / Stealth variations)
      if (cfg.laserSight) {
        const activeSide: 'left' | 'right' = isHovering
          ? smoothPtr.x < 0.5
            ? 'left'
            : 'right'
          : duel.autoShooter;
        const shooter = activeSide === 'left' ? duel.left : duel.right;
        if (shooter.alive) {
          const sx = activeSide === 'left' ? leftX + 18 : rightX - 18;
          const tx = activeSide === 'left' ? rightX : leftX;
          ctx.strokeStyle =
            mode === 'stealth-silenced'
              ? 'rgba(34, 211, 238, 0.32)'
              : 'rgba(239, 68, 68, 0.36)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(sx, groundY - 17);
          ctx.lineTo(tx, groundY - 17 + shooter.aimTilt * 45);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // 4. Draw Left Corner Man & Right Corner Man
      drawShooterMan(
        ctx,
        leftX,
        groundY,
        1,
        cfg.leftSuit,
        cfg.leftTrim,
        duel.left,
        cfg
      );
      drawShooterMan(
        ctx,
        rightX,
        groundY,
        -1,
        cfg.rightSuit,
        cfg.rightTrim,
        duel.right,
        cfg
      );

      // 5. Draw Active Bullets / Plasma Bolts / Railgun Beams / Rockets / Arrows
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const proj of duel.projectiles) {
        const dir = proj.vx >= 0 ? 1 : -1;
        if (proj.beam) {
          ctx.strokeStyle = cfg.projColor;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(proj.x - dir * 56, proj.y);
          ctx.lineTo(proj.x, proj.y);
          ctx.stroke();
          ctx.strokeStyle = cfg.projCore;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(proj.x - dir * 48, proj.y);
          ctx.lineTo(proj.x, proj.y);
          ctx.stroke();
        } else if (proj.rocket) {
          ctx.fillStyle = '#e4e4e7';
          ctx.fillRect(proj.x - 4, proj.y - 2, 8, 4);
          ctx.fillStyle = cfg.projColor;
          ctx.beginPath();
          ctx.arc(proj.x - dir * 5, proj.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (proj.arrow) {
          ctx.strokeStyle = cfg.projColor;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(proj.x - dir * 16, proj.y);
          ctx.lineTo(proj.x, proj.y);
          ctx.stroke();
        } else if (cfg.flameJet) {
          ctx.fillStyle = cfg.projColor;
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, 5.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Crisp bullet tracer streak
          const tailLen = cfg.pixelLook ? 10 : 22;
          ctx.strokeStyle = cfg.projColor;
          ctx.lineWidth = cfg.pixelLook ? 2.6 : 2.0;
          ctx.beginPath();
          ctx.moveTo(proj.x - dir * tailLen, proj.y);
          ctx.lineTo(proj.x, proj.y);
          ctx.stroke();
          ctx.fillStyle = cfg.projCore;
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 6. Impact Sparks & Shockwave Rings
      for (const pt of duel.particles) {
        const progress = pt.life / pt.maxLife;
        const alpha = (1 - progress) * 0.9;
        if (pt.ring) {
          ctx.strokeStyle = `rgba(${pt.rgb[0]}, ${pt.rgb[1]}, ${pt.rgb[2]}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4 + progress * pt.size, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(${pt.rgb[0]}, ${pt.rgb[1]}, ${pt.rgb[2]}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * (1 - progress * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 7. Subtle Hover Crosshair Reticle showing active shooting side
      if (smoothPtr.strength > 0.08) {
        const hx = smoothPtr.x * width;
        const hy = groundY - 17;
        ctx.save();
        ctx.globalAlpha = 0.65 * smoothPtr.strength;
        ctx.strokeStyle = smoothPtr.x < 0.5 ? '#38bdf8' : '#ef4444';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(hx, hy, 7, 0, Math.PI * 2);
        ctx.moveTo(hx - 10, hy);
        ctx.lineTo(hx - 4, hy);
        ctx.moveTo(hx + 4, hy);
        ctx.lineTo(hx + 10, hy);
        ctx.stroke();
        ctx.restore();
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    if (active) {
      prevMs = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    } else {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [active]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden transition-all duration-200 ease-out ${
        active ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
      } ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};
