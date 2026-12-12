import { PALETTE, TANK_BOTTOM_Y, WORLD_H, WORLD_W } from './palette';
import {
  CELL_PX,
  EcosystemEngine,
  GRID_COLS,
  GRID_ROWS,
  getStemJoints,
  getVineJoints,
  type DartFrog,
  type StemPlant,
} from './EcosystemEngine';
import { getPixelAtlas, type PixelSpriteAtlas, type SpriteFrame } from './PixelSprites';
import {
  AMANO_SHRIMP,
  FIRE_NEWT_BASK,
  FIRE_NEWT_LAND,
  FIRE_NEWT_SWIM,
  FIRE_NEWT_SWIM_B,
  GLASS_FROG,
  LEAF_LITTER,
  OTOCINCLUS,
  PLANARIA_WORM,
  STIPHODON_GOBY,
  STIPHODON_GOBY_HOP,
  TADPOLE_PAIR,
  VAMPIRE_CRAB,
  VAMPIRE_CRAB_STEP,
  VAMPIRE_CRAB_WAVE,
  applyVariantLegend,
  renderPixelGridToCanvas,
} from './ExtraSprites';
import {
  BROMELIAD_CUP_LUX,
  FERN_VINE_TIP_DEW,
  GLOW_SHROOM_CLUSTER,
  GLOW_SHROOM_PULSE,
  MONSTERA_LEAF_FENESTRATED,
  ORCHID_BLOOM_DETAILED,
  renderFloraAsset,
} from './FloraSprites';
import {
  drawSubstratePebbleMicroDetail,
  drawUnderwaterCaustics,
  drawWetWaterlineBand,
} from './HardscapeDetails';
import {
  drawCanopyMistRibbons,
  drawTyndallSunbeams,
  drawWaterfallSprayMist,
} from './AtmosphereFx';
import { drawWeatherSkyBackdrop, drawActiveWeatherParticles, type SkyWeatherKind } from './WeatherSkyFx';
import {
  BABY_FROGLET,
  FROG_STARLIGHT_IDLE,
  MARIMO_PEARLING,
  SHRIMP_GOLDBACK_A,
  SHRIMP_GOLDBACK_B,
  SHRIMP_SNOW_CRYSTAL,
  SNAIL_IVORY_GLIDE,
  renderRareCritterAsset,
} from './RareCritterSprites';
import { drawDramaEmoteBubble, type ActiveMicroDrama } from '../engine/MicroDramaEngine';
import type { ActiveCutscene } from '../engine/CutsceneDirector';
import { drawCutsceneWorldFx, drawCutsceneScreenOverlay } from './CutsceneFxRenderer';
import {
  computeSignaturePose,
  drawSignatureActionFx,
  getActiveSignatureAction,
  type ActiveSignatureAction,
  type SignatureActionState,
} from '../engine/SignatureActionEngine';
import {
  HID_AMANO_WALK,
  HID_CRAB_IDLE,
  HID_CRAB_WAVE,
  HID_GOBY_HOP,
  HID_GOBY_REST,
  HID_ISOPOD_WALK_A,
  HID_ISOPOD_WALK_B,
  HID_FROG_COBALT,
  HID_FROG_COBALT_STARLIGHT,
  HID_FROG_GLASS,
  HID_FROG_GOLDEN,
  HID_MORPHO,
  HID_NEWT_LAND,
  HID_NEWT_SWIM,
  HID_OTO_SWIM,
  HID_SHRIMP_GOLDBACK_A,
  HID_SHRIMP_SNOW_A,
  HID_SHRIMP_WALK_A,
  HID_SHRIMP_WALK_B,
  HID_SNAIL_GLIDE_A,
  HID_SNAIL_GLIDE_B,
  HID_LIMPET_GLIDE_A,
  HID_LIMPET_GLIDE_B,
  HID_SNAIL_IVORY_A,
  HID_TETRA_NEON_GLOW_A,
  HID_TETRA_NEON_GLOW_B,
  HID_TETRA_SWIM_A,
  HID_TETRA_SWIM_B,
  renderHiDefFaunaCanvas,
} from './HiDefFaunaSprites';
import { FAR_PARALLAX_PAD, MIDBACK_PARALLAX_PAD, type BakedWorld } from './WorldBaker';
import { syncCritterDepthLayer } from '../engine/AmphibiousCritters';
import {
  BACKWALL_PARALLAX_PAD,
  drawUpperWaterVein,
  drawWallFloraLayer,
} from './BackWallBaker';
import type {
  WallAnchor,
  WallFloraSpecies,
  WallPlantInstance,
} from '../engine/LivingBackWall';
import type { GenesisParticle } from '../genesis/GenesisController';
import {
  drawEcoLensOverlay,
  type EcoLensMode,
  type EcoLensSnapshot,
} from '../engine/EcoLensOverlay';
import { drawWalnutShowcaseStage, drawLaminatedTankVessel } from './TankVesselRenderer';
import type { GlassFrogState } from '../engine/RareVisitorsEngine';
import type { RainforestWeather } from '../data/DailyChronicle';
import type { RareHighlightId } from '../engine/CareMomentum';

export interface Phase4VisualOverlay {
  glassFrog: GlassFrogState;
  tadpoleCount: number;
  unlockedMutations: string[];
  planariaLevel: number;
  weather: RainforestWeather;
  feedLeafLitter?: boolean;
  activeDrama?: ActiveMicroDrama | null;
  babyFrogletCount?: number;
  minSatiety?: number;
  ecoHighlightActive?: boolean;
  activeHighlightId?: RareHighlightId | null;
  highlightProgress?: number;
}

export type CameraPreset = 'standard' | 'overview' | 'macro';
export type ViewportMode = 'showcase' | 'genesis' | 'play';
export type PostcardFormat = 'panorama' | 'current' | 'fieldcard' | 'wallpaper';

export interface PostcardMeta {
  title?: string;
  subtitleLines?: string[];
  badgeText?: string;
}

export interface GenesisVisualOverlay {
  waterFillLevel: number;
  activeFlowing: boolean;
  isFillingWater?: boolean;
  waterfallPreview?: boolean;
  particles: GenesisParticle[];
  veilAlpha: number;
  showLid: boolean;
  lidOpenPct: number;
  timelapseLabel?: string;
  hardscapeDropOffsetY?: number;
  farDropY?: number;
  midBackDropY?: number;
  frontDropY?: number;
  hardscapeShakeY?: number;
  substrateRevealAlpha?: number;
}

export interface TankViewportRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class HD2DRenderer {
  private screenCanvas: HTMLCanvasElement;
  private screenCtx: CanvasRenderingContext2D;
  private pixelCanvas: HTMLCanvasElement;
  private pixelCtx: CanvasRenderingContext2D;
  private reflectCanvas: HTMLCanvasElement;
  private reflectCtx: CanvasRenderingContext2D;

  private world: BakedWorld;
  private eco: EcosystemEngine;
  private atlas: PixelSpriteAtlas;

  private cssW = 375;
  private cssH = 667;
  private dpr = 1;
  private viewportMode: ViewportMode = 'play';
  private pureLandscape = false;
  private genesisOverlay: GenesisVisualOverlay | null = null;
  private phase4Overlay: Phase4VisualOverlay | null = null;
  private extraSprites: Record<string, HTMLCanvasElement | null> = {};
  private ecoLensMode: EcoLensMode = 'off';
  private ecoLensSnapshot: EcoLensSnapshot | null = null;
  private inspectFocus: { x: number; y: number; until: number } | null = null;
  private isExportingPostcard = false;
  private tankRect: TankViewportRect = { x: 10, y: 58, w: 355, h: 525 };

  public camPreset: CameraPreset = 'standard';
  public camX = WORLD_W * 0.5;
  public camY = WORLD_H * 0.5;
  public zoom = 1.0;
  private targetCamX = WORLD_W * 0.5;
  private targetCamY = WORLD_H * 0.5;
  private targetZoom = 1.0;
  private pointerParallax = 0;
  private targetPointerParallax = 0;
  private overviewDockBottom = false;
  private overviewDockShiftY = 0;
  private activeCutscene: ActiveCutscene | null = null;
  private macroTrack: { speciesId: string; until: number } | null = null;
  private signatureActionState: SignatureActionState | null = null;
  private wallPlants: WallPlantInstance[] = [];
  private wallPlantingMode = false;
  private wallPlantSpecies: WallFloraSpecies = 'wall_fern';
  private lastBackWallOffsetX = -BACKWALL_PARALLAX_PAD;

  constructor(mountEl: HTMLElement, world: BakedWorld, eco: EcosystemEngine) {
    this.world = world;
    this.eco = eco;
    this.atlas = getPixelAtlas();

    this.screenCanvas = document.createElement('canvas');
    this.screenCanvas.style.width = '100%';
    this.screenCanvas.style.height = '100%';
    this.screenCanvas.style.display = 'block';
    mountEl.appendChild(this.screenCanvas);
    this.screenCtx = this.screenCanvas.getContext('2d')!;

    this.pixelCanvas = document.createElement('canvas');
    this.pixelCanvas.width = WORLD_W;
    this.pixelCanvas.height = WORLD_H;
    this.pixelCtx = this.pixelCanvas.getContext('2d')!;

    this.reflectCanvas = document.createElement('canvas');
    this.reflectCanvas.width = WORLD_W;
    this.reflectCanvas.height = 76;
    this.reflectCtx = this.reflectCanvas.getContext('2d')!;

    this.resize(mountEl.clientWidth || 375, mountEl.clientHeight || 667);
  }

  public setWorldAndEco(world: BakedWorld, eco: EcosystemEngine): void {
    this.world = world;
    this.eco = eco;
  }

  public setWallPlants(plants: WallPlantInstance[]): void {
    this.wallPlants = plants;
  }

  public setWallPlantingMode(active: boolean, species?: WallFloraSpecies): void {
    this.wallPlantingMode = active;
    if (species) this.wallPlantSpecies = species;
  }

  public findWallAnchorAtWorld(wx: number, wy: number, maxDist = 20): WallAnchor | null {
    const shiftX = Math.round(BACKWALL_PARALLAX_PAD + this.lastBackWallOffsetX);
    let best: WallAnchor | null = null;
    let bestDistSq = maxDist * maxDist;
    for (let i = 0; i < this.world.wallAnchors.length; i++) {
      const a = this.world.wallAnchors[i];
      const dx = wx - (a.x + shiftX);
      const dy = wy - a.y;
      const dSq = dx * dx + dy * dy;
      if (dSq <= bestDistSq) {
        bestDistSq = dSq;
        best = a;
      }
    }
    return best;
  }

  public setGenesisOverlay(overlay: GenesisVisualOverlay | null): void {
    this.genesisOverlay = overlay;
  }

  public setViewportMode(mode: ViewportMode): void {
    this.viewportMode = mode;
    if (mode !== 'play') {
      this.overviewDockBottom = false;
      this.overviewDockShiftY = 0;
      this.activeCutscene = null;
      this.macroTrack = null;
      this.signatureActionState = null;
    }
    this.recomputeTankRect();
    if (this.camPreset === 'overview') {
      this.targetZoom = this.getOverviewZoom();
    }
    this.clampCameraTargets();
  }

  public setPureLandscape(enabled: boolean): void {
    if (this.pureLandscape === enabled) return;
    this.pureLandscape = enabled;
    if (enabled) {
      this.overviewDockBottom = false;
      this.overviewDockShiftY = 0;
      this.macroTrack = null;
    }
    this.recomputeTankRect();
    if (this.camPreset === 'overview') {
      this.targetZoom = this.getOverviewZoom();
      this.targetCamX = WORLD_W * 0.5;
      this.targetCamY = WORLD_H * 0.5;
    }
    this.clampCameraTargets();
  }

  public setActiveCutscene(cutscene: ActiveCutscene | null): void {
    this.activeCutscene = cutscene;
  }

  public setSignatureActionState(state: SignatureActionState | null): void {
    this.signatureActionState = state;
  }

  private getSignaturePose(speciesId: string): {
    action: ActiveSignatureAction | null;
    ox: number;
    oy: number;
    forceBallRoll: boolean;
    forceWaveFrame: boolean;
    forceHopFrame: boolean;
    heartPulseRate: number;
  } {
    if (this.viewportMode !== 'play' || !this.signatureActionState) {
      return { action: null, ox: 0, oy: 0, forceBallRoll: false, forceWaveFrame: false, forceHopFrame: false, heartPulseRate: 1 };
    }
    const action = getActiveSignatureAction(this.signatureActionState, speciesId);
    if (!action) {
      return { action: null, ox: 0, oy: 0, forceBallRoll: false, forceWaveFrame: false, forceHopFrame: false, heartPulseRate: 1 };
    }
    const pose = computeSignaturePose(action, this.eco.elapsed);
    return {
      action,
      ox: Math.round(pose.offsetX),
      oy: Math.round(pose.offsetY),
      forceBallRoll: Boolean(pose.forceBallRoll),
      forceWaveFrame: Boolean(pose.forceWaveFrame),
      forceHopFrame: Boolean(pose.forceHopFrame),
      heartPulseRate: pose.heartPulseRate ?? 1,
    };
  }

  public setOverviewDockBottom(dockBottom: boolean): void {
    this.overviewDockBottom = dockBottom;
  }

  private getTargetOverviewDockShiftCss(): number {
    if (!this.overviewDockBottom || this.viewportMode !== 'play') {
      return 0;
    }
    const overviewTankH = WORLD_H * this.getHeightFitScale() * this.getOverviewZoom();
    const normalTankCy = this.tankRect.y + this.tankRect.h * 0.5;
    const desiredBottom = Math.min(this.tankRect.y + this.tankRect.h - 10, this.cssH - 96);
    const dockedTankCy = Math.max(normalTankCy, desiredBottom - overviewTankH * 0.5);
    return dockedTankCy - normalTankCy;
  }

  private recomputeTankRect(): void {
    if (this.pureLandscape && this.viewportMode === 'play') {
      const availW = Math.max(260, this.cssW - 24);
      const availH = Math.max(200, this.cssH - 18);
      const fitScale = Math.min(availW / WORLD_W, availH / WORLD_H);
      const tw = Math.max(240, Math.round(WORLD_W * fitScale));
      const th = Math.max(150, Math.round(WORLD_H * fitScale));
      this.tankRect = {
        x: Math.round((this.cssW - tw) * 0.5),
        y: Math.round((this.cssH - th) * 0.5),
        w: tw,
        h: th,
      };
      return;
    }
    if (this.viewportMode === 'showcase') {
      this.tankRect = {
        x: 6,
        y: 30,
        w: this.cssW - 12,
        h: Math.max(260, this.cssH - 122),
      };
    } else if (this.viewportMode === 'genesis') {
      const topY = 48;
      const availH = Math.max(220, Math.round((this.cssH - topY) * 0.58));
      this.tankRect = {
        x: 8,
        y: topY,
        w: this.cssW - 16,
        h: availH,
      };
    } else {
      this.tankRect = {
        x: 10,
        y: 58,
        w: this.cssW - 20,
        h: Math.max(250, this.cssH - 150),
      };
    }
  }

  public resize(width: number, height: number): void {
    this.cssW = Math.max(280, width);
    this.cssH = Math.max(260, height);
    const isAndroid = /Android/i.test(navigator.userAgent);
    this.dpr = Math.min(window.devicePixelRatio || 1, isAndroid ? 1.5 : 2.0);
    this.screenCanvas.width = Math.round(this.cssW * this.dpr);
    this.screenCanvas.height = Math.round(this.cssH * this.dpr);

    this.recomputeTankRect();

    if (this.camPreset === 'overview') {
      this.targetZoom = this.getOverviewZoom();
    }
    this.clampCameraTargets();
  }

  private getHeightFitScale(): number {
    return this.tankRect.h / WORLD_H;
  }

  private getOverviewZoom(): number {
    const base = this.getHeightFitScale();
    if (base <= 0) return 0.5;
    return Math.min(1.0, (this.tankRect.w - 4) / (WORLD_W * base));
  }

  public getOverviewZoomPublic(): number {
    return this.getOverviewZoom();
  }

  public getPixelCanvas(): HTMLCanvasElement {
    return this.pixelCanvas;
  }

  public setCameraDirect(camX: number, camY: number, zoom: number): void {
    this.camX = camX;
    this.camY = camY;
    this.zoom = zoom;
    this.targetCamX = camX;
    this.targetCamY = camY;
    this.targetZoom = zoom;
    this.clampCameraTargets();
    this.camX = this.targetCamX;
    this.camY = this.targetCamY;
  }

  public setCameraPreset(preset: CameraPreset): void {
    this.macroTrack = null;
    this.camPreset = preset;
    if (preset === 'overview') {
      this.targetZoom = this.getOverviewZoom();
      this.targetCamX = WORLD_W * 0.5;
      this.targetCamY = WORLD_H * 0.5;
    } else if (preset === 'standard') {
      this.targetZoom = 1.0;
      this.targetCamY = WORLD_H * 0.5;
    } else {
      this.targetZoom = 1.85;
    }
    this.clampCameraTargets();
  }

  public getRareAquaticPositions(): {
    oto: { x: number; y: number } | null;
    amano: { x: number; y: number } | null;
  } {
    if (this.eco.cyclingMaturity < 0.85 || this.eco.tetras.length === 0) {
      return { oto: null, amano: null };
    }
    const t = this.eco.elapsed;
    const activeWaterY = this.getActiveWaterY();
    const ox = Math.round(WORLD_W * 0.52 + Math.sin(t * 0.45) * 65);
    const oy = Math.round(activeWaterY + 26 + Math.cos(t * 0.9) * 8);
    const amanoCenter = Math.max(210, Math.min(WORLD_W - 210, Math.round((this.eco.valleyTargetX + WORLD_W * 0.5) * 0.5)));
    const ax = Math.max(125, Math.min(WORLD_W - 125, Math.round(amanoCenter + Math.sin(t * 0.24 + 1.2) * 115)));
    const floorA = this.world.sandProfile[Math.max(0, Math.min(WORLD_W - 1, ax))] ?? activeWaterY + 38;
    const swimLift = Math.round(Math.max(0, Math.sin(t * 0.68 + 0.5)) * 7);
    const ay = Math.round(Math.max(activeWaterY + 14, Math.min(TANK_BOTTOM_Y - 12, floorA - 3 - swimLift)));
    return {
      oto: { x: ox, y: oy },
      amano: this.eco.cyclingMaturity >= 0.92 ? { x: ax, y: ay } : null,
    };
  }

  private resolveTrackTarget(speciesId: string): { x: number; y: number } | null {
    const key = (speciesId || '').toLowerCase();
    if (key === 'cobalt_dart' || key === 'cobalt' || key === 'cobalt_frog') {
      for (const f of this.eco.frogs) {
        if (f.species === 'cobalt') return { x: f.x, y: f.y - 6 };
      }
    }
    if (key === 'golden_dart' || key === 'golden' || key === 'golden_frog') {
      for (const f of this.eco.frogs) {
        if (f.species === 'golden') return { x: f.x, y: f.y - 6 };
      }
    }
    if (key === 'glass_frog' && this.phase4Overlay && this.phase4Overlay.glassFrog.visible) {
      return { x: this.phase4Overlay.glassFrog.x + 7, y: this.phase4Overlay.glassFrog.y + 4 };
    }
    if ((key === 'morpho' || key === 'blue_morpho') && this.eco.morpho) {
      return { x: this.eco.morpho.x, y: this.eco.morpho.y };
    }
    if ((key === 'mystery_snail' || key === 'snail') && this.eco.snails.length > 0) {
      return { x: this.eco.snails[0].x, y: this.eco.snails[0].y - 3 };
    }
    if ((key === 'cherry_shrimp' || key === 'shrimp') && this.eco.shrimps.length > 0) {
      return { x: this.eco.shrimps[0].x, y: this.eco.shrimps[0].y - 2 };
    }
    if ((key === 'neon_tetra' || key === 'ember_tetra' || key === 'tetra') && this.eco.tetras.length > 0) {
      return { x: this.eco.tetras[0].x, y: this.eco.tetras[0].y };
    }
    if ((key === 'glow_limpet' || key === 'limpet') && this.eco.glowLimpets.length > 0) {
      return { x: this.eco.glowLimpets[0].x, y: this.eco.glowLimpets[0].y - 2 };
    }
    if (key === 'day_gecko' && this.eco.dayGeckos.length > 0) {
      return { x: this.eco.dayGeckos[0].x, y: this.eco.dayGeckos[0].y - 2 };
    }
    if (key === 'tree_snail' && this.eco.treeSnails.length > 0) {
      return { x: this.eco.treeSnails[0].x, y: this.eco.treeSnails[0].y - 2 };
    }
    if ((key === 'rubber_isopod' || key === 'isopod') && this.eco.isopods.length > 0) {
      return { x: this.eco.isopods[0].x, y: this.eco.isopods[0].y - 3 };
    }
    if (key === 'otocinclus' || key === 'oto') {
      return this.getRareAquaticPositions().oto;
    }
    if (key === 'amano_shrimp' || key === 'amano') {
      return this.getRareAquaticPositions().amano;
    }
    for (const c of this.eco.amphibiousCritters) {
      if (
        c.species === key ||
        (key === 'crab' && c.species === 'vampire_crab') ||
        (key === 'newt' && c.species === 'fire_newt') ||
        (key === 'goby' && c.species === 'stiphodon_goby')
      ) {
        return { x: c.x, y: c.y - 3 };
      }
    }
    return this.resolveDramaAnchor(speciesId);
  }

  public setMacroTrackTarget(speciesId: string, durationSec = 3.2): boolean {
    const pos = this.resolveTrackTarget(speciesId);
    if (!pos) return false;
    this.macroTrack = { speciesId, until: this.eco.elapsed + durationSec };
    this.camPreset = 'macro';
    this.targetZoom = 1.85;
    this.targetCamX = pos.x;
    this.targetCamY = pos.y;
    this.clampCameraTargets();
    return true;
  }

  public cancelMacroTrack(): void {
    this.macroTrack = null;
  }

  public panByScreenDelta(dxCss: number, dyCss: number): void {
    this.macroTrack = null;
    const scale = this.getHeightFitScale() * this.zoom;
    if (scale <= 0) return;
    this.targetCamX -= dxCss / scale;
    this.targetCamY -= dyCss / scale;
    this.clampCameraTargets();
  }

  public zoomByFactor(factor: number, focusCssX?: number, focusCssY?: number): void {
    this.macroTrack = null;
    const oldScale = this.getHeightFitScale() * this.zoom;
    const minZ = Math.min(0.4, this.getOverviewZoom() * 0.95);
    const nextZ = Math.max(minZ, Math.min(2.6, this.zoom * factor));
    if (focusCssX !== undefined && focusCssY !== undefined && oldScale > 0) {
      const worldPt = this.screenToWorld(focusCssX, focusCssY);
      this.zoom = nextZ;
      this.targetZoom = nextZ;
      this.camPreset = nextZ < this.getOverviewZoom() * 1.15 ? 'overview' : nextZ > 1.45 ? 'macro' : 'standard';
      const newScale = this.getHeightFitScale() * nextZ;
      if (worldPt && newScale > 0) {
        const cx = this.tankRect.x + this.tankRect.w * 0.5;
        const cy = this.tankRect.y + this.tankRect.h * 0.5;
        this.targetCamX = worldPt.x - (focusCssX - cx) / newScale;
        this.targetCamY = worldPt.y - (focusCssY - cy) / newScale;
        this.camX = this.targetCamX;
        this.camY = this.targetCamY;
      }
    } else {
      this.targetZoom = nextZ;
    }
    this.clampCameraTargets();
  }

  private clampCameraTargets(): void {
    const scale = this.getHeightFitScale() * this.targetZoom;
    const halfVisW = (this.tankRect.w * 0.5) / Math.max(0.01, scale);
    const halfVisH = (this.tankRect.h * 0.5) / Math.max(0.01, scale);

    if (halfVisW * 2 >= WORLD_W) {
      this.targetCamX = WORLD_W * 0.5;
    } else {
      this.targetCamX = Math.max(halfVisW, Math.min(WORLD_W - halfVisW, this.targetCamX));
    }

    if (halfVisH * 2 >= WORLD_H) {
      this.targetCamY = WORLD_H * 0.5;
    } else {
      this.targetCamY = Math.max(halfVisH, Math.min(WORLD_H - halfVisH, this.targetCamY));
    }
  }

  public screenToWorld(cssX: number, cssY: number): { x: number; y: number } | null {
    const r = this.tankRect;
    if (cssX < r.x || cssX > r.x + r.w || cssY < r.y || cssY > r.y + r.h) return null;
    const scale = this.getHeightFitScale() * this.zoom;
    const cx = r.x + r.w * 0.5;
    const cy = r.y + r.h * 0.5 + this.overviewDockShiftY;
    const wx = this.camX + (cssX - cx) / scale;
    const wy = this.camY + (cssY - cy) / scale;
    if (wx < 0 || wx >= WORLD_W || wy < 0 || wy >= WORLD_H) return null;
    return { x: wx, y: wy };
  }

  public isInsideTank(cssX: number, cssY: number): boolean {
    const r = this.tankRect;
    return cssX >= r.x && cssX <= r.x + r.w && cssY >= r.y && cssY <= r.y + r.h;
  }

  public setPointerParallax(nx: number): void {
    this.targetPointerParallax = Math.max(-1, Math.min(1, nx));
  }

  public updateCamera(sec: number): void {
    if (this.macroTrack) {
      if (this.eco.elapsed > this.macroTrack.until) {
        this.macroTrack = null;
      } else {
        const pos = this.resolveTrackTarget(this.macroTrack.speciesId);
        if (pos) {
          this.targetCamX = pos.x;
          this.targetCamY = pos.y;
          this.targetZoom = 1.85;
          this.clampCameraTargets();
        }
      }
    }
    const k = Math.min(1, sec * 10);
    this.zoom += (this.targetZoom - this.zoom) * k;
    this.camX += (this.targetCamX - this.camX) * k;
    this.camY += (this.targetCamY - this.camY) * k;
    this.overviewDockShiftY += (this.getTargetOverviewDockShiftCss() - this.overviewDockShiftY) * k;
    const pk = Math.min(1, sec * 4.5);
    this.pointerParallax += (this.targetPointerParallax - this.pointerParallax) * pk;
  }

  private drawContactShadow(
    ctx: CanvasRenderingContext2D,
    cx: number,
    bottomY: number,
    halfW: number,
    alphaScale = 1
  ): void {
    const rx = Math.round(cx);
    const ry = Math.round(bottomY);
    const hw = Math.max(2, Math.round(halfW));
    const s = Math.max(0.15, Math.min(1.4, alphaScale));
    ctx.fillStyle = `rgba(4, 11, 14, ${(0.42 * s).toFixed(3)})`;
    ctx.fillRect(rx - hw + 2, ry, Math.max(2, hw * 2 - 4), 1);
    ctx.fillStyle = `rgba(6, 14, 16, ${(0.26 * s).toFixed(3)})`;
    ctx.fillRect(rx - hw + 1, ry, 1, 1);
    ctx.fillRect(rx + hw - 2, ry, 1, 1);
    ctx.fillRect(rx - hw + 2, ry + 1, Math.max(2, hw * 2 - 4), 1);
    ctx.fillStyle = `rgba(6, 14, 16, ${(0.12 * s).toFixed(3)})`;
    ctx.fillRect(rx - hw, ry, 1, 1);
    ctx.fillRect(rx + hw - 1, ry, 1, 1);
  }

  private drawWetSpecular(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width = 2,
    strength = 1
  ): void {
    const dayFactor = this.eco.lightBlend <= 1 ? 1 - this.eco.lightBlend * 0.25 : Math.max(0.28, 0.75 - (this.eco.lightBlend - 1) * 0.45);
    const alpha = Math.max(0.08, Math.min(0.62, 0.42 * dayFactor * strength));
    const tint = this.eco.lightBlend > 1.35 ? '178, 232, 255' : '244, 255, 250';
    ctx.fillStyle = `rgba(${tint}, ${alpha.toFixed(3)})`;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(width)), 1);
  }

  private drawAnimalCausticGlint(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    activeWaterY: number,
    t: number,
    phase: number
  ): void {
    const depth = y - activeWaterY;
    if (depth <= 1 || depth >= 48 || this.eco.lightBlend > 1.25) return;
    const wave = Math.sin(t * 2.8 + phase * 1.7 + x * 0.08);
    if (wave <= 0.48) return;
    const depthFade = 1 - depth / 48;
    const alpha = ((wave - 0.48) / 0.52) * depthFade * 0.42;
    ctx.fillStyle = `rgba(218, 252, 240, ${alpha.toFixed(3)})`;
    ctx.fillRect(Math.round(x) - 1, Math.round(y), 2, 1);
  }

  private getSatietyVisualState(): { isHungry: boolean; isWellFed: boolean; satAlpha: number; sheenScale: number } {
    const sat = this.phase4Overlay?.minSatiety ?? this.eco.satietyLevel;
    const isHungry = sat < 42;
    const isWellFed = sat >= 75;
    return {
      isHungry,
      isWellFed,
      satAlpha: isHungry ? 0.86 : 1,
      sheenScale: isHungry ? 0.65 : isWellFed ? 1.15 : 1,
    };
  }

  private drawSprite(ctx: CanvasRenderingContext2D, frame: SpriteFrame, cx: number, bottomY: number): void {
    const dx = Math.round(cx - frame.w * 0.5);
    const dy = Math.round(bottomY - frame.h);
    ctx.drawImage(frame.canvas, dx, dy);
  }

  private drawRareSpriteCanvas(
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    centerX: number,
    bottomY: number,
    flipX = false
  ): void {
    const cx = Math.round(centerX);
    const dx = Math.round(centerX - canvas.width * 0.5);
    const dy = Math.round(bottomY - canvas.height);
    if (!flipX) {
      ctx.drawImage(canvas, dx, dy);
      return;
    }
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(canvas, Math.round(-canvas.width * 0.5), dy);
    ctx.restore();
  }

  private resolveDramaAnchor(species: string): { x: number; y: number } | null {
    for (let i = 0; i < this.eco.amphibiousCritters.length; i++) {
      const c = this.eco.amphibiousCritters[i];
      if (c.species === species) return { x: c.x, y: c.y };
    }
    if (species === 'cobalt_dart' || species === 'golden_dart') {
      const targetKey = species === 'cobalt_dart' ? 'cobalt' : 'golden';
      for (let i = 0; i < this.eco.frogs.length; i++) {
        if (this.eco.frogs[i].species === targetKey) {
          return { x: this.eco.frogs[i].x, y: this.eco.frogs[i].y };
        }
      }
      if (this.eco.frogs.length > 0) {
        return { x: this.eco.frogs[0].x, y: this.eco.frogs[0].y };
      }
    }
    if (species === 'morpho' && this.eco.morpho) {
      return { x: this.eco.morpho.x, y: this.eco.morpho.y };
    }
    if (species === 'cherry_shrimp' && this.eco.shrimps.length > 0) {
      return { x: this.eco.shrimps[0].x, y: this.eco.shrimps[0].y };
    }
    if (species === 'mystery_snail' && this.eco.snails.length > 0) {
      return { x: this.eco.snails[0].x, y: this.eco.snails[0].y };
    }
    return null;
  }

  private resolveCutsceneFocus(cutscene: ActiveCutscene): { x: number; y: number } {
    const sp = cutscene.request.focusSpecies;
    if (sp) {
      if (sp === 'glass_frog' && this.phase4Overlay && this.phase4Overlay.glassFrog.visible) {
        return { x: this.phase4Overlay.glassFrog.x + 7, y: this.phase4Overlay.glassFrog.y + 5 };
      }
      if (sp === 'bromeliad') {
        return { x: this.eco.bromeliadPos.x, y: this.eco.bromeliadPos.y };
      }
      const anchor = this.resolveDramaAnchor(sp);
      if (anchor) return anchor;
      if ((sp === 'rotala' || sp === 'flora') && this.eco.stems.length > 0) {
        return { x: this.eco.stems[0].x, y: this.eco.stems[0].baseY - 14 };
      }
    }
    if (
      cutscene.request.focusX !== undefined &&
      cutscene.request.focusY !== undefined &&
      Number.isFinite(cutscene.request.focusX) &&
      Number.isFinite(cutscene.request.focusY)
    ) {
      return { x: cutscene.request.focusX, y: cutscene.request.focusY };
    }
    return { x: WORLD_W * 0.5, y: this.getActiveWaterY() * 0.72 };
  }

  private drawStemPlant(ctx: CanvasRenderingContext2D, p: StemPlant): void {
    const t = this.eco.elapsed;
    const pts = getStemJoints(p, t, this.eco.windWaveX, this.eco.windEnergy);

    const bx = Math.round(p.x);
    const by = Math.round(p.baseY);
    if (p.species !== 'anubias') {
      // Grounded contact shadow where aquatic plant roots meet the riverbed sand
      ctx.fillStyle = 'rgba(6, 15, 15, 0.44)';
      ctx.fillRect(bx - 5, by, 10, 2);
      ctx.fillStyle = 'rgba(6, 15, 15, 0.24)';
      ctx.fillRect(bx - 7, by + 1, 14, 1);
    }

    if (p.species === 'marimo') {
      if (this.eco.lightBlend < 0.85 && this.eco.dissolvedO2 >= 6.8) {
        const pearl = renderRareCritterAsset(MARIMO_PEARLING);
        if (pearl) {
          this.drawRareSpriteCanvas(ctx, pearl, p.x, p.baseY, false);
          return;
        }
      }
      // Velvety rounded HD-2D Marimo moss ball with radial shading & fuzzy rim tufts
      ctx.fillStyle = PALETTE.moss.shadow;
      ctx.fillRect(bx - 5, by - 3, 10, 3);
      ctx.fillRect(bx - 6, by - 6, 12, 4);
      ctx.fillStyle = PALETTE.moss.dark;
      ctx.fillRect(bx - 6, by - 8, 12, 5);
      ctx.fillRect(bx - 5, by - 10, 10, 2);
      ctx.fillStyle = PALETTE.moss.mid;
      ctx.fillRect(bx - 5, by - 9, 10, 5);
      ctx.fillStyle = PALETTE.moss.bright;
      ctx.fillRect(bx - 4, by - 10, 7, 4);
      ctx.fillStyle = PALETTE.moss.tip;
      ctx.fillRect(bx - 3, by - 10, 4, 2);
      ctx.fillStyle = PALETTE.moss.dew;
      ctx.fillRect(bx - 2, by - 10, 2, 1);
      // Micro velvety fuzz tufts around the silhouette
      ctx.fillStyle = PALETTE.moss.bright;
      ctx.fillRect(bx - 7, by - 6, 1, 1);
      ctx.fillRect(bx + 6, by - 7, 1, 1);
      ctx.fillRect(bx - 4, by - 11, 1, 1);
      ctx.fillRect(bx + 2, by - 11, 1, 1);
      return;
    }

    if (p.species === 'anubias') {
      const sway = Math.round(Math.sin(t * 1.5 + p.phase) * 0.6);
      // Soft tight crevice shadow + creeping rhizome with delicate rootlets hugging the stone shoulder
      ctx.fillStyle = 'rgba(5, 16, 12, 0.36)';
      ctx.fillRect(bx - 6, by - 1, 12, 2);
      ctx.fillStyle = '#173624';
      ctx.fillRect(bx - 4, by - 2, 8, 2);
      ctx.fillStyle = 'rgba(130, 148, 122, 0.68)';
      ctx.fillRect(bx - 4, by, 1, 2);
      ctx.fillRect(bx - 3, by + 2, 1, 2);
      ctx.fillRect(bx + 2, by, 1, 3);
      ctx.fillRect(bx + 3, by + 2, 1, 1);
      // Short petioles fanning naturally from the rhizome
      ctx.fillStyle = PALETTE.moss.shadow;
      ctx.fillRect(bx - 3, by - 6, 1, 4);
      ctx.fillRect(bx, by - 9, 1, 7);
      ctx.fillRect(bx + 2, by - 7, 1, 5);

      const leaves = [
        { ox: -10 + sway, oy: -6, w: 9, h: 4, col: PALETTE.foliage.dark, hi: PALETTE.foliage.mid },
        { ox: 2 + sway, oy: -7, w: 9, h: 4, col: PALETTE.foliage.mid, hi: PALETTE.foliage.bright },
        { ox: -8 + sway, oy: -10, w: 9, h: 5, col: PALETTE.foliage.mid, hi: PALETTE.foliage.bright },
        { ox: 0 + sway, oy: -11, w: 8, h: 5, col: PALETTE.foliage.bright, hi: PALETTE.foliage.lit },
        { ox: -4 + sway, oy: -14, w: 9, h: 5, col: PALETTE.foliage.lit, hi: PALETTE.foliage.rim },
      ];
      for (const lf of leaves) {
        const lx = bx + lf.ox;
        const ly = by + lf.oy;
        // Rounded thick spade-shaped Anubias blade (trimmed corners + dark underside edge)
        ctx.fillStyle = PALETTE.foliage.shadow;
        ctx.fillRect(lx + 1, ly + lf.h - 1, Math.max(2, lf.w - 2), 1);
        ctx.fillStyle = lf.col;
        ctx.fillRect(lx + 1, ly, Math.max(2, lf.w - 2), lf.h - 1);
        ctx.fillRect(lx, ly + 1, lf.w, Math.max(1, lf.h - 2));
        // Visible central leaf midrib + glossy top-left specular pixel
        ctx.fillStyle = lf.hi;
        ctx.fillRect(lx + 2, ly + Math.floor(lf.h * 0.45), Math.max(2, lf.w - 4), 1);
        ctx.fillStyle = PALETTE.foliage.rim;
        ctx.fillRect(lx + 2, ly, Math.max(1, lf.w - 5), 1);
      }
      return;
    }

    const agedTips = this.eco.pruneVitality < 0.78;
    if (p.species === 'vallisneria') {
      // Translucent ribbon blades with dark shadowed edge + bright central mid-vein + tapered curled tip
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const prog = i / Math.max(1, pts.length - 1);
        const edgeCol = prog < 0.4 ? PALETTE.foliage.shadow : PALETTE.foliage.dark;
        const veinCol =
          agedTips && prog > 0.65
            ? '#9aa052'
            : prog < 0.35
              ? PALETTE.foliage.mid
              : prog < 0.72
                ? PALETTE.foliage.bright
                : PALETTE.foliage.lit;
        const rimCol =
          agedTips && prog > 0.65
            ? '#b8b15e'
            : prog < 0.5
              ? PALETTE.foliage.bright
              : PALETTE.foliage.rim;
        const steps = 6;
        for (let k = 0; k <= steps; k++) {
          const px = Math.round(a.x + ((b.x - a.x) * k) / steps);
          const py = Math.round(a.y + ((b.y - a.y) * k) / steps);
          if (i < pts.length - 2) {
            ctx.fillStyle = edgeCol;
            ctx.fillRect(px - 1, py, 1, 1);
            ctx.fillStyle = veinCol;
            ctx.fillRect(px, py, 1, 1);
            ctx.fillStyle = rimCol;
            ctx.fillRect(px + 1, py, 1, 1);
          } else {
            ctx.fillStyle = rimCol;
            ctx.fillRect(px, py, 1, 1);
          }
        }
      }
      return;
    }

    if (p.species === 'ludwigia') {
      // Broad opposite oval leaves: olive-emerald upper face + wine-crimson underside & copper-red crown
      const fadedL = this.eco.rotalaRedness < 0.38;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const prog = i / Math.max(1, pts.length - 1);
        const stemX = Math.round((a.x + b.x) * 0.5);
        const stemY = Math.round((a.y + b.y) * 0.5);
        const span = prog > 0.8 ? 3 : 5;
        const underCol = fadedL ? PALETTE.foliage.shadow : prog < 0.3 ? '#4c262b' : '#7b2534';
        const topCol =
          agedTips && prog > 0.68
            ? '#b8b15e'
            : fadedL
              ? prog < 0.45
                ? PALETTE.foliage.dark
                : PALETTE.foliage.mid
              : prog < 0.38
                ? PALETTE.foliage.mid
                : prog < 0.72
                  ? '#5c8c42'
                  : '#b8463e';
        const highlightCol =
          agedTips && prog > 0.68
            ? '#d0c670'
            : fadedL || prog < 0.55
              ? PALETTE.foliage.lit
              : '#e06c55';

        // Stout reddish-olive central stem
        ctx.fillStyle = fadedL ? PALETTE.foliage.shadow : '#61282c';
        ctx.fillRect(stemX, Math.round(b.y), 1, Math.ceil(p.segLen));

        // Opposite broad oval leaves (crimson underside + green/copper upper blade)
        ctx.fillStyle = underCol;
        ctx.fillRect(stemX - span, stemY + 1, span, 1);
        ctx.fillRect(stemX + 1, stemY + 1, span, 1);

        ctx.fillStyle = topCol;
        ctx.fillRect(stemX - span, stemY - 1, span, 2);
        ctx.fillRect(stemX + 1, stemY - 1, span, 2);

        ctx.fillStyle = highlightCol;
        ctx.fillRect(stemX - Math.max(1, span - 1), stemY - 1, Math.max(1, span - 2), 1);
        ctx.fillRect(stemX + 2, stemY - 1, Math.max(1, span - 2), 1);

        if (prog > 0.8) {
          ctx.fillStyle = fadedL ? PALETTE.foliage.bright : '#c94a3f';
          ctx.fillRect(stemX - 2, Math.round(b.y) - 1, 5, 2);
          ctx.fillStyle = agedTips ? '#d0c670' : fadedL ? PALETTE.foliage.rim : '#ee8266';
          ctx.fillRect(stemX - 1, Math.round(b.y) - 2, 3, 1);
        }
      }
      return;
    }

    // Layered HD-2D coral-crimson Rotala whorls: dark back-layer leaves + vibrant front opposing leaflets + glowing crown bud
    const hasCrimsonRotala =
      (this.phase4Overlay?.unlockedMutations ?? []).indexOf('rotala_crimson') !== -1;
    const faded = this.eco.rotalaRedness < (hasCrimsonRotala ? 0.25 : 0.45);
    const crimsonPulse = hasCrimsonRotala ? 0.5 + 0.5 * Math.sin(t * 2.6 + p.phase) : 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const prog = i / Math.max(1, pts.length - 1);
      const stemX = Math.round((a.x + b.x) * 0.5);
      const stemY = Math.round((a.y + b.y) * 0.5);

      const backLeafCol = faded
        ? PALETTE.foliage.shadow
        : hasCrimsonRotala
          ? prog < 0.2
            ? PALETTE.foliage.shadow
            : '#521226'
          : prog < 0.32
            ? PALETTE.foliage.shadow
            : PALETTE.ruby.deep;
      const leafCol = faded
        ? prog < 0.35
          ? PALETTE.foliage.dark
          : prog < 0.72
            ? PALETTE.foliage.mid
            : PALETTE.foliage.bright
        : hasCrimsonRotala
          ? prog < 0.18
            ? '#742038'
            : prog < 0.45
              ? '#b01c42'
              : prog < 0.75
                ? '#e62e58'
                : '#ff5273'
          : prog < 0.28
            ? PALETTE.foliage.mid
            : prog < 0.54
              ? PALETTE.ruby.dark
              : prog < 0.8
                ? PALETTE.ruby.mid
                : PALETTE.ruby.bright;
      const tipCol =
        agedTips && prog > 0.65
          ? '#b8b15e'
          : faded || (!hasCrimsonRotala && prog < 0.34)
            ? PALETTE.foliage.lit
            : hasCrimsonRotala
              ? prog > 0.7
                ? '#ffd27d'
                : '#ff8da1'
              : PALETTE.ruby.glow;
      const span = prog > 0.82 ? 2 : i % 2 === 0 ? 4 : 3;
      const altY = i % 2 === 0 ? 0 : 1;

      // Back-layer shadowed opposing leaflets behind the stem for 3D cylindrical volume
      ctx.fillStyle = backLeafCol;
      ctx.fillRect(stemX - Math.max(1, span - 1), stemY + 1 + altY, Math.max(1, span - 1), 1);
      ctx.fillRect(stemX + 1, stemY + (2 - altY), Math.max(1, span - 1), 1);

      // Central stem
      ctx.fillStyle = (hasCrimsonRotala ? prog > 0.25 : prog > 0.48) && !faded ? PALETTE.ruby.deep : PALETTE.foliage.shadow;
      ctx.fillRect(stemX, Math.round(b.y), 1, Math.ceil(p.segLen));

      // Front angled left & right rounded leaflets curving upward
      ctx.fillStyle = leafCol;
      ctx.fillRect(stemX - span, stemY - 1 + altY, span, 1);
      ctx.fillRect(stemX - Math.max(1, span - 1), stemY + altY, Math.max(1, span - 1), 1);
      ctx.fillRect(stemX + 1, stemY + (1 - altY), span, 1);
      ctx.fillRect(stemX + 1, stemY - 1 + (1 - altY), Math.max(1, span - 1), 1);

      if (prog > 0.45) {
        ctx.fillStyle = tipCol;
        ctx.fillRect(stemX - span, stemY - 1 + altY, 1, 1);
        ctx.fillRect(stemX + span, stemY - 1 + (1 - altY), 1, 1);
      }
      if (prog > 0.8) {
        // Sunlit coral-crimson (or mutated blood-lotus) crown rosette bud
        ctx.fillStyle = faded ? PALETTE.foliage.lit : hasCrimsonRotala ? '#ff4770' : PALETTE.ruby.bright;
        ctx.fillRect(stemX - 2, Math.round(b.y) - 1, 5, 1);
        ctx.fillStyle = agedTips
          ? '#b8b15e'
          : faded
            ? PALETTE.foliage.rim
            : hasCrimsonRotala
              ? '#ff9b73'
              : PALETTE.ruby.glow;
        ctx.fillRect(stemX - 1, Math.round(b.y) - 2, 3, 1);
        ctx.fillStyle = hasCrimsonRotala && !faded && !agedTips && crimsonPulse > 0.45 ? '#ffe7a0' : ctx.fillStyle;
        ctx.fillRect(stemX, Math.round(b.y) - 3, 1, 1);
      }
    }
  }

  private drawHangingVines(ctx: CanvasRenderingContext2D, layer?: 'back' | 'front'): void {
    const t = this.eco.elapsed;
    for (const v of this.eco.vines) {
      if (layer === 'back' && v.id % 2 !== 0) continue;
      if (layer === 'front' && v.id % 2 === 0) continue;
      const pts = getVineJoints(v, t, this.eco.windWaveX, this.eco.windEnergy);
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const mx = Math.round((a.x + b.x) * 0.5);
        const my = Math.round((a.y + b.y) * 0.5);
        ctx.fillStyle = PALETTE.moss.shadow;
        ctx.fillRect(Math.round(a.x), Math.round(a.y), 1, Math.ceil(v.segLen));

        // Natural irregular trailing leaf clusters (avoid monotonous uniform ladder rungs)
        const pattern = (i * 3 + v.id) % 5;
        if (pattern === 0 || pattern === 2) {
          const dir = pattern === 0 ? -1 : 1;
          ctx.fillStyle = PALETTE.moss.mid;
          ctx.fillRect(mx + dir, my, 2, 2);
          ctx.fillStyle = PALETTE.moss.bright;
          ctx.fillRect(mx + dir * 2, my + 1, 2, 1);
          ctx.fillStyle = PALETTE.moss.tip;
          ctx.fillRect(mx + dir * 3, my + 1, 1, 1);
        } else if (pattern === 1 || pattern === 4) {
          const dir = pattern === 1 ? 1 : -1;
          ctx.fillStyle = PALETTE.moss.bright;
          ctx.fillRect(mx + dir, my + 1, 1, 2);
          ctx.fillStyle = PALETTE.moss.dark;
          ctx.fillRect(mx - dir, my, 1, 1);
        }
        if (i === pts.length - 2) {
          if (this.eco.mossDryness > 0.45) {
            ctx.fillStyle = '#9aa052';
            ctx.fillRect(Math.round(b.x), Math.round(b.y), 1, 2);
          } else {
            const tipSprite = renderFloraAsset(FERN_VINE_TIP_DEW);
            if (tipSprite) {
              ctx.drawImage(tipSprite, Math.round(b.x - 6), Math.round(b.y - 2));
            } else {
              ctx.fillStyle = PALETTE.moss.dark;
              ctx.fillRect(Math.round(b.x), Math.round(b.y), 1, 2);
              ctx.fillStyle = PALETTE.moss.dew;
              ctx.fillRect(Math.round(b.x), Math.round(b.y) + 2, 1, 1);
            }
          }
        }
      }
    }
  }

  private drawAerialFerns(ctx: CanvasRenderingContext2D): void {
    const t = this.eco.elapsed;
    const dry = this.eco.mossDryness;
    for (const f of this.eco.ferns) {
      const gust = Math.max(0, 1 - Math.abs(f.x - this.eco.windWaveX) / 110) * this.eco.windEnergy;
      for (let i = 0; i < f.fronds; i++) {
        const spread = (i - (f.fronds - 1) * 0.5) * 0.46;
        const frondLen = Math.round((10 + (i % 2) * 4) * f.scale);
        const sway = Math.sin(t * 2.0 + f.phase + i) * (0.7 + this.eco.windEnergy * 1.6) * (1 - dry * 0.5) + gust * 3.0;
        for (let s = 1; s <= frondLen; s++) {
          const p = s / frondLen;
          const fx = Math.round(f.x + Math.sin(spread) * s * 1.48 + sway * p * p);
          const fy = Math.round(f.y - Math.cos(spread) * s * 0.94 + p * p * (3.2 + dry * 3.8));
          ctx.fillStyle =
            dry > 0.45
              ? p < 0.35
                ? '#556134'
                : p < 0.72
                  ? '#8d964b'
                  : '#b8b15e'
              : p < 0.35
                ? PALETTE.moss.dark
                : p < 0.72
                  ? PALETTE.moss.bright
                  : PALETTE.moss.tip;
          ctx.fillRect(fx, fy, 1, 1);
          if (s % 2 === 1 && s > 2 && p < 0.85) {
            const wing = spread >= 0 ? 1 : -1;
            ctx.fillRect(fx + wing, fy + (p > 0.55 ? 1 : 0), p > 0.6 ? 1 : 2, 1);
          }
        }
      }
    }
  }

  private drawFloatingFrogbit(ctx: CanvasRenderingContext2D, surfaceY: number): void {
    const cover = Math.max(0, Math.min(1, this.eco.duckweedCover));
    if (cover <= 0.01) return;

    const t = this.eco.elapsed;
    const heroFloaters = this.eco.floaters;
    const visibleHeroCount = Math.min(
      heroFloaters.length,
      Math.max(1, Math.round(heroFloaters.length * Math.min(1, cover / 0.35)))
    );

    for (let i = 0; i < visibleHeroCount; i++) {
      const fl = heroFloaters[i];
      const fx = Math.round(fl.x);
      const fy = Math.round(surfaceY + Math.sin(fl.x * 0.06 + t * 2.6) * 0.6);
      // Leaf pads
      ctx.fillStyle = PALETTE.moss.dark;
      ctx.fillRect(fx - 2, fy - 1, fl.width, 1);
      ctx.fillStyle = PALETTE.moss.tip;
      ctx.fillRect(fx - 1, fy - 2, Math.max(2, fl.width - 2), 1);
      // Fine delicate hanging underwater rootlets
      ctx.fillStyle = 'rgba(164, 212, 178, 0.55)';
      for (let r = 0; r < fl.roots.length; r++) {
        const rx = fx - 1 + r * 2;
        const rLen = fl.roots[r];
        for (let ry = 1; ry <= rLen; ry++) {
          const drift = Math.round(Math.sin(t * 2.4 + fl.phase + ry * 0.5) * 0.6);
          ctx.fillRect(rx + drift, fy + ry, 1, 1);
        }
      }
    }

    // Extra duckweed mat clusters scale smoothly from 20% -> 100% coverage so blooms & pruning are unmistakably visible
    if (cover > 0.2) {
      const extraRatio = Math.min(1, (cover - 0.2) / 0.7);
      const extraCount = Math.round(extraRatio * 34);
      const spanMin = 122;
      const spanW = WORLD_W - 156;
      for (let i = 0; i < extraCount; i++) {
        const seed = (i * 73 + 29) % 100;
        const driftX = (t * (1.2 + (i % 3) * 0.45) + this.eco.windEnergy * 8) % spanW;
        const rawX = spanMin + (((seed / 100) * spanW + driftX) % spanW);
        const fx = Math.round(rawX);
        const fy = Math.round(surfaceY + Math.sin(rawX * 0.07 + t * 2.4 + i) * 0.5);
        const w = 4 + (i % 4);
        ctx.fillStyle = i % 2 === 0 ? PALETTE.moss.dark : '#2e6b34';
        ctx.fillRect(fx - 1, fy - 1, w, 1);
        ctx.fillStyle = i % 3 === 0 ? '#78cc58' : PALETTE.moss.tip;
        ctx.fillRect(fx, fy - 2, Math.max(2, w - 2), 1);
        if (i % 2 === 0) {
          ctx.fillStyle = 'rgba(154, 206, 170, 0.42)';
          const rootLen = 2 + (i % 3);
          for (let ry = 1; ry <= rootLen; ry++) {
            ctx.fillRect(fx + 1, fy + ry, 1, 1);
          }
        }
      }
    }
  }

  private drawFrog(ctx: CanvasRenderingContext2D, f: DartFrog): void {
    const isBlue = f.species === 'cobalt';
    const pairMap = isBlue ? this.atlas.blueFrog : this.atlas.yellowFrog;
    let pair = pairMap.idle;

    if (f.state === 'sleep') {
      pair = pairMap.sleep;
    } else if (f.state === 'crouch' || f.state === 'stalk') {
      pair = pairMap.crouch;
    } else if (f.state === 'leap') {
      pair = pairMap.leap;
    } else if (f.state === 'tongue' && isBlue) {
      pair = this.atlas.blueFrog.tongue;
    } else if (f.blinkTimer < 0) {
      pair = pairMap.blink;
    }

    const frame = f.facing === 1 ? pair.right : pair.left;
    const haloKey = isBlue ? 'cobalt_dart' : 'golden_dart';
    const sig = this.getSignaturePose(haloKey);
    if (f.state === 'leap') {
      const p = Math.max(0, Math.min(1, f.hopProgress));
      const arc = Math.sin(p * Math.PI);
      const gx = f.hopFrom.x + (f.hopTo.x - f.hopFrom.x) * p;
      const gy = f.hopFrom.y + (f.hopTo.y - f.hopFrom.y) * p + 1;
      this.drawContactShadow(ctx, gx, gy, 6 - arc * 2.2, 1 - arc * 0.65);
    } else if (f.state !== 'bathing') {
      this.drawContactShadow(ctx, f.x, f.y + 1, 6);
    }
    const fx = f.x + sig.ox;
    const fy = f.y + 1 + sig.oy;
    const satVis = this.getSatietyVisualState();
    let scaleX = f.state === 'crouch' || f.state === 'stalk' ? 1.07 : f.state === 'leap' ? 0.94 : 1;
    let scaleY = f.state === 'crouch' || f.state === 'stalk' ? 0.91 : f.state === 'leap' ? 1.06 : 1;
    if (f.state === 'idle') {
      if (satVis.isWellFed) scaleX *= 1.03;
      else if (satVis.isHungry) scaleY *= 0.96;
    }
    const firstCobaltFrog = this.eco.frogs.find((fr) => fr.species === 'cobalt');
    const hasStarlight =
      isBlue &&
      f === firstCobaltFrog &&
      Boolean(this.phase4Overlay && this.phase4Overlay.unlockedMutations.indexOf('frog_starlight') !== -1);
    const canUseHiDefFrog =
      (f.state === 'idle' || f.state === 'crouch' || f.state === 'stalk' || f.state === 'bathing') &&
      f.blinkTimer >= 0;
    const hiFrogCanvas = canUseHiDefFrog
      ? renderHiDefFaunaCanvas(hasStarlight ? HID_FROG_COBALT_STARLIGHT : isBlue ? HID_FROG_COBALT : HID_FROG_GOLDEN)
      : null;
    const starFrog =
      !hiFrogCanvas && hasStarlight && f.blinkTimer >= 0
        ? renderRareCritterAsset(FROG_STARLIGHT_IDLE)
        : null;
    ctx.save();
    if (satVis.satAlpha < 1) ctx.globalAlpha *= satVis.satAlpha;
    if (hasStarlight) {
      const pulse = 0.55 + 0.45 * Math.sin(this.eco.elapsed * 3.4 + f.x * 0.08);
      const auraR = 9 + pulse * 2.5;
      const auraGrad = ctx.createRadialGradient(fx, fy - 6, 1, fx, fy - 6, auraR);
      auraGrad.addColorStop(0, `rgba(125, 249, 255, ${(0.26 + pulse * 0.14).toFixed(2)})`);
      auraGrad.addColorStop(0.55, `rgba(116, 86, 255, ${(0.16 + pulse * 0.08).toFixed(2)})`);
      auraGrad.addColorStop(1, 'rgba(72, 42, 180, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(fx, fy - 6, auraR, 0, Math.PI * 2);
      ctx.fill();
    }
    const frogJuvScale = f.juvenileProgress !== undefined && f.juvenileProgress < 1 ? 0.76 + 0.24 * f.juvenileProgress : 1;
    const effScaleX = scaleX * frogJuvScale;
    const effScaleY = scaleY * frogJuvScale;
    if (effScaleX !== 1 || effScaleY !== 1) {
      ctx.translate(fx, fy);
      ctx.scale(effScaleX, effScaleY);
      ctx.translate(-fx, -fy);
    }
    if (hiFrogCanvas) {
      this.drawRareSpriteCanvas(ctx, hiFrogCanvas, fx, fy, f.facing === 1);
    } else if (starFrog) {
      this.drawRareSpriteCanvas(ctx, starFrog, fx, fy, f.facing === 1);
    } else {
      this.drawSprite(ctx, frame, fx, fy);
    }
    if (hasStarlight) {
      const tw = this.eco.elapsed * 4.2 + f.x * 0.13;
      const mx1 = Math.round(fx + Math.cos(tw) * 6);
      const my1 = Math.round(fy - 10 + Math.sin(tw * 1.3) * 2.2);
      const mx2 = Math.round(fx - Math.cos(tw * 0.8) * 5);
      const my2 = Math.round(fy - 5 - Math.sin(tw) * 2.0);
      ctx.fillStyle = 'rgba(255, 245, 165, 0.9)';
      ctx.fillRect(mx1, my1, 1, 1);
      ctx.fillStyle = 'rgba(130, 250, 255, 0.85)';
      ctx.fillRect(mx2, my2, 1, 1);
    }
    if (f.state !== 'leap' && f.state !== 'sleep' && Math.sin(this.eco.elapsed * 3.2 + f.x * 0.1) > 0.35) {
      ctx.fillStyle = hasStarlight ? 'rgba(255, 243, 161, 0.88)' : isBlue ? 'rgba(155, 226, 255, 0.72)' : 'rgba(255, 233, 125, 0.72)';
      ctx.fillRect(Math.round(fx + f.facing * 2) - 1, Math.round(fy - 3), 2, 1);
    }
    if (this.eco.lightBlend > 1.25 && f.state !== 'sleep' && f.blinkTimer >= 0) {
      ctx.fillStyle = isBlue ? 'rgba(182, 242, 255, 0.65)' : 'rgba(255, 244, 176, 0.65)';
      ctx.fillRect(Math.round(fx + f.facing * 4), Math.round(fy - 9), 1, 1);
    }
    this.drawWetSpecular(ctx, fx - f.facing * 1, fy - 7, 2, 0.9 * satVis.sheenScale);
    ctx.restore();
    if (sig.action) {
      drawSignatureActionFx(ctx, f.x + sig.ox, f.y + sig.oy, sig.action, this.eco.elapsed);
    }
    if (this.eco.hasSpeciesHalo(haloKey) || this.eco.hasSpeciesHalo(`${f.species}_frog`)) {
      this.drawBreathingHalo(ctx, f.x, f.y - 6, this.eco.elapsed, '116, 250, 224');
    }

    if (f.state === 'tongue' && f.tongueTarget) {
      const ext = Math.sin(f.tongueProgress * Math.PI);
      const mouthX = Math.round(f.x + f.facing * 6);
      const mouthY = Math.round(f.y - 7);
      const tx = Math.round(mouthX + (f.tongueTarget.x - mouthX) * ext);
      const ty = Math.round(mouthY + (f.tongueTarget.y - mouthY) * ext);
      const steps = Math.max(1, Math.ceil(Math.hypot(tx - mouthX, ty - mouthY)));
      ctx.fillStyle = '#ff6b8b';
      for (let i = 0; i <= steps; i++) {
        const px = Math.round(mouthX + ((tx - mouthX) * i) / steps);
        const py = Math.round(mouthY + ((ty - mouthY) * i) / steps);
        ctx.fillRect(px, py, 1, 1);
      }
      ctx.fillStyle = '#ffb8c6';
      ctx.fillRect(tx - 1, ty - 1, 2, 2);
    }
  }

  private drawWaterfall(
    ctx: CanvasRenderingContext2D,
    waterSurfaceY: number,
    isFlowing: boolean,
    previewMode = false,
    layer: 'rear' | 'front' = 'rear'
  ): void {
    if (!isFlowing && !previewMode) return;
    const t = this.eco.elapsed;
    const isDryPreview = previewMode && !isFlowing;
    const baseTopY = Math.max(82, Math.min(186, Math.round(this.world.waterfallTopY)));
    const bottomY = Math.max(
      baseTopY + 68,
      Math.min(314, isDryPreview ? 308 : Math.round(waterSurfaceY + 1))
    );
    if (bottomY - baseTopY <= 16) return;

    const fiVal = this.eco.flowIntensity;
    const isStill = fiVal <= 0.45;
    const isRapids = fiVal >= 1.25;
    const baseWidthScale = isStill ? 0.56 : isRapids ? 1.38 : 1.0;
    const speedScale = isStill ? 0.62 : isRapids ? 1.48 : 1.0;
    const isMineral = this.world.recipe.waterSource === 'spring_mineral';
    const wfDepth = this.world.waterfallDepth ?? 'split_mid';
    // When waterfallDepth is 'behind_mid', ALL cascade + plunge mist stay strictly behind midHardscapeCanvas!
    if (layer === 'front' && wfDepth === 'behind_mid') return;

    // 构图 1「中央双瀑」：中轴左右高低错落的双股真瀑布；其余构图保持单股主瀑
    const isTwinCentral = this.world.recipe.hardscapeVariant === 1;
    const streams = isTwinCentral
      ? [
          { cx: this.world.waterfallX - 24, yTop: baseTopY, wMult: 0.85, mistX: this.world.waterfallX - 28, phaseOff: 0 },
          { cx: this.world.waterfallX + 28, yTop: Math.min(bottomY - 38, baseTopY + 14), wMult: 0.72, mistX: this.world.waterfallX + 24, phaseOff: 2.1 },
        ]
      : [
          { cx: this.world.waterfallX + 4, yTop: baseTopY, wMult: 1.0, mistX: this.world.waterfallX, phaseOff: 0 },
        ];

    for (let stIdx = 0; stIdx < streams.length; stIdx++) {
      const st = streams[stIdx];
      const topY = st.yTop;
      const totalH = bottomY - topY;
      if (totalH <= 16) continue;
      const wfCx = st.cx;
      const widthScale = baseWidthScale * st.wMult;
      const stT = t + st.phaseOff;
      const split1 = topY + Math.round(totalH * 0.34);
      const split2 = topY + Math.round(totalH * 0.68);

      ctx.save();
      if (isDryPreview) {
        ctx.globalAlpha = 0.62;
      }

      // 1) Wet cleft rock darkening underlay + 3 translucent silk veil tiers
      const tiers = [
        { y0: topY, y1: split1, xShift: 0, wTop: Math.round(14 * widthScale), wBot: Math.round(20 * widthScale) },
        { y0: split1 - 3, y1: split2, xShift: 3, wTop: Math.round(19 * widthScale), wBot: Math.round(26 * widthScale) },
        { y0: split2 - 3, y1: bottomY, xShift: 6, wTop: Math.round(24 * widthScale), wBot: Math.round(34 * widthScale) },
      ];
      const drawMainCascade = layer === 'rear' || wfDepth === 'in_front_of_mid';
      const frontCascadeAlpha = layer === 'front' ? (wfDepth === 'in_front_of_mid' ? 0.62 : 0) : 1.0;
      if (drawMainCascade) {
        if (layer === 'front') {
          ctx.globalAlpha = (isDryPreview ? 0.62 : 1) * frontCascadeAlpha;
        }
        for (let ti = 0; ti < tiers.length; ti++) {
          const tr = tiers[ti];
          const hSpan = tr.y1 - tr.y0;
          if (hSpan <= 2) continue;

          for (let dy = 0; dy < hSpan; dy += 2) {
            const y = tr.y0 + dy;
            const prog = dy / Math.max(1, hSpan);
            const halfW = (tr.wTop + (tr.wBot - tr.wTop) * prog) * 0.5;
            const sway = Math.sin(dy * 0.16 - stT * 4.4 * speedScale + ti * 1.3) * (isStill ? 0.4 : 0.85);
            const cx = wfCx + tr.xShift + prog * 2.5 + sway;

            const wetW = halfW + 4;
            const wetGrad = ctx.createLinearGradient(cx - wetW, y, cx + wetW, y);
            wetGrad.addColorStop(0, 'rgba(14, 52, 62, 0)');
            wetGrad.addColorStop(0.5, isMineral ? 'rgba(16, 62, 86, 0.28)' : 'rgba(14, 52, 62, 0.28)');
            wetGrad.addColorStop(1, 'rgba(14, 52, 62, 0)');
            ctx.fillStyle = wetGrad;
            ctx.fillRect(Math.round(cx - wetW), y, Math.ceil(wetW * 2), 2);

            const veilPeak = isStill ? 0.18 : isRapids ? 0.36 : 0.3;
            const veilSide = isStill ? 0.11 : isRapids ? 0.25 : 0.2;
            const g = ctx.createLinearGradient(cx - halfW, y, cx + halfW, y);
            g.addColorStop(0, 'rgba(72, 164, 168, 0)');
            g.addColorStop(0.24, isMineral ? `rgba(138, 224, 248, ${veilSide})` : `rgba(124, 218, 214, ${veilSide})`);
            g.addColorStop(0.5, isMineral ? `rgba(218, 250, 255, ${veilPeak})` : `rgba(202, 250, 245, ${veilPeak})`);
            g.addColorStop(0.76, isMineral ? `rgba(138, 224, 248, ${veilSide})` : `rgba(124, 218, 214, ${veilSide})`);
            g.addColorStop(1, 'rgba(72, 164, 168, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(Math.round(cx - halfW), y, Math.ceil(halfW * 2), 2);
          }

          // Organic curved lip crest beads at each stone step (no flat 2px bar)
          const lipW = Math.round(tr.wTop * 0.86);
          for (let lx = -lipW; lx <= lipW; lx += 2) {
            const arch = Math.round((lx * lx) / Math.max(24, lipW * 4.2));
            const shimmer = ((Math.abs(lx) + Math.floor(stT * 7 * speedScale + ti)) % (isRapids ? 3 : 4) === 0);
            ctx.fillStyle = shimmer ? 'rgba(242, 255, 252, 0.82)' : isMineral ? 'rgba(198, 246, 255, 0.5)' : 'rgba(182, 242, 236, 0.46)';
            ctx.fillRect(Math.round(wfCx + tr.xShift + lx * 0.55), tr.y0 + arch, 2, 1);
          }
        }

        // 2) Staggered fine-silk falling filaments (scaled count & speed for still / mid / rapids)
        const filaments = [
          { off: -9, xBias: 0, tierMask: 7, speed: 74, col: '#d4fcf8' },
          { off: -6, xBias: 1, tierMask: 7, speed: 88, col: isMineral ? '#a6ebff' : '#95ede6' },
          { off: -3, xBias: 2, tierMask: 7, speed: 66, col: '#e8fffd' },
          { off: 0, xBias: 3, tierMask: 7, speed: 96, col: '#c7faf5' },
          { off: 3, xBias: 4, tierMask: 7, speed: 78, col: '#f2ffff' },
          { off: 6, xBias: 5, tierMask: 7, speed: 84, col: isMineral ? '#9be5fc' : '#84e5de' },
          { off: 9, xBias: 6, tierMask: 6, speed: 72, col: '#d8fcf8' },
          { off: -12, xBias: -1, tierMask: 4, speed: 64, col: '#9ceee7' },
          { off: 12, xBias: 7, tierMask: 6, speed: 69, col: '#bdf5ef' },
        ];
        const activeThreads = isStill ? 5 : filaments.length;
        for (let fi = 0; fi < activeThreads; fi++) {
          const f = filaments[fi];
          for (let ti = 0; ti < tiers.length; ti++) {
            if ((f.tierMask & (1 << ti)) === 0) continue;
            const tr = tiers[ti];
            const hSpan = tr.y1 - tr.y0;
            if (hSpan <= 8) continue;
            const count = Math.max(2, Math.floor((hSpan / (isRapids ? 10 : 13))));
            for (let k = 0; k < count; k++) {
              const prog = ((stT * ((f.speed * speedScale) / hSpan) + k / count + fi * 0.17 + ti * 0.23) % 1);
              const sy = tr.y0 + prog * hSpan;
              const spread = widthScale * (1 + prog * (0.28 + ti * 0.14));
              const wave = Math.sin(sy * 0.19 - stT * 6.0 * speedScale + fi) * (isStill ? 0.45 : 0.9);
              const sx = Math.round(wfCx + tr.xShift + f.off * spread + f.xBias * prog + wave);
              const segLen = Math.min(isRapids ? 10 : 8, Math.max(3, Math.round(tr.y1 - sy)));
              const alpha = ((isStill ? 0.28 : 0.38) + 0.42 * (1 - Math.abs(prog - 0.5) * 1.2)).toFixed(2);
              ctx.fillStyle = f.col;
              ctx.globalAlpha = isDryPreview ? Number(alpha) * 0.68 : Number(alpha);
              ctx.fillRect(sx, Math.round(sy), 1, segLen);
            }
          }
        }
      }
      ctx.globalAlpha = isDryPreview ? 0.62 : 1;

      // 3) Soft radial mist puffs: placed strictly according to recipe's waterfallDepth plane
      const mistScale = (isStill ? 0.42 : isRapids ? 1.38 : 1.0) * st.wMult;
      const mistAlphaMult = isStill ? 0.38 : isRapids ? 1.32 : 1.0;
      const drawBasinHere = (wfDepth === 'behind_mid' && layer === 'rear') || (wfDepth !== 'behind_mid' && layer === 'front');
      const mistNodes: Array<{ x: number; y: number; rx: number; ry: number; alpha: number }> = [];
      if (layer === 'rear') {
        mistNodes.push(
          { x: wfCx + 2, y: split1 + 1, rx: 16 * mistScale, ry: 7 * mistScale, alpha: 0.22 * mistAlphaMult },
          { x: wfCx + 6, y: split2 + 1, rx: 22 * mistScale, ry: 9 * mistScale, alpha: 0.26 * mistAlphaMult }
        );
      }
      if (drawBasinHere) {
        mistNodes.push({ x: wfCx + 8, y: bottomY - 4, rx: 30 * mistScale, ry: 11 * mistScale, alpha: 0.3 * mistAlphaMult });
      }
      for (let mi = 0; mi < mistNodes.length; mi++) {
        const mn = mistNodes[mi];
        const pulse = 1 + Math.sin(stT * 2.6 * speedScale + mi * 1.9) * 0.08;
        ctx.save();
        ctx.translate(mn.x + Math.sin(stT * 1.4 + mi) * 2, mn.y);
        ctx.scale(1, (mn.ry / mn.rx));
        const rx = mn.rx * pulse;
        const rg = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
        rg.addColorStop(0, `rgba(222, 250, 246, ${Math.min(0.55, mn.alpha * (isDryPreview ? 0.65 : 1)).toFixed(3)})`);
        rg.addColorStop(0.55, `rgba(168, 232, 226, ${Math.min(0.4, mn.alpha * 0.48).toFixed(3)})`);
        rg.addColorStop(1, 'rgba(168, 232, 226, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (drawBasinHere) {
        // 4) Fine basin ripples + spray droplets around plunge line in the exact depth plane
        const spanX = Math.round(24 * widthScale);
        for (let x = wfCx - spanX + 4; x <= wfCx + spanX + 10; x += 3) {
          const bob = Math.round(Math.sin(stT * 7.5 * speedScale + x * 0.42) * (isStill ? 0.4 : 1.0));
          ctx.fillStyle = (x + Math.floor(stT * 9 * speedScale)) % (isRapids ? 3 : 4) === 0 ? PALETTE.water.foam : PALETTE.water.meniscus;
          ctx.fillRect(x, bottomY - 2 + bob, 2, 1);
        }
        const dropCount = isDryPreview ? (isRapids ? 7 : 3) : isStill ? 2 : isRapids ? 22 : 12;
        for (let i = 0; i < dropCount; i++) {
          const age = (stT * 1.85 * speedScale + i * 0.21) % 1;
          const sx = wfCx - 12 * widthScale + ((i * 9) % Math.max(12, Math.round(38 * widthScale))) + (age - 0.5) * 14 * widthScale;
          const sy = bottomY - 3 - Math.sin(age * Math.PI) * (isRapids ? 15 : 11);
          ctx.fillStyle = 'rgba(232, 254, 250, 0.85)';
          ctx.fillRect(Math.round(sx), Math.round(sy), isRapids && i % 3 === 0 ? 2 : 1, 1);
        }
        if (isFlowing) {
          drawWaterfallSprayMist(ctx, st.mistX, bottomY - 1, this.eco.flowIntensity * st.wMult, stT);
        }
      }

      ctx.restore();
    }

    // 🌊 叠瀑水潭：在主瀑撞击两级苔石台阶处，呈现自然散开的白色浪花沫、细水雾与飞溅水珠
    if (layer === 'front' && this.world.recipe.focalFeature === 'tiered_falls') {
      const variant = this.world.recipe.hardscapeVariant;
      const wfX = Math.round(this.world.waterfallX);
      const dir = variant === 2 ? -1 : 1;
      const shelf1Y = Math.min(204, Math.max(146, this.world.waterfallTopY + 46));
      const shelf2Y = Math.min(238, shelf1Y + 36);
      const ledges = [
        { x: wfX + dir * 4, y: shelf1Y, w: 18 },
        { x: wfX + dir * 12, y: shelf2Y, w: 24 },
      ];
      ctx.save();
      ctx.globalAlpha = isDryPreview ? 0.55 : 0.9;
      for (let li = 0; li < ledges.length; li++) {
        const lg = ledges[li];
        if (lg.y >= bottomY - 4) continue;
        // 撞击石阶唇口的细密白沫
        const foamColor = isMineral ? 'rgba(218, 248, 255, 0.65)' : 'rgba(214, 244, 236, 0.6)';
        for (let b = 0; b < 6; b++) {
          const bx = lg.x - lg.w * 0.45 + (b / 5) * lg.w * 0.9 + Math.sin(t * 4.2 + b * 1.7 + li) * 1.2;
          const by = lg.y + Math.sin(t * 5.0 + b * 2.1) * 0.8;
          ctx.fillStyle = foamColor;
          ctx.fillRect(Math.round(bx), Math.round(by), 2, 1);
        }
        // 台阶处柔和的半透明水雾团
        const mistR = (isRapids ? 14 : 10) + li * 3;
        const mGrad = ctx.createRadialGradient(lg.x, lg.y + 1, 1, lg.x, lg.y + 1, mistR);
        mGrad.addColorStop(0, isMineral ? 'rgba(216, 248, 255, 0.28)' : 'rgba(210, 242, 234, 0.24)');
        mGrad.addColorStop(1, 'rgba(200, 238, 235, 0)');
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.ellipse(lg.x, lg.y + 1, mistR, mistR * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        // 从石阶弹起的细微水珠
        const beadCount = isDryPreview ? 2 : isRapids ? 5 : 3;
        for (let d = 0; d < beadCount; d++) {
          const age = (t * 2.1 * speedScale + d * 0.31 + li * 0.45) % 1;
          const dx = lg.x + (d - (beadCount - 1) * 0.5) * 6 + (age - 0.5) * 6 * dir;
          const dy = lg.y - Math.sin(age * Math.PI) * 5;
          ctx.fillStyle = 'rgba(232, 252, 248, 0.72)';
          ctx.fillRect(Math.round(dx), Math.round(dy), 1, 1);
        }
      }
      ctx.restore();
    }
  }

  private getMistColorRgb(): [number, number, number] {
    switch (this.world.recipe.backdropMood) {
      case 'azure_cavern':
        return [26, 86, 122];
      case 'amber_amazon':
        return [102, 74, 34];
      case 'starlight_grotto':
        return [54, 52, 118];
      case 'emerald_mist':
      default:
        return [34, 96, 78];
    }
  }

  private getMoodBeamRgb(isDusk: boolean): string {
    const mood = this.world.recipe.backdropMood;
    if (isDusk) {
      return mood === 'starlight_grotto' ? '210, 152, 245' : '255, 178, 92';
    }
    switch (mood) {
      case 'azure_cavern':
        return '165, 236, 255';
      case 'amber_amazon':
        return '255, 212, 124';
      case 'starlight_grotto':
        return '176, 184, 255';
      case 'emerald_mist':
      default:
        return '222, 252, 224';
    }
  }

  /**
   * Renders atmospheric mist veils & slow drifting valley fog wisps BETWEEN depth canvases
   * so far cliffs and mid-back stones visually recede behind sunlit mid-stage hero elements.
   */
  private drawInterLayerMist(
    ctx: CanvasRenderingContext2D,
    waterY: number,
    layer: 'far' | 'mid',
    t: number
  ): void {
    const [r, g, b] = this.getMistColorRgb();
    const lv = this.eco.lightBlend;
    const nightDim = 1 - Math.min(0.35, Math.max(0, lv - 0.5) * 0.25);
    const emptyMult = this.world.buildStage === 'empty' ? 0.85 : 1.0;
    const maxAlpha = (layer === 'far' ? 0.34 : 0.16) * nightDim * emptyMult;

    const topY = Math.max(36, waterY - (layer === 'far' ? 92 : 56));
    const botY = Math.min(WORLD_H - 38, waterY + (layer === 'far' ? 28 : 14));
    const mistGrad = ctx.createLinearGradient(0, topY, 0, botY);
    mistGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
    mistGrad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${maxAlpha.toFixed(3)})`);
    mistGrad.addColorStop(0.85, `rgba(${r}, ${g}, ${b}, ${(maxAlpha * 0.65).toFixed(3)})`);
    mistGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, topY, WORLD_W, botY - topY);

    if (layer === 'far') {
      const wisps = 5;
      for (let i = 0; i < wisps; i++) {
        const rx = 68 + (i % 3) * 22;
        const ry = 18 + (i % 2) * 5;
        const speed = 3.6 + (i % 2) * 1.8;
        const cx = ((t * speed + i * 142) % (WORLD_W + rx * 2)) - rx;
        const cy = waterY - 56 + i * 12 + Math.sin(t * 0.65 + i * 1.4) * 3.5;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
        rg.addColorStop(
          0,
          `rgba(${Math.min(255, r + 52)}, ${Math.min(255, g + 58)}, ${Math.min(255, b + 52)}, ${(0.16 * nightDim * emptyMult).toFixed(3)})`
        );
        rg.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      // Soft radial valley mist clouds drifting gently around waterfall cleft (no hard bars)
      for (let m = 0; m < 3; m++) {
        const rx = 44 + m * 14;
        const ry = 13 + (m % 2) * 4;
        const cx = this.world.waterfallX + 8 + Math.sin(t * 0.45 + m * 2.1) * 24;
        const cy = waterY - 24 + m * 8 + Math.cos(t * 0.8 + m) * 2.5;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
        rg.addColorStop(
          0,
          `rgba(${Math.min(255, r + 68)}, ${Math.min(255, g + 74)}, ${Math.min(255, b + 66)}, ${(0.13 * nightDim * emptyMult).toFixed(3)})`
        );
        rg.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  /**
   * Draws volumetric god-ray light shafts directly inside the sandwiched pixel buffer
   * so mid-stage trunks and foreground rocks genuinely occlude beams behind them.
   */
  private drawSandwichedPixelShafts(
    ctx: CanvasRenderingContext2D,
    waterY: number,
    stage: 'rear' | 'mid',
    offsetX: number
  ): void {
    const lv = this.eco.lightBlend;
    const beamAlpha = lv <= 1 ? 1.0 - lv * 0.28 : Math.max(0, 0.72 * (1 - (lv - 1)));
    if (beamAlpha <= 0.04) return;

    const isDusk = lv > 0.5;
    const rgb = this.getMoodBeamRgb(isDusk);
    const shafts =
      stage === 'rear'
        ? [
            { x0: 112 + offsetX, w0: 54, x1: 238 + offsetX, w1: 112, a: 0.10 },
            { x0: 356 + offsetX, w0: 48, x1: 482 + offsetX, w1: 98, a: 0.085 },
          ]
        : [
            { x0: 214 + offsetX, w0: 44, x1: 342 + offsetX, w1: 94, a: 0.11 },
            { x0: 416 + offsetX, w0: 38, x1: 544 + offsetX, w1: 86, a: 0.085 },
          ];

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const botY = Math.min(WORLD_H - 12, Math.round(waterY * 1.08));
    for (const sh of shafts) {
      const grad = ctx.createLinearGradient(sh.x0, 0, sh.x1, botY);
      grad.addColorStop(0, `rgba(${rgb}, ${(sh.a * beamAlpha).toFixed(3)})`);
      grad.addColorStop(0.62, `rgba(${rgb}, ${(sh.a * 0.38 * beamAlpha).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(sh.x0, 0);
      ctx.lineTo(sh.x0 + sh.w0, 0);
      ctx.lineTo(sh.x1 + sh.w1, botY);
      ctx.lineTo(sh.x1, botY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Computes current world-space water surface Y accounting for Step 5 progressive fill.
   */
  private getActiveWaterY(): number {
    const fillLevel = this.genesisOverlay ? this.genesisOverlay.waterFillLevel : 1;
    if (fillLevel >= 0.999) return this.world.waterY;
    const baseEmptyY = TANK_BOTTOM_Y - 36;
    return Math.round(baseEmptyY + (this.world.waterY - baseEmptyY) * fillLevel);
  }

  private drawGenesisWaterPourStream(ctx: CanvasRenderingContext2D, activeWaterY: number, t: number): void {
    const centers =
      this.world.recipe.hardscapeVariant === 1
        ? [this.world.waterfallX - 24, this.world.waterfallX + 28]
        : [this.world.waterfallX];
    ctx.save();
    for (let c = 0; c < centers.length; c++) {
      const cx = Math.max(24, Math.min(WORLD_W - 24, Math.round(centers[c])));
      // Crisp pixel-art churning plunge foam cluster right where the real waterfall meets the rising waterline
      for (let i = -9; i <= 9; i += 2) {
        const dist = Math.abs(i);
        const bob = Math.round(Math.sin(t * 16 + i * 0.9 + c) * 1.2);
        const a = Math.max(0.25, 0.92 - dist * 0.07);
        ctx.fillStyle = `rgba(232, 253, 255, ${a.toFixed(2)})`;
        ctx.fillRect(cx + i, activeWaterY - 1 + bob, 2, 1);
        if (dist <= 6) {
          ctx.fillStyle = `rgba(176, 242, 250, ${(a * 0.78).toFixed(2)})`;
          ctx.fillRect(cx + i, activeWaterY + 1, 2, 1);
        }
      }

      // Expanding crisp pixel surface ripples
      for (let r = 0; r < 2; r++) {
        const rp = (t * 1.45 + r * 0.5 + c * 0.25) % 1;
        const rx = Math.round(7 + rp * 34);
        const ra = (1 - rp) * 0.78;
        ctx.fillStyle = `rgba(220, 252, 255, ${ra.toFixed(2)})`;
        ctx.fillRect(cx - rx, activeWaterY, 3, 1);
        ctx.fillRect(cx + rx - 2, activeWaterY, 3, 1);
        ctx.fillRect(cx - Math.round(rx * 0.6), activeWaterY - 1, 2, 1);
        ctx.fillRect(cx + Math.round(rx * 0.6), activeWaterY + 1, 2, 1);
      }
    }
    ctx.restore();
  }

  private renderPixelWorld(): void {
    const ctx = this.pixelCtx;
    const t = this.eco.elapsed;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, WORLD_W, WORLD_H);

    const fillLevel = this.genesisOverlay ? this.genesisOverlay.waterFillLevel : 1;
    const isFlowing = this.genesisOverlay
      ? this.genesisOverlay.activeFlowing || fillLevel >= 0.99
      : this.eco.flowIntensity > 0.45;
    const activeWaterY = this.getActiveWaterY();
    const shakeY = this.genesisOverlay?.hardscapeShakeY ?? 0;
    const farDropY = (this.genesisOverlay?.farDropY ?? 0) + shakeY;
    const midBackDropY = (this.genesisOverlay?.midBackDropY ?? 0) + shakeY;
    const frontDropY = (this.genesisOverlay?.frontDropY ?? 0) + shakeY;

    // Multi-plane 2.5D parallax offsets (strictly padded so edges never show)
    const panRatio = (this.camX - WORLD_W * 0.5) / (WORLD_W * 0.5);
    const effPan = Math.max(-1.2, Math.min(1.2, panRatio + this.pointerParallax * 0.35));
    const bgOffsetX = Math.round(-40 - effPan * 28);
    const farOffsetX = Math.round(-FAR_PARALLAX_PAD - effPan * 14);
    const backWallOffsetX = Math.round(-BACKWALL_PARALLAX_PAD - effPan * 11);
    this.lastBackWallOffsetX = backWallOffsetX;
    const midBackOffsetX = Math.round(-MIDBACK_PARALLAX_PAD - effPan * 7);
    const frontOffsetX =
      this.zoom > 1.03 ? Math.round(Math.max(-1, Math.min(1, panRatio + this.pointerParallax * 0.25)) * 8) : 0;

    // 1. Deep Atmospheric Rainforest Canopy (0.30x parallax)
    ctx.drawImage(this.world.bgCanopyCanvas, bgOffsetX, 0);
    const rawWeather = this.phase4Overlay ? this.phase4Overlay.weather : 'morning_mist';
    const activeWeather: SkyWeatherKind =
      this.eco.lightBlend > 1.35
        ? 'starry_night'
        : this.eco.lightBlend > 0.65 && rawWeather !== 'tropical_shower'
          ? 'amber_dusk'
          : rawWeather === 'sunbeams'
            ? 'sunny_dappled'
            : rawWeather === 'humid_calm'
              ? 'morning_mist'
              : rawWeather;
    ctx.save();
    ctx.globalAlpha =
      activeWeather === 'starry_night'
        ? 0.34
        : activeWeather === 'amber_dusk' || activeWeather === 'tropical_shower'
          ? 0.24
          : 0.16;
    drawWeatherSkyBackdrop(ctx, WORLD_W, activeWaterY, activeWeather, this.eco.lightBlend, t);
    ctx.restore();

    // 2. Plane 0 Far Misty Canyon Cliffs + Flush 3D Living Back-Wall (0.80x parallax)
    ctx.drawImage(this.world.farHardscapeCanvas, farOffsetX, farDropY);
    if (this.world.buildStage !== 'empty') {
      ctx.drawImage(this.world.backWallCanvas, backWallOffsetX, 0);
      if (isFlowing || Boolean(this.genesisOverlay?.waterfallPreview)) {
        drawUpperWaterVein(
          ctx,
          this.world.upperWaterStyle,
          this.world.waterfallX,
          this.world.waterfallTopY,
          backWallOffsetX,
          this.eco.flowIntensity,
          t
        );
      }
      drawWallFloraLayer(
        ctx,
        this.world.wallAnchors,
        this.wallPlants,
        backWallOffsetX,
        this.eco.humidityPct,
        t,
        this.wallPlantingMode,
        this.wallPlantSpecies,
        this.eco.lightBlend
      );
    }

    // 3. Inter-Layer Far Valley Mist Veil + Rear Sandwiched Volumetric Light Shafts
    this.drawInterLayerMist(ctx, activeWaterY, 'far', t);
    this.drawSandwichedPixelShafts(ctx, activeWaterY, 'rear', Math.round(-effPan * 10));

    // 4. Plane 1 Mid-Back Damp Stones & Rear Gnarled Roots (0.90x parallax)
    ctx.drawImage(this.world.midBackCanvas, midBackOffsetX, midBackDropY);

    // 5. Inter-Layer Mid Humidity Veil + Rear Waterfall Cascade flowing BEHIND Hero Driftwood
    this.drawInterLayerMist(ctx, activeWaterY, 'mid', t);
    this.drawWaterfall(ctx, activeWaterY, isFlowing, Boolean(this.genesisOverlay?.waterfallPreview), 'rear');

    // 6. Plane 2 Hero Hardscape + Moss (occluding rear waterfall so water weaves behind driftwood arches!)
    const dropY = (this.genesisOverlay?.hardscapeDropOffsetY ?? 0) + shakeY;
    const subAlpha = this.genesisOverlay?.substrateRevealAlpha ?? 1;
    if (subAlpha < 0.99) {
      ctx.save();
      ctx.globalAlpha = subAlpha;
      ctx.drawImage(this.world.midHardscapeCanvas, 0, dropY);
      ctx.drawImage(this.world.mossCanvasMid, 0, dropY);
      ctx.restore();
    } else {
      ctx.drawImage(this.world.midHardscapeCanvas, 0, dropY);
      ctx.drawImage(this.world.mossCanvasMid, 0, dropY);
    }
    if (this.genesisOverlay && (this.genesisOverlay.isFillingWater || (fillLevel > 0.02 && fillLevel < 0.99))) {
      ctx.save();
      const wetTop = Math.max(0, activeWaterY - 6);
      const wetGrad = ctx.createLinearGradient(0, wetTop, 0, activeWaterY + 12);
      wetGrad.addColorStop(0, 'rgba(12, 30, 34, 0)');
      wetGrad.addColorStop(0.5, 'rgba(10, 26, 30, 0.24)');
      wetGrad.addColorStop(1, 'rgba(10, 28, 34, 0.16)');
      ctx.fillStyle = wetGrad;
      ctx.fillRect(0, wetTop, WORLD_W, Math.max(0, TANK_BOTTOM_Y - wetTop));
      ctx.restore();
    }
    if (subAlpha >= 0.65) {
      drawSubstratePebbleMicroDetail(ctx, this.world.sandProfile, WORLD_W, 42);
    }
    drawCanopyMistRibbons(ctx, WORLD_W, activeWaterY, this.eco.humidityPct, t, this.eco.lightBlend < 1.2);
    drawTyndallSunbeams(ctx, WORLD_W, activeWaterY, t, Math.max(0, 1 - this.eco.lightBlend * 0.7));
    if (!this.genesisOverlay || this.genesisOverlay.waterFillLevel > 0.5) {
      drawActiveWeatherParticles(ctx, WORLD_W, activeWaterY, activeWeather, t);
    }
    // Foreground plunge-pool mist, basin ripples & spray droplets curling in front of the wood base
    this.drawWaterfall(ctx, activeWaterY, isFlowing, Boolean(this.genesisOverlay?.waterfallPreview), 'front');

    if (this.eco.woodBiofilm > 0.06 && this.world.recipe.hardscape === 'azalea_wood') {
      const alpha = Math.min(0.56, this.eco.woodBiofilm * 0.65);
      for (let i = 0; i < 24; i++) {
        const wx = 122 + i * 16 + Math.round(Math.sin(i * 2.3) * 4);
        const surf = this.world.surfaceYAt(wx, Math.max(activeWaterY - 6, 212));
        const wy = Math.max(activeWaterY - 4, surf + 6 + (i % 3) * 4);
        if (wy >= this.world.sandProfile[Math.min(WORLD_W - 1, wx)]) continue;
        const sway = Math.round(Math.sin(t * 2.0 + i) * 1.2);
        ctx.fillStyle = `rgba(222, 240, 236, ${alpha.toFixed(2)})`;
        ctx.fillRect(wx + sway, wy, 2, 1);
        ctx.fillStyle = `rgba(200, 224, 218, ${(alpha * 0.6).toFixed(2)})`;
        ctx.fillRect(wx + sway - 1, wy + 1, 3, 1);
        ctx.fillRect(wx + sway + 1, wy - 1, 1, 1);
      }
    }

    if (this.eco.whiteMold > 0.08) {
      const mAlpha = Math.min(0.72, this.eco.whiteMold * 0.82);
      for (let i = 0; i < 16; i++) {
        const mx = 110 + i * 26 + Math.round(Math.cos(i * 1.7) * 5);
        const surf = this.world.surfaceYAt(mx, Math.max(78, activeWaterY - 56));
        if (surf >= activeWaterY - 8) continue;
        ctx.fillStyle = `rgba(244, 248, 246, ${mAlpha.toFixed(2)})`;
        ctx.fillRect(mx - 1, surf - 1, 3, 1);
        ctx.fillRect(mx, surf - 2, 1, 2);
        ctx.fillStyle = `rgba(216, 226, 222, ${(mAlpha * 0.65).toFixed(2)})`;
        ctx.fillRect(mx - 2, surf, 4, 1);
      }
    }

    // 3. Mid Eco (only render active seeded landmarks/plants/fauna)
    if (this.world.buildStage === 'flora' || this.world.buildStage === 'complete') {
      for (const sf of this.eco.shelfFungi) {
        this.drawSprite(ctx, this.atlas.shelfFungi, sf.x, sf.y);
      }
    }
    const paintFloraShadow = (sx: number, sy: number, halfW: number) => {
      const rx = Math.round(sx);
      const ry = Math.round(sy);
      ctx.fillStyle = 'rgba(5, 14, 10, 0.44)';
      ctx.fillRect(rx - halfW, ry, halfW * 2, 2);
      ctx.fillStyle = 'rgba(5, 14, 10, 0.22)';
      ctx.fillRect(rx - halfW - 2, ry + 1, (halfW + 2) * 2, 1);
    };

    this.drawHangingVines(ctx, 'back');
    this.drawAerialFerns(ctx);

    for (const pp of this.eco.pitcherPlants) {
      const swayX = Math.round(Math.sin(t * 1.8 + pp.phase) * (0.9 + this.eco.windEnergy * 1.8));
      this.drawSprite(ctx, this.atlas.pitcherPlant, pp.x + swayX, pp.y);
    }

    // Unified 2.5D Y-axis depth sort for all mid-plane epiphytic flora so closer/lower plants naturally overlap rear/higher ones
    const midEpiphytes: Array<{ y: number; draw: () => void }> = [];

    for (const mn of this.eco.monsteraLeaves) {
      midEpiphytes.push({
        y: mn.y + 2,
        draw: () => {
          paintFloraShadow(mn.x, mn.y + 2, 7);
          const fLeaf = renderFloraAsset(MONSTERA_LEAF_FENESTRATED);
          if (fLeaf) {
            ctx.save();
            ctx.translate(Math.round(mn.x), Math.round(mn.y - 14));
            if (mn.side === 'right') ctx.scale(-1, 1);
            ctx.drawImage(fLeaf, -11, 0);
            ctx.restore();
          } else {
            this.drawSprite(ctx, mn.side === 'left' ? this.atlas.monstera.right : this.atlas.monstera.left, mn.x, mn.y);
          }
        },
      });
    }

    for (const ft of this.eco.fittonias) {
      midEpiphytes.push({
        y: ft.y + 1,
        draw: () => {
          paintFloraShadow(ft.x, ft.y + 1, 5);
          this.drawSprite(ctx, this.atlas.fittonia, ft.x, ft.y + 1);
        },
      });
    }

    for (const bm of this.eco.bromeliadMinis) {
      midEpiphytes.push({
        y: bm.y + 2,
        draw: () => {
          paintFloraShadow(bm.x, bm.y + 1, 8);
          const lux = renderFloraAsset(BROMELIAD_CUP_LUX);
          if (lux) {
            ctx.drawImage(lux, Math.round(bm.x - 12), Math.round(bm.y - 13));
          } else {
            this.drawSprite(ctx, this.atlas.bromeliadMini, bm.x, bm.y + 2);
          }
        },
      });
    }

    for (const jo of this.eco.jewelOrchids) {
      midEpiphytes.push({
        y: jo.y + 2,
        draw: () => {
          paintFloraShadow(jo.x, jo.y + 2, 6);
          this.drawSprite(ctx, this.atlas.jewelOrchid.base, jo.x, jo.y + 2);
          ctx.save();
          ctx.globalAlpha = 0.35 + Math.min(1, this.eco.lightBlend * 0.45) * 0.65;
          this.drawSprite(ctx, this.atlas.jewelOrchid.veins, jo.x, jo.y + 2);
          ctx.restore();
        },
      });
    }

    if (this.eco.hasDendrobium) {
      const allOrchids = [this.eco.dendrobiumPos, ...this.eco.extraDendrobiums];
      for (const orch of allOrchids) {
        midEpiphytes.push({
          y: orch.y + 2,
          draw: () => {
            paintFloraShadow(orch.x, orch.y + 2, 7);
            const dSprite = renderFloraAsset(ORCHID_BLOOM_DETAILED);
            if (dSprite) {
              ctx.drawImage(dSprite, Math.round(orch.x - 11), Math.round(orch.y - 19));
            } else {
              this.drawSprite(ctx, this.atlas.dendrobium, orch.x, orch.y + 2);
            }
          },
        });
      }
    }

    for (const m of this.eco.mushroomClusters) {
      midEpiphytes.push({
        y: m.y + 1,
        draw: () => {
          paintFloraShadow(m.x, m.y + 1, 6);
          const glowPulse = this.eco.lightBlend > 0.7 && Math.sin(t * 2.8 + m.x) > 0;
          const mSprite = renderFloraAsset(glowPulse ? GLOW_SHROOM_PULSE : GLOW_SHROOM_CLUSTER);
          if (mSprite && m.type === 'cyan') {
            ctx.drawImage(mSprite, Math.round(m.x - 8), Math.round(m.y - 12));
          } else {
            const asset = m.type === 'cyan' ? this.atlas.mushCyan : this.atlas.mushAmber;
            this.drawSprite(ctx, asset.body, m.x, m.y + 1);
          }
        },
      });
    }

    for (const trap of this.eco.flytraps) {
      midEpiphytes.push({
        y: trap.y + 1,
        draw: () => {
          paintFloraShadow(trap.x, trap.y + 1, 7);
          const frame =
            trap.state === 'open'
              ? this.atlas.flytrap.open
              : trap.state === 'snap'
                ? this.atlas.flytrap.snap
                : trap.state === 'closed'
                  ? this.atlas.flytrap.closed
                  : this.atlas.flytrap.digest;
          const sway = Math.sin(t * 1.4 + trap.x * 0.13) * (0.014 + this.eco.windEnergy * 0.025);
          const snapJolt = trap.state === 'snap' ? Math.sin(t * 28) * 0.6 : 0;
          ctx.save();
          ctx.translate(trap.x + snapJolt, trap.y + 1);
          ctx.rotate(sway);
          this.drawSprite(ctx, frame, 0, 0);
          if (trap.state === 'open' && Math.sin(t * 2.4 + trap.id) > 0.2) {
            ctx.fillStyle = 'rgba(255, 232, 146, 0.72)';
            ctx.fillRect(-5, -14, 1, 1);
            ctx.fillRect(1, -14, 1, 1);
          } else if (trap.state === 'digest' && Math.sin(t * 3.1 + trap.id) > 0) {
            ctx.fillStyle = 'rgba(255, 138, 166, 0.45)';
            ctx.fillRect(-6, -17, 3, 1);
          }
          ctx.restore();
        },
      });
    }

    if (this.eco.hasBromeliad) {
      const brom = this.eco.bromeliadPos;
      midEpiphytes.push({
        y: brom.y + 4,
        draw: () => {
          paintFloraShadow(brom.x, brom.y + 2, 9);
          const lux = renderFloraAsset(BROMELIAD_CUP_LUX);
          if (lux) {
            ctx.drawImage(lux, Math.round(brom.x - 12), Math.round(brom.y - 13));
          } else {
            this.drawSprite(ctx, this.atlas.bromeliad.back, brom.x, brom.y + 3);
          }
          if (this.eco.bromeliadWater > 0.15) {
            ctx.save();
            ctx.globalAlpha = Math.min(0.85, this.eco.bromeliadWater);
            this.drawSprite(ctx, this.atlas.bromeliad.water, brom.x, brom.y - 5);
            ctx.restore();
          }
          if (this.eco.hasTadpole || (this.phase4Overlay && this.phase4Overlay.tadpoleCount > 0)) {
            const tpSprite = this.getExtraSprite('tadpole', TADPOLE_PAIR);
            const tx = Math.round(brom.x - 5 + Math.sin(t * 2.8) * 3.5);
            const ty = Math.round(brom.y - 8 + Math.cos(t * 3.5) * 0.8);
            if (tpSprite) {
              ctx.drawImage(tpSprite, tx, ty);
            } else {
              ctx.fillStyle = '#2b241c';
              ctx.fillRect(tx, ty, 3, 2);
            }
          }
          for (const f of this.eco.frogs) {
            if (f.state === 'bathing' && f.y < activeWaterY - 12) this.drawFrog(ctx, f);
          }
          if (!lux) {
            this.drawSprite(ctx, this.atlas.bromeliad.front, brom.x, brom.y + 4);
          }
        },
      });
    }

    midEpiphytes.sort((a, b) => a.y - b.y);
    for (let i = 0; i < midEpiphytes.length; i++) {
      midEpiphytes[i].draw();
    }

    if (this.eco.hasTreeFrog) {
      const tfAwake = this.eco.lightBlend >= 0.7;
      const tfSprite = tfAwake ? this.atlas.treeFrog.awake.left : this.atlas.treeFrog.sleep.left;
      this.drawSprite(ctx, tfSprite, this.eco.treeFrogPos.x, this.eco.treeFrogPos.y + 2);
    }

    for (const f of this.eco.frogs) {
      if (f.depth === 'mid' && f.state !== 'bathing') this.drawFrog(ctx, f);
    }
    for (const st of this.eco.stems) {
      if (st.depth === 'back') this.drawStemPlant(ctx, st);
    }

    // 8. Mid-Stage Sandwiched Light Shafts + Behind-Rock Amphibious Critters + Plane 3 Foreground Proscenium Boulders
    this.drawSandwichedPixelShafts(ctx, activeWaterY, 'mid', Math.round(-effPan * 4));
    for (let ci = 0; ci < this.eco.amphibiousCritters.length; ci++) {
      const c = this.eco.amphibiousCritters[ci];
      const sig = this.getSignaturePose(c.species);
      const stressHide = c.species === 'vampire_crab' && this.eco.ammoniaLevel > 0.3;
      const desired =
        sig.action || c.state === 'claw_wave' || c.state === 'bask'
          ? 'front'
          : stressHide
            ? 'back'
            : c.desiredDepthLayer ?? 'front';
      const occludedByRock = this.world.hasFrontRockNear(c.x, c.y - 2, 11, 8);
      syncCritterDepthLayer(c, desired, occludedByRock);
    }
    this.drawAmphibiousCrittersLayer(ctx, t, 'back_air', activeWaterY);
    ctx.drawImage(this.world.frontRockCanvas, frontOffsetX, frontDropY);
    ctx.drawImage(this.world.mossCanvasFront, frontOffsetX, frontDropY);

    // 6. REAL 68PX MIRRORED WATER REFLECTION + DYNAMIC WATER OPTICAL VEILS + CAUSTICS + MENISCUS
    if (fillLevel > 0.01) {
      const refH = 68;
      const srcTop = Math.max(0, activeWaterY - refH);
      const actualRefH = activeWaterY - srcTop;
      if (actualRefH > 2) {
        this.reflectCtx.clearRect(0, 0, WORLD_W, refH);
        this.reflectCtx.drawImage(this.pixelCanvas, 0, srcTop, WORLD_W, actualRefH, 0, refH - actualRefH, WORLD_W, actualRefH);

        for (let dy = 0; dy < 64; dy++) {
          const wy = activeWaterY + dy;
          if (wy >= TANK_BOTTOM_Y - 12) break;
          const srcY = refH - 1 - Math.floor(dy * 0.94);
          if (srcY < 0) break;
          const waveShift = Math.round(Math.sin(dy * 0.4 + t * 3.1) * (0.8 + dy * 0.03) + this.eco.windEnergy * Math.sin(t * 5 + dy) * 0.9);
          ctx.save();
          ctx.globalAlpha = Math.max(0.03, 0.36 * (1 - dy / 64));
          ctx.drawImage(this.reflectCanvas, 0, srcY, WORLD_W, 1, waveShift, wy, WORLD_W, 1);
          ctx.restore();
        }
      }

      const isMineral = this.world.recipe.waterSource === 'spring_mineral';
      const baseR = isMineral ? 24 : 36;
      const baseG = isMineral ? 128 : 72;
      const baseB = isMineral ? 182 : 42;
      const gw = Math.max(0, Math.min(1, this.eco.greenWater));
      const topR = Math.round(baseR + 12 + this.eco.waterTannin * 86 + this.eco.waterBloom * 135 - gw * 12);
      const topG = Math.round(baseG + 20 + this.eco.waterTannin * 34 + this.eco.waterBloom * 140 + gw * 76);
      const topB = Math.round(baseB + 26 - this.eco.waterTannin * 28 + this.eco.waterBloom * 132 - gw * 28);
      const deepR = Math.round(baseR * 0.48 + this.eco.waterTannin * 64 + this.eco.waterBloom * 96 - gw * 8);
      const deepG = Math.round(baseG * 0.52 + this.eco.waterTannin * 22 + this.eco.waterBloom * 102 + gw * 58);
      const deepB = Math.round(baseB * 0.62 - this.eco.waterTannin * 18 + this.eco.waterBloom * 98 - gw * 20);
      const topA = Math.min(0.48, (isMineral ? 0.22 : 0.25) + this.eco.waterTannin * 0.18 + this.eco.waterBloom * 0.28 + gw * 0.22);
      const deepA = Math.min(0.76, (isMineral ? 0.39 : 0.45) + this.eco.waterTannin * 0.24 + this.eco.waterBloom * 0.36 + gw * 0.22);

      // Dual-layer translucent depth gradient bounded cleanly by sandProfile
      const waterDepthH = Math.max(24, TANK_BOTTOM_Y - 20 - activeWaterY);
      const waterGrad = ctx.createLinearGradient(0, activeWaterY, 0, activeWaterY + waterDepthH);
      waterGrad.addColorStop(0, `rgba(${topR}, ${topG}, ${topB}, ${topA.toFixed(2)})`);
      waterGrad.addColorStop(1, `rgba(${deepR}, ${deepG}, ${deepB}, ${deepA.toFixed(2)})`);
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.moveTo(0, activeWaterY);
      ctx.lineTo(WORLD_W - 1, activeWaterY);
      for (let x = WORLD_W - 1; x >= 0; x--) {
        const floor = Math.max(activeWaterY, Math.round(this.world.sandProfile[x]));
        ctx.lineTo(x, floor);
      }
      ctx.closePath();
      ctx.fill();

      // Soft feathered sub-surface horizon glow (no hard rectangular bar)
      const subHorizon = ctx.createLinearGradient(0, activeWaterY, 0, activeWaterY + 8);
      subHorizon.addColorStop(0, isMineral ? 'rgba(186, 248, 255, 0.26)' : 'rgba(176, 228, 162, 0.17)');
      subHorizon.addColorStop(1, 'rgba(138, 226, 198, 0)');
      ctx.fillStyle = subHorizon;
      ctx.fillRect(0, activeWaterY, WORLD_W, 8);

      // Hi-Bit Aquatic Fauna drawn AFTER main depth veil + light 16% water tint glaze for crisp clarity
      const unlockedMut = this.phase4Overlay ? this.phase4Overlay.unlockedMutations : [];
      const hasGoldback = unlockedMut.indexOf('shrimp_goldback') !== -1;
      const hasSnow = unlockedMut.indexOf('shrimp_snow') !== -1;
      const hasIvorySnail = unlockedMut.indexOf('snail_ivory') !== -1;
      const hasNeonGlowTetra = unlockedMut.indexOf('tetra_neon_glow') !== -1;

      const shrimpSig = this.getSignaturePose('cherry_shrimp');
      const tetraSig = this.getSignaturePose('neon_tetra');
      const snailSig = this.getSignaturePose('mystery_snail');
      const limpetSig = this.getSignaturePose('glow_limpet');

      const drawAquaticShrimp = (sh: (typeof this.eco.shrimps)[number], idx: number) => {
        const shShadowAlpha = sh.mode === 'flee' || sh.mode === 'dart' ? 0.35 : 0.85;
        this.drawContactShadow(ctx, sh.x, sh.y + 2, 6, shShadowAlpha);
        const sx = sh.x + (idx === 0 ? shrimpSig.ox : 0);
        const sy = sh.y + 2 + (idx === 0 ? shrimpSig.oy : 0);
        const isGoldbackShrimp = hasGoldback && idx === 0;
        const isSnowShrimp = hasSnow && (hasGoldback ? idx === 1 : idx === 0);
        const hiAsset = isGoldbackShrimp
          ? HID_SHRIMP_GOLDBACK_A
          : isSnowShrimp
            ? HID_SHRIMP_SNOW_A
            : Math.sin(t * 9 + sh.phase) > 0
              ? HID_SHRIMP_WALK_A
              : HID_SHRIMP_WALK_B;
        const hiCanvas = renderHiDefFaunaCanvas(hiAsset);
        if (hiCanvas) {
          this.drawRareSpriteCanvas(ctx, hiCanvas, sx, sy, sh.facing === 1);
        } else {
          const rareAsset =
            sh.mode !== 'flee' && isGoldbackShrimp
              ? Math.sin(t * 9 + sh.phase) > 0
                ? SHRIMP_GOLDBACK_A
                : SHRIMP_GOLDBACK_B
              : sh.mode !== 'flee' && isSnowShrimp
                ? SHRIMP_SNOW_CRYSTAL
                : null;
          const rareCanvas = rareAsset ? renderRareCritterAsset(rareAsset) : null;
          if (rareCanvas) {
            this.drawRareSpriteCanvas(ctx, rareCanvas, sx, sy, sh.facing === 1);
          } else {
            const pair = sh.mode === 'flee' ? this.atlas.shrimp.flee : Math.sin(t * 9 + sh.phase) > 0 ? this.atlas.shrimp.walkA : this.atlas.shrimp.walkB;
            this.drawSprite(ctx, sh.facing === 1 ? pair.right : pair.left, sx, sy);
          }
        }
        if (isGoldbackShrimp && Math.sin(t * 4.8 + sh.phase) > 0.15) {
          ctx.fillStyle = 'rgba(255, 240, 120, 0.9)';
          ctx.fillRect(Math.round(sx - sh.facing * 1), Math.round(sy - 5), 3, 1);
        }
        const antWave = Math.sin(t * 7.5 + sh.phase) > 0 ? -1 : 0;
        const antX = Math.round(sx + sh.facing * 5);
        const antY = Math.round(sy - 4 + antWave);
        ctx.fillStyle = isGoldbackShrimp ? 'rgba(255, 238, 150, 0.82)' : 'rgba(255, 214, 198, 0.56)';
        ctx.fillRect(antX, antY, 2, 1);
        ctx.fillRect(antX + sh.facing * 2, antY - 1, 1, 1);
        if (sh.mode !== 'flee') {
          const legTick = Math.floor(t * (sh.mode === 'dart' ? 14 : 8) + sh.phase) % 2;
          ctx.fillStyle = 'rgba(220, 128, 108, 0.58)';
          ctx.fillRect(Math.round(sx - 1 + legTick), Math.round(sy - 1), 1, 1);
          ctx.fillRect(Math.round(sx + 2 - legTick), Math.round(sy - 1), 1, 1);
        }
        const satVis = this.getSatietyVisualState();
        this.drawWetSpecular(ctx, sx, sy - 5, 2, 0.65 * satVis.sheenScale);
        this.drawAnimalCausticGlint(ctx, sx, sy - 3, activeWaterY, t, sh.phase);
        if (idx === 0 && shrimpSig.action) {
          drawSignatureActionFx(ctx, sx, sy - 2, shrimpSig.action, t);
        }
        if (sh.berried) {
          const fan = Math.sin(t * 8.5 + sh.phase);
          const eggY = Math.round(sy - 2 + fan * 0.5);
          const eggX = Math.round(sx - sh.facing * 1);
          ctx.fillStyle = '#ffd866';
          ctx.fillRect(eggX - 1, eggY, 1, 1);
          ctx.fillStyle = '#ffae33';
          ctx.fillRect(eggX + 1, eggY + (fan > 0 ? 0 : 1), 1, 1);
          ctx.fillStyle = '#ffe999';
          ctx.fillRect(eggX, eggY + (fan > 0 ? 1 : 0), 1, 1);
        }
      };

      const drawAquaticTetra = (te: (typeof this.eco.tetras)[number], idx: number) => {
        const tx = te.x + tetraSig.ox;
        const ty = te.y + 2 + tetraSig.oy;
        const satVis = this.getSatietyVisualState();
        const spd = Math.hypot(te.vx, te.vy);
        const tailFreq = 8 + Math.min(12, spd * 0.28);
        const tailFlip = Math.sin(t * tailFreq + te.phase) > 0;
        const pitch = Math.max(-0.22, Math.min(0.22, te.vy * 0.015 * te.facing));
        const teScale = te.juvenileProgress !== undefined && te.juvenileProgress < 1 ? 0.72 + 0.28 * te.juvenileProgress : 1;
        ctx.save();
        if (satVis.satAlpha < 1) ctx.globalAlpha *= satVis.satAlpha;
        if (Math.abs(pitch) > 0.01 || teScale < 0.999) {
          ctx.translate(tx, ty - 2);
          if (teScale < 0.999) ctx.scale(teScale, teScale);
          if (Math.abs(pitch) > 0.01) ctx.rotate(pitch);
          ctx.translate(-tx, -(ty - 2));
        }
        const isNeonGlowTetra = hasNeonGlowTetra && idx === 0;
        const hiAsset = isNeonGlowTetra
          ? tailFlip
            ? HID_TETRA_NEON_GLOW_A
            : HID_TETRA_NEON_GLOW_B
          : tailFlip
            ? HID_TETRA_SWIM_A
            : HID_TETRA_SWIM_B;
        const hiCanvas = renderHiDefFaunaCanvas(hiAsset);
        if (hiCanvas) {
          this.drawRareSpriteCanvas(ctx, hiCanvas, tx, ty, te.facing === 1);
        } else {
          const pair = tailFlip ? this.atlas.tetra.swimA : this.atlas.tetra.swimB;
          this.drawSprite(ctx, te.facing === 1 ? pair.right : pair.left, tx, ty);
        }
        const iridWave = Math.sin(t * 5.2 + te.phase + te.x * 0.06 * te.facing);
        const dayReflect = isNeonGlowTetra ? 1 : Math.max(0, 1 - this.eco.lightBlend * 0.68);
        if ((iridWave > 0.15 && dayReflect > 0.08) || isNeonGlowTetra) {
          const glintA = Math.min(
            0.92,
            ((isNeonGlowTetra ? 0.5 : 0.24) + Math.max(0, iridWave) * 0.42) * satVis.sheenScale * dayReflect
          );
          ctx.fillStyle = isNeonGlowTetra
            ? `rgba(88, 255, 232, ${glintA.toFixed(2)})`
            : `rgba(128, 250, 255, ${glintA.toFixed(2)})`;
          ctx.fillRect(Math.round(tx + te.facing * 1) - 1, Math.round(ty - 6), isNeonGlowTetra ? 4 : 3, 1);
          ctx.fillStyle = isNeonGlowTetra
            ? `rgba(255, 92, 232, ${(glintA * 0.9).toFixed(2)})`
            : `rgba(255, 92, 122, ${(glintA * 0.85).toFixed(2)})`;
          ctx.fillRect(Math.round(tx - te.facing * 2) - 1, Math.round(ty - 4), isNeonGlowTetra ? 3 : 2, 1);
        }
        // Subtle F1/F2/F3 lineage trait: crisp silver-cyan tail-fin edge sheen in daylight
        if (!isNeonGlowTetra && (te.gen ?? 0) >= 1 && dayReflect > 0.15) {
          const genAlpha = Math.min(0.85, (0.34 + (te.gen ?? 1) * 0.14) * dayReflect);
          ctx.fillStyle = `rgba(220, 250, 255, ${genAlpha.toFixed(2)})`;
          ctx.fillRect(Math.round(tx - te.facing * 5), Math.round(ty - 5), 2, 1);
        }
        if (dayReflect > 0.12 && Math.sin(t * (tailFreq * 1.15) + te.phase) > 0.15) {
          ctx.fillStyle = isNeonGlowTetra
            ? 'rgba(130, 255, 240, 0.72)'
            : `rgba(210, 245, 255, ${(0.46 * dayReflect).toFixed(2)})`;
          ctx.fillRect(Math.round(tx - te.facing * 1), Math.round(ty - 2), 1, 1);
        }
        if (isNeonGlowTetra && this.eco.lightBlend > 1.25) {
          ctx.fillStyle = 'rgba(120, 255, 238, 0.88)';
          ctx.fillRect(Math.round(tx + te.facing * 5), Math.round(ty - 6), 1, 1);
        }
        this.drawAnimalCausticGlint(ctx, tx, ty - 2, activeWaterY, t, te.phase);
        ctx.restore();
        if (idx === 0 && tetraSig.action) {
          drawSignatureActionFx(ctx, tx, ty - 2, tetraSig.action, t);
        }
      };

      const drawAquaticGlowLimpet = (l: (typeof this.eco.glowLimpets)[number], idx: number) => {
        const lx = l.x + (idx === 0 ? limpetSig.ox : 0);
        const ly = l.y + 2 + (idx === 0 ? limpetSig.oy : 0);
        const nightFactor = Math.max(0.22, Math.min(1.0, this.eco.lightBlend * 0.55 + l.glowBoost * 0.7));
        this.drawContactShadow(ctx, lx, ly + 1, 5);
        const hiAsset = Math.sin(t * 3.6 + l.phase) > 0 ? HID_LIMPET_GLIDE_A : HID_LIMPET_GLIDE_B;
        const hiCanvas = renderHiDefFaunaCanvas(hiAsset);
        if (hiCanvas) {
          this.drawRareSpriteCanvas(ctx, hiCanvas, lx, ly + 1, l.dir === 1);
        }
        if (nightFactor > 0.3) {
          const shimmer = 0.75 + Math.sin(t * 3.2 + l.phase) * 0.25;
          ctx.fillStyle = `rgba(110, 255, 184, ${(nightFactor * 0.65 * shimmer).toFixed(2)})`;
          ctx.fillRect(Math.round(lx - 3), Math.round(ly - 1), 6, 1);
        }
        this.drawWetSpecular(ctx, lx, ly - 3, 2, 0.55);
        if (idx === 0 && limpetSig.action) {
          drawSignatureActionFx(ctx, lx, ly - 2, limpetSig.action, t);
        }
      };

      const p4Aquatic = this.phase4Overlay;
      const rarePos = p4Aquatic ? this.getRareAquaticPositions() : { oto: null, amano: null };
      const otoInBack = Boolean(rarePos.oto && Math.cos(t * 0.45) < 0);
      const drawRareOto = () => {
        if (!rarePos.oto) return;
        const otoSig = this.getSignaturePose('otocinclus');
        const facingRight = Math.cos(t * 0.45) > 0;
        const ox = rarePos.oto.x + otoSig.ox;
        const oy = rarePos.oto.y + otoSig.oy + Math.sin(t * 3.2) * 0.8;
        const otoHi = renderHiDefFaunaCanvas(HID_OTO_SWIM);
        if (otoHi) {
          this.drawRareSpriteCanvas(ctx, otoHi, ox, oy, facingRight);
          // Subtle translucent tail-flutter highlight & pearl belly shimmer
          const tailX = Math.round(ox + (facingRight ? -7 : 7));
          const tailY = Math.round(oy - 4 + Math.sin(t * 14) * 0.9);
          ctx.fillStyle = 'rgba(218, 245, 242, 0.48)';
          ctx.fillRect(tailX, tailY, 1, 2);
          ctx.fillStyle = 'rgba(244, 252, 248, 0.32)';
          ctx.fillRect(Math.round(ox - 2), Math.round(oy - 3), 4, 1);
        } else {
          const oto = this.getExtraSprite('oto', OTOCINCLUS);
          if (oto) ctx.drawImage(oto, ox - 6, oy - 5);
        }
        if (otoSig.action) {
          drawSignatureActionFx(ctx, ox, oy - 2, otoSig.action, t);
        }
      };

      const paintOverlapHalo = (ox: number, oy: number, rx: number, ry: number) => {
        ctx.fillStyle = 'rgba(4, 14, 16, 0.34)';
        ctx.beginPath();
        ctx.ellipse(Math.round(ox), Math.round(oy), rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      };
      const trackActive = Boolean(this.macroTrack && t <= this.macroTrack.until);
      const trackedKey = trackActive && this.macroTrack ? this.macroTrack.speciesId.toLowerCase() : '';
      const dofAlpha = (isHero: boolean) => (trackActive && !isHero ? 0.8 : 1.0);

      // Back-layer aquatic fauna: Y-sorted + subtle 0.88x depth scale + aerial water-veil separation
      const backAquatic: Array<{ y: number; x: number; kind: 'tetra' | 'shrimp' | 'glow_limpet'; idx: number }> = [];
      for (let tIdx = 0; tIdx < this.eco.tetras.length; tIdx++) {
        if (this.eco.tetras[tIdx].depth === 'back') {
          backAquatic.push({ y: this.eco.tetras[tIdx].y, x: this.eco.tetras[tIdx].x, kind: 'tetra', idx: tIdx });
        }
      }
      for (let sIdx = 0; sIdx < this.eco.shrimps.length; sIdx++) {
        if (this.eco.shrimps[sIdx].depth === 'back') {
          backAquatic.push({ y: this.eco.shrimps[sIdx].y, x: this.eco.shrimps[sIdx].x, kind: 'shrimp', idx: sIdx });
        }
      }
      for (let lIdx = 0; lIdx < this.eco.glowLimpets.length; lIdx++) {
        if (this.eco.glowLimpets[lIdx].depth === 'back') {
          backAquatic.push({ y: this.eco.glowLimpets[lIdx].y, x: this.eco.glowLimpets[lIdx].x, kind: 'glow_limpet', idx: lIdx });
        }
      }
      backAquatic.sort((a, b) => a.y - b.y);
      ctx.save();
      for (let bi = 0; bi < backAquatic.length; bi++) {
        const item = backAquatic[bi];
        const isHero =
          item.kind === 'tetra'
            ? trackedKey.indexOf('tetra') !== -1
            : item.kind === 'glow_limpet'
              ? trackedKey.indexOf('limpet') !== -1
              : trackedKey.indexOf('shrimp') !== -1;
        ctx.save();
        ctx.globalAlpha = 0.82 * dofAlpha(isHero);
        ctx.translate(item.x, item.y);
        ctx.scale(0.88, 0.88);
        ctx.translate(-item.x, -item.y);
        if (item.kind === 'tetra') drawAquaticTetra(this.eco.tetras[item.idx], item.idx);
        else if (item.kind === 'glow_limpet') drawAquaticGlowLimpet(this.eco.glowLimpets[item.idx], item.idx);
        else drawAquaticShrimp(this.eco.shrimps[item.idx], item.idx);
        ctx.restore();
      }
      if (otoInBack) {
        ctx.save();
        ctx.globalAlpha = 0.9 * dofAlpha(trackedKey.indexOf('oto') !== -1);
        drawRareOto();
        ctx.restore();
      }
      // Thin cool-water atmospheric veil between back fauna and front plants/fauna for true 3D depth
      ctx.fillStyle = 'rgba(10, 34, 42, 0.14)';
      ctx.fillRect(0, activeWaterY + 2, WORLD_W, Math.max(0, TANK_BOTTOM_Y - activeWaterY - 2));
      ctx.restore();

      // Foreground underwater stems sandwiched between back and front aquatic fauna
      for (const st of this.eco.stems) {
        if (st.depth === 'front') this.drawStemPlant(ctx, st);
      }

      // Front-layer aquatic fauna: unified Y-depth sorting + overlap separation shadow when two critters cross
      const frontAquatic: Array<{ y: number; x: number; kind: 'snail' | 'shrimp' | 'tetra' | 'glow_limpet'; idx: number }> = [];
      for (let snIdx = 0; snIdx < this.eco.snails.length; snIdx++) {
        frontAquatic.push({ y: this.eco.snails[snIdx].y, x: this.eco.snails[snIdx].x, kind: 'snail', idx: snIdx });
      }
      for (let sIdx = 0; sIdx < this.eco.shrimps.length; sIdx++) {
        if (this.eco.shrimps[sIdx].depth === 'front') {
          frontAquatic.push({ y: this.eco.shrimps[sIdx].y, x: this.eco.shrimps[sIdx].x, kind: 'shrimp', idx: sIdx });
        }
      }
      for (let tIdx = 0; tIdx < this.eco.tetras.length; tIdx++) {
        if (this.eco.tetras[tIdx].depth === 'front') {
          frontAquatic.push({ y: this.eco.tetras[tIdx].y, x: this.eco.tetras[tIdx].x, kind: 'tetra', idx: tIdx });
        }
      }
      for (let lIdx = 0; lIdx < this.eco.glowLimpets.length; lIdx++) {
        if (this.eco.glowLimpets[lIdx].depth === 'front') {
          frontAquatic.push({ y: this.eco.glowLimpets[lIdx].y, x: this.eco.glowLimpets[lIdx].x, kind: 'glow_limpet', idx: lIdx });
        }
      }
      frontAquatic.sort((a, b) => a.y - b.y);

      for (let fi = 0; fi < frontAquatic.length; fi++) {
        const item = frontAquatic[fi];
        let hasOverlapBehind = false;
        for (let pj = 0; pj < fi; pj++) {
          const prev = frontAquatic[pj];
          const dx = item.x - prev.x;
          const dy = item.y - prev.y;
          if (dx * dx + dy * dy < 324) {
            hasOverlapBehind = true;
            break;
          }
        }
        const isHero =
          item.kind === 'snail'
            ? trackedKey.indexOf('snail') !== -1
            : item.kind === 'shrimp'
              ? trackedKey.indexOf('shrimp') !== -1
              : item.kind === 'glow_limpet'
                ? trackedKey.indexOf('limpet') !== -1
                : trackedKey.indexOf('tetra') !== -1;
        ctx.save();
        ctx.globalAlpha = dofAlpha(isHero);
        if (hasOverlapBehind) {
          paintOverlapHalo(item.x, item.y - 1, item.kind === 'tetra' ? 7 : 6, 4);
        }
        if (item.kind === 'snail') {
          const snIdx = item.idx;
          const sn = this.eco.snails[snIdx];
          this.drawContactShadow(ctx, sn.x, sn.y + 3, 6);
          const snx = sn.x + (snIdx === 0 ? snailSig.ox : 0);
          const sny = sn.y + 3 + (snIdx === 0 ? snailSig.oy : 0);
          const isIvorySnail = hasIvorySnail && snIdx === 0;
          const snScale = sn.juvenileProgress !== undefined && sn.juvenileProgress < 1 ? 0.72 + 0.28 * sn.juvenileProgress : 1;
          ctx.save();
          if (snScale < 0.999) {
            ctx.translate(snx, sny);
            ctx.scale(snScale, snScale);
            ctx.translate(-snx, -sny);
          }
          let drewSnail = false;
          if (sn.tuckTimer <= 0 && sn.turnTimer <= 0) {
            const snailAsset = isIvorySnail
              ? HID_SNAIL_IVORY_A
              : Math.sin(t * 4.2 + sn.x * 0.1) > 0
                ? HID_SNAIL_GLIDE_A
                : HID_SNAIL_GLIDE_B;
            const snailCanvas = renderHiDefFaunaCanvas(snailAsset);
            if (snailCanvas) {
              this.drawRareSpriteCanvas(ctx, snailCanvas, snx, sny, sn.dir === 1);
              drewSnail = true;
            }
          }
          if (!drewSnail) {
            const ivoryCanvas =
              sn.tuckTimer <= 0 && sn.turnTimer <= 0 && isIvorySnail
                ? renderRareCritterAsset(SNAIL_IVORY_GLIDE)
                : null;
            if (ivoryCanvas) {
              this.drawRareSpriteCanvas(ctx, ivoryCanvas, snx, sny, sn.dir === 1);
            } else {
              const pair =
                sn.tuckTimer > 0 ? this.atlas.snail.tuck : sn.turnTimer > 0 ? this.atlas.snail.front : this.atlas.snail.glide;
              const sp = sn.turnTimer > 0 ? pair.right : sn.dir === 1 ? pair.right : pair.left;
              this.drawSprite(ctx, sp, snx, sny);
            }
          }
          if (!isIvorySnail && (sn.gen ?? 0) >= 1) {
            ctx.fillStyle = `rgba(255, 244, 214, ${(0.45 + (sn.gen ?? 1) * 0.14).toFixed(2)})`;
            ctx.fillRect(Math.round(snx - sn.dir * 2), Math.round(sny - 6), 2, 1);
          }
          ctx.restore();
          this.drawWetSpecular(ctx, snx - sn.dir * 1, sny - 6, 2, 0.7);
          this.drawAnimalCausticGlint(ctx, snx, sny - 4, activeWaterY, t, sn.x * 0.1);
          if (sn.tuckTimer <= 0 && sn.turnTimer <= 0) {
            const probe = Math.sin(t * 3.4 + sn.x * 0.12) > 0 ? -1 : 0;
            ctx.fillStyle = 'rgba(216, 198, 152, 0.72)';
            ctx.fillRect(Math.round(snx + sn.dir * 4), Math.round(sny - 3 + probe), 2, 1);
          }
          if (snIdx === 0 && snailSig.action) {
            drawSignatureActionFx(ctx, snx, sny - 3, snailSig.action, t);
          }
        } else if (item.kind === 'shrimp') {
          drawAquaticShrimp(this.eco.shrimps[item.idx], item.idx);
        } else if (item.kind === 'glow_limpet') {
          drawAquaticGlowLimpet(this.eco.glowLimpets[item.idx], item.idx);
        } else {
          drawAquaticTetra(this.eco.tetras[item.idx], item.idx);
        }
        ctx.restore();
      }
      if (rarePos.oto && !otoInBack) drawRareOto();
      if (rarePos.amano && p4Aquatic) {
        const amanoSig = this.getSignaturePose('amano_shrimp');
        const ax = rarePos.amano.x + amanoSig.ox;
        const ay = rarePos.amano.y + amanoSig.oy;
        const amanoFacingRight = Math.cos(t * 0.24 + 1.2) > 0;
        const amanoHi = renderHiDefFaunaCanvas(HID_AMANO_WALK);
        this.drawContactShadow(ctx, rarePos.amano.x, rarePos.amano.y, 6);
        if (amanoHi) {
          this.drawRareSpriteCanvas(ctx, amanoHi, ax, ay, amanoFacingRight);
        } else {
          const amano = this.getExtraSprite('amano', AMANO_SHRIMP);
          if (amano) ctx.drawImage(amano, ax - 6, ay - 5);
        }
        // Crisp translucent silver-aqua carapace highlight so Amano shrimp reads clearly over dark substrate
        ctx.fillStyle = 'rgba(222, 248, 255, 0.72)';
        ctx.fillRect(Math.round(ax + (amanoFacingRight ? 1 : -2)), Math.round(ay - 4), 2, 1);
        if (amanoSig.action) {
          drawSignatureActionFx(ctx, ax, ay - 2, amanoSig.action, t);
        }
      }
      for (const fl of this.eco.organicFlocs) {
        const alpha = Math.max(0.12, 0.55 * (1 - fl.age / Math.max(1, fl.life)));
        ctx.fillStyle = `rgba(210, 218, 212, ${alpha.toFixed(2)})`;
        ctx.fillRect(Math.round(fl.x) - 1, Math.round(fl.y), 3, 1);
        ctx.fillRect(Math.round(fl.x), Math.round(fl.y) - 1, 1, 1);
      }
      for (const pel of this.eco.pellets) {
        const px = Math.round(pel.x);
        const py = Math.round(pel.y);
        if (pel.age >= 45) {
          ctx.fillStyle = 'rgba(218, 224, 218, 0.55)';
          ctx.fillRect(px - 1, py - 1, 4, 3);
          ctx.fillStyle = '#9a8f72';
          ctx.fillRect(px, py, 2, 1);
          ctx.fillStyle = 'rgba(195, 208, 198, 0.42)';
          ctx.fillRect(px + Math.round(Math.sin(t * 2 + pel.x) * 0.6), py - 2, 1, 1);
        } else {
          ctx.fillStyle = '#e8b954';
          ctx.fillRect(px, py, 2, 1);
        }
      }
      for (const leaf of this.eco.dryLeaves) {
        if (!leaf.inWater) continue;
        const lx = Math.round(leaf.x);
        const ly = Math.round(leaf.y);
        const rem = leaf.life - leaf.age;
        const alpha = rem < 8 ? Math.max(0.15, rem / 8) : 0.92;
        const colors = ['#8c5228', '#b57234', '#66391b'];
        const tilt = leaf.settled ? 0 : Math.round(Math.sin(t * 4.5 + leaf.phase));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = colors[leaf.shade];
        ctx.fillRect(lx - 2, ly - 1, 4, 2);
        ctx.fillRect(lx - 1 + tilt, ly - 2, 2, 1);
        ctx.fillStyle = '#4a2812';
        ctx.fillRect(lx - 2, ly, 3, 1);
        ctx.restore();
      }
      for (const b of this.eco.bubbles) {
        ctx.fillStyle = b.bright ? '#ebffff' : '#96e4de';
        ctx.fillRect(Math.round(b.x), Math.round(b.y), 1, 1);
      }

      // Light 16% water tint glaze over aquatic fauna so they feel immersed without losing readability
      ctx.fillStyle = `rgba(${topR}, ${topG}, ${topB}, 0.16)`;
      ctx.beginPath();
      ctx.moveTo(0, activeWaterY);
      ctx.lineTo(WORLD_W - 1, activeWaterY);
      for (let x = WORLD_W - 1; x >= 0; x--) {
        const floor = Math.max(activeWaterY, Math.round(this.world.sandProfile[x]));
        ctx.lineTo(x, floor);
      }
      ctx.closePath();
      ctx.fill();

      const dayStrength = Math.max(0.12, 1 - this.eco.lightBlend * 0.45) * Math.max(0.25, 1 - this.eco.waterBloom * 0.8);
      const causticAlpha = (isMineral ? 0.44 : 0.32) * dayStrength;
      ctx.fillStyle = isMineral
        ? `rgba(164, 248, 255, ${causticAlpha.toFixed(2)})`
        : `rgba(116, 238, 206, ${causticAlpha.toFixed(2)})`;
      const waveRate = this.eco.flowIntensity >= 1.25 ? 2.8 : this.eco.flowIntensity <= 0.45 ? 1.4 : 2.1;
      for (let x = 10; x < WORLD_W - 10; x += 2) {
        const band1 = Math.sin(x * 0.075 + t * waveRate) + Math.cos(x * 0.042 - t * (waveRate * 0.7));
        if (band1 > (isMineral ? 0.64 : 0.74)) {
          const sy = Math.round(this.world.sandProfile[x]);
          if (sy > activeWaterY + 4) ctx.fillRect(x, sy - 1, 3, 1);
        }
        if (band1 < -0.78 && x > 180 && x < 560 && 304 > activeWaterY + 4) {
          ctx.fillRect(x, 304 + Math.round(Math.sin(x * 0.16) * 2), 2, 1);
        }
      }

      // Soft undulating meniscus surface coupled to wind & flowIntensity
      const flowAmp = this.eco.flowIntensity >= 1.25 ? 0.85 : this.eco.flowIntensity <= 0.45 ? 0.25 : 0.45;
      const waveSpeed = this.eco.flowIntensity >= 1.25 ? 4.2 : this.eco.flowIntensity <= 0.45 ? 1.8 : 2.8;
      for (let x = 2; x < WORLD_W - 2; x++) {
        const windAmp = 0.35 + flowAmp + this.eco.windEnergy * 1.15;
        const wy = Math.round(activeWaterY + Math.sin(x * 0.065 + t * waveSpeed) * windAmp);
        const crestMod = (x + Math.floor(t * (this.eco.flowIntensity >= 1.25 ? 11 : 6))) % (isMineral ? 9 : 12) === 0;
        ctx.fillStyle = crestMod
          ? isMineral
            ? '#ecffff'
            : PALETTE.water.foam
          : isMineral
            ? '#9fe7f5'
            : PALETTE.water.meniscus;
        ctx.fillRect(x, wy, 1, 1);
      }
      drawUnderwaterCaustics(ctx, 0, activeWaterY, WORLD_W, TANK_BOTTOM_Y - activeWaterY, t, dayStrength);
      drawWetWaterlineBand(ctx, WORLD_W, activeWaterY, t);
      this.drawFloatingFrogbit(ctx, activeWaterY);
      if (this.genesisOverlay?.isFillingWater) {
        this.drawGenesisWaterPourStream(ctx, activeWaterY, t);
      }

      if (this.world.buildStage === 'flora' || this.world.buildStage === 'complete') {
        for (const lp of this.eco.lotusPads) {
          const ly = Math.round(activeWaterY + Math.sin(t * 2.2 + lp.phase) * 0.6);
          this.drawSprite(ctx, this.atlas.lotusPad, lp.x, ly + 2);
        }
      }

      for (const rp of this.eco.ripples) {
        const rx = Math.round(rp.x);
        const rad = Math.round(rp.radius);
        ctx.fillStyle = `rgba(216, 252, 245, ${Math.max(0, 1 - rp.age / rp.life).toFixed(2)})`;
        ctx.fillRect(rx - rad, activeWaterY, 2, 1);
        ctx.fillRect(rx + rad - 1, activeWaterY, 2, 1);
        if (rad > 3) {
          ctx.fillRect(rx - Math.round(rad * 0.6), activeWaterY - 1, 2, 1);
          ctx.fillRect(rx + Math.round(rad * 0.6), activeWaterY + 1, 2, 1);
        }
      }

      // Underwater behind-rock amphibious critters (weave smoothly behind submerged front boulders with identical water clarity)
      this.drawAmphibiousCrittersLayer(ctx, t, 'back_water', activeWaterY);

      // True Plane 3 Underwater Foreground Occlusion: submerged front boulders & root tips
      // cleanly occlude mid/front underwater stems and fauna behind them!
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, Math.max(0, activeWaterY - 1), WORLD_W, Math.max(0, TANK_BOTTOM_Y - activeWaterY + 2));
      ctx.clip();
      ctx.drawImage(this.world.frontRockCanvas, frontOffsetX, frontDropY);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = `rgba(${topR}, ${topG}, ${topB}, 0.14)`;
      ctx.fillRect(0, activeWaterY, WORLD_W, Math.max(0, TANK_BOTTOM_Y - activeWaterY));
      ctx.restore();
    } else {
      for (const st of this.eco.stems) {
        if (st.depth === 'front') this.drawStemPlant(ctx, st);
      }
    }

    // 7. Front Eco
    for (const frag of this.eco.cutFragments) {
      const fx = Math.round(frag.x);
      const fy = Math.round(frag.y);
      ctx.fillStyle = frag.color;
      ctx.fillRect(fx - 2, fy, 5, 2);
      ctx.fillStyle = frag.tipColor;
      ctx.fillRect(fx, fy - 1, 2, 1);
    }
    for (const leaf of this.eco.dryLeaves) {
      if (leaf.inWater) continue;
      const lx = Math.round(leaf.x);
      const ly = Math.round(leaf.y);
      const rem = leaf.life - leaf.age;
      const alpha = rem < 8 ? Math.max(0.15, rem / 8) : 1.0;
      const colors = ['#8c5228', '#b57234', '#66391b'];
      const tilt = leaf.settled ? 0 : Math.round(Math.sin(t * 6.5 + leaf.phase));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = colors[leaf.shade];
      ctx.fillRect(lx - 2, ly - 1, 4, 2);
      ctx.fillRect(lx - 1 + tilt, ly - 2, 2, 1);
      ctx.fillStyle = '#4a2812';
      ctx.fillRect(lx - 2, ly, 3, 1);
      ctx.restore();
    }

    const isoSig = this.getSignaturePose('rubber_isopod');
    for (let isoIdx = 0; isoIdx < this.eco.isopods.length; isoIdx++) {
      const iso = this.eco.isopods[isoIdx];
      const isTargetIso = isoIdx === 0;
      const ix = iso.x + (isTargetIso ? isoSig.ox : 0);
      const iy = iso.y + 1 + (isTargetIso ? isoSig.oy : 0);
      const forceBall = isTargetIso && isoSig.forceBallRoll;
      this.drawContactShadow(ctx, iso.x, iso.y + 1, 5);
      let drewIso = false;
      if (!forceBall && iso.rollTimer <= 0 && iso.turnTimer <= 0) {
        const isoAsset = Math.sin(t * 10 + iso.phase) > 0 ? HID_ISOPOD_WALK_A : HID_ISOPOD_WALK_B;
        const isoCanvas = renderHiDefFaunaCanvas(isoAsset);
        if (isoCanvas) {
          this.drawRareSpriteCanvas(ctx, isoCanvas, ix, iy, iso.dir === 1);
          drewIso = true;
        }
      }
      if (!drewIso) {
        const pair =
          forceBall || iso.rollTimer > 0
            ? this.atlas.isopod.ball
            : iso.turnTimer > 0
              ? this.atlas.isopod.front
              : Math.sin(t * 10 + iso.phase) > 0
                ? this.atlas.isopod.walkA
                : this.atlas.isopod.walkB;
        const sp = iso.turnTimer > 0 ? pair.right : iso.dir === 1 ? pair.right : pair.left;
        this.drawSprite(ctx, sp, ix, iy);
      }
      this.drawWetSpecular(ctx, ix, iy - 4, 2, 0.55);
      if (!forceBall && iso.rollTimer <= 0 && iso.turnTimer <= 0) {
        const feelerY = Math.sin(t * 6.5 + iso.phase) > 0 ? -1 : 0;
        ctx.fillStyle = 'rgba(214, 206, 194, 0.65)';
        ctx.fillRect(Math.round(ix + iso.dir * 4), Math.round(iy - 2 + feelerY), 1, 1);
      }
      if (isTargetIso && isoSig.action) {
        drawSignatureActionFx(ctx, ix, iy - 1, isoSig.action, t);
      }
    }

    for (const f of this.eco.frogs) {
      if ((f.depth === 'front' && f.state !== 'bathing') || (f.state === 'bathing' && f.y >= activeWaterY - 12)) {
        this.drawFrog(ctx, f);
      }
    }

    if (this.eco.morpho) {
      const m = this.eco.morpho;
      const mSig = this.getSignaturePose('morpho');
      const wingsOpen = Math.sin(m.wingPhase) > -0.15;
      const mx = m.x + mSig.ox;
      const my = m.y + 5 + mSig.oy;
      const highlightOn = Boolean(this.phase4Overlay?.ecoHighlightActive || this.eco.ecoHighlightActive);
      if (highlightOn) {
        for (let k = 1; k <= 3; k++) {
          const dx = Math.round(mx - m.facing * (k * 4 + 2));
          const dy = Math.round(my - 4 + Math.sin(t * 4.5 + k * 1.4) * 2.2 + k * 0.7);
          const a = (0.58 - k * 0.14).toFixed(2);
          ctx.fillStyle = `rgba(148, 232, 255, ${a})`;
          ctx.fillRect(dx, dy, 1, 1);
        }
      }
      const hiMorpho = wingsOpen ? renderHiDefFaunaCanvas(HID_MORPHO) : null;
      if (hiMorpho) {
        this.drawRareSpriteCanvas(ctx, hiMorpho, mx, my, m.facing === 1);
      } else {
        const mPair = wingsOpen ? this.atlas.morpho.open : this.atlas.morpho.mid;
        const mSprite = m.facing === 1 ? mPair.right : mPair.left;
        this.drawSprite(ctx, mSprite, mx, my);
      }
      if (mSig.action) {
        drawSignatureActionFx(ctx, mx, m.y + mSig.oy, mSig.action, t);
      }
    }

    for (const fly of this.eco.fruitFlies) {
      const fx = Math.round(fly.x);
      const fy = Math.round(fly.y);
      ctx.fillStyle = '#1b1612';
      ctx.fillRect(fx, fy, 2, 1);
      ctx.fillStyle = Math.floor(t * 28 + fly.id) % 2 === 0 ? '#d8f2f0' : '#85aba8';
      ctx.fillRect(fx, fy - 1, 1, 1);
    }

    if (this.eco.lightBlend < 1.3) {
      const dustA = Math.max(0, 1 - this.eco.lightBlend * 0.85) * 0.55;
      const moodDustRgb =
        this.world.recipe.backdropMood === 'azure_cavern'
          ? '175, 242, 255'
          : this.world.recipe.backdropMood === 'amber_amazon'
            ? '255, 224, 138'
            : this.world.recipe.backdropMood === 'starlight_grotto'
              ? '196, 206, 255'
              : '240, 250, 200';
      ctx.fillStyle = `rgba(${moodDustRgb}, ${dustA.toFixed(2)})`;
      for (const d of this.eco.dustMotes) {
        ctx.fillRect(Math.round(d.x), Math.round(d.y), 1, 1);
      }
    }
    if (this.eco.lightBlend > 0.35) {
      const nightStrength = Math.min(1, (this.eco.lightBlend - 0.35) / 1.3);
      for (const ff of this.eco.fireflies) {
        const blink = Math.max(0, 0.35 + Math.sin(t * 2.8 + ff.phase) * 0.65);
        ctx.fillStyle = ff.warm
          ? `rgba(255, 234, 130, ${(nightStrength * blink).toFixed(2)})`
          : `rgba(140, 255, 195, ${(nightStrength * blink).toFixed(2)})`;
        ctx.fillRect(Math.round(ff.x), Math.round(ff.y), 2, 2);
      }
      for (const sp of this.eco.spores) {
        const lifeA = Math.sin((sp.age / sp.life) * Math.PI) * nightStrength;
        ctx.fillStyle = sp.cyan
          ? `rgba(110, 255, 232, ${lifeA.toFixed(2)})`
          : `rgba(255, 200, 96, ${lifeA.toFixed(2)})`;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 1, 1);
      }
    }

    for (const pt of this.eco.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.color === '#ff6f8e' ? 2 : 1, pt.color === '#ff6f8e' ? 2 : 1);
    }

    if (this.genesisOverlay) {
      for (const gp of this.genesisOverlay.particles) {
        const alpha = Math.max(0.08, 1 - gp.age / gp.life);
        const gx = Math.round(gp.x);
        const gy = Math.round(gp.y);
        ctx.save();
        if (gp.kind === 'pebble' || gp.kind === 'soil') {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = gp.color;
          ctx.fillRect(gx, gy, gp.size, gp.size);
          if (gp.highlight && gp.size >= 2) {
            ctx.fillStyle = gp.highlight;
            ctx.fillRect(gx, gy, 1, 1);
          }
        } else if (gp.kind === 'dust' || gp.kind === 'foam') {
          const spread = Math.min(4, Math.floor(1 + gp.age * 3));
          ctx.globalAlpha = alpha * (gp.kind === 'foam' ? 0.62 : 0.34);
          ctx.fillStyle = gp.color;
          ctx.fillRect(gx, gy, 2, 1);
          ctx.fillRect(gx - spread, gy + 1, 1, 1);
          ctx.fillRect(gx + spread, gy - 1, 1, 1);
        } else if (gp.kind === 'splash') {
          ctx.globalAlpha = alpha * 0.9;
          ctx.fillStyle = gp.color;
          ctx.fillRect(gx, gy, 1, gp.size + 1);
        } else if (gp.kind === 'bubble') {
          ctx.globalAlpha = alpha * 0.82;
          ctx.fillStyle = gp.color;
          if (gp.size >= 2) {
            ctx.fillRect(gx, gy - 1, 2, 1);
            ctx.fillRect(gx, gy + 1, 2, 1);
            ctx.fillRect(gx - 1, gy, 1, 1);
            ctx.fillRect(gx + 2, gy, 1, 1);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(gx, gy, 1, 1);
          } else {
            ctx.fillRect(gx, gy, 2, 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(gx, gy, 1, 1);
          }
        } else if (gp.kind === 'sparkle' || gp.kind === 'microbe') {
          ctx.globalAlpha = alpha * 0.55;
          ctx.fillStyle = gp.color;
          ctx.fillRect(gx - 1, gy, 3, 1);
          ctx.fillRect(gx, gy - 1, 1, 3);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(gx, gy, 1, 1);
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = gp.color;
          ctx.fillRect(gx, gy, gp.size, gp.size);
        }
        ctx.restore();
      }
    }

    this.drawPhase4LifeAndWeather(ctx, activeWaterY, t);
    this.drawAmphibiousCrittersLayer(ctx, t, 'front', activeWaterY);
    this.drawHangingVines(ctx, 'front');
    if (this.viewportMode === 'play' && this.activeCutscene) {
      drawCutsceneWorldFx(
        ctx,
        WORLD_W,
        activeWaterY,
        this.activeCutscene,
        this.resolveCutsceneFocus(this.activeCutscene)
      );
    }

    // 8. Glass Algae & Fog + Visible Brush
    // 8. Front Glass Micro-Algae Filaments, Condensation Droplets & Magnetic Brush
    this.drawGlassSurfaceDetails(ctx, activeWaterY);

    if (this.eco.brushPos.active) {
      this.drawSprite(ctx, this.atlas.brush, this.eco.brushPos.x, this.eco.brushPos.y + 4);
    }
  }

  /**
   * Renders organic 1-2px clinging algae tendrils (submerged/splash glass) and natural
   * above-waterline condensation dew drops weighted toward cool glass edges and misted pockets.
   */
  private drawGlassSurfaceDetails(ctx: CanvasRenderingContext2D, activeWaterY: number): void {
    const previewLidFog =
      this.genesisOverlay?.showLid && this.genesisOverlay.lidOpenPct < 45
        ? ((45 - this.genesisOverlay.lidOpenPct) / 45) * 0.36
        : 0;

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const idx = r * GRID_COLS + c;
        const a = this.eco.glassAlgae[idx];
        const edgeFog = r < 5 || c < 2 || c > GRID_COLS - 3 ? previewLidFog : 0;
        const f = Math.max(this.eco.glassFog[idx], edgeFog);
        const seed = ((c * 73856093) ^ (r * 19349663)) >>> 0;
        const cellX = c * CELL_PX;
        const cellY = r * CELL_PX;

        if (a > 0.04) {
          const nearWaterOrSplash = cellY >= activeWaterY - 26;
          const chance = nearWaterOrSplash ? 100 : Math.round(a * 65);
          if (seed % 100 < chance) {
            const ox = 1 + (seed % 3);
            const oy = 1 + ((seed >> 2) % 3);
            ctx.fillStyle = `rgba(54, 108, 44, ${(a * 0.14).toFixed(2)})`;
            ctx.fillRect(cellX + ox, cellY + oy, CELL_PX - 3, CELL_PX - 3);

            const strandCount = Math.min(7, 1 + Math.floor(a * 6));
            for (let s = 0; s < strandCount; s++) {
              const h = (seed + s * 2654435761) >>> 0;
              const px = cellX + (h % (CELL_PX - 2));
              const py = cellY + ((h >> 4) % (CELL_PX - 2));
              const vertical = ((h >> 8) & 1) === 0;
              ctx.fillStyle =
                s % 3 === 0
                  ? `rgba(104, 162, 68, ${Math.min(0.72, a * 0.65).toFixed(2)})`
                  : `rgba(52, 104, 42, ${Math.min(0.75, a * 0.7).toFixed(2)})`;
              ctx.fillRect(px, py, vertical ? 1 : 2, vertical ? 2 : 1);
              if (a > 0.38 && s % 2 === 0) {
                ctx.fillRect(px + (vertical ? 1 : 0), py + (vertical ? 1 : -1), 1, 1);
              }
            }
          }
        }

        // Condensation droplets strictly form above the waterline on cool glass zones
        if (f > 0.04 && cellY < activeWaterY - 2) {
          const isEdge = r < 7 || c < 4 || c > GRID_COLS - 5;
          const clusterWave = Math.sin(c * 0.48 + r * 0.35) * 0.18;
          const localDensity = Math.max(0, f * (isEdge ? 1.35 : 0.78) + clusterWave);

          if (localDensity > 0.1) {
            const mx = cellX + (seed & 1);
            const my = cellY + ((seed >> 1) & 1);
            ctx.fillStyle = `rgba(206, 238, 232, ${Math.min(0.18, localDensity * 0.14).toFixed(2)})`;
            ctx.fillRect(mx, my, CELL_PX - 1, CELL_PX - 2);
          }

          const spawnPct = Math.min(92, Math.round(localDensity * 105));
          if ((seed % 100) < spawnPct) {
            const dropCount = Math.min(4, 1 + Math.floor(Math.max(0, localDensity - 0.18) * 3.8));
            for (let d = 0; d < dropCount; d++) {
              const h = (seed + d * 1597334677) >>> 0;
              const dx = cellX + 1 + (h % (CELL_PX - 3));
              const dy = cellY + 1 + ((h >> 5) % (CELL_PX - 3));
              if (dy >= activeWaterY - 2) continue;

              const big = localDensity > 0.56 && d === 0 && (h & 1) === 0;
              const bodyAlpha = Math.min(0.56, localDensity * 0.44 + 0.1);
              if (big) {
                ctx.fillStyle = `rgba(22, 46, 42, ${(bodyAlpha * 0.38).toFixed(2)})`;
                ctx.fillRect(dx, dy + 1, 2, 1);
                ctx.fillStyle = `rgba(212, 242, 236, ${bodyAlpha.toFixed(2)})`;
                ctx.fillRect(dx, dy, 2, 2);
                ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.75, bodyAlpha + 0.22).toFixed(2)})`;
                ctx.fillRect(dx, dy, 1, 1);
                if (localDensity > 0.78 && dy + 4 < activeWaterY) {
                  ctx.fillStyle = `rgba(212, 242, 236, ${(bodyAlpha * 0.42).toFixed(2)})`;
                  ctx.fillRect(dx, dy + 2, 1, 2);
                }
              } else {
                ctx.fillStyle = `rgba(216, 244, 238, ${bodyAlpha.toFixed(2)})`;
                ctx.fillRect(dx, dy, 1, 1);
                if (localDensity > 0.45 && (h & 7) === 0) {
                  ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.68, bodyAlpha + 0.16).toFixed(2)})`;
                  ctx.fillRect(dx, dy - 1, 1, 1);
                }
              }
            }
          }
        }
      }
    }

    if (this.eco.brownAlgaeLevel > 0.05) {
      const baAlpha = Math.min(0.42, this.eco.brownAlgaeLevel * 0.48);
      for (let i = 0; i < 28; i++) {
        const bx = (i * 23 + (i % 5) * 11) % (WORLD_W - 18);
        const floor = Math.round(this.world.sandProfile[Math.max(0, Math.min(WORLD_W - 1, bx))]);
        const span = Math.max(8, floor - activeWaterY - 6);
        const by = activeWaterY + 8 + ((i * 17) % span);
        ctx.fillStyle = `rgba(124, 90, 40, ${baAlpha.toFixed(2)})`;
        ctx.fillRect(bx, by, 3, 1);
        ctx.fillRect(bx + 1, by - 1, 2, 1);
        ctx.fillStyle = `rgba(98, 70, 30, ${(baAlpha * 0.75).toFixed(2)})`;
        ctx.fillRect(bx + 3, by, 2, 1);
      }
    }
  }

  private compositeLightingAndTank(
    ctx: CanvasRenderingContext2D,
    canvasW: number,
    canvasH: number,
    rect: TankViewportRect,
    pixelScale: number,
    worldCenterX: number,
    worldCenterY: number,
    withGalleryBg: boolean,
    verticalShiftPx = 0
  ): void {
    ctx.clearRect(0, 0, canvasW, canvasH);

    const tankCx = rect.x + rect.w * 0.5;
    const tankCy = rect.y + rect.h * 0.5 + verticalShiftPx;
    const drawX = Math.round(tankCx - worldCenterX * pixelScale);
    const drawY = Math.round(tankCy - worldCenterY * pixelScale);
    const drawW = Math.round(WORLD_W * pixelScale);
    const drawH = Math.round(WORLD_H * pixelScale);

    const frameX = Math.max(rect.x, drawX);
    const frameY = Math.max(rect.y, drawY);
    const frameRight = Math.min(rect.x + rect.w, drawX + drawW);
    const frameBottom = Math.min(rect.y + rect.h, drawY + drawH);
    const frameRect: TankViewportRect = {
      x: frameX,
      y: frameY,
      w: Math.max(12, frameRight - frameX),
      h: Math.max(12, frameBottom - frameY),
    };

    if (withGalleryBg) {
      const mood = this.world.recipe.backdropMood;
      const waterBlendRgb: [number, number, number] =
        mood === 'azure_cavern'
          ? [88, 194, 224]
          : mood === 'amber_amazon'
            ? [216, 162, 82]
            : mood === 'starlight_grotto'
              ? [118, 134, 214]
              : [78, 178, 152];
      const activeWaterRatio = Math.max(0.18, Math.min(0.95, 1 - (this.world.waterY || 240) / WORLD_H));
      drawWalnutShowcaseStage(ctx, {
        canvasW,
        canvasH,
        frameRect,
        backdropMood: mood,
        waterBlendRgb,
        lightBlend: this.eco.lightBlend,
        activeWaterRatio,
        elapsed: this.eco.elapsed,
        dpr: this.dpr,
        deskStyle: this.world.recipe.deskStyle,
      });
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(frameRect.x, frameRect.y, frameRect.w, frameRect.h);
    ctx.clip();

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.pixelCanvas, drawX, drawY, drawW, drawH);

    // Lighting Blend & Aerial + Underwater Volumetric Beams (Day/Dusk ONLY — Night = ZERO beams!)
    const lv = this.eco.lightBlend;
    if (lv > 0.05) {
      const duskAmt = Math.min(1, lv);
      const nightAmt = Math.max(0, lv - 1);
      const tintR = Math.round(30 * (1 - nightAmt) + 6 * nightAmt);
      const tintG = Math.round(18 * (1 - nightAmt) + 14 * nightAmt);
      const tintB = Math.round(8 * (1 - nightAmt) + 32 * nightAmt);
      const tintAlpha = duskAmt * 0.14 + nightAmt * 0.38;
      ctx.fillStyle = `rgba(${tintR}, ${tintG}, ${tintB}, ${tintAlpha.toFixed(2)})`;
      ctx.fillRect(frameRect.x, frameRect.y, frameRect.w, frameRect.h);
    }

    const beamAlpha = lv <= 1 ? 1.0 - lv * 0.28 : Math.max(0, 0.72 * (1 - (lv - 1)));
    const activeWaterY = this.getActiveWaterY();
    const waterScreenY = drawY + activeWaterY * pixelScale;
    const showWaterContact =
      !this.genesisOverlay || this.genesisOverlay.waterFillLevel > 0.04;

    if (beamAlpha > 0.02) {
      this.drawLayeredVolumetricBeams(ctx, drawX, drawY, waterScreenY, pixelScale, beamAlpha, lv > 0.5, showWaterContact);
    }

    // Nocturnal Bioluminescence Halos (plus freshwater glow_limpet & F2 neon-glow tetra luminescence)
    const bioStrength = Math.min(1, lv * 0.55);
    const hasGlowLimpets = this.eco.glowLimpets.length > 0;
    const hasNeonGlowTetraHalo = Boolean(
      this.phase4Overlay && this.phase4Overlay.unlockedMutations.indexOf('tetra_neon_glow') !== -1
    );
    if (bioStrength > 0.08 || hasGlowLimpets) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const drawHalo = (wx: number, wy: number, rad: number, rgb: string, a: number) => {
        const hx = drawX + wx * pixelScale;
        const hy = drawY + wy * pixelScale;
        const hr = rad * pixelScale;
        const g = ctx.createRadialGradient(hx, hy, 1, hx, hy, hr);
        g.addColorStop(0, `rgba(${rgb}, ${a.toFixed(3)})`);
        g.addColorStop(0.45, `rgba(${rgb}, ${(a * 0.35).toFixed(3)})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(hx, hy, hr, 0, Math.PI * 2);
        ctx.fill();
      };

      const pulse = 0.85 + Math.sin(this.eco.elapsed * 2.2) * 0.15;
      if (bioStrength > 0.08) {
        for (const m of this.eco.mushroomClusters) {
          drawHalo(m.x, m.y - 7, 46, m.type === 'cyan' ? '72, 245, 220' : '255, 178, 66', bioStrength * 0.44 * pulse);
        }
        for (const jo of this.eco.jewelOrchids) {
          drawHalo(jo.x, jo.y - 6, 30, '255, 224, 120', bioStrength * 0.25 * pulse);
        }
        for (const ff of this.eco.fireflies) {
          const blink = Math.max(0, 0.35 + Math.sin(this.eco.elapsed * 2.8 + ff.phase) * 0.65);
          drawHalo(ff.x, ff.y, 15, ff.warm ? '255, 235, 130' : '140, 255, 195', bioStrength * 0.34 * blink);
        }
        if (hasNeonGlowTetraHalo && this.eco.tetras.length > 0) {
          const te = this.eco.tetras[0];
          const tPulse = 0.8 + Math.sin(this.eco.elapsed * 3.4 + te.phase) * 0.2;
          drawHalo(te.x, te.y - 1, 15 * tPulse, '82, 255, 232', bioStrength * 0.38 * tPulse);
        }
      }
      for (const l of this.eco.glowLimpets) {
        const lPulse = 0.82 + Math.sin(this.eco.elapsed * 2.4 + l.phase) * 0.18;
        const baseA = 0.05 + bioStrength * 0.46 + l.glowBoost * 0.42;
        const rad = (14 + bioStrength * 12 + l.glowBoost * 10) * lPulse;
        drawHalo(l.x, l.y - 1, rad, '78, 255, 168', Math.min(0.75, baseA * lPulse));
      }
      ctx.restore();
    }

    // Subtle cinematic inner vignette + crisp diagonal ADA glass sheen & waterline contact highlight
    const vig = ctx.createRadialGradient(
      frameRect.x + frameRect.w * 0.5,
      frameRect.y + frameRect.h * 0.5,
      frameRect.w * 0.25,
      frameRect.x + frameRect.w * 0.5,
      frameRect.y + frameRect.h * 0.5,
      Math.max(frameRect.w, frameRect.h) * 0.72
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(3, 8, 7, 0.26)');
    ctx.fillStyle = vig;
    ctx.fillRect(frameRect.x, frameRect.y, frameRect.w, frameRect.h);

    this.drawInnerGlassRefraction(ctx, frameRect, waterScreenY, pixelScale, beamAlpha, showWaterContact);

    if (!this.isExportingPostcard && this.ecoLensMode !== 'off' && this.ecoLensSnapshot) {
      const viewX = (frameRect.x - drawX) / Math.max(0.05, pixelScale);
      const viewY = (frameRect.y - drawY) / Math.max(0.05, pixelScale);
      ctx.save();
      ctx.translate(frameRect.x, frameRect.y);
      drawEcoLensOverlay(
        ctx,
        viewX,
        viewY,
        frameRect.w,
        frameRect.h,
        pixelScale,
        this.ecoLensMode,
        this.ecoLensSnapshot,
        this.eco.elapsed
      );
      ctx.restore();
    }

    ctx.restore();

    this.drawAdaGlassBorderAndFixtures(ctx, frameRect, canvasW, beamAlpha);
    if (!this.isExportingPostcard && this.viewportMode === 'play' && this.activeCutscene) {
      drawCutsceneScreenOverlay(ctx, canvasW, canvasH, this.activeCutscene);
    }

    if (this.genesisOverlay && this.genesisOverlay.veilAlpha > 0.01) {
      ctx.fillStyle = `rgba(11, 23, 21, ${this.genesisOverlay.veilAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }
  }

  /**
   * Renders layered canopy light shafts plus refracted underwater caustic cones below the waterline.
   */
  private drawLayeredVolumetricBeams(
    ctx: CanvasRenderingContext2D,
    drawX: number,
    drawY: number,
    waterScreenY: number,
    pixelScale: number,
    beamAlpha: number,
    isDusk: boolean,
    showWaterContact: boolean
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const rCol = this.getMoodBeamRgb(isDusk);
    const t = this.eco.elapsed;
    const shafts = [
      { x0: 136, w0: 74, x1: 266, w1: 142, s: 0.105, coreW: 26, phase: 0.0 },
      { x0: 274, w0: 56, x1: 420, w1: 118, s: 0.095, coreW: 20, phase: 1.7 },
      { x0: 426, w0: 52, x1: 558, w1: 112, s: 0.085, coreW: 18, phase: 3.1 },
    ];

    const syMax = drawY + Math.min(WORLD_H - 10, this.world.waterY * 1.32) * pixelScale;
    const hitWaterY = showWaterContact ? Math.max(drawY + 20 * pixelScale, Math.min(syMax, waterScreenY)) : syMax;

    for (const sh of shafts) {
      const sway = 0.88 + Math.sin(t * 0.42 + sh.phase) * 0.12;
      const sx0 = drawX + sh.x0 * pixelScale;
      const sx1 = drawX + sh.x1 * pixelScale;
      const w0 = sh.w0 * pixelScale;
      const w1 = sh.w1 * pixelScale;
      const aTop = sh.s * 0.62 * beamAlpha * sway;

      const grad = ctx.createLinearGradient(sx0, drawY, sx1, syMax);
      grad.addColorStop(0, `rgba(${rCol}, ${aTop.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(${rCol}, ${(aTop * 0.42).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rCol}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(sx0, drawY);
      ctx.lineTo(sx0 + w0, drawY);
      ctx.lineTo(sx1 + w1, syMax);
      ctx.lineTo(sx1, syMax);
      ctx.closePath();
      ctx.fill();

      const coreOffset0 = (w0 - sh.coreW * pixelScale) * 0.45;
      const coreOffset1 = (w1 - sh.coreW * 1.65 * pixelScale) * 0.45;
      const coreGrad = ctx.createLinearGradient(sx0 + coreOffset0, drawY, sx1 + coreOffset1, hitWaterY);
      coreGrad.addColorStop(0, `rgba(${rCol}, ${(aTop * 0.65).toFixed(3)})`);
      coreGrad.addColorStop(0.75, `rgba(${rCol}, ${(aTop * 0.22).toFixed(3)})`);
      coreGrad.addColorStop(1, `rgba(${rCol}, 0)`);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.moveTo(sx0 + coreOffset0, drawY);
      ctx.lineTo(sx0 + coreOffset0 + sh.coreW * pixelScale, drawY);
      ctx.lineTo(sx1 + coreOffset1 + sh.coreW * 1.65 * pixelScale, hitWaterY);
      ctx.lineTo(sx1 + coreOffset1, hitWaterY);
      ctx.closePath();
      ctx.fill();

      if (showWaterContact && hitWaterY < syMax - 6) {
        const frac = (hitWaterY - drawY) / Math.max(1, syMax - drawY);
        const wxLeft = sx0 + (sx1 - sx0) * frac;
        const wxW = w0 + (w1 - w0) * frac;
        const uwShift = 10 * pixelScale;
        const uwDepth = Math.min(drawY + (TANK_BOTTOM_Y - 6) * pixelScale, hitWaterY + 56 * pixelScale);
        const uwGrad = ctx.createLinearGradient(wxLeft, hitWaterY, wxLeft + uwShift, uwDepth);
        uwGrad.addColorStop(0, `rgba(${rCol}, ${(aTop * 0.48).toFixed(3)})`);
        uwGrad.addColorStop(0.5, `rgba(175, 246, 236, ${(aTop * 0.24).toFixed(3)})`);
        uwGrad.addColorStop(1, `rgba(${rCol}, 0)`);
        ctx.fillStyle = uwGrad;
        ctx.beginPath();
        ctx.moveTo(wxLeft + wxW * 0.12, hitWaterY);
        ctx.lineTo(wxLeft + wxW * 0.86, hitWaterY);
        ctx.lineTo(wxLeft + wxW * 0.94 + uwShift, uwDepth);
        ctx.lineTo(wxLeft + wxW * 0.04 + uwShift, uwDepth);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * Renders clipped inner ultra-clear glass refraction, diagonal specular ribbons,
   * bevel depth rims, and waterline glass-contact capillary highlights.
   */
  private drawInnerGlassRefraction(
    ctx: CanvasRenderingContext2D,
    frameRect: TankViewportRect,
    waterScreenY: number,
    pixelScale: number,
    beamAlpha: number,
    showWaterContact: boolean
  ): void {
    const { x, y, w, h } = frameRect;

    // Ultra-soft feathered top-left studio glass sheen (zero hard-edged diagonal stripes)
    ctx.save();
    const sheenRad = Math.max(w * 0.42, h * 0.32);
    const cornerSheen = ctx.createRadialGradient(x + w * 0.06, y + h * 0.04, 2, x + w * 0.06, y + h * 0.04, sheenRad);
    cornerSheen.addColorStop(0, `rgba(232, 255, 248, ${(0.045 + beamAlpha * 0.03).toFixed(3)})`);
    cornerSheen.addColorStop(0.45, `rgba(220, 250, 244, ${(0.018 + beamAlpha * 0.012).toFixed(3)})`);
    cornerSheen.addColorStop(1, 'rgba(220, 250, 244, 0)');
    ctx.fillStyle = cornerSheen;
    ctx.fillRect(x, y, Math.min(w, sheenRad), Math.min(h, sheenRad));
    ctx.restore();

    // Feathered low-iron glass inner edge refraction (fades smoothly inward, no hard bars)
    const edgeFade = Math.max(4, Math.round(pixelScale * 2.8));
    const leftFade = ctx.createLinearGradient(x, y, x + edgeFade, y);
    leftFade.addColorStop(0, 'rgba(130, 232, 210, 0.13)');
    leftFade.addColorStop(1, 'rgba(130, 232, 210, 0)');
    ctx.fillStyle = leftFade;
    ctx.fillRect(x, y, edgeFade, h);

    const rightFade = ctx.createLinearGradient(x + w, y, x + w - edgeFade, y);
    rightFade.addColorStop(0, 'rgba(130, 232, 210, 0.13)');
    rightFade.addColorStop(1, 'rgba(130, 232, 210, 0)');
    ctx.fillStyle = rightFade;
    ctx.fillRect(x + w - edgeFade, y, edgeFade, h);

    const botFade = ctx.createLinearGradient(x, y + h, x, y + h - edgeFade);
    botFade.addColorStop(0, 'rgba(105, 205, 186, 0.11)');
    botFade.addColorStop(1, 'rgba(105, 205, 186, 0)');
    ctx.fillStyle = botFade;
    ctx.fillRect(x, y + h - edgeFade, w, edgeFade);

    // Delicate feathered waterline-to-glass capillary shimmer (zero hard edge rectangles)
    if (showWaterContact && waterScreenY > y + 8 && waterScreenY < y + h - 8) {
      const mY = Math.round(waterScreenY);
      const peakA = 0.14 + beamAlpha * 0.12;
      const lineGrad = ctx.createLinearGradient(x, mY, x + w, mY);
      lineGrad.addColorStop(0, `rgba(210, 252, 246, ${(peakA * 1.15).toFixed(3)})`);
      lineGrad.addColorStop(0.12, `rgba(182, 248, 238, ${(peakA * 0.55).toFixed(3)})`);
      lineGrad.addColorStop(0.5, `rgba(182, 248, 238, ${(peakA * 0.32).toFixed(3)})`);
      lineGrad.addColorStop(0.88, `rgba(182, 248, 238, ${(peakA * 0.55).toFixed(3)})`);
      lineGrad.addColorStop(1, `rgba(210, 252, 246, ${(peakA * 1.15).toFixed(3)})`);
      ctx.fillStyle = lineGrad;
      ctx.fillRect(x, mY, w, Math.max(1, Math.round(pixelScale * 0.45)));

      const glintR = Math.max(4, Math.round(pixelScale * 2.6));
      const drawCornerMeniscusGlint = (gx: number) => {
        const g = ctx.createRadialGradient(gx, mY, 0.5, gx, mY, glintR);
        g.addColorStop(0, `rgba(228, 255, 250, ${(peakA * 1.35).toFixed(3)})`);
        g.addColorStop(0.5, `rgba(196, 248, 242, ${(peakA * 0.45).toFixed(3)})`);
        g.addColorStop(1, 'rgba(196, 248, 242, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(gx, mY, glintR, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCornerMeniscusGlint(x + 1);
      drawCornerMeniscusGlint(x + w - 1);
    }

    ctx.strokeStyle = 'rgba(145, 238, 216, 0.24)';
    ctx.lineWidth = Math.max(1, pixelScale * 0.65);
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  /**
   * Renders the ADA rimless beveled glass outer border, miter highlights, lid/pendant lighting, and deep pedestal.
   */
  private drawAdaGlassBorderAndFixtures(
    ctx: CanvasRenderingContext2D,
    frameRect: TankViewportRect,
    canvasW: number,
    beamAlpha: number
  ): void {
    const scaleRatio = canvasW / this.cssW;
    const enc = this.world.recipe.enclosure;
    const lidOpenPct = this.genesisOverlay ? this.genesisOverlay.lidOpenPct : this.world.recipe.lidOpenPct;
    drawLaminatedTankVessel(ctx, {
      frameRect,
      scaleRatio,
      enclosure: enc,
      lidOpenPct,
      beamAlpha,
      showLidOverlay: Boolean(this.genesisOverlay?.showLid || enc === 'semi_closed'),
    });
  }

  private getExtraSprite(
    key: string,
    asset: typeof GLASS_FROG,
    variantId?: string
  ): HTMLCanvasElement | null {
    const cacheKey = variantId ? `${key}_${variantId}` : key;
    if (this.extraSprites[cacheKey] !== undefined) {
      return this.extraSprites[cacheKey];
    }
    const legend = variantId ? applyVariantLegend(asset.legend, variantId) : asset.legend;
    const canvas = renderPixelGridToCanvas(asset, legend);
    this.extraSprites[cacheKey] = canvas;
    return canvas;
  }

  /**
   * Renders Phase 4 rare visitors (glass frog, oto, amano), F2 variant aura,
   * planaria crisis worms, leaf litter, and tropical shower streaks.
   */
  private drawPhase4LifeAndWeather(
    ctx: CanvasRenderingContext2D,
    activeWaterY: number,
    t: number
  ): void {
    const p4 = this.phase4Overlay;
    if (!p4) return;

    if (p4.feedLeafLitter) {
      const leaf = this.getExtraSprite('leafLitter', LEAF_LITTER);
      if (leaf) ctx.drawImage(leaf, Math.round(this.eco.valleyTargetX - 8), Math.round(activeWaterY + 28));
    }

    if (p4.glassFrog.visible) {
      const gfSig = this.getSignaturePose('glass_frog');
      const hiGlass = renderHiDefFaunaCanvas(HID_FROG_GLASS);
      const gf = hiGlass || this.getExtraSprite('glassFrog', GLASS_FROG);
      const gx = Math.round(p4.glassFrog.x + gfSig.ox);
      const gy = Math.round(p4.glassFrog.y + gfSig.oy);
      // Soft translucent jade/crystal aura under the perched glass frog
      const auraGrad = ctx.createRadialGradient(gx + 8, gy + 5, 1, gx + 8, gy + 5, 10);
      auraGrad.addColorStop(0, 'rgba(165, 255, 195, 0.22)');
      auraGrad.addColorStop(1, 'rgba(165, 255, 195, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(gx + 8, gy + 5, 10, 0, Math.PI * 2);
      ctx.fill();
      if (gf) {
        ctx.save();
        ctx.globalAlpha = 0.88;
        ctx.drawImage(gf, gx, gy);
        ctx.restore();
      }
      // Dewdrop specular highlights on translucent back & golden eyes
      this.drawWetSpecular(ctx, gx + 4, gy + 3, 2, 0.65);
      if (this.eco.lightBlend > 1.25) {
        ctx.fillStyle = 'rgba(255, 246, 178, 0.72)';
        ctx.fillRect(gx + 4, gy + 1, 1, 1);
        ctx.fillRect(gx + 11, gy + 1, 1, 1);
      }
      if (this.eco.hasSpeciesHalo('glass_frog')) {
        this.drawBreathingHalo(ctx, gx + 8, gy + 5, t, '132, 245, 255');
      }
      // Soft radial translucent heartbeat pulse inside the glass venter
      const hb = Math.max(0, Math.sin(p4.glassFrog.heartbeatPhase * gfSig.heartPulseRate));
      if (hb > 0.12) {
        const pulseR = 2.6 + hb * 2.2;
        const hbGrad = ctx.createRadialGradient(gx + 8, gy + 5.5, 0.3, gx + 8, gy + 5.5, pulseR);
        hbGrad.addColorStop(0, `rgba(255, 110, 148, ${(0.52 + hb * 0.35).toFixed(2)})`);
        hbGrad.addColorStop(0.55, `rgba(255, 138, 172, ${(0.22 + hb * 0.18).toFixed(2)})`);
        hbGrad.addColorStop(1, 'rgba(255, 138, 172, 0)');
        ctx.fillStyle = hbGrad;
        ctx.beginPath();
        ctx.arc(gx + 8, gy + 5.5, pulseR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff6b8d';
        ctx.fillRect(gx + 7, gy + 5, 2, 1);
      }
      if (gfSig.action) {
        drawSignatureActionFx(ctx, gx + 8, gy + 9, gfSig.action, t);
      }
    }

    if (p4.unlockedMutations.indexOf('frog_starlight') !== -1) {
      const starCobalt = this.eco.frogs.find((fr) => fr.species === 'cobalt');
      if (starCobalt && Math.sin(t * 4.5 + starCobalt.x) > 0.25) {
        ctx.fillStyle = '#9cf8ff';
        ctx.fillRect(Math.round(starCobalt.x - 1), Math.round(starCobalt.y - 7), 1, 1);
        ctx.fillRect(Math.round(starCobalt.x + 2), Math.round(starCobalt.y - 8), 1, 1);
      }
    }

    if (p4.planariaLevel > 0.16) {
      const worm = this.getExtraSprite('planaria', PLANARIA_WORM);
      const wormCount = Math.min(8, Math.ceil(p4.planariaLevel * 8));
      for (let i = 0; i < wormCount; i++) {
        const wx = Math.round(70 + ((i * 68 + Math.sin(t * 0.9 + i) * 14) % (WORLD_W - 140)));
        const floor = Math.round(this.world.sandProfile[Math.max(0, Math.min(WORLD_W - 1, wx))]);
        const wy = Math.max(activeWaterY + 8, floor - 5);
        if (worm) {
          ctx.drawImage(worm, wx, wy);
        } else {
          ctx.fillStyle = '#f5f2eb';
          ctx.fillRect(wx, wy, 4, 1);
        }
      }
    }

    if ((p4.babyFrogletCount ?? 0) > 0 || p4.tadpoleCount > 0) {
      const frogletCanvas = renderRareCritterAsset(BABY_FROGLET);
      if (frogletCanvas) {
        const hopY = Math.sin(t * 3.2) > 0.6 ? -1 : 0;
        this.drawRareSpriteCanvas(
          ctx,
          frogletCanvas,
          this.eco.bromeliadPos.x + 12,
          this.eco.bromeliadPos.y + 1 + hopY,
          false
        );
      }
    }

    if (this.viewportMode === 'play' && p4.activeDrama) {
      const anchor = this.resolveDramaAnchor(p4.activeDrama.primarySpecies);
      if (anchor) {
        drawDramaEmoteBubble(ctx, anchor.x, anchor.y - 4, p4.activeDrama.emote, p4.activeDrama.elapsedSec);
      }
    }

    if (p4.activeHighlightId) {
      this.drawRareHighlightAtmosphere(ctx, t, activeWaterY, p4.activeHighlightId, p4.highlightProgress ?? 0.5);
    }
  }

  private drawRareHighlightAtmosphere(
    ctx: CanvasRenderingContext2D,
    t: number,
    activeWaterY: number,
    id: RareHighlightId,
    progress: number
  ): void {
    const fadeIn = Math.min(1, Math.max(0, progress / 0.1));
    const fadeOut = Math.min(1, Math.max(0, (1 - progress) / 0.12));
    const env = Math.max(0.18, Math.min(fadeIn, fadeOut));
    ctx.save();

    if (id === 'oxygen_pearling_chorus') {
      // Shimmering underwater sunbeams + pearl-bubble symphony rising from stem crowns
      for (let i = 0; i < 4; i++) {
        const bx = 95 + i * 145 + Math.sin(t * 0.55 + i * 1.3) * 18;
        const grad = ctx.createLinearGradient(bx, activeWaterY - 6, bx + 26, TANK_BOTTOM_Y - 12);
        const alpha = (0.1 + 0.05 * Math.sin(t * 1.4 + i)) * env;
        grad.addColorStop(0, `rgba(182, 255, 240, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.6, `rgba(130, 240, 226, ${(alpha * 0.45).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(130, 240, 226, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(bx - 12, activeWaterY - 4);
        ctx.lineTo(bx + 14, activeWaterY - 4);
        ctx.lineTo(bx + 42, TANK_BOTTOM_Y - 10);
        ctx.lineTo(bx + 4, TANK_BOTTOM_Y - 10);
        ctx.closePath();
        ctx.fill();
      }
      const stems = this.eco.stems;
      for (let i = 0; i < stems.length; i++) {
        const st = stems[i];
        const crownY = Math.max(activeWaterY + 12, st.baseY - st.segments * st.segLen);
        const span = Math.max(18, crownY - activeWaterY);
        for (let b = 0; b < 3; b++) {
          const cycle = (t * 0.52 + i * 0.27 + b * 0.33) % 1;
          const by = crownY - cycle * span;
          const bx = st.x + Math.sin(t * 3.6 + i + b * 2.1) * 3.2;
          const r = b === 0 ? 1.7 : 1.1;
          const ba = (1 - Math.abs(cycle - 0.5) * 1.4) * 0.85 * env;
          if (ba <= 0.05) continue;
          ctx.fillStyle = `rgba(218, 255, 250, ${ba.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(bx, by, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255, 255, 255, ${(ba * 0.9).toFixed(2)})`;
          ctx.fillRect(Math.round(bx - 0.6), Math.round(by - 0.6), 1, 1);
          if (cycle > 0.92) {
            const rr = 2 + (cycle - 0.92) * 55;
            ctx.strokeStyle = `rgba(210, 255, 248, ${((1 - cycle) * 4.5 * env).toFixed(2)})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.ellipse(bx, activeWaterY + 1, rr, rr * 0.32, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    } else if (id === 'moonlight_spore_bloom') {
      // Drifting bioluminescent emerald-cyan spore veil + pulsing mushroom aura halos
      const veil = ctx.createLinearGradient(0, 40, 0, activeWaterY);
      veil.addColorStop(0, `rgba(74, 240, 212, ${(0.04 * env).toFixed(3)})`);
      veil.addColorStop(0.6, `rgba(98, 255, 206, ${(0.11 * env).toFixed(3)})`);
      veil.addColorStop(1, 'rgba(98, 255, 206, 0)');
      ctx.fillStyle = veil;
      ctx.fillRect(16, 36, WORLD_W - 32, activeWaterY - 36);

      for (let i = 0; i < 24; i++) {
        const seed = i * 37.3;
        const cycle = (t * 0.075 + (i % 7) * 0.14 + i * 0.03) % 1;
        const sx = 34 + ((seed * 19.7 + Math.sin(t * 0.9 + i) * 18) % (WORLD_W - 68));
        const sy = activeWaterY - 8 - cycle * (activeWaterY - 46);
        const pulse = 0.55 + 0.45 * Math.sin(t * 3.4 + i * 1.7);
        const r = 2.6 + (i % 3) * 1.1;
        const a = pulse * (1 - Math.abs(cycle - 0.5) * 1.5) * 0.7 * env;
        if (a <= 0.04) continue;
        const sg = ctx.createRadialGradient(sx, sy, 0.2, sx, sy, r * 2.2);
        sg.addColorStop(0, `rgba(218, 255, 245, ${(a * 1.1).toFixed(2)})`);
        sg.addColorStop(0.45, `rgba(104, 252, 208, ${(a * 0.55).toFixed(2)})`);
        sg.addColorStop(1, 'rgba(104, 252, 208, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < this.eco.mushroomClusters.length; i++) {
        const mc = this.eco.mushroomClusters[i];
        const ringR = 5 + ((t * 5 + i * 3.7) % 14);
        const ringA = Math.max(0, (1 - (ringR - 5) / 14) * 0.42 * env);
        ctx.strokeStyle = `rgba(130, 255, 224, ${ringA.toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(mc.x, mc.y - 3, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (id === 'shrimp_berried_parade') {
      // Warm golden-amber caustic shimmer over substrate + delicate pearl-gold aura around berried shrimp
      const warmBand = ctx.createLinearGradient(0, activeWaterY + 10, 0, TANK_BOTTOM_Y);
      warmBand.addColorStop(0, 'rgba(255, 218, 128, 0)');
      warmBand.addColorStop(0.65, `rgba(255, 214, 118, ${(0.08 * env).toFixed(3)})`);
      warmBand.addColorStop(1, `rgba(255, 194, 92, ${(0.12 * env).toFixed(3)})`);
      ctx.fillStyle = warmBand;
      ctx.fillRect(18, activeWaterY + 10, WORLD_W - 36, TANK_BOTTOM_Y - activeWaterY - 12);

      for (let i = 0; i < this.eco.shrimps.length; i++) {
        const sh = this.eco.shrimps[i];
        if (!sh.berried && i > 1) continue;
        const pulse = 0.65 + 0.35 * Math.sin(t * 4.2 + i * 1.9);
        const auraR = sh.berried ? 10 : 7;
        const ag = ctx.createRadialGradient(sh.x, sh.y - 3, 1, sh.x, sh.y - 3, auraR);
        ag.addColorStop(0, `rgba(255, 234, 150, ${(0.34 * pulse * env).toFixed(2)})`);
        ag.addColorStop(0.6, `rgba(255, 198, 92, ${(0.14 * pulse * env).toFixed(2)})`);
        ag.addColorStop(1, 'rgba(255, 198, 92, 0)');
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.arc(sh.x, sh.y - 3, auraR, 0, Math.PI * 2);
        ctx.fill();
        if (sh.berried) {
          for (let k = 0; k < 2; k++) {
            const ang = t * 2.6 + i * 1.4 + k * Math.PI;
            const gx = sh.x + Math.cos(ang) * 6.5;
            const gy = sh.y - 4 + Math.sin(ang) * 3.2;
            ctx.fillStyle = `rgba(255, 244, 184, ${(0.82 * env).toFixed(2)})`;
            ctx.fillRect(Math.round(gx), Math.round(gy), 1, 1);
          }
        }
      }
    } else if (id === 'dart_frog_rain_serenade') {
      // Fine slanted silver-blue rainforest rain mist + concentric acoustic chorus rings around frogs
      ctx.strokeStyle = `rgba(186, 232, 255, ${(0.24 * env).toFixed(2)})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let i = 0; i < 22; i++) {
        const cycle = (t * 0.95 + i * 0.17) % 1;
        const rx = 24 + ((i * 31 + Math.floor(t * 2 + i) * 13) % (WORLD_W - 48));
        const ry = 26 + cycle * (activeWaterY - 24);
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 2.5, ry + 7);
      }
      ctx.stroke();

      for (let i = 0; i < this.eco.frogs.length; i++) {
        const f = this.eco.frogs[i];
        const phase = (t * 0.72 + i * 0.42) % 1;
        for (let rIdx = 0; rIdx < 2; rIdx++) {
          const p = (phase + rIdx * 0.36) % 1;
          const rad = 5 + p * 22;
          const ra = Math.max(0, (1 - p) * 0.56 * env);
          if (ra <= 0.04) continue;
          ctx.strokeStyle =
            f.species === 'golden'
              ? `rgba(255, 232, 138, ${ra.toFixed(2)})`
              : `rgba(148, 240, 255, ${ra.toFixed(2)})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(f.x, f.y - 5, rad, -Math.PI * 0.85, -Math.PI * 0.15);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  public setInspectFocus(x: number, y: number): void {
    this.inspectFocus = { x, y, until: this.eco.elapsed + 3.2 };
  }

  public clearInspectFocus(): void {
    this.inspectFocus = null;
  }

  private drawBreathingHalo(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    t: number,
    rgb: string
  ): void {
    if (this.viewportMode === 'showcase') return;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.6);
    const rx = Math.round(cx);
    const ry = Math.round(cy);
    const rad = 8.5 + pulse * 2.5;
    ctx.save();
    ctx.strokeStyle = `rgba(${rgb}, ${(0.28 + pulse * 0.44).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 232, 148, ${(0.18 + pulse * 0.25).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(rx, ry, rad + 2.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawAmphibiousCrittersLayer(
    ctx: CanvasRenderingContext2D,
    t: number,
    layer: 'back_air' | 'back_water' | 'front',
    activeWaterY: number
  ): void {
    const critters = this.eco.amphibiousCritters.slice().sort((a, b) => a.y - b.y);
    const trackActive = Boolean(this.macroTrack && t <= this.macroTrack.until);
    const trackedKey = trackActive && this.macroTrack ? this.macroTrack.speciesId.toLowerCase() : '';
    const drawnPositions: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < critters.length; i++) {
      const c = critters[i];
      const sig = this.getSignaturePose(c.species);
      const isBehindRock = c.depthLayer === 'back';
      const isUnderwater = c.y > activeWaterY;
      if (layer === 'back_air' && (!isBehindRock || isUnderwater)) continue;
      if (layer === 'back_water' && (!isBehindRock || !isUnderwater)) continue;
      if (layer === 'front' && isBehindRock) continue;
      const isNewtSwim = c.species === 'fire_newt' && (c.state === 'swim' || c.state === 'dive_in');
      const altFrame = Math.sin(t * 5.2 + c.phase) > 0;
      const crabWaving = c.species === 'vampire_crab' && ((c.state === 'claw_wave' && altFrame) || sig.forceWaveFrame);
      const gobyHopping = c.species === 'stiphodon_goby' && (c.state === 'hop' || sig.forceHopFrame);
      const asset =
        c.species === 'vampire_crab'
          ? crabWaving
            ? VAMPIRE_CRAB_WAVE
            : c.state === 'shore_patrol' && altFrame
              ? VAMPIRE_CRAB_STEP
              : VAMPIRE_CRAB
          : c.species === 'fire_newt'
            ? isNewtSwim
              ? altFrame
                ? FIRE_NEWT_SWIM_B
                : FIRE_NEWT_SWIM
              : c.state === 'bask'
                ? FIRE_NEWT_BASK
                : FIRE_NEWT_LAND
            : gobyHopping
              ? STIPHODON_GOBY_HOP
              : STIPHODON_GOBY;
      const key =
        c.species === 'vampire_crab'
          ? crabWaving
            ? 'crab_wave'
            : c.state === 'shore_patrol' && altFrame
              ? 'crab_step'
              : 'vampire_crab'
          : c.species === 'fire_newt'
            ? isNewtSwim
              ? altFrame
                ? 'newt_swim_b'
                : 'newt_swim'
              : c.state === 'bask'
                ? 'newt_bask'
                : 'newt_land'
            : gobyHopping
              ? 'goby_hop'
              : 'stiphodon_goby';
      const hiAsset =
        c.species === 'vampire_crab'
          ? crabWaving
            ? HID_CRAB_WAVE
            : HID_CRAB_IDLE
          : c.species === 'fire_newt'
            ? isNewtSwim
              ? HID_NEWT_SWIM
              : HID_NEWT_LAND
            : gobyHopping
              ? HID_GOBY_HOP
              : HID_GOBY_REST;
      const hiSprite = renderHiDefFaunaCanvas(hiAsset);
      const bobY =
        c.species === 'vampire_crab' && c.state === 'claw_wave' && this.viewportMode !== 'showcase'
          ? Math.round(Math.sin(t * 4.5 + c.phase) * 0.6)
          : 0;
      const baseX = Math.round(c.x);
      const baseY = Math.round(c.y + bobY);
      const dx = baseX + sig.ox;
      const dy = baseY + sig.oy;
      const isHero = trackedKey.length > 0 && (c.species.indexOf(trackedKey) !== -1 || trackedKey.indexOf(c.species) !== -1);
      let overlapsBehind = false;
      for (let dIdx = 0; dIdx < drawnPositions.length; dIdx++) {
        const dp = drawnPositions[dIdx];
        if ((baseX - dp.x) * (baseX - dp.x) + (baseY - dp.y) * (baseY - dp.y) < 360) {
          overlapsBehind = true;
          break;
        }
      }
      drawnPositions.push({ x: baseX, y: baseY });

      const cGen = c.gen ?? 0;
      const cJuvScale = c.juvenileProgress !== undefined && c.juvenileProgress < 1 ? 0.72 + 0.28 * c.juvenileProgress : 1;
      const gobyCourtship = c.species === 'stiphodon_goby' && this.eco.breedingPrecursors.some((p) => p.species === 'stiphodon_goby');

      ctx.save();
      const totalScale = (layer !== 'front' ? 0.95 : 1) * cJuvScale;
      if (layer !== 'front') {
        ctx.globalAlpha = trackActive && !isHero ? 0.78 : 0.96;
      } else if (trackActive && !isHero) {
        ctx.globalAlpha = 0.82;
      }
      if (totalScale < 0.999) {
        ctx.translate(dx, dy);
        ctx.scale(totalScale, totalScale);
        ctx.translate(-dx, -dy);
      }
      if (!isUnderwater) {
        if (overlapsBehind) {
          ctx.fillStyle = 'rgba(4, 12, 14, 0.36)';
          ctx.beginPath();
          ctx.ellipse(dx, dy - 1, c.species === 'fire_newt' ? 9 : 7, 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        this.drawContactShadow(ctx, baseX, baseY + 1, c.species === 'fire_newt' ? 8 : 6);
      }
      if (hiSprite) {
        this.drawRareSpriteCanvas(ctx, hiSprite, dx, dy + 2, c.facing === 1);
      } else {
        const sprite = this.getExtraSprite(key, asset);
        if (sprite) {
          ctx.save();
          ctx.translate(dx, dy - Math.floor(sprite.height * 0.5));
          if (c.facing === -1) ctx.scale(-1, 1);
          ctx.drawImage(sprite, -Math.floor(sprite.width * 0.5), 0);
          ctx.restore();
        }
      }
      this.drawWetSpecular(ctx, dx, dy - (c.species === 'fire_newt' ? 4 : 5), 2, isUnderwater ? 0.6 : 0.85);
      if (c.species === 'vampire_crab') {
        if (c.state === 'shore_patrol') {
          const stepTick = Math.floor(t * 8 + c.phase) % 2;
          ctx.fillStyle = 'rgba(132, 74, 152, 0.72)';
          ctx.fillRect(dx - 3 + stepTick, dy, 1, 1);
          ctx.fillRect(dx + 2 - stepTick, dy, 1, 1);
        }
        if (crabWaving) {
          ctx.fillStyle = 'rgba(255, 224, 150, 0.78)';
          ctx.fillRect(dx + c.facing * 4, dy - 6, 1, 1);
        }
        // F1/F2/F3 lineage accent: brighter violet-gold claw tips & carapace luster
        if (cGen >= 1) {
          const pulse = 0.62 + 0.28 * Math.sin(t * 3.2 + c.phase);
          ctx.fillStyle = `rgba(255, 214, 118, ${Math.min(0.95, pulse * (0.65 + cGen * 0.12)).toFixed(2)})`;
          ctx.fillRect(dx + c.facing * 4, dy - 5, 2, 1);
          ctx.fillStyle = `rgba(216, 152, 255, ${(0.45 + cGen * 0.14).toFixed(2)})`;
          ctx.fillRect(dx - 1, dy - 5, 3, 1);
        }
      } else if (c.species === 'fire_newt') {
        if (isNewtSwim) {
          const wag = Math.round(Math.sin(t * 9.5 + c.phase));
          const tailX = dx - c.facing * 7;
          ctx.fillStyle = 'rgba(42, 46, 56, 0.82)';
          ctx.fillRect(tailX, dy - 1 + wag, 2, 1);
          ctx.fillStyle = 'rgba(235, 92, 54, 0.78)';
          ctx.fillRect(tailX - c.facing * 2, dy - 1 - wag, 1, 1);
        }
        // F1/F2/F3 lineage accent: richer vermilion-amber belly & dorsal ridge glow
        if (cGen >= 1) {
          ctx.fillStyle = `rgba(255, 118, 62, ${(0.55 + cGen * 0.13).toFixed(2)})`;
          ctx.fillRect(dx - 2, dy - 1, 4, 1);
          ctx.fillStyle = `rgba(255, 206, 122, ${(0.42 + cGen * 0.12).toFixed(2)})`;
          ctx.fillRect(dx + c.facing * 1, dy - 3, 2, 1);
        }
      } else if (c.species === 'stiphodon_goby') {
        // F1/F2/F3 lineage & courtship accent: iridescent neon-blue metallic dorsal & flank sheen
        if (cGen >= 1 || gobyCourtship) {
          const sheenWave = 0.55 + 0.45 * Math.sin(t * (gobyCourtship ? 7.5 : 4.2) + c.phase);
          const boost = gobyCourtship ? 0.92 : Math.min(0.88, 0.42 + cGen * 0.16);
          ctx.fillStyle = `rgba(62, 234, 255, ${(sheenWave * boost).toFixed(2)})`;
          ctx.fillRect(dx - 2, dy - 4, 4, 1);
          ctx.fillStyle = `rgba(98, 178, 255, ${(sheenWave * boost * 0.92).toFixed(2)})`;
          ctx.fillRect(dx - c.facing * 2, dy - 2, 4, 1);
          if (cGen >= 2 || gobyCourtship) {
            ctx.fillStyle = `rgba(196, 252, 255, ${(sheenWave * 0.78).toFixed(2)})`;
            ctx.fillRect(dx + c.facing * 1, dy - 5, 2, 1);
          }
        } else if (Math.sin(t * 4.5 + c.phase) > 0.35) {
          ctx.fillStyle = 'rgba(136, 232, 245, 0.55)';
          ctx.fillRect(dx - c.facing * 1, dy - 1, 1, 1);
        }
      }
      if (isUnderwater) {
        this.drawAnimalCausticGlint(ctx, dx, dy - 2, activeWaterY, t, c.phase);
      }
      ctx.restore();
      if (sig.action) {
        drawSignatureActionFx(ctx, dx, dy, sig.action, t);
      }
      if (c.hasBreathingHalo || this.eco.hasSpeciesHalo(c.species)) {
        this.drawBreathingHalo(ctx, dx, dy - 1, t, '118, 252, 232');
      }
    }

    if (layer !== 'front') return;
    this.drawBackwallLifeAndDroplets(ctx, t, activeWaterY);
    this.drawBreedingPrecursors(ctx, t, activeWaterY);

    if (this.eco.hasSpeciesHalo('cherry_shrimp') && this.eco.shrimps.length > 0) {
      const s0 = this.eco.shrimps[0];
      this.drawBreathingHalo(ctx, s0.x, s0.y - 2, t, '255, 224, 120');
    }

    const liveFocus =
      this.macroTrack && t <= this.macroTrack.until
        ? this.resolveTrackTarget(this.macroTrack.speciesId)
        : this.inspectFocus && t <= this.inspectFocus.until
          ? this.inspectFocus
          : null;
    if (liveFocus) {
      const fx = Math.round(liveFocus.x);
      const fy = Math.round(liveFocus.y);
      const pulse = 0.6 + 0.4 * Math.sin(t * 6);
      const r = this.macroTrack && t <= this.macroTrack.until ? 11 : 10;
      ctx.save();
      ctx.strokeStyle = `rgba(130, 250, 228, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 1;
      // 4 crisp corner brackets around inspected/tracked subject
      const arm = 4;
      ctx.beginPath();
      ctx.moveTo(fx - r, fy - r + arm); ctx.lineTo(fx - r, fy - r); ctx.lineTo(fx - r + arm, fy - r);
      ctx.moveTo(fx + r - arm, fy - r); ctx.lineTo(fx + r, fy - r); ctx.lineTo(fx + r, fy - r + arm);
      ctx.moveTo(fx - r, fy + r - arm); ctx.lineTo(fx - r, fy + r); ctx.lineTo(fx - r + arm, fy + r);
      ctx.moveTo(fx + r - arm, fy + r); ctx.lineTo(fx + r, fy + r); ctx.lineTo(fx + r, fy + r - arm);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Renders backwall post-mist seepage, tapped moss droplets, Neon Day Geckos, and Candy Tree Snails. */
  private drawBackwallLifeAndDroplets(ctx: CanvasRenderingContext2D, t: number, activeWaterY: number): void {
    // 1. Post-mist seepage streaks trickling down the mossy backwall
    if (this.eco.backwallSeepage.length > 0) {
      ctx.save();
      for (let i = 0; i < this.eco.backwallSeepage.length; i++) {
        const sp = this.eco.backwallSeepage[i];
        const fadeIn = Math.min(1, sp.age / 1.4);
        const fadeOut = Math.min(1, Math.max(0, (sp.life - sp.age) / 3.0));
        const alpha = 0.34 * fadeIn * fadeOut;
        if (alpha <= 0.02) continue;
        ctx.strokeStyle = `rgba(186, 242, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        const steps = 6;
        for (let k = 0; k <= steps; k++) {
          const frac = k / steps;
          const sy = sp.topY + (sp.bottomY - sp.topY) * frac;
          const sx = sp.x + Math.sin(frac * 4.5 + sp.phase + t * 0.8) * 1.6;
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        // Moving glistening bead sliding down the thread
        const beadFrac = ((t * 0.42 + sp.phase) % 1 + 1) % 1;
        const bx = sp.x + Math.sin(beadFrac * 4.5 + sp.phase + t * 0.8) * 1.6;
        const by = sp.topY + (sp.bottomY - sp.topY) * beadFrac;
        ctx.fillStyle = `rgba(225, 252, 255, ${(alpha * 1.9).toFixed(3)})`;
        ctx.fillRect(Math.round(bx), Math.round(by), 1.5, 2);
      }
      ctx.restore();
    }

    // 2. Falling glistening water droplets from tapped moist moss / fern
    if (this.eco.mossDroplets.length > 0) {
      ctx.save();
      for (let i = 0; i < this.eco.mossDroplets.length; i++) {
        const d = this.eco.mossDroplets[i];
        const dx = Math.round(d.x);
        const dy = Math.round(d.y);
        if (dy > activeWaterY) continue;
        ctx.fillStyle = 'rgba(176, 238, 255, 0.88)';
        ctx.beginPath();
        ctx.ellipse(dx, dy, d.radius * 0.75, d.radius * 1.18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillRect(dx - 0.5, dy - 1, 1, 1);
      }
      ctx.restore();
    }

    // 3. Rain-forest Candy Tree Snails (雨林糖果树蜗)
    for (let i = 0; i < this.eco.treeSnails.length; i++) {
      const ts = this.eco.treeSnails[i];
      const gen = ts.gen ?? 0;
      const juv = ts.juvenileProgress ?? 1;
      const scale = 0.72 + 0.28 * juv;
      const sx = Math.round(ts.x);
      const sy = Math.round(ts.y);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(ts.facing * scale, scale);
      // Tight grounded contact ambient-occlusion right under the foot (no floating gap)
      ctx.fillStyle = 'rgba(6, 15, 10, 0.44)';
      ctx.beginPath();
      ctx.ellipse(0, 0.2, ts.tucked ? 3.5 : 4.8, 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!ts.tucked) {
        // Cream-peach soft foot hugging surface at y = 0 + delicate eye stalks
        ctx.fillStyle = '#f2dec8';
        ctx.fillRect(-3.8, -1.6, 8.2, 1.8);
        ctx.fillStyle = '#e4c8ae';
        ctx.fillRect(3.4, -3.5, 1, 2.2);
        ctx.fillRect(4.6, -3.1, 1, 1.9);
        ctx.fillStyle = '#2b1e1a';
        ctx.fillRect(3.5, -3.9, 0.9, 0.9);
        ctx.fillRect(4.7, -3.5, 0.9, 0.9);
      }
      // Candy-striped pastel rose & cream spiral shell resting directly on the foot/ledge
      ctx.fillStyle = gen >= 1 ? '#f9d7e6' : '#f4c7d8';
      ctx.beginPath();
      ctx.arc(-0.8, -3.1, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff5ea';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(-0.8, -3.1, 2.1, 0.2, Math.PI * 1.55);
      ctx.stroke();
      ctx.fillStyle = gen >= 2 ? '#ffe6a8' : '#d882a6';
      ctx.fillRect(-1.5, -3.7, 1.5, 1.4);
      if (gen >= 1) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fillRect(-2.4, -5.0, 1.2, 1.2);
      }
      ctx.restore();
      if (this.eco.hasSpeciesHalo('tree_snail')) {
        this.drawBreathingHalo(ctx, sx, sy - 3, t, '255, 198, 224');
      }
    }

    // 4. Neon Blue-Tailed Day Geckos (霓虹蓝尾日行守宫)
    for (let i = 0; i < this.eco.dayGeckos.length; i++) {
      const g = this.eco.dayGeckos[i];
      const gen = g.gen ?? 0;
      const juv = g.juvenileProgress ?? 1;
      const scale = 0.74 + 0.26 * juv;
      const gx = Math.round(g.x);
      const gy = Math.round(g.y);
      const wiggle = g.state === 'climb' || g.state === 'hunt' ? Math.sin(g.phase * 4.5) * 0.14 : 0;
      const drawAngle = g.state === 'sleep' ? -0.35 : g.angle + wiggle;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(drawAngle);
      ctx.scale(scale, scale);

      // Soft wall contact shadow
      ctx.fillStyle = 'rgba(6, 16, 12, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 1.8, 8.5, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Electric neon-blue tail (slightly paler on juvenile, brighter cyan-gold flecks on F1+)
      const tailWave = g.state === 'sleep' ? 0.5 : Math.sin(g.phase * 2.2) * 1.4;
      ctx.strokeStyle = juv < 0.7 ? '#64c8f2' : '#26d8ff';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.quadraticCurveTo(-8.5, tailWave, -12.5, -tailWave * 0.6);
      ctx.stroke();
      ctx.strokeStyle = '#9cf4ff';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-5, -0.3);
      ctx.quadraticCurveTo(-8.5, tailWave - 0.3, -11.5, -tailWave * 0.5);
      ctx.stroke();

      // Four tiny clinging emerald legs
      ctx.strokeStyle = '#38c768';
      ctx.lineWidth = 1.2;
      const legStride = g.state === 'climb' || g.state === 'hunt' ? Math.sin(g.phase * 5) * 1.2 : 0;
      ctx.beginPath();
      ctx.moveTo(2.5, -1.5); ctx.lineTo(4.2 + legStride, -4.2);
      ctx.moveTo(2.5, 1.5); ctx.lineTo(4.2 - legStride, 4.2);
      ctx.moveTo(-2.5, -1.5); ctx.lineTo(-4.0 - legStride, -4.0);
      ctx.moveTo(-2.5, 1.5); ctx.lineTo(-4.0 + legStride, 4.0);
      ctx.stroke();

      // Vibrant emerald-green slender torso
      ctx.fillStyle = '#36d66c';
      ctx.beginPath();
      ctx.ellipse(0.5, 0, 5.2, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      // Dorsal stripe / F1+ golden-teal flecks
      ctx.fillStyle = gen >= 1 ? '#ffe478' : '#8ef7a2';
      ctx.fillRect(-1.5, -0.7, 4.2, 1.1);
      if (gen >= 1) {
        ctx.fillStyle = '#74f4ff';
        ctx.fillRect(-2.5, -0.5, 1, 1);
        ctx.fillRect(1.5, -0.5, 1, 1);
      }

      // Expressive tilted head + dark glossy eyes
      ctx.save();
      ctx.translate(5.2, 0);
      ctx.rotate(g.headTilt);
      ctx.fillStyle = '#4be67e';
      ctx.beginPath();
      ctx.ellipse(1.6, 0, 2.8, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();
      if (g.state === 'sleep') {
        ctx.fillStyle = '#1b5e38';
        ctx.fillRect(1.6, -1.3, 1.4, 0.5);
        ctx.fillRect(1.6, 0.8, 1.4, 0.5);
      } else {
        ctx.fillStyle = '#101816';
        ctx.fillRect(1.8, -1.4, 1.1, 1.1);
        ctx.fillRect(1.8, 0.4, 1.1, 1.1);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(2.1, -1.3, 0.5, 0.5);
        ctx.fillRect(2.1, 0.5, 0.5, 0.5);
      }
      ctx.restore();
      ctx.restore();

      if (this.eco.hasSpeciesHalo('day_gecko')) {
        this.drawBreathingHalo(ctx, gx, gy - 1, t, '98, 246, 212');
      }
    }
  }

  /** Renders subtle ecological breeding precursors (egg clutches, amber stone eggs, silvery egg mist, brooding glow). */
  private drawBreedingPrecursors(ctx: CanvasRenderingContext2D, t: number, activeWaterY: number): void {
    const precursors = this.eco.breedingPrecursors;
    if (!precursors || precursors.length === 0) return;
    ctx.save();
    for (let i = 0; i < precursors.length; i++) {
      const p = precursors[i];
      const px = Math.round(p.x);
      const py = Math.round(p.y);
      const pulse = 0.55 + 0.45 * Math.sin(t * 3.4 + i * 1.7);
      if (p.species === 'mystery_snail') {
        // Pink-white egg clutch above waterline
        const ey = Math.min(Math.round(activeWaterY) - 6, py);
        ctx.fillStyle = 'rgba(226, 173, 164, 0.86)';
        ctx.fillRect(px - 2, ey - 2, 5, 4);
        ctx.fillStyle = 'rgba(247, 217, 212, 0.94)';
        ctx.fillRect(px - 2, ey - 2, 2, 2);
        ctx.fillRect(px + 1, ey - 1, 2, 2);
        ctx.fillStyle = `rgba(255, 245, 240, ${(0.65 + pulse * 0.3).toFixed(2)})`;
        ctx.fillRect(px - 1, ey - 2, 1, 1);
        ctx.fillRect(px + 1, ey, 1, 1);
      } else if (p.species === 'glow_limpet') {
        // Soft aqua-glowing translucent egg dots underwater
        ctx.fillStyle = `rgba(116, 250, 232, ${(0.35 + pulse * 0.45).toFixed(2)})`;
        ctx.fillRect(px - 2, py, 1, 1);
        ctx.fillRect(px + 1, py - 1, 1, 1);
        ctx.fillRect(px + 2, py + 1, 1, 1);
      } else if (p.species === 'stiphodon_goby') {
        // Amber stone-crevice egg cluster + subtle blue courtship glint
        ctx.fillStyle = `rgba(255, 198, 108, ${(0.55 + pulse * 0.35).toFixed(2)})`;
        ctx.fillRect(px - 2, py, 2, 1);
        ctx.fillRect(px + 1, py - 1, 2, 1);
        ctx.fillStyle = `rgba(82, 232, 255, ${(0.28 + pulse * 0.35).toFixed(2)})`;
        ctx.fillRect(px, py - 2, 1, 1);
      } else if (p.species === 'tetra') {
        // Fine drifting silvery-white egg mist near dense aquatic stems
        for (let k = 0; k < 5; k++) {
          const ox = Math.round(Math.sin(t * 1.8 + k * 1.9) * 5);
          const oy = Math.round(Math.cos(t * 1.5 + k * 2.1) * 4);
          ctx.fillStyle = `rgba(220, 248, 255, ${(0.28 + pulse * 0.34).toFixed(2)})`;
          ctx.fillRect(px + ox, py + oy, 1, 1);
        }
      } else if (p.species === 'vampire_crab') {
        // Warm soft brooding glow beside the mossy shoreline
        const g = ctx.createRadialGradient(px, py, 1, px, py, 8);
        g.addColorStop(0, `rgba(255, 208, 128, ${(0.24 + pulse * 0.16).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 208, 128, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.species === 'fire_newt') {
        // Translucent dewdrop eggs tucked on stem leaf tips
        ctx.fillStyle = `rgba(218, 255, 236, ${(0.55 + pulse * 0.35).toFixed(2)})`;
        ctx.fillRect(px - 1, py - 1, 2, 2);
      } else if (p.species === 'day_gecko') {
        // 2 tiny white calcareous eggs tucked in high backwall crevice / bromeliad axil
        ctx.fillStyle = 'rgba(232, 238, 234, 0.92)';
        ctx.fillRect(px - 2, py - 1, 2, 2);
        ctx.fillRect(px + 1, py - 1, 2, 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.65 + pulse * 0.3).toFixed(2)})`;
        ctx.fillRect(px - 2, py - 1, 1, 1);
        ctx.fillRect(px + 1, py - 1, 1, 1);
      } else if (p.species === 'tree_snail') {
        // Tiny translucent pearl micro-egg cluster tucked in moist backwall moss
        ctx.fillStyle = `rgba(255, 224, 236, ${(0.5 + pulse * 0.38).toFixed(2)})`;
        ctx.fillRect(px - 2, py, 1, 1);
        ctx.fillRect(px, py - 1, 1, 1);
        ctx.fillRect(px + 2, py, 1, 1);
        ctx.fillRect(px + 1, py + 1, 1, 1);
        ctx.fillRect(px + 2, py + 1, 2, 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fillRect(px - 1, py - 1, 1, 1);
      }
    }
    ctx.restore();
  }

  public setPhase4Overlay(overlay: Phase4VisualOverlay | null): void {
    this.phase4Overlay = overlay;
  }

  public setEcoLens(mode: EcoLensMode, snapshot?: EcoLensSnapshot | null): void {
    this.ecoLensMode = mode;
    if (snapshot !== undefined) {
      this.ecoLensSnapshot = snapshot;
    }
  }

  public render(): void {
    this.renderPixelWorld();
    let effZoom = this.zoom;
    let effCamX = this.camX;
    let effCamY = this.camY;
    if (
      this.viewportMode === 'play' &&
      this.activeCutscene &&
      this.activeCutscene.cameraWeight > 0.005
    ) {
      const cw = this.activeCutscene.cameraWeight;
      effZoom = Math.min(2.4, this.zoom + this.activeCutscene.zoomBoost * cw);
      if (this.activeCutscene.zoomBoost > 0) {
        const focus = this.resolveCutsceneFocus(this.activeCutscene);
        effCamX = this.camX + (focus.x - this.camX) * cw * 0.65;
        effCamY = this.camY + (focus.y - this.camY) * cw * 0.5;
        const effBaseScale = this.getHeightFitScale() * effZoom;
        const halfVisW = (this.tankRect.w * 0.5) / Math.max(0.01, effBaseScale);
        const halfVisH = (this.tankRect.h * 0.5) / Math.max(0.01, effBaseScale);
        if (halfVisW * 2 >= WORLD_W) {
          effCamX = WORLD_W * 0.5;
        } else {
          effCamX = Math.max(halfVisW, Math.min(WORLD_W - halfVisW, effCamX));
        }
        if (halfVisH * 2 >= WORLD_H) {
          effCamY = WORLD_H * 0.5;
        } else {
          effCamY = Math.max(halfVisH, Math.min(WORLD_H - halfVisH, effCamY));
        }
      }
    }
    const scale = this.getHeightFitScale() * effZoom * this.dpr;
    const scaledRect: TankViewportRect = {
      x: Math.round(this.tankRect.x * this.dpr),
      y: Math.round(this.tankRect.y * this.dpr),
      w: Math.round(this.tankRect.w * this.dpr),
      h: Math.round(this.tankRect.h * this.dpr),
    };
    this.compositeLightingAndTank(
      this.screenCtx,
      this.screenCanvas.width,
      this.screenCanvas.height,
      scaledRect,
      scale,
      effCamX,
      effCamY,
      true,
      Math.round(this.overviewDockShiftY * this.dpr)
    );
  }

  /**
   * Exports styled tank imagery across Polaroid Panorama, Current Macro, 4:5 Field Card, and 9:16 Wallpaper.
   */
  public exportPostcard(mode: PostcardFormat = 'panorama', meta: PostcardMeta = {}): string {
    this.isExportingPostcard = true;
    try {
      return this.renderPostcardImage(mode, meta);
    } finally {
      this.isExportingPostcard = false;
    }
  }

  private renderPostcardImage(mode: PostcardFormat = 'panorama', meta: PostcardMeta = {}): string {
    this.renderPixelWorld();
    const out = document.createElement('canvas');
    const title = meta.title || this.world.recipe.name || '微境雨林 · 幽林秘瀑';
    const modeLabel = this.eco.lighting === 'night' ? '萤夜秘境' : this.eco.lighting === 'dusk' ? '暮色柔光' : '森光漫射';

    if (mode === 'wallpaper') {
      out.width = 720;
      out.height = 1280;
      const ctx = out.getContext('2d')!;
      const wallTankH = 760;
      const tankTop = Math.round((out.height - wallTankH) * 0.48);
      const scale = (wallTankH / WORLD_H) * Math.max(1.0, this.zoom);
      this.compositeLightingAndTank(
        ctx,
        out.width,
        out.height,
        { x: 24, y: tankTop, w: out.width - 48, h: wallTankH },
        scale,
        this.camX,
        this.camY,
        true
      );
      return out.toDataURL('image/png');
    }

    if (mode === 'fieldcard') {
      out.width = 720;
      out.height = 900; // 4:5 portrait field card
      const ctx = out.getContext('2d')!;
      const pad = 28;
      const tankW = out.width - pad * 2;
      const tankH = 560;
      const scale = tankH / WORLD_H;
      this.compositeLightingAndTank(
        ctx,
        out.width,
        out.height,
        { x: pad, y: pad, w: tankW, h: tankH },
        scale,
        WORLD_W * 0.5,
        WORLD_H * 0.5,
        true
      );

      ctx.fillStyle = 'rgba(11, 22, 19, 0.94)';
      ctx.fillRect(pad, pad + tankH + 16, tankW, out.height - pad * 2 - tankH - 16);
      ctx.strokeStyle = 'rgba(110, 245, 213, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pad, pad + tankH + 16, tankW, out.height - pad * 2 - tankH - 16);

      ctx.fillStyle = '#e7f5ee';
      ctx.font = '700 22px "PingFang SC", sans-serif';
      ctx.fillText(`📖 ${title}`, pad + 20, pad + tankH + 54);
      ctx.fillStyle = '#6ef5d5';
      ctx.font = '600 14px sans-serif';
      ctx.fillText(meta.badgeText || `4:5 生态图鉴卡 · ${modeLabel}`, pad + 20, pad + tankH + 80);

      const lines = meta.subtitleLines && meta.subtitleLines.length > 0
        ? meta.subtitleLines
        : [`HD-2D Hi-Bit 生态微缩景观 · ${modeLabel}`];
      ctx.fillStyle = '#b9ddd0';
      ctx.font = '15px "PingFang SC", sans-serif';
      for (let i = 0; i < Math.min(4, lines.length); i++) {
        ctx.fillText(lines[i], pad + 20, pad + tankH + 118 + i * 32);
      }
      return out.toDataURL('image/png');
    }

    const padX = 36;
    const padTop = 36;
    const padBottom = 68;
    let tankW = WORLD_W * 2;
    let tankH = WORLD_H * 2;
    let cx = WORLD_W * 0.5;
    let cy = WORLD_H * 0.5;
    let scale = 2.0;

    if (mode === 'current') {
      tankW = 640;
      tankH = 820;
      scale = (tankH / WORLD_H) * Math.max(1.0, this.zoom);
      cx = this.camX;
      cy = this.camY;
    }

    out.width = tankW + padX * 2;
    out.height = tankH + padTop + padBottom;
    const ctx = out.getContext('2d')!;
    this.compositeLightingAndTank(
      ctx,
      out.width,
      out.height,
      { x: padX, y: padTop, w: tankW, h: tankH },
      scale,
      cx,
      cy,
      true
    );

    ctx.fillStyle = '#dce8e0';
    ctx.font = '600 18px "PingFang SC", sans-serif';
    ctx.fillText(title, padX, out.height - 28);
    ctx.fillStyle = '#7ea394';
    ctx.font = '13px sans-serif';
    ctx.fillText(`HD-2D Hi-Bit 生态缸 · ${modeLabel}`, padX + 200, out.height - 28);
    return out.toDataURL('image/png');
  }
}
