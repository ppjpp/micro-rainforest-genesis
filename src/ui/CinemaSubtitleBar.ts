import {
  CUTSCENE_SKIP_GRACE_SEC,
  type ActiveCutscene,
  type CutsceneKind,
} from '../engine/CutsceneDirector';
import type { OfflineDigestReport } from '../engine/OfflineGrowthEngine';

export interface CinemaSubtitleCopy {
  kicker: string;
  title: string;
  subtitle: string;
}

export interface OfflineNoteSummary {
  headline: string;
  detailLine: string;
}

const KIND_KICKER_MAP: Record<CutsceneKind, string> = {
  genesis_opening: '✦ 晨光启幕',
  wonder_unlock: '✦ 奇观收录',
  mutation_awaken: '✦ 星辰觉醒',
  offspring_born: '✦ 新生礼赞',
  weather_shift: '✦ 天象流转',
  rare_visitor: '✦ 林间惊鸿',
  offline_timelapse: '✦ 时光缩影',
};

const ACCENT_HEX_MAP: Record<string, string> = {
  emerald: '#6ef5d5',
  gold: '#ffe28a',
  cyan: '#98f2ff',
  amber: '#ffcb80',
};

export function formatCinemaSubtitleCopy(cutscene: ActiveCutscene): CinemaSubtitleCopy {
  const req = cutscene.request;
  const kicker = req.badge && /[\u4e00-\u9fff]/.test(req.badge)
    ? `✦ ${req.badge}`
    : KIND_KICKER_MAP[req.kind];
  return {
    kicker,
    title: req.title || '微境共鸣',
    subtitle: req.subtitle || '林间微光缓缓流转',
  };
}

export function formatOfflineNoteSummary(report: OfflineDigestReport): OfflineNoteSummary {
  const highlight =
    report.highlightSummary ||
    (report.journalNotes.length > 0 ? report.journalNotes[0] : report.recommendedAction);
  return {
    headline: `离线 ${report.cappedHours} 小时（+${report.simDayDelta} 日）· ${highlight}`,
    detailLine: report.recommendedAction || highlight,
  };
}

export function computeSubtitleOpacity(progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  if (p < 0.1) return p / 0.1;
  if (p > 0.88) return (1 - p) / 0.12;
  return 1;
}

export function updateCinemaSubtitleOpacity(
  el: HTMLElement | null,
  cutscene: ActiveCutscene
): void {
  if (!el) return;
  const op = computeSubtitleOpacity(cutscene.progress);
  el.style.opacity = op.toFixed(3);
  const hintEl = el.querySelector<HTMLElement>('[data-cutscene-skip-hint="1"]');
  if (hintEl) {
    hintEl.style.opacity = cutscene.elapsedSec >= CUTSCENE_SKIP_GRACE_SEC ? '1' : '0';
  }
}

export function createCinemaSubtitleOverlay(
  cutscene: ActiveCutscene,
  onSkip?: () => void
): HTMLElement | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }

  const copy = formatCinemaSubtitleCopy(cutscene);
  const accent = ACCENT_HEX_MAP[cutscene.request.accentColor || 'emerald'] || '#6ef5d5';

  const wrap = document.createElement('div');
  wrap.className = 'cinema-subtitle-overlay';
  wrap.style.position = 'absolute';
  wrap.style.left = '50%';
  wrap.style.bottom = '112px';
  wrap.style.transform = 'translateX(-50%)';
  wrap.style.width = 'min(340px, calc(100% - 24px))';
  wrap.style.padding = '10px 14px';
  wrap.style.borderRadius = '18px';
  wrap.style.background =
    'radial-gradient(ellipse at center, rgba(8, 12, 16, 0.56) 0%, rgba(8, 12, 16, 0.14) 78%, rgba(8, 12, 16, 0) 100%)';
  wrap.style.textAlign = 'center';
  wrap.style.color = '#f8fafc';
  wrap.style.textShadow = '0 1px 6px rgba(0, 0, 0, 0.72)';
  wrap.style.zIndex = '58';
  wrap.style.cursor = onSkip ? 'pointer' : 'default';
  wrap.style.fontFamily = '-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  wrap.style.transition = 'opacity 0.12s linear';
  updateCinemaSubtitleOpacity(wrap, cutscene);

  if (onSkip) {
    wrap.addEventListener('click', onSkip);
  }

  const kickerEl = document.createElement('div');
  kickerEl.textContent = copy.kicker;
  kickerEl.style.fontSize = '10.5px';
  kickerEl.style.fontWeight = '600';
  kickerEl.style.letterSpacing = '1.2px';
  kickerEl.style.color = accent;
  wrap.appendChild(kickerEl);

  const titleEl = document.createElement('div');
  titleEl.textContent = copy.title;
  titleEl.style.fontSize = '15px';
  titleEl.style.fontWeight = '700';
  titleEl.style.letterSpacing = '0.6px';
  titleEl.style.marginTop = '3px';
  wrap.appendChild(titleEl);

  const subEl = document.createElement('div');
  subEl.textContent = copy.subtitle;
  subEl.style.fontSize = '11.5px';
  subEl.style.lineHeight = '1.45';
  subEl.style.color = 'rgba(238, 245, 250, 0.9)';
  subEl.style.marginTop = '3px';
  wrap.appendChild(subEl);

  const skipHint = document.createElement('div');
  skipHint.setAttribute('data-cutscene-skip-hint', '1');
  skipHint.textContent = '轻点画面跳过';
  skipHint.style.fontSize = '9.5px';
  skipHint.style.color = 'rgba(220, 232, 240, 0.56)';
  skipHint.style.marginTop = '5px';
  skipHint.style.opacity = cutscene.elapsedSec >= CUTSCENE_SKIP_GRACE_SEC ? '1' : '0';
  skipHint.style.transition = 'opacity 0.2s ease';
  wrap.appendChild(skipHint);

  return wrap;
}

export function createOfflineNoteStrip(
  report: OfflineDigestReport,
  onDismiss: () => void
): HTMLElement | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }

  const summary = formatOfflineNoteSummary(report);
  const strip = document.createElement('div');
  strip.className = 'offline-note-strip';
  strip.style.position = 'absolute';
  strip.style.left = '50%';
  strip.style.bottom = '112px';
  strip.style.transform = 'translateX(-50%)';
  strip.style.width = 'min(348px, calc(100% - 20px))';
  strip.style.padding = '9px 12px';
  strip.style.borderRadius = '18px';
  strip.style.background = 'rgba(22, 26, 32, 0.64)';
  strip.style.backdropFilter = 'saturate(200%) blur(24px)';
  strip.style.border = '1px solid rgba(255, 255, 255, 0.2)';
  strip.style.boxShadow = 'inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 12px 28px rgba(0, 0, 0, 0.36)';
  strip.style.display = 'flex';
  strip.style.alignItems = 'center';
  strip.style.justifyContent = 'space-between';
  strip.style.gap = '10px';
  strip.style.color = '#f8fafc';
  strip.style.zIndex = '59';
  strip.style.fontFamily = '-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';

  const textCol = document.createElement('div');
  textCol.style.flex = '1';
  textCol.style.minWidth = '0';

  const line1 = document.createElement('div');
  line1.textContent = summary.headline;
  line1.style.fontSize = '11px';
  line1.style.fontWeight = '700';
  line1.style.color = '#6ef5d5';
  line1.style.whiteSpace = 'nowrap';
  line1.style.overflow = 'hidden';
  line1.style.textOverflow = 'ellipsis';
  textCol.appendChild(line1);

  const line2 = document.createElement('div');
  line2.textContent = summary.detailLine;
  line2.style.fontSize = '11px';
  line2.style.color = 'rgba(238, 244, 248, 0.9)';
  line2.style.marginTop = '2px';
  line2.style.whiteSpace = 'nowrap';
  line2.style.overflow = 'hidden';
  line2.style.textOverflow = 'ellipsis';
  textCol.appendChild(line2);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = '知道了';
  btn.style.flexShrink = '0';
  btn.style.padding = '5px 11px';
  btn.style.borderRadius = '999px';
  btn.style.border = '1px solid rgba(180, 255, 210, 0.4)';
  btn.style.background = 'rgba(52, 199, 89, 0.3)';
  btn.style.color = '#ffffff';
  btn.style.fontSize = '11px';
  btn.style.fontWeight = '600';
  btn.style.cursor = 'pointer';
  btn.addEventListener('click', onDismiss);

  strip.appendChild(textCol);
  strip.appendChild(btn);
  return strip;
}
