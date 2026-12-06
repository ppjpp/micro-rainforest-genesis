import { AudioEngine } from './audio/AudioEngine';
import { platformBridge } from './bridge/PlatformBridge';
import { GenesisController } from './genesis/GenesisController';
import { type CyclingHistoryPoint, type CyclingSnapshot, type CyclingTimeScale } from './genesis/CyclingEngine';
import { EcosystemEngine, type StemSpecies } from './pixel/EcosystemEngine';
import { HD2DRenderer, type CameraPreset } from './pixel/HD2DRenderer';
import { WORLD_W, type LightingPreset } from './pixel/palette';
import { bakeWorld, paintMossCluster, type BakedWorld } from './pixel/WorldBaker';
import {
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
} from './pixel/WorldRecipe';

type ToolMode = 'observe' | 'feed' | 'prune' | 'plant' | 'care';
type FeedType = 'pellet' | 'fly';
type PlantChoice = StemSpecies | 'moss';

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
  const genesis = new GenesisController();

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
  const showToast = (msg: string) => {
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
    const diffs: string[] = [];
    const bioDiff = Math.round((nextChem.bioBonus - prevChem.bioBonus) * 100);
    if (bioDiff !== 0) diffs.push(`挂菌效率 ${bioDiff > 0 ? '+' : ''}${bioDiff}%`);
    const phDiff = Math.round((nextChem.targetPh - prevChem.targetPh) * 10) / 10;
    if (Math.abs(phDiff) >= 0.05) diffs.push(`pH ${phDiff > 0 ? '+' : ''}${phDiff.toFixed(1)}`);
    const humDiff = nextChem.baseHumidity - prevChem.baseHumidity;
    if (humDiff !== 0) diffs.push(`基准湿度 ${humDiff > 0 ? '+' : ''}${humDiff}%`);
    const algaeDiff = Math.round((nextChem.algaeRisk - prevChem.algaeRisk) * 100);
    if (algaeDiff !== 0) diffs.push(`生藻风险 ${algaeDiff > 0 ? '+' : ''}${algaeDiff}%`);
    const moldDiff = Math.round((nextChem.moldRisk - prevChem.moldRisk) * 100);
    if (moldDiff !== 0) diffs.push(`闷霉风险 ${moldDiff > 0 ? '+' : ''}${moldDiff}%`);
    const tanDiff = Math.round((nextChem.tanninStrength - prevChem.tanninStrength) * 100);
    if (tanDiff !== 0) diffs.push(`单宁茶色 ${tanDiff > 0 ? '+' : ''}${tanDiff}%`);
    const o2Diff = Math.round((nextChem.oxygenIndex - prevChem.oxygenIndex) * 100);
    if (o2Diff !== 0) diffs.push(`溶氧 ${o2Diff > 0 ? '+' : ''}${o2Diff}%`);
    if (nextChem.thinDrainageCount > 0 && genesis.stepIndex === 2) {
      diffs.push(`排水偏薄 ${nextChem.thinDrainageCount} 处 ⚠`);
    }
    const cleanLabel = label.replace(/^✓\s*/, '');
    impactCard.textContent =
      diffs.length > 0 ? `${cleanLabel}　${diffs.slice(0, 3).join(' · ')}` : `${cleanLabel}　视觉与地貌布局已更新`;
    impactCard.classList.add('show');
    if (impactTimer) window.clearTimeout(impactTimer);
    impactTimer = window.setTimeout(() => impactCard.classList.remove('show'), 2800);
  };

  let toolMode: ToolMode = 'observe';
  let feedType: FeedType = 'pellet';
  let plantChoice: PlantChoice = 'rotala';
  let lighting: LightingPreset = 'day';
  let camPreset: CameraPreset = 'standard';
  let pureObserve = false;
  let postcardDataUrl: string | null = null;
  let postcardType: 'panorama' | 'current' = 'panorama';
  let worldMenuOpen = false;
  let showShowcaseSkip = false;

  // Persistent showcase DOM handles updated smoothly in RAF
  let showcaseActCaptionEl: HTMLElement | null = null;
  let showcaseTitleEl: HTMLElement | null = null;
  let showcaseTaglineEl: HTMLElement | null = null;
  let showcaseCtaEl: HTMLButtonElement | null = null;
  let showcaseTimerEl: HTMLElement | null = null;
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
    renderer.setViewportMode('showcase');
    renderer.setGenesisOverlay(null);
    genesis.startShowcase();
    showShowcaseSkip = false;
    worldMenuOpen = false;
    audio.setAmbientBoost(true);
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
    audio.setAmbientBoost(false);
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

  const launchPlayWorld = () => {
    const finalCycleSnap = genesis.getCyclingSnapshot();
    const finalRecipe = genesis.completeGenesis();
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
    eco.applyCyclingCarryover(finalCycleSnap);
    eco.lighting = lighting;
    renderer.setWorldAndEco(world, eco);
    renderer.setViewportMode('play');
    renderer.setGenesisOverlay(null);
    renderer.setCameraPreset('standard');
    camPreset = 'standard';
    toolMode = 'observe';
    renderHud();
    showToast(
      finalCycleSnap.isCycled
        ? `「${finalRecipe.name}」水清气稳（评分 ${finalCycleSnap.qualityScore}）· 造物主纪元开启`
        : `「${finalRecipe.name}」提前开缸（硝化未闭环）· 注意换水抑藻`
    );
  };

  const renderShowcaseHud = () => {
    const top = document.createElement('div');
    top.className = 'hud-top';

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
    muteBtn.className = 'pill-btn';
    muteBtn.textContent = audio.isMuted() ? '🔇' : '🔊';
    muteBtn.addEventListener('click', () => {
      audio.initOnGesture();
      audio.setMuted(!audio.isMuted());
      muteBtn.textContent = audio.isMuted() ? '🔇' : '🔊';
    });
    actions.appendChild(muteBtn);

    if (showShowcaseSkip) {
      const skipBtn = document.createElement('button');
      skipBtn.id = 'btn-showcase-skip';
      skipBtn.className = 'pill-btn';
      skipBtn.textContent = '跳过序幕 →';
      skipBtn.addEventListener('click', () => {
        audio.initOnGesture();
        genesis.beginTransitionToGenesis();
        renderHud();
      });
      actions.appendChild(skipBtn);
    }

    top.appendChild(badge);
    top.appendChild(actions);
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

    const ctaBtn = document.createElement('button');
    ctaBtn.id = 'btn-start-genesis';
    ctaBtn.className = 'showcase-cta';
    ctaBtn.textContent = '✨ 开启我的创世 · 搭建第 1 号世界';
    ctaBtn.addEventListener('click', () => {
      audio.initOnGesture();
      genesis.beginTransitionToGenesis();
      renderHud();
    });
    showcaseCtaEl = ctaBtn;

    footer.appendChild(actCaption);
    footer.appendChild(showcaseTitle);
    footer.appendChild(tagline);
    footer.appendChild(ctaBtn);
    hudRoot.appendChild(footer);
  };

  const renderGenesisHud = () => {
    const step = genesis.stepIndex;
    const chem = genesis.getChemistry();
    const titles = [
      '选择器皿与顶盖微气候',
      '倾倒底滤排水层与活性炭',
      '填土与手绘地形剖面',
      '安放岩木主骨架',
      '开闸注水与水循环调试',
      '覆苔植景与播撒微生物',
      '养水纪元演出与迎入生命',
    ];

    const top = document.createElement('div');
    top.className = 'hud-top';

    const badge = document.createElement('div');
    badge.className = 'tank-badge';
    const titleEl = document.createElement('div');
    titleEl.className = 'tank-badge-title';
    titleEl.textContent = `创世仪式 · Step ${step} / 7`;
    const subEl = document.createElement('div');
    subEl.className = 'tank-badge-sub';
    subEl.textContent = chem.traits.slice(0, 3).join(' · ');
    badge.appendChild(titleEl);
    badge.appendChild(subEl);

    const actions = document.createElement('div');
    actions.className = 'top-actions';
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
    stTitle.textContent = titles[step - 1];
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

    let chipsEl: HTMLElement | null = null;
    const renderChemChips = (summary: RecipeChemistrySummary) => {
      if (!chipsEl) return;
      chipsEl.innerHTML = '';
      for (const tr of summary.traits) {
        const c = document.createElement('span');
        c.className = 'chem-chip';
        c.textContent = tr;
        chipsEl.appendChild(c);
      }
      if (summary.warnings.length > 0 && step >= 4) {
        const w = document.createElement('span');
        w.className = 'chem-chip warn';
        w.textContent = `⚠ ${summary.warnings[0]}`;
        chipsEl.appendChild(w);
      }
    };

    if (step < 7) {
      // Live chemical trait chips (condensed on Step 7 into dedicated reagent telemetry below)
      chipsEl = document.createElement('div');
      chipsEl.className = 'chem-chips';
      renderChemChips(chem);
      sheet.appendChild(chipsEl);
    }

    const desc = document.createElement('div');
    desc.className = 'genesis-desc';
    const opts = document.createElement('div');
    opts.className = 'genesis-options';

    const makeOpt = (label: string, active: boolean, onClick: () => void) => {
      const b = document.createElement('button');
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
      opts.appendChild(b);
    };

    if (step === 1) {
      desc.textContent = '选择容器构型与远景林冠氛围：每种容器与大气基调将决定水深与光影气质。';
      const vessels: Array<{ id: EnclosureType; label: string }> = [
        { id: 'open', label: '🌿 敞口双吊灯缸' },
        { id: 'semi_closed', label: '🫧 半密闭温室盖' },
        { id: 'deep_stream', label: '🐟 深水溪流方缸' },
      ];
      for (const v of vessels) {
        makeOpt(v.label, genesis.recipe.enclosure === v.id, () => {
          genesis.setEnclosure(v.id);
          audio.playGlassTap();
        });
      }
      const moods: Array<{ id: BackdropMood; label: string }> = [
        { id: 'emerald_mist', label: '🌿 晨雾翡翠林' },
        { id: 'azure_cavern', label: '💎 秘境幽蓝谷' },
        { id: 'amber_amazon', label: '🍂 琥珀亚马逊' },
        { id: 'starlight_grotto', label: '✨ 幽光菌窟' },
      ];
      for (const md of moods) {
        makeOpt(md.label, genesis.recipe.backdropMood === md.id, () => {
          genesis.setBackdropMood(md.id);
          audio.playGlassTap();
        });
      }
      sheet.appendChild(desc);
      sheet.appendChild(opts);

      if (genesis.recipe.enclosure === 'semi_closed') {
        const slRow = document.createElement('div');
        slRow.className = 'genesis-slider-row';
        const lbl = document.createElement('span');
        lbl.textContent = `顶盖透气缝：${genesis.recipe.lidOpenPct}%`;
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
          subEl.textContent = updatedChem.traits.slice(0, 3).join(' · ');
          renderChemChips(updatedChem);
          lbl.textContent = `顶盖透气缝：${genesis.recipe.lidOpenPct}%（湿度 ${updatedChem.baseHumidity}%）`;
        });
        slRow.appendChild(lbl);
        slRow.appendChild(rng);
        sheet.appendChild(slRow);
      }
    } else if (step === 2) {
      desc.textContent =
        chem.thinDrainageCount > 0
          ? `点击/滑动缸底按落点堆高底滤石；当前偏薄区域 ${chem.thinDrainageCount} 处 ⚠（易生厌氧黑斑并抑制水草）。`
          : '底滤排水层厚度充足，挂菌与根系呼吸状态良好。';
      const drs: Array<{ id: DrainageType; label: string }> = [
        { id: 'volcanic_pumice', label: '🌋 火山轻石 (挂菌+40%)' },
        { id: 'ceramsite', label: '🟠 高烧陶粒 (稳态中性)' },
        { id: 'coral_gravel', label: '🐚 珊瑚骨 (pH +0.6)' },
      ];
      for (const d of drs) {
        makeOpt(d.label, genesis.recipe.drainage === d.id, () => {
          genesis.setDrainage(d.id);
          audio.playGravelPour();
        });
      }
      makeOpt(genesis.recipe.activatedCarbon ? '✅ 已加活性炭滤层' : '➕ 铺设活性炭吸黄水', genesis.recipe.activatedCarbon, () => {
        genesis.setActivatedCarbon(!genesis.recipe.activatedCarbon);
        audio.playGravelPour();
      });
      makeOpt('🪨 自动倒满', genesis.drainageFill >= 0.99, () => {
        genesis.fillDrainageAll();
        audio.playGravelPour();
      });
      sheet.appendChild(desc);
      sheet.appendChild(opts);
    } else if (step === 3) {
      desc.textContent = '直接在缸底基质上涂抹堆高沙丘或向下划出溪谷低洼；黑土高肥但强光易爆藻。';
      const subs: Array<{ id: SubstrateType; label: string }> = [
        { id: 'river_sand', label: '🏖 纯净溪沙 (清澈低藻)' },
        { id: 'aquasoil', label: '⚫ 火山黑土 (降酸高肥)' },
        { id: 'humus_akadama', label: '🟤 腐殖赤玉泥 (利兰虫)' },
      ];
      for (const s of subs) {
        makeOpt(s.label, genesis.recipe.substrate === s.id, () => {
          genesis.setSubstrate(s.id);
          audio.playSandSculpt();
        });
      }
      const isSubstrateFlat = !genesis.recipe.sculptOffsets.some((v) => Math.abs(v) > 0.2);
      makeOpt(isSubstrateFlat ? '🏔 已拉平' : '🏔 拉平重置', isSubstrateFlat, () => {
        genesis.flattenSubstrate();
        genesis.needsRebake = false;
        rebakeGenesisWorld(false);
        audio.playSandSculpt();
        showToast('🏔 已将底砂拉平重置');
      });
      sheet.appendChild(desc);
      sheet.appendChild(opts);
    } else if (step === 4) {
      desc.textContent = '三套独立山木地貌架构（可切换瀑布构图与主景焦点），在画布左右轻拖可微调偏移。';
      const hards: Array<{ id: HardscapeType; label: string }> = [
        { id: 'azalea_wood', label: '🪵 盘根古榕沉木 (黑水单宁)' },
        { id: 'seiryu_cliff', label: '⛰ 青龙石高山峻峡 (pH+0.3)' },
        { id: 'lava_cavern', label: '🌋 玄武岩荧光溶洞 (藏虾挂菌)' },
      ];
      for (const h of hards) {
        makeOpt(h.label, genesis.recipe.hardscape === h.id, () => {
          genesis.setHardscape(h.id);
          genesis.spawnHardscapeDust(world.waterfallX);
          audio.playHardscapeDrop();
        });
      }
      const layouts: Array<{ v: 0 | 1 | 2; label: string }> = [
        { v: 0, label: '左瀑拱桥' },
        { v: 1, label: '双峡中瀑' },
        { v: 2, label: '右崖幽洞' },
      ];
      for (const ly of layouts) {
        makeOpt(ly.label, genesis.recipe.hardscapeVariant === ly.v, () => {
          genesis.setHardscapeVariant(ly.v);
          genesis.spawnHardscapeDust(world.waterfallX);
          audio.playHardscapeDrop();
        });
      }
      const focals: Array<{ id: FocalFeature; label: string }> = [
        { id: 'tiered_falls', label: '🌊 叠瀑水潭' },
        { id: 'wood_arch', label: '🌉 古木拱桥' },
        { id: 'grotto_pool', label: '🕳 荧光石窟' },
      ];
      for (const fc of focals) {
        makeOpt(fc.label, genesis.recipe.focalFeature === fc.id, () => {
          genesis.setFocalFeature(fc.id);
          genesis.spawnHardscapeDust(world.waterfallX);
          audio.playHardscapeDrop();
        });
      }
      sheet.appendChild(desc);
      sheet.appendChild(opts);
    } else if (step === 5) {
      desc.textContent = `先选水源气质并长按开闸放水（当前水位 ${Math.round(genesis.waterFillLevel * 100)}%），放水后可实时调节瀑布流速与溶氧。`;
      makeOpt('🌧 柔软雨水 (pH 6.2 · 茶翠柔水)', genesis.recipe.waterSource === 'rainwater', () => {
        genesis.setWaterSource('rainwater');
        showToast('🌧 雨水：温润雨林茶翠水色，柔和低矿');
      });
      makeOpt('💧 矿泉溪水 (pH 7.4 · 清冽高透)', genesis.recipe.waterSource === 'spring_mineral', () => {
        genesis.setWaterSource('spring_mineral');
        showToast('💧 矿泉溪水：清冽琉璃蓝水色，光斑晶透');
      });
      sheet.appendChild(desc);
      sheet.appendChild(opts);

      const valve = document.createElement('button');
      valve.id = 'btn-fill-valve';
      valve.className = `hold-valve-btn${genesis.isFillingWater ? ' active' : ''}`;
      valve.textContent =
        genesis.waterFillLevel >= 0.99
          ? '✅ 水位已满（下方实时调节流速）'
          : `💧 长按此处开闸放水成瀑 (${Math.round(genesis.waterFillLevel * 100)}%)`;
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
          const prevChem = genesis.getChemistry();
          genesis.setFlowLevel(fl.id);
          const nextChem = genesis.getChemistry();
          showImpactCard(fl.label, prevChem, nextChem);
          eco.flowIntensity = fl.id === 'rapids' ? 1.5 : fl.id === 'waterfall_mid' ? 1.0 : 0.35;
          if (genesis.waterFillLevel < 0.08) {
            showToast(`已设「${fl.label}」，长按上方水阀注水看实景`);
          } else {
            showToast(`🌊 已切换：${fl.label}`);
          }
          renderHud();
        });
        flowOpts.appendChild(fb);
      }
      sheet.appendChild(flowOpts);
    } else if (step === 6) {
      desc.textContent = '划过木石表面刷涂苔藓，挑选先锋草木并滴加先驱微生物（防氨氮飙升与闷霉）。';
      const mics: Array<{ id: MicrobePioneer; label: string }> = [
        { id: 'nitrifier', label: '🧪 硝化菌液' },
        { id: 'springtail', label: '🪲 白跳虫抗霉' },
        { id: 'biolum_spore', label: '🍄 夜光孢子粉' },
      ];
      for (const m of mics) {
        const active = genesis.recipe.microbePioneers.indexOf(m.id) !== -1;
        makeOpt(active ? `✓ ${m.label}` : m.label, active, () => {
          genesis.toggleMicrobePioneer(m.id);
          audio.playMicrobeDrop();
        });
      }
      const fls: Array<{ id: StarterFloraId; label: string }> = [
        { id: 'rotala', label: '红宫廷' },
        { id: 'vallisneria', label: '苦草' },
        { id: 'carpet', label: '🍀 矮珍珠草坪' },
        { id: 'monstera', label: '🌿 龟背竹阔叶' },
        { id: 'pitcher', label: '🪴 悬挂猪笼草' },
        { id: 'bromeliad', label: '积水凤梨' },
        { id: 'flytrap', label: '捕蝇草' },
        { id: 'orchid', label: '兰花与闪蝶' },
      ];
      for (const f of fls) {
        const active = genesis.recipe.starterFlora.indexOf(f.id) !== -1;
        makeOpt(f.label, active, () => {
          genesis.toggleStarterFlora(f.id);
          if (f.id === 'carpet') genesis.needsRebake = true;
          eco.applyStarterFlora(
            genesis.recipe.starterFlora,
            false,
            genesis.recipe.microbePioneers.indexOf('biolum_spore') !== -1
          );
          audio.playPlantSilt();
        });
      }
      sheet.appendChild(desc);
      sheet.appendChild(opts);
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

      const fnOpts: Array<{ id: StarterFaunaId; label: string }> = [
        { id: 'shrimp', label: '🦐 樱花虾' },
        { id: 'snail', label: '🐌 神秘螺' },
        { id: 'tetra', label: '🐟 红绿灯鱼' },
        { id: 'cobalt_frog', label: '🐸 钴蓝蛙' },
        { id: 'golden_frog', label: '🐸 黄金蛙' },
      ];
      for (const fn of fnOpts) {
        const active = genesis.cycledFaunaUnlocked.indexOf(fn.id) !== -1;
        makeOpt(active ? `✓ ${fn.label}` : fn.label, active, () => {
          const res = genesis.toggleStep7Fauna(fn.id);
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
  };

  const renderPlayHud = () => {
    const chem = computeRecipeChemistrySummary(world.recipe);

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

    const top = document.createElement('div');
    top.className = 'hud-top';

    const badge = document.createElement('div');
    badge.className = 'tank-badge';
    const subText = document.createElement('div');
    subText.id = 'eco-subline';
    subText.className = 'tank-badge-sub';
    subText.textContent = `pH ${chem.targetPh.toFixed(1)} · 💧 ${Math.round(eco.humidityPct)}% · 🫧 ${eco.bubbles.length}泡`;
    const titleEl = document.createElement('div');
    titleEl.className = 'tank-badge-title';
    titleEl.textContent = world.recipe.name;
    badge.appendChild(titleEl);
    badge.appendChild(subText);

    const actions = document.createElement('div');
    actions.className = 'top-actions';

    const genesisBtn = document.createElement('button');
    genesisBtn.id = 'btn-world-menu';
    genesisBtn.className = 'pill-btn';
    genesisBtn.textContent = '🌱 创世';
    genesisBtn.addEventListener('click', () => {
      worldMenuOpen = true;
      renderHud();
    });

    const camBtn = document.createElement('button');
    camBtn.id = 'btn-cam-preset';
    camBtn.className = 'pill-btn';
    camBtn.textContent = camPreset === 'standard' ? '🔍 标准' : camPreset === 'overview' ? '🏞 全景' : '🔬 微距';
    camBtn.addEventListener('click', () => {
      camPreset = camPreset === 'standard' ? 'overview' : camPreset === 'overview' ? 'macro' : 'standard';
      renderer.setCameraPreset(camPreset);
      renderHud();
    });

    const lightBtn = document.createElement('button');
    lightBtn.id = 'btn-lighting';
    lightBtn.className = 'pill-btn';
    lightBtn.textContent = lighting === 'day' ? '☀️ 日光' : lighting === 'dusk' ? '🌇 黄昏' : '🌙 萤夜';
    lightBtn.addEventListener('click', () => {
      lighting = lighting === 'day' ? 'dusk' : lighting === 'dusk' ? 'night' : 'day';
      eco.lighting = lighting;
      if (lighting === 'night') {
        showToast('关灯入夜：零光束，萤火菌菇与宝石兰点亮');
      }
      renderHud();
    });

    const muteBtn = document.createElement('button');
    muteBtn.className = 'pill-btn';
    muteBtn.textContent = audio.isMuted() ? '🔇' : '🔊';
    muteBtn.addEventListener('click', () => {
      audio.initOnGesture();
      audio.setMuted(!audio.isMuted());
      renderHud();
    });

    const snapBtn = document.createElement('button');
    snapBtn.id = 'btn-snapshot';
    snapBtn.className = 'pill-btn';
    snapBtn.textContent = '📸';
    snapBtn.addEventListener('click', () => {
      postcardDataUrl = renderer.exportPostcard(postcardType);
      renderHud();
    });

    actions.appendChild(genesisBtn);
    actions.appendChild(camBtn);
    actions.appendChild(lightBtn);
    actions.appendChild(muteBtn);
    actions.appendChild(snapBtn);
    top.appendChild(badge);
    top.appendChild(actions);
    hudRoot.appendChild(top);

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
    } else if (toolMode === 'prune') {
      const hint = document.createElement('button');
      hint.className = 'pill-btn active';
      hint.textContent = '✂️ 划过水草/垂藤即可剪断，断枝会浮起再长新芽';
      sub.appendChild(hint);
    } else if (toolMode === 'plant') {
      const opts: Array<{ id: PlantChoice; label: string }> = [
        { id: 'rotala', label: '🌿 红宫廷' },
        { id: 'vallisneria', label: '🌾 苦草' },
        { id: 'anubias', label: '🍀 小水榕' },
        { id: 'moss', label: '🟢 点苔藓' },
      ];
      for (const o of opts) {
        const b = document.createElement('button');
        b.className = `pill-btn${plantChoice === o.id ? ' active' : ''}`;
        b.textContent = o.label;
        b.addEventListener('click', () => {
          plantChoice = o.id;
          renderHud();
        });
        sub.appendChild(b);
      }
    } else if (toolMode === 'care') {
      const stats = eco.getAverageAlgaeAndFog();
      const scrubPill = document.createElement('button');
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
      sub.appendChild(mistBtn);
      sub.appendChild(fanBtn);
      sub.appendChild(pureBtn);
    }

    if (sub.childElementCount > 0) {
      bottom.appendChild(sub);
    }

    const dock = document.createElement('div');
    dock.className = 'dock-row';
    const tools: Array<{ id: ToolMode; label: string; tip: string }> = [
      { id: 'observe', label: '👀 观赏', tip: '单指左右漫游，双指缩放；点水点蛙有互动' },
      { id: 'feed', label: '🫙 投喂', tip: '点水撒鱼粮，点陆地放果蝇引蛙吐舌' },
      { id: 'prune', label: '✂️ 修剪', tip: '划过水草或藤条即可咔嚓剪枝' },
      { id: 'plant', label: '🌱 种草', tip: '点水底插草（或选苔藓刷木石顶面）' },
      { id: 'care', label: '🧽 养护', tip: '拖磁力刷擦藻除雾，或长按喷雾起风' },
    ];
    for (const tl of tools) {
      const btn = document.createElement('button');
      btn.id = `tool-${tl.id}`;
      btn.className = `dock-btn${toolMode === tl.id ? ' active' : ''}`;
      btn.textContent = tl.label;
      btn.addEventListener('click', () => {
        toolMode = tl.id;
        eco.releaseBrush();
        showToast(tl.tip);
        renderHud();
      });
      dock.appendChild(btn);
    }
    bottom.appendChild(dock);
    hudRoot.appendChild(bottom);

    if (worldMenuOpen) {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop hud-interactive';
      const card = document.createElement('div');
      card.className = 'postcard-card';

      const mTitle = document.createElement('div');
      mTitle.className = 'genesis-step-title';
      mTitle.textContent = '造物主世界切换';

      const newWorldBtn = document.createElement('button');
      newWorldBtn.className = 'pill-btn primary-glow';
      newWorldBtn.textContent = '🫧 从空缸开启 7 步新建世界';
      newWorldBtn.addEventListener('click', () => {
        worldMenuOpen = false;
        genesis.beginTransitionToGenesis();
        renderHud();
      });

      const replayBtn = document.createElement('button');
      replayBtn.className = 'pill-btn';
      replayBtn.textContent = '🎞 回到《幽林秘瀑 · 第 42 日》示范缸序幕';
      replayBtn.addEventListener('click', () => {
        swapToShowcaseWorld();
      });

      const closeBtn = document.createElement('button');
      closeBtn.className = 'pill-btn';
      closeBtn.textContent = '返回当前世界';
      closeBtn.addEventListener('click', () => {
        worldMenuOpen = false;
        renderHud();
      });

      card.appendChild(mTitle);
      card.appendChild(newWorldBtn);
      card.appendChild(replayBtn);
      card.appendChild(closeBtn);
      backdrop.appendChild(card);
      hudRoot.appendChild(backdrop);
    }

    if (postcardDataUrl) {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop hud-interactive';
      const card = document.createElement('div');
      card.className = 'postcard-card';

      const img = document.createElement('img');
      img.className = 'postcard-preview';
      img.src = postcardDataUrl;

      const row = document.createElement('div');
      row.className = 'postcard-actions';

      const toggleTypeBtn = document.createElement('button');
      toggleTypeBtn.className = 'pill-btn';
      toggleTypeBtn.textContent = postcardType === 'panorama' ? '🖼 全景明信片' : '🔬 当前视角图';
      toggleTypeBtn.addEventListener('click', () => {
        postcardType = postcardType === 'panorama' ? 'current' : 'panorama';
        postcardDataUrl = renderer.exportPostcard(postcardType);
        renderHud();
      });

      const saveBtn = document.createElement('button');
      saveBtn.className = 'pill-btn active';
      saveBtn.textContent = '💾 保存高清图';
      saveBtn.addEventListener('click', async () => {
        if (!postcardDataUrl) return;
        const ok = await platformBridge.saveImageDataUrl(postcardDataUrl, `micro_rainforest_${postcardType}.png`);
        showToast(ok ? '已保存高清生态明信片' : '请长按图片保存');
      });

      const closeBtn = document.createElement('button');
      closeBtn.className = 'pill-btn';
      closeBtn.textContent = '关闭';
      closeBtn.addEventListener('click', () => {
        postcardDataUrl = null;
        renderHud();
      });

      row.appendChild(toggleTypeBtn);
      row.appendChild(saveBtn);
      row.appendChild(closeBtn);
      card.appendChild(img);
      card.appendChild(row);
      backdrop.appendChild(card);
      hudRoot.appendChild(backdrop);
    }
  };

  const renderHud = () => {
    hudRoot.innerHTML = '';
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

  mountEl.addEventListener('pointerdown', (ev: PointerEvent) => {
    audio.initOnGesture();
    const pt = getLocalCss(ev);
    activePointers.set(ev.pointerId, pt);
    mountEl.setPointerCapture?.(ev.pointerId);

    if (genesis.phase === 'showcase') {
      if (!showShowcaseSkip && genesis.showcaseElapsed < 20) {
        showShowcaseSkip = true;
        renderHud();
      }
      return;
    }

    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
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
        eco.paintMossAt(wPt.x, wPt.y);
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
      }
      lastCssPt = pt;
      if (wPt) lastWorldPt = wPt;
      return;
    }

    if (toolMode === 'observe' || toolMode === 'feed') {
      if (pointerMoved) {
        renderer.panByScreenDelta(pt.x - lastCssPt.x, pt.y - lastCssPt.y);
      }
    } else if (toolMode === 'prune' && wPt && lastWorldPt) {
      const cuts = eco.cutAlongSegment(lastWorldPt.x, lastWorldPt.y, wPt.x, wPt.y);
      if (cuts > 0) showToast(`咔嚓修剪了 ${cuts} 处枝叶`);
    } else if (toolMode === 'care' && wPt) {
      eco.scrubAt(wPt.x, wPt.y);
    } else if (toolMode === 'plant' && plantChoice === 'moss' && wPt) {
      eco.paintMossAt(wPt.x, wPt.y);
    }

    lastCssPt = pt;
    if (wPt) lastWorldPt = wPt;
  });

  mountEl.addEventListener('pointerleave', () => {
    renderer.setPointerParallax(0);
  });

  const onPointerEnd = (ev: PointerEvent) => {
    const pt = getLocalCss(ev);
    activePointers.delete(ev.pointerId);
    if (activePointers.size < 2) pinchStartDist = 0;

    if (genesis.phase === 'genesis') {
      if (genesis.stepIndex === 5 && genesis.isFillingWater) {
        genesis.setFillingWater(false);
        audio.setWaterFillFlow(0);
      }
      lastWorldPt = null;
      return;
    }

    if (genesis.phase !== 'play') return;

    if (toolMode === 'care') {
      eco.releaseBrush();
    }

    if (!pointerMoved && activePointers.size === 0) {
      const wPt = renderer.screenToWorld(pt.x, pt.y);
      if (wPt) {
        if (toolMode === 'observe') {
          const msg = eco.tapInteract(wPt.x, wPt.y);
          if (msg) showToast(msg);
        } else if (toolMode === 'feed') {
          if (feedType === 'pellet') {
            eco.dropFood(wPt.x, wPt.y);
          } else {
            eco.releaseFruitFlies(wPt.x, wPt.y);
          }
        } else if (toolMode === 'plant') {
          if (plantChoice === 'moss') {
            if (!eco.paintMossAt(wPt.x, wPt.y)) {
              showToast('苔藓只附着在木石向阳顶面');
            }
          } else {
            if (!eco.plantAt(wPt.x, wPt.y, plantChoice)) {
              showToast('请点击水面以下河沙处种草');
            }
          }
        }
      }
    }
    lastWorldPt = null;
  };

  mountEl.addEventListener('pointerup', onPointerEnd);
  mountEl.addEventListener('pointercancel', onPointerEnd);

  mountEl.addEventListener(
    'wheel',
    (ev: WheelEvent) => {
      ev.preventDefault();
      if (genesis.phase !== 'play') return;
      const rect = mountEl.getBoundingClientRect();
      const fx = ev.clientX - rect.left;
      const fy = ev.clientY - rect.top;
      if (renderer.isInsideTank(fx, fy)) {
        renderer.zoomByFactor(ev.deltaY < 0 ? 1.12 : 0.9, fx, fy);
      }
    },
    { passive: false }
  );

  window.addEventListener('resize', () => {
    renderer.resize(mountEl.clientWidth, mountEl.clientHeight);
  });

  document.addEventListener('visibilitychange', () => {
    audio.handleVisibilityChange();
    if (document.hidden) {
      eco.isMisting = false;
      eco.isFanning = false;
      eco.releaseBrush();
      genesis.setFillingWater(false);
    }
  });

  renderHud();

  let lastTime = performance.now();
  let hudRefreshAccum = 0;
  const tick = (now: number) => {
    const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (genesis.phase === 'showcase') {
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
        const baseFlow =
          genesis.recipe.flowLevel === 'rapids' ? 1.45 : genesis.recipe.flowLevel === 'waterfall_mid' ? 1.0 : 0.35;
        eco.flowIntensity = snap.aerationBoosted ? Math.max(1.5, baseFlow * 1.35) : baseFlow;
        eco.lighting = snap.lightDimmed ? 'dusk' : 'day';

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
      });
      renderer.updateCamera(dtSec);
    } else {
      renderer.updateCamera(dtSec);
    }

    eco.step(dtSec);
    renderer.render();

    if (genesis.phase === 'play') {
      hudRefreshAccum += dtSec;
      if (hudRefreshAccum >= 0.6) {
        hudRefreshAccum = 0;
        const sub = document.getElementById('eco-subline');
        if (sub) {
          const chem = computeRecipeChemistrySummary(world.recipe);
          sub.textContent = `pH ${chem.targetPh.toFixed(1)} · 💧 ${Math.round(eco.humidityPct)}% · 🫧 ${eco.bubbles.length}泡`;
        }
      }
    }

    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

bootstrap();
