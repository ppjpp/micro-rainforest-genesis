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

export interface AmphibiousFoodPellet {
  x: number;
  y: number;
  settled: boolean;
  eaten: boolean;
}

export interface AmphibiousWaypoint {
  x: number;
  y: number;
}

export interface AmphibiousNavHints {
  shoreLandings?: readonly AmphibiousWaypoint[];
  waterfallLedges?: readonly AmphibiousWaypoint[];
}

export function stepAmphibiousCritters(
  critters: AmphibiousCritter[],
  querySurface: SurfaceQueryFn,
  waterY: number,
  waterfallX: number,
  dtSec: number,
  sandYAt?: (x: number) => number,
  worldWidth = 640,
  pellets?: AmphibiousFoodPellet[],
  onCrabEatPellet?: (x: number, y: number) => void,
  nav?: AmphibiousNavHints
): void {
  const dt = Math.max(0, Math.min(2.0, Number.isFinite(dtSec) ? dtSec : 0));
  let minX = clamp(waterfallX - 120, 28, Math.max(28, worldWidth - 140));
  let maxX = clamp(Math.max(waterfallX + 200, minX + 120), minX + 40, worldWidth - 28);
  if (nav?.shoreLandings) {
    for (let wi = 0; wi < nav.shoreLandings.length; wi++) {
      const wx = nav.shoreLandings[wi].x;
      minX = Math.min(minX, clamp(wx - 24, 28, worldWidth - 28));
      maxX = Math.max(maxX, clamp(wx + 24, 28, worldWidth - 28));
    }
  }
  if (nav?.waterfallLedges) {
    for (let wi = 0; wi < nav.waterfallLedges.length; wi++) {
      const wx = nav.waterfallLedges[wi].x;
      minX = Math.min(minX, clamp(wx - 24, 28, worldWidth - 28));
      maxX = Math.max(maxX, clamp(wx + 24, 28, worldWidth - 28));
    }
  }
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

  const pickNearestWaypoint = (
    list: readonly AmphibiousWaypoint[] | undefined,
    x: number,
    minDist = 8
  ): AmphibiousWaypoint | null => {
    if (!list || list.length === 0) return null;
    let best: AmphibiousWaypoint | null = null;
    let bestDist = Infinity;
    for (let wi = 0; wi < list.length; wi++) {
      const wp = list[wi];
      const d = Math.abs(wp.x - x);
      if (d >= minDist && d < bestDist) {
        bestDist = d;
        best = wp;
      }
    }
    return best;
  };

  for (let i = 0; i < critters.length; i++) {
    const c = critters[i];
    c.phase += dt * 3.2;
    c.stateTimer -= dt;

    if (c.species === 'vampire_crab') {
      const curRock = queryDirectFoothold(c.x, waterY + 2, waterY - 18, waterY + 10);

      // Check for nearby shrimp pellets dropped in water so crab eagerly forages them
      let targetPellet: AmphibiousFoodPellet | null = null;
      if (pellets && pellets.length > 0) {
        let bestDist = 170;
        for (let pi = 0; pi < pellets.length; pi++) {
          const pel = pellets[pi];
          if (pel.eaten || pel.y < waterY - 2) continue;
          const d = Math.abs(pel.x - c.x);
          if (d < bestDist) {
            bestDist = d;
            targetPellet = pel;
          }
        }
      }

      if (targetPellet) {
        const dx = targetPellet.x - c.x;
        if (Math.abs(dx) <= 10) {
          targetPellet.eaten = true;
          c.state = 'claw_wave';
          c.desiredDepthLayer = 'front';
          c.stateTimer = 2.6;
          onCrabEatPellet?.(c.x, c.y);
          continue;
        }
        c.state = 'shore_patrol';
        c.desiredDepthLayer = 'front';
        c.facing = dx >= 0 ? 1 : -1;
        const chaseX = clamp(c.x + c.facing * 28 * dt, minX, maxX);
        const chaseRock = queryDirectFoothold(chaseX, waterY + 2, waterY - 18, waterY + 10);
        c.x = chaseX;
        const targetY = chaseRock
          ? clamp(chaseRock.y, waterY - 18, waterY + 6)
          : waterY + 5;
        c.y += (targetY - c.y) * smoothK;
        c.y = clamp(c.y, chaseRock ? waterY - 18 : waterY + 2, waterY + 6);
        continue;
      }

      if (c.state === 'shore_patrol') {
        const nextX = c.x + c.facing * 16 * dt;
        let nextRock: { x: number; y: number } | null = null;
        if (nextX < minX || nextX > maxX) {
          c.facing = nextX < minX ? 1 : -1;
          c.x = clamp(nextX, minX, maxX);
          c.desiredDepthLayer = Math.sin(c.phase * 0.7) < -0.2 ? 'back' : 'front';
        } else {
          nextRock = queryDirectFoothold(nextX, waterY + 2, waterY - 18, waterY + 10);
          const stepOk = Boolean(nextRock && (!curRock || Math.abs(nextRock.y - c.y) <= 12));
          c.x = nextX;
          if (stepOk && nextRock) {
            const targetY = clamp(nextRock.y, waterY - 18, waterY + 6);
            c.y += (targetY - c.y) * smoothK;
          } else {
            // Smoothly wade along the shallow water edge across rock gaps instead of getting pinned at waterfallX
            c.y += (waterY + 5 - c.y) * smoothK;
          }
        }
        c.y = clamp(c.y, curRock || nextRock ? waterY - 18 : waterY + 2, waterY + 6);

        if (c.stateTimer <= 0) {
          if (curRock && curRock.y < waterY - 3) {
            // Already perched on a dry ledge/stone: wave claws in place instead of teleporting into water
            c.state = 'claw_wave';
          } else if (curRock && curRock.y <= waterY + 2) {
            c.state = Math.sin(c.phase) >= -0.25 ? 'claw_wave' : 'wade_bubble';
          } else {
            c.state = 'wade_bubble';
          }
          if (c.state === 'claw_wave') c.desiredDepthLayer = 'front';
          c.stateTimer = 2.0;
        }
      } else if (c.state === 'claw_wave') {
        const targetY = curRock ? clamp(curRock.y, waterY - 18, waterY + 2) : waterY + 4;
        c.y += (targetY - c.y) * smoothK;
        c.y = clamp(c.y, curRock ? waterY - 18 : waterY + 2, waterY + 6);
        if (c.stateTimer <= 0) {
          c.state = 'shore_patrol';
          c.stateTimer = 4.0;
        }
      } else {
        // wade_bubble
        c.y = clamp(c.y + 4 * dt, waterY + 2, waterY + 6);
        if (c.stateTimer <= 0) {
          const ledgeWp = pickNearestWaypoint(nav?.waterfallLedges, c.x, 8);
          const shoreWp = pickNearestWaypoint(nav?.shoreLandings, c.x, 8);
          const wp =
            ledgeWp && Math.abs(ledgeWp.x - c.x) <= 160
              ? ledgeWp
              : shoreWp || ledgeWp;
          if (wp) {
            c.facing = wp.x >= c.x ? 1 : -1;
          }
          c.state = 'shore_patrol';
          c.stateTimer = 4.5;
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
          const shore = queryDirectFoothold(c.x, waterY - 2, waterY - 12, waterY + 4);
          if (shore) {
            c.state = 'climb_out';
            c.desiredDepthLayer = 'front';
            c.stateTimer = 1.8;
          } else {
            const wp = pickNearestWaypoint(nav?.shoreLandings, c.x, 8);
            const targetX = wp ? wp.x : waterfallX;
            c.facing = targetX >= c.x ? 1 : -1;
            c.desiredDepthLayer = Math.sin(c.phase * 0.65) < -0.15 ? 'back' : 'front';
            c.stateTimer = 1.6;
          }
        }
      } else if (c.state === 'climb_out') {
        const shore = queryDirectFoothold(c.x, waterY - 2, waterY - 12, waterY + 4);
        if (!shore) {
          c.state = 'dive_in';
          c.stateTimer = 1.0;
        } else {
          // Crawl along the actual rock surface directly onto shore.x / shore.y
          c.x += (shore.x - c.x) * Math.min(1, dt * 4.0);
          const goalY = clamp(shore.y, waterY - 12, waterY - 2);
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
        const shore = queryDirectFoothold(c.x, waterY - 2, waterY - 12, waterY + 4);
        if (!shore) {
          c.state = 'dive_in';
          c.stateTimer = 1.0;
        } else {
          c.y += (clamp(shore.y, waterY - 12, waterY - 2) - c.y) * smoothK;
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
