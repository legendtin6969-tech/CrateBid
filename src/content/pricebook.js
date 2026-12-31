// Global public market reference book. Shared across all venues and buyers.
// Never computes a specific lot's value or reveals hidden cargo truth.

export const PRICE_GROUPS = ['全部', '家具家电', '车行工具', '摄影影音', '古董收藏', '杂项配件']

export const CLUE_DIMENSIONS = ['类别', '年代', '真伪', '齐全', '损坏', '数量', '价位']

export const PRICE_BOOK = {
  // 家具家电
  chair: {
    id: 'chair', name: '皮革扶手椅（老款）', group: '家具家电', unit: '把', modelKind: 'chair',
    tiers: {
      broken: { label: '仿皮/裂口', range: [20, 40], mid: 25 },
      repair: { label: '待修', range: [120, 220], mid: 160 },
      good: { label: '老皮良好', range: [250, 600], mid: 400 },
      collector: { label: '名师初代', range: [700, 1200], mid: 950 }
    },
    specialtyRoles: ['trader', 'restorer'],
    specialtyTip: '翻缝口看底料，海绵订钉多为新仿。'
  },
  cabinet: {
    id: 'cabinet', name: '木制抽屉柜', group: '家具家电', unit: '台', modelKind: 'cabinet',
    tiers: {
      broken: { label: '受潮/拼装', range: [40, 90], mid: 60 },
      repair: { label: '待修', range: [140, 280], mid: 200 },
      good: { label: '良好', range: [320, 650], mid: 480 },
      collector: { label: '整套原柜', range: [800, 1400], mid: 1050 }
    },
    specialtyRoles: ['trader', 'restorer'],
    specialtyTip: '榫肩和抽屉底板最难做旧。'
  },
  chest: {
    id: 'chest', name: '手工漆木箱', group: '家具家电', unit: '只', modelKind: 'chest',
    tiers: {
      broken: { label: '掉漆/礼品箱', range: [40, 110], mid: 70 },
      repair: { label: '待补角', range: [220, 420], mid: 320 },
      good: { label: '良好', range: [500, 950], mid: 720 },
      collector: { label: '早期原箱', range: [1100, 2000], mid: 1500 }
    },
    specialtyRoles: ['restorer', 'curator', 'scholar'],
    specialtyTip: '平铜丝印花多为后仿，堆漆包角才值钱。'
  },
  fan: {
    id: 'fan', name: '台扇（复古/老式）', group: '家具家电', unit: '台', modelKind: 'fan',
    tiers: {
      broken: { label: '仿古坏件', range: [10, 30], mid: 10 },
      repair: { label: '待修老扇', range: [50, 95], mid: 75 },
      good: { label: '良好老扇', range: [90, 220], mid: 150 },
      collector: { label: '初版全铜', range: [320, 620], mid: 450 }
    },
    specialtyRoles: ['technician', 'mechanic'],
    specialtyTip: '塑料合壳底座基本是新做的装饰货。'
  },
  radio: {
    id: 'radio', name: '台式收音机', group: '家具家电', unit: '台', modelKind: 'radio',
    tiers: {
      broken: { label: '坏机/拼装', range: [25, 65], mid: 40 },
      repair: { label: '待修', range: [120, 260], mid: 180 },
      good: { label: '良好', range: [300, 600], mid: 440 },
      collector: { label: '电台留样', range: [750, 1300], mid: 980 }
    },
    specialtyRoles: ['technician', 'photographer'],
    specialtyTip: '后贴塑料频率表一掀就知道。'
  },
  typewriter: {
    id: 'typewriter', name: '机械打字机', group: '家具家电', unit: '台', modelKind: 'typewriter',
    tiers: {
      broken: { label: '卡键/干裂', range: [15, 45], mid: 25 },
      repair: { label: '待修', range: [50, 110], mid: 80 },
      good: { label: '能用良好', range: [90, 220], mid: 140 },
      collector: { label: '报社原装', range: [350, 720], mid: 520 }
    },
    specialtyRoles: ['horologist', 'trader'],
    specialtyTip: '色带发白、键杆卡死就得算修工。'
  },
  sewing: {
    id: 'sewing', name: '机械缝纫机', group: '家具家电', unit: '台', modelKind: 'sewing',
    tiers: {
      broken: { label: '坏仿机', range: [30, 80], mid: 50 },
      repair: { label: '待修', range: [140, 300], mid: 210 },
      good: { label: '良好', range: [320, 620], mid: 450 },
      collector: { label: '工场长臂', range: [750, 1350], mid: 1000 }
    },
    specialtyRoles: ['mechanic', 'restorer', 'horologist'],
    specialtyTip: '断皮带还好换，压脚弯了才费钱。'
  },
  console: {
    id: 'console', name: '小型电脑终端', group: '家具家电', unit: '台', modelKind: 'console',
    tiers: {
      broken: { label: '空壳/裂屏', range: [30, 90], mid: 55 },
      repair: { label: '待修', range: [180, 360], mid: 260 },
      good: { label: '良好', range: [420, 800], mid: 600 },
      collector: { label: '机房原装', range: [900, 1650], mid: 1200 }
    },
    specialtyRoles: ['technician', 'trader'],
    specialtyTip: '看背部接口是不是实件，别信贴纸。'
  },
  kitchenware: {
    id: 'kitchenware', name: '厨房杂件（一箱）', group: '杂项配件', unit: '箱', modelKind: 'teapot',
    tiers: {
      broken: { label: '磕损旧货', range: [10, 35], mid: 24 },
      repair: { label: '普通成套', range: [40, 75], mid: 55 },
      good: { label: '品相完好', range: [80, 160], mid: 115 },
      collector: { label: '老窑成套', range: [190, 380], mid: 270 }
    },
    specialtyRoles: ['trader'],
    specialtyTip: '缺口、掉釉的水壶基本按旧杂货走。'
  },

  // 车行工具
  bicycle: {
    id: 'bicycle', name: '成人自行车（钢架老款）', group: '车行工具', unit: '辆', modelKind: 'bicycle',
    tiers: {
      broken: { label: '坏/拆件', range: [25, 60], mid: 40 },
      repair: { label: '待修', range: [110, 210], mid: 150 },
      good: { label: '良好', range: [280, 460], mid: 350 },
      collector: { label: '收藏级', range: [550, 900], mid: 700 }
    },
    specialtyRoles: ['mechanic', 'salvager'],
    specialtyTip: '27×1¼ 窄胎是成人公路车，整车约15kg。'
  },
  motorcycle: {
    id: 'motorcycle', name: '摩托车（老款）', group: '车行工具', unit: '辆', modelKind: 'bike',
    tiers: {
      broken: { label: '坏/拆件', range: [220, 420], mid: 300 },
      repair: { label: '待修', range: [700, 1200], mid: 900 },
      good: { label: '良好', range: [1700, 2800], mid: 2200 },
      collector: { label: '收藏级', range: [3800, 6200], mid: 5000 }
    },
    specialtyRoles: ['mechanic', 'salvager'],
    specialtyTip: '连木箱至少150kg，轻箱绝不可能是整车。'
  },
  moto_hub: {
    id: 'moto_hub', name: '摩托轮毂（单只）', group: '车行工具', unit: '只', modelKind: 'wheel',
    tiers: {
      broken: { label: '副厂件', range: [25, 60], mid: 40 },
      repair: null,
      good: { label: '原厂件', range: [110, 200], mid: 150 },
      collector: null
    },
    specialtyRoles: ['mechanic', 'salvager', 'jeweler'],
    specialtyTip: '铸字模糊且无胎，多半是副厂单件。'
  },
  workbench: {
    id: 'workbench', name: '钳工台（带台钳）', group: '车行工具', unit: '台', modelKind: 'bench',
    tiers: {
      broken: { label: '空架/坏', range: [25, 60], mid: 40 },
      repair: { label: '待修', range: [80, 130], mid: 100 },
      good: { label: '良好整台', range: [140, 230], mid: 180 },
      collector: null
    },
    specialtyRoles: ['mechanic', 'salvager'],
    specialtyTip: '台脚压进托盘才像装了重台钳的整台。'
  },
  tool_set: {
    id: 'tool_set', name: '成套手工具（一抽屉）', group: '车行工具', unit: '抽', modelKind: 'kit',
    tiers: {
      broken: { label: '散件', range: [15, 45], mid: 30 },
      repair: { label: '半套', range: [50, 95], mid: 70 },
      good: { label: '整套', range: [95, 160], mid: 120 },
      collector: { label: '原厂套', range: [240, 380], mid: 300 }
    },
    specialtyRoles: ['mechanic', 'trader'],
    specialtyTip: '重型厂牌红柜常装成套工具，缺没缺件得开柜看。'
  },
  drill: {
    id: 'drill', name: '手电钻', group: '车行工具', unit: '把', modelKind: 'drill',
    tiers: {
      broken: { label: '坏/拆机', range: [5, 20], mid: 10 },
      repair: { label: '旧机待修', range: [25, 50], mid: 35 },
      good: { label: '正常可用', range: [55, 100], mid: 75 },
      collector: { label: '限量套箱', range: [120, 220], mid: 165 }
    },
    specialtyRoles: ['mechanic', 'technician'],
    specialtyTip: '老拆机电钻按废件算也就十块左右。'
  },
  inner_tubes: {
    id: 'inner_tubes', name: '自行车内胎（每条）', group: '车行工具', unit: '条', modelKind: 'kit',
    tiers: {
      broken: { label: '老化开裂', range: [0, 1], mid: 0.5 },
      repair: null,
      good: { label: '新原封', range: [2, 4], mid: 3 },
      collector: null
    },
    specialtyRoles: ['mechanic'],
    specialtyTip: '原封条未拆能按每条 3 CP 估量。'
  },
  cart: {
    id: 'cart', name: '移动工具车', group: '车行工具', unit: '台', modelKind: 'cart',
    tiers: {
      broken: { label: '断轨仿品', range: [80, 160], mid: 120 },
      repair: { label: '待修', range: [240, 420], mid: 320 },
      good: { label: '原车良好', range: [480, 820], mid: 650 },
      collector: { label: '船厂全套', range: [950, 1550], mid: 1200 }
    },
    specialtyRoles: ['mechanic', 'salvager'],
    specialtyTip: '滑轨直不直、铜牌有没有铆钉很关键。'
  },
  compressor: {
    id: 'compressor', name: '工业短罐压缩机', group: '车行工具', unit: '台', modelKind: 'compressor',
    tiers: {
      broken: { label: '残罐/空壳', range: [100, 240], mid: 160 },
      repair: { label: '待重验', range: [380, 680], mid: 520 },
      good: { label: '双表良好', range: [780, 1300], mid: 1020 },
      collector: { label: '船坞原装', range: [1500, 2400], mid: 1900 }
    },
    specialtyRoles: ['mechanic', 'technician', 'salvager'],
    specialtyTip: '单表假弯管是道具，重验过期就砍价。'
  },
  safe: {
    id: 'safe', name: '机械保险柜', group: '车行工具', unit: '台', modelKind: 'safe',
    tiers: {
      broken: { label: '钻损/薄壳', range: [120, 260], mid: 180 },
      repair: { label: '原装损锁', range: [420, 780], mid: 580 },
      good: { label: '良好', range: [900, 1550], mid: 1200 },
      collector: { label: '造币厂版', range: [1800, 3200], mid: 2400 }
    },
    specialtyRoles: ['trader', 'horologist', 'salvager'],
    specialtyTip: '分量虚轻、锁盘发飘的是薄壳道具。'
  },

  // 摄影影音
  tlr_camera: {
    id: 'tlr_camera', name: '双反相机', group: '摄影影音', unit: '台', modelKind: 'camera',
    tiers: {
      broken: { label: '模型/道具', range: [25, 60], mid: 40 },
      repair: { label: '发霉/待修', range: [650, 1200], mid: 900 },
      good: { label: '良好真品', range: [1800, 3000], mid: 2400 },
      collector: { label: '名人旧藏', range: [3800, 6500], mid: 5000 }
    },
    specialtyRoles: ['photographer', 'curator'],
    specialtyTip: '干燥剂蓝颗粒＋背面有快门线孔才稳。'
  },
  projector: {
    id: 'projector', name: '16mm 放映机', group: '摄影影音', unit: '台', modelKind: 'projector',
    tiers: {
      broken: { label: '模型/报废', range: [40, 110], mid: 70 },
      repair: { label: '待修', range: [240, 480], mid: 350 },
      good: { label: '良好', range: [680, 1150], mid: 900 },
      collector: { label: '试制原机', range: [1400, 2400], mid: 1850 }
    },
    specialtyRoles: ['photographer', 'technician', 'curator'],
    specialtyTip: '皮带断、筒口凹就只能按待修估。'
  },
  vinyl: {
    id: 'vinyl', name: '黑胶唱片（每张）', group: '摄影影音', unit: '张', modelKind: 'record',
    tiers: {
      broken: { label: '受潮翘曲', range: [0, 1], mid: 0 },
      repair: { label: '普通旧盘', range: [2, 6], mid: 3 },
      good: { label: '良好普通', range: [3, 8], mid: 5 },
      collector: { label: '首版珍品', range: [60, 140], mid: 85 }
    },
    specialtyRoles: ['photographer', 'scholar'],
    specialtyTip: '纸箱底鼓起多半泡过水，翘了不值钱。'
  },
  negatives: {
    id: 'negatives', name: '档案底片（每盒）', group: '摄影影音', unit: '盒', modelKind: 'film',
    tiers: {
      broken: { label: '发霉粘连', range: [5, 20], mid: 10 },
      repair: { label: '普通旧片', range: [25, 60], mid: 40 },
      good: { label: '保存完好', range: [60, 110], mid: 80 },
      collector: { label: '首映原底', range: [320, 600], mid: 450 }
    },
    specialtyRoles: ['photographer', 'curator'],
    specialtyTip: '锁在防潮柜里的“客存”盒值得多看。'
  },
  film_rolls: {
    id: 'film_rolls', name: '胶卷（每卷）', group: '摄影影音', unit: '卷', modelKind: 'film',
    tiers: {
      broken: { label: '过期', range: [1, 2], mid: 1.5 },
      repair: null,
      good: { label: '冷藏有效', range: [5, 10], mid: 7 },
      collector: { label: '停产绝版', range: [15, 30], mid: 20 }
    },
    specialtyRoles: ['photographer'],
    specialtyTip: '先看有效期，过期老卷只值一两块。'
  },
  gramophone: {
    id: 'gramophone', name: '黄铜留声机', group: '摄影影音', unit: '台', modelKind: 'gramophone',
    tiers: {
      broken: { label: '破损道具', range: [40, 100], mid: 65 },
      repair: { label: '待修', range: [220, 460], mid: 330 },
      good: { label: '良好', range: [620, 1100], mid: 850 },
      collector: { label: '首演金标', range: [1400, 2400], mid: 1850 }
    },
    specialtyRoles: ['restorer', 'jeweler'],
    specialtyTip: '号角接缝溢胶、漆发浮多半是家用仿版。'
  },
  amplifier: {
    id: 'amplifier', name: '胆机功放', group: '摄影影音', unit: '台', modelKind: 'amplifier',
    tiers: {
      broken: { label: '碎管空壳', range: [60, 150], mid: 100 },
      repair: { label: '待修', range: [280, 560], mid: 410 },
      good: { label: '良好', range: [750, 1300], mid: 1000 },
      collector: { label: '录音棚版', range: [1600, 2700], mid: 2100 }
    },
    specialtyRoles: ['technician', 'photographer'],
    specialtyTip: '假变压罩里面没接线，拿起来也轻。'
  },
  arcade: {
    id: 'arcade', name: '立式街机', group: '摄影影音', unit: '台', modelKind: 'arcade',
    tiers: {
      broken: { label: '空机壳', range: [60, 160], mid: 100 },
      repair: { label: '移植翻新', range: [260, 520], mid: 380 },
      good: { label: '原版待修', range: [680, 1150], mid: 900 },
      collector: { label: '展会限定', range: [1400, 2500], mid: 1900 }
    },
    specialtyRoles: ['technician', 'trader'],
    specialtyTip: '出厂封漆跨过主板螺丝才算原装板。'
  },

  // 古董收藏
  painting: {
    id: 'painting', name: '海景油画 / 装饰画', group: '古董收藏', unit: '幅', modelKind: 'painting',
    tiers: {
      broken: { label: '残损印刷', range: [25, 65], mid: 40 },
      repair: { label: '复制画', range: [60, 140], mid: 90 },
      good: { label: '原作待修', range: [700, 1400], mid: 1000 },
      collector: { label: '名家委托', range: [2000, 3800], mid: 2800 }
    },
    specialtyRoles: ['curator', 'scholar'],
    specialtyTip: '斜光看到整齐网点就是印刷复制画。'
  },
  sextant: {
    id: 'sextant', name: '航海六分仪', group: '古董收藏', unit: '具', modelKind: 'sextant',
    tiers: {
      broken: { label: '破损仿品', range: [40, 110], mid: 70 },
      repair: { label: '复刻陈列', range: [120, 260], mid: 180 },
      good: { label: '船长旧藏', range: [700, 1300], mid: 980 },
      collector: { label: '首航纪念', range: [1600, 2900], mid: 2200 }
    },
    specialtyRoles: ['scholar', 'horologist', 'jeweler', 'salvager'],
    specialtyTip: '真弧尺背面有手刻校准线，不是透明贴膜。'
  },
  telescope: {
    id: 'telescope', name: '折射望远镜（带架）', group: '古董收藏', unit: '套', modelKind: 'telescope',
    tiers: {
      broken: { label: '断脚教学镜', range: [50, 130], mid: 85 },
      repair: { label: '待修', range: [320, 620], mid: 460 },
      good: { label: '良好', range: [950, 1650], mid: 1300 },
      collector: { label: '港务测绘', range: [2100, 3600], mid: 2800 }
    },
    specialtyRoles: ['scholar', 'photographer', 'horologist', 'curator'],
    specialtyTip: '没寻星镜和遮光环的，多半是陈列教学镜。'
  },
  vase: {
    id: 'vase', name: '描金瓷瓶', group: '古董收藏', unit: '只', modelKind: 'vase',
    tiers: {
      broken: { label: '破损复制', range: [40, 120], mid: 75 },
      repair: { label: '近代复刻', range: [140, 320], mid: 220 },
      good: { label: '旧窑残器', range: [900, 1800], mid: 1300 },
      collector: { label: '初烧珍品', range: [2400, 4500], mid: 3400 }
    },
    specialtyRoles: ['scholar', 'curator'],
    specialtyTip: '浪纹完全重复就是转印纸，别被金边唬住。'
  },
  watch: {
    id: 'watch', name: '机械怀表', group: '古董收藏', unit: '只', modelKind: 'watch',
    tiers: {
      broken: { label: '坏仿表', range: [45, 130], mid: 80 },
      repair: { label: '复刻/待修', range: [450, 950], mid: 680 },
      good: { label: '守夜旧表', range: [1500, 2600], mid: 2050 },
      collector: { label: '首批七星', range: [3200, 5600], mid: 4400 }
    },
    specialtyRoles: ['horologist', 'jeweler'],
    specialtyTip: '看表桥内侧手刻星点，薄板平印是假货。'
  },
  crown: {
    id: 'crown', name: '镶宝金冠 / 道具冠', group: '古董收藏', unit: '顶', modelKind: 'crown',
    tiers: {
      broken: { label: '舞台道具', range: [40, 120], mid: 75 },
      repair: { label: '庆典复制', range: [220, 460], mid: 320 },
      good: { label: '原冠缺石', range: [1400, 2400], mid: 1900 },
      collector: { label: '商会珍藏', range: [3200, 5800], mid: 4500 }
    },
    specialtyRoles: ['scholar', 'jeweler'],
    specialtyTip: '合模缝粗糙、底层掉灰的就是镀层道具。'
  },
  racket: {
    id: 'racket', name: '复古网球拍套组', group: '古董收藏', unit: '套', modelKind: 'racket',
    tiers: {
      broken: { label: '断线装饰', range: [15, 45], mid: 28 },
      repair: { label: '纪念木拍', range: [60, 120], mid: 85 },
      good: { label: '比赛待换线', range: [160, 290], mid: 220 },
      collector: { label: '赛事整套', range: [360, 650], mid: 480 }
    },
    specialtyRoles: ['restorer', 'curator', 'photographer'],
    specialtyTip: '拍喉看是不是真三层压合，单板画线不算。'
  },

  // 杂项配件
  brass_keys: {
    id: 'brass_keys', name: '黄铜钥匙串', group: '杂项配件', unit: '串', modelKind: 'key',
    tiers: {
      broken: { label: '锈铁杂钥', range: [5, 15], mid: 8 },
      repair: { label: '普通铜钥', range: [15, 30], mid: 20 },
      good: { label: '编号柜钥', range: [35, 70], mid: 50 },
      collector: { label: '整套老钥', range: [80, 160], mid: 115 }
    },
    specialtyRoles: ['trader', 'horologist'],
    specialtyTip: '带编号牌的老柜钥有时比箱子还抢手。'
  },
  misc_parts: {
    id: 'misc_parts', name: '零散配件（一箱）', group: '杂项配件', unit: '箱', modelKind: 'token',
    tiers: {
      broken: { label: '破损杂件', range: [10, 25], mid: 18 },
      repair: { label: '普通旧件', range: [30, 65], mid: 45 },
      good: { label: '成色不错', range: [75, 140], mid: 105 },
      collector: { label: '限量徽章', range: [180, 360], mid: 260 }
    },
    specialtyRoles: ['trader', 'mechanic'],
    specialtyTip: '小纸箱里的车铃、铜件一般就几十块。'
  }
}

export const PRICE_BOOK_LIST = Object.values(PRICE_BOOK)

export function priceBookMid(categoryId, tier = 'good') {
  const entry = PRICE_BOOK[categoryId]
  if (!entry) return 0
  const row = entry.tiers[tier] ?? entry.tiers.good ?? entry.tiers.repair ?? entry.tiers.broken
  return row ? row.mid : 0
}

export function priceBookRangeText(entry, tierKey) {
  const t = entry.tiers[tierKey]
  if (!t) return '—'
  const [lo, hi] = t.range
  if (lo === hi) return lo.toLocaleString('en-US') + ' CP'
  if (tierKey === 'collector' && entry.id === 'vinyl') return lo + '+ CP'
  return lo.toLocaleString('en-US') + '–' + hi.toLocaleString('en-US') + ' CP'
}
