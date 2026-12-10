export type EcoLensMode = 'off' | 'nitrogen' | 'microclimate' | 'shelter';
export type EcoDashboardMode = 'nitrogen' | 'microclimate';
export type EcoMetricGrade = 'good' | 'warn' | 'danger';
export type EcoDashboardActionTarget = 'care' | 'equipment' | 'garden' | 'museum' | null;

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
  tempC?: number;
  lidOpenPct?: number;
  bioLoadU?: number;
  carryingCapacityU?: number;
  bioMaturityPct?: number;
  whiteMold?: number;
  greenWater?: number;
  tanninLevel?: number;
  isNight?: boolean;
  fanActive?: boolean;
  hasSpringtail?: boolean;
  weatherLabel?: string;
  activeEventTitle?: string | null;
  backWallLabel?: string;
  backWallBioBonusPct?: number;
  upperWaterStyle?: 'high_cascade' | 'seep_curtain' | 'mist_dry';
  wallFloraCount?: number;
  pruneVitality?: number;
  decayingPellets?: number;
  hungrySpeciesCount?: number;
}

export interface EcoDashboardCardSpec {
  id: string;
  title: string;
  value: string;
  sub: string;
  grade: EcoMetricGrade;
  meterPct?: number; // 0..100
  sweetMinPct?: number;
  sweetMaxPct?: number;
}

export interface EcoDashboardModel {
  mode: EcoDashboardMode;
  cards: EcoDashboardCardSpec[];
  verdict: string;
  verdictGrade: EcoMetricGrade;
  actionLabel: string | null;
  actionTarget: EcoDashboardActionTarget;
}

export function isDashboardEcoLensMode(mode: EcoLensMode): mode is EcoDashboardMode {
  return mode === 'nitrogen' || mode === 'microclimate';
}

function clampPct(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(100, Math.round(v)));
}

/**
 * Pure domain model builder for the Panorama-Desktop Professional Ecological Dashboard
 * (positioned cleanly in the empty wall space above the docked tank).
 */
export function buildEcoDashboardModel(
  snapshot: EcoLensSnapshot,
  mode: EcoDashboardMode
): EcoDashboardModel {
  if (mode === 'nitrogen') {
    const bioLoad = snapshot.bioLoadU ?? 0;
    const capU = Math.max(1, snapshot.carryingCapacityU ?? 5.5);
    const loadPct = clampPct((bioLoad / capU) * 100);
    const loadGrade: EcoMetricGrade =
      bioLoad > capU ? 'danger' : bioLoad > capU * 0.85 ? 'warn' : 'good';

    const toxPeak = Math.max(snapshot.ammonia, snapshot.nitrite);
    const matPct = clampPct(snapshot.bioMaturityPct ?? 88);
    const anaCnt = snapshot.anaerobicXs.length;
    const bioBonus = snapshot.backWallBioBonusPct ?? 0;
    const filterGrade: EcoMetricGrade =
      toxPeak > 0.3 || anaCnt >= 2 ? 'danger' : toxPeak > 0.15 || anaCnt === 1 ? 'warn' : 'good';

    const no3 = snapshot.nitrate;
    const floraCnt = (snapshot.floraPoints ?? []).length;
    const wallCnt = snapshot.wallFloraCount ?? 0;
    const gwPct = Math.round((snapshot.greenWater ?? 0) * 100);
    const plantGrade: EcoMetricGrade =
      no3 > 30 || gwPct >= 30 ? 'danger' : no3 > 22 || gwPct >= 15 ? 'warn' : 'good';

    const vitalityPct = Math.round((snapshot.pruneVitality ?? 1) * 100);
    const decayingCnt = snapshot.decayingPellets ?? 0;
    const hungryCnt = snapshot.hungrySpeciesCount ?? 0;

    const cards: EcoDashboardCardSpec[] = [
      {
        id: 'load',
        title: '① 生物承载',
        value: `${bioLoad.toFixed(1)} / ${capU.toFixed(1)}U`,
        sub:
          hungryCnt > 0
            ? `有 ${hungryCnt} 类生灵饥饿 · 职能减缓`
            : loadGrade === 'danger'
              ? '已超载 · 排泄产氨偏快'
              : loadGrade === 'warn'
                ? '接近上限 · 谨慎添新'
                : `余量 ${(capU - bioLoad).toFixed(1)}U · 稳态`,
        grade: hungryCnt > 0 && loadGrade === 'good' ? 'warn' : loadGrade,
        meterPct: loadPct,
        sweetMinPct: 0,
        sweetMaxPct: 85,
      },
      {
        id: 'filter',
        title: '② 硝化滤床',
        value: `NH₃ ${snapshot.ammonia.toFixed(2)} · NO₂ ${snapshot.nitrite.toFixed(2)}`,
        sub:
          decayingCnt > 0
            ? `残饵腐败 ${decayingCnt} 粒 · 菌床 ${matPct}%`
            : anaCnt > 0
              ? `菌床 ${matPct}% · 厌氧黑斑 ${anaCnt} 处`
              : `菌床 ${matPct}%${bioBonus > 0 ? ` · 背板挂菌+${bioBonus}%` : ''}`,
        grade: decayingCnt >= 2 && filterGrade === 'good' ? 'warn' : filterGrade,
        meterPct: clampPct(100 - toxPeak * 140),
      },
      {
        id: 'uptake',
        title: '③ 植物净吸',
        value: `NO₃⁻ ${no3.toFixed(0)} ppm`,
        sub:
          vitalityPct < 78
            ? `水草活力 ${vitalityPct}%（老化待剪）· 绿水 ${gwPct}%`
            : gwPct >= 15
              ? `水草${floraCnt}${wallCnt > 0 ? `+壁植${wallCnt}` : ''} · 绿水 ${gwPct}%`
              : `水草${floraCnt}${wallCnt > 0 ? `+壁植${wallCnt}` : ''} · 活力 ${vitalityPct}%`,
        grade: plantGrade,
        meterPct: clampPct((no3 / 40) * 100),
        sweetMinPct: 8,
        sweetMaxPct: 55,
      },
    ];

    let verdict = `✓ 氮循环闭环顺畅 · 余量 ${Math.max(0, capU - bioLoad).toFixed(1)}U`;
    let verdictGrade: EcoMetricGrade = 'good';
    let actionLabel: string | null = null;
    let actionTarget: EcoDashboardActionTarget = null;

    if (decayingCnt > 0 && toxPeak > 0.15) {
      verdict = '⚠️ 残饵腐败产氨偏高 → 建议减少投喂或立即轻换水';
      verdictGrade = 'danger';
      actionLabel = '💧 去换水';
      actionTarget = 'care';
    } else if (toxPeak > 0.25) {
      verdict = '⚠️ 氨氮/亚盐偏高 ← 硝化超负荷，建议立即轻换水或补菌';
      verdictGrade = 'danger';
      actionLabel = '💧 去换水';
      actionTarget = 'care';
    } else if (bioLoad > capU) {
      verdict = '⚠️ 生物承载超限 ← 建议扩种水草提上限或温柔放归减负';
      verdictGrade = 'danger';
      actionLabel = '🌱 去种草';
      actionTarget = 'garden';
    } else if (no3 > 25 && vitalityPct < 78) {
      verdict = '💡 NO₃⁻ 偏高（水草老化未修剪）→ 建议修剪或轻换水';
      verdictGrade = 'warn';
      actionLabel = '✂️ 去修剪';
      actionTarget = 'care';
    } else if (no3 > 25 || gwPct >= 20) {
      verdict = '💡 NO₃⁻ 偏高易起绿水 → 建议修剪水草或轻换水 25%';
      verdictGrade = 'warn';
      actionLabel = '💧 去换水';
      actionTarget = 'care';
    } else if (hungryCnt > 0) {
      verdict = `💡 有 ${hungryCnt} 类生灵处于饥饿状态 → 建议投喂饵料或果蝇`;
      verdictGrade = 'warn';
      actionLabel = '🍤 去投喂';
      actionTarget = 'care';
    } else if (anaCnt > 0) {
      verdict = `⚠️ 底床存在 ${anaCnt} 处薄垫厌氧区，需保持水流与底床透气`;
      verdictGrade = 'warn';
      actionLabel = '⚙️ 调水流';
      actionTarget = 'equipment';
    } else if (vitalityPct < 78) {
      verdict = '💡 水草尖端开始老化，吸收肥力变慢 → 顺手修剪可恢复活力';
      verdictGrade = 'warn';
      actionLabel = '✂️ 去修剪';
      actionTarget = 'care';
    }

    return {
      mode,
      cards,
      verdict,
      verdictGrade,
      actionLabel,
      actionTarget,
    };
  }

  // microclimate
  const hum = Math.round(snapshot.humidityPct);
  const moldPct = Math.round((snapshot.whiteMold ?? 0) * 100);
  const moldRisk = hum > 88 || moldPct >= 15;
  const dryRisk = hum < 58;
  const humGrade: EcoMetricGrade =
    hum > 92 || hum < 48 || moldPct >= 30 ? 'danger' : moldRisk || dryRisk ? 'warn' : 'good';

  const o2 = snapshot.dissolvedO2;
  const flowWeak = snapshot.flowIntensity < 0.55;
  const o2Grade: EcoMetricGrade =
    o2 < 4.8 || flowWeak ? 'danger' : o2 < 6.0 ? 'warn' : 'good';

  const temp = snapshot.tempC ?? 24.0;
  const lidPct = Math.round(snapshot.lidOpenPct ?? 60);
  const tempGrade: EcoMetricGrade =
    temp > 28 || temp < 18 ? 'danger' : temp > 26 || temp < 20 ? 'warn' : 'good';

  const hasEvent = Boolean(snapshot.activeEventTitle);
  const veinText =
    snapshot.upperWaterStyle === 'high_cascade'
      ? '高位细瀑+12%氧'
      : snapshot.upperWaterStyle === 'seep_curtain'
        ? '渗水帘润壁+10%'
        : '雾润干壁';

  const cards: EcoDashboardCardSpec[] = [
    {
      id: 'humidity',
      title: '💧 林冠湿度',
      value: `${hum}%`,
      sub: moldRisk
        ? `闷湿易霉${snapshot.hasSpringtail ? '(跳虫压制)' : '(无跳虫!)'}`
        : dryRisk
          ? '偏干 · 箭毒蛙倾向躲藏'
          : '甜点 58–86% · 苔蛙舒适',
      grade: humGrade,
      meterPct: clampPct(hum),
      sweetMinPct: 58,
      sweetMaxPct: 86,
    },
    {
      id: 'oxygen',
      title: '🫧 水体溶氧',
      value: `${o2.toFixed(1)} mg/L`,
      sub: flowWeak
        ? '⚠️ 瀑布水流偏弱 · 曝气不足'
        : snapshot.isNight
          ? `🌙 夜间水草微耗氧 · ${veinText}`
          : `☀️ 光合产氧中 · ${veinText}`,
      grade: o2Grade,
      meterPct: clampPct((o2 / 10) * 100),
      sweetMinPct: 60,
      sweetMaxPct: 95,
    },
    {
      id: 'temp',
      title: '🌡️ 水温 · 透气',
      value: `${temp.toFixed(1)}°C`,
      sub: snapshot.fanActive
        ? `🍃 风扇除湿降温中 · 顶盖 ${lidPct}%`
        : `甜点 20–26°C · 顶盖透气 ${lidPct}%`,
      grade: tempGrade,
      meterPct: clampPct(((temp - 14) / 20) * 100),
      sweetMinPct: 30,
      sweetMaxPct: 60,
    },
    {
      id: 'weather',
      title: '🌦️ 天象 · 扰动',
      value: snapshot.activeEventTitle ? snapshot.activeEventTitle : snapshot.weatherLabel || '林间晴雾',
      sub: snapshot.activeEventTitle
        ? '正在影响缸内指标 · 建议应对'
        : '自然气候平稳 · 无偶发危机',
      grade: hasEvent ? 'warn' : 'good',
    },
  ];

  let verdict = '✓ 微气候与溶氧处于雨林甜点区';
  let verdictGrade: EcoMetricGrade = 'good';
  let actionLabel: string | null = null;
  let actionTarget: EcoDashboardActionTarget = null;

  if (flowWeak || o2 < 5.5) {
    verdict = '⚠️ 溶氧偏低 ← 瀑布曝气不足或滤棉微堵，建议调大水流/清滤棉';
    verdictGrade = 'danger';
    actionLabel = '⚙️ 调水流';
    actionTarget = 'equipment';
  } else if (moldRisk) {
    verdict = '⚠️ 湿度偏高易起白霉 ← 建议开大顶盖透气或长按起风除湿';
    verdictGrade = 'warn';
    actionLabel = '🍃 去通风';
    actionTarget = 'care';
  } else if (dryRisk) {
    verdict = '💡 林冠偏干 ← 苔藓与箭毒蛙缺湿，建议轻喷雾润林';
    verdictGrade = 'warn';
    actionLabel = '💦 去喷雾';
    actionTarget = 'care';
  } else if (tempGrade !== 'good') {
    verdict = `⚠️ 水温 ${temp.toFixed(1)}°C 偏离甜点区，建议调节恒温棒`;
    verdictGrade = tempGrade;
    actionLabel = '⚙️ 调温控';
    actionTarget = 'equipment';
  } else if (hasEvent) {
    verdict = `🌦 当前受「${snapshot.activeEventTitle}」扰动，可在底栏一键应对`;
    verdictGrade = 'warn';
  }

  return {
    mode,
    cards,
    verdict,
    verdictGrade,
    actionLabel,
    actionTarget,
  };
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

function drawBreathingGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rgb: string,
  peakAlpha: number
): void {
  const r = Math.max(4, radius);
  if (typeof ctx.createRadialGradient === 'function') {
    const grad = ctx.createRadialGradient(cx, cy, Math.max(1, r * 0.08), cx, cy, r);
    grad.addColorStop(0, `rgba(${rgb}, ${peakAlpha.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(${rgb}, ${(peakAlpha * 0.42).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = `rgba(${rgb}, ${(peakAlpha * 0.45).toFixed(3)})`;
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Renders the in-tank Eco-Lens visual overlay.
 * - `nitrogen` & `microclimate`: ZERO text, ZERO polylines, ZERO boxes inside the tank —
 *   pure, restrained breathing glows that correspond 1-to-1 with the Panorama Desktop dashboard above.
 * - `shelter`: staggered crisp species & shelter nameplates.
 */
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
  const fontSize = Math.round(10 * uiScale);
  const toX = (wx: number) => (wx - viewX) * safeScale;
  const toY = (wy: number) => (wy - viewY) * safeScale;
  const breath = 0.5 + 0.5 * Math.sin(elapsedSec * 2.4);

  ctx.save();

  if (mode === 'nitrogen') {
    // Soft subtle dim so emerald/amber/crimson breathing lights stand out cleanly
    ctx.fillStyle = 'rgba(4, 12, 14, 0.16)';
    ctx.fillRect(0, 0, viewW, viewH);

    const waterLineY = toY(snapshot.waterY);
    const bedY = toY(Math.min(snapshot.worldH - 18, snapshot.waterY + 56));
    const highTox = snapshot.ammonia > 0.25 || snapshot.nitrite > 0.25;
    const overloaded =
      snapshot.carryingCapacityU !== undefined &&
      snapshot.carryingCapacityU > 0 &&
      (snapshot.bioLoadU ?? 0) > snapshot.carryingCapacityU;

    // 1) Water-column subtle amber warning tint only when overloaded or ammonia/nitrite spikes
    if ((highTox || overloaded) && waterLineY < viewH - 6) {
      const topY = Math.max(0, waterLineY);
      ctx.fillStyle = `rgba(255, 178, 72, ${(0.08 + breath * 0.07).toFixed(3)})`;
      ctx.fillRect(0, topY, viewW, Math.max(0, viewH - topY));
    }

    // 2) Bottom bio-filter substrate breathing domes
    if (bedY > 6 && bedY < viewH + 24) {
      const filterRgb = highTox ? '255, 172, 74' : '92, 236, 194';
      const filterAlpha = highTox ? 0.24 + breath * 0.16 : 0.16 + breath * 0.1;
      for (let i = 0; i < 4; i++) {
        const bx = viewW * (0.16 + i * 0.22);
        drawBreathingGlow(ctx, bx, bedY, (24 + breath * 6) * uiScale, filterRgb, filterAlpha);
      }
    }

    // 3) Soft emerald nitrate-uptake breathing glows on visible flora nodes
    const floraPts = snapshot.floraPoints ?? [];
    for (let i = 0; i < floraPts.length; i++) {
      const fx = toX(floraPts[i].x);
      const fy = toY(floraPts[i].y);
      if (fx < 8 || fx > viewW - 8 || fy < 8 || fy > viewH - 8) continue;
      const localPhase = 0.5 + 0.5 * Math.sin(elapsedSec * 2.2 + i * 1.1);
      const rad = (13 + localPhase * 6) * uiScale;
      drawBreathingGlow(ctx, fx, fy, rad, '96, 245, 200', 0.24 + localPhase * 0.16);
      ctx.strokeStyle = `rgba(128, 255, 218, ${(0.28 + localPhase * 0.32).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, 1.1 * uiScale);
      ctx.beginPath();
      ctx.arc(fx, fy, (6 + localPhase * 3.5) * uiScale, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4) Focused pulsing crimson beacons on anaerobic substrate pockets
    for (let i = 0; i < snapshot.anaerobicXs.length; i++) {
      const ax = toX(snapshot.anaerobicXs[i]);
      if (ax < 8 || ax > viewW - 8) continue;
      const ay = toY(Math.min(snapshot.worldH - 18, snapshot.waterY + 62));
      const r = (14 + breath * 6) * Math.min(1.6, safeScale);
      drawBreathingGlow(ctx, ax, ay, r * 1.4, '255, 84, 112', 0.34 + breath * 0.22);
      ctx.strokeStyle = `rgba(255, 108, 130, ${(0.55 + breath * 0.35).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.3, 1.3 * uiScale);
      ctx.beginPath();
      ctx.arc(ax, ay, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (mode === 'microclimate') {
    ctx.fillStyle = 'rgba(4, 12, 14, 0.16)';
    ctx.fillRect(0, 0, viewW, viewH);

    const waterLineY = toY(snapshot.waterY);
    const flowWeak = snapshot.flowIntensity < 0.55;
    const o2Ratio = Math.max(0.35, Math.min(1.25, snapshot.dissolvedO2 / 7.5));
    const wfX = Math.max(24 * uiScale, Math.min(viewW - 24 * uiScale, toX(snapshot.waterfallX)));

    // 1) Waterfall dissolved-oxygen breathing plume (shrinks & turns warm amber when pump clogged/weak)
    const plumeRad = (flowWeak ? 26 : 46 * o2Ratio) * uiScale + breath * 8 * uiScale;
    const plumeRgb = flowWeak ? '255, 168, 86' : '108, 244, 255';
    drawBreathingGlow(ctx, wfX, waterLineY, plumeRad, plumeRgb, flowWeak ? 0.30 + breath * 0.18 : 0.28 + breath * 0.16);
    for (let k = 0; k < 2; k++) {
      const ringProg = (elapsedSec * (flowWeak ? 0.35 : 0.65) + k * 0.5) % 1;
      const ringR = (8 + ringProg * (flowWeak ? 20 : 38)) * uiScale;
      ctx.strokeStyle = `rgba(${plumeRgb}, ${((1 - ringProg) * 0.48).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, 1.2 * uiScale);
      ctx.beginPath();
      ctx.arc(wfX, waterLineY, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2) Day photosynthesis (aqua) vs. night respiration (soft indigo) glows on underwater plants
    const floraPts = snapshot.floraPoints ?? [];
    for (let i = 0; i < floraPts.length; i++) {
      if (floraPts[i].y <= snapshot.waterY + 4) continue;
      const fx = toX(floraPts[i].x);
      const fy = toY(floraPts[i].y);
      if (fx < 10 || fx > viewW - 10 || fy < waterLineY + 6 || fy > viewH - 10) continue;
      const lp = 0.5 + 0.5 * Math.sin(elapsedSec * 2.0 + i * 1.4);
      const rgb = snapshot.isNight ? '146, 174, 255' : '132, 252, 232';
      drawBreathingGlow(ctx, fx, fy, (12 + lp * 5) * uiScale, rgb, 0.22 + lp * 0.14);
    }

    // 3) Aerial canopy humidity / mold breathing cue (only when aerial zone visible)
    if (waterLineY > 36 * uiScale) {
      const moldRisk = snapshot.humidityPct > 88 || (snapshot.whiteMold ?? 0) > 0.15;
      const dryRisk = snapshot.humidityPct < 58;
      if (moldRisk) {
        drawBreathingGlow(ctx, viewW * 0.32, waterLineY * 0.55, 34 * uiScale, '255, 186, 84', 0.20 + breath * 0.12);
        drawBreathingGlow(ctx, viewW * 0.72, waterLineY * 0.58, 34 * uiScale, '255, 186, 84', 0.18 + breath * 0.12);
      } else if (dryRisk) {
        drawBreathingGlow(ctx, viewW * 0.5, Math.max(18, waterLineY * 0.32), 48 * uiScale, '255, 212, 112', 0.18 + breath * 0.1);
      } else if (snapshot.upperWaterStyle === 'high_cascade' || snapshot.upperWaterStyle === 'seep_curtain') {
        drawBreathingGlow(ctx, wfX, Math.max(16, waterLineY * 0.42), 26 * uiScale, '136, 246, 238', 0.16 + breath * 0.1);
      }
    }
  } else if (mode === 'shelter') {
    ctx.fillStyle = 'rgba(6, 14, 18, 0.26)';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.font = `${fontSize}px sans-serif`;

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
