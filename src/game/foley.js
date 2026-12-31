// Procedural effects only. One local noise buffer supplies the harbour, cloth,
// wooden impacts and radio-like scan feedback. No media files or requests.
export class Foley {
  constructor(enabled=true,volume=.7){
    this.volume=volume
    this.enabled=enabled
    this.context=null
    this.eventTimer=0
    this.scene='inspect'
  }
  unlock(){
    if(!this.enabled)return
    if(!this.context){
      const Audio=window.AudioContext||window.webkitAudioContext
      if(!Audio)return
      try{
        const ctx=this.context=new Audio()
        const master=this.master=ctx.createGain()
        master.gain.value=this.volume*.87
        const limit=ctx.createDynamicsCompressor()
        limit.threshold.value=-16;limit.knee.value=13;limit.ratio.value=4
        master.connect(limit).connect(ctx.destination)
        this.buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
        const samples=this.buffer.getChannelData(0)
        for(let n=0;n<samples.length;n++)samples[n]=Math.random()*2-1
        const surf=ctx.createBufferSource()
        surf.buffer=this.buffer;surf.loop=true
        const air=ctx.createBiquadFilter()
        air.type='lowpass';air.frequency.value=317;air.Q.value=.42
        const gain=this.surfGain=ctx.createGain()
        gain.gain.value=.122
        surf.connect(air).connect(gain).connect(master)
        surf.start()
      }catch{this.context=null;return}
    }
    if(this.context.state==='suspended')this.context.resume().catch(()=>{})
  }
  setEnabled(value){
    this.enabled=value
    if(value)this.unlock()
    if(this.context)this.master.gain.setTargetAtTime(value?this.volume*.87:0,this.context.currentTime,.018)
  }
  setVolume(value){
    this.volume=Math.min(1,Math.max(0,value))
    if(this.context)this.master.gain.setTargetAtTime(this.enabled?this.volume*.87:0,this.context.currentTime,.02)
  }
  paper(){
    this.sound({noise:true,hz:2150,end:420,time:.16,attack:.04,volume:.15,Q:.43})
  }
  award(){
    this.sound({noise:true,hz:3420,end:1025,time:.18,attack:.022,volume:.17,Q:.92})
    this.sound({hz:1137,end:982,wait:.047,time:.39,volume:.036})
  }
  suspend(){
    if(this.context?.state==='running')this.context.suspend().catch(()=>{})
  }
  sound({hz=400,end=hz,time=.12,attack=.005,wait=0,volume=.07,type='sine',noise=false,filter='bandpass',Q=1,pan=0}={}){
    if(!this.context||!this.enabled||this.context.state==='closed')return
    const ctx=this.context,t=ctx.currentTime+wait
    const source=noise?ctx.createBufferSource():ctx.createOscillator()
    let point=source
    if(noise){
      source.buffer=this.buffer
      const f=ctx.createBiquadFilter()
      f.type=filter;f.Q.value=Q
      source.connect(f);point=f
    }else source.type=type
    point.frequency.setValueAtTime(hz,t)
    point.frequency.exponentialRampToValueAtTime(Math.max(end,10),t+time)
    const e=ctx.createGain()
    e.gain.setValueAtTime(.0001,t)
    e.gain.exponentialRampToValueAtTime(volume,t+attack)
    e.gain.exponentialRampToValueAtTime(.0001,t+time)
    point.connect(e)
    if(pan&&ctx.createStereoPanner){
      const p=ctx.createStereoPanner();p.pan.value=pan;e.connect(p).connect(this.master)
    }else e.connect(this.master)
    source.start(t);source.stop(t+time+.02)
  }
  snap(pan=0,wait=0){
    this.sound({noise:true,hz:2190,end:943,volume:.31,time:.068,Q:.54,pan,wait})
    this.sound({hz:428,end:164,time:.079,volume:.14,pan,wait})
  }
  click(){this.sound({hz:780,end:486,time:.078,volume:.061})}
  scan(last=false) {
    this.snap(.16)
    this.sound({hz:754,end:last?2193:1520,wait:.022,time:.192,volume:.115})
    this.sound({hz:2781,end:2118,wait:.128,time:.33,volume:.028})
  }
  bid(who,jump) {
    const pan=who==='boss'?-.6:who==='expert'?.6:0
    this.sound({noise:true,hz:510,end:1794,volume:.27,time:.29,attack:.077,pan})
    this.sound({hz:who==='you'?490:276,end:128,time:.169,volume:.21,type:'triangle',wait:.036,pan})
    this.snap(pan,.104)
    if(jump)this.sound({hz:80,end:426,time:.41,attack:.054,type:'triangle',volume:.2})
  }
  tap(wait=0){
    this.sound({hz:259,end:121,time:.17,type:'triangle',volume:.26,wait})
    this.sound({noise:true,hz:2400,end:400,time:.117,volume:.23,wait})
  }
  door(){
    this.snap(-.23)
    this.sound({noise:true,hz:267,end:116,volume:.26,time:1.15,attack:.11,Q:.51})
    for(const pan of [-.62,.62]){
      const wait=pan>0?.026:.175
      this.sound({hz:538,end:223,volume:.034,time:.674,type:'triangle',pan,wait,attack:.13})
      this.sound({noise:true,hz:1293,end:611,volume:.117,time:.761,Q:8,pan,wait})
      this.sound({hz:189,end:52,volume:.372,time:.29,type:'triangle',wait:wait+.94,pan})
      this.tap(wait+.91)
    }
  }
  bang(wait=.547){
    this.snap(0,wait)
    this.sound({hz:156,end:54,time:.38,volume:.46,wait})
    this.sound({noise:true,hz:985,end:350,volume:.55,time:.264,wait,Q:.44})
    this.sound({noise:true,hz:426,end:195,volume:.16,time:.47,wait:wait+.097})
  }
  reveal(rare) {
    this.sound({noise:true,hz:378,end:2873,time:.811,attack:.173,volume:.31,Q:.72})
    this.sound({hz:102,end:53,time:.61,attack:.035,wait:.417,volume:.224})
    if(rare)this.coins(.664)
  }
  coins(start=0) {
    for(let i=0;i<10;i++){
      const t=start+i*.045+Math.random()*.054,pan=Math.random()-.5
      const hz=2412+Math.random()*1501
      this.sound({hz,end:hz*.943,time:.226,volume:.042,pan,wait:t})
      this.sound({hz:hz*.57,time:.18,type:'triangle',volume:.029,pan,wait:t+.037})
    }
  }
  negative(){
    this.sound({hz:338,end:125,time:.542,type:'triangle',volume:.155})
    this.sound({hz:178,end:83,time:.52,type:'sine',volume:.133,wait:.065})
  }
  tick(rem){
    this.sound({hz:rem<2?1130:866,end:702,time:.089,volume:.087})
  }
  ambient(dt,phase,paused){
    if(!this.context||!this.enabled)return
    const ctx=this.context
    if(phase!==this.scene||paused!==this.paused) {
      this.scene=phase;this.paused=paused
      const level=paused?.026:phase==='auction'?.213:.125
      this.surfGain.gain.setTargetAtTime(level,ctx.currentTime,.22)
    }
    if(paused||phase!=='inspect')return
    this.eventTimer+=dt
    if(this.eventTimer>17){
      this.eventTimer=-Math.random()*7
      this.sound({noise:true,hz:531,end:200,time:2.45,attack:.76,volume:.086,Q:.53,pan:.41})
      this.sound({hz:113,end:109,time:1.79,attack:.33,volume:.033,type:'triangle',pan:-.53})
      this.sound({hz:148,end:145,time:1.92,attack:.36,volume:.022,pan:-.45})
    }
  }
}
