// Ten repeatable authored exercises. This is a scripted regression, separate
// from the player's continuous run in docs/play/field-ten.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {FILES} from '../src/game/cargo.js'
import {session,browserForTest,engine,summary,json,sha} from './playthrough.mjs'
const exercises=[
  ['mechanic',210,0,'外箱年份早，签号不符，警惕旧箱抬价。'],
  ['mechanic',690,550,'重物带皮带，扣修整和仓费后试收。'],
  ['trader',1380,1650,'换封记录能接上，细胎配工具，追加一次。'],
  ['trader',600,620,'去皮不足整车，按维修件核价。'],
  ['mechanic',1540,1500,'胎纹、双焰凹印吻合，但有渗油，预留修理。'],
  ['mechanic',780,1000,'先信厂牌，试一次忽略表座拼缝的风险。'],
  ['trader',2600,2600,'内盒和留样记录能对应，设备要修。'],
  ['trader',1000,0,'同号但转印有错位，按展陈复制品考虑。'],
  ['mechanic',6400,8000,'维修晚于旧照，七点刻纹和双联记录相符。'],
  ['mechanic',830,0,'修单早于旧照，不能证明已经修好。']
]
const dir=resolve(process.env.PLAY_OUT??'docs/play/cases-'+engine)
const report={engine,sha256:await sha(),touch:true,fixture:'authored',results:[],errors:[]}
const browser=await browserForTest()
let h
try{
  for(const [n,code] of Object.keys(FILES).entries()){
    if(process.env.CASE&&process.env.CASE!==code)continue
    const [role,estimate,limit,reason]=exercises[n]
    h=await session(browser,dir)
    const {p,l,snap,tap}=h
    await h.load();await h.start(code,role)
    await snap(code+'-manifest',310)
    await h.open()
    await snap(code+'-outside',170)
    const partial=n===5
    const scan=await h.inspect({seen:partial?[0,1]:[1,0,2],docs:partial?1:2,slant:!partial})
    const pairs=partial?[[1,'waybill']]:[[1,'waybill'],[1,'transfer'],...(n>3?[[1,3]]:[])]
    await h.note({reason,estimate,pairs})
    await snap(code+'-notes',250)
    let captured=false
    const auction=await h.compete(limit,{onBid:async a=>{
      if(!captured&&a.say){captured=true;await snap(code+'-talk')}
    }})
    const {row,items}=await h.unpack({showcase:async i=>{await snap(code+'-item-'+i,330)}})
    const result={...summary(row),role,limit,scan,auction,items}
    assert.equal(row.kind,FILES[code].kind);assert.equal(row.grade,FILES[code].grade)
    assert.equal(row.links.length,pairs.length)
    assert.equal(row.found.length,partial?2:n<4?3:4)
    assert.equal(row.estimate,estimate);assert.equal(row.note,reason)
    assert.equal(row.rep,0)
    assert.equal((await h.profile()).credited.length,0)
    await snap(code+'-settled',810)
    await tap('review-0')
    await h.wait(340)
    assert.ok((await l('#overlay').innerText()).includes(row.note))
    await snap(code+'-review')
    await h.press(l('.recap summary').nth(1))
    await snap(code+'-traces',320)
    await h.press(l('.recap summary').nth(3))
    await snap(code+'-thinking',300)
    await tap('resume');await tap('next');await h.until('complete')
    assert.deepEqual(h.external,[])
    report.results.push(result)
    await h.finish();h=null
    console.log(code,row.kind,row.winner,row.price,row.margin,scan.elapsedMs,'ms',items.length,'goods')
    await json(resolve(dir,'exercises.json'),report)
  }
  if(!process.env.CASE){
    assert.equal(report.results.length,10)
    for(const condition of [r=>r.profit<0,r=>r.profit>0&&r.profit<100,r=>r.profit>500,r=>r.price>0&&r.winner!=='you',
      r=>r.winner==='you'&&r.goods.some(i=>i.star),r=>r.goods.slice(1).some(i=>i.star),r=>r.rivals.some(v=>v.intent==='bluff')]){
      assert.ok(report.results.some(condition),String(condition))
    }
  }
}catch(e){
  if(h)await h.snap('error').catch(()=>{})
  report.errors.push(...h?.errors??[],e.stack)
  throw e
}finally{
  await browser.close()
  await json(resolve(dir,'exercises.json'),report)
}
