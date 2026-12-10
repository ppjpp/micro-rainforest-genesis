export type IosIconName =
  | 'mute'
  | 'unmute'
  | 'lens'
  | 'camera'
  | 'control_center'
  | 'archive'
  | 'sliders'
  | 'sun'
  | 'sunset'
  | 'moon'
  | 'auto_light'
  | 'audio'
  | 'observe'
  | 'feed'
  | 'prune'
  | 'plant'
  | 'care'
  | 'museum'
  | 'shield'
  | 'drop'
  | 'sparkles'
  | 'view'
  | 'close'
  | 'chevron_left'
  | 'chevron_right';

const ICON_PATHS: Record<IosIconName, string> = {
  mute: '<path d="M11 5L6 9H3v6h3l5 4V5z"/><line x1="21" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="21" y2="15"/>',
  unmute:
    '<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/>',
  lens: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/>',
  camera:
    '<path d="M4 8h3l2-3h6l2 3h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/><circle cx="12" cy="13.5" r="3.5"/>',
  control_center:
    '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
  archive:
    '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><line x1="10" y1="12" x2="14" y2="12"/>',
  sliders:
    '<line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="10" cy="18" r="2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><line x1="12" y1="2.5" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="21.5"/><line x1="2.5" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="21.5" y2="12"/><line x1="5.3" y1="5.3" x2="7.1" y2="7.1"/><line x1="16.9" y1="16.9" x2="18.7" y2="18.7"/><line x1="18.7" y1="5.3" x2="16.9" y2="7.1"/><line x1="7.1" y1="16.9" x2="5.3" y2="18.7"/>',
  sunset:
    '<path d="M17 17a5 5 0 0 0-10 0"/><line x1="12" y1="4" x2="12" y2="8"/><line x1="5.5" y1="10.5" x2="7.5" y2="12.5"/><line x1="18.5" y1="10.5" x2="16.5" y2="12.5"/><line x1="3" y1="17" x2="21" y2="17"/><line x1="6" y1="20" x2="18" y2="20"/>',
  moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/><line x1="17.5" y1="5" x2="17.5" y2="8"/><line x1="16" y1="6.5" x2="19" y2="6.5"/>',
  auto_light:
    '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/><path d="M18.5 4.5l1.5 1.5-1.5 1.5"/>',
  audio:
    '<line x1="5" y1="10" x2="5" y2="14"/><line x1="9" y1="6" x2="9" y2="18"/><line x1="13" y1="4" x2="13" y2="20"/><line x1="17" y1="8" x2="17" y2="16"/><line x1="21" y1="11" x2="21" y2="13"/>',
  observe:
    '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.7"/>',
  feed: '<path d="M12 4c-3.5 0-6 2.7-6 6.2 0 4.2 6 9.8 6 9.8s6-5.6 6-9.8C18 6.7 15.5 4 12 4z"/><circle cx="10.5" cy="9.5" r="1"/><circle cx="13.5" cy="11.5" r="1"/>',
  prune:
    '<circle cx="6.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/><line x1="8.3" y1="15.7" x2="18" y2="4"/><line x1="15.7" y1="15.7" x2="6" y2="4"/>',
  plant:
    '<path d="M12 20V10"/><path d="M12 13c-4 0-7-2.5-7-6 3.5 0 7 2.2 7 6z"/><path d="M12 11c4 0 7-2.5 7-6-3.5 0-7 2.2-7 6z"/><line x1="8" y1="20" x2="16" y2="20"/>',
  care: '<path d="M12 20s-7-4.4-7-9.6A4.2 4.2 0 0 1 12 7.5a4.2 4.2 0 0 1 7 2.9C19 15.6 12 20 12 20z"/>',
  museum:
    '<path d="M3 9l9-5 9 5H3z"/><line x1="6" y1="10" x2="6" y2="17"/><line x1="10" y1="10" x2="10" y2="17"/><line x1="14" y1="10" x2="14" y2="17"/><line x1="18" y1="10" x2="18" y2="17"/><line x1="3" y1="20" x2="21" y2="20"/>',
  shield: '<path d="M12 3l7 3v5.5c0 4.6-3 8.3-7 9.5-4-1.2-7-4.9-7-9.5V6l7-3z"/>',
  drop: '<path d="M12 3.5C12 3.5 6 10.2 6 14.5a6 6 0 0 0 12 0C18 10.2 12 3.5 12 3.5z"/><path d="M9.5 15.2a2.5 2.5 0 0 0 2.5 2.3"/>',
  sparkles:
    '<path d="M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7L12 3z"/><line x1="19" y1="16" x2="19" y2="20"/><line x1="17" y1="18" x2="21" y2="18"/>',
  view: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M8 15l3-3 2.5 2.5L16 12l3 3"/>',
  close: '<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>',
  chevron_left: '<polyline points="15 6 9 12 15 18"/>',
  chevron_right: '<polyline points="9 6 15 12 9 18"/>',
};

export const IOS_ICON_NAMES: readonly IosIconName[] = [
  'mute',
  'unmute',
  'lens',
  'camera',
  'control_center',
  'archive',
  'sliders',
  'sun',
  'sunset',
  'moon',
  'auto_light',
  'audio',
  'observe',
  'feed',
  'prune',
  'plant',
  'care',
  'museum',
  'shield',
  'drop',
  'sparkles',
  'view',
  'close',
  'chevron_left',
  'chevron_right',
];

export function renderIosIconSvg(
  name: IosIconName,
  size = 18,
  extraClass = ''
): string {
  const safeSize = Number.isFinite(size) && size > 0 ? Math.round(size) : 18;
  const body = ICON_PATHS[name] ?? ICON_PATHS.sparkles;
  const cls = extraClass ? `ios-icon ${extraClass}` : 'ios-icon';
  return (
    `<svg class="${cls}" width="${safeSize}" height="${safeSize}" viewBox="0 0 24 24" ` +
    `fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" ` +
    `stroke-linejoin="round" aria-hidden="true">${body}</svg>`
  );
}

export function createIosIconElement(
  name: IosIconName,
  size = 18,
  extraClass = ''
): HTMLElement | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const wrap = document.createElement('span');
  wrap.className = 'ios-icon-wrap';
  wrap.innerHTML = renderIosIconSvg(name, size, extraClass);
  return wrap;
}
