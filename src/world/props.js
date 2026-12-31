import * as T from 'three'
import { mat, group, box, beam, disposeTree, torus, cyl, blob, bar, PI, TAU, decal, batch, texture, tube, ball } from './geometry.js'
import { wood, steel, cached, grain, lettering, shippingLabel, packingSymbols } from './finishes.js'
import { random } from '../game/random.js'
import {stowage} from '../game/cargo.js'

const steelwork=mat(0x5f6561,.53,.54),cornerMetal=mat(0x3b4244,.49,.51)
const ochre=mat(0xb89150,.55,.57),low=mat(0x362e25,.87,.05)
const cardboard=()=>cached('corrugate',()=>{
  const map=texture(384,384,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#f8ce94');g.addColorStop(.026,'#d0a16b');g.addColorStop(.93,'#bf8d5c');g.addColorStop(1,'#926237')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.fillStyle='#602f140e'
    for(let i=0;i<w;i+=4)c.fillRect(i,0,1,h)
    const r=random(56)
    for(let y of [0,h])for(let i=0;i<18;i++){
      let x=r()*w
      c.fillStyle=i%2?'#7638122a':'#ffe99d50'
      c.beginPath();c.moveTo(x,y);c.lineTo(x+6,y)
      c.lineTo(x+30*r()-15,y+(y?-1:1)*r()**2*46);c.fill()
    }
    grain(c,19,11)
  })
  return mat(0xffffff,.93,.01,{map})
})
export function carton(parent,x,y,z,w=.65,h=.57,d=.58,angle=0,variant=0,withLabel=true) {
  const root=group(parent,x,y,z); root.rotation.y=angle
  const tape=mat(variant%3?0xdfb479:0x96633c,.43,.01)
  box(root,cardboard(),0,h*.5,0,w,h,d,.017)
  const a=.102*w/.65
  box(root,mat(0x6b4529),0,h+.001,0,w-.028,.004,.006)
  box(root,tape,0,h+.003,0,a,.008,d-.006,.004)
  box(root,tape,0,h*.865,d*.5+.001,a,h*.26,.005)
  box(root,tape,0,h*.073,d*.5+.001,a,h*.132,.005)
  box(root,tape,0,h+.003,0,w,.008,.066)
  for(let s of [-1,1])box(root,tape,s*(w*.5+.001),h*.862,0,.005,h*.239,.066)
  decal(root,packingSymbols(),w*.23,h*.211,d*.5+.005,w*.362,w*.127)
  if(withLabel)decal(root,shippingLabel('LGB - 8'+variant),-w*.227,h*.67,d*.5+.006,w*.276,w*.186).rotation.z=(variant%2?1:-1)*.052
  decal(root,lettering('FRAGILE',variant%2?'#803721':'#4f3722'),w*.5+.004,h*.6,.027,d*.64,h*.172,PI*.5)
  if(variant%2) decal(root,lettering('0947','#4c3322'),-w*.313,h*.183,d*.5+.005,w*.243,w*.086)
  blob(root,0,.004,0,w*1.74,d*1.67,.68)
  return root
}
export function crate(parent,x,y,z,w=.78,h=.72,d=.74,angle=0,stamp=true) {
  const o=group(parent,x,y,z);o.rotation.y=angle
  const frame=wood(0xa47348,2),light=wood(0xb4895d,8)
  const plank=[wood(0x8e5b39),wood(0x96653d,6),wood(0x916341,7)]
  const rim=Math.min(.092,h*.135)
  box(o,wood(0x6e492d),0,h*.5,0,w-.068,h-.066,d-.072,.006)
  for(let i=0;i<6;i++){
    const r=(i-2.5)/6
    box(o,plank[i%3],0,h-.029,r*(d-.094),w-.08,.045,(d-.094)/6-.004,.003)
    box(o,plank[(i+2)%3],0,h*.5+r*(h-.083),d*.5-.04,w-.094,(h-.083)/6-.004,.022,.003)
    for(let s of [-1,1])box(o,plank[i%3],s*(w*.5-.039),h*.5+r*(h-.083),0,d-.089,(h-.083)/6-.004,.022,.003).rotation.y=PI/2
  }
  for(let s of [-1,1]) {
    for(let k of [-1,1]) {
      box(o,s<0?light:frame,s*(w*.5-rim*.5),h*.5,k*(d*.5-rim*.5),h-.022,rim,rim,.005).rotation.z=PI/2
      box(o,frame,0,h*.5+s*(h*.5-rim*.5),k*(d*.5-.025),w,rim,.05,.007)
      box(o,frame,k*(w*.5-.026),h*.5+s*(h*.5-rim*.5),0,d-.09,rim,.052,.007).rotation.y=PI*.5
      cyl(o,cornerMetal,k*(w*.5-.042),h*.5+s*(h*.5-rim*.5),d*.5+.004,.012,.008,8).rotation.x=PI/2
    }
    const side=box(o,frame,s*(w*.5-.016),h*.5,0,Math.hypot(d-rim*2,h-rim*2),rim*.87,.041,.006)
    side.rotation.order='YXZ';side.rotation.y=PI/2;side.rotateZ(Math.atan2(h-rim*2,d-rim*2))
  }
  box(o,light,0,h*.5,d*.5-.012,Math.hypot(w-rim*2,h-rim*2),rim*.876,.042,.005).rotation.z=Math.atan2(h-rim*2,w-rim*2)
  if(stamp) decal(o,packingSymbols('#362411'),-w*.201,h*.72,d*.5-.024,w*.258,w*.09)
  blob(o,0,.002,0,w*1.81,d*1.74,.73)
  return o
}
export function chest(parent,x,y,z,w=.76,h=.425,d=.522,angle=-.13) {
  const o=group(parent,x,y,z);o.rotation.y=angle
  const olive=steel(0x646944,.712),rim=steel(0x414b37,.96), hinge=mat(0xb4a887,.48,.57)
  box(o,olive,0,h*.407,0,w,.793*h,d,.024)
  box(o,low,0,h*.805,0,w-.01,.042*h,d-.01,.004)
  box(o,rim,0,h*.903,0,w+.012,h*.18,d+.014,.015)
  for(let s of [-1,1]){
    for(let k of [-1,1]){
      box(o,rim,w*.464*k,h*.406,d*.462*s,w*.088,h*.81,d*.104,.004)
      box(o,cornerMetal,w*.454*k,h*.875,d*.447*s,w*.12,h*.262,d*.145,.006)
      cyl(o,hinge,w*.467*k,h*.924,d*.529*s,.013,.015,8).rotation.x=PI*.5
      for(let j=0;j<3;j++) cyl(o,hinge,w*.465*k,h*(.141+.245*j),d*.517*s,.009,.014,6).rotation.x=PI/2
    }
    box(o,rim,s*w*.318,h*.413,0,.061,h*.828,d+.033,.004)
    box(o,olive,s*w*.318,h*.911,0,.068,.204*h,d+.047,.004)
    box(o,cornerMetal,s*w*.318,h*.753,d*.5+.025,.094,h*.402,.046,.008)
    box(o,hinge,s*w*.318,h*.772,d*.5+.053,.064,h*.294,.019,.006)
    box(o,ochre,s*w*.318,h*.702,d*.5+.076,.044,h*.066,.026,.006)
    box(o,steelwork,w*.508*s,h*.44,0,.026,.145,.22,.006)
    tube(o,cornerMetal,[[w*.54*s,h*.49,-.073],[w*.574*s,h*.3,-.062],[w*.574*s,h*.3,.062],[w*.54*s,h*.49,.073]],.018,10)
    box(o,rim,0,.024,s*d*.377,w+.02,.049,.082,.007)
  }
  decal(o,lettering('DEPOT  08','#d1bc8b',79),0,h*.493,d*.5+.008,w*.432,h*.198)
  decal(o,lettering('U.S.   L G B','#c6af7a',83),0,h*.314,d*.5+.008,w*.312,h*.092)
  blob(o,0,.002,0,w*1.78,d*1.79,.66)
  return o
}
export function tire(parent,x,y,z,r=.356,angle=.3,flat=false) {
  const o=group(parent,x,y+(flat?r*.282:r),z);o.rotation.y=angle
  const rubber=mat(0x252428,.79,.02), tread=mat(0x302e2b,.84,.012)
  const b=group(o);b.scale.setScalar(r);b.rotation.x=flat?PI/2:-.155
  torus(b,rubber,0,0,0,.753,.233,38,12).scale.z=1.134
  for(let s of [-1,1]) {
    torus(b,tread,0,0,.213*s,.861,.015,36,5)
    torus(b,tread,0,0,.203*s,.608,.014,36,5)
    torus(b,rubber,0,0,.076*s,.534,.046,38,6)
  }
  for(let i=0;i<36;i++) {
    const theta=TAU*i/36
    const d=group(b)
    d.rotation.z=theta
    for(let s of [-1,1]) {
      const block=box(d,tread,0,.933,.122*s,.142,.108,.235,.016)
      block.rotation.x=-s*.243;block.rotation.y=.21*s
    }
  }
  blob(parent,x,y+.003,z,flat?r*2.5:r*1.8,flat?r*2.5:r*1.16,.64)
  return o
}
export function pallet(parent,x,y,z,w=2.28,d=1.08) {
  const o=group(parent,x,y,z)
  const planks=[wood(0xb6895c,5),wood(0x94653e,7),wood(0xb47845,6)]
  for(let k=-1;k<=1;k++) {
    box(o,planks[1],k*w*.435,.027,0,d,.05,w*.132,.005).rotation.y=PI/2
    for(let j=-1;j<=1;j++) box(o,planks[0],k*w*.435,.077,j*d*.411,.173,.099,.158,.009)
    box(o,planks[1],k*w*.435,.124,0,d,.042,.175,.006).rotation.y=PI/2
  }
  for(let j=0;j<8;j++){
    box(o,planks[j%3],0,.161,(j-3.5)*d/8,w,.046,d/8-.018,.006)
    for(let k=-1;k<=1;k++) cyl(o,steelwork,k*w*.437,.184,(j-3.5)*d/8,.007,.005,7)
  }
  blob(o,0,.004,0,w*1.44,d*1.55,.7)
  return o
}

// Preserve each clue's position and orientation on its packing surface before
// the stock is merged into batches for rendering.
function mount(object,x,y,z,angle=0) {
  object.updateWorldMatrix(true,false)
  return {
    point:object.localToWorld(new T.Vector3(x,y,z)),
    rotation:object.getWorldQuaternion(new T.Quaternion())
      .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle))
  }
}
function lifeRing(front,x,y,z,scale=1) {
  const paint=mat(0xde4720,.74),cord=mat(0x936538,.87),stripe=steel(0xdac7a0,.89)
  const ring=group(front,x,y,z)
  ring.scale.setScalar(scale)
  ring.rotation.set(y>.8?-.044:-.17,y>.8?.048:.209,.273)
  torus(ring,paint,0,0,0,.302,.094,44,12)
  for(let i=0;i<4;i++){
    const o=group(ring);o.rotation.z=PI*i*.5+.47
    for(let j=-4;j<=4;j++){
      const a=j*.039
      torus(o,stripe,.302*Math.cos(a),.302*Math.sin(a),0,.093,.008,16,4).rotation.set(0,PI/2,a,'ZYX')
    }
  }
  torus(ring,cord,0,0,0,.418,.012,46,5)
  for(let j=0;j<6;j++){
    const a=TAU*j/6
    bar(ring,cord,[.381*Math.cos(a),.381*Math.sin(a),0],[.425*Math.cos(a),.425*Math.sin(a),0],.023)
  }
}
function displayRecord(front,x,y,z,scale=1) {
  const records=mat(0x15151c,.31,.14),wine=steel(0x774135,.61),gold=mat(0xba8441,.42,.59)
  const record=group(front,x,y,z)
  record.scale.setScalar(scale)
  record.rotation.set(y>.8?-.101:-.213,.083,.1)
  cyl(record,records,0,0,0,.396,.025,56).rotation.x=PI/2
  for(let i=0;i<13;i++)torus(record,cornerMetal,0,0,.014,.132+i*.019,.0017,46,4)
  cyl(record,wine,0,0,.014,.121,.005,32).rotation.x=PI/2
  torus(record,gold,0,0,.02,.115,.004,31).rotation.z=.14
  decal(record,lettering('SWING','#ebd092',84),0,.039,.021,.165,.064)
  cyl(record,steelwork,0,0,.022,.017,.018,16).rotation.x=PI/2
  return record
}
function theatreStock(front,floor) {
  const gold=mat(0xba8441,.42,.59), wine=steel(0x774135,.61)
  const strap=mat(0x54341c,.87,.02)
  function suitcase(x,y,z,w,h,d,angle) {
    const g=group(front,x,y,z);g.rotation.y=angle
    box(g,wine,0,h*.5,0,w,h,d,.047,2)
    for(let k of [-1,1]) {
      box(g,strap,k*w*.296,h*.5,0,.054,h+.016,d+.019,.01)
      box(g,gold,k*w*.296,h*.49,d*.5+.016,.081,.102,.027,.007)
      box(g,strap,k*w*.296,h*.49,d*.5+.033,.052,.072,.017)
      for(let i of [-1,1])for(let j of [-1,1]){
        box(g,gold,k*(w*.5-.041),h*.5+i*(h*.5-.034),j*(d*.5-.029),.09,.077,.077,.019)
      }
    }
    box(g,strap,0,h*.594,0,w+.003,.021,d+.004,.006)
    tube(g,strap,[[-.087,h*.396,d*.48],[-.068,h*.368,d*.6],[.068,h*.368,d*.6],[.087,h*.396,d*.48]],.019,16,7)
    decal(g,shippingLabel('VINTAGE'),w*.117,h*.692,d*.5+.003,w*.237,w*.156).rotation.z=-.182
    blob(g,0,.004,0,w*1.67,d*1.67,.59)
    return g
  }
  crate(front,-.912,floor,-.701,.82,.68,.666,.081)
  for(let i=0;i<11;i++){
    const t=group(front,-.977+.005*i,.933+i*.033,-.695)
    cyl(t,i%2?cornerMetal:steelwork,0,0,0,.283,.028,32)
    torus(t,gold,0,.007,0,.28,.004,32).rotation.x=PI/2
  }
  const record=displayRecord(front,-.943,.631,-.259)
  carton(front,1.017,floor,-.527,.647,.677,.507,-.068,7)
  suitcase(1.015,.912,-.541,.642,.325,.469,-.056)
  suitcase(1.012,1.237,-.554,.568,.271,.402,.092)
  const caseBox=suitcase(.456,floor,-.447,.384,.346,.365,-.049)
  chest(front,.048,floor,-.515,.31,.218,.316,.085)
  return {tag:mount(record,.156,.026,.022,-.08),extra:mount(caseBox,.037,.235,.19).point}
}


const mixedLayouts=['mixed-workshop','mixed-deck','mixed-estate']
const maritimePorts=new Set(['横滨','西雅图','长滩','鹿特丹','汉堡','利物浦','马赛'])

export function cargoLayout(lot) {
  if(lot.first)return 'garage'
  if(lot.training)return 'theatre'
  const source=lot.consolidation??lot.manifest?.port
  const origin=lot.manifest?.source??''
  const rng=random(lot.seed+'/foreground/'+(source??'')+'/'+origin)
  const draw=rng()
  if(lot.consolidation||maritimePorts.has(source)) {
    return mixedLayouts[draw<.3?0:draw<.75?1:2]
  }
  if(/车间|工厂/.test(origin))return mixedLayouts[draw<.52?0:draw<.76?1:2]
  return mixedLayouts[draw<.32?0:draw<.61?1:2]
}

// A slit between two folded flaps. The shipping sticker is on the front,
// never behind a solid lid. The contents themselves remain in their wraps.
function partsBox(front,x,y,z,side) {
  const g=group(front,x,y,z),wall=cardboard(),tape=mat(0xbd9355,.63)
  g.rotation.y=-side*.068
  box(g,wall,0,.16,0,.456,.32,.244,.012)
  box(g,low,0,.322,0,.435,.006,.225)
  for(const s of [-1,1]){
    box(g,wall,.221*s,.366,0,.014,.099,.242,.003)
    box(g,wall,0,s===-1?.368:.332,s*.114,.43,s===-1?.102:.029,.014,.003)
    box(g,tape,s*.171,.173,.123,.024,.33,.005)
    // Lifted outer corners reveal just the binding and a wrapped edge.
    const flap=group(g,s*.22,.411,0)
    flap.rotation.z=-s*(s===side?.52:.29)
    box(flap,wall,-s*.058,.004,0,.117,.01,.239,.002)
    box(flap,tape,-s*.036,.01,0,.027,.004,.235)
  }
  box(g,mat(0xbdab88),.018,.36,-.018,.243,.069,.151,.023)
  box(g,mat(0x646655),.097,.36,-.018,.025,.073,.154,.012)
  tube(g,ochre,[[-.087,.338,.062],[-.058,.407,.043],[.044,.402,.036],[.057,.334,.049]],.011,12,7)
  decal(g,lettering('B-1','#44392c',82),0,.201,.128,.184,.095).rotation.z=-side*.043
  decal(g,packingSymbols(),0,.085,.129,.145,.049)
  blob(g,0,.003,0,.77,.39,.55)
  return g
}
function mixedStock(front,floor,theme,layout) {
  // side is the position of the B parcels, not a mesh reflection. Labels,
  // corrugations and the latch faces always remain legible and front-facing.
  const {side:s,raised,upper}=layout,strapTie=mat(0x946833,.83)
  const base=carton(front,-1.055*s,floor,-.565,.588,.568,.419,s*.047,1,false)
  const top=carton(front,-1.074*s,.797,-.562,.576,.514,.435,-s*.094,2,false)
  if(raised)carton(front,1.088*s,floor,-.378,.471,.461,.249,-s*.021,3)
  const extraBox=partsBox(front,s*1.074,floor+(raised?.469:0),-.378,s)
  if(theme==='mixed-workshop') {
    tire(front,-1.086*s,1.319,-.567,.221,-.21,true)
    tire(front,-1.067*s,1.443,-.561,.215,.16,true)
    chest(front,1.111*s,floor,-.679,.408,.329,.17,-.06)
  }else if(theme==='mixed-deck') {
    if(upper)lifeRing(front,-1.069*s,.458,-.254,.52)
    else {
      tube(front,strapTie,[[-1.07*s,1.321,-.417],[-1.069*s,1.314,-.266],[-1.069*s,1.205,-.26]],.013,10,6)
      lifeRing(front,-1.069*s,1.038,-.275,.51)
    }
    chest(front,-1.087*s,1.316,-.565,.497,.241,.358,.055)
    crate(front,1.097*s,floor,-.656,.451,.31,.249,-.03)
  }else{
    if(upper)displayRecord(front,-1.067*s,.479,-.254,.61)
    else {
      tube(front,strapTie,[[-1.067*s,1.321,-.417],[-1.067*s,1.314,-.267],[-1.067*s,1.046,-.255]],.012,10,6)
      displayRecord(front,-1.067*s,1.046,-.272,.58)
    }
    carton(front,-1.094*s,1.312,-.557,.477,.274,.363,-.094,7)
    chest(front,1.099*s,floor,-.681,.411,.33,.18,.049)
  }
  const tag=upper?mount(top,s*.024,.327,.228,-.028*s):mount(base,s*.054,.344,.222,.049*s)
  return {tag,extra:mount(extraBox,-.023*s,.381,.068).point}
}
export function makeCargo(root) {
  const back=group(root),front=group(root)
  const floor=.229
  crate(back,-.862,floor,-4.91,1.06,.946,1.11,.12)
  carton(back,-.894,1.177,-4.91,.786,.662,.68,-.17)
  chest(back,-.885,1.842,-4.91,.73,.413,.566,.22)
  crate(back,.726,floor,-4.76,1.187,1.117,1.216,-.1)
  crate(back,.704,1.343,-4.825,1.064,.918,1.067,.096)
  carton(back,.58,2.261,-4.77,.59,.49,.58,-.03)
  crate(back,-.915,floor,-3.753,.956,.97,1.06,.076)
  carton(back,-1.065,1.2,-3.68,.643,.564,.69,-.13)
  chest(back,.966,floor,-3.65,.751,.527,.641)
  tire(back,1.058,.752,-3.657,.339,.15,true)
  // Keep the coil ahead of the covered load, clear of both rear corners.
  const hookZ=-1.095
  box(back,cornerMetal,-1.480,2.413,hookZ,.088,.211,.157,.011)
  for(const y of [2.342,2.481])cyl(back,steelwork,-1.432,y,hookZ,.013,.014,8).rotation.z=PI/2
  tube(back,steelwork,[[-1.446,2.407,hookZ],[-1.351,2.413,hookZ],[-1.127,2.413,hookZ],
    [-1.038,2.42,hookZ],[-1.004,2.468,hookZ],[-1.005,2.496,hookZ]],.024,20,8)
  const hemp=mat(0x936b45)
  for(let i=0;i<7;i++){
    torus(back,hemp,-1.269+i*.014,2.183-i*.016,hookZ,.254+i*.012,.021,24,6).rotation.y=1.074
  }
  const deck=group(root,.092,0,-1.731)
  // At either pivot this pallet can rotate past the recessed tie-down rings.
  pallet(deck,0,floor,0,2.26,1.12)
  blob(deck,0,.416,0,2.54,1.02,.52)
  batch(deck)
  carton(front,-1.055,floor,-.606,.588,.568,.433,.047,1)
  const tagBox=carton(front,-1.074,.797,-.594,.576,.514,.526,-.094,2,false)
  tire(front,-1.086,1.319,-.567,.221,-.21,true)
  tire(front,-1.067,1.455,-.591,.258,.16,true)
  tire(front,-.404,floor,-.413,.321,-.46)
  chest(front,1.111,floor,-.657,.408,.329,.242,-.06)
  const extraBox=carton(front,1.091,floor,-.293,.454,.44,.226,.061,3)
  chest(front,.432,floor,-.457,.397,.24,.342,-.076)
  for(let i=0;i<5;i++) torus(front,mat(0xa4774a),.432,.486+i*.026,-.457,.143-i*.012,.014,28,5).rotation.x=PI*.5
  // A few tool marks and the pry bar on the wooden floor.
  tube(front,steelwork,[[-.484,.246,-.786],[-.401,.246,-.727],[-.293,.246,-.629],[.094,.246,-.36],[.141,.269,-.333],[.168,.283,-.372]],.016,18,7)
  bar(front,mat(0xb84728),[-.279,.246,-.617],[.058,.246,-.386],.02)
  const marks={tag:mount(tagBox,-.027,.324,.270,-.083),extra:mount(extraBox,-.065,.29,.119).point}
  batch(back);batch(front)
  front.name='garage'
  const stock=new Map([['garage',{mesh:front,marks}]])
  function select(lot) {
    const theme=cargoLayout(lot)
    // Pre-v6 sealed invoices have a fixed right-front attachment box.
    const layout=lot.layout??(lot.manifest?{side:1,raised:false,upper:true,tilt:-1}:stowage(lot.seed))
    const slot=theme.startsWith('mixed')?[theme,layout.side,+layout.raised,+layout.upper].join('.'):theme
    if(!stock.has(slot)) {
      const mesh=group(root)
      const marks=theme==='theatre'?theatreStock(mesh,floor):mixedStock(mesh,floor,theme,layout)
      mesh.name=theme
      stock.set(slot,{mesh:batch(mesh),marks})
      // Do not keep all 24 foreground assemblies resident on a phone.
      if(stock.size>5){
        const old=Array.from(stock.keys()).find(k=>k!==slot&&k.startsWith('mixed-'))
        if(old){disposeTree(stock.get(old).mesh);stock.delete(old)}
      }
    }
    stock.forEach((value,key)=>{value.mesh.visible=slot===key})
    const selected=stock.get(slot)
    this.front=selected.mesh
    const {tag,extra}=selected.marks
    if(!theme.startsWith('mixed'))return selected.marks
    const rotation=tag.rotation.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),layout.tilt*.056))
    return {tag:{point:tag.point,rotation},extra}
  }
  return {back,front,deck,select}
}
export function auctionBox(root) {
  const counter=group(root)
  crate(counter,0,0,0,1.504,.964,.771,.012,false)
  box(counter,wood(0xab7b4d),0,.982,0,1.612,.082,.872,.016)
  cyl(counter,wood(0x613922),-.04,1.046,.048,.216,.07,40,.203)
  cyl(counter,ochre,-.04,1.064,.048,.211,.015,40)
  box(counter,cornerMetal,0,.615,.43,1.1,.324,.059,.014)
  decal(counter,lettering('CRATE  BID','#f4c662'),0,.609,.468,.974,.237)
  return batch(counter)
}

// The recessed inspection plate is visible only along an unobstructed sight line.
// Raycast the same rounded planks and metal fixtures that appear in the scene.
export function packingFrame(root){
  const holder=group(root)
  const pick=[-.393,1.192,-.783]
  const rack=group(holder,0,0,-.174)
  // The right upright hides the stamp from straight on, with clearance
  // for both permitted side steps. The sign and hardware move with it.
  const upright=-.369
  const struts=[
    [upright,.926,-.113,.148,1.391,.078],
    [-.68,.926,-.113,.102,1.391,.078],
    [-.476,1.577,-.11,.515,.123,.092],
    [-.476,.363,-.101,.51,.257,.101],
  ]
  const pine=wood(0xab7441,33),base=wood(0x815025,26)
  for (const [x,y,z,w,h,d] of struts){
    if(h>w)box(rack,pine,x,y,z,h,w,d,.007).rotation.z=PI/2
    else box(rack,base,x,y,z,w,h,d,.007)
  }
  for(const x of [-.68,upright])for(const y of [.366,1.569]) {
    box(rack,cornerMetal,x,y,-.043,.091,.087,.042,.006)
    cyl(rack,steelwork,x,y,-.018,.022,.022,6).rotation.x=PI/2
  }
  box(rack,low,upright,.838,-.066,.163,.09,.035,.004)
  decal(rack,lettering('↑','#e1c389',126),upright,1.407,-.069,.124,.135)
  bar(holder,cornerMetal,[-.39,.33,-.878],[-.39,1.236,-.878],.029)
  const stamp=group(holder,pick[0],pick[1],pick[2]-.041)
  cyl(stamp,ochre,0,0,0,.129,.044,8).rotation.x=PI/2
  cyl(stamp,low,0,0,.016,.106,.022,8).rotation.x=PI/2
  torus(stamp,ochre,0,0,.033,.074,.011,8)
  decal(stamp,lettering('CB','#f2c169',78),0,0,.04,.128,.092)
  batch(holder)
  holder.updateWorldMatrix(true,true)
  const solids=holder.children.filter(o=>!o.material.transparent)
  const target=new T.Vector3(...pick),direction=new T.Vector3()
  const ray=new T.Raycaster(),hits=[]
  const blocked=eye=>{
    direction.subVectors(target,eye)
    // Stop just before the raised rim of the plate.
    ray.far=direction.length()-.039
    ray.set(eye,direction.normalize())
    hits.length=0
    return ray.intersectObjects(solids,false,hits).length>0
  }
  return {holder,pick,blocked}
}
