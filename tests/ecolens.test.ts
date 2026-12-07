import { describe, it, expect, vi } from 'vitest';
import {
  drawEcoLensOverlay,
  summarizeEcoLensDiagnostics,
  type EcoLensSnapshot,
} from '../src/engine/EcoLensOverlay';

function makeMockCtx(withMeasureText = false) {
  const base = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    save: vi.fn(),
    restore: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    fillText: vi.fn(),
    setLineDash: vi.fn(),
  };
  if (withMeasureText) {
    return {
      ...base,
      measureText: vi.fn((text: string) => ({ width: text.length * 13 })),
    } as unknown as CanvasRenderingContext2D;
  }
  return base as unknown as CanvasRenderingContext2D;
}

const SAMPLE_SNAPSHOT: EcoLensSnapshot = {
  worldW: 480,
  worldH: 320,
  waterY: 210,
  waterfallX: 110,
  ammonia: 0.42,
  nitrite: 0.12,
  nitrate: 14.5,
  dissolvedO2: 4.8,
  humidityPct: 91,
  flowIntensity: 1.2,
  anaerobicXs: [190, 310],
  shelters: [
    { x: 140, y: 120, label: '凤梨叶杯' },
    { x: 340, y: 155, label: '苔藓石洞' },
  ],
  floraPoints: [
    { x: 200, y: 225, label: '红宫廷' },
    { x: 280, y: 230, label: '小水榕' },
  ],
  critterPoints: [
    { x: 185, y: 245, label: '极火樱花虾', isAquatic: true },
    { x: 260, y: 140, label: '钴蓝箭毒蛙', isAquatic: false },
  ],
};

describe('EcoLensOverlay', () => {
  it('does zero canvas calls when mode is off', () => {
    const ctx = makeMockCtx();
    drawEcoLensOverlay(ctx, 0, 0, 480, 320, 1, 'off', SAMPLE_SNAPSHOT, 1.5);
    expect(ctx.save).not.toHaveBeenCalled();
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });

  it('draws nitrogen flow, microclimate oxygen pulses, and staggered shelter nameplates', () => {
    const modes: Array<'nitrogen' | 'microclimate' | 'shelter'> = [
      'nitrogen',
      'microclimate',
      'shelter',
    ];
    for (let i = 0; i < modes.length; i++) {
      const ctx = makeMockCtx();
      drawEcoLensOverlay(ctx, 10, 5, 480, 320, 1.2, modes[i], SAMPLE_SNAPSHOT, 2.4);
      expect(ctx.save).toHaveBeenCalledTimes(1);
      expect(ctx.restore).toHaveBeenCalledTimes(1);
      expect(ctx.fillRect).toHaveBeenCalled();
      expect(ctx.fillText).toHaveBeenCalled();
      expect(ctx.arc).toHaveBeenCalled();
    }
  });

  it('shifts top banner below Play header on tall viewports and keeps compact offset on overview', () => {
    // Tall viewport: viewW=350 (uiScale=1), viewH=420 (>= 320) -> y = 56
    const tallCtx = makeMockCtx();
    drawEcoLensOverlay(tallCtx, 0, 0, 350, 420, 1, 'nitrogen', SAMPLE_SNAPSHOT, 1.0);
    const tallFillCalls = (tallCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls;
    expect(tallFillCalls[1][1]).toBe(56);

    // Compact overview viewport: viewW=350 (uiScale=1), viewH=220 (< 320) -> y = 10
    const overviewCtx = makeMockCtx();
    drawEcoLensOverlay(overviewCtx, 0, 0, 350, 220, 1, 'microclimate', SAMPLE_SNAPSHOT, 1.0);
    const overviewFillCalls = (overviewCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls;
    expect(overviewFillCalls[1][1]).toBe(10);
  });

  it('does not clamp off-screen flora arrow endpoints to screen edges in nitrogen mode', () => {
    const ctx = makeMockCtx();
    const offscreenOnly: EcoLensSnapshot = {
      ...SAMPLE_SNAPSHOT,
      floraPoints: [{ x: 920, y: 225, label: '远方红宫廷' }],
      critterPoints: [{ x: 120, y: 245, label: '极火樱花虾', isAquatic: true }],
    };
    drawEcoLensOverlay(ctx, 0, 0, 350, 420, 1, 'nitrogen', offscreenOnly, 1.0);
    const lineToCalls = (ctx.lineTo as ReturnType<typeof vi.fn>).mock.calls;
    const hitTrueOffscreenX = lineToCalls.some((args) => args[0] === 920);
    expect(hitTrueOffscreenX).toBe(true);
  });

  it('skips aerial humidity ribbons when zoomed completely underwater (waterLineY < 0)', () => {
    const ctx = makeMockCtx();
    // viewY=260 while waterY=210 -> waterLineY = (210 - 260) * 1.5 = -75
    drawEcoLensOverlay(ctx, 0, 260, 350, 420, 1.5, 'microclimate', SAMPLE_SNAPSHOT, 2.0);
    expect(ctx.moveTo).not.toHaveBeenCalled();
  });

  it('uses measureText when available and falls back safely when absent in shelter mode', () => {
    const measuredCtx = makeMockCtx(true);
    const longLabelSnap: EcoLensSnapshot = {
      ...SAMPLE_SNAPSHOT,
      critterPoints: [{ x: 160, y: 180, label: '小黄鸭等足虫', isAquatic: false }],
      floraPoints: [],
      shelters: [],
    };
    drawEcoLensOverlay(measuredCtx, 0, 0, 350, 420, 1, 'shelter', longLabelSnap, 1.0);
    expect((measuredCtx as unknown as { measureText: ReturnType<typeof vi.fn> }).measureText).toHaveBeenCalledWith(
      '小黄鸭等足虫'
    );
    const measuredBoxW = (measuredCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls[1][2];
    expect(measuredBoxW).toBeGreaterThanOrEqual(78);

    const fallbackCtx = makeMockCtx(false);
    drawEcoLensOverlay(fallbackCtx, 0, 0, 350, 420, 1, 'shelter', longLabelSnap, 1.0);
    const fallbackBoxW = (fallbackCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls[1][2];
    expect(fallbackBoxW).toBeGreaterThanOrEqual(44);
  });

  it('summarizes diagnostics accurately for toxic spikes, anaerobic zones, low O2, humidity, and shelters', () => {
    const alerts = summarizeEcoLensDiagnostics(SAMPLE_SNAPSHOT);
    expect(alerts.some((s) => s.indexOf('氮循环毒峰偏高') >= 0)).toBe(true);
    expect(alerts.some((s) => s.indexOf('2 处厌氧黑斑区') >= 0)).toBe(true);
    expect(alerts.some((s) => s.indexOf('水体溶氧偏低') >= 0)).toBe(true);
    expect(alerts.some((s) => s.indexOf('空气湿度偏高') >= 0)).toBe(true);
    expect(alerts.some((s) => s.indexOf('2 处蛙类庇护') >= 0)).toBe(true);

    const healthy = summarizeEcoLensDiagnostics({
      ...SAMPLE_SNAPSHOT,
      ammonia: 0.02,
      nitrite: 0.01,
      nitrate: 8.2,
      dissolvedO2: 7.4,
      humidityPct: 74,
      anaerobicXs: [],
      shelters: [],
    });
    expect(healthy).toEqual(['✓ 氮循环稳态（NO₃⁻ 8.2 ppm）']);
  });
});
