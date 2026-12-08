import { describe, it, expect, vi } from 'vitest';
import {
  buildEcoDashboardModel,
  drawEcoLensOverlay,
  isDashboardEcoLensMode,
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

describe('EcoLensOverlay (v0.6.1 Panorama Dashboard & Breathing Lights)', () => {
  it('identifies dashboard modes cleanly', () => {
    expect(isDashboardEcoLensMode('nitrogen')).toBe(true);
    expect(isDashboardEcoLensMode('microclimate')).toBe(true);
    expect(isDashboardEcoLensMode('shelter')).toBe(false);
    expect(isDashboardEcoLensMode('off')).toBe(false);
  });

  it('does zero canvas calls when mode is off', () => {
    const ctx = makeMockCtx();
    drawEcoLensOverlay(ctx, 0, 0, 480, 320, 1, 'off', SAMPLE_SNAPSHOT, 1.5);
    expect(ctx.save).not.toHaveBeenCalled();
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });

  it('draws ONLY pure breathing glows (zero fillText, zero lineTo, zero moveTo) inside the tank for nitrogen and microclimate', () => {
    const dashModes: Array<'nitrogen' | 'microclimate'> = ['nitrogen', 'microclimate'];
    for (let i = 0; i < dashModes.length; i++) {
      const ctx = makeMockCtx();
      drawEcoLensOverlay(ctx, 10, 5, 480, 320, 1.2, dashModes[i], SAMPLE_SNAPSHOT, 2.4);
      expect(ctx.save).toHaveBeenCalledTimes(1);
      expect(ctx.restore).toHaveBeenCalledTimes(1);
      expect(ctx.fillText).not.toHaveBeenCalled();
      expect(ctx.lineTo).not.toHaveBeenCalled();
      expect(ctx.moveTo).not.toHaveBeenCalled();
      expect(ctx.arc).toHaveBeenCalled();
      expect(ctx.fill).toHaveBeenCalled();
    }
  });

  it('keeps staggered shelter nameplates intact in shelter mode', () => {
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
    expect(measuredCtx.fillText).toHaveBeenCalled();
    const measuredBoxW = (measuredCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls[1][2];
    expect(measuredBoxW).toBeGreaterThanOrEqual(78);

    const fallbackCtx = makeMockCtx(false);
    drawEcoLensOverlay(fallbackCtx, 0, 0, 350, 420, 1, 'shelter', longLabelSnap, 1.0);
    const fallbackBoxW = (fallbackCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls[1][2];
    expect(fallbackBoxW).toBeGreaterThanOrEqual(44);
  });

  it('builds 3-card nitrogen dashboard model with real causal verdicts for healthy, overload, NH3 spike, and anaerobic spots', () => {
    const healthy = buildEcoDashboardModel(
      {
        ...SAMPLE_SNAPSHOT,
        ammonia: 0.02,
        nitrite: 0.01,
        nitrate: 9.5,
        bioLoadU: 3.4,
        carryingCapacityU: 6.0,
        bioMaturityPct: 92,
        anaerobicXs: [],
        backWallBioBonusPct: 18,
      },
      'nitrogen'
    );
    expect(healthy.cards.length).toBe(3);
    expect(healthy.verdictGrade).toBe('good');
    expect(healthy.actionTarget).toBeNull();

    const toxic = buildEcoDashboardModel(
      {
        ...SAMPLE_SNAPSHOT,
        ammonia: 0.45,
        nitrite: 0.25,
      },
      'nitrogen'
    );
    expect(toxic.verdictGrade).toBe('danger');
    expect(toxic.verdict.indexOf('氨氮')).toBeGreaterThanOrEqual(0);
    expect(toxic.actionTarget).toBe('care');

    const overloaded = buildEcoDashboardModel(
      {
        ...SAMPLE_SNAPSHOT,
        ammonia: 0.03,
        nitrite: 0.02,
        anaerobicXs: [],
        bioLoadU: 6.4,
        carryingCapacityU: 5.5,
      },
      'nitrogen'
    );
    expect(overloaded.verdictGrade).toBe('danger');
    expect(overloaded.verdict.indexOf('承载')).toBeGreaterThanOrEqual(0);
    expect(overloaded.actionTarget).toBe('garden');

    const anaerobic = buildEcoDashboardModel(
      {
        ...SAMPLE_SNAPSHOT,
        ammonia: 0.02,
        nitrite: 0.01,
        bioLoadU: 3.0,
        carryingCapacityU: 6.0,
        anaerobicXs: [160, 280],
      },
      'nitrogen'
    );
    expect(anaerobic.verdictGrade).toBe('warn');
    expect(anaerobic.verdict.indexOf('厌氧')).toBeGreaterThanOrEqual(0);
  });

  it('builds 4-card microclimate dashboard model for high mold humidity, dry air, weak flow, and night respiration', () => {
    const humid = buildEcoDashboardModel(
      {
        ...SAMPLE_SNAPSHOT,
        humidityPct: 93,
        whiteMold: 0.32,
        dissolvedO2: 7.4,
        tempC: 24.5,
      },
      'microclimate'
    );
    expect(humid.cards.length).toBe(4);
    expect(humid.verdictGrade).toBe('warn');
    expect(humid.verdict.indexOf('白霉')).toBeGreaterThanOrEqual(0);
    expect(humid.actionTarget).toBe('care');

    const dry = buildEcoDashboardModel(
      {
        ...SAMPLE_SNAPSHOT,
        humidityPct: 54,
        dissolvedO2: 7.5,
        tempC: 24.0,
      },
      'microclimate'
    );
    expect(dry.verdictGrade).toBe('warn');
    expect(dry.verdict.indexOf('偏干')).toBeGreaterThanOrEqual(0);
    expect(dry.actionTarget).toBe('care');

    const weakFlowNight = buildEcoDashboardModel(
      {
        ...SAMPLE_SNAPSHOT,
        humidityPct: 76,
        dissolvedO2: 5.2,
        flowIntensity: 0.35,
        isNight: true,
        tempC: 27.5,
        activeEventTitle: '水泵滤棉微堵',
      },
      'microclimate'
    );
    expect(weakFlowNight.verdictGrade).toBe('danger');
    expect(weakFlowNight.verdict.indexOf('溶氧偏低')).toBeGreaterThanOrEqual(0);
    expect(weakFlowNight.actionTarget).toBe('equipment');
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
