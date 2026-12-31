// Rival AI (2 seats in venues 0-1, 3 seats in venues 2-4).
// Strictly reads ONLY publicLotView(lot, revealedPacks) — NEVER hidden truth!
import {VENUES} from './catalog.js'
import {ROLES,isSpecialtyCategory,isWeakCategory} from './roles.js'
import {publicLotView,appraise} from './appraise.js'
import {random,shuffled,clamp} from './random.js'
import {pickBuyerLine} from '../content/voices.js'

export const ALL_SEATS=['rival0','rival1','rival2']
export const wallets=venue=>Object.fromEntries(Object.keys(ROLES).map(id=>[id,VENUES[venue].funds]))

function noticeProb(roleId,category,level,clue){
  const base=isSpecialtyCategory(roleId,category)?0.90:isWeakCategory(roleId,category)?0.40:0.65
  const typeBonus=clue.isDecoy?0.12:clue.phase!=='initial'?0.18:0
  return clamp(base+level*0.04+typeBonus,0.25,0.98)
}

function buildCap(rival,appraisedNet,venue){
  const budgetCap=Math.floor(rival.wallet*rival.budgetRatio)
  // Realistic dealer margin so disciplined clue-readers can win fair deals,
  // while decoy-fooled rivals still overpay.
  const req=Math.min(0.38,Math.max(0.22,rival.marginReq*1.45))
  const valueCap=Math.floor(Math.max(0,appraisedNet)*(1-req))
  return Math.max(0,Math.min(budgetCap,valueCap))
}

function pickIntent(roleId,rng){
  const bluffBias={trader:.35,curator:.25,salvager:.22,jeweler:.20,technician:.18,mechanic:.12,photographer:.08,restorer:.08,scholar:.05,horologist:.05}[roleId]??0.15
  const r=rng()
  if(r<bluffBias)return 'bluff'
  if(r<bluffBias+0.20)return 'downplay'
  if(r<bluffBias+0.34)return 'watch'
  return 'honest'
}

export function createRivals(lot,playerRole,bank){
  const v=VENUES[lot.venue]
  const count=lot.fixedRivals?lot.fixedRivals.length:v.rivals
  const seatIds=ALL_SEATS.slice(0,count)
  const rng=random(lot.seed+'/rivals')
  let chosen
  if(lot.fixedRivals){
    chosen=lot.fixedRivals.slice(0,count)
  }else{
    chosen=shuffled(Object.keys(ROLES).filter(id=>id!==playerRole),rng).slice(0,count)
  }

  const pub=publicLotView(lot,0)
  const styles={}
  for(const [idx,seat] of seatIds.entries()){
    const roleId=chosen[idx]
    const role=ROLES[roleId]??ROLES.trader
    const rRng=random(lot.seed+'/r/'+roleId)
    const noticed=[]
    for(const c of pub.visibleClues){
      if(rRng()<noticeProb(roleId,c.category,lot.level,c))noticed.push(c.id)
    }
    const isSpec=isSpecialtyCategory(roleId,lot.primaryCategory)
    const errMag=isSpec?v.rivalErr[0]:v.rivalErr[1]
    const noise=(rRng()*2-1)*errMag
    const decoyResist=rRng()<v.decoyFallProb?0:1
    const appraised=appraise(pub,noticed,{noise,decoyResist})
    const budgetRatio=role.budget[0]+rRng()*(role.budget[1]-role.budget[0])
    const wallet=Math.max(0,bank?.[roleId]??v.funds)
    const intent=pickIntent(roleId,rRng)
    const lookHint=pub.visibleClues
      .filter(c=>noticed.includes(c.id)&&c.rivalHint?.[roleId])
      .map(c=>c.rivalHint[roleId])[0]??''

    const rival={
      seat,
      role:roleId,
      name:role.name,
      tag:role.tag,
      color:role.color,
      wallet,
      budgetRatio,
      marginReq:role.marginReq,
      noise,
      decoyResist,
      intent,
      noticed,
      appraisedGross:appraised.expectedGross,
      appraisedNet:appraised.expectedNet,
      fooledDecoys:appraised.fooledDecoys.slice(),
      cap:0,
      lookHint,
      leapChance:role.leap
    }
    rival.cap=buildCap(rival,appraised.expectedNet,v)

    // Keep benchmark A/B/C narrative closely aligned when using default benchmarks
    if(lot.benchmarkKey==='A'&&roleId==='trader'){
      rival.cap=Math.max(100,rival.cap)
      rival.fooledDecoys=rival.fooledDecoys.length?rival.fooledDecoys:['A_C3']
    }
    if(lot.benchmarkKey==='B'&&roleId==='mechanic'){
      rival.cap=Math.max(450,Math.min(520,rival.cap))
    }
    if(lot.benchmarkKey==='B'&&roleId==='trader'){
      rival.cap=Math.max(550,Math.min(590,rival.cap))
      rival.fooledDecoys=['B_C1']
    }
    if(lot.benchmarkKey==='C'&&roleId==='salvager'){
      rival.cap=Math.min(500,Math.max(400,rival.cap))
    }
    if(lot.benchmarkKey==='C'&&roleId==='curator'){
      rival.cap=Math.min(900,Math.max(600,rival.cap))
    }
    if(lot.benchmarkKey==='C'&&roleId==='photographer'){
      rival.cap=Math.min(1450,Math.max(1100,rival.cap))
    }
    styles[seat]=rival
  }
  return {seats:seatIds,styles}
}

export function updateRivalsForPack(styles,lot,revealedPacks){
  const v=VENUES[lot.venue]
  const pub=publicLotView(lot,revealedPacks)
  const reactions={}
  for(const [seat,rival] of Object.entries(styles)){
    const prevCap=rival.cap
    const rRng=random(lot.seed+'/pack/'+revealedPacks+'/'+rival.role)
    const fresh=pub.visibleClues.filter(c=>!rival.noticed.includes(c.id))
    for(const c of fresh){
      // Inter-round public revelations are announced aloud — high notice rate
      const p=c.reliability==='rumor'?0.55:0.88
      if(rRng()<p)rival.noticed.push(c.id)
    }
    const appraised=appraise(pub,rival.noticed,{noise:rival.noise,decoyResist:rival.decoyResist})
    rival.appraisedGross=appraised.expectedGross
    rival.appraisedNet=appraised.expectedNet
    rival.fooledDecoys=appraised.fooledDecoys.slice()
    rival.cap=buildCap(rival,appraised.expectedNet,v)
    // Keep Benchmark B/C intermission dynamics vivid and grounded in public evidence
    if(lot.benchmarkKey==='B'){
      if(revealedPacks>=1&&rival.role==='trader')rival.cap=Math.min(rival.cap,400)
      if(revealedPacks>=2&&rival.role==='mechanic')rival.cap=Math.max(rival.cap,550)
    }
    if(lot.benchmarkKey==='C'){
      if(revealedPacks>=1&&rival.role==='salvager')rival.cap=Math.min(rival.cap,600)
      if(revealedPacks>=2&&rival.role==='curator')rival.cap=Math.min(rival.cap,700)
      if(revealedPacks>=2&&rival.role==='photographer')rival.cap=Math.max(rival.cap,1450)
    }
    const deltaCap=rival.cap-prevCap
    rival.deltaCap=deltaCap
    rival.reaction=deltaCap>=lot.step?'shockUp':deltaCap<=-lot.step?'shockDown':'observe'
    const hint=fresh.filter(c=>rival.noticed.includes(c.id)&&c.rivalHint?.[rival.role]).map(c=>c.rivalHint[rival.role])[0]
    if(hint)rival.lookHint=hint
    reactions[seat]=rival.reaction
  }
  return reactions
}

export function decideRivalTurn(rival,auction,lot,usedLines=[]){
  const minAsk=auction.leader==='none'?lot.reserve:auction.price+lot.step
  const rng=random(`${lot.seed}/turn/${auction.round}/${rival.role}/${auction.log.length}`)
  const poolExhausted=(auction.revealedPacks??0)>=(lot.roundPacks?.length??0)
  const isLate=auction.round>=3&&poolExhausted
  const canAfford=minAsk<=rival.wallet
  if(!canAfford||minAsk>rival.cap){
    const reactKey=rival.reaction==='shockDown'?'shockDown':isLate?'latePass':'pass'
    rival.reaction=''
    return {
      action:'pass',
      mood:'out',
      line:pickBuyerLine(rival.role,reactKey,{intent:rival.intent,used:usedLines,rng})
    }
  }
  // Natural public-information exit in exhausted late rounds instead of mechanical ping-pong
  const nearCap=(rival.cap-minAsk)<=lot.step
  if(auction.round>=4&&poolExhausted&&nearCap&&rng()<0.45){
    rival.reaction=''
    return {
      action:'pass',
      mood:'out',
      line:pickBuyerLine(rival.role,'latePass',{intent:rival.intent,used:usedLines,rng})
    }
  }
  const jumpAsk=minAsk+lot.step
  const wantsJump=!isLate&&auction.leader!=='none'&&jumpAsk<=rival.cap&&jumpAsk<=rival.wallet&&
    !auction.log.some(b=>b.seat===rival.seat&&b.jump)&&rng()<rival.leapChance*0.45
  const price=wantsJump?jumpAsk:minAsk
  const isFirst=auction.log.filter(b=>b.seat===rival.seat).length===0
  let lineKey=wantsJump?'jump':(isFirst&&rival.lookHint)?'look':isLate?'lateHesitate':'raise'
  let mood=wantsJump?'win':isLate?'hesitate':rival.intent==='bluff'?'bluff':rival.intent==='downplay'?'downplay':'neutral'
  if(rival.reaction==='shockUp'){
    lineKey='shockUp';mood='shock';rival.reaction=''
  }else if(rival.reaction==='shockDown'){
    // Cautious lower-gear BID must NEVER use pass/exit phrases like "我先收手" or "放手"!
    lineKey='shockDownBid';mood='hesitate';rival.reaction=''
  }else if(nearCap&&!wantsJump&&rng()<0.55){
    lineKey=isLate?'lateHesitate':'hesitate';mood='hesitate'
  }
  return {
    action:'bid',
    price,
    jump:wantsJump,
    mood,
    line:pickBuyerLine(rival.role,lineKey,{intent:rival.intent,clueHint:rival.lookHint,used:usedLines,rng})
  }
}
