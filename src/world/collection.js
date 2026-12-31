import {createCart} from '../models/cart.js'
import * as T from 'three'
import {group,v3} from './geometry.js'
import {createMotorcycle} from '../models/motorcycle.js'
import {createTreasure} from '../models/treasures.js'
import {createHousehold} from '../models/household.js'
import {createMasterpiece} from '../models/masterpieces.js'
import {createStock} from '../models/stock.js'

// The same model can be live on the dock, in the album and in a side-by-
// side comparison. Pin each visible instance. Dispose only resources that
// are no longer used by *any* grade when the oldest idle model is evicted.
const budget=32*1024*1024
// Low-poly collectibles can fill many entries before reaching the geometry budget.
const entryLimit=24
const models=new Map()
const refs=new WeakMap()
let bytes=0,evicted=0

function build(kind,grade) {
  if(kind==='cart')return createCart(grade)
  if(kind==='bike')return createMotorcycle(grade)
  if(['chair','radio','fan','cabinet'].includes(kind))return createHousehold(kind,grade)
  if(['vase','watch','painting','crown'].includes(kind))return createMasterpiece(kind,grade)
  return createStock(kind,grade)??createTreasure(kind,grade)
}

function prepare(kind,grade){
  const m=build(kind,grade)
  m.updateMatrixWorld(true)
  const b=new T.Box3().setFromObject(m,true)
  const center=b.getCenter(v3())
  const holder=group()
  m.position.x-=center.x;m.position.y-=b.min.y;m.position.z-=center.z
  holder.add(m)
  holder.userData.dims=b.getSize(v3()).toArray()
  const resources=new Set()
  let size=0
  m.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry
    if(!resources.has(g)){
      size+=g.index?.array.byteLength??0
      for(const attr of Object.values(g.attributes))size+=attr.array.byteLength
      resources.add(g)
    }
    for(const material of Array.isArray(o.material)?o.material:[o.material]){
      if(resources.has(material))continue
      resources.add(material)
      for(const property of Object.values(material)){
        if(property?.isTexture)resources.add(property)
      }
    }
  })
  for(const r of resources)refs.set(r,(refs.get(r)??0)+1)
  bytes+=size
  return {holder,size,resources,users:0}
}

function prune(){
  if(bytes<=budget&&models.size<=entryLimit)return
  for(const [key,m] of models){
    if(m.users>0)continue
    models.delete(key)
    for(const r of m.resources){
      const count=refs.get(r)-1
      if(count>0)refs.set(r,count)
      else{refs.delete(r);r.dispose()}
    }
    bytes-=m.size
    evicted++
    if(bytes<=budget&&models.size<=entryLimit)break
  }
}

export function useArtifact(kind,grade=3){
  const key=kind+grade
  const m=models.get(key)??prepare(kind,grade)
  models.delete(key)
  models.set(key,m)
  ++m.users
  prune()
  let pinned=true
  return {
    item:m.holder.clone(),
    release(){
      if(!pinned)return
      pinned=false
      --m.users
      prune()
    }
  }
}

export function modelBudget(){
  return {budget,bytes,entries:models.size,evicted,pins:[...models.values()].reduce((n,m)=>n+m.users,0)}
}
