import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const UP = new THREE.Vector3(0, 1, 0);
const TO_AXLE = new THREE.Matrix4().makeRotationX(Math.PI / 2);
const TAU = Math.PI * 2;

function grain(size, center, amplitude, seed) {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const shade = center + amplitude * ((seed >>> 24) / 127.5 - 1);
    data[i] = data[i + 1] = data[i + 2] = shade;
    data[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// All part transforms are baked into material batches so the scene can move the
// prize as one assembly without paying for a separate draw per fastener.
function assembly() {
  const batches = new Map();
  function add(geometry, material, matrix) {
    if (matrix) geometry.applyMatrix4(matrix);
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(geometry);
  }
  function position(x, y, z) {
    return new THREE.Matrix4().makeTranslation(x, y, z);
  }
  function rod(a, b, startRadius, material, endRadius = startRadius, sides = 12) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const axis = end.clone().sub(start);
    const length = axis.length();
    const rotation = new THREE.Quaternion().setFromUnitVectors(UP, axis.normalize());
    const matrix = new THREE.Matrix4().compose(start.lerp(end, 0.5), rotation, new THREE.Vector3(1, 1, 1));
    add(new THREE.CylinderGeometry(endRadius, startRadius, length, sides), material, matrix);
  }
  function round(size, at, material, radius, rotation = 0) {
    const geometry = new RoundedBoxGeometry(...size, 2, radius);
    if (rotation) geometry.rotateZ(rotation);
    add(geometry, material, position(...at));
  }
  function ellipsoid(size, at, material, rotation = 0) {
    const geometry = new THREE.SphereGeometry(1, 24, 12).scale(...size);
    if (rotation) geometry.rotateZ(rotation);
    add(geometry, material, position(...at));
  }
  function tube(points, radius, material, segments = 30, sides = 9, closed = false) {
    const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)), closed);
    add(new THREE.TubeGeometry(path, segments, radius, sides, closed), material);
  }
  function revolve(profile, at, material, segments = 64) {
    const geometry = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), segments);
    geometry.applyMatrix4(TO_AXLE);
    add(geometry, material, position(...at));
  }
  function bolt(x, y, z, sign, radius, material) {
    rod([x, y, z], [x, y, z + 0.006 * sign], radius, material, radius, 6);
  }
  function finish() {
    const group = new THREE.Group();
    for (const [material, parts] of batches) {
      // RoundedBoxGeometry is non-indexed. Supply identity indices before
      // merging so other parts retain shared vertices.
      for (const part of parts) {
        if (!part.index) {
          part.setIndex(Array.from({ length: part.attributes.position.count }, (_, i) => i));
        }
      }
      const mesh = new THREE.Mesh(mergeGeometries(parts), material);
      mesh.name = material.name;
      mesh.castShadow = material.name !== 'Instrument markings';
      mesh.receiveShadow = true;
      group.add(mesh);
      for (const part of parts) part.dispose();
    }
    return group;
  }
  return { add, rod, round, ellipsoid, tube, revolve, bolt, finish };
}

function sampleSurface(rows, columns, point, reverse = false) {
  const vertices = [];
  const uv = [];
  const indices = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= columns; j++) {
      vertices.push(...point(i / rows, j / columns));
      uv.push(i / rows, j / columns);
      if (i === rows || j === columns) continue;
      const a = i * (columns + 1) + j;
      const b = a + 1;
      const c = a + columns + 1;
      const d = c + 1;
      if (reverse) indices.push(a, c, b, b, c, d);
      else indices.push(a, b, c, b, d, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function loft(sections, exponent = 1) {
  // Profile coordinates are [x, section center y, height radius, width radius].
  const curve = new THREE.CatmullRomCurve3(sections.map(([x, y, ry]) => new THREE.Vector3(x, y, ry)));
  const width = new THREE.CatmullRomCurve3(sections.map(([x, , , rz]) => new THREE.Vector3(x, rz, 0)));
  function point(u, angle) {
    const section = curve.getPoint(u);
    const halfWidth = Math.max(0.0001, width.getPoint(u).y);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return [
      section.x,
      section.y + Math.sign(cos) * Math.abs(cos) ** exponent * Math.max(0.0001, section.z),
      Math.sign(sin) * Math.abs(sin) ** exponent * halfWidth,
    ];
  }
  const geometry = sampleSurface(44, 40, (u, v) => point(u, v * TAU));
  const normals = geometry.attributes.normal;
  // The loft is closed around each profile and has one duplicate vertex per
  // section for UVs. Smooth the seam across the duplicated pair.
  for (let i = 0; i <= 44; i++) {
    const first = i * 41;
    const last = first + 40;
    const normal = new THREE.Vector3().fromBufferAttribute(normals, first)
      .add(new THREE.Vector3().fromBufferAttribute(normals, last)).normalize();
    normals.setXYZ(first, normal.x, normal.y, normal.z);
    normals.setXYZ(last, normal.x, normal.y, normal.z);
  }
  return { geometry, point };
}

function materials() {
  function standard(name, color, metalness, roughness, extra = {}) {
    return new THREE.MeshStandardMaterial({ name, color, metalness, roughness, ...extra });
  }
  const red = (name, color, roughness) => new THREE.MeshPhysicalMaterial({
    name, color, metalness: 0.53, roughness, clearcoat: 0.94, clearcoatRoughness: 0.15, envMapIntensity: 1.12,
  });
  const grainSeat = grain(64, 216, 34, 701);
  const grainCast = grain(128, 218, 30, 971);
  return {
    red: red('Carmine lacquer', 0xab101b, 0.28),
    darkRed: red('Wine red lacquer', 0x7a1118, 0.32),
    chrome: standard('Bright nickel', 0xc2c6c6, 0.94, 0.24, { envMapIntensity: 1.12 }),
    brushed: standard('Brushed alloy', 0x91928c, 0.84, 0.39),
    cast: standard('Cast aluminum', 0x7a7d7b, 0.73, 0.57, { roughnessMap: grainCast, bumpMap: grainCast, bumpScale: 0.0012 }),
    steel: standard('Blued steel', 0x36393a, 0.72, 0.45),
    black: standard('Enamel frame', 0x191c1c, 0.54, 0.38),
    rubber: standard('Tyre compound', 0x1d2020, 0.03, 0.87, { roughnessMap: grainSeat, bumpMap: grainSeat, bumpScale: 0.0018 }),
    tread: standard('Tyre tread edges', 0x282a28, 0, 0.86, { roughnessMap: grainSeat }),
    insert: standard('Moulded rubber', 0x151713, 0.02, 0.87),
    leather: standard('Dark saddle leather', 0x282321, 0.04, 0.8, { roughnessMap: grainSeat, bumpMap: grainSeat, bumpScale: 0.002 }),
    seam: standard('Saddle stitching', 0xac8765, 0.05, 0.72),
    split: standard('Exposed saddle foam', 0xa08451, 0.07, 0.96),
    oil: standard('Oil residue', 0x261b10, 0.18, 0.19),
    gold: standard('Warm brass inlay', 0xd3a255, 0.77, 0.34),
    cream: standard('Instrument markings', 0xeed7a6, 0.22, 0.43),
    lamp: new THREE.MeshPhysicalMaterial({ name: 'Fluted headlamp glass', color: 0xdfdfca, metalness: 0.32, roughness: 0.21, clearcoat: 0.9, emissive: 0xb1a47a, emissiveIntensity: 0.09 }),
    tail: new THREE.MeshPhysicalMaterial({ name: 'Tail reflector', color: 0xb30913, roughness: 0.24, metalness: 0.12, clearcoat: 1, emissive: 0x66100e, emissiveIntensity: 0.19 }),
    amber: new THREE.MeshPhysicalMaterial({ name: 'Amber indicator glass', color: 0xe59226, metalness: 0.15, roughness: 0.25, clearcoat: 0.8, emissive: 0xa34c07, emissiveIntensity: 0.10 }),
  };
}

function wheel(parts, m, x, radius, width, front) {
  const { add, revolve, rod, bolt } = parts;
  const y = radius;
  const at = [x, y, 0];
  const inner = radius - 0.065;
  const crown = fraction => radius - 0.046 * (fraction / 0.50) ** 3.9;
  const tire = [
    [inner, 0], [inner + 0.002, -width * 0.39], [inner + 0.012, -width * 0.48],
    [radius - 0.045, -width * 0.50],
    ...Array.from({ length: 13 }, (_, i) => {
      const fraction = (12 - i) * 0.040;
      return [crown(fraction), -width * fraction];
    }),
  ];
  revolve([...tire, ...tire.slice(1, -1).reverse().map(([r, z]) => [r, -z]), [inner, 0]], at, m.rubber, 96);
  const rim = [
    [inner - 0.027, -0.019], [inner - 0.010, -0.032], [inner + 0.006, -0.035],
    [inner + 0.010, -0.032], [inner + 0.010, -0.024], [inner + 0.004, -0.017],
    [inner - 0.006, -0.010], [inner - 0.006, 0.010], [inner + 0.004, 0.017],
    [inner + 0.010, 0.024], [inner + 0.010, 0.032], [inner + 0.006, 0.035],
    [inner - 0.010, 0.032], [inner - 0.027, 0.019], [inner - 0.027, -0.019],
  ];
  revolve(rim, at, m.chrome, 80);

  // Alternating blocks continue over the shoulder. Their outer surfaces
  // follow the crown and leave the tyre's ground datum at zero.
  for (let i = 0; i < 46; i++) {
    for (const sign of [-1, 1]) {
      const angle = (i + (sign > 0 ? 0.5 : 0)) * TAU / 46 + Math.PI / 46;
      function lug(row, col, relief) {
        const fraction = 0.064 + 0.397 * row;
        const r = Math.min(radius, crown(fraction) + relief);
        const theta = angle + (col - 0.5) * (0.082 - 0.024 * row) + 0.092 * row;
        return [x + r * Math.sin(theta), y + r * Math.cos(theta), sign * width * fraction];
      }
      add(sampleSurface(5, 2, (u, v) => lug(u, v, 0.0018), sign > 0), m.tread);
      for (const edge of [0, 1]) {
        add(sampleSurface(5, 1, (u, v) => lug(u, edge, -0.001 + 0.0028 * v), (edge === 1) === (sign > 0)), m.tread);
      }
    }
  }
  for (const sign of [-1, 1]) {
    const sidewall = sign * width * 0.49;
    const flange = [
      [inner + 0.014, sidewall * 0.993], [inner + 0.015, sidewall * 1.016],
      [inner + 0.017, sidewall * 1.012], [inner + 0.018, sidewall * 0.995],
    ];
    revolve(sign > 0 ? flange : flange.reverse(), at, m.tread, 80);
  }

  const hubRadius = front ? 0.052 : 0.076;
  revolve([
    [0, -0.054], [hubRadius * 0.70, -0.054], [hubRadius, -0.047], [hubRadius, -0.036],
    [hubRadius * 0.68, -0.030], [hubRadius * 0.68, 0.030], [hubRadius, 0.036],
    [hubRadius, 0.047], [hubRadius * 0.70, 0.054], [0, 0.054],
  ], at, m.cast);
  for (let i = 0; i < 36; i++) {
    const angle = i * TAU / 36;
    const sign = i % 2 ? 1 : -1;
    const phase = i % 4 < 2 ? -0.52 : 0.52;
    const start = [x + hubRadius * Math.cos(angle + phase), y + hubRadius * Math.sin(angle + phase), sign * 0.044];
    const end = [x + (inner - 0.018) * Math.cos(angle), y + (inner - 0.018) * Math.sin(angle), sign * 0.015];
    rod(start, end, 0.00165, m.chrome, 0.00165, 6);
    const socket = end.map((coord, axis) => coord * 0.95 + start[axis] * 0.05);
    rod(socket, end, 0.0031, m.brushed, 0.0031, 7);
  }
  rod([x, y, -0.127], [x, y, 0.127], 0.014, m.brushed);
  for (const sign of [-1, 1]) bolt(x, y, sign * 0.127, sign, 0.013, m.chrome);
}

function brake(parts, m, x, y) {
  const { add, rod, round, bolt } = parts;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.125, 0, TAU);
  const center = new THREE.Path();
  center.absarc(0, 0, 0.084, 0, TAU, true);
  shape.holes.push(center);
  for (let i = 0; i < 16; i++) {
    const angle = i * TAU / 16;
    const hole = new THREE.Path();
    hole.absarc(0.106 * Math.cos(angle), 0.106 * Math.sin(angle), 0.0041, 0, TAU, true);
    shape.holes.push(hole);
  }
  const disc = new THREE.ExtrudeGeometry(shape, { depth: 0.0045, curveSegments: 9, bevelEnabled: false });
  disc.translate(x, y, 0.071);
  add(disc, m.brushed);
  for (let i = 0; i < 6; i++) {
    const angle = i * TAU / 6;
    const u = Math.cos(angle);
    const v = Math.sin(angle);
    rod([x + 0.039 * u, y + 0.039 * v, 0.064], [x + 0.091 * u, y + 0.091 * v, 0.073], 0.014, m.steel, 0.010, 8);
    bolt(x + 0.058 * u, y + 0.058 * v, 0.079, 1, 0.005, m.brushed);
  }
  round([0.044, 0.069, 0.043], [x - 0.097, y + 0.065, 0.084], m.steel, 0.009, 0.44);
  bolt(x - 0.104, y + 0.055, 0.108, 1, 0.005, m.brushed);
  bolt(x - 0.091, y + 0.075, 0.108, 1, 0.005, m.brushed);
}

function fender(parts, m, x, y, radius, halfWidth, start, end, material) {
  const { add, tube } = parts;
  function position(u, v, offset = 0) {
    const theta = start + (end - start) * u;
    const z = (v * 2 - 1) * halfWidth * (0.76 + 0.24 * Math.sin(u * Math.PI));
    const r = radius + 0.023 - 0.012 * ((v * 2 - 1) ** 4) + offset;
    return [x + r * Math.sin(theta), y + r * Math.cos(theta), z];
  }
  add(sampleSurface(27, 12, position), material);
  add(sampleSurface(27, 12, (u, v) => position(u, v, -0.004), true), m.black);
  for (const v of [0, 1]) {
    const points = Array.from({ length: 15 }, (_, i) => position(i / 14, v, -0.0015));
    tube(points, 0.0025, material, 24, 7);
    const stripe = Array.from({ length: 15 }, (_, i) => position(0.020 + 0.96 * i / 14, v ? 0.91 : 0.09, 0.0007));
    tube(stripe, 0.00125, m.gold, 22, 6);
  }
  for (const u of [0, 1]) {
    const points = Array.from({ length: 8 }, (_, i) => position(u, i / 7, -0.0015));
    tube(points, 0.0028, material, 12, 7);
  }
}

function bodywork(parts, m, damaged) {
  const { add, ellipsoid, rod, tube, round, bolt } = parts;
  const tank = loft([
    [-0.333, 0.805, 0.001, 0.001], [-0.306, 0.813, 0.039, 0.055],
    [-0.238, 0.848, 0.072, 0.105], [-0.124, 0.869, 0.096, 0.139],
    [0.011, 0.871, 0.123, 0.164], [0.147, 0.869, 0.132, 0.171],
    [0.257, 0.854, 0.110, 0.140], [0.337, 0.837, 0.066, 0.075],
    [0.351, 0.828, 0.001, 0.001],
  ], 0.84);
  add(tank.geometry, m.red);
  rod([0.105, 0.992, 0], [0.105, 1.004, 0], 0.039, m.steel, 0.037, 24);
  rod([0.105, 1.003, 0], [0.105, 1.016, 0], 0.036, m.chrome, 0.032, 28);
  round([0.027, 0.004, 0.011], [0.106, 1.018, 0], m.steel, 0.002);
  const cover = loft([
    [-0.598, 0.684, 0.001, 0.001], [-0.577, 0.675, 0.056, 0.079],
    [-0.517, 0.649, 0.083, 0.147], [-0.447, 0.633, 0.095, 0.158],
    [-0.381, 0.641, 0.087, 0.146], [-0.295, 0.668, 0.063, 0.096],
    [-0.266, 0.678, 0.001, 0.001],
  ], 0.60);
  add(cover.geometry, m.darkRed);
  for (const sign of [-1, 1]) {
    function onTank(u, angle, offset, inflate = 0) {
      const point = tank.point(u, sign * angle);
      point[2] += sign * (offset + inflate);
      return point;
    }
    const piping = Array.from({ length: 33 }, (_, i) => {
      const t = i / 32;
      return onTank(0.096 + 0.795 * t, 1.44 - 0.49 * Math.sin(Math.PI * t) + 0.61 * t ** 4, 0.0017);
    });
    tube(piping, 0.0016, m.gold, 42, 6);

    function padPoint(radius, angle, border) {
      const u = 0.299 + 0.144 * radius * Math.cos(angle);
      const a = 1.69 + 0.43 * radius * Math.sin(angle) + 0.12 * radius * Math.cos(angle);
      return onTank(u, a, border, 0.007 * (1 - radius ** 2));
    }
    add(sampleSurface(8, 30, (u, v) => padPoint(u, v * TAU, 0.003), sign < 0), m.insert);
    tube(Array.from({ length: 30 }, (_, i) => padPoint(1, TAU * i / 30, 0.0025)), 0.0022, m.gold, 34, 6, true);
    for (let i = 0; i < 9; i++) {
      const row = (i - 4) / 4.75;
      const span = Math.sqrt(0.81 - row ** 2);
      const rib = Array.from({ length: 6 }, (_, j) => {
        const column = span * (j / 2.5 - 1);
        return padPoint(Math.hypot(column, row), Math.atan2(row, column), 0.0038);
      });
      tube(rib, 0.0009, m.tread, 8, 5);
    }

    function plaque(u, v, lift) {
      return onTank(0.641 + (sign * (u - 0.5)) * 0.241, 1.39 + (v - 0.5) * 0.34 + sign * (u - 0.5) * 0.071, lift);
    }
    const oval = (r, a, lift) => plaque(0.5 + Math.cos(a) * 0.5 * r, 0.5 + Math.sin(a) * 0.5 * r, lift);
    add(sampleSurface(7, 28, (r, v) => oval(r, TAU * v, 0.0029), false), m.darkRed);
    tube(Array.from({ length: 28 }, (_, i) => oval(1, TAU * i / 28, 0.004)), 0.0025, m.chrome, 32, 8, true);
    const stroke = (pairs, radius, material) => tube(pairs.map(([u, v]) => plaque(u, v, 0.006)), radius, material, pairs.length * 3, 6);
    // Enamel tank crest. The shapes stay on the curved paint rather than floating.
    stroke([[0.14, 0.57], [0.19, 0.38], [0.29, 0.35], [0.26, 0.42], [0.31, 0.51], [0.30, 0.63], [0.24, 0.72], [0.17, 0.68], [0.14, 0.57]], 0.0027, m.gold);
    stroke([[0.18, 0.62], [0.23, 0.48], [0.25, 0.60]], 0.0021, m.gold);
    stroke([[0.36, 0.36], [0.86, 0.32]], 0.0014, m.gold);
    stroke([[0.40, 0.72], [0.83, 0.70]], 0.0016, m.gold);
    stroke([[0.44, 0.45], [0.55, 0.44], [0.48, 0.64]], 0.0023, m.cream);
    stroke([[0.68, 0.44], [0.58, 0.44], [0.57, 0.53], [0.65, 0.53], [0.66, 0.63], [0.57, 0.65]], 0.0023, m.cream);
    stroke([[0.75, 0.45], [0.81, 0.45], [0.83, 0.52], [0.81, 0.63], [0.74, 0.64], [0.72, 0.56], [0.75, 0.45]], 0.0023, m.cream);

    function coverPoint(u, angle, lift) {
      const p = cover.point(u, sign * angle);
      p[2] += sign * lift;
      return p;
    }
    tube(Array.from({ length: 16 }, (_, i) => {
      const t = i / 15;
      return coverPoint(0.18 + 0.60 * t, 1.70 + 0.52 * Math.sin(Math.PI * t), 0.0019);
    }), 0.0014, m.gold, 22, 6);
    for (let i = 0; i < 4; i++) {
      const slot = Array.from({ length: 5 }, (_, k) => coverPoint(0.35 + i * 0.049 + k * 0.011, 1.53 - k * 0.064, 0.001));
      tube(slot, 0.0025, m.black, 9, 7);
    }
    bolt(...coverPoint(0.547, 1.797, 0.002), sign, 0.0048, m.chrome);
  }

  const seat = loft([
    [-0.905, 0.820, 0.001, 0.001], [-0.892, 0.824, 0.025, 0.101],
    [-0.850, 0.831, 0.041, 0.142], [-0.735, 0.823, 0.030, 0.147],
    [-0.621, 0.809, 0.026, 0.137], [-0.473, 0.806, 0.028, 0.131],
    [-0.361, 0.814, 0.029, 0.116], [-0.307, 0.826, 0.020, 0.086],
    [-0.291, 0.827, 0.001, 0.001],
  ], 0.49);
  add(seat.geometry, m.leather);
  const pipe = (u, angle) => {
    const point = seat.point(u, angle);
    point[2] *= 1.018;
    return point;
  };
  for (let i = 0; i < 12; i++) {
    const u = 0.19 + i * 0.053;
    if (damaged && (i===5 || i===6)) continue;
    tube(Array.from({ length: 12 }, (_, j) => {
      const point = seat.point(u, -1.04 + 2.08 * j / 11);
      point[1] += 0.00145;
      return point;
    }), 0.0012, m.insert, 15, 6);
  }
  if (damaged) {
    const tear=[[.38,-.26],[.402,-.13],[.46,.015],[.44,.136],[.522,.28],[.48,.55],[.53,.78],[.51,1.11],[.555,1.38],[.526,1.75]];
    const stitch=(u,a,h)=>{
      const p=seat.point(u,a);
      p[1]+=Math.cos(a)*h;
      p[2]+=Math.sin(a)*h;
      return p;
    };
    tube(tear.map(([u,a])=>stitch(u,a,.0008)),.009,m.insert,38,6);
    tube(tear.slice(1,-1).map(([u,a])=>stitch(u,a,.007)),.0049,m.split,28,6);
    for(const [u,a] of tear.slice(1,7)){
      tube([stitch(u+.009,a,.004),stitch(u+.015,a+.018,.013),stitch(u+.023,a+.029,.008)],.0014,m.seam,5,5);
    }
  }
  for (const sign of [-1, 1]) {
    tube(Array.from({ length: 24 }, (_, i) => pipe(0.036 + 0.901 * i / 23, sign * 1.96)), 0.0024, m.steel, 28, 6);
    for (let i = 0; i < 29; i++) {
      const u = 0.12 + i * 0.027;
      rod(pipe(u, sign * 1.44), pipe(u + 0.012, sign * 1.44), 0.0008, m.seam, 0.0008, 5);
    }
    tube([[-0.746, 0.772, sign * 0.113], [-0.852, 0.795, sign * 0.128], [-0.929, 0.827, sign * 0.088], [-0.944, 0.830, 0]], 0.008, m.chrome, 24, 8);
    bolt(-0.762, 0.775, sign * 0.116, sign, 0.007, m.chrome);
    round([0.05, 0.042, 0.044], [-0.911, 0.726, sign * 0.171], m.black, 0.012);
    ellipsoid([0.020, 0.018, 0.009], [-0.919, 0.725, sign * 0.195], m.amber);
    rod([-0.888, 0.73, sign * 0.111], [-0.909, 0.73, sign * 0.16], 0.006, m.chrome, 0.007);
  }
  round([0.066, 0.063, 0.154], [-0.956, 0.748, 0], m.chrome, 0.018, -0.18);
  round([0.025, 0.046, 0.137], [-0.988, 0.75, 0], m.tail, 0.008, -0.18);
  for (let i = -5; i <= 5; i++) {
    rod([-1.001, 0.733, i * 0.010], [-0.995, 0.768, i * 0.010], 0.00165, m.tail, 0.00165, 5);
  }
  round([0.014, 0.075, 0.119], [-0.984, 0.673, 0], m.black, 0.005, -0.30);
  round([0.007, 0.024, 0.078], [-0.996, 0.696, 0], m.tail, 0.003, -0.30);
}

function frame(parts, m, rearX, rearY, frontX, frontY) {
  const { rod, tube, bolt, round, revolve } = parts;
  const pivot = [-0.359, 0.439];
  rod([0.279, 0.868, 0], [0.346, 0.957, 0], 0.04, m.black, 0.035);
  for (const sign of [-1, 1]) {
    const z = sign * 0.108;
    tube([[0.294, 0.891, 0.01 * sign], [0.338, 0.751, z * 0.65], [0.339, 0.557, z], [0.277, 0.335, z], [0.188, 0.239, z], [-0.177, 0.231, z], [-0.318, 0.272, z], [pivot[0], pivot[1], z]], 0.0158, m.black, 46, 9);
    tube([[0.292, 0.895, 0.01 * sign], [0.145, 0.789, z], [-0.161, 0.764, z], [-0.504, 0.769, z], [-0.761, 0.768, z], [-0.873, 0.751, z * 0.82]], 0.0152, m.black, 32, 9);
    rod([pivot[0], pivot[1], z], [-0.499, 0.768, z], 0.018, m.black);
    rod([pivot[0], pivot[1], z], [rearX + 0.018, rearY, sign * 0.092], 0.024, m.black, 0.018);
    round([0.073, 0.062, 0.018], [rearX + 0.017, rearY, sign * 0.099], m.steel, 0.009, 0.20);
    bolt(pivot[0], pivot[1], z + sign * 0.018, sign, 0.013, m.chrome);

    const low = [rearX + 0.079, rearY + 0.019, sign * 0.145];
    const high = [-0.574, 0.753, sign * 0.139];
    const at = (t, dx = 0, dz = 0) => low.map((coord, i) => coord + (high[i] - coord) * t + [dx, 0, dz][i]);
    rod(low, at(0.41), 0.018, m.brushed, 0.018);
    rod(at(0.26), high, 0.0088, m.chrome);
    rod(at(0.70), at(0.90), 0.024, m.black, 0.023);
    rod(at(0.18), at(0.23), 0.027, m.chrome);
    rod(at(0.77), at(0.81), 0.027, m.chrome);
    const coil = Array.from({ length: 111 }, (_, i) => {
      const t = i / 110;
      return at(0.22 + 0.57 * t, 0.024 * Math.cos(TAU * 9 * t), 0.024 * Math.sin(TAU * 9 * t));
    });
    tube(coil, 0.0036, m.chrome, 108, 7);
    bolt(high[0], high[1], high[2] + sign * 0.014, sign, 0.010, m.brushed);
    bolt(low[0], low[1], low[2] + sign * 0.013, sign, 0.010, m.brushed);
    rod([-0.307, 0.354, z], [-0.307, 0.35, sign * 0.196], 0.008, m.chrome);
    rod([-0.307, 0.35, sign * 0.167], [-0.307, 0.35, sign * 0.237], 0.013, m.insert);
    for (let i = 0; i < 6; i++) {
      const pegZ = sign * (0.170 + i * 0.010);
      rod([-0.307, 0.350, pegZ], [-0.307, 0.350, pegZ + sign * 0.003], 0.0143, m.tread, 0.0143, 8);
    }

    const top = [0.351, 0.962, sign * 0.085];
    const foot = [frontX, frontY, sign * 0.094];
    const fork = t => foot.map((coord, i) => coord + (top[i] - coord) * t);
    rod(foot, fork(0.45), 0.025, m.brushed, 0.024);
    rod(fork(0.435), top, 0.016, m.chrome);
    rod(fork(0.652), fork(0.908), 0.025, m.insert, 0.023);
    for (let i = 0; i < 10; i++) {
      const t = 0.643 + i * 0.029;
      rod(fork(t), fork(t + 0.010), 0.028, m.rubber, 0.023, 14);
    }
    rod(fork(0.426), fork(0.457), 0.027, m.black);
    rod(fork(0.942), fork(0.981), 0.023, m.chrome);
    rod(foot, [frontX + 0.139, frontY + 0.323, sign * 0.056], 0.0053, m.brushed);
    rod(foot, [frontX - 0.197, frontY + 0.303, sign * 0.056], 0.0049, m.brushed);
    tube([[0.535, 0.716, sign * 0.094], [0.511, 0.783, sign * 0.117], [0.460, 0.854, sign * 0.129], [0.396, 0.882, sign * 0.117]], 0.0045, m.black, 16, 7);
  }
  rod([0.362, 0.939, -0.095], [0.362, 0.939, 0.095], 0.022, m.brushed);
  rod([0.425, 0.837, -0.101], [0.425, 0.837, 0.101], 0.024, m.black);
  for (const sign of [-1, 1]) {
    rod([-0.896, 0.747, sign * 0.080], [-0.969, 0.600, sign * 0.063], 0.006, m.black, 0.005);
    bolt(-0.931, 0.680, sign * 0.069, sign, 0.005, m.brushed);
  }
  rod([-0.396, 0.242, 0.088], [-0.419, 0.011, 0.272], 0.007, m.steel, 0.008);
  round([0.049, 0.010, 0.028], [-0.420, 0.005, 0.272], m.black, 0.004);
  revolve([[0.014, -0.006], [0.078, -0.005], [0.083, 0], [0.076, 0.005], [0.015, 0.005]], [rearX, rearY, -0.083], m.steel, 44);
  tube([
    [rearX, rearY + 0.082, -0.088], [rearX + 0.22, rearY + 0.095, -0.088], [-0.26, 0.432, -0.110],
    [-0.205, 0.404, -0.113], [-0.260, 0.358, -0.110], [rearX + 0.23, 0.297, -0.088],
    [rearX, rearY - 0.081, -0.088], [rearX - 0.077, rearY - 0.025, -0.088],
    [rearX - 0.063, rearY + 0.062, -0.088],
  ], 0.0075, m.steel, 43, 8, true);
  round([0.329, 0.026, 0.040], [-0.507, 0.427, -0.102], m.black, 0.009, 0.144);
}

function powertrain(parts, m) {
  const { rod, round, tube, ellipsoid, bolt, revolve } = parts;
  // Parallel twin with separate barrels, fin edges, rocker covers and paired
  // exhaust ports. The transverse crankcase ties both cylinders to the frame.
  round([0.388, 0.172, 0.304], [-0.046, 0.381, 0], m.cast, 0.057, 0.10);
  round([0.238, 0.106, 0.260], [0.024, 0.280, 0], m.steel, 0.041, -0.06);
  round([0.263, 0.074, 0.271], [0.003, 0.284, 0], m.cast, 0.028);
  for (const sign of [-1, 1]) {
    const centerZ = sign * 0.080;
    round([0.169, 0.208, 0.143], [0.037, 0.567, centerZ], m.steel, 0.032, -0.18);
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const y = 0.477 + 0.016 * i;
      const x = 0.027 + 0.028 * t;
      const size = [0.174 + 0.065 * t, 0.0065, 0.145 + 0.015 * t];
      round(size, [x, y, centerZ], i % 3 === 0 ? m.brushed : m.cast, 0.0031, -0.180);
    }
    round([0.240, 0.071, 0.169], [0.057, 0.667, centerZ], m.cast, 0.022, -0.164);
    round([0.231, 0.022, 0.164], [0.062, 0.700, centerZ], m.brushed, 0.009, -0.164);
    round([0.154, 0.023, 0.130], [0.063, 0.716, centerZ], m.chrome, 0.010, -0.16);
    for (const x of [-0.002, 0.095]) {
      rod([x, 0.720, centerZ], [x, 0.733, centerZ], 0.009, m.brushed, 0.0075, 6);
    }
    rod([0.110, 0.663, sign * 0.152], [0.139, 0.683, sign * 0.170], 0.009, m.cream, 0.010, 10);
    rod([0.137, 0.681, sign * 0.171], [0.156, 0.694, sign * 0.181], 0.010, m.insert);
    tube([[0.156, 0.692, sign * 0.181], [0.179, 0.717, sign * 0.174], [0.156, 0.749, sign * 0.121], [0.106, 0.754, sign * 0.057]], 0.0037, m.black, 19, 7);
    rod([0.168, 0.644, centerZ], [0.185, 0.644, centerZ], 0.033, m.cast);
    rod([0.183, 0.644, centerZ], [0.195, 0.643, centerZ], 0.029, m.chrome);
    const out = sign * 0.161;
    tube([
      [0.186, 0.643, centerZ], [0.266, 0.624, centerZ + sign * 0.013],
      [0.316, 0.571, out], [0.329, 0.469, out + sign * 0.024],
      [0.303, 0.350, out + sign * 0.037], [0.237, 0.253, out + sign * 0.046],
      [0.138, 0.225, out + sign * 0.053], [-0.063, 0.225, out + sign * 0.060],
      [-0.275, 0.229, out + sign * 0.061],
    ], 0.0185, m.chrome, 52, 16);
    const exhaustZ = out + sign * 0.061;
    const endX = sign > 0 ? -0.909 : -0.878;
    rod([-0.247, 0.230, exhaustZ], [-0.329, 0.234, exhaustZ], 0.021, m.chrome, 0.035, 22);
    rod([-0.329, 0.234, exhaustZ], [endX, 0.254, exhaustZ], 0.035, m.chrome, 0.030, 24);
    rod([endX - 0.001, 0.254, exhaustZ], [endX - 0.016, 0.255, exhaustZ], 0.027, m.brushed, 0.024, 22);
    rod([endX - 0.0162, 0.255, exhaustZ], [endX - 0.017, 0.255, exhaustZ], 0.018, m.insert, 0.018, 22);
    rod([-0.421, 0.235, exhaustZ], [-0.451, 0.236, exhaustZ], 0.036, m.brushed, 0.036, 22);
    rod([-0.48, 0.271, exhaustZ], [-0.428, 0.394, sign * 0.122], 0.0068, m.steel);

    const coverZ = sign * 0.166;
    ellipsoid([0.123, 0.073, 0.025], [-0.103, 0.379, coverZ], m.brushed, 0.104);
    ellipsoid([0.063, 0.064, 0.029], [-0.010, 0.390, coverZ + sign * 0.015], m.chrome);
    rod([-0.011, 0.390, coverZ + sign * 0.039], [-0.011, 0.390, coverZ + sign * 0.047], 0.035, m.cast, 0.032, 28);
    rod([-0.011, 0.390, coverZ + sign * 0.047], [-0.011, 0.390, coverZ + sign * 0.051], 0.017, m.gold, 0.015, 20);
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + 0.26;
      bolt(-0.01 + 0.055 * Math.cos(a), 0.390 + 0.056 * Math.sin(a), coverZ + sign * 0.027, sign, 0.005, m.chrome);
    }
    bolt(-0.198, 0.383, coverZ + sign * 0.018, sign, 0.006, m.chrome);
    bolt(-0.166, 0.425, coverZ + sign * 0.018, sign, 0.0055, m.chrome);

    rod([-0.073, 0.595, centerZ], [-0.174, 0.600, centerZ], 0.027, m.cast, 0.034);
    rod([-0.161, 0.600, centerZ], [-0.209, 0.603, centerZ], 0.034, m.chrome, 0.034);
    rod([-0.207, 0.603, centerZ], [-0.264, 0.611, centerZ], 0.035, m.insert, 0.043);
    for (let i = 0; i < 8; i++) {
      const x = -0.213 - 0.0055 * i;
      rod([x, 0.606, centerZ], [x - 0.002, 0.606, centerZ], 0.039 + 0.0005 * i, m.steel, 0.039 + 0.0005 * i, 12);
    }
    rod([-0.171, 0.617, centerZ], [-0.171, 0.657, centerZ], 0.017, m.brushed, 0.014);
    tube([[-0.169, 0.657, centerZ], [-0.156, 0.697, centerZ], [-0.178, 0.729, centerZ], [-0.202, 0.741, sign * 0.042]], 0.0039, m.insert, 16, 7);
    rod([-0.22, 0.710, sign * 0.082], [-0.22, 0.745, sign * 0.082], 0.009, m.gold);
  }
  tube([[-0.292, 0.327, 0.198], [-0.241, 0.304, 0.212], [-0.165, 0.301, 0.224], [-0.130, 0.315, 0.239]], 0.0068, m.chrome, 18, 8);
  rod([-0.132, 0.314, 0.229], [-0.132, 0.314, 0.258], 0.0097, m.insert);
  revolve([[0, 0.151], [0.027, 0.151], [0.029, 0.155], [0.025, 0.158], [0, 0.158]], [0.098, 0.351, 0], m.cast, 24);
}

function cockpit(parts, m) {
  const { rod, round, ellipsoid, tube, bolt } = parts;
  const lampY = 0.938;
  ellipsoid([0.078, 0.105, 0.102], [0.447, lampY, 0], m.black);
  for (const sign of [-1, 1]) {
    rod([0.393, 0.908, sign * 0.076], [0.453, 0.921, sign * 0.098], 0.012, m.black);
    bolt(0.455, 0.927, sign * 0.100, sign, 0.010, m.chrome);
  }
  rod([0.460, lampY, 0], [0.502, lampY, 0], 0.100, m.brushed, 0.108, 48);
  rod([0.501, lampY, 0], [0.520, lampY, 0], 0.108, m.chrome, 0.104, 48);
  rod([0.519, lampY, 0], [0.522, lampY, 0], 0.098, m.steel, 0.098, 48);
  const lightAt = (y, z) => [0.521 + 0.016 * Math.sqrt(Math.max(0, 1 - (y / 0.094) ** 2 - (z / 0.094) ** 2)), lampY + y, z];
  ellipsoid([0.016, 0.094, 0.094], [0.521, lampY, 0], m.lamp);
  for (let i = -8; i <= 8; i++) {
    const z = i * 0.0097;
    const span = 0.092 * Math.sqrt(1 - (z / 0.093) ** 2);
    const rib = Array.from({ length: 7 }, (_, j) => lightAt(span * (j / 3 - 1), z));
    tube(rib.map(([x, y, z]) => [x + 0.0007, y, z]), 0.0010, m.lamp, 8, 5);
  }
  rod(lightAt(0, -0.088), lightAt(0, 0.088), 0.0015, m.brushed, 0.0015, 6);
  const bar = sign => [
    [0.341, 0.991, 0], [0.320, 1.003, sign * 0.068], [0.297, 1.033, sign * 0.139],
    [0.262, 1.065, sign * 0.230], [0.232, 1.065, sign * 0.278], [0.192, 1.062, sign * 0.375],
  ];
  for (const sign of [-1, 1]) {
    tube(bar(sign), 0.0115, m.chrome, 34, 11);
    rod([0.336, 0.953, sign * 0.045], [0.334, 0.994, sign * 0.045], 0.017, m.brushed);
    round([0.026, 0.022, 0.037], [0.335, 0.989, sign * 0.048], m.chrome, 0.006, -0.37);
    rod([0.229, 1.065, sign * 0.283], [0.191, 1.061, sign * 0.379], 0.017, m.insert, 0.015, 12);
    rod([0.242, 1.065, sign * 0.273], [0.228, 1.065, sign * 0.287], 0.020, m.black);
    rod([0.194, 1.061, sign * 0.374], [0.191, 1.061, sign * 0.383], 0.016, m.chrome);
    for (let i = 0; i < 11; i++) {
      const t = i / 11;
      const x = 0.228 - 0.033 * t;
      const z = sign * (0.289 + 0.083 * t);
      rod([x, 1.065 - 0.003 * t, z], [x - 0.0015, 1.065 - 0.003 * t, z + sign * 0.0035], 0.0167 - 0.0015 * t, m.tread, 0.0167 - 0.0015 * t, 10);
    }
    tube([[0.243, 1.061, sign * 0.278], [0.299, 1.058, sign * 0.286], [0.307, 1.052, sign * 0.333], [0.285, 1.051, sign * 0.372]], 0.0041, m.chrome, 22, 8);
    tube([[0.249, 1.071, sign * 0.264], [0.257, 1.114, sign * 0.285], [0.273, 1.166, sign * 0.327]], 0.0039, m.chrome, 18, 8);
    ellipsoid([0.012, 0.037, 0.043], [0.273, 1.168, sign * 0.335], m.chrome, 0.07);
    ellipsoid([0.0035, 0.032, 0.037], [0.263, 1.168, sign * 0.335], m.brushed, 0.07);
    tube([[0.253, 1.057, sign * 0.269], [0.346, 1.035, sign * 0.195], [0.426, 0.993, sign * 0.103], [0.370, 0.871, sign * 0.044], [0.259, 0.760, sign * 0.068]], 0.0032, m.black, 31, 8);
    rod([0.417, 0.859, sign * 0.057], [0.422, 0.857, sign * 0.135], 0.0060, m.chrome);
    ellipsoid([0.027, 0.022, 0.024], [0.437, 0.857, sign * 0.143], m.black);
    rod([0.451, 0.858, sign * 0.143], [0.461, 0.858, sign * 0.143], 0.019, m.chrome, 0.017, 20);
    ellipsoid([0.009, 0.0155, 0.0155], [0.461, 0.858, sign * 0.143], m.amber);

    const dial = [0.379, 0.999, sign * 0.042];
    const face = [dial[0] - 0.010, dial[1] + 0.055, dial[2]];
    const dialPoint = (r, a) => [face[0] + r * Math.cos(a), face[1] + 0.0025 + 0.182 * r * Math.cos(a), face[2] + r * Math.sin(a)];
    rod(dial, face, 0.030, m.black, 0.034, 26);
    rod([face[0] + 0.0014, face[1] - 0.008, face[2]], face, 0.035, m.chrome, 0.035, 28);
    rod(face, [face[0] - 0.00034, face[1] + 0.0019, face[2]], 0.030, m.insert, 0.030, 28);
    for (let i = 0; i < 12; i++) {
      const a = 2.38 + i * 0.376;
      rod(dialPoint(i % 3 ? 0.022 : 0.019, a), dialPoint(0.0265, a), 0.00075, m.cream, 0.00075, 5);
    }
    rod(dialPoint(0, 0), dialPoint(0.021, sign * 2.24), 0.00115, m.amber, 0.00045, 5);
  }
}

function serialMarks(parts,m,authentic,damaged){
  const {round,tube,ellipsoid,bolt}=parts;
  for(const sign of [1,-1]){
    // The frame rail below the tank and the left engine case carry a matching punch.
    for(const [x,y,z] of [[-.201,.766,.128],[-.129,.383,.193]]){
      round([.075,.04,.015],[x,y,z*sign],authentic?m.brushed:m.steel,.004);
      for (const i of [-1,1]) bolt(x+i*.029,y,z*sign+.007*sign,sign,.003,m.chrome);
      const mark=(coords,r,mat)=>tube(coords.map(([u,v])=>[x+u,y+v,sign*(z+.008)]),r,mat,12,6);
      if(authentic) {
        for(const ox of [-.009,.008]) {
          mark([[ox-.006,-.009],[ox-.006,0],[ox+.004,.012],[ox+.003,.003],[ox+.007,-.006],[ox,-.011],[ox-.006,-.009]],.002,m.black);
        }
      }else{
        for(const k of [-1,0,1]){
          const offset=.011*k;
          mark([[-.019,offset-.002],[.008,offset+.002],[.021,offset]],.0028,m.brushed);
          mark([[-.006+offset,.011],[.004+offset,.008+k*.004],[-.003+offset,-.012]],.0021,m.insert);
        }
      }
    }
    if(damaged){
      ellipsoid([.061,.021,.014],[-.109,.328,sign*.181],m.oil,.14);
      for(const [idx,x] of [-.137,-.119,-.092].entries()){
        const y=[.266,.24,.293][idx];
        tube([[x,.334,sign*.19],[x+.005,.315,sign*.181],[x+.001,.301,sign*.155],[x-.005,y,sign*.137]],.0048+idx*.001,m.oil,16,6);
        ellipsoid([.007,.012,.006],[x-.005,y,sign*.137],m.oil);
      }
    }
  }
}
let palette;
export function createMotorcycle(grade=3) {
  if (!Number.isInteger(grade)||grade<0||grade>3) throw new RangeError('Unknown motorcycle grade');
  const parts = assembly();
  const m = palette ??= materials();
  const rear = { x: -0.734, r: 0.326 };
  const front = { x: 0.738, r: 0.342 };
  wheel(parts, m, rear.x, rear.r, 0.127, false);
  wheel(parts, m, front.x, front.r, 0.108, true);
  brake(parts, m, front.x, front.r);
  fender(parts, m, rear.x, rear.r, rear.r, 0.071, -1.18, 0.88, m.darkRed);
  fender(parts, m, front.x, front.r, front.r, 0.062, -0.72, 0.92, m.red);
  frame(parts, m, rear.x, rear.r, front.x, front.r);
  powertrain(parts, m);
  bodywork(parts, m, grade%2===0);
  serialMarks(parts,m,grade>=2,grade%2===0);
  cockpit(parts, m);

  const motorcycle = parts.finish();
  motorcycle.name = '赤焰 750';
  return motorcycle;
}
