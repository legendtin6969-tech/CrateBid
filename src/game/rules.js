// CrateBid v8.1 core state machine:
// manifest -> opening -> inspect (untimed) -> auction (turn-based rounds + intermissions) ->
// hammer -> unpack (pile-by-pile + breakeven line) -> settled (3-line ledger + 3-sentence recap) -> complete
import {VENUES} from './catalog.js'
import {DEFAULT_ROLE,isRole} from './roles.js'
import {wallets,createRivals,updateRivalsForPack,decideRivalTurn} from './bidders.js'
import {addRecord,initStats} from './milestones.js'
import {pickHostLine} from '../content/voices.js'
import {visibleCluesFor} from './appraise.js'
import {random} from './random.js'
import {
  CARGO_REVISION,DEMO_CODE,CAREER_CODE,newCode,venueOf,target,rounds,funds,
  total,signed,money,goalResult,modeName,buildSessionLot,isBenchmarkCode
} from './cases.js'

export * from './cases.js'

export const latest=s=>s.history.at(-1)

export function minValidBid(s){
  const a=s.auction
  if(!a)return s.lot.reserve
  return a.leader==='none'?s.lot.reserve:a.price+s.lot.step
}

export function currentTurnSeat(s){
  const a=s.auction
  if(!a||a.stage!=='bidding')return null
  return a.seats[a.turnIndex]??null
}

export function activeSeats(s){
  const a=s.auction
  if(!a)return []
  return a.seats.filter(id=>!a.passed.includes(id))
}

export function canBid(s,amount=null){
  const a=s.auction
  if(s.phase!=='auction'||!a||a.stage!=='bidding')return false
  if(currentTurnSeat(s)!=='you')return false
  if(a.passed.includes('you')||a.leader==='you')return false
  const min=minValidBid(s)
  const offer=amount===null?min:amount
  return Number.isSafeInteger(offer)&&offer>=min&&offer<=s.cash
}

export function canPass(s){
  const a=s.auction
  return s.phase==='auction'&&a?.stage==='bidding'&&currentTurnSeat(s)==='you'&&
    !a.passed.includes('you')&&a.leader!=='you'
}

export function calcRoi(price,haulFee,sale){
  const totalCost=Math.max(0,(Number(price)||0)+(Number(haulFee)||0))
  const margin=(Number(sale)||0)-totalCost
  const roi=totalCost>0?margin/totalCost:0
  return {totalCost,margin,roi}
}

export function bidEmotion(winner,margin,totalCost){
  if(winner==='none')return 'pass'
  if(winner!=='you')return 'spectate'
  const roi=totalCost>0?margin/totalCost:0
  if(roi>=0.8||(margin>=500&&roi>=0.5))return 'jackpot'
  if(margin>0)return 'profit'
  if(margin===0)return 'even'
  return 'loss'
}

export function buildRecap(lot,foundIds,publicClueIds,winner,price,margin,passed,fooledWinner,actions={}){
  const clues=lot.clues??[]
  const foundSet=new Set(foundIds??[])
  const publicSet=new Set(publicClueIds??[])
  const inspected=actions?.inspectedClues??{}
  const seenInitialFacts=clues.filter(c=>c.phase==='initial'&&c.reliability==='fact'&&!c.isDecoy&&foundSet.has(c.id))
  const seenPublicFacts=clues.filter(c=>c.phase!=='initial'&&c.reliability==='fact'&&!c.isDecoy&&publicSet.has(c.id))
  const missedInitialFacts=clues.filter(c=>c.phase==='initial'&&c.reliability==='fact'&&!c.isDecoy&&!foundSet.has(c.id))
  const seenDecoys=clues.filter(c=>c.isDecoy&&foundSet.has(c.id))
  const bullets=[]

  const describeHit=c=>{
    const rec=inspected[c.id]
    const pile=lot.piles.find(p=>p.id===c.pileId)
    const saleNote=pile?`（该处实售 ${money(pile.salePrice)}）`:''
    if(c.requiresLean!==0&&rec&&rec.leaned===c.requiresLean){
      const dir=rec.leaned<0?'向左侧身后':'向右侧身后'
      return `${dir}查到“${c.shortText}”${saleNote}`
    }
    return `${c.recapHit||c.shortText}${c.recapHit?'':saleNote}`
  }

  if(seenInitialFacts.length){
    bullets.push({kind:'hit',icon:'✔',text:describeHit(seenInitialFacts[0]),visual:seenInitialFacts[0].visual})
  }else if(seenPublicFacts.length){
    const pf=seenPublicFacts[0]
    bullets.push({kind:'hit',icon:'✔',text:`轮间公布新证据：${pf.shortText}。`,visual:pf.visual})
  }else{
    bullets.push({kind:'hit',icon:'✔',text:passed?'管住手没盲目追高。':'没细看几处就出手了，下回可以多挪两步凑近看。',visual:'tag_normal'})
  }

  if(winner==='you'&&margin<0){
    const totalCost=price+lot.haulFee
    const culprit=missedInitialFacts[0]??seenDecoys[0]??clues.find(c=>!c.isDecoy&&c.reliability==='fact')
    const baseMiss=culprit?.recapMiss||'成交价加清运费超过了柜里总售价。'
    bullets.push({
      kind:'miss',icon:'✘',
      text:`总投入 ${money(totalCost)} 高于卖出 ${money(lot.totalSale??lot.piles.reduce((n,p)=>n+p.salePrice,0))}。${baseMiss}`,
      visual:culprit?.visual??'detail_damage'
    })
  }else if(missedInitialFacts.length){
    const m=missedInitialFacts[0]
    bullets.push({kind:'miss',icon:'✘',text:m.recapMiss||`漏看了“${m.shortText}”。`,visual:m.visual})
  }else if(seenDecoys.length){
    bullets.push({kind:'hit',icon:'✔',text:`看了“${seenDecoys[0].shortText}”，但结合别处事实稳住了。`,visual:seenDecoys[0].visual})
  }else{
    const topPile=lot.piles.slice().sort((a,b)=>b.salePrice-a.salePrice)[0]
    bullets.push({kind:'hit',icon:'✔',text:`全柜最值钱的是${topPile.itemName}（${money(topPile.salePrice)}）。`,visual:clues.find(c=>c.pileId===topPile.id)?.visual??'tag_normal'})
  }

  const surprise=lot.piles.find(p=>p.isSurprise)
  if(surprise&&surprise.salePrice>=40&&winner==='you'){
    bullets.push({kind:'tip',icon:'✨',text:`底层还有${surprise.itemName}（+${money(surprise.salePrice)}）。${lot.adviceTip}`,visual:clues[0]?.visual??'tag_normal'})
  }else{
    const tipClue=clues.find(c=>c.isDecoy)||clues[0]
    bullets.push({kind:'tip',icon:'💡',text:lot.adviceTip||'先查价目册，再定自己的心理价位。',visual:tipClue?.visual??'tag_normal'})
  }

  let contrast=null
  if(winner==='you'&&margin<0){
    const decoy=seenDecoys[0]??clues.find(c=>c.isDecoy)
    const counter=decoy?.counteredBy?clues.find(c=>c.id===decoy.counteredBy):missedInitialFacts[0]??clues.find(c=>!c.isDecoy)
    if(decoy&&counter){
      contrast={
        saw:{text:seenDecoys.length?decoy.shortText:`没查清 ${decoy.shortText}`,visual:decoy.visual},
        truth:{text:counter.shortText,visual:counter.visual}
      }
    }
  }
  return {bullets:bullets.slice(0,3),contrast}
}

export function receipt(s){
  const l=s.lot,a=s.auction
  const winner=a.leader,win=winner==='you',sold=winner!=='none'
  const price=sold?a.price:0
  const sale=total(l)
  const {totalCost,margin,roi:rawRoi}=sold?calcRoi(price,l.haulFee,sale):{totalCost:0,margin:0,roi:0}
  const profit=win?margin:0
  const roi=win?rawRoi:0
  const rivalInfo=winner!=='you'&&winner!=='none'?l.styles[winner]:null
  const fooledWinner=Boolean(rivalInfo&&rivalInfo.fooledDecoys?.length)
  const fooledPrice=fooledWinner?price:0
  const passed=a.passed.includes('you')
  const {bullets,contrast}=buildRecap(l,s.found,s.publicClues??[],winner,price,margin,passed,fooledWinner,s.actions)
  const rawCash=s.cash+(win?sale-l.haulFee:0)
  const cash=Math.max(0,rawCash)
  const shortfall=rawCash<0?-rawCash:0
  return {
    id:l.id,seed:l.seed,venue:l.venue,prototypeId:l.prototypeId,
    winner,price,sale,haulFee:l.haulFee,totalCost,margin,profit,roi,
    emotion:bidEmotion(winner,margin,totalCost),
    cash,shortfall,
    targetPrice:s.targetPrice,found:s.found.slice(),publicClues:(s.publicClues??[]).slice(),
    passed,bids:a.log.slice(),rounds:a.round,
    fooledWinner,fooledPrice,bullets,contrast,
    lot:l
  }
}

export function countedUnpack(s){
  const order=s.lot.revealOrder??s.lot.piles.map(p=>p.id)
  const count=Math.min(order.length,Math.max(0,s.unpackIndex??0))
  const revealedIds=order.slice(0,count)
  const items=revealedIds.map(id=>s.lot.piles.find(p=>p.id===id)).filter(Boolean)
  const revealedSale=items.reduce((n,p)=>n+p.salePrice,0)
  const basePrice=s.auction?.leader==='none'?s.lot.reserve:(s.auction?.price??s.lot.reserve)
  const breakeven=basePrice+s.lot.haulFee
  return {
    count,totalCount:order.length,items,current:items.at(-1)??null,
    revealedSale,breakeven,crossed:revealedSale>=breakeven
  }
}

export function ledgerText(s){
  const wins=s.history.filter(r=>r.winner==='you')
  const best=wins.slice().sort((a,b)=>b.profit-a.profit)[0]
  return [
    `货柜猎人 · ${modeName(s)} #${s.seed}`,
    `${s.history.length} 柜拍下 ${wins.length} 柜 | 净利 ${signed(s.cash-funds(s))}`,
    `结余 ${money(s.cash)} | ${goalResult(s)}`,
    best?`最佳一柜 ${best.id} ${signed(best.profit)}`:'本场没有买入。',
    `挑战码 ${s.seed}`
  ].join('\n')
}

function prepareLot(s,lot){
  const {seats,styles}=createRivals(lot,s.role,s.bank)
  const enriched={...lot,seats,styles}
  return {
    ...s,
    phase:'manifest',
    lot:enriched,
    elapsed:0,
    found:[],
    publicClues:[],
    viewSide:0,
    assistHints:false,
    actions:{
      leanedLeft:false,
      leanedRight:false,
      usedTorch:false,
      reinspected:false,
      openedPricebook:false,
      inspectedClues:{},
      hostShownClues:[]
    },
    targetPrice:null,
    tutorialStep:s.tutorialDone?99:0,
    activeClueId:null,
    auction:null,
    unpackIndex:0,
    breakevenFlashed:false
  }
}

export function fresh(seed=DEMO_CODE,mode='voyage',role=DEFAULT_ROLE,recent=[],tutorialDone=false){
  const venue=venueOf(seed)
  const s={
    seed,venue,
    role:isRole(role)?role:DEFAULT_ROLE,
    cargoVersion:CARGO_REVISION,
    mode:mode==='daily'?'daily':'voyage',
    history:[],
    cash:VENUES[venue].funds,
    bank:wallets(venue),
    tutorialDone
  }
  return prepareLot(s,buildSessionLot(s,recent))
}

function intro(){
  return {...fresh(DEMO_CODE,'voyage',DEFAULT_ROLE,[],false),phase:'title'}
}

export function profile(){
  return {
    schema:4,sound:true,volume:.7,vibration:true,motion:true,speed:1,quality:'auto',
    fontScale:'normal',colorBlind:false,
    active:null,freight:{},collection:{},records:{},
    rep:0,credited:[],biggest:0,trips:0,wins:0,daily:null,
    stats:initStats(),milestones:{},recent:[],tutorialDone:false,migratedRefunds:[]
  }
}

export class Game {
  constructor(data=profile(),emit=()=>{}){
    this.data=data
    this.s=data.active??intro()
    this.emit=emit
  }
  notify(type,value){this.emit(type,value)}
  change(phase,reset=true){
    this.s.phase=phase
    if(reset)this.s.elapsed=0
    this.notify('phase',phase)
  }
  home(){this.s=intro();this.change('title')}
  resume(){
    if(!this.data.active)return false
    this.s=this.data.active
    this.change(this.s.phase,false)
    return true
  }
  newRun(seed=newCode('warehouse',this.data.recent),mode='voyage',role=DEFAULT_ROLE){
    this.s=this.data.active=fresh(seed,mode,role,this.data.recent,Boolean(this.data.tutorialDone))
    this.change('manifest')
    return true
  }
  open(){
    if(this.s.phase!=='manifest')return false
    this.change('opening')
    return true
  }
  startInspect(){
    if(this.s.phase!=='opening')return false
    this.change('inspect')
    return true
  }
  setViewSide(side){
    const s=this.s
    if(!['inspect','auction'].includes(s.phase))return false
    if(s.phase==='auction'&&!s.auction?.reInspecting)return false
    const next=side===-1?-1:side===1?1:0
    s.viewSide=s.viewSide===next?0:next
    s.actions??={leanedLeft:false,leanedRight:false,usedTorch:false,reinspected:false,openedPricebook:false,inspectedClues:{},hostShownClues:[]}
    if(s.viewSide===-1)s.actions.leanedLeft=true
    if(s.viewSide===1)s.actions.leanedRight=true
    this.notify('view-side',s.viewSide)
    return true
  }
  toggleAssistHints(){
    this.s.assistHints=!this.s.assistHints
    this.notify('assist',this.s.assistHints)
    return this.s.assistHints
  }
  recordAction(name){
    const s=this.s
    s.actions??={leanedLeft:false,leanedRight:false,usedTorch:false,reinspected:false,openedPricebook:false,inspectedClues:{},hostShownClues:[]}
    if(Object.hasOwn(s.actions,name)&&typeof s.actions[name]==='boolean'){
      s.actions[name]=true
    }
  }
  enterReinspect(){
    const s=this.s,a=s.auction
    if(s.phase!=='auction'||!a)return false
    if(a.stage!=='intermission'&&currentTurnSeat(s)!=='you')return false
    a.reInspecting=true
    s.activeClueId=null
    s.viewSide=0
    this.recordAction('reinspected')
    this.notify('reinspect',true)
    return true
  }
  exitReinspect(){
    const s=this.s,a=s.auction
    if(s.phase!=='auction'||!a||!a.reInspecting)return false
    a.reInspecting=false
    s.activeClueId=null
    s.viewSide=0
    this.notify('reinspect',false)
    return true
  }
  inspectClue(clueId,opts={}){
    const s=this.s
    const canView=s.phase==='inspect'||(s.phase==='auction'&&(Boolean(s.auction?.reInspecting)||s.found.includes(clueId)||(s.publicClues??[]).includes(clueId)))
    if(!canView)return false
    const revealed=s.auction?.revealedPacks??0
    const open=visibleCluesFor(s.lot,revealed)
    const clue=open.find(c=>c.id===clueId)
    if(!clue)return false
    const alreadyKnown=s.found.includes(clueId)||(s.publicClues??[]).includes(clueId)
    const side=opts.viewSide!==undefined?opts.viewSide:(s.viewSide??0)
    // Strict occlusion rule: cannot discover angled/hidden side clues straight-on!
    if(!alreadyKnown&&clue.phase==='initial'&&clue.requiresLean&&clue.requiresLean!==side){
      return false
    }
    s.actions??={leanedLeft:false,leanedRight:false,usedTorch:false,reinspected:false,openedPricebook:false,inspectedClues:{},hostShownClues:[]}
    if(clue.phase==='initial'&&!s.found.includes(clueId)){
      s.found.push(clueId)
      s.actions.inspectedClues[clueId]={leaned:side,viaReinspect:Boolean(s.auction?.reInspecting)}
    }
    s.activeClueId=clueId
    this.notify('clue',clueId)
    return true
  }
  closeClue(){
    this.s.activeClueId=null
    this.notify('close-clue')
  }
  advanceTutorial(){
    const s=this.s
    if(s.tutorialStep>=3)return
    s.tutorialStep++
    if(s.tutorialStep>=3){
      s.tutorialDone=true
      this.data.tutorialDone=true
    }
    this.notify('tutorial',s.tutorialStep)
  }
  setTargetPrice(price){
    if(price!==null&&(!Number.isSafeInteger(price)||price<0))return false
    this.s.targetPrice=price
    this.notify('target-price',price)
    return true
  }
  beginAuction(){
    const s=this.s
    if(!['inspect'].includes(s.phase))return false
    const l=s.lot
    // Seat order: rivals then player (or player in middle for lively pacing)
    const seats=[l.seats[0],'you',...l.seats.slice(1)]
    const hostRng=random(l.seed+'/host/open')
    const hostLine=pickHostLine('opening',{
      reserve:money(l.reserve),
      source:l.manifest.source,
      step:money(l.step)
    },hostRng)
    s.activeClueId=null
    s.viewSide=0
    s.auction={
      round:1,
      stage:'bidding',
      seats,
      turnIndex:0,
      acted:[],
      passed:[],
      leader:'none',
      price:l.reserve,
      revealedPacks:0,
      activePackId:null,
      reInspecting:false,
      roundNotice:'',
      seatStates:{},
      seatLastAction:{},
      messages:[],
      log:[],
      speaker:null,
      line:'',
      hostLine,
      fastForward:false,
      rivalWait:0.65
    }
    this.change('auction')
    return true
  }
  _recordBid(seat,price,jump,line,steps=1){
    const s=this.s,a=s.auction,l=s.lot
    const prevPrice=a.leader==='none'?l.reserve:a.price
    const diff=price-prevPrice
    a.leader=seat
    a.price=price
    a.log.push({round:a.round,seat,price,jump,steps,line})
    a.speaker=line?seat:null
    a.line=line||''
    if(jump){
      const who=seat==='you'?'你':l.styles[seat]?.name??'对手'
      const key=steps===2?'jump':(steps>2&&diff%l.step===0?'jumpBig':'jumpCustom')
      a.hostLine=pickHostLine(key,{price:money(price),name:who,steps},random(l.seed+'/jump/'+a.log.length))
    }
    a.seatLastAction={...(a.seatLastAction??{}),[seat]:{type:jump?'jump':'bid',price,steps,line:line||'',round:a.round}}
    if(!a.acted.includes(seat))a.acted.push(seat)
    this.notify('bid',{seat,price,jump,steps,line})
  }
  _recordPass(seat,line){
    const a=this.s.auction
    if(!a.passed.includes(seat))a.passed.push(seat)
    if(!a.acted.includes(seat))a.acted.push(seat)
    a.speaker=line?seat:null
    a.line=line||''
    a.seatLastAction={...(a.seatLastAction??{}),[seat]:{type:'pass',price:a.price,line:line||'',round:a.round}}
    a.log.push({round:a.round,seat,action:'pass',price:a.price,line})
    this.notify('pass',{seat,line})
  }
  _advanceAfterAction(){
    const s=this.s,a=s.auction,l=s.lot
    const alive=activeSeats(s)

    // Termination check 1: Round 1+ everyone passed, no leader -> unsold
    if(alive.length===0){
      return this.hammer()
    }
    // Termination check 2: Only 1 active seat remaining and it holds the leading bid -> SOLD
    if(alive.length===1&&a.leader===alive[0]){
      return this.hammer()
    }

    // Leader holds current bid automatically when turn loops back
    if(a.leader!=='none'&&!a.acted.includes(a.leader))a.acted.push(a.leader)

    // Check if every still-active non-leader seat has acted this round
    const pending=alive.filter(id=>id!==a.leader&&!a.acted.includes(id))
    if(pending.length===0){
      // End of round -> intermission reveal!
      return this._enterIntermission()
    }

    // Advance turnIndex to next alive non-leader seat that hasn't acted this round
    for(let step=1;step<=a.seats.length;step++){
      const idx=(a.turnIndex+step)%a.seats.length
      const nextSeat=a.seats[idx]
      if(alive.includes(nextSeat)&&nextSeat!==a.leader&&!a.acted.includes(nextSeat)){
        a.turnIndex=idx
        a.rivalWait=nextSeat==='you'?0:0.82
        this.notify('turn',nextSeat)
        return true
      }
    }
    return this._enterIntermission()
  }
  _enterIntermission(){
    const s=this.s,a=s.auction,l=s.lot
    const packs=l.roundPacks??[]
    a.rivalWait=0
    a.reInspecting=false
    if(a.revealedPacks<packs.length){
      a.stage='intermission'
      const pack=packs[a.revealedPacks]
      a.revealedPacks++
      a.activePackId=pack.id
      a.roundNotice=''
      s.publicClues??=[]
      s.actions??={leanedLeft:false,leanedRight:false,usedTorch:false,reinspected:false,openedPricebook:false,inspectedClues:{},hostShownClues:[]}
      for(const cid of pack.clueIds){
        if(!s.publicClues.includes(cid))s.publicClues.push(cid)
        if(!s.actions.hostShownClues.includes(cid))s.actions.hostShownClues.push(cid)
      }
      a.messages.push({
        round:a.round,
        packId:pack.id,
        title:pack.title,
        hostIntro:pack.hostIntro,
        clueIds:pack.clueIds.slice(),
        focusPileId:pack.focusPileId??null,
        focusClueId:pack.focusClueId??null
      })
      a.hostLine=pack.hostIntro
      a.speaker=null
      a.line=''
      const reactions=updateRivalsForPack(l.styles,l,a.revealedPacks)
      a.seatStates={...(a.seatStates??{}),...reactions}
      this.notify('intermission',{round:a.round,revealedPacks:a.revealedPacks,packId:pack.id})
      return true
    }
    // Message pool exhausted: do NOT re-show old cards or invent new evidence.
    // Give a brief progress notice and advance directly to the next round.
    a.activePackId=null
    const alive=activeSeats(s)
    if(alive.length<=1)return this.hammer()
    a.round++
    a.stage='bidding'
    a.acted=a.leader!=='none'?[a.leader]:[]
    const startAfter=a.leader!=='none'?a.seats.indexOf(a.leader):-1
    for(let step=1;step<=a.seats.length;step++){
      const idx=(startAfter+step)%a.seats.length
      const candidate=a.seats[idx]
      if(alive.includes(candidate)&&candidate!==a.leader){
        a.turnIndex=idx
        a.rivalWait=candidate==='you'?0:0.42
        break
      }
    }
    a.roundNotice=`第 ${a.round} 轮 · 无新证据，目前 ${money(a.price)}，继续叫价`
    a.hostLine=pickHostLine('intermissionEmpty',{price:money(a.price)},random(l.seed+'/empty/'+a.round))
    a.speaker=null
    a.line=''
    this.notify('round',a.round)
    return true
  }
  continueAuction(){
    const s=this.s,a=s.auction
    if(s.phase!=='auction'||!a||a.stage!=='intermission')return false
    a.reInspecting=false
    a.activePackId=null
    const alive=activeSeats(s)
    if(alive.length<=1)return this.hammer()
    a.round++
    a.stage='bidding'
    a.roundNotice=''
    a.acted=a.leader!=='none'?[a.leader]:[]
    // Next round starts at seat after current leader
    const startAfter=a.leader!=='none'?a.seats.indexOf(a.leader):-1
    for(let step=1;step<=a.seats.length;step++){
      const idx=(startAfter+step)%a.seats.length
      const candidate=a.seats[idx]
      if(alive.includes(candidate)&&candidate!==a.leader){
        a.turnIndex=idx
        a.rivalWait=candidate==='you'?0:0.4
        break
      }
    }
    this.notify('round',a.round)
    return true
  }
  bid(amount=null){
    const s=this.s,a=s.auction,l=s.lot
    const min=minValidBid(s)
    const offer=amount===null?min:amount
    if(!canBid(s,offer))return false
    const prevPrice=a.leader==='none'?l.reserve:a.price
    const rawSteps=Math.round((offer-prevPrice)/l.step)
    const steps=a.leader==='none'?(offer>l.reserve?rawSteps:0):Math.max(1,rawSteps)
    const jump=offer>min
    this._recordBid('you',offer,jump,'',steps)
    this._advanceAfterAction()
    return true
  }
  pass(){
    if(!canPass(this.s))return false
    this._recordPass('you','')
    this._advanceAfterAction()
    return true
  }
  stepRivalTurn(){
    const s=this.s,a=s.auction,l=s.lot
    if(s.phase!=='auction'||!a||a.stage!=='bidding')return false
    const seat=currentTurnSeat(s)
    if(!seat||seat==='you')return false
    const rival=l.styles[seat]
    const used=a.log.map(b=>b.line).filter(Boolean)
    const decision=decideRivalTurn(rival,a,l,used)
    if(decision.action==='bid'){
      a.seatStates={...(a.seatStates??{}),[seat]:decision.mood||'win'}
      this._recordBid(seat,decision.price,decision.jump,decision.line,decision.jump?2:1)
    }else{
      a.seatStates={...(a.seatStates??{}),[seat]:'out'}
      this._recordPass(seat,decision.line)
    }
    this._advanceAfterAction()
    return true
  }
  fastForwardAuction(){
    const s=this.s,a=s.auction
    if(s.phase!=='auction'||!a||!a.passed.includes('you'))return false
    let guard=0
    while(s.phase==='auction'&&guard++<200){
      if(a.stage==='intermission')this.continueAuction()
      else if(currentTurnSeat(s)==='you')this._advanceAfterAction()
      else this.stepRivalTurn()
    }
    return s.phase!=='auction'
  }
  hammer(){
    const s=this.s,a=s.auction,l=s.lot
    if(s.phase!=='auction')return false
    const sold=a.leader!=='none'
    if(sold&&a.leader==='you')s.cash-=a.price
    if(!sold)a.price=0
    a.hostLine=sold
      ?pickHostLine('hammerSold',{price:money(a.price),name:a.leader==='you'?'你':l.styles[a.leader].name},random(l.seed+'/hammer'))
      :pickHostLine('hammerUnsold',{},random(l.seed+'/hammer'))
    a.speaker=null
    a.line=''
    this.change('hammer')
    return true
  }
  startUnpack(){
    const s=this.s
    if(s.phase!=='hammer')return false
    s.unpackIndex=1
    s.breakevenFlashed=false
    const info=countedUnpack(s)
    if(info.crossed)s.breakevenFlashed=true
    this.change('unpack')
    return true
  }
  revealNextPile(){
    const s=this.s
    if(s.phase!=='unpack')return false
    const totalPiles=s.lot.piles.length
    if(s.unpackIndex<totalPiles){
      const wasCrossed=s.breakevenFlashed
      s.unpackIndex++
      const info=countedUnpack(s)
      if(!wasCrossed&&info.crossed){
        s.breakevenFlashed=true
        this.notify('breakeven',info.breakeven)
      }
      this.notify('unpack-pile',info.current)
      return true
    }
    return this.settle()
  }
  revealAllPiles(){
    const s=this.s
    if(s.phase!=='unpack')return false
    s.unpackIndex=s.lot.piles.length
    return this.settle()
  }
  settle(){
    const s=this.s
    if(s.phase!=='unpack')return false
    const row=receipt(s)
    s.history.push(row)
    s.cash=row.cash
    if(row.winner!=='you'&&row.winner!=='none'){
      const roleId=s.lot.styles[row.winner]?.role
      if(roleId&&s.bank)s.bank[roleId]=(s.bank[roleId]??0)+row.margin
    }
    addRecord(s,row,this.data)
    this.change('settled')
    return true
  }
  next(){
    const s=this.s
    if(s.phase!=='settled')return false
    if(s.history.length>=rounds(s)){
      this.change('complete')
      return true
    }
    this.s=this.data.active=prepareLot(s,buildSessionLot(s,this.data.recent))
    this.change('manifest')
    return true
  }
  nextScene(){
    const s=this.s
    if(s.phase==='opening')return this.startInspect()
    if(s.phase==='hammer')return this.startUnpack()
    if(s.phase==='auction'&&s.auction?.passed.includes('you'))return this.fastForwardAuction()
    return false
  }
  tick(dt){
    if(!Number.isFinite(dt)||dt<=0)return
    const s=this.s
    s.elapsed+=dt
    if(s.phase==='opening'&&s.elapsed>=1.2){
      this.startInspect()
    }else if(s.phase==='hammer'&&s.elapsed>=1.1){
      this.startUnpack()
    }else if(s.phase==='auction'&&s.auction?.stage==='bidding'&&!s.auction?.reInspecting){
      const seat=currentTurnSeat(s)
      if(seat&&seat!=='you'){
        s.auction.rivalWait=Math.max(0,(s.auction.rivalWait??0)-dt)
        if(s.auction.rivalWait<=0)this.stepRivalTurn()
      }
    }
  }
}
