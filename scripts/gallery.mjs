// Exercise the same catalogue controls and WebGL offscreen renderer as a player.
// This single browser context contains a temporary, fully collected test album.
import {launchBrowser} from './browser.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {bundle} from './build.mjs'
import {TYPES} from '../src/game/catalog.js'

const root=resolve(process.env.SCREENSHOTS??'.test-output/current/main-gallery')
await mkdir(root,{recursive:true})
const browser=await launchBrowser()
const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true})
const errors=[],report=[],budgets=[]
assert.equal(Object.keys(TYPES).length,27)
page.on('pageerror',e=>errors.push(e.stack))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
try{
  const body=await bundle(true)
  await page.route('http://127.0.0.1:4317/',route=>route.fulfill({status:200,contentType:'text/html',body}))
  await page.goto('http://127.0.0.1:4317/')
  await page.waitForSelector('#boot.hidden',{state:'attached'})
  await page.evaluate(keys=>{
    for(const kind of keys)game.data.collection[kind]={grade:3,best:400,count:4,marks:[0,1,2,3],stamps:1}
    show('book')
    window.proofs=[0,1].map(()=>{
      const view=document.createElement('canvas')
      view.width=4*217;view.height=Math.min(7,keys.length)*155
      return view
    })
  },Object.keys(TYPES))
  const slots=page.locator('.collectible img')
  assert.equal(await slots.count(),Object.keys(TYPES).length)
  for(let i=0;i<await slots.count();i++){
    await slots.nth(i).scrollIntoViewIfNeeded()
    await page.waitForFunction(i=>document.querySelectorAll('.collectible img')[i].naturalWidth===350,i,{timeout:6000})
  }
  await slots.first().scrollIntoViewIfNeeded()
  assert.equal(await slots.evaluateAll(nodes=>nodes.filter(img=>img.naturalHeight===250).length),Object.keys(TYPES).length)
  console.log('all lazy album thumbnails loaded and retained')
  const original=await page.evaluate(()=>{show('item-chair-0');return document.getElementById('showpiece').toDataURL()})
  for(const [index,[kind,t]] of Object.entries(TYPES).entries()) {
    const row=index%7
    if(row===0)await page.evaluate(count=>{
      for(const sheet of proofs)sheet.height=Math.min(7,count)*155
    },Object.keys(TYPES).length-index)
    await page.evaluate(k=>show('item-'+k+'-0'),kind)
    const item=page.locator('#showpiece')
    const fronts=[],details=[]
    for(const side of [0,1]){
      const shots=side?details:fronts
      if(side)await page.locator('.craft-item').tap()
      for(let i=0;i<4;i++){
      if(i||side)await page.locator('.grades button').nth(i).tap()
      assert.equal(await item.getAttribute('data-grade'),String(i))
      const shot=await item.evaluate((node,{label,row,i,side})=>{
        const sheet=proofs[side]
        const data=node.getContext('2d').getImageData(0,0,node.width,node.height).data
        const c=sheet.getContext('2d'),x=i*217,y=row*155
        c.fillStyle=i%2?'#183143':'#112536'
        c.fillRect(x,y,217,155);c.drawImage(node,x,y,217,139)
        c.fillStyle='#f4de91';c.font='bold 12px sans-serif';c.textAlign='center'
        c.fillText(label,x+108,y+149)
        window.lastShots??=[]
        if(i===0)lastShots.length=0
        let painted=0
        const changes=lastShots.map(()=>0)
        for(let j=0;j<data.length;j+=4){
          if(data[j+3]>40)painted++
          for(let n=0;n<lastShots.length;n++){
            const old=lastShots[n]
            if(Math.abs(old[j]-data[j])+Math.abs(old[j+1]-data[j+1])+Math.abs(old[j+2]-data[j+2])+Math.abs(old[j+3]-data[j+3])>32)changes[n]++
          }
        }
        lastShots.push(data)
        return {painted,changes}
      },{label:t.grades[i],row,i,side})
      assert.ok(shot.painted>3000,'blank or tiny '+kind+i)
      shots.push(shot)
      }
    }
    const fingerprint=()=>item.evaluate(n=>n.toDataURL().slice(-20000))
    const a=await fingerprint()
    await item.press('ArrowRight')
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())))
    const b=await fingerprint()
    await page.locator('.display-case .zoom-item').tap()
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())))
    const c=await fingerprint()
    assert.notEqual(a===b,true,'rotation failed '+kind)
    assert.notEqual(c===b,true,'zoom failed '+kind)
    await page.locator('.grades button').first().tap()
    assert.equal(await page.locator('.display-case .zoom-item').getAttribute('aria-pressed'),'true')
    const distance=Math.min(...fronts.flatMap((s,i)=>s.changes.map((v,j)=>Math.max(v,details[i].changes[j]))))
    report.push({kind,fronts,details,distance})
    const memory=await page.evaluate(()=>modelBudget())
    assert.ok(memory.bytes<=memory.budget)
    assert.equal(memory.pins,2)
    budgets.push(memory)
    console.log(kind,'min change',distance,'min mark area',Math.min(...details.map(s=>s.painted)))
    if(!distance)errors.push('no visible difference for '+kind)
    if(row===6||index===Object.keys(TYPES).length-1){
      for(const side of [0,1]){
        const jpg=await page.evaluate(i=>proofs[i].toDataURL('image/jpeg',.94).split(',')[1],side)
        await writeFile(resolve(root,(side?'mark-':'proof-')+Math.floor(index/7)+'.jpg'),Buffer.from(jpg,'base64'))
      }
    }
  }
  const after=await page.evaluate(()=>{show('item-chair-0');return document.getElementById('showpiece').toDataURL()})
  assert.ok(original===after,'recreated model changed its rendering')
  const last=await page.evaluate(()=>{show();return modelBudget()})
  assert.equal(last.pins,1)
  assert.ok(last.evicted>0)
  console.log('model cache after full gallery',last,'identical rebuild passed')
}finally{
  await browser.close()
  await writeFile(resolve(root,'report.json'),JSON.stringify({build:'source dev bundle',kinds:report.length,errors,report,budgets},null,2))
}
assert.deepEqual(errors,[])
