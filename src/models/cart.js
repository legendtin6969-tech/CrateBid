import {group,mat,box,bar,cyl,torus,tube,batch,PI,TAU} from '../world/geometry.js'

// A rolling workshop chest. The maker's plate and the warped runner are
// independent pieces, so the collection can show all four combinations.
export function createCart(grade){
  const g=group(),genuine=grade>=2,worn=grade%2===0
  const enamel=mat(genuine?0x136769:0x276369,.36,.41),edge=mat(0x15383b,.51,.4)
  const rubber=mat(0x181d22,.83),steel=mat(0xc5bdac,.35,.78),brass=mat(0xd89b46,.34,.69)
  const chip=mat(0x935233,.75,.3)
  for(const side of [-1,1]){
    const x=.5*side
    bar(g,steel,[x,.191,-.31],[x,.191,.31],.04,16)
    for(const face of [-1,1]){
      const o=group(g,x,.191,.284*face)
      o.rotation.y=face===1?0:PI
      torus(o,rubber,0,0,0,.139,.051,48,14)
      torus(o,steel,0,0,.02,.094,.016,38,8)
      cyl(o,edge,0,0,0,.097,.054,36).rotation.x=PI/2
      cyl(o,brass,0,0,.044,.043,.049,6).rotation.x=PI/2
      for(let j=0;j<32;j++){
        const p=group(o);p.rotation.z=TAU*j/32
        box(p,rubber,0,.188,0,.014,.007,.042).rotation.y=.38
        if(j%4===0)box(p,steel,0,.063,.034,.013,.047,.009)
      }
      bar(o,steel,[0,0,-.067],[0,.22,-.067],.034)
    }
  }
  box(g,edge,0,.42,0,1.386,.072,.738,.023)
  box(g,enamel,0,.754,0,1.302,.619,.674,.036,3)
  box(g,rubber,0,.758,.332,1.2,.525,.021,.011)
  for(let i=0;i<4;i++){
    const d=group(g,0,.562+i*.131,.349)
    if(worn&&i===0){d.rotation.z=-.038;d.position.z+=.032}
    box(d,enamel,0,0,0,1.18,.118,.038,.01)
    box(d,edge,0,0,.021,.685,.061,.019,.009)
    box(d,steel,0,.022,.04,.71,.026,.047,.008)
  }
  for(const side of [-1,1]){
    box(g,steel,.627*side,.757,.327,.032,.566,.04,.007)
    for(let j=0;j<7;j++)box(g,edge,.652*side,.58+.048*j,0,.013,.02,.387,.004)
    tube(g,steel,[[.644*side,.94,-.216],[.79*side,.964,-.21],[.79*side,.964,.21],[.644*side,.94,.216]],.023,26,10)
    bar(g,rubber,[.808*side,.967,-.153],[.808*side,.967,.153],.034,16)
  }
  box(g,edge,0,1.071,0,1.372,.058,.722,.019)
  for(let i=-4;i<=4;i++)box(g,mat(0x965128+i*0x020100,.57),0,1.11,.072*i,1.3,.028,.069,.005)
  box(g,genuine?brass:steel,.46,.821,.379,.208,.082,.014,.006)
  for(let j=-2;j<=2;j++)box(g,edge,.46+j*.026,.821,.388,.012,.036,.006)
  if(genuine)for(const x of [.375,.545])cyl(g,steel,x,.821,.39,.009,.009,6).rotation.x=PI/2
  if(worn)for(let i=0;i<11;i++)box(g,chip,-.535+.012*i,.565+Math.sin(i)*.012,.404,.018,.007,.002)
  return batch(g)
}
