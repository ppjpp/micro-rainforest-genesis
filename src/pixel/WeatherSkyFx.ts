export type SkyWeatherKind =
  | 'morning_mist'
  | 'sunny_dappled'
  | 'tropical_shower'
  | 'amber_dusk'
  | 'starry_night'
  | 'sunbeams'
  | 'humid_calm';

function normalizeWeather(weather: SkyWeatherKind | string):
  | 'morning_mist'
  | 'sunny_dappled'
  | 'tropical_shower'
  | 'amber_dusk'
  | 'starry_night' {
  if (weather === 'tropical_shower') return 'tropical_shower';
  if (weather === 'amber_dusk') return 'amber_dusk';
  if (weather === 'starry_night') return 'starry_night';
  if (weather === 'sunny_dappled' || weather === 'sunbeams') return 'sunny_dappled';
  return 'morning_mist';
}

export function drawWeatherSkyBackdrop(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  waterY: number,
  weather: SkyWeatherKind | string,
  lightBlend: number,
  elapsedSec: number
): void {
  const skyH = Math.max(24, waterY);
  const w = Math.max(32, worldW);
  const kind = lightBlend > 1.35 ? 'starry_night' : normalizeWeather(weather);

  ctx.save();

  const grad = ctx.createLinearGradient(0, 0, 0, skyH);
  if (kind === 'starry_night') {
    grad.addColorStop(0, '#07111d');
    grad.addColorStop(1, '#122638');
  } else if (kind === 'amber_dusk') {
    grad.addColorStop(0, '#302138');
    grad.addColorStop(0.55, '#8c4e38');
    grad.addColorStop(1, '#d99b56');
  } else if (kind === 'tropical_shower') {
    grad.addColorStop(0, '#1d2b33');
    grad.addColorStop(1, '#3b5059');
  } else if (kind === 'sunny_dappled') {
    grad.addColorStop(0, '#2a5f78');
    grad.addColorStop(1, '#78b8b2');
  } else {
    grad.addColorStop(0, '#2e4a4f');
    grad.addColorStop(1, '#6c918d');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, skyH);

  if (kind === 'starry_night') {
    // Twinkling stars
    for (let i = 0; i < 14; i++) {
      const sx = (((i * 67 + 19) % 97) / 97) * (w - 12) + 6;
      const sy = (((i * 41 + 11) % 73) / 73) * Math.max(18, skyH * 0.65) + 6;
      const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(elapsedSec * 2.1 + i * 1.4));
      ctx.fillStyle = `rgba(226, 245, 255, ${alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(sx), Math.round(sy), i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
    }

    // Crescent moon & optional soft halo
    const mx = w * 0.78;
    const my = Math.max(20, skyH * 0.24);
    if (typeof ctx.createRadialGradient === 'function') {
      const halo = ctx.createRadialGradient(mx, my, 3, mx, my, 24);
      halo.addColorStop(0, 'rgba(220, 242, 255, 0.24)');
      halo.addColorStop(1, 'rgba(220, 242, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#edf6ff';
    ctx.beginPath();
    ctx.arc(mx, my, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a1726';
    ctx.beginPath();
    ctx.arc(mx + 3, my - 1, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Soft drifting distant cloud silhouettes
    const cloudColor =
      kind === 'amber_dusk'
        ? 'rgba(255, 206, 146, 0.16)'
        : kind === 'tropical_shower'
          ? 'rgba(182, 206, 214, 0.14)'
          : 'rgba(240, 255, 252, 0.16)';
    ctx.fillStyle = cloudColor;
    for (let c = 0; c < 3; c++) {
      const cx = ((elapsedSec * (4 + c * 1.5) + c * 110) % (w + 90)) - 45;
      const cy = Math.max(14, skyH * (0.18 + c * 0.14));
      ctx.fillRect(Math.round(cx), Math.round(cy), 42 + c * 12, 8);
      ctx.fillRect(Math.round(cx + 8), Math.round(cy - 4), 24 + c * 8, 5);
    }
  }

  ctx.restore();
}

export function drawActiveWeatherParticles(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  waterY: number,
  weather: SkyWeatherKind | string,
  elapsedSec: number
): void {
  const w = Math.max(32, worldW);
  const skyH = Math.max(24, waterY);
  const kind = normalizeWeather(weather);

  ctx.save();

  if (kind === 'tropical_shower') {
    ctx.strokeStyle = 'rgba(202, 238, 248, 0.45)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const prog = (elapsedSec * 1.8 + i * 0.19) % 1;
      const rx = (((i * 53 + 17) % 100) / 100) * w;
      const ry = prog * skyH;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3, ry + 8);
      ctx.stroke();

      // Surface splash dot when drop hits waterY
      if (prog > 0.88) {
        ctx.fillStyle = 'rgba(224, 252, 255, 0.55)';
        ctx.fillRect(Math.round(rx - 3), Math.round(waterY - 1), 3, 1);
      }
    }
  } else if (kind === 'morning_mist') {
    ctx.strokeStyle = 'rgba(218, 248, 244, 0.18)';
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      const mx = ((elapsedSec * (7 + i * 2) + i * 95) % (w + 100)) - 50;
      const my = Math.max(18, skyH * (0.48 + i * 0.16));
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + 74, my - 3);
      ctx.stroke();
    }
  } else if (kind === 'sunny_dappled' || kind === 'amber_dusk') {
    const isDusk = kind === 'amber_dusk';
    for (let i = 0; i < 10; i++) {
      const px = (((i * 47 + 23) % 97) / 97) * w + Math.sin(elapsedSec + i) * 6;
      const py = ((elapsedSec * 6 + i * 27) % Math.max(24, skyH - 8)) + 4;
      const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(elapsedSec * 2 + i));
      ctx.fillStyle = isDusk
        ? `rgba(255, 198, 118, ${alpha.toFixed(2)})`
        : `rgba(255, 246, 196, ${alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
    }
  } else {
    // starry_night fireflies
    for (let i = 0; i < 9; i++) {
      const fx = (((i * 61 + 13) % 97) / 97) * (w - 20) + 10 + Math.sin(elapsedSec * 0.9 + i) * 8;
      const fy = Math.max(16, skyH * 0.25 + (((i * 37) % 60) / 100) * skyH + Math.cos(elapsedSec + i) * 5);
      const glow = 0.2 + 0.7 * (0.5 + 0.5 * Math.sin(elapsedSec * 2.5 + i * 1.7));
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(126, 250, 224, ${glow.toFixed(2)})`
          : `rgba(255, 232, 134, ${glow.toFixed(2)})`;
      ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
    }
  }

  ctx.restore();
}
