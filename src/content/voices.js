// Natural, colloquial Chinese dialogue for the independent host and 10 buyers.
// Zero AI-ese, zero invented unseen items, zero leaked truth or hidden caps.

export const HOST_LINES = {
  opening: [
    '开门了，{reserve}起。谁先举牌？',
    '{source}清出来的柜子，{reserve}起拍，请出价。',
    '规矩不变，{reserve}起步，加一档{step}。谁开个头？',
    '看好了就举牌，{reserve}起。'
  ],
  cold: [
    '没人开价？再瞅瞅柜里的东西。',
    '安静啊，{reserve}没人接？',
    '真没人想拿？过会儿可就流拍了。'
  ],
  intermissionFact: [
    '先停一下，刚翻出一条实在消息。',
    '等会儿，场里新添了份东西，大家过过眼。',
    '下一轮之前，先把这个亮给各位看。',
    '刚核对完一份单据，各位重新掂量。'
  ],
  intermissionRumor: [
    '对了，卖家捎了句话，真假你们自己辨。',
    '顺带听一嘴外头传的，我可没法担保。',
    '旧货主那边放了风，信不信由你们。'
  ],
  intermissionEmpty: [
    '没有新消息了，目前{price}，继续。',
    '证据都亮完了，现在{price}，谁还跟？',
    '没新料可翻了，{price}，接着叫价。'
  ],
  jump: [
    '{price}！{name}一下抬了两档。',
    '好家伙，{name}加两档喊到{price}！'
  ],
  jumpBig: [
    '{price}！{name}一口气抬了{steps}档！',
    '好家伙，{name}直接把价抬到了{price}！',
    '{price}！{name}连加{steps}档，直接喊到{price}。'
  ],
  jumpCustom: [
    '{price}！{name}直接把价喊到了{price}。',
    '好家伙，{name}自选出到{price}！'
  ],
  hammerSold: [
    '都没人跟了，{price}成交！',
    '落槌！{price}，归{name}。',
    '就剩{name}一人，{price}拿下！'
  ],
  hammerUnsold: [
    '今天没人要？那就流拍。',
    '全员放手，这柜流拍。'
  ]
}

export const INTENTS = {
  honest: '直说',
  bluff: '夸大',
  downplay: '压低',
  watch: '观望'
}

export const ROLE_VOICES = {
  trader: {
    temper: '爱夸大',
    look: ['这批摆店里应该好卖。', '我看柜里还有能走量的。', '东西看着杂，得挑着算。'],
    raise: ['再添一口，别磨蹭。', '我店里正缺这路货。', '行，我再跟一手。'],
    jump: ['省点工夫，加两档！', '直接抬了，谁接？'],
    pass: ['行，让你。', '再高没赚头了，我撤。'],
    hesitate: ['哎，这价格有点悬。', '得留点本钱吧。'],
    bluff: ['好货可不等人，抢啊！', '这柜稳得很，别犹豫。'],
    downplay: ['看着也就那么回事。', '破烂堆里能淘出啥？'],
    shockUp: ['咦，这票有点意思，我得再算算。', '还真不能小看，先跟一手。'],
    shockDown: ['嘶……才这点分量？亏我刚才眼热。', '行吧，算我看走眼了。']
  },
  scholar: {
    temper: '审慎',
    look: ['单据年代我先记下了。', '得先看工艺对不对路。', '外箱好看没用，看里头。'],
    raise: ['我再核一遍，跟一手。', '还在我心里价位内。', '先别急着落槌。'],
    jump: ['两档，算我的。', '这门工我认，加两档。'],
    pass: ['来历没坐实，我放手。', '到线了，恭喜。'],
    hesitate: ['嗯……这处有点对不上。', '容我再想想。'],
    bluff: ['老工味道还挺正。', '值得留心。'],
    downplay: ['年代存疑，先按保守价。', '细节还没对全。'],
    shockUp: ['这份凭据一出来，局势变了。', '编号能对上，我得加码。'],
    shockDown: ['既已证伪，那就不必恋战了。', '确实是我多虑。']
  },
  mechanic: {
    temper: '直说',
    look: ['得算拆修的工时。', '能转的东西才算数。', '先看承重和锈斑。'],
    raise: ['修修还能用，我跟。', '工具钱我算进去了。', '抬一档，走！'],
    jump: ['连加两档！', '这活我接了，加两档。'],
    pass: ['修起来太费工夫，算了。', '到我的线了，不追。'],
    hesitate: ['要是坏透了就亏工钱。', '再看一眼成色。'],
    bluff: ['铁家伙结实着呢！', '我闭着眼都能修好。'],
    downplay: ['锈成这样，废铁价。', '修好工时比货贵。'],
    shockUp: ['抽屉看着还算规整，我再试一口。', '这下有点意思了，算我一个。'],
    shockDown: ['这秤轻了不少，我先收手。', '轻飘飘的，果然不太对劲。']
  },
  restorer: {
    temper: '沉稳',
    look: ['磕碰能补，泡水难救。', '看木纹接缝最准。', '老东西经得住修。'],
    raise: ['补补还能卖，我跟。', '工时我算过了。', '我再添一口。'],
    jump: ['这底子不错，加两档。', '好料不多见，抬两档。'],
    pass: ['工时不划算，让给你们。', '不赶这个热闹，我退。'],
    hesitate: ['边角起皮的话就麻烦了。', '得再掂量下工钱。'],
    bluff: ['底子还是老底子。', '收拾出来准漂亮。'],
    downplay: ['看着修起来费劲。', '漆面怕是保不住。'],
    shockUp: ['保存比想象中好多了。', '这成色可以多留一口气。'],
    shockDown: ['都泡霉了，神仙难救。', '彻底没救，我撤。']
  },
  technician: {
    temper: '胆大',
    look: ['接线全不全得细看。', '实在不行拆件卖。', '壳子旧不要紧，看芯。'],
    raise: ['零件我能配，我跟。', '说不定能救活，再来！', '备件价我认了。'],
    jump: ['两档，一起上！', '我看行，直接抬两档。'],
    pass: ['拆开也回不了本，撤。', '再高不划算，算了。'],
    hesitate: ['这玩意儿坏哪儿不好说。', '先观望一轮。'],
    bluff: ['通电说不定就亮了！', '里面的芯值钱。'],
    downplay: ['线都断了，按废件算。', '多半只剩个空壳。'],
    shockUp: ['真家伙露面了？得跟一手！', '这下可不能放过了。'],
    shockDown: ['果然是假壳，没意思。', '算了，不趟浑水。']
  },
  photographer: {
    temper: '念旧',
    look: ['受潮发霉最伤品相。', '光看外壳容易走眼。', '我只关心有没有真货。'],
    raise: ['我再跟一手。', '这柜我舍不得放。', '还能搏一把，我出。'],
    jump: ['难得碰上，加两档！', '好成色，抬两档。'],
    pass: ['超预算了，恭喜。', '品相不值这个价，我退。'],
    hesitate: ['怕里头受潮了。', '我先听听你们怎么喊。'],
    bluff: ['这机子韵味难得。', '品相我还挺喜欢。'],
    downplay: ['怕是长霉了。', '摆橱窗的货，别抱太大希望。'],
    shockUp: ['这票有点意思，我得再看看。', '嗯……这组号挺耐人寻味，先跟一手。'],
    shockDown: ['看着不太对劲，我先稳一稳。', '算了，这处我拿不准，先退。']
  },
  horologist: {
    temper: '严谨',
    look: ['序号和铭牌得对得上。', '一分一毫都得算清楚。', '仿品再亮也不值钱。'],
    raise: ['还在我账上。', '算得过，我跟。', '再加一档，正好。'],
    jump: ['对版了，加两档。', '账算明白，抬两档。'],
    pass: ['不对版，我收手。', '没留够余地，撤了。'],
    hesitate: ['细节没齐，先稳一稳。', '这处我拿不准。'],
    bluff: ['机芯对版就不亏。', '规整度不错。'],
    downplay: ['编号不清，得打折。', '账上看不算宽裕。'],
    shockUp: ['序号吻合，估值可以重算了。', '有发票佐证，安心得多。'],
    shockDown: ['既然是假件，账面清零。', '对不上号，我撤。']
  },
  curator: {
    temper: '果断',
    look: ['陈列品可当不了原作。', '展厅要的是真家伙。', '先看出处和保存条件。'],
    raise: ['展厅正缺这个。', '我再争取一次。', '位置还留着，我跟。'],
    jump: ['好东西，加两档。', '我先抬两档留住。'],
    pass: ['不对路，不追了。', '预算超了，让给你。'],
    hesitate: ['怕是复制品。', '先看新消息再说。'],
    bluff: ['摆出来很有气场。', '策展角度很稀缺。'],
    downplay: ['太普通了，展厅不要。', '看着像印刷件。'],
    shockUp: ['真品保价！那必须争一下。', '这才配进橱窗。'],
    shockDown: ['道具而已，没必要再喊了。', '打扰了，我退出。']
  },
  jeweler: {
    temper: '执着',
    look: ['镀的还是实的，一眼的事。', '手工纹路骗不了人。', '只按真料价算。'],
    raise: ['这份工值钱，我跟。', '牌还举着，再来。', '我再添一档。'],
    jump: ['真工值得加两档。', '别拖了，加两档！'],
    pass: ['工钱都贴进去，我撤。', '不是真货，不跟了。'],
    hesitate: ['缝口看着不太对。', '得看实打实的料。'],
    bluff: ['好工经得起细看。', '份量不会说谎。'],
    downplay: ['镀层货，不值几个钱。', '做工糙了点。'],
    shockUp: ['有真料凭证，我再追。', '实打实的好东西。'],
    shockDown: ['虚标的东西，我撤。', '不值得再加了。']
  },
  salvager: {
    temper: '看分量',
    look: ['先过磅，虚重的别碰。', '运费也得摊进去。', '拉货的车在外面呢。'],
    raise: ['车在外面等，加！', '分量实在，我接。', '再跟一档拉走。'],
    jump: ['赶船，加两档！', '稳货直接抬两档。'],
    pass: ['超过我的车钱了。', '拉回去不划算，撤。'],
    hesitate: ['箱子挺沉，里头不好说。', '运费怕要吃掉利润。'],
    bluff: ['这箱分量不轻，里头有货！', '我直接拉走得了。'],
    downplay: ['空壳子占地方。', '光运费都愁人。'],
    shockUp: ['这票分量和单子对得挺妙，先跟。', '再掂量一下，这趟兴许值得跑。'],
    shockDown: ['就这点秤，白激动一场。', '轻成这样，不划算。']
  }
}

export const SHOCK_DOWN_BID_LINES = [
  '比我想的虚一点，只能压着价再跟一口。',
  '这处得打折算，姑且再试一档。',
  '成色差一截，我按低档勉强跟一手。',
  '账面缩水了，就再加这一档看看。'
]

export const LATE_ROUND_LINES = {
  lateHesitate: [
    '没新凭据了，算上清运我再掂量一口。',
    '再加一档利润就薄了，先跟最后一手看看。',
    '消息都亮完了，再往上就靠胆量了。',
    '这价位贴着我心里线，勉强跟一手。'
  ],
  latePass: [
    '没新消息了，算上清运不划算，我撤。',
    '到我估的上限了，这柜让你拿吧。',
    '再追下去利润不够填运费，我放手。',
    '账算不过来了，不硬抬了，恭喜。'
  ]
}

export function pickHostLine(key, vars = {}, rng = Math.random) {
  const pool = HOST_LINES[key] ?? HOST_LINES.opening
  let line = pool[Math.floor(rng() * pool.length)]
  for (const [k, v] of Object.entries(vars)) line = line.replaceAll('{' + k + '}', String(v))
  return line
}

export function pickBuyerLine(roleId, action, { intent = 'honest', clueHint = '', used = [], rng = Math.random } = {}) {
  if (action === 'shockDownBid') {
    const fresh = SHOCK_DOWN_BID_LINES.filter(l => !used.includes(l))
    const list = fresh.length ? fresh : SHOCK_DOWN_BID_LINES
    return list[Math.floor(rng() * list.length)]
  }
  if (action === 'lateHesitate' || action === 'latePass') {
    const pool = LATE_ROUND_LINES[action]
    const fresh = pool.filter(l => !used.includes(l))
    const list = fresh.length ? fresh : pool
    return list[Math.floor(rng() * list.length)]
  }
  const v = ROLE_VOICES[roleId] ?? ROLE_VOICES.trader
  if (intent === 'watch' && action === 'raise' && rng() < 0.45) return ''
  let pool = v[action] ?? v.raise
  if (action === 'look' && clueHint && rng() < 0.72) {
    return clueHint
  }
  if (action === 'raise' && intent === 'bluff' && v.bluff && rng() < 0.45) {
    pool = v.bluff
  } else if (action === 'raise' && intent === 'downplay' && v.downplay && rng() < 0.45) {
    pool = v.downplay
  } else if (intent === 'downplay' && action === 'raise' && rng() < 0.35) {
    pool = v.hesitate
  }
  const fresh = pool.filter(l => !used.includes(l))
  const list = fresh.length ? fresh : pool
  return list[Math.floor(rng() * list.length)]
}
