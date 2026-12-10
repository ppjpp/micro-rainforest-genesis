import { describe, expect, it } from 'vitest';
import {
  ECO_DAY_SEC,
  HUNGRY_ROLE_EFFICIENCY,
  HUNGRY_SPEED_MULTIPLIER,
  SATIETY_OFFLINE_FLOOR,
  SATIETY_SELF_SUSTAIN_FLOOR,
  applyOfflineSatietyDecay,
  computeDiminishingWeight,
  computeSpeciesRoles,
  createSpeciesEcologyState,
  feedSpeciesSatiety,
  getSpeciesRoleInfo,
  getSpeciesSatiety,
  getSpeciesSpeedMultiplier,
  stepSpeciesEcology,
} from '../src/engine/SpeciesEcology';
import { stepNitrateBalance } from '../src/engine/MicroClimateLoop';

describe('SpeciesEcology diminishing returns & roles', () => {
  it('computes diminishing weight E(n) and caps at 3.0', () => {
    expect(computeDiminishingWeight(0)).toBe(0);
    expect(computeDiminishingWeight(1)).toBe(1.0);
    expect(computeDiminishingWeight(2)).toBe(1.8);
    expect(computeDiminishingWeight(3)).toBe(2.35);
    expect(computeDiminishingWeight(4)).toBe(2.65);
    expect(computeDiminishingWeight(5)).toBe(2.8);
    expect(computeDiminishingWeight(10)).toBe(3.0);
  });

  it('scales role efficiency and movement speed down when hungry', () => {
    const state = createSpeciesEcologyState(['tetra', 'vampire_crab', 'shrimp'], 20);
    const roles = computeSpeciesRoles(state, { tetra: 2, vampire_crab: 1, shrimp: 2 });
    expect(roles.hasHungrySpecies).toBe(true);
    expect(roles.tetraEff).toBeCloseTo(1.8 * HUNGRY_ROLE_EFFICIENCY, 3);
    expect(roles.crabEff).toBeCloseTo(1.0 * HUNGRY_ROLE_EFFICIENCY, 3);
    expect(getSpeciesSpeedMultiplier(state, 'tetra')).toBe(HUNGRY_SPEED_MULTIPLIER);

    const fed = feedSpeciesSatiety(state, 'tetra', 'pellet');
    expect(getSpeciesSatiety(fed, 'tetra')).toBeGreaterThanOrEqual(50);
    expect(getSpeciesSpeedMultiplier(fed, 'tetra')).toBe(1.0);
  });

  it('keeps self-sustaining species >= 40 when natural forage exists, while feed-required decay to 0', () => {
    let state = createSpeciesEcologyState(['shrimp', 'snail', 'stiphodon_goby', 'tetra', 'cobalt_frog'], 50);
    for (let i = 0; i < 60; i++) {
      state = stepSpeciesEcology(
        state,
        {
          counts: { shrimp: 2, snail: 1, stiphodon_goby: 1, tetra: 2, cobalt_frog: 1 },
          algaePct: 14,
          greenWater: 0.08,
          decayingPellets: 0,
          sanctuaryLock: true,
        },
        10
      ).nextState;
    }
    expect(getSpeciesSatiety(state, 'shrimp')).toBeGreaterThanOrEqual(SATIETY_SELF_SUSTAIN_FLOOR);
    expect(getSpeciesSatiety(state, 'snail')).toBeGreaterThanOrEqual(SATIETY_SELF_SUSTAIN_FLOOR);
    expect(getSpeciesSatiety(state, 'stiphodon_goby')).toBeGreaterThanOrEqual(SATIETY_SELF_SUSTAIN_FLOOR);
    expect(getSpeciesSatiety(state, 'tetra')).toBeLessThan(10);
    expect(getSpeciesSatiety(state, 'cobalt_frog')).toBeLessThan(10);
  });

  it('never causes starvation casualty in sanctuary mode, but triggers one after 1 eco-day at 0 in challenge mode', () => {
    let state = createSpeciesEcologyState(['tetra'], 0);
    for (let i = 0; i < 25; i++) {
      const res = stepSpeciesEcology(
        state,
        {
          counts: { tetra: 3 },
          algaePct: 0,
          greenWater: 0,
          decayingPellets: 0,
          sanctuaryLock: true,
        },
        10
      );
      state = res.nextState;
      expect(res.starvedSpeciesId).toBeNull();
    }

    let starved: string | null = null;
    for (let i = 0; i < Math.ceil(ECO_DAY_SEC / 10) + 1; i++) {
      const res = stepSpeciesEcology(
        state,
        {
          counts: { tetra: 3 },
          algaePct: 0,
          greenWater: 0,
          decayingPellets: 0,
          sanctuaryLock: false,
        },
        10
      );
      state = res.nextState;
      if (res.starvedSpeciesId) {
        starved = res.starvedSpeciesId;
        break;
      }
    }
    expect(starved).toBe('tetra');
    expect(state.totalStarvationCasualties).toBe(1);
  });

  it('clamps offline satiety decay at floor 30 and returns role info', () => {
    const state = createSpeciesEcologyState(['tetra', 'fire_newt'], 80);
    const after = applyOfflineSatietyDecay(state, 10);
    expect(getSpeciesSatiety(after, 'tetra')).toBe(SATIETY_OFFLINE_FLOOR);
    expect(getSpeciesSatiety(after, 'fire_newt')).toBe(SATIETY_OFFLINE_FLOOR);
    expect(getSpeciesRoleInfo('vampire_crab').isFeedRequired).toBe(true);
    expect(getSpeciesRoleInfo('shrimp').isFeedRequired).toBe(false);
  });
});

describe('Stateful nitrate balance', () => {
  it('accumulates NO3 when bioload + detritus exceed flora uptake, and drops when flora is lush & vigorous', () => {
    let no3 = 10;
    for (let i = 0; i < 60; i++) {
      no3 = stepNitrateBalance(no3, {
        bioloadU: 8,
        floraBiomassU: 1.0,
        pruneVitality: 0.6,
        detritusNo3PerSec: 0.04,
        dtSec: 1,
      });
    }
    expect(no3).toBeGreaterThan(13);

    const highNo3 = no3;
    for (let i = 0; i < 60; i++) {
      no3 = stepNitrateBalance(no3, {
        bioloadU: 1,
        floraBiomassU: 12,
        pruneVitality: 1.0,
        detritusNo3PerSec: 0,
        dtSec: 1,
      });
    }
    expect(no3).toBeLessThan(highNo3);
  });
});
