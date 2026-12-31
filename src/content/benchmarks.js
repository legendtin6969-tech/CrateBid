// The three authored benchmark lots from v8.1 Section 3.
// Used for DEMO01 (A -> B -> C) and single-crate codes BENCH1/BENCH2/BENCH3.
// All totals, clues, decoys, counter-evidence, and round packs are fixed to truth.

const makeBenchA = () => ({
  id: '214-1',
  seed: 'BENCH1-0',
  prototypeId: 'bench_a',
  benchmarkKey: 'A',
  venue: 'warehouse',
  level: 0,
  layoutType: 'moving_eviction',
  finish: 0,
  primaryCategory: 'chair',
  manifest: {
    story: '租客欠租搬走，房东清出来的东西。',
    declared: '家居杂物',
    pieces: 8,
    weightKg: 120,
    extraNote: '',
    packageWeights: [
      '扶手椅 18 kg', '台扇 5 kg', '“唱片”箱 16 kg', '厨房箱 14 kg',
      '打字机盒 9 kg', '杂物与托盘 58 kg'
    ],
    source: '租户清退',
    port: '本地仓库'
  },
  haulFee: 40,
  reserve: 50,
  step: 25,
  fixedRivals: ['trader', 'photographer'],
  piles: [
    {
      id: 'A1', label: '扶手椅', exposure: 'open', category: 'chair', modelKind: 'chair', modelGrade: 0,
      itemName: '现代仿皮扶手椅', conditionLabel: '裂口', salePrice: 25, isSurprise: false,
      baseEstimate: 300, anchor: [-0.88, 0.92, -1.65], revealRank: 3, packNote: '白海绵和订书钉露在外面'
    },
    {
      id: 'A2', label: '台扇', exposure: 'partial', category: 'fan', modelKind: 'fan', modelGrade: 0,
      itemName: '仿古台扇（新货）', conditionLabel: '网罩压扁', salePrice: 10, isSurprise: false,
      baseEstimate: 95, anchor: [0.68, 0.88, -1.45], revealRank: 1, packNote: '塑料合壳底座，网罩扁了一角'
    },
    {
      id: 'A3', label: '“唱片”箱', exposure: 'boxed', category: 'vinyl', modelKind: 'record', modelGrade: 0,
      itemName: '黑胶20张（12张泡水翘曲）', conditionLabel: '底层泡水', salePrice: 24, isSurprise: false,
      baseEstimate: 160, anchor: [-0.62, 0.52, -0.95], revealRank: 2, packNote: '12张翘曲报废，剩8张普通盘'
    },
    {
      id: 'A4', label: '厨房箱', exposure: 'partial', category: 'kitchenware', modelKind: 'teapot', modelGrade: 0,
      itemName: '珐琅水壶与缺口茶盏×6', conditionLabel: '旧货', salePrice: 24, isSurprise: false,
      baseEstimate: 30, anchor: [0.76, 0.54, -0.92], revealRank: 4, packNote: '都有磕痕和掉釉'
    },
    {
      id: 'A5', label: '打字机盒', exposure: 'boxed', category: 'typewriter', modelKind: 'typewriter', modelGrade: 0,
      itemName: '老打字机', conditionLabel: '色带干裂', salePrice: 25, isSurprise: false,
      baseEstimate: 90, anchor: [0.05, 0.62, -2.05], revealRank: 5, packNote: '色带发白干裂，两键卡死'
    },
    {
      id: 'A6', label: '抽屉小件', exposure: 'buried', category: 'brass_keys', modelKind: 'key', modelGrade: 2,
      itemName: '黄铜钥匙串', conditionLabel: '完好', salePrice: 20, isSurprise: true,
      baseEstimate: 0, anchor: [-0.15, 0.45, -2.65], revealRank: 6, packNote: '抽屉底压着的一串铜钥'
    }
  ],
  clues: [
    {
      id: 'A_C1', pileId: 'A1', phase: 'initial', iconType: 'eye', dimensions: ['真伪', '年代'],
      shortText: '裂口里是白海绵和订书钉',
      source: '现场所见', reliability: 'fact', visual: 'chair_staples',
      isDecoy: false, requiresLean: 0, anchor: [-0.88, 0.92, -1.55],
      effect: { pileId: 'A1', setValue: 28, tier: 'broken', note: '现代仿皮，非老皮椅' },
      rivalHint: { trader: '椅子看着有年头。', restorer: '裂口里是订书钉。' },
      recapHit: '扶手裂口露出白海绵和订书钉，不是老皮椅。',
      recapMiss: '扶手裂口里其实是白海绵和订书钉。'
    },
    {
      id: 'A_C2', pileId: 'A2', phase: 'initial', iconType: 'eye', dimensions: ['损坏', '真伪'],
      shortText: '网罩压扁，底座是塑料合壳',
      source: '现场所见', reliability: 'fact', visual: 'fan_plastic',
      isDecoy: false, requiresLean: 0, anchor: [0.68, 0.88, -1.35],
      effect: { pileId: 'A2', setValue: 12, tier: 'broken', note: '仿古新货且损坏' },
      rivalHint: { technician: '底座是塑料壳，不值钱。' },
      recapHit: '台扇底座是塑料合壳，按废仿件算就对了。',
      recapMiss: '这台扇是新做的塑料底座，还压扁了。'
    },
    {
      id: 'A_C3', pileId: 'A3', phase: 'initial', iconType: 'tag', dimensions: ['价位'],
      shortText: '箱写“唱片60年代”，回收苹果箱',
      source: '现场所见', reliability: 'fact', visual: 'vinyl_label',
      isDecoy: true, counteredBy: 'A_C4', requiresLean: 0, anchor: [-0.62, 0.62, -0.82],
      effect: { pileId: 'A3', decoyValue: 220, note: '手写60年代老唱片易误导' },
      rivalHint: { trader: '箱上写着60年代唱片呢。' },
      recapHit: '没被“60年代唱片”手写字带偏。',
      recapMiss: '箱上写着“60年代”，其实是回收苹果箱。'
    },
    {
      id: 'A_C4', pileId: 'A3', phase: 'initial', iconType: 'detail', dimensions: ['损坏', '价位'],
      shortText: '地板一圈干水痕，箱底鼓起',
      source: '现场所见', reliability: 'fact', visual: 'water_ring',
      isDecoy: false, countersDecoy: 'A_C3', requiresLean: 0, anchor: [-0.52, 0.28, -0.78],
      effect: { pileId: 'A3', setValue: 24, tier: 'broken', note: '底层泡水，大部分翘曲' },
      rivalHint: { photographer: '箱底鼓起来了，肯定泡过水。' },
      recapHit: '水痕和鼓起的箱底提醒你唱片多半泡废了。',
      recapMiss: '地上有干水痕、箱底也鼓了，唱片泡水了。'
    },
    {
      id: 'A_C5', pileId: 'A5', phase: 'initial', iconType: 'detail', dimensions: ['损坏'],
      shortText: '侧口看见色带发白干裂',
      source: '现场所见', reliability: 'fact', visual: 'typewriter_ribbon',
      isDecoy: false, requiresLean: 0, anchor: [0.05, 0.64, -1.92],
      effect: { pileId: 'A5', setValue: 25, tier: 'broken', note: '色带干裂需整修' },
      rivalHint: { horologist: '色带干裂了，得花工夫修。' },
      recapHit: '打字机色带干裂，只按二十五块算稳妥。',
      recapMiss: '打字机盒侧口能看到色带已经发白干裂。'
    },
    // Round 1 intermission pack
    {
      id: 'A_R1_F', pileId: 'A3', phase: 'round1', iconType: 'detail', dimensions: ['损坏'],
      shortText: '箱底拆开一角，纸板发霉起皱',
      source: '主持人现场查验', reliability: 'fact', visual: 'water_ring',
      isDecoy: false, countersDecoy: 'A_C3', requiresLean: 0,
      effect: { pileId: 'A3', setValue: 24, tier: 'broken', note: '确证底层泡水' },
      recapHit: '主持人亮出的箱底特写坐实了泡水。',
      recapMiss: '轮间箱底已经发霉起皱，千万别高追。'
    },
    {
      id: 'A_R1_R', pileId: 'A3', phase: 'round1', iconType: 'doc', dimensions: ['价位'],
      shortText: '卖家说“里头可能有老唱片”',
      source: '卖家口述（未经证实）', reliability: 'rumor', visual: 'vinyl_label',
      isDecoy: true, counteredBy: 'A_C4', requiresLean: 0,
      effect: { pileId: 'A3', decoyValue: 180, note: '未经证实的卖家说法' },
      recapHit: '没轻信卖家“有老唱片”的口头说法。',
      recapMiss: '卖家虽说有老唱片，箱底却早泡软了。'
    }
  ],
  roundPacks: [
    {
      id: 'A_P1',
      title: '箱底水痕特写',
      focusPileId: 'A3',
      focusClueId: 'A_R1_F',
      hostIntro: '等等，这只唱片箱底下不太对劲，我掀开一角给各位看看。卖家倒还念叨里头有老唱片，大伙儿自己判断。',
      clueIds: ['A_R1_F', 'A_R1_R']
    }
  ],
  adviceTip: '租客欠租搬走，好东西多半早被带走了。'
})

const makeBenchB = () => ({
  id: '377-2',
  seed: 'BENCH2-0',
  prototypeId: 'bench_b',
  benchmarkKey: 'B',
  venue: 'regional',
  level: 1,
  layoutType: 'bike_shop',
  finish: 1,
  primaryCategory: 'bicycle',
  manifest: {
    story: '社区车行关门，老板没来提货。',
    declared: '车辆配件及工具',
    pieces: 7,
    weightKg: 230,
    extraNote: '含长木箱 1 件',
    packageWeights: [
      '长木箱 38 kg', '钳工台 68 kg', '红工具柜 54 kg', '电钻 4 kg',
      '“内胎”纸箱 18 kg', '门边轮毂 12 kg', '小杂件箱＋托盘 36 kg'
    ],
    source: '社区车行',
    port: '区域物流市场'
  },
  haulFee: 80,
  reserve: 150,
  step: 50,
  fixedRivals: ['mechanic', 'trader'],
  piles: [
    {
      id: 'B1', label: '长木箱', exposure: 'partial', category: 'bicycle', modelKind: 'bicycle', modelGrade: 2,
      itemName: '1984年钢架公路车', conditionLabel: '待修', salePrice: 150, isSurprise: false,
      baseEstimate: 550, anchor: [-0.82, 0.85, -1.62], revealRank: 5, packNote: '链条生锈、胎侧龟裂，窄胎大轮径'
    },
    {
      id: 'B2', label: '钳工台', exposure: 'open', category: 'workbench', modelKind: 'bench', modelGrade: 3,
      itemName: '钳工台（带台钳）', conditionLabel: '良好', salePrice: 180, isSurprise: false,
      baseEstimate: 100, anchor: [0.68, 0.72, -1.95], revealRank: 4, packNote: '台钳装在上面，分量压进托盘'
    },
    {
      id: 'B3', label: '红工具柜', exposure: 'partial', category: 'tool_set', modelKind: 'kit', modelGrade: 3,
      itemName: '原厂整套修车工具', conditionLabel: '良好', salePrice: 300, isSurprise: false,
      baseEstimate: 70, anchor: [0.85, 0.56, -1.1], revealRank: 6, packNote: '每格海绵都有切槽，印着厂标'
    },
    {
      id: 'B4', label: '电钻', exposure: 'open', category: 'drill', modelKind: 'drill', modelGrade: 0,
      itemName: '手电钻', conditionLabel: '坏', salePrice: 10, isSurprise: false,
      baseEstimate: 35, anchor: [-0.08, 0.48, -1.02], revealRank: 2, packNote: '老拆机坏件'
    },
    {
      id: 'B5', label: '“内胎”纸箱', exposure: 'boxed', category: 'inner_tubes', modelKind: 'kit', modelGrade: 2,
      itemName: '新内胎 ×30 条', conditionLabel: '新·原封', salePrice: 90, isSurprise: false,
      baseEstimate: 30, anchor: [-0.66, 0.46, -0.88], revealRank: 1, packNote: '封条写着车行封·30条'
    },
    {
      id: 'B6', label: '门边轮毂', exposure: 'open', category: 'moto_hub', modelKind: 'wheel', modelGrade: 0,
      itemName: '单只摩托轮毂（副厂）', conditionLabel: '副厂无胎', salePrice: 40, isSurprise: false,
      baseEstimate: 150, anchor: [0.22, 0.46, -0.78], revealRank: 3, packNote: '铸字模糊、没带轮胎'
    },
    {
      id: 'B7', label: '小纸箱', exposure: 'buried', category: 'misc_parts', modelKind: 'token', modelGrade: 1,
      itemName: '车铃与车灯杂件', conditionLabel: '旧', salePrice: 45, isSurprise: true,
      baseEstimate: 0, anchor: [-0.25, 0.4, -2.65], revealRank: 7, packNote: '藏在角落的小杂件'
    }
  ],
  clues: [
    {
      id: 'B_C1', pileId: 'B6', phase: 'initial', iconType: 'eye', dimensions: ['类别'],
      spotLabel: '门边轮毂',
      shortText: '门边一只摩托轮毂，很醒目',
      source: '现场所见', reliability: 'fact', visual: 'moto_hub_decoy',
      isDecoy: true, counteredBy: 'B_R1_F', requiresLean: 0, anchor: [0.22, 0.56, -0.74],
      effect: { pileId: 'B1', decoyValue: 900, note: '容易以为长木箱里装的是整台摩托' },
      rivalHint: { trader: '门口都摆着摩托轮毂，箱里八成有车。' },
      recapHit: '你没有把门口那只轮毂当成整台摩托。',
      recapMiss: '门口单摆一只轮毂，很容易误以为箱里是摩托。'
    },
    {
      id: 'B_C2', pileId: 'B1', phase: 'initial', iconType: 'tag', dimensions: ['类别'],
      spotLabel: '胎侧尺寸', loupe: true,
      shortText: '胎侧印着 27×1¼',
      source: '现场所见', reliability: 'fact', visual: 'tire_27',
      isDecoy: false, countersDecoy: 'B_C1', requiresLean: -1, anchor: [-0.82, 0.85, -1.5],
      effect: { pileId: 'B1', setValue: 260, tier: 'good', note: '窄胎大轮径是成人公路车，排除摩托' },
      rivalHint: { mechanic: '这胎这么窄，别真当摩托了。' },
      recapHit: '胎侧 27×1¼ 是公路自行车，直接排除摩托。',
      recapMiss: '胎侧印着 27×1¼，其实是辆钢架自行车。'
    },
    {
      id: 'B_C3', pileId: 'B1', phase: 'initial', iconType: 'tag', dimensions: ['年代', '价位'],
      spotLabel: '车架贴纸',
      shortText: '车架贴纸“高锰钢 1984”',
      source: '现场所见', reliability: 'fact', visual: 'frame_1984',
      isDecoy: false, requiresLean: 0, anchor: [-0.74, 1.02, -1.55],
      effect: { pileId: 'B1', setValue: 240, tier: 'good', note: '80年代钢架老款公路车' },
      recapHit: '1984年高锰钢架，查钢架老车那一档正好。',
      recapMiss: '木箱缝里有张1984年的高锰钢贴纸。'
    },
    {
      id: 'B_C4', pileId: 'B1', phase: 'initial', iconType: 'detail', dimensions: ['损坏'],
      spotLabel: '链条锈迹',
      shortText: '链条锈红，胎侧龟裂',
      source: '现场所见', reliability: 'fact', visual: 'chain_rust',
      isDecoy: false, requiresLean: 0, anchor: [-0.9, 0.65, -1.48],
      effect: { pileId: 'B1', setValue: 150, tier: 'repair', note: '待修，不是良好' },
      rivalHint: { mechanic: '链条锈了，按待修算吧。' },
      recapHit: '看见链条生锈和胎裂，按待修估一百五。',
      recapMiss: '自行车链条锈红、胎也裂了，得算待修。'
    },
    {
      id: 'B_C5', pileId: 'B6', phase: 'initial', iconType: 'detail', dimensions: ['真伪', '价位'],
      spotLabel: '轮毂铸字',
      shortText: '轮毂铸字模糊且无胎',
      source: '现场所见', reliability: 'fact', visual: 'hub_blurry',
      isDecoy: false, requiresLean: 1, anchor: [0.3, 0.42, -0.7],
      effect: { pileId: 'B6', setValue: 40, tier: 'broken', note: '副厂件约 40 CP' },
      recapHit: '右侧斜看轮毂铸字发糊、没有轮胎，只算副厂单件。',
      recapMiss: '轮毂铸字模糊没胎，只是副厂件。'
    },
    {
      id: 'B_C9', pileId: 'B3', phase: 'initial', iconType: 'tag', dimensions: ['类别', '齐全'],
      spotLabel: '红柜铭牌',
      shortText: '红柜抽屉锁着，外贴重型厂牌',
      source: '现场所见', reliability: 'fact', visual: 'tool_foam',
      isDecoy: false, requiresLean: 0, anchor: [0.92, 0.68, -0.84],
      effect: { pileId: 'B3', setValue: 120, tier: 'good', note: '抽屉上锁拍前打不开，按整柜工具预估' },
      recapHit: '查了红工具柜外铭牌，留意到抽屉上锁、像是成套家伙。',
      recapMiss: '没留意红工具柜外贴着重型厂牌，值得留心。'
    },
    {
      id: 'B_C6', pileId: 'B2', phase: 'initial', iconType: 'weight', dimensions: ['齐全'],
      spotLabel: '钳工台脚',
      shortText: '钳工台脚压进了托盘木头',
      source: '现场所见', reliability: 'fact', visual: 'bench_dent',
      isDecoy: false, requiresLean: 0, anchor: [0.68, 0.34, -1.85],
      effect: { pileId: 'B2', setValue: 180, tier: 'good', note: '带重台钳的整台' },
      rivalHint: { mechanic: '台钳把托盘都压弯了。' },
      recapHit: '台脚压进托盘，确实装着整台重台钳。',
      recapMiss: '台脚压痕说明钳工台不是空架子。'
    },
    {
      id: 'B_C7', pileId: 'B5', phase: 'initial', iconType: 'tag', dimensions: ['数量', '价位'],
      spotLabel: '内胎封条',
      shortText: '封条未拆：“车行封 · 30条”',
      source: '现场所见', reliability: 'fact', visual: 'tubes_seal',
      isDecoy: false, requiresLean: 0, anchor: [-0.66, 0.56, -0.75],
      effect: { pileId: 'B5', setValue: 90, tier: 'good', note: '30条新内胎 × 3 CP' },
      recapHit: '原封条写着30条新内胎，白捡九十块。',
      recapMiss: '内胎箱没拆封，里头足足30条新货。'
    },
    {
      id: 'B_C8', pileId: 'B4', phase: 'initial', iconType: 'detail', dimensions: ['损坏'],
      spotLabel: '断线电钻',
      shortText: '电钻电源线断了，壳子裂',
      source: '现场所见', reliability: 'fact', visual: 'drill_broken',
      isDecoy: false, requiresLean: 0, anchor: [-0.08, 0.52, -0.96],
      effect: { pileId: 'B4', setValue: 10, tier: 'broken', note: '坏电钻约 10 CP' },
      recapHit: '电钻已经坏了，没多算它的钱。',
      recapMiss: '那把电钻线断壳裂，只值十块左右。'
    },
    // Round 1 intermission: weigh slip 38kg
    {
      id: 'B_R1_F', pileId: 'B1', phase: 'round1', iconType: 'weight', dimensions: ['类别', '真伪'],
      shortText: '过磅单：长木箱净重 38 kg',
      source: '过磅单', reliability: 'fact', visual: 'weigh_38kg',
      isDecoy: false, countersDecoy: 'B_C1', requiresLean: 0,
      effect: { pileId: 'B1', setValue: 150, tier: 'repair', note: '摩托连箱至少150kg，排除整台摩托' },
      rivalHint: { mechanic: '这秤轻了不少，先稳着点。' },
      recapHit: '过磅单写着38公斤，一眼排除摩托。',
      recapMiss: '长木箱才38公斤，装不下一台摩托。'
    },
    // Round 2 intermission: tool drawer factory foam + seller rumor
    {
      id: 'B_R2_F', pileId: 'B3', phase: 'round2', iconType: 'eye', dimensions: ['齐全', '真伪'],
      shortText: '工具抽屉海绵带厂标，一整套',
      source: '主持人现场查验', reliability: 'fact', visual: 'tool_foam',
      isDecoy: false, requiresLean: 0,
      effect: { pileId: 'B3', setValue: 300, tier: 'collector', note: '原厂整套修车工具' },
      rivalHint: { mechanic: '抽屉里看着整齐，我试一口。', trader: '这抽屉里有点意思。' },
      recapHit: '抽屉里的厂标海绵说明是原厂整套，全柜最值钱。',
      recapMiss: '没注意到红工具柜抽屉里是原厂整套扳手。'
    },
    {
      id: 'B_R2_R', pileId: 'B6', phase: 'round2', iconType: 'doc', dimensions: ['真伪'],
      shortText: '卖家称“门口轮毂是原厂件”',
      source: '卖家口述（未经证实）', reliability: 'rumor', visual: 'moto_hub_decoy',
      isDecoy: true, counteredBy: 'B_C5', requiresLean: 0,
      effect: { pileId: 'B6', decoyValue: 150, note: '未经证实的卖家说法' },
      recapHit: '轮毂铸字发糊，没信卖家吹的“原厂”。',
      recapMiss: '卖家嘴上说是原厂轮毂，其实铸字发糊。'
    }
  ],
  roundPacks: [
    {
      id: 'B_P1',
      title: '分项过磅单',
      focusPileId: 'B1',
      focusClueId: 'B_R1_F',
      hostIntro: '等等，刚翻出一张分项过磅单。这个长木箱，才38公斤。',
      clueIds: ['B_R1_F']
    },
    {
      id: 'B_P2',
      title: '红工具柜抽屉',
      focusPileId: 'B3',
      focusClueId: 'B_R2_F',
      hostIntro: '拉开了点工具柜抽屉，海绵切槽和厂标露出来了。另外卖家说门边轮毂是原厂的，这话我可没核实。',
      clueIds: ['B_R2_F', 'B_R2_R']
    }
  ],
  adviceTip: '门口单独摆着的零件，常常是别的车留下的。'
})

const makeBenchC = () => ({
  id: '508-3',
  seed: 'BENCH3-0',
  prototypeId: 'bench_c',
  benchmarkKey: 'C',
  venue: 'harbor',
  level: 2,
  layoutType: 'collector_shop',
  finish: 2,
  primaryCategory: 'tlr_camera',
  manifest: {
    story: '老照相馆歇业，店主后人委托清运。',
    declared: '摄影器材及店铺陈设',
    pieces: 9,
    weightKg: 210,
    extraNote: '店堂摆件与封存器材',
    packageWeights: [
      '铝制器材箱 11 kg', '玻璃展示柜 36 kg', '16mm放映机 24 kg', '木防潮柜 48 kg',
      '胶卷纸箱 8 kg', '墙边画框 12 kg', '底座与托盘 71 kg'
    ],
    source: '老照相馆',
    port: '跨境港口'
  },
  haulFee: 150,
  reserve: 400,
  step: 100,
  fixedRivals: ['salvager', 'curator', 'photographer'],
  piles: [
    {
      id: 'C1', label: '铝制器材箱', exposure: 'partial', category: 'tlr_camera', modelKind: 'camera', modelGrade: 3,
      itemName: '双反相机（真品）', conditionLabel: '良好', salePrice: 2400, isSurprise: false,
      baseEstimate: 450, anchor: [-0.72, 0.72, -1.78], revealRank: 6, packNote: '蓝干燥剂、编号417与发票对得上'
    },
    {
      id: 'C2', label: '玻璃展示柜', exposure: 'open', category: 'tlr_camera', modelKind: 'camera', modelGrade: 0,
      itemName: '双反模型机', conditionLabel: '道具', salePrice: 40, isSurprise: false,
      baseEstimate: 2400, anchor: [0.05, 1.02, -1.05], revealRank: 3, packNote: '标贴陈列样品，背面没快门线孔'
    },
    {
      id: 'C3', label: '16mm 放映机', exposure: 'open', category: 'projector', modelKind: 'projector', modelGrade: 2,
      itemName: '16mm 放映机', conditionLabel: '待修', salePrice: 350, isSurprise: false,
      baseEstimate: 900, anchor: [0.82, 0.88, -1.68], revealRank: 4, packNote: '皮带断裂、筒口撞凹'
    },
    {
      id: 'C4', label: '木防潮柜', exposure: 'boxed', category: 'negatives', modelKind: 'film', modelGrade: 2,
      itemName: '档案底片 ×3 盒', conditionLabel: '保存完好', salePrice: 240, isSurprise: false,
      baseEstimate: 120, anchor: [-0.88, 0.56, -1.12], revealRank: 5, packNote: '挂锁“客存勿动”柜里的底片'
    },
    {
      id: 'C4B', label: '防潮柜底层', exposure: 'buried', category: 'negatives', modelKind: 'film', modelGrade: 3,
      itemName: '首映原底片 1 盘', conditionLabel: '加映珍品', salePrice: 450, isSurprise: true,
      baseEstimate: 0, anchor: [-0.88, 0.34, -1.2], revealRank: 7, packNote: '防潮柜最底下压着的金盘原底'
    },
    {
      id: 'C5', label: '胶卷纸箱', exposure: 'partial', category: 'film_rolls', modelKind: 'film', modelGrade: 0,
      itemName: '过期胶卷 ×40 卷', conditionLabel: '过期', salePrice: 60, isSurprise: false,
      baseEstimate: 280, anchor: [0.58, 0.45, -0.88], revealRank: 1, packNote: '有效期印着1998'
    },
    {
      id: 'C6', label: '墙边画框', exposure: 'open', category: 'painting', modelKind: 'painting', modelGrade: 1,
      itemName: '装饰复制画', conditionLabel: '复制', salePrice: 90, isSurprise: false,
      baseEstimate: 1000, anchor: [0.85, 1.38, -2.3], revealRank: 2, packNote: '斜光下全是印刷网点'
    }
  ],
  clues: [
    {
      id: 'C_C1', pileId: 'C2', phase: 'initial', iconType: 'eye', dimensions: ['类别'],
      shortText: '展示柜中央摆着一台双反',
      source: '现场所见', reliability: 'fact', visual: 'display_tlr',
      isDecoy: true, counteredBy: 'C_C2', requiresLean: 0, anchor: [0.05, 1.05, -0.95],
      effect: { pileId: 'C2', decoyValue: 2200, note: '醒目双反像真品' },
      rivalHint: { curator: '展示柜那台双反挺抓眼。' },
      recapHit: '没有被正面打光的展示模型骗到。',
      recapMiss: '展示柜那台打光最醒目，其实只是道具。'
    },
    {
      id: 'C_C2', pileId: 'C2', phase: 'initial', iconType: 'tag', dimensions: ['真伪'],
      shortText: '侧贴“陈列样”，背无快门孔',
      source: '现场所见', reliability: 'fact', visual: 'sample_sticker',
      isDecoy: false, countersDecoy: 'C_C1', requiresLean: 1, anchor: [0.46, 0.98, -1.04],
      effect: { pileId: 'C2', setValue: 40, tier: 'broken', note: '确定为展示样品' },
      rivalHint: { photographer: '展示柜那台，我得再看看。' },
      recapHit: '右侧看见“陈列样”且背无快门孔，避开了展示柜。',
      recapMiss: '侧面贴着“陈列样”，背面没有快门线孔。'
    },
    {
      id: 'C_C3', pileId: 'C1', phase: 'initial', iconType: 'detail', dimensions: ['损坏', '编号'],
      shortText: '干燥剂蓝颗粒，箱印 417',
      source: '现场所见', reliability: 'fact', visual: 'desiccant_blue',
      isDecoy: false, requiresLean: 0, anchor: [-0.42, 0.62, -1.62],
      effect: { pileId: 'C1', setValue: 1850, tier: 'good', note: '干燥保存，箱体标号 417（净重 11kg）' },
      recapHit: '看见铝箱干燥剂蓝颗粒和箱印 417，内部保存干燥。',
      recapMiss: '铝箱外窗的干燥剂是蓝色的，旁边印着 417。'
    },
    {
      id: 'C_C4', pileId: 'C3', phase: 'initial', iconType: 'detail', dimensions: ['损坏'],
      shortText: '放映机皮带断了，筒口凹',
      source: '现场所见', reliability: 'fact', visual: 'projector_dent',
      isDecoy: false, requiresLean: 0, anchor: [0.82, 0.88, -1.56],
      effect: { pileId: 'C3', setValue: 350, tier: 'repair', note: '待修约 350 CP' },
      recapHit: '放映机皮带断了，按待修三百五算。',
      recapMiss: '放映机皮带已断、筒口撞凹，得砍一半价。'
    },
    {
      id: 'C_C5', pileId: 'C4', phase: 'initial', iconType: 'tag', dimensions: ['价位'],
      shortText: '防潮柜挂锁，写“客存勿动”',
      source: '现场所见', reliability: 'fact', visual: 'dry_cabinet_lock',
      isDecoy: false, requiresLean: 0, anchor: [-0.88, 0.62, -1.0],
      effect: { pileId: 'C4', setValue: 240, tier: 'good', note: '店主认真保管的档案底片' },
      recapHit: '挂锁“客存勿动”的防潮柜果然藏了底片。',
      recapMiss: '“客存 勿动”的挂锁柜通常值得多留意。'
    },
    {
      id: 'C_C6', pileId: 'C5', phase: 'initial', iconType: 'tag', dimensions: ['价位', '数量'],
      shortText: '胶卷盒印“有效期 1998”',
      source: '现场所见', reliability: 'fact', visual: 'expired_film',
      isDecoy: false, requiresLean: 0, anchor: [0.58, 0.54, -0.78],
      effect: { pileId: 'C5', setValue: 60, tier: 'broken', note: '过期胶卷×40约 60 CP' },
      recapHit: '看到1998过期标，没把40卷胶卷估高。',
      recapMiss: '那箱胶卷早就过了1998年有效期。'
    },
    {
      id: 'C_C7', pileId: 'C6', phase: 'initial', iconType: 'eye', dimensions: ['真伪'],
      shortText: '斜光下画布有整齐印刷网点',
      source: '现场所见', reliability: 'fact', visual: 'halftone_print',
      isDecoy: false, requiresLean: 0, anchor: [0.85, 1.38, -2.18],
      effect: { pileId: 'C6', setValue: 90, tier: 'repair', note: '印刷复制画约 90 CP' },
      rivalHint: { curator: '画是印的，不追了。' },
      recapHit: '斜光看出印刷网点，复制画只算九十。',
      recapMiss: '斜光下那幅画全是印刷网点，不是原作。'
    },
    // Round 1: independent freight insurance stub (UNATTRIBUTED — player matches 11kg & 417!)
    {
      id: 'C_R1_F', pileId: 'C1', phase: 'round1', iconType: 'doc', dimensions: ['价位', '数量'],
      shortText: '保价存根:11kg·尾号417',
      source: '货运保价存根', reliability: 'fact', visual: 'insured_slip',
      unattributed: true,
      isDecoy: false, requiresLean: 0,
      effect: { pileId: 'C1', setValue: 1600, tier: 'good', note: '11kg精密件尾号417，需自行对照柜内箱体' },
      rivalHint: { salvager: '这票有点意思，我得再看看。' },
      recapHit: '保价存根写了 11kg 与尾号 417，对照箱体就能缩小范围。',
      recapMiss: '货运保价存根记着 11kg 精密件，尾号 417。'
    },
    // Round 2: aluminum case dual-circle foam + invoice 417 + unverified rumor
    {
      id: 'C_R2_F', pileId: 'C1', phase: 'round2', iconType: 'eye', dimensions: ['类别', '真伪'],
      shortText: '双圆孔海绵·1962票417',
      source: '开缝实拍与旧票据', reliability: 'fact', visual: 'foam_invoice_417',
      isDecoy: false, countersDecoy: 'C_C1', requiresLean: 0,
      effect: { pileId: 'C1', setValue: 2400, tier: 'good', note: '开缝见双圆孔海绵与 1962 年 417 号旧票' },
      rivalHint: { photographer: '嗯……这组号挺耐人寻味，先跟一手。' },
      recapHit: '双圆孔海绵加 1962 年 417 旧票，和铝箱编号对上了。',
      recapMiss: '铝箱开缝露出双圆孔海绵和 1962 年 417 号旧票。'
    },
    {
      id: 'C_R2_R', pileId: 'C2', phase: 'round2', iconType: 'doc', dimensions: ['真伪'],
      shortText: '亲戚转述：展示柜那台最贵',
      source: '亲戚口述（未经证实）', reliability: 'rumor', visual: 'display_tlr',
      isDecoy: true, counteredBy: 'C_C2', requiresLean: 0,
      effect: { pileId: 'C2', decoyValue: 1800, note: '未经证实的口头说法，与侧贴冲突' },
      recapHit: '没有把未经证实的转述压过现场标贴。',
      recapMiss: '亲戚口述说展示柜那台最贵，但侧贴写着陈列样。'
    }
  ],
  roundPacks: [
    {
      id: 'C_P1',
      title: '货运保价存根',
      focusPileId: null,
      focusClueId: null,
      hostIntro: '场务刚从档案袋翻出一张独立保价存根，记着 11 公斤精密件、尾号 417。具体对应哪个箱子，大家自己对照着看。',
      clueIds: ['C_R1_F']
    },
    {
      id: 'C_P2',
      title: '开缝实拍与旧票据',
      focusPileId: 'C1',
      focusClueId: 'C_R2_F',
      hostIntro: '刚掀开一道铝箱盖缝，里头是上下双圆孔海绵，边上夹着一张 1962 年的旧票。另外店主亲戚说展示柜那台最贵，这话我没核实。',
      clueIds: ['C_R2_F', 'C_R2_R']
    }
  ],
  adviceTip: '写着“客存 勿动”的柜子，底层有时还压着惊喜。'
})

export const BENCHMARK_BUILDERS = {
  A: makeBenchA,
  B: makeBenchB,
  C: makeBenchC
}

export const BENCHMARK_CODES = {
  DEMO01: ['A', 'B', 'C'],
  BENCH1: ['A'],
  BENCH2: ['B'],
  BENCH3: ['C']
}

export function isBenchmarkCode(code) {
  return typeof code === 'string' && Object.hasOwn(BENCHMARK_CODES, code)
}

export function buildBenchmarkLot(key, seedOverride = null) {
  const fn = BENCHMARK_BUILDERS[key]
  if (!fn) return null
  const lot = fn()
  if (seedOverride) lot.seed = seedOverride
  lot.totalSale = lot.piles.reduce((sum, p) => sum + p.salePrice, 0)
  lot.netWithoutBid = lot.totalSale - lot.haulFee
  lot.revealOrder = lot.piles
    .slice()
    .sort((a, b) => (a.isSurprise - b.isSurprise) || (a.salePrice - b.salePrice))
    .map(p => p.id)
  return lot
}
