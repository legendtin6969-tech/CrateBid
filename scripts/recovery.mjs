// Manual browser storage policy, keyboard shortcuts and a lost WebGL context.
// No test-only game API is available on this offline build.
import {launchBrowser} from './browser.mjs'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readBackup} from '../src/game/save.js'
const browser=await launchBrowser()
const page=await browser.newPage({viewport:{width:1067,height:720},acceptDownloads:true})
const root=resolve(process.env.SCREENSHOTS??'.test-output/current/recovery')
await mkdir(root,{recursive:true})
const errors=[],checks={}
page.setDefaultTimeout(9500)
page.on('pageerror',e=>errors.push(e.message))
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected request')})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
await page.addInitScript(()=>{
  Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage unavailable','SecurityError')}})
})
const press=key=>page.keyboard.press(key)
const phase=async name=>page.locator('#app[data-phase="'+name+'"]').waitFor()
const click=async name=>page.locator('[data-do="'+name+'"]:visible').last().click()
const lose=async()=>{
  const ok=await page.evaluate(()=>{
    const ext=document.getElementById('world').getContext('webgl2')?.getExtension('WEBGL_lose_context')
    if(!ext)return false
    window.lostContext=ext
    ext.loseContext()
    return true
  })
  assert.ok(ok,'loss simulation unavailable')
  await page.locator('#boot:not(.hidden)').waitFor()
}
const restore=async()=>{
  await page.evaluate(()=>window.lostContext.restoreContext())
  await page.locator('#boot.hidden').waitFor({state:'attached'})
  await page.locator('#boot').waitFor({state:'hidden'})
  assert.equal(await page.evaluate(()=>typeof window.lostContext),'object','page reloaded on recovery')
}
try{
  await page.goto(pathToFileURL(resolve('dist/index.html')).href)
  await page.locator('#boot.hidden').waitFor({state:'attached',timeout:22000})
  await click('preferences')
  assert.match(await page.locator('#save-hint').innerText(),/未开放存档/)
  await press('Escape')
  checks.blockedStorage=true
  await click('start-menu')
  await page.locator('#seed').fill('YARDQA0')
  await click('seed');await click('role-start');await phase('manifest');await press('Space');await phase('inspect')
  await click('docket');await click('read-waybill');await click('read-transfer');await click('resume')
  await click('evaluate');await phase('evaluate')
  await page.locator('#estimate').fill('520')
  await page.locator('#field-note').fill('先核对换封记录')
  await page.locator('#field-note').blur()
  await press('Space');await phase('auction')
  await page.waitForSelector('.rival.leading')
  await press('j')
  await page.waitForSelector('.price-plate.winning')
  await lose()
  const [rescue]=await Promise.all([page.waitForEvent('download'),page.locator('#rescue').click()])
  const pending=readBackup(await readFile(await rescue.path(),'utf8'))
  assert.equal(pending.schema,3)
  assert.equal(pending.active.phase,'auction')
  assert.equal(pending.active.auction.leader,'you')
  assert.equal(pending.active.auction.log.at(-1).leap,true)
  assert.equal(pending.active.estimate,520)
  assert.equal(pending.active.note,'先核对换封记录')
  assert.deepEqual(pending.active.documents,['waybill','transfer'])
  await page.waitForTimeout(Math.ceil(pending.active.auction.left*1000)+200)
  assert.equal(await page.locator('#app').getAttribute('data-phase'),'auction','bidding continued without a picture')
  const exportRescue=async()=>{
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#rescue').click()])
    return readBackup(await readFile(await download.path(),'utf8'))
  }
  assert.deepEqual(await exportRescue(),pending,'auction time or money changed while context was lost')
  checks.auctionFreeze=true
  await page.screenshot({path:resolve(root,'rescue.png')})
  await restore()
  await page.waitForSelector('.sheet-pause')
  console.log('Auction paused, rescue save available, context restored')
  await page.screenshot({path:resolve(root,'paused.png')})
  await press('Escape')
  for(let i=0;i<14;i++){
    const action=await page.waitForFunction(()=>{
      const phase=document.getElementById('app').dataset.phase
      if(phase==='uncover')return 'uncover'
      const bid=document.querySelector('button[data-do="bid"]')
      return phase==='auction'&&bid&&!bid.disabled?'bid':false
    })
    if(await action.jsonValue()==='uncover')break
    await click('bid')
  }
  await phase('uncover')
  await press('Space');await phase('inventory')
  await click('skip-items')
  await phase('settled')
  await click('book');await click('item-'+pending.active.lot.kind)
  await page.locator('.craft-item').click()
  await page.waitForTimeout(400)
  await lose();await page.waitForTimeout(500);await restore()
  checks.galleryBytes=await page.locator('#showpiece').evaluate(c=>c.toDataURL().length)
  assert.ok(checks.galleryBytes>4500)
  await page.screenshot({path:resolve(root,'restored-gallery.png')})
  await press('Escape');await press('Escape')
  await click('preferences')
  const [download]=await Promise.all([page.waitForEvent('download'),click('export-save')])
  const d=readBackup(await readFile(await download.path(),'utf8'))
  const row=d.active.history[0]
  assert.equal(d.active.history.length,1)
  assert.equal(row.winner,'you')
  assert.equal(row.estimate,pending.active.estimate)
  assert.equal(row.note,pending.active.note)
  assert.deepEqual(row.bids.slice(0,pending.active.auction.log.length),pending.active.auction.log)
  assert.equal(row.profit,row.sale-row.expenses-row.price)
  assert.equal(d.active.cash,pending.active.cash+row.profit)
  checks.settlement={winner:row.winner,price:row.price,profit:row.profit,balance:d.active.cash}
  assert.deepEqual(errors,[])
  console.log('Blocked storage, keyboard, frozen auction clock, gallery restoration and schema 3 backup passed',checks)
}catch(e){
  console.error(errors)
  errors.push(e.message)
  await page.screenshot({path:resolve(root,'error.png')}).catch(()=>{})
  throw e
}finally{
  await browser.close()
  await writeFile(resolve(root,'report.json'),JSON.stringify({build:'dist/index.html',checks,errors},null,2)+'\n')
}
