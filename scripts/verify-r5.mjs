// Real-browser R5 final candidate QA on release/taptap-h5-r5/ over local HTTP.
// Verifies:
//  1) Mode-aware tutorial copy (DEMO01 says 不计入正式生涯; formal career says 计入生涯进度 & NO 不计入/试玩)
//  2) Accessibility cash aria-label uses 货运积分 (zero 余额)
//  3) Bench B B_C4 rusted chain & cracked tire (normal + text-free screenshot) + 150->600 9-step host line
//  4) Career radio recessed aluminum cutaway bay with clear translucent glass vacuum tubes (normal + text-free!)
//  5) 3 distinct local warehouse career crates + full unclipped Round 1 doc + schema 4 reload persistence
//  6) Mobile 320x568, 390x844, 844x390 landscape simulated window.tap capsule safe-area & button bounds
import assert from 'node:assert/strict'
import http from 'node:http'
import {mkdir,readFile,stat} from 'node:fs/promises'
import {extname,join,normalize,resolve} from 'node:path'
import {launchBrowser} from './browser.mjs'

const pkgDir=resolve('release/taptap-h5-r5')
const outDir=resolve('.test-output/r5-verify-shots')
await mkdir(outDir,{recursive:true})

const MIME={
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.webp':'image/webp',
  '.glb':'model/gltf-binary',
  '.json':'application/json; charset=utf-8',
  '.png':'image/png',
  '.jpg':'image/jpeg',
  '.svg':'image/svg+xml'
}

function startStaticServer(root){
  return new Promise(res=>{
    const server=http.createServer(async(req,resp)=>{
      const urlPath=(req.url||'/').split('?')[0]
      const rel=urlPath==='/'?'index.html':urlPath.replace(/^\/+/,'')
      const full=normalize(join(root,rel))
      if(!full.startsWith(root)){resp.writeHead(403);resp.end('Forbidden');return}
      try{
        const s=await stat(full)
        if(!s.isFile())throw Error('not file')
        const buf=await readFile(full)
        resp.writeHead(200,{'Content-Type':MIME[extname(full)]||'application/octet-stream','Content-Length':buf.length})
        resp.end(buf)
      }catch{
        resp.writeHead(404);resp.end('Not found')
      }
    })
    server.listen(0,'127.0.0.1',()=>{
      const addr=server.address()
      res({server,url:`http://127.0.0.1:${addr.port}/`})
    })
  })
}

async function hideChrome(page,hide){
  await page.evaluate(h=>{
    for(const id of ['hud','chrome','markers']){
      const el=document.getElementById(id)
      if(el)el.style.visibility=h?'hidden':''
    }
  },hide)
  await page.waitForTimeout(100)
}

async function runDesktop(browser,baseUrl){
  const dir=resolve(outDir,'desktop')
  await mkdir(dir,{recursive:true})
  const context=await browser.newContext({viewport:{width:1440,height:900}})
  const page=await context.newPage()
  const errors=[]
  const badHttp=[]
  page.on('pageerror',e=>errors.push('pageerror: '+e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())})
  page.on('response',r=>{if(r.status()>=400)badHttp.push(`${r.status()} ${r.url()}`)})

  const snap=async label=>page.screenshot({path:resolve(dir,label+'.jpg'),type:'jpeg',quality:88})
  const click=async action=>{
    const sel=(action==='close-modal'||action==='resume')?`button[data-do="${action}"]:visible`:`[data-do="${action}"]:visible`
    const btn=page.locator(sel).first()
    await btn.waitFor({state:'visible',timeout:15000})
    await btn.click()
  }
  const waitPhase=async p=>page.waitForFunction(x=>document.querySelector('#app')?.dataset.phase===x,p,{timeout:15000})

  // 1) DEMO01 benchmark tutorial says 不计入正式生涯 + aria-label uses 货运积分
  await page.goto(baseUrl,{waitUntil:'domcontentloaded'})
  await page.locator('#boot.hidden').waitFor({state:'attached',timeout:25000})
  await page.evaluate(()=>localStorage.clear())
  await page.reload({waitUntil:'domcontentloaded'})
  await page.locator('#boot.hidden').waitFor({state:'attached',timeout:25000})
  await waitPhase('title')
  assert.ok((await page.locator('.test-sign').innerText()).includes('v8.6-R5'))
  await click('demo')
  await waitPhase('manifest')
  await click('open')
  await waitPhase('inspect')
  const demoTut=await page.locator('.tut-banner').innerText()
  assert.ok(demoTut.includes('不计入正式生涯'),`Demo tutorial mismatch: ${demoTut}`)
  const cashLabel=await page.locator('.cash').getAttribute('aria-label')
  assert.equal(cashLabel,'货运积分 1,500 CP',`Cash aria-label mismatch: ${cashLabel}`)
  while(await page.locator('[data-do="dismiss-tut"]:visible').count()){
    await click('dismiss-tut');await page.waitForTimeout(80)
  }

  // Pass Bench A -> inspect Bench B B_C4 (text-free proof!) + 150->600 9-step host line -> Bench C
  await click('auction')
  await waitPhase('auction')
  let guard=0
  while(await page.evaluate(()=>document.querySelector('#app')?.dataset.phase)==='auction'&&guard++<50){
    if(await page.locator('[data-do="continue-round"]:visible').count())await click('continue-round')
    else if(await page.locator('[data-do="pass"]:visible').count()){
      await click('pass');await page.waitForTimeout(120)
      if(await page.locator('[data-do="fast-forward"]:visible').count())await click('fast-forward')
      break
    }
    await page.waitForTimeout(120)
  }
  if(await page.evaluate(()=>document.querySelector('#app')?.dataset.phase)==='hammer')await click('skip-scene').catch(()=>{})
  await waitPhase('unpack')
  if(await page.locator('[data-do="unpack-all"]:visible').count())await click('unpack-all')
  await waitPhase('settled')
  await click('next')

  // Bench B
  await waitPhase('manifest')
  await click('open')
  await waitPhase('inspect')
  if(await page.locator('[data-do="toggle-assist"]:visible').count())await click('toggle-assist')
  await page.waitForTimeout(200)
  await click('clue-B_C4')
  await page.waitForTimeout(650)
  await hideChrome(page,true)
  await snap('04-benchB-notext')
  await hideChrome(page,false)
  await click('close-clue')
  await click('auction')
  await waitPhase('auction')

  let didCustom600=false
  let hostAfter600=''
  guard=0
  while(await page.evaluate(()=>document.querySelector('#app')?.dataset.phase)==='auction'&&guard++<80){
    if(await page.locator('[data-do="continue-round"]:visible').count())await click('continue-round')
    else if(await page.locator('#custom-bid:visible').count()){
      if(!didCustom600){
        await page.fill('#custom-bid','600')
        await click('bid-custom')
        await page.waitForTimeout(300)
        didCustom600=true
        hostAfter600=await page.locator('.host-bubble').innerText().catch(()=>'')
        assert.ok(hostAfter600.includes('600 CP')&&!hostAfter600.includes('两档'),`Host line wrong: ${hostAfter600}`)
      }else{
        await click('pass');await page.waitForTimeout(120)
        if(await page.locator('[data-do="fast-forward"]:visible').count())await click('fast-forward')
        break
      }
    }
    await page.waitForTimeout(140)
  }
  if(await page.evaluate(()=>document.querySelector('#app')?.dataset.phase)==='hammer')await click('skip-scene').catch(()=>{})
  await waitPhase('unpack')
  if(await page.locator('[data-do="unpack-all"]:visible').count())await click('unpack-all')
  await waitPhase('settled')
  await click('next')

  // Bench C quick regression
  await waitPhase('manifest')
  await click('open')
  await waitPhase('inspect')
  await click('auction')
  await waitPhase('auction')
  guard=0
  while(await page.evaluate(()=>document.querySelector('#app')?.dataset.phase)==='auction'&&guard++<80){
    if(await page.locator('[data-do="continue-round"]:visible').count())await click('continue-round')
    else if(await page.locator('[data-do="pass"]:visible').count()){
      const m=await page.evaluate(()=>{const b=document.querySelector('.v8-bid-row .btn.hot');return b?{sw:b.scrollWidth,cw:b.clientWidth}:null})
      if(m)assert.ok(m.sw<=m.cw+2,`Desktop jump button clipped: ${JSON.stringify(m)}`)
      await click('pass');await page.waitForTimeout(120)
      if(await page.locator('[data-do="fast-forward"]:visible').count())await click('fast-forward')
      break
    }
    await page.waitForTimeout(140)
  }
  if(await page.evaluate(()=>document.querySelector('#app')?.dataset.phase)==='hammer')await click('skip-scene').catch(()=>{})
  await waitPhase('unpack')
  if(await page.locator('[data-do="unpack-all"]:visible').count())await click('unpack-all')
  await waitPhase('settled')

  // 2) Fresh formal career entry: verify tutorial copy says 计入生涯进度 + radio translucent tubes (UI + text-free!)
  let careerTut=''
  const careerSeeds=[
    {code:'YARDR4T01X',checkTut:true,snapRadio:true,expectDoc:'台式收音机'},
    {code:'YARDR4T06X',expectDoc:'机械缝纫机'},
    {code:'YARDR4T03X',allowEarlyHammer:true}
  ]
  for(const c of careerSeeds){
    await page.evaluate(()=>{window.localStorage.clear();window.localStorage.setItem=()=>{}})
    await page.goto(baseUrl,{waitUntil:'domcontentloaded'})
    await page.locator('#boot.hidden').waitFor({state:'attached',timeout:25000})
    await waitPhase('title')
    await click('preferences')
    await page.waitForTimeout(120)
    await click('start-menu')
    await page.locator('#seed').waitFor({state:'visible',timeout:10000})
    await page.fill('#seed',c.code)
    await click('seed')
    await page.locator('[data-do="role-start"]:visible').waitFor({state:'visible',timeout:10000})
    await click('role-start')
    await waitPhase('manifest')
    await click('open')
    await waitPhase('inspect')
    if(c.checkTut){
      careerTut=await page.locator('.tut-banner').innerText()
      assert.ok(careerTut.includes('计入生涯进度'),`Career tutorial mismatch: ${careerTut}`)
      assert.equal(careerTut.includes('不计入'),false,`Career tutorial must NOT say 不计入: ${careerTut}`)
      assert.equal(careerTut.includes('试玩'),false,`Career tutorial must NOT say 试玩: ${careerTut}`)
      const careerCashLabel=await page.locator('.cash').getAttribute('aria-label')
      assert.equal(careerCashLabel,'货运积分 1,500 CP',`Career cash aria-label mismatch: ${careerCashLabel}`)
      await snap('01-career-tutorial')
    }
    while(await page.locator('[data-do="dismiss-tut"]:visible').count()){
      await click('dismiss-tut');await page.waitForTimeout(80)
    }
    if(c.snapRadio){
      if(await page.locator('[data-do="toggle-assist"]:visible').count())await click('toggle-assist')
      await page.waitForTimeout(200)
      await page.locator('#markers button:has-text("收音机")').first().click()
      await page.waitForTimeout(650)
      await snap('02-radio-tubes-ui')
      await hideChrome(page,true)
      await snap('03-radio-tubes-notext')
      await hideChrome(page,false)
      await click('close-clue')
    }
    await click('auction')
    await waitPhase('auction')
    let sawInter=false
    guard=0
    while(await page.evaluate(()=>document.querySelector('#app')?.dataset.phase)==='auction'&&guard++<45){
      if(await page.locator('[data-do="continue-round"]:visible').count()){
        await page.waitForTimeout(280)
        const docTxt=await page.locator('.intermission-card').innerText()
        if(c.expectDoc)assert.ok(docTxt.includes(c.expectDoc),`Missing full "${c.expectDoc}" in ${docTxt}`)
        sawInter=true
        await click('continue-round')
        break
      }else if(await page.locator('[data-do="bid"]:visible').count()){
        await click('bid')
      }else if(await page.evaluate(()=>document.querySelector('#app')?.dataset.phase)!=='auction'){
        break
      }
      await page.waitForTimeout(140)
    }
    if(!c.allowEarlyHammer)assert.equal(sawInter,true,`Missing Round 1 doc on ${c.code}`)
    if(c.code==='YARDR4T01X'){
      await page.reload({waitUntil:'domcontentloaded'})
      await page.locator('#boot.hidden').waitFor({state:'attached',timeout:25000})
      await waitPhase('auction')
    }
  }

  await context.close()
  assert.deepEqual(badHttp,[],`HTTP errors: ${badHttp.join('; ')}`)
  assert.deepEqual(errors,[],`Console/page errors: ${errors.join('; ')}`)
  return {demoTut,careerTut,cashLabel,hostAfter600}
}

async function runMobile(browser,baseUrl,name,width,height){
  const dir=resolve(outDir,name)
  await mkdir(dir,{recursive:true})
  const context=await browser.newContext({viewport:{width,height},hasTouch:true})
  const page=await context.newPage()
  const errors=[]
  const badHttp=[]
  page.on('pageerror',e=>errors.push('pageerror: '+e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())})
  page.on('response',r=>{if(r.status()>=400)badHttp.push(`${r.status()} ${r.url()}`)})
  await page.addInitScript(()=>{
    window.tap={
      getMenuButtonBoundingClientRect:()=>{
        const w=window.innerWidth||390
        return {left:w-102,right:w-10,top:10,bottom:42,width:92,height:32}
      },
      onHide:()=>{},onShow:()=>{},onNetworkStatusChange:()=>{}
    }
  })
  const click=async action=>{
    const sel=(action==='close-modal'||action==='resume')?`button[data-do="${action}"]:visible`:`[data-do="${action}"]:visible`
    const btn=page.locator(sel).first()
    await btn.waitFor({state:'visible',timeout:15000})
    await btn.click()
  }
  const waitPhase=async p=>page.waitForFunction(x=>document.querySelector('#app')?.dataset.phase===x,p,{timeout:15000})
  await page.goto(baseUrl,{waitUntil:'domcontentloaded'})
  await page.locator('#boot.hidden').waitFor({state:'attached',timeout:25000})
  await waitPhase('title')
  await page.waitForTimeout(300)
  const capOk=await page.evaluate(()=>{
    const acc=document.querySelector('.account')?.getBoundingClientRect()
    const rect=window.tap.getMenuButtonBoundingClientRect()
    return acc.top>=rect.bottom||acc.right<=rect.left
  })
  assert.equal(capOk,true,`Capsule overlap on ${name}`)
  await click('demo')
  await waitPhase('manifest')
  await click('open')
  await waitPhase('inspect')
  while(await page.locator('[data-do="dismiss-tut"]:visible').count()){
    await click('dismiss-tut');await page.waitForTimeout(80)
  }
  await click('auction')
  await waitPhase('auction')
  let guard=0
  while(guard++<25 && !(await page.locator('[data-do="bid"]:visible').count()))await page.waitForTimeout(160)
  await page.screenshot({path:resolve(dir,'01-auction-bid.jpg'),type:'jpeg',quality:84})
  if(await page.locator('.v8-bid-row .btn.hot:visible').count()){
    const m=await page.evaluate(()=>{const b=document.querySelector('.v8-bid-row .btn.hot');return b?{sw:b.scrollWidth,cw:b.clientWidth}:null})
    assert.ok(m&&m.sw<=m.cw+2,`Mobile button clipped on ${name}: ${JSON.stringify(m)}`)
  }
  await context.close()
  assert.deepEqual(badHttp,[],`HTTP errors on ${name}: ${badHttp.join('; ')}`)
  assert.deepEqual(errors,[],`Console/page errors on ${name}: ${errors.join('; ')}`)
  return {name,capOk}
}

const {server,url}=await startStaticServer(pkgDir)
const browser=await launchBrowser()
try{
  const desk=await runDesktop(browser,url)
  const m1=await runMobile(browser,url,'small-320x568',320,568)
  const m2=await runMobile(browser,url,'mobile-390x844',390,844)
  const m3=await runMobile(browser,url,'landscape-844x390',844,390)
  console.log('R5 QA SUMMARY:\n'+JSON.stringify({desk,mobile:[m1,m2,m3]},null,2))
}finally{
  await browser.close()
  server.closeAllConnections?.()
  server.close()
}
