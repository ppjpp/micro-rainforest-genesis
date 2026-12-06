export function drawCanopyMistRibbons(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  waterY: number,
  humidityPct: number,
  elapsedSec: number,
  isDay: boolean
): void {
  const humFactor = Math.max(0, Math.min(1, (humidityPct - 55) / 40));
  if (humFactor <= 0.04 || waterY <= 24) return;

  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const yBase = Math.max(16, waterY * (0.2 + i * 0.22));
    const drift = ((elapsedSec * (9 + i * 3) + i * 80) % (worldW + 120)) - 60;
    const outerAlpha = (isDay ? 0.05 : 0.08) * humFactor;
    const coreAlpha = (isDay ? 0.09 : 0.14) * humFactor;

    // Soft outer veil
    ctx.strokeStyle = `rgba(206, 248, 244, ${outerAlpha.toFixed(3)})`;
    ctx.lineWidth = 10 + i * 3;
    ctx.beginPath();
    ctx.moveTo(drift, yBase);
    ctx.quadraticCurveTo(drift + 45, yBase - 8, drift + 96, yBase + 2);
    ctx.stroke();

    // Inner bright mist core
    ctx.strokeStyle = `rgba(224, 255, 252, ${coreAlpha.toFixed(3)})`;
    ctx.lineWidth = 4 + i;
    ctx.beginPath();
    ctx.moveTo(drift + 6, yBase);
    ctx.quadraticCurveTo(drift + 46, yBase - 7, drift + 90, yBase + 1);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWaterfallSprayMist(
  ctx: CanvasRenderingContext2D,
  waterfallX: number,
  waterY: number,
  flowIntensity: number,
  elapsedSec: number
): void {
  const flow = Math.max(0.2, Math.min(2, flowIntensity));
  ctx.save();

  // Soft translucent mist halo at waterfall plunge impact
  const mistRadius = 18 * flow;
  if (typeof ctx.createRadialGradient === 'function') {
    const halo = ctx.createRadialGradient(
      waterfallX,
      waterY - 2,
      2,
      waterfallX,
      waterY - 2,
      mistRadius
    );
    halo.addColorStop(0, `rgba(224, 255, 255, ${(0.22 * Math.min(1.2, flow)).toFixed(2)})`);
    halo.addColorStop(1, 'rgba(224, 255, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(waterfallX, waterY - 2, mistRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Concentric translucent splash rings at plunge zone
  for (let r = 0; r < 2; r++) {
    const wave = ((elapsedSec * 18 * flow + r * 12) % 24) + 5;
    const alpha = Math.max(0.05, 0.36 - wave / 72);
    ctx.strokeStyle = `rgba(218, 252, 255, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(waterfallX, waterY, wave, Math.PI, Math.PI * 2);
    ctx.stroke();
  }

  // Fine pixel spray droplets
  const drops = Math.round(6 * flow);
  ctx.fillStyle = 'rgba(235, 255, 255, 0.58)';
  for (let d = 0; d < drops; d++) {
    const t = (elapsedSec * 2.2 + d * 0.27) % 1;
    const dx = waterfallX + Math.sin(d * 2.4 + elapsedSec * 3) * (10 + t * 14);
    const dy = waterY - 2 - Math.sin(t * Math.PI) * (12 * flow);
    ctx.fillRect(Math.round(dx), Math.round(dy), 1.5, 1.5);
  }

  ctx.restore();
}

export function drawTyndallSunbeams(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  waterY: number,
  elapsedSec: number,
  lightIntensity: number
): void {
  const intensity = Math.max(0, Math.min(1, lightIntensity));
  if (intensity <= 0.08) return;

  ctx.save();
  const beamOrigins = [worldW * 0.28, worldW * 0.68];
  const beamEndY = Math.min(waterY + 48, waterY * 1.35);

  for (let i = 0; i < beamOrigins.length; i++) {
    const ox = beamOrigins[i];
    const sway = Math.sin(elapsedSec * 0.6 + i) * 6;
    const grad = ctx.createLinearGradient(ox, 0, ox + 28 + sway, beamEndY);
    grad.addColorStop(0, `rgba(255, 246, 214, ${(0.14 * intensity).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255, 246, 214, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(ox - 10, 0);
    ctx.lineTo(ox + 12, 0);
    ctx.lineTo(ox + 48 + sway, beamEndY);
    ctx.lineTo(ox + 8 + sway, beamEndY);
    ctx.closePath();
    ctx.fill();
  }

  // Floating spore light motes with subtle twinkle
  for (let m = 0; m < 8; m++) {
    const twinkle = 0.6 + 0.4 * Math.sin(elapsedSec * 2.4 + m * 1.3);
    ctx.fillStyle = `rgba(255, 250, 224, ${(0.45 * intensity * twinkle).toFixed(2)})`;
    const mx = worldW * (0.24 + ((m * 17) % 52) / 100) + Math.sin(elapsedSec + m) * 5;
    const my = 18 + ((m * 29 + elapsedSec * 8) % Math.max(40, waterY - 16));
    ctx.fillRect(Math.round(mx), Math.round(my), 1.5, 1.5);
  }

  ctx.restore();
}
