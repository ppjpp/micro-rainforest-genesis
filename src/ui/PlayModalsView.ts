import type { AudioEngine, AudioTrackName } from '../audio/AudioEngine';
import type { PlaySessionState } from '../app/SessionState';
import { platformBridge } from '../bridge/PlatformBridge';
import { formatAppVersionLabel } from '../data/AppVersion';
import { FLORA_GUIDE_CATALOG, PLANTABLE_CUTTING_SPECIES } from '../data/CuttingsMarket';
import {
  getWeatherModifier,
  type DailyChronicleEntry,
  type RainforestWeather,
} from '../data/DailyChronicle';
import {
  createStarterHeroBios,
  formatMutationStory,
  getHeroMoodPriority,
  markHeroInteracted,
  normalizeHeroSpeciesId,
  translateMutationTag,
  translateSpeciesName,
  type HeroLiveStatus,
  type HeroRecord,
} from '../data/HeroBiographies';
import { WONDERS_CATALOG } from '../data/WondersCatalog';
import {
  FAUNA_LOAD_WEIGHTS,
  applySanctuaryModeSwitch,
  canIntroduceFauna,
  splitFaunaLoad,
} from '../engine/CarryingCapacity';
import { resetSpeciesSatietyOnIntroduce } from '../engine/SpeciesEcology';
import type {
  EquipmentController,
  EquipmentWorldState,
  FlowPreset,
  StressTestAction,
} from '../engine/EquipmentController';
import {
  BACK_WALL_STYLE_META,
  UPPER_WATER_STYLE_META,
  resolveBackWallStyle,
  resolveUpperWaterStyle,
  type BackWallStyle,
  type UpperWaterStyle,
  type WallPlantInstance,
} from '../engine/LivingBackWall';
import type { CareActionType } from '../engine/CareMomentum';
import type { MicroClimateCrises } from '../engine/MicroClimateLoop';
import type { MicroEventToolAction } from '../engine/MicroEventEngine';
import type { GenesisController } from '../genesis/GenesisController';
import type { EcosystemEngine } from '../pixel/EcosystemEngine';
import type {
  CameraPreset,
  HD2DRenderer,
  PostcardFormat,
  PostcardMeta,
} from '../pixel/HD2DRenderer';
import { createFaunaPortraitElement } from '../pixel/HiDefFaunaSprites';
import { WORLD_W, type LightingPreset } from '../pixel/palette';
import type { BakedWorld } from '../pixel/WorldBaker';
import type { StarterFaunaId, StarterFloraId } from '../pixel/WorldRecipe';
import type { SaveManager, SaveSlotIndex } from '../save/SaveManager';
import {
  createMuseumBadgeElement,
  getSpeciesEmblemSvg,
  getWonderBadgeSvg,
} from './MuseumBadges';
import {
  createTopControlCenterSheet,
  type ControlCenterTileSpec,
} from './PlayHudComponents';
import { formatTemp, getLocale, t, toggleLocale } from '../i18n';

export interface WorldSlotsModalContext {
  hudRoot: HTMLElement;
  saveManager: SaveManager;
  audio: AudioEngine;
  genesis: GenesisController;
  session: PlaySessionState;
  activeSaveSlot: SaveSlotIndex;
  addSheetGrabberAndDismiss: (
    backdrop: HTMLElement,
    card: HTMLElement,
    onDismiss: () => void
  ) => void;
  persistPlaySlot: (slotIndex: SaveSlotIndex, silent?: boolean) => boolean;
  loadPlaySlot: (slotIndex: SaveSlotIndex) => void;
  swapToShowcaseWorld: () => void;
  showToast: (msg: string) => void;
  renderHud: () => void;
}

export function renderWorldSlotsModalView(
  ctx: WorldSlotsModalContext,
  context: 'play' | 'showcase' | 'genesis'
): void {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop hud-interactive';
  const card = document.createElement('div');
  card.className = 'postcard-card world-drawer-card';
  ctx.addSheetGrabberAndDismiss(backdrop, card, () => {
    ctx.session.worldMenuOpen = false;
    ctx.renderHud();
  });

  const mTitle = document.createElement('div');
  mTitle.className = 'genesis-step-title';
  mTitle.textContent = '生态缸多槽存档 · 造物主世界';
  card.appendChild(mTitle);

  const slotsWrap = document.createElement('div');
  slotsWrap.className = 'save-slots-list';
  const slots = ctx.saveManager.listSlots();
  for (const sl of slots) {
    const row = document.createElement('div');
    row.className = `save-slot-row${context === 'play' && sl.slotIndex === ctx.activeSaveSlot && !sl.isEmpty ? ' current' : ''}`;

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
        ctx.persistPlaySlot(sl.slotIndex);
        ctx.renderHud();
      });
      btns.appendChild(saveSlotBtn);
    }

    if (!sl.isEmpty) {
      const loadSlotBtn = document.createElement('button');
      loadSlotBtn.id = `btn-slot-load-${sl.slotIndex}`;
      loadSlotBtn.className = context === 'play' ? 'opt-pill' : 'opt-pill active';
      loadSlotBtn.textContent = '读取';
      loadSlotBtn.addEventListener('click', () => {
        ctx.audio.initOnGesture();
        ctx.session.worldMenuOpen = false;
        ctx.loadPlaySlot(sl.slotIndex);
      });

      const delSlotBtn = document.createElement('button');
      delSlotBtn.id = `btn-slot-del-${sl.slotIndex}`;
      delSlotBtn.className = 'opt-pill';
      delSlotBtn.textContent = '删';
      delSlotBtn.addEventListener('click', () => {
        ctx.saveManager.deleteSlot(sl.slotIndex);
        ctx.showToast(`已清空存档槽位 #${sl.slotIndex + 1}`);
        ctx.renderHud();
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
      ctx.audio.initOnGesture();
      ctx.session.worldMenuOpen = false;
      ctx.genesis.beginTransitionToGenesis();
      ctx.renderHud();
    });
    card.appendChild(newWorldBtn);
  }

  if (context === 'play') {
    const replayBtn = document.createElement('button');
    replayBtn.className = 'pill-btn';
    replayBtn.textContent = '🎞 回到《幽林秘瀑 · 第 42 日》示范缸序幕';
    replayBtn.addEventListener('click', () => {
      ctx.swapToShowcaseWorld();
    });
    card.appendChild(replayBtn);
  }

  const closeBtn = document.createElement('button');
  closeBtn.className = 'pill-btn';
  closeBtn.textContent = context === 'play' ? '返回当前世界' : '返回';
  closeBtn.addEventListener('click', () => {
    ctx.session.worldMenuOpen = false;
    ctx.renderHud();
  });
  card.appendChild(closeBtn);
  backdrop.appendChild(card);
  ctx.hudRoot.appendChild(backdrop);
}

export type MuseumTabId = 'wonders' | 'bios' | 'flora' | 'chronicle';

export interface PlayModalsContext {
  hudRoot: HTMLElement;
  world: BakedWorld;
  eco: EcosystemEngine;
  renderer: HD2DRenderer;
  audio: AudioEngine;
  eqController: EquipmentController;
  session: PlaySessionState;
  activeSaveSlot: SaveSlotIndex;
  simDay: number;
  currentWeather: RainforestWeather;
  lastSweetSpotScore: number;
  wondersUnlocked: readonly string[];
  mutationsUnlocked: readonly string[];
  mutationLabels: Record<string, string>;
  cuttingsBasket: Record<string, number>;
  chronicleEntries: readonly DailyChronicleEntry[];
  wallPlants: readonly WallPlantInstance[];
  getLighting: () => LightingPreset;
  setLighting: (v: LightingPreset) => void;
  setLightingAuto?: (v: boolean) => void;
  getCamPreset: () => CameraPreset;
  setCamPreset: (v: CameraPreset) => void;
  getSanctuaryLock: () => boolean;
  setSanctuaryLock: (v: boolean) => void;
  getWaterTempC: () => number;
  setWaterTempC: (v: number) => void;
  getSelectedSleepMin: () => number;
  setSelectedSleepMin: (v: number) => void;
  setSleepCountdownEl: (el: HTMLElement | null) => void;
  getMicroCrises: () => MicroClimateCrises;
  setMicroCrises: (v: MicroClimateCrises) => void;
  getWondersTab: () => MuseumTabId;
  setWondersTab: (v: MuseumTabId) => void;
  getHeroBios: () => HeroRecord[];
  setHeroBios: (v: HeroRecord[]) => void;
  getPostcardType: () => PostcardFormat;
  setPostcardType: (v: PostcardFormat) => void;
  addSheetGrabberAndDismiss: (
    backdrop: HTMLElement,
    card: HTMLElement,
    onDismiss: () => void
  ) => void;
  closeControlCenter: (restoreCamera?: boolean) => void;
  rebuildBackWallLive: (nextStyle?: BackWallStyle, nextWater?: UpperWaterStyle) => void;
  persistPlaySlot: (slotIndex: SaveSlotIndex, silent?: boolean) => boolean;
  renderWorldSlotsModal: (context: 'play' | 'showcase' | 'genesis') => void;
  formatRemainingTime: (totalSec: number) => string;
  normalizePortraitSpeciesId: (id: string) => string;
  triggerLocateTrack: (speciesId: string, labelCn?: string) => void;
  buildPostcardMeta: () => PostcardMeta;
  getHeroLiveStatus: (species: string) => HeroLiveStatus;
  onQuickFeedSpecies?: (feedType: 'pellet' | 'fly' | 'leaf', speciesLabel: string) => void;
  onExchangeCutting?: (fromSpecies: string, toSpecies: string) => void;
  onEquipmentToolAction?: (action: MicroEventToolAction, careType: CareActionType) => void;
  showToast: (msg: string) => void;
  renderHud: () => void;
}

export function renderPlayModalsView(ctx: PlayModalsContext): void {
  if (ctx.session.ccModalOpen) {
    const camSub =
      ctx.getCamPreset() === 'overview'
        ? t('cc.camOverview')
        : ctx.getCamPreset() === 'macro'
          ? t('cc.camMacro')
          : t('cc.camStandard');
    const sleepRem = ctx.audio.getSleepTimerRemainingSec();
    const bwStyle = resolveBackWallStyle(ctx.world.recipe.hardscape, ctx.world.recipe.backWallStyle);
    const uwStyle = resolveUpperWaterStyle(ctx.world.recipe.flowLevel, ctx.world.recipe.upperWaterStyle);

    const tiles: ControlCenterTileSpec[] = [
      {
        id: 'btn-cam-preset',
        icon: 'view',
        label: t('cc.camPreset'),
        sub: camSub,
        active: ctx.getCamPreset() !== 'standard',
        onTap: () => {
          ctx.session.camPresetChangedInCc = true;
          ctx.setCamPreset(ctx.getCamPreset() === 'overview' ? 'macro' : ctx.getCamPreset() === 'macro' ? 'standard' : 'overview');
          ctx.renderer.setOverviewDockBottom(ctx.getCamPreset() === 'overview');
          ctx.renderer.setCameraPreset(ctx.getCamPreset());
          ctx.renderHud();
        },
      },
      {
        id: 'btn-backwall-studio',
        icon: 'sparkles',
        label: t('cc.backwall'),
        sub: `${BACK_WALL_STYLE_META[bwStyle].label.slice(0, 4)} · ${ctx.wallPlants.length}/${ctx.world.wallAnchors.length}`,
        active: ctx.session.wallPlantingMode || uwStyle !== 'mist_dry',
        onTap: () => {
          ctx.closeControlCenter(true);
          ctx.session.worldMenuOpen = false;
          ctx.session.audioModalOpen = false;
          ctx.session.wondersModalOpen = false;
          ctx.session.eqModalOpen = false;
          ctx.session.supplyModalOpen = false;
          ctx.session.backwallModalOpen = true;
          ctx.renderHud();
        },
      },
      {
        id: 'btn-eco-supply',
        icon: 'plant',
        label: t('cc.ecoSupply'),
        sub: t('cc.ecoSupplySub'),
        active: false,
        onTap: () => {
          ctx.closeControlCenter(true);
          ctx.session.worldMenuOpen = false;
          ctx.session.audioModalOpen = false;
          ctx.session.wondersModalOpen = false;
          ctx.session.eqModalOpen = false;
          ctx.session.backwallModalOpen = false;
          ctx.session.supplyModalOpen = true;
          ctx.renderHud();
        },
      },
      {
        id: 'btn-equipment-modal',
        icon: 'sliders',
        label: t('cc.equipment'),
        sub: `${formatTemp(ctx.getWaterTempC())} · ${t('cc.lidPct', { pct: Math.round(ctx.eqController.getState().lidOpenPct) })}`,
        active: false,
        onTap: () => {
          ctx.closeControlCenter(true);
          ctx.session.worldMenuOpen = false;
          ctx.session.audioModalOpen = false;
          ctx.session.wondersModalOpen = false;
          ctx.session.supplyModalOpen = false;
          ctx.session.backwallModalOpen = false;
          ctx.session.eqModalOpen = true;
          ctx.renderHud();
        },
      },
      {
        id: 'btn-audio-mixer',
        icon: 'audio',
        label: t('cc.audio'),
        sub: sleepRem > 0 ? t('cc.audioRem', { time: ctx.formatRemainingTime(sleepRem) }) : t('cc.audioSub'),
        active: sleepRem > 0,
        onTap: () => {
          ctx.audio.initOnGesture();
          ctx.closeControlCenter(true);
          ctx.session.worldMenuOpen = false;
          ctx.session.wondersModalOpen = false;
          ctx.session.eqModalOpen = false;
          ctx.session.supplyModalOpen = false;
          ctx.session.backwallModalOpen = false;
          ctx.session.audioModalOpen = true;
          ctx.renderHud();
        },
      },
      {
        id: 'btn-sanctuary-toggle',
        icon: 'shield',
        label: t('cc.sanctuary'),
        sub: ctx.getSanctuaryLock() ? t('cc.sanctuaryOn') : t('cc.sanctuaryOff'),
        active: ctx.getSanctuaryLock(),
        onTap: () => {
          ctx.setSanctuaryLock(!ctx.getSanctuaryLock());
          ctx.session.carryingState = applySanctuaryModeSwitch(ctx.session.carryingState, ctx.getSanctuaryLock());
          ctx.showToast(
            ctx.getSanctuaryLock()
              ? '🛡️ 已开启安心庇护锁：危险时自动开启应急缓冲，生灵零死亡'
              : '⚔️ 已切至真实挑战模式：持续高压将引发单只折损与1日防团灭喘息'
          );
          ctx.persistPlaySlot(ctx.activeSaveSlot, true);
          ctx.renderHud();
        },
      },
      {
        id: 'btn-world-menu',
        icon: 'archive',
        label: t('cc.worldMenu'),
        sub: t('cc.worldSlotSub', { slot: ctx.activeSaveSlot + 1, day: Math.floor(ctx.simDay) }),
        active: false,
        onTap: () => {
          ctx.closeControlCenter(true);
          ctx.session.audioModalOpen = false;
          ctx.session.wondersModalOpen = false;
          ctx.session.eqModalOpen = false;
          ctx.session.supplyModalOpen = false;
          ctx.session.backwallModalOpen = false;
          ctx.session.worldMenuOpen = true;
          ctx.renderHud();
        },
      },
      {
        id: 'btn-pure-observe',
        icon: 'observe',
        label: t('cc.pureObserve'),
        sub: t('cc.pureObserveSub'),
        active: false,
        onTap: () => {
          ctx.audio.initOnGesture();
          ctx.audio.setAmbientBoost(true);
          void platformBridge.setKeepScreenOn(true);
          ctx.closeControlCenter(true);
          ctx.session.pureObserve = true;
          ctx.renderHud();
        },
      },
      {
        id: 'btn-lang-toggle',
        icon: 'control_center',
        label: t('lang.tileLabel'),
        sub: t('lang.toggleSub'),
        active: getLocale() === 'en',
        onTap: () => {
          toggleLocale();
          ctx.showToast(t('lang.switchToast'));
          ctx.renderHud();
        },
      },
    ];

    const ccBackdrop = createTopControlCenterSheet(
      {
        title: `${t('cc.title')} · ${getWeatherModifier(ctx.currentWeather).label}`,
        tiles,
        footerNote: `${t('app.brand')} · ${formatAppVersionLabel()}`,
      },
      () => ctx.closeControlCenter(true)
    );
    if (ccBackdrop) {
      ccBackdrop.classList.add('hud-interactive');
      const tileEls = ccBackdrop.querySelectorAll('.cc-tile');
      for (let i = 0; i < tileEls.length && i < tiles.length; i++) {
        tileEls[i].id = tiles[i].id;
      }
      const closeBtn = ccBackdrop.querySelector('.cc-sheet .pill-btn');
      if (closeBtn) closeBtn.id = 'btn-cc-close';
      ctx.hudRoot.appendChild(ccBackdrop);
    }
  }

  if (ctx.session.worldMenuOpen) {
    ctx.renderWorldSlotsModal('play');
  }

  if (ctx.session.audioModalOpen) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop hud-interactive';
    const card = document.createElement('div');
    card.className = 'postcard-card mixer-card';
    ctx.addSheetGrabberAndDismiss(backdrop, card, () => {
      ctx.session.audioModalOpen = false;
      ctx.renderHud();
    });

    const mTitle = document.createElement('div');
    mTitle.className = 'genesis-step-title';
    mTitle.textContent = '🎧 4 轨 ASMR 混音与助眠定时';
    card.appendChild(mTitle);

    const gains = ctx.audio.getTrackGains();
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
        ctx.audio.initOnGesture();
        const pct = Number(inp.value);
        ctx.audio.setTrackGain(tr.key, pct / 100);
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
    const remSec = ctx.audio.getSleepTimerRemainingSec();
    countdown.textContent = remSec > 0 ? `剩余 ${ctx.formatRemainingTime(remSec)}` : '未开启';
    ctx.setSleepCountdownEl(countdown);
    sleepHeader.appendChild(sleepTitle);
    sleepHeader.appendChild(countdown);
    card.appendChild(sleepHeader);

    const timerRow = document.createElement('div');
    timerRow.className = 'mixer-timer-row';
    for (const mins of [0, 15, 30, 60]) {
      const tb = document.createElement('button');
      tb.id = `btn-sleep-${mins}`;
      const active = mins === 0 ? remSec <= 0 : ctx.getSelectedSleepMin() === mins && remSec > 0;
      tb.className = `opt-pill${active ? ' active' : ''}`;
      tb.textContent = mins === 0 ? '关闭' : `${mins}分钟`;
      tb.addEventListener('click', () => {
        ctx.audio.initOnGesture();
        ctx.setSelectedSleepMin(mins);
        if (mins === 0) {
          ctx.audio.cancelSleepTimer();
          ctx.showToast('已取消助眠定时，音场恢复常驻');
        } else {
          ctx.audio.startSleepTimer(mins);
          ctx.showToast(`已开启 ${mins} 分钟助眠渐隐定时`);
        }
        ctx.renderHud();
      });
      timerRow.appendChild(tb);
    }
    card.appendChild(timerRow);

    const actionsRow = document.createElement('div');
    actionsRow.className = 'postcard-actions';
    const toggleMute = document.createElement('button');
    toggleMute.className = `pill-btn${ctx.audio.isMuted() ? '' : ' active'}`;
    toggleMute.textContent = ctx.audio.isMuted() ? '🔇 当前静音（点此开启）' : '🔊 声场播放中';
    toggleMute.addEventListener('click', () => {
      ctx.audio.initOnGesture();
      ctx.audio.setMuted(!ctx.audio.isMuted());
      ctx.renderHud();
    });

    const doneBtn = document.createElement('button');
    doneBtn.id = 'btn-audio-close';
    doneBtn.className = 'pill-btn';
    doneBtn.textContent = '完成';
    doneBtn.addEventListener('click', () => {
      ctx.session.audioModalOpen = false;
      ctx.persistPlaySlot(ctx.activeSaveSlot, true);
      ctx.renderHud();
    });
    actionsRow.appendChild(toggleMute);
    actionsRow.appendChild(doneBtn);
    card.appendChild(actionsRow);

    backdrop.appendChild(card);
    ctx.hudRoot.appendChild(backdrop);
  }

  if (ctx.session.eqModalOpen) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop hud-interactive';
    const card = document.createElement('div');
    card.className = 'postcard-card mixer-card';
    ctx.addSheetGrabberAndDismiss(backdrop, card, () => {
      ctx.session.eqModalOpen = false;
      ctx.renderHud();
    });

    const eqHead = document.createElement('div');
    eqHead.className = 'genesis-header';
    const eqTitle = document.createElement('div');
    eqTitle.className = 'genesis-step-title';
    eqTitle.textContent = '⚙️ 造物主调控台与压测实验';
    const wTag = document.createElement('span');
    wTag.className = 'chem-chip';
    wTag.textContent = `${getWeatherModifier(ctx.currentWeather).label}`;
    eqHead.appendChild(eqTitle);
    eqHead.appendChild(wTag);
    card.appendChild(eqHead);

    const eqState = ctx.eqController.getState();
    const makeEqWorldSnapshot = (): EquipmentWorldState => ({
      tempC: ctx.getWaterTempC(),
      humidityPct: ctx.eco.humidityPct,
      nh3: ctx.eco.ammoniaLevel,
      nitrite: ctx.eco.nitriteLevel,
      no3: Math.round(14 + ctx.eco.nitriteLevel * 15),
      tannin: ctx.eco.waterTannin,
      greenWater: ctx.getMicroCrises().greenWater,
      whiteMold: ctx.getMicroCrises().whiteMold,
      duckweedCover: ctx.getMicroCrises().duckweedCover,
      planaria: ctx.getMicroCrises().planaria,
      bioMaturity: ctx.eco.cyclingMaturity,
      bloom: ctx.eco.waterBloom,
    });

    const applyEqWorldSnapshot = (w: EquipmentWorldState) => {
      ctx.setWaterTempC(w.tempC);
      ctx.eco.humidityPct = w.humidityPct;
      ctx.eco.setWaterChemistry(w.nh3, w.nitrite, ctx.eco.dissolvedO2);
      ctx.eco.waterTannin = w.tannin;
      ctx.eco.waterBloom = w.bloom;
      ctx.eco.cyclingMaturity = w.bioMaturity;
      ctx.eco.whiteMold = w.whiteMold;
      ctx.eco.greenWater = w.greenWater;
      ctx.eco.duckweedCover = w.duckweedCover;
      ctx.setMicroCrises({
        whiteMold: w.whiteMold,
        greenWater: w.greenWater,
        duckweedCover: w.duckweedCover,
        planaria: w.planaria,
      });
      if (w.whiteMold >= 0.35 || w.greenWater >= 0.35 || w.planaria >= 0.3) {
        ctx.session.hadSevereCrisis = true;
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
      const preset = ctx.eqController.setLightPct(v);
      ctx.setLightingAuto?.(false);
      ctx.setLighting(preset);
      ctx.eco.lighting = preset;
      if (v <= 48) {
        ctx.onEquipmentToolAction?.('light_dim', 'equipment');
      }
    });
    makeEqSlider('slider-eq-heater', '🌡 恒温棒', 18, 30, Math.round(eqState.heaterTempC), '°C', (v) => {
      ctx.eqController.setHeaterTempC(v);
      if (v <= 24) {
        ctx.onEquipmentToolAction?.('heater_cool', 'equipment');
      }
    });
    makeEqSlider('slider-eq-lid', '🫧 顶盖透气', 0, 100, Math.round(eqState.lidOpenPct), '%', (v) => {
      ctx.eqController.setLidOpenPct(v);
      if (v >= 65) {
        ctx.onEquipmentToolAction?.('lid_open', 'equipment');
      }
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
        const factor = ctx.eqController.setFlowPreset(fl.id);
        ctx.eco.flowIntensity = factor;
        ctx.onEquipmentToolAction?.('flow_adjust', 'equipment');
        ctx.renderHud();
      });
      flowRow.appendChild(fb);
    }

    const siphonBtn = document.createElement('button');
    siphonBtn.id = 'btn-eq-siphon';
    siphonBtn.className = 'opt-pill active';
    siphonBtn.textContent = '🧹 深度虹吸30%';
    siphonBtn.addEventListener('click', () => {
      const wc = ctx.eqController.siphonWaterChange(makeEqWorldSnapshot(), 0.3);
      applyEqWorldSnapshot(wc.nextState);
      ctx.audio.playWaterDrop();
      ctx.eco.ripples.push({ x: WORLD_W * 0.5, radius: 3, age: 0, life: 0.8 });
      ctx.showToast(wc.notice);
      ctx.onEquipmentToolAction?.('water_change', 'water_change');
      ctx.renderHud();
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
        const res = ctx.eqController.triggerStressTest(makeEqWorldSnapshot(), st.id);
        applyEqWorldSnapshot(res.nextState);
        ctx.audio.playWaterDrop();
        ctx.showToast(res.message);
        ctx.renderHud();
      });
      stressRow.appendChild(sb);
    }
    card.appendChild(stressRow);

    const closeEq = document.createElement('button');
    closeEq.id = 'btn-eq-close';
    closeEq.className = 'pill-btn';
    closeEq.textContent = '关闭调控台';
    closeEq.addEventListener('click', () => {
      ctx.session.eqModalOpen = false;
      ctx.persistPlaySlot(ctx.activeSaveSlot, true);
      ctx.renderHud();
    });
    card.appendChild(closeEq);

    backdrop.appendChild(card);
    ctx.hudRoot.appendChild(backdrop);
  }

  if (ctx.session.wondersModalOpen) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop hud-interactive';
    const card = document.createElement('div');
    card.className = 'postcard-card wonders-card';
    ctx.addSheetGrabberAndDismiss(backdrop, card, () => {
      ctx.session.wondersModalOpen = false;
      ctx.renderHud();
    });

    const wHead = document.createElement('div');
    wHead.className = 'genesis-header';
    const wTitle = document.createElement('div');
    wTitle.className = 'genesis-step-title';
    wTitle.textContent = `📖 微境博物志 (${ctx.wondersUnlocked.length}/18)`;
    const wPct = document.createElement('span');
    wPct.className = 'chem-chip';
    wPct.textContent = `在册 ${ctx.getHeroBios().length} 灵 · 日报 ${ctx.chronicleEntries.length}`;
    wHead.appendChild(wTitle);
    wHead.appendChild(wPct);
    card.appendChild(wHead);

    const tabs = document.createElement('div');
    tabs.className = 'modal-tabs modal-tabs--4';
    const tabDefs: Array<{ id: 'wonders' | 'bios' | 'flora' | 'chronicle'; label: string }> = [
      { id: 'wonders', label: `奇观 ${ctx.wondersUnlocked.length}` },
      { id: 'bios', label: `小传 ${ctx.getHeroBios().length}` },
      { id: 'flora', label: '图鉴插条' },
      { id: 'chronicle', label: '生态日报' },
    ];
    for (const td of tabDefs) {
      const tb = document.createElement('button');
      tb.id = `tab-museum-${td.id}`;
      tb.className = `modal-tab${ctx.getWondersTab() === td.id ? ' active' : ''}`;
      tb.textContent = td.label;
      tb.addEventListener('click', () => {
        ctx.setWondersTab(td.id);
        if (td.id === 'bios') {
          const curBios = ctx.getHeroBios();
          if (curBios.some((b) => b.seenByUser === false)) {
            ctx.setHeroBios(curBios.map((b) => (b.seenByUser === false ? { ...b, seenByUser: true } : b)));
          }
        }
        ctx.renderHud();
      });
      tabs.appendChild(tb);
    }
    card.appendChild(tabs);

    if (ctx.getWondersTab() === 'wonders') {
      if (ctx.mutationsUnlocked.length > 0) {
        const mutHeader = document.createElement('div');
        mutHeader.className = 'wonder-hint';
        mutHeader.style.marginBottom = '4px';
        mutHeader.textContent = `✨ 已解锁稀有变异 (${ctx.mutationsUnlocked.length}/6)`;
        card.appendChild(mutHeader);
        const mutRow = document.createElement('div');
        mutRow.className = 'chem-chips';
        for (const m of ctx.mutationsUnlocked) {
          const mc = document.createElement('span');
          mc.className = 'chem-chip';
          mc.textContent = ctx.mutationLabels[m] || m;
          mutRow.appendChild(mc);
        }
        card.appendChild(mutRow);
      }
      const grid = document.createElement('div');
      grid.className = 'wonders-grid';
      for (const w of WONDERS_CATALOG) {
        const unlocked = ctx.wondersUnlocked.indexOf(w.id) !== -1;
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
    } else if (ctx.getWondersTab() === 'bios') {
      const list = document.createElement('div');
      list.className = 'bio-list';
      const rawBios = ctx.getHeroBios();
      if (rawBios.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'genesis-desc';
        empty.textContent = '当前缸内暂未迎入首批生灵，开启开缸或放入鱼虾蛙后将自动生成个体小传。';
        list.appendChild(empty);
      } else {
        const biosBySpecies = new Map<string, Array<{ idx: number; gen: number }>>();
        for (let i = 0; i < rawBios.length; i++) {
          const normSp = ctx.normalizePortraitSpeciesId(rawBios[i].species);
          const arr = biosBySpecies.get(normSp) ?? [];
          arr.push({ idx: i, gen: rawBios[i].gen });
          biosBySpecies.set(normSp, arr);
        }
        const rankByBioIdx = new Map<number, number>();
        biosBySpecies.forEach((arr) => {
          arr.sort((a, b) => b.gen - a.gen || a.idx - b.idx);
          for (let r = 0; r < arr.length; r++) {
            rankByBioIdx.set(arr[r].idx, r);
          }
        });

        const enriched = rawBios.map((b, idx) => {
          const normSp = ctx.normalizePortraitSpeciesId(b.species);
          const liveStatus = ctx.getHeroLiveStatus(b.species);
          const rank = rankByBioIdx.get(idx) ?? 0;
          const speciesTotalBios = biosBySpecies.get(normSp)?.length ?? 1;
          const liveSlots = liveStatus.inTank ? Math.max(1, liveStatus.count) : 0;
          const coexistingGens = liveStatus.inTank ? Math.min(speciesTotalBios, liveSlots) : 0;
          const isSuperseded = liveStatus.inTank ? rank >= coexistingGens : rank > 0;
          let status: HeroLiveStatus;
          if (isSuperseded) {
            status = {
              ...liveStatus,
              inTank: false,
              count: 0,
              berriedCount: 0,
              satietyPct: null,
              isHungry: false,
              moodTone: 'away',
              moodLabel: '归隐林深',
              activityText: '新一代已长大接棒，它功成身退归隐深林，血脉与生平永留谱系',
              careAlert: null,
              recommendedFeed: null,
            };
          } else if (liveStatus.inTank && coexistingGens > 1) {
            const isOldestLiving = rank === coexistingGens - 1;
            const splitCount = isOldestLiving ? Math.max(1, liveStatus.count - (coexistingGens - 1)) : 1;
            status = {
              ...liveStatus,
              count: splitCount,
              berriedCount: isOldestLiving ? liveStatus.berriedCount : 0,
            };
          } else {
            status = liveStatus;
          }
          return { b, idx, status, liveStatus };
        });

        const activeSpeciesSet = new Set<string>();
        const countedSpeciesSet = new Set<string>();
        let totalIndividuals = 0;
        let stressedCount = 0;
        let hungryCount = 0;
        let berriedTotal = 0;
        for (let i = 0; i < enriched.length; i++) {
          const item = enriched[i];
          const normSp = ctx.normalizePortraitSpeciesId(item.b.species);
          if (item.status.inTank) {
            activeSpeciesSet.add(normSp);
            if (!countedSpeciesSet.has(normSp)) {
              countedSpeciesSet.add(normSp);
              totalIndividuals += item.liveStatus.count;
              berriedTotal += item.liveStatus.berriedCount;
              if (item.liveStatus.moodTone === 'stressed') stressedCount += 1;
              else if (item.liveStatus.isHungry) hungryCount += 1;
            }
          }
        }

        const summaryBar = document.createElement('div');
        summaryBar.className = 'bio-summary-bar';
        const sumLeft = document.createElement('span');
        sumLeft.textContent = `在缸 ${activeSpeciesSet.size} 类 · 共 ${totalIndividuals} 只`;
        const sumBadges = document.createElement('div');
        sumBadges.className = 'bio-summary-badges';
        if (stressedCount > 0) {
          const sb = document.createElement('span');
          sb.className = 'bio-status-pill tone-stressed';
          sb.textContent = `⚠️ 需照料 ×${stressedCount}`;
          sumBadges.appendChild(sb);
        }
        if (hungryCount > 0) {
          const hb = document.createElement('span');
          hb.className = 'bio-status-pill tone-hungry';
          hb.textContent = `🍽 偏饿 ×${hungryCount}`;
          sumBadges.appendChild(hb);
        }
        if (berriedTotal > 0) {
          const bb = document.createElement('span');
          bb.className = 'bio-status-pill tone-thriving';
          bb.textContent = `🥚 抱卵 ×${berriedTotal}`;
          sumBadges.appendChild(bb);
        }
        if (stressedCount === 0 && hungryCount === 0 && berriedTotal === 0) {
          const okb = document.createElement('span');
          okb.className = 'bio-status-pill tone-calm';
          okb.textContent = '✨ 全员状态安稳';
          sumBadges.appendChild(okb);
        }
        summaryBar.appendChild(sumLeft);
        summaryBar.appendChild(sumBadges);
        list.appendChild(summaryBar);

        enriched.sort((a, bItem) => {
          const pDiff = getHeroMoodPriority(a.status.moodTone) - getHeroMoodPriority(bItem.status.moodTone);
          if (pDiff !== 0) return pDiff;
          const aUnseen = a.b.seenByUser === false ? 0 : 1;
          const bUnseen = bItem.b.seenByUser === false ? 0 : 1;
          if (aUnseen !== bUnseen) return aUnseen - bUnseen;
          return a.idx - bItem.idx;
        });

        for (const item of enriched) {
          const { b, status } = item;
          const hasMut = Boolean(b.mutationTag);
          const isUnseen = b.seenByUser === false;
          const toneCardCls =
            status.moodTone === 'stressed'
              ? ' tone-stressed'
              : status.moodTone === 'hungry'
                ? ' tone-hungry'
                : status.moodTone === 'away'
                  ? ' tone-away'
                  : '';

          const row = document.createElement('div');
          row.className = `wonder-item unlocked bio-card${toneCardCls}${hasMut ? ' mutated-gold' : ''}${isUnseen ? ' unseen-arrival' : ''}`;

          const mainLine = document.createElement('div');
          mainLine.className = 'bio-card-main';

          const leftGroup = document.createElement('div');
          leftGroup.className = 'bio-card-left';

          const portraitEl = createFaunaPortraitElement(
            ctx.normalizePortraitSpeciesId(b.species),
            42,
            b.mutationTag
          );
          if (portraitEl) {
            leftGroup.appendChild(portraitEl);
          } else {
            const emblemEl = createMuseumBadgeElement(getSpeciesEmblemSvg(b.species, 22));
            if (emblemEl) leftGroup.appendChild(emblemEl);
          }

          const infoCol = document.createElement('div');
          infoCol.className = 'bio-card-info';

          const titleRow = document.createElement('div');
          titleRow.className = 'bio-title-row';

          const nameSpan = document.createElement('span');
          nameSpan.className = 'wonder-title';
          const mutLabel = b.mutationTag ? ` · ${translateMutationTag(b.mutationTag)}` : '';
          const unseenLabel = isUnseen ? ' · ✨新' : '';
          nameSpan.textContent = `${b.name} F${b.gen}${mutLabel}${unseenLabel}`;
          titleRow.appendChild(nameSpan);

          const statusPill = document.createElement('span');
          statusPill.className = `bio-status-pill tone-${status.moodTone}`;
          statusPill.textContent = status.moodLabel;
          titleRow.appendChild(statusPill);

          if (status.inTank && status.count > 0) {
            const cntChip = document.createElement('span');
            cntChip.className = 'bio-count-chip';
            cntChip.textContent =
              status.berriedCount > 0 ? `×${status.count} · 抱卵×${status.berriedCount}` : `×${status.count}`;
            titleRow.appendChild(cntChip);
          }
          infoCol.appendChild(titleRow);

          const speciesCn = translateSpeciesName(b.species);
          const actLine = document.createElement('div');
          actLine.className = 'bio-activity-line';
          actLine.textContent = `${speciesCn} · ${status.activityText}`;
          infoCol.appendChild(actLine);

          const metaRow = document.createElement('div');
          metaRow.className = 'bio-meta-row';
          if (status.satietyPct !== null) {
            const satWrap = document.createElement('div');
            satWrap.className = 'bio-sat-wrap';
            const satBar = document.createElement('div');
            satBar.className = 'bio-sat-bar';
            const satFill = document.createElement('div');
            const satCls = status.satietyPct < 30 ? ' danger' : status.satietyPct < 55 ? ' warn' : '';
            satFill.className = `bio-sat-fill${satCls}`;
            satFill.style.width = `${Math.max(4, Math.min(100, status.satietyPct))}%`;
            satBar.appendChild(satFill);
            const satTxt = document.createElement('span');
            satTxt.textContent = `饱食 ${status.satietyPct}%`;
            satWrap.appendChild(satBar);
            satWrap.appendChild(satTxt);
            metaRow.appendChild(satWrap);
          }
          const roleTag = document.createElement('span');
          roleTag.className = 'bio-role-tag';
          roleTag.textContent = status.roleLabel;
          metaRow.appendChild(roleTag);
          infoCol.appendChild(metaRow);

          if (status.careAlert) {
            const alertLine = document.createElement('div');
            alertLine.className = 'bio-alert-line';
            alertLine.textContent = `💡 ${status.careAlert}`;
            infoCol.appendChild(alertLine);
          } else {
            const hintLine = document.createElement('div');
            hintLine.className = 'wonder-hint';
            const dayText = b.gen > 0 ? `第${b.bornDay}天缸内诞生` : `第${b.bornDay}天入缸`;
            if (b.mutationTag) {
              hintLine.textContent = `${dayText} · ${formatMutationStory(b.mutationTag)}`;
            } else {
              const rawEvt = (b.events[b.events.length - 1] || '').replace(/^D\d+\s*/, '').trim();
              const redundant =
                !rawEvt || rawEvt === '初入微境' || rawEvt.indexOf('诞生于') === 0;
              hintLine.textContent = redundant ? dayText : `${dayText} · ${rawEvt}`;
            }
            infoCol.appendChild(hintLine);
          }

          leftGroup.appendChild(infoCol);
          mainLine.appendChild(leftGroup);

          if (status.inTank) {
            const actionsCol = document.createElement('div');
            actionsCol.className = 'bio-actions-col';

            const trackBtn = document.createElement('button');
            trackBtn.className = 'locate-track-btn';
            trackBtn.textContent = '🎯 定位';
            trackBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              if (b.seenByUser === false) {
                ctx.setHeroBios(markHeroInteracted(ctx.getHeroBios(), b.uid));
                ctx.eco.dismissSpeciesHalo(b.species);
              }
              ctx.triggerLocateTrack(b.species, b.name);
            });
            actionsCol.appendChild(trackBtn);

            if (status.isHungry && status.recommendedFeed && ctx.onQuickFeedSpecies) {
              const feedBtn = document.createElement('button');
              feedBtn.className = 'bio-feed-btn';
              feedBtn.textContent = '🍽 去投喂';
              feedBtn.addEventListener('click', (ev) => {
                ev.stopPropagation();
                if (b.seenByUser === false) {
                  ctx.setHeroBios(markHeroInteracted(ctx.getHeroBios(), b.uid));
                  ctx.eco.dismissSpeciesHalo(b.species);
                }
                ctx.onQuickFeedSpecies!(status.recommendedFeed!, speciesCn);
              });
              actionsCol.appendChild(feedBtn);
            }
            mainLine.appendChild(actionsCol);
          }

          row.appendChild(mainLine);

          const drawer = document.createElement('div');
          drawer.className = 'bio-events-drawer';
          drawer.style.display = 'none';
          const dietLine = document.createElement('div');
          dietLine.textContent = `食性：${status.dietLabel} · 第${b.gen + 1}代(F${b.gen}) · 生于第 ${b.bornDay} 天`;
          drawer.appendChild(dietLine);
          for (let ei = b.events.length - 1; ei >= 0; ei--) {
            const evLine = document.createElement('div');
            evLine.textContent = `• ${b.events[ei]}`;
            drawer.appendChild(evLine);
          }
          row.appendChild(drawer);

          row.addEventListener('click', () => {
            if (b.seenByUser === false) {
              ctx.setHeroBios(markHeroInteracted(ctx.getHeroBios(), b.uid));
              ctx.eco.dismissSpeciesHalo(b.species);
              ctx.renderHud();
              return;
            }
            drawer.style.display = drawer.style.display === 'none' ? 'flex' : 'none';
          });
          list.appendChild(row);
        }
      }
      card.appendChild(list);
    } else if (ctx.getWondersTab() === 'flora') {
      const jumpSupply = document.createElement('button');
      jumpSupply.id = 'btn-museum-open-supply';
      jumpSupply.className = 'opt-pill active';
      jumpSupply.style.marginBottom = '6px';
      jumpSupply.textContent = '🌿 需要迎新鱼虾蛙、补菌剂或补种石斛兰？点此打开「生态补给」 →';
      jumpSupply.addEventListener('click', () => {
        ctx.session.wondersModalOpen = false;
        ctx.session.supplyModalOpen = true;
        ctx.renderHud();
      });
      card.appendChild(jumpSupply);

      const loopNote = document.createElement('div');
      loopNote.className = 'wonder-hint';
      loopNote.style.marginBottom = '8px';
      loopNote.textContent = '✂️ 修剪成熟枝 → 插条篮（既可扦插造景，也可直接作枯叶投喂鼠妇/虾螺与缓释黑水）';
      card.appendChild(loopNote);

      const list = document.createElement('div');
      list.className = 'wonders-grid';
      for (const fl of FLORA_GUIDE_CATALOG) {
        const count = ctx.cuttingsBasket[fl.id] || 0;
        const isInTank =
          fl.id === 'moss'
            ? ctx.session.playMossStrokes > 0 || ctx.world.recipe.starterFlora.indexOf('carpet') !== -1
            : fl.id === 'bromeliad'
              ? ctx.eco.hasBromeliad
              : fl.id === 'orchid'
                ? ctx.eco.hasDendrobium
                : fl.id === 'monstera'
                  ? ctx.eco.monsteraLeaves.length > 0
                  : fl.id === 'pitcher'
                    ? ctx.eco.pitcherPlants.length > 0
                    : fl.id === 'fern_vine'
                      ? ctx.eco.vines.length > 0
                      : ctx.eco.stems.some((s) => s.species === fl.id);
        const item = document.createElement('div');
        item.className = `wonder-item${count > 0 || isInTank ? ' unlocked' : ''}`;
        const ft = document.createElement('div');
        ft.className = 'wonder-title';
        ft.textContent = count > 0 ? `${fl.name} · 篮存 ${count}` : isInTank ? `${fl.name} · 在缸中` : fl.name;
        const fh = document.createElement('div');
        fh.className = 'wonder-hint';
        fh.textContent = `${fl.ecoTags.slice(0, 2).join(' / ')} · 吸氮 ${fl.nitrateUptake}`;
        item.appendChild(ft);
        item.appendChild(fh);
        const isPlantable = (PLANTABLE_CUTTING_SPECIES as readonly string[]).indexOf(fl.id) !== -1;
        if (isPlantable && count >= 3 && ctx.onExchangeCutting) {
          let targetId: string = PLANTABLE_CUTTING_SPECIES[0];
          let lowestStock = Infinity;
          for (let pi = 0; pi < PLANTABLE_CUTTING_SPECIES.length; pi++) {
            const cand = PLANTABLE_CUTTING_SPECIES[pi];
            if (cand === fl.id) continue;
            const candCnt = ctx.cuttingsBasket[cand] || 0;
            if (candCnt < lowestStock) {
              lowestStock = candCnt;
              targetId = cand;
            }
          }
          const targetEntry = FLORA_GUIDE_CATALOG.find((x) => x.id === targetId);
          const exBtn = document.createElement('button');
          exBtn.id = `btn-exchange-cutting-${fl.id}`;
          exBtn.className = 'opt-pill';
          exBtn.style.marginTop = '6px';
          exBtn.textContent = `🔄 3枝换「${targetEntry?.name || targetId}」`;
          exBtn.addEventListener('click', () => {
            ctx.onExchangeCutting!(fl.id, targetId);
          });
          item.appendChild(exBtn);
        }
        list.appendChild(item);
      }
      card.appendChild(list);
    } else {
      const list = document.createElement('div');
      list.className = 'bio-list';
      const wMod = getWeatherModifier(ctx.currentWeather);
      const wBanner = document.createElement('div');
      wBanner.className = 'chem-chip';
      wBanner.textContent = `今日天象：${wMod.label} · ${wMod.asmrHint}`;
      list.appendChild(wBanner);

      for (let i = ctx.chronicleEntries.length - 1; i >= 0; i--) {
        const ch = ctx.chronicleEntries[i];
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
      ctx.session.wondersModalOpen = false;
      ctx.renderHud();
    });
    card.appendChild(closeWBtn);
    backdrop.appendChild(card);
    ctx.hudRoot.appendChild(backdrop);
  }

  if (ctx.session.supplyModalOpen) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop hud-interactive';
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) {
        ctx.session.supplyModalOpen = false;
        ctx.renderHud();
      }
    });
    const card = document.createElement('div');
    card.className = 'modal-card';
    card.style.maxWidth = '560px';

    const title = document.createElement('div');
    title.className = 'modal-title';
    title.textContent = '🌿 生态补给与生灵迎新';
    card.appendChild(title);

    const activeFaunaIds = ctx.eco.getActiveFaunaSpeciesIds();
    const loadSplit = splitFaunaLoad(activeFaunaIds);
    const capChip = document.createElement('div');
    capChip.className = 'chem-chip';
    capChip.textContent = `⚖️ 动态承载 ${loadSplit.totalLoad.toFixed(1)} / ${ctx.session.carryingState.carryingCapacity.toFixed(1)} · 溶氧 ${ctx.session.carryingState.dissolvedO2.toFixed(1)} mg/L${ctx.session.carryingState.protected ? ' · 🛡️应急缓冲' : ''}`;
    card.appendChild(capChip);

    const faunaLabel = document.createElement('div');
    faunaLabel.style.fontSize = '11.5px';
    faunaLabel.style.fontWeight = '700';
    faunaLabel.style.margin = '10px 0 6px';
    faunaLabel.textContent = '🐾 生灵迎新与放归';
    card.appendChild(faunaLabel);

    const adoptRow = document.createElement('div');
    adoptRow.className = 'genesis-options';
    const playFaunaDefs: Array<{ id: StarterFaunaId; label: string }> = [
      { id: 'shrimp', label: '🦐樱花虾' },
      { id: 'snail', label: '🐌神秘螺' },
      { id: 'tetra', label: '🐟灯鱼' },
      { id: 'glow_limpet', label: '🐚夜光溪螺' },
      { id: 'vampire_crab', label: '🦀吸血蟹' },
      { id: 'stiphodon_goby', label: '🐡虾虎' },
      { id: 'cobalt_frog', label: '🐸钴蓝蛙' },
      { id: 'golden_frog', label: '🐸黄金蛙' },
      { id: 'fire_newt', label: '🦎蝾螈' },
      { id: 'day_gecko', label: '🦎日行守宫' },
      { id: 'tree_snail', label: '🐌糖果树蜗' },
    ];
    for (const fn of playFaunaDefs) {
      const inTank = activeFaunaIds.indexOf(fn.id) !== -1;
      const wVal = FAUNA_LOAD_WEIGHTS[fn.id] ?? 1.0;
      const fb = document.createElement('button');
      fb.id = `btn-play-fauna-${fn.id}`;
      fb.className = `opt-pill${inTank ? ' active' : ''}`;
      fb.textContent = inTank ? `✓ ${fn.label}·放归` : `+ ${fn.label}(${wVal.toFixed(1)})`;
      fb.addEventListener('click', () => {
        ctx.audio.initOnGesture();
        if (inTank) {
          if (ctx.eco.releaseFaunaSpecies(fn.id)) {
            ctx.world.recipe.starterFauna = ctx.world.recipe.starterFauna.filter((x) => x !== fn.id);
            const releasedSp = normalizeHeroSpeciesId(fn.id);
            ctx.setHeroBios(
              ctx.getHeroBios().filter((b) => normalizeHeroSpeciesId(b.species) !== releasedSp)
            );
            ctx.audio.playWaterDrop();
            ctx.showToast(`🌿 已温柔放归「${fn.label}」，腾出 ${wVal.toFixed(1)} 承载余量（再次请入将从 F0 重新繁衍）`);
            ctx.persistPlaySlot(ctx.activeSaveSlot, true);
            ctx.renderHud();
          }
        } else {
          const chk = canIntroduceFauna(ctx.session.carryingState, loadSplit.totalLoad, wVal, true);
          if (!chk.ok) {
            ctx.showToast(`⚖️ ${chk.reason}`);
            return;
          }
          if (ctx.eco.introduceFaunaSpecies(fn.id)) {
            ctx.session.speciesEcoState = resetSpeciesSatietyOnIntroduce(ctx.session.speciesEcoState, fn.id, 82);
            ctx.eco.speciesSatiety[fn.id] = 82;
            ctx.eco.speciesSpeedMult[fn.id] = 1.0;
            if (ctx.world.recipe.starterFauna.indexOf(fn.id) === -1) {
              ctx.world.recipe.starterFauna.push(fn.id);
            }
            const introSp = normalizeHeroSpeciesId(fn.id);
            const cleanedBios = ctx
              .getHeroBios()
              .filter((b) => normalizeHeroSpeciesId(b.species) !== introSp);
            const newBios = createStarterHeroBios([fn.id], ctx.simDay);
            ctx.setHeroBios(newBios.concat(cleanedBios).slice(0, 24));
            ctx.audio.playWaterDrop();
            ctx.showToast(`✨ 新伙伴「${fn.label}」以 F0 安家微境`);
            ctx.persistPlaySlot(ctx.activeSaveSlot, true);
            ctx.renderHud();
          }
        }
      });
      adoptRow.appendChild(fb);
    }
    card.appendChild(adoptRow);

    const reagentLabel = document.createElement('div');
    reagentLabel.style.fontSize = '11.5px';
    reagentLabel.style.fontWeight = '700';
    reagentLabel.style.margin = '12px 0 6px';
    reagentLabel.textContent = '🧪 菌剂、黑水与特色补种';
    card.appendChild(reagentLabel);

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
        ctx.audio.initOnGesture();
        const msg = ctx.eco.applyPlayMicrobeOrReagent(rg.kind);
        if (rg.kind !== 'tannin' && ctx.world.recipe.microbePioneers.indexOf(rg.kind) === -1) {
          ctx.world.recipe.microbePioneers.push(rg.kind);
        }
        ctx.audio.playMicrobeDrop();
        ctx.showToast(msg);
        ctx.persistPlaySlot(ctx.activeSaveSlot, true);
        ctx.renderHud();
      });
      reagentRow.appendChild(rb);
    }
    const lateFloras: Array<{ id: StarterFloraId; label: string; wx: number; wy: number }> = [
      { id: 'orchid', label: '🦋补石斛兰', wx: 188, wy: 122 },
      { id: 'bromeliad', label: '🌺补积水凤梨', wx: 360, wy: 146 },
      { id: 'flytrap', label: '🪲补捕蝇草', wx: 264, wy: 186 },
      { id: 'monstera', label: '🌿补龟背竹', wx: 52, wy: 74 },
      { id: 'pitcher', label: '🪴补猪笼草', wx: 468, wy: 68 },
    ];
    for (const lf of lateFloras) {
      if (ctx.world.recipe.starterFlora.indexOf(lf.id) === -1) {
        const lb = document.createElement('button');
        lb.id = `btn-play-flora-${lf.id}`;
        lb.className = 'opt-pill';
        lb.textContent = lf.label;
        lb.addEventListener('click', () => {
          ctx.audio.initOnGesture();
          const res = ctx.eco.placeFloraSeedAt(lf.id, lf.wx, lf.wy);
          if (res.ok) {
            ctx.world.recipe.starterFlora.push(lf.id);
            ctx.audio.playPlantSilt();
            ctx.persistPlaySlot(ctx.activeSaveSlot, true);
          }
          ctx.showToast(res.hint);
          ctx.renderHud();
        });
        reagentRow.appendChild(lb);
      }
    }
    card.appendChild(reagentRow);

    const closeSupply = document.createElement('button');
    closeSupply.className = 'pill-btn';
    closeSupply.style.marginTop = '12px';
    closeSupply.textContent = '关闭生态补给';
    closeSupply.addEventListener('click', () => {
      ctx.session.supplyModalOpen = false;
      ctx.renderHud();
    });
    card.appendChild(closeSupply);
    backdrop.appendChild(card);
    ctx.hudRoot.appendChild(backdrop);
  }

  if (ctx.session.backwallModalOpen) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop hud-interactive';
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) {
        ctx.session.backwallModalOpen = false;
        ctx.renderHud();
      }
    });
    const card = document.createElement('div');
    card.className = 'modal-card';
    card.style.maxWidth = '500px';

    const title = document.createElement('div');
    title.className = 'modal-title';
    title.textContent = '🏔 立体背板与岩缝造景';
    card.appendChild(title);

    const curBw = resolveBackWallStyle(ctx.world.recipe.hardscape, ctx.world.recipe.backWallStyle);
    const curUw = resolveUpperWaterStyle(ctx.world.recipe.flowLevel, ctx.world.recipe.upperWaterStyle);

    const bwLabel = document.createElement('div');
    bwLabel.style.fontSize = '11.5px';
    bwLabel.style.fontWeight = '700';
    bwLabel.style.margin = '8px 0 6px';
    bwLabel.textContent = '🪨 背板材质';
    card.appendChild(bwLabel);

    const bwRow = document.createElement('div');
    bwRow.className = 'genesis-options';
    const bwStyles: BackWallStyle[] = ['bark_fiber', 'slate_cliff', 'volcanic_wall'];
    for (const st of bwStyles) {
      const btn = document.createElement('button');
      btn.id = `btn-backwall-style-${st}`;
      btn.className = `opt-pill${curBw === st ? ' active' : ''}`;
      btn.textContent = BACK_WALL_STYLE_META[st].label;
      btn.addEventListener('click', () => {
        ctx.rebuildBackWallLive(st, undefined);
        ctx.audio.playHardscapeDrop();
        ctx.showToast(`🪨 已切换立体背板：${BACK_WALL_STYLE_META[st].label}（${BACK_WALL_STYLE_META[st].shortDesc}）`);
        ctx.renderHud();
      });
      bwRow.appendChild(btn);
    }
    card.appendChild(bwRow);

    const uwLabel = document.createElement('div');
    uwLabel.style.fontSize = '11.5px';
    uwLabel.style.fontWeight = '700';
    uwLabel.style.margin = '12px 0 6px';
    uwLabel.textContent = '💧 高位水脉样式';
    card.appendChild(uwLabel);

    const uwRow = document.createElement('div');
    uwRow.className = 'genesis-options';
    const uwStyles: UpperWaterStyle[] = ['high_cascade', 'seep_curtain', 'mist_dry'];
    for (const st of uwStyles) {
      const btn = document.createElement('button');
      btn.id = `btn-upper-water-${st}`;
      btn.className = `opt-pill${curUw === st ? ' active' : ''}`;
      btn.textContent = UPPER_WATER_STYLE_META[st].label;
      btn.addEventListener('click', () => {
        ctx.rebuildBackWallLive(undefined, st);
        ctx.audio.playWaterDrop();
        ctx.showToast(`💧 已切换高位水脉：${UPPER_WATER_STYLE_META[st].label}（${UPPER_WATER_STYLE_META[st].shortDesc}）`);
        ctx.renderHud();
      });
      uwRow.appendChild(btn);
    }
    card.appendChild(uwRow);

    const plantLabel = document.createElement('div');
    plantLabel.style.fontSize = '11.5px';
    plantLabel.style.fontWeight = '700';
    plantLabel.style.margin = '12px 0 6px';
    plantLabel.textContent = `🌿 背板岩缝植栽（已植 ${ctx.wallPlants.length}/${ctx.world.wallAnchors.length} 处）`;
    card.appendChild(plantLabel);

    const plantToggleBtn = document.createElement('button');
    plantToggleBtn.id = 'btn-wall-planting';
    plantToggleBtn.className = `opt-pill${ctx.session.wallPlantingMode ? ' active' : ''}`;
    plantToggleBtn.textContent = ctx.session.wallPlantingMode ? '✓ 退出岩缝植栽模式' : '✨ 进入背板岩缝植栽（点亮发光岩缝）';
    plantToggleBtn.addEventListener('click', () => {
      ctx.session.wallPlantingMode = !ctx.session.wallPlantingMode;
      ctx.renderer.setWallPlantingMode(ctx.session.wallPlantingMode);
      ctx.session.backwallModalOpen = false;
      ctx.showToast(
        ctx.session.wallPlantingMode
          ? '✨ 背板岩缝已亮起微光：选底部植物，直接轻点背板发光岩缝即可栽种'
          : '已关闭背板岩缝植栽模式'
      );
      ctx.renderHud();
    });
    card.appendChild(plantToggleBtn);

    const closeBw = document.createElement('button');
    closeBw.className = 'pill-btn';
    closeBw.style.marginTop = '12px';
    closeBw.textContent = '关闭背板造景';
    closeBw.addEventListener('click', () => {
      ctx.session.backwallModalOpen = false;
      ctx.renderHud();
    });
    card.appendChild(closeBw);
    backdrop.appendChild(card);
    ctx.hudRoot.appendChild(backdrop);
  }

  if (ctx.session.postcardDataUrl) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop hud-interactive';
    const card = document.createElement('div');
    card.className = 'postcard-card';
    ctx.addSheetGrabberAndDismiss(backdrop, card, () => {
      ctx.session.postcardDataUrl = null;
      ctx.renderHud();
    });

    const img = document.createElement('img');
    img.className = 'postcard-preview';
    img.src = ctx.session.postcardDataUrl;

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
      fb.className = `opt-pill${ctx.getPostcardType() === fmt.id ? ' active' : ''}`;
      fb.textContent = fmt.label;
      fb.addEventListener('click', () => {
        ctx.setPostcardType(fmt.id);
        ctx.session.postcardDataUrl = ctx.renderer.exportPostcard(ctx.getPostcardType(), ctx.buildPostcardMeta());
        ctx.renderHud();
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
      if (!ctx.session.postcardDataUrl) return;
      const ok = await platformBridge.saveImageDataUrl(ctx.session.postcardDataUrl, `micro_rainforest_${ctx.getPostcardType()}.png`);
      ctx.showToast(ok ? '已保存高清生态成果图' : '请长按图片保存');
    });

    const shareBtn = document.createElement('button');
    shareBtn.id = 'btn-postcard-share';
    shareBtn.className = 'pill-btn';
    shareBtn.textContent = '📕 发笔记';
    shareBtn.addEventListener('click', async () => {
      if (!ctx.session.postcardDataUrl) return;
      const ok = await platformBridge.postNoteWithImage(
        ctx.session.postcardDataUrl,
        `${ctx.world.recipe.name} · 微境生态缸`,
        `我在微境雨林养护第 ${Math.floor(ctx.simDay)} 日，甜点评分 ${ctx.lastSweetSpotScore}，已收集 ${ctx.wondersUnlocked.length}/18 项生态奇观！`
      );
      ctx.showToast(ok ? '已唤起小红书发布器' : '已生成成果图（请在小红书小程序内一键发笔记）');
    });

    const closeBtn = document.createElement('button');
    closeBtn.id = 'btn-postcard-close';
    closeBtn.className = 'pill-btn';
    closeBtn.textContent = '关闭';
    closeBtn.addEventListener('click', () => {
      ctx.session.postcardDataUrl = null;
      ctx.renderHud();
    });

    row.appendChild(saveBtn);
    row.appendChild(shareBtn);
    row.appendChild(closeBtn);
    card.appendChild(img);
    card.appendChild(fmtBar);
    card.appendChild(row);
    backdrop.appendChild(card);
    ctx.hudRoot.appendChild(backdrop);
  }
}
