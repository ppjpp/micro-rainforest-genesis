import { describe, it, expect, vi } from 'vitest';
import {
  createInitialDramaState,
  drawDramaEmoteBubble,
  stepMicroDrama,
  type DramaContext,
  type DramaEmote,
} from '../src/engine/MicroDramaEngine';

function makeMockCtx() {
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    save: vi.fn(),
    restore: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

describe('MicroDramaEngine', () => {
  it('does not misfire when matching species are absent', () => {
    const emptyCtx: DramaContext = {
      presentSpecies: [],
      isNight: true,
      humidityPct: 50,
      hasOrchid: false,
      flowIntensity: 0.2,
    };
    const s0 = createInitialDramaState(0);
    const s1 = stepMicroDrama(s0, emptyCtx, 1);
    expect(s1.active).toBeNull();
    expect(s1.cooldownSec).toBeGreaterThanOrEqual(18);
  });

  it('triggers matching micro-drama after cooldown and finishes naturally', () => {
    const richCtx: DramaContext = {
      presentSpecies: ['vampire_crab', 'mystery_snail', 'cobalt_dart', 'morpho'],
      isNight: false,
      humidityPct: 84,
      hasOrchid: true,
      flowIntensity: 1.1,
    };

    let state = createInitialDramaState(1);
    state = stepMicroDrama(state, richCtx, 1.5);
    expect(state.active).not.toBeNull();
    expect(state.active?.id).toBe('crab_vs_snail_standoff');

    // Step beyond duration -> ends and enters cooldown
    state = stepMicroDrama(state, richCtx, 6);
    expect(state.active).toBeNull();
    expect(state.cooldownSec).toBeGreaterThanOrEqual(18);
  });

  it('draws pixel emote bubbles for all 5 emotes', () => {
    const emotes: DramaEmote[] = ['music', 'heart', 'sparkle', 'alert', 'bubble'];
    for (let i = 0; i < emotes.length; i++) {
      const ctx = makeMockCtx();
      drawDramaEmoteBubble(ctx, 120, 80, emotes[i], 1.2);
      expect(ctx.save).toHaveBeenCalledTimes(1);
      expect(ctx.fillRect).toHaveBeenCalled();
      expect(ctx.strokeRect).toHaveBeenCalledTimes(1);
      expect(ctx.restore).toHaveBeenCalledTimes(1);
    }
  });
});
