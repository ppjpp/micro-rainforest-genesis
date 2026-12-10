export type MicroEventCategory = 'environment' | 'biology' | 'equipment';

export type MicroEventId =
  | 'heatwave'
  | 'monsoon_muggy'
  | 'harsh_noon'
  | 'wood_tannin_surge'
  | 'duckweed_bloom'
  | 'pump_intake_clog'
  | 'mister_nozzle_clog';

export type MicroEventTargetTool = 'scrub' | 'fan' | 'prune' | 'mist' | 'equipment';

export type MicroEventToolAction =
  | 'scrub_pump'
  | 'flow_adjust'
  | 'water_change'
  | 'fan'
  | 'heater_cool'
  | 'lid_open'
  | 'prune_duckweed'
  | 'light_dim'
  | 'mist';

export interface ActiveMicroEvent {
  id: MicroEventId;
  category: MicroEventCategory;
  title: string;
  description: string;
  actionLabel: string;
  targetTool: MicroEventTargetTool;
  guideHint: string;
  persistent: boolean;
  elapsedSec: number;
  durationSec: number;
}

export interface MicroEventState {
  active: ActiveMicroEvent | null;
  nextEligibleDay: number;
  rotationIndex: number;
  totalResolved: number;
}

export interface MicroEventStepContext {
  simDay: number;
  isProtected: boolean;
  isOverloaded: boolean;
  isNight: boolean;
  hasDriftwood: boolean;
  pureObserve?: boolean;
}

export interface MicroEventStepResult {
  nextState: MicroEventState;
  justStarted: ActiveMicroEvent | null;
  justExpired: ActiveMicroEvent | null;
  effects: {
    tempDeltaC: number;
    humidityDeltaPerSec: number;
    flowMultiplier: number;
    duckweedDeltaPerSec: number;
    tanninDeltaPerSec: number;
    greenWaterDeltaPerSec: number;
    whiteMoldDeltaPerSec: number;
  };
}

interface MicroEventSpec {
  id: MicroEventId;
  category: MicroEventCategory;
  title: string;
  description: string;
  actionLabel: string;
  targetTool: MicroEventTargetTool;
  guideHint: string;
  persistent: boolean;
  durationSec: number;
  canTrigger: (ctx: MicroEventStepContext) => boolean;
}

const MICRO_EVENT_SPECS: readonly MicroEventSpec[] = [
  {
    id: 'pump_intake_clog',
    category: 'equipment',
    title: '水泵进水口残叶堵塞',
    description: '残叶糊住滤棉口，不清理不会自己通——水流会越变越细、水体逐渐发浊缺氧',
    actionLabel: '🧽 去清理滤棉',
    targetTool: 'scrub',
    guideHint: '请用「擦壁」工具划过水体滤口，或在设备面板调节水流/换水疏通',
    persistent: true,
    durationSec: 0,
    canTrigger: () => true,
  },
  {
    id: 'heatwave',
    category: 'environment',
    title: '午后热浪闷暑',
    description: '室温短时升至 29°C，水体饱和溶氧偏低，不降温会导致苔藓失水发蔫',
    actionLabel: '🍃 去起风降温',
    targetTool: 'fan',
    guideHint: '请长按「起风」散热，或在设备面板下调加热棒温度',
    persistent: false,
    durationSec: 120,
    canTrigger: (ctx) => !ctx.isNight,
  },
  {
    id: 'monsoon_muggy',
    category: 'environment',
    title: '梅雨连绵潮气重',
    description: '外界湿度飙升，不通气会催生木石白霉且霉斑会留在缸内',
    actionLabel: '🍃 去通风除湿',
    targetTool: 'fan',
    guideHint: '请长按「起风」通风，或在设备面板将顶盖透气口开大',
    persistent: false,
    durationSec: 130,
    canTrigger: () => true,
  },
  {
    id: 'duckweed_bloom',
    category: 'biology',
    title: '水面浮萍悄然蔓延',
    description: '浮萍正不断铺满水面遮挡阳光，不捞除会越长越厚并压低夜间溶氧',
    actionLabel: '✂️ 去修剪捞萍',
    targetTool: 'prune',
    guideHint: '请切换「修剪」工具沿水面划过，捞除过密浮萍',
    persistent: true,
    durationSec: 0,
    canTrigger: () => true,
  },
  {
    id: 'wood_tannin_surge',
    category: 'biology',
    title: '老沉木二次吐黄',
    description: '古木深层单宁缓慢渗出，水色染上深琥珀茶色',
    actionLabel: '💧 去虹吸换水',
    targetTool: 'equipment',
    guideHint: '请在设备面板执行一次「虹吸换水 25%」以稀释单宁提透',
    persistent: false,
    durationSec: 120,
    canTrigger: (ctx) => ctx.hasDriftwood,
  },
  {
    id: 'harsh_noon',
    category: 'environment',
    title: '晴昼强阳斜射',
    description: '顶光偏强，不调柔顶灯会催生顽固绿水与缸壁绿藻',
    actionLabel: '💡 去调柔顶灯',
    targetTool: 'equipment',
    guideHint: '请在设备面板调低光照强度，或切换至暮光/夜色模式',
    persistent: false,
    durationSec: 110,
    canTrigger: (ctx) => !ctx.isNight,
  },
  {
    id: 'mister_nozzle_clog',
    category: 'equipment',
    title: '雾化喷头水垢堵塞',
    description: '喷头结垢不出雾，不疏通湿度会持续滑落、苔藓逐渐发黄',
    actionLabel: '💦 去喷雾疏通',
    targetTool: 'mist',
    guideHint: '请长按「喷雾」持续 1.5 秒冲开喷头水垢',
    persistent: true,
    durationSec: 0,
    canTrigger: () => true,
  },
];

export function doesToolActionResolveMicroEvent(
  eventId: MicroEventId,
  action: MicroEventToolAction
): boolean {
  switch (eventId) {
    case 'pump_intake_clog':
      return action === 'scrub_pump' || action === 'flow_adjust' || action === 'water_change';
    case 'heatwave':
      return action === 'fan' || action === 'heater_cool';
    case 'monsoon_muggy':
      return action === 'fan' || action === 'lid_open';
    case 'duckweed_bloom':
      return action === 'prune_duckweed';
    case 'wood_tannin_surge':
      return action === 'water_change';
    case 'harsh_noon':
      return action === 'light_dim';
    case 'mister_nozzle_clog':
      return action === 'mist';
    default:
      return false;
  }
}

function neutralEffects() {
  return {
    tempDeltaC: 0,
    humidityDeltaPerSec: 0,
    flowMultiplier: 1.0,
    duckweedDeltaPerSec: 0,
    tanninDeltaPerSec: 0,
    greenWaterDeltaPerSec: 0,
    whiteMoldDeltaPerSec: 0,
  };
}

function computeEffects(ev: ActiveMicroEvent | null) {
  if (!ev) return neutralEffects();
  const eff = neutralEffects();
  switch (ev.id) {
    case 'pump_intake_clog':
      // Progressive 3-stage clog escalation when neglected (never self-clears)
      if (ev.elapsedSec >= 420) {
        eff.flowMultiplier = 0.16;
        eff.greenWaterDeltaPerSec = 0.0014;
      } else if (ev.elapsedSec >= 180) {
        eff.flowMultiplier = 0.28;
        eff.greenWaterDeltaPerSec = 0.0008;
      } else {
        eff.flowMultiplier = 0.45;
      }
      break;
    case 'heatwave':
      eff.tempDeltaC = 4.5;
      eff.humidityDeltaPerSec = -0.22;
      break;
    case 'monsoon_muggy':
      eff.humidityDeltaPerSec = 0.32;
      eff.whiteMoldDeltaPerSec = 0.0034;
      break;
    case 'duckweed_bloom':
      eff.duckweedDeltaPerSec = ev.elapsedSec >= 240 ? 0.0055 : 0.004;
      break;
    case 'wood_tannin_surge':
      eff.tanninDeltaPerSec = 0.0032;
      break;
    case 'harsh_noon':
      eff.greenWaterDeltaPerSec = 0.003;
      break;
    case 'mister_nozzle_clog':
      eff.humidityDeltaPerSec = ev.elapsedSec >= 240 ? -0.36 : -0.25;
      break;
    default:
      break;
  }
  return eff;
}

export function createInitialMicroEventState(initialEligibleDay = 1.0): MicroEventState {
  return {
    active: null,
    nextEligibleDay: Math.max(1.0, initialEligibleDay),
    rotationIndex: 0,
    totalResolved: 0,
  };
}

export function resolveActiveMicroEvent(
  state: MicroEventState,
  currentSimDay: number
): { nextState: MicroEventState; resolved: ActiveMicroEvent | null } {
  if (!state.active) {
    return { nextState: state, resolved: null };
  }
  const resolved = state.active;
  const cooldownDays = 1.5 + (state.rotationIndex % 3) * 0.5; // 1.5 - 2.5 eco-days
  return {
    nextState: {
      active: null,
      nextEligibleDay: Math.round((currentSimDay + cooldownDays) * 10) / 10,
      rotationIndex: state.rotationIndex + 1,
      totalResolved: state.totalResolved + 1,
    },
    resolved,
  };
}

export function tryResolveMicroEventByTool(
  state: MicroEventState,
  action: MicroEventToolAction,
  currentSimDay: number
): { nextState: MicroEventState; resolved: ActiveMicroEvent | null } {
  if (!state.active || !doesToolActionResolveMicroEvent(state.active.id, action)) {
    return { nextState: state, resolved: null };
  }
  return resolveActiveMicroEvent(state, currentSimDay);
}

export function stepMicroEvents(
  state: MicroEventState,
  ctx: MicroEventStepContext,
  dtSec: number
): MicroEventStepResult {
  // Pure Observe mode pauses micro-event spawning, escalation, and timer ticks
  if (ctx.pureObserve) {
    return {
      nextState: state,
      justStarted: null,
      justExpired: null,
      effects: neutralEffects(),
    };
  }

  const dt = Math.max(0, Math.min(10, Number.isFinite(dtSec) ? dtSec : 0));

  if (state.active) {
    // Persistent equipment/biological clogs NEVER auto-heal or get wiped by Sanctuary protection!
    if (ctx.isProtected && !state.active.persistent) {
      return {
        nextState: {
          ...state,
          active: null,
          nextEligibleDay: Math.max(state.nextEligibleDay, Math.round((ctx.simDay + 1.5) * 10) / 10),
        },
        justStarted: null,
        justExpired: state.active,
        effects: neutralEffects(),
      };
    }
    const nextElapsed = state.active.elapsedSec + dt;
    if (!state.active.persistent && state.active.durationSec > 0 && nextElapsed >= state.active.durationSec) {
      const expired = state.active;
      const cooldownDays = 1.5 + (state.rotationIndex % 3) * 0.5;
      return {
        nextState: {
          ...state,
          active: null,
          nextEligibleDay: Math.round((ctx.simDay + cooldownDays) * 10) / 10,
          rotationIndex: state.rotationIndex + 1,
        },
        justStarted: null,
        justExpired: expired,
        effects: neutralEffects(),
      };
    }
    const updated: ActiveMicroEvent = {
      ...state.active,
      elapsedSec: Math.round(nextElapsed * 100) / 100,
    };
    return {
      nextState: { ...state, active: updated },
      justStarted: null,
      justExpired: null,
      effects: computeEffects(updated),
    };
  }

  // Do not spawn brand-new events while under Emergency Protection, Day < 1.0, overloaded, or in cooldown
  if (ctx.isProtected || ctx.simDay < 1.0 || ctx.isOverloaded || ctx.simDay < state.nextEligibleDay) {
    return {
      nextState: state,
      justStarted: null,
      justExpired: null,
      effects: neutralEffects(),
    };
  }

  for (let offset = 0; offset < MICRO_EVENT_SPECS.length; offset++) {
    const idx = (state.rotationIndex + offset) % MICRO_EVENT_SPECS.length;
    const spec = MICRO_EVENT_SPECS[idx];
    if (spec.canTrigger(ctx)) {
      const active: ActiveMicroEvent = {
        id: spec.id,
        category: spec.category,
        title: spec.title,
        description: spec.description,
        actionLabel: spec.actionLabel,
        targetTool: spec.targetTool,
        guideHint: spec.guideHint,
        persistent: spec.persistent,
        elapsedSec: 0,
        durationSec: spec.durationSec,
      };
      return {
        nextState: {
          ...state,
          active,
          rotationIndex: idx + 1,
        },
        justStarted: active,
        justExpired: null,
        effects: computeEffects(active),
      };
    }
  }

  return {
    nextState: state,
    justStarted: null,
    justExpired: null,
    effects: neutralEffects(),
  };
}
