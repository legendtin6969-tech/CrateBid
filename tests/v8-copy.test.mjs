import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildBenchmarkLot} from '../src/content/benchmarks.js'
import {CONDITION_CLUES,EXTERIOR_CLUES,DECOY_CLUES,SPECIFIC_RUMORS,PROTOTYPES} from '../src/content/prototypes.js'
import {HOST_LINES,ROLE_VOICES,LATE_ROUND_LINES,SHOCK_DOWN_BID_LINES} from '../src/content/voices.js'

const BANNED_AI_ESE=['综合研判','价值链条','独立证据支持','进一步明确','顺利达成','未达到盈利目标','预计具有较高的']
const BANNED_CHASING=['翻本','差一点','马上再来','最后一次机会']

function checkText(text,where){
  for(const w of BANNED_AI_ESE)assert.equal(text.includes(w),false,`AI-ese "${w}" in ${where}: ${text}`)
  for(const w of BANNED_CHASING)assert.equal(text.includes(w),false,`Chasing-loss "${w}" in ${where}: ${text}`)
}

test('voices, benchmarks, and prototype clues contain zero AI-ese or chasing-loss phrasing',()=>{
  for(const [k,lines] of Object.entries(HOST_LINES)){
    for(const l of lines)checkText(l,'HOST_LINES.'+k)
  }
  for(const [role,obj] of Object.entries(ROLE_VOICES)){
    for(const [k,lines] of Object.entries(obj)){
      if(Array.isArray(lines))for(const l of lines)checkText(l,`${role}.${k}`)
    }
  }
  for(const k of ['A','B','C']){
    const lot=buildBenchmarkLot(k)
    for(const c of lot.clues){
      checkText(c.shortText,`Bench${k}.${c.id}`)
      assert.ok(Array.from(c.shortText).length<=16,`Clue too long: ${c.shortText}`)
    }
  }
  for(const [tier,cats] of Object.entries(CONDITION_CLUES)){
    for(const [cat,lines] of Object.entries(cats)){
      for(const l of lines){
        checkText(l,`${tier}.${cat}`)
        assert.ok(Array.from(l).length<=16,`Template too long (${tier}.${cat}): ${l}`)
      }
    }
  }
  for(const [k,lines] of Object.entries(DECOY_CLUES)){
    for(const l of lines)checkText(l,'DECOY.'+k)
  }
  for(const [k,lines] of Object.entries(LATE_ROUND_LINES)){
    for(const l of lines)checkText(l,'LATE_ROUND_LINES.'+k)
  }
  for(const l of SHOCK_DOWN_BID_LINES){
    checkText(l,'SHOCK_DOWN_BID_LINES')
    assert.doesNotMatch(l,/先收手|放手|我撤|不追|不跟|退出|算了/,`Bid line contains exit word: ${l}`)
  }
  for(const [cat,lines] of Object.entries(SPECIFIC_RUMORS)){
    for(const l of lines){
      checkText(l,`SPECIFIC_RUMORS.${cat}`)
      assert.equal(l.includes('硬货'),false,`Generic hard-goods rumor banned: ${l}`)
      assert.ok(Array.from(l).length<=16,`Specific rumor too long (${cat}): ${l}`)
    }
  }
  const BANNED_UNOBSERVABLE=['里头拆空了','里头没有快门','游丝缠死','主板换过杂牌']
  for(const [tier,cats] of Object.entries(CONDITION_CLUES)){
    for(const [cat,lines] of Object.entries(cats)){
      for(const l of lines){
        for(const u of BANNED_UNOBSERVABLE)assert.equal(l.includes(u),false,`Unobservable claim "${u}" in ${tier}.${cat}: ${l}`)
      }
    }
  }
  const layoutCode=readFileSync('src/ui/layout.js','utf8')
  assert.ok(/v8\.[56]/.test(layoutCode),'Title version tag must be v8.5 or v8.6')
  for(const [tier,cats] of Object.entries(EXTERIOR_CLUES)){
    for(const [cat,lines] of Object.entries(cats)){
      for(const l of lines){
        checkText(l,`EXTERIOR.${tier}.${cat}`)
        assert.ok(Array.from(l).length<=16,`Exterior clue too long (${tier}.${cat}): ${l}`)
      }
    }
  }
  // v8.4 P1: zero spoiler phrases in all 18 career variant manifests!
  const BANNED_SPOILERS=['待修老车','整件好货','薄壳保险柜','过期胶卷','泡水损失','留下一地散件','好家伙','仿印摆画','坏机','破损件堆','错发件','珍品','真品']
  for(const p of PROTOTYPES){
    for(const vr of p.variants){
      for(const txt of [vr.name,vr.story,vr.extraNote||'']){
        checkText(txt,`variant.${vr.id}`)
        for(const s of BANNED_SPOILERS){
          assert.equal(txt.includes(s),false,`Spoiler "${s}" in ${vr.id}: ${txt}`)
        }
      }
    }
  }
})

test('UI and content modules contain zero banned AI-ese, chasing-loss, real currency, or gambling phrasing',()=>{
  for(const file of [
    'src/ui/layout.js','src/ui/detective.js','src/ui/review.js','src/ui/menu.js',
    'src/ui/pricebook.js','src/ui/icons.js','src/ui/poster.js',
    'src/content/pricebook.js','src/content/benchmarks.js','src/content/voices.js',
    'src/content/prototypes.js','src/game/cases.js','src/game/catalog.js',
    'src/game/rules.js','src/game/milestones.js'
  ]){
    const code=readFileSync(file,'utf8')
    checkText(code,file)
    assert.doesNotMatch(code,/\$\d|¥|RMB|USDT|美钞|钞票|真金白银|赌博玩法以外|现金|筹码|押注|赢钱|暴富|发财|捞一笔|回血|美元|人民币|本金|资金目标|当前资金|资金不足/,`Real currency or gambling phrasing in ${file}`)
  }
  const casesCode=readFileSync('src/game/cases.js','utf8')
  assert.ok(casesCode.includes('CP'),'money() must format CP virtual cargo points')
  const catalogCode=readFileSync('src/game/catalog.js','utf8')
  assert.ok(catalogCode.includes('判断失误会减少本局货运积分'),'Vault venue desc must use CP points wording')
  assert.equal(catalogCode.includes('真金白银'),false,'Vault venue desc must not contain 真金白银')
  const layoutCode=readFileSync('src/ui/layout.js','utf8')
  assert.ok(layoutCode.includes('12+'),'Title must include 12+ age rating badge')
  assert.ok(layoutCode.includes('货运积分')||layoutCode.includes('CP'),'Title must state CP virtual points')
})

test('R4 generated career document clues preserve full item names without truncation',async()=>{
  const {generateLot}=await import('../src/game/lot-gen.js')
  let checked=0
  for(const code of ['YARDR1T00X','YARDHGFEDCBA98','YARD2ZYXWVUTSR','YARDYXWVUTSRQP','YARDRQPNMLKJHG']){
    const lot=generateLot(code,0,[])
    for(const c of lot.clues.filter(x=>x.phase==='round1'&&(x.source==='旧维修工单'||x.source==='仓管寄存存根'||x.source==='入库过磅单'))){
      const pile=lot.piles.find(p=>p.id===c.pileId)
      if(pile){
        assert.ok(c.shortText.includes(pile.label),`Document clue "${c.shortText}" truncates pile label "${pile.label}" in ${code}`)
        assert.equal(c.shortText.includes('·'),false,`Document clue "${c.shortText}" uses clipped middle-dot form`)
        checked++
      }
    }
  }
  assert.ok(checked>=3,`Expected >=3 procedural document clues checked, got ${checked}`)
})

test('R5 tutorial banner distinguishes benchmark demo vs formal career and uses 货运积分 aria-label',async()=>{
  const {tutorialBanner}=await import('../src/ui/detective.js')
  const {upper}=await import('../src/ui/layout.js')
  const demoHtml=tutorialBanner({seed:'DEMO01',tutorialDone:false,tutorialStep:0})
  assert.ok(demoHtml.includes('不计入正式生涯'),`Demo tutorial must note non-career: ${demoHtml}`)
  const careerHtml=tutorialBanner({seed:'YARDR4T01X',tutorialDone:false,tutorialStep:0})
  assert.ok(careerHtml.includes('计入生涯进度'),`Career tutorial must state career tracking: ${careerHtml}`)
  assert.equal(careerHtml.includes('不计入'),false,`Career tutorial must NOT say 不计入: ${careerHtml}`)
  assert.equal(careerHtml.includes('试玩'),false,`Career tutorial must NOT say 试玩: ${careerHtml}`)
  const upperHtml=upper({phase:'inspect',cash:1500},{sound:true})
  assert.ok(upperHtml.includes('aria-label="货运积分 1,500 CP"'),`Cash aria-label must use 货运积分: ${upperHtml}`)
  assert.equal(readFileSync('src/ui/layout.js','utf8').includes('余额'),false,'layout.js must not contain 余额')
  assert.equal(readFileSync('src/main.js','utf8').includes('余额'),false,'main.js must not contain 余额')
})
