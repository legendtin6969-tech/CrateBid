import * as T from 'three'
import {ball, bar, beam, box, cyl, group, lathe, mat, mesh, PI, TAU, torus, tube, v3} from '../world/geometry.js'

const ink=mat(0x23282a,.72,.06)
const rubber=mat(0x252423,.89,.03)
const steel=mat(0x9daeb2,.34,.61)
const paper=mat(0xf0dfb3,.82,.01)
const rust=mat(0x683e2c,.87,.12)
const rawMetal=mat(0x515553,.64,.32)
const porcelain=mat(0xece7d4,.23,.06)
const cobalt=mat(0x254a8e,.34,.17)
const oak=mat(0x896141,.72,.06)
const bronze=mat(0xb77934,.36,.61)
const gold=mat(0xedc383,.31,.55)

function aged(grade,colors,metalness=.3) {
  return mat(colors[grade],[.79,.55,.41,.29][grade],metalness)
}
function ring(g,m,y,r,t=.012,z=0) {
  return torus(g,m,0,y,z,r,t,44,8).rotateX(PI/2)
}
function disc(g,m,x,y,z,r,d,n=48) {
  return cyl(g,m,x,y,z,r,d,n).rotateX(PI/2)
}
function bolt(g,m,x,y,z,r=.015) {
  disc(g,m,x,y,z,r,.014,6)
  box(g,ink,x,y,z+.007,r*1.1,.003,.002).rotation.z=(x+y)*5
}

// Small losses in enamel or lacquer sit directly on the host surface.
function chips(g,grade,x,y,z,width,height) {
  if(grade>1)return
  const change=grade===0?9:4
  for(let i=0;i<change;i++){
    const f=i/(change-1)
    const flake=box(g,i%3?rawMetal:rust,x+width*(f-.5),y+height*.5*Math.sin(i*2.7),z,.023+f*.015,.009+f*.012,.003,.001)
    flake.rotation.z=.36*Math.sin(i*2.1)
  }
}

function enamelWear(g,grade,y,radiusAt) {
  if(grade>1)return
  const outline=[[-.8,.4],[-.58,-.58],[.23,-.66],[.9,-.05],[.66,.56],[-.04,.72]]
  for(let i=0;i<(grade===0?9:4);i++){
    const center=(i-4)*.105
    const baseY=y+.014*Math.cos(i*4.2)
    const width=.047+.015*Math.sin(i*2)
    const height=.012+.010*Math.cos(i*3.3)**2
    const positions=[]
    const add=(x,v)=>{
      const alpha=center+x*width
      const h=baseY+v*height
      const radius=radiusAt(h)+.0015
      positions.push(radius*Math.sin(alpha),h,radius*Math.cos(alpha))
    }
    for(let j=0;j<outline.length;j++){
      add(0,0)
      add(...outline[j])
      add(...outline[(j+1)%outline.length])
    }
    const patch=new T.BufferGeometry()
    patch.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    patch.computeVertexNormals()
    mesh(g,patch,i%3?rawMetal:rust,0,0,0,false)
  }
}

const digits={
  1:[[[0,1],[.42,1.4],[.42,-1.4]],[[0,-1.4],[.85,-1.4]]],
  2:[[[0,.95],[.25,1.4],[.75,1.4],[1,1],[.97,.6],[0,-1.15],[0,-1.4],[1,-1.4]]],
  3:[[[0,1.4],[.78,1.4],[1,1],[.8,.3],[.36,0],[.83,-.23],[1,-.8],[.8,-1.4],[0,-1.4]]],
  6:[[[.92,1.4],[.53,1.34],[.17,.72],[0,-.32],[.07,-.96],[.35,-1.4],[.8,-1.35],[1,-.88],[.92,-.31],[.62,.03],[.09,-.08]]],
  9:[[[.07,-1.4],[.48,-1.26],[.83,-.6],[1,.47],[.88,1.06],[.62,1.4],[.18,1.34],[0,.82],[.09,.29],[.39,-.04],[.93,.05]]]
}
function numeral(g,value,x,y,z) {
  const width=.026,height=.016
  value.split('').forEach((digit,i)=>{
    const shift=x-width*(value.length-.2)*.61+i*width*1.24
    for(const path of digits[digit]){
      for(let k=1;k<path.length;k++){
        const [a,b]=path[k-1],[c,d]=path[k]
        bar(g,ink,[shift+a*width,y+b*height,z],[shift+c*width,y+d*height,z],.0024,5)
      }
    }
  })
}
function alarm(g,grade) {
  const caseMetal=aged(grade,[0x71512f,0xa37444,0xc39357,0xd5a466],.66)
  const trim=grade<2?bronze:gold
  const dial=aged(grade,[0xc8a879,0xe2c18d,0xf2dfb6,0xf9e9c4],.01)
  const dialY=.365
  disc(g,caseMetal,0,dialY,-.029,.287,.192)
  disc(g,caseMetal,0,dialY,-.126,.254,.026)
  torus(g,trim,0,dialY,-.129,.241,.008,48,7)
  disc(g,ink,0,dialY,.067,.268,.021)
  torus(g,trim,0,dialY,.084,.267,.015,56,9)
  disc(g,dial,0,dialY,.084,.252,.012)
  torus(g,caseMetal,0,dialY,.092,.245,.003,48,6)
  if(grade===3)torus(g,bronze,0,dialY,.091,.188,.0025,56,6)

  for(let i=0;i<60;i++){
    const a=i*TAU/60
    const isHour=i%5===0
    const length=isHour?.024:.009
    const r=.230-length/2
    box(g,ink,r*Math.sin(a),dialY+r*Math.cos(a),.093,isHour?.006:.003,length,.003).rotateZ(-a)
  }
  for(const [n,x,y] of [['12',0,.173],['3',.171,0],['6',0,-.171],['9',-.171,0]])numeral(g,n,x,dialY+y,.094)
  beam(g,ink,[.018,dialY-.014,.105],[-.095,dialY+.063,.105],.013,.005,.002)
  if(grade!==0)beam(g,ink,[-.019,dialY-.012,.112],[.119,dialY+.103,.112],.009,.004,.001)
  beam(g,mat(0xa23525,.56),[-.014,dialY+.025,.118],[.009,dialY-.139,.118],.004,.003)
  disc(g,trim,0,dialY,.12,.011,.013,12)
  for(const side of [-1,1]){
    const foot=side*.177
    bar(g,caseMetal,[side*.13,.121,-.015],[foot,.019,.065],.021,12)
    ball(g,trim,foot,.018,.067,.032,.018,.031,12)
    const bell=group(g,side*.212,.648,-.03)
    bell.rotation.z=-side*(grade===0&&side===1?.39:.25)
    lathe(bell,caseMetal,[[0,.089],[.027,.088],[.057,.075],[.083,.046],[.098,.015],[.108,.005],[.108,-.007],[.087,-.011],[.074,.027],[.048,.057],[0,.075]],0,0,0,36)
    ring(bell,trim,-.004,.103,.008)
    cyl(bell,ink,0,.014,0,.039,.017,18)
    bar(g,caseMetal,[side*.158,.548,-.022],[side*.203,.663,-.028],.024,12)
    cyl(bell,trim,0,.095,0,.019,.032,12)
    disc(g,trim,side*.091,dialY-.055,-.148,.035,.024,12)
    box(g,caseMetal,side*.091,dialY-.055,-.161,.077,.019,.013,.004)
  }
  bar(g,caseMetal,[0,.121,-.107],[0,.018,-.152],.017,12)
  ball(g,trim,0,.015,-.153,.022,.015,.023,12)
  torus(g,trim,0,.705,-.055,.066,.009,28,8)
  bar(g,caseMetal,[0,.619,.017],[0,.724,.031],.008,12)
  ball(g,trim,0,.729,.032,.038,.016,.017)
  if(grade<2)chips(g,grade,-.113,dialY-.232,.092,.12,.020)
  if(grade===0)tube(g,mat(0xb79d73,.88),[[.085,dialY+.213,.095],[.058,dialY+.168,.095],[.082,dialY+.123,.095],[.046,dialY+.065,.095]],.003,8,5)
}

function lantern(g,grade) {
  const coat=aged(grade,[0x535b4d,0x516457,0x356458,0x2d665a],.38)
  const trim=grade>1?bronze:rawMetal
  lathe(g,coat,[[0,0],[.188,0],[.221,.015],[.229,.046],[.212,.078],[.191,.089],[.182,.142],[.172,.162],[.133,.18],[0,.18]],0,0,0,52)
  ring(g,trim,.052,.215,.008)
  ring(g,trim,.135,.179,.009)
  cyl(g,ink,0,.179,0,.139,.013,28)
  lathe(g,coat,[[0,.561],[.137,.561],[.177,.572],[.205,.592],[.211,.612],[.192,.64],[.158,.66],[.146,.717],[.128,.731],[.101,.741],[.098,.764],[0,.765]],0,0,0,52)
  ring(g,trim,.614,.200,.009)
  ring(g,trim,.721,.137,.007)
  const glass=mat(grade===0?0xd4af76:0xffdfa4,.22,.05,{
    transparent:true,opacity:grade===0?.48:.34,depthWrite:false,side:T.DoubleSide
  })
  const globe=lathe(g,glass,[[.119,.177],[.148,.194],[.166,.252],[.175,.336],[.17,.423],[.154,.500],[.128,.563]],0,0,0,44)
  globe.castShadow=false
  const ember=mat(0xe6a34e,.61,.02,{emissive:0x9b4511,emissiveIntensity:.38})
  cyl(g,bronze,0,.195,0,.062,.037,24)
  ball(g,ember,0,.244,0,.026,.054,.026,12)
  cyl(g,ink,0,.227,0,.016,.045,12)
  for(let i=0;i<6;i++){
    const a=(i+.5)*TAU/6,o=group(g)
    o.rotation.y=a
    tube(o,coat,[[0,.111,.172],[0,.185,.190],[0,.315,.205],[0,.478,.199],[0,.599,.170]],.015,16,7)
    tube(o,trim,[[0,.249,.204],[0,.357,.207],[0,.451,.202]],.006,10,6)
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    box(g,ink,.142*Math.sin(a),.693,.142*Math.cos(a),.022,.028,.008,.004).rotateY(a)
  }
  for(const side of [-1,1]){
    disc(g,trim,side*.159,.677,.009,.028,.030,16)
    bar(g,coat,[side*.158,.67,-.008],[side*.207,.742,-.01],.016,12)
  }
  tube(g,coat,[[-.167,.674,-.002],[-.251,.807,-.012],[-.199,.945,-.016],[0,1.011,-.014],[.199,.946,-.016],[.251,.807,-.012],[.167,.674,-.002]],.012,40,8)
  tube(g,grade>1?oak:rubber,[[-.119,.986,-.017],[-.059,1.008,-.014],[0,1.013,-.014],[.059,1.008,-.014],[.119,.986,-.017]],.020,16,8)
  if(grade>1){
    ring(g,trim,.591,.198,.004)
    disc(g,gold,0,.059,.221,.037,.011,24).scale.x=1.5
    for(const side of [-1,1])bolt(g,bronze,side*.034,.059,.229,.008)
  }else enamelWear(g,grade,.038,y=>y<.046?.221+(y-.015)*.008/.031:.229-(y-.046)*.017/.032)
}

function drill(g,grade) {
  const enamel=aged(grade,[0x803c28,0xa04328,0xa72b22,0xba3626],.29)
  const bright=grade<2?rawMetal:steel
  const tool=group(g,0,0,-.072)
  const axial=(m,x,r,d,tip=r)=>cyl(tool,m,x,.503,0,r,d,40,tip).rotateZ(-PI/2)
  axial(rubber,-.312,.136,.091,.141)
  axial(bright,-.359,.111,.010)
  for(let i=0;i<5;i++){
    const y=.503+(i-2)*.028
    box(tool,ink,-.366,y,0,.009,.012,.145-Math.abs(i-2)*.016,.003)
  }
  axial(enamel,-.165,.154,.33,.15)
  axial(enamel,.066,.143,.148,.117)
  axial(bright,.185,.107,.11,.088)
  axial(ink,.245,.089,.053)
  axial(bright,.303,.085,.066,.059)
  axial(ink,.348,.063,.03,.045)
  axial(bright,.389,.027,.061,.018)
  for(let i=0;i<4;i++)axial(steel,.213+i*.012,.085,.005)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    const flute=box(tool,ink,.298,.503+.078*Math.cos(a),.078*Math.sin(a),.049,.006,.008,.001)
    flute.rotation.x=a
  }
  for(let i=0;i<8;i++){
    const slot=box(tool,ink,-.255+i*.026,.546,.149,.012,.075,.007,.002)
    slot.rotation.z=-.18
  }
  beam(tool,enamel,[-.194,.453,0],[-.273,.073,0],.158,.172,.043)
  beam(tool,rubber,[-.205,.317,.023],[-.267,.081,.023],.145,.145,.028)
  box(tool,ink,-.278,.066,0,.173,.128,.176,.037)
  for(let i=0;i<5;i++){
    const strip=box(tool,bright,-.253+i*.010,.115+i*.033,.101,.075,.009,.004,.002)
    strip.rotation.z=.16
  }
  tube(tool,bright,[[-.120,.435,.015],[-.064,.405,.015],[-.086,.344,.015],[-.153,.316,.015]],.015,16)
  box(tool,grade<2?rust:bronze,-.120,.405,.032,.061,.058,.081,.013)
  for(const x of [-.279,-.019])bolt(tool,bright,x,.468,.150)
  box(tool,grade<2?bronze:gold,.066,.502,.121,.097,.090,.013,.012)
  for(const d of [-1,1])box(tool,ink,.066,.503+d*.017,.129,.063,.009,.005)
  if(grade<2)chips(tool,grade,-.151,.47,.153,.13,.038)
  if(grade===3){
    axial(gold,.015,.150,.011)
    axial(gold,-.033,.150,.008)
  }
  // A cord and wood cradle support the tool while keeping its silhouette open.
  tube(g,rubber,[[-.308,.063,-.146],[-.377,.040,-.202],[-.478,.026,-.171],[-.508,.022,.025],[-.358,.019,.092],[-.267,.020,.070]],.012,32,7)
  box(g,rubber,-.268,.020,.084,.052,.039,.039,.007)
  box(tool,oak,.214,.153,0,.182,.306,.115,.014)
  box(tool,rubber,.214,.316,0,.188,.035,.126,.009)
  bar(tool,bronze,[.214,.330,0],[.214,.409,0],.042,12)
  const rack=group(g,.091,0,.188)
  box(rack,oak,0,.029,0,.863,.058,.210,.012)
  box(rack,ink,0,.063,0,.786,.022,.173,.007)
  for(let i=0;i<4;i++){
    const z=-.054+i*.036
    const len=.50+i*.056
    bar(rack,i===0&&grade===0?rawMetal:steel,[-len*.5,.088,z],[len*.5,.088,z],.009+i*.001,12,.003)
    const helix=Array.from({length:25},(_,j)=>{
      const angle=j*TAU/6
      return [-len*.25+j*len*.026,.088+(.009+i*.001)*Math.cos(angle),z+(.009+i*.001)*Math.sin(angle)]
    })
    tube(rack,bright,helix,.0026,24,6)
  }
  for(const x of [-.312,.293])box(rack,bronze,x,.09,0,.027,.010,.143,.004)
}

function taperedSpout(g,m) {
  const path=new T.CatmullRomCurve3([v3(.209,.187,0),v3(.340,.243,0),v3(.415,.334,0),v3(.483,.446,0),v3(.539,.495,0)])
  const geometry=new T.TubeGeometry(path,24,1,20)
  const p=geometry.attributes.position
  for(let i=0;i<=24;i++){
    const t=i/24,center=path.getPointAt(t)
    const r=.083-.042*t+.007*Math.sin(t*PI)
    for(let j=0;j<=20;j++){
      const index=i*21+j
      const point=v3().fromBufferAttribute(p,index).sub(center).multiplyScalar(r).add(center)
      p.setXYZ(index,point.x,point.y,point.z)
    }
  }
  geometry.computeVertexNormals()
  mesh(g,geometry,m)
  const tip=path.getPointAt(1),axis=path.getTangentAt(1)
  const face=torus(g,bronze,tip.x,tip.y,tip.z,.040,.006,32,8)
  face.quaternion.setFromUnitVectors(v3(0,0,1),axis)
  const inside=tip.clone().addScaledVector(axis,-.010)
  const interior=cyl(g,ink,inside.x,inside.y,inside.z,.037,.004,30)
  interior.quaternion.setFromUnitVectors(v3(0,1,0),axis)
}
function teapot(g,grade) {
  const enamel=aged(grade,[0x4b586a,0x385b74,0x2e617c,0x284d77],.24)
  const trim=grade>1?gold:bronze
  lathe(g,enamel,[[0,0],[.168,0],[.187,.019],[.229,.059],[.264,.128],[.273,.214],[.258,.306],[.222,.368],[.185,.393],[.175,.426],[.156,.426],[.140,.395],[0,.397]],0,0,0,56)
  lathe(g,enamel,[[0,.404],[.164,.404],[.179,.419],[.176,.441],[.151,.458],[.111,.486],[.059,.496],[0,.499]],0,0,0,48)
  ring(g,trim,.417,.174,.008)
  ring(g,trim,.034,.199,.008)
  cyl(g,trim,0,.508,0,.024,.032,20)
  ball(g,grade===3?gold:oak,0,.537,0,.049,.030,.043)
  taperedSpout(g,enamel)
  for(const side of [-1,1]){
    const eye=torus(g,trim,side*.241,.350,.018,.037,.009,22,8)
    eye.rotation.y=side*.2
    bolt(g,bronze,side*.232,.353,.028,.013)
  }
  tube(g,trim,[[-.242,.350,.012],[-.304,.502,.012],[-.251,.701,.009],[0,.809,.012],[.251,.701,.009],[.304,.502,.012],[.242,.350,.012]],.015,40,9)
  tube(g,grade===3?gold:oak,[[-.144,.777,.011],[-.074,.798,.012],[0,.809,.012],[.074,.798,.012],[.144,.777,.011]],.028,24,9)
  if(grade>1) {
    ring(g,gold,.115,.260,.005)
    ring(g,gold,.319,.247,.004)
    for(let i=0;i<(grade===3?10:5);i++){
      const a=i*TAU/(grade===3?10:5)
      const petal=group(g,.27*Math.sin(a),.205,.271*Math.cos(a))
      petal.rotation.y=a
      for(const x of [-1,1])ball(petal,gold,x*.019,.018,.001,.009,.024,.003,8).rotateZ(-x*.57)
      ball(petal,porcelain,0,-.013,.004,.011,.008,.003,8)
    }
  }else enamelWear(g,grade,.204,y=>y<.214?.264+(y-.128)*.009/.086:.273-(y-.214)*.015/.092)
}

// Shape the actual surface and its trim together in the object's coordinates.
function weather(mesh,shape){
  mesh.updateMatrix()
  const inv=mesh.matrix.clone().invert()
  const v=v3(),p=mesh.geometry.attributes.position
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrix)
    shape(v)
    v.applyMatrix4(inv)
    p.setXYZ(i,v.x,v.y,v.z)
  }
  mesh.geometry.computeVertexNormals()
}
function tea(g,grade) {
  const ceramic=grade===0?paper:porcelain
  const rim=grade>1?gold:cobalt
  lathe(g,ceramic,[[0,0],[.190,0],[.20,.012],[.301,.030],[.332,.051],[.336,.072],[.313,.081],[.266,.063],[.153,.043],[0,.043]],0,0,0,56)
  ring(g,rim,.067,.323,.005)
  const bowl=lathe(g,ceramic,[[0,.043],[.109,.043],[.122,.057],[.138,.080],[.186,.115],[.222,.165],[.252,.237],[.258,.302],[.243,.305],[.228,.238],[.194,.181],[.145,.134],[.103,.100],[0,.100]],0,0,0,56)
  const lip=ring(g,rim,.299,.252,.006)
  if(!grade)for(const part of [bowl,lip])weather(part,p=>{
    if(p.y>.285&&p.z>0)p.y-=.029*Math.max(0,1-Math.abs(p.x+.105)/.05)
  })
  ring(g,cobalt,.273,.254,.008)
  ring(g,cobalt,.099,.155,.006)
  for(let j=0;j<(grade===3?16:12);j++){
    const petal=group(g)
    petal.rotation.y=j*TAU/(grade===3?16:12)
    tube(petal,cobalt,[[-.041,.248,.248],[0,.155,.218],[.041,.248,.248]],.006,12,6)
    ball(petal,grade>1?gold:cobalt,0,.232,.253,.008,.014,.004,8)
  }
  if(grade<2)tube(g,rust,[[.11,.295,.224],[.084,.273,.237],[.078,.235,.233],[.066,.219,.221]],.0025,9,5)
}

function flask(g,grade) {
  const enamel=aged(grade,[0x4f6f73,0x397d86,0x2f8892,0x2e8596],.28)
  const wall=lathe(g,enamel,[[0,0],[.155,0],[.178,.024],[.178,.138],[.178,.185],[.178,.231],[.179,.282],[.179,.488],[.168,.531],[.139,.552],[.116,.565],[.104,.600],[0,.60]],0,0,0,48)
  if(!grade)weather(wall,p=>{
    if(p.z>0)p.z-=.048*Math.max(0,1-((p.x+.083)/.083)**2-((p.y-.19)/.081)**2)**2
  })
  ring(g,steel,.027,.173,.011)
  ring(g,steel,.532,.150,.010)
  cyl(g,grade>1?gold:steel,0,.619,0,.119,.061,32)
  cyl(g,ink,0,.664,0,.113,.043,32)
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    box(g,steel,.113*Math.sin(a),.661,.113*Math.cos(a),.009,.026,.006,.002).rotateY(a)
  }
  tube(g,grade>1?bronze:steel,[[.157,.519,0],[.254,.478,0],[.264,.271,0],[.227,.206,0],[.173,.218,0]],.015,26,8)
  disc(g,grade>1?gold:paper,0,.330,.180,.096,.008,34)
  disc(g,ink,0,.330,.185,.074,.006,34)
  for(const x of [-1,1])beam(g,steel,[x*.041,.300,.191],[0,.362,.191],.017,.004,.003)
  if(grade>1)ring(g,bronze,.188,.180,.005)
  if(grade<2)chips(g,grade,-.046,.118,.173,.134,.030)
}

function radioCell(g,grade) {
  const shell=aged(grade,[0x565650,0x444d4c,0x37474c,0x384953],.25)
  const edge=aged(grade,[0x674938,0xa04d33,0xb34c31,0xc25b33],.26)
  box(g,shell,0,.255,0,.759,.486,.474,.053,2)
  for(const i of [-1,1]){
    box(g,edge,i*.358,.253,0,.071,.475,.483,.024)
    for(const z of [-1,1])box(g,rubber,i*.272,.020,z*.145,.141,.040,.077,.009)
    tube(g,rubber,[[i*.241,.489,0],[i*.197,.562,0],[i*.103,.571,0],[i*.102,.490,0]],.019,17,8)
  }
  box(g,ink,0,.286,.241,.613,.308,.019,.017)
  box(g,steel,-.110,.367,.254,.287,.087,.011,.008)
  box(g,mat(0x24473b,.39,.12),-.110,.367,.262,.253,.063,.007,.004)
  const charge=mat(0x8eb068,.4,.07,{emissive:0x486320,emissiveIntensity:.37})
  for(let i=0;i<5;i++)box(g,i<=grade+1?charge:rawMetal,-.193+i*.039,.367,.267,.029,.026,.004,.003)
  disc(g,bronze,.205,.369,.266,.039,.013,24)
  for(const i of [-1,1]){
    box(g,steel,i*.136,.210,.255,.154,.069,.013,.009)
    box(g,ink,i*.136,.210,.263,.103,.034,.008,.004)
    for(const side of [-1,1])bolt(g,steel,i*.299,.274+side*.09,.252,.012)
  }
  for(let i=0;i<9;i++)box(g,ink,-.224+i*.056,.263,-.239,.031,.139,.014,.004)
  if(grade>1)for(const y of [.112,.128])box(g,grade===3?gold:steel,0,y,.239,.566,.007,.008)
  if(grade<2)chips(g,grade,-.108,.100,.241,.206,.026)
}

export const standingCargo={alarm,lantern,drill,teapot,tea,flask,radioCell}
