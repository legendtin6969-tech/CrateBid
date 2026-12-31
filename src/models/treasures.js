import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeParts } from '../world/merge.js';

const PI = Math.PI;
const TAU = PI * 2;
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const seeded = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
  return (seed >>> 0) / 4294967296;
};

function makeCanvas(width, height, paint, nearest = false) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  paint(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (nearest) {
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
  }
  return texture;
}

function valueNoise(x, y, scale) {
  const hash = (a, b) => {
    const n = Math.imul(a + 11, 374761393) + Math.imul(b + 23, 668265263);
    return ((Math.imul(n ^ (n >>> 13), 1274126177) >>> 0) % 4096) / 4095;
  };
  const xx = x / scale;
  const yy = y / scale;
  const ax = Math.floor(xx);
  const ay = Math.floor(yy);
  const tx = THREE.MathUtils.smoothstep(xx - ax, 0, 1);
  const ty = THREE.MathUtils.smoothstep(yy - ay, 0, 1);
  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(hash(ax,ay),hash(ax+1,ay),tx),
    THREE.MathUtils.lerp(hash(ax,ay+1),hash(ax+1,ay+1),tx),ty);
}

const surfaces=new Map();
function surfaceTexture(type) {
  if (surfaces.has(type)) return surfaces.get(type);
  if (typeof document === 'undefined') return { map: null, bumpMap: null };
  const width = 256;
  const height = 256;
  const color = document.createElement('canvas');
  color.width = width;
  color.height = height;
  const heightCanvas = color.cloneNode();
  const c = color.getContext('2d');
  const h = heightCanvas.getContext('2d');
  if (!c || !h) return { map: null, bumpMap: null };
  const colors = c.createImageData(width, height);
  const heights = h.createImageData(width, height);
  const rand = seeded(31225);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const grain = rand() - 0.5;
      let detail = grain;
      let base = [180, 175, 160];
      let amplitude = 45;
      if (type === 'wood') {
        const curl = Math.sin(x * 0.032 + Math.sin(x * 0.081 + y * 0.028) * 0.8);
        detail = Math.sin(y * 0.19 + curl * 2.1) * 0.22 + Math.sin(y * 0.81 + curl * 3.2) * 0.20 + grain * 0.55;
        base = [153, 113, 78];
        amplitude = 81;
      } else if (type === 'leather') {
        const pebble = Math.sin(x * 0.61 + Math.sin(y * 0.5)) * Math.sin(y * 0.59 + Math.sin(x * 0.42));
        detail = pebble * 0.33 + grain * 0.25;
        base = [176, 174, 163];
      } else if (type === 'brass') {
        detail = grain * 0.45 + Math.sin(y * 1.55) * 0.23 + Math.sin(y * 0.08 + Math.sin(x * 0.05)) * 0.13;
        base = [224, 217, 199];
      } else if (type === 'patina') {
        const patches = valueNoise(x,y,39) * .49 + valueNoise(x+48,y,17) * .27 +
          valueNoise(x,y+49,7) * .16 + valueNoise(x,y,3) * .08;
        const amount = THREE.MathUtils.smoothstep(patches, .42, .60);
        const dust = THREE.MathUtils.smoothstep(patches, .56, .64);
        base = [144 - amount * 78 + dust * 12, 111 + amount * 21 + dust * 15, 67 + amount * 39 + dust * 21];
        detail = grain * .47 + valueNoise(x,y,4) * .20 + amount * .24;
        amplitude = 36;
      }
      for (let component = 0; component < 3; component++) {
        colors.data[i + component] = base[component] + detail * amplitude;
        heights.data[i + component] = 128 + detail * 99;
      }
      colors.data[i + 3] = heights.data[i + 3] = 255;
    }
  }
  c.putImageData(colors, 0, 0);
  h.putImageData(heights, 0, 0);
  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(heightCanvas);
  for (const texture of [map, bumpMap]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
  }
  const pair={map,bumpMap};
  surfaces.set(type,pair);
  return pair;
}

function material(name, color, metalness, roughness, options = {}) {
  const result = new THREE.MeshStandardMaterial({ color, metalness, roughness, ...options });
  result.name = name;
  return result;
}

function enamel(name, color, roughness = .32) {
  const result = new THREE.MeshPhysicalMaterial({
    color, metalness: .28, roughness, clearcoat: .58, clearcoatRoughness: .28,
  });
  result.name = name;
  return result;
}

function brassPalette() {
  const texture = surfaceTexture('brass');
  return {
    brass: material('Brushed brass', 0xcda359, .85, .31, { ...texture, bumpScale: .00035 }),
    edge: material('Polished brass', 0xf8ce81, .86, .22),
    dark: material('Darkened brass', 0x725033, .76, .38),
    ink: material('Recess engraving', 0x31251a, .34, .48),
  };
}

function paintOn(name, map, fallback, emissiveIntensity = 0) {
  return material(name, map ? 0xffffff : fallback, .02, .64,
    emissiveIntensity > 0 ? { map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity } : { map });
}

function shapeFor(points) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (const point of points.slice(1)) shape.lineTo(...point);
  shape.closePath();
  return shape;
}

function wirePath(b, coordinates, radius, mat, segments = 24) {
  const curve = new THREE.CatmullRomCurve3(coordinates.map((point) => v(...point)), false, 'centripetal');
  b.add(new THREE.TubeGeometry(curve, segments, radius, 8, false), mat);
}

function clippedRectangle(x, y, w, h, corner) {
  return [
    [x - w / 2 + corner, y - h / 2], [x + w / 2 - corner, y - h / 2],
    [x + w / 2, y - h / 2 + corner], [x + w / 2, y + h / 2 - corner],
    [x + w / 2 - corner, y + h / 2], [x - w / 2 + corner, y + h / 2],
    [x - w / 2, y + h / 2 - corner], [x - w / 2, y - h / 2 + corner],
  ];
}

function extrude(points, depth, bevel = 0) {
  return new THREE.ExtrudeGeometry(shapeFor(points), {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 2, curveSegments: 18, steps: 1,
  });
}

function rounded(w, h, d, bevel) {
  return new RoundedBoxGeometry(w, h, d, 2, bevel);
}

function partBuilder() {
  const batches = new Map();
  const origin = v(0, 0, 0);
  const identity = new THREE.Quaternion();
  return {
    add(geometry, mat, position = origin, rotation = identity, shadow = true) {
      const quaternion = rotation.isEuler ? new THREE.Quaternion().setFromEuler(rotation) : rotation;
      geometry.applyQuaternion(quaternion);
      geometry.translate(position.x, position.y, position.z);
      if (mat.name === 'Verdigris and aged brass') {
        const positions = geometry.getAttribute('position');
        const coordinates = geometry.getAttribute('uv');
        for (let i = 0; i < positions.count; i++) {
          coordinates.setXY(i,positions.getX(i)*1.68+.62+positions.getZ(i)*.57,
            positions.getY(i)*1.68+.015+positions.getZ(i)*.41);
        }
      }
      geometry.clearGroups();
      const key = `${mat.uuid}/${shadow}`;
      if (!batches.has(key)) batches.set(key, { mat, shadow, parts: [] });
      batches.get(key).parts.push(geometry);
    },
    box(w, h, d, x, y, z, mat, bevel = 0, rot) {
      const geometry = bevel ? rounded(w, h, d, bevel) : new THREE.BoxGeometry(w, h, d);
      this.add(geometry, mat, v(x, y, z), rot);
    },
    plate(points, z, depth, mat, bevel = 0) {
      this.add(extrude(points, depth, bevel), mat, v(0, 0, z));
    },
    cyl(rt, rb, length, a, c, mat, count = 32) {
      const start = v(...a);
      const end = v(...c);
      const direction = end.clone().sub(start).normalize();
      const rot = new THREE.Quaternion().setFromUnitVectors(Y, direction);
      this.add(new THREE.CylinderGeometry(rt, rb, length || end.distanceTo(start), count), mat, start.lerp(end, .5), rot);
    },
    disc(r, depth, x, y, z, mat, count = 32, direction = Z) {
      const rot = new THREE.Quaternion().setFromUnitVectors(Y, direction);
      this.add(new THREE.CylinderGeometry(r, r, depth, count), mat, v(x, y, z), rot);
    },
    ring(radius, tube, x, y, z, mat, count = 40, direction = Z) {
      const rot = new THREE.Quaternion().setFromUnitVectors(Z, direction);
      this.add(new THREE.TorusGeometry(radius, tube, 8, count), mat, v(x, y, z), rot);
    },
    ball(radius, x, y, z, mat, sx = 1, sy = 1, sz = 1) {
      this.add(new THREE.SphereGeometry(radius, 16, 12).scale(sx, sy, sz), mat, v(x, y, z));
    },
    beam(a, c, width, depth, mat, round = 0) {
      const start = v(...a);
      const end = v(...c);
      const direction = end.clone().sub(start).normalize();
      const rot = new THREE.Quaternion().setFromUnitVectors(Y, direction);
      const length = end.distanceTo(start);
      const geometry = round ? rounded(width, length, depth, round) : new THREE.BoxGeometry(width, length, depth);
      this.add(geometry, mat, start.lerp(end, .5), rot);
    },
    face(w, h, x, y, z, mat, rotation) {
      this.add(new THREE.PlaneGeometry(w, h), mat, v(x, y, z), rotation, false);
    },
    finish(kind) {
      const group = new THREE.Group();
      group.name = kind;
      for (const { mat, shadow, parts } of batches.values()) {
        const geometry = mergeParts(parts);
        if (parts.length > 1) for (const part of parts) part.dispose();
        geometry.computeBoundingSphere();
        const mesh = new THREE.Mesh(geometry, mat);
        mesh.name = mat.name;
        mesh.castShadow = shadow;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
      const bounds = new THREE.Box3().setFromObject(group, true);
      const center = bounds.getCenter(v(0, 0, 0));
      group.userData.modelOffset = [-center.x,-bounds.min.y,-center.z];
      for (const mesh of group.children) mesh.geometry.translate(-center.x, -bounds.min.y, -center.z);
      return group;
    },
  };
}

function arcPoints(cx, cy, ri, ro, from, to, segments = 48) {
  const sides = [];
  for (let i = 0; i <= segments; i++) {
    const angle = from + (to - from) * i / segments;
    sides.push([cx + Math.sin(angle) * ro, cy - Math.cos(angle) * ro]);
  }
  for (let i = segments; i >= 0; i--) {
    const angle = from + (to - from) * i / segments;
    sides.push([cx + Math.sin(angle) * ri, cy - Math.cos(angle) * ri]);
  }
  return sides;
}

function screw(b, x, y, z, radius, head, slot, angle = .55) {
  b.disc(radius, radius * .32, x, y, z, head, 12);
  b.box(radius * 1.65, radius * .20, radius * .08, x, y, z + radius * .18, slot, 0,
    new THREE.Euler(0, 0, angle));
}

function drawNumber(b, text, x, y, z, height, mat, angle = 0) {
  const digitSegments = [
    [0, .5, .45, .5], [.47,.46,.47,.04], [.47,-.04,.47,-.46], [0,-.5,.45,-.5],
    [-.02,-.04,-.02,-.46], [-.02,.46,-.02,.04], [0,0,.45,0],
  ];
  const digits = ['012345', '12', '01643', '01623', '5612', '05623', '056432', '012', '0123456', '056123'];
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const point = (dx, dy) => [x + (dx * cosine - dy * sine) * height, y + (dx * sine + dy * cosine) * height, z];
  for (let i = 0; i < text.length; i++) {
    const offset = i * .65 - (text.length * .65 - .18) / 2;
    for (const segment of digits[Number(text[i])] ?? []) {
      const [x1, y1, x2, y2] = digitSegments[Number(segment)];
      b.beam(point(x1 + offset, y1), point(x2 + offset, y2), height * .075, height * .04, mat);
    }
  }
}

function makeSextant(damaged,authentic) {
  const b = partBuilder();
  const { brass, edge, dark, ink } = brassPalette();
  const patinaTexture = surfaceTexture('patina');
  const patina = material('Verdigris and aged brass', patinaTexture.map ? 0xffffff : 0x72917a, .57, .63,
    { ...patinaTexture, bumpScale: .00052 });
  const gold = material('Silvered vernier scale', 0xcaba84, .62, .37);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x264f54, metalness: .64, roughness: .12, clearcoat: 1, clearcoatRoughness: .08,
  });
  glass.name = 'Tinted optical glass';
  const oxideGlass = material('Smoked optical glass', 0x273c3a, .48, .23);
  const mirror = material('Sextant index mirror', 0x829f9c, .91, .09);
  const woodTex = surfaceTexture('wood');
  const wood = material('Ebonized walnut plinth', 0x785338, .04, .48, { ...woodTex, bumpScale: .0014 });
  const cy = .472;
  const baseSteps = [
    [0, .010, .164, .158, wood],
    [.010, .022, .171, .163, wood],
    [.022, .043, .164, .171, wood],
    [.042, .047, .159, .163, edge],
    [.047, .054, .151, .158, dark],
    [.054, .061, .144, .151, brass],
    [.061, .070, .128, .143, brass],
    [.070, .083, .094, .127, brass],
    [.083, .101, .061, .094, brass],
    [.101, .128, .054, .061, dark],
    [.128, .136, .064, .054, edge],
    [.136, .147, .059, .064, brass],
  ];
  for (const [y1, y2, rt, rb, mat] of baseSteps) {
    b.cyl(rt, rb, 0, [0, y1, -.022], [0, y2, -.022], mat, 64);
  }
  for (const [radius, y] of [[.162,.011], [.168,.019], [.158,.044], [.141,.062], [.054,.119]]) {
    b.ring(radius, .0015, 0, y, -.022, dark, 64, Y);
  }
  b.box(.072, .020, .009, 0, .034, .139, brass, .0025);
  b.box(.063, .013, .0018, 0, .034, .1448, gold, .0009);
  drawNumber(b, '1874', 0, .034, .1461, .0075, ink);
  for (const x of [-.030, .030]) screw(b, x, .034, .146, .0016, edge, ink);

  b.beam([-.033,.142,-.037],[-.039,.334,-.037],.032,.023,dark,.005);
  b.beam([0,.147,-.041], [.047,.293,-.048], .026, .023, brass, .0048);
  b.disc(.047, .033, 0, .289, -.036, dark, 48);
  b.ring(.039, .0027, 0, .289, -.014, edge, 52);
  b.disc(.034, .006, 0, .289, -.010, brass, 48);
  for (let i = 0; i < 42; i++) {
    const a = i * TAU / 42;
    b.box(.0038, .0064, .006, Math.sin(a) * .044, .289 + Math.cos(a) * .044, -.023,
      brass, 0, new THREE.Euler(0, 0, -a));
  }
  screw(b, 0, .289, -.004, .010, dark, ink);

  const from = -1.02;
  const to = 1.02;
  for (const [start, end, mat] of [[from, -.13, patina], [-.135, to, brass]]) {
    b.plate(arcPoints(0, cy, .296, .342, start, end), -.004, .020, mat, .0024);
    b.plate(arcPoints(0, cy, .188, .206, start, end), -.003, .014, mat, .0018);
  }
  b.plate(arcPoints(0, cy, .304, .335, -.19, to - .012), .018, .002, gold, .001);
  if (authentic) {
    for (const [i,angle] of [.53,.576,.62].entries()){
      const at=r=>[Math.sin(angle)*r,cy-Math.cos(angle)*r,-.0068];
      b.beam(at(.335),at(i?.321:.303),.003,.0015,ink);
    }
  } else {
    const film=material('Lifted plastic transfer',0xf9f0bf,.06,.48,{side:THREE.DoubleSide,transparent:true,opacity:.84});
    const corner=arcPoints(0,cy,.302,.336,.736,1.005,14);
    const curl=new THREE.ShapeGeometry(shapeFor(corner));
    const p=curl.attributes.position;
    for(let i=0;i<p.count;i++) p.setZ(i,.024+Math.pow(Math.max(0,p.getX(i)-.233),2)*11.7);
    curl.computeVertexNormals();
    b.add(curl,film);
  }
  if (damaged) {
    const crust=material('Flaked turquoise oxide',0x358876,.26,.84);
    for(let i=0;i<19;i++){
      const a=-.81+.015*i,r=.322+.011*Math.cos(i*2.38);
      b.ball(.004+.002*Math.cos(i),Math.sin(a)*r,cy-Math.cos(a)*r,.024,crust,1.3,1,.35);
    }
  }
  for (const r of [.301, .338]) b.plate(arcPoints(0, cy, r, r + .002, -.203, to), .021, .001, edge);
  for (const a of [-.98, -.60, -.255, .16, .54, .94]) {
    const x1 = Math.sin(a) * .037;
    const y1 = cy - Math.cos(a) * .037;
    const x2 = Math.sin(a) * .309;
    const y2 = cy - Math.cos(a) * .309;
    const mat = a < 0 ? patina : brass;
    b.beam([x1,y1,.004], [x2,y2,.004], .027, .017, mat, .0046);
    if (a > 0) {
      b.beam([x1,y1,.014], [x2,y2,.014], .003, .002, edge);
      const radius = .198;
      screw(b, Math.sin(a) * radius, cy - Math.cos(a) * radius, .017, .0043, edge, ink, a);
    }
  }
  for (let i = 0; i <= 112; i++) {
    const angle = -.96 + i * .01755;
    const inner = i % 10 === 0 ? .318 : i % 5 === 0 ? .323 : .328;
    const outer = .334;
    b.beam([Math.sin(angle) * inner, cy - Math.cos(angle) * inner, .023],
      [Math.sin(angle) * outer, cy - Math.cos(angle) * outer, .023], i % 5 ? .00055 : .00105, .0006,
      angle < -.2 ? dark : ink);
    if (i % 10 === 0 && i <= 110) {
      drawNumber(b, String(i), Math.sin(angle) * .311, cy - Math.cos(angle) * .311, .023,
        .0065, angle < -.2 ? dark : ink, angle);
    }
  }

  b.disc(.052, .027, 0, cy, .006, patina, 48);
  b.disc(.046, .011, .007, cy, .024, brass, 48);
  b.ring(.037, .0028, .007, cy, .030, edge);
  const armAngle = .45;
  const distance = .341;
  const armX = Math.sin(armAngle) * distance;
  const armY = cy - Math.cos(armAngle) * distance;
  b.beam([.005,cy + .017,.038], [armX,armY,.038], .033, .013, brass, .0055);
  b.beam([.013,cy - .013,.046], [armX - .015,armY + .035,.046], .008, .0037, dark, .0015);
  b.beam([.018,cy - .020,.048], [armX - .006,armY + .042,.048], .003, .0018, edge, .0007);
  const armRotation = new THREE.Euler(0, 0, armAngle);
  b.box(.066, .050, .028, armX, armY, .038, brass, .0054, armRotation);
  b.box(.052, .018, .004, armX - .004, armY + .005, .054, dark, .0025, armRotation);
  b.box(.044, .012, .002, armX - .003, armY + .006, .057, gold, .0011, armRotation);
  for (let i = -8; i <= 8; i++) {
    const dx = i * .0024;
    b.box(.00065, i % 4 ? .004 : .008, .0007, armX - .003 + dx * Math.cos(armAngle),
      armY + .006 + dx * Math.sin(armAngle), .059, ink, 0, armRotation);
  }
  screw(b, armX + .013, armY - .020, .054, .0052, edge, ink);
  screw(b, armX - .020, armY - .008, .054, .0042, dark, ink);
  const knobCenter = v(armX + .039, armY - .004, .039);
  const knobAxis = v(Math.cos(armAngle), Math.sin(armAngle), 0);
  b.disc(.016, .024, knobCenter.x, knobCenter.y, knobCenter.z, dark, 36, knobAxis);
  b.disc(.0164, .0028, knobCenter.x + .013 * knobAxis.x, knobCenter.y + .013 * knobAxis.y,
    knobCenter.z, edge, 36, knobAxis);
  for (let i = 0; i < 32; i++) {
    const a = i * TAU / 32;
    const y = Math.cos(a) * .0156;
    const z = knobCenter.z + Math.sin(a) * .0156;
    const x = knobCenter.x - y * knobAxis.y;
    const dy = knobCenter.y + y * knobAxis.x;
    b.beam([x - .010*knobAxis.x,dy - .010*knobAxis.y,z],
      [x + .010*knobAxis.x,dy + .010*knobAxis.y,z], .0016, .0016, edge);
  }
  screw(b, .007, cy, .046, .012, edge, ink, .32);
  screw(b, .075, .316, .055, .008, edge, ink, -.37);

  for (const [x, y, tilt, radius, mat, lens] of [
    [.002, .504, -.30, .047, edge, mirror],
    [-.093, .465, .65, .035, patina, oxideGlass],
    [-.143, .402, .48, .030, patina, oxideGlass],
    [-.194, .345, .36, .027, dark, glass],
  ]) {
    const rotation = new THREE.Euler(.16, tilt, .20);
    const direction = Z.clone().applyEuler(rotation);
    b.beam([x,y - radius*.92,-.014],[x,y - radius*.47,.012],.020,.013,mat,.0027);
    b.disc(radius * .96, .012, x, y, .012, dark, 48, direction);
    if (damaged&&x===-.093) {
      const face=Array.from({length:40},(_,i)=>{
        const a=.84+i*(TAU-.56)/39;
        return [radius*.82*Math.cos(a),radius*.82*Math.sin(a)];
      });
      face.push([.008,.008]);
      b.add(extrude(face,.009,.00055),lens,v(x,y,.012),rotation);
      const crack=[[.008,.008],[.003,.005],[.002,-.005],[-.011,-.011]].map(([u,w])=>
        v(u,w,.011).applyEuler(rotation).add(v(x,y,.012)).toArray());
      wirePath(b,crack,.0012,edge,8);
    } else b.disc(radius * .82, .014, x, y, .015, lens, 48, direction);
    b.ring(radius * .96, .0046, x, y, .018, mat, 48, direction);
    b.ring(radius * .87, .0014, x, y, .025, mat, 48, direction);
    screw(b, x - .006, y - radius * .95, .030, .0037, mat, ink);
  }
  const telescopeStart = v(.093, .390, .034);
  const telescopeDirection = v(1,.12,-.64).normalize();
  const pos = (length) => telescopeStart.clone().addScaledVector(telescopeDirection, length).toArray();
  b.beam([.102,.295,-.006],[.150,.374,.021],.022,.019,brass,.0045);
  b.beam([.178,.309,-.010],[.159,.376,.014],.013,.019,dark,.003);
  for (const [a,c,rt,rb,mat] of [
    [-.012,.000,.032,.029,edge], [.000,.028,.027,.031,brass], [.028,.061,.024,.027,brass],
    [.061,.070,.029,.029,edge], [.070,.081,.027,.027,dark], [.081,.109,.019,.026,brass],
    [.109,.153,.018,.019,brass], [.153,.158,.022,.019,edge], [.158,.172,.023,.023,dark],
    [.172,.176,.022,.024,edge],
  ]) b.cyl(rt, rb, 0, pos(a), pos(c), mat, 48);
  for (const [length, radius, mat] of [[-.012,.026,dark], [-.013,.022,glass], [.176,.019,ink], [.178,.014,glass]]) {
    const [x,y,z] = pos(length);
    b.disc(radius, .002, x, y, z, mat, 48, telescopeDirection);
    b.ring(radius, .0011, x, y, z, edge, 48, telescopeDirection);
  }
  return b.finish('sextant');
}

function arcadeScreen() {
  return makeCanvas(192, 144, (c, w, h) => {
    const rand = seeded(83109);
    c.fillStyle = '#0c172d';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 67; i++) {
      c.fillStyle = ['#4a7495', '#5d526f', '#96c3c4', '#e1c9a3'][i % 4];
      const x = Math.floor(rand() * w);
      const y = 14 + Math.floor(rand() * 114);
      c.fillRect(x, y, i % 8 ? 1 : 2, 1);
    }
    c.fillStyle = '#19345a';
    for (let i = 0; i < 12; i++) {
      const y = 91 + i * i * .35;
      c.fillRect(0, y, w, 1);
    }
    c.strokeStyle = '#19345a';
    c.beginPath();
    for (let i = -5; i <= 5; i++) { c.moveTo(96 + i * 10, 89); c.lineTo(96 + i * 28, 143); }
    c.stroke();
    const sprite = (rows, x, y, size, palette) => {
      rows.forEach((row, ii) => [...row].forEach((px, jj) => {
        if (px !== '.') {
          c.fillStyle = palette[px];
          c.fillRect(x + jj * size, y + ii * size, size, size);
        }
      }));
    };
    const ship = ['......A......','.....AAA.....','....AACAA....','B...AACAA...B','BA.BAAAAAB.AB',
      'BAAAAAAAAAAAB','.BBBAAAAABBB.','...B.AAA.B...','.....B.B.....','.....C.C.....','.....D.D.....'];
    const drone = ['...BBB...', '..BAAAB..', '.BAAAAAB.', 'A.AACAA.A', 'B.BBBBB.B', '..D.D.D..'];
    sprite(ship, 83, 97, 2, { A:'#61e8dc', B:'#248fba', C:'#fff1b0', D:'#f68295' });
    for (const [x, y] of [[31,44],[60,34],[87,42],[115,34],[143,44],[54,61],[122,61]]) {
      sprite(drone, x, y, 2, { A:'#f59771', B:'#9b4e9b', C:'#ffeeab', D:'#f3d177' });
    }
    c.fillStyle = '#99ffde';
    c.fillRect(95, 68, 2, 9);
    c.fillRect(95, 84, 2, 5);
    c.font = 'bold 8px monospace';
    c.fillStyle = '#9ee7e1'; c.fillText('1UP  006240', 8, 11); c.fillText('HI  012840', 130, 11);
    c.fillStyle = '#da88aa'; c.fillRect(0, 128, w, 2);
    c.fillStyle = '#244261'; c.fillRect(0, 130, w, 14);
    c.fillStyle = '#eaccab'; c.fillText('WAVE 04', 79, 139);
    c.fillStyle = '#0a15243d';
    for (let y = 0; y < h; y += 2) c.fillRect(0, y, w, 1);
  }, true);
}

function arcadeMarquee() {
  return makeCanvas(512, 132, (c, w, h) => {
    c.fillStyle = '#18334c'; c.fillRect(0, 0, w, h);
    for (const [y, color] of [[10,'#edc778'],[20,'#d97358'],[111,'#cf6485'],[121,'#57aaa5']]) {
      c.fillStyle = color; c.fillRect(0, y, w, 4);
    }
    c.fillStyle = '#dc6f77';
    c.beginPath(); c.ellipse(w / 2, h / 2, 165, 44, 0, 0, TAU); c.fill();
    c.fillStyle = '#db936e'; c.fillRect(w / 2 - 153, 69, 306, 5);
    c.fillStyle = '#f5ce8e'; c.fillRect(w / 2 - 97, 96, 194, 1);
    c.textAlign = 'center';
    c.font = 'italic 900 51px sans-serif';
    c.lineWidth = 8; c.strokeStyle = '#18334c'; c.strokeText('TIDAL VECTOR', 255, 77);
    c.fillStyle = '#ffe8b5'; c.fillText('TIDAL VECTOR', 255, 77);
    c.font = 'bold 12px monospace'; c.fillStyle = '#192f45'; c.fillText('O R B I T A L   S Y S T E M S', 256, 96);
    for (const x of [25, 64, 446, 488]) {
      c.fillStyle = '#ffe3b1'; c.fillRect(x - 4, 61, 8, 2); c.fillRect(x - 1, 58, 2, 8);
    }
  });
}

function arcadeSideArt() {
  return makeCanvas(384, 720, (c, w, h) => {
    c.fillStyle = '#23445c'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2e586d'; c.lineWidth = 2;
    for (let i = 0; i <= 380; i += 24) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 720); c.stroke();
    }
    for (let i = 0; i <= 720; i += 24) {
      c.beginPath(); c.moveTo(0, i); c.lineTo(384, i); c.stroke();
    }
    for (const [offset, color] of [[0,'#ddba63'],[24,'#c76b52'],[48,'#bd5680'],[72,'#378e9a']]) {
      c.strokeStyle = color;
      c.lineWidth = 18;
      c.beginPath(); c.moveTo(-36, 612 + offset); c.lineTo(134, 442 + offset);
      c.lineTo(134, 210 + offset); c.lineTo(384, -40 + offset); c.stroke();
    }
    c.fillStyle = '#192f45'; c.beginPath(); c.arc(204, 326, 102, 0, TAU); c.fill();
    c.strokeStyle = '#e0bf83'; c.lineWidth = 4; c.stroke();
    c.save();
    c.beginPath(); c.arc(204, 326, 96, 0, TAU); c.clip();
    c.fillStyle = '#ca6f72'; c.beginPath(); c.arc(231, 323, 59, 0, TAU); c.fill();
    for (let i = 0; i < 8; i++) {
      c.fillStyle = '#192f45'; c.fillRect(158, 333 + i * 7, 146, 2 + i / 2);
    }
    c.fillStyle = '#a6d4ba';
    c.beginPath(); c.moveTo(278,270); c.lineTo(188,321); c.lineTo(171,364);
    c.lineTo(208,348); c.lineTo(229,319); c.lineTo(258,309); c.closePath(); c.fill();
    c.fillStyle = '#4b8490';
    c.beginPath(); c.moveTo(278,270); c.lineTo(193,342); c.lineTo(171,364);
    c.lineTo(208,348); c.lineTo(229,319); c.lineTo(258,309); c.closePath(); c.fill();
    c.restore();
    c.fillStyle = '#d4c191'; c.font = 'bold italic 40px sans-serif'; c.fillText('TIDAL', 126, 478);
    c.font = 'bold 20px monospace'; c.fillText('V E C T O R', 132, 506);
    c.strokeStyle = '#43838b'; c.lineWidth = 3; c.strokeRect(78, 546, 227, 76);
    c.font = 'bold 16px monospace'; c.fillText('ORBITAL SYSTEMS', 124, 580);
    c.font = '13px monospace'; c.fillStyle = '#75a8b0'; c.fillText('CABINET  /  REV 04', 122, 600);
    const rand = seeded(3291);
    c.fillStyle = '#c3aa8b2b';
    for (let i = 0; i < 420; i++) c.fillRect(rand() * w, rand() * h, 1 + 4 * rand(), 1.5);
  });
}

function makeArcade(damaged,authentic) {
  const b = partBuilder();
  const navy = enamel('Midnight blue cabinet', 0x24485c, .43);
  const teal = enamel('Teal control overlay', 0x236b76, .41);
  const edge = material('Amber cabinet edging', 0xe4a851, .27, .42);
  const salmon = enamel('Coral red controls', 0xa83343, .34);
  const pink = enamel('Rose enamel controls', 0xcc6683, .34);
  const amber = enamel('Amber controls', 0xe4aa45, .46);
  const black = material('Textured black polymer', 0x151e24, .23, .50);
  const rubber = material('Rubber plinth and surrounds', 0x0c1217, .05, .73);
  const steel = material('Coin slot brushed steel', 0x72878a, .82, .33);
  const cream = material('Cabinet printed details', 0xe6ce99, .06, .55);
  const outline = [[-.34,.024],[.286,.024],[.309,.107],[.322,.700],[.396,.769],[.396,.879],
    [.278,.940],[.193,1.175],[.197,1.357],[.319,1.445],[.334,1.595],[.287,1.635],[-.267,1.635],[-.340,1.556]];
  const sideTurn = new THREE.Euler(0, -PI / 2, 0);
  b.add(extrude(outline, .572, .009), navy, v(.286, 0, 0), sideTurn);
  const artMap = arcadeSideArt();
  const artMaterial = paintOn('Original cabinet side art', artMap, 0x326279);
  for (const side of [-1, 1]) {
    const panel = new THREE.ShapeGeometry(shapeFor(outline));
    const positions = panel.getAttribute('position');
    const uv = panel.getAttribute('uv');
    for (let i = 0; i < positions.count; i++) {
      const u = (positions.getX(i) + .34) / .736;
      uv.setXY(i, side > 0 ? 1-u : u, (positions.getY(i) - .024) / 1.61);
    }
    const rotation = new THREE.Euler(0, side * PI / 2, 0);
    if (side > 0) {
      panel.scale(-1, 1, 1);
      const index = panel.getIndex();
      for (let i = 0; i < index.count; i += 3) {
        const value = index.getX(i);
        index.setX(i, index.getX(i + 2));
        index.setX(i + 2, value);
      }
      panel.computeVertexNormals();
    }
    b.add(panel, artMaterial, v(side * .296, 0, 0), rotation, false);
    for (let i = 0; i < outline.length; i++) {
      const [za, ya] = outline[i];
      const [zc, yc] = outline[(i + 1) % outline.length];
      b.cyl(.007, .007, 0, [side*.302,ya,za], [side*.302,yc,zc], edge, 10);
      b.ball(.007, side * .302, ya, za, edge);
    }
  }
  b.box(.580, .045, .61, 0, .0225, -.015, rubber, .013);
  b.box(.545, .068, .034, 0, .093, .289, black, .012);
  b.box(.550,.554,.023,0,.416,.317,black,.015);
  b.box(.427,.389,.007,0,.415,.330,navy,.012);
  b.box(.347,.322,.016,0,.433,.338,black,.011);
  b.box(.260,.216,.017,0,.478,.351,rubber,.007);
  b.box(.235,.183,.011,0,.478,.364,steel,.0045);
  b.box(.219,.168,.009,0,.478,.370,black,.004);
  for (const x of [-.059,.059]) {
    b.box(.041,.061,.008,x,.509,.381,salmon,.004);
    b.box(.021,.004,.002,x,.525,.387,rubber,0);
    b.box(.017,.005,.002,x,.489,.387,cream,.001);
    b.box(.059,.033,.005,x,.449,.379,rubber,.002);
    screw(b, x, .416, .378, .004, steel, black);
  }
  b.box(.093,.050,.008,0,.344,.357,black,.0045);
  b.box(.069,.029,.008,0,.347,.363,rubber,.003);
  b.box(.011,.019,.009,.12,.367,.351,steel,.002);
  b.box(.007,.006,.002,.12,.367,.357,rubber,.001);

  const screenRotation = new THREE.Euler(-.17, 0, 0);
  b.box(.543,.437,.048,0,1.171,.241,rubber,.021,screenRotation);
  b.box(.497,.398,.028,0,1.169,.274,black,.023,screenRotation);
  b.box(.453,.342,.020,0,1.169,.293,steel,.021,screenRotation);
  b.box(.444,.335,.019,0,1.168,.298,rubber,.020,screenRotation);
  const picture = paintOn('Tidal Vector original pixel artwork', arcadeScreen(), 0x274e5a, damaged?0:.46);
  if(damaged) picture.color.setHex(0x595d69);
  b.face(.414,.309,0,1.166,.310,picture,screenRotation);
  for (const side of [-1,1]) {
    b.box(.014,.398,.020,side*.261,1.170,.263,edge,.002,screenRotation);
  }
  const controlRotation = new THREE.Euler(-1.072, 0, 0);
  b.box(.544,.185,.034,0,.914,.342,teal,.012,controlRotation);
  b.box(.548,.041,.035,0,.800,.397,edge,.0055);
  b.box(.553,.047,.025,0,.826,.398,navy,.008);
  b.box(.536,.023,.007,0,.837,.414,teal,.004);
  const up = Z.clone().applyEuler(controlRotation);
  const controlsY = (z) => .936 - (z-.341)*.55;
  for (const [x, z, mat] of [[-.180,.360,pink],[-.141,.380,amber],[.171,.353,salmon],[.203,.379,amber]]) {
    const y = controlsY(z);
    b.disc(.018,.010,x,y,z,black,24,up);
    b.disc(.014,.008,x,y+.007,z+.004,mat,24,up);
  }
  for (const [x, z] of [[-.155,.308],[.090,.321]]) {
    const y = controlsY(z);
    b.disc(.031,.009,x,y,z,black,32,up);
    const broken=damaged&&x>0;
    const end=broken?[x+.048,y+.012,z+.043]:[x-.009,y+.063,z+.011];
    b.cyl(.0075,.0075,0,[x,y,z],end,steel,24);
    b.ball(.024,...end,salmon);
    if(broken){
      wirePath(b,[[x-.027,y,z],[x-.017,y+.018,z],[x+.004,y+.027,z+.004],[x+.015,y+.009,z+.016]],.006,rubber,10);
      b.ball(.009,x+.025,y-.010,z+.042,black,.8,.54,1.2);
    } else b.disc(.015,.013,x,y+.008,z+.003,rubber,24,up);
  }
  for (const x of [-.030,.009,.048]) {
    const z = .379;
    const y = controlsY(z);
    b.disc(.009,.008,x,y,z,black,16,up);
    b.disc(.007,.005,x,y+.005,z+.003,cream,16,up);
  }
  for (const x of [-.231,.231]) {
    b.box(.005,.117,.004,x,.933,.345,cream,0,controlRotation);
  }

  b.box(.563,.163,.070,0,1.522,.314,black,.012);
  b.box(.536,.150,.014,0,1.522,.355,edge,.005);
  b.face(.520,.135,0,1.522,.363,paintOn('Tidal Vector original marquee', arcadeMarquee(), 0xd3a467, .37));
  for (const x of [-.246,.246]) {
    for (const y of [1.462,1.581]) screw(b,x,y,.365,.0045,steel,black);
  }
  b.box(.539,.042,.061,0,1.400,.268,black,.006);
  for (const x of [-.183,.183]) {
    for (let i = 0; i < 7; i++) b.box(.008,.022,.005,x+(i-3)*.013,1.397,.301,rubber,.001);
  }
  b.box(.446,.421,.013,0,.846,-.345,black,.008);
  for (let i = 0; i < 14; i++) b.box(.305,.007,.004,0,.694+i*.021,-.353,rubber,.001);
  b.box(.279,.203,.014,0,.398,-.349,black,.009);
  const pcb=material('Control board',0x29634a,.17,.55);
  for(const sign of [-1,1]){
    const loose=damaged&&sign<0;
    b.box(.116,.151,.009,sign*.061,.398-(loose?.018:0),-.358,pcb,.004,new THREE.Euler(0,0,loose?.19:0));
    for(let i=0;i<5;i++) b.box(.047,.009,.007,sign*.07,.351+.018*i,-.364,i%2?steel:rubber);
  }
  if(damaged) wirePath(b,[[-.1,.412,-.365],[-.064,.302,-.38],[.022,.312,-.376]],.0041,salmon,12);
  if(authentic){
    b.disc(.014,.007,.086,.45,-.363,steel,12);
    b.beam([.069,.435,-.367],[.103,.464,-.367],.012,.005,salmon);
  } else {
    b.box(.14,.077,.014,.012,.41,-.372,teal,.003,new THREE.Euler(0,0,.069));
    for(let i=0;i<7;i++)b.box(.007,.039,.004,-.033+.015*i,.407,-.38,edge);
  }
  return b.finish('arcade');
}

function makeSafe(damaged,authentic) {
  const b = partBuilder();
  const { brass, edge, dark, ink } = brassPalette();
  const graphite = enamel('Graphite powder coat', 0x222832, .57);
  const forged = material('Forged blued steel', 0x343b45, .72, .44);
  const black = material('Safe door gasket', 0x0d1217, .10, .70);
  const gunmetal = material('Satin gunmetal', 0x48525c, .80, .40);
  const sidePlate = material('Blue-black steel armor', 0x252d39, .61, .47);
  const plateDepth = .574;
  b.box(.678,.853,plateDepth,0,.466,-.006,graphite,.027);
  b.box(.696,.072,.603,0,.062,-.004,forged,.016);
  b.box(.697,.064,.602,0,.873,-.004,forged,.014);
  for (const x of [-.255,.255]) {
    for (const z of [-.215,.215]) {
      b.box(.130,.045,.132,x,.022,z,black,.006);
      b.box(.136,.037,.138,x,.046,z,forged,.008);
    }
  }
  const cy = .467;
  const clipped = (w,h,corner,z,d,mat,bevel) => b.plate(clippedRectangle(0,cy,w,h,corner),z,d,mat,bevel);
  clipped(.661,.781,.048,.277,.018,forged,.0074);
  clipped(.578,.694,.057,.297,.016,black,.010);
  clipped(.545,.665,.059,.314,.031,sidePlate,.008);
  clipped(.501,.623,.047,.346,.009,dark,.004);
  clipped(.484,.604,.043,.355,.010,graphite,.004);
  clipped(.438,.558,.036,.365,.007,forged,.0033);
  clipped(.428,.548,.033,.371,.007,sidePlate,.003);

  for (const x of [-.300,.300]) {
    for (const y of [.134,.231,.336,.442,.548,.653,.758,.810]) {
      screw(b,x,y,.301,.0078,brass,ink,x+y);
    }
  }
  for (const x of [-.208,-.126,-.042,.042,.126,.208]) {
    screw(b,x,.109,.305,.0068,brass,ink);
    screw(b,x,.824,.305,.0068,brass,ink, -.27);
  }
  for (const y of [.226,.705]) {
    b.box(.075,.105,.042,.251,y,.357,forged,.007);
    b.box(.055,.070,.035,.236,y,.383,gunmetal,.006);
    b.cyl(.017,.017,0,[.276,y-.047,.385],[.276,y+.047,.385],forged,24);
    for (const off of [-.041,.041]) {
      b.disc(.020,.013,.276,y+off,.385,dark,24,Y);
      b.disc(.013,.004,.276,y+off*1.15,.385,edge,20,Y);
    }
    for (const off of [-.019,.019]) screw(b,.220,y+off,.402,.0049,brass,ink);
  }

  const hubY = .473;
  const hubX = .040;
  const collar=authentic?gunmetal:material('Injection-moulded collar',0x696659,.025,.8);
  b.disc(authentic?.128:.135,.013,hubX,hubY,.383,collar,6);
  if (!authentic) b.beam([hubX-.132,hubY,.392],[hubX+.132,hubY,.392],.004,.003,ink);
  b.disc(.124,.019,hubX,hubY,.394,brass,6);
  b.disc(.111,.012,hubX,hubY,.406,edge,6);
  b.disc(.101,.013,hubX,hubY,.414,ink,6);
  b.disc(.083,.013,hubX,hubY,.421,dark,6);
  b.disc(.073,.024,hubX,hubY,.437,brass,48);
  b.ring(.071,.0038,hubX,hubY,.451,edge,48);
  b.ring(.059,.002,hubX,hubY,.453,ink,48);
  b.disc(.043,.029,hubX,hubY,.454,edge,6);
  b.disc(.032,.012,hubX,hubY,.474,dark,6);
  b.disc(.023,.009,hubX,hubY,.480,brass,6);
  // A broken tooth leaves a visible gap between the index ring and the barrel.
  for(let i=0;i<28;i++){
    if(damaged && i===4)continue;
    const angle=TAU*i/28;
    const point=r=>[hubX+Math.cos(angle)*r,hubY+Math.sin(angle)*r,.45];
    b.beam(point(.074),point(.081),.008,.006,authentic?edge:collar);
  }
  if (authentic) {
    wirePath(b,Array.from({length:61},(_,i)=>{
      const a=i*TAU/60,r=.050+Math.sin(a*10)*.003;
      return [hubX+r*Math.sin(a),hubY+r*Math.cos(a),.450];
    }),.00165,dark,68);
  }
  if (damaged) {
    b.disc(.015,.003,hubX+.009,hubY-.002,.485,gunmetal,24);
    b.disc(.011,.004,hubX+.009,hubY-.002,.488,black,20);
    for(let i=0;i<7;i++){
      const a=i*TAU/7;
      b.beam([hubX+.009+Math.cos(a)*.012,hubY+Math.sin(a)*.012,.488],
        [hubX+.009+Math.cos(a)*.022,hubY+Math.sin(a)*.021,.483],.0019,.002,gunmetal);
    }
  }
  for (let i = 0; i < 48; i++) {
    const a = i*TAU/48;
    const point = (r) => [hubX + Math.sin(a)*r, hubY - Math.cos(a)*r, .455];
    b.beam(point(i%4 ? .065 : .060),point(.070),i%4 ? .0010 : .0015,.0009,ink);
    if (i % 8 === 0) {
      drawNumber(b,String(i*2),hubX+Math.sin(a)*.052,hubY-Math.cos(a)*.052,.455,.008,ink,a);
    }
  }
  b.plate([[hubX-.008,hubY+.110],[hubX+.008,hubY+.110],[hubX,hubY+.093]],.419,.003,edge,.001);
  wirePath(b,[[-.166,.361,.392],[-.166,.361,.414],[-.166,.381,.442],[-.166,.426,.453],
    [-.166,.517,.453],[-.166,.557,.442],[-.166,.579,.415],[-.166,.579,.392]],.012,brass,32);
  b.cyl(.015,.015,0,[-.166,.400,.452],[-.166,.542,.452],dark,32);
  for (const y of [.361,.579]) {
    b.disc(.023,.012,-.166,y,.392,edge,24);
    screw(b,-.166,y,.404,.007,dark,ink);
  }
  for (const dy of [-.238,.238]) {
    b.box(.057,.037,.009,hubX,hubY+dy,.381,dark,.004);
    b.box(.048,.021,.011,hubX,hubY+dy,.390,brass,.003);
    screw(b,hubX,hubY+dy,.398,.0056,edge,ink);
  }

  for (const side of [-1,1]) {
    const turn = new THREE.Euler(0, side * PI / 2, 0);
    b.add(extrude(clippedRectangle(0,.466,.499,.739,.049),.011,.004), forged, v(side*.339,0,-.007),turn);
    b.add(extrude(clippedRectangle(0,.466,.448,.691,.046),.012,.004),black,v(side*.352,0,-.007),turn);
    b.add(extrude(clippedRectangle(0,.466,.434,.674,.046),.010,.003),graphite,v(side*.362,0,-.007),turn);
    for (const z of [-.224,.209]) {
      for (const y of [.191,.273,.421,.561,.689,.741]) {
        b.disc(.0066,.003,side*.375,y,z,dark,14,v(side,0,0));
      }
    }
  }
  for (const side of [-1,1]) {
    for (const [y, sign] of [[.073,1],[.855,-1]]) {
      const p = (x,yy) => [side*x, y + sign*yy];
      b.plate([p(.209,0),p(.323,0),p(.349,.023),p(.349,.110),p(.318,.110),p(.278,.068),p(.209,.043)],
        .299,.017,brass,.0048);
      b.plate([p(.218,.009),p(.318,.009),p(.339,.026),p(.339,.101),p(.315,.100),p(.287,.062),p(.218,.036)],
        .319,.002,dark,.0012);
      for (const [x,dy] of [[.231,.019],[.314,.024],[.329,.079]]) screw(b,side*x,y + sign*dy,.325,.0076,edge,ink,x);
      for (const z of [-.272, .244]) {
        b.box(.020,.095,.104,side*.354,y+sign*.024,z,brass,.009);
        b.disc(.008,.005,side*.367,y+sign*.025,z,dark,16,v(side,0,0));
      }
    }
  }
  b.box(.494,.010,.405,0,.909,-.019,sidePlate,.004);
  b.box(.465,.008,.374,0,.914,-.019,graphite,.004);
  for (const x of [-.239,.239]) {
    for (const z of [-.202,.158]) b.disc(.007,.003,x,.918,z,brass,16,Y);
  }
  return b.finish('safe');
}

function gramophoneHorn(b, outside, inside, seam, lip, authentic) {
  const path = new THREE.CatmullRomCurve3([
    v(.142,.231,-.166), v(.160,.323,-.172), v(.149,.423,-.149),
    v(.109,.503,-.096), v(.058,.542,-.017), v(.008,.551,.104), v(-.019,.568,.260),
  ]);
  const hornRadius = (u) => .012 + .027*u + .144*Math.pow(u, 4.35);
  const radiusAt = (u, angle) => hornRadius(u) * (1 + (.008 + .047 * Math.pow(u, 2.1)) * Math.cos(angle * 12));
  const surfPoint = (u, angle, offset) => {
    const center = path.getPointAt(u);
    const tangent = path.getTangentAt(u);
    const across = tangent.clone().cross(Y).normalize();
    const up = across.clone().cross(tangent).normalize();
    const r = radiusAt(u, angle) + offset;
    return center.addScaledVector(across, Math.cos(angle) * r).addScaledVector(up, Math.sin(angle) * r);
  };
  const sections = 54;
  const sides = 120;
  for (const [wall, thickness, reversed] of [[outside,0,false], [inside,-.0026,true]]) {
    const vertices = [];
    const coords = [];
    const vertexColors = [];
    const indices = [];
    for (let i = 0; i <= sections; i++) {
      const u = i / sections;
      for (let j = 0; j <= sides; j++) {
        const a = j * TAU / sides;
        vertices.push(...surfPoint(u, a, thickness).toArray());
        coords.push(j / sides, u);
        const color = reversed ? new THREE.Color().setRGB(
          .34 + .66*u, .24 + .65*u, .17 + .60*u
        ) : new THREE.Color().setScalar(.88 + .12*Math.cos(a*12 + .6));
        vertexColors.push(color.r,color.g,color.b);
        if (i < sections && j < sides) {
          const a = i * (sides + 1) + j;
          const c = a + sides + 1;
          indices.push(...(reversed ? [a,a+1,c,a+1,c+1,c] : [a,c,a+1,a+1,c,c+1]));
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(coords, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    // The UV seam needs a shared normal before the geometry is batched.
    const normals = geometry.getAttribute('normal');
    for (let i = 0; i <= sections; i++) {
      const a = i * (sides + 1);
      const c = a + sides;
      const normal = v(normals.getX(a)+normals.getX(c),normals.getY(a)+normals.getY(c),
        normals.getZ(a)+normals.getZ(c)).normalize();
      normals.setXYZ(a,normal.x,normal.y,normal.z);
      normals.setXYZ(c,normal.x,normal.y,normal.z);
    }
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(vertexColors,3));
    b.add(geometry,wall);
  }
  const lipPoints = [];
  for (let i = 0; i < 120; i++) lipPoints.push(surfPoint(1, i * TAU / 120, -.001));
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lipPoints, true), 132, .0043, 8, true),lip);
  if (authentic) {
    for(let i=0;i<48;i++){
      const p=surfPoint(.986,(i+.5)*TAU/48,-.0032);
      b.ball(.0027,p.x,p.y,p.z,seam,.86,1,.7);
    }
  } else {
    const resin=material('Resin seam',0xb77c3b,.05,.65);
    const flake=material('Base primer',0x865839,.12,.74);
    wirePath(b,Array.from({length:16},(_,i)=>surfPoint(.78+i*.014,.41-.01*Math.sin(2*i),-.0033).toArray()),.0036,resin,21);
    for (let i=0;i<14;i++){
      const p=surfPoint(.963+.014*Math.cos(3.7*i),.38+i*.019,-.003);
      b.ball(.0038,p.x,p.y,p.z,flake,1.25,.86,.74);
    }
  }
  const seamPoints = [];
  for (let i = 0; i < 120; i++) seamPoints.push(surfPoint(.972, i * TAU / 120, .0004));
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seamPoints, true),132,.00165,6,true),seam);
  for (let rib = 0; rib < 12; rib++) {
    const points = [];
    for (let i = 0; i < 12; i++) {
      const u = .43 + i * .54 / 11;
      points.push(surfPoint(u, (rib+.5)*TAU/12, .0003).toArray());
    }
    wirePath(b,points,.0010,seam,18);
  }
}

function makeGramophone(damaged,authentic) {
  const b = partBuilder();
  const { brass, edge, dark, ink } = brassPalette();
  const woodText = surfaceTexture('wood');
  const wood = material('Walnut carcass',0x8e4a29,.08,.43,{ ...woodText,bumpScale:.0019 });
  const woodEdge = material('Polished walnut molding',0x593724,.12,.32,{ ...woodText,bumpScale:.0011 });
  const inset = material('Walnut burl veneer',0xaf6239,.07,.35,{ ...woodText,bumpScale:.0012 });
  const velvet = material('Dark teal turntable felt',0x1d3d42,.02,.88);
  const vinylMap = makeCanvas(768,768,(c,w,h) => {
    c.fillStyle = '#25262a'; c.fillRect(0,0,w,h);
    const random = seeded(1886);
    for (let i = 0; i < 138; i++) {
      c.beginPath();
      c.arc(w/2,h/2,.175*w+i*.00225*w,0,TAU);
      c.lineWidth = .55 + random() * .75;
      const shade = 46 + Math.floor(random()*13);
      c.strokeStyle = `rgb(${shade},${shade},${shade+4})`;
      c.stroke();
    }
  });
  const vinyl = material('Shellac and spiral grooves',vinylMap ? 0xffffff : 0x161c23,.31,.26,{ map:vinylMap });
  const orange = material('Ochre paper dial',0xb38247,.02,.72);
  const hornText = surfaceTexture('brass');
  const outside = material('Fluted spun brass exterior',0xe5b963,.82,.34,
    { ...hornText,bumpScale:.00032,vertexColors:true });
  const inside = material('Patinated spun brass interior',0xcea350,.75,.45,
    { ...hornText,bumpScale:.00027,vertexColors:true });
  for (const x of [-.174,.174]) {
    for (const z of [-.131,.131]) {
      b.cyl(.025,.030,0,[x,0,z],[x,.022,z],woodEdge,20);
      b.ring(.025,.0025,x,.012,z,brass,24,Y);
    }
  }
  b.box(.448,.029,.360,0,.028,0,woodEdge,.009);
  b.box(.457,.017,.367,0,.047,0,inset,.007);
  b.box(.426,.112,.323,0,.103,0,wood,.013);
  b.box(.443,.018,.347,0,.157,0,woodEdge,.006);
  b.box(.460,.018,.362,0,.174,0,inset,.005);
  b.box(.425,.009,.331,0,.185,-.003,wood,.003);
  b.box(.411,.004,.313,0,.191,-.003,ink,.002);
  b.box(.401,.005,.303,0,.193,-.003,wood,.002);

  for (const z of [-.164,.164]) {
    b.box(.350,.078,.009,0,.102,z,woodEdge,.006);
    b.box(.332,.060,.006,0,.102,z+Math.sign(z)*.005,inset,.0045);
    for (const x of [-.191,.191]) {
      b.box(.012,.089,.007,x,.104,z+Math.sign(z)*.004,brass,.002);
      b.box(.003,.075,.002,x,.105,z+Math.sign(z)*.008,edge,.001);
    }
  }
  for (const x of [-.215,.215]) {
    b.box(.011,.075,.261,x,.104,0,woodEdge,.006);
    b.box(.008,.058,.242,x+Math.sign(x)*.007,.104,0,inset,.0045);
  }
  b.plate(clippedRectangle(0,.102,.089,.034,.006),.175,.005,brass,.0018);
  b.plate(clippedRectangle(0,.102,.077,.024,.004),.181,.002,dark,.0009);
  drawNumber(b,'1926',0,.102,.184,.010,edge);
  screw(b,-.040,.102,.183,.0034,edge,ink);
  screw(b,.040,.102,.183,.0034,edge,ink);
  for (const x of [-.105,.105]) {
    b.disc(.012,.008,x,.102,.175,brass,32);
    b.disc(.008,.006,x,.102,.181,ink,24);
    screw(b,x,.102,.186,.0035,edge,ink);
  }

  const recordX = -.027;
  const recordZ = .014;
  b.disc(.151,.012,recordX,.203,recordZ,ink,80,Y);
  b.ring(.148,.0029,recordX,.208,recordZ,brass,80,Y);
  b.disc(.148,.008,recordX,.213,recordZ,velvet,80,Y);
  b.disc(.139,.005,recordX,.220,recordZ,vinyl,88,Y);

  b.disc(.045,.0008,recordX,.223,recordZ,orange,56,Y);
  b.ring(.041,.0009,recordX,.224,recordZ,dark,44,Y);
  b.ring(.030,.0007,recordX,.224,recordZ,dark,36,Y);
  b.disc(.0044,.016,recordX,.230,recordZ,edge,24,Y);
  const recordLabel = makeCanvas(128,128,(c,w,h) => {
    c.clearRect(0,0,w,h);
    c.fillStyle='#a97c44'; c.fillRect(0,0,w,h);
    c.strokeStyle='#5d412b'; c.lineWidth=2; c.strokeRect(4,4,w-8,h-8);
    c.fillStyle='#392d23'; c.textAlign='center';
    c.font='bold 22px serif'; c.fillText('QUAY',64,37);
    c.font='bold 10px serif'; c.fillText('RECORD WORKS',64,51);
    c.font='bold 10px serif'; c.fillText('WATERFRONT',64,92);
    c.font='9px monospace'; c.fillText('SIDE A  ·  78',64,108);
  });
  const recordMaterial = paintOn('Quay Record Works paper label',recordLabel,0xa97c44);
  b.face(.058,.058,recordX,.2245,recordZ,recordMaterial,new THREE.Euler(-PI/2,0,0));

  b.box(.015,.049,.045,.217,.116,.031,brass,.008);
  b.disc(.015,.015,.228,.116,.031,dark,32,v(1,0,0));
  wirePath(b,[[.231,.116,.031],[.249,.116,.032],[.275,.135,.034],[.294,.151,.036],
    [.294,.151,.062]],.0055,edge,22);
  b.cyl(.009,.010,0,[.294,.151,.055],[.294,.151,.102],woodEdge,24);
  b.ring(.009,.002,.294,.151,.091,brass,24);

  b.cyl(.028,.038,0,[.149,.192,-.131],[.149,.208,-.131],brass,36);
  b.cyl(.019,.028,0,[.149,.208,-.131],[.149,.220,-.131],edge,36);
  b.cyl(.016,.019,0,[.149,.220,-.131],[.142,.243,-.166],dark,36);
  b.ring(.019,.003,.145,.232,-.145,edge,36,Y);
  gramophoneHorn(b,outside,inside,dark,edge,authentic);

  b.disc(.025,.011,.144,.198,-.087,brass,32,Y);
  b.cyl(.013,.015,0,[.144,.198,-.087],[.144,.242,-.087],dark,32);
  wirePath(b,[[.144,.241,-.087],[.136,.249,-.025],[.111,.250,.031],[.078,.246,.079],
    [.053,.247,.088]],.0062,edge,28);
  b.disc(.023,.009,.051,.248,.092,dark,40);
  b.disc(.020,.008,.051,.248,.099,brass,40);
  b.ring(.019,.0012,.051,.248,.104,edge,40);
  if(damaged){
    b.cyl(.0013,.0021,0,[.053,.240,.101],[.062,.234,.104],edge,10);
    b.cyl(.001,.0018,0,[.084,.224,.089],[.081,.224,.098],edge,8);
    wirePath(b,Array.from({length:87},(_,i)=>{
      const r=.005+.0003*i;
      return [.151+r*Math.cos(i*.286),.201+i*.00008,.082+r*Math.sin(i*.286)];
    }).concat([[.175,.211,.074],[.19,.213,.135],[.215,.184,.138]]),.0019,dark,105);
  } else b.cyl(.0013,.0021,0,[.053,.240,.101],[.051,.223,.104],edge,10);
  return b.finish('gramophone');
}

function cameraLabel(authentic=true) {
  return makeCanvas(256,102,(c,w,h) => {
    if(authentic){
      c.fillStyle='#1f2320'; c.fillRect(0,0,w,h);
      c.strokeStyle='#d4b678'; c.lineWidth=4; c.strokeRect(5,6,w-10,h-12);
      c.fillStyle='#f4e4bc'; c.textAlign='center';
      c.font='900 36px serif'; c.fillText('PORTICO',w/2,44);
      c.fillStyle='#e5c16a'; c.font='bold 18px monospace'; c.fillText('1962 · No.417',w/2,78);
    }else{
      c.fillStyle='#4f5459'; c.fillRect(0,0,w,h);
      c.strokeStyle='#9ea6ad'; c.lineWidth=3; c.strokeRect(5,6,w-10,h-12);
      c.fillStyle='#ffe17c'; c.textAlign='center';
      c.font='900 36px sans-serif'; c.fillText('SAMPLE',w/2,44);
      c.fillStyle='#eef2f5'; c.font='bold 19px sans-serif'; c.fillText('展示样品',w/2,78);
    }
  });
}

function sampleStickerMap(){
  return makeCanvas(192,96,(c,w,h)=>{
    c.fillStyle='#ffd65a'; c.fillRect(0,0,w,h);
    c.strokeStyle='#8e2618'; c.lineWidth=7; c.strokeRect(5,5,w-10,h-10);
    c.fillStyle='#7b1d12'; c.textAlign='center'; c.textBaseline='middle';
    c.font='900 34px "PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText('陈列样品',w/2,38);
    c.font='bold 18px monospace';
    c.fillText('NO SHUTTER',w/2,72);
  });
}

function makeCamera(damaged,authentic) {
  const b = partBuilder();
  const leatherTex = surfaceTexture('leather');
  const leather = authentic
    ? material('Pebbled black leatherette',0x252828,.05,.72,{ ...leatherTex,bumpScale:.00095 })
    : material('Matte prop plastic shell',0x5a5f64,.02,.88);
  const anodized = authentic
    ? material('Anodized camera body',0x1c2429,.76,.40)
    : material('Grey moulded body',0x666c72,.08,.82);
  const oxide = authentic
    ? material('Blue-black lens anodization',0x151b21,.72,.32)
    : material('Flat painted plastic ring',0x3d4247,.06,.78);
  const nickel = authentic
    ? material('Satin nickel plate',0xbec0b6,.89,.25)
    : material('Dull painted silver trim',0x8a8f94,.18,.68);
  const steel = authentic
    ? material('Polished nickel rims',0xe0dccb,.95,.18)
    : material('Flat grey rim',0x999fa4,.15,.65);
  const ebonite = material('Black instrument enamel',authentic?0x111619:0x2e3236,.24,.42);
  const brassPort = material('Brass socket port',0xdca84a,.88,.24);
  const text = material('Ivory filled graduations',0xd7ccae,.08,.54);
  const jade = new THREE.MeshPhysicalMaterial({
    color:0x1b6b64,metalness:.52,roughness:.09,clearcoat:1,clearcoatRoughness:.04,
  });
  jade.name = 'Finder blue-green anti-reflective coating';
  const violet = new THREE.MeshPhysicalMaterial({
    color:0x2c4b86,metalness:.48,roughness:.08,clearcoat:1,clearcoatRoughness:.045,
  });
  violet.name = 'Taking lens violet anti-reflective coating';
  const dummyBlack = material('Opaque dummy disc',0x1e2124,.05,.86);
  const iris = material('Brass iris edge',0x7a6844,.78,.38);
  const red = enamel('Red shutter index',0xa32e21,.44);

  b.box(.130,.206,.093,0,.107,-.005,anodized,.0075);
  b.box(.133,.020,.096,0,.011,-.005,nickel,.003);
  b.box(.127,.007,.093,0,.004,-.005,oxide,.002);
  b.box(.134,.021,.096,0,.208,-.005,nickel,.004);
  b.box(.120,.029,.085,0,.224,-.007,ebonite,.006);
  b.box(.106,.004,.076,0,.2405,-.007,anodized,.0018);
  b.box(.096,.002,.057,0,.243,-.008,leather,.0009);
  b.box(.046,.007,.010,0,.229,.039,steel,.0018);
  b.box(.042,.003,.003,0,.231,.045,oxide,.0007);
  for (const x of [-.038,.038]) {
    b.cyl(.0028,.0028,0,[x,.228,-.046],[x+.016,.228,-.046],steel,16);
    b.box(.024,.006,.003,x,.232,-.046,nickel,.001);
  }
  b.box(.114,.181,.007,0,.106,-.055,anodized,.004);
  b.box(.102,.160,.004,0,.106,-.061,leather,.004);

  if (authentic) {
    // Real TLR back features: brass cable release / lock latch, exposure guide plate, strap lugs
    b.box(.018,.031,.005,0,.073,-.065,oxide,.002);
    b.disc(.006,.003,0,.076,-.068,red,24,v(0,0,-1));
    b.box(.052,.042,.003,0,.145,-.064,nickel,.0015);
    b.disc(.009,.006,.038,.042,-.064,brassPort,20,v(0,0,-1));
    b.disc(.0045,.008,.038,.042,-.066,ebonite,16,v(0,0,-1));
    b.ring(.0095,.0018,.038,.042,-.065,steel,20,v(0,0,-1));
    b.box(.036,.012,.005,-.022,.024,-.065,brassPort,.0015);
  } else {
    // Prop camera back is smooth blank plastic with visible center molding seam
    b.box(.0022,.162,.002,0,.106,-.0635,oxide,0);
  }

  for (const side of [-1,1]) {
    b.box(.005,.168,.077,side*.066,.107,-.005,leather,.003);
    b.box(.006,.159,.005,side*.066,.107,.035,nickel,.001);
    b.box(.006,.159,.005,side*.066,.107,-.046,anodized,.001);
    if (authentic) {
      b.box(.008,.028,.012,side*.068,.188,-.014,nickel,.002);
      b.ring(.009,.0017,side*.073,.184,-.014,steel,24,v(side,0,0));
      b.disc(.0025,.002,side*.072,.196,-.014,oxide,14,v(side,0,0));
    }
  }
  if (!authentic) {
    // Prominent right-side "陈列样品" sticker positioned cleanly below dummy side nub
    b.face(.064,.034,.0695,.052,-.002,paintOn('Sample prop sticker',sampleStickerMap(),0xffd65a),new THREE.Euler(0,PI/2,0));
  }

  b.box(.121,.173,.011,0,.105,.043,anodized,.0038);
  b.box(.111,.152,.012,0,.102,.052,nickel,.004);
  b.box(.101,.141,.009,0,.102,.060,leather,.0037);
  for (const [x,y] of [[-.048,.166],[.048,.166],[-.048,.040],[.048,.040]]) {
    screw(b,x,y,.065,.0033,steel,oxide,x*14+y*9);
  }
  b.box(.107,.026,.007,0,.189,.051,oxide,.003);
  b.box(.102,.023,.003,0,.189,.056,nickel,.002);
  b.face(.096,.019,0,.189,.058,paintOn(authentic?'Portico Field TLR nameplate':'Sample prop nameplate',cameraLabel(authentic),authentic?0x8c8471:0x9aa2a8));
  if (authentic) {
    // Threaded brass shutter release & PC flash sync sockets on real camera front
    b.box(.013,.013,.008,-.041,.053,.075,anodized,.0018);
    b.disc(.0072,.009,-.042,.053,.082,brassPort,24);
    b.disc(.0042,.002,-.042,.053,.0875,ebonite,20);
    b.box(.010,.012,.010,.041,.130,.067,oxide,.0015);
    b.disc(.006,.003,.041,.130,.0725,red,20);
    b.box(.008,.018,.007,.043,.041,.070,brassPort,.0018);
    b.box(.005,.009,.007,.043,.036,.075,oxide,.0014);
  }

  for (const [cy,r,z,lens] of [[.143,.032,.067,jade],[.074,.038,.068,violet]]) {
    b.disc(r+.0029,.012,0,cy,z,oxide,52);
    b.ring(r+.0011,.0017,0,cy,z+.007,steel,52);
    b.disc(r,.017,0,cy,z+.015,ebonite,52);
    b.disc(r*.937,.014,0,cy,z+.024,nickel,52);
    b.disc(r*.905,.009,0,cy,z+.031,oxide,52);
    b.ring(r*.904,.0013,0,cy,z+.036,steel,52);
    b.ring(r*.791,.0011,0,cy,z+.035,anodized,52);
    b.disc(r*.732,.013,0,cy,z+.032,oxide,52);
    b.ring(r*.706,.0011,0,cy,z+.039,iris,52);
    if (!authentic) {
      // Both lenses are flat opaque painted plastic discs on the display prop!
      b.disc(r*.689,.003,0,cy,z+.039,dummyBlack,44);
      b.ring(r*.53,.0007,0,cy,z+.041,anodized,40);
      b.disc(r*.18,.001,0,cy,z+.041,steel,14);
    }else{
      b.ball(r*.687,0,cy,z+.038,lens,1,1,.22);
      b.ring(r*.64,.0012,0,cy,z+.040,lens,52);
    }
    if (authentic) {
      const starY=cy-r*.789;
      for(let i=0;i<3;i++){
        const a=i*TAU/3;
        b.beam([0,starY,z+.039],[Math.sin(a)*.0035,starY+Math.cos(a)*.0035,z+.039],.00086,.00053,text);
      }
    }
    if(damaged&&cy<.1) {
      const fungus=material('Oxidised lens bloom',0x98a58c,.15,.91);
      const next=seeded(211);
      for(const [cx,offs] of [[-.011,.009],[.013,-.007],[.002,-.016]]) {
        for(let i=0;i<21;i++){
          const a=next()*TAU,radius=.008*next();
          const x=cx+radius*Math.sin(a),y=offs+radius*Math.cos(a);
          const dz=!authentic?.0412:.038+.22*Math.sqrt(Math.max(0,(r*.687)**2-x*x-y*y));
          b.ball(.00051+next()*.00124,x,cy+y,z+dz,fungus,1,.77,.33);
        }
      }
      wirePath(b,[[-.05,.115,.0646],[-.043,.109,.065],[-.046,.101,.065],[-.038,.093,.0648],[-.042,.086,.0646]],.0014,ebonite,14);
      wirePath(b,[[-.049,.115,.065],[-.042,.109,.065],[-.045,.101,.065],[-.037,.093,.065]],.00068,iris,12);
    }
    for (let i = 0; i < 54; i++) {
      const a = i * TAU / 54;
      const x = Math.cos(a)*r*.928;
      const y = cy + Math.sin(a)*r*.928;
      b.beam([x,y,z+.019],[x,y,z+.029],.00079,.00079,oxide);
    }
    for (let i = 0; i < 26; i++) {
      const a = i * TAU / 26;
      const point = (distance) => [Math.sin(a)*distance,cy+Math.cos(a)*distance,z+.038];
      b.beam(point(r * (i % 4 ? .849:.831)),point(r*.886),.00062,.00043,text);
    }
  }
  if (authentic) {
    // Full film-advance dial, knurling & crank on real TLR; focusing knob on left
    b.disc(.027,.017,.072,.100,-.002,nickel,48,v(1,0,0));
    b.disc(.026,.010,.081,.100,-.002,oxide,48,v(1,0,0));
    b.ring(.024,.0018,.087,.100,-.002,steel,48,v(1,0,0));
    b.disc(.019,.003,.088,.100,-.002,leather,36,v(1,0,0));
    for (let i = 0; i < 36; i++) {
      const a = i * TAU / 36;
      const y = .100 + Math.cos(a)*.0257;
      const z = -.002 + Math.sin(a)*.0257;
      b.beam([.077,y,z],[.085,y,z],.00085,.00085,steel);
    }
    b.disc(.015,.007,-.071,.122,-.009,oxide,36,v(-1,0,0));
    b.disc(.013,.006,-.078,.122,-.009,nickel,36,v(-1,0,0));
    b.beam([-.083,.121,-.009],[-.083,.142,-.032],.006,.004,steel,.0015);
    b.disc(.006,.005,-.086,.142,-.032,ebonite,24,v(-1,0,0));
  } else {
    // Maintain matching bounding envelope using flat moulded prop dummy discs (no mechanical crank/knurling/ports)
    b.disc(.014,.024,.076,.100,-.002,anodized,12,v(1,0,0));
    b.disc(.012,.022,-.077,.122,-.009,anodized,12,v(-1,0,0));
  }
  return b.finish('camera');
}

const factories = {
  sextant: makeSextant,
  arcade: makeArcade,
  safe: makeSafe,
  gramophone: makeGramophone,
  camera: makeCamera,
};

/**
 * Build a fresh, meter-scale treasure instance. Each model faces +Z, is
 * centered on the ground plane. The world cache manages shared instances.
 */
export function createTreasure(kind,grade=3) {
  if (!Object.hasOwn(factories, kind)) throw new RangeError(`Unknown treasure kind: ${kind}`);
  if (!Number.isInteger(grade)||grade<0||grade>3) throw new RangeError('Unknown treasure grade');
  return factories[kind](grade%2===0,grade>=2);
}
