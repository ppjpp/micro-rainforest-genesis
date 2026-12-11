import { describe, it, expect } from 'vitest';
import {
  MAX_HERO_RECORDS,
  MAX_HERO_EVENTS,
  MAX_HERO_GEN,
  createStarterHeroBios,
  appendHeroMilestone,
  canBreedNextGeneration,
  breedNextGeneration,
  formatFieldCardSummary,
  translateSpeciesName,
  translateMutationTag,
  formatMutationStory,
  markHeroInteracted,
  normalizeHeroSpeciesId,
  countUnseenHeroArrivals,
  type HeroRecord,
} from '../src/data/HeroBiographies';

describe('HeroBiographies', () => {
  it('creates starter hero bios with normalized species, gen 0, and respects MAX_HERO_RECORDS', () => {
    const starter = createStarterHeroBios(['cobalt_frog', 'cobalt_dart', 'tetra', 'shrimp'], 2);
    expect(starter).toHaveLength(4);
    expect(starter[0].species).toBe('cobalt_dart');
    expect(starter[0].uid).toBe('cobalt_dart_1');
    expect(starter[1].uid).toBe('cobalt_dart_2');
    expect(starter[0].gen).toBe(0);
    expect(starter[0].bornDay).toBe(2);
    expect(starter[0].events).toEqual(['D2 初入微境']);
    expect(starter[0].seenByUser).toBe(true);

    const manySpecies: string[] = [];
    for (let i = 0; i < MAX_HERO_RECORDS + 6; i++) {
      manySpecies.push('tetra');
    }
    const capped = createStarterHeroBios(manySpecies, 1);
    expect(capped).toHaveLength(MAX_HERO_RECORDS);
  });

  it('appends milestones immutably and caps events at MAX_HERO_EVENTS', () => {
    const initial = createStarterHeroBios(['golden_dart'], 1);
    const uid = initial[0].uid;

    let updated: HeroRecord[] = initial;
    for (let d = 2; d <= MAX_HERO_EVENTS + 4; d++) {
      updated = appendHeroMilestone(updated, uid, d, `捕捉果蝇第 ${d} 次`);
    }

    expect(initial[0].events).toHaveLength(1);
    expect(updated[0].events).toHaveLength(MAX_HERO_EVENTS);
    expect(updated[0].events[updated[0].events.length - 1]).toContain('D16');

    const emptyIgnored = appendHeroMilestone(updated, uid, 20, '   ');
    expect(emptyIgnored[0].events).toHaveLength(MAX_HERO_EVENTS);
  });

  it('breeds next generation with incremented gen, unseen flag, and mutation tag', () => {
    const parent: HeroRecord = {
      uid: 'cobalt_dart_1',
      species: 'cobalt_dart',
      name: '蓝宝',
      gen: 0,
      bornDay: 1,
      events: ['D1 初入微境'],
      seenByUser: true,
    };

    const f1 = breedNextGeneration(parent, 12);
    expect(f1.gen).toBe(1);
    expect(f1.name).toBe('小蓝宝');
    expect(f1.bornDay).toBe(12);
    expect(f1.mutationTag).toBeUndefined();
    expect(f1.seenByUser).toBe(false);
    expect(f1.events[0]).toContain('F1');

    const f2 = breedNextGeneration(f1, 24);
    expect(f2.gen).toBe(2);
    expect(f2.name).toBe('蓝宝·2世');
    expect(f2.seenByUser).toBe(false);

    const mutant = breedNextGeneration(f1, 30, '荧光星斑');
    expect(mutant.gen).toBe(2);
    expect(mutant.name).toBe('耀斑·蓝宝');
    expect(mutant.mutationTag).toBe('荧光星斑');
    expect(mutant.seenByUser).toBe(false);
    expect(mutant.events).toHaveLength(2);
    expect(mutant.events[1]).toContain('荧光星斑');

    expect(MAX_HERO_GEN).toBe(3);
    expect(canBreedNextGeneration(f2)).toBe(true);
    const f3 = breedNextGeneration(f2, 36);
    expect(f3.gen).toBe(3);
    expect(canBreedNextGeneration(f3)).toBe(false);
    const clamped = breedNextGeneration(f3, 48);
    expect(clamped.gen).toBe(MAX_HERO_GEN);
  });

  it('translates species names, mutation tags, stories, and tracks unseen arrivals', () => {
    expect(normalizeHeroSpeciesId('cobalt_frog')).toBe('cobalt_dart');
    expect(normalizeHeroSpeciesId('shrimp')).toBe('cherry_shrimp');
    expect(translateSpeciesName('vampire_crab')).toBe('吸血鬼小泽蟹');
    expect(translateSpeciesName('fire_newt')).toBe('东方红腹蝾螈');
    expect(translateSpeciesName('stiphodon_goby')).toBe('攀岩吸盘虾虎');
    expect(translateSpeciesName('glass_frog')).toBe('透明玻璃蛙');
    expect(translateSpeciesName('cherry_shrimp')).toBe('极火樱花虾');

    expect(translateMutationTag('shrimp_goldback')).toBe('✨ 觉醒·鎏金背脊');
    expect(translateMutationTag('frog_starlight')).toBe('🌟 觉醒·星斑幽光');
    expect(translateMutationTag('自定义中文基因')).toBe('自定义中文基因');
    expect(formatMutationStory('shrimp_goldback')).toContain('鎏金');

    const base = createStarterHeroBios(['tetra'], 1);
    const child = breedNextGeneration(base[0], 10, 'shrimp_goldback');
    const list = [base[0], child];
    expect(countUnseenHeroArrivals(list)).toBe(1);

    const afterTap = markHeroInteracted(list, child.uid);
    expect(countUnseenHeroArrivals(afterTap)).toBe(0);
    expect(afterTap[1].seenByUser).toBe(true);
  });

  it('formats field card summary prioritizing mutated or highest-gen hero', () => {
    const base = createStarterHeroBios(['tetra', 'cobalt_dart'], 1);
    const mutant = breedNextGeneration(base[1], 18, '琥珀金瞳');
    const summary = formatFieldCardSummary([base[0], mutant], {
      simDay: 21,
      ph: 6.54,
      humidity: 82.4,
      clarityPct: 93.7,
      wondersCount: 7,
    });

    expect(summary).toHaveLength(3);
    expect(summary[0]).toContain('第 21 日');
    expect(summary[0]).toContain('pH 6.5');
    expect(summary[1]).toContain('7 / 18');
    expect(summary[2]).toContain('耀斑·蓝宝');
    expect(summary[2]).toContain('琥珀金瞳');
  });
});
