import { renderPixelGridToCanvas, type PixelGridAsset } from './ExtraSprites';

export const FERN_VINE_TIP_DEW: PixelGridAsset = {
  width: 10,
  height: 14,
  rows: [
    '....ss....',
    '...gsG....',
    '..gLGGgg..',
    '.gLLGGGg..',
    '...sG.....',
    '..gLGGgg..',
    '.gLLGGGg..',
    '...sG.....',
    '..gLGGg...',
    '...sG.....',
    '...dw.....',
    '..dWWd....',
    '..dCDd....',
    '...dd.....',
  ],
  legend: {
    s: '#245233',
    G: '#49a362',
    g: '#317044',
    L: '#7cd48c',
    d: '#76d8e0',
    w: '#c4ffff',
    W: '#e8ffff',
    C: '#9ef2f5',
    D: '#4ca6b5',
  },
};

export const ORCHID_BLOOM_DETAILED: PixelGridAsset = {
  width: 16,
  height: 16,
  rows: [
    '......pp........',
    '....ppPPpp......',
    '...pPPllPPp..bB.',
    '...pPlYMlPp.bBBb',
    '....ppMMpp...bb.',
    '..pp..ss..pp....',
    '.pPPp.sG.pPPp...',
    '.pPlp.sG.plPp...',
    '..pp..sG..pp....',
    '.....gLGg.......',
    '....gLGGGg......',
    '....gGGGGg......',
    '.....gGGg.......',
    '.....sGGs.......',
    '......ss........',
    '................',
  ],
  legend: {
    p: '#b362a3',
    P: '#e8a2dc',
    l: '#f7d4f2',
    M: '#99287b',
    Y: '#ffe07d',
    b: '#699650',
    B: '#d998cc',
    s: '#34663c',
    g: '#47874e',
    G: '#6eb569',
    L: '#96d98c',
  },
};

export const BROMELIAD_CUP_LUX: PixelGridAsset = {
  width: 18,
  height: 12,
  rows: [
    '......rr..rr......',
    '....rrRRrrRRrr....',
    '..ggRRcWWWWcRRgg..',
    '.gGGRRcCCCCcRRGGg.',
    'gGLGRRRRRRRRRRGLGg',
    'gGGGgRRrRRrRRgGGGg',
    '.gGGGggGGGGggGGGg.',
    '..ggGGLGGGGLGGgg..',
    '....ggGGGGGGgg....',
    '......gggggg......',
    '..................',
    '..................',
  ],
  legend: {
    r: '#9c192b',
    R: '#e33b52',
    c: '#5ac4cf',
    C: '#88e8f2',
    W: '#d6ffff',
    g: '#1f4d2f',
    G: '#3b8550',
    L: '#62b372',
  },
};

export const MONSTERA_LEAF_FENESTRATED: PixelGridAsset = {
  width: 16,
  height: 14,
  rows: [
    '.....gggggg.....',
    '...ggGGGGGGgg...',
    '..gGGGLLLLGGGg..',
    '.gGG..GGGG..GGg.',
    '.gGGG.GmmG.GGGg.',
    '.gGG..GmmG..GGg.',
    '.gGGGGmMMmGGGGg.',
    '..gGG.GmmG.GGg..',
    '..gGGGGmmGGGGg..',
    '...gGGGmmGGGg...',
    '....ggGmmGgg....',
    '......gmmg......',
    '.......mm.......',
    '.......mm.......',
  ],
  legend: {
    g: '#1a452b',
    G: '#2e7548',
    L: '#58ad6d',
    m: '#235937',
    M: '#72c985',
  },
};

export const GLOW_SHROOM_CLUSTER: PixelGridAsset = {
  width: 12,
  height: 10,
  rows: [
    '...bbbb.....',
    '..bCCCCb....',
    '.bCCWWCCb...',
    '..bbccbb.bb.',
    '....ss..bCCb',
    '....ss..bccb',
    '...sSSs..ss.',
    '...sSSs..ss.',
    '..mmSSmm.mm.',
    '............',
  ],
  legend: {
    b: '#226b82',
    c: '#46b4c9',
    C: '#78e6f5',
    W: '#d4ffff',
    s: '#6d949c',
    S: '#a6cdd4',
    m: '#2b4f3a',
  },
};

export const GLOW_SHROOM_PULSE: PixelGridAsset = {
  width: 12,
  height: 10,
  rows: [
    '...bbbb.....',
    '..bWWWWb....',
    '.bWCCCCWb...',
    '..bbCCbb.bb.',
    '....ss..bWWb',
    '....ss..bCCb',
    '...sSSs..ss.',
    '...sSSs..ss.',
    '..mmSSmm.mm.',
    '............',
  ],
  legend: {
    b: '#3296b5',
    c: '#6ee2f7',
    C: '#a6f6ff',
    W: '#e8ffff',
    s: '#86b5bf',
    S: '#c4edf5',
    m: '#356649',
  },
};

const floraCanvasCache = new WeakMap<PixelGridAsset, HTMLCanvasElement>();

export function renderFloraAsset(
  asset: PixelGridAsset,
  overrideLegend?: Record<string, string>
): HTMLCanvasElement | null {
  if (!overrideLegend) {
    const cached = floraCanvasCache.get(asset);
    if (cached) return cached;
  }

  const canvas = renderPixelGridToCanvas(asset, overrideLegend);
  if (canvas && !overrideLegend) {
    floraCanvasCache.set(asset, canvas);
  }
  return canvas;
}
