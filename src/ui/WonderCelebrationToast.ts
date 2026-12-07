import {
  formatMutationStory,
  translateMutationTag,
  translateSpeciesName,
} from '../data/HeroBiographies';
import {
  createMuseumBadgeElement,
  getSpeciesEmblemSvg,
  getWonderBadgeSvg,
} from './MuseumBadges';

export interface WonderToastPayload {
  wonderId: string;
  title: string;
  unlockedCount: number;
  totalCount?: number;
  poeticNote: string;
}

export interface MutationToastPayload {
  speciesId: string;
  heroName: string;
  gen: number;
  mutationTag: string;
}

export interface FormattedToastCopy {
  heading: string;
  progressOrBadge: string;
  body: string;
}

export function formatWonderToastCopy(payload: WonderToastPayload): FormattedToastCopy {
  const total = payload.totalCount && payload.totalCount > 0 ? payload.totalCount : 18;
  const count = Math.max(0, Math.min(total, Math.round(payload.unlockedCount)));
  return {
    heading: `奇观解锁 · ${payload.title}`,
    progressOrBadge: `${count}/${total}`,
    body: payload.poeticNote,
  };
}

export function formatMutationToastCopy(payload: MutationToastPayload): FormattedToastCopy {
  const speciesCn = translateSpeciesName(payload.speciesId);
  const tagCn = translateMutationTag(payload.mutationTag);
  const story = formatMutationStory(payload.mutationTag);
  return {
    heading: `${speciesCn} · ${payload.heroName} (F${Math.max(1, Math.round(payload.gen))})`,
    progressOrBadge: tagCn,
    body: story,
  };
}

function applyGlassCardStyle(card: HTMLElement, goldAccent: boolean): void {
  card.style.position = 'fixed';
  card.style.left = '50%';
  card.style.bottom = '112px';
  card.style.transform = 'translateX(-50%)';
  card.style.width = 'min(332px, calc(100vw - 28px))';
  card.style.padding = '12px 14px';
  card.style.borderRadius = '20px';
  card.style.background = goldAccent
    ? 'linear-gradient(155deg, rgba(46, 38, 22, 0.72), rgba(22, 24, 28, 0.76))'
    : 'linear-gradient(155deg, rgba(28, 36, 40, 0.68), rgba(20, 24, 30, 0.74))';
  card.style.border = goldAccent
    ? '1px solid rgba(245, 212, 128, 0.52)'
    : '1px solid rgba(255, 255, 255, 0.22)';
  card.style.boxShadow = goldAccent
    ? 'inset 0 1px 0 rgba(255, 240, 196, 0.4), 0 16px 36px rgba(0, 0, 0, 0.45)'
    : 'inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 14px 34px rgba(0, 0, 0, 0.42)';
  card.style.color = '#f8fafc';
  card.style.zIndex = '60';
  card.style.fontFamily = '-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  card.style.backdropFilter = 'saturate(200%) blur(24px)';
}

function buildActionButton(label: string, primary: boolean, onClick?: () => void): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = label;
  btn.style.borderRadius = '999px';
  btn.style.padding = '5px 12px';
  btn.style.fontSize = '11px';
  btn.style.fontWeight = '600';
  btn.style.cursor = 'pointer';
  btn.style.color = '#ffffff';
  btn.style.border = primary
    ? '1px solid rgba(180, 255, 210, 0.42)'
    : '1px solid rgba(255, 255, 255, 0.2)';
  btn.style.background = primary
    ? 'rgba(52, 199, 89, 0.34)'
    : 'rgba(255, 255, 255, 0.1)';
  if (onClick) {
    btn.addEventListener('click', onClick);
  }
  return btn;
}

export function createWonderCelebrationCard(
  payload: WonderToastPayload,
  onOpenMuseum?: () => void,
  onDismiss?: () => void
): HTMLElement | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }

  const copy = formatWonderToastCopy(payload);
  const card = document.createElement('div');
  card.className = 'wonder-celebration-card';
  applyGlassCardStyle(card, false);

  const head = document.createElement('div');
  head.style.display = 'flex';
  head.style.alignItems = 'center';
  head.style.gap = '8px';

  const badge = createMuseumBadgeElement(getWonderBadgeSvg(payload.wonderId, 24));
  if (badge) head.appendChild(badge);

  const titleEl = document.createElement('div');
  titleEl.textContent = copy.heading;
  titleEl.style.fontSize = '12.5px';
  titleEl.style.fontWeight = '700';
  titleEl.style.flex = '1';
  head.appendChild(titleEl);

  const progEl = document.createElement('span');
  progEl.textContent = copy.progressOrBadge;
  progEl.style.fontSize = '10.5px';
  progEl.style.color = '#6ef5d5';
  progEl.style.fontWeight = '600';
  head.appendChild(progEl);
  card.appendChild(head);

  const noteEl = document.createElement('div');
  noteEl.textContent = copy.body;
  noteEl.style.fontSize = '11px';
  noteEl.style.lineHeight = '1.45';
  noteEl.style.color = 'rgba(232, 238, 244, 0.86)';
  noteEl.style.marginTop = '6px';
  card.appendChild(noteEl);

  const footer = document.createElement('div');
  footer.style.display = 'flex';
  footer.style.justifyContent = 'flex-end';
  footer.style.gap = '6px';
  footer.style.marginTop = '8px';
  footer.appendChild(buildActionButton('稍后', false, onDismiss));
  footer.appendChild(buildActionButton('查看博物志', true, onOpenMuseum));
  card.appendChild(footer);

  return card;
}

export function createMutationCelebrationCard(
  payload: MutationToastPayload,
  onInspect?: () => void,
  onDismiss?: () => void
): HTMLElement | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }

  const copy = formatMutationToastCopy(payload);
  const card = document.createElement('div');
  card.className = 'mutation-celebration-card';
  applyGlassCardStyle(card, true);

  const head = document.createElement('div');
  head.style.display = 'flex';
  head.style.alignItems = 'center';
  head.style.gap = '8px';

  const emblem = createMuseumBadgeElement(getSpeciesEmblemSvg(payload.speciesId, 26));
  if (emblem) head.appendChild(emblem);

  const titleWrap = document.createElement('div');
  titleWrap.style.flex = '1';

  const titleEl = document.createElement('div');
  titleEl.textContent = copy.heading;
  titleEl.style.fontSize = '12.5px';
  titleEl.style.fontWeight = '700';
  titleWrap.appendChild(titleEl);

  const tagEl = document.createElement('div');
  tagEl.textContent = copy.progressOrBadge;
  tagEl.style.fontSize = '10.5px';
  tagEl.style.color = '#ffe28a';
  tagEl.style.marginTop = '2px';
  titleWrap.appendChild(tagEl);

  head.appendChild(titleWrap);
  card.appendChild(head);

  const storyEl = document.createElement('div');
  storyEl.textContent = copy.body;
  storyEl.style.fontSize = '11px';
  storyEl.style.lineHeight = '1.45';
  storyEl.style.color = 'rgba(246, 240, 224, 0.88)';
  storyEl.style.marginTop = '6px';
  card.appendChild(storyEl);

  const footer = document.createElement('div');
  footer.style.display = 'flex';
  footer.style.justifyContent = 'flex-end';
  footer.style.gap = '6px';
  footer.style.marginTop = '8px';
  footer.appendChild(buildActionButton('收起', false, onDismiss));
  footer.appendChild(buildActionButton('查看小传', true, onInspect));
  card.appendChild(footer);

  return card;
}
