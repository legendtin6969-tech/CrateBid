// Global public Price Book modal (v8.1 Section 2.3).
// Broad market ranges shared across all venues. Never calculates the current lot's value.
import {PRICE_GROUPS,PRICE_BOOK_LIST,priceBookRangeText} from '../content/pricebook.js'
import {isSpecialtyCategory,ROLES} from '../game/roles.js'
import {circle} from './controls.js'

export function priceBookModal(roleId,group='全部',query=''){
  const role=ROLES[roleId]
  const q=query.trim().toLowerCase()
  const rows=PRICE_BOOK_LIST.filter(item=>{
    if(group!=='全部'&&item.group!==group)return false
    if(q&&!item.name.toLowerCase().includes(q)&&!item.group.toLowerCase().includes(q))return false
    return true
  })
  return `<div class="shade" data-do="close-modal"></div>
  <section class="sheet sheet-pricebook" role="dialog" aria-modal="true" aria-label="公开价目册">
    ${circle('close','关闭','close-modal','close')}
    <h2>公开价目册</h2>
    <p class="pb-sub">全场地通用的市场行情区间，不针对当前柜子计算。${role?`<em>（已标出${role.name}熟悉品类）</em>`:''}</p>
    <div class="pb-controls">
      <input id="pb-search" type="search" placeholder="搜品类（如：自行车、双反、工具）" value="${query.replace(/"/g,'&quot;')}" autocomplete="off">
      <div class="pb-tabs">${PRICE_GROUPS.map(g=>`<button type="button" data-do="pb-group-${g}" class="${g===group?'on':''}">${g}</button>`).join('')}</div>
    </div>
    <div class="pb-table-wrap">
      <table class="pb-table">
        <thead><tr><th>品类</th><th>坏/拆件</th><th>待修</th><th>良好</th><th>收藏级</th></tr></thead>
        <tbody>
          ${rows.length?rows.map(item=>{
            const spec=isSpecialtyCategory(roleId,item.id)
            return `<tr class="${spec?'is-spec':''}">
              <td><b>${spec?'★ ':''}${item.name}</b><small>按${item.unit}${spec&&item.specialtyTip?` · ${item.specialtyTip}`:''}</small></td>
              <td>${priceBookRangeText(item,'broken')}</td>
              <td>${priceBookRangeText(item,'repair')}</td>
              <td>${priceBookRangeText(item,'good')}</td>
              <td>${priceBookRangeText(item,'collector')}</td>
            </tr>`
          }).join(''):`<tr><td colspan="5" class="pb-empty">没找到相关品类</td></tr>`}
        </tbody>
      </table>
    </div>
  </section>`
}
