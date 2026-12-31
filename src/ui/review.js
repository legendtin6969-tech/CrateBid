// v8.1 Review, Milestones (9 streamlined), and Award Banner.
// Concise natural Chinese — zero AI-ese, zero lecturing.
import {svg} from './icons.js'
import {button} from './controls.js'
import {VENUES} from '../game/catalog.js'
import {rivalName} from '../game/roles.js'
import {money,signed} from '../game/rules.js'
import {MILESTONES} from '../game/milestones.js'
import {closeupArt} from './closeup.js'
import {escapeText} from './detective.js'

export function timeline(d){
  const entries=Object.entries(MILESTONES),earned=Object.keys(d.milestones??{})
  const chapters=[...new Set(entries.map(([,v])=>v[0]))]
  return `<h2>生涯路线</h2>
    <div class="career-track"><b>${svg('medal')} ${earned.length} / ${entries.length}</b>声望 ${d.rep}</div>
    <div class="career-receipts">
      <span>累计净利<b>${signed(d.stats?.profit??0)}</b></span>
      <span>有据弃拍<b>${d.stats?.avoided??0} 次</b></span>
      <span>连胜<b>${d.stats?.streak??0} 柜</b></span>
    </div>
    <section class="milestone-groups">${chapters.map((group,i)=>{
      const items=entries.filter(([,v])=>v[0]===group),won=items.filter(([k])=>d.milestones?.[k]).length
      return `<details ${i===0||won&&won<items.length?'open':''}><summary>${group}<b>${won} / ${items.length}</b></summary>
      ${items.map(([id,[,name,how,icon]])=>`<div class="achievement ${d.milestones?.[id]?'earned':''}">${svg(icon)}<span><b>${name}</b><small>${how}</small></span>${svg(d.milestones?.[id]?'check':'lock')}</div>`).join('')}</details>`
    }).join('')}</section>
    <p>盈利 +2 声望，有据弃拍 +1，翻倍大赚再 +1，整场达标 +2。</p>
    ${button('map','查看拍卖场','venues','gold forward')}`
}

export function award(row){
  const titles=(row.milestones??[]).map(k=>MILESTONES[k]?.[1]).filter(Boolean)
  const hall=(row.unlocks??[]).map(k=>VENUES[k]?.name).filter(Boolean)
  if(!titles.length&&!hall.length)return ''
  return `<div class="award" role="status">${svg(hall.length?'map':'medal')}<div>
    <b>${hall.length?'解锁 '+hall.join(' · '):'新称号 · '+titles[0]}</b>
    <small>${hall.length?(titles.join(' · ')||'已加入拍卖场地图'):(titles.length>1?'另获 '+(titles.length-1)+' 枚称号':'已记入生涯路线')}</small>
  </div></div>`
}

export function review(s,index){
  const r=s.history[index]
  if(!r)return '<h2>暂无复盘</h2>'
  const l=r.lot
  const who=r.winner==='you'?'你':r.winner==='none'?'流拍':rivalName(l,r.winner)
  const pills=(r.bullets??[]).map(b=>`<div class="recap-line">
    <span class="recap-ico">${b.icon}</span>
    <img src="${closeupArt(b.visual,true)}" alt="">
    <span>${escapeText(b.text)}</span>
  </div>`).join('')
  const pilesHtml=(l?.piles??[]).map(p=>`<div class="insight">
    <strong>${escapeText(p.itemName)} · ${escapeText(p.conditionLabel)} <b>${money(p.salePrice)}</b></strong>
    <small>${escapeText(p.packNote||'')}${p.isSurprise?'（隐藏货位）':''}</small>
  </div>`).join('')
  const bidsHtml=(r.bids??[]).map(b=>{
    const n=b.seat==='you'?'你':rivalName(l,b.seat)
    return b.action==='pass'?`第${b.round}轮 ${n} 退出`:`第${b.round}轮 ${n} ${money(b.price)}`
  }).join(' → ')
  const totalCost=r.totalCost??(r.price+r.haulFee)
  return `<h2>柜号 ${r.id} · 复盘</h2>
    <div class="v8-ledger review-ledger">
      <div><span>卖出</span><b>${money(r.sale)}</b></div>
      <div><span>买入（${who}）</span><b>${r.winner==='none'?'流拍':'−'+money(r.price)}</b></div>
      <div><span>清运</span><b>−${money(r.haulFee)}</b></div>
      ${r.winner==='none'?'':`<div class="sub-cost"><span>投入合计（买入+清运）</span><b>${money(totalCost)}</b></div>`}
      <div class="total"><span>${r.winner==='you'?(r.profit>=0?'净赚':'亏了'):r.winner==='none'?'流拍':'对手盈亏'}</span>
        <b class="${r.margin>0?'plus':r.margin<0?'minus':''}">${r.winner==='none'?'—':signed(r.margin)}</b></div>
    </div>
    <div class="recap-bullets">${pills}</div>
    <div class="recap">
      <details open><summary>全部货位<b>${(l?.piles??[]).length} 处 · ${money(r.sale)}</b></summary>${pilesHtml}</details>
      <details><summary>出价过程<b>${r.rounds??1} 轮</b></summary><div class="bids-log">${escapeText(bidsHtml||'无出价')}</div></details>
    </div>
    ${button('check','回到结算','resume','gold')}`
}
