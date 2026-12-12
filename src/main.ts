import { el as mkEl } from './ui/dom';
import { AudioEngine } from './audio/AudioEngine';
import { initLocale, onLocaleChange, t } from './i18n';
import { createPlaySessionState, resetPlaySessionState } from './app/SessionState';
import { createIosIconElement, type IosIconName } from './ui/IosIcons';
import {
  PLAY_DOCK_TABS,
  createPlayDockElement,
  createPlayTopBadgeElement,
  formatCompactPlaySubline,
  type PlayDockTabId,
} from './ui/PlayHudComponents';
import {
  createCyclingDomRefs,
  renderGenesisHudView,
  resetCyclingDomRefs,
  type CyclingDomRefs,
} from './ui/GenesisHudView';
import {
  renderGoldenFrogWishModalView,
  renderPlayModalsView,
  renderWorldSlotsModalView,
  type MuseumTabId,
} from './ui/PlayModalsView';
import { stepMicroDrama } from './engine/MicroDramaEngine';
import {
  computeOfflineGrowthReport,
  type OfflineDigestReport,
} from './engine/OfflineGrowthEngine';
import {
  enqueueCutscene,
  skipActiveCutscene,
  stepCutsceneDirector,
  type CutsceneRequest,
} from './engine/CutsceneDirector';
import {
  computeSignaturePose,
  normalizeSignatureSpecies,
  stepSignatureActions,
  triggerSignatureAction,
} from './engine/SignatureActionEngine';
import {
  createCinemaSubtitleOverlay,
  createOfflineNoteStrip,
  updateCinemaSubtitleOpacity,
} from './ui/CinemaSubtitleBar';
import { GOLDEN_FROG_WISH_SNAPSHOT, platformBridge } from './bridge/PlatformBridge';
import {
  consumeCuttingForLeaf,
  consumeCuttingForPlant,
  exchangeCuttings,
  getFloraGuideEntry,
  getTotalCuttingsCount,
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
  canBreedNextGeneration,
  countUnseenHeroArrivals,
  createStarterHeroBios,
  formatFieldCardSummary,
  formatMutationStory,
  markHeroInteracted,
  normalizeHeroSpeciesId,
  translateMutationTag,
  translateSpeciesName,
  type HeroLiveStatus,
  type HeroMoodTone,
  type HeroRecord,
} from './data/HeroBiographies';
import { formatTapInspectCard, getInspectProfile } from './data/InspectCatalog';
import {
  diagnoseEcologyCausal,
  getDailyMicroWishes,
  type WishTargetTool,
} from './data/DailyWishGuide';
import {
  evaluateStarterChecklist,
  formatRecipeBenefitPlain,
  markStarterAction,
  translateMetricsToPlainStatus,
  type StarterAction,
} from './data/OnboardingGuide';
import { formatAppVersionLabel } from './data/AppVersion';
import {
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
import { EquipmentController } from './engine/EquipmentController';
import { stepMicroClimate, stepNitrateBalance, type MicroClimateCrises } from './engine/MicroClimateLoop';
import {
  applyOfflineSatietyDecay,
  feedSpeciesSatiety,
  getSpeciesRoleInfo,
  getSpeciesSatiety,
  getSpeciesSpeedMultiplier,
  resetSpeciesSatietyOnIntroduce,
  stepSpeciesEcology,
} from './engine/SpeciesEcology';
import {
  MAX_AMMONIA_MGL,
  PROTECTED_AMMONIA_CAP,
  computeFloraBiomassU,
  createCarryingCapacityState,
  splitFaunaLoad,
  splitFaunaLoadByCounts,
  stepCarryingCapacity,
} from './engine/CarryingCapacity';
import {
  SHRIMP_BREED_CAP,
  evaluatePrunePropagation,
  getCareMomentumSummary,
  recordCareAction,
  stepRareHighlights,
  stepShrimpBerriedBreeding,
  type CareActionType,
} from './engine/CareMomentum';
import {
  stepMicroEvents,
  tryResolveMicroEventByTool,
  type MicroEventToolAction,
} from './engine/MicroEventEngine';
import {
  BACK_WALL_STYLE_META,
  WALL_FLORA_META,
  computeBackWallEcoModifiers,
  createDefaultStarterWallPlants,
  plantOnWallAnchor,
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
import { getStep7EvolutionAct, type CyclingHistoryPoint, type CyclingSnapshot } from './genesis/CyclingEngine';
import { EcosystemEngine, type StemSpecies } from './pixel/EcosystemEngine';
import { HD2DRenderer, type CameraPreset, type PostcardFormat, type PostcardMeta } from './pixel/HD2DRenderer';
import { WORLD_H, WORLD_W, resolveGameDayLightingPreset, type LightingPreset } from './pixel/palette';
import { createFaunaPortraitElement } from './pixel/HiDefFaunaSprites';
import { bakeWorld, paintMossCluster, type BakedWorld } from './pixel/WorldBaker';
import {
  cloneRecipe,
  computeRecipeChemistrySummary,
  createShowcaseRecipe,
  type RecipeChemistrySummary,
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
type FeedType = 'pellet' | 'fly' | 'leaf';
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
  initLocale();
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
    onFrogChorus: () => audio.playFrogChorusSerenade(),
    resolveSurfaceY: (wx: number, hintY: number) => world.surfaceYAt(wx, hintY),
    resolveSurfacePoint: (wx: number, hintY: number, radius?: number) => world.surfacePointNear(wx, hintY, radius),
    resolveUndersidePoint: (wx: number, hintY: number, radius?: number) => world.undersidePointNear(wx, hintY, radius),
    getWaterfallX: () => world.waterfallX,
    getShoreLandings: () => world.shoreLandings,
    getWaterfallLedges: () => world.waterfallLedges,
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

  const toast = mkEl('div', 'toast-banner');
  stageShell.appendChild(toast);
  let toastTimer: number | null = null;
  let lastAmbientToastAt = 0;
  let lastAmbientToastMsg = '';
  const getHudBottomClearancePx = (): number => {
    const hb = hudRoot.querySelector<HTMLElement>('.hud-bottom');
    if (hb && hb.offsetHeight > 0) {
      return Math.round(hb.offsetHeight) + 14;
    }
    return 112;
  };
  const positionNotificationPill = (el: HTMLElement) => {
    el.style.top = 'auto';
    if (genesis.phase === 'genesis') {
      el.style.bottom = 'calc(44% + 10px)';
    } else if (session.pureObserve) {
      el.style.bottom = 'calc(var(--safe-bottom) + 52px)';
    } else {
      el.style.bottom = `${getHudBottomClearancePx()}px`;
    }
  };
  const hideToastAndImpact = () => {
    toast.classList.remove('show');
    if (toastTimer) {
      window.clearTimeout(toastTimer);
      toastTimer = null;
    }
    impactCard.classList.remove('show');
    if (impactTimer) {
      window.clearTimeout(impactTimer);
      impactTimer = null;
    }
  };
  const showToast = (msg: string, opts?: { ambient?: boolean }) => {
    const isAmbient = Boolean(opts?.ambient);
    if (isAmbient) {
      if (session.pureObserve) return;
      if (session.cutsceneState.active || activeOfflineNoteEl) return;
      const nowMs = Date.now();
      if (nowMs - lastAmbientToastAt < 15000) return;
      if (msg === lastAmbientToastMsg && nowMs - lastAmbientToastAt < 60000) return;
      lastAmbientToastAt = nowMs;
      lastAmbientToastMsg = msg;
    } else if (session.cutsceneState.active) {
      return;
    }
    impactCard.classList.remove('show');
    if (impactTimer) {
      window.clearTimeout(impactTimer);
      impactTimer = null;
    }
    positionNotificationPill(toast);
    toast.textContent = msg;
    toast.classList.add('show');
    if (toastTimer) window.clearTimeout(toastTimer);
    const durationMs = isAmbient
      ? 2600
      : Math.max(2000, Math.min(2800, 1500 + msg.length * 40));
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), durationMs);
  };

  const impactCard = mkEl('div', 'impact-card');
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
  let lightingAuto = true;
  const session = createPlaySessionState();
  let camPreset: CameraPreset = 'standard';
  let postcardType: PostcardFormat = 'panorama';
  let lastGardenTool: 'prune' | 'plant' = 'prune';
  let wondersTab: MuseumTabId = 'wonders';
  let lastActiveEcoLensMode: Exclude<EcoLensMode, 'off'> = 'nitrogen';

  const setIconLabel = (el: HTMLElement, icon: IosIconName, label?: string, size = 15) => {
    el.innerHTML = '';
    const iconEl = createIosIconElement(icon, size);
    if (iconEl) el.appendChild(iconEl);
    if (label) {
      const span = mkEl('span', 'btn-lbl', label);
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
    const grabber = mkEl('div', 'ios-grabber');
    card.appendChild(grabber);
  };
  let showShowcaseSkip = false;
  let showcaseAwaitingEntry = true;
  let activeSaveSlot: SaveSlotIndex = 0;
  let simDay = 1;
  let lastChronicleDay = 0;
  const dismissedWishIds = new Set<string>();
  let pruneWishCooldownUntilDay = 0;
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
  let wallPlants: WallPlantInstance[] = createDefaultStarterWallPlants(world.wallAnchors);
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
    renderer.setWallPlantingMode(session.wallPlantingMode);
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
  let activeCutsceneDomId: number | null = null;
  let activeCutsceneSubtitleEl: HTMLElement | null = null;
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
    const hadEl = Boolean(activeOfflineNoteEl);
    if (activeOfflineNoteTimer !== null) {
      window.clearTimeout(activeOfflineNoteTimer);
      activeOfflineNoteTimer = null;
    }
    if (activeOfflineNoteEl) {
      activeOfflineNoteEl.remove();
      activeOfflineNoteEl = null;
    }
    if (hadEl && genesis.phase === 'play') {
      renderHud();
    }
  };

  const showOfflineNoteStrip = (report: OfflineDigestReport) => {
    if (session.pureObserve) return;
    dismissOfflineNoteStrip();
    hideToastAndImpact();
    const strip = createOfflineNoteStrip(report, dismissOfflineNoteStrip);
    if (!strip) return;
    strip.style.pointerEvents = 'auto';
    stageShell.appendChild(strip);
    activeOfflineNoteEl = strip;
    if (genesis.phase === 'play') {
      renderHud();
    }
    positionNotificationPill(strip);
    activeOfflineNoteTimer = window.setTimeout(dismissOfflineNoteStrip, 6000);
  };

  const triggerCutscene = (req: CutsceneRequest) => {
    if (session.pureObserve) return;
    toast.classList.remove('show');
    if (toastTimer) {
      window.clearTimeout(toastTimer);
      toastTimer = null;
    }
    impactCard.classList.remove('show');
    if (impactTimer) {
      window.clearTimeout(impactTimer);
      impactTimer = null;
    }
    session.cutsceneState = enqueueCutscene(session.cutsceneState, req);
  };

  const GOLDEN_FROG_WISH_STORAGE_KEY = 'micro_rainforest_golden_frog_wish_v1';
  let goldenFrogWishUnlocked = false;
  let goldenFrogWishChecking = false;

  const grantGoldenFrogNowIfInPlay = () => {
    if (genesis.phase !== 'play') return false;
    const alreadyInTank = eco.getActiveFaunaSpeciesIds().indexOf('golden_frog') !== -1;
    if (alreadyInTank) return false;
    if (!eco.introduceFaunaSpecies('golden_frog')) return false;
    session.speciesEcoState = resetSpeciesSatietyOnIntroduce(session.speciesEcoState, 'golden_frog', 88);
    eco.speciesSatiety.golden_frog = 88;
    eco.speciesSpeedMult.golden_frog = 1.0;
    if (world.recipe.starterFauna.indexOf('golden_frog') === -1) {
      world.recipe.starterFauna.push('golden_frog');
    }
    const cleanedBios = heroBios.filter((b) => normalizeHeroSpeciesId(b.species) !== 'golden_dart');
    const newBios = createStarterHeroBios(['golden_frog'], simDay);
    heroBios = newBios.concat(cleanedBios).slice(0, 24);
    eco.grantBreathingHalo('golden_frog');
    persistPlaySlot(activeSaveSlot, true);
    return true;
  };

  const syncGoldenFrogWishUnlock = async () => {
    if (goldenFrogWishChecking) return;
    goldenFrogWishChecking = true;
    try {
      if (!goldenFrogWishUnlocked) {
        const stored = await platformBridge.readStorage(GOLDEN_FROG_WISH_STORAGE_KEY);
        if (stored.ok && stored.data === '1') {
          goldenFrogWishUnlocked = true;
        }
      }
      const fromWishLink = await platformBridge.detectLaunchWishSnapshot(GOLDEN_FROG_WISH_SNAPSHOT);
      if (fromWishLink) {
        const newlyUnlocked = !goldenFrogWishUnlocked;
        goldenFrogWishUnlocked = true;
        await platformBridge.writeStorage(GOLDEN_FROG_WISH_STORAGE_KEY, '1');
        session.goldenFrogWishModalOpen = false;
        const autoWelcomed = grantGoldenFrogNowIfInPlay();
        if (newlyUnlocked || autoWelcomed) {
          audio.playWaterDrop();
          if (genesis.phase === 'play') {
            triggerCutscene({
              kind: 'rare_visitor',
              title: '🌟 许愿成真 · 黄金箭毒蛙降临',
              subtitle: autoWelcomed
                ? '从评论区许愿链接归来，黄金蛙已无视生态承载上限跃入微境安家！'
                : '从评论区许愿链接归来，黄金蛙已永久解锁且无视生态承载上限！',
              badge: '许愿灵蛙',
              focusSpecies: 'golden_dart',
              accentColor: 'gold',
            });
          } else {
            showToast('🌟 许愿成真！已永久解锁「黄金蛙」，放生无视生态承载上限');
          }
        }
        renderHud();
      }
    } finally {
      goldenFrogWishChecking = false;
    }
  };

  const triggerGoldenFrogWishComment = async () => {
    audio.initOnGesture();
    let coverUrl: string | undefined;
    try {
      coverUrl = renderer.exportPostcard('current', buildPostcardMeta());
    } catch {
      coverUrl = undefined;
    }
    const ok = await platformBridge.postWishComment(
      '许愿在我的微境雨林里获得一只黄金蛙 🐸✨ #微境雨林 #赛博摸鱼',
      GOLDEN_FROG_WISH_SNAPSHOT,
      coverUrl
    );
    if (ok) {
      showToast('💬 已唤起评论区！发出后点自己评论里的小工具链接进来，即可解锁黄金蛙');
    } else {
      showToast('💬 请在小红书内点评论区许愿并附本小工具链接，再从该链接进入解锁（本地预览可在网址后加 ?wish=golden_frog）');
    }
  };

  const skipCurrentCutsceneIfAny = (): boolean => {
    if (!session.cutsceneState.active) return false;
    const res = skipActiveCutscene(session.cutsceneState, { respectGrace: true });
    if (!res.skippedKind) {
      return true;
    }
    session.cutsceneState = res.nextState;
    clearCutsceneSubtitleDom();
    renderer.setActiveCutscene(session.cutsceneState.active);
    if (res.skippedKind === 'offline_timelapse' && session.pendingOfflineReportForNote) {
      showOfflineNoteStrip(session.pendingOfflineReportForNote);
      session.pendingOfflineReportForNote = null;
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
    if (eco.glowLimpets.length > 0) pushUnique('glow_limpet');
    if (eco.dayGeckos.length > 0) pushUnique('day_gecko');
    if (eco.treeSnails.length > 0) pushUnique('tree_snail');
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
    const res = triggerSignatureAction(session.signatureActionState, canonical, eco.elapsed, {
      isSleeping,
      isUnderwater,
    });
    session.signatureActionState = res.nextState;
    renderer.setSignatureActionState(session.signatureActionState);
    if (res.triggered && res.action) {
      const cue = computeSignaturePose(res.action, eco.elapsed).audioCue;
      if (cue === 'croak') {
        audio.playFrogCroak();
      } else if (cue === 'drop') {
        audio.playWaterDrop();
      } else if (cue === 'chime') {
        audio.playMossTap();
      }
      if (showCaptionToast && res.caption && !session.cutsceneState.active) {
        showToast(`✨ ${res.caption}`);
      }
      return res.caption;
    }
    return null;
  };

  let locateTrackActive = false;

  const dismissInspectAndReturnCamera = (): void => {
    session.activeInspectCard = null;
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
    session.wondersModalOpen = false;
    session.ccModalOpen = false;
    session.worldMenuOpen = false;
    session.audioModalOpen = false;
    session.eqModalOpen = false;
    renderer.setOverviewDockBottom(false);
    const ok = renderer.setMacroTrackTarget(speciesId, 3.2);
    if (ok) {
      locateTrackActive = true;
      camPreset = 'macro';
      toolMode = 'observe';
      const sigCaption = fireSignatureAction(speciesId, false);
      if (!session.cutsceneState.active) {
        showToast(sigCaption ? `🎯 ${sigCaption}` : `🎯 已微距锁定「${labelCn || translateSpeciesName(speciesId)}」`);
      }
    } else if (!session.cutsceneState.active) {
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
    session.worldMenuOpen = false;
    session.audioModalOpen = false;
    session.wondersModalOpen = false;
    session.eqModalOpen = false;
    const preCam = isDashboardEcoLensMode(session.ecoLensMode) && session.prevCamPresetBeforeLens ? session.prevCamPresetBeforeLens : camPreset;
    if (isDashboardEcoLensMode(session.ecoLensMode)) {
      session.ecoLensMode = 'off';
      renderer.setEcoLens('off', null);
      session.prevCamPresetBeforeLens = null;
    }
    if (!session.ccModalOpen) {
      session.prevCamPresetBeforeCc = preCam;
      session.camPresetChangedInCc = false;
      session.ccModalOpen = true;
      camPreset = 'overview';
      renderer.setOverviewDockBottom(true);
      renderer.setCameraPreset('overview');
    }
    renderHud();
  };

  const closeControlCenter = (restoreCamera = true) => {
    if (!session.ccModalOpen) return;
    session.ccModalOpen = false;
    renderer.setOverviewDockBottom(false);
    if (restoreCamera && !session.camPresetChangedInCc && session.prevCamPresetBeforeCc !== null) {
      camPreset = session.prevCamPresetBeforeCc;
      renderer.setCameraPreset(camPreset);
    }
    session.prevCamPresetBeforeCc = null;
    session.camPresetChangedInCc = false;
    renderHud();
  };

  const recordStarter = (action: StarterAction) => {
    const prevEval = evaluateStarterChecklist(session.starterChecklist);
    if (!prevEval.shouldShow && action !== 'dismiss') return;
    const next = markStarterAction(session.starterChecklist, action);
    if (next === session.starterChecklist) return;
    const changed =
      next.tappedCritter !== session.starterChecklist.tappedCritter ||
      next.fedOnce !== session.starterChecklist.fedOnce ||
      next.mistedOnce !== session.starterChecklist.mistedOnce ||
      next.dismissed !== session.starterChecklist.dismissed;
    if (!changed) return;
    session.starterChecklist = next;
    const nextEval = evaluateStarterChecklist(session.starterChecklist);
    if (nextEval.graduationToast) {
      showToast(nextEval.graduationToast);
    }
    renderHud();
  };
  let latestMicroWarnings: string[] = [];
  let lastWarningToastAt = 0;
  let microEvalAccum = 0;
  let mistHoldSec = 0;
  let fanHoldSec = 0;
  let plantedFromCuttingsCount = 0;
  let highlightPulseAccum = 0;

  const recordPlayCare = (type: CareActionType) => {
    session.careMomentumState = recordCareAction(session.careMomentumState, type, simDay);
  };

  const handleMicroEventToolAction = (action: MicroEventToolAction, careType?: CareActionType) => {
    if (careType) recordPlayCare(careType);
    const res = tryResolveMicroEventByTool(session.microEventState, action, simDay);
    if (!res.resolved) return;
    session.microEventState = res.nextState;
    recordPlayCare('micro_event');
    const evId = res.resolved.id;
    if (evId === 'pump_intake_clog') {
      audio.playWaterDrop();
      showToast('🧽 已疏通滤棉进水口，瀑布水流与溶氧恢复畅通');
    } else if (evId === 'heatwave') {
      waterTempC = Math.max(22, waterTempC - 2.0);
      showToast('🍃 降温起效，热浪退散、水体溶氧回稳');
    } else if (evId === 'monsoon_muggy') {
      eco.humidityPct = Math.max(72, eco.humidityPct - 8);
      microCrises.whiteMold = Math.max(0, microCrises.whiteMold * 0.6);
      showToast('🫧 已加强通风除湿，梅雨潮气与白霉苗头消退');
    } else if (evId === 'duckweed_bloom') {
      microCrises.duckweedCover = Math.max(0.08, microCrises.duckweedCover * 0.45);
      eco.duckweedCover = microCrises.duckweedCover;
      showToast('✂️ 已捞除过密浮萍，水面重新透光透气');
    } else if (evId === 'wood_tannin_surge') {
      eco.waterTannin = Math.max(0.15, eco.waterTannin * 0.65);
      audio.playWaterDrop();
      showToast('💧 换水稀释起效，单宁回归温润琥珀色');
    } else if (evId === 'harsh_noon') {
      microCrises.greenWater = Math.max(0, microCrises.greenWater * 0.55);
      showToast('💡 顶灯已调柔，强阳绿藻不再蔓延');
    } else {
      eco.humidityPct = Math.min(86, eco.humidityPct + 10);
      showToast('💦 雾化喷头水垢已冲开，林冠湿度回升');
    }
    renderHud();
  };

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
    renderWorldSlotsModalView(
      {
        hudRoot,
        saveManager,
        audio,
        genesis,
        session,
        activeSaveSlot,
        addSheetGrabberAndDismiss,
        persistPlaySlot,
        loadPlaySlot,
        swapToShowcaseWorld,
        showToast,
        renderHud,
      },
      context
    );
  };
  const cyclingDom: CyclingDomRefs = createCyclingDomRefs();
  let lastTimelapseDoneRendered = false;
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
    const actInfo = getStep7EvolutionAct(snap.day, snap.isCycled);
    const dayBadgeText = snap.isCycled && snap.day >= 14 ? '已完成 · 第 14 日' : `第 ${snap.dayInt}/14 日`;
    if (cyclingDom.timelapseBannerEl) {
      cyclingDom.timelapseBannerEl.textContent = `${actInfo.badge} · ${dayBadgeText} · ${actInfo.diary}`;
    }
    const headerSubEl = document.getElementById('step7-header-sub');
    if (headerSubEl) {
      headerSubEl.textContent = `${dayBadgeText} · 养水小观察`;
    }
    if (cyclingDom.cyclingChartCanvas) drawNitrogenSparkline(cyclingDom.cyclingChartCanvas, snap.history);

    if (cyclingDom.cyclingMetricNh3El) {
      cyclingDom.cyclingMetricNh3El.textContent = `NH₃ ${snap.ammonia.toFixed(2)}`;
      cyclingDom.cyclingMetricNh3El.className = `metric-pill ${snap.ammonia <= 0.16 ? 'safe' : snap.ammonia <= 0.5 ? 'warn' : 'danger'}`;
    }
    if (cyclingDom.cyclingMetricNo2El) {
      cyclingDom.cyclingMetricNo2El.textContent = `NO₂⁻ ${snap.nitrite.toFixed(2)}`;
      cyclingDom.cyclingMetricNo2El.className = `metric-pill ${snap.nitrite <= 0.18 ? 'safe' : snap.nitrite <= 0.5 ? 'warn' : 'danger'}`;
    }
    if (cyclingDom.cyclingMetricNo3El) {
      cyclingDom.cyclingMetricNo3El.textContent = `NO₃⁻ ${snap.nitrate.toFixed(1)}`;
      cyclingDom.cyclingMetricNo3El.className = `metric-pill ${snap.nitrate <= 25 ? 'safe' : 'warn'}`;
    }
    if (cyclingDom.cyclingMetricO2PhEl) {
      cyclingDom.cyclingMetricO2PhEl.textContent = `O₂ ${snap.dissolvedO2.toFixed(1)} · pH ${snap.ph.toFixed(1)}`;
      cyclingDom.cyclingMetricO2PhEl.className = `metric-pill ${snap.dissolvedO2 >= 6.8 ? 'safe' : 'warn'}`;
    }

    if (cyclingDom.cyclingTipEl) cyclingDom.cyclingTipEl.textContent = snap.mentorTip;
    if (cyclingDom.cyclingAlertEl) {
      if (snap.prematureWarning) {
        cyclingDom.cyclingAlertEl.textContent = snap.prematureWarning;
        cyclingDom.cyclingAlertEl.style.display = 'block';
      } else {
        cyclingDom.cyclingAlertEl.style.display = 'none';
      }
    }

    if (cyclingDom.cyclingBtnNitrifierEl) {
      cyclingDom.cyclingBtnNitrifierEl.textContent =
        snap.nitrifierCooldown > 0.1 ? `🧪 扩散 (${snap.nitrifierCooldown.toFixed(0)}s)` : '🧪 滴硝化菌';
    }
    if (cyclingDom.cyclingBtnWaterChangeEl) {
      cyclingDom.cyclingBtnWaterChangeEl.textContent =
        snap.waterChangeCooldown > 0.1 ? `💧 缓冲 (${snap.waterChangeCooldown.toFixed(0)}s)` : '💧 换水25%';
    }
    if (cyclingDom.cyclingBtnCleanupEl) {
      cyclingDom.cyclingBtnCleanupEl.className = `opt-pill${snap.cleanupCrewDeployed ? ' active' : ''}`;
      cyclingDom.cyclingBtnCleanupEl.textContent = snap.cleanupCrewDeployed ? '✓ 🦐 虾螺巡检中' : '🦐 先遣虾螺';
    }
    if (cyclingDom.cyclingLaunchBtnEl) {
      const readyToLaunch = snap.isCycled && snap.day >= 11;
      cyclingDom.cyclingLaunchBtnEl.textContent = readyToLaunch ? '✨ 水清气稳 · 开启造物主纪元' : '⚠️ 提前强行开缸';
      cyclingDom.cyclingLaunchBtnEl.className = `pill-btn ${readyToLaunch ? 'primary-glow' : ''}`;
    }
    if (cyclingDom.cyclingCausalEl) {
      if (snap.causalNotes.length === 0) {
        cyclingDom.cyclingCausalEl.style.display = 'none';
      } else {
        cyclingDom.cyclingCausalEl.style.display = 'flex';
        cyclingDom.cyclingCausalEl.innerHTML = '';
        const cTitle = mkEl('div', 'causal-review-title', '📋 创世因果回顾');
        cyclingDom.cyclingCausalEl.appendChild(cTitle);
        for (const note of snap.causalNotes) {
          const item = mkEl('div', 'causal-review-item', note);
          cyclingDom.cyclingCausalEl.appendChild(item);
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
    resetPlaySessionState(session, 'showcase');
    renderer.setSignatureActionState(null);
    renderer.setViewportMode('showcase');
    renderer.setGenesisOverlay(null);
    genesis.startShowcase();
    showShowcaseSkip = false;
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
    resetPlaySessionState(session, 'genesis');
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
    shrimp_goldback: '✨ 鎏金背脊虾',
    shrimp_snow: '❄️ 水晶玉白虾',
    snail_ivory: '🤍 象牙瓷白螺',
    rotala_crimson: '🌺 血焰红宫廷',
    frog_starlight: '🌟 星斑幽光蛙',
    tetra_neon_glow: '💠 荧光霓虹灯鱼',
  };

  const getSpeciesCountsMap = (): Record<string, number> => {
    const counts: Record<string, number> = {
      tetra: eco.tetras.length,
      glow_limpet: eco.glowLimpets.length,
      shrimp: eco.shrimps.length,
      snail: eco.snails.length,
      day_gecko: eco.dayGeckos.length,
      tree_snail: eco.treeSnails.length,
      cobalt_frog: 0,
      golden_frog: 0,
      vampire_crab: 0,
      fire_newt: 0,
      stiphodon_goby: 0,
    };
    for (let i = 0; i < eco.frogs.length; i++) {
      if (eco.frogs[i].species === 'golden') counts.golden_frog += 1;
      else counts.cobalt_frog += 1;
    }
    for (let i = 0; i < eco.amphibiousCritters.length; i++) {
      const sp = eco.amphibiousCritters[i].species;
      counts[sp] = (counts[sp] || 0) + 1;
    }
    return counts;
  };

  const canonicalEcoSpeciesId = (targetId: string): string | null => {
    if (targetId === 'cherry_shrimp' || targetId === 'shrimp') return 'shrimp';
    if (targetId === 'mystery_snail' || targetId === 'snail') return 'snail';
    if (targetId === 'ember_tetra' || targetId === 'neon_tetra' || targetId === 'tetra') return 'tetra';
    if (targetId === 'glow_limpet' || targetId === 'limpet') return 'glow_limpet';
    if (targetId === 'day_gecko') return 'day_gecko';
    if (targetId === 'tree_snail') return 'tree_snail';
    if (targetId === 'cobalt_dart' || targetId === 'cobalt_frog') return 'cobalt_frog';
    if (targetId === 'golden_dart' || targetId === 'golden_frog') return 'golden_frog';
    if (targetId === 'vampire_crab' || targetId === 'fire_newt' || targetId === 'stiphodon_goby') return targetId;
    return null;
  };

  const getHeroLiveStatus = (species: string): HeroLiveStatus => {
    const canonSp = canonicalEcoSpeciesId(species);
    const toxStress = eco.getEffectiveToxicStress();
    const lowO2 = eco.dissolvedO2 < 5.5;
    const lowHum = eco.humidityPct < 58;
    const isNight = lighting === 'night' || eco.lightBlend > 1.4;

    if (canonSp) {
      const roleInfo = getSpeciesRoleInfo(canonSp);
      const satietyPct = Math.round(getSpeciesSatiety(session.speciesEcoState, canonSp));
      const isHungry = satietyPct < 30;
      const recommendedFeed: 'pellet' | 'fly' | 'leaf' =
        canonSp === 'cobalt_frog' || canonSp === 'golden_frog' ? 'fly' : 'pellet';

      let count = 0;
      let berriedCount = 0;
      let activityText = '安稳栖息中';
      let moodLabel = '惬意安适';
      let moodTone: HeroMoodTone = 'calm';
      let careAlert: string | null = null;

      if (canonSp === 'tetra') {
        count = eco.tetras.length;
        const gasping = eco.tetras.some((t) => Boolean(t.gasping));
        if (count > 0) {
          if (gasping || toxStress > 0.25 || lowO2) {
            moodTone = 'stressed';
            moodLabel = '水面浮头';
            activityText = '贴近水面急促呼吸，水质或溶氧承压';
            careAlert = '建议轻换水 25% 或调大瀑布增氧';
          } else if (isHungry) {
            moodTone = 'hungry';
            moodLabel = '偏饿觅食';
            activityText = '徘徊水面等待投喂鱼粮';
            careAlert = '饱食度偏低，点击去投喂撒鱼虾粮';
          } else if (session.careMomentumState.activeHighlight) {
            moodTone = 'thriving';
            moodLabel = '流光群游';
            activityText = '结队穿梭水草间，体色晶亮活跃';
          } else {
            moodTone = satietyPct >= 70 ? 'thriving' : 'calm';
            moodLabel = satietyPct >= 70 ? '活力群游' : '悠闲巡游';
            activityText = isNight ? '夜色下放缓游速贴近草丛静歇' : '在中层水体列队巡游搅动微流';
          }
        }
      } else if (canonSp === 'shrimp') {
        count = eco.shrimps.length;
        for (let i = 0; i < eco.shrimps.length; i++) {
          if (eco.shrimps[i].berried) berriedCount += 1;
        }
        const grazing = eco.shrimps.some((s) => s.mode === 'graze');
        if (count > 0) {
          if (toxStress > 0.25 || lowO2) {
            moodTone = 'stressed';
            moodLabel = '水质承压';
            activityText = '缩在草根深处减少活动';
            careAlert = '氨氮偏高或溶氧不足，建议换水缓冲';
          } else if (berriedCount > 0) {
            moodTone = 'thriving';
            moodLabel = '抱卵育幼';
            activityText = `${berriedCount} 只母虾正轻扇腹足守护金卵`;
          } else if (isHungry) {
            moodTone = 'hungry';
            moodLabel = '四处寻饵';
            activityText = '在河沙间翻找微藻与残饵';
            careAlert = '可撒少量鱼虾粮或枯叶补充营养';
          } else {
            moodTone = grazing ? 'thriving' : 'calm';
            moodLabel = grazing ? '勤快除膜' : '自在觅食';
            activityText = grazing ? '正攀附沉木石面细心啃食菌膜' : '在底沙与水草间轻步巡检';
          }
        }
      } else if (canonSp === 'snail') {
        count = eco.snails.length;
        const tucked = eco.snails.length > 0 && eco.snails.every((s) => s.tuckTimer > 0);
        if (count > 0) {
          if (toxStress > 0.3) {
            moodTone = 'stressed';
            moodLabel = '缩壳避险';
            activityText = '紧闭厣盖暂避水质波动';
            careAlert = '水质承压，建议轻换水稳住环境';
          } else if (tucked) {
            moodTone = 'sleep';
            moodLabel = '缩壳小憩';
            activityText = '害羞地缩在金壳里静歇';
          } else if (isHungry) {
            moodTone = 'hungry';
            moodLabel = '慢行寻藻';
            activityText = '沿缸底与石面缓缓搜寻藻膜';
            careAlert = '可投喂沉底粮或枯叶补充钙质营养';
          } else {
            moodTone = 'calm';
            moodLabel = '慢爬净壁';
            activityText = '伸展触角缓缓滑行刮除缸壁绿藻';
          }
        }
      } else if (canonSp === 'day_gecko') {
        count = eco.dayGeckos.length;
        if (count > 0) {
          if (isNight) {
            moodTone = 'sleep';
            moodLabel = '岩缝安睡';
            activityText = '入夜后静静趴在背板高处岩缝休息，清晨光照亮起后会重新巡墙';
          } else if (isHungry) {
            moodTone = 'hungry';
            moodLabel = '贴壁待食';
            activityText = '腹中偏空、正歪头盯着背板高处等待飞虫';
            careAlert = '建议朝背板高处投放活体果蝇';
          } else {
            moodTone = 'thriving';
            moodLabel = '巡守背板';
            activityText = '拖着电光蓝尾在立体背板与沉木立面轻快攀爬，守护附生植物';
          }
        }
      } else if (canonSp === 'tree_snail') {
        count = eco.treeSnails.length;
        if (count > 0) {
          const anyActive = eco.treeSnails.some((ts) => !ts.tucked);
          if (!anyActive) {
            moodTone = 'sleep';
            moodLabel = '苔缝打盹';
            activityText = '正在背板湿苔缝里半缩着壳打盹，喷雾或入夜后会探头散步';
          } else {
            moodTone = 'calm';
            moodLabel = '湿苔漫步';
            activityText = '沿着湿润背板与叶缘缓缓滑行，啃食微菌膜并抑制白霉';
          }
        }
      } else if (canonSp === 'glow_limpet') {
        count = eco.glowLimpets.length;
        if (count > 0) {
          if (toxStress > 0.28 || lowO2) {
            moodTone = 'stressed';
            moodLabel = '紧贴避险';
            activityText = '将小帽壳紧紧吸附在溪石上，对水质波动较为敏感';
            careAlert = '建议轻换水 25% 或稳定水流溶氧';
          } else if (isNight) {
            moodTone = 'thriving';
            moodLabel = '夜光刮藻';
            activityText = '在夜色溪石间缓缓滑行刮食藻膜，壳缘透出翡翠绿生物微光';
          } else if (isHungry) {
            moodTone = 'hungry';
            moodLabel = '贴石寻藻';
            activityText = '正沿沉木与溪石底部寻找微生物藻膜';
          } else {
            moodTone = 'sleep';
            moodLabel = '昼伏岩影';
            activityText = '白天安静吸附在阴凉溪石旁休整，入夜后会更活跃';
          }
        }
      } else if (canonSp === 'cobalt_frog' || canonSp === 'golden_frog') {
        const targetKey = canonSp === 'cobalt_frog' ? 'cobalt' : 'golden';
        const matched = eco.frogs.filter((f) => f.species === targetKey);
        count = matched.length;
        if (count > 0) {
          const lead = matched[0];
          if (lowHum || toxStress > 0.35) {
            moodTone = 'stressed';
            moodLabel = lowHum ? '林冠偏干' : '躲藏避险';
            activityText = lowHum ? '空气偏干，正躲在阴湿岩缝保湿' : '退回庇护岩洞暂避环境波动';
            careAlert = lowHum ? '湿度偏低，切照料工具长按喷雾补湿' : '建议检查水质与通风保湿';
          } else if (lead.state === 'sleep') {
            moodTone = 'sleep';
            moodLabel = '夜栖安眠';
            activityText = '收拢四肢在岩缝庇护所静静沉睡';
          } else if (lead.state === 'bathing') {
            moodTone = 'thriving';
            moodLabel = '浸浴润肤';
            activityText = '正惬意泡在凤梨积水或浅岸溪水中润肤';
          } else if (lead.state === 'tongue' || lead.state === 'stalk') {
            moodTone = 'thriving';
            moodLabel = '弹舌捕食';
            activityText = '全神贯注锁定果蝇，瞬间出击';
          } else if (isHungry) {
            moodTone = 'hungry';
            moodLabel = '翘首觅蝇';
            activityText = '蹲在沉木高处张望，期待活体果蝇';
            careAlert = '饱食度偏低，点击去投喂释放果蝇';
          } else if (lead.state === 'leap' || lead.state === 'crouch') {
            moodTone = 'thriving';
            moodLabel = '林间轻跃';
            activityText = '正踩着湿润苔阶在沉木间敏捷巡游';
          } else {
            moodTone = lead.isHiding ? 'sleep' : 'calm';
            moodLabel = lead.isHiding ? '岩缝避息' : '昂首栖木';
            activityText = lead.isHiding ? '在遮荫处静静歇息' : '端坐苔木高处轻鸣呼应林间微风';
          }
        }
      } else if (canonSp === 'vampire_crab' || canonSp === 'fire_newt' || canonSp === 'stiphodon_goby') {
        const matched = eco.amphibiousCritters.filter((c) => c.species === canonSp);
        count = matched.length;
        if (count > 0) {
          const lead = matched[0];
          if (toxStress > 0.28 || lowO2 || (canonSp === 'vampire_crab' && lowHum)) {
            moodTone = 'stressed';
            moodLabel = '环境承压';
            activityText = '紧贴阴暗石缝暂避不适';
            careAlert = lowHum && canonSp === 'vampire_crab' ? '陆岸偏干，建议长按喷雾增湿' : '建议轻换水或调大瀑布增氧';
          } else if (isHungry) {
            moodTone = 'hungry';
            moodLabel = '巡岸觅食';
            activityText = canonSp === 'stiphodon_goby' ? '贴石啃藻仍觉不足' : '沿水陆交界搜寻沉底饵料';
            careAlert = '饱食度偏低，点击去投喂补充饵料';
          } else if (eco.breedingPrecursors.some((p) => p.species === canonSp)) {
            moodTone = 'thriving';
            moodLabel = canonSp === 'stiphodon_goby' ? '求偶护卵' : canonSp === 'vampire_crab' ? '静卧抱卵' : '叶尖护卵';
            activityText =
              canonSp === 'stiphodon_goby'
                ? '体侧泛起霓虹金属蓝求偶光泽，正在石缝边守护卵簇'
                : canonSp === 'vampire_crab'
                  ? '在湿润苔岸边静卧护卵，不久便会迎来迷你小蟹'
                  : '水草叶尖已包好晶莹透明卵，静候新生命破壳';
          } else if (matched.some((m) => (m.juvenileProgress ?? 1) < 0.99)) {
            moodTone = 'thriving';
            moodLabel = '幼体成长';
            activityText = '新孵化的小家伙正在中段领地慢慢长大，很快就会和亲代齐头并进';
          } else if (canonSp === 'vampire_crab') {
            moodTone = lead.state === 'claw_wave' ? 'thriving' : 'calm';
            moodLabel = lead.state === 'claw_wave' ? '挥螯示好' : '岸边巡逻';
            activityText =
              lead.state === 'claw_wave'
                ? '高举紫螯朝外挥舞，精神饱满'
                : lead.y >= world.waterY - 2
                  ? '正在浅水砾石间清扫腐殖残饵'
                  : '在湿润岸缘石阶上稳步巡逻';
          } else if (canonSp === 'fire_newt') {
            const inWater = lead.y >= world.waterY - 2 || lead.state === 'swim' || lead.state === 'dive_in';
            moodTone = inWater ? 'thriving' : 'calm';
            moodLabel = inWater ? '入水潜巡' : '登岸歇息';
            activityText = inWater ? '优雅摆尾潜游水底，搜寻细小涡虫' : '攀上湿滑苔石惬意呼吸林雾';
          } else {
            moodTone = 'thriving';
            moodLabel = '攀岩啃藻';
            activityText = '腹鳍紧吸瀑布石壁，专心清理石面青苔';
          }
        }
      }

      if (count === 0) {
        return {
          inTank: false,
          count: 0,
          berriedCount: 0,
          moodLabel: '已放归',
          moodTone: 'away',
          activityText: '当前不在缸内，可在「生态补给」中再次迎入',
          satietyPct: null,
          isHungry: false,
          recommendedFeed: null,
          roleLabel: roleInfo.roleLabel,
          dietLabel: roleInfo.dietLabel,
          careAlert: null,
        };
      }

      return {
        inTank: true,
        count,
        berriedCount,
        moodLabel,
        moodTone,
        activityText,
        satietyPct,
        isHungry,
        recommendedFeed,
        roleLabel: roleInfo.roleLabel,
        dietLabel: roleInfo.dietLabel,
        careAlert,
      };
    }

    if (species === 'rubber_isopod' || species === 'isopod') {
      const count = eco.isopods.length;
      if (count === 0) {
        return {
          inTank: false,
          count: 0,
          berriedCount: 0,
          moodLabel: '暂未定居',
          moodTone: 'away',
          activityText: '当前陆面暂未发现等足虫足迹',
          satietyPct: null,
          isHungry: false,
          recommendedFeed: null,
          roleLabel: '陆地清道夫 · 分解枯叶',
          dietLabel: '枯叶腐殖质',
          careAlert: null,
        };
      }
      const rolling = eco.isopods.some((iso) => iso.rollTimer > 0);
      const hasLeaves = eco.dryLeaves.length > 0;
      const needLeaves = !hasLeaves;
      return {
        inTank: true,
        count,
        berriedCount: 0,
        moodLabel: lowHum ? '寻找湿荫' : rolling ? '缩球滚行' : hasLeaves ? '啃食枯叶' : '苔面巡检',
        moodTone: lowHum ? 'stressed' : needLeaves ? 'hungry' : 'thriving',
        activityText: lowHum
          ? '表层湿度偏低，正钻向苔藓背阴处'
          : rolling
            ? '圆滚滚缩成小球在木脊上滚动'
            : hasLeaves
              ? '正细细分解散落的落叶腐殖质'
              : '沿着湿润沉木慢爬，期待几片落叶加餐',
        satietyPct: null,
        isHungry: needLeaves,
        recommendedFeed: 'leaf',
        roleLabel: '陆地清道夫 · 分解枯叶',
        dietLabel: '枯叶腐殖质（可撒枯叶）',
        careAlert: lowHum ? '林冠偏干，建议长按喷雾补湿' : needLeaves ? '缸内暂无枯叶，点击去投喂撒几片落叶' : null,
      };
    }

    if (species === 'glass_frog') {
      const vis = lifecycleState.glassFrog.visible;
      return {
        inTank: vis,
        count: vis ? 1 : 0,
        berriedCount: 0,
        moodLabel: vis ? '夜露现身' : '隐于林深',
        moodTone: vis ? 'thriving' : 'away',
        activityText: vis ? '通透碧绿的身躯静贴叶背，隐约可见微光心跳' : '仅在夜间高湿清澈的静谧环境中悄然现身',
        satietyPct: null,
        isHungry: false,
        recommendedFeed: null,
        roleLabel: '稀有访客 · 生态晴雨表',
        dietLabel: '林间微小飞虫',
        careAlert: null,
      };
    }

    if (species === 'morpho') {
      const present = Boolean(eco.morpho);
      const perched = Boolean(eco.morpho && eco.morpho.state === 'perched');
      return {
        inTank: present,
        count: present ? 1 : 0,
        berriedCount: 0,
        moodLabel: !present ? '暂别兰枝' : perched ? '合翼停栖' : '翩跹巡飞',
        moodTone: !present ? 'away' : perched ? (isNight ? 'sleep' : 'calm') : 'thriving',
        activityText: !present
          ? '补种石斛兰后将再度吸引蓝闪蝶到访'
          : perched
            ? isNight
              ? '夜色降临，合拢蓝翼静栖于石斛兰枝头'
              : '轻停在兰花枝梢微微颤动虹彩双翼'
            : '正掠过林冠日光，划出梦幻幽蓝弧线',
        satietyPct: null,
        isHungry: false,
        recommendedFeed: null,
        roleLabel: '林冠灵蝶 · 花蜜访客',
        dietLabel: '石斛兰花蜜与晨露',
        careAlert: null,
      };
    }

    if (species === 'treefrog') {
      const present = eco.hasTreeFrog;
      return {
        inTank: present,
        count: present ? 1 : 0,
        berriedCount: 0,
        moodLabel: !present ? '暂隐林梢' : isNight ? '夜鸣守林' : '贴叶昼眠',
        moodTone: !present ? 'away' : isNight ? 'thriving' : 'sleep',
        activityText: !present ? '尚未栖息于高枝叶面' : isNight ? '夜幕下睁开红眸轻鸣守望整座微境' : '昼间贴伏于高位宽叶上安然浅眠',
        satietyPct: null,
        isHungry: false,
        recommendedFeed: null,
        roleLabel: '树冠守望者 · 昼伏夜出',
        dietLabel: '夜间细小飞虫',
        careAlert: null,
      };
    }

    return {
      inTank: true,
      count: 1,
      berriedCount: 0,
      moodLabel: '安稳栖息',
      moodTone: 'calm',
      activityText: '在微境雨林中静静生长',
      satietyPct: null,
      isHungry: false,
      recommendedFeed: null,
      roleLabel: '微境共生生灵',
      dietLabel: '自然觅食',
      careAlert: null,
    };
  };

  const countHungrySpecies = (): number => {
    const counts = getSpeciesCountsMap();
    let n = 0;
    for (const sp of Object.keys(counts)) {
      if (counts[sp] > 0 && getSpeciesSatiety(session.speciesEcoState, sp) < 30) {
        n += 1;
      }
    }
    return n;
  };

  const syncFeedHungryDot = (): void => {
    const feedBtn = document.getElementById('tool-feed');
    if (!feedBtn) return;
    const hungry = countHungrySpecies() > 0;
    let dot = feedBtn.querySelector<HTMLElement>('[data-hungry-dot="1"]');
    if (hungry) {
      if (!dot) {
        if (!feedBtn.style.position) feedBtn.style.position = 'relative';
        dot = document.createElement('span');
        dot.setAttribute('data-hungry-dot', '1');
        dot.style.position = 'absolute';
        dot.style.top = '4px';
        dot.style.right = '6px';
        dot.style.width = '6px';
        dot.style.height = '6px';
        dot.style.borderRadius = '50%';
        dot.style.background = '#ff5a5f';
        dot.style.boxShadow = '0 0 6px rgba(255, 90, 95, 0.85)';
        dot.style.pointerEvents = 'none';
        feedBtn.appendChild(dot);
      }
    } else if (dot) {
      dot.remove();
    }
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
    const placeBackwallLabel = (rawX: number, rawY: number, label: string) => {
      let lx = Math.round(rawX);
      let ly = Math.round(rawY);
      const occupied = [...shelters, ...floraPoints, ...critterPoints];
      for (let attempt = 0; attempt < 4; attempt++) {
        const clash = occupied.some((o) => Math.abs(o.x - lx) < 42 && Math.abs(o.y - ly) < 16);
        if (!clash) break;
        ly = Math.max(36, ly - 15);
        if (attempt === 2) lx = Math.min(WORLD_W - 44, Math.max(44, lx + 28));
      }
      critterPoints.push({ x: lx, y: ly, label, isAquatic: false });
    };
    for (const dg of pickViewportFirst(eco.dayGeckos, 2)) {
      placeBackwallLabel(dg.x, dg.y - 6, dg.state === 'sleep' ? '日行守宫·安睡' : '霓虹日行守宫');
    }
    for (const ts of pickViewportFirst(eco.treeSnails, 2)) {
      placeBackwallLabel(ts.x, ts.y - 5, ts.tucked ? '糖果树蜗·打盹' : '雨林糖果树蜗');
    }

    const effNo3 = Math.max(2, Math.round(session.statefulNo3));
    const loadSplitNow = splitFaunaLoadByCounts(getSpeciesCountsMap());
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
      carryingCapacityU: session.carryingState.carryingCapacity,
      bioMaturityPct: Math.round(eco.cyclingMaturity * 100),
      whiteMold: microCrises.whiteMold,
      greenWater: microCrises.greenWater,
      tanninLevel: eco.waterTannin,
      isNight: lighting === 'night' || eco.lightBlend > 1.4,
      fanActive: eco.isFanning,
      hasSpringtail: eco.hasSpringtail,
      weatherLabel: getWeatherModifier(currentWeather).label,
      activeEventTitle: session.microEventState.active ? session.microEventState.active.title : null,
      backWallLabel: BACK_WALL_STYLE_META[world.backWallStyle].label,
      backWallBioBonusPct: Math.round(wallEcoNow.mediaBioBonus * 100),
      upperWaterStyle: world.upperWaterStyle,
      wallFloraCount: wallPlants.length,
      pruneVitality: eco.pruneVitality,
      decayingPellets: eco.getDecayingPelletCount(),
      hungrySpeciesCount: countHungrySpecies(),
    };
  };

  const exitEcoDashboardIfOpen = (restoreCamera = false) => {
    if (!isDashboardEcoLensMode(session.ecoLensMode)) return;
    session.ecoLensMode = 'off';
    renderer.setEcoLens('off', null);
    if (!session.ccModalOpen) {
      renderer.setOverviewDockBottom(false);
    }
    if (restoreCamera && session.prevCamPresetBeforeLens !== null) {
      camPreset = session.prevCamPresetBeforeLens;
      renderer.setCameraPreset(camPreset);
    }
    session.prevCamPresetBeforeLens = null;
  };

  const handleEcoDashboardAction = (target: EcoDashboardActionTarget) => {
    exitEcoDashboardIfOpen(true);
    if (target === 'care') {
      toolMode = 'care';
      showToast('已切至照料工具：可轻换水、长按喷雾/起风或擦缸');
    } else if (target === 'equipment') {
      session.eqModalOpen = true;
    } else if (target === 'garden') {
      toolMode = 'plant';
      lastGardenTool = 'plant';
      showToast('已切至种草工具：增加水草可增强吸氮净水');
    } else if (target === 'museum') {
      wondersTab = 'flora';
      session.wondersModalOpen = true;
    }
    renderHud();
  };

  const setEcoLensModeWithToast = (next: EcoLensMode) => {
    const wasDash = isDashboardEcoLensMode(session.ecoLensMode);
    const willDash = isDashboardEcoLensMode(next);

    if (willDash) {
      session.ccModalOpen = false;
      session.worldMenuOpen = false;
      session.audioModalOpen = false;
      session.wondersModalOpen = false;
      session.eqModalOpen = false;
      session.activeInspectCard = null;
      renderer.clearInspectFocus();
      if (!wasDash) {
        session.prevCamPresetBeforeLens = session.prevCamPresetBeforeCc ?? camPreset;
        session.prevCamPresetBeforeCc = null;
        session.camPresetChangedInCc = false;
      }
      locateTrackActive = false;
      renderer.cancelMacroTrack();
      camPreset = 'overview';
      renderer.setOverviewDockBottom(true);
      renderer.setCameraPreset('overview');
    } else if (wasDash && !willDash) {
      if (!session.ccModalOpen) {
        renderer.setOverviewDockBottom(false);
      }
      if (session.prevCamPresetBeforeLens !== null) {
        camPreset = session.prevCamPresetBeforeLens;
        renderer.setCameraPreset(camPreset);
        session.prevCamPresetBeforeLens = null;
      }
    }

    session.ecoLensMode = next;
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
      shelter: '🐾 万物标牌 · 时间已暂停，生物定格便于查看（退出后恢复）',
    };
    showToast(tips[session.ecoLensMode]);
    renderHud();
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
    const mossCov = Math.max(genesis.getMossCoverage(), Math.min(1, session.playMossStrokes / 16));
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
      playMossTended: session.playMossTended,
      flowIntensity: eco.flowIntensity,
      dissolvedO2: eco.dissolvedO2,
      humidityPct: eco.humidityPct,
      simDay: Math.max(1, Math.floor(simDay)),
      whiteMold: microCrises.whiteMold,
      algaePct: clean.algaePct,
      fogPct: clean.fogPct,
      healthScore: lastSweetSpotScore,
      genesisCompleted: true,
      cycledRecoveredFromCrisis: session.hadSevereCrisis && lastSweetSpotScore >= 85,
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
        lightingAuto,
        doMgL: Math.round(eco.dissolvedO2 * 10) / 10,
        ph: chem.targetPh,
        nh3: Math.round(eco.ammoniaLevel * 100) / 100,
        no3: Math.round(session.statefulNo3 * 10) / 10,
        bioMaturity: Math.round(eco.cyclingMaturity * 100),
        tannin: Math.round(eco.waterTannin * 100) / 100,
        bloom: Math.round(eco.waterBloom * 100) / 100,
        greenWater: Math.round(microCrises.greenWater * 100) / 100,
        floraAgeDays: Math.round(eco.floraAgeDays * 100) / 100,
        satietyBySpecies: { ...session.speciesEcoState.satietyBySpecies },
        carryingCapacity: Math.round(session.carryingState.carryingCapacity * 100) / 100,
        totalCasualties: session.carryingState.totalCasualties,
        playMossStrokes: session.playMossStrokes,
        sweetSpotStreakDays: Math.round(session.sweetSpotStreakDays * 100) / 100,
        woodBiofilm: Math.round(eco.woodBiofilm * 1000) / 1000,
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
      equipment: eqController.getState(),
      chronicleEntries: chronicleEntries.slice(0, 20),
      careMomentum: {
        recentActions: session.careMomentumState.recentActions.slice(-16),
        shrimpBreedCooldownDay: session.careMomentumState.shrimpBreedCooldownDay,
        shrimpBerriedCount: session.careMomentumState.shrimpBerriedCount,
        totalShrimpHatched: session.careMomentumState.totalShrimpHatched,
        nextHighlightDay: session.careMomentumState.nextHighlightDay,
        highlightRotation: session.careMomentumState.highlightRotation,
        unlockedHighlights: session.careMomentumState.unlockedHighlights.slice(),
        lastPruneGrade: session.careMomentumState.lastPruneGrade,
      },
      starterChecklist: { ...session.starterChecklist },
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
    dismissedWishIds.clear();
    pruneWishCooldownUntilDay = 0;
    worldCreatedAt = payload.createdAt;
    sanctuaryLock = payload.sanctuaryLock;
    waterTempC = payload.ecoState.temp || 24.0;
    eqController = new EquipmentController(
      payload.equipment ?? {
        ambientTempC: 22,
        heaterTempC: waterTempC,
        lightPct: payload.ecoState.light,
        lidOpenPct: payload.recipe.lidOpenPct,
        flowPreset: payload.recipe.flowLevel,
      }
    );
    wondersUnlocked = mergeGlobalWonders(payload.wondersCaptured);
    resetPlaySessionState(session, 'load_slot', {
      nextMicroEventDay: Math.max(1.0, Math.floor(simDay) + 1.5),
    });
    if (payload.careMomentum) {
      session.careMomentumState = {
        ...session.careMomentumState,
        ...payload.careMomentum,
        activeHighlight: null,
      };
    }
    if (payload.starterChecklist) {
      session.starterChecklist = { ...payload.starterChecklist };
    }
    mistHoldSec = 0;
    fanHoldSec = 0;
    plantedFromCuttingsCount = 0;
    highlightPulseAccum = 0;
    const restoredCap = Number.isFinite(payload.ecoState.carryingCapacity)
      ? payload.ecoState.carryingCapacity!
      : Math.max(5.5, splitFaunaLoad(payload.recipe.starterFauna).totalLoad * 1.05);
    session.carryingState = createCarryingCapacityState(restoredCap, payload.ecoState.doMgL || 8.0);
    session.carryingState.totalCasualties = Math.max(0, Math.floor(payload.ecoState.totalCasualties ?? 0));
    session.playMossStrokes = Math.max(0, Math.floor(payload.ecoState.playMossStrokes ?? 0));
    session.sweetSpotStreakDays = Math.max(0, payload.ecoState.sweetSpotStreakDays ?? 0);
    mutationsUnlocked = payload.mutationsUnlocked.slice();
    cuttingsBasket = { ...(payload.cuttingsBasket || {}) };
    heroBios =
      payload.heroBiographies && payload.heroBiographies.length > 0
        ? payload.heroBiographies.slice()
        : createStarterHeroBios(payload.recipe.starterFauna, payload.simDay);
    currentWeather = rollWeatherForDay(Math.floor(simDay), payload.recipe.backdropMood);
    if (payload.chronicleEntries && payload.chronicleEntries.length > 0) {
      chronicleEntries = payload.chronicleEntries.slice(0, 20);
      lastChronicleDay = chronicleEntries[0].day;
    } else {
      chronicleEntries = [
        buildDailyChronicleEntry({
          day: Math.max(1, Math.floor(simDay)),
          weather: currentWeather,
          sweetSpotScore: 88,
          newWonders: wondersUnlocked.slice(-2),
          newMutations: mutationsUnlocked.slice(-1),
        }),
      ];
    }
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
    const maxGenBySpecies: Record<string, number> = {};
    for (let bi = 0; bi < heroBios.length; bi++) {
      const b = heroBios[bi];
      if (b.gen > (maxGenBySpecies[b.species] ?? 0)) {
        maxGenBySpecies[b.species] = b.gen;
      }
    }
    eco.syncLineageGenerations(maxGenBySpecies);
    eco.clearAllBreathingHalos();
    eco.humidityPct = payload.ecoState.humidity;
    eco.waterTannin = payload.ecoState.tannin;
    eco.waterBloom = payload.ecoState.bloom;
    eco.whiteMold = payload.crises.whiteMold;
    eco.greenWater = payload.ecoState.greenWater;
    eco.duckweedCover = payload.crises.duckweedCover;
    if (Number.isFinite(payload.crises.algaeGridLevel)) {
      eco.setGlassAlgaePct(payload.crises.algaeGridLevel * 100);
    }
    if (Number.isFinite(payload.ecoState.woodBiofilm)) {
      eco.woodBiofilm = Math.max(0, Math.min(1, payload.ecoState.woodBiofilm!));
    }
    eco.cyclingMaturity = Math.max(0.35, Math.min(1, payload.ecoState.bioMaturity / 100));
    eco.setWaterChemistry(payload.ecoState.nh3, 0, payload.ecoState.doMgL);
    session.statefulNo3 = Number.isFinite(payload.ecoState.no3)
      ? Math.max(2, Math.min(80, payload.ecoState.no3))
      : 12;
    eco.nitrateLevel = session.statefulNo3;
    if (Number.isFinite(payload.ecoState.floraAgeDays)) {
      eco.floraAgeDays = Math.max(0, payload.ecoState.floraAgeDays!);
      eco.pruneVitality =
        eco.floraAgeDays <= 2.0 ? 1.0 : Math.max(0.55, 1.0 - (eco.floraAgeDays - 2.0) * 0.45);
    }
    if (payload.ecoState.satietyBySpecies) {
      session.speciesEcoState = {
        ...session.speciesEcoState,
        satietyBySpecies: {
          ...session.speciesEcoState.satietyBySpecies,
          ...payload.ecoState.satietyBySpecies,
        },
      };
    }
    eco.speciesSatiety = { ...session.speciesEcoState.satietyBySpecies };

    lightingAuto = payload.ecoState.lightingAuto ?? true;
    lighting = lightingAuto
      ? resolveGameDayLightingPreset(simDay)
      : payload.ecoState.light <= 5
        ? 'night'
        : payload.ecoState.light <= 45
          ? 'dusk'
          : 'day';
    eco.lighting = lighting;
    if (lightingAuto) {
      eqController.setLightPct(lighting === 'night' ? 8 : lighting === 'dusk' ? 40 : 75);
    }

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
    renderer.setEcoLens('off', null);
    camPreset = 'standard';
    toolMode = 'observe';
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
    renderer.setSignatureActionState(session.signatureActionState);
    wallPlants = sanitizeWallPlants(payload.wallPlants, world.wallAnchors);
    renderer.setWallPlants(wallPlants);
    renderer.setWallPlantingMode(false);
    clearCutsceneSubtitleDom();
    dismissOfflineNoteStrip();
    renderer.setActiveCutscene(null);
    const initSatVals = Object.values(session.speciesEcoState.satietyBySpecies);
    const initMinSat = initSatVals.length > 0 ? Math.min(...initSatVals) : 82;
    eco.setVisualEcoMood(session.speciesEcoState.satietyBySpecies.tetra ?? initMinSat, Boolean(session.careMomentumState.activeHighlight));
    renderer.setPhase4Overlay({
      glassFrog: lifecycleState.glassFrog,
      tadpoleCount: 0,
      unlockedMutations: mutationsUnlocked,
      planariaLevel: microCrises.planaria,
      weather: currentWeather,
      activeDrama: null,
      babyFrogletCount: countBabyFroglets(),
      minSatiety: initMinSat,
      ecoHighlightActive: Boolean(session.careMomentumState.activeHighlight),
    });
    renderHud();
    const satValues = Object.values(session.speciesEcoState.satietyBySpecies);
    const minSatNow = satValues.length > 0 ? Math.min(...satValues) : 82;
    const offlineReport = computeOfflineGrowthReport(payload.lastVisitAt, Date.now(), {
      tankName: payload.name,
      simDay: payload.simDay,
      humidityPct: eco.humidityPct,
      weather: currentWeather,
      presentSpecies: collectPresentSpecies(),
      sanctuaryLock,
      activeEventTitle: session.microEventState.active ? session.microEventState.active.title : null,
      healthScore: lastSweetSpotScore,
      no3: session.statefulNo3,
      greenWater: microCrises.greenWater,
      whiteMold: microCrises.whiteMold,
      algaePct: eco.getAverageAlgaeAndFog().algaePct,
      minSatiety: minSatNow,
    });
    if (offlineReport) {
      simDay += offlineReport.simDayDelta;
      eco.humidityPct = offlineReport.nextHumidityPct;
      session.statefulNo3 = offlineReport.nextNo3;
      eco.nitrateLevel = session.statefulNo3;
      microCrises.greenWater = offlineReport.nextGreenWater;
      microCrises.whiteMold = offlineReport.nextWhiteMold;
      eco.greenWater = microCrises.greenWater;
      eco.whiteMold = microCrises.whiteMold;
      eco.setGlassAlgaePct(offlineReport.nextAlgaePct);
      session.speciesEcoState = applyOfflineSatietyDecay(session.speciesEcoState, offlineReport.simDayDelta);
      eco.speciesSatiety = { ...session.speciesEcoState.satietyBySpecies };
      const segGain = Math.max(1, Math.min(3, Math.round(offlineReport.floraGrowthPoints / 6)));
      for (const st of eco.stems) {
        if (st.segments < st.maxSegments) {
          st.segments = Math.min(st.maxSegments, st.segments + segGain);
        }
      }
      renderHud();
      persistPlaySlot(slotIndex, true);
      session.pendingOfflineReportForNote = null;
      showOfflineNoteStrip(offlineReport);
    } else {
      showToast(`📂 已读取槽位 #${slotIndex + 1} · 「${payload.name}」第 ${Math.floor(payload.simDay)} 日`);
    }
  };

  const launchPlayWorld = () => {
    const step6FloraSnap = eco.snapshotFloraLayout();
    const carryStep7Light = session.step7TrialLight;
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
    lightingAuto = true;
    lighting = resolveGameDayLightingPreset(simDay);
    eco.lighting = lighting;
    lastChronicleDay = Math.floor(simDay) - 1;
    dismissedWishIds.clear();
    pruneWishCooldownUntilDay = 0;
    worldCreatedAt = Date.now();
    waterTempC = 24.0;
    eqController = new EquipmentController({
      ambientTempC: 22,
      heaterTempC: 24.0,
      lightPct: lighting === 'night' ? 8 : lighting === 'dusk' ? 40 : 75,
      lidOpenPct: finalRecipe.lidOpenPct,
      flowPreset: finalRecipe.flowLevel,
    });
    currentWeather = rollWeatherForDay(Math.floor(simDay), finalRecipe.backdropMood);
    chronicleEntries = [];
    resetPlaySessionState(session, 'new_world', {
      nextMicroEventDay: Math.max(1.0, Math.floor(simDay) + 1.0),
    });
    mistHoldSec = 0;
    fanHoldSec = 0;
    plantedFromCuttingsCount = 0;
    highlightPulseAccum = 0;
    session.hadSevereCrisis = !finalCycleSnap.isCycled;
    session.sweetSpotStreakDays = 0;
    session.playMossStrokes = genesis.mossStrokes;
    const initCap = Math.max(6.5, splitFaunaLoad(finalRecipe.starterFauna).totalLoad + 1.5);
    session.carryingState = createCarryingCapacityState(initCap, finalCycleSnap.dissolvedO2 || 8.0);
    heroBios = createStarterHeroBios(finalRecipe.starterFauna, simDay);
    renderer.clearInspectFocus();
    cuttingsBasket = { rotala: 2, vallisneria: 2, anubias: 2, fern_vine: 1 };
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
    microCrises = {
      whiteMold: finalCycleSnap.whiteMold,
      greenWater: finalCycleSnap.isCycled ? 0.01 : 0.08,
      duckweedCover: 0.12,
      planaria: 0,
    };
    renderer.setSignatureActionState(session.signatureActionState);
    clearCutsceneSubtitleDom();
    dismissOfflineNoteStrip();
    renderer.setActiveCutscene(null);
    eco.speciesSatiety = { ...session.speciesEcoState.satietyBySpecies };
    eco.setVisualEcoMood(82, false);
    renderer.setPhase4Overlay({
      glassFrog: lifecycleState.glassFrog,
      tadpoleCount: 0,
      unlockedMutations: mutationsUnlocked,
      planariaLevel: microCrises.planaria,
      weather: currentWeather,
      activeDrama: null,
      babyFrogletCount: countBabyFroglets(),
      minSatiety: 82,
      ecoHighlightActive: false,
    });
    wondersUnlocked = mergeGlobalWonders(wondersUnlocked);
    eco.waterTempC = waterTempC;
    lighting = carryStep7Light ?? lighting;
    eco.lighting = lighting;
    renderer.setWorldAndEco(world, eco);
    wallPlants = createDefaultStarterWallPlants(world.wallAnchors);
    renderer.setWallPlants(wallPlants);
    renderer.setWallPlantingMode(false);
    renderer.setViewportMode('play');
    renderer.setGenesisOverlay(null);
    renderer.setOverviewDockBottom(false);
    renderer.setCameraPreset('standard');
    camPreset = 'standard';
    toolMode = 'observe';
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
    const top = mkEl('div', 'hud-top');

    if (showShowcaseSkip) {
      const badge = mkEl('div', 'tank-badge');
      const titleEl = mkEl('div', 'tank-badge-title', '幽林秘瀑 · 第 42 日');
      const subEl = mkEl('div', 'tank-badge-sub', '示范生态缸序幕 · 00:00 / 00:26');
      showcaseTimerEl = subEl;
      badge.appendChild(titleEl);
      badge.appendChild(subEl);

      const actions = mkEl('div', 'top-actions');

      const muteBtn = mkEl('button', `icon-pill${audio.isMuted() ? '' : ' active'}`, undefined, 'btn-showcase-mute');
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
        const resumeBtn = mkEl('button', 'pill-btn primary-glow', undefined, 'btn-showcase-resume');
        setIconLabel(resumeBtn, 'archive', '继续', 14);
        resumeBtn.addEventListener('click', () => {
          audio.initOnGesture();
          loadPlaySlot(nonEmptySlot.slotIndex);
        });
        actions.appendChild(resumeBtn);
      }

      const skipBtn = mkEl('button', 'pill-btn', undefined, 'btn-showcase-skip');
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

    const footer = mkEl('div', 'showcase-footer');

    const actCaption = mkEl('div', 'showcase-act-caption');
    showcaseActCaptionEl = actCaption;

    const showcaseTitle = mkEl('div', 'showcase-title', '微境雨林 · 造物主纪元');
    showcaseTitleEl = showcaseTitle;

    const tagline = mkEl('div', 'showcase-tagline', '方寸玻璃之内，一整个呼吸的世界');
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
      const continueBtn = mkEl('button', 'showcase-cta', `📂 继续微境 · 「${latestSlot.name}」第 ${Math.floor(latestSlot.simDay)} 日`, 'btn-showcase-continue-latest');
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

      const pickSlotBtn = mkEl('button', 'pill-btn', `🗂 选择存档 (${savedSlots.length}/3)`, 'btn-showcase-pick-slot');
      pickSlotBtn.addEventListener('click', () => {
        audio.initOnGesture();
        session.worldMenuOpen = true;
        renderHud();
      });

      const newTankBtn = mkEl('button', 'pill-btn', '✨ 开新缸 (7 步创世)', 'btn-start-genesis');
      newTankBtn.addEventListener('click', () => {
        audio.initOnGesture();
        genesis.beginTransitionToGenesis();
        renderHud();
      });

      subRow.appendChild(pickSlotBtn);
      subRow.appendChild(newTankBtn);
      ctaWrap.appendChild(subRow);
    } else {
      const ctaBtn = mkEl('button', 'showcase-cta', '✨ 开启我的创世 · 搭建第 1 号世界', 'btn-start-genesis');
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

    if (session.worldMenuOpen) {
      renderWorldSlotsModal('showcase');
    }
  };

  const renderGenesisHud = () => {
    renderGenesisHudView({
      hudRoot,
      genesis,
      world,
      eco,
      audio,
      session,
      cyclingDom,
      hasNonEmptySlots: getSortedNonEmptySlots().length > 0,
      setLastTimelapseDoneRendered: (done) => {
        lastTimelapseDoneRendered = done;
      },
      rebakeGenesisWorld,
      updateCyclingTelemetryDom,
      showToast,
      showImpactCard,
      swapToShowcaseWorld,
      launchPlayWorld,
      renderWorldSlotsModal,
      isGoldenFrogWishUnlocked: () => goldenFrogWishUnlocked,
      onOpenGoldenFrogWish: () => {
        session.goldenFrogWishModalOpen = true;
        renderHud();
      },
      renderHud,
    });
    if (session.goldenFrogWishModalOpen) {
      renderGoldenFrogWishModalView(
        hudRoot,
        () => {
          void triggerGoldenFrogWishComment();
        },
        () => {
          session.goldenFrogWishModalOpen = false;
          renderHud();
        }
      );
    }
  };

  let pureLandscapeApplied = false;
  const syncPureLandscapeLayout = (forceResize = false) => {
    const active = session.pureObserve && genesis.phase === 'play';
    if (active) {
      const needRotate = window.innerHeight > window.innerWidth;
      stageShell.classList.toggle('pure-landscape-rotated', needRotate);
      stageShell.classList.toggle('pure-landscape-native', !needRotate);
      if (!pureLandscapeApplied || forceResize) {
        pureLandscapeApplied = true;
        renderer.setPureLandscape(true);
        renderer.resize(mountEl.clientWidth, mountEl.clientHeight);
        renderer.setCameraPreset('overview');
      }
    } else if (pureLandscapeApplied || forceResize) {
      const wasApplied = pureLandscapeApplied;
      pureLandscapeApplied = false;
      stageShell.classList.remove('pure-landscape-rotated', 'pure-landscape-native');
      renderer.setPureLandscape(false);
      renderer.resize(mountEl.clientWidth, mountEl.clientHeight);
      if (wasApplied) {
        renderer.setCameraPreset(camPreset);
      }
    }
  };

  const renderPlayHud = () => {
    syncPureLandscapeLayout();
    if (session.pureObserve) {
      const topSpacer = document.createElement('div');
      const exitBtn = mkEl('button', 'pill-btn pure-exit', t('cc.pureExit'));
      exitBtn.addEventListener('click', () => {
        session.pureObserve = false;
        audio.setAmbientBoost(false);
        void platformBridge.setKeepScreenOn(false);
        renderHud();
      });
      hudRoot.appendChild(topSpacer);
      hudRoot.appendChild(exitBtn);
      return;
    }

    const dashActive = isDashboardEcoLensMode(session.ecoLensMode);
    if (isDashboardEcoLensMode(session.ecoLensMode)) {
      const dashPanel = createEcoDashboardPanel(buildEcoLensSnapshot(), session.ecoLensMode, {
        onSwitchMode: setEcoLensModeWithToast,
        onAction: handleEcoDashboardAction,
      });
      if (dashPanel) {
        hudRoot.appendChild(dashPanel);
      }
      const topPlaceholder = document.createElement('div');
      hudRoot.appendChild(topPlaceholder);
    } else {
      const top = mkEl('div', 'hud-top play-top');

      const { plain: plainStatus, subline } = getPlainPlayStatus();
      const badge = createPlayTopBadgeElement(
        {
          tankName: world.recipe.name,
          comfortText: plainStatus.needsCareHint ? t('comfort.warn') : t('comfort.ok', { score: lastSweetSpotScore }),
          isWarn: Boolean(plainStatus.needsCareHint),
          subline,
        },
        () => {
          if (plainStatus.needsCareHint) {
            showToast(plainStatus.needsCareHint);
          }
          setEcoLensModeWithToast(session.ecoLensMode === 'off' ? lastActiveEcoLensMode : 'off');
        }
      );
      if (badge) {
        badge.classList.add('hud-interactive');
        badge.title = '点击展开生态仪表台 / 透视镜';
        const subEl = badge.querySelector('.tank-badge-sub');
        if (subEl) subEl.id = 'eco-subline';
        const chipEl = badge.querySelector('.comfort-chip');
        if (chipEl) chipEl.id = 'btn-sweetspot-chip';
      }

      const actions = mkEl('div', 'top-actions');

      const lightQuickBtn = mkEl('button', `icon-pill${lightingAuto || lighting !== 'day' ? ' active' : ''}`, undefined, 'btn-top-lighting');
      const periodCnNow = lighting === 'day' ? '日光' : lighting === 'dusk' ? '暮色' : '萤夜';
      lightQuickBtn.title = lightingAuto
        ? `切换光影（当前：自动昼夜 · ${periodCnNow}）`
        : `切换光影（当前：${periodCnNow}）`;
      setIconLabel(
        lightQuickBtn,
        lightingAuto ? 'auto_light' : lighting === 'day' ? 'sun' : lighting === 'dusk' ? 'sunset' : 'moon',
        undefined,
        17
      );
      lightQuickBtn.addEventListener('click', () => {
        audio.initOnGesture();
        if (lightingAuto) {
          lightingAuto = false;
          lighting = 'day';
        } else if (lighting === 'day') {
          lighting = 'dusk';
        } else if (lighting === 'dusk') {
          lighting = 'night';
        } else {
          lightingAuto = true;
          lighting = resolveGameDayLightingPreset(simDay);
        }
        eco.lighting = lighting;
        eqController.setLightPct(lighting === 'night' ? 8 : lighting === 'dusk' ? 40 : 75);
        if (lighting !== 'day') {
          handleMicroEventToolAction('light_dim', 'equipment');
        }
        if (lightingAuto) {
          const pCn = lighting === 'day' ? '日光' : lighting === 'dusk' ? '暮色' : '萤夜';
          showToast(`🕒 已切至自动昼夜（随游戏时间流转 · ${pCn}）`);
        } else {
          showToast(lighting === 'day' ? '☀️ 已切至日光漫射' : lighting === 'dusk' ? '🌅 已切至暮色柔光' : '🌙 已切至萤夜荧光');
        }
        renderHud();
      });

      const muteBtn = mkEl('button', `icon-pill${audio.isMuted() ? '' : ' active'}`, undefined, 'btn-play-mute');
      muteBtn.title = audio.isMuted() ? '解除静音' : '一键静音';
      setIconLabel(muteBtn, audio.isMuted() ? 'mute' : 'unmute', undefined, 17);
      muteBtn.addEventListener('click', () => {
        audio.initOnGesture();
        audio.setMuted(!audio.isMuted());
        renderHud();
      });

      const snapBtn = mkEl('button', 'icon-pill', undefined, 'btn-snapshot');
      snapBtn.title = '生态留影明信片';
      setIconLabel(snapBtn, 'camera', undefined, 17);
      snapBtn.addEventListener('click', () => {
        session.postcardDataUrl = renderer.exportPostcard(postcardType, buildPostcardMeta());
        renderHud();
      });

      const ccBtn = mkEl('button', `icon-pill${session.ccModalOpen ? ' active' : ''}`, undefined, 'btn-control-center');
      ccBtn.title = '控制中心';
      setIconLabel(ccBtn, 'control_center', undefined, 17);
      ccBtn.addEventListener('click', () => {
        if (session.ccModalOpen) {
          closeControlCenter(true);
        } else {
          openControlCenter();
        }
      });

      actions.appendChild(lightQuickBtn);
      actions.appendChild(muteBtn);
      actions.appendChild(snapBtn);
      actions.appendChild(ccBtn);
      if (badge) top.appendChild(badge);
      top.appendChild(actions);
      hudRoot.appendChild(top);
    }

    const bottom = mkEl('div', 'hud-bottom');

    const sub = mkEl('div', 'sub-tray');

    if (toolMode === 'feed') {
      const pBtn = mkEl('button', `pill-btn${feedType === 'pellet' ? ' active' : ''}`, '🐟 撒鱼虾粮 (点水)');
      pBtn.addEventListener('click', () => {
        feedType = 'pellet';
        renderHud();
      });

      const fBtn = mkEl('button', `pill-btn${feedType === 'fly' ? ' active' : ''}`, '🪰 放果蝇 (点陆引蛙/草)');
      fBtn.addEventListener('click', () => {
        feedType = 'fly';
        renderHud();
      });

      const leafStock = getTotalCuttingsCount(cuttingsBasket);
      const leafBtn = mkEl('button', `pill-btn${feedType === 'leaf' ? ' active' : ''}`, undefined, 'btn-feed-leaf');
      if (leafStock <= 0) leafBtn.style.opacity = '0.55';
      leafBtn.textContent = `🍂 撒枯叶 (余 ${leafStock})`;
      leafBtn.addEventListener('click', () => {
        feedType = 'leaf';
        if (leafStock <= 0) {
          showToast('🍂 枯叶来自修剪下的枝条，当前插条篮为空，先去「✂️ 修剪」成熟水草或垂藤吧');
        }
        renderHud();
      });
      sub.appendChild(pBtn);
      sub.appendChild(fBtn);
      sub.appendChild(leafBtn);
    } else if (toolMode === 'prune' || toolMode === 'plant') {
      const pruneSubBtn = mkEl('button', `pill-btn${toolMode === 'prune' ? ' active' : ''}`, '✂️ 修剪', 'btn-garden-prune');
      pruneSubBtn.addEventListener('click', () => {
        toolMode = 'prune';
        lastGardenTool = 'prune';
        eco.releaseBrush();
        renderHud();
      });

      const plantSubBtn = mkEl('button', `pill-btn${toolMode === 'plant' ? ' active' : ''}`, '🌱 种草', 'btn-garden-plant');
      plantSubBtn.addEventListener('click', () => {
        toolMode = 'plant';
        lastGardenTool = 'plant';
        eco.releaseBrush();
        renderHud();
      });

      sub.appendChild(pruneSubBtn);
      sub.appendChild(plantSubBtn);

      if (toolMode === 'prune') {
        const totalCuttings = getTotalCuttingsCount(cuttingsBasket);
        const basketBtn = mkEl('button', 'pill-btn', totalCuttings > 0 ? `🧺 插条篮 (${totalCuttings}) · 种草/枯叶` : '🧺 插条篮 (0) · 剪成熟枝条', 'btn-prune-basket-jump');
        basketBtn.addEventListener('click', () => {
          if (totalCuttings > 0) {
            toolMode = 'plant';
            lastGardenTool = 'plant';
            renderHud();
          } else {
            showToast('✂️ 直接在画布上划过成熟水草或垂藤即可收获插条（种草/作枯叶通用）');
          }
        });
        sub.appendChild(basketBtn);
      } else {
        const opts: Array<{ id: PlantChoice; label: string; unlimited?: boolean }> = [
          { id: 'rotala', label: '🌿 红宫廷' },
          { id: 'ludwigia', label: '🍁 红丁香' },
          { id: 'vallisneria', label: '🌾 苦草' },
          { id: 'anubias', label: '🍀 小水榕' },
          { id: 'marimo', label: '🟢 绿藻球' },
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
      const scrubPill = mkEl('button', 'pill-btn active', `🧽 拖动擦缸 (藻${stats.algaePct}% · 雾${stats.fogPct}%)`, 'btn-scrub-pill');

      const mistBtn = mkEl('button', 'pill-btn', '💦 长按喷雾');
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
        mistHoldSec = 0;
        audio.setMisting(false);
      };
      mistBtn.addEventListener('pointerdown', startMist);
      mistBtn.addEventListener('pointerup', stopMist);
      mistBtn.addEventListener('pointerleave', stopMist);
      mistBtn.addEventListener('pointercancel', stopMist);

      const fanBtn = mkEl('button', 'pill-btn', '🍃 长按起风');
      const startFan = (ev: Event) => {
        ev.preventDefault();
        fanBtn.classList.add('active');
        eco.isFanning = true;
        audio.setFanning(true);
      };
      const stopFan = () => {
        fanBtn.classList.remove('active');
        eco.isFanning = false;
        fanHoldSec = 0;
        audio.setFanning(false);
      };
      fanBtn.addEventListener('pointerdown', startFan);
      fanBtn.addEventListener('pointerup', stopFan);
      fanBtn.addEventListener('pointerleave', stopFan);
      fanBtn.addEventListener('pointercancel', stopFan);

      const wcPlayBtn = mkEl('button', 'pill-btn', undefined, 'btn-care-water-change');
      const wcRem = Math.max(0, Math.ceil(20 - (performance.now() - session.lastPlayWaterChangeAt) / 1000));
      wcPlayBtn.textContent = session.lastPlayWaterChangeAt > 0 && wcRem > 0 ? `💧 缓冲 (${wcRem}s)` : '💧 轻换水25%';
      wcPlayBtn.addEventListener('click', () => {
        audio.initOnGesture();
        const nowMs = performance.now();
        if (session.lastPlayWaterChangeAt > 0 && nowMs - session.lastPlayWaterChangeAt < 20000) {
          showToast('💧 刚换过新水，稍等几秒让生灵适应水温水质');
          return;
        }
        session.lastPlayWaterChangeAt = nowMs;
        eco.setWaterChemistry(
          Math.max(0.01, eco.ammoniaLevel * 0.65),
          Math.max(0.01, eco.nitriteLevel * 0.65),
          Math.min(9.2, eco.dissolvedO2 + 0.55)
        );
        session.statefulNo3 = Math.max(2, session.statefulNo3 * 0.7);
        eco.waterBloom = Math.max(0.01, eco.waterBloom * 0.68);
        microCrises.greenWater = Math.max(0, microCrises.greenWater * 0.68);
        eco.ripples.push({ x: 320, radius: 2, age: 0, life: 0.8 });
        audio.playWaterDrop();
        showToast('💧 已轻换 25% 新水：氨氮/浑水明显回落，水体更清透');
        handleMicroEventToolAction('water_change', 'water_change');
        renderHud();
      });

      const supplyBtn = mkEl('button', 'pill-btn', '🧪 补给/迎新', 'btn-care-supply');
      supplyBtn.addEventListener('click', () => {
        audio.initOnGesture();
        session.worldMenuOpen = false;
        session.audioModalOpen = false;
        session.wondersModalOpen = false;
        session.eqModalOpen = false;
        session.backwallModalOpen = false;
        session.supplyModalOpen = true;
        renderHud();
      });

      sub.appendChild(scrubPill);
      sub.appendChild(wcPlayBtn);
      sub.appendChild(mistBtn);
      sub.appendChild(fanBtn);
      sub.appendChild(supplyBtn);
    }

    const evalStarter = evaluateStarterChecklist(session.starterChecklist);
    if (evalStarter.shouldShow) {
      const strip = mkEl('div', 'sub-tray starter-strip', undefined, 'starter-checklist-strip');
      const promptPill = mkEl('button', 'pill-btn active', `🌱 新手小事 (${evalStarter.completedCount}/3) · ${evalStarter.nextPrompt}`);
      promptPill.addEventListener('click', () => {
        if (!session.starterChecklist.tappedCritter) toolMode = 'observe';
        else if (!session.starterChecklist.fedOnce) toolMode = 'feed';
        else toolMode = 'care';
        renderHud();
      });
      const skipStarter = mkEl('button', 'icon-pill', undefined, 'btn-starter-dismiss');
      skipStarter.title = '先收起引导';
      setIconLabel(skipStarter, 'close', undefined, 13);
      skipStarter.addEventListener('click', () => recordStarter('dismiss'));
      strip.appendChild(promptPill);
      strip.appendChild(skipStarter);
      bottom.appendChild(strip);
    } else if (toolMode === 'observe' && !session.activeInspectCard && !activeOfflineNoteEl) {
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

      if (session.microEventState.active) {
        const evNow = session.microEventState.active;
        const evPill = mkEl('button', 'causal-pill', `🌦 ${evNow.title} · ${evNow.actionLabel}`, 'btn-micro-event-pill');
        evPill.addEventListener('click', () => {
          audio.initOnGesture();
          if (evNow.targetTool === 'equipment') {
            session.eqModalOpen = true;
          } else if (evNow.targetTool === 'prune') {
            toolMode = 'prune';
          } else {
            toolMode = 'care';
          }
          showToast(evNow.guideHint);
          renderHud();
        });
        bottom.appendChild(evPill);
      } else if (session.carryingState.protected) {
        const pPill = mkEl('button', 'causal-pill', '🛡️ 生态应急缓冲中 · 已暂缓恶化，点此去换水/调瀑布/通风挽救', 'btn-emergency-protection-pill');
        pPill.addEventListener('click', () => {
          showToast('🛡️ 应急缓冲期间不会崩盘，换水、调大瀑布或通风回稳后自动解除');
          navigateToTarget('care');
        });
        bottom.appendChild(pPill);
      } else if (session.careMomentumState.activeHighlight) {
        const hl = session.careMomentumState.activeHighlight;
        const remSec = Math.max(1, Math.ceil(hl.durationSec - hl.elapsedSec));
        const hlPill = mkEl('button', 'causal-pill', `${hl.badge} ${hl.title} · 剩余 ${remSec}s`, 'btn-rare-highlight-pill');
        hlPill.addEventListener('click', () => {
          showToast(`${hl.badge} ${hl.subtitle}`);
        });
        bottom.appendChild(hlPill);
      } else if (causal) {
        const cPill = mkEl('button', 'causal-pill', `💡 ${causal.phenomenon} ← ${causal.cause} → ${causal.actionHint}`, 'btn-daily-causal-pill');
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
          floraAgeDays: eco.floraAgeDays,
          pruneVitality: eco.pruneVitality,
          isObserveMode: toolMode === 'observe',
        }).filter((w) => {
          if (dismissedWishIds.has(w.id)) return false;
          if (w.id === 'dense_stems_prune' && simDay < pruneWishCooldownUntilDay) return false;
          if (w.id === 'day_orchid_morpho' && wondersUnlocked.indexOf('W02') !== -1) return false;
          return true;
        });
        if (wishes.length > 0) {
          const activeWish = wishes[0];
          const wPill = mkEl('button', 'wish-pill', `${activeWish.title} · ${activeWish.hint}`, 'btn-daily-wish-pill');
          wPill.addEventListener('click', () => {
            dismissedWishIds.add(activeWish.id);
            if (activeWish.id === 'dense_stems_prune') {
              pruneWishCooldownUntilDay = simDay + 5;
            }
            showToast(activeWish.hint);
            navigateToTarget(activeWish.targetTool);
          });
          bottom.appendChild(wPill);
        }
      }
    }

    if (toolMode === 'observe' && session.activeInspectCard) {
      const card = session.activeInspectCard;
      const isExpanded = Boolean(card.expanded);
      const ic = mkEl('div', `inspect-card${isExpanded ? ' expanded' : ' compact'}`, undefined, 'tap-inspect-card');
      ic.addEventListener('click', () => {
        if (!session.activeInspectCard) return;
        session.activeInspectCard.expanded = !session.activeInspectCard.expanded;
        renderHud();
      });

      const head = mkEl('div', 'inspect-head');
      const leftRow = document.createElement('div');
      leftRow.style.display = 'flex';
      leftRow.style.alignItems = 'center';
      leftRow.style.gap = isExpanded ? '8px' : '6px';
      leftRow.style.minWidth = '0';
      const portraitEl = createFaunaPortraitElement(
        normalizePortraitSpeciesId(card.targetId),
        isExpanded ? 40 : 28,
        card.mutationTag
      );
      if (portraitEl) {
        leftRow.appendChild(portraitEl);
      }

      const titleWrap = mkEl('div', 'inspect-title-wrap');
      const titleEl = mkEl('span', 'inspect-title', card.title);
      titleWrap.appendChild(titleEl);
      if (card.badge) {
        const badgeEl = mkEl('span', 'inspect-badge', card.badge);
        titleWrap.appendChild(badgeEl);
      }
      if (!isExpanded && card.satietyPct !== undefined && card.satietyPct < 30) {
        const hungryEl = mkEl('span', 'inspect-badge', `偏饿 ${card.satietyPct}%`);
        titleWrap.appendChild(hungryEl);
      }
      leftRow.appendChild(titleWrap);

      const headBtns = document.createElement('div');
      headBtns.style.display = 'flex';
      headBtns.style.alignItems = 'center';
      headBtns.style.gap = '5px';
      headBtns.style.flexShrink = '0';

      const expandHint = mkEl('span', 'inspect-expand-hint', isExpanded ? '收起 ▴' : '详情 ▾');
      headBtns.appendChild(expandHint);

      if (portraitEl) {
        const trackBtn = mkEl('button', 'locate-track-btn', isExpanded ? '🎯 定位追踪' : '🎯', 'btn-inspect-locate');
        trackBtn.title = '定位追踪';
        trackBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          triggerLocateTrack(card.targetId, card.title);
        });
        headBtns.appendChild(trackBtn);
      }
      const closeBtn = mkEl('button', 'icon-pill', undefined, 'btn-inspect-close');
      closeBtn.style.width = '24px';
      closeBtn.style.height = '24px';
      setIconLabel(closeBtn, 'close', undefined, 12);
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dismissInspectAndReturnCamera();
        renderHud();
      });
      headBtns.appendChild(closeBtn);
      head.appendChild(leftRow);
      head.appendChild(headBtns);
      ic.appendChild(head);

      if (isExpanded) {
        const subEl = mkEl('div', 'inspect-sub', card.subtitle);

        const tipEl = mkEl('div', 'inspect-tip', `照料小贴士：${card.careTip}`);

        ic.appendChild(subEl);
        ic.appendChild(tipEl);
        if (card.roleLine || card.satietyPct !== undefined) {
          const roleEl = mkEl('div', 'inspect-tip');
          const rolePart = card.roleLine ? `生态职能：${card.roleLine}` : '';
          const satVal = card.satietyPct;
          const satPart = satVal !== undefined ? `饱食度 ${satVal}%${satVal < 30 ? '（偏饿，需投喂）' : ''}` : '';
          roleEl.textContent = [rolePart, satPart].filter(Boolean).join(' · ');
          ic.appendChild(roleEl);
        }
      }
      bottom.appendChild(ic);
    }

    if (session.wallPlantingMode) {
      const wallStrip = mkEl('div', 'sub-tray', undefined, 'wall-planting-strip');
      const wallOpts: Array<{ id: WallFloraSpecies | 'trim'; label: string }> = [
        { id: 'wall_fern', label: `${WALL_FLORA_META.wall_fern.icon} 铁线蕨` },
        { id: 'hanging_vine', label: `${WALL_FLORA_META.hanging_vine.icon} 垂挂藤` },
        { id: 'velvet_moss', label: `${WALL_FLORA_META.velvet_moss.icon} 苔藓垫` },
        { id: 'mini_bromeliad', label: `${WALL_FLORA_META.mini_bromeliad.icon} 小凤梨` },
        { id: 'trim', label: '✂️ 清除' },
      ];
      for (const wo of wallOpts) {
        const b = mkEl('button', `pill-btn${selectedWallFlora === wo.id ? ' active' : ''}`, wo.label, `btn-wall-flora-${wo.id}`);
        b.addEventListener('click', () => {
          selectedWallFlora = wo.id;
          renderHud();
        });
        wallStrip.appendChild(b);
      }
      const doneBtn = mkEl('button', 'pill-btn primary-glow', '✓ 完成', 'btn-wall-planting-done');
      doneBtn.addEventListener('click', () => {
        session.wallPlantingMode = false;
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

    if (session.ecoLensMode !== 'off' && !dashActive) {
      const lensStrip = mkEl('div', 'sub-tray', undefined, 'ecolens-mode-strip');
      const lensModes: Array<{ id: EcoLensMode; label: string }> = [
        { id: 'nitrogen', label: '💧 净水养分' },
        { id: 'microclimate', label: '🌫️ 湿气溶氧' },
        { id: 'shelter', label: session.ecoLensMode === 'shelter' ? '⏸ 万物标牌（已暂停）' : '🐾 万物标牌' },
        { id: 'off', label: '✕ 关闭' },
      ];
      for (const lm of lensModes) {
        const b = mkEl('button', `pill-btn${session.ecoLensMode === lm.id ? ' active' : ''}`, lm.label, `btn-ecolens-${lm.id}`);
        b.addEventListener('click', () => setEcoLensModeWithToast(lm.id));
        lensStrip.appendChild(b);
      }
      bottom.appendChild(lensStrip);
    }

    const unseenBios = countUnseenHeroArrivals(heroBios);
    const activeDockTab: PlayDockTabId = session.wondersModalOpen
      ? 'museum'
      : toolMode === 'prune' || toolMode === 'plant'
        ? 'garden'
        : toolMode;
    const observeDockLabel =
      activeDockTab === 'observe'
        ? camPreset === 'overview'
          ? t('dock.overview')
          : camPreset === 'macro'
            ? t('dock.macro')
            : t('dock.observe')
        : t('dock.observe');
    const dock = createPlayDockElement(activeDockTab, unseenBios + session.unseenWondersCount, (tab) => {
      if (tab === 'museum') {
        if (session.ccModalOpen) closeControlCenter(false);
        session.worldMenuOpen = false;
        session.audioModalOpen = false;
        session.eqModalOpen = false;
        session.supplyModalOpen = false;
        session.backwallModalOpen = false;
        if (session.unseenWondersCount > 0) {
          wondersTab = 'wonders';
          session.unseenWondersCount = 0;
        } else if (unseenBios > 0) {
          wondersTab = 'bios';
        }
        if (wondersTab === 'bios' && unseenBios > 0) {
          heroBios = heroBios.map((b) => (b.seenByUser === false ? { ...b, seenByUser: true } : b));
        }
        session.wondersModalOpen = true;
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
      if (tab === 'observe' && toolMode === 'observe' && !session.wondersModalOpen) {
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
        feed: '点水撒鱼粮，点陆地放果蝇，或选枯叶点缸撒落',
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
    syncFeedHungryDot();

    renderPlayModalsView({
      hudRoot,
      world,
      eco,
      renderer,
      audio,
      eqController,
      session,
      activeSaveSlot,
      simDay,
      currentWeather,
      lastSweetSpotScore,
      wondersUnlocked,
      mutationsUnlocked,
      mutationLabels: MUTATION_LABELS,
      cuttingsBasket,
      chronicleEntries,
      wallPlants,
      getLighting: () => lighting,
      setLighting: (v) => {
        lighting = v;
      },
      setLightingAuto: (v) => {
        lightingAuto = v;
      },
      getCamPreset: () => camPreset,
      setCamPreset: (v) => {
        camPreset = v;
      },
      getSanctuaryLock: () => sanctuaryLock,
      setSanctuaryLock: (v) => {
        sanctuaryLock = v;
      },
      getWaterTempC: () => waterTempC,
      setWaterTempC: (v) => {
        waterTempC = v;
      },
      getSelectedSleepMin: () => selectedSleepMin,
      setSelectedSleepMin: (v) => {
        selectedSleepMin = v;
      },
      setSleepCountdownEl: (el) => {
        sleepCountdownEl = el;
      },
      getMicroCrises: () => microCrises,
      setMicroCrises: (v) => {
        microCrises = v;
      },
      getWondersTab: () => wondersTab,
      setWondersTab: (v) => {
        wondersTab = v;
      },
      getHeroBios: () => heroBios,
      setHeroBios: (v) => {
        heroBios = v;
      },
      getPostcardType: () => postcardType,
      setPostcardType: (v) => {
        postcardType = v;
      },
      addSheetGrabberAndDismiss,
      closeControlCenter,
      rebuildBackWallLive,
      persistPlaySlot,
      renderWorldSlotsModal,
      formatRemainingTime,
      normalizePortraitSpeciesId,
      triggerLocateTrack,
      buildPostcardMeta,
      getHeroLiveStatus,
      onQuickFeedSpecies: (nextFeed, speciesLabel) => {
        session.wondersModalOpen = false;
        toolMode = 'feed';
        feedType = nextFeed;
        dismissInspectAndReturnCamera();
        eco.releaseBrush();
        const hint =
          nextFeed === 'fly'
            ? '轻点陆地放果蝇'
            : nextFeed === 'leaf'
              ? '轻点缸内撒枯叶'
              : '轻点水面撒鱼虾粮';
        showToast(`🍽 已切至投喂「${speciesLabel}」：${hint}`);
        renderHud();
      },
      onExchangeCutting: (fromSpecies, toSpecies) => {
        const res = exchangeCuttings(cuttingsBasket, fromSpecies, toSpecies, 3);
        if (!res.ok) {
          showToast('当前品种插条不足 3 枝，暂无法换种');
          return;
        }
        cuttingsBasket = res.nextBasket;
        const fromName = getFloraGuideEntry(fromSpecies)?.name || fromSpecies;
        const toName = getFloraGuideEntry(toSpecies)?.name || toSpecies;
        audio.playMossTap();
        showToast(`🔄 已用 3 枝「${fromName}」换得 1 枝「${toName}」`);
        persistPlaySlot(activeSaveSlot, true);
        renderHud();
      },
      onEquipmentToolAction: (action, careType) => handleMicroEventToolAction(action, careType),
      isGoldenFrogWishUnlocked: () => goldenFrogWishUnlocked,
      onTriggerGoldenFrogWishComment: () => {
        void triggerGoldenFrogWishComment();
      },
      showToast,
      renderHud,
    });
  };

  const renderHud = () => {
    syncPureLandscapeLayout();
    hudRoot.innerHTML = '';
    sleepCountdownEl = null;
    showcaseActCaptionEl = null;
    showcaseTitleEl = null;
    showcaseTaglineEl = null;
    showcaseCtaEl = null;
    showcaseTimerEl = null;
    resetCyclingDomRefs(cyclingDom);

    if (genesis.phase === 'showcase') {
      renderShowcaseHud();
    } else if (genesis.phase === 'genesis') {
      renderGenesisHud();
    } else if (genesis.phase === 'play') {
      renderPlayHud();
    }
    if (toast.classList.contains('show')) positionNotificationPill(toast);
    if (impactCard.classList.contains('show')) positionNotificationPill(impactCard);
    if (activeCutsceneSubtitleEl) positionNotificationPill(activeCutsceneSubtitleEl);
    if (activeOfflineNoteEl) positionNotificationPill(activeOfflineNoteEl);
  };

  // Multi-touch Pan, Pinch-Zoom, & Direct World Gestures across Showcase / Genesis / Play
  const activePointers = new Map<number, { x: number; y: number }>();
  let pinchStartDist = 0;
  let pointerMoved = false;
  let downPos = { x: 0, y: 0 };
  let lastWorldPt: { x: number; y: number } | null = null;
  let lastCssPt = { x: 0, y: 0 };
  let pruneDirty = false;

  const getLocalCss = (ev: PointerEvent) => {
    const rect = mountEl.getBoundingClientRect();
    if (stageShell.classList.contains('pure-landscape-rotated')) {
      return { x: ev.clientY - rect.top, y: rect.right - ev.clientX };
    }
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
        if (wPt.y >= eco.waterY - 10) {
          handleMicroEventToolAction('scrub_pump', 'scrub');
        } else {
          recordPlayCare('scrub');
        }
      } else if (toolMode === 'plant' && plantChoice === 'moss') {
        if (eco.paintMossAt(wPt.x, wPt.y)) {
          session.playMossStrokes++;
          session.playMossTended = true;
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
      if (isDashboardEcoLensMode(session.ecoLensMode)) {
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
      const prevDuckweed = eco.duckweedCover;
      const cuts = eco.cutAlongSegment(lastWorldPt.x, lastWorldPt.y, wPt.x, wPt.y);
      if (eco.duckweedCover < prevDuckweed - 0.01) {
        microCrises.duckweedCover = Math.min(microCrises.duckweedCover, eco.duckweedCover);
        handleMicroEventToolAction('prune_duckweed', 'prune');
      }
      if (cuts > 0) {
        pruneDirty = true;
        recordPlayCare('prune');
        microCrises.duckweedCover = Math.min(microCrises.duckweedCover, eco.duckweedCover);
        const spNames: Record<string, string> = {
          rotala: '红宫廷',
          ludwigia: '红丁香',
          vallisneria: '苦草',
          anubias: '小水榕',
          marimo: '绿藻球',
          fern_vine: '垂吊藤',
        };
        const gainedLabels: string[] = [];
        for (const sp of Object.keys(eco.lastCutSpeciesCounts)) {
          const cnt = eco.lastCutSpeciesCounts[sp] || 0;
          if (cnt <= 0) continue;
          const mappedSp = sp;
          cuttingsBasket = recordPrunedCuttings(cuttingsBasket, mappedSp, cnt);
          gainedLabels.push(`${spNames[mappedSp] || mappedSp} +${cnt}`);
        }
        const pruneRating = evaluatePrunePropagation({
          prunedCount: eco.prunedCount,
          plantedFromCuttings: plantedFromCuttingsCount,
          floraAgeDays: eco.floraAgeDays,
          pruneVitality: eco.pruneVitality,
          stemCount: eco.stems.length,
        });
        session.careMomentumState.lastPruneGrade = pruneRating.grade;
        if (gainedLabels.length > 0) {
          const prefix = eco.lastUprootedCount > 0 ? '✂️ 疏株回收：' : '✂️ 修剪入篮：';
          showToast(`${prefix}${gainedLabels.join(' · ')} · [${pruneRating.label}]`);
        } else {
          showToast('✂️ 轻修造型（未达成熟长度，暂不产出插条）· 活力回升');
        }
      }
    } else if (toolMode === 'care' && wPt) {
      eco.scrubAt(wPt.x, wPt.y);
      if (wPt.y >= eco.waterY - 10) {
        handleMicroEventToolAction('scrub_pump', 'scrub');
      } else {
        recordPlayCare('scrub');
      }
    } else if (toolMode === 'plant' && plantChoice === 'moss' && wPt) {
      if (eco.paintMossAt(wPt.x, wPt.y)) {
        session.playMossStrokes++;
        session.playMossTended = true;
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
      } else if (genesis.stepIndex === 6 && !pointerMoved && activePointers.size === 0 && session.activeStep6Seedling) {
        const wPt = renderer.screenToWorld(pt.x, pt.y);
        if (wPt) {
          const res = eco.placeFloraSeedAt(session.activeStep6Seedling, wPt.x, wPt.y);
          if (res.ok) {
            genesis.addStarterFloraIfRoom(session.activeStep6Seedling, true);
            genesis.spawnFloraBurst(
              wPt.x,
              wPt.y,
              session.activeStep6Seedling === 'rotala' || session.activeStep6Seedling === 'carpet'
            );
          }
          showToast(res.hint);
          renderHud();
        }
      } else if (genesis.stepIndex === 7 && !pointerMoved && activePointers.size === 0) {
        const wPt = renderer.screenToWorld(pt.x, pt.y);
        if (wPt) {
          const snapNow = genesis.getCyclingSnapshot();
          const actNow = getStep7EvolutionAct(snapNow.day, snapNow.isCycled).act;
          if (session.step7ActiveFaunaBrush) {
            const brushId = session.step7ActiveFaunaBrush;
            const res = genesis.toggleStep7Fauna(brushId);
            if (res.overCapacity) {
              showToast('⚖️ 初期生态承载已满 (4.5/4.5)！先轻点已放入的生灵暂放回再换搭吧');
              session.step7ActiveFaunaBrush = null;
              renderHud();
            } else {
              if (brushId === 'shrimp' || brushId === 'snail') {
                genesis.applyCyclingCleanupCrew();
              }
              eco.applyStarterFauna(
                genesis.cycledFaunaUnlocked,
                false,
                genesis.recipe.microbePioneers.indexOf('biolum_spore') !== -1
              );
              eco.releaseStep7SpeciesAt(brushId, wPt.x, wPt.y);
              genesis.spawnFaunaArrivalBurst(
                wPt.x,
                wPt.y,
                brushId === 'shrimp' ||
                  brushId === 'snail' ||
                  brushId === 'tetra' ||
                  brushId === 'glow_limpet' ||
                  brushId === 'stiphodon_goby'
              );
              audio.playWaterDrop();
              session.step7ActiveFaunaBrush = null;
              showToast(
                res.toxicRisk
                  ? '⚠️ 已亲手请入新家，但当前氨氮/亚盐略高，可展开「🔬专业数据」轻换水'
                  : '✨ 已亲手请入新家，看它开始探索你的微境吧'
              );
              renderHud();
            }
          } else if (actNow === 1 && !session.step7Act1Done) {
            session.step7Act1Done = true;
            genesis.applyCyclingNitrifier();
            eco.triggerStep7MicrobeSparkles(wPt.x, wPt.y);
            audio.playMicrobeDrop();
            showToast('✨ 菌种随指尖涟漪散开，硝化生态开始苏醒');
            renderHud();
          } else if (actNow === 2 && !session.step7Act2Done) {
            session.step7Act2Done = true;
            eco.triggerStep7OxygenWakeup();
            audio.playWaterDrop();
            showToast('💦 晨露润湿苔藓，水草叶尖冒出第一串翠绿氧泡');
            renderHud();
          } else {
            const msg = eco.tapInteract(wPt.x, wPt.y);
            if (msg) showToast(msg);
          }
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
    if (toolMode === 'prune' && pruneDirty) {
      pruneDirty = false;
      persistPlaySlot(activeSaveSlot, true);
      renderHud();
    }

    if (!pointerMoved && activePointers.size === 0) {
      const wPt = renderer.screenToWorld(pt.x, pt.y);
      if (wPt) {
        if (session.wallPlantingMode) {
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
            const canonSp = canonicalEcoSpeciesId(hit.targetId);
            const liveSt =
              canonSp ||
              matchedHero ||
              hit.targetId === 'glass_frog' ||
              hit.targetId === 'morpho' ||
              hit.targetId === 'isopod' ||
              hit.targetId === 'rubber_isopod' ||
              hit.targetId === 'treefrog'
                ? getHeroLiveStatus(hit.targetId)
                : null;
            const liveSubtitle = liveSt
              ? `当前状态：${liveSt.moodLabel} · ${liveSt.activityText}。${formatted.subtitle}`
              : formatted.subtitle;
            const liveBadge = hit.hadHalo
              ? '✨ 初次相识'
              : matchedHero?.mutationTag
                ? formatted.badge
                : liveSt
                  ? liveSt.moodLabel
                  : formatted.badge;
            const liveCareTip =
              liveSt && liveSt.careAlert ? `${liveSt.careAlert} · ${profile.careTip}` : profile.careTip;
            session.activeInspectCard = {
              targetId: hit.targetId,
              title: formatted.title,
              subtitle: liveSubtitle,
              badge: liveBadge,
              careTip: liveCareTip,
              heroUid: matchedHero?.uid,
              isMutated: Boolean(matchedHero?.mutationTag),
              mutationTag: matchedHero?.mutationTag,
              roleLine: liveSt ? liveSt.roleLabel : canonSp ? getSpeciesRoleInfo(canonSp).roleLabel : undefined,
              satietyPct:
                liveSt && liveSt.satietyPct !== null
                  ? liveSt.satietyPct
                  : canonSp
                    ? Math.round(getSpeciesSatiety(session.speciesEcoState, canonSp))
                    : undefined,
            };
            renderer.setInspectFocus(hit.x, hit.y);
            const sigCaption = fireSignatureAction(hit.targetId, false);
            if (hit.hadHalo) {
              showToast(`✨ 认识了新伙伴：${profile.nameCn}`);
            } else if (sigCaption && !session.cutsceneState.active) {
              showToast(`✨ ${sigCaption}`);
            } else if (msg && !session.cutsceneState.active) {
              showToast(msg);
            }
            renderHud();
          } else {
            if (session.activeInspectCard || locateTrackActive) {
              dismissInspectAndReturnCamera();
              renderHud();
            }
            if (msg) showToast(msg);
          }
        } else if (toolMode === 'feed') {
          if (feedType === 'pellet') {
            eco.dropFood(wPt.x, wPt.y);
          } else if (feedType === 'leaf') {
            const leafRes = consumeCuttingForLeaf(cuttingsBasket);
            if (!leafRes.ok) {
              showToast('🍂 枯叶来自修剪下的枝条，当前插条篮为空，先切「✂️ 修剪」剪几枝成熟水草吧');
              return;
            }
            cuttingsBasket = leafRes.nextBasket;
            eco.scatterDryLeaves(wPt.x, wPt.y);
            const usedName =
              (leafRes.consumedSpecies && getFloraGuideEntry(leafRes.consumedSpecies)?.name) || '枝条';
            showToast(`🍂 已将 1 枝「${usedName}」化作枯叶撒入缸内（篮余 ${getTotalCuttingsCount(cuttingsBasket)}）`);
            persistPlaySlot(activeSaveSlot, true);
            renderHud();
          } else {
            eco.releaseFruitFlies(wPt.x, wPt.y);
          }
          recordPlayCare('feed');
          recordStarter('feed');
        } else if (toolMode === 'plant') {
          if (plantChoice === 'moss') {
            if (!eco.paintMossAt(wPt.x, wPt.y)) {
              showToast('苔藓只附着在木石向阳顶面');
            } else {
              session.playMossStrokes++;
              session.playMossTended = true;
              recordPlayCare('plant');
            }
          } else {
            const stock = cuttingsBasket[plantChoice] || 0;
            if (stock <= 0) {
              showToast('当前品种插条为 0！先切到「修剪」剪几枝成熟母株即可繁殖');
              return;
            }
            const ok =
              plantChoice === 'fern_vine'
                ? eco.plantVineAt(wPt.x, wPt.y)
                : eco.plantAt(wPt.x, wPt.y, plantChoice);
            if (!ok) {
              showToast(
                eco.lastPlantRejectReason ||
                  (plantChoice === 'fern_vine'
                    ? '请点击沉木底缘或岩壁下方悬垂定植'
                    : '请点击水面以下河沙处种草')
              );
            } else {
              const used = consumeCuttingForPlant(cuttingsBasket, plantChoice);
              if (used.ok) {
                cuttingsBasket = used.nextBasket;
                plantedFromCuttingsCount += 1;
                recordPlayCare('plant');
                const propRating = evaluatePrunePropagation({
                  prunedCount: eco.prunedCount,
                  plantedFromCuttings: plantedFromCuttingsCount,
                  floraAgeDays: eco.floraAgeDays,
                  pruneVitality: eco.pruneVitality,
                  stemCount: eco.stems.length,
                });
                session.careMomentumState.lastPruneGrade = propRating.grade;
                const capText =
                  plantChoice === 'fern_vine'
                    ? `${eco.vines.length}/8 藤`
                    : `${eco.stems.length}/18 丛`;
                showToast(`🌱 扦插成功（${capText} · 余 ${cuttingsBasket[plantChoice] || 0}）· [${propRating.label}]`);
                persistPlaySlot(activeSaveSlot, true);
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

  const hasBlockingModalOpen = () =>
    session.wondersModalOpen ||
    session.ccModalOpen ||
    session.worldMenuOpen ||
    session.audioModalOpen ||
    session.eqModalOpen ||
    session.supplyModalOpen ||
    session.backwallModalOpen ||
    Boolean(session.postcardDataUrl);

  mountEl.addEventListener(
    'wheel',
    (ev: WheelEvent) => {
      if (genesis.phase !== 'play' || hasBlockingModalOpen()) return;
      const rect = mountEl.getBoundingClientRect();
      const fx = ev.clientX - rect.left;
      const fy = ev.clientY - rect.top;
      if (renderer.isInsideTank(fx, fy)) {
        ev.preventDefault();
        if (isDashboardEcoLensMode(session.ecoLensMode)) {
          exitEcoDashboardIfOpen(false);
          renderHud();
        }
        renderer.zoomByFactor(ev.deltaY < 0 ? 1.12 : 0.9, fx, fy);
      }
    },
    { passive: false }
  );

  window.addEventListener('resize', () => {
    syncPureLandscapeLayout(true);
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
    } else {
      void syncGoldenFrogWishUnlock();
    }
  });
  void syncGoldenFrogWishUnlock();

  // Safari macOS/iOS recovery: app-switching often fires focus/pageshow without visibilitychange
  // or leaves AudioContext in 'interrupted' until the next user gesture.
  const recoverSafariAudio = () => {
    if (audio.isStarted()) {
      audio.resumeIfNeeded();
    }
  };
  window.addEventListener('focus', recoverSafariAudio);
  window.addEventListener('pageshow', recoverSafariAudio);
  document.addEventListener('pointerdown', recoverSafariAudio, { capture: true, passive: true });
  document.addEventListener('touchstart', recoverSafariAudio, { capture: true, passive: true });
  document.addEventListener('click', recoverSafariAudio, { capture: true, passive: true });
  document.addEventListener('keydown', recoverSafariAudio, { capture: true, passive: true });

  platformBridge.setBeforeSocialHook(() => {
    showToast('正在准备保存到相册...');
  });

  const mountIntroCurtain = () => {
    const curtain = mkEl('div', 'intro-curtain', undefined, 'intro-curtain');
    const enterBtn = mkEl('button', 'intro-enter-btn', undefined, 'btn-intro-enter');
    const titleSpan = mkEl('span', 'intro-enter-title', t('app.title'));
    const subSpan = mkEl('span', 'intro-enter-sub', t('intro.enterSub'));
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
    const verTag = mkEl('div', undefined, formatAppVersionLabel(), 'app-version-tag');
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

  onLocaleChange(() => renderHud());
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
        eco.lighting = session.step7TrialLight ?? (snap.lightDimmed ? 'dusk' : 'day');
        if (snap.day >= 4.5 && Math.random() < dtSec * 1.4 && eco.stems.length > 0 && eco.bubbles.length < 48) {
          const st = eco.stems[Math.floor(Math.random() * eco.stems.length)];
          eco.bubbles.push({
            x: st.x + (Math.random() - 0.5) * 4,
            y: Math.max(eco.waterY + 10, st.baseY - st.segments * st.segLen * 0.8),
            vy: 12 + Math.random() * 6,
            phase: Math.random() * 6.28,
            bright: true,
          });
        }

        const curAct = getStep7EvolutionAct(snap.day, snap.isCycled).act;
        if (curAct !== session.step7LastRenderedAct) {
          session.step7LastRenderedAct = curAct;
          renderHud();
        }

        cyclingHudAccum += dtSec;
        if (cyclingHudAccum >= 0.12) {
          cyclingHudAccum = 0;
          updateCyclingTelemetryDom(snap);
        }
        if (snap.isCycled && snap.day >= 11 && !lastTimelapseDoneRendered) {
          lastTimelapseDoneRendered = true;
          audio.playGenesisComplete();
          showToast('✨ 第 14 日 · 生态闭环落成，现在可以亲手请入主角或开启造物主纪元');
          renderHud();
        }
      }
      const revMetrics = genesis.getRevealMetrics();
      renderer.setGenesisOverlay({
        waterFillLevel: genesis.stepIndex < 5 ? 0 : genesis.waterFillLevel,
        activeFlowing:
          genesis.isFillingWater || (genesis.stepIndex === 5 && genesis.waterFillLevel >= 0.08) || genesis.stepIndex >= 6,
        isFillingWater: genesis.isFillingWater,
        waterfallPreview: false,
        particles: genesis.particles,
        veilAlpha: 0,
        showLid: genesis.recipe.enclosure === 'semi_closed',
        lidOpenPct: genesis.recipe.lidOpenPct,
        hardscapeDropOffsetY: genesis.stepIndex === 4 ? revMetrics.hardscapeDropOffsetY : 0,
        farDropY: genesis.stepIndex === 4 ? revMetrics.farDropY : 0,
        midBackDropY: genesis.stepIndex === 4 ? revMetrics.midBackDropY : 0,
        frontDropY: genesis.stepIndex === 4 ? revMetrics.frontDropY : 0,
        hardscapeShakeY: genesis.stepIndex === 4 ? revMetrics.hardscapeShakeY : 0,
        substrateRevealAlpha: genesis.stepIndex === 3 ? revMetrics.substrateAlpha : 1,
      });
      renderer.updateCamera(dtSec);
    } else {
      renderer.updateCamera(dtSec);
    }

    if (genesis.phase === 'play') {
      session.signatureActionState = stepSignatureActions(session.signatureActionState, eco.elapsed);
      renderer.setSignatureActionState(session.signatureActionState);
      const csRes = stepCutsceneDirector(session.cutsceneState, dtSec);
      session.cutsceneState = csRes.nextState;
      if (csRes.emittedReaction) {
        eco.applyForestReaction(csRes.emittedReaction);
      }
      renderer.setActiveCutscene(session.cutsceneState.active);
      if (session.cutsceneState.active) {
        if (activeCutsceneDomId !== session.cutsceneState.active.id) {
          clearCutsceneSubtitleDom();
          hideToastAndImpact();
          dismissOfflineNoteStrip();
          const subEl = createCinemaSubtitleOverlay(session.cutsceneState.active, () => {
            skipCurrentCutsceneIfAny();
          });
          if (subEl) {
            subEl.style.pointerEvents = 'auto';
            positionNotificationPill(subEl);
            stageShell.appendChild(subEl);
            activeCutsceneSubtitleEl = subEl;
            activeCutsceneDomId = session.cutsceneState.active.id;
          }
        } else {
          updateCinemaSubtitleOpacity(activeCutsceneSubtitleEl, session.cutsceneState.active);
        }
      } else {
        clearCutsceneSubtitleDom();
      }
      if (csRes.finishedKind === 'offline_timelapse' && session.pendingOfflineReportForNote) {
        showOfflineNoteStrip(session.pendingOfflineReportForNote);
        session.pendingOfflineReportForNote = null;
      }
    }

    const shelterPaused = genesis.phase === 'play' && session.ecoLensMode === 'shelter';
    if (!shelterPaused) {
      eco.step(dtSec);
    }
    if (genesis.phase === 'play' && !shelterPaused && eco.eatenFeedEvents.length > 0) {
      const fedList = eco.eatenFeedEvents.splice(0, eco.eatenFeedEvents.length);
      const countsNow = getSpeciesCountsMap();
      for (let i = 0; i < fedList.length; i++) {
        const sp = fedList[i].species;
        session.speciesEcoState = feedSpeciesSatiety(
          session.speciesEcoState,
          sp,
          fedList[i].foodType,
          countsNow[sp] ?? 1
        );
        eco.speciesSatiety[sp] = getSpeciesSatiety(session.speciesEcoState, sp);
      }
    }
    renderer.render();
    if (promoDirector) promoDirector.onFrame(dtSec);

    if (genesis.phase === 'play' && !shelterPaused) {
      simDay += dtSec / 180;
      if (eco.isMisting) {
        const prevHold = mistHoldSec;
        mistHoldSec += dtSec;
        if (prevHold < 1.5 && mistHoldSec >= 1.5) {
          handleMicroEventToolAction('mist', 'mist');
        }
      } else {
        mistHoldSec = 0;
      }
      if (eco.isFanning) {
        const prevHold = fanHoldSec;
        fanHoldSec += dtSec;
        if (prevHold < 1.5 && fanHoldSec >= 1.5) {
          handleMicroEventToolAction('fan', 'fan');
        }
      } else {
        fanHoldSec = 0;
      }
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
        if (lightingAuto) {
          const autoPreset = resolveGameDayLightingPreset(simDay);
          if (autoPreset !== lighting) {
            lighting = autoPreset;
            eco.lighting = lighting;
            eqController.setLightPct(lighting === 'night' ? 8 : lighting === 'dusk' ? 40 : 75);
            renderHud();
          }
        }
        const chemNow = computeRecipeChemistrySummary(world.recipe);
        const wMod = getWeatherModifier(currentWeather);
        eco.lidOpenPct = eqController.getState().lidOpenPct;
        const eqEnv = eqController.step(
          {
            tempC: waterTempC,
            humidityPct: eco.humidityPct,
            nh3: eco.ammoniaLevel,
            nitrite: eco.nitriteLevel,
            no3: Math.round(session.statefulNo3),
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
          const diurnalHumDelta =
            lighting === 'night' ? 0.03 * evalDt : lighting === 'day' ? -0.02 * evalDt : 0;
          const rawHumDelta =
            wMod.humidityDelta * 0.04 + (eqEnv.nextState.humidityPct - eco.humidityPct) * 0.15 + diurnalHumDelta;
          const adjHumDelta = rawHumDelta < 0 ? rawHumDelta * wallEco.humidityEvapMultiplier : rawHumDelta;
          eco.humidityPct = Math.max(35, Math.min(99, eco.humidityPct + adjHumDelta));
        }

        const isNightNow = lighting === 'night' || eco.lightBlend > 1.4;
        const evStep = stepMicroEvents(
          session.microEventState,
          {
            simDay,
            isProtected: session.carryingState.protected,
            isOverloaded: session.carryingState.overloaded,
            isNight: isNightNow,
            hasDriftwood: world.recipe.hardscape === 'azalea_wood',
            pureObserve: session.pureObserve,
          },
          evalDt
        );
        session.microEventState = evStep.nextState;
        if (evStep.justStarted) {
          showToast(`🌦 偶发微意外：${evStep.justStarted.title}（${evStep.justStarted.actionLabel}）`, { ambient: true });
          renderHud();
        } else if (evStep.justExpired) {
          renderHud();
        }
        const diurnalTempDelta = lighting === 'day' ? 0.4 : lighting === 'night' ? -0.6 : 0;
        const effTempC = waterTempC + evStep.effects.tempDeltaC + diurnalTempDelta;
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

        // Species ecological roles & satiety loop
        const speciesCountsNow = getSpeciesCountsMap();
        if (eco.eatenFeedEvents.length > 0) {
          const fedList = eco.eatenFeedEvents.splice(0, eco.eatenFeedEvents.length);
          for (let i = 0; i < fedList.length; i++) {
            const sp = fedList[i].species;
            session.speciesEcoState = feedSpeciesSatiety(
              session.speciesEcoState,
              sp,
              fedList[i].foodType,
              speciesCountsNow[sp] ?? 1
            );
          }
        }
        const ecoStep = stepSpeciesEcology(
          session.speciesEcoState,
          {
            counts: speciesCountsNow,
            algaePct: eco.getAverageAlgaeAndFog().algaePct,
            greenWater: microCrises.greenWater,
            decayingPellets: eco.getDecayingPelletCount(),
            woodBiofilm: eco.woodBiofilm,
            dryLeafCount: eco.dryLeaves.length,
            sanctuaryLock,
            graceProtected: session.carryingState.protected,
          },
          evalDt
        );
        session.speciesEcoState = ecoStep.nextState;
        eco.frogFloraBonus = ecoStep.roles.frogFloraBonus;
        for (const spKey of Object.keys(speciesCountsNow)) {
          eco.speciesSpeedMult[spKey] = getSpeciesSpeedMultiplier(session.speciesEcoState, spKey);
          eco.speciesSatiety[spKey] = getSpeciesSatiety(session.speciesEcoState, spKey);
        }
        if (ecoStep.starvedSpeciesId) {
          const starvCas = eco.applySpeciesStarvationCasualty(ecoStep.starvedSpeciesId);
          showToast(ecoStep.statusNote || starvCas?.message || '🍃 有生灵因长期未获投喂回归自然');
        }

        const decayingNh3Delta =
          eco.getDecayingPelletCount() * 0.0022 * ecoStep.roles.crabDecayNh3Multiplier * evalDt;
        const dissolvedNo3 = eco.dissolvedPelletCount * 1.8;
        eco.dissolvedPelletCount = 0;

        const mossCovNow = Math.max(genesis.getMossCoverage(), Math.min(1, session.playMossStrokes / 16));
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
        const faunaSplit = splitFaunaLoadByCounts(speciesCountsNow);
        const lightFactor = lighting === 'night' ? 0.05 : lighting === 'dusk' ? 0.45 : 1.0;
        stepWallFloraGrowth(wallPlants, eco.humidityPct, lightFactor, wallEco.wallGrowthMultiplier, evalDt);
        const anaerobicRatio = chemNow.thinDrainageCount / 16;
        const capRes = stepCarryingCapacity(
          session.carryingState,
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
            tetraDoBonusPerSec: ecoStep.roles.tetraDoBonusPerSec,
            gobyAnaerobicOffset: ecoStep.roles.gobyAnaerobicClearRate,
          },
          evalDt
        );
        session.carryingState = capRes.nextState;
        const nh3Cap = session.carryingState.protected
          ? Math.min(Math.max(eco.ammoniaLevel, PROTECTED_AMMONIA_CAP), MAX_AMMONIA_MGL)
          : MAX_AMMONIA_MGL;
        eco.setWaterChemistry(
          Math.max(0, Math.min(nh3Cap, eco.ammoniaLevel + capRes.nh3Delta + decayingNh3Delta)),
          eco.nitriteLevel,
          session.carryingState.dissolvedO2
        );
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

        session.statefulNo3 = Math.min(
          80,
          stepNitrateBalance(session.statefulNo3, {
            bioloadU: faunaSplit.totalLoad,
            floraBiomassU: floraU + wallEco.wallFloraBiomassU,
            pruneVitality: eco.pruneVitality,
            detritusNo3PerSec: Math.max(0, capRes.no3Delta) / Math.max(0.1, evalDt),
            greenWater: microCrises.greenWater,
            dtSec: evalDt,
          }) + dissolvedNo3
        );
        const effNo3 = Math.max(2, Math.round(session.statefulNo3));
        eco.nitrateLevel = effNo3;
        const careSummary = getCareMomentumSummary(session.careMomentumState, simDay);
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
          tetraCount: eco.tetras.length,
          frogCount: eco.frogs.filter((f) => f.species === 'cobalt').length,
          rotalaCount: eco.stems.filter((p) => p.species === 'rotala').length,
          floatingPlantCover: microCrises.duckweedCover,
          woodBiofilm: eco.woodBiofilm,
          currentCrises: microCrises,
          sanctuaryLock,
          tanninLevel: eco.waterTannin,
          mossCoverage: mossCovNow,
          sweetSpotStreakDays: session.sweetSpotStreakDays,
          unlockedMutations: mutationsUnlocked,
          hasCareMomentum: careSummary.hasMomentum,
          shrimpEff: ecoStep.roles.shrimpEff,
          snailEff: ecoStep.roles.snailEff,
          gobyEff: ecoStep.roles.gobyEff,
          crabEff: ecoStep.roles.crabEff,
          newtEff: ecoStep.roles.newtEff,
        });
        const rareAq = renderer.getRareAquaticPositions();
        const otoBonusClear = rareAq.oto ? 0.00012 * evalDt : 0;
        const snailWallClear = ecoStep.roles.snailEff * 0.00028 * evalDt;
        const totalWallAlgaeClear =
          (ecoStep.roles.gobyAlgaeClearRate + ecoStep.roles.limpetAlgaeClearRate) * 0.06 * evalDt +
          snailWallClear +
          otoBonusClear;
        if (totalWallAlgaeClear > 0) {
          for (let r = 23; r <= 32; r++) {
            for (let c = 0; c < 64; c++) {
              const idx = r * 64 + c;
              if (eco.glassAlgae[idx] > 0) {
                eco.glassAlgae[idx] = Math.max(0, eco.glassAlgae[idx] - totalWallAlgaeClear);
              }
            }
          }
        }
        if (rareAq.amano && microRes.nextCrises.greenWater > 0) {
          microRes.nextCrises.greenWater = Math.max(0, microRes.nextCrises.greenWater - 0.0004 * evalDt);
        }
        if (rareAq.oto && !heroBios.some((b) => b.species === 'otocinclus')) {
          heroBios = ([
            {
              uid: `otocinclus_f0_${Math.round(simDay * 10)}`,
              species: 'otocinclus',
              name: '青吸',
              gen: 0,
              bornDay: Math.max(1, Math.round(simDay)),
              events: [`D${Math.max(1, Math.round(simDay))} 稀客驻缸：受清澈草景吸引入驻，协助啃食缸壁微藻`],
              seenByUser: false,
            },
          ] as HeroRecord[])
            .concat(heroBios)
            .slice(0, 24);
        }
        if (rareAq.amano && !heroBios.some((b) => b.species === 'amano_shrimp')) {
          heroBios = ([
            {
              uid: `amano_shrimp_f0_${Math.round(simDay * 10)}`,
              species: 'amano_shrimp',
              name: '大和',
              gen: 0,
              bornDay: Math.max(1, Math.round(simDay)),
              events: [`D${Math.max(1, Math.round(simDay))} 稀客驻缸：巡游水草丛协助压制绿水与残饵`],
              seenByUser: false,
            },
          ] as HeroRecord[])
            .concat(heroBios)
            .slice(0, 24);
        }
        microCrises = microRes.nextCrises;
        lastSweetSpotScore = microRes.sweetSpotScore;
        latestMicroWarnings = microRes.warnings;
        if (lastSweetSpotScore >= 82) {
          session.sweetSpotStreakDays += evalDt / 180;
        } else {
          session.sweetSpotStreakDays = Math.max(0, session.sweetSpotStreakDays - evalDt / 90);
        }
        if (microCrises.whiteMold >= 0.35 || microCrises.greenWater >= 0.35 || microCrises.planaria >= 0.3) {
          session.hadSevereCrisis = true;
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
                  : m === 'snail_ivory'
                    ? 'mystery_snail'
                    : m === 'frog_starlight'
                      ? 'cobalt_dart'
                      : m === 'tetra_neon_glow'
                        ? 'tetra'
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
        if (session.ecoLensMode !== 'off') {
          const liveSnap = buildEcoLensSnapshot();
          renderer.setEcoLens(session.ecoLensMode, liveSnap);
          if (isDashboardEcoLensMode(session.ecoLensMode)) {
            const existingDash = document.getElementById('eco-pro-dashboard');
            if (existingDash && existingDash.parentElement) {
              const freshDash = createEcoDashboardPanel(liveSnap, session.ecoLensMode, {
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
          showToast(`⚠️ ${latestMicroWarnings[0]}`, { ambient: true });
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
            hasCareMomentum: careSummary.hasMomentum,
          },
          evalDt,
          simDay
        );
        lifecycleState = lcRes.nextState;
        if (lcRes.nh3Delta > 0) {
          const lcNh3Cap = session.carryingState.protected
            ? Math.min(Math.max(eco.ammoniaLevel, PROTECTED_AMMONIA_CAP), MAX_AMMONIA_MGL)
            : MAX_AMMONIA_MGL;
          eco.setWaterChemistry(
            Math.min(lcNh3Cap, eco.ammoniaLevel + lcRes.nh3Delta),
            eco.nitriteLevel,
            eco.dissolvedO2
          );
        }
        for (const ve of lcRes.visitorEvents) {
          const isDeparture =
            ve.indexOf('隐入') !== -1 ||
            ve.indexOf('离去') !== -1 ||
            ve.indexOf('飞离') !== -1;
          if (isDeparture) {
            showToast(`🍃 ${ve}`, { ambient: true });
            continue;
          }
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
          const hasCobaltInTank = eco.frogs.some((f) => f.species === 'cobalt');
          const hasGoldenInTank = eco.frogs.some((f) => f.species === 'golden');
          const latestBySp = (sp: string): HeroRecord | undefined => {
            let best: HeroRecord | undefined;
            for (let i = 0; i < heroBios.length; i++) {
              if (heroBios[i].species === sp && (!best || heroBios[i].gen > best.gen)) {
                best = heroBios[i];
              }
            }
            return best;
          };
          const frogGenReady = (rec: HeroRecord | undefined): boolean => {
            if (!rec || !canBreedNextGeneration(rec)) return false;
            const reqGap = rec.gen === 0 ? 10 : rec.gen === 1 ? 16 : 22;
            return simDay - rec.bornDay >= reqGap;
          };
          const rawCobaltParent = hasCobaltInTank ? latestBySp('cobalt_dart') : undefined;
          const rawGoldenParent = hasGoldenInTank ? latestBySp('golden_dart') : undefined;
          const cobaltParent = frogGenReady(rawCobaltParent) ? rawCobaltParent : undefined;
          const goldenParent = frogGenReady(rawGoldenParent) ? rawGoldenParent : undefined;
          let parentBio: HeroRecord | undefined;
          if (cobaltParent && goldenParent) {
            parentBio =
              goldenParent.gen < cobaltParent.gen
                ? goldenParent
                : cobaltParent.gen < goldenParent.gen
                  ? cobaltParent
                  : Math.floor(simDay) % 2 === 0
                    ? cobaltParent
                    : goldenParent;
          } else {
            parentBio = cobaltParent ?? goldenParent;
          }
          if (parentBio) {
            const mutForChild =
              parentBio.species === 'cobalt_dart'
                ? mutationsUnlocked.find((m) => m === 'frog_starlight')
                : undefined;
            const child = breedNextGeneration(parentBio, simDay, mutForChild);
            heroBios = [child].concat(heroBios).slice(0, 24);
            eco.spawnOffspringVisual(child.species, child.gen);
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
          } else {
            showToast('🐸 凤梨积水杯中有幼蛙成功上岸，现有血脉已达 F3 稳态', { ambient: true });
          }
        }

        const shrimpRes = stepShrimpBerriedBreeding(session.careMomentumState, {
          simDay,
          shrimpCount: eco.shrimps.length,
          hasCareMomentum: careSummary.hasMomentum,
          sweetSpotScore: lastSweetSpotScore,
          nh3: eco.ammoniaLevel,
          no3: effNo3,
          capacityHeadroom: Math.max(0, session.carryingState.carryingCapacity - faunaSplit.totalLoad),
        });
        session.careMomentumState = shrimpRes.nextState;
        eco.syncBerriedShrimps(shrimpRes.berriedTargetCount);
        if (shrimpRes.hatchedCount > 0 && eco.spawnBabyShrimp(SHRIMP_BREED_CAP) && shrimpRes.eventMessage) {
          let latestShrimp: HeroRecord | undefined;
          for (let i = 0; i < heroBios.length; i++) {
            const b = heroBios[i];
            if ((b.species === 'cherry_shrimp' || b.species === 'shrimp') && (!latestShrimp || b.gen > latestShrimp.gen)) {
              latestShrimp = b;
            }
          }
          const shrimpReqGap = latestShrimp ? (latestShrimp.gen === 0 ? 10 : latestShrimp.gen === 1 ? 16 : 22) : 10;
          if (latestShrimp && canBreedNextGeneration(latestShrimp) && simDay - latestShrimp.bornDay >= shrimpReqGap) {
            const shrimpMut =
              mutationsUnlocked.find((m) => (m === 'shrimp_snow' || m === 'shrimp_goldback') && m !== latestShrimp.mutationTag) ??
              mutationsUnlocked.find((m) => m === 'shrimp_goldback' || m === 'shrimp_snow');
            const shrimpChild = breedNextGeneration(latestShrimp, simDay, shrimpMut);
            heroBios = [shrimpChild].concat(heroBios).slice(0, 24);
            eco.grantBreathingHalo('cherry_shrimp');
          }
          showToast(`🦐 ${shrimpRes.eventMessage}`, { ambient: true });
        }

        if (
          careSummary.hasMomentum &&
          lastSweetSpotScore >= 84 &&
          !session.carryingState.overloaded &&
          !session.carryingState.protected &&
          heroBios.length > 0
        ) {
          const breedCandidates: Array<{
            countKey: string;
            bioSp: 'tetra' | 'mystery_snail' | 'glow_limpet' | 'stiphodon_goby' | 'vampire_crab' | 'fire_newt' | 'day_gecko' | 'tree_snail';
            mutId?: string;
            precursorMsg: string;
          }> = [
            {
              countKey: 'tetra',
              bioSp: 'tetra',
              mutId: 'tetra_neon_glow',
              precursorMsg: '✨ 霓虹灯鱼在密草丛中轻盈追尾，留下细碎的银白卵雾',
            },
            {
              countKey: 'snail',
              bioSp: 'mystery_snail',
              mutId: 'snail_ivory',
              precursorMsg: '🐚 神秘螺在水面以上的湿润岩壁挂出了一团粉白螺卵',
            },
            {
              countKey: 'glow_limpet',
              bioSp: 'glow_limpet',
              precursorMsg: '🐚 荧光笠螺在沉木水下贴出几颗微光透明卵点',
            },
            {
              countKey: 'stiphodon_goby',
              bioSp: 'stiphodon_goby',
              precursorMsg: '🐟 枝牙虾虎泛起霓虹金属蓝求偶发色，在石缝边轻跳护卵',
            },
            {
              countKey: 'vampire_crab',
              bioSp: 'vampire_crab',
              precursorMsg: '🦀 吸血鬼小泽蟹在湿润苔岸边静卧抱卵守护',
            },
            {
              countKey: 'fire_newt',
              bioSp: 'fire_newt',
              precursorMsg: '🦎 东方蝾螈在水草叶尖包起了晶莹的小水珠卵',
            },
            {
              countKey: 'day_gecko',
              bioSp: 'day_gecko',
              precursorMsg: '🦎 霓虹蓝尾日行守宫在背板高处隐蔽岩缝产下了 2 枚白色小钙壳卵',
            },
            {
              countKey: 'tree_snail',
              bioSp: 'tree_snail',
              precursorMsg: '🐌 雨林糖果树蜗在湿润苔藓缝里产下了一小簇半透明珍珠微卵',
            },
          ];

          // 1. Check if any active breeding precursor has matured and is ready to hatch
          for (let pi = eco.breedingPrecursors.length - 1; pi >= 0; pi--) {
            const prec = eco.breedingPrecursors[pi];
            if (simDay - prec.startedDay < prec.durationDays) continue;
            eco.breedingPrecursors.splice(pi, 1);
            const cand = breedCandidates.find((c) => c.bioSp === prec.species);
            if (!cand) continue;
            let parentRec: HeroRecord | undefined;
            for (let bi = 0; bi < heroBios.length; bi++) {
              if (heroBios[bi].species === cand.bioSp && (!parentRec || heroBios[bi].gen > parentRec.gen)) {
                parentRec = heroBios[bi];
              }
            }
            if (!parentRec || !canBreedNextGeneration(parentRec)) continue;
            const mutTag = cand.mutId && mutationsUnlocked.indexOf(cand.mutId) !== -1 ? cand.mutId : undefined;
            const nextGenChild = breedNextGeneration(parentRec, simDay, mutTag);
            heroBios = [nextGenChild].concat(heroBios).slice(0, 24);
            eco.spawnOffspringVisual(nextGenChild.species, nextGenChild.gen);
            eco.grantBreathingHalo(nextGenChild.species);
            showToast(`✨ 孵化新生：${nextGenChild.name} (第${nextGenChild.gen + 1}代) 在微境中破卵成长`, { ambient: true });
          }

          // 2. Otherwise start a new breeding precursor when a paired species (>= 2) is ready
          const steadySpSet = new Set<string>(breedCandidates.map((c) => c.bioSp));
          let lastSteadyBornDay = -99;
          for (let bi = 0; bi < heroBios.length; bi++) {
            const b = heroBios[bi];
            if (b.gen > 0 && steadySpSet.has(b.species) && b.bornDay > lastSteadyBornDay) {
              lastSteadyBornDay = b.bornDay;
            }
          }
          let pickedParent: HeroRecord | null = null;
          let pickedCand: (typeof breedCandidates)[number] | null = null;
          if (eco.breedingPrecursors.length === 0 && simDay - lastSteadyBornDay >= 2.5) {
            for (let ci = 0; ci < breedCandidates.length; ci++) {
              const cand = breedCandidates[ci];
              // Realistic pair requirement: at least 2 individuals in the tank to breed
              if ((speciesCountsNow[cand.countKey] ?? 0) < 2) continue;
              let latest: HeroRecord | undefined;
              for (let bi = 0; bi < heroBios.length; bi++) {
                if (heroBios[bi].species === cand.bioSp && (!latest || heroBios[bi].gen > latest.gen)) {
                  latest = heroBios[bi];
                }
              }
              const reqGap = latest ? (latest.gen === 0 ? 10 : latest.gen === 1 ? 16 : 20) : 10;
              if (!latest || !canBreedNextGeneration(latest) || simDay - latest.bornDay < reqGap) continue;
              if (!pickedParent || latest.gen < pickedParent.gen) {
                pickedParent = latest;
                pickedCand = cand;
              }
            }
          }
          if (pickedParent && pickedCand) {
            const started = eco.startBreedingPrecursor(pickedCand.bioSp, simDay, pickedParent.gen + 1);
            if (started) {
              eco.grantBreathingHalo(pickedCand.bioSp);
              showToast(pickedCand.precursorMsg, { ambient: true });
            }
          }
        }

        if (eco.pendingLineageRetirements.length > 0) {
          const retiredList = eco.pendingLineageRetirements.splice(0, eco.pendingLineageRetirements.length);
          for (let ri = 0; ri < retiredList.length; ri++) {
            const spName = translateSpeciesName(retiredList[ri].species);
            showToast(`🌿 新一代${spName}已长成独当一面，老亲代功成身退、归隐林深，血脉继续传承`, { ambient: true });
          }
          renderHud();
        }

        const hlRes = stepRareHighlights(
          session.careMomentumState,
          {
            simDay,
            hasCareMomentum: careSummary.hasMomentum,
            sweetSpotScore: lastSweetSpotScore,
            isNight: isNightNow,
            humidityPct: eco.humidityPct,
            doMgL: eco.dissolvedO2,
            shrimpCount: eco.shrimps.length,
            berriedCount: session.careMomentumState.shrimpBerriedCount,
            frogCount: eco.frogs.length,
            pureObserve: session.pureObserve,
          },
          evalDt
        );
        session.careMomentumState = hlRes.nextState;
        if (hlRes.justStarted) {
          eco.applyHighlightVisualPulse(hlRes.justStarted.id);
          highlightPulseAccum = 0;
          showToast(`${hlRes.justStarted.badge} ${hlRes.justStarted.title}：${hlRes.justStarted.subtitle}`, { ambient: true });
          renderHud();
        } else if (hlRes.justEnded) {
          highlightPulseAccum = 0;
          renderHud();
        } else if (session.careMomentumState.activeHighlight) {
          highlightPulseAccum += evalDt;
          if (highlightPulseAccum >= 3.8) {
            highlightPulseAccum = 0;
            eco.applyHighlightVisualPulse(session.careMomentumState.activeHighlight.id);
          }
        }

        const dayInt = Math.max(1, Math.floor(simDay));
        if (dayInt > lastChronicleDay) {
          lastChronicleDay = dayInt;
          dismissedWishIds.clear();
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
        const prevDramaId = session.microDramaState.active ? session.microDramaState.active.id : null;
        session.microDramaState = stepMicroDrama(
          session.microDramaState,
          {
            presentSpecies: collectPresentSpecies(),
            isNight: lighting === 'night' || eco.lightBlend > 1.4,
            humidityPct: eco.humidityPct,
            hasOrchid,
            flowIntensity: eco.flowIntensity,
          },
          evalDt
        );
        if (session.microDramaState.active && session.microDramaState.active.id === 'frog_chorus_duet' && prevDramaId !== 'frog_chorus_duet') {
          audio.playFrogChorusSerenade();
        }

        const liveSatVals = Object.values(session.speciesEcoState.satietyBySpecies);
        const liveMinSat = liveSatVals.length > 0 ? Math.min(...liveSatVals) : 80;
        const activeHl = session.careMomentumState.activeHighlight;
        const liveHighlightOn = Boolean(activeHl);
        eco.setVisualEcoMood(session.speciesEcoState.satietyBySpecies.tetra ?? liveMinSat, liveHighlightOn);
        renderer.setPhase4Overlay({
          glassFrog: lifecycleState.glassFrog,
          tadpoleCount: lifecycleState.bromeliadTadpoles.length,
          unlockedMutations: mutationsUnlocked,
          planariaLevel: microCrises.planaria,
          weather: currentWeather,
          activeDrama: session.microDramaState.active,
          babyFrogletCount: countBabyFroglets(),
          minSatiety: liveMinSat,
          ecoHighlightActive: liveHighlightOn,
          activeHighlightId: activeHl ? activeHl.id : null,
          highlightProgress: activeHl ? Math.min(1, activeHl.elapsedSec / Math.max(1, activeHl.durationSec)) : 0,
        });

        session.playElapsedSec += evalDt;
        if (wRes.newlyUnlocked.length > 0) {
          const gate = pickDailyWonderUnlock({
            candidates: wRes.newlyUnlocked,
            simDay,
            lastUnlockedSimDay: session.lastWonderUnlockDay,
            playElapsedSec: session.playElapsedSec,
          });
          if (gate.picked) {
            const picked = gate.picked;
            wondersUnlocked = wondersUnlocked.indexOf(picked.id) === -1 ? wondersUnlocked.concat([picked.id]) : wondersUnlocked;
            session.lastWonderUnlockDay = dayInt;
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
              session.unseenWondersCount += 1;
              showToast(`✨ 博物志新收录：${picked.title} (${wondersUnlocked.length}/18)`, { ambient: true });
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
          ssChip.textContent = plain.needsCareHint ? t('comfort.warn') : t('comfort.ok', { score: lastSweetSpotScore });
        }
        if (sleepCountdownEl) {
          const remSec = audio.getSleepTimerRemainingSec();
          sleepCountdownEl.textContent = remSec > 0 ? `剩余 ${formatRemainingTime(remSec)}` : '未开启';
        }
        syncFeedHungryDot();
      }
    }

    requestAnimationFrame(tick);
  };

  let promoDirector: { onFrame: (dtSec: number) => void } | null = null;
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('pv') === '1') {
    import('./dev/PromoDirector').then(({ PromoDirector }) => {
      promoDirector = new PromoDirector({
        getPixelCanvas: () => renderer.getPixelCanvas(),
        getGenesis: () => genesis,
        getEco: () => eco,
        getAudio: () => audio,
        setLighting: (preset) => {
          lightingAuto = false;
          lighting = preset;
          eco.lighting = preset;
          eco.lightBlend = preset === 'night' ? 2 : preset === 'dusk' ? 1 : 0;
        },
        rebakeWorld: (preserveMoss = false) => {
          rebakeGenesisWorld(preserveMoss);
        },
        enterShowcasePlay: () => {
          showcaseAwaitingEntry = false;
          genesis.phase = 'play';
          audio.setShowcaseMusic(false);
          renderer.setGenesisOverlay(null);
          world = bakeWorld(genesis.recipe, 'complete', 1, 1);
          eco = new EcosystemEngine(world.sandProfile, world.surfaceTopMask, createEcoCallbacks(), {
            recipe: genesis.recipe,
            emptyFlora: true,
            emptyFauna: true,
          });
          renderer.setWorldAndEco(world, eco);
        },
        resetToStep: (step) => {
          showcaseAwaitingEntry = false;
          genesis.phase = 'genesis';
          genesis.stepIndex = step;
          audio.setShowcaseMusic(false);
          const stage = genesis.getBuildStage();
          world = bakeWorld(genesis.recipe, stage, genesis.drainageFill, genesis.substrateFill);
          eco = new EcosystemEngine(world.sandProfile, world.surfaceTopMask, createEcoCallbacks(), {
            recipe: genesis.recipe,
            emptyFlora: true,
            emptyFauna: true,
          });
          renderer.setWorldAndEco(world, eco);
        },
        setUiHidden: (hidden) => {
          hudRoot.style.display = hidden ? 'none' : '';
        },
        enablePromoMutations: () => {
          if (mutationsUnlocked.indexOf('tetra_neon_glow') === -1) {
            mutationsUnlocked.push('tetra_neon_glow');
          }
        },
        getWaterfallX: () => world.waterfallX,
      });
    });
  }
  requestAnimationFrame(tick);
}

bootstrap();
