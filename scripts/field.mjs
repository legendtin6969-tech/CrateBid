// Isolated release play. --live accepts explicit touch coordinates, max bid
// and a private note from stdin. Only a settled invoice is read from storage.
// --replay uses those decisions in a fresh context. --phone is a separate
// automated compact viewport regression using new random market runs.
import {createInterface} from 'node:readline'
import {resolve} from 'node:path'
import {readFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {browserForTest,session,json,summary,sha,engine} from './playthrough.mjs'
import {readNotebook,offerLimit} from './role-balance.mjs'
import {VENUES} from '../src/game/catalog.js'

const mode=process.argv[2]??'--live'
assert.ok(['--live','--phone','--replay'].includes(mode))
const live=mode==='--live',compact=mode==='--phone'
const route=resolve(process.env.PLAY_ROUTE??'docs/play/v6-live/play.json')
const book=mode==='--replay'?JSON.parse(await readFile(route,'utf8')):null
const name=live?'live':compact?'phone':'replay'
const dir=resolve(process.env.PLAY_OUT??'.test-output/current/'+name+'-'+engine)
await mkdir(dir,{recursive:true})
const [width,height]=(process.env.VIEWPORT??(compact?'320x568':book?.screen??'390x844')).split('x').map(Number)
const output={engine,screen:width+'x'+height,sha256:await sha(),mode,results:[],errors:[]}
const browser=await browserForTest(),h=await session(browser,dir,width,height)
const {p,tap,wait,l,phase,snap,until}=h
const line=async selector=>(await l(selector).innerText()).replace(/\n+/g,' / ')
const price=t=>Number(t.match(/\$([0-9,]+)/)?.[1]?.replaceAll(',',''))
let count=0,venue,role,step,openedAt,seenAt,elapsed,exterior
const actions=[]
const tag=()=>String(count).padStart(2,'0')
const shot=(name,delay=0)=>snap(tag()+'-'+name,delay)
const persist=async()=>json(resolve(dir,'play.json'),output)
async function start(key,actor,code){
  if(await phase()==='complete'){
    if(code){await tap('home');await until('title')}
    else{await tap('venues');await tap('site-'+key);await h.role(actor)}
  }
  if(await phase()==='title')await h.start(code,actor)
  await until('manifest')
  venue=key;role=actor
}
async function open(){
  await until('manifest')
  count++;actions.length=0
  await shot('manifest',220)
  exterior=await line('.docket')
  await h.open()
  openedAt=Date.now();elapsed=null;seenAt=null
  await shot('outside',155)
}
async function survey(command){
  const [action,a,b]=command.split(' ')
  if(action==='point'){
    seenAt??=Date.now()
    await h.point(Number(a),Number(b));await wait(865)
  }else if(action==='look'){
    await tap('lean-'+a);await wait(805)
  }else if(action==='docs'){
    await tap('docket')
    await tap('read-waybill')
    if(b!=='quiet')await shot('waybill',200)
    if(a!=='one'){
      await tap('read-transfer')
      if(b!=='quiet')await shot('transfer',205)
    }
    await tap('resume')
  }else if(action==='notes'){
    if(await phase()==='inspect')await tap('evaluate')
    await until('evaluate')
    elapsed=Date.now()-openedAt
    await shot('notes',200)
  }else throw Error('unknown observation '+command)
  actions.push(command)
}
async function prepareBid({estimate=null,reason='',pairs=[]},expected=null){
  assert.equal(await phase(),'evaluate')
  const facts=await l('.note-fact').allTextContents(),ticket=await line('.case-ticket')
  await h.note({estimate,reason,pairs})
  if(count===1||count===6||count===9||count===12){
    await tap('tables')
    await l('.sheet-tables').waitFor()
    assert.equal(await l('.table-card').count(),2)
    if(count===1)assert.equal(await l('.table-visit').count(),0)
    if(count===12&&expected)assert.ok(await l('.table-visit').count()>0)
    const text=await line('.sheet-tables')
    assert.doesNotMatch(text,/真实价值|货值合计|估价上限|出价上限|本柜底价/)
    assert.ok(await l('.sheet-tables').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    await shot('tables',250)
    await tap('resume')
    assert.equal(await l('#field-note').inputValue(),reason)
    assert.equal(await l('#estimate').inputValue(),estimate==null?'':String(estimate))
  }
  const atBid=Date.now()
  await shot('decision',210)
  return {estimate,reason,facts,ticket,atBid}
}
// --live only. Freeze through the game's own pause button after the first
// audible/visible offer. The player then sets a bid plan using the actual words.
let listening=null
async function listen(decision){
  const prepared=await prepareBid(decision)
  await tap('auction');await until('auction')
  await shot('opening-remark',385)
  const speech=await l('.speech').allTextContents()
  const card=await line('.price-plate')
  await tap('pause')
  await l('.sheet-pause').waitFor()
  listening={...prepared,initialWords:speech.join(' '),initialPrice:card}
  console.log('heard',card,speech.join(' ')||'两人沉默')
}
async function decide(decision,expected=null){
  const {limit=0,jump=false,reasoning=''}=decision
  const started=!!listening
  const {estimate,reason,facts,ticket,atBid,initialWords,initialPrice}=listening??await prepareBid(decision,expected)
  if(started){await tap('resume');listening=null}
  let speechShot=false,offerShot=false
  const auction=await h.compete(limit,{jump,started,onBid:async a=>{
    if(a.say&&!speechShot){speechShot=true;await shot('talk')}
    else if(a.text?.includes('领先')&&!offerShot){offerShot=true;await shot('bidding')}
  }})
  const {row:r,items}=await h.unpack({showcase:async i=>shot('item-'+i,160)})
  await shot('settled',890)
  const state=await h.profile()
  assert.equal(r.estimate,estimate)
  assert.equal(r.note,reason)
  assert.equal(state.active.venue,venue)
  assert.ok(r.bids.filter(b=>b.seat==='you').every(b=>b.price<=limit))
  if(expected){
    // The live transcript is immutable. Two aim points on the raised seam
    // were missed on that build. Require those two exact repairs on replay.
    const repaired={'PORT8XHVDML400F-1':[1,0,2],'PORT8XHVDML400F-4':[1,0,2,3]}
    assert.deepEqual(r.found,repaired[expected.code]??expected.found,'physical evidence '+expected.code)
    const after=summary(r)
    for(const k of ['code','kind','winner','price','sale','expenses','profit','cash','goods','documents','links'])
      assert.deepEqual(after[k],expected[k],k+' '+expected.code)
    assert.equal(r.lot.fingerprint,expected.fingerprint,'same cargo combination')
    const overbid=r.bids.some(b=>b.seat==='you'&&b.price>r.net)
    if(overbid&&!r.profit)assert.equal(r.prudent,false)
  }
  const result={index:count,venue,role,run:state.active.seed,...summary(r),exterior,ticket,actions:[...actions],
    msToNotes:elapsed,msToBid:atBid-openedAt,msToTouch:seenAt===null?null:seenAt-openedAt,facts,missed:r.lot.clueList.filter((_,i)=>!r.found.includes(i)).map(v=>v.text),
    auction,items,limit,jump,initialWords,initialPrice,reasoning,passed:r.passed,fingerprint:r.lot.fingerprint,repAfter:state.rep}
  output.results.push(result)
  await persist()
  console.log(count,r.kind,r.winner,'paid',r.price,'sale',r.sale,'cost',r.expenses,'margin',r.margin,'player',r.profit,
    'cash',r.cash,'rep',state.rep,'items',result.goods.map(v=>v.name+' '+v.price).join('、'),auction.speech.join(' / '))
  await tap('review-'+(state.active.history.length-1))
  await shot('review',295)
  await tap('resume')
}
async function advance(){
  await tap('next')
  if(await phase()==='complete')await shot('complete',360)
  else await until('manifest')
}
async function rerun(){
  for(const [index,r] of book.results.entries()){
    if(index)await advance()
    if(index===0||await phase()==='complete')await start(r.venue,r.role,r.run)
    await open()
    for(const cmd of r.actions)await survey(cmd)
    await decide({...r,pairs:r.links},r)
  }
  assert.equal(count,book.results.length)
  output.matched=true
}
async function phone(){
  await tap('preferences');await tap('speed');await tap('quality-low');await tap('resume')
  const n=Number(process.env.LOTS??10)
  while(count<n){
    if(count)await advance()
    if(!count||await phase()==='complete'){
      const rep=output.results.at(-1)?.repAfter??0
      const stage=rep>=8?'harbor':rep>=4?'regional':'warehouse'
      await start(stage,'restorer')
    }
    await open()
    const cash=price(await line('.cash'))
    const partial=count%4===2
    const scan=await h.inspect({seen:partial?[0,1]:[1,2,0],docs:partial?1:2,slant:!partial})
    elapsed=scan.elapsedMs
    const [source,declared,range]=(await l('.case-ticket b').innerText()).split(' · ')
    const port=(await l('.case-ticket small').innerText()).split(' → ')[0]
    const facts=await l('.note-fact').evaluateAll(list=>Object.fromEntries(list.map(el=>{
      const key=el.dataset.do.slice(5),text=el.querySelector('span').textContent
      return [key,{title:key==='0'?text.split(' · ')[0]:'',short:key==='0'?text.split(' · ').slice(1).join(' · '):text.split('。')[0],text}]
    })))
    const visible={venue,level:VENUES[venue].level,cash,manifest:{port,source,declared,range},facts}
    const guess=readNotebook(visible),limit=count===3?0:offerLimit('careful',visible,guess)
    await decide({estimate:guess.approximateNet,reason:partial?'只看两处和原签，保留运费。':'综合交接号、外观和附件折价。',limit,
      pairs:partial?[[1,'waybill']]:[[1,'waybill'],[1,'transfer']]})
    if(count===1||count===6){
      const before=await h.profile()
      await h.reload()
      if(await phase()==='title')await tap('continue')
      await until('settled')
      const after=await h.profile()
      assert.deepEqual(after.active.history,before.active.history)
      for(const key of ['rep','recent','milestones','credited','stats','tables'])assert.deepEqual(after[key],before[key])
      await shot('reloaded')
    }
  }
}
async function play(){
  const input=createInterface({input:process.stdin,output:process.stdout,terminal:false})
  console.log('ready',await phase())
  for await(const raw of input){
    if(raw==='exit')break
    try{
      for(const command of raw.split(';').map(s=>s.trim()).filter(Boolean)){
        const [action,a,b]=command.split(' ')
        if(action==='start')await start(a,b)
        else if(action==='open')await open()
        else if(action==='next')await advance()
        else if(action==='show')console.log(await line(a??'#hud'))
        else if(action==='button')await tap(a)
        else if(action==='snap')await shot(a,250)
        else if(action==='wait')await wait(Number(a))
        else if(action==='reload'){
          await h.reload()
          if(await phase()==='title')await tap('continue')
          await wait(450)
        }
        else if(action==='listen')await listen(JSON.parse(command.slice(7)))
        else if(action==='offer')await decide(JSON.parse(command.slice(6)))
        else await survey(command)
      }
    }catch(e){console.error(e.message.slice(0,300))}
    await snap('now',190)
    console.log('ready',await phase(),count,h.errors.length)
  }
  input.close()
}
try{
  await h.load()
  await until('title')
  if(live)await play()
  else if(compact)await phone()
  else await rerun()
  const {results}=output
  assert.ok(count>=10&&results.length===count)
  for(let i=0;i<results.length;i++){
    const last=results.slice(Math.max(0,i-9),i+1)
    for(const key of ['kind','fingerprint'])assert.equal(new Set(last.map(r=>r[key])).size,last.length,key)
  }
  output.profit=results.reduce((sum,r)=>sum+r.profit,0)
  output.external=h.external
  assert.equal(await sha(),output.sha256)
  await h.finish()
  output.passed=true
}catch(e){
  output.errors.push(e.stack,...h.errors)
  console.error(e.stack)
  await h.snap('error').catch(()=>{})
  process.exitCode=1
}finally{await persist();await browser.close()}
