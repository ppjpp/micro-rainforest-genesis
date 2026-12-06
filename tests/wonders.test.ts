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

  it('triggers W01, W15, W16, W17, W18 accurately and deduplicates alreadyUnlocked', () => {
    const snap = createEmptyWonderEvalSnapshot();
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

    // Input array must remain immutable
    expect(initialAlready).toEqual(['W01', 'W02']);

    // W01 was already unlocked, so it should NOT appear in newlyUnlocked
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

  it('distinguishes day vs night wonders (W03, W07, W08)', () => {
    const daySnap = createEmptyWonderEvalSnapshot();
    daySnap.isNight = false;
    daySnap.morphoPerched = true;
    daySnap.tetraCount = 10;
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
