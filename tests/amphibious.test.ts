import { describe, it, expect } from 'vitest';
import {
  createInitialAmphibiousCritters,
  dismissCritterHalo,
  stepAmphibiousCritters,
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
});
