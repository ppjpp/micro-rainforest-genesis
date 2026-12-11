/**
 * Deep Moody Tropical Rainforest Hi-Bit HD-2D Pixel Palette & World Constants (640x380).
 * Cool teal/plum crevices contrast against warm sunlit lichen, moss tips, and vivid orchids.
 */
export const WORLD_W = 640;
export const WORLD_H = 380;
export const WATER_Y = 252;
export const TANK_BOTTOM_Y = 372;

export type LightingPreset = 'day' | 'dusk' | 'night';
export type LightingMode = LightingPreset | 'auto';

/**
 * Resolves real-world local clock time to a lighting preset:
 * - 05:30 - 06:59 (晨曦) & 17:30 - 19:29 (暮色) -> 'dusk'
 * - 07:00 - 17:29 (日光) -> 'day'
 * - 19:30 - 05:29 (萤夜) -> 'night'
 */
export function resolveAutoLightingPreset(date: Date = new Date()): LightingPreset {
  const mins = date.getHours() * 60 + date.getMinutes();
  if (mins >= 420 && mins < 1050) {
    return 'day';
  }
  if ((mins >= 330 && mins < 420) || (mins >= 1050 && mins < 1170)) {
    return 'dusk';
  }
  return 'night';
}

/**
 * Resolves in-game simulated day progress (fractional part of simDay, 0..1)
 * to a natural rainforest diurnal cycle (1 full game day = 3 real minutes):
 * - 0.00 - 0.08 (晨曦) -> 'dusk'
 * - 0.08 - 0.54 (日光) -> 'day'
 * - 0.54 - 0.66 (暮色) -> 'dusk'
 * - 0.66 - 1.00 (萤夜) -> 'night'
 */
export function resolveGameDayLightingPreset(simDay: number): LightingPreset {
  const safeDay = Number.isFinite(simDay) ? simDay : 0;
  const phase = ((safeDay % 1) + 1) % 1;
  if (phase >= 0.08 && phase < 0.54) {
    return 'day';
  }
  if (phase < 0.08 || (phase >= 0.54 && phase < 0.66)) {
    return 'dusk';
  }
  return 'night';
}

export const PALETTE = {
  bg: {
    void: '#040a0b',
    deep: '#091516',
    mid: '#102421',
    farLeaf: '#163129',
    litCanopy: '#204538',
    mist: '#294c44',
  },
  rock: {
    crevice: '#0a1015',
    wetDark: '#142028',
    mid: '#233642',
    slate: '#36505e',
    lit: '#577782',
    rim: '#82a7ad',
  },
  seepage: {
    wet: '#0d1d1c',
    mossy: '#142b24',
  },
  wood: {
    deep: '#140c0a',
    wet: '#261812',
    mid: '#40281b',
    warm: '#614029',
    lit: '#8a6240',
  },
  moss: {
    shadow: '#0c2418',
    dark: '#164125',
    mid: '#296933',
    bright: '#4c9642',
    tip: '#82c451',
    dew: '#bde67a',
  },
  orchid: {
    shadow: '#5c2845',
    mid: '#b85680',
    rose: '#e8a5be',
    ivory: '#f7eff3',
    gold: '#f5cf5b',
  },
  fittonia: {
    dark: '#143322',
    mid: '#235234',
    veinPink: '#d996a8',
    veinMint: '#c2e0cc',
  },
  ruby: {
    deep: '#3d0e1a',
    dark: '#6e192d',
    mid: '#a82c42',
    bright: '#dc4b5c',
    glow: '#ff828c',
  },
  sand: {
    dark: '#40392c',
    mid: '#584e3d',
    lit: '#746750',
    pebble: '#91836a',
  },
  soil: {
    dark: '#130e0b',
    mid: '#211914',
    pellet: '#32261e',
  },
  pebble: {
    gap: '#16110e',
    dark: '#2a221d',
    mid: '#3d322b',
    warm: '#52453b',
    lit: '#6b5a4d',
    slate: '#3b4447',
  },
  water: {
    tint: '#0c3335',
    deep: '#071f24',
    caustic: '#64f0da',
    foam: '#d8fcf5',
    meniscus: '#a8ede2',
  },
  bio: {
    cyanCore: '#b8fff6',
    cyanMid: '#48f0d8',
    cyanDeep: '#159c8e',
    amberCore: '#fff3b0',
    amberMid: '#ffae42',
    amberDeep: '#c76114',
    goldVein: '#ffe47a',
  },
  foliage: {
    shadow: '#081c14',
    dark: '#123824',
    mid: '#1f5934',
    bright: '#398544',
    lit: '#6bb856',
    rim: '#a5e070',
  },
  seiryu: {
    crevice: '#0c161f',
    dark: '#1e3140',
    mid: '#385466',
    lit: '#618294',
    rim: '#92b4c2',
    quartz: '#d2e4ea',
  },
  lava: {
    crevice: '#090708',
    dark: '#1c1517',
    mid: '#332527',
    warm: '#523834',
    lit: '#785249',
    ember: '#a8694f',
  },
  pitcher: {
    shadow: '#1c2b14',
    body: '#4b7a2f',
    spot: '#8f2937',
    lip: '#d94858',
    honey: '#f5cb5c',
  },
  morpho: {
    edge: '#071329',
    deep: '#1246b8',
    bright: '#2cb5ff',
    glint: '#9ef2ff',
    white: '#f2fcff',
  },
  carpet: {
    dark: '#144722',
    mid: '#267534',
    bright: '#4ea845',
    tip: '#8ee05e',
  },
  mist: {
    soft: 'rgba(196, 240, 232, 0.16)',
    bright: 'rgba(226, 252, 246, 0.34)',
  },
} as const;
