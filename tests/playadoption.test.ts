import { describe, expect, it } from 'vitest';
import { EcosystemEngine } from '../src/pixel/EcosystemEngine';
import { WORLD_H, WORLD_W } from '../src/pixel/palette';

function makeSandAndMask() {
  const sand = new Float32Array(WORLD_W);
  sand.fill(326);
  const mask = new Uint8Array(WORLD_W * WORLD_H);
  return { sand, mask };
}

describe('Play-mode late adoption, reagents, environmental responses & graceful casualty', () => {
  it('supports introducing and releasing regular fauna species live without wiping existing critters', () => {
    const { sand, mask } = makeSandAndMask();
    const eco = new EcosystemEngine(sand, mask, {}, { emptyFlora: false, emptyFauna: true });

    expect(eco.getActiveFaunaSpeciesIds()).toEqual([]);
    expect(eco.introduceFaunaSpecies('shrimp')).toBe(true);
    expect(eco.introduceFaunaSpecies('fire_newt')).toBe(true);
    expect(eco.introduceFaunaSpecies('fire_newt')).toBe(false); // already present
    expect(eco.getActiveFaunaSpeciesIds()).toContain('shrimp');
    expect(eco.getActiveFaunaSpeciesIds()).toContain('fire_newt');

    expect(eco.releaseFaunaSpecies('fire_newt')).toBe(true);
    expect(eco.getActiveFaunaSpeciesIds()).not.toContain('fire_newt');
    expect(eco.getActiveFaunaSpeciesIds()).toContain('shrimp');
  });

  it('allows Play-mode microbes/reagents to unlock biolum mushrooms, springtails, and blackwater tannin', () => {
    const { sand, mask } = makeSandAndMask();
    const eco = new EcosystemEngine(sand, mask, {}, { emptyFlora: true, emptyFauna: true });
    eco.hasSpringtail = false;
    eco.waterTannin = 0.1;

    eco.applyPlayMicrobeOrReagent('springtail');
    expect(eco.hasSpringtail).toBe(true);

    eco.applyPlayMicrobeOrReagent('tannin');
    expect(eco.waterTannin).toBeGreaterThanOrEqual(0.3);

    eco.applyPlayMicrobeOrReagent('biolum_spore');
    expect(eco.mushroomClusters.length).toBeGreaterThan(0);
    expect(eco.fireflies.length).toBeGreaterThanOrEqual(14);
  });

  it('spawns graceful non-gory organic flocs on schooling casualty and tracks plant redness/dryness', () => {
    const { sand, mask } = makeSandAndMask();
    const eco = new EcosystemEngine(sand, mask, {});
    const beforeTetras = eco.tetras.length;
    expect(beforeTetras).toBeGreaterThan(2);

    const cas = eco.applyGracefulCasualty();
    expect(cas).not.toBeNull();
    expect(cas?.kind).toBe('floc');
    expect(eco.tetras.length).toBe(beforeTetras - 1);
    expect(eco.organicFlocs.length).toBe(1);

    eco.baseHumidity = 42;
    eco.humidityPct = 42;
    eco.greenWater = 0.7;
    for (let i = 0; i < 90; i++) eco.step(0.05);
    expect(eco.mossDryness).toBeGreaterThan(0.3);
    expect(eco.rotalaRedness).toBeLessThan(0.5);
  });
});
