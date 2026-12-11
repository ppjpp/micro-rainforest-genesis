import { describe, it, expect } from 'vitest';
import {
  createCutsceneDirectorState,
  enqueueCutscene,
  stepCutsceneDirector,
  type CutsceneKind,
} from '../src/engine/CutsceneDirector';
import {
  computeSubtitleOpacity,
  createCinemaSubtitleOverlay,
  createOfflineNoteStrip,
  formatCinemaSubtitleCopy,
  formatOfflineNoteSummary,
  updateCinemaSubtitleOpacity,
} from '../src/ui/CinemaSubtitleBar';
import type { OfflineDigestReport } from '../src/engine/OfflineGrowthEngine';

describe('CinemaSubtitleBar', () => {
  it('formats pure Chinese cinema subtitles without English IDs for all 7 kinds', () => {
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
      const kind = kinds[i];
      let st = createCutsceneDirectorState();
      st = enqueueCutscene(st, {
        kind,
        title: '林间共鸣',
        subtitle: '水草轻轻摇曳',
      });
      const active = stepCutsceneDirector(st, 0.4).nextState.active!;
      const copy = formatCinemaSubtitleCopy(active);
      expect(copy.kicker.indexOf('✦')).toBe(0);
      expect(copy.kicker).not.toContain(kind);
      expect(/[\u4e00-\u9fff]/.test(copy.kicker)).toBe(true);
      expect(copy.title).toBe('林间共鸣');
      expect(createCinemaSubtitleOverlay(active)).toBeNull();
      updateCinemaSubtitleOpacity(null, active);
    }

    expect(computeSubtitleOpacity(0)).toBe(0);
    expect(computeSubtitleOpacity(0.5)).toBe(1);
    expect(computeSubtitleOpacity(1)).toBe(0);
  });

  it('formats concise offline note summary and returns null in Node environment', () => {
    const report: OfflineDigestReport = {
      awayHours: 8,
      cappedHours: 8,
      simDayDelta: 1,
      floraGrowthPoints: 5,
      mossGrowthPoints: 4,
      humidityDelta: -4,
      nextHumidityPct: 74,
      nextNo3: 14,
      nextGreenWater: 0.12,
      nextWhiteMold: 0.08,
      nextAlgaePct: 16,
      nextMinSatiety: 62,
      highlightSummary: '刚落过一阵细雨，林冠挂满露珠',
      headline: '欢迎回到「晨露微谷」',
      journalNotes: ['你离开的 8 小时里，水草与苔藓默默抽出了新芽。'],
      recommendedAction: '轻喷晨露唤醒林间',
    };

    const summary = formatOfflineNoteSummary(report);
    expect(summary.headline).toContain('离线 8 小时');
    expect(summary.headline).toContain('+1 日');
    expect(summary.headline).toContain('刚落过一阵细雨');
    expect(summary.headline).not.toContain('水草 +');
    expect(summary.detailLine).toContain('轻喷晨露');
    expect(createOfflineNoteStrip(report, () => {})).toBeNull();
  });
});
