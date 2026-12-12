import type { AudioEngine } from '../audio/AudioEngine';
import type { GenesisController } from '../genesis/GenesisController';
import type { EcosystemEngine } from '../pixel/EcosystemEngine';
import type { LightingPreset } from '../pixel/palette';
import { createShowcaseRecipe } from '../pixel/WorldRecipe';

export interface PromoDirectorBridge {
  getPixelCanvas: () => HTMLCanvasElement;
  getGenesis: () => GenesisController;
  getEco: () => EcosystemEngine;
  getAudio: () => AudioEngine;
  setLighting: (preset: LightingPreset) => void;
  rebakeWorld: (preserveMoss?: boolean) => void;
  enterShowcasePlay: () => void;
  resetToStep: (step: 1 | 2 | 3 | 4 | 5 | 6 | 7) => void;
  setUiHidden: (hidden: boolean) => void;
  enablePromoMutations: () => void;
  getWaterfallX: () => number;
}

type PromoMode = 'dir1' | 'dir2';

interface ShotSpec {
  start: number;
  end: number;
  title: string;
  badge?: string;
  subtitle: string;
  subNote?: string;
}

const OUT_W = 720;
const OUT_H = 1280;

const DURATION_BY_MODE: Record<PromoMode, number> = {
  dir1: 38.0,
  dir2: 36.0,
};

const SHOTS_DIR1: ShotSpec[] = [
  {
    start: 0.0,
    end: 4.0,
    title: '封面 · 幽林秘瀑',
    subtitle: '赛博摸鱼，治愈焦虑',
  },
  {
    start: 4.0,
    end: 9.8,
    title: '落木安石',
    subtitle: '落木安石',
  },
  {
    start: 9.8,
    end: 15.8,
    title: '注水醒瀑',
    subtitle: '注水醒瀑',
  },
  {
    start: 15.8,
    end: 22.0,
    title: '满缸爆绿',
    subtitle: '满缸爆绿',
  },
  {
    start: 22.0,
    end: 30.2,
    title: '雨林生灵',
    subtitle: '雨林生灵',
  },
  {
    start: 30.2,
    end: 38.0,
    title: '尾声 · 关灯亮夜',
    subtitle: '关灯那一刻，雨林亮起来了\n今晚就在掌心养一缸吧',
    subNote: '微境雨林 · 小红书点开即玩',
  },
];

const SHOTS_DIR2: ShotSpec[] = [
  {
    start: 0.0,
    end: 3.8,
    title: '封面 · 萤夜秘瀑',
    subtitle: '赛博摸鱼，治愈焦虑',
  },
  {
    start: 3.8,
    end: 7.4,
    title: '落木安石',
    subtitle: '落木安石',
  },
  {
    start: 7.4,
    end: 11.4,
    title: '注水醒瀑',
    subtitle: '注水醒瀑',
  },
  {
    start: 11.4,
    end: 15.6,
    title: '满缸爆绿',
    subtitle: '满缸爆绿',
  },
  {
    start: 15.6,
    end: 21.0,
    title: '箭毒蛙捕食',
    subtitle: '箭毒蛙捕食',
  },
  {
    start: 21.0,
    end: 26.0,
    title: '发光变异鱼巡游',
    subtitle: '发光变异鱼巡游',
  },
  {
    start: 26.0,
    end: 29.0,
    title: '雨林在呼吸',
    subtitle: '雨林在呼吸',
  },
  {
    start: 29.0,
    end: 36.0,
    title: '尾声 · 关灯亮夜',
    subtitle: '关灯那一刻，雨林亮起来了\n今晚就在掌心养一缸吧',
    subNote: '微境雨林 · 小红书点开即玩',
  },
];

function lerp(a: number, b: number, t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return a + (b - a) * c;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export class PromoDirector {
  private readonly bridge: PromoDirectorBridge;
  private readonly outCanvas: HTMLCanvasElement;
  private readonly outCtx: CanvasRenderingContext2D;
  private readonly prevCanvas: HTMLCanvasElement;
  private readonly prevCtx: CanvasRenderingContext2D;
  private readonly panel: HTMLDivElement;
  private readonly statusEl: HTMLDivElement;
  private readonly startBtn: HTMLButtonElement;
  private readonly stopBtn: HTMLButtonElement;
  private readonly dir1Btn: HTMLButtonElement;
  private readonly dir2Btn: HTMLButtonElement;

  private mode: PromoMode = 'dir2';
  private running = false;
  private elapsed = 0;
  private fired = new Set<string>();
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private activeMime = 'video/webm';

  // Camera & hybrid framing state:
  // wideBlend = 1.0 -> spacious wide glass terrarium window (Dir 1)
  // wideBlend = 0.0 -> immersive full-bleed 9:16 vertical cinema (Dir 2 & Dir 1 wildlife)
  private wideBlend = 0.0;
  private camZoom = 1.15;
  private camCenterX = 320;
  private camCenterY = 175;

  // Smooth crossfade dissolve state between scene cuts
  private dissolveDuration = 0.85;
  private dissolveTimer = 0;
  private hasPrevSnapshot = false;

  constructor(bridge: PromoDirectorBridge) {
    this.bridge = bridge;
    this.outCanvas = document.createElement('canvas');
    this.outCanvas.width = OUT_W;
    this.outCanvas.height = OUT_H;
    const ctx = this.outCanvas.getContext('2d');
    if (!ctx) throw new Error('PromoDirector canvas 2d unavailable');
    this.outCtx = ctx;

    this.prevCanvas = document.createElement('canvas');
    this.prevCanvas.width = OUT_W;
    this.prevCanvas.height = OUT_H;
    const pCtx = this.prevCanvas.getContext('2d');
    if (!pCtx) throw new Error('PromoDirector prevCanvas 2d unavailable');
    this.prevCtx = pCtx;

    const panel = document.createElement('div');
    panel.id = 'promo-director-panel';
    panel.style.cssText =
      'position:fixed;inset:0;z-index:99999;background:rgba(5,12,10,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:14px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;color:#eef8f2;';

    const header = document.createElement('div');
    header.style.cssText = 'font-size:15px;font-weight:700;letter-spacing:0.5px;';
    header.textContent = '🎬 小红书竖屏宣传片导演台 · 手账文艺版';
    panel.appendChild(header);

    const modeRow = document.createElement('div');
    modeRow.style.cssText =
      'display:flex;gap:8px;padding:4px;border-radius:999px;background:rgba(255,255,255,0.07);border:1px solid rgba(130,230,196,0.22);';

    this.dir1Btn = document.createElement('button');
    this.dir1Btn.textContent = '方向一 · 38s 宽景手账版';
    this.dir1Btn.addEventListener('click', () => this.setMode('dir1'));

    this.dir2Btn = document.createElement('button');
    this.dir2Btn.textContent = '方向二 · 36s 全屏手账文艺版';
    this.dir2Btn.addEventListener('click', () => this.setMode('dir2'));

    modeRow.appendChild(this.dir1Btn);
    modeRow.appendChild(this.dir2Btn);
    panel.appendChild(modeRow);

    this.outCanvas.style.cssText =
      'width:min(280px, 68vw);aspect-ratio:9/16;border-radius:18px;box-shadow:0 14px 44px rgba(0,0,0,0.68),0 0 0 1px rgba(130,230,196,0.3);background:#07120e;';
    panel.appendChild(this.outCanvas);

    this.statusEl = document.createElement('div');
    this.statusEl.style.cssText = 'font-size:13px;color:#a8d9c4;text-align:center;min-height:20px;';
    panel.appendChild(this.statusEl);

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;gap:10px;align-items:center;';

    this.startBtn = document.createElement('button');
    this.startBtn.style.cssText =
      'padding:10px 18px;border-radius:999px;border:none;background:linear-gradient(135deg,#2bb686,#1a8f7a);color:#fff;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 4px 16px rgba(43,182,134,0.45);';
    this.startBtn.addEventListener('click', () => this.startRecording());

    this.stopBtn = document.createElement('button');
    this.stopBtn.textContent = '⏹ 停止';
    this.stopBtn.disabled = true;
    this.stopBtn.style.cssText =
      'padding:10px 14px;border-radius:999px;border:1px solid rgba(255,255,255,0.22);background:rgba(255,255,255,0.08);color:#dceee6;font-size:13px;cursor:pointer;';
    this.stopBtn.addEventListener('click', () => this.stopRecording(false));

    btnRow.appendChild(this.startBtn);
    btnRow.appendChild(this.stopBtn);

    const coverBtn = document.createElement('button');
    coverBtn.textContent = '📷 导出实机封面图';
    coverBtn.style.cssText =
      'padding:10px 16px;border-radius:999px;border:1px solid rgba(255,248,230,0.45);background:rgba(255,248,230,0.12);color:#fffaf0;font-size:13px;font-weight:700;cursor:pointer;';
    coverBtn.addEventListener('click', () => this.exportCoverImage());
    btnRow.appendChild(coverBtn);

    panel.appendChild(btnRow);

    document.body.appendChild(panel);
    this.panel = panel;
    this.bridge.setUiHidden(true);
    this.setupShowcaseWorld('night');
    this.syncModeUi();
  }

  private exportCoverImage(): void {
    const src = this.bridge.getPixelCanvas();
    const eco = this.bridge.getEco();
    const cw = 1080;
    const ch = 1440;
    const cv = document.createElement('canvas');
    cv.width = cw;
    cv.height = ch;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    // Frame the richest 3:4 full-bleed real in-game showcase slice (waterfall + driftwood + frog + glowing fish)
    const wfX = this.bridge.getWaterfallX();
    const cropH = src.height;
    const cropW = Math.round(cropH * (cw / ch)); // 270px from 640x360 -> exact 4x crisp pixel scale!
    const sx = Math.max(0, Math.min(src.width - cropW, Math.round(wfX - 38)));
    const sy = 0;

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, sx, sy, cropW, cropH, 0, 0, cw, ch);

    // Match in-game twilight-night atmospheric grading + bioluminescent bloom halos
    const lv = eco.lightBlend;
    if (lv > 0.05) {
      const duskAmt = Math.min(1, lv);
      const nightAmt = Math.max(0, lv - 1);
      const tintR = Math.round(30 * (1 - nightAmt) + 4 * nightAmt);
      const tintG = Math.round(18 * (1 - nightAmt) + 12 * nightAmt);
      const tintB = Math.round(8 * (1 - nightAmt) + 34 * nightAmt);
      const tintAlpha = duskAmt * 0.14 + nightAmt * 0.36;
      ctx.fillStyle = `rgba(${tintR}, ${tintG}, ${tintB}, ${tintAlpha.toFixed(2)})`;
      ctx.fillRect(0, 0, cw, ch);
    }

    const scaleX = cw / cropW;
    const scaleY = ch / cropH;
    const drawGlow = (wx: number, wy: number, rad: number, rgb: string, a: number) => {
      const gx = (wx - sx) * scaleX;
      const gy = (wy - sy) * scaleY;
      const gr = rad * scaleX;
      if (gx + gr < 0 || gx - gr > cw || gy + gr < 0 || gy - gr > ch) return;
      const grad = ctx.createRadialGradient(gx, gy, 3, gx, gy, gr);
      grad.addColorStop(0, `rgba(${rgb}, ${a.toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(${rgb}, ${(a * 0.38).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    };

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (eco.tetras.length > 0) {
      const lead = eco.tetras[0];
      drawGlow(lead.x, lead.y, 24, '76, 255, 232', 0.65);
      drawGlow(lead.x - lead.facing * 4, lead.y + 1, 16, '255, 102, 232', 0.45);
    }
    const bioStrength = Math.min(1, Math.max(0.45, (lv - 0.35) * 0.68));
    for (const m of eco.mushroomClusters) {
      drawGlow(m.x, m.y - 7, 46, m.type === 'cyan' ? '72, 245, 220' : '255, 178, 66', bioStrength * 0.54);
    }
    for (const jo of eco.jewelOrchids) {
      drawGlow(jo.x, jo.y - 6, 30, '248, 174, 232', bioStrength * 0.38);
    }
    for (const ff of eco.fireflies) {
      drawGlow(ff.x, ff.y, 18, '255, 228, 118', bioStrength * 0.58);
    }
    ctx.restore();

    // Soft top vignette so editorial cover text stays effortlessly legible
    const topScrim = ctx.createLinearGradient(0, 0, 0, 520);
    topScrim.addColorStop(0, 'rgba(3, 12, 9, 0.72)');
    topScrim.addColorStop(0.62, 'rgba(3, 12, 9, 0.28)');
    topScrim.addColorStop(1, 'rgba(3, 12, 9, 0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, cw, 520);

    // Warm hand-lettered journal cover typography
    const journalFont = '"Kaiti SC", "STKaiti", "BiauKai", "Songti SC", "PingFang SC", serif';
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(3, 12, 9, 0.80)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;

    ctx.font = `500 32px ${journalFont}`;
    ctx.fillStyle = 'rgba(255, 248, 232, 0.88)';
    ctx.fillText('—  微 境 雨 林  —', cw * 0.5, 178);

    ctx.font = `600 80px ${journalFont}`;
    ctx.fillStyle = '#fffdf7';
    ctx.fillText('赛博摸鱼，治愈焦虑', cw * 0.5, 294);

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 246, 224, 0.52)';
    ctx.fillRect(cw * 0.5 - 48, 344, 96, 2);
    ctx.restore();

    const url = cv.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = '微境雨林_小红书实机封面.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    this.statusEl.textContent = '✅ 3:4 高清实机封面已下载（微境雨林_小红书实机封面.png）！';
  }

  private setMode(next: PromoMode): void {
    if (this.running) return;
    this.mode = next;
    this.setupShowcaseWorld('night');
    this.syncModeUi();
  }

  private syncModeUi(): void {
    const activeStyle =
      'padding:7px 13px;border-radius:999px;border:none;background:linear-gradient(135deg,#2bb686,#198e79);color:#fff;font-size:12px;font-weight:700;cursor:pointer;';
    const idleStyle =
      'padding:7px 13px;border-radius:999px;border:none;background:transparent;color:#9fcbb9;font-size:12px;font-weight:600;cursor:pointer;';

    this.dir1Btn.style.cssText = this.mode === 'dir1' ? activeStyle : idleStyle;
    this.dir2Btn.style.cssText = this.mode === 'dir2' ? activeStyle : idleStyle;

    if (this.mode === 'dir2') {
      this.wideBlend = 0.0;
      this.camZoom = 1.15;
      this.camCenterX = 320;
      this.camCenterY = 175;
      this.startBtn.textContent = '🎬 录制方向二（36s 全屏手账文艺版）';
      this.statusEl.textContent = '方向二就绪：首帧可直接当封面 · 中间纯净留白 · 尾帧多停 2 秒';
    } else {
      this.wideBlend = 1.0;
      this.camZoom = 1.0;
      this.camCenterX = 320;
      this.camCenterY = 180;
      this.startBtn.textContent = '🎬 录制方向一（38s 宽景手账版）';
      this.statusEl.textContent = '方向一就绪：首帧可直接当封面 · 宽景视窗 + 尾帧多停 2 秒';
    }
  }

  private getTotalDuration(): number {
    return DURATION_BY_MODE[this.mode];
  }

  private getShots(): ShotSpec[] {
    return this.mode === 'dir2' ? SHOTS_DIR2 : SHOTS_DIR1;
  }

  private captureDissolveFromCurrent(durationSec = 0.85): void {
    this.prevCtx.clearRect(0, 0, OUT_W, OUT_H);
    this.prevCtx.drawImage(this.outCanvas, 0, 0);
    this.hasPrevSnapshot = true;
    this.dissolveDuration = durationSec;
    this.dissolveTimer = durationSec;
  }

  private applyShowcaseBaseRecipe(): void {
    const g = this.bridge.getGenesis();
    const base = createShowcaseRecipe();
    Object.assign(g.recipe, base);
    g.drainageFill = 1;
    g.substrateFill = 1;
    g.waterFillLevel = 1;
    g.step3SubstrateSelected = true;
    g.step4HardscapeSelected = true;
  }

  private setupShowcaseWorld(light: LightingPreset): void {
    this.applyShowcaseBaseRecipe();
    this.bridge.enablePromoMutations();
    this.bridge.enterShowcasePlay();
    const g = this.bridge.getGenesis();
    const eco = this.bridge.getEco();
    eco.applyStarterFlora(g.recipe.starterFlora, false, true);
    eco.applyStarterFauna(g.recipe.starterFauna, false, true);
    eco.previewMicrobeStyle('biolum');
    eco.humidityPct = 82;
    eco.speciesSatiety.cobalt_frog = 25;
    eco.speciesSatiety.golden_frog = 25;
    // Highlight the glowing neon-mutated lead tetra inside the fish school!
    if (eco.tetras[0]) {
      eco.tetras[0].gen = 3;
      eco.tetras[0].depth = 'front';
      eco.tetras[0].x = 300;
      eco.tetras[0].y = Math.min(300, eco.waterY + 34);
    }
    this.bridge.setLighting(light);
    eco.lightBlend = light === 'night' ? 2.0 : light === 'dusk' ? 1.0 : 0.0;
  }

  private triggerGuaranteedFrogTongue(
    eco: EcosystemEngine,
    audio: AudioEngine,
    distX: number,
    offsetY: number
  ): void {
    const frog = eco.frogs[0];
    if (!frog) return;
    eco.humidityPct = 82;
    eco.speciesSatiety.cobalt_frog = 25;
    eco.speciesSatiety.golden_frog = 25;
    const huntDir: 1 | -1 = frog.x >= 320 ? -1 : 1;
    const fx = Math.max(54, Math.min(586, frog.x + huntDir * distX));
    const fy = Math.max(56, Math.min(eco.waterY - 22, frog.y - offsetY));
    eco.releaseFruitFlies(fx, fy);
    frog.isHiding = false;
    frog.facing = huntDir;
    frog.tongueTarget = { x: fx, y: fy };
    frog.tongueProgress = 0;
    frog.state = 'stalk';
    frog.stateTimer = 0.24;
    audio.playWaterDrop();
  }

  private pickMimeType(): string {
    const candidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
      for (const c of candidates) {
        if (MediaRecorder.isTypeSupported(c)) return c;
      }
    }
    return 'video/webm';
  }

  private startRecording(): void {
    if (this.running) return;
    const audio = this.bridge.getAudio();
    audio.initOnGesture();

    this.elapsed = 0;
    this.fired.clear();
    this.chunks = [];
    this.dissolveTimer = 0;
    this.hasPrevSnapshot = false;
    if (this.mode === 'dir2') {
      this.wideBlend = 0.0;
      this.camZoom = 1.24;
      this.camCenterX = 350;
      this.camCenterY = 166;
    } else {
      this.wideBlend = 1.0;
      this.camZoom = 1.0;
      this.camCenterX = 296;
      this.camCenterY = 180;
    }
    this.setupShowcaseWorld('night');

    const videoStream = this.outCanvas.captureStream(30);
    const audioStream = audio.createRecordingStream();
    const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
    if (audioStream) {
      for (const at of audioStream.getAudioTracks()) tracks.push(at);
    }
    const combined = new MediaStream(tracks);

    this.activeMime = this.pickMimeType();
    try {
      this.recorder = new MediaRecorder(combined, {
        mimeType: this.activeMime,
        videoBitsPerSecond: 7_500_000,
      });
    } catch {
      this.recorder = new MediaRecorder(combined);
      this.activeMime = this.recorder.mimeType || 'video/webm';
    }

    const activeMode = this.mode;
    this.recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) this.chunks.push(ev.data);
    };
    this.recorder.onstop = () => {
      if (this.chunks.length === 0) return;
      const ext = this.activeMime.indexOf('mp4') !== -1 ? 'mp4' : 'webm';
      const baseName =
        activeMode === 'dir2'
          ? '微境雨林_小红书36秒手账文艺版'
          : '微境雨林_小红书38秒宽景手账版';
      const blob = new Blob(this.chunks, { type: this.activeMime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${baseName}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      this.statusEl.textContent = `✅ 成片已自动下载（${baseName}.${ext}）！`;
    };

    this.running = true;
    this.startBtn.disabled = true;
    this.stopBtn.disabled = false;
    this.dir1Btn.disabled = true;
    this.dir2Btn.disabled = true;
    this.recorder.start(250);
    this.statusEl.textContent =
      this.mode === 'dir2'
        ? '🔴 正在录制方向二（36 秒全屏手账文艺版）...'
        : '🔴 正在录制方向一（38 秒宽景手账版）...';
  }

  private stopRecording(completed: boolean): void {
    if (!this.running) return;
    this.running = false;
    this.startBtn.disabled = false;
    this.stopBtn.disabled = true;
    this.dir1Btn.disabled = false;
    this.dir2Btn.disabled = false;
    if (!completed) {
      this.chunks = [];
      this.statusEl.textContent = '已取消录制，可随时切换方向或重新开始';
    }
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.recorder.stop();
    }
    this.recorder = null;
  }

  private once(key: string, fn: () => void): void {
    if (this.fired.has(key)) return;
    this.fired.add(key);
    fn();
  }

  private updateChoreographyDir1(t: number): void {
    const g = this.bridge.getGenesis();
    const audio = this.bridge.getAudio();
    const eco = this.bridge.getEco();

    // 镜 1 (0.0 - 4.0s): 舒展宽景缸 · 幽林秘瀑深邃萤夜开场
    if (t < 4.0) {
      const p = smoothstep(t / 4.0);
      this.wideBlend = 1.0;
      this.camZoom = lerp(1.0, 1.06, p);
      this.camCenterX = lerp(294, 346, p);
      this.camCenterY = 180;
      eco.lighting = 'night';
      eco.lightBlend = 2.0;
      return;
    }

    // 镜 2 (4.0 - 9.8s): STEP 01 落木安石
    if (t < 9.8) {
      const p = smoothstep((t - 4.0) / 5.8);
      this.wideBlend = 1.0;
      this.camZoom = 1.0;
      this.camCenterX = lerp(292, 348, p);
      this.camCenterY = 180;
      this.once('d1_s1_hardscape', () => {
        this.captureDissolveFromCurrent(0.75);
        this.applyShowcaseBaseRecipe();
        g.waterFillLevel = 0;
        g.setFillingWater(false);
        this.bridge.resetToStep(4);
        this.bridge.setLighting('day');
        eco.lightBlend = 0.0;
        g.hardscapeDropTimer = 0.95;
        g.spawnHardscapeDust(180);
        g.spawnHardscapeDust(420);
        audio.playMossTap();
      });
      return;
    }

    // 镜 3 (9.8 - 15.8s): STEP 02 注水醒瀑
    if (t < 15.8) {
      const p = smoothstep((t - 9.8) / 6.0);
      this.wideBlend = 1.0;
      this.camZoom = lerp(1.0, 1.05, p);
      this.camCenterX = lerp(338, 296, p);
      this.camCenterY = lerp(176, 184, p);
      this.once('d1_s2_water_start', () => {
        this.captureDissolveFromCurrent(0.75);
        g.setWaterSource('rainwater');
        g.setFlowLevel('waterfall_mid');
        g.waterFillLevel = 0.08;
        this.bridge.resetToStep(5);
        audio.playWaterDrop();
        audio.setWaterFillFlow(0.85);
      });
      const wp = Math.min(1, Math.max(0, (t - 10.3) / 4.2));
      g.waterFillLevel = Math.max(0.08, wp);
      g.setFillingWater(wp < 0.99);
      eco.flowIntensity = wp < 0.99 ? 1.55 : 1.05;
      if (wp >= 0.99) {
        this.once('d1_s2_water_done', () => {
          g.setFillingWater(false);
          audio.setWaterFillFlow(0);
        });
      }
      return;
    }

    // 镜 4 (15.8 - 22.0s): STEP 03 满缸爆绿
    if (t < 22.0) {
      const p = smoothstep((t - 15.8) / 6.2);
      this.wideBlend = 1.0;
      this.camZoom = lerp(1.02, 1.08, p);
      this.camCenterX = lerp(302, 342, p);
      this.camCenterY = 180;
      this.once('d1_s3_flora_start', () => {
        this.captureDissolveFromCurrent(0.75);
        g.setMicrobeStyle('biolum');
        g.recipe.starterFlora = ['carpet', 'vallisneria', 'anubias'];
        this.bridge.resetToStep(6);
        eco.previewMicrobeStyle('biolum');
        audio.playMicrobeDrop();
      });
      if (t >= 16.9) {
        this.once('d1_s3_brom', () => {
          g.addStarterFloraIfRoom('bromeliad', false);
          eco.ensureStep6FloraSeeded('bromeliad', true);
          g.spawnFloraBurst(eco.bromeliadPos.x, eco.bromeliadPos.y, false);
          audio.playPlantSilt();
        });
      }
      if (t >= 18.1) {
        this.once('d1_s3_orchid', () => {
          g.addStarterFloraIfRoom('orchid', false);
          eco.ensureStep6FloraSeeded('orchid', true);
          g.spawnFloraBurst(248, 146, false);
          audio.playPlantSilt();
        });
      }
      if (t >= 19.3) {
        this.once('d1_s3_flytrap', () => {
          g.addStarterFloraIfRoom('flytrap', false);
          eco.ensureStep6FloraSeeded('flytrap', true);
          g.spawnFloraBurst(364, 172, false);
          audio.playPlantSilt();
        });
      }
      if (t >= 20.4) {
        this.once('d1_s3_rotala', () => {
          g.addStarterFloraIfRoom('rotala', false);
          eco.ensureStep6FloraSeeded('rotala', true);
          eco.placeFloraSeedAt('rotala', 240, eco.waterY + 26);
          eco.placeFloraSeedAt('rotala', 388, eco.waterY + 26);
          g.spawnFloraBurst(240, eco.waterY + 26, true);
          g.spawnFloraBurst(388, eco.waterY + 26, true);
          audio.playWaterDrop();
        });
      }
      return;
    }

    // 镜 5 (22.0 - 30.2s): STEP 04 满屏 9:16 沉浸微距
    if (t < 30.2) {
      this.once('d1_s4_fauna', () => {
        this.captureDissolveFromCurrent(0.75);
        this.setupShowcaseWorld('day');
        if (eco.frogs[0]) {
          eco.frogs[0].state = 'idle';
          eco.frogs[0].stateTimer = 5.0;
        }
        audio.playWaterDrop();
      });

      const expandP = smoothstep(Math.min(1, (t - 22.0) / 0.85));
      this.wideBlend = 1.0 - expandP;

      if (t < 26.4) {
        const pFrog = smoothstep((t - 22.0) / 4.4);
        const frog = eco.frogs[0];
        const huntDir = frog && frog.x >= 320 ? -1 : 1;
        const targetX = frog ? frog.x + huntDir * 20 : eco.bromeliadPos.x;
        const targetY = frog ? frog.y - 10 : eco.bromeliadPos.y - 8;
        this.camZoom = lerp(1.32, 1.82, Math.min(1, pFrog * 1.4));
        this.camCenterX += (targetX - this.camCenterX) * 0.14;
        this.camCenterY += (targetY - this.camCenterY) * 0.14;

        if (t >= 23.0) {
          this.once('d1_s4_flies1', () => {
            this.triggerGuaranteedFrogTongue(eco, audio, 44, 16);
          });
        }
        if (t >= 24.7) {
          this.once('d1_s4_flies2', () => {
            this.triggerGuaranteedFrogTongue(eco, audio, 38, 22);
          });
        }
      } else {
        const pFish = smoothstep((t - 26.4) / 3.8);
        const fish = this.pickBestFish(eco);
        const fx = fish ? Math.max(170, Math.min(470, fish.x)) : 320;
        const fy = fish ? Math.max(eco.waterY + 14, Math.min(312, fish.y)) : eco.waterY + 32;
        this.camZoom = lerp(1.84, 1.76, pFish);
        this.camCenterX += (fx - this.camCenterX) * 0.09;
        this.camCenterY += (fy - this.camCenterY) * 0.09;

        if (t >= 27.3) {
          this.once('d1_s4_fish_ripple', () => {
            eco.ripples.push({ x: fx, radius: 2, age: 0, life: 0.9 });
            eco.triggerStep7MicrobeSparkles(fx, eco.waterY + 14);
            audio.playWaterDrop();
          });
        }
      }
      return;
    }

    // 镜 6 (30.2 - 36.0s): 尾声 · 关灯亮夜
    const pNight = Math.min(1, (t - 30.2) / 2.0);
    const pReturn = smoothstep(Math.max(0, (t - 31.6) / 2.8));
    this.wideBlend = pReturn;
    this.camZoom = lerp(1.72, 1.0, pReturn);
    this.camCenterX = lerp(this.camCenterX, 320, 0.08 + pReturn * 0.14);
    this.camCenterY = lerp(this.camCenterY, 180, 0.08 + pReturn * 0.14);
    eco.lightBlend = smoothstep(pNight) * 2.0;
    if (pNight < 0.28) {
      eco.lighting = 'day';
    } else if (pNight < 0.6) {
      eco.lighting = 'dusk';
      this.once('d1_s5_dusk_sfx', () => audio.playGlassTap());
    } else {
      eco.lighting = 'night';
      this.once('d1_s5_night_sfx', () => {
        this.bridge.setLighting('night');
        eco.lightBlend = 2.0;
        eco.previewMicrobeStyle('biolum');
        audio.playMicrobeDrop();
      });
    }
  }

  private updateChoreographyDir2(t: number): void {
    const g = this.bridge.getGenesis();
    const audio = this.bridge.getAudio();
    const eco = this.bridge.getEco();

    // Direction 2 is 100% full-bleed 9:16 vertical cinema with silky-smooth 0.85s dissolves!
    this.wideBlend = 0.0;

    // 镜 1 (0.0 - 3.8s): 满屏萤夜秘瀑舒缓拉镜钩子
    if (t < 3.8) {
      const p = smoothstep(t / 3.8);
      this.camZoom = lerp(1.24, 1.02, p);
      this.camCenterX = lerp(352, 244, p);
      this.camCenterY = lerp(166, 180, p);
      eco.lighting = 'night';
      eco.lightBlend = 2.0;
      return;
    }

    // 镜 2 (3.8 - 7.4s): 开缸 ① · 落木安石（柔滑向瀑布岩壁方向摇镜，自然衔接到下一镜瀑布注水）
    const wfX = this.bridge.getWaterfallX();
    const wfFocusX = Math.max(112, Math.min(528, wfX + 34));

    if (t < 7.4) {
      const p = smoothstep((t - 3.8) / 3.6);
      const targetZoom = 1.0;
      const targetX = lerp(290, wfFocusX + 68, p);
      this.camZoom += (targetZoom - this.camZoom) * 0.1;
      this.camCenterX += (targetX - this.camCenterX) * 0.11;
      this.camCenterY += (182 - this.camCenterY) * 0.1;
      this.once('d2_s1_hardscape', () => {
        this.captureDissolveFromCurrent(0.85);
        this.applyShowcaseBaseRecipe();
        g.waterFillLevel = 0;
        g.setFillingWater(false);
        this.bridge.resetToStep(4);
        this.bridge.setLighting('day');
        eco.lightBlend = 0.0;
        g.hardscapeDropTimer = 0.95;
        g.spawnHardscapeDust(190);
        g.spawnHardscapeDust(410);
        audio.playMossTap();
      });
      return;
    }

    // 镜 3 (7.4 - 11.4s): 开缸 ② · 注水醒瀑（精准锁定叠层瀑布与涨水水潭，看清瀑布被瞬间唤醒！）
    if (t < 11.4) {
      const p = smoothstep((t - 7.4) / 4.0);
      const targetZoom = lerp(1.0, 1.08, p);
      const targetX = lerp(wfFocusX + 62, wfFocusX, Math.min(1, p * 1.35));
      const targetY = lerp(194, 168, p);
      this.camZoom += (targetZoom - this.camZoom) * 0.1;
      this.camCenterX += (targetX - this.camCenterX) * 0.14;
      this.camCenterY += (targetY - this.camCenterY) * 0.11;
      this.once('d2_s2_water_start', () => {
        this.captureDissolveFromCurrent(0.85);
        g.setWaterSource('rainwater');
        g.setFlowLevel('waterfall_mid');
        g.waterFillLevel = 0.1;
        this.bridge.resetToStep(5);
        audio.playWaterDrop();
        audio.setWaterFillFlow(0.88);
      });
      const wp = Math.min(1, Math.max(0, (t - 7.8) / 2.8));
      g.waterFillLevel = Math.max(0.1, wp);
      g.setFillingWater(wp < 0.99);
      eco.flowIntensity = wp < 0.99 ? 1.62 : 1.1;
      if (wp >= 0.99) {
        this.once('d2_s2_water_done', () => {
          g.setFillingWater(false);
          audio.setWaterFillFlow(0);
        });
      }
      return;
    }

    // 镜 4 (11.4 - 15.6s): 开缸 ③ · 满缸爆绿（从瀑布旁顺滑右移扫过沉木，四种标志植物逐一绽放）
    if (t < 15.6) {
      const p = smoothstep((t - 11.4) / 4.2);
      const targetZoom = lerp(1.08, 1.05, p);
      const targetX = lerp(wfFocusX + 14, 368, p);
      this.camZoom += (targetZoom - this.camZoom) * 0.1;
      this.camCenterX += (targetX - this.camCenterX) * 0.1;
      this.camCenterY += (178 - this.camCenterY) * 0.1;
      this.once('d2_s3_flora_start', () => {
        this.captureDissolveFromCurrent(0.85);
        g.setMicrobeStyle('biolum');
        g.recipe.starterFlora = ['carpet', 'vallisneria', 'anubias'];
        this.bridge.resetToStep(6);
        eco.previewMicrobeStyle('biolum');
        audio.playMicrobeDrop();
      });
      if (t >= 12.1) {
        this.once('d2_s3_brom', () => {
          g.addStarterFloraIfRoom('bromeliad', false);
          eco.ensureStep6FloraSeeded('bromeliad', true);
          g.spawnFloraBurst(eco.bromeliadPos.x, eco.bromeliadPos.y, false);
          audio.playPlantSilt();
        });
      }
      if (t >= 12.9) {
        this.once('d2_s3_orchid', () => {
          g.addStarterFloraIfRoom('orchid', false);
          eco.ensureStep6FloraSeeded('orchid', true);
          g.spawnFloraBurst(248, 146, false);
          audio.playPlantSilt();
        });
      }
      if (t >= 13.7) {
        this.once('d2_s3_flytrap', () => {
          g.addStarterFloraIfRoom('flytrap', false);
          eco.ensureStep6FloraSeeded('flytrap', true);
          g.spawnFloraBurst(364, 172, false);
          audio.playPlantSilt();
        });
      }
      if (t >= 14.5) {
        this.once('d2_s3_rotala', () => {
          g.addStarterFloraIfRoom('rotala', false);
          eco.ensureStep6FloraSeeded('rotala', true);
          eco.placeFloraSeedAt('rotala', 240, eco.waterY + 26);
          eco.placeFloraSeedAt('rotala', 388, eco.waterY + 26);
          g.spawnFloraBurst(240, eco.waterY + 26, true);
          g.spawnFloraBurst(388, eco.waterY + 26, true);
          audio.playWaterDrop();
        });
      }
      return;
    }

    // 镜 5 (15.6 - 21.0s): 生态微距 ① · 箭毒蛙稳稳入镜 + 两次必出长粉舌捕果蝇！
    if (t < 21.0) {
      this.once('d2_s4_frog_setup', () => {
        this.captureDissolveFromCurrent(0.85);
        this.setupShowcaseWorld('day');
        if (eco.frogs[0]) {
          eco.frogs[0].state = 'idle';
          eco.frogs[0].stateTimer = 5.5;
        }
        audio.playWaterDrop();
      });
      const pFrog = smoothstep((t - 15.6) / 5.4);
      const frog = eco.frogs[0];
      const huntDir = frog && frog.x >= 320 ? -1 : 1;
      const targetX = frog ? frog.x + huntDir * 20 : eco.bromeliadPos.x;
      const targetY = frog ? frog.y - 10 : eco.bromeliadPos.y - 8;
      const targetZoom = lerp(1.36, 1.84, Math.min(1, pFrog * 1.45));
      this.camZoom += (targetZoom - this.camZoom) * 0.1;
      this.camCenterX += (targetX - this.camCenterX) * 0.11;
      this.camCenterY += (targetY - this.camCenterY) * 0.11;

      if (t >= 16.9) {
        this.once('d2_s4_flies1', () => {
          this.triggerGuaranteedFrogTongue(eco, audio, 44, 16);
        });
      }
      if (t >= 18.8) {
        this.once('d2_s4_flies2', () => {
          this.triggerGuaranteedFrogTongue(eco, audio, 38, 22);
        });
      }
      return;
    }

    // 镜 6 (21.0 - 26.0s): 生态微距 ② · 丝滑下潜清透溪流，跟拍发光霓虹变异灯鱼领衔鱼群巡游！
    if (t < 26.0) {
      const pFish = smoothstep((t - 21.0) / 5.0);
      const fish = this.pickBestFish(eco);
      const fx = fish ? Math.max(170, Math.min(470, fish.x)) : 320;
      const fy = fish ? Math.max(eco.waterY + 14, Math.min(312, fish.y)) : eco.waterY + 34;
      const targetZoom = lerp(1.82, 1.68, pFish);
      this.camZoom += (targetZoom - this.camZoom) * 0.08;
      this.camCenterX += (fx - this.camCenterX) * 0.08;
      this.camCenterY += (fy - this.camCenterY) * 0.08;

      if (t >= 22.0) {
        this.once('d2_s5_fish_ripple', () => {
          eco.ripples.push({ x: fx, radius: 2, age: 0, life: 0.9 });
          eco.triggerStep7MicrobeSparkles(fx, eco.waterY + 14);
          audio.playWaterDrop();
        });
      }
      return;
    }

    // 镜 7 (26.0 - 29.0s): 生态微距 ③ · 柔和上扬扫过叠层山瀑、宝石兰与湿润水雾
    if (t < 29.0) {
      const pMist = smoothstep((t - 26.0) / 3.0);
      const tx = lerp(wfFocusX + 64, wfFocusX + 12, pMist);
      const ty = lerp(176, 156, pMist);
      const targetZoom = lerp(1.38, 1.12, pMist);
      this.camZoom += (targetZoom - this.camZoom) * 0.08;
      this.camCenterX += (tx - this.camCenterX) * 0.09;
      this.camCenterY += (ty - this.camCenterY) * 0.08;
      eco.flowIntensity = 1.28;
      if (t >= 26.6) {
        this.once('d2_s6_mist_sparkle', () => {
          eco.triggerStep7MicrobeSparkles(wfX + 16, 158);
          audio.playPlantSilt();
        });
      }
      return;
    }

    // 镜 8 (29.0 - 34.0s): 尾声 · 柔和关灯亮夜 + 从容萤夜大横移定格！
    const pNight = Math.min(1, (t - 29.0) / 1.9);
    const pPan = smoothstep(Math.max(0, (t - 30.0) / 4.0));
    const targetZoom = lerp(1.22, 1.0, pPan);
    const panX = lerp(245, 408, pPan);
    this.camZoom += (targetZoom - this.camZoom) * 0.08;
    this.camCenterX += (panX - this.camCenterX) * 0.07;
    this.camCenterY += (180 - this.camCenterY) * 0.08;
    eco.lightBlend = smoothstep(pNight) * 2.0;

    if (pNight < 0.28) {
      eco.lighting = 'day';
    } else if (pNight < 0.58) {
      eco.lighting = 'dusk';
      this.once('d2_s7_dusk', () => audio.playGlassTap());
    } else {
      eco.lighting = 'night';
      this.once('d2_s7_night', () => {
        this.bridge.setLighting('night');
        eco.lightBlend = 2.0;
        eco.previewMicrobeStyle('biolum');
        audio.playMicrobeDrop();
      });
    }
  }

  private pickBestFish(eco: EcosystemEngine) {
    // Always prioritize the glowing neon-mutated lead tetra (index 0) when in main view!
    const leadGlowFish = eco.tetras[0];
    if (leadGlowFish && leadGlowFish.x >= 120 && leadGlowFish.x <= 520) {
      return leadGlowFish;
    }
    let bestFish = leadGlowFish;
    let bestDist = 99999;
    for (let i = 0; i < eco.tetras.length; i++) {
      const ft = eco.tetras[i];
      const d = Math.abs(ft.x - 320) + Math.abs(ft.y - (eco.waterY + 32)) * 1.5;
      if (d < bestDist) {
        bestDist = d;
        bestFish = ft;
      }
    }
    return bestFish;
  }

  private getCurrentShot(t: number): ShotSpec {
    const shots = this.getShots();
    for (let i = 0; i < shots.length; i++) {
      if (t >= shots[i].start && t < shots[i].end) return shots[i];
    }
    return shots[shots.length - 1];
  }

  private drawHybridTank(ctx: CanvasRenderingContext2D, src: HTMLCanvasElement): void {
    const eco = this.bridge.getEco();
    const lv = eco.lightBlend;
    const wb = smoothstep(this.wideBlend);

    // 1) Deep rainforest atmospheric backdrop behind the wide terrarium card (Dir 1)
    if (wb > 0.01) {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, OUT_H);
      const nightAmt = Math.max(0, Math.min(1, lv - 0.8));
      bgGrad.addColorStop(0, nightAmt > 0.5 ? '#030910' : '#061510');
      bgGrad.addColorStop(0.5, nightAmt > 0.5 ? '#061522' : '#0b221a');
      bgGrad.addColorStop(1, nightAmt > 0.5 ? '#03080f' : '#040e0a');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, OUT_W, OUT_H);

      const amb = ctx.createRadialGradient(OUT_W * 0.5, 575, 40, OUT_W * 0.5, 575, 420);
      if (nightAmt > 0.4) {
        amb.addColorStop(0, `rgba(48, 220, 206, ${(0.22 * wb).toFixed(3)})`);
        amb.addColorStop(1, 'rgba(10, 30, 44, 0)');
      } else {
        amb.addColorStop(0, `rgba(74, 198, 146, ${(0.18 * wb).toFixed(3)})`);
        amb.addColorStop(1, 'rgba(8, 26, 18, 0)');
      }
      ctx.fillStyle = amb;
      ctx.fillRect(0, 0, OUT_W, OUT_H);
    }

    // 2) Morph smoothly between full-bleed 9:16 macro (wb=0) and wide terrarium window (wb=1)
    const dstX = lerp(0, 16, wb);
    const dstY = lerp(0, 336, wb);
    const dstW = lerp(OUT_W, OUT_W - 32, wb);
    const dstH = lerp(OUT_H, 476, wb);
    const radius = lerp(0, 22, wb);

    const dstAspect = dstW / dstH;
    const cropH = Math.min(src.height, src.height / Math.max(0.95, this.camZoom));
    const cropW = Math.min(src.width, cropH * dstAspect);
    const sx = Math.max(0, Math.min(src.width - cropW, this.camCenterX - cropW * 0.5));
    const sy = Math.max(0, Math.min(src.height - cropH, this.camCenterY - cropH * 0.5));

    if (wb > 0.02) {
      ctx.save();
      ctx.shadowColor = lv > 1.2 ? 'rgba(34, 210, 200, 0.28)' : 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 34 * wb;
      ctx.shadowOffsetY = 12 * wb;
      ctx.fillStyle = '#06120e';
      ctx.beginPath();
      ctx.roundRect(dstX, dstY, dstW, dstH, radius);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(dstX, dstY, dstW, dstH, radius);
    ctx.clip();

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, sx, sy, cropW, cropH, dstX, dstY, dstW, dstH);

    // Night/dusk atmospheric grading
    if (lv > 0.05) {
      const duskAmt = Math.min(1, lv);
      const nightAmt = Math.max(0, lv - 1);
      const tintR = Math.round(30 * (1 - nightAmt) + 4 * nightAmt);
      const tintG = Math.round(18 * (1 - nightAmt) + 12 * nightAmt);
      const tintB = Math.round(8 * (1 - nightAmt) + 34 * nightAmt);
      const tintAlpha = duskAmt * 0.16 + nightAmt * 0.44;
      ctx.fillStyle = `rgba(${tintR}, ${tintG}, ${tintB}, ${tintAlpha.toFixed(2)})`;
      ctx.fillRect(dstX, dstY, dstW, dstH);
    }

    const scaleX = dstW / cropW;
    const scaleY = dstH / cropH;
    const drawGlow = (wx: number, wy: number, rad: number, rgb: string, a: number) => {
      const gx = dstX + (wx - sx) * scaleX;
      const gy = dstY + (wy - sy) * scaleY;
      const gr = rad * scaleX;
      if (gx + gr < dstX || gx - gr > dstX + dstW || gy + gr < dstY || gy - gr > dstY + dstH) return;
      const grad = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
      grad.addColorStop(0, `rgba(${rgb}, ${a.toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(${rgb}, ${(a * 0.38).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    };

    const pulse = 0.86 + Math.sin(eco.elapsed * 2.4) * 0.14;

    // Electric cyan-magenta bioluminescent aura on the glowing mutated lead tetra (visible day & night!)
    if (eco.tetras.length > 0) {
      const lead = eco.tetras[0];
      const fishGlowAlpha = (0.34 + Math.min(1, lv * 0.5) * 0.42) * pulse;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawGlow(lead.x, lead.y, 24, '76, 255, 232', fishGlowAlpha);
      drawGlow(lead.x - lead.facing * 4, lead.y + 1, 16, '255, 102, 232', fishGlowAlpha * 0.72);
      ctx.restore();
    }

    // Bioluminescent bloom halos at dusk/night
    const bioStrength = Math.min(1, Math.max(0, lv - 0.35) * 0.68);
    if (bioStrength > 0.05) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const m of eco.mushroomClusters) {
        drawGlow(m.x, m.y - 7, 46, m.type === 'cyan' ? '72, 245, 220' : '255, 178, 66', bioStrength * 0.52 * pulse);
      }
      for (const jo of eco.jewelOrchids) {
        drawGlow(jo.x, jo.y - 6, 30, '248, 174, 232', bioStrength * 0.36 * pulse);
      }
      for (const ff of eco.fireflies) {
        drawGlow(ff.x, ff.y, 18, '255, 228, 118', bioStrength * 0.56);
      }
      ctx.restore();
    }

    if (wb > 0.05) {
      const glassTop = ctx.createLinearGradient(dstX, dstY, dstX, dstY + 28);
      glassTop.addColorStop(0, `rgba(218, 252, 244, ${(0.16 * wb).toFixed(3)})`);
      glassTop.addColorStop(1, 'rgba(218, 252, 244, 0)');
      ctx.fillStyle = glassTop;
      ctx.fillRect(dstX, dstY, dstW, 28);
    }
    ctx.restore();

    if (wb > 0.05) {
      ctx.save();
      ctx.strokeStyle =
        lv > 1.2
          ? `rgba(114, 242, 228, ${(0.45 * wb).toFixed(3)})`
          : `rgba(154, 234, 206, ${(0.36 * wb).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(dstX, dstY, dstW, dstH, radius);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawVerticalFrame(t: number, dtSec: number): void {
    const ctx = this.outCtx;
    const src = this.bridge.getPixelCanvas();
    const shots = this.getShots();
    const shot = this.getCurrentShot(t);
    const isCoverShot = shot === shots[0];
    const isEndingShot = shot === shots[shots.length - 1];

    // 1) Hybrid wide-terrarium or full-bleed 9:16 stage
    this.drawHybridTank(ctx, src);

    // 2) Smooth crossfade dissolve between cuts
    if (this.hasPrevSnapshot && this.dissolveTimer > 0) {
      this.dissolveTimer = Math.max(0, this.dissolveTimer - dtSec);
      const alpha = smoothstep(this.dissolveTimer / Math.max(0.1, this.dissolveDuration));
      if (alpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.drawImage(this.prevCanvas, 0, 0);
        ctx.restore();
      }
    }

    // 3) Subtle atmospheric scrim ONLY where text actually appears (keeps 95% of middle frames untouched!)
    const macroStrength = 1.0 - smoothstep(this.wideBlend);
    if (macroStrength > 0.02) {
      if (isCoverShot) {
        const topScrim = ctx.createLinearGradient(0, 0, 0, 420);
        topScrim.addColorStop(0, `rgba(4, 12, 9, ${(0.64 * macroStrength).toFixed(3)})`);
        topScrim.addColorStop(0.65, `rgba(4, 12, 9, ${(0.24 * macroStrength).toFixed(3)})`);
        topScrim.addColorStop(1, 'rgba(4, 12, 9, 0)');
        ctx.fillStyle = topScrim;
        ctx.fillRect(0, 0, OUT_W, 420);
      } else if (isEndingShot) {
        const botScrim = ctx.createLinearGradient(0, OUT_H - 460, 0, OUT_H);
        botScrim.addColorStop(0, 'rgba(3, 10, 8, 0)');
        botScrim.addColorStop(0.5, `rgba(3, 10, 8, ${(0.38 * macroStrength).toFixed(3)})`);
        botScrim.addColorStop(1, `rgba(3, 10, 8, ${(0.78 * macroStrength).toFixed(3)})`);
        ctx.fillStyle = botScrim;
        ctx.fillRect(0, OUT_H - 460, OUT_W, 460);
      } else {
        // Whisper-light bottom-left vignette only for the tiny margin note
        const miniScrim = ctx.createLinearGradient(0, OUT_H - 240, 0, OUT_H);
        miniScrim.addColorStop(0, 'rgba(4, 12, 9, 0)');
        miniScrim.addColorStop(1, `rgba(4, 12, 9, ${(0.42 * macroStrength).toFixed(3)})`);
        ctx.fillStyle = miniScrim;
        ctx.fillRect(0, OUT_H - 240, OUT_W, 240);
      }
    }

    // 4) Warm Literary Journal Typography (Kaiti SC / STKaiti — crystal-clear, airy, zero clutter!)
    const journalFont = '"Kaiti SC", "STKaiti", "BiauKai", "Songti SC", "PingFang SC", serif';
    const shotAge = Math.max(0, t - shot.start);
    const shotRemain = Math.max(0, shot.end - t);
    // Cover shot starts at 100% opacity right on frame 1 so it can be used directly as Xiaohongshu cover!
    const fadeIn = isCoverShot ? 1 : Math.min(1, shotAge / 0.55);
    const fadeOut = isEndingShot ? 1 : Math.min(1, shotRemain / 0.45);
    const textAlpha = Math.min(fadeIn, fadeOut);
    const wb = smoothstep(this.wideBlend);

    ctx.save();
    ctx.globalAlpha = textAlpha;
    ctx.shadowColor = 'rgba(3, 12, 9, 0.76)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 3;

    if (isCoverShot) {
      // FIRST FRAME / COVER: Editorial Xiaohongshu journal cover layout in upper airy zone
      ctx.textAlign = 'center';
      const topBaseY = lerp(168, 128, wb);

      ctx.font = `500 22px ${journalFont}`;
      ctx.fillStyle = 'rgba(255, 248, 232, 0.86)';
      ctx.fillText('—  微 境 雨 林  —', OUT_W * 0.5, topBaseY);

      const lines = shot.subtitle.split('\n');
      ctx.font = `600 46px ${journalFont}`;
      ctx.fillStyle = '#fffdf7';
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], OUT_W * 0.5, topBaseY + 68 + i * 62);
      }

      // Delicate thin journal divider + quiet tagline
      const divY = topBaseY + 68 + lines.length * 62 - 22;
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255, 246, 224, 0.48)';
      ctx.fillRect(OUT_W * 0.5 - 32, divY, 64, 1.5);
      ctx.restore();

      ctx.font = `400 20px ${journalFont}`;
      ctx.fillStyle = 'rgba(232, 248, 240, 0.80)';
      ctx.fillText('掌 中 微 生 态 · 实 机 实 录', OUT_W * 0.5, divY + 34);
    } else if (isEndingShot) {
      // ENDING FRAME (+2s memorable hold): Warm closing poetic lines + delicate Xiaohongshu journal tag
      const endingAlpha = smoothstep(Math.min(1, (t - shot.start - 0.5) / 1.1));
      ctx.globalAlpha = endingAlpha;
      ctx.textAlign = 'center';

      const baseEndY = lerp(OUT_H - 310, 916, wb);
      const lines = shot.subtitle.split('\n');
      ctx.font = `600 38px ${journalFont}`;
      ctx.fillStyle = '#fffdf6';
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], OUT_W * 0.5, baseEndY + i * 54);
      }

      // Soft journal sign-off pill (fades in gently once night glows)
      const ctaAlpha = smoothstep(Math.min(1, (t - shot.start - 1.4) / 0.9));
      if (ctaAlpha > 0.01) {
        const note = shot.subNote ?? '微境雨林 · 小红书点开即玩';
        ctx.save();
        ctx.globalAlpha = ctaAlpha;
        const pillW = 396;
        const pillH = 50;
        const pillX = (OUT_W - pillW) * 0.5;
        const pillY = baseEndY + lines.length * 54 + 24;
        ctx.shadowBlur = 18;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.fillStyle = 'rgba(14, 46, 36, 0.58)';
        ctx.strokeStyle = 'rgba(255, 248, 232, 0.52)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 25);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 8;
        ctx.font = `500 23px ${journalFont}`;
        ctx.fillStyle = '#fffaf0';
        ctx.fillText(`✦  ${note}  ✦`, OUT_W * 0.5, pillY + 33);
        ctx.restore();
      }
    } else {
      // MIDDLE SHOTS: Pure, uncluttered screen! Only a whisper-quiet single-line margin note at bottom-left
      const noteText = shot.subtitle.split('\n')[0].trim();
      if (noteText.length > 0) {
        ctx.textAlign = 'left';
        ctx.font = `500 28px ${journalFont}`;
        ctx.fillStyle = 'rgba(255, 252, 244, 0.90)';
        const noteX = lerp(52, 40, wb);
        const noteY = lerp(OUT_H - 186, 864, wb);
        ctx.fillText(`·  ${noteText}`, noteX, noteY);
      }
    }
    ctx.restore();
  }

  public onFrame(dtSec: number): void {
    const safeDt = Math.min(0.05, Math.max(0.001, dtSec));
    const totalDuration = this.getTotalDuration();
    if (this.running) {
      this.elapsed += safeDt;
      if (this.mode === 'dir2') {
        this.updateChoreographyDir2(this.elapsed);
      } else {
        this.updateChoreographyDir1(this.elapsed);
      }
      const shot = this.getCurrentShot(this.elapsed);
      this.statusEl.textContent = `🔴 ${shot.title}（${this.elapsed.toFixed(1)}s / ${totalDuration}s）`;
      this.drawVerticalFrame(this.elapsed, safeDt);
      if (this.elapsed >= totalDuration) {
        this.stopRecording(true);
      }
    } else {
      if (this.mode === 'dir2') {
        this.wideBlend = 0.0;
        this.camZoom = 1.15;
        this.camCenterX = 320;
        this.camCenterY = 175;
      } else {
        this.wideBlend = 1.0;
        this.camZoom = 1.0;
        this.camCenterX = 320;
        this.camCenterY = 180;
      }
      this.drawVerticalFrame(0, safeDt);
    }
  }

  public destroy(): void {
    this.stopRecording(false);
    this.bridge.setUiHidden(false);
    if (this.panel.parentNode) {
      this.panel.parentNode.removeChild(this.panel);
    }
  }
}
