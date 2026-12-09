import heroArenaImg from '../assets/images/hero_gaming_arena_1796820128215.jpg';
import westernDuelImg from '../assets/images/game_western_duel_1796820128810.jpg';
import tacticalSpecOpsImg from '../assets/images/game_tactical_specops_1796820129745.jpg';
import scifiRailgunImg from '../assets/images/game_scifi_railgun_1796820130375.jpg';
import type { WaveformVariation } from '../components/DotMatrixWaveform';

export type SearchScope = 'Arena' | 'Games' | 'Timers' | 'Loadouts';

export interface AppCatalogItem {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<SearchScope, 'Arena'>;
  keywords: string[];
  actionLabel: string;
  recommendedVariation?: WaveformVariation;
  specHighlight?: string;
}

export interface FeaturedGameArenaItem {
  id: string;
  title: string;
  genre: string;
  mapName: string;
  players: string;
  tickRate: string;
  mode: string;
  image: string;
  imageAlt: string;
  variation: WaveformVariation;
  variationLabel: string;
  voicePrompt: string;
}

export const HERO_GAMING_IMAGE = heroArenaImg;

export const FEATURED_GAME_ARENAS: FeaturedGameArenaItem[] = [
  {
    id: 'shadow-protocol',
    title: 'Shadow Protocol Arena',
    genre: 'Competitive FPS',
    mapName: 'Obsidian Stadium',
    players: '1v1 Duel',
    tickRate: '128 Hz',
    mode: 'Elimination',
    image: heroArenaImg,
    imageAlt: 'Dark tactical esports duel arena interior with concrete cover barriers and warm spotlights',
    variation: 'rifle-duel',
    variationLabel: 'Play Rifle Duel',
    voicePrompt: 'Launch Tactical Rifle Standoff 1v1 arena',
  },
  {
    id: 'high-noon',
    title: 'High Noon Showdown',
    genre: 'Frontier Action',
    mapName: 'Redrock Street',
    players: '1v1 Quickdraw',
    tickRate: '90 Hz',
    mode: 'Sudden Death',
    image: westernDuelImg,
    imageAlt: 'Twilight frontier town street standoff with two silhouetted duelists facing off',
    variation: 'western-showdown',
    variationLabel: 'Play Quickdraw',
    voicePrompt: 'Open Western Revolver Showdown duel mode',
  },
  {
    id: 'night-ops-roof',
    title: 'Night-Ops Rooftop',
    genre: 'Tactical Stealth',
    mapName: 'Sector 7 Helipad',
    players: '1v1 Spec-Ops',
    tickRate: '128 Hz',
    mode: 'Laser Tag',
    image: tacticalSpecOpsImg,
    imageAlt: 'Dark concrete rooftop combat arena in rain under sodium floodlights with laser sight beam',
    variation: 'sniper-overwatch',
    variationLabel: 'Play Sniper Duel',
    voicePrompt: 'Inspect Night-Ops laser sniper duel loadout',
  },
  {
    id: 'orbital-hangar',
    title: 'Orbital Hangar Bay',
    genre: 'Sci-Fi Arena',
    mapName: 'Vanguard Deck',
    players: '1v1 Plasma',
    tickRate: '120 Hz',
    mode: 'Shield Break',
    image: scifiRailgunImg,
    imageAlt: 'Dark titanium orbital hangar arena with glowing amber and blue energy shield pylons',
    variation: 'plasma-hangar',
    variationLabel: 'Play Plasma Clash',
    voicePrompt: 'Start Orbital Plasma Rifle arena skirmish',
  },
];

export const VOICE_PRESET_PROMPTS: Array<{
  id: string;
  label: string;
  query: string;
  scope: SearchScope;
  variation?: WaveformVariation;
}> = [
  {
    id: 'rifle-standoff',
    label: 'Rifle Duel',
    query: 'Launch Tactical Rifle Standoff 1v1 arena',
    scope: 'Games',
    variation: 'rifle-duel',
  },
  {
    id: 'western-duel',
    label: 'High Noon Duel',
    query: 'Open Western Revolver Showdown duel mode',
    scope: 'Games',
    variation: 'western-showdown',
  },
  {
    id: 'round-timer',
    label: 'Match Timer',
    query: 'Start a 10 minute ranked match countdown timer',
    scope: 'Timers',
    variation: 'smg-crossfire',
  },
  {
    id: 'railgun-loadout',
    label: 'Railgun Loadout',
    query: 'Equip Orbital Railgun piercing beam loadout',
    scope: 'Loadouts',
    variation: 'railgun-pierce',
  },
];

export const APP_CATALOG: AppCatalogItem[] = [
  {
    id: 'timer-10m',
    title: '10:00 Ranked Match Timer',
    subtitle: 'Timers · Competitive round clock with overtime warning',
    category: 'Timers',
    keywords: ['start', '10', 'ten', 'minute', 'ranked', 'match', 'countdown', 'timer', 'round'],
    actionLabel: 'Start Match',
    recommendedVariation: 'smg-crossfire',
    specHighlight: '10:00 Round',
  },
  {
    id: 'timer-pomodoro',
    title: '25:00 Tournament Scrim Clock',
    subtitle: 'Timers · Full best-of-five arena scrimmage interval',
    category: 'Timers',
    keywords: ['tournament', 'scrim', 'clock', '25', 'best', 'timer', 'esports'],
    actionLabel: 'Start Scrim',
    recommendedVariation: 'shield-breaker',
    specHighlight: '25:00 Scrim',
  },
  {
    id: 'game-rifle-duel',
    title: 'Shadow Protocol — Tactical Rifle Duel',
    subtitle: 'Games · Left vs Right corner operators · High-velocity tracers',
    category: 'Games',
    keywords: ['launch', 'tactical', 'rifle', 'standoff', '1v1', 'arena', 'shadow', 'shoot'],
    actionLabel: 'Enter Duel',
    recommendedVariation: 'rifle-duel',
    specHighlight: '128 Hz Server',
  },
  {
    id: 'game-western',
    title: 'High Noon — Western Revolver Showdown',
    subtitle: 'Games · Quickdraw frontier duelists · One-shot knockout',
    category: 'Games',
    keywords: ['open', 'western', 'revolver', 'showdown', 'duel', 'mode', 'cowboy'],
    actionLabel: 'Quickdraw',
    recommendedVariation: 'western-showdown',
    specHighlight: 'Sudden Death',
  },
  {
    id: 'game-plasma',
    title: 'Orbital Hangar — Plasma Rifle Clash',
    subtitle: 'Games · Energy bolt crossfire & kinetic shield impact rings',
    category: 'Games',
    keywords: ['start', 'orbital', 'plasma', 'rifle', 'arena', 'skirmish', 'scifi'],
    actionLabel: 'Launch Clash',
    recommendedVariation: 'plasma-hangar',
    specHighlight: 'Plasma Spec',
  },
  {
    id: 'game-rocket',
    title: 'Blast Zone — Corner Rocket Arena',
    subtitle: 'Games · Smoke-trailing rockets & explosive knockback blasts',
    category: 'Games',
    keywords: ['rocket', 'blast', 'explosion', 'arena', 'heavy', 'launcher'],
    actionLabel: 'Deploy Rockets',
    recommendedVariation: 'rocket-arena',
    specHighlight: 'Splash Blast',
  },
  {
    id: 'loadout-sniper',
    title: 'Night-Ops Laser Sniper Loadout',
    subtitle: 'Loadouts · Crimson target laser lock & suppressed armor-piercing round',
    category: 'Loadouts',
    keywords: ['inspect', 'night-ops', 'laser', 'sniper', 'duel', 'loadout', 'stealth'],
    actionLabel: 'Equip Loadout',
    recommendedVariation: 'sniper-overwatch',
    specHighlight: '1-Tap Lock',
  },
  {
    id: 'loadout-railgun',
    title: 'Orbital Railgun Piercing Coil Setup',
    subtitle: 'Loadouts · Instantaneous magnetic beam with gold ionization wake',
    category: 'Loadouts',
    keywords: ['equip', 'orbital', 'railgun', 'piercing', 'beam', 'loadout', 'coil'],
    actionLabel: 'Equip Railgun',
    recommendedVariation: 'railgun-pierce',
    specHighlight: '9.4 kV Beam',
  },
];

export function filterCatalog(query: string, scope: SearchScope): AppCatalogItem[] {
  const trimmed = query.trim().toLowerCase();
  const scoped =
    scope === 'Arena'
      ? APP_CATALOG
      : APP_CATALOG.filter((item) => item.category === scope);

  if (!trimmed) {
    return scoped.slice(0, 4);
  }

  const tokens = trimmed.split(/\s+/).filter((t) => t.length > 1);
  const scored = scoped
    .map((item) => {
      const haystack = `${item.title} ${item.subtitle} ${item.keywords.join(' ')}`.toLowerCase();
      let score = 0;
      if (haystack.includes(trimmed)) score += 5;
      for (const token of tokens) {
        if (haystack.includes(token)) score += 2;
      }
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((entry) => entry.item);
}
