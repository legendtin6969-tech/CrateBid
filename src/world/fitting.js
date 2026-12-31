import * as T from 'three'

// Chooser and end-of-sale portrait share one WebGL context. The portrait is
// a separate posed clone; its clock never advances an auction or transfers cash.
export function fitting(world,canvas,actor,reaction=null){
  const r=world.r,scene=new T.Scene(),cam=new T.PerspectiveCamera(27,1,.05,15)
  scene.environment=world.reflections
  scene.environmentIntensity=.42
  scene.add(new T.HemisphereLight(0xffefd9,0x91a3be,1.65))
  for(const [color,power,x,y,z] of [[0xffdaa5,2.1,-2,3,3],[0xd7ebff,1.28,3,2,1],[0xffbf77,3,1,2,-2]]){
    const light=new T.DirectionalLight(color,power)
    light.position.set(x,y,z)
    scene.add(light)
  }
  scene.add(actor)
  const n=reaction?144:384
  canvas.width=canvas.height=n
  const target=new T.WebGLRenderTarget(n,n,{samples:Math.min(reaction?2:4,r.capabilities.maxSamples)})
  target.texture.colorSpace=T.SRGBColorSpace
  const ctx=canvas.getContext('2d'),pixels=new Uint8Array(n*n*4),img=ctx.createImageData(n,n)
  let frame,prev=-100,yaw=0,drag=null,full=false,disposed=false
  if(!reaction){
    canvas.style.touchAction='none'
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX}
    canvas.onpointermove=e=>{
      if(drag==null)return
      yaw+=(e.clientX-drag)*.022
      drag=e.clientX
      prev=-100
    }
    canvas.onlostpointercapture=()=>{drag=null}
    const toggle=document.getElementById('outfit')
    toggle.onclick=()=>{
      full=!full;prev=-100
      toggle.textContent=full?'看近景':'看全身'
      toggle.setAttribute('aria-pressed',String(full))
    }
  }
  actor.rotation.y=0
  actor.userData.pose(0)
  const h=new T.Box3().setFromObject(actor.getObjectByName('Body'),true).max.y
  const start=performance.now()
  function dispose(){
    if(disposed)return
    disposed=true
    cancelAnimationFrame(frame)
    target.dispose()
    scene.remove(actor)
  }
  function tick(now){
    if(disposed||!canvas.isConnected)return dispose()
    const t=world.motion?(now-start)/1000:0
    if(reaction&&prev>0&&(!world.motion||t>1.85))return dispose()
    frame=requestAnimationFrame(tick)
    if(now-prev<(reaction?85:66)||(!world.motion&&prev>0))return
    prev=now
    const pulse=world.motion?Math.sin(Math.min(Math.PI,t*2.6)):0
    actor.rotation.y=yaw+(reaction?.13:.18)*Math.sin(t*.89)
    const raise=reaction?(reaction==='profit'?.15+.36*pulse:.02):world.motion?Math.max(0,Math.sin(t*1.68)):.5
    actor.userData.pose(t,{raise,talk:reaction==='profit'?pulse*.38:0,mood:reaction??'win'})
    // The board is carried in the right hand. Keep it in shot through
    // the full elbow arc while keeping the face near the optical axis.
    const height=h*(reaction?.858:full?.58:.806)
    const focusX=reaction||full?0:-.046*h*Math.cos(yaw)
    cam.position.set(focusX,height+.049,h*(reaction?.86:full?2.76:1.77))
    cam.lookAt(focusX,height,0)
    const previous=r.getRenderTarget(),color=r.getClearColor(new T.Color()),alpha=r.getClearAlpha()
    try{
      r.setRenderTarget(target)
      r.setClearColor(0x000000,0)
      r.clear()
      r.render(scene,cam)
      r.readRenderTargetPixels(target,0,0,n,n,pixels)
    }finally{r.setRenderTarget(previous);r.setClearColor(color,alpha)}
    for(let i=0;i<n;i++)img.data.set(pixels.subarray(i*4*n,(i+1)*4*n),(n-i-1)*4*n)
    ctx.putImageData(img,0,0)
  }
  tick(start)
  return {dispose}
}
