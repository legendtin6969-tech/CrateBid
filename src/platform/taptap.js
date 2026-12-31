// TapTap H5 mini-game host bridge with honest browser fallback.
// Never fabricates authenticated OpenID, real-name pass, or anti-addiction results.
let state={
  mode:'browser',
  loggedIn:false,
  tempCode:null,
  lastMessage:'当前为浏览器本地运行，未连接 TapTap 宿主；本地存档正常可用。'
}
let initialized=false

export function isTapHost(){
  return typeof window!=='undefined'&&Boolean(window.tap)
}

export function tapStatusText(){
  if(!isTapHost())return '浏览器本地模式（存档仅存本机）'
  if(state.tempCode)return '已获临时 code（待后端 code2Session 校验）'
  return 'TapTap 宿主已检测（未登录）'
}

export function applyCapsuleSafeArea(){
  if(typeof window==='undefined'||typeof document==='undefined')return {top:0,right:0}
  const root=document.documentElement
  const fn=window.tap?.getMenuButtonBoundingClientRect
  if(typeof fn!=='function'){
    root.style.setProperty('--tap-capsule-top','0px')
    root.style.setProperty('--tap-capsule-right','0px')
    return {top:0,right:0}
  }
  try{
    const rect=fn()
    if(!rect||typeof rect.left!=='number'||typeof rect.bottom!=='number'){
      root.style.setProperty('--tap-capsule-top','0px')
      root.style.setProperty('--tap-capsule-right','0px')
      return {top:0,right:0}
    }
    const w=window.innerWidth||document.documentElement.clientWidth||390
    if(w>=520){
      const right=Math.max(0,Math.round(w-rect.left+10))
      root.style.setProperty('--tap-capsule-right',right+'px')
      root.style.setProperty('--tap-capsule-top','0px')
      return {top:0,right}
    }else{
      const top=Math.max(0,Math.round(rect.bottom+6))
      root.style.setProperty('--tap-capsule-right','0px')
      root.style.setProperty('--tap-capsule-top',top+'px')
      return {top,right:0}
    }
  }catch{
    root.style.setProperty('--tap-capsule-top','0px')
    root.style.setProperty('--tap-capsule-right','0px')
    return {top:0,right:0}
  }
}

export function initTapBridge({onHide,onShow,onNetworkChange}={}){
  if(typeof window==='undefined'||initialized)return state
  initialized=true
  state.mode=isTapHost()?'taptap':'browser'
  applyCapsuleSafeArea()

  const handleHide=()=>{try{onHide?.()}catch{}}
  const handleShow=()=>{applyCapsuleSafeArea();try{onShow?.()}catch{}}
  const handleResize=()=>applyCapsuleSafeArea()

  window.addEventListener('resize',handleResize)
  window.addEventListener('pagehide',handleHide)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)handleHide()
    else handleShow()
  })
  window.addEventListener('offline',()=>{try{onNetworkChange?.(false)}catch{}})
  window.addEventListener('online',()=>{try{onNetworkChange?.(true)}catch{}})

  if(window.tap){
    try{window.tap.onHide?.(handleHide)}catch{}
    try{window.tap.onShow?.(handleShow)}catch{}
    try{
      window.tap.onNetworkStatusChange?.(res=>{
        const online=res?.isConnected!==false
        try{onNetworkChange?.(online)}catch{}
      })
    }catch{}
  }
  return state
}

export function requestTapLogin(){
  if(!isTapHost()||typeof window.tap?.login!=='function'){
    state.lastMessage='当前为浏览器本地运行，未连接 TapTap 宿主；本地存档正常可用。'
    return Promise.resolve({ok:false,reason:'browser',message:state.lastMessage})
  }
  return new Promise(resolve=>{
    let settled=false
    const finish=res=>{
      if(settled)return
      settled=true
      state.lastMessage=res.message
      resolve(res)
    }
    try{
      const maybePromise=window.tap.login({
        success:res=>{
          const code=res?.code||''
          state.tempCode=code||null
          state.loggedIn=false
          finish({
            ok:true,
            reason:'temp_code',
            code,
            message:code
              ?'已取得 TapTap 临时登录 code；正式 OpenID 与实名认证需开发者后端 code2Session 校验（当前本地存档照常可用）。'
              :'宿主返回成功但未携带 code，请稍后重试或继续使用本地存档。'
          })
        },
        fail:err=>{
          const msg=err?.errMsg||err?.message||'已取消或登录失败'
          state.tempCode=null
          finish({
            ok:false,
            reason:/cancel/i.test(msg)?'cancel':'error',
            message:`未完成 TapTap 登录（${msg}），本机进度不受影响。`
          })
        }
      })
      if(maybePromise&&typeof maybePromise.then==='function'){
        maybePromise.then(res=>{
          if(res?.code){
            state.tempCode=res.code
            finish({
              ok:true,
              reason:'temp_code',
              code:res.code,
              message:'已取得 TapTap 临时登录 code；正式 OpenID 与实名认证需开发者后端 code2Session 校验（当前本地存档照常可用）。'
            })
          }
        }).catch(err=>{
          const msg=err?.errMsg||err?.message||'已取消或登录失败'
          finish({
            ok:false,
            reason:/cancel/i.test(msg)?'cancel':'error',
            message:`未完成 TapTap 登录（${msg}），本机进度不受影响。`
          })
        })
      }
    }catch(e){
      finish({ok:false,reason:'error',message:`调用 TapTap 登录失败（${e?.message||'未知异常'}），本地存档照常可用。`})
    }
  })
}
