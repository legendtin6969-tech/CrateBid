// Economic & Clue Ablation Simulation (v8.1 Section 5.6)
// Compares S1 (clue reader), S2 (category avg), S3 (always pass), S4 (impulsive max), and Rival AI.
import {Game,profile,currentTurnSeat,minValidBid,target,funds,rounds} from '../src/game/rules.js'
import {publicLotView,appraise} from '../src/game/appraise.js'
import {priceBookMid} from '../src/content/pricebook.js'
import {newCode} from '../src/game/lot-gen.js'
import {VENUE_KEYS,VENUES} from '../src/game/catalog.js'

function playSession(venue,seed,strategy){
  const d=profile()
  const g=new Game(d)
  g.newRun(seed,'voyage','trader')
  const lots=[]
  while(g.s.phase!=='complete'){
    g.open();g.startInspect()
    const lot=g.s.lot
    // Collect initial clues if strategy reads clues
    if(strategy==='S1'){
      for(const c of lot.clues)if(c.phase==='initial')g.inspectClue(c.id)
    }
    g.beginAuction()
    while(g.s.phase==='auction'){
      const a=g.s.auction
      if(a.stage==='intermission'){g.continueAuction();continue}
      if(currentTurnSeat(g.s)==='you'){
        const min=minValidBid(g.s)
        let cap=0
        if(strategy==='S1'){
          const pub=publicLotView(lot,a.revealedPacks)
          const est=appraise(pub,g.s.found,{decoyResist:1})
          cap=Math.floor(est.expectedNet*0.75)
        }else if(strategy==='S2'){
          cap=Math.floor(VENUES[venue].median*0.7-lot.haulFee)
        }else if(strategy==='S3'){
          cap=0
        }else if(strategy==='S4'){
          const maxGross=lot.piles.reduce((sum,p)=>sum+priceBookMid(p.category,'collector'),0)
          cap=Math.floor(maxGross*0.95)
        }
        if(min<=cap&&min<=g.s.cash)g.bid(min)
        else g.pass()
      }else{
        g.stepRivalTurn()
      }
    }
    g.startUnpack()
    g.revealAllPiles()
    lots.push(g.s.history.at(-1))
    g.next()
  }
  return {hit:g.s.cash>=target(g.s),net:g.s.cash-funds(g.s),lots}
}

const N=120
const strategies=['S1','S2','S3','S4']
const summary={}
for(const st of strategies){
  let wins=0,roiSum=0,bought=0,losses=0
  for(const v of ['warehouse','regional','harbor']){
    for(let i=0;i<N/3;i++){
      const bytes=new Uint8Array(10)
      for(let b=0;b<10;b++)bytes[b]=((i*31+b*17+v.length*13)&255)
      const res=playSession(v,newCode(v,[],bytes),st)
      if(res.hit)wins++
      for(const r of res.lots){
        if(r.winner==='you'){
          bought++
          roiSum+=r.price>0?r.profit/r.price:0
          if(r.profit<0)losses++
        }
      }
    }
  }
  summary[st]={
    goalRate:((wins/N)*100).toFixed(1)+'%',
    avgROI:bought?((roiSum/bought)*100).toFixed(1)+'%':'0%',
    lossShare:bought?((losses/bought)*100).toFixed(1)+'%':'0%',
    bought
  }
}

// Rival AI stats
let aiBought=0,aiRoi=0
for(const v of ['warehouse','regional','harbor']){
  for(let i=0;i<40;i++){
    const bytes=new Uint8Array(10)
    for(let b=0;b<10;b++)bytes[b]=((i*31+b*17+v.length*13)&255)
    const res=playSession(v,newCode(v,[],bytes),'S3')
    for(const r of res.lots){
      if(r.winner!=='you'&&r.winner!=='none'&&r.price>0){
        aiBought++
        aiRoi+=r.margin/r.price
      }
    }
  }
}

// Clue ablation test: remove highest-impact clue from each lot
let ablated=0,dropped=0
for(const v of ['warehouse','regional','harbor']){
  for(let i=0;i<40;i++){
    const bytes=new Uint8Array(10)
    for(let b=0;b<10;b++)bytes[b]=((i*29+b*19+v.length*7)&255)
    const g=new Game(profile())
    g.newRun(newCode(v,[],bytes))
    const lot=g.s.lot
    const pub=publicLotView(lot,lot.roundPacks.length)
    const allIds=pub.visibleClues.map(c=>c.id)
    const fullEst=appraise(pub,allIds,{decoyResist:1}).expectedGross
    let maxShift=0
    for(const cid of allIds){
      const c=pub.visibleClues.find(x=>x.id===cid)
      if(c?.isDecoy)continue
      const without=appraise(pub,allIds.filter(id=>id!==cid),{decoyResist:1}).expectedGross
      const shift=Math.abs(fullEst-without)/Math.max(1,fullEst)
      if(shift>maxShift)maxShift=shift
    }
    ablated++
    if(maxShift>=0.15)dropped++
  }
}

console.log('=== CrateBid v8.1 Balance Simulation ===')
console.table(summary)
console.log('Rival AI avg ROI:', aiBought?((aiRoi/aiBought)*100).toFixed(1)+'%':'0%', `(${aiBought} buys)`)
console.log(`Clue Ablation (>=15% shift): ${dropped}/${ablated} (${((dropped/ablated)*100).toFixed(1)}%)`)
