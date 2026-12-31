import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Raycaster,Vector3} from 'three'
import {OBB} from 'three/addons/math/OBB.js'
import {group,batch} from '../src/world/geometry.js'
import {standingCargo} from '../src/models/smallCargo.js'
import {addUnpack} from '../src/world/unpack.js'

for(const [name,build] of Object.entries(standingCargo))test('standing cargo • '+name,()=>{
  const variations=new Set()
  for(let grade=0;grade<4;grade++){
    const item=group()
    build(item,grade)
    const bounds=new Box3().setFromObject(item,true)
    assert.ok(Math.abs(bounds.min.y)<.001,'sole or base sits at zero')
    const size=bounds.getSize(new Vector3())
    assert.ok(size.x<1.237&&size.z<.693,'fits the display tray')
    assert.ok(size.y>.28&&size.y<1.12,'fits the inventory camera')
    batch(item)
    let triangles=0
    const materials=new Set()
    for(const part of item.children){
      const geometry=part.geometry
      const {position,normal}=geometry.attributes
      assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
      if(geometry.index)assert.ok(geometry.index.array.every(i=>i<position.count))
      triangles+=(geometry.index??position).count/3
      materials.add(part.material.color.getHexString())
    }
    const merged=new Box3().setFromObject(item,true)
    assert.ok(merged.min.distanceTo(bounds.min)<1e-5&&merged.max.distanceTo(bounds.max)<1e-5,'batch preserves exterior dimensions')
    assert.ok(item.children.length<18&&triangles<28000,'inventory detail stays within the render budget')
    variations.add(triangles+':'+[...materials].sort().join(','))
  }
  assert.equal(variations.size,4,'each grade has a physical or visible material difference')
})

const specimenBox=new Box3(new Vector3(-.60,.115,-.24),new Vector3(.60,1.22,.24))

for(const packing of ['纸箱夹层','旧报纸包','泡棉底层'])test('cargo wrapping • '+packing,()=>{
  const turn=group()
  const unpack=addUnpack(turn,specimenBox,packing,3,.115)
  const wrapping=turn.getObjectByName('Cargo wrapping')
  const seal=turn.getObjectByName('Rare cargo seal')
  assert.equal(unpack(0),true)
  assert.equal(unpack(0),false,'repeated frames leave shadow state alone')
  assert.equal(wrapping.visible,true)
  assert.equal(seal.visible,false)
  assert.ok(new Box3().setFromObject(wrapping,true).containsBox(specimenBox))
  turn.updateMatrixWorld(true)
  const target=specimenBox.getCenter(new Vector3())
  for(const eye of [[0,1.1,2.6],[2.6,1.8,2.6],[-2.6,1.8,2.6],[0,2.6,0],[0,1.4,-2.6]]) {
    const origin=new Vector3(...eye)
    const direction=target.clone().sub(origin).normalize()
    const raycaster=new Raycaster(origin,direction)
    const panel=raycaster.intersectObject(wrapping,true)[0]
    const hit=raycaster.ray.intersectBox(specimenBox,new Vector3())
    assert.ok(panel&&panel.distance<hit.distanceTo(origin),'wrap occludes the specimen from exterior')
  }
  const specimen=new OBB().fromBox3(specimenBox)
  const unit=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5))
  for(let frame=0;frame<=40;frame++) {
    unpack(frame*.025)
    turn.updateMatrixWorld(true)
    wrapping.traverse(part=>{
      if(!part.isMesh)return
      const panel=new OBB().fromBox3(unit).applyMatrix4(part.matrixWorld)
      assert.ok(!panel.intersectsOBB(specimen),'wrap must stay outside the specimen during opening')
    })
  }
  unpack(0)
  const flap=wrapping.getObjectByName('Hinged cover')
  assert.equal(flap.parent.rotation.x,0)
  assert.equal(unpack(.60),true)
  assert.ok(flap.parent.rotation.x>2.7,'lid swings past vertical')
  assert.equal(wrapping.visible,true)
  assert.equal(unpack(.96),true)
  assert.equal(seal.visible,false)
  assert.equal(unpack(1.25),true)
  assert.equal(wrapping.visible,false)
  assert.equal(seal.visible,true)
  assert.equal(unpack(3),false)
  assert.equal(unpack(0),true,'animation can restart')
  assert.equal(wrapping.visible,true)
  assert.equal(seal.visible,false)
  assert.equal(unpack(0,false),true)
  assert.equal(wrapping.visible,false)
  assert.equal(seal.visible,true)
})

test('ordinary cargo has no rare seal and wrapping state is independent',()=>{
  const one=group(),two=group()
  assert.equal(addUnpack(one,specimenBox,'配件箱',1,.115),undefined)
  const first=addUnpack(one,specimenBox,'纸箱夹层',1,.115)
  const second=addUnpack(two,specimenBox,'纸箱夹层',1,.115)
  first(2)
  second(0)
  assert.equal(one.getObjectByName('Cargo wrapping').visible,false)
  assert.equal(two.getObjectByName('Cargo wrapping').visible,true)
  assert.equal(one.getObjectByName('Rare cargo seal'),undefined)
})
