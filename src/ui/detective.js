// v8.1 Freight Card (5 items only) & Observation Close-up / Clue Clip helpers.
import {svg} from './icons.js'
import {button} from './controls.js'
import {money,modeName,rounds,isBenchmarkCode} from '../game/rules.js'
import {ROLES,specialtyClueTip,isMoistureClue} from '../game/roles.js'
import {closeupArt,CLUE_ICON} from './closeup.js'
import {visibleCluesFor} from '../game/appraise.js'

export const escapeText=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))

export function manifest(s){
  const l=s.lot,m=l.manifest
  const showWeights=ROLES[s.role]?.trait==='packageWeights'&&Array.isArray(m.packageWeights)
  return `<div class="manifest-wrap">
    <article class="docket v8-docket">
      <div class="paper-top"><b>${svg('anchor')} ${modeName(s)}</b><strong>柜号 ${l.id}</strong></div>
      <p class="story-line">${escapeText(m.story)}</p>
      <dl class="manifest-data v8-data">
        <div class="full"><dt>申报</dt><dd>${escapeText(m.declared)}</dd></div>
        <div><dt>件数</dt><dd>${m.pieces} 件${m.extraNote?` <small class="extra-note">${escapeText(m.extraNote)}</small>`:''}</dd></div>
        <div><dt>毛重</dt><dd>${m.weightKg} kg</dd></div>
        <div><dt>清运费</dt><dd>${money(l.haulFee)}</dd></div>
        <div><dt>第几柜</dt><dd>${s.history.length+1} / ${rounds(s)}</dd></div>
      </dl>
      ${showWeights?`<div class="pkg-weights"><b>物流商分件毛重：</b>${m.packageWeights.map(w=>`<span>${escapeText(w)}</span>`).join('')}</div>`:''}
      <div class="code-line v8-reserve">
        <div class="stamp-reserve">起拍 ${money(l.reserve)}<small>每档 ${money(l.step)}</small></div>
      </div>
      ${button('box','打开柜门','open','gold forward')}
    </article>
  </div>
  <div class="scene-tag">${svg('map')}${modeName(s)}<button data-do="pricebook">翻价目册</button></div>`
}

export function closeupCard(s,clueId){
  const revealed=s.auction?.revealedPacks??0
  const clue=visibleCluesFor(s.lot,revealed).find(c=>c.id===clueId)
  if(!clue)return ''
  const pile=s.lot.piles.find(p=>p.id===clue.pileId)
  const tip=specialtyClueTip(s.role,{...clue,category:pile?.category})
  const isRumor=clue.reliability==='rumor'
  const isDoc=clue.iconType==='doc'||clue.iconType==='weight'
  const wet=s.role==='photographer'&&isMoistureClue(clue)
  // Real 3D objects stay completely unobstructed in center view!
  // Only paper documents / weigh slips show a compact reference photo in the corner.
  // Surface details marked loupe:true (e.g. tire sidewall molding) show a brass-rimmed sampling loupe.
  return `<div class="closeup-bar ${isRumor?'is-rumor':''} ${wet?'is-wet':''}" role="dialog" aria-label="现场特写">
    ${clue.loupe?`<div class="cc-loupe"><img src="${closeupArt(clue.visual,true)}" alt="${escapeText(clue.shortText)}"><small>局部取样</small></div>`:(isDoc?`<img class="cc-doc-thumb" src="${closeupArt(clue.visual,true)}" alt="${escapeText(clue.shortText)}">`:'')}
    <div class="cc-body">
      <div class="cc-meta">
        <span class="cc-source ${isRumor?'rumor':''}">${isRumor?'传闻 · 来源未经证实':escapeText(clue.source)}</span>
        ${clue.dimensions.map(d=>`<span class="cc-dim">${d}</span>`).join('')}
        ${pile&&!clue.unattributed?`<span class="cc-pile">${escapeText(pile.label)}</span>`:''}
        ${clue.unattributed?`<span class="cc-pile unattr">待核对单据</span>`:''}
      </div>
      <div class="cc-line">${CLUE_ICON[clue.iconType]??'👁'} <b>${escapeText(clue.shortText)}</b></div>
      ${tip?`<div class="cc-tip">${ROLES[s.role].name}：${escapeText(tip)}</div>`:''}
    </div>
    <button type="button" class="cc-close-bar" data-do="close-clue" aria-label="收起特写">收起</button>
  </div>`
}

export function clueClipBar(s){
  const revealed=s.auction?.revealedPacks??0
  const visible=visibleCluesFor(s.lot,revealed)
  const foundSet=new Set(s.found)
  const publicSet=new Set(s.publicClues??[])
  const notes=visible.filter(c=>foundSet.has(c.id)||publicSet.has(c.id))
  const chips=notes.map(c=>{
    const pile=s.lot.piles.find(p=>p.id===c.pileId)
    const rumor=c.reliability==='rumor'
    const tag=rumor?'传闻':c.unattributed?'待核对单据':(pile?.label??c.pileId)
    return `<button type="button" class="note-chip ${rumor?'rumor':c.unattributed?'unattr':''}" data-do="clue-${c.id}" aria-label="${escapeText(c.shortText)}">
      <small>${escapeText(tag)}</small>
      <span>${escapeText(c.shortText)}</span>
    </button>`
  })
  return `<div class="clue-clip v82-notes">
    <div class="clip-count">现场笔记 <b>${notes.length}</b></div>
    <div class="clip-strip">${chips.length?chips.join(''):'<span class="clip-empty">直接点柜内物件细节凑近看，或试试左/右侧身与手电</span>'}</div>
  </div>`
}

export function notesModal(s){
  const l=s.lot,m=l.manifest
  const revealed=s.auction?.revealedPacks??0
  const visible=visibleCluesFor(l,revealed)
  const foundSet=new Set(s.found)
  const publicSet=new Set(s.publicClues??[])
  const mine=visible.filter(c=>c.phase==='initial'&&foundSet.has(c.id))
  const host=visible.filter(c=>c.phase!=='initial'&&publicSet.has(c.id))
  const showWeights=ROLES[s.role]?.trait==='packageWeights'&&Array.isArray(m.packageWeights)
  return `<div class="shade" data-do="close-modal"></div>
  <section class="sheet sheet-notes" role="dialog" aria-modal="true" aria-label="现场笔记与货单">
    <h2>现场笔记 · 柜号 ${l.id}</h2>
    <div class="notes-manifest">
      <b>货单：${escapeText(m.declared)}</b>
      <span>${m.pieces} 件 · ${m.weightKg} kg · 清运 ${money(l.haulFee)}${m.extraNote?' · '+escapeText(m.extraNote):''}</span>
      ${showWeights?`<div class="pkg-weights">${m.packageWeights.map(w=>`<span>${escapeText(w)}</span>`).join('')}</div>`:''}
    </div>
    <div class="notes-section">
      <h3>你亲自看到的（${mine.length}）</h3>
      ${mine.length?mine.map(c=>{
        const p=l.piles.find(x=>x.id===c.pileId)
        return `<div class="note-row"><b>${escapeText(p?.label??'')}</b><span>${escapeText(c.shortText)}</span></div>`
      }).join(''):'<p class="notes-empty">还没点过柜内物件细节。</p>'}
    </div>
    <div class="notes-section">
      <h3>主持人已公开（${host.length}）</h3>
      ${host.length?host.map(c=>{
        const rumor=c.reliability==='rumor'
        const badge=rumor?'传闻':c.unattributed?'待核对':'实证'
        return `<div class="note-row ${rumor?'rumor':c.unattributed?'unattr':''}"><b>${badge}</b><span>${escapeText(c.shortText)}<small>${escapeText(c.source)}</small></span></div>`
      }).join(''):'<p class="notes-empty">目前还没有轮间新消息。</p>'}
    </div>
    <div class="actions">
      <button type="button" class="btn dark" data-do="pricebook">翻价目册</button>
      <button type="button" class="btn gold" data-do="close-modal">知道了</button>
    </div>
  </section>`
}

export const TUTORIAL_STEPS=[
  '第1步 · 看实物：点物件凑近看，左右侧身绕开遮挡（本试玩不计入正式生涯）。',
  '第2步 · 查价估价：右上「价目」查公开范围，可先设心理价位。',
  '第3步 · 竞拍/弃拍：贵就弃拍，看完对手开箱复盘同样有收获。'
]

export function tutorialStepsFor(s){
  const isDemo=isBenchmarkCode(s?.seed)
  return [
    isDemo
      ?TUTORIAL_STEPS[0]
      :'第1步 · 看实物：点物件凑近看，左右侧身绕开遮挡，本场结算将计入生涯进度。',
    TUTORIAL_STEPS[1],
    TUTORIAL_STEPS[2]
  ]
}

export function tutorialBanner(s){
  if(s.tutorialDone||s.tutorialStep>=3)return ''
  const text=tutorialStepsFor(s)[s.tutorialStep]
  if(!text)return ''
  return `<button type="button" class="tut-banner" data-do="dismiss-tut">
    <span>${text}</span><small>${s.tutorialStep<2?'下一步':'知道了'}</small>
  </button>`
}

export function targetPriceModal(s){
  const l=s.lot
  const maxVal=Math.max(l.reserve+l.step*20,Math.round(l.haulFee*12/l.step)*l.step,1000)
  const val=s.targetPrice??Math.round((l.reserve+l.step*4)/l.step)*l.step
  return `<div class="shade" data-do="close-modal"></div>
  <section class="sheet sheet-target" role="dialog" aria-modal="true" aria-label="心理价位">
    <h2>心理价位</h2>
    <p class="tp-sub">拖一条线给自己看。竞拍条上只有你能看见，随时可以改或跳过。</p>
    <div class="tp-value">${s.targetPrice===null?'未设定':money(s.targetPrice)}</div>
    <input id="target-slider" type="range" min="${l.reserve}" max="${maxVal}" step="${l.step}" value="${Math.min(maxVal,Math.max(l.reserve,val))}">
    <div class="tp-marks"><span>起拍 ${money(l.reserve)}</span><span>${money(maxVal)}</span></div>
    <div class="actions">
      <button type="button" class="btn dark" data-do="target-clear">先不设</button>
      <button type="button" class="btn gold" data-do="target-save">就记 ${money(Math.min(maxVal,Math.max(l.reserve,val)))}</button>
    </div>
  </section>`
}
