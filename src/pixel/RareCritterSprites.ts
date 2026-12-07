import { renderPixelGridToCanvas, type PixelGridAsset } from './ExtraSprites';

export const SHRIMP_GOLDBACK_A: PixelGridAsset = {
  width: 12,
  height: 7,
  rows: [
    '..a.........',
    '...gGGGGg...',
    '..rRYYYYRRr.',
    '.eRRRrrRRRRt',
    '..rRR..RRr..',
    '...l....l...',
    '............',
  ],
  legend: {
    a: '#ffbf6b',
    g: '#d99a1e',
    G: '#ffe066',
    Y: '#fff4a3',
    r: '#b51d32',
    R: '#e8384f',
    e: '#161414',
    t: '#f25769',
    l: '#941828',
  },
};

export const SHRIMP_GOLDBACK_B: PixelGridAsset = {
  width: 12,
  height: 7,
  rows: [
    '.a..........',
    '...gGGGGg...',
    '..rRYYYYRRr.',
    '.eRRRrrRRRRt',
    '..rRR..RRr..',
    '..l......l..',
    '............',
  ],
  legend: {
    a: '#ffbf6b',
    g: '#d99a1e',
    G: '#ffe066',
    Y: '#fff4a3',
    r: '#b51d32',
    R: '#e8384f',
    e: '#161414',
    t: '#f25769',
    l: '#941828',
  },
};

export const SHRIMP_SNOW_CRYSTAL: PixelGridAsset = {
  width: 12,
  height: 7,
  rows: [
    '..a.........',
    '...cWWWWc...',
    '..cWSSSSWWc.',
    '.eWWWccWWWWt',
    '..cWW..WWc..',
    '...l....l...',
    '............',
  ],
  legend: {
    a: '#d6ecfa',
    c: '#a8cbe0',
    W: '#f7fcff',
    S: '#ffffff',
    e: '#1c2630',
    t: '#d2eaf7',
    l: '#8db3cc',
  },
};

export const FROG_STARLIGHT_IDLE: PixelGridAsset = {
  width: 14,
  height: 10,
  rows: [
    '....bb..bb....',
    '...bEEbbEEb...',
    '..bB*BBBB*Bb..',
    '.bBBbBBBBbBBb.',
    '.bB*BCCCCB*Bb.',
    '..bBB*BB*BBb..',
    '..bBBBBBBBBb..',
    '.bBbBBBBBBbBb.',
    'bB..bBBBBb..Bb',
    '....b....b....',
  ],
  legend: {
    b: '#182b52',
    B: '#2a4d8f',
    C: '#4982cf',
    E: '#ffe88a',
    '*': '#8ef6ff',
  },
};

export const SNAIL_IVORY_GLIDE: PixelGridAsset = {
  width: 12,
  height: 8,
  rows: [
    '....iiii....',
    '...iIIIIi...',
    '..iIIssIIi..',
    '..iIsWWsIi..',
    '.a.iiIIii...',
    '..ffFFFFff..',
    '.fFFFFFFFFf.',
    '............',
  ],
  legend: {
    i: '#bfb5a1',
    I: '#f5efe1',
    s: '#dcd2be',
    W: '#ffffff',
    a: '#c9bfa8',
    f: '#b3a791',
    F: '#e0d6c3',
  },
};

export const MARIMO_PEARLING: PixelGridAsset = {
  width: 10,
  height: 8,
  rows: [
    '..o....o..',
    '..ggGGgg..',
    '.gGLLLLGg.',
    'gGGLLGGGGg',
    'gGGGGGGgGg',
    '.gGGggGGg.',
    '..gggggg..',
    '......o...',
  ],
  legend: {
    g: '#1c5733',
    G: '#2e824c',
    L: '#56b872',
    o: '#d6ffff',
  },
};

export const BABY_FROGLET: PixelGridAsset = {
  width: 10,
  height: 7,
  rows: [
    '..g..g....',
    '.gEggEg...',
    '.gGGGGg...',
    'gGGLLGGg..',
    '.gGGGGg...',
    'g..gg..g..',
    '..........',
  ],
  legend: {
    g: '#2e7d47',
    G: '#5cd47d',
    L: '#96f2aa',
    E: '#142419',
  },
};

const rareCritterCache = new WeakMap<PixelGridAsset, HTMLCanvasElement>();

export function renderRareCritterAsset(asset: PixelGridAsset): HTMLCanvasElement | null {
  const cached = rareCritterCache.get(asset);
  if (cached) return cached;

  const canvas = renderPixelGridToCanvas(asset);
  if (canvas) {
    rareCritterCache.set(asset, canvas);
  }
  return canvas;
}
