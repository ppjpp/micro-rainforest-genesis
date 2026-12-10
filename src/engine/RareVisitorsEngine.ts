export const SECONDS_PER_GAME_DAY = 180;
export const TADPOLE_METAMORPHOSIS_DAYS = 4;
export const MAX_BROMELIAD_TADPOLES = 3;
export const STRESS_CASUALTY_THRESHOLD_SEC = 30;

export interface GlassFrogState {
  visible: boolean;
  x: number;
  y: number;
  heartbeatPhase: number;
}

export interface BromeliadTadpole {
  id: number;
  ageDays: number;
  morphReady: boolean;
}

export interface LifecycleWorldState {
  glassFrog: GlassFrogState;
  bromeliadTadpoles: BromeliadTadpole[];
  isNight: boolean;
  humidityPct: number;
  clarityPct: number;
  ph: number;
  bromeliadWater: number;
  adultFrogsCount: number;
  isopodCount: number;
  nh3: number;
  doMgL: number;
  sanctuaryLock: boolean;
  hasCareMomentum?: boolean;
  toxicityStressSec?: number;
  lastSpawnDay?: number;
  nextTadpoleId?: number;
}

export interface LifecycleStepResult {
  nextState: LifecycleWorldState;
  newFledglingsCount: number;
  breedingEvents: string[];
  casualtyEvents: string[];
  visitorEvents: string[];
  nh3Delta: number;
}

export function stepRareVisitorsAndLifecycle(
  state: LifecycleWorldState,
  dtSec: number,
  simDay: number
): LifecycleStepResult {
  const dt = Math.max(0, dtSec);
  const dtDays = dt / SECONDS_PER_GAME_DAY;

  const breedingEvents: string[] = [];
  const casualtyEvents: string[] = [];
  const visitorEvents: string[] = [];
  let newFledglingsCount = 0;
  let nh3Delta = 0;

  // 1. Glass frog nocturnal visitor check & heartbeat animation (gated by active care momentum)
  const careGate = state.hasCareMomentum !== false;
  const idealGlassFrog =
    careGate && state.isNight && state.humidityPct >= 82 && state.clarityPct >= 85 && state.ph <= 6.8;
  const leaveGlassFrog =
    !state.isNight || state.humidityPct < 75 || state.clarityPct < 78 || state.ph > 7.1;

  let nextGlassFrog: GlassFrogState = { ...state.glassFrog };
  if (idealGlassFrog && !nextGlassFrog.visible) {
    nextGlassFrog.visible = true;
    visitorEvents.push('夜露凝结，罕见透明玻璃蛙悄然现身叶背');
  } else if (leaveGlassFrog && nextGlassFrog.visible) {
    nextGlassFrog.visible = false;
    visitorEvents.push('环境光湿变化，玻璃蛙隐入幽林深处');
  }

  if (nextGlassFrog.visible) {
    nextGlassFrog.heartbeatPhase = (nextGlassFrog.heartbeatPhase + dt * 2.4) % (Math.PI * 2);
  }

  // 2. Bromeliad tadpole hatching & metamorphosis
  let nextTadpoleId = state.nextTadpoleId ?? 1;
  let lastSpawnDay = state.lastSpawnDay ?? -99;
  const survivingTadpoles: BromeliadTadpole[] = [];

  for (let i = 0; i < state.bromeliadTadpoles.length; i++) {
    const tp = state.bromeliadTadpoles[i];
    const nextAge = tp.ageDays + dtDays;
    if (nextAge >= TADPOLE_METAMORPHOSIS_DAYS) {
      newFledglingsCount += 1;
      breedingEvents.push(`D${Math.max(1, Math.round(simDay))} 凤梨叶腋小蝌蚪完成变态，幼蛙跃上苔藓`);
    } else {
      survivingTadpoles.push({
        id: tp.id,
        ageDays: Math.round(nextAge * 1000) / 1000,
        morphReady: false,
      });
    }
  }

  const canHatch =
    careGate &&
    state.bromeliadWater >= 0.45 &&
    state.adultFrogsCount >= 2 &&
    state.clarityPct >= 75 &&
    survivingTadpoles.length < MAX_BROMELIAD_TADPOLES &&
    (simDay - lastSpawnDay >= 1 || survivingTadpoles.length === 0);

  if (canHatch) {
    survivingTadpoles.push({
      id: nextTadpoleId,
      ageDays: 0,
      morphReady: false,
    });
    nextTadpoleId += 1;
    lastSpawnDay = simDay;
    breedingEvents.push(`D${Math.max(1, Math.round(simDay))} 积水凤梨叶杯孵化出 1 尾新蝌蚪`);
  }

  // 3. Real-mode mortality & isopod nitrogen recycling
  let nextAdultFrogs = Math.max(0, Math.floor(state.adultFrogsCount));
  let stressSec = state.toxicityStressSec ?? 0;
  const severeStress = state.nh3 > 0.8 || state.doMgL < 2.5;

  if (severeStress) {
    stressSec += dt;
  } else {
    stressSec = Math.max(0, stressSec - dt * 0.5);
  }

  if (stressSec >= STRESS_CASUALTY_THRESHOLD_SEC) {
    if (state.sanctuaryLock) {
      casualtyEvents.push('庇护所锁定生效：水体剧毒或严重缺氧，已拦截活体减员');
      stressSec = STRESS_CASUALTY_THRESHOLD_SEC * 0.5;
    } else if (nextAdultFrogs > 0) {
      nextAdultFrogs -= 1;
      const isopodBoost = 1 + Math.min(8, Math.max(0, state.isopodCount)) * 0.15;
      nh3Delta = Math.round(0.12 * isopodBoost * 1000) / 1000;
      casualtyEvents.push(
        `剧毒/缺氧引发 1 只成蛙减员，${state.isopodCount > 0 ? '等足虫群落已分解残体并回流氨氮' : '水底腐殖负荷上升'}`
      );
      stressSec = 0;
    } else {
      stressSec = 0;
    }
  }

  return {
    nextState: {
      ...state,
      glassFrog: nextGlassFrog,
      bromeliadTadpoles: survivingTadpoles,
      adultFrogsCount: nextAdultFrogs,
      nh3: Math.round((state.nh3 + nh3Delta) * 1000) / 1000,
      toxicityStressSec: Math.round(stressSec * 100) / 100,
      lastSpawnDay,
      nextTadpoleId,
    },
    newFledglingsCount,
    breedingEvents,
    casualtyEvents,
    visitorEvents,
    nh3Delta,
  };
}
