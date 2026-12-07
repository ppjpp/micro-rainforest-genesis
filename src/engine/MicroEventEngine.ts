export type MicroEventCategory = 'environment' | 'biology' | 'equipment';

export type MicroEventId =
  | 'heatwave'
  | 'monsoon_muggy'
  | 'harsh_noon'
  | 'wood_tannin_surge'
  | 'duckweed_bloom'
  | 'pump_intake_clog'
  | 'mister_nozzle_clog';

export interface ActiveMicroEvent {
  id: MicroEventId;
  category: MicroEventCategory;
  title: string;
  description: string;
  actionLabel: string;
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
  durationSec: number;
  canTrigger: (ctx: MicroEventStepContext) => boolean;
}

const MICRO_EVENT_SPECS: readonly MicroEventSpec[] = [
  {
    id: 'pump_intake_clog',
    category: 'equipment',
    title: '水泵进水口残叶微堵',
    description: '几片老叶贴在滤棉口，瀑布水流变细，夜间溶氧会缓慢下滑',
    actionLabel: '🧽 轻清滤棉',
    durationSec: 150,
    canTrigger: () => true,
  },
  {
    id: 'heatwave',
    category: 'environment',
    title: '午后热浪闷暑',
    description: '室温短时升至 29°C，水体饱和溶氧偏低，适合开风或调大瀑布',
    actionLabel: '🍃 开启微风降温',
    durationSec: 120,
    canTrigger: (ctx) => !ctx.isNight,
  },
  {
    id: 'monsoon_muggy',
    category: 'environment',
    title: '梅雨连绵潮气重',
    description: '外界湿度飙升，玻璃易起细雾、木石阴面有白霉苗头',
    actionLabel: '🫧 通风除湿',
    durationSec: 130,
    canTrigger: () => true,
  },
  {
    id: 'duckweed_bloom',
    category: 'biology',
    title: '水面浮萍悄然扩散',
    description: '静水角落浮萍蔓延遮光，水面气体交换略微变慢',
    actionLabel: '✂️ 捞除多余浮萍',
    durationSec: 140,
    canTrigger: () => true,
  },
  {
    id: 'wood_tannin_surge',
    category: 'biology',
    title: '老沉木二次吐黄',
    description: '古木深层单宁缓慢渗出，水色染上温润琥珀茶色',
    actionLabel: '💧 轻换水提透',
    durationSec: 120,
    canTrigger: (ctx) => ctx.hasDriftwood,
  },
  {
    id: 'harsh_noon',
    category: 'environment',
    title: '晴昼强阳斜射',
    description: '顶光偏强，前景水草狂冒氧泡但也容易催生细绿藻',
    actionLabel: '💡 柔和顶灯',
    durationSec: 110,
    canTrigger: (ctx) => !ctx.isNight,
  },
  {
    id: 'mister_nozzle_clog',
    category: 'equipment',
    title: '雾化喷头水垢微堵',
    description: '喷雾雾滴变少，空气湿度正缓慢滑落，苔藓需要润湿',
    actionLabel: '💦 疏通喷头',
    durationSec: 135,
    canTrigger: () => true,
  },
];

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
      eff.flowMultiplier = 0.42;
      break;
    case 'heatwave':
      eff.tempDeltaC = 4.5;
      eff.humidityDeltaPerSec = -0.18;
      break;
    case 'monsoon_muggy':
      eff.humidityDeltaPerSec = 0.28;
      eff.whiteMoldDeltaPerSec = 0.0025;
      break;
    case 'duckweed_bloom':
      eff.duckweedDeltaPerSec = 0.004;
      break;
    case 'wood_tannin_surge':
      eff.tanninDeltaPerSec = 0.0028;
      break;
    case 'harsh_noon':
      eff.greenWaterDeltaPerSec = 0.0022;
      break;
    case 'mister_nozzle_clog':
      eff.humidityDeltaPerSec = -0.25;
      break;
    default:
      break;
  }
  return eff;
}

export function createInitialMicroEventState(initialEligibleDay = 3.5): MicroEventState {
  return {
    active: null,
    nextEligibleDay: Math.max(2, initialEligibleDay),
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
  const cooldownDays = 3 + (state.rotationIndex % 3); // 3-5 eco-days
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

export function stepMicroEvents(
  state: MicroEventState,
  ctx: MicroEventStepContext,
  dtSec: number
): MicroEventStepResult {
  const dt = Math.max(0, Math.min(10, Number.isFinite(dtSec) ? dtSec : 0));

  // Hard guardrail: NEVER run or spawn stochastic events during Emergency Protection
  if (ctx.isProtected) {
    if (state.active) {
      return {
        nextState: {
          ...state,
          active: null,
          nextEligibleDay: Math.max(state.nextEligibleDay, Math.round((ctx.simDay + 3) * 10) / 10),
        },
        justStarted: null,
        justExpired: state.active,
        effects: neutralEffects(),
      };
    }
    return {
      nextState: state,
      justStarted: null,
      justExpired: null,
      effects: neutralEffects(),
    };
  }

  if (state.active) {
    const nextElapsed = state.active.elapsedSec + dt;
    if (nextElapsed >= state.active.durationSec) {
      const expired = state.active;
      const cooldownDays = 3 + (state.rotationIndex % 3);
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

  // Only spawn on mature steady-state tanks (Day >= 2, not overloaded, cooldown passed)
  if (ctx.simDay < 2 || ctx.isOverloaded || ctx.simDay < state.nextEligibleDay) {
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
