// Compare the same notebook while withholding just one witness at a time.
// This script is intentionally outside src and the release bundle.
import assert from 'node:assert/strict'
import {writeFile,mkdir} from 'node:fs/promises'
import {dirname} from 'node:path'
import {VENUE_KEYS} from '../src/game/catalog.js'
import {ROLES} from '../src/game/roles.js'
import {CARGO_REVISION,evidence} from '../src/game/cargo.js'
import {POLICIES,readNotebook,schedule,simulateRole} from './role-balance.mjs'

const cohortSize=Number(process.env.N??600)
assert.ok(Number.isSafeInteger(cohortSize)&&cohortSize>0&&cohortSize<=10000)
const tests=['complete','noEdge','noTransfer','noStamp','noSight','noSlip']
const roles=Object.keys(ROLES)
const round=n=>Math.round(n*100)/100
const average=(rows,fn,mul=1)=>rows.length?round(mul*rows.reduce((v,r)=>v+Number(fn(r)),0)/rows.length):null
function evaluate(lot){
  const field=lot.clueList.map((_,i)=>i)
  const all=['waybill','transfer']
  const read=(seen,docs)=>readNotebook(evidence(lot,seen,docs))
  const opinions={
    complete:read(field,all),noEdge:read(field.filter(i=>i!==0),all),noTransfer:read(field,['waybill']),
    noStamp:read(field.filter(i=>i!==3),all),noSight:read([],all),noSlip:read(field,[])
  }
  const report={}
  for(const k of tests){
    const o=opinions[k]
    report[k]={kind:o.kind===lot.kind,auth:o.authentic===lot.authentic,intact:o.intact===(lot.grade%2===1),
      diff:o.approximateNet-lot.net}
  }
  const {shared,wax,screened,impact,refit,copy}=lot.risk
  const genuine=lot.authentic,damaged=lot.grade%2===0
  assert.ok(!copy||!genuine)
  assert.ok(lot.clueList[1].explain.includes('挪用')===copy)
  if(refit)assert.equal(lot.documents.transfer.explain.includes('早于旧照'),damaged)
  if(screened)assert.equal(lot.documents.transfer.text.includes('冲击签变红'),impact)
  return {report,shared,wax,screened,impact,refit,copy,genuine,damaged,tier:lot.tier,net:lot.net}
}
function accuracy(rows){
  const result={samples:rows.length}
  for(const k of tests){
    const field=name=>r=>r.report[k][name]
    result[k]={kindPct:average(rows,field('kind'),100),authPct:average(rows,field('auth'),100),
      intactPct:average(rows,field('intact'),100),signedError:average(rows,field('diff')),
      meanAbsoluteError:average(rows,r=>Math.abs(r.report[k].diff))}
  }
  return result
}
function segment(rows){
  const records={all:accuracy(rows)}
  for(const risk of ['shared','wax','screened','refit','copy']){
    records[risk]=accuracy(rows.filter(r=>r[risk]))
    records['without_'+risk]=accuracy(rows.filter(r=>!r[risk]))
  }
  const watched=rows.filter(r=>r.screened)
  records.shocks=Object.fromEntries([true,false].map(bool=>{
    const observed=watched.filter(r=>r.impact===bool)
    return [bool?'red':'clear',{samples:observed.length,damaged:observed.filter(r=>r.damaged).length,
      damagedPct:average(observed,r=>r.damaged,100)}]
  }))
  const signed=rows.filter(r=>r.genuine&&r.damaged&&r.refit)
  records.datedGenuineDamaged=signed.length
  return records
}
const all=[],summaries=[],profits=Object.fromEntries(Object.keys(POLICIES).map(k=>[k,[]]))
for(const venue of VENUE_KEYS){
  const from=[]
  for(const [i,seed] of schedule(venue,cohortSize).entries()){
    const role=roles[i%roles.length]
    const reference=simulateRole(seed,role,'careful',undefined,lot=>from.push(evaluate(lot)))
    for(const policy of Object.keys(profits)){
      const run=policy==='careful'?reference:simulateRole(seed,role,policy)
      assert.deepEqual(run.outcomes.map(r=>[r.fingerprint,r.net,r.tier]),reference.outcomes.map(r=>[r.fingerprint,r.net,r.tier]))
      profits[policy].push(...run.outcomes)
    }
  }
  summaries.push({venue,...segment(from)})
  all.push(...from)
}
const stats=segment(all)
const nonRare=Object.fromEntries(Object.entries(profits).map(([name,rows])=>{
  const group=rows.filter(r=>r.tier!==3)
  return [name,{count:group.length,meanProfit:average(group,r=>r.profit),
    boughtPct:average(group,r=>r.bought,100),lossOnWinPct:average(group.filter(r=>r.bought),r=>r.profit<0,100)}]
}))
const result={cargoVersion:CARGO_REVISION,cohortSize,method:'同一个已记录货柜的公开笔记去掉指定证据。无斜光的市场仍保留在全样本，条件组彼此可重叠。非特藏统计只从结算样本中剔除特藏行，当场其余资金轨迹保持实际运行结果。',stats,summaries,nonRare}
const out=process.env.REPORT??'docs/balance/evidence.json'
await mkdir(dirname(out),{recursive:true})
await writeFile(out,JSON.stringify(result,null,2)+'\n')
console.table(nonRare)
console.log('conditional cohorts',stats.shared.samples,stats.wax.samples,stats.screened.samples,'genuine repairs still damaged',stats.datedGenuineDamaged)
