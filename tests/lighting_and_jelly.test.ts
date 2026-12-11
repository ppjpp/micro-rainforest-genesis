import { describe, expect, it } from 'vitest';
import { resolveAutoLightingPreset, resolveGameDayLightingPreset, WORLD_H, WORLD_W } from '../src/pixel/palette';
import { SaveManager, SAVE_VERSION, type SaveSlotPayload } from '../src/save/SaveManager';
import { createShowcaseRecipe } from '../src/pixel/WorldRecipe';
import { FAUNA_LOAD_WEIGHTS, splitFaunaLoad } from '../src/engine/CarryingCapacity';
import { computeSpeciesRoles, getSpeciesRoleInfo } from '../src/engine/SpeciesEcology';
import { stepMicroClimate } from '../src/engine/MicroClimateLoop';
import { EcosystemEngine } from '../src/pixel/EcosystemEngine';
import { getHiDefFaunaAsset, HID_TETRA_NEON_GLOW_A } from '../src/pixel/HiDefFaunaSprites';
import { getInspectProfile } from '../src/data/InspectCatalog';
import {
  createStarterHeroBios,
  translateMutationTag,
  translateSpeciesName,
} from '../src/data/HeroBiographies';
import {
  createSignatureActionState,
  triggerSignatureAction,
  computeSignaturePose,
} from '../src/engine/SignatureActionEngine';
import { SPECIES_BADGE_IDS } from '../src/ui/MuseumBadges';
import { IOS_ICON_NAMES } from '../src/ui/IosIcons';

function makeFlatWorld() {
  const sand = new Float32Array(WORLD_W);
  sand.fill(320);
  const surface = new Uint8Array(WORLD_W * WORLD_H);
  return { sand, surface };
}

describe('Auto Day/Night Lighting Mode', () => {
  it('resolves local time into day, dusk, and night presets accurately', () => {
    expect(resolveAutoLightingPreset(new Date(2026, 5, 1, 2, 0))).toBe('night');
    expect(resolveAutoLightingPreset(new Date(2026, 5, 1, 5, 29))).toBe('night');
    expect(resolveAutoLightingPreset(new Date(2026, 5, 1, 5, 30))).toBe('dusk');
    expect(resolveAutoLightingPreset(new Date(2026, 5, 1, 6, 59))).toBe('dusk');
    expect(resolveAutoLightingPreset(new Date(2026, 5, 1, 7, 0))).toBe('day');
    expect(resolveAutoLightingPreset(new Date(2026, 5, 1, 12, 30))).toBe('day');
    expect(resolveAutoLightingPreset(new Date(2026, 5, 1, 17, 29))).toBe('day');
    expect(resolveAutoLightingPreset(new Date(2026, 5, 1, 17, 30))).toBe('dusk');
    expect(resolveAutoLightingPreset(new Date(2026, 5, 1, 19, 29))).toBe('dusk');
    expect(resolveAutoLightingPreset(new Date(2026, 5, 1, 19, 30))).toBe('night');
    expect(resolveAutoLightingPreset(new Date(2026, 5, 1, 23, 45))).toBe('night');
  });

  it('cycles in-game day lighting cleanly through dawn -> day -> dusk -> night', () => {
    expect(resolveGameDayLightingPreset(1.02)).toBe('dusk');
    expect(resolveGameDayLightingPreset(1.25)).toBe('day');
    expect(resolveGameDayLightingPreset(1.6)).toBe('dusk');
    expect(resolveGameDayLightingPreset(1.8)).toBe('night');
  });

  it('registers auto_light icon and persists lightingAuto in SaveManager', () => {
    expect(IOS_ICON_NAMES).toContain('auto_light');
    const store = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    };
    const mgr = new SaveManager(fakeStorage);
    const payload: SaveSlotPayload = {
      version: SAVE_VERSION,
      name: '自动光影测试缸',
      createdAt: 1000,
      lastVisitAt: 2000,
      simDay: 3,
      timeScale: 1,
      sanctuaryLock: false,
      genesisCompleted: true,
      recipe: createShowcaseRecipe(),
      ecoState: {
        temp: 24,
        humidity: 78,
        light: 68,
        lightingAuto: true,
        doMgL: 8.2,
        ph: 6.8,
        nh3: 0,
        no3: 10,
        bioMaturity: 90,
        tannin: 0.1,
        bloom: 0.05,
        greenWater: 0,
      },
      crises: {
        whiteMold: 0,
        algaeGridLevel: 0,
        duckweedCover: 0.1,
        planaria: 0,
      },
      cuttingsBasket: {},
      mutationsUnlocked: [],
      heroBiographies: [],
      wondersCaptured: [],
      audio: {
        muted: false,
        stream: 0.5,
        rain: 0.3,
        breeze: 0.2,
        nocturne: 0.2,
        sleepTimerMin: 0,
      },
    };
    const res = mgr.saveSlot(0, payload);
    expect(res.ok).toBe(true);
    const loaded = mgr.loadSlot(0);
    expect(loaded?.ecoState.lightingAuto).toBe(true);
  });
});

describe('Freshwater Bioluminescent Species: glow_limpet (夜光溪螺) & F2 tetra_neon_glow', () => {
  it('integrates glow_limpet across recipe, carrying capacity, ecology, catalog, heroes, badges, and sprites', () => {
    const recipe = createShowcaseRecipe();
    expect(recipe.starterFauna).toContain('glow_limpet');

    expect(FAUNA_LOAD_WEIGHTS.glow_limpet).toBe(0.5);
    const split = splitFaunaLoad(['glow_limpet']);
    expect(split.nocturnalLoad).toBe(0.5);
    expect(split.diurnalLoad).toBe(0);

    const roleInfo = getSpeciesRoleInfo('glow_limpet');
    expect(roleInfo.isFeedRequired).toBe(false);
    expect(roleInfo.roleLabel).toContain('淡水生物发光');
    const roles = computeSpeciesRoles(
      { satietyBySpecies: { glow_limpet: 80 }, starveSecBySpecies: {}, totalStarvationCasualties: 0 },
      { glow_limpet: 3 }
    );
    expect(roles.limpetAlgaeClearRate).toBeGreaterThan(0);

    expect(SPECIES_BADGE_IDS).toContain('glow_limpet');
    expect(getInspectProfile('glow_limpet').nameCn).toBe('夜光溪螺');
    expect(translateSpeciesName('glow_limpet')).toBe('夜光溪螺');
    const bios = createStarterHeroBios(['glow_limpet'], 1);
    expect(bios.some((b) => b.species === 'glow_limpet')).toBe(true);
    expect(getHiDefFaunaAsset('glow_limpet')).toBeTruthy();

    const sigRes = triggerSignatureAction(createSignatureActionState(), 'glow_limpet', 10);
    expect(sigRes.triggered).toBe(true);
    expect(sigRes.action?.kind).toBe('limpet_emerald_glow');
    const pose = computeSignaturePose(sigRes.action, 10.5);
    expect(pose.flashBoost).toBeGreaterThan(0);
  });

  it('spawns, crawls, cleans bloom, reacts to tap/inspect, and supports introduce/release/casualty for glow_limpet', () => {
    const { sand, surface } = makeFlatWorld();
    const eco = new EcosystemEngine(sand, surface, {}, {
      recipe: { ...createShowcaseRecipe(), starterFauna: ['glow_limpet'] },
      emptyFlora: true,
    });
    expect(eco.glowLimpets.length).toBe(3);
    expect(eco.getActiveFaunaSpeciesIds()).toContain('glow_limpet');

    eco.waterBloom = 0.2;
    const xBefore = eco.glowLimpets[0].x;
    for (let i = 0; i < 15; i++) {
      eco.step(0.1);
    }
    expect(eco.waterBloom).toBeLessThan(0.2);
    expect(eco.glowLimpets[0].x).not.toBe(xBefore);

    const l0 = eco.glowLimpets[0];
    const hit = eco.inspectAt(l0.x, l0.y - 2);
    expect(hit?.targetId).toBe('glow_limpet');

    const msg = eco.tapInteract(l0.x, l0.y - 2);
    expect(msg).toContain('夜光溪螺');
    expect(l0.glowBoost).toBeGreaterThan(0.5);

    const cas = eco.applyGracefulCasualty();
    expect(cas?.species).toBe('glow_limpet');
    expect(eco.glowLimpets.length).toBe(2);

    expect(eco.releaseFaunaSpecies('glow_limpet')).toBe(true);
    expect(eco.glowLimpets.length).toBe(0);
    expect(eco.introduceFaunaSpecies('glow_limpet')).toBe(true);
    expect(eco.glowLimpets.length).toBe(3);

    eco.releaseStep7SpeciesAt('glow_limpet', 280, eco.waterY + 26);
    expect(eco.glowLimpets[0].glowBoost).toBe(1.0);
  });

  it('unlocks F2 tetra_neon_glow under realistic nocturnal DO (>= 6.8) and blocks below threshold', () => {
    expect(translateMutationTag('tetra_neon_glow')).toContain('霓虹荧光');
    expect(getHiDefFaunaAsset('tetra', 0, 'tetra_neon_glow')).toBe(HID_TETRA_NEON_GLOW_A);

    const baseInput = {
      dtSec: 1,
      simDay: 20,
      humidityPct: 80,
      tempC: 24,
      nh3: 0.02,
      no3: 10,
      lighting: 'night' as const,
      fanActive: false,
      hasSpringtail: true,
      shrimpCount: 4,
      snailCount: 2,
      tetraCount: 8,
      floatingPlantCover: 0.2,
      woodBiofilm: 0.1,
      currentCrises: { whiteMold: 0, greenWater: 0, duckweedCover: 0.2, planaria: 0 },
      sanctuaryLock: false,
      sweetSpotStreakDays: 3,
      unlockedMutations: [] as string[],
      hasCareMomentum: true,
    };

    const unlocked = stepMicroClimate({ ...baseInput, doMgL: 7.0 });
    expect(unlocked.newlyUnlockedMutations).toContain('tetra_neon_glow');

    const blocked = stepMicroClimate({ ...baseInput, doMgL: 6.4 });
    expect(blocked.newlyUnlockedMutations).not.toContain('tetra_neon_glow');
  });
});
