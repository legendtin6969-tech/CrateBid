import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {launchBrowser} from './browser.mjs'
import {bundle} from './build.mjs'
import {fresh} from '../src/game/rules.js'
import {TYPES,VENUES} from '../src/game/catalog.js'

const base=resolve(process.env.SCREENSHOTS??'.test-output/current/matrix')
const url='http://127.0.0.1:4317/'
const viewports=[[320,568],[390,844],[768,1024],[844,390],[1280,720]]
const seed='GOLDDOCK77'
const note='交接记录和现场编号都要核对。'
const report={viewports:[],scans:[],optics:null,errors:[]}
const button=id=>'button[data-do="'+id+'"]'
const currency=n=>'$'+n.toLocaleString('en-US')
const draw=page=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
const phase=page=>page.locator('#app').getAttribute('data-phase')
const until=(page,name)=>page.locator('#app[data-phase="'+name+'"]').waitFor({timeout:15000})
const shot=(page,name)=>page.screenshot({path:resolve(base,name+'.jpg'),quality:87,timeout:15000})

async function geometry(page,selector){
  return page.evaluate(selector=>{
    const el=[...document.querySelectorAll(selector)].filter(n=>n.getClientRects().length).at(-1)
    if(!el)return null
    const rect=n=>{const b=n.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(Math.round)}
    const rectEl=rect(el)
    const [left,top,right,bottom]=rectEl
    const point=[Math.round((left+right)/2),Math.round((top+bottom)/2)]
    const hit=document.elementFromPoint(...point)
    const clear=el.contains(hit)&&!el.disabled&&!el.closest('[inert]')
    const bounds=n=>{
      const [l,t,r,b]=rect(n)
      return [Math.max(0,l),Math.max(0,t),Math.min(innerWidth,r),Math.min(innerHeight,b)]
    }
    let scroll=null
    for(let n=el.parentElement;n;n=n.parentElement){
      if(!/auto|scroll/.test(getComputedStyle(n).overflowY)||n.scrollHeight<=n.clientHeight+1)continue
      const b=bounds(n)
      const direction=point[1]<b[1]+14?-1:point[1]>b[3]-14?1:0
      if(direction===-1&&n.scrollTop>0||direction===1&&n.scrollHeight-n.clientHeight-n.scrollTop>1){
        scroll={className:n.className,b,top:Math.round(n.scrollTop),direction}
        break
      }
    }
    return {point,clear,rect:rectEl,hit:hit?.id||hit?.getAttribute('class')||hit?.tagName||null,scroll}
  },selector)
}

async function swipe(cdp,x,y,dy){
  const event=(type,h)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:h}]})
  await event('touchStart',y)
  for(let i=1;i<=9;i++)await event('touchMove',y+dy*i/9)
  await event('touchEnd')
}

async function touchControl(page,cdp,measure,selector,tap=true){
  const row={selector,swipes:[]}
  measure.controls.push(row)
  await page.locator(selector).first().waitFor({state:'attached',timeout:4000})
  await draw(page)
  row.initial=await geometry(page,selector)
  row.final=row.initial
  for(let i=0;i<7&&!row.final?.clear&&row.final?.scroll;i++){
    const {b:[left,top,right,bottom],direction}=row.final.scroll
    const x=Math.round(left+(right-left)*.57),height=bottom-top
    await swipe(cdp,x,top+height*(direction===1?.80:.20),height*.61*-direction)
    await page.waitForTimeout(220)
    row.final=await geometry(page,selector)
    row.swipes.push(row.final?.scroll?.top??null)
  }
  assert.ok(row.final?.clear,selector+' is not physically reachable: '+JSON.stringify(row.final))
  if(tap)await page.touchscreen.tap(...row.final.point)
  return row.final
}

const inspectGeometry=page=>page.evaluate(()=>{
  const list=Array.from(document.querySelectorAll('.spot'),el=>{
    const r=el.getBoundingClientRect()
    const x=r.x+r.width/2,y=r.y+r.height/2
    const target=(dx,dy)=>document.elementFromPoint(x+dx,y+dy)
    const offset=[[0,0],[-10,8],[12,0],[4,-18],[-16,-8],[16,16],[0,24],[22,0],[-22,0]]
      .find(([dx,dy])=>target(dx,dy)?.id==='world')
    return {x,y,blocked:el.classList.contains('blocked'),center:target(0,0)?.id||target(0,0)?.className||null,
      touch:offset?[x+offset[0],y+offset[1]]:null,offset:offset??null}
  })
  const separation=list.flatMap((a,i)=>list.slice(i+1).map(b=>Math.hypot(a.x-b.x,a.y-b.y)))
  return {list,min:Math.round(Math.min(...separation))}
})
async function atMarkers(page){
  await page.waitForFunction(()=>[...document.querySelectorAll('.spot')].every(el=>parseFloat(el.style.left)>0)&&document.querySelector('.spot'))
  await draw(page)
  const g=await inspectGeometry(page)
  assert.ok(g.min>=20,'closely spaced reticles '+JSON.stringify(g))
  assert.ok(g.list.every(p=>p.touch),'an inspect reticle has no clear canvas touch point '+JSON.stringify(g))
  return g
}

async function title(page,id){
  await page.waitForTimeout(480)
  const boxes=await page.evaluate(()=>{
    const logo=document.querySelector('.title-brand .brand').getBoundingClientRect()
    const actions=document.querySelector('.title-actions').getBoundingClientRect()
    const p=world.cam.position.clone()
    const actors=['CrateBid_trader','CrateBid_mechanic'].map(name=>world.scene.getObjectByName(name))
    let left=Infinity,right=-Infinity
    for(const t of [.95,3.72,6.23,8.29]){
      world.titleView(t)
      for(const actor of actors){
        if(!actor)continue
        actor.updateMatrixWorld(true)
        actor.getObjectByName('Body')?.skeleton?.update()
        actor.traverseVisible(o=>{
          if(!o.isMesh)return
          const pos=o.geometry.attributes.position
          for(let i=0;i<pos.count;i+=3){
            o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld).project(world.cam)
            left=Math.min(left,p.x);right=Math.max(right,p.x)
          }
        })
      }
    }
    return {logo:Math.round(logo.width),bottom:Math.round(actions.bottom),size:[innerWidth,innerHeight],
      actors:actors.filter(Boolean).length,edges:Number.isFinite(left)?[(1+left)*innerWidth/2,(1-right)*innerWidth/2].map(Math.round):null}
  })
  const [width,height]=boxes.size
  assert.ok(boxes.logo>=Math.min(width,height)*.31&&boxes.logo<=width&&boxes.bottom<=height,JSON.stringify(boxes))
  assert.equal(boxes.actors,2,'title actors were not available for framing checks')
  assert.ok(Math.min(...boxes.edges)>=-2,JSON.stringify(boxes))
  await shot(page,id+'-title')
  return boxes
}

async function journey(page,cdp,entry){
  const {id}=entry
  const tap=id=>touchControl(page,cdp,entry,button(id))
  const resume=()=>touchControl(page,cdp,entry,'button.close[data-do="resume"]')
  await page.evaluate(seed=>game.newRun(seed,'voyage','salvager'),seed)
  await until(page,'manifest')
  entry.step='manifest'
  const edges=await page.locator('.docket').evaluate(async el=>{
    const anim=el.getAnimations().find(a=>a.animationName==='deliver')
    if(anim){anim.pause();anim.currentTime=0}
    const {left,right}=el.getBoundingClientRect()
    if(anim){anim.play();await anim.finished.catch(()=>{})}
    return [left,innerWidth-right].map(Math.round)
  })
  assert.ok(Math.min(...edges)>=-1,'manifest entrance clips horizontally: '+edges)
  entry.manifestEdges=edges
  await tap('open')
  await until(page,'inspect')

  entry.step='files'
  await tap('docket')
  assert.ok(await page.locator(button('read-transfer')).isDisabled(),'transfer unlocked before reading the old bill')
  await tap('read-waybill')
  assert.ok(await page.locator('.handwriting').isVisible())
  await tap('read-transfer')
  assert.ok(await page.locator('.handwriting').isVisible())
  await shot(page,id+'-files')
  await resume()

  entry.step='reticles'
  const middle=await atMarkers(page)
  entry.reticles={middle}
  assert.equal(middle.list.length,4)
  assert.equal(middle.list[3].blocked,true)
  const found=[]
  const hit=async index=>{
    const {list}=await atMarkers(page),p=list[index]
    await page.touchscreen.tap(...p.touch)
    await page.locator('.spot.done[data-index="'+index+'"]').waitFor({state:'attached',timeout:3600})
    found.push(index)
  }
  await hit(1)
  await hit(2)
  for(const side of ['left','right']){
    await tap('lean-'+side)
    // Switching sides can briefly expose the plate twice. Check the real
    // settled sight line, including the DOM projection drawn one frame later.
    await page.waitForFunction(direction=>world.lean*direction>.997,side==='left'?-1:1,{timeout:4300})
    await draw(page)
    assert.equal(await page.evaluate(()=>world.lineBlocked),false,'blocked at final '+side+' view')
    const measured=entry.reticles[side]=await atMarkers(page)
    assert.equal(measured.list[3].blocked,false)
  }
  await hit(3)
  await shot(page,id+'-inspect')

  entry.step='notes'
  await tap('evaluate')
  await until(page,'evaluate')
  assert.equal(await page.locator('.note-fact').count(),found.length+2)
  await tap('link-1')
  await tap('link-waybill')
  await touchControl(page,cdp,entry,'#estimate')
  await page.keyboard.type('2026')
  await touchControl(page,cdp,entry,'#field-note')
  await page.keyboard.insertText(note)
  await shot(page,id+'-notes')
  await tap('auction')
  await until(page,'auction')
  entry.notes=await page.evaluate(()=>({found:[...game.s.found],documents:[...game.s.documents],links:game.s.links,estimate:game.s.estimate,note:game.s.note}))
  assert.deepEqual(entry.notes,{found,documents:['waybill','transfer'],links:[[1,'waybill']],estimate:2026,note})

  entry.step='auction'
  assert.ok((await page.locator('.own-quote').innerText()).includes(currency(2026)))
  const bidding=entry.width>=768?'bid':'jump'
  await tap(bidding)
  await draw(page)
  const made=await page.evaluate(()=>game.s.auction.log.find(r=>r.seat==='you'))
  assert.ok(made&&made.leap===(bidding==='jump'),'physical bid did not register')
  await shot(page,id+'-auction')
  await page.locator(button('pass')+':enabled').waitFor({timeout:9000})
  await tap('pass')
  assert.equal(await page.evaluate(()=>game.s.auction.skipped),true)
  await tap('skip-scene')
  await until(page,'uncover')

  entry.step='inventory'
  await tap('unwrap')
  await until(page,'inventory')
  const items=[]
  const cargo=await page.evaluate(()=>[game.s.lot,...game.s.lot.extras].map(p=>({name:p.name,price:p.price,hidden:!!p.hidden})))
  let total=0
  for(const [i,item] of cargo.entries()){
    if(item.hidden){
      const parcel=page.locator('.inventory-bottom.unpacking')
      assert.ok(await parcel.isVisible(),'sealed item '+i+' skipped its wrapper')
      assert.equal(await page.locator(button('count')).isDisabled(),true)
      assert.equal(await page.locator('.artifact-label').count(),0)
      assert.ok(!(await page.locator('#hud').innerText()).includes(item.name),'sealed name leaked')
      await page.locator(button('count')+':enabled').waitFor({timeout:6000})
    }
    const hud=await page.locator('#hud').innerText()
    total+=item.price
    assert.ok(hud.includes(item.name)&&hud.includes(currency(item.price))&&hud.includes('累计 '+currency(total)),hud)
    items.push(item)
    if(item.hidden)await shot(page,id+'-opened-package')
    await tap('count')
  }
  await until(page,'settled')

  entry.step='settlement'
  const r=await page.evaluate(()=>game.s.history.at(-1))
  assert.ok(['boss','expert'].includes(r.winner),'fixture did not produce an AI winner')
  assert.equal(r.sale,cargo.reduce((sum,item)=>sum+item.price,0))
  assert.equal(r.margin,r.sale-r.expenses-r.price)
  assert.equal(r.profit,0)
  assert.equal(Number(await page.locator('#gain').getAttribute('data-units')),r.margin)
  entry.settlement={winner:r.winner,bid:bidding,price:r.price,gross:r.sale,expenses:r.expenses,margin:r.margin,items}
  await shot(page,id+'-settled')

  entry.step='review'
  await tap('review-0')
  const modal=page.locator('.sheet')
  assert.ok((await modal.innerText()).includes(note))
  await touchControl(page,cdp,entry,'.recap details:nth-child(2) summary')
  assert.equal(await modal.locator('.trace.read').count(),5)
  assert.equal(await modal.locator('.trace.missed').count(),1)
  await touchControl(page,cdp,entry,'.recap details:nth-child(3) summary')
  assert.equal(await modal.locator('.recap details:nth-child(3) .insight').count(),cargo.length)
  await shot(page,id+'-review')
  await resume()
  await tap('next')
  await until(page,'manifest')
  assert.equal(await page.evaluate(()=>game.s.history.length),1)
  entry.step='passed'
}

async function optics(page){
  await page.evaluate(()=>{show();game.newRun('HARBOR88');game.open();game.tick(1.35)})
  await until(page,'inspect')
  const tag=(await atMarkers(page)).list[1]
  await page.mouse.move(...tag.touch)
  await page.mouse.down()
  await page.locator('#app.magnified').waitFor()
  await page.waitForFunction(()=>world.loupe.strength>.97&&game.s.found.includes(1))
  await shot(page,'held-tag')
  const checked=await page.evaluate(()=>({p:world.project(world.spots[1]),eye:world.cam.position.z}))
  assert.ok(checked.eye>0)
  assert.ok(Math.hypot(checked.p.x-tag.x,checked.p.y-tag.y)<27)
  await page.mouse.up()
  await page.waitForFunction(()=>world.loupe.strength<.05)
  await page.keyboard.down('z')
  await page.locator('#app.magnified').waitFor()
  await page.keyboard.up('z')
  await page.waitForFunction(()=>world.loupe.strength<.05)
  return {mouseHold:true,keyRelease:true,clue:1}
}

function scanSeeds(chosen){
  const variants=new Map()
  for(const venue of Object.values(VENUES)){
    for(let i=0;i<1200;i++){
      const seed=venue.code+'CUR'+i,{lot}=fresh(seed)
      const key=lot.kind+':'+lot.grade
      if(chosen.includes(lot.kind)&&!variants.has(key))variants.set(key,seed)
    }
    if(variants.size===chosen.length*4)break
  }
  assert.equal(variants.size,chosen.length*4,'missing kind/condition variants')
  return variants
}

async function scan(page){
  const chosen=process.env.KINDS?.split(',')??Object.keys(TYPES)
  const variants=scanSeeds(chosen)
  for(const kind of chosen){
    for(const grade of [0,1,2,3]){
      const seed=variants.get(kind+':'+grade)
      const checked=await page.evaluate(seed=>{
        show()
        game.newRun(seed)
        game.open();game.tick(1.35);game.evaluate();game.beginAuction()
        game.pass();game.nextScene();game.tick(1.35)
        const before=game.s.phase
        game.nextScene();game.tick(1.37)
        const lot=game.s.lot,visible=document.querySelector('#hud .artifact-label h1')?.textContent
        const matches=visible===lot.name
        game.countAll(true)
        const r=game.s.history.at(-1)
        return {kind:lot.kind,grade:lot.grade,before,matches,phase:game.s.phase,items:1+lot.extras.length,
          valid:r&&r.sale===lot.price+lot.extras.reduce((sum,p)=>sum+p.price,0)&&r.margin===(r.winner==='none'?0:r.sale-r.expenses-r.price)}
      },seed)
      assert.deepEqual([checked.kind,checked.grade,checked.before,checked.matches,checked.phase,checked.valid],
        [kind,grade,'uncover',true,'settled',true],seed)
      report.scans.push({kind,grade,seed,items:checked.items})
    }
  }
  console.log('Kind and condition smoke checks',report.scans.length)
}

await mkdir(base,{recursive:true})
const html=await bundle(true)
const browser=await launchBrowser()
try {
  async function openPage(width,height,touch){
    const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch})
    await ctx.route('**/*',route=>{
      const requested=route.request().url()
      if(requested===url)return route.fulfill({body:html,contentType:'text/html'})
      if(requested===url+'favicon.ico')return route.fulfill({status:204,body:''})
      report.errors.push({request:requested})
      return route.abort()
    })
    const page=await ctx.newPage()
    page.setDefaultTimeout(7000)
    page.on('pageerror',e=>report.errors.push({width,height,error:e.stack}))
    page.on('console',m=>{if(m.type()==='error')report.errors.push({width,height,error:m.text().slice(0,320)})})
    await page.goto(url)
    await page.waitForFunction(()=>window.world&&document.querySelector('#boot.hidden'),null,{timeout:30000})
    return {page,ctx}
  }
  if(process.env.SIZES!=='0')for(const [width,height] of viewports){
    const id=width+'x'+height,entry={id,width,height,controls:[],step:'boot'}
    report.viewports.push(entry)
    let page,ctx
    try {
      ;({page,ctx}=await openPage(width,height,true))
      if(process.env.SIZES!=='touch'){
        entry.step='title'
        entry.title=await title(page,id)
      }
      if(process.env.SIZES!=='title'){
        const cdp=await ctx.newCDPSession(page)
        await journey(page,cdp,entry)
      }else entry.step='passed'
      console.log(id,entry.step,entry.controls.length+' controls',entry.controls.flatMap(c=>c.swipes).length+' physical swipes')
    }catch(error){
      report.errors.push({id,step:entry.step,error:error.stack})
      console.error(id,entry.step,error.message)
      await (page&&shot(page,id+'-failure').catch(()=>{}))
    }finally{
      await ctx?.close()
    }
  }
  if(process.env.SCANS!=='0'||!['0','title'].includes(process.env.SIZES)){
    const {page,ctx}=await openPage(390,844,false)
    try {
      if(!['0','title'].includes(process.env.SIZES))report.optics=await optics(page)
      if(process.env.SCANS!=='0')await scan(page)
    }catch(error){
      report.errors.push({where:'optics or kind coverage',error:error.stack})
      console.error(error.stack)
      await shot(page,'smoke-failure').catch(()=>{})
    }finally{
      await ctx.close()
    }
  }
}catch(error){
  report.errors.push({error:error.stack})
  console.error(error.stack)
}finally{
  await browser.close()
  await writeFile(resolve(base,'matrix.json'),JSON.stringify(report,null,2))
}
if(report.errors.length)process.exitCode=1
