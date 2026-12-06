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
  waterClarity: number;
  tanninLevel: number;
  mossCoverage: number;
  flowIntensity: number;
  dissolvedO2: number;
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
    hint: '箭毒蛙吐舌凌空捕食果蝇',
    rarity: 2,
  },
  {
    id: 'W02',
    title: '捕蝇瞬合',
    category: 'predation',
    hint: '捕蝇草感知果蝇并瞬时合拢夹叶',
    rarity: 1,
  },
  {
    id: 'W03',
    title: '星夜群游',
    category: 'rare',
    hint: '夜间关灯后 8 条以上红绿灯鱼结阵巡游',
    rarity: 2,
  },
  {
    id: 'W04',
    title: '生物膜清道夫',
    category: 'predation',
    hint: '樱花虾攀附沉木或石面啄食生物膜',
    rarity: 1,
  },
  {
    id: 'W05',
    title: '壁面巡礼',
    category: 'micro_climate',
    hint: '神秘螺在缸壁巡检且玻璃藻斑低于 15%',
    rarity: 1,
  },
  {
    id: 'W06',
    title: '凤梨沐浴',
    category: 'micro_climate',
    hint: '钴蓝箭毒蛙跃入积水凤梨叶杯泡澡',
    rarity: 2,
  },
  {
    id: 'W07',
    title: '萤夜菌菇',
    category: 'rare',
    hint: '夜间点亮夜光菌菇并有 10 只以上萤火虫飞舞',
    rarity: 2,
  },
  {
    id: 'W08',
    title: '蓝闪蝶舞',
    category: 'rare',
    hint: '晴朗白天蓝闪蝶停落于石斛兰花簇采蜜',
    rarity: 3,
  },
  {
    id: 'W09',
    title: '翠绿氧泡',
    category: 'micro_climate',
    hint: '水草光合旺盛，同屏升起 12 颗以上氧泡',
    rarity: 1,
  },
  {
    id: 'W10',
    title: '鼠妇滚球',
    category: 'predation',
    hint: '轻触小黄鸭鼠妇使其缩成防御球形',
    rarity: 1,
  },
  {
    id: 'W11',
    title: '琥珀黑水',
    category: 'genesis',
    hint: '沉木单宁充分溶出且水体保持高透亮',
    rarity: 2,
  },
  {
    id: 'W12',
    title: '苔藓全覆',
    category: 'micro_climate',
    hint: '木石向阳面苔藓覆盖率达到 65% 以上',
    rarity: 2,
  },
  {
    id: 'W13',
    title: '修剪新生',
    category: 'genesis',
    hint: '使用花艺剪刀累计修剪 3 次水草或垂藤',
    rarity: 1,
  },
  {
    id: 'W14',
    title: '急流勇进',
    category: 'micro_climate',
    hint: '高流速瀑布带动水体溶氧达到 8.0 mg/L 以上',
    rarity: 2,
  },
  {
    id: 'W15',
    title: '一尘不染',
    category: 'micro_climate',
    hint: '玻璃藻斑与水雾均低于 2% 且生态健康度 ≥ 90',
    rarity: 3,
  },
  {
    id: 'W16',
    title: '混沌初清',
    category: 'genesis',
    hint: '完成创世养水且清澈度 ≥ 90%、无霉低藻',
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
    waterClarity: 0.85,
    tanninLevel: 0,
    mossCoverage: 0,
    flowIntensity: 1.0,
    dissolvedO2: 7.5,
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
      return s.tongueCatchCount >= 1;
    case 'W02':
      return s.trapSnapCount >= 1;
    case 'W03':
      return s.isNight && s.tetraCount >= 8;
    case 'W04':
      return s.shrimpGrazingCount >= 1;
    case 'W05':
      return s.snailCount >= 1 && s.algaePct <= 15;
    case 'W06':
      return s.frogBathingCount >= 1;
    case 'W07':
      return s.isNight && s.biolumSporeActive && s.fireflyCount >= 10;
    case 'W08':
      return !s.isNight && s.morphoPerched;
    case 'W09':
      return s.oxygenBubbleCount >= 12;
    case 'W10':
      return s.isopodRollCount >= 1;
    case 'W11':
      return s.tanninLevel >= 0.4 && s.waterClarity >= 0.7;
    case 'W12':
      return s.mossCoverage >= 0.65;
    case 'W13':
      return s.prunedCount >= 3;
    case 'W14':
      return s.flowIntensity >= 1.3 && s.dissolvedO2 >= 8.0;
    case 'W15':
      return s.algaePct <= 2 && s.fogPct <= 2 && s.healthScore >= 90;
    case 'W16':
      return s.genesisCompleted && s.waterClarity >= 0.9 && s.whiteMold <= 0.05 && s.algaePct <= 5;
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
