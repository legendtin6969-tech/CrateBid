// Dynamic 2- or 3-rival auction stage using all 11 rigged .glb characters.
// v8.2: Fixes Bench C Luo Xiaoman tiny/broken proportions — all 3 rivals stand at
// grounded natural adult scale without blocking the host podium or each other on desktop & mobile.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {castMember,hasActor,ensureActors} from '../models/cast.js'
import {auctionBox} from './props.js'
import {group,blob,box,v3,mat,PI} from './geometry.js'
import {wood} from './finishes.js'
import {clamp,ease,mix,damp,random} from '../game/random.js'

const SEAT_KEYS=['rival0','rival1','rival2']

export function makeAuction(root){
  const stage=group(root)
  const host=castMember('host')
  const caches=Object.fromEntries(SEAT_KEYS.map(k=>[k,new Map()]))
  const actors={host}
  const ground={host:blob(stage,0,.009,0,1.24,.71,.61)}

  function seat(slot,roleId,hand='R'){
    if(!hasActor(roleId)){
      ensureActors([roleId]).catch(()=>{})
      roleId='trader'
    }
    const cache=caches[slot]
    if(!cache.has(roleId)){
      const model=castMember(roleId,hand)
      model.userData.lift=0
      cache.set(roleId,model)
    }
    const model=cache.get(roleId)
    if(model!==actors[slot]){
      actors[slot]?.removeFromParent()
      actors[slot]=model
      stage.add(model)
    }
    ground[slot]??=blob(stage,0,.009,0,1.1,.65,.55)
    return model
  }

  // Default principals for title screen (matches initial on-demand actors)
  seat('rival0','trader','R')
  seat('rival1','trader','L')

  const counter=auctionBox(stage)
  const riser=group(stage)
  box(riser,wood(0x75503b),0,.088,1.205,1.495,.176,.762,.012)
  stage.add(host)

  let standby=0
  function update(t,s,aspect,motion=true,dt=0){
    const rivalSeats=s.lot.seats??['rival0','rival1']
    const three=rivalSeats.length>=3
    host.visible=counter.visible=riser.visible=ground.host.visible=true

    for(const slot of SEAT_KEYS){
      const active=rivalSeats.includes(slot)
      if(!active){
        if(actors[slot])actors[slot].visible=false
        if(ground[slot])ground[slot].visible=false
        continue
      }
      const hand=slot==='rival0'?'R':slot==='rival2'?'R':'L'
      const roleId=s.lot.styles[slot]?.role??'trader'
      const m=seat(slot,roleId,hand)
      m.visible=true
      if(ground[slot])ground[slot].visible=true
    }

    const a=s.auction
    const sold=s.phase==='hammer'
    const narrow=1-ease((aspect-.65)/.62)
    const appear=motion&&!sold?1-ease(s.elapsed/.52):0
    const lift=motion?Math.sin(appear*PI)*.03:0

    // Host stands cleanly on raised wooden riser behind counter
    const hostY=(three?.26:.065)+.24*narrow
    const hostZ=three?.48:.994
    host.position.set(0,hostY,hostZ)
    host.scale.setScalar(three?1.08+.06*narrow:1.055+.083*narrow)
    riser.scale.y=hostY/.176
    riser.position.set(0,0,three?-.52:0)
    counter.position.set(0,three?.08:0,three?1.04:1.616)
    counter.scale.set(.74-.24*narrow,(hostY+host.scale.y*.993)/1.081,.84)

    // Balanced, grounded adult-scale arcs for 2 and 3 rivals on BOTH desktop & 390x844 mobile.
    // All rivals stand on floor y=0 with natural adult proportions (scale 0.94–1.00).
    const outPositions=three
      ?[
          [mix(-1.82,-1.18,narrow),0,mix(1.94,2.30,narrow),mix(.38,.28,narrow),mix(.96,.92,narrow)],
          [mix(1.78,1.18,narrow),0,mix(1.94,2.30,narrow),mix(-.36,-.28,narrow),mix(.96,.92,narrow)],
          [mix(0.86,0.0,narrow),0,mix(1.48,2.78,narrow),mix(-.18,0.0,narrow),mix(.96,.92,narrow)]
        ]
      :[
          [-1.075+.38*narrow,0,2.06+.15*narrow,.287,1.0],
          [1.075-.38*narrow,0,2.054+.15*narrow,-.27,1.0]
        ]

    // On mobile portrait 3-rival layout, place rival2 slightly right of center or clearly spaced
    // in front row so nobody blocks the host's face or CRATE BID podium!
    const anchors={}
    const seatYs=three?[0.94,0.94,0.94]:[1.0,1.0]
    for(const [i,slot] of rivalSeats.entries()){
      const [px,py,pz,ry,sc]=outPositions[i]
      const m=actors[slot]
      const slide=i===0?-appear*.65:i===1?appear*.65:0
      // On narrow mobile portrait, spread 3 rivals across clean foreground line
      const finalX=three&&aspect<0.75
        ?(i===0?-1.14:i===1?1.14:0.0)
        :px+slide
      const finalZ=three&&aspect<0.75
        ?(i===2?2.44:2.18)
        :pz
      const finalScale=three&&aspect<0.75?(i===2?.93:.95):sc
      m.position.set(finalX,py-lift,finalZ)
      m.scale.setScalar(finalScale)
      m.rotation.y=ry+(i===0?narrow*.14:i===1?-narrow*.14:0)
      ground[slot].position.set(m.position.x,.008,m.position.z)

      const leading=a.leader===slot
      const passed=a.passed.includes(slot)
      const saying=a.speaker===slot&&!sold&&Boolean(a.line)
      const talk=motion&&saying?clamp(Math.sin(34*t)*.6+.45):0
      m.userData.lift=damp(m.userData.lift,leading&&!sold?1:0,motion?12:120,dt)
      const seatMood=a.seatStates?.[slot]
      const mood=leading?'win':passed||sold?'out':seatMood||(saying?'hesitate':'neutral')
      m.userData.pose(motion?t:0,{raise:motion?m.userData.lift:(leading?1:0),strike:0,talk,mood})
      anchors[slot]=m.position.clone().add(v3(0,three&&aspect<0.75&&i===2?0.58:seatYs[i],.17))
    }

    if(!sold)standby=damp(standby,a.stage==='intermission'?0.18:0.08,10,dt)
    const strike=!motion?(sold?1:0):!sold?standby:s.elapsed<.28
      ?mix(standby,.45,ease(s.elapsed/.28)):s.elapsed<.54?.45+(s.elapsed-.28)*2.3:
        1-.05*Math.sin(Math.PI*clamp((s.elapsed-.54)/.19))

    const hostMood=sold?'win':a.stage==='intermission'?'win':'neutral'
    const hostTalk=motion&&(sold||a.stage==='intermission'||a.log.length===0)?clamp(Math.sin(28*t)*.55+.45):0
    host.rotation.y=motion&&!sold?.12*Math.sin(t*1.4):0
    host.userData.pose(motion?t:0,{raise:0,strike,talk:hostTalk,mood:hostMood})
    ground.host.position.set(host.position.x,.008,host.position.z)

    return anchors
  }

  function atTitle(t,aspect,motion){
    const r0=seat('rival0','trader','R')
    const r1=seat('rival1','photographer','L')
    if(actors.rival2)actors.rival2.visible=false
    if(ground.rival2)ground.rival2.visible=false
    r0.visible=r1.visible=true
    ground.rival0.visible=ground.rival1.visible=true
    host.visible=counter.visible=riser.visible=ground.host.visible=false
    const portrait=1-ease((aspect-.53)/.92)
    const scale=1.24-.12*portrait
    for(const [actor,key,side] of [[r0,'rival0',-1],[r1,'rival1',1]]){
      const inset=(side<0?.14:.05)*(1-ease((aspect-.58)/.24))
      actor.position.set(side*(1.74-portrait*.72-inset),0,1.64-.13*portrait)
      actor.scale.setScalar(scale)
      actor.rotation.y=-side*(.36+portrait*.24)
      const raising=side<0?.5+.45*Math.sin(t*.76+.8):.45+.4*Math.sin(t*.9+3.4)
      actor.userData.pose(motion?t:0,{raise:motion?raising:side<0?.8:.2,strike:0,talk:0,mood:side<0?'win':'neutral'})
      ground[key].position.set(actor.position.x,.008,actor.position.z)
    }
  }

  return {stage,update,atTitle}
}

function tokenGeometry(){
  const profile=[[0,-.0047],[.039,-.0047],[.041,-.007],[.046,-.007],[.048,-.005],
    [.048,.005],[.046,.007],[.041,.007],[.039,.0047],[0,.0047]]
  const rim=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),20).toNonIndexed()
  const star=new T.Shape()
  for(let i=0;i<10;i++){
    const t=i*PI/5,r=i%2?.016:.031
    star[i?'lineTo':'moveTo'](r*Math.sin(t),r*Math.cos(t))
  }
  star.closePath()
  const stamp=new T.ExtrudeGeometry(star,{depth:.011,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:1})
  stamp.translate(0,0,-.0055).rotateX(PI/2)
  return mergeGeometries([rim,stamp])
}

export function shower(root){
  const rand=random('jackpot')
  const count=51
  const coins=new T.InstancedMesh(tokenGeometry(),mat(0xffbd1d,.29,.65,{emissive:0x683500,emissiveIntensity:.41}),count)
  coins.frustumCulled=false
  coins.visible=false
  root.add(coins)
  const spin=Array.from({length:count},()=>({
    x:rand()*.85-.425,z:rand()-.53,vx:(rand()-.5)*4.45,vy:2.8+rand()*3.44,
    vz:(rand()-.12)*1.81,birth:.16+rand()*.24,spin:rand()*22-11,angle:rand()*6.28
  }))
  const dummy=new T.Object3D()
  return (t,grade,visible)=>{
    coins.visible=visible&&t>0&&t<2.82&&grade>0
    if(!coins.visible)return
    coins.count=grade===3?count:grade===2?22:5
    for(let i=0;i<coins.count;i++){
      const p=spin[i],u=Math.max(0,t-p.birth)
      const ballistic=u*(p.vy-4.89*u)
      const bounceAt=(p.vy+Math.sqrt(p.vy**2+19.56*.6))/9.78
      const after=u-bounceAt
      let x=p.x+p.vx*u
      if(Math.abs(x)>1.392)x=Math.sign(x)*(1.39-(Math.abs(x)-1.39)*.42)
      const y=after>0?.27+Math.abs(Math.sin(after*12))*.36*Math.exp(-4*after):.87+ballistic
      dummy.position.set(x,y,-1.34+p.z+p.vz*Math.min(u,1.91))
      dummy.rotation.set(u*p.spin,p.angle+u*7,p.angle*2+u*(p.spin-2))
      const size=ease(u*5)*(1-ease((u-1.32)/.74))
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      coins.setMatrixAt(i,dummy.matrix)
    }
    coins.instanceMatrix.needsUpdate=true
  }
}
