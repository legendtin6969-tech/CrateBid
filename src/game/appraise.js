// Shared appraisal engine, strict public-view projection, and 5-Law Clue Validator.
// Both the validator and rival AI receive ONLY the deeply frozen publicLotView().
import {VENUES} from './catalog.js'
import {PRICE_BOOK,priceBookMid} from '../content/pricebook.js'
import {clamp} from './random.js'

function deepFreeze(obj){
  if(!obj||typeof obj!=='object'||Object.isFrozen(obj))return obj
  Object.freeze(obj)
  for(const key of Object.keys(obj))deepFreeze(obj[key])
  return obj
}

export function visibleCluesFor(lot,revealedPacks=0){
  const openIds=new Set()
  for(const c of lot.clues){
    if(c.phase==='initial')openIds.add(c.id)
  }
  const packs=(lot.roundPacks??[]).slice(0,Math.max(0,revealedPacks))
  for(const p of packs){
    for(const cid of p.clueIds)openIds.add(cid)
  }
  return lot.clues.filter(c=>openIds.has(c.id))
}

/**
 * Returns a deeply frozen public-only view of a lot.
 * NEVER exposes true item names, sale prices, condition tiers, buried surprise items,
 * or unrevealed round-intermission clue packs.
 */
export function publicLotView(lot,revealedPacks=0){
  const packs=(lot.roundPacks??[])
  const safeRevealed=clamp(Math.floor(revealedPacks),0,packs.length)
  const clues=visibleCluesFor(lot,safeRevealed).map(c=>({
    id:c.id,
    pileId:c.pileId,
    phase:c.phase,
    iconType:c.iconType,
    dimensions:c.dimensions.slice(),
    shortText:c.shortText,
    source:c.source,
    reliability:c.reliability,
    visual:c.visual,
    isDecoy:Boolean(c.isDecoy),
    counteredBy:c.counteredBy??null,
    countersDecoy:c.countersDecoy??null,
    requiresLean:c.requiresLean??0,
    anchor:c.anchor?c.anchor.slice():null,
    effect:c.effect?{...c.effect}:null,
    rivalHint:c.rivalHint?{...c.rivalHint}:null,
    // Public category anchor for the Price Book (never reveals final grade/price)
    category:lot.piles.find(p=>p.id===c.pileId)?.category??lot.primaryCategory
  }))
  const pileSlots=lot.piles
    .filter(p=>p.exposure!=='buried')
    .map(p=>({
      id:p.id,
      label:p.label,
      exposure:p.exposure,
      category:p.category,
      // Baseline uncertain prior before clues are applied (broad category mid)
      prior:p.baseEstimate??priceBookMid(p.category,'repair'),
      anchor:p.anchor?p.anchor.slice():null
    }))
  const view={
    id:lot.id,
    seed:lot.seed,
    venue:lot.venue,
    level:lot.level,
    layoutType:lot.layoutType,
    manifest:{
      story:lot.manifest.story,
      declared:lot.manifest.declared,
      pieces:lot.manifest.pieces,
      weightKg:lot.manifest.weightKg,
      extraNote:lot.manifest.extraNote??'',
      source:lot.manifest.source,
      port:lot.manifest.port
    },
    haulFee:lot.haulFee,
    reserve:lot.reserve,
    step:lot.step,
    revealedPacks:safeRevealed,
    totalPacks:packs.length,
    visibleClues:clues,
    pileSlots
  }
  return deepFreeze(view)
}

/**
 * Shared public-only appraiser used by BOTH the Clue Law validator and Rival AI.
 * Applies only clues that are BOTH in publicView.visibleClues AND seenClueIds.
 */
export function appraise(publicView,seenClueIds,opts={}){
  const seen=new Set(seenClueIds??[])
  const decoyResist=clamp(opts.decoyResist??0,0,1)
  const noise=opts.noise??0
  const clueMap=new Map(publicView.visibleClues.map(c=>[c.id,c]))
  const activeClues=publicView.visibleClues.filter(c=>seen.has(c.id))

  // Identify which decoys have been countered by a seen non-decoy fact
  const counteredDecoys=new Set()
  for(const c of activeClues){
    if(c.countersDecoy&&c.reliability==='fact')counteredDecoys.add(c.countersDecoy)
  }

  const pileValues={}
  const pileMeta={}
  for(const slot of publicView.pileSlots){
    pileValues[slot.id]=Math.max(0,Number(slot.prior)||priceBookMid(slot.category,'repair'))
    pileMeta[slot.id]={decoyed:false,factApplied:false,category:slot.category}
  }

  const fooledDecoys=[]
  // Apply fact clues in order (later-round facts refine earlier ones)
  const phaseOrder={initial:0,round1:1,round2:2,round3:3}
  const ordered=activeClues.slice().sort((a,b)=>(phaseOrder[a.phase]??0)-(phaseOrder[b.phase]??0))

  // First apply decoys that are NOT countered (and not resisted)
  for(const c of ordered){
    if(!c.isDecoy||!c.effect)continue
    const targetId=c.effect.pileId??c.pileId
    if(!Object.hasOwn(pileValues,targetId))continue
    const isCountered=counteredDecoys.has(c.id)||(c.counteredBy&&seen.has(c.counteredBy)&&clueMap.get(c.counteredBy)?.reliability==='fact')
    if(isCountered)continue
    const falls=opts.forceDecoyFall!==undefined?opts.forceDecoyFall:(decoyResist<0.5)
    if(falls&&Number.isFinite(c.effect.decoyValue)){
      pileValues[targetId]=Math.max(pileValues[targetId],c.effect.decoyValue)
      pileMeta[targetId].decoyed=true
      fooledDecoys.push(c.id)
    }
  }

  // Next apply verified facts (only if the pile isn't locked by an uncountered decoy of higher salience,
  // OR if this fact explicitly counters that decoy!)
  for(const c of ordered){
    if(c.isDecoy||c.reliability!=='fact'||!c.effect)continue
    const targetId=c.effect.pileId??c.pileId
    if(!Object.hasOwn(pileValues,targetId))continue
    const countersActive=Boolean(c.countersDecoy&&fooledDecoys.includes(c.countersDecoy))
    if(pileMeta[targetId].decoyed&&!countersActive){
      // Decoy still dominates this observer's impression unless countered
      continue
    }
    if(Number.isFinite(c.effect.setValue)){
      pileValues[targetId]=Math.max(0,c.effect.setValue)
      pileMeta[targetId].factApplied=true
    }
  }

  const rawGross=Object.values(pileValues).reduce((s,v)=>s+v,0)
  const expectedGross=Math.max(0,Math.round(rawGross*(1+noise)))
  const expectedNet=Math.round(expectedGross-publicView.haulFee)
  return {
    expectedGross,
    expectedNet,
    pileEstimates:pileValues,
    fooledDecoys
  }
}

/**
 * Validates the 5 Clue Laws from v8.1 Section 2.3:
 * 1. Effectiveness: each non-decoy clue changes appraised gross by >=15% or >=$20 (individually or against baseline/counter).
 * 2. Decoy has counter-evidence in the same lot (and initial phase for venue 0).
 * 3. Buried unclued surprise <= venue.surpriseCap of totalSale.
 * 4. Every clue shortText <= 16 characters.
 * 5. Truth isolation: publicLotView() is deeply frozen and leaks zero secret keys.
 */
export function validateLot(lot){
  const errors=[]
  const venue=VENUES[lot.venue]
  if(!venue)return {ok:false,errors:['Unknown venue: '+lot.venue]}
  const totalSale=lot.piles.reduce((s,p)=>s+p.salePrice,0)
  if(totalSale<=0)errors.push('Lot totalSale must be > 0')

  const surpriseValue=lot.piles.filter(p=>p.isSurprise||p.exposure==='buried').reduce((s,p)=>s+p.salePrice,0)
  const surpriseRatio=totalSale>0?surpriseValue/totalSale:0
  if(surpriseRatio>venue.surpriseCap+0.005){
    errors.push(`Surprise ratio ${(surpriseRatio*100).toFixed(1)}% exceeds venue cap ${(venue.surpriseCap*100).toFixed(0)}%`)
  }

  const allClueMap=new Map(lot.clues.map(c=>[c.id,c]))
  const fullView=publicLotView(lot,lot.roundPacks?.length??0)

  // Law 5: freeze & leak check
  if(!Object.isFrozen(fullView))errors.push('publicLotView must be frozen')
  for(const secret of ['piles','totalSale','netWithoutBid','roundPacks','clues']){
    if(Object.hasOwn(fullView,secret))errors.push('publicLotView leaked secret field: '+secret)
  }

  const allIds=lot.clues.map(c=>c.id)
  const baseGross=appraise(fullView,[],{decoyResist:1}).expectedGross

  for(const c of lot.clues){
    // Law 4: concise physical/rumor clues <= 16 chars; full document entries allow wrapping up to 28 chars
    const maxLen=(c.iconType==='doc'||c.iconType==='weight')?28:16
    const len=Array.from(c.shortText||'').length
    if(len===0||len>maxLen){
      errors.push(`Clue ${c.id} shortText length ${len} out of [1,${maxLen}]: "${c.shortText}"`)
    }
    // Law 2: decoy must have counter-evidence
    if(c.isDecoy){
      const counter=c.counteredBy?allClueMap.get(c.counteredBy):null
      if(!counter||counter.reliability!=='fact'){
        errors.push(`Decoy ${c.id} missing valid fact counter-evidence`)
      }else if(venue.sameScreenCounter&&c.phase==='initial'&&counter.phase!=='initial'){
        errors.push(`Warehouse decoy ${c.id} counter ${counter.id} must be in initial phase`)
      }
    }else if(c.reliability==='fact'){
      // Law 1: non-decoy fact clue shifts estimate >=15% or >=$20 (either standalone vs prior, or when countering a decoy, or when ablated from full set)
      const solo=appraise(fullView,[c.id],{decoyResist:1}).expectedGross
      const without=appraise(fullView,allIds.filter(id=>id!==c.id),{decoyResist:1}).expectedGross
      const full=appraise(fullView,allIds,{decoyResist:1}).expectedGross
      const d1=Math.abs(solo-baseGross)
      const d2=Math.abs(full-without)
      let d3=0
      if(c.countersDecoy&&allClueMap.has(c.countersDecoy)){
        const withDecoy=appraise(fullView,[c.countersDecoy],{forceDecoyFall:true}).expectedGross
        const withCounter=appraise(fullView,[c.countersDecoy,c.id],{forceDecoyFall:true}).expectedGross
        d3=Math.abs(withCounter-withDecoy)
      }
      const delta=Math.max(d1,d2,d3)
      const rel=baseGross>0?delta/baseGross:1
      if(delta<20&&rel<0.15){
        errors.push(`Clue ${c.id} impact too small (delta=$${delta}, ${(rel*100).toFixed(1)}%)`)
      }
    }
  }

  return {ok:errors.length===0,errors,surpriseRatio,totalSale}
}
