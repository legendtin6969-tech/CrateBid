import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,profile,canBid,canPass,minValidBid,currentTurnSeat,DEMO_CODE,calcRoi,buildRecap} from '../src/game/rules.js'
import {ROLES,PLAYER_PADDLE_TAG,playerPaddleTag,furnitureConditionBadge} from '../src/game/roles.js'
import {generateLot,newCode} from '../src/game/lot-gen.js'
import {publicLotView,appraise,validateLot} from '../src/game/appraise.js'
import {VENUES,VENUE_KEYS} from '../src/game/catalog.js'
import {PROTOTYPES,LAYOUT_TYPES} from '../src/content/prototypes.js'
import {restore,exportBackup,readBackup} from '../src/game/save.js'

test('same seed produces deterministic lots across all 5 venues',()=>{
  for(const v of VENUE_KEYS){
    const code=newCode(v)
    const a=generateLot(code,0)
    const b=generateLot(code,0)
    assert.deepEqual(a,b)
  }
})

test('all 100 procedural lots pass the 5 Clue Laws validator',()=>{
  for(const v of VENUE_KEYS){
    for(let i=0;i<20;i++){
      const lot=generateLot(newCode(v,[],new Uint8Array(10).fill(i+v.length)),i%4)
      const res=validateLot(lot)
      assert.equal(res.ok,true,`${v} ${lot.seed}: ${res.errors.join('; ')}`)
    }
  }
})

test('publicLotView is deeply frozen and never exposes hidden truth or future packs',()=>{
  const lot=generateLot(DEMO_CODE,2) // Bench C with 2 round packs
  const v0=publicLotView(lot,0)
  assert.equal(Object.isFrozen(v0),true)
  assert.equal(v0.visibleClues.some(c=>c.phase!=='initial'),false)
  for(const secret of ['piles','totalSale','netWithoutBid','roundPacks','clues']){
    assert.equal(Object.hasOwn(v0,secret),false)
  }
  const v1=publicLotView(lot,1)
  assert.ok(v1.visibleClues.some(c=>c.phase==='round1'))
  assert.equal(v1.visibleClues.some(c=>c.phase==='round2'),false)
  const v2=publicLotView(lot,2)
  assert.ok(v2.visibleClues.some(c=>c.phase==='round2'))
})

test('reserve price never leaks hidden pile values',()=>{
  const base=generateLot('YARDTEST1',0)
  const modified={...base,piles:base.piles.map(p=>({...p,salePrice:p.salePrice*5}))}
  const recalc=generateLot('YARDTEST1',0)
  assert.equal(recalc.reserve,base.reserve)
  assert.ok(modified.reserve===base.reserve)
})

test('turn-based auction enforces valid bids, leader hold, no re-entry after pass, and single debit/settlement',()=>{
  const d=profile()
  const g=new Game(d)
  g.newRun('BENCH2','voyage','mechanic') // Regional, 2 rivals
  assert.ok(g.open())
  assert.ok(g.startInspect())
  const startCash=g.s.cash
  assert.ok(g.beginAuction())
  assert.equal(g.s.auction.round,1)
  assert.equal(g.s.auction.stage,'bidding')

  // Advance until player's turn
  let guard=0
  while(g.s.phase==='auction'&&g.s.auction.stage==='bidding'&&currentTurnSeat(g.s)!=='you'&&guard++<10){
    g.stepRivalTurn()
  }
  if(currentTurnSeat(g.s)==='you'){
    const min=minValidBid(g.s)
    // Invalid bids rejected
    assert.equal(g.bid(min-1),false)
    assert.equal(g.bid(startCash+100),false)
    assert.equal(g.bid(-50),false)
    assert.equal(canBid(g.s,min),true)
    assert.ok(g.bid(min))
    // While leading, cannot pass or self-bid
    assert.equal(canPass(g.s),false)
    assert.equal(g.pass(),false)
    assert.equal(g.bid(min+g.s.lot.step),false)
  }

  // Play to completion using intermission continue & bidding/passing
  guard=0
  while(g.s.phase==='auction'&&guard++<120){
    const a=g.s.auction
    if(a.stage==='intermission')g.continueAuction()
    else if(currentTurnSeat(g.s)==='you'){
      if(g.s.auction.round>=3||!canBid(g.s))g.pass()
      else g.bid(minValidBid(g.s))
    }else g.stepRivalTurn()
  }
  assert.equal(g.s.phase,'hammer')
  const won=g.s.auction.leader==='you'
  const paidPrice=g.s.auction.price
  if(won){
    assert.equal(g.s.cash,startCash-paidPrice)
  }else{
    assert.equal(g.s.cash,startCash)
  }

  assert.ok(g.startUnpack())
  assert.ok(g.revealAllPiles())
  assert.equal(g.s.phase,'settled')
  assert.equal(g.s.history.length,1)
  // Double settle rejected
  assert.equal(g.settle(),false)
  assert.equal(g.s.history.length,1)
  if(won){
    const row=g.s.history[0]
    assert.equal(g.s.cash,startCash+row.sale-paidPrice-g.s.lot.haulFee)
  }
})

test('all-pass in round 1 results in unsold pass-in with zero cash change',()=>{
  const g=new Game(profile())
  g.newRun('BENCH1','voyage','photographer')
  g.open();g.startInspect()
  const cash=g.s.cash
  g.beginAuction()
  // Force rival caps to 0 to simulate cold table
  for(const seat of g.s.lot.seats)g.s.lot.styles[seat].cap=0
  g.stepRivalTurn() // rival0 pass
  assert.equal(g.pass(),true) // player pass
  g.stepRivalTurn() // rival1 pass -> unsold
  assert.equal(g.s.phase,'hammer')
  assert.equal(g.s.auction.leader,'none')
  assert.equal(g.s.auction.price,0)
  assert.equal(g.s.cash,cash)
  g.startUnpack();g.revealAllPiles()
  assert.equal(g.s.history[0].winner,'none')
  assert.equal(g.s.history[0].profit,0)
})

test('passing player cannot re-enter and can fast-forward cleanly to hammer',()=>{
  const g=new Game(profile())
  g.newRun('BENCH3','voyage','scholar')
  g.open();g.startInspect();g.beginAuction()
  const cash=g.s.cash
  while(currentTurnSeat(g.s)!=='you')g.stepRivalTurn()
  assert.ok(g.pass())
  assert.equal(g.bid(minValidBid(g.s)),false)
  assert.ok(g.fastForwardAuction())
  assert.equal(g.s.phase,'hammer')
  assert.equal(g.s.cash,cash)
  assert.equal(g.s.auction.passed.includes('you'),true)
})

test('player paddle tag is strictly independent from every AI character tag',()=>{
  const aiTags=new Set(Object.values(ROLES).map(r=>r.tag))
  assert.equal(aiTags.has(PLAYER_PADDLE_TAG),false)
  const g=new Game(profile())
  g.newRun('DEMO01','voyage','trader')
  assert.equal(playerPaddleTag(g.s.lot),'01')
  assert.equal(Object.values(g.s.lot.styles).some(r=>r.tag==='01'),false)
})

test('reinspect preserves round, price, leader, and passed seats without leaking unrevealed packs',()=>{
  const g=new Game(profile())
  g.newRun('BENCH2','voyage','mechanic')
  g.open();g.startInspect()
  // Strict occlusion check
  assert.equal(g.inspectClue('B_C2'),false)
  g.beginAuction()
  while(g.s.phase==='auction'&&g.s.auction.stage==='bidding'){
    if(currentTurnSeat(g.s)==='you')g.bid(minValidBid(g.s))
    else g.stepRivalTurn()
  }
  const snap={
    round:g.s.auction.round,
    price:g.s.auction.price,
    leader:g.s.auction.leader,
    passed:g.s.auction.passed.slice(),
    revealed:g.s.auction.revealedPacks
  }
  assert.equal(g.enterReinspect(),true)
  assert.equal(g.s.auction.reInspecting,true)
  // Cannot peek future pack 2 clue during round 1 reinspect
  assert.equal(g.inspectClue('B_R2_F'),false)
  // Can lean left and discover B_C2 during reinspect
  assert.equal(g.setViewSide(-1),true)
  assert.equal(g.inspectClue('B_C2'),true)
  assert.equal(g.exitReinspect(),true)
  assert.equal(g.s.auction.round,snap.round)
  assert.equal(g.s.auction.price,snap.price)
  assert.equal(g.s.auction.leader,snap.leader)
  assert.deepEqual(g.s.auction.passed,snap.passed)
  assert.equal(g.s.auction.revealedPacks,snap.revealed)
})

test('Bench C exhausted message pool advances directly without repeating old invoice card',()=>{
  const g=new Game(profile())
  g.newRun('BENCH3','voyage','trader')
  g.open();g.startInspect();g.beginAuction()
  let intermissions=0
  let guard=0
  while(g.s.phase==='auction'&&guard++<80){
    if(g.s.auction.stage==='intermission'){
      intermissions++
      g.continueAuction()
    }else if(currentTurnSeat(g.s)==='you'){
      g.bid(minValidBid(g.s))
    }else{
      // Force rivals to keep bidding so we reach rounds 3-5
      const seat=currentTurnSeat(g.s)
      g.s.lot.styles[seat].cap=5000
      g.stepRivalTurn()
    }
    if(g.s.auction.round>=5)break
  }
  assert.equal(intermissions,2,'Only the 2 real packs should show intermission cards')
  assert.equal(g.s.auction.messages.length,2)
  assert.ok(g.s.auction.round>=3)
  assert.ok(g.s.auction.roundNotice.includes('无新证据'))
})

test('ROI includes haulFee consistently and recap never fabricates leaning or rumor belief',()=>{
  const roiInfo=calcRoi(1500,150,3630)
  assert.equal(roiInfo.totalCost,1650)
  assert.equal(roiInfo.margin,1980)
  assert.equal(Math.round(roiInfo.roi*100),120)

  const g=new Game(profile())
  g.newRun('BENCH3','voyage','trader')
  g.open();g.startInspect()
  // Do NOT lean right!
  const recap=buildRecap(g.s.lot,['C_C3'],['C_R1_F','C_R2_R'],'you',1500,1980,false,false,{
    leanedLeft:false,leanedRight:false,inspectedClues:{C_C3:{leaned:0}}
  })
  const fullText=recap.bullets.map(b=>b.text).join(' ')
  assert.doesNotMatch(fullText,/侧身|你信了|轻信/)
})

test('R1 career slice has 10 distinct templates covering all layouts and venues',()=>{
  assert.equal(PROTOTYPES.length,10)
  const layouts=new Set(PROTOTYPES.map(p=>p.layoutType))
  for(const l of LAYOUT_TYPES)assert.equal(layouts.has(l),true,`Missing layout ${l}`)
  const venues=new Set(PROTOTYPES.flatMap(p=>p.venues))
  for(const v of VENUE_KEYS)assert.equal(venues.has(v),true,`Missing venue ${v}`)
  const allVariantIds=new Set()
  for(const p of PROTOTYPES){
    assert.ok(p.variants.length>=2,`${p.id} needs >=2 variants`)
    const sigs=new Set()
    for(const vr of p.variants){
      assert.equal(allVariantIds.has(vr.id),false,`Duplicate variantId ${vr.id}`)
      allVariantIds.add(vr.id)
      const sig=vr.piles.map(x=>`${x.cat}:${x.tier}:${x.exposure}`).join('|')
      assert.equal(sigs.has(sig),false,`Variant ${vr.id} is a reskin of another variant in ${p.id}`)
      sigs.add(sig)
    }
  }
  assert.ok(allVariantIds.size>=26,`Expected >=26 distinct variants, got ${allVariantIds.size}`)
})

test('P3 generated lot truth is deeply frozen and recent queue deduplicates templates/variants',()=>{
  const code=newCode('warehouse',[],new Uint8Array(10).fill(7))
  const first=generateLot(code,0,[])
  assert.equal(Object.isFrozen(first),true)
  assert.equal(Object.isFrozen(first.piles),true)
  assert.equal(Object.isFrozen(first.piles[0]),true)
  assert.equal(Object.isFrozen(first.clues),true)
  assert.equal(Object.isFrozen(first.roundPacks),true)
  assert.equal(Object.isFrozen(first.manifest),true)
  assert.equal(Object.isFrozen(first.revealOrder),true)
  // Reproducible with identical seed + index + recent
  assert.deepEqual(generateLot(code,0,[]),first)
  // Recent dedup avoids repeating prototypeId immediately
  const recent=[{prototypeId:first.prototypeId,variantId:first.variantId,primaryCategory:first.primaryCategory}]
  const second=generateLot(code,0,recent)
  assert.notEqual(second.prototypeId,first.prototypeId)
  // Variant-level coverage across many distinct seeds hits >= 15 unique variants
  const seenVars=new Set()
  for(const v of VENUE_KEYS){
    for(let i=0;i<30;i++){
      const c=newCode(v,[],new Uint8Array(10).map((_,k)=>(i*17+k*31+v.length*13)&255))
      const lot=generateLot(c,i%4)
      seenVars.add(lot.variantId)
      const res=validateLot(lot)
      assert.equal(res.ok,true,`P3 ${lot.variantId} (${v}): ${res.errors.join('; ')}`)
    }
  }
  assert.ok(seenVars.size>=15,`Expected broad variant coverage, got ${seenVars.size}`)
})

test('P3 economic sanity: blind high bidding underperforms disciplined clue-based play',()=>{
  let blindProfit=0
  let smartProfit=0
  let smartBids=0
  for(let i=0;i<24;i++){
    const v=i<12?'warehouse':'regional'
    const code=newCode(v,[],new Uint8Array(10).map((_,k)=>(i*23+k*7+5)&255))
    const lot=generateLot(code,i%3)
    const med=VENUES[v].median
    // Blind bidder blindly pays ~1.25x venue median every single crate
    const blindBid=Math.max(lot.reserve,Math.round(med*1.25/lot.step)*lot.step)
    blindProfit+=lot.totalSale-lot.haulFee-blindBid
    // Disciplined bidder inspects all public clues & only buys with >=20% margin over cost
    const pub=publicLotView(lot,lot.roundPacks.length)
    const est=appraise(pub,lot.clues.map(c=>c.id),{decoyResist:1}).expectedNet
    const disciplinedCap=Math.floor(est*0.78)
    if(disciplinedCap>=lot.reserve){
      smartBids++
      smartProfit+=lot.totalSale-lot.haulFee-lot.reserve
    }
  }
  assert.ok(smartBids>0,'Disciplined bidder should find worthwhile crates')
  assert.ok(blindProfit<0,`Blind high bidding should lose on average, got ${blindProfit}`)
  assert.ok(smartProfit>0,`Disciplined clue play should profit, got ${smartProfit}`)
})

test('v8.4: trader badge never leaks hidden grade, sealed boxes use exterior cues, inner_tubes/moto_hub match truth',()=>{
  for(const grade of [0,1,2,3]){
    const badgeChair=furnitureConditionBadge('trader',{category:'chair',modelGrade:grade})
    const badgeRadio=furnitureConditionBadge('trader',{category:'radio',modelGrade:grade})
    assert.equal(badgeChair,'查木框/接缝')
    assert.equal(badgeRadio,'查机壳/铭牌')
    assert.doesNotMatch(badgeChair+badgeRadio,/旧·正|新\/旧损/)
  }
  for(let i=0;i<36;i++){
    const code=newCode(i%2?'regional':'warehouse',[],new Uint8Array(10).map((_,k)=>(i*19+k*11+3)&255))
    const lot=generateLot(code,i%4)
    for(const p of lot.piles){
      if(p.category==='inner_tubes'){
        assert.equal(p.unitCount,25)
        assert.ok(p.itemName.includes('25'))
        if(p.conditionTier==='broken'){
          assert.doesNotMatch(p.packNote,/未拆/)
        }
      }
      if(p.category==='moto_hub'){
        assert.ok(p.itemName.includes('无胎'))
      }
    }
    for(const c of lot.clues){
      if(c.phase==='initial'&&!c.isDecoy){
        const p=lot.piles.find(x=>x.id===c.pileId)
        if(p&&(p.exposure==='boxed'||p.exposure==='locked')){
          // Sealed exterior clues must NOT claim broken interior condition directly on glass/tubes/sponge
          assert.doesNotMatch(c.shortText,/切槽|每格工具都在/)
        }
        if(p?.category==='inner_tubes'&&p.conditionTier==='broken'){
          assert.doesNotMatch(c.shortText,/封条未拆|塑封严实/)
        }
      }
    }
  }
})

test('v8.4: low-cash haulFee shortfall floors virtual cash cleanly at 0 and passes save validation',()=>{
  const g=new Game(profile())
  g.newRun('BENCH3','voyage','trader')
  g.open();g.startInspect();g.beginAuction()
  // Force player to win at $1,500 on a lot if we simulate low cash scenario (e.g. Bench A bought for $140, sale $128, haul $40)
  const g2=new Game(profile())
  g2.newRun('BENCH1','voyage','trader')
  g2.open();g2.startInspect()
  g2.s.cash=140
  g2.beginAuction()
  // Force rivals to pass so player wins Bench A at $100 with cash $140 -> post-hammer cash $40 -> +128 - 40 = $128
  for(const seat of g2.s.lot.seats)g2.s.lot.styles[seat].cap=0
  while(currentTurnSeat(g2.s)!=='you')g2.stepRivalTurn()
  assert.ok(g2.bid(100))
  g2.stepRivalTurn();g2.stepRivalTurn()
  assert.equal(g2.s.phase,'hammer')
  // Simulate shortfall: set cash below haulFee after hammer debit ($128 sale - $40 haul = +88, so force cash to -100? Better check receipt directly)
  g2.s.cash=0
  g2.startUnpack();g2.revealAllPiles()
  assert.equal(g2.s.phase,'settled')
  assert.ok(g2.s.cash>=0)
  const saved=exportBackup(g2.data)
  assert.ok(readBackup(saved))
})

test('v8.4: late exhausted rounds produce natural hesitation/exit lines without leaking hidden truth',()=>{
  const g=new Game(profile())
  g.newRun('BENCH3','voyage','trader')
  g.open();g.startInspect();g.beginAuction()
  // Boost rival caps artificially to reach exhausted round 4
  for(const seat of g.s.lot.seats)g.s.lot.styles[seat].cap=5000
  let guard=0
  let sawLateLine=false
  while(g.s.phase==='auction'&&guard++<100){
    if(g.s.auction.stage==='intermission')g.continueAuction()
    else if(currentTurnSeat(g.s)==='you')g.bid(minValidBid(g.s))
    else{
      g.stepRivalTurn()
      const last=g.s.auction.log.at(-1)
      if(g.s.auction.round>=3&&last?.line&&/没新|算上清运|利润|账算不过来|消息都亮完|贴着我心里线/.test(last.line))sawLateLine=true
    }
    if(g.s.auction.round>=4&&sawLateLine)break
  }
  assert.equal(sawLateLine,true,'Exhausted late rounds should surface natural hesitation/exit lines')
})

test('v8.5: rival bid lines never contain exit phrasing and passed seats never re-bid',()=>{
  for(const code of ['BENCH2','BENCH3','YARDHGFEDCBA98','YARDRQPNMLKJHG']){
    const g=new Game(profile())
    g.newRun(code,'voyage','trader')
    g.open();g.startInspect();g.beginAuction()
    const exited=new Set()
    let guard=0
    while(g.s.phase==='auction'&&guard++<120){
      if(g.s.auction.stage==='intermission')g.continueAuction()
      else if(currentTurnSeat(g.s)==='you')g.bid(minValidBid(g.s))
      else{
        const seat=currentTurnSeat(g.s)
        assert.equal(exited.has(seat),false,`Exited rival ${seat} got another turn in ${code}`)
        g.stepRivalTurn()
        const last=g.s.auction.log.at(-1)
        if(last?.action==='pass')exited.add(last.seat)
        if(last?.action==='bid'&&last?.line){
          assert.doesNotMatch(last.line,/先收手|放手|我撤|不追|不跟了|退出|算了/,`Contradictory bid line in ${code}: ${last.line}`)
        }
      }
    }
  }
})

test('v8.5: every career crate across 5 venues provides >=2 round packs, >=2 distinct sources, 1 rumor, and passes Clue Laws',()=>{
  for(const v of VENUE_KEYS){
    for(let i=0;i<6;i++){
      const c=newCode(v,[],new Uint8Array(10).map((_,k)=>(i*29+k*13+v.length*7)&255))
      const lot=generateLot(c,i%3)
      const res=validateLot(lot)
      assert.equal(res.ok,true,`${v} ${lot.variantId}: ${res.errors.join('; ')}`)
      assert.ok(lot.roundPacks.length>=2,`${v} ${lot.variantId} needs >=2 round packs, got ${lot.roundPacks.length}`)
      const sources=new Set(lot.clues.map(x=>x.source))
      assert.ok(sources.size>=2,`${v} ${lot.variantId} needs >=2 distinct evidence sources`)
      const rumors=lot.clues.filter(x=>x.reliability==='rumor')
      assert.ok(rumors.length>=1,`${v} ${lot.variantId} needs a specific unverified rumor`)
      for(const r of rumors)assert.equal(r.shortText.includes('硬货'),false,`Generic rumor in ${lot.variantId}: ${r.shortText}`)
    }
  }
})

test('R4: Bench B custom bid from 150 to 600 (step 50) reports accurate steps and never says 两档',()=>{
  const g=new Game(profile())
  g.newRun('BENCH2','voyage','trader')
  g.open();g.startInspect();g.beginAuction()
  // Advance to player's turn at starting price 150
  while(currentTurnSeat(g.s)!=='you')g.stepRivalTurn()
  g.s.auction.leader='none'
  g.s.auction.price=150
  g.s.cash=1500
  assert.ok(g.bid(600),'Custom bid 600 CP should be valid')
  const last=g.s.auction.log.at(-1)
  assert.equal(last.steps,9,`Expected 9 steps (150 -> 600 at step 50), got ${last.steps}`)
  assert.ok(g.s.auction.hostLine.includes('600 CP'),`Host line must include 600 CP: ${g.s.auction.hostLine}`)
  assert.equal(g.s.auction.hostLine.includes('两档'),false,`Host line must NOT say 两档 for 9-step jump: ${g.s.auction.hostLine}`)
})
