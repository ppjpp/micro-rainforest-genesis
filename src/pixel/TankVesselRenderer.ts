export type TankDeskStyle = 'oak_desk' | 'stone_plinth' | 'obsidian_tray';

export interface FrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StudioDeskRenderParams {
  canvasW: number;
  canvasH: number;
  frameRect: FrameRect;
  backdropMood: string;
  waterBlendRgb: [number, number, number] | { r: number; g: number; b: number };
  lightBlend: number;
  activeWaterRatio: number;
  elapsed: number;
  dpr: number;
  deskStyle?: TankDeskStyle;
}

export interface VesselHardwareParams {
  frameRect: FrameRect;
  scaleRatio: number;
  enclosure: 'open' | 'semi_closed' | 'deep_stream';
  lidOpenPct: number;
  beamAlpha: number;
  showLidOverlay: boolean;
  glassThicknessPx?: number;
}

function extractRgb(
  rgb: [number, number, number] | { r: number; g: number; b: number }
): [number, number, number] {
  if (Array.isArray(rgb)) {
    return [
      Math.max(0, Math.min(255, Math.round(rgb[0] ?? 90))),
      Math.max(0, Math.min(255, Math.round(rgb[1] ?? 180))),
      Math.max(0, Math.min(255, Math.round(rgb[2] ?? 160))),
    ];
  }
  return [
    Math.max(0, Math.min(255, Math.round(rgb.r ?? 90))),
    Math.max(0, Math.min(255, Math.round(rgb.g ?? 180))),
    Math.max(0, Math.min(255, Math.round(rgb.b ?? 160))),
  ];
}

function drawEllipticalCausticSpill(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  rx: number,
  ry: number,
  rgb: [number, number, number],
  isNight: boolean,
  activeWaterRatio: number,
  elapsed: number
): void {
  const pulse = 0.88 + 0.12 * Math.sin(elapsed * 1.5);
  const baseAlpha = Math.max(0.08, Math.min(0.28, activeWaterRatio * 0.26)) * pulse;
  const [r, g, b] = rgb;
  const innerColor = isNight
    ? `rgba(88, 224, 198, ${(baseAlpha * 0.78).toFixed(3)})`
    : `rgba(${Math.min(255, r + 35)}, ${Math.min(255, g + 35)}, ${Math.min(255, b + 28)}, ${baseAlpha.toFixed(3)})`;
  const midColor = isNight
    ? `rgba(62, 184, 168, ${(baseAlpha * 0.32).toFixed(3)})`
    : `rgba(${r}, ${g}, ${b}, ${(baseAlpha * 0.36).toFixed(3)})`;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.scale(1, Math.max(0.2, ry / Math.max(1, rx)));
  const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.55, midColor);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDeskSpatialPerspectiveLighting(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  deskY: number,
  topSurfaceH: number,
  spotX: number,
  frameW: number,
  isNight: boolean
): void {
  // Rear-edge horizon depth vignette (table recedes into dark studio background)
  const depthVignette = ctx.createLinearGradient(0, deskY, 0, deskY + topSurfaceH);
  depthVignette.addColorStop(0, isNight ? 'rgba(4, 6, 9, 0.58)' : 'rgba(10, 12, 16, 0.44)');
  depthVignette.addColorStop(0.32, 'rgba(0, 0, 0, 0)');
  depthVignette.addColorStop(0.85, 'rgba(0, 0, 0, 0.06)');
  depthVignette.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
  ctx.fillStyle = depthVignette;
  ctx.fillRect(0, deskY, canvasW, topSurfaceH);

  // Center-lit radial pool + soft left/right falloff
  const centerPool = ctx.createRadialGradient(
    spotX,
    deskY + topSurfaceH * 0.42,
    frameW * 0.12,
    spotX,
    deskY + topSurfaceH * 0.48,
    Math.max(canvasW * 0.58, frameW * 0.9)
  );
  centerPool.addColorStop(
    0,
    isNight ? 'rgba(130, 196, 210, 0.10)' : 'rgba(255, 244, 224, 0.18)'
  );
  centerPool.addColorStop(0.6, 'rgba(0, 0, 0, 0)');
  centerPool.addColorStop(1, 'rgba(4, 6, 8, 0.36)');
  ctx.fillStyle = centerPool;
  ctx.fillRect(0, deskY, canvasW, topSurfaceH);
}

function drawAquascapeDeskReflection(
  ctx: CanvasRenderingContext2D,
  frameRect: FrameRect,
  deskY: number,
  matH: number,
  rgb: [number, number, number],
  isNight: boolean,
  safeDpr: number
): void {
  const [r, g, b] = rgb;
  const reflY = deskY + matH + 1;
  const reflH = Math.round(14 * safeDpr);
  const reflGrad = ctx.createLinearGradient(0, reflY, 0, reflY + reflH);
  if (isNight) {
    reflGrad.addColorStop(0, 'rgba(64, 196, 168, 0.16)');
    reflGrad.addColorStop(1, 'rgba(64, 196, 168, 0)');
  } else {
    reflGrad.addColorStop(
      0,
      `rgba(${Math.min(255, Math.round(r * 0.8 + 26))}, ${Math.min(255, Math.round(g * 0.9 + 24))}, ${b}, 0.20)`
    );
    reflGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  }
  ctx.fillStyle = reflGrad;
  ctx.fillRect(frameRect.x + 6, reflY, Math.max(20, frameRect.w - 12), reflH);
}

export function drawWalnutShowcaseStage(
  ctx: CanvasRenderingContext2D,
  params: StudioDeskRenderParams
): void {
  const { canvasW, canvasH, frameRect, lightBlend, activeWaterRatio, elapsed, dpr } = params;
  const safeDpr = Math.max(1, dpr || 1);
  const deskY = frameRect.y + frameRect.h;
  const isNight = lightBlend > 1.2;
  const deskStyle: TankDeskStyle = params.deskStyle ?? 'oak_desk';
  const rgb = extractRgb(params.waterBlendRgb);
  const spotX = frameRect.x + frameRect.w * 0.5;
  const matH = Math.max(2, Math.round(3 * safeDpr));

  ctx.save();

  // 1. Studio gallery backdrop + warm overhead spotlight cone
  const bgGrad = ctx.createLinearGradient(0, 0, 0, canvasH);
  if (isNight) {
    bgGrad.addColorStop(0, '#070a0e');
    bgGrad.addColorStop(0.65, '#0b1015');
    bgGrad.addColorStop(1, '#050709');
  } else {
    bgGrad.addColorStop(0, '#12161a');
    bgGrad.addColorStop(0.65, '#171c21');
    bgGrad.addColorStop(1, '#0b0d10');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvasW, canvasH);

  const spotGrad = ctx.createRadialGradient(
    spotX,
    Math.max(0, frameRect.y - 36),
    frameRect.w * 0.12,
    spotX,
    frameRect.y + frameRect.h * 0.45,
    Math.max(frameRect.w, frameRect.h) * 0.95
  );
  spotGrad.addColorStop(
    0,
    isNight ? 'rgba(84, 156, 178, 0.14)' : 'rgba(255, 238, 212, 0.16)'
  );
  spotGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = spotGrad;
  ctx.fillRect(0, 0, canvasW, canvasH);

  // 2. Three 3D perspective showcase desks / plinths
  if (deskY < canvasH) {
    const deskH = canvasH - deskY;

    if (deskStyle === 'oak_desk') {
      const bevelH = Math.min(Math.round(10 * safeDpr), Math.max(6, Math.round(deskH * 0.16)));
      const topSurfaceH = Math.max(14, Math.min(deskH - bevelH, Math.round(deskH * 0.72)));
      const frontY = deskY + topSurfaceH;

      const oakGrad = ctx.createLinearGradient(0, deskY, 0, frontY);
      if (isNight) {
        oakGrad.addColorStop(0, '#4f3b2a');
        oakGrad.addColorStop(0.55, '#423021');
        oakGrad.addColorStop(1, '#332418');
      } else {
        oakGrad.addColorStop(0, '#ba9269');
        oakGrad.addColorStop(0.5, '#a87f57');
        oakGrad.addColorStop(1, '#926a44');
      }
      ctx.fillStyle = oakGrad;
      ctx.fillRect(0, deskY, canvasW, topSurfaceH);

      // Subtle curved natural oak growth-ring arcs (quadraticCurveTo)
      ctx.lineWidth = Math.max(1, 1.1 * safeDpr);
      for (let g = 0; g < 5; g++) {
        const gy = deskY + ((g + 0.8) / 5.5) * topSurfaceH;
        const arch = (g % 2 === 0 ? 1 : -1) * (4 + g * 1.6) * safeDpr;
        ctx.strokeStyle =
          g % 2 === 0
            ? isNight
              ? 'rgba(255, 228, 196, 0.04)'
              : 'rgba(255, 240, 216, 0.08)'
            : isNight
              ? 'rgba(18, 10, 4, 0.10)'
              : 'rgba(92, 58, 28, 0.08)';
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.quadraticCurveTo(canvasW * 0.5, gy + arch, canvasW, gy - arch * 0.3);
        ctx.stroke();
      }

      drawDeskSpatialPerspectiveLighting(
        ctx,
        canvasW,
        deskY,
        topSurfaceH,
        spotX,
        frameRect.w,
        isNight
      );

      // Front beveled light-oak edge + under-desk drop shadow
      ctx.fillStyle = isNight ? 'rgba(255, 232, 200, 0.16)' : 'rgba(255, 244, 224, 0.45)';
      ctx.fillRect(0, frontY - 1, canvasW, Math.max(1, Math.round(1.5 * safeDpr)));

      const edgeGrad = ctx.createLinearGradient(0, frontY, 0, frontY + bevelH);
      if (isNight) {
        edgeGrad.addColorStop(0, '#463324');
        edgeGrad.addColorStop(1, '#261a11');
      } else {
        edgeGrad.addColorStop(0, '#b98f66');
        edgeGrad.addColorStop(1, '#704d2e');
      }
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(0, frontY, canvasW, bevelH);

      const floorY = frontY + bevelH;
      if (floorY < canvasH) {
        const underGrad = ctx.createLinearGradient(0, floorY, 0, canvasH);
        underGrad.addColorStop(0, 'rgba(5, 6, 8, 0.94)');
        underGrad.addColorStop(1, '#040507');
        ctx.fillStyle = underGrad;
        ctx.fillRect(0, floorY, canvasW, canvasH - floorY);
      }

      drawEllipticalCausticSpill(
        ctx,
        spotX + Math.sin(elapsed * 0.9) * 4 * safeDpr,
        deskY + Math.min(topSurfaceH * 0.48, 22 * safeDpr),
        frameRect.w * 0.46,
        Math.min(topSurfaceH * 0.36, 18 * safeDpr),
        rgb,
        isNight,
        activeWaterRatio,
        elapsed
      );
      drawAquascapeDeskReflection(ctx, frameRect, deskY, matH, rgb, isNight, safeDpr);
    } else if (deskStyle === 'stone_plinth') {
      const bevelH = Math.min(Math.round(10 * safeDpr), Math.max(6, Math.round(deskH * 0.16)));
      const topSurfaceH = Math.max(14, Math.min(deskH - bevelH, Math.round(deskH * 0.72)));
      const frontY = deskY + topSurfaceH;

      const stoneGrad = ctx.createLinearGradient(0, deskY, 0, frontY);
      if (isNight) {
        stoneGrad.addColorStop(0, '#272a2f');
        stoneGrad.addColorStop(1, '#1b1e22');
      } else {
        stoneGrad.addColorStop(0, '#464b50');
        stoneGrad.addColorStop(1, '#32363b');
      }
      ctx.fillStyle = stoneGrad;
      ctx.fillRect(0, deskY, canvasW, topSurfaceH);

      // Deterministic 1-2px micro-cement mineral speckles + faint hairline stone veins
      const speckSize = Math.max(1, Math.round(1.5 * safeDpr));
      for (let i = 0; i < 42; i++) {
        const sx = (((i * 73 + 19) % 997) / 997) * canvasW;
        const sy = deskY + (((i * 47 + 11) % 887) / 887) * (topSurfaceH - speckSize);
        ctx.fillStyle =
          i % 2 === 0 ? 'rgba(255, 255, 255, 0.06)' : 'rgba(10, 12, 14, 0.14)';
        ctx.fillRect(sx, sy, speckSize, speckSize);
      }

      ctx.strokeStyle = 'rgba(220, 232, 238, 0.06)';
      ctx.lineWidth = Math.max(1, safeDpr * 0.8);
      for (let v = 0; v < 3; v++) {
        const vx = canvasW * (0.18 + v * 0.28);
        const vy = deskY + topSurfaceH * (0.28 + (v % 2) * 0.22);
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(vx + 36 * safeDpr, vy + 7 * safeDpr);
        ctx.stroke();
      }

      drawDeskSpatialPerspectiveLighting(
        ctx,
        canvasW,
        deskY,
        topSurfaceH,
        spotX,
        frameRect.w,
        isNight
      );

      // Stone front-cut thickness + drop shadow
      ctx.fillStyle = 'rgba(220, 232, 240, 0.24)';
      ctx.fillRect(0, frontY - 1, canvasW, Math.max(1, Math.round(safeDpr)));

      const cutGrad = ctx.createLinearGradient(0, frontY, 0, frontY + bevelH);
      cutGrad.addColorStop(0, isNight ? '#22252a' : '#3a3f44');
      cutGrad.addColorStop(1, isNight ? '#121417' : '#1d2024');
      ctx.fillStyle = cutGrad;
      ctx.fillRect(0, frontY, canvasW, bevelH);

      const floorY = frontY + bevelH;
      if (floorY < canvasH) {
        ctx.fillStyle = '#080a0c';
        ctx.fillRect(0, floorY, canvasW, canvasH - floorY);
      }

      drawEllipticalCausticSpill(
        ctx,
        spotX + Math.sin(elapsed * 0.9) * 3 * safeDpr,
        deskY + Math.min(topSurfaceH * 0.48, 22 * safeDpr),
        frameRect.w * 0.44,
        Math.min(topSurfaceH * 0.34, 17 * safeDpr),
        rgb,
        isNight,
        activeWaterRatio,
        elapsed
      );
      drawAquascapeDeskReflection(ctx, frameRect, deskY, matH, rgb, isNight, safeDpr);
    } else {
      // 'obsidian_tray': stepped double-tier Apple hardware display plinth
      const padUpper = Math.round(9 * safeDpr);
      const upperX = frameRect.x - padUpper;
      const upperW = frameRect.w + padUpper * 2;
      const upperH = Math.round(9 * safeDpr);

      const padLower = Math.round(4 * safeDpr);
      const lowerX = frameRect.x - padLower;
      const lowerW = frameRect.w + padLower * 2;
      const lowerH = Math.round(6 * safeDpr);
      const lowerY = deskY + upperH;
      const totalH = upperH + lowerH;

      // Double-layer soft floating contact shadow
      const outerShadow = ctx.createRadialGradient(
        spotX,
        deskY + totalH + 8 * safeDpr,
        lowerW * 0.14,
        spotX,
        deskY + totalH + 9 * safeDpr,
        upperW * 0.58
      );
      outerShadow.addColorStop(0, 'rgba(0, 0, 0, 0.76)');
      outerShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = outerShadow;
      ctx.fillRect(upperX - 22, deskY + totalH - 2, upperW + 44, Math.min(deskH, 34 * safeDpr));

      // Lower narrowed titanium-waist tray
      const lowerGrad = ctx.createLinearGradient(0, lowerY, 0, lowerY + lowerH);
      lowerGrad.addColorStop(0, '#181b20');
      lowerGrad.addColorStop(1, '#0b0d10');
      ctx.fillStyle = lowerGrad;
      ctx.fillRect(lowerX, lowerY, lowerW, lowerH);
      ctx.fillStyle = 'rgba(218, 198, 158, 0.32)';
      ctx.fillRect(lowerX, lowerY + lowerH - 1, lowerW, 1);

      // Upper matte obsidian slab
      const upperGrad = ctx.createLinearGradient(0, deskY, 0, deskY + upperH);
      upperGrad.addColorStop(0, '#262a30');
      upperGrad.addColorStop(0.6, '#1a1d22');
      upperGrad.addColorStop(1, '#111317');
      ctx.fillStyle = upperGrad;
      ctx.fillRect(upperX, deskY, upperW, upperH);

      // Champagne titanium fine chamfer highlight
      ctx.fillStyle = 'rgba(218, 198, 158, 0.48)';
      ctx.fillRect(upperX, deskY, upperW, Math.max(1, Math.round(safeDpr)));
      ctx.fillStyle = 'rgba(218, 198, 158, 0.18)';
      ctx.fillRect(upperX + 2, deskY + upperH - 1, upperW - 4, 1);

      drawEllipticalCausticSpill(
        ctx,
        spotX,
        deskY + upperH * 0.55,
        frameRect.w * 0.38,
        Math.max(4, upperH * 0.34),
        rgb,
        isNight,
        activeWaterRatio,
        elapsed
      );
      drawAquascapeDeskReflection(ctx, frameRect, deskY, matH, rgb, isNight, safeDpr);
    }
  }

  // 3. ADA Matte Black Leveling Mat + Contact Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.fillRect(frameRect.x - 3, deskY + matH, frameRect.w + 6, Math.max(2, Math.round(2 * safeDpr)));

  ctx.fillStyle = '#181a1c';
  ctx.fillRect(frameRect.x - 1, deskY, frameRect.w + 2, matH);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(frameRect.x - 1, deskY, frameRect.w + 2, 1);

  ctx.restore();
}

export function drawLaminatedTankVessel(
  ctx: CanvasRenderingContext2D,
  params: VesselHardwareParams
): void {
  const { frameRect, scaleRatio, enclosure, lidOpenPct, beamAlpha, showLidOverlay } = params;
  const safeScale = Math.max(0.5, scaleRatio || 1);
  const glassW = Math.max(
    3,
    Math.round(params.glassThicknessPx ?? Math.max(4, 4.5 * safeScale))
  );
  const { x, y, w, h } = frameRect;

  ctx.save();

  // 1. Left & right laminated low-iron glass bevels
  const leftGrad = ctx.createLinearGradient(x, y, x + glassW, y);
  leftGrad.addColorStop(0, 'rgba(176, 232, 224, 0.42)');
  leftGrad.addColorStop(0.55, 'rgba(110, 192, 180, 0.16)');
  leftGrad.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(x, y, glassW, h);

  const rightGrad = ctx.createLinearGradient(x + w - glassW, y, x + w, y);
  rightGrad.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
  rightGrad.addColorStop(0.45, 'rgba(110, 192, 180, 0.16)');
  rightGrad.addColorStop(1, 'rgba(176, 232, 224, 0.42)');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(x + w - glassW, y, glassW, h);

  // Ultra-thin matte black silicone inner seams
  ctx.strokeStyle = 'rgba(16, 20, 22, 0.58)';
  ctx.lineWidth = Math.max(1, safeScale * 0.75);
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

  // Top rim cut specular highlight
  ctx.fillStyle = 'rgba(220, 252, 246, 0.34)';
  ctx.fillRect(x + glassW, y, w - glassW * 2, Math.max(1.5, 2 * safeScale * 0.5));

  // 45-degree Mitered Joint Speculars at all 4 corners
  ctx.strokeStyle = 'rgba(226, 255, 250, 0.52)';
  ctx.lineWidth = Math.max(1, safeScale * 0.8);
  const miter = glassW + 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + miter, y + miter);
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w - miter, y + miter);
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + miter, y + h - miter);
  ctx.moveTo(x + w, y + h);
  ctx.lineTo(x + w - miter, y + h - miter);
  ctx.stroke();

  // 2. Three physical hardware mounts
  if (enclosure === 'open') {
    const leftPoleX = x + w * 0.25;
    const rightPoleX = x + w * 0.75;
    const armRise = Math.max(18, 24 * safeScale);
    const armReach = 18 * safeScale;

    const drawGooseneck = (px: number, dir: number) => {
      ctx.fillStyle = '#6c747b';
      ctx.fillRect(px - 4 * safeScale, y - 3 * safeScale, 8 * safeScale, 7 * safeScale);
      ctx.fillStyle = '#e4ebf0';
      ctx.fillRect(px - 3 * safeScale, y - 3 * safeScale, 6 * safeScale, 1.5 * safeScale);

      const headX = px + dir * armReach;
      const headY = y - armRise;

      ctx.strokeStyle = '#6c747b';
      ctx.lineWidth = Math.max(2.4, 3.2 * safeScale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(px, y - 2 * safeScale);
      ctx.lineTo(px, y - armRise * 0.52);
      ctx.quadraticCurveTo(px, headY, headX, headY);
      ctx.stroke();

      ctx.strokeStyle = '#e4ebf0';
      ctx.lineWidth = Math.max(1, 1.3 * safeScale);
      ctx.beginPath();
      ctx.moveTo(px - 0.5, y - 2 * safeScale);
      ctx.lineTo(px - 0.5, y - armRise * 0.52);
      ctx.quadraticCurveTo(px - 0.5, headY - 0.5, headX, headY - 0.5);
      ctx.stroke();

      const shadeW = 15 * safeScale;
      const shadeH = 8.5 * safeScale;
      const shadeX = headX - shadeW * 0.5;
      const shadeY = headY + 1;
      ctx.fillStyle = '#2d3238';
      ctx.fillRect(shadeX, shadeY, shadeW, shadeH);
      ctx.fillStyle = '#e4ebf0';
      ctx.fillRect(shadeX + 1.5 * safeScale, shadeY + 1.5 * safeScale, shadeW - 3 * safeScale, 1.2);
      ctx.fillStyle = '#6c747b';
      ctx.fillRect(shadeX + 2 * safeScale, shadeY + 3.8 * safeScale, shadeW - 4 * safeScale, 1);

      if (beamAlpha > 0.02) {
        const emitY = shadeY + shadeH;
        ctx.fillStyle = `rgba(255, 242, 210, ${Math.min(0.88, beamAlpha + 0.25).toFixed(2)})`;
        ctx.fillRect(shadeX + 2 * safeScale, emitY - 1, shadeW - 4 * safeScale, 2);

        const coneGrad = ctx.createLinearGradient(headX, emitY, headX, emitY + 52 * safeScale);
        coneGrad.addColorStop(0, `rgba(255, 238, 198, ${(beamAlpha * 0.34).toFixed(3)})`);
        coneGrad.addColorStop(1, 'rgba(255, 238, 198, 0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(shadeX + 2 * safeScale, emitY);
        ctx.lineTo(shadeX + shadeW - 2 * safeScale, emitY);
        ctx.lineTo(headX + 26 * safeScale, emitY + 52 * safeScale);
        ctx.lineTo(headX - 26 * safeScale, emitY + 52 * safeScale);
        ctx.closePath();
        ctx.fill();
      }
    };

    drawGooseneck(leftPoleX, 1);
    drawGooseneck(rightPoleX, -1);
  } else if (enclosure === 'semi_closed') {
    const railY = y - 10 * safeScale;
    ctx.fillStyle = '#1f2326';
    ctx.fillRect(x + 8, railY, w - 16, Math.max(3, 4 * safeScale));
    ctx.fillRect(x + 12, railY, 3, 10 * safeScale);
    ctx.fillRect(x + w - 15, railY, 3, 10 * safeScale);

    if (showLidOverlay) {
      const liftOffset = (Math.max(0, Math.min(100, lidOpenPct)) / 100) * 6 * safeScale;
      const lidY = y - 2 - liftOffset;
      ctx.fillStyle = 'rgba(220, 242, 238, 0.22)';
      ctx.fillRect(x + glassW, lidY, w - glassW * 2, Math.max(2, 2.5 * safeScale));
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + glassW, lidY, w - glassW * 2, Math.max(2, 2.5 * safeScale));
    }
  } else {
    const skirtH = Math.max(6, 8 * safeScale);
    ctx.fillStyle = '#242a2e';
    ctx.fillRect(x - 2, y + h - skirtH, w + 4, skirtH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(x - 2, y + h - skirtH, w + 4, 1);

    const barY = y - 12 * safeScale;
    ctx.fillStyle = '#2a2f34';
    ctx.fillRect(x + 2, barY, w - 4, Math.max(4, 5 * safeScale));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(x + 4, barY, w - 8, 1);
    if (beamAlpha > 0.02) {
      ctx.fillStyle = `rgba(226, 248, 255, ${Math.min(0.8, beamAlpha + 0.2).toFixed(2)})`;
      ctx.fillRect(x + 14, barY + Math.max(4, 5 * safeScale), w - 28, 2);
    }
  }

  ctx.restore();
}
