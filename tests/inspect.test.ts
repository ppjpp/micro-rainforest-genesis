import { describe, it, expect } from 'vitest';
import {
  INSPECT_CATALOG,
  formatTapInspectCard,
  getInspectProfile,
} from '../src/data/InspectCatalog';
import type { HeroRecord } from '../src/data/HeroBiographies';

describe('InspectCatalog', () => {
  it('contains at least 22 entries covering all 5 Chinese categories and amphibious species', () => {
    expect(INSPECT_CATALOG.length).toBeGreaterThanOrEqual(22);

    const requiredIds = [
      'vampire_crab',
      'fire_newt',
      'stiphodon_goby',
      'cobalt_dart',
      'cherry_shrimp',
      'rotala',
      'bromeliad',
      'orchid',
      'driftwood',
      'waterfall',
    ];
    for (let i = 0; i < requiredIds.length; i++) {
      const profile = getInspectProfile(requiredIds[i]);
      expect(profile.id).toBe(requiredIds[i]);
      expect(/[\u4e00-\u9fff]/.test(profile.nameCn)).toBe(true);
    }

    const fallback = getInspectProfile('mystery_unknown_item');
    expect(fallback.nameCn).toBe('微境风物');
    expect(fallback.category).toBe('自然造景');
  });

  it('formats tap inspect cards in pure Chinese with optional HeroRecord details', () => {
    const shrimpProfile = getInspectProfile('cherry_shrimp');
    const plainCard = formatTapInspectCard(shrimpProfile);
    expect(plainCard.title).toBe('极火樱花虾');
    expect(plainCard.badge).toBe('水中精灵');

    const hero: HeroRecord = {
      uid: 'cherry_shrimp_f1_120',
      species: 'cherry_shrimp',
      name: '赤焰',
      gen: 1,
      bornDay: 12,
      events: ['D12 诞生'],
      mutationTag: 'shrimp_goldback',
    };
    const heroCard = formatTapInspectCard(shrimpProfile, hero);
    expect(heroCard.title).toBe('极火樱花虾 · 赤焰 (F1)');
    expect(heroCard.badge).toBe('✨ 觉醒·鎏金背脊');
    expect(heroCard.subtitle).toContain('鎏金');
  });
});
