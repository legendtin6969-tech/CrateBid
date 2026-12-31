import * as T from 'three'
import { group, add, v3, mat, mesh, box, ball, cyl, plane, bar, beam, torus, tube, batch, blob, lit, flare, decal, PI, TAU } from './geometry.js'
import { steel, cement, hazard, lettering } from './finishes.js'
import { random } from '../game/random.js'

function skyDome(scene) {
  const material=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,depthTest:false,
    uniforms:{uTime:{value:0},uDusk:{value:0},uNight:{value:0}},
    vertexShader:`
      varying vec3 vPosition;
      void main(){
        vPosition=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 vPosition;
      uniform float uTime,uDusk,uNight;
      float hash(vec2 v){
        vec3 p=fract(vec3(v.xyx)*vec3(.1103,.1021,.0941));
        p+=dot(p,p.zyx+32.48);
        return fract((p.x+p.y)*p.z);
      }
      float n(vec2 v){
        vec2 i=floor(v),f=fract(v); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      float clouds(vec2 v){
        return .52*n(v)+.26*n(v*2.13)+.14*n(v*4.24)+.08*n(v*8.4);
      }
      void main(){
        vec3 d=normalize(vPosition);
        float h=max(d.y,0.);
        float dist=distance(d,normalize(vec3(-.835,.21,-1.)));
        float heat=exp(-dist*3.5);
        vec3 color=mix(vec3(1.,.865,.656), vec3(.42,.743,.91),smoothstep(-.04,.25,h));
        color=mix(color,vec3(.105,.405,.686),smoothstep(.16,.6,h));
        vec2 xz=d.xz/(h+.038)*vec2(.8,1.05)+vec2(uTime*.005,6.);
        float c=clouds(xz*1.25);
        color=mix(color,mix(vec3(1.,.778,.621),vec3(1.,.985,.94),h*2.5),smoothstep(.525,.68,c)*smoothstep(.022,.12,h)*.82);
        color=mix(color,vec3(1.,.756,.45),heat*.92);
        color+=vec3(1.,.7,.33)*.24*pow(heat,2.)+vec3(1.,.9,.74)*.76*pow(heat,9.);
        color+=vec3(1.,.9,.7)*(1.-smoothstep(.030,.033,dist));
        color=mix(color,mix(color*vec3(1.15,.66,.49),vec3(.27,.27,.67)+.23*c,smoothstep(.02,.49,h)),uDusk);
        if(uNight>.5){
          vec3 blue=mix(vec3(.337,.438,.662),vec3(.058,.099,.237),smoothstep(-.02,.54,h));
          float moon=distance(d,normalize(vec3(.632,.34,-1.)));
          vec2 p=d.xy*182.;
          float star=step(.995,hash(floor(p)))*(1.-smoothstep(.02,.21,length(fract(p)-.5)));
          color=blue+.08*c+vec3(.6,.8,1.)*(.67*star+exp(-moon*11.)*.72+1.-smoothstep(.03,.035,moon));
        }
        color+=(hash(gl_FragCoord.xy)-.5)/255.;
        gl_FragColor=vec4(pow(max(vec3(.02),color),vec3(2.78))*.97,1.);
      }`
  })
  const sky = mesh(scene,new T.SphereGeometry(170,48,20),material,0,0,0,false)
  sky.renderOrder=-200
  sky.frustumCulled=false
  return sky
}

// The booms, diagonal stays and suspended spreader are readable against the sky even at a distance.
function crane(root,x,y,z,s,angle,color) {
  const o=group(root,x,y,z)
  o.scale.setScalar(s); o.rotation.y=angle
  const paint=mat(color,.7,.2), dark=mat(0x45464c,.75,.4), cream=mat(0xe3dcbd)
  for (let i of [-1,1]) {
    box(o,dark,1.6*i,.22,0,.73,.45,2.5)
    for(let j of [-1,1]) {
      beam(o,paint,[1.65*i,.42,j*.94],[i*.98,5.5,j*.75],.32,.36)
      beam(o,paint,[i*1.67,1,j*.9],[i*.12,5.45,j*.72],.115)
    }
    box(o,paint,0,5.65,i*.72,4,.42,.35)
    beam(o,paint,[-.93,5.8,i*.72],[-.48,9.3,i*.47],.24)
    beam(o,paint,[.8,5.8,i*.72],[-.48,9.3,i*.47],.14)
    beam(o,dark,[-.48,9.3,i*.47],[7,6.67,i*.24],.047)
    beam(o,dark,[-.48,9.3,i*.47],[-3.36,5.95,i*.45],.046)
    beam(o,paint,[-3.68,5.78,i*.42],[7.36,6.5,i*.32],.2)
    beam(o,paint,[-3.68,6.33,i*.42],[7.36,6.84,i*.32],.132)
    for(let j=0;j<19;j++) {
      const a=-3.6+j*.569
      beam(o,paint,[a,5.8+j*.037,i*.38],[a+.51,6.35+j*.027,i*.38],.072)
    }
    bar(o,dark,[5.67+i*.41,6.45,0],[5.67+i*.38,3.14,0],.027)
  }
  box(o,cream,-2.67,5.77,0,1.55,1.06,1.68)
  box(o,paint,0,1.2,0,3.55,.25,2.05)
  box(o,paint,5.67,3.14,0,1.46,.26,1)
  box(o,cream,1.64,5.28,0,1.21,.96,1.34)
  box(o,dark,1.85,5.29,0,1.04,.47,1.39)
  box(o,paint,-.48,9.31,0,.32,.3,1.18)
  bar(o,dark,[-.48,9.3,0],[-.48,10.05,0],.027)
  ball(o,lit(0xff7540),-.48,10.08,0,.064)
}
const cargoPaint=[0x245379,0xbc4d2e,0x337d80,0xde922f,0x777d78,0xa73328]
function freight(parent,x,y,z,angle,tint=0,near=false) {
  const o=group(parent,x,y,z);o.rotation.y=angle
  const color=cargoPaint[tint%cargoPaint.length]
  const paint=near?steel(color,.68):mat(color,.72,.15)
  const rail=mat(0x303c46,.64,.31)
  const w=5.7,h=2.5,d=2.4
  box(o,paint,0,h/2,0,w,h,d)
  for(let i of [-1,1]) {
    box(o,paint,0,h*.5+i*h*.48,d*.502,w,.142,.14)
    box(o,paint,w*.487*i,h*.5,d*.502,.14,h,.14)
    for(let k=-1;k<=1;k+=2){
      box(o,paint,w*.501*i,h*.5,k*d*.47,.13,h,.125)
      box(o,paint,w*.501*i,h*.5+k*h*.47,0,.15,.16,d)
      if(near){
        box(o,rail,w*.51*i,h*.5,k*d*.34,.065,h*.95,.06)
        box(o,rail,w*.51*i,h*.5,k*d*.1,.065,h*.95,.06)
        box(o,rail,w*.51*i,h*.34,k*d*.22,.07,.095,.74)
      }
    }
  }
  for(let i=-10;i<=10;i++) box(o,paint,i*.254,h/2,d*.506,.126,h*.916,.078)
  if(near) {
    const letters=lettering(tint%2?'WEST  PACIFIC':'OCEANIC','#e2debe')
    decal(o,letters,-.35,1.66,d*.55,3.32,.51)
  }
}
export function bollard(root,x,z,s=1) {
  const o=group(root,x,0,z);o.scale.setScalar(s)
  const iron=mat(0x292e37,.52,.42),gold=mat(0xf2a31c,.47,.32)
  box(o,iron,0,.034,0,.5,.08,.51,.026)
  cyl(o,iron,0,.112,0,.184,.12,16,.139)
  cyl(o,iron,0,.273,0,.143,.29,16,.15)
  cyl(o,gold,0,.444,0,.224,.09,24,.216)
  for(let i of [-1,1]) for(let j of [-1,1]) cyl(o,iron,i*.193,.08,j*.2,.03,.04,6)
  for(let i=0;i<3;i++) torus(o,mat(0xaa7946),0,.174+i*.068,0,.173,.034).rotation.x=PI/2
  blob(o,0,.005,0,.9,.86,.42)
}
function birds(root) {
  const birdGroup = group(root)
  const white=mat(0xffebcb), black=mat(0x444440)
  const rand=random('terns')
  for (let n=0;n<9;n++) {
    const bird=group(birdGroup,-21+rand()*39,5+rand()*3.4,-16-rand()*13)
    const s=rand()*.36+.44
    bird.scale.setScalar(s)
    bird.rotation.y=rand()*.7-.45
    for(let i of [-1,1]){
      const wing=group(bird)
      beam(wing,white,[0,0,0],[i*.28,.115,-.04],.036,.149)
      beam(wing,black,[i*.28,.115,-.04],[i*.6,-.04,-.16],.024,.098)
    }
    ball(bird,white,0,0,0,.074,.076,.2,8)
  }
  return (t,night)=>{
    birdGroup.visible=!night
    if(night)return
    birdGroup.children.forEach((b,i)=>{
      b.userData.home??=b.position.clone()
      b.position.x=b.userData.home.x+Math.sin(t*.26+i)*1.41
      b.rotation.z=Math.sin(t*.74+i*2)*.26
      b.position.y=b.userData.home.y+Math.sin(t*.9+i)*.154
      b.children[0].rotation.z=Math.sin(t*3.2+i*3)*.24
      b.children[1].rotation.z=-b.children[0].rotation.z
    })
  }
}

export function makeHarbor(root) {
  const sky=skyDome(root)
  const scenery=group(root), dock=group(root)
  const rand=random(363)
  // Blue water and a distant, sun-washed industrial shoreline.
  plane(scenery,mat(0x2b8294,.32,.32),0,-.55,-34,160,105,-PI/2)
  for(let j=0;j<130;j++){
    const x=rand()*70-35,z=-rand()*36-8.4
    box(scenery,mat(j%2?0x88b7c1:0x457984,.46,.28),x,-.531,z,rand()*4+.1,.012,rand()*.18+.04)
  }
  for(let i=0;i<75;i++) {
    const h=rand()**2*9+1,w=rand()*3+1,x=rand()*105-52
    box(scenery,mat([0x969490,0x787e83,0x5d737e,0xafafa1][i%4]),x,h/2-.56,-53+rand()*8,w,h,w)
    if(i%3===0) box(scenery,mat(0x727679),x,h-.12,-49,.16,1.1,.17)
  }
  for(let i of [-1,1]){
    crane(scenery,i*26,-.45,-34,.97,i*.92,0x8d5345)
    crane(scenery,i*17.9,-.35,-17.8,1.19,i*2.81,0xaa553c)
  }
  for(let j=0;j<6;j++){
    for(let k=0;k<1+j%3;k++) freight(scenery,-19.4+j*6,2.53*k-.08,-39,0,(k+j)%5)
  }
  freight(scenery,-7.21,0,-7.09,-.24,1,true)
  freight(scenery,-13.37,2.54,-6.35,-.21,0,true)
  freight(scenery,6.68,0,-6.28,.32,2,true)
  freight(scenery,11.71,2.54,-6.54,.66,3,true)
  freight(scenery,11.3,0,-2.8,0,0)
  freight(scenery,-11,0,-3.2,.4,3)
  // Low quay furniture.
  plane(dock,cement(),0,-.002,27.3,72,72,-PI/2).receiveShadow=true
  const border=mat(0xdfa63b,.8,.05)
  for(let i of [-1,1]) {
    for(let j=0;j<8;j++) {
      const p=plane(dock,border,i*3.38,.001,-6+j*1.68,.104,1.03,-PI/2)
      p.receiveShadow=true
    }
    for(let k=0;k<6;k++) {
      const x=i*(3.15+k*1.76)
      box(dock,mat(k%2?0x343437:0xd5972f),x,.07,-8.38,1.765,.14,.46)
      if(k%2) bollard(dock,x,-8.07,1.1)
    }
    bollard(dock,i*3.72,.11,1.48)
    bollard(dock,i*5.84,-.42,1.28)
    tube(dock,mat(0x976135),[[3.68*i,.39,.13],[4.56*i,.097,-.15],[5.88*i,.34,-.48],[7.12*i,.11,-.81]],.044,22,8)
  }
  const stripe=plane(dock,hazard(17),0,.002,1.46,8.26,.373,-PI/2)
  stripe.receiveShadow=true
  for(let j of [-1,1]){
    const line=plane(dock,border,0,.002,1.46+j*.238,8.27,.038,-PI/2)
    line.receiveShadow=true
  }
  blob(dock,0,.006,-2.33,6.13,9,.46)
  blob(dock,0,.005,-.047,4.1,.67,.64)
  batch(scenery,false,false)
  batch(dock,false,true)
  const updateBirds=birds(root)
  return (time,camera,dusk,night)=>{
    sky.material.uniforms.uDusk.value=dusk
    sky.material.uniforms.uNight.value=Number(night)
    sky.position.copy(camera.position)
    sky.material.uniforms.uTime.value=time
    updateBirds(time,night)
  }
}
