import { describe, expect, it } from 'vitest';
import { stepMicroClimate, stepNitrateBalance, type MicroClimateInput } from '../src/engine/MicroClimateLoop';

function makeBaseInput(overrides: Partial<MicroClimateInput> = {}): MicroClimateInput {
  return {
    dtSec: 2.0,
    simDay: 10,
    humidityPct: 80,
    tempC: 24,
    nh3: 0.04,
    no3: 12,
    doMgL: 8.2,
    lighting: 'day',
    fanActive: false,
    hasSpringtail: true,
    shrimpCount: 6,
    snailCount: 2,
    floatingPlantCover: 0.25,
    woodBiofilm: 0.1,
    currentCrises: {
      whiteMold: 0.05,
      greenWater: 0.05,
      duckweedCover: 0.15,
      planaria: 0.0,
    },
    sanctuaryLock: false,
    ...overrides,
  };
}

describe('MicroClimateLoop crisis evolution & F2 mutations', () => {
  it('increases whiteMold under stagnant high humidity and clears it with springtails + fan', () => {
    const stagnant = stepMicroClimate(
      makeBaseInput({
        humidityPct: 95,
        fanActive: false,
        hasSpringtail: false,
        currentCrises: { whiteMold: 0.1, greenWater: 0, duckweedCover: 0.1, planaria: 0 },
      })
    );
    expect(stagnant.nextCrises.whiteMold).toBeGreaterThan(0.1);
    expect(stagnant.warnings.some((w) => w.indexOf('白霉') !== -1)).toBe(true);

    const ventilated = stepMicroClimate(
      makeBaseInput({
        humidityPct: 90,
        fanActive: true,
        hasSpringtail: true,
        currentCrises: { whiteMold: stagnant.nextCrises.whiteMold, greenWater: 0, duckweedCover: 0.1, planaria: 0 },
      })
    );
    expect(ventilated.nextCrises.whiteMold).toBeLessThan(stagnant.nextCrises.whiteMold);
  });

  it('allows clearly visible crises under sanctuaryLock while capping fatal extremes', () => {
    const locked = stepMicroClimate(
      makeBaseInput({
        sanctuaryLock: true,
        humidityPct: 99,
        hasSpringtail: false,
        nh3: 2.0,
        no3: 55,
        doMgL: 3.0,
        currentCrises: { whiteMold: 0.7, greenWater: 0.6, duckweedCover: 0.8, planaria: 0.5 },
      })
    );
    // Crises remain visibly unmissable (> visual render thresholds) rather than hidden at 0.12
    expect(locked.nextCrises.whiteMold).toBeGreaterThanOrEqual(0.5);
    expect(locked.nextCrises.whiteMold).toBeLessThanOrEqual(0.78);
    expect(locked.nextCrises.greenWater).toBeGreaterThanOrEqual(0.5);
    expect(locked.nextCrises.greenWater).toBeLessThanOrEqual(0.78);
    expect(locked.nextCrises.duckweedCover).toBeLessThanOrEqual(0.85);
    expect(locked.nextCrises.planaria).toBeGreaterThanOrEqual(0.2);
    expect(locked.nextCrises.planaria).toBeLessThanOrEqual(0.48);
  });

  it('unlocks F2 rare color-morph mutations when golden sweet-spot conditions are met', () => {
    const nightRes = stepMicroClimate(
      makeBaseInput({
        simDay: 42,
        sweetSpotStreakDays: 3,
        humidityPct: 82,
        tempC: 24,
        nh3: 0.02,
        no3: 10,
        doMgL: 8.4,
        lighting: 'night',
        shrimpCount: 6,
        tanninLevel: 0.45,
        mossCoverage: 0.6,
        unlockedMutations: ['shrimp_goldback'],
      })
    );
    expect(nightRes.sweetSpotScore).toBeGreaterThanOrEqual(82);
    expect(nightRes.newlyUnlockedMutations).not.toContain('shrimp_goldback');
    expect(nightRes.newlyUnlockedMutations).toContain('frog_starlight');

    const dayRes = stepMicroClimate(
      makeBaseInput({
        simDay: 42,
        sweetSpotStreakDays: 3,
        humidityPct: 82,
        tempC: 24,
        nh3: 0.02,
        no3: 10,
        doMgL: 8.4,
        lighting: 'day',
        shrimpCount: 6,
        mossCoverage: 0.6,
        unlockedMutations: ['shrimp_goldback'],
      })
    );
    expect(dayRes.newlyUnlockedMutations).toContain('rotala_crimson');
  });

  it('converges NO3 to an interior steady state and lets greenWater draw down excess nitrate', () => {
    let no3 = 8;
    for (let i = 0; i < 600; i++) {
      no3 = stepNitrateBalance(no3, {
        bioloadU: 6.0,
        floraBiomassU: 7.0,
        pruneVitality: 1.0,
        dtSec: 5,
      });
    }
    expect(no3).toBeGreaterThan(10);
    expect(no3).toBeLessThan(35);

    const withGreen = stepNitrateBalance(60, {
      bioloadU: 5.0,
      floraBiomassU: 4.0,
      pruneVitality: 1.0,
      greenWater: 0.8,
      dtSec: 10,
    });
    const withoutGreen = stepNitrateBalance(60, {
      bioloadU: 5.0,
      floraBiomassU: 4.0,
      pruneVitality: 1.0,
      greenWater: 0,
      dtSec: 10,
    });
    expect(withGreen).toBeLessThan(withoutGreen);
  });

  it('unlocks shrimp_snow in cool clear low-NO3 water and snail_ivory in warm tannin clean water', () => {
    const snowRes = stepMicroClimate(
      makeBaseInput({
        simDay: 50,
        sweetSpotStreakDays: 3,
        tempC: 21.5,
        no3: 10,
        tanninLevel: 0.12,
        shrimpCount: 6,
      })
    );
    expect(snowRes.newlyUnlockedMutations).toContain('shrimp_snow');

    const ivoryRes = stepMicroClimate(
      makeBaseInput({
        simDay: 26,
        sweetSpotStreakDays: 3,
        tempC: 24,
        no3: 12,
        nh3: 0.03,
        doMgL: 7.8,
        tanninLevel: 0.35,
        snailCount: 2,
      })
    );
    expect(ivoryRes.newlyUnlockedMutations).toContain('snail_ivory');
  });

  it('enforces explicit streak and species gates for frog_starlight and rotala_crimson', () => {
    const noStreak = stepMicroClimate(
      makeBaseInput({
        simDay: 42,
        humidityPct: 82,
        nh3: 0.02,
        no3: 10,
        doMgL: 8.4,
        lighting: 'night',
        tanninLevel: 0.45,
        mossCoverage: 0.6,
      })
    );
    expect(noStreak.newlyUnlockedMutations).toHaveLength(0);

    const missingSpecies = stepMicroClimate(
      makeBaseInput({
        simDay: 42,
        sweetSpotStreakDays: 3,
        humidityPct: 82,
        nh3: 0.02,
        no3: 10,
        doMgL: 8.4,
        lighting: 'night',
        tanninLevel: 0.45,
        mossCoverage: 0.6,
        frogCount: 0,
        rotalaCount: 0,
      })
    );
    expect(missingSpecies.newlyUnlockedMutations).not.toContain('frog_starlight');
    expect(missingSpecies.newlyUnlockedMutations).not.toContain('rotala_crimson');
  });
});
