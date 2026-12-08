import { describe, expect, it } from 'vitest';
import {
  computeBackWallEcoModifiers,
  createDefaultStarterWallPlants,
  generateCandidateWallAnchors,
  plantOnWallAnchor,
  resolveBackWallStyle,
  resolveUpperWaterStyle,
  sanitizeWallPlants,
  stepWallFloraGrowth,
  trimWallAnchor,
} from '../src/engine/LivingBackWall';

describe('LivingBackWall v0.6.0 3D back-wall, upper water vein & crevice planting', () => {
  it('resolves backwards-compatible default back-wall & upper-water styles for legacy saves', () => {
    expect(resolveBackWallStyle('azalea_wood')).toBe('bark_fiber');
    expect(resolveBackWallStyle('seiryu_cliff')).toBe('slate_cliff');
    expect(resolveBackWallStyle('lava_cavern')).toBe('volcanic_wall');
    // Respects explicit cross-hardscape mix-and-match choices
    expect(resolveBackWallStyle('azalea_wood', 'volcanic_wall')).toBe('volcanic_wall');
    expect(resolveUpperWaterStyle('still')).toBe('seep_curtain');
    expect(resolveUpperWaterStyle('waterfall_mid')).toBe('high_cascade');
    expect(resolveUpperWaterStyle('waterfall_mid', 'mist_dry')).toBe('mist_dry');
  });

  it('generates curated anchors that keep lower-center hero negative space unobstructed', () => {
    const anchors = generateCandidateWallAnchors(220, 100);
    expect(anchors.length).toBe(10);
    // No wet-slope anchor should sit inside the central hero band (x in 240..400, y > 130)
    const centerBlocking = anchors.filter((a) => a.x >= 240 && a.x <= 400 && a.y > 130);
    expect(centerBlocking).toHaveLength(0);
  });

  it('keeps ecological modifiers strictly bounded within safe +/- 10-20% caps even at 100% wall saturation', () => {
    const anchors = generateCandidateWallAnchors(220, 100);
    const maxPlants = anchors.map((a) => ({
      anchorId: a.id,
      species: a.allowedSpecies[0],
      growth: 1.0,
    }));
    const mod = computeBackWallEcoModifiers('volcanic_wall', 'high_cascade', maxPlants);
    expect(mod.mediaBioBonus).toBe(0.12);
    expect(mod.flowAerationBonus).toBe(0.12);
    expect(mod.wallFloraBiomassU).toBeLessThanOrEqual(2.0);
    expect(mod.humidityEvapMultiplier).toBeGreaterThanOrEqual(0.75);
    expect(mod.humidityEvapMultiplier).toBeLessThanOrEqual(1.0);
  });

  it('supports planting, replacing, trimming, humid growth, dry wilting, and save sanitization', () => {
    const anchors = generateCandidateWallAnchors(220, 100);
    let plants = createDefaultStarterWallPlants(anchors);
    expect(plants.length).toBe(4);

    // Plant on an empty crevice
    const p1 = plantOnWallAnchor(plants, 'wall_mid_l1', 'mini_bromeliad');
    expect(p1.replaced).toBe(false);
    expect(p1.plants.length).toBe(5);
    plants = p1.plants;

    // Grow under humid lit conditions
    const before = plants.find((p) => p.anchorId === 'wall_mid_l1')!.growth;
    stepWallFloraGrowth(plants, 84, 1.0, 1.18, 10);
    const afterHumid = plants.find((p) => p.anchorId === 'wall_mid_l1')!.growth;
    expect(afterHumid).toBeGreaterThan(before);

    // Gently wilt under prolonged dryness (< 48% humidity)
    stepWallFloraGrowth(plants, 40, 1.0, 1.0, 10);
    const afterDry = plants.find((p) => p.anchorId === 'wall_mid_l1')!.growth;
    expect(afterDry).toBeLessThan(afterHumid);

    // Trim & remove
    const trimmed = trimWallAnchor(plants, 'wall_mid_l1');
    expect(trimmed.removed).toBe(true);
    expect(trimmed.plants.length).toBe(4);

    // Legacy undefined wallPlants sanitizes cleanly into starter set
    const legacy = sanitizeWallPlants(undefined, anchors);
    expect(legacy.length).toBe(4);
  });
});
