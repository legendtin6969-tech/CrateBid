import * as T from 'three'
import { useArtifact } from './collection.js'
import { makeAccessory } from './accessories.js'
import { ACCESSORIES } from '../game/catalog.js'
import { v3, add } from './geometry.js'
import { clamp } from '../game/random.js'

// The profile, proof-of-sale and collection all use the actual item that was bid on.
// One GL renderer serves both the port and these transparent, on-demand portraits.
const portraits=new Map()
const table=Uint8Array.from({length:256},(_,i)=>Math.round(255*Math.pow(i/255,1/2.2)))
const angle=k=>k==='bike'?-.42:k==='gramophone'?.055:-.33
// Model-space targets for the real distinguishing details. The distance
// refers to the target itself, so the underside can fill the frame as well.
const macro={
  chair:     ['椅底烫印',0,.138,0,.208,.025,-1.35],
  radio:     ['背板铭牌',0,.249,-.18,.245,3.02,.064],
  cabinet:   ['抽屉接缝',.286,.483,.285,.309,-.25,.12],
  fan:       ['机头铆钉',0,.477,.154,.203,-.15,.11],
  bike:      ['引擎冲印',-.129,.383,.201,.225,-.106,.063],
  cart:      ['铆钉铭牌',.46,.821,.391,.35,.055,.08],
  sextant:   ['弧尺背面',.175,.207,-.004,.219,3.18,-.12],
  arcade:    ['主板封漆',0,.396,-.373,.416,3.07,.12],
  safe:      ['黄铜锁盘',.04,.473,.447,.392,-.115,.073],
  gramophone:['号角卷边',-.149,.64,.215,.365,-.21,-.01],
  camera:    ['下镜筒',0,.071,.109,.138,-.096,.10],
  vase:      ['瓶底窑记',0,0,.067,.19,-.04,-1.34],
  painting:  ['帆船笔触',.215,.706,.046,.345,-.34,.094],
  watch:     ['镂空表桥',0,.211,.047,.235,-.148,.06],
  crown:     ['金冠下沿',-.042,.121,.15,.146,.28,.012],
  bicycle:   ['曲柄与车架五通',-.15,.367,.057,.53,-.19,.12],
  racket:    ['拍喉夹层',-.093,.445,.003,.57,-.16,.05],
  projector: ['片门与导片轮',.104,.471,.198,.57,-.15,.12],
  sewing:    ['护套和长臂',.256,.504,.112,.53,-.26,.10],
  console:   ['后接口托架',-.101,.203,-.313,.68,3.12,.08],
  compressor:['压力表与接管',.352,.534,.107,.64,-.23,.14],
  typewriter:['排字杆与色带',.018,.333,-.081,.65,-.12,.80],
  amplifier: ['电子管与基座',.133,.332,.103,.59,-.13,.29],
  wheel:     ['六耳法兰和半轴',.04,.241,.218,.94,-.21,.29],
  bench:     ['钻夹与进给套',.005,.731,.135,.57,-.17,.13],
  chest:     ['边角漆纹与铆接',.323,.371,.267,.52,-.18,.19],
  telescope: ['寻星镜和遮光筒',.197,1.15,-.043,.73,-.32,.37]
}
function studio(world,kind,grade,canvas){
  const r=world.r,scene=new T.Scene()
  // A collected accessory uses its own tray clone. Never rotate the live lot.
  const small=Object.hasOwn(ACCESSORIES,kind)
  const tray=small?makeAccessory(scene,kind,grade):null
  const artifact=small?null:useArtifact(kind,grade)
  const item=tray?.turn??artifact.item,size=tray?.size??v3(...item.userData.dims)
  const [detail,x,y,depth,range,turn,tilt]=macro[kind]??[]
  const model=item.children[0]
  const point=small?null:v3(x,y,depth).add(model.position).add(v3(...(model.userData.modelOffset??[0,0,0])))
  const center=v3(0,size.y*.5,0)
  const bounce=add(scene,new T.DirectionalLight(0xffe6c3,0))
  if(!small)scene.add(item)
  scene.environment=world.reflections;scene.environmentIntensity=.53
  add(scene,new T.HemisphereLight(0xfff3de,0xa8bbc5,1.46))
  add(scene,new T.DirectionalLight(0xffd9a5,2.4),-2,3,3)
  add(scene,new T.DirectionalLight(0x9dddff,1.92),2,2,-1)
  const w=canvas.width,h=canvas.height
  const cam=new T.PerspectiveCamera(32,w/h,.014,22)
  const z=small?Math.max(2.48,size.y*2.18+.6):Math.max(size.y*2.3,size.x*2.43*h/w,size.z*2.1)
  const target=new T.WebGLRenderTarget(w,h,{samples:Math.min(4,r.capabilities.maxSamples)})
  const pixels=new Uint8Array(w*h*4)
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h)
  function paint(yaw=angle(kind),pitch=.15,zoom=1,close=false) {
    // At a steep angle the near corners of the tray project higher than the
    // object itself. Keep the entire base in view until the user zooms in.
    const tiltRoom=small?.47*Math.abs(Math.sin(pitch*1.52)):0
    const distance=(close?range:z+tiltRoom)/zoom
    if(close){yaw+=turn;pitch=clamp(pitch+tilt,-1.53,1.53)}
    bounce.intensity=close?1.07:0
    cam.position.set(0,distance*Math.sin(pitch),distance*Math.cos(pitch));cam.lookAt(0,0,0)
    bounce.position.copy(cam.position)
    item.rotation.y=yaw
    item.position.copy(close?point:center).negate().applyQuaternion(item.quaternion)
    const old=r.getRenderTarget(),oldColor=r.getClearColor(new T.Color()),oldAlpha=r.getClearAlpha()
    try{
      r.setRenderTarget(target);r.setClearColor(0x000000,0)
      r.clear();r.render(scene,cam)
      r.readRenderTargetPixels(target,0,0,w,h,pixels)
    }finally{
      r.setRenderTarget(old);r.setClearColor(oldColor,oldAlpha)
    }
    const data=image.data
    for(let y=0;y<h;y++){
      let i=y*w*4,j=(h-y-1)*w*4
      for(let x=0;x<w;x++,i+=4,j+=4){
        data[j]=table[pixels[i]];data[j+1]=table[pixels[i+1]]
        data[j+2]=table[pixels[i+2]];data[j+3]=pixels[i+3]
      }
    }
    ctx.putImageData(image,0,0)
  }
  return {detail,paint,dispose(){target.dispose();artifact?.release()}}
}
export function portrait(world,kind,grade=3) {
  const key=kind+grade
  if(portraits.has(key))return portraits.get(key)
  const canvas=document.createElement('canvas')
  const small=Object.hasOwn(ACCESSORIES,kind)
  canvas.width=small?154:350;canvas.height=small?110:250
  const view=studio(world,kind,grade,canvas)
  try{view.paint()}finally{view.dispose()}
  const url=canvas.toDataURL('image/png')
  portraits.set(key,url)
  return url
}

// Dragging a collectible never modifies its instance in a live auction. Keep
// the angle when changing grades so details can be compared at the same scale.
export function displayCase(world,canvas,prior){
  const {kind,grade}=canvas.dataset
  const state=prior?.kind===kind?prior:{kind,yaw:angle(kind),pitch:.15,zoom:1,close:false}
  const view=studio(world,kind,Number(grade),canvas)
  let redraw=0
  const paint=()=>{redraw=0;view.paint(state.yaw,state.pitch,state.zoom,state.close)}
  const repaint=()=>{if(!redraw)redraw=requestAnimationFrame(paint)}
  const zoom=canvas.parentNode.querySelector('.zoom-item')
  const closer=canvas.parentNode.querySelector('.craft-item')
  const caption=canvas.parentNode.querySelector('.caption-item')
  const update=()=>{
    if(closer){
      closer.setAttribute('aria-pressed',String(state.close))
      closer.querySelector('span').textContent=state.close?'看全貌':'看工艺'
    }
    caption.textContent=state.close?view.detail:'拖动旋转'
    zoom.setAttribute('aria-pressed',String(state.zoom>1))
    zoom.querySelector('span').textContent=state.zoom>1?'还原':'放大'
  }
  update()
  if(closer)closer.onclick=()=>{
    state.close=!state.close
    state.yaw=state.close?0:angle(kind)
    state.pitch=state.close?0:.15
    state.zoom=1
    update();repaint()
  }
  zoom.onclick=()=>{state.zoom=state.zoom>1?1:1.45;update();repaint()}
  rotateView(canvas,state,repaint)
  paint()
  return {state,dispose(){cancelAnimationFrame(redraw);view.dispose()}}
}

function rotateView(canvas,state,repaint){
  let drag
  const rotate=(yaw,pitch)=>{
    const arc=state.field?.19:.76
    state.yaw=state.close?clamp(yaw,-arc,arc):yaw
    const limit=state.field?.16:state.close?.61:1.445
    state.pitch=clamp(pitch,-limit,limit)
    repaint()
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,yaw:state.yaw,pitch:state.pitch,id:e.pointerId}
  }
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    rotate(drag.yaw+(e.clientX-drag.x)*(state.close?1.68:6.9)/canvas.clientWidth,
      drag.pitch+(e.clientY-drag.y)*(state.close?1.3:2.9)/canvas.clientHeight)
  }
  canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=()=>{drag=null}
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return
    e.preventDefault()
    rotate(state.yaw+(e.key==='ArrowLeft'?-.25:e.key==='ArrowRight'?.25:0),
      state.pitch+(e.key==='ArrowUp'?.22:e.key==='ArrowDown'?-.22:0))
  }
}

// Compare matching materials and shapes under identical lighting and angles.
export function populateAlbum(world,album) {
  const pending=[]
  for(const img of album.querySelectorAll('.collectible img,.freight-album img')){
    const src=portraits.get(img.dataset.kind+img.dataset.grade)
    if(src)img.src=src
    else pending.push(img)
  }
  let request=0
  function schedule(){
    if(request||!pending.length)return
    request=requestAnimationFrame(()=>{
      request=0
      if(!album.isConnected)return
      const frame=album.getBoundingClientRect()
      const i=pending.findIndex(img=>{
        const r=img.getBoundingClientRect()
        return r.height>0&&r.top<frame.bottom+54&&r.bottom>frame.top-54
      })
      if(i<0)return
      const [img]=pending.splice(i,1)
      img.src=portrait(world,img.dataset.kind,Number(img.dataset.grade))
      schedule()
    })
  }
  schedule()
  album.addEventListener('scroll',schedule,{passive:true})
  album.addEventListener('toggle',schedule,true)
  window.addEventListener('resize',schedule)
  return {dispose(){
    cancelAnimationFrame(request)
    album.removeEventListener('scroll',schedule)
    album.removeEventListener('toggle',schedule,true)
    window.removeEventListener('resize',schedule)
  }}
}
