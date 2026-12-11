export const WONDER_IDS: readonly string[] = [
  'W01',
  'W02',
  'W03',
  'W04',
  'W05',
  'W06',
  'W07',
  'W08',
  'W09',
  'W10',
  'W11',
  'W12',
  'W13',
  'W14',
  'W15',
  'W16',
  'W17',
  'W18',
];

export const SPECIES_BADGE_IDS: readonly string[] = [
  'cobalt_dart',
  'golden_dart',
  'tetra',
  'cherry_shrimp',
  'mystery_snail',
  'rubber_isopod',
  'vampire_crab',
  'fire_newt',
  'stiphodon_goby',
  'glow_limpet',
  'glass_frog',
  'morpho',
  'treefrog',
];

const WONDER_PATHS: Record<string, string> = {
  W01: '<path d="M12 4l2.2 4.8L19 11l-4.8 2.2L12 18l-2.2-4.8L5 11l4.8-2.2L12 4z" stroke="#6ef5d5"/>',
  W02: '<circle cx="12" cy="12" r="7" stroke="#f5cf5b"/><path d="M9 12l2 2 4-4" stroke="#6ef5d5"/>',
  W03: '<path d="M6 16c2-5 10-5 12 0" stroke="#78cf88"/><circle cx="12" cy="9" r="3" stroke="#d8c28a"/>',
  W04: '<path d="M4 15c4-3 12-3 16 0" stroke="#78e6f5"/><path d="M7 10c3-2 7-2 10 0" stroke="#6ef5d5"/>',
  W05: '<path d="M12 5v14M7 9c2.5 0 5 2 5 4M17 11c-2.5 0-5 2-5 4" stroke="#72c985"/>',
  W06: '<circle cx="9" cy="13" r="4" stroke="#f25c2a"/><circle cx="16" cy="11" r="3" stroke="#ffd93d"/>',
  W07: '<path d="M5 17l5-9 4 5 5-6" stroke="#6ef5d5"/><circle cx="19" cy="7" r="2" stroke="#ffd93d"/>',
  W08: '<path d="M4 16a8 8 0 0 1 16 0" stroke="#ff78a8"/><path d="M7 16a5 5 0 0 1 10 0" stroke="#6ef5d5"/>',
  W09: '<path d="M12 4c-3 4-5 7-5 10a5 5 0 0 0 10 0c0-3-2-6-5-10z" stroke="#88e8f2"/>',
  W10: '<path d="M6 14c0-4 3-7 6-7s6 3 6 7" stroke="#78e6f5"/><line x1="12" y1="14" x2="12" y2="19" stroke="#a6cdd4"/>',
  W11: '<path d="M4 12c3-4 6 4 8 0s5 4 8 0" stroke="#6ef5d5"/>',
  W12: '<path d="M12 4l6 4v5c0 4-3 6-6 7-3-1-6-3-6-7V8l6-4z" stroke="#89e89d"/>',
  W13: '<path d="M5 10c3-4 7-4 7 2 0-6 4-6 7-2-1 5-5 6-7 3-2 3-6 2-7-3z" stroke="#7ef2ff"/>',
  W14: '<circle cx="12" cy="12" r="5" stroke="#ff7842"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3" stroke="#ffd93d"/>',
  W15: '<path d="M6 17c1-6 4-9 6-9s5 3 6 9" stroke="#e8a2dc"/><circle cx="12" cy="11" r="2" stroke="#ffd93d"/>',
  W16: '<path d="M16 14A6 6 0 0 1 9 6a6 6 0 1 0 7 8z" stroke="#c9a6f2"/>',
  W17: '<rect x="5" y="7" width="14" height="10" rx="3" stroke="#88e8f2"/><path d="M8 14l3-3 2 2 3-3" stroke="#6ef5d5"/>',
  W18: '<path d="M12 3l2.4 5 5.6.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.6-.8L12 3z" stroke="#ffd65c"/>',
};

const SPECIES_PATHS: Record<string, string> = {
  cobalt_dart:
    '<ellipse cx="12" cy="13" rx="6" ry="4.5" stroke="#58b8ff"/><circle cx="9.5" cy="9.5" r="1.5" stroke="#d8f4ff"/><circle cx="14.5" cy="9.5" r="1.5" stroke="#d8f4ff"/>',
  golden_dart:
    '<ellipse cx="12" cy="13" rx="6" ry="4.5" stroke="#ffd93d"/><circle cx="9.5" cy="9.5" r="1.5" stroke="#fff6b0"/><circle cx="14.5" cy="9.5" r="1.5" stroke="#fff6b0"/>',
  tetra:
    '<path d="M5 12c3-4 8-4 11 0-3 4-8 4-11 0z" stroke="#5ce8ff"/><path d="M16 12l3-2.5v5L16 12z" stroke="#ff5c7a"/>',
  cherry_shrimp:
    '<path d="M6 14c2-5 8-5 11-1l2 2" stroke="#ff5268"/><path d="M8 15v2M11 15v2M14 15v2" stroke="#ff9aa6"/>',
  mystery_snail:
    '<circle cx="13" cy="12" r="5" stroke="#f0c45c"/><path d="M13 12a2 2 0 1 1-2-2" stroke="#ffe599"/><path d="M5 17h13" stroke="#d9c89e"/>',
  rubber_isopod:
    '<path d="M5 15a7 5 0 0 1 14 0H5z" stroke="#ffd93d"/><circle cx="8" cy="13" r="1" stroke="#3c3a32"/>',
  vampire_crab:
    '<ellipse cx="12" cy="13" rx="5.5" ry="4" stroke="#c9a6f2"/><circle cx="9.5" cy="9" r="1.3" stroke="#ffd93d"/><circle cx="14.5" cy="9" r="1.3" stroke="#ffd93d"/><path d="M6 10l-2-3M18 10l2-3" stroke="#9b74cc"/>',
  fire_newt:
    '<path d="M4 13c3-3 7-3 10 0s4 2 6 0" stroke="#4ca664"/><path d="M7 14h5" stroke="#f25c2a"/>',
  stiphodon_goby:
    '<path d="M5 13c3-3.5 8-3.5 12 0-4 2.5-9 2.5-12 0z" stroke="#8ce0db"/><path d="M9 9.5l3-2 2 2" stroke="#42e8b4"/>',
  glow_limpet:
    '<path d="M5 15c1-5.5 13-5.5 14 0H5z" stroke="#6effb8"/><path d="M8 15c1.5-2.8 6.5-2.8 8 0" stroke="#b8ffe0"/><circle cx="12" cy="11" r="1" stroke="#6effb8"/>',
  glass_frog:
    '<ellipse cx="12" cy="13" rx="6" ry="4.5" stroke="#89e89d"/><circle cx="12" cy="13.5" r="1.4" stroke="#ff5d7d"/>',
  morpho:
    '<path d="M5 10c3-4 7-3 7 2 0-5 4-6 7-2-1 5-5 6-7 3-2 3-6 2-7-3z" stroke="#7ef2ff"/>',
  treefrog:
    '<ellipse cx="12" cy="13" rx="6" ry="4.5" stroke="#72c985"/><circle cx="9.5" cy="9.5" r="1.5" stroke="#ff5268"/><circle cx="14.5" cy="9.5" r="1.5" stroke="#ff5268"/>',
};

export function getWonderBadgeSvg(wonderId: string, size = 20): string {
  const safeSize = Number.isFinite(size) && size > 0 ? Math.round(size) : 20;
  const body =
    WONDER_PATHS[wonderId] ??
    '<circle cx="12" cy="12" r="7" stroke="#6ef5d5"/><circle cx="12" cy="12" r="2" stroke="#ffd93d"/>';
  return (
    `<svg class="museum-badge-svg" width="${safeSize}" height="${safeSize}" viewBox="0 0 24 24" ` +
    `fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ` +
    `aria-hidden="true">${body}</svg>`
  );
}

export function getSpeciesEmblemSvg(speciesId: string, size = 24): string {
  const safeSize = Number.isFinite(size) && size > 0 ? Math.round(size) : 24;
  const body =
    SPECIES_PATHS[speciesId] ??
    '<circle cx="12" cy="12" r="6" stroke="#89e89d"/>';
  return (
    `<svg class="species-emblem-svg" width="${safeSize}" height="${safeSize}" viewBox="0 0 24 24" ` +
    `fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ` +
    `aria-hidden="true">${body}</svg>`
  );
}

export function createMuseumBadgeElement(
  svg: string,
  className = 'museum-badge-wrap'
): HTMLElement | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const el = document.createElement('span');
  el.className = className;
  el.innerHTML = svg;
  return el;
}
