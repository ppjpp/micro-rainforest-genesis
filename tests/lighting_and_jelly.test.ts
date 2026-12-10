import { describe, expect, it } from 'vitest';
import { resolveAutoLightingPreset, WORLD_H, WORLD_W } from '../src/pixel/palette';
import { SaveManager, SAVE_VERSION, type SaveSlotPayload } from '../src/save/SaveManager';
import { createShowcaseRecipe } from '../src/pixel/WorldRecipe';
import { FAUNA_LOAD_WEIGHTS, splitFaunaLoad } from '../src/engine/CarryingCapacity';
import { computeSpeciesRoles, getSpeciesRoleInfo } from '../src/engine/SpeciesEcology';
import { EcosystemEngine } from '../src/pixel/EcosystemEngine';
import { getHiDefFaunaAsset } from '../src/pixel/HiDefFaunaSprites';
import { getInspectProfile } from '../src/data/InspectCatalog';
import { createStarterHeroBios, translateSpeciesName } from '../src/data/HeroBiographies';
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

describe('Underwater Bioluminescent Creature: glow_jelly (星萤水母)', () => {
  it('is integrated into recipe, carrying capacity, ecology, catalog, heroes, badges, and sprites', () => {
    const recipe = createShowcaseRecipe();
    expect(recipe.starterFauna).toContain('glow_jelly');

    expect(FAUNA_LOAD_WEIGHTS.glow_jelly).toBe(1.0);
    const split = splitFaunaLoad(['glow_jelly']);
    expect(split.nocturnalLoad).toBe(1.0);
    expect(split.diurnalLoad).toBe(0);

    const roleInfo = getSpeciesRoleInfo('glow_jelly');
    expect(roleInfo.isFeedRequired).toBe(false);
    expect(roleInfo.roleLabel).toContain('水下夜光');
    const roles = computeSpeciesRoles(
      { satietyBySpecies: { glow_jelly: 80 }, starveSecBySpecies: {}, totalStarvationCasualties: 0 },
      { glow_jelly: 3 }
    );
    expect(roles.jellyGreenWaterClearRate).toBeGreaterThan(0);

    expect(SPECIES_BADGE_IDS).toContain('glow_jelly');
    expect(getInspectProfile('glow_jelly').nameCn).toBe('星萤水母');
    expect(translateSpeciesName('glow_jelly')).toBe('星萤水母');
    const bios = createStarterHeroBios(['glow_jelly'], 1);
    expect(bios.some((b) => b.species === 'glow_jelly')).toBe(true);
    expect(getHiDefFaunaAsset('glow_jelly')).toBeTruthy();

    const sigRes = triggerSignatureAction(createSignatureActionState(), 'glow_jelly', 10);
    expect(sigRes.triggered).toBe(true);
    expect(sigRes.action?.kind).toBe('jelly_biolum_pulse');
    const pose = computeSignaturePose(sigRes.action, 10.5);
    expect(pose.flashBoost).toBeGreaterThan(0);
  });

  it('spawns, swims, filters bloom, reacts to tap/inspect, and supports introduce/release/casualty', () => {
    const { sand, surface } = makeFlatWorld();
    const eco = new EcosystemEngine(sand, surface, {}, {
      recipe: { ...createShowcaseRecipe(), starterFauna: ['glow_jelly'] },
      emptyFlora: true,
    });
    expect(eco.glowJellies.length).toBe(3);
    expect(eco.getActiveFaunaSpeciesIds()).toContain('glow_jelly');

    eco.waterBloom = 0.2;
    const yBefore = eco.glowJellies[0].y;
    for (let i = 0; i < 15; i++) {
      eco.step(0.1);
    }
    expect(eco.waterBloom).toBeLessThan(0.2);
    expect(eco.glowJellies[0].y).not.toBe(yBefore);

    const j0 = eco.glowJellies[0];
    const hit = eco.inspectAt(j0.x, j0.y);
    expect(hit?.targetId).toBe('glow_jelly');

    const msg = eco.tapInteract(j0.x, j0.y);
    expect(msg).toContain('星萤水母');
    expect(j0.glowBoost).toBeGreaterThan(0.5);

    const cas = eco.applyGracefulCasualty();
    expect(cas?.species).toBe('glow_jelly');
    expect(eco.glowJellies.length).toBe(2);

    expect(eco.releaseFaunaSpecies('glow_jelly')).toBe(true);
    expect(eco.glowJellies.length).toBe(0);
    expect(eco.introduceFaunaSpecies('glow_jelly')).toBe(true);
    expect(eco.glowJellies.length).toBe(3);

    eco.releaseStep7SpeciesAt('glow_jelly', 280, eco.waterY + 26);
    expect(eco.glowJellies[0].glowBoost).toBe(1.0);
  });
});
