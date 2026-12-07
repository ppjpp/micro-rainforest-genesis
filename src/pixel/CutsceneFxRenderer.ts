import type { ActiveCutscene } from '../engine/CutsceneDirector';

function safeNum(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

export function drawCutsceneWorldFx(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  waterY: number,
  cutscene: ActiveCutscene,
  focusPoint: { x: number; y: number } | null
): void {
  const w = Math.max(64, safeNum(worldW, 640));
  const wy = Math.max(32, safeNum(waterY, 220));
  const p = Math.max(0, Math.min(1, safeNum(cutscene.progress, 0)));
  const fade = Math.sin(p * Math.PI);
  if (fade <= 0.01) return;

  const fx = focusPoint ? safeNum(focusPoint.x, w * 0.5) : safeNum(cutscene.request.focusX ?? w * 0.5, w * 0.5);
  const fy = focusPoint ? safeNum(focusPoint.y, wy * 0.72) : safeNum(cutscene.request.focusY ?? wy * 0.72, wy * 0.72);
  const kind = cutscene.request.kind;

  ctx.save();

  if (kind === 'wonder_unlock') {
    // 2 expanding emerald pixel ripple rings around focusPoint
    for (let r = 0; r < 2; r++) {
      const rad = 10 + ((p * 52 + r * 20) % 58);
      const a = Math.max(0.05, (0.65 - rad / 95) * fade);
      ctx.strokeStyle = `rgba(110, 245, 213, ${a.toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(Math.round(fx), Math.round(fy), rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Whole-tank underwater photosynthetic oxygen wave
    ctx.fillStyle = `rgba(196, 255, 248, ${(0.65 * fade).toFixed(2)})`;
    for (let i = 0; i < 18; i++) {
      const bx = Math.round(((i * 37 + 19) % Math.max(40, w - 24)) + 12);
      const by = Math.round(wy + 64 - ((p * 72 + i * 11) % 62));
      ctx.fillRect(bx, by, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
    }

    // 3 soft breathing canopy light shafts
    for (let s = 0; s < 3; s++) {
      const sx = w * (0.22 + s * 0.28);
      const a = (0.12 * fade).toFixed(3);
      ctx.fillStyle = `rgba(186, 255, 224, ${a})`;
      ctx.beginPath();
      ctx.moveTo(sx - 12, 0);
      ctx.lineTo(sx + 14, 0);
      ctx.lineTo(sx + 38, wy);
      ctx.lineTo(sx - 4, wy);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === 'mutation_awaken') {
    // Gentle atmospheric dimming backdrop (<= 0.16)
    ctx.fillStyle = `rgba(8, 14, 24, ${(0.15 * fade).toFixed(3)})`;
    ctx.fillRect(0, 0, w, Math.max(wy + 140, 380));

    // Spiral gold & starlight blue stardust around focusPoint
    for (let i = 0; i < 12; i++) {
      const ang = p * 6.2 + i * 0.52;
      const dist = 6 + p * 28 + (i % 3) * 4;
      const sx = Math.round(fx + Math.cos(ang) * dist);
      const sy = Math.round(fy + Math.sin(ang) * dist * 0.72);
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(255, 226, 122, ${(0.85 * fade).toFixed(2)})`
          : `rgba(140, 244, 255, ${(0.85 * fade).toFixed(2)})`;
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Whole-tank glowing spore rain from canopy + golden oxygen bubbles
    for (let i = 0; i < 14; i++) {
      const rx = Math.round(((i * 47 + 23) % Math.max(40, w - 20)) + 10);
      const ry = Math.round(((p * wy + i * 21) % Math.max(24, wy - 6)) + 4);
      ctx.fillStyle = `rgba(156, 250, 238, ${(0.52 * fade).toFixed(2)})`;
      ctx.fillRect(rx, ry, 1, 2);
    }
    ctx.fillStyle = `rgba(255, 228, 128, ${(0.62 * fade).toFixed(2)})`;
    for (let i = 0; i < 10; i++) {
      const ox = Math.round(((i * 59 + 31) % Math.max(40, w - 24)) + 12);
      const oy = Math.round(wy + 58 - ((p * 64 + i * 13) % 54));
      ctx.fillRect(ox, oy, 2, 2);
    }
  } else if (kind === 'offspring_born') {
    // Rising warm green sprouts & mini pixel hearts around focusPoint
    for (let i = 0; i < 6; i++) {
      const px = Math.round(fx + (i - 2.5) * 9 + Math.sin(p * 5 + i) * 3);
      const py = Math.round(fy - 4 - p * 26 - (i % 2) * 5);
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(140, 242, 152, ${(0.85 * fade).toFixed(2)})`
          : `rgba(255, 132, 162, ${(0.85 * fade).toFixed(2)})`;
      ctx.fillRect(px, py, 2, 2);
      ctx.fillRect(px + 1, py - 1, 1, 1);
    }

    // Canopy morning-dew sparkles + warm shore wave
    ctx.fillStyle = `rgba(224, 255, 242, ${(0.58 * fade).toFixed(2)})`;
    for (let i = 0; i < 12; i++) {
      const dx = Math.round(((i * 53 + 17) % Math.max(40, w - 24)) + 12);
      const dy = Math.round(18 + ((i * 19) % Math.max(24, wy - 28)));
      ctx.fillRect(dx, dy, 2, 1);
    }
    ctx.strokeStyle = `rgba(255, 232, 168, ${(0.45 * fade).toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(12, wy);
    ctx.lineTo(w - 12, wy);
    ctx.stroke();
  } else if (kind === 'genesis_opening') {
    // Twin top-down morning light sweeps + waking oxygen wave
    const sweepY = Math.round(p * (wy + 30));
    const origins = [w * 0.28, w * 0.72];
    for (let i = 0; i < origins.length; i++) {
      const ox = origins[i];
      ctx.fillStyle = `rgba(255, 246, 210, ${(0.14 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(ox - 16, 0);
      ctx.lineTo(ox + 16, 0);
      ctx.lineTo(ox + 56, sweepY);
      ctx.lineTo(ox - 28, sweepY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = `rgba(182, 250, 244, ${(0.55 * fade).toFixed(2)})`;
    for (let i = 0; i < 14; i++) {
      const bx = Math.round(((i * 43 + 15) % Math.max(40, w - 24)) + 12);
      const by = Math.round(wy + 52 - p * 44 - (i % 4) * 4);
      ctx.fillRect(bx, by, 2, 1);
    }
  } else if (kind === 'weather_shift') {
    const target = cutscene.request.weatherTarget || 'morning_mist';
    const waveX = Math.round(p * w);
    if (target === 'tropical_shower') {
      ctx.fillStyle = `rgba(216, 250, 255, ${(0.62 * fade).toFixed(2)})`;
      for (let i = 0; i < 16; i++) {
        const sx = Math.round(((i * 41 + waveX) % Math.max(32, w - 16)) + 8);
        ctx.fillRect(sx, Math.round(wy - 2), 3, 1);
        ctx.fillRect(sx + 1, Math.round(wy - 4), 1, 2);
      }
    } else if (target === 'starry_night') {
      ctx.fillStyle = `rgba(116, 248, 224, ${(0.18 * fade).toFixed(3)})`;
      ctx.fillRect(Math.max(0, waveX - 48), 0, 96, wy);
    } else {
      ctx.fillStyle = `rgba(255, 210, 128, ${(0.16 * fade).toFixed(3)})`;
      ctx.fillRect(Math.max(0, waveX - 54), 0, 108, wy);
    }
  } else if (kind === 'rare_visitor') {
    // Gentle dew / morpho-scale shimmer around focusPoint
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + p * 2.2;
      const r = 8 + p * 22;
      const sx = Math.round(fx + Math.cos(ang) * r);
      const sy = Math.round(fy + Math.sin(ang) * r * 0.7);
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(150, 250, 255, ${(0.75 * fade).toFixed(2)})`
          : `rgba(232, 255, 248, ${(0.75 * fade).toFixed(2)})`;
      ctx.fillRect(sx, sy, 2, 1);
    }
  } else {
    // offline_timelapse: 3-stage sunrise -> rain mist -> morning clarity sweep
    const stageColor =
      p < 0.34
        ? `rgba(255, 214, 138, ${(0.16 * fade).toFixed(3)})`
        : p < 0.68
          ? `rgba(156, 224, 232, ${(0.16 * fade).toFixed(3)})`
          : `rgba(184, 255, 236, ${(0.14 * fade).toFixed(3)})`;
    ctx.fillStyle = stageColor;
    ctx.fillRect(0, 0, w, wy);

    const cloudX = Math.round(p * (w + 80) - 40);
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.14 * fade).toFixed(3)})`;
    ctx.fillRect(cloudX, Math.round(wy * 0.22), 64, 10);
    ctx.fillRect(Math.round(w - cloudX), Math.round(wy * 0.44), 52, 8);
  }

  ctx.restore();
}

export function drawCutsceneScreenOverlay(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  cutscene: ActiveCutscene
): void {
  const ratio = Math.max(0, Math.min(1, safeNum(cutscene.letterboxRatio, 0)));
  if (ratio <= 0.01 || canvasW <= 0 || canvasH <= 0) return;

  const barH = Math.max(1, Math.round(canvasH * 0.055 * ratio));

  ctx.save();

  if (typeof ctx.createLinearGradient === 'function') {
    const topGrad = ctx.createLinearGradient(0, 0, 0, barH + 10);
    topGrad.addColorStop(0, `rgba(4, 7, 10, ${(0.78 * ratio).toFixed(2)})`);
    topGrad.addColorStop(0.75, `rgba(4, 7, 10, ${(0.56 * ratio).toFixed(2)})`);
    topGrad.addColorStop(1, 'rgba(4, 7, 10, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, canvasW, barH + 10);

    const botGrad = ctx.createLinearGradient(0, canvasH - barH - 10, 0, canvasH);
    botGrad.addColorStop(0, 'rgba(4, 7, 10, 0)');
    botGrad.addColorStop(0.25, `rgba(4, 7, 10, ${(0.56 * ratio).toFixed(2)})`);
    botGrad.addColorStop(1, `rgba(4, 7, 10, ${(0.78 * ratio).toFixed(2)})`);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, canvasH - barH - 10, canvasW, barH + 10);
  } else {
    ctx.fillStyle = `rgba(4, 7, 10, ${(0.68 * ratio).toFixed(2)})`;
    ctx.fillRect(0, 0, canvasW, barH);
    ctx.fillRect(0, canvasH - barH, canvasW, barH);
  }

  ctx.restore();
}
