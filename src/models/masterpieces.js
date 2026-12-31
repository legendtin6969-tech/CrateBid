import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeParts } from '../world/merge.js';

const PI = Math.PI;
const TAU = 2 * PI;
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const origin = new THREE.Vector3();
const zeroRotation = new THREE.Quaternion();
const textureCache = new Map();

function sharedMap(key, create) {
  if (!textureCache.has(key)) textureCache.set(key, create());
  return textureCache.get(key);
}
const vec = (x, y, z) => new THREE.Vector3(x, y, z);

function randomSeed(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function canvasMap(w, h, draw) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d');
  if (!context) return null;
  draw(context, w, h);
  const result = new THREE.CanvasTexture(canvas);
  result.colorSpace = THREE.SRGBColorSpace;
  result.anisotropy = 4;
  return result;
}

function mat(name, color, metalness, roughness, options = {}) {
  const result = new THREE.MeshStandardMaterial({ color, metalness, roughness, ...options });
  result.name = name;
  return result;
}

function gloss(name, color, metalness, roughness, options = {}) {
  const result = new THREE.MeshPhysicalMaterial({
    color, metalness, roughness, clearcoat: .52, clearcoatRoughness: .18, ...options,
  });
  result.name = name;
  return result;
}

function gilt() {
  return {
    base: mat('Muted antique gold', 0xb58a46, .76, .39),
    edge: mat('Polished rolled gold', 0xe6bb68, .85, .25),
    dark: mat('Oxidized gold recesses', 0x64432b, .72, .47),
  };
}

function pathFor(points, type = THREE.Shape) {
  const path = new type();
  path.moveTo(...points[0]);
  for (const point of points.slice(1)) path.lineTo(...point);
  path.closePath();
  return path;
}

function roundRect(w, h, bevel, x = 0, y = 0) {
  return [[x-w/2+bevel,y-h/2],[x+w/2-bevel,y-h/2],[x+w/2,y-h/2+bevel],[x+w/2,y+h/2-bevel],
    [x+w/2-bevel,y+h/2],[x-w/2+bevel,y+h/2],[x-w/2,y+h/2-bevel],[x-w/2,y-h/2+bevel]];
}

function extrusion(shape, depth, bevel) {
  return new THREE.ExtrudeGeometry(shape, {
    depth, steps: 1, curveSegments: 18, bevelEnabled: bevel > 0,
    bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2,
  });
}

function builder() {
  const batches = new Map();
  return {
    add(geometry, material, position = origin, rotation = zeroRotation, castShadow = true) {
      const quat = rotation.isEuler ? new THREE.Quaternion().setFromEuler(rotation) : rotation;
      geometry.applyQuaternion(quat);
      geometry.translate(...position.toArray());
      geometry.clearGroups();
      const key = material.uuid + castShadow;
      if (!batches.has(key)) batches.set(key, { material, castShadow, geometries: [] });
      batches.get(key).geometries.push(geometry);
    },
    box(w,h,d,x,y,z,material,bevel=0) {
      this.add(bevel ? new RoundedBoxGeometry(w,h,d,2,bevel) : new THREE.BoxGeometry(w,h,d),
        material,vec(x,y,z));
    },
    disc(r, depth, x,y,z,material, count=48, direction=Z) {
      this.add(new THREE.CylinderGeometry(r,r,depth,count),material,vec(x,y,z),
        new THREE.Quaternion().setFromUnitVectors(Y,direction));
    },
    ring(r,t,x,y,z,material,count=64,direction=Z) {
      this.add(new THREE.TorusGeometry(r,t,7,count),material,vec(x,y,z),
        new THREE.Quaternion().setFromUnitVectors(Z,direction));
    },
    revolution(profile, x,y,z,material,direction=Y,count=88,from=0,span=TAU) {
      this.add(new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),count,from,span),
        material,vec(x,y,z),new THREE.Quaternion().setFromUnitVectors(Y,direction));
    },
    plate(points,z,d,material,bevel=0) {
      this.add(extrusion(pathFor(points),d,bevel),material,vec(0,0,z));
    },
    wire(points,r,material,closed=false,count=26) {
      const curve = new THREE.CatmullRomCurve3(points.map((p)=>vec(...p)),closed);
      this.add(new THREE.TubeGeometry(curve,count,r,6,closed),material);
    },
    orb(r,x,y,z,sx,sy,sz,material,rotation) {
      const geometry = new THREE.SphereGeometry(r,12,8).scale(sx,sy,sz);
      this.add(geometry,material,vec(x,y,z),rotation);
    },
    face(w,h,x,y,z,material,rotation) {
      this.add(new THREE.PlaneGeometry(w,h),material,vec(x,y,z),rotation,false);
    },
    finish(kind) {
      const group = new THREE.Group();
      group.name = kind;
      for (const { material, castShadow, geometries } of batches.values()) {
        const geometry = mergeParts(geometries);
        if (geometries.length > 1) for (const original of geometries) original.dispose();
        const mesh = new THREE.Mesh(geometry,material);
        mesh.name = material.name;
        mesh.castShadow = castShadow;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
      const bounds = new THREE.Box3().setFromObject(group, true);
      const center = bounds.getCenter(vec(0,0,0));
      group.userData.modelOffset = [-center.x,-bounds.min.y,-center.z];
      for (const mesh of group.children) {
        mesh.geometry.translate(-center.x,-bounds.min.y,-center.z);
        mesh.geometry.computeBoundingSphere();
      }
      return group;
    },
  };
}

function petal(c, x, y, length, width, angle, fill) {
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(0,0);
  c.bezierCurveTo(-width,-length*.3,-width*.45,-length*.89,0,-length);
  c.bezierCurveTo(width*.45,-length*.89,width,-length*.3,0,0);
  c.fillStyle = fill;
  c.fill();
  c.restore();
}

function vaseArt(authentic) {
  return canvasMap(1536,896,(c,w,h) => {
    const random = randomSeed(18362);
    const blue = c.createLinearGradient(0,0,0,h);
    for (const [at,color] of [[0,'#1a3654'],[.11,'#234d71'],[.29,'#274d70'],
      [.52,'#163f67'],[.76,'#224f78'],[.90,'#1b4266'],[1,'#102a40']]) blue.addColorStop(at,color);
    c.fillStyle = blue;
    c.fillRect(0,0,w,h);
    for (let i=0; i<9300; i++) {
      c.fillStyle = i%3===0 ? '#afc8de1b' : '#04132e19';
      c.fillRect(random()*w,random()*h,1+random()*4,1+random()*3);
    }
    const white = '#eef0d9';
    const light = '#add0db';
    const faded = '#9ebccb';
    for (const y of [34,42,101,109,183,194,695,704,767,779,855,866]) {
      c.fillStyle = y%2 ? light : white;
      c.fillRect(0,y,w,y%2 ? 2 : 3);
    }
    for (let x=-32; x<w+40; x+=64) {
      for (const y of [72,145,739,819]) {
        const lift = authentic ? Math.sin(x*.021+y)*4 : 0;
        const offset = !authentic && y===145 && x>62 && x<246 ? 11 : 0;
        const yy = y+offset;
        c.strokeStyle = white;
        c.lineWidth = 2;
        c.beginPath(); c.moveTo(x-32,yy);
        c.quadraticCurveTo(x-17,yy-23+lift,x,yy);
        c.quadraticCurveTo(x+17,yy+23+lift,x+32,yy);
        c.stroke();
        petal(c,x,yy-3,17+lift,8,-.85,light);
        petal(c,x,yy+3,17-lift,8,PI-.85,light);
      }
    }
    if (!authentic) {
      const seam = c.createLinearGradient(46,0,72,0);
      seam.addColorStop(0,'#8fc5ed00');
      seam.addColorStop(.62,'#cae5ed63');
      seam.addColorStop(.69,'#132a5d91');
      seam.addColorStop(1,'#132a5d00');
      c.fillStyle=seam;
      c.beginPath();c.moveTo(47,115);c.lineTo(75,123);c.lineTo(71,253);c.lineTo(61,278);
      c.lineTo(56,224);c.closePath();c.fill();
    }
    for (let k=0; k<8; k++) {
      const center = k*w/8 + w/16;
      c.strokeStyle = white;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(center-68,675);
      c.bezierCurveTo(center-34,608,center+87,575,center+64,482);
      c.bezierCurveTo(center+44,396,center-82,399,center-58,326);
      c.bezierCurveTo(center-39,278,center+2,261,center+23,219);
      c.stroke();
      for (const [x,y,size,angle] of [[-38,635,62,-.91],[4,605,52,.88],[47,567,53,2.33],
        [63,524,45,.59],[54,458,52,-.67],[15,418,49,.61],[-46,384,44,-.87],
        [-59,347,43,-.55],[-25,283,44,1.05],[12,247,34,-.68]]) {
        petal(c,center+x,y,size,size*.30,angle,white);
        petal(c,center+x,y,size*.68,size*.13,angle+.12,light);
      }
      for (const [x,y,r,n] of [[-24,569,40,8],[26,460,49,9],[-31,321,38,8],[58,270,25,6]]) {
        for(let i=0;i<n;i++) {
          const a = i*TAU/n;
          petal(c,center+x,y,r,r*.37,a,white);
          petal(c,center+x,y,r*.68,r*.19,a+.03,faded);
        }
        c.fillStyle = white;
        c.beginPath(); c.arc(center+x,y,r*.17,0,TAU); c.fill();
        c.fillStyle = '#315875';
        c.beginPath(); c.arc(center+x,y,r*.085,0,TAU); c.fill();
      }
      c.strokeStyle = light; c.lineWidth = 2;
      for (const [x,y,flip] of [[38,663,1],[-60,481,-1],[72,322,1],[-68,245,-1]]) {
        c.beginPath(); c.moveTo(center+x-25*flip,y+13);
        c.bezierCurveTo(center+x+42*flip,y+10,center+x+23*flip,y-32,center+x+8*flip,y-11);
        c.quadraticCurveTo(center+x-4*flip,y+2,center+x+16*flip,y+2);
        c.stroke();
      }
    }
  });
}

function vase(damaged, authentic) {
  const b = builder();
  const {base,edge,dark}=gilt();
  const map = sharedMap(`vase/${authentic}`,()=>vaseArt(authentic));
  const porcelain = gloss('Cobalt-ground porcelain with underglaze flowers',map ? 0xffffff : 0x255c8a,.06,.28,
    { map,clearcoat:.8,clearcoatRoughness:.19 });
  const inside = gloss('Deep blue glazed interior',0x183452,.03,.34);
  const biscuit = mat('Unglazed porcelain foot',0xa99473,.05,.78);
  const profile = [[.105,.030],[.111,.039],[.108,.061],[.100,.087],[.112,.125],[.145,.173],
    [.179,.240],[.196,.295],[.193,.344],[.171,.386],[.133,.425],[.102,.457],
    [.088,.493],[.087,.532],[.095,.563],[.102,.573]];
  const curve = new THREE.SplineCurve(profile.map(([r,h])=>new THREE.Vector2(r,h)));
  const body = new THREE.LatheGeometry(curve.getPoints(102),108);
  const uv = body.getAttribute('uv');
  const pos = body.getAttribute('position');
  for (let i=0;i<uv.count;i++) uv.setY(i,(pos.getY(i)-.030)/.543);
  b.add(body,porcelain);
  b.revolution([[.101,.574],[.091,.575],[.083,.568],[.078,.554],[.073,.527],[.075,.485],
    [.087,.449],[.11,.415],[.129,.376],[.139,.332],[.131,.295],[0,.272]],0,0,0,inside);
  const footAngle=.18;
  const chipSpan=.41;
  const footFrom=damaged ? footAngle+chipSpan : 0;
  const footSpan=damaged ? TAU-chipSpan : TAU;
  b.revolution([[0,0],[.091,0],[.101,.003],[.109,.015],[.110,.030],[.104,.039]],0,0,0,biscuit,Y,88,footFrom,footSpan);
  b.revolution([[.108,.017],[.113,.019],[.114,.028],[.110,.035],[.108,.036]],0,0,0,dark,Y,88,footFrom,footSpan);
  b.revolution([[.108,.032],[.111,.032],[.1135,.035],[.111,.038],[.107,.037]],0,0,0,edge,Y,88,footFrom,footSpan);
  const stampBlue=mat('Cobalt kiln peaks',0x153a69,.07,.51);
  if (authentic) {
    b.wire([[-.032,0,.074],[-.025,-.0003,.084],[-.016,0,.076],
      [-.010,-.0003,.085],[.001,0,.073],[.010,-.0003,.085],[.019,0,.075],[.031,0,.079]],
      .0011,stampBlue,false,27);
  }
  if (damaged) {
    const ceramic=mat('Fresh porcelain fracture',0xd1c5a3,.03,.69);
    b.revolution([[0,.003],[.080,.003],[.089,.009],[.087,.017],[.101,.026],[.102,.038]],
      0,0,0,ceramic,Y,12,footAngle,chipSpan);
    for (const a of [footAngle,footAngle+chipSpan]) {
      b.wire([[.091*Math.sin(a),.003,.091*Math.cos(a)],[.104*Math.sin(a),.015,.104*Math.cos(a)],
        [.113*Math.sin(a),.025,.113*Math.cos(a)],[.107*Math.sin(a),.038,.107*Math.cos(a)]],
        .0019,ceramic,false,11);
    }
  }
  b.ring(.108,.0021,0,.049,0,base,88,Y);
  b.ring(.092,.00145,0,.541,0,edge,92,Y);
  const lipFrom=damaged ? .57 : 0;
  const lipSpan=damaged ? TAU-.11 : TAU;
  b.revolution([[.096,.561],[.102,.564],[.106,.570],[.106,.575],[.103,.581],[.096,.583],
    [.091,.581],[.089,.575],[.091,.571]],0,0,0,base,Y,100,lipFrom,lipSpan);
  b.revolution([[.100,.577],[.103,.577],[.104,.579],[.102,.580],[.099,.580]],0,0,0,edge,Y,96,lipFrom,lipSpan);
  b.revolution([[.092,.579],[.094,.581],[.093,.582],[.091,.581]],0,0,0,edge,Y,96,lipFrom,lipSpan);
  if (damaged) {
    const fissure=mat('Jagged glaze fracture',0x0e263e,.11,.56);
    const ceramic=mat('Bare porcelain at lip fracture',0xd5ccae,.06,.66);
    const neckSurface=(angle,y)=>{
      const p=curve.getPoints(260).reduce((best,pt)=>Math.abs(pt.y-y)<Math.abs(best.y-y)?pt:best);
      return [(p.x+.0012)*Math.sin(angle),y,(p.x+.0012)*Math.cos(angle)];
    };
    const crack=[[.51,.580],[.54,.562],[.47,.543],[.56,.524],[.47,.504],[.51,.482],[.42,.464],[.47,.447],[.45,.429]];
    b.wire(crack.map(([angle,y])=>neckSurface(angle,y)),.0013,fissure,false,36);
    b.wire([[.56,.524],[.66,.519],[.72,.508]].map(([angle,y])=>neckSurface(angle,y)),.00088,fissure,false,11);
    b.revolution([[.090,.572],[.095,.574],[.097,.570],[.092,.568]],0,0,0,ceramic,Y,10,.46,.11);
  }
  return b.finish('vase');
}

function paintingImage(authentic) {
  return canvasMap(1160,770,(c,w,h) => {
    const random = randomSeed(11237);
    const horizon = 408;
    const sunX = 438;
    const sunY = 323;
    const sky = c.createLinearGradient(0,0,0,horizon);
    for (const [at,color] of [[0,'#18304b'],[.22,'#526475'],[.43,'#8c7280'],
      [.63,'#bf8480'],[.81,'#e3ae8b'],[1,'#f4cb8d']]) sky.addColorStop(at,color);
    c.fillStyle=sky;
    c.fillRect(0,0,w,horizon);
    const glow=c.createRadialGradient(sunX,sunY,0,sunX,sunY,331);
    glow.addColorStop(0,'#ffeab7');
    glow.addColorStop(.18,'#ffe3a7b5');
    glow.addColorStop(1,'#f5b27400');
    c.fillStyle=glow; c.fillRect(0,0,w,horizon);
    for(let i=0;i<3400;i++){
      const x=random()*w;
      const y=random()*horizon;
      const ridge = Math.sin(x*.006 + Math.sin(x*.003)*1.1 + y*.054);
      const wave = Math.sin(x*.0023+y*.073)+(random()-.5)*.76;
      if(ridge*.35+wave < .32) continue;
      c.fillStyle = y<200 ? ['#29395013','#34435a22','#a5918a30','#d1b2ac16'][i%4] :
        ['#76506b2f','#c4817c38','#ffc79543','#ffdeb333'][i%4];
      c.save(); c.translate(x,y); c.rotate((random()-.65)*.10);
      c.fillRect(0,0,7+random()*64,1+random()*6); c.restore();
    }
    c.fillStyle='#ffdea2';
    c.beginPath(); c.arc(sunX,sunY,31,0,TAU); c.fill();
    c.fillStyle='#fff0bd';
    c.beginPath(); c.arc(sunX-1,sunY-2,27,0,TAU); c.fill();
    for(let i=0;i<13;i++) {
      const y=sunY+1+i*2;
      c.fillStyle=i%2===0?'#ffc48673':'#f4cc9677';
      c.fillRect(sunX-29+random()*11,y,51+random()*19,.7+random()*1.7);
    }
    const sea=c.createLinearGradient(0,horizon,0,h);
    for (const [at,color] of [[0,'#a88c79'],[.14,'#737481'],[.46,'#3d5b72'],[1,'#142f47']]) sea.addColorStop(at,color);
    c.fillStyle=sea; c.fillRect(0,horizon,w,h-horizon);
    c.fillStyle='#685b64';
    c.beginPath(); c.moveTo(w,horizon+7); c.lineTo(w,366); c.lineTo(1108,372); c.lineTo(1069,384);
    c.lineTo(1028,389); c.lineTo(984,394); c.lineTo(933,405); c.lineTo(871,409); c.closePath(); c.fill();
    c.fillStyle='#6f676c';
    c.beginPath(); c.moveTo(0,384);c.lineTo(70,392);c.lineTo(139,405);c.lineTo(214,408);
    c.lineTo(0,411);c.closePath();c.fill();
    for(let i=0;i<10500;i++){
      const y=horizon+random()*(h-horizon);
      const x=random()*w;
      const depth=(y-horizon)/(h-horizon);
      const flare=.29+depth*.48;
      const glint = 1-Math.abs(x-sunX-Math.sin(y*.074)*24)/(82+depth*222);
      const inGlow = glint*flare > random()-.16;
      const paint = inGlow ? ['#ebaa746f','#f7ca8688','#d996667b','#fad49690','#a66d6045'] :
        ['#11273d6a','#79919351','#52798e66','#91a7a66b','#324a646b','#add0c340'];
      c.strokeStyle=paint[i%paint.length];
      const length=(4+random()*34)*(.39+depth*.98);
      c.lineWidth=(.35+random()*1.6)*(.59+depth*.86);
      c.beginPath(); c.moveTo(x,y);
      c.quadraticCurveTo(x+length*.45,y-1.1*random(),x+length,y-1.6*random());
      c.stroke();
    }
    const poly = (points,fill)=>{
      c.beginPath(); c.moveTo(...points[0]);
      for(const p of points.slice(1)) c.lineTo(...p);
      c.closePath(); c.fillStyle=fill; c.fill();
    };
    c.fillStyle='#2b2b34';
    c.beginPath();c.moveTo(666,427);c.bezierCurveTo(748,444,839,442,930,410);
    c.bezierCurveTo(899,438,883,458,858,466);
    c.bezierCurveTo(790,471,712,451,680,446);c.closePath();c.fill();
    c.strokeStyle='#bf815b'; c.lineWidth=3;
    c.beginPath();c.moveTo(680,432);c.quadraticCurveTo(813,457,925,416);c.stroke();
    c.strokeStyle='#493742'; c.lineWidth=5;
    c.beginPath();c.moveTo(695,442);c.quadraticCurveTo(819,470,905,430);c.stroke();
    for(let i=0;i<14;i++){
      c.fillStyle=i%3?'#c19a72':'#795046'; c.fillRect(721+i*11,444+Math.sin(i*.24)*10-i*.08,3.3,2.5);
    }
    poly([[668,425],[707,424],[711,433],[674,432]],'#302c34');
    poly([[895,414],[955,387],[960,388],[914,417]],'#3e3339');
    for(const [x,top] of [[722,261],[797,182],[864,229]]){
      c.strokeStyle='#3d3437';c.lineWidth=3.3;c.beginPath();c.moveTo(x+9,444);
      c.lineTo(x,top);c.stroke();
      c.strokeStyle='#c38667';c.lineWidth=1;c.beginPath();c.moveTo(x+11,443);
      c.lineTo(x+2,top);c.stroke();
    }
    const sail=(coords,bright,shade)=>{
      const [a,b,d,e]=coords;
      const skin=c.createLinearGradient(...a,...d);
      skin.addColorStop(0,bright);skin.addColorStop(.54,'#c49b7f');skin.addColorStop(1,shade);
      c.beginPath();c.moveTo(...a);c.quadraticCurveTo((a[0]+b[0])*.5,a[1]-3,...b);
      c.quadraticCurveTo(b[0]-18,b[1]+(d[1]-b[1])*.52,...d);
      c.quadraticCurveTo((d[0]+e[0])*.5,e[1]+10,...e);
      c.quadraticCurveTo(e[0]+19,e[1]-(e[1]-a[1])*.53,...a);
      c.fillStyle=skin;c.fill();
      c.save();c.clip();
      for(let i=0;i<55;i++){
        c.strokeStyle = i%2?'#f6d0a93c':'#91626024';
        const x=e[0]+random()*(b[0]-e[0]);
        const y=a[1]+random()*(e[1]-a[1]);
        c.lineWidth=.6+random()*1.7;c.beginPath();c.moveTo(x,y);
        c.quadraticCurveTo(x+10,y+12,x+random()*12,y+22);c.stroke();
      }
      c.restore();
      c.strokeStyle='#66505a'; c.lineWidth=1;
      c.beginPath();c.moveTo(a[0]-3,a[1]);c.lineTo(b[0]+3,b[1]);c.stroke();
    };
    sail([[695,288],[752,289],[745,339],[686,335]],'#e3ba96','#84616d');
    sail([[683,343],[757,346],[748,406],[667,402]],'#d9ad8b','#795766');
    sail([[773,213],[827,220],[822,255],[765,253]],'#ebc8a3','#9b716c');
    sail([[759,266],[839,270],[835,326],[747,318]],'#ecd0a8','#8e6065');
    sail([[745,333],[843,335],[841,404],[726,396]],'#e9bd95','#795760');
    sail([[847,257],[897,260],[893,301],[841,296]],'#e3b68f','#755560');
    sail([[838,310],[908,312],[903,365],[825,365]],'#ddab83','#77515a');
    poly([[890,324],[944,393],[903,382]],'#ad8072');
    poly([[797,182],[819,187],[832,180],[824,196],[800,196]],'#97585a');
    for(const [a,b] of [[[798,185],[940,397]],[[861,231],[937,407]],[[724,262],[794,197]],
      [[797,186],[735,421]],[[869,233],[817,435]],[[859,229],[747,420]],[[722,263],[679,426]],
      [[797,192],[868,237]],[[797,189],[727,262]],[[863,231],[881,420]]]){
      c.strokeStyle='#4c3c416f';c.lineWidth=.94;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
    }
    for(const [x,y,scale] of [[247,246,1],[273,229,.74],[298,263,.62],[554,173,.82],[589,194,.61]]) {
      c.save();c.translate(x,y);c.scale(scale,scale);
      c.strokeStyle='#715964';c.lineWidth=2;
      c.beginPath();c.moveTo(-11,-1);c.quadraticCurveTo(-5,-4,0,1);c.quadraticCurveTo(5,-4,12,-3);c.stroke();
      c.restore();
    }
    for (let i=0;i<63000;i++) {
      c.fillStyle=i%2?'#180c140b':'#fff3db0c';
      c.fillRect(random()*w,random()*h,1.2,1);
    }
    c.font=authentic ? 'italic 17px serif' : '15px serif';
    c.fillStyle='#bd9a7db7';c.fillText('L. S. / 27',1053,719);
    if (!authentic) {
      for(let y=horizon;y<h;y+=6.3){
        for(let x=0;x<w;x+=6.3){
          c.fillStyle='#1c2b4580';
          c.beginPath();c.arc(x+(Math.floor(y/6.3)%2)*3.15,y,1.13,0,TAU);c.fill();
        }
      }
    }
  });
}

function frameRing(b, outer, inner, y, z, depth, bevel, material, cracked=false) {
  const points=roundRect(...outer,0,y);
  const left=-outer[0]/2;
  if (cracked) points.splice(7,0,[left,y+.125],[left+.018,y+.114],[left+.028,y+.092],
    [left+.007,y+.107],[left,y+.101]);
  const shape=pathFor(points);
  shape.holes.push(pathFor(roundRect(...inner,0,y).reverse(),THREE.Path));
  b.add(extrusion(shape,depth,bevel),material,vec(0,0,z));
}

function painting(damaged, authentic) {
  const b=builder();
  const {base,edge,dark}=gilt();
  const wood=mat('Dark walnut stretcher and easel',0x563323,.12,.6);
  const cloth=mat('Unbleached canvas back',0xa08766,.04,.75);
  const map=sharedMap(`painting/${authentic}`,()=>paintingImage(authentic));
  const art=mat(authentic ? 'Harbor at Dusk oil on linen' : 'Screen-printed Harbor at Dusk',
    map ? 0xffffff : 0xaf8f77,0,authentic ? .79 : .37,
    { map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:map ? .13 : 0 });
  const y=.528;
  b.box(1.265,.920,.067,0,y,-.008,wood,.015);
  b.box(1.120,.772,.012,0,y,-.047,cloth,.004);
  for(const x of [-.53,.53]) {
    b.box(.015,.805,.013,x,y,-.054,wood,.003);
  }
  b.box(1.081,.016,.018,0,y,-.053,wood,.004);
  b.ring(.024,.004,0,y+.396,-.054,dark,28);
  b.wire([[-.478,y+.29,-.057],[-.287,y+.32,-.064],[0,y+.394,-.060],
    [.282,y+.322,-.060],[.478,y+.29,-.057]],.0026,dark,false,28);
  b.box(1.127,.785,.019,0,y,.035,cloth,.006);
  if (!damaged) {
    b.face(1.112,.766,0,y,.046,art);
  } else {
    const holes=[[-.218,y+.164,.0085],[.145,y-.109,.0082]];
    const canvas=pathFor(roundRect(1.112,.766,0,0,y));
    const voidMaterial=mat('Dark opening behind punctured linen',0x2c2626,.01,.91);
    const thread=mat('Exposed frayed linen fibres',0xa29982,.01,.85);
    for(const [x,yy,r] of holes) {
      holeCircle(canvas,x,yy,r);
      b.disc(r*.996,.00045,x,yy,.0452,voidMaterial,22);
      b.wire([[x-r*1.28,yy-r*.31,.0465],[x-r*.2,yy-r*.84,.0468],
        [x+r*.61,yy-r*.77,.0467],[x+r*1.13,yy-r*.23,.0465]],.00115,thread,false,12);
      b.wire([[x+r*.55,yy+r*.92,.0463],[x+r*.95,yy+r*1.25,.0465],
        [x+r*1.28,yy+r*1.91,.0464]],.00065,thread,false,8);
    }
    const geometry=new THREE.ShapeGeometry(canvas,16);
    const position=geometry.getAttribute('position');
    const uv=geometry.getAttribute('uv');
    for(let i=0;i<uv.count;i++)uv.setXY(i,(position.getX(i)+.556)/1.112,(position.getY(i)-y+.383)/.766);
    b.add(geometry,art,vec(0,0,.046),undefined,false);
  }
  if (authentic) {
    const impasto=mat('Raised apricot highlights',0xdcb092,.04,.63);
    for(const [x,yy,width] of [[.204,.723,.021],[.228,.720,.025],[.212,.717,.013],[.244,.715,.017]]) {
      b.plate([[x-width,yy-.0009],[x+width*.59,yy-.0022],[x+width,yy],
        [x+.001,yy+.0012],[x-width*.77,yy+.0014]],.0462,.0008,impasto);
    }
  }
  frameRing(b,[1.310,.967,.025],[1.130,.794,.008],y,.012,.043,.012,dark,damaged);
  frameRing(b,[1.286,.945,.019],[1.111,.775,.007],y,.046,.028,.010,base,damaged);
  frameRing(b,[1.287,.947,.019],[1.262,.923,.017],y,.071,.011,.003,edge,damaged);
  frameRing(b,[1.254,.915,.018],[1.229,.890,.015],y,.076,.006,.003,dark,damaged);
  if(damaged) {
    const split=mat('Exposed walnut in split gesso',0x3a2422,.02,.84);
    b.wire([[-.649,y+.114,.082],[-.628,y+.107,.084],[-.612,y+.099,.091],[-.596,y+.115,.091],
      [-.578,y+.094,.088],[-.558,y+.089,.088]],.0036,split,false,23);
    b.wire([[-.624,y+.108,.084],[-.610,y+.132,.089],[-.598,y+.153,.086]],.0017,split,false,11);
  }
  frameRing(b,[1.160,.822,.014],[1.119,.783,.006],y,.073,.012,.004,base);
  frameRing(b,[1.117,.781,.008],[1.100,.764,.003],y,.078,.008,.003,edge);
  for (const side of [-1,1]) {
    const ornament = (x,y,angle) => {
      b.orb(.013,x,y,.081,1.52,.53,.43,edge,new THREE.Euler(0,0,angle));
      b.orb(.0058,x,y,.088,1,1,.51,base);
    };
    for(let i=-14;i<=14;i++) ornament(i*.038,y+side*.428,-side*.67);
    for(let i=-9;i<=9;i++) {
      if (damaged && side===-1 && i===3) continue;
      ornament(side*.602,y+i*.039,side*(PI/2-.67));
    }
    for(const top of [-1,1]){
      const x=side*.585;
      const j=y+top*.406;
      for(let i=0;i<7;i++){
        const a=TAU*i/7;
        b.orb(.021,x+Math.cos(a)*.026,j+Math.sin(a)*.026,.091,1,.45,.37,
          edge,new THREE.Euler(0,0,a));
      }
      b.orb(.019,x,j,.094,1,1,.38,base);
      b.ring(.011,.0025,x,j,.103,dark,27);
    }
  }
  b.box(.511,.061,.233,0,.030,-.024,wood,.015);
  b.box(.538,.020,.249,0,.017,-.024,dark,.007);
  b.box(.502,.032,.031,0,.071,.071,base,.005);
  b.box(.038,.184,.070,0,.124,-.067,wood,.010);
  return b.finish('painting');
}

function polar(r,a,x=0,y=0){
  return [x+r*Math.sin(a),y+r*Math.cos(a)];
}

function holeCircle(shape,x,y,r){
  const hole=new THREE.Path();
  hole.absarc(x,y,r,0,TAU,true);
  shape.holes.push(hole);
}

function watchDial() {
  return canvasMap(864,864,(c,w,h)=>{
    c.fillStyle='#ddd0a6'; c.fillRect(0,0,w,h);
    const patina=c.createRadialGradient(w*.47,h*.41,5,w*.5,h*.5,w*.71);
    patina.addColorStop(0,'#f0e5bc');patina.addColorStop(.68,'#e4d5ad');patina.addColorStop(1,'#a48763');
    c.fillStyle=patina;c.fillRect(0,0,w,h);
    const random=randomSeed(121);
    for(let i=0;i<6300;i++){
      c.fillStyle=i%2?'#604f2b25':'#fff1d14f';c.fillRect(random()*w,random()*h,random()*1.9,1);
    }
    c.textAlign='center';c.textBaseline='middle';
    for(const [r,color] of [[393,'#634c3f'],[406,'#9b7f5f'],[340,'#8e725a']]){
      c.beginPath();c.arc(432,432,r,0,TAU);c.strokeStyle=color;c.lineWidth=2;c.stroke();
    }
    for(let k=0;k<60;k++){
      const a=k*TAU/60;
      c.beginPath();c.moveTo(432+Math.sin(a)*401,432-Math.cos(a)*401);
      const end=k%5===0?382:389;
      c.lineTo(432+Math.sin(a)*end,432-Math.cos(a)*end);
      c.strokeStyle='#483e34';c.lineWidth=k%5===0?3:1;c.stroke();
    }
    const numeral=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    c.font='bold 53px serif';
    c.fillStyle='#332d2b';
    for(let i=0;i<numeral.length;i++){
      const a=i*TAU/12;
      c.fillText(numeral[i],432+Math.sin(a)*352,435-Math.cos(a)*352);
    }
    c.font='bold 25px serif';c.fillText('V E S P E R   &   T I D E',432,252);
    c.font='italic 20px serif';c.fillText('Open Escapement',432,285);
  });
}

function cog(b, cx,cy,z,r,teeth,material, rim, hub, rotation) {
  const points=[];
  for(let i=0;i<teeth;i++){
    for(const [f,scale] of [[0,.84],[.24,1],[.66,1],[.91,.84]]){
      points.push(polar(r*scale,rotation+(i+f)*TAU/teeth,cx,cy));
    }
  }
  const shape=pathFor(points);
  for(let i=0;i<4;i++){
    const [x,y]=polar(r*.49,i*TAU/4+rotation,cx,cy);
    holeCircle(shape,x,y,r*.201);
  }
  b.add(extrusion(shape,.0035,.0006),material,vec(0,0,z));
  b.ring(r*.69,.0009,cx,cy,z+.0041,rim,30);
  b.disc(r*.165,.003,cx,cy,z+.005,hub,16);
  b.ring(r*.17,.00075,cx,cy,z+.0065,rim,24);
}

function printedMovement(){
  return canvasMap(384,384,(c,w,h)=>{
    c.fillStyle='#253544';c.fillRect(0,0,w,h);
    for(const [x,y,r,teeth] of [[113,170,80,18],[265,180,72,17],[201,264,48,15]]){
      c.beginPath();
      for(let i=0;i<teeth*4;i++){
        const a=i*TAU/(teeth*4);
        const rad=r*(i%4===0 || i%4===3 ? .84 : 1);
        const xx=x+Math.cos(a)*rad;
        const yy=y+Math.sin(a)*rad;
        if(i===0)c.moveTo(xx,yy);else c.lineTo(xx,yy);
      }
      c.closePath();c.fillStyle='#ad874f';c.fill();
      c.strokeStyle='#e8cb78';c.lineWidth=3;
      c.beginPath();c.arc(x,y,r*.72,0,TAU);c.stroke();
      c.fillStyle='#273143';
      for(let i=0;i<5;i++){
        const a=i*TAU/5;
        c.beginPath();c.arc(x+Math.sin(a)*r*.48,y+Math.cos(a)*r*.48,r*.148,0,TAU);c.fill();
      }
      c.beginPath();c.arc(x,y,r*.12,0,TAU);c.fill();
    }
    for(let i=0;i<7;i++){
      const x=95+i*31;
      const y=67-Math.sin(i*PI/6)*17;
      c.fillStyle='#d2ac67';
      c.beginPath();c.moveTo(x,y-10);c.lineTo(x+2,y-2);c.lineTo(x+8,y);
      c.lineTo(x+2,y+2);c.lineTo(x,y+10);c.lineTo(x-2,y+2);c.lineTo(x-8,y);c.lineTo(x-2,y-2);
      c.closePath();c.fill();
    }
  });
}

function watch(damaged, authentic) {
  const b=builder();
  const {base,edge,dark}=gilt();
  const lacquer=mat('Deep midnight movement plate',0x202b33,.57,.47);
  const steel=mat('Blued steel hands',0x233b52,.71,.29);
  const leather=mat('Midnight leather display cradle',0x252322,.07,.65);
  const walnut=mat('Walnut display plinth',0x5b3024,.18,.43);
  const ruby=gloss('Synthetic ruby jewels',0x912c45,.31,.18);
  const map=sharedMap('watch/dial',watchDial);
  const dialMaterial=gloss('Ivory enamel Roman dial',map?0xffffff:0xe2cca1,.12,.43,{map,clearcoat:.18});
  const cy=.253;
  b.box(.345,.034,.190,0,.018,-.024,walnut,.012);
  b.box(.311,.013,.160,0,.039,-.024,leather,.005);
  b.box(.120,.012,.154,0,.006,-.025,dark,.004);
  for(const x of [-.077,.077]){
    b.wire([[x,.045,.009],[x,.062,.020],[x,.100,.031],[x*.76,.124,.035]],.0082,base,false,20);
    b.orb(.008,x*.76,.124,.035,1,1,1,edge);
  }
  b.box(.110,.169,.025,0,.125,-.063,leather,.011);
  b.box(.102,.016,.134,0,.047,-.031,dark,.006);
  b.disc(.144,.048,0,cy,0,base,76);
  b.ring(.141,.0061,0,cy,-.020,edge,78);
  b.ring(.142,.006,0,cy,.032,base,78);
  b.ring(.140,.0032,0,cy,.041,edge,84);
  b.disc(.134,.008,0,cy,-.029,dark,84);
  b.disc(.124,.004,0,cy,-.034,base,84);
  b.ring(.119,.0017,0,cy,-.037,edge,84);
  for(let i=0;i<12;i++) b.ring(.020+i*.0078,.00083,0,cy,-.037,dark,68);
  b.ring(.037,.0025,0,cy,-.039,edge,56);
  b.disc(.035,.002,0,cy,-.039,dark,46);
  b.ring(.032,.0010,0,cy,-.041,edge,48);
  for(let i=0;i<8;i++){
    const angle=i*TAU/8;
    b.plate([[0,cy],polar(.013,angle-.25,0,cy),
      polar(i%2 ? .021 : .028,angle,0,cy),polar(.013,angle+.25,0,cy)],
      -.043,.001,i%2 ? base : edge);
  }
  b.disc(.005,.002,0,cy,-.044,edge,28);
  for(let i=0;i<40;i++){
    const a=i*TAU/40;
    const [x,y]=polar(.144,a,0,cy);
    b.orb(.0022,x,y,.002,.83,.83,5.9,dark,new THREE.Euler(0,0,-a));
  }
  b.disc(.121,.011,0,cy,.035,lacquer,74);
  const apertureY=.205;
  const shape=new THREE.Shape();
  shape.absarc(0,cy,.131,0,TAU,false);
  holeCircle(shape,0,apertureY,.060);
  const face=new THREE.ShapeGeometry(shape,48);
  const uv=face.getAttribute('uv');
  const pos=face.getAttribute('position');
  for(let i=0;i<uv.count;i++)uv.setXY(i,(pos.getX(i)+.131)/.262,(pos.getY(i)-cy+.131)/.262);
  b.add(face,dialMaterial,vec(0,0,.046));
  b.ring(.131,.0046,0,cy,.048,edge,90);
  b.ring(.060,.0022,0,apertureY,.047,dark,78);
  b.ring(.0574,.0017,0,apertureY,.049,edge,78);
  if (authentic) {
    cog(b,-.024,.212,.044,.025,18,base,edge,steel,.12);
    cog(b,.023,.209,.044,.0225,17,edge,dark,base,.21);
    cog(b,.003,.181,.045,.016,15,dark,edge,edge,0);
    b.wire([[-.044,.176,.050],[-.021,.182,.052],[.001,.197,.054],
      [.004,.219,.054],[.013,.234,.052],[.030,.239,.049]],.0025,steel,false,22);
    for(const [x,y] of [[-.040,.176],[.005,.224],[.031,.238]]) {
      b.disc(.0042,.002,x,y,.052,edge,18);
      b.orb(.0028,x,y,.054,1,1,.62,ruby);
    }
    b.plate([[-.043,.233],[-.035,.247],[-.014,.257],[.014,.257],[.035,.247],
      [.043,.233],[.033,.235],[.011,.242],[-.012,.243],[-.032,.236]],.043,.003,base,.0008);
    for(let i=-3;i<=3;i++){
      const x=i*.010;
      const yy=.258-Math.abs(i)*.0044;
      const star=[[x,yy+.0025],[x+.0008,yy+.0006],[x+.0019,yy],[x+.0007,yy-.0006],
        [x,yy-.0023],[x-.0008,yy-.0006],[x-.002,yy],[x-.0006,yy+.0006]];
      b.plate(star,.047,.0005,dark);
    }
  } else {
    const movementMap=sharedMap('watch/printed-bridge',printedMovement);
    const foil=mat('Flat printed imitation bridge',movementMap ? 0xffffff : 0x665a4a,.09,.59,{map:movementMap});
    const geometry=new THREE.CircleGeometry(.0565,48);
    b.add(geometry,foil,vec(0,apertureY,.0497),undefined,false);
  }
  if (damaged) {
    const fracture=mat('Watch crystal fracture',0x687b83,.24,.41);
    const gleam=mat('Chipped edge of watch crystal',0xdde5d9,.34,.22);
    const cracks=[
      [[.106,.322,.068],[.093,.308,.070],[.076,.304,.071],[.062,.282,.071],
        [.040,.278,.071],[.030,.253,.071],[.006,.238,.070],[-.002,.219,.069]],
      [[.062,.282,.071],[.079,.268,.070],[.096,.267,.069],[.126,.249,.066]],
      [[.039,.278,.070],[.032,.296,.071],[.018,.309,.070],[.015,.333,.068]],
    ];
    for(const line of cracks) b.wire(line,.00082,fracture,false,24);
    b.wire(cracks[0].slice(0,5).map(([x,y,z])=>[x+.00085,y+.00045,z+.0003]),.00042,gleam,false,18);
    const spring=[];
    for(let i=0;i<=46;i++){
      const a=i*.42;
      const radius=.013*(1-i*.012);
      spring.push([-.022+Math.sin(a)*radius+.005*Math.sin(a*.53),.184+Math.cos(a)*radius,
        .055+Math.sin(a*.76)*.002]);
    }
    b.wire(spring,.0008,steel,false,58);
  }
  for(const [angle,length,width,m,z] of [[-1.03,.076,.010,steel,.055],[.82,.106,.007,steel,.059],[2.16,.091,.0022,base,.061]]){
    const [ex,ey]=polar(length,angle,0,cy);
    const [bx,by]=polar(-.019,angle,0,cy);
    const [mx,my]=polar(length*.68,angle,0,cy);
    const dx=Math.cos(angle)*width/2;
    const dy=-Math.sin(angle)*width/2;
    b.plate([[bx-dx,by-dy],[mx-dx,my-dy],[ex,ey],[mx+dx,my+dy],[bx+dx,by+dy]],z,.0015,m,.0006);
  }
  b.disc(.009,.006,0,cy,.062,base,34);
  b.disc(.004,.003,0,cy,.067,edge,28);

  b.disc(.018,.016,0,.400,0,dark,36,Y);
  b.disc(.023,.018,0,.416,0,base,44,Y);
  b.ring(.021,.0025,0,.425,0,edge,48,Y);
  for(let i=0;i<32;i++){
    const a=i*TAU/32;
    b.orb(.0019,.022*Math.sin(a),.415,.022*Math.cos(a),1,3,1,dark);
  }
  b.ring(.027,.0058,0,.452,0,edge,64);
  b.ring(.026,.0018,0,.452,.0045,base,64);
  return b.finish('watch');
}

function jewel(b,x,y,z,w,h,d,stone,angle=0,segments=8){
  const points=[];
  const uvs=[];
  const indices=[];
  const crossSection = [[.58,-.35],[1,0],[.67,.38]];
  for(const [scale,depth] of crossSection){
    for(let i=0;i<segments;i++){
      const a=(i+.5)*TAU/segments;
      points.push(Math.sin(a)*w*scale*.5,Math.cos(a)*h*scale*.5,d*depth);
      uvs.push((Math.sin(a)+1)*.5,(Math.cos(a)+1)*.5);
    }
  }
  for(let j=0;j<2;j++){
    for(let i=0;i<segments;i++){
      const a=j*segments+i;
      const n=j*segments+(i+1)%segments;
      indices.push(a,a+segments,n,n,a+segments,n+segments);
    }
  }
  const top=segments*2;
  for(let i=1;i<segments-1;i++) indices.push(top,top+i+1,top+i);
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geom.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geom.setIndex(indices);
  const facets=geom.toNonIndexed();
  geom.dispose();
  facets.computeVertexNormals();
  b.add(facets,stone,vec(x,y,z),new THREE.Euler(0,angle,0));
}

function crown(damaged, authentic) {
  const b=builder();
  const {base,edge,dark}=gilt();
  const blue=gloss('Faceted royal blue sapphire',0x123775,.51,.115,{
    clearcoat:.93,clearcoatRoughness:.07,specularIntensity:1.3,
  });
  const pale=gloss('Pale blue accent sapphire',0x6eabe6,.47,.14,{clearcoat:.92});
  const pearl=gloss('Ivory seed pearls',0xe6d3a9,.16,.24);
  const velvetGrain=sharedMap('crown/velvet',()=>canvasMap(192,192,(c,w,h)=>{
    const random=randomSeed(28);
    c.fillStyle='#888888';c.fillRect(0,0,w,h);
    for(let i=0;i<8000;i++){
      c.strokeStyle=i%2 ? '#d0d0d064' : '#2b2b2b75';
      c.lineWidth=.75;
      const x=random()*w;
      const y=random()*h;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+1+random()*3,y+random()*2);c.stroke();
    }
  }));
  if(velvetGrain) {
    velvetGrain.colorSpace=THREE.NoColorSpace;
    velvetGrain.wrapS=velvetGrain.wrapT=THREE.RepeatWrapping;
    velvetGrain.repeat.set(3,2);
  }
  const fabric=(name,color)=>gloss(name,color,.02,.85,{
    clearcoat:0,sheen:.58,sheenColor:new THREE.Color(0x922936),sheenRoughness:.82,
    bumpMap:velvetGrain,bumpScale:.00062,
  });
  const velvet=fabric('Dark crimson velvet cap',0x621220);
  const cushion=fabric('Oxblood velvet display cushion',0x651828);
  const lining=mat('Cushion braid and piping',0x9b393c,.12,.57);
  const wood=mat('Ebonized display base',0x282126,.07,.52);
  b.box(.390,.022,.372,0,.013,0,wood,.019);
  b.box(.388,.044,.370,0,.040,0,cushion,.021);
  b.box(.378,.007,.362,0,.041,0,lining,.003);
  b.box(.356,.026,.341,0,.064,0,cushion,.012);
  for(const [x,z] of [[-.169,-.160],[-.169,.160],[.169,-.160],[.169,.160]]){
    b.orb(.008,x,.052,z,1,.75,1,edge);
  }
  const band = [[.127,.089],[.150,.094],[.153,.107],[.153,.145],[.151,.157],
    [.142,.162],[.132,.159],[.139,.146],[.140,.111],[.132,.100],[.127,.089]];
  b.revolution(band,0,0,0,base);
  const zinc=mat('Exposed cast base metal',0x798181,.58,.59);
  if (!authentic) {
    for (const [angle,profile] of [[.25,[[0,.006],[.012,.008],[.023,.011],[.034,.005],[.023,.002],[.013,.004]]],
      [.44,[[0,.004],[.009,.010],[.019,.012],[.022,.005],[.016,.002],[.006,.002]]],
      [-.47,[[0,.003],[.009,.007],[.017,.008],[.020,.004],[.012,.002],[.005,.001]]]]) {
      const r=.1506;
      const shape=pathFor(profile);
      b.add(extrusion(shape,.0008,0),zinc,vec(Math.sin(angle)*r,.093,Math.cos(angle)*r),new THREE.Euler(0,angle,0));
    }
  } else {
    const stampTurn=new THREE.Euler(0,-.28,0);
    for(const [r,y,half] of [[.154,.108,1],[.155,.146,-1]]) {
      const placement=vec(Math.sin(-.28)*r,y,Math.cos(-.28)*r);
      const star=pathFor([[-.009,0],[-.002,.002*half],[0,.006*half],[.002,.002*half],[.009,0],[0,.001*half]]);
      b.add(extrusion(star,.0012,.0003),edge,placement,stampTurn);
    }
  }
  for(const [r,y,t,material] of [[.149,.100,.0037,edge],[.153,.108,.0020,dark],[.154,.119,.0015,edge],
    [.154,.146,.0018,dark],[.151,.155,.0035,edge],[.146,.160,.0018,base]]){
    b.ring(r,t,0,y,0,material,100,Y);
  }
  const cap = new THREE.SplineCurve([[.132,.110],[.140,.133],[.139,.163],[.126,.194],
    [.104,.222],[.075,.242],[.043,.250],[0,.252]].map(([r,h])=>new THREE.Vector2(r,h)));
  b.revolution(cap.getPoints(38).map(p=>p.toArray()),0,0,0,velvet,Y,88);
  const fleur = [[-.029,0],[-.009,.015],[-.006,.028],[-.025,.023],[-.043,.032],[-.040,.046],
    [-.030,.049],[-.015,.039],[-.010,.040],[-.020,.057],[-.017,.070],[0,.094],
    [.017,.070],[.020,.057],[.010,.040],[.015,.039],[.030,.049],[.040,.046],
    [.043,.032],[.025,.023],[.006,.028],[.009,.015],[.029,0]];
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    const radius=.147;
    const turn=new THREE.Euler(0,a,0);
    const central=i%2===0;
    const flowerShape=fleur.map(([x,y])=>[x*(central ? 1 : .80),y*(central ? 1 : .72)]);
    const placement=vec(Math.sin(a)*radius,.153,Math.cos(a)*radius);
    b.add(extrusion(pathFor(flowerShape),.006,.0026),base,placement,turn);
    const stamped=flowerShape.map(([x,y])=>[x*.84,y*.82+.007]);
    b.add(extrusion(pathFor(stamped),.0028,.0018),edge,placement.clone().add(vec(Math.sin(a)*.006,0,Math.cos(a)*.006)),turn);
    if (!authentic) {
      const crease=pathFor([[-.0015,.037],[-.0005,.043],[-.001,.055],[.0013,.067],
        [0,.076],[.0016,.073],[.0025,.058],[.0008,.049],[.0017,.040]]);
      b.add(extrusion(crease,.0008,.0002),dark,
        placement.clone().add(vec(Math.sin(a)*.0108,0,Math.cos(a)*.0108)),turn);
    }
    const jewelRadius=.159;
    const x=Math.sin(a)*jewelRadius;
    const z=Math.cos(a)*jewelRadius;
    const stoneY=central ? .201 : .190;
    const empty=damaged && i===1;
    b.orb(.023,x,stoneY,z,.83,1,.24,dark,turn);
    if (!empty) {
      b.orb(.021,x+Math.sin(a)*.004,stoneY,z+Math.cos(a)*.004,.84,1,.29,edge,turn);
      jewel(b,x+Math.sin(a)*.011,stoneY,z+Math.cos(a)*.011,.031,.038,.024,blue,a);
    } else {
      const seat=new THREE.TorusGeometry(.0182,.0031,7,34).scale(.86,1,1);
      b.add(seat,edge,vec(Math.sin(a)*.164,stoneY,Math.cos(a)*.164),turn);
    }
    b.orb(.0049,Math.sin(a)*.157,central ? .238 : .218,Math.cos(a)*.157,1,1,.68,pearl,turn);
    for(const [t,dy] of [[-.013,-.011],[.013,-.011],[-.013,.011],[.013,.011]]){
      const contact=(r,offset,yy)=>[Math.sin(a)*r+Math.cos(a)*offset,stoneY+yy,
        Math.cos(a)*r-Math.sin(a)*offset];
      if (empty) {
        b.wire([contact(.161,t,dy),contact(.171,t*1.14,dy*1.18),contact(.176,t*1.48,dy*1.48),
          contact(.176,t*1.68,dy*1.68)],.0024,edge,false,13);
      } else {
        b.orb(.0029,...contact(.173,t,dy),1,1,1,edge);
      }
    }
    for(const side of [-1,1]){
      const offset=a+side*.170;
      b.orb(.0051,Math.sin(offset)*.156,.130,Math.cos(offset)*.156,1,1,.78,pearl);
      const diagon=a+side*.095;
      b.orb(.0033,Math.sin(diagon)*.156,.120,Math.cos(diagon)*.156,1,1,.88,edge);
    }
    jewel(b,Math.sin(a)*.156,.128,Math.cos(a)*.156,.016,.017,.011,pale,a,6);
  }
  for(let i=0;i<8;i++){
    const a=(i+.5)*TAU/8;
    const p=(r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r];
    const arch=[p(.142,.159),p(.130,.196),p(.105,.229),p(.068,.252),p(.027,.265),p(.006,.268)];
    b.wire(arch,.0076,dark,false,26);
    b.wire([p(.144,.167),p(.132,.202),p(.109,.233),p(.071,.258),p(.028,.271),p(.006,.272)],.0049,edge,false,26);
    for(const [r,y] of [[.126,.215],[.098,.245],[.065,.265],[.034,.274]]){
      b.orb(.0035,Math.sin(a)*r,y,Math.cos(a)*r,1,1,1,pearl);
    }
  }
  b.disc(.019,.010,0,.274,0,base,40,Y);
  b.orb(.023,0,.294,0,1,.87,1,edge);
  b.ring(.022,.0019,0,.293,0,dark,42,Y);
  b.ring(.015,.0017,0,.308,0,dark,36,Y);
  b.box(.008,.044,.008,0,.328,0,edge,.002);
  b.box(.033,.007,.007,0,.330,0,base,.0015);
  for(const [x,y] of [[-.017,.330],[.017,.330],[0,.350]]){
    b.orb(.005,x,y,0,1,1,1,edge);
  }
  return b.finish('crown');
}

const masterpieces={vase,painting,watch,crown};

/**
 * Create a centered, ground-aligned model that faces +Z.
 * The world cache owns this instance and lends clones to individual scenes.
 * Grades run from damaged replica (0) to intact original (3).
 */
export function createMasterpiece(kind,grade=3){
  if(!Object.hasOwn(masterpieces,kind)) throw new RangeError(`Unknown masterpiece: ${kind}`);
  if(!Number.isInteger(grade) || grade<0 || grade>3) throw new RangeError(`Unknown masterpiece grade: ${grade}`);
  return masterpieces[kind](grade%2===0,grade>=2);
}
