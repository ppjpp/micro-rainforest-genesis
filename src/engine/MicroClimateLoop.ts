export type MicroClimateLighting = 'day' | 'dusk' | 'night';

export interface MicroClimateCrises {
  whiteMold: number;
  greenWater: number;
  duckweedCover: number;
  planaria: number;
}

export interface MicroClimateInput {
  dtSec: number;
  simDay: number;
  humidityPct: number;
  tempC: number;
  nh3: number;
  no3: number;
  doMgL: number;
  lighting: MicroClimateLighting;
  fanActive: boolean;
  hasSpringtail: boolean;
  shrimpCount: number;
  snailCount: number;
  tetraCount?: number;
  frogCount?: number;
  rotalaCount?: number;
  floatingPlantCover: number;
  woodBiofilm: number;
  currentCrises: MicroClimateCrises;
  sanctuaryLock: boolean;
  tanninLevel?: number;
  mossCoverage?: number;
  sweetSpotStreakDays?: number;
  unlockedMutations?: readonly string[];
  shrimpEff?: number;
  snailEff?: number;
  gobyEff?: number;
  crabEff?: number;
  newtEff?: number;
  hasCareMomentum?: boolean;
}

export interface NitrateBalanceInput {
  bioloadU: number;
  floraBiomassU: number;
  pruneVitality: number;
  detritusNo3PerSec?: number;
  greenWater?: number;
  dtSec: number;
}

/**
 * Stateful NO3 accumulation ODE (0..80 ppm) with Michaelis-Menten concentration-dependent
 * flora/algae uptake so NO3 settles at an interior equilibrium instead of pinning at 0 or 80.
 */
export function stepNitrateBalance(currentNo3: number, input: NitrateBalanceInput): number {
  const safeCur = Number.isFinite(currentNo3) ? Math.max(0, currentNo3) : 8;
  const dt = Math.max(0.01, Math.min(10, Number.isFinite(input.dtSec) ? input.dtSec : 1));
  const bioload = Math.max(0, Number.isFinite(input.bioloadU) ? input.bioloadU : 0);
  const flora = Math.max(0, Number.isFinite(input.floraBiomassU) ? input.floraBiomassU : 0);
  const vitality = Math.max(0.3, Math.min(1.2, Number.isFinite(input.pruneVitality) ? input.pruneVitality : 1));
  const detritus = Math.max(0, Number.isFinite(input.detritusNo3PerSec ?? 0) ? (input.detritusNo3PerSec ?? 0) : 0);
  const green = Math.max(0, Math.min(1, Number.isFinite(input.greenWater ?? 0) ? (input.greenWater ?? 0) : 0));
  const uptakeFactor = (2.0 * safeCur) / (safeCur + 15.0);
  const floraUptake = 0.0078 * flora * vitality * uptakeFactor;
  const algaeAndDenitSink = green * 0.018 * uptakeFactor + 0.0005 * safeCur;
  const dNo3 = 0.011 * bioload - floraUptake - algaeAndDenitSink + detritus;
  const next = safeCur + dNo3 * dt;
  return Math.max(0, Math.min(80, Math.round(next * 1000) / 1000));
}

export interface MicroClimateResult {
  nextCrises: MicroClimateCrises;
  sweetSpotScore: number;
  newlyUnlockedMutations: string[];
  warnings: string[];
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

export function stepMicroClimate(input: MicroClimateInput): MicroClimateResult {
  const dt = clamp(input.dtSec, 0.001, 5.0);
  const c = input.currentCrises;

  // 1. Aerial white mold: rises under high humidity (>88%) without active ventilation;
  //    springtails strongly suppress growth (x0.35) rather than granting 100% immunity.
  let whiteMold = clamp(c.whiteMold, 0, 1);
  if (input.humidityPct > 88 && !input.fanActive) {
    const excess = (input.humidityPct - 88) / 12;
    const springtailMult = input.hasSpringtail ? 0.35 : 1.0;
    const crabMult = 1 - 0.22 * Math.min(1, Math.max(0, input.crabEff ?? 0) / 2);
    whiteMold = clamp(whiteMold + (0.012 + excess * 0.025) * springtailMult * crabMult * dt, 0, 1);
  } else {
    // Lingering mold only clears meaningfully with active ventilation, springtails, or dry air
    let clearRate = 0.0005;
    if (input.hasSpringtail) clearRate += 0.026;
    if (input.fanActive) clearRate += 0.08;
    if (input.humidityPct < 75) clearRate += 0.008;
    whiteMold = clamp(whiteMold - clearRate * dt, 0, 1);
  }

  // 2. Green water & duckweed bloom: rises under bright light + excess NO3; grazers only clear it once nutrients are under control
  let greenWater = clamp(c.greenWater, 0, 1);
  let duckweedCover = clamp(c.duckweedCover, 0, 1);
  const brightLight = input.lighting === 'day' ? 1.0 : input.lighting === 'dusk' ? 0.35 : 0.0;
  const hasExplicitRoles =
    input.shrimpEff !== undefined || input.snailEff !== undefined || input.gobyEff !== undefined;
  const grazerSuppression = hasExplicitRoles
    ? Math.min(
        0.018,
        Math.max(0, input.shrimpEff ?? 0) * 0.0012 +
          Math.max(0, input.snailEff ?? 0) * 0.0016 +
          Math.max(0, input.gobyEff ?? 0) * 0.0014
      )
    : Math.min(0.012, input.shrimpCount * 0.0008 + input.snailCount * 0.0018);

  if (brightLight > 0.5 && input.no3 > 25) {
    const nutrientExcess = clamp((input.no3 - 25) / 30, 0.15, 1.0);
    const shadeFactor = Math.max(0.35, 1 - clamp(input.floatingPlantCover, 0, 0.85) * 0.65);
    const netGrowth = Math.max(0.002, 0.018 * nutrientExcess * shadeFactor - grazerSuppression * 0.35);
    greenWater = clamp(greenWater + netGrowth * dt, 0, 1);
    duckweedCover = clamp(duckweedCover + 0.011 * nutrientExcess * dt, 0, 1);
  } else if (input.no3 <= 25) {
    const clearGreen = (input.lighting === 'night' ? 0.004 : 0.001) + grazerSuppression;
    greenWater = clamp(greenWater - clearGreen * dt, 0, 1);
    if (input.no3 < 14) {
      duckweedCover = clamp(duckweedCover - 0.002 * dt, 0, 1);
    }
  }

  // 3. Planaria risk: rises when organic NH3 overload coincides with low dissolved O2; fire newts actively suppress it
  let planaria = clamp(c.planaria, 0, 1);
  const newtClear = Math.max(0, input.newtEff ?? 0) * 0.0035;
  if (input.nh3 > 0.35 && input.doMgL < 5.5) {
    const risk = clamp((input.nh3 - 0.35) * 0.6 + (5.5 - input.doMgL) * 0.25, 0.1, 1.0);
    planaria = clamp(planaria + (0.015 * risk - newtClear * 0.6) * dt, 0, 1);
  } else if (input.nh3 <= 0.18 && input.doMgL >= 6.5) {
    planaria = clamp(planaria - (0.02 + newtClear) * dt, 0, 1);
  } else if (newtClear > 0) {
    planaria = clamp(planaria - newtClear * dt, 0, 1);
  }

  // 4. Sanctuary Lock prevents fatal collapse ONLY — crises stay clearly visible until the player cleans them!
  if (input.sanctuaryLock) {
    whiteMold = Math.min(whiteMold, 0.78);
    greenWater = Math.min(greenWater, 0.78);
    duckweedCover = Math.min(duckweedCover, 0.85);
    planaria = Math.min(planaria, 0.48);
  }

  const nextCrises: MicroClimateCrises = {
    whiteMold,
    greenWater,
    duckweedCover,
    planaria,
  };

  // 5. Golden sweet-spot score (0..100)
  let score = 100;
  if (input.humidityPct < 65) score -= Math.min(20, (65 - input.humidityPct) * 0.8);
  else if (input.humidityPct > 90) score -= Math.min(18, (input.humidityPct - 90) * 1.8);

  if (input.tempC < 20) score -= Math.min(15, (20 - input.tempC) * 3);
  else if (input.tempC > 28) score -= Math.min(20, (input.tempC - 28) * 4);

  if (input.nh3 > 0.15) score -= Math.min(30, (input.nh3 - 0.15) * 35);
  if (input.no3 > 30) score -= Math.min(15, (input.no3 - 30) * 0.6);
  if (input.doMgL < 6.0) score -= Math.min(22, (6.0 - input.doMgL) * 8);

  score -= whiteMold * 20;
  score -= greenWater * 18;
  score -= planaria * 16;
  const sweetSpotScore = Math.round(clamp(score, 0, 100));

  // 6. F2 rare color-morph mutation unlocking under sustained golden sweet spot + active care momentum
  const existing = new Set<string>(input.unlockedMutations ?? []);
  const newlyUnlockedMutations: string[] = [];
  const streakReady = (input.sweetSpotStreakDays ?? 0) >= 2;
  const careGate = input.hasCareMomentum !== false;
  if (careGate && sweetSpotScore >= 82 && input.simDay >= 12 && streakReady) {
    if (!existing.has('shrimp_goldback') && input.simDay >= 12 && input.shrimpCount >= 4 && input.doMgL >= 7.8) {
      newlyUnlockedMutations.push('shrimp_goldback');
    }
    if (
      !existing.has('tetra_neon_glow') &&
      input.simDay >= 18 &&
      (input.tetraCount ?? 0) >= 6 &&
      input.doMgL >= 6.8 &&
      (input.lighting === 'night' || input.lighting === 'dusk')
    ) {
      newlyUnlockedMutations.push('tetra_neon_glow');
    }
    if (
      !existing.has('snail_ivory') &&
      input.simDay >= 24 &&
      input.snailCount >= 1 &&
      input.no3 <= 18 &&
      input.nh3 <= 0.08 &&
      input.doMgL >= 7.4 &&
      (input.tanninLevel ?? 0) >= 0.25
    ) {
      newlyUnlockedMutations.push('snail_ivory');
    }
    if (
      !existing.has('rotala_crimson') &&
      input.simDay >= 32 &&
      (input.rotalaCount === undefined || input.rotalaCount >= 1) &&
      input.lighting === 'day' &&
      input.nh3 <= 0.1 &&
      input.no3 <= 22
    ) {
      newlyUnlockedMutations.push('rotala_crimson');
    }
    if (
      !existing.has('frog_starlight') &&
      input.simDay >= 40 &&
      (input.frogCount === undefined || input.frogCount >= 1) &&
      (input.lighting === 'night' || (input.mossCoverage ?? 0) >= 0.5) &&
      input.humidityPct >= 75
    ) {
      newlyUnlockedMutations.push('frog_starlight');
    }
    if (
      !existing.has('shrimp_snow') &&
      input.simDay >= 48 &&
      input.shrimpCount >= 4 &&
      input.tempC <= 22.5 &&
      input.no3 <= 14 &&
      (input.tanninLevel ?? 0) <= 0.25
    ) {
      newlyUnlockedMutations.push('shrimp_snow');
    }
  }

  // 7. Concise Chinese warnings
  const warnings: string[] = [];
  if (input.humidityPct > 88 && !input.fanActive && !input.hasSpringtail) {
    warnings.push('湿度偏闷，建议长按起风降低白霉风险');
  } else if (whiteMold >= 0.35) {
    warnings.push('陆地已生白霉，请加强通风或补充白跳虫');
  }
  if ((brightLight > 0.5 && input.no3 > 25) || greenWater >= 0.35) {
    warnings.push('强光高肥易爆绿水，建议柔光或添虾螺');
  }
  if ((input.nh3 > 0.35 && input.doMgL < 5.5) || planaria >= 0.3) {
    warnings.push('氨氮偏高且溶氧不足，小心涡虫滋生');
  }
  if (input.tempC > 28.5) {
    warnings.push('水温偏高，注意通风降温防热胁迫');
  }

  return {
    nextCrises,
    sweetSpotScore,
    newlyUnlockedMutations,
    warnings,
  };
}
