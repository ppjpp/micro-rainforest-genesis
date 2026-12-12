export type WishTargetTool =
  | 'observe'
  | 'feed'
  | 'prune'
  | 'plant'
  | 'care'
  | 'control_center';

export interface DailyWishInput {
  simDay: number;
  stemCount: number;
  humidityPct: number;
  waterTempC: number;
  lighting: 'day' | 'dusk' | 'night' | string;
  algaePct: number;
  fogPct: number;
  hasOrchid: boolean;
  hasBromeliad: boolean;
  tadpoleCount: number;
  glassFrogVisible: boolean;
  wondersUnlockedCount: number;
  /** 自上次修剪以来经过的游戏天数（用于避免修剪提示过于频繁） */
  floraAgeDays?: number;
  /** 水草修剪活力（1.0 = 刚修剪，下降至 0.55 = 久未修剪） */
  pruneVitality?: number;
  /** 当前是否已处于「观赏」模式 */
  isObserveMode?: boolean;
}

export interface DailyWishItem {
  id: string;
  title: string;
  hint: string;
  targetTool: WishTargetTool;
}

export interface CausalInput {
  greenWater?: number;
  whiteMold?: number;
  algaePct?: number;
  fogPct?: number;
  humidityPct?: number;
  dissolvedO2?: number;
  nh3?: number;
  nitrite?: number;
  tempC?: number;
}

export interface CausalDiagnosis {
  severity: 'info' | 'warn';
  phenomenon: string;
  cause: string;
  actionHint: string;
  suggestedTool: WishTargetTool;
}

export function getDailyMicroWishes(input: DailyWishInput): DailyWishItem[] {
  const wishes: DailyWishItem[] = [];

  if (
    input.lighting === 'night' &&
    input.humidityPct >= 80 &&
    input.fogPct < 25 &&
    input.algaePct < 30 &&
    !input.glassFrogVisible
  ) {
    wishes.push({
      id: 'night_glass_frog',
      title: '🌙 寻访夜色玻璃蛙',
      hint: input.isObserveMode
        ? '今夜水清露润，留心看看缸壁和叶背，透明玻璃蛙随时可能现身'
        : '今夜水清露润，点「观赏」留心缸壁与叶背，透明玻璃蛙随时可能现身',
      targetTool: 'observe',
    });
  }

  if (input.hasOrchid && input.lighting === 'day') {
    wishes.push({
      id: 'day_orchid_morpho',
      title: '🦋 兰花枝头候蝶来',
      hint: '石斛兰缀在枝头，白天或许会招来蓝闪蝶',
      targetTool: 'observe',
    });
  }

  if (input.hasBromeliad && input.tadpoleCount > 0) {
    wishes.push({
      id: 'bromeliad_tadpole',
      title: '🐸 凤梨叶杯小蝌蚪',
      hint: input.isObserveMode
        ? `叶腋小水池里有 ${input.tadpoleCount} 尾小蝌蚪正在长大，凑近叶杯看看吧`
        : `叶腋小水池里有 ${input.tadpoleCount} 尾小蝌蚪正在长大，点「观赏」凑近看看`,
      targetTool: 'observe',
    });
  }

  const hasFloraAgingData =
    input.floraAgeDays !== undefined || input.pruneVitality !== undefined;
  const floraNeedsPrune = hasFloraAgingData
    ? (input.floraAgeDays ?? 0) >= 6.0 && (input.pruneVitality ?? 1) <= 0.72
    : true;
  if (input.stemCount >= 14 && floraNeedsPrune) {
    wishes.push({
      id: 'dense_stems_prune',
      title: '✂️ 水草丰茂宜修剪',
      hint: '水草长得有些老啦，切「修剪」剪一枝插到空位能更好净水',
      targetTool: 'prune',
    });
  }

  if (input.humidityPct < 60) {
    wishes.push({
      id: 'morning_dew_mist',
      title: '💧 喷雾添一点晨露',
      hint: '林间水气略干，去「养护」轻喷一点水雾，青蛙与苔藓会更惬意',
      targetTool: 'care',
    });
  }

  if (wishes.length === 0) {
    wishes.push({
      id: 'calm_daily_interaction',
      title: '🌿 微境安然呼吸中',
      hint: '微境安然呼吸中，试着点小青蛙或拨水听听溪瀑声',
      targetTool: 'feed',
    });
  }

  return wishes.slice(0, 2);
}

export function diagnoseEcologyCausal(input: CausalInput): CausalDiagnosis | null {
  const nh3 = input.nh3 ?? 0;
  const nitrite = input.nitrite ?? 0;
  const dissolvedO2 = input.dissolvedO2 ?? 7.2;
  const whiteMold = input.whiteMold ?? 0;
  const greenWater = input.greenWater ?? 0;
  const algaePct = input.algaePct ?? 0;
  const fogPct = input.fogPct ?? 0;
  const humidityPct = input.humidityPct ?? 76;

  if (nh3 > 0.35 || nitrite > 0.35) {
    return {
      severity: 'warn',
      phenomenon: '水体有点闷浊不适',
      cause: '最近喂食残渣或代谢废物累积得比益生菌消化更快',
      actionHint: '点「养护」做一次轻柔换水，并暂时少喂一点',
      suggestedTool: 'care',
    };
  }

  if (dissolvedO2 < 4.5) {
    return {
      severity: 'warn',
      phenomenon: '鱼虾频频浮向水面',
      cause: '水流偏静或夜里耗氧较多，水里溶解的空气偏少',
      actionHint: '打开「控制中心」把瀑布水流调大一档',
      suggestedTool: 'control_center',
    };
  }

  if (whiteMold >= 0.3) {
    return {
      severity: 'warn',
      phenomenon: '沉木表面泛起白丝菌膜',
      cause: '缸内水气太重、通风不够，天然木头上的有机质正在发菌',
      actionHint: '去「控制中心」把顶盖缝隙调大透透气，或加只螺帮忙清理',
      suggestedTool: 'control_center',
    };
  }

  if (greenWater >= 0.35) {
    return {
      severity: 'warn',
      phenomenon: '水色略微发绿',
      cause: '最近光线较足，且水里多余肥料还没被水草吃完',
      actionHint: '切到「种草」多插几株红宫廷，或在控制中心调柔灯光',
      suggestedTool: 'plant',
    };
  }

  if (algaePct >= 45 || fogPct >= 40) {
    return {
      severity: 'info',
      phenomenon: algaePct >= 45 ? '缸壁与石面长出藻斑' : '水色略微发雾',
      cause:
        algaePct >= 45
          ? '光照偏强且养分略多，小藻类趁机附着生长'
          : '细小悬浮微粒偏多，新水草和过滤菌群还在慢慢澄清它',
      actionHint: '点「养护」做一次轻换水，或调柔一点灯光',
      suggestedTool: 'care',
    };
  }

  if (humidityPct < 56) {
    return {
      severity: 'info',
      phenomenon: '苔藓与叶面略微发干',
      cause: '顶盖透气缝偏大，水气散得比平时快一些',
      actionHint: '点「养护」轻喷一点水雾，或在控制中心稍微合拢顶盖',
      suggestedTool: 'care',
    };
  }

  return null;
}
