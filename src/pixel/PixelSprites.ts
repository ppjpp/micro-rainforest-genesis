import { PALETTE } from './palette';

export interface SpriteFrame {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
}

export interface SpritePair {
  right: SpriteFrame;
  left: SpriteFrame;
}

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function bake(rows: string[], legend: Record<string, string>, flipX = false): SpriteFrame {
  const h = rows.length;
  const w = rows[0]?.length ?? 1;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');
  if (!ctx) return { canvas: c, w, h };

  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = legend[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(flipX ? w - 1 - x : x, y, 1, 1);
    }
  }
  return { canvas: c, w, h };
}

function makePair(rows: string[], legend: Record<string, string>): SpritePair {
  return {
    right: bake(rows, legend, false),
    left: bake(rows, legend, true),
  };
}

// ---------- Cobalt Dart Frog (18x15, Hi-Bit anatomical silhouette + wet dorsal highlight) ----------
const BLUE_FROG_LEGEND: Record<string, string> = {
  o: '#0b1933',
  d: '#17408a',
  m: '#276ae0',
  b: '#549eff',
  h: '#b8ddff',
  s: '#090e1a',
  w: '#f0f8ff',
};

const BLUE_IDLE = [
  '...........ooo....',
  '..........obwmo...',
  '.........omsebo...',
  '......ooooommboo..',
  '.....obhsmmmmdmo..',
  '....obmmmmmssmdo..',
  '...ommsmmddmddo...',
  '...omdmd...mdo....',
  '..oodmmd...mbo....',
  '.odmmmmo...mdo....',
  '..oodddmo..ooo....',
  '...oooo...........',
];

const BLUE_BLINK = [
  '...........ooo....',
  '..........obbmo...',
  '.........omddbo...',
  '......ooooommboo..',
  '.....obhsmmmmdmo..',
  '....obmmmmmssmdo..',
  '...ommsmmddmddo...',
  '...omdmd...mdo....',
  '..oodmmd...mbo....',
  '.odmmmmo...mdo....',
  '..oodddmo..ooo....',
  '...oooo...........',
];

const BLUE_CROUCH = [
  '..................',
  '...........ooo....',
  '..........obwmo...',
  '......oooomsebo...',
  '....oobhsmmmmboo..',
  '...obsmmmssmdmmo..',
  '..ooddmddmddmdo...',
  '..odmmmdmmmmdo....',
  '...oooombmooo.....',
  '..................',
];

const BLUE_LEAP = [
  '............ooo...',
  '...........obwmo..',
  '..........omsebo..',
  '.......oooommboo..',
  '......obhsmmmmmo..',
  '....oommmssmddo...',
  '...odmdmddooo.....',
  '..ommdo..mbo......',
  '.odooo...ooo......',
  '.oo...............',
  '..................',
];

const BLUE_TONGUE = [
  '...........ooo....',
  '..........obwmo...',
  '.........omsebo...',
  '......ooooommbso..',
  '.....obhsmmmmmd...',
  '....obmmmmmssmooo.',
  '...ommsmmddmddo...',
  '...omdmd...mdo....',
  '..oodmmd...mbo....',
  '.odmmmmo...mdo....',
  '..oodddmo..ooo....',
  '...oooo...........',
];

const BLUE_SLEEP = [
  '..................',
  '......ooooooo.....',
  '....oobhsmmddoo...',
  '...obsmmmssmdddo..',
  '..odmmdddmddmddo..',
  '..ooddddmddmddoo..',
  '...oooooooooooo...',
];

// ---------- Golden Dart Frog (17x13) ----------
const YELLOW_FROG_LEGEND: Record<string, string> = {
  o: '#301c07',
  d: '#a65c12',
  m: '#eba021',
  b: '#ffd24a',
  h: '#fff3a8',
  s: '#3a2009',
  w: '#ffffff',
};

const YELLOW_IDLE = [
  '..........ooo....',
  '.........obwmo...',
  '........omsebo...',
  '.....ooooommbo...',
  '....obhsmmmmdo...',
  '...obmmmmssmmo...',
  '..omsmdmdmddo....',
  '..omdd...mdo.....',
  '.ooddd...mbo.....',
  '..oommo..ooo.....',
  '...ooo...........',
];

const YELLOW_BLINK = [
  '..........ooo....',
  '.........obbmo...',
  '........omddbo...',
  '.....ooooommbo...',
  '....obhsmmmmdo...',
  '...obmmmmssmmo...',
  '..omsmdmdmddo....',
  '..omdd...mdo.....',
  '.ooddd...mbo.....',
  '..oommo..ooo.....',
  '...ooo...........',
];

const YELLOW_CROUCH = [
  '.................',
  '..........ooo....',
  '.........obwmo...',
  '.....oooomsebo...',
  '...oobhsmmmmbo...',
  '..obsmmssmddo....',
  '.oodmdmddmdo.....',
  '..oooombooo......',
  '.................',
];

const YELLOW_LEAP = [
  '...........ooo...',
  '..........obwmo..',
  '.........omsebo..',
  '......oooommbo...',
  '.....obhsmmmmo...',
  '...oommssmddo....',
  '..odmdmddoo......',
  '.ommdo..mbo......',
  '.ooo....ooo......',
];

const YELLOW_SLEEP = [
  '.................',
  '.....ooooooo.....',
  '...oobhsmmddoo...',
  '..obsmmssmdddo...',
  '.odmmddmdmmddo...',
  '.ooddddmdddoo....',
  '..ooooooooooo....',
];

// ---------- Red-Eyed Tree Frog (18x14) ----------
const TREEFROG_LEGEND: Record<string, string> = {
  o: '#0c2614',
  d: '#206328',
  m: '#46a839',
  b: '#7be054',
  c: '#d1fa92',
  a: '#2c76b8',
  r: '#eb243b',
  p: '#12080a',
  w: '#ffd9df',
  f: '#f27424',
};

const TREEFROG_SLEEP = [
  '..................',
  '......oooooooo....',
  '....oobbbccccco...',
  '...obbbbbbmmmmmo..',
  '..ommmmmaammdddo..',
  '..offdddffddddo...',
  '...ooooooooooo....',
];

const TREEFROG_AWAKE = [
  '..........ooo.....',
  '.........orrpo....',
  '........orwpbo....',
  '.....oooommbbo....',
  '....obbbbbbmmdo...',
  '...obmmmmaammdo...',
  '..ommmmddmmddo....',
  '..oodddo..mdo.....',
  '...offoo..ffo.....',
  '....oo....oo......',
];

// ---------- Multi-Head Venus Flytrap (22x20, 4 distinct real jaw-closing frames!) ----------
const FLYTRAP_LEGEND: Record<string, string> = {
  o: '#0d2113',
  g: '#2a6b35',
  l: '#53a847',
  h: '#8ce062',
  c: '#c9f589',
  r: '#a82238',
  p: '#e34b63',
  b: '#1f1612',
};

const FLYTRAP_OPEN = [
  '..cc..........cc......',
  '.olrro......orrho.....',
  '.orrpro....orprro.....',
  '..orrplo..olprro..cc..',
  '...ogllo..ollgo..orpo.',
  '....oooggggoo...orpro.',
  '..cc...ogo......ollgo.',
  '.orpro.ogo..cc...ogo..',
  '.olrprolgloorpro.ogo..',
  '..oollgggggllloo.ogo..',
  '....ogggggggo...olgo..',
  '.....oggglgo....ogo...',
  '......ogggo....oggo...',
  '.......oggo...oggo....',
  '.......ogggggggo......',
  '........oggglgo.......',
  '.......ooogggooo......',
];

const FLYTRAP_SNAP = [
  '......................',
  '....cc......cc........',
  '...orpo....opro.......',
  '...olrpo..oprlo..cc...',
  '....oglloollgo..orpo..',
  '.....ooggggoo...olpo..',
  '.......ogo.......ogo..',
  '....cc.ogo..cc...ogo..',
  '...orplogolopro..ogo..',
  '...ollggggglllo..ogo..',
  '....oogggggoo...olgo..',
  '.....oggglgo....ogo...',
  '......ogggo....oggo...',
  '.......oggo...oggo....',
  '.......ogggggggo......',
  '........oggglgo.......',
  '.......ooogggooo......',
];

const FLYTRAP_CLOSED = [
  '......................',
  '.....cccccccc.........',
  '....ollpbbpllo........',
  '....oglprrplgo..cccc..',
  '.....oggggggo..olrplo.',
  '......ooggoo...ogggo..',
  '.......ogo......ogo...',
  '.....cccccccc...ogo...',
  '....ollggggllo..ogo...',
  '....oggggggggo..ogo...',
  '.....ooggggoo..olgo...',
  '.....oggglgo....ogo...',
  '......ogggo....oggo...',
  '.......oggo...oggo....',
  '.......ogggggggo......',
  '........oggglgo.......',
  '.......ooogggooo......',
];

const FLYTRAP_DIGEST = [
  '......................',
  '.....cccccccc.........',
  '....ollprrpllo........',
  '....oglprrplgo..cccc..',
  '.....oggggggo..ollglo.',
  '......ooggoo...ogggo..',
  '.......ogo......ogo...',
  '.....cccccccc...ogo...',
  '....ollggggllo..ogo...',
  '....oggggggggo..ogo...',
  '.....ooggggoo..olgo...',
  '.....oggglgo....ogo...',
  '......ogggo....oggo...',
  '.......oggo...oggo....',
  '.......ogggggggo......',
  '........oggglgo.......',
  '.......ooogggooo......',
];

// ---------- Zebra-Banded Bromeliad 3-Layer Pocket (28x18) ----------
const BROM_LEGEND: Record<string, string> = {
  o: '#0c1f14',
  d: '#1c4d2b',
  m: '#387d3c',
  b: '#69b84f',
  h: '#a6e670',
  r: '#9e1c36',
  p: '#de3c56',
  k: '#ff8596',
  w: '#aef7ff',
};

const BROM_BACK = [
  '............oo..oo..........',
  '.....oo....opkoohmo....oo...',
  '..oohbmo...orkpobmmo..ohbmo.',
  '..odmbmbo..orrpoorbbmmbmbdo.',
  '...odmmbboookppkpmmbmmbddo..',
  '....ooddmmmrrrrrrmmmmddo....',
  '......oodmmrrrrrrmmdoo......',
  '.......odmmddrrddmmdo.......',
  '........odddddddddo.........',
  '.........ooooooooo..........',
];

const BROM_WATER = [
  '..........wwwwwwww..........',
  '.........wwwwwwwwww.........',
];

const BROM_FRONT = [
  '.....oo..............oo.....',
  '..oobbmmmo........ommmbboo..',
  '.ohbmmmmmmddoooooddmmmmmbho.',
  '..ooddddmmddddddddmmddddoo..',
  '.....ooooddddddddddoooo.....',
  '........ooooddddoooo........',
];

// ---------- Spring Dendrobium Orchid Blooming Cluster (24x24, NEW!) ----------
const ORCHID_LEGEND: Record<string, string> = {
  o: '#1b2c1d',
  s: '#325930',
  l: '#538a45',
  h: '#8bc961',
  p: PALETTE.orchid.shadow,
  m: PALETTE.orchid.mid,
  r: PALETTE.orchid.rose,
  w: PALETTE.orchid.ivory,
  g: PALETTE.orchid.gold,
};

const ORCHID_CLUSTER = [
  '......ppppp.............',
  '....ppwwwwrpp...ppppp...',
  '...pwwrrrrrmpp.pwwwwrp..',
  '...pwwrmgmmrpp.pwrmgrp..',
  '....ppmmmmmpp...ppmmpp..',
  '......ppspp.......sp....',
  '....pppppp...ppppp.sp...',
  '..ppwwwwrpp.pwwwwrps....',
  '.pwwrrrrrmppwrmgmrp.s...',
  '.pwwrmgmmrp.ppmmmpp.s...',
  '..ppmmmmmpp....sp..ss...',
  '....pppspp.....ss.ss....',
  '......ss.......sllls....',
  '......ss..oo..oshhhso...',
  '.....olllooso.osllso....',
  '....ohhhhlsso.osso......',
  '....osllllssoosso.......',
  '.....ooosssssso.........',
  '........oosso...........',
];

// ---------- Understory Fittonia Cluster (18x11, NEW!) ----------
const FITTONIA_LEGEND: Record<string, string> = {
  o: '#08140d',
  d: PALETTE.fittonia.dark,
  m: PALETTE.fittonia.mid,
  p: PALETTE.fittonia.veinPink,
  c: PALETTE.fittonia.veinMint,
};

const FITTONIA = [
  '....oooo....ooo...',
  '..oodmpdoo.odmpdo.',
  '.odmpcpmmdodmcpdo.',
  '.odmmdddmoodmmdo..',
  '..oooddoooooddo...',
  '.oooomdooooomdoo..',
  'odmpcmmdooodmpcmmd',
  'odmmdddo...odmmddo',
  '.oodddo.....ooddo.',
  '..oooo.......ooo..',
];

// ---------- Bogwood Shelf Fungi (10x6, NEW!) ----------
const SHELF_LEGEND: Record<string, string> = {
  o: '#24150e',
  d: '#754e32',
  m: '#ba8d5f',
  h: '#ebd2a7',
};

const SHELF_FUNGI = [
  '..oooooo..',
  '.ohhhhmdo.',
  '.oddddmdo.',
  '..oooooo..',
  '....ooooo.',
  '...ohhhmd.',
];

// ---------- Velvet Jewel Orchid (22x14, glowing golden lightning veins) ----------
const JEWEL_LEGEND: Record<string, string> = {
  o: '#060908',
  d: '#101c16',
  m: '#1c3024',
  b: '#2e4a37',
  g: '#d9b54a',
  s: '#fff299',
};

const JEWEL_BASE = [
  '.......ooooo..........',
  '.....oommmmmoo...oooo.',
  '...oombbbbbbmmo.ommmmo',
  '..oombbbmddbbbmmmbmbbo',
  '..odmmmddddmmmmmddmmdo',
  '..ooomddoooodddddmmdo.',
  '.oombbmmooooombbbbmmo.',
  'ombbbbbbmmmombbbbbbmmo',
  'ommmdddmmmooomdddmmmdo',
  '.oodddddo....ooddddo..',
  '..oooooo......ooooo...',
];

const JEWEL_VEINS = [
  '......................',
  '.......ggggg..........',
  '.....gsg...gsg....ggg.',
  '....gsg.....gsg..gsg..',
  '.....gg.......gggg....',
  '......................',
  '....ggg.......gggg....',
  '.gsg..gsg...gsg..gsg..',
  '..gg...gg....gg...g...',
  '......................',
  '......................',
];

// ---------- Finer Bioluminescent Mushrooms ----------
const MUSH_CYAN_LEGEND: Record<string, string> = {
  o: '#071c21',
  s: '#4f7370',
  d: PALETTE.bio.cyanDeep,
  m: PALETTE.bio.cyanMid,
  b: PALETTE.bio.cyanCore,
};

const MUSH_CYAN = [
  '.....oooooo......',
  '...oodmmmbbbo....',
  '..odmmmbbbbbbdo..',
  '..odddddddddddo..',
  '....ooosso..oooo.',
  '....ooosso.odmbbo',
  '..oooodssoodbbbbo',
  '.odmboossssddddo.',
  '.obbbbosso..oso..',
  '.oddddosso..oso..',
  '...ososs....oso..',
  '...ososs....ooo..',
  '...oooooo........',
];

const MUSH_AMBER_LEGEND: Record<string, string> = {
  o: '#291408',
  s: '#73563c',
  d: PALETTE.bio.amberDeep,
  m: PALETTE.bio.amberMid,
  b: PALETTE.bio.amberCore,
};

const MUSH_AMBER = [
  '....oooooo....',
  '..oodmmmbbbo..',
  '.odmmbbbbbbdo.',
  '.oddddddddddo.',
  '...ooosso.oooo',
  '...ooossoodmbo',
  '...ooossoobbbo',
  '...ooosso..oso',
  '...ooosso..oso',
  '...oooooooooo.',
];

// ---------- Refined Fauna (Isopod, Snail, Shrimp, Neon Tetra, Scrubber) ----------
const ISO_LEGEND: Record<string, string> = {
  o: '#14161a',
  d: '#2f353d',
  m: '#505a68',
  y: '#f0b829',
  h: '#ffe985',
  e: '#090a0c',
  l: '#a6a095',
};

const ISO_WALK_A = [
  '..ooooooo...',
  '.ommmdmdmo..',
  'ommmdmdmdyoo',
  'ommdmdmmyeyo',
  '.ooooohhhyho',
  '..l.l..l..l.',
];

const ISO_WALK_B = [
  '..ooooooo...',
  '.ommmdmdmo..',
  'ommmdmdmdyoo',
  'ommdmdmmyeyo',
  '.ooooohhhyho',
  '...l.l..l...',
];

const ISO_FRONT = [
  '..oooooo....',
  '.ommmdmmo...',
  'ommdyhydmo..',
  'oddyeyeydo..',
  '.ooyhhhyoo..',
  '..l.l.l.l...',
];

const ISO_BALL = [
  '..ooooo.....',
  '.ommmmdo....',
  'ommydmdmo...',
  'omdyemdmo...',
  '.omddmmdo...',
  '..oooooo....',
];

const SNAIL_LEGEND: Record<string, string> = {
  o: '#362109',
  d: '#9c5d19',
  m: '#d9932b',
  b: '#f7ca57',
  h: '#fff0a6',
  f: '#edd6a4',
};

const SNAIL_GLIDE = [
  '..ooooo....',
  '.obhmbdo...',
  'obmmdmdo...',
  'obmmmdmo..f',
  'oddddmdo.f.',
  '.oooooofff.',
  '.offffffffo',
  '..oooooooo.',
];

const SNAIL_FRONT = [
  '..ooooo....',
  '.obhmbdo...',
  'obmmmdmo...',
  'omddmdmo...',
  '..oooo.....',
  '.f....f....',
  '.offfffo...',
  '..ooooo....',
];

const SNAIL_TUCK = [
  '..ooooo....',
  '.obhmbdo...',
  'obmmdmdo...',
  'obmmmdmo...',
  'oddddmdo...',
  '.ooooooo...',
  '...........',
  '...........',
];

const SHRIMP_LEGEND: Record<string, string> = {
  o: '#59121b',
  d: '#9e212e',
  m: '#dc3b4b',
  b: '#ff7a82',
  e: '#0d0808',
  a: '#ffa8ac',
  l: '#f0898d',
};

const SHRIMP_A = [
  '........aaa.',
  '..oooooombba',
  '.ommmmdmmeeo',
  'odmoooo..oo.',
  '.o..l..l....',
];

const SHRIMP_B = [
  '........aaa.',
  '..oooooombba',
  '.ommmmdmmeeo',
  'odmoooo..oo.',
  '..l..l..l...',
];

const SHRIMP_FLEE = [
  '.......aaa..',
  '...oooombba.',
  '..ommmdmmeo.',
  '.odmooo.oo..',
  '.o.l.l......',
];

const TETRA_LEGEND: Record<string, string> = {
  o: '#0c2330',
  c: '#54f9ff',
  w: '#c4fbff',
  r: '#ff2b47',
  e: '#060c12',
  f: '#85cedb',
};

const TETRA_A = [
  '.....w......',
  'rooccccewo..',
  'ooorrrcccoo.',
  'r...w..f....',
];

const TETRA_B = [
  '.....w......',
  '.ooccccewo..',
  'roorrrcccoo.',
  '.o..w..f....',
];

const BRUSH_LEGEND: Record<string, string> = {
  o: '#070a0b',
  d: '#1b2226',
  m: '#313d42',
  h: '#62767d',
  p: '#496e52',
};

const BRUSH_BODY = [
  '.oooooooooo.',
  'ohhhhhhhhhho',
  'ommmmmmmmmmo',
  'omddddddddmo',
  'oddddddddddo',
  'oppppppppppo',
  '.oooooooooo.',
];

// ---------- Monstera Fenestrated Leaves (24x20) ----------
const MONSTERA_LEGEND: Record<string, string> = {
  o: PALETTE.foliage.shadow,
  d: PALETTE.foliage.dark,
  m: PALETTE.foliage.mid,
  b: PALETTE.foliage.bright,
  l: PALETTE.foliage.lit,
  r: PALETTE.foliage.rim,
};

const MONSTERA_CLUSTER = [
  '......ooooooo...........',
  '....oolrrrrrrloo........',
  '...olllbb.bblllro.......',
  '..olbmmmmmmmmmblro......',
  '.obmm.mmbllllllmdo......',
  '.obmm.mmbbbbmmmddo......',
  'odmbbbb....bmmmddo......',
  'odmbbmm.mmbbmmddddo.....',
  '.odmmmmmbbmmddddo.oooo..',
  '..odmmmmmmddddoo.obllro.',
  '...ooooddddooo..olbbbmdo',
  '.....oo.o.oo...obmm.mbdo',
  '.....od..o.....obmb..mdo',
  '.....om..o....odmm.mmmdo',
  '.....om..o....odmmmmddo.',
  '.....od..o.....ooddddo..',
  '......o..o.......oo.o...',
  '......o..o..........o...',
  '.......oo...........o...',
  '....................o...',
];

// ---------- Hanging Nepenthes Pitcher Trap (12x20) ----------
const PITCHER_LEGEND: Record<string, string> = {
  o: PALETTE.pitcher.shadow,
  b: PALETTE.pitcher.body,
  g: PALETTE.foliage.bright,
  s: PALETTE.pitcher.spot,
  l: PALETTE.pitcher.lip,
  h: PALETTE.pitcher.honey,
};

const PITCHER_FRAME = [
  '.....oo.....',
  '.....og.....',
  '....ogo.....',
  '...ogoo.....',
  '...og.......',
  '...og.oooo..',
  '..ooolhhhhlo',
  '..ollllllllo',
  '..obllbbllso',
  '.obbbsbbbbsb',
  '.obbssbbbssb',
  '.obbbsbsbbbo',
  '.obssbbbbsbo',
  '.oobbsbbbsoo',
  '..obbbssbbo.',
  '..oobbssboo.',
  '...oobbboo..',
  '....ooooo...',
  '............',
  '............',
];

// ---------- Mini Crimson-Gold Bromeliad Rosette (14x10) ----------
const BROM_MINI_LEGEND: Record<string, string> = {
  o: PALETTE.ruby.deep,
  d: PALETTE.ruby.dark,
  m: PALETTE.ruby.mid,
  b: PALETTE.ruby.bright,
  g: PALETTE.ruby.glow,
  y: PALETTE.orchid.gold,
};

const BROM_MINI_FRAME = [
  '.....oggo.....',
  '..ooogbbgooo..',
  '.obmmbyybmmbo.',
  'odmmbyybybmmdo',
  '.odmmbbbbmmdo.',
  'ooodddddddddoo',
  'ommdmmmmmdmmbo',
  '.ooooddddoooo.',
  '..............',
  '..............',
];

// ---------- Floating Emerald Lotus Pad + Tiny Pink Blossom (16x9) ----------
const LOTUS_LEGEND: Record<string, string> = {
  o: PALETTE.foliage.shadow,
  d: PALETTE.foliage.dark,
  m: PALETTE.foliage.mid,
  b: PALETTE.foliage.bright,
  l: PALETTE.foliage.lit,
  p: PALETTE.orchid.rose,
  w: PALETTE.orchid.ivory,
};

const LOTUS_PAD_FRAME = [
  '......owwo......',
  '.....oppppo.....',
  '..oooooddoooo...',
  '.ollllbbbbmmdo..',
  'olllbbbbmm.dddo.',
  'ommmbbbmmmddddd.',
  '.ooddddddddoooo.',
  '..ooooooooooo...',
  '................',
];

// ---------- Iridescent Blue Morpho Butterfly (14x11) ----------
const MORPHO_LEGEND: Record<string, string> = {
  o: PALETTE.morpho.edge,
  d: PALETTE.morpho.deep,
  b: PALETTE.morpho.bright,
  g: PALETTE.morpho.glint,
  w: PALETTE.morpho.white,
};

const MORPHO_OPEN = [
  '.ooo......ooo.',
  'owbbo....obbwo',
  'obggbo..obggbo',
  'obbbbdoodbbbbo',
  'owdbbbddbbbdwo',
  '.oodbddddbdoo.',
  '.obbbddddbbbo.',
  'owdbbbddbbbdwo',
  '.oodddoodddoo.',
  '..ooo....ooo..',
  '..............',
];

const MORPHO_MID = [
  '....oo..oo....',
  '...owb..bwo...',
  '...obg..gbo...',
  '...obbddbbbo..',
  '...odbddbbdo..',
  '....oodddoo...',
  '....obddbo....',
  '...owbddbdwo..',
  '....oooooo....',
  '..............',
  '..............',
];

export interface PixelSpriteAtlas {
  blueFrog: Record<'idle' | 'blink' | 'crouch' | 'leap' | 'tongue' | 'sleep', SpritePair>;
  yellowFrog: Record<'idle' | 'blink' | 'crouch' | 'leap' | 'sleep', SpritePair>;
  treeFrog: Record<'sleep' | 'awake', SpritePair>;
  flytrap: Record<'open' | 'snap' | 'closed' | 'digest', SpriteFrame>;
  bromeliad: { back: SpriteFrame; water: SpriteFrame; front: SpriteFrame };
  bromeliadMini: SpriteFrame;
  monstera: SpritePair;
  pitcherPlant: SpriteFrame;
  lotusPad: SpriteFrame;
  morpho: { open: SpritePair; mid: SpritePair };
  dendrobium: SpriteFrame;
  fittonia: SpriteFrame;
  shelfFungi: SpriteFrame;
  jewelOrchid: { base: SpriteFrame; veins: SpriteFrame };
  mushCyan: { body: SpriteFrame };
  mushAmber: { body: SpriteFrame };
  isopod: Record<'walkA' | 'walkB' | 'front' | 'ball', SpritePair>;
  snail: Record<'glide' | 'front' | 'tuck', SpritePair>;
  shrimp: Record<'walkA' | 'walkB' | 'flee', SpritePair>;
  tetra: Record<'swimA' | 'swimB', SpritePair>;
  brush: SpriteFrame;
}

let cachedAtlas: PixelSpriteAtlas | null = null;

export function getPixelAtlas(): PixelSpriteAtlas {
  if (cachedAtlas) return cachedAtlas;
  cachedAtlas = {
    blueFrog: {
      idle: makePair(BLUE_IDLE, BLUE_FROG_LEGEND),
      blink: makePair(BLUE_BLINK, BLUE_FROG_LEGEND),
      crouch: makePair(BLUE_CROUCH, BLUE_FROG_LEGEND),
      leap: makePair(BLUE_LEAP, BLUE_FROG_LEGEND),
      tongue: makePair(BLUE_TONGUE, BLUE_FROG_LEGEND),
      sleep: makePair(BLUE_SLEEP, BLUE_FROG_LEGEND),
    },
    yellowFrog: {
      idle: makePair(YELLOW_IDLE, YELLOW_FROG_LEGEND),
      blink: makePair(YELLOW_BLINK, YELLOW_FROG_LEGEND),
      crouch: makePair(YELLOW_CROUCH, YELLOW_FROG_LEGEND),
      leap: makePair(YELLOW_LEAP, YELLOW_FROG_LEGEND),
      sleep: makePair(YELLOW_SLEEP, YELLOW_FROG_LEGEND),
    },
    treeFrog: {
      sleep: makePair(TREEFROG_SLEEP, TREEFROG_LEGEND),
      awake: makePair(TREEFROG_AWAKE, TREEFROG_LEGEND),
    },
    flytrap: {
      open: bake(FLYTRAP_OPEN, FLYTRAP_LEGEND),
      snap: bake(FLYTRAP_SNAP, FLYTRAP_LEGEND),
      closed: bake(FLYTRAP_CLOSED, FLYTRAP_LEGEND),
      digest: bake(FLYTRAP_DIGEST, FLYTRAP_LEGEND),
    },
    bromeliad: {
      back: bake(BROM_BACK, BROM_LEGEND),
      water: bake(BROM_WATER, BROM_LEGEND),
      front: bake(BROM_FRONT, BROM_LEGEND),
    },
    bromeliadMini: bake(BROM_MINI_FRAME, BROM_MINI_LEGEND),
    monstera: makePair(MONSTERA_CLUSTER, MONSTERA_LEGEND),
    pitcherPlant: bake(PITCHER_FRAME, PITCHER_LEGEND),
    lotusPad: bake(LOTUS_PAD_FRAME, LOTUS_LEGEND),
    morpho: {
      open: makePair(MORPHO_OPEN, MORPHO_LEGEND),
      mid: makePair(MORPHO_MID, MORPHO_LEGEND),
    },
    dendrobium: bake(ORCHID_CLUSTER, ORCHID_LEGEND),
    fittonia: bake(FITTONIA, FITTONIA_LEGEND),
    shelfFungi: bake(SHELF_FUNGI, SHELF_LEGEND),
    jewelOrchid: {
      base: bake(JEWEL_BASE, JEWEL_LEGEND),
      veins: bake(JEWEL_VEINS, JEWEL_LEGEND),
    },
    mushCyan: {
      body: bake(MUSH_CYAN, MUSH_CYAN_LEGEND),
    },
    mushAmber: {
      body: bake(MUSH_AMBER, MUSH_AMBER_LEGEND),
    },
    isopod: {
      walkA: makePair(ISO_WALK_A, ISO_LEGEND),
      walkB: makePair(ISO_WALK_B, ISO_LEGEND),
      front: makePair(ISO_FRONT, ISO_LEGEND),
      ball: makePair(ISO_BALL, ISO_LEGEND),
    },
    snail: {
      glide: makePair(SNAIL_GLIDE, SNAIL_LEGEND),
      front: makePair(SNAIL_FRONT, SNAIL_LEGEND),
      tuck: makePair(SNAIL_TUCK, SNAIL_LEGEND),
    },
    shrimp: {
      walkA: makePair(SHRIMP_A, SHRIMP_LEGEND),
      walkB: makePair(SHRIMP_B, SHRIMP_LEGEND),
      flee: makePair(SHRIMP_FLEE, SHRIMP_LEGEND),
    },
    tetra: {
      swimA: makePair(TETRA_A, TETRA_LEGEND),
      swimB: makePair(TETRA_B, TETRA_LEGEND),
    },
    brush: bake(BRUSH_BODY, BRUSH_LEGEND),
  };
  return cachedAtlas;
}
