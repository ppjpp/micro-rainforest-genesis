import { rle } from './spriteRle';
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

// ---------- Cobalt Dart Frog (18x12, Hi-Bit anatomical silhouette + wet dorsal highlight) ----------
const BLUE_FROG_LEGEND: Record<string, string> = {
  o: '#0b1933',
  d: '#17408a',
  m: '#276ae0',
  b: '#549eff',
  h: '#b8ddff',
  s: '#090e1a',
  w: '#f0f8ff',
};

const BLUE_IDLE = rle('.11o3.4|.10obwmo.3|.9omsebo.3|.6o5mbboo..|.5obhhsm3ddo..|.4obhm4ssmdo..|.3ombmsmmddmddo..|.3omdmd.3mdo.4|..oodmmd.3mbo.4|.odm4o.3mdo.4|..ood3mo..o3.4|.3o4.11');

const BLUE_BLINK = rle('.11o3.4|.10obbmo.3|.9omddbo.3|.6o5mbboo..|.5obhhsm3ddo..|.4obhm4ssmdo..|.3ombmsmmddmddo..|.3omdmd.3mdo.4|..oodmmd.3mbo.4|.odm4o.3mdo.4|..ood3mo..o3.4|.3o4.11');

const BLUE_CROUCH = rle('.18|.11o3.4|.10obwmo.3|.6o4msebo.3|.4oobhhsm3boo..|.3obhsmmssmdmmo..|..ooddmddmddmdo.3|..odm3dm4do.4|.3o4mbmo3.5|.18');

const BLUE_LEAP = rle('.12o3.3|.11obwmo..|.10omsebo..|.7o4mbboo..|.6obhhsm4o..|.4oom3ssmddo.3|.3odmdmddo3.5|..ommdo..mbo.6|.odo3.3o3.6|.oo.15|.18');

const BLUE_TONGUE = rle('.11o3.4|.10obwmo.3|.9omsebo.3|.6o5mmbso..|.5obhhsm5d..|.4obhm4ssmo3.|.3ombmsmmddmddo..|.3omdmd.3mdo.4|..oodmmd.3mbo.4|.odm4o.3mdo.4|..ood3mo..o3.4|.3o4.11');

const BLUE_SLEEP = rle('.18|.6o7.5|.4oobhhsmddoo.3|.3obhsmmssmd3o..|..odmmd3mddmddo..|..ood4mddmddoo..|.3o12.3');

// ---------- Golden Dart Frog (17x11) ----------
const YELLOW_FROG_LEGEND: Record<string, string> = {
  o: '#301c07',
  d: '#a65c12',
  m: '#eba021',
  b: '#ffd24a',
  h: '#fff3a8',
  s: '#3a2009',
  w: '#ffffff',
};

const YELLOW_IDLE = rle('.10o3.4|.9obwmo.3|.8omsebo.3|.5o5mbbo.3|.4obhhsm3do.3|.3obhm3ssmmo.3|..ombmdmdmddo.4|..omdd.3mdo.5|.ood3.3mbo.5|..oommo..o3.5|.3o3.11');

const YELLOW_BLINK = rle('.10o3.4|.9obbmo.3|.8omddbo.3|.5o5mbbo.3|.4obhhsm3do.3|.3obhm3ssmmo.3|..ombmdmdmddo.4|..omdd.3mdo.5|.ood3.3mbo.5|..oommo..o3.5|.3o3.11');

const YELLOW_CROUCH = rle('.17|.10o3.4|.9obwmo.3|.5o4msebo.3|.3oobhhsm3bo.3|..obhsmssmddo.4|.oodmdmddmdo.5|..o4mbo3.6|.17');

const YELLOW_LEAP = rle('.11o3.3|.10obwmo..|.9omsebo..|.6o4mbbo.3|.5obhhsm3o.3|.3oommssmddo.4|..odmdmddoo.6|.ommdo..mbo.6|.o3.4o3.6');

const YELLOW_SLEEP = rle('.17|.5o7.5|.3oobhhsmddoo.3|..obhsmssmd3o.3|.odmmddmdmmddo.3|.ood4md3oo.4|..o11.4');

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

const TREEFROG_SLEEP = rle('.18|.6o8.4|.4oob3c5o.3|.3ob6m5o..|..om5aammd3o..|..offd3ffd4o.3|.3o11.4');

const TREEFROG_AWAKE = rle('.10o3.5|.9orrpo.4|.8orwpbo.4|.5o4mmbbo.4|.4ob6mmdo.3|.3obm4aammdo.3|..om4ddmmddo.4|..ood3o..mdo.5|.3offoo..ffo.5|.4oo.4oo.6');

// ---------- Multi-Head Venus Flytrap (26x20, 4 distinct real jaw-closing frames, layered rosette & nectar glands) ----------
const FLYTRAP_LEGEND: Record<string, string> = {
  o: '#0c1f12',
  d: '#1a4726',
  g: '#2c6f37',
  l: '#54ad49',
  h: '#8ee365',
  c: '#d2fa92',
  r: '#a61f38',
  p: '#e34966',
  m: '#ff8299',
  y: '#ffe17d',
  b: '#1c1411',
};

const FLYTRAP_OPEN = rle('..c.c.11c.c.7|.olpcho.7ohcplo.6|.ormrpo.7oprrmo.6|.orprplo.5olprpro.c.c..|..orprpgo.3ogprpro.olpco.|.3ohlygho.ohgylho..ormpo.|.4ooghgo.ogghoo.3orlpo.|.6ogho.ohgo.5oghgo.|.7oghodgo.7ogo..|.7oglhlgo.7ogo..|.4cc.oghhggo..c.c..ogo..|.3olrooghhggo.orpro.ogo..|.3ormpoghhggoorprroolgo..|.4ohlgghg3oolghgolgo.3|.4oolg11lggo.4|..o3llghhg6hhgllo3..|.olhg4dg7dg4hhlo.|..o4ddg4lg4ddo4.3|.5o4llhhllo4.7|.8o8.10');

const FLYTRAP_SNAP = rle('.26|.3c.c.7c.c.10|..olpco.5ocplo.9|..ormrpo.3oprrmo.9|.3olrpho.ohprlo.3c.c.4|.3ohllgoogllho.3olpco.3|.4ooghhg3hoo.3ormpo.3|.6oghlhgo.5olrpo.3|.7oghgo.6oghgo.3|.4c..oglgo..c.4ogo.4|.3olrooghgo.orpo..ogo.4|.3ormpoghgooprro..ogo.4|.4ohloghgoohggo.olgo.4|.4oolgghg4lggolgo.5|.4oolg11lggo.4|..o3llghhg6hhgllo3..|.olhg4dg7dg4hhlo.|..o4ddg4lg4ddo4.3|.5o4llhhllo4.7|.8o8.10');

const FLYTRAP_CLOSED = rle('.26|.4c.c.c.c.c.c.11|.3olhgmbbmghlo.11|.3oglprrprplgo.11|.4og3hhg3o.5c.c.c..|.5ooghggoo.5olprplo.|.6oghhgo.6oglhlgo.|.6oghlgo.7oghgo..|.7oghgo.7ogo.4|.4c.c.c.c.c.6ogo.4|.3olhgr3ghlo.5ogo.4|.3ogllgghgglgo.3olgo.4|.4og8o.4olgo.4|.4oolgghg3oo.3lgo.5|.4oolg11lggo.4|..o3llghhg6hhgllo3..|.olhg4dg7dg4hhlo.|..o4ddg4lg4ddo4.3|.5o4llhhllo4.7|.8o8.10');

const FLYTRAP_DIGEST = rle('.26|.4c.c.c.c.c.c.11|.3olhgprrpgylo.11|.3oglprmmrplgo.11|.4og3hhg3o.5c.c.c..|.5ooghggoo.5olpghpo.|.6oghhgo.6oglhlgo.|.6oghlgo.7oghgo..|.7oghgo.7ogo.4|.4c.c.c.c.c.6ogo.4|.3olhgprrghlo.5ogo.4|.3ogllgghgglgo.3olgo.4|.4og8o.4olgo.4|.4oolgghg3oo.3lgo.5|.4oolg11lggo.4|..o3llghhg6hhgllo3..|.olhg4dg7dg4hhlo.|..o4ddg4lg4ddo4.3|.5o4llhhllo4.7|.8o8.10');

// ---------- Zebra-Banded Bromeliad 3-Layer Pocket (28x18, 4-step leaf shading & crimson heart) ----------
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

const BROM_BACK = rle('.11o3..o3.9|.4o3.3opkkoohbmo.3o3..|..oohbmo..orkkpobm3o.ohbmo.|..odmbmbo.oorrpporbbmmbmbdo.|.3odmb3o3kppkppmmbmmbddo.|.4ooddmbmr8bm3ddo..|.6oodmmppr4ppmmddoo.3|.7odmmddr4ddmmddo.4|.8od13o.5|.9o13.6');

const BROM_WATER = [
  '..........wwwwwwww..........',
  '.........wwwwwwwwww.........',
];

const BROM_FRONT = rle('.5oo.14oo.5|..oohbm3o.8om3bhoo..|.ohhbm4d3o5ddm4bhho.|..ood3mmbd8bmmd4o..|.5o4d10o4.5|.8o4d4o4.8');

// ---------- Spring Dendrobium Orchid Blooming Cluster (24x19, layered petals & gold lip) ----------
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

const ORCHID_CLUSTER = rle('.6p5.13|.4ppw4rpp.3p5.3|.3pwwr5mpp.pw4rp..|.3pwwrmggmrpp.pwrmgrp..|.4ppmmrmmpp.3ppmmpp..|.6ppspp.7sp.4|.4p6.3p5.sp.3|..ppw4rpp.pw4rps.4|.pwwr5mppwrmggmrp.s..|.pwwrmggmrp.ppmmrmpp.s..|..ppmmrmmpp.4sp..ss.3|.4p3spp.5ss.ss.4|.6ss.7sl3s.4|.6ss..oo..osh3so.3|.5olhhloso.oshlso.4|.4oh4ls3o.osso.5|.4osl4s3oosso.6|.5o3s7o.8|.8oosso.11');

// ---------- Understory Fittonia Cluster (18x11, NEW!) ----------
const FITTONIA_LEGEND: Record<string, string> = {
  o: '#08140d',
  d: PALETTE.fittonia.dark,
  m: PALETTE.fittonia.mid,
  p: PALETTE.fittonia.veinPink,
  c: PALETTE.fittonia.veinMint,
};

const FITTONIA = rle('.4o4.4o3.3|..oodmpdoo.odmpdo.|.odmpcpmmdodmcpdo.|.odmmd3moodmmdo..|..o3ddo5ddo.3|.o4mdo5mdoo..|odmpcmmdo3dmpcmmd|odmmd3o.3odmmddo|.ood3o.5ooddo.|..o4.7o3..');

// ---------- Bogwood Shelf Fungi (10x6, NEW!) ----------
const SHELF_LEGEND: Record<string, string> = {
  o: '#24150e',
  d: '#754e32',
  m: '#ba8d5f',
  h: '#ebd2a7',
};

const SHELF_FUNGI = rle('..o6..|.oh4mdo.|.od4mdo.|..o6..|.4o5.|.3oh3md.');

// ---------- Velvet Jewel Orchid (22x14, glowing golden lightning veins) ----------
const JEWEL_LEGEND: Record<string, string> = {
  o: '#060908',
  d: '#101c16',
  m: '#1c3024',
  b: '#2e4a37',
  g: '#d9b54a',
  s: '#fff299',
};

const JEWEL_BASE = rle('.7o5.10|.5oom5oo.3o4.|.3oomb6mmo.om4o|..oomb3mddb3m3bmbbo|..odm3d4m5ddmmdo|..o3mddo4d5mmdo.|.oombbmmo5mb4mmo.|omb6m3omb6mmo|om3d3m3o3md3m3do|.ood5o.4ood4o..|..o6.6o5.3');

const JEWEL_VEINS = rle('.22|.7g5.10|.5gsg.3gsg.4g3.|.4gsg.5gsg..gsg..|.5gg.7g4.4|.22|.4g3.7g4.4|.gsg..gsg.3gsg..gsg..|..gg.3gg.4gg.3g.3|.22|.22');

// ---------- Finer Bioluminescent Mushrooms ----------
const MUSH_CYAN_LEGEND: Record<string, string> = {
  o: '#071c21',
  s: '#4f7370',
  d: PALETTE.bio.cyanDeep,
  m: PALETTE.bio.cyanMid,
  b: PALETTE.bio.cyanCore,
};

const MUSH_CYAN = rle('.5o6.6|.3oodm3b3o.4|..odmmb6mdo..|..od11o..|.4o3sso..o4.|.4o3sso.odmbbo|..o4dssoodb4o|.odmbmos4d4o.|.ob4osso..oso..|.od4osso..oso..|.3ososs.4oso..|.3ososs.4o3..|.3o6.8');

const MUSH_AMBER_LEGEND: Record<string, string> = {
  o: '#291408',
  s: '#73563c',
  d: PALETTE.bio.amberDeep,
  m: PALETTE.bio.amberMid,
  b: PALETTE.bio.amberCore,
};

const MUSH_AMBER = rle('.4o6.4|..oodm3b3o..|.odmmb6do.|.od10o.|.3o3sso.o4|.3o3ssoodmbo|.3o3ssoob3o|.3o3sso..oso|.3o3sso..oso|.3o10.');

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

const ISO_WALK_A = rle('..o7.3|.om3dmdmo..|om3dmdmdyoo|omdmdmdmyeyo|.o5hhyhho|..l.l..l..l.');

const ISO_WALK_B = rle('..o7.3|.om3dmdmo..|om3dmdmdyoo|omdmdmdmyeyo|.o5hhyhho|.3l.l..l.3');

const ISO_FRONT = rle('..o6.4|.om3dmmo.3|ommdyhydmo..|oddyeyeydo..|.ooyh3yoo..|..l.l.l.l.3');

const ISO_BALL = rle('..o5.5|.om4do.4|ommydmdmo.3|omdyemdmo.3|.omddmmdo.3|..o6.4');

const SNAIL_LEGEND: Record<string, string> = {
  o: '#362109',
  d: '#9c5d19',
  m: '#d9932b',
  b: '#f7ca57',
  h: '#fff0a6',
  f: '#edd6a4',
};

const SNAIL_GLIDE = rle('..o5.4|.ohhbmdo.3|obhm3do.3|obmmdmdo..f|od4mdo.f.|.o6f3.|.of8o|..o8.');

const SNAIL_FRONT = rle('..o5.4|.ohhbmdo.3|obhm3do.3|omddmdmo.3|..o4.5|.f.4f.4|.of5o.3|..o5.4');

const SNAIL_TUCK = rle('..o5.4|.ohhbmdo.3|obhm3do.3|obmmdmdo.3|od4mdo.3|.o7.3|.11|.11');

const SHRIMP_LEGEND: Record<string, string> = {
  o: '#59121b',
  d: '#9e212e',
  m: '#dc3b4b',
  b: '#ff7a82',
  e: '#0d0808',
  a: '#ffa8ac',
  l: '#f0898d',
};

const SHRIMP_A = rle('.8a3.|..o6mbba|.obm3dmmeeo|odmo4..oo.|.o..l..l.4');

const SHRIMP_B = rle('.8a3.|..o6mbba|.obm3dmmeeo|odmo4..oo.|..l..l..l.3');

const SHRIMP_FLEE = rle('.7a3..|.3o4mbba.|..obmmdmmeo.|.odmo3.oo..|.o.l.l.6');

const TETRA_LEGEND: Record<string, string> = {
  o: '#0c2330',
  c: '#54f9ff',
  w: '#c4fbff',
  r: '#ff2b47',
  e: '#060c12',
  f: '#85cedb',
};

const TETRA_A = rle('.5w.6|roowc3ewo..|o3r3c3oo.|r.3w..f.4');

const TETRA_B = rle('.5w.6|.oowc3ewo..|roor3c3oo.|.o..w..f.4');

const BRUSH_LEGEND: Record<string, string> = {
  o: '#070a0b',
  d: '#1b2226',
  m: '#313d42',
  h: '#62767d',
  p: '#496e52',
};

const BRUSH_BODY = rle('.o10.|oh10o|om10o|omd8mo|od10o|op10o|.o10.');

// ---------- Monstera Fenestrated Leaves (24x20, 4-step leaf shading & fenestration ribs) ----------
const MONSTERA_LEGEND: Record<string, string> = {
  o: PALETTE.foliage.shadow,
  d: PALETTE.foliage.dark,
  m: PALETTE.foliage.mid,
  b: PALETTE.foliage.bright,
  l: PALETTE.foliage.lit,
  r: PALETTE.foliage.rim,
};

const MONSTERA_CLUSTER = rle('.6o7.11|.4oolr6loo.8|.3ol3bb.bbl3ro.7|..olbm3bmbm3blro.6|.obmm.mmbl6mdo.6|.obmm.mmb4m3ddo.6|odmb4.4bm3ddo.6|odmbbmm.mmbbmmd4o.5|.odm5bbmmd4o.o4..|..odm6d4oo.obllro.|.3o4d4o3..olb3mdo|.5oo.o.oo.3obmm.mbdo|.5od..o.5obmb..mdo|.5om..o.4odmm.m3do|.5om..o.4odm4ddo.|.5od..o.5ood4o..|.6o..o.7oo.o.3|.6o..o.10o.3|.7oo.11o.3|.20o.3');

// ---------- Hanging Nepenthes Pitcher Trap (12x20, 4-step volume shading) ----------
const PITCHER_LEGEND: Record<string, string> = {
  o: PALETTE.pitcher.shadow,
  d: PALETTE.foliage.dark,
  b: PALETTE.pitcher.body,
  m: PALETTE.foliage.lit,
  g: PALETTE.foliage.bright,
  s: PALETTE.pitcher.spot,
  l: PALETTE.pitcher.lip,
  h: PALETTE.pitcher.honey,
};

const PITCHER_FRAME = rle('.5oo.5|.5og.5|.4ogo.5|.3ogoo.5|.3og.7|.3og.o4..|..o3lh4lo|..ol8o|..omllbbllso|.omb3sb3do|.ombssb3sdo|.ommbsbsbbdo|.obssb4sdo|.oobbsbbddoo|..ob3ssddo.|..oobbssdoo.|.3oobbddo..|.4o5.3|.12|.12');

// ---------- Mini Crimson-Gold Bromeliad Rosette (14x10) ----------
const BROM_MINI_LEGEND: Record<string, string> = {
  o: PALETTE.ruby.deep,
  d: PALETTE.ruby.dark,
  m: PALETTE.ruby.mid,
  b: PALETTE.ruby.bright,
  g: PALETTE.ruby.glow,
  y: PALETTE.orchid.gold,
};

const BROM_MINI_FRAME = rle('.5oggo.5|..o3gbbgo3..|.obmmbyybmmbo.|odmmbyybybmmdo|.odmmb4mmdo.|o3d9oo|ommdm5dmmbo|.o4d4o4.|.14|.14');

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

const LOTUS_PAD_FRAME = rle('.6owwo.6|.5op4o.5|..o5ddo4.3|.ol4b4mmdo..|ol3b4mm.d3o.|om3b3m3d5.|.ood8o4.|..o11.3|.16');

// ---------- Iridescent Blue Morpho Butterfly (14x11, 4-step shimmer) ----------
const MORPHO_LEGEND: Record<string, string> = {
  o: PALETTE.morpho.edge,
  d: PALETTE.morpho.deep,
  b: PALETTE.morpho.bright,
  g: PALETTE.morpho.glint,
  w: PALETTE.morpho.white,
};

const MORPHO_OPEN = rle('.o3.6o3.|owbbo.4obbwo|obggbo..obggbo|obgbbdoodbbgbo|owdb3ddb3dwo|.oodbd4bdoo.|.obgbd4bgbo.|owdb3ddb3dwo|.ood3ood3oo.|..o3.4o3..|.14');

const MORPHO_MID = rle('.4oo..oo.4|.3owb..bwo.3|.3obg..gbo.3|.3obgddbgo.3|.3odbddbbdo..|.4ood3oo.3|.4obgdbo.4|.3owbddbdwo..|.4o6.4|.14|.14');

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
