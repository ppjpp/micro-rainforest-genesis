import { describe, it, expect, vi } from 'vitest';
import {
  drawActiveWeatherParticles,
  drawWeatherSkyBackdrop,
  type SkyWeatherKind,
} from '../src/pixel/WeatherSkyFx';

function makeMinimalMockCtx() {
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    save: vi.fn(),
    restore: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
  } as unknown as CanvasRenderingContext2D;
}

describe('WeatherSkyFx', () => {
  it('draws sky backdrop and active weather particles safely across all 5 weather kinds', () => {
    const weathers: SkyWeatherKind[] = [
      'morning_mist',
      'sunny_dappled',
      'tropical_shower',
      'amber_dusk',
      'starry_night',
    ];

    for (let i = 0; i < weathers.length; i++) {
      const ctx = makeMinimalMockCtx();
      drawWeatherSkyBackdrop(ctx, 420, 190, weathers[i], weathers[i] === 'starry_night' ? 1.5 : 0.4, 3.2);
      expect(ctx.save).toHaveBeenCalledTimes(1);
      expect(ctx.restore).toHaveBeenCalledTimes(1);
      expect(ctx.fillRect).toHaveBeenCalled();

      const pCtx = makeMinimalMockCtx();
      drawActiveWeatherParticles(pCtx, 420, 190, weathers[i], 3.2);
      expect(pCtx.save).toHaveBeenCalledTimes(1);
      expect(pCtx.restore).toHaveBeenCalledTimes(1);
    }
  });
});
