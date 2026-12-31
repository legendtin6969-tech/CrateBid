import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {handProp,createPerson} from './people.js'
import {ROLES} from '../game/roles.js'
import {clamp,ease} from '../game/random.js'

// Public source archive uses the existing, original procedural characters.
// No generated GLBs or derivative portraits are distributed.
const procedural=typeof __PROCEDURAL_CAST__!=='undefined'&&__PROCEDURAL_CAST__
const library=new Map()
const pendingLoads=new Map()
const loader=new GLTFLoader()

export const actorFile=key=>(key==='trader'?'dealer':key)+'.glb'
export const hasActor=key=>procedural||library.has(key)

async function parseValidatedActor(key,buffer){
  const gltf=await loader.parseAsync(buffer,'')
  const body=gltf.scene.getObjectByName('Body')
  if(!body?.isSkinnedMesh||!body.material.map||!body.skeleton.getBoneByName('GripR')||
    body.morphTargetInfluences?.length!==5||!['BidR','BidL','Strike','React'].every(name=>T.AnimationClip.findByName(gltf.animations,name)))
    throw Error('Incomplete character rig or material on '+key)
  library.set(key,gltf)
  return gltf
}

async function fetchActorWithRetry(key,retries=2){
  const url='./assets/actors/'+actorFile(key)
  let lastErr
  for(let attempt=0;attempt<=retries;attempt++){
    try{
      const res=await fetch(url,{cache:'default'})
      if(!res.ok)throw Error(`HTTP ${res.status} for ${url}`)
      const buf=await res.arrayBuffer()
      return await parseValidatedActor(key,buf)
    }catch(err){
      lastErr=err
      if(attempt<retries)await new Promise(r=>setTimeout(r,200*(attempt+1)))
    }
  }
  throw lastErr
}

export async function ensureActors(keys=[]){
  if(procedural)return
  const unique=[...new Set(keys)].filter(k=>k&&!library.has(k))
  if(!unique.length)return
  await Promise.all(unique.map(key=>{
    if(!pendingLoads.has(key)){
      const p=fetchActorWithRetry(key).finally(()=>pendingLoads.delete(key))
      pendingLoads.set(key,p)
    }
    return pendingLoads.get(key)
  }))
}

// Offline single-file builds embed <script data-actor> base64 GLBs.
// TapTap H5 static builds omit those tags and load ./assets/actors/*.glb on demand.
export async function loadCast(initialKeys=['host','trader']){
  if(procedural)return
  const files=[...document.querySelectorAll('script[data-actor]')]
  if(files.length>0){
    while(files.length){
      await Promise.all(files.splice(0,2).map(async file=>{
        const key=file.dataset.actor,raw=atob(file.textContent)
        file.remove()
        const bytes=new Uint8Array(raw.length)
        for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
        await parseValidatedActor(key,bytes.buffer)
      }))
    }
    return
  }
  await ensureActors(initialKeys)
}

export function castMember(key,side='R'){
  if(procedural){
    const actor=createPerson(key==='host'?'host':side==='L'?'expert':'boss')
    actor.name='CrateBid_'+key
    actor.userData.role=key
    return actor
  }
  const host=key==='host'
  const gltf=library.get(key)
  if(!gltf)throw Error('Unloaded character '+key)
  const actor=clone(gltf.scene)
  const id=host?'Strike':'Bid'+side
  const body=actor.getObjectByName('Body')
  body.castShadow=body.receiveShadow=true
  body.frustumCulled=false
  const head=actor.getObjectByName('Head')
  const chest=actor.getObjectByName('Chest')
  const grip=actor.getObjectByName('Grip'+side)
  const mixer=new T.AnimationMixer(actor)
  const clip=T.AnimationClip.findByName(gltf.animations,id)
  mixer.clipAction(clip).play()
  const prop=handProp(grip,host?'host':side==='R'?'boss':'expert',ROLES[key]?.tag)
  const q=new T.Quaternion(),angle=new T.Euler(),aim=new T.Quaternion()
  const handle=gltf.scene.userData.paddleHandle
  const impact=host?new T.Quaternion().setFromEuler(new T.Euler(0,-1.04,-Math.PI/2+.197,'YXZ')):null
  const sign=side==='R'?-1:1
  const phase=host?.3:Number(ROLES[key].tag)*.173
  actor.name='CrateBid_'+key
  actor.userData.role=key
  actor.userData.pose=(t,{raise=0,strike=0,talk=0,mood='neutral'}={})=>{
    // Sample the authored elbow and shoulder arcs, including overshoot.
    const hit=clamp((strike-.41)/.59)
    const lift=host?clamp(strike/.41)*(1-hit):clamp(raise)
    mixer.setTime(lift*.65)
    const breath=Math.sin(t*2.48+phase)
    const profit=mood==='profit',loss=mood==='loss'
    const hesitate=mood==='hesitate',shock=mood==='shock',bluff=mood==='bluff',downplay=mood==='downplay'
    const win=mood==='win'||profit||bluff,out=mood==='out'||loss
    const leanBack=shock?-.085:bluff?-.042:profit?-.037:loss?.058:hesitate?.028:downplay?.022:0
    chest.rotation.set(.012*breath-(host?.055*hit:.018*lift)+leanBack,
      .025*Math.sin(t*1.3+phase)+(downplay?sign*.06:0),.011*breath)
    const glance=hesitate?sign*(.16+.05*Math.sin(t*2.7)):downplay?sign*.19:0
    head.rotation.set((out?.135:0)-lift*.055+talk*.052+.019*breath+leanBack+(shock?-.06:0),
      .09*Math.sin(t*1.62+phase)+(host?0:sign*.17)+glance,
      sign*(out?.065:hesitate?.085:bluff?-.045:.01)+.02*breath)
    body.morphTargetInfluences[0]=talk
    body.morphTargetInfluences[1]=win?.96:out||downplay?0:.18
    body.morphTargetInfluences[2]=clamp(talk*.73+.22+.21*breath+(out?-.32:hesitate?.42:shock?.55:downplay?.28:profit?.15:0))
    // Engage authored hand-grip morph targets so fingers close naturally around paddle/gavel
    body.morphTargetInfluences[3]=host||side==='R'?1:0
    body.morphTargetInfluences[4]=!host&&side==='L'?1:0
    // Follow the palm in 3D but compensate its roll to keep the number readable.
    q.identity()
    for(let p=grip;p!==actor;p=p.parent)q.premultiply(p.quaternion)
    if(host)angle.set(.83-.92*lift,-.24,-.26*(1-lift))
    else angle.set(.52*(1-lift)-.08,sign*(.16+.12*lift),-sign*(.09+.52*(1-lift)))
    aim.setFromEuler(angle)
    if(host&&hit)aim.slerp(impact,ease(hit))
    prop.quaternion.copy(q.invert()).multiply(aim)
    // Character-specific seat offsets are authored against the actual palm.
    if(!host&&handle)prop.position.set(sign*handle[0],handle[1],handle[2])
    else prop.position.set(0,.041,.009)
    prop.position.applyQuaternion(prop.quaternion)
  }
  actor.userData.pose(0)
  return actor
}
