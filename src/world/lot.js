import * as T from 'three'
import { group, mat, mesh, torus, v3, blob, batch, tube, PI, cyl, flare, TAU } from './geometry.js'
import { fabric } from './finishes.js'
import { useArtifact } from './collection.js'
import { ease } from '../game/random.js'

function canopy(kind,size,finish) {
  const bike=kind==='bike',wheeled=bike||kind==='cart'
  const halfX=wheeled?1.252:size.x/2+.125
  const halfZ=wheeled?Math.max(.531,size.z/2+.102):size.z/2+.125
  const roofHeight=wheeled?Math.max(size.y,1.31):size.y
  const canvas=group()
  // The shipper's cover is independent of the item class.
  const material=fabric([0x786749,0x396467,0x8f7247,0x50726d][finish]??0x786749)
  const seam=mat(0x584b34,.94,0),eyelet=mat(0xcda15e,.44,.6)
  const gap={bike:.784,cart:.728,chair:.85,cabinet:.825,safe:.778,bicycle:.79,racket:.76,projector:.68,sewing:.68,console:.71,compressor:.72,typewriter:.70,amplifier:.79,wheel:.77,bench:.64,chest:.74,telescope:.74}[kind]??.589
  const folds=(a,b)=>Math.sin(a*22+b*4.2+1.2*Math.sin(a*6-b*4.2))+.23*Math.sin(a*49+b*7.1)
  const corrugation=(u,v)=>.022*folds(u,v)+.012*Math.sin(u*12-v*8)
  const opening={bike:.33,cart:.132,chair:.21,cabinet:.216,safe:.18,bicycle:.22,racket:.17,projector:.19,sewing:.18,console:.18,compressor:.20,typewriter:.17,amplifier:.19,wheel:.19,bench:.17,chest:.17,telescope:.16}[kind]??.15
  const lip=(u,front)=>.009+(front?opening*ease(1-Math.abs(u-gap)/(wheeled?.163:.20)):0)
  const roof=(x,z)=>{
    const shoulder=.084*Math.sin(x*2.7+.4)+.048*Math.cos(z*2.36+x)
    const crease=.016*folds(x,z)
    return roofHeight+.153+shoulder+crease
  }

  // The four skirts share their corner curves and stitch to the same roof.
  // Each hangs outside the measured cargo bounds, even deep in the folds.
  function point(x,z,down=0) {
    const spread=ease(down)
    const shoulder=.029*ease(1-down/.26)
    const xKick=spread*(.024*Math.sin(z*7.3+x)+corrugation(z,down))-shoulder
    const zKick=spread*(.022*Math.sin(x*7.2-z)+corrugation(x,down))-shoulder
    const yEdge=lip((x+1)/2,z===1)
    const y=(1-down)*roof(x,z)+down*yEdge
    return v3(x*(halfX+xKick),y,z*(halfZ+zKick))
  }

  const surfaces=[]
  function panel(columns,rows,profile) {
    const g=new T.PlaneGeometry(1,1,columns,rows)
    const pos=g.attributes.position,uv=g.attributes.uv
    for(let i=0;i<pos.count;i++) {
      const p=profile(uv.getX(i),1-uv.getY(i))
      pos.setXYZ(i,p.x,p.y,p.z)
    }
    g.computeVertexNormals()
    const cloth=mesh(canvas,g,material)
    cloth.frustumCulled=false
    surfaces.push({g,pos,rest:pos.array.slice()})
    return pos
  }
  const cols=80,rows=27
  const pos=panel(cols,rows,(u,v)=>point(2*u-1,1,v))
  panel(cols,rows,(u,v)=>point(1-2*u,-1,v))
  panel(30,rows,(u,v)=>point(-1,2*u-1,v))
  panel(30,rows,(u,v)=>point(1,1-2*u,v))
  panel(cols,22,(u,v)=>point(2*u-1,1-2*v))

  const edge=Array.from({length:cols+1},(_,i)=>point(2*i/cols-1,1,1))
  const hem=tube(canvas,seam,edge,.014,cols,6)
  hem.frustumCulled=false
  surfaces.push({g:hem.geometry,pos:hem.geometry.attributes.position,rest:hem.geometry.attributes.position.array.slice()})
  const eyelets=[.076,.27,.48,.71,.935].map(u=>({
    ring:torus(canvas,eyelet,0,0,0,.021,.006,14,6),
    index:Math.round(.925*rows)*(cols+1)+Math.round(u*cols)
  }))
  const witnessRing=torus(canvas,eyelet,0,0,0,.028,.007,16,8)
  const glanceU=wheeled?gap-.052:({chair:gap-.045,cabinet:gap-.045,safe:gap-.045,racket:.81,bench:.785,sextant:.84,watch:.79,vase:.79}[kind]??.65)
  const glanceV=wheeled?.834:.861
  eyelets.push({ring:witnessRing,index:Math.round(glanceV*rows)*(cols+1)+Math.round(glanceU*cols)})
  const along=v3(),across=v3(),normal=v3(),helper=v3(),basis=new T.Matrix4()
  function fasten() {
    for(const {ring,index} of eyelets) {
      along.fromBufferAttribute(pos,index+1).sub(helper.fromBufferAttribute(pos,index-1)).normalize()
      across.fromBufferAttribute(pos,index-cols-1).sub(helper.fromBufferAttribute(pos,index+cols+1))
      normal.crossVectors(along,across).normalize()
      across.crossVectors(normal,along)
      ring.position.fromBufferAttribute(pos,index).addScaledVector(normal,.009)
      ring.quaternion.setFromRotationMatrix(basis.makeBasis(along,across,normal))
    }
  }
  fasten()

  // Keep both the eyelet and the short, raised part of the sewn edge.
  // They can be several finger widths apart on a narrow upright prop.
  const witness=witnessRing.position.clone()
  const center=Math.round(gap*cols)
  const openingEdge=edge.slice(center-4,center+5)
  let previous=0
  const update=p=>{
    canvas.visible=p<.985
    if(!canvas.visible||p===previous)return
    previous=p
    const cast=ease((p-.54)/.46)
    const lift=ease(p/.59)
    const foldedHeight=Math.min(.47,2.44-size.y-.17)
    for(const {g,pos,rest} of surfaces) {
      for(let i=0;i<pos.count;i++){
        const k=3*i,x=rest[k],y=rest[k+1],z=rest[k+2]
        const high=Math.min(1,y/(size.y+.22))
        const raised=size.y+.17+foldedHeight*high
        pos.setXYZ(i,x*(1-.24*cast)-cast*.32,
          y+lift*(raised-y)+.038*cast*Math.sin(x*4+z*2),
          z-cast*(1.18+.17*Math.sin(x*5)))
      }
      pos.needsUpdate=true
      g.computeVertexNormals()
    }
    fasten()
  }
  return {group:canvas,witness,openingEdge,update}
}
const sizeTargets={bike:2.313,cart:1.86,arcade:1.78,sextant:1.236,camera:1.092,gramophone:1.41,safe:1.33,chair:1.44,radio:1.36,cabinet:1.5,fan:1.39,vase:1.51,watch:1.28,painting:1.58,crown:1.37,
  bicycle:1.86,racket:1.02,projector:1.14,sewing:1.06,console:1.09,compressor:1.25,typewriter:1.04,amplifier:1.15,wheel:1.22,
  bench:1.28,chest:1.21,telescope:1.49}
export function createLot(root,kind,_reserved=false,grade=3,finish=0) {
  const wheeled=kind==='bike'||kind==='cart'
  const holder=group(root,wheeled?.054:.092,.418,-1.731)
  const {item,release}=useArtifact(kind,grade)
  const size=v3(...item.userData.dims)
  const factor=sizeTargets[kind]/Math.max(size.x,size.y,size.z)
  item.scale.setScalar(factor)
  size.multiplyScalar(factor)
  const turn=group(holder)
  const coveredYaw=wheeled?-.32:-.293
  turn.rotation.y=coveredYaw
  turn.add(item)
  const tarp=canopy(kind,size,finish)
  turn.add(tarp.group)
  const c=group(turn)
  if(kind==='bike'){
    for(let i of [-1,1]) blob(c,i*.775,.001,0,.764,.407,.83)
  }else blob(c,0,.001,0,size.x*1.618,size.z*1.45,.78)
  return {holder,turn,item,tarp,size,kind,release,coveredYaw}
}
