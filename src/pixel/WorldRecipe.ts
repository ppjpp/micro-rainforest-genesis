import { TANK_BOTTOM_Y, WATER_Y, WORLD_W } from './palette';
import type { BackWallStyle, UpperWaterStyle } from '../engine/LivingBackWall';

export type EnclosureType = 'open' | 'semi_closed' | 'deep_stream';
export type TankDeskStyle = 'oak_desk' | 'stone_plinth' | 'obsidian_tray';
export type BackdropMood = 'emerald_mist' | 'azure_cavern' | 'amber_amazon' | 'starlight_grotto';
export type FocalFeature = 'tiered_falls' | 'wood_arch' | 'grotto_pool';
export type DrainageType = 'volcanic_pumice' | 'ceramsite' | 'coral_gravel';
export type SubstrateType = 'river_sand' | 'aquasoil' | 'humus_akadama';
export type HardscapeType = 'seiryu_cliff' | 'lava_cavern' | 'azalea_wood';
export type WaterSourceType = 'rainwater' | 'spring_mineral';
export type FlowLevel = 'still' | 'waterfall_mid' | 'rapids';
export type MicrobePioneer = 'nitrifier' | 'springtail' | 'biolum_spore';
export type StarterFloraId =
  | 'rotala'
  | 'vallisneria'
  | 'anubias'
  | 'bromeliad'
  | 'flytrap'
  | 'orchid'
  | 'monstera'
  | 'pitcher'
  | 'carpet';
export type StarterFaunaId =
  | 'tetra'
  | 'shrimp'
  | 'snail'
  | 'cobalt_frog'
  | 'golden_frog'
  | 'vampire_crab'
  | 'fire_newt'
  | 'stiphodon_goby'
  | 'glow_limpet'
  | 'day_gecko'
  | 'tree_snail';
export type GenesisBuildStage = 'empty' | 'drainage' | 'substrate' | 'hardscape' | 'water' | 'flora' | 'complete';

export interface WorldRecipe {
  name: string;
  enclosure: EnclosureType;
  deskStyle?: TankDeskStyle;
  backdropMood: BackdropMood;
  backWallStyle?: BackWallStyle;
  upperWaterStyle?: UpperWaterStyle;
  focalFeature: FocalFeature;
  lidOpenPct: number;
  drainage: DrainageType;
  drainageProfile: number[];
  activatedCarbon: boolean;
  substrate: SubstrateType;
  sculptOffsets: number[];
  hardscape: HardscapeType;
  hardscapeVariant: 0 | 1 | 2;
  hardscapeOffsetX: number;
  waterSource: WaterSourceType;
  flowLevel: FlowLevel;
  microbePioneers: MicrobePioneer[];
  starterFlora: StarterFloraId[];
  starterFauna: StarterFaunaId[];
}

export interface RecipeChemistrySummary {
  waterY: number;
  targetPh: number;
  tanninStrength: number;
  biofilmRisk: number;
  algaeRisk: number;
  moldRisk: number;
  bioBonus: number;
  oxygenIndex: number;
  baseHumidity: number;
  thinDrainageCount: number;
  phStability: number;
  warnings: string[];
  traits: string[];
}

export function getRecipeWaterY(enclosure: EnclosureType): number {
  return enclosure === 'deep_stream' ? 198 : WATER_Y;
}

export function resolveBackdropMoodForHardscape(hardscape: HardscapeType): BackdropMood {
  if (hardscape === 'seiryu_cliff') return 'azure_cavern';
  if (hardscape === 'lava_cavern') return 'starlight_grotto';
  return 'emerald_mist';
}

export function computeBaseHumidity(recipe: Pick<WorldRecipe, 'enclosure' | 'lidOpenPct'>): number {
  if (recipe.enclosure === 'open') return 62;
  if (recipe.enclosure === 'deep_stream') return 76;
  return Math.round(Math.max(54, Math.min(92, 88 - (recipe.lidOpenPct / 10) * 3)));
}

export function computeDrainageThinZones(profile?: number[]): number {
  if (!profile || profile.length === 0) return 0;
  let thin = 0;
  for (let i = 0; i < profile.length; i++) {
    if (profile[i] < 0.42) thin++;
  }
  return thin;
}

export function createShowcaseRecipe(): WorldRecipe {
  return {
    name: '幽林秘瀑 · 第 42 日',
    enclosure: 'open',
    deskStyle: 'oak_desk',
    backdropMood: 'emerald_mist',
    focalFeature: 'tiered_falls',
    lidOpenPct: 45,
    drainage: 'volcanic_pumice',
    drainageProfile: new Array(16).fill(1),
    activatedCarbon: false,
    substrate: 'aquasoil',
    sculptOffsets: new Array(16).fill(0),
    hardscape: 'azalea_wood',
    hardscapeVariant: 0,
    hardscapeOffsetX: 0,
    waterSource: 'rainwater',
    flowLevel: 'waterfall_mid',
    microbePioneers: ['nitrifier', 'springtail', 'biolum_spore'],
    starterFlora: [
      'rotala',
      'vallisneria',
      'anubias',
      'bromeliad',
      'flytrap',
      'orchid',
      'monstera',
      'pitcher',
      'carpet',
    ],
    starterFauna: [
      'tetra',
      'shrimp',
      'snail',
      'cobalt_frog',
      'golden_frog',
      'vampire_crab',
      'fire_newt',
      'stiphodon_goby',
      'glow_limpet',
    ],
  };
}

export function createDefaultEmptyRecipe(name = '青苔秘境 #01'): WorldRecipe {
  return {
    name,
    enclosure: 'open',
    deskStyle: 'oak_desk',
    backdropMood: 'emerald_mist',
    focalFeature: 'tiered_falls',
    lidOpenPct: 50,
    drainage: 'volcanic_pumice',
    drainageProfile: new Array(16).fill(1),
    activatedCarbon: false,
    substrate: 'aquasoil',
    sculptOffsets: new Array(16).fill(0),
    hardscape: 'azalea_wood',
    hardscapeVariant: 0,
    hardscapeOffsetX: 0,
    waterSource: 'rainwater',
    flowLevel: 'waterfall_mid',
    microbePioneers: ['nitrifier', 'springtail', 'biolum_spore'],
    starterFlora: ['rotala', 'vallisneria', 'anubias', 'bromeliad', 'flytrap', 'orchid', 'monstera', 'carpet'],
    starterFauna: ['tetra', 'shrimp', 'snail', 'cobalt_frog'],
  };
}

export function cloneRecipe(r: WorldRecipe): WorldRecipe {
  return {
    ...r,
    drainageProfile: (r.drainageProfile ?? new Array(16).fill(1)).slice(0, 16),
    sculptOffsets: r.sculptOffsets.slice(0, 16),
    microbePioneers: r.microbePioneers.slice(),
    starterFlora: r.starterFlora.slice(),
    starterFauna: r.starterFauna.slice(),
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function sampleDrainageAt(profile: number[] | undefined, x: number, fallback = 1): number {
  if (!profile || profile.length === 0) return fallback;
  const u = (clamp(x, 0, WORLD_W - 1) / (WORLD_W - 1)) * (profile.length - 1);
  const i0 = Math.floor(u);
  const i1 = Math.min(profile.length - 1, i0 + 1);
  const frac = u - i0;
  const smoothT = (1 - Math.cos(frac * Math.PI)) * 0.5;
  return clamp(profile[i0] * (1 - smoothT) + profile[i1] * smoothT, 0.06, 1);
}

export function computeRecipeChemistrySummary(recipe: WorldRecipe): RecipeChemistrySummary {
  const waterY = getRecipeWaterY(recipe.enclosure);
  const baseHumidity = computeBaseHumidity(recipe);
  const thinDrainageCount = computeDrainageThinZones(recipe.drainageProfile);
  const phStability = recipe.drainage === 'ceramsite' ? 1.0 : 0.72;

  let ph = recipe.waterSource === 'rainwater' ? 6.2 : 7.4;
  if (recipe.drainage === 'volcanic_pumice') ph += 0.05;
  else if (recipe.drainage === 'coral_gravel') ph += 0.6;

  if (recipe.substrate === 'aquasoil') ph -= 0.5;
  else if (recipe.substrate === 'humus_akadama') ph -= 0.2;

  if (recipe.hardscape === 'seiryu_cliff') ph += 0.3;
  else if (recipe.hardscape === 'azalea_wood') ph -= 0.6;
  const targetPh = Math.round(clamp(ph, 5.5, 8.2) * 10) / 10;

  let tanninStrength = recipe.hardscape === 'azalea_wood' ? 0.72 : 0.04;
  if (recipe.activatedCarbon) tanninStrength *= 0.25;

  const hasSpringtail = recipe.microbePioneers.indexOf('springtail') !== -1;
  const hasNitrifier = recipe.microbePioneers.indexOf('nitrifier') !== -1;
  const hasBiolum = recipe.microbePioneers.indexOf('biolum_spore') !== -1;

  let biofilmRisk = recipe.hardscape === 'azalea_wood' ? 0.85 : 0.15;
  if (recipe.focalFeature === 'wood_arch') biofilmRisk = Math.min(1, biofilmRisk + 0.12);
  if (hasSpringtail) biofilmRisk = Math.max(0.1, biofilmRisk - 0.25);

  let moldRisk =
    recipe.enclosure === 'semi_closed'
      ? Math.max(0.12, ((baseHumidity - 54) / 38) * 0.85)
      : recipe.enclosure === 'deep_stream'
        ? 0.36
        : 0.14;
  if (hasSpringtail) moldRisk = Math.max(0.05, moldRisk - 0.38);

  let algaeRisk =
    recipe.substrate === 'aquasoil' ? 0.78 : recipe.substrate === 'humus_akadama' ? 0.48 : 0.18;
  if (recipe.activatedCarbon) algaeRisk = Math.max(0.12, algaeRisk - 0.14);

  let bioBonus = 1.0;
  if (recipe.drainage === 'volcanic_pumice') bioBonus += 0.4;
  if (recipe.hardscape === 'lava_cavern') bioBonus += 0.25;
  if (hasNitrifier) bioBonus += 0.35;

  let oxygenIndex =
    recipe.flowLevel === 'rapids' ? 0.95 : recipe.flowLevel === 'waterfall_mid' ? 0.75 : 0.42;
  if (recipe.focalFeature === 'tiered_falls') {
    oxygenIndex = Math.min(1, oxygenIndex + 0.08);
  }

  const warnings: string[] = [];
  if (!hasNitrifier) {
    warnings.push('未播撒硝化菌：养水白雾期将延长 3 倍，氨氮极易飙升');
  }
  if (!hasSpringtail) {
    warnings.push('未投入白跳虫组：高湿下沉木白毛菌膜与陆地闷霉风险增加');
  }
  if (thinDrainageCount > 0) {
    warnings.push(`排水层偏薄 ${thinDrainageCount} 处：易生厌氧黑斑，抑制水草长势`);
  }
  if (recipe.enclosure === 'semi_closed' && recipe.lidOpenPct < 20) {
    warnings.push('顶盖过闭且通风差：高湿环境下极易闷缸起白霉');
  }

  const traits: string[] = [`pH ${targetPh.toFixed(1)}`, `湿 ${baseHumidity}%`];
  if (recipe.activatedCarbon) traits.push('活性炭晶澈');
  else if (tanninStrength >= 0.4) traits.push('琥珀黑水');
  else if (targetPh >= 7.3) traits.push('矿化硬水');
  else traits.push('清冽软水');

  if (bioBonus >= 1.4) traits.push(`挂菌+${Math.round((bioBonus - 1) * 100)}%`);
  if (biofilmRisk >= 0.6) traits.push('初期沉木菌膜');
  if (algaeRisk >= 0.65) traits.push('高肥易生藻');
  if (moldRisk >= 0.65) traits.push('闷缸高湿易霉');
  if (recipe.flowLevel === 'rapids') traits.push('高溶氧急流');
  else if (recipe.flowLevel === 'still') traits.push('静潭微流');
  if (hasBiolum) traits.push('夜光孢子');

  return {
    waterY,
    targetPh,
    tanninStrength,
    biofilmRisk,
    algaeRisk,
    moldRisk,
    bioBonus,
    oxygenIndex,
    baseHumidity,
    thinDrainageCount,
    phStability,
    warnings,
    traits,
  };
}

export function computeSculptedSandProfile(sculptOffsets: number[], waterY: number): Float32Array {
  const sand = new Float32Array(WORLD_W);
  const minFloorY = Math.max(waterY + 26, 248);
  const maxFloorY = TANK_BOTTOM_Y - 26;
  const baseMidY = waterY <= 220 ? 312 : 320;
  const ctrl = sculptOffsets.length >= 16 ? sculptOffsets : new Array(16).fill(0);

  for (let x = 0; x < WORLD_W; x++) {
    const gentle = Math.sin(x * 0.016) * 1.8 + Math.cos(x * 0.038 + 0.7) * 1.0;
    const plungeDip = Math.exp(-Math.pow((x - 94) / 48, 2)) * 2.8;
    const midBar = -Math.exp(-Math.pow((x - 280) / 72, 2)) * 1.8;

    const u = (x / (WORLD_W - 1)) * (ctrl.length - 1);
    const i0 = Math.floor(u);
    const i1 = Math.min(ctrl.length - 1, i0 + 1);
    const frac = u - i0;
    const smoothT = (1 - Math.cos(frac * Math.PI)) * 0.5;
    const offset = ctrl[i0] * (1 - smoothT) + ctrl[i1] * smoothT;

    const raw = Math.round(baseMidY + gentle + plungeDip + midBar + offset);
    sand[x] = clamp(raw, minFloorY, maxFloorY);
  }
  return sand;
}
