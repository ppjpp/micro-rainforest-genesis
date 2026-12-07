import { describe, expect, it } from 'vitest';
import {
  createInitialMicroEventState,
  resolveActiveMicroEvent,
  stepMicroEvents,
  type MicroEventStepContext,
} from '../src/engine/MicroEventEngine';

function makeCtx(overrides: Partial<MicroEventStepContext> = {}): MicroEventStepContext {
  return {
    simDay: 4.0,
    isProtected: false,
    isOverloaded: false,
    isNight: false,
    hasDriftwood: true,
    ...overrides,
  };
}

describe('MicroEventEngine stochastic environment/biology/equipment events', () => {
  it('never spawns on Day 1 or when overloaded or under Emergency Protection', () => {
    const s0 = createInitialMicroEventState(2.0);
    expect(stepMicroEvents(s0, makeCtx({ simDay: 1.5 }), 1).justStarted).toBeNull();
    expect(stepMicroEvents(s0, makeCtx({ simDay: 4.0, isOverloaded: true }), 1).justStarted).toBeNull();
    expect(stepMicroEvents(s0, makeCtx({ simDay: 4.0, isProtected: true }), 1).justStarted).toBeNull();
  });

  it('spawns a single event when mature, applies flow reduction on pump clog, and respects 3-5 day cooldown after resolve', () => {
    const s0 = createInitialMicroEventState(3.5);
    const r1 = stepMicroEvents(s0, makeCtx({ simDay: 4.0 }), 1);
    expect(r1.justStarted).not.toBeNull();
    expect(r1.justStarted?.id).toBe('pump_intake_clog');
    expect(r1.effects.flowMultiplier).toBeLessThan(0.5);

    const res = resolveActiveMicroEvent(r1.nextState, 4.0);
    expect(res.resolved?.id).toBe('pump_intake_clog');
    expect(res.nextState.active).toBeNull();
    expect(res.nextState.nextEligibleDay).toBeGreaterThanOrEqual(7.0);
    expect(res.nextState.totalResolved).toBe(1);

    // Must not spawn again before cooldown expires
    const r2 = stepMicroEvents(res.nextState, makeCtx({ simDay: 6.5 }), 1);
    expect(r2.justStarted).toBeNull();
  });

  it('immediately clears any active event if Emergency Protection turns on', () => {
    const s0 = createInitialMicroEventState(3.0);
    const r1 = stepMicroEvents(s0, makeCtx({ simDay: 3.5 }), 1);
    expect(r1.nextState.active).not.toBeNull();

    const r2 = stepMicroEvents(r1.nextState, makeCtx({ simDay: 3.6, isProtected: true }), 1);
    expect(r2.nextState.active).toBeNull();
    expect(r2.justExpired).not.toBeNull();
    expect(r2.effects.flowMultiplier).toBe(1.0);
  });
});
