import { describe, it, expect, vi } from 'vitest';
import {
  drawLaminatedTankVessel,
  drawWalnutShowcaseStage,
  type StudioDeskRenderParams,
  type TankDeskStyle,
  type VesselHardwareParams,
} from '../src/pixel/TankVesselRenderer';

function makeMockGradient() {
  return {
    addColorStop: vi.fn(),
  };
}

function makeMockCtx() {
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    createLinearGradient: vi.fn(() => makeMockGradient()),
    createRadialGradient: vi.fn(() => makeMockGradient()),
  } as unknown as CanvasRenderingContext2D;
}

describe('TankVesselRenderer', () => {
  it('renders oak_desk, stone_plinth, and obsidian_tray stages with 3D perspective in day and night modes', () => {
    const styles: TankDeskStyle[] = ['oak_desk', 'stone_plinth', 'obsidian_tray'];
    const baseParams: StudioDeskRenderParams = {
      canvasW: 390,
      canvasH: 844,
      frameRect: { x: 24, y: 120, w: 342, h: 460 },
      backdropMood: 'misty_forest',
      waterBlendRgb: [72, 168, 152],
      lightBlend: 0.25,
      activeWaterRatio: 0.45,
      elapsed: 3.6,
      dpr: 2,
    };

    for (let i = 0; i < styles.length; i++) {
      const style = styles[i];
      const dayCtx = makeMockCtx();
      drawWalnutShowcaseStage(dayCtx, { ...baseParams, deskStyle: style });
      expect(dayCtx.save).toHaveBeenCalled();
      expect(dayCtx.restore).toHaveBeenCalled();
      expect(dayCtx.arc).toHaveBeenCalled();
      expect(dayCtx.fill).toHaveBeenCalled();
      if (style === 'oak_desk') {
        expect(dayCtx.quadraticCurveTo).toHaveBeenCalled();
      }
      if (style === 'stone_plinth') {
        expect(dayCtx.stroke).toHaveBeenCalled();
      }

      const nightCtx = makeMockCtx();
      drawWalnutShowcaseStage(nightCtx, {
        ...baseParams,
        deskStyle: style,
        lightBlend: 1.5,
        waterBlendRgb: { r: 64, g: 140, b: 132 },
      });
      expect(nightCtx.save).toHaveBeenCalled();
      expect(nightCtx.restore).toHaveBeenCalled();
      expect(nightCtx.fillRect).toHaveBeenCalled();
    }
  });

  it('renders laminated tank vessel and curved gooseneck hardware for all 3 enclosures', () => {
    const enclosures: Array<VesselHardwareParams['enclosure']> = [
      'open',
      'semi_closed',
      'deep_stream',
    ];

    for (let i = 0; i < enclosures.length; i++) {
      const ctx = makeMockCtx();
      drawLaminatedTankVessel(ctx, {
        frameRect: { x: 24, y: 120, w: 342, h: 460 },
        scaleRatio: 1.2,
        enclosure: enclosures[i],
        lidOpenPct: 35,
        beamAlpha: 0.45,
        showLidOverlay: true,
      });
      expect(ctx.save).toHaveBeenCalledTimes(1);
      expect(ctx.restore).toHaveBeenCalledTimes(1);
      expect(ctx.fillRect).toHaveBeenCalled();
      expect(ctx.strokeRect).toHaveBeenCalled();
      expect(ctx.stroke).toHaveBeenCalled();
      if (enclosures[i] === 'open') {
        expect(ctx.quadraticCurveTo).toHaveBeenCalled();
        expect(ctx.fill).toHaveBeenCalled();
      }
    }
  });
});
