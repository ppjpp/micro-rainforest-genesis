import { AudioEngine, type AudioTrackName } from './audio/AudioEngine';
import { createIosIconElement, type IosIconName } from './ui/IosIcons';
import {
  createMuseumBadgeElement,
  getSpeciesEmblemSvg,
  getWonderBadgeSvg,
} from './ui/MuseumBadges';
import {
  PLAY_DOCK_TABS,
  createPlayDockElement,
  createPlayTopBadgeElement,
  createTopControlCenterSheet,
  formatCompactPlaySubline,
  type ControlCenterTileSpec,
  type PlayDockTabId,
} from './ui/PlayHudComponents';
import {
  createInitialDramaState,
  stepMicroDrama,
  type MicroDramaState,
} from './engine/MicroDramaEngine';
import {
  computeOfflineGrowthReport,
  type OfflineDigestReport,
} from './engine/OfflineGrowthEngine';
import {
  createCutsceneDirectorState,
  enqueueCutscene,
  skipActiveCutscene,
  stepCutsceneDirector,
  type CutsceneDirectorState,
  type CutsceneRequest,
} from './engine/CutsceneDirector';
import {
  computeSignaturePose,
  createSignatureActionState,
  normalizeSignatureSpecies,
  stepSignatureActions,
  triggerSignatureAction,
  type SignatureActionState,
} from './engine/SignatureActionEngine';
import {
  createCinemaSubtitleOverlay,
  createOfflineNoteStrip,
  updateCinemaSubtitleOpacity,
} from './ui/CinemaSubtitleBar';
import { platformBridge } from './bridge/PlatformBridge';
import {
  FLORA_GUIDE_CATALOG,
  computeFloraNitrateAbsorption,
  consumeCuttingForPlant,
  recordPrunedCuttings,
} from './data/CuttingsMarket';
import {
  appendChronicleEntry,
  buildDailyChronicleEntry,
  getWeatherModifier,
  rollWeatherForDay,
  type DailyChronicleEntry,
  type RainforestWeather,
} from './data/DailyChronicle';
import {
  appendHeroMilestone,
  breedNextGeneration,
  countUnseenHeroArrivals,
  createStarterHeroBios,
  formatFieldCardSummary,
  formatMutationStory,
  markHeroInteracted,
  translateMutationTag,
  translateSpeciesName,
  type HeroRecord,
} from './data/HeroBiographies';
import { formatTapInspectCard, getInspectProfile } from './data/InspectCatalog';
import {
  diagnoseEcologyCausal,
  getDailyMicroWishes,
  type WishTargetTool,
} from './data/DailyWishGuide';
import {
  createStarterChecklistState,
  evaluateStarterChecklist,
  formatRecipeBenefitPlain,
  getGenesisStepPlainGuide,
  markStarterAction,
  translateMetricsToPlainStatus,
  type StarterAction,
  type StarterChecklistState,
} from './data/OnboardingGuide';
import { formatAppVersionLabel } from './data/AppVersion';
import {
  WONDERS_CATALOG,
  createEmptyWonderEvalSnapshot,
  evaluateWonders,
  pickDailyWonderUnlock,
} from './data/WondersCatalog';
import {
  isDashboardEcoLensMode,
  type EcoDashboardActionTarget,
  type EcoLensMode,
  type EcoLensSnapshot,
} from './engine/EcoLensOverlay';
import { createEcoDashboardPanel } from './ui/EcoDashboardPanel';
import {
  EquipmentController,
  type EquipmentWorldState,
  type FlowPreset,
  type StressTestAction,
} from './engine/EquipmentController';
import { stepMicroClimate, type MicroClimateCrises } from './engine/MicroClimateLoop';
import {
  FAUNA_LOAD_WEIGHTS,
  applySanctuaryModeSwitch,
  canIntroduceFauna,
  computeFloraBiomassU,
  createCarryingCapacityState,
  splitFaunaLoad,
  stepCarryingCapacity,
  type CarryingCapacityState,
} from './engine/CarryingCapacity';
import {
  createInitialMicroEventState,
  resolveActiveMicroEvent,
  stepMicroEvents,
  type MicroEventState,
} from './engine/MicroEventEngine';
import {
  BACK_WALL_STYLE_META,
  UPPER_WATER_STYLE_META,
  WALL_FLORA_META,
  computeBackWallEcoModifiers,
  createDefaultStarterWallPlants,
  plantOnWallAnchor,
  resolveBackWallStyle,
  resolveUpperWaterStyle,
  sanitizeWallPlants,
  stepWallFloraGrowth,
  trimWallAnchor,
  type BackWallStyle,
  type UpperWaterStyle,
  type WallFloraSpecies,
  type WallPlantInstance,
} from './engine/LivingBackWall';
import {
  stepRareVisitorsAndLifecycle,
  type LifecycleWorldState,
} from './engine/RareVisitorsEngine';
import { GenesisController } from './genesis/GenesisController';
import { type CyclingHistoryPoint, type CyclingSnapshot, type CyclingTimeScale } from './genesis/CyclingEngine';
import { EcosystemEngine, STEP6_FLORA_CAPS, type StemSpecies } from './pixel/EcosystemEngine';
import { HD2DRenderer, type CameraPreset, type PostcardFormat, type PostcardMeta } from './pixel/HD2DRenderer';
import { WORLD_H, WORLD_W, type LightingPreset } from './pixel/palette';
import { createFaunaPortraitElement } from './pixel/HiDefFaunaSprites';
import { bakeWorld, paintMossCluster, type BakedWorld } from './pixel/WorldBaker';
import {
  cloneRecipe,
  computeRecipeChemistrySummary,
  createShowcaseRecipe,
  type BackdropMood,
  type DrainageType,
  type EnclosureType,
  type FlowLevel,
  type FocalFeature,
  type HardscapeType,
  type MicrobePioneer,
  type RecipeChemistrySummary,
  type StarterFaunaId,
  type StarterFloraId,
  type SubstrateType,
  type TankDeskStyle,
  type WaterSourceType,
} from './pixel/WorldRecipe';
import {
  MAX_SAVE_SLOTS,
  SAVE_STORAGE_KEY,
  SAVE_VERSION,
  SaveManager,
  type SaveSlotIndex,
  type SaveSlotPayload,
  type StorageLike,
} from './save/SaveManager';

type ToolMode = 'observe' | 'feed' | 'prune' | 'plant' | 'care';
type FeedType = 'pellet' | 'fly';
type PlantChoice = StemSpecies | 'fern_vine' | 'moss';

function createBridgedSaveStorage(): { storage: StorageLike; syncFromBridge: () => Promise<boolean> } {
  const cache = new Map<string, string>();
  if (platformBridge.getPlatform() === 'h5') {
    for (let i = 0; i < MAX_SAVE_SLOTS; i++) {
      const key = `${SAVE_STORAGE_KEY}_slot_${i}`;
      try {
        const val = window.localStorage.getItem(key);
        if (val) cache.set(key, val);
      } catch {
        // ignore storage access issues
      }
    }
  }

  const storage: StorageLike = {
    getItem(key: string): string | null {
      const val = cache.get(key);
      return val === undefined ? null : val;
    },
    setItem(key: string, value: string): void {
      cache.set(key, value);
      void platformBridge.writeStorage(key, value);
    },
    removeItem(key: string): void {
      cache.delete(key);
      void platformBridge.removeStorage(key);
    },
  };

  const syncFromBridge = async (): Promise<boolean> => {
    let changed = false;
    for (let i = 0; i < MAX_SAVE_SLOTS; i++) {
      const key = `${SAVE_STORAGE_KEY}_slot_${i}`;
      const res = await platformBridge.readStorage(key);
      if (res.ok && typeof res.data === 'string' && res.data.length > 0) {
        if (cache.get(key) !== res.data) {
          cache.set(key, res.data);
          changed = true;
        }
      }
    }
    return changed;
  };

  return { storage, syncFromBridge };
}

function formatRemainingTime(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m < 10 ? '0' : ''}${m}:${rem < 10 ? '0' : ''}${rem}`;
}

function bootstrap(): void {
  const hudRoot = document.getElementById('hud-root');
  const mountEl = document.getElementById('canvas-mount');
  const stageShell = document.getElementById('stage-shell');
  if (!hudRoot || !mountEl || !stageShell) return;

  void platformBridge.getSafeWindowMetrics().then((metrics) => {
    document.documentElement.style.setProperty('--safe-top', `${Math.max(8, metrics.safeTop)}px`);
    document.documentElement.style.setProperty('--capsule-right', `${Math.max(10, metrics.capsuleRight)}px`);
  });

  const audio = new AudioEngine();
  audio.setTrackGain('stream', 0.6);
  audio.setTrackGain('rain', 0.28);
  audio.setTrackGain('breeze', 0.16);
  audio.setAmbientBoost(true);
  audio.setShowcaseMusic(true);
  let audioUnlockedOnce = false;
  const detachAudioUnlock = () => {
    document.removeEventListener('pointerdown', unlockShowcaseAudio, true);
    document.removeEventListener('touchstart', unlockShowcaseAudio, true);
    document.removeEventListener('click', unlockShowcaseAudio, true);
    document.removeEventListener('keydown', unlockShowcaseAudio, true);
  };
  const unlockShowcaseAudio = () => {
    if (showcaseAwaitingEntry) return;
    audio.initOnGesture();
    if (!audioUnlockedOnce) {
      audioUnlockedOnce = true;
      audio.setTrackGain('stream', 0.6);
      audio.setTrackGain('rain', 0.28);
      audio.setTrackGain('breeze', 0.16);
      audio.setAmbientBoost(genesis.phase === 'showcase');
      audio.setShowcaseMusic(genesis.phase === 'showcase');
      audio.playWaterDrop();
      if (genesis.phase === 'showcase') {
        renderHud();
      }
    }
    if (audio.isRunning()) {
      detachAudioUnlock();
    }
  };
  document.addEventListener('pointerdown', unlockShowcaseAudio, { capture: true });
  document.addEventListener('touchstart', unlockShowcaseAudio, { capture: true, passive: true });
  document.addEventListener('click', unlockShowcaseAudio, { capture: true });
  document.addEventListener('keydown', unlockShowcaseAudio, { capture: true });
  const genesis = new GenesisController();
  const bridgedStore = createBridgedSaveStorage();
  const saveManager = new SaveManager(bridgedStore.storage);

  const showcaseRecipe = createShowcaseRecipe();
  let world: BakedWorld = bakeWorld(showcaseRecipe, 'complete', 1, 1);
  let mossMidCtx = world.mossCanvasMid.getContext('2d');
  let mossFrontCtx = world.mossCanvasFront.getContext('2d');

  const createEcoCallbacks = () => ({
    onWaterDrop: () => audio.playWaterDrop(),
    onSnip: () => audio.playSnip(),
    onTongueSnap: () => audio.playTongueSnap(),
    onTrapSnap: () => audio.playTrapSnap(),
    onScrub: () => audio.playScrub(),
    onPlantSilt: () => audio.playPlantSilt(),
    onMossTap: () => audio.playMossTap(),
    onFrogCroak: () => audio.playFrogCroak(),
    resolveSurfaceY: (wx: number, hintY: number) => world.surfaceYAt(wx, hintY),
    resolveSurfacePoint: (wx: number, hintY: number, radius?: number) => world.surfacePointNear(wx, hintY, radius),
    resolveUndersidePoint: (wx: number, hintY: number, radius?: number) => world.undersidePointNear(wx, hintY, radius),
    getWaterfallX: () => world.waterfallX,
    onPaintMoss: (wx: number, wy: number, layer: 1 | 2) => {
      const ctx = layer === 2 ? mossFrontCtx : mossMidCtx;
      if (!ctx) return false;
      return paintMossCluster(ctx, world.surfaceTopMask, wx, wy, layer, 6, Math.random, world.waterY);
    },
  });

  let eco = new EcosystemEngine(world.sandProfile, world.surfaceTopMask, createEcoCallbacks(), {
    recipe: showcaseRecipe,
    showcaseMaximal: true,
  });

  const renderer = new HD2DRenderer(mountEl, world, eco);
  renderer.setViewportMode('showcase');

  const toast = document.createElement('div');
  toast.className = 'toast-banner';
  stageShell.appendChild(toast);
  let toastTimer: number | null = null;
  const positionNotificationPill = (el: HTMLElement) => {
    el.style.top = 'auto';
    el.style.bottom =
      genesis.phase === 'genesis'
        ? 'calc(44% + 10px)'
        : 'calc(var(--safe-bottom) + 148px)';
  };
  const showToast = (msg: string) => {
    impactCard.classList.remove('show');
    if (impactTimer) {
      window.clearTimeout(impactTimer);
      impactTimer = null;
    }
    positionNotificationPill(toast);
    toast.textContent = msg;
    toast.classList.add('show');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2200);
  };

  const impactCard = document.createElement('div');
  impactCard.className = 'impact-card';
  stageShell.appendChild(impactCard);
  let impactTimer: number | null = null;
  const showImpactCard = (
    label: string,
    prevChem: RecipeChemistrySummary,
    nextChem: RecipeChemistrySummary
  ) => {
    toast.classList.remove('show');
    if (toastTimer) {
      window.clearTimeout(toastTimer);
      toastTimer = null;
    }
    const diffs: string[] = [];
    const bioDiff = Math.round((nextChem.bioBonus - prevChem.bioBonus) * 100);
    if (bioDiff !== 0) diffs.push(`bioBonus ${bioDiff > 0 ? '+' : ''}${bioDiff}%`);
    const phDiff = Math.round((nextChem.targetPh - prevChem.targetPh) * 10) / 10;
    if (Math.abs(phDiff) >= 0.05) diffs.push(phDiff > 0 ? '清冽微碱' : '温和偏酸');
    const humDiff = nextChem.baseHumidity - prevChem.baseHumidity;
    if (humDiff !== 0) diffs.push(`humid ${humDiff > 0 ? '+' : ''}${humDiff}%`);
    const moldDiff = Math.round((nextChem.moldRisk - prevChem.moldRisk) * 100);
    if (moldDiff < 0) diffs.push('更透气');
    else if (moldDiff > 0) diffs.push('高湿环境');
    const tanDiff = Math.round((nextChem.tanninStrength - prevChem.tanninStrength) * 100);
    if (tanDiff !== 0) diffs.push(tanDiff > 0 ? '温润茶色' : 'clarity 清澈');
    const o2Diff = Math.round((nextChem.oxygenIndex - prevChem.oxygenIndex) * 100);
    if (o2Diff !== 0) diffs.push('水流含氧调整');
    const cleanLabel = label.replace(/^✓\s*/, '');
    let msg = `${cleanLabel} · 画面与氛围已实时更新`;
    if (nextChem.thinDrainageCount > 0 && genesis.stepIndex === 2) {
      msg = `${cleanLabel} · 缸底还差 ${nextChem.thinDrainageCount} 处垫高，用手指划动就能补齐`;
    } else if (diffs.length > 0) {
      msg = `${cleanLabel} · ${formatRecipeBenefitPlain(diffs.join(' '))}`;
    }
    positionNotificationPill(impactCard);
    impactCard.textContent = msg;
    impactCard.classList.add('show');
    if (impactTimer) window.clearTimeout(impactTimer);
    impactTimer = window.setTimeout(() => impactCard.classList.remove('show'), 2600);
  };

  let toolMode: ToolMode = 'observe';
  let feedType: FeedType = 'pellet';
  let plantChoice: PlantChoice = 'rotala';
  let lighting: LightingPreset = 'day';
  let step7TrialLight: LightingPreset | null = null;
  let camPreset: CameraPreset = 'standard';
  let pureObserve = false;
  let postcardDataUrl: string | null = null;
  let postcardType: PostcardFormat = 'panorama';
  let worldMenuOpen = false;
  let audioModalOpen = false;
  let wondersModalOpen = false;
  let eqModalOpen = false;
  let ccModalOpen = false;
  let lastGardenTool: 'prune' | 'plant' = 'prune';
  let prevCamPresetBeforeCc: CameraPreset | null = null;
  let camPresetChangedInCc = false;
  let wondersTab: 'wonders' | 'bios' | 'flora' | 'chronicle' = 'wonders';
  let ecoLensMode: EcoLensMode = 'off';
  let lastActiveEcoLensMode: Exclude<EcoLensMode, 'off'> = 'nitrogen';
  let prevCamPresetBeforeLens: CameraPreset | null = null;

  const setIconLabel = (el: HTMLElement, icon: IosIconName, label?: string, size = 15) => {
    el.innerHTML = '';
    const iconEl = createIosIconElement(icon, size);
    if (iconEl) el.appendChild(iconEl);
    if (label) {
      const span = document.createElement('span');
      span.className = 'btn-lbl';
      span.textContent = label;
      el.appendChild(span);
    }
  };

  const addSheetGrabberAndDismiss = (
    backdrop: HTMLElement,
    card: HTMLElement,
    onDismiss: () => void
  ) => {
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) onDismiss();
    });
    const grabber = document.createElement('div');
    grabber.className = 'ios-grabber';
    card.appendChild(grabber);
  };
  let showShowcaseSkip = false;
  let showcaseAwaitingEntry = true;
  let activeSaveSlot: SaveSlotIndex = 0;
  let simDay = 1;
  let lastChronicleDay = 0;
  let worldCreatedAt = Date.now();
  let selectedSleepMin = 0;
  let sleepCountdownEl: HTMLElement | null = null;
  let wondersUnlocked: string[] = [];
  let mutationsUnlocked: string[] = [];
  let heroBios: HeroRecord[] = [];
  let cuttingsBasket: Record<string, number> = {};
  let chronicleEntries: DailyChronicleEntry[] = [];
  let currentWeather: RainforestWeather = 'morning_mist';
  let waterTempC = 24.0;
  let eqController = new EquipmentController({ ambientTempC: 22 });
  let lifecycleState: LifecycleWorldState = {
    glassFrog: { visible: false, x: 46, y: 122, heartbeatPhase: 0 },
    bromeliadTadpoles: [],
    isNight: false,
    humidityPct: 78,
    clarityPct: 92,
    ph: 6.5,
    bromeliadWater: 0.5,
    adultFrogsCount: 2,
    isopodCount: 3,
    nh3: 0.02,
    doMgL: 7.8,
    sanctuaryLock: true,
    toxicityStressSec: 0,
    lastSpawnDay: 0,
    nextTadpoleId: 1,
  };
  let sanctuaryLock = true; // Gentle default for first-time players; toggle off for Real Ecology challenge
  let microCrises: MicroClimateCrises = {
    whiteMold: 0,
    greenWater: 0,
    duckweedCover: 0.12,
    planaria: 0,
  };
  let lastSweetSpotScore = 92;
  let sweetSpotStreakDays = 0;
  let hadSevereCrisis = false;
  let playMossStrokes = 0;
  let playMossTended = false;
  let playElapsedSec = 0;
  let lastWonderUnlockDay = 0;
  let unseenWondersCount = 0;
  let lastPlayWaterChangeAt = 0;
  let carryingState: CarryingCapacityState = createCarryingCapacityState();
  let microEventState: MicroEventState = createInitialMicroEventState(3.5);
  let wallPlants: WallPlantInstance[] = createDefaultStarterWallPlants(world.wallAnchors);
  let wallPlantingMode = false;
  let selectedWallFlora: WallFloraSpecies | 'trim' = 'wall_fern';
  renderer.setWallPlants(wallPlants);

  const rebuildBackWallLive = (nextStyle?: BackWallStyle, nextWater?: UpperWaterStyle): void => {
    const prevMidMoss = world.mossCanvasMid;
    const prevFrontMoss = world.mossCanvasFront;
    if (nextStyle) {
      world.recipe.backWallStyle = nextStyle;
      genesis.recipe.backWallStyle = nextStyle;
    }
    if (nextWater) {
      world.recipe.upperWaterStyle = nextWater;
      genesis.recipe.upperWaterStyle = nextWater;
    }
    world = bakeWorld(world.recipe, 'complete', 1, 1);
    mossMidCtx = world.mossCanvasMid.getContext('2d');
    mossFrontCtx = world.mossCanvasFront.getContext('2d');
    if (mossMidCtx && mossFrontCtx) {
      mossMidCtx.drawImage(prevMidMoss, 0, 0);
      mossFrontCtx.drawImage(prevFrontMoss, 0, 0);
    }
    wallPlants = sanitizeWallPlants(wallPlants, world.wallAnchors);
    renderer.setWorldAndEco(world, eco);
    renderer.setWallPlants(wallPlants);
    renderer.setWallPlantingMode(wallPlantingMode);
    if (genesis.phase === 'play') {
      persistPlaySlot(activeSaveSlot, true);
    }
  };

  const mergeGlobalWonders = (localList: readonly string[]): string[] => {
    const globalList = saveManager.getGlobalWondersCaptured();
    const merged: string[] = [];
    for (let i = 0; i < globalList.length; i++) {
      if (merged.indexOf(globalList[i]) === -1) merged.push(globalList[i]);
    }
    for (let i = 0; i < localList.length; i++) {
      if (merged.indexOf(localList[i]) === -1) merged.push(localList[i]);
    }
    return merged;
  };
  let microDramaState: MicroDramaState = createInitialDramaState(16);
  let cutsceneState: CutsceneDirectorState = createCutsceneDirectorState();
  let signatureActionState: SignatureActionState = createSignatureActionState();
  let activeCutsceneDomId: number | null = null;
  let activeCutsceneSubtitleEl: HTMLElement | null = null;
  let pendingOfflineReportForNote: OfflineDigestReport | null = null;
  let activeOfflineNoteEl: HTMLElement | null = null;
  let activeOfflineNoteTimer: number | null = null;

  const clearCutsceneSubtitleDom = () => {
    if (activeCutsceneSubtitleEl) {
      activeCutsceneSubtitleEl.remove();
      activeCutsceneSubtitleEl = null;
    }
    activeCutsceneDomId = null;
  };

  const dismissOfflineNoteStrip = () => {
    if (activeOfflineNoteTimer !== null) {
      window.clearTimeout(activeOfflineNoteTimer);
      activeOfflineNoteTimer = null;
    }
    if (activeOfflineNoteEl) {
      activeOfflineNoteEl.remove();
      activeOfflineNoteEl = null;
    }
  };

  const showOfflineNoteStrip = (report: OfflineDigestReport) => {
    dismissOfflineNoteStrip();
    const strip = createOfflineNoteStrip(report, dismissOfflineNoteStrip);
    if (!strip) return;
    strip.style.pointerEvents = 'auto';
    stageShell.appendChild(strip);
    activeOfflineNoteEl = strip;
    activeOfflineNoteTimer = window.setTimeout(dismissOfflineNoteStrip, 6000);
  };

  const triggerCutscene = (req: CutsceneRequest) => {
    cutsceneState = enqueueCutscene(cutsceneState, req);
  };

  const skipCurrentCutsceneIfAny = (): boolean => {
    if (!cutsceneState.active) return false;
    const res = skipActiveCutscene(cutsceneState);
    cutsceneState = res.nextState;
    clearCutsceneSubtitleDom();
    renderer.setActiveCutscene(cutsceneState.active);
    if (res.skippedKind === 'offline_timelapse' && pendingOfflineReportForNote) {
      showOfflineNoteStrip(pendingOfflineReportForNote);
      pendingOfflineReportForNote = null;
    }
    return true;
  };

  const pickWonderFocusSpecies = (wonderId: string): string | undefined => {
    if (wonderId === 'W01' || wonderId === 'W05' || wonderId === 'W13') return 'cobalt_dart';
    if (wonderId === 'W02' || wonderId === 'W12') return 'morpho';
    if (wonderId === 'W03') return 'cherry_shrimp';
    if (wonderId === 'W04') return 'isopod';
    if (wonderId === 'W06' || wonderId === 'W08' || wonderId === 'W15') return 'bromeliad';
    if (wonderId === 'W09') return 'ember_tetra';
    if (wonderId === 'W10' || wonderId === 'W16') return 'rotala';
    if (wonderId === 'W11' || wonderId === 'W14') return 'glass_frog';
    if (wonderId === 'W17') return 'vampire_crab';
    return undefined;
  };

  const collectPresentSpecies = (): string[] => {
    const out: string[] = [];
    const pushUnique = (id: string) => {
      if (id && out.indexOf(id) === -1) out.push(id);
    };
    for (const f of eco.frogs) {
      pushUnique(f.species === 'golden' ? 'golden_dart' : 'cobalt_dart');
    }
    if (eco.shrimps.length > 0) pushUnique('cherry_shrimp');
    if (eco.snails.length > 0) pushUnique('mystery_snail');
    if (eco.morpho) pushUnique('morpho');
    if (eco.tetras.length > 0) pushUnique('ember_tetra');
    if (eco.isopods.length > 0) pushUnique('isopod');
    for (const c of eco.amphibiousCritters) {
      pushUnique(c.species);
    }
    return out;
  };

  const countBabyFroglets = (): number => {
    let n = 0;
    for (const b of heroBios) {
      if ((b.species === 'cobalt_dart' || b.species === 'golden_dart') && b.gen >= 1) n += 1;
    }
    return n;
  };
  let activeStep6Seedling: StarterFloraId | null = null;
  let starterChecklist: StarterChecklistState = createStarterChecklistState();
  let activeInspectCard: {
    targetId: string;
    title: string;
    subtitle: string;
    badge?: string;
    careTip: string;
    heroUid?: string;
    isMutated?: boolean;
    mutationTag?: string;
  } | null = null;

  const normalizePortraitSpeciesId = (id: string): string => {
    if (id === 'ember_tetra') return 'neon_tetra';
    if (id === 'isopod') return 'rubber_isopod';
    if (id === 'cobalt_frog') return 'cobalt_dart';
    if (id === 'golden_frog') return 'golden_dart';
    return id;
  };

  const fireSignatureAction = (speciesId: string, showCaptionToast = true): string | null => {
    const canonical = normalizeSignatureSpecies(speciesId);
    if (!canonical) return null;
    let isSleeping = false;
    if (canonical === 'cobalt_dart' || canonical === 'golden_dart') {
      const targetKey = canonical === 'cobalt_dart' ? 'cobalt' : 'golden';
      const matchedFrog = eco.frogs.find((f) => f.species === targetKey);
      isSleeping = Boolean(matchedFrog && matchedFrog.state === 'sleep');
    }
    let isUnderwater = false;
    if (canonical === 'fire_newt') {
      const newt = eco.amphibiousCritters.find((c) => c.species === 'fire_newt');
      isUnderwater = Boolean(newt && (newt.state === 'swim' || newt.state === 'dive_in' || newt.y >= world.waterY - 2));
    }
    const res = triggerSignatureAction(signatureActionState, canonical, eco.elapsed, {
      isSleeping,
      isUnderwater,
    });
    signatureActionState = res.nextState;
    renderer.setSignatureActionState(signatureActionState);
    if (res.triggered && res.action) {
      const cue = computeSignaturePose(res.action, eco.elapsed).audioCue;
      if (cue === 'croak') {
        audio.playFrogCroak();
      } else if (cue === 'drop') {
        audio.playWaterDrop();
      } else if (cue === 'chime') {
        audio.playMossTap();
      }
      if (showCaptionToast && res.caption && !cutsceneState.active) {
        showToast(`✨ ${res.caption}`);
      }
      return res.caption;
    }
    return null;
  };

  let locateTrackActive = false;

  const dismissInspectAndReturnCamera = (): void => {
    activeInspectCard = null;
    renderer.clearInspectFocus();
    renderer.cancelMacroTrack();
    if (locateTrackActive) {
      locateTrackActive = false;
      camPreset = 'standard';
      renderer.setOverviewDockBottom(false);
      renderer.setCameraPreset('standard');
    }
  };

  const triggerLocateTrack = (speciesId: string, labelCn?: string): void => {
    wondersModalOpen = false;
    ccModalOpen = false;
    worldMenuOpen = false;
    audioModalOpen = false;
    eqModalOpen = false;
    renderer.setOverviewDockBottom(false);
    const ok = renderer.setMacroTrackTarget(speciesId, 3.2);
    if (ok) {
      locateTrackActive = true;
      camPreset = 'macro';
      toolMode = 'observe';
      const sigCaption = fireSignatureAction(speciesId, false);
      if (!cutsceneState.active) {
        showToast(sigCaption ? `🎯 ${sigCaption}` : `🎯 已微距锁定「${labelCn || translateSpeciesName(speciesId)}」`);
      }
    } else if (!cutsceneState.active) {
      showToast(`当前缸内暂未找到「${labelCn || translateSpeciesName(speciesId)}」活体坐标`);
    }
    renderHud();
  };

  const getPlainPlayStatus = () => {
    const clean = eco.getAverageAlgaeAndFog();
    const clarityPct = Math.round(Math.max(0, 1 - eco.waterBloom * 0.5 - microCrises.greenWater * 0.6) * 100);
    const plain = translateMetricsToPlainStatus({
      algaePct: clean.algaePct,
      fogPct: clean.fogPct,
      waterBloom: eco.waterBloom,
      greenWater: microCrises.greenWater,
      clarityPct,
      humidityPct: eco.humidityPct,
      dissolvedO2: eco.dissolvedO2,
      tempC: waterTempC,
      nh3: eco.ammoniaLevel,
      nitrite: eco.nitriteLevel,
    });
    const subline = formatCompactPlaySubline({
      simDay,
      tempC: waterTempC,
      clarityShort: plain.waterClarityText,
      humidityPct: eco.humidityPct,
    });
    return { clean, clarityPct, plain, subline };
  };

  const openControlCenter = () => {
    worldMenuOpen = false;
    audioModalOpen = false;
    wondersModalOpen = false;
    eqModalOpen = false;
    const preCam = isDashboardEcoLensMode(ecoLensMode) && prevCamPresetBeforeLens ? prevCamPresetBeforeLens : camPreset;
    if (isDashboardEcoLensMode(ecoLensMode)) {
      ecoLensMode = 'off';
      renderer.setEcoLens('off', null);
      prevCamPresetBeforeLens = null;
    }
    if (!ccModalOpen) {
      prevCamPresetBeforeCc = preCam;
      camPresetChangedInCc = false;
      ccModalOpen = true;
      camPreset = 'overview';
      renderer.setOverviewDockBottom(true);
      renderer.setCameraPreset('overview');
    }
    renderHud();
  };

  const closeControlCenter = (restoreCamera = true) => {
    if (!ccModalOpen) return;
    ccModalOpen = false;
    renderer.setOverviewDockBottom(false);
    if (restoreCamera && !camPresetChangedInCc && prevCamPresetBeforeCc !== null) {
      camPreset = prevCamPresetBeforeCc;
      renderer.setCameraPreset(camPreset);
    }
    prevCamPresetBeforeCc = null;
    camPresetChangedInCc = false;
    renderHud();
  };

  const recordStarter = (action: StarterAction) => {
    const prevEval = evaluateStarterChecklist(starterChecklist);
    if (!prevEval.shouldShow && action !== 'dismiss') return;
    const next = markStarterAction(starterChecklist, action);
    if (next === starterChecklist) return;
    const changed =
      next.tappedCritter !== starterChecklist.tappedCritter ||
      next.fedOnce !== starterChecklist.fedOnce ||
      next.mistedOnce !== starterChecklist.mistedOnce ||
      next.dismissed !== starterChecklist.dismissed;
    if (!changed) return;
    starterChecklist = next;
    const nextEval = evaluateStarterChecklist(starterChecklist);
    if (nextEval.graduationToast) {
      showToast(nextEval.graduationToast);
    }
    renderHud();
  };
  let latestMicroWarnings: string[] = [];
  let lastWarningToastAt = 0;
  let microEvalAccum = 0;

  // Persistent showcase DOM handles updated smoothly in RAF
  let showcaseActCaptionEl: HTMLElement | null = null;
  let showcaseTitleEl: HTMLElement | null = null;
  let showcaseTaglineEl: HTMLElement | null = null;
  let showcaseCtaEl: HTMLElement | null = null;
  let showcaseTimerEl: HTMLElement | null = null;

  const getSortedNonEmptySlots = () =>
    saveManager
      .listSlots()
      .filter((s) => !s.isEmpty)
      .sort((a, b) => b.lastVisitAt - a.lastVisitAt);

  const renderWorldSlotsModal = (context: 'play' | 'showcase' | 'genesis') => {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop hud-interactive';
    const card = document.createElement('div');
    card.className = 'postcard-card world-drawer-card';
    addSheetGrabberAndDismiss(backdrop, card, () => {
      worldMenuOpen = false;
      renderHud();
    });

    const mTitle = document.createElement('div');
    mTitle.className = 'genesis-step-title';
    mTitle.textContent = '生态缸多槽存档 · 造物主世界';
    card.appendChild(mTitle);

    const slotsWrap = document.createElement('div');
    slotsWrap.className = 'save-slots-list';
    const slots = saveManager.listSlots();
    for (const sl of slots) {
      const row = document.createElement('div');
      row.className = `save-slot-row${context === 'play' && sl.slotIndex === activeSaveSlot && !sl.isEmpty ? ' current' : ''}`;

      const meta = document.createElement('div');
      meta.className = 'save-slot-meta';
      const sName = document.createElement('div');
      sName.className = 'save-slot-name';
      sName.textContent = sl.isEmpty ? `槽位 #${sl.slotIndex + 1} · 空` : `#${sl.slotIndex + 1} ${sl.name}`;
      const sSub = document.createElement('div');
      sSub.className = 'save-slot-sub';
      sSub.textContent = sl.isEmpty
        ? '尚未写入生态世界进度'
        : `第 ${Math.floor(sl.simDay)} 日 · 健康 ${sl.healthScore} · ${(sl.byteSize / 1024).toFixed(1)} KB`;
      meta.appendChild(sName);
      meta.appendChild(sSub);

      const btns = document.createElement('div');
      btns.className = 'save-slot-btns';
      if (context === 'play') {
        const saveSlotBtn = document.createElement('button');
        saveSlotBtn.id = `btn-slot-save-${sl.slotIndex}`;
        saveSlotBtn.className = 'opt-pill active';
        saveSlotBtn.textContent = sl.isEmpty ? '存入' : '覆盖';
        saveSlotBtn.addEventListener('click', () => {
          persistPlaySlot(sl.slotIndex);
          renderHud();
        });
        btns.appendChild(saveSlotBtn);
      }

      if (!sl.isEmpty) {
        const loadSlotBtn = document.createElement('button');
        loadSlotBtn.id = `btn-slot-load-${sl.slotIndex}`;
        loadSlotBtn.className = context === 'play' ? 'opt-pill' : 'opt-pill active';
        loadSlotBtn.textContent = '读取';
        loadSlotBtn.addEventListener('click', () => {
          audio.initOnGesture();
          worldMenuOpen = false;
          loadPlaySlot(sl.slotIndex);
        });

        const delSlotBtn = document.createElement('button');
        delSlotBtn.id = `btn-slot-del-${sl.slotIndex}`;
        delSlotBtn.className = 'opt-pill';
        delSlotBtn.textContent = '删';
        delSlotBtn.addEventListener('click', () => {
          saveManager.deleteSlot(sl.slotIndex);
          showToast(`已清空存档槽位 #${sl.slotIndex + 1}`);
          renderHud();
        });
        btns.appendChild(loadSlotBtn);
        btns.appendChild(delSlotBtn);
      }

      row.appendChild(meta);
      row.appendChild(btns);
      slotsWrap.appendChild(row);
    }
    card.appendChild(slotsWrap);

    if (context === 'play' || context === 'showcase') {
      const newWorldBtn = document.createElement('button');
      newWorldBtn.className = 'pill-btn primary-glow';
      newWorldBtn.textContent = '🫧 从空缸开启 7 步新建世界';
      newWorldBtn.addEventListener('click', () => {
        audio.initOnGesture();
        worldMenuOpen = false;
        genesis.beginTransitionToGenesis();
        renderHud();
      });
      card.appendChild(newWorldBtn);
    }

    if (context === 'play') {
      const replayBtn = document.createElement('button');
      replayBtn.className = 'pill-btn';
      replayBtn.textContent = '🎞 回到《幽林秘瀑 · 第 42 日》示范缸序幕';
      replayBtn.addEventListener('click', () => {
        swapToShowcaseWorld();
      });
      card.appendChild(replayBtn);
    }

    const closeBtn = document.createElement('button');
    closeBtn.className = 'pill-btn';
    closeBtn.textContent = context === 'play' ? '返回当前世界' : '返回';
    closeBtn.addEventListener('click', () => {
      worldMenuOpen = false;
      renderHud();
    });
    card.appendChild(closeBtn);
    backdrop.appendChild(card);
    hudRoot.appendChild(backdrop);
  };
  let timelapseBannerEl: HTMLElement | null = null;
  let lastTimelapseDoneRendered = false;
  let cyclingChartCanvas: HTMLCanvasElement | null = null;
  let cyclingMetricNh3El: HTMLElement | null = null;
  let cyclingMetricNo2El: HTMLElement | null = null;
  let cyclingMetricNo3El: HTMLElement | null = null;
  let cyclingMetricO2PhEl: HTMLElement | null = null;
  let cyclingTipEl: HTMLElement | null = null;
  let cyclingAlertEl: HTMLElement | null = null;
  let cyclingBtnNitrifierEl: HTMLButtonElement | null = null;
  let cyclingBtnWaterChangeEl: HTMLButtonElement | null = null;
  let cyclingBtnCleanupEl: HTMLButtonElement | null = null;
  let cyclingCausalEl: HTMLElement | null = null;
  let cyclingLaunchBtnEl: HTMLButtonElement | null = null;
  let cyclingHudAccum = 0;

  const drawNitrogenSparkline = (canvas: HTMLCanvasElement, history: CyclingHistoryPoint[]): void => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(5, 13, 11, 0.94)';
    ctx.fillRect(0, 0, w, h);

    // Safe water threshold guide line (~0.2 ppm)
    const safeY = Math.round(h - 6 - (0.2 / 2.2) * (h - 14));
    ctx.strokeStyle = 'rgba(110, 245, 213, 0.22)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(4, safeY);
    ctx.lineTo(w - 4, safeY);
    ctx.stroke();
    ctx.setLineDash([]);

    const plotLine = (pick: (p: CyclingHistoryPoint) => number, color: string) => {
      if (history.length === 0) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < history.length; i++) {
        const pt = history[i];
        const x = 5 + Math.min(1, Math.max(0, (pt.day - 1) / 13)) * (w - 10);
        const y = h - 5 - Math.min(1, Math.max(0, pick(pt))) * (h - 14);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      const last = history[history.length - 1];
      const lx = 5 + Math.min(1, Math.max(0, (last.day - 1) / 13)) * (w - 10);
      const ly = h - 5 - Math.min(1, Math.max(0, pick(last))) * (h - 14);
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(lx) - 1, Math.round(ly) - 1, 3, 3);
    };

    plotLine((p) => p.nitrate / 28, '#6ef5d5');
    plotLine((p) => p.ammonia / 2.2, '#f5cf5b');
    plotLine((p) => p.nitrite / 2.2, '#ff6f8e');

    ctx.font = '8px sans-serif';
    ctx.fillStyle = '#f5cf5b';
    ctx.fillText('NH₃', 5, 9);
    ctx.fillStyle = '#ff6f8e';
    ctx.fillText('NO₂', 28, 9);
    ctx.fillStyle = '#6ef5d5';
    ctx.fillText('NO₃', 52, 9);
  };

  const updateCyclingTelemetryDom = (snap: CyclingSnapshot): void => {
    if (timelapseBannerEl) timelapseBannerEl.textContent = snap.statusHeadline;
    if (cyclingChartCanvas) drawNitrogenSparkline(cyclingChartCanvas, snap.history);

    if (cyclingMetricNh3El) {
      cyclingMetricNh3El.textContent = `NH₃ ${snap.ammonia.toFixed(2)}`;
      cyclingMetricNh3El.className = `metric-pill ${snap.ammonia <= 0.16 ? 'safe' : snap.ammonia <= 0.5 ? 'warn' : 'danger'}`;
    }
    if (cyclingMetricNo2El) {
      cyclingMetricNo2El.textContent = `NO₂⁻ ${snap.nitrite.toFixed(2)}`;
      cyclingMetricNo2El.className = `metric-pill ${snap.nitrite <= 0.18 ? 'safe' : snap.nitrite <= 0.5 ? 'warn' : 'danger'}`;
    }
    if (cyclingMetricNo3El) {
      cyclingMetricNo3El.textContent = `NO₃⁻ ${snap.nitrate.toFixed(1)}`;
      cyclingMetricNo3El.className = `metric-pill ${snap.nitrate <= 25 ? 'safe' : 'warn'}`;
    }
    if (cyclingMetricO2PhEl) {
      cyclingMetricO2PhEl.textContent = `O₂ ${snap.dissolvedO2.toFixed(1)} · pH ${snap.ph.toFixed(1)}`;
      cyclingMetricO2PhEl.className = `metric-pill ${snap.dissolvedO2 >= 6.8 ? 'safe' : 'warn'}`;
    }

    if (cyclingTipEl) cyclingTipEl.textContent = snap.mentorTip;
    if (cyclingAlertEl) {
      if (snap.prematureWarning) {
        cyclingAlertEl.textContent = snap.prematureWarning;
        cyclingAlertEl.style.display = 'block';
      } else {
        cyclingAlertEl.style.display = 'none';
      }
    }

    if (cyclingBtnNitrifierEl) {
      cyclingBtnNitrifierEl.textContent =
        snap.nitrifierCooldown > 0.1 ? `🧪 扩散 (${snap.nitrifierCooldown.toFixed(0)}s)` : '🧪 滴硝化菌';
    }
    if (cyclingBtnWaterChangeEl) {
      cyclingBtnWaterChangeEl.textContent =
        snap.waterChangeCooldown > 0.1 ? `💧 缓冲 (${snap.waterChangeCooldown.toFixed(0)}s)` : '💧 换水25%';
    }
    if (cyclingBtnCleanupEl) {
      cyclingBtnCleanupEl.className = `opt-pill${snap.cleanupCrewDeployed ? ' active' : ''}`;
      cyclingBtnCleanupEl.textContent = snap.cleanupCrewDeployed ? '✓ 🦐 虾螺巡检中' : '🦐 先遣虾螺';
    }
    if (cyclingLaunchBtnEl) {
      cyclingLaunchBtnEl.textContent = snap.isCycled ? '✨ 水清气稳 · 开启造物主纪元' : '⚠️ 提前强行开缸';
      cyclingLaunchBtnEl.className = `pill-btn ${snap.isCycled ? 'primary-glow' : ''}`;
    }
    if (cyclingCausalEl) {
      if (snap.causalNotes.length === 0) {
        cyclingCausalEl.style.display = 'none';
      } else {
        cyclingCausalEl.style.display = 'flex';
        cyclingCausalEl.innerHTML = '';
        const cTitle = document.createElement('div');
        cTitle.className = 'causal-review-title';
        cTitle.textContent = '📋 创世因果回顾';
        cyclingCausalEl.appendChild(cTitle);
        for (const note of snap.causalNotes) {
          const item = document.createElement('div');
          item.className = 'causal-review-item';
          item.textContent = note;
          cyclingCausalEl.appendChild(item);
        }
      }
    }
  };

  const swapToShowcaseWorld = () => {
    const sc = createShowcaseRecipe();
    world = bakeWorld(sc, 'complete', 1, 1);
    mossMidCtx = world.mossCanvasMid.getContext('2d');
    mossFrontCtx = world.mossCanvasFront.getContext('2d');
    eco = new EcosystemEngine(world.sandProfile, world.surfaceTopMask, createEcoCallbacks(), {
      recipe: sc,
      showcaseMaximal: true,
    });
    renderer.setWorldAndEco(world, eco);
    signatureActionState = createSignatureActionState();
    renderer.setSignatureActionState(null);
    renderer.setViewportMode('showcase');
    renderer.setGenesisOverlay(null);
    genesis.startShowcase();
    showShowcaseSkip = false;
    worldMenuOpen = false;
    audio.setAmbientBoost(true);
    audio.setShowcaseMusic(true);
    renderHud();
  };

  const swapToEmptyGenesisTank = () => {
    world = bakeWorld(genesis.recipe, 'empty', 0.08, 0.08);
    mossMidCtx = world.mossCanvasMid.getContext('2d');
    mossFrontCtx = world.mossCanvasFront.getContext('2d');
    eco = new EcosystemEngine(world.sandProfile, world.surfaceTopMask, createEcoCallbacks(), {
      recipe: genesis.recipe,
      emptyFlora: true,
      emptyFauna: true,
    });
    renderer.setWorldAndEco(world, eco);
    renderer.setViewportMode('genesis');
    renderer.setCameraPreset('overview');
    lastTimelapseDoneRendered = false;
    step7TrialLight = null;
    activeStep6Seedling = null;
    audio.setAmbientBoost(false);
    audio.setShowcaseMusic(false);
    audio.playGlassTap();
  };

  const rebakeGenesisWorld = (preserveMoss = false) => {
    const prevMidMoss = world.mossCanvasMid;
    const prevFrontMoss = world.mossCanvasFront;
    const prevWaterY = world.waterY;
    const stage = genesis.getBuildStage();

    world = bakeWorld(genesis.recipe, stage, genesis.drainageFill, genesis.substrateFill);
    mossMidCtx = world.mossCanvasMid.getContext('2d');
    mossFrontCtx = world.mossCanvasFront.getContext('2d');
    if (preserveMoss && mossMidCtx && mossFrontCtx) {
      mossMidCtx.drawImage(prevMidMoss, 0, 0);
      mossFrontCtx.drawImage(prevFrontMoss, 0, 0);
    }

    if (prevWaterY !== world.waterY || stage === 'flora') {
      const wantEmptyFlora = stage !== 'flora' && stage !== 'complete';
      const hasExistingStep6Flora =
        stage === 'flora' &&
        (eco.hasDendrobium ||
          eco.hasBromeliad ||
          eco.pitcherPlants.length > 0 ||
          eco.monsteraLeaves.length > 0 ||
          eco.flytraps.length > 0 ||
          eco.stems.length > 0);
      const prevFloraSnap = hasExistingStep6Flora ? eco.snapshotFloraLayout() : null;
      eco = new EcosystemEngine(world.sandProfile, world.surfaceTopMask, createEcoCallbacks(), {
        recipe: genesis.recipe,
        emptyFlora: wantEmptyFlora,
        emptyFauna: true,
      });
      if (!wantEmptyFlora) {
        eco.applyStarterFlora(
          genesis.recipe.starterFlora,
          false,
          genesis.recipe.microbePioneers.indexOf('biolum_spore') !== -1
        );
        if (prevFloraSnap) {
          eco.restoreFloraLayout(prevFloraSnap);
        }
      }
    } else {
      eco.sandProfile.set(world.sandProfile);
      eco.surfaceTopMask.set(world.surfaceTopMask);
      const chemNow = computeRecipeChemistrySummary(genesis.recipe);
      eco.drainageProfile = (genesis.recipe.drainageProfile ?? new Array(16).fill(1)).slice(0, 16);
      eco.baseHumidity = chemNow.baseHumidity;
      eco.humidityPct = chemNow.baseHumidity;
      eco.algaeRisk = chemNow.algaeRisk;
      eco.moldRisk = chemNow.moldRisk;
      eco.hasSpringtail = genesis.recipe.microbePioneers.indexOf('springtail') !== -1;
      eco.waterSource = genesis.recipe.waterSource;
      eco.focalFeature = genesis.recipe.focalFeature;
      eco.waterTannin = chemNow.tanninStrength * 0.4;
      if (stage === 'complete' && eco.stems.length === 0) {
        eco.applyStarterFlora(
          genesis.recipe.starterFlora,
          false,
          genesis.recipe.microbePioneers.indexOf('biolum_spore') !== -1
        );
      }
    }
    if (genesis.stepIndex === 7) {
      eco.applyStarterFauna(
        genesis.cycledFaunaUnlocked,
        false,
        genesis.recipe.microbePioneers.indexOf('biolum_spore') !== -1
      );
    }
    renderer.setWorldAndEco(world, eco);
  };

  const MUTATION_LABELS: Record<string, string> = {
    shrimp_goldback: '✨ 鎏金背脊虾 (F2)',
    rotala_crimson: '🌺 血焰红宫廷 (F2)',
    frog_starlight: '🌟 星斑幽光蛙 (F2)',
  };

  const buildEcoLensSnapshot = (): EcoLensSnapshot => {
    const anaerobicXs: number[] = [];
    const dp = world.recipe.drainageProfile ?? [];
    for (let i = 0; i < dp.length; i++) {
      if (dp[i] < 0.42) anaerobicXs.push(Math.round(i * 40 + 20));
    }
    const shelters: Array<{ x: number; y: number; label: string }> = [];
    if (eco.hasBromeliad) {
      shelters.push({ x: Math.round(eco.bromeliadPos.x), y: Math.round(eco.bromeliadPos.y), label: '凤梨浴池' });
    }
    for (let i = 0; i < eco.frogPerches.length; i++) {
      const p = eco.frogPerches[i];
      if (p.isShelter) {
        shelters.push({ x: Math.round(p.x), y: Math.round(p.y), label: '夜间庇护' });
      }
    }

    const floraPoints: Array<{ x: number; y: number; label: string }> = [];
    const seenFlora = new Set<string>();
    for (let i = 0; i < eco.stems.length && floraPoints.length < 4; i++) {
      const st = eco.stems[i];
      if (seenFlora.has(st.species)) continue;
      seenFlora.add(st.species);
      floraPoints.push({
        x: Math.round(st.x),
        y: Math.round(Math.max(world.waterY + 6, st.baseY - st.segments * st.segLen * 0.55)),
        label: getInspectProfile(st.species).nameCn,
      });
    }
    if (eco.hasDendrobium) {
      floraPoints.push({ x: Math.round(eco.dendrobiumPos.x), y: Math.round(eco.dendrobiumPos.y), label: '春石斛兰' });
    }
    if (eco.flytraps.length > 0) {
      floraPoints.push({ x: Math.round(eco.flytraps[0].x), y: Math.round(eco.flytraps[0].y - 6), label: '捕蝇草' });
    }
    if (eco.monsteraLeaves.length > 0) {
      floraPoints.push({ x: Math.round(eco.monsteraLeaves[0].x), y: Math.round(eco.monsteraLeaves[0].y), label: '龟背竹' });
    }
    if (eco.pitcherPlants.length > 0) {
      floraPoints.push({ x: Math.round(eco.pitcherPlants[0].x), y: Math.round(eco.pitcherPlants[0].y), label: '猪笼草' });
    }
    if (eco.vines.length > 0) {
      floraPoints.push({ x: Math.round(eco.vines[0].x), y: Math.round(eco.vines[0].anchorY + 10), label: '垂吊羽蕨蔓' });
    }
    if (eco.jewelOrchids.length > 0) {
      floraPoints.push({ x: Math.round(eco.jewelOrchids[0].x), y: Math.round(eco.jewelOrchids[0].y - 4), label: '宝石兰' });
    }

    const pickViewportFirst = <T extends { x: number; y: number }>(list: readonly T[], limit: number): T[] => {
      if (list.length === 0) return [];
      const sorted = list.slice().sort((a, b) => Math.abs(a.x - renderer.camX) - Math.abs(b.x - renderer.camX));
      return sorted.slice(0, limit);
    };

    const critterPoints: Array<{ x: number; y: number; label: string; isAquatic?: boolean }> = [];
    for (let i = 0; i < eco.amphibiousCritters.length; i++) {
      const ac = eco.amphibiousCritters[i];
      critterPoints.push({
        x: Math.round(ac.x),
        y: Math.round(ac.y),
        label: ac.name,
        isAquatic: ac.y >= world.waterY - 2,
      });
    }
    for (let i = 0; i < eco.frogs.length; i++) {
      const f = eco.frogs[i];
      critterPoints.push({
        x: Math.round(f.x),
        y: Math.round(f.y - 6),
        label: f.species === 'cobalt' ? '钴蓝箭毒蛙' : '黄金箭毒蛙',
        isAquatic: false,
      });
    }
    if (eco.morpho) {
      critterPoints.push({
        x: Math.round(eco.morpho.x),
        y: Math.round(eco.morpho.y),
        label: '晴昼蓝闪蝶',
        isAquatic: false,
      });
    }
    for (const te of pickViewportFirst(eco.tetras, 1)) {
      critterPoints.push({ x: Math.round(te.x), y: Math.round(te.y), label: '红绿灯鱼', isAquatic: true });
    }
    for (const sh of pickViewportFirst(eco.shrimps, 1)) {
      critterPoints.push({ x: Math.round(sh.x), y: Math.round(sh.y), label: '极火樱花虾', isAquatic: true });
    }
    for (const sn of pickViewportFirst(eco.snails, 2)) {
      critterPoints.push({ x: Math.round(sn.x), y: Math.round(sn.y - 3), label: '黄金神秘螺', isAquatic: true });
    }
    for (const iso of pickViewportFirst(eco.isopods, 1)) {
      critterPoints.push({ x: Math.round(iso.x), y: Math.round(iso.y), label: '小黄鸭等足虫', isAquatic: false });
    }
    const rareAquatic = renderer.getRareAquaticPositions();
    if (rareAquatic.oto) {
      critterPoints.push({ x: rareAquatic.oto.x, y: rareAquatic.oto.y, label: '小精灵鱼', isAquatic: true });
    }
    if (rareAquatic.amano) {
      critterPoints.push({ x: rareAquatic.amano.x, y: rareAquatic.amano.y, label: '大和藻虾', isAquatic: true });
    }
    if (lifecycleState.glassFrog.visible) {
      critterPoints.push({ x: Math.round(lifecycleState.glassFrog.x + 7), y: Math.round(lifecycleState.glassFrog.y + 4), label: '透明玻璃蛙', isAquatic: false });
    }

    const uptake = computeFloraNitrateAbsorption(countPlantStems());
    const effNo3 = Math.max(2, Math.round(14 + eco.nitriteLevel * 15 - uptake * 0.45));
    const loadSplitNow = splitFaunaLoad(eco.getActiveFaunaSpeciesIds());
    const wallEcoNow = computeBackWallEcoModifiers(world.backWallStyle, world.upperWaterStyle, wallPlants);

    return {
      worldW: WORLD_W,
      worldH: WORLD_H,
      waterY: world.waterY,
      waterfallX: world.waterfallX,
      ammonia: eco.ammoniaLevel,
      nitrite: eco.nitriteLevel,
      nitrate: effNo3,
      dissolvedO2: eco.dissolvedO2,
      humidityPct: eco.humidityPct,
      flowIntensity: eco.flowIntensity,
      anaerobicXs,
      shelters,
      floraPoints,
      critterPoints,
      tempC: waterTempC,
      lidOpenPct: eqController.getState().lidOpenPct,
      bioLoadU: loadSplitNow.totalLoad,
      carryingCapacityU: carryingState.carryingCapacity,
      bioMaturityPct: Math.round(eco.cyclingMaturity * 100),
      whiteMold: microCrises.whiteMold,
      greenWater: microCrises.greenWater,
      tanninLevel: eco.waterTannin,
      isNight: lighting === 'night' || eco.lightBlend > 1.4,
      fanActive: eco.isFanning,
      hasSpringtail: eco.hasSpringtail,
      weatherLabel: getWeatherModifier(currentWeather).label,
      activeEventTitle: microEventState.active ? microEventState.active.title : null,
      backWallLabel: BACK_WALL_STYLE_META[world.backWallStyle].label,
      backWallBioBonusPct: Math.round(wallEcoNow.mediaBioBonus * 100),
      upperWaterStyle: world.upperWaterStyle,
      wallFloraCount: wallPlants.length,
    };
  };

  const exitEcoDashboardIfOpen = (restoreCamera = false) => {
    if (!isDashboardEcoLensMode(ecoLensMode)) return;
    ecoLensMode = 'off';
    renderer.setEcoLens('off', null);
    if (!ccModalOpen) {
      renderer.setOverviewDockBottom(false);
    }
    if (restoreCamera && prevCamPresetBeforeLens !== null) {
      camPreset = prevCamPresetBeforeLens;
      renderer.setCameraPreset(camPreset);
    }
    prevCamPresetBeforeLens = null;
  };

  const handleEcoDashboardAction = (target: EcoDashboardActionTarget) => {
    exitEcoDashboardIfOpen(true);
    if (target === 'care') {
      toolMode = 'care';
      showToast('已切至照料工具：可轻换水、长按喷雾/起风或擦缸');
    } else if (target === 'equipment') {
      eqModalOpen = true;
    } else if (target === 'garden') {
      toolMode = 'plant';
      lastGardenTool = 'plant';
      showToast('已切至种草工具：增加水草可增强吸氮净水');
    } else if (target === 'museum') {
      wondersTab = 'flora';
      wondersModalOpen = true;
    }
    renderHud();
  };

  const setEcoLensModeWithToast = (next: EcoLensMode) => {
    const wasDash = isDashboardEcoLensMode(ecoLensMode);
    const willDash = isDashboardEcoLensMode(next);

    if (willDash) {
      ccModalOpen = false;
      worldMenuOpen = false;
      audioModalOpen = false;
      wondersModalOpen = false;
      eqModalOpen = false;
      activeInspectCard = null;
      renderer.clearInspectFocus();
      if (!wasDash) {
        prevCamPresetBeforeLens = prevCamPresetBeforeCc ?? camPreset;
        prevCamPresetBeforeCc = null;
        camPresetChangedInCc = false;
      }
      locateTrackActive = false;
      renderer.cancelMacroTrack();
      camPreset = 'overview';
      renderer.setOverviewDockBottom(true);
      renderer.setCameraPreset('overview');
    } else if (wasDash && !willDash) {
      if (!ccModalOpen) {
        renderer.setOverviewDockBottom(false);
      }
      if (prevCamPresetBeforeLens !== null) {
        camPreset = prevCamPresetBeforeLens;
        renderer.setCameraPreset(camPreset);
        prevCamPresetBeforeLens = null;
      }
    }

    ecoLensMode = next;
    if (next !== 'off') {
      lastActiveEcoLensMode = next;
      renderer.setEcoLens(next, buildEcoLensSnapshot());
    } else {
      renderer.setEcoLens('off', null);
    }
    const tips: Record<EcoLensMode, string> = {
      off: '已收起生态仪表台，回归观缸视角',
      nitrogen: '全景桌面 · 净水养分专业仪表台（缸内仅留呼吸光提示）',
      microclimate: '全景桌面 · 湿气溶氧专业仪表台（缸内仅留呼吸光提示）',
      shelter: '透视镜 · 全缸生灵植物标牌与庇护栖位',
    };
    showToast(tips[ecoLensMode]);
    renderHud();
  };

  const countPlantStems = (): Record<string, number> => {
    const counts: Record<string, number> = {};
    for (let i = 0; i < eco.stems.length; i++) {
      const sp = eco.stems[i].species;
      counts[sp] = (counts[sp] || 0) + 1;
    }
    counts.fern_vine = eco.vines.length;
    counts.moss = Math.round(Math.max(genesis.mossStrokes, playMossStrokes) / 3);
    return counts;
  };

  const buildPostcardMeta = (): PostcardMeta => {
    const chem = computeRecipeChemistrySummary(world.recipe);
    const clean = eco.getAverageAlgaeAndFog();
    const clarityPct = Math.round(Math.max(0, 1 - eco.waterBloom * 0.5 - microCrises.greenWater * 0.6) * 100);
    const dayFloor = Math.max(1, Math.floor(simDay));
    const bioLines = formatFieldCardSummary(heroBios, {
      simDay: dayFloor,
      ph: chem.targetPh,
      humidity: eco.humidityPct,
      clarityPct,
      wondersCount: wondersUnlocked.length,
    });
    const mutText =
      mutationsUnlocked.length > 0
        ? `稀有变异: ${mutationsUnlocked.map((m) => MUTATION_LABELS[m] || m).join(' · ')}`
        : `洁净 ${100 - clean.algaePct}% · 单宁 ${Math.round(eco.waterTannin * 100)}%`;
    return {
      title: `${world.recipe.name || '青苔秘境 #01'} · 第 ${dayFloor} 日`,
      badgeText: `4:5 生态图鉴卡 · 甜点 ${lastSweetSpotScore} · 奇观 ${wondersUnlocked.length}/18`,
      subtitleLines: bioLines.slice(0, 2).concat([bioLines[2] || mutText]),
    };
  };

  const buildWonderSnapshot = () => {
    const clean = eco.getAverageAlgaeAndFog();
    const clarity = Math.max(0, Math.min(1, 1 - eco.waterBloom * 0.55 - microCrises.greenWater * 0.65));
    const mossCov = Math.max(genesis.getMossCoverage(), Math.min(1, playMossStrokes / 16));
    return {
      ...createEmptyWonderEvalSnapshot(),
      tongueCatchCount: eco.tongueCatchCount,
      trapSnapCount: eco.trapSnapCount,
      shrimpGrazingCount: eco.shrimpGrazingCount,
      isopodRollCount: eco.isopodRollCount,
      frogBathingCount: eco.frogBathingCount,
      prunedCount: eco.prunedCount,
      isNight: eco.lighting === 'night' || eco.lightBlend > 1.4,
      biolumSporeActive: world.recipe.microbePioneers.indexOf('biolum_spore') !== -1,
      fireflyCount: eco.fireflies.length,
      tetraCount: eco.tetras.length,
      snailCount: eco.snails.length,
      morphoPerched: Boolean(eco.morpho && eco.morpho.state === 'perched'),
      oxygenBubbleCount: eco.bubbles.length,
      plantBubbleCount: eco.countPlantOxygenBubbles(),
      waterClarity: clarity,
      tanninLevel: eco.waterTannin,
      mossCoverage: mossCov,
      playMossTended,
      flowIntensity: eco.flowIntensity,
      dissolvedO2: eco.dissolvedO2,
      humidityPct: eco.humidityPct,
      simDay: Math.max(1, Math.floor(simDay)),
      whiteMold: microCrises.whiteMold,
      algaePct: clean.algaePct,
      fogPct: clean.fogPct,
      healthScore: lastSweetSpotScore,
      genesisCompleted: true,
      cycledRecoveredFromCrisis: hadSevereCrisis && lastSweetSpotScore >= 85,
      unlockedMutationsCount: mutationsUnlocked.length,
    };
  };

  const buildCurrentSavePayload = (): SaveSlotPayload => {
    const chem = computeRecipeChemistrySummary(world.recipe);
    const cleanStats = eco.getAverageAlgaeAndFog();
    const gains = audio.getTrackGains();
    return {
      version: SAVE_VERSION,
      name: world.recipe.name || '青苔秘境 #01',
      createdAt: worldCreatedAt,
      lastVisitAt: Date.now(),
      simDay: Math.max(1, Math.round(simDay * 10) / 10),
      timeScale: 1,
      sanctuaryLock,
      genesisCompleted: true,
      recipe: cloneRecipe(world.recipe),
      ecoState: {
        temp: Math.round(waterTempC * 10) / 10,
        humidity: Math.round(eco.humidityPct),
        light: lighting === 'night' ? 0 : lighting === 'dusk' ? 35 : 68,
        doMgL: Math.round(eco.dissolvedO2 * 10) / 10,
        ph: chem.targetPh,
        nh3: Math.round(eco.ammoniaLevel * 100) / 100,
        no3: Math.round(12 + eco.nitriteLevel * 15),
        bioMaturity: Math.round(eco.cyclingMaturity * 100),
        tannin: Math.round(eco.waterTannin * 100) / 100,
        bloom: Math.round(eco.waterBloom * 100) / 100,
        greenWater: Math.round(microCrises.greenWater * 100) / 100,
      },
      crises: {
        whiteMold: Math.round(microCrises.whiteMold * 100) / 100,
        algaeGridLevel: cleanStats.algaePct / 100,
        duckweedCover: Math.round(microCrises.duckweedCover * 100) / 100,
        planaria: Math.round(microCrises.planaria * 100) / 100,
      },
      cuttingsBasket: { ...cuttingsBasket },
      mutationsUnlocked: mutationsUnlocked.slice(),
      heroBiographies: heroBios.slice(0, 24),
      wondersCaptured: wondersUnlocked.slice(),
      wallPlants: wallPlants.map((p) => ({ ...p })),
      audio: {
        muted: audio.isMuted(),
        stream: gains.stream,
        rain: gains.rain,
        breeze: gains.breeze,
        nocturne: gains.nocturne,
        sleepTimerMin: selectedSleepMin,
      },
    };
  };

  const persistPlaySlot = (slotIndex: SaveSlotIndex, silent = false): boolean => {
    if (genesis.phase !== 'play') return false;
    const res = saveManager.saveSlot(slotIndex, buildCurrentSavePayload());
    if (res.ok) {
      activeSaveSlot = slotIndex;
      if (!silent) {
        showToast(`💾 已保存「${world.recipe.name}」至槽位 #${slotIndex + 1} (${(res.byteSize / 1024).toFixed(1)} KB)`);
      }
      return true;
    }
    if (!silent) {
      showToast(`存档失败：${res.error ?? '超出体积或存储受限'}`);
    }
    return false;
  };

  const loadPlaySlot = (slotIndex: SaveSlotIndex): void => {
    const payload = saveManager.loadSlot(slotIndex);
    if (!payload) {
      showToast(`槽位 #${slotIndex + 1} 暂无有效存档`);
      return;
    }
    activeSaveSlot = slotIndex;
    simDay = payload.simDay;
    lastChronicleDay = Math.floor(simDay) - 1;
    worldCreatedAt = payload.createdAt;
    sanctuaryLock = payload.sanctuaryLock;
    waterTempC = payload.ecoState.temp || 24.0;
    eqController = new EquipmentController({
      ambientTempC: 22,
      heaterTempC: waterTempC,
      lightPct: payload.ecoState.light,
      lidOpenPct: payload.recipe.lidOpenPct,
      flowPreset: payload.recipe.flowLevel,
    });
    wondersUnlocked = mergeGlobalWonders(payload.wondersCaptured);
    playMossTended = false;
    carryingState = createCarryingCapacityState(5.5, payload.ecoState.doMgL || 8.0);
    microEventState = createInitialMicroEventState(Math.max(3, Math.floor(simDay) + 2));
    mutationsUnlocked = payload.mutationsUnlocked.slice();
    cuttingsBasket = { ...(payload.cuttingsBasket || {}) };
    heroBios =
      payload.heroBiographies && payload.heroBiographies.length > 0
        ? payload.heroBiographies.slice()
        : createStarterHeroBios(payload.recipe.starterFauna, payload.simDay);
    currentWeather = rollWeatherForDay(Math.floor(simDay), payload.recipe.backdropMood);
    chronicleEntries = [
      buildDailyChronicleEntry({
        day: Math.max(1, Math.floor(simDay)),
        weather: currentWeather,
        sweetSpotScore: 88,
        newWonders: wondersUnlocked.slice(-2),
        newMutations: mutationsUnlocked.slice(-1),
      }),
    ];
    microCrises = {
      whiteMold: payload.crises.whiteMold,
      greenWater: payload.ecoState.greenWater,
      duckweedCover: payload.crises.duckweedCover,
      planaria: payload.crises.planaria,
    };
    const recipe = cloneRecipe(payload.recipe);
    genesis.phase = 'play';
    genesis.recipe = cloneRecipe(recipe);

    world = bakeWorld(recipe, 'complete', 1, 1);
    mossMidCtx = world.mossCanvasMid.getContext('2d');
    mossFrontCtx = world.mossCanvasFront.getContext('2d');
    eco = new EcosystemEngine(world.sandProfile, world.surfaceTopMask, createEcoCallbacks(), {
      recipe,
      emptyFlora: false,
      emptyFauna: false,
    });
    eco.humidityPct = payload.ecoState.humidity;
    eco.waterTannin = payload.ecoState.tannin;
    eco.waterBloom = payload.ecoState.bloom;
    eco.whiteMold = payload.crises.whiteMold;
    eco.greenWater = payload.ecoState.greenWater;
    eco.duckweedCover = payload.crises.duckweedCover;
    eco.cyclingMaturity = Math.max(0.35, Math.min(1, payload.ecoState.bioMaturity / 100));
    eco.setWaterChemistry(payload.ecoState.nh3, 0, payload.ecoState.doMgL);

    lighting = payload.ecoState.light <= 5 ? 'night' : payload.ecoState.light <= 45 ? 'dusk' : 'day';
    eco.lighting = lighting;

    audio.setShowcaseMusic(false);
    if (payload.audio) {
      audio.setMuted(payload.audio.muted);
      audio.setTrackGain('stream', payload.audio.stream);
      audio.setTrackGain('rain', payload.audio.rain);
      audio.setTrackGain('breeze', payload.audio.breeze);
      audio.setTrackGain('nocturne', payload.audio.nocturne);
    }

    renderer.setWorldAndEco(world, eco);
    renderer.setViewportMode('play');
    renderer.setGenesisOverlay(null);
    renderer.setCameraPreset('standard');
    ecoLensMode = 'off';
    prevCamPresetBeforeLens = null;
    renderer.setEcoLens('off', null);
    camPreset = 'standard';
    toolMode = 'observe';
    worldMenuOpen = false;
    audioModalOpen = false;
    wondersModalOpen = false;
    eqModalOpen = false;
    ccModalOpen = false;
    prevCamPresetBeforeCc = null;
    camPresetChangedInCc = false;
    renderer.setOverviewDockBottom(false);
    lifecycleState = {
      glassFrog: { visible: false, x: 48, y: 118, heartbeatPhase: 0 },
      bromeliadTadpoles: [],
      isNight: lighting === 'night',
      humidityPct: eco.humidityPct,
      clarityPct: 90,
      ph: payload.ecoState.ph,
      bromeliadWater: eco.bromeliadWater,
      adultFrogsCount: eco.frogs.length,
      isopodCount: eco.isopods.length,
      nh3: eco.ammoniaLevel,
      doMgL: eco.dissolvedO2,
      sanctuaryLock,
      toxicityStressSec: 0,
      lastSpawnDay: 0,
      nextTadpoleId: 1,
    };
    microDramaState = createInitialDramaState(16);
    starterChecklist = createStarterChecklistState(true);
    playElapsedSec = 0;
    lastWonderUnlockDay = 0;
    unseenWondersCount = 0;
    cutsceneState = createCutsceneDirectorState();
    signatureActionState = createSignatureActionState();
    renderer.setSignatureActionState(signatureActionState);
    wallPlants = sanitizeWallPlants(payload.wallPlants, world.wallAnchors);
    wallPlantingMode = false;
    renderer.setWallPlants(wallPlants);
    renderer.setWallPlantingMode(false);
    clearCutsceneSubtitleDom();
    dismissOfflineNoteStrip();
    pendingOfflineReportForNote = null;
    renderer.setActiveCutscene(null);
    renderer.setPhase4Overlay({
      glassFrog: lifecycleState.glassFrog,
      tadpoleCount: 0,
      unlockedMutations: mutationsUnlocked,
      planariaLevel: microCrises.planaria,
      weather: currentWeather,
      activeDrama: null,
      babyFrogletCount: countBabyFroglets(),
    });
    renderHud();
    const offlineReport = computeOfflineGrowthReport(payload.lastVisitAt, Date.now(), {
      tankName: payload.name,
      simDay: payload.simDay,
      humidityPct: eco.humidityPct,
      weather: currentWeather,
      presentSpecies: collectPresentSpecies(),
      sanctuaryLock,
      activeEventTitle: microEventState.active ? microEventState.active.title : null,
      healthScore: lastSweetSpotScore,
    });
    if (offlineReport) {
      simDay += offlineReport.simDayDelta;
      eco.humidityPct = offlineReport.nextHumidityPct;
      const segGain = Math.max(1, Math.min(3, Math.round(offlineReport.floraGrowthPoints / 6)));
      for (const st of eco.stems) {
        if (st.segments < st.maxSegments) {
          st.segments = Math.min(st.maxSegments, st.segments + segGain);
        }
      }
      renderHud();
      persistPlaySlot(slotIndex, true);
      pendingOfflineReportForNote = offlineReport;
      triggerCutscene({
        kind: 'offline_timelapse',
        title: `离线 ${offlineReport.cappedHours} 小时 · 时光流转`,
        subtitle: `微境静候归来，缸内推进 +${offlineReport.simDayDelta} 日 · 水草抽芽 +${offlineReport.floraGrowthPoints}`,
        badge: '时光缩影',
        accentColor: 'cyan',
      });
    } else {
      showToast(`📂 已读取槽位 #${slotIndex + 1} · 「${payload.name}」第 ${Math.floor(payload.simDay)} 日`);
    }
  };

  const launchPlayWorld = () => {
    const step6FloraSnap = eco.snapshotFloraLayout();
    const finalCycleSnap = genesis.getCyclingSnapshot();
    const finalRecipe = genesis.completeGenesis();
    audio.setShowcaseMusic(false);
    audio.playGenesisComplete();
    audio.setWaterFillFlow(0);
    world = bakeWorld(finalRecipe, 'complete', 1, 1);
    mossMidCtx = world.mossCanvasMid.getContext('2d');
    mossFrontCtx = world.mossCanvasFront.getContext('2d');
    eco = new EcosystemEngine(world.sandProfile, world.surfaceTopMask, createEcoCallbacks(), {
      recipe: finalRecipe,
      emptyFlora: false,
      emptyFauna: false,
    });
    eco.restoreFloraLayout(step6FloraSnap);
    eco.applyCyclingCarryover(finalCycleSnap);
    eco.setWaterChemistry(finalCycleSnap.ammonia, finalCycleSnap.nitrite, finalCycleSnap.dissolvedO2);
    simDay = Math.max(1, finalCycleSnap.day);
    lastChronicleDay = Math.floor(simDay) - 1;
    worldCreatedAt = Date.now();
    waterTempC = 24.0;
    eqController = new EquipmentController({
      ambientTempC: 22,
      heaterTempC: 24.0,
      lightPct: lighting === 'night' ? 10 : lighting === 'dusk' ? 40 : 75,
      lidOpenPct: finalRecipe.lidOpenPct,
      flowPreset: finalRecipe.flowLevel,
    });
    currentWeather = rollWeatherForDay(Math.floor(simDay), finalRecipe.backdropMood);
    chronicleEntries = [];
    heroBios = createStarterHeroBios(finalRecipe.starterFauna, simDay);
    activeInspectCard = null;
    renderer.clearInspectFocus();
    playElapsedSec = 0;
    lastWonderUnlockDay = 0;
    unseenWondersCount = 0;
    lastPlayWaterChangeAt = 0;
    cuttingsBasket = { rotala: 2, vallisneria: 2, anubias: 2, fern_vine: 1 };
    ecoLensMode = 'off';
    prevCamPresetBeforeLens = null;
    renderer.setEcoLens('off', null);
    lifecycleState = {
      glassFrog: { visible: false, x: 48, y: 118, heartbeatPhase: 0 },
      bromeliadTadpoles: [],
      isNight: lighting === 'night',
      humidityPct: eco.humidityPct,
      clarityPct: finalCycleSnap.isCycled ? 94 : 74,
      ph: finalCycleSnap.ph,
      bromeliadWater: eco.bromeliadWater,
      adultFrogsCount: eco.frogs.length,
      isopodCount: eco.isopods.length,
      nh3: finalCycleSnap.ammonia,
      doMgL: finalCycleSnap.dissolvedO2,
      sanctuaryLock,
      toxicityStressSec: 0,
      lastSpawnDay: 0,
      nextTadpoleId: 1,
    };
    eqModalOpen = false;
    microCrises = {
      whiteMold: finalCycleSnap.whiteMold,
      greenWater: finalCycleSnap.isCycled ? 0.01 : 0.08,
      duckweedCover: 0.12,
      planaria: 0,
    };
    microDramaState = createInitialDramaState(16);
    cutsceneState = createCutsceneDirectorState();
    signatureActionState = createSignatureActionState();
    renderer.setSignatureActionState(signatureActionState);
    clearCutsceneSubtitleDom();
    dismissOfflineNoteStrip();
    pendingOfflineReportForNote = null;
    renderer.setActiveCutscene(null);
    renderer.setPhase4Overlay({
      glassFrog: lifecycleState.glassFrog,
      tadpoleCount: 0,
      unlockedMutations: mutationsUnlocked,
      planariaLevel: microCrises.planaria,
      weather: currentWeather,
      activeDrama: null,
      babyFrogletCount: countBabyFroglets(),
    });
    hadSevereCrisis = !finalCycleSnap.isCycled;
    sweetSpotStreakDays = finalCycleSnap.isCycled ? 2 : 0;
    playMossStrokes = genesis.mossStrokes;
    playMossTended = false;
    wondersUnlocked = mergeGlobalWonders(wondersUnlocked);
    carryingState = createCarryingCapacityState(5.5, finalCycleSnap.dissolvedO2 || 8.0);
    microEventState = createInitialMicroEventState(Math.max(3.5, Math.floor(simDay) + 2));
    eco.waterTempC = waterTempC;
    starterChecklist = createStarterChecklistState();
    wondersModalOpen = false;
    lighting = step7TrialLight ?? lighting;
    step7TrialLight = null;
    eco.lighting = lighting;
    renderer.setWorldAndEco(world, eco);
    wallPlants = createDefaultStarterWallPlants(world.wallAnchors);
    wallPlantingMode = false;
    renderer.setWallPlants(wallPlants);
    renderer.setWallPlantingMode(false);
    renderer.setViewportMode('play');
    renderer.setGenesisOverlay(null);
    renderer.setOverviewDockBottom(false);
    renderer.setCameraPreset('standard');
    camPreset = 'standard';
    toolMode = 'observe';
    ccModalOpen = false;
    prevCamPresetBeforeCc = null;
    camPresetChangedInCc = false;
    persistPlaySlot(activeSaveSlot, true);
    renderHud();
    triggerCutscene({
      kind: 'genesis_opening',
      title: `「${finalRecipe.name}」微境启幕`,
      subtitle: finalCycleSnap.isCycled
        ? `硝化水清评分 ${finalCycleSnap.qualityScore} · 森林灯影渐亮，第 1 日生机初醒`
        : '林雾微暖，生境已安家，轻柔照料即见清流',
      badge: '晨光启幕',
      accentColor: 'emerald',
    });
  };

  const renderShowcaseHud = () => {
    const top = document.createElement('div');
    top.className = 'hud-top';

    if (showShowcaseSkip) {
      const badge = document.createElement('div');
      badge.className = 'tank-badge';
      const titleEl = document.createElement('div');
      titleEl.className = 'tank-badge-title';
      titleEl.textContent = '幽林秘瀑 · 第 42 日';
      const subEl = document.createElement('div');
      subEl.className = 'tank-badge-sub';
      subEl.textContent = '示范生态缸序幕 · 00:00 / 00:26';
      showcaseTimerEl = subEl;
      badge.appendChild(titleEl);
      badge.appendChild(subEl);

      const actions = document.createElement('div');
      actions.className = 'top-actions';

      const muteBtn = document.createElement('button');
      muteBtn.id = 'btn-showcase-mute';
      muteBtn.className = `icon-pill${audio.isMuted() ? '' : ' active'}`;
      muteBtn.title = audio.isMuted() ? '开启声场' : '一键静音';
      setIconLabel(muteBtn, audio.isMuted() ? 'mute' : 'unmute', undefined, 17);
      muteBtn.addEventListener('click', () => {
        audio.initOnGesture();
        audio.setMuted(!audio.isMuted());
        muteBtn.className = `icon-pill${audio.isMuted() ? '' : ' active'}`;
        setIconLabel(muteBtn, audio.isMuted() ? 'mute' : 'unmute', undefined, 17);
      });
      actions.appendChild(muteBtn);

      const savedTopSlots = getSortedNonEmptySlots();
      const nonEmptySlot = savedTopSlots[0];
      if (nonEmptySlot) {
        const resumeBtn = document.createElement('button');
        resumeBtn.id = 'btn-showcase-resume';
        resumeBtn.className = 'pill-btn primary-glow';
        setIconLabel(resumeBtn, 'archive', '继续', 14);
        resumeBtn.addEventListener('click', () => {
          audio.initOnGesture();
          loadPlaySlot(nonEmptySlot.slotIndex);
        });
        actions.appendChild(resumeBtn);
      }

      const skipBtn = document.createElement('button');
      skipBtn.id = 'btn-showcase-skip';
      skipBtn.className = 'pill-btn';
      setIconLabel(skipBtn, 'chevron_right', nonEmptySlot ? '跳过' : '跳过序幕', 14);
      skipBtn.addEventListener('click', () => {
        audio.initOnGesture();
        genesis.beginTransitionToGenesis();
        renderHud();
      });
      actions.appendChild(skipBtn);

      top.appendChild(badge);
      top.appendChild(actions);
    }
    hudRoot.appendChild(top);

    const footer = document.createElement('div');
    footer.className = 'showcase-footer';

    const actCaption = document.createElement('div');
    actCaption.className = 'showcase-act-caption';
    showcaseActCaptionEl = actCaption;

    const showcaseTitle = document.createElement('div');
    showcaseTitle.className = 'showcase-title';
    showcaseTitle.textContent = '微境雨林 · 造物主纪元';
    showcaseTitleEl = showcaseTitle;

    const tagline = document.createElement('div');
    tagline.className = 'showcase-tagline';
    tagline.textContent = '方寸玻璃之内，一整个呼吸的世界';
    showcaseTaglineEl = tagline;

    const savedSlots = getSortedNonEmptySlots();
    const latestSlot = savedSlots[0] || null;

    const ctaWrap = document.createElement('div');
    ctaWrap.style.display = 'flex';
    ctaWrap.style.flexDirection = 'column';
    ctaWrap.style.alignItems = 'center';
    ctaWrap.style.gap = '8px';
    ctaWrap.style.width = '100%';
    ctaWrap.style.opacity = '0';
    ctaWrap.style.visibility = 'hidden';
    ctaWrap.style.pointerEvents = 'none';

    if (latestSlot) {
      const continueBtn = document.createElement('button');
      continueBtn.id = 'btn-showcase-continue-latest';
      continueBtn.className = 'showcase-cta';
      continueBtn.textContent = `📂 继续微境 · 「${latestSlot.name}」第 ${Math.floor(latestSlot.simDay)} 日`;
      continueBtn.addEventListener('click', () => {
        audio.initOnGesture();
        loadPlaySlot(latestSlot.slotIndex);
      });
      ctaWrap.appendChild(continueBtn);

      const subRow = document.createElement('div');
      subRow.style.display = 'flex';
      subRow.style.gap = '8px';
      subRow.style.justifyContent = 'center';
      subRow.style.flexWrap = 'wrap';

      const pickSlotBtn = document.createElement('button');
      pickSlotBtn.id = 'btn-showcase-pick-slot';
      pickSlotBtn.className = 'pill-btn';
      pickSlotBtn.textContent = `🗂 选择存档 (${savedSlots.length}/3)`;
      pickSlotBtn.addEventListener('click', () => {
        audio.initOnGesture();
        worldMenuOpen = true;
        renderHud();
      });

      const newTankBtn = document.createElement('button');
      newTankBtn.id = 'btn-start-genesis';
      newTankBtn.className = 'pill-btn';
      newTankBtn.textContent = '✨ 开新缸 (7 步创世)';
      newTankBtn.addEventListener('click', () => {
        audio.initOnGesture();
        genesis.beginTransitionToGenesis();
        renderHud();
      });

      subRow.appendChild(pickSlotBtn);
      subRow.appendChild(newTankBtn);
      ctaWrap.appendChild(subRow);
    } else {
      const ctaBtn = document.createElement('button');
      ctaBtn.id = 'btn-start-genesis';
      ctaBtn.className = 'showcase-cta';
      ctaBtn.textContent = '✨ 开启我的创世 · 搭建第 1 号世界';
      ctaBtn.addEventListener('click', () => {
        audio.initOnGesture();
        genesis.beginTransitionToGenesis();
        renderHud();
      });
      ctaWrap.appendChild(ctaBtn);
    }
    showcaseCtaEl = ctaWrap;

    footer.appendChild(actCaption);
    footer.appendChild(showcaseTitle);
    footer.appendChild(tagline);
    footer.appendChild(ctaWrap);
    hudRoot.appendChild(footer);

    if (worldMenuOpen) {
      renderWorldSlotsModal('showcase');
    }
  };

  const renderGenesisHud = () => {
    const step = genesis.stepIndex;
    const chem = genesis.getChemistry();
    const guide = getGenesisStepPlainGuide(step);

    const top = document.createElement('div');
    top.className = 'hud-top';

    const badge = document.createElement('div');
    badge.className = 'tank-badge';
    const titleEl = document.createElement('div');
    titleEl.className = 'tank-badge-title';
    titleEl.textContent = `开缸准备 · 第 ${step} / 7 步`;
    const subEl = document.createElement('div');
    subEl.className = 'tank-badge-sub';
    subEl.textContent = step < 7 ? guide.title : `D${Math.floor(genesis.getCyclingSnapshot().day)} · 养水小观察`;
    badge.appendChild(titleEl);
    badge.appendChild(subEl);

    const actions = document.createElement('div');
    actions.className = 'top-actions';
    if (step === 7) {
      const trialBar = document.createElement('div');
      trialBar.className = 'trial-light-bar';
      const activeLight: LightingPreset =
        step7TrialLight ?? (genesis.getCyclingSnapshot().lightDimmed ? 'dusk' : 'day');
      const lightOpts: Array<{ id: LightingPreset; label: string; toast: string }> = [
        { id: 'day', label: '☀️ 日光', toast: '试灯：☀️ 日光林间穿射' },
        { id: 'dusk', label: '🌇 黄昏', toast: '试灯：🌇 琥珀黄昏氛围' },
        { id: 'night', label: '🌙 萤夜', toast: '试灯：🌙 关灯萤夜 · 菌菇宝石兰微光' },
      ];
      for (const opt of lightOpts) {
        const lb = document.createElement('button');
        lb.id = `btn-step7-light-${opt.id}`;
        lb.className = `pill-btn trial-light-btn${activeLight === opt.id ? ' active' : ''}`;
        lb.textContent = opt.label;
        lb.addEventListener('click', () => {
          audio.initOnGesture();
          step7TrialLight = opt.id;
          eco.lighting = opt.id;
          audio.playGlassTap();
          showToast(`${opt.toast}（纯预览试灯，不影响下方抑藻速率）`);
          renderHud();
        });
        trialBar.appendChild(lb);
      }
      actions.appendChild(trialBar);
    }
    if (getSortedNonEmptySlots().length > 0) {
      const loadBtn = document.createElement('button');
      loadBtn.id = 'btn-genesis-load-save';
      loadBtn.className = 'pill-btn';
      loadBtn.textContent = '📂 读档';
      loadBtn.addEventListener('click', () => {
        audio.initOnGesture();
        worldMenuOpen = true;
        renderHud();
      });
      actions.appendChild(loadBtn);
    }
    const viewBtn = document.createElement('button');
    viewBtn.className = 'pill-btn';
    viewBtn.textContent = '🎞 重看示范缸';
    viewBtn.addEventListener('click', () => swapToShowcaseWorld());
    actions.appendChild(viewBtn);

    top.appendChild(badge);
    top.appendChild(actions);
    hudRoot.appendChild(top);

    const sheet = document.createElement('div');
    sheet.className = `genesis-sheet hud-interactive${step === 7 ? ' genesis-sheet--cycling' : ''}`;

    const head = document.createElement('div');
    head.className = 'genesis-header';
    const stTitle = document.createElement('div');
    stTitle.className = 'genesis-step-title';
    stTitle.textContent = guide.title;
    const dots = document.createElement('div');
    dots.className = 'step-dots';
    for (let i = 1; i <= 7; i++) {
      const d = document.createElement('div');
      d.className = `step-dot${i < step ? ' done' : i === step ? ' current' : ''}`;
      dots.appendChild(d);
    }
    head.appendChild(stTitle);
    head.appendChild(dots);
    sheet.appendChild(head);

    const desc = document.createElement('div');
    desc.className = 'genesis-desc';

    const appendGroupLabel = (parent: HTMLElement, text: string) => {
      const lbl = document.createElement('div');
      lbl.className = 'genesis-group-label';
      lbl.textContent = text;
      parent.appendChild(lbl);
    };

    const opts = document.createElement('div');
    opts.className = 'genesis-options';

    const makeOptInto = (
      targetRow: HTMLElement,
      label: string,
      active: boolean,
      onClick: () => void,
      btnId?: string
    ) => {
      const b = document.createElement('button');
      if (btnId) b.id = btnId;
      b.className = `pill-btn${active ? ' active' : ''}`;
      b.textContent = label;
      b.addEventListener('click', () => {
        audio.initOnGesture();
        const prevChem = genesis.getChemistry();
        onClick();
        const nextChem = genesis.getChemistry();
        showImpactCard(label, prevChem, nextChem);
        renderHud();
      });
      targetRow.appendChild(b);
    };

    const makeOpt = (label: string, active: boolean, onClick: () => void, btnId?: string) =>
      makeOptInto(opts, label, active, onClick, btnId);

    if (step === 1) {
      desc.textContent = `${guide.plainSubtitle} ${guide.gestureHint}`;
      sheet.appendChild(desc);

      appendGroupLabel(sheet, '① 挑一个玻璃缸（默认开放双灯架）');
      const vesselRow = document.createElement('div');
      vesselRow.className = 'genesis-options';
      const vessels: Array<{ id: EnclosureType; label: string }> = [
        { id: 'open', label: '🌿 敞口双吊灯 (推荐)' },
        { id: 'semi_closed', label: '🫧 半密闭温室盖' },
        { id: 'deep_stream', label: '🐟 深水溪流方缸' },
      ];
      for (const v of vessels) {
        makeOptInto(vesselRow, v.label, genesis.recipe.enclosure === v.id, () => {
          genesis.setEnclosure(v.id);
          audio.playGlassTap();
        });
      }
      sheet.appendChild(vesselRow);

      appendGroupLabel(sheet, '② 选桌面展台风格');
      const deskRow = document.createElement('div');
      deskRow.className = 'genesis-options';
      const activeDesk: TankDeskStyle = genesis.recipe.deskStyle ?? 'oak_desk';
      const desks: Array<{ id: TankDeskStyle; label: string }> = [
        { id: 'oak_desk', label: '🪵 浅原木展台 (推荐)' },
        { id: 'stone_plinth', label: '🪨 浅灰微水泥' },
        { id: 'obsidian_tray', label: '◼️ 黑曜石悬浮座' },
      ];
      for (const dk of desks) {
        makeOptInto(
          deskRow,
          dk.label,
          activeDesk === dk.id,
          () => {
            genesis.setDeskStyle(dk.id);
            world.recipe.deskStyle = dk.id;
            audio.playGlassTap();
          },
          `btn-desk-${dk.id}`
        );
      }
      sheet.appendChild(deskRow);

      appendGroupLabel(sheet, '③ 选一片远方森林');
      const moodRow = document.createElement('div');
      moodRow.className = 'genesis-options';
      const moods: Array<{ id: BackdropMood; label: string }> = [
        { id: 'emerald_mist', label: '🌿 晨雾翡翠林' },
        { id: 'azure_cavern', label: '💎 秘境幽蓝谷' },
        { id: 'amber_amazon', label: '🍂 琥珀亚马逊' },
        { id: 'starlight_grotto', label: '✨ 幽光菌窟' },
      ];
      for (const md of moods) {
        makeOptInto(moodRow, md.label, genesis.recipe.backdropMood === md.id, () => {
          genesis.setBackdropMood(md.id);
          audio.playGlassTap();
        });
      }
      sheet.appendChild(moodRow);

      if (genesis.recipe.enclosure === 'semi_closed') {
        const slRow = document.createElement('div');
        slRow.className = 'genesis-slider-row';
        const lbl = document.createElement('span');
        lbl.textContent = `顶盖透气缝：${genesis.recipe.lidOpenPct}%（越敞越透气）`;
        const rng = document.createElement('input');
        rng.type = 'range';
        rng.min = '0';
        rng.max = '100';
        rng.value = String(genesis.recipe.lidOpenPct);
        rng.addEventListener('input', () => {
          genesis.setLidOpenPct(Number(rng.value));
          const updatedChem = genesis.getChemistry();
          eco.baseHumidity = updatedChem.baseHumidity;
          eco.humidityPct = updatedChem.baseHumidity;
          eco.moldRisk = updatedChem.moldRisk;
          lbl.textContent = `顶盖透气缝：${genesis.recipe.lidOpenPct}%（空气湿度约 ${updatedChem.baseHumidity}%）`;
        });
        slRow.appendChild(lbl);
        slRow.appendChild(rng);
        sheet.appendChild(slRow);
      }
    } else if (step === 2) {
      const doneCount = 16 - chem.thinDrainageCount;
      desc.textContent =
        chem.thinDrainageCount > 0
          ? `${guide.plainSubtitle} ${guide.gestureHint}（已铺 ${doneCount}/16，还差 ${chem.thinDrainageCount} 处）`
          : `✓ 缸底透气石层已全部铺满！水根呼吸顺畅。`;
      sheet.appendChild(desc);
      appendGroupLabel(sheet, guide.optionGroups[0]?.label || '① 选底层透气石料');
      const drs: Array<{ id: DrainageType; label: string }> = [
        { id: 'volcanic_pumice', label: '🌋 火山轻石 (最易养清推荐)' },
        { id: 'ceramsite', label: '🟠 高烧陶粒 (温和稳水)' },
        { id: 'coral_gravel', label: '🐚 珊瑚骨 (适合螺壳硬水)' },
      ];
      for (const d of drs) {
        makeOpt(d.label, genesis.recipe.drainage === d.id, () => {
          genesis.setDrainage(d.id);
          audio.playGravelPour();
        });
      }
      appendGroupLabel(sheet, '② 选过滤夹层（晶澈净水 vs 原生黑水二选一）');
      const carbonRow = document.createElement('div');
      carbonRow.className = 'genesis-options';
      makeOptInto(
        carbonRow,
        genesis.recipe.activatedCarbon ? '✓ 🖤 夹层活性炭（水体晶澈·吸走单宁）' : '🖤 夹层活性炭（水体晶澈·吸走单宁）',
        genesis.recipe.activatedCarbon,
        () => {
          genesis.setActivatedCarbon(true);
          audio.playGravelPour();
          showToast('🖤 已铺入活性炭层：水体将高度晶澈，但无法养成琥珀黑水');
        },
        'btn-carbon-on'
      );
      makeOptInto(
        carbonRow,
        !genesis.recipe.activatedCarbon ? '✓ 🍂 原生腐殖护水（琥珀黑水·护红草）' : '🍂 原生腐殖护水（琥珀黑水·护红草）',
        !genesis.recipe.activatedCarbon,
        () => {
          genesis.setActivatedCarbon(false);
          audio.playGravelPour();
          showToast('🍂 保留原生无炭底床：沉木单宁自然溶出，红草与鱼虾更显色');
        },
        'btn-carbon-off'
      );
      sheet.appendChild(carbonRow);
      makeOpt(genesis.drainageFill >= 0.99 ? '✓ 已铺满底部' : '🪨 一键帮我铺满', genesis.drainageFill >= 0.99, () => {
        genesis.fillDrainageAll();
        audio.playGravelPour();
      });
      sheet.appendChild(opts);
    } else if (step === 3) {
      const isSubstrateFlat = !genesis.recipe.sculptOffsets.some((v) => Math.abs(v) > 0.2);
      if (!genesis.step3SubstrateSelected) {
        desc.textContent = '👇 请先挑一种底泥倾倒进缸底，选好后再用手指抹出高低地形。';
      } else {
        desc.textContent = isSubstrateFlat
          ? `✓ 已铺好底泥！直接在画布泥床划涂出高坡与小溪谷。`
          : `✓ 已捏出你的溪谷地形，可继续微调或进入下一步。`;
      }
      sheet.appendChild(desc);
      appendGroupLabel(sheet, '① 选一层泥土底床（点选看铺沙动画）');
      const subs: Array<{ id: SubstrateType; label: string }> = [
        { id: 'river_sand', label: '🏖 纯净溪沙 (水清少长藻)' },
        { id: 'aquasoil', label: '⚫ 火山黑土 (肥沃助长水草)' },
        { id: 'humus_akadama', label: '🟤 腐殖赤玉泥 (适合苔藓兰花)' },
      ];
      for (const s of subs) {
        const active = genesis.step3SubstrateSelected && genesis.recipe.substrate === s.id;
        makeOpt(active ? `✓ ${s.label}` : s.label, active, () => {
          genesis.setSubstrate(s.id);
          audio.playSandSculpt();
        });
      }
      if (genesis.step3SubstrateSelected) {
        makeOpt(isSubstrateFlat ? '🏔 已拉平' : '🏔 一键拉平重新塑形', isSubstrateFlat, () => {
          genesis.flattenSubstrate();
          genesis.needsRebake = false;
          rebakeGenesisWorld(false);
          audio.playSandSculpt();
          showToast('🏔 已将底泥重新拉平');
        });
      }
      sheet.appendChild(opts);
    } else if (step === 4) {
      desc.textContent = !genesis.step4HardscapeSelected
        ? '👇 挑一块木石骨架放进缸里，看看它缓缓落座的造景氛围。'
        : '✓ 骨架已就位！可换不同木石、调整瀑布左右位置，或轻拖画布微移。';
      sheet.appendChild(desc);
      appendGroupLabel(sheet, '① 挑一块主心骨木石（点选落座入景）');
      const hardRow = document.createElement('div');
      hardRow.className = 'genesis-options';
      const hards: Array<{ id: HardscapeType; label: string }> = [
        { id: 'azalea_wood', label: '🪵 盘根沉木 (柔美温润水色)' },
        { id: 'seiryu_cliff', label: '⛰ 青龙石峡谷 (硬朗峭壁)' },
        { id: 'lava_cavern', label: '🌋 火山溶洞 (虾蛙最爱躲藏)' },
      ];
      for (const h of hards) {
        const active = genesis.step4HardscapeSelected && genesis.recipe.hardscape === h.id;
        makeOptInto(hardRow, active ? `✓ ${h.label}` : h.label, active, () => {
          genesis.setHardscape(h.id);
          genesis.spawnHardscapeDust(world.waterfallX);
          audio.playHardscapeDrop();
        });
      }
      sheet.appendChild(hardRow);

      appendGroupLabel(sheet, '② 选小瀑布从哪边流下来');
      const layoutRow = document.createElement('div');
      layoutRow.className = 'genesis-options';
      const layouts: Array<{ v: 0 | 1 | 2; label: string }> = [
        { v: 0, label: '左侧飞瀑' },
        { v: 1, label: '中央双瀑' },
        { v: 2, label: '右侧幽涧' },
      ];
      for (const ly of layouts) {
        makeOptInto(layoutRow, ly.label, genesis.recipe.hardscapeVariant === ly.v, () => {
          genesis.setHardscapeVariant(ly.v);
          genesis.spawnHardscapeDust(world.waterfallX);
          audio.playHardscapeDrop();
        });
      }
      sheet.appendChild(layoutRow);

      appendGroupLabel(sheet, '③ 选缸里最吸睛的主景焦点');
      const focalRow = document.createElement('div');
      focalRow.className = 'genesis-options';
      const focals: Array<{ id: FocalFeature; label: string }> = [
        { id: 'tiered_falls', label: '🌊 叠瀑水潭' },
        { id: 'wood_arch', label: '🌉 古木拱桥' },
        { id: 'grotto_pool', label: '🕳 荧光石窟' },
      ];
      for (const fc of focals) {
        makeOptInto(focalRow, fc.label, genesis.recipe.focalFeature === fc.id, () => {
          genesis.setFocalFeature(fc.id);
          genesis.spawnHardscapeDust(world.waterfallX);
          audio.playHardscapeDrop();
        });
      }
      sheet.appendChild(focalRow);

      appendGroupLabel(sheet, '④ 选立体背板材质（低饱和景深协调，可随心换搭）');
      const wallRow = document.createElement('div');
      wallRow.className = 'genesis-options';
      const recommendedWall = resolveBackWallStyle(genesis.recipe.hardscape);
      const activeWall = resolveBackWallStyle(genesis.recipe.hardscape, genesis.recipe.backWallStyle);
      const wallOpts: Array<{ id: BackWallStyle; label: string }> = [
        { id: 'bark_fiber', label: '🪵 树皮植纤' },
        { id: 'slate_cliff', label: '⛰ 溪谷岩壁' },
        { id: 'volcanic_wall', label: '🌋 火山溶岩' },
      ];
      for (const bw of wallOpts) {
        const tag = bw.id === recommendedWall ? `${bw.label} (推荐)` : bw.label;
        makeOptInto(
          wallRow,
          activeWall === bw.id ? `✓ ${tag}` : tag,
          activeWall === bw.id,
          () => {
            genesis.setBackWallStyle(bw.id);
            audio.playHardscapeDrop();
          },
          `btn-step4-backwall-${bw.id}`
        );
      }
      sheet.appendChild(wallRow);
    } else if (step === 5) {
      desc.textContent =
        genesis.waterFillLevel >= 0.99
          ? `✓ 水位已注满，下面可以切换瀑布水流快慢！`
          : `${guide.plainSubtitle} 当前水位 ${Math.round(genesis.waterFillLevel * 100)}%。`;
      sheet.appendChild(desc);
      appendGroupLabel(sheet, '① 选注入什么样的水');
      const waterSources: Array<{ id: WaterSourceType; label: string }> = [
        { id: 'rainwater', label: '🌧 柔软雨水 (适合灯鱼小青蛙)' },
        { id: 'spring_mineral', label: '💧 矿泉溪水 (清透显螺甲)' },
      ];
      for (const ws of waterSources) {
        const wb = document.createElement('button');
        wb.className = `pill-btn${genesis.recipe.waterSource === ws.id ? ' active' : ''}`;
        wb.textContent = ws.label;
        wb.addEventListener('click', () => {
          audio.initOnGesture();
          genesis.setWaterSource(ws.id);
          showToast(
            ws.id === 'rainwater'
              ? '🌧 雨水 · 温润茶翠水色，柔和低矿适合鱼蛙'
              : '💧 矿泉溪水 · 清冽琉璃蓝水色，光斑晶透'
          );
          renderHud();
        });
        opts.appendChild(wb);
      }
      sheet.appendChild(opts);

      const valve = document.createElement('button');
      valve.id = 'btn-fill-valve';
      valve.className = `hold-valve-btn${genesis.isFillingWater ? ' active' : ''}`;
      valve.textContent =
        genesis.waterFillLevel >= 0.99
          ? '✓ 水位已满（下方调节瀑布快慢）'
          : `👇 长按这里注水成瀑 (${Math.round(genesis.waterFillLevel * 100)}%)`;
      const startHold = (e: Event) => {
        e.preventDefault();
        audio.initOnGesture();
        genesis.setFillingWater(true);
        valve.classList.add('active');
        audio.setWaterFillFlow(1);
      };
      const endHold = () => {
        if (!genesis.isFillingWater) return;
        genesis.setFillingWater(false);
        valve.classList.remove('active');
        audio.setWaterFillFlow(0);
        renderHud();
      };
      valve.addEventListener('pointerdown', startHold);
      valve.addEventListener('pointerup', endHold);
      valve.addEventListener('pointerleave', endHold);
      valve.addEventListener('pointercancel', endHold);
      sheet.appendChild(valve);

      const flowOpts = document.createElement('div');
      flowOpts.className = 'genesis-options';
      flowOpts.style.marginTop = '8px';
      const flows: Array<{ id: FlowLevel; label: string }> = [
        { id: 'still', label: '静潭微流' },
        { id: 'waterfall_mid', label: '中速秘瀑' },
        { id: 'rapids', label: '高氧急流' },
      ];
      for (const fl of flows) {
        const fb = document.createElement('button');
        fb.className = `pill-btn${genesis.recipe.flowLevel === fl.id ? ' active' : ''}`;
        fb.textContent = fl.label;
        fb.addEventListener('click', () => {
          audio.initOnGesture();
          genesis.setFlowLevel(fl.id);
          eco.flowIntensity = fl.id === 'rapids' ? 1.5 : fl.id === 'waterfall_mid' ? 1.0 : 0.35;
          if (genesis.waterFillLevel < 0.08) {
            showToast(`已设「${fl.label}」，长按上方水阀注水看实景`);
          } else {
            showToast(
              fl.id === 'rapids'
                ? '🌊 高氧急流 · 溶氧最足，适合喜氧鱼虾'
                : fl.id === 'waterfall_mid'
                  ? '🌊 中速秘瀑 · 溪瀑潺潺，溶氧均衡'
                  : '🌊 静潭微流 · 水面如镜，倒影最安静'
            );
          }
          renderHud();
        });
        flowOpts.appendChild(fb);
      }
      sheet.appendChild(flowOpts);
    } else if (step === 6) {
      const floraCount = genesis.recipe.starterFlora.length;
      const heldCount = activeStep6Seedling ? eco.getStep6FloraCount(activeStep6Seedling) : 0;
      const heldCap = activeStep6Seedling ? STEP6_FLORA_CAPS[activeStep6Seedling] : 0;
      desc.textContent = activeStep6Seedling
        ? `👆 正在点种当前幼苗（${heldCount}/${heldCap}）：轻点缸内对应位置添加或挪位，再点下方按钮可移出此品种。`
        : floraCount > 0 || genesis.mossStrokes > 0
          ? `✓ 已选 ${floraCount}/${genesis.maxCuratedFlora} 种花草、涂抹 ${genesis.mossStrokes} 处绿苔（主景限2株 · 点缀限3株 · 水草限5丛）。`
          : `👇 第 6 步从一片空白开始：滴加益生菌、精选至多 ${genesis.maxCuratedFlora} 种花草并在画布点种（主景限2株 · 点缀限3株 · 水草限5丛）！`;
      sheet.appendChild(desc);

      appendGroupLabel(sheet, '① 滴几份净水小帮手（不加会有浑水或发霉差异）');
      const micRow = document.createElement('div');
      micRow.className = 'genesis-options';
      const mics: Array<{ id: MicrobePioneer; label: string }> = [
        { id: 'nitrifier', label: '🧪 透明益生菌 (更快养清)' },
        { id: 'springtail', label: '🪲 小白跳虫 (压制白霉)' },
        { id: 'biolum_spore', label: '🍄 萤光小菇 (夜里发光)' },
      ];
      for (const m of mics) {
        const active = genesis.recipe.microbePioneers.indexOf(m.id) !== -1;
        makeOptInto(micRow, active ? `✓ ${m.label}` : m.label, active, () => {
          const added = genesis.toggleMicrobePioneer(m.id);
          audio.playMicrobeDrop();
          showToast(
            added
              ? `✓ 已滴入「${m.label.split(' ')[1]}」，微粒正飘落菌床`
              : `已暂缓添加「${m.label.split(' ')[1]}」（可在第 7 步感受差异）`
          );
        });
      }
      sheet.appendChild(micRow);

      const upperIds: StarterFloraId[] = ['orchid', 'bromeliad', 'monstera', 'pitcher'];
      const upperCount = genesis.recipe.starterFlora.filter((id) => upperIds.indexOf(id) !== -1).length;
      const lowerCount = floraCount - upperCount;
      appendGroupLabel(
        sheet,
        `② 精选花草 (${floraCount}/${genesis.maxCuratedFlora}) · 上层冠层 ${upperCount} · 水下/岸边 ${lowerCount}`
      );
      if (floraCount > 0 && upperCount === 0) {
        const nudge = document.createElement('div');
        nudge.className = 'genesis-desc';
        nudge.textContent = '💡 缸顶暂时空旷，建议至少点选 1 株「顶层冠层」花草让上下层次更饱满';
        sheet.appendChild(nudge);
      }
      const flGroups: Array<{ groupLabel: string; items: Array<{ id: StarterFloraId; label: string }> }> = [
        {
          groupLabel: '②-A 顶层与树冠绿意（防缸顶空旷）',
          items: [
            { id: 'orchid', label: '🦋 附生兰花 (引闪蝶)' },
            { id: 'bromeliad', label: '🌺 积水凤梨 (蛙澡堂)' },
            { id: 'monstera', label: '🌿 龟背竹阔叶' },
            { id: 'pitcher', label: '🪴 悬挂猪笼草' },
          ],
        },
        {
          groupLabel: '②-B 水底吸氮与岸边小品',
          items: [
            { id: 'rotala', label: '🌿 红宫廷 (强吸氮)' },
            { id: 'vallisneria', label: '🌾 苦草 (飘逸净水)' },
            { id: 'carpet', label: '🍀 矮珍珠草坪' },
            { id: 'flytrap', label: '🪲 捕蝇草 (会抓虫)' },
          ],
        },
      ];
      for (const grp of flGroups) {
        appendGroupLabel(sheet, grp.groupLabel);
        const floraRow = document.createElement('div');
        floraRow.className = 'genesis-options';
        for (const f of grp.items) {
          const active = genesis.recipe.starterFlora.indexOf(f.id) !== -1;
          const holding = activeStep6Seedling === f.id;
          const spCount = eco.getStep6FloraCount(f.id);
          const spCap = STEP6_FLORA_CAPS[f.id];
          const shortName = f.label.split(' ')[1];
          const fb = document.createElement('button');
          fb.className = `pill-btn${holding || active ? ' active' : ''}`;
          fb.textContent = holding
            ? `🌱 点缸种:${shortName} (${spCount}/${spCap})`
            : active
              ? `✓ ${f.label} (${spCount}/${spCap})`
              : f.label;
          fb.addEventListener('click', () => {
            audio.initOnGesture();
            if (active && activeStep6Seedling === f.id) {
              genesis.toggleStarterFlora(f.id, true);
              activeStep6Seedling = null;
              eco.removeStep6FloraSpecies(f.id);
              showToast(`已从首发阵容移出「${shortName}」（其他已种植物保持不变）`);
            } else {
              const res = active
                ? 'added'
                : genesis.addStarterFloraIfRoom(f.id, true);
              if (res === 'full') {
                showToast(`首发苗床限选 ${genesis.maxCuratedFlora} 种以保美感！再点已选种类可移出腾位`);
                return;
              }
              activeStep6Seedling = f.id;
              if (f.id === 'carpet') genesis.needsRebake = true;
              eco.ensureStep6FloraSeeded(
                f.id,
                genesis.recipe.microbePioneers.indexOf('biolum_spore') !== -1
              );
              const nowCount = eco.getStep6FloraCount(f.id);
              audio.playPlantSilt();
              showToast(`已拿起「${shortName}」(${nowCount}/${spCap}) · 轻点缸内可继续点种或挪位`);
            }
            renderHud();
          });
          floraRow.appendChild(fb);
        }
        sheet.appendChild(floraRow);
      }
      const presetRow = document.createElement('div');
      presetRow.className = 'genesis-options';
      const autoBtn = document.createElement('button');
      autoBtn.id = 'btn-step6-classic';
      autoBtn.className = 'pill-btn primary-glow';
      autoBtn.textContent = '✨ 一键上下层次经典搭配';
      autoBtn.addEventListener('click', () => {
        audio.initOnGesture();
        genesis.applyClassicFloraPreset();
        activeStep6Seedling = null;
        eco.applyStarterFlora(
          genesis.recipe.starterFlora,
          false,
          genesis.recipe.microbePioneers.indexOf('biolum_spore') !== -1
        );
        audio.playPlantSilt();
        showToast('✨ 已帮你配好「红宫廷 + 小水榕 + 凤梨 + 兰花」上下立体搭配');
        renderHud();
      });
      presetRow.appendChild(autoBtn);
      sheet.appendChild(presetRow);
    } else {
      const snap = genesis.getCyclingSnapshot();
      lastTimelapseDoneRendered = snap.isCycled;

      const topRow = document.createElement('div');
      topRow.className = 'cycling-top-row';
      const banner = document.createElement('div');
      banner.className = 'timelapse-banner';
      banner.textContent = snap.statusHeadline;
      timelapseBannerEl = banner;

      const dial = document.createElement('div');
      dial.className = 'time-dial';
      const scales: CyclingTimeScale[] = [1, 10, 60];
      for (const sc of scales) {
        const db = document.createElement('button');
        db.id = `btn-cycle-${sc}x`;
        db.className = `opt-pill${snap.timeScale === sc ? ' active' : ''}`;
        db.textContent = `${sc}×`;
        db.addEventListener('click', () => {
          audio.initOnGesture();
          genesis.setCyclingTimeScale(sc);
          audio.playMossTap();
          renderHud();
        });
        dial.appendChild(db);
      }
      topRow.appendChild(banner);
      topRow.appendChild(dial);
      sheet.appendChild(topRow);

      // Lab Sparkline Chart + Live NH3/NO2/NO3/O2 Reagent Readout
      const labCard = document.createElement('div');
      labCard.className = 'cycling-lab-card';
      const spark = document.createElement('canvas');
      spark.id = 'cycling-sparkline';
      spark.width = 148;
      spark.height = 44;
      spark.className = 'cycling-sparkline';
      cyclingChartCanvas = spark;

      const metrics = document.createElement('div');
      metrics.className = 'cycling-metrics';
      const mNh3 = document.createElement('span');
      const mNo2 = document.createElement('span');
      const mNo3 = document.createElement('span');
      const mO2Ph = document.createElement('span');
      cyclingMetricNh3El = mNh3;
      cyclingMetricNo2El = mNo2;
      cyclingMetricNo3El = mNo3;
      cyclingMetricO2PhEl = mO2Ph;
      metrics.appendChild(mNh3);
      metrics.appendChild(mNo2);
      metrics.appendChild(mNo3);
      metrics.appendChild(mO2Ph);

      labCard.appendChild(spark);
      labCard.appendChild(metrics);
      sheet.appendChild(labCard);

      // 5 Interactive Creator Interventions
      const actionsBar = document.createElement('div');
      actionsBar.className = 'cycling-actions';

      const nitBtn = document.createElement('button');
      nitBtn.id = 'btn-cycle-nitrifier';
      nitBtn.className = 'opt-pill';
      nitBtn.textContent = '🧪 滴硝化菌';
      nitBtn.addEventListener('click', () => {
        audio.initOnGesture();
        const r = genesis.applyCyclingNitrifier();
        if (r.ok) audio.playMicrobeDrop();
        showToast(r.message);
        updateCyclingTelemetryDom(genesis.getCyclingSnapshot());
      });
      cyclingBtnNitrifierEl = nitBtn;

      const wcBtn = document.createElement('button');
      wcBtn.id = 'btn-cycle-waterchange';
      wcBtn.className = 'opt-pill';
      wcBtn.textContent = '💧 换水25%';
      wcBtn.addEventListener('click', () => {
        audio.initOnGesture();
        const r = genesis.applyCyclingWaterChange();
        if (r.ok) {
          audio.playWaterDrop();
          eco.ripples.push({ x: 320, radius: 2, age: 0, life: 0.7 });
        }
        showToast(r.message);
        updateCyclingTelemetryDom(genesis.getCyclingSnapshot());
      });
      cyclingBtnWaterChangeEl = wcBtn;

      const crewBtn = document.createElement('button');
      crewBtn.id = 'btn-cycle-cleanup';
      crewBtn.className = `opt-pill${snap.cleanupCrewDeployed ? ' active' : ''}`;
      crewBtn.textContent = snap.cleanupCrewDeployed ? '✓ 🦐 虾螺巡检中' : '🦐 先遣虾螺';
      crewBtn.addEventListener('click', () => {
        audio.initOnGesture();
        const r = genesis.applyCyclingCleanupCrew();
        eco.applyStarterFauna(
          genesis.cycledFaunaUnlocked,
          false,
          genesis.recipe.microbePioneers.indexOf('biolum_spore') !== -1
        );
        audio.playWaterDrop();
        showToast(r.message);
        renderHud();
      });
      cyclingBtnCleanupEl = crewBtn;

      const aerBtn = document.createElement('button');
      aerBtn.id = 'btn-cycle-aeration';
      aerBtn.className = `opt-pill${snap.aerationBoosted ? ' active' : ''}`;
      aerBtn.textContent = '🌊 强瀑增氧';
      aerBtn.addEventListener('click', () => {
        audio.initOnGesture();
        const on = genesis.toggleCyclingAeration();
        audio.playMossTap();
        showToast(on ? '🌊 已增强瀑流曝气，溶氧与硝化速率提升' : '已恢复常规瀑流速度');
        renderHud();
      });

      const dimBtn = document.createElement('button');
      dimBtn.id = 'btn-cycle-dim';
      dimBtn.className = `opt-pill${snap.lightDimmed ? ' active' : ''}`;
      dimBtn.textContent = '🌙 柔光抑藻';
      dimBtn.addEventListener('click', () => {
        audio.initOnGesture();
        const on = genesis.toggleCyclingDimLight();
        step7TrialLight = null;
        audio.playMossTap();
        showToast(on ? '🌙 已调低光强，褐藻增殖速率减少 65%' : '☀️ 已恢复自然漫射光照');
        renderHud();
      });

      actionsBar.appendChild(nitBtn);
      actionsBar.appendChild(wcBtn);
      actionsBar.appendChild(crewBtn);
      actionsBar.appendChild(aerBtn);
      actionsBar.appendChild(dimBtn);
      sheet.appendChild(actionsBar);

      const alertEl = document.createElement('div');
      alertEl.className = 'cycling-alert';
      alertEl.style.display = 'none';
      cyclingAlertEl = alertEl;
      sheet.appendChild(alertEl);

      const tipEl = document.createElement('div');
      tipEl.className = 'genesis-desc cycling-tip';
      cyclingTipEl = tipEl;
      sheet.appendChild(tipEl);

      appendGroupLabel(
        sheet,
        `⚖️ 初期生态承载：${genesis.getStep7BioLoad().toFixed(1)} / 4.5（按承载点取舍搭配，不能全塞）`
      );
      const fnOpts: Array<{ id: StarterFaunaId; label: string; load: string }> = [
        { id: 'shrimp', label: '🦐 樱花虾', load: '0.5' },
        { id: 'snail', label: '🐌 神秘螺', load: '0.5' },
        { id: 'tetra', label: '🐟 红绿灯鱼', load: '1.0' },
        { id: 'vampire_crab', label: '🦀 吸血鬼蟹', load: '1.0' },
        { id: 'stiphodon_goby', label: '🐡 攀岩虾虎', load: '1.0' },
        { id: 'cobalt_frog', label: '🐸 钴蓝蛙', load: '1.5' },
        { id: 'golden_frog', label: '🐸 黄金蛙', load: '1.5' },
        { id: 'fire_newt', label: '🦎 红腹蝾螈', load: '1.5' },
      ];
      for (const fn of fnOpts) {
        const active = genesis.cycledFaunaUnlocked.indexOf(fn.id) !== -1;
        makeOpt(active ? `✓ ${fn.label} (${fn.load})` : `${fn.label} (${fn.load})`, active, () => {
          const res = genesis.toggleStep7Fauna(fn.id);
          if (res.overCapacity) {
            showToast(`⚖️ 初期生态承载已满 (4.5/4.5)！先取消一种生灵再换搭吧`);
            return;
          }
          eco.applyStarterFauna(
            genesis.cycledFaunaUnlocked,
            false,
            genesis.recipe.microbePioneers.indexOf('biolum_spore') !== -1
          );
          audio.playWaterDrop();
          if (res.toxicRisk) {
            showToast('⚠️ 氨氮/亚硝酸盐未归零！已触发应激预警，请换水或等待闭环');
          }
        });
      }
      sheet.appendChild(opts);

      const causalEl = document.createElement('div');
      causalEl.className = 'causal-review';
      causalEl.style.display = 'none';
      cyclingCausalEl = causalEl;
      sheet.appendChild(causalEl);

      const nameInp = document.createElement('input');
      nameInp.className = 'name-input';
      nameInp.type = 'text';
      nameInp.maxLength = 18;
      nameInp.value = genesis.recipe.name;
      nameInp.placeholder = '为你的世界命名...';
      nameInp.addEventListener('input', () => {
        genesis.recipe.name = nameInp.value.trim() || '青苔秘境 #01';
      });
      sheet.appendChild(nameInp);

      updateCyclingTelemetryDom(snap);
    }

    const nav = document.createElement('div');
    nav.className = 'genesis-nav';

    if (step > 1) {
      const prevBtn = document.createElement('button');
      prevBtn.id = 'btn-genesis-prev';
      prevBtn.className = 'pill-btn';
      prevBtn.textContent = '← 上一步';
      prevBtn.addEventListener('click', () => {
        genesis.goPrevStep();
        renderHud();
      });
      nav.appendChild(prevBtn);
    } else {
      const spacer = document.createElement('span');
      nav.appendChild(spacer);
    }

    if (step < 7) {
      const nextBtn = document.createElement('button');
      nextBtn.id = 'btn-genesis-next';
      nextBtn.className = 'pill-btn primary-glow';
      nextBtn.textContent = step === 6 ? '进入养水演化 →' : '下一步 →';
      nextBtn.addEventListener('click', () => {
        audio.initOnGesture();
        genesis.goNextStep();
        renderHud();
      });
      nav.appendChild(nextBtn);
    } else {
      const snapNow = genesis.getCyclingSnapshot();
      const finishBtn = document.createElement('button');
      finishBtn.id = 'btn-genesis-launch';
      finishBtn.className = `pill-btn${snapNow.isCycled ? ' primary-glow' : ''}`;
      finishBtn.textContent = snapNow.isCycled ? '✨ 水清气稳 · 开启造物主纪元' : '⚠️ 提前强行开缸';
      finishBtn.addEventListener('click', () => {
        audio.initOnGesture();
        launchPlayWorld();
      });
      cyclingLaunchBtnEl = finishBtn;
      nav.appendChild(finishBtn);
    }

    sheet.appendChild(nav);
    hudRoot.appendChild(sheet);
    if (worldMenuOpen) {
      renderWorldSlotsModal('genesis');
    }
  };

  const renderPlayHud = () => {
    if (pureObserve) {
      const topSpacer = document.createElement('div');
      const exitBtn = document.createElement('button');
      exitBtn.className = 'pill-btn pure-exit';
      exitBtn.textContent = '退出纯享';
      exitBtn.addEventListener('click', () => {
        pureObserve = false;
        audio.setAmbientBoost(false);
        void platformBridge.setKeepScreenOn(false);
        renderHud();
      });
      hudRoot.appendChild(topSpacer);
      hudRoot.appendChild(exitBtn);
      return;
    }

    const dashActive = isDashboardEcoLensMode(ecoLensMode);
    if (isDashboardEcoLensMode(ecoLensMode)) {
      const dashPanel = createEcoDashboardPanel(buildEcoLensSnapshot(), ecoLensMode, {
        onSwitchMode: setEcoLensModeWithToast,
        onAction: handleEcoDashboardAction,
      });
      if (dashPanel) {
        hudRoot.appendChild(dashPanel);
      }
      const topPlaceholder = document.createElement('div');
      hudRoot.appendChild(topPlaceholder);
    } else {
      const top = document.createElement('div');
      top.className = 'hud-top play-top';

      const { plain: plainStatus, subline } = getPlainPlayStatus();
      const badge = createPlayTopBadgeElement(
        {
          tankName: world.recipe.name,
          comfortText: plainStatus.needsCareHint ? '需照料' : `惬意 ${lastSweetSpotScore}`,
          isWarn: Boolean(plainStatus.needsCareHint),
          subline,
        },
        () => {
          if (plainStatus.needsCareHint) {
            showToast(plainStatus.needsCareHint);
          } else {
            showToast(`生灵舒适度 ${lastSweetSpotScore} · ${plainStatus.airComfortText}（点开生态透视镜可看专业仪表台）`);
          }
        }
      );
      if (badge) {
        badge.classList.add('hud-interactive');
        const subEl = badge.querySelector('.tank-badge-sub');
        if (subEl) subEl.id = 'eco-subline';
        const chipEl = badge.querySelector('.comfort-chip');
        if (chipEl) chipEl.id = 'btn-sweetspot-chip';
      }

      const actions = document.createElement('div');
      actions.className = 'top-actions';

      const lensBtn = document.createElement('button');
      lensBtn.id = 'btn-ecolens';
      lensBtn.className = `icon-pill${ecoLensMode !== 'off' ? ' active' : ''}`;
      lensBtn.title = '生态透视镜 / 专业仪表台';
      setIconLabel(lensBtn, 'lens', undefined, 17);
      lensBtn.addEventListener('click', () => {
        setEcoLensModeWithToast(ecoLensMode === 'off' ? lastActiveEcoLensMode : 'off');
      });

      const muteBtn = document.createElement('button');
      muteBtn.id = 'btn-play-mute';
      muteBtn.className = `icon-pill${audio.isMuted() ? '' : ' active'}`;
      muteBtn.title = audio.isMuted() ? '解除静音' : '一键静音';
      setIconLabel(muteBtn, audio.isMuted() ? 'mute' : 'unmute', undefined, 17);
      muteBtn.addEventListener('click', () => {
        audio.initOnGesture();
        audio.setMuted(!audio.isMuted());
        renderHud();
      });

      const snapBtn = document.createElement('button');
      snapBtn.id = 'btn-snapshot';
      snapBtn.className = 'icon-pill';
      snapBtn.title = '生态留影明信片';
      setIconLabel(snapBtn, 'camera', undefined, 17);
      snapBtn.addEventListener('click', () => {
        postcardDataUrl = renderer.exportPostcard(postcardType, buildPostcardMeta());
        renderHud();
      });

      const ccBtn = document.createElement('button');
      ccBtn.id = 'btn-control-center';
      ccBtn.className = `icon-pill${ccModalOpen ? ' active' : ''}`;
      ccBtn.title = '控制中心';
      setIconLabel(ccBtn, 'control_center', undefined, 17);
      ccBtn.addEventListener('click', () => {
        if (ccModalOpen) {
          closeControlCenter(true);
        } else {
          openControlCenter();
        }
      });

      actions.appendChild(lensBtn);
      actions.appendChild(muteBtn);
      actions.appendChild(snapBtn);
      actions.appendChild(ccBtn);
      if (badge) top.appendChild(badge);
      top.appendChild(actions);
      hudRoot.appendChild(top);
    }

    const bottom = document.createElement('div');
    bottom.className = 'hud-bottom';

    const sub = document.createElement('div');
    sub.className = 'sub-tray';

    if (toolMode === 'feed') {
      const pBtn = document.createElement('button');
      pBtn.className = `pill-btn${feedType === 'pellet' ? ' active' : ''}`;
      pBtn.textContent = '🐟 撒鱼虾粮 (点水)';
      pBtn.addEventListener('click', () => {
        feedType = 'pellet';
        renderHud();
      });

      const fBtn = document.createElement('button');
      fBtn.className = `pill-btn${feedType === 'fly' ? ' active' : ''}`;
      fBtn.textContent = '🪰 放果蝇 (点陆引蛙/草)';
      fBtn.addEventListener('click', () => {
        feedType = 'fly';
        renderHud();
      });
      sub.appendChild(pBtn);
      sub.appendChild(fBtn);
    } else if (toolMode === 'prune' || toolMode === 'plant') {
      const pruneSubBtn = document.createElement('button');
      pruneSubBtn.id = 'btn-garden-prune';
      pruneSubBtn.className = `pill-btn${toolMode === 'prune' ? ' active' : ''}`;
      pruneSubBtn.textContent = '✂️ 修剪';
      pruneSubBtn.addEventListener('click', () => {
        toolMode = 'prune';
        lastGardenTool = 'prune';
        eco.releaseBrush();
        showToast('划过水草或垂藤即可咔嚓剪枝，断枝将转化为扩繁插条');
        renderHud();
      });

      const plantSubBtn = document.createElement('button');
      plantSubBtn.id = 'btn-garden-plant';
      plantSubBtn.className = `pill-btn${toolMode === 'plant' ? ' active' : ''}`;
      plantSubBtn.textContent = '🌱 种草';
      plantSubBtn.addEventListener('click', () => {
        toolMode = 'plant';
        lastGardenTool = 'plant';
        eco.releaseBrush();
        showToast('点水底插草，或选苔藓轻刷木石顶面');
        renderHud();
      });

      sub.appendChild(pruneSubBtn);
      sub.appendChild(plantSubBtn);

      if (toolMode === 'prune') {
        const hint = document.createElement('button');
        hint.className = 'pill-btn';
        hint.textContent = '划过水草/垂藤即可剪枝扩繁';
        sub.appendChild(hint);
      } else {
        const opts: Array<{ id: PlantChoice; label: string; unlimited?: boolean }> = [
          { id: 'rotala', label: '🌿 红宫廷' },
          { id: 'vallisneria', label: '🌾 苦草' },
          { id: 'anubias', label: '🍀 小水榕' },
          { id: 'fern_vine', label: '🪴 垂吊藤' },
          { id: 'moss', label: '🟢 点苔藓', unlimited: true },
        ];
        for (const o of opts) {
          const b = document.createElement('button');
          const stock = cuttingsBasket[o.id] || 0;
          const empty = !o.unlimited && stock <= 0;
          b.className = `pill-btn${plantChoice === o.id ? ' active' : ''}`;
          if (empty) b.style.opacity = '0.52';
          b.textContent = o.unlimited ? `${o.label} (孢子)` : `${o.label} (${stock})`;
          b.addEventListener('click', () => {
            plantChoice = o.id;
            if (empty) {
              showToast(`「${o.label.split(' ')[1]}」暂无插条库存，先切「✂️ 修剪」剪枝即可扩繁`);
            }
            renderHud();
          });
          sub.appendChild(b);
        }
      }
    } else if (toolMode === 'care') {
      const stats = eco.getAverageAlgaeAndFog();
      const scrubPill = document.createElement('button');
      scrubPill.id = 'btn-scrub-pill';
      scrubPill.className = 'pill-btn active';
      scrubPill.textContent = `🧽 拖动擦缸 (藻${stats.algaePct}% · 雾${stats.fogPct}%)`;

      const mistBtn = document.createElement('button');
      mistBtn.className = 'pill-btn';
      mistBtn.textContent = '💦 长按喷雾';
      const startMist = (ev: Event) => {
        ev.preventDefault();
        mistBtn.classList.add('active');
        eco.isMisting = true;
        audio.setMisting(true);
        recordStarter('mist');
      };
      const stopMist = () => {
        mistBtn.classList.remove('active');
        eco.isMisting = false;
        audio.setMisting(false);
      };
      mistBtn.addEventListener('pointerdown', startMist);
      mistBtn.addEventListener('pointerup', stopMist);
      mistBtn.addEventListener('pointerleave', stopMist);
      mistBtn.addEventListener('pointercancel', stopMist);

      const fanBtn = document.createElement('button');
      fanBtn.className = 'pill-btn';
      fanBtn.textContent = '🍃 长按起风';
      const startFan = (ev: Event) => {
        ev.preventDefault();
        fanBtn.classList.add('active');
        eco.isFanning = true;
        audio.setFanning(true);
      };
      const stopFan = () => {
        fanBtn.classList.remove('active');
        eco.isFanning = false;
        audio.setFanning(false);
      };
      fanBtn.addEventListener('pointerdown', startFan);
      fanBtn.addEventListener('pointerup', stopFan);
      fanBtn.addEventListener('pointerleave', stopFan);
      fanBtn.addEventListener('pointercancel', stopFan);

      const wcPlayBtn = document.createElement('button');
      wcPlayBtn.id = 'btn-care-water-change';
      wcPlayBtn.className = 'pill-btn';
      const wcRem = Math.max(0, Math.ceil(12 - (performance.now() - lastPlayWaterChangeAt) / 1000));
      wcPlayBtn.textContent = lastPlayWaterChangeAt > 0 && wcRem > 0 ? `💧 缓冲 (${wcRem}s)` : '💧 轻换水25%';
      wcPlayBtn.addEventListener('click', () => {
        audio.initOnGesture();
        const nowMs = performance.now();
        if (lastPlayWaterChangeAt > 0 && nowMs - lastPlayWaterChangeAt < 12000) {
          showToast('💧 刚换过新水，稍等几秒让生灵适应水温水质');
          return;
        }
        lastPlayWaterChangeAt = nowMs;
        eco.setWaterChemistry(
          Math.max(0.01, eco.ammoniaLevel * 0.65),
          Math.max(0.01, eco.nitriteLevel * 0.65),
          Math.min(9.2, eco.dissolvedO2 + 0.55)
        );
        eco.waterBloom = Math.max(0.01, eco.waterBloom * 0.68);
        microCrises.greenWater = Math.max(0, microCrises.greenWater * 0.68);
        eco.ripples.push({ x: 320, radius: 2, age: 0, life: 0.8 });
        audio.playWaterDrop();
        showToast('💧 已轻换 25% 新水：氨氮/浑水明显回落，水体更清透');
        renderHud();
      });

      const pureBtn = document.createElement('button');
      pureBtn.className = 'pill-btn';
      pureBtn.textContent = '🎧 纯享';
      pureBtn.addEventListener('click', () => {
        audio.initOnGesture();
        audio.setAmbientBoost(true);
        void platformBridge.setKeepScreenOn(true);
        pureObserve = true;
        renderHud();
      });

      sub.appendChild(scrubPill);
      sub.appendChild(wcPlayBtn);
      sub.appendChild(mistBtn);
      sub.appendChild(fanBtn);
      sub.appendChild(pureBtn);
    }

    const evalStarter = evaluateStarterChecklist(starterChecklist);
    if (evalStarter.shouldShow) {
      const strip = document.createElement('div');
      strip.id = 'starter-checklist-strip';
      strip.className = 'sub-tray starter-strip';
      const promptPill = document.createElement('button');
      promptPill.className = 'pill-btn active';
      promptPill.textContent = `🌱 新手小事 (${evalStarter.completedCount}/3) · ${evalStarter.nextPrompt}`;
      promptPill.addEventListener('click', () => {
        if (!starterChecklist.tappedCritter) toolMode = 'observe';
        else if (!starterChecklist.fedOnce) toolMode = 'feed';
        else toolMode = 'care';
        renderHud();
      });
      const skipStarter = document.createElement('button');
      skipStarter.id = 'btn-starter-dismiss';
      skipStarter.className = 'icon-pill';
      skipStarter.title = '先收起引导';
      setIconLabel(skipStarter, 'close', undefined, 13);
      skipStarter.addEventListener('click', () => recordStarter('dismiss'));
      strip.appendChild(promptPill);
      strip.appendChild(skipStarter);
      bottom.appendChild(strip);
    } else if (toolMode === 'observe') {
      const { clean } = getPlainPlayStatus();
      const causal = diagnoseEcologyCausal({
        greenWater: microCrises.greenWater,
        whiteMold: microCrises.whiteMold,
        algaePct: clean.algaePct,
        fogPct: clean.fogPct,
        humidityPct: eco.humidityPct,
        dissolvedO2: eco.dissolvedO2,
        nh3: eco.ammoniaLevel,
        nitrite: eco.nitriteLevel,
        tempC: waterTempC,
      });
      const navigateToTarget = (target: WishTargetTool) => {
        if (target === 'control_center') {
          openControlCenter();
          return;
        }
        toolMode = target;
        if (target === 'prune' || target === 'plant') {
          lastGardenTool = target;
        }
        renderHud();
      };

      if (microEventState.active) {
        const evNow = microEventState.active;
        const evPill = document.createElement('button');
        evPill.id = 'btn-micro-event-pill';
        evPill.className = 'causal-pill';
        evPill.textContent = `🌦 ${evNow.title} · ${evNow.actionLabel}`;
        evPill.addEventListener('click', () => {
          audio.initOnGesture();
          const evId = evNow.id;
          const res = resolveActiveMicroEvent(microEventState, simDay);
          microEventState = res.nextState;
          if (evId === 'pump_intake_clog') {
            audio.playWaterDrop();
            showToast('🧽 已轻清滤棉，瀑布水流与溶氧恢复畅通');
          } else if (evId === 'heatwave') {
            waterTempC = Math.max(22, waterTempC - 2.0);
            showToast('🍃 已开启微风降温，水体溶氧回稳');
          } else if (evId === 'monsoon_muggy') {
            eco.humidityPct = Math.max(72, eco.humidityPct - 8);
            microCrises.whiteMold = Math.max(0, microCrises.whiteMold * 0.6);
            showToast('🫧 已通风除湿，玻璃水雾与白霉苗头消退');
          } else if (evId === 'duckweed_bloom') {
            microCrises.duckweedCover = Math.max(0.08, microCrises.duckweedCover * 0.45);
            eco.duckweedCover = microCrises.duckweedCover;
            showToast('✂️ 已捞除多余浮萍，水面重新透光透气');
          } else if (evId === 'wood_tannin_surge') {
            eco.waterTannin = Math.max(0.15, eco.waterTannin * 0.65);
            audio.playWaterDrop();
            showToast('💧 已轻换水提透，单宁回归温润琥珀色');
          } else if (evId === 'harsh_noon') {
            microCrises.greenWater = Math.max(0, microCrises.greenWater * 0.55);
            showToast('💡 已柔和顶灯，细绿藻不再蔓延');
          } else {
            eco.humidityPct = Math.min(86, eco.humidityPct + 10);
            showToast('💦 已疏通雾化喷头，林冠湿度回升');
          }
          renderHud();
        });
        bottom.appendChild(evPill);
      } else if (carryingState.protected) {
        const pPill = document.createElement('button');
        pPill.id = 'btn-emergency-protection-pill';
        pPill.className = 'causal-pill';
        pPill.textContent = '🛡️ 生态应急缓冲中 · 已暂缓恶化，点此去换水/调瀑布/通风挽救';
        pPill.addEventListener('click', () => {
          showToast('🛡️ 应急缓冲期间不会崩盘，换水、调大瀑布或通风回稳后自动解除');
          navigateToTarget('care');
        });
        bottom.appendChild(pPill);
      } else if (causal) {
        const cPill = document.createElement('button');
        cPill.id = 'btn-daily-causal-pill';
        cPill.className = 'causal-pill';
        cPill.textContent = `💡 ${causal.phenomenon} ← ${causal.cause} → ${causal.actionHint}`;
        cPill.addEventListener('click', () => {
          showToast(causal.actionHint);
          navigateToTarget(causal.suggestedTool);
        });
        bottom.appendChild(cPill);
      } else {
        const wishes = getDailyMicroWishes({
          simDay: Math.floor(simDay),
          stemCount: eco.stems.length,
          humidityPct: eco.humidityPct,
          waterTempC,
          lighting,
          algaePct: clean.algaePct,
          fogPct: clean.fogPct,
          hasOrchid: eco.hasDendrobium || eco.jewelOrchids.length > 0,
          hasBromeliad: eco.hasBromeliad,
          tadpoleCount: lifecycleState.bromeliadTadpoles.length,
          glassFrogVisible: lifecycleState.glassFrog.visible,
          wondersUnlockedCount: wondersUnlocked.length,
        });
        if (wishes.length > 0) {
          const wPill = document.createElement('button');
          wPill.id = 'btn-daily-wish-pill';
          wPill.className = 'wish-pill';
          wPill.textContent = `${wishes[0].title} · ${wishes[0].hint}`;
          wPill.addEventListener('click', () => {
            showToast(wishes[0].hint);
            navigateToTarget(wishes[0].targetTool);
          });
          bottom.appendChild(wPill);
        }
      }
    }

    if (toolMode === 'observe' && activeInspectCard) {
      const ic = document.createElement('div');
      ic.id = 'tap-inspect-card';
      ic.className = 'inspect-card';

      const head = document.createElement('div');
      head.className = 'inspect-head';
      const leftRow = document.createElement('div');
      leftRow.style.display = 'flex';
      leftRow.style.alignItems = 'center';
      leftRow.style.gap = '8px';
      leftRow.style.minWidth = '0';
      const portraitEl = createFaunaPortraitElement(
        normalizePortraitSpeciesId(activeInspectCard.targetId),
        42,
        activeInspectCard.mutationTag
      );
      if (portraitEl) {
        leftRow.appendChild(portraitEl);
      }

      const titleWrap = document.createElement('div');
      titleWrap.className = 'inspect-title-wrap';
      const titleEl = document.createElement('span');
      titleEl.className = 'inspect-title';
      titleEl.textContent = activeInspectCard.title;
      titleWrap.appendChild(titleEl);
      if (activeInspectCard.badge) {
        const badgeEl = document.createElement('span');
        badgeEl.className = 'inspect-badge';
        badgeEl.textContent = activeInspectCard.badge;
        titleWrap.appendChild(badgeEl);
      }
      leftRow.appendChild(titleWrap);

      const headBtns = document.createElement('div');
      headBtns.style.display = 'flex';
      headBtns.style.alignItems = 'center';
      headBtns.style.gap = '6px';
      if (portraitEl) {
        const trackBtn = document.createElement('button');
        trackBtn.id = 'btn-inspect-locate';
        trackBtn.className = 'locate-track-btn';
        trackBtn.textContent = '🎯 定位追踪';
        trackBtn.addEventListener('click', () => {
          triggerLocateTrack(activeInspectCard!.targetId, activeInspectCard!.title);
        });
        headBtns.appendChild(trackBtn);
      }
      const closeBtn = document.createElement('button');
      closeBtn.id = 'btn-inspect-close';
      closeBtn.className = 'icon-pill';
      closeBtn.style.width = '24px';
      closeBtn.style.height = '24px';
      setIconLabel(closeBtn, 'close', undefined, 12);
      closeBtn.addEventListener('click', () => {
        dismissInspectAndReturnCamera();
        renderHud();
      });
      headBtns.appendChild(closeBtn);
      head.appendChild(leftRow);
      head.appendChild(headBtns);

      const subEl = document.createElement('div');
      subEl.className = 'inspect-sub';
      subEl.textContent = activeInspectCard.subtitle;

      const tipEl = document.createElement('div');
      tipEl.className = 'inspect-tip';
      tipEl.textContent = `照料小贴士：${activeInspectCard.careTip}`;

      ic.appendChild(head);
      ic.appendChild(subEl);
      ic.appendChild(tipEl);
      bottom.appendChild(ic);
    }

    if (wallPlantingMode) {
      const wallStrip = document.createElement('div');
      wallStrip.id = 'wall-planting-strip';
      wallStrip.className = 'sub-tray';
      const wallOpts: Array<{ id: WallFloraSpecies | 'trim'; label: string }> = [
        { id: 'wall_fern', label: `${WALL_FLORA_META.wall_fern.icon} 铁线蕨` },
        { id: 'hanging_vine', label: `${WALL_FLORA_META.hanging_vine.icon} 垂挂藤` },
        { id: 'velvet_moss', label: `${WALL_FLORA_META.velvet_moss.icon} 苔藓垫` },
        { id: 'mini_bromeliad', label: `${WALL_FLORA_META.mini_bromeliad.icon} 小凤梨` },
        { id: 'trim', label: '✂️ 清除' },
      ];
      for (const wo of wallOpts) {
        const b = document.createElement('button');
        b.id = `btn-wall-flora-${wo.id}`;
        b.className = `pill-btn${selectedWallFlora === wo.id ? ' active' : ''}`;
        b.textContent = wo.label;
        b.addEventListener('click', () => {
          selectedWallFlora = wo.id;
          renderHud();
        });
        wallStrip.appendChild(b);
      }
      const doneBtn = document.createElement('button');
      doneBtn.id = 'btn-wall-planting-done';
      doneBtn.className = 'pill-btn primary-glow';
      doneBtn.textContent = '✓ 完成';
      doneBtn.addEventListener('click', () => {
        wallPlantingMode = false;
        renderer.setWallPlantingMode(false);
        showToast('已退出背板岩缝植栽模式');
        renderHud();
      });
      wallStrip.appendChild(doneBtn);
      bottom.appendChild(wallStrip);
    }

    if (sub.childElementCount > 0) {
      bottom.appendChild(sub);
    }

    if (ecoLensMode !== 'off' && !dashActive) {
      const lensStrip = document.createElement('div');
      lensStrip.id = 'ecolens-mode-strip';
      lensStrip.className = 'sub-tray';
      const lensModes: Array<{ id: EcoLensMode; label: string }> = [
        { id: 'nitrogen', label: '💧 净水养分' },
        { id: 'microclimate', label: '🌫️ 湿气溶氧' },
        { id: 'shelter', label: '🐾 万物标牌' },
        { id: 'off', label: '✕ 关闭' },
      ];
      for (const lm of lensModes) {
        const b = document.createElement('button');
        b.id = `btn-ecolens-${lm.id}`;
        b.className = `pill-btn${ecoLensMode === lm.id ? ' active' : ''}`;
        b.textContent = lm.label;
        b.addEventListener('click', () => setEcoLensModeWithToast(lm.id));
        lensStrip.appendChild(b);
      }
      bottom.appendChild(lensStrip);
    }

    const unseenBios = countUnseenHeroArrivals(heroBios);
    const activeDockTab: PlayDockTabId = wondersModalOpen
      ? 'museum'
      : toolMode === 'prune' || toolMode === 'plant'
        ? 'garden'
        : toolMode;
    const observeDockLabel =
      activeDockTab === 'observe'
        ? camPreset === 'overview'
          ? '全景'
          : camPreset === 'macro'
            ? '微距'
            : '观赏'
        : '观赏';
    const dock = createPlayDockElement(activeDockTab, unseenBios + unseenWondersCount, (tab) => {
      if (tab === 'museum') {
        if (ccModalOpen) closeControlCenter(false);
        worldMenuOpen = false;
        audioModalOpen = false;
        eqModalOpen = false;
        if (unseenWondersCount > 0) {
          wondersTab = 'wonders';
          unseenWondersCount = 0;
        } else if (unseenBios > 0) {
          wondersTab = 'bios';
        }
        wondersModalOpen = true;
        renderHud();
        return;
      }
      if (tab === 'garden') {
        toolMode = lastGardenTool;
        dismissInspectAndReturnCamera();
        eco.releaseBrush();
        showToast(
          toolMode === 'prune'
            ? '划过水草或藤条即可咔嚓剪枝'
            : '点水底插草（或选苔藓刷木石顶面）'
        );
        renderHud();
        return;
      }
      if (tab === 'observe' && toolMode === 'observe' && !wondersModalOpen) {
        exitEcoDashboardIfOpen(false);
        locateTrackActive = false;
        renderer.cancelMacroTrack();
        camPreset = camPreset === 'standard' ? 'overview' : camPreset === 'overview' ? 'macro' : 'standard';
        renderer.setOverviewDockBottom(camPreset === 'overview');
        renderer.setCameraPreset(camPreset);
        const viewToast =
          camPreset === 'overview'
            ? '🔭 已切至全景桌面视角（再点切换微距）'
            : camPreset === 'macro'
              ? '🔬 已切至微距特写视角（再点回标准）'
              : '🌿 已回到标准观赏视角（再点切全景）';
        showToast(viewToast);
        renderHud();
        return;
      }
      toolMode = tab;
      if (toolMode !== 'observe') {
        dismissInspectAndReturnCamera();
      }
      eco.releaseBrush();
      const tipMap: Record<'observe' | 'feed' | 'care', string> = {
        observe: '再点「观赏」可循环切换标准/全景/微距；点缸内万物可识别名片',
        feed: '点水撒鱼粮，点陆地放果蝇引蛙吐舌',
        care: '拖磁力刷擦藻除雾，或长按喷雾起风',
      };
      showToast(tipMap[tab]);
      renderHud();
    }, observeDockLabel);
    if (dock) {
      const dockBtns = dock.querySelectorAll('.dock-btn');
      for (let i = 0; i < dockBtns.length && i < PLAY_DOCK_TABS.length; i++) {
        dockBtns[i].id = `tool-${PLAY_DOCK_TABS[i].id}`;
      }
      bottom.appendChild(dock);
    }
    hudRoot.appendChild(bottom);

    if (ccModalOpen) {
      const lightIcon: IosIconName = lighting === 'day' ? 'sun' : lighting === 'dusk' ? 'sunset' : 'moon';
      const lightSub = lighting === 'day' ? '日光漫射' : lighting === 'dusk' ? '暮色柔光' : '萤夜荧光';
      const camSub = camPreset === 'overview' ? '全景桌面' : camPreset === 'macro' ? '微距特写' : '标准视角';
      const sleepRem = audio.getSleepTimerRemainingSec();

      const tiles: ControlCenterTileSpec[] = [
        {
          id: 'btn-lighting',
          icon: lightIcon,
          label: '光影氛围',
          sub: lightSub,
          active: lighting !== 'day',
          onTap: () => {
            lighting = lighting === 'day' ? 'dusk' : lighting === 'dusk' ? 'night' : 'day';
            eco.lighting = lighting;
            eqController.setLightPct(lighting === 'night' ? 8 : lighting === 'dusk' ? 40 : 75);
            renderHud();
          },
        },
        {
          id: 'btn-cam-preset',
          icon: 'view',
          label: '景别镜头',
          sub: camSub,
          active: camPreset !== 'standard',
          onTap: () => {
            camPresetChangedInCc = true;
            camPreset = camPreset === 'overview' ? 'macro' : camPreset === 'macro' ? 'standard' : 'overview';
            renderer.setOverviewDockBottom(camPreset === 'overview');
            renderer.setCameraPreset(camPreset);
            renderHud();
          },
        },
        {
          id: 'btn-sanctuary-toggle',
          icon: 'shield',
          label: '安心庇护',
          sub: sanctuaryLock ? '安心锁: 开' : '真实挑战',
          active: sanctuaryLock,
          onTap: () => {
            sanctuaryLock = !sanctuaryLock;
            carryingState = applySanctuaryModeSwitch(carryingState, sanctuaryLock);
            showToast(
              sanctuaryLock
                ? '🛡️ 已开启安心庇护锁：危险时自动开启应急缓冲，生灵零死亡'
                : '⚔️ 已切至真实挑战模式：持续高压将引发单只折损与1日防团灭喘息'
            );
            persistPlaySlot(activeSaveSlot, true);
            renderHud();
          },
        },
        {
          id: 'btn-equipment-modal',
          icon: 'sliders',
          label: '设备与换水',
          sub: `${Math.round(waterTempC)}°C · 透气${Math.round(eqController.getState().lidOpenPct)}%`,
          active: false,
          onTap: () => {
            closeControlCenter(true);
            worldMenuOpen = false;
            audioModalOpen = false;
            wondersModalOpen = false;
            eqModalOpen = true;
            renderHud();
          },
        },
        {
          id: 'btn-backwall-style',
          icon: 'sparkles',
          label: '立体背板',
          sub: BACK_WALL_STYLE_META[resolveBackWallStyle(world.recipe.hardscape, world.recipe.backWallStyle)].label,
          active: Boolean(world.recipe.backWallStyle),
          onTap: () => {
            const cur = resolveBackWallStyle(world.recipe.hardscape, world.recipe.backWallStyle);
            const next: BackWallStyle = cur === 'bark_fiber' ? 'slate_cliff' : cur === 'slate_cliff' ? 'volcanic_wall' : 'bark_fiber';
            rebuildBackWallLive(next, undefined);
            audio.playHardscapeDrop();
            showToast(`🪨 已切换立体背板：${BACK_WALL_STYLE_META[next].label}（${BACK_WALL_STYLE_META[next].shortDesc}）`);
            renderHud();
          },
        },
        {
          id: 'btn-upper-water',
          icon: 'drop',
          label: '高位水脉',
          sub: UPPER_WATER_STYLE_META[resolveUpperWaterStyle(world.recipe.flowLevel, world.recipe.upperWaterStyle)].label,
          active: resolveUpperWaterStyle(world.recipe.flowLevel, world.recipe.upperWaterStyle) !== 'mist_dry',
          onTap: () => {
            const cur = resolveUpperWaterStyle(world.recipe.flowLevel, world.recipe.upperWaterStyle);
            const next: UpperWaterStyle = cur === 'high_cascade' ? 'seep_curtain' : cur === 'seep_curtain' ? 'mist_dry' : 'high_cascade';
            rebuildBackWallLive(undefined, next);
            audio.playWaterDrop();
            showToast(`💧 已切换高位水脉：${UPPER_WATER_STYLE_META[next].label}（${UPPER_WATER_STYLE_META[next].shortDesc}）`);
            renderHud();
          },
        },
        {
          id: 'btn-wall-planting',
          icon: 'plant',
          label: '背板岩缝植栽',
          sub: wallPlantingMode ? '植栽中 · 点光圈' : `已植 ${wallPlants.length}/${world.wallAnchors.length} 处`,
          active: wallPlantingMode,
          onTap: () => {
            wallPlantingMode = !wallPlantingMode;
            renderer.setWallPlantingMode(wallPlantingMode);
            closeControlCenter(true);
            if (wallPlantingMode) {
              showToast('✨ 背板岩缝已亮起微光：选底部植物，直接轻点背板发光岩缝即可栽种');
            } else {
              showToast('已关闭背板岩缝植栽模式');
            }
            renderHud();
          },
        },
        {
          id: 'btn-audio-mixer',
          icon: 'audio',
          label: '助眠音场',
          sub: sleepRem > 0 ? `剩余 ${formatRemainingTime(sleepRem)}` : '四轨雨林声景',
          active: sleepRem > 0,
          onTap: () => {
            audio.initOnGesture();
            closeControlCenter(true);
            worldMenuOpen = false;
            wondersModalOpen = false;
            eqModalOpen = false;
            audioModalOpen = true;
            renderHud();
          },
        },
        {
          id: 'btn-world-menu',
          icon: 'archive',
          label: '世界存档',
          sub: `槽位 #${activeSaveSlot + 1} · D${Math.floor(simDay)}`,
          active: false,
          onTap: () => {
            closeControlCenter(true);
            audioModalOpen = false;
            wondersModalOpen = false;
            eqModalOpen = false;
            worldMenuOpen = true;
            renderHud();
          },
        },
        {
          id: 'btn-pure-observe',
          icon: 'observe',
          label: '纯享壁纸',
          sub: '隐藏全部控件',
          active: false,
          onTap: () => {
            audio.initOnGesture();
            audio.setAmbientBoost(true);
            void platformBridge.setKeepScreenOn(true);
            closeControlCenter(true);
            pureObserve = true;
            renderHud();
          },
        },
      ];

      const ccBackdrop = createTopControlCenterSheet(
        {
          title: `控制中心 · ${getWeatherModifier(currentWeather).label}`,
          tiles,
          footerNote: `微境雨林 · ${formatAppVersionLabel()}`,
        },
        () => closeControlCenter(true)
      );
      if (ccBackdrop) {
        ccBackdrop.classList.add('hud-interactive');
        const tileEls = ccBackdrop.querySelectorAll('.cc-tile');
        for (let i = 0; i < tileEls.length && i < tiles.length; i++) {
          tileEls[i].id = tiles[i].id;
        }
        const closeBtn = ccBackdrop.querySelector('.cc-sheet .pill-btn');
        if (closeBtn) closeBtn.id = 'btn-cc-close';
        hudRoot.appendChild(ccBackdrop);
      }
    }

    if (worldMenuOpen) {
      renderWorldSlotsModal('play');
    }

    if (audioModalOpen) {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop hud-interactive';
      const card = document.createElement('div');
      card.className = 'postcard-card mixer-card';
      addSheetGrabberAndDismiss(backdrop, card, () => {
        audioModalOpen = false;
        renderHud();
      });

      const mTitle = document.createElement('div');
      mTitle.className = 'genesis-step-title';
      mTitle.textContent = '🎧 4 轨 ASMR 混音与助眠定时';
      card.appendChild(mTitle);

      const gains = audio.getTrackGains();
      const tracks: Array<{ key: AudioTrackName; label: string }> = [
        { key: 'stream', label: '🌊 溪瀑流水' },
        { key: 'rain', label: '🌧 热带细雨' },
        { key: 'breeze', label: '🍃 林间微风' },
        { key: 'nocturne', label: '🌙 虫鸣蛙夜' },
      ];
      const slidersWrap = document.createElement('div');
      slidersWrap.className = 'mixer-sliders';
      for (const tr of tracks) {
        const row = document.createElement('div');
        row.className = 'mixer-row';
        const lbl = document.createElement('span');
        lbl.className = 'mixer-label';
        lbl.textContent = tr.label;
        const valEl = document.createElement('span');
        valEl.className = 'mixer-pct';
        valEl.textContent = `${Math.round(gains[tr.key] * 100)}%`;

        const inp = document.createElement('input');
        inp.id = `slider-audio-${tr.key}`;
        inp.type = 'range';
        inp.min = '0';
        inp.max = '100';
        inp.value = String(Math.round(gains[tr.key] * 100));
        inp.addEventListener('input', () => {
          audio.initOnGesture();
          const pct = Number(inp.value);
          audio.setTrackGain(tr.key, pct / 100);
          valEl.textContent = `${pct}%`;
        });

        row.appendChild(lbl);
        row.appendChild(inp);
        row.appendChild(valEl);
        slidersWrap.appendChild(row);
      }
      card.appendChild(slidersWrap);

      const sleepHeader = document.createElement('div');
      sleepHeader.className = 'mixer-sleep-header';
      const sleepTitle = document.createElement('span');
      sleepTitle.textContent = '⏳ 助眠渐隐定时';
      const countdown = document.createElement('span');
      countdown.id = 'audio-sleep-countdown';
      countdown.className = 'mixer-pct';
      const remSec = audio.getSleepTimerRemainingSec();
      countdown.textContent = remSec > 0 ? `剩余 ${formatRemainingTime(remSec)}` : '未开启';
      sleepCountdownEl = countdown;
      sleepHeader.appendChild(sleepTitle);
      sleepHeader.appendChild(countdown);
      card.appendChild(sleepHeader);

      const timerRow = document.createElement('div');
      timerRow.className = 'mixer-timer-row';
      for (const mins of [0, 15, 30, 60]) {
        const tb = document.createElement('button');
        tb.id = `btn-sleep-${mins}`;
        const active = mins === 0 ? remSec <= 0 : selectedSleepMin === mins && remSec > 0;
        tb.className = `opt-pill${active ? ' active' : ''}`;
        tb.textContent = mins === 0 ? '关闭' : `${mins}分钟`;
        tb.addEventListener('click', () => {
          audio.initOnGesture();
          selectedSleepMin = mins;
          if (mins === 0) {
            audio.cancelSleepTimer();
            showToast('已取消助眠定时，音场恢复常驻');
          } else {
            audio.startSleepTimer(mins);
            showToast(`已开启 ${mins} 分钟助眠渐隐定时`);
          }
          renderHud();
        });
        timerRow.appendChild(tb);
      }
      card.appendChild(timerRow);

      const actionsRow = document.createElement('div');
      actionsRow.className = 'postcard-actions';
      const toggleMute = document.createElement('button');
      toggleMute.className = `pill-btn${audio.isMuted() ? '' : ' active'}`;
      toggleMute.textContent = audio.isMuted() ? '🔇 当前静音（点此开启）' : '🔊 声场播放中';
      toggleMute.addEventListener('click', () => {
        audio.initOnGesture();
        audio.setMuted(!audio.isMuted());
        renderHud();
      });

      const doneBtn = document.createElement('button');
      doneBtn.id = 'btn-audio-close';
      doneBtn.className = 'pill-btn';
      doneBtn.textContent = '完成';
      doneBtn.addEventListener('click', () => {
        audioModalOpen = false;
        persistPlaySlot(activeSaveSlot, true);
        renderHud();
      });
      actionsRow.appendChild(toggleMute);
      actionsRow.appendChild(doneBtn);
      card.appendChild(actionsRow);

      backdrop.appendChild(card);
      hudRoot.appendChild(backdrop);
    }

    if (eqModalOpen) {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop hud-interactive';
      const card = document.createElement('div');
      card.className = 'postcard-card mixer-card';
      addSheetGrabberAndDismiss(backdrop, card, () => {
        eqModalOpen = false;
        renderHud();
      });

      const eqHead = document.createElement('div');
      eqHead.className = 'genesis-header';
      const eqTitle = document.createElement('div');
      eqTitle.className = 'genesis-step-title';
      eqTitle.textContent = '⚙️ 造物主调控台与压测实验';
      const wTag = document.createElement('span');
      wTag.className = 'chem-chip';
      wTag.textContent = `${getWeatherModifier(currentWeather).label}`;
      eqHead.appendChild(eqTitle);
      eqHead.appendChild(wTag);
      card.appendChild(eqHead);

      const eqState = eqController.getState();
      const makeEqWorldSnapshot = (): EquipmentWorldState => ({
        tempC: waterTempC,
        humidityPct: eco.humidityPct,
        nh3: eco.ammoniaLevel,
        nitrite: eco.nitriteLevel,
        no3: Math.round(14 + eco.nitriteLevel * 15),
        tannin: eco.waterTannin,
        greenWater: microCrises.greenWater,
        whiteMold: microCrises.whiteMold,
        duckweedCover: microCrises.duckweedCover,
        planaria: microCrises.planaria,
        bioMaturity: eco.cyclingMaturity,
        bloom: eco.waterBloom,
      });

      const applyEqWorldSnapshot = (w: EquipmentWorldState) => {
        waterTempC = w.tempC;
        eco.humidityPct = w.humidityPct;
        eco.setWaterChemistry(w.nh3, w.nitrite, eco.dissolvedO2);
        eco.waterTannin = w.tannin;
        eco.waterBloom = w.bloom;
        eco.cyclingMaturity = w.bioMaturity;
        eco.whiteMold = w.whiteMold;
        eco.greenWater = w.greenWater;
        eco.duckweedCover = w.duckweedCover;
        microCrises = {
          whiteMold: w.whiteMold,
          greenWater: w.greenWater,
          duckweedCover: w.duckweedCover,
          planaria: w.planaria,
        };
        if (w.whiteMold >= 0.35 || w.greenWater >= 0.35 || w.planaria >= 0.3) {
          hadSevereCrisis = true;
        }
      };

      const slidersWrap = document.createElement('div');
      slidersWrap.className = 'mixer-sliders';

      const makeEqSlider = (
        id: string,
        label: string,
        min: number,
        max: number,
        val: number,
        unit: string,
        onInput: (v: number) => void
      ) => {
        const row = document.createElement('div');
        row.className = 'mixer-row';
        const lbl = document.createElement('span');
        lbl.className = 'mixer-label';
        lbl.textContent = label;
        const pctEl = document.createElement('span');
        pctEl.className = 'mixer-pct';
        pctEl.textContent = `${val}${unit}`;
        const inp = document.createElement('input');
        inp.id = id;
        inp.type = 'range';
        inp.min = String(min);
        inp.max = String(max);
        inp.value = String(val);
        inp.addEventListener('input', () => {
          const nv = Number(inp.value);
          pctEl.textContent = `${nv}${unit}`;
          onInput(nv);
        });
        row.appendChild(lbl);
        row.appendChild(inp);
        row.appendChild(pctEl);
        slidersWrap.appendChild(row);
      };

      makeEqSlider('slider-eq-light', '💡 顶灯亮度', 0, 100, Math.round(eqState.lightPct), '%', (v) => {
        const preset = eqController.setLightPct(v);
        lighting = preset;
        eco.lighting = preset;
      });
      makeEqSlider('slider-eq-heater', '🌡 恒温棒', 18, 30, Math.round(eqState.heaterTempC), '°C', (v) => {
        eqController.setHeaterTempC(v);
      });
      makeEqSlider('slider-eq-lid', '🫧 顶盖透气', 0, 100, Math.round(eqState.lidOpenPct), '%', (v) => {
        eqController.setLidOpenPct(v);
      });
      card.appendChild(slidersWrap);

      const flowRow = document.createElement('div');
      flowRow.className = 'mixer-timer-row';
      const flows: Array<{ id: FlowPreset; label: string }> = [
        { id: 'still', label: '静潭微流' },
        { id: 'waterfall_mid', label: '中速瀑布' },
        { id: 'rapids', label: '高氧急流' },
      ];
      for (const fl of flows) {
        const fb = document.createElement('button');
        fb.id = `btn-eq-flow-${fl.id}`;
        fb.className = `opt-pill${eqState.flowPreset === fl.id ? ' active' : ''}`;
        fb.textContent = fl.label;
        fb.addEventListener('click', () => {
          const factor = eqController.setFlowPreset(fl.id);
          eco.flowIntensity = factor;
          renderHud();
        });
        flowRow.appendChild(fb);
      }

      const siphonBtn = document.createElement('button');
      siphonBtn.id = 'btn-eq-siphon';
      siphonBtn.className = 'opt-pill active';
      siphonBtn.textContent = '🧹 虹吸30%';
      siphonBtn.addEventListener('click', () => {
        const wc = eqController.siphonWaterChange(makeEqWorldSnapshot(), 0.3);
        applyEqWorldSnapshot(wc.nextState);
        audio.playWaterDrop();
        eco.ripples.push({ x: WORLD_W * 0.5, radius: 3, age: 0, life: 0.8 });
        showToast(wc.notice);
        renderHud();
      });
      flowRow.appendChild(siphonBtn);
      card.appendChild(flowRow);

      const stressLbl = document.createElement('div');
      stressLbl.className = 'mixer-sleep-header';
      const sTitle = document.createElement('span');
      sTitle.textContent = '🧪 生态压力测试实验台（检验韧性）';
      stressLbl.appendChild(sTitle);
      card.appendChild(stressLbl);

      const stressRow = document.createElement('div');
      stressRow.className = 'postcard-fmt-bar';
      const stresses: Array<{ id: StressTestAction; label: string }> = [
        { id: 'inject_white_mold', label: '🌫 注入白霉' },
        { id: 'inject_green_water', label: '🧪 注入绿水' },
        { id: 'inject_duckweed', label: '🌿 投放浮萍' },
        { id: 'inject_planaria', label: '🪱 注入涡虫' },
      ];
      for (const st of stresses) {
        const sb = document.createElement('button');
        sb.id = `btn-stress-${st.id}`;
        sb.className = 'opt-pill warn-pill';
        sb.textContent = st.label;
        sb.addEventListener('click', () => {
          const res = eqController.triggerStressTest(makeEqWorldSnapshot(), st.id);
          applyEqWorldSnapshot(res.nextState);
          audio.playWaterDrop();
          showToast(res.message);
          renderHud();
        });
        stressRow.appendChild(sb);
      }
      card.appendChild(stressRow);

      const closeEq = document.createElement('button');
      closeEq.id = 'btn-eq-close';
      closeEq.className = 'pill-btn';
      closeEq.textContent = '关闭调控台';
      closeEq.addEventListener('click', () => {
        eqModalOpen = false;
        persistPlaySlot(activeSaveSlot, true);
        renderHud();
      });
      card.appendChild(closeEq);

      backdrop.appendChild(card);
      hudRoot.appendChild(backdrop);
    }

    if (wondersModalOpen) {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop hud-interactive';
      const card = document.createElement('div');
      card.className = 'postcard-card wonders-card';
      addSheetGrabberAndDismiss(backdrop, card, () => {
        wondersModalOpen = false;
        renderHud();
      });

      const wHead = document.createElement('div');
      wHead.className = 'genesis-header';
      const wTitle = document.createElement('div');
      wTitle.className = 'genesis-step-title';
      wTitle.textContent = `📖 微境博物志 (${wondersUnlocked.length}/18)`;
      const wPct = document.createElement('span');
      wPct.className = 'chem-chip';
      wPct.textContent = `在册 ${heroBios.length} 灵 · 日报 ${chronicleEntries.length}`;
      wHead.appendChild(wTitle);
      wHead.appendChild(wPct);
      card.appendChild(wHead);

      const tabs = document.createElement('div');
      tabs.className = 'modal-tabs modal-tabs--4';
      const tabDefs: Array<{ id: 'wonders' | 'bios' | 'flora' | 'chronicle'; label: string }> = [
        { id: 'wonders', label: `奇观 ${wondersUnlocked.length}` },
        { id: 'bios', label: `小传 ${heroBios.length}` },
        { id: 'flora', label: '图鉴插条' },
        { id: 'chronicle', label: '生态日报' },
      ];
      for (const td of tabDefs) {
        const tb = document.createElement('button');
        tb.id = `tab-museum-${td.id}`;
        tb.className = `modal-tab${wondersTab === td.id ? ' active' : ''}`;
        tb.textContent = td.label;
        tb.addEventListener('click', () => {
          wondersTab = td.id;
          renderHud();
        });
        tabs.appendChild(tb);
      }
      card.appendChild(tabs);

      if (wondersTab === 'wonders') {
        if (mutationsUnlocked.length > 0) {
          const mutRow = document.createElement('div');
          mutRow.className = 'chem-chips';
          for (const m of mutationsUnlocked) {
            const mc = document.createElement('span');
            mc.className = 'chem-chip';
            mc.textContent = MUTATION_LABELS[m] || m;
            mutRow.appendChild(mc);
          }
          card.appendChild(mutRow);
        }
        const grid = document.createElement('div');
        grid.className = 'wonders-grid';
        for (const w of WONDERS_CATALOG) {
          const unlocked = wondersUnlocked.indexOf(w.id) !== -1;
          const item = document.createElement('div');
          item.className = `wonder-item${unlocked ? ' unlocked' : ''}`;
          const wt = document.createElement('div');
          wt.className = 'wonder-title';
          wt.style.display = 'flex';
          wt.style.alignItems = 'center';
          wt.style.gap = '5px';
          const badgeEl = createMuseumBadgeElement(getWonderBadgeSvg(w.id, 16));
          if (badgeEl) wt.appendChild(badgeEl);
          const wtSpan = document.createElement('span');
          wtSpan.textContent = `${unlocked ? '✨ ' : ''}${w.id} ${w.title}`;
          wt.appendChild(wtSpan);
          const wh = document.createElement('div');
          wh.className = 'wonder-hint';
          wh.textContent = w.hint;
          item.appendChild(wt);
          item.appendChild(wh);
          grid.appendChild(item);
        }
        card.appendChild(grid);
      } else if (wondersTab === 'bios') {
        const list = document.createElement('div');
        list.className = 'bio-list';
        if (heroBios.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'genesis-desc';
          empty.textContent = '当前缸内暂未迎入首批生灵，开启开缸或放入鱼虾蛙后将自动生成个体小传。';
          list.appendChild(empty);
        } else {
          for (const b of heroBios) {
            const hasMut = Boolean(b.mutationTag);
            const isUnseen = b.seenByUser === false;
            const row = document.createElement('div');
            row.className = `wonder-item unlocked${hasMut ? ' mutated-gold' : ''}${isUnseen ? ' unseen-arrival' : ''}`;
            row.style.display = 'flex';
            row.style.alignItems = 'center';
            row.style.justifyContent = 'space-between';
            row.style.gap = '8px';

            const leftGroup = document.createElement('div');
            leftGroup.style.display = 'flex';
            leftGroup.style.alignItems = 'center';
            leftGroup.style.gap = '9px';
            leftGroup.style.minWidth = '0';
            leftGroup.style.flex = '1';

            const portraitEl = createFaunaPortraitElement(
              normalizePortraitSpeciesId(b.species),
              40,
              b.mutationTag
            );
            if (portraitEl) {
              leftGroup.appendChild(portraitEl);
            } else {
              const emblemEl = createMuseumBadgeElement(getSpeciesEmblemSvg(b.species, 22));
              if (emblemEl) leftGroup.appendChild(emblemEl);
            }

            const textCol = document.createElement('div');
            textCol.style.minWidth = '0';
            textCol.style.flex = '1';

            const topRow = document.createElement('div');
            topRow.className = 'wonder-title';
            const mutLabel = b.mutationTag ? ` · ${translateMutationTag(b.mutationTag)}` : '';
            const unseenLabel = isUnseen ? ' · ✨ 待认识' : '';
            topRow.textContent = `${b.name} · 第${b.gen + 1}代(F${b.gen})${mutLabel}${unseenLabel}`;

            const subRow = document.createElement('div');
            subRow.className = 'wonder-hint';
            const speciesCn = translateSpeciesName(b.species);
            const storyOrEvent = b.mutationTag
              ? formatMutationStory(b.mutationTag)
              : b.events[b.events.length - 1] || '安稳栖息中';
            subRow.textContent = `${speciesCn} · 生于第 ${b.bornDay} 天 · ${storyOrEvent}`;

            textCol.appendChild(topRow);
            textCol.appendChild(subRow);
            leftGroup.appendChild(textCol);

            const trackBtn = document.createElement('button');
            trackBtn.className = 'locate-track-btn';
            trackBtn.textContent = '🎯 定位追踪';
            trackBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              if (b.seenByUser === false) {
                heroBios = markHeroInteracted(heroBios, b.uid);
                eco.dismissSpeciesHalo(b.species);
              }
              triggerLocateTrack(b.species, b.name);
            });

            row.appendChild(leftGroup);
            row.appendChild(trackBtn);
            row.addEventListener('click', () => {
              if (b.seenByUser === false) {
                heroBios = markHeroInteracted(heroBios, b.uid);
                eco.dismissSpeciesHalo(b.species);
                renderHud();
              }
            });
            list.appendChild(row);
          }
        }
        card.appendChild(list);
      } else if (wondersTab === 'flora') {
        const activeFaunaIds = eco.getActiveFaunaSpeciesIds();
        const loadSplit = splitFaunaLoad(activeFaunaIds);
        const capChip = document.createElement('div');
        capChip.className = 'chem-chip';
        capChip.textContent = `⚖️ 动态承载 ${loadSplit.totalLoad.toFixed(1)} / ${carryingState.carryingCapacity.toFixed(1)} · 溶氧 ${carryingState.dissolvedO2.toFixed(1)} mg/L${carryingState.protected ? ' · 🛡️应急缓冲' : ''}`;
        card.appendChild(capChip);

        const adoptRow = document.createElement('div');
        adoptRow.className = 'genesis-options';
        const playFaunaDefs: Array<{ id: StarterFaunaId; label: string }> = [
          { id: 'shrimp', label: '🦐樱花虾' },
          { id: 'snail', label: '🐌神秘螺' },
          { id: 'tetra', label: '🐟灯鱼' },
          { id: 'vampire_crab', label: '🦀吸血蟹' },
          { id: 'stiphodon_goby', label: '🐡虾虎' },
          { id: 'cobalt_frog', label: '🐸钴蓝蛙' },
          { id: 'golden_frog', label: '🐸黄金蛙' },
          { id: 'fire_newt', label: '🦎蝾螈' },
        ];
        for (const fn of playFaunaDefs) {
          const inTank = activeFaunaIds.indexOf(fn.id) !== -1;
          const wVal = FAUNA_LOAD_WEIGHTS[fn.id] ?? 1.0;
          const fb = document.createElement('button');
          fb.id = `btn-play-fauna-${fn.id}`;
          fb.className = `opt-pill${inTank ? ' active' : ''}`;
          fb.textContent = inTank ? `✓ ${fn.label}·放归` : `+ ${fn.label}(${wVal.toFixed(1)})`;
          fb.addEventListener('click', () => {
            audio.initOnGesture();
            if (inTank) {
              if (eco.releaseFaunaSpecies(fn.id)) {
                world.recipe.starterFauna = world.recipe.starterFauna.filter((x) => x !== fn.id);
                audio.playWaterDrop();
                showToast(`🌿 已温柔放归「${fn.label}」，为生态缸腾出 ${wVal.toFixed(1)} 承载余量`);
                persistPlaySlot(activeSaveSlot, true);
                renderHud();
              }
            } else {
              const chk = canIntroduceFauna(carryingState, loadSplit.totalLoad, wVal, true);
              if (!chk.ok) {
                showToast(`⚖️ ${chk.reason}`);
                return;
              }
              if (eco.introduceFaunaSpecies(fn.id)) {
                if (world.recipe.starterFauna.indexOf(fn.id) === -1) {
                  world.recipe.starterFauna.push(fn.id);
                }
                const newBios = createStarterHeroBios([fn.id], simDay);
                for (const nb of newBios) {
                  if (!heroBios.some((b) => b.species === nb.species)) {
                    heroBios = [nb].concat(heroBios).slice(0, 24);
                  }
                }
                audio.playWaterDrop();
                showToast(`✨ 新伙伴「${fn.label}」已安家微境`);
                persistPlaySlot(activeSaveSlot, true);
                renderHud();
              }
            }
          });
          adoptRow.appendChild(fb);
        }
        card.appendChild(adoptRow);

        const reagentRow = document.createElement('div');
        reagentRow.className = 'genesis-options';
        const reagents: Array<{ kind: 'nitrifier' | 'springtail' | 'biolum_spore' | 'tannin'; label: string }> = [
          { kind: 'nitrifier', label: '🧪补硝化菌' },
          { kind: 'springtail', label: '🪲补白跳虫' },
          { kind: 'biolum_spore', label: '🍄夜光菌菇' },
          { kind: 'tannin', label: '🍂黑水单宁' },
        ];
        for (const rg of reagents) {
          const rb = document.createElement('button');
          rb.id = `btn-play-reagent-${rg.kind}`;
          rb.className = 'opt-pill';
          rb.textContent = rg.label;
          rb.addEventListener('click', () => {
            audio.initOnGesture();
            const msg = eco.applyPlayMicrobeOrReagent(rg.kind);
            if (rg.kind !== 'tannin' && world.recipe.microbePioneers.indexOf(rg.kind) === -1) {
              world.recipe.microbePioneers.push(rg.kind);
            }
            audio.playMicrobeDrop();
            showToast(msg);
            persistPlaySlot(activeSaveSlot, true);
            renderHud();
          });
          reagentRow.appendChild(rb);
        }
        const lateFloras: Array<{ id: StarterFloraId; label: string; wx: number; wy: number }> = [
          { id: 'orchid', label: '🦋补石斛兰', wx: 188, wy: 122 },
          { id: 'bromeliad', label: '🌺补积水凤梨', wx: 360, wy: 146 },
          { id: 'flytrap', label: '🪲补捕蝇草', wx: 264, wy: 186 },
        ];
        for (const lf of lateFloras) {
          if (world.recipe.starterFlora.indexOf(lf.id) === -1) {
            const lb = document.createElement('button');
            lb.id = `btn-play-flora-${lf.id}`;
            lb.className = 'opt-pill';
            lb.textContent = lf.label;
            lb.addEventListener('click', () => {
              audio.initOnGesture();
              const res = eco.placeFloraSeedAt(lf.id, lf.wx, lf.wy);
              if (res.ok) {
                world.recipe.starterFlora.push(lf.id);
                audio.playPlantSilt();
                persistPlaySlot(activeSaveSlot, true);
              }
              showToast(res.hint);
              renderHud();
            });
            reagentRow.appendChild(lb);
          }
        }
        card.appendChild(reagentRow);

        const list = document.createElement('div');
        list.className = 'wonders-grid';
        for (const fl of FLORA_GUIDE_CATALOG) {
          const count = cuttingsBasket[fl.id] || 0;
          const item = document.createElement('div');
          item.className = `wonder-item${count > 0 ? ' unlocked' : ''}`;
          const ft = document.createElement('div');
          ft.className = 'wonder-title';
          ft.textContent = count > 0 ? `${fl.name} · 篮存 ${count}` : fl.name;
          const fh = document.createElement('div');
          fh.className = 'wonder-hint';
          fh.textContent = `${fl.ecoTags.slice(0, 2).join(' / ')} · 吸氮 ${fl.nitrateUptake}`;
          item.appendChild(ft);
          item.appendChild(fh);
          list.appendChild(item);
        }
        card.appendChild(list);
      } else {
        const list = document.createElement('div');
        list.className = 'bio-list';
        const wMod = getWeatherModifier(currentWeather);
        const wBanner = document.createElement('div');
        wBanner.className = 'chem-chip';
        wBanner.textContent = `今日天象：${wMod.label} · ${wMod.asmrHint}`;
        list.appendChild(wBanner);

        for (let i = chronicleEntries.length - 1; i >= 0; i--) {
          const ch = chronicleEntries[i];
          const row = document.createElement('div');
          row.className = 'wonder-item unlocked';
          const cHead = document.createElement('div');
          cHead.className = 'wonder-title';
          cHead.textContent = `[${ch.moodGrade}] ${ch.headline}`;
          const cBody = document.createElement('div');
          cBody.className = 'wonder-hint';
          cBody.textContent = ch.bullets.slice(0, 2).join(' · ');
          row.appendChild(cHead);
          row.appendChild(cBody);
          list.appendChild(row);
        }
        card.appendChild(list);
      }

      const closeWBtn = document.createElement('button');
      closeWBtn.id = 'btn-wonders-close';
      closeWBtn.className = 'pill-btn';
      closeWBtn.textContent = '合上博物志';
      closeWBtn.addEventListener('click', () => {
        wondersModalOpen = false;
        renderHud();
      });
      card.appendChild(closeWBtn);
      backdrop.appendChild(card);
      hudRoot.appendChild(backdrop);
    }

    if (postcardDataUrl) {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop hud-interactive';
      const card = document.createElement('div');
      card.className = 'postcard-card';
      addSheetGrabberAndDismiss(backdrop, card, () => {
        postcardDataUrl = null;
        renderHud();
      });

      const img = document.createElement('img');
      img.className = 'postcard-preview';
      img.src = postcardDataUrl;

      const fmtBar = document.createElement('div');
      fmtBar.className = 'postcard-fmt-bar';
      const formats: Array<{ id: PostcardFormat; label: string }> = [
        { id: 'panorama', label: '🖼 全景明信片' },
        { id: 'current', label: '🔬 特写图' },
        { id: 'fieldcard', label: '📖 4:5图鉴卡' },
        { id: 'wallpaper', label: '📱 9:16壁纸' },
      ];
      for (const fmt of formats) {
        const fb = document.createElement('button');
        fb.id = `btn-export-fmt-${fmt.id}`;
        fb.className = `opt-pill${postcardType === fmt.id ? ' active' : ''}`;
        fb.textContent = fmt.label;
        fb.addEventListener('click', () => {
          postcardType = fmt.id;
          postcardDataUrl = renderer.exportPostcard(postcardType, buildPostcardMeta());
          renderHud();
        });
        fmtBar.appendChild(fb);
      }

      const row = document.createElement('div');
      row.className = 'postcard-actions';

      const saveBtn = document.createElement('button');
      saveBtn.id = 'btn-postcard-save';
      saveBtn.className = 'pill-btn active';
      saveBtn.textContent = '💾 保存相册';
      saveBtn.addEventListener('click', async () => {
        if (!postcardDataUrl) return;
        const ok = await platformBridge.saveImageDataUrl(postcardDataUrl, `micro_rainforest_${postcardType}.png`);
        showToast(ok ? '已保存高清生态成果图' : '请长按图片保存');
      });

      const shareBtn = document.createElement('button');
      shareBtn.id = 'btn-postcard-share';
      shareBtn.className = 'pill-btn';
      shareBtn.textContent = '📕 发笔记';
      shareBtn.addEventListener('click', async () => {
        if (!postcardDataUrl) return;
        const ok = await platformBridge.postNoteWithImage(
          postcardDataUrl,
          `${world.recipe.name} · 微境生态缸`,
          `我在微境雨林养护第 ${Math.floor(simDay)} 日，甜点评分 ${lastSweetSpotScore}，已收集 ${wondersUnlocked.length}/18 项生态奇观！`
        );
        showToast(ok ? '已唤起小红书发布器' : '已生成成果图（请在小红书小程序内一键发笔记）');
      });

      const closeBtn = document.createElement('button');
      closeBtn.id = 'btn-postcard-close';
      closeBtn.className = 'pill-btn';
      closeBtn.textContent = '关闭';
      closeBtn.addEventListener('click', () => {
        postcardDataUrl = null;
        renderHud();
      });

      row.appendChild(saveBtn);
      row.appendChild(shareBtn);
      row.appendChild(closeBtn);
      card.appendChild(img);
      card.appendChild(fmtBar);
      card.appendChild(row);
      backdrop.appendChild(card);
      hudRoot.appendChild(backdrop);
    }
  };

  const renderHud = () => {
    hudRoot.innerHTML = '';
    sleepCountdownEl = null;
    showcaseActCaptionEl = null;
    showcaseTitleEl = null;
    showcaseTaglineEl = null;
    showcaseCtaEl = null;
    showcaseTimerEl = null;
    timelapseBannerEl = null;
    cyclingChartCanvas = null;
    cyclingMetricNh3El = null;
    cyclingMetricNo2El = null;
    cyclingMetricNo3El = null;
    cyclingMetricO2PhEl = null;
    cyclingTipEl = null;
    cyclingAlertEl = null;
    cyclingBtnNitrifierEl = null;
    cyclingBtnWaterChangeEl = null;
    cyclingBtnCleanupEl = null;
    cyclingCausalEl = null;
    cyclingLaunchBtnEl = null;

    if (genesis.phase === 'showcase') {
      renderShowcaseHud();
    } else if (genesis.phase === 'genesis') {
      renderGenesisHud();
    } else if (genesis.phase === 'play') {
      renderPlayHud();
    }
  };

  // Multi-touch Pan, Pinch-Zoom, & Direct World Gestures across Showcase / Genesis / Play
  const activePointers = new Map<number, { x: number; y: number }>();
  let pinchStartDist = 0;
  let pointerMoved = false;
  let downPos = { x: 0, y: 0 };
  let lastWorldPt: { x: number; y: number } | null = null;
  let lastCssPt = { x: 0, y: 0 };

  const getLocalCss = (ev: PointerEvent) => {
    const rect = mountEl.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  };

  const clearActivePointers = () => {
    activePointers.clear();
    pinchStartDist = 0;
    lastWorldPt = null;
  };

  mountEl.addEventListener('pointerdown', (ev: PointerEvent) => {
    audio.initOnGesture();
    if (genesis.phase === 'showcase') {
      clearActivePointers();
      unlockShowcaseAudio();
      if (!showShowcaseSkip && genesis.showcaseElapsed < 20) {
        showShowcaseSkip = true;
        renderHud();
      }
      return;
    }
    if (genesis.phase === 'transition_to_genesis') {
      clearActivePointers();
      return;
    }

    const pt = getLocalCss(ev);
    // A new primary finger always starts a fresh gesture; purge any stale ghost pointers from iOS/mobile
    if (ev.isPrimary && activePointers.size > 0) {
      activePointers.clear();
      pinchStartDist = 0;
    }
    activePointers.set(ev.pointerId, pt);
    mountEl.setPointerCapture?.(ev.pointerId);

    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pointerMoved = true;
      return;
    }

    pointerMoved = false;
    downPos = pt;
    lastCssPt = pt;
    const wPt = renderer.screenToWorld(pt.x, pt.y);
    lastWorldPt = wPt;

    if (genesis.phase === 'genesis' && wPt) {
      if (genesis.stepIndex === 2) {
        const prevThin = genesis.getChemistry().thinDrainageCount;
        const wasFull = genesis.drainageFill >= 0.99;
        genesis.pourDrainageAt(wPt.x);
        audio.playGravelPour();
        const nextThin = genesis.getChemistry().thinDrainageCount;
        const isFull = genesis.drainageFill >= 0.99;
        if (nextThin !== prevThin || isFull !== wasFull) renderHud();
      } else if (genesis.stepIndex === 3) {
        const wasFlat = !genesis.recipe.sculptOffsets.some((v) => Math.abs(v) > 0.2);
        genesis.sculptTerrainAt(wPt.x, wPt.y, 0);
        audio.playSandSculpt();
        if (wasFlat) renderHud();
      } else if (genesis.stepIndex === 5) {
        genesis.setFillingWater(true);
        audio.setWaterFillFlow(1);
      } else if (genesis.stepIndex === 6) {
        if (eco.paintMossAt(wPt.x, wPt.y)) genesis.recordMossPainted();
      }
      return;
    }

    if (genesis.phase === 'play' && wPt) {
      if (toolMode === 'care') {
        eco.scrubAt(wPt.x, wPt.y);
      } else if (toolMode === 'plant' && plantChoice === 'moss') {
        if (eco.paintMossAt(wPt.x, wPt.y)) {
          playMossStrokes++;
          playMossTended = true;
        }
      }
    }
  });

  mountEl.addEventListener('pointermove', (ev: PointerEvent) => {
    const pt = getLocalCss(ev);
    if (ev.pointerType === 'mouse' && activePointers.size === 0 && renderer.isInsideTank(pt.x, pt.y)) {
      const hoverWorld = renderer.screenToWorld(pt.x, pt.y);
      if (hoverWorld) {
        renderer.setPointerParallax((hoverWorld.x / WORLD_W) * 2 - 1);
      }
    }
    if (!activePointers.has(ev.pointerId)) return;
    activePointers.set(ev.pointerId, pt);

    if (genesis.phase === 'showcase' || genesis.phase === 'transition_to_genesis') return;

    if (activePointers.size === 2) {
      locateTrackActive = false;
      if (isDashboardEcoLensMode(ecoLensMode)) {
        exitEcoDashboardIfOpen(false);
        renderHud();
      }
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchStartDist > 8) {
        const midX = (pts[0].x + pts[1].x) * 0.5;
        const midY = (pts[0].y + pts[1].y) * 0.5;
        renderer.zoomByFactor(dist / pinchStartDist, midX, midY);
      }
      pinchStartDist = dist;
      return;
    }

    if (Math.hypot(pt.x - downPos.x, pt.y - downPos.y) > 5) {
      pointerMoved = true;
    }

    const wPt = renderer.screenToWorld(pt.x, pt.y);
    if (genesis.phase === 'genesis') {
      if (wPt && genesis.stepIndex === 2) {
        const prevThin = genesis.getChemistry().thinDrainageCount;
        const wasFull = genesis.drainageFill >= 0.99;
        genesis.pourDrainageAt(wPt.x);
        audio.playGravelPour();
        const nextThin = genesis.getChemistry().thinDrainageCount;
        const isFull = genesis.drainageFill >= 0.99;
        if (nextThin !== prevThin || isFull !== wasFull) renderHud();
      } else if (wPt && genesis.stepIndex === 3) {
        const wasFlat = !genesis.recipe.sculptOffsets.some((v) => Math.abs(v) > 0.2);
        const dy = lastWorldPt ? wPt.y - lastWorldPt.y : 0;
        genesis.sculptTerrainAt(wPt.x, wPt.y, dy);
        audio.playSandSculpt();
        if (wasFlat && genesis.recipe.sculptOffsets.some((v) => Math.abs(v) > 0.2)) {
          renderHud();
        }
      } else if (wPt && genesis.stepIndex === 4 && lastWorldPt && Math.abs(wPt.x - lastWorldPt.x) >= 2) {
        genesis.nudgeHardscapeX(Math.sign(wPt.x - lastWorldPt.x) * 2);
      } else if (wPt && genesis.stepIndex === 6) {
        if (eco.paintMossAt(wPt.x, wPt.y)) genesis.recordMossPainted();
      } else if (genesis.stepIndex === 7 && pointerMoved) {
        renderer.panByScreenDelta(pt.x - lastCssPt.x, pt.y - lastCssPt.y);
      }
      lastCssPt = pt;
      if (wPt) lastWorldPt = wPt;
      return;
    }

    if (toolMode === 'observe' || toolMode === 'feed') {
      if (pointerMoved) {
        locateTrackActive = false;
        renderer.panByScreenDelta(pt.x - lastCssPt.x, pt.y - lastCssPt.y);
      }
    } else if (toolMode === 'prune' && wPt && lastWorldPt) {
      const cuts = eco.cutAlongSegment(lastWorldPt.x, lastWorldPt.y, wPt.x, wPt.y);
      if (cuts > 0) {
        const spNames: Record<string, string> = {
          rotala: '红宫廷',
          vallisneria: '苦草',
          anubias: '小水榕',
          marimo: '绿藻球',
          fern_vine: '垂吊藤',
        };
        const gainedLabels: string[] = [];
        for (const sp of Object.keys(eco.lastCutSpeciesCounts)) {
          const cnt = eco.lastCutSpeciesCounts[sp] || 0;
          if (cnt <= 0) continue;
          const mappedSp = sp === 'marimo' ? 'anubias' : sp;
          cuttingsBasket = recordPrunedCuttings(cuttingsBasket, mappedSp, cnt);
          gainedLabels.push(`${spNames[mappedSp] || mappedSp} +${cnt}`);
        }
        if (gainedLabels.length === 0) {
          cuttingsBasket = recordPrunedCuttings(cuttingsBasket, 'rotala', cuts);
          gainedLabels.push(`红宫廷 +${cuts}`);
        }
        showToast(`✂️ 修剪入篮：${gainedLabels.join(' · ')}（可切到「种草」扦插）`);
      }
    } else if (toolMode === 'care' && wPt) {
      eco.scrubAt(wPt.x, wPt.y);
    } else if (toolMode === 'plant' && plantChoice === 'moss' && wPt) {
      if (eco.paintMossAt(wPt.x, wPt.y)) {
        playMossStrokes++;
        playMossTended = true;
      }
    }

    lastCssPt = pt;
    if (wPt) lastWorldPt = wPt;
  });

  mountEl.addEventListener('pointerleave', () => {
    renderer.setPointerParallax(0);
  });

  const onPointerEnd = (ev: PointerEvent) => {
    if (!activePointers.has(ev.pointerId)) return;
    const pt = getLocalCss(ev);
    activePointers.delete(ev.pointerId);
    if (activePointers.size < 2) pinchStartDist = 0;
    if (activePointers.size === 1) {
      const rem = activePointers.values().next().value;
      if (rem) {
        lastCssPt = rem;
        lastWorldPt = renderer.screenToWorld(rem.x, rem.y);
      }
      pointerMoved = true;
      return;
    }

    if (genesis.phase === 'genesis') {
      if (genesis.stepIndex === 5 && genesis.isFillingWater) {
        genesis.setFillingWater(false);
        audio.setWaterFillFlow(0);
      } else if (genesis.stepIndex === 6 && !pointerMoved && activePointers.size === 0 && activeStep6Seedling) {
        const wPt = renderer.screenToWorld(pt.x, pt.y);
        if (wPt) {
          const res = eco.placeFloraSeedAt(activeStep6Seedling, wPt.x, wPt.y);
          if (res.ok) {
            genesis.addStarterFloraIfRoom(activeStep6Seedling, true);
          }
          showToast(res.hint);
          renderHud();
        }
      } else if (genesis.stepIndex === 7 && !pointerMoved && activePointers.size === 0) {
        const wPt = renderer.screenToWorld(pt.x, pt.y);
        if (wPt) {
          const msg = eco.tapInteract(wPt.x, wPt.y);
          if (msg) showToast(msg);
        }
      }
      lastWorldPt = null;
      return;
    }

    if (genesis.phase !== 'play') return;

    if (!pointerMoved && activePointers.size === 0 && skipCurrentCutsceneIfAny()) {
      return;
    }

    if (toolMode === 'care') {
      eco.releaseBrush();
    }

    if (!pointerMoved && activePointers.size === 0) {
      const wPt = renderer.screenToWorld(pt.x, pt.y);
      if (wPt) {
        if (wallPlantingMode) {
          const anchor = renderer.findWallAnchorAtWorld(wPt.x, wPt.y, 26);
          if (anchor) {
            if (selectedWallFlora === 'trim') {
              const tr = trimWallAnchor(wallPlants, anchor.id);
              wallPlants = tr.plants;
              renderer.setWallPlants(wallPlants);
              if (tr.removed) {
                audio.playSnip();
                showToast('✂️ 已清理该处岩缝背板植物');
                persistPlaySlot(activeSaveSlot, true);
              } else {
                showToast('这处岩缝目前是空的');
              }
            } else {
              const sp = anchor.allowedSpecies.indexOf(selectedWallFlora) !== -1
                ? selectedWallFlora
                : (anchor.allowedSpecies[0] ?? selectedWallFlora);
              const pl = plantOnWallAnchor(wallPlants, anchor.id, sp);
              wallPlants = pl.plants;
              renderer.setWallPlants(wallPlants);
              audio.playPlantSilt();
              showToast(`${WALL_FLORA_META[sp].icon} ${pl.replaced ? '已更换栽种' : '已在岩缝定植'}「${WALL_FLORA_META[sp].label}」`);
              persistPlaySlot(activeSaveSlot, true);
            }
            renderHud();
          } else {
            showToast('请轻点背板上发光的岩缝光圈进行栽种');
          }
          lastWorldPt = null;
          return;
        }
        if (toolMode === 'observe') {
          let hit = eco.inspectAt(wPt.x, wPt.y);
          if (
            !hit &&
            lifecycleState.glassFrog.visible &&
            Math.hypot(lifecycleState.glassFrog.x + 7 - wPt.x, lifecycleState.glassFrog.y + 5 - wPt.y) < 20
          ) {
            hit = {
              targetId: 'glass_frog',
              x: lifecycleState.glassFrog.x + 7,
              y: lifecycleState.glassFrog.y + 5,
              hadHalo: eco.dismissSpeciesHalo('glass_frog'),
            };
          }
          if (!hit) {
            const rarePos = renderer.getRareAquaticPositions();
            if (rarePos.oto && Math.hypot(rarePos.oto.x - wPt.x, rarePos.oto.y - wPt.y) < 20) {
              hit = { targetId: 'otocinclus', x: rarePos.oto.x, y: rarePos.oto.y, hadHalo: false };
            } else if (rarePos.amano && Math.hypot(rarePos.amano.x - wPt.x, rarePos.amano.y - wPt.y) < 20) {
              hit = { targetId: 'amano_shrimp', x: rarePos.amano.x, y: rarePos.amano.y, hadHalo: false };
            }
          }
          const msg = eco.tapInteract(wPt.x, wPt.y);
          recordStarter('tap_critter');
          if (hit) {
            const profile =
              hit.targetId === 'otocinclus'
                ? {
                    id: 'otocinclus',
                    nameCn: '小精灵鱼',
                    category: '水中精灵' as const,
                    tagline: '开缸步入稳态后主动造访的小型吸盘鱼，专心舔食叶面与玻璃褐藻。',
                    careTip: '喜欢高溶氧水流与丰富水草遮荫，无需额外投喂。',
                  }
                : hit.targetId === 'amano_shrimp'
                  ? {
                      id: 'amano_shrimp',
                      nameCn: '大和藻虾',
                      category: '水中精灵' as const,
                      tagline: '甲壳半透明带点斑的除藻能手，水草稳健时悄悄栖身于石缝间。',
                      careTip: '保持低氨氮与稳水流即可长久陪伴，还会协助修剪丝状藻。',
                    }
                  : getInspectProfile(hit.targetId);
            const matchedHero =
              heroBios.find((b) => b.species === hit!.targetId && b.seenByUser === false) ??
              heroBios.find((b) => b.species === hit!.targetId && Boolean(b.mutationTag)) ??
              heroBios.find((b) => b.species === hit!.targetId);
            if (matchedHero && matchedHero.seenByUser === false) {
              heroBios = markHeroInteracted(heroBios, matchedHero.uid);
            }
            const formatted = formatTapInspectCard(profile, matchedHero);
            activeInspectCard = {
              targetId: hit.targetId,
              title: formatted.title,
              subtitle: formatted.subtitle,
              badge: hit.hadHalo ? '✨ 初次相识' : formatted.badge,
              careTip: profile.careTip,
              heroUid: matchedHero?.uid,
              isMutated: Boolean(matchedHero?.mutationTag),
              mutationTag: matchedHero?.mutationTag,
            };
            renderer.setInspectFocus(hit.x, hit.y);
            const sigCaption = fireSignatureAction(hit.targetId, false);
            if (hit.hadHalo) {
              showToast(`✨ 认识了新伙伴：${profile.nameCn}`);
            } else if (sigCaption && !cutsceneState.active) {
              showToast(`✨ ${sigCaption}`);
            } else if (msg && !cutsceneState.active) {
              showToast(msg);
            }
            renderHud();
          } else {
            if (activeInspectCard || locateTrackActive) {
              dismissInspectAndReturnCamera();
              renderHud();
            }
            if (msg) showToast(msg);
          }
        } else if (toolMode === 'feed') {
          if (feedType === 'pellet') {
            eco.dropFood(wPt.x, wPt.y);
          } else {
            eco.releaseFruitFlies(wPt.x, wPt.y);
          }
          recordStarter('feed');
        } else if (toolMode === 'plant') {
          if (plantChoice === 'moss') {
            if (!eco.paintMossAt(wPt.x, wPt.y)) {
              showToast('苔藓只附着在木石向阳顶面');
            } else {
              playMossStrokes++;
              playMossTended = true;
            }
          } else {
            const stock = cuttingsBasket[plantChoice] || 0;
            if (stock <= 0) {
              showToast('当前品种插条为 0！先切到「修剪」剪几枝母株即可繁殖');
              return;
            }
            const ok =
              plantChoice === 'fern_vine'
                ? eco.plantVineAt(wPt.x, wPt.y)
                : eco.plantAt(wPt.x, wPt.y, plantChoice);
            if (!ok) {
              showToast(
                plantChoice === 'fern_vine'
                  ? '请点击沉木底缘或岩壁下方悬垂定植'
                  : '请点击水面以下河沙处种草'
              );
            } else {
              const used = consumeCuttingForPlant(cuttingsBasket, plantChoice);
              if (used.ok) {
                cuttingsBasket = used.nextBasket;
                showToast(`🌱 消耗 1 份插条成功扦插（余 ${cuttingsBasket[plantChoice] || 0}）`);
                renderHud();
              }
            }
          }
        }
      }
    }
    lastWorldPt = null;
  };

  mountEl.addEventListener('pointerup', onPointerEnd);
  mountEl.addEventListener('pointercancel', onPointerEnd);
  mountEl.addEventListener('lostpointercapture', (ev: PointerEvent) => {
    activePointers.delete(ev.pointerId);
    if (activePointers.size < 2) pinchStartDist = 0;
  });
  window.addEventListener('pointerup', (ev: PointerEvent) => {
    if (activePointers.has(ev.pointerId)) {
      onPointerEnd(ev);
    }
  });
  window.addEventListener('pointercancel', (ev: PointerEvent) => {
    if (activePointers.has(ev.pointerId)) {
      onPointerEnd(ev);
    }
  });
  window.addEventListener('blur', () => {
    clearActivePointers();
  });

  mountEl.addEventListener(
    'wheel',
    (ev: WheelEvent) => {
      ev.preventDefault();
      if (genesis.phase !== 'play') return;
      const rect = mountEl.getBoundingClientRect();
      const fx = ev.clientX - rect.left;
      const fy = ev.clientY - rect.top;
      if (renderer.isInsideTank(fx, fy)) {
        if (isDashboardEcoLensMode(ecoLensMode)) {
          exitEcoDashboardIfOpen(false);
          renderHud();
        }
        renderer.zoomByFactor(ev.deltaY < 0 ? 1.12 : 0.9, fx, fy);
      }
    },
    { passive: false }
  );

  window.addEventListener('resize', () => {
    renderer.resize(mountEl.clientWidth, mountEl.clientHeight);
  });

  // Block mobile long-press context menu & accidental text selection outside text inputs
  stageShell.addEventListener('contextmenu', (ev: Event) => {
    const target = ev.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    ev.preventDefault();
  });
  stageShell.addEventListener('selectstart', (ev: Event) => {
    const target = ev.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    ev.preventDefault();
  });

  document.addEventListener('visibilitychange', () => {
    audio.handleVisibilityChange();
    clearActivePointers();
    if (document.hidden) {
      eco.isMisting = false;
      eco.isFanning = false;
      eco.releaseBrush();
      genesis.setFillingWater(false);
      persistPlaySlot(activeSaveSlot, true);
    }
  });

  platformBridge.setBeforeSocialHook(() => {
    showToast('正在准备保存到相册...');
  });

  const mountIntroCurtain = () => {
    const curtain = document.createElement('div');
    curtain.id = 'intro-curtain';
    curtain.className = 'intro-curtain';
    const enterBtn = document.createElement('button');
    enterBtn.id = 'btn-intro-enter';
    enterBtn.className = 'intro-enter-btn';
    const titleSpan = document.createElement('span');
    titleSpan.className = 'intro-enter-title';
    titleSpan.textContent = '微境雨林 · 造物主纪元';
    const subSpan = document.createElement('span');
    subSpan.className = 'intro-enter-sub';
    subSpan.textContent = '轻触启幕';
    enterBtn.appendChild(titleSpan);
    enterBtn.appendChild(subSpan);
    enterBtn.addEventListener('click', () => {
      if (!showcaseAwaitingEntry) return;
      showcaseAwaitingEntry = false;
      unlockShowcaseAudio();
      enterBtn.classList.add('leaving');
      genesis.startShowcase();
      renderHud();
      window.setTimeout(() => {
        curtain.classList.add('fade-out');
      }, 360);
      window.setTimeout(() => {
        curtain.remove();
      }, 2100);
    });
    curtain.appendChild(enterBtn);
    const verTag = document.createElement('div');
    verTag.id = 'app-version-tag';
    verTag.textContent = formatAppVersionLabel();
    verTag.style.position = 'absolute';
    verTag.style.bottom = '14px';
    verTag.style.left = '0';
    verTag.style.right = '0';
    verTag.style.textAlign = 'center';
    verTag.style.fontSize = '10px';
    verTag.style.letterSpacing = '0.06em';
    verTag.style.color = 'rgba(214, 240, 232, 0.36)';
    verTag.style.pointerEvents = 'none';
    curtain.appendChild(verTag);
    stageShell.appendChild(curtain);
  };

  renderHud();
  mountIntroCurtain();
  void bridgedStore.syncFromBridge().then((updated) => {
    if (updated && genesis.phase === 'showcase') {
      renderHud();
    }
  });

  let lastTime = performance.now();
  let hudRefreshAccum = 0;
  const tick = (now: number) => {
    const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (genesis.phase === 'showcase') {
      if (showcaseAwaitingEntry) {
        requestAnimationFrame(tick);
        return;
      }
      const snap = genesis.stepShowcase(dtSec, renderer.getOverviewZoomPublic());
      eco.lighting = snap.lighting;
      for (const cue of snap.cuesToFire) {
        eco.triggerShowcaseCue(cue);
      }
      renderer.setCameraDirect(snap.camX, snap.camY, snap.zoom);
      if (showcaseActCaptionEl) {
        showcaseActCaptionEl.textContent = snap.actCaption;
        showcaseActCaptionEl.style.opacity = snap.captionOpacity.toFixed(3);
      }
      if (showcaseTitleEl) showcaseTitleEl.style.opacity = snap.subtitleOpacity.toFixed(3);
      if (showcaseTaglineEl) showcaseTaglineEl.style.opacity = snap.subtitleOpacity.toFixed(3);
      if (showcaseCtaEl) {
        showcaseCtaEl.style.opacity = snap.ctaOpacity.toFixed(3);
        showcaseCtaEl.style.visibility = snap.ctaOpacity > 0.05 ? 'visible' : 'hidden';
        showcaseCtaEl.style.pointerEvents = snap.ctaOpacity > 0.12 ? 'auto' : 'none';
      }
      if (showcaseTimerEl) {
        const secInt = Math.min(26, Math.floor(snap.elapsed));
        showcaseTimerEl.textContent = `示范生态缸序幕 · 00:${secInt < 10 ? '0' : ''}${secInt} / 00:26`;
      }
    } else if (genesis.phase === 'transition_to_genesis') {
      const tr = genesis.stepTransition(dtSec);
      if (tr.shouldSwapToEmpty) {
        swapToEmptyGenesisTank();
      }
      renderer.setGenesisOverlay({
        waterFillLevel: 0,
        activeFlowing: false,
        particles: [],
        veilAlpha: tr.veilAlpha,
        showLid: false,
        lidOpenPct: 50,
      });
      if (tr.finished) {
        renderer.setGenesisOverlay({
          waterFillLevel: 0,
          activeFlowing: false,
          particles: genesis.particles,
          veilAlpha: 0,
          showLid: genesis.recipe.enclosure === 'semi_closed',
          lidOpenPct: genesis.recipe.lidOpenPct,
        });
        renderHud();
      }
    } else if (genesis.phase === 'genesis') {
      const wasFilling = genesis.isFillingWater;
      genesis.step(dtSec);
      if (genesis.needsRebake) {
        genesis.needsRebake = false;
        rebakeGenesisWorld(genesis.stepIndex >= 6);
      }
      if (genesis.stepIndex === 5 || genesis.stepIndex === 6) {
        const baseFlow =
          genesis.recipe.flowLevel === 'rapids' ? 1.5 : genesis.recipe.flowLevel === 'waterfall_mid' ? 1.0 : 0.35;
        eco.flowIntensity = baseFlow;
        if (genesis.stepIndex === 5) {
          const vBtn = document.getElementById('btn-fill-valve');
          if (vBtn && genesis.isFillingWater) {
            vBtn.textContent = `💧 放水成瀑中... ${Math.round(genesis.waterFillLevel * 100)}%`;
          } else if (vBtn && wasFilling && !genesis.isFillingWater) {
            renderHud();
          }
        }
      }
      if (genesis.stepIndex === 7) {
        const snap = genesis.getCyclingSnapshot();
        eco.waterBloom = snap.bloom;
        eco.waterTannin = snap.tannin;
        eco.woodBiofilm = snap.biofilm;
        eco.brownAlgaeLevel = snap.brownAlgae;
        eco.whiteMold = snap.whiteMold;
        eco.humidityPct = snap.humidityPct;
        eco.fishStress = snap.stressLevel;
        eco.setWaterChemistry(snap.ammonia, snap.nitrite, snap.dissolvedO2);
        const baseFlow =
          genesis.recipe.flowLevel === 'rapids' ? 1.45 : genesis.recipe.flowLevel === 'waterfall_mid' ? 1.0 : 0.35;
        eco.flowIntensity = snap.aerationBoosted ? Math.max(1.5, baseFlow * 1.35) : baseFlow;
        eco.lighting = step7TrialLight ?? (snap.lightDimmed ? 'dusk' : 'day');

        cyclingHudAccum += dtSec;
        if (cyclingHudAccum >= 0.12) {
          cyclingHudAccum = 0;
          updateCyclingTelemetryDom(snap);
        }
        if (snap.isCycled && !lastTimelapseDoneRendered) {
          lastTimelapseDoneRendered = true;
          audio.playGenesisComplete();
          showToast('✨ 硝化闭环已成！水体晶澈，现在迎入鱼蛙最稳妥');
          updateCyclingTelemetryDom(snap);
        }
      }
      const revMetrics = genesis.getRevealMetrics();
      renderer.setGenesisOverlay({
        waterFillLevel: genesis.stepIndex < 5 ? 0 : genesis.waterFillLevel,
        activeFlowing:
          genesis.isFillingWater || (genesis.stepIndex === 5 && genesis.waterFillLevel >= 0.08) || genesis.stepIndex >= 6,
        waterfallPreview:
          genesis.stepIndex === 4 ||
          (genesis.stepIndex === 5 && genesis.waterFillLevel < 0.08 && !genesis.isFillingWater),
        particles: genesis.particles,
        veilAlpha: 0,
        showLid: genesis.recipe.enclosure === 'semi_closed',
        lidOpenPct: genesis.recipe.lidOpenPct,
        hardscapeDropOffsetY: genesis.stepIndex === 4 ? revMetrics.hardscapeDropOffsetY : 0,
        substrateRevealAlpha: genesis.stepIndex === 3 ? revMetrics.substrateAlpha : 1,
      });
      renderer.updateCamera(dtSec);
    } else {
      renderer.updateCamera(dtSec);
    }

    if (genesis.phase === 'play') {
      signatureActionState = stepSignatureActions(signatureActionState, eco.elapsed);
      renderer.setSignatureActionState(signatureActionState);
      const csRes = stepCutsceneDirector(cutsceneState, dtSec);
      cutsceneState = csRes.nextState;
      if (csRes.emittedReaction) {
        eco.applyForestReaction(csRes.emittedReaction);
      }
      renderer.setActiveCutscene(cutsceneState.active);
      if (cutsceneState.active) {
        if (activeCutsceneDomId !== cutsceneState.active.id) {
          clearCutsceneSubtitleDom();
          const subEl = createCinemaSubtitleOverlay(cutsceneState.active, () => {
            skipCurrentCutsceneIfAny();
          });
          if (subEl) {
            subEl.style.pointerEvents = 'auto';
            stageShell.appendChild(subEl);
            activeCutsceneSubtitleEl = subEl;
            activeCutsceneDomId = cutsceneState.active.id;
          }
        } else {
          updateCinemaSubtitleOpacity(activeCutsceneSubtitleEl, cutsceneState.active);
        }
      } else {
        clearCutsceneSubtitleDom();
      }
      if (csRes.finishedKind === 'offline_timelapse' && pendingOfflineReportForNote) {
        showOfflineNoteStrip(pendingOfflineReportForNote);
        pendingOfflineReportForNote = null;
      }
    }

    eco.step(dtSec);
    renderer.render();

    if (genesis.phase === 'play') {
      simDay += dtSec / 180;
      if (eco.ammoniaLevel > 0 || eco.nitriteLevel > 0) {
        const decay = dtSec * 0.015 * Math.max(0.4, eco.cyclingMaturity);
        eco.setWaterChemistry(
          Math.max(0, eco.ammoniaLevel - decay),
          Math.max(0, eco.nitriteLevel - decay),
          eco.dissolvedO2
        );
      }

      microEvalAccum += dtSec;
      if (microEvalAccum >= 1.0) {
        const evalDt = microEvalAccum;
        microEvalAccum = 0;
        const chemNow = computeRecipeChemistrySummary(world.recipe);
        const wMod = getWeatherModifier(currentWeather);
        const eqEnv = eqController.step(
          {
            tempC: waterTempC,
            humidityPct: eco.humidityPct,
            nh3: eco.ammoniaLevel,
            nitrite: eco.nitriteLevel,
            no3: Math.round(14 + eco.nitriteLevel * 15),
            tannin: eco.waterTannin,
            greenWater: microCrises.greenWater,
            whiteMold: microCrises.whiteMold,
            duckweedCover: microCrises.duckweedCover,
            planaria: microCrises.planaria,
            bioMaturity: eco.cyclingMaturity,
            bloom: eco.waterBloom,
          },
          evalDt
        );
        const wallEco = computeBackWallEcoModifiers(world.backWallStyle, world.upperWaterStyle, wallPlants);
        waterTempC = eqEnv.nextState.tempC;
        if (!eco.isMisting && !eco.isFanning) {
          const rawHumDelta = wMod.humidityDelta * 0.04 + (eqEnv.nextState.humidityPct - eco.humidityPct) * 0.15;
          const adjHumDelta = rawHumDelta < 0 ? rawHumDelta * wallEco.humidityEvapMultiplier : rawHumDelta;
          eco.humidityPct = Math.max(35, Math.min(99, eco.humidityPct + adjHumDelta));
        }

        const isNightNow = lighting === 'night' || eco.lightBlend > 1.4;
        const evStep = stepMicroEvents(
          microEventState,
          {
            simDay,
            isProtected: carryingState.protected,
            isOverloaded: carryingState.overloaded,
            isNight: isNightNow,
            hasDriftwood: world.recipe.hardscape === 'azalea_wood',
          },
          evalDt
        );
        microEventState = evStep.nextState;
        if (evStep.justStarted) {
          showToast(`🌦 偶发微意外：${evStep.justStarted.title}（点下方提示条一键应对）`);
          renderHud();
        } else if (evStep.justExpired) {
          renderHud();
        }
        const effTempC = waterTempC + evStep.effects.tempDeltaC;
        eco.waterTempC = effTempC;
        if (evStep.effects.humidityDeltaPerSec !== 0) {
          eco.humidityPct = Math.max(35, Math.min(99, eco.humidityPct + evStep.effects.humidityDeltaPerSec * evalDt));
        }
        if (evStep.effects.duckweedDeltaPerSec !== 0) {
          microCrises.duckweedCover = Math.min(1, microCrises.duckweedCover + evStep.effects.duckweedDeltaPerSec * evalDt);
        }
        if (evStep.effects.tanninDeltaPerSec !== 0) {
          eco.waterTannin = Math.min(1, eco.waterTannin + evStep.effects.tanninDeltaPerSec * evalDt);
        }
        if (evStep.effects.greenWaterDeltaPerSec !== 0) {
          microCrises.greenWater = Math.min(1, microCrises.greenWater + evStep.effects.greenWaterDeltaPerSec * evalDt);
        }
        if (evStep.effects.whiteMoldDeltaPerSec !== 0) {
          microCrises.whiteMold = Math.min(1, microCrises.whiteMold + evStep.effects.whiteMoldDeltaPerSec * evalDt);
        }

        const mossCovNow = Math.max(genesis.getMossCoverage(), Math.min(1, playMossStrokes / 16));
        const epiCount =
          (eco.hasBromeliad ? 1 : 0) +
          (eco.hasDendrobium ? 1 : 0) +
          eco.flytraps.length +
          eco.monsteraLeaves.length +
          eco.pitcherPlants.length;
        const floraU = computeFloraBiomassU({
          stems: eco.stems,
          duckweedCover: microCrises.duckweedCover,
          mossCoverage: mossCovNow,
          epiphyteCount: epiCount,
        });
        const faunaSplit = splitFaunaLoad(eco.getActiveFaunaSpeciesIds());
        const lightFactor = lighting === 'night' ? 0.05 : lighting === 'dusk' ? 0.45 : 1.0;
        stepWallFloraGrowth(wallPlants, eco.humidityPct, lightFactor, wallEco.wallGrowthMultiplier, evalDt);
        const anaerobicRatio = chemNow.thinDrainageCount / 16;
        const capRes = stepCarryingCapacity(
          carryingState,
          {
            tempC: effTempC,
            flowIntensity: (eco.flowIntensity + wallEco.flowAerationBonus) * evStep.effects.flowMultiplier,
            duckweedCover: microCrises.duckweedCover,
            lightFactor,
            floraBiomassU: floraU + wallEco.wallFloraBiomassU,
            bioMaturity: eco.cyclingMaturity,
            mediaBioBonus: chemNow.bioBonus + wallEco.mediaBioBonus,
            anaerobicRatio,
            hasSpringtail: eco.hasSpringtail,
            diurnalLoad: faunaSplit.diurnalLoad,
            nocturnalLoad: faunaSplit.nocturnalLoad,
            ammonia: eco.ammoniaLevel,
            greenWater: microCrises.greenWater,
            whiteMold: microCrises.whiteMold,
            planaria: microCrises.planaria,
            healthScore: lastSweetSpotScore,
            sanctuaryLock,
          },
          evalDt
        );
        carryingState = capRes.nextState;
        eco.setWaterChemistry(
          Math.max(0, eco.ammoniaLevel + capRes.nh3Delta),
          eco.nitriteLevel,
          carryingState.dissolvedO2
        );
        if (capRes.greenWaterDelta !== 0) {
          microCrises.greenWater = Math.max(0, Math.min(1, microCrises.greenWater + capRes.greenWaterDelta));
        }
        if (capRes.whiteMoldDelta !== 0) {
          const moldAdj = capRes.whiteMoldDelta > 0 ? capRes.whiteMoldDelta * wallEco.moldMultiplier : capRes.whiteMoldDelta;
          microCrises.whiteMold = Math.max(0, Math.min(1, microCrises.whiteMold + moldAdj));
        }
        if (capRes.casualtyTriggered) {
          const cas = eco.applyGracefulCasualty();
          if (cas) showToast(cas.message);
        }
        if (capRes.statusNote) {
          showToast(capRes.statusNote);
          if (capRes.protectionJustStarted || capRes.protectionJustEnded) {
            renderHud();
          }
        }

        const uptake = computeFloraNitrateAbsorption(countPlantStems());
        const effNo3 = Math.max(2, Math.round(14 + eco.nitriteLevel * 15 - uptake * 0.45 + Math.max(0, capRes.no3Delta)));
        const microRes = stepMicroClimate({
          dtSec: evalDt,
          simDay,
          humidityPct: eco.humidityPct,
          tempC: effTempC,
          nh3: eco.ammoniaLevel,
          no3: effNo3,
          doMgL: eco.dissolvedO2,
          lighting,
          fanActive: eco.isFanning,
          hasSpringtail: eco.hasSpringtail,
          shrimpCount: eco.shrimps.length,
          snailCount: eco.snails.length,
          floatingPlantCover: microCrises.duckweedCover,
          woodBiofilm: eco.woodBiofilm,
          currentCrises: microCrises,
          sanctuaryLock,
          tanninLevel: eco.waterTannin,
          mossCoverage: mossCovNow,
          sweetSpotStreakDays,
          unlockedMutations: mutationsUnlocked,
        });
        microCrises = microRes.nextCrises;
        lastSweetSpotScore = microRes.sweetSpotScore;
        latestMicroWarnings = microRes.warnings;
        if (lastSweetSpotScore >= 82) {
          sweetSpotStreakDays += evalDt / 180;
        } else {
          sweetSpotStreakDays = Math.max(0, sweetSpotStreakDays - evalDt / 90);
        }
        if (microCrises.whiteMold >= 0.35 || microCrises.greenWater >= 0.35 || microCrises.planaria >= 0.3) {
          hadSevereCrisis = true;
        }
        eco.whiteMold = microCrises.whiteMold;
        eco.greenWater = microCrises.greenWater;
        eco.duckweedCover = microCrises.duckweedCover;

        if (microRes.newlyUnlockedMutations.length > 0) {
          for (const m of microRes.newlyUnlockedMutations) {
            if (mutationsUnlocked.indexOf(m) === -1) {
              mutationsUnlocked.push(m);
              const targetSp =
                m === 'shrimp_goldback' || m === 'shrimp_snow'
                  ? 'cherry_shrimp'
                  : m === 'frog_starlight'
                    ? 'cobalt_dart'
                    : 'rotala';
              eco.grantBreathingHalo(targetSp);
              if (heroBios.length > 0) {
                const matchBio = heroBios.find((b) => b.species === targetSp) ?? heroBios[0];
                heroBios = appendHeroMilestone(
                  heroBios,
                  matchBio.uid,
                  simDay,
                  `觉醒${translateMutationTag(m)}`
                ).map((item) =>
                  item.uid === matchBio.uid
                    ? { ...item, mutationTag: item.mutationTag || m, seenByUser: false }
                    : item
                );
                triggerCutscene({
                  kind: 'mutation_awaken',
                  title: `${translateMutationTag(m)} · ${matchBio.name || '微境新星'}`,
                  subtitle: formatMutationStory(m),
                  badge: '星辰觉醒',
                  focusSpecies: targetSp,
                  accentColor: 'gold',
                });
                renderHud();
              } else {
                triggerCutscene({
                  kind: 'mutation_awaken',
                  title: translateMutationTag(m),
                  subtitle: formatMutationStory(m),
                  badge: '星辰觉醒',
                  focusSpecies: targetSp,
                  accentColor: 'gold',
                });
              }
            }
          }
          persistPlaySlot(activeSaveSlot, true);
        }
        if (ecoLensMode !== 'off') {
          const liveSnap = buildEcoLensSnapshot();
          renderer.setEcoLens(ecoLensMode, liveSnap);
          if (isDashboardEcoLensMode(ecoLensMode)) {
            const existingDash = document.getElementById('eco-pro-dashboard');
            if (existingDash && existingDash.parentElement) {
              const freshDash = createEcoDashboardPanel(liveSnap, ecoLensMode, {
                onSwitchMode: setEcoLensModeWithToast,
                onAction: handleEcoDashboardAction,
              });
              if (freshDash) {
                existingDash.parentElement.replaceChild(freshDash, existingDash);
              }
            }
          }
        }
        if (latestMicroWarnings.length > 0 && performance.now() - lastWarningToastAt > 18000) {
          lastWarningToastAt = performance.now();
          showToast(`⚠️ ${latestMicroWarnings[0]}`);
        }

        const wRes = evaluateWonders(buildWonderSnapshot(), wondersUnlocked);
        const clarityPct = Math.round(Math.max(0, 1 - eco.waterBloom * 0.5 - microCrises.greenWater * 0.6) * 100);
        const lcRes = stepRareVisitorsAndLifecycle(
          {
            ...lifecycleState,
            isNight: lighting === 'night' || eco.lightBlend > 1.4,
            humidityPct: eco.humidityPct,
            clarityPct,
            ph: chemNow.targetPh,
            bromeliadWater: eco.bromeliadWater,
            adultFrogsCount: eco.frogs.length,
            isopodCount: eco.isopods.length,
            nh3: eco.ammoniaLevel,
            doMgL: eco.dissolvedO2,
            sanctuaryLock,
          },
          evalDt,
          simDay
        );
        lifecycleState = lcRes.nextState;
        if (lcRes.nh3Delta > 0) {
          eco.setWaterChemistry(eco.ammoniaLevel + lcRes.nh3Delta, eco.nitriteLevel, eco.dissolvedO2);
        }
        for (const ve of lcRes.visitorEvents) {
          let visitorFocus: string | undefined;
          if (ve.indexOf('玻璃蛙') !== -1) {
            visitorFocus = 'glass_frog';
            eco.grantBreathingHalo('glass_frog');
            if (!heroBios.some((b) => b.species === 'glass_frog')) {
              const glassArrival: HeroRecord = {
                uid: `glass_frog_${Math.round(simDay * 10)}`,
                species: 'glass_frog',
                name: '晶心',
                gen: 0,
                bornDay: Math.max(1, Math.round(simDay)),
                events: [`D${Math.max(1, Math.round(simDay))} 循夜露降临微境`],
                seenByUser: false,
              };
              heroBios = [glassArrival].concat(heroBios).slice(0, 24);
            }
          }
          triggerCutscene({
            kind: 'rare_visitor',
            title: '林间惊鸿 · 稀客造访',
            subtitle: ve,
            badge: '林间惊鸿',
            focusSpecies: visitorFocus,
            accentColor: 'cyan',
          });
        }
        for (const ce of lcRes.casualtyEvents) {
          showToast(`⚠️ ${ce}`);
        }
        if (lcRes.newFledglingsCount > 0 && heroBios.length > 0) {
          const parentBio =
            heroBios.find((b) => b.species === 'cobalt_dart' || b.species === 'golden_dart') ?? heroBios[0];
          const mutForChild = mutationsUnlocked.find((m) =>
            parentBio.species.indexOf('shrimp') !== -1 ? m.indexOf('shrimp') !== -1 : m.indexOf('frog') !== -1
          );
          const child = breedNextGeneration(parentBio, simDay, mutForChild);
          heroBios = [child].concat(heroBios).slice(0, 24);
          eco.grantBreathingHalo(child.species);
          triggerCutscene({
            kind: 'offspring_born',
            title: `${child.name} (第${child.gen + 1}代) 破水新生`,
            subtitle: child.mutationTag
              ? `${translateMutationTag(child.mutationTag)} · 林冠晨露同贺新生`
              : '凤梨积水杯中完成变态，踏上湿润苔阶',
            badge: '新生礼赞',
            focusSpecies: child.species,
            accentColor: child.mutationTag ? 'gold' : 'emerald',
          });
          renderHud();
        }

        const dayInt = Math.max(1, Math.floor(simDay));
        if (dayInt > lastChronicleDay) {
          lastChronicleDay = dayInt;
          currentWeather = rollWeatherForDay(dayInt, world.recipe.backdropMood);
          const entry = buildDailyChronicleEntry({
            day: dayInt,
            weather: currentWeather,
            sweetSpotScore: lastSweetSpotScore,
            newWonders: wRes.newlyUnlocked.map((w) => w.title),
            newMutations: microRes.newlyUnlockedMutations.map((m) => MUTATION_LABELS[m] || m),
            newOffspringCount: lcRes.newFledglingsCount,
            crisisAlerts: latestMicroWarnings.slice(0, 1),
          });
          chronicleEntries = appendChronicleEntry(chronicleEntries, entry);
        }

        const hasOrchid = world.recipe.starterFlora.indexOf('orchid') !== -1;
        microDramaState = stepMicroDrama(
          microDramaState,
          {
            presentSpecies: collectPresentSpecies(),
            isNight: lighting === 'night' || eco.lightBlend > 1.4,
            humidityPct: eco.humidityPct,
            hasOrchid,
            flowIntensity: eco.flowIntensity,
          },
          evalDt
        );

        renderer.setPhase4Overlay({
          glassFrog: lifecycleState.glassFrog,
          tadpoleCount: lifecycleState.bromeliadTadpoles.length,
          unlockedMutations: mutationsUnlocked,
          planariaLevel: microCrises.planaria,
          weather: currentWeather,
          activeDrama: microDramaState.active,
          babyFrogletCount: countBabyFroglets(),
        });

        playElapsedSec += evalDt;
        if (wRes.newlyUnlocked.length > 0) {
          const gate = pickDailyWonderUnlock({
            candidates: wRes.newlyUnlocked,
            simDay,
            lastUnlockedSimDay: lastWonderUnlockDay,
            playElapsedSec,
          });
          if (gate.picked) {
            const picked = gate.picked;
            wondersUnlocked = wondersUnlocked.indexOf(picked.id) === -1 ? wondersUnlocked.concat([picked.id]) : wondersUnlocked;
            lastWonderUnlockDay = dayInt;
            if (gate.useCutscene) {
              triggerCutscene({
                kind: 'wonder_unlock',
                title: `${picked.title} (${wondersUnlocked.length}/18)`,
                subtitle: picked.hint,
                badge: '史诗奇观',
                focusSpecies: pickWonderFocusSpecies(picked.id),
                accentColor: 'gold',
              });
            } else {
              unseenWondersCount += 1;
              showToast(`✨ 博物志新收录：${picked.title} (${wondersUnlocked.length}/18)`);
            }
            persistPlaySlot(activeSaveSlot, true);
            renderHud();
          }
        }
      }

      hudRefreshAccum += dtSec;
      if (hudRefreshAccum >= 0.6) {
        hudRefreshAccum = 0;
        const { plain, subline } = getPlainPlayStatus();
        const sub = document.getElementById('eco-subline');
        if (sub) {
          sub.textContent = subline;
        }
        const scrubBtn = document.getElementById('btn-scrub-pill');
        if (scrubBtn) {
          const stats = eco.getAverageAlgaeAndFog();
          scrubBtn.textContent = `🧽 拖动擦缸 (藻${stats.algaePct}% · 雾${stats.fogPct}%)`;
        }
        const ssChip = document.getElementById('btn-sweetspot-chip');
        if (ssChip) {
          ssChip.className = plain.needsCareHint ? 'comfort-chip warn' : 'comfort-chip';
          ssChip.textContent = plain.needsCareHint ? '需照料' : `惬意 ${lastSweetSpotScore}`;
        }
        if (sleepCountdownEl) {
          const remSec = audio.getSleepTimerRemainingSec();
          sleepCountdownEl.textContent = remSec > 0 ? `剩余 ${formatRemainingTime(remSec)}` : '未开启';
        }
      }
    }

    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

bootstrap();
