import { describe, it, expect, vi } from 'vitest';
import {
  drawCanopyMistRibbons,
  drawTyndallSunbeams,
  drawWaterfallSprayMist,
} from '../src/pixel/AtmosphereFx';

function makeMockCtx() {
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    save: vi.fn(),
    restore: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
  } as unknown as CanvasRenderingContext2D;
}

describe('AtmosphereFx', () => {
  it('draws 3 layered canopy mist ribbons when humidity is sufficient', () => {
    const dryCtx = makeMockCtx();
    drawCanopyMistRibbons(dryCtx, 400, 200, 45, 2.0, true);
    expect(dryCtx.save).not.toHaveBeenCalled();

    const humidCtx = makeMockCtx();
    drawCanopyMistRibbons(humidCtx, 400, 200, 86, 2.0, true);
    expect(humidCtx.save).toHaveBeenCalledTimes(1);
    expect(humidCtx.quadraticCurveTo).toHaveBeenCalledTimes(6);
    expect(humidCtx.stroke).toHaveBeenCalledTimes(6);
    expect(humidCtx.restore).toHaveBeenCalledTimes(1);
  });

  it('draws waterfall spray mist halo, rings, and droplets', () => {
    const ctx = makeMockCtx();
    drawWaterfallSprayMist(ctx, 120, 200, 1.2, 4.1);
    expect(ctx.save).toHaveBeenCalledTimes(1);
    expect(ctx.createRadialGradient).toHaveBeenCalled();
    expect(ctx.arc).toHaveBeenCalled();
    expect(ctx.fillRect).toHaveBeenCalled();
    expect(ctx.restore).toHaveBeenCalledTimes(1);
  });

  it('draws daytime Tyndall sunbeams and floating spore motes', () => {
    const offCtx = makeMockCtx();
    drawTyndallSunbeams(offCtx, 400, 200, 1.5, 0.02);
    expect(offCtx.save).not.toHaveBeenCalled();

    const dayCtx = makeMockCtx();
    drawTyndallSunbeams(dayCtx, 400, 200, 1.5, 0.85);
    expect(dayCtx.save).toHaveBeenCalledTimes(1);
    expect(dayCtx.fill).toHaveBeenCalledTimes(2);
    expect(dayCtx.fillRect).toHaveBeenCalled();
    expect(dayCtx.restore).toHaveBeenCalledTimes(1);
  });
});
