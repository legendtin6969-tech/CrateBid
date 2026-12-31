// Shipment audit and real-rule career sampling. No browser or save writes.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Game,unlocked} from '../src/game/rules.js'
import {ACCESSORIES,TYPES,VENUES,VENUE_KEYS} from '../src/game/catalog.js'
import {FILES,evidence,fieldCondition,fieldMark,newCode,supplyFor} from '../src/game/cargo.js'
import {possibleEdges,observedCondition,blindEdge,partialMark,indicator} from '../src/game/observations.js'
import {random} from '../src/game/random.js'
import {schedule,seedBytes,simulateRole} from './role-balance.mjs'

const locations=new Set(['西岸分拨库','宁波','上海','长滩','西雅图','奥克兰','波特兰','大阪','横滨',
  '马赛','汉堡','鹿特丹','里斯本','利物浦','安特卫普'])
const tierLabels=['普通','经营','高值','罕见']
const increment=(c,key)=>{c[key]=(c[key]??0)+1}
const pct=(a,b)=>b?Math.round(a/b*10000)/100:null
const digits=text=>text.match(/\d+/g).map(Number)
const day=text=>text.match(/\d{4}-\d{2}-\d{2}/)?.[0]
const sum=(rows,k)=>rows.reduce((n,row)=>n+row[k],0)

// Compatibility entry point for older audit callers; new reports use the
// explicitly named policies from role-balance.mjs.
export function simulate(seed,style='read',role='trader'){
  const oldPolicies={read:'careful',default:'careful',full:'careful',rush:'chase',blind:'chase'}
  const game=new Game()
  const result=simulateRole(seed,role??'trader',oldPolicies[style]??style,game)
  return {success:result.success,cash:game.s.cash,rep:game.data.rep,
    buys:result.outcomes.filter(o=>o.bought).length,losses:result.outcomes.filter(o=>o.loss).length,
    actions:sum(result.outcomes,'bids'),
    full:result.outcomes.filter(o=>o.correctKind&&o.correctAuth&&o.correctCondition).length}
}

function auditShipment(lot,file=null){
  const {manifest:m,extras,kind,grade,tier,documents,risk,level,venue}=lot
  const type=TYPES[kind],family=supplyFor(kind),hall=VENUES[venue]
  assert.ok(type&&family)
  assert.equal(level,hall.level)
  const validIndustry=family.sources.includes(m.source)
  const validPort=family.ports.includes(m.port)||type.port===m.port
  assert.ok(file||hall.pool.includes(kind),'main belongs to career pool')
  assert.ok(locations.has(m.port)&&locations.has(m.dest))
  assert.equal(m.dest,hall.dest)
  assert.ok(!m.via||(locations.has(m.via)&&m.via!==m.port&&m.via!==m.dest))
  assert.equal(lot.consolidation,m.via)
  assert.ok(file||(validIndustry&&validPort),'shipment origin and industry match its stock family')
  assert.ok(family.declared.includes(m.declared))
  assert.ok(m.arrive>m.depart)
  assert.ok(m.route.includes(m.port)&&m.route.endsWith(m.dest))
  assert.ok(m.container&&m.hold&&m.nature&&m.packing)
  assert.equal(lot.packageId,'A')
  assert.equal(lot.position,'中央托盘')
  assert.ok(lot.weight>=type.weight*.825&&lot.weight<=type.weight*1.175)
  if(type.weight>100)assert.equal(m.container,'加固干货')
  const gross=Math.ceil([lot,...extras].reduce((n,e)=>n+Math.round(e.weight*100),lot.tare*100)/100)
  const [lo,hi]=digits(m.range)
  assert.equal(m.weight,gross)
  assert.ok(lo<=gross&&gross<hi)
  const [original,billed,tare]=digits(documents.waybill.short)
  assert.equal(billed,gross)
  assert.equal(tare,lot.tare)
  assert.equal(String(original),m.serial)
  assert.equal(String(digits(documents.transfer.short)[0]),m.valid)
  const ids=new Set([lot.packageId]),slots=new Set([lot.position])
  assert.ok(extras.length>=2&&extras.length<=5)
  for(const item of extras){
    assert.ok(!ids.has(item.packageId)&&!slots.has(item.position),'unique loading slot')
    ids.add(item.packageId)
    slots.add(item.position)
    assert.ok(item.packageId.startsWith(item.hidden?'C':'B'))
    assert.equal(item.origin,item.hidden?m.via??m.port:m.port)
    assert.equal(item.name,ACCESSORIES[item.kind][item.grade])
    assert.equal(item.authentic,item.grade>=2)
    assert.ok(item.weight>0&&item.packing&&item.position)
  }
  assert.ok(extras.some(p=>p.hidden)&&extras.some(p=>!p.hidden))

  const edge=lot.clueList[0]
  assert.ok(possibleEdges(edge.title).includes(kind),'exposed material belongs to this cargo')
  assert.ok(edge.text.includes(edge.short))
  if(!risk.shared)assert.ok(edge.text.includes(type.hint))
  else assert.ok(possibleEdges(edge.title).length>=2)
  const oldPhoto=day(lot.clueList[0].short)
  const repair=day(documents.transfer.short)
  assert.equal(Boolean(oldPhoto&&repair),risk.oldPhoto)
  if(oldPhoto)assert.equal(repair>oldPhoto,grade%2===1)
  const sound=grade%2===1&&!risk.oldPhoto
  const visibleCondition=risk.screened?blindEdge:observedCondition(kind,edge.title,sound,fieldCondition(kind,sound))
  if(risk.screened)assert.ok(documents.transfer.text.includes(indicator+(risk.impact?'变红':'未变色')))
  assert.ok(lot.clueList[0].short.includes(visibleCondition))
  assert.equal(String(digits(lot.clueList[1].short)[0]),m.seen)
  assert.equal(m.seen===m.valid,lot.authentic||risk.copy)
  assert.equal(risk.copy,!lot.authentic&&m.seen===m.valid,'only an imitation can carry a copied seal')
  assert.equal(lot.clueList[1].explain.includes('挪用'),risk.copy,'review agrees with the authentic grade')
  if(level>=2){
    assert.equal(lot.clueList[3].short,risk.wax?partialMark:fieldMark(kind,lot.authentic).replace(/假装|仿品|真品|模型/g,''))
    assert.notEqual(fieldMark(kind,true),fieldMark(kind,false))
  }
  const accessories=extras.filter(e=>!e.hidden).map(e=>e.hint).join('、')
  assert.equal(lot.clueList[2].short,accessories)
  if(risk.reuse)assert.ok(digits(m.archive)[0]<digits(lot.era)[0])

  const inspect=evidence(lot,[],[])
  assert.deepEqual(Object.keys(inspect),['level','venue','reserve','step','manifest','facts'])
  assert.deepEqual(inspect.facts,{})
  assert.ok(!Object.hasOwn(inspect.manifest,'seen')&&!Object.hasOwn(inspect.manifest,'valid'))
  const listed=evidence(lot,[0,1,2],['waybill','transfer'])
  for(const fact of Object.values(listed.facts))assert.deepEqual(Object.keys(fact),['title','short','text'])
  assert.ok(!Object.values(listed.facts).some(f=>extras.some(item=>item.hidden&&f.text.includes(item.name))))
  assert.equal(lot.authentic,grade>=2)
  assert.equal(lot.star,tier===3)
  const all=[lot,...extras]
  for(const item of all){
    assert.ok(item.price>=0&&item.trueValue>=item.price)
    assert.equal(item.price+item.markdown,item.trueValue)
    assert.equal(item.cost,item.repair+item.selling)
  }
  assert.equal(lot.expenses,lot.storage+lot.freight+sum(all,'cost'))
  assert.equal(lot.net,sum(all,'price')-lot.expenses)
  return {validIndustry,validPort,venue,kind,grade,tier,source:m.source,port:m.port,via:m.via,theme:lot.theme,
    fingerprint:lot.fingerprint,composition:[kind,...extras.map(e=>e.kind).sort()].join('|'),
    cashValue:lot.net,gross,goods:all.length,slots:slots.size,netSale:sum(all,'price'),expense:lot.expenses,
    wrongSeal:m.seen!==m.valid,copiedSeal:risk.copy,oldPhoto:risk.oldPhoto,crateReuse:risk.reuse,
    premium:documents.transfer.text.includes('红蜡双联')||documents.waybill.text.includes('投保附页'),
    protectivePadding:documents.waybill.text.includes('内盒'),slow:lot.slow}
}

function distribution(rows,venue){
  const samples=rows.length
  const tiers=[0,0,0,0],grades=[0,0,0,0],byKind={},byPort={},byIndustry={},themes={}
  for(const row of rows){
    tiers[row.tier]++
    grades[row.grade]++
    increment(byKind,row.kind)
    increment(byPort,row.port)
    increment(byIndustry,row.source)
    increment(themes,row.theme)
  }
  const count=k=>rows.filter(row=>row[k]).length
  const ordinaryPremium=rows.filter(r=>r.tier===0&&r.premium).length
  return {venue,samples,uniqueMain:Object.keys(byKind).length,uniqueFingerprints:new Set(rows.map(r=>r.fingerprint)).size,
    uniqueCompositions:new Set(rows.map(r=>r.composition)).size,stagePool:VENUES[venue].pool.length,
    goodsRange:[Math.min(...rows.map(r=>r.goods)),Math.max(...rows.map(r=>r.goods))],
    grossKgRange:[Math.min(...rows.map(r=>r.gross)),Math.max(...rows.map(r=>r.gross))],
    regionIndustryMatchPct:pct(rows.filter(r=>r.validPort&&r.validIndustry).length,samples),
    tiers:tierLabels.map((name,i)=>({tier:i,name,count:tiers[i],percent:pct(tiers[i],samples),design:[60,30,9,1][i]})),
    grades,byKind,byPort,byIndustry,themes,viaPct:pct(count('via'),samples),copiedSealPct:pct(count('copiedSeal'),samples),
    wrongSealPct:pct(count('wrongSeal'),samples),oldPhotoPct:pct(count('oldPhoto'),samples),crateReusePct:pct(count('crateReuse'),samples),
    premiumPct:pct(count('premium'),samples),premiumOrdinaryCount:ordinaryPremium,
    protectivePaddingPct:pct(count('protectivePadding'),samples),slowPct:pct(count('slow'),samples),
    means:{netBeforeBid:Math.round(sum(rows,'cashValue')/samples),cost:Math.round(sum(rows,'expense')/samples)}}
}

function stepAudit(venue,minimumLots){
  const rows=[],seeds=schedule(venue,minimumLots)
  for(const [i,seed] of seeds.entries()){
    const result=simulateRole(seed,i%2?'mechanic':'trader','careful',new Game(),lot=>rows.push(auditShipment(lot)))
    assert.equal(new Set(result.outcomes.map(r=>r.kind)).size,result.outcomes.length,'no repeated main within a normal session')
  }
  return {...distribution(rows,venue),seeds:seeds.length}
}

function caseAudit(){
  return Object.entries(FILES).map(([seed,file])=>{
    let details
    const game=new Game()
    const run=simulateRole(seed,'trader','careful',game,lot=>{
      for(const field of ['kind','grade','tier','theme'])assert.equal(lot[field],file[field])
      assert.deepEqual(lot.extras.map(item=>[item.kind,item.grade]),file.spares)
      details=auditShipment(lot,file)
    })
    assert.equal(run.outcomes.length,1)
    assert.equal(game.data.recent.length,0,'authored demonstrations do not mint career receipts')
    assert.equal(game.data.rep,0)
    const {rivals,...result}=run.outcomes[0]
    return {seed,...details,...result,caseDescription:file.story,opponents:rivals.map(r=>r.role)}
  })
}

function continuous(sessions){
  const recent=[],failures=[],trace=[],game=new Game(),rng=random('normal-new-code-continuity')
  const uniqueCodes=new Set(),venueLots={}
  let sameMain=0,sameFingerprint=0,sameComposition=0
  for(let index=0;index<sessions;index++){
    const desired=VENUE_KEYS[Math.floor(index*VENUE_KEYS.length/sessions)]
    const available=VENUE_KEYS.filter(key=>unlocked(game.data,key))
    const venue=available.includes(desired)?desired:available.at(-1)
    const seed=newCode(venue,game.data.recent,seedBytes(rng))
    const before=game.data.rep
    assert.ok(!uniqueCodes.has(seed)&&!Object.hasOwn(FILES,seed))
    uniqueCodes.add(seed)
    const run=simulateRole(seed,'trader','careful',game,lot=>{
      const row=auditShipment(lot)
      const main=recent.slice(-9).some(r=>r.kind===row.kind)
      const fingerprint=recent.slice(-9).some(r=>r.fingerprint===row.fingerprint)
      const combination=recent.slice(-9).some(r=>r.composition===row.composition)
      if(main||fingerprint||combination)failures.push({seed,index:recent.length,kind:row.kind,main,fingerprint,combination})
      sameMain+=Number(main)
      sameFingerprint+=Number(fingerprint)
      sameComposition+=Number(combination)
      recent.push(row)
      increment(venueLots,row.venue)
      assert.deepEqual(game.data.recent,recent.slice(-15).map(({kind,fingerprint})=>({kind,fingerprint})))
    })
    trace.push({run:index+1,desired,venue,seed,repBefore:before,repAfter:game.data.rep,
      profit:run.profit,cash:game.s.cash,lots:run.outcomes.map(r=>({kind:r.kind,tier:r.tier,profit:r.profit}))})
  }
  // A replay from a fresh profile keeps all stock fields and net values.
  const replay=trace.slice(0,4).map(({seed})=>{
    const one=simulateRole(seed,'trader','careful')
    const another=simulateRole(seed,'mechanic','chase')
    const signature=r=>r.outcomes.map(({kind,grade,tier,fingerprint,net})=>({kind,grade,tier,fingerprint,net}))
    assert.deepEqual(signature(one),signature(another),'stock independent of strategy and role')
    return {seed,lots:one.outcomes.length}
  })
  return {sessions,crates:recent.length,uniqueCodes:uniqueCodes.size,replay,venueLots,
    uniqueCompositions:new Set(recent.map(r=>r.composition)).size,uniqueFingerprints:new Set(recent.map(r=>r.fingerprint)).size,
    duplicateWindow:10,sameMain,sameFingerprint,sameComposition,failures,
    rarity:recent.filter(r=>r.tier===3).length,rep:game.data.rep,milestones:game.data.milestones,trace}
}

export function runShipmentAudit(minimumLots=600,sessions=100){
  if(!Number.isSafeInteger(minimumLots)||minimumLots<1||minimumLots>20000)throw new RangeError('N must be an integer from 1 to 20000')
  if(!Number.isSafeInteger(sessions)||sessions<1||sessions>500)throw new RangeError('SESSIONS must be an integer from 1 to 500')
  return {version:3,minimumLots,designTierPct:[60,30,9,1],
    rules:['公示起拍价和报价档位属于可见字段','货柜生成器先固定货品、加工养护成本和运输档案',
      '场地抽样的审计熵流和经营模拟使用相同的宽候选池，固定案例独立','不筛选成功路线或高值种子'],
    distribution:VENUE_KEYS.map(venue=>stepAudit(venue,minimumLots)),fixedCases:caseAudit(),
    continuous:continuous(sessions),scope:'仓位按件核对登记标识、前箱和隐藏层位、包装与重量。独立 3D 遮挡检查见 docs/stock；这一统计未进行货柜全部可用空间的体积仿真。'}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const report=runShipmentAudit(Number(process.env.N??600),Number(process.env.SESSIONS??100))
  const output=process.env.REPORT??'docs/balance/shipments.json'
  await mkdir(dirname(output),{recursive:true})
  await writeFile(output,JSON.stringify(report,null,2)+'\n')
  console.table(report.distribution.map(r=>({场地:VENUES[r.venue].nickname,柜数:r.samples,
    主件种类:r.uniqueMain,货品组合:r.uniqueCompositions,常规:r.tiers[0].percent,经营:r.tiers[1].percent,
    高值:r.tiers[2].percent,罕见:r.tiers[3].percent,转运:r.viaPct})))
  const {sessions,crates,sameMain,sameComposition}=report.continuous
  console.log('连续场数 %d / 柜数 %d / 十柜窗主件重复 %d / 组合重复 %d',sessions,crates,sameMain,sameComposition)
}
