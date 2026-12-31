import {addUnpack} from './unpack.js'
import * as T from 'three'
import {group,box,bar,beam,cyl,ball,tube,torus,mesh,mat,batch,blob,PI,TAU,v3,decal} from './geometry.js'
import {wood,fabric,lettering} from './finishes.js'
import {standingCargo} from '../models/smallCargo.js'

// A small prop tray lets a pocket-size object read clearly from the game camera.
const silver=mat(0xc4c6c7,.29,.71),brass=mat(0xf1b445,.31,.7),antique=mat(0x90532c,.42,.63)
const dark=mat(0x252027,.47,.38),red=mat(0xb02c1b,.38,.24),blue=mat(0x1e6281,.38,.26)
const ivory=mat(0xeaddb0,.64),cores=mat(0x121520,.27,.18)
function disc(g,m,x,y,z,r,d=.012,n=48) {
  const o=cyl(g,m,x,y,z,r,d,n)
  o.rotation.x=PI/2
  return o
}
function star(g,m,x,y,z,r,points=5,angle=0){
  const s=new T.Shape()
  for(let i=0;i<points*2;i++){
    const a=PI*i/points+angle,len=r*(i%2?.459:1)
    s[i?'lineTo':'moveTo'](Math.sin(a)*len,Math.cos(a)*len)
  }
  s.closePath()
  mesh(g,new T.ExtrudeGeometry(s,{depth:.008,bevelSegments:1,bevelSize:.003,bevelThickness:.002}),m,x,y,z)
}

const patina=mat(0x754430,.84,.26),gilt=mat(0xffce67,.23,.78),cobalt=mat(0x234880,.25,.4)
function toolSet(g,grade){
  for(let j=0;j<(grade===0?1:2);j++){
    const o=group(g,-.315+j*.214,.04,.014)
    o.rotation.z=-.41
    const m=grade===0?patina:grade===2?brass:grade===3?gilt:j?silver:brass
    const h=j?.256:.31
    bar(o,m,[0,-h,0],[0,h-.02,0],.035,8)
    box(o,antique,0,-.003,.031,.017,.322,.007,.003)
    if(grade===3)for(const y of [-.142,.142])cyl(o,cobalt,0,y,0,.039,.027,12)
    torus(o,m,0,-h,0,.055,.021,24,7)
    for(let k of [-1,1]){
      tube(o,m,[[0,h-.059,0],[k*.062,h-.024,0],[k*.076,h+.019,0],[k*.055,h+.076,0]],.023,15,7)
    }
  }
  for(let i of [-1,1]){
    const h=group(g,.275+.105*i,.028,.022)
    h.rotation.z=-.38
    cyl(h,silver,0,.115,0,.018,.427,12)
    box(h,silver,0,.326,0,.05,.081,.013,.004)
    cyl(h,dark,0,-.195,0,.06,.301,16)
    cyl(h,grade===3?cobalt:grade===2?brass:i<0?red:blue,0,-.194,0,.065,.233,12)
    for(let j of [-1,1])cyl(h,brass,0,-.193+j*.139,0,.064,.027,16)
  }
}
function keys(g,grade) {
  torus(g,grade===0?patina:grade===3?gilt:silver,0,.194,.052,.182,.02,48)
  for(let i=grade===0?0:-1;i<=1;i++){
    const o=group(g,i*.156,.081+Math.abs(i)*.083,.056+Math.abs(i)*.012)
    o.rotation.z=i*.641+.09
    const m=grade===0?patina:grade===3?gilt:i===1?silver:brass
    torus(o,m,0,0,0,.091,.024,34)
    bar(o,m,[0,-.092,0],[0,-.421,0],.025,12)
    for(let v of [-.136,-.308])cyl(o,m,0,v,0,.038,.022,16)
    if(grade>=2){
      disc(o,grade===3?red:blue,0,0,.005,.072)
      decal(o,lettering(String(i+2),'#ffe9ae',72),0,0,.014,.067,.089)
    }
    for(let j=0;j<3;j++)box(o,m,j%2?.035:.052,-.339-j*.037,0,j%2?.067:.115,.027,.031,.002)
  }
}
function record(g,grade) {
  const ink=[patina,red,blue,cobalt][grade]
  const o=group(g,-.052,0)
  box(o,grade===0?antique:ivory,-.142,0,0,.699,.7,.026,.008).rotation.z=.081
  box(o,ink,-.149,.036,.017,.584,.509,.012,.004).rotation.z=.081
  disc(o,cores,.166,.011,.048,.374,.03,72)
  for(let i=0;i<20;i++)torus(o,i%4?dark:silver,.166,.011,.063,.132+i*.012,.0017,54,4)
  disc(o,ink,.166,.011,.064,.129,.007)
  torus(o,brass,.166,.011,.068,.111,.006,32)
  disc(o,ivory,.166,.011,.069,.013)
  if(grade===0)for(const y of [.134,.226])box(o,antique,.285,y,.066,.188,.004,.003).rotation.z=.65
  if(grade===3)star(o,gilt,-.32,.13,.025,.096)
  decal(o,lettering(['78','JAZZ','TEST','VOL. 1'][grade],'#f7df8f',80),.166,.062,.071,.144,.055)
  for(let i=-1;i<=1;i++)box(o,brass,-.347,-.155+i*.027,.035,.144,.01,.014).rotation.z=.08
}
function compass(g,grade) {
  const finish=[patina,silver,brass,gilt][grade]
  disc(g,antique,0,-.022,.048,.361,.086)
  torus(g,finish,0,.329,.058,.061,.014,27)
  torus(g,finish,0,-.022,.096,.337,.031,54)
  disc(g,grade===0?antique:ivory,0,-.022,.091,.311)
  for(let i=0;i<64;i++) {
    const a=i/64*TAU
    box(g,dark,.284*Math.sin(a),-.022+.284*Math.cos(a),.1,i%4?.004:.008,i%4?.019:.036,.008).rotation.z=-a
    if(i%16===0)decal(g,lettering('NESW'[i/16],'#392416',75),.222*Math.sin(a),-.022+.222*Math.cos(a),.109,.065,.062)
  }
  star(g,grade===3?cobalt:blue,0,-.022,.107,grade===3?.215:.179,grade===3?16:8)
  if(grade===3)torus(g,gilt,0,-.022,.104,.257,.005,52,6)
  const arrow=group(g,0,-.022,.135);arrow.rotation.z=-.379
  for(let i of [-1,1])cyl(arrow,i===1?red:silver,0,i*.117,0,.045,.231,4,.002).rotation.z=i>0?0:PI
  ball(arrow,brass,0,0,.028,.041)
}
function coins(g,grade) {
  const rim=[dark,antique,brass,gilt][grade]
  for(let j=-1;j<=1;j++){
    const o=group(g,j*.318,j===0?.123:-.095,j===0?.112:.051)
    const r=j===0?.249:.214
    disc(o,antique,0,0,0,r,.047)
    disc(o,rim,0,0,.017,r*.97,.03)
    disc(o,grade<2?patina:j===0?red:blue,0,0,.032,r*.816)
    torus(o,rim,0,0,.042,r*.822,.012,36)
    star(o,grade===0?silver:grade===3?gilt:brass,0,0,.046,r*.678,5,j*.29)
    for(let i=0;grade===3&&i<22;i++) {
      const a=i/22*TAU
      ball(o,brass,r*.711*Math.sin(a),r*.711*Math.cos(a),.045,.009,.009,.009,6)
    }
  }
}
function film(g,grade) {
  const o=group(g,-.082,0)
  disc(o,dark,0,0,.064,.356,.092,64)
  disc(o,[patina,silver,blue,gilt][grade],0,0,.109,.376,.016,64)
  for(let i=0;i<7;i++){
    const a=i/7*TAU,x=.228*Math.cos(a),y=.228*Math.sin(a)
    disc(o,dark,x,y,.118,.081,.013,22)
    torus(o,brass,x,y,.123,.084,.005,24,5)
  }
  for(let r of [.102,.356])torus(o,antique,0,0,.12,r,.009,52,6)
  disc(o,dark,0,0,.123,.059)
  disc(o,brass,0,0,.134,.034,.021,6)
  for(let i=0;i<(grade===0?0:grade===1?11:16);i++){
    const chip=group(g,.26+Math.sin(.26*i)*.156,.302-i*.041,.039)
    chip.rotation.z=-.725*Math.cos(.26*i)
    box(chip,cores,0,0,0,.192,.059,.008)
    box(chip,grade===3?red:antique,0,0,.005,.132,.031,.004)
    for(let k of [-1,1])box(chip,ivory,k*.081,0,.005,.009,.012,.005)
  }
}
const flatCargo={kit:toolSet,key:keys,record,compass,token:coins,film}
const library=new Map()

function easelTray() {
  const base=group()
  const easel=group(base,0,.508,.028)
  easel.rotation.x=-.268
  box(easel,wood(0x814627),0,0,-.046,1.31,.97,.107,.037)
  box(easel,brass,0,0,-.001,1.268,.93,.025,.023)
  box(easel,fabric(0x14383f),0,0,.013,1.211,.874,.02,.018)
  for(let i of [-1,1])for(let j of [-1,1]) {
    disc(easel,antique,i*.609,j*.438,.012,.019,.017,8)
    beam(base,antique,[i*.403,.014,j*.183],[i*.403,.416,-.034],.051,.056,.006)
  }
  return {base,specimen:group(easel,0,0,.051),size:v3(1.31,1,.475)}
}

function standingTray(build,grade) {
  const base=group(),specimen=group(base)
  const board=wood(0x724126,7),felt=fabric(0x173632)
  box(base,board,0,.046,0,1.32,.093,.776,.032,2)
  box(base,antique,0,.091,0,1.274,.018,.727,.012)
  box(base,felt,0,.105,0,1.237,.020,.693,.009)
  for(const side of [-1,1]) {
    box(base,brass,side*.479,.051,.388,.114,.057,.012,.007)
    for(const offset of [-1,1])disc(base,antique,side*.479+offset*.032,.051,.397,.009,.006,8)
  }
  build(specimen,grade)
  const bounds=new T.Box3().setFromObject(specimen,true),center=bounds.getCenter(v3())
  specimen.position.set(-center.x,.115-bounds.min.y,-center.z)
  return {base,specimen,size:v3(1.32,Math.max(.84,bounds.max.y-bounds.min.y+.115),.78)}
}

export function makeAccessory(parent,kind,grade=1,packing=null) {
  const standing=Object.hasOwn(standingCargo,kind)
  const level=Number.isInteger(grade)?Math.max(0,Math.min(3,grade)):1
  const key=kind+level
  if(!library.has(key)) {
    const {base,specimen,size}=standing?standingTray(standingCargo[kind],level):easelTray()
    if(!standing)flatCargo[kind](specimen,level)
    const bounds=new T.Box3().setFromObject(standing?specimen:base,true)
    blob(base,0,0,0,1.87,.96,.61)
    library.set(key,{base:batch(base),size,bounds})
  }
  const {base,size,bounds}=library.get(key)
  const turn=base.clone()
  turn.position.set(.092,.418,-1.731)
  parent.add(turn)
  const result={turn,kind,size:size.clone()}
  if(packing) {
    const unpack=addUnpack(turn,bounds,packing,level,standing?.116:Math.max(0,bounds.min.y))
    if(unpack) {
      unpack(0)
      result.unpack=unpack
    }
  }
  return result
}
