import { describe, it, expect, vi } from 'vitest';
import {
  createCutsceneDirectorState,
  enqueueCutscene,
  stepCutsceneDirector,
  type CutsceneKind,
} from '../src/engine/CutsceneDirector';
import {
  drawCutsceneScreenOverlay,
  drawCutsceneWorldFx,
} from '../src/pixel/CutsceneFxRenderer';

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
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
  } as unknown as CanvasRenderingContext2D;
}

describe('CutsceneFxRenderer', () => {
  it('renders world pixel fx and screen letterbox overlay safely for all 7 CutsceneKinds', () => {
    const kinds: CutsceneKind[] = [
      'genesis_opening',
      'wonder_unlock',
      'mutation_awaken',
      'offspring_born',
      'weather_shift',
      'rare_visitor',
      'offline_timelapse',
    ];

    for (let i = 0; i < kinds.length; i++) {
      let st = createCutsceneDirectorState();
      st = enqueueCutscene(st, {
        kind: kinds[i],
        title: `过场-${i}`,
        subtitle: '微境呼应',
        weatherTarget: 'tropical_shower',
      });
      const stepped = stepCutsceneDirector(st, 0.5);
      const active = stepped.nextState.active;
      expect(active).not.toBeNull();
      if (!active) continue;

      const worldCtx = makeMockCtx();
      drawCutsceneWorldFx(worldCtx, 640, 220, active, { x: 240, y: 150 });
      expect(worldCtx.save).toHaveBeenCalledTimes(1);
      expect(worldCtx.restore).toHaveBeenCalledTimes(1);

      const screenCtx = makeMockCtx();
      drawCutsceneScreenOverlay(screenCtx, 390, 844, active);
      if (active.letterboxRatio > 0) {
        expect(screenCtx.fillRect).toHaveBeenCalled();
      }
    }
  });
});
