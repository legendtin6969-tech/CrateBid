import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Vector3} from 'three'
import {NEW_TYPES} from '../src/game/stock.js'
import {useArtifact} from '../src/world/collection.js'

const ports = new Set(['宁波','上海','长滩','西雅图','奥克兰','波特兰','大阪','横滨','马赛','汉堡','鹿特丹','里斯本','利物浦','安特卫普'])
const accessories = new Set(['kit','key','record','film','compass','token'])

test('new collectibles have twelve independent models and fictional provenance records',()=>{
  const types=Object.values(NEW_TYPES)
  assert.equal(types.length,12)
  for(const key of ['name','category','source','clue','hint','stamp']){
    assert.equal(new Set(types.map(type=>type[key])).size,types.length,key)
  }
  for(const type of types){
    assert.ok(type.weight>0&&type.base>0)
    assert.ok(ports.has(type.port))
    assert.ok(accessories.has(type.accessory))
    assert.equal(type.condition.length,2)
    assert.equal(type.craft.length,2)
    assert.equal(new Set(type.grades).size,4)
  }
})

for(const kind of Object.keys(NEW_TYPES))test(kind+' has four real mesh variations within one transport envelope',()=>{
  const triangleCounts=[]
  const dims=[]
  for(let grade=0;grade<4;grade++){
    const loan=useArtifact(kind,grade)
    const bounds=new Box3().setFromObject(loan.item,true)
    const center=bounds.getCenter(new Vector3())
    assert.ok(Math.abs(bounds.min.y)<1e-6)
    assert.ok(Math.abs(center.x)<1e-6&&Math.abs(center.z)<1e-6)
    dims.push(loan.item.userData.dims)
    let draws=0, triangles=0
    loan.item.traverse(mesh=>{
      if(!mesh.isMesh)return
      draws++
      const g=mesh.geometry, position=g.getAttribute('position')
      assert.ok(position.array.every(Number.isFinite))
      assert.ok(g.getAttribute('normal').array.every(Number.isFinite))
      if(g.index)assert.ok(g.index.array.every(index=>index<position.count))
      triangles+=(g.index??position).count/3
    })
    assert.ok(draws>=4&&draws<=13)
    assert.ok(triangles>=2000&&triangles<24000)
    triangleCounts.push(triangles)
    loan.release()
  }
  assert.equal(new Set(triangleCounts).size,4)
  assert.ok(dims.every(size=>size.every((d,i)=>Math.abs(d/dims[3][i]-1)<.05)))
})
