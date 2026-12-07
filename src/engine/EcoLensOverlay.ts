export type EcoLensMode = 'off' | 'nitrogen' | 'microclimate' | 'shelter';

export interface EcoLensShelterPoint {
  x: number;
  y: number;
  label: string;
}

export interface EcoLensFloraPoint {
  x: number;
  y: number;
  label: string;
}

export interface EcoLensCritterPoint {
  x: number;
  y: number;
  label: string;
  isAquatic?: boolean;
}

export interface EcoLensSnapshot {
  worldW: number;
  worldH: number;
  waterY: number;
  waterfallX: number;
  ammonia: number;
  nitrite: number;
  nitrate: number;
  dissolvedO2: number;
  humidityPct: number;
  flowIntensity: number;
  anaerobicXs: number[];
  shelters: EcoLensShelterPoint[];
  floraPoints?: EcoLensFloraPoint[];
  critterPoints?: EcoLensCritterPoint[];
}

export function summarizeEcoLensDiagnostics(snapshot: EcoLensSnapshot): string[] {
  const notes: string[] = [];
  if (snapshot.ammonia > 0.25 || snapshot.nitrite > 0.25) {
    notes.push(
      `⚠️ 氮循环毒峰偏高（NH₃ ${snapshot.ammonia.toFixed(2)} / NO₂⁻ ${snapshot.nitrite.toFixed(2)}）`
    );
  } else {
    notes.push(`✓ 氮循环稳态（NO₃⁻ ${snapshot.nitrate.toFixed(1)} ppm）`);
  }

  if (snapshot.anaerobicXs.length > 0) {
    notes.push(`🕳 底部检测到 ${snapshot.anaerobicXs.length} 处厌氧黑斑区`);
  }

  if (snapshot.dissolvedO2 < 5.5) {
    notes.push(`🫧 水体溶氧偏低（${snapshot.dissolvedO2.toFixed(1)} mg/L），建议增大瀑布流速`);
  }

  if (snapshot.humidityPct > 88) {
    notes.push(`💧 空气湿度偏高（${Math.round(snapshot.humidityPct)}%），注意通风防白霉`);
  } else if (snapshot.humidityPct < 58) {
    notes.push(`🌵 空气偏干（${Math.round(snapshot.humidityPct)}%），蛙类倾向躲入庇护点`);
  }

  if (snapshot.shelters.length > 0) {
    notes.push(`🐸 已标注 ${snapshot.shelters.length} 处蛙类庇护与浴水点`);
  }

  return notes;
}

interface PlacedLabelRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function drawStaggeredTag(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  label: string,
  accentColor: string,
  bgColor: string,
  placed: PlacedLabelRect[],
  viewW: number,
  viewH: number,
  uiScale: number,
  fontSize: number
): void {
  if (anchorX < -6 || anchorX > viewW + 6 || anchorY < -6 || anchorY > viewH + 6) {
    return;
  }
  const padX = Math.round(7 * uiScale);
  const measuredW =
    typeof ctx.measureText === 'function'
      ? ctx.measureText(label).width
      : label.length * fontSize * 0.92;
  const safeTextW = Number.isFinite(measuredW) && measuredW > 0 ? measuredW : label.length * fontSize * 0.92;
  const boxW = Math.max(
    Math.round(44 * uiScale),
    Math.min(Math.round(156 * uiScale), Math.ceil(safeTextW) + padX * 2)
  );
  const boxH = Math.round(17 * uiScale);
  const margin = Math.round(6 * uiScale);
  const lx = Math.max(margin, Math.min(viewW - boxW - margin, anchorX - boxW * 0.5));
  let ly = Math.max(margin + 2, Math.min(viewH - boxH - margin, anchorY - boxH - Math.round(8 * uiScale)));

  for (let attempt = 0; attempt < 5; attempt++) {
    let collides = false;
    for (let j = 0; j < placed.length; j++) {
      const p = placed[j];
      if (
        lx < p.x + p.w + 4 * uiScale &&
        lx + boxW + 4 * uiScale > p.x &&
        ly < p.y + p.h + 3 * uiScale &&
        ly + boxH + 3 * uiScale > p.y
      ) {
        collides = true;
        break;
      }
    }
    if (!collides) break;
    ly = ly - Math.round(20 * uiScale);
    if (ly < margin + 2) {
      ly = Math.min(viewH - boxH - margin, anchorY + Math.round((12 + attempt * 10) * uiScale));
    }
  }

  placed.push({ x: lx, y: ly, w: boxW, h: boxH });

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = Math.max(1, 1.1 * uiScale);
  ctx.beginPath();
  ctx.moveTo(anchorX, anchorY);
  ctx.lineTo(lx + boxW * 0.5, ly + boxH * 0.5);
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(anchorX, anchorY, 2.5 * uiScale, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bgColor;
  ctx.fillRect(lx, ly, boxW, boxH);
  ctx.strokeStyle = accentColor;
  ctx.strokeRect(lx, ly, boxW, boxH);

  ctx.fillStyle = '#f4fffb';
  ctx.fillText(label, lx + padX, ly + Math.round(12 * uiScale));
}

export function drawEcoLensOverlay(
  ctx: CanvasRenderingContext2D,
  viewX: number,
  viewY: number,
  viewW: number,
  viewH: number,
  scale: number,
  mode: EcoLensMode,
  snapshot: EcoLensSnapshot,
  elapsedSec: number
): void {
  if (mode === 'off') return;

  const safeScale = scale > 0.05 ? scale : 1;
  const uiScale = Math.max(1, Math.min(2.6, viewW / 350));
  const fontSize = Math.round(10.5 * uiScale);
  const toX = (wx: number) => (wx - viewX) * safeScale;
  const toY = (wy: number) => (wy - viewY) * safeScale;
  const pulse = 0.55 + 0.45 * Math.sin(elapsedSec * 3.2);
  const topBannerY = viewH >= 320 * uiScale ? Math.round(56 * uiScale) : Math.round(10 * uiScale);

  ctx.save();
  ctx.fillStyle = 'rgba(6, 14, 18, 0.28)';
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.font = `${fontSize}px sans-serif`;

  if (mode === 'nitrogen') {
    const floraPts = snapshot.floraPoints ?? [];
    const critters = snapshot.critterPoints ?? [];
    const baseSubY = toY(Math.min(snapshot.worldH - 20, snapshot.waterY + 58));

    const highNutrients = snapshot.ammonia > 0.25 || snapshot.nitrite > 0.25 || snapshot.nitrate > 25;
    const summaryText = highNutrients
      ? '养分偏高 · 建议多插水草或轻换一点水'
      : '水质净吸顺畅 · 水草正吃掉多余肥料';
    const bannerX = Math.round(12 * uiScale);
    const bannerY = topBannerY;
    const bannerW = Math.min(viewW - bannerX * 2, Math.round(238 * uiScale));
    const bannerH = Math.round(24 * uiScale);
    ctx.fillStyle = 'rgba(10, 22, 26, 0.86)';
    ctx.fillRect(bannerX, bannerY, bannerW, bannerH);
    ctx.strokeStyle = highNutrients ? 'rgba(255, 196, 86, 0.78)' : 'rgba(110, 245, 213, 0.78)';
    ctx.lineWidth = Math.max(1, uiScale);
    ctx.strokeRect(bannerX, bannerY, bannerW, bannerH);
    ctx.fillStyle = highNutrients ? '#ffe28a' : '#b8ffea';
    ctx.fillText(summaryText, bannerX + Math.round(8 * uiScale), bannerY + Math.round(16 * uiScale));

    // Prefer in-viewport flora targets; never clamp off-screen targets to screen edges
    const visibleFlora: Array<{ px: number; py: number }> = [];
    const allProjectedFlora: Array<{ px: number; py: number }> = [];
    for (let i = 0; i < floraPts.length; i++) {
      const px = toX(floraPts[i].x);
      const py = toY(floraPts[i].y);
      const proj = { px, py };
      allProjectedFlora.push(proj);
      if (px >= 8 && px <= viewW - 8 && py >= 8 && py <= viewH - 8) {
        visibleFlora.push(proj);
      }
    }
    const targetFloraPool = visibleFlora.length > 0 ? visibleFlora : allProjectedFlora;

    const sourceXs: number[] = [];
    for (let i = 0; i < critters.length; i++) {
      if (critters[i].isAquatic !== false) {
        const cx = toX(critters[i].x);
        if (cx > 12 && cx < viewW - 12) sourceXs.push(cx);
      }
    }
    if (sourceXs.length === 0) {
      sourceXs.push(viewW * 0.36, viewW * 0.64);
    }

    for (let s = 0; s < sourceXs.length; s++) {
      const sx = sourceXs[s];
      for (let p = 0; p < 3; p++) {
        const prog = (elapsedSec * 0.45 + p * 0.33 + s * 0.17) % 1;
        const px = sx + Math.sin(elapsedSec * 2 + p + s) * 6 * uiScale;
        const py = baseSubY - prog * 36 * safeScale;
        ctx.fillStyle = `rgba(255, 190, 82, ${(1 - prog * 0.55).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, 2.5 * uiScale, 0, Math.PI * 2);
        ctx.fill();
      }

      if (targetFloraPool.length > 0) {
        const target = targetFloraPool[s % targetFloraPool.length];
        const tx = target.px;
        const ty = target.py;
        ctx.strokeStyle = `rgba(110, 245, 213, ${(0.55 + pulse * 0.35).toFixed(2)})`;
        ctx.lineWidth = Math.max(1.5, 1.4 * uiScale);
        ctx.beginPath();
        ctx.moveTo(sx, baseSubY - 10 * uiScale);
        ctx.lineTo((sx + tx) * 0.5, Math.min(baseSubY, ty) - 10 * uiScale);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.fillStyle = '#6ef5d5';
        ctx.beginPath();
        ctx.arc(tx, ty, 3 * uiScale, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = 0; i < snapshot.anaerobicXs.length; i++) {
      const ax = toX(snapshot.anaerobicXs[i]);
      if (ax < 12 || ax > viewW - 12) continue;
      const ay = toY(Math.min(snapshot.worldH - 18, snapshot.waterY + 66));
      const r = (9 + pulse * 4) * Math.min(1.6, safeScale);
      ctx.strokeStyle = `rgba(255, 92, 118, ${(0.6 + pulse * 0.35).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.4, 1.3 * uiScale);
      ctx.beginPath();
      ctx.arc(ax, ay, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 198, 92, 0.94)';
      ctx.fillText('厌氧区', ax - Math.round(16 * uiScale), ay - r - Math.round(5 * uiScale));
    }
  } else if (mode === 'microclimate') {
    const waterLineY = toY(snapshot.waterY);

    // Draw aerial humidity ribbons only when aerial canopy zone is actually visible
    if (waterLineY > 36 * uiScale) {
      const canopyStartY = Math.min(waterLineY - 16 * uiScale, topBannerY + Math.round(30 * uiScale));
      const canopySpan = Math.max(12 * uiScale, waterLineY - 12 * uiScale - canopyStartY);
      ctx.lineWidth = Math.max(1.6, 1.5 * uiScale);
      for (let b = 0; b < 3; b++) {
        const ribbonY = canopyStartY + (b / 3) * canopySpan;
        const drift = ((elapsedSec * 42 + b * 95) % Math.max(180, viewW)) - 60;
        ctx.strokeStyle = `rgba(128, 248, 224, ${(0.34 + pulse * 0.25).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(drift, ribbonY);
        ctx.lineTo(drift + 58 * uiScale, ribbonY - 6 * uiScale);
        ctx.lineTo(drift + 112 * uiScale, ribbonY + 2 * uiScale);
        ctx.stroke();
      }
    }

    const wfX = Math.max(36 * uiScale, Math.min(viewW - 36 * uiScale, toX(snapshot.waterfallX)));
    for (let k = 0; k < 3; k++) {
      const waveR = (((elapsedSec * 22 + k * 14) % 42) + 8) * uiScale;
      ctx.strokeStyle = `rgba(116, 248, 255, ${(0.68 - waveR / (66 * uiScale)).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.4, 1.4 * uiScale);
      ctx.beginPath();
      ctx.arc(wfX, waterLineY, waveR, 0, Math.PI * 2);
      ctx.stroke();
    }

    const bx = Math.round(12 * uiScale);
    const by = topBannerY;
    const bw = Math.round(142 * uiScale);
    const bh = Math.round(22 * uiScale);
    ctx.fillStyle = 'rgba(10, 24, 28, 0.86)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = 'rgba(128, 248, 224, 0.65)';
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = '#e8fffb';
    ctx.fillText(`林冠湿度 ${Math.round(snapshot.humidityPct)}%`, bx + Math.round(8 * uiScale), by + Math.round(15 * uiScale));

    const wfW = Math.round(84 * uiScale);
    const wfH = Math.round(18 * uiScale);
    const wfLabelX = Math.max(bx, Math.min(viewW - wfW - bx, wfX - wfW * 0.5));
    const wfLabelY = Math.max(by + bh + Math.round(8 * uiScale), waterLineY - Math.round(26 * uiScale));
    ctx.fillStyle = 'rgba(10, 24, 28, 0.86)';
    ctx.fillRect(wfLabelX, wfLabelY, wfW, wfH);
    ctx.fillStyle = '#9cf8ff';
    ctx.fillText('瀑布强氧区', wfLabelX + Math.round(8 * uiScale), wfLabelY + Math.round(13 * uiScale));
  } else if (mode === 'shelter') {
    const placed: PlacedLabelRect[] = [];
    const critters = snapshot.critterPoints ?? [];
    const floraPts = snapshot.floraPoints ?? [];

    for (let i = 0; i < critters.length; i++) {
      const c = critters[i];
      drawStaggeredTag(
        ctx,
        toX(c.x),
        toY(c.y),
        c.label,
        'rgba(110, 245, 213, 0.88)',
        'rgba(10, 26, 24, 0.88)',
        placed,
        viewW,
        viewH,
        uiScale,
        fontSize
      );
    }

    for (let i = 0; i < floraPts.length; i++) {
      const f = floraPts[i];
      drawStaggeredTag(
        ctx,
        toX(f.x),
        toY(f.y),
        f.label,
        'rgba(154, 238, 128, 0.85)',
        'rgba(14, 26, 16, 0.86)',
        placed,
        viewW,
        viewH,
        uiScale,
        fontSize
      );
    }

    for (let i = 0; i < snapshot.shelters.length; i++) {
      const sh = snapshot.shelters[i];
      drawStaggeredTag(
        ctx,
        toX(sh.x),
        toY(sh.y),
        sh.label,
        'rgba(255, 220, 110, 0.9)',
        'rgba(24, 22, 12, 0.88)',
        placed,
        viewW,
        viewH,
        uiScale,
        fontSize
      );
    }
  }

  ctx.restore();
}
