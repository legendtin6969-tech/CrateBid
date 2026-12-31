// Browser career acceptance from an empty isolated profile. Before settlement,
// decisions use the rendered notebook, visible bid actions and prior receipts.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {VENUES,VENUE_KEYS} from '../src/game/catalog.js'
import {CARGO_REVISION} from '../src/game/cargo.js'
import {MILESTONES} from '../src/game/milestones.js'
import {readNotebook,offerLimit} from './role-balance.mjs'
import {browserForTest,engine,session,summary,sha,json} from './playthrough.mjs'

const output=resolve(process.env.SCREENSHOTS??'.test-output/current/career')
const profileRole='trader'
const viewport={width:414,height:896}
// The deterministic cross-market audit trace supplies these earning routes.
// The fresh browser plays each accepted challenge without writing preset progress.
const routes={
  warehouse:'YARDXUM847RGCG',
  regional:'HUBSLQGP7HBB00I',
  harbor:'PORTL29SV66P00B',
  gallery:'ARTSDMC64EDX002',
  vault:'GOLD4ZNS8B2S00V'
}
const report={engine,viewport,input:'touch',codeSource:'docs/balance/shipments.json / continuous.trace',
  sha256:await sha(),stages:[],milestones:[],reloads:[],maps:[],errors:[]}
const evidenceDir=resolve(output,report.sha256.slice(0,12))
const browser=await browserForTest()
const ui=await session(browser,evidenceDir,viewport.width,viewport.height)
const persist=()=>json(resolve(output,'report.json'),report)
report.screenshots=report.sha256.slice(0,12)
const amount=text=>Number(text.match(/\$([\d,]+)/)?.[1].replaceAll(',',''))
const earned=d=>({milestones:d.milestones,rep:d.rep,stats:d.stats,credited:d.credited,tables:d.tables})
const latest=d=>d.active.history.at(-1)

async function map(rep,tag){
  await ui.tap('venues')
  const sites={}
  for(const key of VENUE_KEYS){
    const open=await ui.button('site-'+key).isEnabled()
    assert.equal(open,rep>=VENUES[key].rep,key+' map unlock')
    sites[key]=open
  }
  assert.match(await ui.l('.sheet-venues .career-track').innerText(),new RegExp('声望 '+rep+'\\b'))
  report.maps.push({tag,rep,sites})
  await ui.snap(tag)
}

async function notebook(venue,cash){
  const [source,declared,range]=(await ui.l('.case-ticket b').innerText()).split(' · ')
  const port=(await ui.l('.case-ticket small').innerText()).split(' → ')[0]
  const displayed=await ui.l('.note-fact').evaluateAll(nodes=>Object.fromEntries(nodes.map(e=>[e.dataset.do.slice(5),e.querySelector('span').textContent])))
  const facts={}
  for(const [key,text] of Object.entries(displayed)){
    if(key==='0'){
      const separator=text.indexOf(' · ')
      facts[key]={title:text.slice(0,separator),short:text.slice(separator+3),text}
    }else facts[key]={short:text.split('。')[0],text}
  }
  const visible={venue,level:VENUES[venue].level,cash,manifest:{source,declared,range,port},facts}
  return {visible,guess:readNotebook(visible)}
}

async function confirmPersistence(before,tag){
  const hash=await sha()
  assert.equal(hash,report.sha256,'release changed before browser reload')
  await ui.reload()
  if(await ui.phase()==='title')await ui.tap('continue')
  await ui.until('settled')
  const after=await ui.profile()
  assert.deepEqual(earned(after),earned(before),'reload changed awarded progress')
  assert.deepEqual(latest(after),latest(before),'reload changed settled invoice')
  assert.equal(await ui.l('.award').count(),0,'reloaded milestone was presented again')
  report.reloads.push({tag,sha256:hash,rep:after.rep,milestones:Object.keys(after.milestones).length,
    sameLedger:true,awardRepeated:false})
  await ui.snap(tag)
}

async function play(venue,seed,before){
  const config=VENUES[venue]
  let cash=config.funds,rep=before.rep,profit=before.stats.profit
  const stage={venue,seed,repBefore:rep,goal:config.goal,startingCash:cash,lots:[]}
  report.stages.push(stage)
  if(await ui.phase()==='complete'){await ui.tap('home');await ui.until('title')}
  await ui.start(seed,profileRole)
  assert.equal(amount(await ui.l('.docket-context').innerText()),config.goal)
  await ui.snap(venue+'-arrival')
  for(let index=0;index<config.rounds;index++){
    const tag=venue+'-'+(index+1)
    await ui.open()
    const inspection=await ui.inspect()
    const {visible,guess}=await notebook(venue,cash)
    assert.equal(Object.keys(visible.facts).length,venue==='warehouse'||venue==='regional'?5:6)
    const reason='按所见局部、两份运单和运仓修售成本估计'
    const limit=offerLimit('careful',visible,guess)
    await ui.note({estimate:guess.approximateNet,reason,pairs:[[0,'waybill'],['waybill','transfer']]})
    const auction=await ui.compete(limit)
    const {row}=await ui.unpack()
    const d=await ui.profile()
    assert.equal(d.active.cargoVersion,CARGO_REVISION)
    assert.equal(d.active.seed,seed)
    assert.equal(d.active.role,profileRole)
    assert.equal(d.active.history.length,index+1)
    assert.equal(row.estimate,guess.approximateNet)
    assert.equal(row.note,reason)
    assert.deepEqual(row.links,[[0,'waybill'],['waybill','transfer']])
    assert.equal(row.found.length,Object.keys(visible.facts).length-2)
    assert.deepEqual(row.documents,['waybill','transfer'])
    assert.ok(row.bids.filter(b=>b.seat==='you').every(b=>b.price<=limit))
    assert.equal(row.cash,cash+row.profit)
    assert.equal(d.stats.profit,profit+row.profit)
    const qualified=row.winner==='you'&&row.profit>0
    const goal=index===config.rounds-1&&row.cash>=config.goal
    assert.equal(row.rep,Number(qualified)*4+Number(row.prudent)*2+Number(goal)*2)
    assert.equal(d.rep,rep+row.rep)
    assert.match(await ui.l('.result-head').innerText(),new RegExp('声望 \\+'+row.rep+'\\b'))
    assert.equal(Number(await ui.l('#gain').getAttribute('data-units')),row.margin)
    assert.equal(amount(await ui.l('.result-panel .funds').innerText()),row.cash)
    cash=row.cash;rep=d.rep;profit=d.stats.profit
    stage.lots.push({...summary(row),limit,elapsedMs:inspection.elapsedMs,observations:inspection.coords,publicFacts:inspection.facts,publicManifest:visible.manifest,prices:auction.prices,
      speeches:auction.speech,repAfter:rep})
    if(row.milestones.length||row.unlocks.length){
      const award=await ui.l('.award').innerText({timeout:1800})
      const lead=row.unlocks.length?'解锁 '+row.unlocks.map(v=>VENUES[v].name).join(' · '):'新称号 · '+MILESTONES[row.milestones[0]][1]
      assert.ok(award.includes(lead),award)
      report.milestones.push({tag,award,unlocks:row.unlocks,ids:row.milestones})
      await ui.snap(tag+'-award')
      if(!report.reloads.length&&row.unlocks.includes('regional'))await confirmPersistence(d,'regional-unlock-reloaded')
    }
    await persist()
    console.log(seed,index+1,row.winner,'净利',row.profit,'声望',rep)
    await ui.tap('next')
    await ui.until(index+1===config.rounds?'complete':'manifest')
  }
  const after=await ui.profile()
  assert.equal(after.trips,before.trips+1)
  assert.equal(after.records[venue],cash)
  assert.equal(after.stats.profit,profit)
  stage.cash=cash
  stage.profit=cash-config.funds
  stage.repAfter=rep
  stage.goalMet=cash>=config.goal
  stage.completed=true
  await ui.snap(venue+'-complete')
  await map(rep,venue+'-map')
  await ui.tap('resume')
  return after
}

try{
  await persist()
  await ui.load()
  await ui.until('title')
  const fresh=await ui.profile()
  assert.equal(fresh.rep,0)
  assert.equal(fresh.trips,0)
  assert.deepEqual(fresh.milestones,{})
  assert.deepEqual(fresh.credited,[])
  assert.equal(fresh.active,null)
  report.fresh=true
  await ui.tap('timeline')
  await ui.l('.sheet-timeline').waitFor()
  await map(0,'fresh-map')
  await ui.tap('resume')
  await ui.tap('preferences')
  await ui.tap('speed')
  await ui.tap('quality-low')
  await ui.tap('resume')
  report.settings={speed:2,quality:'low'}
  let d=fresh
  for(const [venue,seed] of Object.entries(routes)){
    assert.ok(d.rep>=VENUES[venue].rep, 'challenge venue not earned: '+venue)
    d=await play(venue,seed,d)
  }
  for(const id of ['explore','buy','profit','connect','ascend'])assert.ok(d.milestones[id],id)
  assert.ok(report.reloads.length)
  assert.ok(report.stages.some(s=>s.lots.some(r=>r.profit>0)),'no profitable receipt')
  assert.ok(report.stages.some(s=>s.lots.some(r=>r.prudent)),'no avoided loss')
  await map(d.rep,'return-map')
  await ui.tap('site-warehouse')
  await ui.role(profileRole)
  const returned=await ui.profile()
  assert.equal(returned.active.venue,'warehouse')
  assert.equal(returned.active.cash,VENUES.warehouse.funds)
  assert.deepEqual(earned(returned),earned(d),'returning to the local market changed career')
  await ui.snap('return-warehouse')
  report.returnToWarehouse={rep:returned.rep,cash:returned.active.cash,venue:returned.active.venue,careerPreserved:true}
  report.endSha256=await sha()
  assert.equal(report.endSha256,report.sha256,'release changed during acceptance')
  await ui.finish()
  report.passed=true
}catch(error){
  report.errors.push(error.stack)
  console.error(error.stack)
  await ui.snap('error').catch(()=>{})
  process.exitCode=1
}finally{
  report.errors.push(...ui.errors)
  report.external=ui.external
  await persist()
  await browser.close()
}
