export type RainforestWeather =
  | 'morning_mist'
  | 'sunbeams'
  | 'tropical_shower'
  | 'humid_calm';

export type ChronicleMoodGrade = 'S' | 'A' | 'B' | 'C';

export const MAX_CHRONICLE_ENTRIES = 30;

export interface WeatherModifier {
  weather: RainforestWeather;
  label: string;
  humidityDelta: number;
  lightMultiplier: number;
  asmrHint: string;
}

export interface DailyChronicleInput {
  day: number;
  weather: RainforestWeather;
  sweetSpotScore: number;
  newWonders?: string[];
  newMutations?: string[];
  newOffspringCount?: number;
  crisisAlerts?: string[];
}

export interface DailyChronicleEntry {
  day: number;
  weather: RainforestWeather;
  headline: string;
  bullets: string[];
  moodGrade: ChronicleMoodGrade;
}

const WEATHER_ORDER: readonly RainforestWeather[] = [
  'morning_mist',
  'sunbeams',
  'tropical_shower',
  'humid_calm',
];

const WEATHER_MODIFIERS: Record<RainforestWeather, WeatherModifier> = {
  morning_mist: {
    weather: 'morning_mist',
    label: '林间晨雾',
    humidityDelta: 6,
    lightMultiplier: 0.85,
    asmrHint: '薄雾漫过苔藓，适合开启微弱风铃与细水声',
  },
  sunbeams: {
    weather: 'sunbeams',
    label: '丁达尔光束',
    humidityDelta: -4,
    lightMultiplier: 1.18,
    asmrHint: '阳光穿透水柱，红宫廷光合气泡与水底光斑最清晰',
  },
  tropical_shower: {
    weather: 'tropical_shower',
    label: '热带阵雨',
    humidityDelta: 12,
    lightMultiplier: 0.72,
    asmrHint: '建议强化雨打芭蕉与瀑布白噪音，空气湿度自然攀升',
  },
  humid_calm: {
    weather: 'humid_calm',
    label: '静谧暖湿',
    humidityDelta: 2,
    lightMultiplier: 1.0,
    asmrHint: '微风静止，蛙鸣与昆虫低吟成为主旋律',
  },
};

export function getWeatherModifier(weather: RainforestWeather): WeatherModifier {
  return WEATHER_MODIFIERS[weather];
}

export function rollWeatherForDay(dayInt: number, backdropMood = 'default'): RainforestWeather {
  const day = Math.max(1, Math.floor(dayInt));
  let moodHash = 0;
  for (let i = 0; i < backdropMood.length; i++) {
    moodHash = (moodHash * 31 + backdropMood.charCodeAt(i)) % 997;
  }
  const index = (day * 7 + moodHash) % WEATHER_ORDER.length;
  return WEATHER_ORDER[index];
}

export function buildDailyChronicleEntry(params: DailyChronicleInput): DailyChronicleEntry {
  const day = Math.max(1, Math.round(params.day));
  const score = Math.max(0, Math.min(100, params.sweetSpotScore));
  const wonders = params.newWonders ?? [];
  const mutations = params.newMutations ?? [];
  const offspring = Math.max(0, Math.floor(params.newOffspringCount ?? 0));
  const crises = params.crisisAlerts ?? [];
  const mod = getWeatherModifier(params.weather);

  let moodGrade: ChronicleMoodGrade = 'C';
  if (score >= 88 && crises.length === 0) {
    moodGrade = 'S';
  } else if (score >= 72) {
    moodGrade = 'A';
  } else if (score >= 50) {
    moodGrade = 'B';
  }

  let headline = `第 ${day} 日 · ${mod.label}`;
  if (moodGrade === 'S') {
    headline = `第 ${day} 日 · ${mod.label}下的黄金微境`;
  } else if (moodGrade === 'A') {
    headline = `第 ${day} 日 · ${mod.label}稳态律动`;
  } else if (moodGrade === 'B') {
    headline = `第 ${day} 日 · ${mod.label}微幅波动`;
  } else {
    headline = `第 ${day} 日 · ${mod.label}里的失衡警讯`;
  }

  const bullets: string[] = [
    `天象气候：${mod.label}（湿度修正 ${mod.humidityDelta >= 0 ? `+${mod.humidityDelta}` : mod.humidityDelta}% · 光照 ${Math.round(mod.lightMultiplier * 100)}%）`,
    `微境甜点指数 ${Math.round(score)} 分（评级 ${moodGrade}）：${mod.asmrHint}`,
  ];

  if (wonders.length > 0) {
    bullets.push(`博物志新录奇观：${wonders.join('、')}`);
  }
  if (mutations.length > 0) {
    bullets.push(`F2+ 稀有基因显现：${mutations.join('、')}`);
  }
  if (offspring > 0) {
    bullets.push(`新生命降临：今日共迎来 ${offspring} 尾/只子代个体`);
  }
  if (crises.length > 0) {
    bullets.push(`生态告警：${crises.join('；')}`);
  }

  return {
    day,
    weather: params.weather,
    headline,
    bullets,
    moodGrade,
  };
}

export function appendChronicleEntry(
  history: readonly DailyChronicleEntry[],
  entry: DailyChronicleEntry
): DailyChronicleEntry[] {
  const merged = history.concat([entry]);
  if (merged.length <= MAX_CHRONICLE_ENTRIES) {
    return merged;
  }
  return merged.slice(merged.length - MAX_CHRONICLE_ENTRIES);
}
