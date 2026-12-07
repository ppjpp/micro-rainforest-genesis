export type DramaId =
  | 'crab_vs_snail_standoff'
  | 'frog_chorus_duet'
  | 'newt_shrimp_encounter'
  | 'morpho_orchid_kiss'
  | 'goby_waterfall_climb';

export type DramaEmote = 'music' | 'heart' | 'sparkle' | 'alert' | 'bubble';

export interface DramaContext {
  presentSpecies: readonly string[];
  isNight: boolean;
  humidityPct: number;
  hasOrchid: boolean;
  flowIntensity: number;
}

export interface ActiveMicroDrama {
  id: DramaId;
  caption: string;
  primarySpecies: string;
  emote: DramaEmote;
  elapsedSec: number;
  durationSec: number;
}

export interface MicroDramaState {
  active: ActiveMicroDrama | null;
  cooldownSec: number;
  rotationIndex: number;
}

interface DramaSpec {
  id: DramaId;
  caption: string;
  primarySpecies: string;
  emote: DramaEmote;
  durationSec: number;
  canTrigger: (ctx: DramaContext) => boolean;
}

function hasSpecies(list: readonly string[], id: string): boolean {
  for (let i = 0; i < list.length; i++) {
    if (list[i] === id) return true;
  }
  return false;
}

const DRAMA_SPECS: readonly DramaSpec[] = [
  {
    id: 'crab_vs_snail_standoff',
    caption: '紫螯小泽蟹偶遇黄金螺，举螯礼貌打招呼',
    primarySpecies: 'vampire_crab',
    emote: 'alert',
    durationSec: 4.8,
    canTrigger: (ctx) =>
      hasSpecies(ctx.presentSpecies, 'vampire_crab') &&
      hasSpecies(ctx.presentSpecies, 'mystery_snail'),
  },
  {
    id: 'frog_chorus_duet',
    caption: '双箭毒蛙乘着湿润林风低声二重唱',
    primarySpecies: 'cobalt_dart',
    emote: 'music',
    durationSec: 5.5,
    canTrigger: (ctx) =>
      ctx.humidityPct >= 75 &&
      (hasSpecies(ctx.presentSpecies, 'cobalt_dart') ||
        hasSpecies(ctx.presentSpecies, 'golden_dart')),
  },
  {
    id: 'newt_shrimp_encounter',
    caption: '红腹蝾螈优雅游过樱花虾群，小虾轻盈让路',
    primarySpecies: 'fire_newt',
    emote: 'heart',
    durationSec: 5.0,
    canTrigger: (ctx) =>
      hasSpecies(ctx.presentSpecies, 'fire_newt') &&
      hasSpecies(ctx.presentSpecies, 'cherry_shrimp'),
  },
  {
    id: 'morpho_orchid_kiss',
    caption: '晴昼蓝闪蝶轻落石斛兰花簇振翅采蜜',
    primarySpecies: 'morpho',
    emote: 'sparkle',
    durationSec: 5.8,
    canTrigger: (ctx) =>
      !ctx.isNight && ctx.hasOrchid && hasSpecies(ctx.presentSpecies, 'morpho'),
  },
  {
    id: 'goby_waterfall_climb',
    caption: '攀岩虾虎贴石逆流轻跃，激起细氧珠',
    primarySpecies: 'stiphodon_goby',
    emote: 'bubble',
    durationSec: 4.5,
    canTrigger: (ctx) =>
      ctx.flowIntensity >= 0.7 && hasSpecies(ctx.presentSpecies, 'stiphodon_goby'),
  },
];

export function createInitialDramaState(initialCooldownSec = 20): MicroDramaState {
  return {
    active: null,
    cooldownSec: Math.max(0, initialCooldownSec),
    rotationIndex: 0,
  };
}

export function stepMicroDrama(
  state: MicroDramaState,
  ctx: DramaContext,
  dtSec: number
): MicroDramaState {
  const dt = Math.max(0, Math.min(10, dtSec));

  if (state.active) {
    const nextElapsed = state.active.elapsedSec + dt;
    if (nextElapsed >= state.active.durationSec) {
      const nextCooldown = 18 + ((state.rotationIndex * 5) % 13);
      return {
        active: null,
        cooldownSec: nextCooldown,
        rotationIndex: state.rotationIndex + 1,
      };
    }
    return {
      ...state,
      active: {
        ...state.active,
        elapsedSec: Math.round(nextElapsed * 100) / 100,
      },
    };
  }

  const remaining = state.cooldownSec - dt;
  if (remaining > 0) {
    return { ...state, cooldownSec: Math.round(remaining * 100) / 100 };
  }

  for (let offset = 0; offset < DRAMA_SPECS.length; offset++) {
    const idx = (state.rotationIndex + offset) % DRAMA_SPECS.length;
    const spec = DRAMA_SPECS[idx];
    if (spec.canTrigger(ctx)) {
      return {
        active: {
          id: spec.id,
          caption: spec.caption,
          primarySpecies: spec.primarySpecies,
          emote: spec.emote,
          elapsedSec: 0,
          durationSec: spec.durationSec,
        },
        cooldownSec: 0,
        rotationIndex: idx + 1,
      };
    }
  }

  return {
    ...state,
    cooldownSec: 18,
  };
}

export function drawDramaEmoteBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  emote: DramaEmote,
  elapsedSec: number
): void {
  const bobY = y - 14 + Math.sin(elapsedSec * 4.5) * 2;
  const bx = Math.round(x - 6);
  const by = Math.round(bobY - 5);

  ctx.save();

  // Compact 12x10 pixel speech bubble
  ctx.fillStyle = 'rgba(18, 24, 30, 0.84)';
  ctx.fillRect(bx, by, 12, 10);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 0.5, by + 0.5, 11, 9);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fillRect(bx + 5, by + 10, 2, 2);

  // Inner pixel glyph by emote
  if (emote === 'music') {
    ctx.fillStyle = '#7ef5d8';
    ctx.fillRect(bx + 4, by + 3, 1, 5);
    ctx.fillRect(bx + 5, by + 3, 3, 1);
    ctx.fillRect(bx + 7, by + 3, 1, 4);
    ctx.fillRect(bx + 3, by + 7, 2, 1);
    ctx.fillRect(bx + 6, by + 6, 2, 1);
  } else if (emote === 'heart') {
    ctx.fillStyle = '#ff6b8b';
    ctx.fillRect(bx + 3, by + 3, 2, 2);
    ctx.fillRect(bx + 7, by + 3, 2, 2);
    ctx.fillRect(bx + 4, by + 5, 4, 2);
    ctx.fillRect(bx + 5, by + 7, 2, 1);
  } else if (emote === 'sparkle') {
    ctx.fillStyle = '#ffe27a';
    ctx.fillRect(bx + 5, by + 2, 2, 6);
    ctx.fillRect(bx + 3, by + 4, 6, 2);
  } else if (emote === 'alert') {
    ctx.fillStyle = '#ffd15c';
    ctx.fillRect(bx + 5, by + 2, 2, 4);
    ctx.fillRect(bx + 5, by + 7, 2, 1);
  } else {
    ctx.fillStyle = '#8ef2ff';
    ctx.fillRect(bx + 4, by + 4, 3, 3);
    ctx.fillRect(bx + 7, by + 2, 2, 2);
  }

  ctx.restore();
}
