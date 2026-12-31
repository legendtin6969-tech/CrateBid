import * as T from 'three'
import { texture, mat } from './geometry.js'
import { random, clamp } from '../game/random.js'

const textures = new Map()
export function cached(key,fn) {
  if(!textures.has(key)) textures.set(key,fn())
  return textures.get(key)
}
const rng=random('salt-air')
const noiseTable = Float32Array.from({length:65536},()=>rng()-.5)
export function noise(x,y) {
  const i=Math.floor(x),j=Math.floor(y)
  let u=x-i,v=y-j
  u*=u*(3-2*u); v*=v*(3-2*v)
  const a=(j&255)*256, b=((j+1)&255)*256, c=i&255, d=(i+1)&255
  return (noiseTable[a+c]*(1-u)+noiseTable[a+d]*u)*(1-v)+(noiseTable[b+c]*(1-u)+noiseTable[b+d]*u)*v
}
export const fbm=(x,y)=>noise(x,y)+noise(x*2.1,y*2.1)*.5+noise(x*4.3,y*4.3)*.25+noise(x*9.3,y*9.3)*.12
export function grain(ctx,n,variation=0) {
  const {width:w,height:h}=ctx.canvas
  const im=ctx.getImageData(0,0,w,h),data=im.data
  const rand=random('tooth'+w+h+n)
  for (let j=0,i=0;j<h;j++) for(let k=0;k<w;k++,i+=4) {
    const d=n*(rand()-.5)+(variation?fbm(k*.027,j*.027)*variation:0)
    data[i]+=d; data[i+1]+=d; data[i+2]+=d
  }
  ctx.putImageData(im,0,0)
}
function pixels(w,h,fn) {
  return texture(w,h,ctx=>{
    const img=ctx.createImageData(w,h)
    const rand=random(34713)
    let i=0
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const [r,g,b]=fn(x,y,rand()-.5)
      img.data[i++]=r; img.data[i++]=g; img.data[i++]=b; img.data[i++]=255
    }
    ctx.putImageData(img,0,0)
  })
}
const rgb=hex=>[hex>>16,(hex>>8)&255,hex&255]
const roughCoat=(map,roughness=.72,metalness=.12,bumpScale=.004)=>mat(0xffffff,roughness,metalness,{map,bumpMap:map,bumpScale})

export function steel(base,wear=1,salt=5) {
  return cached('steel'+base+'-'+wear+'-'+salt,()=>{
    const [r,g,b]=rgb(base)
    const map=pixels(512,512,(x,y,g0)=>{
      const sx=x+salt*456
      const paint=fbm(sx*.018,y*.015)
      const streak=noise(sx*.095,y*.005)
      const edge=Math.min(x,511-x,y,511-y)
      const ox=fbm(sx*.056,y*.056)+noise(sx*.14,y*.16)*.43 + g0*.31
      const chip=ox + Math.pow(1-clamp(edge/40),3)*.58
      const grain=paint*18+streak*13+g0*17
      const th=.88-(wear-1)*.15
      if (chip>th-.14 && wear>0) {
        if(chip>th+.13) return [93+grain,48+grain,29+grain]
        if(chip>th) return [163+grain,82+grain,41+grain]
        if(chip>th-.036) return [191+grain,161+grain,129+grain]
        const blend=(th-.036-chip)*10
        return [(r-161)*blend+161+grain,(g-106)*blend+106+grain,(b-71)*blend+71+grain]
      }
      const d=grain+(edge<2?32:0) - Math.max(0,streak+.5*paint-.24)*wear*44
      return [r+d,g+d,b+d]
    })
    return roughCoat(map,.64,.27,.005)
  })
}
export function wood(color=0xb8804b,salt=3) {
  return cached('wood'+color+':'+salt,()=>{
    const [r,g,b]=rgb(color)
    return roughCoat(pixels(512,192,(x,y,g0)=>{
      const a=x*.013+salt*93, b0=y*.05
      const warble=fbm(a*.44,b0)*.92+noise(a*.17,b0*2)*.3
      const v=y+warble*5, s=Math.sin(v*.83+Math.sin(a*.9)*.6)
      const bands=noise(a*.55,v*.85)*32+noise(a*.12,v*.15)*35+noise(a*1.6,v*1.6)*21
      const knots=fbm(a*.5,v*.07)*29
      const end=Math.min(x,511-x,y*2,382-y*2)
      const val=bands+Math.max(0,s)*8+g0*20+knots-(end<3?28:0)
      return [r+val,g+val*.9,b+val*.8]
    }),.86,0,.006)
  })
}
export function fabric(color=0x84704b) {
  return cached('fabric'+color,()=>{
    const c=rgb(color)
    const m=roughCoat(pixels(512,512,(x,y,g0)=>{
      const shades=fbm(x*.012,y*.009)*25+fbm(x*.05,y*.05)*7
      const d=shades+g0*24+((x%3===0 || y%3===0)?-14:5)
      return [c[0]+d,c[1]+d,c[2]+d]
    }),.96,.01,.0027)
    m.side=T.DoubleSide
    return m
  })
}
export function cement() {
  return cached('pavement',()=>{
    const map=texture(1024,1024,(ctx,w,h)=>{
      const rand=random(186)
      ctx.fillStyle='#aa9c8b';ctx.fillRect(0,0,w,h)
      for(let i=0;i<960;i++) {
        const x=rand()*w,y=rand()*h,r=rand()**3*51
        const grd=ctx.createRadialGradient(x,y,0,x,y,r+.01)
        grd.addColorStop(0,i%2?'#47372722':'#fff1df26')
        grd.addColorStop(1,'#00000000')
        ctx.fillStyle=grd;ctx.fillRect(x-r,y-r,r*2,r*2)
      }
      for(let i=0;i<6400;i++){
        const a=rand()**3*3+.3
        ctx.fillStyle=i%2?'#3c322e33':'#f8dfbb66'
        ctx.fillRect(rand()*w,rand()*h,a,rand()*a)
      }
      function crack(x,y,a,L,lw) {
        for(let j=0;j<L;j++){
          const dx=Math.cos(a)*rand()*14,dy=Math.sin(a)*rand()*14
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+=dx,y+=dy)
          ctx.strokeStyle='#40363088';ctx.lineWidth=lw;ctx.stroke()
          a+=rand()*.95-.475
          if (L>18 && rand()<.05) crack(x,y,a+1.2,10,.7)
        }
      }
      for(let i=0;i<5;i++) crack(rand()*w,rand()*h,rand()*6,40,1.4)
      for(let i=0;i<2;i++) {
        ctx.fillStyle='#493d359e';ctx.fillRect(0,0,w,2)
        ctx.fillStyle='#eed8c580';ctx.fillRect(0,2,w,2)
        ctx.translate(w,0);ctx.rotate(Math.PI*.5)
      }
      grain(ctx,32,26)
    })
    map.repeat.set(13,13)
    return roughCoat(map,.92,.02,.008)
  })
}
export function hazard(n=9) {
  return cached('warning'+n,()=>{
    const map=texture(n*112,96,(ctx,w,h)=>{
      ctx.fillStyle='#fbbb21';ctx.fillRect(0,0,w,h)
      ctx.fillStyle='#20262d'
      for(let k=-1;k<=n;k++){
        const x=112*k
        ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+56,0);ctx.lineTo(x+56-68,h);ctx.lineTo(x-68,h);ctx.fill()
      }
      wearInk(ctx,w,h,.62,'#927c5a')
      grain(ctx,23,42)
    })
    return roughCoat(map,.76,.1,.002)
  })
}
export function wearInk(ctx,w,h,factor=1,fill) {
  ctx.save()
  if(!fill) ctx.globalCompositeOperation='destination-out'
  ctx.fillStyle=fill||'#000'
  const rand=random(234)
  for(let i=0;i<w*h*.021*factor;i++){
    ctx.globalAlpha=rand()*.8
    const a=rand()**3*7+.4
    ctx.fillRect(rand()*w,rand()*h,a,rand()*a*.9+.3)
  }
  ctx.restore()
}
export function label(key,w,h,draw,wear=.38) {
  return cached('label:'+key,()=>texture(w,h,(ctx,x,y)=>{
    ctx.textBaseline='middle'
    ctx.lineJoin='round'
    draw(ctx,x,y)
    wearInk(ctx,w,h,wear)
  },false))
}
export function lettering(text,color='#fff1ce',size=110,bg=null,padding=18) {
  const w=Math.ceil(size*(text.length*.71)+padding*2), h=Math.ceil(size*1.24)
  return label([text,color,size,bg,padding].join(':'),w,h,(c,w,h)=>{
    if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}
    c.font='1000 '+size+'px Arial Black, Helvetica Neue, sans-serif'
    c.textAlign='center';c.fillStyle=color
    c.fillText(text,w*.5,h*.54,w-padding*2)
  },.9)
}
export function packingSymbols(ink='#3e2919') {
  return label('packing'+ink,400,140,c=>{
    c.strokeStyle=c.fillStyle=ink;c.lineWidth=6
    for(let i=0;i<3;i++) c.strokeRect(7+133*i,8,116,118)
    for(let x of [45,84]) {
      c.beginPath();c.moveTo(x,27);c.lineTo(x-14,49);c.lineTo(x+14,49);c.fill()
      c.fillRect(x-5,45,10,48)
    }
    c.fillRect(27,96,74,9)
    c.beginPath();c.arc(198,47,30,0,Math.PI);c.lineTo(168,26);c.lineTo(228,26);c.lineTo(228,47);c.fill()
    c.fillRect(194,68,8,35);c.fillRect(176,100,45,7)
    c.beginPath();c.arc(332,65,41,Math.PI,2*Math.PI);c.fill()
    c.beginPath();c.moveTo(333,62);c.lineTo(333,88);c.arc(321,88,12,0,Math.PI);c.stroke()
  })
}
export function shippingLabel(number='CB 088') {
  return label('bill'+number,256,174,c=>{
    c.fillStyle='#f0e6c9';c.fillRect(0,0,256,174)
    c.fillStyle='#22221e';c.fillRect(10,9,236,34)
    c.fillStyle='#f6efdf';c.font='bold 23px monospace';c.fillText(number.startsWith('CB ')?'CONTAINER ID':'CARGO / HOLD',18,26)
    c.fillStyle='#181a1c';c.font='bold 38px monospace';c.fillText(number,11,73)
    const r=random(42)
    for(let i=0;i<230;i+=3+Math.ceil(r()*5)) c.fillRect(12+i,103,1+r()*5,48)
    c.fillRect(11,158,234,4)
  })
}
export function badgeHazard() {
  return label('hazBadge',256,256,c=>{
    c.lineWidth=12;c.strokeStyle=c.fillStyle='#221f1e'
    c.beginPath();c.moveTo(128,8);c.lineTo(247,229);c.lineTo(8,229);c.closePath();c.stroke()
    c.fillStyle='#ffbc23';c.fill()
    c.fillStyle='#22211d';c.font='1000 164px sans-serif';c.textAlign='center'
    c.fillText('!',128,151)
  })
}
