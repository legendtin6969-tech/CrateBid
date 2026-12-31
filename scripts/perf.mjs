// Compare renderer resources after identical complete passes. CPU times are
// local measurements only, not promises for any particular mobile device.
import assert from 'node:assert/strict'
import {launchBrowser} from './browser.mjs'
import {writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {bundle} from './build.mjs'
const dir=resolve(process.env.SCREENSHOTS??'.test-output/current/perf')
await mkdir(dir,{recursive:true})
const browser=await launchBrowser()
const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true})
const url='http://127.0.0.1:4317/'
const results=[],errors=[],passes=[]
page.on('pageerror',e=>errors.push(e.message))
const cdp=await page.context().newCDPSession(page)
async function frameSample(count=23){
  return page.evaluate(count=>new Promise(resolve=>{
    const intervals=[]
    let previous
    function frame(now){
      if(previous!==undefined)intervals.push(now-previous)
      previous=now
      if(intervals.length===count){
        const sorted=intervals.slice().sort((a,b)=>a-b)
        resolve({count,medianMs:sorted[Math.floor(count/2)],p95Ms:sorted[Math.ceil(count*.95)-1]})
      }else requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }),count)
}
async function measure(name){
  const m=await page.evaluate(()=>{
    world.tick(0,game.s)
    const r=world.r.info
    return {...r.memory,modelBudget:modelBudget(),programs:r.programs.length,calls:r.render.calls,triangles:r.render.triangles}
  })
  await cdp.send('HeapProfiler.collectGarbage')
  const mem=await cdp.send('Runtime.getHeapUsage')
  const data={name,...m,heap:Math.round(mem.usedSize/1048576),backing:Math.round(mem.backingStorageSize/1048576)}
  console.log(data)
  results.push(data)
  return data
}
try{
  const body=await bundle(true)
  await page.route(url,r=>r.fulfill({status:200,contentType:'text/html',body}))
  await page.goto(url)
  await page.waitForSelector('#boot.hidden',{state:'attached'})
  await measure('title')
  const open=await page.evaluate(()=>{const t=performance.now();show('book');return Math.round(performance.now()-t)})
  console.log('Time in book handler (ms)',open)
  await page.waitForTimeout(1600)
  await measure('album')
  await page.evaluate(()=>{show();game.newRun('HARBOR88');game.open();game.tick(1.5)})
  await measure('inspect')
  const inspectFrames=await frameSample()
  console.log('Inspection frame intervals (ms)',inspectFrames)
  const runs=[]
  for(let rep=0;rep<3;rep++){
    const pass=await page.evaluate(()=>{
      const crates=[]
      for(const seed of ['HARBOR88','YARD01','GOLD0888','ARTS0998']){
        const g=game
        g.newRun(seed);g.open();g.tick(1.4);world.tick(.01,g.s)
        g.document('waybill');g.evaluate();g.record(null,'');world.tick(.01,g.s)
        g.beginAuction();world.tick(.01,g.s)
        for(let j=0;j<80&&g.s.phase==='auction';j++){
          if(!g.bid(j%3===0)&&!g.bid())g.tick(g.s.auction.left+.01)
          world.tick(.01,g.s)
        }
        if(g.s.phase!=='hammer')throw Error('auction did not resolve: '+seed)
        g.tick(1.5)
        if(g.s.phase!=='uncover')throw Error('missing public opening: '+seed)
        world.pull=.33
        world.tick(.01,g.s)
        g.nextScene();g.tick(.44);world.tick(.01,g.s)
        g.tick(1.4)
        if(g.s.phase!=='inventory')throw Error('missing inventory: '+seed)
        for(let i=0;i<=g.s.lot.extras.length;i++){
          world.tick(.01,g.s)
          if(g.s.lot.extras[i-1]?.hidden){
            g.tick(.85)
            world.tick(.01,g.s)
          }
          if(!g.countAll())throw Error('count interrupted: '+seed)
        }
        if(g.s.phase!=='settled')throw Error('missing settlement: '+seed)
        world.tick(.01,g.s)
        crates.push({seed,goods:g.s.lot.extras.length+1,winner:g.s.auction.leader})
      }
      const collected=Object.keys(game.data.collection)[0]
      if(!collected)throw Error('missing earned gallery item')
      show('item-'+collected)
      show()
      game.home()
      return crates
    })
    passes.push(pass)
    runs.push(await measure('pass'+(rep+1)))
  }
  for(const r of runs){
    assert.equal(r.modelBudget.pins,1)
    assert.ok(r.modelBudget.bytes<=r.modelBudget.budget)
  }
  assert.equal(runs[2].textures,runs[1].textures,'texture leak')
  assert.equal(runs[2].geometries,runs[1].geometries,'geometry leak')
  assert.equal(runs[2].programs,runs[1].programs,'shader leak')
  assert.deepEqual(errors,[])
  await writeFile(resolve(dir,'frames.json'),JSON.stringify({inspectFrames},null,2))
}finally{
  await writeFile(resolve(dir,'report.json'),JSON.stringify({build:'source dev bundle',errors,results,passes},null,2))
  await browser.close()
}
