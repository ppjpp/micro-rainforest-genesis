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

export type CritterDepthLayer = 'front' | 'back';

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
  depthLayer: CritterDepthLayer;
  desiredDepthLayer: CritterDepthLayer;
}

/**
 * Commits a critter's desired 2.5D depth layer ONLY when the critter is in open space
 * (clear of foreground rock pixels), so critters weave smoothly behind rock edges and
 * crawl back out without ever popping or vanishing mid-rock.
 */
export function syncCritterDepthLayer(
  critter: AmphibiousCritter,
  desiredLayer: CritterDepthLayer,
  isOccludedByFrontRock: boolean
): CritterDepthLayer {
  if (!isOccludedByFrontRock) {
    critter.depthLayer = desiredLayer;
  }
  return critter.depthLayer;
}

export type SurfaceQueryFn = (
  x: number,
  hintY: number
) => { x: number; y: number } | null;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function createInitialAmphibiousCritters(
  waterY: number,
  waterfallX: number,
  worldWidth = 640
): AmphibiousCritter[] {
  const safeMaxX = Math.max(120, worldWidth - 36);
  const clampX = (raw: number) => clamp(raw, 36, safeMaxX);
  return [
    {
      id: 'vampire_crab_1',
      species: 'vampire_crab',
      name: '吸血鬼小泽蟹',
      x: clampX(waterfallX + 52),
      y: waterY - 2,
      facing: 1,
      state: 'shore_patrol',
      stateTimer: 3.5,
      phase: 0,
      hasBreathingHalo: true,
      depthLayer: 'front',
      desiredDepthLayer: 'front',
    },
    {
      id: 'fire_newt_1',
      species: 'fire_newt',
      name: '东方红腹蝾螈',
      x: clampX(waterfallX + 115),
      y: waterY + 24,
      facing: -1,
      state: 'swim',
      stateTimer: 4.0,
      phase: 1.2,
      hasBreathingHalo: true,
      depthLayer: 'front',
      desiredDepthLayer: 'front',
    },
    {
      id: 'stiphodon_goby_1',
      species: 'stiphodon_goby',
      name: '攀岩吸盘虾虎',
      x: clampX(waterfallX + 12),
      y: waterY + 6,
      facing: 1,
      state: 'cling',
      stateTimer: 3.0,
      phase: 2.1,
      hasBreathingHalo: true,
      depthLayer: 'front',
      desiredDepthLayer: 'front',
    },
  ];
}

export function stepAmphibiousCritters(
  critters: AmphibiousCritter[],
  querySurface: SurfaceQueryFn,
  waterY: number,
  waterfallX: number,
  dtSec: number,
  sandYAt?: (x: number) => number,
  worldWidth = 640
): void {
  const dt = Math.max(0, Math.min(2.0, Number.isFinite(dtSec) ? dtSec : 0));
  const minX = clamp(waterfallX - 120, 28, Math.max(28, worldWidth - 140));
  const maxX = clamp(Math.max(waterfallX + 200, minX + 120), minX + 40, worldWidth - 28);
  const smoothK = Math.min(1, dt * 6.0);

  const floorAt = (x: number): number => {
    const raw = sandYAt ? sandYAt(x) : waterY + 42;
    return Math.max(waterY + 12, raw - 5);
  };

  /**
   * Strict direct-contact foothold check: requires a real solid rock/wood surface
   * within +/- 4px horizontally of qx and within [minY, maxY] vertically,
   * preventing non-jumping crawlers from climbing or walking through empty air.
   */
  const queryDirectFoothold = (
    qx: number,
    hintY: number,
    minY: number,
    maxY: number
  ): { x: number; y: number } | null => {
    const surf = querySurface(qx, hintY);
    if (!surf) return null;
    if (Math.abs(surf.x - qx) > 4) return null;
    if (surf.y < minY || surf.y > maxY) return null;
    return surf;
  };

  for (let i = 0; i < critters.length; i++) {
    const c = critters[i];
    c.phase += dt * 3.2;
    c.stateTimer -= dt;

    if (c.species === 'vampire_crab') {
      const curRock = queryDirectFoothold(c.x, waterY, waterY - 10, waterY + 6);
      if (c.state === 'shore_patrol') {
        const nextX = c.x + c.facing * 14 * dt;
        const nextRock = queryDirectFoothold(nextX, waterY, waterY - 10, waterY + 6);
        const stepOk = Boolean(nextRock && (!curRock || Math.abs(nextRock.y - c.y) <= 8));
        if (nextX < minX || nextX > maxX || !stepOk) {
          c.facing = nextX < minX ? 1 : nextX > maxX ? -1 : ((c.facing * -1) as 1 | -1);
          c.x = clamp(c.x, minX, maxX);
          c.desiredDepthLayer = Math.sin(c.phase * 0.7) < -0.2 ? 'back' : 'front';
          if (!curRock) {
            // Gently wade along submerged shallow edge toward waterfall rocks instead of hovering in air
            const dirToWf = waterfallX >= c.x ? 1 : -1;
            c.x = clamp(c.x + dirToWf * 8 * dt, minX, maxX);
            c.y += (waterY + 5 - c.y) * smoothK;
          }
        } else {
          c.x = nextX;
          const targetY = clamp(nextRock!.y, waterY - 6, waterY + 6);
          c.y += (targetY - c.y) * smoothK;
        }
        c.y = clamp(c.y, curRock ? waterY - 6 : waterY + 2, waterY + 6);

        if (c.stateTimer <= 0) {
          c.state = curRock && Math.sin(c.phase) >= 0 ? 'claw_wave' : 'wade_bubble';
          if (c.state === 'claw_wave') c.desiredDepthLayer = 'front';
          c.stateTimer = 2.4;
        }
      } else if (c.state === 'claw_wave') {
        if (!curRock) {
          c.state = 'wade_bubble';
          c.stateTimer = 1.6;
        } else {
          c.y += (clamp(curRock.y, waterY - 6, waterY + 2) - c.y) * smoothK;
          if (c.stateTimer <= 0) {
            c.state = 'shore_patrol';
            c.stateTimer = 3.5;
          }
        }
      } else {
        // wade_bubble
        c.y = clamp(c.y + 4 * dt, waterY + 1, waterY + 6);
        if (c.stateTimer <= 0) {
          c.state = 'shore_patrol';
          c.stateTimer = 3.5;
        }
      }
    } else if (c.species === 'fire_newt') {
      const floorY = floorAt(c.x);
      const swimMidY = Math.min(floorY - 2, waterY + 22);
      if (c.state === 'swim') {
        c.x += c.facing * 20 * dt;
        if (c.x < minX || c.x > maxX) {
          c.facing = c.x < minX ? 1 : -1;
          c.x = clamp(c.x, minX, maxX);
          c.desiredDepthLayer = Math.sin(c.phase * 0.65) < -0.15 ? 'back' : 'front';
        }
        const desiredY = clamp(swimMidY + Math.sin(c.phase * 1.4) * 5, waterY + 8, floorY);
        c.y += (desiredY - c.y) * Math.min(1, dt * 4.5);
        if (c.stateTimer <= 0) {
          // Only climb out when a solid shoreline rock/wood slope exists directly at c.x
          const shore = queryDirectFoothold(c.x, waterY - 4, waterY - 10, waterY + 3);
          if (shore) {
            c.state = 'climb_out';
            c.desiredDepthLayer = 'front';
            c.stateTimer = 1.8;
          } else {
            c.facing = waterfallX >= c.x ? 1 : -1;
            c.desiredDepthLayer = Math.sin(c.phase * 0.65) < -0.15 ? 'back' : 'front';
            c.stateTimer = 1.6;
          }
        }
      } else if (c.state === 'climb_out') {
        const shore = queryDirectFoothold(c.x, waterY - 4, waterY - 10, waterY + 3);
        if (!shore) {
          c.state = 'dive_in';
          c.stateTimer = 1.0;
        } else {
          // Crawl along the actual rock surface directly onto shore.x / shore.y
          c.x += (shore.x - c.x) * Math.min(1, dt * 4.0);
          const goalY = clamp(shore.y, waterY - 10, waterY - 2);
          c.y += (goalY - c.y) * Math.min(1, dt * 2.8);
          if (c.stateTimer <= 0) {
            c.x = shore.x;
            c.y = goalY;
            c.state = 'bask';
            c.desiredDepthLayer = 'front';
            c.stateTimer = 4.0;
          }
        }
      } else if (c.state === 'bask') {
        const shore = queryDirectFoothold(c.x, waterY - 4, waterY - 10, waterY + 3);
        if (!shore) {
          c.state = 'dive_in';
          c.stateTimer = 1.0;
        } else {
          c.y += (clamp(shore.y, waterY - 10, waterY - 2) - c.y) * smoothK;
          if (c.stateTimer <= 0) {
            c.state = 'dive_in';
            c.stateTimer = 1.4;
          }
        }
      } else {
        // dive_in
        const goalY = clamp(swimMidY, waterY + 10, floorY);
        c.y += (goalY - c.y) * Math.min(1, dt * 2.8);
        if (c.stateTimer <= 0) {
          c.y = goalY;
          c.state = 'swim';
          c.desiredDepthLayer = Math.sin(c.phase * 0.65) < -0.15 ? 'back' : 'front';
          c.stateTimer = 4.2;
        }
      }
    } else {
      // stiphodon_goby: benthic stream fish that grazes submerged stones/sand and briefly clings to direct splash-zone rocks
      const floorY = floorAt(c.x);
      const resolveGobyY = (qx: number): { y: number; onWetRock: boolean } => {
        const nearWaterfall = Math.abs(qx - waterfallX) <= 78;
        const minAllowedY = nearWaterfall ? waterY - 6 : waterY + 4;
        const rock = queryDirectFoothold(qx, waterY + 2, minAllowedY, floorY);
        if (rock) {
          return { y: rock.y, onWetRock: true };
        }
        return { y: floorY, onWetRock: false };
      };

      if (c.state === 'cling') {
        c.x = clamp(c.x, minX, maxX);
        const target = resolveGobyY(c.x);
        c.y += (target.y - c.y) * smoothK;
        if (c.stateTimer <= 0) {
          c.state = 'wet_graze';
          c.stateTimer = 2.6;
        }
      } else if (c.state === 'wet_graze') {
        c.x += c.facing * 10 * dt;
        if (c.x < minX || c.x > maxX) {
          c.facing = c.x < minX ? 1 : -1;
          c.x = clamp(c.x, minX, maxX);
          c.desiredDepthLayer = Math.sin(c.phase * 0.73) < -0.15 ? 'back' : 'front';
        }
        const target = resolveGobyY(c.x);
        c.y += (target.y - c.y) * smoothK;
        if (c.stateTimer <= 0) {
          c.state = 'hop';
          c.desiredDepthLayer = Math.sin(c.phase * 0.73) < -0.15 ? 'back' : 'front';
          c.stateTimer = 0.95;
        }
      } else {
        // Short benthic dart/hop between stones (never leaping into thin air above open water)
        c.x += c.facing * 24 * dt;
        if (c.x < minX || c.x > maxX) {
          c.facing = c.x < minX ? 1 : -1;
          c.x = clamp(c.x, minX, maxX);
          c.desiredDepthLayer = Math.sin(c.phase * 0.73) < -0.15 ? 'back' : 'front';
        }
        const target = resolveGobyY(c.x);
        const hopHeight = target.onWetRock ? 3.5 : 5.0;
        const hopY = Math.max(
          target.onWetRock ? waterY - 6 : waterY + 6,
          target.y - Math.abs(Math.sin(c.phase * 1.6)) * hopHeight
        );
        c.y += (hopY - c.y) * Math.min(1, dt * 10);
        if (c.stateTimer <= 0) {
          c.y = target.y;
          c.state = 'cling';
          c.stateTimer = 3.8;
        }
      }
      c.y = clamp(c.y, waterY - 6, floorY);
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
