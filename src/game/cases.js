// v8.1 session helpers & currency formatters. Midnight mode & old peek countdowns removed.
import {VENUES,VENUE_KEYS} from './catalog.js'
import {generateLot,venueOf,newCode} from './lot-gen.js'
import {BENCHMARK_CODES,isBenchmarkCode} from '../content/benchmarks.js'

export {venueOf,newCode,generateLot,isBenchmarkCode}

export const CARGO_REVISION=8
export const DEMO_CODE='DEMO01'
export const CAREER_CODE='YARD01'

export const money=n=>(n<0?'−':'')+Math.abs(Math.round(n)).toLocaleString('en-US')+' CP'
export const signed=n=>(n>0?'+':'')+money(n)
export const hall=s=>VENUES[s.venue]??VENUES.warehouse
export const target=s=>isBenchmarkCode(s.seed)?0:hall(s).goal
export const funds=s=>hall(s).funds
export const rounds=s=>isBenchmarkCode(s.seed)?BENCHMARK_CODES[s.seed].length:hall(s).rounds
export const goalResult=s=>isBenchmarkCode(s.seed)?'标杆试玩完成':(s.cash>=target(s)?'目标达成':'还差 '+money(target(s)-s.cash))
export const highScore=(s,d)=>d.records?.[s.venue]||0
export const modeName=s=>isBenchmarkCode(s.seed)?'标杆三柜试玩':s.mode==='daily'?'每日挑战':hall(s).name
export const unlocked=(d,k)=>d.rep>=VENUES[k].rep
export const eligible=(d,seed)=>isBenchmarkCode(seed)||unlocked(d,venueOf(seed))
export const nextHall=d=>VENUE_KEYS.find(k=>!unlocked(d,k))
export const today=()=>{
  const d=new Date()
  return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')
}
export const dailyCode=(day=today())=>'YARD'+day
export const rating=s=>{
  if(isBenchmarkCode(s.seed))return '三柜试玩完成'
  const t=target(s),f=funds(s)
  if(s.cash>=t*1.3)return '传奇猎人'
  if(s.cash>=t)return '拍场大亨'
  if(s.cash>=f*1.2)return '捡漏高手'
  if(s.cash>f)return '眼光独到'
  if(s.cash===f)return '谨慎看客'
  return '交了学费'
}
export function total(lot){
  return lot?.totalSale??(lot?.piles??[]).reduce((n,p)=>n+p.salePrice,0)
}
export function buildSessionLot(s,recent=[]){
  return generateLot(s.seed,s.history.length,recent)
}
