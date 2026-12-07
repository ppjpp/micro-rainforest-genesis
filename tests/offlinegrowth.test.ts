import { describe, it, expect } from 'vitest';
import {
  MAX_OFFLINE_HOURS,
  computeOfflineGrowthReport,
  createOfflineWelcomeModal,
  type OfflineInputSnapshot,
} from '../src/engine/OfflineGrowthEngine';

const SAMPLE_SNAPSHOT: OfflineInputSnapshot = {
  tankName: '晨露微谷',
  simDay: 8,
  humidityPct: 80,
  weather: 'tropical_shower',
  presentSpecies: ['cobalt_dart', 'tetra', 'cherry_shrimp'],
  sanctuaryLock: true,
};

describe('OfflineGrowthEngine', () => {
  it('returns null when away less than 15 minutes', () => {
    const now = 1_700_000_000_000;
    expect(computeOfflineGrowthReport(now - 10 * 60 * 1000, now, SAMPLE_SNAPSHOT)).toBeNull();
  });

  it('computes gentle growth for 2h, 12h, and caps at 72h', () => {
    const now = 1_700_000_000_000;

    const r2h = computeOfflineGrowthReport(now - 2 * 3600 * 1000, now, SAMPLE_SNAPSHOT);
    expect(r2h).not.toBeNull();
    expect(r2h?.cappedHours).toBe(2);
    expect(r2h?.floraGrowthPoints).toBeGreaterThanOrEqual(1);
    expect(r2h?.journalNotes.length).toBeGreaterThanOrEqual(2);
    expect(r2h?.headline).toContain('晨露微谷');

    const r12h = computeOfflineGrowthReport(now - 12 * 3600 * 1000, now, SAMPLE_SNAPSHOT);
    expect(r12h?.cappedHours).toBe(12);
    expect(r12h?.simDayDelta).toBe(2);

    const r120h = computeOfflineGrowthReport(now - 120 * 3600 * 1000, now, SAMPLE_SNAPSHOT);
    expect(r120h?.cappedHours).toBe(MAX_OFFLINE_HOURS);
    expect(r120h?.nextHumidityPct).toBeGreaterThanOrEqual(52);
  });

  it('safely returns null from createOfflineWelcomeModal in Node environment', () => {
    const now = 1_700_000_000_000;
    const report = computeOfflineGrowthReport(now - 6 * 3600 * 1000, now, SAMPLE_SNAPSHOT);
    expect(report).not.toBeNull();
    if (report) {
      expect(createOfflineWelcomeModal(report, () => {})).toBeNull();
    }
  });
});
