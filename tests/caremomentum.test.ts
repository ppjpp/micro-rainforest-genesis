import { describe, expect, it } from 'vitest';
import {
  SHRIMP_BREED_CAP,
  createCareMomentumState,
  evaluatePrunePropagation,
  getCareMomentumSummary,
  recordCareAction,
  stepRareHighlights,
  stepShrimpBerriedBreeding,
} from '../src/engine/CareMomentum';
import { stepMicroClimate } from '../src/engine/MicroClimateLoop';
import {
  SECONDS_PER_GAME_DAY,
  stepRareVisitorsAndLifecycle,
  type LifecycleWorldState,
} from '../src/engine/RareVisitorsEngine';

function makeLifecycleState(overrides: Partial<LifecycleWorldState> = {}): LifecycleWorldState {
  return {
    glassFrog: { visible: false, x: 48, y: 118, heartbeatPhase: 0 },
    bromeliadTadpoles: [],
    isNight: true,
    humidityPct: 86,
    clarityPct: 92,
    ph: 6.4,
    bromeliadWater: 0.72,
    adultFrogsCount: 2,
    isopodCount: 3,
    nh3: 0.02,
    doMgL: 8.2,
    sanctuaryLock: true,
    hasCareMomentum: true,
    ...overrides,
  };
}

describe('CareMomentum hard gate, shrimp breeding, prune rating & rare highlights', () => {
  it('enforces >= 2 distinct effective care types within the last 2.0 eco-days', () => {
    let st = createCareMomentumState();
    expect(getCareMomentumSummary(st, 1.0).hasMomentum).toBe(false);

    // Same action repeated does not unlock momentum
    st = recordCareAction(st, 'feed', 1.0);
    st = recordCareAction(st, 'feed', 1.2);
    expect(getCareMomentumSummary(st, 1.3).hasMomentum).toBe(false);
    expect(getCareMomentumSummary(st, 1.3).distinctCount).toBe(1);

    // Second distinct type unlocks momentum
    st = recordCareAction(st, 'mist', 1.4);
    const active = getCareMomentumSummary(st, 1.5);
    expect(active.hasMomentum).toBe(true);
    expect(active.distinctCount).toBe(2);

    // Expires once older than 2.0 eco-days
    const expired = getCareMomentumSummary(st, 3.6);
    expect(expired.hasMomentum).toBe(false);
    expect(expired.distinctCount).toBe(0);
  });

  it('unifies RareVisitorsEngine SECONDS_PER_GAME_DAY to 180 and blocks glass frog & tadpole hatch without CareMomentum', () => {
    expect(SECONDS_PER_GAME_DAY).toBe(180);

    const idleRes = stepRareVisitorsAndLifecycle(makeLifecycleState({ hasCareMomentum: false }), 2, 10);
    expect(idleRes.nextState.glassFrog.visible).toBe(false);
    expect(idleRes.nextState.bromeliadTadpoles.length).toBe(0);

    const caredRes = stepRareVisitorsAndLifecycle(makeLifecycleState({ hasCareMomentum: true }), 2, 10);
    expect(caredRes.nextState.glassFrog.visible).toBe(true);
    expect(caredRes.nextState.bromeliadTadpoles.length).toBe(1);
  });

  it('blocks F2 mutation unlocks in MicroClimateLoop when hasCareMomentum is false', () => {
    const baseInput = {
      dtSec: 1,
      simDay: 60,
      humidityPct: 86,
      tempC: 24,
      nh3: 0.02,
      no3: 10,
      doMgL: 8.2,
      lighting: 'day' as const,
      fanActive: false,
      hasSpringtail: true,
      shrimpCount: 8,
      snailCount: 2,
      floatingPlantCover: 0.15,
      woodBiofilm: 0.1,
      currentCrises: { whiteMold: 0, greenWater: 0, duckweedCover: 0.15, planaria: 0 },
      sanctuaryLock: true,
      tanninLevel: 0.35,
      mossCoverage: 0.65,
      sweetSpotStreakDays: 4,
      unlockedMutations: [] as string[],
    };

    const blocked = stepMicroClimate({ ...baseInput, hasCareMomentum: false });
    expect(blocked.newlyUnlockedMutations.length).toBe(0);

    const allowed = stepMicroClimate({ ...baseInput, hasCareMomentum: true });
    expect(allowed.newlyUnlockedMutations.length).toBeGreaterThan(0);
  });

  it('grades pruning & propagation S/A/B/C based on pruning, cuttings planted, and vitality', () => {
    const sGrade = evaluatePrunePropagation({
      prunedCount: 4,
      plantedFromCuttings: 2,
      floraAgeDays: 4,
      pruneVitality: 0.98,
      stemCount: 12,
    });
    expect(sGrade.grade).toBe('S');

    const cGrade = evaluatePrunePropagation({
      prunedCount: 1,
      plantedFromCuttings: 0,
      floraAgeDays: 0.5,
      pruneVitality: 0.6,
      stemCount: 2,
    });
    expect(cGrade.grade).toBe('C');
  });

  it('breeds berried cherry shrimp only with CareMomentum, good water, headroom >= 0.4, and cap < 14', () => {
    const st = createCareMomentumState();
    const noCare = stepShrimpBerriedBreeding(st, {
      simDay: 3.0,
      shrimpCount: 8,
      hasCareMomentum: false,
      sweetSpotScore: 90,
      nh3: 0.02,
      no3: 12,
      capacityHeadroom: 1.2,
    });
    expect(noCare.berriedTargetCount).toBe(0);
    expect(noCare.hatchedCount).toBe(0);

    const bred = stepShrimpBerriedBreeding(st, {
      simDay: 3.0,
      shrimpCount: 8,
      hasCareMomentum: true,
      sweetSpotScore: 90,
      nh3: 0.02,
      no3: 12,
      capacityHeadroom: 1.2,
    });
    expect(bred.berriedTargetCount).toBeGreaterThanOrEqual(1);
    expect(bred.hatchedCount).toBe(1);
    expect(bred.eventMessage).toContain('孵化');

    // Respects SHRIMP_BREED_CAP (14) and capacity headroom
    const capped = stepShrimpBerriedBreeding(st, {
      simDay: 6.0,
      shrimpCount: SHRIMP_BREED_CAP,
      hasCareMomentum: true,
      sweetSpotScore: 92,
      nh3: 0.01,
      no3: 10,
      capacityHeadroom: 2.0,
    });
    expect(capped.hatchedCount).toBe(0);
  });

  it('triggers and completes 75s rare highlight moments only with CareMomentum and pauses in pureObserve', () => {
    const st = createCareMomentumState();
    const blocked = stepRareHighlights(
      st,
      {
        simDay: 2.0,
        hasCareMomentum: false,
        sweetSpotScore: 90,
        isNight: false,
        humidityPct: 85,
        doMgL: 8.2,
        shrimpCount: 8,
        berriedCount: 2,
        frogCount: 2,
        pureObserve: false,
      },
      1
    );
    expect(blocked.justStarted).toBeNull();

    const started = stepRareHighlights(
      st,
      {
        simDay: 2.0,
        hasCareMomentum: true,
        sweetSpotScore: 90,
        isNight: false,
        humidityPct: 85,
        doMgL: 8.2,
        shrimpCount: 8,
        berriedCount: 2,
        frogCount: 2,
        pureObserve: false,
      },
      1
    );
    expect(started.justStarted?.id).toBe('oxygen_pearling_chorus');
    expect(started.justStarted?.durationSec).toBe(75);

    let cur = started.nextState;
    let endedTitle: string | null = null;
    for (let i = 0; i < 8; i++) {
      const tick = stepRareHighlights(
        cur,
        {
          simDay: 2.1,
          hasCareMomentum: true,
          sweetSpotScore: 90,
          isNight: false,
          humidityPct: 85,
          doMgL: 8.2,
          shrimpCount: 8,
          berriedCount: 2,
          frogCount: 2,
          pureObserve: false,
        },
        10
      );
      cur = tick.nextState;
      if (tick.justEnded) endedTitle = tick.justEnded.title;
    }
    expect(endedTitle).toBe('水草冒泡交响');
    expect(cur.activeHighlight).toBeNull();
  });
});
