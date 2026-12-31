// All 10 existing buyer characters retained with v8.1 knowledge-based traits.
// Traits only speed up or sharpen judgment — they never expose hidden lot truth.
import {RIVALS} from './catalog.js'
import {PRICE_BOOK} from '../content/pricebook.js'

export const DEFAULT_ROLE='trader'
export const PLAYER_PADDLE_TAG='01'

export function playerPaddleTag(lot){
  const used=new Set(Object.values(lot?.styles??{}).map(r=>r?.tag).filter(Boolean))
  if(!used.has(PLAYER_PADDLE_TAG))return PLAYER_PADDLE_TAG
  for(let n=2;n<=99;n++){
    const tag=String(n).padStart(2,'0')
    if(!used.has(tag))return tag
  }
  return '01'
}

export const ROLES={
  trader:{
    name:'金老板',profession:'二手货商',tag:'88',color:'#df8764',icon:'coin',model:'boss',look:'silk',
    specialties:['chair','cabinet','safe','arcade','chest','typewriter','console','tool_set','kitchenware','brass_keys'],
    weakness:['vase','painting','crown'],
    skill:'熟悉家具和旧日用，看货时标出重点查验部位。',
    flaw:'碰上瓷器、画作和珠宝容易走眼。',
    style:'嘴上爱夸大，口袋深，抢顺眼的货会抬两档。',
    trait:'furnitureTag',
    budget:[.68,1.0],eye:.55,craft:.52,marginReq:.14,pressure:2,leap:.65,response:1.0
  },
  scholar:{
    name:'林博士',profession:'古董研究员',tag:'07',color:'#78c5ae',icon:'book',model:'expert',look:'tailor',
    specialties:['sextant','vase','painting','crown','telescope','chest','vinyl'],
    weakness:['fan','arcade','motorcycle'],
    skill:'熟悉文物和光学老件，价目册里多看一层工艺细档。',
    flaw:'对旧电器、街机和摩托不熟。',
    style:'话少谨慎，对版才跟，来历没坐实就放手。',
    trait:null,
    budget:[.55,.88],eye:.68,craft:.90,marginReq:.20,pressure:0,leap:.15,response:1.4
  },
  mechanic:{
    name:'周扳手',profession:'机车技师',tag:'16',color:'#81b3db',icon:'bolt',model:'boss',look:'workwear',
    specialties:['motorcycle','bicycle','moto_hub','workbench','tool_set','drill','inner_tubes','cart','compressor','sewing','fan','safe'],
    weakness:['painting','vase'],
    skill:'熟悉车件和工具，一眼分出副厂、待修和原厂套。',
    flaw:'看画和瓷器基本靠猜。',
    style:'直来直去，能修的机器敢出手，到线立马撤。',
    trait:null,
    budget:[.58,.95],eye:.62,craft:.65,marginReq:.16,pressure:1,leap:.50,response:.95
  },
  restorer:{
    name:'许素漆',profession:'木器修复师',tag:'24',color:'#deae78',icon:'box',model:'expert',look:'apron',
    specialties:['chair','cabinet','gramophone','chest','racket','sewing'],
    weakness:['motorcycle','tlr_camera','arcade'],
    skill:'擅长木器和漆件，分得清磕碰好补还是泡水报废。',
    flaw:'不熟机车、相机和街机。',
    style:'沉稳耐看，算上工时才出价，很少乱抬。',
    trait:null,
    budget:[.50,.86],eye:.60,craft:.76,marginReq:.22,pressure:2,leap:.15,response:1.3
  },
  technician:{
    name:'韩小波',profession:'电子维修师',tag:'32',color:'#a0c76d',icon:'gear',model:'boss',look:'utility',
    specialties:['radio','fan','arcade','amplifier','projector','console','compressor','drill'],
    weakness:['sextant','watch','crown'],
    skill:'熟悉电器和仪表，能判断能不能救活或拆件卖。',
    flaw:'不熟古董仪表和珠宝。',
    style:'胆子偏大，总觉得自己能修好，爱多跟一口。',
    trait:null,
    budget:[.48,.85],eye:.59,craft:.64,marginReq:.18,pressure:2,leap:.35,response:1.12
  },
  photographer:{
    name:'罗小满',profession:'胶片摄影师',tag:'41',color:'#c793ba',icon:'eye',model:'expert',look:'field',
    specialties:['tlr_camera','projector','negatives','film_rolls','painting','radio','telescope','racket','vinyl'],
    weakness:['safe','cabinet','motorcycle'],
    skill:'熟悉影像器材；受潮、发霉这类状态线索自动高亮。',
    flaw:'不熟大设备和家具，预算也偏紧。',
    style:'挑品相、话柔和，超了心里价就果断恭喜别人。',
    trait:'moistureHighlight',
    budget:[.45,.78],eye:.60,craft:.78,marginReq:.18,pressure:1,leap:.18,response:1.35
  },
  horologist:{
    name:'顾时针',profession:'古董钟表匠',tag:'56',color:'#94b6ba',icon:'time',model:'boss',look:'waistcoat',
    specialties:['watch','sextant','safe','typewriter','sewing','telescope','brass_keys'],
    weakness:['arcade','fan','painting'],
    skill:'认得精密结构和铭牌编号，假货仿品一眼剔掉。',
    flaw:'对街机、电扇和画作兴致不高。',
    style:'账算得极细，不对版立刻收手。',
    trait:null,
    budget:[.52,.90],eye:.66,craft:.88,marginReq:.20,pressure:0,leap:.18,response:1.48
  },
  curator:{
    name:'唐月白',profession:'画廊策展人',tag:'63',color:'#aaa6e6',icon:'gallery',model:'expert',look:'gallery',
    specialties:['painting','vase','tlr_camera','projector','negatives','chest','racket'],
    weakness:['fan','safe','arcade'],
    skill:'熟悉展品和原作笔触，陈列模型骗不过她。',
    flaw:'对老工具、保险柜和街机不在行。',
    style:'果断爱夸，展厅需要的真货会主动加两档。',
    trait:null,
    budget:[.58,.98],eye:.62,craft:.82,marginReq:.17,pressure:1,leap:.42,response:1.08
  },
  jeweler:{
    name:'沈金砂',profession:'金工珠宝师',tag:'74',color:'#ead182',icon:'crown',model:'expert',look:'atelier',
    specialties:['crown','watch','gramophone','sextant','moto_hub','telescope'],
    weakness:['chair','cabinet','motorcycle'],
    skill:'懂金属镀层和手工敲纹，只按真料给价。',
    flaw:'不熟家具和重型车件。',
    style:'执着稳重，真金属工艺敢追价。',
    trait:null,
    budget:[.60,.98],eye:.63,craft:.86,marginReq:.16,pressure:0,leap:.38,response:1.25
  },
  salvager:{
    name:'梁海锚',profession:'码头物流商',tag:'95',color:'#e29370',icon:'anchor',model:'boss',look:'dock',
    specialties:['sextant','motorcycle','bicycle','cart','safe','moto_hub','workbench','compressor'],
    weakness:['watch','painting','tlr_camera'],
    skill:'懂重货分量；货运卡上直接看到每件包装的重量。',
    flaw:'对钟表、画和相机没那么敏感。',
    style:'性子急、出手快，超了车钱就不跟。',
    trait:'packageWeights',
    budget:[.55,.98],eye:.52,craft:.58,marginReq:.15,pressure:2,leap:.55,response:.85
  }
}

export function isRole(id){
  return typeof id==='string'&&Object.hasOwn(ROLES,id)
}

export function rivalRole(lot,slot){
  const id=lot?.styles?.[slot]?.role
  return isRole(id)?ROLES[id]:RIVALS[slot]
}

export const rivalName=(lot,slot)=>rivalRole(lot,slot)?.name??'流拍'

export function isSpecialtyCategory(roleId,categoryId){
  const r=ROLES[roleId]
  return Boolean(r&&categoryId&&r.specialties.includes(categoryId))
}

export function isWeakCategory(roleId,categoryId){
  const r=ROLES[roleId]
  return Boolean(r&&categoryId&&r.weakness.includes(categoryId))
}

export function specialtyClueTip(roleId,clue){
  if(!roleId||!clue||clue.unattributed)return ''
  const entry=clue.category?PRICE_BOOK[clue.category]:null
  if(entry&&entry.specialtyRoles?.includes(roleId)&&entry.specialtyTip){
    return entry.specialtyTip
  }
  const r=ROLES[roleId]
  if(r&&clue.category&&r.specialties.includes(clue.category)){
    const tips={
      trader:'能走量，别压太狠。',
      scholar:'年代和手艺得对上。',
      mechanic:'能修就值回工钱。',
      restorer:'没泡水就还有救。',
      technician:'看芯子，别看旧壳。',
      photographer:'潮霉最砍品相价。',
      horologist:'铭牌对版才算数。',
      curator:'摆件别当原作收。',
      jeweler:'掂分量，看接缝。',
      salvager:'先算重量和车钱。'
    }
    return tips[roleId]??''
  }
  return ''
}

export function isMoistureClue(clue){
  return Boolean(clue&&/水|潮|霉|鼓起|干裂|干燥剂/.test(clue.shortText||''))
}

export function furnitureConditionBadge(roleId,pile){
  if(roleId!=='trader'||!pile)return ''
  if(['chair','cabinet','chest'].includes(pile.category))return '查木框/接缝'
  if(['radio','fan','typewriter','sewing'].includes(pile.category))return '查机壳/铭牌'
  return ''
}

// Compatibility shim used by legacy checks if referenced
export function attention(role,categoryOrTitle){
  const r=ROLES[role]
  if(!r)return 0
  if(r.specialties.includes(categoryOrTitle))return 1
  if(r.weakness.includes(categoryOrTitle))return -1
  return 0
}
