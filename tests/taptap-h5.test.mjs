import test from 'node:test'
import assert from 'node:assert/strict'
import {isTapHost,tapStatusText,applyCapsuleSafeArea,requestTapLogin} from '../src/platform/taptap.js'
import {actorFile} from '../src/models/cast.js'

test('actorFile maps trader to dealer.glb and preserves other role filenames',()=>{
  assert.equal(actorFile('trader'),'dealer.glb')
  assert.equal(actorFile('host'),'host.glb')
  assert.equal(actorFile('mechanic'),'mechanic.glb')
  assert.equal(actorFile('photographer'),'photographer.glb')
})

test('taptap bridge falls back honestly outside TapTap host',async()=>{
  assert.equal(isTapHost(),false)
  assert.ok(tapStatusText().includes('浏览器本地'))
  assert.deepEqual(applyCapsuleSafeArea(),{top:0,right:0})
  const res=await requestTapLogin()
  assert.equal(res.ok,false)
  assert.equal(res.reason,'browser')
  assert.ok(res.message.includes('未连接 TapTap 宿主'))
})

test('taptap capsule safe-area and login temp-code behave honestly with simulated window.tap',async()=>{
  const props=new Map()
  const prevWin=globalThis.window
  const prevDoc=globalThis.document
  globalThis.document={
    documentElement:{
      clientWidth:390,
      style:{setProperty:(k,v)=>props.set(k,v)}
    }
  }
  globalThis.window={
    innerWidth:390,
    tap:{
      getMenuButtonBoundingClientRect:()=>({left:286,right:378,top:12,bottom:44,width:92,height:32}),
      login:({success})=>success({code:'TMP_TEST_CODE'})
    }
  }
  try{
    assert.equal(isTapHost(),true)
    const portrait=applyCapsuleSafeArea()
    assert.equal(portrait.top,50)
    assert.equal(portrait.right,0)
    assert.equal(props.get('--tap-capsule-top'),'50px')

    globalThis.window.innerWidth=844
    const landscape=applyCapsuleSafeArea()
    assert.equal(landscape.top,0)
    assert.equal(landscape.right,844-286+10)
    assert.equal(props.get('--tap-capsule-right'),`${844-286+10}px`)

    const res=await requestTapLogin()
    assert.equal(res.ok,true)
    assert.equal(res.reason,'temp_code')
    assert.equal(res.code,'TMP_TEST_CODE')
    assert.ok(res.message.includes('code2Session'))
    assert.ok(tapStatusText().includes('code2Session'))
  }finally{
    globalThis.window=prevWin
    globalThis.document=prevDoc
  }
})
