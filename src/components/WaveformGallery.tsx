import React, { useMemo, useRef, useState } from 'react';
import { Mic, Plus, X, ChevronDown, Check } from 'lucide-react';
import {
  DotMatrixWaveform,
  WaveformPointerState,
  WaveformVariation,
} from './DotMatrixWaveform';

export type GalleryCategory = 'tactical' | 'scifi' | 'arcade' | 'all';

export interface GalleryVariationItem {
  id: WaveformVariation;
  index: string;
  name: string;
  category: 'tactical' | 'scifi' | 'arcade';
  subtitle: string;
  sampleText: string;
  layout: 'compact' | 'agent';
}

export const GALLERY_VARIATIONS: GalleryVariationItem[] = [
  {
    id: 'rifle-duel',
    index: '01',
    name: 'Tactical Rifle Standoff',
    category: 'tactical',
    subtitle: 'Left vs Right operators · Rapid tracer burst & shell casings',
    sampleText: 'Move hover left or right to fire and knock out...',
    layout: 'compact',
  },
  {
    id: 'western-showdown',
    index: '02',
    name: 'High-Noon Revolver Duel',
    category: 'tactical',
    subtitle: 'Frontier quickdraw · One-shot revolver knockout on sweep',
    sampleText: 'Open Western Revolver Showdown duel mode',
    layout: 'agent',
  },
  {
    id: 'sniper-overwatch',
    index: '03',
    name: 'Laser Sniper Overwatch',
    category: 'tactical',
    subtitle: 'Crimson laser sight · Instant high-caliber elimination',
    sampleText: 'Inspect Night-Ops laser sniper duel loadout',
    layout: 'agent',
  },
  {
    id: 'shotgun-breach',
    index: '04',
    name: 'CQB Shotgun Breach',
    category: 'tactical',
    subtitle: 'Wide pellet spread · Heavy buckshot impact knockback',
    sampleText: 'Move cursor across corners to breach...',
    layout: 'compact',
  },
  {
    id: 'smg-crossfire',
    index: '05',
    name: 'Rapid SMG Crossfire',
    category: 'tactical',
    subtitle: 'High fire-rate · Continuous ricochet sparks on hover',
    sampleText: 'Start a 10 minute ranked match countdown timer',
    layout: 'agent',
  },
  {
    id: 'stealth-silenced',
    index: '06',
    name: 'Night-Ops Suppressed',
    category: 'tactical',
    subtitle: 'NVG visor operatives · Cyan laser sight & subsonic rounds',
    sampleText: 'Hover either side to eliminate the corner guard...',
    layout: 'compact',
  },
  {
    id: 'plasma-hangar',
    index: '07',
    name: 'Plasma Rifle Clash',
    category: 'scifi',
    subtitle: 'Energy bolts · Glowing plasma bursts & impact shockrings',
    sampleText: 'Start Orbital Plasma Rifle arena skirmish',
    layout: 'agent',
  },
  {
    id: 'railgun-pierce',
    index: '08',
    name: 'Orbital Railgun',
    category: 'scifi',
    subtitle: 'Magnetic beam · White-gold rail shot & one-hit collapse',
    sampleText: 'Equip Orbital Railgun piercing beam loadout',
    layout: 'agent',
  },
  {
    id: 'rocket-arena',
    index: '09',
    name: 'Rocket Launcher Arena',
    category: 'scifi',
    subtitle: 'Splash explosion · Smoke-trailing rockets & fiery blast',
    sampleText: 'Deploy heavy corner rocket skirmish',
    layout: 'agent',
  },
  {
    id: 'flamethrower-pit',
    index: '10',
    name: 'Pyro Trooper Duel',
    category: 'scifi',
    subtitle: 'Flame stream · Blazing fireballs engulfing opposing corner',
    sampleText: 'Sweep hover to torch the opposite corner...',
    layout: 'compact',
  },
  {
    id: 'cyber-bow',
    index: '11',
    name: 'Compound Bow Duel',
    category: 'arcade',
    subtitle: 'Kinetic arrows · Glowing green bowmen trading lethal shots',
    sampleText: 'Enter stealth archer sudden-death arena',
    layout: 'agent',
  },
  {
    id: 'pixel-retro',
    index: '12',
    name: '8-Bit Arcade Blasters',
    category: 'arcade',
    subtitle: 'Retro arena · Blocky duelists firing neon-gold laser bolts',
    sampleText: 'Sweep left or right for retro 1v1 KO...',
    layout: 'compact',
  },
  {
    id: 'samurai-pistols',
    index: '13',
    name: 'Ronin Flintlock Duel',
    category: 'arcade',
    subtitle: 'Kasa hat duelists · Crimson-gold quickdraw shots',
    sampleText: 'Enter sudden-death ronin showdown',
    layout: 'agent',
  },
  {
    id: 'shield-breaker',
    index: '14',
    name: 'Heavy Shield Breaker',
    category: 'arcade',
    subtitle: 'Energy shields · Shatter corner shield before final kill',
    sampleText: 'Start 25 minute tournament scrimmage clock',
    layout: 'agent',
  },
];

interface GalleryCardProps {
  item: GalleryVariationItem;
  selectedVariation: WaveformVariation;
  previewAll: boolean;
  isGlobalListening: boolean;
  intensity: number;
  speed: number;
  sampleSpectrum: (out: Float32Array, timeSec: number) => void;
  onSelectForMain: (item: GalleryVariationItem) => void;
  onToggleCardMic: (item: GalleryVariationItem) => void;
}

const GalleryCard: React.FC<GalleryCardProps> = ({
  item,
  selectedVariation,
  previewAll,
  isGlobalListening,
  intensity,
  speed,
  sampleSpectrum,
  onSelectForMain,
  onToggleCardMic,
}) => {
  const [hovered, setHovered] = useState(false);
  const [cardListening, setCardListening] = useState(false);
  const barRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef<WaveformPointerState>({ hovering: false, x: 0.5, y: 0.68 });

  const updatePointer = (clientX: number, clientY: number) => {
    const el = barRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerRef.current.x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    pointerRef.current.y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
  };

  const isSelected = selectedVariation === item.id;
  const isWaveActive = previewAll || hovered || cardListening || isGlobalListening;
  const isAgent = item.layout === 'agent';

  return (
    <article className="flex flex-col gap-3">
      <div
        ref={barRef}
        onPointerEnter={(e) => {
          updatePointer(e.clientX, e.clientY);
          pointerRef.current.hovering = true;
          setHovered(true);
        }}
        onPointerMove={(e) => {
          updatePointer(e.clientX, e.clientY);
          if (!pointerRef.current.hovering) {
            pointerRef.current.hovering = true;
            setHovered(true);
          }
        }}
        onPointerLeave={() => {
          pointerRef.current.hovering = false;
          setHovered(false);
        }}
        className={`relative overflow-hidden rounded-[24px] arena-surface border transition-colors duration-200 ${
          isSelected
            ? 'border-amber-400/50'
            : 'border-white/[0.09] hover:border-amber-300/30'
        } min-h-[168px] flex flex-col justify-between shadow-[0_22px_52px_-18px_rgba(0,0,0,0.92)]`}
      >
        <div
          aria-hidden="true"
          className={`absolute top-0 inset-x-8 h-[2px] z-20 transition-opacity duration-200 ${
            isSelected || hovered ? 'opacity-95' : 'opacity-20'
          }`}
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #38bdf8 24%, #f59e0b 54%, #ef4444 84%, transparent 100%)',
          }}
        />

        <div className={`relative z-10 px-6 ${isAgent ? 'pt-5 pb-2 text-center' : 'pt-5 pb-2'}`}>
          <p
            className={`text-[15px] leading-snug tracking-[-0.01em] ${
              item.sampleText.startsWith('Move') ||
              item.sampleText.startsWith('Hover') ||
              item.sampleText.startsWith('Sweep')
                ? 'text-[#7B8190]'
                : 'text-[#ECEEF2] max-w-[320px] mx-auto'
            }`}
          >
            {item.sampleText}
          </p>
        </div>

        <div className="relative z-20 flex items-center justify-between px-5 pb-4 pt-1">
          {isAgent ? (
            <button
              type="button"
              onClick={() => onSelectForMain(item)}
              className="inline-flex items-center gap-1 h-9 px-3.5 rounded-full bg-[#1E222B] hover:bg-[#282D38] border border-white/[0.09] text-[13px] font-medium text-[#ECEEF2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Arena</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#9CA3AF]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectForMain(item)}
              aria-label={`Apply ${item.name} to main search bar`}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#1E222B] hover:bg-[#282D38] border border-white/[0.09] text-[#ECEEF2] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCardListening((prev) => !prev);
                onToggleCardMic(item);
              }}
              aria-label={`Toggle combat audio preview for ${item.name}`}
              className={`inline-flex items-center justify-center w-10 h-10 rounded-full transition-colors cursor-pointer ${
                cardListening
                  ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/55'
                  : 'bg-[#1E222B] hover:bg-[#282D38] border border-white/[0.09] text-[#ECEEF2]'
              }`}
            >
              <Mic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCardListening(false)}
              aria-label={`Stop ${item.name} preview`}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#1E222B] hover:bg-[#282D38] border border-white/[0.09] text-[#ECEEF2] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <DotMatrixWaveform
          sampleSpectrum={sampleSpectrum}
          active={isWaveActive}
          pointerRef={pointerRef}
          variation={item.id}
          intensity={intensity}
          speed={speed}
          className="absolute inset-0 z-0"
        />
      </div>

      <div className="flex items-center justify-between gap-3 px-1.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[14px] font-medium text-[#ECEEF2]">
            <span className="font-mono tabular-nums text-[12px] text-[#7B8190]">{item.index}.</span>
            <span className="truncate">{item.name}</span>
          </div>
          <p className="text-[12px] text-[#7B8190] truncate mt-0.5">{item.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => onSelectForMain(item)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            isSelected
              ? 'bg-amber-500/15 text-amber-200 border border-amber-400/40'
              : 'bg-[#111318] hover:bg-[#191D26] text-[#9CA3AF] hover:text-white border border-white/[0.08]'
          }`}
        >
          {isSelected && <Check className="w-3.5 h-3.5 text-amber-400" />}
          <span>{isSelected ? 'Active' : 'Use Duel'}</span>
        </button>
      </div>
    </article>
  );
};

interface WaveformGalleryProps {
  selectedVariation: WaveformVariation;
  isGlobalListening: boolean;
  intensity: number;
  speed: number;
  onIntensityChange: (val: number) => void;
  onSpeedChange: (val: number) => void;
  sampleSpectrum: (out: Float32Array, timeSec: number) => void;
  onSelectVariation: (item: GalleryVariationItem) => void;
  onToggleCardMic: (item: GalleryVariationItem) => void;
}

export const WaveformGallery: React.FC<WaveformGalleryProps> = ({
  selectedVariation,
  isGlobalListening,
  intensity,
  speed,
  onIntensityChange,
  onSpeedChange,
  sampleSpectrum,
  onSelectVariation,
  onToggleCardMic,
}) => {
  const [previewAll, setPreviewAll] = useState(true);
  const [category, setCategory] = useState<GalleryCategory>('tactical');

  const visibleItems = useMemo(() => {
    if (category === 'all') return GALLERY_VARIATIONS;
    return GALLERY_VARIATIONS.filter((item) => item.category === category);
  }, [category]);

  return (
    <section
      id="duels"
      aria-label="Two-corner shooting duel variations gallery"
      className="mt-16 w-full pt-10 border-t border-white/[0.08]"
    >
      <div className="flex flex-col gap-5 mb-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2
              className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[#F3F4F6]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Corner-to-Corner Shooting Variations
            </h2>
            <p className="mt-1 text-[14px] text-[#9CA3AF]">
              Two fighters hold the left and right corners of each bar. Move your hover across either side to fire and knock out the opposing fighter.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#111318] border border-white/[0.08] self-start md:self-auto">
            {(
              [
                { id: 'tactical', label: 'Tactical & Classic (6)' },
                { id: 'scifi', label: 'Sci-Fi & Heavy (4)' },
                { id: 'arcade', label: 'Arcade & Arena (4)' },
                { id: 'all', label: 'All (14)' },
              ] as Array<{ id: GalleryCategory; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  category === tab.id
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                    : 'text-[#9CA3AF] hover:text-[#ECEEF2] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#111318] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setPreviewAll(true)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                previewAll ? 'bg-[#1E222B] text-white' : 'text-[#9CA3AF] hover:text-[#ECEEF2]'
              }`}
            >
              Preview All
            </button>
            <button
              type="button"
              onClick={() => setPreviewAll(false)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                !previewAll ? 'bg-[#1E222B] text-white' : 'text-[#9CA3AF] hover:text-[#ECEEF2]'
              }`}
            >
              Hover / Mic Only
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#111318] border border-white/[0.08]">
            <span className="px-2 text-[11px] text-[#7B8190] whitespace-nowrap">Fire Rate</span>
            {[
              { label: '0.7x', val: 0.7 },
              { label: '1.0x', val: 1.0 },
              { label: '1.3x', val: 1.3 },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => onIntensityChange(opt.val)}
                className={`px-2.5 py-1.5 rounded-lg font-mono tabular-nums text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  intensity === opt.val
                    ? 'bg-[#1E222B] text-white'
                    : 'text-[#9CA3AF] hover:text-[#ECEEF2]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#111318] border border-white/[0.08]">
            <span className="px-2 text-[11px] text-[#7B8190] whitespace-nowrap">Speed</span>
            {[
              { label: '0.6x', val: 0.6 },
              { label: '1.0x', val: 1.0 },
              { label: '1.5x', val: 1.5 },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => onSpeedChange(opt.val)}
                className={`px-2.5 py-1.5 rounded-lg font-mono tabular-nums text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  speed === opt.val
                    ? 'bg-[#1E222B] text-white'
                    : 'text-[#9CA3AF] hover:text-[#ECEEF2]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-7 gap-y-9">
        {visibleItems.map((item) => (
          <GalleryCard
            key={item.id}
            item={item}
            selectedVariation={selectedVariation}
            previewAll={previewAll}
            isGlobalListening={isGlobalListening}
            intensity={intensity}
            speed={speed}
            sampleSpectrum={sampleSpectrum}
            onSelectForMain={onSelectVariation}
            onToggleCardMic={onToggleCardMic}
          />
        ))}
      </div>
    </section>
  );
};
