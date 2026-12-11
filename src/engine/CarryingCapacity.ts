export type ProtectionSource = 'sanctuary' | 'casualty_grace' | null;

export interface CarryingCapacityState {
  carryingCapacity: number;
  targetCapacity: number;
  dissolvedO2: number;
  loadRatio: number;
  overloaded: boolean;
  protected: boolean;
  protectionSource: ProtectionSource;
  protectionElapsedSec: number;
  challengeStressSec: number;
  totalCasualties: number;
}

export interface CarryingCapacityInput {
  tempC: number;
  flowIntensity: number;
  duckweedCover: number;
  lightFactor: number; // 0 (night) .. 1 (day)
  floraBiomassU: number;
  bioMaturity: number; // 0..1
  mediaBioBonus: number; // e.g. 0..0.4
  anaerobicRatio: number; // 0..1
  hasSpringtail: boolean;
  diurnalLoad: number;
  nocturnalLoad: number;
  ammonia: number;
  greenWater: number;
  whiteMold: number;
  planaria: number;
  healthScore: number;
  sanctuaryLock: boolean;
  tetraDoBonusPerSec?: number;
  gobyAnaerobicOffset?: number;
}

export interface CarryingCapacityStepResult {
  nextState: CarryingCapacityState;
  nh3Delta: number;
  no3Delta: number;
  greenWaterDelta: number;
  whiteMoldDelta: number;
  protectionJustStarted: boolean;
  protectionJustEnded: boolean;
  casualtyTriggered: boolean;
  statusNote: string | null;
}

export const FAUNA_LOAD_WEIGHTS: Record<string, number> = {
  shrimp: 0.5,
  snail: 0.5,
  tetra: 1.0,
  vampire_crab: 1.0,
  stiphodon_goby: 1.0,
  glow_limpet: 0.5,
  cobalt_frog: 1.5,
  golden_frog: 1.5,
  fire_newt: 1.5,
  day_gecko: 1.0,
  tree_snail: 0.5,
};

export const DIURNAL_FAUNA_IDS: readonly string[] = [
  'tetra',
  'cobalt_frog',
  'golden_frog',
  'stiphodon_goby',
  'day_gecko',
];

export const FAUNA_BASELINE_COUNTS: Record<string, number> = {
  shrimp: 6,
  snail: 2,
  tetra: 10,
  glow_limpet: 3,
  vampire_crab: 2,
  stiphodon_goby: 2,
  cobalt_frog: 1,
  golden_frog: 1,
  fire_newt: 2,
  day_gecko: 1,
  tree_snail: 2,
};

export const CHALLENGE_GRACE_DURATION_SEC = 180; // 1 eco-day
export const CHALLENGE_CASUALTY_STRESS_SEC = 60;
export const MAX_AMMONIA_MGL = 10.0;
export const PROTECTED_AMMONIA_CAP = 1.2;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Monotonically decreasing freshwater saturated dissolved oxygen (mg/L) across 16-32C.
 */
export function computeDoSat(tempC: number): number {
  const safeT = Number.isFinite(tempC) ? tempC : 24;
  return clamp(12.42 - 0.165 * safeT, 7.0, 10.5);
}

/**
 * Computes effective nitrogen-absorbing flora biomass U_flora from stem counts/ratios,
 * duckweed shading, moss coverage, and epiphyte count.
 */
export function computeFloraBiomassU(params: {
  stems: ReadonlyArray<{ species: string; segments: number; maxSegments: number }>;
  duckweedCover: number;
  mossCoverage: number;
  epiphyteCount: number;
}): number {
  const uptakeBySpecies: Record<string, number> = {
    rotala: 1.6,
    ludwigia: 1.35,
    vallisneria: 1.25,
    anubias: 0.65,
    marimo: 0.55,
  };
  let stemSum = 0;
  for (let i = 0; i < params.stems.length; i++) {
    const st = params.stems[i];
    const ratio = st.maxSegments > 0 ? clamp(st.segments / st.maxSegments, 0.1, 1.2) : 0.5;
    const weight = uptakeBySpecies[st.species] ?? 0.7;
    stemSum += ratio * weight;
  }
  const duck = clamp(params.duckweedCover, 0, 1);
  const moss = clamp(params.mossCoverage, 0, 1);
  const epi = Math.max(0, Math.floor(params.epiphyteCount));
  return Math.max(0, stemSum * (1 - 0.45 * duck) + 1.8 * moss + 0.35 * epi);
}

/**
 * Splits active starter fauna IDs into diurnal vs nocturnal load weights.
 */
export function splitFaunaLoad(faunaIds: readonly string[]): {
  diurnalLoad: number;
  nocturnalLoad: number;
  totalLoad: number;
} {
  let diurnalLoad = 0;
  let nocturnalLoad = 0;
  for (let i = 0; i < faunaIds.length; i++) {
    const id = faunaIds[i];
    const w = FAUNA_LOAD_WEIGHTS[id] ?? 0;
    if (w <= 0) continue;
    if (DIURNAL_FAUNA_IDS.indexOf(id) !== -1) {
      diurnalLoad += w;
    } else {
      nocturnalLoad += w;
    }
  }
  return {
    diurnalLoad: Math.round(diurnalLoad * 100) / 100,
    nocturnalLoad: Math.round(nocturnalLoad * 100) / 100,
    totalLoad: Math.round((diurnalLoad + nocturnalLoad) * 100) / 100,
  };
}

/**
 * Splits active fauna load by individual population counts so breeding adds load
 * and casualties immediately relieve bioload.
 */
export function splitFaunaLoadByCounts(counts: Record<string, number>): {
  diurnalLoad: number;
  nocturnalLoad: number;
  totalLoad: number;
} {
  let diurnalLoad = 0;
  let nocturnalLoad = 0;
  const keys = Object.keys(counts);
  for (let i = 0; i < keys.length; i++) {
    const id = keys[i];
    const cnt = Math.max(0, Math.floor(Number.isFinite(counts[id]) ? counts[id] : 0));
    if (cnt <= 0) continue;
    const baseW = FAUNA_LOAD_WEIGHTS[id] ?? 0;
    if (baseW <= 0) continue;
    const baseCnt = FAUNA_BASELINE_COUNTS[id] ?? 1;
    const scale = cnt <= baseCnt ? cnt / baseCnt : 1 + 0.65 * ((cnt - baseCnt) / baseCnt);
    const w = baseW * scale;
    if (DIURNAL_FAUNA_IDS.indexOf(id) !== -1) {
      diurnalLoad += w;
    } else {
      nocturnalLoad += w;
    }
  }
  return {
    diurnalLoad: Math.round(diurnalLoad * 100) / 100,
    nocturnalLoad: Math.round(nocturnalLoad * 100) / 100,
    totalLoad: Math.round((diurnalLoad + nocturnalLoad) * 100) / 100,
  };
}

export function createCarryingCapacityState(
  initialCapacity = 5.5,
  initialDo = 8.2
): CarryingCapacityState {
  const cap = clamp(initialCapacity, 1.5, 11.5);
  const doVal = clamp(initialDo, 1.5, 10.5);
  return {
    carryingCapacity: cap,
    targetCapacity: cap,
    dissolvedO2: doVal,
    loadRatio: 0,
    overloaded: false,
    protected: false,
    protectionSource: null,
    protectionElapsedSec: 0,
    challengeStressSec: 0,
    totalCasualties: 0,
  };
}

/**
 * Anti-exploit mode switch: switching from Sanctuary -> Real Challenge immediately strips
 * sanctuary-granted emergency protection so players cannot cheese free invulnerability.
 */
export function applySanctuaryModeSwitch(
  state: CarryingCapacityState,
  nextSanctuaryLock: boolean
): CarryingCapacityState {
  if (!nextSanctuaryLock && state.protected && state.protectionSource === 'sanctuary') {
    return {
      ...state,
      protected: false,
      protectionSource: null,
      protectionElapsedSec: 0,
    };
  }
  return state;
}

export function canIntroduceFauna(
  state: CarryingCapacityState,
  currentTotalLoad: number,
  newSpeciesWeight: number,
  habitatOk = true
): { ok: boolean; reason: string } {
  if (!habitatOk) {
    return { ok: false, reason: '对应微生境尚未就绪（请先完善水流溶氧或陆地湿润栖位）' };
  }
  if (state.protected) {
    return { ok: false, reason: '当前处于生态应急缓冲期，请先稳住水质后再迎入新伙伴' };
  }
  if (state.dissolvedO2 < 5.0) {
    return { ok: false, reason: '当前溶氧偏低，请先调大瀑布或疏理浮萍后再迎新' };
  }
  if (state.overloaded) {
    return { ok: false, reason: '当前生态趋近饱和，先多扦插水草或调大瀑布再迎新吧' };
  }
  if (currentTotalLoad + newSpeciesWeight > state.carryingCapacity + 0.05) {
    return {
      ok: false,
      reason: `剩余承载不足（需 ${newSpeciesWeight.toFixed(1)}，当前余 ${(Math.max(0, state.carryingCapacity - currentTotalLoad)).toFixed(1)}）`,
    };
  }
  return { ok: true, reason: '生态余量充足，可以迎入新伙伴' };
}

export function stepCarryingCapacity(
  state: CarryingCapacityState,
  input: CarryingCapacityInput,
  rawDtSec: number
): CarryingCapacityStepResult {
  const dt = clamp(Number.isFinite(rawDtSec) ? rawDtSec : 1, 0.01, 10);
  const flow = clamp(input.flowIntensity, 0.1, 2.0);
  const duck = clamp(input.duckweedCover, 0, 1);
  const light = clamp(input.lightFactor, 0, 1);
  const uFlora = Math.max(0, input.floraBiomassU);
  const mBio = clamp(input.bioMaturity, 0, 1);
  const bMedia = clamp(input.mediaBioBonus, 0, 0.6);
  const rAna = clamp(input.anaerobicRatio - (input.gobyAnaerobicOffset ?? 0), 0, 1);
  const lDiur = Math.max(0, input.diurnalLoad);
  const lNoct = Math.max(0, input.nocturnalLoad);
  const lBio = lDiur + lNoct;
  const nh3 = Math.max(0, input.ammonia);
  const green = clamp(input.greenWater, 0, 1);
  const mold = clamp(input.whiteMold, 0, 1);
  const planaria = clamp(input.planaria, 0, 1);

  let isProtected = state.protected;
  let protSource = state.protectionSource;
  let protElapsed = state.protectionElapsedSec;
  let stressSec = state.challengeStressSec;
  let casualties = state.totalCasualties;
  let protectionJustStarted = false;
  let protectionJustEnded = false;
  let casualtyTriggered = false;
  let statusNote: string | null = null;

  // 1. Auto-trigger Sanctuary life-preservation guard when entering danger zone (prevents deaths ONLY, never auto-cleans)
  if (input.sanctuaryLock && !isProtected) {
    if (nh3 >= 0.8 || state.dissolvedO2 <= 3.8 || input.healthScore < 50) {
      isProtected = true;
      protSource = 'sanctuary';
      protElapsed = 0;
      protectionJustStarted = true;
      statusNote = '🛡️ 安心锁已守住生命底线：生物不会死亡，但水质与藻霉仍需你亲手清理恢复';
    }
  }

  // 2. Real-ecology diel Dissolved Oxygen ODE (24h aeration + day photosynthesis vs 24h bacteria + night plant respiration)
  const sat = computeDoSat(input.tempC);
  const kAer = (0.012 + 0.056 * flow) * (1 - 0.55 * duck);
  const fSat = uFlora / (uFlora + 9.0);
  const pPhoto = 0.115 * light * fSat;
  const rBio = 0.012 + 0.022 * mBio + 0.035 * nh3;
  const rFloraNight = 0.038 * (1 - light) * fSat;
  const rFauna = 0.009 * (lDiur * (0.7 + 0.3 * light) + lNoct * (1.1 - 0.15 * light));

  let dDo = kAer * (sat - state.dissolvedO2) + pPhoto + Math.max(0, input.tetraDoBonusPerSec ?? 0) - (rBio + rFloraNight + rFauna);
  let nextDo = state.dissolvedO2;
  if (isProtected) {
    if (protSource === 'sanctuary') {
      // Sanctuary only prevents fatal hypoxia (< 3.8); it does NOT magically aerate a clogged tank back to healthy DO!
      if (dDo < 0 && nextDo <= 3.8) dDo = 0;
      nextDo = clamp(nextDo + dDo * dt, 3.8, 10.5);
    } else {
      // Post-casualty grace briefly stabilizes lethal hypoxia floor at 4.2
      if (dDo < 0 && nextDo <= 4.2) dDo = 0;
      nextDo = clamp(nextDo + dDo * dt, 4.2, 10.5);
    }
  } else {
    nextDo = clamp(nextDo + dDo * dt, 1.5, 10.5);
  }

  // 3. Dynamic Carrying Capacity C_target & 45s EMA smoothing
  const fCapSat = uFlora / (uFlora + 7.5);
  const cBio = Math.min(
    3.2,
    3.0 * mBio * (0.85 + 0.3 * bMedia) * (1 - 0.35 * rAna) + (input.hasSpringtail ? 0.35 : 0)
  );
  const cFlora = 4.2 * fCapSat;
  const cOx = 1.6 * clamp((nextDo - 4.0) / 3.0, 0, 1);
  const mOx = nextDo >= 5.0 ? 1.0 : Math.max(0.6, 1 - 0.25 * (5.0 - nextDo));
  const mCrisis = Math.max(0.45, 1 - 0.35 * green - 0.25 * mold - 0.2 * planaria);
  const targetCapacity = clamp((2.8 + cBio + cFlora + cOx) * mCrisis * mOx, 1.5, 11.5);

  const alpha = 1 - Math.exp(-dt / 45.0);
  const nextCapacity = clamp(
    state.carryingCapacity + (targetCapacity - state.carryingCapacity) * alpha,
    1.5,
    11.5
  );

  const loadRatio = lBio / Math.max(0.5, nextCapacity);
  let overloaded = state.overloaded;
  if (overloaded) {
    if (loadRatio <= 0.98 && nextDo >= 5.4) {
      overloaded = false;
    }
  } else if (loadRatio > 1.05 || nextDo < 5.0) {
    overloaded = true;
  }

  // 4. Biochemistry deltas & protection release / Real Challenge casualty check
  let nh3Delta = 0;
  let no3Delta = 0;
  let greenWaterDelta = 0;
  let whiteMoldDelta = 0;
  const bioOx = nextDo >= 4.0
    ? 0.015 * Math.max(0.4, mBio) * clamp((nextDo - 3.5) / 2.5, 0.25, 1.0)
    : 0;

  if (isProtected) {
    protElapsed += dt;
    // Sanctuary & grace NEVER auto-clean greenWater or whiteMold; cap runaway NH3 at 1.2 while overloaded,
    // while allowing aerobic nitrification to clear NH3 once overload subsides.
    if (overloaded) {
      const drho = Math.max(0, loadRatio - 1.05);
      if (drho > 0) {
        const netRate = 0.016 * drho - bioOx * 0.35;
        if (netRate >= 0) {
          nh3Delta = nh3 < PROTECTED_AMMONIA_CAP ? Math.min(PROTECTED_AMMONIA_CAP - nh3, netRate * dt) : 0;
        } else {
          nh3Delta = -Math.min(nh3, -netRate * dt);
        }
      } else {
        nh3Delta = -Math.min(nh3, bioOx * dt);
      }
      no3Delta = 0.16 * drho * dt;
    } else {
      nh3Delta = -Math.min(nh3, bioOx * dt);
    }
    stressSec = Math.max(0, stressSec - dt * 2);

    const effNh3 = Math.max(0, nh3 + nh3Delta);
    if (effNh3 <= 0.25 && nextDo >= 6.0 && loadRatio <= 1.0 && !overloaded) {
      isProtected = false;
      protSource = null;
      protElapsed = 0;
      protectionJustEnded = true;
      statusNote = '✨ 水质与溶氧已回稳，生态应急缓冲自动解除';
    } else if (!input.sanctuaryLock && protElapsed >= CHALLENGE_GRACE_DURATION_SEC) {
      isProtected = false;
      protSource = null;
      protElapsed = 0;
      protectionJustEnded = true;
      statusNote = '⏳ 喘息保护期已满，请尽快改善水质或减轻生物负载';
    }
  } else {
    if (overloaded) {
      const drho = Math.max(0, loadRatio - 1.05);
      const netRate = 0.018 * drho - bioOx * 0.45;
      nh3Delta = netRate >= 0 ? netRate * dt : -Math.min(nh3, -netRate * dt);
      no3Delta = 0.22 * drho * dt;
    } else {
      nh3Delta = -Math.min(nh3, bioOx * dt);
    }

    if (!input.sanctuaryLock) {
      if (nh3 + nh3Delta >= 0.8 || nextDo <= 3.8) {
        stressSec += dt;
        if (stressSec >= CHALLENGE_CASUALTY_STRESS_SEC && lBio > 1.0) {
          casualtyTriggered = true;
          casualties += 1;
          nh3Delta += 0.08;
          stressSec = 0;
          isProtected = true;
          protSource = 'casualty_grace';
          protElapsed = 0;
          protectionJustStarted = true;
          statusNote = '🍃 有 1 只生灵因环境持续承压回归自然，已自动开启 1 日防团灭喘息缓冲';
        }
      } else {
        stressSec = Math.max(0, stressSec - dt * 0.5);
      }
    }
  }

  return {
    nextState: {
      carryingCapacity: Math.round(nextCapacity * 100) / 100,
      targetCapacity: Math.round(targetCapacity * 100) / 100,
      dissolvedO2: Math.round(nextDo * 100) / 100,
      loadRatio: Math.round(loadRatio * 100) / 100,
      overloaded,
      protected: isProtected,
      protectionSource: protSource,
      protectionElapsedSec: Math.round(protElapsed * 10) / 10,
      challengeStressSec: Math.round(stressSec * 10) / 10,
      totalCasualties: casualties,
    },
    nh3Delta,
    no3Delta,
    greenWaterDelta,
    whiteMoldDelta,
    protectionJustStarted,
    protectionJustEnded,
    casualtyTriggered,
    statusNote,
  };
}
