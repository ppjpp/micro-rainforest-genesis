import { describe, it, expect } from 'vitest';
import {
  diagnoseEcologyCausal,
  getDailyMicroWishes,
  type DailyWishInput,
} from '../src/data/DailyWishGuide';

function makeWishInput(overrides?: Partial<DailyWishInput>): DailyWishInput {
  return {
    simDay: 5,
    stemCount: 8,
    humidityPct: 76,
    waterTempC: 24,
    lighting: 'day',
    algaePct: 10,
    fogPct: 8,
    hasOrchid: false,
    hasBromeliad: false,
    tadpoleCount: 0,
    glassFrogVisible: false,
    wondersUnlockedCount: 2,
    ...overrides,
  };
}

describe('DailyWishGuide', () => {
  it('prioritizes nocturnal glass frog, orchid butterfly, and dense pruning wishes', () => {
    const nightWish = getDailyMicroWishes(
      makeWishInput({
        lighting: 'night',
        humidityPct: 86,
        fogPct: 10,
        algaePct: 12,
        glassFrogVisible: false,
      })
    );
    expect(nightWish[0].id).toBe('night_glass_frog');
    expect(nightWish[0].targetTool).toBe('observe');
    expect(nightWish[0].hint).toContain('玻璃蛙');

    const dayOrchidPrune = getDailyMicroWishes(
      makeWishInput({
        lighting: 'day',
        hasOrchid: true,
        stemCount: 16,
        floraAgeDays: 7,
        pruneVitality: 0.55,
      })
    );
    expect(dayOrchidPrune).toHaveLength(2);
    expect(dayOrchidPrune[0].id).toBe('day_orchid_morpho');
    expect(dayOrchidPrune[1].id).toBe('dense_stems_prune');
    expect(dayOrchidPrune[1].targetTool).toBe('prune');

    const freshlyPruned = getDailyMicroWishes(
      makeWishInput({
        lighting: 'day',
        stemCount: 18,
        floraAgeDays: 1.5,
        pruneVitality: 1.0,
      })
    );
    expect(freshlyPruned.some((w) => w.id === 'dense_stems_prune')).toBe(false);

    const fallback = getDailyMicroWishes(makeWishInput());
    expect(fallback).toHaveLength(1);
    expect(fallback[0].id).toBe('calm_daily_interaction');
  });

  it('returns plain 3-part causal diagnosis for imbalances and null when healthy', () => {
    expect(
      diagnoseEcologyCausal({
        greenWater: 0.1,
        whiteMold: 0.05,
        algaePct: 12,
        fogPct: 5,
        humidityPct: 76,
        dissolvedO2: 7.4,
        nh3: 0.02,
        nitrite: 0.01,
      })
    ).toBeNull();

    const green = diagnoseEcologyCausal({ greenWater: 0.5 });
    expect(green).not.toBeNull();
    expect(green?.phenomenon).toBe('水色略微发绿');
    expect(green?.suggestedTool).toBe('plant');
    expect(green?.cause).not.toContain('NH3');
    expect(green?.cause).not.toContain('NO3');

    const mold = diagnoseEcologyCausal({ whiteMold: 0.4 });
    expect(mold?.severity).toBe('warn');
    expect(mold?.suggestedTool).toBe('control_center');

    const lowO2 = diagnoseEcologyCausal({ dissolvedO2: 3.8 });
    expect(lowO2?.severity).toBe('warn');
    expect(lowO2?.cause).not.toContain('DO');

    const toxic = diagnoseEcologyCausal({ nh3: 0.55 });
    expect(toxic?.severity).toBe('warn');
    expect(toxic?.suggestedTool).toBe('care');
    expect(toxic?.phenomenon).not.toContain('NH3');

    const dry = diagnoseEcologyCausal({ humidityPct: 48 });
    expect(dry?.severity).toBe('info');
    expect(dry?.suggestedTool).toBe('care');
  });
});
