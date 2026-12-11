import {
  formatMutationStory,
  translateMutationTag,
  type HeroRecord,
} from './HeroBiographies';

export type InspectCategory =
  | '两栖生灵'
  | '水中精灵'
  | '沉水植物'
  | '陆附奇花'
  | '自然造景';

export interface InspectProfile {
  id: string;
  nameCn: string;
  category: InspectCategory;
  tagline: string;
  careTip: string;
}

export const INSPECT_CATALOG: readonly InspectProfile[] = [
  // 两栖生灵 (7)
  {
    id: 'vampire_crab',
    nameCn: '吸血鬼小泽蟹',
    category: '两栖生灵',
    tagline: '金瞳紫螯的水陆巡行者，喜欢在湿润岩岸边举钳探路。',
    careTip: '留出湿润石岸与躲避石缝，偶尔喂一点虾粮即可活力满满。',
  },
  {
    id: 'fire_newt',
    nameCn: '东方红腹蝾螈',
    category: '两栖生灵',
    tagline: '墨绿脊背配赤焰腹纹，既能在水中优雅游弋也能爬石晒背。',
    careTip: '保持清凉洁净水体与可攀爬的湿滑木石斜坡。',
  },
  {
    id: 'stiphodon_goby',
    nameCn: '攀岩吸盘虾虎',
    category: '两栖生灵',
    tagline: '自带腹鳍吸盘的岩壁小精灵，专爱贴着瀑布湿石啃食藻苔。',
    careTip: '瀑布水流越大它越欢实，还能顺便帮你清理石面褐藻。',
  },
  {
    id: 'cobalt_dart',
    nameCn: '钴蓝箭毒蛙',
    category: '两栖生灵',
    tagline: '宝石般湛蓝的小雨林居民，白日爱在积水凤梨与苔石间跳跃。',
    careTip: '定期喷雾保持林间润泽，轻点它还会乖巧鸣叫互动。',
  },
  {
    id: 'golden_dart',
    nameCn: '黄金箭毒蛙',
    category: '两栖生灵',
    tagline: '阳光般的金黄身影，总爱蹲守在沉木高处俯瞰整座溪谷。',
    careTip: '保持温暖湿润与小飞虫投喂，活力会明显提升。',
  },
  {
    id: 'treefrog',
    nameCn: '红眼绿树蛙',
    category: '两栖生灵',
    tagline: '白天蜷在宽叶背面打盹，入夜后悄然睁开红宝石双眼。',
    careTip: '夜晚切换柔光模式更容易看到它舒展四肢的萌态。',
  },
  {
    id: 'glass_frog',
    nameCn: '透明玻璃蛙',
    category: '两栖生灵',
    tagline: '只在洁净湿润的静夜现身，透过半透明腹壁可见微闪心跳。',
    careTip: '保持高湿度与高洁净度，夜幕降临后就能与它不期而遇。',
  },
  {
    id: 'day_gecko',
    nameCn: '霓虹蓝尾日行守宫',
    category: '两栖生灵',
    tagline: '栖息在立体背板与高处沉木立面的翠绿精灵，拖着一抹电光蓝尾利落巡墙。',
    careTip: '纯日行需投喂，往背板高处投放果蝇能看它飞扑捕食；入夜后会找高处岩缝安静入睡。',
  },
  {
    id: 'tree_snail',
    nameCn: '雨林糖果树蜗',
    category: '两栖生灵',
    tagline: '背着粉白糖果旋纹小壳的背板净手，偏爱在喷雾后或静夜里沿湿苔漫步。',
    careTip: '自持型不需额外投喂，啃食背板微菌膜并抑制白霉；白天偏干时会半缩进苔缝打盹。',
  },

  // 水中精灵 (5)
  {
    id: 'tetra',
    nameCn: '红绿灯鱼',
    category: '水中精灵',
    tagline: '自带虹彩蓝红侧线的群游小鱼，随瀑布细流轻轻穿梭水草丛。',
    careTip: '水色清澈、水流柔和时群游队形最为舒展。',
  },
  {
    id: 'cherry_shrimp',
    nameCn: '极火樱花虾',
    category: '水中精灵',
    tagline: '红宝石般的小清道夫，整日勤恳修剪枯叶与残渣。',
    careTip: '水草茂密能给它们提供安心脱壳与觅食的庇护所。',
  },
  {
    id: 'mystery_snail',
    nameCn: '黄金神秘螺',
    category: '水中精灵',
    tagline: '缓慢巡游缸壁与沉木的温和净手，最擅长清理初生白菌膜。',
    careTip: '遇到沉木泛白菌丝时，它是最可靠的天然小帮手。',
  },
  {
    id: 'rubber_isopod',
    nameCn: '橡皮鸭等足虫',
    category: '水中精灵',
    tagline: '顶着呆萌小黄脸的陆地分解者，默默把落叶化作苔藓养分。',
    careTip: '保留几片枯叶与湿润苔藓软垫，它们会日夜辛勤翻土。',
  },
  {
    id: 'morpho',
    nameCn: '蓝闪蝶',
    category: '水中精灵',
    tagline: '如流动蓝丝绒般的访客，偏爱在石斛兰盛放的晴日翩然降临。',
    careTip: '在古木枝头种一株石斛兰，白天就更容易招引它停落。',
  },
  {
    id: 'glow_limpet',
    nameCn: '夜光溪螺',
    category: '水中精灵',
    tagline: '源自新西兰清溪的淡水发光帽贝（Latia neritoides），唯一已知能主动生物发光的淡水螺类。',
    careTip: '昼伏夜出、自持刮食岩面与底床藻膜；夜间轻点它的半透明小壳会绽出一缕翡翠绿萤光。',
  },

  // 沉水植物 (6)
  {
    id: 'rotala',
    nameCn: '红宫廷',
    category: '沉水植物',
    tagline: '强力吸肥的净水先锋，充足光照下顶芽会染上浓郁绯红。',
    careTip: '水色发绿或养分偏多时，多插几株红宫廷最有效。',
  },
  {
    id: 'vallisneria',
    nameCn: '螺旋苦草',
    category: '沉水植物',
    tagline: '飘逸丝带般的沉水长草，随溪流轻摆并牢牢稳固底层泥沙。',
    careTip: '适合种在瀑布下游水流区，能显著柔化水波冲击。',
  },
  {
    id: 'anubias',
    nameCn: '小水榕',
    category: '沉水植物',
    tagline: '厚革质深绿阔叶，不挑光线且坚韧耐啃，虾类最爱躲在叶下。',
    careTip: '卡在沉木与青龙石缝隙即可自在扎根生长。',
  },
  {
    id: 'marimo',
    nameCn: '绿藻球',
    category: '沉水植物',
    tagline: '绒呼呼的圆润绿球，在光足时会冒出细密晶莹的氧气泡。',
    careTip: '轻点翻动一下它，能帮助整颗球体受光均匀保持翠绿。',
  },
  {
    id: 'dwarf_baby_tears',
    nameCn: '矮珍珠',
    category: '沉水植物',
    tagline: '贴地蔓延的迷你水草草坪，像为溪底铺上一层翡翠细绒毯。',
    careTip: '需要充足照明才能紧凑爬行成毯。',
  },
  {
    id: 'ludwigia',
    nameCn: '红丁香',
    category: '沉水植物',
    tagline: '叶面翠绿叶背绯红的挺水两栖茎草，剪枝扦插极易成活。',
    careTip: '长得太高时用修剪刀剪下插到空位，很快又是一丛新景。',
  },

  // 陆附奇花 (9)
  {
    id: 'bromeliad',
    nameCn: '绯红积水凤梨',
    category: '陆附奇花',
    tagline: '莲座叶杯天然蓄满雨水，是箭毒蛙泡澡与孵化小蝌蚪的摇篮。',
    careTip: '经常喷雾能保持叶杯水满，繁育出可爱的小蝌蚪。',
  },
  {
    id: 'orchid',
    nameCn: '春石斛兰',
    category: '陆附奇花',
    tagline: '附生于高枝的清雅兰花，花开时常能引来蓝闪蝶驻足。',
    careTip: '喜欢散射柔光与适度湿润空气，切忌积水烂根。',
  },
  {
    id: 'venus_flytrap',
    nameCn: '捕蝇草',
    category: '陆附奇花',
    tagline: '长着纤细睫毛的奇趣食虫草，对飞过的小果蝇格外敏感。',
    careTip: '保持高光与微酸湿润环境，不要频繁用手指逗弄叶夹。',
  },
  {
    id: 'pitcher_plant',
    nameCn: '猪笼草',
    category: '陆附奇花',
    tagline: '垂挂着精巧小蜜瓶的藤本奇花，自带热带雨林野趣。',
    careTip: '喜欢高湿温暖与柔和阳光，瓶内留有少量自然露水即可。',
  },
  {
    id: 'monstera',
    nameCn: '迷你龟背竹',
    category: '陆附奇花',
    tagline: '带着天然裂叶窗格的热带绿植，为下方苔藓遮挡出温柔斑驳光影。',
    careTip: '耐阴好养，叶片积尘时喷一点水雾就能重新油亮。',
  },
  {
    id: 'fittonia',
    nameCn: '红脉网纹草',
    category: '陆附奇花',
    tagline: '深绿叶面上绘着精致银红脉络，是林间湿度最诚实的晴雨表。',
    careTip: '叶子略垂说明空气偏干了，及时喷雾很快就会重新挺立。',
  },
  {
    id: 'glow_mushroom',
    nameCn: '夜光微菌菇',
    category: '陆附奇花',
    tagline: '只在夜色与高湿木缝中悄悄萌发的迷你荧光伞菌。',
    careTip: '切到夜晚模式，能欣赏到它如萤火般的幽蓝微光。',
  },
  {
    id: 'moss',
    nameCn: '大灰藓',
    category: '陆附奇花',
    tagline: '贴合木石蔓延的绒绿苔毯，锁住湿气也为蛙类提供柔软落脚垫。',
    careTip: '每天轻喷晨露即可长出厚实绒感，避免长时间暴晒烘干。',
  },
  {
    id: 'fern_vine',
    nameCn: '垂吊羽蕨蔓',
    category: '陆附奇花',
    tagline: '自缸顶轻盈垂落的柔韧蕨蔓，叶片凝结晨露后会滴落小溪。',
    careTip: '保持空气润泽，能让新芽一直保持嫩绿舒展。',
  },

  // 自然造景 (4)
  {
    id: 'driftwood',
    nameCn: '沉木骨架',
    category: '自然造景',
    tagline: '浸泡后缓慢释出柔和琥珀茶色，营造原生雨林溪流质感。',
    careTip: '初期若泛出轻微白丝菌膜属正常现象，多通风或加神秘螺即可退去。',
  },
  {
    id: 'seiryu_stone',
    nameCn: '青龙奇石',
    category: '自然造景',
    tagline: '带有冷峻白脉纹的天然山石，为雨林缸撑起陡峭峡谷轮廓。',
    careTip: '石缝最适合塞入小水榕与大灰藓，很快就能长出岁月感。',
  },
  {
    id: 'lava_cave',
    nameCn: '火山溶洞',
    category: '自然造景',
    tagline: '多孔疏松的天然火山岩，能藏住海量有益净水菌群与小虾庇护所。',
    careTip: '孔隙越多净水越稳，也是吸盘虾虎最喜欢的攀爬地盘。',
  },
  {
    id: 'waterfall',
    nameCn: '溪流瀑布',
    category: '自然造景',
    tagline: '整座微境的心脏，日夜叮咚奔流为水体源源不断注入新鲜活氧。',
    careTip: '发现鱼虾浮头时，去控制中心把瀑布水流调大一档即可缓解。',
  },
];

const INSPECT_ALIAS: Record<string, string> = {
  cobalt_frog: 'cobalt_dart',
  golden_frog: 'golden_dart',
  shrimp: 'cherry_shrimp',
  snail: 'mystery_snail',
  isopod: 'rubber_isopod',
  crab: 'vampire_crab',
  newt: 'fire_newt',
  goby: 'stiphodon_goby',
  limpet: 'glow_limpet',
};

export function getInspectProfile(id: string): InspectProfile {
  const key = INSPECT_ALIAS[id] ?? id;
  for (let i = 0; i < INSPECT_CATALOG.length; i++) {
    if (INSPECT_CATALOG[i].id === key) {
      return INSPECT_CATALOG[i];
    }
  }
  return {
    id: key || 'unknown',
    nameCn: '微境风物',
    category: '自然造景',
    tagline: '雨林微境中自然共生的一隅景致，静静守护着生态节律。',
    careTip: '保持温湿度温和稳定，就能看到它最自然的状态。',
  };
}

export function formatTapInspectCard(
  profile: InspectProfile,
  heroBio?: HeroRecord
): { title: string; subtitle: string; badge?: string } {
  if (heroBio) {
    const mutBadge = heroBio.mutationTag
      ? translateMutationTag(heroBio.mutationTag)
      : profile.category;
    const subtitle = heroBio.mutationTag
      ? formatMutationStory(heroBio.mutationTag)
      : profile.tagline;
    return {
      title: `${profile.nameCn} · ${heroBio.name} (F${heroBio.gen})`,
      subtitle,
      badge: mutBadge,
    };
  }

  return {
    title: profile.nameCn,
    subtitle: profile.tagline,
    badge: profile.category,
  };
}
