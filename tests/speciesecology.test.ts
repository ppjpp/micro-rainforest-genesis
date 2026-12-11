import { describe, expect, it } from 'vitest';
import {
  ECO_DAY_SEC,
  FEED_REQUIRED_SPECIES,
  HUNGRY_ROLE_EFFICIENCY,
  HUNGRY_SPEED_MULTIPLIER,
  SATIETY_COMFORT_THRESHOLD,
  SATIETY_FULL_THRESHOLD,
  SATIETY_OFFLINE_FLOOR,
  SATIETY_SELF_SUSTAIN_FLOOR,
  SELF_SUSTAINING_SPECIES,
  applyOfflineSatietyDecay,
  computeDiminishingWeight,
  computeSpeciesRoles,
  createSpeciesEcologyState,
  feedSpeciesSatiety,
  getSpeciesAppetite,
  getSpeciesFoodInterest,
  getSpeciesRoleEfficiency,
  getSpeciesRoleInfo,
  getSpeciesSatiety,
  getSpeciesSpeedMultiplier,
  resetSpeciesSatietyOnIntroduce,
  stepSpeciesEcology,
} from '../src/engine/SpeciesEcology';
import { stepNitrateBalance } from '../src/engine/MicroClimateLoop';
import { EcosystemEngine } from '../src/pixel/EcosystemEngine';
import { WORLD_H, WORLD_W } from '../src/pixel/palette';
import type { StarterFaunaId } from '../src/pixel/WorldRecipe';

describe('SpeciesEcology diminishing returns & roles', () => {
  it('computes diminishing weight E(n) and caps at 3.0', () => {
    expect(computeDiminishingWeight(0)).toBe(0);
    expect(computeDiminishingWeight(1)).toBe(1.0);
    expect(computeDiminishingWeight(2)).toBe(1.8);
    expect(computeDiminishingWeight(3)).toBe(2.35);
    expect(computeDiminishingWeight(4)).toBe(2.65);
    expect(computeDiminishingWeight(5)).toBe(2.8);
    expect(computeDiminishingWeight(10)).toBe(3.0);
  });

  it('scales role efficiency and movement speed down when hungry', () => {
    const state = createSpeciesEcologyState(['tetra', 'vampire_crab', 'shrimp'], 20);
    const roles = computeSpeciesRoles(state, { tetra: 2, vampire_crab: 1, shrimp: 2 });
    expect(roles.hasHungrySpecies).toBe(true);
    expect(roles.tetraEff).toBeCloseTo(1.8 * HUNGRY_ROLE_EFFICIENCY, 3);
    expect(roles.crabEff).toBeCloseTo(1.0 * HUNGRY_ROLE_EFFICIENCY, 3);
    expect(getSpeciesSpeedMultiplier(state, 'tetra')).toBe(HUNGRY_SPEED_MULTIPLIER);

    const fed = feedSpeciesSatiety(state, 'tetra', 'pellet');
    expect(getSpeciesSatiety(fed, 'tetra')).toBeGreaterThanOrEqual(50);
    expect(getSpeciesSpeedMultiplier(fed, 'tetra')).toBe(1.0);
  });

  it('keeps self-sustaining species >= 40 when natural forage exists, while feed-required decay to 0', () => {
    let state = createSpeciesEcologyState(['shrimp', 'snail', 'stiphodon_goby', 'tetra', 'cobalt_frog'], 50);
    for (let i = 0; i < 60; i++) {
      state = stepSpeciesEcology(
        state,
        {
          counts: { shrimp: 2, snail: 1, stiphodon_goby: 1, tetra: 2, cobalt_frog: 1 },
          algaePct: 14,
          greenWater: 0.08,
          decayingPellets: 0,
          sanctuaryLock: true,
        },
        10
      ).nextState;
    }
    expect(getSpeciesSatiety(state, 'shrimp')).toBeGreaterThanOrEqual(SATIETY_SELF_SUSTAIN_FLOOR);
    expect(getSpeciesSatiety(state, 'snail')).toBeGreaterThanOrEqual(SATIETY_SELF_SUSTAIN_FLOOR);
    expect(getSpeciesSatiety(state, 'stiphodon_goby')).toBeGreaterThanOrEqual(SATIETY_SELF_SUSTAIN_FLOOR);
    expect(getSpeciesSatiety(state, 'tetra')).toBeLessThan(10);
    expect(getSpeciesSatiety(state, 'cobalt_frog')).toBeLessThan(10);
  });

  it('never causes starvation casualty in sanctuary mode, but triggers one after 1 eco-day at 0 in challenge mode', () => {
    let state = createSpeciesEcologyState(['tetra'], 0);
    for (let i = 0; i < 25; i++) {
      const res = stepSpeciesEcology(
        state,
        {
          counts: { tetra: 3 },
          algaePct: 0,
          greenWater: 0,
          decayingPellets: 0,
          sanctuaryLock: true,
        },
        10
      );
      state = res.nextState;
      expect(res.starvedSpeciesId).toBeNull();
    }

    let starved: string | null = null;
    for (let i = 0; i < Math.ceil(ECO_DAY_SEC / 10) + 1; i++) {
      const res = stepSpeciesEcology(
        state,
        {
          counts: { tetra: 3 },
          algaePct: 0,
          greenWater: 0,
          decayingPellets: 0,
          sanctuaryLock: false,
        },
        10
      );
      state = res.nextState;
      if (res.starvedSpeciesId) {
        starved = res.starvedSpeciesId;
        break;
      }
    }
    expect(starved).toBe('tetra');
    expect(state.totalStarvationCasualties).toBe(1);
  });

  it('clamps offline satiety decay at floor 30 and returns role info', () => {
    const state = createSpeciesEcologyState(['tetra', 'fire_newt'], 80);
    const after = applyOfflineSatietyDecay(state, 10);
    expect(getSpeciesSatiety(after, 'tetra')).toBe(SATIETY_OFFLINE_FLOOR);
    expect(getSpeciesSatiety(after, 'fire_newt')).toBe(SATIETY_OFFLINE_FLOOR);
    expect(getSpeciesRoleInfo('vampire_crab').isFeedRequired).toBe(true);
    expect(getSpeciesRoleInfo('shrimp').isFeedRequired).toBe(false);
  });
});

describe('Stateful nitrate balance', () => {
  it('accumulates NO3 when bioload + detritus exceed flora uptake, and drops when flora is lush & vigorous', () => {
    let no3 = 10;
    for (let i = 0; i < 60; i++) {
      no3 = stepNitrateBalance(no3, {
        bioloadU: 8,
        floraBiomassU: 1.0,
        pruneVitality: 0.6,
        detritusNo3PerSec: 0.04,
        dtSec: 1,
      });
    }
    expect(no3).toBeGreaterThan(13);

    const highNo3 = no3;
    for (let i = 0; i < 60; i++) {
      no3 = stepNitrateBalance(no3, {
        bioloadU: 1,
        floraBiomassU: 12,
        pruneVitality: 1.0,
        detritusNo3PerSec: 0,
        dtSec: 1,
      });
    }
    expect(no3).toBeLessThan(highNo3);
  });
});

describe('Species Ecology Closed-Loop Contract', () => {
  const makeBareEco = () =>
    new EcosystemEngine(
      new Float32Array(WORLD_W).fill(290),
      new Uint8Array(WORLD_W * WORLD_H),
      {},
      { waterY: 210, emptyFlora: true, emptyFauna: true }
    );

  it('every FEED_REQUIRED_SPECIES eats its target food in EcosystemEngine and raises satiety', () => {
    for (const sp of FEED_REQUIRED_SPECIES) {
      const eco = makeBareEco();
      eco.introduceFaunaSpecies(sp as StarterFaunaId);
      eco.eatenFeedEvents = [];

      if (sp === 'tetra') {
        const t = eco.tetras[0];
        eco.pellets.push({ x: t.x + 2, y: t.y, vx: 0, vy: 0, settled: false, eaten: false, age: 0 });
      } else if (sp === 'vampire_crab') {
        const c = eco.amphibiousCritters[0];
        eco.pellets.push({ x: c.x + 4, y: eco.waterY + 4, vx: 0, vy: 0, settled: true, eaten: false, age: 0 });
      } else if (sp === 'fire_newt') {
        const n = eco.amphibiousCritters[0];
        n.state = 'swim';
        eco.pellets.push({ x: n.x + 6, y: n.y, vx: 0, vy: 0, settled: false, eaten: false, age: 0 });
      } else if (sp === 'cobalt_frog' || sp === 'golden_frog') {
        const f = eco.frogs[0];
        f.state = 'idle';
        eco.fruitFlies.push({
          id: 999,
          x: f.x + 12,
          y: f.y - 6,
          vx: 0,
          vy: 0,
          anchorX: f.x + 12,
          anchorY: f.y - 6,
          phase: 0,
          caught: false,
          age: 0,
        });
      } else if (sp === 'day_gecko') {
        // WB minimal unblock: new feed-required backwall gecko hunts handheld fruit flies
        const g = eco.dayGeckos[0];
        eco.fruitFlies.push({
          id: 998,
          x: g.x + 16,
          y: Math.min(eco.waterY - 30, g.y + 8),
          vx: 0,
          vy: 0,
          anchorX: g.x + 16,
          anchorY: Math.min(eco.waterY - 30, g.y + 8),
          phase: 0,
          caught: false,
          age: 0,
        });
      }

      for (let i = 0; i < 40 && !eco.eatenFeedEvents.some((ev) => ev.species === sp); i++) {
        eco.step(0.05);
      }

      const matched = eco.eatenFeedEvents.find((ev) => ev.species === sp);
      expect(matched, `${sp} must produce an eatenFeedEvent`).toBeDefined();
      const baseState = createSpeciesEcologyState([sp], 20);
      const fedState = feedSpeciesSatiety(baseState, matched!.species, matched!.foodType);
      expect(getSpeciesSatiety(fedState, sp)).toBeGreaterThan(20);
    }
  });

  it('every SELF_SUSTAINING_SPECIES survives clean tank with woodBiofilm without starvation', () => {
    let state = createSpeciesEcologyState([...SELF_SUSTAINING_SPECIES], 50);
    const counts: Record<string, number> = {};
    for (const sp of SELF_SUSTAINING_SPECIES) counts[sp] = 2;
    const steps = Math.ceil((ECO_DAY_SEC * 2) / 10);
    for (let i = 0; i < steps; i++) {
      const res = stepSpeciesEcology(
        state,
        {
          counts,
          algaePct: 0,
          greenWater: 0,
          decayingPellets: 0,
          woodBiofilm: 0.05,
          dryLeafCount: 0,
          sanctuaryLock: false,
        },
        10
      );
      state = res.nextState;
      expect(res.starvedSpeciesId).toBeNull();
    }
    for (const sp of SELF_SUSTAINING_SPECIES) {
      expect(getSpeciesSatiety(state, sp)).toBeGreaterThanOrEqual(SATIETY_SELF_SUSTAIN_FLOOR);
    }
  });

  it('preserves DryLeaf lastAquaticEater attribution even if grazer moves away on final tick', () => {
    const eco = makeBareEco();
    eco.introduceFaunaSpecies('shrimp');
    const sh = eco.shrimps[0];
    eco.dryLeaves.push({
      x: sh.x,
      y: sh.y,
      vx: 0,
      vy: 0,
      inWater: true,
      settled: true,
      phase: 0,
      shade: 0,
      age: 50,
      life: 55,
      tanninReleased: true,
    });
    eco.eatenFeedEvents = [];
    eco.step(0.05);
    expect(eco.dryLeaves[0].lastAquaticEater).toBe('shrimp');

    // Move shrimp away before the final decomposition tick
    sh.x += 120;
    eco.dryLeaves[0].age = eco.dryLeaves[0].life - 0.01;
    eco.step(0.05);
    expect(eco.dryLeaves.length).toBe(0);
    expect(eco.eatenFeedEvents.some((ev) => ev.species === 'shrimp')).toBe(true);
  });

  it('scales snail movement speed via EcosystemEngine.speciesSpeedMult', () => {
    const ecoNormal = makeBareEco();
    const ecoSlow = makeBareEco();
    ecoNormal.introduceFaunaSpecies('snail');
    ecoSlow.introduceFaunaSpecies('snail');
    ecoNormal.snails[0].x = 220;
    ecoNormal.snails[0].dir = 1;
    ecoSlow.snails[0].x = 220;
    ecoSlow.snails[0].dir = 1;
    ecoNormal.speciesSpeedMult = { snail: 1.0 };
    ecoSlow.speciesSpeedMult = { snail: 0.5 };

    for (let i = 0; i < 10; i++) {
      ecoNormal.step(0.05);
      ecoSlow.step(0.05);
    }
    const normalDx = ecoNormal.snails[0].x - 220;
    const slowDx = ecoSlow.snails[0].x - 220;
    expect(normalDx).toBeGreaterThan(1.5);
    expect(slowDx).toBeCloseTo(normalDx * 0.5, 2);
  });

  it('computes satiety-driven food interest curve across hungry, normal, comfort, and full bands', () => {
    expect(getSpeciesFoodInterest(20)).toBe(1.2);
    expect(getSpeciesFoodInterest(50)).toBe(1.0);
    expect(getSpeciesFoodInterest(SATIETY_COMFORT_THRESHOLD)).toBe(1.0);
    expect(getSpeciesFoodInterest(80)).toBeCloseTo(0.625, 3);
    expect(getSpeciesFoodInterest(SATIETY_FULL_THRESHOLD)).toBe(0);
    expect(getSpeciesFoodInterest(100)).toBe(0);

    const state = createSpeciesEcologyState(['tetra', 'cobalt_frog'], 95);
    expect(getSpeciesAppetite(state, 'tetra')).toBe(0);
    expect(getSpeciesAppetite(state, 'cobalt_frog')).toBe(0);
  });

  it('stops full tetras, frogs, shrimp, and snails from grabbing fresh food while letting full scavengers clean decaying pellets', () => {
    const eco = makeBareEco();
    eco.introduceFaunaSpecies('tetra');
    eco.introduceFaunaSpecies('cobalt_frog');
    eco.introduceFaunaSpecies('shrimp');
    eco.introduceFaunaSpecies('snail');
    eco.speciesSatiety = {
      tetra: 96,
      cobalt_frog: 96,
      shrimp: 96,
      snail: 96,
    };
    eco.eatenFeedEvents = [];

    const t = eco.tetras[0];
    t.x = 240;
    t.y = eco.waterY + 24;
    const f = eco.frogs[0];
    f.state = 'idle';
    const sh = eco.shrimps[0];
    sh.x = 180;
    sh.mode = 'forage';
    const sn = eco.snails[0];
    sn.x = 340;
    sn.dir = 1;

    // Fresh food near full tetra, frog, shrimp, and snail must be ignored
    eco.pellets.push(
      { x: t.x + 2, y: t.y, vx: 0, vy: 0, settled: false, eaten: false, age: 0 },
      { x: sh.x + 12, y: eco.sandProfile[Math.round(sh.x + 12)] - 1, vx: 0, vy: 0, settled: true, eaten: false, age: 0 },
      { x: sn.x + 2, y: eco.sandProfile[Math.round(sn.x + 2)] - 1, vx: 0, vy: 0, settled: true, eaten: false, age: 0 }
    );
    eco.fruitFlies.push({
      id: 1001,
      x: f.x + 14,
      y: f.y - 6,
      vx: 0,
      vy: 0,
      anchorX: f.x + 14,
      anchorY: f.y - 6,
      phase: 0,
      caught: false,
      age: 0,
    });

    for (let i = 0; i < 15; i++) {
      eco.step(0.05);
    }

    expect(eco.eatenFeedEvents.length).toBe(0);
    expect(eco.pellets.every((p) => !p.eaten)).toBe(true);
    expect(eco.fruitFlies[0].caught).toBe(false);

    // Decaying pellet (age >= 45) near full snail is still cleaned up
    eco.pellets.push({
      x: sn.x + 2,
      y: eco.sandProfile[Math.round(sn.x + 2)] - 1,
      vx: 0,
      vy: 0,
      settled: true,
      eaten: false,
      age: 50,
    });
    for (let i = 0; i < 8; i++) {
      eco.step(0.05);
    }
    expect(eco.eatenFeedEvents.some((ev) => ev.species === 'snail')).toBe(true);
  });

  it('scales per-pellet satiety gain by species population count so a school of fish does not hit 100% in one feed', () => {
    let state = createSpeciesEcologyState(['tetra'], 25);
    // 1 feed tap drops 4 pellets; for a school of 10 tetras, eating all 4 raises average satiety gradually
    for (let i = 0; i < 4; i++) {
      state = feedSpeciesSatiety(state, 'tetra', 'pellet', 10);
    }
    const afterOneFeed = getSpeciesSatiety(state, 'tetra');
    expect(afterOneFeed).toBeGreaterThan(35);
    expect(afterOneFeed).toBeLessThan(50);

    // Solitary frog (count=1) still gets full per-fly gain
    let frogState = createSpeciesEcologyState(['cobalt_frog'], 25);
    frogState = feedSpeciesSatiety(frogState, 'cobalt_frog', 'fly', 1);
    expect(getSpeciesSatiety(frogState, 'cobalt_frog')).toBe(70);
  });

  it('decouples hungry chase speed from idle lethargy so hungry gobies sprint faster toward pellets while still idling slower', () => {
    const ecoNormal = makeBareEco();
    const ecoHungry = makeBareEco();
    ecoNormal.introduceFaunaSpecies('stiphodon_goby');
    ecoHungry.introduceFaunaSpecies('stiphodon_goby');
    ecoNormal.speciesSpeedMult = { stiphodon_goby: 1.0 };
    ecoNormal.speciesSatiety = { stiphodon_goby: 50 };
    ecoHungry.speciesSpeedMult = { stiphodon_goby: HUNGRY_SPEED_MULTIPLIER };
    ecoHungry.speciesSatiety = { stiphodon_goby: 20 };

    // 1. Idle patrol (no pellets): hungry goby moves slower (~0.55x)
    const gn = ecoNormal.amphibiousCritters[0];
    const gh = ecoHungry.amphibiousCritters[0];
    gn.x = 180;
    gn.state = 'wet_graze';
    gn.facing = 1;
    gn.stateTimer = 5;
    gh.x = 180;
    gh.state = 'wet_graze';
    gh.facing = 1;
    gh.stateTimer = 5;
    for (let i = 0; i < 10; i++) {
      ecoNormal.step(0.05);
      ecoHungry.step(0.05);
    }
    expect(gh.x - 180).toBeLessThan((gn.x - 180) * 0.7);

    // 2. Active pellet chase: hungry goby (interest 1.2) sprints faster than normal goby (interest 1.0)
    gn.x = 180;
    gh.x = 180;
    ecoNormal.pellets.push({ x: 250, y: 285, vx: 0, vy: 0, settled: true, eaten: false, age: 0 });
    ecoHungry.pellets.push({ x: 250, y: 285, vx: 0, vy: 0, settled: true, eaten: false, age: 0 });
    for (let i = 0; i < 10; i++) {
      ecoNormal.step(0.05);
      ecoHungry.step(0.05);
    }
    expect(gh.x - 180).toBeGreaterThan(gn.x - 180);
  });

  it('smoothly ramps role efficiency between satiety 30 and 50 and resets satiety/starveSec on re-introduce', () => {
    const s30 = createSpeciesEcologyState(['tetra'], 30);
    const s40 = createSpeciesEcologyState(['tetra'], 40);
    const s50 = createSpeciesEcologyState(['tetra'], 50);
    expect(getSpeciesRoleEfficiency(s30, 'tetra')).toBe(HUNGRY_ROLE_EFFICIENCY);
    expect(getSpeciesRoleEfficiency(s40, 'tetra')).toBeCloseTo((HUNGRY_ROLE_EFFICIENCY + 1.0) / 2, 3);
    expect(getSpeciesRoleEfficiency(s50, 'tetra')).toBe(1.0);

    const starved = {
      satietyBySpecies: { tetra: 0 },
      starveSecBySpecies: { tetra: 170 },
      totalStarvationCasualties: 1,
    };
    const reintroduced = resetSpeciesSatietyOnIntroduce(starved, 'tetra', 82);
    expect(getSpeciesSatiety(reintroduced, 'tetra')).toBe(82);
    expect(reintroduced.starveSecBySpecies.tetra).toBe(0);
    expect(reintroduced.totalStarvationCasualties).toBe(1);
  });
});
