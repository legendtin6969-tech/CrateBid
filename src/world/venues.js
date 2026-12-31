import * as T from 'three'
import { group, mat, lit, mesh, box, plane, cyl, lathe, beam, texture, batch, PI } from './geometry.js'
import { cached, cement, grain, wood } from './finishes.js'
import { random } from '../game/random.js'

const gold = mat(0xba904e,.43,.47)
const blackened = mat(0x343d42,.68,.38)
const stripGold = mat(0x9a743a,.6,.37)
const paperyLight = lit(0xffd499)

function textured(key, width, height, repeat, draw, roughness, bumpScale) {
  return cached('venue:'+key,()=>{
    const map=texture(width,height,draw,!!repeat)
    if(repeat)map.repeat.set(...repeat)
    return mat(0xffffff,roughness,.035,{map,bumpMap:map,bumpScale})
  })
}

function brickwork() {
  return textured('brick',576,432,[3,2],(ctx,w,h)=>{
    const rng=random('salvage brick')
    ctx.fillStyle='#72665a'
    ctx.fillRect(0,0,w,h)
    for(let row=0;row<9;row++)for(let column=-1;column<6;column++){
      const x=column*96+(row%2)*48,y=row*48,j=2+rng()*3
      const shade=rng()*31-17
      ctx.fillStyle='rgb('+[128+shade,81+shade,62+shade].map(Math.round).join(',')+')'
      ctx.fillRect(x+2,y+j,92,43-j)
      ctx.fillStyle='#d4ad8f2b'
      ctx.fillRect(x+3,y+j,90,2+rng()*3)
      ctx.fillStyle='#271d1842'
      ctx.fillRect(x+3,y+39,90,3+rng()*4)
      for(let i=0;i<15;i++){
        ctx.fillStyle=i%2?'#bfb3a324':'#2b211628'
        ctx.fillRect(x+3+rng()*82,y+6+rng()*31,2+rng()*7,1+rng()*2)
      }
    }
    grain(ctx,20,35)
  },.91,.028)
}

function stonework() {
  return textured('stone',512,512,[5,3],(ctx,w,h)=>{
    const rng=random('auction limestone')
    ctx.fillStyle='#b2a798'
    ctx.fillRect(0,0,w,h)
    for(let row=0;row<4;row++)for(let column=-1;column<4;column++){
      const x=column*128+(row%2)*64,y=row*128
      const shade=Math.round(rng()*12)
      ctx.fillStyle='rgb('+[193+shade,180+shade,158+shade].join(',')+')'
      ctx.fillRect(x+2,y+2,125,125)
      ctx.fillStyle='#fff1d32b'
      ctx.fillRect(x+3,y+4,123,3)
    }
    grain(ctx,12,27)
  },.81,.017)
}

function floorFinish(kind) {
  if(kind==='warehouse'||kind==='regional')return cement()
  const gallery=kind==='gallery'
  return textured(kind+'-floor',512,512,gallery?[9,11]:[6,8],(ctx,w,h)=>{
    const rng=random(kind+' floor')
    ctx.fillStyle=gallery?'#7e756a':'#382521'
    ctx.fillRect(0,0,w,h)
    const count=gallery?2:8,size=w/count
    for(let row=0;row<count;row++)for(let column=-1;column<count;column++){
      const x=column*size+(gallery?0:(row%2)*size/2),y=row*size,shade=rng()*18-9
      const rgb=gallery?[181,170,151]:[98,65,48]
      ctx.fillStyle='rgb('+rgb.map(c=>Math.round(c+shade)).join(',')+')'
      ctx.fillRect(x+2,y+2,size-3,size-3)
      if(gallery){
        ctx.strokeStyle='#efe2cf37'
        ctx.beginPath();ctx.moveTo(x+7,y+size*.8)
        ctx.bezierCurveTo(x+size*.47,y+size*.77,x+size*.60,y+size*.25,x+size-5,y+size*.14)
        ctx.stroke()
      }else{
        for(let i=0;i<9;i++){
          ctx.fillStyle=i%2?'#ead6aa14':'#26161222'
          ctx.fillRect(x+3,y+4+rng()*(size-8),size*rng()*.9,1+rng()*2)
        }
      }
    }
    grain(ctx,gallery?10:15,gallery?16:20)
  },gallery?.56:.61,.006)
}

function worldFloor(room,kind) {
  const floor=plane(room,floorFinish(kind),0,-.003,1.65,22,23,-PI/2)
  floor.receiveShadow=true
}

function paneMaterial(type) {
  return cached('venue:sky-'+type,()=>{
    const warm=type==='warehouse'
    const map=texture(256,192,(ctx,w,h)=>{
      const rand=random(type+' glass')
      const gradient=ctx.createLinearGradient(0,0,w,h)
      gradient.addColorStop(0,warm?'#e2b38c':'#8fb7bc')
      gradient.addColorStop(.53,warm?'#f4d0a1':'#bbd3d0')
      gradient.addColorStop(1,warm?'#ffe9b9':'#eae9cf')
      ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h)
      for(let i=0;i<75;i++){
        ctx.fillStyle=i%2?'#ffffff12':'#61534110'
        ctx.fillRect(rand()*w,rand()*h,rand()*23+2,rand()*42+2)
      }
      const reflection=ctx.createLinearGradient(0,0,w*.52,h)
      reflection.addColorStop(.36,'#fff9da00')
      reflection.addColorStop(.47,'#fff9da4a')
      reflection.addColorStop(.58,'#fff9da00')
      ctx.fillStyle=reflection;ctx.fillRect(0,0,w,h)
    },false)
    return new T.MeshBasicMaterial({map,side:T.DoubleSide})
  })
}

function mullionedWindow(room,type,x,y,z,width,height,columns,rows,rotation=0) {
  const portal=group(room,x,y,z)
  portal.rotation.y=rotation
  const casing=type==='warehouse'?blackened:mat(0x737b71,.68,.29)
  box(portal,casing,0,0,0,width+.16,height+.16,.09)
  plane(portal,paneMaterial(type),0,0,.052,width,height)
  for(let i=0;i<=columns;i++){
    box(portal,casing,width*(i/columns-.5),0,.086,i%2?.037:.067,height+.10,.08)
  }
  for(let i=0;i<=rows;i++){
    box(portal,casing,0,height*(i/rows-.5),.087,width+.09,.047,.085)
  }
}

function emblem(ctx,x,y,r,color) {
  ctx.strokeStyle=ctx.fillStyle=color
  ctx.lineWidth=Math.max(2,r*.085)
  ctx.beginPath()
  ctx.moveTo(x,y-r);ctx.lineTo(x+r*.68,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.68,y)
  ctx.closePath();ctx.stroke()
  ctx.beginPath();ctx.arc(x,y,r*.19,0,2*PI);ctx.fill()
  for(const side of [-1,1]){
    ctx.fillRect(x+side*r*1.17-r*.21,y-r*.035,r*.42,r*.07)
  }
}

function signMaterial(kind) {
  return cached('venue:sign-'+kind,()=>{
    const style={
      regional:{background:'#073944',edge:'#d89640',ink:'#ffdfa1',title:'TRANSIT   02',label:'INLAND HUB  /  TRANSFER LANE',font:'900 94px Arial, sans-serif'},
      warehouse:{background:'#26434a',edge:'#b88d4b',ink:'#f1d5a2',title:'WAREHOUSE',label:'STORAGE AUCTION  /  BAY 01',font:'900 106px Arial Black, sans-serif'},
      gallery:{background:'#1b4f53',edge:'#ac8b54',ink:'#f4e5bf',title:'INTERNATIONAL',label:'AUCTION  EXCHANGE',font:'bold 83px Georgia, serif'},
      vault:{background:'#412126',edge:'#aa8248',ink:'#f2ddae',title:'PRIVATE VAULT',label:'THE  COLLECTORS’  ROOM',font:'bold 90px Georgia, serif'},
    }[kind]
    const map=texture(768,224,(ctx,w,h)=>{
      ctx.fillStyle=style.background;ctx.fillRect(0,0,w,h)
      ctx.strokeStyle=style.edge;ctx.lineWidth=5
      ctx.strokeRect(12,12,w-24,h-24)
      ctx.lineWidth=1.5
      ctx.strokeRect(22,22,w-44,h-44)
      ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.fillStyle=style.ink;ctx.font=style.font
      ctx.fillText(style.title,w/2,93,w-122)
      ctx.font='600 28px Arial, sans-serif'
      ctx.fillText(style.label,w/2,166,w-72)
      for(const side of [-1,1])emblem(ctx,w/2+side*(w/2-57),109,16,style.edge)
      grain(ctx,kind==='warehouse'?19:8,kind==='warehouse'?18:5)
    },false)
    return new T.MeshStandardMaterial({map,color:0xffffff,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.21,roughness:.74})
  })
}

function roomSign(room,kind,y,z,width=2.91) {
  const backing=kind==='warehouse'?blackened:gold
  const height=width*.29
  box(room,backing,0,y,z,width+.10,height+.075,.101,.021)
  plane(room,signMaterial(kind),0,y,z+.055,width,height)
  for(const side of [-1,1])for(const v of [-1,1]){
    cyl(room,backing,side*width*.48,y+v*height*.42,z+.061,.018,.016,8).rotation.x=PI/2
  }
}

function industrialLamp(room,x,y,z) {
  const o=group(room,x,y,z)
  const metal=mat(0x354d51,.6,.35)
  cyl(o,blackened,0,.414,0,.022,.86,8)
  lathe(o,metal,[[.105,.235],[.119,.169],[.216,.093],[.268,.011],[.273,-.022],[.235,-.025]],0,0,0,24)
  cyl(o,paperyLight,0,-.023,0,.229,.015,24)
  cyl(o,blackened,0,.24,0,.059,.054,12)
}

function crate(room,x,y,z,width,height,depth,rotation) {
  const o=group(room,x,y,z)
  o.rotation.y=rotation
  const plank=wood(0x99734a,8), batten=wood(0x674d34,9)
  box(o,plank,0,height/2,0,width,height,depth,.018)
  for(const side of [-1,1]){
    box(o,batten,side*(width/2-.083),height/2,depth/2+.027,.108,height+.04,.066)
    box(o,batten,0,(side+1)*height/2,depth/2+.025,width+.026,.096,.071)
    box(o,batten,side*(width/2+.026),height/2,0,.058,height,depth*.16)
  }
  beam(o,batten,[-width*.40,.073,depth/2+.042],[width*.39,height-.061,depth/2+.042],.069,.109)
}

function trolley(room,x,z) {
  const cart=group(room,x,0,z)
  cart.rotation.y=.20
  box(cart,blackened,0,.25,0,1.17,.12,.66,.023)
  box(cart,wood(0x99734a,8),0,.327,0,1.09,.052,.57)
  for(const side of [-1,1]){
    for(const front of [-1,1]){
      cyl(cart,blackened,side*.38,.132,front*.31,.124,.075,16).rotation.x=PI/2
      cyl(cart,gold,side*.38,.132,front*.354,.054,.021,12).rotation.x=PI/2
    }
    beam(cart,blackened,[-.48,.29,side*.265],[-.72,1.03,side*.265],.041)
  }
  beam(cart,blackened,[-.72,1.03,-.265],[-.72,1.03,.265],.044)
  crate(cart,.05,.354,0,.63,.52,.50,-.05)
}

function warehouse(room) {
  const brick=brickwork()
  const painted=mat(0x3e5a58,.77,.24)
  const concrete=mat(0x716350,.88,.05)
  plane(room,brick,0,3.7,-7.63,16,7.4)
  for(const side of [-1,1]){
    plane(room,brick,side*7.8,3.7,-1.6,17,7.4,0,-side*PI/2)
    mullionedWindow(room,'warehouse',side*4.85,4.35,-7.50,4.05,2.75,7,4)
    mullionedWindow(room,'warehouse',side*7.70,4.26,-2.95,4.3,2.48,7,4,-side*PI/2)
    box(room,concrete,side*4.85,2.93,-7.47,4.28,.18,.31)
    box(room,painted,side*4.82,2.88,-2.1,.24,5.75,.32)
    box(room,blackened,side*4.82,.124,-2.1,.37,.24,.43)
    box(room,concrete,side*7.7,.26,-1.1,.24,.52,16.3)
    const stripe=box(room,stripGold,side*3.63,.003,.32,.065,.004,6)
    stripe.receiveShadow=true
  }
  mullionedWindow(room,'warehouse',0,5.03,-7.47,3.15,1.54,5,3)
  box(room,blackened,0,6.50,-.93,15.9,.15,18.2)
  for(const z of [-6.97,-4.20,-1.44,1.25,3.96]){
    beam(room,painted,[-7.85,4.62,z],[7.85,4.62,z],.194,.19)
    for(const side of [-1,1]){
      beam(room,painted,[side*7.85,4.62,z],[0,6.38,z],.23,.18)
      beam(room,blackened,[side*4.95,4.63,z],[side*2.62,5.76,z],.095)
      beam(room,blackened,[side*3.0,4.63,z],[side*4.58,5.36,z],.092)
    }
  }
  box(room,painted,0,4.51,-1.73,6.3,.145,.16)
  roomSign(room,'warehouse',4.01,-1.69)
  for(const x of [-3.76,3.77])industrialLamp(room,x,3.78,-1.54)
  for(const x of [-1.85,1.87])industrialLamp(room,x,4.68,-4.76)
  crate(room,-4.3,0,-2.4,1.24,1.18,1.05,-.17)
  crate(room,-4.53,1.18,-2.49,.78,.74,.79,.09)
  crate(room,-5.71,0,-3.15,1.30,.83,1.03,.12)
  trolley(room,4.45,-1.20)
}

function column(room,x,z,y=4.94) {
  const stone=mat(0xc6b99f,.77,.05)
  const base=mat(0xaa9d87,.81,.02)
  box(room,base,x,.114,z,.78,.225,.78,.028)
  box(room,stone,x,.28,z,.68,.16,.68,.023)
  lathe(room,stone,[[.36,.355],[.32,.405],[.26,.44],[.25,y-.46],[.28,y-.33],[.33,y-.29],[.37,y-.22]],x,0,z,32)
  for(let i=0;i<12;i++){
    const angle=i*PI/6
    const rad=.257
    cyl(room,base,x+rad*Math.sin(angle),y*.51,z+rad*Math.cos(angle),.013,y-.92,6)
  }
  cyl(room,gold,x,y-.30,z,.331,.031,28)
  box(room,stone,x,y-.19,z,.77,.217,.77,.028)
  box(room,base,x,y-.06,z,.84,.075,.83,.026)
}

function arch(room,rise,baseY,z,radius,width,depth,material) {
  const steps=26
  const verts=[],uv=[],indices=[]
  for(let i=0;i<=steps;i++){
    const angle=PI*i/steps
    for(const layer of [0,1]){
      const r=radius+width*layer
      for(const side of [-1,1]){
        verts.push(Math.cos(angle)*r,baseY+Math.sin(angle)*(rise+width*layer),z+side*depth/2)
        uv.push(i/steps,layer)
      }
    }
    if(i===0)continue
    for(const [a,b] of [[0,1],[1,3],[3,2],[2,0]]){
      const prev=(i-1)*4,next=i*4
      indices.push(prev+a,next+a,next+b,prev+a,next+b,prev+b)
    }
  }
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  mesh(room,shape,material)
}

function bannerTexture() {
  return textured('gallery-banner',192,384,null,(ctx,w,h)=>{
    const background=ctx.createLinearGradient(0,0,w,0)
    background.addColorStop(0,'#214f58')
    background.addColorStop(.51,'#40868b')
    background.addColorStop(1,'#225059')
    ctx.fillStyle=background;ctx.fillRect(0,0,w,h)
    ctx.strokeStyle='#d7ae69';ctx.lineWidth=4.5
    ctx.strokeRect(13,12,w-26,h-24)
    ctx.lineWidth=2
    ctx.strokeRect(21,22,w-42,h-44)
    emblem(ctx,w/2,h*.41,45,'#e4c380')
    ctx.fillStyle='#e4c380';ctx.textAlign='center'
    ctx.font='bold 16px Georgia';ctx.fillText('EXCHANGE',w/2,h*.66)
    grain(ctx,9,12)
  },.86,.005)
}

function fabricPanel(room,material,x,y,z,width,height,wave,hem) {
  const positions=[],uv=[],indices=[]
  const columns=40,rows=8
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const u=i/columns,v=j/rows
    positions.push(x+(u-.5)*width,y+hem(u,v)*height,z+wave(u,v))
    uv.push(u,1-v)
    if(i&&j){
      const a=(j-1)*(columns+1)+i-1,b=j*(columns+1)+i-1
      indices.push(a,b,a+1,b,b+1,a+1)
    }
  }
  const surface=new T.BufferGeometry()
  surface.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  surface.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  surface.setIndex(indices)
  surface.computeVertexNormals()
  mesh(room,surface,material)
}

function banner(room,x,y,z){
  const pole=gold
  cyl(room,pole,x,y,z,.035,.975,12).rotation.z=PI/2
  for(const side of [-1,1])cyl(room,pole,x+side*.51,y,z,.062,.06,12).rotation.z=PI/2
  fabricPanel(room,bannerTexture(),x,y-.06,z+.028,.825,1.21,
    (u,v)=>Math.sin(u*PI*5)*(.026+v*.022),
    (u,v)=>-v*(1-.16*Math.abs(u*2-1)))
}

function gallery(room) {
  const stone=stonework()
  const white=mat(0xc8b9a2,.8,.07)
  const base=mat(0x9a9588,.83,.12)
  const teal=mat(0x244e53,.62,.18)
  const frame=mat(0x819990,.65,.26)
  const archStone=mat(0xc4b6a0,.80,.05,{side:T.DoubleSide})
  plane(room,stone,0,4.0,-8.66,17,8)
  for(const side of [-1,1]){
    plane(room,stone,side*8.1,4.0,-1.35,19,8,0,-side*PI/2)
    box(room,base,side*8.0,.29,-1.43,.22,.58,16)
    box(room,white,side*8.0,4.76,-1.43,.24,.195,16)
    column(room,side*3.83,-1.82)
    column(room,side*4.18,-6.24,5.00)
    column(room,side*7.1,-6.24,5.00)
    banner(room,side*2.34,4.89,-2.02)
    banner(room,side*5.79,4.73,-7.89)
    mullionedWindow(room,'gallery',side*7.96,5.33,-2.56,4.76,1.99,6,2,-side*PI/2)
    const inlay=box(room,teal,side*2.83,.003,.1,.19,.006,9.8)
    inlay.receiveShadow=true
    box(room,stripGold,side*2.71,.006,.1,.035,.003,9.8)
    const plinth=group(room,side*4.57,0,-2.34)
    box(plinth,base,0,.065,0,.91,.13,.90,.019)
    box(plinth,white,0,.54,0,.73,.94,.73,.027)
    box(plinth,base,0,1.018,0,.85,.13,.81,.022)
    box(plinth,stripGold,0,1.09,0,.75,.023,.75)
    lathe(plinth,teal,[[.13,-.01],[.19,.025],[.22,.13],[.198,.27],[.09,.37],[.071,.45],[.095,.49]],0,1.10,0,24)
    cyl(plinth,gold,0,1.134,0,.174,.024,24)
  }
  for(const z of [-8.2,-6.18,-3.95]){
    arch(room,2.35,4.89,z,3.80,.275,.30,archStone)
  }
  for(const z of [-6.77,-4.72,-2.68]){
    const glass=plane(room,paneMaterial('gallery'),0,7.05,z,6.6,1.96,PI/2)
    glass.castShadow=false
    for(let i=-3;i<=3;i++)box(room,frame,i*.96,7.017,z,.061,.089,2.02)
    for(const side of [-1,1])box(room,frame,0,7.015,z+side*.98,6.68,.089,.10)
  }
  mullionedWindow(room,'gallery',0,5.7,-8.45,6.9,1.78,12,3)
  box(room,white,0,4.727,-2.05,8.36,.184,.35,.014)
  box(room,gold,0,4.629,-1.868,8.32,.03,.09)
  roomSign(room,'gallery',4.02,-1.71,3.04)
}

function velvet(type) {
  const red=type==='red'
  return textured('vault-'+type,432,320,red?null:[2,6],(ctx,w,h)=>{
    const rng=random('vault '+type)
    const grad=ctx.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,red?'#76282e':'#411e28')
    grad.addColorStop(1,red?'#43141f':'#2f1721')
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
    if(red){
      for(let i=0;i<90;i++){
        ctx.fillStyle=i%2?'#e06a572b':'#170d2225'
        ctx.fillRect(rng()*w,0,rng()*3+1,h)
      }
      ctx.strokeStyle='#d89a52';ctx.lineWidth=2
      ctx.beginPath();ctx.moveTo(0,h*.948);ctx.lineTo(w,h*.948);ctx.stroke()
      ctx.fillStyle='#b9733a';ctx.fillRect(0,h*.976,w,h*.024)
    }else{
      for(let y=-26;y<h+34;y+=53)for(let x=-34;x<w+44;x+=65){
        emblem(ctx,x+(Math.floor(y/53)%2)*32,y,13,'#b67c573a')
      }
    }
    grain(ctx,11,9)
  },.85,.008)
}

function pictureTexture() {
  return cached('venue:vault-painting',()=>{
    const map=texture(192,240,(ctx,w,h)=>{
      const rng=random('gilt maritime')
      const sky=ctx.createLinearGradient(0,0,0,h)
      sky.addColorStop(0,'#473d4c')
      sky.addColorStop(.53,'#bf9175')
      sky.addColorStop(.62,'#756063')
      sky.addColorStop(1,'#26252b')
      ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
      ctx.fillStyle='#553d3e'
      ctx.beginPath();ctx.moveTo(0,h*.63);ctx.lineTo(0,h*.43);ctx.lineTo(w*.24,h*.54)
      ctx.lineTo(w*.38,h*.57);ctx.lineTo(w*.53,h*.63);ctx.closePath();ctx.fill()
      for(let i=0;i<43;i++){
        const y=h*.63+rng()*h*.35
        ctx.fillStyle=i%2?'#f4c79439':'#2d253055'
        ctx.fillRect(rng()*w,y,3+rng()*44,1+rng()*2)
      }
      ctx.fillStyle='#332628'
      ctx.beginPath();ctx.moveTo(72,156);ctx.lineTo(149,154);ctx.lineTo(133,168);ctx.lineTo(87,172);ctx.closePath();ctx.fill()
      ctx.fillRect(113,100,2,57)
      ctx.fillStyle='#dbc095'
      ctx.beginPath();ctx.moveTo(114,104);ctx.lineTo(118,150);ctx.lineTo(144,150);ctx.closePath();ctx.fill()
      grain(ctx,13,22)
    },false)
    return mat(0xffffff,.82,.03,{map,emissive:0x674f42,emissiveIntensity:.12})
  })
}

function sconce(room,x,y,z,rotation=0) {
  const o=group(room,x,y,z)
  o.rotation.y=rotation
  box(o,gold,0,0,0,.15,.59,.099,.031)
  beam(o,gold,[0,-.12,.02],[0,-.01,.245],.060)
  cyl(o,gold,0,-.035,.234,.098,.049,16)
  cyl(o,paperyLight,0,.146,.23,.083,.32,16,.064)
  cyl(o,gold,0,.317,.23,.081,.022,16)
  cyl(o,gold,0,.055,.23,.093,.024,16)
}

function giltPicture(room,x,y,z,w,h){
  box(room,gold,x,y,z,w+.19,h+.18,.108,.029)
  box(room,mat(0x8d6335,.56,.51),x,y,z+.062,w+.075,h+.070,.031,.011)
  plane(room,pictureTexture(),x,y,z+.080,w,h)
}

function runnerFinish() {
  return textured('vault-runner',320,640,null,(ctx,w,h)=>{
    ctx.fillStyle='#56252e'
    ctx.fillRect(0,0,w,h)
    const inset=w*.096
    ctx.strokeStyle='#906044'
    ctx.lineWidth=1.3
    ctx.strokeRect(inset,19,w-2*inset,h-38)
    ctx.strokeStyle='#743940'
    ctx.strokeRect(inset+5,24,w-2*(inset+5),h-48)
    for(let y=61;y<h-43;y+=59){
      for(const x of [inset+12,w-inset-12])emblem(ctx,x,y,6,'#a16b4769')
    }
    grain(ctx,14,20)
  },.96,.005)
}

function vault(room) {
  const red=velvet('red')
  const walls=velvet('wall')
  const panel=wood(0x4c2b24,16)
  const trim=mat(0x51332b,.49,.12)
  const border=mat(0x9b7949,.59,.30)
  plane(room,walls,0,3.5,-7.2,16,7)
  box(room,panel,0,1.18,-7.08,16,2.4,.16)
  for(const side of [-1,1]){
    plane(room,walls,side*7.42,3.5,-.95,17,7,0,-side*PI/2)
    box(room,panel,side*7.36,1.16,-1,0.19,2.33,16.6)
    box(room,trim,side*7.24,2.36,-1,.25,.104,16.9)
    box(room,border,side*7.21,2.42,-1,.054,.022,16.9)
    box(room,panel,side*4.76,1.92,-2.76,1.63,3.84,.31,.032)
    box(room,trim,side*5.57,1.95,-2.52,.18,3.9,.30,.028)
    for(let row=0;row<2;row++){
      const y=.45+row*.65
      box(room,trim,side*4.76,y,-2.534,1.51,.028,.087)
      box(room,trim,side*4.76,y+.48,-2.534,1.51,.028,.087)
      for(const edge of [-1,1])box(room,border,side*4.76+edge*.74,y+.24,-2.502,.018,.48,.018)
    }
    giltPicture(room,side*4.86,2.71,-2.31,.78,1.20)
    sconce(room,side*3.84,3.44,-2.33)
    sconce(room,side*5.53,3.57,-2.36)
    fabricPanel(room,red,side*4.24,4.96,-2.60,1.25,3.57,
      (u,v)=>.13*Math.sin(PI*12*u)+.04*Math.sin(6*v+u),
      (u,v)=>-v*(.89-.19*Math.sin(PI*u))+.03*v*Math.sin(PI*u))
    box(room,gold,side*4.62,1.85,-2.38,1.25,.043,.075,.015)
    const edge=box(room,stripGold,side*2.38,.011,1.27,.027,.005,9.3)
    edge.receiveShadow=true
  }
  box(room,trim,0,5.62,-.05,15.5,.17,15.9)
  for(const z of [-5.3,-3.4,-1.49,.42,2.36]){
    box(room,trim,0,5.443,z,15.1,.18,.23)
    box(room,border,0,5.35,z,14.9,.018,.032)
  }
  const rug=plane(room,runnerFinish(),0,.008,1.28,4.8,9.43,-PI/2)
  rug.receiveShadow=true
  box(room,stripGold,0,.011,5.93,4.75,.004,.026)
  box(room,trim,0,4.89,-1.83,9.44,.226,.29,.024)
  box(room,gold,0,4.801,-1.653,9.21,.036,.056,.009)
  fabricPanel(room,red,0,4.831,-1.76,9.19,1.02,
    (u,v)=>.10*Math.sin(u*PI*62)+.113*Math.sin(u*PI*3)*v,
    (u,v)=>-v*(.44+.50*Math.abs(Math.sin(u*PI*3))))
  roomSign(room,'vault',3.92,-1.50,2.94)
}

function regional(room){
  const panel=mat(0x42667a,.65,.28),safety=mat(0xe49233,.46,.48),concrete=mat(0x877868,.93)
  box(room,panel,0,3.18,-7.6,16,6.36,.18)
  box(room,blackened,0,6.24,-.55,16,.25,16)
  for(const side of [-1,1]){
    box(room,concrete,side*7.81,3.11,-.38,.25,6.22,15.4)
    mullionedWindow(room,'warehouse',side*4.86,4.37,-7.47,4.53,2.58,7,4)
    for(const z of [-6.4,-4.21,-2.02]){
      for(const x of [3.38,5.42,7.32])box(room,panel,x*side,2.47,z,.13,4.91,.13)
      for(let i=0;i<3;i++){
        const y=.29+1.45*i
        box(room,safety,side*5.33,y,z,4.08,.14,1.42,.018)
        for(const x of [4.04,5,6.31])crate(room,x*side,y+.07,z,.78+(i%2)*.1,.92+i*.075,.83,.021*side)
      }
    }
    for(let i=0;i<21;i++)box(room,safety,side*3.04,.008,6-i*.57,.11,.008,.36)
    industrialLamp(room,side*3.21,4.14,-1.21)
    box(room,panel,side*2.85,2.65,-1.33,.19,5.28,.19)
    box(room,safety,side*2.85,.43,-1.33,.24,.86,.24,.046)
  }
  for(const z of [-6.4,-4.21,-1.33,1.22,4.04])beam(room,panel,[-7.66,5.11,z],[7.66,5.11,z],.20,.19)
  box(room,safety,0,4.62,-1.38,6.12,.17,.27)
  roomSign(room,'regional',4.02,-1.29,3.11)
  trolley(room,-4.23,.73)
}
const venues={warehouse,regional,gallery,vault}

/** Create a static indoor room around the shared container opening at (0, 0, 0). */
export function makeVenue(root, kind) {
  const build=Object.hasOwn(venues,kind)?venues[kind]:null
  if(!build)throw new RangeError('Unknown indoor venue')
  const room=group(root)
  room.name='Venue '+kind
  worldFloor(room,kind)
  build(room)
  return batch(room,false,true)
}
