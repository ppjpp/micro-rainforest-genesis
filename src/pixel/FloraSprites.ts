import { rle } from './spriteRle';
import { renderPixelGridToCanvas, type PixelGridAsset } from './ExtraSprites';

export const FERN_VINE_TIP_DEW: PixelGridAsset = {
  width: 12,
  height: 16,
  rows: rle('.5ss.5|.4gsGg.4|..ggLLGGgg..|.gL3G4gg.|..ggGsGGgg..|.4gsGg.4|..ggLLGGgg..|.gL3G4gg.|..ggGsGGg.3|.4gsG.5|.3gLLGg.4|.4gsG.5|.4dwd.5|.3dWWCd.4|.3dCCDd.4|.4d3.5'),
  legend: {
    s: '#1b3f27',
    G: '#49a362',
    g: '#2b633c',
    L: '#88e296',
    d: '#64c6d4',
    w: '#d4ffff',
    W: '#e8ffff',
    C: '#9ef2f5',
    D: '#3e8fa1',
  },
};

export const ORCHID_BLOOM_DETAILED: PixelGridAsset = {
  width: 22,
  height: 22,
  rows: rle('.8p4.10|.6ppPllPpp.8|.5pPPl3PPpp.3bb..|.4pPllYMYllPp..bBBb.|.4pPPlM3llPp.bBllBb|.5ppPM3pp.4bBBb.|..p3.3pss..p3..bb..|.pPllp..sGs.pPllp.5|pPlYMlp.sGs.pPlYMp.4|pPPllPp.sGs.pPPllp.4|.ppPPp..sGs..ppPp.5|.3pp.3sGs.3pp.6|.7gsGsg.10|.5ggLLG3gg.8|.4gLLG6gg.7|.4gLG5gGGg.7|.5gG4gGGg.8|.6gGGgGGg.9|.7sG3s.10|.6rrsGsrr.9|.5r..sGs..r.8|.8ss.12'),
  legend: {
    p: '#9e4c8f',
    P: '#e69cd9',
    l: '#fae0f6',
    M: '#8a1e6d',
    Y: '#ffe47a',
    b: '#5c8a47',
    B: '#db94cf',
    s: '#234c2b',
    g: '#3a7542',
    G: '#62ad61',
    L: '#98e08e',
    r: '#b8c4a8',
  },
};

export const BROMELIAD_CUP_LUX: PixelGridAsset = {
  width: 24,
  height: 16,
  rows: rle('.8r3..r3.8|.6rrRRr4RRrr.6|.4rrRRlRRccRRlRRrr.4|..ggR3ccW6ccR3gg..|.gGGR3cCWC4WCcR3Ggg.|gGLGGR3C8R3GGLGg|gG3gR14gG3g|gGGggRRrRRrRRrRRrRRggGGg|.gG3ggGGggGGggGGggG3g.|..gGGLG12LGGg..|.3ggG14gg.3|.4ggGGLG7LGgg.4|.6g3G6g3.6|.8g8.8|.9s6.9|.24'),
  legend: {
    r: '#8a1324',
    R: '#e33b52',
    l: '#ff7a8d',
    c: '#4ab8c7',
    C: '#88e8f2',
    W: '#e2ffff',
    s: '#143320',
    g: '#1f4d2f',
    G: '#3b8550',
    L: '#6ec47d',
  },
};

export const MONSTERA_LEAF_FENESTRATED: PixelGridAsset = {
  width: 22,
  height: 18,
  rows: rle('.7g8.7|.5ggG8gg.5|.3ggG3L6G3gg.3|..gG3LLG6LLG3g..|.gG3.3GGmmGG.3G3g.|.gG4..GGmmGG..G4g.|.gG3.3GGMMGG.3G3g.|.gG8MMG8g.|.gGG.3G3MMG3.3GGg.|..gG3.G3MMG3.G3g..|..gG7mmG7g..|.3gGG..GGmmGG..GGg.3|.3gG6mmG6g.3|.4gG4gmmgG4g.4|.5ggGGgmmgGGgg.5|.7g3mmg3.7|.10mm.10|.10mm.10'),
  legend: {
    g: '#163b24',
    G: '#2c7246',
    L: '#5eba74',
    m: '#1f5232',
    M: '#80db92',
  },
};

export const GLOW_SHROOM_CLUSTER: PixelGridAsset = {
  width: 16,
  height: 14,
  rows: rle('.4b6.6|..bbC6bb.4|.bCCWWCCWWCCb.3|.bC10b.3|..bbggCCggbb.bb.|.5s4.3bCCb|.5sSSs..bCWWb|.5sSSs.3bggb|..bb.sSSs.4ss.|.bCCbsSSs.4ss.|.bggbsSSs.3sSSs|..ss.sSSs.3sSSs|.mmSSmSSmm.mmSSm|.16'),
  legend: {
    b: '#1d5d73',
    g: '#389cb5',
    C: '#78e6f5',
    W: '#d8ffff',
    s: '#5c838c',
    S: '#a6cdd4',
    m: '#234532',
  },
};

export const GLOW_SHROOM_PULSE: PixelGridAsset = {
  width: 16,
  height: 14,
  rows: rle('.4b6.6|..bbW6bb.4|.bWWCCWWCCWWb.3|.bW10b.3|..bbCCWWCCbb.bb.|.5s4.3bWWb|.5sSSs..bWCCb|.5sSSs.3bCCb|..bb.sSSs.4ss.|.bWWbsSSs.4ss.|.bCCbsSSs.3sSSs|..ss.sSSs.3sSSs|.mmSSmSSmm.mmSSm|.16'),
  legend: {
    b: '#2c8ead',
    C: '#9ef4ff',
    W: '#ecffff',
    s: '#7aaab5',
    S: '#c8f0f7',
    m: '#2e5c42',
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
