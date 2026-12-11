import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Mic, Plus, X, AudioLines, Crosshair } from 'lucide-react';
import { DotMatrixWaveform, WaveformVariation, WaveformPointerState } from './DotMatrixWaveform';
import { SearchScope, VOICE_PRESET_PROMPTS } from '../data/appCatalog';

export type BarVariant = 'compact' | 'agent';

interface AudioSearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  scope: SearchScope;
  onScopeChange: (scope: SearchScope) => void;
  variant: BarVariant;
  onVariantChange: (variant: BarVariant) => void;
  isListening: boolean;
  variation: WaveformVariation;
  intensity?: number;
  speed?: number;
  alwaysShowWaveform?: boolean;
  sampleSpectrum: (out: Float32Array, timeSec: number) => void;
  onMicClick: () => void;
  onClearOrStop: () => void;
  onSelectPreset: (query: string, scope: SearchScope, presetVariation?: WaveformVariation) => void;
  onUseLiveMic: () => void;
  onSubmitQuery: () => void;
}

const SCOPES: SearchScope[] = ['Arena', 'Games', 'Timers', 'Loadouts'];

export const AudioSearchBar: React.FC<AudioSearchBarProps> = ({
  query,
  onQueryChange,
  scope,
  onScopeChange,
  variant,
  onVariantChange,
  isListening,
  variation,
  intensity = 1,
  speed = 1,
  alwaysShowWaveform = false,
  sampleSpectrum,
  onMicClick,
  onClearOrStop,
  onSelectPreset,
  onUseLiveMic,
  onSubmitQuery,
}) => {
  const [plusOpen, setPlusOpen] = useState(false);
  const [scopeOpen, setScopeOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef<WaveformPointerState>({ hovering: false, x: 0.5, y: 0.65 });

  const updatePointerCoords = (clientX: number, clientY: number) => {
    const el = barRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerRef.current.x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    pointerRef.current.y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
  };

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setPlusOpen(false);
        setScopeOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSubmitQuery();
    }
  };

  const isAgentLayout = variant === 'agent';
  const isDuelVisible = alwaysShowWaveform || isListening || isHovered;
  const placeholderText = isListening
    ? 'Listening on squad comms...'
    : 'Search games, loadouts, timers, or speak a command...';

  return (
    <div ref={containerRef} className="relative w-full max-w-[620px] mx-auto">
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
        className={`relative overflow-hidden rounded-[24px] arena-surface fire-area border transition-colors duration-200 shadow-[0_26px_65px_-16px_rgba(0,0,0,0.92)] ${
          isListening
            ? 'border-amber-400/55'
            : isHovered
              ? 'border-amber-300/30'
              : 'border-white/[0.09]'
        } ${isAgentLayout ? 'min-h-[192px]' : 'min-h-[164px]'} flex flex-col justify-between`}
      >
        {/* Subtle tactical laser hairline across top edge */}
        <div
          aria-hidden="true"
          className={`absolute top-0 inset-x-10 h-[2px] z-20 rounded-b-full transition-opacity duration-200 ${
            isDuelVisible ? 'opacity-100' : 'opacity-25'
          }`}
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #38bdf8 24%, #f59e0b 54%, #ef4444 82%, transparent 100%)',
          }}
        />

        {/* Top query / listening prompt area */}
        <div className={`relative z-10 px-6 ${isAgentLayout ? 'pt-6 pb-2' : 'pt-5 pb-2'}`}>
          <label htmlFor="audio-search-input" className="sr-only">
            Gaming arena and loadout voice search
          </label>
          <textarea
            id="audio-search-input"
            ref={inputRef}
            rows={isAgentLayout ? 2 : 1}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholderText}
            className={`w-full resize-none bg-transparent outline-none border-none text-[#F3F4F6] placeholder-[#7B8190] leading-snug tracking-[-0.01em] transition-colors ${
              isAgentLayout
                ? 'text-center text-[18px] sm:text-[20px] font-normal max-w-[420px] mx-auto block'
                : 'text-left text-[18px] sm:text-[20px] font-normal'
            }`}
          />
        </div>

        {/* Bottom controls row */}
        <div className="relative z-20 flex items-center justify-between px-5 pb-4 pt-2">
          <div className="relative">
            {isAgentLayout ? (
              <button
                type="button"
                onClick={() => {
                  setScopeOpen((prev) => !prev);
                  setPlusOpen(false);
                }}
                aria-expanded={scopeOpen}
                aria-haspopup="listbox"
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-[#1E222B] hover:bg-[#282D38] border border-white/[0.09] active:scale-[0.98] text-[14px] font-medium text-[#ECEEF2] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{scope}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#9CA3AF]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPlusOpen((prev) => !prev);
                  setScopeOpen(false);
                }}
                aria-label="Quick game commands and microphone options"
                aria-expanded={plusOpen}
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#1E222B] hover:bg-[#282D38] border border-white/[0.09] active:scale-95 text-[#ECEEF2] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 cursor-pointer"
              >
                <Plus className="w-5 h-5 stroke-[1.9]" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onMicClick}
              aria-label={
                isListening ? 'Stop voice comms and hide duel' : 'Start gaming voice search'
              }
              title={isListening ? 'Listening — click to stop' : 'Click to search by voice'}
              className={`relative inline-flex items-center justify-center w-11 h-11 rounded-full transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 cursor-pointer ${
                isListening
                  ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/60 hover:bg-amber-500/25'
                  : 'bg-[#1E222B] hover:bg-[#282D38] border border-white/[0.09] text-[#ECEEF2]'
              }`}
            >
              <Mic className="w-[19px] h-[19px] stroke-[1.85]" />
            </button>

            <button
              type="button"
              onClick={onClearOrStop}
              aria-label={query ? 'Clear search text' : 'Stop listening'}
              title={query ? 'Clear search query' : 'Stop listening'}
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#1E222B] hover:bg-[#282D38] border border-white/[0.09] active:scale-95 text-[#ECEEF2] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 cursor-pointer"
            >
              <X className="w-[19px] h-[19px] stroke-[1.9]" />
            </button>
          </div>
        </div>

        {/* Full-frame two-corner 3D shooting duel canvas */}
        <DotMatrixWaveform
          sampleSpectrum={sampleSpectrum}
          active={isDuelVisible}
          pointerRef={pointerRef}
          variation={variation}
          intensity={(isAgentLayout ? 0.95 : 1.05) * intensity}
          speed={speed}
          fighterScale={1.08}
          groundOffset={58}
          className="absolute inset-0 z-0"
        />
      </div>

      {/* '+' Quick Game Commands & Mic Menu */}
      {plusOpen && (
        <div
          role="menu"
          className="absolute left-4 bottom-[-8px] translate-y-full z-30 w-76 rounded-2xl bg-[#13161D] border border-white/[0.1] shadow-2xl p-2"
        >
          <button
            type="button"
            onClick={() => {
              setPlusOpen(false);
              onUseLiveMic();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-[13px] font-medium text-amber-300 hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <AudioLines className="w-4 h-4 shrink-0" />
            <span>Enable live microphone input</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPlusOpen(false);
              onVariantChange('agent');
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-[13px] font-medium text-[#E5E7EB] hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <Crosshair className="w-4 h-4 shrink-0 text-[#9CA3AF]" />
            <span>Switch to Arena command bar</span>
          </button>
          <div className="my-1.5 border-t border-white/[0.07]" />
          <div className="px-3 py-1 text-[11px] font-medium text-[#7B8190]">
            Quick voice commands
          </div>
          {VOICE_PRESET_PROMPTS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setPlusOpen(false);
                onSelectPreset(preset.query, preset.scope, preset.variation);
              }}
              className="w-full flex flex-col gap-0.5 px-3 py-2 rounded-xl text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <span className="text-[13px] font-medium text-[#E5E7EB] truncate">
                {preset.query}
              </span>
              <span className="text-[11px] text-[#7B8190]">{preset.scope}</span>
            </button>
          ))}
        </div>
      )}

      {/* 'Arena v' Scope Dropdown */}
      {scopeOpen && (
        <div
          role="listbox"
          className="absolute left-4 bottom-[-8px] translate-y-full z-30 w-48 rounded-2xl bg-[#13161D] border border-white/[0.1] shadow-2xl p-1.5"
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
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${
                scope === option
                  ? 'bg-white/[0.1] text-white'
                  : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <span>{option}</span>
              {scope === option && <span className="text-[11px] text-amber-400">Active</span>}
            </button>
          ))}
          <div className="my-1 border-t border-white/[0.07]" />
          <button
            type="button"
            onClick={() => {
              onVariantChange('compact');
              setScopeOpen(false);
            }}
            className="w-full text-left px-3 py-2 rounded-xl text-[12px] text-[#9CA3AF] hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
          >
            Compact duel bar
          </button>
        </div>
      )}
    </div>
  );
};
