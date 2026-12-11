import { useCallback, useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { AudioSearchBar, BarVariant } from './components/AudioSearchBar';
import { WaveformVariation } from './components/DotMatrixWaveform';
import { FireHoverOverlay } from './components/FireHoverOverlay';
import { GameViewSearchBar } from './components/GameViewSearchBar';
import { GalleryVariationItem, WaveformGallery } from './components/WaveformGallery';
import {
  AppCatalogItem,
  filterCatalog,
  HERO_GAMING_IMAGE,
  SearchScope,
} from './data/appCatalog';
import { AudioSourceMode, useVoiceAudio } from './hooks/useVoiceAudio';

export default function App() {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('Arena');
  const [viewMode, setViewMode] = useState<'game-view' | BarVariant>('game-view');
  const [variation, setVariation] = useState<WaveformVariation>('rifle-duel');
  const [intensity, setIntensity] = useState<number>(1.0);
  const [speed, setSpeed] = useState<number>(1.1);

  const handleSpeechTranscript = useCallback((text: string) => {
    setQuery(text);
  }, []);

  const {
    sourceMode,
    isListening,
    micError,
    selectMode,
    startLiveMic,
    toggleListening,
    sampleSpectrum,
  } = useVoiceAudio({ onTranscript: handleSpeechTranscript });

  const results = useMemo(() => filterCatalog(query, scope), [query, scope]);

  const handleMicClick = async () => {
    await toggleListening();
  };

  const handleClearOrStop = () => {
    if (query.trim().length > 0) {
      setQuery('');
      return;
    }
    toggleListening();
  };

  const handleVariantSwitch = (nextVariant: 'game-view' | BarVariant) => {
    setViewMode(nextVariant);
  };

  const handleSelectPreset = (
    presetQuery: string,
    presetScope: SearchScope,
    presetVariation?: WaveformVariation
  ) => {
    setQuery(presetQuery);
    setScope(presetScope);
    if (presetVariation) {
      setVariation(presetVariation);
    }
    if (!isListening) {
      selectMode('arcade-combat');
    }
  };

  const handleExecuteItem = (item: AppCatalogItem) => {
    if (item.recommendedVariation) {
      setVariation(item.recommendedVariation);
    }
    if (!isListening) {
      selectMode('arcade-combat');
    }
  };

  const handleSelectGalleryVariation = (item: GalleryVariationItem) => {
    setVariation(item.id);
    if (viewMode !== 'game-view') {
      setViewMode(item.layout);
    }
    if (
      item.sampleText &&
      !item.sampleText.startsWith('Move') &&
      !item.sampleText.startsWith('Hover') &&
      !item.sampleText.startsWith('Sweep')
    ) {
      setQuery(item.sampleText);
    } else {
      setQuery('');
    }
  };

  const handleToggleGalleryMic = async (item: GalleryVariationItem) => {
    setVariation(item.id);
    if (!isListening) {
      await selectMode(item.category === 'tactical' ? 'arcade-combat' : 'voice-demo');
    }
  };

  return (
    <div className="min-h-screen bg-[#08090C] text-[#F3F4F6] flex flex-col">
      <FireHoverOverlay />

      {/* Three-Zone Top Bar */}
      <header className="w-full border-b border-white/[0.07] bg-[#08090C]/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#arena-search"
            className="text-[22px] font-bold tracking-wide text-[#F3F4F6] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            STRIKEHUB
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-[13px] font-medium text-[#9CA3AF]"
          >
            <a
              href="#arena-search"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Search Bar
            </a>
            <a
              href="#duels"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Weapon Variations
            </a>
          </nav>

          <button
            type="button"
            onClick={handleMicClick}
            className={`px-4 py-2 rounded-lg text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isListening
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'bg-[#1A1D25] hover:bg-[#232733] text-[#F3F4F6] border border-white/[0.1]'
            }`}
          >
            {isListening ? 'Stop Mic' : 'Start Mic'}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full">
        {/* Hero Stage + 3D Game Search Bar Focal Anchor */}
        <section
          id="arena-search"
          data-fire-area
          aria-label="3D gaming duel search bar"
          className="relative overflow-hidden fire-area"
        >
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
            <img
              src={HERO_GAMING_IMAGE}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center opacity-25"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#08090C]/75 via-[#08090C]/85 to-[#08090C]" />
          </div>

          <div className="relative max-w-[1180px] mx-auto px-5 sm:px-8 pt-12 pb-8 flex flex-col items-center">
            <div className="text-center max-w-2xl mb-7">
              <h1
                className="text-[36px] sm:text-[48px] font-bold tracking-tight text-[#F3F4F6] leading-[1.06]"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                Command the Arena, Fire on Hover
              </h1>
              <p className="mt-2.5 text-[15px] text-[#9CA3AF] leading-relaxed max-w-xl mx-auto">
                Move your cursor across the left and right corners inside the search bar to trigger live 3D gunfire and fire between the two corner fighters.
              </p>
            </div>

            {viewMode === 'game-view' ? (
              <GameViewSearchBar
                query={query}
                onQueryChange={setQuery}
                scope={scope}
                onScopeChange={setScope}
                isListening={isListening}
                variation={variation}
                intensity={intensity}
                speed={speed}
                sampleSpectrum={sampleSpectrum}
                onMicClick={handleMicClick}
                onClearOrStop={handleClearOrStop}
                onSubmitQuery={() => {
                  if (results.length > 0) {
                    handleExecuteItem(results[0]);
                  }
                }}
              />
            ) : (
              <AudioSearchBar
                query={query}
                onQueryChange={setQuery}
                scope={scope}
                onScopeChange={setScope}
                variant={viewMode}
                onVariantChange={(next) => handleVariantSwitch(next)}
                isListening={isListening}
                variation={variation}
                intensity={intensity}
                speed={speed}
                sampleSpectrum={sampleSpectrum}
                onMicClick={handleMicClick}
                onClearOrStop={handleClearOrStop}
                onSelectPreset={handleSelectPreset}
                onUseLiveMic={() => startLiveMic()}
                onSubmitQuery={() => {
                  if (results.length > 0) {
                    handleExecuteItem(results[0]);
                  }
                }}
              />
            )}

            {/* Live Search Matches (shown only while searching) */}
            {query.trim().length > 0 && (
              <div
                data-fire-area
                className="fire-area mt-3 w-full max-w-[660px] rounded-2xl bg-[#111318]/95 border border-white/[0.09] divide-y divide-white/[0.07] overflow-hidden shadow-2xl"
              >
                {results.length === 0 ? (
                  <div className="px-4 py-4 text-center text-[13px] text-[#9CA3AF]">
                    No matches for “{query}”
                  </div>
                ) : (
                  results.slice(0, 4).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleExecuteItem(item)}
                      className="relative z-10 w-full px-4 py-2.5 flex items-center justify-between gap-4 text-left hover:bg-orange-500/[0.06] transition-colors cursor-pointer group"
                    >
                      <span className="text-[13px] font-medium text-[#ECEEF2] truncate">
                        {item.title}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[12px] text-[#9CA3AF] group-hover:text-amber-300 shrink-0 whitespace-nowrap">
                        <span>{item.actionLabel}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}

            {micError && (
              <div
                role="status"
                className="mt-4 w-full max-w-[660px] px-4 py-2.5 rounded-xl bg-[#13161D] border border-amber-500/30 text-[13px] text-amber-200/90 text-center"
              >
                {micError}
              </div>
            )}
          </div>
        </section>

        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 pb-16 flex flex-col items-center">
          {/* Compact Search Bar Style & Weapon Switcher */}
          <section
            aria-label="Duel style and audio controls"
            className="w-full max-w-[660px] flex flex-col gap-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-4 border-t border-white/[0.08]">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#111318] border border-white/[0.08]">
                {(
                  [
                    { id: 'arcade-combat', label: 'Combat FX' },
                    { id: 'voice-demo', label: 'Squad Comms' },
                    { id: 'mic', label: 'Live Mic' },
                    { id: 'idle', label: 'Standby' },
                  ] as Array<{ id: AudioSourceMode; label: string }>
                ).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => selectMode(option.id)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      sourceMode === option.id
                        ? 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                        : 'text-[#9CA3AF] hover:text-[#ECEEF2] border border-transparent'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#111318] border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => handleVariantSwitch('game-view')}
                  className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    viewMode === 'game-view'
                      ? 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                      : 'text-[#9CA3AF] hover:text-[#ECEEF2] border border-transparent'
                  }`}
                >
                  Game View Bar
                </button>
                <button
                  type="button"
                  onClick={() => handleVariantSwitch('compact')}
                  className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    viewMode === 'compact'
                      ? 'bg-[#1E222B] text-white'
                      : 'text-[#9CA3AF] hover:text-[#ECEEF2]'
                  }`}
                >
                  Compact
                </button>
                <button
                  type="button"
                  onClick={() => handleVariantSwitch('agent')}
                  className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    viewMode === 'agent'
                      ? 'bg-[#1E222B] text-white'
                      : 'text-[#9CA3AF] hover:text-[#ECEEF2]'
                  }`}
                >
                  Command
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="text-[12px] text-[#7B8190]">Weapon</span>
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#111318] border border-white/[0.08]">
                {(
                  [
                    { id: 'rifle-duel', label: 'Rifle' },
                    { id: 'western-showdown', label: 'Revolver' },
                    { id: 'sniper-overwatch', label: 'Laser Sniper' },
                    { id: 'plasma-hangar', label: 'Plasma' },
                    { id: 'rocket-arena', label: 'Rockets' },
                    { id: 'flamethrower-pit', label: 'Flamethrower' },
                  ] as Array<{ id: WaveformVariation; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setVariation(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      variation === item.id
                        ? 'bg-[#1E222B] text-white'
                        : 'text-[#9CA3AF] hover:text-[#ECEEF2]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Interactive Gallery of 14 3D Corner-to-Corner Shooting Variations */}
          <WaveformGallery
            selectedVariation={variation}
            isGlobalListening={isListening}
            intensity={intensity}
            speed={speed}
            onIntensityChange={setIntensity}
            onSpeedChange={setSpeed}
            sampleSpectrum={sampleSpectrum}
            onSelectVariation={handleSelectGalleryVariation}
            onToggleCardMic={handleToggleGalleryMic}
          />
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.07] py-6 px-5 sm:px-8">
        <div className="max-w-[1180px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#7B8190]">
          <span className="font-medium text-[#9CA3AF]">StrikeHub</span>
          <div className="flex items-center gap-5">
            <a href="#arena-search" className="hover:text-[#ECEEF2] transition-colors">
              Search Bar
            </a>
            <a href="#duels" className="hover:text-[#ECEEF2] transition-colors">
              Weapon Variations
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
