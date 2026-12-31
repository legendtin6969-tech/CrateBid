import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeParts} from './merge.js'

export const v3 = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
export const vec = a => (a.isVector3 ? a : v3(...a))
export const PI = Math.PI, TAU = PI*2
const materials = new Map()
export function mat(color, roughness=.65, metalness=.03, extra) {
  if (color?.isMaterial) return color
  const key = [color,roughness,metalness].join(':')
  if (!extra && materials.has(key)) return materials.get(key)
  const m = new T.MeshStandardMaterial({color,roughness,metalness,...extra})
  if (!extra) materials.set(key,m)
  return m
}
export function lit(color, power=1) {
  return new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),toneMapped:false})
}
export function add(root, child, x=0,y=0,z=0) {
  if (root) root.add(child)
  child.position.set(x,y,z)
  return child
}
export const group = (root,x,y,z) => add(root,new T.Group(),x,y,z)
export function mesh(root,geo,m,x=0,y=0,z=0,shadow=true) {
  const o = new T.Mesh(geo, mat(m))
  o.castShadow = o.receiveShadow = shadow
  return add(root,o,x,y,z)
}
export function box(root,m,x,y,z,w,h,d,bevel=0,segments=1) {
  return mesh(root,bevel>0 ? new RoundedBoxGeometry(w,h,d,segments,bevel):new T.BoxGeometry(w,h,d),m,x,y,z)
}
export function plane(root,m,x,y,z,w,h,rx=0,ry=0,rz=0) {
  const o = mesh(root,new T.PlaneGeometry(w,h),m,x,y,z,false)
  o.rotation.set(rx,ry,rz)
  return o
}
export function cyl(root,m,x,y,z,r,h,n=20,rTop=r) {
  return mesh(root,new T.CylinderGeometry(rTop,r,h,n),m,x,y,z)
}
export function ball(root,m,x,y,z,w,h=w,d=w,n=16) {
  const o=mesh(root,new T.SphereGeometry(1,n,Math.ceil(n*.65)),m,x,y,z)
  o.scale.set(w,h,d)
  return o
}
export function torus(root,m,x,y,z,r,pipe=0.01,a=24,b=8) {
  return mesh(root,new T.TorusGeometry(r,pipe,b,a),m,x,y,z)
}
const up = v3(0,1,0)
export function bar(root,m,a,b,r,n=8,rTop=r) {
  a=vec(a); b=vec(b)
  const c = a.clone().lerp(b,.5)
  const o=cyl(root,m,c.x,c.y,c.z,r,a.distanceTo(b),n,rTop)
  o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
  return o
}
export function beam(root,m,a,b,w,d=w,bevel=0) {
  a=vec(a); b=vec(b)
  const c=a.clone().lerp(b,.5)
  const o=box(root,m,c.x,c.y,c.z,w,a.distanceTo(b),d,bevel)
  o.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
  return o
}
export function tube(root,m,points,r=.012,n=32,sides=8,closed=false) {
  const path=new T.CatmullRomCurve3(points.map(vec),closed)
  return mesh(root,new T.TubeGeometry(path,n,r,sides,closed),m)
}
export function lathe(root,m,points,x=0,y=0,z=0,n=32) {
  return mesh(root,new T.LatheGeometry(points.map(([a,b])=>new T.Vector2(a,b)),n),m,x,y,z)
}

// Collapse a static subtree to one draw per surface finish. Preserve depth and shadow flags.
export function batch(root,casts=true,receives=true) {
  root.updateWorldMatrix(true,true)
  const inv = root.matrixWorld.clone().invert()
  const parts = new Map()
  root.traverse(obj=>{
    if(!obj.isMesh) return
    const cast = obj.castShadow && casts
    const receive = obj.receiveShadow && receives
    const key = [obj.material.uuid,cast,receive,obj.renderOrder].join('/')
    let bucket = parts.get(key)
    if(!bucket) {
      bucket={items:[],m:obj.material,cast,receive,order:obj.renderOrder}
      parts.set(key,bucket)
    }
    const g = obj.geometry.clone()
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,obj.matrixWorld))
    g.clearGroups()
    bucket.items.push(g)
  })
  root.clear()
  for (const {items,m,cast,receive,order} of parts.values()) {
    const g = mergeParts(items)
    const o = mesh(root,g,m)
    o.castShadow=cast; o.receiveShadow=receive; o.renderOrder=order
  }
  return root
}

export function texture(w,h,draw,repeat=true) {
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  draw(canvas.getContext('2d',{willReadFrequently:true}),w,h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  if(repeat) map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=8
  return map
}
export const transparent = map=>mat(0xffffff,.9,0,{map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
export function decal(root,map,x,y,z,w,h,ry=0) {
  const o = plane(root,transparent(map),x,y,z,w,h,0,ry)
  o.receiveShadow=true
  return o
}
export function gradient(stops,n=128) {
  return texture(n,n,(ctx,w,h)=>{
    const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2)
    for (let [p,a] of stops) g.addColorStop(p,'rgba(255,255,255,'+a+')')
    ctx.fillStyle=g
    ctx.fillRect(0,0,w,h)
  },false)
}
const occlusions = new Map()
export function blob(root,x,y,z,w,d,alpha=.65) {
  if (!occlusions.has(alpha)) occlusions.set(alpha,new T.MeshBasicMaterial({
    map:gradient([[0,1],[.42,.88],[.78,.33],[1,0]]),transparent:true,
    color:0x100c0d,opacity:alpha,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
  }))
  const obj=plane(root,occlusions.get(alpha),x,y,z,w,d,-PI/2)
  obj.renderOrder=1
  return obj
}
let flareMap
export function flare(root,x,y,z,color,size,opacity=.45) {
  flareMap ??= gradient([[0,1],[.1,.65],[.24,.4],[.5,.13],[.75,.04],[1,0]])
  const o=new T.Sprite(new T.SpriteMaterial({map:flareMap,color,blending:T.AdditiveBlending,opacity,transparent:true,depthWrite:false,toneMapped:false}))
  o.scale.set(size,size,1)
  o.renderOrder=5
  return add(root,o,x,y,z)
}
export function disposeTree(root, disposeMaterials=false) {
  const geos=new Set(),mats=new Set(),maps=new Set()
  root.traverse(o=>{
    if(o.isMesh||o.isPoints||o.isLine) geos.add(o.geometry)
    if(o.material && disposeMaterials) for(const m of Array.isArray(o.material)?o.material:[o.material]) {
      mats.add(m)
      for (const val of Object.values(m)) if (val?.isTexture) maps.add(val)
    }
  })
  geos.forEach(g=>g.dispose()); mats.forEach(m=>m.dispose()); maps.forEach(t=>t.dispose())
  root.removeFromParent()
}
