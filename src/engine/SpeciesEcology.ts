export const ECO_DAY_SEC = 180;
export const SATIETY_HUNGRY_THRESHOLD = 30;
export const SATIETY_COMFORT_THRESHOLD = 70;
export const SATIETY_FULL_THRESHOLD = 90;
export const SATIETY_SELF_SUSTAIN_FLOOR = 40;
export const SATIETY_OFFLINE_FLOOR = 30;

export const FEED_REQUIRED_DECAY_PER_DAY = 24;
export const SELF_SUSTAIN_DECAY_PER_DAY = 18;
export const PELLET_SATIETY_GAIN = 38;
export const FLY_SATIETY_GAIN = 45;
export const STARVATION_CASUALTY_SEC = ECO_DAY_SEC;
export const HUNGRY_ROLE_EFFICIENCY = 0.35;
export const HUNGRY_SPEED_MULTIPLIER = 0.55;

export const FEED_REQUIRED_SPECIES: readonly string[] = [
  'tetra',
  'vampire_crab',
  'cobalt_frog',
  'golden_frog',
  'fire_newt',
  'day_gecko',
];

export const SELF_SUSTAINING_SPECIES: readonly string[] = [
  'shrimp',
  'snail',
  'stiphodon_goby',
  'glow_limpet',
  'tree_snail',
];

export interface SpeciesEcologyState {
  satietyBySpecies: Record<string, number>;
  starveSecBySpecies: Record<string, number>;
  totalStarvationCasualties: number;
}

export interface SpeciesRoleMetrics {
  shrimpEff: number;
  snailEff: number;
  gobyEff: number;
  limpetEff: number;
  crabEff: number;
  newtEff: number;
  frogEff: number;
  geckoEff: number;
  treeSnailEff: number;
  tetraEff: number;
  shrimpGreenWaterClearRate: number;
  snailGreenWaterClearRate: number;
  limpetAlgaeClearRate: number;
  gobyAlgaeClearRate: number;
  gobyAnaerobicClearRate: number;
  crabMoldMultiplier: number;
  crabDecayNh3Multiplier: number;
  newtPlanariaClearRate: number;
  frogFloraBonus: number;
  tetraDoBonusPerSec: number;
  hungrySpeciesIds: string[];
  hasHungrySpecies: boolean;
}

export interface SpeciesEcologyStepInput {
  counts: Record<string, number>;
  algaePct: number;
  greenWater: number;
  decayingPellets: number;
  woodBiofilm?: number;
  dryLeafCount?: number;
  sanctuaryLock: boolean;
  graceProtected?: boolean;
}

export interface SpeciesEcologyStepResult {
  nextState: SpeciesEcologyState;
  roles: SpeciesRoleMetrics;
  starvedSpeciesId: string | null;
  statusNote: string | null;
}

export interface SpeciesRoleInfo {
  roleLabel: string;
  dietLabel: string;
  isFeedRequired: boolean;
}

const DIMINISHING_WEIGHTS: readonly number[] = [1.0, 0.8, 0.55, 0.3, 0.15];

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

export function isFeedRequiredSpecies(speciesId: string): boolean {
  return FEED_REQUIRED_SPECIES.indexOf(speciesId) !== -1;
}

export function isSelfSustainingSpecies(speciesId: string): boolean {
  return SELF_SUSTAINING_SPECIES.indexOf(speciesId) !== -1;
}

/**
 * Diminishing ecological contribution weight E(n) = sum(w_k), capped at 3.0.
 * w = [1.0, 0.8, 0.55, 0.3, 0.15, 0.1, 0.1, ...]
 */
export function computeDiminishingWeight(count: number): number {
  const n = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  if (n === 0) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += i < DIMINISHING_WEIGHTS.length ? DIMINISHING_WEIGHTS[i] : 0.1;
  }
  return Math.min(3.0, Math.round(sum * 1000) / 1000);
}

export function createSpeciesEcologyState(
  initialSpecies: readonly string[] = [],
  initialSatiety = 82
): SpeciesEcologyState {
  const sat = clamp(initialSatiety, 0, 100);
  const satietyBySpecies: Record<string, number> = {};
  const starveSecBySpecies: Record<string, number> = {};
  for (let i = 0; i < initialSpecies.length; i++) {
    const id = initialSpecies[i];
    if (!id) continue;
    satietyBySpecies[id] = sat;
    starveSecBySpecies[id] = 0;
  }
  return {
    satietyBySpecies,
    starveSecBySpecies,
    totalStarvationCasualties: 0,
  };
}

export function getSpeciesSatiety(state: SpeciesEcologyState, speciesId: string): number {
  const v = state.satietyBySpecies[speciesId];
  return Number.isFinite(v) ? clamp(v, 0, 100) : 82;
}

export function getSpeciesRoleEfficiency(state: SpeciesEcologyState, speciesId: string): number {
  const sat = getSpeciesSatiety(state, speciesId);
  if (sat <= SATIETY_HUNGRY_THRESHOLD) return HUNGRY_ROLE_EFFICIENCY;
  if (sat >= 50) return 1.0;
  const t = (sat - SATIETY_HUNGRY_THRESHOLD) / (50 - SATIETY_HUNGRY_THRESHOLD);
  return Math.round((HUNGRY_ROLE_EFFICIENCY + t * (1.0 - HUNGRY_ROLE_EFFICIENCY)) * 1000) / 1000;
}

export function getSpeciesSpeedMultiplier(state: SpeciesEcologyState, speciesId: string): number {
  return getSpeciesSatiety(state, speciesId) < SATIETY_HUNGRY_THRESHOLD
    ? HUNGRY_SPEED_MULTIPLIER
    : 1.0;
}

/**
 * Maps satiety (0-100) to food interest / appetite (0-1.2):
 * - >= 90 (full): 0 (ignores fresh food so slower critters get a chance)
 * - 70..90 (comfortably fed): linearly eases from 1.0 down to 0.25
 * - 30..70 (normal): 1.0
 * - < 30 (hungry): 1.2 (heightened foraging drive)
 */
export function getSpeciesFoodInterest(satiety: number): number {
  const sat = clamp(satiety, 0, 100);
  if (sat >= SATIETY_FULL_THRESHOLD) return 0;
  if (sat > SATIETY_COMFORT_THRESHOLD) {
    const t = (SATIETY_FULL_THRESHOLD - sat) / (SATIETY_FULL_THRESHOLD - SATIETY_COMFORT_THRESHOLD);
    return Math.round((0.25 + t * 0.75) * 1000) / 1000;
  }
  if (sat < SATIETY_HUNGRY_THRESHOLD) return 1.2;
  return 1.0;
}

export function getSpeciesAppetite(state: SpeciesEcologyState, speciesId: string): number {
  return getSpeciesFoodInterest(getSpeciesSatiety(state, speciesId));
}

export function feedSpeciesSatiety(
  state: SpeciesEcologyState,
  speciesId: string,
  foodType: 'pellet' | 'fly',
  speciesCount = 1
): SpeciesEcologyState {
  const baseGain = foodType === 'fly' ? FLY_SATIETY_GAIN : PELLET_SATIETY_GAIN;
  const effectiveCount = Math.max(1, Math.min(12, Math.round(Number.isFinite(speciesCount) ? speciesCount : 1)));
  const gain = baseGain / effectiveCount;
  const cur = getSpeciesSatiety(state, speciesId);
  const nextSat = clamp(cur + gain, 0, 100);
  return {
    satietyBySpecies: {
      ...state.satietyBySpecies,
      [speciesId]: Math.round(nextSat * 10) / 10,
    },
    starveSecBySpecies: {
      ...state.starveSecBySpecies,
      [speciesId]: 0,
    },
    totalStarvationCasualties: state.totalStarvationCasualties,
  };
}

export function resetSpeciesSatietyOnIntroduce(
  state: SpeciesEcologyState,
  speciesId: string,
  initialSatiety = 82
): SpeciesEcologyState {
  if (!speciesId) return state;
  const sat = clamp(initialSatiety, 0, 100);
  return {
    satietyBySpecies: {
      ...state.satietyBySpecies,
      [speciesId]: Math.round(sat * 10) / 10,
    },
    starveSecBySpecies: {
      ...state.starveSecBySpecies,
      [speciesId]: 0,
    },
    totalStarvationCasualties: state.totalStarvationCasualties,
  };
}

export function computeSpeciesRoles(
  state: SpeciesEcologyState,
  counts: Record<string, number>
): SpeciesRoleMetrics {
  const effFor = (id: string): number => {
    const c = counts[id] ?? 0;
    if (c <= 0) return 0;
    return Math.round(computeDiminishingWeight(c) * getSpeciesRoleEfficiency(state, id) * 1000) / 1000;
  };

  const shrimpEff = effFor('shrimp');
  const snailEff = effFor('snail');
  const gobyEff = effFor('stiphodon_goby');
  const limpetEff = effFor('glow_limpet');
  const crabEff = effFor('vampire_crab');
  const newtEff = effFor('fire_newt');
  const geckoEff = effFor('day_gecko');
  const treeSnailEff = effFor('tree_snail');
  const tetraEff = effFor('tetra');

  const cobaltCnt = Math.max(0, Math.floor(counts.cobalt_frog ?? 0));
  const goldenCnt = Math.max(0, Math.floor(counts.golden_frog ?? 0));
  const totalFrogs = cobaltCnt + goldenCnt;
  let frogEff = 0;
  if (totalFrogs > 0) {
    const weightedEff =
      (cobaltCnt * getSpeciesRoleEfficiency(state, 'cobalt_frog') +
        goldenCnt * getSpeciesRoleEfficiency(state, 'golden_frog')) /
      totalFrogs;
    frogEff = Math.round(computeDiminishingWeight(totalFrogs) * weightedEff * 1000) / 1000;
  }

  const hungrySpeciesIds: string[] = [];
  const allKeys = Object.keys(counts);
  for (let i = 0; i < allKeys.length; i++) {
    const id = allKeys[i];
    if ((counts[id] ?? 0) <= 0) continue;
    if (getSpeciesSatiety(state, id) < SATIETY_HUNGRY_THRESHOLD) {
      hungrySpeciesIds.push(id);
    }
  }

  return {
    shrimpEff,
    snailEff,
    gobyEff,
    limpetEff,
    crabEff,
    newtEff,
    frogEff,
    geckoEff,
    treeSnailEff,
    tetraEff,
    shrimpGreenWaterClearRate: 0.0012 * shrimpEff,
    snailGreenWaterClearRate: 0.0016 * snailEff,
    limpetAlgaeClearRate: 0.0018 * limpetEff,
    gobyAlgaeClearRate: 0.0014 * gobyEff,
    gobyAnaerobicClearRate: 0.002 * gobyEff,
    crabMoldMultiplier: Math.max(0.62, 1 - 0.22 * Math.min(1, crabEff / 2) - 0.12 * Math.min(1, treeSnailEff / 2)),
    crabDecayNh3Multiplier: 1 - 0.25 * Math.min(1, crabEff / 2),
    newtPlanariaClearRate: 0.0035 * newtEff,
    frogFloraBonus: 0.18 * Math.min(1, frogEff / 2) + 0.08 * Math.min(1, geckoEff / 1.5),
    tetraDoBonusPerSec: 0.006 * tetraEff,
    hungrySpeciesIds,
    hasHungrySpecies: hungrySpeciesIds.length > 0,
  };
}

export function stepSpeciesEcology(
  state: SpeciesEcologyState,
  input: SpeciesEcologyStepInput,
  rawDtSec: number
): SpeciesEcologyStepResult {
  const dt = clamp(rawDtSec, 0.01, 10);
  const nextSatiety: Record<string, number> = { ...state.satietyBySpecies };
  const nextStarve: Record<string, number> = { ...state.starveSecBySpecies };
  let totalCasualties = state.totalStarvationCasualties;
  let starvedSpeciesId: string | null = null;
  let statusNote: string | null = null;

  const hasNaturalForage =
    input.algaePct >= 8 ||
    input.greenWater > 0.04 ||
    input.decayingPellets > 0 ||
    (input.woodBiofilm ?? 0) > 0.02 ||
    (input.dryLeafCount ?? 0) > 0;

  const speciesIds = Object.keys(input.counts);
  for (let i = 0; i < speciesIds.length; i++) {
    const id = speciesIds[i];
    const cnt = Math.max(0, Math.floor(input.counts[id] ?? 0));
    if (cnt <= 0) {
      nextStarve[id] = 0;
      continue;
    }

    const prevSat = Number.isFinite(nextSatiety[id]) ? clamp(nextSatiety[id], 0, 100) : 82;
    const decayPerSec = isSelfSustainingSpecies(id)
      ? SELF_SUSTAIN_DECAY_PER_DAY / ECO_DAY_SEC
      : FEED_REQUIRED_DECAY_PER_DAY / ECO_DAY_SEC;

    let sat = Math.max(0, prevSat - decayPerSec * dt);
    if (isSelfSustainingSpecies(id) && (hasNaturalForage || id === 'tree_snail')) {
      sat = Math.max(SATIETY_SELF_SUSTAIN_FLOOR, sat);
    }
    sat = Math.round(sat * 100) / 100;
    nextSatiety[id] = sat;

    if (!input.sanctuaryLock && !input.graceProtected && sat <= 0) {
      const prevSec = Number.isFinite(nextStarve[id]) ? nextStarve[id] : 0;
      const curSec = prevSec + dt;
      if (curSec >= STARVATION_CASUALTY_SEC && !starvedSpeciesId) {
        starvedSpeciesId = id;
        nextStarve[id] = 0;
        totalCasualties += 1;
        statusNote = '🍃 有 1 只生灵因长期未投喂体力耗尽回归自然，已开启 1 日防团灭缓冲';
      } else {
        nextStarve[id] = Math.round(curSec * 10) / 10;
      }
    } else {
      nextStarve[id] = 0;
    }
  }

  const nextState: SpeciesEcologyState = {
    satietyBySpecies: nextSatiety,
    starveSecBySpecies: nextStarve,
    totalStarvationCasualties: totalCasualties,
  };
  const roles = computeSpeciesRoles(nextState, input.counts);

  return {
    nextState,
    roles,
    starvedSpeciesId,
    statusNote,
  };
}

export function applyOfflineSatietyDecay(
  state: SpeciesEcologyState,
  offlineDays: number
): SpeciesEcologyState {
  const days = Math.max(0, Number.isFinite(offlineDays) ? offlineDays : 0);
  const nextSatiety: Record<string, number> = {};
  const nextStarve: Record<string, number> = {};
  const keys = Object.keys(state.satietyBySpecies);
  for (let i = 0; i < keys.length; i++) {
    const id = keys[i];
    const cur = getSpeciesSatiety(state, id);
    nextSatiety[id] = Math.round(Math.max(SATIETY_OFFLINE_FLOOR, cur - days * 14) * 10) / 10;
    nextStarve[id] = 0;
  }
  return {
    satietyBySpecies: nextSatiety,
    starveSecBySpecies: nextStarve,
    totalStarvationCasualties: state.totalStarvationCasualties,
  };
}

export function getSpeciesRoleInfo(speciesId: string): SpeciesRoleInfo {
  switch (speciesId) {
    case 'shrimp':
      return { roleLabel: '清理残饵 · 压制绿水', dietLabel: '自持型（吃残饵/微藻）', isFeedRequired: false };
    case 'snail':
      return { roleLabel: '刮除缸藻 · 压制绿水', dietLabel: '自持型（吃藻膜/残饵）', isFeedRequired: false };
    case 'stiphodon_goby':
      return { roleLabel: '啃食石藻 · 翻砂防厌氧', dietLabel: '自持型（吃石藻/饵料）', isFeedRequired: false };
    case 'glow_limpet':
      return { roleLabel: '夜间刮藻 · 淡水生物发光', dietLabel: '自持型（刮食岩壁/缸壁藻膜）', isFeedRequired: false };
    case 'vampire_crab':
      return { roleLabel: '清理岸缘腐殖 · 降霉降氨', dietLabel: '需投喂（沉底饵料）', isFeedRequired: true };
    case 'fire_newt':
      return { roleLabel: '捕食涡虫 · 巡护水岸', dietLabel: '需投喂（饵料/果蝇）', isFeedRequired: true };
    case 'cobalt_frog':
    case 'golden_frog':
      return { roleLabel: '控果蝇 · 滋养凤梨附生', dietLabel: '需投喂（活体果蝇）', isFeedRequired: true };
    case 'day_gecko':
      return { roleLabel: '巡守背板 · 护叶捕飞虫', dietLabel: '需投喂（活体果蝇）', isFeedRequired: true };
    case 'tree_snail':
      return { roleLabel: '清洁湿苔 · 抑制背板白霉', dietLabel: '自持型（啃食苔藓微菌膜）', isFeedRequired: false };
    case 'tetra':
      return { roleLabel: '群游微搅水 · 辅助增氧', dietLabel: '需投喂（沉降鱼粮）', isFeedRequired: true };
    default:
      return { roleLabel: '微生态共生伙伴', dietLabel: '自然觅食', isFeedRequired: false };
  }
}
