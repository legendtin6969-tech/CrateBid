// 6 curated container templates × 3 genuinely distinct variants (18 setups)
// covering all 6 spatial layouts and all 5 venues for the v8.3 replayable career slice.
// Each variant changes item composition, packaging, decoy setup, and value profile —
// never mere text reskins. All clue templates strictly <= 16 chars.

export const LAYOUT_TYPES = [
  'moving_eviction',
  'bike_shop',
  'factory_pallet',
  'collector_shop',
  'return_mixed',
  'water_damage'
]

export const PROTOTYPES = [
  {
    id: 'eviction_flat',
    name: '租户清退柜',
    layoutType: 'moving_eviction',
    venues: ['warehouse', 'regional', 'harbor'],
    declared: '家居杂物',
    source: '住宅清退',
    variants: [
      {
        id: 'eviction_flat_v1',
        name: '住宅清退·纸箱混装',
        story: '租客退租留下的老屋物品，客厅家具与纸箱一并装柜，按现场整柜出让。',
        extraNote: '含纸箱与敞开家具',
        packaging: 'carton',
        valueBand: 'junk',
        piles: [
          { cat: 'chair', tier: 'broken', exposure: 'open', decoy: true },
          { cat: 'vinyl', tier: 'broken', exposure: 'boxed', decoy: true },
          { cat: 'fan', tier: 'broken', exposure: 'open' },
          { cat: 'typewriter', tier: 'repair', exposure: 'partial' }
        ],
        surpriseCat: 'kitchenware'
      },
      {
        id: 'eviction_flat_v2',
        name: '住宅清退·书房木箱',
        story: '老公寓租期届满清仓，申报含书房旧器具、木柜及若干封箱。',
        extraNote: '含木箱与日常摆件',
        packaging: 'crate',
        valueBand: 'normal',
        piles: [
          { cat: 'typewriter', tier: 'good', exposure: 'partial' },
          { cat: 'radio', tier: 'repair', exposure: 'open', decoy: true },
          { cat: 'fan', tier: 'good', exposure: 'open' },
          { cat: 'cabinet', tier: 'repair', exposure: 'partial' }
        ],
        surpriseCat: 'brass_keys'
      },
      {
        id: 'eviction_flat_v3',
        name: '住宅清退·铺面封箱',
        story: '老弄堂租户搬迁到期，木柜与带锁箱体一并拉入拍场，未拆检。',
        extraNote: '含大件木柜与封存箱',
        packaging: 'locked_box',
        valueBand: 'good',
        piles: [
          { cat: 'sewing', tier: 'good', exposure: 'partial' },
          { cat: 'cabinet', tier: 'good', exposure: 'partial' },
          { cat: 'radio', tier: 'good', exposure: 'open' },
          { cat: 'chair', tier: 'repair', exposure: 'open', decoy: true }
        ],
        surpriseCat: 'brass_keys'
      }
    ]
  },
  {
    id: 'garage_shop',
    name: '社区车行停业柜',
    layoutType: 'bike_shop',
    venues: ['warehouse', 'regional', 'harbor'],
    declared: '车辆配件及工具',
    source: '车行清退',
    variants: [
      {
        id: 'garage_shop_v1',
        name: '车行清退·木箱混装',
        story: '街角维修铺结业移交，柜内有长木箱、金属配件及包装纸箱，未逐件开箱。',
        extraNote: '配件与长木箱混装',
        packaging: 'crate',
        valueBand: 'normal',
        piles: [
          { cat: 'bicycle', tier: 'repair', exposure: 'partial' },
          { cat: 'moto_hub', tier: 'broken', exposure: 'open', decoy: true },
          { cat: 'workbench', tier: 'good', exposure: 'open' },
          { cat: 'inner_tubes', tier: 'good', exposure: 'boxed' }
        ],
        surpriseCat: 'misc_parts'
      },
      {
        id: 'garage_shop_v2',
        name: '车行清退·托盘散装',
        story: '旧修车库到期搬空，台架、电动器具与纸箱直接码在托盘上移交。',
        extraNote: '按现场状况整柜移交',
        packaging: 'pallet',
        valueBand: 'junk',
        piles: [
          { cat: 'workbench', tier: 'broken', exposure: 'open', decoy: true },
          { cat: 'drill', tier: 'broken', exposure: 'open' },
          { cat: 'moto_hub', tier: 'broken', exposure: 'open' },
          { cat: 'inner_tubes', tier: 'broken', exposure: 'boxed' }
        ],
        surpriseCat: 'misc_parts'
      },
      {
        id: 'garage_shop_v3',
        name: '车行清退·带锁工具箱',
        story: '社区车行负责人退休退场，木箱、台架与带扣箱体一同清点上拍。',
        extraNote: '含外扣箱体 1 件',
        packaging: 'locked_box',
        valueBand: 'good',
        piles: [
          { cat: 'bicycle', tier: 'good', exposure: 'partial' },
          { cat: 'tool_set', tier: 'collector', exposure: 'locked' },
          { cat: 'workbench', tier: 'good', exposure: 'open' },
          { cat: 'inner_tubes', tier: 'good', exposure: 'boxed' }
        ],
        surpriseCat: 'brass_keys'
      }
    ]
  },
  {
    id: 'workshop_pallet',
    name: '工厂托盘清仓柜',
    layoutType: 'factory_pallet',
    venues: ['regional', 'harbor', 'gallery'],
    declared: '工业设备及五金',
    source: '工厂退仓',
    variants: [
      {
        id: 'workshop_pallet_v1',
        name: '工厂退仓·双托盘件',
        story: '小车间停工腾位，两张木托盘载着五金器具与纸箱直接进场。',
        extraNote: '双托盘重货打包',
        packaging: 'pallet',
        valueBand: 'normal',
        piles: [
          { cat: 'compressor', tier: 'repair', exposure: 'open' },
          { cat: 'cart', tier: 'good', exposure: 'open' },
          { cat: 'drill', tier: 'repair', exposure: 'boxed', decoy: true },
          { cat: 'tool_set', tier: 'repair', exposure: 'partial' }
        ],
        surpriseCat: 'misc_parts'
      },
      {
        id: 'workshop_pallet_v2',
        name: '工厂退仓·木箱铁件',
        story: '作坊抵债清退货柜，申报为车间设备与金属箱体，内部未逐件查验。',
        extraNote: '含金属箱体 1 件',
        packaging: 'crate',
        valueBand: 'junk',
        piles: [
          { cat: 'safe', tier: 'broken', exposure: 'partial', decoy: true },
          { cat: 'compressor', tier: 'broken', exposure: 'open' },
          { cat: 'cart', tier: 'broken', exposure: 'open' },
          { cat: 'drill', tier: 'broken', exposure: 'boxed' }
        ],
        surpriseCat: 'misc_parts'
      },
      {
        id: 'workshop_pallet_v3',
        name: '工厂退仓·封存设备',
        story: '船坞工具间盘点撤仓，重型箱体与带扣容器原样转拍。',
        extraNote: '重型木架封箱',
        packaging: 'locked_box',
        valueBand: 'good',
        piles: [
          { cat: 'safe', tier: 'good', exposure: 'partial' },
          { cat: 'console', tier: 'good', exposure: 'partial' },
          { cat: 'compressor', tier: 'good', exposure: 'open' },
          { cat: 'tool_set', tier: 'good', exposure: 'locked' }
        ],
        surpriseCat: 'brass_keys'
      }
    ]
  },
  {
    id: 'photo_studio',
    name: '老照相馆歇业柜',
    layoutType: 'collector_shop',
    venues: ['harbor', 'gallery', 'vault'],
    declared: '摄影器材及店铺陈设',
    source: '老照相馆',
    variants: [
      {
        id: 'photo_studio_v1',
        name: '老照相馆·陈设封箱',
        story: '老照相馆歇业后人委托清运，店堂陈列件与封存箱体混装，未拆封复核。',
        extraNote: '店堂摆件与封存器材',
        packaging: 'locked_box',
        valueBand: 'good',
        piles: [
          { cat: 'tlr_camera', tier: 'good', exposure: 'locked' },
          { cat: 'tlr_camera', tier: 'broken', exposure: 'open', decoy: true },
          { cat: 'projector', tier: 'repair', exposure: 'partial' },
          { cat: 'negatives', tier: 'good', exposure: 'boxed' }
        ],
        surpriseCat: 'negatives'
      },
      {
        id: 'photo_studio_v2',
        name: '老照相馆·纸箱耗材',
        story: '社区影楼退租清仓，申报含店堂装饰、放映设备与纸箱装耗材。',
        extraNote: '店堂装饰与耗材',
        packaging: 'carton',
        valueBand: 'junk',
        piles: [
          { cat: 'film_rolls', tier: 'broken', exposure: 'boxed' },
          { cat: 'projector', tier: 'broken', exposure: 'open', decoy: true },
          { cat: 'painting', tier: 'broken', exposure: 'open' },
          { cat: 'radio', tier: 'broken', exposure: 'partial' }
        ],
        surpriseCat: 'misc_parts'
      },
      {
        id: 'photo_studio_v3',
        name: '老照相馆·影音木箱',
        story: '流动放映队解散上拍，柜内为木箱器材、音频设备及装框画作。',
        extraNote: '防潮箱与纸箱混装',
        packaging: 'crate',
        valueBand: 'jackpot',
        piles: [
          { cat: 'projector', tier: 'collector', exposure: 'partial' },
          { cat: 'amplifier', tier: 'good', exposure: 'partial' },
          { cat: 'negatives', tier: 'collector', exposure: 'locked' },
          { cat: 'painting', tier: 'repair', exposure: 'open', decoy: true }
        ],
        surpriseCat: 'brass_keys'
      }
    ]
  },
  {
    id: 'courier_returns',
    name: '退货混装快递柜',
    layoutType: 'return_mixed',
    venues: ['warehouse', 'regional', 'harbor'],
    declared: '混装日用与小件',
    source: '退货混装',
    variants: [
      {
        id: 'courier_returns_v1',
        name: '退货混装·零散批次',
        story: '驿站积压退货批次，外箱封口新旧不一，未逐件清点功能。',
        extraNote: '多批次退货箱',
        packaging: 'carton',
        valueBand: 'junk',
        piles: [
          { cat: 'console', tier: 'broken', exposure: 'boxed', decoy: true },
          { cat: 'fan', tier: 'broken', exposure: 'open' },
          { cat: 'drill', tier: 'broken', exposure: 'boxed' },
          { cat: 'kitchenware', tier: 'broken', exposure: 'open' }
        ],
        surpriseCat: 'misc_parts'
      },
      {
        id: 'courier_returns_v2',
        name: '退货混装·日用尾货',
        story: '仓库尾货整批转拍，外箱标签杂乱，包含小件家电与耗材纸箱。',
        extraNote: '封箱与敞开件混装',
        packaging: 'carton',
        valueBand: 'small',
        piles: [
          { cat: 'inner_tubes', tier: 'good', exposure: 'boxed' },
          { cat: 'radio', tier: 'repair', exposure: 'partial' },
          { cat: 'racket', tier: 'repair', exposure: 'open', decoy: true },
          { cat: 'kitchenware', tier: 'repair', exposure: 'open' }
        ],
        surpriseCat: 'misc_parts'
      },
      {
        id: 'courier_returns_v3',
        name: '退货混装·转运退件',
        story: '跨城转运逾期退回，外箱贴有多张单号，内物规格与成色待现场核看。',
        extraNote: '含未拆封纸箱',
        packaging: 'crate',
        valueBand: 'normal',
        piles: [
          { cat: 'typewriter', tier: 'good', exposure: 'boxed' },
          { cat: 'racket', tier: 'good', exposure: 'partial' },
          { cat: 'radio', tier: 'good', exposure: 'open' },
          { cat: 'drill', tier: 'broken', exposure: 'open', decoy: true }
        ],
        surpriseCat: 'brass_keys'
      }
    ]
  },
  {
    id: 'flood_basement',
    name: '受潮地下室事故柜',
    layoutType: 'water_damage',
    venues: ['warehouse', 'regional', 'harbor', 'gallery', 'vault'],
    declared: '受潮清退杂物',
    source: '事故清退',
    variants: [
      {
        id: 'flood_basement_v1',
        name: '事故清退·地面纸箱',
        story: '仓库渗水后整批移交，现场地面留有水渍痕迹，按现状上拍。',
        extraNote: '事故现场整体清退',
        packaging: 'carton',
        valueBand: 'junk',
        piles: [
          { cat: 'cabinet', tier: 'broken', exposure: 'open', decoy: true },
          { cat: 'vinyl', tier: 'broken', exposure: 'boxed' },
          { cat: 'negatives', tier: 'broken', exposure: 'boxed' },
          { cat: 'chair', tier: 'broken', exposure: 'open' }
        ],
        surpriseCat: 'misc_parts'
      },
      {
        id: 'flood_basement_v2',
        name: '事故清退·货架分层',
        story: '地下室返潮后清出的物品，部分放置于货架上层，底层有积水痕。',
        extraNote: '含分层货架摆放',
        packaging: 'shelf',
        valueBand: 'normal',
        piles: [
          { cat: 'gramophone', tier: 'repair', exposure: 'partial' },
          { cat: 'radio', tier: 'good', exposure: 'open' },
          { cat: 'vinyl', tier: 'broken', exposure: 'boxed', decoy: true },
          { cat: 'kitchenware', tier: 'repair', exposure: 'open' }
        ],
        surpriseCat: 'brass_keys'
      },
      {
        id: 'flood_basement_v3',
        name: '事故清退·硬箱封存',
        story: '码头积水退柜，柜内包含带扣硬箱与敞开木件，内物未开检。',
        extraNote: '含硬箱 2 件',
        packaging: 'locked_box',
        valueBand: 'good',
        piles: [
          { cat: 'chest', tier: 'good', exposure: 'locked' },
          { cat: 'vase', tier: 'good', exposure: 'partial' },
          { cat: 'gramophone', tier: 'good', exposure: 'partial' },
          { cat: 'cabinet', tier: 'broken', exposure: 'open', decoy: true }
        ],
        surpriseCat: 'negatives'
      }
    ]
  },
  {
    id: 'antique_estate',
    name: '旧藏遗产整理柜',
    layoutType: 'collector_shop',
    venues: ['harbor', 'gallery', 'vault'],
    declared: '旧藏与陈列摆件',
    source: '遗产清运',
    variants: [
      {
        id: 'antique_estate_v1',
        name: '遗产清运·木盒与瓷器',
        story: '老住户后人委托移交整批旧藏，含包铜木盒及陈列件，未开检核价。',
        extraNote: '含木盒与装框件',
        packaging: 'locked_box',
        valueBand: 'normal',
        piles: [
          { cat: 'vase', tier: 'good', exposure: 'partial' },
          { cat: 'painting', tier: 'repair', exposure: 'open', decoy: true },
          { cat: 'chest', tier: 'good', exposure: 'locked' },
          { cat: 'kitchenware', tier: 'repair', exposure: 'open' }
        ],
        surpriseCat: 'brass_keys'
      },
      {
        id: 'antique_estate_v2',
        name: '遗产清运·光学旧仪',
        story: '老书房腾出的旧器械与装裱物，外箱标注不一，按现场状况整柜出让。',
        extraNote: '含精密旧件外箱',
        packaging: 'crate',
        valueBand: 'good',
        piles: [
          { cat: 'sextant', tier: 'good', exposure: 'locked' },
          { cat: 'telescope', tier: 'repair', exposure: 'partial', decoy: true },
          { cat: 'watch', tier: 'good', exposure: 'boxed' },
          { cat: 'gramophone', tier: 'repair', exposure: 'open' }
        ],
        surpriseCat: 'negatives'
      }
    ]
  },
  {
    id: 'theatre_backstage',
    name: '旧剧院后台清场柜',
    layoutType: 'moving_eviction',
    venues: ['regional', 'harbor', 'gallery'],
    declared: '演艺道具与影音',
    source: '剧场清场',
    variants: [
      {
        id: 'theatre_backstage_v1',
        name: '剧场清场·舞台影音',
        story: '老剧场改造撤出的后台物资，包含音频器材、木框画作及唱片箱。',
        extraNote: '后台器具与木箱混装',
        packaging: 'crate',
        valueBand: 'normal',
        piles: [
          { cat: 'gramophone', tier: 'repair', exposure: 'partial' },
          { cat: 'amplifier', tier: 'good', exposure: 'partial' },
          { cat: 'vinyl', tier: 'broken', exposure: 'boxed', decoy: true },
          { cat: 'painting', tier: 'repair', exposure: 'open' }
        ],
        surpriseCat: 'brass_keys'
      },
      {
        id: 'theatre_backstage_v2',
        name: '剧场清场·游艺机壳',
        story: '旧活动室清退的厅堂设备与道具箱，部分设备外壳有使用痕迹。',
        extraNote: '含大件立式机箱',
        packaging: 'pallet',
        valueBand: 'junk',
        piles: [
          { cat: 'arcade', tier: 'broken', exposure: 'open', decoy: true },
          { cat: 'projector', tier: 'broken', exposure: 'partial' },
          { cat: 'chair', tier: 'broken', exposure: 'open' },
          { cat: 'radio', tier: 'repair', exposure: 'open' }
        ],
        surpriseCat: 'misc_parts'
      }
    ]
  },
  {
    id: 'dock_machinery',
    name: '码头机务转运柜',
    layoutType: 'factory_pallet',
    venues: ['harbor', 'gallery', 'vault'],
    declared: '船用器械与仪表',
    source: '港务退仓',
    variants: [
      {
        id: 'dock_machinery_v1',
        name: '港务退仓·金属重件',
        story: '修船班组退仓物资，重型器具打好木托盘，仪表类装箱未逐件查验。',
        extraNote: '双托盘重货',
        packaging: 'pallet',
        valueBand: 'good',
        piles: [
          { cat: 'safe', tier: 'good', exposure: 'partial' },
          { cat: 'sextant', tier: 'good', exposure: 'locked' },
          { cat: 'compressor', tier: 'repair', exposure: 'open', decoy: true },
          { cat: 'cart', tier: 'good', exposure: 'open' }
        ],
        surpriseCat: 'brass_keys'
      },
      {
        id: 'dock_machinery_v2',
        name: '港务退仓·观测器材',
        story: '远航站撤点转运柜，包含测绘光学件、控制台及配套五金箱。',
        extraNote: '含防撞封存箱',
        packaging: 'locked_box',
        valueBand: 'normal',
        piles: [
          { cat: 'telescope', tier: 'good', exposure: 'partial' },
          { cat: 'console', tier: 'repair', exposure: 'partial', decoy: true },
          { cat: 'tool_set', tier: 'good', exposure: 'locked' },
          { cat: 'drill', tier: 'repair', exposure: 'boxed' }
        ],
        surpriseCat: 'misc_parts'
      }
    ]
  },
  {
    id: 'vault_consignment',
    name: '高端寄存专场柜',
    layoutType: 'collector_shop',
    venues: ['gallery', 'vault'],
    declared: '精密藏品与封存件',
    source: '寄存专场',
    variants: [
      {
        id: 'vault_consignment_v1',
        name: '寄存专场·封存仪表',
        story: '保管室到期移交的整批封存件，均为独立硬箱与木盒包装，现场未拆。',
        extraNote: '多件带扣硬箱',
        packaging: 'locked_box',
        valueBand: 'jackpot',
        piles: [
          { cat: 'watch', tier: 'collector', exposure: 'locked' },
          { cat: 'crown', tier: 'good', exposure: 'boxed', decoy: true },
          { cat: 'tlr_camera', tier: 'good', exposure: 'locked' },
          { cat: 'vase', tier: 'good', exposure: 'partial' }
        ],
        surpriseCat: 'negatives'
      },
      {
        id: 'vault_consignment_v2',
        name: '寄存专场·混合陈列',
        story: '私人展厅撤柜移交，柜内陈列品与封存音频件混装，成色需自行辨别。',
        extraNote: '陈列件与封箱混装',
        packaging: 'crate',
        valueBand: 'normal',
        piles: [
          { cat: 'painting', tier: 'broken', exposure: 'open', decoy: true },
          { cat: 'amplifier', tier: 'good', exposure: 'partial' },
          { cat: 'sextant', tier: 'repair', exposure: 'locked' },
          { cat: 'gramophone', tier: 'good', exposure: 'partial' }
        ],
        surpriseCat: 'brass_keys'
      }
    ]
  }
]

// Concise, natural clue templates (strictly <= 16 chars) per condition tier.
export const CONDITION_CLUES = {
  broken: {
    chair: ['裂口露出白海绵和钉子', '椅腿松晃，皮面脱胶'],
    cabinet: ['底脚发黑，抽屉卡死', '木纹重复像新贴皮'],
    chest: ['角花平印，漆皮起壳', '合页薄软，锁扣歪了'],
    fan: ['网罩压扁，塑料底座', '扇叶折痕明显，壳裂'],
    radio: ['玻璃管碎了，布面凹陷', '背板贴着塑料假表'],
    typewriter: ['色带发白，两键卡死', '键杆弯了，像摆拍道具'],
    sewing: ['压脚歪折，皮带断了', '薄片仿件，没真轮轴'],
    console: ['屏面斜裂，背标是贴纸', '像空展示壳，分量偏轻'],
    kitchenware: ['壶身凹瘪，茶盏有缺口', '掉釉严重，只能当旧货'],
    bicycle: ['车架焊裂，后轮缺辐条', '胎皮开裂，链条锈死'],
    motorcycle: ['壳件拼装，油底渗漏', '发动机缺件，车架磨痕'],
    moto_hub: ['轮毂铸字模糊且无胎', '副厂毛边，没有原厂印'],
    workbench: ['只是空架子，没装台钳', '桌面开裂，铁件锈穿'],
    tool_set: ['抽屉半空，剩几把散件', '杂牌混凑，海绵不对槽'],
    drill: ['电钻线断了，壳子裂', '夹头歪卡，壳身有裂缝'],
    inner_tubes: ['封口破损，胶皮干裂', '包装破了，像是旧库存'],
    cart: ['滑轨歪斜，轮子卡死', '铁牌用胶粘的没铆钉'],
    compressor: ['单表空罐，假弯管插件', '罐体锈穿，气压表碎了'],
    safe: ['锁盘透光，薄壳塑料感', '边缘有钻痕，分量发虚'],
    tlr_camera: ['侧贴“陈列样品”无快门孔', '假镜罩，背无快门线孔'],
    projector: ['无片门，像是手摇模型', '镜筒撞凹，带轮是假的'],
    vinyl: ['箱底鼓起，唱片泡水翘了', '盘面划痕深，潮味重'],
    negatives: ['底片发霉粘在一起了', '盒角泡软，有白霉斑'],
    film_rolls: ['胶卷盒印“有效期 1998”', '封口发黄，早就过期'],
    gramophone: ['号角接缝溢胶，漆脱落', '像摆设道具，摇柄空转'],
    amplifier: ['电子管碎了，面窗磕裂', '假变压罩，拿起来虚轻'],
    arcade: ['空机壳，摇杆胶套破了', '屏幕划花，机壳松垮'],
    painting: ['斜光下全是整齐印刷网点', '边角破损，是印的复制画'],
    sextant: ['刻度是贴纸，角都翘了', '镜片崩边，有厚铜绿'],
    telescope: ['支脚箍断了，没寻星镜', '像陈列教学镜，筒内空'],
    vase: ['浪纹完全重复，转印接缝', '口沿有长裂纹，底足崩'],
    watch: ['表镜碎了，星点是平印', '表镜裂纹，表盘平印'],
    crown: ['合模缝粗糙，底层掉灰', '少颗主石，镶爪歪斜'],
    racket: ['拍线松断，单板画的纹', '握皮脱落，只算装饰拍'],
    brass_keys: ['全是锈铁杂钥，缺齿', '轻飘飘的仿古挂件'],
    misc_parts: ['零碎坏件，缺东少西', '塑料外壳多，没值钱件']
  },
  repair: {
    chair: ['老皮回弹，边角有磨痕', '木框稳当，皮面待补'],
    cabinet: ['榫卯扎实，底漆有划痕', '抽屉顺滑，缺一只拉手'],
    chest: ['云角是堆漆，前角待补', '老木箱身，锁片略松'],
    fan: ['全铁老底座，插线老化', '金属扇叶齐，待换线'],
    radio: ['核桃木箱真，旋钮缺盖', '玻璃管在位，要调电路'],
    typewriter: ['双色带是真的，待上油', '老机子齐整，字键发涩'],
    sewing: ['双节针杆，皮带待更换', '老帆布机，得调压脚'],
    console: ['真接口托架，键帽缺一', '屏幕完整，得查电源'],
    kitchenware: ['珐琅完好，只有小磕碰', '成套日常旧壶，还算净'],
    bicycle: ['胎侧27×1¼，链条锈红', '老钢架车，待换胎链'],
    motorcycle: ['双焰凹印真，油箱有锈', '底盘干燥，得做整备'],
    moto_hub: ['副厂件但成色挺新', '无明显裂痕，可作备件'],
    workbench: ['带小台钳，木台有磨损', '铁架扎实，台面待修'],
    tool_set: ['半套常用扳手，缺两号', '工具扎实，槽位不全'],
    drill: ['通电待检，钻头齐备', '老式金属壳，电刷旧'],
    inner_tubes: ['密封一般，抽查未漏气', '普通库存货，成色尚可'],
    cart: ['滑轨平直，漆面斑驳', '原车钢架，待换胶轮'],
    compressor: ['双表实焊，待重新打压', '气泵能转，压力表老化'],
    safe: ['厚钢板实重，锁齿卡涩', '真老金库，密码待修'],
    tlr_camera: ['干燥剂变粉，恐有轻霉', '真机编号全，快门待校'],
    projector: ['皮带断了，筒口有凹痕', '真片门机构，待整备'],
    vinyl: ['纸箱干燥，多为普通旧盘', '封套微黄，盘面尚可'],
    negatives: ['封盒完整，标签字迹略糊', '干燥存放，普通旧片'],
    film_rolls: ['室温存放，刚过期两年', '包装完整，可拍LOMO'],
    gramophone: ['手工敲边真，唱针断了', '铜号角完好，发条待修'],
    amplifier: ['三只实铸牛，缺两只管', '真老胆机，待换电容'],
    arcade: ['按键卡涩，侧缝漆面完好', '屏幕没漏液，待查电源'],
    painting: ['有厚涂笔触，边角轻蹭', '老画布尚可，框有小裂'],
    sextant: ['背弧有手刻线，镜片微雾', '黄铜旧藏，螺杆略紧'],
    telescope: ['有寻星镜，目镜需清理', '真铜老镜，支脚紧实'],
    vase: ['手绘钴蓝线，釉面有小磕', '底足款真，老窑微瑕'],
    watch: ['七星手刻点，表镜有划', '老怀表真芯，待洗油'],
    crown: ['暗槽有半星印，缺一小石', '分量扎实，待补镶'],
    racket: ['三层真木夹板，待换线', '老比赛拍，握皮尚可'],
    brass_keys: ['纯黄铜老钥，未编组', '成串铜件，略有氧化'],
    misc_parts: ['成色普通的旧配件', '实用小五金，分量实在']
  },
  good: {
    chair: ['皮面紧实，椅底有烫印', '铜钉齐整，针脚未断'],
    cabinet: ['榫肩带月牙印，四脚平', '黄铜拉手齐，抽屉顺'],
    chest: ['漆色温润，燕尾钉对齐', '四角包铜严实，品相好'],
    fan: ['海鸥铸印清晰，叶尖齐', '全铜机身，网罩平整'],
    radio: ['机芯钢印齐，玻璃管亮', '木皮光洁，旋钮顺滑'],
    typewriter: ['字体杆齐，色带湿润', '按键清脆，配原装提箱'],
    sewing: ['护套成对，黑漆锃亮', '配件齐全，转动顺畅'],
    console: ['两组实接口，屏面无裂', '防尘键盘完好，带铭牌'],
    kitchenware: ['珐琅光洁，釉色均匀', '成套老茶具，无缺口'],
    bicycle: ['高锰钢架，胎纹完好', '配件原装，几乎没锈'],
    motorcycle: ['号牌一致，金属接缝干', '成色精神，橡胶有弹性'],
    moto_hub: ['原厂钢印清晰，槽口齐', '成色干净，可直装'],
    workbench: ['台脚压进托盘，带重台钳', '整台扎实，螺丝齐全'],
    tool_set: ['海绵切槽齐整，没缺件', '一套常用扳手品相新'],
    drill: ['机身干净，配原厂钻盒', '功能完好，带备用电刷'],
    inner_tubes: ['封条未拆，标写新货', '塑封严实，橡胶柔软'],
    cart: ['铜牌两颗六角铆钉', '滑轨光洁，滚轮顺滑'],
    compressor: ['双表完好，止回筒实焊', '气罐厚实，刚过检测'],
    safe: ['齿背有细浪纹，锁舌顺', '厚重钢门，无撬痕'],
    tlr_camera: ['蓝色干燥剂，编号对发票', '海绵双圆孔，镜片透亮'],
    projector: ['导片轮齐全，皮带完好', '镜头清透，遮光叶齐'],
    vinyl: ['封套整洁，盘面几乎无痕', '干燥盒装，字迹清晰'],
    negatives: ['防潮柜挂锁，“客存勿动”', '干燥保存，编号连贯'],
    film_rolls: ['低温密封，还在有效期内', '银袋未开，批次挺新'],
    gramophone: ['唱针平直，手敲铜边齐', '发条饱满，摇柄顺滑'],
    amplifier: ['六只电子管齐，面窗清', '实铸三牛，接线工整'],
    arcade: ['出厂封漆完整，无漏液', '按键回弹脆，原厂板'],
    painting: ['晚霞颜料盖住桅杆线条', '厚涂笔触高，框也老'],
    sextant: ['一长两短校准刻痕清晰', '微调螺杆顺，镜片透'],
    telescope: ['双箍寻星镜，双层遮光', '调焦筒顺滑，光学清'],
    vase: ['底足三道浪尖末笔相连', '口沿完整，描金没脱'],
    watch: ['七星手工凹点，红宝石齐', '机芯清脆，走时稳'],
    crown: ['双槽暗印吻合，宝石齐', '金工精细，镶爪紧实'],
    racket: ['三层木夹板，拍线紧绷', '附带原罐，握皮完好'],
    brass_keys: ['带编号牌，成串老铜钥', '字印清晰，份量沉'],
    misc_parts: ['成色挺新，配件齐全', '带原厂标签，打包规整']
  },
  collector: {
    chair: ['底木压印极深，罕见编号', '原厂皮标，带老俱乐部章'],
    cabinet: ['顶楼房号牌全，榫工绝佳', '原厂登记簿夹在抽屉'],
    chest: ['早期老漆厚重，金云立体', '底板燕尾记与老单一致'],
    fan: ['初版船厂钢印，编号靠前', '保存如新，带原木提箱'],
    radio: ['电台留样徽标，台徽一致', '核桃木原箱，罕见品相'],
    typewriter: ['报社栏目组标，原装硬盒', '编号罕见，全套说明在'],
    sewing: ['工场长臂限定，成对护套', '带原厂木台和工具盒'],
    console: ['报关机房原装，编号齐', '罕见耐尘盘，资料齐备'],
    kitchenware: ['窑坊纪念款，底部手款', '整套带衬布，几乎未用'],
    bicycle: ['赛事原装车，内置走线', '车架号靠前，零件全原'],
    motorcycle: ['赛道首发凹印，原厂书', '铭牌双焰齐，里程极少'],
    moto_hub: ['原厂盒装库存，号全', '带防锈油纸，未上过车'],
    workbench: ['重型老钳工台，原厂铭牌', '带双台钳与抽屉附件'],
    tool_set: ['海绵印着厂标，原厂整套', '每格工具都在，极难得'],
    drill: ['船厂限量套箱，附件全', '铁箱烤漆完好，罕见款'],
    inner_tubes: ['整箱原封未拆，数量足', '批次新，胶质上乘'],
    cart: ['船厂原装全套，抽屉齐', '铜牌六角铆钉，无修补'],
    compressor: ['船坞原装双表，检测牌新', '连原厂备用管都在'],
    safe: ['造币厂特制标，锁齿如新', '双人联单全，重量惊人'],
    tlr_camera: ['蓝色干燥剂，名人旧藏票', '金环样机编号，原箱全'],
    projector: ['试制原机编号，遮光筒齐', '带原装铝箱与说明书'],
    vinyl: ['首版封套无折，标贴少见', '干爽竖放，带首版编号'],
    negatives: ['铅封档案盒，“首映原底”', '金盘原底，防潮保存'],
    film_rolls: ['停产绝版卷，全程冷藏标', '罕见批次，银袋密封'],
    gramophone: ['首演金标铭牌，铜号角新', '手敲点密，原厂针盒在'],
    amplifier: ['录音棚限定，编号配对', '六管全原配，资料齐全'],
    arcade: ['展会限定封漆，原机框', '投币箱和原厂板都在'],
    painting: ['背衬老题款，笔触层次厚', '附旧展标签，保存极好'],
    sextant: ['首航校准记号，原木箱全', '编号靠前，铜光温润'],
    telescope: ['港务测绘铭牌，三脚架全', '双镜片透亮，罕见整套'],
    vase: ['海贸行底足记，金边如新', '三浪相连，配原装锦盒'],
    watch: ['首批七星铭刻，表盒齐全', '原厂证书对号，珍稀'],
    crown: ['商会暗槽星印，原丝绒盒', '宝石满镶，工艺精致'],
    racket: ['赛事纪念整套，原筒封全', '拍喉三层压印，罕见'],
    brass_keys: ['整套带牌柜钥，挂原皮圈', '老旅馆房号全，少见'],
    misc_parts: ['带限量铜章，品相罕见', '原封纪念套，保存极好']
  }
}

export const EXTERIOR_CLUES = {
  broken: {
    inner_tubes: ['封口破开，箱角发软', '箱面写旧库存，封条断'],
    vinyl: ['箱底鼓起，有暗水痕', '纸箱发潮，底角起霉'],
    negatives: ['盒角泡软，有白霉斑', '外封受潮，字迹洇开'],
    film_rolls: ['胶卷盒印“有效期 1998”', '外箱封口发黄已过期'],
    drill: ['箱壳压裂，晃动有异响', '旧纸箱封口已扯开'],
    console: ['外箱角凹陷，分量偏轻', '背标贴纸翘起像返修'],
    tool_set: ['锁扣松动，拎着分量轻', '红柜外贴杂牌旧标签'],
    default: ['外箱压瘪，封口已破损', '箱底发软，有暗水渍痕']
  },
  repair: {
    inner_tubes: ['纸箱干燥，封口略松', '外标普通库存，尚完好'],
    vinyl: ['纸箱干燥，标写旧唱片', '封套微黄，边角还整'],
    negatives: ['外盒完整，标签字略糊', '干燥存放，贴旧档编号'],
    film_rolls: ['外盒干爽，刚过期两年', '常温箱封，批号还新'],
    drill: ['外盒干燥，写待检器具', '铁箱有磨痕，锁扣齐'],
    tool_set: ['锁扣完好，拎着沉甸甸', '外贴工具清单，略旧'],
    default: ['外箱尚完整，角有磨痕', '封条略旧，拎着有分量']
  },
  good: {
    inner_tubes: ['封条未拆，标写新货', '塑封严实，箱面干爽'],
    vinyl: ['纸箱干爽，封口齐整', '外贴分类标，无水痕'],
    negatives: ['防潮盒挂锁，“客存勿动”', '干燥封存，编号连贯'],
    film_rolls: ['低温密封，还在有效期', '银袋箱封未开，批号新'],
    drill: ['原厂箱封完整，字迹清', '箱体干爽，附件标齐全'],
    tool_set: ['外贴重型厂牌，锁扣紧', '箱体扎实，沉手无晃动'],
    tlr_camera: ['外窗干燥剂蓝，印417', '防潮箱严实，外标完整'],
    typewriter: ['原装硬箱完好，扣具齐', '提箱皮面光洁，无潮痕'],
    chest: ['包铜木盒严实，漆色亮', '锁扣铜件齐，盒身干燥'],
    default: ['原箱封条完好，干燥', '箱体干爽，编号清晰']
  },
  collector: {
    tool_set: ['外贴重型厂牌，编号全', '锁扣完好，箱体极沉'],
    negatives: ['铅封档案盒，“首映原底”', '防潮箱密闭，贴铅封'],
    tlr_camera: ['外窗干燥剂蓝，贴原号', '铝箱封严，印出厂标'],
    default: ['封条铅封齐，外标罕见', '原装硬箱干燥，编号全']
  }
}

export const DECOY_CLUES = {
  highBox: [
    '箱上红字写“轻拿 勿压”',
    '贴着旧保价单，字迹褪色',
    '外包装挺讲究，摆在正中',
    '手写“老货留存”挺醒目'
  ]
}

// Concrete, category-specific unverified rumors (strictly <= 16 chars)
// Replaces generic "卖家说有硬货" so every crate feels grounded and distinct.
export const SPECIFIC_RUMORS = {
  chair: ['邻户说皮椅当年店里定制', '搬运工称这椅是老厂款'],
  cabinet: ['搬运工说柜子是老实木件', '房东印象里没动过木柜'],
  chest: ['旧主亲戚称这盒很早收的', '传闻这只木盒带原厂漆'],
  fan: ['租客留话称台扇还能摇头', '邻居记得夏夜吹得挺凉'],
  radio: ['原租客说收音机前年刚修', '房东称接上电兴许能响'],
  typewriter: ['房东称原装提箱没拆过封', '旧书主说这机子少用过'],
  sewing: ['老街坊说机头踩起来顺溜', '搬家工人称箱里配件挺全'],
  console: ['仓管听说退货前能正常开机', '转运单边角写着“似好件”'],
  kitchenware: ['旧主口述成套壶没怎么用', '亲戚说这批瓷器收了好久'],
  bicycle: ['邻铺说长箱曾装过整台车', '搬运工觉得这箱挺像车架'],
  motorcycle: ['旧主吹嘘机头几乎没跑过', '邻铺说以前停着台进口车'],
  moto_hub: ['仓管误以为旁边还配有车', '伙计印象里这圈是原厂货'],
  workbench: ['房东听说台钳挺沉挺值钱', '学徒称整台一直放在铺里'],
  tool_set: ['铺伙计说抽屉里套齐着呢', '旧主称一套扳手从没借人'],
  drill: ['铺伙计说电钻刚换过碳刷', '搬运工觉得红箱挺像新货'],
  inner_tubes: ['店员回忆这箱好像没拆封', '账本残页提过新进二十条'],
  cart: ['厂务口述推车轮子刚换过', '车间师傅说以前挺结实'],
  compressor: ['车间传言气泵去年验过压', '老板娘说还能凑合打气'],
  safe: ['车间说那只铁箱锁着重料', '看门大爷记得它一直锁着'],
  tlr_camera: ['亲戚转述展示柜那台最贵', '店员说橱窗摆过老相机'],
  projector: ['影楼伙计说放映机带原盒', '邻铺记得放过几场露天片'],
  vinyl: ['旧货主称箱里压着首版盘', '邻居说他攒了一箱老唱片'],
  negatives: ['亲戚说柜里全是老照底片', '仓管听说纸盒一直放高处'],
  film_rolls: ['店员说这箱放在阴凉角落', '旧主口述还有一批未拆卷'],
  gramophone: ['亲戚转述摇两圈就能出声', '房东记得老宅摆过留声机'],
  amplifier: ['旧友说这台胆机推力很大', '仓管觉得分量沉应该值钱'],
  arcade: ['老板称机箱只坏了个插头', '邻铺记得前年还通着电'],
  painting: ['房东说这幅画是朋友送的', '亲戚觉得金框挂画挺值钱'],
  sextant: ['旧主口述是老船长留下来的', '店员说摆橱窗问的人挺多'],
  telescope: ['邻铺说这镜子以前看海用', '旧主称镜片还算清楚'],
  vase: ['亲戚转述是老窑手绘款式', '搬运工说包了好几层纸'],
  watch: ['旧主说走时以前挺准的', '表铺学徒觉得像是老芯'],
  crown: ['旧货主称盒里留着旧饰件', '亲戚说摆着挺像老工首饰'],
  racket: ['仓管听说退货拍子几乎新', '球友说这牌子老款挺抢手'],
  brass_keys: ['房东印象里是老旅馆成串钥', '搬运工说盒底有点压手'],
  misc_parts: ['伙计说小盒里混着老铜件', '搬运工听见里头哗啦响'],
  default: ['旧主托人捎话称成色尚可', '仓管凭印象觉得分量不轻']
}
