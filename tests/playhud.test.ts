import { describe, it, expect } from 'vitest';
import {
  PLAY_DOCK_TABS,
  createPlayDockElement,
  createPlayTopBadgeElement,
  createTopControlCenterSheet,
  formatCompactPlaySubline,
} from '../src/ui/PlayHudComponents';

describe('PlayHudComponents', () => {
  it('defines exactly 5 Play dock tabs in canonical order', () => {
    expect(PLAY_DOCK_TABS).toHaveLength(5);
    expect(PLAY_DOCK_TABS.map((t) => t.id)).toEqual([
      'observe',
      'feed',
      'garden',
      'care',
      'museum',
    ]);
    expect(PLAY_DOCK_TABS.map((t) => t.label)).toEqual([
      '观赏',
      '投喂',
      '园艺',
      '养护',
      '博物志',
    ]);
  });

  it('formats compact Chinese Play subline within 24 chars', () => {
    const sub = formatCompactPlaySubline({
      simDay: 3,
      tempC: 24.4,
      clarityShort: '水清',
      humidityPct: 70.2,
    });
    expect(sub).toBe('第3天 · 24°C · 水清 · 湿70%');
    expect(sub.length).toBeLessThanOrEqual(24);
    expect(/[\u4e00-\u9fff]/.test(sub)).toBe(true);
  });

  it('safely returns null from DOM builders when document is unavailable in Node', () => {
    expect(
      createPlayTopBadgeElement({
        tankName: '晨露微谷',
        comfortText: '✨ 惬意 92',
        subline: '第3天 · 24°C · 水清 · 湿70%',
      })
    ).toBeNull();

    expect(createPlayDockElement('observe', 2, () => {})).toBeNull();

    expect(
      createTopControlCenterSheet(
        {
          title: '控制中心',
          tiles: [
            {
              id: 'sanctuary',
              icon: 'shield',
              label: '安心锁',
              sub: '已开启',
              active: true,
              onTap: () => {},
            },
          ],
        },
        () => {}
      )
    ).toBeNull();
  });
});
