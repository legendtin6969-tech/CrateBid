import * as T from 'three'
import {ball,bar,batch,box,cyl,group,mat,mesh,PI,TAU,torus,tube} from '../world/geometry.js'

const finishes = new Map()
const brass = mat(0xc9a26a,.43,.68)
const nickel = mat(0xa6b7b8,.38,.62)
const ivory = mat(0xd3c5a7,.72,.03)
const rubber = mat(0x242929,.89,.01)
const dark = mat(0x171921,.56,.30)
const rust = mat(0x774632,.88,.20)
const glass = mat(0x477679,.22,.4)
const copper = mat(0x985136,.52,.43)
const red = mat(0xa63a2e,.58,.22)
const aluminum = mat(0x819797,.44,.64)

function surface(color, medium, wear) {
  const key = [color,medium,wear].join('/')
  if(finishes.has(key))return finishes.get(key)
  const side = 128, pixels = new Uint8Array(side*side*4), tint = new T.Color(color)
  let seed = 224013
  for(let j=0;j<side;j++)for(let i=0;i<side;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const grain=medium==='wood'
      ? Math.sin(j*.49+Math.sin(i*.035)*1.5)*9+Math.sin(j*1.57+i*.023)*5
      : Math.sin(j*2.09+i*.21)*1.6
    const worn=wear&&Math.sin(i*.16+Math.cos(j*.21))*Math.sin(j*.53+i*.037)>.92
    const multiplier=.96+(grain+(.5-seed/4294967296)*7+(worn?19:0))/100
    const index=(j*side+i)*4
    pixels[index]=Math.min(255,255*tint.r*multiplier)
    pixels[index+1]=Math.min(255,255*tint.g*multiplier)
    pixels[index+2]=Math.min(255,255*tint.b*multiplier)
    pixels[index+3]=255
  }
  const map=new T.DataTexture(pixels,side,side)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  const metalness=medium==='cast'?.50:medium==='enamel'?.38:0
  const finish=mat(0xffffff,wear?.74:medium==='polymer'?.61:.41,metalness,
    {map,bumpMap:map,bumpScale:medium==='cast'?.016:.005})
  finish.name=medium+(wear?' / worn':'')
  finishes.set(key,finish)
  return finish
}

function profile(root,finish,points,thickness,x,y,z,bevel=.006) {
  const shape=new T.Shape()
  for(const [index,[u,v]] of points.entries())shape[index?'lineTo':'moveTo'](u,v)
  shape.closePath()
  return extruded(root,finish,shape,thickness,x,y,z,bevel)
}

function extruded(root,finish,shape,thickness,x,y,z,bevel) {
  const geo=new T.ExtrudeGeometry(shape,{
    depth:thickness,bevelEnabled:bevel>0,bevelSize:bevel,
    bevelThickness:bevel,bevelSegments:1,curveSegments:12
  })
  return mesh(root,geo,finish,x,y,z-thickness/2)
}

function disk(root,finish,x,y,z,r,d,sides=28) {
  const o=cyl(root,finish,x,y,z,r,d,sides)
  o.rotation.x=PI/2
  return o
}

function screws(root,points,finish=nickel,r=.011) {
  for(const [x,y,z] of points){
    disk(root,finish,x,y,z,r,.009,8)
    box(root,dark,x,y,z+.005,r*1.28,.0018,.001).rotation.z=.35
  }
}

function feet(root,x,z,finish=rubber) {
  for(const i of [-1,1])for(const j of [-1,1])
    cyl(root,finish,i*x,.028,j*z,.044,.056,14,.037)
}

function chip(root,x,y,z,length=.13) {
  tube(root,dark,[[x,y,z],[x+length*.32,y-.023,z],[x+length*.54,y-.017,z],[x+length,y-.068,z]],.004,9,5)
  tube(root,rust,[[x+length*.24,y-.013,z],[x+length*.62,y-.032,z],[x+length*.78,y-.025,z]],.004,6,5)
}

function bicycle(root,{original,worn}) {
  const enamel=surface(original?0x235867:0x426171,'enamel',worn)
  const rear=[-.57,.335,0],front=[.63,.335,0]
  for(const [index,[x,y,z]] of [rear,front].entries()){
    torus(root,rubber,x,y,z,.30,.028,52,10)
    torus(root,nickel,x,y,z,.273,.014,52,8)
    for(const edge of [-1,1])torus(root,dark,x,y,z+edge*.017,.296,.004,46,5)
    disk(root,aluminum,x,y,z,.036,.093,16)
    for(let i=0;i<24;i++){
      if(worn&&!index&&i>=6&&i<9)continue
      const angle=i*TAU/24, alternate=i%2===0?1:-1
      bar(root,aluminum,[x,y,z+alternate*.039],[x+.273*Math.cos(angle),y+.273*Math.sin(angle),z],.0026,5)
    }
    for(let i=0;i<48;i++){
      const angle=i*TAU/48
      const tread=box(root,dark,x+.323*Math.cos(angle),y+.323*Math.sin(angle),(.5-i%2)*.024,.009,.004,.026)
      tread.rotation.z=angle-PI/2
    }
  }
  const crank=[-.16,.373,0],seat=[-.36,.795,0],upper=[.354,.765,0],lower=[.394,.655,0]
  for(const [a,b,r] of [[crank,seat,.024],[seat,upper,.024],[lower,crank,.031],[upper,lower,.028]])
    bar(root,enamel,a,b,r,14)
  for(const side of [-1,1]){
    bar(root,enamel,[rear[0],rear[1],side*.052],[seat[0],seat[1],side*.012],.012,10)
    bar(root,enamel,[rear[0],rear[1],side*.052],[crank[0],crank[1],side*.026],.013,10)
    tube(root,enamel,[[front[0],front[1],side*.044],[.465,.559,side*.051],[.382,.654,side*.017]],.016,16,8)
  }
  bar(root,nickel,seat,[-.417,.925,0],.014,14)
  ball(root,rubber,-.413,.941,0,.117,.024,.072)
  bar(root,nickel,upper,[.323,.884,0],.019,12)
  bar(root,nickel,[.323,.884,0],[.415,.89,0],.014,12)
  for(const side of [-1,1]){
    tube(root,nickel,[[.415,.89,0],[.418,.89,side*.135],[.48,.872,side*.175],[.496,.791,side*.175],[.425,.776,side*.175]],.013,19,8)
    tube(root,rubber,[[.459,.884,side*.169],[.496,.819,side*.175],[.493,.787,side*.175],[.425,.776,side*.175]],.017,15,8)
    if(!worn||side<0){
      const end=[-.118,.266,side*.083]
      bar(root,nickel,[crank[0],crank[1],side*.067],end,.01,8)
      box(root,rubber,...end,.051,.021,.089,.004)
    }
  }
  if(original){
    disk(root,nickel,crank[0],crank[1],.063,.031,.015,22)
    torus(root,nickel,crank[0],crank[1],.066,.084,.007,35,7)
    for(let i=0;i<5;i++){
      const a=i*TAU/5
      bar(root,nickel,[crank[0],crank[1],.063],
        [crank[0]+.083*Math.cos(a),crank[1]+.083*Math.sin(a),.063],.009,8)
      disk(root,brass,crank[0]+.046*Math.cos(a),crank[1]+.046*Math.sin(a),.071,.009,.006,8)
    }
  }else disk(root,nickel,crank[0],crank[1],.061,.088,.017,30)
  torus(root,dark,crank[0],crank[1],.07,.093,.005,34,5)
  torus(root,dark,rear[0],rear[1],.062,.049,.006,24,5)
  tube(root,dark,[[-.163,.466,.067],[-.36,.427,.065],[-.569,.383,.062],[-.616,.333,.062],[-.569,.288,.062],[-.355,.294,.067],[-.163,.282,.067]],.004,22,5)
  if(original){
    for(const side of [-1,1])disk(root,brass,.244,.765,side*.022,.009,.004,8)
    torus(root,nickel,crank[0],crank[1],-.026,.029,.006,15,5)
  }else{
    tube(root,dark,[[.433,.856,.045],[.32,.823,.033],[.044,.772,.025],[-.405,.693,.024],[-.544,.42,.05]],.007,21,6)
  }
}

function racket(root,{original,worn}) {
  const wood=surface(0xaa7552,'wood',worn), edge=surface(0x714331,'wood',worn)
  const frame=group(root,-.168,.028,0)
  frame.rotation.z=-.19
  const rim=Array.from({length:20},(_,i)=>{
    const t=i*TAU/20
    return [.277*Math.cos(t),.739+.321*Math.sin(t),0]
  })
  tube(frame,wood,rim,.032,64,9,true)
  for(const sign of [-1,1]){
    const contour=rim.map(([x,y])=>[x,y,sign*.024])
    tube(frame,original?edge:ivory,contour,.006,49,6,true)
    tube(frame,wood,[[sign*.177,.50,0],[sign*.139,.382,0],[sign*.057,.269,0]],.038,15,8)
    if(original)
      tube(frame,edge,[[sign*.18,.493,.027],[sign*.133,.367,.029],[sign*.062,.262,.027]],.008,13,6)
  }
  if(!original)profile(frame,edge,[[-.143,.425],[.143,.425],[.062,.268],[-.062,.268]],.037,0,0,0)
  for(let i=-6;i<=6;i++){
    const x=i*.035,y=.307*Math.sqrt(1-(x/.265)**2)
    if(!worn||i<2||i>4)bar(frame,ivory,[x,.739-y,.004],[x,.739+y,.004],.003,6)
    else tube(frame,ivory,[[x,.739+y,.004],[x-.021,.739+.17,.046],[x+.008,.739+.126,.027]],.003,9,5)
  }
  for(let j=-7;j<=7;j++){
    const y=j*.036,x=.259*Math.sqrt(1-(y/.306)**2)
    bar(frame,ivory,[-x,y+.739,-.004],[x,y+.739,-.004],.003,6)
  }
  beamGrip(frame,worn)
  const tin=group(root,.347,0,.097)
  cyl(tin,surface(0x34475f,'enamel',worn),0,.235,0,.126,.46,35)
  for(const y of [.022,.446])torus(tin,nickel,0,y,0,.119,.009,32,6).rotation.x=PI/2
  cyl(tin,ivory,0,.22,0,.128,.114,35)
  for(const y of [.157,.278])torus(tin,brass,0,y,0,.127,.004,30,5).rotation.x=PI/2
  disk(tin,red,0,.223,.123,.039,.008,16)
  for(const x of [-.349,-.198]){
    ball(root,mat(0xa4a466,.97),x,.075,.10,.067,.066,.067,12)
    torus(root,ivory,x,.075,.10,.066,.003,22,5).rotation.y=.59
  }
}

function beamGrip(root,worn) {
  box(root,rubber,0,.149,0,.107,.273,.080,.016)
  for(let i=0;i<(worn?9:13);i++){
    torus(root,i%2?copper:dark,0,.043+i*.018,0,.05,.003,15,5).rotation.set(PI/2,.13,0)
  }
  box(root,ivory,0,.025,0,.111,.035,.081,.012)
}

function reel(root,x,y,z,r,authentic) {
  disk(root,dark,x,y,z-.012,r,.045,40)
  const finish=authentic?aluminum:nickel
  torus(root,finish,x,y,z+.034,r*.94,.012,41,7)
  disk(root,finish,x,y,z+.035,r*.22,.031,14)
  for(let i=0;i<5;i++){
    const a=i*TAU/5, piece=group(root,x,y,z+.025)
    piece.rotation.z=a
    profile(piece,finish,[[-.035,.025],[.031,.025],[.044,r*.92],[-.025,r*.94]],.025,0,0,0)
  }
  disk(root,brass,x,y,z+.057,.022,.026,12)
}
function projector(root,{original,worn}) {
  const casework=surface(original?0x494f4c:0x66685a,'cast',worn)
  feet(root,.283,.18)
  box(root,dark,0,.091,0,.704,.078,.476,.016)
  profile(root,casework,[[-.313,.132],[.281,.132],[.317,.339],[.149,.538],[-.213,.526],[-.303,.424]],.351,0,0,0,.016)
  profile(root,aluminum,[[-.272,.226],[-.067,.225],[.026,.401],[-.082,.483],[-.253,.46]],.037,0,0,.178)
  for(let i=0;i<6;i++)box(root,dark,-.17+i*.038,.324,.202,.01,.079,.010,.003)
  for(const [x,y,r] of [[-.258,.847,.238],[.274,.728,.178]]){
    bar(root,casework,[x*.63,.446,0],[x,y,0],.033,13)
    reel(root,x,y,.159,r,original)
  }
  bar(root,casework,[.139,.393,.09],[.373,.426,.09],.084,24)
  bar(root,original?nickel:dark,[.303,.418,.09],[.419,.434,.09],.105,24)
  bar(root,glass,[.406,.432,.09],[.431,.436,.09],.07,28)
  if(original){
    profile(root,casework,[[.015,.439],[.112,.595],[.158,.613],[.275,.548],[.275,.514],[.234,.506],[.138,.559],[.067,.448]],.033,0,0,.164)
    for(const [x,y] of [[.043,.461],[.136,.585],[.251,.53]]){
      disk(root,nickel,x,y,.183,.025,.026,14)
      torus(root,dark,x,y,.20,.020,.004,17,5)
    }
  }
  const drive=worn?[[-.215,.65,.194],[-.142,.426,.236],[.037,.363,.242],[.076,.394,.223]]
    :[[-.215,.65,.194],[-.13,.454,.222],[.043,.462,.222],[.136,.588,.216],[.266,.566,.192]]
  tube(root,worn?rust:dark,drive,.009,21,6)
  if(worn)chip(root,-.235,.474,.207)
  screws(root,[[-.27,.279,.206],[-.24,.435,.209],[.027,.265,.191]])
}

function sewing(root,{original,worn}) {
  const enamel=surface(original?0x282421:0x43413c,'enamel',worn),wood=surface(0x83513b,'wood',worn)
  feet(root,.329,.146)
  box(root,wood,0,.099,0,.850,.092,.416,.019)
  box(root,enamel,0,.155,0,.794,.049,.364,.013)
  const castArm=new T.Shape()
  castArm.moveTo(-.368,.58)
  castArm.quadraticCurveTo(-.382,.758,-.251,.758)
  castArm.quadraticCurveTo(.026,.772,.287,.747)
  castArm.bezierCurveTo(.409,.741,.446,.631,.415,.498)
  castArm.quadraticCurveTo(.38,.304,.386,.169)
  castArm.lineTo(.198,.169)
  castArm.quadraticCurveTo(.187,.355,.23,.512)
  castArm.quadraticCurveTo(.252,.612,.139,.606)
  castArm.quadraticCurveTo(-.021,.602,-.19,.611)
  castArm.quadraticCurveTo(-.213,.608,-.215,.575)
  castArm.quadraticCurveTo(-.283,.546,-.368,.58)
  castArm.closePath()
  extruded(root,enamel,castArm,.193,0,0,0,.024)
  disk(root,brass,-.299,.656,.116,.028,.014,22)
  disk(root,dark,-.299,.656,.128,.017,.014,18)
  torus(root,copper,-.299,.656,.137,.013,.005,20,6)
  tube(root,copper,[[-.30,.626,.126],[-.27,.598,.126],[-.276,.537,.08]],.0035,14,6)
  cyl(root,brass,-.063,.786,-.012,.016,.091,14)
  cyl(root,copper,-.063,.821,-.012,.046,.065,20)
  cyl(root,brass,-.063,.853,-.012,.051,.014,20)
  const hub=group(root,.435,.626,0)
  hub.rotation.y=PI/2
  torus(hub,enamel,0,0,0,.178,.022,40,9)
  torus(hub,brass,0,0,.012,.154,.006,38,6)
  disk(hub,aluminum,0,0,0,.041,.081,23)
  for(let i=0;i<6;i++)bar(hub,enamel,[0,0,0],[.166*Math.sin(i*PI/3),.166*Math.cos(i*PI/3),0],.016,10)
  if(original){
    for(const x of [.274,.335])cyl(root,brass,x,.462,.108,.026,.061,17)
    tube(root,brass,[[-.236,.692,.098],[-.104,.721,.099],[.131,.714,.100],[.244,.68,.107]],.005,20,5)
    for(const y of [.487,.511,.535])box(root,brass,.316,y,.102,.061,.0035,.005)
  }else box(root,ivory,.087,.705,.108,.102,.027,.004)
  const foot=group(root,-.279,.211,.022)
  if(worn)foot.rotation.z=.19
  box(foot,nickel,0,0,0,.087,.016,.069,.003)
  cyl(foot,nickel,0,.222,0,.009,.456,10)
  cyl(root,brass,-.279,.478,.022,.025,.199,18)
  box(root,aluminum,-.253,.185,0,.184,.014,.128,.006)
  tube(root,worn?rust:rubber,worn?[[.457,.73,.11],[.454,.506,.126],[.435,.267,.16],[.451,.248,.173]]:[[.449,.685,.147],[.451,.464,.175],[.446,.248,.051],[.449,.464,-.175],[.449,.685,-.147]],.009,24,7)
  if(worn)chip(root,-.351,.65,.124,.116)
}

function consoleTerminal(root,{original,worn}) {
  const housing=surface(original?0xb0a48f:0x9a9182,'polymer',worn)
  const shade=surface(0x635d4f,'polymer',worn)
  feet(root,.322,.17)
  box(root,shade,0,.105,-.031,.739,.13,.562,.018)
  profile(root,housing,[[-.383,.169],[.379,.169],[.353,.65],[.294,.733],[-.283,.733],[-.354,.677]],.379,0,0,-.09,.022)
  box(root,shade,0,.447,.128,.615,.453,.065,.034)
  box(root,dark,0,.447,.166,.528,.361,.038,.034)
  box(root,original?mat(0x2b4f43,.23,.24):mat(0x374a40,.61,.07),0,.455,.189,.454,.303,.018,.014)
  for(let row=0;row<6;row++){
    for(let col=0;col<12-(row%3)*2;col++){
      const h=.008+.004*((col+row)%3)
      box(root,mat(row===0?0x718c6b:0x4f7360,.67),-.187+col*.029,.538-row*.035,.199,.019,h,.001)
    }
  }
  const keyboard=group(root,0,.105,.208)
  keyboard.rotation.x=-.20
  box(keyboard,housing,0,0,0,.739,.09,.354,.017)
  for(let row=0;row<4;row++)for(let col=0;col<13;col++){
    const x=(col-6)*.050,y=.052,z=-.120+row*.061
    if(worn&&row===0&&col>10){
      box(keyboard,dark,x,y-.006,z,.040,.015,.049,.002)
      box(keyboard,nickel,x,y+.004,z,.014,.016,.014)
      continue
    }
    box(keyboard,col===0||col===12?shade:ivory,x,y,z,.041,.025,.049,.003)
    box(keyboard,dark,x-.006,y+.013,z,.013,.001,.002)
  }
  box(keyboard,shade,0,.051,.123,.262,.024,.039,.005)
  for(let i=0;i<10;i++)box(root,dark,.363,.59-i*.023,-.131,.003,.005,.18)
  for(let i=0;i<(original?2:1);i++){
    box(root,dark,-.25+i*.221,.198,-.309,.149,.064,.020,.004)
    for(let j=0;j<8;j++)box(root,original?brass:shade,-.295+j*.012+i*.221,.203,-.320,.004,.011,.004)
  }
  if(worn)chip(root,.071,.541,.200,.139)
}

function gauge(root,x,y,z,s,original) {
  bar(root,nickel,[x,y-s*1.44,z],[x,y,z],s*.21,12)
  disk(root,original?brass:dark,x,y,z,s,s*.59,28)
  disk(root,ivory,x,y,z+s*.33,s*.813,.005,26)
  for(let i=0;i<8;i++){
    const a=-.72*PI+i*.205*PI
    bar(root,dark,[x+Math.sin(a)*s*.66,y+Math.cos(a)*s*.66,z+s*.37],
      [x+Math.sin(a)*s*.75,y+Math.cos(a)*s*.75,z+s*.37],s*.023,5)
  }
  bar(root,red,[x,y,z+s*.38],[x+s*.38,y+s*.40,z+s*.38],s*.041,5)
}

function compressor(root,{original,worn}) {
  const cylinder=surface(original?0x305951:0x467263,'enamel',worn)
  const flywheel=surface(0x363937,'cast',worn)
  for(const x of [-.318,.316]){
    profile(root,dark,[[-.094,.0],[.094,.0],[.069,.148],[-.066,.148]],.32,x,0,0,.008)
    box(root,rubber,x,.024,0,.216,.032,.364,.008)
  }
  bar(root,cylinder,[-.413,.256,0],[.413,.256,0],.23,40)
  for(const x of [-.408,.409]){
    ball(root,cylinder,x,.256,0,.112,.229,.229,26)
    torus(root,aluminum,x,.256,0,.229,.005,36,5).rotation.y=PI/2
  }
  box(root,flywheel,-.161,.49,0,.387,.042,.278,.006)
  bar(root,flywheel,[-.314,.592,0],[-.083,.596,0],.104,23)
  for(let i=0;i<9;i++)cyl(root,aluminum,0,.55+i*.028,0,.122,.011,22,.119)
  box(root,flywheel,0,.802,0,.205,.069,.191,.012)
  disk(root,aluminum,-.249,.626,.137,.094,.020,24)
  torus(root,dark,-.249,.626,.148,.071,.006,27,6)
  for(let i=0;i<7;i++)bar(root,dark,[-.249,.626,.15],[-.249+Math.sin(i*TAU/7)*.071,.626+Math.cos(i*TAU/7)*.071,.150],.006,5)
  tube(root,copper,[[.084,.785,.06],[.227,.731,.113],[.231,.554,.127],[.154,.423,.084]],.015,21,8)
  bar(root,nickel,[.301,.446,.100],[.301,.553,.100],.018,12)
  gauge(root,.301,.624,.100,.063,original)
  if(original){
    bar(root,nickel,[.413,.455,.119],[.415,.492,.119],.016,12)
    gauge(root,.415,.545,.119,.047,true)
    tube(root,brass,[[.21,.112,.11],[.288,.078,.117],[.327,.063,.132],[.349,.076,.181]],.011,12,8)
    bar(root,copper,[.305,.484,.092],[.358,.451,.107],.026,14)
  }else box(root,aluminum,.412,.521,.096,.052,.064,.071,.011)
  const pipe=worn?[[.337,.424,.107],[.441,.422,.221],[.462,.385,.234],[.431,.321,.229]]
    :[[.337,.424,.107],[.441,.422,.221],[.463,.292,.236],[.374,.206,.247]]
  tube(root,worn?rust:rubber,pipe,.012,16,7)
  if(worn)chip(root,-.102,.324,.228,.142)
}

function typewriter(root,{original,worn}) {
  const enamel=surface(original?0x374a46:0x54534e,'enamel',worn)
  const steel=surface(0x63665d,'cast',worn)
  feet(root,.294,.201)
  box(root,enamel,0,.105,0,.704,.124,.539,.019)
  for(const x of [-.308,.308]){
    profile(root,enamel,[[-.269,.132],[-.269,.38],[-.189,.408],[.141,.261],[.271,.173],[.263,.132]],.092,0,0,0,.014).rotation.y=-PI/2
    root.children.at(-1).position.x=x
  }
  box(root,dark,0,.251,-.084,.519,.170,.274,.016)
  bar(root,rubber,[-.352,.388,-.201],[.352,.388,-.201],.049,26)
  for(const side of [-1,1]){
    bar(root,enamel,[side*.346,.388,-.201],[side*.392,.388,-.201],.052,22)
    cyl(root,original?nickel:steel,side*.178,.326,-.081,.085,.031,24)
    if(original){
      torus(root,dark,side*.178,.346,-.081,.067,.005,25,6).rotation.x=PI/2
      cyl(root,brass,side*.178,.35,-.081,.020,.025,12)
    }
  }
  for(let row=0;row<4;row++){
    for(let col=0;col<10-row%2;col++){
      const x=(col-(9-row%2)/2)*.053,z=.071+row*.048,y=.253-row*.025
      const damaged=worn&&row<2&&col>=8
      bar(root,nickel,[x,y-.057,z-.018],[x+(damaged?.012:0),y,z],.005,6)
      if(damaged)continue
      cyl(root,dark,x,y,z,.024,.018,14)
      cyl(root,ivory,x,y+.009,z,.019,.005,14)
      box(root,dark,x,y+.012,z,.008,.001,.007,0)
    }
  }
  box(root,dark,0,.164,.252,.295,.035,.045,.008)
  if(original){
    for(let i=0;i<12;i++){
      const a=(i-5.5)*.192,x=.176*Math.sin(a)
      bar(root,nickel,[x,.276,-.032+.084*Math.cos(a)],[x*.57,.357,-.131],.004,5)
    }
    box(root,red,0,.345,-.075,.12,.008,.012)
  }else box(root,steel,0,.327,-.056,.220,.018,.079,.005)
  tube(root,nickel,worn?[[-.375,.39,-.20],[-.390,.346,-.137],[-.377,.333,-.082]]
    :[[-.375,.39,-.20],[-.394,.421,-.136],[-.378,.428,-.073]],.012,13,8)
  // Bumpers protect the feed carriage in storage and set the same package height.
  for(const x of [-.275,.276])box(root,enamel,x,.433,-.236,.027,.041,.048,.006)
}

const valveGlass=mat(0x9c9a81,.20,.03,{
  transparent:true,opacity:.29,depthWrite:false
})
function valve(root,x,y,z,damaged,original) {
  cyl(root,rubber,x,y,z,.048,.035,20)
  if(original)cyl(root,ivory,x,y+.027,z,.034,.015,18)
  const height=damaged?.077:.196
  for(const j of [-1,0,1]){
    bar(root,j===0?copper:nickel,[x+j*.012,y+.034,z-.009],[x+j*.012,y+height*.82,z-.009],.0038,6)
  }
  if(!damaged){
    box(root,nickel,x,y+.113,z+.004,.028,.097,.015,.003)
    cyl(root,valveGlass,x,y+.098,z,.039,.146,22)
    ball(root,valveGlass,x,y+.171,z,.039,.023,.039,20)
    torus(root,nickel,x,y+.153,z,.039,.004,21,6).rotation.x=PI/2
  }else{
    profile(root,valveGlass,[[-.034,0],[.029,0],[.024,.039],[.01,.028],[-.01,.062],[-.029,.048]],.024,x,y+.019,z+.02,.002)
  }
}

function amplifier(root,{original,worn}) {
  const wood=surface(original?0x715143:0x533c32,'wood',worn)
  const gray=surface(0x44494b,'cast',worn)
  feet(root,.294,.164)
  box(root,wood,0,.133,0,.701,.158,.447,.014)
  box(root,nickel,0,.215,0,.686,.031,.428,.007)
  box(root,dark,0,.127,.228,.646,.107,.023,.008)
  box(root,aluminum,0,.125,.243,.633,.094,.009,.005)
  for(const [x,r] of [[-.210,.032],[.153,.021],[.239,.026]]){
    disk(root,dark,x,.125,.254,r,.023,32)
    torus(root,nickel,x,.125,.268,r*.80,.003,22,5)
    box(root,ivory,x,.125+r*.59,.271,.004,.010,.003)
  }
  box(root,dark,-.031,.130,.251,.155,.052,.013,.007)
  box(root,mat(worn?0x8e704d:0xd2bb84,.46),-.031,.130,.258,.13,.033,.004,.005)
  for(let j=0;j<9;j++)box(root,gray,-.083+j*.013,.134,.261,.002,.012,.001)
  if(worn)chip(root,-.064,.149,.265,.063)
  for(const x of [-.227,0,.226]){
    const h=x===0?.178:.135
    box(root,original?gray:dark,x,.229+h*.5,-.108,.145,h,.154,.012)
    if(original){
      for(let i=0;i<5;i++)box(root,nickel,x-.046+i*.023,.229+h*.58,-.184,.008,h*.74,.004)
      bar(root,brass,[x-.037,.252,-.189],[x+.037,.254,-.189],.007,8)
    }
    for(const z of [-.182,-.031])box(root,gray,x,.237,z,.162,.015,.021,.003)
  }
  for(let i=0;i<6;i++)valve(root,-.268+i*.108,.249,.098,worn&&i>=4,original)
  screws(root,[[-.299,.153,.252],[.300,.153,.252]])
}

function wheel(root,{original,worn}) {
  const alloy=surface(original?0x89998c:0x5f6862,'cast',worn)
  const hub=group(root,-.176,.394,.021)
  hub.rotation.y=.25
  for(const z of [-.114,.114]){
    torus(hub,rubber,0,0,z,.305,.081,56,12)
    torus(hub,alloy,0,0,z+Math.sign(z)*.021,.238,.018,42,8)
    torus(hub,dark,0,0,z+Math.sign(z)*.074,.297,.004,46,6)
  }
  for(let i=0;i<42;i++){
    const a=i*TAU/42
    for(const offset of [-.095,0,.095]){
      if(worn&&i>=6&&i<=8&&offset>=0)continue
      const tread=box(hub,dark,.374*Math.sin(a),.374*Math.cos(a),offset,.047,.019,.073,.006)
      tread.rotation.set(.16*Math.sign(offset),0,-a)
    }
  }
  disk(hub,alloy,0,0,.043,.099,.232,30)
  for(let i=0;i<6;i++){
    const a=i*TAU/6, spoke=group(hub,0,0,.139)
    spoke.rotation.z=a
    profile(spoke,alloy,[[-.024,.054],[.025,.055],[.058,.223],[.032,.243],[-.026,.224]],.043,0,0,0)
    if(original)disk(spoke,brass,0,.070,.034,.013,.025,8)
  }
  disk(hub,nickel,0,0,.187,.049,.034,19)
  if(worn)chip(hub,-.225,.233,.178,.141)
  const axis=group(root,.068,.136,.23)
  axis.rotation.z=.152
  bar(axis,alloy,[-.025,0,0],[.518,0,0],.053,23)
  for(const [x,r,d] of [[.064,.114,.073],[.247,.081,.064],[.491,.099,.058]]){
    bar(axis,alloy,[x-d/2,0,0],[x+d/2,0,0],r,27)
  }
  for(let i=0;i<(worn?3:7);i++){
    torus(axis,rubber,.327+i*.017,0,0,.054+i*.001,.011,24,6).rotation.y=PI/2
  }
  if(original){
    for(let i=0;i<6;i++){
      const a=i*TAU/6
      bar(axis,brass,[.505,.086*Math.cos(a),.086*Math.sin(a)],[.532,.086*Math.cos(a),.086*Math.sin(a)],.009,8)
    }
  }else torus(axis,dark,.519,0,0,.087,.007,25,7).rotation.y=PI/2
}

function bench(root,{original,worn}) {
  const green=surface(original?0x40604e:0x5b6255,'cast',worn)
  const cast=surface(0x384443,'cast',worn)
  feet(root,.212,.166)
  box(root,cast,0,.084,0,.540,.102,.432,.019)
  box(root,green,0,.139,0,.471,.025,.369,.009)
  for(const x of [-.106,.107])box(root,dark,x,.153,.059,.026,.005,.240,.003)
  cyl(root,nickel,0,.605,-.132,.046,.905,20)
  cyl(root,cast,0,.185,-.132,.073,.075,20)
  if(original){
    box(root,dark,.045,.617,-.133,.024,.596,.058,.005)
    for(let i=0;i<14;i++)box(root,nickel,.058,.335+i*.041,-.133,.005,.016,.036)
  }
  cyl(root,green,0,.469,-.132,.077,.104,22)
  profile(root,green,[[-.232,.423],[.232,.423],[.169,.467],[-.170,.467]],.283,0,0,.045)
  for(const x of [-.117,0,.117])box(root,dark,x,.477,.064,.023,.009,.174,.002)
  profile(root,green,[[-.207,.908],[-.1,1.045],[.188,1.040],[.244,.995],[.242,.861],[.18,.819],[-.2,.820]],.443,0,0,.021,.015)
  box(root,cast,-.01,.901,.252,.260,.093,.021,.011)
  disk(root,red,-.100,.899,.269,.023,.014,18)
  disk(root,mat(0x517458,.65),-.034,.899,.269,.021,.013,18)
  cyl(root,original?nickel:cast,0,.795,.130,.043,.127,20)
  if(original)cyl(root,aluminum,0,.755,.130,.033,.114,18)
  cyl(root,cast,0,.698,.130,.057,.054,14,.043)
  cyl(root,nickel,0,.661,.130,.042,.038,16,.050)
  const bit=worn?.046:.123
  cyl(root,nickel,0,.642-bit*.5,.130,.012,bit,12)
  tube(root,dark,Array.from({length:worn?6:16},(_,i)=>[
    .011*Math.cos(i*.64),.633-i/(worn?5:15)*bit,.130+.011*Math.sin(i*.64)
  ]),.0035,worn?9:24,5)
  const spindle=group(root,.234,.896,0)
  spindle.rotation.y=PI/2
  disk(spindle,cast,0,0,0,.047,.069,18)
  for(let i=0;i<3;i++){
    const a=i*TAU/3+.19
    const x=.151*Math.sin(a), y=.151*Math.cos(a)
    const end=[x,y,i===1&&worn?-.032:.053]
    bar(spindle,aluminum,[0,0,.049],end,.01,8)
    ball(spindle,rubber,...end,.023,.023,.023,12)
  }
  if(worn){
    chip(root,-.188,.896,.251,.106)
    ball(root,rust,.11,.479,.119,.024,.005,.019,10)
  }
}

function chest(root,{original,worn}) {
  const lacquer=surface(original?0x802e24:0x99362a,original?'wood':'enamel',worn)
  const black=surface(0x30261d,'wood',worn)
  const wood=surface(0x513823,'wood',worn)
  feet(root,.394,.223,black)
  box(root,black,0,.073,0,.916,.087,.537,.025)
  box(root,lacquer,0,.242,0,.882,.279,.528,.016)
  box(root,wood,0,.392,0,.887,.025,.533,.004)
  box(root,lacquer,0,.449,0,.916,.101,.553,.034)
  box(root,black,0,.505,0,.865,.033,.513,.010)
  for(const z of [-.264,.264]){
    box(root,black,0,.144,z,.873,.017,.006)
    box(root,brass,0,.173,z+.002*Math.sign(z),.852,.004,.003)
    for(const x of [-.377,.377]){
      const side=Math.sign(x)
      profile(root,brass,[
        [0,-.046],[side*.051,-.046],[side*.051,.042],[side*.015,.066],
        [-side*.076,.074],[-side*.078,.045],[-side*.018,.022]
      ],.007,x,.413,z*1.057,.002)
      if(original)screws(root,[[x+side*.036,.443,z*1.093],[x+side*.034,.399,z*1.093]],brass,.009)
      if(z<0)continue
      for(let i=0;i<(original?3:2);i++){
        const offset=x-side*(.041+i*.083)
        tube(root,brass,[
          [offset,.329,.266],[offset-side*.031,.321,.269],[offset-side*.045,.301,.270],
          [offset-side*.036,.281,.268],[offset-side*.013,.280,.269],
          [offset,.297,.267],[offset-side*.009,.308,.269],[offset-side*.02,.300,.267]
        ],original?.0037:.0022,14,5)
      }
    }
  }
  const lock=group(root,0,.391,.275)
  if(worn)lock.rotation.z=.12
  profile(lock,brass,[[-.065,-.069],[.065,-.069],[.071,.038],[.032,.064],[-.032,.064],[-.071,.038]],.013,0,0,0)
  disk(lock,dark,0,-.011,.011,.016,.007,16)
  box(lock,dark,0,-.033,.016,.012,.024,.005)
  torus(lock,brass,0,-.014,.021,.032,.006,25,6)
  for(const s of [-1,1]){
    tube(root,brass,[[s*.446,.312,-.07],[s*.486,.245,-.048],[s*.486,.244,.049],[s*.446,.311,.070]],.010,14,8)
    for(const i of [-1,1])box(root,black,s*.338,.518,i*.176,.139,.008,.026,.003)
  }
  if(worn)chip(root,.256,.467,.281,.14)
}

function telescope(root,{original,worn}) {
  const bronze=surface(original?0xa17b4b:0x8a7853,'cast',worn)
  const wood=surface(0x7c563e,'wood',worn)
  for(let i=0;i<3;i++){
    const a=i*TAU/3+.34
    const leg=group(root)
    leg.rotation.y=a
    for(const x of [-.027,.027])bar(leg,wood,[x,.873,.078],[x,.346,.324],.025,9,.017)
    bar(leg,wood,[0,.472,.255],[0,.049,.502],.036,9,.022)
    for(const [y,z] of [[.38,.306],[.162,.44]]){
      if(worn&&i===0&&y===.38){
        bar(leg,rust,[-.049,y,z],[.018,y,z],.013,10)
      }else{
        box(leg,nickel,0,y,z,.101,.041,.071,.007).rotation.x=.48
      }
    }
    bar(leg,dark,[0,.068,.492],[0,.004,.523],.030,12)
    bar(leg,brass,[0,.395,.295],[0,.592,0],.012,10)
  }
  cyl(root,bronze,0,.875,0,.128,.072,26)
  cyl(root,dark,0,.94,0,.058,.097,20)
  bar(root,nickel,[-.055,.90,.026],[-.174,.886,.228],.01,10)
  ball(root,rubber,-.174,.886,.228,.029,.026,.029,13)
  const scope=group(root,0,1.015,0)
  scope.rotation.set(0,.21,.242)
  bar(scope,bronze,[-.445,0,0],[.508,0,0],.076,29,.107)
  for(const [x,r,d] of [[.482,.116,.032],[.514,.117,.023],[-.388,.078,.038],[-.464,.056,.086],[-.547,.031,.098]]){
    bar(scope,x<0?nickel:brass,[x-d/2,0,0],[x+d/2,0,0],r,26)
  }
  torus(scope,brass,.528,0,0,.098,.008,38,7).rotation.y=PI/2
  bar(scope,glass,[.512,0,0],[.526,0,0],.087,32)
  bar(scope,dark,[-.596,0,0],[-.575,0,0],.034,20)
  if(!worn)bar(scope,glass,[-.600,0,0],[-.594,0,0],.019,23)
  else profile(scope,rust,[[-.018,0],[0,.019],[.012,-.016]],.004,-.595,.013,0,.001).rotation.y=PI/2
  if(original){
    for(const x of [-.02,.253])bar(scope,nickel,[x,.053,0],[x,.140,0],.019,14)
    bar(scope,dark,[-.105,.138,0],[.324,.138,0],.035,22)
    for(const x of [-.09,.321])bar(scope,brass,[x-.015,.138,0],[x+.015,.138,0],.040,24)
    for(const x of [.498,.522])torus(scope,dark,x,0,0,.089,.004,29,6).rotation.y=PI/2
  }else box(scope,ivory,.10,.070,.061,.15,.003,.033,.001)
  for(const side of [-1,1]){
    bar(scope,nickel,[-.430,-.026,side*.035],[-.430,-.026,side*.091],.020,16)
  }
}

const stockModels={bicycle,racket,projector,sewing,console:consoleTerminal,
  compressor,typewriter,amplifier,wheel,bench,chest,telescope}

export function createStock(kind,grade) {
  if(!Object.hasOwn(stockModels,kind))return null
  const model=stockModels[kind]
  const root=group()
  root.name=kind+' collectible'
  model(root,{original:grade>=2,worn:grade%2===0})
  return batch(root)
}
