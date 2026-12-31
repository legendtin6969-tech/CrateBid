// Public remarks depend on the bidder's impression and the bidding so far.
// No goods, serial number, authenticity result or sealed value is consulted.
export const VOICES={
  trader:{
    temper:'好胜',open:'我先开个价！',expert:'整批走货，我接。',doubt:'按旧货价算。',leap:'省点工夫，加两档！',
    reply:'比比谁口袋深？',near:'得留点赚头。',follow:['我店里摆得下！','再添一口！','有买主等着呢。']
  },
  scholar:{
    temper:'审慎',open:'箱唛我记下了。',expert:'这门工艺我熟。',doubt:'来历存疑。',leap:'两档，算我的。',
    reply:'我有我的判断。',near:'不能再往上了。',follow:['容我再跟一次。','先别急着落槌。','我又核了一遍。']
  },
  mechanic:{
    temper:'直爽',open:'行，我接手！',expert:'这活我能修。',doubt:'拆件也能用。',leap:'连加两档！',
    reply:'吓不走我！',near:'还得留修理钱。',follow:['我有一套工具！','还能接着干！','抬一档，走！']
  },
  restorer:{
    temper:'沉稳',open:'慢慢来，我跟。',expert:'这手艺还在。',doubt:'只算材料钱。',leap:'我多出两档。',
    reply:'我不赶时间。',near:'得算上工时。',follow:['老东西值得留。','工时我算过了。','我还能再添点。']
  },
  technician:{
    temper:'胆大',open:'我来试试！',expert:'零件我能配。',doubt:'拆开也能卖。',leap:'两档，一起上！',
    reply:'我还想试一把！',near:'备件也要钱。',follow:['说不定能救活！','我有办法。','再来一档！']
  },
  photographer:{
    temper:'念旧',open:'等等，算我一个。',expert:'这成色我见过。',doubt:'我只收个念想。',leap:'我加两档。',
    reply:'我还没放手呢。',near:'还得留胶卷钱。',follow:['先别落槌呀。','这柜我舍不得。','让我再跟一手。']
  },
  horologist:{
    temper:'严谨',open:'算好了，我出。',expert:'我认这道刻纹。',doubt:'我有点拿不准。',leap:'两档，算得过。',
    reply:'我的账没变。',near:'一分也得算。',follow:['再加，正好。','还在预算内。','我再跟一档。']
  },
  curator:{
    temper:'果断',open:'我先留个位置。',expert:'我的展厅缺它。',doubt:'展出还得再看。',leap:'我提两档。',
    reply:'我有我的安排。',near:'还要留布展费。',follow:['展期可不等人。','再争取一次。','我接着出。']
  },
  jeweler:{
    temper:'执着',open:'我也有兴趣。',expert:'这份工值钱。',doubt:'我按料价收。',leap:'加两档，别拖了。',
    reply:'我还要再跟。',near:'工钱也得算。',follow:['还差一点。','我的牌还举着。','再添一档。']
  },
  salvager:{
    temper:'性急',open:'车在外面等着！',expert:'运杂费我算过。',doubt:'运费都够呛。',leap:'赶船，加两档！',
    reply:'车都叫来了！',near:'得留趟车钱。',follow:['快点，我跟！','我直接拉走。','码头快关门了！']
  }
}

const approaches={
  bluff:['看这来路，稀罕！','这柜怕有硬货。','我认识的买家抢着要。'],
  downplay:['还没算搬运呢。','旧箱能值几个钱？','这么一摞，难出手。'],
  doubt:['临时换手？再想想。','这批我没看准。','运费怕是省不了。']
}
const point={
  trader:'整批好卖些。',scholar:'单据也会过时。',mechanic:'得算拆修的工。',restorer:'磕了就难办。',
  technician:'拆开也有销路。',photographer:'最怕里头返潮。',horologist:'得对得上年代。',curator:'还得看出处。',
  jeweler:'镀层可瞒不住。',salvager:'去皮再谈分量。'
}
export const INTENTS={honest:'直说',bluff:'夸大',downplay:'压低预期',doubt:'犹豫',silent:'观望'}
export function remarks(id,known,thought,level,rng){
  const choose=a=>a[Math.floor(rng()*a.length)]
  const {believedReal,checked,readCraft,premium}=thought
  const opinion=readCraft?'刻痕我看了两遍。':checked?'得认最后的签。':premium?'投过保，值得瞧瞧。':known[2]?'旁边还有一小箱。':point[id]
  const roll=rng(),bias=ROLES_BLUFF[id]+level*.021
  const intent=roll<.115?'silent':roll<.115+bias?(believedReal?'downplay':'bluff'):roll<.39+bias*.5?'doubt':'honest'
  const custom=intent==='bluff'&&premium?'看保单，这批抢手！':intent==='downplay'&&known[1]?'有签也不一定真。':
    intent==='doubt'&&known.transfer?'这交接单，唔……':null
  const phrase=intent==='silent'?'':intent==='honest'?opinion:custom??choose(approaches[intent])
  const offset=Math.floor(rng()*3)
  return {intent,phrase,offset}
}
const ROLES_BLUFF={trader:.35,scholar:.06,mechanic:.10,restorer:.09,technician:.29,photographer:.11,horologist:.05,curator:.22,jeweler:.24,salvager:.27}

export function bidderLine(style,auction,seat,step){
  const v=VOICES[style.role]
  const prior=auction.log?.filter(x=>x.seat===seat).length??Math.max(0,auction.seq-1)
  if(style.intent==='silent'||prior>2&&(prior+style.offset)%3!==0)return ''
  if(!prior&&style.phrase&&!auction.spoken?.includes(seat))return style.phrase
  if(auction.leap)return v.leap
  if(auction.caps[seat]-auction.price<step)return v.near
  if(auction.jumped&&prior===1)return v.reply
  if(prior===0)return !style.believedReal?v.doubt:style.specialist?v.expert:v.open
  return v.follow[(prior+(style.offset??0))%v.follow.length]
}

// Each line is conditional on a detail this particular buyer has seen.
// A buyer can talk up the mark or play down the risk without knowing what
// is behind the cover. Never substitute the player's observations here.
const pitches={
  trader:'这批我一早就有人订。',scholar:'有人专收这批次。',mechanic:'修配厂正缺这批！',
  restorer:'老料现在难收了。',technician:'这批拆散了都抢手！',photographer:'错过这批可难找。',
  horologist:'这种工，行家在等。',curator:'展厅都在打听这批。',jeweler:'单这工钱都值了。',salvager:'下家都排到码头了！'
}
const talkTopics=[
  [f=>f.transfer?.text.includes('冲击签变红'),['冲击签红了。','磕一下，更像旧货！','红签一亮，难卖了。','撞过？我再想想。']],
  [f=>f.transfer?.text.includes('修理回执')&&f[0]?.short.includes('旧照'),['旧照和修单差了几天。','有人肯修，底子好！','修过就掉价。','修过几回了？']],
  [f=>f.transfer?.short.includes('换封'),['我记了新封号。','特地换封，讲究！','换手就说不清了。','这封换得急啊。']],
  [f=>f.transfer?.short.includes('回用'),['这是个周转箱。','老箱子，难得啊！','木头比货还老。','又是借来的箱子？']],
  [f=>f[3]?.short.includes('封蜡'),['封蜡把纹样压住了。','还留着蜡，够稀罕！','蜡下边谁看得清。','蜡底下还有什么？']],
  [f=>f[2]?.text.includes('防震'),['侧箱里还有软垫。','小盒才值钱！','垫得厚，分量虚。','垫这么厚做什么？']],
  [f=>f.transfer?.text.includes('红蜡'),['这票要两个人签。','双签的可不多啊！','签两回又怎样？','两个人签收？']],
  [f=>f.waybill?.text.includes('投保'),['有张保单附页。','保过的，我敢收！','投过保也难出手。','保单保的哪一件？']],
  [f=>f[1]&&(f.transfer||f.waybill),['我抄了签号。','这批号有人追！','印个号能多难？','最后一笔谁签的？']],
  [f=>f[0]?.title==='橡胶弧边',['我只看见一圈胶边。','这花纹我收过，抢手！','废胶皮也占分量。','那圈纹路有点浅。']]
]
export function tableTalk(id,known,strategy,rng,recent=[]){
  const index=['honest','bluff','downplay','doubt'].indexOf(strategy.intent)
  if(index<0)return ''
  const unused=line=>line&&!recent.includes(line)
  const options=talkTopics.filter(([seen])=>seen(known)).map(([,lines])=>lines[index]).filter(unused)
  if(options.length&&rng()<.77)return options[Math.floor(rng()*options.length)]
  const natural=index===1?pitches[id]:index===2&&rng()<.5?VOICES[id].doubt:strategy.phrase
  const other=approaches[strategy.intent]??[point[id],'我得再看一眼。','让别人先说吧。']
  return [natural,...options,strategy.phrase,...other].find(unused)??natural
}
