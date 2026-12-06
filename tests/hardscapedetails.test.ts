import { describe, it, expect, vi } from 'vitest';
import {
  drawDriftwoodBarkDetail,
  drawSubstratePebbleMicroDetail,
  drawUnderwaterCaustics,
  drawWetWaterlineBand,
} from '../src/pixel/HardscapeDetails';

function makeMockCtx() {
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    save: vi.fn(),
    restore: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
  } as unknown as CanvasRenderingContext2D;
}

describe('HardscapeDetails', () => {
  it('draws wet waterline transition band and meniscus micro-grains', () => {
    const ctx = makeMockCtx();
    drawWetWaterlineBand(ctx, 360, 180, 2.5);
    expect(ctx.save).toHaveBeenCalledTimes(1);
    expect(ctx.restore).toHaveBeenCalledTimes(1);
    expect(ctx.createLinearGradient).toHaveBeenCalled();
    expect(ctx.fillRect).toHaveBeenCalled();
    expect(ctx.stroke).toHaveBeenCalled();
  });

  it('draws underwater caustics when lit and skips when dark', () => {
    const darkCtx = makeMockCtx();
    drawUnderwaterCaustics(darkCtx, 0, 180, 360, 120, 1.0, 0);
    expect(darkCtx.save).not.toHaveBeenCalled();

    const litCtx = makeMockCtx();
    drawUnderwaterCaustics(litCtx, 12, 180, 360, 120, 3.2, 0.8);
    expect(litCtx.save).toHaveBeenCalledTimes(1);
    expect(litCtx.fill).toHaveBeenCalled();
    expect(litCtx.stroke).toHaveBeenCalled();
    expect(litCtx.restore).toHaveBeenCalledTimes(1);
  });

  it('draws deterministic substrate pebble micro-details and driftwood bark grain', () => {
    const ctx = makeMockCtx();
    drawSubstratePebbleMicroDetail(ctx, [260, 262, 265, 261, 258], 320, 99);
    expect(ctx.save).toHaveBeenCalledTimes(1);
    expect(ctx.fillRect).toHaveBeenCalled();
    expect(ctx.restore).toHaveBeenCalledTimes(1);

    const barkCtx = makeMockCtx();
    drawDriftwoodBarkDetail(barkCtx, 40, 110, 90, 36, 17);
    expect(barkCtx.save).toHaveBeenCalledTimes(1);
    expect(barkCtx.stroke).toHaveBeenCalled();
    expect(barkCtx.restore).toHaveBeenCalledTimes(1);
  });
});
