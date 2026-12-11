import type { DailyChronicleEntry } from '../data/DailyChronicle';
import type { StarterChecklistState } from '../data/OnboardingGuide';
import type { CareActionRecord, RareHighlightId } from '../engine/CareMomentum';
import type { EquipmentState } from '../engine/EquipmentController';
import type { WallPlantInstance } from '../engine/LivingBackWall';
import {
  cloneRecipe,
  createDefaultEmptyRecipe,
  type WorldRecipe,
} from '../pixel/WorldRecipe';

export const SAVE_VERSION = 5;
export const SAVE_STORAGE_KEY = 'rf_save_v5';
export const MAX_SAVE_SLOTS = 3;
export const MAX_SLOT_BYTES = 45 * 1024;
export const MAX_HERO_BIOGRAPHIES = 24;

export type SaveSlotIndex = 0 | 1 | 2;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SaveEcoState {
  temp: number;
  humidity: number;
  light: number;
  doMgL: number;
  ph: number;
  nh3: number;
  no3: number;
  bioMaturity: number;
  tannin: number;
  bloom: number;
  greenWater: number;
  lightingAuto?: boolean;
  floraAgeDays?: number;
  satietyBySpecies?: Record<string, number>;
  carryingCapacity?: number;
  totalCasualties?: number;
  playMossStrokes?: number;
  sweetSpotStreakDays?: number;
  woodBiofilm?: number;
}

export interface SaveCrisesState {
  whiteMold: number;
  algaeGridLevel: number;
  duckweedCover: number;
  planaria: number;
}

export interface SaveHeroBio {
  uid: string;
  species: string;
  name: string;
  gen: number;
  bornDay: number;
  events: string[];
  mutationTag?: string;
  seenByUser?: boolean;
}

export interface SaveAudioPrefs {
  muted: boolean;
  stream: number;
  rain: number;
  breeze: number;
  nocturne: number;
  sleepTimerMin: number;
}

export interface SaveCareMomentum {
  recentActions: CareActionRecord[];
  shrimpBreedCooldownDay: number;
  shrimpBerriedCount: number;
  totalShrimpHatched: number;
  nextHighlightDay: number;
  highlightRotation: number;
  unlockedHighlights: RareHighlightId[];
  lastPruneGrade: 'S' | 'A' | 'B' | 'C' | null;
}

export interface SaveSlotPayload {
  version?: number;
  name: string;
  createdAt: number;
  lastVisitAt: number;
  simDay: number;
  timeScale: 1 | 10 | 60;
  sanctuaryLock: boolean;
  genesisCompleted: boolean;
  recipe: WorldRecipe;
  ecoState: SaveEcoState;
  crises: SaveCrisesState;
  cuttingsBasket: Record<string, number>;
  mutationsUnlocked: string[];
  heroBiographies: SaveHeroBio[];
  wondersCaptured: string[];
  wallPlants?: WallPlantInstance[];
  audio?: SaveAudioPrefs;
  equipment?: EquipmentState;
  chronicleEntries?: DailyChronicleEntry[];
  careMomentum?: SaveCareMomentum;
  starterChecklist?: StarterChecklistState;
}

export interface SaveSlotSummary {
  slotIndex: SaveSlotIndex;
  isEmpty: boolean;
  name: string;
  simDay: number;
  lastVisitAt: number;
  healthScore: number;
  speciesCount: number;
  byteSize: number;
}

export interface SaveResult {
  ok: boolean;
  byteSize: number;
  error?: string;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function toFiniteNumber(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function toStringArray(v: unknown, maxLen = 64): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (let i = 0; i < v.length && out.length < maxLen; i++) {
    if (typeof v[i] === 'string' && v[i].length > 0) {
      out.push(v[i]);
    }
  }
  return out;
}

export function getUtf8ByteLength(str: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).length;
  }
  return unescape(encodeURIComponent(str)).length;
}

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem(key: string): string | null {
      const val = map.get(key);
      return val === undefined ? null : val;
    },
    setItem(key: string, value: string): void {
      map.set(key, value);
    },
    removeItem(key: string): void {
      map.delete(key);
    },
  };
}

function resolveDefaultStorage(): StorageLike {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore restricted storage access
  }
  return createMemoryStorage();
}

function defaultEcoState(): SaveEcoState {
  return {
    temp: 24.0,
    humidity: 82,
    light: 65,
    doMgL: 7.5,
    ph: 6.6,
    nh3: 0.02,
    no3: 10.0,
    bioMaturity: 85,
    tannin: 0.2,
    bloom: 0.0,
    greenWater: 0.02,
  };
}

function defaultCrisesState(): SaveCrisesState {
  return {
    whiteMold: 0,
    algaeGridLevel: 0.05,
    duckweedCover: 0.1,
    planaria: 0,
  };
}

function normalizeRecipe(rawRecipe: unknown, fallbackName: string): WorldRecipe {
  const base = createDefaultEmptyRecipe(fallbackName);
  if (!rawRecipe || typeof rawRecipe !== 'object') return base;
  const r = rawRecipe as Partial<WorldRecipe>;
  const merged: WorldRecipe = {
    ...base,
    ...r,
    name: typeof r.name === 'string' && r.name.trim().length > 0 ? r.name.trim().slice(0, 24) : fallbackName,
    lidOpenPct: clamp(toFiniteNumber(r.lidOpenPct, base.lidOpenPct), 0, 100),
    drainageProfile: Array.isArray(r.drainageProfile) && r.drainageProfile.length > 0
      ? r.drainageProfile.slice(0, 16).map((n) => clamp(toFiniteNumber(n, 1), 0.06, 1))
      : base.drainageProfile,
    sculptOffsets: Array.isArray(r.sculptOffsets) && r.sculptOffsets.length > 0
      ? r.sculptOffsets.slice(0, 16).map((n) => clamp(toFiniteNumber(n, 0), -36, 26))
      : base.sculptOffsets,
    hardscapeOffsetX: clamp(toFiniteNumber(r.hardscapeOffsetX, 0), -60, 60),
    microbePioneers: Array.isArray(r.microbePioneers) ? r.microbePioneers.slice() : base.microbePioneers,
    starterFlora: Array.isArray(r.starterFlora) ? r.starterFlora.slice() : base.starterFlora,
    starterFauna: Array.isArray(r.starterFauna) ? r.starterFauna.slice() : base.starterFauna,
  };
  return cloneRecipe(merged);
}

function computeHealthScore(eco: SaveEcoState, crises: SaveCrisesState): number {
  let score = 100;
  if (eco.nh3 > 0.2) score -= Math.min(35, (eco.nh3 - 0.2) * 32);
  if (eco.no3 > 35) score -= Math.min(15, (eco.no3 - 35) * 0.6);
  if (eco.doMgL < 5.5) score -= Math.min(25, (5.5 - eco.doMgL) * 10);
  if (eco.ph < 5.6 || eco.ph > 8.0) score -= 10;
  score -= clamp(crises.whiteMold, 0, 1) * 18;
  score -= clamp(crises.algaeGridLevel, 0, 1) * 15;
  score -= clamp(crises.duckweedCover, 0, 1) * 8;
  score -= clamp(crises.planaria, 0, 1) * 12;
  return Math.round(clamp(score, 0, 100));
}

function isValidSlotIndex(slotIndex: number): slotIndex is SaveSlotIndex {
  return slotIndex === 0 || slotIndex === 1 || slotIndex === 2;
}

export class SaveManager {
  private readonly storage: StorageLike;

  constructor(storage?: StorageLike) {
    this.storage = storage ?? resolveDefaultStorage();
  }

  private slotKey(slotIndex: SaveSlotIndex): string {
    return `${SAVE_STORAGE_KEY}_slot_${slotIndex}`;
  }

  public saveSlot(slotIndex: SaveSlotIndex, payload: SaveSlotPayload): SaveResult {
    if (!isValidSlotIndex(slotIndex)) {
      return { ok: false, byteSize: 0, error: 'INVALID_SLOT_INDEX' };
    }

    const normalized = this.normalizePayload(payload);
    let json = '';
    try {
      json = JSON.stringify(normalized);
    } catch {
      return { ok: false, byteSize: 0, error: 'SERIALIZATION_FAILED' };
    }

    const byteSize = getUtf8ByteLength(json);
    if (byteSize >= MAX_SLOT_BYTES) {
      return { ok: false, byteSize, error: 'SAVE_SIZE_LIMIT_EXCEEDED' };
    }

    try {
      this.storage.setItem(this.slotKey(slotIndex), json);
      return { ok: true, byteSize };
    } catch {
      return { ok: false, byteSize, error: 'STORAGE_WRITE_FAILED' };
    }
  }

  public loadSlot(slotIndex: SaveSlotIndex): SaveSlotPayload | null {
    if (!isValidSlotIndex(slotIndex)) return null;
    let rawStr: string | null = null;
    try {
      rawStr = this.storage.getItem(this.slotKey(slotIndex));
    } catch {
      return null;
    }
    if (!rawStr) return null;

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawStr);
    } catch {
      return null;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }

    return this.migrateOrNormalize(parsed as Record<string, unknown>);
  }

  public listSlots(): SaveSlotSummary[] {
    const summaries: SaveSlotSummary[] = [];
    for (let i = 0; i < MAX_SAVE_SLOTS; i++) {
      const idx = i as SaveSlotIndex;
      let rawStr: string | null = null;
      try {
        rawStr = this.storage.getItem(this.slotKey(idx));
      } catch {
        rawStr = null;
      }
      const loaded = this.loadSlot(idx);
      if (!loaded || !rawStr) {
        summaries.push({
          slotIndex: idx,
          isEmpty: true,
          name: `空槽位 #${idx + 1}`,
          simDay: 0,
          lastVisitAt: 0,
          healthScore: 0,
          speciesCount: 0,
          byteSize: 0,
        });
      } else {
        const speciesCount = loaded.recipe.starterFlora.length + loaded.recipe.starterFauna.length;
        summaries.push({
          slotIndex: idx,
          isEmpty: false,
          name: loaded.name,
          simDay: loaded.simDay,
          lastVisitAt: loaded.lastVisitAt,
          healthScore: computeHealthScore(loaded.ecoState, loaded.crises),
          speciesCount,
          byteSize: getUtf8ByteLength(rawStr),
        });
      }
    }
    return summaries;
  }

  public deleteSlot(slotIndex: SaveSlotIndex): boolean {
    if (!isValidSlotIndex(slotIndex)) return false;
    try {
      this.storage.removeItem(this.slotKey(slotIndex));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Returns the deduplicated union of wondersCaptured across all 3 save slots
   * so the Museum album shares progress globally across worlds.
   */
  public getGlobalWondersCaptured(): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (let i = 0; i < MAX_SAVE_SLOTS; i++) {
      const slot = this.loadSlot(i as SaveSlotIndex);
      if (!slot || !Array.isArray(slot.wondersCaptured)) continue;
      for (let j = 0; j < slot.wondersCaptured.length; j++) {
        const id = slot.wondersCaptured[j];
        if (!seen.has(id)) {
          seen.add(id);
          out.push(id);
        }
      }
    }
    return out;
  }

  private normalizePayload(input: SaveSlotPayload): SaveSlotPayload {
    const name =
      typeof input.name === 'string' && input.name.trim().length > 0
        ? input.name.trim().slice(0, 24)
        : '青苔秘境 #01';
    const baseEco = defaultEcoState();
    const rawEco = input.ecoState ?? baseEco;
    const baseCrises = defaultCrisesState();
    const rawCrises = input.crises ?? baseCrises;

    const cuttings: Record<string, number> = {};
    if (input.cuttingsBasket && typeof input.cuttingsBasket === 'object') {
      const keys = Object.keys(input.cuttingsBasket);
      for (let i = 0; i < keys.length && i < 16; i++) {
        const k = keys[i];
        cuttings[k] = Math.max(0, Math.floor(toFiniteNumber(input.cuttingsBasket[k], 0)));
      }
    }

    const bios: SaveHeroBio[] = [];
    if (Array.isArray(input.heroBiographies)) {
      for (let i = 0; i < input.heroBiographies.length && bios.length < MAX_HERO_BIOGRAPHIES; i++) {
        const b = input.heroBiographies[i];
        if (!b || typeof b !== 'object') continue;
        bios.push({
          uid: typeof b.uid === 'string' ? b.uid.slice(0, 32) : `bio_${i}`,
          species: typeof b.species === 'string' ? b.species.slice(0, 32) : 'unknown',
          name: typeof b.name === 'string' ? b.name.slice(0, 24) : '无名',
          gen: Math.max(0, Math.floor(toFiniteNumber(b.gen, 0))),
          bornDay: Math.max(0, toFiniteNumber(b.bornDay, 1)),
          events: toStringArray(b.events, 12),
          ...(typeof b.mutationTag === 'string' && b.mutationTag.trim().length > 0
            ? { mutationTag: b.mutationTag.trim().slice(0, 32) }
            : {}),
          ...(b.seenByUser !== undefined ? { seenByUser: Boolean(b.seenByUser) } : {}),
        });
      }
    }

    const scale = input.timeScale === 10 || input.timeScale === 60 ? input.timeScale : 1;

    return {
      version: SAVE_VERSION,
      name,
      createdAt: toFiniteNumber(input.createdAt, Date.now()),
      lastVisitAt: toFiniteNumber(input.lastVisitAt, Date.now()),
      simDay: Math.max(0, toFiniteNumber(input.simDay, 1)),
      timeScale: scale,
      sanctuaryLock: Boolean(input.sanctuaryLock),
      genesisCompleted: Boolean(input.genesisCompleted),
      recipe: normalizeRecipe(input.recipe, name),
      ecoState: {
        temp: clamp(toFiniteNumber(rawEco.temp, baseEco.temp), 10, 40),
        humidity: clamp(toFiniteNumber(rawEco.humidity, baseEco.humidity), 0, 100),
        light: clamp(toFiniteNumber(rawEco.light, baseEco.light), 0, 100),
        doMgL: clamp(toFiniteNumber(rawEco.doMgL, baseEco.doMgL), 0, 16),
        ph: clamp(toFiniteNumber(rawEco.ph, baseEco.ph), 4.5, 9.0),
        nh3: clamp(toFiniteNumber(rawEco.nh3, baseEco.nh3), 0, 10),
        no3: clamp(toFiniteNumber(rawEco.no3, baseEco.no3), 0, 100),
        bioMaturity: clamp(toFiniteNumber(rawEco.bioMaturity, baseEco.bioMaturity), 0, 100),
        tannin: clamp(toFiniteNumber(rawEco.tannin, baseEco.tannin), 0, 1),
        bloom: clamp(toFiniteNumber(rawEco.bloom, baseEco.bloom), 0, 1),
        greenWater: clamp(toFiniteNumber(rawEco.greenWater, baseEco.greenWater), 0, 1),
        ...(rawEco.lightingAuto !== undefined ? { lightingAuto: Boolean(rawEco.lightingAuto) } : {}),
        ...(rawEco.floraAgeDays !== undefined
          ? { floraAgeDays: clamp(toFiniteNumber(rawEco.floraAgeDays, 0), 0, 30) }
          : {}),
        ...(rawEco.satietyBySpecies && typeof rawEco.satietyBySpecies === 'object'
          ? {
              satietyBySpecies: Object.keys(rawEco.satietyBySpecies)
                .slice(0, 16)
                .reduce<Record<string, number>>((acc, k) => {
                  acc[k] = clamp(toFiniteNumber(rawEco.satietyBySpecies?.[k], 82), 0, 100);
                  return acc;
                }, {}),
            }
          : {}),
        ...(rawEco.carryingCapacity !== undefined
          ? { carryingCapacity: clamp(toFiniteNumber(rawEco.carryingCapacity, 5.5), 1.5, 11.5) }
          : {}),
        ...(rawEco.totalCasualties !== undefined
          ? { totalCasualties: Math.max(0, Math.floor(toFiniteNumber(rawEco.totalCasualties, 0))) }
          : {}),
        ...(rawEco.playMossStrokes !== undefined
          ? { playMossStrokes: clamp(Math.floor(toFiniteNumber(rawEco.playMossStrokes, 0)), 0, 200) }
          : {}),
        ...(rawEco.sweetSpotStreakDays !== undefined
          ? { sweetSpotStreakDays: clamp(toFiniteNumber(rawEco.sweetSpotStreakDays, 0), 0, 365) }
          : {}),
        ...(rawEco.woodBiofilm !== undefined
          ? { woodBiofilm: clamp(toFiniteNumber(rawEco.woodBiofilm, 0.08), 0, 1) }
          : {}),
      },
      crises: {
        whiteMold: clamp(toFiniteNumber(rawCrises.whiteMold, baseCrises.whiteMold), 0, 1),
        algaeGridLevel: clamp(toFiniteNumber(rawCrises.algaeGridLevel, baseCrises.algaeGridLevel), 0, 1),
        duckweedCover: clamp(toFiniteNumber(rawCrises.duckweedCover, baseCrises.duckweedCover), 0, 1),
        planaria: clamp(toFiniteNumber(rawCrises.planaria, baseCrises.planaria), 0, 1),
      },
      cuttingsBasket: cuttings,
      mutationsUnlocked: toStringArray(input.mutationsUnlocked, 32),
      heroBiographies: bios,
      wondersCaptured: toStringArray(input.wondersCaptured, 32),
      wallPlants: Array.isArray(input.wallPlants)
        ? input.wallPlants
            .filter((p) => p && typeof p.anchorId === 'string' && typeof p.species === 'string')
            .slice(0, 16)
            .map((p) => ({
              anchorId: p.anchorId,
              species: p.species,
              growth: clamp(toFiniteNumber(p.growth, 0.65), 0.2, 1.0),
            }))
        : undefined,
      audio: input.audio
        ? {
            muted: Boolean(input.audio.muted),
            stream: clamp(toFiniteNumber(input.audio.stream, 0.35), 0, 1),
            rain: clamp(toFiniteNumber(input.audio.rain, 0), 0, 1),
            breeze: clamp(toFiniteNumber(input.audio.breeze, 0), 0, 1),
            nocturne: clamp(toFiniteNumber(input.audio.nocturne, 0), 0, 1),
            sleepTimerMin: Math.max(0, toFiniteNumber(input.audio.sleepTimerMin, 0)),
          }
        : undefined,
      equipment: input.equipment && typeof input.equipment === 'object'
        ? {
            lightPct: clamp(toFiniteNumber(input.equipment.lightPct, 75), 0, 100),
            heaterTempC: clamp(toFiniteNumber(input.equipment.heaterTempC, 24), 18, 30),
            lidOpenPct: clamp(toFiniteNumber(input.equipment.lidOpenPct, 25), 0, 100),
            flowPreset:
              input.equipment.flowPreset === 'still' || input.equipment.flowPreset === 'rapids'
                ? input.equipment.flowPreset
                : 'waterfall_mid',
            ambientTempC: clamp(toFiniteNumber(input.equipment.ambientTempC, 22), 10, 35),
          }
        : undefined,
      chronicleEntries: Array.isArray(input.chronicleEntries)
        ? input.chronicleEntries
            .filter((e) => e && typeof e === 'object' && typeof e.headline === 'string')
            .slice(0, 20)
            .map((e) => ({
              day: Math.max(1, Math.floor(toFiniteNumber(e.day, 1))),
              weather: e.weather,
              headline: e.headline.slice(0, 80),
              bullets: toStringArray(e.bullets, 6),
              moodGrade:
                e.moodGrade === 'S' || e.moodGrade === 'A' || e.moodGrade === 'B' || e.moodGrade === 'C'
                  ? e.moodGrade
                  : 'C',
            }))
        : undefined,
      careMomentum: input.careMomentum && typeof input.careMomentum === 'object'
        ? {
            recentActions: Array.isArray(input.careMomentum.recentActions)
              ? input.careMomentum.recentActions
                  .filter((a) => a && typeof a.type === 'string')
                  .slice(-16)
                  .map((a) => ({
                    type: a.type,
                    simDay: Math.max(0, toFiniteNumber(a.simDay, 0)),
                  }))
              : [],
            shrimpBreedCooldownDay: Math.max(0, toFiniteNumber(input.careMomentum.shrimpBreedCooldownDay, 2.0)),
            shrimpBerriedCount: clamp(Math.floor(toFiniteNumber(input.careMomentum.shrimpBerriedCount, 0)), 0, 6),
            totalShrimpHatched: Math.max(0, Math.floor(toFiniteNumber(input.careMomentum.totalShrimpHatched, 0))),
            nextHighlightDay: Math.max(0, toFiniteNumber(input.careMomentum.nextHighlightDay, 1.5)),
            highlightRotation: Math.max(0, Math.floor(toFiniteNumber(input.careMomentum.highlightRotation, 0))),
            unlockedHighlights: toStringArray(input.careMomentum.unlockedHighlights, 8) as RareHighlightId[],
            lastPruneGrade:
              input.careMomentum.lastPruneGrade === 'S' ||
              input.careMomentum.lastPruneGrade === 'A' ||
              input.careMomentum.lastPruneGrade === 'B' ||
              input.careMomentum.lastPruneGrade === 'C'
                ? input.careMomentum.lastPruneGrade
                : null,
          }
        : undefined,
      starterChecklist: input.starterChecklist && typeof input.starterChecklist === 'object'
        ? {
            tappedCritter: Boolean(input.starterChecklist.tappedCritter),
            fedOnce: Boolean(input.starterChecklist.fedOnce),
            mistedOnce: Boolean(input.starterChecklist.mistedOnce),
            dismissed: Boolean(input.starterChecklist.dismissed),
          }
        : undefined,
    };
  }

  private migrateOrNormalize(raw: Record<string, unknown>): SaveSlotPayload | null {
    const rawVer = toFiniteNumber(raw.version, 1);
    const hasCoreShape =
      typeof raw.name === 'string' ||
      (raw.recipe !== undefined && typeof raw.recipe === 'object') ||
      (raw.ecoState !== undefined && typeof raw.ecoState === 'object');

    if (!hasCoreShape) return null;

    if (rawVer < SAVE_VERSION) {
      // Legacy v1-v4 migration: fill missing v5 structures while preserving unlocked wonders/audio/name
      const legacyName =
        typeof raw.name === 'string' && raw.name.trim().length > 0 ? raw.name.trim() : '青苔秘境 #01';
      const legacyEco = (raw.ecoState && typeof raw.ecoState === 'object' ? raw.ecoState : {}) as Partial<SaveEcoState>;
      const legacyCrises = (raw.crises && typeof raw.crises === 'object' ? raw.crises : {}) as Partial<SaveCrisesState>;

      return this.normalizePayload({
        version: SAVE_VERSION,
        name: legacyName,
        createdAt: toFiniteNumber(raw.createdAt, Date.now()),
        lastVisitAt: toFiniteNumber(raw.lastVisitAt, Date.now()),
        simDay: toFiniteNumber(raw.simDay, 1),
        timeScale: raw.timeScale === 10 || raw.timeScale === 60 ? raw.timeScale : 1,
        sanctuaryLock: Boolean(raw.sanctuaryLock),
        genesisCompleted: raw.genesisCompleted !== undefined ? Boolean(raw.genesisCompleted) : true,
        recipe: normalizeRecipe(raw.recipe, legacyName),
        ecoState: { ...defaultEcoState(), ...legacyEco },
        crises: { ...defaultCrisesState(), ...legacyCrises },
        cuttingsBasket: (raw.cuttingsBasket && typeof raw.cuttingsBasket === 'object'
          ? raw.cuttingsBasket
          : {}) as Record<string, number>,
        mutationsUnlocked: toStringArray(raw.mutationsUnlocked, 32),
        heroBiographies: Array.isArray(raw.heroBiographies) ? (raw.heroBiographies as SaveHeroBio[]) : [],
        wondersCaptured: toStringArray(raw.wondersCaptured, 32),
        audio: raw.audio as SaveAudioPrefs | undefined,
      });
    }

    return this.normalizePayload(raw as unknown as SaveSlotPayload);
  }
}
