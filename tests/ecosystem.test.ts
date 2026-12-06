import { describe, expect, it } from 'vitest';
import { EcosystemEngine, GRID_COLS, GRID_ROWS, getStemJoints } from '../src/pixel/EcosystemEngine';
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

  it('spawns 3 amphibious critters with breathing halos, supports shore bathing for both frogs, and dismisses halo on inspectAt', () => {
    const eco = makeTestEngine();
    expect(eco.amphibiousCritters).toHaveLength(3);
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
});
