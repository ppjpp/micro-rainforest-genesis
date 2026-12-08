export type BackWallStyle = 'bark_fiber' | 'slate_cliff' | 'volcanic_wall';
export type UpperWaterStyle = 'high_cascade' | 'seep_curtain' | 'mist_dry';
export type WallFloraSpecies = 'wall_fern' | 'hanging_vine' | 'velvet_moss' | 'mini_bromeliad';
export type WallAnchorZone = 'top_ledge' | 'mid_crevice' | 'wet_slope';

export interface WallAnchor {
  id: string;
  x: number;
  y: number;
  zone: WallAnchorZone;
  allowedSpecies: WallFloraSpecies[];
}

export interface WallPlantInstance {
  anchorId: string;
  species: WallFloraSpecies;
  growth: number; // 0.2 .. 1.0
}

export interface BackWallEcoModifiers {
  mediaBioBonus: number;
  flowAerationBonus: number;
  wallFloraBiomassU: number;
  humidityEvapMultiplier: number; // 0.75 .. 1.0 (lower = slower evaporation)
  moldMultiplier: number; // 0.75 .. 1.15
  wallGrowthMultiplier: number; // 0.9 .. 1.3
}

export const BACK_WALL_STYLE_META: Record<
  BackWallStyle,
  { label: string; shortDesc: string }
> = {
  bark_fiber: {
    label: '热带树皮植纤板',
    shortDesc: '壁生蕨藤长势+18%，高湿闷罐需适度通风防白霉',
  },
  slate_cliff: {
    label: '层叠溪谷岩壁',
    shortDesc: '硬质青灰岩阶不易发霉，水流增氧清爽',
  },
  volcanic_wall: {
    label: '多孔火山溶岩壁',
    shortDesc: '蜂窝孔隙天然挂菌+12%，强力锁水稳湿',
  },
};

export const UPPER_WATER_STYLE_META: Record<
  UpperWaterStyle,
  { label: string; shortDesc: string }
> = {
  high_cascade: {
    label: '高位细瀑',
    shortDesc: '高崖细流汇入主瀑，持续增氧稳湿',
  },
  seep_curtain: {
    label: '岩壁渗水帘',
    shortDesc: '静音水膜缓流润壁，最利好壁生苔藓与蕨类',
  },
  mist_dry: {
    label: '雾润干壁',
    shortDesc: '无明水、玻璃最通透，突出干燥树皮与垂藤质感',
  },
};

export const WALL_FLORA_META: Record<
  WallFloraSpecies,
  { label: string; icon: string }
> = {
  wall_fern: { label: '壁生铁线蕨', icon: '🌿' },
  hanging_vine: { label: '垂挂薛荔藤', icon: '🍃' },
  velvet_moss: { label: '丝绒苔藓垫', icon: '🟢' },
  mini_bromeliad: { label: '壁生小凤梨', icon: '🌺' },
};

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Resolves the active back-wall material with seamless backwards-compatible defaults for older saves.
 */
export function resolveBackWallStyle(
  hardscape: 'seiryu_cliff' | 'lava_cavern' | 'azalea_wood',
  explicit?: BackWallStyle
): BackWallStyle {
  if (explicit === 'bark_fiber' || explicit === 'slate_cliff' || explicit === 'volcanic_wall') {
    return explicit;
  }
  if (hardscape === 'seiryu_cliff') return 'slate_cliff';
  if (hardscape === 'lava_cavern') return 'volcanic_wall';
  return 'bark_fiber';
}

/**
 * Resolves the upper water-vein mode with seamless defaults for older saves.
 */
export function resolveUpperWaterStyle(
  flowLevel: 'still' | 'waterfall_mid' | 'rapids',
  explicit?: UpperWaterStyle
): UpperWaterStyle {
  if (explicit === 'high_cascade' || explicit === 'seep_curtain' || explicit === 'mist_dry') {
    return explicit;
  }
  if (flowLevel === 'still') return 'seep_curtain';
  return 'high_cascade';
}

/**
 * Generates 10 curated golden-ratio planting anchors along the upper ledges and flanking rock crevices,
 * deliberately preserving calm dark negative space behind the central hero fauna stage.
 */
export function generateCandidateWallAnchors(waterY: number, waterfallX: number): WallAnchor[] {
  const safeMaxY = Math.max(96, Math.min(182, waterY - 34));
  const wfRight = clamp(waterfallX + 54, 148, 260);
  const anchors: WallAnchor[] = [
    // Top cliff ledges: ideal for trailing vines & high ferns
    { id: 'wall_top_l1', x: 64, y: 34, zone: 'top_ledge', allowedSpecies: ['hanging_vine', 'wall_fern'] },
    { id: 'wall_top_l2', x: Math.round(clamp(wfRight + 22, 178, 270)), y: 30, zone: 'top_ledge', allowedSpecies: ['hanging_vine', 'wall_fern'] },
    { id: 'wall_top_r1', x: 432, y: 32, zone: 'top_ledge', allowedSpecies: ['hanging_vine', 'wall_fern'] },
    { id: 'wall_top_r2', x: 556, y: 36, zone: 'top_ledge', allowedSpecies: ['hanging_vine', 'wall_fern'] },
    // Flanking mid-upper rock crevices: ferns, mini bromeliads, moss
    { id: 'wall_mid_l1', x: 56, y: Math.min(safeMaxY - 24, 92), zone: 'mid_crevice', allowedSpecies: ['wall_fern', 'mini_bromeliad', 'velvet_moss'] },
    { id: 'wall_mid_l2', x: Math.round(clamp(wfRight + 46, 206, 300)), y: Math.min(safeMaxY - 30, 84), zone: 'mid_crevice', allowedSpecies: ['wall_fern', 'mini_bromeliad', 'velvet_moss'] },
    { id: 'wall_mid_r1', x: 468, y: Math.min(safeMaxY - 26, 88), zone: 'mid_crevice', allowedSpecies: ['wall_fern', 'mini_bromeliad', 'velvet_moss'] },
    { id: 'wall_mid_r2', x: 576, y: Math.min(safeMaxY - 18, 102), zone: 'mid_crevice', allowedSpecies: ['wall_fern', 'mini_bromeliad', 'velvet_moss'] },
    // Lower damp flanking slopes (avoiding center hero band x=240..400)
    { id: 'wall_wet_l1', x: 78, y: safeMaxY - 6, zone: 'wet_slope', allowedSpecies: ['velvet_moss', 'wall_fern'] },
    { id: 'wall_wet_r1', x: 542, y: safeMaxY - 8, zone: 'wet_slope', allowedSpecies: ['velvet_moss', 'wall_fern'] },
  ];
  return anchors;
}

/**
 * Seeds a balanced starter set of 4 living wall plants so every tank opens with organic depth
 * while leaving 6 open rock crevices for player planting & growth.
 */
export function createDefaultStarterWallPlants(anchors: readonly WallAnchor[]): WallPlantInstance[] {
  const byId: Record<string, WallAnchor> = {};
  for (let i = 0; i < anchors.length; i++) {
    byId[anchors[i].id] = anchors[i];
  }
  const desired: Array<{ id: string; species: WallFloraSpecies; growth: number }> = [
    { id: 'wall_top_l1', species: 'hanging_vine', growth: 0.72 },
    { id: 'wall_top_r2', species: 'hanging_vine', growth: 0.68 },
    { id: 'wall_mid_r1', species: 'wall_fern', growth: 0.76 },
    { id: 'wall_wet_l1', species: 'velvet_moss', growth: 0.8 },
  ];
  const out: WallPlantInstance[] = [];
  for (let i = 0; i < desired.length; i++) {
    const d = desired[i];
    if (byId[d.id]) {
      out.push({ anchorId: d.id, species: d.species, growth: d.growth });
    }
  }
  // Fallback if top/mid anchors were occluded: seed up to 3 available anchors
  if (out.length === 0) {
    for (let i = 0; i < Math.min(3, anchors.length); i++) {
      out.push({
        anchorId: anchors[i].id,
        species: anchors[i].allowedSpecies[0] ?? 'velvet_moss',
        growth: 0.7,
      });
    }
  }
  return out;
}

/**
 * Computes bounded (+/- 10-20%) ecological modifiers from back-wall material, upper water vein,
 * and living wall flora. Guarantees zero numerical explosion even at 100% max wall coverage.
 */
export function computeBackWallEcoModifiers(
  wallStyle: BackWallStyle,
  upperWater: UpperWaterStyle,
  plants: readonly WallPlantInstance[]
): BackWallEcoModifiers {
  let mediaBioBonus = 0.02;
  let moldMultiplier = 1.0;
  let wallGrowthMultiplier = 1.0;
  let evapReduction = 0;

  if (wallStyle === 'bark_fiber') {
    mediaBioBonus = 0.02;
    moldMultiplier = 1.15;
    wallGrowthMultiplier = 1.18;
    evapReduction += 0.04;
  } else if (wallStyle === 'slate_cliff') {
    mediaBioBonus = 0.04;
    moldMultiplier = 0.82;
    wallGrowthMultiplier = 0.96;
  } else {
    // volcanic_wall
    mediaBioBonus = 0.12;
    moldMultiplier = 0.9;
    wallGrowthMultiplier = 1.05;
    evapReduction += 0.08;
  }

  let flowAerationBonus = 0;
  if (upperWater === 'high_cascade') {
    flowAerationBonus = 0.12;
    evapReduction += 0.06;
  } else if (upperWater === 'seep_curtain') {
    flowAerationBonus = 0.04;
    evapReduction += 0.08;
    wallGrowthMultiplier += 0.1;
  }

  let rawFloraU = 0;
  for (let i = 0; i < plants.length; i++) {
    const g = clamp(plants[i].growth, 0.1, 1.0);
    const weight =
      plants[i].species === 'velvet_moss'
        ? 0.28
        : plants[i].species === 'wall_fern'
          ? 0.25
          : plants[i].species === 'hanging_vine'
            ? 0.22
            : 0.2;
    rawFloraU += g * weight;
  }
  // Hard cap wallFloraBiomassU at 2.0 so wall flora complements rather than replaces aquatic stems
  const wallFloraBiomassU = Math.round(Math.min(2.0, rawFloraU) * 100) / 100;
  evapReduction += Math.min(0.11, wallFloraBiomassU * 0.055);
  const humidityEvapMultiplier = Math.round(clamp(1 - evapReduction, 0.75, 1.0) * 1000) / 1000;

  return {
    mediaBioBonus,
    flowAerationBonus,
    wallFloraBiomassU,
    humidityEvapMultiplier,
    moldMultiplier,
    wallGrowthMultiplier: Math.round(clamp(wallGrowthMultiplier, 0.9, 1.3) * 100) / 100,
  };
}

/**
 * Advances living wall plant growth based on ambient humidity and light (gently slows/wilts if dry).
 */
export function stepWallFloraGrowth(
  plants: WallPlantInstance[],
  humidityPct: number,
  lightFactor: number,
  wallGrowthMult: number,
  dtSec: number
): void {
  const dt = clamp(Number.isFinite(dtSec) ? dtSec : 0, 0, 10);
  if (dt <= 0) return;
  const humidOk = humidityPct >= 62;
  const veryDry = humidityPct < 48;
  for (let i = 0; i < plants.length; i++) {
    const p = plants[i];
    if (veryDry) {
      p.growth = clamp(p.growth - 0.0025 * dt, 0.22, 1.0);
    } else if (humidOk) {
      const humFactor = clamp((humidityPct - 55) / 35, 0.2, 1.0);
      const lightBoost = p.species === 'velvet_moss' ? 0.6 + 0.4 * lightFactor : 0.35 + 0.65 * lightFactor;
      p.growth = clamp(p.growth + 0.0045 * humFactor * lightBoost * wallGrowthMult * dt, 0.2, 1.0);
    }
  }
}

/**
 * Plants (or replaces) a wall flora specimen on the specified anchor, starting as a young shoot (growth 0.35).
 */
export function plantOnWallAnchor(
  plants: WallPlantInstance[],
  anchorId: string,
  species: WallFloraSpecies
): { plants: WallPlantInstance[]; replaced: boolean } {
  const next = plants.map((p) => ({ ...p }));
  for (let i = 0; i < next.length; i++) {
    if (next[i].anchorId === anchorId) {
      next[i] = { anchorId, species, growth: 0.35 };
      return { plants: next, replaced: true };
    }
  }
  next.push({ anchorId, species, growth: 0.35 });
  return { plants: next, replaced: false };
}

/**
 * Trims or removes a wall plant on the given anchor.
 */
export function trimWallAnchor(
  plants: WallPlantInstance[],
  anchorId: string
): { plants: WallPlantInstance[]; removed: boolean } {
  const next: WallPlantInstance[] = [];
  let removed = false;
  for (let i = 0; i < plants.length; i++) {
    if (plants[i].anchorId === anchorId) {
      removed = true;
    } else {
      next.push({ ...plants[i] });
    }
  }
  return { plants: next, removed };
}

/**
 * Sanitizes persisted wall plants array (safe for older or corrupted saves).
 */
export function sanitizeWallPlants(
  raw: unknown,
  validAnchors: readonly WallAnchor[]
): WallPlantInstance[] {
  if (!Array.isArray(raw)) return createDefaultStarterWallPlants(validAnchors);
  const validIds: Record<string, boolean> = {};
  for (let i = 0; i < validAnchors.length; i++) validIds[validAnchors[i].id] = true;
  const seen: Record<string, boolean> = {};
  const out: WallPlantInstance[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i] as Partial<WallPlantInstance> | null;
    if (!item || typeof item.anchorId !== 'string' || !validIds[item.anchorId] || seen[item.anchorId]) {
      continue;
    }
    const sp = item.species;
    if (sp !== 'wall_fern' && sp !== 'hanging_vine' && sp !== 'velvet_moss' && sp !== 'mini_bromeliad') {
      continue;
    }
    const g = typeof item.growth === 'number' && Number.isFinite(item.growth) ? clamp(item.growth, 0.2, 1.0) : 0.65;
    seen[item.anchorId] = true;
    out.push({ anchorId: item.anchorId, species: sp, growth: g });
  }
  return out;
}
