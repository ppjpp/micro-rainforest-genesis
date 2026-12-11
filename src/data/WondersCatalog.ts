export type WonderCategory = 'predation' | 'micro_climate' | 'genesis' | 'rare';

export interface WonderDefinition {
  id: string;
  title: string;
  category: WonderCategory;
  hint: string;
  rarity: 1 | 2 | 3;
}

export interface WonderEvalSnapshot {
  tongueCatchCount: number;
  trapSnapCount: number;
  shrimpGrazingCount: number;
  isopodRollCount: number;
  frogBathingCount: number;
  prunedCount: number;
  isNight: boolean;
  biolumSporeActive: boolean;
  fireflyCount: number;
  tetraCount: number;
  snailCount: number;
  morphoPerched: boolean;
  oxygenBubbleCount: number;
  plantBubbleCount: number;
  waterClarity: number;
  tanninLevel: number;
  mossCoverage: number;
  playMossTended: boolean;
  flowIntensity: number;
  dissolvedO2: number;
  humidityPct: number;
  simDay: number;
  whiteMold: number;
  algaePct: number;
  fogPct: number;
  healthScore: number;
  genesisCompleted: boolean;
  cycledRecoveredFromCrisis: boolean;
  unlockedMutationsCount: number;
}

export interface WonderEvalResult {
  allUnlocked: string[];
  newlyUnlocked: WonderDefinition[];
  completionPct: number;
}

export const WONDERS_CATALOG: readonly WonderDefinition[] = [
  {
    id: 'W01',
    title: '凌空绝杀',
    category: 'predation',
    hint: '第 3 日起健康度 ≥ 84 时，箭毒蛙累计吐舌凌空捕食果蝇 6 次',
    rarity: 2,
  },
  {
    id: 'W02',
    title: '捕蝇瞬合',
    category: 'predation',
    hint: '第 2 日起，投喂果蝇让捕蝇草累计合拢夹叶 4 次',
    rarity: 1,
  },
  {
    id: 'W03',
    title: '星夜群游',
    category: 'rare',
    hint: '第 3 日起夜间，溶氧 ≥ 7.8 且水体清澈 ≥ 85% 时 8 条以上红绿灯鱼结阵巡游',
    rarity: 2,
  },
  {
    id: 'W04',
    title: '生物膜清道夫',
    category: 'predation',
    hint: '第 3 日起水体清澈 ≥ 86%，樱花虾累计攀附沉木石面啄食生物膜 24 次',
    rarity: 1,
  },
  {
    id: 'W05',
    title: '壁面巡礼',
    category: 'micro_climate',
    hint: '第 4 日起仍有神秘螺巡检，且玻璃藻斑 ≤ 4%、水雾 ≤ 5%',
    rarity: 1,
  },
  {
    id: 'W06',
    title: '凤梨沐浴',
    category: 'micro_climate',
    hint: '第 4 日起保持高湿 ≥ 80%，箭毒蛙累计跃入积水凤梨叶杯泡澡 4 次',
    rarity: 2,
  },
  {
    id: 'W07',
    title: '萤夜菌菇',
    category: 'rare',
    hint: '第 4 日起高湿 ≥ 78% 的夜晚，点亮夜光菌菇并有 12 只以上萤火虫飞舞',
    rarity: 2,
  },
  {
    id: 'W08',
    title: '蓝闪蝶舞',
    category: 'rare',
    hint: '第 6 日起晴昼高湿 ≥ 82%、苔藓覆盖 ≥ 60% 且健康 ≥ 90 时，蓝闪蝶停落石斛兰采蜜',
    rarity: 3,
  },
  {
    id: 'W09',
    title: '翠绿氧泡',
    category: 'micro_climate',
    hint: '第 3 日起白天水草光合旺盛，同屏升起 18 颗以上水草氧泡且溶氧 ≥ 8.0',
    rarity: 1,
  },
  {
    id: 'W10',
    title: '鼠妇滚球',
    category: 'predation',
    hint: '第 2 日起，轻触小黄鸭鼠妇逗它缩成防御球形累计 5 次',
    rarity: 1,
  },
  {
    id: 'W11',
    title: '琥珀黑水',
    category: 'genesis',
    hint: '第 4 日起沉木或黑水液使单宁 ≥ 52%，同时保持水体清澈 ≥ 82%、健康 ≥ 84',
    rarity: 2,
  },
  {
    id: 'W12',
    title: '苔藓全覆',
    category: 'micro_climate',
    hint: '第 5 日起高湿 ≥ 78%，亲手养护苔藓使木石向阳面覆盖率达到 80% 以上',
    rarity: 2,
  },
  {
    id: 'W13',
    title: '修剪新生',
    category: 'genesis',
    hint: '第 3 日起健康度 ≥ 84，使用花艺剪刀累计修剪 8 次水草或垂藤',
    rarity: 1,
  },
  {
    id: 'W14',
    title: '急流勇进',
    category: 'micro_climate',
    hint: '第 4 日起高氧急流瀑布带动溶氧 ≥ 8.6 mg/L 且水体清澈 ≥ 85%',
    rarity: 2,
  },
  {
    id: 'W15',
    title: '一尘不染',
    category: 'micro_climate',
    hint: '长线养护满 7 日且玻璃藻斑与水雾均 ≤ 2%、健康度 ≥ 92',
    rarity: 3,
  },
  {
    id: 'W16',
    title: '混沌初清',
    category: 'genesis',
    hint: '开缸稳态运转至第 5 日起，清澈度 ≥ 92%、白霉 ≤ 2%、藻斑 ≤ 3%、健康 ≥ 88',
    rarity: 2,
  },
  {
    id: 'W17',
    title: '演化奇迹',
    category: 'rare',
    hint: '在黄金甜点环境下孕育出任意稀有变异色型',
    rarity: 3,
  },
  {
    id: 'W18',
    title: '绝境重生',
    category: 'genesis',
    hint: '从严重生态危机中成功调控恢复至健康度 ≥ 85',
    rarity: 3,
  },
];

export function createEmptyWonderEvalSnapshot(): WonderEvalSnapshot {
  return {
    tongueCatchCount: 0,
    trapSnapCount: 0,
    shrimpGrazingCount: 0,
    isopodRollCount: 0,
    frogBathingCount: 0,
    prunedCount: 0,
    isNight: false,
    biolumSporeActive: false,
    fireflyCount: 0,
    tetraCount: 0,
    snailCount: 0,
    morphoPerched: false,
    oxygenBubbleCount: 0,
    plantBubbleCount: 0,
    waterClarity: 0.85,
    tanninLevel: 0,
    mossCoverage: 0,
    playMossTended: false,
    flowIntensity: 1.0,
    dissolvedO2: 7.5,
    humidityPct: 80,
    simDay: 1,
    whiteMold: 0,
    algaePct: 0,
    fogPct: 0,
    healthScore: 80,
    genesisCompleted: false,
    cycledRecoveredFromCrisis: false,
    unlockedMutationsCount: 0,
  };
}

function matchesWonder(id: string, s: WonderEvalSnapshot): boolean {
  switch (id) {
    case 'W01':
      return s.simDay >= 4 && s.tongueCatchCount >= 6 && s.healthScore >= 84;
    case 'W02':
      return s.simDay >= 2 && s.trapSnapCount >= 4;
    case 'W03':
      return s.simDay >= 11 && s.isNight && s.tetraCount >= 8 && s.dissolvedO2 >= 7.8 && s.waterClarity >= 0.85;
    case 'W04':
      return s.simDay >= 6 && s.shrimpGrazingCount >= 24 && s.waterClarity >= 0.86;
    case 'W05':
      return s.simDay >= 13 && s.snailCount >= 1 && s.algaePct <= 4 && s.fogPct <= 5;
    case 'W06':
      return s.simDay >= 16 && s.frogBathingCount >= 4 && s.humidityPct >= 80;
    case 'W07':
      return s.simDay >= 26 && s.isNight && s.biolumSporeActive && s.fireflyCount >= 12 && s.humidityPct >= 78;
    case 'W08':
      return (
        s.simDay >= 44 &&
        !s.isNight &&
        s.morphoPerched &&
        s.humidityPct >= 82 &&
        s.healthScore >= 90 &&
        s.mossCoverage >= 0.6
      );
    case 'W09':
      return s.simDay >= 5 && !s.isNight && s.plantBubbleCount >= 18 && s.dissolvedO2 >= 8.0;
    case 'W10':
      return s.simDay >= 2 && s.isopodRollCount >= 5;
    case 'W11':
      return s.simDay >= 19 && s.tanninLevel >= 0.52 && s.waterClarity >= 0.82 && s.healthScore >= 84;
    case 'W12':
      return s.simDay >= 30 && s.mossCoverage >= 0.8 && s.playMossTended && s.humidityPct >= 78;
    case 'W13':
      return s.simDay >= 8 && s.prunedCount >= 8 && s.healthScore >= 84;
    case 'W14':
      return s.simDay >= 22 && s.flowIntensity >= 1.35 && s.dissolvedO2 >= 8.6 && s.waterClarity >= 0.85;
    case 'W15':
      return s.simDay >= 52 && s.algaePct <= 2 && s.fogPct <= 2 && s.healthScore >= 92;
    case 'W16':
      return (
        s.simDay >= 35 &&
        s.genesisCompleted &&
        s.waterClarity >= 0.92 &&
        s.whiteMold <= 0.02 &&
        s.algaePct <= 3 &&
        s.healthScore >= 88
      );
    case 'W17':
      return s.unlockedMutationsCount >= 1;
    case 'W18':
      return s.cycledRecoveredFromCrisis && s.healthScore >= 85;
    default:
      return false;
  }
}

export function evaluateWonders(
  snapshot: WonderEvalSnapshot,
  alreadyUnlocked: readonly string[]
): WonderEvalResult {
  const seen = new Set<string>();
  const allUnlocked: string[] = [];
  for (let i = 0; i < alreadyUnlocked.length; i++) {
    const id = alreadyUnlocked[i];
    if (!seen.has(id)) {
      seen.add(id);
      allUnlocked.push(id);
    }
  }

  const newlyUnlocked: WonderDefinition[] = [];
  for (let i = 0; i < WONDERS_CATALOG.length; i++) {
    const wonder = WONDERS_CATALOG[i];
    if (seen.has(wonder.id)) continue;
    if (matchesWonder(wonder.id, snapshot)) {
      seen.add(wonder.id);
      allUnlocked.push(wonder.id);
      newlyUnlocked.push(wonder);
    }
  }

  const completionPct = Math.round((allUnlocked.length / WONDERS_CATALOG.length) * 100);
  return {
    allUnlocked,
    newlyUnlocked,
    completionPct,
  };
}

export interface DailyWonderGateInput {
  candidates: readonly WonderDefinition[];
  simDay: number;
  lastUnlockedSimDay: number;
  playElapsedSec: number;
  openingGraceSec?: number;
}

export interface DailyWonderGateResult {
  picked: WonderDefinition | null;
  useCutscene: boolean;
}

/**
 * Enforces calm pacing for Wonder unlocks:
 * - At most 1 Wonder per in-game day (simDay floor).
 * - Respects a 45s calm opening grace window after entering Play.
 * - Only 3-star epic Wonders (rarity === 3) trigger a short cinematic cutscene;
 *   1-star & 2-star Wonders unlock quietly with a subtle badge & toast.
 */
export function pickDailyWonderUnlock(input: DailyWonderGateInput): DailyWonderGateResult {
  const grace = input.openingGraceSec ?? 45;
  if (input.candidates.length === 0) return { picked: null, useCutscene: false };
  const dayInt = Math.max(1, Math.floor(input.simDay));
  if (input.lastUnlockedSimDay === dayInt) return { picked: null, useCutscene: false };
  if (input.playElapsedSec < grace) return { picked: null, useCutscene: false };

  let best = input.candidates[0];
  for (let i = 1; i < input.candidates.length; i++) {
    if (input.candidates[i].rarity > best.rarity) {
      best = input.candidates[i];
    }
  }
  return { picked: best, useCutscene: best.rarity === 3 };
}
