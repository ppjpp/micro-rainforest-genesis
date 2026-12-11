import { describe, expect, it } from 'vitest';
import {
  WONDERS_CATALOG,
  createEmptyWonderEvalSnapshot,
  evaluateWonders,
  pickDailyWonderUnlock,
} from '../src/data/WondersCatalog';

describe('WondersCatalog 18 eco-wonders evaluation', () => {
  it('contains exactly 18 unique wonders from W01 to W18', () => {
    expect(WONDERS_CATALOG).toHaveLength(18);
    const ids = new Set(WONDERS_CATALOG.map((w) => w.id));
    expect(ids.size).toBe(18);
    for (let i = 1; i <= 18; i++) {
      const id = i < 10 ? `W0${i}` : `W${i}`;
      expect(ids.has(id)).toBe(true);
    }
  });

  it('triggers W01, W15 (day 52+), W16, W17, W18 accurately and deduplicates alreadyUnlocked', () => {
    const snap = createEmptyWonderEvalSnapshot();
    snap.simDay = 52;
    snap.tongueCatchCount = 6;
    snap.algaePct = 1;
    snap.fogPct = 1;
    snap.healthScore = 94;
    snap.genesisCompleted = true;
    snap.waterClarity = 0.94;
    snap.whiteMold = 0.01;
    snap.unlockedMutationsCount = 1;
    snap.cycledRecoveredFromCrisis = true;

    const initialAlready = ['W01', 'W02'];
    const res = evaluateWonders(snap, initialAlready);

    expect(initialAlready).toEqual(['W01', 'W02']);

    const newIds = res.newlyUnlocked.map((w) => w.id);
    expect(newIds).not.toContain('W01');
    expect(newIds).toContain('W15');
    expect(newIds).toContain('W16');
    expect(newIds).toContain('W17');
    expect(newIds).toContain('W18');

    expect(res.allUnlocked).toContain('W01');
    expect(res.allUnlocked).toContain('W02');
    expect(res.allUnlocked).toContain('W15');
    expect(res.completionPct).toBe(Math.round((res.allUnlocked.length / 18) * 100));
  });

  it('prevents Day-1/Day-2 bursts and staggers unlocks across early -> mid -> late tank days', () => {
    const base = createEmptyWonderEvalSnapshot();
    base.simDay = 1;
    base.genesisCompleted = true;
    base.waterClarity = 0.95;
    base.tanninLevel = 0.55;
    base.whiteMold = 0;
    base.algaePct = 1;
    base.fogPct = 1;
    base.healthScore = 95;
    base.shrimpGrazingCount = 24;
    base.snailCount = 2;
    base.morphoPerched = true;
    base.humidityPct = 84;
    base.flowIntensity = 1.5;
    base.dissolvedO2 = 8.8;
    base.oxygenBubbleCount = 24;
    base.plantBubbleCount = 20;
    base.mossCoverage = 0.82;
    base.playMossTended = true;
    base.trapSnapCount = 1;
    base.isopodRollCount = 1;

    // Day 1: zero wonders even with high stats
    expect(evaluateWonders(base, []).newlyUnlocked.map((w) => w.id)).toEqual([]);

    // Day 2: still zero without active participation thresholds (trap>=4, isopod>=5)
    expect(evaluateWonders({ ...base, simDay: 2 }, []).newlyUnlocked.map((w) => w.id)).toEqual([]);

    // Day 2 with active participation unlocks W02 & W10 only
    const day2Active = evaluateWonders({ ...base, simDay: 2, trapSnapCount: 4, isopodRollCount: 5 }, []).newlyUnlocked.map(
      (w) => w.id
    );
    expect(day2Active).toEqual(['W02', 'W10']);

    // Day 35 unlocks W12 & W16 mastery, while late 3-star W08 still waits for Day 44
    const day35Ids = evaluateWonders({ ...base, simDay: 35 }, []).newlyUnlocked.map((w) => w.id);
    expect(day35Ids).toContain('W12');
    expect(day35Ids).toContain('W16');
    expect(day35Ids).not.toContain('W08');

    // Day 44 unlocks epic 3-star W08
    const day44Ids = evaluateWonders({ ...base, simDay: 44 }, []).newlyUnlocked.map((w) => w.id);
    expect(day44Ids).toContain('W08');
  });

  it('distinguishes day vs night wonders (W03, W07, W08)', () => {
    const daySnap = createEmptyWonderEvalSnapshot();
    daySnap.simDay = 44;
    daySnap.isNight = false;
    daySnap.morphoPerched = true;
    daySnap.humidityPct = 84;
    daySnap.healthScore = 92;
    daySnap.mossCoverage = 0.65;
    daySnap.tetraCount = 10;
    daySnap.dissolvedO2 = 8.0;
    daySnap.waterClarity = 0.9;
    daySnap.biolumSporeActive = true;
    daySnap.fireflyCount = 14;

    const dayRes = evaluateWonders(daySnap, []);
    const dayNew = dayRes.newlyUnlocked.map((w) => w.id);
    expect(dayNew).toContain('W08');
    expect(dayNew).not.toContain('W03');
    expect(dayNew).not.toContain('W07');

    const nightSnap = { ...daySnap, isNight: true };
    const nightRes = evaluateWonders(nightSnap, []);
    const nightNew = nightRes.newlyUnlocked.map((w) => w.id);
    expect(nightNew).toContain('W03');
    expect(nightNew).toContain('W07');
    expect(nightNew).not.toContain('W08');
  });

  it('enforces max 1 wonder per simDay, 45s opening grace, and cutscene only for 3-star wonders', () => {
    const w01 = WONDERS_CATALOG.find((w) => w.id === 'W01')!; // rarity 2
    const w08 = WONDERS_CATALOG.find((w) => w.id === 'W08')!; // rarity 3

    // Blocked during 45s opening grace
    expect(
      pickDailyWonderUnlock({
        candidates: [w01, w08],
        simDay: 2,
        lastUnlockedSimDay: 0,
        playElapsedSec: 20,
      }).picked
    ).toBeNull();

    // After grace, picks highest-rarity (3-star) with cutscene
    const epicPick = pickDailyWonderUnlock({
      candidates: [w01, w08],
      simDay: 2.3,
      lastUnlockedSimDay: 1,
      playElapsedSec: 50,
    });
    expect(epicPick.picked?.id).toBe('W08');
    expect(epicPick.useCutscene).toBe(true);

    // Blocked for the rest of the same simDay (max 1 per day)
    expect(
      pickDailyWonderUnlock({
        candidates: [w01],
        simDay: 2.8,
        lastUnlockedSimDay: 2,
        playElapsedSec: 120,
      }).picked
    ).toBeNull();

    // Next simDay allows 2-star wonder quietly without cutscene
    const quietPick = pickDailyWonderUnlock({
      candidates: [w01],
      simDay: 3.1,
      lastUnlockedSimDay: 2,
      playElapsedSec: 200,
    });
    expect(quietPick.picked?.id).toBe('W01');
    expect(quietPick.useCutscene).toBe(false);
  });
});
