import { PALETTE, TANK_BOTTOM_Y, WORLD_H, WORLD_W, type LightingPreset } from '../pixel/palette';
import type { BackWallStyle } from '../engine/LivingBackWall';
import { CyclingEngine, type CyclingSnapshot, type CyclingTimeScale } from './CyclingEngine';
import {
  cloneRecipe,
  computeRecipeChemistrySummary,
  createDefaultEmptyRecipe,
  resolveBackdropMoodForHardscape,
  type BackdropMood,
  type DrainageType,
  type EnclosureType,
  type FlowLevel,
  type FocalFeature,
  type GenesisBuildStage,
  type HardscapeType,
  type MicrobePioneer,
  type RecipeChemistrySummary,
  type StarterFaunaId,
  type StarterFloraId,
  type SubstrateType,
  type TankDeskStyle,
  type WaterSourceType,
  type WorldRecipe,
} from '../pixel/WorldRecipe';

export type AppPhase = 'showcase' | 'transition_to_genesis' | 'genesis' | 'play';
export type ShowcaseCue = 'pearling' | 'hunt' | 'mist' | 'fireflies';

export interface GenesisParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  age: number;
  targetY: number;
  kind: 'pebble' | 'soil' | 'dust' | 'microbe';
}

export interface ShowcaseSnapshot {
  elapsed: number;
  duration: number;
  ctaOpacity: number;
  subtitleOpacity: number;
  actCaption: string;
  captionOpacity: number;
  lighting: LightingPreset;
  camX: number;
  camY: number;
  zoom: number;
  cuesToFire: ShowcaseCue[];
}

export const SHOWCASE_DURATION = 26.0;
export const SHOWCASE_CTA_START = 21.0;
export const TIMELAPSE_DURATION = 5.0;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

export class GenesisController {
  public phase: AppPhase = 'showcase';
  public showcaseElapsed = 0;
  private firedCues = new Set<ShowcaseCue>();

  public transitionElapsed = 0;
  private transitionSwapped = false;

  public stepIndex = 1; // 1..7
  public recipe: WorldRecipe = createDefaultEmptyRecipe();

  public drainageFill = 0;
  public substrateFill = 0;
  public waterFillLevel = 0;
  public isFillingWater = false;
  public mossStrokes = 0;
  public step3SubstrateSelected = false;
  public step4HardscapeSelected = false;
  public substrateRevealTimer = 0;
  public hardscapeDropTimer = 0;
  public readonly maxCuratedFlora = 4;

  public timelapseElapsed = 0;
  public timelapseDay = 1;
  public timelapseDone = false;
  public cycling: CyclingEngine = new CyclingEngine(this.recipe);
  public cycledFaunaUnlocked: StarterFaunaId[] = [];

  public particles: GenesisParticle[] = [];
  public needsRebake = false;

  private lastBakedDrainage = 0;

  public startShowcase(): void {
    this.phase = 'showcase';
    this.showcaseElapsed = 0;
    this.firedCues.clear();
  }

  public beginTransitionToGenesis(): void {
    this.phase = 'transition_to_genesis';
    this.transitionElapsed = 0;
    this.transitionSwapped = false;
  }

  public resetForNewGenesis(name = '青苔秘境 #01'): void {
    this.phase = 'genesis';
    this.stepIndex = 1;
    this.recipe = createDefaultEmptyRecipe(name);
    this.recipe.drainageProfile = new Array(16).fill(0.08);
    this.recipe.microbePioneers = [];
    this.recipe.starterFlora = [];
    this.drainageFill = 0.08;
    this.substrateFill = 0.08;
    this.waterFillLevel = 0;
    this.isFillingWater = false;
    this.mossStrokes = 0;
    this.step3SubstrateSelected = false;
    this.step4HardscapeSelected = false;
    this.substrateRevealTimer = 0;
    this.hardscapeDropTimer = 0;
    this.timelapseElapsed = 0;
    this.timelapseDay = 1;
    this.timelapseDone = false;
    this.cycledFaunaUnlocked = [];
    this.cycling.reset(this.recipe, 0);
    this.particles = [];
    this.lastBakedDrainage = 0;
    this.needsRebake = true;
  }

  public stepShowcase(dtSec: number, overviewZoom: number): ShowcaseSnapshot {
    this.showcaseElapsed += dtSec;
    const t = this.showcaseElapsed;
    const cuesToFire: ShowcaseCue[] = [];

    const checkCue = (triggerAt: number, cue: ShowcaseCue) => {
      if (t >= triggerAt && !this.firedCues.has(cue)) {
        this.firedCues.add(cue);
        cuesToFire.push(cue);
      }
    };

    checkCue(1.0, 'pearling');
    checkCue(2.2, 'mist');
    checkCue(7.4, 'hunt');
    checkCue(16.6, 'fireflies');

    let camX = WORLD_W * 0.5;
    let camY = WORLD_H * 0.5;
    let zoom = overviewZoom;
    let lighting: LightingPreset = 'day';
    let actCaption = '';
    let captionOpacity = 0;

    if (t < 6.5) {
      const k = smoothstep(t / 6.5);
      camX = lerp(98, 228, k);
      camY = lerp(220, 230, k);
      zoom = lerp(1.68, 1.48, k);
      lighting = 'day';
      actCaption = '「第一缕森光，落入方寸秘境」';
      captionOpacity = t < 0.8 ? smoothstep(t / 0.8) : t > 5.7 ? smoothstep((6.5 - t) / 0.8) : 1;
    } else if (t < 13.8) {
      const k = smoothstep((t - 6.5) / 7.3);
      camX = lerp(228, 440, k);
      camY = lerp(230, 178, k);
      zoom = lerp(1.48, 1.22, k);
      lighting = 'day';
      actCaption = '「万物相生，草木、菌落与生灵共呼吸」';
      captionOpacity = t < 7.3 ? smoothstep((t - 6.5) / 0.8) : t > 13.0 ? smoothstep((13.8 - t) / 0.8) : 1;
    } else if (t < 20.8) {
      const k = smoothstep((t - 13.8) / 7.0);
      camX = lerp(440, WORLD_W * 0.5, k);
      camY = lerp(178, 188, k);
      zoom = lerp(1.22, overviewZoom * 1.06, k);
      lighting = t < 16.5 ? 'dusk' : 'night';
      actCaption = '「当夜幕降临，微光点亮整座世界」';
      captionOpacity = t < 14.6 ? smoothstep((t - 13.8) / 0.8) : t > 19.9 ? smoothstep((20.8 - t) / 0.9) : 1;
    } else {
      const settleK = smoothstep((t - 20.8) / 2.2);
      camX = WORLD_W * 0.5;
      camY = lerp(188, WORLD_H * 0.5, settleK);
      zoom = lerp(overviewZoom * 1.06, overviewZoom, settleK);
      lighting = 'night';
      actCaption = '';
      captionOpacity = 0;
    }

    const subtitleOpacity = t < SHOWCASE_CTA_START ? 0 : smoothstep((t - SHOWCASE_CTA_START) / 1.8);
    const ctaOpacity = t < SHOWCASE_CTA_START + 0.2 ? 0 : smoothstep((t - (SHOWCASE_CTA_START + 0.2)) / 4.4);

    return {
      elapsed: t,
      duration: SHOWCASE_DURATION,
      ctaOpacity,
      subtitleOpacity,
      actCaption,
      captionOpacity,
      lighting,
      camX,
      camY,
      zoom,
      cuesToFire,
    };
  }

  public stepTransition(dtSec: number): { veilAlpha: number; shouldSwapToEmpty: boolean; finished: boolean } {
    this.transitionElapsed += dtSec;
    const p = clamp(this.transitionElapsed / 1.0, 0, 1);
    let shouldSwapToEmpty = false;
    if (p >= 0.48 && !this.transitionSwapped) {
      this.transitionSwapped = true;
      shouldSwapToEmpty = true;
    }
    const veilAlpha = p <= 0.5 ? smoothstep(p * 2) : smoothstep((1 - p) * 2);
    const finished = p >= 1;
    if (finished) {
      this.resetForNewGenesis();
    }
    return { veilAlpha, shouldSwapToEmpty, finished };
  }

  public getBuildStage(): GenesisBuildStage {
    switch (this.stepIndex) {
      case 1:
        return 'empty';
      case 2:
        return 'drainage';
      case 3:
        return this.step3SubstrateSelected ? 'substrate' : 'drainage';
      case 4:
        return this.step4HardscapeSelected ? 'hardscape' : 'substrate';
      case 5:
        return 'water';
      case 6:
        return 'flora';
      default:
        return 'complete';
    }
  }

  public getRevealMetrics(): { substrateAlpha: number; hardscapeDropOffsetY: number } {
    const substrateAlpha =
      this.substrateRevealTimer > 0 ? clamp(1 - this.substrateRevealTimer / 0.55, 0.15, 1) : 1;
    const dropFrac = this.hardscapeDropTimer > 0 ? clamp(this.hardscapeDropTimer / 0.55, 0, 1) : 0;
    const hardscapeDropOffsetY = -Math.round(dropFrac * dropFrac * 24);
    return { substrateAlpha, hardscapeDropOffsetY };
  }

  public getChemistry(): RecipeChemistrySummary {
    return computeRecipeChemistrySummary(this.recipe);
  }

  public getTimelapseTelemetry(): {
    bloom: number;
    tannin: number;
    biofilm: number;
    brownAlgae: number;
    label: string;
  } {
    const chem = this.getChemistry();
    if (this.stepIndex < 7) {
      return {
        bloom: 0,
        tannin: this.stepIndex >= 5 ? chem.tanninStrength * 0.25 : 0,
        biofilm: 0,
        brownAlgae: 0,
        label: '',
      };
    }
    const snap = this.cycling.getSnapshot();
    return {
      bloom: snap.bloom,
      tannin: snap.tannin,
      biofilm: snap.biofilm,
      brownAlgae: snap.brownAlgae,
      label: snap.statusHeadline,
    };
  }

  public getCyclingSnapshot(): CyclingSnapshot {
    return this.cycling.getSnapshot();
  }

  public setCyclingTimeScale(scale: CyclingTimeScale): void {
    this.cycling.setTimeScale(scale);
  }

  public applyCyclingNitrifier(): { ok: boolean; message: string } {
    const res = this.cycling.doseNitrifier();
    if (res.ok) {
      this.spawnMicrobeBurst('nitrifier');
    }
    return res;
  }

  public applyCyclingWaterChange(): { ok: boolean; message: string } {
    const res = this.cycling.waterChange25();
    if (res.ok) {
      for (let i = 0; i < 18; i++) {
        this.particles.push({
          x: 64 + Math.random() * (WORLD_W - 128),
          y: 120 + Math.random() * 55,
          vx: (Math.random() - 0.5) * 32,
          vy: 75 + Math.random() * 45,
          color: i % 2 === 0 ? '#a8f8ef' : '#65dfd2',
          size: i % 3 === 0 ? 2 : 1,
          life: 0.95,
          age: 0,
          targetY: TANK_BOTTOM_Y - 40,
          kind: 'microbe',
        });
      }
    }
    return res;
  }

  public applyCyclingCleanupCrew(): { ok: boolean; stressed: boolean; message: string } {
    const res = this.cycling.deployCleanupCrew();
    if (this.cycledFaunaUnlocked.indexOf('shrimp') === -1) {
      this.cycledFaunaUnlocked.push('shrimp');
    }
    if (this.cycledFaunaUnlocked.indexOf('snail') === -1) {
      this.cycledFaunaUnlocked.push('snail');
    }
    if (this.recipe.starterFauna.indexOf('shrimp') === -1) {
      this.recipe.starterFauna.push('shrimp');
    }
    if (this.recipe.starterFauna.indexOf('snail') === -1) {
      this.recipe.starterFauna.push('snail');
    }
    return res;
  }

  public toggleCyclingAeration(): boolean {
    return this.cycling.toggleAerationBoost();
  }

  public toggleCyclingDimLight(): boolean {
    return this.cycling.toggleLightDim();
  }

  public getStep7BioLoad(): number {
    // WB minimal unblock: backwall-only species (day_gecko/tree_snail) are not offered in the step-7 picker
    const weights: Partial<Record<StarterFaunaId, number>> = {
      shrimp: 0.5,
      snail: 0.5,
      tetra: 1.0,
      vampire_crab: 1.0,
      stiphodon_goby: 1.0,
      glow_limpet: 0.5,
      cobalt_frog: 1.5,
      golden_frog: 1.5,
      fire_newt: 1.5,
    };
    let total = 0;
    for (let i = 0; i < this.cycledFaunaUnlocked.length; i++) {
      total += weights[this.cycledFaunaUnlocked[i]] ?? 1;
    }
    return Math.round(total * 10) / 10;
  }

  public toggleStep7Fauna(f: StarterFaunaId): { active: boolean; toxicRisk: boolean; overCapacity?: boolean } {
    // WB minimal unblock: backwall-only species (day_gecko/tree_snail) are not offered in the step-7 picker
    const weights: Partial<Record<StarterFaunaId, number>> = {
      shrimp: 0.5,
      snail: 0.5,
      tetra: 1.0,
      vampire_crab: 1.0,
      stiphodon_goby: 1.0,
      glow_limpet: 0.5,
      cobalt_frog: 1.5,
      golden_frog: 1.5,
      fire_newt: 1.5,
    };
    const idx = this.cycledFaunaUnlocked.indexOf(f);
    let active = false;
    if (idx === -1) {
      const nextLoad = this.getStep7BioLoad() + (weights[f] ?? 1);
      if (nextLoad > 4.5 + 0.01) {
        return { active: false, toxicRisk: false, overCapacity: true };
      }
      this.cycledFaunaUnlocked.push(f);
      if (this.recipe.starterFauna.indexOf(f) === -1) {
        this.recipe.starterFauna.push(f);
      }
      active = true;
    } else {
      this.cycledFaunaUnlocked.splice(idx, 1);
      const rIdx = this.recipe.starterFauna.indexOf(f);
      if (rIdx !== -1) this.recipe.starterFauna.splice(rIdx, 1);
      active = false;
    }
    const isSensitive =
      f === 'tetra' || f === 'cobalt_frog' || f === 'golden_frog' || f === 'fire_newt' || f === 'glow_limpet';
    const snap = this.cycling.getSnapshot();
    const toxicRisk = active && isSensitive && (snap.ammonia > 0.35 || snap.nitrite > 0.45);
    return { active, toxicRisk };
  }

  public setEnclosure(enclosure: EnclosureType): void {
    this.recipe.enclosure = enclosure;
    this.needsRebake = true;
  }

  public setDeskStyle(deskStyle: TankDeskStyle): void {
    this.recipe.deskStyle = deskStyle;
  }

  public setBackdropMood(mood: BackdropMood): void {
    this.recipe.backdropMood = mood;
    this.needsRebake = true;
  }

  public setFocalFeature(focal: FocalFeature): void {
    this.recipe.focalFeature = focal;
    this.step4HardscapeSelected = true;
    this.hardscapeDropTimer = 0.45;
    this.needsRebake = true;
  }

  public setLidOpenPct(pct: number): void {
    this.recipe.lidOpenPct = clamp(Math.round(pct), 0, 100);
  }

  public setDrainage(drainage: DrainageType): void {
    this.recipe.drainage = drainage;
    this.needsRebake = true;
  }

  public setActivatedCarbon(on: boolean): void {
    this.recipe.activatedCarbon = on;
    this.needsRebake = true;
  }

  public setSubstrate(substrate: SubstrateType): void {
    this.recipe.substrate = substrate;
    this.step3SubstrateSelected = true;
    this.substrateFill = 1;
    this.substrateRevealTimer = 0.55;
    this.spawnSubstratePourWave(substrate);
    this.needsRebake = true;
  }

  public spawnSubstratePourWave(substrate: SubstrateType): void {
    const colors =
      substrate === 'river_sand'
        ? ['#c7b58d', '#a8966e', '#867554']
        : substrate === 'humus_akadama'
          ? ['#76553d', '#5c412d', '#422e1f']
          : [PALETTE.sand.mid, PALETTE.soil.pellet, PALETTE.soil.mid];
    for (let i = 0; i < 30; i++) {
      this.particles.push({
        x: 24 + ((i * 21) % (WORLD_W - 48)) + (Math.random() - 0.5) * 14,
        y: 165 + Math.random() * 48,
        vx: (Math.random() - 0.5) * 20,
        vy: 115 + Math.random() * 65,
        color: colors[i % colors.length],
        size: i % 3 === 0 ? 2 : 1,
        life: 0.72,
        age: 0,
        targetY: TANK_BOTTOM_Y - 26,
        kind: 'soil',
      });
    }
  }

  public setHardscape(hardscape: HardscapeType): void {
    this.recipe.hardscape = hardscape;
    this.recipe.backdropMood = resolveBackdropMoodForHardscape(hardscape);
    this.step4HardscapeSelected = true;
    this.hardscapeDropTimer = 0.55;
    this.needsRebake = true;
  }

  public setBackWallStyle(style: BackWallStyle): void {
    this.recipe.backWallStyle = style;
    this.needsRebake = true;
  }

  public setHardscapeVariant(variant: 0 | 1 | 2): void {
    this.recipe.hardscapeVariant = variant;
    this.step4HardscapeSelected = true;
    this.hardscapeDropTimer = 0.45;
    this.needsRebake = true;
  }

  public nudgeHardscapeX(delta: number): void {
    const next = clamp(Math.round(this.recipe.hardscapeOffsetX + delta), -28, 28);
    if (next !== this.recipe.hardscapeOffsetX) {
      this.recipe.hardscapeOffsetX = next;
      this.needsRebake = true;
    }
  }

  public setWaterSource(src: WaterSourceType): void {
    this.recipe.waterSource = src;
  }

  public setFlowLevel(flow: FlowLevel): void {
    this.recipe.flowLevel = flow;
  }

  public setFillingWater(active: boolean): void {
    this.isFillingWater = active;
  }

  public toggleMicrobePioneer(m: MicrobePioneer): boolean {
    const idx = this.recipe.microbePioneers.indexOf(m);
    let added = false;
    if (idx === -1) {
      this.recipe.microbePioneers.push(m);
      added = true;
    } else {
      this.recipe.microbePioneers.splice(idx, 1);
    }
    this.spawnMicrobeBurst(m);
    return added;
  }

  public spawnMicrobeBurst(m: MicrobePioneer): void {
    const col = m === 'nitrifier' ? PALETTE.bio.cyanMid : m === 'springtail' ? PALETTE.moss.dew : PALETTE.bio.amberMid;
    const baseX = m === 'nitrifier' ? 240 : m === 'springtail' ? 350 : 470;
    for (let i = 0; i < 16; i++) {
      this.particles.push({
        x: baseX + (Math.random() - 0.5) * 90,
        y: 120 + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 24,
        vy: 18 + Math.random() * 28,
        color: col,
        size: i % 3 === 0 ? 2 : 1,
        life: 1.4,
        age: 0,
        targetY: TANK_BOTTOM_Y - 35,
        kind: 'microbe',
      });
    }
  }

  public toggleStarterFlora(
    f: StarterFloraId,
    enforceCap = false
  ): 'added' | 'removed' | 'full' {
    const idx = this.recipe.starterFlora.indexOf(f);
    if (idx !== -1) {
      this.recipe.starterFlora.splice(idx, 1);
      return 'removed';
    }
    if (enforceCap && this.recipe.starterFlora.length >= this.maxCuratedFlora) {
      return 'full';
    }
    this.recipe.starterFlora.push(f);
    return 'added';
  }

  public addStarterFloraIfRoom(f: StarterFloraId, enforceCap = true): 'added' | 'exists' | 'full' {
    if (this.recipe.starterFlora.indexOf(f) !== -1) return 'exists';
    if (enforceCap && this.recipe.starterFlora.length >= this.maxCuratedFlora) return 'full';
    this.recipe.starterFlora.push(f);
    return 'added';
  }

  public applyClassicFloraPreset(): void {
    this.recipe.starterFlora = ['rotala', 'anubias', 'bromeliad', 'orchid'];
  }

  public toggleStarterFauna(f: StarterFaunaId): void {
    const idx = this.recipe.starterFauna.indexOf(f);
    if (idx === -1) this.recipe.starterFauna.push(f);
    else if (this.recipe.starterFauna.length > 1) this.recipe.starterFauna.splice(idx, 1);
  }

  public pourDrainageAt(wx: number): boolean {
    const colors =
      this.recipe.drainage === 'ceramsite'
        ? ['#763f2c', '#96543c', '#b66e52']
        : this.recipe.drainage === 'coral_gravel'
          ? ['#9e9786', '#bdb6a3', '#dcd5c3']
          : ['#2a221d', '#3d322b', '#52453b'];

    for (let i = 0; i < 7; i++) {
      this.particles.push({
        x: clamp(wx + (Math.random() - 0.5) * 44, 8, WORLD_W - 8),
        y: 190 + Math.random() * 24,
        vx: (Math.random() - 0.5) * 26,
        vy: 120 + Math.random() * 60,
        color: colors[i % colors.length],
        size: 2,
        life: 0.9,
        age: 0,
        targetY: TANK_BOTTOM_Y - 12,
        kind: 'pebble',
      });
    }

    const prof = this.recipe.drainageProfile;
    const centerIdx = clamp(Math.round((wx / (WORLD_W - 1)) * (prof.length - 1)), 0, prof.length - 1);
    let changed = false;
    for (let i = Math.max(0, centerIdx - 2); i <= Math.min(prof.length - 1, centerIdx + 2); i++) {
      const dist = Math.abs(i - centerIdx);
      const add = dist === 0 ? 0.36 : dist === 1 ? 0.24 : 0.12;
      const next = Math.min(1, Math.round((prof[i] + add) * 100) / 100);
      if (next > prof[i]) {
        prof[i] = next;
        changed = true;
      }
    }
    let sum = 0;
    for (let i = 0; i < prof.length; i++) sum += prof[i];
    this.drainageFill = Math.min(1, sum / prof.length);
    if (changed || this.drainageFill - this.lastBakedDrainage >= 0.06 || this.drainageFill === 1) {
      this.lastBakedDrainage = this.drainageFill;
      this.needsRebake = true;
      return true;
    }
    return false;
  }

  public fillDrainageAll(): void {
    this.recipe.drainageProfile.fill(1);
    this.drainageFill = 1;
    this.lastBakedDrainage = 1;
    this.needsRebake = true;
  }

  public sculptTerrainAt(wx: number, wy: number, dragDy = 0): boolean {
    const colors =
      this.recipe.substrate === 'river_sand'
        ? ['#b5a47d', '#968663', '#786a4e']
        : this.recipe.substrate === 'humus_akadama'
          ? ['#6b4d37', '#523928', '#3f2c1f']
          : [PALETTE.sand.mid, PALETTE.soil.pellet, PALETTE.soil.mid];

    for (let i = 0; i < 6; i++) {
      this.particles.push({
        x: clamp(wx + (Math.random() - 0.5) * 32, 8, WORLD_W - 8),
        y: clamp(wy - 18 + Math.random() * 14, 140, TANK_BOTTOM_Y - 30),
        vx: (Math.random() - 0.5) * 18,
        vy: 90 + Math.random() * 50,
        color: colors[i % colors.length],
        size: 1,
        life: 0.85,
        age: 0,
        targetY: TANK_BOTTOM_Y - 26,
        kind: 'soil',
      });
    }

    const ctrl = this.recipe.sculptOffsets;
    const centerIdx = clamp(Math.round((wx / (WORLD_W - 1)) * (ctrl.length - 1)), 0, ctrl.length - 1);
    // Negative offset raises terrain crest higher on screen; dragging downward digs stream channel
    const deltaOffset = Math.abs(dragDy) > 0.35 ? dragDy * 1.15 : wy > 322 ? 5.5 : -6.0;
    for (let i = Math.max(0, centerIdx - 2); i <= Math.min(ctrl.length - 1, centerIdx + 2); i++) {
      const dist = Math.abs(i - centerIdx);
      const weight = dist === 0 ? 1.0 : dist === 1 ? 0.65 : 0.25;
      ctrl[i] = clamp(Math.round((ctrl[i] + deltaOffset * weight) * 10) / 10, -36, 26);
    }

    this.substrateFill = 1;
    this.needsRebake = true;
    return true;
  }

  public flattenSubstrate(): void {
    this.recipe.sculptOffsets.fill(0);
    this.step3SubstrateSelected = true;
    this.substrateFill = 1;
    this.needsRebake = true;
  }

  public spawnHardscapeDust(waterfallX: number): void {
    for (let i = 0; i < 14; i++) {
      this.particles.push({
        x: clamp(waterfallX + (Math.random() - 0.5) * 120 + 160, 20, WORLD_W - 20),
        y: 280 + Math.random() * 34,
        vx: (Math.random() - 0.5) * 34,
        vy: -14 - Math.random() * 16,
        color: '#8aa39a',
        size: 1,
        life: 0.9,
        age: 0,
        targetY: 320,
        kind: 'dust',
      });
    }
  }

  public recordMossPainted(): void {
    this.mossStrokes++;
  }

  public getMossCoverage(): number {
    return clamp(this.mossStrokes / 16, 0, 1);
  }

  public goNextStep(): void {
    if (this.stepIndex === 3) {
      this.step3SubstrateSelected = true;
      this.substrateFill = 1;
    } else if (this.stepIndex === 4) {
      this.step4HardscapeSelected = true;
    } else if (this.stepIndex === 5 && this.waterFillLevel < 0.98) {
      this.waterFillLevel = 1;
      this.isFillingWater = false;
    }

    if (this.stepIndex < 7) {
      this.stepIndex++;
      if (this.stepIndex === 3) {
        this.substrateFill = 1;
      }
      if (this.stepIndex === 7) {
        this.timelapseElapsed = 0;
        this.timelapseDay = 1;
        this.timelapseDone = false;
        this.cycledFaunaUnlocked = [];
        this.cycling.reset(this.recipe, this.getMossCoverage());
      }
      this.needsRebake = true;
    }
  }

  public goPrevStep(): void {
    if (this.stepIndex > 1) {
      this.stepIndex--;
      this.isFillingWater = false;
      this.needsRebake = true;
    }
  }

  public completeGenesis(): WorldRecipe {
    this.phase = 'play';
    this.isFillingWater = false;
    if (this.recipe.starterFlora.length === 0) {
      this.recipe.starterFlora = ['rotala', 'anubias', 'bromeliad', 'orchid'];
    }
    if (this.cycledFaunaUnlocked.length > 0) {
      this.recipe.starterFauna = this.cycledFaunaUnlocked.slice();
    } else if (this.recipe.starterFauna.length === 0) {
      this.recipe.starterFauna = ['shrimp', 'snail', 'tetra'];
    }
    return cloneRecipe(this.recipe);
  }

  public step(dtSec: number): void {
    if (this.substrateRevealTimer > 0) {
      this.substrateRevealTimer = Math.max(0, this.substrateRevealTimer - dtSec);
    }
    if (this.hardscapeDropTimer > 0) {
      this.hardscapeDropTimer = Math.max(0, this.hardscapeDropTimer - dtSec);
    }
    if (this.phase === 'genesis') {
      if (this.stepIndex === 5 && this.isFillingWater && this.waterFillLevel < 1) {
        this.waterFillLevel = Math.min(1, this.waterFillLevel + dtSec * 0.38);
        if (this.waterFillLevel >= 1) {
          this.isFillingWater = false;
        }
      }
      if (this.stepIndex === 7) {
        this.cycling.step(dtSec, this.cycledFaunaUnlocked);
        const snap = this.cycling.getSnapshot();
        this.timelapseDay = snap.dayInt;
        this.timelapseDone = snap.isCycled;
        this.timelapseElapsed = Math.min(TIMELAPSE_DURATION, ((snap.day - 1) / 13) * TIMELAPSE_DURATION);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += dtSec;
      if (pt.age >= pt.life) {
        this.particles.splice(i, 1);
        continue;
      }
      if (pt.kind === 'pebble' || pt.kind === 'soil') {
        pt.vy += 260 * dtSec;
      } else if (pt.kind === 'microbe') {
        pt.vy *= 0.96;
      }
      pt.x += pt.vx * dtSec;
      pt.y = Math.min(pt.targetY, pt.y + pt.vy * dtSec);
    }
  }
}
