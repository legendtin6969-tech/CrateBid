import test from 'node:test'
import assert from 'node:assert/strict'
import {buildBenchmarkLot} from '../src/content/benchmarks.js'
import {validateLot,publicLotView,appraise} from '../src/game/appraise.js'
import {Game,profile,DEMO_CODE} from '../src/game/rules.js'

test('Benchmark A exact contents, total $128, and 5 Clue Laws',()=>{
  const a=buildBenchmarkLot('A')
  assert.equal(a.id,'214-1')
  assert.equal(a.haulFee,40)
  assert.equal(a.reserve,50)
  assert.equal(a.step,25)
  assert.equal(a.totalSale,128)
  assert.equal(validateLot(a).ok,true)
  // With water stain fact vs without
  const pub=publicLotView(a,0)
  const withDecoy=appraise(pub,['A_C3'],{forceDecoyFall:true})
  const withCounter=appraise(pub,['A_C3','A_C4'],{forceDecoyFall:true})
  assert.ok(withCounter.expectedGross<withDecoy.expectedGross,'Water stain should lower vinyl estimate')
})

test('Benchmark B exact contents, total $815, and 5 Clue Laws',()=>{
  const b=buildBenchmarkLot('B')
  assert.equal(b.id,'377-2')
  assert.equal(b.haulFee,80)
  assert.equal(b.reserve,150)
  assert.equal(b.step,50)
  assert.equal(b.totalSale,815)
  assert.equal(validateLot(b).ok,true)
  const pub=publicLotView(b,2)
  const fooled=appraise(pub,['B_C1'],{forceDecoyFall:true})
  const debunked=appraise(pub,['B_C1','B_R1_F'],{forceDecoyFall:true})
  assert.ok(debunked.expectedGross<fooled.expectedGross,'38kg weigh slip must debunk motorcycle decoy')
})

test('Benchmark C exact contents, total $3,630, and 5 Clue Laws',()=>{
  const c=buildBenchmarkLot('C')
  assert.equal(c.id,'508-3')
  assert.equal(c.haulFee,150)
  assert.equal(c.reserve,400)
  assert.equal(c.step,100)
  assert.equal(c.totalSale,3630)
  assert.equal(validateLot(c).ok,true)
  const pub=publicLotView(c,2)
  const full=appraise(pub,pub.visibleClues.map(x=>x.id),{decoyResist:1})
  assert.ok(full.expectedGross>=2900,'Full evidence should recognize real camera inside aluminum case')
})

test('DEMO01 sequentially deals Bench A -> B -> C and completes cleanly',()=>{
  const g=new Game(profile())
  g.newRun(DEMO_CODE)
  const ids=[]
  for(let i=0;i<3;i++){
    ids.push(g.s.lot.id)
    g.open();g.startInspect();g.beginAuction()
    while(g.s.phase==='auction'){
      if(g.s.auction.stage==='intermission')g.continueAuction()
      else if(g.s.auction.seats[g.s.auction.turnIndex]==='you')g.pass()
      else g.stepRivalTurn()
    }
    g.startUnpack();g.revealAllPiles()
    assert.equal(g.s.phase,'settled')
    g.next()
  }
  assert.deepEqual(ids,['214-1','377-2','508-3'])
  assert.equal(g.s.phase,'complete')
})
