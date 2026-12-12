import { PALETTE, TANK_BOTTOM_Y, WATER_Y, WORLD_H, WORLD_W } from './palette';
import {
  computeSculptedSandProfile,
  createShowcaseRecipe,
  getRecipeWaterY,
  sampleDrainageAt,
  type BackdropMood,
  type GenesisBuildStage,
  type HardscapeType,
  type WorldRecipe,
} from './WorldRecipe';
import {
  generateCandidateWallAnchors,
  resolveBackWallStyle,
  resolveUpperWaterStyle,
  type BackWallStyle,
  type UpperWaterStyle,
  type WallAnchor,
} from '../engine/LivingBackWall';
import { bakeLivingBackWallCanvas } from './BackWallBaker';

export const FAR_PARALLAX_PAD = 20;
export const MIDBACK_PARALLAX_PAD = 12;

export type WaterfallDepthMode = 'behind_mid' | 'split_mid' | 'in_front_of_mid';

export interface ShoreLandingSpot {
  x: number;
  y: number;
  kind: 'natural_bank' | 'stepping_stone' | 'driftwood_root' | 'waterfall_ledge';
}

export interface BakedWorld {
  bgCanopyCanvas: HTMLCanvasElement;
  backWallCanvas: HTMLCanvasElement;
  backWallStyle: BackWallStyle;
  upperWaterStyle: UpperWaterStyle;
  wallAnchors: WallAnchor[];
  farHardscapeCanvas: HTMLCanvasElement;
  midBackCanvas: HTMLCanvasElement;
  midHardscapeCanvas: HTMLCanvasElement;
  frontRockCanvas: HTMLCanvasElement;
  mossCanvasMid: HTMLCanvasElement;
  mossCanvasFront: HTMLCanvasElement;
  sandProfile: Float32Array;
  surfaceTopMask: Uint8Array;
  surfaceYAt: (x: number, hintY: number) => number;
  surfacePointNear: (
    x: number,
    hintY: number,
    searchRadius?: number,
    includeUnderwater?: boolean
  ) => { x: number; y: number } | null;
  undersidePointNear: (x: number, hintY: number, searchRadius?: number) => { x: number; y: number } | null;
  hasFrontRockNear: (x: number, y: number, padX?: number, padY?: number) => boolean;
  shoreLandings: ShoreLandingSpot[];
  waterfallLedges: ShoreLandingSpot[];
  recipe: WorldRecipe;
  waterY: number;
  waterfallX: number;
  waterfallTopY: number;
  waterfallDepth: WaterfallDepthMode;
  buildStage: GenesisBuildStage;
}

function createRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pure math riverbed sand contour across all 640 logical X coordinates */
export function computeSandProfile(): Float32Array {
  const sand = new Float32Array(WORLD_W);
  for (let x = 0; x < WORLD_W; x++) {
    const gentle = Math.sin(x * 0.016) * 5.0 + Math.cos(x * 0.038 + 0.7) * 2.8;
    const plungeDip = Math.exp(-Math.pow((x - 94) / 48, 2)) * 7.5;
    const midBar = -Math.exp(-Math.pow((x - 280) / 72, 2)) * 5.2;
    sand[x] = Math.round(326 + gentle + plungeDip + midBar);
  }
  return sand;
}

function makePixelCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Subdivides coarse polygon points into rugged organic crag silhouettes
 * so rocks flare out naturally onto the riverbed with zero straight slab walls.
 */
function jaggedRockPoly(pts: Array<[number, number]>, seed: number, rough = 5.5): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const segs = Math.max(2, Math.floor(len / 7));
    const nx = -dy / Math.max(1, len);
    const ny = dx / Math.max(1, len);
    out.push([x0, y0]);
    for (let s = 1; s < segs; s++) {
      const t = s / segs;
      const isBottom = y0 >= 316 && y1 >= 316;
      const amp = isBottom ? 1.2 : rough * Math.sin(t * Math.PI);
      const jitter = (hash2d(seed + i * 31 + s * 7, x0 * 0.1 + y0 * 0.1) - 0.5) * 2 * amp;
      out.push([x0 + dx * t + nx * jitter, y0 + dy * t + ny * jitter]);
    }
  }
  return out;
}

type RockVisualStyle = 'slate' | 'seiryu' | 'lava';
type RockDepthPlane = 0 | 1 | 2 | 3;

function getMoodMistRgb(mood: BackdropMood): [number, number, number] {
  switch (mood) {
    case 'azure_cavern':
      return [24, 68, 102];
    case 'amber_amazon':
      return [88, 60, 26];
    case 'starlight_grotto':
      return [42, 38, 92];
    case 'emerald_mist':
    default:
      return [28, 76, 62];
  }
}

function blendHexRgb(hex: string, fog: [number, number, number], t: number): string {
  if (t <= 0.01) return hex;
  const k = t >= 0.99 ? 1 : t;
  const clean = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const nr = Math.round(r + (fog[0] - r) * k);
  const ng = Math.round(g + (fog[1] - g) * k);
  const nb = Math.round(b + (fog[2] - b) * k);
  return `rgb(${nr},${ng},${nb})`;
}

function rockStyleFromHardscape(h: HardscapeType): RockVisualStyle {
  if (h === 'seiryu_cliff') return 'seiryu';
  if (h === 'lava_cavern') return 'lava';
  return 'slate';
}

function insidePoly(pts: Array<[number, number]>, x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-6) + xi;
    if (intersect) hit = !hit;
  }
  return hit;
}

/**
 * Evaluates a 2D Voronoi cellular rock block heightfield + fracture crevice score.
 */
function voronoiCellSample(
  wx: number,
  wy: number,
  cellSize: number,
  seed: number,
  tiltBiasX: number,
  tiltBiasY: number
): { height: number; edgeDist: number; cellId: number } {
  const gx = wx / cellSize;
  const gy = wy / cellSize;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);

  let d1 = 999;
  let d2 = 999;
  let winX = 0;
  let winY = 0;
  let winCx = 0;
  let winCy = 0;

  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const cxIdx = ix + ox;
      const cyIdx = iy + oy;
      const jx = hash2d(cxIdx * 17 + seed, cyIdx * 31 + 3);
      const jy = hash2d(cxIdx * 29 + 7, cyIdx * 19 + seed);
      const px = cxIdx + 0.16 + jx * 0.68;
      const py = cyIdx + 0.16 + jy * 0.68;
      const dx = gx - px;
      const dy = gy - py;
      const dist = Math.hypot(dx, dy);
      if (dist < d1) {
        d2 = d1;
        d1 = dist;
        winX = cxIdx;
        winY = cyIdx;
        winCx = px;
        winCy = py;
      } else if (dist < d2) {
        d2 = dist;
      }
    }
  }

  const h0 = hash2d(winX * 41 + seed, winY * 53 + 11) * 0.55 + 0.25;
  const sx = (hash2d(winX * 13 + 5, winY * 23 + seed) - 0.5) * 0.9 + tiltBiasX;
  const sy = (hash2d(winX * 37 + seed, winY * 7 + 19) - 0.5) * 0.9 + tiltBiasY;
  const localH = h0 + (gx - winCx) * sx + (gy - winCy) * sy;
  const edgeDist = (d2 - d1) * cellSize;
  const cellId = Math.abs((winX * 73856093) ^ (winY * 19349663));
  return { height: localH, edgeDist, cellId };
}

/**
 * Multi-scale geological relief heightfield giving rocks true protruding bosses,
 * chiseled facets, sharp cleavage cracks, and style-specific shelf geometry.
 */
function sampleRockRelief(
  x: number,
  y: number,
  style: RockVisualStyle,
  seed: number
): { h: number; crevice: number; microPit: boolean; quartz: boolean } {
  const warpX = x + Math.sin(y * 0.08 + seed) * 3.2;
  const warpY = y + Math.cos(x * 0.07 - seed) * 2.6;

  if (style === 'seiryu') {
    // 40° sheared knife-cut alpine planes with stepped geological bench plateaus + crisp low-density cracks
    const sx = warpX * 0.80 - warpY * 0.60;
    const sy = warpX * 0.32 + warpY * 0.94;
    const macro = voronoiCellSample(sx, sy, 36, seed, -0.45, -0.35);
    const micro = voronoiCellSample(sx * 1.15, sy * 0.85, 16, seed + 199, -0.15, -0.1);
    const macroTier = ((macro.cellId % 4) / 3) * 0.62;
    const stepCoord = (x * 0.64 - y * 0.77) * 0.044 + ((macro.cellId % 3) * 0.35);
    const stepShelf = ((Math.floor(stepCoord) % 3 + 3) % 3) * 0.22;
    const macroCrack = macro.edgeDist < 1.32 ? (1.32 - macro.edgeDist) / 1.32 : 0;
    const microCrack = micro.edgeDist < 0.78 ? (0.78 - micro.edgeDist) / 0.78 : 0;
    const crevice = Math.min(1, macroCrack * 0.94 + microCrack * 0.25);
    const rawH = macro.height * 0.54 + macroTier + stepShelf + micro.height * 0.14 - crevice * 0.44;
    const quartz =
      macro.edgeDist >= 1.45 &&
      macro.edgeDist <= 2.45 &&
      Math.abs(Math.sin(x * 0.065 - y * 0.15 + macro.cellId * 0.3)) < 0.22;
    return { h: rawH, crevice, microPit: false, quartz };
  }

  if (style === 'lava') {
    // Vertically elongated columnar basalt cleavage prisms stepped across discrete height tiers
    const cx = warpX * 1.45;
    const cy = warpY * 0.54;
    const macro = voronoiCellSample(cx, cy, 24, seed, 0.18, -0.08);
    const micro = voronoiCellSample(x * 1.25, y * 0.75, 12, seed + 199, 0.05, 0);
    const colTier = ((macro.cellId % 4) / 3) * 0.64;
    const colStriation = Math.sin(x * 0.24 + Math.sin(y * 0.05 + seed) * 1.8) * 0.16;
    const macroCrack = macro.edgeDist < 1.48 ? (1.48 - macro.edgeDist) / 1.48 : 0;
    const microCrack = micro.edgeDist < 0.88 ? (0.88 - micro.edgeDist) / 0.88 : 0;
    const crevice = Math.min(1, macroCrack * 0.9 + microCrack * 0.34);
    const rawH = macro.height * 0.52 + colTier + colStriation + micro.height * 0.14 - crevice * 0.4;
    const microPit = micro.edgeDist < 2.2 && hash2d(x >> 1, y >> 1) < 0.18;
    return { h: rawH, crevice, microPit, quartz: false };
  }

  const macro = voronoiCellSample(warpX, warpY, 24, seed, 0.08, -0.15);
  const micro = voronoiCellSample(x * 1.1 + y * 0.35, y - x * 0.2, 11, seed + 199, 0, 0);
  const blockTier = ((macro.cellId % 3) / 2) * 0.48;
  const shelf = ((Math.floor(y * 0.055 + Math.cos(x * 0.04 + seed) * 0.8) % 3 + 3) % 3) * 0.16;
  const macroCrack = macro.edgeDist < 1.9 ? (1.9 - macro.edgeDist) / 1.9 : 0;
  const microCrack = micro.edgeDist < 1.05 ? (1.05 - micro.edgeDist) / 1.05 : 0;
  const crevice = Math.min(1, macroCrack * 0.92 + microCrack * 0.45);
  const rawH = macro.height * 0.52 + blockTier + shelf + micro.height * 0.2 - crevice * 0.42;
  return { h: rawH, crevice, microPit: false, quartz: false };
}

/**
 * Casts an occlusion drop shadow strictly onto already-painted rock surfaces behind
 * a closer rock cluster using source-atop compositing (zero shadow spill into sky).
 */
function paintRockCastShadow(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  dx: number,
  dy: number,
  alpha: number
): void {
  if (pts.length < 3) return;
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  // 2-tier HD-2D penumbra + tight umbra contact shadow for real depth separation
  const tiers: Array<{ scale: number; a: number }> = [
    { scale: 1.35, a: alpha * 0.48 },
    { scale: 0.78, a: alpha * 0.82 },
  ];
  for (let t = 0; t < tiers.length; t++) {
    const tier = tiers[t];
    ctx.fillStyle = `rgba(4, 11, 15, ${Math.min(0.88, tier.a).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(pts[0][0] + dx * tier.scale, pts[0][1] + dy * tier.scale);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0] + dx * tier.scale, pts[i][1] + dy * tier.scale);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Casts a 2-tier penumbra + umbra occlusion shadow beneath bogwood trunks onto cliffs behind them.
 */
function paintWoodCastShadow(
  ctx: CanvasRenderingContext2D,
  nodes: WoodNode[],
  dx: number,
  dy: number,
  alpha: number
): void {
  if (nodes.length < 2) return;
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const passes: Array<{ shift: number; widthMul: number; a: number }> = [
    { shift: 1.3, widthMul: 1.18, a: alpha * 0.44 },
    { shift: 0.85, widthMul: 0.82, a: alpha * 0.84 },
  ];
  for (let p = 0; p < passes.length; p++) {
    const pass = passes[p];
    ctx.strokeStyle = `rgba(4, 9, 12, ${Math.min(0.9, pass.a).toFixed(2)})`;
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      ctx.lineWidth = Math.max(2, (a.r + b.r) * pass.widthMul);
      ctx.beginPath();
      ctx.moveTo(a.x + dx * pass.shift, a.y + dy * pass.shift);
      ctx.lineTo(b.x + dx * pass.shift, b.y + dy * pass.shift);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Paints grounded 4-tier contact ambient-occlusion shadow + fine displaced sand grains
 * directly beneath rock and root bases so hardscape sits embedded into the riverbed.
 */
function paintGroundContactAO(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  rx: number,
  ry: number,
  alpha = 0.62
): void {
  const steps = 4;
  for (let i = steps; i >= 1; i--) {
    const k = i / steps;
    const a = (alpha * (1.28 - k * 0.72)) / steps;
    ctx.fillStyle = `rgba(4, 10, 12, ${Math.min(0.86, a * 2.1).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(cx, baseY + (1 - k) * 0.8, rx * k, ry * k, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle pixel-dithered contact rim and displaced sand micro-grains
  const grainCount = Math.max(4, Math.min(14, Math.floor(rx * 0.55)));
  for (let g = 0; g < grainCount; g++) {
    const t = (g + 0.5) / grainCount;
    const gx = Math.round(cx - rx * 0.82 + t * rx * 1.64);
    const gy = Math.round(baseY + (g % 2 === 0 ? 1 : 0));
    ctx.fillStyle = g % 3 === 0 ? 'rgba(6, 12, 14, 0.55)' : 'rgba(134, 122, 98, 0.28)';
    ctx.fillRect(gx, gy, 2, 1);
  }
}

/**
 * Draws a 3D normal-mapped, faceted rock mass with Voronoi chiseled relief,
 * overhang self-shadowing, and 4 atmospheric depth planes (0 = far misty -> 3 = foreground).
 */
function paintStratifiedRock(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  w: number,
  h: number,
  depthPlane: RockDepthPlane | boolean = 1,
  rockStyle: RockVisualStyle = 'slate',
  seed = 101,
  mood: BackdropMood = 'emerald_mist'
): void {
  const plane: RockDepthPlane =
    typeof depthPlane === 'boolean' ? (depthPlane ? 0 : 2) : depthPlane;
  const mistRgb = getMoodMistRgb(mood);

  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  for (const [px, py] of pts) {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  minX = Math.max(0, Math.floor(minX) - 1);
  maxX = Math.min(w - 1, Math.ceil(maxX) + 1);
  minY = Math.max(0, Math.floor(minY) - 1);
  maxY = Math.min(h - 1, Math.ceil(maxY) + 1);

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  if (bw <= 2 || bh <= 2) return;

  const mask = new Uint8Array(bw * bh);
  const heightField = new Float32Array(bw * bh);
  const creviceField = new Float32Array(bw * bh);
  const metaField = new Uint8Array(bw * bh); // bit 1 = microPit, bit 2 = quartz

  for (let y = minY; y <= maxY; y++) {
    const rowOff = (y - minY) * bw;
    for (let x = minX; x <= maxX; x++) {
      if (!insidePoly(pts, x, y)) continue;
      const idx = rowOff + (x - minX);
      mask[idx] = 1;
      const s = sampleRockRelief(x, y, rockStyle, seed);
      heightField[idx] = s.h;
      creviceField[idx] = s.crevice;
      metaField[idx] = (s.microPit ? 1 : 0) | (s.quartz ? 2 : 0);
    }
  }

  const bayer = [
    [0, 2],
    [3, 1],
  ];

  const isSolidAt = (lx: number, ly: number): boolean => {
    if (lx < 0 || lx >= bw || ly < 0 || ly >= bh) return false;
    return mask[ly * bw + lx] === 1;
  };

  for (let ly = 0; ly < bh; ly++) {
    const y = minY + ly;
    const ny = ly / Math.max(1, bh - 1);
    for (let lx = 0; lx < bw; lx++) {
      const idx = ly * bw + lx;
      if (mask[idx] === 0) continue;
      const x = minX + lx;
      const nx = lx / Math.max(1, bw - 1);

      const airUp = !isSolidAt(lx, ly - 1);
      const airUp2 = !isSolidAt(lx, ly - 2);
      const airLeft = !isSolidAt(lx - 1, ly);
      const airRight = !isSolidAt(lx + 1, ly);
      const airDown = !isSolidAt(lx, ly + 1);

      const hC = heightField[idx];
      const hR = lx + 1 < bw && mask[idx + 1] ? heightField[idx + 1] : hC;
      const hD = ly + 1 < bh && mask[idx + bw] ? heightField[idx + bw] : hC;

      // Finite-difference 3D surface normal dotted with upper-left key sun (-0.68, -0.64, 0.36)
      const slX = (hC - hR) * 3.8;
      const slY = (hC - hD) * 3.8;
      const invLen = 1 / Math.hypot(slX, slY, 1);
      const nDotL = (slX * -0.68 + slY * -0.64 + 0.36) * invLen;

      // Cast multi-tap cliff overhang shadow from elevated stone terraces + highlight sunlit step lips
      let overhangShade = 0;
      const taps: Array<[number, number, number, number]> = [
        [2, 3, 0.12, 1.85],
        [3, 6, 0.18, 1.65],
        [5, 10, 0.26, 1.45],
      ];
      for (const [ox, oy, thresh, mult] of taps) {
        if (lx >= ox && ly >= oy && mask[(ly - oy) * bw + (lx - ox)]) {
          const diff = heightField[(ly - oy) * bw + (lx - ox)] - hC;
          if (diff > thresh) {
            overhangShade = Math.max(overhangShade, (diff - thresh) * mult);
          }
        }
      }
      overhangShade = Math.min(0.62, overhangShade);

      let stepBevel = 0;
      if (lx + 2 < bw && ly + 3 < bh && mask[(ly + 3) * bw + (lx + 2)]) {
        const drop = hC - heightField[(ly + 3) * bw + (lx + 2)];
        if (drop > 0.18) {
          stepBevel = Math.min(0.24, (drop - 0.18) * 0.85);
        }
      }

      const crev = creviceField[idx];
      const meta = metaField[idx];
      const d = (bayer[y & 1][x & 1] - 1.5) * 0.065;
      const planeBoost = plane === 0 ? -0.18 : plane === 1 ? -0.07 : plane === 2 ? 0.06 : 0.09;
      const crevWeight = plane === 0 ? 0.14 : plane === 1 ? 0.3 : 0.42;
      const foreShadow = plane === 3 && ny > 0.42 ? -(ny - 0.42) * 0.26 : 0;
      const baseGradient = 0.52 - nx * 0.16 - ny * 0.22;
      const score = baseGradient + nDotL * 0.42 + stepBevel - overhangShade - crev * crevWeight + planeBoost + foreShadow + d;

      const crystalSeam =
        rockStyle === 'lava' &&
        plane >= 1 &&
        ny > 0.26 &&
        ny < 0.8 &&
        crev > 0.55 &&
        hash2d(x >> 2, y >> 2) > 0.84;
      // Tactile vesicular basalt pores (蜂窝气孔) for volcanic lava stone on mid/front planes
      const lavaPoreHash = rockStyle === 'lava' && plane >= 2 ? hash2d((x + seed) >> 1, (y + seed * 3) >> 1) : 0;
      const lavaPorePit = lavaPoreHash > 0.89 && ((x & 1) === 0 || (y & 1) === 0);
      const lavaPoreRim =
        !lavaPorePit &&
        rockStyle === 'lava' &&
        plane >= 2 &&
        score > 0.22 &&
        hash2d((x - 1 + seed) >> 1, (y - 1 + seed * 3) >> 1) > 0.89;
      // Crisp diagonal calcite white-quartz veins (青龙石白筋) with 1px dark undercut
      const seiryuVeinWave =
        rockStyle === 'seiryu' && plane >= 2
          ? Math.abs(Math.sin((x * 0.11 + y * 0.16 + seed * 0.7) + Math.sin(y * 0.08) * 1.4))
          : 1;
      const seiryuQuartzVein = rockStyle === 'seiryu' && plane >= 2 && seiryuVeinWave < 0.045 && score > 0.18;
      const seiryuVeinUndercut =
        !seiryuQuartzVein &&
        rockStyle === 'seiryu' &&
        plane >= 2 &&
        Math.abs(Math.sin(((x - 1) * 0.11 + (y - 1) * 0.16 + seed * 0.7) + Math.sin((y - 1) * 0.08) * 1.4)) < 0.045;
      const seep =
        plane >= 1 &&
        ny > 0.24 &&
        ny < 0.65 &&
        crev > (rockStyle === 'seiryu' ? 0.3 : 0.24) &&
        (rockStyle === 'seiryu'
          ? hash2d((x + Math.round(y * 0.6)) >> 1, y >> 2) > 0.66
          : Math.sin(x * 0.17 + hash2d(x >> 3, seed) * 6.0) > 0.72 && hash2d(x, y >> 1) > 0.45);

      let baseCol: string = PALETTE.rock.mid;
      if (crystalSeam) {
        baseCol = PALETTE.bio.cyanMid;
      } else if (plane === 0) {
        // Plane 0 Far Misty Cliffs: borderless silhouette dissolving smoothly into valley atmosphere
        if (airDown || airRight) {
          baseCol = rockStyle === 'lava' ? '#14171e' : '#1b2c33';
        } else if (airUp || airLeft) {
          baseCol = rockStyle === 'lava' ? '#363c48' : rockStyle === 'seiryu' ? '#49636e' : '#40565f';
        } else if (rockStyle === 'lava') {
          baseCol = score > 0.24 ? '#282c36' : score > 0.1 ? '#1b1e26' : '#12141a';
        } else if (rockStyle === 'seiryu') {
          baseCol = score > 0.26 ? '#364d57' : score > 0.11 ? '#253740' : '#18262e';
        } else {
          baseCol = score > 0.26 ? '#324850' : score > 0.11 ? '#23353c' : '#17252b';
        }
        const mistMix = Math.min(0.76, 0.46 + ny * 0.34);
        ctx.fillStyle = blendHexRgb(baseCol, mistRgb, mistMix);
        ctx.fillRect(x, y, 1, 1);
        continue;
      } else if (airDown || airRight) {
        baseCol =
          rockStyle === 'lava'
            ? '#08090c'
            : rockStyle === 'seiryu'
              ? PALETTE.seiryu.crevice
              : PALETTE.rock.crevice;
      } else if (lavaPorePit) {
        baseCol = '#090a0e';
      } else if (lavaPoreRim) {
        baseCol = score > 0.45 ? '#6d6769' : '#494d5c';
      } else if (seiryuQuartzVein) {
        baseCol = score > 0.48 ? '#d7e6ea' : PALETTE.seiryu.quartz;
      } else if (seiryuVeinUndercut) {
        baseCol = PALETTE.seiryu.crevice;
      } else if (crev > (plane === 1 ? 0.72 : 0.62) || (meta & 1) !== 0) {
        baseCol =
          rockStyle === 'lava'
            ? '#0c0e12'
            : rockStyle === 'seiryu'
              ? PALETTE.seiryu.crevice
              : PALETTE.rock.crevice;
      } else if ((meta & 2) !== 0) {
        baseCol = plane === 1 ? PALETTE.seiryu.lit : PALETTE.seiryu.quartz;
      } else if (airUp || airLeft) {
        // Sunlit warm-tinted HD-2D top-left rim bevel
        if (rockStyle === 'lava') {
          baseCol = plane === 1 ? '#4a505e' : '#8a7a72';
        } else if (rockStyle === 'seiryu') {
          baseCol = plane === 1 ? PALETTE.seiryu.lit : '#c4dce3';
        } else {
          baseCol = plane === 1 ? PALETTE.rock.lit : '#9db8b2';
        }
      } else if (airUp2 && nx < 0.78 && plane >= 2) {
        baseCol =
          rockStyle === 'lava' ? '#5c6070' : rockStyle === 'seiryu' ? PALETTE.seiryu.rim : PALETTE.rock.lit;
      } else if (seep) {
        baseCol = score > 0.34 ? PALETTE.seepage.mossy : PALETTE.seepage.wet;
      } else if (rockStyle === 'lava') {
        // Obsidian-charcoal columnar basalt with iron-mineral highlights and cool crevice shadows
        if (score > 0.66) baseCol = '#7e706a';
        else if (score > 0.48) baseCol = '#585d6c';
        else if (score > 0.31) baseCol = '#3b404d';
        else if (score > 0.16) baseCol = '#252933';
        else if (score > 0.04) baseCol = '#171a22';
        else baseCol = '#090a0d';
      } else if (rockStyle === 'seiryu') {
        if (score > 0.66) baseCol = PALETTE.seiryu.rim;
        else if (score > 0.48) baseCol = PALETTE.seiryu.lit;
        else if (score > 0.31) baseCol = PALETTE.seiryu.mid;
        else if (score > 0.14) baseCol = PALETTE.seiryu.dark;
        else baseCol = PALETTE.seiryu.crevice;
      } else {
        if (score > 0.66) baseCol = PALETTE.rock.rim;
        else if (score > 0.48) baseCol = PALETTE.rock.lit;
        else if (score > 0.31) baseCol = PALETTE.rock.slate;
        else if (score > 0.15) baseCol = PALETTE.rock.mid;
        else if (score > 0.04) baseCol = PALETTE.rock.wetDark;
        else baseCol = PALETTE.rock.crevice;
      }

      if (plane === 1) {
        const rearMist = ny > 0.75 ? 0.24 + (ny - 0.75) * 0.42 : 0.24;
        ctx.fillStyle = blendHexRgb(baseCol, mistRgb, crystalSeam ? 0.08 : rearMist);
      } else {
        ctx.fillStyle = baseCol;
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

/**
 * Scatters 2-3 tier organic secondary talus boulders & chiseled scree around major cliff feet
 * so monumental peaks transition naturally into the riverbed substrate instead of terminating abruptly.
 */
function paintTalusRubble(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  spreadX: number,
  count: number,
  rockStyle: RockVisualStyle,
  plane: RockDepthPlane,
  seed: number,
  mood: BackdropMood,
  canvasW = WORLD_W
): void {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    const jx = (hash2d(seed + i * 17, 3) - 0.5) * 14;
    const sx = Math.max(12, Math.min(canvasW - 12, Math.round(cx + t * spreadX + jx)));
    const rx = 5 + Math.round(hash2d(seed + i * 29, 7) * 7);
    const ry = 3 + Math.round(hash2d(seed + i * 41, 11) * 4);
    const sy = Math.min(WORLD_H - 36, Math.round(baseY - ry * 0.35 + (hash2d(seed + i, 19) - 0.5) * 5));
    const poly: Array<[number, number]> = [
      [sx - rx, sy + ry],
      [sx - Math.round(rx * 0.55), sy - ry],
      [sx + Math.round(rx * 0.38), sy - Math.round(ry * 0.72)],
      [sx + rx, sy + ry],
    ];
    paintGroundContactAO(ctx, sx, sy + ry, rx + 2, 3, 0.42);
    paintStratifiedRock(ctx, jaggedRockPoly(poly, seed + i * 13, 1.8), canvasW, WORLD_H, plane, rockStyle, seed + i * 7, mood);
  }
}

/**
 * Carves out organic cave arches & overhanging hollows from a hardscape rock buffer.
 */
function carveCavernHollow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  canvasW = WORLD_W,
  maxCarveY = 306
): void {
  const minX = Math.max(2, Math.floor(cx - rx - 4));
  const maxX = Math.min(canvasW - 2, Math.ceil(cx + rx + 4));
  const minY = Math.max(4, Math.floor(cy - ry - 4));
  const maxY = Math.min(maxCarveY, WORLD_H - 48, Math.ceil(cy + ry + 12));
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  if (cw <= 0 || ch <= 0) return;

  const px = ctx.getImageData(minX, minY, cw, ch).data;

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (px[((y - minY) * cw + (x - minX)) * 4 + 3] <= 20) continue;
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const rough = Math.sin(x * 0.22 + y * 0.14) * 0.08 + (hash2d(x >> 1, y >> 1) - 0.5) * 0.09;
      // Open-bottom cave archway: rounded vaulted ceiling above, flared cavern floor passage below
      const d = dy > 0.1 ? dx * dx * 1.04 + rough * 0.7 : dx * dx + dy * dy + rough;
      if (d < 1.0 && y > cy - ry * 0.85) {
        if (d > 0.82 && dy <= 0.35) {
          ctx.fillStyle = PALETTE.lava.crevice;
          ctx.fillRect(x, y, 1, 1);
        } else {
          ctx.clearRect(x, y, 1, 1);
        }
      }
    }
  }
}

interface WoodNode {
  x: number;
  y: number;
  r: number;
}

/**
 * Paints an angular, craggy, deeply fissured driftwood spine using signed segment coordinates
 * with asymmetric top/bottom notches, splintered deadwood tips, and fluted sun-bleached ridges.
 */
function paintCraggyWoodSpine(
  ctx: CanvasRenderingContext2D,
  nodes: WoodNode[],
  waterY: number,
  seed: number,
  splinterEnds = true,
  depthPlane: RockDepthPlane = 2,
  mood: BackdropMood = 'emerald_mist',
  canvasW = WORLD_W
): void {
  if (nodes.length < 2) return;
  const placed = new Set<number>();
  const mistRgb = getMoodMistRgb(mood);
  let uAccum = 0;

  for (let segIdx = 0; segIdx < nodes.length - 1; segIdx++) {
    const a = nodes[segIdx];
    const b = nodes[segIdx + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 1) continue;

    const tx = dx / len;
    const ty = dy / len;
    const nx = -ty;
    const ny = tx;

    const maxR = Math.max(a.r, b.r) + 5;
    const minX = Math.max(0, Math.floor(Math.min(a.x, b.x) - maxR));
    const maxX = Math.min(canvasW - 1, Math.ceil(Math.max(a.x, b.x) + maxR));
    const minY = Math.max(0, Math.floor(Math.min(a.y, b.y) - maxR));
    const maxY = Math.min(WORLD_H - 2, Math.ceil(Math.max(a.y, b.y) + maxR));

    const isFirst = segIdx === 0;
    const isLast = segIdx === nodes.length - 2;

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const px = x - a.x;
        const py = y - a.y;
        const proj = px * tx + py * ty;
        const perp = px * nx + py * ny;
        const u = proj / len;

        // Taper or splinter ends cleanly instead of round ball caps
        const splinterJitter = splinterEnds ? Math.sin(perp * 2.1 + seed + segIdx) * 1.4 : 0;
        const innerPad = Math.max(2.4, Math.max(a.r, b.r) * 0.62);
        if (isFirst && proj < -1.2 + splinterJitter) continue;
        if (isLast && proj > len + 1.2 + splinterJitter) continue;
        if (!isFirst && proj < -innerPad) continue;
        if (!isLast && proj > len + innerPad) continue;

        const uc = Math.max(0, Math.min(1, u));
        const uGlobal = uAccum + uc * len;
        let baseR = a.r + (b.r - a.r) * uc;
        if (splinterEnds) {
          if (isFirst && a.r <= 2.4 && uc < 0.28) baseR *= uc / 0.28;
          if (isLast && b.r <= 2.4 && uc > 0.72) baseR *= (1 - uc) / 0.28;
        }

        // Pronounced asymmetric gnarled burls, ancient swellings & weathered concave dips
        const burlWave =
          Math.sin(uGlobal * 0.14 + seed) * (baseR * 0.28) +
          Math.cos(uGlobal * 0.41 + seed * 1.7) * Math.min(2.6, baseR * 0.18);
        const underNotch =
          Math.sin(uGlobal * 0.21 + seed * 2.3) * (baseR * 0.28) +
          (hash2d(Math.floor(uGlobal * 0.5) + seed, 11) - 0.5) * Math.min(2.6, baseR * 0.22);

        const rTop = Math.max(0.65, baseR + burlWave);
        const rBot = Math.max(0.65, baseR + underNotch);

        // Keep top/bottom sign consistent relative to world vertical direction
        const topDirSign = ny <= 0 ? 1 : -1;
        const upSigned = perp * topDirSign;
        if (upSigned > rTop || upSigned < -rBot) continue;

        const key = y * canvasW + x;
        if (placed.has(key)) continue;
        placed.add(key);

        // Normalized height inside cross-section: 0 = craggy top crest, 1 = underside shadow
        const crossNorm = (rTop - upSigned) / Math.max(0.8, rTop + rBot);
        const edgeDist = Math.min(rTop - upSigned, upSigned + rBot);

        // Continuous helical twisted grain + organic burl knots + ordered 2x2 HD-2D dithering
        const woodBayer = (((x & 1) << 1) ^ (y & 1)) * 0.045 - 0.0675;
        const knotU = ((uGlobal + seed * 13) % 34) - 17;
        const knotDist = Math.hypot(knotU * 0.55, upSigned);
        const knotWhorl = baseR >= 4.5 && knotDist < baseR * 0.52 ? Math.sin(knotDist * 1.9) * 0.65 : 0;
        const spiralFreq = Math.max(0.42, Math.min(1.08, 4.4 / Math.max(2.6, baseR)));
        const twist = uGlobal * 0.13 + Math.sin(uGlobal * 0.045 + seed) * (baseR * 0.55);
        const phase = (upSigned + twist) * spiralFreq + Math.sin(uGlobal * 0.12 + seed * 0.7) * 1.35 + knotWhorl;
        const rib = Math.sin(phase);
        const dRib = Math.cos(phase);
        const microCrack =
          baseR >= 3.2 &&
          rib < -0.54 &&
          hash2d(Math.floor(uGlobal * 0.35 + seed), Math.floor(upSigned + 24)) > 0.15;
        const fineSeam = baseR >= 1.9 && baseR < 3.2 && rib < -0.76;

        const dryAir = y < waterY - 2;
        const capillaryWet = dryAir && y >= waterY - 7;
        const cNorm = Math.max(0, Math.min(1, crossNorm + woodBayer));
        let baseCol = '#4a3a2d';
        if (edgeDist < 0.85 && crossNorm > 0.54) {
          // Cool deep-forest underside rim bounce vs dark crevice outline
          baseCol = depthPlane === 0 ? '#262b2a' : depthPlane === 3 ? '#0a0e0e' : '#121918';
        } else if (edgeDist < 0.95 && crossNorm < 0.18 && dryAir && !capillaryWet && depthPlane >= 2) {
          // Crisp sunlit warm ivory crest bevel for 3D cylindrical volume
          baseCol = depthPlane === 3 ? '#eadcc4' : '#ddd0b6';
        } else if (microCrack || fineSeam) {
          // Deep recessed helical bark gully (2-3px charcoal-umber chasm)
          baseCol = depthPlane === 0 ? '#2f2722' : rib < -0.76 ? '#0d0907' : '#1b120d';
        } else if (!dryAir || capillaryWet) {
          // Wet capillary soaking band & submerged bogwood: glossy espresso-umber
          if (capillaryWet && Math.abs(y - (waterY - 3)) <= 1 && rib > 0.35 && cNorm < 0.45) {
            baseCol = '#7a6958'; // subtle wet sheen glint right above meniscus
          } else if (cNorm < 0.25 && rib > 0.18) {
            baseCol = dRib > 0 ? '#5e4836' : '#4a3728';
          } else if (cNorm < 0.58) {
            baseCol = rib > 0 ? '#3e2d21' : '#2c1f16';
          } else {
            baseCol = rib > 0.1 ? '#211914' : '#13110f';
          }
        } else if (cNorm < 0.22) {
          // Wabi-sabi weathered ash-silver & pale warm lichen-taupe dry deadwood crest
          if (rib > 0.16 && dRib > 0.1) {
            baseCol = depthPlane === 3 ? '#e5d8c0' : depthPlane === 1 ? '#8b7f6d' : '#d6cab4';
          } else if (rib > -0.22) {
            baseCol = depthPlane === 1 ? '#726453' : dRib > -0.15 ? '#b6a78f' : '#8f7e66';
          } else {
            baseCol = '#5c4b3b';
          }
        } else if (cNorm < 0.46) {
          baseCol = rib > 0.24 ? (dRib > 0 ? '#a19077' : '#7e6d58') : rib > -0.3 ? '#685746' : '#4a3a2d';
        } else if (cNorm < 0.74) {
          baseCol = rib > 0.18 ? '#554334' : rib > -0.35 ? '#3d2e22' : '#281e18';
        } else {
          // Cool forest ambient bounce on underside to eliminate flat muddy brown
          baseCol = depthPlane === 3 ? '#141918' : rib > 0.25 ? '#2a241f' : '#191d1c';
        }

        if (depthPlane === 0) {
          ctx.fillStyle = blendHexRgb(baseCol, mistRgb, 0.58);
        } else if (depthPlane === 1) {
          ctx.fillStyle = blendHexRgb(baseCol, mistRgb, 0.25);
        } else {
          ctx.fillStyle = baseCol;
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
    uAccum += len;
  }
}

/**
 * Carves small weathered knothole cavities into thick ancient bogwood trunks.
 */
function carveWoodHollow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number): void {
  const minX = Math.max(1, Math.floor(cx - rx - 2));
  const maxX = Math.min(WORLD_W - 2, Math.ceil(cx + rx + 2));
  const minY = Math.max(1, Math.floor(cy - ry - 2));
  const maxY = Math.min(WORLD_H - 2, Math.ceil(cy + ry + 2));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const d = dx * dx + dy * dy + Math.sin(x * 0.7 + y * 0.4) * 0.14;
      if (d < 0.78) {
        ctx.fillStyle = '#0b0705';
        ctx.fillRect(x, y, 1, 1);
      } else if (d < 1.05 && dy > 0.1) {
        ctx.fillStyle = '#a89982';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

/**
 * Carves an authentic see-through weathered cleft/split through a colossal gnarled trunk so backdrop mist shows inside.
 */
function carveWoodWindow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number
): void {
  const cosA = Math.cos(-angle);
  const sinA = Math.sin(-angle);
  const bound = Math.ceil(Math.max(rx, ry)) + 4;
  const minX = Math.max(1, Math.floor(cx - bound));
  const maxX = Math.min(WORLD_W - 2, Math.ceil(cx + bound));
  const minY = Math.max(1, Math.floor(cy - bound));
  const maxY = Math.min(WORLD_H - 2, Math.ceil(cy + bound));

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const ox = x - cx;
      const oy = y - cy;
      const lx = (ox * cosA - oy * sinA) / Math.max(1.5, rx);
      const ly = (ox * sinA + oy * cosA) / Math.max(1.2, ry);
      const wobble = Math.sin(lx * 3.1 + cy * 0.2) * 0.14 + Math.cos(ly * 2.7 - cx * 0.15) * 0.1;
      const d = lx * lx + ly * ly + wobble;
      if (d < 0.64) {
        ctx.clearRect(x, y, 1, 1);
      } else if (d < 0.96) {
        ctx.fillStyle = ly > 0.15 ? '#0c0705' : '#241912';
        ctx.fillRect(x, y, 1, 1);
      } else if (d < 1.18 && Math.abs(ly) > 0.35) {
        ctx.fillStyle = ly < 0 ? '#786752' : '#b5a68e';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

/**
 * Draws a continuously coiling calligraphy-like bonsai bough or rock-hugging root through spline guide anchors.
 */
function paintCoiledBranch(
  ctx: CanvasRenderingContext2D,
  anchors: Array<{ x: number; y: number; r?: number }>,
  rStart: number,
  rEnd: number,
  waterY: number,
  seed: number,
  whipAmp = 4.2,
  splinterEnds = true,
  depthPlane: RockDepthPlane = 2,
  mood: BackdropMood = 'emerald_mist',
  canvasW = WORLD_W
): void {
  if (anchors.length < 2) return;
  const nodes: WoodNode[] = [];
  const subPerSeg = 4;
  const totalSegs = anchors.length - 1;

  for (let i = 0; i < totalSegs; i++) {
    const p0 = anchors[Math.max(0, i - 1)];
    const p1 = anchors[i];
    const p2 = anchors[i + 1];
    const p3 = anchors[Math.min(totalSegs, i + 2)];

    const limit = i === totalSegs - 1 ? subPerSeg : subPerSeg - 1;
    for (let s = 0; s <= limit; s++) {
      const t = s / subPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      let px =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      let py =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);

      const g = (i + t) / totalSegs;
      const sinEnv = Math.sin(g * Math.PI);
      px += Math.cos(g * Math.PI * 2.5 + seed) * whipAmp * 0.45 * sinEnv;
      py += Math.sin(g * Math.PI * 3.0 + seed * 1.4) * whipAmp * sinEnv;

      let r = rStart + (rEnd - rStart) * Math.pow(g, 0.85);
      if (p1.r !== undefined && p2.r !== undefined) {
        r = p1.r + (p2.r - p1.r) * t;
      }
      r += Math.sin(g * Math.PI * 3.2 + seed) * Math.min(1.4, r * 0.16);
      nodes.push({ x: px, y: py, r: Math.max(0.65, r) });
    }
  }
  paintCraggyWoodSpine(ctx, nodes, waterY, seed, splinterEnds, depthPlane, mood, canvasW);
}

/**
 * Draws sinuous, twisting deadwood spiderwood prongs & forked root tendrils ending in sharp 1px splinters.
 */
function paintJaggedTwig(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  angle: number,
  length: number,
  r0: number,
  waterY: number,
  seed: number,
  depth = 1,
  depthPlane: RockDepthPlane = 2,
  mood: BackdropMood = 'emerald_mist',
  canvasW = WORLD_W
): void {
  const segs = 6;
  const nodes: WoodNode[] = [{ x: x0, y: y0, r: r0 }];
  let cx = x0;
  let cy = y0;
  let curAng = angle;
  const curlDir = hash2d(seed, 31) > 0.5 ? 1 : -1;

  for (let i = 1; i <= segs; i++) {
    const k = i / segs;
    const kink =
      curlDir * Math.sin(k * Math.PI * 1.6 + seed * 0.3) * 0.34 +
      (hash2d(seed + i * 19, Math.round(x0 + y0)) - 0.5) * 0.44;
    curAng += kink;
    const stepL = (length / segs) * (0.78 + hash2d(seed + i * 37, 5) * 0.44);
    cx += Math.cos(curAng) * stepL;
    cy += Math.sin(curAng) * stepL;
    const r = Math.max(0.65, r0 * (1 - k * 0.88));
    nodes.push({ x: cx, y: cy, r });

    if (depth > 0 && i === 3 && length > 18) {
      const sideSign = -curlDir;
      paintJaggedTwig(
        ctx,
        cx,
        cy,
        curAng + sideSign * 0.62,
        length * 0.54,
        r * 0.74,
        waterY,
        seed + 77,
        depth - 1,
        depthPlane,
        mood,
        canvasW
      );
    }
  }
  paintCraggyWoodSpine(ctx, nodes, waterY, seed, true, depthPlane, mood, canvasW);
}

function getBackdropStops(mood: BackdropMood, _isEmpty = false): [string, string, string, string, string] {
  switch (mood) {
    case 'azure_cavern':
      return ['#061426', '#0d2b47', '#184e75', '#236f99', '#0b243b'];
    case 'amber_amazon':
      return ['#1c1208', '#3d2610', '#6b4319', '#8e5c24', '#291a0b'];
    case 'starlight_grotto':
      return ['#08081e', '#15133a', '#24205c', '#312a73', '#100e29'];
    case 'emerald_mist':
    default:
      return ['#0a1f19', '#143c30', '#23624e', '#2f7a62', '#122f26'];
  }
}

/**
 * Rich Multi-Layer Atmospheric World Backdrops (720x380):
 * 4 distinct scenic compositions (Emerald Forest, Azure Canyon Gorge, Amber Wetland, Starlight Grotto)
 * rendered immediately in Step 1 empty vessel and harmonizing with Steps 2-7 & Play Mode.
 */
function bakeBackgroundCanopy(
  rng: () => number,
  buildStage: GenesisBuildStage,
  waterY: number,
  mood: BackdropMood
): HTMLCanvasElement {
  const bgW = WORLD_W + 80;
  const c = makePixelCanvas(bgW, WORLD_H);
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const isEmpty = buildStage === 'empty';
  const bayer4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];
  const stops = getBackdropStops(mood, isEmpty);

  for (let y = 0; y < WORLD_H; y++) {
    const f = Math.min(3.999, (y / WORLD_H) * 4.0);
    const idx = Math.floor(f);
    const frac = f - idx;
    for (let x = 0; x < bgW; x++) {
      const th = (bayer4[y & 3][x & 3] + 0.5) / 16.0;
      ctx.fillStyle = frac > th ? stops[idx + 1] : stops[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // Bayer-dithered feathered ellipse: silky atmospheric glows, sun discs & aurora wisps without concentric banding
  const paintDitheredEllipse = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rgbStr: string,
    peakAlpha: number
  ) => {
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(bgW - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(WORLD_H - 1, Math.ceil(cy + ry));
    ctx.fillStyle = `rgba(${rgbStr}, ${peakAlpha.toFixed(3)})`;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / Math.max(1, rx);
        const dy = (y - cy) / Math.max(1, ry);
        const falloff = 1 - (dx * dx + dy * dy);
        if (falloff <= 0) continue;
        const th = (bayer4[y & 3][x & 3] + 0.5) / 16.0;
        if (falloff * falloff > th * 0.92) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  };

  // Soft organic lobed canopy crown cluster (replaces spiky blade streaks)
  const paintCanopyCluster = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    darkCol: string,
    midCol: string,
    litCol: string
  ) => {
    const x0 = Math.max(0, Math.floor(cx - rx - 3));
    const x1 = Math.min(bgW - 1, Math.ceil(cx + rx + 3));
    const y0 = Math.max(0, Math.floor(cy - ry - 3));
    const y1 = Math.min(WORLD_H - 1, Math.ceil(cy + ry + 3));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const lobe = Math.sin(x * 0.16 + y * 0.08) * 0.16 + Math.cos(x * 0.09 - y * 0.14) * 0.12;
        const d = nx * nx + ny * ny + lobe;
        if (d > 1.0) continue;
        const th = (bayer4[y & 3][x & 3] + 0.5) / 16.0;
        if (d > 0.78 && th > 0.55) continue; // Feathered leaf edge pixels
        if (ny < -0.28 && nx < 0.25) ctx.fillStyle = litCol;
        else if (ny < 0.25) ctx.fillStyle = midCol;
        else ctx.fillStyle = darkCol;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  };

  const paintSilhouetteRidge = (
    heights: number[],
    bodyCol: string,
    litFaceCol: string,
    seedBase: number,
    jagAmp: number
  ) => {
    const step = bgW / (heights.length - 1);
    for (let x = 0; x < bgW; x++) {
      const idx = Math.min(heights.length - 2, Math.floor(x / step));
      const t = (x - idx * step) / step;
      const baseTop =
        heights[idx] +
        (heights[idx + 1] - heights[idx]) * t +
        Math.sin(x * 0.055 + seedBase) * jagAmp +
        Math.cos(x * 0.14 - seedBase) * (jagAmp * 0.4);
      const topY = Math.max(8, Math.round(baseTop));
      const shadeH = Math.min(18, Math.max(4, Math.round(8 + Math.sin(x * 0.05 + seedBase) * 5)));
      ctx.fillStyle = litFaceCol;
      ctx.fillRect(x, topY, 1, shadeH);
      ctx.fillStyle = bodyCol;
      ctx.fillRect(x, topY + shadeH, 1, WORLD_H - topY - shadeH);
    }
  };

  if (mood === 'azure_cavern') {
    // Glacial Azure Canyon Gorge: smooth borderless mountain slopes + gossamer wispy waterfall ribbons
    paintDitheredEllipse(bgW * 0.5, 118, 280, 96, '138, 226, 255', 0.12);
    paintSilhouetteRidge([172, 124, 152, 116, 178, 128, 146, 168], '#113854', '#1a4c70', 11, 5.2);

    // 3 thin crooked silky distant waterfall filaments (zero thick vertical bars)
    const fallY1 = Math.max(252, waterY + 14);
    for (let strand = 0; strand < 3; strand++) {
      const baseX = 330 + strand * 11;
      const yStart = 90 + strand * 8;
      for (let y = yStart; y < fallY1; y++) {
        const p = (y - yStart) / Math.max(1, fallY1 - yStart);
        const sx = Math.round(baseX + Math.sin(y * 0.08 + strand * 1.4) * 1.6 + p * (strand - 1) * 3.5);
        ctx.fillStyle = y % 3 === 0 ? 'rgba(204, 248, 255, 0.34)' : 'rgba(132, 222, 252, 0.2)';
        ctx.fillRect(sx, y, strand === 1 ? 2 : 1, 1);
      }
    }
    paintDitheredEllipse(342, fallY1 - 6, 36, 14, '175, 242, 255', 0.2);

    paintSilhouetteRidge([92, 68, 118, 226, 238, 134, 78, 96], '#092238', '#123654', 37, 6.2);

    ctx.fillStyle = 'rgba(34, 92, 126, 0.72)';
    for (let i = 0; i < 10; i++) {
      const lx = 44 + i * 68 + rng() * 18;
      const len = 38 + rng() * 54;
      for (let y = 0; y < len; y++) {
        ctx.fillRect(Math.round(lx + Math.sin(y * 0.06 + i) * 4.2), y, 1, 1);
      }
    }
  } else if (mood === 'amber_amazon') {
    // Warm Afternoon Golden Amazon: silky Bayer-dithered sunset halo + asymmetric organic wetland trees
    const sunCx = Math.round(bgW * 0.56);
    paintDitheredEllipse(sunCx, 108, 136, 98, '255, 206, 112', 0.16);
    paintDitheredEllipse(sunCx, 104, 64, 52, '255, 236, 168', 0.18);

    paintSilhouetteRidge([228, 212, 232, 216, 222, 206, 226], '#3a230e', '#4d3014', 53, 4.0);

    // Organic, varied-thickness cypress & mangrove trunks (soft dappled shading, NO glowing edge lines!)
    const mangroves = [
      { x: 48, r: 19, col: '#241407', mid: '#38210c', lit: '#543518', lean: 14 },
      { x: 146, r: 9, col: '#3a220d', mid: '#4e2f12', lit: '#6b431c', lean: -9 },
      { x: 262, r: 14, col: '#2c1908', mid: '#42270f', lit: '#5e3a19', lean: 11 },
      { x: 444, r: 8, col: '#40260e', mid: '#563415', lit: '#734820', lean: -12 },
      { x: 562, r: 16, col: '#2d1a09', mid: '#422810', lit: '#5e3b1b', lean: -14 },
      { x: 678, r: 21, col: '#221206', mid: '#331d0a', lit: '#4b2d13', lean: -10 },
    ];
    for (let m = 0; m < mangroves.length; m++) {
      const mg = mangroves[m];
      for (let y = 0; y < WORLD_H; y++) {
        const ny = y / WORLD_H;
        const flare = ny > 0.65 ? Math.pow((ny - 0.65) / 0.35, 1.35) * (mg.r * 0.65) : 0;
        const w = Math.max(3, Math.round(mg.r + flare));
        const sway = Math.sin(y * 0.022 + m * 1.7) * 9 + ny * mg.lean;
        const cx = Math.round(mg.x + sway);
        ctx.fillStyle = mg.col;
        ctx.fillRect(cx - w, y, w * 2, 1);
        ctx.fillStyle = mg.mid;
        ctx.fillRect(cx - w + 1, y, Math.max(2, Math.round(w * 0.85)), 1);
        if (y < 210) {
          ctx.fillStyle = mg.lit;
          ctx.fillRect(cx - w, y, Math.max(1, Math.round(w * 0.25)), 1);
        }
      }
      if (mg.r >= 13) {
        paintCanopyCluster(mg.x + mg.lean * 0.2, 20 + (m % 3) * 14, 52, 26, '#261708', '#3e270f', '#583918');
      }
    }

    ctx.fillStyle = 'rgba(92, 63, 24, 0.72)';
    for (let i = 0; i < 16; i++) {
      const lx = 26 + i * 44 + rng() * 14;
      const len = 48 + rng() * 72;
      for (let y = 0; y < len; y++) {
        const ox = Math.sin(y * 0.055 + i) * 4.8;
        ctx.fillRect(Math.round(lx + ox), y, 1, 1);
      }
    }
    for (let p = 0; p < 34; p++) {
      const px = Math.round(rng() * bgW);
      const py = Math.round(24 + rng() * 230);
      ctx.fillStyle = p % 3 === 0 ? 'rgba(255, 232, 152, 0.5)' : 'rgba(255, 198, 92, 0.3)';
      ctx.fillRect(px, py, 1, 1);
    }
  } else if (mood === 'starlight_grotto') {
    // Mystic Bioluminescent Grotto: silky Bayer-dithered aurora curve + conical stalactites + soft glow mushroom specks
    paintDitheredEllipse(bgW * 0.44, 102, 260, 56, '132, 138, 255', 0.16);
    paintDitheredEllipse(bgW * 0.62, 136, 210, 42, '84, 224, 232', 0.09);

    paintSilhouetteRidge([194, 152, 178, 144, 186, 158, 174, 192], '#171340', '#25205c', 71, 5.2);
    paintSilhouetteRidge([244, 224, 248, 236, 252, 222, 238], '#110e30', '#1d184d', 89, 4.0);

    // Tapered organic cave ceiling & conical stalactites
    for (let x = 0; x < bgW; x++) {
      const arch = 22 - Math.sin((x / bgW) * Math.PI) * 11 + Math.sin(x * 0.035) * 5;
      ctx.fillStyle = '#0d0b24';
      ctx.fillRect(x, 0, 1, Math.max(6, Math.round(arch)));
    }
    for (let st = 0; st < 16; st++) {
      const sx = 28 + st * 44 + Math.round((rng() - 0.5) * 18);
      const baseR = 4 + Math.round(rng() * 5);
      const len = 18 + Math.round(rng() * 26);
      for (let dy = 0; dy < len; dy++) {
        const wNow = Math.max(1, Math.round(baseR * (1 - dy / len)));
        ctx.fillStyle = dy < len * 0.5 ? '#100e2b' : '#18143d';
        ctx.fillRect(sx - wNow, dy + 8, wNow * 2, 1);
      }
    }

    for (let s = 0; s < 58; s++) {
      const sx = Math.round(rng() * bgW);
      const sy = Math.round(28 + rng() * 225);
      ctx.fillStyle = s % 3 === 0 ? '#9ef7ff' : s % 3 === 1 ? '#d8e4ff' : '#d8a6ff';
      ctx.fillRect(sx, sy, 1, 1);
    }
    // Organic tiny distant bioluminescent mushrooms with circular Bayer-dithered haloes (no boxes!)
    const farMush = [138, 242, 344, 456, 564, 654];
    for (let m = 0; m < farMush.length; m++) {
      const mx = farMush[m];
      const my = 228 + (m % 3) * 14;
      const isCyan = m % 2 === 0;
      paintDitheredEllipse(mx, my - 3, 12, 9, isCyan ? '104, 242, 228' : '198, 142, 255', 0.16);
      ctx.fillStyle = isCyan ? '#68f2e4' : '#c68eff';
      ctx.fillRect(mx - 2, my - 3, 5, 1);
      ctx.fillRect(mx - 1, my - 4, 3, 1);
      ctx.fillRect(mx + 3, my - 1, 2, 1);
    }
  } else {
    // Emerald Mist (🌿 晨雾翡翠林): silky dithered morning mist + varied-width asymmetric rainforest trunks + lush organic crowns
    paintDitheredEllipse(bgW * 0.42, 92, 260, 74, '128, 228, 192', 0.13);
    paintSilhouetteRidge([214, 192, 218, 198, 224, 188, 210], '#133a2f', '#1d5444', 21, 4.5);

    const treeSpecs = [
      { x: 34, w: 28, shade: '#0d2922', mid: '#14382f' },
      { x: 132, w: 14, shade: '#13372d', mid: '#1c4d3f' },
      { x: 268, w: 22, shade: '#0e2d25', mid: '#184237' },
      { x: 432, w: 12, shade: '#153b31', mid: '#205647' },
      { x: 564, w: 26, shade: '#0d2922', mid: '#163d33' },
      { x: 682, w: 18, shade: '#12332a', mid: '#1c4b3e' },
    ];
    for (let ti = 0; ti < treeSpecs.length; ti++) {
      const tr = treeSpecs[ti];
      for (let y = 0; y < WORLD_H; y++) {
        const ny = y / WORLD_H;
        const flare = ny > 0.68 ? Math.pow((ny - 0.68) / 0.32, 1.35) * (tr.w * 0.48) : 0;
        const tw = Math.round(tr.w + flare);
        const sway = Math.sin(y * 0.02 + ti * 1.9) * 7;
        const leftX = Math.round(tr.x - tw * 0.5 + sway);
        ctx.fillStyle = tr.shade;
        ctx.fillRect(leftX, y, tw, 1);
        ctx.fillStyle = tr.mid;
        ctx.fillRect(leftX, y, Math.max(2, Math.round(tw * 0.32)), 1);
      }
      if (tr.w >= 18) {
        paintCanopyCluster(tr.x, 18 + (ti % 3) * 10, 48, 24, '#0f3026', '#184638', '#25614e');
      }
    }

    // Top organic canopy foliage clusters framing upper corners (no spiky sawtooth blades!)
    const crowns = [
      [58, 12, 46, 22],
      [196, 8, 42, 18],
      [334, 14, 38, 16],
      [496, 10, 44, 20],
      [632, 12, 48, 22],
    ];
    for (const [cx, cy, rx, ry] of crowns) {
      paintCanopyCluster(cx, cy, rx, ry, '#103228', '#1b4b3c', '#296954');
    }

    ctx.fillStyle = 'rgba(27, 74, 59, 0.78)';
    for (let i = 0; i < 14; i++) {
      const lx = 30 + i * 50 + rng() * 16;
      const len = 48 + rng() * 78;
      for (let y = 0; y < len; y++) {
        const ox = Math.sin(y * 0.05 + i) * 5.0;
        ctx.fillRect(Math.round(lx + ox), y, 1, 1);
      }
    }
  }

  // Soft grounded lower-glass horizon shadow so empty Step 1 looks deep and settled
  const botGrad = ctx.createLinearGradient(0, WORLD_H - 74, 0, WORLD_H);
  botGrad.addColorStop(0, 'rgba(4, 10, 10, 0)');
  botGrad.addColorStop(1, 'rgba(4, 10, 10, 0.52)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, WORLD_H - 74, bgW, 74);

  return c;
}

export function paintMossCluster(
  ctx: CanvasRenderingContext2D,
  surfaceMask: Uint8Array,
  cx: number,
  cy: number,
  targetLayer: 1 | 2,
  radius: number,
  rng: () => number = Math.random,
  waterYLimit: number = WATER_Y
): boolean {
  let painted = 0;
  const rCeil = Math.ceil(radius) + 5;
  for (let dy = -rCeil; dy <= rCeil; dy++) {
    const py = Math.round(cy + dy);
    if (py < 2 || py >= waterYLimit - 2) continue;
    for (let dx = -rCeil; dx <= rCeil; dx++) {
      const px = Math.round(cx + dx);
      if (px < 2 || px >= WORLD_W - 2) continue;
      const maskVal = surfaceMask[py * WORLD_W + px];
      const allowOverhang =
        dy <= 1 && surfaceMask[Math.min(WORLD_H - 1, py + 2) * WORLD_W + px] === targetLayer;
      if (maskVal !== targetLayer && !allowOverhang) continue;

      const angle = Math.atan2(dy, dx);
      const lobeMod = Math.sin(angle * 3 + cx * 0.1) * 1.6 + Math.cos(angle * 5 - cy * 0.08) * 1.0;
      const dist = Math.hypot(dx, dy * 1.18);
      if (dist > radius + lobeMod + (rng() - 0.45) * 2.2) continue;

      const topBias = -dy / Math.max(1, radius);
      const bayerShift = (((px & 1) << 1) ^ (py & 1)) * 0.09 - 0.135;
      const velvetBias = topBias + bayerShift;
      const noise = rng();
      if (dy >= radius * 0.46) {
        // Raised cushion underside + subtle contact shadow onto wood/stone
        ctx.fillStyle = dy >= radius * 0.66 ? 'rgba(7, 20, 13, 0.78)' : PALETTE.moss.shadow;
      } else if (velvetBias > 0.36 && noise > 0.28) {
        ctx.fillStyle = noise > 0.72 ? PALETTE.moss.dew : PALETTE.moss.tip;
      } else if (velvetBias > -0.12) {
        ctx.fillStyle = noise > 0.28 ? PALETTE.moss.bright : PALETTE.moss.mid;
      } else {
        ctx.fillStyle = noise > 0.4 ? PALETTE.moss.mid : PALETTE.moss.dark;
      }
      ctx.fillRect(px, py, 1, 1);
      painted++;

      // Tiny upright velvety moss sporophyte stalks along sunlit upper cushion crest
      if (topBias > 0.56 && dy <= -1 && py > 5 && rng() < 0.085) {
        const stalkH = rng() > 0.55 ? 3 : 2;
        ctx.fillStyle = PALETTE.moss.mid;
        ctx.fillRect(px, py - 1, 1, 1);
        if (stalkH >= 3) {
          ctx.fillStyle = PALETTE.moss.bright;
          ctx.fillRect(px, py - 2, 1, 1);
        }
        ctx.fillStyle = rng() > 0.45 ? '#d9f07a' : PALETTE.moss.dew;
        ctx.fillRect(px, py - stalkH, 1, 1);
      }

      // Delicate draping moss tendrils along lower fringes
      if (dy >= 0 && dy <= 2 && rng() < 0.42) {
        const dripLen = 3 + Math.floor(rng() * 7);
        let vx = px;
        for (let dl = 1; dl <= dripLen; dl++) {
          const dyTip = py + dl;
          if (dyTip >= waterYLimit - 2) break;
          if (dl % 3 === 0 && rng() < 0.45) vx += rng() < 0.5 ? -1 : 1;
          ctx.fillStyle = dl >= dripLen - 1 ? PALETTE.moss.shadow : dl <= 2 ? PALETTE.moss.bright : PALETTE.moss.dark;
          ctx.fillRect(Math.max(2, Math.min(WORLD_W - 2, vx)), dyTip, 1, 1);
        }
      }
    }
  }
  return painted > 0;
}

/**
 * Paints undulating velvety emerald dwarf hairgrass / HC Cuba carpet patches
 * hugging the riverbed sand contour when 'carpet' flora is active.
 */
function paintUnderwaterCarpet(
  ctx: CanvasRenderingContext2D,
  sandProfile: Float32Array,
  rng: () => number
): void {
  const patches: Array<[number, number]> = [
    [96, 152],
    [248, 336],
    [408, 496],
    [536, 594],
  ];
  for (const [xStart, xEnd] of patches) {
    for (let x = xStart; x <= xEnd; x++) {
      const sy = Math.round(sandProfile[x]);
      const edgeT = Math.min((x - xStart) / 14, (xEnd - x) / 14, 1);
      const tuftH = Math.max(1, Math.round((2.4 + Math.sin(x * 0.42) * 1.6 + rng() * 1.3) * edgeT));
      // Grounded 1px soil contact shadow beneath dwarf hairgrass carpet
      ctx.fillStyle = 'rgba(7, 16, 12, 0.48)';
      ctx.fillRect(x, sy + 1, 1, 1);
      for (let h = 0; h < tuftH; h++) {
        const py = sy - h;
        const dither = ((x + py) & 1) === 0;
        ctx.fillStyle =
          h === tuftH - 1
            ? dither || rng() > 0.48
              ? PALETTE.carpet.tip
              : PALETTE.carpet.bright
            : h === 0
              ? PALETTE.carpet.dark
              : PALETTE.carpet.mid;
        ctx.fillRect(x, py, 1, 1);
      }
    }
  }
}

function buildSurfaceMask(midCanvas: HTMLCanvasElement, frontCanvas: HTMLCanvasElement, waterY: number): Uint8Array {
  const mask = new Uint8Array(WORLD_W * WORLD_H);
  const midCtx = midCanvas.getContext('2d');
  const frontCtx = frontCanvas.getContext('2d');
  if (!midCtx || !frontCtx) return mask;

  const midData = midCtx.getImageData(0, 0, WORLD_W, WORLD_H).data;
  const frontData = frontCtx.getImageData(0, 0, WORLD_W, WORLD_H).data;

  const isSolid = (buf: Uint8ClampedArray, x: number, y: number): boolean => {
    if (x < 0 || x >= WORLD_W || y < 0 || y >= WORLD_H) return false;
    return buf[(y * WORLD_W + x) * 4 + 3] > 120;
  };

  for (let y = 10; y < waterY - 3; y++) {
    for (let x = 4; x < WORLD_W - 4; x++) {
      const idx = y * WORLD_W + x;
      if (isSolid(frontData, x, y)) {
        let airAbove = false;
        for (let up = 1; up <= 8; up++) {
          if (!isSolid(frontData, x, y - up)) {
            airAbove = true;
            break;
          }
        }
        const supportBelow = isSolid(frontData, x, y + 3) || isSolid(frontData, x, y + 6);
        if (airAbove && supportBelow) mask[idx] = 2;
      } else if (isSolid(midData, x, y)) {
        let airAbove = false;
        for (let up = 1; up <= 8; up++) {
          if (!isSolid(midData, x, y - up)) {
            airAbove = true;
            break;
          }
        }
        const supportBelow = isSolid(midData, x, y + 3) || isSolid(midData, x, y + 6);
        if (airAbove && supportBelow) mask[idx] = 1;
      }
    }
  }
  return mask;
}

function getDrainageTonePalette(recipe: WorldRecipe) {
  if (recipe.drainage === 'ceramsite') {
    return {
      gap: '#21100a',
      dark: '#5e2c1b',
      mid: '#87432b',
      warm: '#ad5b3a',
      lit: '#d1784f',
      slate: '#733824',
      slateHi: '#bf6b47',
    };
  }
  if (recipe.drainage === 'coral_gravel') {
    return {
      gap: '#302b24',
      dark: '#8a8272',
      mid: '#b5ad9c',
      warm: '#d1c9b6',
      lit: '#ede6d5',
      slate: '#9c9586',
      slateHi: '#f5efe0',
    };
  }
  return {
    gap: PALETTE.pebble.gap,
    dark: PALETTE.pebble.dark,
    mid: PALETTE.pebble.mid,
    warm: PALETTE.pebble.warm,
    lit: PALETTE.pebble.lit,
    slate: PALETTE.pebble.slate,
    slateHi: '#5b676b',
  };
}

function getSubstrateTonePalette(recipe: WorldRecipe) {
  if (recipe.substrate === 'river_sand') {
    return {
      topHi: '#cbb78b',
      topMid: '#ad9a70',
      mid: '#877654',
      dark: '#5e5239',
      soilPellet: '#6b5d43',
      soilMid: '#524632',
      soilDark: '#382f21',
    };
  }
  if (recipe.substrate === 'humus_akadama') {
    return {
      topHi: '#78543a',
      topMid: '#5c3f2b',
      mid: '#452e1e',
      dark: '#2e1e13',
      soilPellet: '#4d3423',
      soilMid: '#302015',
      soilDark: '#1c120b',
    };
  }
  return {
    topHi: PALETTE.sand.pebble,
    topMid: PALETTE.sand.lit,
    mid: PALETTE.sand.mid,
    dark: PALETTE.sand.dark,
    soilPellet: PALETTE.soil.pellet,
    soilMid: PALETTE.soil.mid,
    soilDark: PALETTE.soil.dark,
  };
}

/**
 * Paints a receding 2.5D perspective riverbed floor across Plane 0 (far) and Plane 1 (mid-back)
 * so rocks sit on staggered depth terraces instead of a single flat baseline.
 */
function paintRecedingRiverbed(
  farCtx: CanvasRenderingContext2D | null,
  farW: number,
  midBackCtx: CanvasRenderingContext2D | null,
  midBackW: number,
  sandProfile: Float32Array,
  recipe: WorldRecipe,
  buildStage: GenesisBuildStage
): void {
  if (buildStage === 'empty' || buildStage === 'drainage') return;
  const sPal = getSubstrateTonePalette(recipe);
  const mistRgb = getMoodMistRgb(recipe.backdropMood);

  if (farCtx) {
    for (let fx = 0; fx < farW; fx++) {
      const wx = Math.max(0, Math.min(WORLD_W - 1, fx - FAR_PARALLAX_PAD));
      const frontSandY = Math.round(sandProfile[wx]);
      const horizonY = Math.max(180, frontSandY - 46);
      const span = Math.max(12, frontSandY + 2 - horizonY);
      for (let y = horizonY; y <= frontSandY + 2; y++) {
        const dy = (y - horizonY) / span; // 0 = distant hazy canyon floor -> 1 = nearer floor
        const siltBand = Math.sin(dy * dy * 18 + Math.sin(fx * 0.04) * 1.4);
        const rawCol = siltBand > 0.35 ? sPal.topMid : siltBand > -0.25 ? sPal.mid : sPal.dark;
        const fogMix = Math.max(0.28, 0.72 - dy * 0.44);
        farCtx.fillStyle = blendHexRgb(rawCol, mistRgb, fogMix);
        farCtx.fillRect(fx, y, 1, 1);
      }
      if (hash2d(fx * 3, 71) > 0.96) {
        const py = horizonY + 8 + Math.floor(hash2d(fx, 19) * Math.max(6, span - 14));
        farCtx.fillStyle = blendHexRgb(sPal.dark, mistRgb, 0.45);
        farCtx.fillRect(fx, py, 2, 1);
      }
    }
  }

  if (midBackCtx) {
    for (let mx = 0; mx < midBackW; mx++) {
      const wx = Math.max(0, Math.min(WORLD_W - 1, mx - MIDBACK_PARALLAX_PAD));
      const frontSandY = Math.round(sandProfile[wx]);
      const slopeStartY = Math.max(198, frontSandY - 24);
      const span = Math.max(8, frontSandY + 2 - slopeStartY);
      for (let y = slopeStartY; y <= frontSandY + 2; y++) {
        const dy = (y - slopeStartY) / span;
        const grain = hash2d(mx, y);
        const ripple = Math.sin(y * 0.45 + Math.cos(mx * 0.06) * 2.1);
        const rawCol =
          ripple > 0.48 && grain > 0.45 ? sPal.topHi : grain > 0.5 ? sPal.topMid : grain > 0.2 ? sPal.mid : sPal.dark;
        const fogMix = Math.max(0.08, 0.32 - dy * 0.24);
        midBackCtx.fillStyle = blendHexRgb(rawCol, mistRgb, fogMix);
        midBackCtx.fillRect(mx, y, 1, 1);
      }
    }
  }
}

function paintSubstrateCutaway(
  ctx: CanvasRenderingContext2D,
  sandProfile: Float32Array,
  recipe: WorldRecipe,
  buildStage: GenesisBuildStage,
  drainageFill: number,
  substrateFill: number,
  rng: () => number
): void {
  if (buildStage === 'empty') return;

  const dPal = getDrainageTonePalette(recipe);
  const sPal = getSubstrateTonePalette(recipe);
  const showSubstrate = buildStage !== 'drainage';
  const sFrac = showSubstrate ? Math.max(0.08, Math.min(1, substrateFill)) : 0;
  const colDrainage = new Float32Array(WORLD_W);

  for (let x = 0; x < WORLD_W; x++) {
    const dFrac = sampleDrainageAt(recipe.drainageProfile, x, drainageFill);
    colDrainage[x] = dFrac;
    const syTarget = Math.round(sandProfile[x]);
    const baseDepth = TANK_BOTTOM_Y - syTarget;
    const drainageTop = Math.round(TANK_BOTTOM_Y - Math.max(8, baseDepth * 0.44 * dFrac));
    const showBioInterlayer = dFrac > 0.12;
    const interlayerHeight = showBioInterlayer ? 6 : 0;
    const carbonTop = drainageTop - interlayerHeight;

    ctx.fillStyle = dPal.gap;
    ctx.fillRect(x, drainageTop, 1, TANK_BOTTOM_Y - drainageTop);

    if (showBioInterlayer) {
      if (recipe.activatedCarbon) {
        // 🖤 活性炭过滤夹层：底部细银灰隔水网 + 上方乌黑颗粒炭与冷光晶面
        for (let cy = carbonTop; cy < drainageTop; cy++) {
          if (cy === drainageTop - 1) {
            ctx.fillStyle = x % 2 === 0 ? '#6e828c' : '#3d4c54';
          } else {
            const h = hash2d(x * 3, cy * 5);
            if (h > 0.88) ctx.fillStyle = '#8aa3b0';
            else if (h > 0.68) ctx.fillStyle = '#43555f';
            else if (h > 0.34) ctx.fillStyle = '#182026';
            else ctx.fillStyle = '#090d10';
          }
          ctx.fillRect(x, cy, 1, 1);
        }
      } else {
        // 🍂 原生腐殖护水夹层：底部深棕苔网 + 上方暖琥珀落叶腐殖与金褐碎叶
        for (let cy = carbonTop; cy < drainageTop; cy++) {
          if (cy === drainageTop - 1) {
            ctx.fillStyle = x % 2 === 0 ? '#6b4220' : '#452812';
          } else {
            const h = hash2d(x * 3 + 17, cy * 5 + 9);
            if (h > 0.85) ctx.fillStyle = '#d19242';
            else if (h > 0.56) ctx.fillStyle = '#995a25';
            else if (h > 0.28) ctx.fillStyle = '#6b3b17';
            else ctx.fillStyle = '#3d200d';
          }
          ctx.fillRect(x, cy, 1, 1);
        }
      }
    }

    if (showSubstrate && sFrac > 0.02) {
      const subTop = Math.round(carbonTop - (carbonTop - syTarget) * sFrac);
      const soilStart = Math.round(subTop + (carbonTop - subTop) * 0.54);
      const isAnaerobic = dFrac < 0.42;

      for (let y = subTop; y < carbonTop; y++) {
        if (y < soilStart) {
          const depth = y - subTop;
          const r = hash2d(x, y);
          if (depth <= 1) {
            ctx.fillStyle = r > 0.72 ? sPal.topHi : r > 0.35 ? sPal.topMid : sPal.mid;
          } else if (depth <= 6) {
            ctx.fillStyle = r > 0.68 ? sPal.topMid : r > 0.25 ? sPal.mid : sPal.dark;
          } else {
            ctx.fillStyle = r > 0.45 ? sPal.mid : sPal.dark;
          }
        } else {
          const g = hash2d(Math.floor(x / 2), Math.floor(y / 2));
          if (isAnaerobic && y >= carbonTop - 7 && g > 0.36) {
            ctx.fillStyle = g > 0.72 ? '#1f1824' : '#110e15';
          } else {
            ctx.fillStyle = g > 0.68 ? sPal.soilPellet : g > 0.25 ? sPal.soilMid : sPal.soilDark;
          }
        }
        ctx.fillRect(x, y, 1, 1);
      }

      if (sFrac > 0.88) {
        if (recipe.substrate === 'humus_akadama' && rng() < 0.065) {
          ctx.fillStyle = rng() > 0.4 ? '#8a4e2b' : '#63351d';
          ctx.fillRect(x, subTop - 1, 5, 1);
          ctx.fillStyle = '#a86538';
          ctx.fillRect(x + 1, subTop - 2, 2, 1);
        } else if (rng() < 0.08) {
          ctx.fillStyle = PALETTE.rock.mid;
          ctx.fillRect(x, subTop - 1, 3, 1);
        } else if (rng() < 0.04) {
          ctx.fillStyle = PALETTE.wood.mid;
          ctx.fillRect(x, subTop, 2, 1);
        }
      }
    }
  }

  const drawOvalPebble = (cx: number, cy: number, rx: number, ry: number, tone: number) => {
    const bodyCol =
      tone > 0.75 ? dPal.slate : tone > 0.45 ? dPal.warm : tone > 0.2 ? dPal.mid : dPal.dark;
    const hiCol = tone > 0.75 ? dPal.slateHi : dPal.lit;
    for (let dy = -ry; dy <= ry; dy++) {
      const py = Math.round(cy + dy);
      if (py < TANK_BOTTOM_Y - 24 || py >= TANK_BOTTOM_Y) continue;
      for (let dx = -rx; dx <= rx; dx++) {
        const px = Math.round(cx + dx);
        if (px < 0 || px >= WORLD_W) continue;
        const d = (dx * dx) / (rx * rx + 0.2) + (dy * dy) / (ry * ry + 0.2);
        if (d > 1.0) continue;
        const sy = Math.round(sandProfile[px]);
        const localD = colDrainage[px];
        const minVisibleY = Math.round(TANK_BOTTOM_Y - Math.max(8, (TANK_BOTTOM_Y - sy) * 0.44 * localD));
        if (py < minVisibleY) continue;

        if (dy === -ry && dx <= 0) ctx.fillStyle = hiCol;
        else if (dy >= ry - 0.5 || dx >= rx - 0.5) ctx.fillStyle = dPal.dark;
        else ctx.fillStyle = bodyCol;
        ctx.fillRect(px, py, 1, 1);
      }
    }
  };

  const pebbleRng = createRng(20261207 + recipe.hardscapeVariant * 131 + 97);
  const pebbleCount = Math.round(440 * Math.max(0.15, Math.min(1, drainageFill)));
  for (let i = 0; i < pebbleCount; i++) {
    const px = Math.floor(pebbleRng() * WORLD_W);
    const py = TANK_BOTTOM_Y - 21 + Math.floor(pebbleRng() * 20);
    const rx = 2 + Math.floor(pebbleRng() * 3.2);
    const ry = 1.4 + pebbleRng() * 1.4;
    drawOvalPebble(px, py, rx, ry, pebbleRng());
  }
}

function shiftPolyForCanvas(
  pts: Array<[number, number]>,
  dx: number,
  padX: number,
  canvasW: number
): Array<[number, number]> {
  return pts.map(([x, y]) => {
    if (x <= 10) return [0, y];
    if (x >= WORLD_W - 10) return [canvasW - 1, y];
    return [Math.max(1, Math.min(canvasW - 2, x + dx + padX)), y];
  });
}

function shiftPoly(pts: Array<[number, number]>, dx: number): Array<[number, number]> {
  if (dx === 0) return pts;
  return pts.map(([x, y]) => [Math.max(2, Math.min(WORLD_W - 2, x + dx)), y]);
}

function polyBottomCenter(pts: Array<[number, number]>): { cx: number; baseY: number; rx: number } {
  let minX = 9999;
  let maxX = -9999;
  let maxY = 0;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return {
    cx: (minX + maxX) * 0.5,
    baseY: maxY,
    rx: Math.max(16, (maxX - minX) * 0.52),
  };
}

function darkenUnderwaterCanvas(
  ctx: CanvasRenderingContext2D | null,
  canvasW: number,
  padX: number,
  waterY: number,
  sandProfile: Float32Array
): void {
  if (!ctx) return;
  const img = ctx.getImageData(0, 0, canvasW, WORLD_H);
  const d = img.data;
  for (let y = Math.max(0, waterY - 14); y < WORLD_H; y++) {
    for (let x = 0; x < canvasW; x++) {
      const wx = Math.max(0, Math.min(WORLD_W - 1, x - padX));
      if (y >= sandProfile[wx] - 1) continue;
      const idx = (y * canvasW + x) * 4;
      if (d[idx + 3] < 120) continue;
      const dist = Math.max(0, waterY - y);
      const factor = y >= waterY ? 0.65 : 0.72 + (dist / 14) * 0.28;
      d[idx] = Math.round(d[idx] * factor);
      d[idx + 1] = Math.round(d[idx + 1] * factor);
      d[idx + 2] = Math.round(d[idx + 2] * (factor + 0.04));
    }
  }
  ctx.putImageData(img, 0, 0);
}

function buildHardscapeForRecipe(
  farCtx: CanvasRenderingContext2D | null,
  farW: number,
  midBackCtx: CanvasRenderingContext2D | null,
  midBackW: number,
  midCtx: CanvasRenderingContext2D,
  frontCtx: CanvasRenderingContext2D | null,
  recipe: WorldRecipe,
  waterY: number
): {
  waterfallX: number;
  waterfallTopY: number;
  midMossSpots: Array<[number, number, number]>;
  frontMossSpots: Array<[number, number, number]>;
} {
  const variant = recipe.hardscapeVariant;
  const dx = Math.max(-28, Math.min(28, Math.round(recipe.hardscapeOffsetX)));
  const rStyle = rockStyleFromHardscape(recipe.hardscape);
  const mood = recipe.backdropMood;
  const shiftFar = (pts: Array<[number, number]>) => shiftPolyForCanvas(pts, dx, FAR_PARALLAX_PAD, farW);
  const shiftMidBack = (pts: Array<[number, number]>) => shiftPolyForCanvas(pts, dx, MIDBACK_PARALLAX_PAD, midBackW);
  const shift = (pts: Array<[number, number]>) => shiftPoly(pts, dx);

  let waterfallX = (variant === 1 ? 316 : variant === 2 ? 532 : 84) + dx;
  let waterfallTopY = 114;
  const midMossSpots: Array<[number, number, number]> = [];
  const frontMossSpots: Array<[number, number, number]> = [];

  const paintRockList = (
    ctx: CanvasRenderingContext2D | null,
    w: number,
    plane: RockDepthPlane,
    style: RockVisualStyle,
    items: Array<{ pts: Array<[number, number]>; seed: number; rough: number; shadowOn?: CanvasRenderingContext2D | null }>
  ) => {
    if (!ctx) return;
    for (const r of items) {
      const poly = jaggedRockPoly(r.pts, r.seed, r.rough);
      if (plane >= 1 && plane <= 2) {
        const ao = polyBottomCenter(poly);
        paintGroundContactAO(ctx, ao.cx, ao.baseY, ao.rx, 8, plane === 1 ? 0.45 : 0.54);
      }
      if (r.shadowOn) paintRockCastShadow(r.shadowOn, poly, 5, 6, plane === 3 ? 0.56 : 0.48);
      paintStratifiedRock(ctx, poly, w, WORLD_H, plane, style, r.seed, mood);
    }
  };

  if (recipe.hardscape === 'seiryu_cliff') {
    // ======== SCULPTURE A: AZURE-SLATE 40° ALPINE IWAGUMI PEAKS — 3 RADICALLY DISTINCT COMPOSITIONS ========
    if (variant === 1) {
      // Variant 1 (双峡中瀑): Symmetric Towering V-Shaped Alpine Canyon Flanking Deep Central Waterfall
      waterfallX = 316 + dx;
      waterfallTopY = 108;

      paintRockList(farCtx, farW, 0, 'seiryu', [
        { pts: shiftFar([[216, 154], [286, 94], [352, 98], [424, 152], [438, 286], [202, 286]]), seed: 4101, rough: 6.0 },
        { pts: shiftFar([[2, 114], [74, 72], [148, 134], [176, 284], [2, 284]]), seed: 4108, rough: 6.2 },
        { pts: shiftFar([[488, 128], [568, 74], [634, 116], [634, 284], [468, 284]]), seed: 4115, rough: 6.2 },
      ]);
      paintRockList(midBackCtx, midBackW, 1, 'seiryu', [
        { pts: shiftMidBack([[2, 118], [92, 64], [194, 108], [254, 212], [262, 306], [2, 306]]), seed: 4301, rough: 6.4 },
        { pts: shiftMidBack([[384, 214], [446, 112], [548, 66], [634, 118], [634, 306], [376, 306]]), seed: 4302, rough: 6.4 },
      ]);
      paintRockList(midCtx, WORLD_W, 2, 'seiryu', [
        { pts: shift([[16, 168], [88, 124], [168, 148], [216, 248], [204, 318], [12, 318]]), seed: 4201, rough: 5.5, shadowOn: midCtx },
        { pts: shift([[426, 254], [472, 148], [552, 128], [622, 168], [628, 318], [418, 318]]), seed: 4202, rough: 5.5, shadowOn: midCtx },
      ]);
      paintTalusRubble(midCtx, 234 + dx, 314, 72, 3, 'seiryu', 2, 4251, mood);
      paintTalusRubble(midCtx, 398 + dx, 314, 72, 3, 'seiryu', 2, 4252, mood);
      paintRockList(frontCtx, WORLD_W, 3, 'seiryu', [
        { pts: shift([[2, 224], [48, 194], [88, 242], [116, 334], [2, 334]]), seed: 4501, rough: 4.4, shadowOn: midCtx },
        { pts: shift([[548, 244], [588, 192], [638, 222], [638, 334], [516, 334]]), seed: 4502, rough: 4.4, shadowOn: midCtx },
        { pts: shift([[234, 306], [262, 290], [292, 304], [302, 326], [224, 326]]), seed: 4503, rough: 3.0, shadowOn: midCtx },
        { pts: shift([[342, 304], [372, 288], [402, 304], [412, 326], [332, 326]]), seed: 4504, rough: 3.0, shadowOn: midCtx },
      ]);
      midMossSpots.push([92 + dx, 76, 12], [116 + dx, 136, 13], [548 + dx, 78, 12], [518 + dx, 140, 13]);
      frontMossSpots.push([48 + dx, 200, 12], [588 + dx, 198, 12]);
    } else if (variant === 2) {
      // Variant 2 (右崖幽洞): Towering Right-Anchored 40° Overhanging Peak + Open Left Lagoon
      waterfallX = 532 + dx;
      waterfallTopY = 128;

      paintRockList(farCtx, farW, 0, 'seiryu', [
        { pts: shiftFar([[378, 178], [462, 92], [556, 62], [634, 114], [634, 286], [364, 286]]), seed: 4121, rough: 6.2 },
        { pts: shiftFar([[4, 194], [64, 172], [134, 192], [166, 286], [2, 286]]), seed: 4122, rough: 5.0 },
      ]);
      paintRockList(midBackCtx, midBackW, 1, 'seiryu', [
        { pts: shiftMidBack([[286, 214], [344, 116], [428, 66], [514, 126], [534, 306], [348, 306]]), seed: 4321, rough: 6.6 },
      ]);
      paintRockList(midCtx, WORLD_W, 2, 'seiryu', [
        { pts: shift([[462, 168], [528, 126], [596, 146], [628, 224], [626, 320], [452, 320]]), seed: 4221, rough: 5.4, shadowOn: midCtx },
        { pts: shift([[268, 256], [318, 222], [374, 236], [392, 318], [254, 318]]), seed: 4222, rough: 4.8, shadowOn: midCtx },
        { pts: shift([[116, 284], [156, 266], [202, 278], [216, 318], [102, 318]]), seed: 4223, rough: 4.0, shadowOn: midCtx },
      ]);
      paintTalusRubble(midCtx, 232 + dx, 316, 116, 4, 'seiryu', 2, 4261, mood);
      paintTalusRubble(midCtx, 434 + dx, 316, 86, 3, 'seiryu', 2, 4262, mood);
      paintRockList(frontCtx, WORLD_W, 3, 'seiryu', [
        { pts: shift([[528, 224], [582, 186], [638, 208], [638, 334], [506, 334]]), seed: 4621, rough: 4.6, shadowOn: midCtx },
        { pts: shift([[4, 282], [44, 264], [84, 282], [96, 332], [2, 332]]), seed: 4622, rough: 3.8, shadowOn: midCtx },
        { pts: shift([[208, 306], [238, 290], [272, 304], [280, 326], [198, 326]]), seed: 4623, rough: 3.0, shadowOn: midCtx },
      ]);
      midMossSpots.push([428 + dx, 78, 13], [528 + dx, 134, 13], [322 + dx, 228, 12], [156 + dx, 272, 11]);
      frontMossSpots.push([582 + dx, 192, 13], [44 + dx, 270, 11]);
    } else {
      // Variant 0 (左瀑拱桥): Left-Heavy 40° Alpine Sanctuary + Companion Shoal Right
      waterfallX = 88 + dx;
      waterfallTopY = 132;

      paintRockList(farCtx, farW, 0, 'seiryu', [
        { pts: shiftFar([[2, 118], [58, 62], [126, 112], [194, 224], [212, 284], [2, 284]]), seed: 4101, rough: 6.4 },
        { pts: shiftFar([[488, 174], [556, 118], [634, 142], [634, 286], [472, 286]]), seed: 4404, rough: 5.8 },
      ]);
      paintRockList(midBackCtx, midBackW, 1, 'seiryu', [
        { pts: shiftMidBack([[174, 226], [244, 108], [312, 68], [362, 134], [386, 306], [164, 306]]), seed: 4303, rough: 6.6 },
      ]);
      paintRockList(midCtx, WORLD_W, 2, 'seiryu', [
        { pts: shift([[16, 164], [84, 128], [148, 148], [196, 242], [188, 318], [12, 318]]), seed: 4202, rough: 5.5, shadowOn: midCtx },
        { pts: shift([[392, 248], [442, 224], [496, 238], [516, 318], [382, 318]]), seed: 4288, rough: 4.8, shadowOn: midCtx },
      ]);
      paintTalusRubble(midCtx, 224 + dx, 316, 98, 4, 'seiryu', 2, 4271, mood);
      paintTalusRubble(midCtx, 534 + dx, 316, 76, 3, 'seiryu', 2, 4272, mood);
      paintRockList(frontCtx, WORLD_W, 3, 'seiryu', [
        { pts: shift([[2, 238], [46, 204], [78, 248], [114, 334], [2, 334]]), seed: 4505, rough: 4.5, shadowOn: midCtx },
        { pts: shift([[546, 246], [592, 212], [638, 234], [638, 334], [508, 334]]), seed: 4606, rough: 4.6, shadowOn: midCtx },
        { pts: shift([[198, 304], [228, 286], [262, 304], [274, 326], [184, 326]]), seed: 4707, rough: 3.2, shadowOn: midCtx },
        { pts: shift([[426, 304], [456, 288], [488, 304], [502, 326], [412, 326]]), seed: 4808, rough: 3.2, shadowOn: midCtx },
      ]);
      midMossSpots.push([84 + dx, 134, 13], [146 + dx, 158, 12], [310 + dx, 76, 13], [444 + dx, 230, 12], [554 + dx, 126, 13]);
      frontMossSpots.push([46 + dx, 210, 12], [590 + dx, 218, 12]);
    }
  } else if (recipe.hardscape === 'lava_cavern') {
    // ======== SCULPTURE B: OBSIDIAN COLUMNAR BASALT GROTTO — NATURAL STONE PILLARS & BRIDGES ========
    if (variant === 1) {
      // Variant 1 (双峡中瀑): Twin Volcanic Gorge Columns + Natural Sky Lintel Bridge Over Central Cascade
      waterfallX = 314 + dx;
      waterfallTopY = 108;

      paintRockList(farCtx, farW, 0, 'lava', [
        { pts: shiftFar([[208, 168], [296, 114], [386, 132], [442, 286], [192, 286]]), seed: 5111, rough: 6.2 },
        { pts: shiftFar([[2, 112], [72, 68], [148, 122], [176, 284], [2, 284]]), seed: 5112, rough: 6.6 },
        { pts: shiftFar([[488, 124], [568, 72], [634, 118], [634, 284], [468, 284]]), seed: 5113, rough: 6.6 },
      ]);
      if (farCtx) {
        farCtx.fillStyle = PALETTE.bio.cyanMid;
        for (let i = 0; i < 14; i++) {
          farCtx.fillRect(256 + FAR_PARALLAX_PAD + dx + i * 9, 206 + Math.round(Math.sin(i * 1.1) * 14), 2, 1);
        }
      }
      paintRockList(midBackCtx, midBackW, 1, 'lava', [
        { pts: shiftMidBack([[2, 122], [96, 76], [194, 108], [248, 204], [254, 306], [2, 306]]), seed: 5151, rough: 6.4 },
        { pts: shiftMidBack([[392, 204], [448, 112], [546, 74], [634, 118], [634, 306], [384, 306]]), seed: 5152, rough: 6.4 },
        { pts: shiftMidBack([[178, 114], [278, 86], [358, 88], [456, 118], [426, 148], [208, 146]]), seed: 5153, rough: 4.8 },
      ]);
      paintRockList(midCtx, WORLD_W, 2, 'lava', [
        { pts: shift([[26, 168], [94, 124], [176, 146], [218, 238], [210, 320], [18, 320]]), seed: 5211, rough: 5.8, shadowOn: midCtx },
        { pts: shift([[426, 242], [468, 148], [548, 126], [618, 168], [622, 320], [418, 320]]), seed: 5212, rough: 5.8, shadowOn: midCtx },
      ]);
      paintTalusRubble(midCtx, 238 + dx, 316, 72, 3, 'lava', 2, 5261, mood);
      paintTalusRubble(midCtx, 396 + dx, 316, 72, 3, 'lava', 2, 5262, mood);
      paintCoiledBranch(
        midCtx,
        [
          { x: 194 + dx, y: 136, r: 6.8 },
          { x: 222 + dx, y: 196, r: 4.4 },
          { x: 214 + dx, y: 268, r: 2.2 },
          { x: 228 + dx, y: 316, r: 1.0 },
        ],
        6.8,
        1.0,
        waterY,
        5921,
        3.2,
        true,
        2,
        mood
      );
      paintCoiledBranch(
        midCtx,
        [
          { x: 446 + dx, y: 138, r: 6.6 },
          { x: 416 + dx, y: 198, r: 4.4 },
          { x: 432 + dx, y: 272, r: 2.2 },
          { x: 418 + dx, y: 316, r: 1.0 },
        ],
        6.6,
        1.0,
        waterY,
        5922,
        3.2,
        true,
        2,
        mood
      );
      paintRockList(frontCtx, WORLD_W, 3, 'lava', [
        { pts: shift([[2, 224], [46, 198], [82, 244], [108, 334], [2, 334]]), seed: 5411, rough: 4.6, shadowOn: midCtx },
        { pts: shift([[556, 244], [594, 196], [638, 220], [638, 334], [520, 334]]), seed: 5412, rough: 4.6, shadowOn: midCtx },
      ]);
      midMossSpots.push([94 + dx, 130, 12], [546 + dx, 132, 12], [312 + dx, 94, 12]);
      frontMossSpots.push([46 + dx, 204, 12], [594 + dx, 202, 12]);
    } else if (variant === 2) {
      // Variant 2 (右崖幽洞): Monumental Right Sea-Cave Grotto Overhang Facing Open Left Lagoon
      waterfallX = 528 + dx;
      waterfallTopY = 116;

      paintRockList(farCtx, farW, 0, 'lava', [
        { pts: shiftFar([[318, 148], [442, 84], [568, 72], [634, 118], [634, 286], [306, 286]]), seed: 5131, rough: 6.6 },
        { pts: shiftFar([[4, 186], [76, 162], [148, 186], [176, 286], [2, 286]]), seed: 5132, rough: 5.2 },
      ]);
      if (farCtx) {
        farCtx.fillStyle = PALETTE.bio.cyanMid;
        for (let i = 0; i < 14; i++) {
          farCtx.fillRect(368 + FAR_PARALLAX_PAD + dx + i * 11, 204 + Math.round(Math.sin(i * 0.9) * 14), 2, 1);
        }
      }
      paintRockList(midBackCtx, midBackW, 1, 'lava', [
        { pts: shiftMidBack([[288, 166], [378, 108], [488, 98], [586, 144], [598, 306], [278, 306]]), seed: 5171, rough: 6.2 },
      ]);
      if (midBackCtx) {
        carveCavernHollow(midBackCtx, 412 + dx + MIDBACK_PARALLAX_PAD, 252, 86, 76, midBackW, 296);
        paintCoiledBranch(
          midBackCtx,
          [
            { x: 404 + dx + MIDBACK_PARALLAX_PAD, y: 138, r: 5.4 },
            { x: 418 + dx + MIDBACK_PARALLAX_PAD, y: 204, r: 3.4 },
            { x: 402 + dx + MIDBACK_PARALLAX_PAD, y: 288, r: 1.4 },
          ],
          5.4,
          1.4,
          waterY,
          5931,
          3.2,
          true,
          1,
          mood,
          midBackW
        );
      }
      // Forward irregular natural sea-cave columns & lintel bridge (left buttress + arch crown + right column)
      paintRockList(midCtx, WORLD_W, 2, 'lava', [
        { pts: shift([[268, 224], [306, 152], [352, 146], [368, 248], [362, 320], [254, 320]]), seed: 5231, rough: 5.6, shadowOn: midCtx },
        { pts: shift([[494, 154], [548, 114], [612, 134], [628, 232], [622, 320], [486, 320]]), seed: 5232, rough: 6.0, shadowOn: midCtx },
        { pts: shift([[296, 152], [398, 96], [516, 98], [556, 142], [496, 174], [344, 168]]), seed: 5233, rough: 5.4, shadowOn: midCtx },
        { pts: shift([[104, 282], [148, 262], [198, 276], [214, 318], [92, 318]]), seed: 5234, rough: 4.2, shadowOn: midCtx },
      ]);
      paintTalusRubble(midCtx, 234 + dx, 316, 96, 4, 'lava', 2, 5271, mood);
      paintCoiledBranch(
        midCtx,
        [
          { x: 356 + dx, y: 158, r: 6.6 },
          { x: 334 + dx, y: 218, r: 4.2 },
          { x: 348 + dx, y: 278, r: 2.2 },
          { x: 336 + dx, y: 316, r: 1.0 },
        ],
        6.6,
        1.0,
        waterY,
        5932,
        3.0,
        true,
        2,
        mood
      );
      paintRockList(frontCtx, WORLD_W, 3, 'lava', [
        { pts: shift([[538, 214], [588, 182], [638, 204], [638, 334], [512, 334]]), seed: 5431, rough: 4.8, shadowOn: midCtx },
        { pts: shift([[2, 278], [46, 258], [88, 278], [102, 334], [2, 334]]), seed: 5432, rough: 4.0, shadowOn: midCtx },
      ]);
      midMossSpots.push([398 + dx, 102, 13], [548 + dx, 120, 13], [148 + dx, 268, 11]);
      frontMossSpots.push([588 + dx, 188, 13], [46 + dx, 264, 11]);
    } else {
      // Variant 0 (左瀑拱桥): Left Basalt Cliff + Natural Columnar Cavern Arch Over Glowing Mineral Grotto
      waterfallX = 94 + dx;
      waterfallTopY = 118;

      paintRockList(farCtx, farW, 0, 'lava', [
        { pts: shiftFar([[2, 122], [64, 68], [134, 114], [182, 214], [192, 286], [2, 286]]), seed: 5101, rough: 7.0 },
        { pts: shiftFar([[212, 188], [296, 152], [386, 174], [432, 288], [196, 288]]), seed: 5144, rough: 6.0 },
        { pts: shiftFar([[464, 124], [558, 68], [634, 116], [634, 286], [452, 286]]), seed: 5303, rough: 7.0 },
      ]);
      if (farCtx) {
        farCtx.fillStyle = PALETTE.bio.cyanMid;
        for (let i = 0; i < 16; i++) {
          farCtx.fillRect(248 + FAR_PARALLAX_PAD + dx + i * 9, 212 + Math.round(Math.sin(i * 0.9) * 14), 2, 1);
        }
      }
      paintRockList(midBackCtx, midBackW, 1, 'lava', [
        { pts: shiftMidBack([[152, 168], [256, 132], [364, 128], [468, 158], [496, 306], [142, 306]]), seed: 5188, rough: 6.2 },
      ]);
      if (midBackCtx) {
        carveCavernHollow(midBackCtx, 288 + dx + MIDBACK_PARALLAX_PAD, 254, 78, 72, midBackW, 296);
        carveCavernHollow(midBackCtx, 404 + dx + MIDBACK_PARALLAX_PAD, 250, 56, 66, midBackW, 296);
        paintCoiledBranch(
          midBackCtx,
          [
            { x: 258 + dx + MIDBACK_PARALLAX_PAD, y: 158, r: 5.5 },
            { x: 274 + dx + MIDBACK_PARALLAX_PAD, y: 214, r: 3.4 },
            { x: 262 + dx + MIDBACK_PARALLAX_PAD, y: 288, r: 1.4 },
          ],
          5.5,
          1.4,
          waterY,
          5901,
          3.2,
          true,
          1,
          mood,
          midBackW
        );
      }

      // Natural interlocking volcanic arch constructed from distinct columnar basalt pillars & jagged sky bridge
      paintRockList(midCtx, WORLD_W, 2, 'lava', [
        { pts: shift([[116, 164], [164, 124], [218, 148], [228, 258], [222, 320], [108, 320]]), seed: 5201, rough: 5.8, shadowOn: midCtx },
        { pts: shift([[382, 174], [434, 136], [496, 152], [532, 238], [526, 320], [374, 320]]), seed: 5202, rough: 5.8, shadowOn: midCtx },
        { pts: shift([[154, 146], [244, 102], [336, 94], [434, 122], [472, 158], [412, 182], [296, 158], [186, 184]]), seed: 5203, rough: 5.4, shadowOn: midCtx },
      ]);
      paintTalusRubble(midCtx, 310 + dx, 316, 118, 4, 'lava', 2, 5281, mood);

      paintCoiledBranch(
        midCtx,
        [
          { x: 202 + dx, y: 148, r: 7.2 },
          { x: 226 + dx, y: 206, r: 4.8 },
          { x: 218 + dx, y: 274, r: 2.6 },
          { x: 226 + dx, y: 316, r: 1.1 },
        ],
        7.2,
        1.1,
        waterY,
        5911,
        3.4,
        true,
        2,
        mood
      );
      paintCoiledBranch(
        midCtx,
        [
          { x: 388 + dx, y: 138, r: 7.0 },
          { x: 410 + dx, y: 198, r: 4.6 },
          { x: 428 + dx, y: 270, r: 2.5 },
          { x: 444 + dx, y: 314, r: 1.0 },
        ],
        7.0,
        1.0,
        waterY,
        5912,
        3.4,
        true,
        2,
        mood
      );
      paintCoiledBranch(
        midCtx,
        [
          { x: 286 + dx, y: 118, r: 5.6 },
          { x: 326 + dx, y: 94, r: 3.4 },
          { x: 378 + dx, y: 88, r: 1.3 },
        ],
        5.6,
        1.3,
        waterY,
        5913,
        2.6,
        true,
        2,
        mood
      );
      paintRockList(frontCtx, WORLD_W, 3, 'lava', [
        { pts: shift([[2, 232], [44, 214], [76, 258], [96, 334], [2, 334]]), seed: 5404, rough: 4.8, shadowOn: midCtx },
        { pts: shift([[562, 198], [604, 178], [638, 200], [638, 334], [524, 334]]), seed: 5505, rough: 4.8, shadowOn: midCtx },
        { pts: shift([[228, 306], [254, 294], [282, 304], [292, 326], [216, 326]]), seed: 5606, rough: 3.2, shadowOn: midCtx },
        { pts: shift([[468, 304], [496, 294], [524, 304], [534, 326], [456, 326]]), seed: 5707, rough: 3.2, shadowOn: midCtx },
      ]);
      if (frontCtx) {
        paintCoiledBranch(
          frontCtx,
          [
            { x: 84 + dx, y: 204, r: 5.6 },
            { x: 56 + dx, y: 244, r: 4.2 },
            { x: 44 + dx, y: 294, r: 2.4 },
            { x: 64 + dx, y: 332, r: 1.0 },
          ],
          5.6,
          1.0,
          waterY,
          5919,
          3.2,
          true,
          3,
          mood
        );
      }
      midMossSpots.push([74 + dx, 98, 13], [246 + dx, 112, 14], [326 + dx, 102, 14], [434 + dx, 142, 13], [554 + dx, 102, 13]);
      frontMossSpots.push([46 + dx, 220, 12], [596 + dx, 184, 13]);
    }
  } else {
    // ======== SCULPTURE C: 一木成景・三套真差异景深 (远崖薄雾 + 中后苔石暗枝 + 中景盘龙巨木 + 前景探出爪根) ========
    if (variant === 1) {
      // Variant 1: 双峡中瀑 — 左右峡谷夹峙中轴深潭，苍龙双叉古木凌空横架
      waterfallX = 304 + dx;
      waterfallTopY = 114;

      if (farCtx) {
        paintRockList(farCtx, farW, 0, rStyle, [
          { pts: shiftFar([[4, 108], [98, 92], [192, 134], [224, 288], [2, 288]]), seed: 1011, rough: 5.6 },
          { pts: shiftFar([[224, 120], [304, 108], [392, 122], [412, 288], [216, 288]]), seed: 1451, rough: 4.8 },
          { pts: shiftFar([[414, 132], [508, 96], [634, 114], [634, 288], [398, 288]]), seed: 5051, rough: 5.6 },
        ]);
      }

      if (midBackCtx) {
        paintRockList(midBackCtx, midBackW, 1, rStyle, [
          { pts: shiftMidBack([[148, 206], [204, 184], [254, 214], [268, 304], [134, 304]]), seed: 4041, rough: 4.8 },
          { pts: shiftMidBack([[374, 212], [428, 182], [486, 206], [502, 304], [362, 304]]), seed: 6061, rough: 4.8 },
        ]);
      }

      paintRockList(midCtx, WORLD_W, 2, rStyle, [
        { pts: shift([[18, 224], [84, 198], [148, 226], [166, 318], [14, 318]]), seed: 2021, rough: 4.8, shadowOn: midCtx },
        { pts: shift([[466, 226], [534, 200], [608, 226], [616, 318], [456, 318]]), seed: 6221, rough: 4.6, shadowOn: midCtx },
      ]);
      paintTalusRubble(midCtx, 174 + dx, 316, 56, 4, rStyle, 2, 2811, mood);
      paintTalusRubble(midCtx, 452 + dx, 316, 56, 4, rStyle, 2, 2812, mood);

      // "一木成景" sculptural buttress -> crooked bonsai elbow -> crisp tapering calligraphic tip
      paintWoodCastShadow(
        midCtx,
        [
          { x: 104 + dx, y: 244, r: 23 },
          { x: 204 + dx, y: 158, r: 13 },
          { x: 318 + dx, y: 146, r: 7 },
          { x: 438 + dx, y: 154, r: 3 },
        ],
        6,
        8,
        0.52
      );
      paintCoiledBranch(
        midCtx,
        [
          { x: 84 + dx, y: 256, r: 24.5 },
          { x: 138 + dx, y: 206, r: 16.2 },
          { x: 196 + dx, y: 146, r: 10.8 },
          { x: 274 + dx, y: 126, r: 7.4 },
          { x: 356 + dx, y: 164, r: 4.8 },
          { x: 422 + dx, y: 136, r: 2.5 },
          { x: 462 + dx, y: 112, r: 0.8 },
        ],
        24.5,
        0.8,
        waterY,
        711,
        5.2,
        true,
        2,
        mood
      );
      // Contrasting jagged upward wind-carved jin crown (steep angle & fast taper)
      paintCoiledBranch(
        midCtx,
        [
          { x: 198 + dx, y: 148, r: 6.8 },
          { x: 166 + dx, y: 118, r: 4.0 },
          { x: 144 + dx, y: 92, r: 1.9 },
          { x: 168 + dx, y: 78, r: 0.7 },
        ],
        6.8,
        0.7,
        waterY,
        719,
        4.6,
        true,
        2,
        mood
      );
      // Asymmetric root hierarchy: one thick buttress claw + one slender curling rootlet
      paintCoiledBranch(midCtx, [{ x: 116 + dx, y: 236, r: 11.4 }, { x: 148 + dx, y: 272, r: 5.8 }, { x: 198 + dx, y: 314, r: 1.3 }], 11.4, 1.3, waterY, 713, 4.8, true, 2, mood);
      paintCoiledBranch(midCtx, [{ x: 342 + dx, y: 160, r: 4.2 }, { x: 328 + dx, y: 218, r: 2.5 }, { x: 348 + dx, y: 272, r: 1.4 }, { x: 332 + dx, y: 318, r: 0.7 }], 4.2, 0.7, waterY, 715, 2.8, true, 2, mood);
      paintJaggedTwig(midCtx, 274 + dx, 128, -0.95, 58, 3.2, waterY, 716, 1, 2, mood);
      paintJaggedTwig(midCtx, 224 + dx, 144, -2.35, 28, 2.2, waterY, 717, 1, 2, mood);
      paintJaggedTwig(midCtx, 386 + dx, 152, 0.42, 36, 1.8, waterY, 718, 0, 2, mood);
      carveWoodHollow(midCtx, 138 + dx, 212, 4.4, 2.4);

      if (frontCtx) {
        paintRockList(frontCtx, WORLD_W, 3, rStyle, [
          { pts: shift([[2, 248], [46, 232], [92, 256], [122, 336], [2, 336]]), seed: 7071, rough: 4.2, shadowOn: midCtx },
          { pts: shift([[516, 252], [568, 228], [638, 242], [638, 336], [498, 336]]), seed: 9091, rough: 4.2, shadowOn: midCtx },
          { pts: shift([[198, 308], [226, 294], [254, 308], [264, 328], [186, 328]]), seed: 1012, rough: 3.0, shadowOn: midCtx },
          { pts: shift([[376, 308], [404, 294], [434, 308], [444, 328], [364, 328]]), seed: 1112, rough: 3.0, shadowOn: midCtx },
        ]);
        paintTalusRubble(frontCtx, 132 + dx, 328, 48, 4, rStyle, 3, 3811, mood);
        paintTalusRubble(frontCtx, 486 + dx, 328, 48, 4, rStyle, 3, 3812, mood);
        paintCoiledBranch(
          frontCtx,
          [
            { x: 96 + dx, y: 244, r: 9.2 },
            { x: 64 + dx, y: 266, r: 6.4 },
            { x: 42 + dx, y: 298, r: 3.4 },
            { x: 62 + dx, y: 332, r: 1.4 },
          ],
          9.2,
          1.4,
          waterY,
          7901,
          3.4,
          true,
          3,
          mood
        );
      }

      midMossSpots.push([84 + dx, 202, 13], [218 + dx, 154, 13], [296 + dx, 158, 12], [534 + dx, 204, 13], [368 + dx, 110, 10]);
      frontMossSpots.push([48 + dx, 236, 12], [574 + dx, 232, 13]);
    } else if (variant === 2) {
      // Variant 2: 右崖幽洞 — 左开阔翡翠浅滩，右耸苔藓陡崖岩洞与倒挂巨树
      waterfallX = 532 + dx;
      waterfallTopY = 120;

      if (farCtx) {
        paintRockList(farCtx, farW, 0, rStyle, [
          { pts: shiftFar([[8, 232], [68, 214], [126, 238], [144, 288], [4, 288]]), seed: 1022, rough: 4.8 },
          { pts: shiftFar([[398, 166], [472, 118], [556, 104], [634, 128], [634, 288], [382, 288]]), seed: 5052, rough: 5.6 },
        ]);
      }

      if (midBackCtx) {
        paintRockList(midBackCtx, midBackW, 1, rStyle, [
          { pts: shiftMidBack([[368, 226], [434, 196], [492, 218], [510, 306], [354, 306]]), seed: 4042, rough: 4.8 },
          { pts: shiftMidBack([[508, 186], [568, 164], [628, 188], [634, 306], [496, 306]]), seed: 6062, rough: 4.8 },
        ]);
        carveCavernHollow(midBackCtx, 514 + dx + MIDBACK_PARALLAX_PAD, 256, 32, 26, midBackW, 296);
      }

      paintRockList(midCtx, WORLD_W, 2, rStyle, [
        { pts: shift([[146, 276], [192, 260], [234, 274], [244, 320], [134, 320]]), seed: 2022, rough: 3.8, shadowOn: midCtx },
        { pts: shift([[446, 224], [516, 192], [588, 214], [622, 268], [624, 320], [430, 320]]), seed: 6222, rough: 5.0, shadowOn: midCtx },
      ]);
      carveCavernHollow(midCtx, 518 + dx, 274, 34, 28, WORLD_W, 304);
      paintTalusRubble(midCtx, 122 + dx, 316, 48, 4, rStyle, 2, 2822, mood);
      paintTalusRubble(midCtx, 416 + dx, 316, 58, 5, rStyle, 2, 2823, mood);

      paintWoodCastShadow(
        midCtx,
        [
          { x: 516 + dx, y: 244, r: 23 },
          { x: 398 + dx, y: 158, r: 12 },
          { x: 264 + dx, y: 148, r: 6.5 },
          { x: 162 + dx, y: 124, r: 2.5 },
        ],
        6,
        8,
        0.52
      );
      paintCoiledBranch(
        midCtx,
        [
          { x: 528 + dx, y: 258, r: 24.5 },
          { x: 472 + dx, y: 208, r: 16.0 },
          { x: 398 + dx, y: 154, r: 10.4 },
          { x: 318 + dx, y: 138, r: 6.8 },
          { x: 238 + dx, y: 172, r: 4.2 },
          { x: 174 + dx, y: 136, r: 2.1 },
          { x: 146 + dx, y: 106, r: 0.75 },
        ],
        24.5,
        0.75,
        waterY,
        811,
        5.2,
        true,
        2,
        mood
      );
      paintCoiledBranch(
        midCtx,
        [
          { x: 404 + dx, y: 156, r: 6.4 },
          { x: 438 + dx, y: 122, r: 3.6 },
          { x: 458 + dx, y: 92, r: 1.6 },
          { x: 432 + dx, y: 78, r: 0.7 },
        ],
        6.4,
        0.7,
        waterY,
        819,
        4.6,
        true,
        2,
        mood
      );
      paintCoiledBranch(midCtx, [{ x: 486 + dx, y: 228, r: 10.6 }, { x: 446 + dx, y: 268, r: 5.2 }, { x: 396 + dx, y: 316, r: 1.2 }], 10.6, 1.2, waterY, 813, 4.6, true, 2, mood);
      paintCoiledBranch(midCtx, [{ x: 256 + dx, y: 162, r: 4.0 }, { x: 274 + dx, y: 224, r: 2.3 }, { x: 248 + dx, y: 278, r: 1.3 }, { x: 268 + dx, y: 318, r: 0.7 }], 4.0, 0.7, waterY, 815, 2.8, true, 2, mood);
      paintJaggedTwig(midCtx, 318 + dx, 140, -2.18, 62, 3.1, waterY, 816, 1, 2, mood);
      paintJaggedTwig(midCtx, 376 + dx, 152, -0.82, 30, 2.0, waterY, 817, 1, 2, mood);
      paintJaggedTwig(midCtx, 212 + dx, 156, 2.65, 34, 1.6, waterY, 818, 0, 2, mood);
      carveWoodHollow(midCtx, 466 + dx, 212, 4.4, 2.4);

      if (frontCtx) {
        paintRockList(frontCtx, WORLD_W, 3, rStyle, [
          { pts: shift([[2, 294], [38, 282], [68, 296], [84, 336], [2, 336]]), seed: 7072, rough: 3.6, shadowOn: midCtx },
          { pts: shift([[476, 258], [526, 232], [584, 246], [638, 236], [638, 336], [456, 336]]), seed: 9092, rough: 4.4, shadowOn: midCtx },
          { pts: shift([[224, 310], [252, 298], [282, 310], [292, 328], [212, 328]]), seed: 1013, rough: 3.0, shadowOn: midCtx },
        ]);
        paintTalusRubble(frontCtx, 102 + dx, 328, 48, 4, rStyle, 3, 3822, mood);
        paintTalusRubble(frontCtx, 438 + dx, 328, 52, 4, rStyle, 3, 3823, mood);
        paintCoiledBranch(
          frontCtx,
          [
            { x: 534 + dx, y: 248, r: 9.6 },
            { x: 568 + dx, y: 274, r: 6.8 },
            { x: 586 + dx, y: 306, r: 3.6 },
            { x: 558 + dx, y: 334, r: 1.4 },
          ],
          9.6,
          1.4,
          waterY,
          8901,
          3.4,
          true,
          3,
          mood
        );
      }

      midMossSpots.push([516 + dx, 198, 14], [462 + dx, 214, 13], [392 + dx, 166, 13], [314 + dx, 168, 12], [242 + dx, 186, 11], [192 + dx, 264, 10]);
      frontMossSpots.push([532 + dx, 238, 13], [48 + dx, 286, 10]);
    } else {
      // ======== HERO VARIANT 0: 左瀑盘龙巨木・四层错落景深 ========
      waterfallX = 78 + dx;
      waterfallTopY = 128;

      if (farCtx) {
        paintRockList(farCtx, farW, 0, rStyle, [
          { pts: shiftFar([[4, 132], [58, 112], [116, 138], [164, 218], [176, 286], [2, 286]]), seed: 101, rough: 5.8 },
          { pts: shiftFar([[214, 232], [272, 206], [336, 224], [364, 288], [204, 288]]), seed: 145, rough: 4.8 },
          { pts: shiftFar([[488, 174], [556, 152], [634, 174], [634, 288], [472, 288]]), seed: 505, rough: 5.4 },
        ]);
      }

      if (midBackCtx) {
        paintRockList(midBackCtx, midBackW, 1, rStyle, [
          { pts: shiftMidBack([[262, 246], [312, 222], [364, 236], [392, 304], [248, 304]]), seed: 404, rough: 4.8 },
          { pts: shiftMidBack([[454, 244], [508, 220], [566, 234], [588, 306], [442, 306]]), seed: 606, rough: 4.6 },
        ]);
      }

      paintRockList(midCtx, WORLD_W, 2, rStyle, [
        { pts: shift([[24, 236], [78, 218], [134, 234], [174, 282], [178, 318], [18, 318]]), seed: 202, rough: 5.0, shadowOn: midCtx },
        { pts: shift([[414, 272], [446, 256], [482, 268], [496, 304], [488, 320], [404, 320]]), seed: 622, rough: 3.8, shadowOn: midCtx },
      ]);
      paintTalusRubble(midCtx, 186 + dx, 316, 54, 4, rStyle, 2, 2800, mood);
      paintTalusRubble(midCtx, 392 + dx, 316, 46, 3, rStyle, 2, 2801, mood);

      // Default Hero Centerpiece ("一木成景"): sculpted gnarled left trunk -> dynamic S-twist leap -> crisp calligraphic taper & open negative space
      paintWoodCastShadow(
        midCtx,
        [
          { x: 102 + dx, y: 254, r: 25 },
          { x: 196 + dx, y: 184, r: 14 },
          { x: 284 + dx, y: 142, r: 8 },
          { x: 412 + dx, y: 126, r: 3 },
        ],
        6,
        8,
        0.54
      );
      paintCoiledBranch(
        midCtx,
        [
          { x: 88 + dx, y: 264, r: 26.0 },
          { x: 142 + dx, y: 218, r: 17.5 },
          { x: 204 + dx, y: 176, r: 12.2 },
          { x: 276 + dx, y: 136, r: 8.6 },
          { x: 348 + dx, y: 162, r: 5.4 },
          { x: 416 + dx, y: 124, r: 2.4 },
          { x: 454 + dx, y: 98, r: 0.7 },
        ],
        26.0,
        0.7,
        waterY,
        901,
        5.2,
        true,
        2,
        mood
      );
      // Secondary sharply counter-angled upper jin spire (short & wind-snapped)
      paintCoiledBranch(
        midCtx,
        [
          { x: 266 + dx, y: 140, r: 6.6 },
          { x: 232 + dx, y: 108, r: 3.6 },
          { x: 244 + dx, y: 80, r: 1.5 },
          { x: 272 + dx, y: 74, r: 0.65 },
        ],
        6.6,
        0.65,
        waterY,
        905,
        4.6,
        true,
        2,
        mood
      );
      // Short broken counter-snag on trunk belly
      paintCoiledBranch(
        midCtx,
        [
          { x: 192 + dx, y: 186, r: 5.4 },
          { x: 162 + dx, y: 152, r: 2.8 },
          { x: 182 + dx, y: 128, r: 1.0 },
        ],
        5.4,
        1.0,
        waterY,
        906,
        4.0,
        true,
        2,
        mood
      );
      // Varied asymmetrical twigs (66px / 24px / 44px — never identical length or caliper)
      paintJaggedTwig(midCtx, 286 + dx, 134, -0.48, 66, 3.0, waterY, 907, 1, 2, mood);
      paintJaggedTwig(midCtx, 344 + dx, 158, -2.25, 24, 1.8, waterY, 908, 0, 2, mood);
      paintJaggedTwig(midCtx, 398 + dx, 134, 0.36, 44, 2.0, waterY, 914, 1, 2, mood);
      // Contrasting root hierarchy: one broad gnarled buttress anchor + one delicate submerged root tendril
      paintCoiledBranch(
        midCtx,
        [
          { x: 116 + dx, y: 244, r: 12.8 },
          { x: 148 + dx, y: 274, r: 7.4 },
          { x: 192 + dx, y: 314, r: 1.5 },
        ],
        12.8,
        1.5,
        waterY,
        903,
        4.6,
        true,
        2,
        mood
      );
      paintCoiledBranch(
        midCtx,
        [
          { x: 344 + dx, y: 161, r: 4.8 },
          { x: 328 + dx, y: 214, r: 2.8 },
          { x: 350 + dx, y: 268, r: 1.6 },
          { x: 374 + dx, y: 318, r: 0.7 },
        ],
        4.8,
        0.7,
        waterY,
        910,
        2.6,
        true,
        2,
        mood
      );
      paintJaggedTwig(midCtx, 336 + dx, 256, 1.15, 34, 1.6, waterY, 913, 0, 2, mood);
      carveWoodHollow(midCtx, 134 + dx, 228, 4.8, 2.6);

      if (frontCtx) {
        paintRockList(frontCtx, WORLD_W, 3, rStyle, [
          { pts: shift([[2, 256], [42, 242], [74, 258], [108, 302], [116, 336], [2, 336]]), seed: 707, rough: 4.2, shadowOn: midCtx },
          { pts: shift([[442, 274], [474, 258], [506, 272], [532, 334], [418, 334]]), seed: 808, rough: 4.2, shadowOn: midCtx },
          { pts: shift([[572, 248], [608, 228], [638, 238], [638, 336], [538, 336]]), seed: 909, rough: 4.2, shadowOn: midCtx },
          { pts: shift([[198, 308], [222, 296], [248, 306], [262, 326], [186, 326]]), seed: 1010, rough: 3.0, shadowOn: midCtx },
          { pts: shift([[350, 310], [374, 298], [398, 308], [410, 326], [338, 326]]), seed: 1111, rough: 2.8, shadowOn: midCtx },
          { pts: shift([[496, 306], [524, 296], [548, 306], [562, 326], [484, 326]]), seed: 1212, rough: 3.0, shadowOn: midCtx },
        ]);
        paintTalusRubble(frontCtx, 124 + dx, 328, 48, 4, rStyle, 3, 3800, mood);
        paintTalusRubble(frontCtx, 544 + dx, 328, 48, 4, rStyle, 3, 3801, mood);
        paintCoiledBranch(
          frontCtx,
          [
            { x: 92 + dx, y: 260, r: 10.6 },
            { x: 56 + dx, y: 270, r: 7.4 },
            { x: 34 + dx, y: 298, r: 4.2 },
            { x: 52 + dx, y: 332, r: 1.5 },
          ],
          10.6,
          1.5,
          waterY,
          902,
          3.2,
          true,
          3,
          mood
        );
      }

      midMossSpots.push(
        [76 + dx, 224, 13],
        [114 + dx, 226, 12],
        [164 + dx, 206, 12],
        [254 + dx, 180, 14],
        [290 + dx, 170, 13],
        [348 + dx, 150, 13],
        [408 + dx, 174, 11],
        [446 + dx, 260, 11],
        [382 + dx, 94, 10]
      );
      frontMossSpots.push(
        [42 + dx, 246, 12],
        [474 + dx, 262, 12],
        [602 + dx, 232, 13]
      );
    }
  }

  // Focal feature artistic accent sculpted as organic asymmetrical deadwood, wet basin, or stepped cascade
  if (recipe.focalFeature === 'wood_arch') {
    if (recipe.hardscape === 'azalea_wood') {
      // Anchored counter-poise deadwood bough branching directly out of the trunk bend (never floating mid-air)
      const azTrunk =
        variant === 2
          ? [
              { x: 318 + dx, y: 138, r: 5.6 },
              { x: 268 + dx, y: 118, r: 3.4 },
              { x: 224 + dx, y: 98, r: 1.8 },
              { x: 242 + dx, y: 78, r: 0.7 },
            ]
          : [
              { x: 348 + dx, y: 162, r: 5.2 },
              { x: 404 + dx, y: 184, r: 3.4 },
              { x: 462 + dx, y: 166, r: 1.8 },
              { x: 496 + dx, y: 142, r: 0.75 },
            ];
      paintWoodCastShadow(midCtx, azTrunk, 3, 5, 0.36);
      paintCoiledBranch(midCtx, azTrunk, azTrunk[0].r, azTrunk[azTrunk.length - 1].r, waterY, 6301 + variant, 3.4, true, 2, mood);
      paintJaggedTwig(midCtx, azTrunk[1].x, azTrunk[1].y, variant === 2 ? -1.85 : -0.85, 28, 1.8, waterY, 6319 + variant, 0, 2, mood);
      paintJaggedTwig(midCtx, azTrunk[2].x, azTrunk[2].y, variant === 2 ? -2.35 : 0.42, 42, 2.0, waterY, 6329 + variant, 1, 2, mood);
      midMossSpots.push([azTrunk[1].x, azTrunk[1].y - 3, 9]);
    } else {
      // Asymmetrical single-anchored gnarled tree trunk spanning rock cliffs: heavy gnarled buttress -> crooked horizontal bridge -> splintered crown twigs
      const trunkPts: Array<{ x: number; y: number; r: number }> =
        recipe.hardscape === 'seiryu_cliff'
          ? variant === 1
            ? [
                { x: 118 + dx, y: 218, r: 16.5 },
                { x: 168 + dx, y: 174, r: 12.6 },
                { x: 236 + dx, y: 146, r: 9.6 },
                { x: 312 + dx, y: 136, r: 7.4 },
                { x: 392 + dx, y: 152, r: 5.2 },
                { x: 468 + dx, y: 194, r: 3.0 },
                { x: 504 + dx, y: 176, r: 1.2 },
              ]
            : variant === 2
              ? [
                  { x: 506 + dx, y: 204, r: 16.0 },
                  { x: 448 + dx, y: 172, r: 12.4 },
                  { x: 374 + dx, y: 158, r: 9.4 },
                  { x: 294 + dx, y: 178, r: 6.8 },
                  { x: 212 + dx, y: 222, r: 4.4 },
                  { x: 148 + dx, y: 266, r: 2.2 },
                ]
              : [
                  { x: 108 + dx, y: 214, r: 16.5 },
                  { x: 154 + dx, y: 172, r: 12.8 },
                  { x: 224 + dx, y: 138, r: 9.8 },
                  { x: 306 + dx, y: 126, r: 7.4 },
                  { x: 386 + dx, y: 162, r: 5.0 },
                  { x: 446 + dx, y: 198, r: 2.8 },
                  { x: 482 + dx, y: 178, r: 1.2 },
                ]
          : variant === 1
            ? [
                { x: 126 + dx, y: 224, r: 16.0 },
                { x: 174 + dx, y: 184, r: 12.2 },
                { x: 242 + dx, y: 154, r: 9.4 },
                { x: 316 + dx, y: 142, r: 7.2 },
                { x: 394 + dx, y: 158, r: 4.8 },
                { x: 462 + dx, y: 204, r: 2.8 },
              ]
            : variant === 2
              ? [
                  { x: 356 + dx, y: 192, r: 14.5 },
                  { x: 304 + dx, y: 168, r: 10.8 },
                  { x: 244 + dx, y: 186, r: 8.2 },
                  { x: 186 + dx, y: 228, r: 5.6 },
                  { x: 138 + dx, y: 274, r: 2.8 },
                  { x: 112 + dx, y: 256, r: 1.2 },
                ]
              : [
                  { x: 156 + dx, y: 228, r: 14.8 },
                  { x: 204 + dx, y: 204, r: 11.0 },
                  { x: 266 + dx, y: 186, r: 8.6 },
                  { x: 332 + dx, y: 186, r: 6.4 },
                  { x: 392 + dx, y: 202, r: 4.4 },
                  { x: 438 + dx, y: 226, r: 2.4 },
                ];

      paintWoodCastShadow(midCtx, trunkPts, 5, 8, 0.52);
      paintCoiledBranch(
        midCtx,
        trunkPts,
        trunkPts[0].r,
        trunkPts[trunkPts.length - 1].r,
        waterY,
        6302 + variant,
        3.8,
        true,
        2,
        mood
      );

      // Buttressed base claw roots gripping the anchor cliff face + weathered upper canopy fork + dangling root tendril
      const buttress = trunkPts[0];
      const crown = trunkPts[2];
      const midKnot = trunkPts[3];
      const farEnd = trunkPts[Math.min(trunkPts.length - 1, 5)];

      paintCoiledBranch(
        midCtx,
        [
          { x: buttress.x, y: buttress.y, r: 8.6 },
          { x: buttress.x + (variant === 2 ? 14 : -14), y: buttress.y + 34, r: 5.2 },
          { x: buttress.x + (variant === 2 ? 22 : -22), y: Math.min(318, buttress.y + 82), r: 1.6 },
        ],
        8.6,
        1.6,
        waterY,
        6311 + variant,
        3.6,
        true,
        2,
        mood
      );
      paintCoiledBranch(
        midCtx,
        [
          { x: trunkPts[1].x, y: trunkPts[1].y, r: 6.4 },
          { x: trunkPts[1].x + (variant === 2 ? -18 : 18), y: trunkPts[1].y + 42, r: 4.0 },
          { x: trunkPts[1].x + (variant === 2 ? -24 : 26), y: Math.min(316, trunkPts[1].y + 108), r: 1.3 },
        ],
        6.4,
        1.3,
        waterY,
        6312 + variant,
        3.4,
        true,
        2,
        mood
      );
      // Forked crooked upper branch + weathered wood hollow
      paintCoiledBranch(
        midCtx,
        [
          { x: crown.x, y: crown.y, r: 5.8 },
          { x: crown.x + (variant === 2 ? -34 : 34), y: crown.y - 34, r: 3.6 },
          { x: crown.x + (variant === 2 ? -68 : 68), y: crown.y - 44, r: 1.4 },
        ],
        5.8,
        1.4,
        waterY,
        6313 + variant,
        3.0,
        true,
        2,
        mood
      );
      paintJaggedTwig(midCtx, midKnot.x, midKnot.y - 2, variant === 2 ? -2.3 : -0.75, 42, 2.8, waterY, 6314 + variant, 1, 2, mood);
      paintCoiledBranch(
        midCtx,
        [
          { x: farEnd.x, y: farEnd.y, r: 3.2 },
          { x: farEnd.x + (variant === 2 ? -10 : 12), y: farEnd.y + 22, r: 2.0 },
          { x: farEnd.x + (variant === 2 ? -14 : 18), y: Math.min(316, farEnd.y + 46), r: 0.9 },
        ],
        3.2,
        0.9,
        waterY,
        6315 + variant,
        2.8,
        true,
        2,
        mood
      );
      carveWoodWindow(midCtx, trunkPts[1].x, trunkPts[1].y + 2, 7.5, 3.0, variant === 2 ? 0.25 : -0.25);
      carveWoodHollow(midCtx, midKnot.x, midKnot.y, 4.4, 2.2);
      midMossSpots.push(
        [buttress.x + (variant === 2 ? -14 : 14), buttress.y - 12, 12],
        [crown.x, crown.y - 5, 13],
        [midKnot.x, midKnot.y - 4, 11]
      );
    }
  } else if (recipe.focalFeature === 'grotto_pool' && frontCtx) {
    const gx = variant === 1 ? 304 : variant === 2 ? 208 : 292;
    const gPoly = jaggedRockPoly(
      shift([
        [gx - 46, 214],
        [gx - 4, 192],
        [gx + 40, 206],
        [gx + 56, 332],
        [gx - 56, 332],
      ]),
      6106 + variant,
      4.4
    );
    paintRockCastShadow(midCtx, gPoly, 6, 7, 0.56);
    paintStratifiedRock(frontCtx, gPoly, WORLD_W, WORLD_H, 3, rStyle, 6106 + variant, mood);
    carveCavernHollow(frontCtx, gx + dx, 246, 32, 28, WORLD_W, 306);
    // 荧光石窟内部幽蓝微光与岩顶荧光矿脉，白天与夜间均清晰可见
    const grottoCx = Math.round(gx + dx);
    const grottoCy = 248;
    const gGlow = frontCtx.createRadialGradient(grottoCx, grottoCy, 3, grottoCx, grottoCy, 30);
    gGlow.addColorStop(0, 'rgba(116, 252, 240, 0.56)');
    gGlow.addColorStop(0.48, 'rgba(46, 206, 214, 0.28)');
    gGlow.addColorStop(1, 'rgba(24, 130, 156, 0)');
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'screen';
    frontCtx.fillStyle = gGlow;
    frontCtx.beginPath();
    frontCtx.ellipse(grottoCx, grottoCy, 29, 24, 0, 0, Math.PI * 2);
    frontCtx.fill();
    // 洞檐与洞壁垂挂的微光矿晶斑点
    const crystals: Array<[number, number, number, number]> = [
      [grottoCx - 16, 224, 3, 2],
      [grottoCx - 6, 220, 4, 2],
      [grottoCx + 7, 221, 3, 2],
      [grottoCx + 16, 226, 2, 2],
      [grottoCx - 11, 260, 4, 2],
      [grottoCx + 4, 263, 5, 2],
      [grottoCx + 14, 257, 3, 2],
    ];
    for (const [cx, cy, cw, ch] of crystals) {
      frontCtx.fillStyle = 'rgba(164, 255, 248, 0.85)';
      frontCtx.fillRect(cx, cy, cw, ch);
      frontCtx.fillStyle = 'rgba(72, 232, 224, 0.38)';
      frontCtx.fillRect(cx - 1, cy - 1, cw + 2, ch + 2);
    }
    frontCtx.restore();
    frontMossSpots.push([gx + dx - 4, 198, 12]);
  } else if (recipe.focalFeature === 'tiered_falls') {
    // 🌊 叠瀑水潭：顺着主瀑落水线嵌入岩壁的两级天然苔石跌水台阶，色调与主景岩石完全融合
    const targetCtx = midCtx;
    const wfX = Math.round(waterfallX);
    const dir = variant === 2 ? -1 : 1;
    const shelf1Y = Math.min(204, Math.max(146, waterfallTopY + 46));
    const shelf2Y = Math.min(238, shelf1Y + 36);

    const paintCascadeLedge = (cx: number, cy: number, halfW: number, depthH: number, seed: number) => {
      const poly = jaggedRockPoly(
        [
          [Math.max(8, cx - halfW), cy + 2],
          [cx - halfW * 0.45, cy - 3],
          [cx + halfW * 0.5, cy - 2],
          [Math.min(WORLD_W - 8, cx + halfW), cy + 3],
          [Math.min(WORLD_W - 8, cx + halfW - 4), cy + depthH],
          [Math.max(8, cx - halfW + 5), cy + depthH + 1],
        ],
        seed,
        2.2
      );
      // 台阶下方柔和投影，增强悬挑立体感
      paintRockCastShadow(targetCtx, poly, 2, 5, 0.42);
      paintStratifiedRock(targetCtx, poly, WORLD_W, WORLD_H, 2, rStyle, seed, mood);

      // 湿润石沿暗色水渍 + 极克制的浅石窝蓄水微光（自然融进岩色，不刺眼）
      targetCtx.save();
      targetCtx.fillStyle = 'rgba(10, 20, 22, 0.36)';
      targetCtx.fillRect(Math.round(cx - halfW * 0.52), Math.round(cy - 1), Math.round(halfW * 1.04), 4);
      targetCtx.fillStyle = 'rgba(54, 98, 96, 0.52)';
      targetCtx.fillRect(Math.round(cx - halfW * 0.44), Math.round(cy), Math.round(halfW * 0.88), 2);
      targetCtx.fillStyle = 'rgba(196, 228, 224, 0.42)';
      targetCtx.fillRect(Math.round(cx - halfW * 0.36), Math.round(cy), Math.round(halfW * 0.72), 1);
      targetCtx.restore();
    };

    const s1x = wfX + dir * 4;
    const s2x = wfX + dir * 12;
    paintCascadeLedge(s1x, shelf1Y, 22, 13, 6202 + variant);
    paintCascadeLedge(s2x, shelf2Y, 28, 15, 6230 + variant);

    // 仅在石阶两侧干爽边角点缀天然绿苔
    midMossSpots.push(
      [Math.round(s1x - 16), shelf1Y - 2, 7],
      [Math.round(s2x + 20), shelf2Y - 1, 8]
    );
  }

  return { waterfallX, waterfallTopY, midMossSpots, frontMossSpots };
}

/**
 * Guarantees gentle emergent shoreline ramps (style-matched semi-submerged stepping stones
 * + sloping driftwood root ramp for azalea_wood + wet waterfall perch ledge) across all
 * 27 enclosure/hardscape/variant combinations so amphibious critters never get trapped in water.
 */
function ensureAmphibiousShoreRamps(
  midCtx: CanvasRenderingContext2D,
  frontCtx: CanvasRenderingContext2D | null,
  recipe: WorldRecipe,
  waterY: number,
  waterfallX: number,
  sandProfile: Float32Array,
  midMossSpots: Array<[number, number, number]>
): void {
  const rStyle = rockStyleFromHardscape(recipe.hardscape);
  const mood = recipe.backdropMood;
  const seedBase = 8400 + recipe.hardscapeVariant * 97;

  const midData = midCtx.getImageData(0, 0, WORLD_W, WORLD_H).data;
  const frontData = frontCtx ? frontCtx.getImageData(0, 0, WORLD_W, WORLD_H).data : null;

  const topEdgeInWindow = (x: number, yMin: number, yMax: number): number | null => {
    const ix = Math.max(4, Math.min(WORLD_W - 5, Math.round(x)));
    const maxAllowed = Math.min(yMax, Math.round(sandProfile[ix]) - 4);
    if (maxAllowed <= yMin) return null;
    for (let y = Math.max(20, yMin); y <= maxAllowed; y++) {
      const idx = (y * WORLD_W + ix) * 4 + 3;
      const prevIdx = ((y - 1) * WORLD_W + ix) * 4 + 3;
      const solidNow = midData[idx] > 140 || (frontData ? frontData[idx] > 140 : false);
      const airBefore = midData[prevIdx] <= 140 && (frontData ? frontData[prevIdx] <= 140 : true);
      if (solidNow && airBefore) return y;
    }
    return null;
  };

  const hasGentleShoreNear = (cx: number, span: number): boolean => {
    let hits = 0;
    for (let x = Math.max(32, Math.round(cx - span)); x <= Math.min(WORLD_W - 32, Math.round(cx + span)); x += 4) {
      const y0 = topEdgeInWindow(x, waterY - 12, waterY + 4);
      const y1 = topEdgeInWindow(x + 4, waterY - 12, waterY + 4);
      if (y0 !== null && y1 !== null && Math.abs(y1 - y0) <= 6) {
        hits++;
        if (hits >= 2) return true;
      }
    }
    return false;
  };

  const hasWetWaterfallLedge = (): boolean => {
    for (let x = Math.max(32, Math.round(waterfallX - 56)); x <= Math.min(WORLD_W - 32, Math.round(waterfallX + 56)); x += 4) {
      const y0 = topEdgeInWindow(x, waterY - 16, waterY - 4);
      const y1 = topEdgeInWindow(x + 4, waterY - 16, waterY - 4);
      if (y0 !== null && y1 !== null && Math.abs(y1 - y0) <= 6) {
        return true;
      }
    }
    return false;
  };

  const paintSteppingStone = (cx: number, crestY: number, halfW: number, seed: number) => {
    const clampedCx = Math.max(44, Math.min(WORLD_W - 44, Math.round(cx)));
    const baseY = Math.min(WORLD_H - 12, Math.round(sandProfile[clampedCx]) + 4);
    const topY = Math.max(48, Math.min(baseY - 14, Math.round(crestY)));
    const shoulderY = Math.min(baseY - 6, topY + 10);
    const poly = jaggedRockPoly(
      [
        [clampedCx - halfW - 6, baseY],
        [clampedCx - halfW + 2, shoulderY],
        [clampedCx - Math.round(halfW * 0.45), topY + 2],
        [clampedCx + Math.round(halfW * 0.25), topY],
        [clampedCx + halfW - 2, shoulderY + 1],
        [clampedCx + halfW + 6, baseY],
      ],
      seed,
      2.4
    );
    paintGroundContactAO(midCtx, clampedCx, baseY, halfW + 4, 6, 0.48);
    paintRockCastShadow(midCtx, poly, 4, 5, 0.4);
    paintStratifiedRock(midCtx, poly, WORLD_W, WORLD_H, 2, rStyle, seed, mood);
    if (topY < waterY - 2) {
      midMossSpots.push([clampedCx, topY + 2, 7]);
    }
  };

  const wfAnchorX = waterfallX < 320 ? Math.min(WORLD_W - 68, waterfallX + 46) : Math.max(68, waterfallX - 46);
  const oppAnchorX = waterfallX < 240 ? 430 : waterfallX > 400 ? 210 : 184;

  // 1. Waterfall-side semi-submerged stepping stone ramp (or wet waterfall perch)
  if (!hasGentleShoreNear(wfAnchorX, 42)) {
    paintSteppingStone(wfAnchorX, waterY - 7, 22, seedBase + 11);
  }
  if (!hasWetWaterfallLedge()) {
    const ledgeX = waterfallX < 320 ? Math.min(WORLD_W - 56, waterfallX + 34) : Math.max(56, waterfallX - 34);
    paintSteppingStone(ledgeX, waterY - 11, 18, seedBase + 23);
  }

  // 2. Opposite-bank amphibious landing stone (so fire newts & crabs can roam both sides)
  if (!hasGentleShoreNear(oppAnchorX, 54)) {
    paintSteppingStone(oppAnchorX, waterY - 6, 24, seedBase + 37);
  }

  // 3. For azalea_wood hardscapes, add a natural sloping driftwood root ramp into the water
  if (recipe.hardscape === 'azalea_wood') {
    const dir = waterfallX < 320 ? 1 : -1;
    const rootStartX = Math.max(48, Math.min(WORLD_W - 48, Math.round(oppAnchorX - dir * 32)));
    const rootMidX = Math.max(48, Math.min(WORLD_W - 48, Math.round(oppAnchorX + dir * 2)));
    const rootEndX = Math.max(48, Math.min(WORLD_W - 48, Math.round(oppAnchorX + dir * 34)));
    const endSandY = Math.min(WORLD_H - 18, Math.round(sandProfile[rootEndX]) - 2);
    paintCoiledBranch(
      midCtx,
      [
        { x: rootStartX, y: Math.max(76, waterY - 18), r: 5.4 },
        { x: rootMidX, y: waterY - 4, r: 3.8 },
        { x: rootEndX, y: Math.min(endSandY, waterY + 24), r: 1.5 },
      ],
      5.4,
      1.5,
      waterY,
      seedBase + 61,
      2.2,
      true,
      2,
      mood
    );
  }
}

function extractAmphibiousWaypoints(
  midData: Uint8ClampedArray,
  frontData: Uint8ClampedArray | null,
  waterY: number,
  waterfallX: number,
  sandProfile: Float32Array
): { shoreLandings: ShoreLandingSpot[]; waterfallLedges: ShoreLandingSpot[] } {
  const shoreLandings: ShoreLandingSpot[] = [];
  const waterfallLedges: ShoreLandingSpot[] = [];

  const colTop = (ix: number, yMin: number, yMax: number): number | null => {
    if (ix < 8 || ix >= WORLD_W - 8) return null;
    const maxY = Math.min(yMax, Math.round(sandProfile[ix]) - 4);
    if (maxY <= yMin) return null;
    for (let y = Math.max(24, yMin); y <= maxY; y++) {
      const idx = (y * WORLD_W + ix) * 4 + 3;
      const prevIdx = ((y - 1) * WORLD_W + ix) * 4 + 3;
      const solidNow = midData[idx] > 140 || (frontData ? frontData[idx] > 140 : false);
      const airBefore = midData[prevIdx] <= 140 && (frontData ? frontData[prevIdx] <= 140 : true);
      if (solidNow && airBefore) return y;
    }
    return null;
  };

  const pushDedup = (list: ShoreLandingSpot[], spot: ShoreLandingSpot) => {
    for (let i = 0; i < list.length; i++) {
      if (Math.abs(list[i].x - spot.x) < 28) return;
    }
    list.push(spot);
  };

  for (let x = 36; x <= WORLD_W - 36; x += 4) {
    const y = colTop(x, waterY - 18, waterY + 6);
    if (y === null) continue;
    const yPrev = colTop(x - 4, waterY - 22, waterY + 10);
    const yNext = colTop(x + 4, waterY - 22, waterY + 10);
    const hasSlopeSupport =
      (yPrev !== null && Math.abs(yPrev - y) <= 8) ||
      (yNext !== null && Math.abs(yNext - y) <= 8);
    if (!hasSlopeSupport) continue;

    if (Math.abs(x - waterfallX) <= 60 && y <= waterY - 2) {
      pushDedup(waterfallLedges, { x, y, kind: 'waterfall_ledge' });
    }
    if (y >= waterY - 12 && y <= waterY + 4) {
      pushDedup(shoreLandings, { x, y, kind: 'natural_bank' });
    }
  }

  if (shoreLandings.length === 0 && waterfallLedges.length > 0) {
    shoreLandings.push({ x: waterfallLedges[0].x, y: waterfallLedges[0].y, kind: 'stepping_stone' });
  }
  return { shoreLandings, waterfallLedges };
}

export function bakeWorld(
  recipe: WorldRecipe = createShowcaseRecipe(),
  buildStage: GenesisBuildStage = 'complete',
  drainageFill = 1,
  substrateFill = 1
): BakedWorld {
  const baseSeed = 20261207 + recipe.hardscapeVariant * 131;
  const bgRng = createRng(baseSeed + 11);
  const substrateRng = createRng(baseSeed + 23);
  const floraRng = createRng(baseSeed + 37);
  const backWallRng = createRng(baseSeed + 53);
  const waterY = getRecipeWaterY(recipe.enclosure);
  const sandProfile = computeSculptedSandProfile(recipe.sculptOffsets, waterY);

  const farW = WORLD_W + FAR_PARALLAX_PAD * 2;
  const midBackW = WORLD_W + MIDBACK_PARALLAX_PAD * 2;

  const bgCanopyCanvas = bakeBackgroundCanopy(bgRng, buildStage, waterY, recipe.backdropMood);
  const farHardscapeCanvas = makePixelCanvas(farW, WORLD_H);
  const midBackCanvas = makePixelCanvas(midBackW, WORLD_H);
  const midHardscapeCanvas = makePixelCanvas(WORLD_W, WORLD_H);
  const frontRockCanvas = makePixelCanvas(WORLD_W, WORLD_H);
  const mossCanvasMid = makePixelCanvas(WORLD_W, WORLD_H);
  const mossCanvasFront = makePixelCanvas(WORLD_W, WORLD_H);

  const farCtx = farHardscapeCanvas.getContext('2d');
  const midBackCtx = midBackCanvas.getContext('2d');
  const midCtx = midHardscapeCanvas.getContext('2d');
  const frontCtx = frontRockCanvas.getContext('2d');

  let waterfallX = 78 + recipe.hardscapeOffsetX;
  let waterfallTopY = 122;
  let midMossSpots: Array<[number, number, number]> = [];
  let frontMossSpots: Array<[number, number, number]> = [];
  const hasHardscape =
    buildStage === 'hardscape' ||
    buildStage === 'water' ||
    buildStage === 'flora' ||
    buildStage === 'complete';

  if (midCtx) {
    paintRecedingRiverbed(farCtx, farW, midBackCtx, midBackW, sandProfile, recipe, buildStage);
    paintSubstrateCutaway(midCtx, sandProfile, recipe, buildStage, drainageFill, substrateFill, substrateRng);

    if (hasHardscape) {
      const hs = buildHardscapeForRecipe(farCtx, farW, midBackCtx, midBackW, midCtx, frontCtx, recipe, waterY);
      waterfallX = hs.waterfallX;
      waterfallTopY = hs.waterfallTopY;
      midMossSpots = hs.midMossSpots;
      frontMossSpots = hs.frontMossSpots;
      ensureAmphibiousShoreRamps(midCtx, frontCtx, recipe, waterY, waterfallX, sandProfile, midMossSpots);

      const hasWater = buildStage === 'water' || buildStage === 'flora' || buildStage === 'complete';
      if (hasWater) {
        darkenUnderwaterCanvas(farCtx, farW, FAR_PARALLAX_PAD, waterY, sandProfile);
        darkenUnderwaterCanvas(midBackCtx, midBackW, MIDBACK_PARALLAX_PAD, waterY, sandProfile);
        darkenUnderwaterCanvas(midCtx, WORLD_W, 0, waterY, sandProfile);
        darkenUnderwaterCanvas(frontCtx, WORLD_W, 0, waterY, sandProfile);
      }

      if ((buildStage === 'flora' || buildStage === 'complete') && recipe.starterFlora.indexOf('carpet') !== -1) {
        paintUnderwaterCarpet(midCtx, sandProfile, floraRng);
      }
    }
  }

  const surfaceTopMask = buildSurfaceMask(midHardscapeCanvas, frontRockCanvas, waterY);

  const mMidCtx = mossCanvasMid.getContext('2d');
  const mFrontCtx = mossCanvasFront.getContext('2d');
  if (buildStage === 'complete' || buildStage === 'flora') {
    const radScale = buildStage === 'flora' ? 1.02 : 1.05;
    if (mMidCtx) {
      for (const [mx, my, mr] of midMossSpots) {
        paintMossCluster(mMidCtx, surfaceTopMask, mx, my, 1, mr * radScale, floraRng, waterY);
      }
    }
    if (mFrontCtx) {
      for (const [fx, fy, fr] of frontMossSpots) {
        paintMossCluster(mFrontCtx, surfaceTopMask, fx, fy, 2, fr * radScale, floraRng, waterY);
      }
    }
  }

  const midData = midCtx ? midCtx.getImageData(0, 0, WORLD_W, WORLD_H).data : null;
  const frontData = frontCtx ? frontCtx.getImageData(0, 0, WORLD_W, WORLD_H).data : null;
  const hasFrontRockNear = (x: number, y: number, padX = 10, padY = 7): boolean => {
    if (!frontData) return false;
    const x0 = Math.max(0, Math.round(x - padX));
    const x1 = Math.min(WORLD_W - 1, Math.round(x + padX));
    const y0 = Math.max(0, Math.round(y - padY));
    const y1 = Math.min(WORLD_H - 1, Math.round(y + padY));
    for (let py = y0; py <= y1; py += 2) {
      const rowOff = py * WORLD_W;
      for (let px = x0; px <= x1; px += 2) {
        if (frontData[(rowOff + px) * 4 + 3] > 20) return true;
      }
    }
    return false;
  };
  const midBackData = midBackCtx ? midBackCtx.getImageData(0, 0, midBackW, WORLD_H).data : null;
  const scanTopEdgeAtCol = (ix: number, minScan: number, maxScan: number): number | null => {
    if (!midData || !frontData) return null;
    for (let y = minScan; y <= maxScan; y++) {
      const idx = (y * WORLD_W + ix) * 4 + 3;
      const prevIdx = ((y - 1) * WORLD_W + ix) * 4 + 3;
      const solidNow = midData[idx] > 140 || frontData[idx] > 140;
      const airBefore = midData[prevIdx] <= 140 && frontData[prevIdx] <= 140;
      if (solidNow && airBefore) {
        return y;
      }
    }
    if (midBackData) {
      const mbx = Math.max(0, Math.min(midBackW - 1, ix + MIDBACK_PARALLAX_PAD));
      for (let y = minScan; y <= maxScan; y++) {
        const idx = (y * midBackW + mbx) * 4 + 3;
        const prevIdx = ((y - 1) * midBackW + mbx) * 4 + 3;
        if (midBackData[idx] > 140 && midBackData[prevIdx] <= 140) {
          return y;
        }
      }
    }
    return null;
  };

  const surfaceYAt = (x: number, hintY: number): number => {
    const ix = Math.max(0, Math.min(WORLD_W - 1, Math.round(x)));
    if (!midData || !frontData) return hintY;
    const minScan = Math.max(4, Math.round(hintY - 28));
    const maxScan = Math.min(waterY - 2, Math.round(hintY + 42));
    return scanTopEdgeAtCol(ix, minScan, maxScan) ?? hintY;
  };

  const surfacePointNear = (
    x: number,
    hintY: number,
    searchRadius = 84,
    includeUnderwater?: boolean
  ): { x: number; y: number } | null => {
    if (!midData || !frontData) return null;
    const baseIx = Math.max(24, Math.min(WORLD_W - 24, Math.round(x)));
    const minScan = 42;
    const allowUnderwater = includeUnderwater !== undefined ? includeUnderwater : hintY >= waterY - 3;
    let bestX = -1;
    let bestY = -1;
    let bestCost = Infinity;
    for (let step = 0; step <= searchRadius; step += 4) {
      const cands = step === 0 ? [baseIx] : [baseIx - step, baseIx + step];
      for (const cx of cands) {
        if (cx < 18 || cx > WORLD_W - 18) continue;
        const colMaxScan = allowUnderwater
          ? Math.max(minScan + 8, Math.min(WORLD_H - 12, Math.round(sandProfile[cx]) - 4))
          : Math.max(minScan + 8, waterY - 4);
        // Scan all air-to-solid transitions in [minScan..colMaxScan] and pick closest to (x, hintY)
        for (let y = minScan; y <= colMaxScan; y++) {
          const idx = (y * WORLD_W + cx) * 4 + 3;
          const prevIdx = ((y - 1) * WORLD_W + cx) * 4 + 3;
          const solidNow = midData[idx] > 150 || frontData[idx] > 150;
          const airBefore = midData[prevIdx] <= 140 && frontData[prevIdx] <= 140;
          if (solidNow && airBefore) {
            const cost = step * 0.55 + Math.abs(y - hintY);
            if (cost < bestCost) {
              bestX = cx;
              bestY = y;
              bestCost = cost;
            }
          }
        }
      }
      if (bestX !== -1 && step >= 16 && bestCost < 28) break;
    }
    return bestX !== -1 ? { x: bestX, y: bestY } : null;
  };

  const undersidePointNear = (
    x: number,
    hintY: number,
    searchRadius = 84
  ): { x: number; y: number } | null => {
    if (!midData) return null;
    const baseIx = Math.max(24, Math.min(WORLD_W - 24, Math.round(x)));
    const minScan = 64;
    const maxScan = Math.max(minScan + 8, waterY - 22);
    let bestX = -1;
    let bestY = -1;
    let bestCost = Infinity;
    for (let step = 0; step <= searchRadius; step += 4) {
      const cands = step === 0 ? [baseIx] : [baseIx - step, baseIx + step];
      for (const cx of cands) {
        if (cx < 20 || cx > WORLD_W - 20) continue;
        for (let y = minScan; y <= maxScan; y++) {
          const solidAbove = midData[((y - 1) * WORLD_W + cx) * 4 + 3] > 150;
          const airBelow = midData[(y * WORLD_W + cx) * 4 + 3] <= 120;
          const airGap = y + 8 < WORLD_H && midData[((y + 8) * WORLD_W + cx) * 4 + 3] <= 120;
          if (solidAbove && airBelow && airGap) {
            const cost = step * 0.65 + Math.abs(y - hintY);
            if (cost < bestCost) {
              bestX = cx;
              bestY = y;
              bestCost = cost;
            }
          }
        }
      }
      if (bestX !== -1 && step >= 20 && bestCost < 34) break;
    }
    return bestX !== -1 ? { x: bestX, y: bestY } : null;
  };

  const waterfallDepth: WaterfallDepthMode =
    recipe.focalFeature === 'grotto_pool' ||
    (recipe.hardscape === 'azalea_wood' && (recipe.focalFeature === 'wood_arch' || recipe.hardscapeVariant === 1))
      ? 'behind_mid'
      : recipe.hardscape === 'azalea_wood'
        ? 'split_mid'
        : 'in_front_of_mid';

  const backWallStyle = resolveBackWallStyle(recipe.hardscape, recipe.backWallStyle);
  const upperWaterStyle = resolveUpperWaterStyle(recipe.flowLevel, recipe.upperWaterStyle);
  const backWallCanvas = bakeLivingBackWallCanvas(
    backWallRng,
    backWallStyle,
    recipe.backdropMood,
    waterY,
    waterfallX,
    buildStage
  );

  // Automatically cull wall planting anchors hidden behind mid/front hardscape so every visible anchor is unobstructed
  const candidateAnchors = generateCandidateWallAnchors(waterY, waterfallX);
  const wallAnchors: WallAnchor[] = [];
  for (let ai = 0; ai < candidateAnchors.length; ai++) {
    const anc = candidateAnchors[ai];
    let blocked = 0;
    let samples = 0;
    if (midData && frontData) {
      for (let dy = -5; dy <= 5; dy += 5) {
        const py = Math.max(0, Math.min(WORLD_H - 1, Math.round(anc.y + dy)));
        for (let dx = -5; dx <= 5; dx += 5) {
          const px = Math.max(0, Math.min(WORLD_W - 1, Math.round(anc.x + dx)));
          const idx = (py * WORLD_W + px) * 4 + 3;
          samples++;
          if (midData[idx] > 140 || frontData[idx] > 140) blocked++;
        }
      }
    }
    if (samples === 0 || blocked / samples < 0.5) {
      wallAnchors.push(anc);
    }
  }

  const { shoreLandings, waterfallLedges } =
    hasHardscape && midData
      ? extractAmphibiousWaypoints(midData, frontData, waterY, waterfallX, sandProfile)
      : { shoreLandings: [], waterfallLedges: [] };

  return {
    bgCanopyCanvas,
    backWallCanvas,
    backWallStyle,
    upperWaterStyle,
    wallAnchors,
    farHardscapeCanvas,
    midBackCanvas,
    midHardscapeCanvas,
    frontRockCanvas,
    mossCanvasMid,
    mossCanvasFront,
    sandProfile,
    surfaceTopMask,
    surfaceYAt,
    surfacePointNear,
    undersidePointNear,
    hasFrontRockNear,
    shoreLandings,
    waterfallLedges,
    recipe,
    waterY,
    waterfallX,
    waterfallTopY,
    waterfallDepth,
    buildStage,
  };
}
