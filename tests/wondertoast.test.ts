import { describe, it, expect } from 'vitest';
import {
  createMutationCelebrationCard,
  createWonderCelebrationCard,
  formatMutationToastCopy,
  formatWonderToastCopy,
} from '../src/ui/WonderCelebrationToast';

describe('WonderCelebrationToast', () => {
  it('formats wonder and mutation copy in pure Chinese without raw English tags', () => {
    const wonderCopy = formatWonderToastCopy({
      wonderId: 'W08',
      title: '林间彩虹',
      unlockedCount: 3,
      totalCount: 18,
      poeticNote: '晨雾与瀑布水雾交织出微弱霓虹。',
    });
    expect(wonderCopy.heading).toBe('奇观解锁 · 林间彩虹');
    expect(wonderCopy.progressOrBadge).toBe('3/18');
    expect(wonderCopy.body).toContain('霓虹');

    const mutCopy = formatMutationToastCopy({
      speciesId: 'cherry_shrimp',
      heroName: '赤焰',
      gen: 2,
      mutationTag: 'shrimp_goldback',
    });
    expect(mutCopy.heading).toBe('极火樱花虾 · 赤焰 (F2)');
    expect(mutCopy.progressOrBadge).toBe('✨ 觉醒·鎏金背脊');
    expect(mutCopy.progressOrBadge).not.toContain('shrimp_goldback');
    expect(mutCopy.body).toContain('鎏金');
  });

  it('safely returns null in Node environment when document is unavailable', () => {
    expect(
      createWonderCelebrationCard({
        wonderId: 'W01',
        title: '清溪初成',
        unlockedCount: 1,
        poeticNote: '微境水清木润。',
      })
    ).toBeNull();

    expect(
      createMutationCelebrationCard({
        speciesId: 'cobalt_dart',
        heroName: '蓝宝',
        gen: 2,
        mutationTag: 'frog_starlight',
      })
    ).toBeNull();
  });
});
