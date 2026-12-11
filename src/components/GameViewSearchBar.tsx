import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Mic, Search, X } from 'lucide-react';
import {
  DotMatrixWaveform,
  WaveformPointerState,
  WaveformVariation,
} from './DotMatrixWaveform';
import { SearchScope } from '../data/appCatalog';

interface GameViewSearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  scope: SearchScope;
  onScopeChange: (scope: SearchScope) => void;
  isListening: boolean;
  variation: WaveformVariation;
  intensity: number;
  speed: number;
  sampleSpectrum: (out: Float32Array, timeSec: number) => void;
  onMicClick: () => void;
  onClearOrStop: () => void;
  onSubmitQuery: () => void;
}

const SCOPES: SearchScope[] = ['Arena', 'Games', 'Timers', 'Loadouts'];

export const GameViewSearchBar: React.FC<GameViewSearchBarProps> = ({
  query,
  onQueryChange,
  scope,
  onScopeChange,
  isListening,
  variation,
  intensity,
  speed,
  sampleSpectrum,
  onMicClick,
  onClearOrStop,
  onSubmitQuery,
}) => {
  const [scopeOpen, setScopeOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const barRef = useRef<HTMLDivElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef<WaveformPointerState>({ hovering: false, x: 0.5, y: 0.65 });

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setScopeOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const updatePointerCoords = (clientX: number, clientY: number) => {
    const el = barRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerRef.current.x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    pointerRef.current.y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSubmitQuery();
    }
  };

  return (
    <div ref={dropdownRef} className="relative w-full max-w-[660px] mx-auto">
      <div
        ref={barRef}
        data-fire-area
        onPointerEnter={(e) => {
          updatePointerCoords(e.clientX, e.clientY);
          pointerRef.current.hovering = true;
          setIsHovered(true);
        }}
        onPointerMove={(e) => {
          updatePointerCoords(e.clientX, e.clientY);
          if (!pointerRef.current.hovering) {
            pointerRef.current.hovering = true;
            setIsHovered(true);
          }
        }}
        onPointerLeave={() => {
          pointerRef.current.hovering = false;
          setIsHovered(false);
        }}
        className={`relative overflow-hidden rounded-[24px] arena-surface fire-area border transition-colors duration-200 shadow-[0_28px_72px_-16px_rgba(0,0,0,0.94)] ${
          isListening
            ? 'border-amber-400/55'
            : isHovered
              ? 'border-orange-400/45'
              : 'border-white/[0.1]'
        } min-h-[172px] flex flex-col justify-between`}
      >
        {/* Subtle laser hairline along top edge */}
        <div
          aria-hidden="true"
          className={`absolute top-0 inset-x-10 h-[2px] z-20 transition-opacity duration-200 ${
            isHovered || isListening ? 'opacity-100' : 'opacity-30'
          }`}
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #38bdf8 22%, #f59e0b 52%, #ef4444 82%, transparent 100%)',
          }}
        />

        {/* Top Row inside Search Bar: Search Input + Mic / Clear Controls */}
        <div className="relative z-20 flex items-center gap-2 px-4 pt-3.5 pb-2">
          <button
            type="button"
            onClick={() => setScopeOpen((prev) => !prev)}
            aria-expanded={scopeOpen}
            aria-haspopup="listbox"
            className="inline-flex items-center gap-1 h-9 px-3 rounded-full bg-[#191D26]/90 hover:bg-[#232834] border border-white/[0.09] text-[12px] font-medium text-[#ECEEF2] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <span>{scope}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#9CA3AF]" />
          </button>

          <div className="relative flex-1 flex items-center min-w-0 px-2">
            <Search className="w-4 h-4 text-[#7B8190] shrink-0 mr-2" />
            <label htmlFor="game-view-search-input" className="sr-only">
              Search games and loadouts
            </label>
            <input
              id="game-view-search-input"
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isListening
                  ? 'Listening...'
                  : 'Search or move hover left and right to shoot...'
              }
              className="w-full bg-transparent outline-none border-none text-[15px] sm:text-[16px] text-[#F3F4F6] placeholder-[#7B8190]"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onMicClick}
              aria-label={isListening ? 'Stop voice search' : 'Start voice search'}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors cursor-pointer ${
                isListening
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'bg-[#191D26]/90 hover:bg-[#232834] border border-white/[0.09] text-[#ECEEF2]'
              }`}
            >
              <Mic className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onClearOrStop}
              aria-label={query ? 'Clear search query' : 'Stop listening'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#191D26]/90 hover:bg-[#232834] border border-white/[0.09] text-[#ECEEF2] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Full 3D Fighters, Guns, Bullets & Fire directly INSIDE the Search Bar */}
        <DotMatrixWaveform
          sampleSpectrum={sampleSpectrum}
          active={true}
          pointerRef={pointerRef}
          variation={variation}
          intensity={intensity}
          speed={speed}
          fighterScale={1.32}
          groundOffset={18}
          className="absolute inset-0 z-10"
        />
      </div>

      {/* Scope Popover */}
      {scopeOpen && (
        <div
          role="listbox"
          className="absolute left-4 top-[54px] z-30 w-44 rounded-xl bg-[#13161D] border border-white/[0.12] shadow-2xl p-1.5"
        >
          {SCOPES.map((option) => (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={scope === option}
              onClick={() => {
                onScopeChange(option);
                setScopeOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                scope === option
                  ? 'bg-amber-500/15 text-amber-200'
                  : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              <span>{option}</span>
              {scope === option && <span className="text-[11px] text-amber-400">Active</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
