import { describe, it, expect } from 'vitest';
import {
  EquipmentController,
  createDefaultEquipmentState,
  performSiphonWaterChange,
  stepEnvironmentPhysics,
  triggerStressTest,
  type EquipmentWorldState,
} from '../src/engine/EquipmentController';

function makeWorld(overrides?: Partial<EquipmentWorldState>): EquipmentWorldState {
  return {
    tempC: 22,
    humidityPct: 80,
    nh3: 0.4,
    nitrite: 0.2,
    no3: 20,
    tannin: 0.5,
    greenWater: 0.3,
    whiteMold: 0.1,
    duckweedCover: 0.1,
    planaria: 0.2,
    bioMaturity: 0.85,
    bloom: 0.2,
    ...overrides,
  };
}

describe('EquipmentController', () => {
  it('clamps device controls and converges temperature, humidity, lighting preset, and oxygen factor', () => {
    const ctrl = new EquipmentController({ ambientTempC: 21 });
    expect(ctrl.setLightPct(150)).toBe('day');
    expect(ctrl.getState().lightPct).toBe(100);
    expect(ctrl.setLightPct(10)).toBe('night');
    expect(ctrl.setHeaterTempC(35)).toBe(30);
    expect(ctrl.setHeaterTempC(12)).toBe(18);
    expect(ctrl.setHeaterTempC(26)).toBe(26);

    const humCap = ctrl.setLidOpenPct(100);
    expect(humCap).toBe(60);
    const oxygen = ctrl.setFlowPreset('rapids');
    expect(oxygen).toBe(1.32);

    let world = makeWorld({ tempC: 21, humidityPct: 88 });
    for (let i = 0; i < 20; i++) {
      world = ctrl.step(world, 2).nextState;
    }
    expect(world.tempC).toBeGreaterThan(25.5);
    expect(world.humidityPct).toBeLessThan(62);

    const duskStep = stepEnvironmentPhysics(
      makeWorld(),
      { ...createDefaultEquipmentState(), lightPct: 40 },
      1
    );
    expect(duskStep.lightingPreset).toBe('dusk');
  });

  it('dilutes toxins and turbidity by 30% on standard siphon water change', () => {
    const world = makeWorld();
    const res = performSiphonWaterChange(world, 0.3, 20);
    expect(res.nextState.nh3).toBeCloseTo(0.28, 3);
    expect(res.nextState.nitrite).toBeCloseTo(0.14, 3);
    expect(res.nextState.no3).toBeCloseTo(14, 2);
    expect(res.nextState.tannin).toBeCloseTo(0.35, 3);
    expect(res.nextState.greenWater).toBeCloseTo(0.21, 3);
    expect(res.nextState.bloom).toBeCloseTo(0.14, 3);
    expect(res.nextState.planaria).toBeCloseTo(0.14, 3);
    expect(res.nextState.bioMaturity).toBe(0.85);
    expect(res.notice).toContain('30%');

    const heavy = performSiphonWaterChange(makeWorld({ tempC: 28 }), 0.7, 20);
    expect(heavy.nextState.tempC).toBeLessThan(28);
    expect(heavy.nextState.bioMaturity).toBeLessThan(0.85);
  });

  it('triggers all 4 ecological stress tests with Chinese feedback', () => {
    const base = makeWorld({ whiteMold: 0, greenWater: 0, duckweedCover: 0, planaria: 0 });

    const r1 = triggerStressTest(base, 'inject_white_mold');
    expect(r1.nextState.whiteMold).toBeGreaterThan(0.3);
    expect(r1.message).toContain('白霉');

    const r2 = triggerStressTest(base, 'inject_green_water');
    expect(r2.nextState.greenWater).toBeGreaterThan(0.3);
    expect(r2.nextState.no3).toBeGreaterThan(base.no3);
    expect(r2.message).toContain('绿藻');

    const r3 = triggerStressTest(base, 'inject_duckweed');
    expect(r3.nextState.duckweedCover).toBeGreaterThan(0.3);
    expect(r3.message).toContain('浮萍');

    const r4 = triggerStressTest(base, 'inject_planaria');
    expect(r4.nextState.planaria).toBeGreaterThan(0.3);
    expect(r4.message).toContain('涡虫');
  });
});
