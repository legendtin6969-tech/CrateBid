// Save v4 with automatic v7 backup & safe one-time migration of schema 1/2/3 profiles.
// Never wipes settled cash, rep, collection, freight, or records; refunds unsettled
// legacy hammer debits at most once.
import {TYPES,ACCESSORIES,VENUE_KEYS} from './catalog.js'
import {isRole,DEFAULT_ROLE} from './roles.js'
import {MILESTONES} from './milestones.js'
import {profile,venueOf,rounds} from './rules.js'

export const STORAGE_KEY='cratebid.harbor.v2'
export const BACKUP_V7_KEY='cratebid.harbor.v2.v7backup'
const oldKey='cratebid.harbor.v1'

export const validCode=v=>typeof v==='string'&&/^[A-Z0-9]{4,16}$/.test(v)
const money=n=>Number.isSafeInteger(n)&&Math.abs(n)<=1e10
const amount=n=>money(n)&&n>=0
const time=(x,max=1e9)=>Number.isFinite(x)&&x>=0&&x<=max
const phases=['manifest','opening','inspect','auction','hammer','unpack','settled','complete']

function sameData(a,b){
  if(a===b)return true
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
  const keys=Object.keys(a)
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&sameData(a[k],b[k]))
}

function validV4Active(s){
  if(!s||typeof s!=='object')return false
  if(!validCode(s.seed)||!VENUE_KEYS.includes(s.venue)||s.venue!==venueOf(s.seed))return false
  if(!isRole(s.role)||!phases.includes(s.phase))return false
  if(!amount(s.cash)||!Array.isArray(s.history)||s.history.length>rounds(s))return false
  if(!s.lot||!Array.isArray(s.lot.piles)||!Array.isArray(s.lot.clues))return false
  if(!Array.isArray(s.found)||!time(s.elapsed))return false
  if(s.targetPrice!==null&&!amount(s.targetPrice))return false
  const pos=phases.indexOf(s.phase)
  if(pos<3&&s.auction!==null)return false
  if(pos>=3){
    const a=s.auction
    if(!a||!Array.isArray(a.seats)||!Array.isArray(a.passed)||!Array.isArray(a.acted)||!Array.isArray(a.log))return false
    if(!['bidding','intermission'].includes(a.stage)||!amount(a.price)||!Number.isSafeInteger(a.round)||a.round<1)return false
  }
  return true
}

function migrateLegacyCommon(p,d){
  for(const flag of ['sound','motion','vibration','colorBlind'])if(typeof p[flag]==='boolean')d[flag]=p[flag]
  if(['normal','large'].includes(p.fontScale))d.fontScale=p.fontScale
  for(const n of ['rep','trips','biggest','wins'])if(amount(p[n]))d[n]=p[n]
  if(['auto','low','high'].includes(p.quality))d.quality=p.quality
  if(time(p.volume,1))d.volume=p.volume
  if([1,2].includes(p.speed))d.speed=p.speed
  for(const k of VENUE_KEYS)if(amount(p.records?.[k]))d.records[k]=p.records[k]
  for(const [kind,grades] of Object.entries(ACCESSORIES))grades.forEach((_,i)=>{
    const k=kind+'-'+i,n=p.freight?.[k]
    if(amount(n)&&n>0)d.freight[k]=n
  })
  for(const k of Object.keys(TYPES)){
    const r=p.collection?.[k]
    if(r&&[0,1,2,3].includes(r.grade)&&amount(r.count)&&amount(r.best)&&Array.isArray(r.marks)){
      d.collection[k]={grade:r.grade,count:r.count,best:r.best,marks:[...new Set(r.marks.filter(g=>[0,1,2,3].includes(g)))]}
    }
  }
  if(p.stats){
    if(money(p.stats.profit))d.stats.profit=p.stats.profit
    for(const k of ['avoided','streak','advanced','sales','seen']){
      if(amount(p.stats[k]))d.stats[k]=p.stats[k]
    }
  }
  if(Array.isArray(p.credited)){
    d.credited=p.credited
      .filter(e=>typeof e?.id==='string'&&e.id.length<=48&&amount(e.score))
      .map(({id,score})=>({id,score}))
  }
  for(const k of Object.keys(MILESTONES)){
    if(typeof p.milestones?.[k]==='string'&&p.milestones[k].length<=48)d.milestones[k]=p.milestones[k]
  }
}

function handleUnsettledLegacyDebit(p,d){
  // In schema 2/3, phases hammer/uncover/unveiling/inventory/uv/reveal had already debited
  // auction.price from active.cash when leader === 'you'. Record one-time refund safely
  // so no player loses cash to a retired in-progress auction.
  const a=p.active
  if(!a||!a.auction||a.auction.leader!=='you')return
  const paidPhases=['hammer','uncover','unveiling','inventory','uv','reveal']
  if(!paidPhases.includes(a.phase))return
  const refundId=`legacy:${a.seed}:${a.history?.length??0}`
  if(d.migratedRefunds.some(r=>r.id===refundId))return
  const refund=amount(a.auction.price)?a.auction.price:0
  if(refund>0){
    d.migratedRefunds.push({id:refundId,amount:refund,seed:a.seed,reason:'v7未结算竞拍退款'})
  }
}

export function restore(raw){
  const d=profile()
  if(!raw)return d
  try{
    const p=JSON.parse(raw)
    if(!p||![1,2,3,4].includes(p.schema))return d
    migrateLegacyCommon(p,d)
    if(p.schema===1){
      if(amount(p.best))d.records.harbor=p.best
      if(d.trips||d.wins)d.rep=Math.max(8,d.rep)
      return d
    }
    if(p.schema===2||p.schema===3){
      if(Array.isArray(p.migratedRefunds)){
        d.migratedRefunds=p.migratedRefunds.slice(0,50)
      }
      handleUnsettledLegacyDebit(p,d)
      d.active=null
      d.tutorialDone=Boolean(d.wins>0||d.trips>0)
      return d
    }
    // Schema 4
    d.tutorialDone=Boolean(p.tutorialDone)
    if(Array.isArray(p.migratedRefunds)){
      d.migratedRefunds=p.migratedRefunds.filter(r=>typeof r?.id==='string'&&amount(r.amount)).slice(0,50)
    }
    if(Array.isArray(p.recent)){
      d.recent=p.recent.slice(-15).filter(x=>typeof x?.prototypeId==='string'&&typeof x?.primaryCategory==='string')
        .map(({prototypeId,variantId,primaryCategory})=>({prototypeId,variantId:variantId??null,primaryCategory}))
    }
    if(validV4Active(p.active)){
      const act=p.active
      if(!Array.isArray(act.publicClues))act.publicClues=[]
      if(![-1,0,1].includes(act.viewSide))act.viewSide=0
      if(typeof act.assistHints!=='boolean')act.assistHints=false
      act.actions={
        leanedLeft:Boolean(act.actions?.leanedLeft),
        leanedRight:Boolean(act.actions?.leanedRight),
        usedTorch:Boolean(act.actions?.usedTorch),
        reinspected:Boolean(act.actions?.reinspected),
        openedPricebook:Boolean(act.actions?.openedPricebook),
        inspectedClues:(act.actions?.inspectedClues&&typeof act.actions.inspectedClues==='object')?act.actions.inspectedClues:{},
        hostShownClues:Array.isArray(act.actions?.hostShownClues)?act.actions.hostShownClues:[]
      }
      if(act.auction){
        if(typeof act.auction.reInspecting!=='boolean')act.auction.reInspecting=false
        if(typeof act.auction.roundNotice!=='string')act.auction.roundNotice=''
        if(act.auction.activePackId===undefined)act.auction.activePackId=null
        if(!act.auction.seatStates||typeof act.auction.seatStates!=='object')act.auction.seatStates={}
        if(!act.auction.seatLastAction||typeof act.auction.seatLastAction!=='object')act.auction.seatLastAction={}
      }
      d.active=act
    }else{
      d.active=null
    }
  }catch{return d}
  return d
}

export function readSave(){
  try{
    const raw=localStorage.getItem(STORAGE_KEY)??localStorage.getItem(oldKey)
    if(raw){
      try{
        const parsed=JSON.parse(raw)
        if(parsed&&parsed.schema&&parsed.schema<4&&!localStorage.getItem(BACKUP_V7_KEY)){
          localStorage.setItem(BACKUP_V7_KEY,raw)
        }
      }catch{}
      return restore(raw)
    }
  }catch{}
  const d=profile()
  if(typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)d.motion=false
  return d
}

export function storeSave(d){
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(d));return true}catch{return false}
}

export const BACKUP_LIMIT=512*1024
export const exportBackup=data=>JSON.stringify({game:'CrateBid',version:2,profile:data})
export function readBackup(text){
  if(typeof text!=='string'||text.length>BACKUP_LIMIT)return null
  try{
    const file=JSON.parse(text),p=file.profile
    if(file?.game!=='CrateBid'||![1,2].includes(file.version)||![1,2,3,4].includes(p?.schema))return null
    const data=restore(JSON.stringify(p))
    if(p.schema<4)return (p.collection||p.records||amount(p.best)||amount(p.rep))?data:null
    if(p.active&&!data.active)return null
    return sameData(data,p)?data:null
  }catch{return null}
}
