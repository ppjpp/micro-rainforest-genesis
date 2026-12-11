import { describe, it, expect } from 'vitest';
import {
  MAX_CUTTING_SPECIES,
  MAX_CUTTINGS_PER_SPECIES,
  FLORA_GUIDE_CATALOG,
  PLANTABLE_CUTTING_SPECIES,
  getFloraGuideEntry,
  getTotalCuttingsCount,
  recordPrunedCuttings,
  consumeCuttingForPlant,
  consumeCuttingForLeaf,
  exchangeCuttings,
  computeFloraNitrateAbsorption,
} from '../src/data/CuttingsMarket';
import {
  EcosystemEngine,
  PLAY_MAX_STEMS,
  PLAY_MAX_STEMS_PER_SPECIES,
  PLAY_MAX_VINES,
  PLAY_STEM_MIN_SPACING_PX,
  PLAY_VINE_MIN_SPACING_PX,
  getStemJoints,
  getVineJoints,
} from '../src/pixel/EcosystemEngine';
import { WORLD_H, WORLD_W } from '../src/pixel/palette';

function makeTestEco(): EcosystemEngine {
  const sand = new Float32Array(WORLD_W).fill(326);
  const mask = new Uint8Array(WORLD_W * WORLD_H);
  return new EcosystemEngine(
    sand,
    mask,
    {
      resolveUndersidePoint: (wx, wy) => ({ x: Math.round(wx), y: Math.round(wy) }),
    },
    { emptyFlora: true, emptyFauna: true, waterY: 220 }
  );
}

describe('CuttingsMarket', () => {
  it('provides at least 8 flora guide entries with lookup support', () => {
    expect(FLORA_GUIDE_CATALOG.length).toBeGreaterThanOrEqual(8);
    expect(PLANTABLE_CUTTING_SPECIES).toEqual(['rotala', 'ludwigia', 'vallisneria', 'anubias', 'marimo', 'fern_vine']);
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
    expect(getTotalCuttingsCount(afterAdd)).toBe(5);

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

  it('consumes cuttings cleanly for planting and rejects empty stock', () => {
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

  it('consumes cuttings for dry leaves from the largest-stock species and rejects empty basket', () => {
    const empty = consumeCuttingForLeaf({});
    expect(empty.ok).toBe(false);
    expect(empty.consumedSpecies).toBeNull();

    const r1 = consumeCuttingForLeaf({ rotala: 1, vallisneria: 3, anubias: 3 });
    expect(r1.ok).toBe(true);
    expect(r1.consumedSpecies).toBe('vallisneria');
    expect(r1.nextBasket).toEqual({ rotala: 1, vallisneria: 2, anubias: 3 });

    const r2 = consumeCuttingForLeaf({ custom_moss: 1 });
    expect(r2.ok).toBe(true);
    expect(r2.consumedSpecies).toBe('custom_moss');
    expect(r2.nextBasket).toEqual({});
  });

  it('exchanges 3 cuttings of one species for 1 of another', () => {
    const fail = exchangeCuttings({ rotala: 2 }, 'rotala', 'anubias', 3);
    expect(fail.ok).toBe(false);
    expect(fail.nextBasket).toEqual({ rotala: 2 });

    const ok = exchangeCuttings({ rotala: 3, vallisneria: 1 }, 'rotala', 'anubias', 3);
    expect(ok.ok).toBe(true);
    expect(ok.nextBasket).toEqual({ vallisneria: 1, anubias: 1 });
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

describe('EcosystemEngine flora closed-loop limits & pruning', () => {
  it('enforces minimum spacing, per-species cap, total stem cap, and allows bypassPlayLimits', () => {
    const eco = makeTestEco();
    expect(eco.plantAt(100, 260, 'rotala')).toBe(true);
    // Too close
    expect(eco.plantAt(100 + PLAY_STEM_MIN_SPACING_PX - 2, 260, 'vallisneria')).toBe(false);
    expect(eco.lastPlantRejectReason).toContain('太挤');

    // Fill rotala up to per-species cap
    for (let i = 1; i < PLAY_MAX_STEMS_PER_SPECIES; i++) {
      expect(eco.plantAt(100 + i * 20, 260, 'rotala')).toBe(true);
    }
    expect(eco.plantAt(400, 260, 'rotala')).toBe(false);
    expect(eco.lastPlantRejectReason).toContain(`${PLAY_MAX_STEMS_PER_SPECIES}`);

    // Fill remaining species up to total PLAY_MAX_STEMS
    const others = ['vallisneria', 'anubias'] as const;
    let x = 240;
    for (const sp of others) {
      for (let i = 0; i < PLAY_MAX_STEMS_PER_SPECIES; i++) {
        expect(eco.plantAt(x, 260, sp)).toBe(true);
        x += 16;
      }
    }
    expect(eco.stems.length).toBe(PLAY_MAX_STEMS);
    expect(eco.plantAt(580, 260, 'marimo')).toBe(false);
    expect(eco.lastPlantRejectReason).toContain(`${PLAY_MAX_STEMS}`);

    // Genesis bypass still works
    expect(eco.plantAt(580, 260, 'marimo', { bypassPlayLimits: true })).toBe(true);
  });

  it('enforces vine spacing and PLAY_MAX_VINES cap', () => {
    const eco = makeTestEco();
    expect(eco.plantVineAt(100, 120)).toBe(true);
    expect(eco.plantVineAt(100 + PLAY_VINE_MIN_SPACING_PX - 4, 120)).toBe(false);
    expect(eco.lastPlantRejectReason).toContain('已经有垂藤');

    for (let i = 1; i < PLAY_MAX_VINES; i++) {
      expect(eco.plantVineAt(100 + i * 40, 120)).toBe(true);
    }
    expect(eco.vines.length).toBe(PLAY_MAX_VINES);
    expect(eco.plantVineAt(520, 120)).toBe(false);
    expect(eco.lastPlantRejectReason).toContain(`${PLAY_MAX_VINES}`);
  });

  it('yields cuttings only from mature cuts, counts light shaping without cuttings, and uproots short stems/vines', () => {
    const eco = makeTestEco();
    // 1. Short stem (segments = 4, < 5) -> light shaping, 0 cuttings
    eco.plantAt(120, 260, 'rotala');
    eco.stems[0].segments = 4;
    const ptsShort = getStemJoints(eco.stems[0], eco.elapsed, eco.windWaveX, eco.windEnergy);
    const tipShort = ptsShort[ptsShort.length - 1];
    const c1 = eco.cutAlongSegment(tipShort.x - 10, tipShort.y, tipShort.x + 10, tipShort.y);
    expect(c1).toBe(1);
    expect(eco.lastShapedCount).toBe(1);
    expect(eco.lastCutSpeciesCounts.rotala || 0).toBe(0);

    // 2. Mature stem (segments = 9, cut >= 2) -> harvests 1 cutting
    eco.stems[0].segments = 9;
    const ptsMat = getStemJoints(eco.stems[0], eco.elapsed, eco.windWaveX, eco.windEnergy);
    const midMat = ptsMat[4];
    const c2 = eco.cutAlongSegment(midMat.x - 10, midMat.y, midMat.x + 10, midMat.y);
    expect(c2).toBe(1);
    expect(eco.lastCutSpeciesCounts.rotala).toBe(1);
    expect(eco.lastUprootedCount).toBe(0);

    // 3. Very short stem (segments <= 2) -> uprooted & removed, returns 1 cutting
    eco.stems[0].segments = 2;
    const ptsUproot = getStemJoints(eco.stems[0], eco.elapsed, eco.windWaveX, eco.windEnergy);
    const basePt = ptsUproot[1];
    const c3 = eco.cutAlongSegment(basePt.x - 10, basePt.y, basePt.x + 10, basePt.y);
    expect(c3).toBe(1);
    expect(eco.lastUprootedCount).toBe(1);
    expect(eco.lastCutSpeciesCounts.rotala).toBe(1);
    expect(eco.stems.length).toBe(0);

    // 4. Short vine (segments <= 3) -> uprooted & removed, returns 1 fern_vine cutting
    eco.plantVineAt(200, 120);
    eco.vines[0].segments = 3;
    const vPts = getVineJoints(eco.vines[0], eco.elapsed, eco.windWaveX, eco.windEnergy);
    const c4 = eco.cutAlongSegment(vPts[1].x - 10, vPts[1].y, vPts[1].x + 10, vPts[1].y);
    expect(c4).toBe(1);
    expect(eco.lastUprootedCount).toBe(1);
    expect(eco.lastCutSpeciesCounts.fern_vine).toBe(1);
    expect(eco.vines.length).toBe(0);
  });

  it('slows stem regrowth interval when tank density exceeds 12 stems', () => {
    const eco = makeTestEco();
    for (let i = 0; i < 16; i++) {
      eco.plantAt(40 + i * 20, 260, 'rotala', { bypassPlayLimits: true });
      eco.stems[i].segments = 6;
      eco.stems[i].maxSegments = 12;
      eco.stems[i].regrowTimer = 0.01;
    }
    eco.step(0.05);
    // 9.0 + (16 - 12) * 2.1 = 17.4
    expect(eco.stems[0].segments).toBe(7);
    expect(eco.stems[0].regrowTimer).toBeCloseTo(17.4, 2);
  });
});
