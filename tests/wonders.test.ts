import { describe, expect, it } from 'vitest';
import {
  WONDERS_CATALOG,
  createEmptyWonderEvalSnapshot,
  evaluateWonders,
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

  it('triggers W01, W15 (day 7+), W16, W17, W18 accurately and deduplicates alreadyUnlocked', () => {
    const snap = createEmptyWonderEvalSnapshot();
    snap.simDay = 7;
    snap.tongueCatchCount = 1;
    snap.algaePct = 1;
    snap.fogPct = 1;
    snap.healthScore = 94;
    snap.genesisCompleted = true;
    snap.waterClarity = 0.94;
    snap.whiteMold = 0.02;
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

  it('prevents Day-1 instant freebies for W04, W05, W09, W12, W15 while allowing W16', () => {
    const day1 = createEmptyWonderEvalSnapshot();
    day1.simDay = 1;
    day1.genesisCompleted = true;
    day1.waterClarity = 0.95;
    day1.whiteMold = 0;
    day1.algaePct = 0;
    day1.fogPct = 0;
    day1.healthScore = 95;
    day1.shrimpGrazingCount = 1;
    day1.snailCount = 2;
    day1.oxygenBubbleCount = 16; // waterfall bubbles only
    day1.plantBubbleCount = 3;
    day1.mossCoverage = 0.7;
    day1.playMossTended = false;

    const ids = evaluateWonders(day1, []).newlyUnlocked.map((w) => w.id);
    expect(ids).toContain('W16');
    expect(ids).not.toContain('W04');
    expect(ids).not.toContain('W05');
    expect(ids).not.toContain('W09');
    expect(ids).not.toContain('W12');
    expect(ids).not.toContain('W15');
  });

  it('distinguishes day vs night wonders (W03, W07, W08)', () => {
    const daySnap = createEmptyWonderEvalSnapshot();
    daySnap.simDay = 2;
    daySnap.isNight = false;
    daySnap.morphoPerched = true;
    daySnap.humidityPct = 82;
    daySnap.tetraCount = 10;
    daySnap.dissolvedO2 = 7.4;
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
});
