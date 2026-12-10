export type CutsceneKind =
  | 'genesis_opening'
  | 'wonder_unlock'
  | 'mutation_awaken'
  | 'offspring_born'
  | 'weather_shift'
  | 'rare_visitor'
  | 'offline_timelapse';

export type CutsceneAccentColor = 'emerald' | 'gold' | 'cyan' | 'amber';

export interface CutsceneRequest {
  kind: CutsceneKind;
  title: string;
  subtitle: string;
  badge?: string;
  focusSpecies?: string;
  focusX?: number;
  focusY?: number;
  weatherTarget?: string;
  accentColor?: CutsceneAccentColor;
}

export interface ForestReactionCue {
  windPulse: number;
  rippleCount: number;
  oxygenWave: boolean;
  sporeRain: boolean;
  frogHopCue: boolean;
  nightGlowWave: boolean;
  canopyLightBoost: number;
}

export interface ActiveCutscene {
  id: number;
  request: CutsceneRequest;
  elapsedSec: number;
  durationSec: number;
  progress: number;
  cameraWeight: number;
  letterboxRatio: number;
  zoomBoost: number;
  reactionCue: ForestReactionCue;
  reactionFired: boolean;
}

export interface CutsceneDirectorState {
  active: ActiveCutscene | null;
  queue: CutsceneRequest[];
  nextId: number;
}

export interface CutsceneStepResult {
  nextState: CutsceneDirectorState;
  emittedReaction: ForestReactionCue | null;
  finishedKind: CutsceneKind | null;
}

export const MAX_CUTSCENE_QUEUE = 2;
export const CUTSCENE_SKIP_GRACE_SEC = 0.9;

export const CUTSCENE_DURATIONS: Record<CutsceneKind, number> = {
  genesis_opening: 4.8,
  wonder_unlock: 4.6,
  mutation_awaken: 4.8,
  offspring_born: 4.5,
  weather_shift: 3.8,
  rare_visitor: 4.4,
  offline_timelapse: 4.6,
};

const CUTSCENE_ZOOM_BOOST: Record<CutsceneKind, number> = {
  genesis_opening: 0.28,
  wonder_unlock: 0.32,
  mutation_awaken: 0.38,
  offspring_born: 0.34,
  weather_shift: 0,
  rare_visitor: 0.26,
  offline_timelapse: 0,
};

function hasLetterbox(kind: CutsceneKind): boolean {
  return (
    kind === 'genesis_opening' ||
    kind === 'wonder_unlock' ||
    kind === 'mutation_awaken' ||
    kind === 'offline_timelapse'
  );
}

function buildReactionCue(kind: CutsceneKind): ForestReactionCue {
  if (kind === 'wonder_unlock') {
    return {
      windPulse: 0.72,
      rippleCount: 4,
      oxygenWave: true,
      sporeRain: false,
      frogHopCue: false,
      nightGlowWave: false,
      canopyLightBoost: 0.45,
    };
  }
  if (kind === 'mutation_awaken') {
    return {
      windPulse: 0.62,
      rippleCount: 3,
      oxygenWave: true,
      sporeRain: true,
      frogHopCue: true,
      nightGlowWave: true,
      canopyLightBoost: 0.3,
    };
  }
  if (kind === 'offspring_born') {
    return {
      windPulse: 0.52,
      rippleCount: 3,
      oxygenWave: false,
      sporeRain: false,
      frogHopCue: true,
      nightGlowWave: false,
      canopyLightBoost: 0.35,
    };
  }
  if (kind === 'genesis_opening') {
    return {
      windPulse: 0.45,
      rippleCount: 3,
      oxygenWave: true,
      sporeRain: false,
      frogHopCue: false,
      nightGlowWave: false,
      canopyLightBoost: 0.6,
    };
  }
  if (kind === 'weather_shift') {
    return {
      windPulse: 0.55,
      rippleCount: 4,
      oxygenWave: false,
      sporeRain: false,
      frogHopCue: false,
      nightGlowWave: true,
      canopyLightBoost: 0.2,
    };
  }
  if (kind === 'rare_visitor') {
    return {
      windPulse: 0.28,
      rippleCount: 2,
      oxygenWave: false,
      sporeRain: true,
      frogHopCue: false,
      nightGlowWave: true,
      canopyLightBoost: 0.15,
    };
  }
  return {
    windPulse: 0.4,
    rippleCount: 3,
    oxygenWave: true,
    sporeRain: false,
    frogHopCue: false,
    nightGlowWave: false,
    canopyLightBoost: 0.5,
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function computeCutsceneEnvelope(progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0 || p >= 1) return 0;
  if (p < 0.14) return smoothstep(0, 0.14, p);
  if (p > 0.86) return 1 - smoothstep(0.86, 1, p);
  return 1;
}

function createActiveCutscene(id: number, request: CutsceneRequest): ActiveCutscene {
  const durationSec = CUTSCENE_DURATIONS[request.kind];
  return {
    id,
    request: { ...request },
    elapsedSec: 0,
    durationSec,
    progress: 0,
    cameraWeight: 0,
    letterboxRatio: 0,
    zoomBoost: CUTSCENE_ZOOM_BOOST[request.kind],
    reactionCue: buildReactionCue(request.kind),
    reactionFired: false,
  };
}

export function createCutsceneDirectorState(): CutsceneDirectorState {
  return {
    active: null,
    queue: [],
    nextId: 1,
  };
}

function isDuplicateRequest(state: CutsceneDirectorState, req: CutsceneRequest): boolean {
  if (
    state.active &&
    state.active.request.kind === req.kind &&
    state.active.request.title === req.title
  ) {
    return true;
  }
  for (let i = 0; i < state.queue.length; i++) {
    if (state.queue[i].kind === req.kind && state.queue[i].title === req.title) {
      return true;
    }
  }
  return false;
}

export function enqueueCutscene(
  state: CutsceneDirectorState,
  req: CutsceneRequest
): CutsceneDirectorState {
  if (isDuplicateRequest(state, req)) {
    return state;
  }

  if (!state.active) {
    return {
      active: createActiveCutscene(state.nextId, req),
      queue: state.queue.slice(),
      nextId: state.nextId + 1,
    };
  }

  if (state.queue.length >= MAX_CUTSCENE_QUEUE) {
    return state;
  }

  return {
    active: state.active,
    queue: state.queue.concat([{ ...req }]),
    nextId: state.nextId,
  };
}

export function stepCutsceneDirector(
  state: CutsceneDirectorState,
  dtSec: number
): CutsceneStepResult {
  const dt = Math.max(0, Math.min(0.5, Number.isFinite(dtSec) ? dtSec : 0));

  if (!state.active) {
    if (state.queue.length === 0) {
      return { nextState: state, emittedReaction: null, finishedKind: null };
    }
    const nextReq = state.queue[0];
    const started = createActiveCutscene(state.nextId, nextReq);
    return {
      nextState: {
        active: started,
        queue: state.queue.slice(1),
        nextId: state.nextId + 1,
      },
      emittedReaction: null,
      finishedKind: null,
    };
  }

  const cur = state.active;
  let emittedReaction: ForestReactionCue | null = null;
  let reactionFired = cur.reactionFired;

  if (!reactionFired) {
    emittedReaction = { ...cur.reactionCue };
    reactionFired = true;
  }

  const nextElapsed = cur.elapsedSec + dt;
  if (nextElapsed >= cur.durationSec) {
    const finishedKind = cur.request.kind;
    if (state.queue.length > 0) {
      const nextReq = state.queue[0];
      return {
        nextState: {
          active: createActiveCutscene(state.nextId, nextReq),
          queue: state.queue.slice(1),
          nextId: state.nextId + 1,
        },
        emittedReaction,
        finishedKind,
      };
    }
    return {
      nextState: {
        active: null,
        queue: [],
        nextId: state.nextId,
      },
      emittedReaction,
      finishedKind,
    };
  }

  const progress = Math.max(0, Math.min(1, nextElapsed / cur.durationSec));
  const env = computeCutsceneEnvelope(progress);

  return {
    nextState: {
      active: {
        ...cur,
        elapsedSec: Math.round(nextElapsed * 1000) / 1000,
        progress: Math.round(progress * 1000) / 1000,
        cameraWeight: Math.round(env * 1000) / 1000,
        letterboxRatio: hasLetterbox(cur.request.kind) ? Math.round(env * 1000) / 1000 : 0,
        reactionFired,
      },
      queue: state.queue,
      nextId: state.nextId,
    },
    emittedReaction,
    finishedKind: null,
  };
}

export function canSkipActiveCutscene(state: CutsceneDirectorState): boolean {
  return Boolean(state.active && state.active.elapsedSec >= CUTSCENE_SKIP_GRACE_SEC);
}

export function skipActiveCutscene(
  state: CutsceneDirectorState,
  options?: { respectGrace?: boolean }
): {
  nextState: CutsceneDirectorState;
  skippedKind: CutsceneKind | null;
} {
  if (!state.active) {
    return { nextState: state, skippedKind: null };
  }
  if (options?.respectGrace && state.active.elapsedSec < CUTSCENE_SKIP_GRACE_SEC) {
    return { nextState: state, skippedKind: null };
  }
  const skippedKind = state.active.request.kind;
  if (state.queue.length > 0) {
    const nextReq = state.queue[0];
    return {
      nextState: {
        active: createActiveCutscene(state.nextId, nextReq),
        queue: state.queue.slice(1),
        nextId: state.nextId + 1,
      },
      skippedKind,
    };
  }
  return {
    nextState: {
      active: null,
      queue: [],
      nextId: state.nextId,
    },
    skippedKind,
  };
}
