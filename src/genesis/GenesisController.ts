import { PALETTE, TANK_BOTTOM_Y, WORLD_H, WORLD_W, type LightingPreset } from '../pixel/palette';
import type { BackWallStyle } from '../engine/LivingBackWall';
import { CyclingEngine, type CyclingSnapshot, type CyclingTimeScale } from './CyclingEngine';
import {
  cloneRecipe,
  computeRecipeChemistrySummary,
  createDefaultEmptyRecipe,
  getRecipeWaterY,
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
  highlight?: string;
  size: number;
  life: number;
  age: number;
  targetY: number;
  kind: 'pebble' | 'soil' | 'dust' | 'microbe' | 'splash' | 'foam' | 'bubble' | 'sparkle';
  bounces?: number;
  radius?: number;
  growRate?: number;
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

  public getRevealMetrics(): {
    substrateAlpha: number;
    hardscapeDropOffsetY: number;
    farDropY: number;
    midBackDropY: number;
    frontDropY: number;
    hardscapeShakeY: number;
  } {
    const substrateAlpha =
      this.substrateRevealTimer > 0 ? clamp(1 - this.substrateRevealTimer / 0.55, 0.15, 1) : 1;
    if (this.hardscapeDropTimer <= 0) {
      return {
        substrateAlpha,
        hardscapeDropOffsetY: 0,
        farDropY: 0,
        midBackDropY: 0,
        frontDropY: 0,
        hardscapeShakeY: 0,
      };
    }
    const elapsed = clamp(0.95 - this.hardscapeDropTimer, 0, 0.95);
    const easeCubicDrop = (start: number, end: number, dist: number): number => {
      const p = clamp((elapsed - start) / (end - start), 0, 1);
      const inv = 1 - p;
      return -Math.round(inv * inv * inv * dist);
    };
    const farDropY = easeCubicDrop(0.0, 0.38, 18);
    const midBackDropY = easeCubicDrop(0.14, 0.54, 24);
    const hardscapeDropOffsetY = easeCubicDrop(0.28, 0.72, 30);
    const frontDropY = easeCubicDrop(0.42, 0.84, 26);
    let hardscapeShakeY = 0;
    if (elapsed >= 0.65 && elapsed <= 0.95) {
      const sp = (elapsed - 0.65) / 0.3;
      hardscapeShakeY = Math.round(Math.sin(sp * Math.PI * 3.5) * (1 - sp) * 2.4);
    }
    return { substrateAlpha, hardscapeDropOffsetY, farDropY, midBackDropY, frontDropY, hardscapeShakeY };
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
    this.hardscapeDropTimer = 0.95;
    this.spawnHardscapeDust(320 + this.recipe.hardscapeOffsetX);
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
    const highlights =
      substrate === 'river_sand'
        ? ['#e6d8b5', '#d2c19c', '#b6a37d']
        : substrate === 'humus_akadama'
          ? ['#9c7557', '#825f45', '#684a34']
          : ['#6a5847', '#554638', '#7d6954'];
    for (let i = 0; i < 44; i++) {
      this.particles.push({
        x: 24 + ((i * 15) % (WORLD_W - 48)) + (Math.random() - 0.5) * 16,
        y: 150 + Math.random() * 54,
        vx: (Math.random() - 0.5) * 26,
        vy: 110 + Math.random() * 75,
        color: colors[i % colors.length],
        highlight: highlights[i % highlights.length],
        size: i % 3 === 0 ? 3 : 2,
        life: 0.85,
        age: 0,
        targetY: TANK_BOTTOM_Y - 24 - Math.random() * 8,
        kind: 'soil',
        bounces: 1,
      });
    }
    const dustColor = substrate === 'river_sand' ? '#d8c9a5' : '#8a7a68';
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: 40 + i * 60 + (Math.random() - 0.5) * 26,
        y: TANK_BOTTOM_Y - 28 - Math.random() * 14,
        vx: (Math.random() - 0.5) * 16,
        vy: -14 - Math.random() * 14,
        color: dustColor,
        size: 2,
        life: 1.05,
        age: 0,
        targetY: TANK_BOTTOM_Y - 24,
        kind: 'dust',
        radius: 4 + Math.random() * 4,
        growRate: 8,
      });
    }
  }

  public setHardscape(hardscape: HardscapeType): void {
    this.recipe.hardscape = hardscape;
    this.recipe.backdropMood = resolveBackdropMoodForHardscape(hardscape);
    this.step4HardscapeSelected = true;
    this.hardscapeDropTimer = 0.95;
    this.spawnHardscapeDust(320 + this.recipe.hardscapeOffsetX);
    this.needsRebake = true;
  }

  public setBackWallStyle(style: BackWallStyle): void {
    this.recipe.backWallStyle = style;
    this.needsRebake = true;
  }

  public setHardscapeVariant(variant: 0 | 1 | 2): void {
    this.recipe.hardscapeVariant = variant;
    this.step4HardscapeSelected = true;
    this.hardscapeDropTimer = 0.95;
    this.spawnHardscapeDust(320 + this.recipe.hardscapeOffsetX);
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

  public setMicrobeStyle(style: 'natural' | 'biolum'): void {
    if (style === 'natural') {
      this.recipe.microbePioneers = ['nitrifier', 'springtail'];
      this.spawnMicrobeBurst('nitrifier');
      this.spawnMicrobeBurst('springtail');
    } else {
      this.recipe.microbePioneers = ['biolum_spore'];
      this.spawnMicrobeBurst('biolum_spore');
    }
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
    this.recipe.starterFlora = ['rotala', 'carpet', 'bromeliad', 'orchid'];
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
    const highlights =
      this.recipe.drainage === 'ceramsite'
        ? ['#c78366', '#d89a7e', '#e7b398']
        : this.recipe.drainage === 'coral_gravel'
          ? ['#e4decb', '#f0ebdc', '#faf6eb']
          : ['#6a5a50', '#7e6d61', '#968274'];

    for (let i = 0; i < 12; i++) {
      this.particles.push({
        x: clamp(wx + (Math.random() - 0.5) * 48, 8, WORLD_W - 8),
        y: 174 + Math.random() * 30,
        vx: (Math.random() - 0.5) * 34,
        vy: 120 + Math.random() * 70,
        color: colors[i % colors.length],
        highlight: highlights[i % highlights.length],
        size: i % 3 === 0 ? 3 : 2,
        life: 0.95,
        age: 0,
        targetY: TANK_BOTTOM_Y - 12 - Math.random() * 6,
        kind: 'pebble',
        bounces: 1,
      });
    }
    const dustCol = this.recipe.drainage === 'coral_gravel' ? '#d8d2c2' : '#9c8c7c';
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: clamp(wx + (Math.random() - 0.5) * 38, 12, WORLD_W - 12),
        y: TANK_BOTTOM_Y - 18 - Math.random() * 10,
        vx: (Math.random() - 0.5) * 18,
        vy: -12 - Math.random() * 12,
        color: dustCol,
        size: 2,
        life: 0.9,
        age: 0,
        targetY: TANK_BOTTOM_Y - 14,
        kind: 'dust',
        radius: 4 + Math.random() * 3,
        growRate: 8,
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
    const highlights =
      this.recipe.substrate === 'river_sand'
        ? ['#dfd0ab', '#c7b68e', '#a99974']
        : this.recipe.substrate === 'humus_akadama'
          ? ['#916b4f', '#78573e', '#624531']
          : ['#6a5847', '#58483a', '#7c6955'];

    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: clamp(wx + (Math.random() - 0.5) * 36, 8, WORLD_W - 8),
        y: clamp(wy - 20 + Math.random() * 16, 140, TANK_BOTTOM_Y - 30),
        vx: (Math.random() - 0.5) * 24,
        vy: 90 + Math.random() * 56,
        color: colors[i % colors.length],
        highlight: highlights[i % highlights.length],
        size: i % 2 === 0 ? 2 : 1,
        life: 0.9,
        age: 0,
        targetY: TANK_BOTTOM_Y - 24 - Math.random() * 8,
        kind: 'soil',
        bounces: 1,
      });
    }
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x: clamp(wx + (Math.random() - 0.5) * 28, 12, WORLD_W - 12),
        y: clamp(wy - 6, 150, TANK_BOTTOM_Y - 26),
        vx: (Math.random() - 0.5) * 14,
        vy: -12 - Math.random() * 10,
        color: this.recipe.substrate === 'river_sand' ? '#d4c6a3' : '#857766',
        size: 2,
        life: 0.85,
        age: 0,
        targetY: TANK_BOTTOM_Y - 24,
        kind: 'dust',
        radius: 4 + Math.random() * 3,
        growRate: 7,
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
    for (let i = 0; i < 24; i++) {
      const spread = (Math.random() - 0.5) * 280;
      this.particles.push({
        x: clamp(waterfallX + spread, 24, WORLD_W - 24),
        y: 266 + Math.random() * 44,
        vx: (Math.random() - 0.5) * 28,
        vy: -16 - Math.random() * 18,
        color: i % 2 === 0 ? '#a8c2b8' : '#8aa39a',
        size: 2,
        life: 1.15,
        age: 0,
        targetY: 320,
        kind: 'dust',
        radius: 6 + Math.random() * 5,
        growRate: 11,
      });
    }
  }

  public spawnFloraBurst(wx: number, wy: number, isAquatic = false): void {
    const sparkleColors = isAquatic
      ? ['#9ff4e8', '#d7fff8', '#6be0d0']
      : ['#b8f59b', '#e6ffc9', '#7ee6a8'];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 14 + Math.random() * 22;
      this.particles.push({
        x: clamp(wx + (Math.random() - 0.5) * 10, 8, WORLD_W - 8),
        y: clamp(wy + (Math.random() - 0.5) * 8, 24, TANK_BOTTOM_Y - 12),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 10,
        color: sparkleColors[i % sparkleColors.length],
        size: i % 3 === 0 ? 2 : 1,
        life: 0.9 + Math.random() * 0.35,
        age: 0,
        targetY: TANK_BOTTOM_Y - 10,
        kind: 'sparkle',
      });
    }
    if (isAquatic) {
      const waterY = getRecipeWaterY(this.recipe.enclosure);
      for (let i = 0; i < 7; i++) {
        this.particles.push({
          x: clamp(wx + (Math.random() - 0.5) * 18, 8, WORLD_W - 8),
          y: clamp(wy + Math.random() * 8, waterY + 4, TANK_BOTTOM_Y - 12),
          vx: (Math.random() - 0.5) * 8,
          vy: -18 - Math.random() * 18,
          color: '#ccf8ff',
          size: i % 3 === 0 ? 2 : 1,
          life: 1.2 + Math.random() * 0.4,
          age: 0,
          targetY: waterY + 2,
          kind: 'bubble',
        });
      }
    } else {
      for (let i = 0; i < 4; i++) {
        this.particles.push({
          x: clamp(wx + (Math.random() - 0.5) * 14, 10, WORLD_W - 10),
          y: clamp(wy + 4, 24, TANK_BOTTOM_Y - 12),
          vx: (Math.random() - 0.5) * 16,
          vy: -8 - Math.random() * 10,
          color: '#a7c99e',
          size: 2,
          life: 0.75,
          age: 0,
          targetY: TANK_BOTTOM_Y - 10,
          kind: 'dust',
          radius: 3 + Math.random() * 2,
          growRate: 6,
        });
      }
    }
  }

  public spawnFaunaArrivalBurst(wx: number, wy: number, isAquatic = false): void {
    const cols = isAquatic ? ['#a8f5ff', '#e4ffff', '#79e3f0'] : ['#fff2a8', '#c8ffbe', '#a6f2e2'];
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + Math.random() * 0.35;
      const spd = 16 + Math.random() * 26;
      this.particles.push({
        x: clamp(wx + (Math.random() - 0.5) * 12, 8, WORLD_W - 8),
        y: clamp(wy + (Math.random() - 0.5) * 10, 24, TANK_BOTTOM_Y - 12),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 8,
        color: cols[i % cols.length],
        size: i % 2 === 0 ? 2 : 1,
        life: 1.0 + Math.random() * 0.35,
        age: 0,
        targetY: TANK_BOTTOM_Y - 10,
        kind: 'sparkle',
      });
    }
    if (isAquatic) {
      const waterY = getRecipeWaterY(this.recipe.enclosure);
      for (let i = 0; i < 6; i++) {
        this.particles.push({
          x: clamp(wx + (Math.random() - 0.5) * 16, 8, WORLD_W - 8),
          y: clamp(wy + Math.random() * 8, waterY + 4, TANK_BOTTOM_Y - 12),
          vx: (Math.random() - 0.5) * 10,
          vy: -20 - Math.random() * 18,
          color: '#d8fbff',
          size: i % 2 === 0 ? 2 : 1,
          life: 1.15 + Math.random() * 0.35,
          age: 0,
          targetY: waterY + 2,
          kind: 'bubble',
        });
      }
      for (let i = 0; i < 4; i++) {
        this.particles.push({
          x: clamp(wx + (Math.random() - 0.5) * 18, 10, WORLD_W - 10),
          y: waterY + (Math.random() - 0.5) * 3,
          vx: (Math.random() - 0.5) * 14,
          vy: -4 - Math.random() * 6,
          color: '#e6fbff',
          size: 2,
          life: 0.7,
          age: 0,
          targetY: waterY,
          kind: 'foam',
          radius: 3 + Math.random() * 2,
          growRate: 7,
        });
      }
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
        if (this.particles.length < 180) {
          const pourX =
            (this.recipe.hardscapeVariant === 1 ? 316 : this.recipe.hardscapeVariant === 2 ? 528 : 96) +
            this.recipe.hardscapeOffsetX;
          const centers = this.recipe.hardscapeVariant === 1 ? [pourX - 24, pourX + 28] : [pourX];
          const targetWaterY = getRecipeWaterY(this.recipe.enclosure);
          const activeWaterY = Math.round(
            TANK_BOTTOM_Y - 36 + (targetWaterY - (TANK_BOTTOM_Y - 36)) * this.waterFillLevel
          );
          for (let c = 0; c < centers.length; c++) {
            const cx = clamp(centers[c], 24, WORLD_W - 24);
            if (Math.random() < 0.72) {
              this.particles.push({
                x: cx + (Math.random() - 0.5) * 16,
                y: activeWaterY - 1,
                vx: (Math.random() - 0.5) * 56,
                vy: -42 - Math.random() * 44,
                color: '#dffbff',
                size: Math.random() < 0.4 ? 2 : 1,
                life: 0.48 + Math.random() * 0.22,
                age: 0,
                targetY: activeWaterY + 2,
                kind: 'splash',
              });
            }
            if (Math.random() < 0.55) {
              this.particles.push({
                x: cx + (Math.random() - 0.5) * 26,
                y: activeWaterY + (Math.random() - 0.5) * 3,
                vx: (Math.random() - 0.5) * 24,
                vy: -4 - Math.random() * 6,
                color: '#ecfdff',
                size: 2,
                life: 0.65 + Math.random() * 0.25,
                age: 0,
                targetY: activeWaterY + 1,
                kind: 'foam',
                radius: 3 + Math.random() * 3,
                growRate: 8,
              });
            }
            if (Math.random() < 0.52) {
              this.particles.push({
                x: cx + (Math.random() - 0.5) * 30,
                y: Math.min(TANK_BOTTOM_Y - 14, activeWaterY + 8 + Math.random() * 26),
                vx: (Math.random() - 0.5) * 10,
                vy: -16 - Math.random() * 18,
                color: '#ccf8ff',
                size: Math.random() < 0.35 ? 2 : 1,
                life: 1.0 + Math.random() * 0.4,
                age: 0,
                targetY: activeWaterY + 1,
                kind: 'bubble',
              });
            }
          }
        }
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
        pt.vy += 280 * dtSec;
        pt.x += pt.vx * dtSec;
        const nextY = pt.y + pt.vy * dtSec;
        if (nextY >= pt.targetY) {
          pt.y = pt.targetY;
          if ((pt.bounces ?? 0) > 0 && Math.abs(pt.vy) > 35) {
            pt.vy = -Math.abs(pt.vy) * 0.28;
            pt.vx *= 0.6;
            pt.bounces = (pt.bounces ?? 1) - 1;
          } else {
            pt.vy = 0;
            pt.vx *= 0.5;
          }
        } else {
          pt.y = nextY;
        }
      } else if (pt.kind === 'splash') {
        pt.vy += 240 * dtSec;
        pt.x += pt.vx * dtSec;
        pt.y = Math.min(pt.targetY, pt.y + pt.vy * dtSec);
      } else if (pt.kind === 'bubble') {
        pt.vy -= 22 * dtSec;
        pt.x += (pt.vx + Math.sin(pt.age * 7 + pt.targetY) * 8) * dtSec;
        pt.y = Math.max(pt.targetY, pt.y + pt.vy * dtSec);
      } else if (pt.kind === 'dust' || pt.kind === 'foam' || pt.kind === 'sparkle') {
        pt.vx *= 0.95;
        pt.vy *= 0.95;
        pt.x += pt.vx * dtSec;
        pt.y += pt.vy * dtSec;
      } else if (pt.kind === 'microbe') {
        pt.vy *= 0.96;
        pt.x += pt.vx * dtSec;
        pt.y = Math.min(pt.targetY, pt.y + pt.vy * dtSec);
      } else {
        pt.x += pt.vx * dtSec;
        pt.y = Math.min(pt.targetY, pt.y + pt.vy * dtSec);
      }
    }
  }
}
