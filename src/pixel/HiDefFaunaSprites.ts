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
    '..a..oHTTTTbo...',
    '...ooBvvrrvTbo..',
    '..oEBRRRTRRRbbo.',
    '.aa.oRTRRrrrBtt.',
    '.....oR..R..Roo.',
    '....o.l..l..l...',
    '................',
  ],
  legend: {
    o: '#4d101c',
    a: '#ffdbe0',
    E: '#161b26',
    H: '#fff2f4',
    T: '#ffa6b0',
    B: '#ff6374',
    R: '#e6223a',
    v: '#6e1928',
    r: '#a61428',
    b: '#c41b32',
    t: '#ff9ca6',
    l: '#d94858',
  },
};

export const HID_SHRIMP_WALK_B: PixelGridAsset = {
  width: 16,
  height: 9,
  rows: [
    '.a..............',
    '..a...oooooo....',
    '..aa.oHTTTTbo...',
    '...ooBvvrrvTbo..',
    '..oEBRRRTRRRbbo.',
    '.a..oRTRRrrrBtt.',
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
    o: '#4a1808',
    a: '#fff3a8',
    E: '#121622',
    H: '#ffffff',
    T: '#fff28c',
    B: '#ffd01e',
    R: '#ff2b45',
    v: '#7a1912',
    r: '#c21226',
    b: '#f2b705',
    t: '#ffe44d',
    l: '#e09f1f',
  },
};

export const HID_SHRIMP_SNOW_A: PixelGridAsset = {
  width: 16,
  height: 9,
  rows: HID_SHRIMP_WALK_A.rows,
  legend: {
    o: '#2c4e66',
    a: '#e8f7ff',
    E: '#162533',
    H: '#ffffff',
    T: '#e6f7ff',
    B: '#d6f0ff',
    R: '#b8def2',
    v: '#6a9ab8',
    r: '#84b3cf',
    b: '#9fcce6',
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
    '..ooHddCCcdoo.fFFf',
    '.oEWCHCCCCcCoofFF.',
    'oSSScCcRRRRRRoFF..',
    '.ooSSfSRRRRrkofFF.',
    '...ooFFrrrkkoofFFf',
    '.....ff..ff....ff.',
    '.........ff.......',
    '..................',
  ],
  legend: {
    o: '#0f2740',
    H: '#e8ffff',
    d: '#1c4c78',
    C: '#3ef5ff',
    c: '#12a8e8',
    E: '#0c1829',
    W: '#ffffff',
    S: '#e6f6ff',
    R: '#ff4260',
    r: '#d61d40',
    k: '#8c112a',
    f: '#8ad8ed',
    F: '#e0fbff',
  },
};

export const HID_TETRA_SWIM_B: PixelGridAsset = {
  width: 18,
  height: 11,
  rows: [
    '........ff........',
    '.......fFFf.......',
    '....oofFFfo.......',
    '..ooHddCCcdoo..ff.',
    '.oEWCHCCCCcCoofFFf',
    'oSSScCcRRRRRRoFFf.',
    '.ooSfSSRRRRrkofFFf',
    '...ooFfrrrkkoo.ff.',
    '......f..ff.......',
    '..........f.......',
    '..................',
  ],
  legend: HID_TETRA_SWIM_A.legend,
};

export const HID_TETRA_NEON_GLOW_A: PixelGridAsset = {
  width: 18,
  height: 11,
  rows: HID_TETRA_SWIM_A.rows,
  legend: {
    o: '#0e1b44',
    H: '#ffffff',
    d: '#155e7a',
    C: '#78fff0',
    c: '#1cf0d6',
    E: '#0a1228',
    W: '#ffffff',
    S: '#e0ffff',
    R: '#ff6cf2',
    r: '#d838ff',
    k: '#741aa8',
    f: '#8cfaff',
    F: '#f0ffff',
  },
};

export const HID_TETRA_NEON_GLOW_B: PixelGridAsset = {
  width: 18,
  height: 11,
  rows: HID_TETRA_SWIM_B.rows,
  legend: HID_TETRA_NEON_GLOW_A.legend,
};

export const HID_OTO_SWIM: PixelGridAsset = {
  width: 16,
  height: 7,
  rows: [
    '......offo......',
    '...ooGDDDgo...of',
    '..oEWDDGDDDoo.ff',
    '.oSbbbbbbbbkbff.',
    '.omSSSSSSSSkbof.',
    '..oossSSSSoo..of',
    '....oooffo......',
  ],
  legend: {
    o: '#15232b',
    G: '#d8cfa6',
    D: '#9c936d',
    g: '#6c664a',
    E: '#0e1418',
    W: '#fffdf2',
    b: '#272a2e',
    k: '#161a1f',
    S: '#f4faf7',
    s: '#cfe0da',
    m: '#e3c7b4',
    f: '#bfd8d6',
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
    '..ooHHDHDoo.........',
    '.oEWDHDDRdDoooo.....',
    '.oDDORrrORDdDDRooo..',
    '..ooROrORRdDDdDDDDoo',
    '...oLooLooLoooLooooo',
    '...oo..oo.oo..oo....',
    '....................',
    '....................',
  ],
  legend: {
    o: '#142622',
    H: '#48665a',
    D: '#2a4038',
    d: '#1d2e28',
    E: '#0c1412',
    W: '#ffe875',
    O: '#ff8a3d',
    R: '#ff451f',
    r: '#b82210',
    L: '#21332c',
  },
};

export const HID_NEWT_SWIM: PixelGridAsset = {
  width: 20,
  height: 9,
  rows: [
    '....ooooo...........',
    '..ooHHDHDoo.....oo..',
    '.oEWDHDDRdDooo.oHDo.',
    '.oDDORrrORDdDRDDDo..',
    '..ooROrORRdDDdDoo...',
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
    '..ooBBHHMMBboo....',
    '..oBMMsMMsMBBbo...',
    '..oBMsMMMMsMMBbo..',
    '..oBBMMsBMMsMMbo..',
    '....oBM...oBsMbo..',
    '....oBM...oBBMMoo.',
    '....oBM...oBsMMbo.',
    '....ooo..oBMMbooo.',
    '...........oooo...',
  ],
  legend: {
    o: '#0c2052',
    W: '#f5fbff',
    E: '#0a1429',
    H: '#c2ecff',
    B: '#4ea8ff',
    M: '#2265db',
    b: '#143c8a',
    s: '#0c1b42',
  },
};

export const HID_FROG_COBALT_STARLIGHT: PixelGridAsset = {
  width: 18,
  height: 12,
  rows: HID_FROG_COBALT.rows,
  legend: {
    o: '#120836',
    W: '#fffad1',
    E: '#0a0820',
    H: '#fff3a1',
    B: '#92f5ff',
    M: '#3c2196',
    b: '#20105a',
    s: '#7df9ff',
  },
};

export const HID_FROG_GOLDEN: PixelGridAsset = {
  width: 18,
  height: 12,
  rows: HID_FROG_COBALT.rows,
  legend: {
    o: '#4d2508',
    W: '#ffffff',
    E: '#261406',
    H: '#fff9c4',
    B: '#ffd447',
    M: '#eb9d1e',
    b: '#a65a12',
    s: '#592c0a',
  },
};

export const HID_FROG_GLASS: PixelGridAsset = {
  width: 16,
  height: 11,
  rows: [
    '...ooo....ooo...',
    '..oYEYooooYEYo..',
    '..oWWGGGGGGWWo..',
    '.otHGGttttGGHto.',
    '.oGGtccHHcctGGo.',
    '.oGGtcchhcctGGo.',
    '.oGgGtccccGtGgo.',
    'oGg.oGGggGGo.gGo',
    'op..oGttttGo..po',
    '.pp.ooGGGGoo.pp.',
    '.....o....o.....',
  ],
  legend: {
    o: '#1a4a2e',
    Y: '#f6e887',
    E: '#162a1d',
    W: '#f7ffe8',
    H: '#e8ffd6',
    t: '#c3f9c6',
    G: '#84e696',
    g: '#49a867',
    c: '#d8fce4',
    h: '#ff6d8d',
    p: '#d9f7a8',
  },
};

export const HID_FROG_GLASS_STARLIGHT: PixelGridAsset = {
  width: 16,
  height: 11,
  rows: HID_FROG_GLASS.rows,
  legend: {
    o: '#163d54',
    Y: '#ffe885',
    E: '#122634',
    W: '#ffffff',
    H: '#e6ffff',
    t: '#c0f6ff',
    G: '#7eeaff',
    g: '#338eab',
    c: '#d9fbff',
    h: '#ff8ce2',
    p: '#b8f7ff',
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
    o: '#0c204d',
    W: '#ffffff',
    H: '#c4f8ff',
    B: '#38c8ff',
    D: '#1a68c4',
    d: '#0e3675',
  },
};

export const HID_LIMPET_GLIDE_A: PixelGridAsset = {
  width: 14,
  height: 9,
  rows: [
    '..............',
    '....oooooo....',
    '..ooHSSSSSoo..',
    '.oHSSAAAAASSo.',
    '.oSAaGWWGaASo.',
    'oGGGGGggGGGGGo',
    'ooggGGGGGGggoo',
    '..oooooooooo..',
    '..............',
  ],
  legend: {
    o: '#16382c',
    H: '#e6fff2',
    S: '#78b896',
    A: '#4e8a6b',
    a: '#34664e',
    G: '#6effb8',
    g: '#38d98a',
    W: '#d8ffec',
  },
};

export const HID_LIMPET_GLIDE_B: PixelGridAsset = {
  width: 14,
  height: 9,
  rows: [
    '..............',
    '....oooooo....',
    '..ooHSSSSSoo..',
    '.oHSSAAAAASSo.',
    '.oSAaGWGGaASo.',
    'oGGGGGggGGGGGo',
    '.oogGGGGGGgoo.',
    '..oooooooooo..',
    '..............',
  ],
  legend: HID_LIMPET_GLIDE_A.legend,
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
  HID_TETRA_NEON_GLOW_A,
  HID_TETRA_NEON_GLOW_B,
  HID_OTO_SWIM,
  HID_AMANO_WALK,
  HID_CRAB_IDLE,
  HID_CRAB_WAVE,
  HID_NEWT_LAND,
  HID_NEWT_SWIM,
  HID_GOBY_REST,
  HID_GOBY_HOP,
  HID_LIMPET_GLIDE_A,
  HID_LIMPET_GLIDE_B,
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
  if (key === 'neon_tetra' || key === 'ember_tetra' || key === 'tetra') {
    if (mut === 'tetra_neon_glow') return alt ? HID_TETRA_NEON_GLOW_B : HID_TETRA_NEON_GLOW_A;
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
  if (key === 'glow_limpet' || key === 'limpet') {
    return alt ? HID_LIMPET_GLIDE_B : HID_LIMPET_GLIDE_A;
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
