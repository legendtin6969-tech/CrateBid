// CrateBid v8.1 screen renderer:
// Title, Freight Card (5 items), Untimed Observation (Close-up + Clue Clip),
// Turn-based Multi-Round Auction (with Inter-round reveals, NO countdowns),
// Pile-by-Pile Unpack (with Breakeven Line), 3-Emotion Settlement (3-line ledger + 3-sentence recap), Complete.
import {rivalRole,rivalName,ROLES,furnitureConditionBadge,playerPaddleTag} from '../game/roles.js'
import {svg,cashIcon,brand} from './icons.js'
import {TYPES} from '../game/catalog.js'
import {
  money,signed,latest,minValidBid,currentTurnSeat,canBid,canPass,rating,
  funds,rounds,target,highScore,goalResult,modeName,countedUnpack,isBenchmarkCode
} from '../game/rules.js'
import {circle,button} from './controls.js'
import {manifest,closeupCard,clueClipBar,tutorialBanner,escapeText} from './detective.js'
import {closeupArt,CLUE_ICON} from './closeup.js'
import {visibleCluesFor} from '../game/appraise.js'

export function upper(s,d){
  const home=s.phase==='title'
  return `${home?'':'<div class="identity">'+brand+'</div>'}
    <div class="account">
      ${home?'':`<div class="cash glass" aria-label="货运积分 ${money(s.cash)}">${cashIcon}<b>${money(s.cash)}</b></div>`}
      ${home?'':`<button type="button" class="pb-trigger glass" data-do="pricebook" aria-label="公开价目册">📖 <span>价目</span></button>`}
      ${circle(d.sound?'sound':'mute',d.sound?'关闭音效':'开启音效','sound','sound')}
      ${home?circle('gear','设置与存档','preferences'):circle('pause','暂停与菜单','pause')}
    </div>`
}

function title(s,d){
  const active=d.active&&d.active.phase!=='complete'
  return `<small class="test-sign">v8.6-R5 · TapTap H5 候选</small><button type="button" class="age-badge" data-do="age-rating" aria-label="适龄提示 12+">12+</button><div class="title-brand">${brand}</div>
    <div class="main-menu">
      <div class="title-actions">
        ${active?button('play','继续游戏','continue','gold forward',modeName(d.active)+' · 第 '+Math.min(d.active.history.length+1,rounds(d.active))+' 柜'):
          button('play','标杆三柜试玩','demo','gold forward','租退 · 车行 · 照相馆（不计入生涯）')}
        ${button('map',d.trips||d.rep?'选择拍卖场':'开始生涯',d.trips||d.rep?'venues':'career','dark')}
      </div>
      <div class="title-sub">
        <button data-do="timeline">${svg('medal')} 生涯</button><i></i>
        <button data-do="how">${svg('info')} 怎么玩</button><i></i>
        <button data-do="preferences">${svg('gear')} 设置</button>
      </div>
      <p class="compliance-line">本游戏仅使用虚构「货运积分 CP」，无充值、广告、兑现或实物交易。</p>
    </div>`
}

function inspect(s){
  const reinspect=s.phase==='auction'&&Boolean(s.auction?.reInspecting)
  const side=s.viewSide??0
  const revealed=s.auction?.revealedPacks??0
  const initial=visibleCluesFor(s.lot,revealed).filter(c=>c.phase==='initial')
  const foundSet=new Set(s.found)
  const hasLeftClue=initial.some(c=>c.requiresLean===-1&&!foundSet.has(c.id))
  const hasRightClue=initial.some(c=>c.requiresLean===1&&!foundSet.has(c.id))
  const furnitureHints=s.role==='trader'
    ?s.lot.piles.filter(p=>p.exposure!=='buried').map(p=>{
      const tag=furnitureConditionBadge(s.role,p)
      return tag?`<span class="trader-tag">${escapeText(p.label)}：${tag}</span>`:''
    }).filter(Boolean).join('')
    :''
  return `${reinspect?'':tutorialBanner(s)}
    <div class="inspect-top">
      ${reinspect
        ?`<span class="lot-tag reinspect-lock">回看中 · 第 ${s.auction.round} 轮 · ${money(s.auction.price)}</span>`
        :`<span class="lot-tag">第 ${s.history.length+1} / ${rounds(s)} 柜 · ${escapeText(s.lot.manifest.declared)}</span>`}
      <button type="button" class="glass mini-pill" data-do="notes">货单与笔记</button>
      <button type="button" class="glass mini-pill" data-do="target-price">${s.targetPrice===null?'心理价：未设':'心理价 '+money(s.targetPrice)}</button>
      <button type="button" class="glass mini-pill" data-do="torch" aria-pressed="false">${svg('light')} 手电</button>
      <button type="button" class="glass mini-pill" data-do="toggle-assist" aria-pressed="${Boolean(s.assistHints)}">${s.assistHints?'辅助点：开':'辅助点：关'}</button>
      ${furnitureHints?`<div class="trader-bar">${furnitureHints}</div>`:''}
    </div>
    <div class="step-aside">
      <button class="glass ${hasLeftClue&&side!==-1?'has-angle-hint':''}" aria-pressed="${side===-1}" aria-label="向左侧身" data-do="lean-left">${svg('back')}<small>左侧身</small></button>
      <button class="glass ${hasRightClue&&side!==1?'has-angle-hint':''}" aria-pressed="${side===1}" aria-label="向右侧身" data-do="lean-right">${svg('arrow')}<small>右侧身</small></button>
    </div>
    ${s.activeClueId?closeupCard(s,s.activeClueId):''}
    <div class="bottom inspect-bottom v8-inspect-bottom">
      ${clueClipBar(s)}
      <div class="inspect-cta">
        ${reinspect
          ?`<div class="reserve-mini">报价保留：<b>${money(s.auction.price)}</b></div>${button('back','返回竞拍','exit-reinspect','gold forward')}`
          :`<div class="reserve-mini">起拍 <b>${money(s.lot.reserve)}</b> · 清运 ${money(s.lot.haulFee)}（结算扣）</div>${button('auction','去竞拍','auction','gold forward')}`}
      </div>
    </div>`
}

export function paintMarkers(s,hoveredId=null){
  const reinspect=s.phase==='auction'&&Boolean(s.auction?.reInspecting)
  if(s.phase!=='inspect'&&!reinspect)return ''
  if(s.activeClueId)return ''
  const side=s.viewSide??0
  const revealed=s.auction?.revealedPacks??0
  const visible=visibleCluesFor(s.lot,revealed).filter(c=>c.phase==='initial')
  const foundSet=new Set(s.found)
  const assist=Boolean(s.assistHints)
  // Default: NO carpet of yellow dots! Only show a restrained reticle on hover/flashlight,
  // or subtle angle-valid pins when the player explicitly turns on 新手辅助.
  const list=assist
    ?visible.filter(c=>!c.requiresLean||c.requiresLean===side)
    :(hoveredId?visible.filter(c=>c.id===hoveredId&&(!c.requiresLean||c.requiresLean===side)):[])
  return list.map(c=>{
    const done=foundSet.has(c.id)
    const wet=s.role==='photographer'&&/水|潮|霉|鼓起|干裂|干燥剂/.test(c.shortText||'')
    const isHover=hoveredId===c.id
    return `<button type="button" data-clue-id="${c.id}" data-do="clue-${c.id}" class="spot v82-spot ${assist?'assist':'reticle'} ${isHover?'hovered':''} ${done?'done':''} ${wet?'wet':''}" aria-label="观察：${escapeText(c.shortText)}">
      <span class="dot"></span>
      ${(isHover||assist)?`<em>${done?'✓ ':''}${escapeText(c.spotLabel||s.lot.piles.find(p=>p.id===c.pileId)?.label||'细节')}</em>`:''}
    </button>`
  }).join('')
}

function fastButton(){
  return `<button class="glass scene-skip" data-do="skip-scene">跳过${svg('next')}</button>`
}

function seatBadge(s,seatId){
  const a=s.auction,done=s.phase==='hammer'
  const isTurn=a.stage==='bidding'&&currentTurnSeat(s)===seatId&&!done
  const leading=a.leader===seatId
  const passed=a.passed.includes(seatId)
  const lastAct=a.seatLastAction?.[seatId]
  const talk=a.speaker===seatId&&!done&&Boolean(a.line)
  const info=rivalRole(s.lot,seatId)
  const mood=a.seatStates?.[seatId]
  const status=passed?'已退出'
    :leading?(done?'拿下！':lastAct?.type==='jump'?`领先 · ${lastAct.steps===2?'加两档':lastAct.steps>2?`连抬${lastAct.steps}档`:'自选出价'} ${money(a.price)}`:`领先 ${money(a.price)}`)
    :isTurn?(mood==='hesitate'?'犹豫中…':'思考中…')
    :lastAct?.type==='jump'?`${lastAct.steps===2?'曾加两档':lastAct.steps>2?`曾抬${lastAct.steps}档`:'自选出价'} ${money(lastAct.price)}`
    :lastAct?.type==='bid'?`上轮 ${money(lastAct.price)}`
    :'观望中'
  const bubbleText=talk?a.line:(lastAct?.line&&!done&&lastAct.round===a.round&&!passed?lastAct.line:'')
  return `<div class="rival v8-rival ${seatId} ${leading?'leading':''} ${passed?'out':''} ${isTurn?'acting':''}" data-rival="${seatId}">
    ${bubbleText?`<span class="speech ${talk?'fresh':'stale'}">${escapeText(bubbleText)}</span>`:''}
    <div class="rival-id">
      <em style="background:${info?.color??'#e76230'}">${info?.tag??'??'}</em>
      <span>${escapeText(info?.name??seatId)}<small>${status}</small></span>
    </div>
  </div>`
}

function intermissionPanel(s){
  const a=s.auction
  const lastMsg=a.messages.at(-1)
  const clues=lastMsg
    ?lastMsg.clueIds.map(id=>visibleCluesFor(s.lot,a.revealedPacks).find(c=>c.id===id)).filter(Boolean)
    :[]
  return `<div class="intermission-card">
    <div class="inter-head">
      <span class="lot-tag">第 ${a.round} 轮结束</span>
      <strong>${lastMsg?escapeText(lastMsg.title):'继续叫价'}</strong>
    </div>
    <p class="inter-host">主持人：“${escapeText(a.hostLine)}”</p>
    ${clues.length?`<div class="inter-clues">${clues.map(c=>{
      const rumor=c.reliability==='rumor'
      const isDoc=c.iconType==='doc'||c.iconType==='weight'
      return `<div class="inter-clue ${rumor?'rumor':'fact'}">
        ${isDoc?`<img src="${closeupArt(c.visual,true)}" alt="">`:''}
        <div>
          <span class="cc-source ${rumor?'rumor':''}">${rumor?'传闻 · 来源未经证实':escapeText(c.source)}</span>
          <b>${CLUE_ICON[c.iconType]??'👁'} ${escapeText(c.shortText)}</b>
        </div>
      </div>`
    }).join('')}</div>`:''}
    <div class="inter-actions">
      <button type="button" class="btn dark" data-do="reinspect">回去看货</button>
      <button type="button" class="btn dark" data-do="notes">已发现线索</button>
      <button type="button" class="btn dark" data-do="pricebook">查价目</button>
      <button type="button" class="btn gold forward" data-do="continue-round">下一轮${svg('next','end')}</button>
    </div>
  </div>`
}

function auction(s){
  const a=s.auction
  // When player clicks "回去看货", seamlessly reuse the untimed inspection HUD!
  if(a?.reInspecting)return inspect(s)
  const done=s.phase==='hammer',own=a.leader==='you',empty=a.leader==='none'
  const youPassed=a.passed.includes('you')
  const yourTurn=a.stage==='bidding'&&currentTurnSeat(s)==='you'&&!done
  const min=minValidBid(s)
  const jump=min+s.lot.step
  const leaderName=empty?'起拍价':own?'你领先':rivalName(s.lot,a.leader)+'领先'
  const pctTarget=s.targetPrice!==null&&s.targetPrice>0
    ?Math.max(4,Math.min(96,Math.round(a.price*100/Math.max(a.price,s.targetPrice))))
    :null
  const myTag=playerPaddleTag(s.lot)

  const seatsHtml=a.stage==='intermission'?'':(s.lot.seats??[]).map(seat=>seatBadge(s,seat)).join('')
  const hostNote=a.hostLine&&a.stage==='bidding'&&!done
    ?`<div class="host-bubble">主持：“${escapeText(a.hostLine)}”</div>`:''
  const noticeBar=a.roundNotice&&a.stage==='bidding'&&!done
    ?`<div class="round-notice">${escapeText(a.roundNotice)}</div>`:''

  let bottomHtml=''
  if(done){
    bottomHtml=`<div class="hammer-banner">${svg('auction')} ${empty?'流拍':'成交！'}</div>${fastButton()}`
  }else if(a.stage==='intermission'){
    bottomHtml=intermissionPanel(s)
  }else if(youPassed){
    bottomHtml=`<div class="bid-actions v8-bid-actions">
      <div class="turn-banner passed">已退出竞拍 · 可继续旁观</div>
      <div class="actions">${button('next','快进到落槌','fast-forward','dark')}</div>
    </div>`
  }else if(own&&!yourTurn){
    bottomHtml=`<div class="bid-actions v8-bid-actions">
      <div class="turn-banner leading">✨ 你（${myTag}号）当前领先 ${money(a.price)}，本轮无需加价</div>
    </div>`
  }else if(yourTurn){
    const canMin=canBid(s,min),canJump=canBid(s,jump)
    bottomHtml=`<div class="bid-actions v8-bid-actions">
      <div class="bid-meta">
        <span class="my-paddle-chip">${myTag} 你</span>
        <span class="turn-banner yours">轮到你 · 最低 ${money(min)}</span>
        <button type="button" class="own-quote glass" data-do="reinspect">回去看货</button>
        <button type="button" class="own-quote glass" data-do="notes">线索</button>
      </div>
      <div class="actions v8-bid-row">
        ${button('flag','不跟了','pass','dark','',!canPass(s))}
        ${button('auction',canMin?'出价 '+money(min):'积分不足','bid','gold bid','',!canMin)}
        ${button('bolt','加两档 '+money(jump),'jump','hot','',!canJump)}
      </div>
      <div class="custom-bid">
        <input id="custom-bid" type="number" min="${min}" max="${s.cash}" step="${s.lot.step}" value="${Math.min(s.cash,min)}" aria-label="自选出价">
        <button type="button" data-do="bid-custom" ${canMin?'':'disabled'}>自选出价</button>
      </div>
      <div class="haul-note">货运积分 CP 仅限本局虚构经营 · 够成交价即可出价，清运 ${money(s.lot.haulFee)} 结算扣除（不足记 0 CP）</div>
    </div>`
  }else{
    bottomHtml=`<div class="bid-actions v8-bid-actions">
      <div class="turn-banner waiting">等待对手出价…</div>
    </div>`
  }

  return `<div class="price-plate v8-price-plate ${done?'sold':''} ${own?'winning':''}">
      <div class="plate-top">
        <span class="round-chip">第 ${a.round} 轮</span>
        <span class="leader">${done?(own?'你拍下了':empty?'无人出价':rivalName(s.lot,a.leader)+' 拍下了'):leaderName}</span>
      </div>
      <b>${done&&empty?'流拍':money(a.price)}</b>
      ${s.targetPrice!==null?`<div class="target-strip" title="只有你能看到的心理价位">
        <i style="width:${pctTarget}%"></i>
        <em class="target-line" style="left:${Math.min(95,Math.round(s.targetPrice*100/Math.max(a.price,s.targetPrice)))}%"></em>
        <small>你的心理价 ${money(s.targetPrice)}</small>
      </div>`:''}
    </div>
    ${noticeBar}
    ${hostNote}
    ${seatsHtml}
    ${s.activeClueId?closeupCard(s,s.activeClueId):''}
    ${bottomHtml}`
}

function unpack(s){
  const info=countedUnpack(s)
  const p=info.current
  const pct=info.breakeven>0?Math.min(100,Math.round(info.revealedSale*100/info.breakeven)):100
  const end=info.count>=info.totalCount
  const valueTier=p?.isSurprise?'treasure':p?.salePrice>=300?'high':p?.salePrice>=100?'mid':'low'
  return `<div class="breakeven-wrap ${info.crossed?'crossed':''}">
      <div class="be-head">
        <span>回本线 <b>${money(info.breakeven)}</b><small>（成交+清运）</small></span>
        <span>已开 <b id="be-opened">${money(info.revealedSale)}</b>${info.crossed?' <em>已回本！</em>':''}</span>
      </div>
      <div class="be-bar"><i style="width:${pct}%"></i></div>
    </div>
    ${p?`<div class="v82-unpack-card tier-${valueTier}">
      <div class="uc-meta"><span class="rarity">${p.isSurprise?'隐藏珍品':escapeText(p.conditionLabel)}</span><small>${info.count} / ${info.totalCount}</small></div>
      <div class="uc-main">
        <strong>${escapeText(p.itemName)}</strong>
        <b class="pile-price" id="unpack-price" data-target="${p.salePrice}">${money(p.salePrice)}</b>
      </div>
      <small class="pile-note">${escapeText(p.packNote||'')} · 可拖拽微旋细看</small>
    </div>`:''}
    <div class="inventory-bottom v8-unpack-bottom">
      ${button(end?'check':'box',end?'看结算':'下一个货位','unpack-next','gold forward')}
      ${end?'':`<button type="button" class="text-link" data-do="unpack-all">全部揭晓 ${svg('next')}</button>`}
    </div>`
}

function settled(s){
  const r=latest(s),own=r.winner==='you',empty=r.winner==='none',end=s.history.length===rounds(s)
  const emo=r.emotion
  const headline=emo==='jackpot'?`这柜赚翻了！${signed(r.profit)}`
    :emo==='profit'?`稳稳赚到 ${signed(r.profit)}`
    :emo==='even'?'刚好回本'
    :emo==='loss'?`这柜亏了 ${money(Math.abs(r.profit))}`
    :empty?'这柜流拍了'
    :`你弃拍了。${rivalName(s.lot,r.winner)} ${money(r.price)} 买下，最后 ${signed(r.margin)}`

  const totalCost=r.totalCost??(r.price+r.haulFee)
  const roiBadge=own&&totalCost>0
    ?`<span class="roi-badge ${emo}">${r.profit>=0?'+':''}${Math.round(r.roi*100)}%（含清运）</span>`:''

  const contrastHtml=r.contrast
    ?`<div class="loss-contrast">
        <div><img src="${closeupArt(r.contrast.saw.visual,true)}" alt=""><small>你当时看到的</small><b>${escapeText(r.contrast.saw.text)}</b></div>
        <span class="arrow">→</span>
        <div><img src="${closeupArt(r.contrast.truth.visual,true)}" alt=""><small>它其实说明</small><b>${escapeText(r.contrast.truth.text)}</b></div>
      </div>`:''

  const bulletsHtml=(r.bullets??[]).map(b=>`<div class="recap-line">
    <span class="recap-ico">${b.icon}</span>
    <img src="${closeupArt(b.visual,true)}" alt="">
    <span>${escapeText(b.text)}</span>
  </div>`).join('')

  return `<div class="result-panel v8-result emo-${emo}">
    <div class="result-head">
      <span class="lot-tag">柜号 ${r.id}</span>
      ${roiBadge}
      <span class="rep-chip">${isBenchmarkCode(s.seed)?'标杆试玩':r.rep?'声望 +'+r.rep:'已记账'}</span>
    </div>
    <h1>${escapeText(headline)}</h1>
    <div class="v8-ledger">
      <div><span>卖出</span><b>${money(r.sale)}</b></div>
      <div><span>买入</span><b>${empty?'流拍':'−'+money(r.price)}</b></div>
      <div><span>清运</span><b>−${money(r.haulFee)}</b></div>
      ${empty?'':`<div class="sub-cost"><span>投入合计（买入+清运）</span><b>${money(totalCost)}</b></div>`}
      <div class="total"><span>${own?(r.profit>=0?'净赚':'亏了'):empty?'无交易':'对手盈亏'}</span>
        <b id="gain" data-units="${r.margin}" class="${r.margin>0?'plus':r.margin<0?'minus':''}">${empty?'—':signed(r.margin)}</b></div>
    </div>
    ${contrastHtml}
    <div class="recap-bullets">${bulletsHtml}</div>
    <div class="funds"><span>${own?'当前货运积分':'积分未变'} <b>${money(s.cash)}</b>${r.shortfall>0?'（不足抵扣清运，已记 0 CP）':''}</span>${target(s)?'目标 '+money(target(s)):''}</div>
    <div class="result-buttons">
      ${button('list','明细','review-'+(s.history.length-1),'dark')}
      ${button(end?'medal':'box',end?'查看总览':'下一柜','next','gold forward')}
    </div>
  </div>`
}

function complete(s,d){
  const earned=s.cash-funds(s)
  return `<div class="finish-panel v8-finish">
    <div class="trophy">${svg(isBenchmarkCode(s.seed)||s.cash>=target(s)?'crown':'medal')}</div>
    <h1>${rating(s)}</h1>
    <div class="finish-cash"><small>${isBenchmarkCode(s.seed)?'三柜结余':'本场净利'}</small>
      <b class="${earned>0?'plus':earned<0?'minus':''}">${isBenchmarkCode(s.seed)?money(s.cash):signed(earned)}</b></div>
    <p>${isBenchmarkCode(s.seed)?'三柜标杆已跑完，要不要进生涯试试随机柜？':`结余 ${money(s.cash)} / 目标 ${money(target(s))} · ${goalResult(s)}`}</p>
    <div class="final-lines">${s.history.map((r,i)=>`<button data-do="review-${i}">
      <small>0${i+1}</small><span>柜号 ${r.id}</span>
      <b class="${r.profit>0?'plus':r.profit<0?'minus':''}">${r.winner==='you'?signed(r.profit):r.winner==='none'?'流拍':'弃拍'}</b>
      ${svg('caret')}</button>`).join('')}</div>
    <div class="actions">
      ${button('gallery','生成战报','share','dark')}
      ${button('map','去拍卖场','venues','gold')}
    </div>
    <div class="foot">
      <span>挑战码 ${s.seed}</span>
      <nav aria-label="场次操作">
        <button data-do="home">${svg('home')} 主画面</button>
        <button data-do="retry">重玩本场 ${svg('repeat')}</button>
      </nav>
    </div>
  </div>`
}

export function layout(s,d){
  return ({
    title,manifest,opening:fastButton,inspect,auction,hammer:auction,unpack,settled,complete
  })[s.phase](s,d)
}
