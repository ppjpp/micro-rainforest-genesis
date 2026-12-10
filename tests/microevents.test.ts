import { describe, expect, it } from 'vitest';
import {
  createInitialMicroEventState,
  doesToolActionResolveMicroEvent,
  resolveActiveMicroEvent,
  stepMicroEvents,
  tryResolveMicroEventByTool,
  type MicroEventStepContext,
} from '../src/engine/MicroEventEngine';

function makeCtx(overrides: Partial<MicroEventStepContext> = {}): MicroEventStepContext {
  return {
    simDay: 2.0,
    isProtected: false,
    isOverloaded: false,
    isNight: false,
    hasDriftwood: true,
    pureObserve: false,
    ...overrides,
  };
}

describe('MicroEventEngine stochastic environment/biology/equipment events', () => {
  it('never spawns before Day 1.0, when overloaded, under Emergency Protection, or in pureObserve', () => {
    const s0 = createInitialMicroEventState(1.0);
    expect(stepMicroEvents(s0, makeCtx({ simDay: 0.8 }), 1).justStarted).toBeNull();
    expect(stepMicroEvents(s0, makeCtx({ simDay: 2.0, isOverloaded: true }), 1).justStarted).toBeNull();
    expect(stepMicroEvents(s0, makeCtx({ simDay: 2.0, isProtected: true }), 1).justStarted).toBeNull();
    expect(stepMicroEvents(s0, makeCtx({ simDay: 2.0, pureObserve: true }), 1).justStarted).toBeNull();
  });

  it('spawns on Day 1.0+, requires matching real tool action to resolve, and respects 1.5-2.5 day cooldown', () => {
    const s0 = createInitialMicroEventState(1.0);
    const r1 = stepMicroEvents(s0, makeCtx({ simDay: 1.0 }), 1);
    expect(r1.justStarted).not.toBeNull();
    expect(r1.justStarted?.id).toBe('pump_intake_clog');
    expect(r1.justStarted?.targetTool).toBe('scrub');
    expect(r1.effects.flowMultiplier).toBeLessThan(0.5);

    // Wrong tool action must NOT resolve pump_intake_clog
    const wrong = tryResolveMicroEventByTool(r1.nextState, 'mist', 1.0);
    expect(wrong.resolved).toBeNull();
    expect(wrong.nextState.active?.id).toBe('pump_intake_clog');

    // Correct tool action resolves it and sets 1.5 - 2.5 eco-day cooldown
    const res = tryResolveMicroEventByTool(r1.nextState, 'scrub_pump', 1.0);
    expect(res.resolved?.id).toBe('pump_intake_clog');
    expect(res.nextState.active).toBeNull();
    expect(res.nextState.nextEligibleDay).toBeGreaterThanOrEqual(2.5);
    expect(res.nextState.nextEligibleDay).toBeLessThanOrEqual(3.5);
    expect(res.nextState.totalResolved).toBe(1);

    // Must not spawn again before cooldown expires
    const r2 = stepMicroEvents(res.nextState, makeCtx({ simDay: 2.0 }), 1);
    expect(r2.justStarted).toBeNull();
  });

  it('maps every micro-event to its corresponding real tool actions', () => {
    expect(doesToolActionResolveMicroEvent('pump_intake_clog', 'scrub_pump')).toBe(true);
    expect(doesToolActionResolveMicroEvent('pump_intake_clog', 'flow_adjust')).toBe(true);
    expect(doesToolActionResolveMicroEvent('pump_intake_clog', 'water_change')).toBe(true);
    expect(doesToolActionResolveMicroEvent('heatwave', 'fan')).toBe(true);
    expect(doesToolActionResolveMicroEvent('heatwave', 'heater_cool')).toBe(true);
    expect(doesToolActionResolveMicroEvent('monsoon_muggy', 'fan')).toBe(true);
    expect(doesToolActionResolveMicroEvent('monsoon_muggy', 'lid_open')).toBe(true);
    expect(doesToolActionResolveMicroEvent('duckweed_bloom', 'prune_duckweed')).toBe(true);
    expect(doesToolActionResolveMicroEvent('wood_tannin_surge', 'water_change')).toBe(true);
    expect(doesToolActionResolveMicroEvent('harsh_noon', 'light_dim')).toBe(true);
    expect(doesToolActionResolveMicroEvent('mister_nozzle_clog', 'mist')).toBe(true);
    expect(doesToolActionResolveMicroEvent('harsh_noon', 'mist')).toBe(false);
  });

  it('pauses active event timer and effects while pureObserve is true', () => {
    const s0 = createInitialMicroEventState(1.0);
    const r1 = stepMicroEvents(s0, makeCtx({ simDay: 1.5 }), 1);
    expect(r1.nextState.active?.id).toBe('pump_intake_clog');
    const paused = stepMicroEvents(r1.nextState, makeCtx({ simDay: 2.0, pureObserve: true }), 10);
    expect(paused.nextState.active?.elapsedSec).toBe(0);
    expect(paused.effects.flowMultiplier).toBe(1.0);
  });

  it('keeps persistent equipment clogs active even under Emergency Protection and escalates when neglected', () => {
    const s0 = createInitialMicroEventState(1.0);
    const r1 = stepMicroEvents(s0, makeCtx({ simDay: 1.5 }), 1);
    expect(r1.nextState.active?.id).toBe('pump_intake_clog');
    expect(r1.nextState.active?.persistent).toBe(true);

    // Must NOT self-clear when Emergency Protection turns on or after 600s of neglect
    let st = r1.nextState;
    let lastFlowMult = 1.0;
    for (let i = 0; i < 60; i++) {
      const step = stepMicroEvents(st, makeCtx({ simDay: 2.0 + i * 0.1, isProtected: true }), 10);
      st = step.nextState;
      lastFlowMult = step.effects.flowMultiplier;
    }
    expect(st.active?.id).toBe('pump_intake_clog');
    expect(lastFlowMult).toBeLessThan(0.2);

    const resolved = resolveActiveMicroEvent(st, 8.0);
    expect(resolved.nextState.active).toBeNull();
  });
});
