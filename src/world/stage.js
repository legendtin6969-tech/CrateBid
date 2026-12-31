// CrateBid v8.2 3D Stage:
// Active raycast exploration onto real 3D clue surfaces, strict lean occlusion,
// real 3D close-up push-in cameras, host intermission evidence camera cuts,
// in-place unboxing rigs (no teleporting to empty turntable on benchmark lots),
// grounded 2/3-seat auction stage, single-trigger player paddle ('01'), and
// 3-emotion settlement staging.
import * as T from 'three'
import {makeAuction,shower} from './auction.js'
import {Film} from './film.js'
import {FrameBudget,softwareGL} from './quality.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {add,v3,group} from './geometry.js'
import {makeHarbor} from './harbor.js'
import {makeContainer} from './container.js'
import {makeVenue} from './venues.js'
import {makeAccessory} from './accessories.js'
import {useArtifact} from './collection.js'
import {buildLotInterior} from './scene-layouts.js'
import {dust,shaft,createTorch,createPaddle,uncoverDust} from './effects.js'
import {clamp,ease,mix} from '../game/random.js'
import {countedUnpack} from '../game/rules.js'
import {playerPaddleTag} from '../game/roles.js'

const ACCESSORY_KINDS=new Set(['alarm','teapot','lantern','drill','tea','flask','radioCell','kit','key','record','compass','token','film'])

export class Stage {
  constructor(canvas,quality='auto'){
    const r=this.r=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'})
    r.toneMapping=T.ACESFilmicToneMapping
    r.toneMappingExposure=1.08
    this.budget=new FrameBudget(quality,softwareGL(r.getContext()))
    r.shadowMap.enabled=true
    r.shadowMap.autoUpdate=false
    r.shadowMap.type=T.PCFSoftShadowMap
    r.autoClear=false
    r.info.autoReset=false
    this.reflections=this.renderReflections()
    const scene=this.scene=new T.Scene()
    scene.fog=new T.Fog(0xffd7a3,10.5,42)
    scene.environment=this.reflections;scene.environmentIntensity=.28
    this.cam=new T.PerspectiveCamera(47.3,1,.092,215)
    this.film=new Film(r,this.cam)
    this.ambient=add(scene,new T.HemisphereLight(0xd9e8fa,0xf2c9a2,.52))
    const sun=this.sun=add(scene,new T.DirectionalLight(0xffd89c,3.4),-6.75,6.2,4.86)
    sun.castShadow=true
    sun.shadow.mapSize.set(2048,2048)
    Object.assign(sun.shadow.camera,{left:-4.55,right:4.55,top:4.6,bottom:-4.6,near:.6,far:21})
    sun.shadow.normalBias=.014;sun.shadow.bias=-.00016
    sun.target.position.set(0,1,-.42);scene.add(sun.target)
    this.edge=add(scene,new T.DirectionalLight(0xc2e0ff,.42),5,3,-3)
    this.lamp=add(scene,new T.PointLight(0xffc975,1.4,4.2,1.6),0,2.7,-1.25)
    this.inspectLight=add(scene,new T.PointLight(0xfff0cc,0,3.2,1.4),0,1.2,-0.8)
    this.spot=add(scene,new T.SpotLight(0xffe4b0,0,13,.24,.72,1.8),.37,1.44,4.15)
    scene.add(this.spot.target)

    const dock=this.dock=group(scene)
    this.venues={harbor:group(dock)}
    this.harbor=makeHarbor(this.venues.harbor)
    this.container=makeContainer(dock)
    this.dust=dust(dock)
    this.rays=[
      shaft(dock,v3(-1.43,3.16,-.05),v3(.78,.25,-2.14),.84,1.44,0xffc584,.08),
      shaft(dock,v3(-1.25,3.18,-.1),v3(.9,.32,-2.22),.066,.42,0xffc98d,.07),
      shaft(dock,v3(-1.49,3.03,-.18),v3(.6,.33,-2.27),.11,.29,0xffd397,.04)
    ]
    this.torch=createTorch()
    this.torch.scene.environment=this.reflections
    this.torch.scene.environmentIntensity=.5
    this.torchOn=false

    this.aim=new T.Vector2(0,0.08)
    this.target=this.aim.clone()
    this.raycaster=new T.Raycaster()
    this.pointerNdc=new T.Vector2(9,9)
    this.lean=this.viewSide=0
    this.focusAmount=0
    this.focusClueId=null
    this.hoveredClueId=null
    this.time=0
    this.rotation=0
    this.unpackAnim=0
    this.lastUnpackId=''
    this.curCamEye=v3(0,1.42,4.8)
    this.curCamTarget=v3(0,0.92,-1.25)
    this.paddleAge=9
    this.paddleJump=false
    this.coins=shower(this.dock)
    this.plume=uncoverDust(this.dock)
    this.redrawShadow=true
    this.motion=true
    this.stateKey=''
    this.anchors={}
    this.clueAnchors=[]
    this.interior=null
    this.showcase=null
    this.showcaseKey=''
    this.phase='title'
    this.resize()
  }
  renderReflections(){
    const env=new RoomEnvironment(),generator=new T.PMREMGenerator(this.r)
    const texture=generator.fromScene(env,.035).texture
    generator.dispose();env.dispose()
    return texture
  }
  recover(s){
    this.reflections=this.renderReflections()
    this.scene.environment=this.torch.scene.environment=this.reflections
    if(this.paddle)this.paddle.scene.environment=this.reflections
    this.redrawShadow=true
    this.resize()
    this.tick(0,s)
  }
  triggerPlayerBid(jump=false){
    this.paddleAge=0
    this.paddleJump=Boolean(jump)
  }
  showLot(lot){
    const key=[lot.seed,lot.layoutType,lot.finish,lot.id].join('.')
    if(this.lotSeed===key)return
    this.lotSeed=key
    if(this.interior){
      this.interior.dispose()
      this.interior=null
    }
    this.interior=buildLotInterior(this.dock,lot)
    this.clueAnchors=this.interior.anchors
    this.lastUnpackId=''
    this.redrawShadow=true
  }
  isClueReachable(anchor,viewSide=this.viewSide,revealedPacks=0){
    if(!anchor)return false
    if(anchor.phase==='round1'&&revealedPacks<1)return false
    if(anchor.phase==='round2'&&revealedPacks<2)return false
    if(anchor.requiresLean&&anchor.requiresLean!==viewSide)return false
    return true
  }
  pickClueAt(clientX,clientY,viewSide=this.viewSide,revealedPacks=0){
    if(!this.interior||!this.clueAnchors.length)return null
    const rect=this.r.domElement.getBoundingClientRect()
    const nx=((clientX-rect.left)/rect.width)*2-1
    const ny=-((clientY-rect.top)/rect.height)*2+1
    this.raycaster.setFromCamera({x:nx,y:ny},this.cam)
    const candidates=this.clueAnchors.filter(a=>a.hitMesh&&this.isClueReachable(a,viewSide,revealedPacks))
    if(!candidates.length)return null
    const hits=this.raycaster.intersectObjects(candidates.map(a=>a.hitMesh),false)
    if(!hits.length)return null
    const hitMesh=hits[0].object
    return candidates.find(a=>a.hitMesh===hitMesh)?.id??null
  }
  pickNonClueSurface(clientX,clientY){
    if(!this.interior)return false
    const rect=this.r.domElement.getBoundingClientRect()
    const nx=((clientX-rect.left)/rect.width)*2-1
    const ny=-((clientY-rect.top)/rect.height)*2+1
    this.raycaster.setFromCamera({x:nx,y:ny},this.cam)
    const solids=[]
    this.interior.root.traverse(o=>{if(o.isMesh&&o.visible&&o.material?.colorWrite!==false)solids.push(o)})
    return this.raycaster.intersectObjects(solids,false).length>0
  }
  _restoreOccluders(){
    if(this.hiddenOccluders?.length){
      for(const o of this.hiddenOccluders)o.visible=true
      this.hiddenOccluders=[]
    }
    this.hiddenSource=null
  }
  updateHover(clientX,clientY,viewSide=this.viewSide,revealedPacks=0){
    this.hoveredClueId=this.pickClueAt(clientX,clientY,viewSide,revealedPacks)
    this.r.domElement.style.cursor=this.hoveredClueId?'pointer':'crosshair'
    return this.hoveredClueId
  }
  showUnpackItem(pile){
    // Prefer in-place rigs for benchmark lots! Fall back to turntable only for procedural lots without rigs.
    if(pile&&this.interior?.pileRigs?.has(pile.id)){
      this.clearShowcase()
      if(this.lastUnpackId!==pile.id){
        this.lastUnpackId=pile.id
        this.unpackAnim=0
        this.rotation=0
      }
      return true
    }
    if(!pile){
      this.clearShowcase()
      return false
    }
    const key=`${pile.id}.${pile.modelKind}.${pile.modelGrade}`
    if(this.showcaseKey===key)return false
    this.clearShowcase()
    this.showcaseKey=key
    if(ACCESSORY_KINDS.has(pile.modelKind)){
      const acc=makeAccessory(this.dock,pile.modelKind,pile.modelGrade??1,null)
      this.showcase={turn:acc.turn,size:acc.size,release:()=>acc.turn.removeFromParent()}
    }else{
      const {item,release}=useArtifact(pile.modelKind,pile.modelGrade??1)
      const size=v3(...item.userData.dims)
      const target=1.55
      const factor=target/Math.max(size.x,size.y,size.z,0.01)
      item.scale.setScalar(factor)
      size.multiplyScalar(factor)
      const turn=group(this.dock,0.06,0.42,-1.72)
      turn.add(item)
      this.showcase={turn,size,release:()=>{turn.removeFromParent();release()}}
    }
    this.rotation=0
    this.redrawShadow=true
    return false
  }
  clearShowcase(){
    if(this.showcase){
      this.showcase.release()
      this.showcase=null
      this.showcaseKey=''
    }
  }
  resize(){
    const canvas=this.r.domElement
    this.w=canvas.clientWidth||innerWidth;this.h=canvas.clientHeight||innerHeight
    this.aspect=this.w/this.h
    const {pixels,ratio,shadow,film}=this.budget.config
    this.r.setPixelRatio(Math.min(window.devicePixelRatio,ratio,Math.sqrt(pixels/this.w/this.h)))
    this.r.setSize(this.w,this.h,false)
    this.cam.aspect=this.aspect
    this.cam.fov=this.aspect<.89?43:48.2
    this.film.setSize(film?this.r.domElement.width:1,film?this.r.domElement.height:1)
    const sun=this.sun.shadow
    if(sun.mapSize.x!==shadow){
      sun.map?.dispose();sun.map=null;sun.mapSize.set(shadow,shadow)
    }
    this.r.shadowMap.enabled=shadow>0
    this.redrawShadow=true
    this.cam.updateProjectionMatrix()
  }
  project(v){
    const p=v.clone().project(this.cam)
    return {x:(p.x+1)*this.w/2,y:(1-p.y)*this.h/2}
  }
  move(x,y){
    this.target.set(clamp(2*x/this.w-1,-1,1),clamp(1-2*y/this.h,-1,1))
  }
  stepAside(side){
    this.viewSide=this.viewSide===side?0:side
  }
  setFocusClue(clueId){
    this.focusClueId=clueId||null
  }
  setQuality(q){
    this.budget.choose(q)
    this.resize()
  }
  sync(s){
    const key=[s.lot.seed,s.phase,s.unpackIndex,s.auction?.stage,s.auction?.reInspecting,s.auction?.revealedPacks,s.auction?.activePackId,s.viewSide,s.activeClueId].join('.')
    if(this.stateKey===key)return
    this.stateKey=key
    this.phase=s.phase
    this.showLot(s.lot)
    this.venues[s.venue]??=makeVenue(this.dock,s.venue)
    for(const [venue,scene] of Object.entries(this.venues))scene.visible=venue===s.venue

    this.viewSide=s.viewSide??0
    this.focusClueId=s.activeClueId??null
    const revealedPacks=s.auction?.revealedPacks??0
    this.interior?.setIntermissionState?.(revealedPacks)

    const home=s.phase==='title',catalog=s.phase==='manifest',opening=s.phase==='opening'
    const reinspect=s.phase==='auction'&&Boolean(s.auction?.reInspecting)
    const interCut=s.phase==='auction'&&s.auction?.stage==='intermission'&&Boolean(s.auction?.activePackId)&&!reinspect
    const peek=s.phase==='inspect'||reinspect
    const auction=(s.phase==='auction'||s.phase==='hammer')&&!reinspect&&!interCut
    const unpack=s.phase==='unpack'
    const settled=s.phase==='settled'||s.phase==='complete'

    this.container.setOpen(catalog||opening?0:1)
    this.container.repaint(s.lot)

    const hasRigs=Boolean(this.interior?.pileRigs?.size)
    if(this.interior){
      this.interior.root.visible=home||catalog||opening||peek||interCut||auction||((unpack||settled)&&hasRigs)
    }

    if(unpack){
      const info=countedUnpack(s)
      const inPlace=this.showUnpackItem(info.current)
      // Ensure already-revealed rigs stay open
      if(inPlace&&this.interior?.pileRigs){
        for(let i=0;i<info.items.length-1;i++){
          const rig=this.interior.pileRigs.get(info.items[i].id)
          rig?.setOpen(1)
        }
      }
    }else if(settled){
      const top=s.lot.piles.slice().sort((a,b)=>b.salePrice-a.salePrice)[0]
      if(hasRigs){
        this.clearShowcase()
        for(const p of s.lot.piles){
          this.interior.pileRigs.get(p.id)?.setOpen(1)
        }
      }else{
        this.showUnpackItem(top)
      }
    }else{
      this.clearShowcase()
    }

    if(!this.platform&&(auction||home||s.phase==='auction'))this.platform=makeAuction(this.dock)
    if(this.platform)this.platform.stage.visible=auction||home

    if(!unpack&&!settled)this._restoreOccluders()
    if(!peek&&!interCut){this.lean=this.viewSide=0;this.torchOn=false}
    this.redrawShadow=true

    const last=s.history.at(-1)
    const isLoss=settled&&last?.emotion==='loss'
    // Calibrated lighting per phase
    this.scene.environmentIntensity=auction||home?.42:unpack||settled?.46:.34
    this.ambient.intensity=auction||home?.89:isLoss?.52:unpack||settled?.74:.56
    this.sun.intensity=auction?2.9:isLoss?1.8:unpack||settled?2.6:3.5
    this.sun.color.set(isLoss?0xaec2d4:auction?0xffddae:0xffd596)
    this.edge.color.set(isLoss?0x7e99b5:auction?0xffcf88:0xc0e0ff)
    this.edge.intensity=auction||home?1.65:unpack||settled?1.0:.42
    this.lamp.color.set(isLoss?0x9cb4c9:unpack||settled?0xffd28e:0xffc370)
    this.lamp.intensity=unpack||settled?3.0:peek||interCut?2.0:.9
    this.scene.fog.color.set(isLoss?0x8ea4b8:0xffd7a3)
    if(home||catalog){
      this.spot.intensity=home?65:12
      this.spot.position.set(-.72,2.2,.92)
      this.spot.target.position.set(.1,1.1,home?-1.5:0)
      this.spot.angle=.56;this.spot.penumbra=.76;this.spot.distance=7
    }else if(auction){
      this.spot.intensity=0
    }else if(unpack||settled){
      this.spot.intensity=isLoss?8:28
      this.spot.position.set(-0.9,2.35,.25)
      this.spot.target.position.set(.06,0.9,-1.55)
      this.spot.angle=.75;this.spot.penumbra=.78;this.spot.distance=7
    }else{
      this.spot.intensity=0
    }
    this.scene.background=s.venue!=='harbor'?new T.Color(isLoss?0x1c2836:0x1d2c3a):null
  }
  setLens(fov,eye,center,dx=0,dy=0){
    const cam=this.cam
    cam.fov=fov
    cam.position.copy(eye);cam.lookAt(center)
    cam.setViewOffset(this.w,this.h,-this.w*dx,-this.h*dy,this.w,this.h)
    cam.updateMatrixWorld()
  }
  flashlight(t){
    const cam=this.cam
    const p=v3(this.aim.x,this.aim.y,0).unproject(cam).sub(cam.position).normalize()
    const d=(cam.position.z+1.3)/Math.max(.45,-p.z)
    const origin=v3(.21,-.09,-.21).applyQuaternion(cam.quaternion).add(cam.position)
    this.spot.position.copy(origin)
    this.spot.angle=.85/d
    this.spot.distance=d+6.2
    this.spot.intensity=5.8*d*d
    this.spot.target.position.copy(cam.position).addScaledVector(p,d)
    this.torch.update(t,this.aspect,this.aim,1)
  }
  titleView(t){
    const a=this.aspect
    const portrait=1-ease((a-.52)/.84)
    const d=Math.max(8.36-3.12*ease((a-.745)/.94),(4.512+portrait*.059)/a)+.058*Math.cos(t*.381)
    this.setLens(42,v3(.16*Math.sin(t*.37),1.38,d+1.314),v3(0,1.408+.066*portrait,-.07),0,.027)
    this.platform.atTitle(t,a,this.motion)
    if(this.motion)this.redrawShadow=true
  }
  peekView(t,s,dt,overrideAnchor=null){
    const a=this.aspect
    const x=.18+this.aim.x*.16+(this.motion?Math.sin(t*.55)*.02:0)
    const z=Math.max(4.6,(a<.89?3.5:3.9)/a)
    const sideX=(z+0.25)*(this.lean<0?-.44:.44)
    const eye=v3(mix(x,sideX,Math.abs(this.lean)),1.42+this.aim.y*.06,z)
    const target=v3(mix(this.aim.x*.08,this.lean*0.32,Math.abs(this.lean)),0.88+this.aim.y*.05,-1.25)

    // Smooth real 3D close-up camera push!
    const anchor=overrideAnchor||(this.focusClueId?this.clueAnchors.find(c=>c.id===this.focusClueId):null)
    if(anchor&&this.focusAmount>0.001){
      const k=ease(this.focusAmount)
      eye.lerp(anchor.camEye,k)
      target.lerp(anchor.camTarget,k)
      this.inspectLight.position.copy(anchor.camEye).lerp(anchor.camTarget,0.35)
      this.inspectLight.intensity=2.6*k
      if(this.hiddenSource!==anchor.id){
        this._restoreOccluders()
        if(anchor.occluders?.length){
          this.hiddenOccluders=anchor.occluders.filter(Boolean)
          for(const o of this.hiddenOccluders)o.visible=false
          this.hiddenSource=anchor.id
        }
      }
    }else{
      if(this.hiddenSource){this._restoreOccluders();this.hiddenSource=null}
      this.inspectLight.intensity=0
    }

    const catalog=s.phase==='manifest',opening=s.phase==='opening'
    const landing=1-ease((s.elapsed-.08)/1.12)
    const k=catalog?1:opening&&this.motion?landing:0
    const stacked=(this.w<=760||a<=.99)&&!(this.h<=550&&a>1)
    const spread=Math.max(stacked?9.1:5.0,(stacked?5.6:6.8)/a)
    const offset=stacked?0:Math.min(.24,.192*1.48/a)
    eye.lerp(v3((stacked?.75:1.55),1.52,spread),k)
    target.lerp(v3(0,1.45,0),k)
    this.setLens(a<.89?43:48.2,eye,target,k*offset,stacked?-k*.19:0)
    if(opening){
      this.container.setOpen(this.motion?clamp(s.elapsed/1.15):1)
      this.redrawShadow=true
    }
    const reinspect=s.phase==='auction'&&Boolean(s.auction?.reInspecting)
    if((s.phase==='inspect'||reinspect)&&this.torchOn)this.flashlight(t)
    else if(!catalog)this.spot.intensity=0
  }
  auctionView(t,s,dt){
    const a=this.aspect
    const three=(s.lot.seats?.length??2)>=3
    const narrow=1-ease((a-.65)/.62)
    const width=(three?4.85:4.12)-1.05*narrow
    const distance=Math.max(3.05,width/a/.72)
    const enter=this.motion&&s.phase==='auction'?1-ease(s.elapsed/.6):0
    const stacked=(this.w<=760||a<=10/11)&&!(this.h<=550&&a>1)
    const header=this.header=stacked?.065*ease((a-.58)/.25):0
    this.inspectLight.intensity=0
    this._restoreOccluders()
    this.setLens(40,v3(.08*enter,1.34+.18*narrow,2.15+distance+.5*enter),v3(0,1.08-.1*narrow,1.42),0,header)
    this.anchors=this.platform.update(t,s,a,this.motion,dt)
    this.redrawShadow=true
  }
  showcaseView(t,s,dt){
    const a=this.aspect,phase=s.phase
    const result=phase==='settled'||phase==='complete'
    const vertical=(a<=1.08||this.w<790)&&!(this.h<=550&&a>1)
    const hasRigs=Boolean(this.interior?.pileRigs?.size)
    const info=countedUnpack(s)
    const currentPile=result
      ?s.lot.piles.slice().sort((x,y)=>y.salePrice-x.salePrice)[0]
      :info.current

    if(hasRigs&&currentPile&&this.interior.pileRigs.has(currentPile.id)){
      const rig=this.interior.pileRigs.get(currentPile.id)
      // Automatically tuck/hide foreground occluders declared for this rig (restored on next pile or settled!)
      this._restoreOccluders()
      if(!result&&rig.occluders?.length){
        this.hiddenOccluders=rig.occluders.slice()
        for(const o of this.hiddenOccluders)o.visible=false
      }
      if(!result){
        this.unpackAnim=Math.min(1,this.unpackAnim+(this.motion?dt*1.15:10))
        rig.setOpen(this.unpackAnim)
      }else{
        rig.setOpen(1)
      }
      if(rig.spinTarget&&Math.abs(this.rotation)>0.001){
        rig.spinTarget.rotation.y=this.rotation
      }
      const k=this.motion?1-Math.exp(-dt*7):1
      const targetEye=result
        ?v3(0.18,1.38,vertical?4.8:3.85)
        :rig.camEye
      const targetLook=result
        ?v3(0,0.88,-1.35)
        :rig.camTarget
      this.curCamEye.lerp(targetEye,k)
      this.curCamTarget.lerp(targetLook,k)
      this.setLens(42,this.curCamEye,this.curCamTarget,0,result&&vertical?.10:0)
      this.inspectLight.position.copy(rig.camEye).lerp(rig.camTarget,0.3)
      const isHighValue=currentPile.isSurprise||currentPile.salePrice>=300
      this.inspectLight.color.set(isHighValue?0xffe096:0xfff4df)
      this.inspectLight.intensity=result?1.2:isHighValue?3.6:2.0
      this.redrawShadow=true

      const last=s.history.at(-1)
      const emotion=result&&last?last.emotion:null
      const burstGrade=emotion==='jackpot'?3:emotion==='profit'?1:0
      this.coins(burstGrade>0?s.elapsed:-1,burstGrade,this.motion&&burstGrade>0)
      this.plume(!result&&currentPile.isSurprise?this.unpackAnim:-1,v3(0.8,0.8,0.8),currentPile.isSurprise?3:1,this.r.domElement.height)
      return
    }

    // Generic procedural fallback showcase
    this.inspectLight.intensity=0
    const item=this.showcase
    const size=item?.size??v3(1,1,1)
    const e=this.motion?ease(s.elapsed/.5):1
    const focusY=.42+size.y*.48
    const width=Math.hypot(size.x,size.z)
    const framing=result&&!vertical?width/(.56*a):0
    const height=Math.max(2.05,size.y*(result&&vertical?3.0:2.2),(size.x+.65)/a,framing)
    const distance=height/.67
    const head=result?(vertical?.16:-.04)*e:0
    const shift=result&&!vertical?.18*e:0
    this.setLens(37,v3(.14,focusY+distance*.12,-1.72+distance),v3(.06,focusY,-1.72),shift,-head)
    if(item){
      item.turn.rotation.y=-.3+this.rotation+(this.motion?.08*Math.sin(t*.65):0)
      this.redrawShadow=true
    }
    const last=s.history.at(-1)
    const emotion=result&&last?last.emotion:null
    const burstGrade=emotion==='jackpot'?3:emotion==='profit'?1:0
    this.coins(burstGrade>0?s.elapsed:-1,burstGrade,this.motion&&burstGrade>0)
    this.plume(-1,size,1,this.r.domElement.height)
  }
  tick(dt,s){
    this.sync(s)
    if(this.motion)this.time+=dt
    const t=this.time,cam=this.cam
    this.aim.lerp(this.target,1-Math.exp(-dt*18))
    this.lean=mix(this.lean,this.viewSide,this.motion?1-Math.exp(-dt*9.5):1)
    this.paddleAge+=dt

    const reinspect=s.phase==='auction'&&Boolean(s.auction?.reInspecting)
    const interMsg=s.phase==='auction'&&s.auction?.stage==='intermission'&&Boolean(s.auction?.activePackId)&&!reinspect
      ?s.auction.messages.at(-1):null
    const interAnchor=interMsg?.focusClueId?this.clueAnchors.find(c=>c.id===interMsg.focusClueId):null

    const wantsFocus=Boolean(this.focusClueId||interAnchor)
    this.focusAmount=mix(this.focusAmount,wantsFocus?1:0,this.motion?1-Math.exp(-dt*10):1)

    const peek=s.phase==='inspect'||reinspect
    const auction=(s.phase==='auction'||s.phase==='hammer')&&!reinspect&&!interAnchor
    const outside=peek||Boolean(interAnchor)||['opening','manifest'].includes(s.phase)

    if(s.phase==='title')this.titleView(t)
    else if(outside)this.peekView(t,s,dt,interAnchor)
    else if(auction)this.auctionView(t,s,dt)
    else this.showcaseView(t,s,dt)

    if(outside||auction||s.phase==='title')this.coins(0,0,false)
    if(s.venue==='harbor')this.harbor(t,cam,0,false)
    this.dust(t,auction?.55:1,this.r.getPixelRatio())

    const r=this.r
    r.info.reset()
    r.shadowMap.needsUpdate=this.redrawShadow
    this.redrawShadow=false
    if(!this.budget.config.film||!this.film.ready){
      r.clear();r.render(this.scene,cam)
    }else this.film.render(r,this.scene,cam)

    if(peek&&this.torchOn){
      r.clearDepth()
      r.render(this.torch.scene,this.torch.cam)
    }else if(auction&&s.phase==='auction'&&this.paddleAge<0.95&&this.motion){
      this.paddle??=createPaddle(this.reflections)
      this.paddle.update(this.aspect,this.paddleAge,this.paddleJump,this.header,playerPaddleTag(s.lot))
      r.clearDepth()
      r.render(this.paddle.scene,this.paddle.cam)
    }
  }
}
