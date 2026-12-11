import { createIosIconElement, type IosIconName } from './IosIcons';
import { formatTemp, getLocale, t, type I18nKey } from '../i18n';

export type PlayDockTabId = 'observe' | 'feed' | 'garden' | 'care' | 'museum';

export interface PlayDockTabSpec {
  id: PlayDockTabId;
  label: string;
  icon: IosIconName;
  hint: string;
}

export interface PlayTopBadgeModel {
  tankName: string;
  comfortText: string;
  isWarn?: boolean;
  subline: string;
}

export interface ControlCenterTileSpec {
  id: string;
  icon: IosIconName;
  label: string;
  sub: string;
  active?: boolean;
  onTap: () => void;
}

export interface ControlCenterSheetModel {
  title: string;
  tiles: ControlCenterTileSpec[];
  footerNote?: string;
}

export const PLAY_DOCK_TABS: readonly PlayDockTabSpec[] = [
  { id: 'observe', label: '观赏', icon: 'observe', hint: '静赏微境、指哪认哪与萤夜观景' },
  { id: 'feed', label: '投喂', icon: 'feed', hint: '投喂鱼虾粮、果蝇与黑水枯叶' },
  { id: 'garden', label: '园艺', icon: 'prune', hint: '修剪扦插、种草与枯叶整理' },
  { id: 'care', label: '养护', icon: 'drop', hint: '擦缸换水、喷雾起风与菌剂补给' },
  { id: 'museum', label: '博物志', icon: 'museum', hint: '查看奇观图鉴、个体小传与编年史' },
];

function translateClarityShortToEn(clarityShort: string): string {
  const c = clarityShort.trim();
  if (!c || c.indexOf('清') !== -1) return 'Clear';
  if (c.indexOf('茶') !== -1 || c.indexOf('琥') !== -1) return 'Amber';
  if (c.indexOf('绿') !== -1) return 'Algae';
  if (c.indexOf('浑') !== -1 || c.indexOf('雾') !== -1) return 'Cloudy';
  return 'Clear';
}

export function formatCompactPlaySubline(input: {
  simDay: number;
  tempC: number;
  clarityShort: string;
  humidityPct: number;
}): string {
  const day = Math.max(1, Math.floor(input.simDay));
  const hum = Math.max(0, Math.min(100, Math.round(input.humidityPct)));
  if (getLocale() === 'en') {
    const tempStr = formatTemp(input.tempC, { locale: 'en' });
    const clarityEn = translateClarityShortToEn(input.clarityShort || '');
    return `Day ${day} · ${tempStr} · ${clarityEn} · ${hum}%`;
  }
  const temp = Math.round(input.tempC);
  const clarity = (input.clarityShort || '水清').trim().slice(0, 4);
  return `第${day}天 · ${temp}°C · ${clarity} · 湿${hum}%`;
}

export function createPlayTopBadgeElement(
  model: PlayTopBadgeModel,
  onTap?: () => void
): HTMLElement | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }

  const badge = document.createElement('div');
  badge.className = 'tank-badge';
  if (onTap) {
    badge.style.cursor = 'pointer';
    badge.addEventListener('click', onTap);
  }

  const titleRow = document.createElement('div');
  titleRow.className = 'tank-badge-title';

  const nameSpan = document.createElement('span');
  nameSpan.textContent = model.tankName || '微境雨林';
  titleRow.appendChild(nameSpan);

  const chip = document.createElement('span');
  chip.className = model.isWarn ? 'comfort-chip warn' : 'comfort-chip';
  chip.textContent = model.comfortText;
  titleRow.appendChild(chip);

  const subRow = document.createElement('div');
  subRow.className = 'tank-badge-sub';
  subRow.textContent = model.subline;

  badge.appendChild(titleRow);
  badge.appendChild(subRow);
  return badge;
}

export function createPlayDockElement(
  activeTab: PlayDockTabId,
  unseenMuseumCount: number,
  onSelect: (tab: PlayDockTabId) => void,
  observeLabelOverride?: string
): HTMLElement | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }

  const row = document.createElement('div');
  row.className = 'dock-row';

  for (let i = 0; i < PLAY_DOCK_TABS.length; i++) {
    const tab = PLAY_DOCK_TABS[i];
    const isActive = tab.id === activeTab;
    const hasUnseen = tab.id === 'museum' && unseenMuseumCount > 0;
    const localizedLabel = t(`dock.${tab.id}` as I18nKey);
    const localizedHint = t(`dock.hint.${tab.id}` as I18nKey);
    const displayLabel =
      tab.id === 'observe' && observeLabelOverride ? observeLabelOverride : localizedLabel;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className =
      'dock-btn' + (isActive ? ' active' : '') + (hasUnseen ? ' has-unseen' : '');
    btn.setAttribute('aria-label', displayLabel);
    btn.title = localizedHint;

    const iconEl = createIosIconElement(tab.icon, 18);
    if (iconEl) btn.appendChild(iconEl);

    const textEl = document.createElement('span');
    textEl.textContent = displayLabel;
    btn.appendChild(textEl);

    if (hasUnseen) {
      const dot = document.createElement('span');
      dot.className = 'dock-dot';
      btn.appendChild(dot);
    }

    btn.addEventListener('click', () => onSelect(tab.id));
    row.appendChild(btn);
  }

  return row;
}

export function createTopControlCenterSheet(
  model: ControlCenterSheetModel,
  onDismiss: () => void
): HTMLElement | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }

  const backdrop = document.createElement('div');
  backdrop.className = 'cc-backdrop';
  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) {
      onDismiss();
    }
  });

  const sheet = document.createElement('div');
  sheet.className = 'cc-sheet';

  const grabber = document.createElement('div');
  grabber.className = 'ios-grabber';
  sheet.appendChild(grabber);

  const head = document.createElement('div');
  head.style.display = 'flex';
  head.style.alignItems = 'center';
  head.style.justifyContent = 'space-between';

  const titleEl = document.createElement('div');
  titleEl.textContent = model.title || t('cc.title');
  titleEl.style.fontSize = '12.5px';
  titleEl.style.fontWeight = '700';
  head.appendChild(titleEl);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'pill-btn';
  closeBtn.textContent = t('cc.close');
  closeBtn.addEventListener('click', onDismiss);
  head.appendChild(closeBtn);
  sheet.appendChild(head);

  const grid = document.createElement('div');
  grid.className = 'cc-grid cc-grid--compact';

  for (let i = 0; i < model.tiles.length; i++) {
    const spec = model.tiles[i];
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = spec.active ? 'cc-tile active' : 'cc-tile';

    const iconWrap = document.createElement('span');
    iconWrap.className = 'cc-tile-icon';
    const iconEl = createIosIconElement(spec.icon, 16);
    if (iconEl) iconWrap.appendChild(iconEl);
    tile.appendChild(iconWrap);

    const labelEl = document.createElement('span');
    labelEl.className = 'cc-tile-label';
    labelEl.textContent = spec.label;
    tile.appendChild(labelEl);

    const subEl = document.createElement('span');
    subEl.className = 'cc-tile-sub';
    subEl.textContent = spec.sub;
    tile.appendChild(subEl);

    tile.addEventListener('click', spec.onTap);
    grid.appendChild(tile);
  }

  sheet.appendChild(grid);
  if (model.footerNote) {
    const foot = document.createElement('div');
    foot.className = 'cc-version-footer';
    foot.textContent = model.footerNote;
    foot.style.marginTop = '8px';
    foot.style.textAlign = 'center';
    foot.style.fontSize = '10px';
    foot.style.letterSpacing = '0.04em';
    foot.style.color = 'rgba(214, 240, 232, 0.42)';
    foot.style.userSelect = 'none';
    sheet.appendChild(foot);
  }
  backdrop.appendChild(sheet);
  return backdrop;
}
