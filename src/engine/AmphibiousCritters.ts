export type AmphibiousSpecies = 'vampire_crab' | 'fire_newt' | 'stiphodon_goby';

export type AmphibiousState =
  | 'shore_patrol'
  | 'wade_bubble'
  | 'claw_wave'
  | 'swim'
  | 'climb_out'
  | 'bask'
  | 'dive_in'
  | 'cling'
  | 'wet_graze'
  | 'hop';

export interface AmphibiousCritter {
  id: string;
  species: AmphibiousSpecies;
  name: string;
  x: number;
  y: number;
  facing: 1 | -1;
  state: AmphibiousState;
  stateTimer: number;
  phase: number;
  hasBreathingHalo: boolean;
}

export type SurfaceQueryFn = (
  x: number,
  hintY: number
) => { x: number; y: number } | null;

export function createInitialAmphibiousCritters(
  waterY: number,
  waterfallX: number
): AmphibiousCritter[] {
  return [
    {
      id: 'vampire_crab_1',
      species: 'vampire_crab',
      name: '吸血鬼小泽蟹',
      x: waterfallX + 52,
      y: waterY - 2,
      facing: 1,
      state: 'shore_patrol',
      stateTimer: 3.5,
      phase: 0,
      hasBreathingHalo: true,
    },
    {
      id: 'fire_newt_1',
      species: 'fire_newt',
      name: '东方红腹蝾螈',
      x: waterfallX + 115,
      y: waterY + 26,
      facing: -1,
      state: 'swim',
      stateTimer: 4.0,
      phase: 1.2,
      hasBreathingHalo: true,
    },
    {
      id: 'stiphodon_goby_1',
      species: 'stiphodon_goby',
      name: '攀岩吸盘虾虎',
      x: waterfallX + 12,
      y: waterY + 4,
      facing: 1,
      state: 'cling',
      stateTimer: 3.0,
      phase: 2.1,
      hasBreathingHalo: true,
    },
  ];
}

export function stepAmphibiousCritters(
  critters: AmphibiousCritter[],
  querySurface: SurfaceQueryFn,
  waterY: number,
  waterfallX: number,
  dtSec: number
): void {
  const dt = Math.max(0, dtSec);
  const minX = Math.max(24, waterfallX - 40);
  const maxX = waterfallX + 260;

  for (let i = 0; i < critters.length; i++) {
    const c = critters[i];
    c.phase += dt * 3.2;
    c.stateTimer -= dt;

    if (c.species === 'vampire_crab') {
      if (c.state === 'shore_patrol') {
        c.x += c.facing * 14 * dt;
        if (c.x < minX || c.x > maxX) {
          c.facing = c.x < minX ? 1 : -1;
          c.x = Math.max(minX, Math.min(maxX, c.x));
        }
        const surf = querySurface(c.x, waterY);
        const targetY = surf ? surf.y : waterY;
        c.y = Math.max(waterY - 6, Math.min(waterY + 6, targetY));

        if (c.stateTimer <= 0) {
          c.state = Math.sin(c.phase) >= 0 ? 'claw_wave' : 'wade_bubble';
          c.stateTimer = 2.4;
        }
      } else if (c.state === 'claw_wave') {
        c.y = Math.max(waterY - 6, Math.min(waterY + 2, c.y));
        if (c.stateTimer <= 0) {
          c.state = 'shore_patrol';
          c.stateTimer = 3.5;
        }
      } else {
        // wade_bubble
        c.y = Math.min(waterY + 6, Math.max(waterY + 1, c.y + 4 * dt));
        if (c.stateTimer <= 0) {
          c.state = 'shore_patrol';
          c.stateTimer = 3.5;
        }
      }
    } else if (c.species === 'fire_newt') {
      if (c.state === 'swim') {
        c.x += c.facing * 20 * dt;
        c.y = waterY + 24 + Math.sin(c.phase * 1.4) * 5;
        if (c.x < minX || c.x > maxX) {
          c.facing = c.x < minX ? 1 : -1;
          c.x = Math.max(minX, Math.min(maxX, c.x));
        }
        if (c.stateTimer <= 0) {
          c.state = 'climb_out';
          c.stateTimer = 1.8;
        }
      } else if (c.state === 'climb_out') {
        const shore = querySurface(c.x, waterY - 8);
        const goalY = shore ? Math.min(shore.y, waterY - 6) : waterY - 8;
        c.y += (goalY - c.y) * Math.min(1, dt * 2.5);
        if (c.stateTimer <= 0) {
          c.y = goalY;
          c.state = 'bask';
          c.stateTimer = 4.0;
        }
      } else if (c.state === 'bask') {
        if (c.stateTimer <= 0) {
          c.state = 'dive_in';
          c.stateTimer = 1.4;
        }
      } else {
        // dive_in
        const goalY = waterY + 24;
        c.y += (goalY - c.y) * Math.min(1, dt * 2.8);
        if (c.stateTimer <= 0) {
          c.y = goalY;
          c.state = 'swim';
          c.stateTimer = 4.2;
        }
      }
    } else {
      // stiphodon_goby
      if (c.state === 'cling') {
        const rock = querySurface(c.x, waterY + 2);
        if (rock) {
          c.y = rock.y;
        } else {
          c.y = waterY + 2;
        }
        if (c.stateTimer <= 0) {
          c.state = 'wet_graze';
          c.stateTimer = 2.6;
        }
      } else if (c.state === 'wet_graze') {
        c.x += c.facing * 10 * dt;
        const rock = querySurface(c.x, waterY + 2);
        c.y = rock ? rock.y : waterY + 2;
        if (c.stateTimer <= 0) {
          c.state = 'hop';
          c.stateTimer = 1.0;
        }
      } else {
        // hop to nearby wet rock
        c.x += c.facing * 26 * dt;
        if (c.x < minX || c.x > maxX) {
          c.facing = c.x < minX ? 1 : -1;
          c.x = Math.max(minX, Math.min(maxX, c.x));
        }
        const rock = querySurface(c.x, waterY);
        const baseRockY = rock ? rock.y : waterY;
        c.y = baseRockY - Math.abs(Math.sin(c.phase * 1.4)) * 4.5;
        if (c.stateTimer <= 0) {
          c.y = baseRockY;
          c.state = 'cling';
          c.stateTimer = 4.2;
        }
      }
    }
  }
}

export function dismissCritterHalo(
  critters: AmphibiousCritter[],
  id: string
): boolean {
  for (let i = 0; i < critters.length; i++) {
    if (critters[i].id === id) {
      const wasOn = critters[i].hasBreathingHalo;
      critters[i].hasBreathingHalo = false;
      return wasOn;
    }
  }
  return false;
}
