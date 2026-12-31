// v8.2 Multi-pile container interiors with physical 3D clues baked onto objects,
// real perspective occlusion, hit meshes for raycast exploration, dedicated close-up
// camera angles, intermission state changes, and in-place pile unboxing rigs.
import * as T from 'three'
import {group,box,cyl,mat,v3,decal,texture,disposeTree,PI,TAU,torus,tube,bar,ball} from './geometry.js'
import {useArtifact} from './collection.js'
import {carton,crate,chest,tire,pallet} from './props.js'
import {wood,steel,lettering} from './finishes.js'
import {standingCargo} from '../models/smallCargo.js'
import {random,ease} from '../game/random.js'

const FLOOR_Y=0.229

function stickerTexture(text,bg='#f5ebd2',ink='#24201c',sub='',subColor='#8c2f1d'){
  return texture(320,160,(c,w,h)=>{
    c.fillStyle=bg;c.fillRect(0,0,w,h)
    c.strokeStyle=ink;c.lineWidth=7;c.strokeRect(7,7,w-14,h-14)
    c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
    c.font='900 44px "PingFang SC","Microsoft YaHei",sans-serif'
    c.fillText(text,w/2,sub?h*0.41:h*0.52,w-28)
    if(sub){
      c.font='800 24px monospace'
      c.fillStyle=subColor
      c.fillText(sub,w/2,h*0.76,w-28)
    }
  },false)
}

function waterRingTexture(){
  return texture(512,512,(c,w,h)=>{
    c.clearRect(0,0,w,h)
    const g=c.createRadialGradient(w/2,h/2,40,w/2,h/2,245)
    g.addColorStop(0,'rgba(66,44,22,0.14)')
    g.addColorStop(0.62,'rgba(62,38,18,0.34)')
    g.addColorStop(0.84,'rgba(48,28,12,0.72)')
    g.addColorStop(1,'rgba(48,28,12,0)')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    // Secondary tide mark
    c.strokeStyle='rgba(38,24,10,0.48)';c.lineWidth=6
    c.beginPath();c.ellipse(w*0.5,h*0.5,190,155,0.18,0,TAU);c.stroke()
  },false)
}

function moldCornerTexture(){
  return texture(256,256,(c,w,h)=>{
    c.fillStyle='#a87d4c';c.fillRect(0,0,w,h)
    const r=random(91)
    // Dark soaked waterline climbing up the cardboard
    const g=c.createLinearGradient(0,h*0.25,0,h)
    g.addColorStop(0,'rgba(72,48,26,0)')
    g.addColorStop(0.4,'rgba(60,38,18,0.58)')
    g.addColorStop(1,'rgba(36,24,14,0.88)')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let i=0;i<60;i++){
      c.fillStyle=i%3?'rgba(42,52,36,0.55)':'rgba(26,34,22,0.62)'
      c.beginPath();c.arc(r()*w,h*0.42+r()*h*0.56,4+r()*16,0,TAU);c.fill()
    }
    c.strokeStyle='rgba(30,18,8,0.65)';c.lineWidth=3
    for(let i=0;i<10;i++){
      const y=h*0.55+i*12
      c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*0.3,y+6,w*0.7,y-6,w,y+4);c.stroke()
    }
  },false)
}

function halftonePaintingTexture(){
  return texture(384,256,(c,w,h)=>{
    // Sea horizon with deliberate regular halftone dot pattern visible on close-up
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#d4c09a');g.addColorStop(0.55,'#87a5b8');g.addColorStop(1,'#3a5d75')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.fillStyle='#e5c17d';c.beginPath();c.arc(w*0.66,h*0.42,36,0,TAU);c.fill()
    // Sail silhouette
    c.fillStyle='#2a3e4d';c.beginPath();c.moveTo(w*0.28,h*0.68);c.lineTo(w*0.42,h*0.32);c.lineTo(w*0.45,h*0.68);c.closePath();c.fill()
    // Deliberate crisp CMYK halftone grid
    for(let y=8;y<h;y+=10)for(let x=8;x<w;x+=10){
      c.fillStyle=(x+y)%20?'rgba(25,45,62,0.28)':'rgba(150,70,40,0.16)'
      c.beginPath();c.arc(x,y,2.2,0,TAU);c.fill()
    }
    c.fillStyle='rgba(255,255,255,0.65)';c.font='bold 12px monospace';c.fillText('OFFSET PRINT',16,h-14)
  },false)
}

function factoryPlateTexture(title='CRATE WORKS',sub='SET 12 · ORIGINAL'){
  return texture(256,96,(c,w,h)=>{
    c.fillStyle='#1d2329';c.fillRect(0,0,w,h)
    c.strokeStyle='#e0b95a';c.lineWidth=6;c.strokeRect(5,5,w-10,h-10)
    c.fillStyle='#f6d97e';c.textAlign='center';c.textBaseline='middle'
    c.font='900 26px serif';c.fillText(title,w/2,36)
    c.fillStyle='#d5e0e8';c.font='bold 16px monospace';c.fillText(sub,w/2,68)
  },false)
}

function invoice417Texture(){
  return texture(256,192,(c,w,h)=>{
    c.fillStyle='#f5e8c8';c.fillRect(0,0,w,h)
    c.strokeStyle='#635036';c.lineWidth=4;c.strokeRect(8,8,w-16,h-16)
    c.fillStyle='#2a333b';c.textAlign='center'
    c.font='900 20px "PingFang SC",sans-serif';c.fillText('1962 原购发票',w/2,38)
    c.fillStyle='#786852';c.fillRect(36,58,184,3);c.fillRect(36,72,140,3)
    c.fillStyle='#a82e1d';c.font='900 48px monospace';c.fillText('No.417',w/2,126)
    c.fillStyle='#45525c';c.font='bold 16px sans-serif';c.fillText('双反相机 · 编号一致',w/2,162)
  },false)
}

function hubCastTexture(){
  return texture(256,256,(c,w,h)=>{
    c.fillStyle='#7e8488';c.fillRect(0,0,w,h)
    const r=random(44)
    for(let i=0;i<520;i++){
      c.fillStyle=i%2?'rgba(45,48,50,0.22)':'rgba(210,214,216,0.16)'
      c.fillRect(r()*w,r()*h,2+r()*4,2+r()*4)
    }
    c.save();c.filter='blur(2.4px)'
    c.fillStyle='#3c4044';c.font='900 28px monospace';c.textAlign='center'
    c.fillText('??-M070',w/2,h*0.46)
    c.fillText('CAST-??',w/2,h*0.62)
    c.restore()
  },false)
}

function tireWallTexture(label='27 × 1¼'){
  return texture(512,128,(c,w,h)=>{
    c.fillStyle='#1f2124';c.fillRect(0,0,w,h)
    // Cracked sidewall lines
    c.strokeStyle='#393c40';c.lineWidth=2
    for(let x=10;x<w;x+=28){
      c.beginPath();c.moveTo(x,12);c.lineTo(x+14,42);c.lineTo(x+4,74);c.stroke()
    }
    c.fillStyle='#f6e49e';c.font='900 54px monospace';c.textAlign='center';c.textBaseline='middle'
    c.fillText(label,w/2,h/2)
  },false)
}

const MAIN_SCALES={
  bike:1.35,cart:1.15,arcade:1.25,sextant:0.78,camera:0.62,gramophone:0.88,
  safe:0.95,chair:0.98,radio:0.72,cabinet:1.15,fan:0.68,vase:0.82,watch:0.52,
  painting:1.12,crown:0.56,bicycle:1.22,racket:0.78,projector:0.82,sewing:0.78,
  console:0.78,compressor:0.92,typewriter:0.66,amplifier:0.78,wheel:0.72,
  bench:0.96,chest:0.86,telescope:1.05
}

const ACCESSORY_KINDS=new Set(['alarm','teapot','lantern','drill','tea','flask','radioCell','kit','key','record','compass','token','film'])

function makeHitSphere(parent,radius,x,y,z){
  const m=new T.Mesh(
    new T.SphereGeometry(radius,12,10),
    new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false})
  )
  m.position.set(x,y,z)
  parent.add(m)
  return m
}

function registerClue(anchors,clue,hitMesh,point,camEye,camTarget,label,occluders=[]){
  anchors.push({
    id:clue.id,
    pileId:clue.pileId,
    phase:clue.phase,
    point:point.clone(),
    hitMesh,
    camEye:camEye.clone(),
    camTarget:camTarget.clone(),
    requiresLean:clue.requiresLean??0,
    isDecoy:Boolean(clue.isDecoy),
    isDoc:clue.iconType==='doc'||clue.iconType==='weight',
    iconType:clue.iconType,
    label:label||clue.spotLabel||clue.shortText,
    occluders
  })
}

// ---------- Special Bench A 3D Models ----------
function makeVinylStackBox(parent,x,y,z){
  const root=group(parent,x,y,z)
  root.rotation.y=0.06
  const moldMat=mat(0xffffff,.95,.02,{map:moldCornerTexture()})
  const dryCard=wood(0xb38754,4)
  // Open-top damaged apple carton
  box(root,moldMat,0,0.025,0,0.56,0.05,0.44,0.008) // swollen bottom
  box(root,moldMat,0,0.16,0.215,0.56,0.28,0.022,0.005) // front
  box(root,dryCard,0,0.22,-0.215,0.56,0.4,0.022,0.005) // back
  box(root,moldMat,-0.275,0.19,0,0.022,0.34,0.44,0.005) // left
  box(root,moldMat,0.275,0.19,0,0.022,0.34,0.44,0.005) // right
  // Front handwritten label
  decal(root,stickerTexture('唱片 60年代','#efe0be','#5a2618','回收苹果箱'),0,0.19,0.23,0.34,0.16)
  // Lid flaps (hinged to open cleanly in-place!)
  const frontFlap=group(root,0,0.30,0.215)
  box(frontFlap,dryCard,0,0,-0.11,0.54,0.016,0.22,0.003)
  const backFlap=group(root,0,0.42,-0.215)
  box(backFlap,dryCard,0,0,0.11,0.54,0.016,0.22,0.003)
  // Tear-away corner flap flush with bottom-right corner (revealed at Round 1 intermission)
  const cornerFlap=group(root,0.275,0.04,0.222)
  box(cornerFlap,mat(0x4b3c2c,.96),-0.065,0.055,0,0.13,0.10,0.016,0.004)
  // 20 stacked vinyl records (12 bottom warped + water stained, 8 top flatter)
  const stackGroup=group(root,0,0.055,0)
  const vinylMat=mat(0x16181c,.32,.22)
  const warpedMat=mat(0x28231f,.58,.12)
  const sleeveWet=mat(0x523c28,.96,.02)
  const sleeveOk=mat(0xd7c9a6,.86,.02)
  const labelRed=mat(0xa63928,.58,.08)
  const labelBlue=mat(0x29567d,.58,.08)
  for(let i=0;i<20;i++){
    const isWarped=i<12
    const discZ=-0.16+i*0.017
    const record=group(stackGroup,0,0.165,discZ)
    // Sleeve jacket
    box(record,isWarped?sleeveWet:sleeveOk,0,0,0,0.33,0.31,0.006,0.002)
    // Vinyl protruding above/right so player sees a real stack of 20 records!
    const geo=new T.CylinderGeometry(0.148,0.148,0.005,28)
    geo.rotateX(PI/2)
    if(isWarped){
      // Physical sine-wave water warp on the bottom 12 records!
      const pos=geo.attributes.position
      for(let v=0;v<pos.count;v++){
        const px=pos.getX(v),py=pos.getY(v),pz=pos.getZ(v)
        const warp=Math.sin(px*22+i*0.65)*0.014+Math.cos(py*18-i*0.4)*0.011
        pos.setZ(v,pz+warp)
      }
      geo.computeVertexNormals()
    }
    const discMesh=new T.Mesh(geo,isWarped?warpedMat:vinylMat)
    discMesh.position.set(isWarped?(i%2?0.025:-0.018):0.01,0.045,0.005)
    discMesh.castShadow=discMesh.receiveShadow=true
    record.add(discMesh)
    // Center record label
    const lbl=new T.Mesh(new T.CylinderGeometry(0.048,0.048,0.007,18).rotateX(PI/2),i%2?labelRed:labelBlue)
    lbl.position.copy(discMesh.position)
    record.add(lbl)
  }
  const setOpen=p=>{
    const e=ease(p)
    frontFlap.rotation.x=e*1.9
    backFlap.rotation.x=-e*1.6
    stackGroup.position.y=0.055+e*0.18
  }
  const setMoldExposed=on=>{
    cornerFlap.rotation.y=on?1.15:0
    frontFlap.rotation.x=Math.max(frontFlap.rotation.x,on?0.55:0)
  }
  return {root,stackGroup,setOpen,setMoldExposed}
}

function makeBenchAExtras(root,releases){
  // A1: Armchair with visible physical rip + white foam + metal staples on right armrest
  const a1=group(root,-0.88,FLOOR_Y+0.18,-1.65)
  a1.rotation.y=0.38
  const chairRef=useArtifact('chair',0)
  releases.push(chairRef.release)
  const cDims=v3(...chairRef.item.userData.dims)
  chairRef.item.scale.setScalar(0.98/Math.max(cDims.x,cDims.y,cDims.z))
  a1.add(chairRef.item)
  // Physical 3D rip revealing white foam + metallic staples on the front-facing armrest
  const ripGroup=group(a1,0.29,0.52,0.24)
  ripGroup.rotation.set(0.18,0.12,-0.1)
  ball(ripGroup,mat(0xf2f4f6,.94,0),0,0,0.012,0.072,0.042,0.028,12)
  box(ripGroup,mat(0x3b1218,.82,0),0,0.042,0.005,0.12,0.018,0.025,0.005)
  box(ripGroup,mat(0x3b1218,.82,0),0,-0.042,0.005,0.12,0.018,0.025,0.005)
  // Row of shiny metal upholstery staples
  const stapleMat=mat(0xd7dde2,.24,.88)
  for(let i=-3;i<=3;i++){
    box(ripGroup,stapleMat,i*0.024,-0.028,0.024,0.014,0.004,0.008,0.001)
  }

  // A2: Vintage-look fan with dented cage & grey plastic clamshell base seam
  const a2=group(root,0.68,FLOOR_Y+0.18,-1.45)
  a2.rotation.y=-0.34
  const fanRef=useArtifact('fan',0)
  releases.push(fanRef.release)
  const fDims=v3(...fanRef.item.userData.dims)
  fanRef.item.scale.setScalar(0.72/Math.max(fDims.x,fDims.y,fDims.z))
  a2.add(fanRef.item)
  // Visible grey plastic clamshell base collar with center seam line
  const plastBase=group(a2,0,0.035,0)
  box(plastBase,mat(0xcad1d6,.58,.04),0,0,0,0.34,0.068,0.26,0.02)
  box(plastBase,mat(0x49525a,.65,.1),0,0.002,0.132,0.006,0.066,0.006)
  // Dented wire ring arc highlight on upper-right cage
  const dentMark=torus(a2,mat(0x889990,.5,.6),0.14,0.56,0.06,0.065,0.008,16,6)
  dentMark.rotation.set(0.5,-0.6,0.4)

  // A3: Water ring floor stain + openable vinyl stack box with 20 real records
  const stain=new T.Mesh(new T.PlaneGeometry(1.75,1.25),new T.MeshBasicMaterial({map:waterRingTexture(),transparent:true,depthWrite:false}))
  stain.rotation.x=-PI/2;stain.position.set(-0.56,FLOOR_Y+0.006,-0.96)
  root.add(stain)
  const vinylBox=makeVinylStackBox(root,-0.62,FLOOR_Y,-0.98)

  // A4: Kitchenware box with real enamel teapot & chipped tea cups inside
  const a4=group(root,0.72,FLOOR_Y,-0.95)
  a4.rotation.y=-0.12
  carton(a4,0,0,0,0.54,0.34,0.44,0,3,false)
  const a4Lid=group(a4,0,0.34,-0.22)
  box(a4Lid,wood(0xc89a64,2),0,0.01,0.22,0.55,0.02,0.45,0.004)
  const a4Contents=group(a4,0,0.28,0)
  const pot=group(a4Contents,-0.1,0,0);pot.scale.setScalar(0.36)
  standingCargo.teapot(pot,0)
  for(let i=0;i<3;i++){
    const cup=group(a4Contents,0.12+(i%2)*0.09,0,-0.08+Math.floor(i/2)*0.14);cup.scale.setScalar(0.18)
    standingCargo.tea(cup,0)
  }
  a4Contents.visible=false

  // A5: Typewriter in half-open box showing dry white ribbon
  const a5=group(root,0.05,FLOOR_Y+0.18,-1.96)
  const twRef=useArtifact('typewriter',0)
  releases.push(twRef.release)
  const twDims=v3(...twRef.item.userData.dims)
  twRef.item.scale.setScalar(0.68/Math.max(twDims.x,twDims.y,twDims.z))
  a5.add(twRef.item)
  // Visible dried-out white ribbon between twin spools
  const ribbon=group(a5,0,0.24,0.08)
  cyl(ribbon,mat(0x1f2326,.6,.2),-0.1,0,0,0.042,0.02,16).rotation.x=0
  cyl(ribbon,mat(0x1f2326,.6,.2),0.1,0,0,0.042,0.02,16).rotation.x=0
  box(ribbon,mat(0xe6e0cf,.96,0),0,0.01,0.036,0.2,0.024,0.006)

  // A6: Hidden drawer under back crate with brass keys
  const a6=group(root,-0.15,FLOOR_Y+0.18,-2.48)
  box(a6,wood(0x6e4a2d,5),0,0.12,0,0.44,0.24,0.34,0.01)
  const a6Drawer=group(a6,0,0.12,0.04)
  box(a6Drawer,wood(0x9a6a42,3),0,0,0,0.38,0.16,0.28,0.006)
  const brassMat=mat(0xeab548,.28,.82)
  torus(a6Drawer,brassMat,0,0.09,0.04,0.055,0.008,18,6).rotation.x=PI/2
  for(const ox of [-0.04,0,0.04]){
    bar(a6Drawer,brassMat,[ox,0.09,0.06],[ox,0.09,0.14],0.008,8)
  }
  a6Drawer.visible=false

  return {a1,ripGroup,a2,plastBase,vinylBox,a4,a4Lid,a4Contents,a5,ribbon,a6,a6Drawer}
}

// ---------- Special Bench B 3D Models ----------
function makeRedToolCabinet(parent,x,y,z){
  const root=group(parent,x,y,z)
  const redPaint=mat(0xa92d22,.38,.36)
  const redDark=mat(0x761c15,.46,.32)
  const chrome=mat(0xe0e4e8,.22,.88)
  const foamMat=mat(0x1f252b,.92,.02)
  const cutSlot=mat(0x0d1115,.98,0)
  // Heavy cabinet carcass
  box(root,redPaint,0,0.42,0,0.62,0.84,0.46,0.018)
  box(root,mat(0x1b2026,.78,.2),0,0.855,0,0.64,0.032,0.48,0.008)
  // Lower 2 fixed drawers
  for(let i=1;i<=2;i++){
    const dy=0.66-i*0.21
    box(root,redDark,0,dy,0.232,0.54,0.16,0.028,0.006)
    box(root,chrome,0,dy,0.252,0.28,0.022,0.018,0.004)
  }
  // Top sliding drawer with REAL high-density EVA foam, independent cutouts, 6 graduated wrenches,
  // ratchet, sockets, pliers & riveted factory plate!
  const topDrawer=group(root,0,0.68,0)
  box(topDrawer,redDark,0,0,0.232,0.54,0.16,0.028,0.006)
  box(topDrawer,chrome,0,0.02,0.252,0.28,0.022,0.018,0.004)
  // Factory riveted metal badge on front lip
  decal(topDrawer,factoryPlateTexture('CRATE PRO','ORIGINAL SET'),0,-0.04,0.249,0.22,0.068)
  // Drawer tray interior
  box(topDrawer,redDark,0,-0.06,0,0.52,0.025,0.4,0.004)
  box(topDrawer,foamMat,0,-0.035,0,0.49,0.035,0.37,0.006)
  // 6 graduated chrome-vanadium wrenches inside individual cut slots
  for(let i=0;i<6;i++){
    const wx=-0.19+i*0.048
    const len=0.14+i*0.028
    box(topDrawer,cutSlot,wx,-0.016,0.01,0.026,0.008,len+0.02,0.003)
    bar(topDrawer,chrome,[wx,-0.008,-len*0.42],[wx,-0.008,len*0.42],0.0065,8)
    torus(topDrawer,chrome,wx,-0.008,-len*0.44,0.012,0.004,12,6).rotation.x=PI/2
    torus(topDrawer,chrome,wx,-0.008,len*0.44,0.014,0.004,12,6).rotation.x=PI/2
  }
  // Socket rail + ratchet on right side of drawer
  box(topDrawer,cutSlot,0.145,-0.016,-0.04,0.14,0.008,0.24,0.003)
  bar(topDrawer,chrome,[0.12,-0.006,-0.14],[0.12,-0.006,0.06],0.009,10)
  cyl(topDrawer,mat(0x28323c,.45,.6),0.12,-0.006,0.09,0.013,0.075,12).rotation.x=PI/2
  for(let s=0;s<4;s++){
    cyl(topDrawer,chrome,0.175,0.0,-0.11+s*0.048,0.014-s*0.001,0.032,12)
  }
  // Two pro screwdrivers with red/black handles
  box(topDrawer,mat(0xd43b2a,.42,.1),0.14,-0.004,0.13,0.065,0.022,0.024,0.008)
  bar(topDrawer,chrome,[0.17,-0.004,0.13],[0.22,-0.004,0.13],0.004,8)
  // Interior factory emblem strip laid flat on top edge of foam
  const innerPlate=decal(topDrawer,factoryPlateTexture('CRATE PRO','CR-V TOOLS'),0,-0.015,-0.145,0.22,0.055)
  innerPlate.rotation.x=-PI/2

  const setOpen=p=>{
    topDrawer.position.z=ease(p)*0.34
  }
  return {root,topDrawer,setOpen}
}

function makeBareWheelHub(parent,x,y,z,grade=0){
  // True tire-less cast aluminum motorcycle wheel hub (matches "铸字模糊、没带轮胎" or clean machined OEM rim)
  const root=group(parent,x,y,z)
  root.rotation.y=0.28
  const isClean=grade>=2
  const roughAlloy=isClean
    ?mat(0xd4dce2,.30,.82)
    :mat(0xffffff,.68,.54,{map:hubCastTexture()})
  const rawRim=mat(isClean?0xb8c2ca:0x6e7478,isClean?.36:.72,isClean?.78:.48)
  const hub=group(root,0,0.26,0)
  hub.rotation.x=-0.16
  // Empty bare rim channel (NO rubber tire!)
  torus(hub,rawRim,0,0,0,0.22,0.024,36,10)
  torus(hub,roughAlloy,0,0,0.026,0.23,0.012,36,8)
  torus(hub,roughAlloy,0,0,-0.026,0.23,0.012,36,8)
  // Cast center hub + 6 thick spokes
  cyl(hub,roughAlloy,0,0,0,0.072,0.12,24).rotation.x=PI/2
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    const sp=group(hub);sp.rotation.z=a
    box(sp,roughAlloy,0,0.145,0,0.032,0.145,0.028,0.005)
  }
  // Side cast mark plate (blurry aftermarket when grade <= 1, crisp OEM badge when grade >= 2)
  decal(hub,isClean?stickerTexture('OEM','#e4eaee','#1e2c3a','HUB'):hubCastTexture(),0,0.0,0.065,0.12,0.12)
  return root
}

function crackedTireTexture(){
  return texture(512,512,(c,w,h)=>{
    c.fillStyle='#1f2124';c.fillRect(0,0,w,h)
    const r=random(404)
    // Tread grooves & weathered dry-rot grain
    c.fillStyle='#2a2c2f'
    for(let x=0;x<w;x+=24){
      c.fillRect(x,0,10,h)
      c.fillRect(x+12,h*0.18,6,h*0.64)
    }
    // Oxidized dusty rubber haze along sidewall band
    const g=c.createLinearGradient(0,h*0.18,0,h*0.82)
    g.addColorStop(0,'rgba(72,68,62,0)')
    g.addColorStop(0.5,'rgba(88,82,74,0.34)')
    g.addColorStop(1,'rgba(72,68,62,0)')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    // Branching jagged dry-rot sidewall cracks (natural rubber aging, not parallel white bars)
    for(let i=0;i<28;i++){
      let cx=r()*w,cy=h*(0.24+r()*0.52)
      c.strokeStyle=i%3?'#0e0f11':'#524d46'
      c.lineWidth=i%3?2.4:1.2
      c.beginPath();c.moveTo(cx,cy)
      for(let s=0;s<6;s++){
        cx+=(r()-0.5)*22
        cy+=8+r()*12
        c.lineTo(cx,cy)
      }
      c.stroke()
    }
    // Subtle brownish brake/rust dusting near bead
    for(let i=0;i<90;i++){
      c.fillStyle=`rgba(92,58,36,${0.12+r()*0.22})`
      c.beginPath();c.arc(r()*w,r()*h,2+r()*7,0,TAU);c.fill()
    }
  },false)
}

function makeRustedDrivetrainAndTire(parent){
  // Authentic rear bicycle wheel with cracked dry-rot rubber sidewall,
  // steel rear stays, toothed front chainring + crank, rear freewheel cog,
  // and articulated individual rusted chain links (no floating rings or white bars!).
  const drv=group(parent,0.18,0.44,0.415)
  const rustSteel=mat(0x723218,.84,.48)
  const darkRust=mat(0x472112,.90,.36)
  const wornChain=mat(0x5b2814,.86,.44)
  const chromeAged=mat(0x9aa2a8,.42,.74)
  const frameSteel=mat(0x2d4e66,.46,.52)
  const tireMat=mat(0xffffff,.92,0,{map:crackedTireTexture()})
  const tireTex=tireMat.map
  tireTex.wrapS=tireTex.wrapT=T.RepeatWrapping
  tireTex.repeat.set(3,1)

  // Real rear wheel nestled flush inside the open crate bay corner (x=0.14, y=0.05)
  const wheelX=0.15,wheelY=0.04,wheelZ=-0.045
  const wheel=group(drv,wheelX,wheelY,wheelZ)
  // Cracked black rubber tire carcass
  torus(wheel,tireMat,0,0,0,0.205,0.030,36,14)
  // Inner brushed steel rim channel
  torus(wheel,chromeAged,0,0,0,0.178,0.011,36,8)
  // 12 steel spokes radiating from hub flange
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    const zOff=i%2?0.008:-0.008
    bar(wheel,chromeAged,[0,0,zOff],[Math.cos(a)*0.175,Math.sin(a)*0.175,0],0.0028,5)
  }
  // Rear axle hub + nut
  cyl(wheel,chromeAged,0,0,0,0.018,0.068,14).rotation.x=PI/2
  cyl(wheel,darkRust,0,0,0.038,0.010,0.016,6).rotation.x=PI/2

  // Rear freewheel cog (10 teeth, slightly forward on z=+0.024)
  const cogX=wheelX,cogY=wheelY,cogZ=wheelZ+0.028
  const cogR=0.032
  cyl(drv,rustSteel,cogX,cogY,cogZ,cogR-0.004,0.010,16).rotation.x=PI/2
  for(let i=0;i<10;i++){
    const a=i*TAU/10
    const tooth=box(drv,darkRust,cogX+Math.cos(a)*(cogR+0.004),cogY+Math.sin(a)*(cogR+0.004),cogZ,0.008,0.009,0.007,0.001)
    tooth.rotation.z=a
  }

  // Front toothed chainring + crank arm + pedal spindle (connected via steel stays!)
  const ringX=-0.10,ringY=0.0,ringZ=wheelZ+0.028
  const ringR=0.068
  torus(drv,rustSteel,ringX,ringY,ringZ,ringR-0.011,0.007,24,8)
  for(let i=0;i<5;i++){
    const a=i*TAU/5+0.2
    bar(drv,darkRust,[ringX,ringY,ringZ],[ringX+Math.cos(a)*(ringR-0.012),ringY+Math.sin(a)*(ringR-0.012),ringZ],0.007,6)
  }
  for(let i=0;i<18;i++){
    const a=i*TAU/18
    const tooth=box(drv,rustSteel,ringX+Math.cos(a)*(ringR+0.004),ringY+Math.sin(a)*(ringR+0.004),ringZ,0.008,0.010,0.006,0.001)
    tooth.rotation.z=a
  }
  // Bottom bracket spindle & crank arm
  cyl(drv,chromeAged,ringX,ringY,ringZ-0.010,0.014,0.036,12).rotation.x=PI/2
  bar(drv,chromeAged,[ringX,ringY,ringZ+0.016],[ringX-0.045,ringY-0.095,ringZ+0.022],0.009,8)
  box(drv,darkRust,ringX-0.072,ringY-0.095,ringZ+0.024,0.046,0.016,0.022,0.004)

  // Steel rear triangle frame tubes connecting front BB to rear axle & crate interior
  bar(drv,frameSteel,[ringX,ringY,wheelZ+0.006],[wheelX,wheelY,wheelZ+0.006],0.010,8)
  bar(drv,frameSteel,[ringX+0.01,ringY+0.21,wheelZ],[wheelX,wheelY,wheelZ+0.006],0.008,8)
  bar(drv,frameSteel,[ringX,ringY,wheelZ],[ringX+0.015,ringY+0.25,wheelZ],0.011,8)

  // Individual articulated rusted chain links (outer/inner plates + pins) tracing exact upper/lower runs
  const addLink=(x1,y1,x2,y2,outer)=>{
    const mx=(x1+x2)*0.5,my=(y1+y2)*0.5
    const ang=Math.atan2(y2-y1,x2-x1)
    const len=Math.hypot(x2-x1,y2-y1)
    const lnk=group(drv,mx,my,ringZ)
    lnk.rotation.z=ang
    const zSpan=outer?0.0065:0.004
    const pMat=outer?rustSteel:wornChain
    box(lnk,pMat,0,0,zSpan,len*1.08,outer?0.011:0.0085,0.003,0.001)
    box(lnk,pMat,0,0,-zSpan,len*1.08,outer?0.011:0.0085,0.003,0.001)
    cyl(lnk,darkRust,-len*0.42,0,0,0.0036,0.016,8).rotation.x=PI/2
  }
  const addChainRun=(ax,ay,bx,by,count,startOuter=0)=>{
    for(let i=0;i<count;i++){
      const t0=i/count,t1=(i+1)/count
      addLink(ax+(bx-ax)*t0,ay+(by-ay)*t0,ax+(bx-ax)*t1,ay+(by-ay)*t1,(i+startOuter)%2===0)
    }
  }
  const addChainArc=(cx,cy,rad,aStart,aEnd,count,startOuter=0)=>{
    for(let i=0;i<count;i++){
      const t0=aStart+(aEnd-aStart)*(i/count)
      const t1=aStart+(aEnd-aStart)*((i+1)/count)
      addLink(cx+Math.cos(t0)*rad,cy+Math.sin(t0)*rad,cx+Math.cos(t1)*rad,cy+Math.sin(t1)*rad,(i+startOuter)%2===0)
    }
  }
  // Upper & lower taut runs with slight worn slack on lower run + wrap arcs around chainring & cog
  addChainRun(ringX+0.008,ringY+ringR+0.002,cogX+0.004,cogY+cogR+0.002,12,0)
  addChainArc(cogX,cogY,cogR+0.002,PI*0.46,-PI*0.48,5,0)
  addChainRun(cogX-0.002,cogY-cogR-0.002,ringX-0.002,ringY-ringR-0.004,12,1)
  addChainArc(ringX,ringY,ringR+0.002,-PI*0.52,-PI*1.48,9,0)
  return drv
}

function makeBenchBExtras(root,releases){
  pallet(root,0,FLOOR_Y,-1.85,2.45,1.25)
  // B1: Slatted long crate partially showing 1984 steel road bike
  const crateGroup=group(root,-0.80,FLOOR_Y,-1.62)
  crate(crateGroup,0,0,0,0.92,0.96,0.74,0.04,true)
  // Physical front-left vertical occluder plank hiding tire wall from straight-on view!
  const occPlank=box(crateGroup,wood(0x9a6d43,2),-0.28,0.48,0.38,0.26,0.92,0.036,0.004)
  const bikeRef=useArtifact('bicycle',2)
  releases.push(bikeRef.release)
  const bDims=v3(...bikeRef.item.userData.dims)
  bikeRef.item.scale.setScalar(1.22/Math.max(bDims.x,bDims.y,bDims.z))
  bikeRef.item.position.set(0.06,0.18,0.08)
  bikeRef.item.rotation.y=0.22
  crateGroup.add(bikeRef.item)
  // Real protruding bicycle tire edge itself is visible on left lean (NO floating plank or poking torus!),
  // paired with a brass-rimmed circular sampling loupe showing molded "27 × 1¼" in closeupCard.
  const tireArc=group(crateGroup,-0.46,0.40,0.06)
  crateGroup.add(tireArc)
  // Frame sticker "高锰钢 1984" visible through crate slats
  const frameTag=decal(crateGroup,stickerTexture('高锰钢 1984','#284a66','#ffe282','ROAD'),0.06,0.72,0.385,0.24,0.10)
  // Authentic rear bicycle wheel with cracked dry-rot tire, steel stays & articulated rusted chain drivetrain
  const rustChain=makeRustedDrivetrainAndTire(crateGroup)

  // B2: Workbench moved into open middle gap so it never overlaps the red tool cabinet!
  const b2=group(root,0.32,FLOOR_Y+0.18,-2.02)
  const benchRef=useArtifact('bench',3)
  releases.push(benchRef.release)
  const bnDims=v3(...benchRef.item.userData.dims)
  benchRef.item.scale.setScalar(0.96/Math.max(bnDims.x,bnDims.y,bnDims.z))
  b2.add(benchRef.item)
  // Dark indentation marks under bench feet on pallet
  for(const sx of [-0.22,0.22]){
    box(b2,mat(0x2d1c10,.96,0),sx,0.004,0.18,0.14,0.012,0.14,0.002)
  }

  // B3: Red metal tool cabinet with pull-out EVA foam drawer & riveted factory badge
  const toolCab=makeRedToolCabinet(root,0.92,FLOOR_Y,-1.08)

  // B4: Broken electric drill on floor with severed power cord & exposed copper wires
  const b4=group(root,-0.08,FLOOR_Y,-1.02)
  const drillModel=group(b4,0,0,0);drillModel.scale.setScalar(0.54);drillModel.rotation.y=0.35
  standingCargo.drill(drillModel,0)
  // Severed cord hanging out with copper strands
  tube(b4,mat(0x1f2225,.85,.1),[[-0.12,0.08,0.06],[-0.18,0.04,0.14],[-0.24,0.015,0.18]],0.009,12,6)
  for(const ox of [-0.01,0,0.01]){
    bar(b4,mat(0xd87b3d,.38,.82),[-0.24,0.015,0.18],[-0.27+ox,0.012,0.22],0.0025,6)
  }

  // B5: Sealed inner tube carton ("车行封 · 30条") with 30 rolled rubber tubes revealed inside
  const b5=group(root,-0.66,FLOOR_Y,-0.88)
  b5.rotation.y=0.06
  carton(b5,0,0,0,0.48,0.34,0.38,0,1,false)
  const b5Lid=group(b5,0,0.34,-0.19)
  box(b5Lid,wood(0xc99c66,2),0,0.01,0.19,0.49,0.02,0.39,0.004)
  decal(b5,stickerTexture('车行封·30条','#f2e7ca','#1f4d3b','原封未拆'),0,0.19,0.196,0.32,0.14)
  const b5Tubes=group(b5,0,0.28,0)
  for(let row=0;row<3;row++)for(let col=0;col<5;col++){
    const tk=torus(b5Tubes,mat(0x1d1f23,.82,.04),-0.14+col*0.07,0.03+row*0.04,-0.08+row*0.07,0.03,0.012,12,6)
    tk.rotation.x=PI/2
  }
  b5Tubes.visible=false

  // B6: Bare aftermarket motorcycle wheel hub (NO rubber tire!)
  const b6=makeBareWheelHub(root,0.22,FLOOR_Y,-0.78)

  // B7: Hidden corner parts box (bells & lamps)
  const b7=group(root,-0.25,FLOOR_Y,-2.48)
  carton(b7,0,0,0,0.36,0.24,0.3,0.12,4,false)
  const b7Lid=group(b7,0,0.24,-0.15)
  box(b7Lid,wood(0xb88b55,1),0,0.01,0.15,0.37,0.018,0.31,0.003)
  const b7Items=group(b7,0,0.22,0)
  cyl(b7Items,mat(0xd7a846,.32,.78),-0.06,0.04,0,0.05,0.04,16)
  ball(b7Items,mat(0xe6f0fa,.22,.15),0.06,0.05,0,0.048,0.04,0.048,12)
  b7Items.visible=false

  return {crateGroup,occPlank,bikeRef,tireArc,frameTag,rustChain,b2,toolCab,b4,b5,b5Lid,b5Tubes,b6,b7,b7Lid,b7Items}
}

// ---------- Special Bench C 3D Models (v8.3 unobstructed spatial layout) ----------
function makeArchiveBoxTex(num){
  return texture(256,128,(c,w,h)=>{
    c.fillStyle='#efe3c4';c.fillRect(0,0,w,h)
    c.strokeStyle='#344b5e';c.lineWidth=8;c.strokeRect(6,6,w-12,h-12)
    c.fillStyle='#1f3547';c.textAlign='center';c.textBaseline='middle'
    c.font='900 32px "PingFang SC",sans-serif';c.fillText(`档案底片`,w/2,44)
    c.fillStyle='#8b2d1b';c.font='900 38px monospace';c.fillText(`#${num}`,w/2,92)
  },false)
}

function makePremiereLabelTex(){
  return texture(256,256,(c,w,h)=>{
    // Transparent outer canvas so circular geometry shows ZERO square backing!
    c.clearRect(0,0,w,h)
    c.beginPath();c.arc(w/2,h/2,118,0,TAU);c.fillStyle='#211a14';c.fill()
    c.strokeStyle='#f2cb66';c.lineWidth=9
    c.beginPath();c.arc(w/2,h/2,108,0,TAU);c.stroke()
    c.fillStyle='#ffe282';c.textAlign='center';c.textBaseline='middle'
    c.font='900 28px "PingFang SC",sans-serif';c.fillText('1962 首映',w/2,86)
    c.font='900 32px monospace';c.fillText('MASTER',w/2,128)
    c.fillStyle='#e5c16a';c.font='bold 21px "PingFang SC",sans-serif';c.fillText('原底片 · 16mm',w/2,168)
  },false)
}

function makeBenchCExtras(root,releases){
  // C2: Glass display pedestal (mid-right-front) with ultra-clear low-opacity glass & thin bronze frame
  const c2Base=group(root,0.24,FLOOR_Y,-1.02)
  box(c2Base,wood(0x4b3526,3),0,0.42,0,0.58,0.84,0.50,0.014)
  const glassHoodGroup=group(c2Base,0,1.12,0)
  const glassMat=new T.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:0.08,roughness:0.05,metalness:0.12,depthWrite:false})
  const glassMesh=new T.Mesh(new T.BoxGeometry(0.54,0.54,0.46),glassMat)
  glassHoodGroup.add(glassMesh)
  // Crisp thin bronze corner frame bars so the hood reads like real clear glass, not foggy white!
  const frameMat=mat(0x6e5332,.42,.72)
  for(const sx of [-0.27,0.27])for(const sz of [-0.23,0.23]){
    box(glassHoodGroup,frameMat,sx,0,sz,0.012,0.55,0.012)
  }
  for(const sy of [-0.27,0.27]){
    for(const sz of [-0.23,0.23])box(glassHoodGroup,frameMat,0,sy,sz,0.55,0.012,0.012)
    for(const sx of [-0.27,0.27])box(glassHoodGroup,frameMat,sx,sy,0,0.012,0.012,0.47)
  }
  // Prominent yellow "陈列样" sticker on RIGHT side — only clearly legible when leaning RIGHT!
  decal(c2Base,stickerTexture('陈列样','#ffd65a','#7b1e14','NO SHUTTER'),0.294,0.72,0,0.30,0.15,PI/2)
  // $40 Dummy Prop TLR Camera
  const propCamRef=useArtifact('camera',0)
  releases.push(propCamRef.release)
  const pcDims=v3(...propCamRef.item.userData.dims)
  propCamRef.item.scale.setScalar(0.46/Math.max(pcDims.x,pcDims.y,pcDims.z))
  const propSpin=group(c2Base,0,0.84,0)
  propSpin.add(propCamRef.item)

  // C1: Brushed aluminum equipment case (mid-left-back, CLEAR of dryCab!)
  const aluGroup=group(root,-0.42,FLOOR_Y,-1.86)
  aluGroup.rotation.y=0.10
  box(aluGroup,steel(0xbcc4cb,.40,9),0,0.25,0,0.64,0.50,0.46,0.025)
  const aluLid=group(aluGroup,0,0.50,-0.23)
  box(aluLid,steel(0xcad2d8,.36,8),0,0.04,0.23,0.65,0.08,0.47,0.02)
  box(aluLid,mat(0x28323a,.5,.45),0,-0.002,0.23,0.66,0.022,0.48,0.008)
  // Front inspection window showing BLUE silica gel desiccant beads + case stencil 417
  const beadWin=group(aluGroup,0.15,0.34,0.234)
  box(beadWin,mat(0x1b242c,.7,.2),0,0,0,0.18,0.12,0.014,0.004)
  const beadMat=mat(0x2884e0,.25,.08,{emissive:0x0c3c7a,emissiveIntensity:0.35})
  for(let i=0;i<10;i++){
    ball(beadWin,beadMat,-0.062+(i%5)*0.030,-0.024+Math.floor(i/5)*0.040,0.01,0.012,0.012,0.008,8)
  }
  decal(aluGroup,stickerTexture('417','#f8efd8','#243546','11kg'),-0.11,0.28,0.235,0.26,0.15)
  // Custom black foam interior with dual circular lens cutouts + 1962 invoice #417
  const foamInsert=group(aluGroup,0,0.48,0)
  box(foamInsert,mat(0x1b2026,.95,0),0,0,0,0.58,0.06,0.40,0.006)
  cyl(foamInsert,mat(0x090c10,.99,0),-0.12,0.032,-0.05,0.058,0.012,18)
  cyl(foamInsert,mat(0x090c10,.99,0),-0.12,0.032,0.08,0.058,0.012,18)
  const invoiceCard=decal(foamInsert,invoice417Texture(),0.13,0.038,0.02,0.24,0.18,0)
  invoiceCard.rotation.x=-PI/2
  // REAL $2,400 Portico 1962 #417 TLR Camera (rises cleanly during unpack)
  const realCamRef=useArtifact('camera',3)
  releases.push(realCamRef.release)
  const rcDims=v3(...realCamRef.item.userData.dims)
  realCamRef.item.scale.setScalar(0.60/Math.max(rcDims.x,rcDims.y,rcDims.z))
  const realSpin=group(aluGroup,-0.04,0.22,0)
  realSpin.add(realCamRef.item)
  realSpin.visible=false

  // C3: 16mm projector on right-back with snapped hanging belt & clearly visible dented lens barrel
  const c3=group(root,0.84,FLOOR_Y+0.12,-1.84)
  c3.rotation.y=-0.34
  const projRef=useArtifact('projector',2)
  releases.push(projRef.release)
  const prDims=v3(...projRef.item.userData.dims)
  projRef.item.scale.setScalar(0.86/Math.max(prDims.x,prDims.y,prDims.z))
  c3.add(projRef.item)
  // Snapped hanging drive belt draped visibly off the front pulley
  tube(c3,mat(0xc95a2b,.78,.1),[[0.04,0.50,0.18],[0.14,0.34,0.26],[0.18,0.14,0.30]],0.010,12,6)
  // Visible dent & dark scrape notch on lens barrel rim
  const dentRim=torus(c3,mat(0x2a2624,.65,.42),0.26,0.34,0.06,0.056,0.010,16,6)
  dentRim.rotation.set(0.32,PI/2-0.18,0.25)
  dentRim.scale.set(0.82,1.08,1)

  // C4 / C4B: Locked wooden dry cabinet (far left-front, narrower so it never blocks aluGroup!)
  const dryCab=group(root,-1.08,FLOOR_Y,-1.00)
  dryCab.rotation.y=0.14
  box(dryCab,wood(0x6b472d,4),0,0.35,0,0.44,0.70,0.38,0.012)
  const dryDoor=group(dryCab,-0.21,0.35,0.194)
  box(dryDoor,wood(0x7c5334,5),0.21,0,0,0.42,0.66,0.024,0.008)
  box(dryDoor,mat(0xd7a846,.32,.78),0.36,-0.02,0.028,0.064,0.058,0.030,0.008)
  decal(dryDoor,stickerTexture('客存 勿动','#efe1bd','#8b2b1d','LOCKED'),0.20,0.12,0.02,0.26,0.13)
  // C4 Slide-out tray bearing 3 clearly labeled archive negative boxes (#01, #02, #03)
  const archiveTray=group(dryCab,0,0.32,0)
  box(archiveTray,wood(0x52341f,2),0,-0.08,0,0.36,0.03,0.30,0.004)
  for(let i=0;i<3;i++){
    const boxY=-0.01+i*0.095
    const bMat=mat(i%2?0x2d4e66:0x3c5c49,.70,.12)
    box(archiveTray,bMat,0,boxY,0,0.32,0.082,0.26,0.006)
    decal(archiveTray,makeArchiveBoxTex(`0${i+1}`),0,boxY,0.134,0.24,0.072)
  }
  archiveTray.visible=false

  // C4B Hidden bottom drawer opening into a velvet-lined tin holding a TRUE 5-spoke hollow anodized gold 16mm premiere film reel!
  const secretDrawer=group(dryCab,0,0.11,0)
  box(secretDrawer,wood(0x4b2e1b,2),0,0,0,0.38,0.14,0.34,0.008)
  // Velvet-lined open metal archive tin
  const tinGroup=group(secretDrawer,0,0.08,0.02)
  box(tinGroup,mat(0x5a1e24,.94,0),0,0.012,0,0.32,0.028,0.28,0.006)
  // Hollow 5-spoke gold reel
  const goldMat=mat(0xf2c348,.22,.88,{emissive:0x5e3600,emissiveIntensity:0.28})
  const filmMat=mat(0x1f1916,.42,.18)
  const reelGroup=group(tinGroup,0,0.055,0)
  reelGroup.rotation.x=0.18
  // Tightly wound dark film pack inside
  cyl(reelGroup,filmMat,0,0,0,0.105,0.032,28)
  // Top & bottom perforated gold flanges
  torus(reelGroup,goldMat,0,0.020,0,0.125,0.010,32,8).rotation.x=PI/2
  torus(reelGroup,goldMat,0,-0.020,0,0.125,0.010,32,8).rotation.x=PI/2
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    const sp=group(reelGroup);sp.rotation.y=a
    box(sp,goldMat,0,0.020,0.068,0.024,0.006,0.115,0.002)
  }
  cyl(reelGroup,goldMat,0,0.021,0,0.032,0.014,18)
  // Perforated film leader strip draped neatly out of the reel!
  const strip=group(tinGroup,0.08,0.045,0.06)
  strip.rotation.set(0.18,0.42,-0.12)
  box(strip,mat(0x281e18,.52,.12),0,0,0,0.16,0.004,0.032)
  for(let h=-3;h<=3;h++){
    box(strip,mat(0xffe8a8,.6,0),h*0.022,0.003,0.012,0.008,0.002,0.005)
    box(strip,mat(0xffe8a8,.6,0),h*0.022,0.003,-0.012,0.008,0.002,0.005)
  }
  // Crisp circular label plate raised cleanly ABOVE gold reel rim (ZERO square backing!)
  const lblDisk=new T.Mesh(
    new T.CircleGeometry(0.072,32),
    new T.MeshStandardMaterial({map:makePremiereLabelTex(),transparent:true,alphaTest:0.15,roughness:0.48,metalness:0.15,side:T.DoubleSide})
  )
  lblDisk.position.set(0,0.132,-0.105)
  lblDisk.rotation.x=-0.16
  tinGroup.add(lblDisk)
  const lblBack=cyl(tinGroup,mat(0x241c15,.55,.35),0,0.132,-0.110,0.073,0.005,32)
  lblBack.rotation.x=PI/2-0.16
  secretDrawer.visible=false

  // C5: Expired film rolls carton (EXACT 40 visible 35mm boxes & canisters: 5 rows × 8 cols!)
  const c5=group(root,0.94,FLOOR_Y,-0.86)
  c5.rotation.y=-0.10
  const c5Body=group(c5,0,0,0)
  const cardMat=wood(0xc89a64,2)
  box(c5Body,cardMat,0,0.14,0,0.48,0.28,0.40,0.008)
  decal(c5Body,stickerTexture('有效期 1998','#f0dfba','#7f2c18','40 ROLLS'),0,0.14,0.205,0.34,0.15)
  // 4 separate top flaps hinged outward flat on unpack
  const c5FlapF=group(c5Body,0,0.28,0.20);box(c5FlapF,cardMat,0,0,-0.10,0.46,0.014,0.20,0.003)
  const c5FlapB=group(c5Body,0,0.28,-0.20);box(c5FlapB,cardMat,0,0,0.10,0.46,0.014,0.20,0.003)
  const c5FlapL=group(c5Body,-0.24,0.28,0);box(c5FlapL,cardMat,0.10,0,0,0.20,0.014,0.38,0.003)
  const c5FlapR=group(c5Body,0.24,0.28,0);box(c5FlapR,cardMat,-0.10,0,0,0.20,0.014,0.38,0.003)
  // Exact 40-count grid (5 rows × 8 cols = 40 rolls!) matching "过期胶卷 ×40 卷" 1:1
  const c5Rolls=group(c5Body,0,0.26,0)
  const rollCols=[0xdca224,0x2e6f4a,0xb83828,0x2a5478]
  for(let row=0;row<5;row++)for(let col=0;col<8;col++){
    const rx=-0.189+col*0.054
    const rz=-0.136+row*0.068
    if((row+col)%3===0){
      cyl(c5Rolls,mat(0x282b2e,.45,.65),rx,0.038,rz,0.018,0.066,10)
      cyl(c5Rolls,mat(rollCols[(row+col)%4],.45,.2),rx,0.070,rz,0.015,0.010,10)
    }else{
      box(c5Rolls,mat(rollCols[(row*3+col)%4],.62,.08),rx,0.034,rz,0.042,0.068,0.050,0.004)
    }
  }
  c5Rolls.visible=false

  // C6: Reproduction painting with real halftone dot matrix texture!
  const c6=group(root,0.68,FLOOR_Y+1.28,-2.42)
  c6.rotation.y=-0.16
  box(c6,mat(0x9a7538,.45,.62),0,0,0,0.92,0.64,0.04,0.008)
  decal(c6,halftonePaintingTexture(),0,0,0.024,0.82,0.54)

  return {
    c2Base,glassHoodGroup,glassMat,propSpin,
    aluGroup,aluLid,beadWin,foamInsert,invoiceCard,realSpin,
    c3,dryCab,dryDoor,archiveTray,secretDrawer,
    c5,c5Body,c5FlapF,c5FlapB,c5FlapL,c5FlapR,c5Rolls,c6
  }
}

function buildAccessoryInterior(parent,pile,grade,scaleMult=1){
  const cat=pile?.category||''
  const g=group(parent,0,0,0)
  if(cat==='inner_tubes'){
    const total=pile?.unitCount||25
    const rMat=grade>=2?mat(0x1b1e22,.62,.08):mat(0x3a3733,.94,0)
    const neat=grade>=2
    for(let i=0;i<total;i++){
      const col=i%5
      const row=Math.floor(i/5)
      const tx=(-0.14+col*0.070)*scaleMult+(neat?0:(i%3-1)*0.012)
      const ty=(0.032+Math.floor(row/2)*0.028+(row%2)*0.014)*scaleMult
      const tz=(-0.10+row*0.050)*scaleMult
      const tk=torus(g,rMat,tx,ty,tz,0.032*scaleMult,0.012*scaleMult,14,6)
      tk.rotation.x=PI/2+(neat?0:(i%2?0.22:-0.18))
      if(!neat)tk.rotation.z=(i%3-1)*0.16
    }
    return {group:g,height:0.18*scaleMult}
  }
  if(cat==='tool_set'){
    const tray=group(g,0,0,0)
    box(tray,mat(0xb22820,.42,.26),0,0.03*scaleMult,0,0.44*scaleMult,0.06*scaleMult,0.34*scaleMult,0.008)
    box(tray,mat(0x1b2025,.96,0),0,0.062*scaleMult,0,0.40*scaleMult,0.016*scaleMult,0.30*scaleMult,0.004)
    const chrome=mat(grade>=2?0xe2e8ee:0x8a847e,grade>=2?.18:.68,grade>=2?.92:.52)
    const count=grade>=2?6:3
    for(let i=0;i<count;i++){
      const wx=(-0.15+i*0.06)*scaleMult
      const len=(0.24-i*0.02)*scaleMult
      box(tray,chrome,wx,0.078*scaleMult,0,0.018*scaleMult,0.010*scaleMult,len,0.004)
      torus(tray,chrome,wx,0.078*scaleMult,-len*0.5,0.018*scaleMult,0.005*scaleMult,10,6).rotation.x=PI/2
    }
    return {group:g,height:0.16*scaleMult}
  }
  if(cat==='vinyl'){
    const discs=12
    const warped=grade===0
    for(let i=0;i<discs;i++){
      const slv=mat(i%3===0?0xc8aa78:i%3===1?0x50626f:0x6d5044,.86,0)
      const dx=warped?(i%2?0.018:-0.014)*scaleMult:0
      const rz=warped?((i%4)-1.5)*0.05:0
      const dy=(0.018+i*0.016)*scaleMult
      const d=group(g,dx,dy,0);d.rotation.z=rz
      cyl(d,mat(0x17181b,.36,.16),0,0,0,0.145*scaleMult,0.006*scaleMult,20)
      cyl(d,slv,0,0.004*scaleMult,0,0.052*scaleMult,0.003*scaleMult,12)
    }
    return {group:g,height:0.24*scaleMult}
  }
  if(cat==='negatives'){
    for(let i=0;i<3;i++){
      const by=(0.045+i*0.09)*scaleMult
      box(g,mat(i%2?0x2d4e66:0x3c5c49,grade===0?.92:.70,.1),0,by,0,0.34*scaleMult,0.08*scaleMult,0.26*scaleMult,0.006)
      decal(g,makeArchiveBoxTex(`0${i+1}`),0,by,0.134*scaleMult,0.24*scaleMult,0.07*scaleMult)
      if(grade===0){
        // Visible damp mold blotches on damaged archive box
        ball(g,mat(0xccd2be,.95,0),-0.10*scaleMult,by+0.01*scaleMult,0.134*scaleMult,0.028*scaleMult,0.022*scaleMult,0.006*scaleMult,8)
      }
    }
    return {group:g,height:0.30*scaleMult}
  }
  if(cat==='film_rolls'){
    const rollCols=[0xdca224,0x2e6f4a,0xb83828,0x2a5478]
    for(let r=0;r<5;r++)for(let c=0;c<6;c++){
      const rx=(-0.15+c*0.06)*scaleMult
      const rz=(-0.12+r*0.06)*scaleMult
      if((r+c)%3===0){
        cyl(g,mat(0x282b2e,.45,.65),rx,0.036*scaleMult,rz,0.018*scaleMult,0.064*scaleMult,10)
      }else{
        box(g,mat(rollCols[(r*3+c)%4],.62,.08),rx,0.034*scaleMult,rz,0.042*scaleMult,0.064*scaleMult,0.048*scaleMult,0.004)
      }
    }
    return {group:g,height:0.12*scaleMult}
  }
  if(cat==='drill'){
    const dm=group(g,0,0,0);dm.scale.setScalar(0.54*scaleMult);dm.rotation.y=0.35
    standingCargo.drill(dm,grade)
    if(grade===0){
      // Visible housing crack scar + seized/skewed metal chuck + severed cord with copper wires (321-2 fix!)
      bar(g,mat(0x151412,.92,0),[-0.04*scaleMult,0.13*scaleMult,0.07*scaleMult],[0.06*scaleMult,0.09*scaleMult,0.075*scaleMult],0.007*scaleMult,6)
      const seizedChuck=cyl(g,mat(0x3a3d42,.62,.68),0.14*scaleMult,0.115*scaleMult,0.06*scaleMult,0.032*scaleMult,0.075*scaleMult,10)
      seizedChuck.rotation.set(0.25,0.2,PI/2-0.28)
      tube(g,mat(0x1f2225,.85,.1),[[-0.10*scaleMult,0.07*scaleMult,0.04*scaleMult],[-0.17*scaleMult,0.03*scaleMult,0.12*scaleMult],[-0.22*scaleMult,0.015*scaleMult,0.16*scaleMult]],0.008*scaleMult,10,6)
      bar(g,mat(0xd87b3d,.38,.82),[-0.22*scaleMult,0.015*scaleMult,0.16*scaleMult],[-0.26*scaleMult,0.012*scaleMult,0.19*scaleMult],0.003*scaleMult,6)
    }
    return {group:g,height:0.28*scaleMult}
  }
  if(cat==='kitchenware'){
    const pot=group(g,-0.08*scaleMult,0,0);pot.scale.setScalar(0.38*scaleMult)
    standingCargo.teapot(pot,grade)
    for(let i=0;i<2;i++){
      const cup=group(g,(0.10+i*0.09)*scaleMult,0,(i===0?-0.05:0.06)*scaleMult);cup.scale.setScalar(0.18*scaleMult)
      standingCargo.tea(cup,grade)
    }
    return {group:g,height:0.28*scaleMult}
  }
  if(cat==='brass_keys'){
    const km=grade>=2?mat(0xd7a846,.28,.86):mat(0x6c5442,.82,.42)
    torus(g,km,0,0.06*scaleMult,0,0.08*scaleMult,0.010*scaleMult,20,8).rotation.x=PI/2
    for(let i=0;i<5;i++){
      const a=i*TAU/5
      box(g,km,Math.cos(a)*0.11*scaleMult,0.055*scaleMult,Math.sin(a)*0.11*scaleMult,0.018*scaleMult,0.008*scaleMult,0.09*scaleMult,0.002).rotation.y=-a
    }
    return {group:g,height:0.14*scaleMult}
  }
  const alarmG=group(g,0,0,0);alarmG.scale.setScalar(0.38*scaleMult)
  standingCargo.alarm(alarmG,grade)
  return {group:g,height:0.24*scaleMult}
}

function addRadioTubeWindow(radioGroup,grade,halfWidth=0.28,centerY=0.22){
  // Recessed brushed-aluminum cutaway service bay mounted inside the walnut cabinet wall
  // with 3 genuinely clear glass vacuum tubes showing internal open-front dark anode wings,
  // mica spacer discs, twin support posts, copper cathode/grid wires & compact dome getter cap.
  const win=group(radioGroup,halfWidth-0.012,centerY,0.0)
  const cavityMat=mat(0x0b0d10,.94,.08)
  const chassisMat=mat(0x76808a,.40,.80)
  const trimWood=mat(0x3a2417,.74,.06)
  const bezelBrass=mat(0x8d6f49,.44,.68)
  const bakelite=mat(0x1b1613,.48,.16)
  const collarBrass=mat(0xb88c42,.36,.78)
  const anodeMat=mat(0x242a32,.52,.72)
  const micaMat=mat(0xd8d0be,.72,.10)
  const postMat=mat(0xcbd5de,.32,.86)
  const wireCopper=mat(0xd98038,.34,.84)
  const filamentGlow=new T.MeshBasicMaterial({color:0xff963a})
  const getterMat=mat(0x2f353c,.14,.92)
  const brokenGetter=mat(0xd7d6d2,.72,.08)

  // Outer recessed trim bezel seated flush into side panel
  box(win,cavityMat,0.002,0,0,0.026,0.22,0.28,0.004)
  for(const by of [-0.114,0.114])box(win,trimWood,0.018,by,0,0.018,0.018,0.298,0.002)
  for(const bz of [-0.144,0.144])box(win,trimWood,0.018,0,bz,0.018,0.242,0.018,0.002)
  // Thin brass corner rim
  for(const by of [-0.104,0.104])box(win,bezelBrass,0.023,by,0,0.006,0.006,0.278)
  for(const bz of [-0.134,0.134])box(win,bezelBrass,0.023,0,bz,0.006,0.214,0.006)
  // Horizontal brushed-aluminum chassis deck & rear transformer block
  box(win,chassisMat,0.020,-0.078,0,0.056,0.018,0.268,0.002)
  box(win,mat(0x252a30,.64,.58),-0.002,-0.032,-0.106,0.034,0.076,0.052,0.004)
  // Three small chassis mounting rivets
  for(const rz of [-0.095,0.0,0.095])cyl(win,collarBrass,0.044,-0.078,rz,0.004,0.006,8).rotation.z=PI/2

  // Shared clear cool-tinted glass envelope (low opacity so internal parts stay sharp & legible)
  const glassMat=new T.MeshPhysicalMaterial({
    color:0x9ab8ca,transparent:true,opacity:0.14,roughness:0.04,
    metalness:0.10,clearcoat:1.0,clearcoatRoughness:0.03,depthWrite:false,side:T.FrontSide
  })

  const intact=grade>=1
  for(let i=0;i<3;i++){
    const tz=-0.062+i*0.068
    const tg=group(win,0.028,-0.068,tz)
    // Dark bakelite octal socket + bright brass retaining collar seated squarely on aluminum deck
    cyl(tg,bakelite,0,0.014,0,0.0225,0.028,16)
    cyl(tg,collarBrass,0,0.0285,0,0.0208,0.0065,16)

    const isBrokenTube=!intact&&i===1
    if(isBrokenTube){
      tg.rotation.z=0.22
      // Tilted broken jagged glass stub + milky oxidized getter (air-leak crack) + bent anode plate
      cyl(tg,brokenGetter,0,0.054,0,0.017,0.046,12)
      cyl(tg,anodeMat,0,0.052,0,0.010,0.042,10).rotation.x=0.28
      continue
    }

    // Open-front dark gunmetal anode box/side-wings (camera-facing +x side stays open!)
    box(tg,anodeMat,-0.0045,0.071,0,0.003,0.056,0.016,0.001)
    for(const sz of [-0.008,0.008]){
      box(tg,anodeMat,0.001,0.071,sz,0.011,0.056,0.0025,0.001)
    }
    // Two high-contrast ivory mica spacer discs holding the electrode cage
    for(const my of [0.044,0.098])cyl(tg,micaMat,0,my,0,0.0132,0.0032,14)
    // Twin bright metallic support posts flanking the open anode window
    for(const sz of [-0.0085,0.0085]){
      bar(tg,postMat,[0.004,0.032,sz],[0.004,0.110,sz],0.0014,6)
    }
    // Visible warm-copper vertical cathode/grid wires & subtle amber filament tip glints
    bar(tg,wireCopper,[0.002,0.034,-0.0028],[0.002,0.106,-0.0028],0.0015,6)
    bar(tg,wireCopper,[0.002,0.034,0.0028],[0.002,0.106,0.0028],0.0015,6)
    cyl(tg,filamentGlow,0.002,0.041,0,0.0018,0.009,8)
    cyl(tg,filamentGlow,0.002,0.101,0,0.0018,0.008,8)
    // Compact dark mirror-metallic getter flash strictly inside the top dome
    cyl(tg,getterMat,0,0.120,0,0.0155,0.012,14)

    // Clear translucent glass envelope + rounded dome + exhaust pip rendered cleanly over internals
    const bodyGlass=cyl(tg,glassMat,0,0.076,0,0.0188,0.092,18)
    const domeGlass=ball(tg,glassMat,0,0.122,0,0.0188,0.0188,0.0188,16)
    const pipGlass=cyl(tg,glassMat,0,0.143,0,0.0038,0.013,8)
    bodyGlass.renderOrder=domeGlass.renderOrder=pipGlass.renderOrder=3
  }
}

function addCabinetMissingHandleScar(cabGroup,scaledH,scaledD){
  // Recessed dark empty mount + 2 bare screw holes on middle drawer + surface scratch (906-1 fix!)
  const midY=scaledH*0.50
  const frontZ=scaledD*0.5+0.016
  const patch=group(cabGroup,0.08,midY,frontZ)
  box(patch,mat(0x4b2f1d,.88,0),0,0,0,0.16,0.042,0.012,0.003)
  for(const sx of [-0.045,0.045]){
    cyl(patch,mat(0x14100d,.96,0),sx,0,0.007,0.009,0.006,10).rotation.x=PI/2
  }
  bar(cabGroup,mat(0xc9a882,.82,0),[-0.18,midY-0.06,frontZ+0.002],[-0.02,midY+0.04,frontZ+0.002],0.004,6)
}

function placeGenericArtifact(root,releases,kind,grade,x,y,z,yaw=0,scaleMult=1,pile=null){
  const g=group(root,x,y,z)
  g.rotation.y=yaw
  // NEVER render a rubber-tired wheel for moto_hub — always show a bare cast/machined rim!
  if(pile?.category==='moto_hub'){
    const hub=makeBareWheelHub(g,0,0,0,grade)
    hub.scale.setScalar(scaleMult)
    return {group:g,height:0.52*scaleMult}
  }
  if(ACCESSORY_KINDS.has(kind)){
    return buildAccessoryInterior(g,pile,grade,scaleMult)
  }
  const {item,release}=useArtifact(kind,grade)
  releases.push(release)
  const size=v3(...item.userData.dims)
  const target=(MAIN_SCALES[kind]??0.85)*scaleMult
  const factor=target/Math.max(size.x,size.y,size.z,0.01)
  item.scale.setScalar(factor)
  g.add(item)
  if(pile?.category==='radio'){
    addRadioTubeWindow(g,grade,size.x*factor*0.5,size.y*factor*0.52)
    g.rotation.y=-0.35
  }
  if(pile?.category==='cabinet'&&grade===1){
    // Subtle wood-finish scratch on side stile — never floats a block over intact brass pulls!
    const sideX=size.x*factor*0.42
    bar(g,mat(0xc9a882,.82,0),[sideX,size.y*factor*0.58,size.z*factor*0.5+0.008],[sideX-0.06,size.y*factor*0.38,size.z*factor*0.5+0.008],0.004,6)
  }
  return {group:g,height:size.y*factor}
}

export function buildLotInterior(parent,lot){
  const root=group(parent)
  const releases=[]
  const anchors=[]
  const pileRigs=new Map()
  const rng=random(lot.seed+'/layout3d')
  const layout=lot.layoutType||'moving_eviction'
  const clueById=id=>lot.clues.find(c=>c.id===id)

  // Background depth boxes so the container feels lived-in
  crate(root,-0.98,FLOOR_Y,-4.35,0.92,0.84,0.95,0.08)
  carton(root,-0.92,FLOOR_Y+0.84,-4.32,0.68,0.58,0.64,-0.11,1)
  crate(root,0.88,FLOOR_Y,-4.28,1.02,0.95,0.98,-0.09)
  chest(root,0.82,FLOOR_Y+0.95,-4.25,0.68,0.38,0.52,0.14)

  let setIntermissionState=()=>{}

  if(lot.benchmarkKey==='A'){
    pallet(root,-0.08,FLOOR_Y,-1.75,2.2,1.18)
    const ex=makeBenchAExtras(root,releases)
    // Register physical 3D clue hit meshes & close-up camera views
    const c1=clueById('A_C1'),c2=clueById('A_C2'),c3=clueById('A_C3'),c4=clueById('A_C4'),c5=clueById('A_C5'),r1f=clueById('A_R1_F')
    if(c1){
      const p=v3(-0.62,FLOOR_Y+0.72,-1.38)
      registerClue(anchors,c1,makeHitSphere(root,0.28,p.x,p.y,p.z),p,v3(-0.45,1.05,-0.52),p,'扶手裂口')
    }
    if(c2){
      const p=v3(0.68,FLOOR_Y+0.42,-1.35)
      registerClue(anchors,c2,makeHitSphere(root,0.28,p.x,p.y,p.z),p,v3(0.68,0.88,-0.32),p,'台扇底座')
    }
    if(c3){
      const p=v3(-0.62,FLOOR_Y+0.26,-0.75)
      registerClue(anchors,c3,makeHitSphere(root,0.24,p.x,p.y,p.z),p,v3(-0.55,0.72,0.18),p,'唱片箱签')
    }
    if(c4){
      const p=v3(-0.42,FLOOR_Y+0.06,-0.72)
      registerClue(anchors,c4,makeHitSphere(root,0.32,p.x,p.y,p.z),p,v3(-0.18,0.86,0.48),p,'地板水痕')
    }
    if(c5){
      const p=v3(0.05,FLOOR_Y+0.44,-1.84)
      registerClue(anchors,c5,makeHitSphere(root,0.24,p.x,p.y,p.z),p,v3(0.05,0.88,-0.92),p,'打字机色带')
    }
    if(r1f){
      const p=v3(-0.46,FLOOR_Y+0.14,-0.80)
      registerClue(anchors,r1f,makeHitSphere(root,0.22,p.x,p.y,p.z),p,v3(-0.22,0.68,0.18),p,'发霉箱角')
    }
    // In-place unboxing rigs
    pileRigs.set('A2',{setOpen:()=>{},camEye:v3(0.75,1.05,-0.15),camTarget:v3(0.68,0.68,-1.45),spinTarget:ex.a2})
    pileRigs.set('A3',{setOpen:ex.vinylBox.setOpen,camEye:v3(-0.45,1.18,0.35),camTarget:v3(-0.62,0.52,-0.98),spinTarget:ex.vinylBox.stackGroup})
    pileRigs.set('A1',{setOpen:()=>{},camEye:v3(-0.72,1.25,-0.05),camTarget:v3(-0.88,0.82,-1.65),spinTarget:ex.a1})
    pileRigs.set('A4',{setOpen:p=>{ex.a4Lid.rotation.x=-ease(p)*1.8;ex.a4Contents.visible=p>0.15},camEye:v3(0.65,1.08,0.22),camTarget:v3(0.72,0.52,-0.95),spinTarget:ex.a4Contents})
    pileRigs.set('A5',{setOpen:()=>{},camEye:v3(0.08,1.02,-0.65),camTarget:v3(0.05,0.58,-1.96),spinTarget:ex.a5})
    pileRigs.set('A6',{setOpen:p=>{ex.a6Drawer.visible=p>0.05;ex.a6Drawer.position.z=0.04+ease(p)*0.28},camEye:v3(-0.12,0.92,-1.35),camTarget:v3(-0.15,0.48,-2.35),spinTarget:ex.a6Drawer})
    setIntermissionState=revealed=>{
      ex.vinylBox.setMoldExposed(revealed>=1)
    }
  }else if(lot.benchmarkKey==='B'){
    const ex=makeBenchBExtras(root,releases)
    const c1=clueById('B_C1'),c2=clueById('B_C2'),c3=clueById('B_C3'),c4=clueById('B_C4'),
      c5=clueById('B_C5'),c6=clueById('B_C6'),c7=clueById('B_C7'),c8=clueById('B_C8'),
      c9=clueById('B_C9'),r1f=clueById('B_R1_F'),r2f=clueById('B_R2_F')
    if(c1){
      const p=v3(0.20,FLOOR_Y+0.44,-0.78)
      registerClue(anchors,c1,makeHitSphere(root,0.22,p.x,p.y,p.z),p,v3(0.20,0.92,0.34),p,'门边轮毂')
    }
    if(c2){
      // STRICTLY occluded from straight-on — requires leaning LEFT (-1)!
      // Flush rubber rim arc on left bicycle tire + circular brass-rimmed sampling loupe in closeupCard!
      const p=v3(-1.16,FLOOR_Y+0.40,-1.44)
      registerClue(anchors,c2,makeHitSphere(root,0.26,p.x,p.y,p.z),p,v3(-1.32,0.68,-0.46),v3(-1.16,0.42,-1.46),'胎侧尺寸')
    }
    if(c3){
      const p=v3(-0.74,FLOOR_Y+0.72,-1.22)
      registerClue(anchors,c3,makeHitSphere(root,0.22,p.x,p.y,p.z),p,v3(-0.74,0.94,-0.45),p,'车架贴纸')
    }
    if(c4){
      // Frame cleanly on the real rear bicycle wheel (cracked sidewall), stays & articulated rusted chain drivetrain!
      const p=v3(-0.60,FLOOR_Y+0.44,-1.20)
      registerClue(anchors,c4,makeHitSphere(root,0.26,p.x,p.y,p.z),p,v3(-0.56,0.60,-0.46),v3(-0.56,0.46,-1.20),'链条锈迹',[ex.b5])
    }
    if(c5){
      // Right-lean only so wheel hub NEVER stacks two overlapping pins straight-on!
      const p=v3(0.32,FLOOR_Y+0.22,-0.68)
      registerClue(anchors,c5,makeHitSphere(root,0.22,p.x,p.y,p.z),p,v3(0.68,0.56,-0.02),v3(0.22,0.32,-0.78),'轮毂铸字')
    }
    if(c6){
      // Precisely bound to relocated workbench B2 left foot (NO overlap with red cabinet!)
      const p=v3(0.22,FLOOR_Y+0.22,-1.78)
      registerClue(anchors,c6,makeHitSphere(root,0.26,p.x,p.y,p.z),p,v3(0.18,0.88,-0.62),v3(0.32,0.42,-1.96),'钳工台')
    }
    if(c7){
      const p=v3(-0.66,FLOOR_Y+0.20,-0.68)
      registerClue(anchors,c7,makeHitSphere(root,0.24,p.x,p.y,p.z),p,v3(-0.62,0.65,0.22),p,'内胎封条')
    }
    if(c8){
      const p=v3(-0.14,FLOOR_Y+0.12,-0.92)
      registerClue(anchors,c8,makeHitSphere(root,0.22,p.x,p.y,p.z),p,v3(-0.18,0.56,0.02),p,'断线电钻')
    }
    if(c9){
      // Closed red tool cabinet external factory badge — ALWAYS clickable before Round 2!
      const p=v3(0.92,FLOOR_Y+0.64,-0.82)
      registerClue(anchors,c9,makeHitSphere(root,0.30,p.x,p.y,p.z),p,v3(0.90,1.02,0.18),v3(0.92,0.68,-0.94),'红柜铭牌')
    }
    if(r1f){
      const p=v3(-0.88,FLOOR_Y+0.55,-1.25)
      registerClue(anchors,r1f,makeHitSphere(root,0.20,p.x,p.y,p.z),p,v3(-0.88,0.92,0.1),p,'38kg过磅单')
    }
    if(r2f){
      const p=v3(0.92,FLOOR_Y+0.72,-0.82)
      registerClue(anchors,r2f,makeHitSphere(root,0.24,p.x,p.y,p.z),p,v3(0.86,1.56,0.16),v3(0.92,0.58,-0.84),'原厂工具抽屉')
    }
    pileRigs.set('B5',{setOpen:p=>{ex.b5Lid.rotation.x=-ease(p)*1.8;ex.b5Tubes.visible=p>0.15},camEye:v3(-0.62,1.05,0.18),camTarget:v3(-0.66,0.48,-0.88),spinTarget:ex.b5Tubes})
    pileRigs.set('B4',{setOpen:()=>{},camEye:v3(-0.08,0.82,0.12),camTarget:v3(-0.08,0.34,-1.02),spinTarget:ex.b4})
    pileRigs.set('B6',{setOpen:()=>{},camEye:v3(0.24,0.78,0.32),camTarget:v3(0.22,0.46,-0.78),spinTarget:ex.b6})
    pileRigs.set('B2',{setOpen:()=>{},camEye:v3(0.18,1.38,-0.68),camTarget:v3(0.32,0.78,-2.02),spinTarget:ex.b2})
    pileRigs.set('B1',{setOpen:p=>{ex.occPlank.position.x=-0.28-ease(p)*0.52;ex.occPlank.rotation.y=-ease(p)*0.45},camEye:v3(-0.82,1.18,0.08),camTarget:v3(-0.88,0.72,-1.62),spinTarget:ex.bikeRef.item})
    pileRigs.set('B3',{setOpen:ex.toolCab.setOpen,camEye:v3(0.86,1.56,0.16),camTarget:v3(0.92,0.68,-0.82),spinTarget:ex.toolCab.topDrawer})
    pileRigs.set('B7',{setOpen:p=>{ex.b7Lid.rotation.x=-ease(p)*1.7;ex.b7Items.visible=p>0.15},camEye:v3(-0.22,0.88,-1.45),camTarget:v3(-0.25,0.42,-2.48),spinTarget:ex.b7Items})
    setIntermissionState=revealed=>{
      ex.toolCab.setOpen(revealed>=2?0.85:0)
    }
  }else if(lot.benchmarkKey==='C'){
    const ex=makeBenchCExtras(root,releases)
    const c1=clueById('C_C1'),c2=clueById('C_C2'),c3=clueById('C_C3'),c4=clueById('C_C4'),
      c5=clueById('C_C5'),c6=clueById('C_C6'),c7=clueById('C_C7'),
      r1f=clueById('C_R1_F'),r2f=clueById('C_R2_F')
    if(c1){
      const p=v3(0.24,FLOOR_Y+1.06,-1.02)
      registerClue(anchors,c1,makeHitSphere(root,0.24,p.x,p.y,p.z),p,v3(0.24,1.35,0.12),p,'展示柜双反')
    }
    if(c2){
      // STRICTLY occluded from straight-on — requires leaning RIGHT (+1)!
      const p=v3(0.54,FLOOR_Y+0.78,-1.02)
      registerClue(anchors,c2,makeHitSphere(root,0.24,p.x,p.y,p.z),p,v3(1.16,1.18,-0.52),v3(0.28,0.82,-1.02),'陈列样贴纸')
    }
    if(c3){
      // Completely clear aluminum case front window (blue desiccant beads + 417 stencil)!
      const p=v3(-0.34,FLOOR_Y+0.34,-1.60)
      registerClue(anchors,c3,makeHitSphere(root,0.26,p.x,p.y,p.z),p,v3(-0.40,0.72,-0.82),v3(-0.42,0.52,-1.84),'铝箱外窗')
    }
    if(c4){
      const p=v3(0.84,FLOOR_Y+0.58,-1.68)
      registerClue(anchors,c4,makeHitSphere(root,0.28,p.x,p.y,p.z),p,v3(0.56,1.08,-0.58),v3(0.84,0.72,-1.84),'放映机皮带')
    }
    if(c5){
      const p=v3(-1.08,FLOOR_Y+0.42,-0.80)
      registerClue(anchors,c5,makeHitSphere(root,0.24,p.x,p.y,p.z),p,v3(-0.96,0.78,0.14),v3(-1.08,0.58,-1.00),'防潮柜挂锁')
    }
    if(c6){
      const p=v3(0.94,FLOOR_Y+0.20,-0.66)
      registerClue(anchors,c6,makeHitSphere(root,0.22,p.x,p.y,p.z),p,v3(0.88,0.78,0.18),v3(0.94,0.42,-0.86),'胶卷箱标')
    }
    if(c7){
      const p=v3(0.68,FLOOR_Y+1.28,-2.38)
      registerClue(anchors,c7,makeHitSphere(root,0.34,p.x,p.y,p.z),p,v3(0.64,1.38,-1.28),v3(0.68,1.28,-2.42),'印刷网点画')
    }
    if(r2f){
      const p=v3(-0.42,FLOOR_Y+0.56,-1.78)
      registerClue(anchors,r2f,makeHitSphere(root,0.24,p.x,p.y,p.z),p,v3(-0.34,1.44,-0.58),v3(-0.42,0.72,-1.84),'铝箱开缝与旧票')
    }
    // In-place rigs with automatic occluder retreat (c5 ducks/yields when C3 reveals; c2/dryCab yield when C1 reveals)
    pileRigs.set('C5',{
      setOpen:p=>{
        const e=ease(p)
        ex.c5FlapF.rotation.x=e*2.0;ex.c5FlapB.rotation.x=-e*2.0
        ex.c5FlapL.rotation.z=e*2.0;ex.c5FlapR.rotation.z=-e*2.0
        ex.c5Rolls.visible=p>0.08
      },
      camEye:v3(0.84,1.48,0.02),camTarget:v3(0.94,0.50,-0.86),spinTarget:ex.c5Rolls
    })
    pileRigs.set('C6',{setOpen:()=>{},camEye:v3(0.64,1.44,-0.88),camTarget:v3(0.68,1.38,-2.42),spinTarget:ex.c6})
    pileRigs.set('C2',{
      setOpen:p=>{const e=ease(p);ex.glassHoodGroup.position.y=1.12+e*1.65;ex.glassHoodGroup.visible=e<0.9},
      camEye:v3(0.28,1.36,0.36),camTarget:v3(0.24,1.22,-1.02),spinTarget:ex.propSpin
    })
    pileRigs.set('C3',{
      occluders:[ex.c5,ex.c2Base],
      setOpen:()=>{},
      camEye:v3(0.42,1.18,-0.44),camTarget:v3(0.84,0.62,-1.84),spinTarget:ex.c3
    })
    pileRigs.set('C4',{
      setOpen:p=>{const e=ease(p);ex.dryDoor.rotation.y=-e*2.05;ex.archiveTray.visible=p>0.1;ex.archiveTray.position.z=e*0.30},
      camEye:v3(-0.92,0.92,0.18),camTarget:v3(-1.08,0.56,-0.82),spinTarget:ex.archiveTray
    })
    pileRigs.set('C1',{
      occluders:[ex.c2Base,ex.dryCab],
      setOpen:p=>{const e=ease(p);ex.aluLid.rotation.x=-e*2.25;ex.realSpin.visible=e>0.12;ex.realSpin.position.y=0.22+e*0.44},
      camEye:v3(-0.24,1.52,0.16),camTarget:v3(-0.42,0.92,-1.86),spinTarget:ex.realSpin
    })
    pileRigs.set('C4B',{
      occluders:[ex.archiveTray],
      setOpen:p=>{const e=ease(p);ex.secretDrawer.visible=p>0.05;ex.secretDrawer.position.z=e*0.44},
      camEye:v3(-0.88,0.96,0.28),camTarget:v3(-1.04,0.40,-0.58),spinTarget:ex.secretDrawer
    })
    setIntermissionState=revealed=>{
      if(revealed>=2){
        ex.aluLid.rotation.x=Math.min(ex.aluLid.rotation.x,-0.82)
      }
    }
  }else{
    // Procedural career layouts (all 6 spatial templates × 3 distinct variants + packaging)
    const pkg=lot.packaging||'crate'
    if(layout==='moving_eviction'){
      pallet(root,-0.08,FLOOR_Y,-1.75,2.24,1.22)
    }else if(layout==='bike_shop'){
      pallet(root,0,FLOOR_Y,-1.82,2.38,1.22)
    }else if(layout==='factory_pallet'){
      pallet(root,-0.68,FLOOR_Y,-1.65,1.18,1.14)
      pallet(root,0.68,FLOOR_Y,-1.65,1.18,1.14)
    }else if(layout==='collector_shop'){
      box(root,wood(0x5d432c,3),0,FLOOR_Y+0.08,-1.78,2.45,0.16,1.35,0.01)
    }else if(layout==='return_mixed'){
      pallet(root,0,FLOOR_Y,-1.45,2.32,1.55)
    }else if(layout==='water_damage'){
      const stain=new T.Mesh(new T.PlaneGeometry(2.45,1.88),new T.MeshBasicMaterial({map:waterRingTexture(),transparent:true,depthWrite:false}))
      stain.rotation.x=-PI/2;stain.position.set(0,FLOOR_Y+0.008,-1.28);root.add(stain)
      if(pkg==='shelf'){
        // Dry upper shelf for "下湿上干" variant
        box(root,wood(0x6b4b30,3),0,FLOOR_Y+0.68,-1.96,1.72,0.06,0.58,0.008)
        for(const sx of [-0.78,0.78])box(root,mat(0x3a3e44,.75,.45),sx,FLOOR_Y+0.34,-1.96,0.07,0.68,0.48,0.006)
      }
    }

    const pilePosMap=new Map()
    const pileOccMap=new Map()
    const pileGroups=[]
    for(const p of lot.piles){
      const [rawX,rawY,rawZ]=p.anchor??[0,0.56,-1.6]
      const ax=Math.max(-1.05,Math.min(1.05,rawX))
      const az=Math.max(-2.55,Math.min(-0.82,rawZ))
      let yBase=FLOOR_Y
      if(layout==='factory_pallet'&&az<-1.15)yBase=FLOOR_Y+0.16
      if(layout==='collector_shop'&&az<-1.15)yBase=FLOOR_Y+0.16
      if(layout==='water_damage'&&pkg==='shelf'&&az<-1.65&&rawY>0.65)yBase=FLOOR_Y+0.71
      if(layout==='moving_eviction'&&az<-1.15)yBase=FLOOR_Y+0.14
      if(layout==='bike_shop'&&az<-1.25)yBase=FLOOR_Y+0.14
      if(layout==='return_mixed'&&az>-2.2)yBase=FLOOR_Y+0.14
      const yaw=p.category==='radio'?-0.12:(rng()-0.5)*0.36
      const pileGroup=group(root,ax,yBase,az)
      pileGroup.rotation.y=yaw
      pileGroups.push({id:p.id,group:pileGroup,x:ax,z:az})
      pilePosMap.set(p.id,v3(ax,yBase+0.38,az))

      const isSealed=p.exposure==='buried'||p.exposure==='boxed'||p.exposure==='locked'
      if(isSealed){
        const bw=p.exposure==='buried'?0.42:0.54
        const bh=p.exposure==='buried'?0.28:0.34
        const bd=p.exposure==='buried'?0.36:0.44
        const isMoistureCat=['vinyl','negatives','inner_tubes','film_rolls'].includes(p.category)
        const isDamp=(p.conditionTier==='broken'&&isMoistureCat)||(layout==='water_damage'&&yBase===FLOOR_Y)
        const isCrackedBroken=p.conditionTier==='broken'&&!isDamp
        const isHardCase=(p.exposure==='boxed'||p.exposure==='locked')&&['typewriter','tlr_camera','sextant','watch','crown'].includes(p.category)&&(p.modelGrade??0)>=2
        const boxMat=isHardCase
          ?mat(0x282b30,.58,.14)
          :isDamp
          ?mat(0xffffff,.94,0,{map:moldCornerTexture()})
          :isCrackedBroken
          ?mat(0x9b7e5b,.92,0)
          :p.exposure==='locked'
          ?mat(0x523925,.66,.18)
          :wood(p.exposure==='buried'?0xb68d5c:0xc89a64,2)
        box(pileGroup,boxMat,0,bh*0.5,0,bw,bh,bd,0.008)
        if(isHardCase){
          // Dark leatherette hardshell case with steel corner guards, 2 chrome snap latches, & top handle (321-2 fix!)
          const steelMat=mat(0xd2d8de,.28,.86)
          for(const sx of [-bw*0.5,bw*0.5])for(const sz of [-bd*0.5,bd*0.5]){
            box(pileGroup,steelMat,sx,bh*0.5,sz,0.032,bh+0.01,0.032,0.004)
          }
          for(const lx of [-bw*0.24,bw*0.24]){
            box(pileGroup,steelMat,lx,bh-0.02,bd*0.5+0.014,0.048,0.056,0.020,0.005)
          }
          decal(pileGroup,stickerTexture(p.label.slice(0,5),'#e6e8ec','#1f242c','原装硬箱'),0,bh*0.44,bd*0.5+0.008,0.28,0.11)
        }else if(isDamp){
          // Dark waterline stain band wrapping lower cardboard edge (693-3 fix!)
          box(pileGroup,mat(0x2a1d13,.96,0),0,0.05,0,bw+0.008,0.10,bd+0.008,0.004)
          decal(pileGroup,stickerTexture(p.category==='inner_tubes'?'旧库存·25条':'受潮纸箱','#ccb99a','#5e2318','箱底发潮'),0,bh*0.56,bd*0.5+0.008,0.30,0.12)
        }else if(isCrackedBroken){
          // Visibly crushed/cracked carton with dark crack scars, torn tape, and skewed lid (990-2 fix!)
          bar(pileGroup,mat(0x1f1915,.96,0),[-bw*0.36,bh*0.86,bd*0.5+0.008],[bw*0.18,bh*0.22,bd*0.5+0.008],0.010,6)
          bar(pileGroup,mat(0x1f1915,.96,0),[-bw*0.12,bh*0.58,bd*0.5+0.008],[-bw*0.32,bh*0.32,bd*0.5+0.008],0.008,6)
          // Torn peeling tape strip across top seam
          const tape=box(pileGroup,mat(0xd7be89,.86,0),bw*0.16,bh-0.02,bd*0.5+0.012,0.14,0.036,0.010,0.002)
          tape.rotation.z=-0.38
          decal(pileGroup,stickerTexture(p.label.slice(0,5),'#d9c5a2','#7d2418','箱体压裂'),-bw*0.04,bh*0.44,bd*0.5+0.009,0.28,0.11)
        }else if(p.exposure==='locked'){
          box(pileGroup,mat(0xd7a846,.32,.78),0,bh*0.56,bd*0.5+0.012,0.075,0.068,0.024,0.006)
          decal(pileGroup,stickerTexture('封存箱','#efe1bd','#6e2b1d','LOCKED'),0,bh*0.30,bd*0.5+0.006,0.28,0.12)
        }else if(p.exposure==='buried'){
          decal(pileGroup,stickerTexture('角落件','#f2e7ca','#2f3e46','未启封'),0,bh*0.50,bd*0.5+0.006,0.24,0.11)
        }else if(p.category==='inner_tubes'){
          const isGood=(p.modelGrade??0)>=2
          decal(pileGroup,stickerTexture(isGood?'车行封·25条':'旧库存·25条',isGood?'#f2e7ca':'#dfccb0',isGood?'#1f4d3b':'#7d2a1c',isGood?'原封未拆':'封口破损'),0,bh*0.48,bd*0.5+0.006,0.32,0.13)
        }else if(p.category==='film_rolls'&&(p.modelGrade??0)===0){
          decal(pileGroup,stickerTexture('有效期 1998','#f0dfba','#7f2c18','30 ROLLS'),0,bh*0.48,bd*0.5+0.006,0.32,0.13)
        }else{
          decal(pileGroup,stickerTexture(p.label.slice(0,5),'#f2e7ca','#284a66',(p.modelGrade??0)===0?'箱角受潮/破':'原箱封装'),0,bh*0.48,bd*0.5+0.006,0.28,0.12)
        }
        const lidPivot=group(pileGroup,0,bh,-bd*0.5)
        box(lidPivot,boxMat,0,0.015,bd*0.5,bw+0.02,0.03,bd+0.02,0.005)
        if(isCrackedBroken)lidPivot.rotation.set(0.06,0,-0.08)
        if(isHardCase){
          // Top leatherette carry handle mounted on hardshell lid
          torus(lidPivot,mat(0x16181c,.65,.15),0,0.055,bd*0.5,0.058,0.012,16,8,PI).rotation.y=0
        }
        // Real 3D interior emerges inside the opened box ONLY during unpack (never closed mini carton!)
        const artHolder=group(pileGroup,0,bh+0.02,0)
        const placed=placeGenericArtifact(artHolder,releases,p.modelKind,p.modelGrade??1,0,0,0,0,p.exposure==='buried'?0.65:0.92,p)
        artHolder.visible=false
        const focusH=Math.max(0.24,placed.height*0.55)
        pileRigs.set(p.id,{
          _targetX:ax,_targetZ:az,_pileId:p.id,
          setOpen:prog=>{
            const e=ease(prog)
            lidPivot.rotation.x=-e*2.05
            artHolder.visible=e>0.10
            artHolder.position.y=bh*0.98+e*0.16
          },
          camEye:v3(ax*0.86,yBase+bh+0.78,Math.min(0.66,az+1.16)),
          camTarget:v3(ax,yBase+bh+focusH*0.6,az),
          spinTarget:artHolder
        })
      }else{
        const placed=placeGenericArtifact(pileGroup,releases,p.modelKind,p.modelGrade??1,0,0,0,0,p.exposure==='partial'?0.86:0.96,p)
        const focusH=Math.max(0.30,placed.height*0.52)
        let occ=null
        if(p.exposure==='partial'){
          occ=box(pileGroup,wood(0xa87c4f,2),0.14,0.24,0.34,0.44,0.46,0.032,0.004)
          pileOccMap.set(p.id,occ)
        }
        pileRigs.set(p.id,{
          _targetX:ax,_targetZ:az,_pileId:p.id,
          setOpen:prog=>{
            if(!occ)return
            const e=ease(prog)
            occ.position.x=0.14+e*0.52
            occ.rotation.y=e*0.42
            occ.visible=e<0.95
          },
          camEye:v3(ax*0.84,yBase+focusH+0.64,Math.min(0.72,az+1.26)),
          camTarget:v3(ax,yBase+focusH,az),
          spinTarget:placed.group
        })
      }
    }

    // Automatically hide foreground blocking boxes during unpack reveals (144-2 fix)
    for(const rig of pileRigs.values()){
      rig.occluders=pileGroups
        .filter(o=>o.id!==rig._pileId&&o.z>rig._targetZ-0.12&&Math.abs(o.x-rig._targetX)<0.78)
        .map(o=>o.group)
    }

    // Register 3D clue hit meshes & close-up cameras for ALL clues (including round1/round2 host cuts)
    for(const c of lot.clues){
      const pile=lot.piles.find(x=>x.id===c.pileId)
      const basePos=pilePosMap.get(c.pileId)??(c.anchor?v3(...c.anchor):v3(0,0.85,-1.35))
      const isRadio=pile?.category==='radio'
      const isCab=pile?.category==='cabinet'
      const leanOffset=isRadio?0.24:(c.requiresLean<0?-0.22:c.requiresLean>0?0.22:0)
      const pt=v3(
        Math.max(-1.35,Math.min(1.35,basePos.x+leanOffset)),
        basePos.y+(c.isDecoy?0.12:0.0),
        basePos.z+0.20
      )
      const camEye=v3(
        Math.max(-1.28,Math.min(1.28,pt.x+(isRadio?0.56:c.requiresLean<0?-0.42:c.requiresLean>0?0.42:0))),
        pt.y+(isRadio?0.14:0.30),
        Math.min(0.72,pt.z+(isRadio?0.68:1.10))
      )
      const occRange=isCab?0.95:0.82
      const clueOccluders=pileGroups
        .filter(o=>o.id!==c.pileId&&o.z>basePos.z-0.18&&Math.abs(o.x-basePos.x)<occRange)
        .map(o=>o.group)
      if(pileOccMap.has(c.pileId))clueOccluders.push(pileOccMap.get(c.pileId))
      registerClue(anchors,c,makeHitSphere(root,0.28,pt.x,pt.y,pt.z),pt,camEye,basePos,c.spotLabel||c.shortText,clueOccluders)
    }
  }

  return {
    root,
    anchors,
    pileRigs,
    setIntermissionState,
    dispose(){
      for(const rel of releases)rel()
      disposeTree(root)
    }
  }
}
