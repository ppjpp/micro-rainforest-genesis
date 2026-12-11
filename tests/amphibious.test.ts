import { describe, it, expect } from 'vitest';
import {
  computeAmphibiousZone,
  createAmphibiousCritterVariant,
  createInitialAmphibiousCritters,
  dismissCritterHalo,
  stepAmphibiousCritters,
  syncCritterDepthLayer,
} from '../src/engine/AmphibiousCritters';

describe('AmphibiousCritters', () => {
  it('initializes all 3 amphibious critters with breathing halo enabled', () => {
    const critters = createInitialAmphibiousCritters(210, 110);
    expect(critters).toHaveLength(3);
    expect(critters[0].species).toBe('vampire_crab');
    expect(critters[1].species).toBe('fire_newt');
    expect(critters[2].species).toBe('stiphodon_goby');
    expect(critters.every((c) => c.hasBreathingHalo)).toBe(true);
  });

  it('steps shoreline patrol, newt swim-to-bask-to-dive cycle, and goby rock grazing', () => {
    const waterY = 210;
    const waterfallX = 110;
    const critters = createInitialAmphibiousCritters(waterY, waterfallX);
    const querySurface = (x: number, hintY: number) => ({
      x,
      y: hintY < waterY ? waterY - 8 : waterY,
    });

    // Advance enough steps for crab state transition & newt climb_out -> bask
    for (let i = 0; i < 8; i++) {
      stepAmphibiousCritters(critters, querySurface, waterY, waterfallX, 0.8);
    }

    const crab = critters[0];
    expect(crab.y).toBeGreaterThanOrEqual(waterY - 6);
    expect(crab.y).toBeLessThanOrEqual(waterY + 6);

    const newt = critters[1];
    expect(['climb_out', 'bask', 'dive_in', 'swim']).toContain(newt.state);

    // Advance until newt completes basking & returns to swim
    let sawBask = newt.state === 'bask';
    for (let i = 0; i < 20; i++) {
      stepAmphibiousCritters(critters, querySurface, waterY, waterfallX, 0.6);
      if (newt.state === 'bask') sawBask = true;
    }
    expect(sawBask).toBe(true);
  });

  it('dismisses breathing halo once interacted', () => {
    const critters = createInitialAmphibiousCritters(210, 110);
    const firstTap = dismissCritterHalo(critters, 'vampire_crab_1');
    expect(firstTap).toBe(true);
    expect(critters[0].hasBreathingHalo).toBe(false);

    const secondTap = dismissCritterHalo(critters, 'vampire_crab_1');
    expect(secondTap).toBe(false);
    expect(dismissCritterHalo(critters, 'nonexistent')).toBe(false);
  });

  it('prevents goby from climbing dry high branches, keeps critters inside tank bounds, and blocks newt mid-air basking', () => {
    const waterY = 210;
    const rightWaterfallX = 540;
    const critters = createInitialAmphibiousCritters(waterY, rightWaterfallX, 640);
    // Simulate a high dry branch above water (y = waterY - 80) that a goby must reject
    const dryBranchSurface = (x: number, _hintY: number) => ({ x, y: waterY - 80 });

    for (let i = 0; i < 40; i++) {
      stepAmphibiousCritters(critters, dryBranchSurface, waterY, rightWaterfallX, 0.5, () => 260, 640);
      for (const c of critters) {
        expect(c.x).toBeGreaterThanOrEqual(28);
        expect(c.x).toBeLessThanOrEqual(612);
      }
      const goby = critters[2];
      expect(goby.y).toBeGreaterThanOrEqual(waterY - 6);
      expect(goby.y).toBeLessThanOrEqual(255);
      const newt = critters[1];
      expect(newt.state).not.toBe('bask');
    }
  });

  it('prevents crawlers from climbing in mid-air when querySurface only finds a distant rock 30px away', () => {
    const waterY = 210;
    const critters = createInitialAmphibiousCritters(waterY, 120, 640);
    const distantRockOnly = (x: number, _hintY: number) => ({ x: x + 30, y: waterY - 6 });

    for (let i = 0; i < 30; i++) {
      stepAmphibiousCritters(critters, distantRockOnly, waterY, 120, 0.5, () => 260, 640);
      const crab = critters[0];
      const newt = critters[1];
      const goby = critters[2];
      expect(crab.y).toBeGreaterThanOrEqual(waterY + 1);
      expect(newt.state).not.toBe('climb_out');
      expect(newt.state).not.toBe('bask');
      expect(goby.y).toBeGreaterThanOrEqual(waterY + 4);
    }
  });

  it('locks critter depthLayer while overlapping a foreground rock and only switches in open space', () => {
    const critters = createInitialAmphibiousCritters(210, 120, 640);
    const goby = critters[2];
    expect(goby.depthLayer).toBe('front');

    // Trying to switch to 'back' while overlapping a rock must be blocked (no mid-rock vanishing!)
    expect(syncCritterDepthLayer(goby, 'back', true)).toBe('front');
    expect(goby.depthLayer).toBe('front');

    // Once clear of the foreground rock (open space), switching to 'back' commits smoothly
    expect(syncCritterDepthLayer(goby, 'back', false)).toBe('back');
    expect(goby.depthLayer).toBe('back');

    // While crawling behind the rock, switching back to 'front' is locked until it emerges from the rock edge
    expect(syncCritterDepthLayer(goby, 'front', true)).toBe('back');
    expect(goby.depthLayer).toBe('back');

    // Emerged into open space -> cleanly switches back to 'front'
    expect(syncCritterDepthLayer(goby, 'front', false)).toBe('front');
    expect(goby.depthLayer).toBe('front');
  });

  it('allows vampire crab to patrol across open shallow water without getting pinned under the waterfall', () => {
    const waterY = 210;
    const waterfallX = 120;
    const critters = createInitialAmphibiousCritters(waterY, waterfallX, 640);
    const crab = critters[0];
    crab.x = waterfallX;
    crab.facing = 1;
    crab.state = 'shore_patrol';
    crab.stateTimer = 5;

    // Simulate open shallow water (no rock surface right under the waterfall)
    const noRock = () => null;
    for (let i = 0; i < 10; i++) {
      stepAmphibiousCritters(critters, noRock, waterY, waterfallX, 0.25, () => 260, 640);
    }

    // Crab must actively roam away from waterfallX instead of oscillating/freezing there
    expect(Math.abs(crab.x - waterfallX)).toBeGreaterThan(25);
    expect(crab.y).toBeGreaterThanOrEqual(waterY + 2);
    expect(crab.y).toBeLessThanOrEqual(waterY + 6);
  });

  it('makes vampire crab scuttle toward dropped shrimp pellets, eat them, and wave its claws', () => {
    const waterY = 210;
    const waterfallX = 120;
    const critters = createInitialAmphibiousCritters(waterY, waterfallX, 640);
    const crab = critters[0];
    crab.x = 180;
    crab.state = 'wade_bubble';
    crab.stateTimer = 3.0;

    const pellets = [{ x: 220, y: waterY + 4, settled: true, eaten: false }];
    let eatCallbacks = 0;
    const querySurface = (x: number, _hintY: number) => ({ x, y: waterY - 1 });

    for (let i = 0; i < 20; i++) {
      stepAmphibiousCritters(
        critters,
        querySurface,
        waterY,
        waterfallX,
        0.2,
        () => 260,
        640,
        pellets,
        () => {
          eatCallbacks++;
        }
      );
    }

    expect(pellets[0].eaten).toBe(true);
    expect(eatCallbacks).toBe(1);
    expect(crab.state).toBe('claw_wave');
  });

  it('steers vampire crab toward waterfallLedges after wade_bubble and lets it climb a connected sloped ledge', () => {
    const waterY = 210;
    const waterfallX = 110;
    const critters = createInitialAmphibiousCritters(waterY, waterfallX, 640);
    const crab = critters[0];
    crab.x = 220;
    crab.y = waterY + 2;
    crab.state = 'wade_bubble';
    crab.stateTimer = 0.05;

    // Gentle connected ledge sloping up from waterY at x=165 to waterY-14 at x=135
    const slopedLedge = (x: number, _hintY: number) => {
      if (x >= 120 && x <= 170) {
        const t = Math.max(0, Math.min(1, (170 - x) / 35));
        return { x, y: waterY - t * 14 };
      }
      return null;
    };
    const nav = {
      shoreLandings: [{ x: 165, y: waterY - 2 }],
      waterfallLedges: [{ x: 135, y: waterY - 12 }],
    };

    let minCrabY = crab.y;
    for (let i = 0; i < 45; i++) {
      stepAmphibiousCritters(critters, slopedLedge, waterY, waterfallX, 0.25, () => 260, 640, undefined, undefined, nav);
      if (crab.y < minCrabY) minCrabY = crab.y;
    }

    expect(crab.x).toBeLessThan(185);
    expect(minCrabY).toBeLessThan(waterY - 4);
  });

  it('steers fire newt toward shoreLandings far from waterfallX so it climbs out and basks', () => {
    const waterY = 210;
    const waterfallX = 100;
    const critters = createInitialAmphibiousCritters(waterY, waterfallX, 640);
    const newt = critters[1];
    newt.x = 340;
    newt.y = waterY + 22;
    newt.state = 'swim';
    newt.stateTimer = 0.05;

    const landingX = 430;
    const distantLanding = (x: number, _hintY: number) => {
      if (Math.abs(x - landingX) <= 22) {
        return { x, y: waterY - 6 };
      }
      return null;
    };
    const nav = {
      shoreLandings: [{ x: landingX, y: waterY - 6 }],
      waterfallLedges: [],
    };

    let sawClimbOrBask = false;
    for (let i = 0; i < 45; i++) {
      stepAmphibiousCritters(critters, distantLanding, waterY, waterfallX, 0.3, () => 260, 640, undefined, undefined, nav);
      const curState: string = critters[1].state;
      if (curState === 'climb_out' || curState === 'bask') {
        sawClimbOrBask = true;
      }
    }

    expect(sawClimbOrBask).toBe(true);
    expect(Math.abs(newt.x - landingX)).toBeLessThan(35);
  });

  it('lets stiphodon goby cling and graze on a submerged stepping stone instead of dropping to deep sand', () => {
    const waterY = 210;
    const waterfallX = 120;
    const critters = createInitialAmphibiousCritters(waterY, waterfallX, 640);
    const goby = critters[2];
    goby.x = 240;
    goby.y = waterY + 12;
    goby.state = 'wet_graze';
    goby.stateTimer = 3.0;

    // Submerged stepping stone top at waterY + 10 (well above deep sand at 260)
    const submergedStone = (x: number, _hintY: number) => ({ x, y: waterY + 10 });

    for (let i = 0; i < 12; i++) {
      stepAmphibiousCritters(critters, submergedStone, waterY, waterfallX, 0.25, () => 260, 640);
    }

    expect(goby.y).toBeGreaterThanOrEqual(waterY + 6);
    expect(goby.y).toBeLessThanOrEqual(waterY + 18);
  });

  it('credits exact eating species for crab, fire newt, and stiphodon goby without misattribution', () => {
    const waterY = 210;
    const waterfallX = 120;
    const critters = createInitialAmphibiousCritters(waterY, waterfallX, 640);
    const crab = critters[0];
    const newt = critters[1];
    const goby = critters[2];

    // Crab eats shallow pellet even when newt is closer horizontally -> must credit vampire_crab
    crab.x = 200;
    newt.x = 221;
    newt.y = waterY + 24;
    goby.x = 120;
    const shallowPellets = [{ x: 220, y: waterY + 4, settled: true, eaten: false }];
    const eatenBy: string[] = [];
    const querySurface = (x: number, _hintY: number) => ({ x, y: waterY - 1 });
    for (let i = 0; i < 15; i++) {
      stepAmphibiousCritters(
        critters,
        querySurface,
        waterY,
        waterfallX,
        0.2,
        () => 260,
        640,
        shallowPellets,
        (_x, _y, sp) => {
          if (sp) eatenBy.push(sp);
        }
      );
    }
    expect(shallowPellets[0].eaten).toBe(true);
    expect(eatenBy).toEqual(['vampire_crab']);

    // Fire newt actively swims to and eats submerged sinking pellet -> credits fire_newt
    const newtOnly = [critters[1]];
    newt.x = 260;
    newt.y = waterY + 28;
    newt.state = 'swim';
    const newtPellets = [{ x: 295, y: waterY + 34, settled: false, eaten: false }];
    const newtEatenBy: string[] = [];
    for (let i = 0; i < 15; i++) {
      stepAmphibiousCritters(
        newtOnly,
        querySurface,
        waterY,
        waterfallX,
        0.2,
        () => 260,
        640,
        newtPellets,
        (_x, _y, sp) => {
          if (sp) newtEatenBy.push(sp);
        }
      );
    }
    expect(newtPellets[0].eaten).toBe(true);
    expect(newtEatenBy).toEqual(['fire_newt']);

    // Stiphodon goby grazes over to settled benthic pellet -> credits stiphodon_goby
    const gobyOnly = [critters[2]];
    goby.x = 180;
    goby.y = 255;
    goby.state = 'cling';
    const gobyPellets = [{ x: 215, y: 255, settled: true, eaten: false }];
    const gobyEatenBy: string[] = [];
    for (let i = 0; i < 20; i++) {
      stepAmphibiousCritters(
        gobyOnly,
        () => null,
        waterY,
        waterfallX,
        0.2,
        () => 260,
        640,
        gobyPellets,
        (_x, _y, sp) => {
          if (sp) gobyEatenBy.push(sp);
        }
      );
    }
    expect(gobyPellets[0].eaten).toBe(true);
    expect(gobyEatenBy).toEqual(['stiphodon_goby']);
  });

  it('prevents shore vampire crab from telekinetically eating deep benthic pellets', () => {
    const waterY = 210;
    const waterfallX = 120;
    const crabOnly = [createInitialAmphibiousCritters(waterY, waterfallX, 640)[0]];
    crabOnly[0].x = 200;
    crabOnly[0].y = waterY - 1;
    crabOnly[0].state = 'shore_patrol';
    crabOnly[0].stateTimer = 4.0;

    const deepPellets = [{ x: 202, y: waterY + 70, settled: true, eaten: false }];
    const eatenBy: string[] = [];
    const querySurface = (x: number, _hintY: number) => ({ x, y: waterY - 1 });

    for (let i = 0; i < 15; i++) {
      stepAmphibiousCritters(
        crabOnly,
        querySurface,
        waterY,
        waterfallX,
        0.2,
        () => waterY + 75,
        640,
        deepPellets,
        (_x, _y, sp) => {
          if (sp) eatenBy.push(sp);
        }
      );
    }

    expect(deepPellets[0].eaten).toBe(false);
    expect(eatenBy).toEqual([]);
  });

  it('scales amphibious critter movement speed with speciesSpeedMult', () => {
    const waterY = 210;
    const waterfallX = 120;
    const normalNewt = createInitialAmphibiousCritters(waterY, waterfallX, 640)[1];
    const slowNewt = createInitialAmphibiousCritters(waterY, waterfallX, 640)[1];
    normalNewt.x = 200;
    normalNewt.y = waterY + 22;
    normalNewt.facing = 1;
    normalNewt.state = 'swim';
    normalNewt.stateTimer = 5;
    slowNewt.x = 200;
    slowNewt.y = waterY + 22;
    slowNewt.facing = 1;
    slowNewt.state = 'swim';
    slowNewt.stateTimer = 5;

    for (let i = 0; i < 5; i++) {
      stepAmphibiousCritters([normalNewt], () => null, waterY, waterfallX, 0.2, () => 260, 640, undefined, undefined, undefined, {
        fire_newt: 1.0,
      });
      stepAmphibiousCritters([slowNewt], () => null, waterY, waterfallX, 0.2, () => 260, 640, undefined, undefined, undefined, {
        fire_newt: 0.5,
      });
    }

    const normalDx = normalNewt.x - 200;
    const slowDx = slowNewt.x - 200;
    expect(normalDx).toBeGreaterThan(15);
    expect(slowDx).toBeCloseTo(normalDx * 0.5, 2);
  });

  it('prevents full amphibious critters from hogging fresh pellets, keeps full newt basking, and lets full crab clean decaying pellets', () => {
    const waterY = 210;
    const waterfallX = 120;
    const critters = createInitialAmphibiousCritters(waterY, waterfallX, 640);
    const crab = critters[0];
    const newt = critters[1];
    const goby = critters[2];

    crab.x = 200;
    crab.y = waterY;
    crab.state = 'shore_patrol';
    newt.x = 220;
    newt.y = waterY - 4;
    newt.state = 'bask';
    newt.stateTimer = 4.0;
    goby.x = 260;
    goby.y = 255;
    goby.state = 'cling';

    const freshPellets = [
      { x: 206, y: waterY + 4, settled: true, eaten: false, age: 0 },
      { x: 266, y: 255, settled: true, eaten: false, age: 0 },
    ];
    const eatenBy: string[] = [];
    const querySurface = (x: number, _hintY: number) => ({ x, y: waterY - 4 });

    for (let i = 0; i < 12; i++) {
      stepAmphibiousCritters(
        critters,
        querySurface,
        waterY,
        waterfallX,
        0.2,
        () => 260,
        640,
        freshPellets,
        (_x, _y, sp) => {
          if (sp) eatenBy.push(sp);
        },
        undefined,
        undefined,
        { vampire_crab: 96, fire_newt: 96, stiphodon_goby: 96 }
      );
    }

    expect(freshPellets.every((p) => !p.eaten)).toBe(true);
    expect(eatenBy).toEqual([]);
    expect(newt.state).toBe('bask');

    // Decaying pellet (age >= 45) near full crab is still scavenged
    const decayingPellet = [{ x: crab.x + 8, y: waterY + 4, settled: true, eaten: false, age: 50 }];
    for (let i = 0; i < 12; i++) {
      stepAmphibiousCritters(
        [crab],
        querySurface,
        waterY,
        waterfallX,
        0.2,
        () => 260,
        640,
        decayingPellet,
        (_x, _y, sp) => {
          if (sp) eatenBy.push(sp);
        },
        undefined,
        undefined,
        { vampire_crab: 96 }
      );
    }
    expect(decayingPellet[0].eaten).toBe(true);
    expect(eatenBy).toEqual(['vampire_crab']);
  });

  it('assigns distinct left/right activity zones to paired gobies and crabs so they do not clump', () => {
    const waterY = 210;
    const waterfallX = 110;
    const z0 = computeAmphibiousZone('stiphodon_goby', 0, waterfallX, 640);
    const z1 = computeAmphibiousZone('stiphodon_goby', 1, waterfallX, 640);
    expect(z0.spawnX).toBeLessThan(300);
    expect(z1.spawnX).toBeGreaterThan(360);
    expect(z0.maxX).toBeLessThan(z1.maxX);

    const gobyA = createAmphibiousCritterVariant('stiphodon_goby', waterY, waterfallX, 640, 0);
    const gobyB = createAmphibiousCritterVariant('stiphodon_goby', waterY, waterfallX, 640, 1, {
      gen: 1,
      juvenileProgress: 0,
    });
    const querySurface = (x: number) => ({ x, y: waterY + 6 });
    for (let i = 0; i < 40; i++) {
      stepAmphibiousCritters([gobyA, gobyB], querySurface, waterY, waterfallX, 0.25, () => 260, 640);
    }
    expect(gobyA.x).toBeGreaterThanOrEqual(z0.minX - 1);
    expect(gobyA.x).toBeLessThanOrEqual(z0.maxX + 1);
    expect(gobyB.x).toBeGreaterThanOrEqual(z1.minX - 1);
    expect(gobyB.x).toBeLessThanOrEqual(z1.maxX + 1);
    expect((gobyB.juvenileProgress ?? 0) > 0).toBe(true);
  });
});
