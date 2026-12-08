import { describe, expect, it } from 'vitest';
import {
  createCarryingCapacityState,
  stepCarryingCapacity,
} from '../src/engine/CarryingCapacity';
import { stepMicroClimate, type MicroClimateCrises } from '../src/engine/MicroClimateLoop';
import {
  createInitialMicroEventState,
  resolveActiveMicroEvent,
  stepMicroEvents,
} from '../src/engine/MicroEventEngine';
import { computeOfflineGrowthReport } from '../src/engine/OfflineGrowthEngine';

interface SimResult {
  totalCasualties: number;
  activeEventId: string | null;
  minHealthScore: number;
  endHealthScore: number;
  peakGreenWater: number;
  peakWhiteMold: number;
  peakPlanaria: number;
  endGreenWater: number;
  endWhiteMold: number;
  endDo: number;
  unlockedMutations: string[];
  protectedTriggered: boolean;
}

function runMultiDaySimulation(opts: {
  days: number;
  sanctuaryLock: boolean;
  activeCare: boolean;
  rescueAfterDay?: number;
}): SimResult {
  const SEC_PER_DAY = 180;
  const DT = 5;
  let capState = createCarryingCapacityState(6.2, 8.2);
  let evState = createInitialMicroEventState(3.0);
  let crises: MicroClimateCrises = {
    whiteMold: 0.02,
    greenWater: 0.02,
    duckweedCover: 0.1,
    planaria: 0,
  };
  let nh3 = 0.03;
  let no3 = 16;
  let humidityPct = 82;
  let healthScore = 90;
  let minHealthScore = 90;
  let peakGreenWater = 0;
  let peakWhiteMold = 0;
  let peakPlanaria = 0;
  let protectedTriggered = false;
  const unlockedMutations: string[] = [];

  const totalSteps = Math.round((opts.days * SEC_PER_DAY) / DT);
  for (let step = 0; step < totalSteps; step++) {
    const simDay = 1 + (step * DT) / SEC_PER_DAY;
    const dayPhase = (step * DT) % SEC_PER_DAY;
    const isNight = dayPhase >= SEC_PER_DAY * 0.65;
    const lighting = isNight ? 'night' : 'day';
    const rescuing = opts.rescueAfterDay !== undefined && simDay >= opts.rescueAfterDay;
    const caring = opts.activeCare || rescuing;

    // 1. Micro-events step
    const evRes = stepMicroEvents(
      evState,
      {
        simDay,
        isProtected: capState.protected,
        isOverloaded: capState.overloaded,
        isNight,
        hasDriftwood: true,
      },
      DT
    );
    evState = evRes.nextState;

    if (caring && evState.active) {
      evState = resolveActiveMicroEvent(evState, simDay).nextState;
    }

    // Apply lingering event effects
    humidityPct = Math.max(40, Math.min(99, humidityPct + evRes.effects.humidityDeltaPerSec * DT));
    crises.duckweedCover = Math.min(1, crises.duckweedCover + evRes.effects.duckweedDeltaPerSec * DT);
    crises.greenWater = Math.min(1, crises.greenWater + evRes.effects.greenWaterDeltaPerSec * DT);
    crises.whiteMold = Math.min(1, crises.whiteMold + evRes.effects.whiteMoldDeltaPerSec * DT);

    // Active care / rescue player actions (periodic water change, trim, mist, ventilate)
    if (caring) {
      if (step % 6 === 0) {
        nh3 = Math.max(0.02, nh3 * 0.65);
        no3 = Math.max(8, no3 * 0.72);
        crises.greenWater = Math.max(0, crises.greenWater - 0.14);
        crises.whiteMold = Math.max(0, crises.whiteMold - 0.14);
        crises.duckweedCover = Math.max(0.08, crises.duckweedCover - 0.2);
        crises.planaria = Math.max(0, crises.planaria - 0.12);
      }
      humidityPct = 80;
    } else {
      // Neglect: stagnant humidity drifts up in sealed tank, nutrients creep up under poor flow
      if (!evState.active || evState.active.id !== 'mister_nozzle_clog') {
        humidityPct = Math.min(95, humidityPct + 0.04 * DT);
      }
      if (evRes.effects.flowMultiplier < 0.5) {
        no3 = Math.min(55, no3 + 0.08 * DT);
      }
    }

    // 2. Carrying capacity & DO step
    const capRes = stepCarryingCapacity(
      capState,
      {
        tempC: 24 + evRes.effects.tempDeltaC,
        flowIntensity: (caring ? 1.25 : 0.85) * evRes.effects.flowMultiplier,
        duckweedCover: crises.duckweedCover,
        lightFactor: isNight ? 0.05 : 1.0,
        floraBiomassU: caring ? 20 : 12,
        bioMaturity: 0.9,
        mediaBioBonus: 0.3,
        anaerobicRatio: 0,
        hasSpringtail: caring,
        diurnalLoad: 2.8,
        nocturnalLoad: 2.4,
        ammonia: nh3,
        greenWater: crises.greenWater,
        whiteMold: crises.whiteMold,
        planaria: crises.planaria,
        healthScore,
        sanctuaryLock: opts.sanctuaryLock,
      },
      DT
    );
    capState = capRes.nextState;
    if (capState.protected) protectedTriggered = true;
    nh3 = Math.max(0, nh3 + capRes.nh3Delta);
    no3 = Math.max(5, Math.min(65, no3 + capRes.no3Delta));
    crises.greenWater = Math.max(0, Math.min(1, crises.greenWater + capRes.greenWaterDelta));
    crises.whiteMold = Math.max(0, Math.min(1, crises.whiteMold + capRes.whiteMoldDelta));

    // 3. Micro-climate crises & sweet-spot score
    const microRes = stepMicroClimate({
      dtSec: DT,
      simDay,
      humidityPct,
      tempC: 24 + evRes.effects.tempDeltaC,
      nh3,
      no3,
      doMgL: capState.dissolvedO2,
      lighting,
      fanActive: caring,
      hasSpringtail: caring,
      shrimpCount: caring ? 6 : 2,
      snailCount: caring ? 2 : 1,
      floatingPlantCover: crises.duckweedCover,
      woodBiofilm: 0.1,
      currentCrises: crises,
      sanctuaryLock: opts.sanctuaryLock,
      tanninLevel: 0.4,
      mossCoverage: 0.6,
      sweetSpotStreakDays: caring && simDay >= 7 ? 3 : 0,
      unlockedMutations,
    });
    crises = microRes.nextCrises;
    healthScore = microRes.sweetSpotScore;
    if (healthScore < minHealthScore) minHealthScore = healthScore;
    if (crises.greenWater > peakGreenWater) peakGreenWater = crises.greenWater;
    if (crises.whiteMold > peakWhiteMold) peakWhiteMold = crises.whiteMold;
    if (crises.planaria > peakPlanaria) peakPlanaria = crises.planaria;
    for (const mut of microRes.newlyUnlockedMutations) {
      if (unlockedMutations.indexOf(mut) === -1) unlockedMutations.push(mut);
    }
  }

  return {
    totalCasualties: capState.totalCasualties,
    activeEventId: evState.active ? evState.active.id : null,
    minHealthScore,
    endHealthScore: healthScore,
    peakGreenWater,
    peakWhiteMold,
    peakPlanaria,
    endGreenWater: crises.greenWater,
    endWhiteMold: crises.whiteMold,
    endDo: capState.dissolvedO2,
    unlockedMutations,
    protectedTriggered,
  };
}

describe('v0.5.9 Automated 30-Day Ecological Self-Test Acceptance Suite', () => {
  it('Acceptance 1: 30-day total neglect under Sanctuary Lock causes 0 deaths yet visibly degrades the tank & never self-clears clogs', () => {
    const res = runMultiDaySimulation({ days: 30, sanctuaryLock: true, activeCare: false });
    expect(res.totalCasualties).toBe(0);
    expect(res.activeEventId).toBe('pump_intake_clog');
    expect(res.endGreenWater).toBeGreaterThanOrEqual(0.4);
    expect(res.endWhiteMold).toBeGreaterThanOrEqual(0.35);
    expect(res.endHealthScore).toBeLessThan(65);
    expect(res.unlockedMutations).toHaveLength(0);
  });

  it('Acceptance 2: 30-day total neglect in Real Challenge mode triggers real casualties with anti-wipeout grace', () => {
    const res = runMultiDaySimulation({ days: 30, sanctuaryLock: false, activeCare: false });
    expect(res.totalCasualties).toBeGreaterThanOrEqual(1);
    expect(res.protectedTriggered).toBe(true);
    expect(res.endHealthScore).toBeLessThan(60);
  });

  it('Acceptance 3: 20-day neglected tank is 100% recoverable within 5 days of active rescue (no soft-lock)', () => {
    const res = runMultiDaySimulation({
      days: 25,
      sanctuaryLock: true,
      activeCare: false,
      rescueAfterDay: 20,
    });
    expect(res.totalCasualties).toBe(0);
    expect(res.activeEventId).toBeNull();
    expect(res.endGreenWater).toBeLessThan(0.15);
    expect(res.endWhiteMold).toBeLessThan(0.15);
    expect(res.endDo).toBeGreaterThanOrEqual(7.0);
    expect(res.endHealthScore).toBeGreaterThanOrEqual(82);
  });

  it('Acceptance 4: 30-day active care stays crystal-clear & unlocks mutations, while 48h offline report honestly flags unresolved crises', () => {
    const cared = runMultiDaySimulation({ days: 30, sanctuaryLock: true, activeCare: true });
    expect(cared.totalCasualties).toBe(0);
    expect(cared.endHealthScore).toBeGreaterThanOrEqual(85);
    expect(cared.unlockedMutations.length).toBeGreaterThanOrEqual(1);

    const now = 1_700_000_000_000;
    const report = computeOfflineGrowthReport(now - 48 * 3600 * 1000, now, {
      tankName: '测试雨林缸',
      simDay: 15,
      humidityPct: 72,
      weather: 'morning_mist',
      presentSpecies: ['cobalt_dart', 'tetra'],
      sanctuaryLock: true,
      activeEventTitle: '水泵进水口残叶堵塞',
      healthScore: 48,
    });
    expect(report).not.toBeNull();
    expect(report?.journalNotes.join(' ')).toContain('水泵进水口残叶堵塞');
    expect(report?.recommendedAction).toContain('水泵进水口残叶堵塞');
  });

  it('Acceptance 5: Neglect crisis peaks strictly exceed HD2DRenderer visual rendering thresholds (no invisible penalties)', () => {
    const res = runMultiDaySimulation({ days: 30, sanctuaryLock: true, activeCare: false });
    // HD2DRenderer renders whiteMold > 0.08, greenWater visible > 0.15, planaria > 0.16
    expect(res.peakWhiteMold).toBeGreaterThan(0.35);
    expect(res.peakGreenWater).toBeGreaterThan(0.4);
    expect(res.peakPlanaria).toBeGreaterThan(0.16);
  });
});
