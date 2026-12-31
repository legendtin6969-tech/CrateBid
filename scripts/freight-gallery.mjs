// Exercise the shipped viewer with an isolated, fully collected schema 3 save.
import {launchBrowser} from './browser.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {ACCESSORIES} from '../src/game/catalog.js'
import {profile} from '../src/game/rules.js'
import {STORAGE_KEY} from '../src/game/save.js'
const apple=process.env.BROWSER==='webkit',id=apple?'webkit':'chrome'
const out=process.env.SCREENSHOTS??'.test-output/current/freight-gallery'
await mkdir(out,{recursive:true})
const browser=await launchBrowser(apple)
const errors=[],views=[]
assert.equal(Object.keys(ACCESSORIES).length,13)
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
 p.setDefaultTimeout(12000)
 const d=profile()
 for(const [k,names] of Object.entries(ACCESSORIES))names.forEach((_,i)=>d.freight[k+'-'+i]=i+1)
 d.motion=false
 await p.addInitScript(({key,d})=>localStorage.setItem(key,JSON.stringify(d)),{key:STORAGE_KEY,d})
 await p.goto(pathToFileURL(resolve('dist/index.html')).href)
 await p.waitForSelector('#boot.hidden',{state:'attached'})
 const tap=id=>p.locator('[data-do="'+id+'"]:visible').last().tap()
 await tap('book')
 await p.locator('.freight-album summary').tap()
 await p.evaluate(n=>{
   window.views=document.createElement('canvas')
   views.width=4*192;views.height=n*140
 },Object.keys(ACCESSORIES).length)
 assert.equal(await p.locator('.freight-entry').count(),Object.values(ACCESSORIES).flat().length)
 let row=0
 for(const [kind,names] of Object.entries(ACCESSORIES)){
   const first=p.locator('.freight-entry[data-do="item-'+kind+'-0"]')
   await first.scrollIntoViewIfNeeded()
   await p.waitForFunction(kind=>document.querySelector('.freight-entry[data-do="item-'+kind+'-0"] img').naturalWidth===154,kind)
   if(kind==='alarm'){
     await p.locator('.freight-album summary').evaluate(n=>n.scrollIntoView({block:'start'}))
     await p.waitForTimeout(520)
     await p.screenshot({path:out+'/'+id+'-shelf.jpg',quality:92})
   }
   await first.tap()
   const item=p.locator('#showpiece')
   for(const [i,name] of names.entries()){
     if(i)await tap('item-'+kind+'-'+i)
     assert.equal(await p.locator('.small-piece h2').innerText(),name)
     assert.match(await p.locator('.small-piece h2 + p').innerText(),new RegExp((i+1)+' 件'))
     assert.equal(await item.getAttribute('data-grade'),String(i))
     const data=await item.evaluate((node,{i,row,name})=>{
       const c=views.getContext('2d'),x=i*192,y=row*140
       c.fillStyle=i%2?'#253f55':'#152d41';c.fillRect(x,y,192,140);c.drawImage(node,x,y,192,123)
       c.textAlign='center';c.fillStyle='#ffe299';c.font='bold 12px sans-serif';c.fillText(name,x+96,y+132)
       const {width:w,height:h}=node,rgba=node.getContext('2d').getImageData(0,0,w,h).data
       let painted=0,edge=0
       if(!i)window.prev=[]
       const changes=prev.map(()=>0)
       for(let a=0;a<rgba.length;a+=4){
         if(rgba[a+3]>80){
           painted++
           const px=a/4%w,py=Math.floor(a/4/w)
           if(px<1||px>=w-1||py<1||py>=h-1)edge++
         }
         prev.forEach((v,j)=>{
           if(Math.abs(v[a]-rgba[a])+Math.abs(v[a+1]-rgba[a+1])+Math.abs(v[a+2]-rgba[a+2])+Math.abs(v[a+3]-rgba[a+3])>16)changes[j]++
         })
       }
       prev.push(rgba)
       return {painted,edge,changes}
     },{i,row,name})
     views.push({kind,i,...data})
     if(data.painted<2000||data.edge||data.changes.some(n=>n<50))errors.push({kind,i,...data})
   }
   const paint=()=>item.evaluate(c=>c.toDataURL())
   const before=await paint()
   await item.press('ArrowRight');await p.waitForTimeout(135)
   const after=await paint()
   assert.ok(before!==after,kind+' rotation failed')
   await p.locator('.zoom-item').tap();await p.waitForTimeout(135)
   assert.ok(after!==await paint(),kind+' zoom failed')
   if(['key','lantern','record'].includes(kind))await p.screenshot({path:out+'/'+id+'-'+kind+'-detail.jpg',quality:92})
   await p.locator('.sheet-item .prev').tap()
   await p.waitForSelector('.freight-album[open]')
   assert.ok(await first.evaluate(n=>{
     const f=n.closest('.sheet').getBoundingClientRect(),b=n.getBoundingClientRect()
     return b.bottom>f.top&&b.top<f.bottom
   }),kind+' return should restore the shelf position')
   console.log('Checked',kind)
   row++
 }
 const sheet=await p.evaluate(()=>views.toDataURL('image/jpeg',.95).split(',')[1])
 await writeFile(out+'/'+id+'-assortment.jpg',Buffer.from(sheet,'base64'))
 assert.deepEqual(errors,[])
} catch(e){errors.push(e.message.slice(0,640));throw e}
finally{
 await writeFile(out+'/'+id+'-small-gallery.json',JSON.stringify({build:'dist/index.html',schema:3,kinds:new Set(views.map(v=>v.kind)).size,views,errors},null,2)+'\n')
 await browser.close()
}
