import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Vector3,BoxGeometry,TorusGeometry} from 'three'
import {mergeParts} from '../src/world/merge.js'
import {useArtifact,modelBudget} from '../src/world/collection.js'
function artifact(kind,grade) {
  const loan=useArtifact(kind,grade)
  loan.release()
  return loan.item
}
import {createPerson} from '../src/models/people.js'
import {TYPES} from '../src/game/catalog.js'

function validMeshSet(root) {
  let count=0,triangles=0
  root.updateMatrixWorld(true)
  root.traverse(obj=>{
    assert.ok(obj.matrixWorld.elements.every(Number.isFinite),obj.name)
    if(!obj.isMesh)return
    count++
    const geo=obj.geometry,position=geo.attributes.position
    for(const a of Object.values(geo.attributes)){
      assert.ok(a.array.every(Number.isFinite),'finite vertices and normals')
      assert.equal(a.count,position.count,'all attributes match')
    }
    if(geo.index)assert.ok(geo.index.array.every(i=>i<position.count))
    triangles+=(geo.index??position).count/3
  })
  assert.ok(count&&triangles>100)
  return {count,triangles}
}

for(const kind of Object.keys(TYPES))test('renderable collectible • '+kind,()=>{
  const item=artifact(kind),other=artifact(kind)
  assert.notEqual(item,other)
  const {count,triangles}=validMeshSet(item)
  assert.ok(count<80&&triangles<150000)
  const bounds=new Box3().setFromObject(item,true),center=bounds.getCenter(new Vector3())
  assert.ok(Math.abs(bounds.min.y)<.0001)
  assert.ok(Math.abs(center.x)<.0001&&Math.abs(center.z)<.0001)
  assert.ok(item.userData.dims.every(n=>n>.05&&n<3))
  item.position.set(12,13,14);item.rotation.y=1.7
  assert.ok(other.position.length()===0&&other.rotation.y===0)
})
for(const role of ['boss','expert','host'])test('articulated actor • '+role,()=>{
  const actor=createPerson(role)
  validMeshSet(actor)
  for(const [raise,strike,mood] of [[0,0,'neutral'],[.8,.3,'win'],[1,1,'out']]){
    actor.userData.pose(1.01,{raise,strike,talk:.7,mood})
    actor.updateMatrixWorld(true)
    const bbox=new Box3().setFromObject(actor,true)
    assert.ok(bbox.max.y>1.12&&bbox.max.y<3.2)
    assert.ok(Math.abs(bbox.min.y)<.08)
    actor.traverse(c=>assert.ok(c.matrixWorld.elements.every(Number.isFinite)))
  }
})


for(const kind of Object.keys(TYPES))test('four physically distinct grades • '+kind,()=>{
  const original=artifact(kind)
  const sizes=original.userData.dims
  const formats=new Set()
  for(const grade of [0,1,2,3]){
    const piece=artifact(kind,grade),other=artifact(kind,grade)
    const {count,triangles}=validMeshSet(piece)
    assert.ok(count<80&&triangles<150000)
    formats.add(triangles)
    const geom=obj=>{
      const list=[]
      obj.traverse(n=>{if(n.isMesh)list.push(n.geometry.uuid)})
      return list.join(',')
    }
    assert.equal(geom(piece),geom(other),'reuses immutable mesh resources')
    assert.equal(geom(piece)===geom(original),grade===3,'default is the pristine piece')
    const bounds=new Box3().setFromObject(piece,true)
    const center=bounds.getCenter(new Vector3())
    assert.ok(Math.abs(bounds.min.y)<.0001)
    assert.ok(Math.abs(center.x)<.0001&&Math.abs(center.z)<.0001)
    assert.ok(piece.userData.dims.every((n,i)=>Math.abs(n/sizes[i]-1)<.05))
  }
  assert.equal(formats.size,4,'wear and construction both change the mesh')
})


test('eviction caps geometry memory, protects live displays and releases each shared resource only once',()=>{
  const a=useArtifact('bike',2),b=useArtifact('bike',2)
  assert.equal(modelBudget().pins,2)
  let disposed=0
  const firstGeometry=item=>item.children[0].children[0].geometry
  const shared=firstGeometry(a.item)
  assert.equal(firstGeometry(b.item),shared)
  shared.addEventListener('dispose',()=>disposed++)
  const alternate=useArtifact('bike',3)
  const material=alternate.item.children[0].children.find(n=>b.item.children[0].children.some(o=>o.material===n.material))?.material
  assert.ok(material)
  let materialDisposed=0
  material.addEventListener('dispose',()=>materialDisposed++)
  const visit=()=>{
    for(const k of ['crown','gramophone','painting','watch','sextant','safe']){
      for(let grade=0;grade<4;grade++){
        const entry=useArtifact(k,grade)
        entry.release()
        const m=modelBudget()
        assert.ok(m.bytes<=m.budget)
        assert.ok(m.entries<25)
      }
    }
  }
  a.release();a.release()
  assert.equal(modelBudget().pins,2)
  visit()
  assert.equal(disposed,0)
  assert.equal(materialDisposed,0)
  b.release()
  visit()
  assert.equal(disposed,1)
  assert.equal(materialDisposed,0)
  const old=firstGeometry(alternate.item)
  alternate.release()
  visit()
  assert.equal(materialDisposed,1)
  assert.equal(modelBudget().pins,0)
  const replacement=artifact('bike',3)
  const geo=firstGeometry(replacement)
  assert.notEqual(geo,old)
  assert.deepEqual(geo.attributes.position.array,old.attributes.position.array)
})

test('mixed indexed and flat parts preserve every face, seam and attribute',()=>{
  const first=new TorusGeometry(.5,.14,7,42)
  const last=new BoxGeometry(.75,.43,.64).toNonIndexed().translate(1.3,.1,-2)
  const flat=first.toNonIndexed()
  const merged=mergeParts([first,last])
  assert.ok(merged.index)
  const expanded=merged.toNonIndexed()
  const size=g=>Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,g.index?.array.byteLength??0)
  assert.ok(size(merged)<size(expanded))
  for(const key of ['position','normal','uv']){
    const attr=expanded.attributes[key].array
    const a=flat.attributes[key].array,b=last.attributes[key].array
    assert.deepEqual(attr.subarray(0,a.length),a)
    assert.deepEqual(attr.subarray(a.length),b)
  }
})
