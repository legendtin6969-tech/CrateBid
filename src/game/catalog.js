import {NEW_TYPES} from './stock.js'
// All lots, manufacturers, provenance stories and valuations are fictional.
// The first two grades lack authenticated provenance, the last two have it.
// In each pair the second object is intact. These are two independent clues.
export const TYPES={
  chair:{
    name:'枫桥俱乐部椅',category:'皮革扶手椅',port:'奥克兰',source:'俱乐部旧库',base:870,weight:46,rival:'boss',accessory:'kit',
    detail:'老球房打烊前，把最后一排深红扶手椅送进了仓库。据说木匠在每把椅子底下都留了一枚枫叶。',
    clue:'皮革与铜钉',hint:'一截弧形皮边，缝线附近有铜钉。',stamp:'椅底烫印',
    condition:['右扶手塌陷，皮革开线','皮面回弹，针脚没有断线'],
    craft:['枫叶是油墨平印，图形一擦就掉','枫叶烫痕压进了木纤维'],
    grades:['破损仿制椅','复刻扶手椅','原装待修椅','初代俱乐部椅']
  },
  radio:{
    name:'晚风收音机',category:'台式收音机',port:'西雅图',source:'广播站',base:780,weight:12,rival:'expert',accessory:'record',
    detail:'沿岸电台用小木箱收听渔船报平安。晚风系列最后一批机器用的是手工弯折的核桃木贴皮。',
    clue:'乳白刻度',hint:'细密刻线旁粘着一小片织网。',stamp:'机芯钢印',
    condition:['喇叭布凹陷，玻璃管已经碎裂','音量旋钮完好，玻璃管都在位'],
    craft:['背板频率表是新贴的塑料薄片','机芯上压着与频率表相同的台徽'],
    grades:['拼装坏机','仿古收音机','原装待修机','电台留样机']
  },
  cabinet:{
    name:'梧桐抽屉柜',category:'木制抽屉柜',port:'波特兰',source:'老旅馆',base:960,weight:77,rival:'boss',accessory:'key',
    detail:'这批木柜从老旅馆的顶楼撤下。登记簿上，每一道抽屉都有独立的房号。',
    clue:'黄铜拉手',hint:'木面有平行细缝，边缘压着弧形铜片。',stamp:'背板木工印',
    condition:['最下层抽屉斜卡，右后脚有水渍','抽屉接缝均匀，四脚没有裂纹'],
    craft:['木纹重复，抽屉两边有现代订钉','榫肩后有一枚朝内的月牙凿痕'],
    grades:['受潮拼装柜','后配仿制柜','原装待修柜','顶楼整套原柜']
  },
  fan:{
    name:'海盐台扇',category:'复古台扇',port:'长滩',source:'船厂值班室',base:740,weight:9,rival:'boss',accessory:'kit',
    detail:'船厂工人叫它“小海风”。小巧的绿色电扇曾一路跟着夜班工人，从食堂搬到值班室。',
    clue:'弧面网罩',hint:'漆面金属丝向同一点收拢。',stamp:'底座铸印',
    condition:['网罩被压扁，一枚扇叶有折痕','叶尖等距，网罩和底座都很平整'],
    craft:['底座是两片塑料合壳，刻字很浅','叶片铆钉与机头铸号均有海鸥纹'],
    grades:['坏掉的仿品','仿古台扇','初代待修扇','船厂初版台扇']
  },
  cart:{
    name:'海狸巡修车',category:'移动工具车',port:'长滩',source:'船厂维修部',base:930,weight:139,rival:'boss',accessory:'kit',
    detail:'老船坞里沿着轨道修吊车的移动工作台。铜牌铆在第三层，维修班交接时只认两颗六角铆钉。',
    clue:'滚轮胶边',hint:'胎面有细斜纹，后方是一截钢制滑轨。',stamp:'钢印',
    condition:['底部滑轨歪斜，有锈斑','滑轨平直，边角无锈'],
    craft:['薄铁牌用胶粘住，两侧没有铆钉','铜牌两端各有一颗六角铆钉'],
    grades:['滑轨断裂仿品','后配维修车','船厂原车待修','船厂原装套件']
  },
  bike:{
    name:'赤焰 750',category:'复古机车',port:'横滨',source:'私人车库',base:1430,weight:226,rival:'boss',accessory:'kit',
    detail:'双缸引擎配手工铆接皮座。赤焰车友会第一年巡游时，把编号藏在了金边油箱的下方。',
    clue:'弧形胎纹',hint:'橡胶边缘有斜纹，胎侧压着一道绑带。',stamp:'钢印',
    condition:['绑带下有旧油渍','金属接缝干燥，无焊补'],
    craft:['手敲数字挤到一起，车架上有磨平的旧痕','车架和引擎有相同的双焰凹印'],
    grades:['拆件拼装车','改装公路版','原厂待整备版','赛道首发版']
  },
  sextant:{
    name:'北辰六分仪',category:'航海六分仪',port:'利物浦',source:'远航船队',base:1310,weight:6,rival:'expert',accessory:'compass',
    detail:'北辰号的船长用黄铜弧尺量出海天之间的夹角，刻度旁还留着他最后一次远航的校准记号。',
    clue:'黄铜弧尺',hint:'黄铜窄边弯成弧形，刻着细密分度。',stamp:'航海徽记',
    condition:['一片滤光镜崩边，刻度旁有铜绿','镜片完整，微调螺杆干净无锈'],
    craft:['刻度在透明贴纸上，边缘已经翘起','弧尺背面有一长两短三道校准刻痕'],
    grades:['破损仿品','陈列复刻版','舰长旧藏','首航纪念版']
  },
  arcade:{
    name:'潮汐号街机',category:'立式街机',port:'大阪',source:'游艺厅',base:1200,weight:153,rival:'boss',accessory:'token',
    detail:'一枚代币换三条命。机器侧板上的海浪，曾把商店街末端的玻璃橱窗染成蓝色。',
    clue:'磨亮的按键',hint:'塑料圆钮旁的油漆已经磨白。',stamp:'主板批号',
    condition:['电源板折断，摇杆胶套破裂','按键弹簧在位，屏幕边缘未见漏液'],
    craft:['后装的转接板盖住了原机插槽','出厂封漆横跨主板和固定螺丝'],
    grades:['空机壳','移植翻新版','原版待修机','展会限定版']
  },
  safe:{
    name:'铁卫金库',category:'机械保险柜',port:'鹿特丹',source:'银行旧库',base:1610,weight:344,rival:'boss',accessory:'key',
    detail:'厚重的铆边钢板配上六角黄铜锁盘。收藏这批老柜的人，很喜欢它们清脆的齿轮咬合声。',
    clue:'厚板铰链',hint:'一截沉重的铰链压在厚钢板上。',stamp:'锁芯刻印',
    condition:['锁盘留着钻痕，齿轮有一处缺口','齿轮完整，门轴和锁舌没有撬痕'],
    craft:['六角锁盘下露出一层薄塑料壳','锁齿内侧有连续的细浪纹'],
    grades:['钻损拼装柜','道具库柜','原装损锁柜','造币厂特制']
  },
  gramophone:{
    name:'金莺留声机',category:'黄铜留声机',port:'马赛',source:'旧剧院',base:1170,weight:24,rival:'expert',accessory:'record',
    detail:'一只卷边黄铜号角，一把上弦摇柄。剧院谢幕后，人们还会围着它坐到深夜。',
    clue:'卷边铜片',hint:'薄铜片边缘向外卷起，有一圈包边。',stamp:'唱臂铭牌',
    condition:['唱针折断，机芯里有散落的发条','唱针平直，发条和转盘都在位'],
    craft:['号角接缝有树脂溢出，金漆已经脱落','卷边铜片内侧有一排手工敲击点'],
    grades:['破损道具','仿古家用版','剧院待修版','首演金标版']
  },
  camera:{
    name:'银幕双反',category:'双反相机',port:'汉堡',source:'老照相馆',base:1380,weight:3,rival:'expert',accessory:'film',
    detail:'两枚镜头一上一下。取景器里留着细小的构图手刻线，主人曾带着它穿过战后的街巷。',
    clue:'黑皮与玻璃',hint:'黑皮缝隙里映出一小块弧面玻璃。',stamp:'镜头编号',
    condition:['后镜片布满霉斑，胶皮裂开','镜面透亮，快门帘没有破孔'],
    craft:['双镜头的下片背后只有一枚假镜罩','遮光罩和镜筒都有细小的三棱星刻线'],
    grades:['霉变模型机','展示复刻版','记者旧藏','金环样机']
  },
  vase:{
    name:'潮生描金瓶',category:'描金瓷瓶',port:'宁波',source:'海贸行库房',base:2160,weight:8,rival:'expert',accessory:'key',
    detail:'海贸行用一对潮生瓶招待远道而来的客人。工匠在肩部画了三组白浪，最后一道在瓶背合拢。',
    clue:'釉面金边',hint:'蓝白弧面边缘有一线金色。',stamp:'底足窑记',
    condition:['一条冰裂纹贯穿口沿，底足有崩口','口沿一圈连贯，釉面没有修补接缝'],
    craft:['浪纹完全重复，转印接缝在肩部错开','底足藏有三道钴蓝色浪尖，末笔相连'],
    grades:['破损复制瓶','近代复刻瓶','旧窑残器','海贸行初烧瓶']
  },
  painting:{
    name:'暮港归航',category:'海景油画',port:'里斯本',source:'航运行会',base:2390,weight:19,rival:'expert',accessory:'film',
    detail:'航运行会委托一位码头画师画下远航归来的帆船。柜里金色的太阳，是画师最后添上的一笔。',
    clue:'雕花金边',hint:'金色木边下压着一小片有颜料的粗布。',stamp:'画布题款',
    condition:['画布有两处针孔，左边框裂开','画布张力均匀，颜料层没有剥落'],
    craft:['斜光下，海面能看到排列整齐的油墨网点','晚霞的颜料盖在桅杆上，笔触有高低'],
    grades:['残损印刷品','装饰复制画','原作待修','行会委托原作']
  },
  watch:{
    name:'远星怀表',category:'机械怀表',port:'日内瓦',source:'藏家遗产库',base:2890,weight:1,rival:'expert',accessory:'key',
    detail:'远星钟表社在停业之前，给七名守夜人各做了一只金表。它们的秒针扫过同一片镂空星空。',
    clue:'细密刻度',hint:'圆形刻线旁露出细小的金属吊环。',stamp:'表桥刻印',
    condition:['表镜有裂缝，游丝缠在一处','表镜透亮，机芯的红宝石轴承都在'],
    craft:['表桥的星星和齿轮印在同一层薄板上','表桥内侧有七颗手工刻制的星点'],
    grades:['损坏仿表','机械复刻表','守夜人旧表','首批七星表']
  },
  crown:{
    name:'深蓝星冠',category:'镶宝金冠',port:'安特卫普',source:'珠宝商会',base:3260,weight:2,rival:'boss',accessory:'token',
    detail:'商会庆典订制的星冠以深蓝宝石为中心，两侧镶口如同正在涨潮的浪花。',
    clue:'绒布与金弧',hint:'红色绒布下露出一角镂空金属。',stamp:'内圈金印',
    condition:['侧边缺了一枚宝石，镶爪向外弯曲','宝石齐全，镶爪紧贴腰棱'],
    craft:['冠尖合模缝粗糙，底部有剥落的镀层','两层冠圈的暗槽里各藏半枚星印'],
    grades:['受损舞台冠','庆典复制冠','原冠缺石版','商会珍藏版']
  } ,
  ...NEW_TYPES
}

export const RARITIES=[
  {name:'残次',class:'common',mult:.28,short:'仿 · 损',meaning:'来历存疑，有破损'},
  {name:'复刻',class:'fine',mult:.61,short:'仿 · 好',meaning:'来历存疑，保存完好'},
  {name:'原装',class:'rare',mult:1.03,short:'真 · 损',meaning:'来源可靠，需要整修'},
  {name:'典藏',class:'legend',mult:1.57,short:'真 · 好',meaning:'来源可靠，保存完好'}
]
export const RIVALS={
  boss:{name:'金老板',tag:'88',style:'偏爱大件，愿意抬两档抢先。你跳价能让他少跟一到两档。'},
  expert:{name:'林博士',tag:'07',style:'爱收古董。看中真品会坚持到底，碰到来历不明的货也会提前放手。'},
  you:{name:'你',tag:'01'},none:{name:'拍卖师',tag:'00'}
}
export const ACCESSORIES={
  alarm:['缺针闹钟','双铃闹钟','黄铜双铃钟','铁路局纪念钟'],
  teapot:['掉釉提梁壶','珐琅水壶','描花珐琅壶','窑坊纪念壶'],
  lantern:['锈蚀船灯','手提船灯','黄铜防风灯','首航纪念船灯'],
  drill:['拆机电钻','手持电钻','电钻工具套件','船厂限量工具组'],
  tea:['缺口茶盏','青花茶盏','描金茶盏','窑主手绘盏'],
  flask:['凹陷水壶','旅行水壶','搪瓷水壶','远征纪念壶'],
  radioCell:['旧电源','便携电源','户外电源','科考队限定电源'],
  kit:['散装工具','随车工具盒','黄铜修理套件','原厂维修工具'],
  key:['旧钥匙','黄铜钥匙串','编号柜钥','整套收藏钥匙'],
  record:['旧唱片','怀旧唱片','剧院试音碟','首版黑胶套装'],
  compass:['生锈罗盘','旅行罗盘','黄铜罗盘','领航员罗盘'],
  token:['散装代币','纪念铜章','珐琅纪念章','金边纪念章'],
  film:['空胶片盘','旧胶片','档案底片','首映原底片']
}
// Global market knowledge replaces venue multipliers. Higher venues are harder
// because cargo is more mixed, decoys are trickier, rivals are sharper, and stakes rise.
const local=['chair','radio','cabinet','fan','cart','sewing','console','racket','typewriter','bench','bicycle','chest','amplifier','wheel']
const regional=[...local,'projector','compressor','arcade','camera','gramophone']
const ocean=[...regional,'bike','telescope','safe','sextant','vase']
const trade=['chair','cabinet','bike','vase','painting','sextant','gramophone','camera','watch','safe','amplifier','typewriter','projector','telescope','bicycle','console','chest','racket','sewing']
export const VENUES={
  warehouse:{
    level:0,code:'YARD',name:'本地仓库',nickname:'仓库',place:'西岸 · 本地仓库',dest:'西岸分拨库',
    rep:0,rounds:4,funds:1500,goal:1800,step:25,median:300,haulBase:40,
    piles:[3,4],decoys:[0,1],sameScreenCounter:true,authenticityPiles:0,surpriseCap:.20,
    rivals:2,rivalErr:[.25,.50],decoyFallProb:.60,pool:local,
    desc:'租客清退和旧货混装。不限时看货，学会翻价目册。'
  },
  regional:{
    level:1,code:'HUBS',name:'区域物流市场',nickname:'转运站',place:'奥克兰 · 联运站',dest:'奥克兰',
    rep:5,rounds:4,funds:2500,goal:3100,step:50,median:600,haulBase:80,
    piles:[4,5],decoys:[1,1],sameScreenCounter:false,authenticityPiles:0,surpriseCap:.20,
    rivals:2,rivalErr:[.20,.45],decoyFallProb:.50,pool:regional,
    desc:'店面清仓与零担混装。干扰变多，留意过磅和细节。'
  },
  harbor:{
    level:2,code:'PORT',name:'跨境港口',nickname:'码头',place:'长滩 · 海运码头',dest:'长滩',
    rep:12,rounds:5,funds:4000,goal:5000,step:100,median:1100,haulBase:150,
    piles:[5,6],decoys:[1,2],sameScreenCounter:false,authenticityPiles:1,surpriseCap:.15,
    rivals:3,rivalErr:[.15,.40],decoyFallProb:.40,pool:ocean,
    desc:'三人同席。货里开始混进模型和复制品，别信第一眼。'
  },
  gallery:{
    level:3,code:'ARTS',name:'国际拍卖厅',nickname:'国际厅',place:'里斯本 · 国际厅',dest:'里斯本',
    rep:22,rounds:5,funds:7000,goal:8800,step:150,median:2000,haulBase:220,
    piles:[5,7],decoys:[2,2],sameScreenCounter:false,authenticityPiles:2,surpriseCap:.15,
    rivals:3,rivalErr:[.12,.35],decoyFallProb:.30,pool:trade,
    desc:'高价藏品与摆拍道具混在一起，反证常在轮间单据里。'
  },
  vault:{
    level:4,code:'GOLD',name:'大师收藏专场',nickname:'大师场',place:'安特卫普 · 收藏场',dest:'安特卫普',
    rep:36,rounds:5,funds:12000,goal:15000,step:250,median:4000,haulBase:350,
    piles:[6,7],decoys:[2,3],sameScreenCounter:false,authenticityPiles:2,surpriseCap:.15,
    rivals:3,rivalErr:[.08,.30],decoyFallProb:.20,pool:[...trade,'crown','arcade','wheel'],
    desc:'行家云集，真假难辨。看准证据再举牌，判断失误会减少本局货运积分。'
  }
}
export const VENUE_KEYS=Object.keys(VENUES)
