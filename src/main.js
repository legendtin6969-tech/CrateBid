// CrateBid v8.1 main loop: untimed observation, direct clue close-ups,
// global Price Book, turn-based multi-round auction (no countdowns),
// pile-by-pile unpack with breakeven line, and 3-emotion settlement.
import {chooseBuyer} from './ui/chooser.js'
import {fitting} from './world/fitting.js'
import {castMember,loadCast,ensureActors} from './models/cast.js'
import {initTapBridge,applyCapsuleSafeArea,requestTapLogin,tapStatusText} from './platform/taptap.js'
import {DEFAULT_ROLE,isRole} from './game/roles.js'
import {award} from './ui/review.js'
import {displayCase} from './world/portrait.js'
import {Stage} from './world/stage.js'
import {modelBudget} from './world/collection.js'
import {
  Game,newCode,latest,ledgerText,signed,target,eligible,venueOf,minValidBid,DEMO_CODE
} from './game/rules.js'
import {readSave,storeSave,validCode,exportBackup,readBackup,BACKUP_LIMIT} from './game/save.js'
import {Foley} from './game/foley.js'
import {clamp} from './game/random.js'
import {layout,upper,paintMarkers} from './ui/layout.js'
import {menu} from './ui/menu.js'
import {VENUES} from './game/catalog.js'
import {makePoster} from './ui/poster.js'

const by=id=>document.getElementById(id)
const app=by('app'),hud=by('hud'),chrome=by('chrome'),markers=by('markers'),overlay=by('overlay'),canvas=by('world')
const boot=by('boot'),message=by('message')
const previews=new Map()

let profile=readSave()
const restored=Boolean(profile.active)
const game=new Game(profile,event)
const audio=new Foley(profile.sound,profile.volume)
let world,modal='',pending,saved=true,last,msgUntil=0,recovering=false
let previousFocus=null,paintNext=true,display=null
let uiState={pbGroup:'全部',pbQuery:''}

function save(){saved=storeSave(profile)}
function lotRoles(s){
  const roles=new Set(['host','trader'])
  if(s?.role)roles.add(s.role)
  for(const st of Object.values(s?.lot?.styles??{})){
    if(st?.role)roles.add(st.role)
  }
  return [...roles]
}
function showContextLostOverlay(visible){
  let el=by('ctx-lost-overlay')
  if(visible){
    if(!el){
      el=document.createElement('div')
      el.id='ctx-lost-overlay'
      el.className='context-lost'
      el.setAttribute('role','alert')
      el.innerHTML='<h2>画面暂时中断</h2><p>图形上下文已丢失，本机进度已自动保存。正在尝试恢复，如长时间未恢复请重新载入。</p><button type="button" class="btn gold" data-do="reload-page">重新载入</button>'
      app.appendChild(el)
    }
    el.hidden=false
  }else if(el){
    el.hidden=true
  }
}
function applyA11y(){
  document.documentElement.dataset.font=profile.fontScale||'normal'
  document.documentElement.dataset.colorblind=profile.colorBlind?'1':'0'
}
function flash(title='',description='',ms=1900){
  message.replaceChildren()
  if(title){const strong=document.createElement('strong');strong.textContent=title;message.append(strong)}
  if(description)message.append(description)
  msgUntil=performance.now()+ms
}
function haptic(ms){
  if(profile.vibration&&navigator.vibrate&&navigator.userActivation?.hasBeenActive)navigator.vibrate(ms)
}
function event(type,value){
  const s=game.s
  if(type==='phase'){
    msgUntil=0;flash()
    if(value==='opening')audio.door()
    if(value==='manifest'||value==='inspect'||value==='auction')ensureActors(lotRoles(s)).catch(()=>{})
    if(value==='inspect')audio.snap()
    if(value==='auction')audio.snap()
    if(value==='hammer'){audio.bang(profile.motion?.5/profile.speed:.04);haptic(26)}
    if(value==='unpack'){audio.reveal(false)}
    if(value==='settled'){
      const row=latest(s)
      if(row?.emotion==='jackpot')audio.coins()
      else if(row?.emotion==='profit'||row?.prudent)audio.scan()
      else if(row?.emotion==='loss')audio.negative()
      else audio.tap()
      if(row?.milestones?.length||row?.unlocks?.length)audio.award()
    }
    world?.sync(s)
  }
  if(type==='clue'){
    audio.paper();haptic(10)
    world?.setFocusClue(value)
    // Auto-advance first tutorial tip after inspecting first clue
    if(s.tutorialStep===0)game.advanceTutorial()
  }
  if(type==='close-clue'){
    world?.setFocusClue(null)
  }
  if(type==='view-side'){
    audio.snap(-.1)
    world.viewSide=value
  }
  if(type==='reinspect'){
    audio.paper()
    world?.sync(s)
  }
  if(type==='bid'){
    audio.bid(value.seat==='you'?'you':'boss',value.jump)
    if(value.seat==='you'){haptic(value.jump?18:11);world?.triggerPlayerBid(value.jump)}
  }
  if(type==='pass'){audio.snap(-.3);haptic(8)}
  if(type==='intermission'){audio.paper();haptic(14)}
  if(type==='breakeven'){audio.coins();flash('回本！','',1600);haptic(22)}
  if(type==='unpack-pile'){audio.tap()}
  render(type==='phase')
  save()
}
function render(top=true){
  const s=game.s
  paintNext=true
  app.dataset.phase=s.phase
  app.classList.toggle('still',!profile.motion)
  if(top)chrome.innerHTML=upper(s,profile)
  hud.innerHTML=layout(s,profile)
  if(s.phase==='settled'){
    const row=latest(s)
    if(row&&(row.milestones?.length||row.unlocks?.length)){
      hud.querySelector('.result-panel')?.insertAdjacentHTML('beforeend',award(row))
    }
  }
  markers.innerHTML=paintMarkers(s,world?.hoveredClueId??null)
  if(s.phase==='inspect'||s.auction?.reInspecting)updateMarkerPositions()
}
function show(kind=''){
  if(!modal&&kind)previousFocus=document.activeElement
  paintNext=true
  if(modal==='import'&&kind!=='import')pending=undefined
  modal=kind
  last=performance.now()
  display?.dispose();display=null
  hud.inert=chrome.inert=canvas.inert=!!kind
  overlay.innerHTML=kind==='roles'?chooseBuyer(pending.role):kind?menu(kind,game,world,pending,saved,uiState):''
  if(!kind){
    if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true})
    previousFocus=null
  }else{
    if(kind==='roles'){
      const id=pending.role
      if(!previews.has(id)){
        ensureActors([id]).then(()=>{
          if(modal!=='roles'||pending?.role!==id)return
          if(!previews.has(id))previews.set(id,castMember(id))
          display?.dispose()
          display=fitting(world,by('role-preview'),previews.get(id))
        }).catch(()=>{})
      }else{
        display=fitting(world,by('role-preview'),previews.get(id))
      }
    }
    if(kind==='share'){
      const holder=by('poster')
      makePoster(game.s,world).then(img=>holder?.replaceChildren(img)).catch(()=>{if(modal==='share')show('text')})
    }
    if(kind==='pricebook'){
      const inp=by('pb-search')
      if(inp){
        inp.addEventListener('input',()=>{
          uiState.pbQuery=inp.value
          const pos=inp.selectionStart
          overlay.innerHTML=menu('pricebook',game,world,pending,saved,uiState)
          const next=by('pb-search')
          next?.focus({preventScroll:true})
          try{next?.setSelectionRange(pos,pos)}catch{}
        })
      }
    }
    if(kind==='target-price'){
      const slider=by('target-slider')
      const valEl=overlay.querySelector('.tp-value')
      const saveBtn=overlay.querySelector('[data-do="target-save"]')
      slider?.addEventListener('input',()=>{
        const v=Number(slider.value)
        if(valEl)valEl.textContent=v.toLocaleString('en-US')+' CP'
        if(saveBtn)saveBtn.textContent='就记 '+v.toLocaleString('en-US')+' CP'
      })
    }
  }
  save()
}
function newTrip(seed,mode='voyage'){
  if(!eligible(profile,seed)){
    const v=VENUES[venueOf(seed)]
    flash('声望不足','达到 '+v.rep+' 声望解锁 '+v.name)
    return
  }
  pending={seed,mode,role:profile.active?.role??DEFAULT_ROLE}
  if(seed===DEMO_CODE){
    show();game.newRun(DEMO_CODE,'voyage',pending.role);return
  }
  if(!profile.active||profile.active.phase==='complete')show('roles')
  else show('confirm')
}
async function share(){
  try{
    await navigator.clipboard.writeText(ledgerText(game.s))
    if(by('copy-status'))by('copy-status').textContent='战报文字已复制。'
  }catch{show('text')}
}
function downloadBackup(){
  const url=URL.createObjectURL(new Blob([exportBackup(profile)],{type:'application/json'}))
  const a=document.createElement('a')
  a.href=url;a.download='CrateBid-'+(profile.active?.seed??'profile')+'.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function previewSave(input){
  const file=input.files[0];if(!file)return;input.value=''
  const hint=by('save-hint')
  if(file.size>BACKUP_LIMIT){hint.textContent='文件过大。';return}
  let backup
  try{backup=readBackup(await file.text())}catch{}
  if(!backup){hint.textContent='无法读取这份存档，已保留本机进度。';return}
  pending={backup};show('import')
}
function loadSave(){
  if(modal!=='import'||!pending?.backup)return
  game.data=profile=pending.backup
  show()
  audio.setEnabled(profile.sound);audio.setVolume(profile.volume)
  world.motion=profile.motion;world.setQuality(profile.quality)
  applyA11y()
  if(!game.resume())game.home()
  world.tick(0,game.s)
  flash('已导入存档','',2200)
}
function doAction(action){
  if(recovering)return
  audio.unlock()
  if(action!=='sound')audio.click()
  const s=game.s
  switch(action){
    case 'demo':newTrip(DEMO_CODE);break
    case 'continue':game.resume();break
    case 'home':show();game.home();break
    case 'career':newTrip(newCode('warehouse',profile.recent));break
    case 'open':game.open();break
    case 'skip-scene':game.nextScene();break
    case 'lean-left':case 'lean-right':game.setViewSide(action==='lean-left'?-1:1);break
    case 'toggle-assist':game.toggleAssistHints();break
    case 'notes':show('notes');break
    case 'reinspect':game.enterReinspect();break
    case 'exit-reinspect':game.exitReinspect();break
    case 'torch':{
      world.torchOn=!world.torchOn
      if(world.torchOn)game.recordAction('usedTorch')
      const b=hud.querySelector('[data-do="torch"]')
      b?.setAttribute('aria-pressed',String(world.torchOn))
      break
    }
    case 'dismiss-tut':game.advanceTutorial();render(false);break
    case 'close-clue':game.closeClue();break
    case 'pricebook':game.recordAction('openedPricebook');show('pricebook');break
    case 'target-price':show('target-price');break
    case 'target-clear':game.setTargetPrice(null);show();break
    case 'target-save':{
      const slider=by('target-slider')
      game.setTargetPrice(slider?Number(slider.value):null)
      show();break
    }
    case 'close-modal':case 'resume':show();break
    case 'auction':
      if(s.tutorialStep===1)game.advanceTutorial()
      game.beginAuction()
      break
    case 'bid':game.bid(minValidBid(s));break
    case 'jump':game.bid(minValidBid(s)+s.lot.step);break
    case 'bid-custom':{
      const val=Number(by('custom-bid')?.value)
      if(!game.bid(Math.round(val)))flash('出价无效','须 ≥ '+minValidBid(s)+' CP 且不超过当前积分')
      break
    }
    case 'pass':
      if(s.tutorialStep===2)game.advanceTutorial()
      game.pass()
      break
    case 'continue-round':game.continueAuction();break
    case 'fast-forward':game.fastForwardAuction();break
    case 'unpack-next':game.revealNextPile();break
    case 'unpack-all':game.revealAllPiles();break
    case 'next':game.next();break
    case 'retry':newTrip(s.seed,s.mode);break
    case 'random':newTrip(newCode(s.venue||'warehouse',profile.recent));break
    case 'pause':case 'how':case 'book':case 'timeline':case 'venues':case 'preferences':case 'start-menu':case 'share':case 'age-rating':case 'privacy':show(action);break
    case 'confirm-new':show('roles');break
    case 'role-start':show();game.newRun(pending.seed,pending.mode,pending.role);break
    case 'seed':{
      const code=by('seed')?.value.trim().toUpperCase()
      if(!validCode(code)){if(by('invalid'))by('invalid').textContent='请输入 4 至 16 位字母或数字。';break}
      newTrip(code);break
    }
    case 'sound':
      profile.sound=!profile.sound;audio.setEnabled(profile.sound)
      chrome.innerHTML=upper(game.s,profile)
      if(modal==='preferences')show('preferences')
      save();break
    case 'vibration':profile.vibration=!profile.vibration;haptic(14);show('preferences');break
    case 'speed':profile.speed=profile.speed===1?2:1;show('preferences');break
    case 'motion':profile.motion=!profile.motion;world.motion=profile.motion;render();show(modal);break
    case 'colorblind':profile.colorBlind=!profile.colorBlind;applyA11y();save();show(modal);break
    case 'font-normal':profile.fontScale='normal';applyA11y();save();show(modal);break
    case 'font-large':profile.fontScale='large';applyA11y();save();show(modal);break
    case 'reload-page':window.location.reload();break
    case 'tap-login':{
      requestTapLogin().then(res=>{
        const el=by('tap-login-status')
        if(el)el.textContent=tapStatusText()
        flash('TapTap 账号状态',res.message,3200)
      })
      break
    }
    case 'export-save':downloadBackup();if(by('save-hint'))by('save-hint').textContent='已下载 JSON 备份。';break
    case 'import-save':by('backup-file')?.click();break
    case 'load-save':loadSave();break
    case 'copy':share();break
    case 'download':{
      const img=by('poster')?.querySelector('img')
      if(!img)break
      const a=document.createElement('a');a.href=img.src;a.download='CrateBid-'+s.seed+'.png';a.click()
      break
    }
    default:
      if(action.startsWith('clue-')){game.inspectClue(action.slice(5));break}
      if(action.startsWith('pb-group-')){uiState.pbGroup=action.slice(9);show('pricebook');break}
      if(modal==='roles'&&action.startsWith('role-')&&isRole(action.slice(5))){pending.role=action.slice(5);show('roles');break}
      if(action.startsWith('site-')){newTrip(newCode(action.slice(5),profile.recent));break}
      if(action.startsWith('item-')||action.startsWith('review-')){show(action);break}
      if(action.startsWith('quality-')){profile.quality=action.slice(8);world.setQuality(profile.quality);show('preferences');break}
  }
}

let drag=null,lastHoverId=null
function input(){
  document.addEventListener('change',e=>{if(e.target.id==='backup-file')previewSave(e.target)})
  document.addEventListener('input',e=>{
    if(e.target.id==='volume'){profile.volume=e.target.valueAsNumber/100;audio.setVolume(profile.volume);save()}
  })
  document.addEventListener('click',e=>{
    const btn=e.target.closest('[data-do]')
    if(!btn||btn.disabled||(modal&&!overlay.contains(btn)))return
    doAction(btn.dataset.do)
  })
  canvas.addEventListener('pointerdown',e=>{
    if(modal||e.button!==0||!e.isPrimary)return
    audio.unlock()
    drag={x:e.clientX,y:e.clientY,px:e.clientX,moved:0,id:e.pointerId}
  })
  canvas.addEventListener('pointermove',e=>{
    if(modal||!e.isPrimary)return
    const s=game.s
    const canExplore=s.phase==='inspect'||(s.phase==='auction'&&Boolean(s.auction?.reInspecting))
    if(canExplore){
      world.move(e.clientX,e.clientY)
      const h=world.updateHover(e.clientX,e.clientY,s.viewSide??0,s.auction?.revealedPacks??0)
      if(h!==lastHoverId){
        lastHoverId=h
        markers.innerHTML=paintMarkers(s,h)
        updateMarkerPositions()
      }
    }
    if(drag){
      drag.moved+=Math.abs(e.clientX-drag.px)
      if(s.phase==='unpack'||s.phase==='settled'){
        world.rotation+=(e.clientX-drag.px)*0.012
      }
      drag.px=e.clientX
    }
  })
  const endDrag=e=>{
    if(drag&&drag.moved<10&&!modal){
      const s=game.s
      const canExplore=s.phase==='inspect'||(s.phase==='auction'&&Boolean(s.auction?.reInspecting))
      if(canExplore){
        const hit=world.pickClueAt(e.clientX,e.clientY,s.viewSide??0,s.auction?.revealedPacks??0)
        if(hit)game.inspectClue(hit)
        else if(world.pickNonClueSurface(e.clientX,e.clientY)){
          audio.snap(-.4)
          flash('这处封着','暂时看不出别的，换个物件或左右侧身看看。',1500)
        }
      }
    }
    drag=null
  }
  canvas.addEventListener('pointerup',endDrag)
  canvas.addEventListener('pointercancel',()=>{drag=null})
  window.addEventListener('keydown',e=>{
    if(recovering||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.key==='Escape'){
      e.preventDefault()
      if(modal)show()
      else if(game.s.activeClueId)game.closeClue()
      else if(game.s.auction?.reInspecting)game.exitReinspect()
      else show(game.s.phase==='title'?'preferences':'pause')
      return
    }
    if(modal||e.target.matches('input,textarea'))return
    const s=game.s
    if((s.phase==='inspect'||s.auction?.reInspecting)&&(e.code==='KeyA'||e.code==='KeyD'))doAction(e.code==='KeyA'?'lean-left':'lean-right')
    if(e.code==='KeyP')doAction('pricebook')
  })
  window.addEventListener('resize',()=>{if(!recovering){world?.resize();paintNext=true}})
  window.addEventListener('pagehide',save)
}
function updateMarkerPositions(){
  const s=game.s
  const canExplore=s.phase==='inspect'||(s.phase==='auction'&&Boolean(s.auction?.reInspecting))
  if(canExplore){
    const placed=[]
    for(const el of markers.children){
      const id=el.dataset.clueId
      const a=world.clueAnchors.find(x=>x.id===id)
      if(!a)continue
      const p=world.project(a.point)
      let px=clamp(p.x,38,world.w-38)
      let py=clamp(p.y,118,world.h-185)
      // Gentle 2D anti-overlap nudge so assist markers never cover each other on mobile or desktop
      for(const prev of placed){
        if(Math.abs(px-prev.x)<74&&Math.abs(py-prev.y)<30){
          py=clamp(prev.y+34,118,world.h-185)
        }
      }
      placed.push({x:px,y:py})
      el.style.left=px+'px'
      el.style.top=py+'px'
    }
    for(const btn of hud.querySelectorAll('.step-aside button')){
      const chosen=(s.viewSide??0)===(btn.dataset.do==='lean-left'?-1:1)
      btn.setAttribute('aria-pressed',String(chosen))
    }
  }
  if((s.phase==='auction'||s.phase==='hammer')&&!s.auction?.reInspecting&&s.auction?.stage!=='intermission'){
    for(const el of hud.querySelectorAll('[data-rival]')){
      const pt=world.anchors[el.dataset.rival]
      if(!pt)continue
      const p=world.project(pt)
      el.style.left=clamp(p.x,world.w*0.14,world.w*0.86)+'px'
      el.style.top=clamp(p.y,world.h*0.42,world.h*0.64)+'px'
    }
  }
}
function frame(now){
  if(recovering){last=now;requestAnimationFrame(frame);return}
  const elapsed=(now-last)/1000
  const dt=clamp(elapsed,0,world.budget.level===2?.22:.1)
  last=now
  if(msgUntil&&now>msgUntil){message.replaceChildren();msgUntil=0}
  audio.ambient(dt,game.s.phase,!!modal)
  if(!modal&&!document.hidden){
    const s=game.s
    const speed=profile.motion?profile.speed:3
    const animDt=['opening','hammer'].includes(s.phase)?dt*speed:dt
    world.tick(animDt,s)
    // P2: Show revealed object cleanly first, then roll the price smoothly to final sale value
    if(s.phase==='unpack'){
      const priceEl=by('unpack-price')
      if(priceEl){
        const targetVal=Number(priceEl.dataset.target)||0
        const anim=world.unpackAnim??1
        if(profile.motion&&anim<0.55){
          priceEl.textContent='—'
          priceEl.classList.add('rolling')
        }else if(profile.motion&&anim<0.98){
          const k=(anim-0.55)/0.43
          priceEl.textContent=Math.round(targetVal*k).toLocaleString('en-US')+' CP'
          priceEl.classList.add('rolling')
        }else{
          priceEl.textContent=targetVal.toLocaleString('en-US')+' CP'
          priceEl.classList.remove('rolling')
        }
      }
    }
    updateMarkerPositions()
    game.tick(s.phase==='auction'?dt*speed:animDt)
  }
  paintNext=false
  requestAnimationFrame(frame)
}
async function start(){
  try{
    await loadCast(['host','trader'])
    await ensureActors(lotRoles(game.s)).catch(()=>{})
    applyA11y()
    initTapBridge({
      onHide:()=>{save();audio.setEnabled(false)},
      onShow:()=>{audio.setEnabled(profile.sound);applyCapsuleSafeArea();world?.resize()},
      onNetworkChange:online=>{if(!online)flash('网络已断开','本机进度已保存，可继续离线游玩。',2600)}
    })
    world=new Stage(canvas,profile.quality)
    world.motion=profile.motion
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault()
      recovering=true
      save()
      showContextLostOverlay(true)
    })
    canvas.addEventListener('webglcontextrestored',()=>{
      try{world.recover(game.s)}catch{}
      recovering=false
      showContextLostOverlay(false)
      render()
    })
    if(__DEV__)Object.assign(window,{game,world,doAction,show,modelBudget})
    render();input()
    world.tick(0,game.s)
    updateMarkerPositions()
    requestAnimationFrame(()=>{
      boot.classList.add('hidden')
      last=performance.now()
      requestAnimationFrame(frame)
    })
  }catch(e){
    console.error(e)
    boot.querySelector('small').textContent='无法启动 3D 画面，请使用支持 WebGL 2 的浏览器。'
  }
}
requestAnimationFrame(start)
