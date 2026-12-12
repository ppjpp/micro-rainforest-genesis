import { LightingPreset, PALETTE, WATER_Y, WORLD_H, WORLD_W } from './palette';
import {
  computeAmphibiousZone,
  createAmphibiousCritterVariant,
  createInitialAmphibiousCritters,
  dismissCritterHalo,
  stepAmphibiousCritters,
  type AmphibiousCritter,
  type AmphibiousSpecies,
} from '../engine/AmphibiousCritters';
import { getSpeciesFoodInterest } from '../engine/SpeciesEcology';
import type { RareHighlightId } from '../engine/CareMomentum';
import type { ForestReactionCue } from '../engine/CutsceneDirector';
import {
  computeRecipeChemistrySummary,
  getRecipeWaterY,
  sampleDrainageAt,
  type FocalFeature,
  type StarterFaunaId,
  type StarterFloraId,
  type WaterSourceType,
  type WorldRecipe,
} from './WorldRecipe';

export interface TapInspectHit {
  targetId: string;
  x: number;
  y: number;
  hadHalo: boolean;
}

export interface EcoInitOptions {
  waterY?: number;
  recipe?: WorldRecipe;
  showcaseMaximal?: boolean;
  emptyFlora?: boolean;
  emptyFauna?: boolean;
}

export type StemSpecies = 'rotala' | 'ludwigia' | 'vallisneria' | 'anubias' | 'marimo';
export type FrogSpecies = 'cobalt' | 'golden';
export type FlytrapState = 'open' | 'snap' | 'closed' | 'digest';
export type DartFrogState = 'idle' | 'stalk' | 'crouch' | 'leap' | 'tongue' | 'bathing' | 'sleep';

export interface StemPlant {
  id: number;
  species: StemSpecies;
  x: number;
  baseY: number;
  depth: 'back' | 'front';
  segments: number;
  maxSegments: number;
  segLen: number;
  phase: number;
  regrowTimer: number;
  oxygenTimer: number;
}

export interface HangingVine {
  id: number;
  x: number;
  anchorY: number;
  segments: number;
  maxSegments: number;
  segLen: number;
  phase: number;
  regrowTimer: number;
}

export interface FloatingPlant {
  x: number;
  vx: number;
  width: number;
  roots: number[];
  phase: number;
}

export interface CutFragment {
  kind: 'water' | 'air';
  color: string;
  tipColor: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  age: number;
  life: number;
  phase: number;
}

export interface FoodPellet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  settled: boolean;
  eaten: boolean;
  age: number;
}

export interface DryLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  inWater: boolean;
  settled: boolean;
  phase: number;
  shade: 0 | 1 | 2;
  age: number;
  life: number;
  tanninReleased: boolean;
  lastAquaticEater?: 'shrimp' | 'snail' | 'stiphodon_goby';
}

export interface FruitFly {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  anchorX: number;
  anchorY: number;
  phase: number;
  caught: boolean;
  age: number;
}

export interface VenusFlytrap {
  id: number;
  x: number;
  y: number;
  state: FlytrapState;
  stateTimer: number;
}

export interface FrogPerch {
  x: number;
  y: number;
  depth: 'mid' | 'front';
  isShelter?: boolean;
}

export interface DartFrog {
  species: FrogSpecies;
  x: number;
  y: number;
  depth: 'mid' | 'front';
  facing: 1 | -1;
  state: DartFrogState;
  stateTimer: number;
  blinkTimer: number;
  perchIdx: number;
  allowedPerches: number[];
  shelterPerchIdx: number;
  canBathe: boolean;
  hopFrom: { x: number; y: number };
  hopTo: { x: number; y: number };
  hopProgress: number;
  hopIntoBath: boolean;
  tongueTarget: { x: number; y: number } | null;
  tongueProgress: number;
  isHiding?: boolean;
  gen?: number;
  juvenileProgress?: number;
}

export interface Tetra {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  flipCooldown: number;
  phase: number;
  depth: 'back' | 'front';
  gasping?: boolean;
  gen?: number;
  juvenileProgress?: number;
}

export interface GlowLimpet {
  x: number;
  y: number;
  dir: 1 | -1;
  speed: number;
  minX: number;
  maxX: number;
  glowBoost: number;
  phase: number;
  depth: 'back' | 'front';
  gen?: number;
  juvenileProgress?: number;
}

export interface Shrimp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  mode: 'forage' | 'dart' | 'rest' | 'flee' | 'graze';
  timer: number;
  phase: number;
  depth: 'back' | 'front';
  grazeTarget?: { x: number; y: number } | null;
  berried?: boolean;
}

export interface Snail {
  x: number;
  y: number;
  dir: 1 | -1;
  pendingDir: 1 | -1;
  turnTimer: number;
  tuckTimer: number;
  minX: number;
  maxX: number;
  gen?: number;
  juvenileProgress?: number;
}

export type BreedingPrecursorSpecies =
  | 'tetra'
  | 'mystery_snail'
  | 'glow_limpet'
  | 'stiphodon_goby'
  | 'vampire_crab'
  | 'fire_newt'
  | 'day_gecko'
  | 'tree_snail';

export interface BreedingPrecursor {
  species: BreedingPrecursorSpecies;
  startedDay: number;
  durationDays: number;
  x: number;
  y: number;
  nextGen: number;
}

export interface DayGecko {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  angle: number;
  facing: 1 | -1;
  state: 'climb' | 'perch' | 'hunt' | 'sleep';
  stateTimer: number;
  headTilt: number;
  phase: number;
  gen?: number;
  juvenileProgress?: number;
}

export interface TreeSnail {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  tucked: boolean;
  tuckTimer: number;
  phase: number;
  gen?: number;
  juvenileProgress?: number;
}

export interface MossDroplet {
  x: number;
  y: number;
  vy: number;
  radius: number;
}

export interface BackwallSeepage {
  x: number;
  topY: number;
  bottomY: number;
  age: number;
  life: number;
  phase: number;
}

export interface Isopod {
  x: number;
  y: number;
  dir: 1 | -1;
  pendingDir: 1 | -1;
  turnTimer: number;
  rollTimer: number;
  minX: number;
  maxX: number;
  path: 'arch' | 'shelf';
  phase: number;
}

export interface OxygenBubble {
  x: number;
  y: number;
  vy: number;
  phase: number;
  bright: boolean;
}

export interface WaterRipple {
  x: number;
  radius: number;
  age: number;
  life: number;
}

export interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  age: number;
  life: number;
  gravity: number;
}

export interface DustMote {
  x: number;
  y: number;
  vy: number;
  phase: number;
}

export interface Firefly {
  bx: number;
  by: number;
  x: number;
  y: number;
  phase: number;
  warm: boolean;
}

export interface BioSpore {
  x: number;
  y: number;
  vy: number;
  phase: number;
  cyan: boolean;
  age: number;
  life: number;
}

export interface AerialFern {
  x: number;
  y: number;
  fronds: number;
  scale: number;
  phase: number;
}

export interface MushroomCluster {
  x: number;
  y: number;
  type: 'cyan' | 'amber';
}

export interface MorphoButterfly {
  x: number;
  y: number;
  facing: 1 | -1;
  wingPhase: number;
  state: 'fly' | 'perched';
  timer: number;
  flightTime: number;
}

export interface EcoSoundHooks {
  onWaterDrop?: () => void;
  onSnip?: () => void;
  onTongueSnap?: () => void;
  onTrapSnap?: () => void;
  onScrub?: () => void;
  onPlantSilt?: () => void;
  onMossTap?: () => void;
  onFrogCroak?: () => void;
  onFrogChorus?: () => void;
  onPaintMoss?: (wx: number, wy: number, layer: 1 | 2) => boolean;
  resolveSurfaceY?: (wx: number, hintY: number) => number;
  resolveSurfacePoint?: (wx: number, hintY: number, searchRadius?: number) => { x: number; y: number } | null;
  resolveUndersidePoint?: (wx: number, hintY: number, searchRadius?: number) => { x: number; y: number } | null;
  getWaterfallX?: () => number;
  getShoreLandings?: () => readonly { x: number; y: number }[];
  getWaterfallLedges?: () => readonly { x: number; y: number }[];
}

type Step7ArrivalItem =
  | { species: 'tetra'; entity: Tetra; delay: number; wx: number; wy: number; isAquatic: true }
  | { species: 'shrimp'; entity: Shrimp; delay: number; wx: number; wy: number; isAquatic: true }
  | { species: 'snail'; entity: Snail; delay: number; wx: number; wy: number; isAquatic: true }
  | { species: 'glow_limpet'; entity: GlowLimpet; delay: number; wx: number; wy: number; isAquatic: true }
  | { species: 'tree_snail'; entity: TreeSnail; delay: number; wx: number; wy: number; isAquatic: false }
  | {
      species: 'vampire_crab' | 'fire_newt' | 'stiphodon_goby';
      entity: AmphibiousCritter;
      delay: number;
      wx: number;
      wy: number;
      isAquatic: boolean;
    };

export const GRID_COLS = 64;
export const GRID_ROWS = 38;
export const CELL_PX = 10;

export const BROMELIAD_POS = { x: 256, y: 162 };
export const DENDROBIUM_POS = { x: 356, y: 128 };
export const TREE_FROG_POS = { x: 394, y: 94 };

export const JEWEL_ORCHIDS = [
  { x: 164, y: 206 },
  { x: 432, y: 182 },
];

export const FITTONIA_CLUSTERS = [
  { x: 112, y: 158 },
  { x: 296, y: 204 },
  { x: 544, y: 184 },
];

export const SHELF_FUNGI = [
  { x: 244, y: 174 },
  { x: 318, y: 162 },
];

export const MUSHROOM_CLUSTERS: MushroomCluster[] = [
  { x: 136, y: 204, type: 'cyan' },
  { x: 336, y: 202, type: 'cyan' },
  { x: 474, y: 182, type: 'amber' },
  { x: 564, y: 112, type: 'cyan' },
];

const BASE_PERCHES: FrogPerch[] = [
  { x: 222, y: 178, depth: 'front' }, // 0: Central sunlit bogwood arch
  { x: 296, y: 156, depth: 'front' }, // 1: Arch summit beside bromeliad
  { x: 118, y: 160, depth: 'mid' }, // 2: Waterfall mid ledge
  { x: 180, y: 205, depth: 'mid', isShelter: true }, // 3: Cobalt night shelter on cliff terrace
  { x: 328, y: 202, depth: 'front' }, // 4: Central rock promontory near glow mushrooms
  { x: 446, y: 218, depth: 'front' }, // 5: Foreground right rock bridge spur (golden start)
  { x: 498, y: 180, depth: 'mid' }, // 6: Right sunlit shelf
  { x: 536, y: 110, depth: 'mid', isShelter: true }, // 7: Golden night shelter on upper right ledge
  { x: 36, y: 230, depth: 'front' }, // 8: Left foreground rock shelf
  { x: 598, y: 186, depth: 'front' }, // 9: Far right rock overlook
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function getStemJoints(
  p: StemPlant,
  elapsed: number,
  windWaveX: number,
  windEnergy: number
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [{ x: p.x, y: p.baseY }];
  const flex = p.species === 'vallisneria' ? 1.45 : p.species === 'rotala' ? 1.0 : p.species === 'ludwigia' ? 0.78 : 0.35;
  const gustLocal = Math.max(0, 1 - Math.abs(p.x - windWaveX) / 110) * windEnergy;
  let cx = p.x;
  let cy = p.baseY;
  for (let i = 1; i <= p.segments; i++) {
    const tNorm = i / Math.max(1, p.maxSegments);
    const currentSway = Math.sin(elapsed * 2.1 - i * 0.45 + p.phase) * (0.5 + tNorm * 1.25) * flex;
    const windPush = gustLocal * (1.35 + tNorm * 2.6) * flex;
    cx += (currentSway + windPush) * 0.48;
    cy -= p.segLen;
    pts.push({ x: cx, y: cy });
  }
  return pts;
}

export function getVineJoints(
  v: HangingVine,
  elapsed: number,
  windWaveX: number,
  windEnergy: number
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [{ x: v.x, y: v.anchorY }];
  const gustLocal = Math.max(0, 1 - Math.abs(v.x - windWaveX) / 115) * windEnergy;
  let cx = v.x;
  let cy = v.anchorY;
  for (let i = 1; i <= v.segments; i++) {
    const tNorm = i / Math.max(1, v.segments);
    const sway = Math.sin(elapsed * 1.75 - i * 0.4 + v.phase) * (0.4 + tNorm * 1.35);
    const windBend = (0.45 + windEnergy * 1.8 + gustLocal * 4.2) * Math.pow(tNorm, 0.85);
    cx += (sway + windBend) * 0.55;
    cy += v.segLen - Math.min(1.2, gustLocal * 0.4);
    pts.push({ x: cx, y: cy });
  }
  return pts;
}

function distPointToSegSq(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-4) return (px - ax) * (px - ax) + (py - ay) * (py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const dx = px - (ax + t * abx);
  const dy = py - (ay + t * aby);
  return dx * dx + dy * dy;
}

export const STEP6_FLORA_CAPS: Record<StarterFloraId, number> = {
  orchid: 2,
  bromeliad: 2,
  pitcher: 3,
  monstera: 3,
  flytrap: 3,
  rotala: 5,
  vallisneria: 5,
  anubias: 5,
  carpet: 5,
};

export const PLAY_MAX_STEMS = 18;
export const PLAY_MAX_STEMS_PER_SPECIES = 6;
export const PLAY_MAX_VINES = 8;
export const PLAY_STEM_MIN_SPACING_PX = 14;
export const PLAY_VINE_MIN_SPACING_PX = 18;

export interface FloraLayoutSnapshot {
  hasBromeliad: boolean;
  bromeliadPos: { x: number; y: number };
  bromeliadMinis: Array<{ x: number; y: number }>;
  hasDendrobium: boolean;
  dendrobiumPos: { x: number; y: number };
  extraDendrobiums: Array<{ x: number; y: number }>;
  jewelOrchids: Array<{ x: number; y: number }>;
  pitcherPlants: Array<{ x: number; y: number; phase: number }>;
  monsteraLeaves: Array<{ x: number; y: number; side: 'left' | 'right' }>;
  flytraps: Array<{ x: number; y: number }>;
  stems: Array<{ species: StemSpecies; x: number; baseY: number; depth: 'back' | 'front'; segments: number; maxSegments: number; segLen: number }>;
}

export class EcosystemEngine {
  public readonly sandProfile: Float32Array;
  public readonly surfaceTopMask: Uint8Array;
  private hooks: EcoSoundHooks;

  public lighting: LightingPreset = 'day';
  public lightBlend = 0;
  public elapsed = 0;

  public isMisting = false;
  public isFanning = false;
  public windEnergy = 0;
  public windWaveX = -80;
  public bromeliadWater = 0.28;
  public humidityPct = 86;
  public baseHumidity = 86;
  public algaeRisk = 0.45;
  public moldRisk = 0.25;
  public whiteMold = 0;
  public hasSpringtail = true;
  public lidOpenPct = 60;
  public floraAgeDays = 0;
  public pruneVitality = 1.0;
  public dissolvedPelletCount = 0;
  public eatenFeedEvents: Array<{ species: string; foodType: 'pellet' | 'fly' }> = [];
  public speciesSpeedMult: Record<string, number> = {};
  public speciesSatiety: Record<string, number> = {};
  public frogFloraBonus = 0;
  public waterSource: WaterSourceType = 'rainwater';
  public focalFeature: FocalFeature = 'tiered_falls';
  public drainageProfile: number[] = new Array(16).fill(1);
  public valleyTargetX = 320;

  public readonly waterY: number;
  public waterTannin = 0;
  public waterBloom = 0;
  public woodBiofilm = 0;
  public brownAlgaeLevel = 0;
  public greenWater = 0;
  public duckweedCover = 0.12;
  public fishStress = 0;
  public ammoniaLevel = 0;
  public nitrateLevel = 12;
  public nitriteLevel = 0;
  public dissolvedO2 = 7.5;
  public cyclingMaturity = 1.0;
  public flowIntensity = 1.0;
  public tongueCatchCount = 0;
  public trapSnapCount = 0;
  public shrimpGrazingCount = 0;
  public isopodRollCount = 0;
  public frogBathingCount = 0;
  public lastCutSpeciesCounts: Record<string, number> = {};
  public prunedCount = 0;
  public lastUprootedCount = 0;
  public lastShapedCount = 0;
  public lastPlantRejectReason: string | null = null;
  public hasTadpole = false;
  public hasTreeFrog = true;
  public hasDendrobium = true;
  public hasBromeliad = true;
  public morpho: MorphoButterfly | null = null;
  public satietyLevel = 80;
  public ecoHighlightActive = false;

  public setVisualEcoMood(satietyPct: number, highlightActive: boolean): void {
    this.satietyLevel = Math.max(0, Math.min(100, satietyPct));
    this.ecoHighlightActive = highlightActive;
  }
  public monsteraLeaves: Array<{ x: number; y: number; side: 'left' | 'right' }> = [];
  public pitcherPlants: Array<{ x: number; y: number; phase: number }> = [];
  public bromeliadMinis: Array<{ x: number; y: number }> = [];
  public lotusPads: Array<{ x: number; phase: number }> = [];

  public glassAlgae = new Float32Array(GRID_COLS * GRID_ROWS);
  public glassFog = new Float32Array(GRID_COLS * GRID_ROWS);
  public brushPos: { x: number; y: number; active: boolean } = { x: 320, y: 190, active: false };

  public bromeliadPos = { x: BROMELIAD_POS.x, y: BROMELIAD_POS.y };
  public dendrobiumPos = { x: DENDROBIUM_POS.x, y: DENDROBIUM_POS.y };
  public extraDendrobiums: Array<{ x: number; y: number }> = [];
  public treeFrogPos = { x: TREE_FROG_POS.x, y: TREE_FROG_POS.y };
  public jewelOrchids: Array<{ x: number; y: number }> = [];
  public fittonias: Array<{ x: number; y: number }> = [];
  public shelfFungi = SHELF_FUNGI;
  public mushroomClusters: MushroomCluster[] = [];
  public frogPerches: FrogPerch[] = [];
  public ferns: AerialFern[] = [];

  public stems: StemPlant[] = [];
  public vines: HangingVine[] = [];
  public floaters: FloatingPlant[] = [];
  public cutFragments: CutFragment[] = [];
  public pellets: FoodPellet[] = [];
  public dryLeaves: DryLeaf[] = [];
  public fruitFlies: FruitFly[] = [];
  public flytraps: VenusFlytrap[] = [];
  public frogs: DartFrog[] = [];
  public tetras: Tetra[] = [];
  public glowLimpets: GlowLimpet[] = [];
  public shrimps: Shrimp[] = [];
  public snails: Snail[] = [];
  public isopods: Isopod[] = [];
  public amphibiousCritters: AmphibiousCritter[] = [];
  public dayGeckos: DayGecko[] = [];
  public treeSnails: TreeSnail[] = [];
  public mossDroplets: MossDroplet[] = [];
  public backwallSeepage: BackwallSeepage[] = [];
  public breedingPrecursors: BreedingPrecursor[] = [];
  public pendingLineageRetirements: Array<{ species: string }> = [];
  public faunaHaloMap: Record<string, boolean> = {};
  private recentMistSec = 0;
  private dropletCuriosity: { x: number; timer: number } | null = null;
  public shoreBathPos = { x: 248, y: WATER_Y - 1 };

  public bubbles: OxygenBubble[] = [];
  public ripples: WaterRipple[] = [];
  public particles: PixelParticle[] = [];
  public dustMotes: DustMote[] = [];
  public fireflies: Firefly[] = [];
  public spores: BioSpore[] = [];
  public waterTempC = 24.0;
  public rotalaRedness = 0.85;
  public mossDryness = 0.0;
  public organicFlocs: Array<{ x: number; y: number; age: number; life: number }> = [];

  private nextId = 1;
  private wildFlyTimer = 4.5;
  private mistTimer = 0;
  private waterfallBubbleTimer = 0;
  private dewTimer = 2.6;
  private sporeTimer = 0.4;
  private sulfideTimer = 2.8;
  private pendingStep7Arrivals: Step7ArrivalItem[] = [];
  private step7ArrivalSfxCooldown = 0;

  constructor(
    sandProfile: Float32Array,
    surfaceTopMask: Uint8Array,
    hooks: EcoSoundHooks = {},
    options: EcoInitOptions = {}
  ) {
    this.sandProfile = sandProfile;
    this.surfaceTopMask = surfaceTopMask;
    this.hooks = hooks;
    this.waterY = options.waterY ?? (options.recipe ? getRecipeWaterY(options.recipe.enclosure) : WATER_Y);

    let deepestY = -1;
    for (let x = 84; x <= WORLD_W - 84; x += 4) {
      const sy = this.sandProfile[x] ?? 320;
      if (sy > deepestY) {
        deepestY = sy;
        this.valleyTargetX = x;
      }
    }

    if (options.recipe) {
      const chem = computeRecipeChemistrySummary(options.recipe);
      this.flowIntensity =
        (options.recipe.flowLevel === 'rapids' ? 1.45 : options.recipe.flowLevel === 'waterfall_mid' ? 1.0 : 0.35) +
        (options.recipe.focalFeature === 'tiered_falls' ? 0.14 : 0);
      this.waterTannin = options.showcaseMaximal ? 0.22 : chem.tanninStrength * 0.4;
      this.baseHumidity = chem.baseHumidity;
      this.humidityPct = this.baseHumidity;
      this.lidOpenPct = options.recipe.lidOpenPct;
      this.algaeRisk = chem.algaeRisk;
      this.moldRisk = chem.moldRisk;
      this.hasSpringtail = options.recipe.microbePioneers.indexOf('springtail') !== -1;
      this.waterSource = options.recipe.waterSource;
      this.focalFeature = options.recipe.focalFeature;
      this.drainageProfile = (options.recipe.drainageProfile ?? new Array(16).fill(1)).slice(0, 16);
    }

    this.seedBaseLandmarks();
    if (!options.emptyFlora) {
      this.applyStarterFlora(
        options.recipe?.starterFlora ?? ['rotala', 'vallisneria', 'anubias', 'bromeliad', 'flytrap', 'orchid', 'monstera', 'pitcher', 'carpet'],
        Boolean(options.showcaseMaximal),
        options.recipe?.microbePioneers.indexOf('biolum_spore') !== -1
      );
    } else {
      this.hasBromeliad = false;
      this.hasDendrobium = false;
      this.morpho = null;
    }
    if (!options.emptyFauna) {
      this.applyStarterFauna(
        options.recipe?.starterFauna ?? [
          'tetra',
          'glow_limpet',
          'shrimp',
          'snail',
          'cobalt_frog',
          'golden_frog',
          'vampire_crab',
          'fire_newt',
          'stiphodon_goby',
        ],
        Boolean(options.showcaseMaximal),
        options.recipe?.microbePioneers.indexOf('biolum_spore') !== -1
      );
    } else {
      this.hasTreeFrog = false;
    }
    this.seedAtmosphere(Boolean(options.showcaseMaximal), options.emptyFauna ? false : true);
  }

  private sandAt(x: number): number {
    const ix = Math.max(0, Math.min(WORLD_W - 1, Math.round(x)));
    return this.sandProfile[ix] ?? 326;
  }

  private surfaceAt(x: number, hintY: number): number {
    return this.hooks.resolveSurfaceY ? this.hooks.resolveSurfaceY(x, hintY) : hintY;
  }

  private surfacePointAt(x: number, hintY: number, searchRadius = 84): { x: number; y: number } | null {
    if (this.hooks.resolveSurfacePoint) {
      return this.hooks.resolveSurfacePoint(x, hintY, searchRadius);
    }
    return { x, y: this.surfaceAt(x, hintY) };
  }

  private undersidePointAt(x: number, hintY: number, searchRadius = 84): { x: number; y: number } | null {
    if (this.hooks.resolveUndersidePoint) {
      return this.hooks.resolveUndersidePoint(x, hintY, searchRadius);
    }
    return { x, y: hintY };
  }

  private seedBaseLandmarks(): void {
    const brom = this.surfacePointAt(BROMELIAD_POS.x, BROMELIAD_POS.y, 110);
    const dend = this.surfacePointAt(DENDROBIUM_POS.x, DENDROBIUM_POS.y, 110);
    const tfrog = this.surfacePointAt(TREE_FROG_POS.x, TREE_FROG_POS.y, 110);
    this.bromeliadPos = brom ?? { x: BROMELIAD_POS.x, y: this.surfaceAt(BROMELIAD_POS.x, BROMELIAD_POS.y) };
    this.dendrobiumPos = dend ?? { x: DENDROBIUM_POS.x, y: this.surfaceAt(DENDROBIUM_POS.x, DENDROBIUM_POS.y) };
    this.treeFrogPos = tfrog ?? { x: TREE_FROG_POS.x, y: this.surfaceAt(TREE_FROG_POS.x, TREE_FROG_POS.y) };

    const anchoredShelf: Array<{ x: number; y: number }> = [];
    for (const sf of SHELF_FUNGI) {
      const pt = this.surfacePointAt(sf.x, sf.y, 92);
      if (pt) anchoredShelf.push({ x: pt.x, y: pt.y + 4 });
    }
    this.shelfFungi = anchoredShelf;

    this.frogPerches = BASE_PERCHES.map((p) => {
      const pt = this.surfacePointAt(p.x, p.y, 96);
      return {
        x: pt ? pt.x : p.x,
        y: pt ? pt.y : this.surfaceAt(p.x, p.y),
        depth: p.depth,
        isShelter: p.isShelter,
      };
    });
    if (this.focalFeature === 'wood_arch') {
      for (const extra of [
        { x: 256, y: 146, depth: 'front' as const },
        { x: 348, y: 150, depth: 'front' as const },
      ]) {
        const pt = this.surfacePointAt(extra.x, extra.y, 64);
        if (pt) this.frogPerches.push({ x: pt.x, y: pt.y, depth: extra.depth });
      }
    }

    // Locate natural wet bank rock/root transition near waterY for dart frog shallow shore bathing
    let foundShore: { x: number; y: number } | null = null;
    const bakedLandings = this.hooks.getShoreLandings ? this.hooks.getShoreLandings() : [];
    if (bakedLandings.length > 0) {
      let best = bakedLandings[0];
      let bestDist = Math.abs(best.x - 320);
      for (let li = 1; li < bakedLandings.length; li++) {
        const d = Math.abs(bakedLandings[li].x - 320);
        if (d < bestDist) {
          bestDist = d;
          best = bakedLandings[li];
        }
      }
      foundShore = { x: best.x, y: this.waterY - 1 };
    } else {
      for (let sx = 178; sx <= 462; sx += 8) {
        const pt = this.surfacePointAt(sx, this.waterY - 2, 16);
        if (pt && pt.y >= this.waterY - 5 && pt.y <= this.waterY + 2) {
          foundShore = { x: pt.x, y: this.waterY - 1 };
          break;
        }
      }
    }
    this.shoreBathPos = foundShore ?? {
      x: Math.min(WORLD_W - 64, (this.hooks.getWaterfallX ? this.hooks.getWaterfallX() : 86) + 92),
      y: this.waterY - 1,
    };
  }

  public applyStarterFlora(
    flora: StarterFloraId[],
    maximal = false,
    hasBiolumSpores = true
  ): void {
    this.stems = [];
    this.vines = [];
    this.ferns = [];
    this.floaters = [];
    this.flytraps = [];
    this.jewelOrchids = [];
    this.extraDendrobiums = [];
    this.fittonias = [];
    this.mushroomClusters = [];
    this.monsteraLeaves = [];
    this.pitcherPlants = [];
    this.bromeliadMinis = [];
    this.lotusPads = [];

    const has = (id: StarterFloraId | StemSpecies) => flora.indexOf(id as StarterFloraId) !== -1;
    if (!maximal && flora.length === 0) {
      this.hasBromeliad = false;
      this.hasDendrobium = false;
      this.morpho = null;
      if (hasBiolumSpores) {
        for (const m of MUSHROOM_CLUSTERS) {
          const pt = this.surfacePointAt(m.x, m.y, 92);
          if (pt) this.mushroomClusters.push({ x: pt.x, y: pt.y, type: m.type });
        }
      }
      return;
    }
    this.hasBromeliad = has('bromeliad');
    this.hasDendrobium = has('orchid');
    if (maximal) this.bromeliadWater = 1.0;

    if (has('orchid') || maximal) {
      this.jewelOrchids = [];
      for (const j of JEWEL_ORCHIDS) {
        const pt = this.surfacePointAt(j.x, j.y, 92);
        if (pt) this.jewelOrchids.push(pt);
      }
      this.morpho = {
        x: this.dendrobiumPos.x - 16,
        y: this.dendrobiumPos.y - 18,
        facing: 1,
        wingPhase: 0,
        state: 'fly',
        timer: 4.0,
        flightTime: 0,
      };
    } else {
      this.morpho = null;
    }

    if (has('monstera') || maximal) {
      const mSpots: Array<{ x: number; y: number; side: 'left' | 'right' }> = [
        { x: 24, y: 66, side: 'left' },
        { x: 58, y: 122, side: 'left' },
        { x: 142, y: 168, side: 'left' },
        { x: 244, y: 84, side: 'right' },
        { x: 488, y: 128, side: 'right' },
        { x: 604, y: 68, side: 'right' },
        { x: 598, y: 162, side: 'right' },
      ];
      const monsteraLimit = maximal ? mSpots.length : 1;
      for (const ms of mSpots) {
        if (this.monsteraLeaves.length >= monsteraLimit) break;
        const isRimCorner = ms.x < 36 || ms.x > WORLD_W - 36;
        const pt = this.surfacePointAt(ms.x, ms.y, isRimCorner ? 48 : 88);
        if (pt) {
          this.monsteraLeaves.push({ x: pt.x, y: pt.y, side: ms.side });
        } else if (isRimCorner) {
          this.monsteraLeaves.push({ x: ms.x, y: ms.y, side: ms.side });
        }
      }
    }

    if (has('pitcher') || maximal) {
      const pitcherHints = [
        { x: 204, y: 184, phase: 0.4 },
        { x: 382, y: 156, phase: 1.9 },
        { x: 432, y: 146, phase: 3.1 },
      ];
      for (const ph of pitcherHints) {
        if (!maximal && this.pitcherPlants.length >= 1) break;
        const under = this.undersidePointAt(ph.x, ph.y, 96);
        if (under) {
          this.pitcherPlants.push({ x: under.x, y: under.y + 4, phase: ph.phase });
        }
      }
    }

    if (has('bromeliad') && maximal) {
      const bromMiniLimit = 2;
      for (const bHint of [
        { x: 186, y: 206 },
        { x: 454, y: 180 },
      ]) {
        if (this.bromeliadMinis.length >= bromMiniLimit) break;
        const pt = this.surfacePointAt(bHint.x, bHint.y, 92);
        if (pt) this.bromeliadMinis.push(pt);
      }
    }

    this.lotusPads = [
      { x: 188, phase: 0.3 },
      { x: 436, phase: 2.1 },
    ];
    for (const ft of FITTONIA_CLUSTERS) {
      const pt = this.surfacePointAt(ft.x, ft.y, 92);
      if (pt) this.fittonias.push(pt);
    }
    if (hasBiolumSpores) {
      for (const m of MUSHROOM_CLUSTERS) {
        const pt = this.surfacePointAt(m.x, m.y, 92);
        if (pt) this.mushroomClusters.push({ x: pt.x, y: pt.y, type: m.type });
      }
    }

    const fernSpots: Array<{ x: number; hintY: number; fronds: number; scale: number }> = [
      { x: 62, hintY: 138, fronds: 5, scale: 1.15 },
      { x: 94, hintY: 156, fronds: 5, scale: 1.1 },
      { x: 168, hintY: 146, fronds: 4, scale: 1.0 },
      { x: 244, hintY: 82, fronds: 5, scale: 1.1 },
      { x: 274, hintY: 134, fronds: 5, scale: 1.05 },
      { x: 356, hintY: 158, fronds: 5, scale: 1.1 },
      { x: 416, hintY: 122, fronds: 4, scale: 1.0 },
      { x: 452, hintY: 182, fronds: 4, scale: 0.95 },
      { x: 522, hintY: 112, fronds: 5, scale: 1.15 },
      { x: 594, hintY: 186, fronds: 4, scale: 1.0 },
      { x: 42, hintY: 224, fronds: 4, scale: 0.95 },
      { x: 492, hintY: 114, fronds: 4, scale: 1.0 },
    ];
    for (let i = 0; i < fernSpots.length; i++) {
      const f = fernSpots[i];
      if (f.hintY < this.waterY - 4) {
        const pt = this.surfacePointAt(f.x, f.hintY, 90);
        if (pt) {
          this.ferns.push({
            x: pt.x,
            y: pt.y,
            fronds: f.fronds,
            scale: f.scale,
            phase: i * 1.15,
          });
        }
      }
    }

    const initialStems: Array<{ species: StemSpecies; x: number; segs: number; max: number; depth: 'back' | 'front' }> = [
      { species: 'vallisneria', x: 52, segs: 12, max: 14, depth: 'front' },
      { species: 'anubias', x: 96, segs: 3, max: 3, depth: 'back' },
      { species: 'rotala', x: 128, segs: 11, max: 13, depth: 'back' },
      { species: 'rotala', x: 144, segs: 12, max: 13, depth: 'front' },
      { species: 'marimo', x: 168, segs: 2, max: 2, depth: 'front' },
      { species: 'anubias', x: 214, segs: 3, max: 3, depth: 'front' },
      { species: 'vallisneria', x: 256, segs: 11, max: 14, depth: 'back' },
      { species: 'rotala', x: 274, segs: 12, max: 14, depth: 'front' },
      { species: 'rotala', x: 332, segs: 10, max: 13, depth: 'back' },
      { species: 'marimo', x: 364, segs: 2, max: 2, depth: 'front' },
      { species: 'anubias', x: 398, segs: 3, max: 3, depth: 'back' },
      { species: 'vallisneria', x: 432, segs: 12, max: 14, depth: 'front' },
      { species: 'rotala', x: 462, segs: 11, max: 13, depth: 'back' },
      { species: 'marimo', x: 486, segs: 2, max: 2, depth: 'front' },
      { species: 'rotala', x: 518, segs: 12, max: 14, depth: 'front' },
      { species: 'rotala', x: 534, segs: 11, max: 13, depth: 'back' },
      { species: 'vallisneria', x: 562, segs: 12, max: 14, depth: 'front' },
      { species: 'anubias', x: 546, segs: 3, max: 3, depth: 'back' },
    ];
    if (maximal) {
      initialStems.push(
        { species: 'rotala', x: 114, segs: 13, max: 14, depth: 'back' },
        { species: 'rotala', x: 156, segs: 13, max: 14, depth: 'back' },
        { species: 'vallisneria', x: 294, segs: 13, max: 15, depth: 'back' },
        { species: 'rotala', x: 348, segs: 12, max: 14, depth: 'back' },
        { species: 'vallisneria', x: 446, segs: 13, max: 15, depth: 'back' },
        { species: 'rotala', x: 504, segs: 13, max: 14, depth: 'back' },
        { species: 'rotala', x: 550, segs: 12, max: 14, depth: 'back' },
        { species: 'marimo', x: 242, segs: 2, max: 2, depth: 'front' }
      );
    }

    const hasAnubias = has('anubias') || has('carpet');
    const stemCounts: Record<StemSpecies, number> = {
      rotala: 0,
      vallisneria: 0,
      anubias: 0,
      marimo: 0,
      ludwigia: 0,
    };
    const perStemLimit = maximal ? 99 : flora.length === 1 ? 1 : 2;
    for (const s of initialStems) {
      if (!maximal) {
        if (s.species === 'marimo') continue;
        if (s.species === 'rotala' && !has('rotala')) continue;
        if (s.species === 'vallisneria' && !has('vallisneria')) continue;
        if (s.species === 'anubias' && !hasAnubias) continue;
        if (stemCounts[s.species] >= perStemLimit) continue;
      }
      stemCounts[s.species]++;
      const localDrain = sampleDrainageAt(this.drainageProfile, s.x);
      const isAnaerobic = localDrain < 0.42;
      const maxSeg = isAnaerobic ? Math.max(2, Math.round(s.max * 0.65)) : s.max;
      const segs = Math.min(s.segs, maxSeg);
      let stemX = s.x;
      let stemBaseY = this.sandAt(s.x);
      if (s.species === 'anubias') {
        // Anchor epiphytic Anubias onto submerged rock shoulders/crevices when present instead of floating over stone faces
        const rockSeat = this.surfacePointAt(s.x, this.waterY + 26, 22);
        if (rockSeat && rockSeat.y >= this.waterY + 12 && rockSeat.y <= stemBaseY - 4) {
          stemX = rockSeat.x;
          stemBaseY = rockSeat.y + 1;
        }
      }
      this.stems.push({
        id: this.nextId++,
        species: s.species,
        x: stemX,
        baseY: stemBaseY,
        depth: s.depth,
        segments: segs,
        maxSegments: maxSeg,
        segLen: s.species === 'vallisneria' ? 4.8 : 4.5,
        phase: (stemX * 0.13) % 6.28,
        regrowTimer: 0,
        oxygenTimer: 0.4 + Math.random() * 2.0,
      });
    }

    const vineXs = [
      { x: 56, y: 116, segs: 8 },
      { x: 184, y: 150, segs: 7 },
      { x: 244, y: 84, segs: 9 },
      { x: 274, y: 132, segs: 8 },
      { x: 388, y: 148, segs: 8 },
      { x: 418, y: 122, segs: 8 },
      { x: 524, y: 112, segs: 8 },
    ];
    for (const v of vineXs) {
      const under = this.undersidePointAt(v.x, v.y, 72);
      if (!under || under.y < 36 || under.y >= this.waterY - 22) continue;
      this.vines.push({
        id: this.nextId++,
        x: under.x,
        anchorY: under.y,
        segments: v.segs,
        maxSegments: v.segs + 2,
        segLen: 4.5,
        phase: under.x * 0.07,
        regrowTimer: 0,
      });
    }

    const floatXs = maximal
      ? [140, 178, 214, 258, 308, 354, 408, 456, 502, 554]
      : [152, 206, 268, 342, 412, 492, 548];
    for (let i = 0; i < floatXs.length; i++) {
      this.floaters.push({
        x: floatXs[i],
        vx: (i % 2 === 0 ? 1 : -1) * 1.6,
        width: 5 + (i % 3) * 2,
        roots: [5 + (i % 3), 7 + (i % 2) * 2, 4 + (i % 3)],
        phase: i * 1.3,
      });
    }

    if (has('flytrap')) {
      for (const ftSpot of [
        { x: 308, y: 202 },
        { x: 512, y: 182 },
      ]) {
        if (!maximal && this.flytraps.length >= 1) break;
        const pt = this.surfacePointAt(ftSpot.x, ftSpot.y, 96);
        if (pt) {
          this.flytraps.push({ id: this.nextId++, x: pt.x, y: pt.y, state: 'open', stateTimer: 0 });
        }
      }
    }
  }

  public applyStarterFauna(
    fauna: StarterFaunaId[],
    maximal = false,
    hasBiolumSpores = true
  ): void {
    this.frogs = [];
    this.tetras = [];
    this.glowLimpets = [];
    this.shrimps = [];
    this.snails = [];
    this.isopods = [];
    this.fireflies = [];
    this.pendingStep7Arrivals = [];

    const has = (id: StarterFaunaId) => fauna.indexOf(id) !== -1;
    this.hasTreeFrog = maximal || has('cobalt_frog');
    this.hasTadpole = maximal;

    if (has('cobalt_frog')) {
      this.frogs.push({
        species: 'cobalt',
        x: this.frogPerches[0].x,
        y: this.frogPerches[0].y,
        depth: this.frogPerches[0].depth,
        facing: 1,
        state: 'idle',
        stateTimer: 2.8,
        blinkTimer: 2.2,
        perchIdx: 0,
        allowedPerches: [0, 1, 2, 3, 4, 8],
        shelterPerchIdx: 3,
        canBathe: true,
        hopFrom: { x: this.frogPerches[0].x, y: this.frogPerches[0].y },
        hopTo: { x: this.frogPerches[0].x, y: this.frogPerches[0].y },
        hopProgress: 0,
        hopIntoBath: false,
        tongueTarget: null,
        tongueProgress: 0,
      });
    }
    if (has('golden_frog')) {
      this.frogs.push({
        species: 'golden',
        x: this.frogPerches[5].x,
        y: this.frogPerches[5].y,
        depth: this.frogPerches[5].depth,
        facing: -1,
        state: 'idle',
        stateTimer: 3.4,
        blinkTimer: 3.1,
        perchIdx: 5,
        allowedPerches: [1, 4, 5, 6, 7, 9],
        shelterPerchIdx: 7,
        canBathe: true,
        hopFrom: { x: this.frogPerches[5].x, y: this.frogPerches[5].y },
        hopTo: { x: this.frogPerches[5].x, y: this.frogPerches[5].y },
        hopProgress: 0,
        hopIntoBath: false,
        tongueTarget: null,
        tongueProgress: 0,
      });
    }

    if (has('tetra')) {
      const tetraCount = maximal ? 22 : 12;
      for (let i = 0; i < tetraCount; i++) {
        const tx = 104 + ((i * 27) % 456);
        const ty = this.waterY + 14 + (i % 4) * 10;
        const facing: 1 | -1 = i % 2 === 0 ? 1 : -1;
        this.tetras.push({
          x: tx,
          y: ty,
          vx: facing * (16 + (i % 3) * 4),
          vy: ((i % 3) - 1) * 3,
          facing,
          flipCooldown: i * 0.08,
          phase: i * 0.9,
          depth: i % 3 === 0 ? 'back' : 'front',
        });
      }
    }

    if (has('shrimp')) {
      const shrimpXs = maximal
        ? [84, 114, 154, 198, 240, 278, 326, 368, 412, 456, 496, 536, 574, 602]
        : [110, 174, 232, 286, 356, 424, 488, 548];
      for (let i = 0; i < shrimpXs.length; i++) {
        const sx = shrimpXs[i];
        this.shrimps.push({
          x: sx,
          y: this.sandAt(sx) - 2,
          vx: 0,
          vy: 0,
          facing: i % 2 === 0 ? 1 : -1,
          mode: 'forage',
          timer: 1.5 + i * 0.65,
          phase: i * 1.1,
          depth: i % 3 === 1 ? 'back' : 'front',
        });
      }
    }

    if (has('snail')) {
      this.snails.push(
        { x: 242, y: this.sandAt(242) - 4, dir: 1, pendingDir: 1, turnTimer: 0, tuckTimer: 0, minX: 156, maxX: 370 },
        { x: 492, y: this.sandAt(492) - 4, dir: -1, pendingDir: -1, turnTimer: 0, tuckTimer: 0, minX: 416, maxX: 576 }
      );
    }

    if (has('glow_limpet')) {
      const limpetCount = maximal ? 4 : 3;
      for (let i = 0; i < limpetCount; i++) {
        const lx = Math.max(76, Math.min(WORLD_W - 76, 148 + i * 116));
        this.glowLimpets.push({
          x: lx,
          y: Math.max(this.waterY + 14, this.sandAt(lx) - 3),
          dir: i % 2 === 0 ? 1 : -1,
          speed: 3.4 + (i % 3) * 0.6,
          minX: Math.max(52, lx - 84),
          maxX: Math.min(WORLD_W - 52, lx + 84),
          glowBoost: 0,
          phase: i * 1.7,
          depth: i % 2 === 0 ? 'front' : 'back',
        });
      }
    }

    const isoSeeds = [
      { x: 214, y: 185, span: 55 },
      { x: 326, y: 152, span: 50 },
      { x: 486, y: 180, span: 55 },
    ];
    for (let i = 0; i < isoSeeds.length; i++) {
      const sd = isoSeeds[i];
      const pt = this.surfacePointAt(sd.x, sd.y, 44);
      if (pt && pt.y < this.waterY - 5) {
        this.isopods.push({
          x: pt.x,
          y: pt.y,
          dir: i % 2 === 0 ? 1 : -1,
          pendingDir: i % 2 === 0 ? 1 : -1,
          turnTimer: 0,
          rollTimer: 0,
          minX: Math.max(24, pt.x - sd.span),
          maxX: Math.min(WORLD_W - 24, pt.x + sd.span),
          path: 'shelf',
          phase: 0.4 + i * 1.1,
        });
      }
    }

    const ffCount = hasBiolumSpores ? (maximal ? 34 : 16) : 6;
    for (let i = 0; i < ffCount; i++) {
      const bx = 34 + ((i * 39) % (WORLD_W - 68));
      const by = 48 + ((i * 37) % Math.max(80, this.waterY - 68));
      this.fireflies.push({ bx, by, x: bx, y: by, phase: i * 0.9, warm: i % 2 === 0 });
    }

    const wfX = this.hooks.getWaterfallX ? this.hooks.getWaterfallX() : 108;
    const allAmp = createInitialAmphibiousCritters(this.waterY, wfX, WORLD_W);
    const landings = this.hooks.getShoreLandings ? this.hooks.getShoreLandings() : [];
    const selectedPrimary = maximal ? allAmp : allAmp.filter((c) => has(c.species));
    const pairedAmp: AmphibiousCritter[] = [];
    for (let ai = 0; ai < selectedPrimary.length; ai++) {
      const primary = selectedPrimary[ai];
      const z0 = computeAmphibiousZone(primary.species, 0, wfX, WORLD_W);
      primary.zoneMinX = z0.minX;
      primary.zoneMaxX = z0.maxX;
      primary.gen = 0;
      primary.juvenileProgress = 1;
      if (primary.species === 'vampire_crab' && landings.length > 0) {
        primary.x = landings[0].x;
        primary.y = Math.min(this.waterY, landings[0].y);
      }
      pairedAmp.push(primary);

      const mate = createAmphibiousCritterVariant(primary.species, this.waterY, wfX, WORLD_W, 1, {
        id: `${primary.species}_2`,
        gen: 0,
        juvenileProgress: 1,
      });
      if (mate.species === 'vampire_crab' && landings.length >= 2) {
        const farLanding = landings[landings.length - 1];
        mate.x = farLanding.x;
        mate.y = Math.min(this.waterY, farLanding.y);
      }
      pairedAmp.push(mate);
    }
    this.amphibiousCritters = pairedAmp;
    this.dayGeckos = [];
    this.treeSnails = [];
    if (has('day_gecko')) {
      this.dayGeckos.push(this.createDayGeckoInstance(0, 0, 1));
    }
    if (has('tree_snail')) {
      this.treeSnails.push(this.createTreeSnailInstance(0, 0, 1), this.createTreeSnailInstance(1, 0, 1));
    }
  }

  private seedAtmosphere(maximal: boolean, spawnInitialFly: boolean): void {
    const moteCount = maximal ? 60 : 32;
    for (let i = 0; i < moteCount; i++) {
      this.dustMotes.push({
        x: 28 + ((i * 23) % (WORLD_W - 56)),
        y: 28 + ((i * 41) % Math.max(60, this.waterY - 46)),
        vy: 2.2 + (i % 4) * 0.7,
        phase: i * 0.7,
      });
    }
    this.seedSubtleGlassAlgae();
    if (spawnInitialFly) {
      this.spawnFlyAt(296, 174);
    }
  }

  public triggerShowcaseCue(cue: 'pearling' | 'hunt' | 'mist' | 'fireflies'): void {
    if (cue === 'pearling') {
      for (const st of this.stems) {
        if (st.species === 'rotala' && st.x < 320 && this.bubbles.length < 64) {
          const joints = getStemJoints(st, this.elapsed, this.windWaveX, this.windEnergy);
          const tip = joints[joints.length - 1];
          this.bubbles.push({ x: tip.x, y: Math.max(this.waterY + 4, tip.y), vy: 18, phase: Math.random() * 6, bright: true });
        }
      }
    } else if (cue === 'hunt') {
      const cobalt = this.frogs.find((f) => f.species === 'cobalt');
      if (cobalt) {
        this.spawnFlyAt(cobalt.x + 22, Math.max(40, cobalt.y - 8));
      }
      if (this.flytraps.length > 0) {
        const t = this.flytraps[0];
        this.spawnFlyAt(t.x, t.y - 8);
      }
    } else if (cue === 'mist') {
      for (let i = 0; i < 18; i++) {
        this.particles.push({
          x: 42 + i * 28,
          y: 26,
          vx: 8,
          vy: 130 + (i % 3) * 20,
          color: '#c9f8ff',
          age: 0,
          life: 1.5,
          gravity: 40,
        });
      }
    } else if (cue === 'fireflies') {
      for (const m of this.mushroomClusters) {
        for (let i = 0; i < 4; i++) {
          this.spores.push({
            x: m.x + (i - 1.5) * 4,
            y: m.y - 8,
            vy: 12,
            phase: i,
            cyan: m.type === 'cyan',
            age: 0,
            life: 3.4,
          });
        }
      }
    }
  }

  private seedSubtleGlassAlgae(): void {
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const edgeX = c < 3 || c > GRID_COLS - 4;
        const nearWater = r >= 23 && r <= 30;
        if (edgeX && nearWater) {
          this.glassAlgae[r * GRID_COLS + c] = 0.28;
        }
        if (r < 4 || c < 2 || c > GRID_COLS - 3) {
          this.glassFog[r * GRID_COLS + c] = 0.14;
        }
      }
    }
  }

  public getAverageAlgaeAndFog(): { algaePct: number; fogPct: number } {
    let aSum = 0;
    let fSum = 0;
    let hasOutsideAlgae = false;
    const n = this.glassAlgae.length;
    for (let i = 0; i < n; i++) {
      const v = this.glassAlgae[i];
      aSum += v;
      fSum += this.glassFog[i];
      if (v > 0.001) {
        const r = Math.floor(i / GRID_COLS);
        if (r < 23 || r >= 33) {
          hasOutsideAlgae = true;
        }
      }
    }
    const algaeDenom = (hasOutsideAlgae ? n : 10 * GRID_COLS) * 0.65;
    return {
      algaePct: Math.min(100, Math.round((aSum / algaeDenom) * 100)),
      fogPct: Math.round((fSum / n) * 100),
    };
  }

  public setGlassAlgaePct(pct: number): void {
    const clampedPct = Math.max(0, Math.min(100, pct));
    const cellVal = (clampedPct / 100) * 0.65;
    this.glassAlgae.fill(0);
    if (cellVal <= 0) return;
    for (let r = 23; r < 33; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        this.glassAlgae[r * GRID_COLS + c] = cellVal;
      }
    }
  }

  public grantBreathingHalo(speciesKey: string): void {
    this.faunaHaloMap[speciesKey] = true;
  }

  public hasSpeciesHalo(speciesKey: string): boolean {
    return this.faunaHaloMap[speciesKey] === true;
  }

  public dismissSpeciesHalo(speciesKey: string): boolean {
    let wasOn = this.faunaHaloMap[speciesKey] === true;
    if (wasOn) {
      this.faunaHaloMap[speciesKey] = false;
    }
    for (let i = 0; i < this.amphibiousCritters.length; i++) {
      if (this.amphibiousCritters[i].species === speciesKey && this.amphibiousCritters[i].hasBreathingHalo) {
        this.amphibiousCritters[i].hasBreathingHalo = false;
        wasOn = true;
      }
    }
    return wasOn;
  }

  /** Clears all starter/discovery halos (used when loading an existing save so known residents don't re-trigger first-met cues). */
  public clearAllBreathingHalos(): void {
    this.faunaHaloMap = {};
    for (let i = 0; i < this.amphibiousCritters.length; i++) {
      this.amphibiousCritters[i].hasBreathingHalo = false;
    }
  }

  public inspectAt(wx: number, wy: number): TapInspectHit | null {
    for (let i = 0; i < this.dayGeckos.length; i++) {
      const g = this.dayGeckos[i];
      if (Math.hypot(g.x - wx, g.y - wy) < 22) {
        return { targetId: 'day_gecko', x: g.x, y: g.y - 4, hadHalo: this.dismissSpeciesHalo('day_gecko') };
      }
    }
    for (let i = 0; i < this.treeSnails.length; i++) {
      const ts = this.treeSnails[i];
      if (Math.hypot(ts.x - wx, ts.y - wy) < 22) {
        return { targetId: 'tree_snail', x: ts.x, y: ts.y - 4, hadHalo: this.dismissSpeciesHalo('tree_snail') };
      }
    }
    for (let i = 0; i < this.amphibiousCritters.length; i++) {
      const ac = this.amphibiousCritters[i];
      if (Math.hypot(ac.x - wx, ac.y - 4 - wy) < 20) {
        const hadCritterHalo = dismissCritterHalo(this.amphibiousCritters, ac.id);
        const hadSpeciesHalo = this.dismissSpeciesHalo(ac.species);
        return { targetId: ac.species, x: ac.x, y: ac.y - 4, hadHalo: hadCritterHalo || hadSpeciesHalo };
      }
    }

    for (const f of this.frogs) {
      if (Math.hypot(f.x - wx, f.y - 6 - wy) < 21) {
        const sp = f.species === 'cobalt' ? 'cobalt_dart' : 'golden_dart';
        const hadHalo = this.dismissSpeciesHalo(sp) || this.dismissSpeciesHalo(`${f.species}_frog`);
        return { targetId: sp, x: f.x, y: f.y - 6, hadHalo };
      }
    }

    if (this.hasTreeFrog && Math.hypot(this.treeFrogPos.x - wx, this.treeFrogPos.y - 6 - wy) < 16) {
      return {
        targetId: 'treefrog',
        x: this.treeFrogPos.x,
        y: this.treeFrogPos.y - 6,
        hadHalo: this.dismissSpeciesHalo('treefrog'),
      };
    }

    if (this.morpho && Math.hypot(this.morpho.x - wx, this.morpho.y - 2 - wy) < 18) {
      return {
        targetId: 'morpho',
        x: this.morpho.x,
        y: this.morpho.y - 2,
        hadHalo: this.dismissSpeciesHalo('morpho'),
      };
    }

    for (const iso of this.isopods) {
      if (Math.hypot(iso.x - wx, iso.y - 3 - wy) < 20) {
        return {
          targetId: 'rubber_isopod',
          x: iso.x,
          y: iso.y - 3,
          hadHalo: this.dismissSpeciesHalo('rubber_isopod'),
        };
      }
    }

    for (const sn of this.snails) {
      if (Math.hypot(sn.x - wx, sn.y - 4 - wy) < 20) {
        return {
          targetId: 'mystery_snail',
          x: sn.x,
          y: sn.y - 4,
          hadHalo: this.dismissSpeciesHalo('mystery_snail'),
        };
      }
    }

    for (const sh of this.shrimps) {
      if (Math.hypot(sh.x - wx, sh.y - 2 - wy) < 20) {
        return {
          targetId: 'cherry_shrimp',
          x: sh.x,
          y: sh.y - 2,
          hadHalo: this.dismissSpeciesHalo('cherry_shrimp'),
        };
      }
    }

    for (const te of this.tetras) {
      if (Math.hypot(te.x - wx, te.y - wy) < 20) {
        return {
          targetId: 'tetra',
          x: te.x,
          y: te.y,
          hadHalo: this.dismissSpeciesHalo('tetra'),
        };
      }
    }

    for (const l of this.glowLimpets) {
      if (Math.hypot(l.x - wx, l.y - 2 - wy) < 20) {
        return {
          targetId: 'glow_limpet',
          x: l.x,
          y: l.y - 2,
          hadHalo: this.dismissSpeciesHalo('glow_limpet'),
        };
      }
    }

    for (const trap of this.flytraps) {
      if (Math.hypot(trap.x - wx, trap.y - 8 - wy) < 17) {
        return { targetId: 'venus_flytrap', x: trap.x, y: trap.y - 8, hadHalo: false };
      }
    }
    for (const pp of this.pitcherPlants) {
      if (Math.hypot(pp.x - wx, pp.y - wy) < 18) {
        return { targetId: 'pitcher_plant', x: pp.x, y: pp.y, hadHalo: false };
      }
    }
    for (const mn of this.monsteraLeaves) {
      if (Math.hypot(mn.x - wx, mn.y - wy) < 22) {
        return { targetId: 'monstera', x: mn.x, y: mn.y, hadHalo: false };
      }
    }
    for (const ft of this.fittonias) {
      if (Math.hypot(ft.x - wx, ft.y - wy) < 14) {
        return { targetId: 'fittonia', x: ft.x, y: ft.y, hadHalo: false };
      }
    }
    if (this.hasDendrobium && Math.hypot(this.dendrobiumPos.x - wx, this.dendrobiumPos.y - wy) < 22) {
      return { targetId: 'orchid', x: this.dendrobiumPos.x, y: this.dendrobiumPos.y, hadHalo: false };
    }
    for (const ex of this.extraDendrobiums) {
      if (Math.hypot(ex.x - wx, ex.y - wy) < 22) {
        return { targetId: 'orchid', x: ex.x, y: ex.y, hadHalo: false };
      }
    }
    for (const jo of this.jewelOrchids) {
      if (Math.hypot(jo.x - wx, jo.y - wy) < 15) {
        return { targetId: 'orchid', x: jo.x, y: jo.y, hadHalo: false };
      }
    }
    if (this.hasBromeliad && Math.hypot(this.bromeliadPos.x - wx, this.bromeliadPos.y - 4 - wy) < 22) {
      return { targetId: 'bromeliad', x: this.bromeliadPos.x, y: this.bromeliadPos.y - 4, hadHalo: false };
    }
    for (const bm of this.bromeliadMinis) {
      if (Math.hypot(bm.x - wx, bm.y - wy) < 14) {
        return { targetId: 'bromeliad', x: bm.x, y: bm.y, hadHalo: false };
      }
    }
    for (const mu of this.mushroomClusters) {
      if (Math.hypot(mu.x - wx, mu.y - wy) < 15) {
        return { targetId: 'glow_mushroom', x: mu.x, y: mu.y, hadHalo: false };
      }
    }
    for (const st of this.stems) {
      const topY = st.baseY - st.segments * st.segLen * 0.6;
      if (Math.abs(st.x - wx) < 13 && wy >= topY - 12 && wy <= st.baseY + 8) {
        return { targetId: st.species, x: st.x, y: (st.baseY + topY) * 0.5, hadHalo: false };
      }
    }
    for (const v of this.vines) {
      const botY = v.anchorY + v.segments * 5;
      if (Math.abs(v.x - wx) < 12 && wy >= v.anchorY - 6 && wy <= botY + 8) {
        return { targetId: 'fern_vine', x: v.x, y: (v.anchorY + botY) * 0.5, hadHalo: false };
      }
    }

    const wfX = this.hooks.getWaterfallX ? this.hooks.getWaterfallX() : 108;
    if (Math.abs(wx - wfX) < 22 && wy > 46 && wy < this.waterY + 10) {
      return { targetId: 'waterfall', x: wfX, y: Math.min(this.waterY - 8, wy), hadHalo: false };
    }

    // Tapping empty water, air, or background rock/wood should NOT pop up an encyclopedia card
    return null;
  }

  public tapInteract(wx: number, wy: number): string | null {
    for (let i = 0; i < this.amphibiousCritters.length; i++) {
      const ac = this.amphibiousCritters[i];
      if (Math.hypot(ac.x - wx, ac.y - 4 - wy) < 18) {
        dismissCritterHalo(this.amphibiousCritters, ac.id);
        this.dismissSpeciesHalo(ac.species);
        this.hooks.onWaterDrop?.();
        if (ac.species === 'vampire_crab') {
          ac.state = 'claw_wave';
          ac.stateTimer = 2.6;
          return '吸血鬼小泽蟹高举紫螯朝你挥了挥！';
        }
        if (ac.species === 'fire_newt') {
          ac.state = ac.y < this.waterY ? 'dive_in' : 'climb_out';
          ac.stateTimer = 1.6;
          return '东方红腹蝾螈灵活地甩尾换了姿式';
        }
        ac.state = 'hop';
        ac.stateTimer = 1.0;
        return '攀岩吸盘虾虎贴石轻跃了一小步！';
      }
    }

    for (const f of this.frogs) {
      if (Math.hypot(f.x - wx, f.y - 6 - wy) < 18) {
        const sp = f.species === 'cobalt' ? 'cobalt_dart' : 'golden_dart';
        this.dismissSpeciesHalo(sp);
        this.dismissSpeciesHalo(`${f.species}_frog`);
        this.hooks.onFrogCroak?.();
        this.particles.push({
          x: f.x,
          y: f.y - 14,
          vx: (Math.random() - 0.5) * 10,
          vy: -18,
          color: '#ff6f8e',
          age: 0,
          life: 0.9,
          gravity: 0,
        });
        if (f.state === 'idle') this.startRandomFrogHop(f);
        return f.species === 'cobalt' ? '钴蓝箭毒蛙欢快地叫了一声 ♥' : '明黄箭毒蛙轻跃了一下 ♥';
      }
    }

    for (const iso of this.isopods) {
      if (Math.hypot(iso.x - wx, iso.y - 3 - wy) < 14) {
        iso.rollTimer = 2.2;
        this.isopodRollCount++;
        this.hooks.onMossTap?.();
        return '小黄鸭鼠妇缩成球滚动了';
      }
    }

    for (const g of this.dayGeckos) {
      if (Math.hypot(g.x - wx, g.y - wy) < 22) {
        this.dismissSpeciesHalo('day_gecko');
        if (g.state === 'sleep') {
          g.headTilt = 0.22;
          return '霓虹日行守宫正在高处岩缝安睡，尾巴微微颤了一下';
        }
        g.headTilt = g.headTilt >= 0 ? -0.32 : 0.32;
        g.state = 'climb';
        g.stateTimer = 1.6;
        g.targetX = Math.max(48, Math.min(WORLD_W - 48, g.x + (Math.random() > 0.5 ? 42 : -42)));
        g.targetY = Math.max(46, Math.min(this.waterY - 38, g.y + (Math.random() - 0.5) * 28));
        return '霓虹蓝尾日行守宫机灵地歪了歪头，顺着背板轻快挪了几步';
      }
    }

    for (const ts of this.treeSnails) {
      if (Math.hypot(ts.x - wx, ts.y - wy) < 22) {
        this.dismissSpeciesHalo('tree_snail');
        if (ts.tucked) {
          return '糖果树蜗正在湿苔缝里打盹，喷雾或入夜后会探头散步';
        }
        ts.tuckTimer = 2.4;
        return '糖果树蜗轻轻收了收触角，慢悠悠贴着湿苔挪动';
      }
    }

    for (const trap of this.flytraps) {
      if (Math.hypot(trap.x - wx, trap.y - 9 - wy) < 18) {
        if (trap.state === 'open') {
          trap.state = 'snap';
          trap.stateTimer = 0.09;
          this.trapSnapCount++;
          this.hooks.onTrapSnap?.();
          return '捕蝇草咔哒合拢了夹叶！';
        }
        this.hooks.onMossTap?.();
        return '捕蝇草夹叶微微一颤，正在静待重新张开';
      }
    }

    for (const sn of this.snails) {
      if (Math.hypot(sn.x - wx, sn.y - 4 - wy) < 14) {
        sn.tuckTimer = 2.6;
        this.dismissSpeciesHalo('mystery_snail');
        return '黄金螺害羞地缩回壳里';
      }
    }

    for (const l of this.glowLimpets) {
      if (Math.hypot(l.x - wx, l.y - 2 - wy) < 18) {
        l.glowBoost = 1.0;
        this.dismissSpeciesHalo('glow_limpet');
        this.hooks.onWaterDrop?.();
        for (let k = 0; k < 5; k++) {
          this.particles.push({
            x: l.x + (Math.random() - 0.5) * 10,
            y: l.y - 2 + (Math.random() - 0.5) * 5,
            vx: (Math.random() - 0.5) * 12,
            vy: -5 - Math.random() * 7,
            color: k % 2 === 0 ? '#6effb8' : '#b8ffe0',
            age: 0,
            life: 1.05,
            gravity: -1.8,
          });
        }
        return '夜光溪螺轻缩透明小壳，绽出一缕翡翠绿的淡水萤光黏液！';
      }
    }

    if (wy >= this.waterY - 2 && wy <= 332) {
      this.ripples.push({ x: wx, radius: 2, age: 0, life: 0.9 });
      this.hooks.onWaterDrop?.();
      for (const sh of this.shrimps) {
        if (Math.hypot(sh.x - wx, sh.y - wy) < 58) {
          this.dismissSpeciesHalo('cherry_shrimp');
          sh.mode = 'flee';
          sh.vx = -sh.facing * (54 + Math.random() * 22);
          sh.vy = -22 - Math.random() * 12;
          sh.timer = 0.72;
        }
      }
      return null;
    }

    // 立体背板纯物理轻互动：湿润苔藓/垂吊蕨蔓轻点抖落水珠入水激起涟漪
    if (wy >= 34 && wy <= this.waterY - 10 && wx >= 34 && wx <= WORLD_W - 34) {
      this.hooks.onMossTap?.();
      if (this.humidityPct >= 58 || this.recentMistSec > 0) {
        const dropCount = 2 + (Math.random() < 0.45 ? 1 : 0);
        for (let di = 0; di < dropCount; di++) {
          if (this.mossDroplets.length >= 18) this.mossDroplets.shift();
          this.mossDroplets.push({
            x: Math.max(36, Math.min(WORLD_W - 36, wx + (Math.random() - 0.5) * 18)),
            y: wy + (Math.random() - 0.5) * 8,
            vy: 18 + Math.random() * 24,
            radius: 1.6 + Math.random() * 0.7,
          });
        }
        return null;
      }
      return '🌿 背板苔藓偏干，先喷点雨雾再试试抖水珠吧';
    }

    this.scrubAt(wx, wy, 14, true);
    return null;
  }

  public dropFood(wx: number, wy: number): void {
    const startY = Math.min(wy, this.waterY - 2);
    for (let i = 0; i < 4; i++) {
      if (this.pellets.length >= 32) this.pellets.shift();
      this.pellets.push({
        x: Math.max(24, Math.min(WORLD_W - 24, wx + (Math.random() - 0.5) * 16)),
        y: Math.max(100, startY + (Math.random() - 0.5) * 8),
        vx: (Math.random() - 0.5) * 9,
        vy: 12 + Math.random() * 6,
        settled: false,
        eaten: false,
        age: 0,
      });
    }
    this.ripples.push({ x: wx, radius: 2, age: 0, life: 0.8 });
    this.hooks.onWaterDrop?.();
  }

  public releaseFruitFlies(wx: number, wy: number): void {
    const highBias = wy < this.waterY * 0.52;
    const clampedY = highBias
      ? Math.min(this.waterY * 0.56, Math.max(44, wy))
      : Math.min(this.waterY - 16, Math.max(58, wy));
    for (let i = 0; i < 4; i++) {
      this.spawnFlyAt(
        Math.max(28, Math.min(WORLD_W - 28, wx + (Math.random() - 0.5) * 26)),
        Math.max(40, Math.min(this.waterY - 18, clampedY + (Math.random() - 0.5) * 18))
      );
    }
  }

  public scatterDryLeaves(wx: number, wy: number): void {
    const count = 3 + (Math.random() < 0.5 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      if (this.dryLeaves.length >= 24) this.dryLeaves.shift();
      const lx = Math.max(24, Math.min(WORLD_W - 24, wx + (Math.random() - 0.5) * 22));
      const ly = Math.max(28, Math.min(this.sandAt(lx) - 6, wy - 6 + (Math.random() - 0.5) * 10));
      const inWater = ly >= this.waterY;
      this.dryLeaves.push({
        x: lx,
        y: ly,
        vx: (Math.random() - 0.5) * 10,
        vy: inWater ? 8 + Math.random() * 4 : 16 + Math.random() * 6,
        inWater,
        settled: false,
        phase: Math.random() * 6.28,
        shade: (i % 3) as 0 | 1 | 2,
        age: 0,
        life: 55 + Math.random() * 25,
        tanninReleased: false,
      });
    }
    if (wy >= this.waterY - 4) {
      this.ripples.push({ x: wx, radius: 2, age: 0, life: 0.85 });
      this.hooks.onWaterDrop?.();
    } else {
      this.hooks.onMossTap?.();
    }
  }

  private spawnFlyAt(x: number, y: number): void {
    if (this.fruitFlies.length >= 14) this.fruitFlies.shift();
    this.fruitFlies.push({
      id: this.nextId++,
      x,
      y,
      vx: (Math.random() - 0.5) * 30,
      vy: (Math.random() - 0.5) * 20,
      anchorX: x,
      anchorY: y,
      phase: Math.random() * 6.28,
      caught: false,
      age: 0,
    });
  }

  public cutAlongSegment(x0: number, y0: number, x1: number, y1: number): number {
    let cuts = 0;
    this.lastCutSpeciesCounts = {};
    this.lastUprootedCount = 0;
    this.lastShapedCount = 0;
    const hitRadiusSq = 38;

    for (let i = this.stems.length - 1; i >= 0; i--) {
      const p = this.stems[i];
      const pts = getStemJoints(p, this.elapsed, this.windWaveX, this.windEnergy);
      if (p.segments <= 2) {
        for (let s = 0; s < pts.length; s++) {
          const pt = pts[s];
          if (distPointToSegSq(pt.x, pt.y, x0, y0, x1, y1) <= hitRadiusSq) {
            this.stems.splice(i, 1);
            this.cutFragments.push({
              kind: 'water',
              color: p.species === 'rotala' ? '#a82c42' : '#2b6b35',
              tipColor: p.species === 'rotala' ? '#ff828c' : '#80c250',
              x: pt.x,
              y: pt.y,
              vx: (Math.random() - 0.5) * 9,
              vy: -16 - Math.random() * 8,
              len: Math.max(6, Math.min(18, p.segments * p.segLen)),
              age: 0,
              life: 14,
              phase: Math.random() * 6.28,
            });
            this.lastCutSpeciesCounts[p.species] = (this.lastCutSpeciesCounts[p.species] || 0) + 1;
            this.lastUprootedCount++;
            cuts++;
            break;
          }
        }
        continue;
      }
      for (let s = 2; s < pts.length; s++) {
        const pt = pts[s];
        if (distPointToSegSq(pt.x, pt.y, x0, y0, x1, y1) <= hitRadiusSq) {
          const origSegs = p.segments;
          const cutSegs = origSegs - (s - 1);
          p.segments = Math.max(1, s - 1);
          p.regrowTimer = 8.0;
          this.cutFragments.push({
            kind: 'water',
            color: p.species === 'rotala' ? '#a82c42' : '#2b6b35',
            tipColor: p.species === 'rotala' ? '#ff828c' : '#80c250',
            x: pt.x,
            y: pt.y,
            vx: (Math.random() - 0.5) * 9,
            vy: -16 - Math.random() * 8,
            len: Math.max(6, Math.min(22, cutSegs * p.segLen)),
            age: 0,
            life: 14,
            phase: Math.random() * 6.28,
          });
          if (origSegs >= 5 && cutSegs >= 2) {
            this.lastCutSpeciesCounts[p.species] = (this.lastCutSpeciesCounts[p.species] || 0) + 1;
          } else {
            this.lastShapedCount++;
          }
          cuts++;
          break;
        }
      }
    }

    for (let i = this.vines.length - 1; i >= 0; i--) {
      const v = this.vines[i];
      const pts = getVineJoints(v, this.elapsed, this.windWaveX, this.windEnergy);
      if (v.segments <= 3) {
        for (let s = 0; s < pts.length; s++) {
          const pt = pts[s];
          if (distPointToSegSq(pt.x, pt.y, x0, y0, x1, y1) <= hitRadiusSq) {
            this.vines.splice(i, 1);
            this.cutFragments.push({
              kind: 'air',
              color: '#2b6b35',
              tipColor: '#80c250',
              x: pt.x,
              y: pt.y,
              vx: (Math.random() - 0.5) * 16 + this.windEnergy * 20,
              vy: 18,
              len: Math.max(6, Math.min(18, v.segments * v.segLen)),
              age: 0,
              life: 12,
              phase: Math.random() * 6.28,
            });
            this.lastCutSpeciesCounts.fern_vine = (this.lastCutSpeciesCounts.fern_vine || 0) + 1;
            this.lastUprootedCount++;
            cuts++;
            break;
          }
        }
        continue;
      }
      for (let s = 2; s < pts.length; s++) {
        const pt = pts[s];
        if (distPointToSegSq(pt.x, pt.y, x0, y0, x1, y1) <= hitRadiusSq) {
          const origSegs = v.segments;
          const cutSegs = origSegs - (s - 1);
          v.segments = Math.max(2, s - 1);
          v.regrowTimer = 10.0;
          this.cutFragments.push({
            kind: 'air',
            color: '#2b6b35',
            tipColor: '#80c250',
            x: pt.x,
            y: pt.y,
            vx: (Math.random() - 0.5) * 16 + this.windEnergy * 20,
            vy: 18,
            len: Math.max(6, Math.min(20, cutSegs * v.segLen)),
            age: 0,
            life: 12,
            phase: Math.random() * 6.28,
          });
          if (origSegs >= 6 && cutSegs >= 2) {
            this.lastCutSpeciesCounts.fern_vine = (this.lastCutSpeciesCounts.fern_vine || 0) + 1;
          } else {
            this.lastShapedCount++;
          }
          cuts++;
          break;
        }
      }
    }

    if (cuts > 0) {
      this.prunedCount += cuts;
      this.pruneVitality = Math.min(1, this.pruneVitality + cuts * 0.35);
      this.floraAgeDays = this.pruneVitality >= 0.999 ? 0 : 2.0 + (1.0 - this.pruneVitality) / 0.45;
      this.reanchorPlantPrecursors();
      this.hooks.onSnip?.();
    }
    if (
      Math.min(y0, y1) <= this.waterY + 12 &&
      Math.max(y0, y1) >= this.waterY - 12 &&
      this.duckweedCover > 0
    ) {
      this.duckweedCover = Math.max(0, this.duckweedCover - 0.18);
      if (cuts === 0) this.hooks.onSnip?.();
    }
    return cuts;
  }

  public getDecayingPelletCount(): number {
    let count = 0;
    for (let i = 0; i < this.pellets.length; i++) {
      const p = this.pellets[i];
      if (!p.eaten && p.age >= 45) count++;
    }
    return count;
  }

  public plantAt(
    wx: number,
    wy: number,
    species: StemSpecies,
    options?: { bypassPlayLimits?: boolean }
  ): boolean {
    this.lastPlantRejectReason = null;
    if (wy < this.waterY + 4 || wx < 24 || wx > WORLD_W - 24) {
      this.lastPlantRejectReason = '请点击水面以下河沙处种草';
      return false;
    }
    if (!options?.bypassPlayLimits) {
      if (this.stems.length >= PLAY_MAX_STEMS) {
        this.lastPlantRejectReason = `底床水草已满 (${this.stems.length}/${PLAY_MAX_STEMS} 丛)，先对矮株再剪一刀疏株或直接作枯叶吧`;
        return false;
      }
      let sameCount = 0;
      for (let i = 0; i < this.stems.length; i++) {
        if (this.stems[i].species === species) sameCount++;
      }
      if (sameCount >= PLAY_MAX_STEMS_PER_SPECIES) {
        this.lastPlantRejectReason = `该品种水草已达 ${PLAY_MAX_STEMS_PER_SPECIES} 丛上限，可换种其他品种或直接作枯叶`;
        return false;
      }
      for (let i = 0; i < this.stems.length; i++) {
        if (Math.abs(this.stems[i].x - wx) < PLAY_STEM_MIN_SPACING_PX) {
          this.lastPlantRejectReason = '这处太挤啦，挪开一点再插或先对矮株再剪一刀疏株';
          return false;
        }
      }
    }
    const baseY = this.sandAt(wx);
    const maxSegments = species === 'vallisneria' ? 13 : species === 'rotala' ? 12 : species === 'ludwigia' ? 10 : species === 'anubias' ? 3 : 2;
    this.stems.push({
      id: this.nextId++,
      species,
      x: Math.round(wx),
      baseY,
      depth: Math.random() < 0.7 ? 'front' : 'back',
      segments: Math.max(2, Math.round(maxSegments * 0.65)),
      maxSegments,
      segLen: species === 'vallisneria' ? 4.8 : 4.5,
      phase: Math.random() * 6.28,
      regrowTimer: 3.0,
      oxygenTimer: 1.0,
    });
    for (let i = 0; i < 8; i++) {
      this.particles.push({
        x: wx + (Math.random() - 0.5) * 10,
        y: baseY - 1,
        vx: (Math.random() - 0.5) * 26,
        vy: -16 - Math.random() * 14,
        color: i % 2 === 0 ? '#746750' : '#40392c',
        age: 0,
        life: 0.75 + Math.random() * 0.4,
        gravity: 32,
      });
    }
    this.hooks.onPlantSilt?.();
    return true;
  }

  public plantVineAt(wx: number, wy: number, options?: { bypassPlayLimits?: boolean }): boolean {
    this.lastPlantRejectReason = null;
    if (wy >= this.waterY - 14 || wx < 24 || wx > WORLD_W - 24) {
      this.lastPlantRejectReason = '请点击沉木底缘或岩壁下方悬垂定植';
      return false;
    }
    const under = this.undersidePointAt(wx, wy, 48);
    if (!under || under.y < 32 || under.y >= this.waterY - 18) {
      this.lastPlantRejectReason = '请点击沉木底缘或岩壁下方悬垂定植';
      return false;
    }
    if (!options?.bypassPlayLimits) {
      if (this.vines.length >= PLAY_MAX_VINES) {
        this.lastPlantRejectReason = `悬垂藤蔓已满 (${this.vines.length}/${PLAY_MAX_VINES} 藤)，先剪短株疏藤或直接作枯叶吧`;
        return false;
      }
      for (let i = 0; i < this.vines.length; i++) {
        const v = this.vines[i];
        if (Math.hypot(v.x - under.x, v.anchorY - under.y) < PLAY_VINE_MIN_SPACING_PX) {
          this.lastPlantRejectReason = '这里已经有垂藤啦，换一处木石底缘再挂吧';
          return false;
        }
      }
    }
    this.vines.push({
      id: this.nextId++,
      x: under.x,
      anchorY: under.y,
      segments: 6,
      maxSegments: 9,
      segLen: 4.5,
      phase: under.x * 0.07,
      regrowTimer: 0,
    });
    this.hooks.onMossTap?.();
    return true;
  }

  public getStep6FloraCount(species: StarterFloraId): number {
    if (species === 'orchid') {
      return (this.hasDendrobium ? 1 : 0) + this.extraDendrobiums.length;
    }
    if (species === 'bromeliad') {
      return (this.hasBromeliad ? 1 : 0) + this.bromeliadMinis.length;
    }
    if (species === 'pitcher') return this.pitcherPlants.length;
    if (species === 'monstera') return this.monsteraLeaves.length;
    if (species === 'flytrap') return this.flytraps.length;
    const stemSp: StemSpecies = species === 'carpet' ? 'anubias' : species;
    let count = 0;
    for (let i = 0; i < this.stems.length; i++) {
      if (this.stems[i].species === stemSp) count++;
    }
    return count;
  }

  public ensureStep6FloraSeeded(species: StarterFloraId, hasBiolumSpores = true): void {
    const hasAnyFlora =
      this.ferns.length > 0 ||
      this.vines.length > 0 ||
      this.stems.length > 0 ||
      this.hasDendrobium ||
      this.hasBromeliad ||
      this.pitcherPlants.length > 0 ||
      this.monsteraLeaves.length > 0 ||
      this.flytraps.length > 0;
    if (!hasAnyFlora) {
      this.applyStarterFlora([species], false, hasBiolumSpores);
      return;
    }
    if (this.getStep6FloraCount(species) > 0) return;

    if (species === 'orchid') {
      this.hasDendrobium = true;
      const pt = this.surfacePointAt(DENDROBIUM_POS.x, DENDROBIUM_POS.y, 92);
      if (pt) this.dendrobiumPos = { x: pt.x, y: pt.y };
      if (!this.morpho) {
        this.morpho = {
          x: this.dendrobiumPos.x - 16,
          y: Math.max(42, this.dendrobiumPos.y - 18),
          facing: 1,
          wingPhase: 0,
          state: 'fly',
          timer: 4.0,
          flightTime: 0,
        };
      }
      return;
    }
    if (species === 'bromeliad') {
      this.hasBromeliad = true;
      const pt = this.surfacePointAt(BROMELIAD_POS.x, BROMELIAD_POS.y, 92);
      if (pt) this.bromeliadPos = { x: pt.x, y: pt.y };
      return;
    }
    if (species === 'pitcher') {
      const under = this.undersidePointAt(204, 184, 96) ?? this.undersidePointAt(382, 156, 96);
      if (under) this.pitcherPlants.push({ x: under.x, y: under.y + 4, phase: 0.4 });
      return;
    }
    if (species === 'monstera') {
      const pt = this.surfacePointAt(58, 122, 88) ?? this.surfacePointAt(488, 128, 88);
      if (pt) this.monsteraLeaves.push({ x: pt.x, y: pt.y, side: pt.x < WORLD_W * 0.5 ? 'left' : 'right' });
      else this.monsteraLeaves.push({ x: 24, y: 66, side: 'left' });
      return;
    }
    if (species === 'flytrap') {
      const pt = this.surfacePointAt(308, 202, 96) ?? this.surfacePointAt(512, 182, 96);
      if (pt) this.flytraps.push({ id: this.nextId++, x: pt.x, y: pt.y, state: 'open', stateTimer: 0 });
      return;
    }
    const stemSp: StemSpecies = species === 'carpet' ? 'anubias' : species;
    const defaultX = stemSp === 'rotala' ? 144 : stemSp === 'vallisneria' ? 256 : 214;
    this.plantAt(defaultX, this.waterY + 24, stemSp, { bypassPlayLimits: true });
  }

  public removeStep6FloraSpecies(species: StarterFloraId): void {
    if (species === 'orchid') {
      this.hasDendrobium = false;
      this.extraDendrobiums = [];
      this.jewelOrchids = [];
      this.morpho = null;
      return;
    }
    if (species === 'bromeliad') {
      this.hasBromeliad = false;
      this.bromeliadMinis = [];
      // 保护产在凤梨叶腋附近的守宫卵，稳妥落位到旁侧背板高处岩缝
      for (let i = 0; i < this.breedingPrecursors.length; i++) {
        const p = this.breedingPrecursors[i];
        if (p.species === 'day_gecko') {
          p.x = Math.max(72, Math.min(WORLD_W - 72, p.x));
          p.y = Math.max(56, Math.min(this.waterY - 56, p.y));
        }
      }
      return;
    }
    if (species === 'pitcher') {
      this.pitcherPlants = [];
      return;
    }
    if (species === 'monstera') {
      this.monsteraLeaves = [];
      return;
    }
    if (species === 'flytrap') {
      this.flytraps = [];
      return;
    }
    const stemSp: StemSpecies = species === 'carpet' ? 'anubias' : species;
    this.stems = this.stems.filter((s) => s.species !== stemSp);
  }

  public snapshotFloraLayout(): FloraLayoutSnapshot {
    return {
      hasBromeliad: this.hasBromeliad,
      bromeliadPos: { x: this.bromeliadPos.x, y: this.bromeliadPos.y },
      bromeliadMinis: this.bromeliadMinis.map((b) => ({ x: b.x, y: b.y })),
      hasDendrobium: this.hasDendrobium,
      dendrobiumPos: { x: this.dendrobiumPos.x, y: this.dendrobiumPos.y },
      extraDendrobiums: this.extraDendrobiums.map((d) => ({ x: d.x, y: d.y })),
      jewelOrchids: this.jewelOrchids.map((j) => ({ x: j.x, y: j.y })),
      pitcherPlants: this.pitcherPlants.map((p) => ({ x: p.x, y: p.y, phase: p.phase })),
      monsteraLeaves: this.monsteraLeaves.map((m) => ({ x: m.x, y: m.y, side: m.side })),
      flytraps: this.flytraps.map((f) => ({ x: f.x, y: f.y })),
      stems: this.stems.map((s) => ({
        species: s.species,
        x: s.x,
        baseY: s.baseY,
        depth: s.depth,
        segments: s.segments,
        maxSegments: s.maxSegments,
        segLen: s.segLen,
      })),
    };
  }

  public restoreFloraLayout(snap: FloraLayoutSnapshot): void {
    this.hasBromeliad = snap.hasBromeliad;
    this.bromeliadPos = { x: snap.bromeliadPos.x, y: snap.bromeliadPos.y };
    this.bromeliadMinis = snap.bromeliadMinis.map((b) => ({ x: b.x, y: b.y }));
    this.hasDendrobium = snap.hasDendrobium;
    this.dendrobiumPos = { x: snap.dendrobiumPos.x, y: snap.dendrobiumPos.y };
    this.extraDendrobiums = snap.extraDendrobiums.map((d) => ({ x: d.x, y: d.y }));
    this.jewelOrchids = snap.jewelOrchids.map((j) => ({ x: j.x, y: j.y }));
    this.pitcherPlants = snap.pitcherPlants.map((p) => ({ x: p.x, y: p.y, phase: p.phase }));
    this.monsteraLeaves = snap.monsteraLeaves.map((m) => ({ x: m.x, y: m.y, side: m.side }));
    this.flytraps = snap.flytraps.map((f) => ({
      id: this.nextId++,
      x: f.x,
      y: f.y,
      state: 'open',
      stateTimer: 0,
    }));
    if (snap.stems.length > 0) {
      this.stems = snap.stems.map((s) => ({
        id: this.nextId++,
        species: s.species,
        x: s.x,
        baseY: s.baseY,
        depth: s.depth,
        segments: s.segments,
        maxSegments: s.maxSegments,
        segLen: s.segLen,
        phase: Math.random() * 6.28,
        regrowTimer: 3.0,
        oxygenTimer: 1.0,
      }));
    }
    if (this.hasDendrobium && !this.morpho) {
      this.morpho = {
        x: this.dendrobiumPos.x - 16,
        y: Math.max(42, this.dendrobiumPos.y - 18),
        facing: 1,
        wingPhase: 0,
        state: 'fly',
        timer: 4.0,
        flightTime: 0,
      };
    } else if (!this.hasDendrobium) {
      this.morpho = null;
    }
  }

  public placeFloraSeedAt(
    species: StarterFloraId,
    wx: number,
    wy: number
  ): { ok: boolean; hint: string; count?: number; cap?: number; replaced?: boolean } {
    const cx = Math.max(26, Math.min(WORLD_W - 26, Math.round(wx)));
    const cap = STEP6_FLORA_CAPS[species] ?? 3;

    if (species === 'rotala' || species === 'vallisneria' || species === 'anubias' || species === 'carpet') {
      if (wy < this.waterY - 6) {
        return {
          ok: false,
          hint: '水草需要种在水中底沙上哦，轻点水线以下的缸底试试',
        };
      }
      const sp: StemSpecies = species === 'carpet' ? 'anubias' : species;
      const curCount = this.getStep6FloraCount(species);
      if (curCount >= cap) {
        for (let i = this.stems.length - 1; i >= 0; i--) {
          if (this.stems[i].species === sp) {
            this.stems[i].x = cx;
            this.stems[i].baseY = this.sandAt(cx);
            break;
          }
        }
        this.hooks.onPlantSilt?.();
        return {
          ok: true,
          count: cap,
          cap,
          replaced: true,
          hint: `该水草已达美观上限 (${cap}/${cap} 丛)，已为你调整最后一丛的位置`,
        };
      }
      this.plantAt(cx, Math.max(this.waterY + 10, wy), sp, { bypassPlayLimits: true });
      const nextCount = this.getStep6FloraCount(species);
      return {
        ok: true,
        count: nextCount,
        cap,
        replaced: false,
        hint: `已亲手将新芽种入水底 (${nextCount}/${cap} 丛)！`,
      };
    }

    if (species === 'pitcher') {
      const under = this.undersidePointAt(cx, Math.min(wy, this.waterY - 18), 44);
      if (!under || under.y >= this.waterY - 14) {
        return { ok: false, hint: '猪笼草喜欢垂挂在沉木或岩檐下方，点上方木石底缘试试' };
      }
      const replaced = this.pitcherPlants.length >= cap;
      if (replaced) {
        this.pitcherPlants[this.pitcherPlants.length - 1] = {
          x: under.x,
          y: under.y + 4,
          phase: Math.random() * 6,
        };
      } else {
        this.pitcherPlants.push({ x: under.x, y: under.y + 4, phase: Math.random() * 6 });
      }
      this.spawnLeafSplash(under.x, under.y + 4);
      const nextCount = this.pitcherPlants.length;
      return {
        ok: true,
        count: nextCount,
        cap,
        replaced,
        hint: replaced
          ? `悬挂猪笼草已达美观上限 (${cap}/${cap} 株)，已调整最后一株的垂挂位置`
          : `已把悬挂猪笼草挂在岩木枝梢 (${nextCount}/${cap} 株)！`,
      };
    }

    const pt = this.surfacePointAt(cx, Math.min(wy, this.waterY - 8), 32);
    if (!pt || pt.y >= this.waterY - 5) {
      return {
        ok: false,
        hint: '这株陆上花草需要安放在沉木或石头上哦，轻点木石表面试试',
      };
    }

    let replaced = false;
    if (species === 'bromeliad') {
      const curCount = this.getStep6FloraCount('bromeliad');
      if (!this.hasBromeliad) {
        this.hasBromeliad = true;
        this.bromeliadPos = { x: pt.x, y: pt.y };
      } else if (curCount < cap) {
        this.bromeliadMinis.push({ x: pt.x, y: pt.y });
      } else {
        replaced = true;
        if (this.bromeliadMinis.length > 0) {
          this.bromeliadMinis[this.bromeliadMinis.length - 1] = { x: pt.x, y: pt.y };
        } else {
          this.bromeliadPos = { x: pt.x, y: pt.y };
        }
      }
    } else if (species === 'orchid') {
      const curCount = this.getStep6FloraCount('orchid');
      if (!this.hasDendrobium) {
        this.hasDendrobium = true;
        this.dendrobiumPos = { x: pt.x, y: pt.y };
      } else if (curCount < cap) {
        this.extraDendrobiums.push({ x: pt.x, y: pt.y });
      } else {
        replaced = true;
        if (this.extraDendrobiums.length > 0) {
          this.extraDendrobiums[this.extraDendrobiums.length - 1] = { x: pt.x, y: pt.y };
        } else {
          this.dendrobiumPos = { x: pt.x, y: pt.y };
        }
      }
      if (!this.morpho) {
        this.morpho = {
          x: this.dendrobiumPos.x - 16,
          y: Math.max(42, this.dendrobiumPos.y - 18),
          facing: 1,
          wingPhase: 0,
          state: 'fly',
          timer: 3.5,
          flightTime: 0,
        };
      }
    } else if (species === 'flytrap') {
      replaced = this.flytraps.length >= cap;
      if (replaced) {
        const last = this.flytraps[this.flytraps.length - 1];
        last.x = pt.x;
        last.y = pt.y;
      } else {
        this.flytraps.push({
          id: this.nextId++,
          x: pt.x,
          y: pt.y,
          state: 'open',
          stateTimer: 0,
        });
      }
    } else if (species === 'monstera') {
      replaced = this.monsteraLeaves.length >= cap;
      const leaf = { x: pt.x, y: pt.y, side: (pt.x < WORLD_W * 0.5 ? 'left' : 'right') as 'left' | 'right' };
      if (replaced) {
        this.monsteraLeaves[this.monsteraLeaves.length - 1] = leaf;
      } else {
        this.monsteraLeaves.push(leaf);
      }
    }
    this.spawnLeafSplash(pt.x, pt.y);
    this.hooks.onPlantSilt?.();
    const nextCount = this.getStep6FloraCount(species);
    return {
      ok: true,
      count: nextCount,
      cap,
      replaced,
      hint: replaced
        ? `该品种已达美观上限 (${cap}/${cap} 株)，已为你调整最后一株的位置`
        : `新苗已牢牢扎根在你的选位上 (${nextCount}/${cap} 株)！`,
    };
  }

  private spawnLeafSplash(x: number, y: number): void {
    for (let i = 0; i < 8; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y - 2,
        vx: (Math.random() - 0.5) * 24,
        vy: -18 - Math.random() * 14,
        color: i % 2 === 0 ? PALETTE.moss.bright : PALETTE.moss.tip,
        age: 0,
        life: 0.7,
        gravity: 34,
      });
    }
  }

  public paintMossAt(wx: number, wy: number): boolean {
    const ix = Math.round(wx);
    const iy = Math.round(wy);
    if (ix < 2 || ix >= WORLD_W - 2 || iy < 2 || iy >= this.waterY - 2) return false;
    let layer: 1 | 2 | 0 = 0;
    for (let dy = -3; dy <= 3 && layer === 0; dy++) {
      for (let dx = -3; dx <= 3 && layer === 0; dx++) {
        const v = this.surfaceTopMask[Math.max(0, Math.min(this.surfaceTopMask.length - 1, (iy + dy) * WORLD_W + (ix + dx)))];
        if (v === 2 || v === 1) layer = v;
      }
    }
    if (layer === 0) return false;
    const ok = this.hooks.onPaintMoss?.(wx, wy, layer) ?? true;
    if (ok) this.hooks.onMossTap?.();
    return ok;
  }

  public applyCyclingCarryover(snap: {
    bloom: number;
    tannin: number;
    biofilm: number;
    brownAlgae: number;
    whiteMold?: number;
    qualityScore: number;
    isCycled: boolean;
  }): void {
    this.cyclingMaturity = Math.max(0.35, Math.min(1, snap.qualityScore / 100));
    this.whiteMold = snap.whiteMold ?? 0;
    if (snap.isCycled) {
      this.waterBloom = 0.02;
      this.brownAlgaeLevel = 0;
      this.woodBiofilm = Math.min(0.12, snap.biofilm);
      this.waterTannin = snap.tannin * 0.85;
      this.fishStress = 0;
    } else {
      this.waterBloom = Math.max(0.18, snap.bloom);
      this.brownAlgaeLevel = Math.max(0.16, snap.brownAlgae);
      this.woodBiofilm = snap.biofilm;
      this.waterTannin = snap.tannin;
      this.fishStress = 0.35;
      for (let r = 25; r < 33; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          if (c < 14 || c > GRID_COLS - 15 || r >= 30) {
            this.glassAlgae[r * GRID_COLS + c] = Math.min(0.38, 0.14 + snap.brownAlgae * 0.25);
          }
        }
      }
    }
  }

  public scrubAt(wx: number, wy: number, radius = 26, fogOnly = false): void {
    this.brushPos = { x: wx, y: wy, active: !fogOnly };
    const c0 = Math.max(0, Math.floor((wx - radius) / CELL_PX));
    const c1 = Math.min(GRID_COLS - 1, Math.floor((wx + radius) / CELL_PX));
    const r0 = Math.max(0, Math.floor((wy - radius) / CELL_PX));
    const r1 = Math.min(GRID_ROWS - 1, Math.floor((wy + radius) / CELL_PX));

    let cleaned = false;
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const cx = (c + 0.5) * CELL_PX;
        const cy = (r + 0.5) * CELL_PX;
        const dist = Math.hypot(cx - wx, cy - wy);
        if (dist > radius) continue;
        const idx = r * GRID_COLS + c;
        const strength = 1 - dist / radius;
        if (this.glassFog[idx] > 0.01) {
          this.glassFog[idx] = Math.max(0, this.glassFog[idx] - strength * 0.75);
          cleaned = true;
        }
        if (!fogOnly && this.glassAlgae[idx] > 0.01) {
          this.glassAlgae[idx] = Math.max(0, this.glassAlgae[idx] - strength * 0.85);
          cleaned = true;
        }
      }
    }
    if (!fogOnly && this.brownAlgaeLevel > 0.01) {
      this.brownAlgaeLevel = Math.max(0, this.brownAlgaeLevel - 0.015);
      cleaned = true;
    }
    if (cleaned && !fogOnly) this.hooks.onScrub?.();
  }

  public releaseBrush(): void {
    this.brushPos.active = false;
  }

  public setWaterChemistry(ammonia: number, nitrite: number, dissolvedO2 = 7.5): void {
    this.ammoniaLevel = Math.max(0, ammonia);
    this.nitriteLevel = Math.max(0, nitrite);
    this.dissolvedO2 = Math.max(0, dissolvedO2);
  }

  public getEffectiveToxicStress(): number {
    const chemStress =
      Math.max(0, this.ammoniaLevel - 0.2) * 0.65 +
      Math.max(0, this.nitriteLevel - 0.2) * 0.75 +
      (this.dissolvedO2 < 4.5 ? (4.5 - this.dissolvedO2) * 0.25 : 0);
    return Math.max(this.fishStress, Math.min(1, chemStress));
  }

  public step(rawSec: number): void {
    const sec = Math.min(0.05, Math.max(0.001, rawSec));
    this.elapsed += sec;
    this.tickPendingStep7Arrivals(sec);

    const targetLv = this.lighting === 'day' ? 0 : this.lighting === 'dusk' ? 1 : 2;
    if (Math.abs(this.lightBlend - targetLv) > 0.001) {
      const rate = sec / 1.2;
      this.lightBlend =
        this.lightBlend < targetLv ? Math.min(targetLv, this.lightBlend + rate) : Math.max(targetLv, this.lightBlend - rate);
    }

    const targetWind = this.isFanning ? 1 : 0.12;
    this.windEnergy += (targetWind - this.windEnergy) * Math.min(1, sec * 4);
    this.windWaveX += (this.isFanning ? 190 : 48) * sec;
    if (this.windWaveX > WORLD_W + 110) this.windWaveX = -100;

    if (this.stems.length > 0) {
      const lowLightAgingMult = this.lightBlend > 0.72 ? 1.35 : 1.0;
      this.floraAgeDays += (sec / 180) * lowLightAgingMult;
      this.pruneVitality =
        this.floraAgeDays <= 2.0
          ? 1.0
          : Math.max(0.55, 1.0 - (this.floraAgeDays - 2.0) * 0.45);
    }

    for (let ti = 0; ti < this.tetras.length; ti++) {
      const tp = this.tetras[ti].juvenileProgress;
      if (tp !== undefined && tp < 1) this.tetras[ti].juvenileProgress = Math.min(1, tp + sec / 360);
    }
    for (let si = 0; si < this.snails.length; si++) {
      const sp = this.snails[si].juvenileProgress;
      if (sp !== undefined && sp < 1) this.snails[si].juvenileProgress = Math.min(1, sp + sec / 360);
    }
    for (let li = 0; li < this.glowLimpets.length; li++) {
      const lp = this.glowLimpets[li].juvenileProgress;
      if (lp !== undefined && lp < 1) this.glowLimpets[li].juvenileProgress = Math.min(1, lp + sec / 360);
    }
    for (let fi = 0; fi < this.frogs.length; fi++) {
      const fp = this.frogs[fi].juvenileProgress;
      if (fp !== undefined && fp < 1) this.frogs[fi].juvenileProgress = Math.min(1, fp + sec / 360);
    }
    // 路线一：中层领地物种（吸血鬼蟹 / 东方蝾螈 / 枝牙虾虎）幼体长成后，老亲代功成身退归隐林深，稳态维持 2 只左右分区
    const ampNicheSpecies: AmphibiousSpecies[] = ['vampire_crab', 'fire_newt', 'stiphodon_goby'];
    for (let si = 0; si < ampNicheSpecies.length; si++) {
      const sp = ampNicheSpecies[si];
      const members = this.amphibiousCritters.filter((c) => c.species === sp);
      if (members.length > 2 && members.every((c) => (c.juvenileProgress ?? 1) >= 0.999)) {
        let oldest = members[0];
        for (let mi = 1; mi < members.length; mi++) {
          if ((members[mi].gen ?? 0) < (oldest.gen ?? 0)) oldest = members[mi];
        }
        this.amphibiousCritters = this.amphibiousCritters.filter((c) => c !== oldest);
        const survivors = this.amphibiousCritters.filter((c) => c.species === sp);
        const wfX = this.hooks.getWaterfallX ? this.hooks.getWaterfallX() : 108;
        for (let ri = 0; ri < survivors.length; ri++) {
          const zone = computeAmphibiousZone(sp, ri, wfX, WORLD_W);
          survivors[ri].zoneMinX = zone.minX;
          survivors[ri].zoneMaxX = zone.maxX;
          // WB minimal unblock: AmphibiousCritter has no `homeX`; clamp live x into the new zone
          survivors[ri].x = Math.max(zone.minX + 10, Math.min(zone.maxX - 10, survivors[ri].x));
        }
        this.pendingLineageRetirements.push({ species: sp });
      }
    }
    for (let gi = 0; gi < this.dayGeckos.length; gi++) {
      const gp = this.dayGeckos[gi].juvenileProgress;
      if (gp !== undefined && gp < 1) this.dayGeckos[gi].juvenileProgress = Math.min(1, gp + sec / 360);
    }
    for (let tsi = 0; tsi < this.treeSnails.length; tsi++) {
      const tsp = this.treeSnails[tsi].juvenileProgress;
      if (tsp !== undefined && tsp < 1) this.treeSnails[tsi].juvenileProgress = Math.min(1, tsp + sec / 360);
    }
    this.updateBackwallLifeAndDroplets(sec);

    if (this.cyclingMaturity > 0.2) {
      const biofilmFloor = 0.045 + 0.035 * this.cyclingMaturity;
      if (this.woodBiofilm < biofilmFloor) {
        this.woodBiofilm = Math.min(biofilmFloor, this.woodBiofilm + 0.0025 * this.cyclingMaturity * sec);
      }
    }

    if (this.isMisting) {
      this.recentMistSec = 16;
      this.bromeliadWater = Math.min(1, this.bromeliadWater + sec * 0.35);
      this.humidityPct = Math.min(99, this.humidityPct + sec * 3.5);
      if (this.backwallSeepage.length < 5 && Math.random() < sec * 1.4) {
        const wfX = this.hooks.getWaterfallX ? this.hooks.getWaterfallX() : 108;
        let sx = 54 + Math.random() * (WORLD_W - 108);
        if (Math.abs(sx - wfX) < 34) sx = Math.min(WORLD_W - 56, wfX + 56 + Math.random() * 140);
        const topY = 38 + Math.random() * 34;
        this.backwallSeepage.push({
          x: sx,
          topY,
          bottomY: Math.min(this.waterY - 6, topY + 52 + Math.random() * 64),
          age: 0,
          life: 13 + Math.random() * 5,
          phase: Math.random() * 6.28,
        });
      }
      this.mistTimer -= sec;
      if (this.mistTimer <= 0) {
        this.mistTimer = 0.07;
        const rx = 34 + Math.random() * (WORLD_W - 68);
        this.particles.push({
          x: rx,
          y: 12,
          vx: (Math.random() - 0.5) * 16 + this.windEnergy * 20,
          vy: 160 + Math.random() * 50,
          color: '#b8f3ff',
          age: 0,
          life: 1.6,
          gravity: 55,
        });
      }
      for (let i = 0; i < this.glassFog.length; i++) {
        this.glassFog[i] = Math.min(0.82, this.glassFog[i] + sec * 0.14);
      }
    } else {
      this.bromeliadWater = Math.max(0.05, this.bromeliadWater - sec * 0.012 * Math.max(0.5, 1 - this.frogFloraBonus));
      if (this.isFanning) {
        this.humidityPct = Math.max(42, this.humidityPct - sec * 2.8);
        this.whiteMold = Math.max(0, this.whiteMold - sec * 0.08);
      } else if (this.lidOpenPct <= 35) {
        this.humidityPct = Math.min(98, this.humidityPct + sec * (5.5 / 180));
      } else {
        this.humidityPct = Math.max(42, this.humidityPct - sec * (7.5 / 180));
      }
      if (this.isFanning || this.humidityPct < 72) {
        const clearRate = this.isFanning ? 0.34 : 0.03;
        for (let i = 0; i < this.glassFog.length; i++) {
          this.glassFog[i] = Math.max(0, this.glassFog[i] - sec * clearRate);
        }
      } else if (this.humidityPct >= 82) {
        for (let i = 0; i < this.glassFog.length; i++) {
          if (Math.random() < sec * 0.012) {
            this.glassFog[i] = Math.min(0.42, this.glassFog[i] + 0.012);
          }
        }
      }
    }

    this.sulfideTimer -= sec;
    if (this.sulfideTimer <= 0) {
      this.sulfideTimer = 2.4 + Math.random() * 2.0;
      const probeX = 48 + Math.floor(Math.random() * (WORLD_W - 96));
      if (sampleDrainageAt(this.drainageProfile, probeX) < 0.42 && this.bubbles.length < 56) {
        this.bubbles.push({
          x: probeX,
          y: this.sandAt(probeX) - 2,
          vy: 9 + Math.random() * 5,
          phase: Math.random() * 6.28,
          bright: false,
        });
      }
    }

    const lightAlgaeFactor = Math.max(0.12, 1.0 - this.lightBlend * 0.44);
    const no3AlgaeFactor = 0.55 + Math.min(1.65, Math.max(0, this.nitrateLevel / 22));
    const algaeRateMult =
      Math.max(0.45, (0.55 + this.algaeRisk * 1.1) * (1.35 - this.cyclingMaturity * 0.35)) *
      lightAlgaeFactor *
      no3AlgaeFactor;
    for (let r = 23; r < 33; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (Math.random() < sec * 0.015 * algaeRateMult) {
          const idx = r * GRID_COLS + c;
          this.glassAlgae[idx] = Math.min(0.65, this.glassAlgae[idx] + 0.012);
        }
      }
    }
    if (this.waterBloom > 0.02 && this.flowIntensity > 0.2) {
      this.waterBloom = Math.max(0.02, this.waterBloom - sec * 0.008 * this.cyclingMaturity);
    }
    if (this.brownAlgaeLevel > 0) {
      const grazerBoost = this.shrimps.length * 0.004 + this.snails.length * 0.006;
      this.brownAlgaeLevel = Math.max(0, this.brownAlgaeLevel - sec * (0.003 + grazerBoost));
    }
    if (this.fishStress > 0) {
      this.fishStress = Math.max(0, this.fishStress - sec * 0.02 * this.cyclingMaturity);
    }

    // Waterfall plunge bubbles (scales with real waterfallX & flowIntensity; quiet still water emits almost none)
    this.waterfallBubbleTimer -= sec;
    if (this.waterfallBubbleTimer <= 0 && this.flowIntensity > 0.45) {
      const isRapids = this.flowIntensity >= 1.3;
      this.waterfallBubbleTimer = (isRapids ? 0.09 : 0.24 + Math.random() * 0.14) / Math.max(0.5, this.flowIntensity);
      const wfX = this.hooks.getWaterfallX ? this.hooks.getWaterfallX() : 78;
      const count = isRapids ? 2 : 1;
      for (let bi = 0; bi < count; bi++) {
        this.bubbles.push({
          x: Math.max(12, Math.min(WORLD_W - 12, wfX - 12 + Math.random() * 34)),
          y: this.waterY + 6 + Math.random() * (isRapids ? 34 : 22),
          vy: (isRapids ? 22 : 16) + Math.random() * 14,
          phase: Math.random() * 6.28,
          bright: isRapids && bi === 0,
        });
      }
    }

    // Periodic glistening vine dewdrop falling into the stream
    this.dewTimer -= sec;
    if (this.dewTimer <= 0 && this.vines.length > 0) {
      this.dewTimer = 2.4 + Math.random() * 2.2;
      const v = this.vines[Math.floor(Math.random() * this.vines.length)];
      const pts = getVineJoints(v, this.elapsed, this.windWaveX, this.windEnergy);
      const tip = pts[pts.length - 1];
      if (tip.y < this.waterY - 14) {
        this.particles.push({
          x: tip.x,
          y: tip.y + 1,
          vx: this.windEnergy * 10,
          vy: 18,
          color: '#aef7ff',
          age: 0,
          life: 2.2,
          gravity: 115,
        });
      }
    }

    for (const st of this.stems) {
      if (st.segments < st.maxSegments) {
        st.regrowTimer -= sec;
        if (st.regrowTimer <= 0) {
          st.segments += 1;
          st.regrowTimer = 9.0 + Math.min(13.0, Math.max(0, this.stems.length - 12) * 2.1);
        }
      }
      if (this.lightBlend < 1.3 && this.greenWater < 0.35 && this.ammoniaLevel < 0.45 && st.segments >= 3) {
        st.oxygenTimer -= sec;
        if (st.oxygenTimer <= 0) {
          st.oxygenTimer = 1.5 + Math.random() * 2.6;
          const joints = getStemJoints(st, this.elapsed, this.windWaveX, this.windEnergy);
          const tip = joints[joints.length - 1];
          if (this.bubbles.length < 56) {
            this.bubbles.push({
              x: tip.x,
              y: Math.max(this.waterY + 4, tip.y),
              vy: 13 + Math.random() * 8,
              phase: Math.random() * 6.28,
              bright: true,
            });
          }
        }
      }
    }

    const targetRed = Math.max(
      0.15,
      Math.min(1, (1 - this.lightBlend * 0.42) * (1 - this.greenWater * 0.85) * (1 - Math.min(0.55, this.ammoniaLevel * 0.5)))
    );
    this.rotalaRedness += (targetRed - this.rotalaRedness) * Math.min(1, sec * 0.5);
    const targetDry = this.humidityPct < 58 ? Math.min(1, (58 - this.humidityPct) / 22) : 0;
    this.mossDryness += (targetDry - this.mossDryness) * Math.min(1, sec * 0.6);

    const flocCleanRate = 1 + this.shrimps.length * 0.14 + this.isopods.length * 0.12;
    for (let i = this.organicFlocs.length - 1; i >= 0; i--) {
      this.organicFlocs[i].age += sec * flocCleanRate;
      if (this.organicFlocs[i].age >= this.organicFlocs[i].life) {
        this.organicFlocs.splice(i, 1);
      }
    }

    for (const v of this.vines) {
      if (v.segments < v.maxSegments) {
        v.regrowTimer -= sec;
        if (v.regrowTimer <= 0) {
          v.segments += 1;
          v.regrowTimer = 11.0 + Math.min(9.0, Math.max(0, this.vines.length - 5) * 3.0);
        }
      }
    }

    const tempFactor = this.waterTempC < 19 ? 0.55 : 1.0;
    this.updateFloaters(sec);
    this.updateFragments(sec);
    this.updatePellets(sec);
    this.updateDryLeaves(sec);
    this.updateFliesAndFlytraps(sec);
    this.updateFrogs(sec * tempFactor);
    this.updateTetras(sec * tempFactor);
    this.updateGlowLimpets(sec * tempFactor);
    this.updateShrimps(sec);
    this.updateSnails(sec);
    this.updateIsopods(sec);
    if (this.amphibiousCritters.length > 0) {
      const wfX = this.hooks.getWaterfallX ? this.hooks.getWaterfallX() : 108;
      stepAmphibiousCritters(
        this.amphibiousCritters,
        (qx, qy) => this.surfacePointAt(qx, qy, 4),
        this.waterY,
        wfX,
        sec,
        (qx) => this.sandAt(qx),
        WORLD_W,
        this.pellets,
        (cx, cy, species) => {
          this.eatenFeedEvents.push({ species: species ?? 'vampire_crab', foodType: 'pellet' });
          this.hooks.onWaterDrop?.();
          this.particles.push(
            {
              x: cx,
              y: cy - 6,
              vx: -8,
              vy: -16,
              color: '#ff9fe5',
              age: 0,
              life: 0.55,
              gravity: 0,
            },
            {
              x: cx + 2,
              y: cy - 6,
              vx: 8,
              vy: -18,
              color: '#ffe28a',
              age: 0,
              life: 0.55,
              gravity: 0,
            }
          );
        },
        {
          shoreLandings: this.hooks.getShoreLandings?.(),
          waterfallLedges: this.hooks.getWaterfallLedges?.(),
        },
        this.speciesSpeedMult,
        this.speciesSatiety
      );
    }
    this.updateMorpho(sec);
    this.updateParticlesAndSpores(sec);
  }

  private updateMorpho(sec: number): void {
    if (!this.morpho) return;
    const m = this.morpho;
    const fallbackPerch = this.frogPerches.length > 0 ? this.frogPerches[0] : this.dendrobiumPos;
    const perchX = (this.hasDendrobium ? this.dendrobiumPos.x : fallbackPerch.x) - 4;
    const perchY = (this.hasDendrobium ? this.dendrobiumPos.y - 10 : fallbackPerch.y - 6);
    const isNight = this.lighting === 'night' || this.lightBlend > 1.35;
    const isDry = this.humidityPct < 55;
    if (isNight || isDry) {
      m.state = 'perched';
      m.x += (perchX - m.x) * Math.min(1, sec * 2.5);
      m.y += (perchY - m.y) * Math.min(1, sec * 2.5);
      m.wingPhase += sec * 1.4;
      return;
    }

    m.timer -= sec;
    if (m.state === 'perched') {
      m.wingPhase += sec * 2.6;
      if (m.timer <= 0) {
        m.state = 'fly';
        m.timer = 4.2 + Math.random() * 2.8;
      }
    } else {
      m.flightTime += sec * 0.85;
      m.wingPhase += sec * 13.5;
      const targetX = 320 + Math.sin(m.flightTime) * 145;
      const targetY = Math.min(this.waterY - 36, 98 + Math.sin(m.flightTime * 2.0) * 32);
      const dx = targetX - m.x;
      if (Math.abs(dx) > 1.2) m.facing = dx >= 0 ? 1 : -1;
      m.x += dx * Math.min(1, sec * 3.0);
      m.y += (targetY - m.y) * Math.min(1, sec * 3.0);

      if (m.timer <= 0 && Math.hypot(m.x - perchX, m.y - perchY) < 58) {
        m.state = 'perched';
        m.x = perchX;
        m.y = perchY;
        m.timer = 2.6;
      }
    }
  }

  private updateFloaters(sec: number): void {
    for (const fl of this.floaters) {
      const cascadePush = fl.x < 130 ? 8 : 0;
      fl.x += (fl.vx + this.windEnergy * 10 + cascadePush) * sec;
      if (fl.x < 118) {
        fl.x = 118;
        fl.vx = Math.abs(fl.vx);
      } else if (fl.x > 578) {
        fl.x = 578;
        fl.vx = -Math.abs(fl.vx);
      }
    }
  }

  private updateFragments(sec: number): void {
    for (let i = this.cutFragments.length - 1; i >= 0; i--) {
      const f = this.cutFragments[i];
      f.age += sec;
      if (f.age >= f.life) {
        this.cutFragments.splice(i, 1);
        continue;
      }
      if (f.kind === 'water') {
        if (f.y > this.waterY + 2) {
          f.y += f.vy * sec;
          f.vy = Math.min(-5, f.vy * 0.96);
          f.x += Math.sin(this.elapsed * 2.2 + f.phase) * 6 * sec;
        } else {
          f.y = this.waterY + 1 + Math.sin(this.elapsed * 2.5 + f.phase) * 1.2;
          f.x += (7 + this.windEnergy * 16 + Math.sin(f.phase) * 3) * sec;
          if (f.x > WORLD_W - 18) f.x = WORLD_W - 18;
        }
      } else {
        if (f.y < this.waterY + 1) {
          f.vx += Math.sin(this.elapsed * 6 + f.phase) * 20 * sec;
          f.vx *= Math.pow(0.3, sec);
          f.x += f.vx * sec;
          f.y += f.vy * sec;
          if (f.y >= this.waterY) {
            this.ripples.push({ x: f.x, radius: 1, age: 0, life: 0.65 });
          }
        } else {
          f.y = this.waterY + 1;
          f.x += 6 * sec;
        }
      }
    }
  }

  private updatePellets(sec: number): void {
    for (let i = this.pellets.length - 1; i >= 0; i--) {
      const p = this.pellets[i];
      p.age += sec;
      if (p.eaten) {
        this.pellets.splice(i, 1);
        continue;
      }
      if (p.age >= 90) {
        this.dissolvedPelletCount += 1;
        this.pellets.splice(i, 1);
        continue;
      }
      if (!p.settled) {
        const prevY = p.y;
        p.y += p.vy * sec;
        if (prevY < this.waterY && p.y >= this.waterY) {
          p.vy = 13 + Math.random() * 5;
          p.vx *= 0.35;
          this.ripples.push({ x: p.x, radius: 1, age: 0, life: 0.6 });
        }
        p.x += (p.vx + Math.sin(this.elapsed * 4 + i) * 4) * sec;
        p.x = Math.max(20, Math.min(WORLD_W - 20, p.x));
        const floor = this.sandAt(p.x) - 1;
        if (p.y >= floor) {
          p.y = floor;
          p.settled = true;
        }
      }
    }
  }

  private updateDryLeaves(sec: number): void {
    for (let i = this.dryLeaves.length - 1; i >= 0; i--) {
      const leaf = this.dryLeaves[i];
      leaf.age += sec;
      if (!leaf.settled) {
        if (!leaf.inWater) {
          const sway = Math.sin(this.elapsed * 4.2 + leaf.phase) * 14 + this.windEnergy * 16;
          leaf.x = Math.max(20, Math.min(WORLD_W - 20, leaf.x + (leaf.vx + sway) * sec));
          leaf.vx *= Math.pow(0.4, sec);
          leaf.y += leaf.vy * sec;
          const surf = this.surfacePointAt(leaf.x, leaf.y, 4);
          if (surf && Math.abs(surf.y - leaf.y) <= 3 && surf.y < this.waterY - 2) {
            leaf.y = surf.y;
            leaf.settled = true;
          } else if (leaf.y >= this.waterY) {
            leaf.inWater = true;
            leaf.vy = 8 + Math.random() * 4;
            leaf.vx *= 0.25;
            this.ripples.push({ x: leaf.x, radius: 1.5, age: 0, life: 0.7 });
          }
        } else {
          const drift = Math.sin(this.elapsed * 2.4 + leaf.phase) * 6;
          leaf.x = Math.max(20, Math.min(WORLD_W - 20, leaf.x + (leaf.vx + drift) * sec));
          leaf.vx *= Math.pow(0.3, sec);
          leaf.y += leaf.vy * sec;
          const floor = this.sandAt(leaf.x) - 1;
          if (leaf.y >= floor) {
            leaf.y = floor;
            leaf.settled = true;
          }
        }
      }
      if (leaf.inWater && !leaf.tanninReleased && leaf.age >= 1.5) {
        leaf.tanninReleased = true;
        this.waterTannin = Math.min(0.65, this.waterTannin + 0.035);
      }
      let aquaticEater: 'shrimp' | 'snail' | 'stiphodon_goby' | null = null;
      if (leaf.settled) {
        if (!leaf.inWater) {
          for (const iso of this.isopods) {
            if (Math.hypot(iso.x - leaf.x, iso.y - leaf.y) < 12) {
              leaf.age += sec * 5.5;
              break;
            }
          }
        } else {
          for (const sh of this.shrimps) {
            if (Math.hypot(sh.x - leaf.x, sh.y - leaf.y) < 12) {
              leaf.age += sec * 4.5;
              aquaticEater = 'shrimp';
              break;
            }
          }
          if (!aquaticEater) {
            for (const sn of this.snails) {
              if (Math.hypot(sn.x - leaf.x, sn.y - leaf.y) < 12) {
                leaf.age += sec * 4.5;
                aquaticEater = 'snail';
                break;
              }
            }
          }
          if (!aquaticEater) {
            for (const ac of this.amphibiousCritters) {
              if (ac.species === 'stiphodon_goby' && Math.hypot(ac.x - leaf.x, ac.y - leaf.y) < 16) {
                leaf.age += sec * 4.5;
                aquaticEater = 'stiphodon_goby';
                break;
              }
            }
          }
        }
      }
      if (aquaticEater) {
        leaf.lastAquaticEater = aquaticEater;
      }
      if (leaf.age >= leaf.life) {
        const finalEater = aquaticEater ?? leaf.lastAquaticEater;
        if (finalEater) {
          this.eatenFeedEvents.push({ species: finalEater, foodType: 'pellet' });
        }
        this.dryLeaves.splice(i, 1);
      }
    }
  }

  private updateFliesAndFlytraps(sec: number): void {
    const isNight = this.lighting === 'night' || this.lightBlend > 1.4;
    if (!isNight) {
      this.wildFlyTimer -= sec;
      if (this.wildFlyTimer <= 0) {
        this.wildFlyTimer = 7.5 + Math.random() * 6.0;
        if (this.fruitFlies.length < 3) {
          this.spawnFlyAt(180 + Math.random() * 320, 120 + Math.random() * 85);
        }
      }
    }

    for (let i = this.fruitFlies.length - 1; i >= 0; i--) {
      const f = this.fruitFlies[i];
      f.age += sec;
      if (f.caught || f.age > 45) {
        this.fruitFlies.splice(i, 1);
        continue;
      }
      f.vx += (f.anchorX - f.x) * 2.2 * sec + Math.sin(this.elapsed * 7 + f.phase) * 52 * sec;
      f.vy += (f.anchorY - f.y) * 2.2 * sec + Math.cos(this.elapsed * 9 + f.phase) * 44 * sec;
      f.vx *= Math.pow(0.25, sec);
      f.vy *= Math.pow(0.25, sec);
      f.x = Math.max(24, Math.min(WORLD_W - 24, f.x + f.vx * sec));
      f.y = Math.max(28, Math.min(this.waterY - 10, f.y + f.vy * sec));
      const newtInterest = getSpeciesFoodInterest(this.speciesSatiety.fire_newt ?? 70);
      for (let ai = 0; newtInterest > 0 && ai < this.amphibiousCritters.length; ai++) {
        const ac = this.amphibiousCritters[ai];
        if (ac.species === 'fire_newt' && ac.y <= this.waterY + 10 && Math.hypot(f.x - ac.x, f.y - (ac.y - 4)) < 32 * newtInterest) {
          f.caught = true;
          this.eatenFeedEvents.push({ species: 'fire_newt', foodType: 'fly' });
          this.hooks.onTongueSnap?.();
          this.particles.push({
            x: ac.x,
            y: ac.y - 10,
            vx: 0,
            vy: -14,
            color: '#ff9a6e',
            age: 0,
            life: 0.55,
            gravity: 0,
          });
          break;
        }
      }
    }

    for (const trap of this.flytraps) {
      if (trap.state === 'open') {
        for (const fly of this.fruitFlies) {
          if (fly.caught) continue;
          if (Math.hypot(fly.x - trap.x, fly.y - (trap.y - 9)) < 13.5) {
            fly.caught = true;
            trap.state = 'snap';
            trap.stateTimer = 0.09;
            this.trapSnapCount++;
            this.hooks.onTrapSnap?.();
            break;
          }
        }
      } else {
        trap.stateTimer -= sec;
        if (trap.stateTimer <= 0) {
          if (trap.state === 'snap') {
            trap.state = 'closed';
            trap.stateTimer = 4.2;
          } else if (trap.state === 'closed') {
            trap.state = 'digest';
            trap.stateTimer = 4.0;
          } else {
            trap.state = 'open';
            trap.stateTimer = 0;
          }
        }
      }
    }
  }

  private isPerchBusy(idx: number, selfSpecies: FrogSpecies): boolean {
    return this.frogs.some((other) => other.species !== selfSpecies && other.perchIdx === idx);
  }

  private pickSteppingHop(
    frog: DartFrog,
    finalTarget: { x: number; y: number },
    finalPerchIdx: number | null,
    intoBath: boolean
  ): { target: { x: number; y: number }; nextPerchIdx: number; willEnterBath: boolean } {
    const MAX_HOP = 118;
    const totalDist = Math.hypot(finalTarget.x - frog.x, finalTarget.y - frog.y);
    if (totalDist <= MAX_HOP) {
      return {
        target: { x: finalTarget.x, y: finalTarget.y },
        nextPerchIdx: finalPerchIdx !== null ? finalPerchIdx : frog.perchIdx,
        willEnterBath: intoBath,
      };
    }
    // Find a stepping-stone perch within MAX_HOP that moves closer to finalTarget
    let bestIdx = -1;
    let bestGoalDist = totalDist;
    for (let i = 0; i < this.frogPerches.length; i++) {
      if (i === frog.perchIdx) continue;
      const p = this.frogPerches[i];
      const stepDist = Math.hypot(p.x - frog.x, p.y - frog.y);
      const remDist = Math.hypot(finalTarget.x - p.x, finalTarget.y - p.y);
      if (stepDist <= MAX_HOP && stepDist >= 18 && remDist < bestGoalDist - 12) {
        bestGoalDist = remDist;
        bestIdx = i;
      }
    }
    if (bestIdx !== -1) {
      const p = this.frogPerches[bestIdx];
      return { target: { x: p.x, y: p.y }, nextPerchIdx: bestIdx, willEnterBath: false };
    }
    // Fallback: hop ~92px toward finalTarget onto nearest real surface
    const ratio = Math.min(1, 92 / Math.max(1, totalDist));
    const midX = frog.x + (finalTarget.x - frog.x) * ratio;
    const midY = frog.y + (finalTarget.y - frog.y) * ratio;
    const surf = this.surfacePointAt(midX, midY, 36);
    const safeTarget = surf && surf.y < this.waterY - 2 ? { x: surf.x, y: surf.y } : { x: midX, y: Math.min(this.waterY - 6, midY) };
    return { target: safeTarget, nextPerchIdx: frog.perchIdx, willEnterBath: false };
  }

  private startRandomFrogHop(frog: DartFrog): void {
    const MAX_HOP = 118;
    const candidates = frog.allowedPerches.filter((idx) => idx !== frog.perchIdx && !this.isPerchBusy(idx, frog.species));
    if (candidates.length === 0) return;
    const nearby = candidates.filter((idx) => {
      const p = this.frogPerches[idx];
      return Math.hypot(p.x - frog.x, p.y - frog.y) <= MAX_HOP;
    });
    let nextIdx: number;
    if (nearby.length > 0) {
      nextIdx = nearby[Math.floor(Math.random() * nearby.length)];
    } else {
      // Pick the closest candidate and step toward it rather than teleporting across the tank
      candidates.sort((a, b) => {
        const pa = this.frogPerches[a];
        const pb = this.frogPerches[b];
        return Math.hypot(pa.x - frog.x, pa.y - frog.y) - Math.hypot(pb.x - frog.x, pb.y - frog.y);
      });
      nextIdx = candidates[0];
    }
    const step = this.pickSteppingHop(frog, this.frogPerches[nextIdx], nextIdx, false);
    frog.perchIdx = step.nextPerchIdx;
    frog.hopIntoBath = false;
    frog.hopFrom = { x: frog.x, y: frog.y };
    frog.hopTo = step.target;
    frog.facing = frog.hopTo.x < frog.hopFrom.x ? -1 : 1;
    frog.state = 'crouch';
    frog.stateTimer = 0.22;
  }

  private updateFrogs(sec: number): void {
    const isNight = this.lighting === 'night' || this.lightBlend > 1.4;
    const toxicStress = this.getEffectiveToxicStress();
    const shouldHide = isNight || toxicStress > 0.35 || this.humidityPct < 55;

    for (const f of this.frogs) {
      const frogSp = f.species === 'cobalt' ? 'cobalt_frog' : 'golden_frog';
      const fSec = sec * (this.speciesSpeedMult[frogSp] ?? 1);
      const frogInterest = getSpeciesFoodInterest(this.speciesSatiety[frogSp] ?? 70);
      f.blinkTimer -= fSec;
      if (f.blinkTimer <= -0.15) f.blinkTimer = 2.2 + Math.random() * 3.8;

      if (!shouldHide && f.state === 'idle') {
        f.isHiding = false;
        let nearestFly: FruitFly | null = null;
        if (frogInterest > 0) {
          let bestDist = 72 * frogInterest;
          for (const fly of this.fruitFlies) {
            if (fly.caught) continue;
            const d = Math.hypot(fly.x - f.x, fly.y - (f.y - 6));
            if (d < bestDist) {
              bestDist = d;
              nearestFly = fly;
            }
          }
        }
        if (nearestFly) {
          f.facing = nearestFly.x < f.x ? -1 : 1;
          f.tongueTarget = { x: nearestFly.x, y: nearestFly.y };
          f.state = 'stalk';
          f.stateTimer = 0.24;
          nearestFly.caught = true;
          this.tongueCatchCount++;
          this.eatenFeedEvents.push({
            species: f.species === 'cobalt' ? 'cobalt_frog' : 'golden_frog',
            foodType: 'fly',
          });
          continue;
        }
      }

      f.stateTimer -= f.state === 'stalk' ? sec : fSec;

      if (f.state === 'idle') {
        if (shouldHide) {
          f.isHiding = true;
          if (f.perchIdx !== f.shelterPerchIdx) {
            const step = this.pickSteppingHop(f, this.frogPerches[f.shelterPerchIdx], f.shelterPerchIdx, false);
            f.perchIdx = step.nextPerchIdx;
            f.hopIntoBath = false;
            f.hopFrom = { x: f.x, y: f.y };
            f.hopTo = step.target;
            f.facing = f.hopTo.x < f.hopFrom.x ? -1 : 1;
            f.state = 'crouch';
            f.stateTimer = 0.22;
          } else if (isNight && f.stateTimer <= 0) {
            f.state = 'sleep';
            f.stateTimer = 5.0;
          } else if (f.stateTimer <= 0) {
            f.stateTimer = 2.0;
          }
          continue;
        }
        f.isHiding = false;
        if (f.stateTimer <= 0) {
          const canCupBath = f.species === 'cobalt' && this.hasBromeliad && this.bromeliadWater > 0.35;
          if (f.canBathe && (canCupBath || Math.random() < 0.36)) {
            const useShoreBath = !canCupBath || Math.random() < 0.52;
            const bathGoal = useShoreBath
              ? { x: this.shoreBathPos.x + (f.species === 'golden' ? 14 : 0), y: this.shoreBathPos.y }
              : { x: this.bromeliadPos.x, y: this.bromeliadPos.y - 2 };
            const step = this.pickSteppingHop(f, bathGoal, null, true);
            f.perchIdx = step.nextPerchIdx;
            f.hopIntoBath = step.willEnterBath;
            f.hopFrom = { x: f.x, y: f.y };
            f.hopTo = step.target;
            f.facing = f.hopTo.x < f.hopFrom.x ? -1 : 1;
            f.state = 'crouch';
            f.stateTimer = 0.22;
            continue;
          }
          this.startRandomFrogHop(f);
          if (f.state === 'idle') f.stateTimer = 3.0;
        }
      } else if (f.state === 'stalk') {
        if (f.stateTimer <= 0) {
          f.state = 'tongue';
          f.tongueProgress = 0;
          this.hooks.onTongueSnap?.();
        }
      } else if (f.state === 'tongue') {
        f.tongueProgress += sec / 0.42;
        if (f.tongueProgress >= 1) {
          f.tongueProgress = 0;
          f.tongueTarget = null;
          f.state = 'idle';
          f.stateTimer = 2.0 + Math.random() * 2.5;
          this.particles.push({
            x: f.x,
            y: f.y - 13,
            vx: 0,
            vy: -16,
            color: '#ff6f8e',
            age: 0,
            life: 0.75,
            gravity: 0,
          });
        }
      } else if (f.state === 'sleep') {
        if (!isNight) {
          f.state = 'idle';
          f.stateTimer = 1.6 + Math.random() * 2.0;
        }
      } else if (f.state === 'crouch') {
        if (f.stateTimer <= 0) {
          f.state = 'leap';
          f.hopProgress = 0;
          f.depth = 'front';
        }
      } else if (f.state === 'leap') {
        const dist = Math.hypot(f.hopTo.x - f.hopFrom.x, f.hopTo.y - f.hopFrom.y);
        const dur = Math.max(0.32, Math.min(0.56, 0.28 + dist * 0.0022));
        f.hopProgress += fSec / dur;
        if (f.hopProgress >= 1) {
          f.x = f.hopTo.x;
          f.y = f.hopTo.y;
          if (f.hopIntoBath) {
            f.state = 'bathing';
            f.stateTimer = 14 + Math.random() * 10;
            f.hopIntoBath = false;
            this.frogBathingCount++;
            for (let k = 0; k < 5; k++) {
              this.particles.push({
                x: f.x + (Math.random() - 0.5) * 10,
                y: f.y - 4,
                vx: (Math.random() - 0.5) * 36,
                vy: -26 - Math.random() * 18,
                color: '#aef2ff',
                age: 0,
                life: 0.6,
                gravity: 75,
              });
            }
          } else {
            f.depth = this.frogPerches[f.perchIdx].depth;
            f.state = 'idle';
            f.stateTimer = shouldHide ? 0.55 : 3.2 + Math.random() * 4.2;
          }
          continue;
        }
        const p = f.hopProgress;
        const arcH = Math.min(26, 12 + dist * 0.16);
        f.x = lerp(f.hopFrom.x, f.hopTo.x, p);
        f.y = lerp(f.hopFrom.y, f.hopTo.y, p) - 4 * arcH * p * (1 - p);
      } else if (f.state === 'bathing') {
        if (f.y >= this.waterY - 5 && Math.random() < fSec * 1.4) {
          this.ripples.push({ x: f.x, radius: 1.5, age: 0, life: 0.75 });
        }
        if (f.stateTimer <= 0 || isNight) {
          let destIdx = f.shelterPerchIdx;
          if (!isNight) {
            const nearAllowed = f.allowedPerches
              .filter((idx) => !this.isPerchBusy(idx, f.species))
              .sort((a, b) => {
                const pa = this.frogPerches[a];
                const pb = this.frogPerches[b];
                return Math.hypot(pa.x - f.x, pa.y - f.y) - Math.hypot(pb.x - f.x, pb.y - f.y);
              });
            destIdx = nearAllowed.length > 0 ? nearAllowed[0] : 0;
          }
          const step = this.pickSteppingHop(f, this.frogPerches[destIdx], destIdx, false);
          f.perchIdx = step.nextPerchIdx;
          f.hopIntoBath = false;
          f.hopFrom = { x: f.x, y: f.y };
          f.hopTo = step.target;
          f.facing = f.hopTo.x < f.hopFrom.x ? -1 : 1;
          f.state = 'crouch';
          f.stateTimer = 0.22;
        }
      }
    }
  }

  private updateTetras(sec: number): void {
    const toxicStress = this.getEffectiveToxicStress();
    const tetraInterest = getSpeciesFoodInterest(this.speciesSatiety.tetra ?? 70);
    for (let i = 0; i < this.tetras.length; i++) {
      const t = this.tetras[i];
      if (t.flipCooldown > 0) t.flipCooldown = Math.max(0, t.flipCooldown - sec);

      let ax = 0;
      let ay = 0;

      let targetPellet: FoodPellet | null = null;
      let bestP = 96 * tetraInterest;
      if (tetraInterest > 0) {
        for (const pel of this.pellets) {
          if (pel.eaten || pel.age >= 45 || pel.y < this.waterY + 2) continue;
          const d = Math.hypot(pel.x - t.x, pel.y - t.y);
          if (d < bestP) {
            bestP = d;
            targetPellet = pel;
          }
        }
      }

      if (targetPellet) {
        if (bestP < 6) {
          targetPellet.eaten = true;
          this.eatenFeedEvents.push({ species: 'tetra', foodType: 'pellet' });
          this.particles.push({
            x: targetPellet.x,
            y: targetPellet.y,
            vx: 0,
            vy: -14,
            color: '#b8fff6',
            age: 0,
            life: 0.35,
            gravity: 0,
          });
        } else {
          ax += ((targetPellet.x - t.x) / bestP) * (110 * tetraInterest);
          ay += ((targetPellet.y - t.y) / bestP) * (85 * tetraInterest);
        }
      } else {
        let cohX = 0;
        let cohY = 0;
        let aliX = 0;
        let aliY = 0;
        let sepX = 0;
        let sepY = 0;
        const tightSchool = this.ecoHighlightActive;
        const sepRadius = tightSchool ? 16 : 22;
        let count = 0;
        for (let j = 0; j < this.tetras.length; j++) {
          if (i === j) continue;
          const o = this.tetras[j];
          const dx = o.x - t.x;
          const dy = o.y - t.y;
          const d = Math.hypot(dx, dy);
          if (d < (tightSchool ? 128 : 105)) {
            cohX += o.x;
            cohY += o.y;
            aliX += o.vx;
            aliY += o.vy;
            count++;
            if (d < sepRadius && d > 0.1) {
              sepX -= (dx / d) * (sepRadius - d);
              sepY -= (dy / d) * (sepRadius - d);
            }
          }
        }
        if (count > 0) {
          ax += (cohX / count - t.x) * (tightSchool ? 0.95 : 0.55) + (aliX / count - t.vx) * (tightSchool ? 0.95 : 0.65);
          ay += (cohY / count - t.y) * (tightSchool ? 0.72 : 0.4) + (aliY / count - t.vy) * (tightSchool ? 0.85 : 0.55);
        }
        ax += sepX * 1.9 + Math.sin(this.elapsed * 0.7 + t.phase) * 11;
        ay += sepY * 1.5 + Math.cos(this.elapsed * 1.1 + t.phase) * 5;
        if (this.satietyLevel < 42) {
          const surfaceTargetY = this.waterY + 11;
          if (t.y > surfaceTargetY) ay -= 28;
          ax += (WORLD_W * 0.5 - t.x) * 0.18;
        } else if (this.dropletCuriosity && Math.abs(t.x - this.dropletCuriosity.x) < 96) {
          const lookY = this.waterY + 14;
          if (t.y > lookY) ay -= 34;
          ax += (this.dropletCuriosity.x - t.x) * 0.42;
        }
      }

      if (t.x < 56) ax += 72;
      if (t.x > WORLD_W - 56) ax -= 72;
      const surfaceMargin = toxicStress > 0.25 ? 4 : this.satietyLevel < 42 ? 7 : 14;
      if (t.y < this.waterY + surfaceMargin) ay += 55;
      if (t.y > this.sandAt(t.x) - 12) ay -= 58;
      if (toxicStress > 0.25 && t.y > this.waterY + 6) {
        ay -= toxicStress * 96;
      }
      t.gasping = toxicStress > 0.25 && t.y <= this.waterY + 14;
      if (t.gasping && Math.random() < sec * 1.4 && this.bubbles.length < 56) {
        this.bubbles.push({ x: t.x + t.facing * 4, y: this.waterY + 3, vy: 12, phase: t.phase, bright: false });
      }

      t.vx += ax * sec;
      t.vy += ay * sec;
      const spd = Math.hypot(t.vx, t.vy);
      const speedMult = this.speciesSpeedMult.tetra ?? 1;
      const maxSpd = targetPellet
        ? 34 + 20 * tetraInterest
        : (34 + toxicStress * 26) * speedMult;
      const minSpd = 14 * speedMult;
      if (spd > maxSpd) {
        t.vx = (t.vx / spd) * maxSpd;
        t.vy = (t.vy / spd) * maxSpd;
      } else if (spd < minSpd && spd > 0.01) {
        t.vx = (t.vx / spd) * minSpd;
        t.vy = (t.vy / spd) * minSpd;
      }

      t.x = Math.max(30, Math.min(WORLD_W - 30, t.x + t.vx * sec));
      t.y = Math.max(this.waterY + (toxicStress > 0.25 ? 4 : 10), Math.min(this.sandAt(t.x) - 9, t.y + t.vy * sec));

      if (t.flipCooldown <= 0) {
        if (t.vx > 7 && t.facing !== 1) {
          t.facing = 1;
          t.flipCooldown = 0.55;
          if (Math.random() < 0.45) {
            t.depth = t.depth === 'back' ? 'front' : 'back';
          }
        } else if (t.vx < -7 && t.facing !== -1) {
          t.facing = -1;
          t.flipCooldown = 0.55;
          if (Math.random() < 0.45) {
            t.depth = t.depth === 'back' ? 'front' : 'back';
          }
        }
      }
    }
  }

  private updateGlowLimpets(sec: number): void {
    const speedMult = this.speciesSpeedMult.glow_limpet ?? 1;
    const nocturnalPace = this.lightBlend > 0.6 ? 1.35 : 0.55;
    if (this.glowLimpets.length > 0 && this.waterBloom > 0.02) {
      const clearScale = Math.min(1.5, this.glowLimpets.length / 3);
      this.waterBloom = Math.max(0.02, this.waterBloom - sec * 0.0022 * clearScale);
    }
    for (let i = 0; i < this.glowLimpets.length; i++) {
      const l = this.glowLimpets[i];
      l.glowBoost = Math.max(0, l.glowBoost - sec * 0.75);
      l.x += l.dir * l.speed * nocturnalPace * speedMult * sec;
      if (l.x <= l.minX) {
        l.x = l.minX;
        l.dir = 1;
      } else if (l.x >= l.maxX) {
        l.x = l.maxX;
        l.dir = -1;
      }
      l.y = Math.max(this.waterY + 14, this.sandAt(l.x) - 3);
      if (this.lightBlend > 0.85 && Math.random() < sec * 0.35 && this.particles.length < 180) {
        this.particles.push({
          x: l.x + (Math.random() - 0.5) * 6,
          y: l.y - 2,
          vx: (Math.random() - 0.5) * 3,
          vy: -2.5 - Math.random() * 3,
          color: '#7cffbe',
          age: 0,
          life: 0.95,
          gravity: -1.0,
        });
      }
    }
  }

  private updateShrimps(sec: number): void {
    const rawSec = sec;
    sec *= this.speciesSpeedMult.shrimp ?? 1;
    const shrimpInterest = getSpeciesFoodInterest(this.speciesSatiety.shrimp ?? 70);
    const decayingRange = 84 * Math.max(0.5, shrimpInterest);
    const freshRange = shrimpInterest > 0 ? 58 * shrimpInterest : 0;
    for (const sh of this.shrimps) {
      sh.timer -= sec;
      const floorY = this.sandAt(sh.x) - 2;

      if (sh.mode === 'flee') {
        sh.grazeTarget = null;
        sh.x += sh.vx * sec;
        sh.y += sh.vy * sec;
        sh.vx *= Math.pow(0.08, sec);
        sh.vy *= Math.pow(0.08, sec);
        sh.vy += 20 * sec;
        if (sh.y < this.waterY + 6) {
          sh.y = this.waterY + 6;
          sh.vy = Math.max(0, sh.vy);
        }
        if (sh.y > floorY) {
          sh.y = floorY;
          sh.vy = 0;
        }
        if (sh.timer <= 0) {
          sh.mode = 'forage';
          sh.timer = 3.0;
        }
      } else if (sh.mode === 'dart') {
        sh.grazeTarget = null;
        sh.x += sh.vx * sec;
        sh.y += sh.vy * sec;
        sh.vx *= Math.pow(0.18, sec);
        sh.vy *= Math.pow(0.18, sec);
        sh.y = Math.max(this.waterY + 14, Math.min(floorY, sh.y + 12 * sec));
        if (sh.timer <= 0) {
          sh.mode = 'forage';
          sh.timer = 4.0 + Math.random() * 3.0;
        }
      } else if (sh.mode === 'graze') {
        sh.phase += sec * 9.5;
        const target = sh.grazeTarget ?? { x: sh.x, y: Math.max(this.waterY + 6, floorY - 10) };
        sh.x += (target.x - sh.x) * Math.min(1, sec * 3.2);
        sh.y += (target.y - sh.y) * Math.min(1, sec * 3.2);
        if (this.woodBiofilm > 0) {
          this.woodBiofilm = Math.max(0, this.woodBiofilm - sec * 0.0012);
        }
        if (sh.timer <= 0 || this.flowIntensity > 1.25) {
          sh.mode = 'forage';
          sh.grazeTarget = null;
          sh.timer = 3.2 + Math.random() * 2.5;
        }
      } else {
        let nearPellet: FoodPellet | null = null;
        let minD = Infinity;
        let foundDecaying = false;
        for (const p of this.pellets) {
          if (!p.settled || p.eaten) continue;
          const d = Math.abs(p.x - sh.x);
          const isDecaying = p.age >= 45;
          if (isDecaying && d < decayingRange) {
            if (!foundDecaying || d < minD) {
              foundDecaying = true;
              minD = d;
              nearPellet = p;
            }
          } else if (!foundDecaying && freshRange > 0 && d < Math.min(freshRange, minD)) {
            minD = d;
            nearPellet = p;
          }
        }
        if (nearPellet) {
          sh.facing = nearPellet.x >= sh.x ? 1 : -1;
          sh.x += sh.facing * (6 + 14 * Math.max(0.4, shrimpInterest)) * rawSec;
          if (minD < 5) {
            nearPellet.eaten = true;
            this.eatenFeedEvents.push({ species: 'shrimp', foodType: 'pellet' });
          }
        } else {
          sh.x += sh.facing * 6 * sec;
          if (sh.timer <= 0) {
            if (this.flowIntensity <= 1.15 && (this.woodBiofilm > 0.08 || Math.random() < 0.25)) {
              const surf = this.surfacePointAt(sh.x, this.waterY + 24, 68);
              const hasSubmergedRock = Boolean(surf && surf.y >= this.waterY + 5 && surf.y <= floorY - 2);
              sh.mode = 'graze';
              sh.grazeTarget = hasSubmergedRock
                ? { x: surf!.x, y: surf!.y }
                : { x: sh.x, y: floorY };
              sh.timer = 2.6 + Math.random() * 1.8;
              this.shrimpGrazingCount++;
            } else {
              const r = Math.random();
              if (r < 0.2) {
                sh.mode = 'dart';
                sh.facing = Math.random() < 0.5 ? 1 : -1;
                sh.vx = sh.facing * 38;
                sh.vy = -14;
                sh.timer = 0.85;
                if (Math.random() < 0.4) {
                  sh.depth = sh.depth === 'back' ? 'front' : 'back';
                }
              } else {
                if (Math.abs(sh.x - this.valleyTargetX) > 48 && Math.random() < 0.65) {
                  sh.facing = this.valleyTargetX >= sh.x ? 1 : -1;
                } else if (Math.random() < 0.4) {
                  sh.facing = sh.facing === 1 ? -1 : 1;
                  if (Math.random() < 0.4) {
                    sh.depth = sh.depth === 'back' ? 'front' : 'back';
                  }
                }
                sh.timer = 3.5 + Math.random() * 3.5;
              }
            }
          }
        }
        sh.y += (floorY - sh.y) * Math.min(1, sec * 4);
      }

      if (sh.x < 42) {
        sh.x = 42;
        sh.facing = 1;
      } else if (sh.x > WORLD_W - 42) {
        sh.x = WORLD_W - 42;
        sh.facing = -1;
      }
    }
  }

  private updateSnails(sec: number): void {
    sec *= this.speciesSpeedMult.snail ?? 1;
    const snailInterest = getSpeciesFoodInterest(this.speciesSatiety.snail ?? 70);
    const mineralBoost = this.waterSource === 'spring_mineral' ? 1.25 : 1.0;
    for (const sn of this.snails) {
      if (sn.tuckTimer > 0) {
        sn.tuckTimer = Math.max(0, sn.tuckTimer - sec);
        continue;
      }
      if (sn.turnTimer > 0) {
        sn.turnTimer -= sec;
        if (sn.turnTimer <= 0) sn.dir = sn.pendingDir;
        continue;
      }
      sn.x += sn.dir * 4.5 * mineralBoost * sec;
      if (sn.x > sn.maxX) {
        sn.x = sn.maxX;
        sn.pendingDir = -1;
        sn.turnTimer = 0.45;
      } else if (sn.x < sn.minX) {
        sn.x = sn.minX;
        sn.pendingDir = 1;
        sn.turnTimer = 0.45;
      }
      sn.y = this.sandAt(sn.x) - 5;

      const col = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(sn.x / CELL_PX)));
      const row = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(sn.y / CELL_PX)));
      for (let dr = -1; dr <= 1; dr++) {
        const nr = row + dr;
        if (nr < 0 || nr >= GRID_ROWS) continue;
        for (let dc = -1; dc <= 1; dc++) {
          const nc = col + dc;
          if (nc < 0 || nc >= GRID_COLS) continue;
          const idx = nr * GRID_COLS + nc;
          if (this.glassAlgae[idx] > 0) {
            const weight = dr === 0 && dc === 0 ? 1.0 : 0.55;
            this.glassAlgae[idx] = Math.max(0, this.glassAlgae[idx] - sec * 0.25 * mineralBoost * weight);
          }
        }
      }
      let snailPellet: FoodPellet | null = null;
      for (const p of this.pellets) {
        if (!p.settled || p.eaten) continue;
        if (Math.abs(p.x - sn.x) < 10) {
          if (p.age >= 45) {
            snailPellet = p;
            break;
          }
          if (snailInterest > 0 && !snailPellet) snailPellet = p;
        }
      }
      if (snailPellet) {
        snailPellet.eaten = true;
        this.eatenFeedEvents.push({ species: 'snail', foodType: 'pellet' });
      }
    }
  }

  private updateIsopods(sec: number): void {
    for (const iso of this.isopods) {
      if (iso.rollTimer > 0) {
        iso.rollTimer -= sec;
        const stepX = Math.max(iso.minX, Math.min(iso.maxX, iso.x + iso.dir * 14 * sec));
        const fh = this.surfacePointAt(stepX, iso.y, 4);
        if (fh && Math.abs(fh.x - stepX) <= 3 && Math.abs(fh.y - iso.y) <= 9 && fh.y < this.waterY - 4) {
          iso.x = fh.x;
          iso.y = fh.y;
        } else {
          iso.dir = (iso.dir === 1 ? -1 : 1) as 1 | -1;
        }
      } else if (iso.turnTimer > 0) {
        iso.turnTimer -= sec;
        if (iso.turnTimer <= 0) iso.dir = iso.pendingDir;
      } else {
        const nextX = iso.x + iso.dir * 12 * sec;
        const withinBounds = nextX >= iso.minX && nextX <= iso.maxX;
        const foothold = withinBounds ? this.surfacePointAt(nextX, iso.y, 4) : null;
        if (
          withinBounds &&
          foothold &&
          Math.abs(foothold.x - nextX) <= 3 &&
          Math.abs(foothold.y - iso.y) <= 9 &&
          foothold.y < this.waterY - 4
        ) {
          iso.x = nextX;
          iso.y = foothold.y;
        } else {
          iso.pendingDir = (iso.dir === 1 ? -1 : 1) as 1 | -1;
          iso.turnTimer = 0.36;
        }
      }
    }
  }

  private updateParticlesAndSpores(sec: number): void {
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y -= b.vy * sec;
      b.x += Math.sin(this.elapsed * 3.5 + b.phase) * 3.8 * sec;
      if (b.y <= this.waterY + 1) {
        if (b.bright && Math.random() < 0.35) {
          this.ripples.push({ x: b.x, radius: 1, age: 0, life: 0.45 });
        }
        this.bubbles.splice(i, 1);
      }
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.age += sec;
      rp.radius += 20 * sec;
      if (rp.age >= rp.life) this.ripples.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += sec;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * sec;
      p.x += p.vx * sec;
      p.y += p.vy * sec;
      if (p.gravity > 20 && Math.abs(p.y - this.waterY) < 3 && p.vy > 36) {
        this.ripples.push({ x: p.x, radius: 1, age: 0, life: 0.55 });
        this.particles.splice(i, 1);
      }
    }

    for (const d of this.dustMotes) {
      d.y -= d.vy * sec;
      if (d.y < 16) d.y = this.waterY - 14;
      d.x += Math.sin(this.elapsed * 0.8 + d.phase) * 1.6 * sec;
    }

    for (const ff of this.fireflies) {
      ff.x = ff.bx + Math.sin(this.elapsed * 0.8 + ff.phase) * 15;
      ff.y = ff.by + Math.cos(this.elapsed * 1.1 + ff.phase) * 9;
    }

    if (this.lightBlend > 0.3 && this.mushroomClusters.length > 0) {
      this.sporeTimer -= sec;
      if (this.sporeTimer <= 0 && this.spores.length < 28) {
        this.sporeTimer = 0.24 + Math.random() * 0.32;
        const m = this.mushroomClusters[Math.floor(Math.random() * this.mushroomClusters.length)];
        this.spores.push({
          x: m.x + (Math.random() - 0.5) * 12,
          y: m.y - 8,
          vy: 8 + Math.random() * 7,
          phase: Math.random() * 6.28,
          cyan: m.type === 'cyan',
          age: 0,
          life: 2.8 + Math.random() * 1.2,
        });
      }
    }
    for (let i = this.spores.length - 1; i >= 0; i--) {
      const s = this.spores[i];
      s.age += sec;
      if (s.age >= s.life) {
        this.spores.splice(i, 1);
        continue;
      }
      s.y -= s.vy * sec;
      s.x += Math.sin(this.elapsed * 2 + s.phase) * 4 * sec;
    }
  }

  public countPlantOxygenBubbles(): number {
    let count = 0;
    for (let i = 0; i < this.bubbles.length; i++) {
      if (this.bubbles[i].bright) count++;
    }
    return count;
  }

  public getActiveFaunaSpeciesIds(): StarterFaunaId[] {
    const ids: StarterFaunaId[] = [];
    if (this.shrimps.length > 0) ids.push('shrimp');
    if (this.snails.length > 0) ids.push('snail');
    if (this.tetras.length > 0) ids.push('tetra');
    if (this.glowLimpets.length > 0) ids.push('glow_limpet');
    if (this.frogs.some((f) => f.species === 'cobalt')) ids.push('cobalt_frog');
    if (this.frogs.some((f) => f.species === 'golden')) ids.push('golden_frog');
    for (let i = 0; i < this.amphibiousCritters.length; i++) {
      const sp = this.amphibiousCritters[i].species as StarterFaunaId;
      if (ids.indexOf(sp) === -1) ids.push(sp);
    }
    if (this.dayGeckos.length > 0) ids.push('day_gecko');
    if (this.treeSnails.length > 0) ids.push('tree_snail');
    return ids;
  }

  private createDayGeckoInstance(slot: number, gen: number, juvenileProgress: number): DayGecko {
    const wfX = this.hooks.getWaterfallX ? this.hooks.getWaterfallX() : 108;
    const baseX = slot === 0 ? Math.min(WORLD_W - 88, Math.max(210, wfX + 145)) : Math.min(WORLD_W - 64, Math.max(360, wfX + 275));
    const baseY = slot === 0 ? Math.max(54, Math.min(this.waterY - 64, 86)) : Math.max(64, Math.min(this.waterY - 52, 108));
    return {
      x: baseX,
      y: baseY,
      targetX: baseX + (slot === 0 ? 36 : -36),
      targetY: baseY + 12,
      angle: slot === 0 ? -0.3 : 0.3,
      facing: slot === 0 ? 1 : -1,
      state: 'perch',
      stateTimer: 2.2 + slot * 1.1,
      headTilt: 0,
      phase: slot * 2.1,
      gen,
      juvenileProgress,
    };
  }

  private createTreeSnailInstance(slot: number, gen: number, juvenileProgress: number): TreeSnail {
    const seeds: Array<{ x: number; y: number; span: number }> = [
      { x: 146, y: 158, span: 58 },
      { x: 472, y: 162, span: 68 },
      { x: 296, y: 156, span: 56 },
    ];
    const seed = seeds[slot % seeds.length];
    const grounded = this.surfacePointAt(seed.x, seed.y, 92);
    const fallbackPerch = this.frogPerches[slot % Math.max(1, this.frogPerches.length)];
    const sx = grounded ? grounded.x : fallbackPerch ? fallbackPerch.x : seed.x;
    const sy = grounded
      ? Math.min(this.waterY - 8, grounded.y)
      : fallbackPerch
        ? Math.min(this.waterY - 8, fallbackPerch.y)
        : Math.min(this.waterY - 12, this.surfaceAt(sx, seed.y));
    return {
      x: sx,
      y: sy,
      vx: slot % 2 === 0 ? 3.2 : -3.2,
      vy: 0,
      facing: slot % 2 === 0 ? 1 : -1,
      minX: Math.max(36, sx - seed.span),
      maxX: Math.min(WORLD_W - 36, sx + seed.span),
      minY: Math.max(48, sy - 42),
      maxY: Math.max(72, this.waterY - 8),
      tucked: false,
      tuckTimer: 0,
      phase: slot * 1.9,
      gen,
      juvenileProgress,
    };
  }

  private updateBackwallLifeAndDroplets(sec: number): void {
    if (this.recentMistSec > 0) this.recentMistSec = Math.max(0, this.recentMistSec - sec);
    if (this.dropletCuriosity) {
      this.dropletCuriosity.timer -= sec;
      if (this.dropletCuriosity.timer <= 0) this.dropletCuriosity = null;
    }

    // 1. 喷雾后背板渗水丝
    for (let i = this.backwallSeepage.length - 1; i >= 0; i--) {
      const sp = this.backwallSeepage[i];
      sp.age += sec;
      if (sp.age >= sp.life) {
        this.backwallSeepage.splice(i, 1);
        continue;
      }
      if (Math.random() < sec * 0.22 && this.mossDroplets.length < 18) {
        this.mossDroplets.push({
          x: sp.x + Math.sin(sp.age * 2 + sp.phase) * 2,
          y: sp.bottomY,
          vy: 14,
          radius: 1.5,
        });
      }
    }

    // 2. 苔藓/蕨蔓抖落水珠 -> 落水激起涟漪并吸引附近灯鱼抬头张望
    for (let i = this.mossDroplets.length - 1; i >= 0; i--) {
      const d = this.mossDroplets[i];
      d.vy += 170 * sec;
      d.y += d.vy * sec;
      if (d.y >= this.waterY - 1) {
        this.ripples.push({ x: d.x, radius: 2, age: 0, life: 0.95 });
        this.hooks.onWaterDrop?.();
        this.dropletCuriosity = { x: d.x, timer: 3.2 };
        this.mossDroplets.splice(i, 1);
      }
    }

    // WB minimal unblock: EcosystemEngine exposes `lighting` / `lightBlend` (no `lightingPreset`)
    const isNight = this.lighting === 'night' || this.lightBlend > 1.4;
    const wfX = this.hooks.getWaterfallX ? this.hooks.getWaterfallX() : 108;

    // 3. 霓虹蓝尾日行守宫：纯日行立体背板巡墙 + 捕食手动投放果蝇 + 夜晚入岩缝安睡
    const geckoInterest = getSpeciesFoodInterest(this.speciesSatiety.day_gecko ?? 82);
    const geckoSpeedMult = this.speciesSpeedMult.day_gecko ?? 1;
    for (let i = 0; i < this.dayGeckos.length; i++) {
      const g = this.dayGeckos[i];
      g.phase += sec * 2.4;
      g.headTilt *= Math.max(0, 1 - sec * 1.4);
      if (isNight) {
        g.state = 'sleep';
        const restX = i === 0 ? Math.min(WORLD_W - 64, Math.max(196, wfX + 120)) : Math.min(WORLD_W - 56, 468);
        const restY = Math.max(46, Math.min(this.waterY - 76, 62 + i * 16));
        const dx = restX - g.x;
        const dy = restY - g.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 3) {
          const step = Math.min(dist, 24 * sec);
          g.x += (dx / dist) * step;
          g.y += (dy / dist) * step;
          g.angle = Math.atan2(dy, dx);
          g.facing = dx >= 0 ? 1 : -1;
        }
        continue;
      }
      if (g.state === 'sleep') {
        g.state = 'perch';
        g.stateTimer = 1.6;
      }
      // 搜寻背板上方区域手动投放的果蝇
      let huntFly: FruitFly | null = null;
      if (geckoInterest > 0 && this.fruitFlies.length > 0) {
        let bestDist = 148;
        for (let fi = 0; fi < this.fruitFlies.length; fi++) {
          const fly = this.fruitFlies[fi];
          if (fly.caught || fly.y > this.waterY - 22) continue;
          const d = Math.hypot(fly.x - g.x, fly.y - g.y);
          if (d < bestDist) {
            bestDist = d;
            huntFly = fly;
          }
        }
      }
      if (huntFly) {
        g.state = 'hunt';
        const dx = huntFly.x - g.x;
        const dy = huntFly.y - g.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 14) {
          huntFly.caught = true;
          this.eatenFeedEvents.push({ species: 'day_gecko', foodType: 'fly' });
          this.hooks.onTongueSnap?.();
          g.state = 'perch';
          g.stateTimer = 2.6;
          g.headTilt = 0.25;
        } else {
          const spd = 62 * geckoSpeedMult;
          g.x += (dx / dist) * Math.min(dist, spd * sec);
          g.y += (dy / dist) * Math.min(dist, spd * sec);
          g.angle = Math.atan2(dy, dx);
          g.facing = dx >= 0 ? 1 : -1;
        }
        continue;
      }
      g.stateTimer -= sec;
      if (g.state === 'perch') {
        if (g.stateTimer <= 0) {
          g.state = 'climb';
          g.stateTimer = 2.2 + Math.random() * 2.4;
          let nx = 56 + Math.random() * (WORLD_W - 112);
          if (Math.abs(nx - wfX) < 34) nx = Math.min(WORLD_W - 56, wfX + 58 + Math.random() * 140);
          g.targetX = nx;
          g.targetY = Math.max(46, Math.min(this.waterY - 38, 52 + Math.random() * Math.max(38, this.waterY - 96)));
        }
      } else {
        const dx = g.targetX - g.x;
        const dy = g.targetY - g.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4 || g.stateTimer <= 0) {
          g.state = 'perch';
          g.stateTimer = 2.6 + Math.random() * 3.4;
          g.headTilt = (Math.random() - 0.5) * 0.4;
        } else {
          const spd = 34 * geckoSpeedMult;
          g.x += (dx / dist) * Math.min(dist, spd * sec);
          g.y += (dy / dist) * Math.min(dist, spd * sec);
          g.angle = Math.atan2(dy, dx);
          g.facing = dx >= 0 ? 1 : -1;
        }
      }
    }

    // 4. 雨林糖果树蜗：严格贴附真实苔石与沉木表面轮廓爬行，绝不悬空；白天干燥时半缩进湿苔缝打盹（仍可点击）
    const snailActive = isNight || this.humidityPct >= 70 || this.recentMistSec > 0;
    const snailSpeedMult = this.speciesSpeedMult.tree_snail ?? 1;
    for (let i = 0; i < this.treeSnails.length; i++) {
      const ts = this.treeSnails[i];
      ts.phase += sec * 1.4;
      if (ts.tuckTimer > 0) ts.tuckTimer = Math.max(0, ts.tuckTimer - sec);
      ts.tucked = !snailActive || ts.tuckTimer > 0;
      if (ts.tucked) continue;
      const nextX = ts.x + ts.vx * snailSpeedMult * sec;
      const withinBounds = nextX >= ts.minX && nextX <= ts.maxX;
      const foothold = withinBounds ? this.surfacePointAt(nextX, ts.y, 5) : null;
      if (
        withinBounds &&
        foothold &&
        Math.abs(foothold.x - nextX) <= 3.5 &&
        Math.abs(foothold.y - ts.y) <= 9 &&
        foothold.y < this.waterY - 6
      ) {
        ts.x = nextX;
        ts.y = foothold.y;
      } else {
        ts.vx = -ts.vx;
      }
      ts.facing = ts.vx >= 0 ? 1 : -1;
    }
  }

  public introduceFaunaSpecies(species: StarterFaunaId): boolean {
    const active = this.getActiveFaunaSpeciesIds();
    const isPairableAmp = species === 'vampire_crab' || species === 'fire_newt' || species === 'stiphodon_goby';
    if (isPairableAmp) {
      const currentCount = this.amphibiousCritters.filter((c) => c.species === species).length;
      if (currentCount >= 2) return false;
    } else if (active.indexOf(species) !== -1) {
      return false;
    }
    if (species === 'tetra') {
      for (let i = 0; i < 10; i++) {
        const tx = 112 + ((i * 31) % 420);
        const ty = this.waterY + 14 + (i % 4) * 9;
        const facing: 1 | -1 = i % 2 === 0 ? 1 : -1;
        this.tetras.push({
          x: tx,
          y: ty,
          vx: facing * (16 + (i % 3) * 4),
          vy: ((i % 3) - 1) * 3,
          facing,
          flipCooldown: i * 0.08,
          phase: i * 0.9,
          depth: i % 3 === 0 ? 'back' : 'front',
        });
      }
      this.grantBreathingHalo('tetra');
      return true;
    }
    if (species === 'glow_limpet') {
      for (let i = 0; i < 3; i++) {
        const lx = Math.max(76, Math.min(WORLD_W - 76, 152 + i * 124));
        this.glowLimpets.push({
          x: lx,
          y: Math.max(this.waterY + 14, this.sandAt(lx) - 3),
          dir: i % 2 === 0 ? 1 : -1,
          speed: 3.4 + (i % 3) * 0.6,
          minX: Math.max(52, lx - 84),
          maxX: Math.min(WORLD_W - 52, lx + 84),
          glowBoost: 0.8,
          phase: i * 1.7,
          depth: i % 2 === 0 ? 'front' : 'back',
        });
      }
      this.grantBreathingHalo('glow_limpet');
      return true;
    }
    if (species === 'shrimp') {
      const xs = [120, 186, 252, 336, 418, 496];
      for (let i = 0; i < xs.length; i++) {
        this.shrimps.push({
          x: xs[i],
          y: this.sandAt(xs[i]) - 2,
          vx: 0,
          vy: 0,
          facing: i % 2 === 0 ? 1 : -1,
          mode: 'forage',
          timer: 1.5 + i * 0.6,
          phase: i * 1.1,
          depth: i % 3 === 1 ? 'back' : 'front',
        });
      }
      this.grantBreathingHalo('cherry_shrimp');
      return true;
    }
    if (species === 'snail') {
      this.snails.push(
        { x: 242, y: this.sandAt(242) - 4, dir: 1, pendingDir: 1, turnTimer: 0, tuckTimer: 0, minX: 156, maxX: 370 },
        { x: 492, y: this.sandAt(492) - 4, dir: -1, pendingDir: -1, turnTimer: 0, tuckTimer: 0, minX: 416, maxX: 576 }
      );
      this.grantBreathingHalo('mystery_snail');
      return true;
    }
    if (species === 'cobalt_frog' && this.frogPerches.length > 0) {
      this.frogs.push({
        species: 'cobalt',
        x: this.frogPerches[0].x,
        y: this.frogPerches[0].y,
        depth: this.frogPerches[0].depth,
        facing: 1,
        state: 'idle',
        stateTimer: 2.8,
        blinkTimer: 2.2,
        perchIdx: 0,
        allowedPerches: [0, 1, 2, 3, 4, 8],
        shelterPerchIdx: 3,
        canBathe: true,
        hopFrom: { x: this.frogPerches[0].x, y: this.frogPerches[0].y },
        hopTo: { x: this.frogPerches[0].x, y: this.frogPerches[0].y },
        hopProgress: 0,
        hopIntoBath: false,
        tongueTarget: null,
        tongueProgress: 0,
      });
      this.grantBreathingHalo('cobalt_dart');
      return true;
    }
    if (species === 'golden_frog' && this.frogPerches.length > 5) {
      this.frogs.push({
        species: 'golden',
        x: this.frogPerches[5].x,
        y: this.frogPerches[5].y,
        depth: this.frogPerches[5].depth,
        facing: -1,
        state: 'idle',
        stateTimer: 3.4,
        blinkTimer: 3.1,
        perchIdx: 5,
        allowedPerches: [1, 4, 5, 6, 7, 9],
        shelterPerchIdx: 7,
        canBathe: true,
        hopFrom: { x: this.frogPerches[5].x, y: this.frogPerches[5].y },
        hopTo: { x: this.frogPerches[5].x, y: this.frogPerches[5].y },
        hopProgress: 0,
        hopIntoBath: false,
        tongueTarget: null,
        tongueProgress: 0,
      });
      this.grantBreathingHalo('golden_dart');
      return true;
    }
    if (species === 'vampire_crab' || species === 'fire_newt' || species === 'stiphodon_goby') {
      const wfX = this.hooks.getWaterfallX ? this.hooks.getWaterfallX() : 108;
      const landings = this.hooks.getShoreLandings ? this.hooks.getShoreLandings() : [];
      const existingCount = this.amphibiousCritters.filter((c) => c.species === species).length;
      if (existingCount >= 3) return false;
      const slotsToSpawn = existingCount === 0 ? [0, 1] : [existingCount];
      for (let si = 0; si < slotsToSpawn.length; si++) {
        const slot = slotsToSpawn[si];
        const fresh = createAmphibiousCritterVariant(species, this.waterY, wfX, WORLD_W, slot, {
          id: `${species}_${Date.now()}_${slot}`,
          gen: 0,
          juvenileProgress: 1,
        });
        if (species === 'vampire_crab' && landings.length > 0) {
          const landing = slot === 0 ? landings[0] : landings[landings.length - 1];
          fresh.x = landing.x;
          fresh.y = Math.min(this.waterY, landing.y);
        }
        fresh.hasBreathingHalo = true;
        this.amphibiousCritters.push(fresh);
      }
      this.grantBreathingHalo(species);
      return true;
    }
    if (species === 'day_gecko') {
      this.dayGeckos.push(this.createDayGeckoInstance(0, 0, 1));
      this.grantBreathingHalo('day_gecko');
      return true;
    }
    if (species === 'tree_snail') {
      this.treeSnails.push(this.createTreeSnailInstance(0, 0, 1), this.createTreeSnailInstance(1, 0, 1));
      this.grantBreathingHalo('tree_snail');
      return true;
    }
    return false;
  }

  /** Re-seats plant-associated breeding eggs safely onto the nearest remaining stem or sand base if trimmed. */
  private reanchorPlantPrecursors(): void {
    for (let i = 0; i < this.breedingPrecursors.length; i++) {
      const p = this.breedingPrecursors[i];
      if (p.species !== 'tetra' && p.species !== 'fire_newt') continue;
      if (this.stems.length > 0) {
        let nearest = this.stems[0];
        let bestD = Math.abs(nearest.x - p.x);
        for (let si = 1; si < this.stems.length; si++) {
          const d = Math.abs(this.stems[si].x - p.x);
          if (d < bestD) {
            bestD = d;
            nearest = this.stems[si];
          }
        }
        p.x = nearest.x;
        const sandY = this.sandAt(nearest.x);
        const approxTipY = Math.max(this.waterY + 14, sandY - Math.max(8, nearest.segments * 5));
        p.y = p.species === 'fire_newt' ? approxTipY : Math.min(sandY - 6, approxTipY + 8);
      } else {
        p.y = Math.max(this.waterY + 14, this.sandAt(p.x) - 5);
      }
    }
  }

  public startBreedingPrecursor(
    species: BreedingPrecursorSpecies,
    simDay: number,
    nextGen: number
  ): BreedingPrecursor | null {
    if (this.breedingPrecursors.some((p) => p.species === species)) return null;
    const wfX = this.hooks.getWaterfallX ? this.hooks.getWaterfallX() : 108;
    let x = WORLD_W * 0.5;
    let y = this.waterY + 18;
    if (species === 'mystery_snail') {
      x = Math.min(WORLD_W - 44, Math.max(44, wfX + 42));
      y = Math.max(48, this.waterY - 9);
    } else if (species === 'glow_limpet') {
      const ref = this.glowLimpets[0];
      x = ref ? ref.x : 210;
      y = Math.max(this.waterY + 14, this.sandAt(x) - 6);
    } else if (species === 'stiphodon_goby') {
      const ref = this.amphibiousCritters.find((c) => c.species === 'stiphodon_goby');
      x = ref ? ref.x : wfX + 26;
      y = Math.max(this.waterY + 12, this.sandAt(x) - 5);
    } else if (species === 'vampire_crab') {
      const ref = this.amphibiousCritters.find((c) => c.species === 'vampire_crab');
      x = ref ? ref.x : wfX + 64;
      y = this.waterY - 3;
    } else if (species === 'tetra' || species === 'fire_newt') {
      const stem = this.stems.length > 0 ? this.stems[Math.floor(this.stems.length * 0.5)] : null;
      x = stem ? stem.x : WORLD_W * 0.48;
      y = species === 'fire_newt' ? this.waterY + 16 : this.waterY + 28;
    } else if (species === 'day_gecko') {
      x = this.hasBromeliad ? this.bromeliadPos.x + 12 : Math.min(WORLD_W - 76, wfX + 185);
      y = this.hasBromeliad ? Math.max(52, this.bromeliadPos.y - 12) : Math.max(58, this.waterY - 72);
    } else if (species === 'tree_snail') {
      const ref = this.treeSnails[0];
      x = ref ? ref.x : 182;
      y = ref ? ref.y : Math.max(76, this.waterY - 42);
    }
    const prec: BreedingPrecursor = {
      species,
      startedDay: simDay,
      durationDays: 1.2,
      x,
      y,
      nextGen,
    };
    this.breedingPrecursors.push(prec);
    return prec;
  }

  private createOffspringFrog(frogSp: FrogSpecies, gen: number, juvenileProgress: number): DartFrog {
    const allowedPerches = frogSp === 'cobalt' ? [0, 1, 2, 3, 4, 8] : [1, 4, 5, 6, 7, 9];
    const occupied = new Set(this.frogs.map((f) => f.perchIdx));
    let perchIdx = allowedPerches.find((idx) => !occupied.has(idx) && idx < this.frogPerches.length);
    if (perchIdx === undefined) perchIdx = frogSp === 'cobalt' ? 2 : 6;
    const perch = this.frogPerches[perchIdx] ?? this.frogPerches[0];
    return {
      species: frogSp,
      x: perch.x,
      y: perch.y,
      depth: perch.depth,
      facing: frogSp === 'cobalt' ? -1 : 1,
      state: 'idle',
      stateTimer: 2.2,
      blinkTimer: 1.8,
      perchIdx,
      allowedPerches,
      shelterPerchIdx: frogSp === 'cobalt' ? 3 : 7,
      canBathe: true,
      hopFrom: { x: perch.x, y: perch.y },
      hopTo: { x: perch.x, y: perch.y },
      hopProgress: 0,
      hopIntoBath: false,
      tongueTarget: null,
      tongueProgress: 0,
      gen,
      juvenileProgress,
    };
  }

  public spawnOffspringVisual(species: string, gen: number): boolean {
    const clampedGen = Math.max(1, Math.min(3, Math.floor(gen)));
    if (species === 'cobalt_dart' || species === 'golden_dart') {
      const frogSp: FrogSpecies = species === 'cobalt_dart' ? 'cobalt' : 'golden';
      const existing = this.frogs.filter((f) => f.species === frogSp);
      if (existing.length >= 2) {
        // 已达两代同堂上限（2 只），最老亲代功成身退归隐林深，腾出栖位给新一代幼蛙
        let oldest = existing[0];
        for (let i = 1; i < existing.length; i++) {
          if ((existing[i].gen ?? 0) < (oldest.gen ?? 0)) oldest = existing[i];
        }
        this.frogs = this.frogs.filter((f) => f !== oldest);
        this.pendingLineageRetirements.push({ species });
      }
      this.frogs.push(this.createOffspringFrog(frogSp, clampedGen, 0));
      return true;
    }
    if (species === 'vampire_crab' || species === 'fire_newt' || species === 'stiphodon_goby') {
      const ampSp = species as AmphibiousSpecies;
      const existing = this.amphibiousCritters.filter((c) => c.species === ampSp);
      if (existing.length < 3) {
        const wfX = this.hooks.getWaterfallX ? this.hooks.getWaterfallX() : 108;
        const child = createAmphibiousCritterVariant(ampSp, this.waterY, wfX, WORLD_W, existing.length, {
          id: `${ampSp}_f${clampedGen}_${Date.now()}`,
          gen: clampedGen,
          juvenileProgress: 0,
        });
        this.amphibiousCritters.push(child);
        return true;
      }
      if (existing.length > 0) {
        const target = existing[existing.length - 1];
        target.gen = Math.max(target.gen ?? 0, clampedGen);
        target.juvenileProgress = 0.25;
        return true;
      }
      return false;
    }
    if (species === 'tetra') {
      if (this.tetras.length < 15) {
        const stem = this.stems.length > 0 ? this.stems[Math.floor(this.stems.length * 0.5)] : null;
        const tx = stem ? stem.x : WORLD_W * 0.5;
        this.tetras.push({
          x: tx,
          y: this.waterY + 24,
          vx: 16,
          vy: 0,
          facing: 1,
          flipCooldown: 0.1,
          phase: Math.random() * 6,
          depth: 'front',
          gen: clampedGen,
          juvenileProgress: 0,
        });
        return true;
      }
      if (this.tetras.length > 1) {
        const target = this.tetras[this.tetras.length - 1];
        target.gen = Math.max(target.gen ?? 0, clampedGen);
        return true;
      }
      return false;
    }
    if (species === 'mystery_snail' || species === 'snail') {
      if (this.snails.length < 3) {
        const slot = this.snails.length;
        const minX = slot === 2 ? 260 : 120;
        const maxX = slot === 2 ? 470 : 320;
        const sx = (minX + maxX) * 0.5;
        this.snails.push({
          x: sx,
          y: this.sandAt(sx) - 4,
          dir: slot % 2 === 0 ? 1 : -1,
          pendingDir: 1,
          turnTimer: 0,
          tuckTimer: 0,
          minX,
          maxX,
          gen: clampedGen,
          juvenileProgress: 0,
        });
        return true;
      }
      if (this.snails.length > 0) {
        const target = this.snails[this.snails.length - 1];
        target.gen = Math.max(target.gen ?? 0, clampedGen);
        return true;
      }
      return false;
    }
    if (species === 'glow_limpet') {
      if (this.glowLimpets.length < 4) {
        const lx = Math.max(84, Math.min(WORLD_W - 84, 240 + this.glowLimpets.length * 48));
        this.glowLimpets.push({
          x: lx,
          y: Math.max(this.waterY + 14, this.sandAt(lx) - 3),
          dir: 1,
          speed: 3.6,
          minX: Math.max(60, lx - 90),
          maxX: Math.min(WORLD_W - 60, lx + 90),
          glowBoost: 0.4,
          phase: Math.random() * 6,
          depth: 'front',
          gen: clampedGen,
          juvenileProgress: 0,
        });
        return true;
      }
      if (this.glowLimpets.length > 0) {
        const target = this.glowLimpets[this.glowLimpets.length - 1];
        target.gen = Math.max(target.gen ?? 0, clampedGen);
        return true;
      }
      return false;
    }
    if (species === 'day_gecko') {
      if (this.dayGeckos.length >= 2) {
        let oldest = this.dayGeckos[0];
        for (let i = 1; i < this.dayGeckos.length; i++) {
          if ((this.dayGeckos[i].gen ?? 0) < (oldest.gen ?? 0)) oldest = this.dayGeckos[i];
        }
        this.dayGeckos = this.dayGeckos.filter((g) => g !== oldest);
        this.pendingLineageRetirements.push({ species: 'day_gecko' });
      }
      this.dayGeckos.push(this.createDayGeckoInstance(this.dayGeckos.length, clampedGen, 0));
      return true;
    }
    if (species === 'tree_snail') {
      if (this.treeSnails.length < 3) {
        this.treeSnails.push(this.createTreeSnailInstance(this.treeSnails.length, clampedGen, 0));
        return true;
      }
      if (this.treeSnails.length > 0) {
        const target = this.treeSnails[this.treeSnails.length - 1];
        target.gen = Math.max(target.gen ?? 0, clampedGen);
        return true;
      }
      return false;
    }
    return false;
  }

  public syncLineageGenerations(maxGenBySpecies: Record<string, number>): void {
    // 箭毒蛙：有繁衍记录时恢复两代同堂（第 2 只已长成后代）
    const frogPairs: Array<{ bioSp: string; frogSp: FrogSpecies }> = [
      { bioSp: 'cobalt_dart', frogSp: 'cobalt' },
      { bioSp: 'golden_dart', frogSp: 'golden' },
    ];
    for (let fi = 0; fi < frogPairs.length; fi++) {
      const g = maxGenBySpecies[frogPairs[fi].bioSp] ?? 0;
      if (g <= 0) continue;
      const existing = this.frogs.filter((f) => f.species === frogPairs[fi].frogSp);
      if (existing.length === 1) {
        this.frogs.push(this.createOffspringFrog(frogPairs[fi].frogSp, g, 1));
      } else if (existing.length >= 2) {
        existing[existing.length - 1].gen = Math.max(existing[existing.length - 1].gen ?? 0, g);
      }
    }
    // 霓虹日行守宫：有繁衍记录时恢复两代同堂（最多 2 只）
    const geckoGen = maxGenBySpecies.day_gecko ?? 0;
    if (geckoGen > 0) {
      if (this.dayGeckos.length === 1) {
        this.dayGeckos.push(this.createDayGeckoInstance(1, geckoGen, 1));
      } else if (this.dayGeckos.length >= 2) {
        this.dayGeckos[this.dayGeckos.length - 1].gen = Math.max(this.dayGeckos[this.dayGeckos.length - 1].gen ?? 0, geckoGen);
      }
    }
    // 中层领地物种（蟹/蝾螈/虾虎）：稳态严格维持 2 只，读档时不额外生出常驻第 3 只，仅同步第 2 只的高世代特征
    const ampSpecies: AmphibiousSpecies[] = ['vampire_crab', 'fire_newt', 'stiphodon_goby'];
    for (let si = 0; si < ampSpecies.length; si++) {
      const sp = ampSpecies[si];
      const g = maxGenBySpecies[sp] ?? 0;
      if (g <= 0) continue;
      const list = this.amphibiousCritters.filter((c) => c.species === sp);
      if (list.length > 0) {
        list[list.length - 1].gen = Math.max(list[list.length - 1].gen ?? 0, g);
      }
    }
    const tetraGen = maxGenBySpecies.tetra ?? 0;
    if (tetraGen > 0 && this.tetras.length > 1) {
      this.tetras[this.tetras.length - 1].gen = Math.max(this.tetras[this.tetras.length - 1].gen ?? 0, tetraGen);
    }
    const snailGen = maxGenBySpecies.mystery_snail ?? 0;
    if (snailGen > 0 && this.snails.length > 0) {
      this.snails[this.snails.length - 1].gen = Math.max(this.snails[this.snails.length - 1].gen ?? 0, snailGen);
    }
    const limpetGen = maxGenBySpecies.glow_limpet ?? 0;
    if (limpetGen > 0 && this.glowLimpets.length > 0) {
      this.glowLimpets[this.glowLimpets.length - 1].gen = Math.max(this.glowLimpets[this.glowLimpets.length - 1].gen ?? 0, limpetGen);
    }
    const treeSnailGen = maxGenBySpecies.tree_snail ?? 0;
    if (treeSnailGen > 0 && this.treeSnails.length > 0) {
      this.treeSnails[this.treeSnails.length - 1].gen = Math.max(this.treeSnails[this.treeSnails.length - 1].gen ?? 0, treeSnailGen);
    }
  }

  public releaseFaunaSpecies(species: StarterFaunaId): boolean {
    const clearPrecursor = (preSp: BreedingPrecursorSpecies) => {
      this.breedingPrecursors = this.breedingPrecursors.filter((p) => p.species !== preSp);
    };
    if (species === 'tetra' && this.tetras.length > 0) {
      this.tetras = [];
      clearPrecursor('tetra');
      return true;
    }
    if (species === 'glow_limpet' && this.glowLimpets.length > 0) {
      this.glowLimpets = [];
      clearPrecursor('glow_limpet');
      return true;
    }
    if (species === 'shrimp' && this.shrimps.length > 0) {
      this.shrimps = [];
      return true;
    }
    if (species === 'snail' && this.snails.length > 0) {
      this.snails = [];
      clearPrecursor('mystery_snail');
      return true;
    }
    if (species === 'cobalt_frog') {
      const before = this.frogs.length;
      this.frogs = this.frogs.filter((f) => f.species !== 'cobalt');
      return this.frogs.length < before;
    }
    if (species === 'golden_frog') {
      const before = this.frogs.length;
      this.frogs = this.frogs.filter((f) => f.species !== 'golden');
      return this.frogs.length < before;
    }
    if (species === 'vampire_crab' || species === 'fire_newt' || species === 'stiphodon_goby') {
      const before = this.amphibiousCritters.length;
      this.amphibiousCritters = this.amphibiousCritters.filter((c) => c.species !== species);
      clearPrecursor(species);
      return this.amphibiousCritters.length < before;
    }
    if (species === 'day_gecko' && this.dayGeckos.length > 0) {
      this.dayGeckos = [];
      clearPrecursor('day_gecko');
      return true;
    }
    if (species === 'tree_snail' && this.treeSnails.length > 0) {
      this.treeSnails = [];
      clearPrecursor('tree_snail');
      return true;
    }
    return false;
  }

  public applyPlayMicrobeOrReagent(kind: 'nitrifier' | 'springtail' | 'biolum_spore' | 'tannin'): string {
    if (kind === 'nitrifier') {
      this.cyclingMaturity = Math.min(1, this.cyclingMaturity + 0.14);
      this.ammoniaLevel = Math.max(0, this.ammoniaLevel - 0.15);
      this.nitriteLevel = Math.max(0, this.nitriteLevel - 0.12);
      this.hooks.onWaterDrop?.();
      return '🧪 已补滴硝化菌液：滤床菌群活性提升，氨氮降解加快';
    }
    if (kind === 'springtail') {
      this.hasSpringtail = true;
      this.whiteMold = Math.max(0, this.whiteMold - 0.25);
      this.hooks.onMossTap?.();
      return '🪲 已补撒白跳虫群落：陆地分解者就位，白霉将被持续压制';
    }
    if (kind === 'biolum_spore') {
      if (this.mushroomClusters.length === 0) {
        for (const m of MUSHROOM_CLUSTERS) {
          const pt = this.surfacePointAt(m.x, m.y, 92);
          if (pt) this.mushroomClusters.push({ x: pt.x, y: pt.y, type: m.type });
        }
      }
      while (this.fireflies.length < 16) {
        const idx = this.fireflies.length;
        const bx = 34 + ((idx * 39) % (WORLD_W - 68));
        const by = 48 + ((idx * 37) % Math.max(80, this.waterY - 68));
        this.fireflies.push({ bx, by, x: bx, y: by, phase: idx * 0.9, warm: idx % 2 === 0 });
      }
      this.hooks.onMossTap?.();
      return '🍄 已播撒夜光菌菇孢子：夜晚关灯后将亮起荧光菌菇与萤火虫';
    }
    this.waterTannin = Math.min(0.65, this.waterTannin + 0.22);
    this.hooks.onWaterDrop?.();
    return '🍂 已滴入原生单宁黑水液：水色更显琥珀温润，助红草发色';
  }

  /** Instant live visual & dynamic preview when choosing Step 6 micro-ecology style (natural vs biolum). */
  public previewMicrobeStyle(style: 'natural' | 'biolum'): void {
    if (style === 'natural') {
      this.hasSpringtail = true;
      this.mushroomClusters = [];
      this.fireflies = this.fireflies.slice(0, 4);
      this.whiteMold = Math.max(0, this.whiteMold - 0.35);
      // 1) Crisp rising oxygen micro-bubbles across the water column (nitrifier vitality)
      for (let i = 0; i < 14; i++) {
        const bx = 76 + ((i * 39) % (WORLD_W - 152)) + (Math.random() - 0.5) * 18;
        this.bubbles.push({
          x: Math.max(24, Math.min(WORLD_W - 24, bx)),
          y: Math.min(this.sandAt(bx) - 6, this.waterY + 18 + Math.random() * 64),
          vy: 18 + Math.random() * 14,
          phase: Math.random() * 6.28,
          bright: i % 2 === 0,
        });
      }
      // 2) Fresh surface ripples
      for (let r = 0; r < 3; r++) {
        this.ripples.push({ x: 140 + r * 170 + (Math.random() - 0.5) * 32, radius: 2, age: 0, life: 1.0 });
      }
      // 3) Sparkling white springtail flecks hopping across the mossy rock & driftwood ledges
      for (let k = 0; k < 22; k++) {
        const sx = 84 + ((k * 47) % (WORLD_W - 168));
        const sy = Math.min(this.waterY - 12, this.surfaceAt(sx, 168));
        this.particles.push({
          x: sx + (Math.random() - 0.5) * 20,
          y: sy - 2,
          vx: (Math.random() - 0.5) * 28,
          vy: -14 - Math.random() * 20,
          color: k % 3 === 0 ? '#a8f5ec' : '#f2fff8',
          age: 0,
          life: 1.35 + Math.random() * 0.5,
          gravity: 34,
        });
      }
      return;
    }

    // Bioluminescent mystic style: sprout glowing mushrooms + wake drifting fireflies + floating glowing spores
    this.hasSpringtail = false;
    this.mushroomClusters = [];
    for (const m of MUSHROOM_CLUSTERS) {
      const pt = this.surfacePointAt(m.x, m.y, 92);
      if (pt) this.mushroomClusters.push({ x: pt.x, y: pt.y, type: m.type });
    }
    while (this.fireflies.length < 18) {
      const idx = this.fireflies.length;
      const bx = 34 + ((idx * 39) % (WORLD_W - 68));
      const by = 48 + ((idx * 37) % Math.max(80, this.waterY - 68));
      this.fireflies.push({ bx, by, x: bx, y: by, phase: idx * 0.9, warm: idx % 2 === 0 });
    }
    const sources = this.mushroomClusters.length > 0 ? this.mushroomClusters : [{ x: 240, y: 165, type: 'cyan' as const }, { x: 420, y: 155, type: 'amber' as const }];
    for (let si = 0; si < sources.length; si++) {
      const src = sources[si];
      for (let k = 0; k < 7; k++) {
        this.particles.push({
          x: src.x + (Math.random() - 0.5) * 18,
          y: src.y - 4 + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 14,
          vy: -8 - Math.random() * 14,
          color: src.type === 'amber' || k % 3 === 0 ? '#ffd978' : '#6effc8',
          age: 0,
          life: 1.8 + Math.random() * 0.8,
          gravity: -3.2,
        });
      }
    }
  }

  public applyGracefulCasualty(): { species: string; kind: 'floc' | 'depart'; message: string } | null {
    if (this.tetras.length > 2) {
      const removed = this.tetras.pop()!;
      const fx = Math.max(36, Math.min(WORLD_W - 36, Math.round(removed.x)));
      const fy = this.sandAt(fx) - 2;
      this.organicFlocs.push({ x: fx, y: fy, age: 0, life: 90 });
      return {
        species: 'tetra',
        kind: 'floc',
        message: '🍃 因环境持续承压，1 条红绿灯鱼回归了自然，虾群正默默分解残迹',
      };
    }
    if (this.glowLimpets.length > 1) {
      const removed = this.glowLimpets.pop()!;
      const fx = Math.max(36, Math.min(WORLD_W - 36, Math.round(removed.x)));
      const fy = this.sandAt(fx) - 2;
      this.organicFlocs.push({ x: fx, y: fy, age: 0, life: 90 });
      return {
        species: 'glow_limpet',
        kind: 'floc',
        message: '🍃 因环境持续承压，1 只夜光溪螺悄然回归底床',
      };
    }
    if (this.shrimps.length > 2) {
      const removed = this.shrimps.pop()!;
      const fx = Math.max(36, Math.min(WORLD_W - 36, Math.round(removed.x)));
      const fy = this.sandAt(fx) - 2;
      this.organicFlocs.push({ x: fx, y: fy, age: 0, life: 90 });
      return {
        species: 'shrimp',
        kind: 'floc',
        message: '🍃 因环境持续承压，1 只樱花虾回归了自然，底床微生物正在分解回氮',
      };
    }
    if (this.amphibiousCritters.length > 0) {
      const removed = this.amphibiousCritters.pop()!;
      return {
        species: removed.species,
        kind: 'depart',
        message: `🍃 因环境持续承压，${removed.name}暂隐林深寻觅新栖所`,
      };
    }
    if (this.frogs.length > 1) {
      const removed = this.frogs.pop()!;
      return {
        species: removed.species === 'cobalt' ? 'cobalt_frog' : 'golden_frog',
        kind: 'depart',
        message: '🍃 因环境持续承压，1 只箭毒蛙暂离此境寻觅湿润新栖所',
      };
    }
    return null;
  }

  public applySpeciesStarvationCasualty(speciesId: string): { species: string; message: string } | null {
    if (speciesId === 'tetra' && this.tetras.length > 0) {
      const removed = this.tetras.pop()!;
      const fx = Math.max(36, Math.min(WORLD_W - 36, Math.round(removed.x)));
      this.organicFlocs.push({ x: fx, y: this.sandAt(fx) - 2, age: 0, life: 90 });
      return { species: 'tetra', message: '🍃 因长期未获投喂，1 条红绿灯鱼体力不支回归自然' };
    }
    if (speciesId === 'glow_limpet' && this.glowLimpets.length > 0) {
      const removed = this.glowLimpets.pop()!;
      const fx = Math.max(36, Math.min(WORLD_W - 36, Math.round(removed.x)));
      this.organicFlocs.push({ x: fx, y: this.sandAt(fx) - 2, age: 0, life: 90 });
      return { species: 'glow_limpet', message: '🍃 因长期缺藻，1 只夜光溪螺悄然回归了自然' };
    }
    if (speciesId === 'shrimp' && this.shrimps.length > 0) {
      const removed = this.shrimps.pop()!;
      const fx = Math.max(36, Math.min(WORLD_W - 36, Math.round(removed.x)));
      this.organicFlocs.push({ x: fx, y: this.sandAt(fx) - 2, age: 0, life: 90 });
      return { species: 'shrimp', message: '🍃 因长期缺食，1 只樱花虾回归了自然' };
    }
    if (speciesId === 'snail' && this.snails.length > 0) {
      const removed = this.snails.pop()!;
      const fx = Math.max(36, Math.min(WORLD_W - 36, Math.round(removed.x)));
      this.organicFlocs.push({ x: fx, y: this.sandAt(fx) - 2, age: 0, life: 90 });
      return { species: 'snail', message: '🍃 因长期缺食，1 只黄金螺回归了自然' };
    }
    if (speciesId === 'cobalt_frog' || speciesId === 'golden_frog') {
      const target = speciesId === 'cobalt_frog' ? 'cobalt' : 'golden';
      const idx = this.frogs.findIndex((f) => f.species === target);
      if (idx !== -1) {
        this.frogs.splice(idx, 1);
        const label = target === 'cobalt' ? '钴蓝箭毒蛙' : '明黄箭毒蛙';
        return { species: speciesId, message: `🍃 因长期缺少果蝇，1 只${label}暂离此境另觅食源` };
      }
    }
    if (speciesId === 'vampire_crab' || speciesId === 'fire_newt' || speciesId === 'stiphodon_goby') {
      const idx = this.amphibiousCritters.findIndex((c) => c.species === speciesId);
      if (idx !== -1) {
        const removed = this.amphibiousCritters.splice(idx, 1)[0];
        if (speciesId === 'stiphodon_goby') {
          const fx = Math.max(36, Math.min(WORLD_W - 36, Math.round(removed.x)));
          this.organicFlocs.push({ x: fx, y: this.sandAt(fx) - 2, age: 0, life: 90 });
        }
        return { species: speciesId, message: `🍃 因长期饥饿，${removed.name}暂隐林深寻觅新栖所` };
      }
    }
    if (speciesId === 'day_gecko' && this.dayGeckos.length > 0) {
      this.dayGeckos.pop();
      return { species: 'day_gecko', message: '🍃 因长期缺少果蝇，1 只霓虹日行守宫暂离背板另觅食源' };
    }
    return null;
  }

  public applyForestReaction(cue: ForestReactionCue): void {
    if (cue.windPulse > 0) {
      this.windEnergy = Math.max(this.windEnergy, Math.min(1.25, cue.windPulse));
      this.windWaveX = 0;
    }
    const ripples = Math.max(0, Math.min(6, Math.round(cue.rippleCount)));
    for (let i = 0; i < ripples; i++) {
      const rx = 120 + (i * 380) / Math.max(1, ripples);
      this.ripples.push({ x: rx, radius: 1.5, age: 0, life: 0.95 });
    }
    if (cue.oxygenWave) {
      let pushed = 0;
      for (let i = 0; i < this.stems.length && pushed < 14 && this.bubbles.length < 96; i++) {
        const st = this.stems[i];
        this.bubbles.push({
          x: st.x + ((i % 3) - 1) * 3,
          y: Math.max(this.waterY + 4, st.baseY - 12),
          vy: 16 + (i % 4) * 3,
          phase: i * 0.65,
          bright: true,
        });
        pushed += 1;
      }
      for (let i = pushed; i < 14 && this.bubbles.length < 96; i++) {
        const bx = 100 + ((i * 31) % 440);
        const by = Math.max(this.waterY + 12, this.sandAt(bx) - 4);
        this.bubbles.push({
          x: bx,
          y: by,
          vy: 15 + (i % 4) * 2.5,
          phase: i * 0.8,
          bright: true,
        });
      }
    }
    if (cue.sporeRain) {
      const spanY = Math.max(40, this.waterY - 42);
      for (let i = 0; i < 12 && this.spores.length < 48; i++) {
        this.spores.push({
          x: 42 + ((i * 53) % (WORLD_W - 84)),
          y: 26 + ((i * 19) % spanY),
          vy: -(4 + (i % 3) * 1.5),
          phase: i * 0.7,
          cyan: i % 2 === 0,
          age: 0,
          life: 2.2,
        });
      }
    }
    if (cue.frogHopCue) {
      for (let i = 0; i < this.frogs.length; i++) {
        if (this.frogs[i].state === 'idle') {
          this.frogs[i].stateTimer = Math.min(this.frogs[i].stateTimer, 0.2);
        }
      }
    }
  }

  public syncBerriedShrimps(targetCount: number): void {
    const clamped = Math.max(0, Math.min(this.shrimps.length, Math.floor(targetCount)));
    for (let i = 0; i < this.shrimps.length; i++) {
      this.shrimps[i].berried = i < clamped;
    }
  }

  public spawnBabyShrimp(maxCap = 14): boolean {
    if (this.shrimps.length >= maxCap) return false;
    const sx = Math.max(68, Math.min(WORLD_W - 68, Math.round(this.valleyTargetX + (Math.random() - 0.5) * 140)));
    const sy = this.sandAt(sx) - 2;
    this.shrimps.push({
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      facing: Math.random() < 0.5 ? 1 : -1,
      mode: 'forage',
      timer: 1.5,
      phase: Math.random() * 6.28,
      depth: 'front',
      berried: false,
    });
    this.particles.push({
      x: sx,
      y: sy - 4,
      vx: 0,
      vy: -14,
      color: '#ffd866',
      age: 0,
      life: 0.9,
      gravity: 0,
    });
    this.grantBreathingHalo('cherry_shrimp');
    return true;
  }

  public applyHighlightVisualPulse(id: RareHighlightId): void {
    if (id === 'oxygen_pearling_chorus') {
      this.applyForestReaction({
        windPulse: 0,
        rippleCount: 3,
        oxygenWave: true,
        sporeRain: false,
        frogHopCue: false,
        nightGlowWave: false,
        canopyLightBoost: 0.18,
      });
    } else if (id === 'moonlight_spore_bloom') {
      this.applyForestReaction({
        windPulse: 0.25,
        rippleCount: 1,
        oxygenWave: false,
        sporeRain: true,
        frogHopCue: false,
        nightGlowWave: true,
        canopyLightBoost: 0,
      });
    } else if (id === 'shrimp_berried_parade') {
      for (let i = 0; i < this.shrimps.length; i++) {
        const sh = this.shrimps[i];
        if (sh.berried) {
          for (let k = 0; k < 3; k++) {
            this.particles.push({
              x: sh.x + (Math.random() - 0.5) * 6,
              y: sh.y - 4 - Math.random() * 3,
              vx: (Math.random() - 0.5) * 10,
              vy: -10 - Math.random() * 8,
              color: k === 0 ? '#fff2a6' : '#ffd257',
              age: 0,
              life: 0.9 + Math.random() * 0.35,
              gravity: 0,
            });
          }
        }
      }
      if (this.shrimps.length > 0) {
        const lead = this.shrimps[0];
        this.ripples.push({ x: lead.x, radius: 1.5, age: 0, life: 0.75 });
      }
    } else if (id === 'dart_frog_rain_serenade') {
      this.applyForestReaction({
        windPulse: 0.35,
        rippleCount: 4,
        oxygenWave: false,
        sporeRain: false,
        frogHopCue: true,
        nightGlowWave: false,
        canopyLightBoost: 0,
      });
      if (this.hooks.onFrogChorus) {
        this.hooks.onFrogChorus();
      } else {
        this.hooks.onFrogCroak?.();
      }
    }
  }

  public triggerStep7MicrobeSparkles(wx?: number, wy?: number): void {
    const cx = wx !== undefined ? Math.max(60, Math.min(WORLD_W - 60, wx)) : WORLD_W * 0.5;
    const cy = wy !== undefined ? Math.max(this.waterY + 4, Math.min(WORLD_H - 36, wy)) : this.waterY + 14;
    this.ripples.push({ x: cx, radius: 2, age: 0, life: 0.95 });
    for (let i = 0; i < 16; i++) {
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 90,
        y: cy + (Math.random() - 0.5) * 28,
        vx: (Math.random() - 0.5) * 10,
        vy: 4 + Math.random() * 10,
        color: i % 2 === 0 ? '#8efce8' : '#b8f5ff',
        age: 0,
        life: 1.3 + Math.random() * 0.6,
        gravity: 0,
      });
    }
  }

  public triggerStep7OxygenWakeup(): void {
    for (let i = 0; i < this.stems.length && this.bubbles.length < 72; i++) {
      const st = this.stems[i];
      this.bubbles.push({
        x: st.x + (Math.random() - 0.5) * 6,
        y: Math.max(this.waterY + 10, st.baseY - st.segments * st.segLen * 0.85),
        vy: 14 + Math.random() * 8,
        phase: Math.random() * 6.28,
        bright: true,
      });
    }
    for (let i = 0; i < 18; i++) {
      this.particles.push({
        x: 70 + Math.random() * (WORLD_W - 140),
        y: 34 + Math.random() * (this.waterY - 40),
        vx: (Math.random() - 0.5) * 8,
        vy: 12 + Math.random() * 14,
        color: i % 3 === 0 ? '#d8fff4' : '#a8e8ff',
        age: 0,
        life: 1.1 + Math.random() * 0.4,
        gravity: 4,
      });
    }
  }

  public releaseStep7SpeciesAt(species: StarterFaunaId, wx: number, wy: number): void {
    const cx = Math.max(64, Math.min(WORLD_W - 64, wx));
    const sandY = this.sandAt(cx);
    const inWaterY = Math.max(this.waterY + 12, Math.min(sandY - 12, wy));
    const isAquatic = species === 'shrimp' || species === 'snail' || species === 'tetra' || species === 'glow_limpet' || species === 'stiphodon_goby';

    // Replace any still-pending arrivals for the same species to avoid duplicates.
    if (this.pendingStep7Arrivals.length > 0) {
      this.pendingStep7Arrivals = this.pendingStep7Arrivals.filter((item) => item.species !== species);
    }

    if (isAquatic) {
      this.ripples.push({ x: cx, radius: 2, age: 0, life: 0.9 });
      for (let i = 0; i < 8; i++) {
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 16,
          y: inWaterY + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 14,
          vy: -6 - Math.random() * 10,
          color: '#c8f8ff',
          age: 0,
          life: 0.75,
          gravity: 8,
        });
      }
    } else {
      for (let i = 0; i < 10; i++) {
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 18,
          y: Math.min(this.waterY - 6, wy) + (Math.random() - 0.5) * 12,
          vx: (Math.random() - 0.5) * 12,
          vy: -8 - Math.random() * 8,
          color: '#d4ffb8',
          age: 0,
          life: 0.85,
          gravity: 5,
        });
      }
    }

    if (species === 'tetra' && this.tetras.length > 0) {
      const all = this.tetras.slice();
      for (let i = 0; i < all.length; i++) {
        const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
        const tx = Math.max(64, Math.min(WORLD_W - 64, cx + (Math.random() - 0.5) * 10));
        const ty = Math.max(this.waterY + 10, Math.min(sandY - 14, inWaterY + ((i % 3) - 1) * 4));
        all[i].x = tx;
        all[i].y = ty;
        all[i].vx = dir * (16 + (i % 4) * 3.5);
        all[i].vy = ((i % 3) - 1) * 4;
        all[i].facing = dir;
      }
      this.tetras = [all[0]];
      for (let i = 1; i < all.length; i++) {
        this.pendingStep7Arrivals.push({
          species: 'tetra',
          entity: all[i],
          delay: i * 0.22,
          wx: all[i].x,
          wy: all[i].y,
          isAquatic: true,
        });
      }
    } else if (species === 'glow_limpet' && this.glowLimpets.length > 0) {
      const all = this.glowLimpets.slice();
      for (let i = 0; i < all.length; i++) {
        const lx = Math.max(64, Math.min(WORLD_W - 64, cx + (i === 0 ? 0 : (i % 2 === 1 ? -16 : 16) * Math.ceil(i / 2))));
        all[i].x = lx;
        all[i].y = Math.max(this.waterY + 14, this.sandAt(lx) - 3);
        all[i].minX = Math.max(52, lx - 84);
        all[i].maxX = Math.min(WORLD_W - 52, lx + 84);
        all[i].glowBoost = 1.0;
      }
      this.glowLimpets = [all[0]];
      for (let i = 1; i < all.length; i++) {
        this.pendingStep7Arrivals.push({
          species: 'glow_limpet',
          entity: all[i],
          delay: i * 0.38,
          wx: all[i].x,
          wy: all[i].y,
          isAquatic: true,
        });
      }
    } else if (species === 'shrimp' && this.shrimps.length > 0) {
      const all = this.shrimps.slice();
      for (let i = 0; i < all.length; i++) {
        const spread = i === 0 ? 0 : (i % 2 === 1 ? -1 : 1) * (6 + Math.ceil(i / 2) * 7);
        const sx = Math.max(64, Math.min(WORLD_W - 64, cx + spread));
        all[i].x = sx;
        all[i].y = Math.max(this.waterY + 14, this.sandAt(sx) - 5);
      }
      this.shrimps = [all[0]];
      for (let i = 1; i < all.length; i++) {
        this.pendingStep7Arrivals.push({
          species: 'shrimp',
          entity: all[i],
          delay: i * 0.26,
          wx: all[i].x,
          wy: all[i].y,
          isAquatic: true,
        });
      }
    } else if (species === 'snail' && this.snails.length > 0) {
      const all = this.snails.slice();
      for (let i = 0; i < all.length; i++) {
        const sx = Math.max(64, Math.min(WORLD_W - 64, cx + i * 16));
        all[i].x = sx;
        all[i].y = Math.max(this.waterY + 16, this.sandAt(sx) - 4);
      }
      this.snails = [all[0]];
      for (let i = 1; i < all.length; i++) {
        this.pendingStep7Arrivals.push({
          species: 'snail',
          entity: all[i],
          delay: i * 0.42,
          wx: all[i].x,
          wy: all[i].y,
          isAquatic: true,
        });
      }
    } else if (species === 'tree_snail' && this.treeSnails.length > 0) {
      const all = this.treeSnails.slice();
      const baseY = Math.max(46, Math.min(this.waterY - 14, wy));
      for (let i = 0; i < all.length; i++) {
        all[i].x = Math.max(56, Math.min(WORLD_W - 56, cx + i * 16));
        all[i].y = Math.max(46, Math.min(this.waterY - 14, baseY - i * 6));
      }
      this.treeSnails = [all[0]];
      for (let i = 1; i < all.length; i++) {
        this.pendingStep7Arrivals.push({
          species: 'tree_snail',
          entity: all[i],
          delay: i * 0.42,
          wx: all[i].x,
          wy: all[i].y,
          isAquatic: false,
        });
      }
    } else if (species === 'cobalt_frog' || species === 'golden_frog') {
      const targetSp = species === 'cobalt_frog' ? 'cobalt' : 'golden';
      for (const f of this.frogs) {
        if (f.species === targetSp) {
          let bestIdx = 0;
          let bestDist = Infinity;
          for (let p = 0; p < this.frogPerches.length; p++) {
            const d = Math.hypot(this.frogPerches[p].x - cx, this.frogPerches[p].y - wy);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = p;
            }
          }
          f.perchIdx = bestIdx;
          f.x = this.frogPerches[bestIdx].x;
          f.y = this.frogPerches[bestIdx].y;
        }
      }
    } else if (species === 'vampire_crab' || species === 'fire_newt' || species === 'stiphodon_goby') {
      const kept: AmphibiousCritter[] = [];
      let matchedIdx = 0;
      for (const c of this.amphibiousCritters) {
        if (c.species === species) {
          const spread = matchedIdx === 0 ? -8 : 16;
          c.x = Math.max(36, Math.min(WORLD_W - 36, cx + spread));
          c.y = species === 'stiphodon_goby' ? inWaterY : Math.max(this.waterY - 22, Math.min(sandY - 8, wy));
          if (matchedIdx === 0) {
            kept.push(c);
          } else {
            this.pendingStep7Arrivals.push({
              species,
              entity: c,
              delay: matchedIdx * 0.42,
              wx: c.x,
              wy: c.y,
              isAquatic: species === 'stiphodon_goby',
            });
          }
          matchedIdx++;
        } else {
          kept.push(c);
        }
      }
      this.amphibiousCritters = kept;
    }
  }

  private tickPendingStep7Arrivals(sec: number): void {
    if (this.step7ArrivalSfxCooldown > 0) {
      this.step7ArrivalSfxCooldown = Math.max(0, this.step7ArrivalSfxCooldown - sec);
    }
    if (this.pendingStep7Arrivals.length === 0) return;
    for (let i = this.pendingStep7Arrivals.length - 1; i >= 0; i--) {
      const item = this.pendingStep7Arrivals[i];
      item.delay -= sec;
      if (item.delay > 0) continue;
      this.pendingStep7Arrivals.splice(i, 1);

      if (item.species === 'tetra') {
        this.tetras.push(item.entity);
      } else if (item.species === 'shrimp') {
        this.shrimps.push(item.entity);
      } else if (item.species === 'snail') {
        this.snails.push(item.entity);
      } else if (item.species === 'glow_limpet') {
        this.glowLimpets.push(item.entity);
      } else if (item.species === 'tree_snail') {
        this.treeSnails.push(item.entity);
      } else {
        this.amphibiousCritters.push(item.entity);
      }

      if (item.isAquatic) {
        this.ripples.push({ x: item.wx, radius: 1.5, age: 0, life: 0.65 });
        for (let p = 0; p < 4; p++) {
          this.particles.push({
            x: item.wx + (Math.random() - 0.5) * 10,
            y: item.wy + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 10,
            vy: -5 - Math.random() * 7,
            color: '#c8f8ff',
            age: 0,
            life: 0.55,
            gravity: 6,
          });
        }
      } else {
        for (let p = 0; p < 5; p++) {
          this.particles.push({
            x: item.wx + (Math.random() - 0.5) * 12,
            y: item.wy + (Math.random() - 0.5) * 8,
            vx: (Math.random() - 0.5) * 9,
            vy: -6 - Math.random() * 6,
            color: '#d4ffb8',
            age: 0,
            life: 0.6,
            gravity: 4,
          });
        }
      }

      if (this.step7ArrivalSfxCooldown <= 0) {
        if (item.isAquatic) {
          this.hooks.onWaterDrop?.();
        } else {
          this.hooks.onMossTap?.();
        }
        this.step7ArrivalSfxCooldown = 0.2;
      }
    }
  }
}
