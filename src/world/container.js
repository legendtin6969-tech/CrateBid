import * as T from 'three'
import { add, box, mesh, group, plane, bar, beam, cyl, ball, tube, torus, v3, mat, lit, flare, batch, decal, blob, PI, TAU } from './geometry.js'
import { steel, wood, hazard, lettering, badgeHazard, shippingLabel, label } from './finishes.js'
import { ease, mix } from '../game/random.js'

const iron=mat(0x38414b,.48,.56),gunmetal=mat(0x5c6570,.42,.6),brass=mat(0xb99661,.42,.56)
const silver=mat(0xbec0ba,.46,.62),seal=mat(0x141b25,.9,.04)
const inks=['#e0d7b8','#242c30']

function bolt(root,x,y,z,r=.018,m=silver) {
  cyl(root,m,x,y,z,r,.015,6).rotation.x=PI/2
}
function corner(root,x,y,z,paint) {
  box(root,paint,x,y,z,.204,.186,.185,.014)
  box(root,seal,x,y,z+.095,.095,.114,.011,.005)
  for(let i of [-1,1]) bolt(root,x+i*.074,y,z+.095,.01)
}
// A trapezoidal roll-formed steel profile. Explicit flat normals at the folds.
function ribs(root,paint,width,height,n,amp) {
  const positions=[],uv=[]
  const p=width/n
  const profile=[[0,0],[.18,0],[.315,amp],[.685,amp],[.82,0],[1,0]]
  for(let i=0;i<n;i++) {
    for(let j=0;j<profile.length-1;j++) {
      const [u0,z0]=profile[j],[u1,z1]=profile[j+1]
      let x1=-width*.5+p*(i+u0), x2=-width*.5+p*(i+u1)
      for (const [r,t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
        positions.push(r?x2:x1,height*(t-.5),r?z1:z0)
        uv.push((i+(r?u1:u0))/n*Math.max(1,Math.round(width/2.7)),t)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  return mesh(root,g,paint)
}
function chain(root,points,count,r) {
  const path=new T.CatmullRomCurve3(points.map(v=>v3(...v)))
  for(let i=0;i<count;i++){
    const v=path.getPointAt(i/count)
    const link=torus(root,gunmetal,v.x,v.y,v.z,r,.0065,10,5)
    link.scale.y=1.53
    link.quaternion.setFromUnitVectors(v3(0,1,0),path.getTangentAt(i/count))
    link.rotateY(i%2?1.25:-.22)
  }
}

function loadPlate(){
  return label('loadPlate',384,264,c=>{
    c.fillStyle='#2e3c43'; c.fillRect(0,0,384,264)
    c.lineWidth=6;c.strokeStyle='#e7dab6';c.strokeRect(4,4,376,256)
    c.fillStyle='#ebe5ca';c.font='bold 26px monospace'
    c.fillText('CSC  SAFETY  APPROVAL',22,30)
    c.fillRect(22,51,338,4)
    c.font='bold 22px monospace'
    const lines=['MAX GROSS    30 480 KG','TARE          2 160 KG','NET          28 320 KG','CU.CAP.       33.1 M3']
    lines.forEach((s,i)=>c.fillText(s,22,78+i*37))
    c.fillRect(22,216,338,3)
    c.font='bold 16px monospace';c.fillText('INSPECTED     WEST TERMINAL  08',22,237)
  })
}
function door(parent,side,coats) {
  // Build doors with inner faces along +Z; local x points from hinge towards free edge.
  const pivot=group(parent,side*1.561,.13,.035)
  pivot.rotation.y=-side*.49
  const o=group(pivot,side*.737,0,.005)
  const {paint,panel,bright,edge}=coats
  box(o,seal,0,1.474,-.095,1.498,2.978,.063,.015)
  box(o,panel,0,1.48,-.047,1.428,2.91,.08,.018)
  const profile=ribs(o,panel,2.78,1.357,6,.051)
  profile.rotation.z=PI/2
  profile.position.y=1.482
  for(let i of [-1,1]){
    box(o,paint,0,1.478+i*1.409,.021,1.47,.109,.121,.014)
    box(o,paint,i*.684,1.48,.027,.097,2.92,.14,.012)
    for (let j=0;j<8;j++) bolt(o,(j-3.5)*.173,1.477+i*1.412,.088,.014,gunmetal)
    for(let j=0;j<6;j++) bolt(o,i*.68,.2+.5*j,.102,.012,gunmetal)
  }
  for(let i=0;i<4;i++) {
    const y=.232+i*.805
    const x=-side*.701
    box(o,edge,x+.096*side,y,.13,.287,.104,.05,.012)
    box(o,iron,x-.027*side,y,.109,.108,.139,.072,.012)
    cyl(o,gunmetal,x-.036*side,y,.147,.048,.257,14)
    for(let j of [-1,1]) cyl(o,silver,x-.036*side,y+.11*j,.147,.054,.036,14)
    bolt(o,x+.183*side,y,.162,.024)
  }
  for (let i of [-1,1]) {
    const x=i*.459
    cyl(o,iron,x,1.479,.111,.043,2.937,14)
    cyl(o,silver,x-.008,1.479,.124,.031,2.91,14)
    for(let j of [.121,.731,1.52,2.274,2.84]) {
      box(o,edge,x,j,.103,.165,.084,.053,.008)
      cyl(o,gunmetal,x,j,.123,.053,.104,12)
      for(let k of [-1,1])bolt(o,x+.068*k,j,.141,.013)
    }
    for(let j of [.031,2.927]) {
      cyl(o,gunmetal,x,j,.12,.053,.122,12)
      box(o,iron,x+i*.034,j,.116,.154,.082,.092,.011)
    }
    const y=.96+i*.047
    box(o,gunmetal,x-i*.148,y,.161,.358,.061,.056,.012)
    box(o,bright,x-i*.138,y+.018,.178,.327,.02,.03,.006)
    box(o,gunmetal,x-i*.262,y,.159,.093,.21,.048,.008)
    box(o,iron,x-i*.266,y,.197,.104,.064,.061,.01)
    bolt(o,x,y,.207,.036,brass)
    bolt(o,x-i*.264,y+.08,.192,.016)
  }
  if(side===-1){
    decal(o,loadPlate(),.01,.52,.078,.566,.378)
    decal(o,lettering('CBLU','#f0dfbf'),.005,2.395,.067,.726,.221)
    decal(o,lettering('081 204  6','#ecdfc0',102),.012,2.168,.066,.75,.156)
    decal(o,lettering('22G1','#e5dabb'),-.145,1.947,.065,.425,.15)
    const flag=plane(o,hazard(4),.03,1.354,.067,.6,.079)
    flag.receiveShadow=true
    decal(o,lettering('HIGH CUBE','#30241a',65,'#edb82e',9),.032,1.48,.067,.602,.154)
  } else {
    decal(o,badgeHazard(),-.004,2.361,.068,.43,.419)
    decal(o,lettering('CAUTION','#261f18',90,'#f8c433',8),-.007,2.081,.066,.602,.154)
    decal(o,shippingLabel(),-.155,.582,.069,.322,.224).rotation.z=.048
    decal(o,lettering('MAX. WGT.','#e6d6b6'),.013,1.611,.065,.602,.134)
    decal(o,lettering('30 480 KG','#e6d6b6'),.013,1.454,.065,.601,.123)
  }
  const exterior=group(o,0,0,-.133)
  exterior.rotation.y=PI
  const skin=ribs(exterior,panel,2.837,1.42,6,.059)
  skin.rotation.z=PI/2
  skin.position.y=1.483
  for (let i of [-1,1]) {
    box(exterior,paint,0,1.48+i*1.407,.039,1.46,.124,.112,.013)
    box(exterior,paint,i*.687,1.48,.039,.1,2.865,.127,.012)
    const x=i*.452
    cyl(exterior,gunmetal,x,1.473,.13,.05,2.954,16)
    cyl(exterior,silver,x-.007,1.48,.155,.036,2.941,16)
    for(let y of [.124,.724,1.56,2.32,2.837]) {
      box(exterior,edge,x,y,.108,.193,.109,.079,.008)
      cyl(exterior,gunmetal,x,y,.147,.064,.115,12)
      for(let k of [-1,1])bolt(exterior,x+k*.076,y,.162,.013)
    }
    const y=1.02+i*.094
    box(exterior,silver,x-i*.156,y,.206,.39,.067,.073,.011)
    box(exterior,iron,x-i*.255,y,.211,.103,.244,.08,.012)
    box(exterior,gunmetal,x-i*.255,y,.257,.13,.081,.058,.01)
    bolt(exterior,x,y,.257,.035,brass)
    for(let j of [-1,1])bolt(exterior,x-i*.255,y+.088*j,.255,.016)
    plane(exterior,hazard(4),i*.012,1.469+i*1.398,.107,.603,.074)
  }
  if(side===1){
    decal(exterior,lettering('C B L U','#fcf1cb'),.007,2.48,.077,.716,.21)
    decal(exterior,lettering('489 652  0','#fcf1cb'),.007,2.25,.077,.709,.154)
    decal(exterior,lettering('22G1','#fcf1cb'),-.132,2.054,.077,.446,.137)
    decal(exterior,loadPlate(),0,.548,.078,.597,.383)
  } else {
    decal(exterior,badgeHazard(),.022,2.324,.079,.515,.503)
    decal(exterior,lettering('CAUTION','#271a0b',90,'#f8c433',8),.015,1.965,.075,.628,.174)
    decal(exterior,shippingLabel(),.067,.537,.077,.514,.361).rotation.z=.046
  }
  return batch(pivot)
}

export function makeContainer(root) {
  const shell=group(root), frame=group(shell), inside=group(shell)
  const paint=steel(0x27669a,1.15)
  const panel=steel(0x387aa6,.89,23), bright=steel(0x5e92b1,.86),edge=steel(0x293e52,1.06)
  const interior=steel(0x304b60,.8,7)
  const dark=steel(0x203242,.72)
  const coatings={paint,panel,bright,edge}
  for (let s of [-1,1]) {
    box(frame,paint,s*1.508,1.61,-.071,.157,3.13,.225,.018)
    box(frame,edge,s*1.437,1.61,-.015,.04,2.95,.096,.008)
    box(frame,bright,s*1.562,1.61,.035,.023,2.94,.028,.004)
    for(let i of [0,1]){
      corner(frame,s*1.497,.103+i*3.035,.038,edge)
    }
    box(inside,dark,s*1.58,1.612,-2.932,.111,3.19,5.87,.026)
    const wall=ribs(inside,interior,5.84,2.968,17,.054)
    wall.position.set(s*1.516,1.655,-2.974);wall.rotation.y=-s*PI/2
    for(let k of [0,1]){
      box(inside,edge,s*1.446,.244+k*2.754,-2.996,.084,.207,5.91,.016)
      box(inside,iron,s*1.405,.307+k*2.642,-2.989,.039,.05,5.91,.006)
      for(let j=0;j<8;j++) {
        torus(inside,gunmetal,s*1.384,.279+k*2.715,-.34-j*.727,.052,.011,12,6).rotation.y=PI/2
      }
    }
    box(inside,edge,s*1.395,1.65,-5.742,.137,2.92,.123,.009)
    for(let i=0;i<8;i++) bolt(frame,s*1.512,.334+i*.35,.052,.011)
  }
  box(frame,paint,0,3.123,-.032,2.91,.167,.217,.013)
  box(frame,edge,0,3.046,.009,2.82,.043,.124,.004)
  box(frame,paint,0,.109,-.033,2.92,.18,.216,.015)
  box(frame,gunmetal,0,.194,-.016,2.82,.056,.204,.006)
  box(frame,iron,0,.026,-.13,2.84,.05,.246,.005)
  for(let s of [-1,1]) {
    box(frame,seal,s*.98,.06,.078,.296,.098,.018,.008)
    box(frame,edge,s*.98,.116,.082,.33,.025,.044,.008)
    const caution=plane(frame,hazard(4),s*1.055,3.128,.082,.675,.104)
    caution.receiveShadow=true
    for(let y of [.116,3.135]) for(let x of [.31,.629]){
      box(frame,edge,x*s,y,.103,.122,.088,.073,.007)
      box(frame,gunmetal,x*s,y+.019,.159,.079,.056,.044,.006)
      bolt(frame,x*s,y,.176,.02)
    }
  }
  const id=decal(shell,lettering('C B   0 8 8','#f1e3cb',90),0,3.133,.079,.501,.088)
  box(inside,edge,0,.118,-2.966,3.06,.163,5.891,.011)
  const woodFloor = [wood(0x876445),wood(0x977451,7),wood(0x76573e,2)]
  for(let k=0;k<13;k++) {
    const x=(k-6)*.22
    box(inside,woodFloor[(k*5)%3],x,.198,-2.976,5.846,.061,.216,.006).rotation.y=PI/2
    for(let z of [-.16,-1.93,-3.82]) cyl(inside,gunmetal,x+.065,.2265,z,.009,.006,6)
  }
  const back=ribs(inside,interior,3.02,3.05,10,.067)
  back.position.set(0,1.625,-5.83)
  box(inside,dark,0,1.61,-5.878,3.08,3.19,.084)
  const top=ribs(inside,dark,5.83,2.979,19,.068)
  top.position.set(0,3.137,-2.973)
  top.rotation.set(PI/2,0,PI/2)
  box(inside,dark,0,3.197,-2.966,3.092,.083,5.832)
  for(let k=0;k<4;k++){
    box(inside,edge,0,3.045,-1.07-k*1.298,2.836,.075,.093,.006)
  }
  chain(inside,[[-1.33,3,-.48],[-1.1,2.56,-1.63],[-.82,2.5,-2.47],[-.424,3,-3.49]],43,.029)
  chain(inside,[[1.355,2.988,-1.12],[1.394,2.36,-1.852],[1.398,2.276,-2.35],[1.33,2.97,-3.56]],42,.027)
  chain(inside,[[1.393,2.39,-2.64],[1.385,2.125,-2.64],[1.384,1.665,-2.63]],12,.028)
  for(let i=0;i<2;i++){
    const x=(i?1:-1)*1.201
    tube(inside,seal,[[x,3,-1.17],[x*.76,2.89,-1.19],[0,2.99,-1.211]],.012)
  }
  for (let [z,y] of [[-1.176,2.973],[-4,2.948]]) {
    box(inside,iron,0,y,z,.584,.094,.172,.022)
    box(inside,lit(0xffde96),0,y-.041,z+.021,.442,.045,.146,.013)
    flare(shell,0,y-.067,z+.087,0xffb14f,.65,.49)
  }
  batch(frame);batch(inside)
  const left=door(shell,-1,coatings),right=door(shell,1,coatings)
  const original=[paint.map,panel.map]
  let current='088'
  function repaint(lot) {
    const palette=[[0x286c95,0x4081a9],[0x9c4232,0xb4543a],[0x256765,0x328581],[0xb67a22,0xc88a27]]
    const index=lot.finish??0
    const maps=index===0?original:palette[index].map((base,i)=>steel(base,.94,12+i).map)
    paint.map=paint.bumpMap=maps[0];panel.map=panel.bumpMap=maps[1]
    if(lot.id!==current){
      const slip=shippingLabel()
      const label=slip.image.getContext('2d')
      label.fillStyle='#f0e6c9';label.fillRect(8,47,242,52)
      label.fillStyle='#181a1c';label.font='bold 38px monospace';label.textBaseline='middle'
      label.fillText('CB '+lot.id,11,73)
      slip.needsUpdate=true
      const map=id.material.map
      const c=map.image.getContext('2d'),w=map.image.width,h=map.image.height
      c.clearRect(0,0,w,h);c.font='900 90px Arial Black, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f1e3cb'
      c.fillText('C B   '+lot.id.split('').join(' '),w/2,h*.54,w-19)
      map.needsUpdate=true;current=lot.id
    }
  }
  function setOpen(p){
    for (const [side,door] of [[-1,left],[1,right]]) {
      const k=ease((p-(side<0?.122:0))/.878)
      door.rotation.y=-side*mix(PI,.49,k)
      door.scale.x=mix(1.054,1,k)
    }
  }
  return {shell,paint,panel,left,right,frame,repaint,setOpen}
}
