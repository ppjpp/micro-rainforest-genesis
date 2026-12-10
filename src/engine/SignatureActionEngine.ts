export type SignatureSpeciesId =
  | 'mystery_snail'
  | 'cherry_shrimp'
  | 'amano_shrimp'
  | 'neon_tetra'
  | 'otocinclus'
  | 'vampire_crab'
  | 'fire_newt'
  | 'stiphodon_goby'
  | 'glow_jelly'
  | 'rubber_isopod'
  | 'cobalt_dart'
  | 'golden_dart'
  | 'glass_frog'
  | 'morpho';

export type SignatureActionKind =
  | 'snail_bubble_greet'
  | 'shrimp_tail_flick'
  | 'tetra_flash_turn'
  | 'oto_algae_scrub'
  | 'crab_claw_salute'
  | 'newt_breath_rise'
  | 'newt_belly_nod'
  | 'goby_double_hop'
  | 'jelly_biolum_pulse'
  | 'isopod_shy_roll'
  | 'frog_throat_croak'
  | 'frog_sleep_bubble'
  | 'glass_heart_glow'
  | 'morpho_scale_flutter';

export type SignatureAudioCue = 'croak' | 'drop' | 'chime' | null;

export interface SignatureTriggerOptions {
  isSleeping?: boolean;
  isUnderwater?: boolean;
}

export interface ActiveSignatureAction {
  species: SignatureSpeciesId;
  kind: SignatureActionKind;
  startedAtSec: number;
  durationSec: number;
  isSleeping: boolean;
  isUnderwater: boolean;
  caption: string;
}

export interface SignatureActionState {
  activeBySpecies: Record<string, ActiveSignatureAction>;
  lastTriggeredAt: Record<string, number>;
}

export interface SignatureTriggerResult {
  nextState: SignatureActionState;
  triggered: boolean;
  action: ActiveSignatureAction | null;
  caption: string | null;
}

export interface SignaturePoseTransform {
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
  rotationRad: number;
  flashBoost: number;
  forceBallRoll?: boolean;
  forceWaveFrame?: boolean;
  forceHopFrame?: boolean;
  heartPulseRate?: number;
  audioCue?: SignatureAudioCue;
}

export const SIGNATURE_COOLDOWN_SEC = 2.5;

const SPECIES_ALIAS_MAP: Record<string, SignatureSpeciesId> = {
  mystery_snail: 'mystery_snail',
  snail: 'mystery_snail',
  cherry_shrimp: 'cherry_shrimp',
  shrimp: 'cherry_shrimp',
  amano_shrimp: 'amano_shrimp',
  amano: 'amano_shrimp',
  neon_tetra: 'neon_tetra',
  ember_tetra: 'neon_tetra',
  tetra: 'neon_tetra',
  otocinclus: 'otocinclus',
  oto: 'otocinclus',
  vampire_crab: 'vampire_crab',
  crab: 'vampire_crab',
  fire_newt: 'fire_newt',
  newt: 'fire_newt',
  stiphodon_goby: 'stiphodon_goby',
  goby: 'stiphodon_goby',
  glow_jelly: 'glow_jelly',
  jelly: 'glow_jelly',
  rubber_isopod: 'rubber_isopod',
  isopod: 'rubber_isopod',
  cobalt_dart: 'cobalt_dart',
  cobalt: 'cobalt_dart',
  cobalt_frog: 'cobalt_dart',
  golden_dart: 'golden_dart',
  golden: 'golden_dart',
  golden_frog: 'golden_dart',
  glass_frog: 'glass_frog',
  morpho: 'morpho',
  blue_morpho: 'morpho',
};

export function normalizeSignatureSpecies(speciesId: string): SignatureSpeciesId | null {
  if (typeof speciesId !== 'string') return null;
  const key = speciesId.trim().toLowerCase();
  if (!key) return null;
  const mapped = SPECIES_ALIAS_MAP[key];
  return mapped || null;
}

export function createSignatureActionState(): SignatureActionState {
  return {
    activeBySpecies: {},
    lastTriggeredAt: {},
  };
}

function resolveActionSpec(
  species: SignatureSpeciesId,
  options?: SignatureTriggerOptions
): { kind: SignatureActionKind; durationSec: number; caption: string; isSleeping: boolean; isUnderwater: boolean } {
  const isSleeping = Boolean(options && options.isSleeping);
  const isUnderwater = Boolean(options && options.isUnderwater);

  if (species === 'mystery_snail') {
    return {
      kind: 'snail_bubble_greet',
      durationSec: 1.5,
      caption: '黄金神秘螺轻抬螺旋壳，伸长触角吐出一串银白水泡',
      isSleeping: false,
      isUnderwater: true,
    };
  }
  if (species === 'cherry_shrimp') {
    return {
      kind: 'shrimp_tail_flick',
      durationSec: 1.4,
      caption: '极火樱花虾弓背弹尾小跳，长须轻抖扬起细沙',
      isSleeping: false,
      isUnderwater: true,
    };
  }
  if (species === 'amano_shrimp') {
    return {
      kind: 'shrimp_tail_flick',
      durationSec: 1.4,
      caption: '大和藻虾轻弹尾扇跃起，在底沙上抖动透明长须',
      isSleeping: false,
      isUnderwater: true,
    };
  }
  if (species === 'neon_tetra') {
    return {
      kind: 'tetra_flash_turn',
      durationSec: 1.45,
      caption: '红绿灯鱼齐刷刷折返闪游，电光青蓝背线掠过水面',
      isSleeping: false,
      isUnderwater: true,
    };
  }
  if (species === 'otocinclus') {
    return {
      kind: 'oto_algae_scrub',
      durationSec: 1.45,
      caption: '小精灵鱼贴着湿石高频摆尾，认真擦亮一小片青苔',
      isSleeping: false,
      isUnderwater: true,
    };
  }
  if (species === 'vampire_crab') {
    return {
      kind: 'crab_claw_salute',
      durationSec: 1.55,
      caption: '紫螯小泽蟹高举双钳连挥两下，金眼闪过一道微光',
      isSleeping: false,
      isUnderwater: false,
    };
  }
  if (species === 'fire_newt') {
    if (isUnderwater) {
      return {
        kind: 'newt_breath_rise',
        durationSec: 1.55,
        caption: '红腹蝾螈优雅摆尾上浮换气，吐出一颗圆润水泡',
        isSleeping: false,
        isUnderwater: true,
      };
    }
    return {
      kind: 'newt_belly_nod',
      durationSec: 1.5,
      caption: '红腹蝾螈昂起小脑袋，亮出朱红喉腹轻轻点了两下',
      isSleeping: false,
      isUnderwater: false,
    };
  }
  if (species === 'stiphodon_goby') {
    return {
      kind: 'goby_double_hop',
      durationSec: 1.45,
      caption: '攀岩虾虎刷地展开彩鳍，踩着湿润溪石二连小蹦',
      isSleeping: false,
      isUnderwater: true,
    };
  }
  if (species === 'glow_jelly') {
    return {
      kind: 'jelly_biolum_pulse',
      durationSec: 1.6,
      caption: '星萤水母轻舒透明伞盖，绽出一圈幽蓝紫水下萤光',
      isSleeping: false,
      isUnderwater: true,
    };
  }
  if (species === 'rubber_isopod') {
    return {
      kind: 'isopod_shy_roll',
      durationSec: 1.5,
      caption: '小黄鸭等足虫害羞地团成小圆球，半秒后又探头溜开',
      isSleeping: false,
      isUnderwater: false,
    };
  }
  if (species === 'cobalt_dart') {
    if (isSleeping) {
      return {
        kind: 'frog_sleep_bubble',
        durationSec: 1.5,
        caption: '钴蓝箭毒蛙正安稳小憩，睡梦中轻呼出一个柔和气囊',
        isSleeping: true,
        isUnderwater: false,
      };
    }
    return {
      kind: 'frog_throat_croak',
      durationSec: 1.55,
      caption: '钴蓝箭毒蛙鼓起鸣囊轻颤两下，散开一圈清润声波',
      isSleeping: false,
      isUnderwater: false,
    };
  }
  if (species === 'golden_dart') {
    if (isSleeping) {
      return {
        kind: 'frog_sleep_bubble',
        durationSec: 1.5,
        caption: '黄金箭毒蛙蜷在苔藓上打盹，睡梦里微微缩了缩脚',
        isSleeping: true,
        isUnderwater: false,
      };
    }
    return {
      kind: 'frog_throat_croak',
      durationSec: 1.55,
      caption: '黄金箭毒蛙轻垫脚步鼓囊鸣唱，林间泛起微光波纹',
      isSleeping: false,
      isUnderwater: false,
    };
  }
  if (species === 'glass_frog') {
    return {
      kind: 'glass_heart_glow',
      durationSec: 1.6,
      caption: '透明玻璃蛙微抬玉透肚皮，粉色小心脏轻快跳动两下',
      isSleeping: false,
      isUnderwater: false,
    };
  }
  return {
    kind: 'morpho_scale_flutter',
    durationSec: 1.6,
    caption: '蓝闪蝶原地悬停慢拍双翅，洒下几粒微闪的蓝金鳞粉',
    isSleeping: false,
    isUnderwater: false,
  };
}

export function triggerSignatureAction(
  state: SignatureActionState,
  speciesId: string,
  nowSec: number,
  options?: SignatureTriggerOptions
): SignatureTriggerResult {
  const species = normalizeSignatureSpecies(speciesId);
  const safeNow = Number.isFinite(nowSec) ? nowSec : 0;
  if (!species) {
    return {
      nextState: state,
      triggered: false,
      action: null,
      caption: null,
    };
  }

  const prevTime = state.lastTriggeredAt[species];
  const existing = state.activeBySpecies[species] || null;
  if (prevTime !== undefined && safeNow - prevTime < SIGNATURE_COOLDOWN_SEC && safeNow >= prevTime) {
    return {
      nextState: state,
      triggered: false,
      action: existing,
      caption: null,
    };
  }

  const spec = resolveActionSpec(species, options);
  const action: ActiveSignatureAction = {
    species,
    kind: spec.kind,
    startedAtSec: safeNow,
    durationSec: spec.durationSec,
    isSleeping: spec.isSleeping,
    isUnderwater: spec.isUnderwater,
    caption: spec.caption,
  };

  const nextActive: Record<string, ActiveSignatureAction> = {};
  const activeKeys = Object.keys(state.activeBySpecies);
  for (let i = 0; i < activeKeys.length; i++) {
    const k = activeKeys[i];
    nextActive[k] = state.activeBySpecies[k];
  }
  nextActive[species] = action;

  const nextLast: Record<string, number> = {};
  const lastKeys = Object.keys(state.lastTriggeredAt);
  for (let i = 0; i < lastKeys.length; i++) {
    const k = lastKeys[i];
    nextLast[k] = state.lastTriggeredAt[k];
  }
  nextLast[species] = safeNow;

  return {
    nextState: {
      activeBySpecies: nextActive,
      lastTriggeredAt: nextLast,
    },
    triggered: true,
    action,
    caption: action.caption,
  };
}

export function stepSignatureActions(
  state: SignatureActionState,
  nowSec: number
): SignatureActionState {
  const safeNow = Number.isFinite(nowSec) ? nowSec : 0;
  const activeKeys = Object.keys(state.activeBySpecies);
  let changed = false;
  const nextActive: Record<string, ActiveSignatureAction> = {};

  for (let i = 0; i < activeKeys.length; i++) {
    const k = activeKeys[i];
    const act = state.activeBySpecies[k];
    if (!act) {
      changed = true;
      continue;
    }
    const elapsed = safeNow - act.startedAtSec;
    if (elapsed >= 0 && elapsed < act.durationSec) {
      nextActive[k] = act;
    } else {
      changed = true;
    }
  }

  if (!changed) return state;
  return {
    activeBySpecies: nextActive,
    lastTriggeredAt: state.lastTriggeredAt,
  };
}

export function getActiveSignatureAction(
  state: SignatureActionState,
  speciesId: string
): ActiveSignatureAction | null {
  const species = normalizeSignatureSpecies(speciesId);
  if (!species) return null;
  return state.activeBySpecies[species] || null;
}

function neutralPose(): SignaturePoseTransform {
  return {
    offsetX: 0,
    offsetY: 0,
    scaleX: 1,
    scaleY: 1,
    rotationRad: 0,
    flashBoost: 0,
    audioCue: null,
  };
}

export function computeSignaturePose(
  action: ActiveSignatureAction | null,
  nowSec: number
): SignaturePoseTransform {
  if (!action || !Number.isFinite(nowSec)) return neutralPose();
  const elapsed = nowSec - action.startedAtSec;
  if (elapsed < 0 || elapsed >= action.durationSec) return neutralPose();

  const p = Math.max(0, Math.min(1, elapsed / Math.max(0.1, action.durationSec)));
  const env = Math.sin(p * Math.PI);

  switch (action.kind) {
    case 'snail_bubble_greet': {
      return {
        offsetX: 0,
        offsetY: -1.4 * env,
        scaleX: 1 + 0.04 * env,
        scaleY: 1 + 0.06 * env,
        rotationRad: Math.sin(p * Math.PI * 2) * 0.06,
        flashBoost: 0.25 * env,
        audioCue: 'drop',
      };
    }
    case 'shrimp_tail_flick': {
      const hopPhase = p < 0.65 ? Math.sin((p / 0.65) * Math.PI) : 0;
      const tailShake = p >= 0.45 ? Math.sin(p * Math.PI * 10) * 0.6 * (1 - p) : 0;
      return {
        offsetX: -2.2 * hopPhase + tailShake,
        offsetY: -4.2 * hopPhase,
        scaleX: 1 + 0.08 * hopPhase,
        scaleY: 1 - 0.06 * hopPhase,
        rotationRad: -0.14 * hopPhase,
        flashBoost: 0.32 * env,
        audioCue: 'drop',
      };
    }
    case 'tetra_flash_turn': {
      const turn = p < 0.55 ? Math.sin((p / 0.55) * Math.PI * 2) : 0;
      return {
        offsetX: turn * 5.2,
        offsetY: -1.2 * Math.sin(p * Math.PI * 2),
        scaleX: 1 + 0.06 * Math.abs(turn),
        scaleY: 1,
        rotationRad: turn * 0.1,
        flashBoost: p < 0.6 ? Math.sin((p / 0.6) * Math.PI) : 0.15 * (1 - p),
        audioCue: 'chime',
      };
    }
    case 'oto_algae_scrub': {
      const wiggle = Math.sin(p * Math.PI * 14) * env;
      return {
        offsetX: wiggle * 1.4,
        offsetY: Math.abs(wiggle) * -0.6,
        scaleX: 1 + 0.04 * Math.abs(wiggle),
        scaleY: 1,
        rotationRad: wiggle * 0.12,
        flashBoost: 0.24 * env,
        audioCue: null,
      };
    }
    case 'crab_claw_salute': {
      const waveBounce = Math.abs(Math.sin(p * Math.PI * 2));
      return {
        offsetX: 0,
        offsetY: -1.6 * waveBounce,
        scaleX: 1 + 0.05 * env,
        scaleY: 1 + 0.06 * waveBounce,
        rotationRad: Math.sin(p * Math.PI * 4) * 0.07,
        flashBoost: 0.45 * waveBounce,
        forceWaveFrame: true,
        audioCue: 'chime',
      };
    }
    case 'newt_breath_rise': {
      return {
        offsetX: Math.sin(p * Math.PI * 3) * 2.2 * env,
        offsetY: -5.4 * env,
        scaleX: 1 + 0.04 * env,
        scaleY: 1,
        rotationRad: -0.18 * env + Math.sin(p * Math.PI * 4) * 0.06,
        flashBoost: 0.3 * env,
        audioCue: 'drop',
      };
    }
    case 'newt_belly_nod': {
      const nod = Math.abs(Math.sin(p * Math.PI * 2));
      return {
        offsetX: 0,
        offsetY: -1.3 * nod,
        scaleX: 1,
        scaleY: 1 + 0.07 * nod,
        rotationRad: -0.1 * nod,
        flashBoost: 0.38 * nod,
        audioCue: null,
      };
    }
    case 'goby_double_hop': {
      const bounce = Math.abs(Math.sin(p * Math.PI * 2));
      return {
        offsetX: p * 3.4,
        offsetY: -3.8 * bounce,
        scaleX: 1 + 0.07 * bounce,
        scaleY: 1 - 0.05 * bounce,
        rotationRad: -0.08 * bounce,
        flashBoost: 0.35 * bounce,
        forceHopFrame: true,
        audioCue: 'drop',
      };
    }
    case 'jelly_biolum_pulse': {
      const pulse = Math.sin(p * Math.PI * 2);
      return {
        offsetX: Math.sin(p * Math.PI * 2) * 1.1,
        offsetY: -3.6 * env,
        scaleX: 1 + 0.12 * pulse,
        scaleY: 1 - 0.1 * pulse,
        rotationRad: Math.sin(p * Math.PI * 2) * 0.05,
        flashBoost: 0.72 * env,
        audioCue: 'chime',
      };
    }
    case 'isopod_shy_roll': {
      const rolling = elapsed <= 0.55;
      if (rolling) {
        const rollP = Math.min(1, elapsed / 0.55);
        return {
          offsetX: Math.sin(rollP * Math.PI * 2) * 0.7,
          offsetY: 0,
          scaleX: 0.92,
          scaleY: 0.92,
          rotationRad: Math.sin(rollP * Math.PI) * 0.14,
          flashBoost: 0.2,
          forceBallRoll: true,
          audioCue: null,
        };
      }
      const scurryP = Math.min(1, (elapsed - 0.55) / Math.max(0.1, action.durationSec - 0.55));
      return {
        offsetX: Math.sin(scurryP * Math.PI) * 3.2,
        offsetY: -0.5 * Math.abs(Math.sin(scurryP * Math.PI * 4)),
        scaleX: 1.03,
        scaleY: 0.98,
        rotationRad: 0,
        flashBoost: 0.22 * (1 - scurryP),
        forceBallRoll: false,
        audioCue: null,
      };
    }
    case 'frog_sleep_bubble': {
      const breathe = Math.sin(p * Math.PI * 2);
      return {
        offsetX: 0,
        offsetY: -0.4 * Math.max(0, breathe),
        scaleX: 1 + 0.03 * breathe,
        scaleY: 1 + 0.04 * Math.max(0, breathe),
        rotationRad: 0,
        flashBoost: 0.14 * env,
        audioCue: null,
      };
    }
    case 'frog_throat_croak': {
      const pulse = Math.abs(Math.sin(p * Math.PI * 2));
      return {
        offsetX: 0,
        offsetY: -1.6 * pulse,
        scaleX: 1 + 0.08 * pulse,
        scaleY: 1 + 0.06 * pulse,
        rotationRad: -0.05 * pulse,
        flashBoost: 0.36 * pulse,
        audioCue: 'croak',
      };
    }
    case 'glass_heart_glow': {
      const beat = Math.abs(Math.sin(p * Math.PI * 3));
      return {
        offsetX: 0,
        offsetY: -1.1 * env,
        scaleX: 1 + 0.03 * beat,
        scaleY: 1 + 0.05 * env,
        rotationRad: 0,
        flashBoost: 0.42 * beat,
        heartPulseRate: 3.4,
        audioCue: 'chime',
      };
    }
    case 'morpho_scale_flutter':
    default: {
      const flap = Math.sin(p * Math.PI * 4);
      return {
        offsetX: Math.sin(p * Math.PI * 2) * 1.6,
        offsetY: -2.6 * env + flap * 0.8,
        scaleX: 1 + 0.1 * flap,
        scaleY: 1 + 0.04 * env,
        rotationRad: Math.sin(p * Math.PI * 2) * 0.08,
        flashBoost: 0.55 * env,
        audioCue: 'chime',
      };
    }
  }
}

export function drawSignatureActionFx(
  ctx: CanvasRenderingContext2D | null,
  x: number,
  y: number,
  action: ActiveSignatureAction | null,
  nowSec: number
): void {
  if (!ctx || !action) return;
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(nowSec)) return;
  const elapsed = nowSec - action.startedAtSec;
  if (elapsed < 0 || elapsed > action.durationSec) return;

  const p = Math.max(0, Math.min(1, elapsed / Math.max(0.1, action.durationSec)));
  const fade = Math.max(0, Math.sin(p * Math.PI));
  const cx = Math.round(x);
  const cy = Math.round(y);

  ctx.save();

  if (action.kind === 'snail_bubble_greet') {
    for (let i = 0; i < 3; i++) {
      const bp = Math.max(0, Math.min(1, p * 1.25 - i * 0.16));
      if (bp <= 0) continue;
      const bx = Math.round(cx - 5 + i * 2 + Math.sin(bp * 6 + i) * 1.8);
      const by = Math.round(cy - 6 - bp * 14);
      ctx.fillStyle = `rgba(226, 252, 255, ${(fade * 0.9).toFixed(2)})`;
      ctx.fillRect(bx, by, i === 0 ? 2 : 1, i === 0 ? 2 : 1);
      ctx.fillStyle = `rgba(255, 255, 255, ${(fade * 0.95).toFixed(2)})`;
      ctx.fillRect(bx, by, 1, 1);
    }
  } else if (action.kind === 'shrimp_tail_flick') {
    for (let i = 0; i < 3; i++) {
      const dx = Math.round(cx + (i - 1) * 4 + (i - 1) * p * 3);
      const dy = Math.round(cy + 1 - Math.sin(p * Math.PI) * (3 + i));
      ctx.fillStyle = `rgba(226, 206, 162, ${(fade * 0.85).toFixed(2)})`;
      ctx.fillRect(dx, dy, 2, 1);
    }
    ctx.fillStyle = `rgba(255, 240, 214, ${(fade * 0.9).toFixed(2)})`;
    ctx.fillRect(cx - 4, cy - 5, 1, 1);
  } else if (action.kind === 'tetra_flash_turn') {
    for (let i = 0; i < 4; i++) {
      const tx = Math.round(cx + 3 + i * 3);
      const ty = Math.round(cy - 2 + Math.sin(p * 10 + i) * 1.4);
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(66, 245, 255, ${(fade * (0.9 - i * 0.16)).toFixed(2)})`
          : `rgba(255, 77, 106, ${(fade * (0.8 - i * 0.15)).toFixed(2)})`;
      ctx.fillRect(tx, ty, 2, 1);
    }
  } else if (action.kind === 'oto_algae_scrub') {
    for (let i = 0; i < 3; i++) {
      const gx = Math.round(cx - 4 + i * 4 + Math.sin(p * 12 + i) * 1.5);
      const gy = Math.round(cy - 1 - p * (5 + i * 2));
      ctx.fillStyle = `rgba(128, 250, 174, ${(fade * 0.92).toFixed(2)})`;
      ctx.fillRect(gx, gy, 1, 1);
    }
  } else if (action.kind === 'crab_claw_salute') {
    const glint = Math.abs(Math.sin(p * Math.PI * 2));
    const gx = cx;
    const gy = cy - 9;
    ctx.fillStyle = `rgba(255, 236, 118, ${(glint * 0.95).toFixed(2)})`;
    ctx.fillRect(gx - 2, gy, 5, 1);
    ctx.fillRect(gx, gy - 2, 1, 5);
    ctx.fillStyle = `rgba(255, 255, 255, ${(glint * 0.95).toFixed(2)})`;
    ctx.fillRect(gx, gy, 1, 1);
  } else if (action.kind === 'newt_breath_rise') {
    for (let i = 0; i < 2; i++) {
      const bx = Math.round(cx - 4 + i * 3 + Math.sin(p * 6 + i) * 1.5);
      const by = Math.round(cy - 6 - p * (11 + i * 4));
      ctx.fillStyle = `rgba(214, 252, 255, ${(fade * 0.92).toFixed(2)})`;
      ctx.fillRect(bx, by, 2, 2);
    }
  } else if (action.kind === 'newt_belly_nod') {
    const pulse = Math.abs(Math.sin(p * Math.PI * 2));
    ctx.fillStyle = `rgba(255, 96, 56, ${(pulse * 0.85).toFixed(2)})`;
    ctx.fillRect(cx - 3, cy - 3, 2, 1);
    ctx.fillRect(cx + 1, cy - 2, 2, 1);
  } else if (action.kind === 'goby_double_hop') {
    for (let i = 0; i < 3; i++) {
      const sx = Math.round(cx - 5 + i * 5);
      const sy = Math.round(cy - 2 - Math.abs(Math.sin(p * Math.PI * 2)) * (4 + i));
      ctx.fillStyle = `rgba(202, 250, 255, ${(fade * 0.9).toFixed(2)})`;
      ctx.fillRect(sx, sy, 1, 1);
    }
  } else if (action.kind === 'jelly_biolum_pulse') {
    const rad = Math.max(3, Math.round(4 + p * 12));
    ctx.strokeStyle = `rgba(92, 240, 255, ${(fade * 0.88).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy - 3, rad, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const ang = p * 5 + (i * Math.PI) / 2;
      const px = Math.round(cx + Math.cos(ang) * (4 + p * 6));
      const py = Math.round(cy - 2 + Math.sin(ang) * (3 + p * 4));
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(142, 252, 255, ${(fade * 0.95).toFixed(2)})`
          : `rgba(182, 162, 255, ${(fade * 0.9).toFixed(2)})`;
      ctx.fillRect(px, py, 1, 1);
    }
  } else if (action.kind === 'isopod_shy_roll') {
    for (let i = 0; i < 2; i++) {
      const dx = Math.round(cx + (i === 0 ? -5 : 4) * (0.5 + p * 0.6));
      const dy = Math.round(cy - 1 - p * 3);
      ctx.fillStyle = `rgba(218, 206, 182, ${(fade * 0.8).toFixed(2)})`;
      ctx.fillRect(dx, dy, 2, 1);
    }
  } else if (action.kind === 'frog_throat_croak') {
    const rad = Math.max(2, Math.round(4 + p * 11));
    ctx.strokeStyle = `rgba(126, 245, 226, ${(fade * 0.85).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy - 6, rad, 0, Math.PI * 2);
    ctx.stroke();
  } else if (action.kind === 'frog_sleep_bubble') {
    const rad = Math.max(1, Math.round(1.5 + Math.sin(p * Math.PI) * 2.2));
    const bx = Math.round(cx + 5);
    const by = Math.round(cy - 6 - p * 4);
    ctx.strokeStyle = `rgba(214, 247, 255, ${(fade * 0.82).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(bx, by, rad, 0, Math.PI * 2);
    ctx.stroke();
  } else if (action.kind === 'glass_heart_glow') {
    const beat = Math.abs(Math.sin(p * Math.PI * 3));
    ctx.fillStyle = `rgba(255, 98, 138, ${(0.45 + beat * 0.55).toFixed(2)})`;
    ctx.fillRect(cx - 1, cy - 5, 2, 2);
    ctx.strokeStyle = `rgba(255, 174, 198, ${(beat * 0.65).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy - 4, Math.round(4 + beat * 3), 0, Math.PI * 2);
    ctx.stroke();
  } else if (action.kind === 'morpho_scale_flutter') {
    for (let i = 0; i < 4; i++) {
      const mx = Math.round(cx - 6 + i * 4 + Math.sin(p * 8 + i * 1.5) * 2);
      const my = Math.round(cy - 3 + p * (6 + i * 2));
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(76, 224, 255, ${(fade * 0.95).toFixed(2)})`
          : `rgba(255, 228, 120, ${(fade * 0.92).toFixed(2)})`;
      ctx.fillRect(mx, my, 1, 1);
    }
  }

  ctx.restore();
}
