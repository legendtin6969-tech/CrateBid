// Local authority adapter. Keep snapshots and scene sampling on the host.
import {Game,ask,canBid,cargoList,clueCount,rounds,unpacking} from './rules.js'
import {observation,publicManifest} from './cargo.js'
import {focusDuration,rivalRole} from './roles.js'
import {restore,validCode} from './save.js'

export const ROOM_VERSION=2
const seats=['you','boss','expert']
const documents=['waybill','transfer']
const phases=['title','manifest','opening','inspect','evaluate','auction','hammer','uncover','unveiling','inventory','settled','complete']
const stepMs=20
const unpackMs=850
const hasOwn=(o,k)=>Object.hasOwn(o,k)
const record=o=>o!=null&&typeof o==='object'&&!Array.isArray(o)
const jsonRecord=o=>record(o)&&[null,Object.prototype].includes(Object.getPrototypeOf(o))&&
  Reflect.ownKeys(o).every(k=>{
    const descriptor=Object.getOwnPropertyDescriptor(o,k)
    return typeof k==='string'&&descriptor.enumerable&&hasOwn(descriptor,'value')
  })
const natural=n=>Number.isSafeInteger(n)&&n>=0&&!Object.is(n,-0)
const matches=(o,allowed,required=allowed)=>Object.keys(o).every(k=>allowed.includes(k))&&required.every(k=>hasOwn(o,k))
const emptyFocus=()=>({id:-1,time:0})
const clock=(focus=emptyFocus())=>({remainder:0,hit:-1,focus:{id:focus.id,time:focus.time}})

export function room(game,{seed=null}={}){
  if(!validSeed(seed))throw TypeError('Invalid room seed')
  return {version:ROOM_VERSION,revision:0,seats:seats.slice(),seed,profile:structuredClone(game.data),clock:clock(game.focus)}
}

// Only host storage can read or write this private representation.
export function serializeRoom(state){
  return JSON.stringify(state)
}

function sameData(a,b){
  if(a===b)return true
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
  const keys=Object.keys(a)
  return keys.length===Object.keys(b).length&&keys.every(k=>hasOwn(b,k)&&sameData(a[k],b[k]))
}

export function restoreRoom(raw){
  if(typeof raw!=='string'||raw.length>512*1024)return null
  try{
    const state=JSON.parse(raw)
    if(!record(state)||!matches(state,['version','revision','seats','seed','profile','clock'])||
      state.version!==ROOM_VERSION||!natural(state.revision)||!validSeed(state.seed)||
      !Array.isArray(state.seats)||state.seats.length!==seats.length||!seats.every((role,i)=>state.seats[i]===role)||
      !record(state.profile)||state.profile.schema!==3)return null
    const profile=restore(JSON.stringify(state.profile))
    if(!sameData(profile,state.profile))return null
    const s=profile.active,c=state.clock
    if(!record(c)||!matches(c,['remainder','hit','focus'])||!record(c.focus)||!matches(c.focus,['id','time']))return null
    const {remainder,hit,focus}=c
    const unpack=s?unpackingTime(s):0
    const targetCount=s?.phase==='inspect'&&s.started?clueCount(s.lot):0
    if(!natural(remainder)||remainder>=Math.min(stepMs,unpack||stepMs)||
      !validHit(hit,targetCount)||(!remainder&&hit!==-1)||(remainder&&(!s||!timed(s)))||
      !validHit(focus.id,targetCount)||!Number.isFinite(focus.time)||focus.time<0||
      (focus.id<0?focus.time!==0:s.found.includes(focus.id)||focus.time>=focusDuration(s,focus.id)))return null
    return {version:ROOM_VERSION,revision:state.revision,seats:seats.slice(),seed:state.seed,profile,clock:{remainder,hit,focus}}
  }catch{return null}
}

function fields(source,keys){
  const out={}
  for(const key of keys){
    const value=source[key]
    if(typeof value==='string'||typeof value==='boolean'||Number.isFinite(value)||value===null)out[key]=value
  }
  return out
}

function manifest(lot){
  return {...fields(lot,['id','reserve','step']),...publicManifest(lot)}
}

function unpackingTime(s){
  return unpacking(s)?Math.max(1,Math.ceil(unpackMs-s.elapsed*1000-1e-8)):0
}

function countedGoods(s){
  const goods=cargoList(s.lot)
  const count=s.phase==='inventory'?s.inventory+Number(!unpackingTime(s)):goods.length
  return goods.slice(0,count).map(item=>fields(item,[
    'name','detail','origin','era','packing','grade','authentic','price','trueValue','cost'
  ]))
}

function evidence(s){
  return {
    observations:s.found.map(id=>({id,...observation(s.lot,id)})),
    documents:s.documents.map(id=>({id,...observation(s.lot,id)})),
    links:s.links.map(pair=>pair.slice())
  }
}

function speech(auction){
  return ['boss','expert'].includes(auction.speaker)&&typeof auction.line==='string'&&auction.line
    ?{seat:auction.speaker,text:auction.line}:null
}

export function view(state,seat){
  if(!state.seats.includes(seat))throw Error('Unknown seat')
  const s=state.profile.active
  const publicState={version:ROOM_VERSION,revision:state.revision,seats:state.seats.slice(),
    phase:s?.phase??'title',lot:s?manifest(s.lot):null,auction:null}
  if(!s)return publicState
  const own=seat==='you'
  const finished=['settled','complete'].includes(s.phase)
  const l=s.lot,a=s.auction
  publicState.auction=a&&{price:a.price,leader:a.leader,left:a.left,sequence:a.seq,passed:a.skipped,
    speech:speech(a),bids:a.log.map(bid=>fields(bid,['seat','price','leap','line']))}
  publicState.round={number:Math.min(s.history.length+Number(!finished),rounds(s)),total:rounds(s)}
  publicState.buyers=['boss','expert'].map(id=>({seat:id,...fields(rivalRole(l,id),['name','tag'])}))
  if(own){
    publicState.wallet=s.cash
    publicState.estimate=s.estimate
    publicState.note=s.note
    Object.assign(publicState,evidence(s))
    if(s.phase==='inspect')publicState.inspect={remaining:s.remaining,ready:!s.started,total:clueCount(l)}
    if(s.phase==='auction')publicState.offers={bid:canBid(s)?ask(s):null,jump:canBid(s,true)?ask(s,true):null}
  }
  if(s.phase==='inventory'){
    publicState.inventory=countedGoods(s)
    const remainingMs=unpackingTime(s)
    if(remainingMs){
      publicState.unpacking={remainingMs:remainingMs-state.clock.remainder,position:s.inventory+1,total:l.extras.length+1}
    }
  }
  if(finished){
    const row=s.history.at(-1)
    publicState.result=fields(row,['winner','price','margin','kind','grade','sale'])
    publicState.receipt={goods:countedGoods(s),...fields(row,['sale','margin','winner','price'])}
    if(own)Object.assign(publicState.receipt,fields(row,['profit']))
  }
  return publicState
}

function accepts(state,input){
  return natural(state.revision)&&state.revision<Number.MAX_SAFE_INTEGER&&state.version===ROOM_VERSION&&
    jsonRecord(input)&&hasOwn(input,'revision')&&input.revision===state.revision&&
    (!hasOwn(input,'version')||input.version===ROOM_VERSION)
}

function mutate(state,actor,type,apply){
  const previous=state.clock,changes=[]
  const game=new Game(structuredClone(state.profile),(name,value)=>{
    if(name==='phase'&&phases.includes(value))changes.push({type:'phase',phase:value})
    if(name==='bid'&&seats.includes(value.leader)&&natural(value.price)){
      changes.push({type:'bid',leader:value.leader,price:value.price,jump:value.jump===true})
    }
    if(name==='bid'||name==='phase'&&value==='auction'){
      const line=speech(game.s.auction)
      if(line)changes.push({type:'speech',...line})
    }
  })
  game.focus={...previous.focus}
  const nextClock={...previous}
  const {phase,inventory}=game.s
  if(!apply(game,nextClock))return null
  if(actor==='you'&&(game.s.phase!==phase||game.s.inventory!==inventory)){
    nextClock.remainder=0
    nextClock.hit=-1
  }
  nextClock.focus=game.focus
  const next={version:ROOM_VERSION,revision:state.revision+1,seats:state.seats.slice(),seed:state.seed,profile:game.data,clock:nextClock}
  const event={version:ROOM_VERSION,revision:next.revision,phase:game.s.phase,actor,type,changes}
  return {next,event}
}

function hasEvidence(s,id){
  return natural(id)?s.found.includes(id):documents.includes(id)&&s.documents.includes(id)
}

const commands={
  start:{run:(g,_,state)=>{
    if(!state.seed||!['title','complete'].includes(g.s.phase))return false
    g.newRun(state.seed,'voyage',g.s.role)
    return true
  }},
  open:{run:g=>g.open()},
  evaluate:{run:g=>g.evaluate()},
  document:{fields:['key'],run:(g,c)=>g.s.phase==='inspect'&&documents.includes(c.key)&&g.document(c.key)},
  link:{fields:['a','b'],run:(g,c)=>['inspect','evaluate'].includes(g.s.phase)&&c.a!==c.b&&
    hasEvidence(g.s,c.a)&&hasEvidence(g.s,c.b)&&g.link(c.a,c.b)},
  record:{fields:['estimate','note'],run:(g,c)=>g.s.phase==='evaluate'&&(c.estimate===null||natural(c.estimate))&&
    typeof c.note==='string'&&Array.from(c.note).length<=60&&g.record(c.estimate,c.note)},
  auction:{run:g=>g.beginAuction()},
  bid:{run:g=>g.bid()},
  jump:{run:g=>g.bid(true)},
  pass:{run:g=>g.pass()},
  'skip-auction':{run:g=>g.s.phase==='auction'&&g.s.auction.skipped&&g.nextScene()},
  uncover:{run:g=>g.s.phase==='uncover'&&g.nextScene()},
  count:{run:g=>!unpackingTime(g.s)&&g.countAll()},
  'count-all':{run:g=>g.countAll(true)},
  next:{run:g=>g.next()}
}

export function dispatch(state,seat,command){
  if(seat!=='you'||!state.seats.includes(seat)||!accepts(state,command)||
    !hasOwn(command,'type')||typeof command.type!=='string'||!hasOwn(commands,command.type))return null
  const {fields:args=[],run}=commands[command.type]
  const required=['revision','type',...args]
  if(!matches(command,[...required,'version'],required))return null
  return mutate(state,seat,command.type,g=>run(g,command,state))
}

const validSeed=seed=>seed===null||validCode(seed)
const timed=s=>['opening','auction','hammer','unveiling'].includes(s.phase)||
  s.phase==='inspect'&&s.started||unpackingTime(s)>0
const validHit=(hit,count)=>hit===-1||natural(hit)&&hit<count

// A host supplies a vetted sample from its scene adapter, separately from the
// clock envelope. Absent a sample, time moves without a hit.
export function advance(state,tick,sample={}){
  if(!accepts(state,tick)||!matches(tick,['revision','elapsedMs','version'],['revision','elapsedMs'])||
    !Number.isInteger(tick.elapsedMs)||tick.elapsedMs<1||tick.elapsedMs>60000||
    !jsonRecord(sample)||!matches(sample,['hit'],[]))return null
  const s=state.profile.active
  if(!s||!timed(s))return null
  const current=hasOwn(sample,'hit')?sample.hit:-1
  const count=s.phase==='inspect'&&s.started?clueCount(s.lot):0
  if(!validHit(current,count))return null
  return mutate(state,'host','tick',(g,c)=>{
    let remaining=c.remainder+tick.elapsedMs
    const phase=g.s.phase
    // A tick spanning different samples cannot claim continuous dwell.
    let hit=c.remainder&&c.hit!==current?-1:current
    while(timed(g.s)){
      const unpack=unpackingTime(g.s)
      const step=unpack?Math.min(unpack,stepMs):stepMs
      if(remaining<step)break
      g.tick(unpack&&step===unpack?Math.max(step/1000,unpackMs/1000-g.s.elapsed):step/1000,hit)
      remaining-=step
      hit=g.s.phase===phase?current:-1
    }
    c.remainder=timed(g.s)?remaining:0
    c.hit=c.remainder?hit:-1
    return true
  })
}
