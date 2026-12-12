import { rle } from './spriteRle';
import { renderPixelGridToCanvas, type PixelGridAsset } from './ExtraSprites';

export const SHRIMP_GOLDBACK_A: PixelGridAsset = {
  width: 12,
  height: 7,
  rows: rle('..a.9|.3gG4g.3|..rRY4RRr.|.eR3rrR4t|..rRR..RRr..|.3l.4l.3|.12'),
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
  rows: rle('.a.10|.3gG4g.3|..rRY4RRr.|.eR3rrR4t|..rRR..RRr..|..l.6l..|.12'),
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
  rows: rle('..a.9|.3cW4c.3|..cWS4WWc.|.eW3ccW4t|..cWW..WWc..|.3l.4l.3|.12'),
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
  rows: rle('.4bb..bb.4|.3bEEbbEEb.3|..bB*B4*Bb..|.bBBbB4bBBb.|.bB*BC4B*Bb.|..bBB*BB*BBb..|..bB8b..|.bBbB6bBb.|bB..bB4b..Bb|.4b.4b.4'),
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
  rows: rle('.4i4.4|.3iI4i.3|..iIIssIIi..|..iIsWWsIi..|.a.iiIIii.3|..ffF4ff..|.fF8f.|.12'),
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
  rows: rle('..o.4o..|..ggGGgg..|.gGL4Gg.|gGGLLG4g|gG6gGg|.gGGggGGg.|..g6..|.6o.3'),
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
  rows: rle('..g..g.4|.gEggEg.3|.gG4g.3|gGGLLGGg..|.gG4g.3|g..gg..g..|.10'),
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
