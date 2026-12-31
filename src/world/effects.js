import * as T from 'three'
import { add,group,v3,mat,lit,mesh,plane,cyl,box,torus,ball,bar,tube,batch,flare,PI,TAU,texture,gradient } from './geometry.js'
import { fabric,steel } from './finishes.js'
import { ROLES, PLAYER_PADDLE_TAG } from '../game/roles.js'
import { random, clamp, ease } from '../game/random.js'

export function dust(root,count=380) {
  const rand=random(3109)
  const positions=new Float32Array(3*count),seed=new Float32Array(count)
  for(let i=0;i<count;i++){
    positions.set([rand()*3.95-1.98,.19+rand()*2.9,rand()*4.4-3.48],i*3)
    seed[i]=rand()
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(positions,3))
  g.setAttribute('seed',new T.BufferAttribute(seed,1))
  const m=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{time:{value:0},power:{value:1},pixel:{value:1}},
    vertexShader:`
    uniform float time,power,pixel;
    attribute float seed;
    varying float a;
    void main(){
      vec3 p=position;
      p.x+=.13*sin(1.34*seed*time+seed*612.);
      p.y+=.17*cos(.93*time+seed*17.);
      vec4 v=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=pixel*(1.6+seed*seed*3.)*5./max(2.,-v.z);
      a=(.16+.25*sin(time*1.9+seed*84.)+.21*seed)*power;
    }`,
    fragmentShader:`
    varying float a;
    void main(){
       float fade=1.-smoothstep(.11,.5,length(gl_PointCoord-vec2(.5)));
       gl_FragColor=vec4(1.,.819,.544,max(0.,a)*fade);
    }`
  })
  const cloud=new T.Points(g,m)
  cloud.renderOrder=6
  root.add(cloud)
  return (time,power=1,pixel=1)=>{
    m.uniforms.time.value=time
    m.uniforms.power.value=power
    m.uniforms.pixel.value=pixel
  }
}
export function shaft(root,a,b,w1,w2,color,opacity,soft=false) {
  // Translucent shafts with a feathered outer edge; opaque surfaces occlude them normally.
  const g=new T.PlaneGeometry(1,1)
  const m=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    uniforms:{tint:{value:new T.Color(color)},gain:{value:opacity},soft:{value:soft?1:0}},
    vertexShader:`
    varying vec2 tex;
    void main(){
      tex=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    uniform vec3 tint;
    uniform float gain,soft;
    varying vec2 tex;
    void main(){
      float r=abs(tex.x-.5)*2.;
      float falloff=(1.-smoothstep(.08,.999,r))*.85+(1.-smoothstep(0.,.28,r))*.15;
      float v=1.-tex.y;
      float s=smoothstep(0.,.17,v)*(1.-smoothstep(.25,1.,v));
      float b=(1.-smoothstep(0.,1.,v))*(.6+.4*(1.-smoothstep(0.,.17,v)));
      gl_FragColor=vec4(tint,gain*falloff*mix(s,b,soft));
    }`
  })
  const o=mesh(root,g,m,0,0,0,false);o.frustumCulled=false;o.renderOrder=4
  function point(start,end,width1,width2,view=v3(0,0,1)) {
    const dir=end.clone().sub(start)
    const across=dir.cross(view).normalize()
    const pos=g.attributes.position
    for(let i=0;i<4;i++) {
      const p=(i<2?start:end).clone().addScaledVector(across,(i%2?1:-1)*(i<2?width1:width2)*.5)
      pos.setXYZ(i,p.x,p.y,p.z)
    }
    pos.needsUpdate=true
  }
  point(a,b,w1,w2)
  return {o,point,m}
}

function lantern(root) {
  const black=mat(0x191e25,.39,.58), knurl=mat(0x272b31,.58,.39)
  const grey=mat(0x53606d,.36,.52), rim=mat(0x948271,.34,.73)
  const brass=mat(0xd79634,.36,.66), gold=mat(0xeaaa35,.51,.34)
  function disc(m,z,r,len,top=r,n=32){
    const node=cyl(root,m,0,0,z,r,len,n,top); node.rotation.x=PI/2
    return node
  }
  disc(black,.026,.071,.055)
  disc(grey,.004,.074,.016)
  disc(lit(0xffeda7),-.009,.067,.014)
  disc(rim,.017,.073,.006)
  disc(black,.079,.069,.062,.041)
  disc(brass,.056,.069,.01)
  for(let i=0;i<4;i++)disc(i===1?rim:black,.073+i*.009,.067-i*.0037,.005)
  disc(knurl,.27,.041,.34)
  for(let j=0;j<15;j++) {
    const a=j*TAU/15
    box(root,black,.041*Math.sin(a),.041*Math.cos(a),.263,.009,.009,.217,.002).rotation.z=-a
  }
  disc(black,.118,.047,.037)
  disc(grey,.137,.046,.007)
  disc(brass,.152,.044,.016)
  disc(brass,.386,.044,.014)
  disc(black,.421,.048,.054)
  disc(grey,.446,.049,.012)
  const toggle=group(root,0,0,.197);toggle.rotation.z=-.62
  box(toggle,black,0,.041,0,.041,.016,.063,.007)
  cyl(toggle,gold,0,.05,.001,.014,.007,14)
}
function glove(o) {
  const hide=mat(0x302d2a,.75,.032),seam=mat(0x181818,.94,.01)
  const skin=mat(0x49413a,.8,.012),skin2=mat(0x3c352d,.84,.01)
  const patch=mat(0x584532,.79,.037), band=mat(0x27262b,.9,.04)
  const sleeve=fabric(0x284b5c)
  ball(o,hide,.041,-.031,.316,.079,.076,.119,24)
  bar(o,sleeve,[.097,-.069,.368],[.204,-.173,.649],.078,28,.113)
  bar(o,band,[.07,-.031,.334],[.126,-.098,.417],.082,24,.087)
  for(let i=0;i<3;i++)bar(o,hide,[.084+i*.008,-.049-i*.009,.355+i*.012],[.091+i*.008,-.057-i*.009,.366+i*.012],.084,24)
  for(let k=0;k<4;k++){
    const z=.226+.0411*k,w=.023-k*.0008
    const p0=[.052,-.057,z+.02],p1=[-.024,-.068,z+.007],p2=[-.064,-.031,z],p3=[-.054,.008,z+.009]
    bar(o,hide,p0,p1,w*1.13,16)
    ball(o,hide,...p1,w*1.13,w*1.12,w,16)
    bar(o,patch,p1,p2,w*1.09,16)
    ball(o,patch,...p2,w*1.09,w*1.06,w,16)
    bar(o,skin2,p2,p3,w*.975,16)
    bar(o,seam,[-.059,-.015,z+.004],[-.058,-.011,z+.004],w,16)
    ball(o,skin,...p3,w*.95,w,w*.967,16)
  }
  const thumb=group(o)
  bar(thumb,hide,[.091,-.013,.32],[.069,.044,.237],.048,20,.036)
  ball(thumb,patch,.065,.046,.238,.037,.035,.043,20)
  bar(thumb,seam,[.069,.043,.241],[.06,.048,.23],.038,20)
  bar(thumb,skin,[.059,.048,.23],[.022,.054,.187],.031,20,.025)
  ball(thumb,skin,.022,.054,.187,.025,.025,.029,18)
  bar(thumb,patch,[.038,.066,.209],[.064,.061,.234],.016,12,.017)
  for(let i=0;i<6;i++)ball(thumb,mat(0xa58760),.025+.0064*i,.077,.199+i*.006,.00165,.002,.00165,6)
}

export function createTorch() {
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.025,5)
  const pivot=group(scene),hand=group(pivot)
  lantern(hand);glove(hand);batch(hand,false,false)
  const halo=flare(pivot,0,0,-.018,0xffc26c,.463,.62)
  const core=flare(pivot,0,0,-.038,0xffdfa9,.229,.83)
  const shaftLight=shaft(scene,v3(),v3(.3,.3,0),.076,.37,0xffe4ae,.43,true)
  const fill=add(scene,new T.HemisphereLight(0xe7f1ff,0x896143,1.37))
  const key=add(scene,new T.DirectionalLight(0xffd995,3.52),-2,2,-2)
  const bounce=add(scene,new T.DirectionalLight(0xffd7ba,1.76),-.5,.4,1)
  const n=v3(0,0,1)
  return {
    scene,cam,pivot,
    update(t,aspect,ndc,strength) {
      cam.aspect=aspect;cam.updateProjectionMatrix()
      const portrait=aspect<.92
      const k=.4245
      const x=(portrait?.528:.489)+ndc.x*.055+Math.sin(t*1.113)*.0041
      const y=(portrait?-.433:-.368)+ndc.y*.045+Math.cos(t*1.341)*.007-(1-strength)*.75
      const scale=Math.min(.815,aspect*1.09)
      pivot.position.set(x*aspect*k,y*k,-1)
      pivot.scale.setScalar(scale)
      const end=v3(ndc.x*aspect*k,ndc.y*k,-1)
      const axis=pivot.position.clone().sub(end.clone().multiplyScalar(1.53)).normalize()
      pivot.quaternion.setFromUnitVectors(n,axis)
      pivot.rotateZ(.074)
      const lightDir=axis.clone().multiplyScalar(-1)
      const start=pivot.position.clone().addScaledVector(lightDir,.011*scale)
      const projected=end.clone().multiplyScalar(1.56)
      shaftLight.point(start,projected,.126*scale,.43*scale)
      shaftLight.m.uniforms.gain.value=.63*strength
      shaftLight.m.uniforms.tint.value.set(0xffe2a3)
      halo.material.color.set(0xffbd62)
      core.material.color.set(0xffde97)
    }
  }
}

// Lint in the moving air under the canvas and a few large puffs of fine dust.
// The time parameter is local to the reveal so paused/restored scenes agree.
export function uncoverDust(root) {
  const rng=random('tarp-wake'),n=280
  const spawn=new Float32Array(n*3),motion=new Float32Array(n*4)
  for(let i=0;i<n;i++){
    spawn.set([rng()*2-1,rng(),rng()],i*3)
    motion.set([rng()-.5,rng(),rng(),i<45?1:0],4*i)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(spawn,3))
  g.setAttribute('drift',new T.BufferAttribute(motion,4))
  const uniforms={t:{value:0},extent:{value:v3()},screen:{value:0},warmth:{value:0}}
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute vec4 drift;
      uniform float t, screen;
      uniform vec3 extent;
      varying float light, mist;
      void main(){
        mist=drift.w;
        float age=t-.05-.22*position.z-.06*(1.-position.x);
        float u=max(0.,age);
        float expand=1.-exp(-2.06*u);
        float seed=drift.z*319.;
        float x=position.x;
        vec3 start=vec3(.09+x*extent.x*.49, .44+(.18+position.y*.72)*extent.y,-1.66+extent.z*.48);
        vec3 v=vec3(.72*x+1.1*drift.x,.24+drift.y*1.26,.06+position.z*.73);
        vec3 p=start+v*expand;
        p.y-=u*u*(.18-.124*mist);
        p.x+=u*.13*sin(seed+u*3.)-.18*u;
        p.z+=u*.08*cos(seed+u*2.);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float unit=screen*projectionMatrix[1][1]*.5/max(1.,-mv.z);
        gl_PointSize=clamp(unit*mix(.005+.012*drift.z,(.3+.56*expand)*(.7+.7*drift.z),mist),1.1,310.);
        float glow=.24+.67*pow(.5+.5*cos(seed+u*8.),4.);
        float fade=smoothstep(0.,.14,age)*(1.-smoothstep(.38,1.3+drift.y*.49,age));
        light=fade*mix(glow,.085,mist);
      }`,
    fragmentShader:`
      varying float light,mist;
      uniform float warmth;
      void main(){
        vec2 v=gl_PointCoord-.5;
        float r2=dot(v,v);
        float a=light*pow(max(0.,1.-4.*r2),1.4+mist*2.);
        vec3 color=mix(vec3(1.,.88,.67),vec3(1.,.61,.18),warmth);
        gl_FragColor=vec4(color,a);
      }`
  })
  const plume=new T.Points(g,mat)
  plume.renderOrder=7
  plume.frustumCulled=plume.visible=false
  root.add(plume)
  return (time,size,grade,pixels)=>{
    plume.visible=time>0&&time<2.16
    if(!plume.visible)return
    uniforms.t.value=time
    uniforms.extent.value.copy(size)
    uniforms.warmth.value=grade/3
    uniforms.screen.value=pixels
  }
}

// The bidder's wrist, handle and sign share a local axis, independent of the
// auction camera. They can pass in front of the podium without clipping it.
export function createPaddle(environment) {
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.025,4)
  scene.environment=environment
  scene.environmentIntensity=.43
  add(scene,new T.HemisphereLight(0xc7e2ff,0x945035,1.4))
  add(scene,new T.DirectionalLight(0xffdda6,3.21),-2,3,2)
  add(scene,new T.DirectionalLight(0xffc356,4.16),2,2,-3)
  const body=group(scene),hand=group(body,0,-.047,0)
  glove(hand)
  bar(hand,fabric(0x284b5c),[.2,-.169,.637],[.316,-.28,.953],.113,28,.124)
  hand.rotation.x=PI/2;hand.scale.setScalar(.715)
  const walnut=mat(0x803b1d,.55),metal=mat(0xffbc52,.39,.51)
  cyl(body,walnut,0,-.245,0,.032,.268,24,.024)
  for(const [y,r] of [[-.142,.032],[-.165,.0295],[-.36,.035]])cyl(body,metal,0,y,0,r,.012,24)
  box(body,walnut,0,0,0,.238,.264,.034,.017,4)
  box(body,metal,0,0,.013,.231,.258,.024,.012,4)
  let number='01'
  const stencil=(c,w,h)=>{
    const dye=c.createLinearGradient(0,0,36,h)
    dye.addColorStop(0,'#ffde81');dye.addColorStop(.52,'#ffbf36');dye.addColorStop(1,'#cc6c14')
    c.fillStyle=dye;c.fillRect(0,0,w,h)
    const noise=random('paddle')
    for(let i=0;i<320;i++){
      const x=noise()*w,y=noise()*h
      c.lineWidth=1+noise()*4
      c.strokeStyle=i%2?'#652f0b24':'#fff5da45'
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+7,y+27,x-2,y+41+noise()*114);c.stroke()
    }
    c.lineWidth=8;c.strokeStyle='#513222';c.strokeRect(13,13,w-26,h-26)
    c.lineWidth=3;c.strokeStyle='#fff1bc';c.strokeRect(21,21,w-42,h-42)
    c.textBaseline='middle';c.textAlign='center'
    c.fillStyle='#203041';c.font='900 251px Georgia,serif'
    c.fillText(number,w*.5,h*.5,w*.8)
    c.font='900 35px sans-serif';c.fillText('CRATE BID',w*.5,h*.835)
    c.beginPath()
    for(let i=0;i<10;i++){
      const r=i%2?14:32,a=i*PI/5
      c[i?'lineTo':'moveTo'](w/2+r*Math.sin(a),76-r*Math.cos(a))
    }
    c.closePath();c.fill()
    for(const x of [77,248])c.fillRect(x,73,72,5)
  }
  const paint=texture(396,440,stencil,false)
  plane(body,mat(0xffffff,.71,.025,{map:paint}),0,0,.0254,.209,.232)
  for(const x of [-1,1])for(const y of [-1,1])ball(body,metal,x*.092,y*.104,.0255,.0055,.0055,.0036)
  batch(body,false,false)
  return {scene,cam,update(a,age,jump,header,tag=PLAYER_PADDLE_TAG){
    const next=tag||PLAYER_PADDLE_TAG
    if(next!==number){
      number=next
      stencil(paint.image.getContext('2d'),396,440)
      paint.needsUpdate=true
    }
    cam.aspect=a;cam.updateProjectionMatrix()
    const up=ease(age/(jump?.162:.205))*(1-ease((age-(jump?.543:.483))/.285))
    const bounce=Math.sin((age-.14)*23)*Math.exp(-Math.max(0,age-.163)*8)*up
    const wide=ease((a-.56)/.48)
    const x=.647+.122*ease((a-1.09)/.64)+.068*(1-up)-.018*bounce
    const y=-1.41+up*(1.012-.109*wide-header*1.13+(jump?.043:0))+.029*bounce
    body.scale.setScalar(Math.min(.63-header*1.28,a*.834))
    body.rotation.set(-.12+.34*(1-up),-.18-.19*(1-up)-.056*bounce,.13+.23*(1-up)+.065*bounce)
    body.position.set(x*.4245*a,y*.4245,-1)
  }}
}
