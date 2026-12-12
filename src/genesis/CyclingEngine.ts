import {
  computeRecipeChemistrySummary,
  createDefaultEmptyRecipe,
  type StarterFaunaId,
  type WorldRecipe,
} from '../pixel/WorldRecipe';

export type CyclingTimeScale = 1 | 10 | 60;
export type CyclingStage = 'bloom' | 'nitrite_peak' | 'stabilizing' | 'cycled';

export interface CyclingHistoryPoint {
  day: number;
  ammonia: number;
  nitrite: number;
  nitrate: number;
}

export interface CyclingSnapshot {
  day: number;
  dayInt: number;
  timeScale: CyclingTimeScale;
  stage: CyclingStage;
  ammonia: number;
  nitrite: number;
  nitrate: number;
  ph: number;
  dissolvedO2: number;
  aob: number;
  nob: number;
  bloom: number;
  tannin: number;
  biofilm: number;
  brownAlgae: number;
  whiteMold: number;
  humidityPct: number;
  anaerobicZones: number;
  lightDimmed: boolean;
  aerationBoosted: boolean;
  cleanupCrewDeployed: boolean;
  nitrifierCooldown: number;
  waterChangeCooldown: number;
  dosesUsed: number;
  waterChangesUsed: number;
  prematureWarning: string | null;
  stressLevel: number;
  isCycled: boolean;
  qualityScore: number;
  statusHeadline: string;
  mentorTip: string;
  causalNotes: string[];
  history: CyclingHistoryPoint[];
}

export interface Step7EvolutionAct {
  act: 1 | 2 | 3 | 4;
  badge: string;
  title: string;
  diary: string;
}

export function getStep7EvolutionAct(day: number, isCycled: boolean): Step7EvolutionAct {
  if (day < 4.0) {
    return {
      act: 1,
      badge: '第一幕 · 混沌初开',
      title: '菌群苏醒',
      diary: '新缸初注泛起微白菌雾，沉木与底床正等待首批微生物苏醒',
    };
  }
  if (day < 7.5) {
    return {
      act: 2,
      badge: '第二幕 · 萌芽氧泡',
      title: '晨露生发',
      diary: '菌雾渐散、水色初澄，苔藓沿木石悄悄晕染，水草蓄势吐泡',
    };
  }
  if (day < 11.0) {
    return {
      act: 3,
      badge: '第三幕 · 先遣试水',
      title: '初见活物',
      diary: '水清草绿的空缸已备好，亲手请入先遣虾螺，看它们啃净沉木菌膜',
    };
  }
  return {
    act: 4,
    badge: isCycled ? '第四幕 · 世界落成' : '第四幕 · 群落安家',
    title: isCycled ? '微境苏醒' : '亲手迎新',
    diary: isCycled
      ? '第 14 日 · 生态闭环已成，微境清透如镜，随时可以开启你的造物主纪元'
      : '水质趋于晶澈，亲手将鱼、蛙与两栖伙伴逐一请入它们的新家',
  };
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

const SENSITIVE_FAUNA: StarterFaunaId[] = ['tetra', 'cobalt_frog', 'golden_frog'];

/**
 * Pure TypeScript 14-day coupled nitrogen cycle engine (NH3 -> NO2- -> NO3-)
 * supporting Time Dial speeds (1x/10x/60x), 5 Creator interventions, brown diatom buildup,
 * wood biofilm grazing, and premature-stocking toxic stress detection.
 */
export class CyclingEngine {
  private recipe!: WorldRecipe;
  private chem = computeRecipeChemistrySummary(createDefaultEmptyRecipe());

  public day = 1.0;
  public timeScale: CyclingTimeScale = 1;
  public ammonia = 0.42;
  public nitrite = 0.04;
  public nitrate = 1.0;
  public ph = 7.0;
  public dissolvedO2 = 7.4;
  public aob = 0.24;
  public nob = 0.14;
  public bloom = 0.24;
  public tannin = 0.18;
  public biofilm = 0.08;
  public brownAlgae = 0.02;
  public whiteMold = 0;
  public humidityPct = 78;
  public mossCoverage = 0;

  public lightDimmed = false;
  public aerationBoosted = false;
  public cleanupCrewDeployed = false;
  public nitrifierCooldown = 0;
  public waterChangeCooldown = 0;
  public dosesUsed = 0;
  public waterChangesUsed = 0;

  public prematureWarning: string | null = null;
  public stressLevel = 0;
  public isCycled = false;
  private cycledAtDay: number | null = null;

  private history: CyclingHistoryPoint[] = [];
  private nextHistoryDay = 1.5;

  constructor(recipe: WorldRecipe) {
    this.reset(recipe);
  }

  public reset(recipe: WorldRecipe, mossCoverage = 0): void {
    this.recipe = recipe;
    this.chem = computeRecipeChemistrySummary(recipe);
    this.mossCoverage = clamp(mossCoverage, 0, 1);
    const hasNitrifier = recipe.microbePioneers.indexOf('nitrifier') !== -1;
    const richSoil = recipe.substrate === 'aquasoil' || recipe.substrate === 'humus_akadama';

    this.day = 1.0;
    this.timeScale = 1;
    this.ammonia = richSoil ? 0.44 : 0.24;
    this.nitrite = 0.04;
    this.nitrate = 1.0;
    this.ph = 7.0;
    this.humidityPct = this.chem.baseHumidity;
    this.dissolvedO2 =
      (recipe.flowLevel === 'rapids' ? 8.2 : recipe.flowLevel === 'waterfall_mid' ? 7.4 : 6.4) +
      (recipe.focalFeature === 'tiered_falls' ? 0.4 : 0);

    this.aob = hasNitrifier ? 0.28 : 0.04;
    this.nob = hasNitrifier ? 0.16 : 0.02;

    this.bloom = hasNitrifier ? 0.22 : 0.44;
    this.tannin = this.chem.tanninStrength * 0.28;
    this.biofilm = this.chem.biofilmRisk * 0.14;
    this.brownAlgae = 0.02;
    this.whiteMold = 0;

    this.lightDimmed = false;
    this.aerationBoosted = false;
    this.cleanupCrewDeployed = false;
    this.nitrifierCooldown = 0;
    this.waterChangeCooldown = 0;
    this.dosesUsed = 0;
    this.waterChangesUsed = 0;
    this.prematureWarning = null;
    this.stressLevel = 0;
    this.isCycled = false;
    this.cycledAtDay = null;

    this.history = [{ day: 1.0, ammonia: this.ammonia, nitrite: this.nitrite, nitrate: this.nitrate }];
    this.nextHistoryDay = 1.5;
  }

  public setTimeScale(scale: CyclingTimeScale): void {
    this.timeScale = scale;
  }

  public doseNitrifier(): { ok: boolean; message: string } {
    if (this.nitrifierCooldown > 0.05) {
      return { ok: false, message: `菌液扩散中 (${this.nitrifierCooldown.toFixed(1)}s)` };
    }
    this.nitrifierCooldown = 1.5;
    this.dosesUsed++;
    this.aob = clamp(this.aob + 0.22, 0, 1);
    this.nob = clamp(this.nob + 0.20, 0, 1);
    this.bloom = clamp(this.bloom * 0.82, 0, 1);
    return { ok: true, message: '🧪 已滴入复合硝化菌液，AOB/NOB 定殖加速' };
  }

  public waterChange25(): { ok: boolean; message: string } {
    if (this.waterChangeCooldown > 0.05) {
      return { ok: false, message: `新水缓冲中 (${this.waterChangeCooldown.toFixed(1)}s)` };
    }
    this.waterChangeCooldown = 1.8;
    this.waterChangesUsed++;
    this.ammonia = clamp(this.ammonia * 0.70, 0, 4);
    this.nitrite = clamp(this.nitrite * 0.70, 0, 4);
    this.nitrate = clamp(this.nitrate * 0.74, 0, 45);
    this.bloom = clamp(this.bloom * 0.70, 0, 1);
    this.tannin = clamp(this.tannin * 0.76, 0, 1);
    this.brownAlgae = clamp(this.brownAlgae * 0.78, 0, 1);
    return { ok: true, message: '💧 已换入 25% 困水，氨氮与亚硝酸盐显著削峰' };
  }

  public deployCleanupCrew(): { ok: boolean; stressed: boolean; message: string } {
    this.cleanupCrewDeployed = true;
    const stressed = this.ammonia > 1.65 || this.nitrite > 1.75;
    return {
      ok: true,
      stressed,
      message: stressed
        ? '⚠️ 已放先遣虾螺，但当前毒峰偏高，建议同时换水 25%'
        : '🦐 先遣樱花虾与神秘螺已入缸，开始啃食白毛菌膜与褐藻',
    };
  }

  public toggleAerationBoost(): boolean {
    this.aerationBoosted = !this.aerationBoosted;
    return this.aerationBoosted;
  }

  public toggleLightDim(): boolean {
    this.lightDimmed = !this.lightDimmed;
    return this.lightDimmed;
  }

  public forceCompleteForSkip(): void {
    this.day = 14.0;
    this.ammonia = 0.03;
    this.nitrite = 0.04;
    this.nitrate = 4.2;
    this.aob = 0.92;
    this.nob = 0.88;
    this.bloom = 0.02;
    this.biofilm = Math.min(0.12, this.biofilm);
    this.brownAlgae = 0.02;
    this.ph = this.chem.targetPh;
    this.isCycled = true;
    this.stressLevel = 0;
    this.prematureWarning = null;
  }

  public step(dtSec: number, stockedFauna: StarterFaunaId[] = []): void {
    const dt = clamp(dtSec, 0.001, 0.1);
    this.nitrifierCooldown = Math.max(0, this.nitrifierCooldown - dt);
    this.waterChangeCooldown = Math.max(0, this.waterChangeCooldown - dt);

    const ratePerSec = this.timeScale === 1 ? 0.145 : this.timeScale === 10 ? 0.45 : 1.55;
    const dayDelta = dt * ratePerSec;
    this.day = Math.min(18.0, this.day + dayDelta);

    // 1. Organic ammonia leaching during early cycle + stocked bio-load + thin drainage anaerobic release
    const richSoil = this.recipe.substrate === 'aquasoil' || this.recipe.substrate === 'humus_akadama';
    const soilRate = richSoil ? 0.88 : 0.46;
    const organicPulse = Math.exp(-Math.pow((this.day - 2.2) / 1.75, 2)) * soilRate;
    const anaerobicLeak = this.chem.thinDrainageCount * 0.009;
    const bioLoad = stockedFauna.length * 0.035;
    this.ammonia = clamp(this.ammonia + (organicPulse + anaerobicLeak + bioLoad) * dayDelta, 0, 4.0);

    // 2. Dissolved oxygen & bacterial nitrification rate multiplier (focalFeature tiered_falls + bioBonus)
    const baseO2 =
      (this.recipe.flowLevel === 'rapids' ? 8.4 : this.recipe.flowLevel === 'waterfall_mid' ? 7.5 : 6.4) +
      (this.recipe.focalFeature === 'tiered_falls' ? 0.45 : 0);
    const targetO2 = Math.min(9.8, baseO2 + (this.aerationBoosted ? 1.15 : 0) - this.bloom * 0.9);
    this.dissolvedO2 = lerp(this.dissolvedO2, targetO2, Math.min(1, dayDelta * 1.4));
    const hasNitrifierSeed =
      this.recipe.microbePioneers.indexOf('nitrifier') !== -1 || this.dosesUsed > 0;
    const o2Mult = 0.72 + ((this.dissolvedO2 - 5.5) / 4.1) * 0.58;
    const seedPenalty = hasNitrifierSeed ? 1.0 : 0.58;
    const bioMult = clamp(0.75 + (this.chem.bioBonus - 1.0) * 0.55, 0.75, 1.55) * seedPenalty;

    // 3. AOB (ammonia -> nitrite) & NOB (nitrite -> nitrate) colonization (pumice & lava_cavern bioBonus wired!)
    const aobGrowth = (0.085 + Math.min(1.6, this.ammonia) * 0.13) * o2Mult * bioMult * (1 - this.aob);
    this.aob = clamp(this.aob + aobGrowth * dayDelta, 0, 1);

    const nobGrowth = (0.082 + Math.min(1.6, this.nitrite) * 0.145) * o2Mult * bioMult * (1 - this.nob);
    this.nob = clamp(this.nob + nobGrowth * dayDelta, 0, 1);

    // 4. Coupled conversions & species-weighted botanical + moss nutrient uptake
    let aquaticSink = 0;
    let terrestrialSink = 0;
    for (const f of this.recipe.starterFlora) {
      if (f === 'rotala' || f === 'carpet') aquaticSink += 1.25;
      else if (f === 'vallisneria' || f === 'anubias') aquaticSink += 1.0;
      else terrestrialSink += 0.35;
    }
    const floraSinkWeight = Math.max(0.4, aquaticSink + terrestrialSink);
    const nh3ToNo2 = Math.min(this.ammonia, this.aob * (0.48 + this.ammonia * 0.65) * o2Mult * dayDelta);
    this.ammonia = clamp(this.ammonia - nh3ToNo2, 0, 4.0);
    this.nitrite = clamp(this.nitrite + nh3ToNo2 * 0.96, 0, 4.0);

    const no2ToNo3 = Math.min(this.nitrite, this.nob * (0.48 + this.nitrite * 0.72) * o2Mult * dayDelta);
    this.nitrite = clamp(this.nitrite - no2ToNo3, 0, 4.0);
    this.nitrate = clamp(this.nitrate + no2ToNo3 * 5.2, 0, 45.0);

    const mossNh3Sink = this.mossCoverage * 0.022;
    const rawNh3PlantScale = this.isCycled ? 0.016 : 0.007;
    const plantSinkNh3 = Math.min(this.ammonia, (rawNh3PlantScale * floraSinkWeight + mossNh3Sink) * dayDelta);
    this.ammonia = clamp(this.ammonia - plantSinkNh3, 0, 4.0);
    const plantSinkNo3 = Math.min(this.nitrate, 0.32 * floraSinkWeight * dayDelta);
    this.nitrate = clamp(this.nitrate - plantSinkNo3, 0, 45.0);

    // 5. Visual water clarity, tannin leach, wood biofilm, brown algae (algaeRisk) & aerial white mold (moldRisk)
    if (this.ammonia > 0.28 && this.aob < 0.56) {
      const targetBloom = Math.min(0.94, (hasNitrifierSeed ? 0.25 : 0.42) + this.ammonia * 0.48);
      this.bloom = lerp(this.bloom, targetBloom, Math.min(1, dayDelta * 0.85));
    } else if (this.aob >= 0.52 && this.nob >= 0.48) {
      this.bloom = lerp(this.bloom, 0.02, Math.min(1, dayDelta * 0.75));
    } else {
      this.bloom = lerp(this.bloom, hasNitrifierSeed ? 0.16 : 0.32, Math.min(1, dayDelta * 0.35));
    }

    const tanninCeiling = this.chem.tanninStrength * (this.recipe.activatedCarbon ? 0.35 : 0.82);
    if (this.day < 8.5) {
      this.tannin = lerp(this.tannin, tanninCeiling, Math.min(1, dayDelta * 0.35));
    }

    const hasGrazers =
      this.cleanupCrewDeployed ||
      stockedFauna.indexOf('shrimp') !== -1 ||
      stockedFauna.indexOf('snail') !== -1;

    if (this.recipe.hardscape === 'azalea_wood') {
      if (this.day >= 1.8 && this.day <= 7.2 && !hasGrazers) {
        const bioTarget = this.chem.biofilmRisk * 0.85;
        this.biofilm = lerp(this.biofilm, bioTarget, Math.min(1, dayDelta * 0.45));
      } else {
        const grazeRate = hasGrazers ? 0.34 : 0.14;
        this.biofilm = clamp(this.biofilm - grazeRate * dayDelta, 0, 1);
      }
    } else {
      this.biofilm = clamp(this.biofilm - 0.2 * dayDelta, 0, 1);
    }

    // Aerial white mold driven by moldRisk & humidityPct (suppressed by springtails)
    const hasSpringtail = this.recipe.microbePioneers.indexOf('springtail') !== -1;
    if (this.chem.moldRisk >= 0.45 && this.humidityPct >= 76 && !hasSpringtail && this.day >= 2.0) {
      const targetMold = clamp((this.chem.moldRisk - 0.25) * 1.1, 0, 0.9);
      this.whiteMold = lerp(this.whiteMold, targetMold, Math.min(1, dayDelta * 0.32));
    } else {
      const moldClearRate = hasSpringtail ? 0.28 : 0.08;
      this.whiteMold = clamp(this.whiteMold - moldClearRate * dayDelta, 0, 1);
    }

    if (this.day >= 3.2 && this.day <= 11.5 && (this.nitrite > 0.24 || this.nitrate > 7)) {
      const dimFactor = this.lightDimmed ? 0.35 : 1.0;
      const algaeRiskMult = 0.45 + this.chem.algaeRisk * 0.95;
      const algaeGain = 0.085 * dimFactor * algaeRiskMult * (this.nitrite > 0.35 ? 1.25 : 0.75) * dayDelta;
      this.brownAlgae = clamp(this.brownAlgae + algaeGain, 0, 1);
    }
    const snailMineralBoost = this.recipe.waterSource === 'spring_mineral' ? 1.25 : 1.0;
    if (hasGrazers) {
      this.brownAlgae = clamp(this.brownAlgae - 0.19 * snailMineralBoost * dayDelta, 0, 1);
    } else if (this.isCycled) {
      this.brownAlgae = clamp(this.brownAlgae - 0.06 * dayDelta, 0, 1);
    }

    const phSpeed = this.chem.phStability >= 0.95 ? 0.68 : 0.38;
    this.ph = lerp(this.ph, this.chem.targetPh, Math.min(1, dayDelta * phSpeed));

    // 6. Premature fauna stress evaluation (grotto_pool lowers shrimp stress; spring_mineral slightly raises tetra stress)
    let hasSensitive = false;
    for (const f of stockedFauna) {
      if (SENSITIVE_FAUNA.indexOf(f) !== -1) {
        hasSensitive = true;
        break;
      }
    }
    const hardWaterPenalty = this.recipe.waterSource === 'spring_mineral' && stockedFauna.indexOf('tetra') !== -1 ? 0.08 : 0;
    const grottoShield = this.recipe.focalFeature === 'grotto_pool' ? 0.65 : 1.0;
    if (hasSensitive && (this.ammonia > 0.35 || this.nitrite > 0.45)) {
      this.stressLevel = clamp((this.ammonia + this.nitrite) * 0.42 + hardWaterPenalty, 0.25, 1);
      this.prematureWarning =
        '⚠️ 毒峰未退！氨氮/亚硝酸盐偏高致鱼蛙应激，请速换水 25% 或滴硝化菌';
    } else if (hasGrazers && (this.ammonia > 1.65 || this.nitrite > 1.75)) {
      this.stressLevel = clamp(0.42 * grottoShield, 0.15, 1);
      this.prematureWarning = '⚠️ 毒峰过烈，先遣虾螺活动迟缓，建议换水 25% 缓冲';
    } else {
      this.stressLevel = Math.max(hardWaterPenalty, this.stressLevel - dt * 0.9);
      this.prematureWarning = null;
    }

    // 7. Cycling convergence check (minimum day >= 11.0 so Acts 1-3 are never short-circuited)
    if (
      !this.isCycled &&
      ((this.ammonia <= 0.16 &&
        this.nitrite <= 0.18 &&
        this.nob >= 0.62 &&
        this.bloom <= 0.16 &&
        this.day >= 11.0) ||
        (this.day >= 14.0 && this.ammonia <= 0.25 && this.nitrite <= 0.28))
    ) {
      this.isCycled = true;
      this.cycledAtDay = Math.round(this.day * 10) / 10;
    }

    // 8. Record sparkline history every 0.5 days
    while (this.day >= this.nextHistoryDay) {
      this.history.push({
        day: Math.round(this.nextHistoryDay * 10) / 10,
        ammonia: this.ammonia,
        nitrite: this.nitrite,
        nitrate: this.nitrate,
      });
      if (this.history.length > 34) this.history.shift();
      this.nextHistoryDay += 0.5;
    }
  }

  public getSnapshot(): CyclingSnapshot {
    const dayInt = clamp(Math.floor(this.day), 1, 14);
    const stage: CyclingStage = this.isCycled
      ? 'cycled'
      : this.nitrite >= 0.42
        ? 'nitrite_peak'
        : this.ammonia >= 0.42 || this.day < 3.5
          ? 'bloom'
          : 'stabilizing';

    const qualityScore = clamp(
      Math.round(
        (this.isCycled ? 82 : 42) +
          this.nob * 12 +
          (1 - this.brownAlgae) * 6 -
          (this.stressLevel > 0.2 ? 16 : 0) +
          (this.dosesUsed > 0 || this.waterChangesUsed > 0 ? 4 : 0)
      ),
      25,
      100
    );

    let statusHeadline = '';
    let mentorTip = '';
    const hasWaterFlora =
      this.recipe.starterFlora.indexOf('rotala') !== -1 ||
      this.recipe.starterFlora.indexOf('vallisneria') !== -1 ||
      this.recipe.starterFlora.indexOf('carpet') !== -1 ||
      this.recipe.starterFlora.indexOf('anubias') !== -1;
    if (stage === 'bloom') {
      statusHeadline = `养水 Day ${dayInt} / 14 · 菌雾初起，氨氮爬升`;
      const hardscapeLabel = this.recipe.hardscape === 'azalea_wood' ? '沉木' : '岩木表面';
      mentorTip =
        this.biofilm > 0.28
          ? `${hardscapeLabel}正长出絮状白毛菌膜：属正常异养阶段，可下先遣虾螺啃除`
          : '异养菌大量分解底泥有机质，滴入硝化菌与开大瀑流可加快转化';
    } else if (stage === 'nitrite_peak') {
      statusHeadline = `养水 Day ${dayInt} / 14 · 亚硝酸盐 (NO₂⁻) 毒峰试炼`;
      mentorTip =
        this.brownAlgae > 0.22
          ? '褐藻伴随 NO₂⁻ 峰值出现：可开启柔光抑藻，并换水 25% 柔和削峰'
          : 'AOB 已将氨氮转为亚硝酸盐，切忌此时放入鱼蛙，需待 NOB 定殖完成';
    } else if (stage === 'stabilizing') {
      statusHeadline = `养水 Day ${dayInt} / 14 · 水色转澄，硝化稳态收敛中`;
      mentorTip = this.cleanupCrewDeployed
        ? 'NH₃ 与 NO₂⁻ 正在双双回落，先遣虾螺已在安全巡检缸壁'
        : 'NH₃ 与 NO₂⁻ 正在双双回落，现在可以安全放进先遣虾螺试水巡检了';
    } else {
      statusHeadline = `养水 Day ${dayInt} / 14 · 水清气稳，硝化闭环已成`;
      mentorTip = hasWaterFlora
        ? '氨氮与亚硝酸盐安全归零！水草开始稳态光合，现在可分批迎入鱼蛙生灵'
        : '氨氮与亚硝酸盐安全归零！水质清透稳态，现在可分批迎入鱼蛙生灵';
    }

    const causalNotes: string[] = [];
    if (this.chem.bioBonus >= 1.4) {
      const speedTag = this.cycledAtDay ? `第 ${this.cycledAtDay} 天达标` : '定殖显著提速';
      causalNotes.push(`🌋 多孔滤材与硝化菌（挂菌 +${Math.round((this.chem.bioBonus - 1) * 100)}%）让养水${speedTag}`);
    }
    if (this.chem.thinDrainageCount > 0) {
      causalNotes.push(`⚠️ 排水层偏薄 ${this.chem.thinDrainageCount} 处产生厌氧黑斑，上方水草长势受抑`);
    }
    if (this.recipe.hardscape === 'azalea_wood') {
      causalNotes.push(
        this.recipe.activatedCarbon
          ? '🪵 老沉木单宁已被活性炭吸附半数，水色清透'
          : this.cleanupCrewDeployed
            ? '🪵 老沉木持续释出琥珀单宁，初期菌膜正由先遣虾螺啃除'
            : '🪵 老沉木持续释出琥珀单宁，水色温和微黄（放入虾螺可啃除初期菌膜）'
      );
    }
    if (this.whiteMold > 0.15) {
      causalNotes.push(`🍄 高湿 ${this.humidityPct}% 且缺白跳虫，水上木石已冒出白霉`);
    } else if (this.recipe.microbePioneers.indexOf('springtail') !== -1 && this.humidityPct >= 76) {
      causalNotes.push('🪲 白跳虫在高湿环境下成功压制了闷缸白霉');
    }
    if (this.mossCoverage >= 0.35) {
      causalNotes.push('🟢 刷涂苔藓毯已开始分担吸收水中氨氮并锁住湿气');
    }

    return {
      day: this.day,
      dayInt,
      timeScale: this.timeScale,
      stage,
      ammonia: this.ammonia,
      nitrite: this.nitrite,
      nitrate: this.nitrate,
      ph: this.ph,
      dissolvedO2: this.dissolvedO2,
      aob: this.aob,
      nob: this.nob,
      bloom: this.bloom,
      tannin: this.tannin,
      biofilm: this.biofilm,
      brownAlgae: this.brownAlgae,
      whiteMold: this.whiteMold,
      humidityPct: this.humidityPct,
      anaerobicZones: this.chem.thinDrainageCount,
      lightDimmed: this.lightDimmed,
      aerationBoosted: this.aerationBoosted,
      cleanupCrewDeployed: this.cleanupCrewDeployed,
      nitrifierCooldown: this.nitrifierCooldown,
      waterChangeCooldown: this.waterChangeCooldown,
      dosesUsed: this.dosesUsed,
      waterChangesUsed: this.waterChangesUsed,
      prematureWarning: this.prematureWarning,
      stressLevel: this.stressLevel,
      isCycled: this.isCycled,
      qualityScore,
      statusHeadline,
      mentorTip,
      causalNotes,
      history: this.history.slice(),
    };
  }
}
