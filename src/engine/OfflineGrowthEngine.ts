export const MIN_OFFLINE_MINUTES = 15;
export const MAX_OFFLINE_HOURS = 72;

export interface OfflineInputSnapshot {
  tankName: string;
  simDay: number;
  humidityPct: number;
  weather: string;
  presentSpecies: readonly string[];
  sanctuaryLock: boolean;
  activeEventTitle?: string | null;
  healthScore?: number;
  no3?: number;
  greenWater?: number;
  whiteMold?: number;
  algaePct?: number;
  minSatiety?: number;
}

export interface OfflineDigestReport {
  awayHours: number;
  cappedHours: number;
  simDayDelta: number;
  floraGrowthPoints: number;
  mossGrowthPoints: number;
  humidityDelta: number;
  nextHumidityPct: number;
  nextNo3: number;
  nextGreenWater: number;
  nextWhiteMold: number;
  nextAlgaePct: number;
  nextMinSatiety: number;
  highlightSummary: string;
  headline: string;
  journalNotes: string[];
  recommendedAction: string;
}

export function computeOfflineGrowthReport(
  lastVisitAtMs: number,
  nowMs: number,
  snapshot: OfflineInputSnapshot
): OfflineDigestReport | null {
  const diffMs = nowMs - lastVisitAtMs;
  if (!Number.isFinite(diffMs) || diffMs < MIN_OFFLINE_MINUTES * 60 * 1000) {
    return null;
  }

  const rawHours = diffMs / (3600 * 1000);
  const cappedHours = Math.min(MAX_OFFLINE_HOURS, Math.round(rawHours * 10) / 10);
  const simDayDelta = Math.max(1, Math.min(6, Math.round(cappedHours / 6)));
  const floraGrowthPoints = Math.max(1, Math.round(cappedHours * 0.6));
  const mossGrowthPoints = Math.max(1, Math.round(cappedHours * 0.45));

  const humDrop = Math.min(14, Math.round(cappedHours * 0.45));
  const nextHumidityPct = Math.max(52, Math.round(snapshot.humidityPct - humDrop));
  const humidityDelta = nextHumidityPct - Math.round(snapshot.humidityPct);

  // Offline mild aging cap: noticeable light care needs without overnight ruin
  const curNo3 = Number.isFinite(snapshot.no3) ? (snapshot.no3 as number) : 10;
  const nextNo3 =
    curNo3 >= 24 ? Math.round(curNo3 * 10) / 10 : Math.min(24, Math.round((curNo3 + simDayDelta * 2.4) * 10) / 10);
  const curGreen = Number.isFinite(snapshot.greenWater) ? (snapshot.greenWater as number) : 0;
  const nextGreenWater =
    curGreen >= 0.3
      ? Math.round(curGreen * 100) / 100
      : Math.min(0.3, Math.round((curGreen + simDayDelta * 0.04) * 100) / 100);
  const curMold = Number.isFinite(snapshot.whiteMold) ? (snapshot.whiteMold as number) : 0;
  const nextWhiteMold =
    curMold >= 0.28
      ? Math.round(curMold * 100) / 100
      : Math.min(
          0.28,
          Math.round((curMold + (snapshot.humidityPct > 84 ? simDayDelta * 0.045 : simDayDelta * 0.015)) * 100) / 100
        );
  const curAlgae = Number.isFinite(snapshot.algaePct) ? (snapshot.algaePct as number) : 5;
  const nextAlgaePct =
    curAlgae >= 35 ? Math.round(curAlgae) : Math.min(35, Math.round(curAlgae + simDayDelta * 4.5));
  const curMinSat = Number.isFinite(snapshot.minSatiety) ? (snapshot.minSatiety as number) : 82;
  const nextMinSatiety = Math.max(30, Math.round(curMinSat - simDayDelta * 14));

  const hasUnresolvedCrisis = Boolean(snapshot.activeEventTitle);
  const isNeglected = (snapshot.healthScore ?? 90) < 65;

  const notes: string[] = [];
  if (hasUnresolvedCrisis) {
    notes.push(`你离开的 ${cappedHours} 小时里，「${snapshot.activeEventTitle}」一直未处理，缸内环境已出现明显恶化迹象。`);
  } else if (isNeglected) {
    notes.push(`你离开的 ${cappedHours} 小时里，由于缸内水质与微气候偏弱，植物长势明显放缓。`);
  } else {
    notes.push(`你离开的 ${cappedHours} 小时里，水草与苔藓默默抽出了新芽。`);
  }

  if (hasUnresolvedCrisis || isNeglected) {
    notes.push('水体有些发浊或藻霉抬头，建议先检查顶部提示并做一次轻换水/疏通。');
  } else if (snapshot.weather === 'tropical_shower') {
    notes.push('其间落过一阵细密热带雨，林冠叶面凝满清透露珠。');
  } else if (snapshot.weather === 'starry_night') {
    notes.push('静夜里萤光微闪，雨林缸平稳度过了一段安谧时光。');
  } else {
    notes.push('溪瀑柔声运转，水面一直维持着清澈平静的呼吸节律。');
  }

  if (snapshot.presentSpecies.length > 0) {
    if (hasUnresolvedCrisis || isNeglected) {
      notes.push(
        snapshot.sanctuaryLock
          ? '安心锁守住了所有生灵的性命，但大家大多躲在暗处，等你打理好再露面。'
          : '缸内生灵对环境承压明显，请尽快疏通滤棉或改善水质。'
      );
    } else if (nextMinSatiety <= 38) {
      notes.push('缸里的小生灵肚子有点空了，回缸后记得撒一点饵料或放几只果蝇。');
    } else {
      notes.push(
        snapshot.sanctuaryLock
          ? '缸内小生灵在安稳庇护下全员状态松弛，正等你打招呼。'
          : '缸内小生灵各自巡游觅食，状态依然活泼安然。'
      );
    }
  }

  let recommendedAction = '轻点缸中小青蛙或拨动水面，和它们道声早安';
  if (hasUnresolvedCrisis) {
    recommendedAction = `优先处理「${snapshot.activeEventTitle}」，再视情况轻换水或通风`;
  } else if (isNeglected) {
    recommendedAction = '先做一次轻换水、刮除缸壁绿藻并喷露，帮生态找回平衡';
  } else if (nextMinSatiety <= 38) {
    recommendedAction = '先给缸内生灵投喂少许饵料或果蝇，再顺手修剪一枝老水草';
  } else if (nextHumidityPct < 66) {
    recommendedAction = '轻喷晨露唤醒林间，给苔藓补回一点水润感';
  } else if (floraGrowthPoints >= 10) {
    recommendedAction = '水草又茂盛了一圈，可以顺手修剪一枝扦插到空位';
  }

  let highlightSummary = '微境安然运转，小生灵正等你打招呼';
  if (hasUnresolvedCrisis) {
    highlightSummary = `「${snapshot.activeEventTitle}」待处理`;
  } else if (nextMinSatiety <= 38) {
    highlightSummary = '小生灵肚子空了，等你喂食';
  } else if (nextAlgaePct >= 30) {
    highlightSummary = '缸壁生出藻斑，顺手擦一下吧';
  } else if (nextGreenWater >= 0.25) {
    highlightSummary = '水色微绿，建议柔光或轻换水';
  } else if (nextWhiteMold >= 0.22) {
    highlightSummary = '陆地略闷，建议起风透气';
  } else if (floraGrowthPoints >= 10) {
    highlightSummary = '水草抽高了一截，可修剪扦插';
  } else if (snapshot.weather === 'tropical_shower') {
    highlightSummary = '刚落过一阵细雨，林冠挂满露珠';
  } else if (snapshot.weather === 'starry_night') {
    highlightSummary = '静夜萤光微闪，小生灵悠闲巡游';
  }

  return {
    awayHours: Math.round(rawHours * 10) / 10,
    cappedHours,
    simDayDelta,
    floraGrowthPoints,
    mossGrowthPoints,
    humidityDelta,
    nextHumidityPct,
    nextNo3,
    nextGreenWater,
    nextWhiteMold,
    nextAlgaePct,
    nextMinSatiety,
    highlightSummary,
    headline: `欢迎回到「${snapshot.tankName || '我的微境'}」`,
    journalNotes: notes.slice(0, 3),
    recommendedAction,
  };
}

export function createOfflineWelcomeModal(
  report: OfflineDigestReport,
  onDismiss: () => void
): HTMLElement | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }

  const backdrop = document.createElement('div');
  backdrop.className = 'offline-welcome-backdrop';
  backdrop.style.position = 'fixed';
  backdrop.style.top = '0';
  backdrop.style.right = '0';
  backdrop.style.bottom = '0';
  backdrop.style.left = '0';
  backdrop.style.background = 'rgba(8, 10, 14, 0.52)';
  backdrop.style.backdropFilter = 'saturate(180%) blur(20px)';
  backdrop.style.display = 'flex';
  backdrop.style.alignItems = 'center';
  backdrop.style.justifyContent = 'center';
  backdrop.style.padding = '16px';
  backdrop.style.zIndex = '70';

  const card = document.createElement('div');
  card.className = 'offline-welcome-card';
  card.style.width = 'min(336px, 100%)';
  card.style.borderRadius = '24px';
  card.style.padding = '16px';
  card.style.background = 'rgba(24, 28, 34, 0.72)';
  card.style.border = '1px solid rgba(255, 255, 255, 0.2)';
  card.style.boxShadow = 'inset 0 1px 0 rgba(255, 255, 255, 0.26), 0 22px 48px rgba(0, 0, 0, 0.52)';
  card.style.color = '#f8fafc';
  card.style.fontFamily = '-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';

  const title = document.createElement('div');
  title.textContent = report.headline;
  title.style.fontSize = '14px';
  title.style.fontWeight = '700';
  card.appendChild(title);

  const meta = document.createElement('div');
  meta.textContent = `离线 ${report.cappedHours} 小时（+${report.simDayDelta} 日）· ${report.highlightSummary}`;
  meta.style.fontSize = '11px';
  meta.style.color = '#6ef5d5';
  meta.style.marginTop = '4px';
  card.appendChild(meta);

  const list = document.createElement('div');
  list.style.display = 'flex';
  list.style.flexDirection = 'column';
  list.style.gap = '6px';
  list.style.marginTop = '10px';
  for (let i = 0; i < report.journalNotes.length; i++) {
    const line = document.createElement('div');
    line.textContent = `· ${report.journalNotes[i]}`;
    line.style.fontSize = '11.5px';
    line.style.lineHeight = '1.45';
    line.style.color = 'rgba(232, 238, 244, 0.9)';
    list.appendChild(line);
  }
  card.appendChild(list);

  const tip = document.createElement('div');
  tip.textContent = `今日小建议：${report.recommendedAction}`;
  tip.style.marginTop = '10px';
  tip.style.padding = '7px 10px';
  tip.style.borderRadius = '12px';
  tip.style.background = 'rgba(255, 255, 255, 0.08)';
  tip.style.fontSize = '11px';
  tip.style.color = '#ffe89e';
  card.appendChild(tip);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = '进入微境';
  btn.style.width = '100%';
  btn.style.marginTop = '12px';
  btn.style.padding = '9px 12px';
  btn.style.borderRadius = '999px';
  btn.style.border = '1px solid rgba(180, 255, 210, 0.42)';
  btn.style.background = 'rgba(52, 199, 89, 0.34)';
  btn.style.color = '#ffffff';
  btn.style.fontSize = '12px';
  btn.style.fontWeight = '600';
  btn.style.cursor = 'pointer';
  btn.addEventListener('click', onDismiss);
  card.appendChild(btn);

  backdrop.appendChild(card);
  return backdrop;
}
