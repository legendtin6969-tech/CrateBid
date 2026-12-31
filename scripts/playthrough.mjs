// Every action goes through the built game's HTML controls. Geometry probes
// use the computed reticle position only to aim repeatable touch tests.
// No hidden valuation or bidder data flows into a bid decision.
import assert from 'node:assert/strict'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {readBackup,exportBackup,STORAGE_KEY} from '../src/game/save.js'
import {launchBrowser} from './browser.mjs'

export const apple=process.env.BROWSER==='webkit'
export const engine=apple?'webkit':'chrome'
export const release=resolve('dist/index.html')
export const sha=async()=>createHash('sha256').update(await readFile(release)).digest('hex')
export const entry=pathToFileURL(release).href
export const browserForTest=()=>launchBrowser(apple)
export const json=async(path,value)=>writeFile(path,JSON.stringify(value,null,2)+'\n')
export async function session(browser,folder,width=390,height=844,touch=true){
  const dir=resolve(folder)
  await mkdir(dir,{recursive:true})
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,acceptDownloads:true})
  const p=await context.newPage()
  const errors=[],external=[]
  p.setDefaultTimeout(8000)
  p.on('pageerror',error=>errors.push(error.stack))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())})
  const l=selector=>p.locator(selector),button=id=>l('button[data-do="'+id+'"]:visible').last()
  const profile=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),STORAGE_KEY)
  const phase=()=>l('#app').getAttribute('data-phase')
  const until=async name=>l('#app[data-phase="'+name+'"]').waitFor({timeout:26000})
  const wait=ms=>p.waitForTimeout(ms)
  const draw=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
  const press=async el=>touch?el.tap():el.click()
  const tap=id=>press(id==='resume'?l('button.close[data-do="resume"]:visible').last():button(id))
  const point=async(x,y)=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y)
  const snap=async(name,delay=0)=>{
    if(delay)await wait(delay)
    await p.screenshot({path:resolve(dir,name+'.jpg'),quality:91,timeout:15000})
  }
  const ready=async()=>{
    await l('#boot.hidden').waitFor({state:'attached',timeout:50000})
    assert.equal(await p.evaluate(()=>typeof window.game),'undefined')
    assert.equal(await p.evaluate(()=>window.world===document.getElementById('world')&&window.world instanceof HTMLCanvasElement),true)
    await draw()
  }
  const load=async()=>{await p.goto(entry);await ready()}
  const reload=async()=>{await p.reload();await ready()}
  const role=async id=>{
    if(await button('confirm-new').count())await tap('confirm-new')
    await tap('role-'+id)
    await tap('role-start')
    await until('manifest')
  }
  const start=async(code=null,id='trader')=>{
    if(!code)await tap('career')
    else{
      await tap('start-menu')
      if(/^(YARD|HUBS|PORT|ARTS|GOLD)F\d\d$/.test(code)){
        await tap('files');await tap('case-'+code)
      }else{await l('#seed').fill(code);await tap('seed')}
    }
    await role(id)
  }
  const hand=async index=>{
    const item=l('.spot[data-index="'+index+'"]')
    await p.waitForFunction(i=>parseFloat(document.querySelector('.spot[data-index="'+i+'"]')?.style.left)>0,index)
    await draw()
    const aim=await item.evaluate(e=>{
      const r=e.getBoundingClientRect()
      for(const [x,y] of [[0,0],[-10,8],[12,0],[4,-18],[-16,-8],[16,16],[0,24],[22,0],[-22,0]]){
        const a=r.left+r.width/2+x,b=r.top+r.height/2+y
        if(document.elementFromPoint(a,b)?.id==='world')return [a,b,x,y]
      }
    })
    assert.ok(aim,'physical clue '+index+' obstructed by controls')
    return aim
  }
  const hit=async index=>{
    const xy=await hand(index)
    await point(...xy)
    await l('.spot.done[data-index="'+index+'"]').waitFor({state:'attached',timeout:3900})
    return xy
  }
  const open=async()=>{
    await tap('open')
    await until('inspect')
    await draw()
  }
  const papers=async(both=true)=>{
    await tap('docket')
    await tap('read-waybill')
    if(both)await tap('read-transfer')
    await tap('resume')
  }
  const inspect=async({seen=[0,1,2],docs=2,slant=true,onScan=null}={})=>{
    const started=Date.now(),coords=[]
    if(docs)await papers(docs===2)
    for(const index of seen){
      coords.push(await hit(index))
      if(onScan)await onScan(index)
    }
    if(slant&&await l('.spot[data-index="3"]').count()){
      await tap('lean-left')
      await l('.spot[data-index="3"]:not(.blocked)').waitFor({state:'attached'})
      await wait(380)
      coords.push(await hit(3))
      if(onScan)await onScan(3)
    }
    await tap('evaluate')
    await until('evaluate')
    return {coords,elapsedMs:Date.now()-started,facts:await l('.note-fact').allTextContents(),ticket:await l('.case-ticket').innerText()}
  }
  const note=async({estimate=null,reason='',pairs=[]}={})=>{
    for(const [a,b] of pairs){await tap('link-'+a);await tap('link-'+b)}
    if(estimate!==null)await l('#estimate').fill(String(estimate))
    if(reason)await l('#field-note').fill(reason)
  }
  const compete=async(limit,{jump=false,observe=false,fast=true,onBid=null,started=false}={})=>{
    if(!started)await tap('auction')
    await until('auction')
    const speech=[],prices=[],deadline=Date.now()+100000
    let previous
    while(await phase()==='auction'){
      assert.ok(Date.now()<deadline,'stalled auction')
      const a=await p.evaluate(()=>{
        const read=id=>document.querySelector('#hud button[data-do="'+id+'"]')
        const amount=id=>{const btn=read(id);return btn&&!btn.disabled?Number(btn.innerText.match(/[0-9,]+/)?.[0].replaceAll(',','')):null}
        return {text:document.querySelector('.price-plate')?.innerText,say:document.querySelector('.speech')?.innerText,
          bid:amount('bid'),jump:amount('jump'),available:!!read('pass')&&!read('pass').disabled,skip:!!read('skip-scene')}
      })
      if(a.say&&!speech.includes(a.say))speech.push(a.say)
      if(a.text&&a.text!==previous){
        prices.push(a.text);previous=a.text
        if(onBid)await onBid(a)
      }
      if(observe&&prices.length===1){await wait(80);continue}
      if(a.skip){if(fast)await tap('skip-scene');break}
      if(a.available){
        const choice=jump&&a.jump&&a.jump<=limit?'jump':a.bid&&a.bid<=limit?'bid':'pass'
        await tap(choice)
        jump=false
        if(choice==='pass'){if(fast&&await button('skip-scene').count())await tap('skip-scene');break}
      }
      await wait(80)
    }
    await until('uncover')
    return {speech,prices}
  }
  const unpack=async({all=true,showcase=null,swipe=false}={})=>{
    if(swipe){
      const s=p.viewportSize()
      await p.mouse.move(s.width*.5,s.height*.54);await p.mouse.down()
      await p.mouse.move(s.width*.52,s.height*.32,{steps:9});await p.mouse.up()
    }else await tap('unwrap')
    await until('inventory')
    const items=[]
    for(let j=0;j<7&&await phase()==='inventory';j++){
      await l('#hud button[data-do="count"]:enabled').waitFor({timeout:7000})
      const text=await l('#hud').innerText()
      items.push(text)
      if(showcase)await showcase(j,text)
      if(!all&&await button('skip-items').count())await tap('skip-items')
      else await tap('count')
    }
    await until('settled');await draw()
    const d=await profile(),r=d.active.history.at(-1)
    assert.ok(readBackup(exportBackup(d)),'latest invoice must be restorable')
    const goods=[r.lot,...r.lot.extras]
    assert.equal(r.sale,goods.reduce((s,x)=>s+x.price,0))
    assert.equal(r.expenses,goods.reduce((s,x)=>s+x.cost,r.lot.freight+r.lot.storage))
    assert.equal(r.margin,r.winner==='none'?0:r.sale-r.expenses-r.price)
    assert.equal(r.profit,r.winner==='you'?r.margin:0)
    assert.equal(d.active.cash,r.cash)
    if(all){
      assert.equal(goods.length,items.length)
      let total=0
      for(const [i,item] of goods.entries()){
        total+=item.price
        assert.ok(items[i].includes(item.name)&&items[i].includes('$'+item.price.toLocaleString('en-US')))
        assert.ok(items[i].includes('累计 $'+total.toLocaleString('en-US')),items[i])
      }
    }
    return {row:r,items}
  }
  const finish=async()=>{await context.close();assert.deepEqual(errors,[]);assert.deepEqual(external,[])}
  return {p,context,dir,errors,external,l,button,snap,phase,until,profile,load,reload,wait,draw,tap,press,point,role,start,hand,hit,open,papers,inspect,note,compete,unpack,finish}
}
export function summary(r){
  return {code:r.lot.seed,venue:r.lot.venue,kind:r.kind,goods:[r.lot,...r.lot.extras].map(e=>({name:e.name,grade:e.grade,price:e.price,
    markdown:e.markdown,cost:e.cost,position:e.position,star:e.star})),margin:r.margin,profit:r.profit,cash:r.cash,sale:r.sale,expenses:r.expenses,
    winner:r.winner,price:r.price,bids:r.bids,estimate:r.estimate,reason:r.note,found:r.found,documents:r.documents,links:r.links,
    timeUsed:r.duration,prudent:r.prudent,rep:r.rep,milestones:r.milestones,unlocks:r.unlocks,
    rivals:r.lot.order.map(k=>{const b=r.lot.styles[k];return {role:b.role,heard:b.knowledge,intent:b.intent,line:b.phrase,budget:b.budget,reason:b.reason}})}
}
