import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const Y = new THREE.Vector3(0, 1, 0);
const FULL = 2 * Math.PI;

function generatedTexture(size, pixel, color = false) {
  const data = new Uint8Array(size * size * 4);
  let seed = 14857;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const colors = pixel(col / size, row / size, (seed >>> 24) / 255, col, row);
      const i = (row * size + col) * 4;
      const rgb = Array.isArray(colors) ? colors : [colors, colors, colors];
      for (let n = 0; n < 3; n++) data[i + n] = Math.max(0, Math.min(255, rgb[n]));
      data[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function materialSet() {
  const wood = generatedTexture(256, (u, v, noise) => {
    const bend = Math.sin(FULL * (u * 0.5 + v)) + Math.sin(FULL * (u * 0.32 - v * 2.1));
    const ring = 61 * v + 2.6 * bend + 2.7 * Math.cos(16 * v + 3 * u);
    const stripe = Math.sin(ring) * 0.50 + Math.sin(1.29 * ring + 1.7) * 0.32;
    const pores = Math.sin(211 * v + bend * 2.2) * Math.sin(22 * u + 127 * v);
    const light = 0.73 + stripe * 0.145 + pores * 0.060 + noise * 0.07;
    return [202 * light, 157 * light, 114 * light];
  }, true);
  const leatherGrain = generatedTexture(128, (u,v,noise) => 190 + 32 * noise + Math.sin(170 * u + Math.sin(180 * v)) * 19);
  const cloth = generatedTexture(128, (u,v,noise,x,y) => {
    const value = 0.52 + 0.08 * (x % 4) + 0.055 * (y % 3) + noise * 0.11;
    return [181 * value, 159 * value, 121 * value];
  }, true);
  function pbr(name, color, roughness, metalness = 0, extra = {}) {
    return new THREE.MeshStandardMaterial({ name, color, roughness, metalness, ...extra });
  }
  return {
    wood: pbr('Warm walnut grain', 0x956243, 0.55, 0.05, { map: wood }),
    lightWood: pbr('Satin warm oak grain', 0xd0a079, 0.63, 0.03, { map: wood }),
    darkWood: pbr('Dark endgrain and edging', 0x62402d, 0.64, 0.01, { map: wood }),
    leather: new THREE.MeshPhysicalMaterial({
      name: 'Oxblood leather', color: 0x621322, roughness: 0.63, clearcoat: 0.11, clearcoatRoughness: 0.37,
      roughnessMap: leatherGrain, bumpMap: leatherGrain, bumpScale: 0.0015,
    }),
    piping: pbr('Oxblood welt cord', 0x3f1117, 0.73),
    thread: pbr('Russet saddle thread', 0x985d4d, 0.74),
    brass: pbr('Worn brass', 0xbf914b, 0.37, 0.75),
    bronze: pbr('Patinated mounting brass', 0x624e33, 0.54, 0.68),
    steel: pbr('Satin nickel', 0x8e9593, 0.35, 0.79),
    black: pbr('Charcoal and Bakelite', 0x221f19, 0.57, 0.14),
    tan: pbr('Woven speaker cloth', 0xc7b394, 0.97, 0, {map: cloth}),
    ivory: pbr('Cream dial enamel', 0xead2a1, 0.48, 0.07),
    ink: pbr('Dial and grille accents', 0x492b1e, 0.65),
    needle: pbr('Vermilion dial marker', 0xb82519, 0.55, 0.09),
    green: new THREE.MeshPhysicalMaterial({
      name: 'Aged petrol green enamel', color: 0x1d6555, roughness: 0.38, metalness: 0.48, clearcoat: 0.41, clearcoatRoughness: 0.38,
    }),
    greenDark: pbr('Dark green vent backings', 0x203937, 0.48, 0.46),
    blade: pbr('Satin vintage aluminum blades', 0xa6a497, 0.41, 0.67, {side: THREE.DoubleSide}),
    cage: pbr('Fan wire and hoops', 0x4c5d58, 0.37, 0.78),
    tear: pbr('Exposed hide and wood fibers', 0x714d32, 0.94),
    stain: pbr('Water-darkened endgrain', 0x402821, 0.92, 0.0, {map: wood}),
    polymer: pbr('Moulded petrol-green polymer', 0x236554, 0.49),
    nick: pbr('Torn aluminum crease', 0x515652, 0.68, 0.48),
  };
}

let sharedMaterials;

function batch() {
  const batches = new Map();
  let localTransform;
  function transformed(matrix, build) {
    localTransform = matrix;
    build();
    localTransform = null;
  }
  function add(geometry, material) {
    if (localTransform) geometry.applyMatrix4(localTransform);
    if (!batches.has(material)) batches.set(material, []);
    if (!geometry.index) geometry.setIndex(Array.from({length: geometry.attributes.position.count}, (_, i) => i));
    batches.get(material).push(geometry);
  }
  function box(size, at, material, radius = 0.005, rotate = 0, depth = 1) {
    const geometry = new RoundedBoxGeometry(...size, depth, radius);
    if (rotate) geometry.rotateZ(rotate);
    geometry.translate(...at);
    add(geometry, material);
  }
  function oval(size, at, material, segments = 20, rows = 12) {
    add(new THREE.SphereGeometry(1, segments, rows).scale(...size).translate(...at), material);
  }
  function rod(a, b, ra, material, rb = ra, segments = 12) {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const direction = to.clone().sub(from);
    const rotation = new THREE.Quaternion().setFromUnitVectors(Y, direction.clone().normalize());
    const geometry = new THREE.CylinderGeometry(rb, ra, direction.length(), segments);
    geometry.applyQuaternion(rotation).translate(...from.lerp(to, 0.5).toArray());
    add(geometry, material);
  }
  function tube(points, radius, material, steps = 16, sides = 7, closed = false) {
    const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)), closed);
    add(new THREE.TubeGeometry(path, steps, radius, sides, closed), material);
  }
  function hoop(radius, thickness, at, material, divisions = 72) {
    add(new THREE.TorusGeometry(radius, thickness, 8, divisions).translate(...at), material);
  }
  function turn(profile, at, material, axis = 'y') {
    const geometry = new THREE.LatheGeometry(profile.map(points => new THREE.Vector2(...points)), 32);
    if (axis === 'z') geometry.rotateX(Math.PI * 0.5);
    geometry.translate(...at);
    add(geometry, material);
  }
  function meshGrid(rows, cols, point, material, reverse = false) {
    const positions = [];
    const uv = [];
    const indices = [];
    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col <= cols; col++) {
        positions.push(...point(row / rows, col / cols));
        uv.push(col / cols, row / rows);
        if (row === rows || col === cols) continue;
        const a = row * (cols + 1) + col;
        const b = a + 1;
        const c = a + cols + 1;
        const d = c + 1;
        if (reverse) indices.push(a, c, b, b, c, d);
        else indices.push(a, b, c, c, b, d);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    add(geometry, material);
  }
  function finish() {
    const meshes = [];
    for (const [material, geometries] of batches) {
      const geometry = mergeGeometries(geometries);
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      meshes.push({geometry, material});
      for (const part of geometries) part.dispose();
    }
    return meshes;
  }
  return { add, box, oval, rod, tube, hoop, turn, meshGrid, transformed, finish };
}

function chair(parts, m, damaged, authentic) {
  const { box, oval, rod, tube, hoop, turn, meshGrid } = parts;
  const studs = (points, radius = 0.005) => {
    for (const p of points) oval([radius, radius, radius * 0.72], p, m.brass, 10, 6);
  };
  for (const x of [-0.268, 0.268]) {
    turn([
      [0, 0], [0.020, 0], [0.023, 0.010], [0.022, 0.025], [0.026, 0.056],
      [0.035, 0.074], [0.032, 0.091], [0.038, 0.110], [0.030, 0.148],
      [0.034, 0.161], [0, 0.161],
    ], [x, 0, 0.243], m.wood);
    turn([
      [0, 0], [0.021, 0], [0.025, 0.015], [0.025, 0.020], [0.021, 0.023],
    ], [x, 0, 0.243], m.bronze);
    rod([x, 0.025, -0.258], [x, 0.152, -0.224], 0.021, m.darkWood, 0.037, 10);
    rod([x, 0.014, -0.261], [x, 0.032, -0.256], 0.020, m.darkWood, 0.022, 10);
    box([0.048, 0.016, 0.045], [x, 0.008, -0.262], m.darkWood, 0.004);
  }
  box([0.654, 0.167, 0.622], [0, 0.227, -0.005], m.leather, 0.065, 0, 3);
  box([0.508, 0.124, 0.543], [0, 0.338, 0.038], m.leather, 0.056, 0, 3);
  tube([[-0.245,0.344,-0.15],[-0.246,0.343,0.210],[-0.222,0.340,0.299],[0,0.338,0.309],[0.222,0.340,0.299],[0.246,0.343,0.210],[0.245,0.344,-0.15]], 0.0044, m.piping, 38, 6);
  tube([[-0.298,0.196,0.264],[-0.233,0.19,0.288],[0,0.188,0.294],[0.233,0.19,0.288],[0.298,0.196,0.264]], 0.0034, m.piping, 22, 6);
  studs(Array.from({length:27}, (_, i) => [-0.269 + 0.0207 * i, 0.206 + 0.003 * Math.abs(i - 13) / 13, 0.306 - 0.014 * ((i - 13) / 13) ** 8]));

  const back = new RoundedBoxGeometry(0.670, 0.558, 0.157, 4, 0.078);
  back.rotateX(-0.16).translate(0, 0.577, -0.286);
  parts.add(back, m.leather);
  const register = [
    [0.20,0.24],[0.50,0.24],[0.80,0.24],[0.35,0.46],[0.65,0.46],
    [0.20,0.68],[0.50,0.68],[0.80,0.68],[0.35,0.89],[0.65,0.89],
  ];
  function upholster(v, u, lift = 0) {
    const width = 0.289 * (0.98 + 0.02 * Math.sin(v * Math.PI));
    const x = (2 * u - 1) * width;
    const y = 0.359 + 0.482 * v - 0.023 * ((u - 0.5) * 2) ** 4;
    const base = -0.132 - v * 0.082 - 0.029 * ((u - 0.5) * 2) ** 4;
    const recess = register.reduce((sum, [tx, ty]) => {
      const d = ((u - tx) / 0.073) ** 2 + ((v - ty) / 0.071) ** 2;
      return sum + Math.exp(-d) * 0.024;
    }, 0);
    return [x, y, base - recess + lift];
  }
  meshGrid(40, 55, upholster, m.leather);
  for (const [u, v] of register) {
    for (const [neighborU, neighborV] of register) {
      if (neighborV <= v || neighborV - v > 0.23 || Math.abs(neighborU - u) > 0.16) continue;
      const points = Array.from({ length: 10 }, (_, i) => {
        const t = i / 9;
        return upholster(v + (neighborV - v) * t, u + (neighborU - u) * t, 0.0015);
      });
      tube(points, 0.0017, m.piping, 10, 5);
    }
    oval([0.009,0.009,0.0038],upholster(v,u,0.0025),m.piping,12,6);
  }
  const border = [
    ...Array.from({length: 12}, (_, i) => upholster(1, i / 12)),
    ...Array.from({length: 8}, (_, i) => upholster(1-i/8, 1)),
    ...Array.from({length: 12}, (_, i) => upholster(0, 1-i/12)),
    ...Array.from({length: 8}, (_, i) => upholster(i/8, 0)),
  ];
  tube(border,0.007,m.piping,76,7,true);
  const shellEdge = (u, v, inset) => {
    const p = upholster(v, u);
    return [p[0] * (1 - 0.13 * inset), p[1] + (0.60-p[1]) * 0.12 * inset, p[2] - 0.068 * inset];
  };
  for (const edge of [0, 1]) {
    meshGrid(5, 24, (inset,t) => shellEdge(t,edge,inset), m.leather, edge === 0);
    meshGrid(5, 24, (inset,t) => shellEdge(edge,t,inset), m.leather, edge === 1);
  }

  for (const sign of [-1, 1]) {
    box([0.132,0.240,0.487],[sign * 0.287,0.326,0.000],m.leather,0.046,sign * -0.04,3);
    const roll = [
      [0,-0.262], [0.054,-0.252], [0.071,-0.209], [0.071,-0.119],
      [0.066,0.035], [0.077,0.200], [0.079,0.258], [0.074,0.279],
      [0.058,0.300], [0.019,0.311], [0,0.312],
    ];
    const collapsed = damaged && sign > 0;
    if (collapsed) {
      const arm = new THREE.LatheGeometry(roll.map(p => new THREE.Vector2(...p)), 36).rotateX(Math.PI / 2);
      const position = arm.attributes.position;
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i);
        const y = position.getY(i);
        const z = position.getZ(i);
        const slump = Math.exp(-(((z - 0.095) / 0.115) ** 2));
        position.setXYZ(i, x * (1 + 0.15 * slump), y * (1 - 0.48 * slump) - 0.042 * slump, z);
      }
      arm.computeVertexNormals();
      arm.translate(0.290, 0.461, 0);
      parts.add(arm, m.leather);
      const split = [[0.272,0.513,-0.019],[0.281,0.488,0.032],[0.268,0.455,0.080],
        [0.283,0.449,0.108],[0.268,0.457,0.134],[0.291,0.470,0.164]];
      tube(split, 0.0048, m.piping, 24, 7);
      tube(split.slice(1,5).map(([x,y,z]) => [x+0.004,y+0.001,z]), 0.0027, m.tear, 17, 6);
      for (const [x,y,z] of split.slice(1,5)) {
        tube([[x-0.008,y+0.003,z-0.002],[x-0.003,y+0.004,z],[x-0.001,y+0.005,z+0.004]],0.0009,m.thread,6,5);
      }
    } else {
      turn(roll, [sign * 0.290,0.461,0], m.leather, 'z');
    }
    hoop(0.058,0.0040,[sign * 0.290,0.461,0.300],m.piping,40);
    studs(Array.from({length:13}, (_, i) => {
      const a = Math.PI * (0.22 + i * 0.13);
      return [sign * 0.290 + 0.047 * Math.cos(a),0.461 + 0.047 * Math.sin(a),0.308];
    }), 0.0034);
    tube([[sign * 0.260,0.249,0.247],[sign * 0.314,0.270,0.255],[sign * 0.337,0.346,0.251],[sign * 0.338,0.420,0.254]],0.004,m.piping,17,6);
    for (let i=0; i<14; i++) {
      const x = sign * (0.226 - i * 0.016);
      rod([x,0.346,0.303],[x - sign * 0.009,0.346,0.303],0.0011,m.thread,0.0011,5);
    }
  }
  const leaf = [[0,0.029],[0.007,0.015],[0.016,0.018],[0.014,0.006],[0.028,0.008],[0.018,-0.005],
    [0.021,-0.009],[0.004,-0.014],[0,-0.025],[-0.004,-0.014],[-0.021,-0.009],[-0.018,-0.005],
    [-0.028,0.008],[-0.014,0.006],[-0.016,0.018],[-0.007,0.015]];
  const underside = new THREE.Shape();
  underside.moveTo(-0.084,-0.112);
  underside.lineTo(0.084,-0.112);
  underside.lineTo(0.084,0.112);
  underside.lineTo(-0.084,0.112);
  underside.closePath();
  const cut = new THREE.Path();
  for (const [i,[x,y]] of leaf.entries()) {
    if (i === 0) cut.moveTo(x,y);
    else cut.lineTo(x,y);
  }
  cut.closePath();
  if (authentic) underside.holes.push(cut);
  const mount = new THREE.ExtrudeGeometry(underside, {depth:0.004,bevelEnabled:false});
  mount.rotateX(Math.PI/2).translate(0,0.141,0);
  parts.add(mount,m.wood);
  if (authentic) {
    box([0.061,0.003,0.063],[0,0.141,0],m.darkWood,0.001);
  } else {
    const leafInk = new THREE.Shape(leaf.map(p => new THREE.Vector2(...p)));
    parts.add(new THREE.ShapeGeometry(leafInk).rotateX(Math.PI/2).translate(0,0.1368,0),m.ink);
  }

}

function radio(parts, m, damaged, authentic) {
  const { box, oval, rod, tube, hoop, turn, meshGrid } = parts;
  box([0.660, 0.381, 0.297], [0, 0.215, -0.019], m.wood, 0.048, 0, 3);
  box([0.626, 0.346, 0.024], [0, 0.215, 0.125], m.lightWood, 0.029, 0, 2);
  box([0.614, 0.025, 0.282], [0, 0.031, -0.019], m.darkWood, 0.009);
  for (const x of [-0.250, 0.250]) {
    for (const z of [-0.116, 0.087]) box([0.060, 0.020, 0.036], [x,0.010,z],m.black,0.005);
  }
  box([0.382,0.266,0.019],[-0.096,0.224,0.142],m.darkWood,0.029,0,2);
  const sag = (x,y) => damaged ? 0.038 * Math.exp(-((x+0.129)**2 / 0.005 + (y-0.225)**2 / 0.0039)) : 0;
  if (damaged) {
    meshGrid(28,36,(row,col) => {
      const x = -0.267 + 0.343 * col;
      const y = 0.112 + 0.227 * row;
      return [x,y,0.154-sag(x,y)];
    },m.tan);
    const rip = [[-0.182,0.263],[-0.163,0.245],[-0.130,0.236],[-0.112,0.205],[-0.078,0.187]];
    tube(rip.map(([x,y]) => [x,y,0.154-sag(x,y)]),0.006,m.black,20,7);
    tube(rip.map(([x,y]) => [x+0.004,y-0.003,0.155-sag(x+0.004,y-0.003)]),0.0018,m.tear,19,6);
  } else {
    box([0.354,0.242,0.024],[-0.096,0.224,0.144],m.tan,0.022,0,2);
  }
  for (let i = 0; i < 12; i++) {
    const t = 2 * (i / 11) - 1;
    const length = 0.335 - 0.041 * t ** 8;
    const y = 0.234 + t * 0.100;
    if (damaged && i > 2 && i < 9) {
      const left = -0.096 - length / 2;
      const right = -0.096 + length / 2;
      tube([[left,y,0.161],[-0.209,y,0.158],[-0.155,y-0.003,0.157-sag(-0.155,y)]],0.003,m.darkWood,12,7);
      tube([[-0.124,y-0.0045,0.156-sag(-0.124,y)],[-0.044,y-0.0019,0.153],[right,y,0.161]],0.003,m.darkWood,14,7);
    } else {
      box([length,0.0042,0.010],[-0.096,y,0.161],m.darkWood,0.002);
    }
  }
  if (!damaged) box([0.339,0.012,0.011],[-0.096,0.216,0.164],m.brass,0.004);
  box([0.034,0.034,0.007],[-0.098,0.216,0.173],m.bronze,0.006,Math.PI / 4);
  for (const theta of [-0.55,0,0.55]) {
    const x = -0.098 + Math.sin(theta) * 0.009;
    rod([x - 0.006,0.208,0.180],[x + 0.007,0.225,0.180],0.0013,m.ivory,0.0013,5);
  }
  const dialX = 0.188;
  const dialY = 0.257;
  turn([[0.079,0.143],[0.086,0.146],[0.089,0.151],[0.088,0.161],[0.084,0.168],[0.077,0.171],[0.073,0.167]], [dialX,dialY,0],m.bronze,'z');
  rod([dialX,dialY,0.147],[dialX,dialY,0.161],0.080,m.ivory,0.076,56);
  hoop(0.077,0.0028,[dialX,dialY,0.169],m.brass,72);
  for (let i = 0; i < 50; i++) {
    const theta = -0.84 + i * 4.84 / 49;
    const tick = r => [dialX + Math.cos(theta) * r,dialY + Math.sin(theta) * r,0.163];
    rod(tick(0.067),tick(i % 5 === 0 ? 0.055 : 0.062),i % 5 === 0 ? 0.0013 : 0.0007,m.ink,0.0007,5);
  }
  const segments = [
    [[0,1],[0.57,1]],[[0.57,1],[0.57,0.52]],[[0.57,0.48],[0.57,0]],
    [[0,0],[0.57,0]],[[0,0],[0,0.48]],[[0,0.52],[0,1]],[[0,0.5],[0.57,0.5]],
  ];
  const digits = [[0,1,2,3,4,5],[1,2],[0,1,6,4,3],[0,1,2,3,6],[1,2,5,6],[0,2,3,5,6],[0,2,3,4,5,6],[0,1,2],[0,1,2,3,4,5,6],[0,1,2,3,5,6]];
  for (const [reading, angle] of [[88,2.96],[94,2.22],[100,1.48],[106,0.69]]) {
    const data = String(reading);
    const x = dialX + Math.cos(angle) * 0.042 - data.length * 0.0037;
    const y = dialY + Math.sin(angle) * 0.043;
    for (let i = 0; i < data.length; i++) {
      for (const n of digits[Number(data[i])]) {
        const [a,b] = segments[n].map(([u,v]) => [x + (i * 0.83 + u) * 0.007, y + v * 0.007,0.1635]);
        rod(a,b,0.00056,m.ink,0.00056,5);
      }
    }
  }
  const pointer = angle => [dialX + Math.cos(angle) * 0.054, dialY + Math.sin(angle) * 0.054, 0.169];
  rod([dialX,dialY,0.169],pointer(1.89),0.0028,m.needle,0.0010,8);
  oval([0.009,0.009,0.003],[dialX,dialY,0.169],m.brass,16,8);
  box([0.039,0.0025,0.0015],[dialX,0.231,0.163],m.brass,0.0006);
  box([0.027,0.0025,0.0015],[dialX,0.223,0.163],m.ink,0.0006);
  for (const x of [0.134,0.242]) {
    rod([x,0.100,0.139],[x,0.100,0.158],0.027,m.bronze,0.025,28);
    rod([x,0.100,0.155],[x,0.100,0.187],0.022,m.black,0.020,24);
    for (let i = 0; i < 20; i++) {
      const a = i * FULL / 20;
      rod([x + 0.022 * Math.cos(a),0.100 + 0.022 * Math.sin(a),0.158],
        [x + 0.020 * Math.cos(a),0.100 + 0.020 * Math.sin(a),0.182],0.0019,m.black,0.0015,6);
    }
    rod([x,0.100,0.187],[x,0.100,0.190],0.015,m.brass,0.014,25);
    box([0.0018,0.0090,0.0018],[x,0.107,0.191],m.ivory,0.0007,0.15);
  }
  box([0.540,0.246,0.013],[0,0.215,-0.166],m.black,0.011,0,2);
  for (let i = 0; i < 20; i++) {
    if (i >= 7 && i <= 12) continue;
    box([0.013,0.090,0.003],[-0.236+i*0.025,0.251,-0.173],m.darkWood,0.002);
  }
  box([0.157,0.104,0.006],[0,0.246,-0.175],m.darkWood,0.004);
  if (authentic) {
    box([0.128,0.087,0.004],[0,0.249,-0.179],m.steel,0.003);
    for (const flip of [-1,1]) {
      hoop(0.015,0.002,[0.026 * flip,0.257,-0.1815],m.black,26);
      rod([-0.034,0.228,-0.182],[0.034,0.228,-0.182],0.0015,m.black,0.0015,6);
    }
  } else {
    box([0.131,0.077,0.002],[0,0.248,-0.180],m.ivory,0.004,-0.044);
    for (let i=0;i<4;i++) {
      rod([-0.044,0.230+i*0.010,-0.1815],[0.045,0.225+i*0.010,-0.1815],0.0010,m.ink,0.0010,5);
    }
    tube([[0.041,0.278,-0.181],[0.059,0.278,-0.183],[0.064,0.275,-0.191]],0.0015,m.ivory,9,6);
  }
  if (damaged) {
    const tubeShell = new THREE.MeshPhysicalMaterial({color:0x928675,metalness:0.38,roughness:0.33,clearcoat:0.4});
    const grid = (u,v) => {
      const angle = -0.4 + v * 4.7;
      return [0.151+0.015*Math.cos(angle),0.159+u*(0.049+0.014*Math.sin(angle*2.6)),-0.178+0.006*Math.sin(angle)];
    };
    tubeShell.side = THREE.DoubleSide;
    meshGrid(5,22,grid,tubeShell);
    for (let i=0;i<4;i++) rod([0.143+i*0.005,0.175,-0.187],[0.145+i*0.005,0.208,-0.186],0.0011,m.brass,0.0011,5);
  } else {
    oval([0.013,0.027,0.007],[0.150,0.183,-0.177],m.steel,20,10);
  }
  for (const x of [-0.255,0.255]) {
    for (const y of [0.109,0.319]) oval([0.006,0.006,0.002],[x,y,-0.174],m.steel,10,6);
  }
  rod([0.195,0.109,-0.169],[0.195,0.109,-0.189],0.010,m.black,0.008,9);
  tube([[0.195,0.109,-0.187],[0.194,0.076,-0.205],[0.175,0.043,-0.245],[0.132,0.011,-0.231],[0.077,0.012,-0.223]],0.0033,m.black,20,6);
}

function cabinet(parts, m, damaged, authentic) {
  const { box, oval, tube, turn, rod } = parts;
  const width = 0.754;
  const depth = 0.456;
  box([width,0.733,depth],[0,0.478,0],m.wood,0.009,0,2);
  box([0.701,0.696,0.020],[0,0.476,0.226],m.darkWood,0.008);
  box([0.804,0.030,0.496],[0,0.854,0],m.darkWood,0.009,0,2);
  box([0.827,0.030,0.515],[0,0.882,0.001],m.lightWood,0.012,0,2);
  for (const x of [-0.352,0.352]) {
    box([0.058,0.720,0.055],[x,0.479,0.219],m.lightWood,0.009,0,2);
    box([0.021,0.702,0.015],[x * 1.003,0.478,0.248],m.wood,0.006);
    for (const z of [-0.178,0.176]) {
      turn([[0,0],[0.036,0],[0.042,0.014],[0.047,0.032],[0.049,0.053],
        [0.043,0.084],[0.051,0.104],[0.056,0.123],[0,0.123]],[x * 0.88,0,z],
        damaged && x>0 && z<0 ? m.stain : m.wood);
    }
  }
  box([0.794,0.058,0.481],[0,0.125,0],m.darkWood,0.010,0,2);
  box([0.779,0.017,0.488],[0,0.155,0.002],m.lightWood,0.005);
  for (const sign of [-1,1]) {
    for (const z of [-0.179,0.179]) {
      box([0.022,0.652,0.034],[sign * 0.380,0.493,z],m.lightWood,0.007);
    }
    for (const y of [0.185,0.802]) {
      box([0.022,0.037,0.337],[sign*0.379,y,0],m.lightWood,0.006);
    }
    box([0.016,0.580,0.310],[sign*0.380,0.490,0],m.wood,0.008);
    for (const z of [-0.135,0.135]) {
      rod([sign*0.390,0.224,z],[sign*0.390,0.755,z],0.0022,m.darkWood,0.0022,5);
    }
  }
  function drawer(i,y) {
    box([0.633,0.203,0.050],[0,y,0.245],m.wood,0.012,0,2);
    box([0.606,0.177,0.027],[0,y,0.275],m.lightWood,0.011,0,2);
    for (const offset of [-0.073,0.072]) {
      box([0.565,0.0035,0.003],[0,y+offset,0.290],m.darkWood,0.0012);
    }
    for (const sign of [-1,1]) {
      const x = sign * 0.104;
      oval([0.022,0.021,0.0057],[x,y+0.017,0.292],m.bronze,18,9);
      oval([0.014,0.014,0.006],[x,y+0.017,0.298],m.brass,18,9);
      oval([0.005,0.005,0.003],[x,y+0.017,0.306],m.steel,10,7);
      if (!authentic) {
        for (const off of [-0.045,0.045]) {
          const sx=sign*0.284, sy=y+off;
          tube([[sx-0.009,sy,0.284],[sx-0.008,sy,0.291],[sx+0.008,sy,0.291],[sx+0.009,sy,0.284]],0.0018,m.steel,9,5);
        }
      } else if (i===1) {
        tube([[sign*0.311,y-0.023,0.266],[sign*0.306,y-0.016,0.270],[sign*0.311,y-0.009,0.266]],0.0015,m.ink,10,5);
      }
    }
    tube([[-0.106,y+0.016,0.305],[-0.100,y+0.007,0.320],[-0.084,y-0.022,0.332],[-0.049,y-0.038,0.336],
      [0,y-0.043,0.337],[0.049,y-0.038,0.336],[0.084,y-0.022,0.332],[0.100,y+0.007,0.320],
      [0.106,y+0.016,0.305]],0.0070,m.brass,26,8);
    if (i < 2) {
      const n = i === 0 ? 5 : 4;
      for (let j=0;j<n;j++) {
        const x = i === 0 ? -0.278 + 0.006*j : 0.233 + j*0.008;
        const offset = 0.005 * Math.sin(j * 2.3);
        tube([[x,y-0.068+offset,0.289],[x+0.010,y-0.045+offset,0.290],
          [x+0.022,y-0.033+offset,0.290]],0.0007,m.darkWood,6,5);
      }
    }
  }
  for (const [i,y] of [0.268,0.483,0.698].entries()) {
    if (i===0 && damaged) {
      const warp=new THREE.Matrix4().makeTranslation(0,y-0.008,0.018);
      warp.multiply(new THREE.Matrix4().makeRotationZ(-0.068));
      warp.multiply(new THREE.Matrix4().makeTranslation(0,-y,0));
      parts.transformed(warp,()=>drawer(i,y));
      tube([[0.134,0.348,0.297],[0.185,0.339,0.291],[0.217,0.334,0.277]],0.004,m.tear,7,5);
    } else drawer(i,y);
  }
  oval([0.012,0.009,0.003],[0,0.733,0.293],m.bronze,18,8);
  box([0.004,0.009,0.003],[0,0.732,0.297],m.black,0.0015);
  for (const y of [0.231,0.457,0.687]) {
    box([0.679,0.013,0.007],[0,y,-0.230],m.darkWood,0.002);
  }
}

function fan(parts, m, damaged, authentic) {
  const { box, oval, rod, tube, hoop, turn, meshGrid } = parts;
  const centerY = 0.477;
  const outer = 0.257;
  const base = new THREE.LatheGeometry([
    [0,0],[0.134,0],[0.151,0.009],[0.156,0.019],[0.153,0.034],[0.130,0.048],
    [0.092,0.066],[0.052,0.078],[0.032,0.079],[0,0.079],
  ].map(pair => new THREE.Vector2(...pair)),48);
  base.scale(1.16,1,0.97);
  parts.add(base,authentic ? m.green : m.polymer);
  if (!authentic) {
    tube(Array.from({length:48},(_,i)=>[0.18*Math.cos(i*FULL/48),0.023,0.151*Math.sin(i*FULL/48)]),0.0027,m.greenDark,60,6,true);
  }
  for (const x of [-0.102,0.102]) {
    for (const z of [-0.075,0.075]) {
      rod([x,0,z],[x,0.006,z],0.027,m.black,0.026,14);
    }
  }
  turn([[0.047,0.070],[0.048,0.084],[0.040,0.105],[0.030,0.203],[0.029,0.247],
    [0.037,0.295],[0.041,0.335],[0.037,0.356],[0.029,0.369],[0,0.369]],
    [0,0,-0.066],m.green);
  rod([0,0.096,-0.066],[0,0.109,-0.066],0.039,m.brass,0.036,24);
  oval([0.056,0.048,0.050],[0,0.359,-0.066],m.greenDark,24,12);
  rod([-0.030,0.360,-0.067],[0.059,0.360,-0.067],0.018,m.steel,0.016,20);
  oval([0.091,0.093,0.083],[0,centerY,-0.080],m.green,28,16);
  oval([0.079,0.081,0.059],[0,centerY,-0.144],m.green,26,14);
  rod([0,centerY,-0.046],[0,centerY,0.034],0.075,m.green,0.064,36);
  rod([0,centerY,-0.210],[0,centerY,-0.186],0.048,m.greenDark,0.053,30);
  hoop(0.053,0.0028,[0,centerY,-0.207],m.brass,44);
  for (let i=0; i<20; i++) {
    const a = i * FULL / 20;
    const x = Math.cos(a) * 0.075;
    const y = centerY + Math.sin(a) * 0.075;
    tube([[x*0.92,centerY+(y-centerY)*0.92,-0.183],[x, y,-0.161],
      [x*1.05,centerY+(y-centerY)*1.05,-0.138]],0.0028,m.greenDark,7,6);
  }
  rod([0,centerY+0.080,-0.126],[0,centerY+0.105,-0.126],0.008,m.steel,0.006,12);
  rod([0,centerY+0.101,-0.126],[0,centerY+0.115,-0.126],0.014,m.black,0.011,18);
  const center = (x,y,z) => [x,y+centerY,z];
  const polar = (r,a,z) => center(r*Math.cos(a),r*Math.sin(a),z);
  rod(center(0,0,0.000),center(0,0,0.098),0.016,m.steel,0.011,20);
  oval([0.052,0.052,0.020],center(0,0,0.060),m.brass,28,16);
  for (let i = 0; i < 4; i++) {
    const angle = i * FULL / 4 + 0.13;
    meshGrid(17,9,(u,v) => {
      const r = 0.041 + 0.162 * u + (0.018 * Math.sin(Math.PI * v) - 0.018) * u ** 4;
      const spread = (0.36 + 0.39*Math.sin(Math.PI*u)) * (1-0.37*u);
      const theta = angle + 0.72 * u + (v-0.5) * spread;
      const z = 0.052 + 0.045 * (v-0.5) * Math.sin(Math.PI * u) - 0.025 * u;
      if (damaged && i===0) {
        const crease=Math.max(0,u-0.64);
        return polar(r-crease*.076,theta+crease*.28,z-crease*.123);
      }
      return polar(r,theta,z);
    }, m.blade);
    if(damaged&&i===0) tube([polar(.144,.454,.018),polar(.145,.598,.04),polar(.145,.833,.054)],.0026,m.nick,12,6);
  }
  // A pressed wire cage changes both the rim and the wires anchored to it.
  const wire=(r,a,z)=>{
    if (!damaged) return polar(r,a,z);
    const dent=Math.pow(Math.max(0,Math.cos(a-.71)),14)*Math.pow(r/outer,2);
    return polar(r-.054*dent,a,z-.059*dent);
  };
  if (damaged) tube(Array.from({length:96},(_,i)=>wire(outer,i*FULL/96,.038)),.0053,m.cage,105,8,true);
  else hoop(outer,0.0053,center(0,0,0.038),m.cage,100);
  hoop(outer-0.001,0.0046,center(0,0,-0.032),m.cage,100);
  hoop(0.206,0.0024,center(0,0,-0.051),m.cage,80);
  hoop(0.155,0.0024,center(0,0,-0.068),m.cage,74);
  hoop(0.093,0.0022,center(0,0,-0.082),m.cage,64);
  for (let i=0;i<22;i++) {
    const angle = i * FULL / 22;
    tube([polar(0.071,angle,-0.093),polar(0.151,angle-0.022,-0.069),
      polar(0.204,angle-0.042,-0.052),polar(outer,angle-0.066,-0.032)],0.0018,m.cage,11,6);
  }
  const faceDepth = r => 0.040 + 0.092 * Math.sqrt(Math.max(0,1-(r/outer)**2));
  for (let i=0;i<18;i++) {
    const a = i * FULL / 18;
    const stripe = Array.from({length:13},(_,j) => {
      const t = j / 12;
      const r = 0.039+t*(outer-0.039);
      return wire(r,a-0.22*t+0.35*t*t,faceDepth(r));
    });
    tube(stripe,0.0017,m.cage,16,6);
  }
  const spiral = Array.from({length:261},(_,j) => {
    const t = j / 260;
    const r = 0.040 + t * (outer - 0.042);
    return wire(r, t * FULL * 5.0, faceDepth(r) + 0.0020);
  });
  tube(spiral,0.0018,m.cage,276,6);
  for (const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]) {
    rod(polar(outer,angle,-0.040),polar(outer,angle,0.047),0.008,m.bronze,0.007,10);
  }
  rod(center(0,0,0.123),center(0,0,0.144),0.039,m.greenDark,0.039,30);
  hoop(0.038,0.0025,center(0,0,0.146),m.brass,42);
  oval([0.034,0.034,0.009],center(0,0,0.143),m.green,22,12);
  if(authentic) {
    for (const flip of [-1,1]) {
      tube([[0,centerY-.006,.154],[.012*flip,centerY+.009,.152],[.026*flip,centerY+.010,.148]],.0025,m.brass,10,6);
      tube([[0,centerY-.009,-.212],[.017*flip,centerY+.011,-.212],[.036*flip,centerY+.012,-.212]],.002,m.brass,10,6);
    }
  } else {
    for (const offset of [-.006,.006]) tube([[-.018,centerY+offset,.151],[0,centerY+offset,.154],[.018,centerY+offset,.151]],.0014,m.nick,9,6);
  }
  box([0.045,0.006,0.038],[0,0.057,0.090],m.bronze,0.006);
  rod([0,0.054,0.090],[0,0.071,0.090],0.012,m.black,0.009,14);
  for (const x of [-0.016,0.016]) oval([0.0028,0.002,0.0031],[x,0.063,0.093],m.steel,10,6);
  tube([[0.073,0.036,-0.116],[0.090,0.017,-0.160],[0.118,0.005,-0.189],
    [0.150,0.005,-0.194],[0.167,0.006,-0.213]],0.0034,m.black,17,6);
}

const factories = { chair, radio, cabinet, fan };

/**
 * Grounded meter-scale household objects, with fronts facing +Z. Instances
 * have separate transforms and share immutable mesh resources with their kind.
 */
export function createHousehold(kind, grade=3) {
  if (!Object.hasOwn(factories,kind)) throw new RangeError(`Unknown household kind: ${kind}`);
  if (!Number.isInteger(grade)||grade<0||grade>3) throw new RangeError('Unknown household grade');
  sharedMaterials ??= materialSet();
  const parts = batch();
  factories[kind](parts,sharedMaterials,grade%2===0,grade>=2);
  const group = new THREE.Group();
  group.name = kind;
  for (const {geometry,material} of parts.finish()) {
    const mesh = new THREE.Mesh(geometry,material);
    mesh.name = material.name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  const bounds = new THREE.Box3().setFromObject(group);
  const center = bounds.getCenter(new THREE.Vector3());
  group.userData.modelOffset = [-center.x,-bounds.min.y,-center.z];
  for (const mesh of group.children) mesh.position.set(-center.x,-bounds.min.y,-center.z);
  return group;
}
