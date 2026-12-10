export type CareActionType =
  | 'feed'
  | 'mist'
  | 'fan'
  | 'scrub'
  | 'water_change'
  | 'prune'
  | 'plant'
  | 'micro_event'
  | 'equipment';

export type RareHighlightId =
  | 'oxygen_pearling_chorus'
  | 'moonlight_spore_bloom'
  | 'shrimp_berried_parade'
  | 'dart_frog_rain_serenade';

export interface CareActionRecord {
  type: CareActionType;
  simDay: number;
}

export interface ActiveRareHighlight {
  id: RareHighlightId;
  title: string;
  subtitle: string;
  badge: string;
  elapsedSec: number;
  durationSec: number;
}

export interface CareMomentumState {
  recentActions: CareActionRecord[];
  shrimpBreedCooldownDay: number;
  shrimpBerriedCount: number;
  totalShrimpHatched: number;
  activeHighlight: ActiveRareHighlight | null;
  nextHighlightDay: number;
  highlightRotation: number;
  unlockedHighlights: RareHighlightId[];
  lastPruneGrade: 'S' | 'A' | 'B' | 'C' | null;
}

export interface CareMomentumSummary {
  hasMomentum: boolean;
  distinctTypes: CareActionType[];
  distinctCount: number;
  windowDays: number;
  label: string;
}

export interface PrunePropagationInput {
  prunedCount: number;
  plantedFromCuttings: number;
  floraAgeDays: number;
  pruneVitality: number;
  stemCount: number;
}

export interface PrunePropagationRating {
  grade: 'S' | 'A' | 'B' | 'C';
  score: number;
  label: string;
  tip: string;
}

export interface ShrimpBreedingInput {
  simDay: number;
  shrimpCount: number;
  hasCareMomentum: boolean;
  sweetSpotScore: number;
  nh3: number;
  no3: number;
  capacityHeadroom: number;
}

export interface ShrimpBreedingResult {
  nextState: CareMomentumState;
  hatchedCount: number;
  berriedTargetCount: number;
  eventMessage: string | null;
}

export interface RareHighlightInput {
  simDay: number;
  hasCareMomentum: boolean;
  sweetSpotScore: number;
  isNight: boolean;
  humidityPct: number;
  doMgL: number;
  shrimpCount: number;
  berriedCount: number;
  frogCount: number;
  pureObserve: boolean;
}

export interface RareHighlightStepResult {
  nextState: CareMomentumState;
  justStarted: ActiveRareHighlight | null;
  justEnded: ActiveRareHighlight | null;
}

export const CARE_WINDOW_DAYS = 2.0;
export const MIN_DISTINCT_CARE_TYPES = 2;
export const RARE_HIGHLIGHT_DURATION_SEC = 75;
export const RARE_HIGHLIGHT_COOLDOWN_DAYS = 2.0;
export const SHRIMP_BREED_CAP = 14;
export const SHRIMP_BREED_COOLDOWN_DAYS = 2.5;

interface RareHighlightSpec {
  id: RareHighlightId;
  title: string;
  subtitle: string;
  badge: string;
  canTrigger: (input: RareHighlightInput) => boolean;
}

const RARE_HIGHLIGHT_SPECS: readonly RareHighlightSpec[] = [
  {
    id: 'oxygen_pearling_chorus',
    title: '水草冒泡交响',
    subtitle: '高溶氧与充沛照料触发水草集体吐珠，细密氧泡如星河上升',
    badge: '🫧 生态高光',
    canTrigger: (i) => !i.isNight && i.doMgL >= 7.8,
  },
  {
    id: 'moonlight_spore_bloom',
    title: '幽林荧光孢子潮',
    subtitle: '夜露充沛、微气候稳定，菌丝与苔藓释放出成片荧光孢子雾',
    badge: '✨ 生态高光',
    canTrigger: (i) => i.isNight && i.humidityPct >= 78,
  },
  {
    id: 'shrimp_berried_parade',
    title: '抱卵樱花虾巡游',
    subtitle: '水质清透且承载富余，多尾抱卵母虾沿着沉木与水草列队觅食',
    badge: '🦐 生态高光',
    canTrigger: (i) => i.shrimpCount >= 4 && i.berriedCount >= 1,
  },
  {
    id: 'dart_frog_rain_serenade',
    title: '箭毒蛙雨林和鸣',
    subtitle: '湿润度恰到好处，树蛙与箭毒蛙在雾带中展开难得的和鸣互动',
    badge: '🐸 生态高光',
    canTrigger: (i) => i.frogCount >= 1 && i.humidityPct >= 80,
  },
];

export function createCareMomentumState(): CareMomentumState {
  return {
    recentActions: [],
    shrimpBreedCooldownDay: 2.0,
    shrimpBerriedCount: 0,
    totalShrimpHatched: 0,
    activeHighlight: null,
    nextHighlightDay: 1.5,
    highlightRotation: 0,
    unlockedHighlights: [],
    lastPruneGrade: null,
  };
}

export function recordCareAction(
  state: CareMomentumState,
  type: CareActionType,
  simDay: number
): CareMomentumState {
  const safeDay = Number.isFinite(simDay) ? Math.max(0, simDay) : 0;
  const minDay = safeDay - CARE_WINDOW_DAYS;
  const filtered = state.recentActions.filter(
    (a) => a.simDay >= minDay && a.simDay <= safeDay + 0.01 && a.type !== type
  );
  filtered.push({ type, simDay: Math.round(safeDay * 1000) / 1000 });
  return {
    ...state,
    recentActions: filtered,
  };
}

export function getCareMomentumSummary(
  state: CareMomentumState,
  simDay: number
): CareMomentumSummary {
  const safeDay = Number.isFinite(simDay) ? Math.max(0, simDay) : 0;
  const minDay = safeDay - CARE_WINDOW_DAYS;
  const seen = new Set<CareActionType>();
  for (let i = 0; i < state.recentActions.length; i++) {
    const rec = state.recentActions[i];
    if (rec.simDay >= minDay && rec.simDay <= safeDay + 0.01) {
      seen.add(rec.type);
    }
  }
  const distinctTypes = Array.from(seen);
  const distinctCount = distinctTypes.length;
  const hasMomentum = distinctCount >= MIN_DISTINCT_CARE_TYPES;
  const label = hasMomentum
    ? `照料活跃 (${distinctCount}类/近2日)`
    : `照料不足 (${distinctCount}/${MIN_DISTINCT_CARE_TYPES}类)`;
  return {
    hasMomentum,
    distinctTypes,
    distinctCount,
    windowDays: CARE_WINDOW_DAYS,
    label,
  };
}

export function evaluatePrunePropagation(input: PrunePropagationInput): PrunePropagationRating {
  const pruned = Math.max(0, Math.floor(input.prunedCount));
  const planted = Math.max(0, Math.floor(input.plantedFromCuttings));
  const age = Math.max(0, Number.isFinite(input.floraAgeDays) ? input.floraAgeDays : 0);
  const vitality = Math.max(0, Math.min(1.2, Number.isFinite(input.pruneVitality) ? input.pruneVitality : 1));
  const stems = Math.max(0, Math.floor(input.stemCount));

  let score = 45;
  score += Math.min(20, pruned * 5);
  score += Math.min(20, planted * 10);
  if (vitality >= 0.92) score += 10;
  else if (vitality >= 0.8) score += 5;
  if (age >= 2 && age <= 10) score += 5;
  if (stems >= 6 && stems <= 24) score += 5;
  score = Math.max(0, Math.min(100, Math.round(score)));

  if (score >= 90 && planted >= 1) {
    return {
      grade: 'S',
      score,
      label: 'S级 · 黄金打顶扩繁',
      tip: '修剪与扦插衔接流畅，水草吸收率与景观层次已达巅峰',
    };
  }
  if (score >= 76) {
    return {
      grade: 'A',
      score,
      label: 'A级 · 活力焕新修剪',
      tip: planted > 0 ? '新株已扎根，继续保持光照与营养均衡' : '可顺手点击漂浮断枝直接扦插成林',
    };
  }
  if (score >= 60) {
    return {
      grade: 'B',
      score,
      label: 'B级 · 常规造型疏剪',
      tip: '修剪已恢复部分吸收活力，适时补插断枝可提升评级',
    };
  }
  return {
    grade: 'C',
    score,
    label: 'C级 · 轻度尝试修剪',
    tip: '等待茎叶长高后分批打顶并扦插，可获得更高生态评分',
  };
}

export function stepShrimpBerriedBreeding(
  state: CareMomentumState,
  input: ShrimpBreedingInput
): ShrimpBreedingResult {
  const qualifiesForBerried =
    input.shrimpCount >= 2 &&
    input.hasCareMomentum &&
    input.sweetSpotScore >= 82 &&
    input.nh3 < 0.15 &&
    input.no3 <= 28;

  const berriedTargetCount = qualifiesForBerried
    ? Math.min(3, Math.max(1, Math.floor(input.shrimpCount / 4)))
    : 0;

  let hatchedCount = 0;
  let nextCooldown = state.shrimpBreedCooldownDay;
  let totalHatched = state.totalShrimpHatched;
  let eventMessage: string | null = null;

  if (
    qualifiesForBerried &&
    input.shrimpCount < SHRIMP_BREED_CAP &&
    input.capacityHeadroom >= 0.4 &&
    input.simDay >= state.shrimpBreedCooldownDay
  ) {
    hatchedCount = 1;
    totalHatched += 1;
    nextCooldown = Math.round((input.simDay + SHRIMP_BREED_COOLDOWN_DAYS) * 10) / 10;
    eventMessage = `D${Math.max(1, Math.round(input.simDay))} 抱卵樱花虾成功孵化 1 尾幼虾（当前虾群 ${input.shrimpCount + 1}/${SHRIMP_BREED_CAP}）`;
  }

  return {
    nextState: {
      ...state,
      shrimpBerriedCount: berriedTargetCount,
      shrimpBreedCooldownDay: nextCooldown,
      totalShrimpHatched: totalHatched,
    },
    hatchedCount,
    berriedTargetCount,
    eventMessage,
  };
}

export function stepRareHighlights(
  state: CareMomentumState,
  input: RareHighlightInput,
  dtSec: number
): RareHighlightStepResult {
  const dt = Math.max(0, Math.min(10, Number.isFinite(dtSec) ? dtSec : 0));

  if (state.activeHighlight) {
    const nextElapsed = state.activeHighlight.elapsedSec + dt;
    if (nextElapsed >= state.activeHighlight.durationSec) {
      const ended = state.activeHighlight;
      return {
        nextState: {
          ...state,
          activeHighlight: null,
          nextHighlightDay: Math.round((input.simDay + RARE_HIGHLIGHT_COOLDOWN_DAYS) * 10) / 10,
        },
        justStarted: null,
        justEnded: ended,
      };
    }
    return {
      nextState: {
        ...state,
        activeHighlight: {
          ...state.activeHighlight,
          elapsedSec: Math.round(nextElapsed * 100) / 100,
        },
      },
      justStarted: null,
      justEnded: null,
    };
  }

  if (
    input.pureObserve ||
    !input.hasCareMomentum ||
    input.sweetSpotScore < 82 ||
    input.simDay < state.nextHighlightDay
  ) {
    return {
      nextState: state,
      justStarted: null,
      justEnded: null,
    };
  }

  for (let offset = 0; offset < RARE_HIGHLIGHT_SPECS.length; offset++) {
    const idx = (state.highlightRotation + offset) % RARE_HIGHLIGHT_SPECS.length;
    const spec = RARE_HIGHLIGHT_SPECS[idx];
    if (spec.canTrigger(input)) {
      const started: ActiveRareHighlight = {
        id: spec.id,
        title: spec.title,
        subtitle: spec.subtitle,
        badge: spec.badge,
        elapsedSec: 0,
        durationSec: RARE_HIGHLIGHT_DURATION_SEC,
      };
      const unlocked =
        state.unlockedHighlights.indexOf(spec.id) === -1
          ? [...state.unlockedHighlights, spec.id]
          : state.unlockedHighlights;
      return {
        nextState: {
          ...state,
          activeHighlight: started,
          highlightRotation: idx + 1,
          unlockedHighlights: unlocked,
        },
        justStarted: started,
        justEnded: null,
      };
    }
  }

  return {
    nextState: state,
    justStarted: null,
    justEnded: null,
  };
}
