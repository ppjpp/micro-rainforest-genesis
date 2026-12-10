import type { AudioEngine } from '../audio/AudioEngine';
import type { PlaySessionState } from '../app/SessionState';
import { getGenesisStepPlainGuide } from '../data/OnboardingGuide';
import { resolveBackWallStyle, type BackWallStyle } from '../engine/LivingBackWall';
import { getStep7EvolutionAct, type CyclingSnapshot, type CyclingTimeScale } from '../genesis/CyclingEngine';
import type { GenesisController } from '../genesis/GenesisController';
import { STEP6_FLORA_CAPS, type EcosystemEngine } from '../pixel/EcosystemEngine';
import type { LightingPreset } from '../pixel/palette';
import type { BakedWorld } from '../pixel/WorldBaker';
import type {
  BackdropMood,
  DrainageType,
  EnclosureType,
  FlowLevel,
  FocalFeature,
  HardscapeType,
  MicrobePioneer,
  RecipeChemistrySummary,
  StarterFaunaId,
  StarterFloraId,
  SubstrateType,
  TankDeskStyle,
  WaterSourceType,
} from '../pixel/WorldRecipe';

export interface CyclingDomRefs {
  timelapseBannerEl: HTMLElement | null;
  cyclingChartCanvas: HTMLCanvasElement | null;
  cyclingMetricNh3El: HTMLElement | null;
  cyclingMetricNo2El: HTMLElement | null;
  cyclingMetricNo3El: HTMLElement | null;
  cyclingMetricO2PhEl: HTMLElement | null;
  cyclingTipEl: HTMLElement | null;
  cyclingAlertEl: HTMLElement | null;
  cyclingBtnNitrifierEl: HTMLButtonElement | null;
  cyclingBtnWaterChangeEl: HTMLButtonElement | null;
  cyclingBtnCleanupEl: HTMLButtonElement | null;
  cyclingCausalEl: HTMLElement | null;
  cyclingLaunchBtnEl: HTMLButtonElement | null;
}

export function createCyclingDomRefs(): CyclingDomRefs {
  return {
    timelapseBannerEl: null,
    cyclingChartCanvas: null,
    cyclingMetricNh3El: null,
    cyclingMetricNo2El: null,
    cyclingMetricNo3El: null,
    cyclingMetricO2PhEl: null,
    cyclingTipEl: null,
    cyclingAlertEl: null,
    cyclingBtnNitrifierEl: null,
    cyclingBtnWaterChangeEl: null,
    cyclingBtnCleanupEl: null,
    cyclingCausalEl: null,
    cyclingLaunchBtnEl: null,
  };
}

export function resetCyclingDomRefs(refs: CyclingDomRefs): void {
  refs.timelapseBannerEl = null;
  refs.cyclingChartCanvas = null;
  refs.cyclingMetricNh3El = null;
  refs.cyclingMetricNo2El = null;
  refs.cyclingMetricNo3El = null;
  refs.cyclingMetricO2PhEl = null;
  refs.cyclingTipEl = null;
  refs.cyclingAlertEl = null;
  refs.cyclingBtnNitrifierEl = null;
  refs.cyclingBtnWaterChangeEl = null;
  refs.cyclingBtnCleanupEl = null;
  refs.cyclingCausalEl = null;
  refs.cyclingLaunchBtnEl = null;
}

export interface GenesisHudContext {
  hudRoot: HTMLElement;
  genesis: GenesisController;
  world: BakedWorld;
  eco: EcosystemEngine;
  audio: AudioEngine;
  session: PlaySessionState;
  cyclingDom: CyclingDomRefs;
  hasNonEmptySlots: boolean;
  setLastTimelapseDoneRendered: (done: boolean) => void;
  rebakeGenesisWorld: (preserveMoss?: boolean) => void;
  updateCyclingTelemetryDom: (snap: CyclingSnapshot) => void;
  showToast: (msg: string) => void;
  showImpactCard: (
    label: string,
    prevChem: RecipeChemistrySummary,
    nextChem: RecipeChemistrySummary
  ) => void;
  swapToShowcaseWorld: () => void;
  launchPlayWorld: () => void;
  renderWorldSlotsModal: (context: 'play' | 'showcase' | 'genesis') => void;
  renderHud: () => void;
}

export function renderGenesisHudView(ctx: GenesisHudContext): void {
  const step = ctx.genesis.stepIndex;
  const chem = ctx.genesis.getChemistry();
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
  if (step === 7) {
    const s7 = ctx.genesis.getCyclingSnapshot();
    const s7DayLabel = s7.isCycled && s7.day >= 14 ? '已完成 · 第 14 日' : `第 ${s7.dayInt}/14 日`;
    subEl.id = 'step7-header-sub';
    subEl.textContent = `${s7DayLabel} · 养水小观察`;
  } else {
    subEl.textContent = guide.title;
  }
  badge.appendChild(titleEl);
  badge.appendChild(subEl);

  const actions = document.createElement('div');
  actions.className = 'top-actions';
  if (step === 7) {
    const trialBar = document.createElement('div');
    trialBar.className = 'trial-light-bar';
    const activeLight: LightingPreset =
      ctx.session.step7TrialLight ?? (ctx.genesis.getCyclingSnapshot().lightDimmed ? 'dusk' : 'day');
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
        ctx.audio.initOnGesture();
        ctx.session.step7TrialLight = opt.id;
        ctx.eco.lighting = opt.id;
        ctx.audio.playGlassTap();
        ctx.showToast(`${opt.toast}（纯预览试灯，不影响下方抑藻速率）`);
        ctx.renderHud();
      });
      trialBar.appendChild(lb);
    }
    actions.appendChild(trialBar);
  }
  if (ctx.hasNonEmptySlots) {
    const loadBtn = document.createElement('button');
    loadBtn.id = 'btn-genesis-load-save';
    loadBtn.className = 'pill-btn';
    loadBtn.textContent = '📂 读档';
    loadBtn.addEventListener('click', () => {
      ctx.audio.initOnGesture();
      ctx.session.worldMenuOpen = true;
      ctx.renderHud();
    });
    actions.appendChild(loadBtn);
  }
  const viewBtn = document.createElement('button');
  viewBtn.className = 'pill-btn';
  viewBtn.textContent = '🎞 重看示范缸';
  viewBtn.addEventListener('click', () => ctx.swapToShowcaseWorld());
  actions.appendChild(viewBtn);

  top.appendChild(badge);
  top.appendChild(actions);
  ctx.hudRoot.appendChild(top);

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

  const body = document.createElement('div');
  body.className = 'genesis-body';
  sheet.appendChild(body);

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
      ctx.audio.initOnGesture();
      const prevChem = ctx.genesis.getChemistry();
      onClick();
      const nextChem = ctx.genesis.getChemistry();
      ctx.showImpactCard(label, prevChem, nextChem);
      ctx.renderHud();
    });
    targetRow.appendChild(b);
  };

  const makeOpt = (label: string, active: boolean, onClick: () => void, btnId?: string) =>
    makeOptInto(opts, label, active, onClick, btnId);

  if (step === 1) {
    desc.textContent = `${guide.plainSubtitle} ${guide.gestureHint}`;
    body.appendChild(desc);

    appendGroupLabel(body, '① 挑一个玻璃缸（默认开放双灯架）');
    const vesselRow = document.createElement('div');
    vesselRow.className = 'genesis-options';
    const vessels: Array<{ id: EnclosureType; label: string }> = [
      { id: 'open', label: '🌿 敞口双吊灯 (推荐)' },
      { id: 'semi_closed', label: '🫧 半密闭温室盖' },
      { id: 'deep_stream', label: '🐟 深水溪流方缸' },
    ];
    for (const v of vessels) {
      makeOptInto(vesselRow, v.label, ctx.genesis.recipe.enclosure === v.id, () => {
        ctx.genesis.setEnclosure(v.id);
        ctx.audio.playGlassTap();
      });
    }
    body.appendChild(vesselRow);

    appendGroupLabel(body, '② 选桌面展台风格');
    const deskRow = document.createElement('div');
    deskRow.className = 'genesis-options';
    const activeDesk: TankDeskStyle = ctx.genesis.recipe.deskStyle ?? 'oak_desk';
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
          ctx.genesis.setDeskStyle(dk.id);
          ctx.world.recipe.deskStyle = dk.id;
          ctx.audio.playGlassTap();
        },
        `btn-desk-${dk.id}`
      );
    }
    body.appendChild(deskRow);

    appendGroupLabel(body, '③ 选一片远方森林');
    const moodRow = document.createElement('div');
    moodRow.className = 'genesis-options';
    const moods: Array<{ id: BackdropMood; label: string }> = [
      { id: 'emerald_mist', label: '🌿 晨雾翡翠林' },
      { id: 'azure_cavern', label: '💎 秘境幽蓝谷' },
      { id: 'amber_amazon', label: '🍂 琥珀亚马逊' },
      { id: 'starlight_grotto', label: '✨ 幽光菌窟' },
    ];
    for (const md of moods) {
      makeOptInto(moodRow, md.label, ctx.genesis.recipe.backdropMood === md.id, () => {
        ctx.genesis.setBackdropMood(md.id);
        ctx.audio.playGlassTap();
      });
    }
    body.appendChild(moodRow);

    if (ctx.genesis.recipe.enclosure === 'semi_closed') {
      const slRow = document.createElement('div');
      slRow.className = 'genesis-slider-row';
      const lbl = document.createElement('span');
      lbl.textContent = `顶盖透气缝：${ctx.genesis.recipe.lidOpenPct}%（越敞越透气）`;
      const rng = document.createElement('input');
      rng.type = 'range';
      rng.min = '0';
      rng.max = '100';
      rng.value = String(ctx.genesis.recipe.lidOpenPct);
      rng.addEventListener('input', () => {
        ctx.genesis.setLidOpenPct(Number(rng.value));
        const updatedChem = ctx.genesis.getChemistry();
        ctx.eco.baseHumidity = updatedChem.baseHumidity;
        ctx.eco.humidityPct = updatedChem.baseHumidity;
        ctx.eco.moldRisk = updatedChem.moldRisk;
        lbl.textContent = `顶盖透气缝：${ctx.genesis.recipe.lidOpenPct}%（空气湿度约 ${updatedChem.baseHumidity}%）`;
      });
      slRow.appendChild(lbl);
      slRow.appendChild(rng);
      body.appendChild(slRow);
    }
  } else if (step === 2) {
    const doneCount = 16 - chem.thinDrainageCount;
    desc.textContent =
      chem.thinDrainageCount > 0
        ? `${guide.plainSubtitle} ${guide.gestureHint}（已铺 ${doneCount}/16，还差 ${chem.thinDrainageCount} 处）`
        : `✓ 缸底透气石层已全部铺满！水根呼吸顺畅。`;
    body.appendChild(desc);
    appendGroupLabel(body, guide.optionGroups[0]?.label || '① 选底层透气石料');
    const drs: Array<{ id: DrainageType; label: string }> = [
      { id: 'volcanic_pumice', label: '🌋 火山轻石 (最易养清推荐)' },
      { id: 'ceramsite', label: '🟠 高烧陶粒 (温和稳水)' },
      { id: 'coral_gravel', label: '🐚 珊瑚骨 (适合螺壳硬水)' },
    ];
    for (const d of drs) {
      makeOpt(d.label, ctx.genesis.recipe.drainage === d.id, () => {
        ctx.genesis.setDrainage(d.id);
        ctx.audio.playGravelPour();
      });
    }
    appendGroupLabel(body, '② 选过滤夹层（晶澈净水 vs 原生黑水二选一）');
    const carbonRow = document.createElement('div');
    carbonRow.className = 'genesis-options';
    makeOptInto(
      carbonRow,
      ctx.genesis.recipe.activatedCarbon ? '✓ 🖤 夹层活性炭（水体晶澈·吸走单宁）' : '🖤 夹层活性炭（水体晶澈·吸走单宁）',
      ctx.genesis.recipe.activatedCarbon,
      () => {
        ctx.genesis.setActivatedCarbon(true);
        ctx.audio.playGravelPour();
        ctx.showToast('🖤 已铺入活性炭层：水体将高度晶澈，但无法养成琥珀黑水');
      },
      'btn-carbon-on'
    );
    makeOptInto(
      carbonRow,
      !ctx.genesis.recipe.activatedCarbon ? '✓ 🍂 原生腐殖护水（琥珀黑水·护红草）' : '🍂 原生腐殖护水（琥珀黑水·护红草）',
      !ctx.genesis.recipe.activatedCarbon,
      () => {
        ctx.genesis.setActivatedCarbon(false);
        ctx.audio.playGravelPour();
        ctx.showToast('🍂 保留原生无炭底床：沉木单宁自然溶出，红草与鱼虾更显色');
      },
      'btn-carbon-off'
    );
    body.appendChild(carbonRow);
    makeOpt(ctx.genesis.drainageFill >= 0.99 ? '✓ 已铺满底部' : '🪨 一键帮我铺满', ctx.genesis.drainageFill >= 0.99, () => {
      ctx.genesis.fillDrainageAll();
      ctx.audio.playGravelPour();
    });
    body.appendChild(opts);
  } else if (step === 3) {
    const isSubstrateFlat = !ctx.genesis.recipe.sculptOffsets.some((v) => Math.abs(v) > 0.2);
    if (!ctx.genesis.step3SubstrateSelected) {
      desc.textContent = '👇 请先挑一种底泥倾倒进缸底，选好后再用手指抹出高低地形。';
    } else {
      desc.textContent = isSubstrateFlat
        ? `✓ 已铺好底泥！直接在画布泥床划涂出高坡与小溪谷。`
        : `✓ 已捏出你的溪谷地形，可继续微调或进入下一步。`;
    }
    body.appendChild(desc);
    appendGroupLabel(body, '① 选一层泥土底床（点选看铺沙动画）');
    const subs: Array<{ id: SubstrateType; label: string }> = [
      { id: 'river_sand', label: '🏖 纯净溪沙 (水清少长藻)' },
      { id: 'aquasoil', label: '⚫ 火山黑土 (肥沃助长水草)' },
      { id: 'humus_akadama', label: '🟤 腐殖赤玉泥 (适合苔藓兰花)' },
    ];
    for (const s of subs) {
      const active = ctx.genesis.step3SubstrateSelected && ctx.genesis.recipe.substrate === s.id;
      makeOpt(active ? `✓ ${s.label}` : s.label, active, () => {
        ctx.genesis.setSubstrate(s.id);
        ctx.audio.playSandSculpt();
      });
    }
    if (ctx.genesis.step3SubstrateSelected) {
      makeOpt(isSubstrateFlat ? '🏔 已拉平' : '🏔 一键拉平重新塑形', isSubstrateFlat, () => {
        ctx.genesis.flattenSubstrate();
        ctx.genesis.needsRebake = false;
        ctx.rebakeGenesisWorld(false);
        ctx.audio.playSandSculpt();
        ctx.showToast('🏔 已将底泥重新拉平');
      });
    }
    body.appendChild(opts);
  } else if (step === 4) {
    desc.textContent = !ctx.genesis.step4HardscapeSelected
      ? '👇 挑一块木石骨架放进缸里，看看它缓缓落座的造景氛围。'
      : '✓ 骨架已就位！可换不同木石、调整瀑布左右位置，或轻拖画布微移。';
    body.appendChild(desc);
    appendGroupLabel(body, '① 挑一块主心骨木石（点选落座入景）');
    const hardRow = document.createElement('div');
    hardRow.className = 'genesis-options';
    const hards: Array<{ id: HardscapeType; label: string }> = [
      { id: 'azalea_wood', label: '🪵 盘根沉木 (柔美温润水色)' },
      { id: 'seiryu_cliff', label: '⛰ 青龙石峡谷 (硬朗峭壁)' },
      { id: 'lava_cavern', label: '🌋 火山溶洞 (虾蛙最爱躲藏)' },
    ];
    for (const h of hards) {
      const active = ctx.genesis.step4HardscapeSelected && ctx.genesis.recipe.hardscape === h.id;
      makeOptInto(hardRow, active ? `✓ ${h.label}` : h.label, active, () => {
        ctx.genesis.setHardscape(h.id);
        ctx.genesis.spawnHardscapeDust(ctx.world.waterfallX);
        ctx.audio.playHardscapeDrop();
      });
    }
    body.appendChild(hardRow);

    appendGroupLabel(body, '② 选小瀑布从哪边流下来');
    const layoutRow = document.createElement('div');
    layoutRow.className = 'genesis-options';
    const layouts: Array<{ v: 0 | 1 | 2; label: string }> = [
      { v: 0, label: '左侧飞瀑' },
      { v: 1, label: '中央双瀑' },
      { v: 2, label: '右侧幽涧' },
    ];
    for (const ly of layouts) {
      makeOptInto(layoutRow, ly.label, ctx.genesis.recipe.hardscapeVariant === ly.v, () => {
        ctx.genesis.setHardscapeVariant(ly.v);
        ctx.genesis.spawnHardscapeDust(ctx.world.waterfallX);
        ctx.audio.playHardscapeDrop();
      });
    }
    body.appendChild(layoutRow);

    appendGroupLabel(body, '③ 选缸里最吸睛的主景焦点');
    const focalRow = document.createElement('div');
    focalRow.className = 'genesis-options';
    const focals: Array<{ id: FocalFeature; label: string }> = [
      { id: 'tiered_falls', label: '🌊 叠瀑水潭' },
      { id: 'wood_arch', label: '🌉 古木拱桥' },
      { id: 'grotto_pool', label: '🕳 荧光石窟' },
    ];
    for (const fc of focals) {
      makeOptInto(focalRow, fc.label, ctx.genesis.recipe.focalFeature === fc.id, () => {
        ctx.genesis.setFocalFeature(fc.id);
        ctx.genesis.spawnHardscapeDust(ctx.world.waterfallX);
        ctx.audio.playHardscapeDrop();
      });
    }
    body.appendChild(focalRow);

    appendGroupLabel(body, '④ 选立体背板材质（低饱和景深协调，可随心换搭）');
    const wallRow = document.createElement('div');
    wallRow.className = 'genesis-options';
    const recommendedWall = resolveBackWallStyle(ctx.genesis.recipe.hardscape);
    const activeWall = resolveBackWallStyle(ctx.genesis.recipe.hardscape, ctx.genesis.recipe.backWallStyle);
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
          ctx.genesis.setBackWallStyle(bw.id);
          ctx.audio.playHardscapeDrop();
        },
        `btn-step4-backwall-${bw.id}`
      );
    }
    body.appendChild(wallRow);
  } else if (step === 5) {
    desc.textContent =
      ctx.genesis.waterFillLevel >= 0.99
        ? `✓ 水位已注满，下面可以切换瀑布水流快慢！`
        : `${guide.plainSubtitle} 当前水位 ${Math.round(ctx.genesis.waterFillLevel * 100)}%。`;
    body.appendChild(desc);
    appendGroupLabel(body, '① 选注入什么样的水');
    const waterSources: Array<{ id: WaterSourceType; label: string }> = [
      { id: 'rainwater', label: '🌧 柔软雨水 (适合灯鱼小青蛙)' },
      { id: 'spring_mineral', label: '💧 矿泉溪水 (清透显螺甲)' },
    ];
    for (const ws of waterSources) {
      const wb = document.createElement('button');
      wb.className = `pill-btn${ctx.genesis.recipe.waterSource === ws.id ? ' active' : ''}`;
      wb.textContent = ws.label;
      wb.addEventListener('click', () => {
        ctx.audio.initOnGesture();
        ctx.genesis.setWaterSource(ws.id);
        ctx.showToast(
          ws.id === 'rainwater'
            ? '🌧 雨水 · 温润茶翠水色，柔和低矿适合鱼蛙'
            : '💧 矿泉溪水 · 清冽琉璃蓝水色，光斑晶透'
        );
        ctx.renderHud();
      });
      opts.appendChild(wb);
    }
    body.appendChild(opts);

    const valve = document.createElement('button');
    valve.id = 'btn-fill-valve';
    valve.className = `hold-valve-btn${ctx.genesis.isFillingWater ? ' active' : ''}`;
    valve.textContent =
      ctx.genesis.waterFillLevel >= 0.99
        ? '✓ 水位已满（下方调节瀑布快慢）'
        : `👇 长按这里注水成瀑 (${Math.round(ctx.genesis.waterFillLevel * 100)}%)`;
    const startHold = (e: Event) => {
      e.preventDefault();
      ctx.audio.initOnGesture();
      ctx.genesis.setFillingWater(true);
      valve.classList.add('active');
      ctx.audio.setWaterFillFlow(1);
    };
    const endHold = () => {
      if (!ctx.genesis.isFillingWater) return;
      ctx.genesis.setFillingWater(false);
      valve.classList.remove('active');
      ctx.audio.setWaterFillFlow(0);
      ctx.renderHud();
    };
    valve.addEventListener('pointerdown', startHold);
    valve.addEventListener('pointerup', endHold);
    valve.addEventListener('pointerleave', endHold);
    valve.addEventListener('pointercancel', endHold);
    body.appendChild(valve);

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
      fb.className = `pill-btn${ctx.genesis.recipe.flowLevel === fl.id ? ' active' : ''}`;
      fb.textContent = fl.label;
      fb.addEventListener('click', () => {
        ctx.audio.initOnGesture();
        ctx.genesis.setFlowLevel(fl.id);
        ctx.eco.flowIntensity = fl.id === 'rapids' ? 1.5 : fl.id === 'waterfall_mid' ? 1.0 : 0.35;
        if (ctx.genesis.waterFillLevel < 0.08) {
          ctx.showToast(`已设「${fl.label}」，长按上方水阀注水看实景`);
        } else {
          ctx.showToast(
            fl.id === 'rapids'
              ? '🌊 高氧急流 · 溶氧最足，适合喜氧鱼虾'
              : fl.id === 'waterfall_mid'
                ? '🌊 中速秘瀑 · 溪瀑潺潺，溶氧均衡'
                : '🌊 静潭微流 · 水面如镜，倒影最安静'
          );
        }
        ctx.renderHud();
      });
      flowOpts.appendChild(fb);
    }
    body.appendChild(flowOpts);
  } else if (step === 6) {
    const floraCount = ctx.genesis.recipe.starterFlora.length;
    const heldCount = ctx.session.activeStep6Seedling ? ctx.eco.getStep6FloraCount(ctx.session.activeStep6Seedling) : 0;
    const heldCap = ctx.session.activeStep6Seedling ? STEP6_FLORA_CAPS[ctx.session.activeStep6Seedling] : 0;
    desc.textContent = ctx.session.activeStep6Seedling
      ? `👆 正在点种当前幼苗（${heldCount}/${heldCap}）：轻点缸内对应位置添加或挪位，再点下方按钮可移出此品种。`
      : floraCount > 0 || ctx.genesis.mossStrokes > 0
        ? `✓ 已选 ${floraCount}/${ctx.genesis.maxCuratedFlora} 种花草、涂抹 ${ctx.genesis.mossStrokes} 处绿苔（主景限2株 · 点缀限3株 · 水草限5丛）。`
        : `👇 第 6 步从一片空白开始：滴加益生菌、精选至多 ${ctx.genesis.maxCuratedFlora} 种花草并在画布点种（主景限2株 · 点缀限3株 · 水草限5丛）！`;
    body.appendChild(desc);

    appendGroupLabel(body, '① 滴几份净水小帮手（不加会有浑水或发霉差异）');
    const micRow = document.createElement('div');
    micRow.className = 'genesis-options';
    const mics: Array<{ id: MicrobePioneer; label: string }> = [
      { id: 'nitrifier', label: '🧪 透明益生菌 (更快养清)' },
      { id: 'springtail', label: '🪲 小白跳虫 (压制白霉)' },
      { id: 'biolum_spore', label: '🍄 萤光小菇 (夜里发光)' },
    ];
    for (const m of mics) {
      const active = ctx.genesis.recipe.microbePioneers.indexOf(m.id) !== -1;
      makeOptInto(micRow, active ? `✓ ${m.label}` : m.label, active, () => {
        const added = ctx.genesis.toggleMicrobePioneer(m.id);
        ctx.audio.playMicrobeDrop();
        ctx.showToast(
          added
            ? `✓ 已滴入「${m.label.split(' ')[1]}」，微粒正飘落菌床`
            : `已暂缓添加「${m.label.split(' ')[1]}」（可在第 7 步感受差异）`
        );
      });
    }
    body.appendChild(micRow);

    const upperIds: StarterFloraId[] = ['orchid', 'bromeliad', 'monstera', 'pitcher'];
    const upperCount = ctx.genesis.recipe.starterFlora.filter((id) => upperIds.indexOf(id) !== -1).length;
    const lowerCount = floraCount - upperCount;
    appendGroupLabel(
      body,
      `② 精选花草 (${floraCount}/${ctx.genesis.maxCuratedFlora}) · 上层冠层 ${upperCount} · 水下/岸边 ${lowerCount}`
    );
    if (floraCount > 0 && upperCount === 0) {
      const nudge = document.createElement('div');
      nudge.className = 'genesis-desc';
      nudge.textContent = '💡 缸顶暂时空旷，建议至少点选 1 株「顶层冠层」花草让上下层次更饱满';
      body.appendChild(nudge);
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
      appendGroupLabel(body, grp.groupLabel);
      const floraRow = document.createElement('div');
      floraRow.className = 'genesis-options';
      for (const f of grp.items) {
        const active = ctx.genesis.recipe.starterFlora.indexOf(f.id) !== -1;
        const holding = ctx.session.activeStep6Seedling === f.id;
        const spCount = ctx.eco.getStep6FloraCount(f.id);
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
          ctx.audio.initOnGesture();
          if (active && ctx.session.activeStep6Seedling === f.id) {
            ctx.genesis.toggleStarterFlora(f.id, true);
            ctx.session.activeStep6Seedling = null;
            ctx.eco.removeStep6FloraSpecies(f.id);
            ctx.showToast(`已从首发阵容移出「${shortName}」（其他已种植物保持不变）`);
          } else {
            const res = active
              ? 'added'
              : ctx.genesis.addStarterFloraIfRoom(f.id, true);
            if (res === 'full') {
              ctx.showToast(`首发苗床限选 ${ctx.genesis.maxCuratedFlora} 种以保美感！再点已选种类可移出腾位`);
              return;
            }
            ctx.session.activeStep6Seedling = f.id;
            if (f.id === 'carpet') ctx.genesis.needsRebake = true;
            ctx.eco.ensureStep6FloraSeeded(
              f.id,
              ctx.genesis.recipe.microbePioneers.indexOf('biolum_spore') !== -1
            );
            const nowCount = ctx.eco.getStep6FloraCount(f.id);
            ctx.audio.playPlantSilt();
            ctx.showToast(`已拿起「${shortName}」(${nowCount}/${spCap}) · 轻点缸内可继续点种或挪位`);
          }
          ctx.renderHud();
        });
        floraRow.appendChild(fb);
      }
      body.appendChild(floraRow);
    }
    const presetRow = document.createElement('div');
    presetRow.className = 'genesis-options';
    const autoBtn = document.createElement('button');
    autoBtn.id = 'btn-step6-classic';
    autoBtn.className = 'pill-btn primary-glow';
    autoBtn.textContent = '✨ 一键上下层次经典搭配';
    autoBtn.addEventListener('click', () => {
      ctx.audio.initOnGesture();
      ctx.genesis.applyClassicFloraPreset();
      ctx.session.activeStep6Seedling = null;
      ctx.eco.applyStarterFlora(
        ctx.genesis.recipe.starterFlora,
        false,
        ctx.genesis.recipe.microbePioneers.indexOf('biolum_spore') !== -1
      );
      ctx.audio.playPlantSilt();
      ctx.showToast('✨ 已帮你配好「红宫廷 + 小水榕 + 凤梨 + 兰花」上下立体搭配');
      ctx.renderHud();
    });
    presetRow.appendChild(autoBtn);
    body.appendChild(presetRow);
  } else {
    const snap = ctx.genesis.getCyclingSnapshot();
    const actInfo = getStep7EvolutionAct(snap.day, snap.isCycled);
    const dayBadgeText = snap.isCycled && snap.day >= 14 ? '已完成 · 第 14 日' : `第 ${snap.dayInt}/14 日`;
    ctx.session.step7LastRenderedAct = actInfo.act;
    ctx.setLastTimelapseDoneRendered(snap.isCycled && snap.day >= 11);

    const topRow = document.createElement('div');
    topRow.className = 'cycling-top-row';
    const banner = document.createElement('div');
    banner.className = 'timelapse-banner';
    banner.textContent = `${actInfo.badge} · ${dayBadgeText} · ${actInfo.diary}`;
    ctx.cyclingDom.timelapseBannerEl = banner;

    const dial = document.createElement('div');
    dial.className = 'time-dial';
    const scales: CyclingTimeScale[] = [1, 10, 60];
    for (const sc of scales) {
      const db = document.createElement('button');
      db.id = `btn-cycle-${sc}x`;
      db.className = `opt-pill${snap.timeScale === sc ? ' active' : ''}`;
      db.textContent = `${sc}×`;
      db.addEventListener('click', () => {
        ctx.audio.initOnGesture();
        ctx.genesis.setCyclingTimeScale(sc);
        ctx.audio.playMossTap();
        ctx.renderHud();
      });
      dial.appendChild(db);
    }
    const labToggleBtn = document.createElement('button');
    labToggleBtn.id = 'btn-step7-toggle-lab';
    labToggleBtn.className = `opt-pill${ctx.session.step7LabOpen ? ' active' : ''}`;
    labToggleBtn.textContent = ctx.session.step7LabOpen ? '🔬 收起数据' : '🔬 专业数据';
    labToggleBtn.addEventListener('click', () => {
      ctx.audio.initOnGesture();
      ctx.session.step7LabOpen = !ctx.session.step7LabOpen;
      ctx.audio.playGlassTap();
      ctx.renderHud();
    });
    dial.appendChild(labToggleBtn);
    topRow.appendChild(banner);
    topRow.appendChild(dial);
    body.appendChild(topRow);

    const ritualHint = document.createElement('div');
    ritualHint.className = 'genesis-desc';
    if (ctx.session.step7ActiveFaunaBrush) {
      const brushLabels: Record<StarterFaunaId, string> = {
        shrimp: '🦐 樱花虾（点水中放生）',
        snail: '🐌 神秘螺（点水中放生）',
        tetra: '🐟 红绿灯鱼（点水中放生）',
        vampire_crab: '🦀 吸血鬼蟹（点湿润苔岸放生）',
        stiphodon_goby: '🐡 攀岩虾虎（点水中放生）',
        cobalt_frog: '🐸 钴蓝箭毒蛙（点苔岸放生）',
        golden_frog: '🐸 黄金箭毒蛙（点苔岸放生）',
        fire_newt: '🦎 红腹蝾螈（点水陆交界放生）',
      };
      ritualHint.textContent = `👆 手中正托着 ${brushLabels[ctx.session.step7ActiveFaunaBrush]}：轻点上方缸内对应区域亲手请入新家！`;
    } else if (actInfo.act === 1) {
      ritualHint.textContent = ctx.session.step7Act1Done
        ? '✓ 硝化菌微粒已随水流定殖，静看水雾在接下来几日慢慢化清。'
        : '💧 轻点下方仪式按钮或直接轻点缸内水面，播撒第一缕唤醒硝化菌光点。';
    } else if (actInfo.act === 2) {
      ritualHint.textContent = ctx.session.step7Act2Done
        ? '✓ 苔藓与水草已被晨露唤醒，叶尖正吐出细密氧泡。'
        : '🌿 水雾初散、绿意苏醒，轻点缸内或下方按钮洒下晨露唤醒氧泡。';
    } else if (actInfo.act === 3) {
      ritualHint.textContent = '🦐 水质步入温和期：先挑选一只先遣试水小帮手，再轻点缸内水面亲手放进去！';
    } else {
      ritualHint.textContent = snap.isCycled
        ? '✨ 水清气稳！挑选心仪主角轻点缸内亲手安家，随时可开启造物主纪元。'
        : '🌿 生态闭环即将落成：可挑选主角轻点缸内亲手安家（已放入的再点即可暂放回）。';
    }
    body.appendChild(ritualHint);

    if (actInfo.act === 1) {
      const act1Row = document.createElement('div');
      act1Row.className = 'genesis-options';
      const wakeBtn = document.createElement('button');
      wakeBtn.id = 'btn-step7-act1-wake';
      wakeBtn.className = `pill-btn${ctx.session.step7Act1Done ? ' active' : ' primary-glow'}`;
      wakeBtn.textContent = ctx.session.step7Act1Done ? '✓ 菌群已苏醒 · 静候清澈' : '✨ 轻点水面 · 滴入唤醒菌种';
      wakeBtn.addEventListener('click', () => {
        ctx.audio.initOnGesture();
        ctx.session.step7Act1Done = true;
        ctx.genesis.applyCyclingNitrifier();
        ctx.eco.triggerStep7MicrobeSparkles();
        ctx.audio.playMicrobeDrop();
        ctx.showToast('✨ 菌种随涟漪散开，水底开始悄悄建立硝化屏障');
        ctx.renderHud();
      });
      act1Row.appendChild(wakeBtn);
      body.appendChild(act1Row);
    } else if (actInfo.act === 2) {
      const act2Row = document.createElement('div');
      act2Row.className = 'genesis-options';
      const dewBtn = document.createElement('button');
      dewBtn.id = 'btn-step7-act2-dew';
      dewBtn.className = `pill-btn${ctx.session.step7Act2Done ? ' active' : ' primary-glow'}`;
      dewBtn.textContent = ctx.session.step7Act2Done ? '✓ 晨露已润苔 · 氧泡萌芽中' : '💦 轻洒晨露 · 唤醒水草氧泡';
      dewBtn.addEventListener('click', () => {
        ctx.audio.initOnGesture();
        ctx.session.step7Act2Done = true;
        ctx.eco.triggerStep7OxygenWakeup();
        ctx.audio.playWaterDrop();
        ctx.showToast('💦 晨露润湿苔藓，水草叶尖冒出晶亮氧泡');
        ctx.renderHud();
      });
      act2Row.appendChild(dewBtn);
      body.appendChild(act2Row);
    } else {
      appendGroupLabel(
        body,
        actInfo.act === 3
          ? `🦐 第三幕 · 先遣试水（点选后轻点缸内水面亲手放生 · 承载 ${ctx.genesis.getStep7BioLoad().toFixed(1)}/4.5）`
          : `🐸 第四幕 · 群落安家（点选后轻点缸内亲手放生 · 承载 ${ctx.genesis.getStep7BioLoad().toFixed(1)}/4.5）`
      );
      const fnOptsAll: Array<{ id: StarterFaunaId; label: string; load: string }> = [
        { id: 'shrimp', label: '🦐 樱花虾', load: '0.5' },
        { id: 'snail', label: '🐌 神秘螺', load: '0.5' },
        { id: 'tetra', label: '🐟 红绿灯鱼', load: '1.0' },
        { id: 'vampire_crab', label: '🦀 吸血鬼蟹', load: '1.0' },
        { id: 'stiphodon_goby', label: '🐡 攀岩虾虎', load: '1.0' },
        { id: 'cobalt_frog', label: '🐸 钴蓝蛙', load: '1.5' },
        { id: 'golden_frog', label: '🐸 黄金蛙', load: '1.5' },
        { id: 'fire_newt', label: '🦎 红腹蝾螈', load: '1.5' },
      ];
      const fnOpts = actInfo.act === 3 ? fnOptsAll.slice(0, 2) : fnOptsAll;
      for (const fn of fnOpts) {
        const placed = ctx.genesis.cycledFaunaUnlocked.indexOf(fn.id) !== -1;
        const holding = ctx.session.step7ActiveFaunaBrush === fn.id;
        const fb = document.createElement('button');
        fb.id = `btn-step7-fauna-${fn.id}`;
        fb.className = `pill-btn${holding ? ' primary-glow active' : placed ? ' active' : ''}`;
        fb.textContent = holding
          ? `👆 点缸放生:${fn.label.split(' ')[1]}`
          : placed
            ? `✓ ${fn.label} (${fn.load})`
            : `${fn.label} (${fn.load})`;
        fb.addEventListener('click', () => {
          ctx.audio.initOnGesture();
          if (holding) {
            ctx.session.step7ActiveFaunaBrush = null;
            ctx.renderHud();
            return;
          }
          if (placed) {
            ctx.genesis.toggleStep7Fauna(fn.id);
            ctx.eco.applyStarterFauna(
              ctx.genesis.cycledFaunaUnlocked,
              false,
              ctx.genesis.recipe.microbePioneers.indexOf('biolum_spore') !== -1
            );
            ctx.audio.playMossTap();
            ctx.showToast(`已暂将「${fn.label.split(' ')[1]}」请出腾出承载位`);
            ctx.renderHud();
            return;
          }
          const loadAfter = ctx.genesis.getStep7BioLoad() + Number(fn.load);
          if (loadAfter > 4.55) {
            ctx.showToast('⚖️ 初期生态承载已满 (4.5/4.5)！先点已放入的生灵暂请出再换搭吧');
            return;
          }
          ctx.session.step7ActiveFaunaBrush = fn.id;
          ctx.audio.playGlassTap();
          ctx.showToast(`已托起「${fn.label.split(' ')[1]}」，请轻点上方缸内合适位置亲手放生`);
          ctx.renderHud();
        });
        opts.appendChild(fb);
      }
      body.appendChild(opts);
    }

    const alertEl = document.createElement('div');
    alertEl.className = 'cycling-alert';
    alertEl.style.display = 'none';
    ctx.cyclingDom.cyclingAlertEl = alertEl;
    body.appendChild(alertEl);

    // Collapsible Lab Drawer (default collapsed; holds sparkline, NH3/NO2/NO3, 5 interventions & causal notes)
    const labDrawer = document.createElement('div');
    labDrawer.id = 'step7-lab-drawer';
    labDrawer.style.display = ctx.session.step7LabOpen ? 'flex' : 'none';
    labDrawer.style.flexDirection = 'column';
    labDrawer.style.gap = '6px';

    const labCard = document.createElement('div');
    labCard.className = 'cycling-lab-card';
    const spark = document.createElement('canvas');
    spark.id = 'cycling-sparkline';
    spark.width = 148;
    spark.height = 44;
    spark.className = 'cycling-sparkline';
    ctx.cyclingDom.cyclingChartCanvas = spark;

    const metrics = document.createElement('div');
    metrics.className = 'cycling-metrics';
    const mNh3 = document.createElement('span');
    const mNo2 = document.createElement('span');
    const mNo3 = document.createElement('span');
    const mO2Ph = document.createElement('span');
    ctx.cyclingDom.cyclingMetricNh3El = mNh3;
    ctx.cyclingDom.cyclingMetricNo2El = mNo2;
    ctx.cyclingDom.cyclingMetricNo3El = mNo3;
    ctx.cyclingDom.cyclingMetricO2PhEl = mO2Ph;
    metrics.appendChild(mNh3);
    metrics.appendChild(mNo2);
    metrics.appendChild(mNo3);
    metrics.appendChild(mO2Ph);

    labCard.appendChild(spark);
    labCard.appendChild(metrics);
    labDrawer.appendChild(labCard);

    const actionsBar = document.createElement('div');
    actionsBar.className = 'cycling-actions';

    const nitBtn = document.createElement('button');
    nitBtn.id = 'btn-cycle-nitrifier';
    nitBtn.className = 'opt-pill';
    nitBtn.textContent = '🧪 滴硝化菌';
    nitBtn.addEventListener('click', () => {
      ctx.audio.initOnGesture();
      const r = ctx.genesis.applyCyclingNitrifier();
      if (r.ok) {
        ctx.audio.playMicrobeDrop();
        ctx.eco.triggerStep7MicrobeSparkles();
      }
      ctx.showToast(r.message);
      ctx.updateCyclingTelemetryDom(ctx.genesis.getCyclingSnapshot());
    });
    ctx.cyclingDom.cyclingBtnNitrifierEl = nitBtn;

    const wcBtn = document.createElement('button');
    wcBtn.id = 'btn-cycle-waterchange';
    wcBtn.className = 'opt-pill';
    wcBtn.textContent = '💧 换水25%';
    wcBtn.addEventListener('click', () => {
      ctx.audio.initOnGesture();
      const r = ctx.genesis.applyCyclingWaterChange();
      if (r.ok) {
        ctx.audio.playWaterDrop();
        ctx.eco.ripples.push({ x: 320, radius: 2, age: 0, life: 0.7 });
      }
      ctx.showToast(r.message);
      ctx.updateCyclingTelemetryDom(ctx.genesis.getCyclingSnapshot());
    });
    ctx.cyclingDom.cyclingBtnWaterChangeEl = wcBtn;

    const crewBtn = document.createElement('button');
    crewBtn.id = 'btn-cycle-cleanup';
    crewBtn.className = `opt-pill${snap.cleanupCrewDeployed ? ' active' : ''}`;
    crewBtn.textContent = snap.cleanupCrewDeployed ? '✓ 🦐 虾螺巡检中' : '🦐 先遣虾螺';
    crewBtn.addEventListener('click', () => {
      ctx.audio.initOnGesture();
      const r = ctx.genesis.applyCyclingCleanupCrew();
      ctx.eco.applyStarterFauna(
        ctx.genesis.cycledFaunaUnlocked,
        false,
        ctx.genesis.recipe.microbePioneers.indexOf('biolum_spore') !== -1
      );
      ctx.audio.playWaterDrop();
      ctx.showToast(r.message);
      ctx.renderHud();
    });
    ctx.cyclingDom.cyclingBtnCleanupEl = crewBtn;

    const aerBtn = document.createElement('button');
    aerBtn.id = 'btn-cycle-aeration';
    aerBtn.className = `opt-pill${snap.aerationBoosted ? ' active' : ''}`;
    aerBtn.textContent = '🌊 强瀑增氧';
    aerBtn.addEventListener('click', () => {
      ctx.audio.initOnGesture();
      const on = ctx.genesis.toggleCyclingAeration();
      ctx.audio.playMossTap();
      ctx.showToast(on ? '🌊 已增强瀑流曝气，溶氧与硝化速率提升' : '已恢复常规瀑流速度');
      ctx.renderHud();
    });

    const dimBtn = document.createElement('button');
    dimBtn.id = 'btn-cycle-dim';
    dimBtn.className = `opt-pill${snap.lightDimmed ? ' active' : ''}`;
    dimBtn.textContent = '🌙 柔光抑藻';
    dimBtn.addEventListener('click', () => {
      ctx.audio.initOnGesture();
      const on = ctx.genesis.toggleCyclingDimLight();
      ctx.session.step7TrialLight = null;
      ctx.audio.playMossTap();
      ctx.showToast(on ? '🌙 已调低光强，褐藻增殖速率减少 65%' : '☀️ 已恢复自然漫射光照');
      ctx.renderHud();
    });

    actionsBar.appendChild(nitBtn);
    actionsBar.appendChild(wcBtn);
    actionsBar.appendChild(crewBtn);
    actionsBar.appendChild(aerBtn);
    actionsBar.appendChild(dimBtn);
    labDrawer.appendChild(actionsBar);

    const tipEl = document.createElement('div');
    tipEl.className = 'genesis-desc cycling-tip';
    ctx.cyclingDom.cyclingTipEl = tipEl;
    labDrawer.appendChild(tipEl);

    const causalEl = document.createElement('div');
    causalEl.className = 'causal-review';
    causalEl.style.display = 'none';
    ctx.cyclingDom.cyclingCausalEl = causalEl;
    labDrawer.appendChild(causalEl);

    body.appendChild(labDrawer);

    if (actInfo.act === 4 || (snap.isCycled && snap.day >= 11)) {
      const nameInp = document.createElement('input');
      nameInp.className = 'name-input';
      nameInp.type = 'text';
      nameInp.maxLength = 18;
      nameInp.value = ctx.genesis.recipe.name;
      nameInp.placeholder = '为你的世界命名...';
      nameInp.addEventListener('input', () => {
        ctx.genesis.recipe.name = nameInp.value.trim() || '青苔秘境 #01';
      });
      body.appendChild(nameInp);
    }

    ctx.updateCyclingTelemetryDom(snap);
  }

  const nav = document.createElement('div');
  nav.className = 'genesis-nav';

  if (step > 1) {
    const prevBtn = document.createElement('button');
    prevBtn.id = 'btn-genesis-prev';
    prevBtn.className = 'pill-btn';
    prevBtn.textContent = '← 上一步';
    prevBtn.addEventListener('click', () => {
      ctx.genesis.goPrevStep();
      ctx.renderHud();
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
      ctx.audio.initOnGesture();
      ctx.genesis.goNextStep();
      ctx.renderHud();
    });
    nav.appendChild(nextBtn);
  } else {
    const snapNow = ctx.genesis.getCyclingSnapshot();
    const readyToLaunch = snapNow.isCycled && snapNow.day >= 11;
    const finishBtn = document.createElement('button');
    finishBtn.id = 'btn-genesis-launch';
    finishBtn.className = `pill-btn${readyToLaunch ? ' primary-glow' : ''}`;
    finishBtn.textContent = readyToLaunch ? '✨ 水清气稳 · 开启造物主纪元' : '⚠️ 提前强行开缸';
    finishBtn.addEventListener('click', () => {
      ctx.audio.initOnGesture();
      ctx.launchPlayWorld();
    });
    ctx.cyclingDom.cyclingLaunchBtnEl = finishBtn;
    nav.appendChild(finishBtn);
  }

  sheet.appendChild(nav);
  ctx.hudRoot.appendChild(sheet);
  if (ctx.session.worldMenuOpen) {
    ctx.renderWorldSlotsModal('genesis');
  }
}
