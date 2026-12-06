import { describe, it, expect } from 'vitest';
import {
  SECONDS_PER_GAME_DAY,
  STRESS_CASUALTY_THRESHOLD_SEC,
  TADPOLE_METAMORPHOSIS_DAYS,
  stepRareVisitorsAndLifecycle,
  type LifecycleWorldState,
} from '../src/engine/RareVisitorsEngine';

function makeLifecycleState(overrides?: Partial<LifecycleWorldState>): LifecycleWorldState {
  return {
    glassFrog: { visible: false, x: 220, y: 95, heartbeatPhase: 0 },
    bromeliadTadpoles: [],
    isNight: true,
    humidityPct: 86,
    clarityPct: 90,
    ph: 6.5,
    bromeliadWater: 0.7,
    adultFrogsCount: 2,
    isopodCount: 4,
    nh3: 0.05,
    doMgL: 7.2,
    sanctuaryLock: false,
    ...overrides,
  };
}

describe('RareVisitorsEngine', () => {
  it('reveals nocturnal glass frog in clean humid acidic habitat and hides it when conditions drop', () => {
    const enterRes = stepRareVisitorsAndLifecycle(makeLifecycleState(), 2, 5);
    expect(enterRes.nextState.glassFrog.visible).toBe(true);
    expect(enterRes.nextState.glassFrog.heartbeatPhase).toBeGreaterThan(0);
    expect(enterRes.visitorEvents.length).toBeGreaterThan(0);

    const leaveRes = stepRareVisitorsAndLifecycle(
      { ...enterRes.nextState, isNight: false },
      1,
      5
    );
    expect(leaveRes.nextState.glassFrog.visible).toBe(false);
    expect(leaveRes.visitorEvents.length).toBeGreaterThan(0);
  });

  it('hatches bromeliad tadpoles and completes metamorphosis after 4 game days', () => {
    const hatchRes = stepRareVisitorsAndLifecycle(makeLifecycleState(), 1, 10);
    expect(hatchRes.nextState.bromeliadTadpoles).toHaveLength(1);
    expect(hatchRes.breedingEvents[0]).toContain('孵化');

    // Advance 4 full game days
    const morphRes = stepRareVisitorsAndLifecycle(
      hatchRes.nextState,
      SECONDS_PER_GAME_DAY * TADPOLE_METAMORPHOSIS_DAYS,
      14
    );
    expect(morphRes.newFledglingsCount).toBe(1);
    expect(morphRes.breedingEvents.some((e) => e.indexOf('变态') >= 0)).toBe(true);
  });

  it('protects fauna when sanctuaryLock is true and recycles nitrogen via isopods when false', () => {
    const lockedState = makeLifecycleState({
      sanctuaryLock: true,
      nh3: 1.2,
      doMgL: 1.8,
      bromeliadWater: 0.1,
    });
    const lockedRes = stepRareVisitorsAndLifecycle(
      lockedState,
      STRESS_CASUALTY_THRESHOLD_SEC + 2,
      8
    );
    expect(lockedRes.nextState.adultFrogsCount).toBe(2);
    expect(lockedRes.nh3Delta).toBe(0);
    expect(lockedRes.casualtyEvents[0]).toContain('庇护所锁定');

    const realState = makeLifecycleState({
      sanctuaryLock: false,
      nh3: 1.2,
      doMgL: 1.8,
      isopodCount: 4,
      bromeliadWater: 0.1,
    });
    const realRes = stepRareVisitorsAndLifecycle(
      realState,
      STRESS_CASUALTY_THRESHOLD_SEC + 2,
      8
    );
    expect(realRes.nextState.adultFrogsCount).toBe(1);
    expect(realRes.nh3Delta).toBeGreaterThan(0.1);
    expect(realRes.nextState.nh3).toBeGreaterThan(1.2);
    expect(realRes.casualtyEvents[0]).toContain('等足虫');
  });
});
