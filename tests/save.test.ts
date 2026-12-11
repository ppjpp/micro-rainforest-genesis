import { describe, expect, it } from 'vitest';
import { AudioEngine } from '../src/audio/AudioEngine';
import { createDefaultEmptyRecipe } from '../src/pixel/WorldRecipe';
import {
  MAX_SLOT_BYTES,
  SAVE_STORAGE_KEY,
  SAVE_VERSION,
  SaveManager,
  type SaveSlotPayload,
  type StorageLike,
} from '../src/save/SaveManager';

function makeMockStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem(key: string): string | null {
      const v = store.get(key);
      return v === undefined ? null : v;
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
    removeItem(key: string): void {
      store.delete(key);
    },
  };
}

function makeSamplePayload(name = '青苔秘境 #01', simDay = 12.5): SaveSlotPayload {
  return {
    version: SAVE_VERSION,
    name,
    createdAt: 1765000000000,
    lastVisitAt: 1765086400000,
    simDay,
    timeScale: 10,
    sanctuaryLock: false,
    genesisCompleted: true,
    recipe: createDefaultEmptyRecipe(name),
    ecoState: {
      temp: 24.2,
      humidity: 82,
      light: 65,
      doMgL: 7.8,
      ph: 6.6,
      nh3: 0.02,
      no3: 14.5,
      bioMaturity: 88,
      tannin: 0.25,
      bloom: 0.0,
      greenWater: 0.03,
    },
    crises: {
      whiteMold: 0.02,
      algaeGridLevel: 0.08,
      duckweedCover: 0.12,
      planaria: 0.0,
    },
    cuttingsBasket: { rotala: 3, fern_vine: 1 },
    mutationsUnlocked: ['shrimp_goldback'],
    heroBiographies: [
      {
        uid: 'frog_1',
        species: 'cobalt',
        name: '蓝宝',
        gen: 0,
        bornDay: 1,
        events: ['D1 入驻', 'D7 凤梨产卵'],
      },
    ],
    wondersCaptured: ['W01', 'W16'],
    audio: {
      muted: false,
      stream: 0.65,
      rain: 0.25,
      breeze: 0.4,
      nocturne: 0.5,
      sleepTimerMin: 0,
    },
  };
}

describe('SaveManager 3-slot persistence & validation', () => {
  it('saves, loads, lists, and deletes across all 3 slots', () => {
    const storage = makeMockStorage();
    const mgr = new SaveManager(storage);

    const res0 = mgr.saveSlot(0, makeSamplePayload('1号标准雨林', 14.5));
    const res1 = mgr.saveSlot(1, makeSamplePayload('2号黑水沉木', 5.0));
    expect(res0.ok).toBe(true);
    expect(res0.byteSize).toBeLessThan(MAX_SLOT_BYTES);
    expect(res1.ok).toBe(true);

    const slots = mgr.listSlots();
    expect(slots).toHaveLength(3);
    expect(slots[0].isEmpty).toBe(false);
    expect(slots[0].name).toBe('1号标准雨林');
    expect(slots[0].healthScore).toBeGreaterThan(80);
    expect(slots[0].speciesCount).toBeGreaterThan(5);
    expect(slots[1].isEmpty).toBe(false);
    expect(slots[1].name).toBe('2号黑水沉木');
    expect(slots[2].isEmpty).toBe(true);

    const loaded0 = mgr.loadSlot(0);
    expect(loaded0).not.toBeNull();
    expect(loaded0?.version).toBe(SAVE_VERSION);
    expect(loaded0?.heroBiographies[0].name).toBe('蓝宝');

    expect(mgr.deleteSlot(1)).toBe(true);
    expect(mgr.loadSlot(1)).toBeNull();
    expect(mgr.listSlots()[1].isEmpty).toBe(true);
  });

  it('handles corrupted JSON and malformed payloads gracefully without throwing', () => {
    const storage = makeMockStorage();
    storage.setItem(`${SAVE_STORAGE_KEY}_slot_0`, '{broken_json::');
    storage.setItem(`${SAVE_STORAGE_KEY}_slot_1`, JSON.stringify([1, 2, 3]));
    const mgr = new SaveManager(storage);

    expect(mgr.loadSlot(0)).toBeNull();
    expect(mgr.loadSlot(1)).toBeNull();
    const list = mgr.listSlots();
    expect(list[0].isEmpty).toBe(true);
    expect(list[1].isEmpty).toBe(true);
  });

  it('migrates legacy v4 save payloads cleanly to SAVE_VERSION = 5', () => {
    const storage = makeMockStorage();
    storage.setItem(
      `${SAVE_STORAGE_KEY}_slot_2`,
      JSON.stringify({
        version: 4,
        name: '旧版雨林缸',
        simDay: 9,
        wondersCaptured: ['W01', 'W05'],
        ecoState: { ph: 6.4, nh3: 0.05 },
      })
    );
    const mgr = new SaveManager(storage);
    const migrated = mgr.loadSlot(2);

    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(SAVE_VERSION);
    expect(migrated?.name).toBe('旧版雨林缸');
    expect(migrated?.wondersCaptured).toEqual(['W01', 'W05']);
    expect(migrated?.ecoState.ph).toBe(6.4);
    expect(migrated?.recipe.drainageProfile).toHaveLength(16);
  });

  it('rejects payloads exceeding the 45 KB per-slot limit', () => {
    const storage = makeMockStorage();
    const mgr = new SaveManager(storage);
    const huge = makeSamplePayload('超限测试', 20);
    huge.mutationsUnlocked = new Array(20).fill('x'.repeat(2500));

    const res = mgr.saveSlot(0, huge);
    expect(res.ok).toBe(false);
    expect(res.byteSize).toBeGreaterThanOrEqual(MAX_SLOT_BYTES);
    expect(res.error).toBe('SAVE_SIZE_LIMIT_EXCEEDED');
    expect(mgr.loadSlot(0)).toBeNull();
  });

  it('preserves v0.6 living back-wall fields (backWallStyle, upperWaterStyle, wallPlants) across save/load round-trip', () => {
    const mgr = new SaveManager(makeMockStorage());
    const payload = makeSamplePayload('立体背板测试缸');
    payload.recipe.backWallStyle = 'volcanic_wall';
    payload.recipe.upperWaterStyle = 'seep_curtain';
    payload.wallPlants = [
      { anchorId: 'top_ledge_1', species: 'wall_fern', growth: 0.92 },
      { anchorId: 'mid_crevice_2', species: 'mini_bromeliad', growth: 0.75 },
    ];

    const saved = mgr.saveSlot(1, payload);
    expect(saved.ok).toBe(true);

    const loaded = mgr.loadSlot(1);
    expect(loaded).not.toBeNull();
    expect(loaded?.recipe.backWallStyle).toBe('volcanic_wall');
    expect(loaded?.recipe.upperWaterStyle).toBe('seep_curtain');
    expect(loaded?.wallPlants).toEqual([
      { anchorId: 'top_ledge_1', species: 'wall_fern', growth: 0.92 },
      { anchorId: 'mid_crevice_2', species: 'mini_bromeliad', growth: 0.75 },
    ]);
  });

  it('persists and clamps carryingCapacity (1.5..11.5) and totalCasualties across save/load', () => {
    const mgr = new SaveManager(makeMockStorage());
    const payload = makeSamplePayload('承载持久化测试');
    payload.ecoState.carryingCapacity = 9.85;
    payload.ecoState.totalCasualties = 2;
    expect(mgr.saveSlot(0, payload).ok).toBe(true);

    const loaded = mgr.loadSlot(0);
    expect(loaded?.ecoState.carryingCapacity).toBe(9.85);
    expect(loaded?.ecoState.totalCasualties).toBe(2);

    const outOfRange = makeSamplePayload('边界裁剪测试');
    outOfRange.ecoState.carryingCapacity = 99;
    outOfRange.ecoState.totalCasualties = -5;
    expect(mgr.saveSlot(1, outOfRange).ok).toBe(true);
    const loadedClamped = mgr.loadSlot(1);
    expect(loadedClamped?.ecoState.carryingCapacity).toBe(11.5);
    expect(loadedClamped?.ecoState.totalCasualties).toBe(0);
  });

  it('preserves heroBiographies mutationTag/seenByUser and ecoState playMossStrokes/sweetSpotStreakDays', () => {
    const mgr = new SaveManager(makeMockStorage());
    const payload = makeSamplePayload('血脉存档测试');
    payload.ecoState.playMossStrokes = 14;
    payload.ecoState.sweetSpotStreakDays = 4.5;
    payload.heroBiographies = [
      {
        uid: 'cobalt_f2',
        species: 'cobalt_dart',
        name: '星斑·蓝宝',
        gen: 2,
        bornDay: 69,
        events: ['D69 觉醒稀有变异'],
        mutationTag: 'frog_starlight',
        seenByUser: true,
      },
    ];
    expect(mgr.saveSlot(2, payload).ok).toBe(true);

    const loaded = mgr.loadSlot(2);
    expect(loaded?.ecoState.playMossStrokes).toBe(14);
    expect(loaded?.ecoState.sweetSpotStreakDays).toBe(4.5);
    expect(loaded?.heroBiographies[0].mutationTag).toBe('frog_starlight');
    expect(loaded?.heroBiographies[0].seenByUser).toBe(true);
  });

  it('persists equipment, chronicleEntries, careMomentum, starterChecklist, and woodBiofilm', () => {
    const storage = makeMockStorage();
    const mgr = new SaveManager(storage);
    const payload = makeSamplePayload('完整持久化测试');
    payload.ecoState.woodBiofilm = 0.24;
    payload.equipment = {
      lightPct: 55,
      heaterTempC: 21.5,
      lidOpenPct: 40,
      flowPreset: 'rapids',
      ambientTempC: 21,
    };
    payload.chronicleEntries = [
      {
        day: 9,
        weather: 'morning_mist',
        headline: '第 9 日微境平稳。',
        bullets: ['玉白虾觉醒'],
        moodGrade: 'S',
      },
    ];
    payload.careMomentum = {
      recentActions: [{ type: 'feed', simDay: 8.5 }],
      shrimpBreedCooldownDay: 11,
      shrimpBerriedCount: 2,
      totalShrimpHatched: 4,
      nextHighlightDay: 10.5,
      highlightRotation: 2,
      unlockedHighlights: ['oxygen_pearling_chorus'],
      lastPruneGrade: 'S',
    };
    payload.starterChecklist = {
      tappedCritter: true,
      fedOnce: true,
      mistedOnce: true,
      dismissed: true,
    };
    expect(mgr.saveSlot(1, payload).ok).toBe(true);

    const loaded = mgr.loadSlot(1);
    expect(loaded?.ecoState.woodBiofilm).toBe(0.24);
    expect(loaded?.equipment?.heaterTempC).toBe(21.5);
    expect(loaded?.equipment?.flowPreset).toBe('rapids');
    expect(loaded?.chronicleEntries?.[0].day).toBe(9);
    expect(loaded?.careMomentum?.totalShrimpHatched).toBe(4);
    expect(loaded?.careMomentum?.lastPruneGrade).toBe('S');
    expect(loaded?.starterChecklist?.dismissed).toBe(true);
  });
});

describe('AudioEngine 4-track mixer & sleep timer in headless Node environment', () => {
  it('supports track gain mixing and sleep timer lifecycle without throwing without Web Audio', () => {
    const audio = new AudioEngine();
    audio.initOnGesture();
    audio.setTrackGain('stream', 0.8);
    audio.setTrackGain('rain', 0.45);
    audio.setTrackGain('breeze', 1.5); // clamped to 1
    audio.setTrackGain('nocturne', -0.2); // clamped to 0

    const gains = audio.getTrackGains();
    expect(gains).toEqual({
      stream: 0.8,
      rain: 0.45,
      breeze: 1,
      nocturne: 0,
    });

    audio.startSleepTimer(15);
    expect(audio.getSleepTimerRemainingSec()).toBeGreaterThan(800);
    audio.cancelSleepTimer();
    expect(audio.getSleepTimerRemainingSec()).toBe(0);

    audio.playWaterDrop();
    audio.playSnip();
    audio.dispose();
  });
});
