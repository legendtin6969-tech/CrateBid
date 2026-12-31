import {portrait} from '../world/portrait.js'
import {rating,modeName,money,signed,funds,rounds,target,goalResult} from '../game/rules.js'

export async function makePoster(s,world){
  const rows=s.history
  const best=(rows.filter(r=>r.winner==='you').length?rows.filter(r=>r.winner==='you'):rows)
    .slice().sort((a,b)=>b.profit-a.profit||b.sale-a.sale)[0]
  const topPile=l=>l?.piles?.slice().sort((a,b)=>b.salePrice-a.salePrice)[0]
  const images=await Promise.all(rows.map(async r=>{
    const p=topPile(r.lot)
    const img=new Image()
    img.src=portrait(world,p?.modelKind??'chair',p?.modelGrade??1)
    await img.decode()
    return img
  }))
  const canvas=document.createElement('canvas')
  const w=canvas.width=900,h=canvas.height=1350
  const c=canvas.getContext('2d')
  const gold='#ffca42',mint='#76ecb3',muted='#b8ccd1',white='#fffbe9'
  const text=(str,x,y,size=32,col=white,align='center',weight=800,max=762)=>{
    c.fillStyle=col;c.textAlign=align;c.textBaseline='middle'
    c.font=weight+' '+size+'px "Avenir Next", "PingFang SC", "Microsoft YaHei", sans-serif'
    c.fillText(str,x,y,max)
  }
  const rect=(x,y,width,height,col,r=0)=>{
    c.fillStyle=col;c.beginPath()
    if(c.roundRect)c.roundRect(x,y,width,height,r);else c.rect(x,y,width,height)
    c.fill()
  }
  const stripe=y=>{
    rect(0,y,w,24,gold)
    for(let i=-40;i<w+60;i+=58){
      c.beginPath();c.moveTo(i,y);c.lineTo(i+32,y);c.lineTo(i+9,y+24);c.lineTo(i-23,y+24);c.fillStyle='#15232e';c.fill()
    }
  }
  const grad=c.createRadialGradient(450,395,40,450,475,643)
  grad.addColorStop(0,'#437789');grad.addColorStop(.64,'#1e3c4d');grad.addColorStop(1,'#0d202c')
  rect(0,0,w,h,grad)
  stripe(0);stripe(h-24)
  text('货柜猎人   /   CRATE BID',55,81,32,gold,'left',900,397)
  text(modeName(s),845,63,30,white,'right',900,350)
  text(target(s)?'目标 '+money(target(s))+' · '+goalResult(s):goalResult(s),845,103,24,mint,'right',800,350)
  text(rating(s),450,172,82,white)
  const hero=images[Math.max(0,rows.indexOf(best))]
  if(hero)c.drawImage(hero,188,211,524,374)
  text('柜号 '+best.id+' · '+money(best.sale),450,588,29,gold)
  rect(42,633,816,508,'#0d1b28df',26)
  const net=s.cash-funds(s)
  for(const [i,[k,v,col]] of [['总净利',signed(net),net>=0?mint:'#9eb8cf'],['结余',money(s.cash),white],['拍下',rows.filter(r=>r.winner==='you').length+' / '+rounds(s),gold]].entries()){
    const x=179+i*271
    text(k,x,689,25,muted);text(v,x,747,46,col,'center',900,251)
  }
  const rowH=318/Math.max(1,rows.length)
  for(const [i,r] of rows.entries()){
    const y=793+rowH*(i+.5)
    rect(79,y-rowH/2,742,2,'#344653')
    text('0'+(i+1),82,y,22,muted,'left')
    c.drawImage(images[i],134,y-29,81,58)
    text('柜号 '+r.id,243,y,28,white,'left',800,270)
    text(r.winner==='you'?signed(r.profit):r.winner==='none'?'流拍':'对手 '+signed(r.margin),813,y,29,r.profit>0?mint:r.profit<0?'#9fb9cf':muted,'right',800,240)
  }
  text('挑战码   '+s.seed,450,1209,46,gold)
  text('在设置里输入挑战码可重玩同场',450,1275,26,muted)
  const image=new Image()
  image.alt='本场战报，挑战码 '+s.seed
  image.src=canvas.toDataURL('image/png')
  return image
}
