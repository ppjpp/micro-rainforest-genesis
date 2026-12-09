import { WORLD_H, WORLD_W } from './palette';
import type { BackdropMood, GenesisBuildStage } from './WorldRecipe';
import type {
  BackWallStyle,
  UpperWaterStyle,
  WallAnchor,
  WallFloraSpecies,
  WallPlantInstance,
} from '../engine/LivingBackWall';

export const BACKWALL_PARALLAX_PAD = 24;

interface WallPalette {
  baseDark: string;
  creviceDeep: string;
  rockShadow: string;
  rockMid: string;
  rockLit: string;
  rockRim: string;
  wetDark: string;
  wetSheen: string;
  trunkDark: string;
  trunkMid: string;
  trunkLit: string;
  mossDark: string;
  mossMid: string;
  mossLit: string;
  veilRgba: string;
}

function getWallPalette(style: BackWallStyle, mood: BackdropMood): WallPalette {
  const moodVeil =
    mood === 'azure_cavern'
      ? 'rgba(14, 48, 68, 0.26)'
      : mood === 'amber_amazon'
        ? 'rgba(48, 32, 14, 0.24)'
        : mood === 'starlight_grotto'
          ? 'rgba(22, 22, 58, 0.28)'
          : 'rgba(12, 38, 30, 0.24)';

  if (style === 'bark_fiber') {
    return {
      baseDark: '#0e1511',
      creviceDeep: '#080c0a',
      rockShadow: '#1b1510',
      rockMid: '#2c2218',
      rockLit: '#413324',
      rockRim: '#584734',
      wetDark: '#121814',
      wetSheen: 'rgba(138, 178, 156, 0.22)',
      trunkDark: '#15100b',
      trunkMid: '#291f16',
      trunkLit: '#3f3021',
      mossDark: '#163020',
      mossMid: '#254e34',
      mossLit: '#3c724b',
      veilRgba: moodVeil,
    };
  }
  if (style === 'slate_cliff') {
    return {
      baseDark: '#0d1519',
      creviceDeep: '#070c0f',
      rockShadow: '#182228',
      rockMid: '#27363e',
      rockLit: '#3c505b',
      rockRim: '#556e7b',
      wetDark: '#101a20',
      wetSheen: 'rgba(156, 212, 226, 0.24)',
      trunkDark: '#161c1d',
      trunkMid: '#252e30',
      trunkLit: '#384548',
      mossDark: '#143026',
      mossMid: '#214d3b',
      mossLit: '#377056',
      veilRgba: moodVeil,
    };
  }
  // volcanic_wall
  return {
    baseDark: '#0b0f11',
    creviceDeep: '#050708',
    rockShadow: '#16191b',
    rockMid: '#24282b',
    rockLit: '#373c40',
    rockRim: '#4d5459',
    wetDark: '#0d1213',
    wetSheen: 'rgba(138, 188, 184, 0.22)',
    trunkDark: '#121415',
    trunkMid: '#202223',
    trunkLit: '#323537',
    mossDark: '#143220',
    mossMid: '#245235',
    mossLit: '#3c774e',
    veilRgba: moodVeil,
  };
}

function drawOrganicStoneSlab(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tilt: number,
  seed: number,
  pal: WallPalette,
  centerSubdue: number
): void {
  const pts: Array<{ x: number; y: number }> = [];
  const verts = 9;
  for (let i = 0; i < verts; i++) {
    const a = (i / verts) * Math.PI * 2;
    const jitter = 0.84 + 0.26 * Math.sin(seed * 3.7 + i * 2.3) * Math.cos(seed + i * 1.1);
    const px = Math.cos(a) * rx * jitter;
    const py = Math.sin(a) * ry * jitter;
    pts.push({
      x: cx + px * Math.cos(tilt) - py * Math.sin(tilt),
      y: cy + px * Math.sin(tilt) + py * Math.cos(tilt),
    });
  }

  // Soft undercut drop shadow beneath slab
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (i === 0) ctx.moveTo(p.x + 1, p.y + 4);
    else ctx.lineTo(p.x + 1, p.y + 4);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(4, 8, 9, 0.56)';
  ctx.fill();

  // Main body gradient (top-lit volumetric stone)
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  const grad = ctx.createLinearGradient(cx - rx * 0.2, cy - ry, cx + rx * 0.2, cy + ry);
  grad.addColorStop(0, centerSubdue > 0.5 ? pal.rockMid : pal.rockLit);
  grad.addColorStop(0.45, pal.rockMid);
  grad.addColorStop(1, pal.rockShadow);
  ctx.fillStyle = grad;
  ctx.fill();

  // Crisp top-edge bevel highlight (restrained in center negative space)
  ctx.strokeStyle = centerSubdue > 0.55 ? 'rgba(255, 255, 255, 0.05)' : pal.rockRim;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.y <= cy - ry * 0.12) {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
  }
  ctx.stroke();

  // Bottom crevice dark edge
  ctx.strokeStyle = pal.creviceDeep;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.y >= cy + ry * 0.18) {
      if (!started) {
        ctx.moveTo(p.x, p.y);
        started = true;
      } else {
        ctx.lineTo(p.x, p.y);
      }
    }
  }
  ctx.stroke();
  ctx.restore();
}

function drawMossCushion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  pal: WallPalette,
  seed: number
): void {
  const tufts = Math.max(3, Math.round(w / 5));
  // Grounding crevice AO
  ctx.fillStyle = 'rgba(4, 10, 8, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + h * 0.35, w * 0.56, Math.max(2, h * 0.48), 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < tufts; i++) {
    const frac = tufts === 1 ? 0.5 : i / (tufts - 1);
    const tx = cx + (frac - 0.5) * w * 0.82;
    const arch = Math.sin(frac * Math.PI);
    const ty = cy - arch * h * 0.28 + Math.sin(seed + i * 2.1) * 1.1;
    const tr = Math.max(2.2, (h * 0.45 + arch * h * 0.35) * (0.85 + 0.25 * Math.cos(seed + i)));
    ctx.fillStyle = pal.mossDark;
    ctx.beginPath();
    ctx.arc(tx, ty + 1, tr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.mossMid;
    ctx.beginPath();
    ctx.arc(tx, ty, tr * 0.82, 0, Math.PI * 2);
    ctx.fill();
    if (arch > 0.35) {
      ctx.fillStyle = pal.mossLit;
      ctx.beginPath();
      ctx.arc(tx - tr * 0.15, ty - tr * 0.28, tr * 0.44, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Bakes a sculpted HD-2D 3D living back-wall (flush against the rear tank glass at 0.80x parallax)
 * featuring volumetric rock strata, gnarled buttress roots, soft crevice AO, damp mineral sheen,
 * and a calm dark central recess so foreground hardscape and critters pop cleanly.
 */
export function bakeLivingBackWallCanvas(
  rng: () => number,
  style: BackWallStyle,
  mood: BackdropMood,
  waterY: number,
  waterfallX: number,
  buildStage: GenesisBuildStage
): HTMLCanvasElement {
  const fullW = WORLD_W + BACKWALL_PARALLAX_PAD * 2;
  const canvas = document.createElement('canvas');
  canvas.width = fullW;
  canvas.height = WORLD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  if (buildStage === 'empty') {
    return canvas;
  }

  const pal = getWallPalette(style, mood);
  const pad = BACKWALL_PARALLAX_PAD;
  const wallBotY = Math.min(WORLD_H - 18, Math.round(waterY + 42));

  // 1) Deep atmospheric rear-wall base gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, wallBotY);
  bgGrad.addColorStop(0, pal.rockShadow);
  bgGrad.addColorStop(0.45, pal.baseDark);
  bgGrad.addColorStop(1, '#070e0d');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, fullW, wallBotY);

  // 2) Sculpted 3D hardscape reliefs by material style
  if (style === 'bark_fiber') {
    // Organic overlapping cork-bark plates (curved vertical & diagonal strata, zero picket-fence stripes)
    for (let row = 0; row < 5; row++) {
      const baseY = Math.round((row + 0.4) * (wallBotY / 5));
      for (let col = 0; col < 10; col++) {
        const cx = Math.round((col + 0.5) * (fullW / 10) + (rng() - 0.5) * 18);
        const cy = baseY + Math.round((rng() - 0.5) * 16);
        const distCenter = Math.abs(cx - fullW * 0.5) / (fullW * 0.5);
        const centerSubdue = Math.max(0, 1 - distCenter * 1.45);
        const rx = Math.round(20 + rng() * 20);
        const ry = Math.round(24 + rng() * 22);
        drawOrganicStoneSlab(ctx, cx, cy, rx, ry, (rng() - 0.5) * 0.24, row * 13 + col * 7, pal, centerSubdue);
      }
    }

    // Fine organic fibrous bark grain (curved 1px fissures)
    ctx.strokeStyle = 'rgba(8, 6, 4, 0.34)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 68; g++) {
      const gx = Math.round(rng() * fullW);
      const gy0 = Math.round(rng() * (wallBotY - 26));
      const glen = Math.round(18 + rng() * 44);
      const bend = (rng() - 0.5) * 9;
      ctx.beginPath();
      ctx.moveTo(gx, gy0);
      ctx.quadraticCurveTo(gx + bend, gy0 + glen * 0.5, gx + bend * 0.4, gy0 + glen);
      ctx.stroke();
    }

    // Sculpted gnarled buttress trunks & cascading aerial roots framing left & right corners
    const trunks = [
      { x0: pad + 16, cx: pad + 44, x1: pad + 72, w0: 26, w1: 14 },
      { x0: pad + 126, cx: pad + 104, x1: pad + 88, w0: 15, w1: 8 },
      { x0: pad + WORLD_W - 22, cx: pad + WORLD_W - 56, x1: pad + WORLD_W - 88, w0: 28, w1: 15 },
      { x0: pad + WORLD_W - 134, cx: pad + WORLD_W - 112, x1: pad + WORLD_W - 96, w0: 14, w1: 8 },
    ];
    for (let ti = 0; ti < trunks.length; ti++) {
      const tr = trunks[ti];
      const steps = Math.max(24, Math.round(wallBotY / 3));
      for (let s = 0; s < steps; s++) {
        const p = s / steps;
        const inv = 1 - p;
        const x = inv * inv * tr.x0 + 2 * inv * p * tr.cx + p * p * tr.x1 + Math.sin(p * 11 + ti) * 2.5;
        const y = p * wallBotY;
        const w = tr.w0 * inv + tr.w1 * p;
        // Drop shadow
        ctx.fillStyle = 'rgba(4, 7, 6, 0.52)';
        ctx.beginPath();
        ctx.arc(x + 2, y + 2, w * 0.54, 0, Math.PI * 2);
        ctx.fill();
        // Dark bark body
        ctx.fillStyle = pal.trunkDark;
        ctx.beginPath();
        ctx.arc(x, y, w * 0.5, 0, Math.PI * 2);
        ctx.fill();
        // Warm top-left lit ridge
        ctx.fillStyle = pal.trunkMid;
        ctx.beginPath();
        ctx.arc(x - w * 0.14, y - 0.5, w * 0.34, 0, Math.PI * 2);
        ctx.fill();
        if (s % 4 === 0) {
          ctx.fillStyle = pal.trunkLit;
          ctx.fillRect(Math.round(x - w * 0.26), Math.round(y), Math.max(2, Math.round(w * 0.18)), 1);
        }
      }
    }
  } else if (style === 'slate_cliff') {
    // Cantilevered layered slate slabs with natural geological dip & deep crevice overhangs
    const layers = 6;
    for (let l = 0; l < layers; l++) {
      const baseY = Math.round((l + 0.45) * (wallBotY / layers));
      const slabCount = 7 + (l % 2);
      for (let k = 0; k < slabCount; k++) {
        const cx = Math.round(((k + 0.5) / slabCount) * fullW + (rng() - 0.5) * 24);
        const cy = baseY + Math.round((cx / fullW - 0.5) * (l % 2 === 0 ? 12 : -10) + (rng() - 0.5) * 8);
        const distCenter = Math.abs(cx - fullW * 0.5) / (fullW * 0.5);
        const centerSubdue = Math.max(0, 1 - distCenter * 1.45);
        const rx = Math.round(32 + rng() * 26);
        const ry = Math.round(12 + rng() * 9);
        drawOrganicStoneSlab(
          ctx,
          cx,
          cy,
          rx,
          ry,
          (l % 2 === 0 ? 0.08 : -0.07) + (rng() - 0.5) * 0.06,
          l * 17 + k * 5,
          pal,
          centerSubdue
        );
      }
    }

    // Subtle crisp mineral quartz fracture veins
    ctx.strokeStyle = pal.wetSheen;
    ctx.lineWidth = 1;
    for (let v = 0; v < 12; v++) {
      const vx = Math.round(rng() * fullW);
      const vy = Math.round(12 + rng() * (wallBotY - 38));
      const len = Math.round(16 + rng() * 30);
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      ctx.lineTo(vx + len * 0.45, vy + len * 0.28);
      ctx.lineTo(vx + len, vy + len * 0.48);
      ctx.stroke();
    }
  } else {
    // volcanic_wall: sculpted basalt cavern ribs & rounded-angular porous boulders
    for (let row = 0; row < 5; row++) {
      const baseY = Math.round((row + 0.5) * (wallBotY / 5));
      for (let col = 0; col < 8; col++) {
        const cx = Math.round(((col + 0.5) / 8) * fullW + (rng() - 0.5) * 22);
        const cy = baseY + Math.round((rng() - 0.5) * 14);
        const distCenter = Math.abs(cx - fullW * 0.5) / (fullW * 0.5);
        const centerSubdue = Math.max(0, 1 - distCenter * 1.5);
        const rx = Math.round(26 + rng() * 24);
        const ry = Math.round(18 + rng() * 14);
        drawOrganicStoneSlab(ctx, cx, cy, rx, ry, (rng() - 0.5) * 0.35, row * 19 + col * 11, pal, centerSubdue);
      }
    }
    // Clustered fine basalt vesicles (micro-pores with tiny upper highlight)
    for (let p = 0; p < 190; p++) {
      const px = Math.round(rng() * fullW);
      const py = Math.round(rng() * wallBotY);
      const pr = p % 5 === 0 ? 1.5 : 1;
      ctx.fillStyle = pal.creviceDeep;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      if (p % 4 === 0) {
        ctx.fillStyle = 'rgba(130, 148, 152, 0.12)';
        ctx.fillRect(px, py + 1, 1, 1);
      }
    }
  }

  // 3) Sculpted organic waterfall gorge recess behind waterfallX (soft AO + wet dark flanking rock)
  const wfX = pad + Math.round(waterfallX);
  const gorgeH = Math.min(wallBotY, 142);
  const gorgeGrad = ctx.createLinearGradient(wfX - 24, 0, wfX + 24, 0);
  gorgeGrad.addColorStop(0, 'rgba(6, 12, 14, 0)');
  gorgeGrad.addColorStop(0.28, 'rgba(6, 14, 16, 0.58)');
  gorgeGrad.addColorStop(0.5, 'rgba(4, 10, 12, 0.78)');
  gorgeGrad.addColorStop(0.72, 'rgba(6, 14, 16, 0.58)');
  gorgeGrad.addColorStop(1, 'rgba(6, 12, 14, 0)');
  ctx.fillStyle = gorgeGrad;
  ctx.fillRect(wfX - 24, 0, 48, gorgeH);

  // Damp glossy stone rim along the gorge edges
  ctx.strokeStyle = pal.wetSheen;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(wfX - 13, 6);
  ctx.quadraticCurveTo(wfX - 16, gorgeH * 0.45, wfX - 11, gorgeH - 8);
  ctx.moveTo(wfX + 13, 6);
  ctx.quadraticCurveTo(wfX + 16, gorgeH * 0.45, wfX + 11, gorgeH - 8);
  ctx.stroke();

  // 4) Recessed dark negative-space vignette behind center hero zone
  // Keeps hero driftwood, dart frogs, and tetras crisply separated
  const negGrad = ctx.createRadialGradient(
    fullW * 0.5,
    Math.round(waterY * 0.62),
    22,
    fullW * 0.5,
    Math.round(waterY * 0.62),
    176
  );
  negGrad.addColorStop(0, 'rgba(5, 11, 10, 0.46)');
  negGrad.addColorStop(0.62, 'rgba(5, 11, 10, 0.22)');
  negGrad.addColorStop(1, 'rgba(5, 11, 10, 0)');
  ctx.fillStyle = negGrad;
  ctx.fillRect(0, 0, fullW, wallBotY);

  // 5) Organic tufted crevice moss cushions along upper ledges & gorge rim
  if (buildStage === 'flora' || buildStage === 'complete') {
    for (let m = 0; m < 16; m++) {
      const side = m % 2 === 0 ? 0.08 + rng() * 0.28 : 0.64 + rng() * 0.28;
      const mx = Math.round(pad + side * WORLD_W);
      const my = Math.round(14 + rng() * Math.max(40, waterY - 56));
      const mw = Math.round(12 + rng() * 20);
      const mh = Math.round(5 + rng() * 7);
      drawMossCushion(ctx, mx, my, mw, mh, pal, m * 3.1);
    }
    // Two lush mossy lip cushions flanking the waterfall gorge crown
    drawMossCushion(ctx, wfX - 16, 16, 16, 6, pal, 41);
    drawMossCushion(ctx, wfX + 16, 18, 16, 6, pal, 53);
  }

  // 6) Top canopy shadow overhang + bottom waterline damp dark band for 3D depth
  const topAO = ctx.createLinearGradient(0, 0, 0, 26);
  topAO.addColorStop(0, 'rgba(4, 8, 8, 0.58)');
  topAO.addColorStop(1, 'rgba(4, 8, 8, 0)');
  ctx.fillStyle = topAO;
  ctx.fillRect(0, 0, fullW, 26);

  const wetBandY = Math.max(0, Math.round(waterY - 12));
  const wetGrad = ctx.createLinearGradient(0, wetBandY, 0, wallBotY);
  wetGrad.addColorStop(0, 'rgba(6, 14, 14, 0)');
  wetGrad.addColorStop(0.35, 'rgba(6, 16, 18, 0.42)');
  wetGrad.addColorStop(1, 'rgba(4, 10, 12, 0.68)');
  ctx.fillStyle = wetGrad;
  ctx.fillRect(0, wetBandY, fullW, Math.max(0, wallBotY - wetBandY));

  // 7) Unified atmospheric mood wash
  ctx.fillStyle = pal.veilRgba;
  ctx.fillRect(0, 0, fullW, wallBotY);

  return canvas;
}

/**
 * Renders the animated high-elevation back-wall water vein (locked strictly to backWallOffsetX).
 */
export function drawUpperWaterVein(
  ctx: CanvasRenderingContext2D,
  style: UpperWaterStyle,
  waterfallX: number,
  waterfallTopY: number,
  backWallOffsetX: number,
  flowIntensity: number,
  t: number
): void {
  if (style === 'mist_dry') return;
  const wx = Math.round(waterfallX + BACKWALL_PARALLAX_PAD + backWallOffsetX);
  const topY = 12;
  const endY = Math.max(topY + 34, Math.min(210, Math.round(waterfallTopY + 14)));
  const span = endY - topY;
  const speed = 42 + flowIntensity * 26;

  ctx.save();
  if (style === 'high_cascade') {
    const g = ctx.createLinearGradient(wx - 8, topY, wx + 10, topY);
    g.addColorStop(0, 'rgba(92, 184, 186, 0)');
    g.addColorStop(0.5, 'rgba(176, 238, 236, 0.26)');
    g.addColorStop(1, 'rgba(92, 184, 186, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(wx - 8, topY, 18, span);

    const threads = [-4, -1, 2, 5];
    for (let i = 0; i < threads.length; i++) {
      const tx = wx + threads[i];
      for (let k = 0; k < 4; k++) {
        const prog = (t * (speed / Math.max(24, span)) + k * 0.25 + i * 0.19) % 1;
        const sy = Math.round(topY + prog * span);
        const len = Math.min(9, Math.max(3, endY - sy));
        ctx.fillStyle = i % 2 === 0 ? 'rgba(220, 252, 250, 0.50)' : 'rgba(150, 228, 228, 0.36)';
        ctx.fillRect(tx, sy, 1, len);
      }
    }
    // Soft mist glow where upper cascade meets the lower waterfall crest
    const mistG = ctx.createRadialGradient(wx, endY - 4, 2, wx, endY - 4, 14);
    mistG.addColorStop(0, 'rgba(218, 252, 250, 0.24)');
    mistG.addColorStop(1, 'rgba(218, 252, 250, 0)');
    ctx.fillStyle = mistG;
    ctx.beginPath();
    ctx.arc(wx, endY - 4, 14, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // seep_curtain: calm wet glistening trails sliding down flanking damp rock fissures
    const fissures = [wx - 7, wx + 1, wx + 8, Math.round(wx + 240), Math.round(wx + 370)];
    for (let i = 0; i < fissures.length; i++) {
      const fx = fissures[i];
      if (fx < 12 || fx > WORLD_W - 12) continue;
      ctx.fillStyle = 'rgba(136, 206, 204, 0.14)';
      ctx.fillRect(fx, topY + 8, 1, span - 8);
      const dropY = Math.round(topY + 8 + ((t * (14 + (i % 3) * 4) + i * 29) % Math.max(16, span - 12)));
      ctx.fillStyle = 'rgba(216, 250, 248, 0.54)';
      ctx.fillRect(fx, dropY, 1, 3);
    }
  }
  ctx.restore();
}

/**
 * Renders living wall flora (locked to backWallOffsetX) with organic silhouettes & muted back-wall contrast,
 * plus soft firefly anchor rings when Wall Planting Mode is active.
 */
export function drawWallFloraLayer(
  ctx: CanvasRenderingContext2D,
  anchors: readonly WallAnchor[],
  plants: readonly WallPlantInstance[],
  backWallOffsetX: number,
  humidityPct: number,
  t: number,
  plantingMode: boolean,
  selectedSpecies: WallFloraSpecies
): void {
  const shiftX = Math.round(BACKWALL_PARALLAX_PAD + backWallOffsetX);
  const dry = humidityPct < 54;
  const anchorMap: Record<string, WallAnchor> = {};
  for (let i = 0; i < anchors.length; i++) {
    anchorMap[anchors[i].id] = anchors[i];
  }

  ctx.save();
  for (let i = 0; i < plants.length; i++) {
    const p = plants[i];
    const anc = anchorMap[p.anchorId];
    if (!anc) continue;
    const x = Math.round(anc.x + shiftX);
    const y = Math.round(anc.y);
    const g = Math.max(0.25, Math.min(1.0, p.growth));

    // Soft crevice contact AO
    ctx.fillStyle = 'rgba(4, 10, 9, 0.48)';
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 6 + g * 3, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    if (p.species === 'velvet_moss') {
      const rw = Math.round(9 + g * 10);
      const rh = Math.round(4 + g * 4);
      const tufts = 4;
      for (let k = 0; k < tufts; k++) {
        const frac = k / (tufts - 1);
        const tx = x + (frac - 0.5) * rw * 0.78;
        const arch = Math.sin(frac * Math.PI);
        const ty = y - arch * rh * 0.55;
        const tr = 2.6 + arch * 2.2 * g;
        ctx.fillStyle = dry ? '#4b552c' : '#1a3d27';
        ctx.beginPath();
        ctx.arc(tx, ty + 0.8, tr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = dry ? '#6f793e' : '#2a5f3b';
        ctx.beginPath();
        ctx.arc(tx, ty, tr * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = dry ? '#8e9650' : '#448253';
        ctx.beginPath();
        ctx.arc(tx - 0.5, ty - tr * 0.25, tr * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.species === 'hanging_vine') {
      const strands = g > 0.6 ? 3 : 2;
      for (let s = 0; s < strands; s++) {
        const sx0 = x + (s - 1) * 4.5;
        const len = Math.round((15 + g * 30) * (s === 1 ? 1.12 : 0.82));
        ctx.strokeStyle = '#152e1f';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx0, y);
        for (let dy = 2; dy <= len; dy += 3) {
          const sway = Math.sin(t * 1.4 + dy * 0.14 + s * 1.7 + i) * (0.4 + (dy / len) * 1.4);
          ctx.lineTo(sx0 + sway, y + dy);
        }
        ctx.stroke();

        for (let dy = 4; dy < len; dy += 4) {
          const sway = Math.sin(t * 1.4 + dy * 0.14 + s * 1.7 + i) * (0.4 + (dy / len) * 1.4);
          const px = sx0 + sway;
          const py = y + dy;
          const side = (dy / 4 + s) % 2 === 0 ? -1 : 1;
          ctx.fillStyle = dry ? '#6b753d' : '#2b603b';
          ctx.beginPath();
          ctx.ellipse(px + side * 2.1, py, 2.2, 1.3, side * 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = dry ? '#8b924e' : '#458454';
          ctx.fillRect(Math.round(px + side * 2.4), Math.round(py - 0.5), 1, 1);
        }
      }
    } else if (p.species === 'wall_fern') {
      const frondCount = g > 0.65 ? 5 : 3;
      for (let f = 0; f < frondCount; f++) {
        const ang = (f - (frondCount - 1) * 0.5) * 0.52;
        const flen = Math.round((7 + g * 10) * (f % 2 === 0 ? 1.0 : 0.84));
        const sway = Math.sin(t * 1.6 + f + i) * 0.7;
        for (let step = 1; step <= flen; step++) {
          const frac = step / flen;
          const fx = x + Math.sin(ang) * step * 1.4 + sway * frac;
          const fy = y - Math.cos(ang) * step * 0.85 + frac * frac * 3.6;
          ctx.fillStyle = dry
            ? frac > 0.6
              ? '#8e9650'
              : '#5c6633'
            : frac > 0.65
              ? '#458654'
              : '#265837';
          ctx.beginPath();
          ctx.ellipse(fx, fy, 1.6 - frac * 0.6, 1.0, ang * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      // mini_bromeliad: arching rosette leaves with soft coral-ruby heart
      const leafAngles = [-1.15, -0.68, -0.22, 0.22, 0.68, 1.15];
      const span = 5.5 + g * 5.5;
      for (let k = 0; k < leafAngles.length; k++) {
        const a = leafAngles[k];
        const tipX = x + Math.sin(a) * span * 1.1;
        const tipY = y - Math.cos(a) * span * 0.85 + Math.abs(a) * 1.8;
        ctx.strokeStyle = k === 2 || k === 3 ? '#468656' : '#285e3a';
        ctx.lineWidth = k === 2 || k === 3 ? 2.2 : 1.8;
        ctx.beginPath();
        ctx.moveTo(x, y - 1);
        ctx.quadraticCurveTo(x + Math.sin(a) * span * 0.45, y - span * 0.85, tipX, tipY);
        ctx.stroke();
      }
      ctx.fillStyle = dry ? '#8c5347' : '#b24e60';
      ctx.beginPath();
      ctx.arc(x, y - 4.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2) Subtle firefly-glow anchor rings ONLY when player enters Wall Planting Mode
  if (plantingMode) {
    const pulse = 0.45 + 0.45 * Math.sin(t * 4.2);
    const plantedSet: Record<string, boolean> = {};
    for (let i = 0; i < plants.length; i++) plantedSet[plants[i].anchorId] = true;

    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      const ax = Math.round(a.x + shiftX);
      const ay = Math.round(a.y);
      const compatible = a.allowedSpecies.indexOf(selectedSpecies) !== -1;
      const hasPlant = Boolean(plantedSet[a.id]);
      ctx.strokeStyle = compatible
        ? `rgba(140, 255, 224, ${(0.42 + pulse * 0.48).toFixed(2)})`
        : 'rgba(180, 200, 196, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ax, ay, compatible ? 6.5 + pulse * 1.4 : 4.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = hasPlant
        ? 'rgba(255, 224, 130, 0.85)'
        : compatible
          ? 'rgba(150, 255, 228, 0.85)'
          : 'rgba(180, 200, 196, 0.35)';
      ctx.fillRect(ax - 1, ay - 1, 2, 2);
    }
  }
  ctx.restore();
}
