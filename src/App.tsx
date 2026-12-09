import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Clock,
  Crosshair,
  Flame,
  Gamepad2,
  Play,
  RotateCcw,
  Shield,
} from 'lucide-react';
import { AudioSearchBar, BarVariant } from './components/AudioSearchBar';
import { WaveformVariation } from './components/DotMatrixWaveform';
import { GalleryVariationItem, WaveformGallery } from './components/WaveformGallery';
import {
  APP_CATALOG,
  AppCatalogItem,
  FEATURED_GAME_ARENAS,
  FeaturedGameArenaItem,
  filterCatalog,
  HERO_GAMING_IMAGE,
  SearchScope,
  VOICE_PRESET_PROMPTS,
} from './data/appCatalog';
import { AudioSourceMode, useVoiceAudio } from './hooks/useVoiceAudio';

export default function App() {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('Arena');
  const [variant, setVariant] = useState<BarVariant>('compact');
  const [variation, setVariation] = useState<WaveformVariation>('rifle-duel');
  const [intensity, setIntensity] = useState<number>(1.0);
  const [speed, setSpeed] = useState<number>(1.1);
  const [activeAction, setActiveAction] = useState<AppCatalogItem | null>(null);
  const [activeArenaId, setActiveArenaId] = useState<string>('shadow-protocol');
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number | null>(null);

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

  // Live countdown when user launches a ranked match or scrimmage clock
  useEffect(() => {
    if (timerSecondsLeft === null || timerSecondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setTimerSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerSecondsLeft]);

  const results = useMemo(() => filterCatalog(query, scope), [query, scope]);

  const handleMicClick = async () => {
    await toggleListening();
  };

  const handleClearOrStop = () => {
    if (query.trim().length > 0) {
      setQuery('');
      setActiveAction(null);
      return;
    }
    toggleListening();
  };

  const handleVariantSwitch = (nextVariant: BarVariant) => {
    setVariant(nextVariant);
    if (nextVariant === 'agent' && query.trim() === '') {
      setQuery('Launch Tactical Rifle Standoff 1v1 arena');
      setScope('Arena');
      if (!isListening) {
        selectMode('arcade-combat');
      }
    } else if (
      nextVariant === 'compact' &&
      query === 'Launch Tactical Rifle Standoff 1v1 arena'
    ) {
      setQuery('');
    }
  };

  const handleSelectPreset = (
    presetQuery: string,
    presetScope: SearchScope,
    presetVariation?: WaveformVariation
  ) => {
    setQuery(presetQuery);
    setScope(presetScope);
    setVariant('agent');
    if (presetVariation) {
      setVariation(presetVariation);
    }
    if (!isListening) {
      selectMode('arcade-combat');
    }
  };

  const handleExecuteItem = (item: AppCatalogItem) => {
    setActiveAction(item);
    if (item.recommendedVariation) {
      setVariation(item.recommendedVariation);
    }
    if (item.id === 'timer-10m') {
      setTimerSecondsLeft(600);
    } else if (item.id === 'timer-pomodoro') {
      setTimerSecondsLeft(1500);
    } else {
      setTimerSecondsLeft(null);
    }
    if (!isListening) {
      selectMode('arcade-combat');
    }
  };

  const handleDeployArena = async (arena: FeaturedGameArenaItem) => {
    setActiveArenaId(arena.id);
    setVariation(arena.variation);
    setVariant('agent');
    setScope('Arena');
    setQuery(arena.voicePrompt);
    const matchingItem =
      APP_CATALOG.find((entry) => entry.recommendedVariation === arena.variation) ?? null;
    setActiveAction(matchingItem);
    setTimerSecondsLeft(null);
    await selectMode('arcade-combat');
  };

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleSelectGalleryVariation = (item: GalleryVariationItem) => {
    setVariation(item.id);
    setVariant(item.layout);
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
              Arena Bar
            </a>
            <a
              href="#game-index"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Game Search
            </a>
            <a
              href="#maps"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Arenas
            </a>
            <a
              href="#duels"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Duel Variations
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
        {/* Hero Arena Stage + Tactical Voice Search Focal Anchor */}
        <section
          id="arena-search"
          aria-label="Gaming arena voice search"
          className="relative overflow-hidden"
        >
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
            <img
              src={HERO_GAMING_IMAGE}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#08090C]/70 via-[#08090C]/80 to-[#08090C]" />
          </div>

          <div className="relative max-w-[1180px] mx-auto px-5 sm:px-8 pt-12 pb-10 flex flex-col items-center">
            <div className="text-center max-w-2xl mb-8">
              <p className="text-[13px] font-medium text-[#9CA3AF] tracking-wide mb-2">
                Tactical Game Search · Left vs Right Corner Duel Visualizer
              </p>
              <h1
                className="text-[38px] sm:text-[52px] font-bold tracking-tight text-[#F3F4F6] leading-[1.04]"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                Command the Arena, Fire on Hover
              </h1>
              <p className="mt-3 text-[15px] text-[#B6BCC8] leading-relaxed max-w-xl mx-auto">
                Move your cursor across the left and right corners of the search bar to trigger live gunfire between the two corner fighters—one shoots, one falls.
              </p>
            </div>

            <AudioSearchBar
              query={query}
              onQueryChange={setQuery}
              scope={scope}
              onScopeChange={setScope}
              variant={variant}
              onVariantChange={handleVariantSwitch}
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

            {micError && (
              <div
                role="status"
                className="mt-4 w-full max-w-[620px] px-4 py-2.5 rounded-xl bg-[#13161D] border border-amber-500/30 text-[13px] text-amber-200/90 text-center"
              >
                {micError}
              </div>
            )}
          </div>
        </section>

        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 pb-16 flex flex-col items-center">
          {/* Interactive Audio, Combat Mode & Corner Duel Controls */}
          <section
            aria-label="Combat audio and duel style controls"
            className="w-full max-w-[620px] flex flex-col gap-3"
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
                  onClick={() => handleVariantSwitch('compact')}
                  className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    variant === 'compact'
                      ? 'bg-[#1E222B] text-white'
                      : 'text-[#9CA3AF] hover:text-[#ECEEF2]'
                  }`}
                >
                  Quick Search
                </button>
                <button
                  type="button"
                  onClick={() => handleVariantSwitch('agent')}
                  className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    variant === 'agent'
                      ? 'bg-[#1E222B] text-white'
                      : 'text-[#9CA3AF] hover:text-[#ECEEF2]'
                  }`}
                >
                  Arena Command
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="text-[12px] text-[#7B8190]">Corner duel</span>
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#111318] border border-white/[0.08]">
                {(
                  [
                    { id: 'rifle-duel', label: 'Rifle' },
                    { id: 'western-showdown', label: 'Revolver' },
                    { id: 'sniper-overwatch', label: 'Laser Sniper' },
                    { id: 'plasma-hangar', label: 'Plasma' },
                    { id: 'rocket-arena', label: 'Rockets' },
                    { id: 'flamethrower-pit', label: 'Pyro' },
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

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] text-[#7B8190] mr-1">Try voice command:</span>
              {VOICE_PRESET_PROMPTS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.query, preset.scope, preset.variation)}
                  className="px-3 py-1.5 rounded-lg bg-[#111318] hover:bg-[#191D26] border border-white/[0.08] text-[12px] text-[#D1D5DB] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </section>

          {/* Active Match Countdown / Loadout Action Banner */}
          {activeAction && (
            <section
              aria-label="Active gaming action"
              className="mt-6 w-full max-w-[620px] rounded-2xl bg-[#111318] border border-amber-400/30 px-5 py-4 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-white truncate">
                  {activeAction.title}
                </div>
                <div className="text-[12px] text-[#9CA3AF] mt-0.5 truncate">
                  {timerSecondsLeft !== null
                    ? `Match timer active · ${formatCountdown(timerSecondsLeft)}`
                    : activeAction.subtitle}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {timerSecondsLeft !== null ? (
                  <span className="font-mono tabular-nums text-[15px] font-medium text-amber-300 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-400/25">
                    {formatCountdown(timerSecondsLeft)}
                  </span>
                ) : (
                  activeAction.specHighlight && (
                    <span className="font-mono tabular-nums text-[13px] font-medium text-sky-300">
                      {activeAction.specHighlight}
                    </span>
                  )
                )}
                <button
                  type="button"
                  onClick={() => {
                    setActiveAction(null);
                    setTimerSecondsLeft(null);
                  }}
                  aria-label="Reset active action"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E222B] hover:bg-[#282D38] text-[12px] font-medium text-[#ECEEF2] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </section>
          )}

          {/* Filtered Games, Match Timers & Loadout Search Results */}
          <section id="game-index" aria-label="Game search results" className="mt-8 w-full max-w-[620px]">
            <div className="flex items-center justify-between mb-3 px-1">
              <h2 className="text-[13px] font-medium text-[#9CA3AF]">
                {query.trim() ? `Matching entries in ${scope}` : `Arena quick index · ${scope}`}
              </h2>
              <span className="text-[12px] font-mono tabular-nums text-[#7B8190]">
                {results.length} {results.length === 1 ? 'result' : 'results'}
              </span>
            </div>

            {results.length === 0 ? (
              <div className="rounded-2xl bg-[#111318] border border-white/[0.08] px-5 py-8 text-center">
                <p className="text-[14px] text-[#9CA3AF]">
                  No games or loadouts matched “{query}” in {scope}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setScope('Arena');
                  }}
                  className="mt-3 px-4 py-2 rounded-lg bg-[#1E222B] hover:bg-[#282D38] text-[12px] font-medium text-white transition-colors cursor-pointer"
                >
                  Reset Search
                </button>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.07] rounded-2xl bg-[#111318] border border-white/[0.08] overflow-hidden">
                {results.map((item) => {
                  const Icon =
                    item.category === 'Timers'
                      ? Clock
                      : item.category === 'Loadouts'
                        ? Shield
                        : item.id === 'game-rocket'
                          ? Flame
                          : item.id === 'game-western'
                            ? Crosshair
                            : Gamepad2;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleExecuteItem(item)}
                      className="w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.04] transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#181B23] border border-white/[0.07] flex items-center justify-center text-[#9CA3AF] group-hover:text-amber-300 transition-colors shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[14px] font-medium text-[#ECEEF2] truncate">
                            {item.title}
                          </div>
                          <div className="text-[12px] text-[#7B8190] truncate mt-0.5">
                            {item.subtitle}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[12px] font-medium text-[#9CA3AF] group-hover:text-white transition-colors whitespace-nowrap">
                          {item.actionLabel}
                        </span>
                        {item.category === 'Games' ? (
                          <Play className="w-3.5 h-3.5 text-[#7B8190] group-hover:text-amber-300 transition-colors" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#7B8190] group-hover:text-amber-300 transition-colors" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Featured Gaming Arenas */}
          <section
            id="maps"
            aria-label="Featured gaming arenas"
            className="mt-16 w-full pt-10 border-t border-white/[0.08]"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
              <div>
                <h2
                  className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[#F3F4F6]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Featured 1v1 Duel Arenas
                </h2>
                <p className="mt-1 text-[14px] text-[#9CA3AF]">
                  Select any arena map to load its corner-to-corner combat duel directly into the search bar above.
                </p>
              </div>
              <span className="text-[12px] font-mono tabular-nums text-[#7B8190]">
                4 Live Maps
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {FEATURED_GAME_ARENAS.map((arena) => {
                const isSelectedArena =
                  activeArenaId === arena.id && variation === arena.variation;
                return (
                  <article
                    key={arena.id}
                    className={`group rounded-2xl bg-[#111318] border overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 ${
                      isSelectedArena
                        ? 'border-amber-400/50'
                        : 'border-white/[0.08] hover:border-amber-300/30'
                    }`}
                  >
                    <div>
                      <div className="relative aspect-video bg-[#090B0F] overflow-hidden">
                        <img
                          src={arena.image}
                          alt={arena.imageAlt}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#111318] via-transparent to-transparent opacity-80" />
                      </div>

                      <div className="px-4 pt-3 pb-4">
                        <div className="text-[12px] text-[#9CA3AF] truncate">
                          {arena.genre} · {arena.mapName}
                        </div>
                        <h3 className="mt-1 text-[16px] font-semibold text-[#F3F4F6] truncate">
                          {arena.title}
                        </h3>

                        <div className="mt-3 pt-3 border-t border-white/[0.07] grid grid-cols-3 gap-2 text-[12px]">
                          <div>
                            <div className="text-[#7B8190] text-[11px]">Format</div>
                            <div className="font-mono tabular-nums text-[#ECEEF2] mt-0.5 truncate">
                              {arena.players}
                            </div>
                          </div>
                          <div>
                            <div className="text-[#7B8190] text-[11px]">Tick</div>
                            <div className="font-mono tabular-nums text-[#ECEEF2] mt-0.5">
                              {arena.tickRate}
                            </div>
                          </div>
                          <div>
                            <div className="text-[#7B8190] text-[11px]">Mode</div>
                            <div className="font-mono tabular-nums text-[#ECEEF2] mt-0.5 truncate">
                              {arena.mode}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-4 pb-4">
                      <button
                        type="button"
                        onClick={() => handleDeployArena(arena)}
                        className={`w-full py-2 px-4 rounded-xl text-[12px] font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                          isSelectedArena
                            ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                            : 'bg-[#191D26] hover:bg-[#232834] text-[#ECEEF2] border border-white/[0.08]'
                        }`}
                      >
                        <Crosshair className="w-3.5 h-3.5" />
                        <span>{arena.variationLabel}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Interactive Gallery of 14 Corner-to-Corner Shooting Duel Variations */}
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
          <span className="font-medium text-[#9CA3AF]">StrikeHub Tactical Search</span>
          <div className="flex items-center gap-5">
            <a href="#arena-search" className="hover:text-[#ECEEF2] transition-colors">
              Arena Bar
            </a>
            <a href="#maps" className="hover:text-[#ECEEF2] transition-colors">
              Arenas
            </a>
            <a href="#duels" className="hover:text-[#ECEEF2] transition-colors">
              Duel Variations
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
