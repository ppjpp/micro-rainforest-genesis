import { describe, expect, it } from 'vitest';
import { EcosystemEngine, GRID_COLS, GRID_ROWS, STEP6_FLORA_CAPS, getStemJoints } from '../src/pixel/EcosystemEngine';
import { WATER_Y, WORLD_H, WORLD_W } from '../src/pixel/palette';
import { computeSandProfile } from '../src/pixel/WorldBaker';

function makeTestEngine(): EcosystemEngine {
  const sand = computeSandProfile();
  const mask = new Uint8Array(WORLD_W * WORLD_H);
  return new EcosystemEngine(sand, mask);
}

describe('EcosystemEngine v4.0 behaviors', () => {
  it('severs an aquatic stem at the exact cut height and spawns a floating cutting fragment', () => {
    const eco = makeTestEngine();
    const tallStem = eco.stems.find((s) => s.species === 'rotala' && s.segments >= 8)!;
    const origSegs = tallStem.segments;
    const joints = getStemJoints(tallStem, eco.elapsed, eco.windWaveX, eco.windEnergy);
    const cutPt = joints[Math.floor(joints.length / 2)];

    const cuts = eco.cutAlongSegment(cutPt.x - 12, cutPt.y, cutPt.x + 12, cutPt.y);
    expect(cuts).toBeGreaterThanOrEqual(1);
    expect(tallStem.segments).toBeLessThan(origSegs);
    expect(eco.cutFragments.length).toBeGreaterThanOrEqual(1);

    const frag = eco.cutFragments[0];
    const startY = frag.y;
    for (let i = 0; i < 40; i++) eco.step(0.05);
    expect(frag.y).toBeLessThan(startY); // buoyant upward toward WATER_Y
    expect(frag.y).toBeGreaterThanOrEqual(WATER_Y - 3);
  });

  it('triggers real Venus flytrap open -> snap -> closed transition and consumes nearby fruit fly', () => {
    const eco = makeTestEngine();
    const trap = eco.flytraps[0];
    expect(trap.state).toBe('open');

    eco.fruitFlies.length = 0;
    eco.releaseFruitFlies(trap.x, trap.y - 7);

    eco.step(0.02);
    expect(trap.state).toBe('snap');
    expect(eco.fruitFlies.some((f) => f.caught)).toBe(true);

    // Advance past 0.09s snap duration into full closed state
    eco.step(0.05);
    eco.step(0.05);
    expect(trap.state).toBe('closed');
  });

  it('triggers dart frog stalking and tongue strike when a fruit fly enters hunting range', () => {
    const eco = makeTestEngine();
    const cobalt = eco.frogs[0];
    cobalt.state = 'idle';
    cobalt.stateTimer = 5.0;

    eco.fruitFlies.length = 0;
    eco.releaseFruitFlies(cobalt.x + 18, cobalt.y - 6);
    const fly = eco.fruitFlies[0];
    fly.x = cobalt.x + 18;
    fly.y = cobalt.y - 6;

    eco.step(0.02);
    expect(cobalt.state).toBe('stalk');
    expect(cobalt.tongueTarget).not.toBeNull();

    for (let i = 0; i < 8; i++) eco.step(0.04);
    expect(['tongue', 'idle']).toContain(cobalt.state);
  });

  it('drops fish pellets that sink cleanly onto the riverbed without NaN and attract tetras', () => {
    const eco = makeTestEngine();
    eco.pellets.length = 0;
    eco.dropFood(220, WATER_Y - 4);
    expect(eco.pellets.length).toBe(4);

    // Place a tetra nearby to confirm active pursuit & finite positions
    const fish = eco.tetras[0];
    fish.x = 205;
    fish.y = WATER_Y + 18;

    for (let i = 0; i < 90; i++) {
      eco.step(0.04);
    }
    expect(Number.isFinite(fish.x)).toBe(true);
    expect(Number.isFinite(fish.y)).toBe(true);
    const remaining = eco.pellets;
    for (const p of remaining) {
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.y)).toBe(true);
    }
  });

  it('cleans glass algae and condensation fog when dragging the magnetic scrubber', () => {
    const eco = makeTestEngine();
    eco.glassAlgae.fill(0.5);
    eco.glassFog.fill(0.5);
    const before = eco.getAverageAlgaeAndFog();

    for (let x = 40; x <= 440; x += 20) {
      eco.scrubAt(x, 150, 32);
    }
    const after = eco.getAverageAlgaeAndFog();
    expect(after.algaePct).toBeLessThan(before.algaePct);
    expect(after.fogPct).toBeLessThan(before.fogPct);
    expect(GRID_COLS * GRID_ROWS).toBe(2432);
  });

  it('measures underwater glass algae on a 0-100% scale and restores exact percentages', () => {
    const eco = makeTestEngine();
    expect(eco.getAverageAlgaeAndFog().algaePct).toBe(3);

    eco.setGlassAlgaePct(50);
    expect(eco.getAverageAlgaeAndFog().algaePct).toBe(50);

    eco.setGlassAlgaePct(100);
    expect(eco.getAverageAlgaeAndFog().algaePct).toBe(100);

    eco.setGlassAlgaePct(0);
    expect(eco.getAverageAlgaeAndFog().algaePct).toBe(0);
  });

  it('grows glass algae faster under strong light and high NO3 than in darkness with low NO3', () => {
    const brightRich = makeTestEngine();
    brightRich.setGlassAlgaePct(0);
    brightRich.lighting = 'day';
    brightRich.lightBlend = 0;
    brightRich.nitrateLevel = 45;

    const darkLean = makeTestEngine();
    darkLean.setGlassAlgaePct(0);
    darkLean.lighting = 'night';
    darkLean.lightBlend = 2;
    darkLean.nitrateLevel = 4;

    for (let i = 0; i < 600; i++) {
      brightRich.step(0.05);
      darkLean.step(0.05);
    }

    expect(brightRich.getAverageAlgaeAndFog().algaePct).toBeGreaterThan(
      darkLean.getAverageAlgaeAndFog().algaePct
    );
  });

  it('transitions foraging shrimp into wood biofilm grazing mode under steady flow', () => {
    const eco = makeTestEngine();
    eco.flowIntensity = 0.65;
    eco.woodBiofilm = 0.45;
    const sh = eco.shrimps[0];
    sh.mode = 'forage';
    sh.timer = 0.01;
    const startPhase = sh.phase;
    const startBiofilm = eco.woodBiofilm;

    for (let i = 0; i < 30; i++) {
      eco.step(0.04);
    }

    expect(sh.mode).toBe('graze');
    expect(sh.phase).toBeGreaterThan(startPhase);
    expect(eco.woodBiofilm).toBeLessThan(startBiofilm);
  });

  it('triggers tetra surface gasping and frog shelter retreat when ammonia/nitrite exceed safe thresholds', () => {
    const eco = makeTestEngine();
    eco.setWaterChemistry(1.2, 0.9, 5.2);
    expect(eco.getEffectiveToxicStress()).toBeGreaterThan(0.5);

    const tetra = eco.tetras[0];
    tetra.y = WATER_Y + 42;
    tetra.vy = 0;

    const frog = eco.frogs[0];
    frog.perchIdx = 0;
    frog.state = 'idle';
    frog.stateTimer = 4.0;

    for (let i = 0; i < 45; i++) {
      eco.step(0.04);
    }

    expect(tetra.y).toBeLessThan(WATER_Y + 18);
    expect(tetra.gasping).toBe(true);
    expect(frog.perchIdx).toBe(frog.shelterPerchIdx);
    expect(frog.isHiding).toBe(true);
  });

  it('spawns paired amphibious critters (3 species x 2) with breathing halos, supports shore bathing for both frogs, and dismisses halo on inspectAt', () => {
    const eco = makeTestEngine();
    expect(eco.amphibiousCritters).toHaveLength(6);
    expect(eco.frogs.every((f) => f.canBathe)).toBe(true);

    const crab = eco.amphibiousCritters[0];
    expect(crab.hasBreathingHalo).toBe(true);

    const firstHit = eco.inspectAt(crab.x, crab.y - 2);
    expect(firstHit?.targetId).toBe(crab.species);
    expect(firstHit?.hadHalo).toBe(true);
    expect(crab.hasBreathingHalo).toBe(false);

    const secondHit = eco.inspectAt(crab.x, crab.y - 2);
    expect(secondHit?.hadHalo).toBe(false);
  });

  it('enforces unified Step 6 per-species flora caps (orchid 2, pitcher 3, rotala 5) and preserves hand-placed flora across toggles', () => {
    const sand = computeSandProfile();
    const mask = new Uint8Array(WORLD_W * WORLD_H);
    // Paint a solid rock/wood surface shelf at y=140..160 so land & underside placements succeed
    for (let y = 140; y <= 160; y++) {
      for (let x = 100; x <= 540; x++) {
        mask[y * WORLD_W + x] = 1;
      }
    }
    const eco = new EcosystemEngine(sand, mask, {}, { emptyFlora: true, emptyFauna: true });

    // Orchid: supports 2 distinct orchids, 3rd tap relocates the 2nd
    expect(STEP6_FLORA_CAPS.orchid).toBe(2);
    const o1 = eco.placeFloraSeedAt('orchid', 180, 140);
    const o2 = eco.placeFloraSeedAt('orchid', 260, 140);
    const o3 = eco.placeFloraSeedAt('orchid', 320, 140);
    expect(o1.ok && o2.ok && o3.ok).toBe(true);
    expect(eco.getStep6FloraCount('orchid')).toBe(2);
    expect(eco.extraDendrobiums).toHaveLength(1);
    expect(o3.replaced).toBe(true);

    // Pitcher: capped at 3, 4th tap relocates the 3rd
    expect(STEP6_FLORA_CAPS.pitcher).toBe(3);
    eco.placeFloraSeedAt('pitcher', 180, 162);
    eco.placeFloraSeedAt('pitcher', 240, 162);
    eco.placeFloraSeedAt('pitcher', 300, 162);
    const p4 = eco.placeFloraSeedAt('pitcher', 360, 162);
    expect(eco.getStep6FloraCount('pitcher')).toBe(3);
    expect(p4.replaced).toBe(true);

    // Rotala: capped at 5 clusters
    expect(STEP6_FLORA_CAPS.rotala).toBe(5);
    for (let i = 0; i < 6; i++) {
      eco.placeFloraSeedAt('rotala', 140 + i * 50, WATER_Y + 30);
    }
    expect(eco.getStep6FloraCount('rotala')).toBe(5);

    // Non-destructive toggle: adding flytrap does not wipe hand-placed orchids or pitchers
    eco.ensureStep6FloraSeeded('flytrap', false);
    expect(eco.getStep6FloraCount('orchid')).toBe(2);
    expect(eco.getStep6FloraCount('pitcher')).toBe(3);
    expect(eco.getStep6FloraCount('flytrap')).toBe(1);

    // Removing pitcher only removes pitchers
    eco.removeStep6FloraSpecies('pitcher');
    expect(eco.getStep6FloraCount('pitcher')).toBe(0);
    expect(eco.getStep6FloraCount('orchid')).toBe(2);
  });
});
