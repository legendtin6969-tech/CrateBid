// Renders the actual collection and dock meshes without changing saves or building the release.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {build} from 'esbuild'
import {launchBrowser} from './browser.mjs'
import {NEW_TYPES} from '../src/game/stock.js'

const output=process.env.STOCK_OUT??'docs/stock'
await mkdir(output,{recursive:true})
const browser=await launchBrowser(process.env.BROWSER==='webkit')
const viewport={width:390,height:844}
const context=await browser.newContext({viewport,hasTouch:true,deviceScaleFactor:1,isMobile:true})
const page=await context.newPage()
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
page.on('console',event=>{if(event.type()==='error')errors.push(event.text())})
const report={viewport,tool:process.env.BROWSER==='webkit'?'WebKit':'Chromium',errors,assets:[],peeks:[]}
const origins=Object.fromEntries(Object.entries(NEW_TYPES).map(([kind,type])=>[kind,type.port]))

const entry=`
import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {displayCase,portrait} from './src/world/portrait.js'
import {createLot} from './src/world/lot.js'
import {makeCargo,cargoLayout} from './src/world/props.js'
import {makeContainer} from './src/world/container.js'
import {packingFrame} from './src/world/props.js'
import {disposeTree} from './src/world/geometry.js'

const canvas=document.querySelector('canvas')
const r=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
r.setSize(390,844,false)
r.toneMapping=T.ACESFilmicToneMapping
r.toneMappingExposure=1.075
const generator=new T.PMREMGenerator(r)
const env=new RoomEnvironment()
const reflections=generator.fromScene(env,.035).texture
generator.dispose()
env.dispose()
const world={r,reflections}
const scene=new T.Scene()
scene.background=new T.Color(0x17212a)
scene.environment=reflections
scene.environmentIntensity=.28

scene.add(new T.HemisphereLight(0xd9e5f5,0xdac7ab,.65))
const sun=new T.DirectionalLight(0xffe3bf,2.7)
sun.position.set(-6.75,6.2,4.86)
scene.add(sun,sun.target)
const fill=new T.SpotLight(0xffddb4,350,18,.15,.55,2)
scene.add(fill,fill.target)

const container=makeContainer(scene)
const cargo=makeCargo(scene)
const guard=packingFrame(scene)
container.setOpen(1)

const ray=new T.Raycaster()
const cam=new T.PerspectiveCamera(43,390/844,.092,215)
let lot
let active
function collectMeshes(roots) {
  const meshes=[]
  for(const root of roots)root.traverseVisible(o=>{
    if(o.isMesh&&!o.material.transparent){
      o.geometry.computeBoundingBox()
      meshes.push(o)
    }
  })
  return meshes
}
function stageLot(kind,grade,theme,port) {
  if(active?.kind!==kind||active?.grade!==grade){
    if(lot){
      lot.item.removeFromParent()
      lot.release()
      disposeTree(lot.holder)
    }
    lot=createLot(scene,kind,false,grade,1)
  }
  const facts={kind,seed:'stock-cover-0',manifest:{port,source:''},first:theme==='garage',training:theme==='theatre'}
  if(theme.startsWith('mixed-')){
    for(let i=0;i<200;i++){
      facts.seed='stock-cover-'+i
      if(cargoLayout(facts)===theme)break
    }
  }
  cargo.select(facts)
  cargo.deck.position.x=lot.holder.position.x
  guard.holder.visible=theme.startsWith('mixed-')
  active={kind,grade,theme}
  scene.updateMatrixWorld(true)
}

function gradeDelta(a,b){
  let pixels=0
  for(let i=0;i<a.length;i+=4){
    let sum=0
    for(let j=0;j<4;j++)sum+=Math.abs(a[i+j]-b[i+j])
    if(sum>24)pixels++
  }
  return pixels
}
window.cards=async pairs=>{
  const w=282,h=228,sheet=document.createElement('canvas')
  sheet.width=4*w
  sheet.height=pairs.length*h
  const ctx=sheet.getContext('2d')
  const rows=[]
  for(const [index,[kind,type]] of pairs.entries()){
    const variants=[]
    for(let grade=0;grade<4;grade++){
      const image=new Image()
      image.src=portrait(world,kind,grade)
      await image.decode()
      const review=document.createElement('canvas')
      review.width=350
      review.height=250
      const g=review.getContext('2d')
      g.drawImage(image,0,0)
      const rgba=g.getImageData(0,0,350,250).data
      let pixels=0
      for(let i=3;i<rgba.length;i+=4)if(rgba[i]>40)pixels++
      variants.push({pixels,changes:variants.map(previous=>gradeDelta(rgba,previous.rgba)),rgba})
      const x=grade*w,y=index*h
      const fade=ctx.createLinearGradient(x,y,x,y+h)
      fade.addColorStop(0,'#233744')
      fade.addColorStop(1,'#111d29')
      ctx.fillStyle=fade
      ctx.fillRect(x,y,w,h-1)
      ctx.drawImage(image,x,y+9,w,w/image.width*image.height)
      ctx.fillStyle='#eae5d8'
      ctx.font='14px system-ui'
      ctx.textAlign='center'
      ctx.fillText(type.grades[grade],x+w/2,y+h-13)
    }
    rows.push({kind,variants:variants.map(({pixels,changes})=>({pixels,changes}))})
  }
  return {rows,jpeg:sheet.toDataURL('image/jpeg',.93)}
}
window.detail=kind=>{
  const wrapper=document.createElement('div')
  wrapper.innerHTML='<canvas width="350" height="250"></canvas><button class="zoom-item"><span></span></button><button class="craft-item"><span></span></button><p class="caption-item"></p>'
  const frame=wrapper.querySelector('canvas')
  frame.dataset.kind=kind
  frame.dataset.grade='3'
  const view=displayCase(world,frame,{kind,close:true,pitch:0,yaw:0,zoom:1})
  const pixels=frame.getContext('2d').getImageData(0,0,350,250).data
  let visible=0
  for(let i=3;i<pixels.length;i+=4)if(pixels[i]>40)visible++
  view.dispose()
  return {visible,caption:wrapper.querySelector('.caption-item').textContent,jpeg:frame.toDataURL('image/png')}
}

window.peek=({kind,grade,theme,port,side,shot})=>{
  stageLot(kind,grade,theme,port)
  const z=3.56/(390/844), x=side===0?.441:side*(z+1)*.339
  cam.position.set(x,1.548,z)
  cam.lookAt(-.013,1.469,0)
  cam.updateMatrixWorld(true)
  fill.position.copy(cam.position)
  fill.target.position.copy(lot.holder.position).setY(.56)
  const item=collectMeshes([lot.item])
  const barriers=collectMeshes([lot.tarp.group,cargo.front,container.shell,guard.holder])
  const bounds=new T.Box3().setFromObject(lot.item,true)
  const tarp=new T.Box3().setFromObject(lot.tarp.group,true)
  const silhouette=[]
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    silhouette.push(new T.Vector3(x,y,z).project(cam))
  }
  const [minX,minY,maxX,maxY]=[
    Math.min(...silhouette.map(p=>p.x)),Math.min(...silhouette.map(p=>p.y)),
    Math.max(...silhouette.map(p=>p.x)),Math.max(...silhouette.map(p=>p.y))
  ]
  const ndc=new T.Vector2()
  let hits=0,visible=0,highest=0
  const surfaces={}
  const grid=25
  for(let i=0;i<grid;i++)for(let j=0;j<grid;j++){
    ndc.set(T.MathUtils.lerp(minX,maxX,(i+.5)/grid),T.MathUtils.lerp(minY,maxY,(j+.5)/grid))
    ray.setFromCamera(ndc,cam)
    ray.far=Infinity
    const hit=ray.intersectObjects(item)[0]
    if(!hit)continue
    hits++
    ray.far=hit.distance-.001
    if(ray.intersectObjects(barriers).length)continue
    visible++
    const material=hit.object.material
    const surface=material.name||'#'+material.color.getHexString()
    surfaces[surface]=(surfaces[surface]??0)+1
    highest=Math.max(highest,hit.point.y-bounds.min.y)
  }
  if(shot)r.render(scene,cam)
  return {kind,grade,theme,side,hits,visible,highest,surfaces,
    height:lot.size.y,tarpClearance:tarp.max.y-bounds.max.y,
    containerClearance:1.385-Math.max(Math.abs(tarp.min.x),Math.abs(tarp.max.x))}
}
window.stockReady=true
`

function saveImage(file,data) {
  return writeFile(join(output,file),Buffer.from(data.split(',')[1],'base64'))
}
try {
  const {outputFiles}=await build({
    stdin:{contents:entry,resolveDir:process.cwd()},
    bundle:true,write:false,format:'iife',logLevel:'silent'
  })
  await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}canvas{display:block}</style><canvas></canvas>')
  await page.addScriptTag({content:outputFiles[0].text})
  await page.waitForFunction(()=>window.stockReady)
  const entries=Object.entries(NEW_TYPES)
  for(let i=0;i<entries.length;i+=4){
    const result=await page.evaluate(entries=>window.cards(entries),entries.slice(i,i+4))
    report.assets.push(...result.rows)
    await saveImage('grades-'+(i/4+1)+'.jpg',result.jpeg)
  }
  for(const kind of Object.keys(NEW_TYPES)){
    const result=await page.evaluate(kind=>window.detail(kind),kind)
    report.assets.find(row=>row.kind===kind).detail={visible:result.visible,caption:result.caption}
    if(result.visible>0)await saveImage('detail-'+kind+'.png',result.jpeg)
  }
  for(const kind of Object.keys(NEW_TYPES)){
    const queries=[
      ...[0,1,2,3].map(grade=>({grade,theme:'mixed-deck',side:0})),
      ...['garage','theatre','mixed-workshop','mixed-estate'].flatMap(theme=>[0,-1,1].map(side=>({grade:3,theme,side})))
    ]
    const results=await page.evaluate(cases=>cases.map(c=>window.peek(c)),queries.map(query=>({...query,kind,port:origins[kind]})))
    report.peeks.push(...results)
    if(['bicycle','projector','chest','telescope'].includes(kind)){
      await page.evaluate(query=>window.peek(query),{kind,port:origins[kind],grade:3,theme:'mixed-estate',side:0,shot:true})
      await page.locator('canvas').screenshot({path:join(output,'covered-'+kind+'.jpg'),quality:90})
    }
    console.log(kind,Math.max(...results.map(r=>r.visible/r.hits)).toFixed(3),'peak visible ratio')
  }
}finally{
  await browser.close()
  await writeFile(join(output,'report.json'),JSON.stringify(report,null,2)+'\n')
}

assert.deepEqual(errors,[])
assert.equal(report.assets.length,12)
for(const row of report.assets){
  assert.ok(row.variants.every(v=>v.pixels>3000&&v.changes.every(change=>change>16)),row.kind+' visible grade differences')
  assert.ok(row.detail.visible>5000&&row.detail.caption,row.kind+' renders a real catalogue close-up')
  const front=report.peeks.filter(peek=>peek.kind===row.kind&&!peek.side)
  assert.ok(front.every(peek=>peek.visible>0),row.kind+' leaves a small visible clue from the normal viewpoint')
}
for(const peek of report.peeks){
  assert.ok(peek.hits>30,peek.kind+' receives enough silhouette samples')
  assert.ok(peek.visible/peek.hits<.13,peek.kind+' remains concealed')
  assert.ok(peek.highest<.26&&peek.highest/peek.height<.30,peek.kind+' only reveals its lower corner')
  assert.ok(peek.tarpClearance>.06&&peek.containerClearance>.04,peek.kind+' canopy fits the container')
}
