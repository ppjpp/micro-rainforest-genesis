export const MAX_HERO_RECORDS = 24;
export const MAX_HERO_EVENTS = 12;
export const MAX_HERO_GEN = 3;

export type HeroSpeciesId =
  | 'cobalt_dart'
  | 'golden_dart'
  | 'tetra'
  | 'cherry_shrimp'
  | 'mystery_snail'
  | 'rubber_isopod'
  | 'vampire_crab'
  | 'fire_newt'
  | 'stiphodon_goby'
  | 'glow_limpet'
  | 'glass_frog'
  | 'morpho'
  | 'treefrog'
  | 'otocinclus'
  | 'amano_shrimp'
  | 'day_gecko'
  | 'tree_snail';

export interface HeroRecord {
  uid: string;
  species: HeroSpeciesId | string;
  name: string;
  gen: number;
  bornDay: number;
  events: string[];
  mutationTag?: string;
  seenByUser?: boolean;
}

export interface FieldCardStats {
  simDay: number;
  ph: number;
  humidity: number;
  clarityPct: number;
  wondersCount: number;
}

const SPECIES_NAME_POOLS: Record<string, readonly string[]> = {
  cobalt_dart: ['蓝宝', '靛羽', '苍露', '青岚'],
  golden_dart: ['金芽', '琥珀', '曜星', '晨曦'],
  tetra: ['霓虹', '流萤', '碧波', '星梭'],
  cherry_shrimp: ['赤焰', '朱砂', '红袖', '丹砂'],
  mystery_snail: ['金壳', '螺隐', '琥珀螺', '净壁'],
  rubber_isopod: ['鸭仔', '小黄豆', '圆滚滚', '苔行'],
  vampire_crab: ['紫螯', '夜钳', '金瞳蟹', '幽岩'],
  fire_newt: ['朱腹', '赤羽', '溪火', '丹砂螈'],
  stiphodon_goby: ['攀石', '翠鳍', '岩行', '激流'],
  glow_limpet: ['萤贝', '青笠', '夜珠', '溪灯'],
  glass_frog: ['晶心', '露影', '澄空', '夜珀'],
  morpho: ['幽蝶', '蓝羽', '森翼', '幻彩'],
  treefrog: ['翠影', '夜鸣', '绿叶', '眠枝'],
  otocinclus: ['青吸', '溪影', '净叶', '小精'],
  amano_shrimp: ['大和', '晶须', '清藻', '白羽'],
  day_gecko: ['青霓', '电尾', '碧壁', '翠影'],
  tree_snail: ['糖壳', '粉旋', '露珠', '苔螺'],
};

const SPECIES_ALIAS_MAP: Record<string, HeroSpeciesId> = {
  cobalt_frog: 'cobalt_dart',
  cobalt_dart: 'cobalt_dart',
  golden_frog: 'golden_dart',
  golden_dart: 'golden_dart',
  tetra: 'tetra',
  shrimp: 'cherry_shrimp',
  cherry_shrimp: 'cherry_shrimp',
  snail: 'mystery_snail',
  mystery_snail: 'mystery_snail',
  isopod: 'rubber_isopod',
  rubber_isopod: 'rubber_isopod',
  vampire_crab: 'vampire_crab',
  fire_newt: 'fire_newt',
  stiphodon_goby: 'stiphodon_goby',
  glow_limpet: 'glow_limpet',
  limpet: 'glow_limpet',
  glass_frog: 'glass_frog',
  morpho: 'morpho',
  treefrog: 'treefrog',
  otocinclus: 'otocinclus',
  oto: 'otocinclus',
  amano: 'amano_shrimp',
  amano_shrimp: 'amano_shrimp',
  day_gecko: 'day_gecko',
  tree_snail: 'tree_snail',
};

const SPECIES_CN_MAP: Record<string, string> = {
  cobalt_dart: '钴蓝箭毒蛙',
  golden_dart: '黄金箭毒蛙',
  tetra: '红绿灯鱼',
  cherry_shrimp: '极火樱花虾',
  mystery_snail: '黄金神秘螺',
  rubber_isopod: '橡皮鸭等足虫',
  vampire_crab: '吸血鬼小泽蟹',
  fire_newt: '东方红腹蝾螈',
  stiphodon_goby: '攀岩吸盘虾虎',
  otocinclus: '小精灵鱼',
  amano_shrimp: '大和藻虾',
  glow_limpet: '夜光溪螺',
  glass_frog: '透明玻璃蛙',
  morpho: '蓝闪蝶',
  treefrog: '红眼绿树蛙',
  day_gecko: '霓虹蓝尾日行守宫',
  tree_snail: '雨林糖果树蜗',
};

const MUTATION_TAG_CN_MAP: Record<string, string> = {
  shrimp_goldback: '✨ 觉醒·鎏金背脊',
  shrimp_snow: '❄️ 觉醒·水晶玉白',
  frog_starlight: '🌟 觉醒·星斑幽光',
  snail_ivory: '🤍 觉醒·象牙瓷白',
  rotala_crimson: '🌺 觉醒·血焰红莲',
  tetra_neon_glow: '💠 觉醒·霓虹荧光',
};

const MUTATION_STORY_MAP: Record<string, string> = {
  shrimp_goldback: '在高溶氧稳态水质中觉醒鎏金背线',
  shrimp_snow: '在偏凉清澈、低肥低黄水的环境中蜕变出雪白体色',
  frog_starlight: '在高湿林冠的夜露或厚苔藓间浮现冰蓝星斑',
  snail_ivory: '在洁净高氧且略带沉木琥珀水的缸中养出象牙白壳',
  rotala_crimson: '在充足日光与洁净低氨水质下长出深红叶片与金黄顶芽',
  tetra_neon_glow: '在暮夜高溶氧水体中觉醒青紫荧光，夜晚游动自带微光',
};

export function normalizeHeroSpeciesId(raw: string): HeroSpeciesId | string {
  return SPECIES_ALIAS_MAP[raw] ?? raw;
}

function normalizeSpecies(raw: string): HeroSpeciesId | string {
  return normalizeHeroSpeciesId(raw);
}

function formatDayPrefix(simDay: number): string {
  return `D${Math.max(1, Math.round(simDay))}`;
}

export function translateSpeciesName(species: string): string {
  const normalized = normalizeSpecies((species || '').trim());
  if (SPECIES_CN_MAP[normalized]) {
    return SPECIES_CN_MAP[normalized];
  }
  if (/[\u4e00-\u9fff]/.test(species)) {
    return species;
  }
  return '微境生灵';
}

export function translateMutationTag(tag?: string): string {
  const clean = (tag || '').trim();
  if (!clean) return '';
  if (MUTATION_TAG_CN_MAP[clean]) {
    return MUTATION_TAG_CN_MAP[clean];
  }
  if (/[\u4e00-\u9fff]/.test(clean)) {
    return clean;
  }
  return '✨ 觉醒·稀有变异';
}

export function formatMutationStory(tag?: string): string {
  const clean = (tag || '').trim();
  if (!clean) return '在稳定润泽的微境生态中健康成长';
  if (MUTATION_STORY_MAP[clean]) {
    return MUTATION_STORY_MAP[clean];
  }
  return `在悉心照料与自然微气候滋养下觉醒了「${translateMutationTag(clean)}」稀有特质`;
}

export function createStarterHeroBios(
  faunaIds: readonly string[],
  startDay = 1
): HeroRecord[] {
  const dayLabel = formatDayPrefix(startDay);
  const counts: Record<string, number> = {};
  const records: HeroRecord[] = [];

  for (let i = 0; i < faunaIds.length && records.length < MAX_HERO_RECORDS; i++) {
    const species = normalizeSpecies(faunaIds[i]);
    const idx = (counts[species] ?? 0) + 1;
    counts[species] = idx;

    const pool = SPECIES_NAME_POOLS[species] ?? ['微境生灵'];
    const baseName = pool[(idx - 1) % pool.length];
    const name = idx > pool.length ? `${baseName}${idx}` : baseName;

    records.push({
      uid: `${species}_${idx}`,
      species,
      name,
      gen: 0,
      bornDay: Math.max(1, Math.round(startDay)),
      events: [`${dayLabel} 初入微境`],
      seenByUser: true,
    });
  }

  return records;
}

export function appendHeroMilestone(
  bios: readonly HeroRecord[],
  uid: string,
  simDay: number,
  text: string
): HeroRecord[] {
  const cleanText = text.trim();
  if (!cleanText) return bios.slice(0, MAX_HERO_RECORDS);

  const dayLabel = formatDayPrefix(simDay);
  const entry = cleanText.indexOf('D') === 0 ? cleanText : `${dayLabel} ${cleanText}`;

  const next: HeroRecord[] = [];
  for (let i = 0; i < bios.length && next.length < MAX_HERO_RECORDS; i++) {
    const item = bios[i];
    if (item.uid === uid) {
      const mergedEvents = item.events.concat([entry]);
      const trimmedEvents =
        mergedEvents.length > MAX_HERO_EVENTS
          ? mergedEvents.slice(mergedEvents.length - MAX_HERO_EVENTS)
          : mergedEvents;
      next.push({
        ...item,
        events: trimmedEvents,
      });
    } else {
      next.push({
        ...item,
        events: item.events.slice(0, MAX_HERO_EVENTS),
      });
    }
  }
  return next;
}

export function canBreedNextGeneration(parent: HeroRecord): boolean {
  return Math.floor(parent.gen) < MAX_HERO_GEN;
}

export function breedNextGeneration(
  parent: HeroRecord,
  simDay: number,
  mutationTag?: string
): HeroRecord {
  const nextGen = Math.min(MAX_HERO_GEN, Math.max(1, Math.floor(parent.gen) + 1));
  const dayInt = Math.max(1, Math.round(simDay));
  const dayLabel = formatDayPrefix(dayInt);

  const strippedBase =
    parent.name.replace(/^(小|星斑·|金背·|玉白·|象牙·|霓虹·|血焰·|耀斑·)/, '').split('·')[0] || parent.name;
  let childName = '';
  const hasMutation = Boolean(mutationTag && mutationTag.trim().length > 0);
  if (hasMutation) {
    const mutPrefix =
      mutationTag === 'shrimp_goldback'
        ? '金背·'
        : mutationTag === 'shrimp_snow'
          ? '玉白·'
          : mutationTag === 'snail_ivory'
            ? '象牙·'
            : mutationTag === 'tetra_neon_glow'
              ? '霓虹·'
              : mutationTag === 'rotala_crimson'
                ? '血焰·'
                : mutationTag === 'frog_starlight'
                  ? '星斑·'
                  : '耀斑·';
    const prefixWord = mutPrefix.replace('·', '');
    const pool = SPECIES_NAME_POOLS[normalizeSpecies(parent.species)] ?? [];
    const safeBase =
      strippedBase === prefixWord
        ? pool.find((n) => n !== prefixWord) ?? '星梭'
        : strippedBase;
    childName = `${mutPrefix}${safeBase}`;
  } else if (nextGen === 1) {
    childName = `小${strippedBase}`;
  } else {
    childName = `${strippedBase}·${nextGen}世`;
  }

  const events: string[] = [`${dayLabel} 诞生于 ${parent.name} 血脉 (F${nextGen})`];
  if (hasMutation && mutationTag) {
    events.push(`${dayLabel} 觉醒稀有变异：${translateMutationTag(mutationTag)}`);
  }

  return {
    uid: `${parent.species}_f${nextGen}_${Math.round(simDay * 10)}`,
    species: parent.species,
    name: childName,
    gen: nextGen,
    bornDay: dayInt,
    events,
    mutationTag: hasMutation && mutationTag ? mutationTag.trim() : undefined,
    seenByUser: false,
  };
}

export function markHeroInteracted(
  bios: readonly HeroRecord[],
  uid: string
): HeroRecord[] {
  const next: HeroRecord[] = [];
  for (let i = 0; i < bios.length; i++) {
    const item = bios[i];
    if (item.uid === uid) {
      next.push({ ...item, seenByUser: true });
    } else {
      next.push(item);
    }
  }
  return next;
}

export function countUnseenHeroArrivals(bios: readonly HeroRecord[]): number {
  let count = 0;
  for (let i = 0; i < bios.length; i++) {
    if (bios[i].seenByUser === false) {
      count += 1;
    }
  }
  return count;
}

export function formatFieldCardSummary(
  bios: readonly HeroRecord[],
  stats: FieldCardStats
): string[] {
  const dayInt = Math.max(1, Math.round(stats.simDay));
  const lines: string[] = [
    `第 ${dayInt} 日 · pH ${stats.ph.toFixed(1)} · 湿度 ${Math.round(stats.humidity)}% · 清澈 ${Math.round(stats.clarityPct)}%`,
    `博物志奇观 ${Math.max(0, Math.round(stats.wondersCount))} / 18 · 在册生灵 ${bios.length} 录`,
  ];

  if (bios.length > 0) {
    let featured = bios[0];
    for (let i = 1; i < bios.length; i++) {
      const candidate = bios[i];
      if ((candidate.mutationTag && !featured.mutationTag) || candidate.gen > featured.gen) {
        featured = candidate;
      }
    }
    const lastEvent =
      featured.events.length > 0 ? featured.events[featured.events.length - 1] : `D${featured.bornDay} 在册`;
    const mutSuffix = featured.mutationTag ? ` · ${translateMutationTag(featured.mutationTag)}` : '';
    lines.push(`代表个体：${featured.name} (F${featured.gen}${mutSuffix}) — ${lastEvent}`);
  }

  return lines;
}

export type HeroMoodTone = 'thriving' | 'calm' | 'sleep' | 'hungry' | 'stressed' | 'away';

export interface HeroLiveStatus {
  inTank: boolean;
  count: number;
  berriedCount: number;
  moodLabel: string;
  moodTone: HeroMoodTone;
  activityText: string;
  satietyPct: number | null;
  isHungry: boolean;
  recommendedFeed: 'pellet' | 'fly' | 'leaf' | null;
  roleLabel: string;
  dietLabel: string;
  careAlert: string | null;
}

export function getHeroMoodPriority(tone: HeroMoodTone): number {
  switch (tone) {
    case 'stressed': return 0;
    case 'hungry': return 1;
    case 'thriving': return 2;
    case 'calm': return 3;
    case 'sleep': return 4;
    case 'away': return 5;
  }
}
