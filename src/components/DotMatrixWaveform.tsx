import React, { useEffect, useRef } from 'react';
import {
  RealisticFireParticle,
  renderFireParticles,
  updateFireParticles,
} from '../utils/fireRenderer';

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
  fighterScale?: number;
  groundOffset?: number;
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
  leftSuitHighlight: string;
  leftTrim: string;
  rightSuit: string;
  rightSuitHighlight: string;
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
  collapse: number; // 0 = standing, 1 = crumpled on 3D floor
  respawnTimer: number;
  recoil: number;
  hitFlash: number;
  muzzleFlash: number;
  aimTilt: number;
}

interface Projectile {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  fromSide: 'left' | 'right';
  damage: number;
  life: number;
  maxLife: number;
  beam?: boolean;
  rocket?: boolean;
  arrow?: boolean;
  plasma?: boolean;
  pellet?: boolean;
}

interface ImpactParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  life: number;
  maxLife: number;
  size: number;
  rgb: [number, number, number];
  ring?: boolean;
  casing?: boolean;
}

const DUEL_CONFIGS: Record<WaveformVariation, DuelConfig> = {
  'rifle-duel': {
    leftSuit: '#2b3648',
    leftSuitHighlight: '#4b5e7a',
    leftTrim: '#38bdf8',
    rightSuit: '#32323a',
    rightSuitHighlight: '#555562',
    rightTrim: '#ef4444',
    headgear: 'helmet',
    weapon: 'rifle',
    projColor: '#fbbf24',
    projCore: '#fffbeb',
    glowRgba: 'rgba(245, 158, 11, ALPHA)',
    fireInterval: 0.28,
    damage: 52,
    projSpeed: 840,
  },
  'western-showdown': {
    leftSuit: '#4d2612',
    leftSuitHighlight: '#7c4122',
    leftTrim: '#f59e0b',
    rightSuit: '#242428',
    rightSuitHighlight: '#45454d',
    rightTrim: '#f97316',
    headgear: 'cowboy',
    weapon: 'revolver',
    projColor: '#fde047',
    projCore: '#ffffff',
    glowRgba: 'rgba(245, 158, 11, ALPHA)',
    fireInterval: 0.42,
    damage: 100,
    projSpeed: 900,
  },
  'sniper-overwatch': {
    leftSuit: '#1b2432',
    leftSuitHighlight: '#35465e',
    leftTrim: '#ef4444',
    rightSuit: '#1d242d',
    rightSuitHighlight: '#394554',
    rightTrim: '#f97316',
    headgear: 'hood',
    weapon: 'sniper',
    projColor: '#f87171',
    projCore: '#ffffff',
    glowRgba: 'rgba(239, 68, 68, ALPHA)',
    fireInterval: 0.48,
    damage: 100,
    projSpeed: 1140,
    laserSight: true,
  },
  'shotgun-breach': {
    leftSuit: '#292524',
    leftSuitHighlight: '#4b4442',
    leftTrim: '#fb923c',
    rightSuit: '#1c1917',
    rightSuitHighlight: '#3d3733',
    rightTrim: '#dc2626',
    headgear: 'helmet',
    weapon: 'shotgun',
    projColor: '#fdba74',
    projCore: '#fef3c7',
    glowRgba: 'rgba(249, 115, 22, ALPHA)',
    fireInterval: 0.42,
    damage: 36,
    projSpeed: 690,
    pellets: 5,
  },
  'smg-crossfire': {
    leftSuit: '#1c336e',
    leftSuitHighlight: '#3359b8',
    leftTrim: '#60a5fa',
    rightSuit: '#6b1b1b',
    rightSuitHighlight: '#a32c2c',
    rightTrim: '#f87171',
    headgear: 'helmet',
    weapon: 'smg',
    projColor: '#fde047',
    projCore: '#fef9c3',
    glowRgba: 'rgba(250, 204, 21, ALPHA)',
    fireInterval: 0.14,
    damage: 34,
    projSpeed: 800,
  },
  'stealth-silenced': {
    leftSuit: '#0f172a',
    leftSuitHighlight: '#23355c',
    leftTrim: '#22d3ee',
    rightSuit: '#18181b',
    rightSuitHighlight: '#36363d',
    rightTrim: '#94a3b8',
    headgear: 'visor',
    weapon: 'rifle',
    projColor: '#67e8f9',
    projCore: '#ecfeff',
    glowRgba: 'rgba(34, 211, 238, ALPHA)',
    fireInterval: 0.3,
    damage: 55,
    projSpeed: 960,
    laserSight: true,
  },
  'plasma-hangar': {
    leftSuit: '#1e293b',
    leftSuitHighlight: '#3b4e6e',
    leftTrim: '#38bdf8',
    rightSuit: '#27272a',
    rightSuitHighlight: '#4a4a52',
    rightTrim: '#f59e0b',
    headgear: 'visor',
    weapon: 'plasma',
    projColor: '#38bdf8',
    projCore: '#e0f2fe',
    glowRgba: 'rgba(56, 189, 248, ALPHA)',
    fireInterval: 0.28,
    damage: 52,
    projSpeed: 720,
  },
  'railgun-pierce': {
    leftSuit: '#111827',
    leftSuitHighlight: '#293754',
    leftTrim: '#fbbf24',
    rightSuit: '#1e293b',
    rightSuitHighlight: '#3a4e6b',
    rightTrim: '#38bdf8',
    headgear: 'visor',
    weapon: 'railgun',
    projColor: '#fde047',
    projCore: '#ffffff',
    glowRgba: 'rgba(250, 204, 21, ALPHA)',
    fireInterval: 0.45,
    damage: 100,
    projSpeed: 1280,
    beamWeapon: true,
  },
  'rocket-arena': {
    leftSuit: '#374151',
    leftSuitHighlight: '#58667d',
    leftTrim: '#ef4444',
    rightSuit: '#3f3f46',
    rightSuitHighlight: '#63636e',
    rightTrim: '#f59e0b',
    headgear: 'helmet',
    weapon: 'rocket',
    projColor: '#f97316',
    projCore: '#fef08a',
    glowRgba: 'rgba(239, 68, 68, ALPHA)',
    fireInterval: 0.5,
    damage: 100,
    projSpeed: 520,
    explosive: true,
  },
  'flamethrower-pit': {
    leftSuit: '#450a0a',
    leftSuitHighlight: '#7c1a1a',
    leftTrim: '#f97316',
    rightSuit: '#27272a',
    rightSuitHighlight: '#4a4a52',
    rightTrim: '#fbbf24',
    headgear: 'pyro',
    weapon: 'flame',
    projColor: '#fb923c',
    projCore: '#fef08a',
    glowRgba: 'rgba(249, 115, 22, ALPHA)',
    fireInterval: 0.14,
    damage: 34,
    projSpeed: 470,
    flameJet: true,
  },
  'cyber-bow': {
    leftSuit: '#14532d',
    leftSuitHighlight: '#238248',
    leftTrim: '#4ade80',
    rightSuit: '#312e81',
    rightSuitHighlight: '#514cb8',
    rightTrim: '#f472b6',
    headgear: 'hood',
    weapon: 'bow',
    projColor: '#4ade80',
    projCore: '#ecfdf5',
    glowRgba: 'rgba(74, 222, 128, ALPHA)',
    fireInterval: 0.36,
    damage: 100,
    projSpeed: 770,
  },
  'pixel-retro': {
    leftSuit: '#2563eb',
    leftSuitHighlight: '#60a5fa',
    leftTrim: '#93c5fd',
    rightSuit: '#dc2626',
    rightSuitHighlight: '#f87171',
    rightTrim: '#fca5a5',
    headgear: 'pixel',
    weapon: 'rifle',
    projColor: '#facc15',
    projCore: '#ffffff',
    glowRgba: 'rgba(250, 204, 21, ALPHA)',
    fireInterval: 0.24,
    damage: 50,
    projSpeed: 740,
    pixelLook: true,
  },
  'samurai-pistols': {
    leftSuit: '#18181b',
    leftSuitHighlight: '#3c3c45',
    leftTrim: '#fb7185',
    rightSuit: '#1e293b',
    rightSuitHighlight: '#3d516e',
    rightTrim: '#fbbf24',
    headgear: 'ronin',
    weapon: 'revolver',
    projColor: '#fda4af',
    projCore: '#fff1f2',
    glowRgba: 'rgba(251, 113, 133, ALPHA)',
    fireInterval: 0.34,
    damage: 100,
    projSpeed: 900,
  },
  'shield-breaker': {
    leftSuit: '#1e293b',
    leftSuitHighlight: '#3b4e6e',
    leftTrim: '#38bdf8',
    rightSuit: '#292524',
    rightSuitHighlight: '#4f4846',
    rightTrim: '#f59e0b',
    headgear: 'helmet',
    weapon: 'plasma',
    projColor: '#60a5fa',
    projCore: '#ffffff',
    glowRgba: 'rgba(56, 189, 248, ALPHA)',
    fireInterval: 0.22,
    damage: 38,
    projSpeed: 800,
    hasShield: true,
  },
};

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Draws a 3D perspective arena floor inside the bar with depth grid,
 * rim bevel, and warm firelight / muzzle reflection.
 */
function draw3DArenaFloor(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  height: number,
  lightX: number,
  lightStrength: number
): void {
  const floorBottom = height;
  const horizonY = Math.max(24, groundY - 24);

  // Perspective floor base gradient
  const floorGrad = ctx.createLinearGradient(0, horizonY, 0, floorBottom);
  floorGrad.addColorStop(0, 'rgba(10, 12, 18, 0.0)');
  floorGrad.addColorStop(0.45, 'rgba(16, 20, 28, 0.55)');
  floorGrad.addColorStop(1, 'rgba(8, 10, 14, 0.85)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, horizonY, width, floorBottom - horizonY);

  // Subtle 3D perspective grid lines converging toward center horizon
  const vpX = width * 0.5;
  const vpY = horizonY - 28;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.lineWidth = 1;
  const cols = 10;
  for (let i = 0; i <= cols; i++) {
    const bx = (i / cols) * width;
    const tx = vpX + (bx - vpX) * 0.62;
    ctx.beginPath();
    ctx.moveTo(tx, groundY - 12);
    ctx.lineTo(bx, floorBottom);
    ctx.stroke();
  }

  // Horizontal perspective depth lines
  for (const frac of [0, 0.35, 0.72]) {
    const ly = groundY + frac * (floorBottom - groundY);
    ctx.strokeStyle =
      frac === 0 ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.04)';
    ctx.beginPath();
    ctx.moveTo(8, ly);
    ctx.lineTo(width - 8, ly);
    ctx.stroke();
  }

  // Warm 3D specular reflection on the floor from active gunfire / hover fire
  const refl = ctx.createRadialGradient(
    lightX,
    groundY + 4,
    4,
    lightX,
    groundY + 6,
    width * 0.38
  );
  refl.addColorStop(0, `rgba(251, 146, 60, ${(0.28 * lightStrength).toFixed(3)})`);
  refl.addColorStop(0.45, `rgba(239, 68, 68, ${(0.12 * lightStrength).toFixed(3)})`);
  refl.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = refl;
  ctx.fillRect(0, groundY - 18, width, floorBottom - groundY + 18);
}

/**
 * Draws a 3D-shaded, anatomically proportioned human combatant with volumetric
 * lighting, rim-lit metallic weapons, articulated limbs, and 3-stage death drop.
 */
function drawShooterMan3D(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  facing: 1 | -1,
  cfg: DuelConfig,
  side: 'left' | 'right',
  fighter: FighterState,
  scale: number,
  timeSec: number,
  phaseSeed: number,
  fireGlowOnFace: number
): void {
  const suitBase = side === 'left' ? cfg.leftSuit : cfg.rightSuit;
  const suitHi = side === 'left' ? cfg.leftSuitHighlight : cfg.rightSuitHighlight;
  const trim = side === 'left' ? cfg.leftTrim : cfg.rightTrim;

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(facing * scale, scale);

  const c = fighter.collapse;
  // 3-stage human collapse: stagger -> drop to knee -> slump flat on 3D floor
  const stagger = easeOutCubic(clamp01(c / 0.3));
  const kneel = easeOutCubic(clamp01((c - 0.2) / 0.35));
  const slump = easeOutCubic(clamp01((c - 0.48) / 0.52));

  const breath = fighter.alive ? Math.sin(timeSec * 3.1 + phaseSeed) * 0.55 : 0;
  const hitTint = fighter.hitFlash > 0.22;
  const darkGear = '#101319';
  const skinBase = hitTint ? '#fecaca' : '#c69b80';
  const skinHi = hitTint ? '#fee2e2' : '#e4bfa6';
  const accent = hitTint ? '#ef4444' : trim;
  const recoilShift = fighter.recoil * 2.5;

  // Dynamic 3D ground cast shadow (stretches and shifts as fighter collapses)
  const shadowGrad = ctx.createRadialGradient(
    -2 - slump * 11,
    1.5,
    1,
    -2 - slump * 11,
    1.5,
    14 + slump * 10
  );
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  shadowGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.38)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(-2 - slump * 11, 2, 13 + slump * 10, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const hipX = -stagger * 2.2 - kneel * 1.6 - slump * 8.5;
  const hipY = -15.5 + kneel * 6.2 + slump * 7.6 + breath * 0.4;
  const torsoTilt = -fighter.recoil * 0.14 - stagger * 0.28 - kneel * 0.24 - slump * 0.98;

  // Helper for 3D cylindrical shaded limbs
  const drawLimb3D = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number,
    thickness: number,
    isRear: boolean
  ) => {
    const legGrad = ctx.createLinearGradient(x1 - 3, y1, x1 + 4, y2);
    if (isRear) {
      legGrad.addColorStop(0, '#141821');
      legGrad.addColorStop(1, '#232a38');
    } else {
      legGrad.addColorStop(0, hitTint ? '#f87171' : suitBase);
      legGrad.addColorStop(0.6, hitTint ? '#fca5a5' : suitHi);
      legGrad.addColorStop(1, suitBase);
    }

    ctx.strokeStyle = legGrad;
    ctx.lineWidth = thickness;
    ctx.lineCap = cfg.pixelLook ? 'butt' : 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.stroke();

    // 3D Knee pad cap
    if (!cfg.pixelLook) {
      const kGrad = ctx.createRadialGradient(x2 + 0.6, y2 - 0.5, 0.2, x2, y2, 2.3);
      kGrad.addColorStop(0, isRear ? '#3a4254' : '#4b5568');
      kGrad.addColorStop(1, '#0d1016');
      ctx.fillStyle = kGrad;
      ctx.beginPath();
      ctx.arc(x2, y2, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3D Tactical boot with sole highlight
    ctx.fillStyle = darkGear;
    ctx.beginPath();
    ctx.ellipse(x3 + 1.5, y3 - 0.5, 3.3, 1.6, slump * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x3 - 0.6, y3 - 1.3, 2.6, 0.6);
  };

  // Articulated rear & front legs
  const rearKneeX = -3.8 - stagger * 2.2 - kneel * 2.2 - slump * 3.0;
  const rearKneeY = -7.6 + kneel * 5.2 + slump * 2.0;
  const rearFootX = -6.0 - slump * 1.4;
  const rearFootY = 0.2;

  const frontKneeX = 4.6 - kneel * 1.6 - slump * 6.8;
  const frontKneeY = -7.8 + kneel * 4.4 + slump * 2.6;
  const frontFootX = 5.8 - slump * 3.4;
  const frontFootY = 0.3;

  drawLimb3D(hipX, hipY, rearKneeX, rearKneeY, rearFootX, rearFootY, 3.6, true);
  drawLimb3D(hipX, hipY, frontKneeX, frontKneeY, frontFootX, frontFootY, 3.8, false);

  // --- 3D Sculpted Upper Body ---
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(torsoTilt);

  if (cfg.weapon === 'flame') {
    const tankGrad = ctx.createLinearGradient(-8, -14, -3, -14);
    tankGrad.addColorStop(0, '#431407');
    tankGrad.addColorStop(0.5, '#9a3412');
    tankGrad.addColorStop(1, '#431407');
    ctx.fillStyle = tankGrad;
    ctx.beginPath();
    ctx.roundRect(-7.8, -14, 4.6, 11.5, 1.8);
    ctx.fill();
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(-6.8, -12, 2.8, 1.8);
  }

  // Torso volumetric gradient (lit front, shaded back)
  const torsoGrad = ctx.createLinearGradient(-5, -8, 5, -8);
  torsoGrad.addColorStop(0, hitTint ? '#dc2626' : '#11151d');
  torsoGrad.addColorStop(0.45, hitTint ? '#f87171' : suitBase);
  torsoGrad.addColorStop(0.85, hitTint ? '#fecaca' : suitHi);
  torsoGrad.addColorStop(1, hitTint ? '#fca5a5' : suitBase);

  ctx.fillStyle = torsoGrad;
  if (cfg.pixelLook) {
    ctx.fillRect(-4.6, -15.5, 9.2, 16);
  } else {
    ctx.beginPath();
    ctx.moveTo(-3.9, 0.5);
    ctx.lineTo(-5.0, -14.2);
    ctx.quadraticCurveTo(0, -16.4, 5.0, -14.2);
    ctx.lineTo(3.8, 0.5);
    ctx.closePath();
    ctx.fill();
  }

  // 3D Plate Carrier Vest + Specular Bevel
  const vestGrad = ctx.createLinearGradient(-4, -12, 4, -5);
  vestGrad.addColorStop(0, '#0b0e14');
  vestGrad.addColorStop(0.65, '#1e2430');
  vestGrad.addColorStop(1, '#11161f');
  ctx.fillStyle = vestGrad;
  ctx.beginPath();
  ctx.roundRect(-3.8, -13.0, 7.6, 8.8, 1.4);
  ctx.fill();
  // Vest bevel highlight + belt
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(-3.2, -12.6, 6.2, 0.8);
  ctx.fillStyle = '#090b10';
  ctx.fillRect(-4.1, -2.2, 8.2, 2.3);
  ctx.fillStyle = accent;
  ctx.fillRect(-1.4, -11.2, 4.4, 2.0);

  // Warm orange 3D rim light on front chest facing muzzle/firelight
  if (fireGlowOnFace > 0.05) {
    ctx.strokeStyle = `rgba(251, 146, 60, ${(0.55 * fireGlowOnFace).toFixed(3)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(4.6, -13.5);
    ctx.lineTo(3.8, -1.0);
    ctx.stroke();
  }

  // --- 3D Neck & Sculpted Head ---
  ctx.save();
  ctx.translate(0.5, -15.8);
  ctx.rotate(-fighter.hitFlash * 0.25 - stagger * 0.3);

  ctx.fillStyle = skinBase;
  ctx.fillRect(-1.5, -2.6, 3.0, 3.2);

  // Spherical 3D face shading
  const headGrad = ctx.createRadialGradient(1.4, -6.8, 0.5, 0, -5.8, 4.2);
  headGrad.addColorStop(0, skinHi);
  headGrad.addColorStop(0.7, skinBase);
  headGrad.addColorStop(1, '#6b4f3d');
  ctx.fillStyle = headGrad;
  if (cfg.pixelLook) {
    ctx.fillRect(-3.5, -9.5, 7, 7);
  } else {
    ctx.beginPath();
    ctx.arc(0, -5.9, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(0.6, -5.0, 2.9, 2.6);
  }

  // 3D Shaded Headgear
  if (cfg.headgear === 'helmet' || cfg.headgear === 'pyro') {
    const helmGrad = ctx.createRadialGradient(1.5, -8.2, 0.5, -0.2, -6.4, 4.8);
    helmGrad.addColorStop(0, suitHi);
    helmGrad.addColorStop(0.6, suitBase);
    helmGrad.addColorStop(1, '#0c0f15');
    ctx.fillStyle = helmGrad;
    ctx.beginPath();
    ctx.arc(-0.2, -6.5, 4.4, Math.PI * 0.88, Math.PI * 2.12);
    ctx.fill();
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-4.3, -6.6, 8.4, 1.4);
    ctx.fillStyle = accent;
    ctx.fillRect(1.6, -6.9, 3.0, 1.5);
    if (cfg.headgear === 'pyro') {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(0.9, -4.8, 3.4, 2.7);
    }
  } else if (cfg.headgear === 'cowboy') {
    const hatGrad = ctx.createLinearGradient(-5, -12, 5, -9);
    hatGrad.addColorStop(0, '#2c1004');
    hatGrad.addColorStop(0.65, '#6b2c0f');
    hatGrad.addColorStop(1, '#3b1506');
    ctx.fillStyle = hatGrad;
    ctx.beginPath();
    ctx.ellipse(0, -8.6, 7.8, 1.3, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-3.5, -12.1, 7.0, 3.6);
    ctx.fillStyle = accent;
    ctx.fillRect(-3.5, -9.5, 7.0, 0.9);
  } else if (cfg.headgear === 'visor') {
    const visorGrad = ctx.createRadialGradient(1.4, -7.2, 0.4, 0, -6, 4.4);
    visorGrad.addColorStop(0, '#334155');
    visorGrad.addColorStop(0.6, '#09090b');
    visorGrad.addColorStop(1, '#020617');
    ctx.fillStyle = visorGrad;
    ctx.beginPath();
    ctx.arc(0, -6.0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(1.2, -6.8, 3.4, 1.7);
  } else if (cfg.headgear === 'hood') {
    ctx.fillStyle = suitBase;
    ctx.beginPath();
    ctx.moveTo(-4.8, -2.0);
    ctx.lineTo(-4.2, -10.3);
    ctx.lineTo(3.1, -9.7);
    ctx.lineTo(4.3, -6.0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(1.7, -6.5, 2.1, 1.2);
  } else if (cfg.headgear === 'ronin') {
    const kasaGrad = ctx.createLinearGradient(-8, -12, 8, -8);
    kasaGrad.addColorStop(0, '#7f1d1d');
    kasaGrad.addColorStop(0.55, accent);
    kasaGrad.addColorStop(1, '#78350f');
    ctx.fillStyle = kasaGrad;
    ctx.beginPath();
    ctx.moveTo(-8.6, -7.8);
    ctx.lineTo(0, -13.0);
    ctx.lineTo(8.6, -7.8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // --- 3D Articulated Arms + Metallic Specular Weapon ---
  ctx.save();
  ctx.translate(0.5 - recoilShift, -12.3);
  const armDrop = stagger * 0.42 + kneel * 0.35 + slump * 0.48;
  ctx.rotate(fighter.aimTilt + armDrop);

  // Rear support arm (shaded deeper for 3D depth)
  ctx.strokeStyle = '#151a24';
  ctx.lineWidth = 2.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(1.2, 0.6);
  ctx.lineTo(6.6, 2.9);
  ctx.lineTo(11.0, 0.7);
  ctx.stroke();

  // Front shooting arm with highlight
  const armGrad = ctx.createLinearGradient(-1, -1, 6, 3);
  armGrad.addColorStop(0, suitHi);
  armGrad.addColorStop(1, suitBase);
  ctx.strokeStyle = armGrad;
  ctx.lineWidth = 2.7;
  ctx.beginPath();
  ctx.moveTo(-1.2, -0.5);
  ctx.lineTo(2.4, 2.5);
  ctx.lineTo(6.3, 0.6);
  ctx.stroke();

  // 3D Gunmetal Metallic Gradient
  const gunMetal = ctx.createLinearGradient(0, -2.5, 0, 2.5);
  gunMetal.addColorStop(0, '#64748b');
  gunMetal.addColorStop(0.35, '#27272a');
  gunMetal.addColorStop(1, '#09090b');

  let barrelLen = 18;
  if (cfg.weapon === 'revolver') {
    barrelLen = 13.5;
    ctx.fillStyle = '#6b2f16';
    ctx.fillRect(5.2, 0.2, 2.6, 3.2);
    const chrome = ctx.createLinearGradient(0, -2, 0, 1);
    chrome.addColorStop(0, '#f4f4f5');
    chrome.addColorStop(0.5, '#a1a1aa');
    chrome.addColorStop(1, '#52525b');
    ctx.fillStyle = chrome;
    ctx.fillRect(6.2, -1.7, 7.3, 2.1);
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(7.4, -1.3, 2.4, 1.9);
  } else if (cfg.weapon === 'sniper' || cfg.weapon === 'railgun') {
    barrelLen = 23.5;
    ctx.fillStyle = gunMetal;
    ctx.fillRect(2.5, -1.3, 12.8, 2.8);
    ctx.fillStyle = '#475569';
    ctx.fillRect(14.8, -1.6, 8.7, 1.4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(7.4, -3.7, 6.5, 1.6);
    ctx.fillStyle = accent;
    ctx.fillRect(12.8, -3.5, 1.1, 1.2);
    if (cfg.weapon === 'railgun') {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(15.5, -0.7, 6.2, 0.9);
    }
  } else if (cfg.weapon === 'rocket') {
    barrelLen = 19.5;
    const tubeGrad = ctx.createLinearGradient(0, -4, 0, 2);
    tubeGrad.addColorStop(0, '#6b7280');
    tubeGrad.addColorStop(0.5, '#374151');
    tubeGrad.addColorStop(1, '#111827');
    ctx.fillStyle = tubeGrad;
    ctx.fillRect(-4.5, -3.5, 24.0, 4.8);
    ctx.fillStyle = accent;
    ctx.fillRect(16.8, -3.8, 2.6, 5.4);
  } else if (cfg.weapon === 'bow') {
    barrelLen = 13;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(8.5, 0, 7.8, -Math.PI * 0.44, Math.PI * 0.44);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(10, -7.2);
    ctx.lineTo(6.2, 0);
    ctx.lineTo(10, 7.2);
    ctx.stroke();
  } else if (cfg.weapon === 'shotgun') {
    barrelLen = 18.5;
    ctx.fillStyle = '#5c2d16';
    ctx.fillRect(2.0, -0.8, 5.6, 2.4);
    ctx.fillStyle = gunMetal;
    ctx.fillRect(6.5, -1.7, 12.0, 2.4);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(10.5, 0.2, 4.6, 1.7);
  } else {
    barrelLen = cfg.weapon === 'smg' ? 15 : 18;
    ctx.fillStyle = gunMetal;
    ctx.fillRect(2.2, -1.3, 9.8, 2.8);
    ctx.fillRect(11.6, -1.6, barrelLen - 11.6, 1.5);
    ctx.fillStyle = '#27272a';
    ctx.fillRect(8.4, 1.2, 2.2, 3.7);
    ctx.fillStyle = accent;
    ctx.fillRect(6.8, -2.7, 3.5, 1.1);
  }

  // Realistic 3D Volumetric Muzzle Blast
  if (fighter.muzzleFlash > 0.08 && fighter.alive && cfg.weapon !== 'bow') {
    const f = fighter.muzzleFlash;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flareR = 12 * f;
    const flare = ctx.createRadialGradient(barrelLen + 3, -0.5, 0.5, barrelLen + 3, -0.5, flareR);
    flare.addColorStop(0, `rgba(255, 252, 238, ${(0.9 * f).toFixed(3)})`);
    flare.addColorStop(0.35, `rgba(251, 146, 60, ${(0.7 * f).toFixed(3)})`);
    flare.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = flare;
    ctx.beginPath();
    ctx.arc(barrelLen + 3, -0.5, flareR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = cfg.projCore;
    ctx.globalAlpha = f * 0.95;
    ctx.beginPath();
    ctx.moveTo(barrelLen, -0.6);
    ctx.lineTo(barrelLen + 5.5 * f, -4.8 * f);
    ctx.lineTo(barrelLen + 4 * f, -1.6);
    ctx.lineTo(barrelLen + 15 * f, -0.6);
    ctx.lineTo(barrelLen + 4 * f, 0.6);
    ctx.lineTo(barrelLen + 5.5 * f, 4.0 * f);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore(); // end arm/weapon
  ctx.restore(); // end torso

  // Energy shield arc (strictly for shield-breaker variation)
  if (cfg.hasShield && fighter.alive && fighter.shield > 0) {
    ctx.strokeStyle = `rgba(56, 189, 248, ${(0.35 + 0.45 * (fighter.shield / 100)).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(11, -15, 14, -0.78, 0.78);
    ctx.stroke();
  }

  ctx.restore();
}

export const DotMatrixWaveform: React.FC<DotMatrixWaveformProps> = ({
  sampleSpectrum,
  active,
  pointerRef,
  variation = 'rifle-duel',
  intensity = 1,
  speed = 1,
  fighterScale = 1.05,
  groundOffset = 22,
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
    flames: RealisticFireParticle[];
    fireCooldown: number;
    autoShooter: 'left' | 'right';
  }>({
    left: {
      hp: 100,
      shield: 100,
      alive: true,
      collapse: 0,
      respawnTimer: 0,
      recoil: 0,
      hitFlash: 0,
      muzzleFlash: 0,
      aimTilt: 0,
    },
    right: {
      hp: 100,
      shield: 100,
      alive: true,
      collapse: 0,
      respawnTimer: 0,
      recoil: 0,
      hitFlash: 0,
      muzzleFlash: 0,
      aimTilt: 0,
    },
    projectiles: [],
    particles: [],
    flames: [],
    fireCooldown: 0.1,
    autoShooter: 'left',
  });

  const propsRef = useRef({
    sampleSpectrum,
    active,
    pointerRef,
    variation,
    intensity,
    speed,
    fighterScale,
    groundOffset,
  });
  propsRef.current = {
    sampleSpectrum,
    active,
    pointerRef,
    variation,
    intensity,
    speed,
    fighterScale,
    groundOffset,
  };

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
      cfg: DuelConfig,
      scale: number
    ) => {
      const duel = duelRef.current;
      const shooter = side === 'left' ? duel.left : duel.right;
      if (!shooter.alive) return;

      shooter.recoil = 1;
      shooter.muzzleFlash = 1;

      const facing = side === 'left' ? 1 : -1;
      const startX = (side === 'left' ? leftX : rightX) + facing * (19 * scale);
      const startY = groundY - 26.8 * scale;
      const pellets = cfg.pellets ?? 1;

      for (let p = 0; p < pellets; p++) {
        const spreadVy =
          pellets > 1 ? (p - (pellets - 1) / 2) * 28 : (Math.random() - 0.5) * 14;
        duel.projectiles.push({
          x: startX,
          y: startY,
          prevX: startX,
          prevY: startY,
          vx: facing * cfg.projSpeed,
          vy: spreadVy,
          fromSide: side,
          damage: cfg.damage,
          life: 0,
          maxLife: 1.5,
          beam: cfg.beamWeapon,
          rocket: cfg.explosive,
          arrow: cfg.weapon === 'bow',
          plasma: cfg.weapon === 'plasma',
          pellet: pellets > 1,
        });
      }

      // Eject spinning 3D brass shell casing
      if (cfg.weapon !== 'bow' && cfg.weapon !== 'plasma' && cfg.weapon !== 'flame') {
        duel.particles.push({
          x: startX - facing * (10 * scale),
          y: startY - 2,
          vx: -facing * (34 + Math.random() * 34),
          vy: -(52 + Math.random() * 38),
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 18,
          life: 0,
          maxLife: 0.52,
          size: 1.8 * scale,
          rgb: [250, 204, 21],
          casing: true,
        });
      }

      // Muzzle blast fire + gunsmoke puff
      if (cfg.weapon !== 'bow' && duel.flames.length < 140) {
        duel.flames.push({
          x: startX + facing * 3,
          y: startY,
          prevX: startX,
          prevY: startY,
          vx: facing * (cfg.flameJet ? 225 : 88),
          vy: -10 + (Math.random() - 0.5) * 18,
          life: 0,
          maxLife: cfg.flameJet ? 0.34 : 0.16,
          size: (cfg.flameJet ? 6.5 : 4.4) * scale,
          stretch: cfg.flameJet ? 2.1 : 1.5,
          kind: 'tongue',
          seed: Math.random() * Math.PI * 2,
          swayFreq: 14,
          jetAngle: facing * (Math.PI * 0.44),
        });
        duel.flames.push({
          x: startX + facing * 6,
          y: startY - 2,
          prevX: startX + facing * 6,
          prevY: startY - 2,
          vx: facing * 38,
          vy: -(18 + Math.random() * 14),
          life: 0,
          maxLife: 0.42,
          size: 7.5 * scale,
          stretch: 1,
          kind: 'smoke',
          seed: Math.random() * Math.PI * 2,
          swayFreq: 4,
        });
      }
    };

    const renderFrame = (nowMs: number) => {
      const {
        sampleSpectrum: sampler,
        active: isActive,
        pointerRef: currentPointerRef,
        variation: mode,
        intensity: gain,
        speed: speedMul,
        fighterScale: fScale,
        groundOffset: gOffset,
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

      const groundY = Math.max(76, height - gOffset);
      const leftX = Math.max(36 * fScale, width * 0.085);
      const rightX = Math.min(width - 36 * fScale, width * 0.915);

      // Spawn realistic sinuous fire tongues & embers along moving hover path
      if (isHovering && !prefersReducedMotion) {
        const hoverX = smoothPtr.x * width;
        const hoverY = Math.min(groundY, Math.max(26, smoothPtr.y * height));
        const deltaX = targetX - smoothPtr.prevX;
        const flameCount = cursorMoveSpeed > 0.25 ? 2 : Math.random() < 0.65 ? 1 : 0;

        for (let f = 0; f < flameCount; f++) {
          if (duel.flames.length < 140) {
            const fx = hoverX + (Math.random() - 0.5) * 12;
            const fy = Math.min(groundY, hoverY + (Math.random() - 0.5) * 5);
            duel.flames.push({
              x: fx,
              y: fy,
              prevX: fx,
              prevY: fy,
              vx: deltaX * 55 + (Math.random() - 0.5) * 20,
              vy: -(24 + Math.random() * 36 + Math.min(24, cursorMoveSpeed * 10)),
              life: 0,
              maxLife: 0.34 + Math.random() * 0.22,
              size: (5.5 + Math.random() * 4.5 + Math.min(3.5, cursorMoveSpeed * 1.5)) * Math.min(1.25, fScale),
              stretch: 1.9 + Math.random() * 0.8,
              kind: 'tongue',
              seed: Math.random() * Math.PI * 2,
              swayFreq: 10 + Math.random() * 8,
            });
          }
        }

        if (cursorMoveSpeed > 0.08 && Math.random() < 0.8 && duel.flames.length < 140) {
          const ex = hoverX + (Math.random() - 0.5) * 16;
          const ey = groundY - 2;
          duel.flames.push({
            x: ex,
            y: ey,
            prevX: ex,
            prevY: ey,
            vx: deltaX * 42 + (Math.random() - 0.5) * 48,
            vy: -(38 + Math.random() * 58),
            life: 0,
            maxLife: 0.44 + Math.random() * 0.35,
            size: 1.3 + Math.random() * 1.3,
            stretch: 1,
            kind: 'ember',
            seed: Math.random() * Math.PI * 2,
            swayFreq: 14,
          });
        }
      }

      // 1. 3D Perspective Arena Floor & Light Spill
      const glowCenter = isHovering ? smoothPtr.x * width : width * 0.5;
      draw3DArenaFloor(ctx, width, groundY, height, glowCenter, overallEnergy);

      const activeSide: 'left' | 'right' = isHovering
        ? smoothPtr.x < 0.5
          ? 'left'
          : 'right'
        : duel.autoShooter;

      // 2. Duel State Update ("one shoots, one dies while moving hover")
      if (!prefersReducedMotion) {
        const updateFighter = (f: FighterState) => {
          f.recoil = Math.max(0, f.recoil - dt * 6);
          f.hitFlash = Math.max(0, f.hitFlash - dt * 4.5);
          f.muzzleFlash = Math.max(0, f.muzzleFlash - dt * 9.0);
          if (!f.alive) {
            const prevCollapse = f.collapse;
            f.collapse = Math.min(1, f.collapse + dt * 2.8);
            if (prevCollapse < 0.9 && f.collapse >= 0.9 && duel.flames.length < 140) {
              const bodyX = f === duel.left ? leftX - 8 : rightX + 8;
              duel.flames.push({
                x: bodyX,
                y: groundY - 3,
                prevX: bodyX,
                prevY: groundY - 3,
                vx: (Math.random() - 0.5) * 24,
                vy: -14,
                life: 0,
                maxLife: 0.45,
                size: 11 * fScale,
                stretch: 1,
                kind: 'smoke',
                seed: Math.random() * Math.PI * 2,
                swayFreq: 3,
              });
            }
            f.respawnTimer += dt;
            if (f.respawnTimer > 1.05) {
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

        const activeFighter = activeSide === 'left' ? duel.left : duel.right;
        const targetFighter = activeSide === 'left' ? duel.right : duel.left;

        activeFighter.aimTilt = isHovering ? (smoothPtr.y - 0.5) * 0.24 : 0;

        const motionFireMult = isHovering
          ? 1.15 + Math.min(3.5, cursorMoveSpeed * 1.4)
          : 0.75 + avgBin * 0.9;
        duel.fireCooldown -= dt * motionFireMult;

        if (duel.fireCooldown <= 0 && activeFighter.alive && targetFighter.alive) {
          spawnShot(activeSide, leftX, rightX, groundY, cfg, fScale);
          duel.fireCooldown = cfg.fireInterval / Math.max(0.6, gain * 0.95);
        }

        if (!isHovering && !targetFighter.alive && targetFighter.respawnTimer > 0.95) {
          duel.autoShooter = duel.autoShooter === 'left' ? 'right' : 'left';
        }

        for (let i = duel.projectiles.length - 1; i >= 0; i--) {
          const proj = duel.projectiles[i];
          proj.prevX = proj.x;
          proj.prevY = proj.y;
          proj.life += dt;
          proj.x += proj.vx * dt;
          proj.y += proj.vy * dt;

          if ((proj.rocket || cfg.flameJet) && Math.random() < 0.85 && duel.flames.length < 140) {
            const dir = proj.vx >= 0 ? 1 : -1;
            duel.flames.push({
              x: proj.x - dir * 4,
              y: proj.y + (Math.random() - 0.5) * 3,
              prevX: proj.x - dir * 4,
              prevY: proj.y,
              vx: -proj.vx * 0.14 + (Math.random() - 0.5) * 18,
              vy: -(16 + Math.random() * 24),
              life: 0,
              maxLife: cfg.flameJet ? 0.36 : 0.3,
              size: (cfg.flameJet ? 6.0 : 4.2) * fScale,
              stretch: 1.85,
              kind: 'tongue',
              seed: Math.random() * Math.PI * 2,
              swayFreq: 12,
              jetAngle: -dir * (Math.PI * 0.42),
            });
            if (proj.rocket && Math.random() < 0.6) {
              duel.flames.push({
                x: proj.x - dir * 8,
                y: proj.y,
                prevX: proj.x - dir * 8,
                prevY: proj.y,
                vx: -proj.vx * 0.08,
                vy: -(18 + Math.random() * 14),
                life: 0,
                maxLife: 0.48,
                size: 7.5 * fScale,
                stretch: 1,
                kind: 'smoke',
                seed: Math.random() * Math.PI * 2,
                swayFreq: 4,
              });
            }
          }

          const target = proj.fromSide === 'left' ? duel.right : duel.left;
          const targetX = proj.fromSide === 'left' ? rightX : leftX;
          const hit =
            (proj.fromSide === 'left' && proj.x >= targetX - 8 * fScale) ||
            (proj.fromSide === 'right' && proj.x <= targetX + 8 * fScale);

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

            const burstCount = proj.rocket ? 20 : 10;
            for (let b = 0; b < burstCount; b++) {
              duel.particles.push({
                x: targetX,
                y: groundY - 24 * fScale + (Math.random() - 0.5) * (10 * fScale),
                vx: (Math.random() - 0.5) * (proj.rocket ? 210 : 130),
                vy: -(25 + Math.random() * (proj.rocket ? 120 : 80)),
                rot: 0,
                vRot: 0,
                life: 0,
                maxLife: proj.rocket ? 0.55 : 0.34,
                size: (proj.rocket ? 2.6 : 1.7) * Math.min(1.25, fScale),
                rgb: proj.rocket || cfg.flameJet ? [251, 146, 60] : [253, 224, 71],
              });
            }
            if ((proj.rocket || cfg.flameJet) && duel.flames.length < 140) {
              const blastTongues = proj.rocket ? 6 : 2;
              for (let f = 0; f < blastTongues; f++) {
                const bx = targetX + (Math.random() - 0.5) * 16;
                const by = groundY - 12 * fScale + (Math.random() - 0.5) * 8;
                duel.flames.push({
                  x: bx,
                  y: by,
                  prevX: bx,
                  prevY: by,
                  vx: (Math.random() - 0.5) * 52,
                  vy: -(32 + Math.random() * 48),
                  life: 0,
                  maxLife: proj.rocket ? 0.48 : 0.34,
                  size: (proj.rocket ? 8.5 : 6.2) * fScale,
                  stretch: 1.95,
                  kind: 'tongue',
                  seed: Math.random() * Math.PI * 2,
                  swayFreq: 12,
                });
              }
            }
            if (proj.rocket || proj.plasma || cfg.beamWeapon) {
              duel.particles.push({
                x: targetX,
                y: groundY - 22 * fScale,
                vx: 0,
                vy: 0,
                rot: 0,
                vRot: 0,
                life: 0,
                maxLife: 0.28,
                size: (proj.rocket ? 28 : 16) * fScale,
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

        updateFireParticles(duel.flames, dt, timeSec, groundY);
        for (let i = duel.particles.length - 1; i >= 0; i--) {
          const pt = duel.particles[i];
          pt.life += dt;
          if (!pt.ring) {
            pt.vy += 210 * dt;
            pt.x += pt.vx * dt;
            pt.y = Math.min(groundY, pt.y + pt.vy * dt);
            pt.rot += pt.vRot * dt;
            if (pt.y >= groundY && pt.casing) {
              pt.vy *= -0.35;
              pt.vx *= 0.65;
            }
          }
          if (pt.life >= pt.maxLife) {
            duel.particles.splice(i, 1);
          }
        }
      }

      // 3. Laser Sight Beam (for Sniper / Stealth)
      if (cfg.laserSight) {
        const shooter = activeSide === 'left' ? duel.left : duel.right;
        if (shooter.alive) {
          const sx = activeSide === 'left' ? leftX + 20 * fScale : rightX - 20 * fScale;
          const tx = activeSide === 'left' ? rightX : leftX;
          ctx.strokeStyle =
            mode === 'stealth-silenced'
              ? 'rgba(34, 211, 238, 0.34)'
              : 'rgba(239, 68, 68, 0.38)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(sx, groundY - 26.8 * fScale);
          ctx.lineTo(tx, groundY - 26.8 * fScale + shooter.aimTilt * 55);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // 4. Draw 3D Corner Combatants (Left & Right inside the bar)
      const fireLightLeft = Math.max(duel.right.muzzleFlash, isHovering && smoothPtr.x < 0.5 ? 0.8 : 0.25);
      const fireLightRight = Math.max(duel.left.muzzleFlash, isHovering && smoothPtr.x >= 0.5 ? 0.8 : 0.25);
      drawShooterMan3D(
        ctx,
        leftX,
        groundY,
        1,
        cfg,
        'left',
        duel.left,
        fScale,
        timeSec,
        0,
        fireLightLeft
      );
      drawShooterMan3D(
        ctx,
        rightX,
        groundY,
        -1,
        cfg,
        'right',
        duel.right,
        fScale,
        timeSec,
        1.9,
        fireLightRight
      );

      // 5. Realistic 3D Bullets, Supersonic Cones, Rockets & Beams
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const proj of duel.projectiles) {
        const dir = proj.vx >= 0 ? 1 : -1;
        if (proj.beam) {
          const beamLen = 78 * fScale;
          const beamGrad = ctx.createLinearGradient(
            proj.x - dir * beamLen,
            proj.y,
            proj.x,
            proj.y
          );
          beamGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
          beamGrad.addColorStop(0.7, cfg.projColor);
          beamGrad.addColorStop(1, cfg.projCore);
          ctx.strokeStyle = beamGrad;
          ctx.lineWidth = 4.2 * fScale;
          ctx.beginPath();
          ctx.moveTo(proj.x - dir * beamLen, proj.y);
          ctx.lineTo(proj.x, proj.y);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(proj.x - dir * (beamLen * 0.75), proj.y);
          ctx.lineTo(proj.x, proj.y);
          ctx.stroke();
        } else if (proj.rocket) {
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.translate(proj.x, proj.y);
          ctx.scale(dir, 1);
          const warheadGrad = ctx.createLinearGradient(0, -2.5, 0, 2.5);
          warheadGrad.addColorStop(0, '#f4f4f5');
          warheadGrad.addColorStop(0.55, '#a1a1aa');
          warheadGrad.addColorStop(1, '#3f3f46');
          ctx.fillStyle = warheadGrad;
          ctx.beginPath();
          ctx.moveTo(-6, -2.2);
          ctx.lineTo(4, -2.2);
          ctx.lineTo(8.5, 0);
          ctx.lineTo(4, 2.2);
          ctx.lineTo(-6, 2.2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(2, -2.2, 2.5, 4.4);
          ctx.restore();

          const thrGlow = ctx.createRadialGradient(
            proj.x - dir * 7,
            proj.y,
            0.5,
            proj.x - dir * 7,
            proj.y,
            7.5
          );
          thrGlow.addColorStop(0, '#ffffff');
          thrGlow.addColorStop(0.45, '#fb923c');
          thrGlow.addColorStop(1, 'rgba(239,68,68,0)');
          ctx.fillStyle = thrGlow;
          ctx.beginPath();
          ctx.arc(proj.x - dir * 7, proj.y, 7.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (proj.arrow) {
          ctx.strokeStyle = cfg.projColor;
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(proj.x - dir * 18, proj.y);
          ctx.lineTo(proj.x, proj.y);
          ctx.stroke();
          ctx.fillStyle = cfg.projCore;
          ctx.beginPath();
          ctx.moveTo(proj.x + dir * 3, proj.y);
          ctx.lineTo(proj.x - dir * 2, proj.y - 2.2);
          ctx.lineTo(proj.x - dir * 2, proj.y + 2.2);
          ctx.closePath();
          ctx.fill();
        } else if (proj.plasma) {
          const halo = ctx.createRadialGradient(proj.x, proj.y, 0.5, proj.x, proj.y, 7.5);
          halo.addColorStop(0, '#ffffff');
          halo.addColorStop(0.4, cfg.projColor);
          halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, 7.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (cfg.flameJet) {
          const fGlow = ctx.createRadialGradient(proj.x, proj.y, 0.5, proj.x, proj.y, 7);
          fGlow.addColorStop(0, 'rgba(254, 249, 195, 0.8)');
          fGlow.addColorStop(0.5, 'rgba(249, 115, 22, 0.5)');
          fGlow.addColorStop(1, 'rgba(220, 38, 38, 0)');
          ctx.fillStyle = fGlow;
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, 7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Tapered fiery tracer wake + 3D cylindrical copper/gold bullet slug
          const tailLen = proj.pellet ? 14 : cfg.pixelLook ? 14 : 34;
          const grad = ctx.createLinearGradient(
            proj.x - dir * tailLen,
            proj.y,
            proj.x,
            proj.y
          );
          grad.addColorStop(0, 'rgba(249, 115, 22, 0)');
          grad.addColorStop(0.65, cfg.projColor);
          grad.addColorStop(1, cfg.projCore);

          ctx.strokeStyle = grad;
          ctx.lineWidth = proj.pellet ? 1.5 : cfg.pixelLook ? 2.5 : 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(proj.x - dir * tailLen, proj.y);
          ctx.lineTo(proj.x, proj.y);
          ctx.stroke();

          if (!proj.pellet && !cfg.pixelLook) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(proj.x - dir * 6, proj.y - 3.6);
            ctx.lineTo(proj.x + dir * 2.5, proj.y);
            ctx.lineTo(proj.x - dir * 6, proj.y + 3.6);
            ctx.stroke();
          }

          // 3D cylindrical bullet slug with specular highlight
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.translate(proj.x, proj.y);
          ctx.scale(dir, 1);
          const slugGrad = ctx.createLinearGradient(0, -1.6, 0, 1.6);
          slugGrad.addColorStop(0, '#fffbeb');
          slugGrad.addColorStop(0.45, '#f59e0b');
          slugGrad.addColorStop(1, '#92400e');
          ctx.fillStyle = slugGrad;
          ctx.beginPath();
          ctx.moveTo(-3.2, -1.3);
          ctx.lineTo(1.5, -1.3);
          ctx.quadraticCurveTo(4.0, 0, 1.5, 1.3);
          ctx.lineTo(-3.2, 1.3);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();

      // 6. Realistic Hover Fire, Sparks, 3D Brass Casings & Shock Rings
      renderFireParticles(ctx, duel.flames, timeSec, 0.96);
      for (const pt of duel.particles) {
        const progress = pt.life / pt.maxLife;
        const alpha = (1 - progress) * 0.92;
        if (pt.ring) {
          ctx.strokeStyle = `rgba(${pt.rgb[0]}, ${pt.rgb[1]}, ${pt.rgb[2]}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4 + progress * pt.size, 0, Math.PI * 2);
          ctx.stroke();
        } else if (pt.casing) {
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot);
          ctx.fillStyle = `rgba(234, 179, 8, ${alpha.toFixed(3)})`;
          ctx.fillRect(-pt.size * 1.15, -pt.size * 0.45, pt.size * 2.3, pt.size * 0.9);
          ctx.fillStyle = `rgba(254, 249, 195, ${(alpha * 0.7).toFixed(3)})`;
          ctx.fillRect(-pt.size * 0.8, -pt.size * 0.45, pt.size * 1.6, pt.size * 0.35);
          ctx.restore();
        } else {
          ctx.fillStyle = `rgba(${pt.rgb[0]}, ${pt.rgb[1]}, ${pt.rgb[2]}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * (1 - progress * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 7. Subtle Hover Crosshair Reticle
      if (smoothPtr.strength > 0.08) {
        const hx = smoothPtr.x * width;
        const hy = groundY - 26.5 * fScale;
        ctx.save();
        ctx.globalAlpha = 0.72 * smoothPtr.strength;
        ctx.strokeStyle = smoothPtr.x < 0.5 ? '#38bdf8' : '#ef4444';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(hx, hy, 7.5, 0, Math.PI * 2);
        ctx.moveTo(hx - 11, hy);
        ctx.lineTo(hx - 4.5, hy);
        ctx.moveTo(hx + 4.5, hy);
        ctx.lineTo(hx + 11, hy);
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
