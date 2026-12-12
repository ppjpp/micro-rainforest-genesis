import { rle } from './spriteRle';
export interface PixelGridAsset {
  width: number;
  height: number;
  rows: string[];
  legend: Record<string, string>;
}

export type VariantPaletteId =
  | 'shrimp_goldback'
  | 'shrimp_snow'
  | 'frog_starlight'
  | 'snail_ivory'
  | 'rotala_crimson';

export const GLASS_FROG: PixelGridAsset = {
  width: 14,
  height: 10,
  rows: rle('.4gg..gg.4|.3gEEggEEg.3|..gG8g..|.gGGgG4gGGg.|.gGGpG4pGGg.|..gGGhhG4g..|..gGGhhG4g..|.gGgG6gGg.|gG..gG4g..Gg|.4g.4g.4'),
  legend: {
    g: '#4a8f63',
    G: '#89e89d',
    E: '#e6ffe0',
    p: '#1b3826',
    h: '#ff5d7d',
  },
};

export const TADPOLE_PAIR: PixelGridAsset = {
  width: 10,
  height: 6,
  rows: rle('..oo.6|.oBBo~3..|..oo.6|.6oo..|..~3oBBo.|.6oo..'),
  legend: {
    o: '#2e3824',
    B: '#586b43',
    '~': '#8ba170',
  },
};

export const OTOCINCLUS: PixelGridAsset = {
  width: 12,
  height: 6,
  rows: rle('.4d4.4|..ddD4dd..|.dEb6dd.|tdbS7d.|..ts6.3|.12'),
  legend: {
    d: '#4d4a44',
    D: '#7a7468',
    b: '#2c2924',
    E: '#141312',
    S: '#e2e8e4',
    s: '#b6c2bc',
    t: '#969288',
  },
};

export const AMANO_SHRIMP: PixelGridAsset = {
  width: 12,
  height: 7,
  rows: rle('..a.9|.3cC4c.3|..cCd4CCc.|.eC3ssC4t|..cCC..CCc..|.3l.4l.3|.12'),
  legend: {
    a: '#9fd4cb',
    c: '#74a89f',
    C: '#b7ebe1',
    d: '#4f6b64',
    s: '#dcfaf4',
    e: '#16211f',
    t: '#87bfb6',
    l: '#649189',
  },
};

export const PLANARIA_WORM: PixelGridAsset = {
  width: 7,
  height: 4,
  rows: rle('..ww.3|.weew..|..w4.|.4ww.'),
  legend: {
    w: '#f5f2eb',
    e: '#2d2b26',
  },
};

export const LEAF_LITTER: PixelGridAsset = {
  width: 14,
  height: 6,
  rows: rle('.3b3.8|..bO3b..d3..|.bO5bdL3d.|..b4dL5d.|.3d3L4d.3|.6d4.4'),
  legend: {
    b: '#5c4627',
    O: '#8a6b3b',
    d: '#423620',
    L: '#6e6b36',
  },
};

export const VAMPIRE_CRAB: PixelGridAsset = {
  width: 12,
  height: 8,
  rows: rle('..l.6l..|.lL.y..y.Ll.|..lP6p..|.pP8p.|k.pP6p.k|k..pP4p..k|.k..p..p..k.|.12'),
  legend: {
    p: '#2a1a3a',
    P: '#4d2e6b',
    y: '#ffd93d',
    L: '#c9a6f2',
    l: '#9b74cc',
    k: '#3c2552',
  },
};

export const VAMPIRE_CRAB_WAVE: PixelGridAsset = {
  width: 12,
  height: 8,
  rows: rle('.LL.6LL.|.lL.Y..Y.Ll.|..lP6p..|.pP8p.|k.pP6p.k|k..pP4p..k|.k..p..p..k.|.12'),
  legend: {
    p: '#2a1a3a',
    P: '#4d2e6b',
    Y: '#fff078',
    L: '#d9b8ff',
    l: '#9b74cc',
    k: '#3c2552',
  },
};

export const VAMPIRE_CRAB_STEP: PixelGridAsset = {
  width: 12,
  height: 8,
  rows: rle('..l.6l..|.lL.y..y.Ll.|..lP6p..|.pP8p.|k.pP6p..|.k.pP4p.k.|k.3p..p.3k|.12'),
  legend: {
    p: '#2a1a3a',
    P: '#4d2e6b',
    y: '#ffd93d',
    L: '#c9a6f2',
    l: '#9b74cc',
    k: '#3c2552',
  },
};

export const FIRE_NEWT_LAND: PixelGridAsset = {
  width: 16,
  height: 7,
  rows: rle('.4g3.9|..ggG4gg.6|.gEG7g4..|..goorro3G4gg|..l..l.3l.3l..|.16|.16'),
  legend: {
    g: '#1b3828',
    G: '#2d5c42',
    E: '#101412',
    o: '#f25c2a',
    r: '#c92e1a',
    l: '#224733',
  },
};

export const FIRE_NEWT_SWIM: PixelGridAsset = {
  width: 16,
  height: 7,
  rows: rle('.4g3.9|..ggG4gg.6|.gEG7gg.4|..goorrooG3gg..|.3l..l.5GGgg|.16|.16'),
  legend: {
    g: '#1b3828',
    G: '#2d5c42',
    E: '#101412',
    o: '#f25c2a',
    r: '#c92e1a',
    l: '#224733',
  },
};

export const FIRE_NEWT_SWIM_B: PixelGridAsset = {
  width: 16,
  height: 7,
  rows: rle('.4g3.9|..ggG4gg..GGgg|.gEG7ggGG..|..goorrooG3g.3|.3l..l.9|.16|.16'),
  legend: {
    g: '#1b3828',
    G: '#2d5c42',
    E: '#101412',
    o: '#f25c2a',
    r: '#c92e1a',
    l: '#224733',
  },
};

export const FIRE_NEWT_BASK: PixelGridAsset = {
  width: 16,
  height: 7,
  rows: rle('..g3.11|.gEGGgg.9|.gG7g3.4|..goor4oG4g.|..l..l..l..GGgg.|.16|.16'),
  legend: {
    g: '#1b3828',
    G: '#2d5c42',
    E: '#101412',
    o: '#ff7842',
    r: '#d93822',
    l: '#224733',
  },
};

export const STIPHODON_GOBY: PixelGridAsset = {
  width: 12,
  height: 6,
  rows: rle('.4f4.4|..ddD4dd..|.dEc6dd.|tdDS7d.|..bb.4bb..|.12'),
  legend: {
    f: '#42e8b4',
    d: '#3e4c4a',
    D: '#667a76',
    c: '#8ce0db',
    E: '#111716',
    S: '#d2e2de',
    b: '#586662',
    t: '#78918c',
  },
};

export const STIPHODON_GOBY_HOP: PixelGridAsset = {
  width: 12,
  height: 6,
  rows: rle('.3f6.3|..ddD4dd..|.dEc6dd.|tdDS7d.|.3bb..bb.3|.12'),
  legend: {
    f: '#5effcf',
    d: '#3e4c4a',
    D: '#667a76',
    c: '#a2f5f0',
    E: '#111716',
    S: '#e2f2ee',
    b: '#586662',
    t: '#78918c',
  },
};

export const VARIANT_PALETTES: Record<VariantPaletteId, Record<string, string>> = {
  shrimp_goldback: {
    C: '#ffd65c',
    c: '#c99322',
    s: '#fff2b2',
    d: '#9c6812',
  },
  shrimp_snow: {
    C: '#f7fbff',
    c: '#c4d8e8',
    s: '#ffffff',
    d: '#dceaf5',
  },
  frog_starlight: {
    G: '#7ef2ff',
    g: '#2a7f9e',
    E: '#fff49c',
    h: '#ff8be0',
  },
  snail_ivory: {
    s: '#fbf8f0',
    S: '#efe7d6',
    d: '#b8aa91',
  },
  rotala_crimson: {
    g: '#a81c38',
    G: '#ff4268',
    L: '#ff708c',
  },
};

export function applyVariantLegend(
  baseLegend: Record<string, string>,
  variantId: VariantPaletteId | string
): Record<string, string> {
  const next: Record<string, string> = {};
  const baseKeys = Object.keys(baseLegend);
  for (let i = 0; i < baseKeys.length; i++) {
    const key = baseKeys[i];
    next[key] = baseLegend[key];
  }

  const patch = (VARIANT_PALETTES as Record<string, Record<string, string>>)[variantId];
  if (!patch) return next;

  const patchKeys = Object.keys(patch);
  for (let i = 0; i < patchKeys.length; i++) {
    const key = patchKeys[i];
    if (next[key] !== undefined) {
      next[key] = patch[key];
    }
  }
  return next;
}

export function renderPixelGridToCanvas(
  asset: PixelGridAsset,
  overrideLegend?: Record<string, string>
): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }

  const canvas = document.createElement('canvas');
  canvas.width = asset.width;
  canvas.height = asset.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const legend = overrideLegend ?? asset.legend;
  for (let y = 0; y < asset.rows.length; y++) {
    const row = asset.rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row.charAt(x);
      if (ch === '.') continue;
      const color = legend[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}
