import {TYPES,ACCESSORIES,VENUES,VENUE_KEYS} from './catalog.js'
import {edgeReport,partialMark,indicator} from './observations.js'
import {random,shuffled,clamp} from './random.js'

// Optional, authored case book. Only an explicitly entered code selects one.
// The probabilistic deck never calls this to tune a player's winnings.
export const FILES={
 YARDF01:{kind:'fan',grade:1,tier:0,port:'长滩',theme:'reuse',industry:'宿舍管理处',spares:[['kit',0],['flask',1]],story:'宿舍关停后借了厂史馆的旧木箱，封面年份早于箱内的装配批号。'},
 YARDF02:{kind:'sewing',grade:2,tier:1,port:'上海',theme:'damage',industry:'帆布工场',spares:[['kit',2],['key',1],['tea',0]],story:'吊装时一角受撞。压脚和传动轮要修，随货工具仍可整套出售。'},
 HUBSF03:{kind:'bicycle',grade:3,tier:1,port:'西雅图',theme:'relay',industry:'运动会器材库',spares:[['kit',2],['flask',2],['token',1]],story:'转运时重打了箱唛。薄胎、内走线和去皮后的轻载排除了重型车。'},
 HUBSF04:{kind:'wheel',grade:1,tier:0,port:'长滩',theme:'reuse',industry:'越野修配站',spares:[['kit',1],['key',0],['drill',2]],story:'维修站沿用了整车周转箱，重量只够一组传动件，副厂件也能用。'},
 PORTF05:{kind:'bike',grade:2,tier:1,port:'横滨',via:'大阪',theme:'damage',industry:'巡回展车队',spares:[['kit',2],['key',1],['flask',0],['token',2]],story:'宽胎和双焰凹印能互证车源，但底板渗油，搬运和修整吃掉了一截差价。'},
 PORTF06:{kind:'compressor',grade:0,tier:0,port:'西雅图',via:'横滨',theme:'clone',industry:'船厂工具间',spares:[['kit',1],['drill',2],['lantern',1]],story:'旧铭牌移植到了拆件机，压力表座有拼痕。别把整修预算都留给竞价。'},
 ARTSF07:{kind:'projector',grade:2,tier:2,port:'马赛',via:'汉堡',theme:'archive',industry:'巡映器材库',spares:[['film',2],['kit',1],['film',3],['record',0]],story:'器材有伤。提单另列内盒，交接簿有留样批次，片盒底层保留着首映原底片。'},
 ARTSF08:{kind:'vase',grade:1,tier:0,port:'宁波',via:'上海',theme:'clone',industry:'展览布置行',spares:[['tea',1],['key',0],['teapot',2]],story:'同号展陈复制品，转印接缝和重复的浪纹与旧窑工序相悖。随箱茶具仍能变卖。'},
 GOLDF09:{kind:'watch',grade:3,tier:3,port:'汉堡',via:'马赛',theme:'repair',industry:'遗产保管行',spares:[['key',2],['token',1],['alarm',2],['compass',1]],story:'旧照中的碎镜已换，回执比照片晚三天。七颗深浅不同的星点、投保与双人签收相互印证。'},
 GOLDF10:{kind:'painting',grade:0,tier:0,port:'里斯本',via:'鹿特丹',theme:'mismatch',industry:'海运旧藏清退',spares:[['film',1],['record',2],['token',1]],story:'同号标签来自旧画框。红蜡只要求双人签收，提单仍是普通运单。修单早于旧照，画芯有规则墨点且仍有损。'}
}
// Exact text in older active games is part of the original sealed snapshot.
const previousStories={
  ARTSF07:'器材有伤。提单另列恒温盒与首演批记，真正稀少的东西藏在片盒底层。',
  GOLDF09:'旧照中的碎镜已换，回执日期晚于换封。七颗深浅不同的星点与限量联单互证。',
  GOLDF10:'同号标签和高保费来自旧框。旧修单早于进水事故，画芯有规则墨点且仍有损。',
}
export function venueOf(seed){
  return VENUE_KEYS.find(k=>seed.startsWith(VENUES[k].code))??'harbor'
}
export function deck(code){
  const v=VENUES[venueOf(code)],caseFile=FILES[code]
  const rng=random(code+'/manifest-order')
  const list=shuffled(v.pool,rng)
  return (caseFile?[caseFile.kind,...list.filter(k=>k!==caseFile.kind)]:list).slice(0,v.rounds)
}

const letters='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function newCode(venue='warehouse',recent=[],bytes=crypto.getRandomValues(new Uint8Array(10))){
  const prefix=venue==='night'?'NITE':VENUES[venue].code
  // Reject only collisions in the recent queue. No price, grade, strategy
  // or simulated outcome is evaluated when selecting a seed.
  const base=prefix+Array.from(bytes,b=>letters[b%32]).join('')
  const history=recent.slice(-15).map(x=>x.kind)
  const fingerprints=new Set(recent.slice(-12).map(x=>x.fingerprint))
  let best=null,lowest=Infinity
  for(let n=0;n<2048;n++){
    const code=n?base.slice(0,12)+n.toString(36).toUpperCase().padStart(3,'0'):base
    const dealt=deck(code),prior=history.slice()
    let penalty=0
    for(const key of dealt){
      if(prior.slice(-9).includes(key))penalty+=1000
      else if(prior.slice(-14).includes(key))penalty++
      prior.push(key)
    }
    if(penalty<lowest){
      if(penalty>=1000&&fingerprints.size&&dealt.some((k,i)=>history.includes(k)&&fingerprints.has(shipment(code,i).fingerprint)))continue
      best=code;lowest=penalty
    }
    if(!penalty||n>100&&lowest<1000)break
  }
  return best??base
}

const families={
 home:{kinds:['chair','cabinet','chest','sewing','fan','radio','typewriter'],ports:['宁波','波特兰','上海','西雅图','奥克兰'],sources:['旧店清场','旅馆改装','公寓寄存','工厂宿舍'],declared:['室内陈设','旅店旧货','办公杂货'],parts:['key','tea','flask','teapot','alarm','kit']},
 tools:{kinds:['cart','compressor','bench','safe','wheel','bike'],ports:['西雅图','横滨','长滩','鹿特丹','大阪','上海'],sources:['船坞后勤','修配行','巡展仓库','设备租赁'],declared:['工业配件','维修物资','车间合售'],parts:['drill','kit','flask','lantern','key','radioCell']},
 sport:{kinds:['racket','bicycle'],ports:['利物浦','长滩','西雅图','横滨','波特兰'],sources:['俱乐部清退','校队器材房','巡赛承运商'],declared:['活动物料','户外器材','周转杂货'],parts:['flask','kit','token','tea','film','key']},
 sound:{kinds:['projector','gramophone','arcade','amplifier','camera','console'],ports:['马赛','汉堡','大阪','横滨','上海','长滩'],sources:['演出器材库','社区剧场','二手电器行','展会撤场'],declared:['展演物料','家用电器','影像与附属件'],parts:['radioCell','record','film','kit','token','key']},
 fine:{kinds:['vase','painting','crown','watch','sextant','telescope'],ports:['里斯本','安特卫普','马赛','汉堡','宁波','鹿特丹','利物浦'],sources:['旧馆调拨','展览布置行','遗产保管','海外商会'],declared:['陈设与样品','家族寄存','展厅用具'],parts:['token','compass','tea','alarm','teapot','film','key']}
}
export const familyOf=k=>Object.keys(families).find(key=>families[key].kinds.includes(k))
export const supplyFor=k=>families[familyOf(k)]
// These decisions have an independent stream. A shift in packaging never
// changes the goods, their authenticity, the reserve or their selling terms.
export function stowage(seed){
  const rng=random(seed+'/stowage')
  return {side:rng()<.5?-1:1,raised:rng()<.5,upper:rng()<.5,tilt:rng()<.5?1:-1}
}
const grams={tea:190,teapot:980,drill:3900,alarm:640,lantern:1600,flask:430,radioCell:2600,kit:6700,key:180,record:320,compass:400,film:1200,token:80}
const categories={tea:'瓷器',teapot:'茶具',drill:'电动工具',alarm:'钟表',lantern:'船用照明',flask:'生活用品',radioCell:'电子设备',kit:'成套工具',key:'五金配件',record:'音像',compass:'航海仪表',film:'摄影器材',token:'纪念物'}
const related={
 上海:['radioCell','tea','teapot','alarm'],宁波:['tea','teapot','flask','kit'],横滨:['kit','radioCell','film','token'],大阪:['record','film','radioCell','token'],
 奥克兰:['lantern','film','key'],西雅图:['drill','kit','lantern','film'],长滩:['kit','drill','token','radioCell'],波特兰:['flask','drill','lantern'],
 安特卫普:['token','tea','compass','alarm'],汉堡:['alarm','film','record','kit'],马赛:['teapot','record','film'],鹿特丹:['compass','lantern','drill'],
 里斯本:['compass','film','tea'],利物浦:['record','kit','lantern','compass']
}
const pacific=['西岸分拨库','宁波','上海','横滨','大阪','西雅图','长滩','奥克兰','波特兰']
const westCoast=['西岸分拨库','奥克兰','长滩','西雅图','波特兰']
const eastAsia=['上海','宁波','横滨','大阪']
function transferPorts(port,dest){
  const western=westCoast.includes(port),eastern=eastAsia.includes(port)
  if(western&&westCoast.includes(dest))return westCoast.slice(1)
  if(eastern&&westCoast.includes(dest))return [...eastAsia,...westCoast.slice(1)]
  if(western)return ['长滩','奥克兰','鹿特丹','汉堡']
  if(eastern)return ['宁波','上海','大阪','马赛','鹿特丹']
  return atlantic
}
const atlantic=['利物浦','里斯本','鹿特丹','马赛','安特卫普','汉堡']
const pick=(list,rng)=>list[Math.floor(rng()*list.length)]
const roll=(r,cuts)=>{const k=cuts.findIndex(x=>r<x);return k===-1?cuts.length:k}
export const round5=n=>Math.round(n/5)*5
const mass=(n,rng)=>Math.round(n*(.83+rng()*.34)*100)/100
const yr={bike:1970,fan:1960,radio:1950,arcade:1980,console:1990,projector:1960,camera:1950,gramophone:1920,watch:1910,amplifier:1960,sewing:1940}
const reason=['收件行停业','逾期无人提货','寄存合同终止','多次转仓失联','展会撤场遗留']
const type=['拼箱干货','通风干货','加固干货','防潮干货']
const packing=['旧木框','防尘毡','帆布套','防潮衬布']
const parcels=['纸箱夹层','泡棉底层','旧报纸包']
const partWear=['磕碰磨损','日常使用','保存良好','限量留样']
const bands=['普通周转','可经营货','高值藏品','罕见特藏']
const date=(day)=>new Date(day*86400000).toISOString().slice(0,10)
const spread=(list,exclude)=>list.filter(x=>!exclude.includes(x))

function makeParts(lot,file,pool,source,rng){
  const extras=[]
  const first=TYPES[lot.kind].accessory
  const local=related[source]??pool
  const box=lot.level>0&&rng()<.64?2:1
  const n=box+1+Number(rng()<.6)+Number(lot.level>=3&&rng()<.28)
  const insert=file?.spares??Array.from({length:n},(_,i)=>{
    const kind=i===0?first:pick(spread([...pool,...local],extras).length?spread([...pool,...local],extras):pool,rng)
    extras.push(kind)
    const grade=roll(rng(),i<box?[.21,.69,.95]:[.34,.8,.986])
    return [kind,grade]
  })
  const visible=file?.visible??(file?file.spares.length>3?2:1:box)
  const special=lot.theme==='archive'||(!file&&lot.tier>=2&&rng()<.37)
  if(special&&!file)insert[visible][1]=3
  return insert.map(([kind,grade],i)=>{
    const hidden=i>=visible,star=special&&hidden&&grade===3
    const origin=hidden?source:lot.manifest.port
    const condition=partWear[grade]
    const trueValue=Math.max(10,round5(([18,56,119,266][grade]+(kind==='kit'||kind==='drill'?35:0))*lot.scale*(.72+rng()*.62)*(star?3.2:1)))
    const vintage=kind==='radioCell'?2010:(196+Math.floor(rng()*6))*10
    return {kind,name:ACCESSORIES[kind][grade],entry:kind+'-'+grade,grade,hidden,origin,era:vintage+'年代',weight:mass(grams[kind]/1000,rng),
      packageId:hidden?'C'+(i-visible+1):'B'+(i+1),position:hidden?['里箱下层','里箱后格','里箱内袋'][i-visible]:
      [lot.layout?.side===-1?'左前附件箱':'右前附件箱','附件箱隔板'][i],
      packing:hidden?parcels[(i+lot.finish)%3]:'配件箱',condition,detail:condition,category:categories[kind],authentic:grade>=2,
      rarity:star?'首批封存':condition,star,trueValue,hint:hidden?'箱芯铅封未拆':categories[kind]+' · '+condition}
  })
}

// Market price, immediate disposal discount and operating costs all belong
// to the shipment. The sale phase has no RNG and cannot create a windfall.
function settleTerms(goods,level,rng){
  const slow=rng()<[.19,.24,.27,.30,.33][level]
  let cut=slow?.16+.18*rng():.015+.05*rng()
  for(const [i,p] of goods.entries()){
    const markdown=round5(p.trueValue*(i?cut*.55:cut))
    p.price=p.trueValue-markdown
    p.markdown=markdown
    p.repair=(i?p.grade===0:p.grade%2===0)?round5(p.price*(i?.06:.08+.13*rng())):0
    p.selling=round5(p.price*(.044+level*.007))
    p.cost=p.repair+p.selling
  }
  return slow
}
export const CARGO_REVISION=7
export function shipment(code,index=0,previous=null,revision=CARGO_REVISION){
  const venue=venueOf(code),hall=VENUES[venue],level=hall.level
  const kind=previous?.kind??deck(code)[index],file=previous??(index===0?FILES[code]:null)
  if(!kind)throw Error('No more lots in this session')
  const seed=code+'-'+index,rand=key=>random(seed+'/'+key)
  const draw=rand('goods'),rng=rand('shipping'),v=TYPES[kind],family=supplyFor(kind)
  const tier=file?.tier??roll(draw(),[.60,.90,.99])
  const grade=file?.grade??(tier===0?roll(draw(),[.27,.73,.93]):tier===1?(draw()<.34?2:3):tier===2?(draw()<.17?2:3):3)
  const theme=file?.theme??(grade<2&&level>=2&&draw()<.63?'clone':level>=3&&draw()<.41?(grade%2?'repair':'mismatch'):level>0&&draw()<.38?'reuse':grade%2===0?'damage':tier>=2&&draw()<.42?'archive':level?'relay':'clear')
  const port=file?.port??(rng()<.43&&v.port!=='日内瓦'?v.port:pick(family.ports,rng))
  const viaPool=spread(revision>=6?transferPorts(port,hall.dest):pacific.includes(port)?pacific.slice(1):atlantic,[port,hall.dest])
  const via=file?.via??(level>0&&port!==hall.dest&&rng()<[0,.48,.75,.86,.98][level]?pick(viaPool,rng):null)
  const scale=hall.scale
  const factor=tier===0?[.29,.48,.57,.77][grade]:tier===1?(grade===2?.95:1.15):tier===2?1.82:3.28
  const trueValue=Math.max(60,round5(v.base*scale*factor*(.84+draw()*.34)*(theme==='archive'?.73:1)))
  const day=Date.UTC(2023+Math.floor(rng()*3),Math.floor(rng()*12),1+Math.floor(rng()*26))/86400000
  const industry=file?.industry??pick(family.sources,rng)
  const t=v.weight>100?'加固干货':pick(type,rng)
  const transit=port===hall.dest?1:revision>=6&&westCoast.includes(port)&&westCoast.includes(hall.dest)?3:
    pacific.includes(port)!==pacific.includes(hall.dest)?26:14
  const m={port,via,dest:hall.dest,depart:date(day),arrive:date(day+transit+(via?5:0)+Math.floor(rng()*8)),source:industry,
    nature:level===0?'本地清仓':level===1?'区域调拨':pick(['保税寄售','跨境拼装','退运物资'],rng),
    declared:pick(family.declared,rng),packing:pick(packing,rng),container:t,hold:pick(reason,rng),
    route:[port===hall.dest?port+'外仓':port,via&&via+'换装',hall.dest].filter(Boolean).join(' → ')}
  const lot={seed,index,venue,level,kind,grade,tier,scale,theme,lane:0,finish:Math.floor(draw()*4),id:String(100+Math.floor(rng()*900))+'-'+(1+index),
    manifest:m,consolidation:via??null,story:file?.story??'',origin:kind==='watch'?'日内瓦':rng()<.64?port:v.port,
    era:(grade<2?2000+(draw()<.45?0:10):yr[kind]??(190+Math.floor(draw()*8))*10)+'年代',
    weight:mass(v.weight,draw),name:v.name,category:v.category,packageId:'A',packing:m.packing,position:'中央托盘',
    entry:kind+'-'+grade,condition:v.condition[grade%2],detail:v.grades[grade],authentic:grade>=2,rarity:bands[tier],star:tier===3,
    hidden:false,trueValue}
  if(revision>=6)lot.layout=stowage(seed)
  if(revision<7){
    if(lot.story&&Object.hasOwn(previousStories,code))lot.story=previousStories[code]
    if(kind==='safe'&&grade===0)lot.detail='薄壳废柜'
  }
  const extras=lot.extras=makeParts(lot,file,family.parts,via??port,rand('contents'))
  lot.tare=Math.ceil(12+level*6+18*rng()+(v.weight>100?31:0))
  const gross=revision>=6?Math.ceil([lot,...extras].reduce((n,e)=>n+Math.round(e.weight*100),lot.tare*100)/100):Math.ceil(lot.weight+extras.reduce((n,e)=>n+e.weight,0)+lot.tare)
  const band=gross<80?20:gross<180?40:80
  m.weight=gross
  const min=Math.max(1,Math.floor(gross/band)*band)
  m.range=min+'–'+(min+band)+' kg'
  lot.slow=settleTerms([lot,...extras],level,rand('market'))
  lot.value=lot.price
  lot.spares=extras.reduce((n,e)=>n+e.price,0)
  lot.freight=hall.haul+round5(gross*(level===0?.12:.27))
  lot.storage=round5((1+level)*5+(m.hold==='逾期无人提货'?10:0))
  lot.expenses=lot.freight+lot.storage+[lot,...extras].reduce((n,e)=>n+e.cost,0)
  lot.net=lot.value+lot.spares-lot.expenses
  const ask=rand('public-rate')
  lot.step=hall.step
  lot.reserve=Math.max(hall.step,Math.round((v.base*scale*(.17+ask()*.21)+70*scale)/hall.step)*hall.step)
  if(previous){
    // A pre-upgrade contract keeps the original offers and contents.
    // Old purchases already paid at the hammer are never charged again.
    lot.reserve=previous.reserve
    lot.step=previous.step
    lot.id=previous.id
    lot.finish=previous.finish
    lot.value=lot.price=previous.value
    lot.trueValue=Math.max(lot.value,previous.trueValue)
    for(const [i,e] of extras.entries())e.trueValue=e.price=previous.spares[i][2]
    for(const p of [lot,...extras]){
      p.markdown=p.trueValue-p.price
      p.repair=p.selling=p.cost=0
    }
    lot.storage=lot.freight=lot.expenses=0
    lot.spares=extras.reduce((n,e)=>n+e.price,0)
    lot.net=lot.value+lot.spares
    lot.slow=false
  }
  lot.fingerprint=[kind,grade,port,via,m.packing,lot.finish,...extras.map(e=>e.entry)].join('|')
  return documentLot(lot,day,rand('paper'),revision)
}

const wear={
  chair:['填料塌陷，皮边开线','按痕回弹，针脚整齐'],
  radio:['织网凹陷，细玻璃碎裂','织网完整，玻璃未破'],
  cabinet:['下沿错位，木脚有水渍','接缝均匀，木脚无裂纹'],
  fan:['金属丝压扁，内侧有折痕','弧面平整，边缘没有凹痕'],
  arcade:['胶套破裂，接头折断','圆钮回弹，接头无锈'],
  safe:['边缘留有钻痕，咬齿崩缺','咬齿完整，轴边无撬痕'],
  gramophone:['细针折断，弹簧散落','细针平直，弹簧未脱位'],
  camera:['玻璃发霉，黑皮开裂','玻璃透亮，黑皮无破损'],
  painting:['粗布有针孔，木边开裂','粗布紧绷，色层未剥落'],
  watch:['圆玻璃开裂，细丝缠结','圆玻璃透亮，小轴承在位'],
  crown:['镶口空了一处，金属爪弯折','镶口齐全，金属爪紧合']
}
export const fieldCondition=(kind,good)=>(wear[kind]??TYPES[kind].condition)[Number(good)]

// Field notes are what a buyer can see. The reference is a separate
// description of the maker's technique, never a verdict or the model name.
const marks={
 sextant:['刻线连着一层透明膜，角上微微卷起','窄弧背后有三道切口，后两道只有头一道的一半长','背弧的校准刻痕按一长两短排列'],
 safe:['棱角下面隐约透光，薄壳有注塑接缝','内缘反光一弯接一弯，中间没有断口','齿背应有连续不断的细浪纹'],
 gramophone:['漆皮翘起，接缝下凝着半透明胶珠','翻边里侧有一串浅坑，间距和深浅略有变化','手工收边会在铜片内侧留下一排敲击点'],
 camera:['下方圆孔后只有黑盖，边缘没有第二道玻璃反光','罩口和内筒各有三条刻线，从一点向外散开','内外两圈的三棱星刻纹应成对出现'],
 vase:['花纹等距重复，弧面一侧的两段蓝线错开了','底圈蓝线起伏三次，尾端汇在一处','足下钴蓝色的三道浪尖须在末笔相连'],
 painting:['斜光下，暗面有成排等距的细小墨点','橙红色层盖住了一截黑细线，边缘凸起','原作先画桅杆，再用厚涂的晚霞盖住一部分线条'],
 watch:['星点和齿形同样平，斜看能见一层薄板','弧桥背面数出七个小凹点，深浅略有差异','内桥的七颗星由手工逐点刻成'],
 crown:['尖角有一道凸缝，底边露出一小块灰色底材','上下两道凹槽都有缺角，叠起来正好拼出一颗星','双层金属环的暗槽内各压入半枚星印']
}
export const fieldMark=(kind,real)=>(marks[kind]??TYPES[kind].craft)[Number(real)]
export const archiveMark=kind=>marks[kind]?.[2]??TYPES[kind].craft[1]


const cargoTag=['黄纸红边','棉线吊签','压纹纸标','油纸封签']
const concealed={chair:'木底',cabinet:'背板',radio:'机芯',fan:'铸座',bike:'金属片',cart:'金属片',watch:'背盖',vase:'底圈',safe:'侧板',camera:'皮边',painting:'背衬',crown:'内缘'}
function documentLot(lot,day,rng,revision){
  const {kind,theme,grade,tier,level,manifest:m}=lot
  const t=TYPES[kind],real=grade>=2,good=grade%2===1
  const number=()=>Math.floor(100+rng()*900)
  const origin=number(),renewed=100+(origin-100+Math.floor(rng()*870)+12)%900
  const repack=theme==='relay'||theme==='repair'||theme==='mismatch'||(level>0&&rng()<[0,.28,.58,.69,.83][level])
  const valid=repack?renewed:origin
  // An old repair receipt can also accompany a genuine damaged item.
  // That date conflict is independent of whether the label was borrowed.
  const copy=(revision<7||!real)&&(theme==='clone'||theme==='mismatch')
  const seen=real||copy?valid:repack?origin:renewed
  const refit=theme==='repair'||theme==='mismatch'
  const reuse=theme==='reuse'
  const year=Number(lot.era.slice(0,4))
  const crateYear=reuse?year-8-Math.floor(rng()*13):Math.max(year,2020-Math.floor(rng()*17))
  const oldPhoto=refit
  const classic=fieldCondition(kind,good&&!refit)
  const field=lot.layout?edgeReport(lot,good&&!refit,classic,!!lot.story):null
  const damage=field?.condition??classic
  const bonded=tier>=2||rng()<.17
  const foil=tier===3||tier>=2&&rng()<.24||theme==='mismatch'||rng()<.023
  const wash=level>=3&&rng()<.37
  const seal=cargoTag[lot.finish]
  const stamped=field?.shared?'货托':concealed[kind]??'底托'
  const padded=lot.extras.some(e=>e.star)||theme==='archive'||rng()<.23
  const dayOfIssue=date(day-5),dayOfRepair=date(day+(theme==='repair'?-2:-12))
  const scan=lot.extras.filter(e=>!e.hidden)
  const reserved=lot.extras.filter(e=>e.hidden)
  const boxInfo=scan.map(e=>e.hint).join('、')
  const label=String(seen)
  const tradeMark=field?.wax?partialMark:fieldMark(kind,real).replace(/假装|仿品|真品|模型/g,'')
  const waybill='原签 '+origin+' · 毛重 '+m.weight+' kg · 包装 '+lot.tare+' kg'
  const transfer=(repack?'末次换封 '+valid:'原封交接 '+origin)+(refit?' · 修理回执 '+valid+' / '+dayOfRepair:' · '+(reuse?'旧箱回用':wash?'外层水印':'外封干燥'))
  const operations=(padded?'另附内盒，禁止倒置':'封包随主件过磅')+'，'+(bonded?'投保附页在册':'普通运单')+'。'
  const indicatorText=field?.screened?indicator+(field.impact?'变红':'未变色')+'，':''
  const invoice=indicatorText+(foil?'红蜡双联，需双人签收':bonded?'单联保单，列有留样批次':'按散货条款移交')+'。'
  Object.assign(m,{seen:label,archive:'外箱印 '+crateYear+' 年 · '+seal,serial:String(origin),repacked:repack,valid:String(valid),
    note:level===0?'红签和入库联分开登记':level===1?'外箱可周转，留意贴纸下的旧墨':level===2?'调拨后以最后一次交接为准':level===3?'单号可能被套用，留意斜光下的细节':'旧照和回执各有日期，核对先后顺序',
    tareClass:Math.round(lot.tare/10)*10})
  lot.documents={
    waybill:{title:'旧提单 · 过磅联',short:waybill,text:waybill+'。'+operations,explain:'扣掉托架，连同小件约 '+(m.weight-lot.tare)+' kg。'+(reuse?'木框比里面的货早，外箱日期会误导。':'外箱年份只表示包装年代。')},
    transfer:{title:repack?'换封记录':'交接记录',short:transfer,text:transfer+'。'+invoice,explain:(repack?'旧签 '+origin+' 已作废，最后登记 '+valid+'。':'入库后没有换号。')+
      (refit?(good?'回执晚于旧照，伤处已修。':'回执早于旧照，不能证明伤处已修。'):wash?'外层水印不代表内件进水。':foil?'签收级别只说明托运要求。':'保险条款不能保证品相。')}
  }
  const damageLine=(oldPhoto?'旧照 '+dayOfIssue+' · ':'')+damage
  lot.clueList=[
    {title:field?.title??t.clue,label:'布边',short:damageLine,text:(field?.hint??t.hint)+' '+damageLine+'。',explain:t.category+'的外缘。'+
      (field?.screened?'运输震动记录只能提示风险。':'')+(oldPhoto?'照片只证明当时情况。':'开箱可见'+t.condition[grade%2]+'。')},
    {title:seal,label:'红签',short:stamped+' '+label,text:stamped+'压字 '+label+'，'+(reuse?'背面留有旧箱胶痕':wash?'边角受潮':'末位墨迹清晰')+'。',explain:copy?'实物与末次登记同号，但工艺不符，是挪用的标签。':real?'实物与有效号 '+valid+' 对应。':'实物与有效号 '+valid+' 不符。'},
    {title:'侧箱开缝',label:'附件',short:boxInfo,text:boxInfo+'。'+(padded?'里面有一格防震衬垫。':'内层用纸封住。'),explain:'附件箱里有'+scan.map(e=>e.name).join('、')+'。'+(reserved.some(e=>e.star)?'防震内盒保护了首批留样。':'封包在门外看不到。')}
  ]
  if(level>=2)lot.clueList.push({title:'斜光压痕',label:'遮板',short:tradeMark,text:tradeMark+'。',explain:(field?.wax?'封蜡下的细节当时无法核实。':'')+'原作记录为“'+archiveMark(kind)+'”。'+(real?'工序吻合。':'工序不符。')})
  lot.risk={copy,refit,reuse,oldPhoto,...(field?{screened:field.screened,impact:field.impact,wax:field.wax,shared:field.shared}:{})}
  lot.shippingClue=lot.clueList[0].text
  for(const e of lot.extras)e.shippingClue=e.hint
  return lot
}

export const clueCount=lot=>lot.clueList.length
const visibleTrim='六角饰片边缘透光，薄罩上有注塑接缝'
function observed(lot,key){
  return typeof key==='number'?lot.clueList[key]:lot.documents[key]
}
// The reader cannot obtain explanations or consult authenticity, even when
// an old snapshot needs corrected wording in the post-sale ledger.
export function observation(lot,key){
  const item=observed(lot,key)
  if(!item)return
  const {title,short,text}=item
  if(key===3&&short===marks.safe[0])return {title,short:visibleTrim,text:visibleTrim+'。'}
  return {title,short,text}
}
export function clue(lot,key){
  const item=observed(lot,key)
  if(!item)return
  if(key===3&&item.short===marks.safe[0])
    return {...item,...observation(lot,key),explain:'塑料件是锁盘面罩，外柜仍用厚钢板。'+item.explain}
  if(key===1&&lot.authentic&&lot.risk?.copy)
    return {...item,explain:'实物与有效号 '+lot.manifest.valid+' 对应。旧照中的损伤需要单独核对。'}
  return item
}
export function cargoList(lot){
  const {extras,documents,styles,order,caps,manifest,clueList,risk,story,...main}=lot
  return [main,...extras]
}
// Allowlist projection for a participant. A visible bill and a note that
// requires an explicit page turn are different pieces of evidence.
export function publicManifest(lot){
  const {port,via,dest,depart,arrive,route,source,container,hold,archive,declared,nature,packing,range,note}=lot.manifest
  return {port,via,dest,depart,arrive,route,source,container,hold,archive,declared,nature,packing,range,note}
}
export function evidence(lot,indexes,docs){
  const facts={}
  for(const key of [...indexes,...docs]){
    const item=observation(lot,key)
    if(item)facts[key]=item
  }
  return {level:lot.level,venue:lot.venue,reserve:lot.reserve,step:lot.step,manifest:publicManifest(lot),facts}
}
