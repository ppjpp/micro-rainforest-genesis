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
  const tufts = Math.max(4, Math.round(w / 4.2));
  // Grounding crevice AO + soft overhang shadow
  ctx.fillStyle = 'rgba(3, 9, 7, 0.52)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + h * 0.4, w * 0.58, Math.max(2.2, h * 0.52), 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < tufts; i++) {
    const frac = tufts === 1 ? 0.5 : i / (tufts - 1);
    const tx = cx + (frac - 0.5) * w * 0.84;
    const arch = Math.sin(frac * Math.PI);
    const ty = cy - arch * h * 0.32 + Math.sin(seed + i * 2.3) * 1.1;
    const tr = Math.max(2.1, (h * 0.44 + arch * h * 0.38) * (0.84 + 0.24 * Math.cos(seed + i * 1.5)));
    ctx.fillStyle = pal.mossDark;
    ctx.beginPath();
    ctx.ellipse(tx, ty + 0.9, tr * 1.06, tr * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.mossMid;
    ctx.beginPath();
    ctx.ellipse(tx, ty, tr * 0.86, tr * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    if (arch > 0.28) {
      ctx.fillStyle = pal.mossLit;
      ctx.beginPath();
      ctx.ellipse(tx - tr * 0.16, ty - tr * 0.24, tr * 0.46, tr * 0.34, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Pixel-art velvet moss stipple tufts
    ctx.fillStyle = arch > 0.45 ? pal.mossLit : pal.mossMid;
    ctx.fillRect(Math.round(tx - tr * 0.3), Math.round(ty - tr * 0.65), 1, 1);
    ctx.fillRect(Math.round(tx + tr * 0.2), Math.round(ty - tr * 0.55), 1, 1);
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

function hashAnchorSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 1000;
}

function drawPointedVineLeaf(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  side: number,
  len: number,
  wid: number,
  angle: number,
  fill: string,
  veinColor: string
): void {
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(side * len * 0.45, -wid * 1.15, side * len, wid * 0.25);
  ctx.quadraticCurveTo(side * len * 0.42, wid * 1.25, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = veinColor;
  ctx.fillRect(Math.round(side * len * 0.32), -0.4, Math.max(1, Math.round(len * 0.38)), 0.8);
  ctx.restore();
}

function drawBromeliadStrapLeaf(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  angle: number,
  length: number,
  baseHalfW: number,
  droop: number,
  fill: string,
  rimFill: string,
  stripeFill: string
): void {
  const sinA = Math.sin(angle);
  const cosA = Math.cos(angle);
  const midX = ox + sinA * length * 0.56;
  const midY = oy - cosA * length * 0.64 + droop * 0.22;
  const tipX = ox + sinA * length * 1.06;
  const tipY = oy - cosA * length * 0.72 + droop;
  const nx = cosA;
  const ny = sinA;

  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(ox - nx * baseHalfW, oy - ny * baseHalfW);
  ctx.quadraticCurveTo(midX - nx * baseHalfW * 0.92, midY - ny * baseHalfW * 0.92, tipX, tipY);
  ctx.quadraticCurveTo(midX + nx * baseHalfW * 0.78, midY + ny * baseHalfW * 0.78, ox + nx * baseHalfW, oy + ny * baseHalfW);
  ctx.closePath();
  ctx.fill();

  // Subtle horizontal tiger-barring variegation
  ctx.strokeStyle = stripeFill;
  ctx.lineWidth = 0.7;
  for (let b = 0; b < 2; b++) {
    const bf = 0.36 + b * 0.26;
    const bx = ox + (tipX - ox) * bf;
    const by = oy + (tipY - oy) * bf - (1 - bf) * 1.1;
    const bw = baseHalfW * (1 - bf * 0.62);
    ctx.beginPath();
    ctx.moveTo(bx - nx * bw, by - ny * bw);
    ctx.lineTo(bx + nx * bw, by + ny * bw);
    ctx.stroke();
  }

  // Sunlit upper-edge rim highlight
  ctx.strokeStyle = rimFill;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(ox - nx * baseHalfW * 0.5, oy - ny * baseHalfW * 0.5 - 0.4);
  ctx.quadraticCurveTo(midX - nx * baseHalfW * 0.6, midY - ny * baseHalfW * 0.6 - 0.5, tipX, tipY);
  ctx.stroke();
}

/**
 * Renders living wall flora (locked to backWallOffsetX) with botanical HD-2D silhouettes,
 * multi-tier foliage depth, humidity dew/dryness response, and time-of-day lighting coherence,
 * plus refined botanical anchor reticles when Wall Planting Mode is active.
 */
export function drawWallFloraLayer(
  ctx: CanvasRenderingContext2D,
  anchors: readonly WallAnchor[],
  plants: readonly WallPlantInstance[],
  backWallOffsetX: number,
  humidityPct: number,
  t: number,
  plantingMode: boolean,
  selectedSpecies: WallFloraSpecies,
  lightBlend = 0
): void {
  const shiftX = Math.round(BACKWALL_PARALLAX_PAD + backWallOffsetX);
  const dry = humidityPct < 54;
  const lushWet = humidityPct >= 74;
  const isNight = lightBlend > 1.35;
  const isDusk = lightBlend > 0.55 && !isNight;
  const anchorMap: Record<string, WallAnchor> = {};
  for (let i = 0; i < anchors.length; i++) {
    anchorMap[anchors[i].id] = anchors[i];
  }

  const rimTint = isNight
    ? 'rgba(132, 224, 236, 0.34)'
    : isDusk
      ? 'rgba(255, 206, 134, 0.42)'
      : 'rgba(182, 242, 168, 0.44)';

  ctx.save();
  for (let i = 0; i < plants.length; i++) {
    const p = plants[i];
    const anc = anchorMap[p.anchorId];
    if (!anc) continue;
    const x = Math.round(anc.x + shiftX);
    const y = Math.round(anc.y);
    const g = Math.max(0.25, Math.min(1.0, p.growth));
    const seed = hashAnchorSeed(p.anchorId) * 0.017;

    // Grounding crevice AO
    ctx.fillStyle = 'rgba(3, 9, 8, 0.54)';
    ctx.beginPath();
    ctx.ellipse(x, y + 1.4, 7 + g * 4, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (p.species === 'velvet_moss') {
      const rw = Math.round(11 + g * 12);
      const rh = Math.round(4.5 + g * 4.5);
      const tufts = g > 0.65 ? 7 : 5;
      const cDeep = dry ? '#3d4724' : isNight ? '#112c22' : '#143522';
      const cMid = dry ? '#636e36' : isNight ? '#1c4734' : '#255a37';
      const cLit = dry ? '#89924b' : isNight ? '#2c6850' : '#40834f';
      const cTip = dry ? '#a6ae62' : isNight ? '#4c9984' : '#6cb36c';

      // Soft mossy fringe clinging underneath the ledge
      ctx.fillStyle = cDeep;
      for (let f = 0; f < 5; f++) {
        const fx = x + ((f / 4) - 0.5) * rw * 0.72;
        const fh = 1.6 + ((f + Math.floor(seed * 10)) % 3) * 0.9 * g;
        ctx.fillRect(Math.round(fx), Math.round(y + 1), 2, Math.round(fh));
      }

      // Layered organic moss pillows
      for (let k = 0; k < tufts; k++) {
        const frac = k / (tufts - 1);
        const jitterX = Math.sin(seed * 7 + k * 2.9) * 1.2;
        const jitterY = Math.cos(seed * 5 + k * 3.1) * 0.7;
        const tx = x + (frac - 0.5) * rw * 0.84 + jitterX;
        const arch = Math.sin(frac * Math.PI);
        const ty = y - arch * rh * 0.58 + jitterY;
        const tr = 2.4 + arch * 2.6 * g + (k % 2 === 0 ? 0.45 : 0);

        ctx.fillStyle = cDeep;
        ctx.beginPath();
        ctx.ellipse(tx, ty + 1.0, tr * 1.12, tr * 0.86, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = cMid;
        ctx.beginPath();
        ctx.ellipse(tx, ty, tr * 0.9, tr * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = cLit;
        ctx.beginPath();
        ctx.ellipse(tx - 0.5, ty - tr * 0.24, tr * 0.52, tr * 0.38, -0.15, 0, Math.PI * 2);
        ctx.fill();

        // Pixel-art velvet pile stipples
        ctx.fillStyle = cTip;
        ctx.fillRect(Math.round(tx - tr * 0.35), Math.round(ty - tr * 0.58), 1, 1);
        if (arch > 0.4) {
          ctx.fillRect(Math.round(tx + tr * 0.18), Math.round(ty - tr * 0.48), 1, 1);
        }
      }

      // Delicate moss sporophyte stalks with amber capsules when lush
      if (!dry && g > 0.55) {
        const stalks = g > 0.8 ? 3 : 2;
        for (let s = 0; s < stalks; s++) {
          const sx = x + (s - (stalks - 1) * 0.5) * 4.4 + Math.sin(seed + s * 3) * 1.2;
          const sy = y - rh * 0.58;
          const sway = Math.sin(t * 2.0 + seed + s * 1.9) * 0.65;
          const sh = 3.2 + (s % 2) * 1.3;
          ctx.strokeStyle = isNight ? '#3c7a62' : '#6e8c45';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(sx + sway * 0.5, sy - sh * 0.6, sx + sway, sy - sh);
          ctx.stroke();
          ctx.fillStyle = isNight ? '#7ff2d8' : '#e6c068';
          ctx.fillRect(Math.round(sx + sway - 0.5), Math.round(sy - sh - 0.8), 1.4, 1.4);
        }
      }

      if (lushWet) {
        ctx.fillStyle = isNight ? 'rgba(155, 240, 255, 0.55)' : 'rgba(220, 255, 232, 0.62)';
        ctx.fillRect(Math.round(x - rw * 0.16), Math.round(y - rh * 0.62), 1, 1);
        ctx.fillRect(Math.round(x + rw * 0.14), Math.round(y - rh * 0.48), 1, 1);
      }
    } else if (p.species === 'hanging_vine') {
      const cStemBack = dry ? '#2f381c' : isNight ? '#0e241b' : '#122a1b';
      const cStemFront = dry ? '#475429' : isNight ? '#173728' : '#1d442b';
      const cLeafBack = dry ? '#4f5a2b' : isNight ? '#16382b' : '#1d492d';
      const cLeafMid = dry ? '#6f7b3e' : isNight ? '#21543f' : '#2d6c40';
      const cLeafTip = dry ? '#939d54' : isNight ? '#3d8768' : '#58a35d';
      const cVein = dry ? '#a6ae62' : isNight ? '#68bfa2' : '#85cb7a';

      // Top mossy root crown so vines emerge organically from the ledge
      ctx.fillStyle = cLeafBack;
      ctx.beginPath();
      ctx.ellipse(x, y - 0.5, 6.2 + g * 2.4, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cLeafMid;
      ctx.beginPath();
      ctx.ellipse(x - 1, y - 1.3, 4.2 + g * 1.5, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();

      const totalStrands = g > 0.72 ? 4 : g > 0.45 ? 3 : 2;
      for (let s = 0; s < totalStrands; s++) {
        const isBackStrand = s === 0 || (totalStrands === 4 && s === 3);
        const offsetNorm = s / (totalStrands - 1) - 0.5;
        const sx0 = x + offsetNorm * (9 + g * 4) + Math.sin(seed + s * 2.7) * 1.1;
        const lenScale = isBackStrand ? 0.78 : s === 1 ? 1.16 : 0.96;
        const len = Math.round((16 + g * 32) * lenScale);
        const phase = t * 1.35 + s * 1.85 + seed * 3;

        // Curved trailing stem
        ctx.strokeStyle = isBackStrand ? cStemBack : cStemFront;
        ctx.lineWidth = isBackStrand ? 0.8 : 1.0;
        ctx.beginPath();
        ctx.moveTo(sx0, y);
        for (let dy = 2; dy <= len; dy += 3) {
          const frac = dy / len;
          const sway = Math.sin(phase + dy * 0.13) * (0.45 + frac * 1.65) + Math.sin(seed + s) * frac * 2.2;
          ctx.lineTo(sx0 + sway, y + dy);
        }
        ctx.stroke();

        // Tapered pointed leaves from mature base to tender bright shoot tip
        const stepY = isBackStrand ? 4.8 : 4.2;
        let lastTipX = sx0;
        let lastTipY = y + len;
        for (let dy = 3.5; dy < len - 1; dy += stepY) {
          const frac = dy / len;
          const sway = Math.sin(phase + dy * 0.13) * (0.45 + frac * 1.65) + Math.sin(seed + s) * frac * 2.2;
          const px = sx0 + sway;
          const py = y + dy;
          const side = (Math.round(dy / stepY) + s) % 2 === 0 ? -1 : 1;
          const leafLen = (3.9 - frac * 1.45) * (isBackStrand ? 0.85 : 1.0);
          const leafWid = (2.1 - frac * 0.75) * (isBackStrand ? 0.85 : 1.0);
          const leafFill = isBackStrand ? cLeafBack : frac > 0.72 ? cLeafTip : cLeafMid;
          const tilt = side * (0.38 + frac * 0.28) + Math.sin(phase + dy * 0.1) * 0.08;
          drawPointedVineLeaf(ctx, px, py, side, leafLen, leafWid, tilt, leafFill, cVein);

          // Occasional delicate aerial rootlet
          if (!isBackStrand && Math.round(dy) % 12 === 0) {
            ctx.strokeStyle = 'rgba(138, 120, 92, 0.45)';
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px - side * 2.4, py + 2.6);
            ctx.stroke();
          }
          lastTipX = px;
          lastTipY = py + 3;
        }

        // Tender young bud + optional dew drop at the hanging tip
        drawPointedVineLeaf(ctx, lastTipX, lastTipY, 1, 2.2, 1.1, 1.15, cLeafTip, cVein);
        if (lushWet && !isBackStrand && s === 1) {
          const dropPulse = 0.55 + 0.45 * Math.sin(t * 3.0 + seed);
          ctx.fillStyle = isNight
            ? `rgba(148, 240, 255, ${(0.45 + dropPulse * 0.35).toFixed(2)})`
            : `rgba(218, 250, 255, ${(0.48 + dropPulse * 0.38).toFixed(2)})`;
          ctx.fillRect(Math.round(lastTipX), Math.round(lastTipY + 2.2), 1.3, 1.8);
        }
      }
    } else if (p.species === 'wall_fern') {
      const cRhizome = '#2d2318';
      const cRachis = dry ? '#574a2c' : isNight ? '#1b3626' : '#3a2b1d';
      const cBackFrond = dry ? '#4b5528' : isNight ? '#143429' : '#1b472b';
      const cFrontFrond = dry ? '#6e793c' : isNight ? '#235942' : '#2f7242';
      const cTipFrond = dry ? '#949d56' : isNight ? '#449474' : '#60ab63';

      // Mossy fibrous rhizome nest in the crevice
      ctx.fillStyle = cRhizome;
      ctx.beginPath();
      ctx.ellipse(x, y - 0.2, 4.2 + g * 1.4, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cBackFrond;
      ctx.beginPath();
      ctx.ellipse(x, y - 1.0, 3.6 + g * 1.2, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();

      const frondCount = g > 0.72 ? 7 : g > 0.45 ? 5 : 3;
      // Draw rear fronds first, then foreground hero fronds
      for (let pass = 0; pass < 2; pass++) {
        for (let f = 0; f < frondCount; f++) {
          const isRear = f % 2 === 1;
          if ((pass === 0 && !isRear) || (pass === 1 && isRear)) continue;
          const norm = f / (frondCount - 1) - 0.5;
          const ang = norm * 2.15 + Math.sin(seed + f * 1.7) * 0.1;
          const flen = (10 + g * 14) * (isRear ? 0.84 : 1.04 - Math.abs(norm) * 0.16);
          const sway = Math.sin(t * 1.55 + f * 1.3 + seed * 2) * 0.85;
          const droop = 3.2 + Math.abs(norm) * 3.6;

          // Glossy arching central stem (rachis)
          ctx.strokeStyle = cRachis;
          ctx.lineWidth = isRear ? 0.7 : 0.9;
          ctx.beginPath();
          ctx.moveTo(x, y - 1);
          const midX = x + Math.sin(ang) * flen * 0.55 + sway * 0.4;
          const midY = y - 1 - Math.cos(ang) * flen * 0.65 + droop * 0.2;
          const endX = x + Math.sin(ang) * flen * 1.15 + sway;
          const endY = y - 1 - Math.cos(ang) * flen * 0.72 + droop;
          ctx.quadraticCurveTo(midX, midY, endX, endY);
          ctx.stroke();

          // Paired opposing serrated pinnae (leaflets) along the rachis
          const pairs = Math.max(4, Math.round(flen / 2.2));
          for (let s = 1; s <= pairs; s++) {
            const u = s / (pairs + 0.5);
            const inv = 1 - u;
            const px = inv * inv * x + 2 * inv * u * midX + u * u * endX;
            const py = inv * inv * (y - 1) + 2 * inv * u * midY + u * u * endY;
            const tx = 2 * inv * (midX - x) + 2 * u * (endX - midX);
            const ty = 2 * inv * (midY - (y - 1)) + 2 * u * (endY - midY);
            const tangentAng = Math.atan2(ty, tx);
            const pinnaLen = (3.4 * Math.sin(u * Math.PI * 0.88) + 0.9) * (isRear ? 0.82 : 1.0);
            const pinnaWid = Math.max(0.65, pinnaLen * 0.38);
            const fill = isRear ? cBackFrond : u > 0.68 ? cTipFrond : cFrontFrond;

            for (let side = -1; side <= 1; side += 2) {
              const pAng = tangentAng + side * 1.08;
              const lx = px + Math.cos(pAng) * pinnaLen * 0.58;
              const ly = py + Math.sin(pAng) * pinnaLen * 0.58;
              ctx.fillStyle = fill;
              ctx.beginPath();
              ctx.ellipse(lx, ly, pinnaLen * 0.62, pinnaWid, pAng, 0, Math.PI * 2);
              ctx.fill();
            }
            // Sunlit top pinna rim highlight on foreground fronds
            if (!isRear && u > 0.25 && u < 0.85 && s % 2 === 0) {
              ctx.fillStyle = rimTint;
              ctx.fillRect(Math.round(px), Math.round(py - 1), 1, 1);
            }
          }
        }
      }

      // Curled tender fiddlehead crozier (卷曲嫩芽) peeking from the crown
      if (!dry) {
        const fx = x + Math.sin(seed * 3) * 1.8;
        const fy = y - 2.8 - g * 1.5;
        ctx.strokeStyle = cTipFrond;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(fx, y - 1);
        ctx.quadraticCurveTo(fx - 1.2, fy - 1.4, fx + 0.8, fy - 1.6);
        ctx.stroke();
        ctx.fillStyle = isNight ? '#76d9b8' : '#a9df7c';
        ctx.beginPath();
        ctx.arc(fx + 0.9, fy - 1.1, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // mini_bromeliad: sculptural layered rosette with tiger-barring, ruby bract star & aqua water cup
      const span = 6.5 + g * 6.8;
      const sway = Math.sin(t * 1.3 + seed * 4) * 0.035;
      const cBackLeaf = dry ? '#4b5528' : isNight ? '#15382a' : '#1c4a2e';
      const cMidLeaf = dry ? '#6e783c' : isNight ? '#215840' : '#2d6e42';
      const cFrontLeaf = dry ? '#858f4b' : isNight ? '#2d7255' : '#3f8a52';
      const cStripe = dry ? 'rgba(155, 165, 94, 0.28)' : isNight ? 'rgba(98, 178, 152, 0.22)' : 'rgba(162, 224, 150, 0.26)';

      // Rear rosette tier (wider, darker)
      const backAngles = [-1.22, -0.58, 0.58, 1.22];
      for (let k = 0; k < backAngles.length; k++) {
        const a = backAngles[k] + sway;
        drawBromeliadStrapLeaf(
          ctx,
          x,
          y - 1.2,
          a,
          span * 0.96,
          1.7 + g * 0.6,
          2.8 + Math.abs(a) * 2.2,
          cBackLeaf,
          rimTint,
          cStripe
        );
      }

      // Foreground arching rosette tier
      const frontAngles = [-0.92, -0.34, 0.34, 0.92];
      for (let k = 0; k < frontAngles.length; k++) {
        const a = frontAngles[k] + sway * 1.15;
        const isCenter = k === 1 || k === 2;
        drawBromeliadStrapLeaf(
          ctx,
          x,
          y - 0.8,
          a,
          span * (isCenter ? 0.88 : 1.08),
          (isCenter ? 1.85 : 1.65) + g * 0.55,
          isCenter ? 1.8 : 3.4,
          isCenter ? cFrontLeaf : cMidLeaf,
          rimTint,
          cStripe
        );
      }

      // Vivid multi-petal coral-crimson inner bract star
      const bractOuter = dry ? '#8a4c42' : isNight ? '#7c344a' : '#b83c54';
      const bractInner = dry ? '#b26859' : isNight ? '#b55674' : '#e6647a';
      const bractAngles = [-0.95, -0.35, 0.35, 0.95];
      for (let b = 0; b < bractAngles.length; b++) {
        const ba = bractAngles[b] + sway;
        const bl = 3.2 + g * 2.6;
        const bx = x + Math.sin(ba) * bl;
        const by = y - 2.6 - Math.cos(ba) * bl * 0.85;
        ctx.fillStyle = b === 1 || b === 2 ? bractInner : bractOuter;
        ctx.beginPath();
        ctx.moveTo(x - 1.1, y - 2.4);
        ctx.quadraticCurveTo(x + Math.sin(ba) * bl * 0.55, y - 3.6 - bl * 0.45, bx, by);
        ctx.quadraticCurveTo(x + Math.sin(ba) * bl * 0.35, y - 2.0, x + 1.1, y - 2.4);
        ctx.closePath();
        ctx.fill();
      }

      // Recessed central water-cup tank with glistening aqua meniscus
      ctx.fillStyle = '#1b1116';
      ctx.beginPath();
      ctx.ellipse(x, y - 3.6, 2.2 + g * 0.6, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
      if (humidityPct >= 62) {
        const shimmer = 0.55 + 0.35 * Math.sin(t * 2.8 + seed * 5);
        ctx.fillStyle = isNight
          ? `rgba(116, 232, 248, ${shimmer.toFixed(2)})`
          : `rgba(148, 240, 234, ${shimmer.toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(x, y - 3.5, 1.5 + g * 0.4, 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!dry && g > 0.72) {
        ctx.fillStyle = isNight ? '#ffe399' : '#fff0a8';
        ctx.fillRect(Math.round(x - 0.5), Math.round(y - 5.4), 1.4, 1.8);
      }
    }
  }

  // 2) Refined botanical anchor reticles ONLY when player enters Wall Planting Mode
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
      const r = compatible ? 6.5 + pulse * 1.4 : 4.5;
      if (compatible) {
        ctx.fillStyle = `rgba(128, 255, 220, ${(0.08 + pulse * 0.08).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(ax, ay, r + 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = compatible
        ? `rgba(148, 255, 228, ${(0.48 + pulse * 0.44).toFixed(2)})`
        : 'rgba(180, 200, 196, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ax, ay, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = hasPlant
        ? 'rgba(255, 224, 130, 0.9)'
        : compatible
          ? 'rgba(150, 255, 228, 0.9)'
          : 'rgba(180, 200, 196, 0.35)';
      ctx.fillRect(ax - 1, ay - 1, 2, 2);
    }
  }
  ctx.restore();
}
