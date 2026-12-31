// Procedural multi-pile lot generator (v8.1).
// Order: seed -> prototype -> pile truth -> check value tier -> derive clues & round packs ->
// compute haulFee & independent reserve (reserve NEVER reads hidden pile values).
import {VENUES,VENUE_KEYS} from './catalog.js'
import {PRICE_BOOK,priceBookMid} from '../content/pricebook.js'
import {BENCHMARK_CODES,buildBenchmarkLot,isBenchmarkCode} from '../content/benchmarks.js'
import {PROTOTYPES,CONDITION_CLUES,EXTERIOR_CLUES,DECOY_CLUES,SPECIFIC_RUMORS} from '../content/prototypes.js'
import {random,shuffled,clamp} from './random.js'

const letters='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function venueOf(seed){
  if(seed==='DEMO01'||seed==='BENCH1')return 'warehouse'
  if(seed==='BENCH2')return 'regional'
  if(seed==='BENCH3')return 'harbor'
  return VENUE_KEYS.find(k=>typeof seed==='string'&&seed.startsWith(VENUES[k].code))??'warehouse'
}

export function newCode(venue='warehouse',recent=[],bytes=crypto.getRandomValues(new Uint8Array(10))){
  const v=VENUES[venue]?venue:'warehouse'
  const prefix=VENUES[v].code
  const base=prefix+Array.from(bytes,b=>letters[b%32]).join('')
  return base
}

const pick=(list,rng)=>list[Math.floor(rng()*list.length)]
const roundTo=(n,k=5)=>Math.max(0,Math.round(n/k)*k)

function deepFreeze(obj){
  if(!obj||typeof obj!=='object'||Object.isFrozen(obj))return obj
  Object.freeze(obj)
  for(const k of Object.keys(obj))deepFreeze(obj[k])
  return obj
}

// Per-layout spatial pile anchors (front-left, back-left, front-right, back-right, center, buried)
const LAYOUT_ANCHORS={
  moving_eviction:[
    [-0.74,0.68,-1.52],
    [0.72,0.58,-1.44],
    [-0.58,0.44,-0.88],
    [0.64,0.46,-0.86],
    [0.02,0.56,-1.88],
    [-0.18,0.40,-2.48]
  ],
  bike_shop:[
    [-0.78,0.72,-1.58],
    [0.24,0.46,-0.84],
    [0.32,0.68,-1.96],
    [0.86,0.56,-1.08],
    [-0.64,0.42,-0.88],
    [-0.22,0.40,-2.52]
  ],
  factory_pallet:[
    [-0.72,0.70,-1.58],
    [0.72,0.70,-1.58],
    [-0.66,0.48,-0.92],
    [0.66,0.48,-0.92],
    [0.02,0.54,-1.98],
    [-0.20,0.42,-2.55]
  ],
  collector_shop:[
    [-0.44,0.60,-1.76],
    [0.26,0.82,-1.04],
    [0.84,0.68,-1.72],
    [-0.96,0.54,-1.02],
    [0.76,0.44,-0.86],
    [-0.18,0.42,-2.50]
  ],
  return_mixed:[
    [-0.78,0.52,-1.18],
    [0.76,0.52,-1.18],
    [-0.42,0.50,-1.82],
    [0.44,0.50,-1.82],
    [0.02,0.44,-0.92],
    [-0.22,0.40,-2.50]
  ],
  water_damage:[
    [-0.72,0.64,-1.54],
    [0.68,0.54,-1.44],
    [-0.56,0.36,-0.86],
    [0.60,0.36,-0.86],
    [0.02,0.74,-1.94],
    [-0.22,0.40,-2.48]
  ]
}

function tierLabel(category,tierKey){
  const t=PRICE_BOOK[category]?.tiers[tierKey]
  return t?.label??(tierKey==='broken'?'损坏':tierKey==='repair'?'待修':tierKey==='good'?'良好':'收藏级')
}

function validTier(category,tierKey){
  const entry=PRICE_BOOK[category]
  if(!entry)return 'broken'
  if(entry.tiers[tierKey])return tierKey
  if(tierKey==='collector'&&entry.tiers.good)return 'good'
  if(tierKey==='repair'&&entry.tiers.good)return 'good'
  return entry.tiers.broken?'broken':'good'
}

function tierPrice(category,tierKey,rng){
  const entry=PRICE_BOOK[category]
  if(!entry)return 20
  const tk=validTier(category,tierKey)
  const row=entry.tiers[tk]
  if(!row)return 20
  if(entry.id==='vinyl')return Math.max(0,Math.round(row.mid*20*(0.85+rng()*0.3)))
  if(entry.id==='inner_tubes')return Math.max(10,roundTo(row.mid*25*(0.85+rng()*0.3),5))
  if(entry.id==='film_rolls')return Math.max(15,roundTo(row.mid*30*(0.85+rng()*0.3),5))
  if(entry.id==='negatives')return Math.max(20,roundTo(row.mid*3*(0.85+rng()*0.3),5))
  const [lo,hi]=row.range
  return Math.max(10,roundTo(lo+(hi-lo)*(0.2+rng()*0.6),5))
}

function defaultPrior(category,actualTier,rng){
  // Realistic uncertain prior before seeing the clue — never equals the exact final truth
  if(actualTier==='broken')return Math.max(25,roundTo(priceBookMid(category,'good')*0.75,5))
  if(actualTier==='repair')return Math.max(40,roundTo(priceBookMid(category,'good')*0.95,5))
  if(actualTier==='good')return Math.max(20,roundTo(priceBookMid(category,'broken')*1.1+priceBookMid(category,'repair')*0.5,5))
  return Math.max(40,roundTo(priceBookMid(category,'repair')*0.85,5))
}

function clueIconFor(tierKey,rng){
  if(tierKey==='broken')return rng()<0.5?'detail':'eye'
  if(tierKey==='repair')return rng()<0.5?'detail':'tag'
  if(tierKey==='good')return rng()<0.5?'eye':'tag'
  return rng()<0.5?'doc':'eye'
}

function clueDimensionsFor(tierKey,category){
  if(tierKey==='broken')return ['损坏','价位']
  if(tierKey==='repair')return ['损坏']
  if(tierKey==='collector')return ['真伪','年代']
  if(['vinyl','inner_tubes','film_rolls','negatives'].includes(category))return ['数量','价位']
  return ['齐全','真伪']
}

function pickConditionLine(category,tierKey,rng){
  const list=CONDITION_CLUES[tierKey]?.[category]??CONDITION_CLUES.repair[category]??['成色普通，得再细看']
  return pick(list,rng).slice(0,16)
}

function pickExteriorClue(category,tierKey,rng){
  const bucket=EXTERIOR_CLUES[tierKey]??EXTERIOR_CLUES.repair
  const list=bucket[category]??bucket.default??EXTERIOR_CLUES.repair.default
  return pick(list,rng).slice(0,16)
}

function pickDecoyVisual(category){
  if(['tlr_camera'].includes(category))return 'display_tlr'
  if(['vinyl'].includes(category))return 'vinyl_label'
  if(['moto_hub','motorcycle','bicycle'].includes(category))return 'moto_hub_decoy'
  return 'tag_high'
}

function pickVisual(category,tierKey){
  if(category==='chair'&&tierKey==='broken')return 'chair_staples'
  if(category==='fan'&&tierKey==='broken')return 'fan_plastic'
  if(category==='vinyl'&&tierKey==='broken')return 'water_ring'
  if(category==='typewriter'&&tierKey==='broken')return 'typewriter_ribbon'
  if(category==='bicycle'&&tierKey==='repair')return 'tire_27'
  if(category==='moto_hub'&&tierKey==='broken')return 'hub_blurry'
  if(category==='workbench'&&tierKey==='good')return 'bench_dent'
  if(category==='tool_set'&&tierKey==='collector')return 'tool_foam'
  if(category==='inner_tubes'&&tierKey==='good')return 'tubes_seal'
  if(category==='drill'&&tierKey==='broken')return 'drill_broken'
  if(category==='tlr_camera'&&tierKey==='broken')return 'sample_sticker'
  if(category==='tlr_camera'&&tierKey==='good')return 'foam_invoice_417'
  if(category==='projector'&&tierKey==='repair')return 'projector_dent'
  if(category==='negatives'&&tierKey==='good')return 'dry_cabinet_lock'
  if(category==='film_rolls'&&tierKey==='broken')return 'expired_film'
  if(category==='painting'&&(tierKey==='broken'||tierKey==='repair'))return 'halftone_print'
  return tierKey==='broken'?'detail_damage':tierKey==='collector'?'doc_invoice':'tag_normal'
}

export function generateLot(seed,index=0,recent=[]){
  if(isBenchmarkCode(seed)){
    const keys=BENCHMARK_CODES[seed]
    const key=keys[index]??keys[0]
    return deepFreeze(buildBenchmarkLot(key,`${seed}-${index}`))
  }

  const venue=venueOf(seed)
  const v=VENUES[venue]
  const lotSeed=`${seed}-${index}`
  const rng=random(lotSeed+'/core')
  const pubRng=random(lotSeed+'/public-reserve')

  // Select template + variant matching venue while deduplicating recent crates
  const eligible=PROTOTYPES.filter(p=>p.venues.includes(venue))
  const pool=eligible.length?eligible:PROTOTYPES
  const recentProto=new Set(recent.slice(-5).map(r=>r.prototypeId))
  const recentVar=new Set(recent.slice(-12).map(r=>r.variantId).filter(Boolean))
  const freshProtos=pool.filter(p=>!recentProto.has(p.id))
  const proto=pick(freshProtos.length?freshProtos:pool,rng)
  const freshVars=proto.variants.filter(vr=>!recentVar.has(vr.id))
  const variant=pick(freshVars.length?freshVars:proto.variants,rng)
  const anchors=LAYOUT_ANCHORS[proto.layoutType]??LAYOUT_ANCHORS.moving_eviction

  // Assemble genuine variant-defined pile composition, scaled mildly to venue median
  const gradeMap={broken:0,repair:1,good:2,collector:3}
  const piles=[]
  let runningTotal=0
  const maxVisible=Math.min(variant.piles.length,Math.max(4,v.piles[1]-1))
  const chosenSlots=variant.piles.slice(0,maxVisible)

  for(let i=0;i<chosenSlots.length;i++){
    const slot=chosenSlots[i]
    const cat=slot.cat
    const entry=PRICE_BOOK[cat]
    let tk=validTier(cat,slot.tier)
    // Scale item condition gently to venue economic scale so stakes escalate naturally
    // without dumping $3,500 harbor antiques into a $300 starter warehouse crate.
    const itemCap=v.median*(v.level===0?0.78:v.level===1?1.15:2.2)
    while(tk!=='broken'&&priceBookMid(cat,tk)>itemCap){
      tk=tk==='collector'?validTier(cat,'good'):tk==='good'?validTier(cat,'repair'):'broken'
    }
    const salePrice=tierPrice(cat,tk,rng)
    runningTotal+=salePrice
    const basePrior=defaultPrior(cat,tk,rng)
    const pId=`P${i+1}`
    const unitCount=cat==='inner_tubes'?25:cat==='vinyl'?20:cat==='film_rolls'?30:cat==='negatives'?3:null
    const baseName=entry.name.split('（')[0]
    const itemName=cat==='inner_tubes'
      ?(tk==='broken'?'旧库存内胎 ×25 条':tk==='repair'?'库存内胎 ×25 条':'新内胎 ×25 条')
      :cat==='vinyl'?`${baseName} ×20 张`
      :cat==='film_rolls'?`${baseName} ×30 卷`
      :cat==='negatives'?`${baseName} ×3 盒`
      :cat==='moto_hub'
      ?(tk==='broken'||tk==='repair'?'单只摩托轮毂（无胎）':'原厂摩托轮毂（无胎）')
      :baseName
    const packNote=cat==='inner_tubes'
      ?(tk==='broken'?'封口破损、胶皮干裂，共25条':tk==='repair'?'普通库存内胎，共25条':'封条未拆新内胎，共25条')
      :cat==='moto_hub'
      ?(tk==='broken'||tk==='repair'?'副厂裸圈无胎，铸字发糊':'原厂裸圈无胎，钢印清晰')
      :pickConditionLine(cat,tk,rng)
    piles.push({
      id:pId,
      label:baseName,
      exposure:slot.exposure??(i===0?'partial':'open'),
      category:cat,
      modelKind:entry.modelKind,
      modelGrade:gradeMap[tk]??1,
      itemName,
      conditionLabel:tierLabel(cat,tk),
      conditionTier:tk,
      unitCount,
      salePrice,
      isSurprise:false,
      baseEstimate:basePrior,
      anchor:anchors[i%5].slice(),
      revealRank:i+1,
      packNote,
      _wantDecoy:Boolean(slot.decoy)
    })
  }

  // Ensure buried surprise never exceeds venue.surpriseCap of totalSale
  const maxSurprise=Math.floor(runningTotal*(v.surpriseCap/(1-v.surpriseCap))-5)
  const surpriseCat=variant.surpriseCat??'misc_parts'
  const surpriseEntry=PRICE_BOOK[surpriseCat]
  const rawSurprise=Math.max(15,roundTo(Math.min(maxSurprise,priceBookMid(surpriseCat,variant.valueBand==='jackpot'||variant.valueBand==='good'?'good':'repair')),5))
  const surprisePrice=Math.max(0,Math.min(rawSurprise,maxSurprise))
  if(surprisePrice>=10){
    piles.push({
      id:`P${chosenSlots.length+1}`,
      label:'角落小箱',
      exposure:'buried',
      category:surpriseCat,
      modelKind:surpriseEntry.modelKind,
      modelGrade:surprisePrice>=70?3:2,
      itemName:surpriseEntry.name.split('（')[0],
      conditionLabel:'隐藏惊喜',
      conditionTier:'good',
      salePrice:surprisePrice,
      isSurprise:true,
      baseEstimate:0,
      anchor:anchors[5].slice(),
      revealRank:piles.length+1,
      packNote:'藏在最里层的小件'
    })
  }

  const totalSale=piles.reduce((s,p)=>s+p.salePrice,0)
  const lotId=`${100+Math.floor(rng()*899)}-${index+1}`

  // Derive clues from fixed truth (ensuring each visible pile gets a meaningful fact clue)
  const clues=[]
  const round1Clues=[]
  const round2Clues=[]
  const visiblePiles=piles.filter(p=>p.exposure!=='buried')

  // Respect variant's explicit decoy markers first, bounded by venue decoy range
  const [minDecoy,maxDecoy]=v.decoys
  const decoyTarget=Math.min(visiblePiles.length,Math.max(minDecoy,Math.min(maxDecoy,visiblePiles.filter(p=>p._wantDecoy).length||minDecoy)))
  const flaggedDecoys=visiblePiles.filter(p=>p._wantDecoy)
  const extraDecoys=shuffled(visiblePiles.filter(p=>!p._wantDecoy&&(p.conditionTier==='broken'||p.conditionTier==='repair')),rng)
  const decoyPiles=[...flaggedDecoys,...extraDecoys].slice(0,decoyTarget)
  const decoyMap=new Map() // pileId -> decoyClueId

  // Remove internal helper marker before freezing
  for(const p of piles)delete p._wantDecoy

  for(const dp of decoyPiles){
    const dId=`${lotId}_D_${dp.id}`
    const decoyText=pick(DECOY_CLUES.highBox,rng)
    const decoyVal=Math.max(dp.salePrice+Math.round(v.median*0.45),roundTo(priceBookMid(dp.category,'good')*1.15,5))
    clues.push({
      id:dId,pileId:dp.id,phase:'initial',iconType:'tag',dimensions:['价位'],
      shortText:decoyText.slice(0,16),source:'现场所见',reliability:'fact',
      visual:pickDecoyVisual(dp.category),isDecoy:true,counteredBy:null,
      requiresLean:0,anchor:[dp.anchor[0]+0.08,dp.anchor[1]+0.08,dp.anchor[2]+0.1],
      effect:{pileId:dp.id,decoyValue:decoyVal,note:'显眼包装容易让人估高'},
      recapHit:`没被“${dp.label}”的包装噱头带偏。`,
      recapMiss:`“${dp.label}”外包装挺唬人，其实成色一般。`
    })
    decoyMap.set(dp.id,dId)
  }

  for(const [i,p] of visiblePiles.entries()){
    const cId=`${lotId}_C_${p.id}`
    const countersDecoy=decoyMap.get(p.id)??null
    // For venue 0 (warehouse), counter-evidence MUST stay in initial phase!
    let phase='initial'
    if(!v.sameScreenCounter&&i===visiblePiles.length-1)phase='round2'
    else if(!v.sameScreenCounter&&i===visiblePiles.length-2&&visiblePiles.length>=4)phase='round1'
    if(v.sameScreenCounter&&countersDecoy)phase='initial'
    // Keep at least 3 initial clues for player observation
    if(clues.filter(c=>c.phase==='initial'&&!c.isDecoy).length<2&&phase!=='initial')phase='initial'
    // Sealed boxes/locked containers in initial phase ONLY describe observable exterior features!
    const isSealedExterior=(p.exposure==='boxed'||p.exposure==='locked')&&phase==='initial'
    const line=isSealedExterior?pickExteriorClue(p.category,p.conditionTier,rng):pickConditionLine(p.category,p.conditionTier,rng)

    // Guarantee effect shifts estimate cleanly (>= $20 or >= 15%)
    const targetVal=p.salePrice
    if(Math.abs(targetVal-p.baseEstimate)<25){
      p.baseEstimate=targetVal>=45?targetVal-45:targetVal+45
    }

    const clueObj={
      id:cId,pileId:p.id,phase,
      iconType:clueIconFor(p.conditionTier,rng),
      dimensions:clueDimensionsFor(p.conditionTier,p.category),
      shortText:line,
      source:phase==='initial'?'现场所见':phase==='round1'?'过磅与核查单':'主持人补拍特写',
      reliability:'fact',
      visual:pickVisual(p.category,p.conditionTier),
      isDecoy:false,
      countersDecoy,
      requiresLean:(phase==='initial'&&v.level>=1&&i===0&&rng()<0.65)?(rng()<0.5?-1:1):0,
      anchor:p.anchor.slice(),
      effect:{pileId:p.id,setValue:targetVal,tier:p.conditionTier,note:p.conditionLabel},
      recapHit:`${p.label}：${line}。`,
      recapMiss:`没留意${p.label}的细节（${line}）。`
    }
    clues.push(clueObj)
    if(countersDecoy){
      const d=clues.find(x=>x.id===countersDecoy)
      if(d)d.counteredBy=cId
    }
    if(phase==='round1')round1Clues.push(cId)
    if(phase==='round2')round2Clues.push(cId)
  }

  // Ensure EVERY career crate across all 5 venues delivers 2 concrete round packs:
  //   Pack 1 (Round 1): Independent verifiable document fact (过磅单 / 维修工单 / 入库登记卡 / 寄存存根)
  //   Pack 2 (Round 2): Concrete follow-up fact / counter-evidence + 1 category-specific unverified rumor
  const roundPacks=[]
  const pickRumor=cat=>pick(SPECIFIC_RUMORS[cat]??SPECIFIC_RUMORS.default,rng).slice(0,16)
  const docPool=[
    {src:'入库过磅单',visual:'weigh_38kg',tpl:p=>`过磅单：${p.label}${p.conditionTier==='broken'?'分量偏轻':p.conditionTier==='good'||p.conditionTier==='collector'?'分量实沉':'分量常规'}`,intro:p=>`场务翻出一张入库过磅单，记着「${p.label}」一类件的分量状态，请对照柜内体积和封口核验。`},
    {src:'旧维修工单',visual:'doc_invoice',tpl:p=>`维修工单：${p.label}（${p.conditionTier==='broken'?'待拆损件':p.conditionTier==='repair'?'待修整备':'检完可用'}）`,intro:p=>`档案袋里找到一张旧维修工单，涉及「${p.label}」的历史检况，可与现场成色互相对照。`},
    {src:'仓管寄存存根',visual:'doc_invoice',tpl:p=>`寄存存根：${p.label}（${p.conditionTier==='broken'?'受潮/损件':p.conditionTier==='repair'?'旧件暂存':'干爽封存'}）`,intro:p=>`找到一张仓管寄存存根，标注「${p.label}」入库时的保存状态，请结合外观判断真伪。`}
  ]
  const pickDocFor=p=>{
    const d=pick(docPool,rng)
    return {src:d.src,visual:d.visual,text:d.tpl(p),intro:d.intro(p)}
  }

  // Pack 1: independent document fact
  let pack1Intro='歇一口气，刚核出一条独立单据，请对照现场实物判断。'
  if(!round1Clues.length&&visiblePiles.length){
    const docPile=visiblePiles.find(p=>p.conditionTier==='broken'||p.conditionTier==='repair')??visiblePiles[0]
    const docInfo=pickDocFor(docPile)
    pack1Intro=docInfo.intro
    const dId=`${lotId}_R1_DOC`
    const unattr=docInfo.src==='入库过磅单'&&rng()<0.5
    if(Math.abs(docPile.salePrice-docPile.baseEstimate)<25){
      docPile.baseEstimate=docPile.salePrice>=45?docPile.salePrice-45:docPile.salePrice+45
    }
    clues.push({
      id:dId,pileId:docPile.id,phase:'round1',iconType:unattr?'weight':'doc',
      dimensions:['状况','价位'],shortText:docInfo.text,
      source:docInfo.src,reliability:'fact',
      visual:docInfo.visual,
      unattributed:unattr,isDecoy:false,requiresLean:0,
      anchor:docPile.anchor.slice(),
      effect:{pileId:docPile.id,setValue:docPile.salePrice,tier:docPile.conditionTier,note:docPile.conditionLabel},
      recapHit:`${docInfo.src}核对：${docInfo.text}。`,
      recapMiss:`没结合${docInfo.src}（${docInfo.text}）。`
    })
    round1Clues.push(dId)
  }

  if(round1Clues.length){
    const fc=clues.find(c=>c.id===round1Clues[0])
    roundPacks.push({
      id:`${lotId}_P1`,
      title:fc?.source||'轮间单据核查',
      focusPileId:fc?.unattributed?null:(fc?.pileId??null),
      focusClueId:fc?.unattributed?null:(fc?.id??null),
      hostIntro:fc?.unattributed
        ?'场务翻出一张待核对的独立过磅单，未写箱号，请按重量与外形自行对照柜内物件。'
        :pack1Intro,
      clueIds:round1Clues
    })
  }

  // Pack 2: concrete follow-up verification fact + 1 specific unverified rumor (countered by an existing fact)
  if(!round2Clues.length&&visiblePiles.length>1){
    const followPile=visiblePiles[visiblePiles.length-1]
    const fLine=pickConditionLine(followPile.category,followPile.conditionTier,rng)
    const fId=`${lotId}_R2_FACT`
    if(Math.abs(followPile.salePrice-followPile.baseEstimate)<25){
      followPile.baseEstimate=followPile.salePrice>=45?followPile.salePrice-45:followPile.salePrice+45
    }
    clues.push({
      id:fId,pileId:followPile.id,phase:'round2',iconType:'eye',
      dimensions:clueDimensionsFor(followPile.conditionTier,followPile.category),
      shortText:fLine,source:'开缝核查与补拍',reliability:'fact',
      visual:pickVisual(followPile.category,followPile.conditionTier),
      isDecoy:false,requiresLean:0,anchor:followPile.anchor.slice(),
      effect:{pileId:followPile.id,setValue:followPile.salePrice,tier:followPile.conditionTier,note:followPile.conditionLabel},
      recapHit:`补拍核实${followPile.label}：${fLine}。`,
      recapMiss:`没留意补拍细节（${fLine}）。`
    })
    round2Clues.push(fId)
  }

  // Attach 1 specific unverified rumor countered by a verified fact in the same crate
  const rumorTarget=decoyPiles[0]??visiblePiles.find(p=>p.conditionTier==='broken'||p.conditionTier==='repair')??visiblePiles[0]
  if(rumorTarget){
    const counterClue=clues.find(c=>c.pileId===rumorTarget.id&&!c.isDecoy&&c.reliability==='fact')
    if(counterClue){
      const rId=`${lotId}_R2_RUMOR`
      const rText=pickRumor(rumorTarget.category)
      clues.push({
        id:rId,pileId:rumorTarget.id,phase:'round2',iconType:'doc',dimensions:['价位'],
        shortText:rText,source:'口头传闻（未经证实）',reliability:'rumor',
        visual:pickDecoyVisual(rumorTarget.category),isDecoy:true,counteredBy:counterClue.id,
        requiresLean:0,
        effect:{pileId:rumorTarget.id,decoyValue:roundTo(rumorTarget.salePrice+v.median*0.38,5),note:'未经证实的口头传闻'},
        recapHit:`没有轻信传闻（${rText}），以实证为准。`,
        recapMiss:`有条未核实传闻（${rText}），但和现场实证不符。`
      })
      round2Clues.push(rId)
    }
  }

  if(round2Clues.length){
    const fc=clues.find(c=>c.id===round2Clues[0])
    roundPacks.push({
      id:`${lotId}_P2`,
      title:'开缝核查与口头传闻',
      focusPileId:fc?.pileId??null,
      focusClueId:fc?.id??null,
      hostIntro:'场务刚补拍了一处实查细节，顺带听到一嘴未经证实的说法，各位自行辨别。',
      clueIds:round2Clues
    })
  }

  // Independent public reserve (NEVER reads totalSale, piles, or variant valueBand!)
  const haulFee=v.haulBase
  const reserveFactor=0.28+pubRng()*0.28
  const reserve=Math.max(v.step,Math.round((v.median*reserveFactor)/v.step)*v.step)
  const weightKg=Math.round((85+pubRng()*190)*(1+v.level*0.18))
  const packageWeights=piles.map((p,idx)=>`${p.exposure==='buried'?'角落箱':p.label} ${Math.max(3,Math.round(weightKg/(piles.length+0.5)*(0.7+((idx*37)%10)*0.06)))} kg`)

  const lot={
    id:lotId,
    seed:lotSeed,
    prototypeId:proto.id,
    variantId:variant.id,
    variantName:variant.name,
    packaging:variant.packaging,
    benchmarkKey:null,
    venue,
    level:v.level,
    layoutType:proto.layoutType,
    finish:Math.floor(pubRng()*4),
    primaryCategory:piles[0]?.category??'chair',
    tier:variant.valueBand,
    manifest:{
      story:variant.story,
      declared:proto.declared,
      pieces:piles.length+Math.floor(pubRng()*3),
      weightKg,
      extraNote:variant.extraNote??'',
      packageWeights,
      source:proto.source,
      port:v.name
    },
    haulFee,
    reserve,
    step:v.step,
    piles,
    clues,
    roundPacks,
    totalSale,
    netWithoutBid:totalSale-haulFee,
    revealOrder:piles.slice().sort((a,b)=>(a.isSurprise-b.isSurprise)||(a.salePrice-b.salePrice)).map(p=>p.id),
    adviceTip:variant.valueBand==='junk'?'看清成色不对，及时弃拍也是赚。':'多翻几页价目册，心里就有底了。'
  }
  return deepFreeze(lot)
}
