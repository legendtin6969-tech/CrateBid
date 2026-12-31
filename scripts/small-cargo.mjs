import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {launchBrowser} from './browser.mjs'
import {castMarkup} from './build.mjs'
import {ACCESSORIES} from '../src/game/catalog.js'

const unpackOnly=process.env.PACKING==='1'
const directory=resolve(process.env.SCREENSHOTS??'.test-output/current/small-cargo')
await mkdir(directory,{recursive:true})
const {outputFiles}=await build({
  stdin:{contents:`
    import {Stage} from './src/world/stage.js'
    import {loadCast} from './src/models/cast.js'
    import {Game} from './src/game/rules.js'
    import {makeAccessory} from './src/world/accessories.js'
    import {Vector3,Box3} from 'three'
    loadCast().then(()=>{
    const scene = new Stage(document.querySelector('canvas'),'high')
    scene.motion=false
    const game=new Game()
    game.newRun('YARDQA0')
    game.open();game.tick(1.5);game.evaluate();game.beginAuction()
    game.pass();game.nextScene();game.tick(1.5);game.nextScene();game.tick(1.5);game.countAll()
    const state=game.s
    if(state.phase!=='inventory'||state.inventory!==1)throw Error('Unable to initialize the live inventory scene')
    scene.sync(state)
    window.display=(kind,grade,angle,detail,packing=null,elapsed=0,motion=false)=>{
      scene.accessory.turn.removeFromParent()
      scene.accessory=makeAccessory(scene.dock,kind,grade,packing)
      state.elapsed=elapsed
      scene.motion=motion
      scene.rotation=angle
      scene.resize()
      scene.tick(0,state)
      const turn=scene.accessory.turn
      const bounds=new Box3().setFromObject(turn,true)
      if(detail){
        const y=turn.position.y+scene.accessory.size.y*.425
        scene.setLens(31,new Vector3(.12,y+.54,1.32),new Vector3(.08,y,-1.731))
        scene.r.clear()
        scene.r.render(scene.scene,scene.cam)
      }
      const fitted=[]
      const meshes=[]
      const ndc=new Vector3()
      turn.updateWorldMatrix(true,true)
      turn.traverseVisible(o=>{
        if(!o.isMesh)return
        const pos=o.geometry.attributes.position
        if(!o.material.transparent)for(let i=0;i<pos.count;i++){
          ndc.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).project(scene.cam)
          fitted.push(Math.max(Math.abs(ndc.x),Math.abs(ndc.y)))
        }
        meshes.push((o.geometry.index??pos).count/3)
      })
      const wrap=turn.getObjectByName('Cargo wrapping')
      let wrapScreen=0,wrapRadius=0
      if(wrap?.visible){
        const yaw=turn.rotation.y
        const world=new Vector3()
        for(let i=0;i<24;i++){
          turn.rotation.y=yaw+i*Math.PI/12
          turn.updateWorldMatrix(true,true)
          wrap.traverseVisible(part=>{
            if(!part.isMesh)return
            const position=part.geometry.attributes.position
            for(let v=0;v<position.count;v++){
              world.fromBufferAttribute(position,v).applyMatrix4(part.matrixWorld)
              wrapRadius=Math.max(wrapRadius,Math.hypot(world.x-turn.position.x,world.z-turn.position.z))
              world.project(scene.cam)
              wrapScreen=Math.max(wrapScreen,Math.abs(world.x),Math.abs(world.y))
            }
          })
        }
        turn.rotation.y=yaw
        turn.updateWorldMatrix(true,true)
      }
      return {kind,grade,angle,detail,packing,elapsed,motion,
        wrap:wrap?.visible,wrapScreen,wrapRadius,seal:turn.getObjectByName('Rare cargo seal')?.visible,meshes:meshes.length,triangles:meshes.reduce((a,b)=>a+b,0),
        bounds:[bounds.min.toArray(),bounds.max.toArray()],screen:Math.max(...fitted)}
    }
    })
    `,resolveDir:process.cwd()},bundle:true,write:false,format:'iife',define:{__DEV__:'true'}
})
const html=await castMarkup()+'<style>html,body{margin:0;width:100%;height:100%;background:#1a2026}canvas{display:block;width:100%;height:100%}</style><canvas></canvas><script>'+outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>'
const browser=await launchBrowser(process.env.BROWSER==='webkit')
const page=await browser.newPage({viewport:{width:740,height:560},deviceScaleFactor:1})
const errors=[],measurements=[]
page.on('pageerror',error=>errors.push(error.message))
const target='http://127.0.0.1:43179/'
await page.route(target,r=>r.fulfill({body:html,contentType:'text/html'}))
const shot=async(kind,grade,angle=0,detail=true,suffix=grade)=>{
  const data=await page.evaluate(args=>window.display(...args),[kind,grade,angle,detail])
  assert.ok(data.screen<.99,kind+' clipped by the camera')
  assert.ok(data.meshes<=25&&data.triangles<35000,kind+' exceeds the inventory budget')
  measurements.push(data)
  await page.screenshot({path:resolve(directory,`${kind}-${suffix}.jpg`),quality:91})
}
try {
  await page.goto(target)
  await page.waitForFunction(()=>typeof window.display==='function',null,{timeout:20000})
  if(unpackOnly) {
    const cases=[
      ['lantern',3,'纸箱夹层'],
      ['alarm',1,'旧报纸包'],
      ['record',3,'泡棉底层'],
      ['drill',3,'泡棉底层'],
      ['teapot',2,'纸箱夹层']
    ]
    for(const [device,width,height] of [['desktop',1280,800],['phone',390,844],['landscape',844,390]]) {
      await page.setViewportSize({width,height})
      for(const [kind,grade,packing] of cases) {
        for(const [label,elapsed,angle,motion] of [['closed',.02,0,true],['opening',.73,0,true],['turning',.85,1.07,true],['settled',1.3,1.07,true],['reduced',0,1.07,false]]) {
          const data=await page.evaluate(args=>window.display(...args),[kind,grade,angle,false,packing,elapsed,motion])
          assert.ok(data.screen<.99,kind+' clipped at '+device+' '+label+' ('+data.screen+')')
          assert.ok(data.wrapRadius<1.30,kind+' wrap exceeds container clearance')
          assert.ok(data.wrapScreen<.99,kind+' wrap clipped during rotation at '+device+' '+label+' ('+data.wrapScreen+')')
          assert.equal(data.wrap,motion&&elapsed<1.24)
          assert.equal(Boolean(data.seal),grade===3&&!data.wrap)
          assert.ok(data.meshes<50&&data.triangles<35000)
          measurements.push({device,label,...data})
          if(label!=='turning'&&(kind==='lantern'||device==='desktop'&&['alarm','record'].includes(kind))) {
            await page.screenshot({path:resolve(directory,'unpack-'+device+'-'+kind+'-'+label+'.jpg'),quality:92})
          }
        }
      }
      console.log(device)
    }
  } else {
    for(const kind of Object.keys(ACCESSORIES)){
      await shot(kind,0)
      await shot(kind,3)
      console.log(kind)
    }
    for(const kind of ['alarm','lantern','drill','teapot'])await shot(kind,3,2.03,true,'side')
    await page.setViewportSize({width:390,height:844})
    for(const kind of Object.keys(ACCESSORIES))await shot(kind,1,0,false,'mobile')
  }
}catch(error){
  errors.push(error.stack)
}finally{
  await browser.close()
  await writeFile(resolve(directory,unpackOnly?'report-unpack.json':'report.json'),JSON.stringify({build:'source Stage harness',unpackOnly,measurements,errors},null,2)+'\n')
}
assert.deepEqual(errors,[])
