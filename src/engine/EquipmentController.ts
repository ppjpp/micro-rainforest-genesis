export type FlowPreset = 'still' | 'waterfall_mid' | 'rapids';
export type LightingPreset = 'night' | 'dusk' | 'day';
export type StressTestAction =
  | 'inject_white_mold'
  | 'inject_green_water'
  | 'inject_duckweed'
  | 'inject_planaria';

export interface EquipmentState {
  lightPct: number;
  heaterTempC: number;
  lidOpenPct: number;
  flowPreset: FlowPreset;
  ambientTempC: number;
}

export interface EquipmentWorldState {
  tempC: number;
  humidityPct: number;
  nh3: number;
  nitrite: number;
  no3: number;
  tannin: number;
  greenWater: number;
  whiteMold: number;
  duckweedCover: number;
  planaria: number;
  bioMaturity: number;
  bloom: number;
}

export interface EnvironmentStepResult {
  nextState: EquipmentWorldState;
  oxygenFactor: number;
  targetHumidityCap: number;
  lightingPreset: LightingPreset;
}

export interface WaterChangeResult {
  nextState: EquipmentWorldState;
  notice: string;
}

export interface StressTestResult {
  nextState: EquipmentWorldState;
  message: string;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function createDefaultEquipmentState(ambientTempC = 22): EquipmentState {
  return {
    lightPct: 75,
    heaterTempC: 24,
    lidOpenPct: 25,
    flowPreset: 'waterfall_mid',
    ambientTempC: clamp(ambientTempC, 10, 35),
  };
}

export function getLightingPreset(lightPct: number): LightingPreset {
  const pct = clamp(lightPct, 0, 100);
  if (pct < 20) return 'night';
  if (pct < 55) return 'dusk';
  return 'day';
}

export function getTargetHumidityCap(lidOpenPct: number): number {
  const open = clamp(lidOpenPct, 0, 100);
  return Math.round((94 - open * 0.34) * 10) / 10;
}

export function getFlowOxygenFactor(flowPreset: FlowPreset): number {
  if (flowPreset === 'still') return 0.72;
  if (flowPreset === 'rapids') return 1.32;
  return 1.0;
}

export function setLightPct(
  eq: EquipmentState,
  pct: number
): { state: EquipmentState; lightingPreset: LightingPreset } {
  const lightPct = clamp(pct, 0, 100);
  return {
    state: { ...eq, lightPct },
    lightingPreset: getLightingPreset(lightPct),
  };
}

export function setHeaterTempC(eq: EquipmentState, tempC: number): EquipmentState {
  return {
    ...eq,
    heaterTempC: Math.round(clamp(tempC, 18, 30) * 10) / 10,
  };
}

export function setLidOpenPct(
  eq: EquipmentState,
  pct: number
): { state: EquipmentState; targetHumidityCap: number } {
  const lidOpenPct = clamp(pct, 0, 100);
  return {
    state: { ...eq, lidOpenPct },
    targetHumidityCap: getTargetHumidityCap(lidOpenPct),
  };
}

export function setFlowPreset(
  eq: EquipmentState,
  flowPreset: FlowPreset
): { state: EquipmentState; oxygenFactor: number } {
  return {
    state: { ...eq, flowPreset },
    oxygenFactor: getFlowOxygenFactor(flowPreset),
  };
}

export function stepEnvironmentPhysics(
  worldState: EquipmentWorldState,
  eqState: EquipmentState,
  dtSec: number
): EnvironmentStepResult {
  const dt = Math.max(0, dtSec);
  const lightPct = clamp(eqState.lightPct, 0, 100);
  const heaterTempC = clamp(eqState.heaterTempC, 18, 30);
  const lidOpenPct = clamp(eqState.lidOpenPct, 0, 100);

  const lightHeatGain = (lightPct / 100) * 1.4;
  const targetTempC = Math.max(heaterTempC, eqState.ambientTempC + lightHeatGain);
  const tempAlpha = Math.min(1, dt * 0.15);
  const nextTempC =
    Math.round((worldState.tempC + (targetTempC - worldState.tempC) * tempAlpha) * 100) / 100;

  const targetHumidityCap = getTargetHumidityCap(lidOpenPct);
  const humAlpha = Math.min(1, dt * 0.18);
  const nextHumidity = clamp(
    Math.round(
      (worldState.humidityPct + (targetHumidityCap - worldState.humidityPct) * humAlpha) * 10
    ) / 10,
    30,
    99
  );

  return {
    nextState: {
      ...worldState,
      tempC: nextTempC,
      humidityPct: nextHumidity,
    },
    oxygenFactor: getFlowOxygenFactor(eqState.flowPreset),
    targetHumidityCap,
    lightingPreset: getLightingPreset(lightPct),
  };
}

export function performSiphonWaterChange(
  worldState: EquipmentWorldState,
  pct = 0.3,
  ambientTempC = 22
): WaterChangeResult {
  const changePct = clamp(pct, 0.05, 0.8);
  const keepRatio = 1 - changePct;

  let nextTempC = worldState.tempC;
  let nextBioMaturity = worldState.bioMaturity;
  let notice = `已完成 ${Math.round(changePct * 100)}% 虹吸换水，水体氨氮、浊度与单宁同步稀释。`;

  if (changePct > 0.35) {
    const shockRatio = (changePct - 0.35) * 0.5;
    nextTempC =
      Math.round((worldState.tempC + (ambientTempC - worldState.tempC) * shockRatio) * 100) / 100;
    nextBioMaturity = Math.max(
      0,
      Math.round((worldState.bioMaturity - (changePct - 0.35) * 0.12) * 1000) / 1000
    );
    notice = `已完成 ${Math.round(changePct * 100)}% 大比例换水，水温略微波动并轻度扰动硝化菌膜。`;
  }

  return {
    nextState: {
      ...worldState,
      tempC: nextTempC,
      bioMaturity: nextBioMaturity,
      nh3: Math.round(worldState.nh3 * keepRatio * 1000) / 1000,
      nitrite: Math.round(worldState.nitrite * keepRatio * 1000) / 1000,
      no3: Math.round(worldState.no3 * keepRatio * 100) / 100,
      tannin: Math.round(worldState.tannin * keepRatio * 1000) / 1000,
      greenWater: Math.round(worldState.greenWater * keepRatio * 1000) / 1000,
      bloom: Math.round(worldState.bloom * keepRatio * 1000) / 1000,
      planaria: Math.round(worldState.planaria * keepRatio * 1000) / 1000,
    },
    notice,
  };
}

export function triggerStressTest(
  worldState: EquipmentWorldState,
  action: StressTestAction
): StressTestResult {
  if (action === 'inject_white_mold') {
    return {
      nextState: {
        ...worldState,
        whiteMold: clamp(worldState.whiteMold + 0.38, 0, 1),
        nh3: Math.round((worldState.nh3 + 0.08) * 1000) / 1000,
      },
      message: '实验台已注入白霉菌丝孢子：沉木表面出现菌膜扩散，建议开盖通风或投入螺类。',
    };
  }

  if (action === 'inject_green_water') {
    return {
      nextState: {
        ...worldState,
        greenWater: clamp(worldState.greenWater + 0.42, 0, 1),
        no3: Math.round((worldState.no3 + 8) * 100) / 100,
      },
      message: '实验台已注入浮游绿藻：水体能见度下降，可调低光强或配合虹吸换水压制。',
    };
  }

  if (action === 'inject_duckweed') {
    return {
      nextState: {
        ...worldState,
        duckweedCover: clamp(worldState.duckweedCover + 0.4, 0, 1),
        bloom: clamp(worldState.bloom + 0.15, 0, 1),
      },
      message: '实验台已投放强繁殖浮萍：水面遮光率上升，底层水草受光减弱。',
    };
  }

  return {
    nextState: {
      ...worldState,
      planaria: clamp(worldState.planaria + 0.45, 0, 1),
      nh3: Math.round((worldState.nh3 + 0.12) * 1000) / 1000,
    },
    message: '实验台已注入涡虫囊孢：底床出现蛋白过剩与涡虫蠕动，需控食并虹吸清理。',
  };
}

export class EquipmentController {
  private state: EquipmentState;

  constructor(initialState?: Partial<EquipmentState>) {
    const base = createDefaultEquipmentState(initialState?.ambientTempC ?? 22);
    this.state = {
      ...base,
      ...initialState,
      lightPct: clamp(initialState?.lightPct ?? base.lightPct, 0, 100),
      heaterTempC: clamp(initialState?.heaterTempC ?? base.heaterTempC, 18, 30),
      lidOpenPct: clamp(initialState?.lidOpenPct ?? base.lidOpenPct, 0, 100),
    };
  }

  getState(): EquipmentState {
    return { ...this.state };
  }

  setLightPct(pct: number): LightingPreset {
    const res = setLightPct(this.state, pct);
    this.state = res.state;
    return res.lightingPreset;
  }

  setHeaterTempC(tempC: number): number {
    this.state = setHeaterTempC(this.state, tempC);
    return this.state.heaterTempC;
  }

  setLidOpenPct(pct: number): number {
    const res = setLidOpenPct(this.state, pct);
    this.state = res.state;
    return res.targetHumidityCap;
  }

  setFlowPreset(preset: FlowPreset): number {
    const res = setFlowPreset(this.state, preset);
    this.state = res.state;
    return res.oxygenFactor;
  }

  step(worldState: EquipmentWorldState, dtSec: number): EnvironmentStepResult {
    return stepEnvironmentPhysics(worldState, this.state, dtSec);
  }

  siphonWaterChange(worldState: EquipmentWorldState, pct = 0.3): WaterChangeResult {
    return performSiphonWaterChange(worldState, pct, this.state.ambientTempC);
  }

  triggerStressTest(worldState: EquipmentWorldState, action: StressTestAction): StressTestResult {
    return triggerStressTest(worldState, action);
  }
}
