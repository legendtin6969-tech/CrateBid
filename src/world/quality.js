// Keep device details local. Use a simple fallback when the browser reports
// CPU rendering. Ordinary GPUs start at full quality, even on small screens.
export function softwareGL(gl){
  try{
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return !!ext&&/swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i.test(
      gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  }catch{return false}
}

export const passes=[
  {pixels:2450000,ratio:2,shadow:2048,film:true},
  {pixels:900000,ratio:1,shadow:1024,film:false},
  {pixels:270000,ratio:.8,shadow:0,film:false}
]

export class FrameBudget {
  constructor(quality='auto',software=false){
    this.software=software
    this.choose(quality)
  }
  choose(quality) {
    this.quality=quality
    this.level=quality==='high'?0:this.software?2:quality==='low'?1:0
    this.slow=0
    this.frames=0
  }
  get config(){
    return this.quality==='high'?{...passes[0],pixels:4800000}:passes[this.level]
  }
  // Do not let one shader compilation or a suspended tab downgrade the
  // picture. Require sustained slow frames and never oscillate mid-auction.
  // An explicit selection of auto starts a new measurement.
  sample(seconds){
    if(this.quality!=='auto'||this.level===2||!(seconds>0)||seconds>2)return false
    const late=seconds>(this.level===0?.056:.098)
    this.slow=late?this.slow+1:Math.max(0,this.slow-2)
    this.frames++
    if(this.frames<16||this.slow<13)return false
    this.level++
    this.frames=this.slow=0
    return true
  }
}
