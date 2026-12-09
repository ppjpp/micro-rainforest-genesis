export interface GenesisOptionGroup {
  label: string;
  hint?: string;
}

export interface GenesisStepPlainGuide {
  step: number;
  title: string;
  plainSubtitle: string;
  gestureHint: string;
  optionGroups: GenesisOptionGroup[];
}

export interface PlainMetricSnapshot {
  algaePct?: number;
  fogPct?: number;
  waterBloom?: number;
  greenWater?: number;
  clarityPct?: number;
  humidityPct?: number;
  dissolvedO2?: number;
  tempC?: number;
  nh3?: number;
  nitrite?: number;
}

export interface PlainStatusResult {
  waterClarityText: string;
  airComfortText: string;
  comfortLabel: string;
  needsCareHint: string | null;
}

export type StarterAction = 'tap_critter' | 'feed' | 'mist' | 'dismiss';

export interface StarterChecklistState {
  tappedCritter: boolean;
  fedOnce: boolean;
  mistedOnce: boolean;
  dismissed: boolean;
}

export interface StarterChecklistEval {
  completedCount: number;
  totalCount: number;
  isComplete: boolean;
  shouldShow: boolean;
  nextPrompt: string;
  graduationToast: string | null;
}

export const GRADUATION_TOAST_TEXT =
  '✨ 基础照顾已上手！接下来还有『剪枝扦插』『生态透视镜』『博物志奇观』和『控制中心助眠雨声』等你慢慢探索';

export const STEP_PLAIN_GUIDE: readonly GenesisStepPlainGuide[] = [
  {
    step: 1,
    title: '第 1 步 · 选缸体与远景',
    plainSubtitle: '挑一个喜欢的玻璃方缸，再选一片窗外森林当作它的背景气氛。',
    gestureHint: '👇 点选下方选项即可实时预览缸体与远景光影',
    optionGroups: [
      { label: '① 挑一个玻璃缸', hint: '决定水深、透气感与桌面支架造型' },
      { label: '② 选一片远方森林', hint: '设定晨雾、正午阳光或幽林夜色' },
    ],
  },
  {
    step: 2,
    title: '第 2 步 · 铺底层透气石',
    plainSubtitle: '在缸底铺上一层轻巧多孔的小石子，让积水能顺畅呼吸、不易发臭。',
    gestureHint: '👇 在缸底左右划动铺平火山石，也可以直接点下一步自动铺满',
    optionGroups: [
      { label: '① 选底层透气石料', hint: '不同石子会影响透气与水色清澈度' },
      { label: '② 决定要不要加净水炭', hint: '能吸走木头泡出的黄水，让水更透亮' },
    ],
  },
  {
    step: 3,
    title: '第 3 步 · 塑出溪谷泥床',
    plainSubtitle: '铺上柔软肥沃的泥土，再用手抹出高低起伏的小坡与小溪河道。',
    gestureHint: '👇 在缸内底床区域左右涂抹造坡，前低后高更有立体感',
    optionGroups: [
      { label: '① 选一层泥土底床', hint: '为之后的小草扎根提供养分与抓地力' },
      { label: '② 抹出小坡或溪谷', hint: '高处留给苔藓，低处自然聚成小水潭' },
    ],
  },
  {
    step: 4,
    title: '第 4 步 · 安放木石骨架',
    plainSubtitle: '摆上一块有故事的沉木或山石当作主心骨，再决定小瀑布从哪里流下来。',
    gestureHint: '👇 切换不同木石与瀑布位置，找一处最顺眼的构图',
    optionGroups: [
      { label: '① 挑一块主心骨木石', hint: '青蛙喜欢趴在木石上发呆，水流会绕着它转' },
      { label: '② 选水流瀑布怎么落', hint: '决定左瀑、双峡或右崖的流动方向' },
    ],
  },
  {
    step: 5,
    title: '第 5 步 · 植草与加益生菌',
    plainSubtitle: '种下几株耐活的小水草，再滴入透明益生菌帮新缸更快建立洁净小循环。',
    gestureHint: '👇 点选植物与益生菌组合，新生命马上就有家了',
    optionGroups: [
      { label: '① 挑几株先遣植物', hint: '水草能吸收多余养分，让水面长久清澈' },
      { label: '② 加一份透明益生菌', hint: '帮水体早日变得温和稳定，小鱼小虾更安心' },
    ],
  },
  {
    step: 6,
    title: '第 6 步 · 蓄水与涂绿苔',
    plainSubtitle: '往缸里缓缓注入清泉唤醒小瀑布，再用指尖给裸露的木石披上柔软绿苔。',
    gestureHint: '👇 长按下方加水按钮或直接按住缸内注水；随后用指尖在木石表面轻涂绿苔',
    optionGroups: [
      { label: '① 长按注水造出小溪', hint: '水位漫过溪谷石缝时，瀑布就会轻声流淌' },
      { label: '② 指尖轻涂绿苔绒毯', hint: '绿苔能锁住湿气，也是小青蛙最爱的软垫' },
    ],
  },
  {
    step: 7,
    title: '第 7 步 · 静待水清与命名',
    plainSubtitle: '新缸刚注水时会有轻微雾气，快进几天让水草与益生菌把水养清，再给它起个名字。',
    gestureHint: '👇 点选上方时间倍率静等水色变清澈，准备好后即可迎入小生灵',
    optionGroups: [
      { label: '① 静等水色变清澈', hint: '水清雾散时，小青蛙与灯鱼就可以住进来了' },
      { label: '② 给这方微境起个名字', hint: '专属铭牌会一直留在你的桌搭左上角' },
    ],
  },
];

export function getGenesisStepPlainGuide(stepIndex: number): GenesisStepPlainGuide {
  const clamped = Math.max(1, Math.min(STEP_PLAIN_GUIDE.length, Math.round(stepIndex || 1)));
  return STEP_PLAIN_GUIDE[clamped - 1];
}

export function formatRecipeBenefitPlain(diffSummary: string): string {
  const raw = (diffSummary || '').trim();
  if (!raw) return '微境手感更贴合你的偏好';

  const lower = raw.toLowerCase();
  const phrases: string[] = [];

  if (lower.indexOf('mold') >= 0 || raw.indexOf('透气') >= 0 || raw.indexOf('通风') >= 0 || raw.indexOf('发闷') >= 0) {
    phrases.push('更透气不易发闷');
  }
  if (lower.indexOf('tannin') >= 0 || lower.indexOf('clarity') >= 0 || raw.indexOf('炭') >= 0 || raw.indexOf('清澈') >= 0 || raw.indexOf('单宁') >= 0) {
    phrases.push('水质更清澈透亮');
  }
  if (lower.indexOf('flow') >= 0 || lower.indexOf('water') >= 0 || raw.indexOf('水流') >= 0 || raw.indexOf('瀑布') >= 0 || raw.indexOf('柔和') >= 0) {
    phrases.push('水流更柔和适合小鱼小虾');
  }
  if (lower.indexOf('bio') >= 0 || lower.indexOf('cycle') >= 0 || raw.indexOf('菌') >= 0 || raw.indexOf('稳') >= 0) {
    phrases.push('新缸更快养稳、不易浑浊');
  }
  if (lower.indexOf('humid') >= 0 || raw.indexOf('苔') >= 0 || raw.indexOf('湿') >= 0) {
    phrases.push('水气润泽，苔藓更易长成绒毯');
  }

  if (phrases.length === 0) {
    return '环境节奏更温和自然，适合小生灵安家';
  }
  return phrases.join('，');
}

export function translateMetricsToPlainStatus(input: PlainMetricSnapshot): PlainStatusResult {
  const greenWater = input.greenWater ?? 0;
  const bloom = input.waterBloom ?? 0;
  const fog = input.fogPct ?? 0;
  const algae = input.algaePct ?? 0;
  const clarity = input.clarityPct ?? 92;

  let waterClarityText = '水体晶澈';
  if (greenWater >= 0.35 || algae >= 55) {
    waterClarityText = '水色泛绿';
  } else if (bloom >= 0.3 || fog >= 35 || clarity < 72) {
    waterClarityText = '略微发雾';
  }

  const humidity = input.humidityPct ?? 76;
  const doMgL = input.dissolvedO2 ?? 7.2;
  const tempC = input.tempC ?? 24;

  let airComfortText = '舒适透气';
  if (humidity > 90 || doMgL < 4.5 || tempC > 29) {
    airComfortText = '略显憋闷';
  } else if (humidity < 56) {
    airComfortText = '空气偏干';
  }

  const nh3 = input.nh3 ?? 0;
  const nitrite = input.nitrite ?? 0;
  const hasToxicStress = nh3 > 0.35 || nitrite > 0.35 || doMgL < 4.2;

  let comfortLabel = '生灵惬意';
  let needsCareHint: string | null = null;

  if (hasToxicStress) {
    comfortLabel = '亟待照料';
    needsCareHint = '水里有点闷浊了，试试点一下换水或开大一点瀑布';
  } else if (waterClarityText !== '水体晶澈' || airComfortText !== '舒适透气') {
    comfortLabel = '需要留心';
    if (airComfortText === '空气偏干') {
      needsCareHint = '叶面有点干啦，给小缸轻轻喷点水雾吧';
    } else if (airComfortText === '略显憋闷') {
      needsCareHint = '缸里水气太重，稍微掀开顶盖透透气会更舒服';
    } else if (waterClarityText === '水色泛绿') {
      needsCareHint = '水色有些发绿，可以调弱一点灯光或换点新水';
    } else {
      needsCareHint = '水色略有一点雾气，静等一会儿或轻换少量水就会清澈';
    }
  }

  return {
    waterClarityText,
    airComfortText,
    comfortLabel,
    needsCareHint,
  };
}

export function createStarterChecklistState(dismissed = false): StarterChecklistState {
  return {
    tappedCritter: false,
    fedOnce: false,
    mistedOnce: false,
    dismissed,
  };
}

export function markStarterAction(
  state: StarterChecklistState,
  action: StarterAction
): StarterChecklistState {
  if (action === 'tap_critter') {
    return { ...state, tappedCritter: true };
  }
  if (action === 'feed') {
    return { ...state, fedOnce: true };
  }
  if (action === 'mist') {
    return { ...state, mistedOnce: true };
  }
  return { ...state, dismissed: true };
}

export function evaluateStarterChecklist(state: StarterChecklistState): StarterChecklistEval {
  const completedCount =
    (state.tappedCritter ? 1 : 0) +
    (state.fedOnce ? 1 : 0) +
    (state.mistedOnce ? 1 : 0);
  const totalCount = 3;
  const isComplete = completedCount === totalCount;
  const shouldShow = !state.dismissed && !isComplete;

  let nextPrompt = '轻点小青蛙或水面，看看它们的反应';
  if (!state.tappedCritter) {
    nextPrompt = '① 轻点缸里的小青蛙或拨动水面打个招呼';
  } else if (!state.fedOnce) {
    nextPrompt = '② 点下方「投喂」，撒一点小点心给它们';
  } else if (!state.mistedOnce) {
    nextPrompt = '③ 点下方「养护 → 喷雾」，给苔藓添一点晨露';
  } else {
    nextPrompt = '前三件小事已完成，继续自由探索你的微境吧';
  }

  return {
    completedCount,
    totalCount,
    isComplete,
    shouldShow,
    nextPrompt,
    graduationToast: isComplete ? GRADUATION_TOAST_TEXT : null,
  };
}
