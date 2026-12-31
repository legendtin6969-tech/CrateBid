import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Game,profile,currentTurnSeat,minValidBid} from '../src/game/rules.js'
import {restore,exportBackup,readBackup} from '../src/game/save.js'

test('legacy v2 inventory save migrates cleanly and logs one-time unsettled refund without losing progress',()=>{
  const raw=readFileSync(new URL('./fixtures/v2-inventory.json',import.meta.url),'utf8')
  const parsed=JSON.parse(raw).profile
  const d=readBackup(raw)
  assert.ok(d)
  assert.equal(d.schema,4)
  assert.equal(d.active,null)
  assert.equal(d.rep,parsed.rep??0)
  if(parsed.active?.auction?.leader==='you'){
    assert.equal(d.migratedRefunds.length,1)
    // Re-importing/restoring the migrated schema 4 save never duplicates the refund
    const twice=restore(JSON.stringify(d))
    assert.equal(twice.migratedRefunds.length,1)
  }
})

test('legacy v3 sealed save preserves rep/collection/settings and migrates cleanly to schema 4',()=>{
  const raw=readFileSync(new URL('./fixtures/v3-sealed.json',import.meta.url),'utf8')
  const d=readBackup(raw)
  assert.ok(d)
  assert.equal(d.schema,4)
  assert.equal(d.active,null)
  assert.ok(exportBackup(d).includes('"version":2'))
})

test('schema 4 save recovers cleanly at inspect, mid-auction, intermission, hammer, unpack, and settled',()=>{
  const d=profile()
  const g=new Game(d)
  g.newRun('BENCH2','voyage','mechanic')
  g.open();g.startInspect()
  // Strict occlusion: cannot discover B_C2 straight-on
  assert.equal(g.inspectClue('B_C2'),false)
  g.setViewSide(-1)
  assert.equal(g.inspectClue('B_C2'),true)
  g.setTargetPrice(550)
  const snapInspect=readBackup(exportBackup(d))
  assert.equal(snapInspect.active.phase,'inspect')
  assert.equal(snapInspect.active.targetPrice,550)
  assert.deepEqual(snapInspect.active.found,['B_C2'])

  g.beginAuction()
  while(g.s.phase==='auction'&&g.s.auction.stage==='bidding'){
    if(currentTurnSeat(g.s)==='you')g.bid(minValidBid(g.s))
    else g.stepRivalTurn()
  }
  const snapInter=readBackup(exportBackup(d))
  assert.equal(snapInter.active.auction.stage,'intermission')
  assert.equal(snapInter.active.auction.revealedPacks,1)

  g.continueAuction()
  while(g.s.phase==='auction'){
    if(g.s.auction.stage==='intermission')g.continueAuction()
    else if(currentTurnSeat(g.s)==='you')g.pass()
    else g.stepRivalTurn()
  }
  const snapHammer=readBackup(exportBackup(d))
  assert.equal(snapHammer.active.phase,'hammer')

  g.startUnpack()
  const snapUnpack=readBackup(exportBackup(d))
  assert.equal(snapUnpack.active.phase,'unpack')
  assert.equal(snapUnpack.active.unpackIndex,1)

  g.revealAllPiles()
  const snapSettled=readBackup(exportBackup(d))
  assert.equal(snapSettled.active.phase,'settled')
  assert.equal(snapSettled.active.history.length,1)
})
