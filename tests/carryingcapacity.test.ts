import { describe, expect, it } from 'vitest';
import {
  applySanctuaryModeSwitch,
  canIntroduceFauna,
  computeDoSat,
  computeFloraBiomassU,
  createCarryingCapacityState,
  splitFaunaLoad,
  splitFaunaLoadByCounts,
  stepCarryingCapacity,
  type CarryingCapacityInput,
  type CarryingCapacityState,
} from '../src/engine/CarryingCapacity';

function makeInput(overrides: Partial<CarryingCapacityInput> = {}): CarryingCapacityInput {
  return {
    tempC: 24,
    flowIntensity: 1.0,
    duckweedCover: 0.12,
    lightFactor: 1.0,
    floraBiomassU: 20,
    bioMaturity: 0.9,
    mediaBioBonus: 0.4,
    anaerobicRatio: 0,
    hasSpringtail: true,
    diurnalLoad: 4.0,
    nocturnalLoad: 3.5,
    ammonia: 0.02,
    greenWater: 0,
    whiteMold: 0,
    planaria: 0,
    healthScore: 92,
    sanctuaryLock: true,
    ...overrides,
  };
}

describe('CarryingCapacity dynamic closed-loop & emergency protection', () => {
  it('computes monotonically decreasing DO saturation across 16C to 32C', () => {
    const do16 = computeDoSat(16);
    const do24 = computeDoSat(24);
    const do32 = computeDoSat(32);
    expect(do16).toBeGreaterThan(do24);
    expect(do24).toBeGreaterThan(do32);
    expect(do32).toBeGreaterThanOrEqual(7.0);
  });

  it('keeps a healthy waterfall tank zero-overload across day/night cycles and light pruning', () => {
    let state = createCarryingCapacityState(7.6, 8.5);
    let nh3 = 0.02;
    let overloadedTicks = 0;

    for (let sec = 1; sec <= 400; sec++) {
      const isDay = sec % 200 < 100;
      const uFlora = sec >= 220 && sec < 280 ? 14 : 20;
      const res = stepCarryingCapacity(
        state,
        makeInput({
          lightFactor: isDay ? 1 : 0,
          floraBiomassU: uFlora,
          diurnalLoad: 3.0,
          nocturnalLoad: 2.5,
          ammonia: nh3,
        }),
        1
      );
      state = res.nextState;
      nh3 = Math.max(0, nh3 + res.nh3Delta);
      if (state.overloaded) overloadedTicks++;
    }

    expect(overloadedTicks).toBe(0);
    expect(state.dissolvedO2).toBeGreaterThan(6.5);
    expect(state.protected).toBe(false);
  });

  it('triggers nocturnal hypoxia/overload in still water with dense plants and recovers with waterfall', () => {
    let state = createCarryingCapacityState(8.8, 8.6);
    for (let sec = 1; sec <= 220; sec++) {
      const res = stepCarryingCapacity(
        state,
        makeInput({
          flowIntensity: 0.35,
          duckweedCover: 0.3,
          lightFactor: 0,
          floraBiomassU: 26,
          diurnalLoad: 4.0,
          nocturnalLoad: 3.5,
        }),
        1
      );
      state = res.nextState;
    }
    expect(state.dissolvedO2).toBeLessThan(5.0);
    expect(state.overloaded).toBe(true);

    for (let sec = 1; sec <= 180; sec++) {
      const res = stepCarryingCapacity(
        state,
        makeInput({
          flowIntensity: 1.5,
          duckweedCover: 0.1,
          lightFactor: 0,
          floraBiomassU: 26,
          diurnalLoad: 4.0,
          nocturnalLoad: 3.5,
        }),
        1
      );
      state = res.nextState;
    }
    expect(state.dissolvedO2).toBeGreaterThan(7.0);
    expect(state.overloaded).toBe(false);
  });

  it('auto-triggers sanctuary life-preservation on danger without auto-cleaning green water or white mold', () => {
    let state = createCarryingCapacityState(4.5, 3.7);
    let nh3 = 0.85;
    let green = 0.6;
    let mold = 0.5;

    for (let sec = 1; sec <= 180; sec++) {
      const uFlora = sec >= 60 ? 4 : 16; // Player panics and over-prunes
      const res = stepCarryingCapacity(
        state,
        makeInput({
          flowIntensity: 0.35,
          floraBiomassU: uFlora,
          diurnalLoad: 4.5,
          nocturnalLoad: 4.0,
          ammonia: nh3,
          greenWater: green,
          whiteMold: mold,
          healthScore: 42,
          sanctuaryLock: true,
        }),
        1
      );
      state = res.nextState;
      nh3 = Math.max(0, nh3 + res.nh3Delta);
      green = Math.max(0, green + res.greenWaterDelta);
      mold = Math.max(0, mold + res.whiteMoldDelta);
    }

    expect(state.protected).toBe(true);
    expect(state.protectionSource).toBe('sanctuary');
    expect(state.totalCasualties).toBe(0);
    expect(state.dissolvedO2).toBeGreaterThanOrEqual(3.8);
    // Sanctuary preserves life ONLY — it must NOT magically clean green water or white mold!
    expect(green).toBeGreaterThanOrEqual(0.6);
    expect(mold).toBeGreaterThanOrEqual(0.5);
  });

  it('triggers 1 casualty + 180s grace in Real Challenge mode and expires if player never rescues', () => {
    let state = createCarryingCapacityState(4.8, 3.7);
    let nh3 = 0.85;
    let diurnal = 4.5;
    let graceSawRelease = false;

    for (let sec = 1; sec <= 260; sec++) {
      const res = stepCarryingCapacity(
        state,
        makeInput({
          flowIntensity: 0.35,
          duckweedCover: 0.4,
          lightFactor: 0,
          floraBiomassU: 24,
          diurnalLoad: diurnal,
          nocturnalLoad: 4.0,
          ammonia: nh3,
          greenWater: 0.5,
          healthScore: 40,
          sanctuaryLock: false,
        }),
        1
      );
      state = res.nextState;
      nh3 = Math.max(0, nh3 + res.nh3Delta);
      if (res.casualtyTriggered) {
        diurnal = Math.max(1, diurnal - 1);
      }
      if (res.protectionJustEnded) {
        graceSawRelease = true;
      }
    }

    expect(state.totalCasualties).toBe(1);
    expect(graceSawRelease).toBe(true);
    expect(state.protected).toBe(false);
  });

  it('strips sanctuary-granted protection when switching from Sanctuary to Real Challenge mode', () => {
    let state = createCarryingCapacityState(5.0, 3.7);
    const res = stepCarryingCapacity(
      state,
      makeInput({ ammonia: 0.85, healthScore: 40, sanctuaryLock: true }),
      1
    );
    state = res.nextState;
    expect(state.protected).toBe(true);
    expect(state.protectionSource).toBe('sanctuary');

    const switched = applySanctuaryModeSwitch(state, false);
    expect(switched.protected).toBe(false);
    expect(switched.protectionSource).toBeNull();
  });

  it('gates fauna introduction by live remaining capacity and splits diurnal/nocturnal loads', () => {
    const split = splitFaunaLoad(['tetra', 'cobalt_frog', 'shrimp', 'vampire_crab']);
    expect(split.diurnalLoad).toBe(2.5);
    expect(split.nocturnalLoad).toBe(1.5);
    expect(split.totalLoad).toBe(4.0);

    const state = createCarryingCapacityState(5.0, 8.2);
    expect(canIntroduceFauna(state, 4.0, 1.0, true).ok).toBe(true);
    expect(canIntroduceFauna(state, 4.0, 1.5, true).ok).toBe(false);

    const biomass = computeFloraBiomassU({
      stems: [
        { species: 'rotala', segments: 12, maxSegments: 12 },
        { species: 'vallisneria', segments: 12, maxSegments: 12 },
      ],
      duckweedCover: 0.1,
      mossCoverage: 0.7,
      epiphyteCount: 3,
    });
    expect(biomass).toBeGreaterThan(4);
  });

  it('accommodates all 9 species (9.0 U) in a mature planted tank without false overload', () => {
    const allNine = [
      'shrimp',
      'snail',
      'tetra',
      'vampire_crab',
      'stiphodon_goby',
      'glow_limpet',
      'cobalt_frog',
      'golden_frog',
      'fire_newt',
    ];
    const split = splitFaunaLoad(allNine);
    expect(split.totalLoad).toBe(9.0);

    let state = createCarryingCapacityState(9.0, 8.0);
    for (let sec = 1; sec <= 240; sec++) {
      const res = stepCarryingCapacity(
        state,
        makeInput({
          floraBiomassU: 12,
          bioMaturity: 0.95,
          mediaBioBonus: 0.3,
          hasSpringtail: true,
          diurnalLoad: split.diurnalLoad,
          nocturnalLoad: split.nocturnalLoad,
        }),
        1
      );
      state = res.nextState;
    }

    expect(state.carryingCapacity).toBeGreaterThan(9.5);
    expect(state.overloaded).toBe(false);
    expect(canIntroduceFauna(state, 7.5, 1.5, true).ok).toBe(true);
  });

  it('returns low-DO hint when dissolvedO2 < 5.0 and allows valid additions when loadRatio > 0.9 but capacity fits', () => {
    const lowDoState = {
      ...createCarryingCapacityState(7.5, 4.6),
      overloaded: true,
    };
    const lowDoChk = canIntroduceFauna(lowDoState, 2.0, 0.5, true);
    expect(lowDoChk.ok).toBe(false);
    expect(lowDoChk.reason).toContain('溶氧');

    const tightFitState = {
      ...createCarryingCapacityState(7.1, 7.8),
      loadRatio: 0.92,
      overloaded: false,
    };
    expect(canIntroduceFauna(tightFitState, 6.5, 0.5, true).ok).toBe(true);
  });

  it('scales bioload by individual counts so breeding adds load and casualties relieve load', () => {
    const base = splitFaunaLoadByCounts({ shrimp: 6, tetra: 10 });
    expect(base.totalLoad).toBe(1.5);

    const bred = splitFaunaLoadByCounts({ shrimp: 14, tetra: 10 });
    expect(bred.totalLoad).toBeGreaterThan(1.8);

    const afterCasualty = splitFaunaLoadByCounts({ shrimp: 6, tetra: 9 });
    expect(afterCasualty.totalLoad).toBeLessThan(1.5);
  });

  it('allows biofilter nitrification to clear NH3 from 1.2 and auto-unlock protection once overload subsides', () => {
    let state: CarryingCapacityState = {
      ...createCarryingCapacityState(8.5, 7.2),
      overloaded: true,
      protected: true,
      protectionSource: 'sanctuary',
    };
    let nh3 = 1.2;
    let unlocked = false;
    for (let sec = 1; sec <= 150; sec++) {
      const res = stepCarryingCapacity(
        state,
        makeInput({
          diurnalLoad: 2.5,
          nocturnalLoad: 2.0,
          bioMaturity: 0.9,
          ammonia: nh3,
        }),
        1
      );
      state = res.nextState;
      nh3 = Math.max(0, nh3 + res.nh3Delta);
      if (res.protectionJustEnded) unlocked = true;
    }
    expect(nh3).toBeLessThanOrEqual(0.25);
    expect(unlocked).toBe(true);
    expect(state.protected).toBe(false);
  });
});
