import { renderPixelGridToCanvas, type PixelGridAsset } from './ExtraSprites';

// ============================================================================
// High-Definition Hi-Bit Fauna Sprites (1px dark outline + vivid highlights)
// Base orientation: facing LEFT (unless symmetric front/top silhouette)
// ============================================================================

export const HID_SNAIL_GLIDE_A: PixelGridAsset = {
  width: 15,
  height: 11,
  rows: [
    '......ooooo....',
    '.....oHBBbbo...',
    '....oHBboBBbo..',
    '....oBBbOBBbo..',
    '.a..oBBboBBbo..',
    '..a..obBBBBbo..',
    'a..o..oooooo...',
    '.a.oFffFFffFo..',
    '..oFFFFFFFFFFo.',
    '..oeeeeeeeeeeo.',
    '...oooooooooo..',
  ],
  legend: {
    o: '#1c1412',
    O: '#6e3b0e',
    b: '#b86c1b',
    B: '#f5be42',
    H: '#fff6bf',
    a: '#ffe299',
    f: '#d9bc82',
    F: '#f2dfb3',
    e: '#c2a46d',
  },
};

export const HID_SNAIL_GLIDE_B: PixelGridAsset = {
  width: 15,
  height: 11,
  rows: [
    '......ooooo....',
    '.....oHBBbbo...',
    '....oHBboBBbo..',
    'a...oBBbOBBbo..',
    '.a..oBBboBBbo..',
    '..a..obBBBBbo..',
    '..ao..oooooo...',
    '.a.oFffFFffFo..',
    '..oFFFFFFFFFFo.',
    '..oeeeeeeeeeeo.',
    '...oooooooooo..',
  ],
  legend: HID_SNAIL_GLIDE_A.legend,
};

export const HID_SNAIL_IVORY_A: PixelGridAsset = {
  width: 15,
  height: 11,
  rows: HID_SNAIL_GLIDE_A.rows,
  legend: {
    o: '#1c1412',
    O: '#8f8470',
    b: '#cfc5b2',
    B: '#f5efe1',
    H: '#ffffff',
    a: '#f0e6d2',
    f: '#c7bca8',
    F: '#ebe3d3',
    e: '#b3a792',
  },
};

export const HID_SHRIMP_WALK_A: PixelGridAsset = {
  width: 16,
  height: 9,
  rows: [
    'a...............',
    '.aa...oooooo....',
    '..a..oHBBBBbo...',
    '...ooBRRrrRBbo..',
    '..oEBRRRRRRRbbo.',
    '.aa.oRRRRrrrBtt.',
    '.....oR..R..Roo.',
    '....o.l..l..l...',
    '................',
  ],
  legend: {
    o: '#1c1412',
    a: '#ffd6d9',
    E: '#121d24',
    H: '#fff0f2',
    B: '#ff6e7a',
    R: '#e8253c',
    r: '#a61428',
    b: '#c71c33',
    t: '#ff8f99',
    l: '#d94858',
  },
};

export const HID_SHRIMP_WALK_B: PixelGridAsset = {
  width: 16,
  height: 9,
  rows: [
    '.a..............',
    '..a...oooooo....',
    '..aa.oHBBBBbo...',
    '...ooBRRrrRBbo..',
    '..oEBRRRRRRRbbo.',
    '.a..oRRRRrrrBtt.',
    '.....oR..R..Roo.',
    '.....l..l..l....',
    '................',
  ],
  legend: HID_SHRIMP_WALK_A.legend,
};

export const HID_SHRIMP_GOLDBACK_A: PixelGridAsset = {
  width: 16,
  height: 9,
  rows: HID_SHRIMP_WALK_A.rows,
  legend: {
    o: '#1c1412',
    a: '#ffe89e',
    E: '#121d24',
    H: '#fffbe0',
    B: '#ffd94a',
    R: '#e03546',
    r: '#9e1929',
    b: '#d49a1e',
    t: '#ffcf5c',
    l: '#c48621',
  },
};

export const HID_SHRIMP_SNOW_A: PixelGridAsset = {
  width: 16,
  height: 9,
  rows: HID_SHRIMP_WALK_A.rows,
  legend: {
    o: '#121d24',
    a: '#e8f7ff',
    E: '#121d24',
    H: '#ffffff',
    B: '#f2fbff',
    R: '#cce8f7',
    r: '#8ebad4',
    b: '#b5d8ed',
    t: '#e3f4ff',
    l: '#9ac2db',
  },
};

export const HID_TETRA_SWIM_A: PixelGridAsset = {
  width: 18,
  height: 11,
  rows: [
    '.......ff.........',
    '......fFFf........',
    '....oofFFfo....ff.',
    '..ooHddCCCdoo.fFFf',
    '.oEWCCCCCCCCoofFF.',
    'oSSSCCCRRRRRRoFF..',
    '.ooSSfSRRRRRRofFF.',
    '...ooFFrrrrroofFFf',
    '.....ff..ff....ff.',
    '.........ff.......',
    '..................',
  ],
  legend: {
    o: '#121d24',
    H: '#d9ffff',
    d: '#2c5b6e',
    C: '#42f5ff',
    E: '#091017',
    W: '#ffffff',
    S: '#e6f5ff',
    R: '#ff3d5a',
    r: '#c92242',
    f: '#8fd8eb',
    F: '#dcfaff',
  },
};

export const HID_TETRA_SWIM_B: PixelGridAsset = {
  width: 18,
  height: 11,
  rows: [
    '........ff........',
    '.......fFFf.......',
    '....oofFFfo.......',
    '..ooHddCCCdoo..ff.',
    '.oEWCCCCCCCCoofFFf',
    'oSSSCCCRRRRRRoFFf.',
    '.ooSfSSRRRRRRofFFf',
    '...ooFfrrrrroo.ff.',
    '......f..ff.......',
    '..........f.......',
    '..................',
  ],
  legend: HID_TETRA_SWIM_A.legend,
};

export const HID_OTO_SWIM: PixelGridAsset = {
  width: 16,
  height: 7,
  rows: [
    '.....ooooo......',
    '...ooGDDDgoo..o.',
    '..oEWDDDDDDDooo.',
    '.oSSbbbbbbbbSbo.',
    '..ooSSSSSSSSooo.',
    '....oooooooo..o.',
    '................',
  ],
  legend: {
    o: '#121d24',
    G: '#c2baaa',
    D: '#8a8272',
    g: '#635d52',
    E: '#0c0f12',
    W: '#ffffff',
    b: '#2b2824',
    S: '#f0f5f2',
  },
};

export const HID_AMANO_WALK: PixelGridAsset = {
  width: 16,
  height: 9,
  rows: [
    'a...............',
    '.aa...oooooo....',
    '..a..oHCCCCco...',
    '...ooCddCCddCco.',
    '..oECCCCCCCCcco.',
    '.aa.oCCCCcccCtt.',
    '.....oC..C..Coo.',
    '....o.l..l..l...',
    '................',
  ],
  legend: {
    o: '#121d24',
    a: '#d2faf5',
    E: '#121d24',
    H: '#ffffff',
    C: '#a8ebe0',
    c: '#6eb5aa',
    d: '#4b7871',
    t: '#c2f5ed',
    l: '#639e95',
  },
};

export const HID_CRAB_IDLE: PixelGridAsset = {
  width: 16,
  height: 10,
  rows: [
    '..oo........oo..',
    '.oCCo..oo..oCCo.',
    '.oCco.oYYo.ocCo.',
    '..oo.oPPPPo.oo..',
    '..oooPPHPPPooo..',
    '.oKoPPPPPPPPoKo.',
    'oK..oPPPPPPo..Ko',
    'oK...oPPPPo...Ko',
    '.o....oooo....o.',
    '................',
  ],
  legend: {
    o: '#1c1412',
    C: '#d94898',
    c: '#992266',
    Y: '#ffe44d',
    P: '#5a2d82',
    H: '#9b66cc',
    K: '#3e1e5c',
  },
};

export const HID_CRAB_WAVE: PixelGridAsset = {
  width: 16,
  height: 10,
  rows: [
    '.oCCo......oCCo.',
    '.oCHo..oo..oHCo.',
    '..oco.oYYo.oco..',
    '..oo.oPPPPo.oo..',
    '..oooPPHPPPooo..',
    '.oKoPPPPPPPPoKo.',
    'oK..oPPPPPPo..Ko',
    'oK...oPPPPo...Ko',
    '.o....oooo....o.',
    '................',
  ],
  legend: HID_CRAB_IDLE.legend,
};

export const HID_NEWT_LAND: PixelGridAsset = {
  width: 20,
  height: 9,
  rows: [
    '....ooooo...........',
    '..ooDDDDDoo.........',
    '.oEWDDDDDDDoooo.....',
    '.oDDRRrrRRDDDDDooo..',
    '..ooRRRRRRDDDDDDDDoo',
    '...oLooLooLoooLooooo',
    '...oo..oo.oo..oo....',
    '....................',
    '....................',
  ],
  legend: {
    o: '#121d24',
    D: '#2a3d36',
    E: '#090d0c',
    W: '#ffe875',
    R: '#ff4824',
    r: '#cc2914',
    L: '#21302b',
  },
};

export const HID_NEWT_SWIM: PixelGridAsset = {
  width: 20,
  height: 9,
  rows: [
    '....ooooo...........',
    '..ooDDDDDoo.....oo..',
    '.oEWDDDDDDDooo.oDDo.',
    '.oDDRRrrRRDDDDDDDo..',
    '..ooRRRRRRDDDDDoo...',
    '....ooLooLooooo.....',
    '......oo.oo.........',
    '....................',
    '....................',
  ],
  legend: HID_NEWT_LAND.legend,
};

export const HID_GOBY_REST: PixelGridAsset = {
  width: 16,
  height: 8,
  rows: [
    '.....oooooo.....',
    '....oFGGGGFo....',
    '..ooDDDDDDDDoo..',
    '.oEWDDCCCCDDDoo.',
    '.oSSSSCCCCSSSDto',
    '..ooPPooooPPooo.',
    '....oo....oo....',
    '................',
  ],
  legend: {
    o: '#121d24',
    F: '#42f5cc',
    G: '#ffe45c',
    D: '#4c6361',
    E: '#0c1212',
    W: '#ffffff',
    C: '#6ef5e8',
    S: '#dcebe8',
    P: '#7ba6a0',
    t: '#8eb8b2',
  },
};

export const HID_GOBY_HOP: PixelGridAsset = {
  width: 16,
  height: 8,
  rows: [
    '....oooooooo....',
    '...oFFGGGGFFo...',
    '..ooDDDDDDDDoo..',
    '.oEWDDCCCCDDDoo.',
    '.oSSSSCCCCSSSDto',
    '...ooPPooPPooo..',
    '.....oo..oo.....',
    '................',
  ],
  legend: HID_GOBY_REST.legend,
};

export const HID_ISOPOD_WALK_A: PixelGridAsset = {
  width: 12,
  height: 7,
  rows: [
    '...oooooo...',
    '..oYYYYGGoo.',
    '.oYEYHGGgGGo',
    '.oYYYYGgGGGo',
    '..ooooooooo.',
    '..l.l..l.l..',
    '............',
  ],
  legend: {
    o: '#1c1412',
    Y: '#ffd230',
    H: '#fff3a6',
    E: '#0c0d0f',
    G: '#616d7d',
    g: '#3e4754',
    l: '#c4baab',
  },
};

export const HID_ISOPOD_WALK_B: PixelGridAsset = {
  width: 12,
  height: 7,
  rows: [
    '...oooooo...',
    '..oYYYYGGoo.',
    '.oYEYHGGgGGo',
    '.oYYYYGgGGGo',
    '..ooooooooo.',
    '...l.l..l...',
    '............',
  ],
  legend: HID_ISOPOD_WALK_A.legend,
};

export const HID_FROG_COBALT: PixelGridAsset = {
  width: 18,
  height: 12,
  rows: [
    '....ooo...........',
    '...oWBMo..........',
    '...oBEBMoooo......',
    '..ooBBMMHHBboo....',
    '..oBMMMMsMMBBbo...',
    '..oBMMsMMMMMMBbo..',
    '..oBBMMBBMMsMMbo..',
    '....oBM...oBMMbo..',
    '....oBM...oBBMMoo.',
    '....oBM...oBMMMMo.',
    '....ooo..oBMMBooo.',
    '...........oooo...',
  ],
  legend: {
    o: '#121d24',
    W: '#f5fbff',
    E: '#090e17',
    H: '#b8e4ff',
    B: '#4fa4ff',
    M: '#2265db',
    b: '#143c87',
    s: '#0d1933',
  },
};

export const HID_FROG_COBALT_STARLIGHT: PixelGridAsset = {
  width: 18,
  height: 12,
  rows: HID_FROG_COBALT.rows,
  legend: {
    o: '#121d24',
    W: '#fff7b2',
    E: '#090e17',
    H: '#9cf8ff',
    B: '#66d9ff',
    M: '#2c6be0',
    b: '#1b3d85',
    s: '#9cf8ff',
  },
};

export const HID_FROG_GOLDEN: PixelGridAsset = {
  width: 18,
  height: 12,
  rows: HID_FROG_COBALT.rows,
  legend: {
    o: '#1c1412',
    W: '#ffffff',
    E: '#140c05',
    H: '#fff7bd',
    B: '#ffd447',
    M: '#eb9d1e',
    b: '#a65a12',
    s: '#4a2608',
  },
};

export const HID_FROG_GLASS: PixelGridAsset = {
  width: 16,
  height: 11,
  rows: [
    '....ooo..ooo....',
    '...oEWooooWEo...',
    '..oGGGGGGGGGGoo.',
    '.oGGHGGGGGGHGGGo',
    '.oGGGGGhhGGGGGGo',
    '..oGGGGhhGGGGGo.',
    '..oGGGGGGGGGGGo.',
    '.oGGgGGGGGGgGGo.',
    'oGG..oGGGGoo.GGo',
    '.oo...oooo...oo.',
    '................',
  ],
  legend: {
    o: '#121d24',
    E: '#16291d',
    W: '#f0ffde',
    H: '#d4ffb8',
    G: '#7ee694',
    g: '#479c62',
    h: '#ff5d7d',
  },
};

export const HID_FROG_GLASS_STARLIGHT: PixelGridAsset = {
  width: 16,
  height: 11,
  rows: HID_FROG_GLASS.rows,
  legend: {
    o: '#121d24',
    E: '#16291d',
    W: '#fff4a3',
    H: '#c4ffff',
    G: '#7ef2ff',
    g: '#2f8da8',
    h: '#ff8be0',
  },
};

export const HID_MORPHO: PixelGridAsset = {
  width: 16,
  height: 12,
  rows: [
    '.oooo......oooo.',
    'oWBBBo....oBBBW.',
    'oBHHBBo..oBBHHBo',
    'oBHBBBooodBBBHBo',
    'oWDBBBdoodBBBDWo',
    '.ooDBBddddBBDoo.',
    '.oBHBddddddBHBo.',
    'oWDBBBddddBBBDWo',
    '.ooDDDooooDDDoo.',
    '..oooo....oooo..',
    '................',
    '................',
  ],
  legend: {
    o: '#121d24',
    W: '#ffffff',
    H: '#b8f5ff',
    B: '#38c8ff',
    D: '#1a68c4',
    d: '#0e3675',
  },
};

export const ALL_HIDEF_FAUNA_ASSETS: Record<string, PixelGridAsset> = {
  HID_SNAIL_GLIDE_A,
  HID_SNAIL_GLIDE_B,
  HID_SNAIL_IVORY_A,
  HID_SHRIMP_WALK_A,
  HID_SHRIMP_WALK_B,
  HID_SHRIMP_GOLDBACK_A,
  HID_SHRIMP_SNOW_A,
  HID_TETRA_SWIM_A,
  HID_TETRA_SWIM_B,
  HID_OTO_SWIM,
  HID_AMANO_WALK,
  HID_CRAB_IDLE,
  HID_CRAB_WAVE,
  HID_NEWT_LAND,
  HID_NEWT_SWIM,
  HID_GOBY_REST,
  HID_GOBY_HOP,
  HID_ISOPOD_WALK_A,
  HID_ISOPOD_WALK_B,
  HID_FROG_COBALT,
  HID_FROG_COBALT_STARLIGHT,
  HID_FROG_GOLDEN,
  HID_FROG_GLASS,
  HID_FROG_GLASS_STARLIGHT,
  HID_MORPHO,
};

const hiDefCanvasCache = new WeakMap<PixelGridAsset, HTMLCanvasElement>();
const portraitDataUrlCache = new Map<string, string>();

export function renderHiDefFaunaCanvas(asset: PixelGridAsset): HTMLCanvasElement | null {
  const cached = hiDefCanvasCache.get(asset);
  if (cached) return cached;

  const canvas = renderPixelGridToCanvas(asset);
  if (canvas) {
    hiDefCanvasCache.set(asset, canvas);
  }
  return canvas;
}

export function getHiDefFaunaAsset(
  speciesId: string,
  frameIndex = 0,
  mutationTag?: string
): PixelGridAsset | null {
  const key = (speciesId || '').toLowerCase();
  const alt = Math.abs(Math.floor(frameIndex)) % 2 === 1;
  const mut = (mutationTag || '').toLowerCase();

  if (key === 'mystery_snail' || key === 'snail') {
    if (mut === 'snail_ivory') return HID_SNAIL_IVORY_A;
    return alt ? HID_SNAIL_GLIDE_B : HID_SNAIL_GLIDE_A;
  }
  if (key === 'cherry_shrimp' || key === 'shrimp') {
    if (mut === 'shrimp_goldback') return HID_SHRIMP_GOLDBACK_A;
    if (mut === 'shrimp_snow') return HID_SHRIMP_SNOW_A;
    return alt ? HID_SHRIMP_WALK_B : HID_SHRIMP_WALK_A;
  }
  if (key === 'neon_tetra' || key === 'tetra') {
    return alt ? HID_TETRA_SWIM_B : HID_TETRA_SWIM_A;
  }
  if (key === 'otocinclus' || key === 'oto') {
    return HID_OTO_SWIM;
  }
  if (key === 'amano_shrimp' || key === 'amano') {
    if (mut === 'shrimp_goldback') return HID_SHRIMP_GOLDBACK_A;
    if (mut === 'shrimp_snow') return HID_SHRIMP_SNOW_A;
    return HID_AMANO_WALK;
  }
  if (key === 'vampire_crab' || key === 'crab') {
    return alt ? HID_CRAB_WAVE : HID_CRAB_IDLE;
  }
  if (key === 'fire_newt' || key === 'newt') {
    return alt ? HID_NEWT_SWIM : HID_NEWT_LAND;
  }
  if (key === 'stiphodon_goby' || key === 'goby') {
    return alt ? HID_GOBY_HOP : HID_GOBY_REST;
  }
  if (key === 'rubber_isopod' || key === 'isopod') {
    return alt ? HID_ISOPOD_WALK_B : HID_ISOPOD_WALK_A;
  }
  if (key === 'cobalt_dart' || key === 'cobalt' || key === 'cobalt_frog' || key === 'blue_frog') {
    if (mut === 'frog_starlight') return HID_FROG_COBALT_STARLIGHT;
    return HID_FROG_COBALT;
  }
  if (key === 'golden_dart' || key === 'golden' || key === 'golden_frog' || key === 'yellow_frog') {
    return HID_FROG_GOLDEN;
  }
  if (key === 'glass_frog') {
    if (mut === 'frog_starlight') return HID_FROG_GLASS_STARLIGHT;
    return HID_FROG_GLASS;
  }
  if (key === 'morpho' || key === 'blue_morpho') {
    return HID_MORPHO;
  }
  return null;
}

export function renderFaunaPortraitDataUrl(
  speciesId: string,
  scale = 3,
  mutationTag?: string
): string | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const asset = getHiDefFaunaAsset(speciesId, 0, mutationTag);
  if (!asset) return null;

  const safeScale = Math.max(1, Math.min(6, Math.round(scale)));
  const cacheKey = `${speciesId}|${safeScale}|${mutationTag || ''}`;
  const cached = portraitDataUrlCache.get(cacheKey);
  if (cached) return cached;

  const spriteCanvas = renderHiDefFaunaCanvas(asset);
  if (!spriteCanvas) return null;

  const pad = Math.max(8, safeScale * 3);
  const drawW = asset.width * safeScale;
  const drawH = asset.height * safeScale;
  const side = Math.max(drawW, drawH) + pad * 2;

  const out = document.createElement('canvas');
  out.width = side;
  out.height = side;
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createRadialGradient(side * 0.5, side * 0.42, 2, side * 0.5, side * 0.5, side * 0.65);
  bg.addColorStop(0, '#173830');
  bg.addColorStop(0.7, '#0d221e');
  bg.addColorStop(1, '#081412');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, side, side);

  ctx.fillStyle = 'rgba(4, 12, 10, 0.36)';
  ctx.beginPath();
  ctx.ellipse(
    Math.round(side * 0.5),
    Math.round((side + drawH) * 0.5 - safeScale * 0.4),
    Math.round(drawW * 0.38),
    Math.max(2, Math.round(safeScale * 1.1)),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.imageSmoothingEnabled = false;
  const dx = Math.round((side - drawW) * 0.5);
  const dy = Math.round((side - drawH) * 0.5);
  ctx.drawImage(spriteCanvas, dx, dy, drawW, drawH);

  try {
    const url = out.toDataURL('image/png');
    portraitDataUrlCache.set(cacheKey, url);
    return url;
  } catch (_err) {
    return null;
  }
}

export function createFaunaPortraitElement(
  speciesId: string,
  sizePx = 44,
  mutationTag?: string
): HTMLElement | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const asset = getHiDefFaunaAsset(speciesId, 0, mutationTag);
  if (!asset) return null;

  const box = document.createElement('div');
  box.className = 'fauna-portrait';
  const safeSize = Math.max(24, Math.round(sizePx));
  box.style.width = `${safeSize}px`;
  box.style.height = `${safeSize}px`;

  const dataUrl = renderFaunaPortraitDataUrl(speciesId, 3, mutationTag);
  if (dataUrl) {
    const img = document.createElement('img');
    img.src = dataUrl;
    img.alt = speciesId;
    img.style.width = '100%';
    img.style.height = '100%';
    img.style.display = 'block';
    img.style.imageRendering = 'pixelated';
    box.appendChild(img);
  }
  return box;
}
