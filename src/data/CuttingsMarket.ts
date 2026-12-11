export const MAX_CUTTING_SPECIES = 16;
export const MAX_CUTTINGS_PER_SPECIES = 99;

export interface FloraGuideEntry {
  id: string;
  name: string;
  latinShort: string;
  tempRangeC: [number, number];
  lightLevel: 'low' | 'mid' | 'high';
  nitrateUptake: number;
  ecoTags: string[];
  description: string;
}

export const FLORA_GUIDE_CATALOG: readonly FloraGuideEntry[] = [
  {
    id: 'rotala',
    name: '红宫廷',
    latinShort: 'Rotala rotundifolia',
    tempRangeC: [20, 28],
    lightLevel: 'high',
    nitrateUptake: 1.6,
    ecoTags: ['强吸硝酸盐', '抑藻先锋', '强光发红'],
    description: '高耗氮水草，弱酸高光下顶芽转为浓郁血焰红，是防止绿水暴走的核心净水草。',
  },
  {
    id: 'fern_vine',
    name: '垂吊羽蕨蔓',
    latinShort: 'Nephrolepis cordifolia',
    tempRangeC: [18, 27],
    lightLevel: 'low',
    nitrateUptake: 0.45,
    ecoTags: ['凝露增湿', '遮阴护苔'],
    description: '自顶框垂落的柔韧气根藤蔓，叶片可凝结晨露滴落溪流并柔化强光。',
  },
  {
    id: 'ludwigia',
    name: '红丁香',
    latinShort: 'Ludwigia repens',
    tempRangeC: [19, 27],
    lightLevel: 'mid',
    nitrateUptake: 1.35,
    ecoTags: ['中景显色', '稳态吸收'],
    description: '叶片正绿背红的挺水/沉水两栖茎草，剪枝扦插极易成活。',
  },
  {
    id: 'anubias',
    name: '小水榕',
    latinShort: 'Anubias barteri var. nana',
    tempRangeC: [20, 29],
    lightLevel: 'low',
    nitrateUptake: 0.65,
    ecoTags: ['耐阴固根', '虾类庇护'],
    description: '厚革质深绿叶片，可攀附沉木与青龙石缝生长，耐低光且不易被螺啃食。',
  },
  {
    id: 'vallisneria',
    name: '螺旋苦草',
    latinShort: 'Vallisneria spiralis',
    tempRangeC: [18, 28],
    lightLevel: 'mid',
    nitrateUptake: 1.25,
    ecoTags: ['固沙护底', '随流摇曳'],
    description: '长带状叶片随瀑布水流轻盈摆动，发达须根可稳固底床并吸收底层氮盐。',
  },
  {
    id: 'moss',
    name: '大灰藓',
    latinShort: 'Hypnum plumaeforme',
    tempRangeC: [16, 26],
    lightLevel: 'low',
    nitrateUptake: 0.35,
    ecoTags: ['锁水保湿', '蛙类软垫', '微吸氨氮'],
    description: '贴合木石向阳面蔓延的绒绿苔毯，是雨林缸锁湿与蛙类栖息的基底。',
  },
  {
    id: 'bromeliad',
    name: '绯红积水凤梨',
    latinShort: 'Neoregelia fireball',
    tempRangeC: [20, 30],
    lightLevel: 'mid',
    nitrateUptake: 0.25,
    ecoTags: ['叶杯蓄水', '箭毒蛙浴池'],
    description: '莲座状叶杯可蓄积喷雾雨水，为钴蓝箭毒蛙提供天然泡澡与育卵微生境。',
  },
  {
    id: 'orchid',
    name: '春石斛兰',
    latinShort: 'Dendrobium nobile',
    tempRangeC: [18, 27],
    lightLevel: 'mid',
    nitrateUptake: 0.2,
    ecoTags: ['招引蓝闪蝶', '高阶花景'],
    description: '附生于古木高枝的兰花簇，白天盛放时可吸引大蓝闪蝶停落采蜜。',
  },
  {
    id: 'marimo',
    name: '绿藻球',
    latinShort: 'Aegagropila linnaei',
    tempRangeC: [16, 26],
    lightLevel: 'low',
    nitrateUptake: 0.55,
    ecoTags: ['耐阴净水', '虾类游乐场'],
    description: '丝绒质感的圆形绿藻球，适合静置前景底砂，供樱花虾攀爬啃食微藻。',
  },
  {
    id: 'monstera',
    name: '龟背竹阔叶',
    latinShort: 'Monstera deliciosa',
    tempRangeC: [18, 30],
    lightLevel: 'mid',
    nitrateUptake: 0.35,
    ecoTags: ['林冠遮阴', '高湿阔叶'],
    description: '标志性裂叶雨林阔叶，悬垂缸壁上方营造深邃林冠光影与局部遮阴。',
  },
  {
    id: 'pitcher',
    name: '悬挂猪笼草',
    latinShort: 'Nepenthes alata',
    tempRangeC: [20, 30],
    lightLevel: 'mid',
    nitrateUptake: 0.3,
    ecoTags: ['捕虫奇景', '林冠垂挂'],
    description: '叶尖特化成捕虫笼的热带藤本，高湿环境下笼口泛蜜光，点缀上层生态。',
  },
];

export function getFloraGuideEntry(species: string): FloraGuideEntry | undefined {
  for (let i = 0; i < FLORA_GUIDE_CATALOG.length; i++) {
    if (FLORA_GUIDE_CATALOG[i].id === species) {
      return FLORA_GUIDE_CATALOG[i];
    }
  }
  return undefined;
}

export function recordPrunedCuttings(
  basket: Record<string, number>,
  species: string,
  count = 1
): Record<string, number> {
  const next: Record<string, number> = {};
  const keys = Object.keys(basket);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = basket[k];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      next[k] = Math.min(MAX_CUTTINGS_PER_SPECIES, Math.floor(v));
    }
  }

  const add = Math.floor(count);
  if (!species || !Number.isFinite(count) || add <= 0) {
    return next;
  }

  const exists = next[species] !== undefined;
  if (!exists && Object.keys(next).length >= MAX_CUTTING_SPECIES) {
    return next;
  }

  const current = exists ? next[species] : 0;
  next[species] = Math.min(MAX_CUTTINGS_PER_SPECIES, current + add);
  return next;
}

export function consumeCuttingForPlant(
  basket: Record<string, number>,
  species: string
): { ok: boolean; nextBasket: Record<string, number> } {
  const nextBasket: Record<string, number> = {};
  const keys = Object.keys(basket);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = basket[k];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      nextBasket[k] = Math.min(MAX_CUTTINGS_PER_SPECIES, Math.floor(v));
    }
  }

  const avail = nextBasket[species] ?? 0;
  if (avail < 1) {
    return { ok: false, nextBasket };
  }

  const remaining = avail - 1;
  if (remaining <= 0) {
    delete nextBasket[species];
  } else {
    nextBasket[species] = remaining;
  }
  return { ok: true, nextBasket };
}

export function computeFloraNitrateAbsorption(stemCounts: Record<string, number>): number {
  let total = 0;
  const keys = Object.keys(stemCounts);
  for (let i = 0; i < keys.length; i++) {
    const species = keys[i];
    const rawCount = stemCounts[species];
    if (typeof rawCount !== 'number' || !Number.isFinite(rawCount) || rawCount <= 0) continue;
    const entry = getFloraGuideEntry(species);
    const rate = entry ? entry.nitrateUptake : 0.4;
    total += rawCount * rate;
  }
  return Math.round(total * 100) / 100;
}

export const PLANTABLE_CUTTING_SPECIES = ['rotala', 'ludwigia', 'vallisneria', 'anubias', 'marimo', 'fern_vine'] as const;
export type PlantableCuttingSpecies = (typeof PLANTABLE_CUTTING_SPECIES)[number];

export function getTotalCuttingsCount(basket: Record<string, number>): number {
  let total = 0;
  const keys = Object.keys(basket);
  for (let i = 0; i < keys.length; i++) {
    const v = basket[keys[i]];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      total += Math.floor(v);
    }
  }
  return total;
}

export function consumeCuttingForLeaf(
  basket: Record<string, number>
): { ok: boolean; consumedSpecies: string | null; nextBasket: Record<string, number> } {
  const nextBasket: Record<string, number> = {};
  const keys = Object.keys(basket);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = basket[k];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      nextBasket[k] = Math.min(MAX_CUTTINGS_PER_SPECIES, Math.floor(v));
    }
  }

  let bestSpecies: string | null = null;
  let bestCount = 0;
  for (let i = 0; i < PLANTABLE_CUTTING_SPECIES.length; i++) {
    const sp = PLANTABLE_CUTTING_SPECIES[i];
    const cnt = nextBasket[sp] ?? 0;
    if (cnt > bestCount) {
      bestCount = cnt;
      bestSpecies = sp;
    }
  }
  if (!bestSpecies) {
    const remKeys = Object.keys(nextBasket);
    for (let i = 0; i < remKeys.length; i++) {
      const k = remKeys[i];
      if (nextBasket[k] > bestCount) {
        bestCount = nextBasket[k];
        bestSpecies = k;
      }
    }
  }

  if (!bestSpecies || bestCount < 1) {
    return { ok: false, consumedSpecies: null, nextBasket };
  }

  const remaining = bestCount - 1;
  if (remaining <= 0) {
    delete nextBasket[bestSpecies];
  } else {
    nextBasket[bestSpecies] = remaining;
  }
  return { ok: true, consumedSpecies: bestSpecies, nextBasket };
}

export function exchangeCuttings(
  basket: Record<string, number>,
  fromSpecies: string,
  toSpecies: string,
  cost = 3
): { ok: boolean; nextBasket: Record<string, number> } {
  const nextBasket: Record<string, number> = {};
  const keys = Object.keys(basket);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = basket[k];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      nextBasket[k] = Math.min(MAX_CUTTINGS_PER_SPECIES, Math.floor(v));
    }
  }

  const req = Math.max(1, Math.floor(cost));
  if (!fromSpecies || !toSpecies || fromSpecies === toSpecies) {
    return { ok: false, nextBasket };
  }
  const avail = nextBasket[fromSpecies] ?? 0;
  if (avail < req) {
    return { ok: false, nextBasket };
  }
  const toExists = nextBasket[toSpecies] !== undefined;
  const remainingFrom = avail - req;
  if (remainingFrom <= 0) {
    delete nextBasket[fromSpecies];
  } else {
    nextBasket[fromSpecies] = remainingFrom;
  }
  if (!toExists && Object.keys(nextBasket).length >= MAX_CUTTING_SPECIES) {
    nextBasket[fromSpecies] = avail;
    return { ok: false, nextBasket };
  }
  nextBasket[toSpecies] = Math.min(MAX_CUTTINGS_PER_SPECIES, (nextBasket[toSpecies] ?? 0) + 1);
  return { ok: true, nextBasket };
}
