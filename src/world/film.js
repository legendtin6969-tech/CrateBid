import * as T from 'three'

// Forward HDR lighting. Use depth from the same render for creases and points of
// contact, then bilateral upsampling so outlines on the sky don't grow dark halos.
const vertexShader=`varying vec2 vUv;
void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`
const base=`
  varying vec2 vUv;
  uniform sampler2D depthMap;
  uniform sampler2D image;
  uniform vec2 stepUV;
  uniform mat4 inv;
  float depthAt(vec2 p) {
    float d=texture2D(depthMap,p).r*2.-1.;
    return 1./(d*inv[2].w+inv[3].w);
  }
  vec3 pos(vec2 uv){
    vec2 p=(floor(uv/stepUV)+vec2(.5))*stepUV;
    return vec3((p*2.-1.)*vec2(inv[0].x,inv[1].y)+inv[3].xy,-1.)*depthAt(p);
  }
  float gradientNoise(vec2 uv){
    return fract(52.982*fract(dot(uv,vec2(.06711056,.00583715))));
  }
`
const shade=base+`
  void main(){
    vec2 center=(floor(vUv/stepUV)+vec2(.5))*stepUV;
    vec3 p=pos(center);
    float z=-p.z;
    if(z>21.){gl_FragColor=vec4(1.,z,0.,1.);return;}
    vec2 dx=vec2(stepUV.x,0.),dy=vec2(0.,stepUV.y);
    vec3 a=pos(center+dx)-p,b=p-pos(center-dx),c=pos(center+dy)-p,d=p-pos(center-dy);
    vec3 normal=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
    float jitter=gradientNoise(gl_FragCoord.xy);
    float angle=jitter*6.2832;
    vec2 dir=vec2(cos(angle),sin(angle));
    vec2 unitUV=.5/vec2(inv[0].x,inv[1].y)/z;
    float sum=0.;
    for(int i=0;i<14;i++){
      float f=(float(i)+.57+jitter*.63)/14.;
      float r=.018+.62*f*f;
      vec3 v=pos(center+dir*unitUV*r)-p;
      float dz=length(v);
      float delta=max(0.,dot(normal,v)/max(.002,dz)-.085);
      sum+=delta*(1.-smoothstep(.04,.67,dz));
      dir=mat2(-.73737,-.67549,.67549,-.73737)*dir;
    }
    gl_FragColor=vec4(max(.21,exp(-sum*.37)),z,0.,1.);
  }`
const composite=base+`
  uniform sampler2D ao;
  uniform vec2 halfPixel;
  uniform float strength;
  uniform float shadowWeight;
  float occlusion(float z){
    float weight=0.0001,shade=.0001;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 off=vec2(float(i),float(j));
      vec2 tap=texture2D(ao,vUv+off*halfPixel).rg;
      float w=1./((1.+abs(tap.y-z)*32.)*(1.+.61*dot(off,off)));
      weight+=w;
      shade+=w*tap.x;
    }
    return mix(1.,shade/weight,shadowWeight);
  }
  void main(){
    float z=depthAt(vUv);
    vec3 c=texture2D(image,vUv).rgb;
    float shade=occlusion(z);
    c*=shade;
    float vignette=dot(vUv-.5,vUv-.5);
    c*=1.-.5*vignette;
    c+=vec3(.004,.008,.013)*(1.-smoothstep(.024,.29,max(max(c.r,c.g),c.b)));
    // Roll off the very brightest reflections and keep the practical lights glowing.
    vec3 halo=vec3(0.);
    for(int i=0;i<8;i++) {
      float a=float(i)*2.39996;
      vec3 col=texture2D(image,vUv+vec2(cos(a),sin(a))*stepUV*(3.+float(i)*1.47)).rgb;
      halo+=min(vec3(3.),max(vec3(0.),col-.9));
    }
    c+=halo*.012;
    c*=strength;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(gradientNoise(gl_FragCoord.xy)-.5)*.011;
  }`
export class Film {
  constructor(r,cam) {
    const enabled=r.extensions.has('EXT_color_buffer_float')||r.extensions.has('EXT_color_buffer_half_float')
    this.ready=enabled
    if(!enabled)return
    const hdr=this.hdr=new T.WebGLRenderTarget(1,1,{
      type:T.HalfFloatType,samples:Math.min(4,r.capabilities.maxSamples),
      depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
    })
    const ao=this.ao=new T.WebGLRenderTarget(1,1,{
      type:T.HalfFloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter
    })
    this.u={
      depthMap:{value:hdr.depthTexture},image:{value:hdr.texture},ao:{value:ao.texture},
      stepUV:{value:new T.Vector2()},halfPixel:{value:new T.Vector2()},
      inv:{value:cam.projectionMatrixInverse},strength:{value:1},shadowWeight:{value:1}
    }
    const screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
    this.screen=screen
    const pass=(fragmentShader)=>new T.Mesh(new T.PlaneGeometry(2,2),
      new T.ShaderMaterial({uniforms:this.u,vertexShader,fragmentShader,depthTest:false,depthWrite:false}))
    this.shade=pass(shade)
    this.finish=pass(composite)
    this.shade.frustumCulled=this.finish.frustumCulled=false
  }
  setSize(w,h){
    if(!this.ready)return
    w=Math.floor(w);h=Math.floor(h)
    this.hdr.setSize(w,h)
    this.ao.setSize(Math.ceil(w/2),Math.ceil(h/2))
    this.u.stepUV.value.set(1/w,1/h)
    this.u.halfPixel.value.set(1/this.ao.width,1/this.ao.height)
  }
  render(r,scene,cam){
    if(!this.ready){
      r.clear()
      r.render(scene,cam)
      return
    }
    r.setRenderTarget(this.hdr)
    r.clear()
    r.render(scene,cam)
    r.setRenderTarget(this.ao)
    r.render(this.shade,this.screen)
    r.setRenderTarget(null)
    r.render(this.finish,this.screen)
  }
}
