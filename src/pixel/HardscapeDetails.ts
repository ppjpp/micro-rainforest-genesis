export function drawWetWaterlineBand(
  ctx: CanvasRenderingContext2D,
  width: number,
  waterY: number,
  elapsedSec: number
): void {
  const safeW = Math.max(1, width);
  ctx.save();

  // Dark damp capillary soaking transition (+/- 6px around waterline)
  const bandGrad = ctx.createLinearGradient(0, waterY - 6, 0, waterY + 6);
  bandGrad.addColorStop(0, 'rgba(12, 22, 18, 0)');
  bandGrad.addColorStop(0.42, 'rgba(10, 24, 22, 0.36)');
  bandGrad.addColorStop(0.55, 'rgba(16, 42, 40, 0.30)');
  bandGrad.addColorStop(1, 'rgba(12, 22, 18, 0)');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, waterY - 6, safeW, 12);

  // Subtle dark shadow just beneath meniscus + bright water rim highlight
  ctx.strokeStyle = 'rgba(8, 18, 18, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, waterY + 1);
  ctx.lineTo(safeW, waterY + 1);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(218, 252, 246, 0.36)';
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  ctx.lineTo(safeW, waterY);
  ctx.stroke();

  // Subtle drifting foam micro-grains along the meniscus
  const count = Math.max(6, Math.min(24, Math.floor(safeW / 24)));
  ctx.fillStyle = 'rgba(232, 255, 252, 0.44)';
  for (let i = 0; i < count; i++) {
    const baseX = (((i * 67 + 13) % 997) / 997) * safeW;
    const fx = (baseX + Math.sin(elapsedSec * 1.1 + i) * 4 + safeW) % safeW;
    const fy = waterY + (i % 2 === 0 ? -1 : 1);
    ctx.fillRect(Math.round(fx), Math.round(fy), 2, 1);
  }

  ctx.restore();
}

export function drawUnderwaterCaustics(
  ctx: CanvasRenderingContext2D,
  viewX: number,
  waterY: number,
  width: number,
  height: number,
  elapsedSec: number,
  lightStrength: number
): void {
  const safeStrength = Math.max(0, Math.min(1, lightStrength));
  if (safeStrength <= 0.02 || height <= 4) return;

  const bandH = Math.max(12, height * 0.55);
  const cols = Math.max(4, Math.min(18, Math.floor(width / 32)));

  ctx.save();
  for (let i = 0; i < cols; i++) {
    const phase = elapsedSec * 1.3 + i * 0.9;
    const cx = ((i + 0.5) / cols) * width + Math.sin(phase) * 8 - (viewX % 16) * 0.15;
    const cy = waterY + 8 + ((i * 19) % Math.max(12, Math.floor(bandH * 0.7)));
    const alpha = (0.06 + 0.08 * (0.5 + 0.5 * Math.cos(phase))) * safeStrength;

    ctx.fillStyle = `rgba(186, 252, 244, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4);
    ctx.lineTo(cx + 10, cy);
    ctx.lineTo(cx, cy + 4);
    ctx.lineTo(cx - 10, cy);
    ctx.closePath();
    ctx.fill();

    // Diagonal prism light filament connecting adjacent ripples
    ctx.strokeStyle = `rgba(210, 255, 248, ${(alpha * 0.65).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy - 3);
    ctx.lineTo(cx + 8, cy + 5);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSubstratePebbleMicroDetail(
  ctx: CanvasRenderingContext2D,
  sandProfile: readonly number[] | Float32Array,
  width: number,
  seed = 42
): void {
  if (sandProfile.length === 0 || width <= 0) return;

  const pebblePalette = ['#5b5246', '#7a6f5d', '#3e382e', '#9e927c', '#6e6448'];
  const leafDetritusPalette = ['#5a3e24', '#6b4d2a', '#46331e'];
  const count = Math.max(14, Math.min(64, Math.floor(width / 8)));

  ctx.save();
  for (let i = 0; i < count; i++) {
    const hash = Math.abs((i * 1103 + seed * 37) % 997);
    const px = Math.floor((hash / 997) * (width - 4));
    const profileIdx = Math.min(
      sandProfile.length - 1,
      Math.max(0, Math.floor((px / Math.max(1, width)) * sandProfile.length))
    );
    const baseY = sandProfile[profileIdx];
    const py = Math.round(baseY + 2 + (hash % 7));

    if (hash % 9 === 0) {
      // Organic fallen leaf-litter resting on sand with contact shadow & subtle vein highlight
      ctx.fillStyle = 'rgba(8, 12, 10, 0.42)';
      ctx.fillRect(px + 1, Math.round(baseY + 3), 4, 1);
      ctx.fillStyle = leafDetritusPalette[hash % leafDetritusPalette.length];
      ctx.fillRect(px, Math.round(baseY + 1), 4, 1);
      ctx.fillRect(px + 1, Math.round(baseY + 2), 3, 1);
      ctx.fillStyle = 'rgba(156, 122, 74, 0.48)';
      ctx.fillRect(px + 1, Math.round(baseY + 1), 2, 1);
    } else {
      const pw = hash % 4 === 0 ? 3 : 2;
      const ph = hash % 5 === 0 ? 2 : 1;
      // Micro contact shadow beneath each pebble for grounded 3D riverbed texture
      ctx.fillStyle = 'rgba(8, 14, 14, 0.46)';
      ctx.fillRect(px + 1, py + ph, pw, 1);
      ctx.fillStyle = pebblePalette[hash % pebblePalette.length];
      ctx.fillRect(px, py, pw, ph);
      if (pw >= 3 || hash % 3 === 0) {
        ctx.fillStyle = 'rgba(222, 214, 194, 0.34)';
        ctx.fillRect(px, py, 1, 1);
      }
    }

    // Occasional fine quartz glint
    if (hash % 11 === 0) {
      ctx.fillStyle = 'rgba(242, 248, 246, 0.52)';
      ctx.fillRect(px, py, 1, 1);
    }
  }
  ctx.restore();
}

export function drawDriftwoodBarkDetail(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  seed = 17
): void {
  if (width <= 4 || height <= 4) return;
  const lines = Math.max(3, Math.min(10, Math.floor(height / 5)));

  ctx.save();
  ctx.lineWidth = 1;
  for (let i = 0; i < lines; i++) {
    const hash = Math.abs((i * 73 + seed * 19) % 100);
    const ly = y + ((i + 0.5) / lines) * height;
    const segStart = x + (hash % 20) * 0.01 * width;
    const segEnd = x + width - ((hash * 3) % 20) * 0.01 * width;
    const midY = ly + (i % 2 === 0 ? 1.5 : -1.2);

    // Carved dark bark fissure paired with 1px warm sunlit ridge bevel
    ctx.strokeStyle = 'rgba(24, 15, 9, 0.42)';
    ctx.beginPath();
    ctx.moveTo(segStart, ly);
    ctx.lineTo((segStart + segEnd) * 0.5, midY);
    ctx.lineTo(segEnd, ly);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(176, 146, 108, 0.26)';
    ctx.beginPath();
    ctx.moveTo(segStart, ly - 1);
    ctx.lineTo((segStart + segEnd) * 0.5, midY - 1);
    ctx.lineTo(segEnd, ly - 1);
    ctx.stroke();
  }
  ctx.restore();
}
