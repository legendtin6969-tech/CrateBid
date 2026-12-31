// Streamlined v8.1 milestones (9 total across the 5 titles).
// Rewards rational judging, spotting decoys, and profitable deals — not clicking every note.
import {VENUES,VENUE_KEYS} from './catalog.js'
import {isBenchmarkCode} from '../content/benchmarks.js'

export const MILESTONES={
  buy:['初入行','第一次成交','成功拍下一柜','gavel'],
  profit:['初入行','第一笔净利','扣除清运费后首次赚到钱','coin'],
  withdraw:['理性竞拍者','该放就放','看清3条线索后弃拍，赢家最终亏了','flag'],
  discipline:['理性竞拍者','稳健三连','连续三柜盈利或有据弃拍','shield'],
  dodge:['识破干扰','识破干扰','赢家被干扰带偏时，你弃拍或更低价拿下','seal'],
  bigwin:['市场老手','以小博大','单柜回报率达到 100% 以上','bolt'],
  master:['市场老手','跨洋买手','在跨境港及以上场地盈利一柜','anchor'],
  rare:['传奇货柜猎人','罕见发现','拍下包含隐藏高值惊喜或大货的柜子','crown'],
  legend:['传奇货柜猎人','传奇货柜猎人','在大师专场盈利并达标','trophy']
}

export const initStats=()=>({profit:0,avoided:0,streak:0,advanced:0,sales:0,seen:0})

export function addRecord(s,row,d){
  const l=s.lot
  const win=row.winner==='you'
  const bought=row.winner!=='none'
  const venueRounds=VENUES[s.venue].rounds
  const isBench=isBenchmarkCode(s.seed)
  const end=!isBench&&s.history.length===venueRounds
  const goal=end&&s.cash>=VENUES[s.venue].goal
  const st=d.stats
  const known=d.credited.some(x=>x.id===l.seed)

  const seenCount=row.found.length
  const exposed=row.bids.some(b=>b.seat==='you'&&b.price>l.netWithoutBid)
  const prudent=!win&&bought&&row.margin<0&&row.passed&&seenCount>=3&&!exposed
  const profitable=win&&row.profit>0
  const totalCost=win?row.price+row.haulFee:0
  const roi=win&&totalCost>0?row.profit/totalCost:0

  row.rep=0
  row.milestones=[]
  row.unlocks=[]
  row.prudent=prudent

  // Benchmarks and replayed seeds do not mint duplicate career progress
  if(isBench||known)return

  d.credited.push({id:l.seed,score:0})
  d.recent=[...d.recent.slice(-14),{prototypeId:l.prototypeId,variantId:l.variantId??null,primaryCategory:l.primaryCategory}]
  st.seen++

  if(win){
    for(const p of l.piles){
      const k=p.modelKind
      if(k){
        const rec=d.collection[k]??{grade:-1,best:0,count:0,marks:[]}
        rec.grade=Math.max(rec.grade,p.modelGrade??0)
        rec.best=Math.max(rec.best,p.salePrice)
        if(!rec.marks.includes(p.modelGrade??0))rec.marks.push(p.modelGrade??0)
        rec.count++
        d.collection[k]=rec
      }
    }
    d.wins++
    d.biggest=Math.max(d.biggest,row.profit)
    st.profit+=row.profit
    st.sales+=row.sale
    if(profitable&&l.level>=3)st.advanced++
  }

  if(prudent)st.avoided++
  st.streak=profitable||prudent?st.streak+1:0

  if(end){
    d.trips++
    d.records[s.venue]=Math.max(s.cash,d.records[s.venue]??0)
  }

  // v8.1 reputation rules:
  // profitable buy +2, informed pass +1, ROI >= 100% extra +1, session goal +2
  row.rep=(profitable?2:0)+(prudent?1:0)+(profitable&&roi>=1?1:0)+(goal?2:0)
  d.credited.at(-1).score=row.rep
  const before=d.rep
  d.rep+=row.rep
  row.unlocks=VENUE_KEYS.filter(k=>before<VENUES[k].rep&&d.rep>=VENUES[k].rep)

  const check=(id,ok)=>{
    if(ok&&!Object.hasOwn(d.milestones,id)){
      d.milestones[id]=l.seed
      row.milestones.push(id)
    }
  }
  check('buy',win)
  check('profit',profitable)
  check('withdraw',prudent)
  check('discipline',st.streak>=3)
  const winnerFooled=bought&&!win&&row.fooledWinner
  check('dodge',winnerFooled&&(prudent||(win&&row.price<row.fooledPrice)))
  check('bigwin',profitable&&roi>=1)
  check('master',l.level>=2&&profitable&&row.bids.some(b=>b.seat!=='you'))
  check('rare',win&&(l.tier==='jackpot'||l.tier==='good'&&l.piles.some(p=>p.isSurprise&&p.salePrice>=100)))
  check('legend',l.level===4&&profitable&&goal)
}
