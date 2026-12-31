// Procedural close-up illustration cards & clue thumbnails (v8.1 "先图后字").
// Pure offline Canvas2D — zero external images or requests.
const cache=new Map()

function drawCard(visual,w=320,h=180){
  if(typeof document==='undefined')return ''
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const g=c.getContext('2d')
  // Always draw in canonical 320x180 coordinate space so thumbnails never crop!
  g.scale(w/320,h/180)
  w=320;h=180

  // Warm inspection background
  const bg=g.createRadialGradient(w*0.5,h*0.45,10,w*0.5,h*0.5,w*0.65)
  bg.addColorStop(0,'#3b464f');bg.addColorStop(1,'#182028')
  g.fillStyle=bg;g.fillRect(0,0,w,h)

  const badge=(text,x,y,fg='#fff6df',fill='#8c2f1d',rot=0,sz=18)=>{
    g.save();g.translate(x,y);g.rotate(rot)
    g.font=`900 ${sz}px "PingFang SC","Microsoft YaHei",sans-serif`
    const tw=g.measureText(text).width+20
    g.fillStyle=fill;g.fillRect(-tw/2,-sz*0.78,tw,sz*1.55)
    g.strokeStyle=fg;g.lineWidth=2;g.strokeRect(-tw/2+2,-sz*0.78+2,tw-4,sz*1.55-4)
    g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.fillText(text,0,1)
    g.restore()
  }

  g.save()
  switch(visual){
    case 'chair_staples':{
      g.fillStyle='#5c2f24';g.fillRect(30,25,260,130)
      g.fillStyle='#e8edf0'
      g.beginPath();g.moveTo(85,82);g.quadraticCurveTo(160,48,235,88);g.quadraticCurveTo(160,130,85,82);g.fill()
      g.strokeStyle='#b8c2c8';g.lineWidth=4
      for(const x of [110,145,180,210]){g.beginPath();g.moveTo(x,98);g.lineTo(x+14,98);g.stroke()}
      badge('白海绵 + 订书钉',160,145,'#ffe8a6','#1b2833',0,15)
      break
    }
    case 'fan_plastic':{
      g.strokeStyle='#5a7f74';g.lineWidth=4
      for(let i=0;i<10;i++){const a=i*Math.PI/5;g.beginPath();g.moveTo(160,72);g.lineTo(160+Math.cos(a)*54,72+Math.sin(a)*40);g.stroke()}
      g.strokeStyle='#7eb09f';g.beginPath();g.ellipse(160,72,56,42,0.18,0,Math.PI*2);g.stroke()
      g.fillStyle='#d7dce0';g.beginPath();g.roundRect(108,118,104,34,10);g.fill()
      g.strokeStyle='#636d75';g.lineWidth=2;g.beginPath();g.moveTo(160,118);g.lineTo(160,152);g.stroke()
      badge('塑料合壳',160,148,'#fff','#3b464f',0,14)
      break
    }
    case 'water_ring':{
      g.fillStyle='#b98e5d';g.fillRect(58,28,204,116)
      g.strokeStyle='#5b3a1b';g.lineWidth=14;g.globalAlpha=.72
      g.beginPath();g.moveTo(42,126);g.bezierCurveTo(110,92,210,140,278,108);g.stroke()
      g.globalAlpha=.45;g.lineWidth=6
      g.beginPath();g.moveTo(48,144);g.bezierCurveTo(120,122,200,156,272,130);g.stroke()
      g.globalAlpha=1
      badge('箱底鼓起 · 水痕',160,64,'#ffe5a2','#5c3116',-0.06,16)
      break
    }
    case 'vinyl_label':{
      g.fillStyle='#b68b58';g.fillRect(46,24,228,132)
      badge('唱片 60年代',160,78,'#2b2016','#f4e6c2',-0.05,22)
      g.fillStyle='#4b3420';g.font='700 13px sans-serif';g.textAlign='center';g.fillText('回收苹果箱 · 手写贴签',160,128)
      break
    }
    case 'typewriter_ribbon':{
      g.fillStyle='#2b3136';g.fillRect(42,32,236,116)
      g.fillStyle='#191d20';g.beginPath();g.arc(105,88,30,0,Math.PI*2);g.arc(215,88,30,0,Math.PI*2);g.fill()
      g.strokeStyle='#dcd7c8';g.lineWidth=7;g.beginPath();g.moveTo(105,62);g.lineTo(215,62);g.stroke()
      badge('色带发白干裂',160,136,'#fff','#7a391e',0,15)
      break
    }
    case 'tire_27':{
      g.strokeStyle='#1d1f23';g.lineWidth=38
      g.beginPath();g.arc(160,190,145,Math.PI*1.12,Math.PI*1.88);g.stroke()
      g.strokeStyle='#ffde84';g.lineWidth=2
      g.beginPath();g.arc(160,190,145,Math.PI*1.2,Math.PI*1.8);g.stroke()
      g.fillStyle='#fff3c4';g.font='900 26px monospace';g.textAlign='center';g.fillText('27 × 1¼',160,76)
      badge('窄胎 · 成人公路车',160,134,'#182530','#ffcf40',0,15)
      break
    }
    case 'weigh_38kg':{
      g.fillStyle='#f6ebd0';g.fillRect(58,18,204,144)
      g.strokeStyle='#34424c';g.lineWidth=3;g.strokeRect(66,26,188,128)
      g.fillStyle='#22303a';g.font='900 16px sans-serif';g.textAlign='center';g.fillText('分项过磅单',160,52)
      g.fillStyle='#b33a22';g.font='900 38px monospace';g.fillText('38 kg',160,98)
      g.fillStyle='#3c4a54';g.font='700 13px sans-serif';g.fillText('长木箱 · 净重',160,132)
      break
    }
    case 'tool_foam':{
      g.fillStyle='#9b2d22';g.fillRect(36,24,248,132)
      g.fillStyle='#222830';g.fillRect(48,36,224,108)
      g.fillStyle='#cfd7dd'
      for(let i=0;i<6;i++){g.fillRect(64+i*34,54,14,72);g.beginPath();g.arc(71+i*34,54,10,0,Math.PI*2);g.fill()}
      badge('厂标海绵 · 整套',160,146,'#182530','#ffd24d',0,15)
      break
    }
    case 'moto_hub_decoy':
    case 'hub_blurry':{
      g.strokeStyle='#7a838b';g.lineWidth=18;g.beginPath();g.arc(160,86,48,0,Math.PI*2);g.stroke()
      g.strokeStyle='#9aa3ab';g.lineWidth=4
      for(let i=0;i<8;i++){const a=i*Math.PI/4;g.beginPath();g.moveTo(160,86);g.lineTo(160+Math.cos(a)*46,86+Math.sin(a)*46);g.stroke()}
      badge(visual==='hub_blurry'?'铸字模糊 · 副厂':'单只轮毂',160,146,'#fff','#4f5b66',0,15)
      break
    }
    case 'frame_1984':{
      g.fillStyle='#284863';g.fillRect(42,30,236,120)
      badge('高锰钢 1984',160,88,'#1a2430','#ffd558',-0.08,22)
      break
    }
    case 'chain_rust':{
      g.strokeStyle='#9c4824';g.lineWidth=12;g.setLineDash([14,8])
      g.beginPath();g.moveTo(45,78);g.lineTo(275,104);g.stroke();g.setLineDash([])
      badge('链条锈红 · 胎侧裂',160,140,'#fff','#6c2f1b',0,15)
      break
    }
    case 'bench_dent':{
      g.fillStyle='#9b7047';g.fillRect(42,102,236,48)
      g.fillStyle='#4b545b';g.fillRect(108,36,46,82);g.fillRect(166,36,46,82)
      g.strokeStyle='#3d2410';g.lineWidth=4;g.strokeRect(104,112,54,10);g.strokeRect(162,112,54,10)
      badge('重台钳压痕',160,32,'#ffe496','#2b353e',0,14)
      break
    }
    case 'tubes_seal':{
      g.fillStyle='#b88e5b';g.fillRect(48,28,224,124)
      g.fillStyle='#efe1be';g.fillRect(128,28,64,124)
      badge('车行封 · 30条',160,92,'#f6efd8','#1e5441',0,19)
      break
    }
    case 'drill_broken':{
      g.fillStyle='#3c464f';g.fillRect(92,56,110,44);g.fillRect(106,96,30,44)
      g.strokeStyle='#c94a2d';g.lineWidth=5;g.beginPath();g.moveTo(116,138);g.lineTo(86,158);g.stroke()
      badge('断线 · 裂壳',210,136,'#fff','#7a2f22',0,14)
      break
    }
    case 'display_tlr':{
      g.fillStyle='#24313d';g.fillRect(62,18,196,144)
      g.fillStyle='#14181e';g.fillRect(118,34,84,102)
      g.strokeStyle='#b4c5d1';g.lineWidth=5
      g.beginPath();g.arc(160,62,19,0,Math.PI*2);g.stroke()
      g.beginPath();g.arc(160,108,19,0,Math.PI*2);g.stroke()
      badge('展示柜双反',160,148,'#15212c','#ffda68',0,14)
      break
    }
    case 'sample_sticker':{
      g.fillStyle='#232930';g.fillRect(58,24,204,132)
      badge('陈列样品',160,72,'#7c1e16','#ffe182',-0.1,24)
      g.fillStyle='#cbd6de';g.font='700 14px sans-serif';g.textAlign='center';g.fillText('背面无快门线孔',160,126)
      break
    }
    case 'desiccant_blue':{
      g.fillStyle='#d4dde3';g.fillRect(66,34,188,112)
      for(let i=0;i<26;i++){
        g.fillStyle=i%3?'#2378c9':'#4ea1f0'
        g.beginPath();g.arc(88+((i*37)%144),54+((i*29)%72),8,0,Math.PI*2);g.fill()
      }
      badge('蓝色干燥剂 · 干燥',160,148,'#fff','#154d80',0,14)
      break
    }
    case 'insured_slip':{
      g.fillStyle='#f6ebd0';g.fillRect(52,18,216,144)
      g.strokeStyle='#8e2e1d';g.lineWidth=3;g.strokeRect(62,28,196,124)
      g.fillStyle='#8e2e1d';g.font='900 18px sans-serif';g.textAlign='center';g.fillText('保价声明',160,56)
      g.fillStyle='#1f2c36';g.font='900 24px sans-serif';g.fillText('精密仪器 1 件',160,98)
      g.fillStyle='#5b6872';g.font='700 13px sans-serif';g.fillText('核查对应箱件',160,132)
      break
    }
    case 'foam_invoice_417':{
      g.fillStyle='#242c34';g.fillRect(32,22,126,136)
      g.fillStyle='#0d1115'
      g.beginPath();g.arc(95,64,23,0,Math.PI*2);g.arc(95,116,23,0,Math.PI*2);g.fill()
      g.fillStyle='#f4e9cc';g.fillRect(170,22,118,136)
      g.fillStyle='#2b3842';g.font='700 14px sans-serif';g.textAlign='center';g.fillText('1962 发票',229,56)
      g.fillStyle='#a8301d';g.font='900 32px monospace';g.fillText('417',229,102)
      g.fillStyle='#4b5963';g.font='700 12px sans-serif';g.fillText('序号一致',229,136)
      break
    }
    case 'dry_cabinet_lock':{
      g.fillStyle='#68452a';g.fillRect(58,20,204,140)
      g.fillStyle='#d4a644';g.fillRect(142,88,36,34)
      badge('客存 勿动',160,58,'#efe2be','#8c281b',0,20)
      break
    }
    case 'expired_film':{
      g.fillStyle='#d49b2a';g.fillRect(62,36,196,108)
      badge('有效期 1998',160,90,'#fff','#6c2214',-0.06,22)
      break
    }
    case 'halftone_print':{
      g.fillStyle='#d9cfb8';g.fillRect(46,24,228,132)
      g.fillStyle='#42586c'
      for(let y=38;y<144;y+=12)for(let x=60;x<260;x+=12){g.beginPath();g.arc(x,y,3.2,0,Math.PI*2);g.fill()}
      badge('整齐印刷网点',160,142,'#fff','#22303c',0,15)
      break
    }
    case 'projector_dent':{
      g.fillStyle='#3c464f';g.fillRect(62,48,144,86)
      g.strokeStyle='#8895a0';g.lineWidth=6;g.beginPath();g.arc(218,86,28,0.2,Math.PI*1.8);g.stroke()
      badge('皮带断 · 筒口凹',160,146,'#fff','#7a2f1d',0,15)
      break
    }
    case 'doc_invoice':{
      g.fillStyle='#f4e8ca';g.fillRect(58,20,204,140)
      g.strokeStyle='#4e4334';g.lineWidth=2;g.strokeRect(68,30,184,120)
      g.fillStyle='#2a3842';g.font='900 18px sans-serif';g.textAlign='center';g.fillText('原装单据',160,64)
      g.fillStyle='#6c5c46';g.fillRect(92,86,136,5);g.fillRect(92,102,108,5);g.fillRect(92,118,120,5)
      break
    }
    case 'detail_damage':{
      g.fillStyle='#4b3f36';g.fillRect(46,28,228,124)
      g.strokeStyle='#d6a278';g.lineWidth=4
      g.beginPath();g.moveTo(92,48);g.lineTo(154,96);g.lineTo(192,82);g.lineTo(226,128);g.stroke()
      badge('有明显磨损/裂痕',160,142,'#fff','#75301f',0,15)
      break
    }
    case 'tag_high':{
      g.fillStyle='#8c6742';g.fillRect(42,24,236,132)
      badge('标价/旧封',160,86,'#f6eed4','#8b2f1d',-0.08,22)
      break
    }
    default:{
      g.fillStyle='#6d5e4b';g.fillRect(48,26,224,128)
      badge('现场实拍特写',160,90,'#1b2630','#f4e2b8',0,18)
      break
    }
  }
  g.restore()
  return c.toDataURL('image/png')
}

export function closeupArt(visual,small=false){
  const key=`${visual}:${small?'s':'l'}`
  if(cache.has(key))return cache.get(key)
  const url=small?drawCard(visual,128,76):drawCard(visual,360,202)
  if(url)cache.set(key,url)
  return url
}

export const CLUE_ICON={
  eye:'👁',
  tag:'🏷',
  doc:'📄',
  weight:'⚖',
  detail:'🔍'
}
