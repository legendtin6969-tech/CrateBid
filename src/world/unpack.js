import * as T from 'three'

const cube=new T.BoxGeometry(1,1,1)
const panelDepth=.019
const duration=1.24
const tau=Math.PI*2

function texture(kind) {
  const side=96,data=new Uint8Array(side*side*4)
  for(let y=0;y<side;y++)for(let x=0;x<side;x++) {
    const grain=((x*71+y*43+(x*y*47)%97)%41)-20
    let value=238+grain*.68
    if(kind==='kraft')value-=x%13===0?24:0
    if(kind==='paper') {
      const column=x%30,row=y%31
      if(column>2&&column<27&&((row===3||row===4)||(row%3===0&&row>7&&column<23-(y%7))))value-=91
    }
    if(kind==='foam'&&(grain<-12||((x+y)%7===0)))value-=28
    data.set([value,value,value,255],(y*side+x)*4)
  }
  const map=new T.DataTexture(data,side,side)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

function material(color,roughness,map=null,metalness=0) {
  return new T.MeshStandardMaterial({color,roughness,map,metalness})
}

const packs={
  '纸箱夹层':{board:material(0xc28e55,.96,texture('kraft')),liner:material(0x8e5c32,.93),label:material(0xddb47e,.9),tape:material(0xc09961,.83)},
  '旧报纸包':{board:material(0xd8ccb5,.95,texture('paper')),liner:material(0x9b917a,1),label:material(0xefddba,.9),tape:material(0x9a704b,.83)},
  '泡棉底层':{board:material(0x93978a,.91,texture('foam')),liner:material(0x505849,.96),label:material(0xc8cdbc,.9),tape:material(0x626c5e,.83)}
}
const gold=material(0xffbb54,.27,null,.43)
gold.emissive.setHex(0x70370c)
gold.emissiveIntensity=.27
const enamel=material(0x173737,.58)
const black=material(0x493729,.88)
const sealShape=new T.Shape()
for(let point=0;point<10;point++) {
  const angle=tau*point/10+Math.PI/2
  const radius=point%2===0?.057:.025
  if(point===0)sealShape.moveTo(Math.cos(angle)*radius,Math.sin(angle)*radius)
  else sealShape.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius)
}
sealShape.closePath()
const star=new T.ShapeGeometry(sealShape)

function group(parent,x,y,z) {
  const result=new T.Group()
  result.position.set(x,y,z)
  parent.add(result)
  return result
}

function block(parent,name,mat,x,y,z,w,h,d) {
  const mesh=new T.Mesh(cube,mat)
  mesh.name=name
  mesh.position.set(x,y,z)
  mesh.scale.set(w,h,d)
  mesh.castShadow=mesh.receiveShadow=true
  parent.add(mesh)
  return mesh
}

function makeSeal(turn) {
  const seal=group(turn,0,.082,.407)
  seal.name='Rare cargo seal'
  block(seal,'Metal rim',gold,0,0,0,.181,.151,.024)
  block(seal,'Enamel inset',enamel,0,0,.014,.153,.123,.009)
  const mark=new T.Mesh(star,gold)
  mark.position.z=.020
  seal.add(mark)
  seal.visible=false
  return seal
}

const clamp01=t=>Math.max(0,Math.min(1,t))
function smooth(t) {
  const p=clamp01(t)
  return p*p*(3-2*p)
}

export function addUnpack(turn,bounds,packing,grade,floor) {
  if(!Object.hasOwn(packs,packing))return undefined
  const styles=packs[packing]
  const center=bounds.getCenter(new T.Vector3())
  const size=bounds.getSize(new T.Vector3())
  const width=size.x+.071,depth=size.z+.067,height=bounds.max.y-floor+.052
  const segments=width>.95?4:2
  const step=height/segments
  const wrapping=group(turn,center.x,floor,center.z)
  wrapping.name='Cargo wrapping'
  const {tape,label}=styles
  const sides=[]
  for(const [angle,span,reach,hasLid] of [
    [0,width,depth/2,true],[Math.PI,width,depth/2,true],
    [Math.PI/2,depth,width/2,false],[-Math.PI/2,depth,width/2,false]
  ]) {
    const edge=group(wrapping,Math.sin(angle)*reach,0,Math.cos(angle)*reach)
    edge.rotation.y=angle
    const panelWidth=hasLid?span+panelDepth:span-panelDepth
    const folds=[]
    let upper=edge
    for(let i=0;i<segments;i++) {
      upper=group(upper,0,i===0?0:step,0)
      folds.push(upper)
      block(upper,'Wrap panel',styles.board,0,step/2,0,panelWidth,step,panelDepth)
    }
    block(upper,'Folded edge',styles.liner,0,step-.012,.008,panelWidth,.024,.008)
    let lid=null
    if(hasLid) {
      lid=group(upper,0,step,0)
      const cover=reach
      block(lid,'Hinged cover',styles.board,0,.003,-cover/2,panelWidth,.021,cover)
      block(lid,'Folded cover edge',styles.liner,0,.003,-cover+.007,panelWidth,.023,.014)
      block(lid,'Broken packing tape',tape,0,.016,-cover/2,.083,.008,cover)
    }
    if(angle===0) {
      const stamp=group(upper,-span*.25,step*.42,.012)
      stamp.rotation.z=-.055
      block(stamp,'Waybill',label,0,0,0,.134,.076,.009)
      for(let line=0;line<3;line++)block(stamp,'Waybill print',black,-line*.005,.021-line*.020,.005,.088-line*.012,.004,.003)
      block(upper,'Tape tab',tape,0,step*.68,.012,.083,step*.64,.008)
    }
    sides.push({folds,lid})
  }
  const seal=grade===3?makeSeal(turn):null
  let last
  return (elapsed,motion=true)=>{
    const time=motion?Math.min(duration,Math.max(0,elapsed)):duration
    if(time===last)return false
    last=time
    wrapping.visible=time<duration
    if(seal)seal.visible=!wrapping.visible
    if(!wrapping.visible)return true
    const flap=smooth((time-.07)/.51)*2.8
    const fold=smooth((time-.43)/.57)*1.46
    // Alternating hinges stack the loose panels. Their pivot points stay outside the cargo.
    for(const {folds,lid} of sides) {
      folds.forEach((panel,index)=>{
        panel.rotation.x=index===0?fold:(index%2?-2:2)*fold
      })
      if(lid)lid.rotation.x=flap+fold
    }
    // Collapse the loose wrap onto the platform before clearing it from the turntable.
    const flatten=1-smooth((time-1.01)/.23)
    wrapping.scale.y=Math.max(.01,flatten)
    wrapping.position.y=floor+panelDepth*.5*Math.sin(fold)*flatten
    return true
  }
}
