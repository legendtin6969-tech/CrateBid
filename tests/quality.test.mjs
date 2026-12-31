import test from 'node:test'
import assert from 'node:assert/strict'
import {FrameBudget,softwareGL} from '../src/world/quality.js'

test('auto ignores isolated stalls, pauses and ordinary 30 fps rendering',()=>{
  const q=new FrameBudget()
  for(let i=0;i<600;i++)assert.equal(q.sample(i%30===0?1:1/30),false)
  for(const n of [0,-1,NaN,Infinity,1800])assert.equal(q.sample(n),false)
  assert.ok(q.config.film)
})
test('persistent slow frames shed post-processing, then shadows, without oscillation',()=>{
  const q=new FrameBudget()
  for(let i=0;i<15;i++)assert.equal(q.sample(.08),false)
  assert.ok(q.sample(.08))
  assert.equal(q.level,1)
  assert.equal(q.config.shadow,1024)
  for(let i=0;i<200;i++)assert.equal(q.sample(1/60),false)
  for(let i=0;i<30;i++)q.sample(.12)
  assert.equal(q.config.shadow,0)
  assert.ok(q.config.pixels<300000)
  q.choose('auto')
  assert.equal(q.level,0)
})
test('manual settings, absent extension and known software rasterizers',()=>{
  const gl={getExtension:()=>({UNMASKED_RENDERER_WEBGL:3}),getParameter:()=> 'ANGLE SwiftShader Device'}
  assert.ok(softwareGL(gl))
  assert.equal(softwareGL({getExtension:()=>null}),false)
  assert.equal(softwareGL({...gl,getParameter(){throw Error('unavailable')}}),false)
  assert.equal(softwareGL({...gl,getParameter:()=> 'Apple Metal'}),false)
  const q=new FrameBudget('auto',softwareGL(gl))
  assert.equal(q.level,2)
  q.choose('high')
  assert.equal(q.level,0)
  assert.equal(q.config.pixels,4800000)
  for(let i=0;i<60;i++)assert.equal(q.sample(.3),false)
  const normal=new FrameBudget('low')
  assert.equal(normal.level,1)
  for(let i=0;i<60;i++)assert.equal(normal.sample(.3),false)
})
