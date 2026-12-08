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
  rockShadow: string;
  rockMid: string;
  rockLit: string;
  wetSheen: string;
  trunkDark: string;
  trunkMid: string;
  mossDark: string;
  mossMid: string;
  mossLit: string;
  veilRgba: string;
}

function getWallPalette(style: BackWallStyle, mood: BackdropMood): WallPalette {
  const moodVeil =
    mood === 'azure_cavern'
      ? 'rgba(18, 56, 78, 0.20)'
      : mood === 'amber_amazon'
        ? 'rgba(54, 38, 18, 0.18)'
        : mood === 'starlight_grotto'
          ? 'rgba(26, 26, 66, 0.22)'
          : 'rgba(16, 46, 38, 0.18)';

  if (style === 'bark_fiber') {
    return {
      baseDark: '#101914',
      rockShadow: '#1e1913',
      rockMid: '#2e251b',
      rockLit: '#423628',
      wetSheen: 'rgba(116, 152, 134, 0.22)',
      trunkDark: '#17120d',
      trunkMid: '#292017',
      mossDark: '#183424',
      mossMid: '#244c33',
      mossLit: '#366845',
      veilRgba: moodVeil,
    };
  }
  if (style === 'slate_cliff') {
    return {
      baseDark: '#101a1e',
      rockShadow: '#1a252a',
      rockMid: '#28373e',
      rockLit: '#3b4e57',
      wetSheen: 'rgba(138, 194, 206, 0.22)',
      trunkDark: '#181d1c',
      trunkMid: '#262d2b',
      mossDark: '#163329',
      mossMid: '#214b3a',
      mossLit: '#336750',
      veilRgba: moodVeil,
    };
  }
  // volcanic_wall
  return {
    baseDark: '#0e1314',
    rockShadow: '#181b1c',
    rockMid: '#252829',
    rockLit: '#36393b',
    wetSheen: 'rgba(126, 174, 170, 0.20)',
    trunkDark: '#141515',
    trunkMid: '#22211f',
    mossDark: '#163523',
    mossMid: '#235234',
    mossLit: '#377048',
    veilRgba: moodVeil,
  };
}

/**
 * Bakes a sculpted HD-2D 3D living back-wall (flush against the rear tank glass at 0.80x parallax)
 * featuring layered rock strata, embedded gnarled tree roots, damp crevices, and a calm dark central recess
 * so foreground hardscape and critters always pop with clean visual separation.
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

  // 1) Recessed dark rear wall base (subtle top-to-bottom ambient occlusion)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, wallBotY);
  bgGrad.addColorStop(0, pal.rockShadow);
  bgGrad.addColorStop(0.55, pal.baseDark);
  bgGrad.addColorStop(1, '#091110');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, fullW, wallBotY);

  // 2) Sculpted wall geometry by material style
  if (style === 'bark_fiber') {
    // Organic vertical bark ridges & humus relief flanking left/right + softer central recess
    for (let x = 0; x < fullW; x += 6) {
      const distCenter = Math.abs(x - fullW * 0.5) / (fullW * 0.5);
      const ridgeH = Math.round(wallBotY * (0.68 + distCenter * 0.32));
      const col = rng() > 0.45 ? pal.rockMid : pal.rockShadow;
      ctx.fillStyle = col;
      ctx.fillRect(x, 0, 5, ridgeH);
      // Bark fissure shadow + warm highlight edge
      ctx.fillStyle = pal.trunkDark;
      ctx.fillRect(x + 4, 0, 1, ridgeH);
      if (distCenter > 0.28 && rng() > 0.35) {
        ctx.fillStyle = pal.rockLit;
        ctx.fillRect(x + 1, Math.round(rng() * 34), 2, Math.round(18 + rng() * 54));
      }
    }
    // Embedded gnarled tree trunks & buttress roots framing left and right corners
    const trunks = [
      { x0: pad + 18, x1: pad + 62, w: 22 },
      { x0: pad + 132, x1: pad + 96, w: 14 },
      { x0: pad + WORLD_W - 34, x1: pad + WORLD_W - 84, w: 24 },
      { x0: pad + WORLD_W - 142, x1: pad + WORLD_W - 110, w: 13 },
    ];
    for (let ti = 0; ti < trunks.length; ti++) {
      const tr = trunks[ti];
      for (let y = 0; y < wallBotY; y += 2) {
        const p = y / Math.max(1, wallBotY);
        const cx = Math.round(tr.x0 + (tr.x1 - tr.x0) * p + Math.sin(y * 0.05 + ti) * 4);
        const w = Math.max(5, Math.round(tr.w * (1.15 - p * 0.35)));
        ctx.fillStyle = pal.trunkDark;
        ctx.fillRect(cx - Math.floor(w * 0.5), y, w, 2);
        ctx.fillStyle = pal.trunkMid;
        ctx.fillRect(cx - Math.floor(w * 0.35), y, Math.max(2, Math.floor(w * 0.55)), 2);
        if (y % 6 === 0) {
          ctx.fillStyle = pal.rockLit;
          ctx.fillRect(cx - Math.floor(w * 0.3), y, 2, 1);
        }
      }
    }
  } else if (style === 'slate_cliff') {
    // Layered stepped shale/seiryu strata with horizontal ledges & diagonal fractures
    const strataCount = 9;
    for (let s = 0; s < strataCount; s++) {
      const yBase = Math.round((s / strataCount) * wallBotY);
      const bandH = Math.round(wallBotY / strataCount) + 4;
      for (let x = 0; x < fullW; x += 4) {
        const tilt = Math.round(Math.sin(x * 0.014 + s * 0.9) * 5 + (x / fullW - 0.5) * (s % 2 === 0 ? 10 : -8));
        const y0 = Math.max(0, yBase + tilt);
        const distCenter = Math.abs(x - fullW * 0.5) / (fullW * 0.5);
        ctx.fillStyle = s % 2 === 0 ? pal.rockMid : pal.rockShadow;
        ctx.fillRect(x, y0, 4, bandH);
        // Crisp top-edge ledge highlight (subdued in center negative space)
        ctx.fillStyle = distCenter > 0.22 ? pal.rockLit : pal.rockMid;
        ctx.fillRect(x, y0, 4, 2);
        ctx.fillStyle = pal.baseDark;
        ctx.fillRect(x, y0 - 1, 4, 1);
      }
    }
    // Subtle diagonal mineral veins
    ctx.fillStyle = pal.wetSheen;
    for (let v = 0; v < 14; v++) {
      const vx = Math.round(rng() * fullW);
      const vy = Math.round(rng() * (wallBotY - 30));
      const len = Math.round(14 + rng() * 26);
      for (let k = 0; k < len; k += 2) {
        ctx.fillRect(vx + k, vy + Math.round(k * 0.55), 2, 1);
      }
    }
  } else {
    // volcanic_wall: sculpted dark basalt overhang ribs + vesicular porous rock texture
    for (let b = 0; b < 24; b++) {
      const bx = Math.round(rng() * fullW);
      const by = Math.round(rng() * (wallBotY - 24));
      const bw = Math.round(28 + rng() * 52);
      const bh = Math.round(16 + rng() * 34);
      ctx.fillStyle = pal.rockShadow;
      ctx.fillRect(bx - Math.floor(bw * 0.5), by, bw, bh);
      ctx.fillStyle = pal.rockMid;
      ctx.fillRect(bx - Math.floor(bw * 0.44), by + 1, Math.round(bw * 0.86), Math.max(4, bh - 4));
      ctx.fillStyle = pal.rockLit;
      ctx.fillRect(bx - Math.floor(bw * 0.38), by + 1, Math.round(bw * 0.65), 2);
    }
    // Fine volcanic pores
    ctx.fillStyle = '#090c0d';
    for (let p = 0; p < 260; p++) {
      const px = Math.round(rng() * fullW);
      const py = Math.round(rng() * wallBotY);
      ctx.fillRect(px, py, 2, 1 + (p % 2));
    }
  }

  // 3) Sculpted upper waterfall cleft notch aligned neatly behind waterfallX
  const wfX = pad + Math.round(waterfallX);
  ctx.fillStyle = '#091416';
  ctx.fillRect(wfX - 10, 0, 22, Math.min(wallBotY, 128));
  ctx.fillStyle = pal.wetSheen;
  ctx.fillRect(wfX - 12, 8, 2, Math.min(wallBotY - 12, 118));
  ctx.fillRect(wfX + 12, 8, 2, Math.min(wallBotY - 12, 118));

  // 4) Recessed dark negative-space vignette behind center hero zone (x=210..430, y=68..waterY)
  // Guarantees hero driftwood, dart frogs, and fish pop crisply against a calm shadowy backdrop
  const negGrad = ctx.createRadialGradient(
    fullW * 0.5,
    Math.round(waterY * 0.62),
    18,
    fullW * 0.5,
    Math.round(waterY * 0.62),
    165
  );
  negGrad.addColorStop(0, 'rgba(6, 13, 12, 0.44)');
  negGrad.addColorStop(0.65, 'rgba(6, 13, 12, 0.22)');
  negGrad.addColorStop(1, 'rgba(6, 13, 12, 0)');
  ctx.fillStyle = negGrad;
  ctx.fillRect(0, 0, fullW, wallBotY);

  // 5) Subtle organic wall-crevice moss pockets along upper ledges (muted back-wall contrast)
  if (buildStage === 'flora' || buildStage === 'complete') {
    for (let m = 0; m < 18; m++) {
      const side = m % 2 === 0 ? 0.14 + rng() * 0.24 : 0.64 + rng() * 0.26;
      const mx = Math.round(pad + side * WORLD_W);
      const my = Math.round(14 + rng() * Math.max(40, waterY - 54));
      const mw = Math.round(10 + rng() * 18);
      const mh = Math.round(4 + rng() * 7);
      ctx.fillStyle = pal.mossDark;
      ctx.fillRect(mx - Math.floor(mw * 0.5), my, mw, mh);
      ctx.fillStyle = pal.mossMid;
      ctx.fillRect(mx - Math.floor(mw * 0.4), my, Math.max(4, mw - 4), Math.max(2, mh - 2));
      ctx.fillStyle = pal.mossLit;
      ctx.fillRect(mx - Math.floor(mw * 0.3), my, Math.max(2, Math.floor(mw * 0.45)), 1);
    }
  }

  // 6) Unified atmospheric mood wash so ANY back-wall + hardscape combination shares one color temperature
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
    // Narrow, softer upper waterfall feeding cleanly into the main hero waterfall below
    const g = ctx.createLinearGradient(wx - 7, topY, wx + 9, topY);
    g.addColorStop(0, 'rgba(92, 184, 186, 0)');
    g.addColorStop(0.5, 'rgba(176, 238, 236, 0.24)');
    g.addColorStop(1, 'rgba(92, 184, 186, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(wx - 7, topY, 16, span);

    const threads = [-3, 0, 3, 5];
    for (let i = 0; i < threads.length; i++) {
      const tx = wx + threads[i];
      for (let k = 0; k < 4; k++) {
        const prog = ((t * (speed / Math.max(24, span)) + k * 0.25 + i * 0.19) % 1);
        const sy = Math.round(topY + prog * span);
        const len = Math.min(8, Math.max(3, endY - sy));
        ctx.fillStyle = i % 2 === 0 ? 'rgba(214, 250, 248, 0.46)' : 'rgba(148, 224, 224, 0.34)';
        ctx.fillRect(tx, sy, 1, len);
      }
    }
    // Tiny soft crest shimmer at upper cliff lip
    ctx.fillStyle = 'rgba(222, 252, 250, 0.42)';
    ctx.fillRect(wx - 4, topY + 2, 9, 1);
  } else {
    // seep_curtain: calm 1px wet glistening trails sliding down flanking damp rock fissures
    const fissures = [wx - 6, wx + 1, wx + 8, Math.round(wx + 240), Math.round(wx + 370)];
    for (let i = 0; i < fissures.length; i++) {
      const fx = fissures[i];
      if (fx < 12 || fx > WORLD_W - 12) continue;
      ctx.fillStyle = 'rgba(136, 206, 204, 0.14)';
      ctx.fillRect(fx, topY + 8, 1, span - 8);
      const dropY = Math.round(topY + 8 + ((t * (14 + (i % 3) * 4) + i * 29) % Math.max(16, span - 12)));
      ctx.fillStyle = 'rgba(210, 248, 246, 0.48)';
      ctx.fillRect(fx, dropY, 1, 3);
    }
  }
  ctx.restore();
}

/**
 * Renders living wall flora (locked to backWallOffsetX) at muted back-wall contrast & 0.7x scale,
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
  // 1) Draw planted living wall flora (muted back-wall palette so hero hardscape stays crisp)
  for (let i = 0; i < plants.length; i++) {
    const p = plants[i];
    const anc = anchorMap[p.anchorId];
    if (!anc) continue;
    const x = Math.round(anc.x + shiftX);
    const y = Math.round(anc.y);
    const g = Math.max(0.25, Math.min(1.0, p.growth));

    // Soft crevice grounding shadow
    ctx.fillStyle = 'rgba(4, 10, 9, 0.42)';
    ctx.fillRect(x - 5, y, 10, 2);

    if (p.species === 'velvet_moss') {
      const rw = Math.round(7 + g * 9);
      const rh = Math.round(3 + g * 4);
      ctx.fillStyle = dry ? '#4b552c' : '#1b3e28';
      ctx.fillRect(x - Math.floor(rw * 0.5), y - rh + 2, rw, rh);
      ctx.fillStyle = dry ? '#6f793e' : '#2a5f3b';
      ctx.fillRect(x - Math.floor(rw * 0.4), y - rh + 1, Math.max(4, rw - 3), Math.max(2, rh - 1));
      ctx.fillStyle = dry ? '#8e9650' : '#407e50';
      ctx.fillRect(x - Math.floor(rw * 0.25), y - rh + 1, Math.max(2, Math.floor(rw * 0.45)), 1);
    } else if (p.species === 'hanging_vine') {
      const strands = g > 0.6 ? 3 : 2;
      for (let s = 0; s < strands; s++) {
        const sx0 = x + (s - 1) * 4;
        const len = Math.round((14 + g * 28) * (s === 1 ? 1.1 : 0.82));
        for (let dy = 0; dy < len; dy += 2) {
          const sway = Math.round(Math.sin(t * 1.4 + dy * 0.14 + s * 1.7 + i) * (0.4 + (dy / len) * 1.1));
          const px = sx0 + sway;
          const py = y + dy;
          ctx.fillStyle = '#142a1d';
          ctx.fillRect(px, py, 1, 2);
          if (dy % 4 === 0 && dy > 2) {
            const side = (dy / 4 + s) % 2 === 0 ? -1 : 1;
            ctx.fillStyle = dry ? '#6b753d' : '#2c613c';
            ctx.fillRect(px + side, py, 2, 2);
            ctx.fillStyle = dry ? '#8b924e' : '#448252';
            ctx.fillRect(px + side * 2, py, 1, 1);
          }
        }
      }
    } else if (p.species === 'wall_fern') {
      const frondCount = g > 0.65 ? 5 : 3;
      for (let f = 0; f < frondCount; f++) {
        const ang = (f - (frondCount - 1) * 0.5) * 0.48;
        const flen = Math.round((6 + g * 9) * (f % 2 === 0 ? 1.0 : 0.82));
        const sway = Math.sin(t * 1.6 + f + i) * 0.6;
        for (let step = 1; step <= flen; step++) {
          const frac = step / flen;
          const fx = Math.round(x + Math.sin(ang) * step * 1.35 + sway * frac);
          const fy = Math.round(y - Math.cos(ang) * step * 0.8 + frac * frac * 3.2);
          ctx.fillStyle = dry
            ? frac > 0.6
              ? '#8e9650'
              : '#5c6633'
            : frac > 0.65
              ? '#448252'
              : '#275938';
          ctx.fillRect(fx, fy, step % 2 === 0 ? 2 : 1, 1);
        }
      }
    } else {
      // mini_bromeliad: compact muted rosette with subtle ruby-coral heart
      const span = Math.round(5 + g * 5);
      ctx.fillStyle = '#1c422c';
      ctx.fillRect(x - span, y - 3, span * 2, 3);
      ctx.fillStyle = '#2e6641';
      ctx.fillRect(x - Math.max(3, span - 2), y - 6, Math.max(6, (span - 2) * 2), 3);
      ctx.fillStyle = '#478456';
      ctx.fillRect(x - 3, y - 8, 6, 2);
      ctx.fillStyle = dry ? '#8c5347' : '#a84e5e';
      ctx.fillRect(x - 1, y - 6, 3, 2);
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
