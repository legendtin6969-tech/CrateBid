// v8.1 Menus, Settings (with Challenge Code folded in), Venues, Album, and Backup Import.
import {svg,brand} from './icons.js'
import {button,circle} from './controls.js'
import {timeline,review} from './review.js'
import {priceBookModal} from './pricebook.js'
import {targetPriceModal,notesModal} from './detective.js'
import {TYPES,RARITIES,ACCESSORIES,VENUES,VENUE_KEYS} from '../game/catalog.js'
import {money,ledgerText,target,funds,rounds,highScore,unlocked,nextHall,modeName,venueOf,isBenchmarkCode} from '../game/rules.js'
import {tapStatusText} from '../platform/taptap.js'
import {portrait} from '../world/portrait.js'

const line=(icon,text,detail,action,cls='')=>`<button class="menu-row ${cls}" data-do="${action}">
  ${svg(icon)}<span>${text}<small>${detail}</small></span>${svg('caret')}</button>`

function pause(s,d,saved){
  return `<div class="pause-title">${brand}</div>
    <div class="overview">
      <div>${target(s)?'积分目标':'模式'}<b>${target(s)?money(target(s)):'标杆试玩'}</b></div>
      <div>当前积分<b>${money(s.cash)}</b></div>
      <div>声望<b>${d.rep}</b></div>
    </div>
    ${button('play','继续游戏','resume','gold')}
    <div class="menu-list">
      ${line('book','公开价目册','通用市场行情区间','pricebook')}
      ${line('map','拍卖场地图','声望 '+d.rep+' · '+VENUE_KEYS.filter(k=>unlocked(d,k)).length+'/5 场地','venues')}
      ${line('medal','生涯路线','称号与经营纪录','timeline')}
      ${line('info','怎么玩','看货、查价、分轮举牌','how')}
      ${line('gear','设置与更多','音效、速度、挑战码与存档','preferences')}
    </div>
    <button class="home-link" data-do="home">${svg('home')} 返回主画面</button>
    <div class="save-state">${saved?'已保存在本机':'本局仅在当前页面保留'}</div>`
}

function help(){
  return `<h2>怎么玩</h2>
  <ol class="rules">
    <li><b>看货不限时</b>点柜里可疑物件凑近看特写；想查行情随时翻「价目」。</li>
    <li><b>心理价位</b>进竞拍前可以给自己拉一条参考线，别人看不到。</li>
    <li><b>分轮出价</b>每轮大家依次出价或不跟了。领先的人不用自己抬价。</li>
    <li><b>轮间消息</b>没成交前主持人会亮新证据或卖家传闻，看完再进下一轮。</li>
    <li><b>逐柜开箱</b>便宜的先开，回本线过了会亮一下。账就三行：卖出 − 买入 − 清运。</li>
  </ol>
  ${button('play','明白了','resume','gold')}`
}

function preferences(d,home,saved){
  const q={auto:'自动',low:'流畅',high:'精细'}
  return `<h2>设置与更多</h2>
    <div class="toggle-row"><b>游戏音效</b><button data-do="sound" role="switch" aria-label="游戏音效" aria-checked="${d.sound}" class="toggle"></button></div>
    <div class="toggle-row"><b>音量</b><input id="volume" type="range" min="0" max="100" value="${Math.round(d.volume*100)}" aria-label="游戏音量"></div>
    <div class="toggle-row"><b>触感反馈</b><button data-do="vibration" role="switch" aria-label="触感反馈" aria-checked="${d.vibration}" class="toggle"></button></div>
    <div class="toggle-row"><b>演出速度</b><button data-do="speed" class="speed-toggle">${d.speed}×</button></div>
    <div class="toggle-row"><b>动态特效</b><button data-do="motion" role="switch" aria-label="动态特效" aria-checked="${d.motion}" class="toggle"></button></div>
    <div class="toggle-row"><b>画质</b><div class="tabs">${Object.entries(q).map(([k,v])=>`<button data-do="quality-${k}" class="${d.quality===k?'on':''}">${v}</button>`).join('')}</div></div>
    <div class="toggle-row"><b>字号</b><div class="tabs"><button data-do="font-normal" class="${(d.fontScale??'normal')==='normal'?'on':''}">正常</button><button data-do="font-large" class="${d.fontScale==='large'?'on':''}">放大</button></div></div>
    <div class="toggle-row"><b>色觉辅助</b><button data-do="colorblind" role="switch" aria-label="色觉辅助" aria-checked="${Boolean(d.colorBlind)}" class="toggle"></button></div>
    <div class="menu-list compact-more">
      ${line('paddle','挑战码 / 标杆','输入挑战码重玩同一组柜子','start-menu')}
      ${line('gallery','宝藏图鉴','已收录 '+Object.keys(d.collection??{}).length+'/'+Object.keys(TYPES).length,'book')}
      ${line('info','隐私与合规说明','仅本地存档、CP 积分与 AI 说明','privacy')}
      ${line('medal','适龄提示（12+）','查看适龄提示与健康游戏说明','age-rating')}
      <button class="menu-row" data-do="tap-login">${svg('paddle')}<span>TapTap 账号<small id="tap-login-status">${tapStatusText()}</small></span>${svg('caret')}</button>
    </div>
    <div class="backup-panel">
      <b>本机存档</b><span>声望 ${d.rep} · 图鉴 ${Object.keys(d.collection??{}).length}/${Object.keys(TYPES).length}</span>
      <div class="actions">${button('save','导出存档','export-save','dark')}${button('up','导入存档','import-save','dark')}</div>
      <input type="file" id="backup-file" accept=".json,application/json" hidden>
      <small id="save-hint" role="status">${saved?'存档保存在本机。':'请导出备份再离开。'}</small>
    </div>
    ${button('check','完成',home?'resume':'pause','gold')}`
}

function backupPreview(current,next){
  const line=d=>`声望 ${d.rep} · 图鉴 ${Object.keys(d.collection??{}).length}/${Object.keys(TYPES).length} · 已拍 ${d.trips} 场`
  const refunds=next.migratedRefunds?.length?`<small>已安全登记 ${next.migratedRefunds.length} 笔旧版未结算退款。</small>`:''
  return `<h2>确认导入存档？</h2>
    <div class="backup-preview"><b>本机进度</b><span>${line(current)}</span>
    <b>导入后</b><span>${line(next)}</span>${refunds}</div>
    <p>导入会替换本机进度与设置。想保留现有记录，请先返回导出。</p>
    <div class="actions">${button('back','返回','preferences','dark')}${button('check','确认替换','load-save','gold')}</div>`
}

function startMenu(){
  return `<h2>挑战码</h2>
    <p>输入战报上的挑战码复现同场货物，或直接玩三柜标杆。</p>
    <label for="seed">挑战码</label>
    <div class="seed-box"><input spellcheck="false" id="seed" type="text" inputmode="text" placeholder="如 DEMO01" maxlength="16" autocomplete="off" autocapitalize="characters"><button data-do="seed">进入</button></div>
    <div id="invalid" role="alert"></div>
    ${button('play','标杆三柜试玩','demo','gold','租退 · 车行 · 照相馆')}
    ${button('repeat','随机开局','random','dark','同场地换一组货柜')}`
}

function venues(d){
  const next=nextHall(d),n=VENUES[next]
  return `<h2>拍卖场地图</h2>
    <div class="career-track"><b>${svg('star')} 声望 ${d.rep}</b>${n?'距'+n.name+'还差 '+(n.rep-d.rep):'全部场地已解锁'}</div>
    <div class="venue-list">${VENUE_KEYS.map((k,i)=>{
      const v=VENUES[k],open=unlocked(d,k)
      return `<button class="venue venue-${i} ${open?'':'locked'}" data-do="site-${k}" ${open?'':'disabled'}>
        <span class="venue-art">${svg(['box','map','anchor','gallery','crown'][i])}</span>
        <span><b>${v.name}</b><small>${v.desc}</small><small>初始积分 ${money(v.funds)} → 目标 ${money(v.goal)} · ${v.rounds} 柜${d.records?.[k]?' · 最佳 '+money(d.records[k]):''}</small></span>
        <em>${open?svg('caret'):svg('lock')+v.rep}</em></button>`}).join('')}</div>
    <div class="side-shows">
      ${button('play','标杆三柜','demo','dark','租退·车行·照相馆')}
      ${button('anchor','生涯路线','timeline','dark','9 枚称号')}
    </div>`
}

function album(d){
  const entries=Object.entries(TYPES)
  const count=Object.keys(d.collection??{}).length
  return `<div class="album-head"><h2>宝藏图鉴</h2><b>${count} / ${entries.length}</b></div>
    <div class="album-stats">拿下 ${d.wins} 柜 · 单柜最高净利 ${money(d.biggest)}</div>
    <div class="album-grid">${entries.map(([k,t])=>{
      const r=d.collection?.[k]
      return `<button class="collectible ${r?RARITIES[r.grade].class:'locked'}" data-do="item-${k}">
        <img draggable="false" data-kind="${k}" data-grade="${r?.grade??3}" alt="${t.category}"><b>${r?t.name:t.category}</b>
        ${r?`<small>${RARITIES[r.grade].name} · ${r.marks.length}/4</small>`:`<small>${svg('lock')} 未获得</small>`}
      </button>`
    }).join('')}</div>`
}

function details(d,world,selection){
  const [k,chosen]=selection.split('-')
  const r=d.collection?.[k],t=TYPES[k]
  if(!t)return '<h2>未找到</h2>'
  const grade=r?.marks.includes(Number(chosen))?Number(chosen):r?.grade
  return `<div class="details ${r?RARITIES[grade].class:'locked'}">
    <img draggable="false" src="${portrait(world,k,grade??3)}" alt="${t.category}"/>
    <h2>${r?t.name:t.category}</h2>
    <p>${t.detail}</p>
    ${r?`<p>累计 ${r.count} 次 · 最高售价 ${money(r.best)}</p>`:''}
  </div>`
}

export function menu(kind,game,world,pending,saved,uiState={}){
  const d=game.data,s=game.s,home=s.phase==='title'
  if(kind==='pricebook')return priceBookModal(s.role,uiState.pbGroup??'全部',uiState.pbQuery??'')
  if(kind==='target-price')return targetPriceModal(s)
  if(kind==='notes')return notesModal(s)
  const content={
    pause:()=>pause(s,d,saved),
    book:()=>album(d),
    timeline:()=>timeline(d),
    venues:()=>venues(d),
    how:()=>help(),
    'age-rating':()=>`<h2>适龄提示（12+）</h2>
      <p>1. 本游戏为 3D 模拟经营与物证推理游戏，适用于年满 12 周岁及以上的用户，建议未成年人在家长监护下体验。</p>
      <p>2. 本游戏仅使用虚构游戏资源「货运积分 CP」，无充值、广告、兑现、转赠、交易或实物奖励，不包含真实赌博玩法。</p>
      <p>3. 画面为卡通风格 3D 仓库与道具，无血腥、恐怖、色情或不良诱导内容；支持随时暂停、退出并保存本机进度。</p>
      <p>4. 游戏不含联机社交、语音或公屏聊天。</p>
      ${button('check','知道了',home?'resume':'preferences','gold')}`,
    privacy:()=>`<h2>隐私与合规说明</h2>
      <p><strong>数据存储：</strong>当前版本仅将游戏进度与偏好保存在您的设备本地（localStorage），不向任何外部服务器上传个人身份、定位、剪贴板、通讯录或广告标识符。</p>
      <p><strong>虚拟积分说明：</strong>「货运积分 CP」仅用于本局虚构经营推理与结算，不可充值、兑现、转让或与现实资产挂钩。</p>
      <p><strong>AI 生成内容披露：</strong>游戏内 11 名 3D 人物角色模型基于腾讯混元 3D（Hunyuan3D-2.1）社区许可生成并经人工绑定/减面处理，仅在中国大陆境内合规复核范围使用；场景、道具与音效均为原创程序生成。</p>
      <p><strong>第三方组件：</strong>Three.js（MIT License）。</p>
      <p><strong>反馈渠道：</strong>[待开发者提审前填入真实联系邮箱 / TapTap 论坛]</p>
      <p><strong>无商业化：</strong>本版本不含支付入口、广告 SDK、概率开箱或诱导追损机制。</p>
      ${button('check','我已了解',home?'resume':'preferences','gold')}`,
    preferences:()=>preferences(d,home,saved),
    'start-menu':()=>startMenu(),
    import:()=>backupPreview(d,pending.backup),
    confirm:()=>`<h2>开始新一局？</h2><p>进入${modeName({seed:pending.seed,mode:pending.mode,venue:venueOf(pending.seed)})}会替换当前进度，声望和图鉴保留。</p><div class="actions">${button('back','返回','resume','dark')}${button('play','开始','confirm-new','gold')}</div>`,
    share:()=>`<h2>本场战报</h2><div id="poster">正在制作战报…</div><div class="actions">${button('copy','复制文字','copy','dark')}${button('save','保存图片','download','gold')}</div><div id="copy-status"></div>`,
    text:()=>`<h2>分享战报</h2><textarea readonly id="summary-text">${ledgerText(s)}</textarea><p>选中文字即可复制。</p>${button('check','完成','resume','gold')}`
  }
  const item=kind.startsWith('item-'),trace=kind.startsWith('review-')
  const parent=item?'book':!home&&['how','preferences','start-menu'].includes(kind)?'pause':''
  return `<div class="shade" data-do="resume"></div>
    <section class="sheet sheet-${item?'item':trace?'review':kind}" role="dialog" aria-modal="true" aria-label="菜单">
      ${circle('close','关闭','resume','close')}${parent?circle('back','返回',parent,'prev'):''}
      ${item?details(d,world,kind.slice(5)):trace?review(s,Number(kind.slice(7))):content[kind]()}
    </section>`
}
