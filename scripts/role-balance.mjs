// Node-only policy evaluation. Offer decisions receive a public notebook and
// the visible auction state. True values and opponent wallets are scored later.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Game,ask,funds,latest,rounds,target} from '../src/game/rules.js'
import {possibleEdges,observedCondition,blindEdge,partialMark,indicator} from '../src/game/observations.js'
import {evidence,fieldCondition,fieldMark,newCode,supplyFor} from '../src/game/cargo.js'
import {TYPES,VENUES,VENUE_KEYS} from '../src/game/catalog.js'
import {seats} from '../src/game/bidders.js'
import {ROLES} from '../src/game/roles.js'
import {random} from '../src/game/random.js'

export const POLICIES={
  careful:{label:'谨慎推理',method:'主动读布边、红签、附件、斜光（可用时）、过磅联及交接联，关联证据，以公开线索估计支出并留安全余量'},
  partial:{label:'不查工艺',method:'读布边、红签、附件和过磅联，保留误判风险；使用同一估值公式'},
  reserve:{label:'盲拍定额',method:'略过调查，统一上限为起拍价的 1.65 倍，同时保留至少 35% 现有资金'},
  chase:{label:'盲拍追价',method:'略过调查，始终按一档跟到可用余额'}
}

export function publicNotebook(s){
  return {...evidence(s.lot,s.found,s.documents),cash:s.cash}
}

const number=line=>line?.match(/\d+/g)?.map(Number)??[]
const date=line=>line?.match(/\d{4}-\d{2}-\d{2}/)?.[0]
const round1=n=>Math.round(n*10)/10
const ratio=(n,d)=>d?round1(n/d*100):null
const sum=(rows,field)=>rows.reduce((total,row)=>total+Number(row[field]),0)
const mean=(rows,field)=>rows.length?round1(sum(rows,field)/rows.length):null

export function seedBytes(rng){
  return Uint8Array.from({length:10},()=>Math.floor(rng()*256))
}

export function schedule(venue,minimumLots,label='stock-economy'){
  const rng=random(label+'/'+venue)
  return Array.from({length:Math.ceil(minimumLots/VENUES[venue].rounds)},()=>newCode(venue,[],seedBytes(rng)))
}

// A pre-learned lookup models being able to recognize the limited shapes in
// the notebook. Public estimates deliberately leave weight, condition, value
// bands and unknown accessories uncertain.
function possibleMain({manifest,facts,venue}){
  if(facts[0]){
    const shape=Object.keys(TYPES).find(key=>TYPES[key].clue===facts[0].title)
    if(shape)return shape
  }
  const [min,max]=number(manifest.range)
  const [,gross,tare]=number(facts.waybill?.short)
  const payload=Math.max(2,(gross&&tare?gross-tare:(min+max)*.5-30)-5)
  const grade=kind=>{
    const family=supplyFor(kind)
    return Number(family.sources.includes(manifest.source))*2+Number(family.declared.includes(manifest.declared))+
      Number(family.ports.includes(manifest.port))*.35-Math.abs(Math.log((TYPES[kind].weight+1)/payload))
  }
  const subset=VENUES[venue].pool.filter(k=>possibleEdges(facts[0]?.title).includes(k))
  return (subset.length?subset:VENUES[venue].pool.slice()).sort((a,b)=>grade(b)-grade(a))[0]
}

export function readNotebook(visible){
  const {facts,level,manifest,venue}=visible
  const kind=possibleMain(visible)
  const recognized=possibleEdges(facts[0]?.title).includes(kind)
  const [seen]=number(facts[1]?.short)
  const [record]=number(facts.transfer?.short??facts.waybill?.short)
  const comparison=seen===undefined||record===undefined?null:seen===record
  const craft=facts[3]?.short
  const makerMark=fieldMark(kind,true).replace(/假装|仿品|真品|模型/g,'')
  const craftMatch=recognized&&craft!==undefined&&craft!==partialMark?makerMark===craft:null
  const replacement=Boolean(!facts.transfer&&level>0&&comparison===false)
  const pAuthentic=craftMatch!==null?(craftMatch?.92:.085):comparison===null?.49:comparison?.73:replacement?.47:.12
  const photo=date(facts[0]?.short)
  const repair=date(facts.transfer?.short)
  const current=facts[0]?.short.includes(observedCondition(kind,facts[0]?.title,true,fieldCondition(kind,true)))
  const outside=facts[0]?.short.includes(blindEdge)
  const pIntact=outside?(facts.transfer?.text.includes(indicator)?facts.transfer.text.includes('变红')?.19:.79:.49):photo?(repair?(repair>photo?.82:.24):.45):facts[0]?(current?.89:.14):.55

  const highClaim=Boolean(facts.transfer?.text.includes('红蜡双联'))
  const insurance=Boolean(facts.waybill?.text.includes('投保附页')||facts.transfer?.text.includes('留样批次'))
  const hasInnerBox=Boolean(facts[2]?.text.includes('防震衬垫')||facts.waybill?.text.includes('内盒'))
  const premium=pAuthentic*(highClaim?.25:insurance?.15:0)
  const conditionGain=pIntact*.21
  const hall=VENUES[venue]
  const main=TYPES[kind].base*hall.scale*(.32+.39*pAuthentic+conditionGain+premium)
  const visibleParts=facts[2]?.short.split('、').reduce((total,item)=>total+(
    item.includes('限量')?155:item.includes('良好')?90:item.includes('日常')?52:25
  ),0)??45
  const unknownParts=hasInnerBox&&insurance?108:45
  const [low,high]=number(manifest.range)
  const [,gross]=number(facts.waybill?.short)
  const weight=gross??(low+high)*.5
  const expense=hall.haul+weight*(level===0?.12:.27)+17+level*5+main*(.05+.14*(1-pIntact))
  const approximateNet=Math.max(0,Math.round(main*.90+(visibleParts+unknownParts)*hall.scale*.91-expense))
  return {kind,recognized,authentic:pAuthentic>=.6,intact:pIntact>=.6,pAuthentic,pIntact,approximateNet}
}

export function offerLimit(policy,visible,guess=null){
  if(policy==='chase')return visible.cash
  if(policy==='reserve')return Math.floor(Math.min(visible.reserve*1.65,visible.cash*.65))
  const estimate=guess??readNotebook(visible)
  return Math.max(0,Math.floor(Math.min(estimate.approximateNet*.84,visible.cash*.78)))
}

function investigate(game,policy){
  assert.ok(game.open())
  game.tick(1.3)
  const s=game.s
  assert.equal(s.phase,'inspect')
  if(policy==='careful'||policy==='partial'){
    assert.ok(game.document('waybill'))
    for(const index of [0,1,2])game.tick(.90,index)
    if(policy==='careful'){
      if(publicNotebook(s).level>=2)game.tick(.90,3)
      assert.ok(game.document('transfer'))
      assert.ok(game.link(0,'waybill'))
      assert.ok(game.link('waybill','transfer'))
    }
  }
  assert.ok(game.evaluate())
  const visible=publicNotebook(s)
  const guess=policy==='careful'||policy==='partial'?readNotebook(visible):null
  if(guess)assert.ok(game.record(guess.approximateNet,''))
  return {guess,limit:offerLimit(policy,visible,guess)}
}

function bid(game,limit){
  assert.ok(game.beginAuction())
  const s=game.s
  for(let actions=0;s.phase==='auction';actions++){
    assert.ok(actions<800,'auction must terminate')
    const {leader,left,skipped}=s.auction
    if(leader==='you'){
      game.tick(Math.max(left,.001))
    }else if(!skipped&&ask(s)<=limit&&ask(s)<=s.cash){
      assert.ok(game.bid())
    }else{
      if(!skipped)assert.ok(game.pass())
      assert.ok(game.nextScene(),'engine advances remaining rival bids')
    }
  }
}

function settle(game){
  assert.equal(game.s.phase,'hammer')
  assert.ok(game.nextScene())
  assert.ok(game.nextScene())
  assert.ok(game.nextScene())
  assert.ok(game.countAll(true))
  assert.equal(game.s.phase,'settled')
}

function verifyReceipt(game,before,guess){
  const s=game.s,r=latest(s),l=r.lot
  const bought=r.winner==='you'
  const loss=bought&&r.profit<0
  const winnerSeat=seats.includes(r.winner)?r.winner:null
  const aiWinner=winnerSeat?l.styles[winnerSeat].role:null
  const sold=r.winner!=='none'
  let activePrice=l.reserve-l.step
  assert.equal(r.profit,bought?l.net-r.price:0)
  assert.equal(r.margin,sold?l.net-r.price:0)
  assert.equal(s.cash,before.cash+r.profit)
  assert.ok(!sold||r.bids.at(-1)?.price===r.price)
  const voices={}
  for(const b of r.bids){
    assert.ok([l.step,l.step*2].includes(b.price-activePrice),'shared bid increment')
    activePrice=b.price
    if(b.seat==='you'){
      assert.ok(b.price<=before.cash,'player wallet')
    }else{
      const ai=l.styles[b.seat]
      assert.ok(b.price<=ai.budget&&b.price<=before.bank[ai.role],'rival budget and wallet')
      assert.ok(b.price<=l.caps[b.seat],'rival offer exceeds its original estimate ceiling')
      if(b.line)voices[b.seat]=(voices[b.seat]??0)+1
    }
  }
  for(const [role,wallet] of Object.entries(before.bank)){
    assert.equal(s.bank[role],wallet+(aiWinner===role?r.margin:0),'only winner reinvests net result')
    assert.ok(s.bank[role]>=0)
  }
  const rivalRows=seats.map(seat=>{
    const a=l.styles[seat],role=ROLES[a.role]
    assert.equal(a.cash,before.bank[a.role])
    assert.ok(a.budget>=0&&a.budget<=a.cash)
    assert.ok(l.caps[seat]>=0&&l.caps[seat]<=a.budget)
    const expectedMinimum=Math.min(a.cash,Math.floor(a.cash*(role.budget[0]+l.level*.025)))
    const expectedMaximum=Math.min(a.cash,Math.floor(a.cash*(role.budget[1]+l.level*.025)))
    assert.ok(a.budget>=expectedMinimum&&a.budget<=expectedMaximum,'per-role budget range')
    const won=r.winner===seat
    return {role:a.role,budget:a.budget,wallet:a.cash,budgetShare:a.cash?a.budget/a.cash:0,skill:a.skill,
      seen:a.knowledge.length,authError:a.believedReal!==l.authentic,conditionError:a.intact!==(l.grade%2===1),
      falsePositive:a.believedReal&&!l.authentic,falseNegative:!a.believedReal&&l.authentic,wrongKind:a.inferred!==l.kind,
      alternate:a.premium&&!l.star,said:Boolean(a.phrase||voices[seat]),spokeInitially:Boolean(a.phrase),
      bid:r.bids.some(b=>b.seat===seat),won,loss:won&&r.margin<0,margin:won?r.margin:0}
  })
  assert.notEqual(rivalRows[0].role,rivalRows[1].role)
  return {id:l.id,kind:l.kind,grade:l.grade,tier:l.tier,fingerprint:l.fingerprint,theme:l.theme,venue:l.venue,
    price:r.price,net:r.net,profit:r.profit,cash:r.cash,winner:r.winner,bought,loss,sold,passed:r.passed,prudent:r.prudent,
    found:r.found.length,documents:r.documents.length,links:r.links.length,expense:r.expenses,goal:target(s),
    guessed:!!guess,correctKind:guess?.kind===l.kind,correctAuth:guess?.authentic===l.authentic,
    correctCondition:guess?.intact===(l.grade%2===1),rarityBought:bought&&l.star,
    aiWon:!!winnerSeat,aiLoss:!!winnerSeat&&r.margin<0,aiMargin:winnerSeat?r.margin:0,
    canOptOut:r.passed&&sold&&r.margin<0,bids:r.bids.length,rivals:rivalRows}
}

export function simulateRole(seed,role,policy,game=new Game(),auditLot=undefined){
  if(!Object.hasOwn(ROLES,role)||!Object.hasOwn(POLICIES,policy))throw new RangeError('Unknown occupation or policy')
  game.newRun(seed,'voyage',role)
  const start=funds(game.s),planned=rounds(game.s),outcomes=[]
  for(let index=0;index<planned;index++){
    const s=game.s,before={cash:s.cash,bank:{...s.bank}}
    const decision=investigate(game,policy)
    bid(game,decision.limit)
    settle(game)
    auditLot?.(latest(game.s).lot,before,game)
    outcomes.push(verifyReceipt(game,before,decision.guess))
    assert.ok(game.next())
  }
  assert.equal(game.s.phase,'complete')
  const profit=game.s.cash-start
  assert.equal(profit,sum(outcomes,'profit'))
  return {seed,role,policy,venue:game.s.venue,success:game.s.cash>=target(game.s),profit,outcomes}
}

export function totals(results){
  const crates=results.flatMap(r=>r.outcomes)
  const purchases=crates.filter(o=>o.bought)
  const ais=crates.flatMap(o=>o.rivals)
  const guesses=crates.filter(o=>o.guessed)
  const net=sum(crates,'profit'),aiWins=sum(crates,'aiWon')
  return {runs:results.length,crates:crates.length,goals:sum(results,'success'),
    profit:net,profitPerCrate:round1(net/crates.length),profitPerRun:round1(net/results.length),
    buyPct:ratio(purchases.length,crates.length),passPct:ratio(sum(crates,'passed'),crates.length),
    positiveRunPct:ratio(results.filter(r=>r.profit>0).length,results.length),
    lossOnBuyPct:ratio(sum(purchases,'loss'),purchases.length),
    priceWhenBought:mean(purchases,'price'),averageHandyFound:mean(crates,'found'),averageDocuments:mean(crates,'documents'),
    correctKindPct:ratio(sum(guesses,'correctKind'),guesses.length),correctAuthenticityPct:ratio(sum(guesses,'correctAuth'),guesses.length),
    correctConditionPct:ratio(sum(guesses,'correctCondition'),guesses.length),
    rarityBought:sum(crates,'rarityBought'),prudent:sum(crates,'prudent'),aiWins,aiLosses:sum(crates,'aiLoss'),
    unsold:crates.filter(row=>!row.sold).length,aiLossOnWinPct:ratio(sum(crates,'aiLoss'),aiWins),aiMargin:sum(crates,'aiMargin'),
    aiParticipantsWhoBid:sum(ais,'bid'),aiDecisions:ais.length,aiAuthErrors:sum(ais,'authError'),
    aiErrorPct:ratio(sum(ais,'authError'),ais.length),
    aiFalsePositives:sum(ais,'falsePositive'),aiFalseNegatives:sum(ais,'falseNegative'),
    aiConditionErrorPct:ratio(sum(ais,'conditionError'),ais.length),aiKindErrorPct:ratio(sum(ais,'wrongKind'),ais.length)}
}

function pairedAdvantage(careful,other){
  assert.deepEqual(careful.map(r=>r.seed),other.map(r=>r.seed))
  const shipmentSignature=run=>run.outcomes.map(({kind,grade,tier,fingerprint,net})=>({kind,grade,tier,fingerprint,net}))
  assert.deepEqual(careful.map(shipmentSignature),other.map(shipmentSignature),'paired auctions must receive identical shipments')
  const crateCount=careful.flatMap(row=>row.outcomes).length
  const delta=careful.map((run,i)=>run.profit-other[i].profit)
  const gap=delta.reduce((n,x)=>n+x,0)/delta.length
  const deviation=Math.sqrt(delta.reduce((n,x)=>n+(x-gap)**2,0)/Math.max(1,delta.length-1))
  const width=1.96*deviation/Math.sqrt(delta.length)
  return {seedPairs:delta.length,cratePairs:crateCount,meanPerRun:round1(gap),
    meanPerCrate:round1(gap*delta.length/crateCount),meanPerRunNormal95:[round1(gap-width),round1(gap+width)],
    aheadPct:ratio(delta.filter(x=>x>0).length,delta.length),tiedPct:ratio(delta.filter(x=>x===0).length,delta.length)}
}

function aiByOccupation(rows){
  const rivals=rows.flatMap(r=>r.outcomes.flatMap(o=>o.rivals))
  return Object.keys(ROLES).map(role=>{
    const group=rivals.filter(a=>a.role===role),wins=group.filter(a=>a.won)
    return {role,occupation:ROLES[role].profession,appearances:group.length,wins:wins.length,
      averageBudget:mean(group,'budget'),meanBudgetSharePct:group.length?round1(100*sum(group,'budgetShare')/group.length):null,
      meanSeen:mean(group,'seen'),meanSkill:group.length?Math.round(1000*sum(group,'skill')/group.length)/1000:null,
      authErrorPct:ratio(sum(group,'authError'),group.length),conditionErrorPct:ratio(sum(group,'conditionError'),group.length),
      wrongKindPct:ratio(sum(group,'wrongKind'),group.length),falsePositives:sum(group,'falsePositive'),falseNegatives:sum(group,'falseNegative'),
      bidPct:ratio(sum(group,'bid'),group.length),winsLosses:sum(wins,'loss'),lossOnWinPct:ratio(sum(wins,'loss'),wins.length)}
  })
}

export function runRoleBalance(minimumLots=600){
  if(!Number.isSafeInteger(minimumLots)||minimumLots<1||minimumLots>20000)throw new RangeError('N must be an integer from 1 to 20000')
  const keys=Object.keys(POLICIES),roles=Object.keys(ROLES)
  const summary=[],paired=[],all=Object.fromEntries(keys.map(p=>[p,[]]))
  const rivalRoles=[]
  for(const venue of VENUE_KEYS){
    const seeds=schedule(venue,minimumLots)
    const stage=Object.fromEntries(keys.map(policy=>[policy,seeds.map((seed,i)=>simulateRole(seed,roles[i%roles.length],policy))]))
    for(const policy of keys){
      summary.push({venue,policy,...totals(stage[policy])})
      all[policy].push(...stage[policy])
      if(policy!=='careful')paired.push({venue,baseline:policy,...pairedAdvantage(stage.careful,stage[policy])})
    }
    rivalRoles.push({venue,occupations:aiByOccupation(stage.careful)})
  }
  for(const policy of keys){
    summary.push({venue:'all',policy,...totals(all[policy])})
    if(policy!=='careful')paired.push({venue:'all',baseline:policy,...pairedAdvantage(all.careful,all[policy])})
  }
  return {version:3,minimumLots,policies:POLICIES,summary,paired,
    rivalRoles,rivalRolesOverall:aiByOccupation(all.careful),
    assumptions:{seedSchedule:'各场地使用固定审计熵流生成正常 newCode，不查收或筛选结果；各策略用同种子和同职业配对。',
      publicFields:'仅读取已录入的 evidence 公开货单及线索、现金、当前叫价和领先者；线索字典视为提前学过的图鉴知识。',
      scoring:'拍后读取实际货品、AI 钱包、估计和误判，仅作核算。弃拍率含出过价后退出；流拍与 AI 胜出分开。',
      statistics:'95% 区间是以整场为单位、种子配对的正态近似。全阶段汇总按实跑场数合并，各阶段单列。',
      timing:'直接调用规则接口，按预设操作合成时钟。发现率由该脚本的操作决定，没有采集真玩家调查耗时。'}}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const report=runRoleBalance(Number(process.env.N??600))
  const output=process.env.REPORT??'docs/balance/roles.json'
  await mkdir(dirname(output),{recursive:true})
  await writeFile(output,JSON.stringify(report,null,2)+'\n')
  console.table(report.summary.map(r=>({场地:VENUES[r.venue]?.nickname??'合计',策略:POLICIES[r.policy].label,柜数:r.crates,
    柜均净利:r.profitPerCrate,买下率:r.buyPct,弃拍率:r.passPct,AI买下亏损率:r.aiLossOnWinPct})))
}
