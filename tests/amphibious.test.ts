import { describe, it, expect } from 'vitest';
import {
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
});
