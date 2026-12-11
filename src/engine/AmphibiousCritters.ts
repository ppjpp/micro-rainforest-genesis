import { getSpeciesFoodInterest } from './SpeciesEcology';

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
  /** Optional preferred horizontal activity zone so pairs naturally spread out */
  zoneMinX?: number;
  zoneMaxX?: number;
  /** Lineage generation: 0 = F0, 1 = F1, 2 = F2, 3 = F3 */
  gen?: number;
  /** 0..1 juvenile growth progress (1 = full adult size) */
  juvenileProgress?: number;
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

/** Computes a complementary horizontal activity zone for index 0 (left/waterfall), 1 (right), or 2+ (center). */
export function computeAmphibiousZone(
  species: AmphibiousSpecies,
  index: number,
  waterfallX: number,
  worldWidth = 640
): { minX: number; maxX: number; spawnX: number } {
  const leftFloor = 36;
  const rightCeil = Math.max(140, worldWidth - 38);
  const mid = worldWidth * 0.5;
  const slot = index % 3;
  if (slot === 0) {
    const zMin = clamp(waterfallX - 72, leftFloor, mid - 60);
    const zMax = clamp(Math.max(waterfallX + 125, mid + 18), zMin + 90, rightCeil - 70);
    const spawnX = species === 'stiphodon_goby'
      ? clamp(waterfallX + 12, zMin + 8, zMax - 8)
      : species === 'vampire_crab'
        ? clamp(waterfallX + 52, zMin + 8, zMax - 8)
        : clamp(waterfallX + 96, zMin + 8, zMax - 8);
    return { minX: zMin, maxX: zMax, spawnX };
  }
  if (slot === 1) {
    const zMin = clamp(mid - 16, leftFloor + 70, rightCeil - 100);
    const zMax = rightCeil;
    const spawnX = species === 'stiphodon_goby'
      ? clamp(mid + 128, zMin + 12, zMax - 12)
      : species === 'vampire_crab'
        ? clamp(mid + 158, zMin + 12, zMax - 12)
        : clamp(mid + 98, zMin + 12, zMax - 12);
    return { minX: zMin, maxX: zMax, spawnX };
  }
  const zMin = clamp(worldWidth * 0.26, leftFloor, mid - 40);
  const zMax = clamp(worldWidth * 0.74, zMin + 90, rightCeil);
  const spawnX = clamp(mid + (species === 'vampire_crab' ? 24 : -18), zMin + 10, zMax - 10);
  return { minX: zMin, maxX: zMax, spawnX };
}

/** Creates a second mate or newly hatched juvenile individual with its own non-crowding zone. */
export function createAmphibiousCritterVariant(
  species: AmphibiousSpecies,
  waterY: number,
  waterfallX: number,
  worldWidth: number,
  slotIndex: number,
  opts?: { id?: string; gen?: number; juvenileProgress?: number }
): AmphibiousCritter {
  const zone = computeAmphibiousZone(species, slotIndex, waterfallX, worldWidth);
  const name =
    species === 'vampire_crab'
      ? '吸血鬼小泽蟹'
      : species === 'fire_newt'
        ? '东方红腹蝾螈'
        : '攀岩吸盘虾虎';
  const y =
    species === 'vampire_crab'
      ? waterY - 2
      : species === 'fire_newt'
        ? waterY + 22
        : waterY + 12;
  const state: AmphibiousState =
    species === 'vampire_crab'
      ? 'shore_patrol'
      : species === 'fire_newt'
        ? 'swim'
        : 'wet_graze';
  return {
    id: opts?.id ?? `${species}_${slotIndex + 1}`,
    species,
    name,
    x: zone.spawnX,
    y,
    facing: slotIndex % 2 === 0 ? 1 : -1,
    state,
    stateTimer: 2.8 + (slotIndex % 3) * 0.9,
    phase: slotIndex * 2.1 + 0.7,
    hasBreathingHalo: true,
    depthLayer: 'front',
    desiredDepthLayer: 'front',
    zoneMinX: zone.minX,
    zoneMaxX: zone.maxX,
    gen: opts?.gen ?? 0,
    juvenileProgress: opts?.juvenileProgress ?? 1,
  };
}

export interface AmphibiousFoodPellet {
  x: number;
  y: number;
  settled: boolean;
  eaten: boolean;
  age?: number;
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
  onCrabEatPellet?: (x: number, y: number, species?: AmphibiousSpecies) => void,
  nav?: AmphibiousNavHints,
  speciesSpeedMult?: Record<string, number>,
  speciesSatiety?: Record<string, number>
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
    const cdt = dt * (speciesSpeedMult?.[c.species] ?? 1);
    const foodInterest = getSpeciesFoodInterest(speciesSatiety?.[c.species] ?? 70);
    const cSmoothK = Math.min(1, cdt * 6.0);
    if (c.juvenileProgress !== undefined && c.juvenileProgress < 1) {
      c.juvenileProgress = Math.min(1, c.juvenileProgress + dt / 360);
    }
    c.phase += cdt * 3.2;
    c.stateTimer -= cdt;

    // Per-individual preferred zone so pairs naturally patrol separate territories
    const cMinX = c.zoneMinX !== undefined ? Math.max(28, Math.min(c.zoneMinX, worldWidth - 68)) : minX;
    const cMaxX = c.zoneMaxX !== undefined ? Math.min(worldWidth - 28, Math.max(c.zoneMaxX, cMinX + 40)) : maxX;

    // Gentle personal-space separation between same-species individuals
    for (let j = 0; j < critters.length; j++) {
      if (j === i || critters[j].species !== c.species) continue;
      const dxPeer = c.x - critters[j].x;
      if (Math.abs(dxPeer) < 38 && Math.abs(c.y - critters[j].y) < 28) {
        const zoneCenter = (cMinX + cMaxX) * 0.5;
        c.facing = zoneCenter >= c.x ? 1 : -1;
        break;
      }
    }

    if (c.species === 'vampire_crab') {
      const curRock = queryDirectFoothold(c.x, waterY + 2, waterY - 18, waterY + 10);

      // Check for nearby shallow shrimp pellets within vertical reach; when full, ignore fresh pellets but keep cleaning decaying ones
      let targetPellet: AmphibiousFoodPellet | null = null;
      if (pellets && pellets.length > 0) {
        const freshRange = foodInterest > 0 ? 170 * foodInterest : 0;
        const decayingRange = Math.max(90, 170 * foodInterest);
        let bestDist = Infinity;
        let foundDecaying = false;
        for (let pi = 0; pi < pellets.length; pi++) {
          const pel = pellets[pi];
          if (pel.eaten || pel.y < waterY - 2 || Math.abs(pel.y - c.y) > 26) continue;
          const isDecaying = (pel.age ?? 0) >= 45;
          const d = Math.abs(pel.x - c.x);
          if (isDecaying && d < decayingRange) {
            if (!foundDecaying || d < bestDist) {
              foundDecaying = true;
              bestDist = d;
              targetPellet = pel;
            }
          } else if (!foundDecaying && freshRange > 0 && d < freshRange && d < bestDist) {
            bestDist = d;
            targetPellet = pel;
          }
        }
      }

      if (targetPellet) {
        const dx = targetPellet.x - c.x;
        if (Math.abs(dx) <= 10 && Math.abs(targetPellet.y - c.y) <= 26) {
          targetPellet.eaten = true;
          c.state = 'claw_wave';
          c.desiredDepthLayer = 'front';
          c.stateTimer = 2.6;
          onCrabEatPellet?.(c.x, c.y, 'vampire_crab');
          continue;
        }
        c.state = 'shore_patrol';
        c.desiredDepthLayer = 'front';
        c.facing = dx >= 0 ? 1 : -1;
        const chaseSpeed = 16 + 12 * Math.max(0.35, foodInterest);
        const chaseX = clamp(c.x + c.facing * chaseSpeed * dt, minX, maxX);
        const chaseRock = queryDirectFoothold(chaseX, waterY + 2, waterY - 18, waterY + 10);
        c.x = chaseX;
        const targetY = chaseRock
          ? clamp(chaseRock.y, waterY - 18, waterY + 6)
          : waterY + 5;
        c.y += (targetY - c.y) * Math.min(1, dt * 6.0);
        c.y = clamp(c.y, chaseRock ? waterY - 18 : waterY + 2, waterY + 6);
        continue;
      }

      if (c.state === 'shore_patrol') {
        const nextX = c.x + c.facing * 16 * cdt;
        let nextRock: { x: number; y: number } | null = null;
        if (nextX < cMinX || nextX > cMaxX) {
          c.facing = nextX < cMinX ? 1 : -1;
          c.x = clamp(nextX, cMinX, cMaxX);
          c.desiredDepthLayer = Math.sin(c.phase * 0.7) < -0.2 ? 'back' : 'front';
        } else {
          nextRock = queryDirectFoothold(nextX, waterY + 2, waterY - 18, waterY + 10);
          const stepOk = Boolean(nextRock && (!curRock || Math.abs(nextRock.y - c.y) <= 12));
          c.x = nextX;
          if (stepOk && nextRock) {
            const targetY = clamp(nextRock.y, waterY - 18, waterY + 6);
            c.y += (targetY - c.y) * cSmoothK;
          } else {
            // Smoothly wade along the shallow water edge across rock gaps instead of getting pinned at waterfallX
            c.y += (waterY + 5 - c.y) * cSmoothK;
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
        c.y += (targetY - c.y) * cSmoothK;
        c.y = clamp(c.y, curRock ? waterY - 18 : waterY + 2, waterY + 6);
        if (c.stateTimer <= 0) {
          c.state = 'shore_patrol';
          c.stateTimer = 4.0;
        }
      } else {
        // wade_bubble
        c.y = clamp(c.y + 4 * cdt, waterY + 2, waterY + 6);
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

      let newtPellet: AmphibiousFoodPellet | null = null;
      if (foodInterest > 0 && pellets && pellets.length > 0) {
        let bestDist = 175 * foodInterest;
        for (let pi = 0; pi < pellets.length; pi++) {
          const pel = pellets[pi];
          if (pel.eaten || pel.y < waterY + 8) continue;
          const d = Math.hypot(pel.x - c.x, pel.y - c.y);
          if (d < bestDist) {
            bestDist = d;
            newtPellet = pel;
          }
        }
      }
      if (newtPellet && (c.state === 'swim' || c.state === 'dive_in')) {
        const dx = newtPellet.x - c.x;
        const dy = newtPellet.y - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 12) {
          newtPellet.eaten = true;
          c.state = 'swim';
          c.desiredDepthLayer = 'front';
          c.stateTimer = 2.8;
          onCrabEatPellet?.(c.x, c.y, 'fire_newt');
          continue;
        }
        c.state = 'swim';
        c.desiredDepthLayer = 'front';
        if (Math.abs(dx) > 1.5) c.facing = dx >= 0 ? 1 : -1;
        const step = Math.min(dist, (18 + 12 * foodInterest) * dt);
        c.x = clamp(c.x + (dx / Math.max(0.001, dist)) * step, minX, maxX);
        c.y = clamp(c.y + (dy / Math.max(0.001, dist)) * step, waterY + 6, floorAt(c.x));
        continue;
      }
      if (newtPellet && c.state === 'bask') {
        c.state = 'dive_in';
        c.stateTimer = Math.min(c.stateTimer, 0.5);
      }

      if (c.state === 'swim') {
        c.x += c.facing * 20 * cdt;
        if (c.x < cMinX || c.x > cMaxX) {
          c.facing = c.x < cMinX ? 1 : -1;
          c.x = clamp(c.x, cMinX, cMaxX);
          c.desiredDepthLayer = Math.sin(c.phase * 0.65) < -0.15 ? 'back' : 'front';
        }
        const desiredY = clamp(swimMidY + Math.sin(c.phase * 1.4) * 5, waterY + 8, floorY);
        c.y += (desiredY - c.y) * Math.min(1, cdt * 4.5);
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
          c.x += (shore.x - c.x) * Math.min(1, cdt * 4.0);
          const goalY = clamp(shore.y, waterY - 12, waterY - 2);
          c.y += (goalY - c.y) * Math.min(1, cdt * 2.8);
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
          c.y += (clamp(shore.y, waterY - 12, waterY - 2) - c.y) * cSmoothK;
          if (c.stateTimer <= 0) {
            c.state = 'dive_in';
            c.stateTimer = 1.4;
          }
        }
      } else {
        // dive_in
        const goalY = clamp(swimMidY, waterY + 10, floorY);
        c.y += (goalY - c.y) * Math.min(1, cdt * 2.8);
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
        const nearRock = queryDirectFoothold(
          qx,
          clamp(c.y, minAllowedY, floorY),
          minAllowedY,
          floorY
        );
        if (nearRock) {
          return { y: nearRock.y, onWetRock: true };
        }
        const rock = queryDirectFoothold(qx, waterY + 2, minAllowedY, floorY);
        if (rock) {
          return { y: rock.y, onWetRock: true };
        }
        return { y: floorY, onWetRock: false };
      };

      const approachY = (targetY: number, rate: number, maxSpeedPxPerSec: number, stepDt = cdt) => {
        const diff = targetY - c.y;
        if (Math.abs(diff) <= 0.35) {
          c.y = targetY;
          return;
        }
        const rawStep = diff * Math.min(1, stepDt * rate);
        const maxStep = maxSpeedPxPerSec * stepDt;
        c.y += clamp(rawStep, -maxStep, maxStep);
      };

      let gobyPellet: AmphibiousFoodPellet | null = null;
      if (foodInterest > 0 && pellets && pellets.length > 0) {
        let bestDist = 155 * foodInterest;
        for (let pi = 0; pi < pellets.length; pi++) {
          const pel = pellets[pi];
          if (pel.eaten || !pel.settled || pel.y < waterY + 8) continue;
          const d = Math.abs(pel.x - c.x);
          if (d < bestDist) {
            bestDist = d;
            gobyPellet = pel;
          }
        }
      }
      if (gobyPellet) {
        const dx = gobyPellet.x - c.x;
        const dy = gobyPellet.y - c.y;
        if (Math.abs(dx) <= 10 && Math.abs(dy) <= 14) {
          gobyPellet.eaten = true;
          c.state = 'cling';
          c.desiredDepthLayer = 'front';
          c.stateTimer = 2.4;
          onCrabEatPellet?.(c.x, c.y, 'stiphodon_goby');
          c.y = clamp(c.y, waterY - 6, floorY);
          continue;
        }
        c.state = 'wet_graze';
        c.desiredDepthLayer = 'front';
        if (Math.abs(dx) > 1.0) c.facing = dx >= 0 ? 1 : -1;
        c.x = clamp(c.x + c.facing * (12 + 10 * foodInterest) * dt, minX, maxX);
        const goalY = clamp(gobyPellet.y, waterY + 6, floorAt(c.x));
        approachY(goalY, 5.0, 26, dt);
        c.y = clamp(c.y, waterY - 6, floorAt(c.x));
        continue;
      }

      if (c.state === 'cling') {
        c.x = clamp(c.x, cMinX, cMaxX);
        const target = resolveGobyY(c.x);
        approachY(target.y, 4.5, 22);
        if (c.stateTimer <= 0) {
          c.state = 'wet_graze';
          c.stateTimer = 2.6;
        }
      } else if (c.state === 'wet_graze') {
        c.x += c.facing * 9 * cdt;
        if (c.x < cMinX || c.x > cMaxX) {
          c.facing = c.x < cMinX ? 1 : -1;
          c.x = clamp(c.x, cMinX, cMaxX);
          c.desiredDepthLayer = Math.sin(c.phase * 0.73) < -0.15 ? 'back' : 'front';
        }
        const target = resolveGobyY(c.x);
        approachY(target.y, 4.0, 20);
        if (c.stateTimer <= 0) {
          c.state = 'hop';
          c.desiredDepthLayer = Math.sin(c.phase * 0.73) < -0.15 ? 'back' : 'front';
          c.stateTimer = 0.95;
        }
      } else {
        // Single smooth parabolic benthic hop between stones (no multi-bounce sine jitter or landing snap)
        const hopDuration = 0.95;
        c.x += c.facing * 20 * cdt;
        if (c.x < cMinX || c.x > cMaxX) {
          c.facing = c.x < cMinX ? 1 : -1;
          c.x = clamp(c.x, cMinX, cMaxX);
          c.desiredDepthLayer = Math.sin(c.phase * 0.73) < -0.15 ? 'back' : 'front';
        }
        const target = resolveGobyY(c.x);
        const hopProgress = clamp(1 - Math.max(0, c.stateTimer) / hopDuration, 0, 1);
        const hopHeight = target.onWetRock ? 3.5 : 4.5;
        const hopY = Math.max(
          target.onWetRock ? waterY - 6 : waterY + 6,
          target.y - Math.sin(hopProgress * Math.PI) * hopHeight
        );
        approachY(hopY, 6.5, 32);
        if (c.stateTimer <= 0) {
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
