import {createHash} from 'node:crypto'
// Collision checks use the production meshes, including planks, wall rails,
// hooks and pallet corners. This runs without creating a WebGL renderer.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {launchBrowser} from './browser.mjs'
import {TYPES,VENUES} from '../src/game/catalog.js'
import {shipment,stowage} from '../src/game/cargo.js'
import {cargoLayout} from '../src/world/props.js'

function checkMeshes({variants,foreground}){
  const {T,createLot,makeCargo,packingFrame,makeContainer}=window.probe
  const {Box3,Vector3,Ray,Triangle,Group}=T
  const dock=new Group(),cargo=makeCargo(dock),frame=packingFrame(dock),container=makeContainer(dock)
  container.setOpen(1)
  const errors=[],rows=[],spin=[]
  const fmt=n=>Number(n.toFixed(5))
  const fmtPoint=p=>p.toArray().map(fmt)

  function triangles(root,each){
    root.updateWorldMatrix(true,true)
    const tri=new Triangle(),box=new Box3()
    let stop=false
    root.traverse(o=>{
      if(stop||!o.isMesh||o.material.transparent)return
      const {index,attributes:{position:pos}}=o.geometry
      const verts=Array.from({length:pos.count},(_,i)=>new Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld))
      const get=i=>verts[index?index.getX(i):i]
      for(let i=0;i<(index??pos).count;i+=3){
        tri.set(get(i),get(i+1),get(i+2))
        box.setFromPoints([tri.a,tri.b,tri.c])
        if(each(tri,box)){stop=true;break}
      }
    })
  }
  function tree(root,clip=()=>false){
    const leaves=[]
    triangles(root,(t,b)=>{
      if(!clip(b))leaves.push({t:t.clone(),b:b.clone()})
    })
    function split(list){
      const b=new Box3()
      for(const node of list)b.union(node.b)
      if(list.length<=8)return {b,list}
      const {x,y,z}=b.getSize(new Vector3())
      const key=x>y&&x>z?'x':y>z?'y':'z'
      const center=n=>n.b.min[key]+n.b.max[key]
      list.sort((a,b)=>center(a)-center(b))
      const mid=list.length>>>1
      return {b,left:split(list.slice(0,mid)),right:split(list.slice(mid))}
    }
    return split(leaves)
  }
  // For non-coplanar triangle contact one of six finite edges must cross
  // the other face. Coplanar surfaces such as an object resting on its base
  // are intentionally outside the scope of this check.
  const point=new Vector3(),ray=new Ray()
  function edge(a,b,t){
    ray.origin.copy(a)
    ray.direction.subVectors(b,a)
    const length=ray.direction.lengthSq()
    ray.direction.normalize()
    return ray.intersectTriangle(t.a,t.b,t.c,false,point)&&point.distanceToSquared(a)<length
  }
  const edges=(t,other)=>edge(t.a,t.b,other)||edge(t.b,t.c,other)||edge(t.c,t.a,other)
  function intersects(t,b,node){
    if(!b.intersectsBox(node.b))return false
    if(node.list)return node.list.some(n=>b.intersectsBox(n.b)&&(edges(t,n.t)||edges(n.t,t)))
    return intersects(t,b,node.left)||intersects(t,b,node.right)
  }
  const wall=tree(container.shell,b=>b.max.y<.23||b.max.z< -4.41)
  const stock=tree(cargo.back),guard=tree(frame.holder)
  const fronts=new Map()
  for(const {key,facts} of foreground){
    cargo.select(facts)
    const {front}=cargo
    fronts.set(key,tree(front))
  }
  if(fronts.size!==foreground.length)errors.push({error:'foreground variety'})
  const fittings=[['guard',guard],...fronts]
  const collisions=new Set()
  function checkFront(root,name,others,pose={}){
    triangles(root,(t,b)=>{
      for(const [other,shape] of others){
        const key=name+' / '+other
        if(!collisions.has(key)&&intersects(t,b,shape)){
          collisions.add(key)
          errors.push({part:key,...pose,p:fmtPoint(point)})
        }
      }
    })
  }
  checkFront(frame.holder,'guard',[...fronts].filter(([k])=>k.startsWith('mixed-')))
  for(const {key,facts} of foreground){
    cargo.select(facts)
    checkFront(cargo.front,key,[['wall',wall]])
  }
  checkFront(frame.holder,'guard',[['wall',wall]])
  const doorPositions=[0,.125,.2,.26,.33,.5,.75,1]
  for(const p of doorPositions){
    container.setOpen(p)
    checkFront(container.left,'door',fittings,{doorOpen:p,hinge:'left'})
    checkFront(container.right,'door',fittings,{doorOpen:p,hinge:'right'})
  }
  for(const center of [.054,.092]){
    const {deck}=cargo
    deck.position.x=center
    let radius=0
    const contacts=[]
    for(let i=0;i<72;i++){
      deck.rotation.y=i*Math.PI/36
      triangles(deck,(t,b)=>{
        if(i===0)for(const p of [t.a,t.b,t.c])radius=Math.max(radius,Math.hypot(p.x-center,p.z-deck.position.z))
        if(intersects(t,b,wall)||intersects(t,b,stock)){
          contacts.push({angle:i*5,p:fmtPoint(point)})
          return true
        }
      })
    }
    const clearance=fmt(1.373-radius-center)
    spin.push({center,radius:fmt(radius),clearance,poses:72,contacts:contacts.length})
    if(contacts.length||clearance<0)errors.push({part:'deck',center,clearance,contacts:contacts.slice(0,2)})
  }
  const pulls=Array.from({length:21},(_,i)=>Math.min(i*.05,.98))
  for(const {key,facts} of variants){
    const {kind,grade,finish,seed,level}=facts
    const {holder,item,tarp,size,turn,release}=createLot(dock,kind,false,grade,finish)
    const curtain=tarp.group
    const row={kind,grade,seed,level,widest:0,highest:0,lowestZ:0}
    const contacts=new Set()
    const hit=(part,pull,p)=>{
      if(contacts.has(part))return
      contacts.add(part)
      errors.push({kind,grade,seed,part,pull,p:fmtPoint(p)})
    }
    // The rectangular envelope completely encloses the item. Check the
    // inside faces of the four skirts and roof before the vertical lift.
    const gaps=[]
    for(const [i,key,sign,limit] of [[0,'z',1,size.z/2],[1,'z',-1,size.z/2],[2,'x',-1,size.x/2],[3,'x',1,size.x/2],[4,'y',1,size.y]]){
      const pos=curtain.children[i].geometry.attributes.position
      let gap=Infinity
      for(let j=0;j<pos.count;j++)gap=Math.min(gap,sign*pos.getComponent(j,{x:0,y:1,z:2}[key])-limit)
      gaps.push(gap)
    }
    row.wrapClearance=fmt(Math.min(...gaps))
    if(row.wrapClearance<=0)errors.push({kind,grade,seed,part:'at rest',gaps})
    let radius=0
    triangles(item,t=>{
      for(const p of [t.a,t.b,t.c])radius=Math.max(radius,Math.hypot(p.x-holder.position.x,p.z-holder.position.z))
    })
    row.spinRadius=fmt(radius)
    if(radius+holder.position.x>=1.462||holder.position.z-radius<=-3.15)errors.push({kind,grade,seed,part:'spin',radius})
    const blockers=[['wall',wall],['stock',stock]]
    cargo.select(facts)
    row.foreground=key
    // Test the actual lot, plus other mixed static assemblies that can be selected on a different route.
    const front=[...fronts].filter(([name])=>name===row.foreground||name.startsWith('mixed-'))
    if(level>=2)front.push(['guard',guard])
    for(const p of pulls){
      tarp.update(p)
      const objects=p===0?blockers.concat(front):blockers
      const bounds=new Box3()
      triangles(curtain,(t,b)=>{
        bounds.union(b)
        for(const [name,other] of objects)if(!contacts.has(name)&&intersects(t,b,other))hit(name,p,point)
      })
      if(p>=.55&&bounds.min.y<=holder.position.y+size.y)hit('lift',p,bounds.min)
      row.widest=Math.max(row.widest,Math.abs(bounds.min.x),Math.abs(bounds.max.x))
      row.highest=Math.max(row.highest,bounds.max.y)
      row.lowestZ=Math.min(row.lowestZ,bounds.min.z)
    }
    for(const k of ['widest','highest','lowestZ'])row[k]=fmt(row[k])
    rows.push(row)
    turn.removeFromParent()
    holder.removeFromParent()
    release()
  }
  return {spin,doorPositions,pulls:pulls.map(fmt),foreground:[...fronts.keys()],rows,errors}
}

const code=await build({stdin:{resolveDir:process.cwd(),contents:`
  import * as T from 'three'
  import {makeCargo,packingFrame} from './src/world/props.js'
  import {makeContainer} from './src/world/container.js'
  import {createLot} from './src/world/lot.js'
  window.probe={T,makeCargo,packingFrame,makeContainer,createLot}
`},write:false,bundle:true})
function foregroundKey(lot){
  const theme=cargoLayout(lot)
  const {side,raised,upper}=lot.layout??stowage(lot.seed)
  return [theme,side,+raised,+upper].join('.')
}
const variants=new Map(),foreground=new Map()
for(const venue of Object.values(VENUES))for(let i=0;i<450;i++){
  const lot=shipment(venue.code+'GEO'+i)
  const key=lot.kind+'/'+lot.grade
  const previous=variants.get(key)
  if(!previous||lot.level>=2&&previous.level<2)variants.set(key,lot)
  const layout=foregroundKey(lot)
  if(!foreground.has(layout))foreground.set(layout,lot)
}
assert.equal(variants.size,Object.keys(TYPES).length*4)
assert.equal(foreground.size,24)
const kinds=process.env.KINDS?.split(',')??Object.keys(TYPES)
const selected=[...variants.values()].filter(lot=>kinds.includes(lot.kind))
assert.equal(selected.length,kinds.length*4)
const sources=['props','container','lot']
const source=Object.fromEntries(await Promise.all(sources.map(async name=>[
  name,createHash('sha256').update(await readFile('src/world/'+name+'.js')).digest('hex').slice(0,12)
])))
const dir=resolve(process.env.SCREENSHOTS??'.test-output/clearance')
await mkdir(dir,{recursive:true})
const browser=await launchBrowser(process.env.BROWSER==='webkit')
try{
  const page=await browser.newPage()
  await page.addScriptTag({content:code.outputFiles[0].text})
  const result=await page.evaluate(checkMeshes,{variants:selected.map(facts=>({key:foregroundKey(facts),facts})),
    foreground:[...foreground].map(([key,facts])=>({key,facts}))})
  await writeFile(resolve(dir,'geometry.json'),JSON.stringify({source,...result},null,2)+'\n')
  console.log(result.rows.length,'models,',result.pulls.length,'positions,',result.errors.length,'contacts or failed bounds')
  console.log(result.spin)
  assert.equal(result.rows.length,selected.length)
  assert.equal(result.errors.length,0,JSON.stringify(result.errors.slice(0,4)))
}finally{await browser.close()}
