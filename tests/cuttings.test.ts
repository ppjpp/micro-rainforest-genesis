import { describe, it, expect } from 'vitest';
import {
  MAX_CUTTING_SPECIES,
  MAX_CUTTINGS_PER_SPECIES,
  FLORA_GUIDE_CATALOG,
  getFloraGuideEntry,
  recordPrunedCuttings,
  consumeCuttingForPlant,
  computeFloraNitrateAbsorption,
} from '../src/data/CuttingsMarket';

describe('CuttingsMarket', () => {
  it('provides at least 8 flora guide entries with lookup support', () => {
    expect(FLORA_GUIDE_CATALOG.length).toBeGreaterThanOrEqual(8);
    const rotala = getFloraGuideEntry('rotala');
    expect(rotala).toBeDefined();
    expect(rotala?.name).toBe('红宫廷');
    expect(rotala?.nitrateUptake).toBeGreaterThan(1);
    expect(getFloraGuideEntry('nonexistent_plant')).toBeUndefined();
  });

  it('records pruned cuttings immutably and enforces species & per-species caps', () => {
    const start: Record<string, number> = { rotala: 2 };
    const afterAdd = recordPrunedCuttings(start, 'rotala', 3);
    expect(start.rotala).toBe(2);
    expect(afterAdd.rotala).toBe(5);

    const cappedCount = recordPrunedCuttings(afterAdd, 'rotala', 500);
    expect(cappedCount.rotala).toBe(MAX_CUTTINGS_PER_SPECIES);

    let fullBasket: Record<string, number> = {};
    for (let i = 0; i < MAX_CUTTING_SPECIES; i++) {
      fullBasket = recordPrunedCuttings(fullBasket, `sp_${i}`, 1);
    }
    expect(Object.keys(fullBasket)).toHaveLength(MAX_CUTTING_SPECIES);

    const overflowSpecies = recordPrunedCuttings(fullBasket, 'sp_extra', 2);
    expect(Object.keys(overflowSpecies)).toHaveLength(MAX_CUTTING_SPECIES);
    expect(overflowSpecies.sp_extra).toBeUndefined();
  });

  it('consumes cuttings cleanly and rejects empty stock', () => {
    const basket = { moss: 1, rotala: 3 };

    const missing = consumeCuttingForPlant(basket, 'orchid');
    expect(missing.ok).toBe(false);
    expect(missing.nextBasket).toEqual({ moss: 1, rotala: 3 });

    const usedLast = consumeCuttingForPlant(basket, 'moss');
    expect(usedLast.ok).toBe(true);
    expect(usedLast.nextBasket.moss).toBeUndefined();
    expect(usedLast.nextBasket.rotala).toBe(3);

    const usedRotala = consumeCuttingForPlant(usedLast.nextBasket, 'rotala');
    expect(usedRotala.ok).toBe(true);
    expect(usedRotala.nextBasket.rotala).toBe(2);
  });

  it('computes total flora nitrate absorption using catalog weights and fallback rate', () => {
    const absorption = computeFloraNitrateAbsorption({
      rotala: 2, // 2 * 1.6 = 3.2
      moss: 2, // 2 * 0.35 = 0.7
      custom_fern: 1, // fallback 0.4
      invalid_zero: 0,
    });
    expect(absorption).toBe(4.3);
  });
});
