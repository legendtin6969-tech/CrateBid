import {TYPES} from './catalog.js'
import {random} from './random.js'

// Several real objects have the same exposed edge. This is a vocabulary
// of observations, shared by the field book and the rival readers.
const families=[
  [['bike','wheel','bicycle','cart'],'橡胶弧边','弧面有斜纹，后方露出一截灰色金属。','胶边开裂，压痕里有碎屑','胎边圆整，没看见裂口'],
  [['chair','cabinet','chest'],'木脚铜件','深色木沿压着黄铜色的扣件。','木边起皮，最外面的扣件歪斜','木边光滑，扣件贴合'],
  [['radio','amplifier','projector','console','typewriter'],'黑色短脚','扁平托板下有一截橡胶防滑脚。','托板有撞痕，短脚歪向一边','底脚稳当，托板边沿平整'],
  [['sewing','bench','compressor','fan'],'烤漆底座','漆面下露出一条厚重的金属底边。','连接部位有折痕，漆片散在一旁','铸边光滑，接头没有松动'],
  [['arcade','console','typewriter'],'磨白按键','小块塑料键帽后露出一截黑线。','两处键帽下陷，旁边有磕痕','键帽持平，边缘干净'],
  [['sextant','watch','telescope','camera'],'金属刻圈','弧面刻着细线，逆光能见到玻璃反光。','圈口有磕碰，里面有一道细裂纹','刻圈圆整，玻璃里没有灰雾'],
  [['vase','painting','crown','gramophone'],'金色包边','软布褶皱间夹着一线金色的包边。','金边缺了一小段，缝里有碎屑','边线连续，衬布没有撕裂'],
  [['racket','sewing','cabinet','painting'],'层压木缘','绳结后面有一小段弧形木边，漆面反光。','边角脱胶，旧漆起泡','木层贴合，油漆还在'],
  [['safe','compressor','cart','bench'],'厚板接缝','两片厚板靠一段金属轴连接。','轴端压弯，旁边有铁屑','压口平整，没有锈斑']
]
const byTitle=new Map(families.map(row=>[row[1],row]))
export function possibleEdges(title){
  return byTitle.get(title)?.[0]??Object.keys(TYPES).filter(k=>TYPES[k].clue===title)
}
export function edgeCondition(title,good){
  return byTitle.get(title)?.[good?4:3]
}
const focus={
  bike:['侧面渗油，橡胶上有细裂','橡胶弹性好，金属接缝干燥'],
  typewriter:['两枚键下的连杆折弯','短杆排得整齐，弹片还在'],
  amplifier:['侧面有玻璃碎片，前窗磕损','玻璃罩完整，旋钮不松'],
  sewing:['板下有一截松断的皮带','黑漆边没有磕碰，皮带绷紧'],
  bench:['一截手杆弯斜，金属尖端缺损','手杆平直，金属尖端完好'],
  projector:['皮带断裂，筒口有撞凹','皮带连续，筒口无撞凹'],
  bicycle:['轮辐有缺口，边缘磨断','细辐条紧实，边缘平直'],
  racket:['绷线松断，握皮尾端松脱','绷线紧密，握皮收尾完整'],
  telescope:['支脚箍断裂，玻璃崩边','支脚箍闭合，玻璃无裂纹']
}
export function observedCondition(kind,title,good,classic){
  return edgeCondition(title,good)??focus[kind]?.[Number(good)]??classic
}
export const blindEdge='外衬还在，里面的接头被压条挡住'
export const partialMark='封蜡压住了纹样，斜看只见半道凹痕'
export const indicator='冲击签'
export function edgeReport(lot,good,classic,authored=false){
  const {kind,level,seed}=lot,t=TYPES[kind]
  const rng=random(seed+'/evidence-depth')
  const shared=!authored&&rng()<[.36,.55,.65,.73,.81][level]
  const group=families.filter(([kinds])=>kinds.includes(kind))
  const view=shared&&group[Math.floor(rng()*group.length)]
  const title=view?view[1]:t.clue
  const hint=view?view[2]:t.hint
  // A shock label reports a transport event, never the state of the inside.
  const screened=!authored&&!['repair','mismatch'].includes(lot.theme)&&rng()<[0,.07,.14,.21,.28][level]
  const impact=screened&&rng()<(good?.17:.81)
  const wax=!authored&&level>=2&&rng()<[0,0,.14,.24,.36][level]
  const condition=screened?blindEdge:observedCondition(kind,title,good,classic)
  return {title,hint,condition,screened,impact,wax,shared:!!view}
}
