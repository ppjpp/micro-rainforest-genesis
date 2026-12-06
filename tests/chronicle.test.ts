import { describe, it, expect } from 'vitest';
import {
  MAX_CHRONICLE_ENTRIES,
  appendChronicleEntry,
  buildDailyChronicleEntry,
  getWeatherModifier,
  rollWeatherForDay,
  type DailyChronicleEntry,
} from '../src/data/DailyChronicle';

describe('DailyChronicle', () => {
  it('deterministically rolls daily weather and provides valid modifiers', () => {
    const w1 = rollWeatherForDay(7, 'misty_forest');
    const w2 = rollWeatherForDay(7, 'misty_forest');
    expect(w1).toBe(w2);

    const mod = getWeatherModifier(w1);
    expect(mod.label.length).toBeGreaterThan(0);
    expect(mod.lightMultiplier).toBeGreaterThan(0.5);
  });

  it('assigns S/A/B/C mood grades and includes wonders, mutations, offspring, and crises', () => {
    const gradeS = buildDailyChronicleEntry({
      day: 12,
      weather: 'sunbeams',
      sweetSpotScore: 93,
      newWonders: ['W08 林间彩虹'],
      newMutations: ['星斑·蓝宝'],
      newOffspringCount: 2,
    });
    expect(gradeS.moodGrade).toBe('S');
    expect(gradeS.bullets.some((b) => b.indexOf('W08 林间彩虹') >= 0)).toBe(true);
    expect(gradeS.bullets.some((b) => b.indexOf('星斑·蓝宝') >= 0)).toBe(true);
    expect(gradeS.bullets.some((b) => b.indexOf('2 尾/只') >= 0)).toBe(true);

    const gradeA = buildDailyChronicleEntry({
      day: 13,
      weather: 'morning_mist',
      sweetSpotScore: 78,
    });
    expect(gradeA.moodGrade).toBe('A');

    const gradeB = buildDailyChronicleEntry({
      day: 14,
      weather: 'humid_calm',
      sweetSpotScore: 60,
    });
    expect(gradeB.moodGrade).toBe('B');

    const gradeC = buildDailyChronicleEntry({
      day: 15,
      weather: 'tropical_shower',
      sweetSpotScore: 35,
      crisisAlerts: ['NH3 偏高'],
    });
    expect(gradeC.moodGrade).toBe('C');
    expect(gradeC.bullets.some((b) => b.indexOf('NH3 偏高') >= 0)).toBe(true);
  });

  it('caps chronicle history at MAX_CHRONICLE_ENTRIES (30)', () => {
    let history: DailyChronicleEntry[] = [];
    for (let d = 1; d <= MAX_CHRONICLE_ENTRIES + 8; d++) {
      const entry = buildDailyChronicleEntry({
        day: d,
        weather: rollWeatherForDay(d),
        sweetSpotScore: 80,
      });
      history = appendChronicleEntry(history, entry);
    }

    expect(history).toHaveLength(MAX_CHRONICLE_ENTRIES);
    expect(history[0].day).toBe(9);
    expect(history[history.length - 1].day).toBe(38);
  });
});
