import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const { sin, cos, PI } = Math;
const TWO_PI = PI * 2;
const up = new THREE.Vector3(0, 1, 0);
const direction = new THREE.Vector3();
const lerp = THREE.MathUtils.lerp;
const ease = (n) => THREE.MathUtils.smoothstep(n, 0, 1);
const span = (n, a, b) => ease((n - a) / (b - a));
const v3 = ([x, y, z]) => new THREE.Vector3(x, y, z);

const sphere = new THREE.SphereGeometry(1, 20, 14);
const fabricCache = new Map();
const configs = {
  boss: {
    skin: 0xd39364, skinShadow: 0xac6548, lip: 0x984b36, hair: 0x2d211d, hairLight: 0x695045,
    coat: 0xb45a42, lapel: 0x312f30, edging: 0xd49650, shirt: 0xd7ab60, pants: 0x332725,
    iris: 0x5b3826, brass: 0xd8a65a, shoulder: 0.295, waist: 0.248, neck: 0.091, headY: 1.589,
    faceWidth: 0.169, faceLength: 1.00, faceDepth: 1.09,
  },
  host: {
    skin: 0xc88659, skinShadow: 0x995638, lip: 0x81392e, hair: 0x604d40, hairLight: 0xa69274,
    coat: 0x7c6250, lapel: 0x614a39, edging: 0x9f8469, shirt: 0xc1a483, pants: 0x4c4035,
    iris: 0x66745c, brass: 0xaa7a4a, shoulder: 0.257, waist: 0.213, neck: 0.076, headY: 1.565,
    faceWidth: 0.142, faceLength: 1.11, faceDepth: 1.05,
  },
  expert: {
    skin: 0xe4af89, skinShadow: 0xba785c, lip: 0x9a4b46, hair: 0x25202b, hairLight: 0x674a47,
    coat: 0x31756e, lapel: 0x2a635e, edging: 0x549186, shirt: 0xe5d7b1, pants: 0x253b38,
    iris: 0x36766d, brass: 0xc69c54, shoulder: 0.222, waist: 0.162, neck: 0.054, headY: 1.567,
    faceWidth: 0.134, faceLength: 0.97, faceDepth: 0.98,
  },
};

function finish(color, roughness = 0.7, metalness = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function canvasTexture(width, height, draw) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function noise(index) {
  const n = sin(index * 12.9898 + 91.743) * 43758.5453;
  return n - Math.floor(n);
}

function fabric(role) {
  if (fabricCache.has(role)) return fabricCache.get(role);
  const map = canvasTexture(512, 512, (ctx, w, h) => {
    const boss = role === 'boss';
    ctx.fillStyle = boss ? '#a34833' : role === 'expert' ? '#40867d' : '#806550';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1440; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(26,18,16,.11)' : 'rgba(255,227,188,.14)';
      ctx.fillRect(noise(i * 7) * w, noise(i * 7 + 1) * h, 1 + noise(i * 7 + 3) * 8, 1);
    }
    if (!boss) {
      ctx.strokeStyle = 'rgba(255,236,210,.045)';
      for (let i = -w; i < w; i += 5) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + w, h);
        ctx.stroke();
      }
      return;
    }
    const gold = '#d39c52';
    const green = '#427464';
    for (let row = -1; row < 6; row++) {
      for (let col = -1; col < 8; col++) {
        ctx.save();
        ctx.translate(col * 76 + (row % 2) * 38, row * 102);
        ctx.rotate((col % 2 ? -1 : 1) * 0.25);
        ctx.strokeStyle = gold;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(-26, 43);
        ctx.bezierCurveTo(-30, 7, 7, 8, 18, -37);
        ctx.bezierCurveTo(24, -47, 35, -36, 24, -28);
        ctx.stroke();
        for (let leaf = 0; leaf < 4; leaf++) {
          ctx.save();
          ctx.translate(-19 + leaf * 9, 31 - leaf * 14);
          ctx.rotate(leaf % 2 ? -0.86 : 0.94);
          ctx.fillStyle = green;
          ctx.beginPath();
          ctx.moveTo(0, 5);
          ctx.quadraticCurveTo(-12, -5, 2, -17);
          ctx.quadraticCurveTo(8, -5, 0, 5);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.translate(11, 3);
        for (let petal = 0; petal < 5; petal++) {
          ctx.rotate(TWO_PI / 5);
          ctx.fillStyle = petal % 2 ? '#bd6550' : '#bb7550';
          ctx.beginPath();
          ctx.ellipse(0, -10, 5, 8, 0, 0, TWO_PI);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#eac173';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
      }
    }
  });
  const cfg = configs[role];
  const mat = finish(map ? 0xffffff : cfg.coat, 0.82, 0, { map });
  fabricCache.set(role, mat);
  return mat;
}

function mesh(group, geometry, material, position = [0, 0, 0]) {
  const object = new THREE.Mesh(geometry, material);
  object.position.fromArray(position);
  object.castShadow = true;
  object.receiveShadow = true;
  group.add(object);
  return object;
}

function ball(group, material, position, scale, rotation = 0) {
  const object = mesh(group, sphere, material, position);
  object.scale.fromArray(scale);
  object.rotation.z = rotation;
  return object;
}

function cylinder(group, material, position, top, bottom, height, axis = 'y') {
  const object = mesh(group, new THREE.CylinderGeometry(top, bottom, height, 26), material, position);
  if (axis === 'z') object.rotation.x = PI / 2;
  if (axis === 'x') object.rotation.z = PI / 2;
  return object;
}

function curve(group, material, points, radius, count = 16) {
  const path = new THREE.CatmullRomCurve3(points.map(v3));
  return mesh(group, new THREE.TubeGeometry(path, count, radius, 8, false), material);
}

function ringAt(rings, row, fraction) {
  const first = rings[row];
  const second = rings[row + 1];
  const step = second[0] - first[0];
  const previous = rings[row - 1];
  const next = rings[row + 2];
  const t2 = fraction * fraction;
  const t3 = t2 * fraction;
  const tangent = (a, b) => a * b <= 0 ? 0 : 2 * a * b / (a + b);
  const result = [lerp(first[0], second[0], fraction)];
  for (let i = 1; i <= 4; i++) {
    const from = first[i] ?? 0;
    const to = second[i] ?? 0;
    const slope = (to - from) / step;
    const incoming = previous ? (from - (previous[i] ?? 0)) / (first[0] - previous[0]) : slope;
    const outgoing = next ? ((next[i] ?? 0) - to) / (next[0] - second[0]) : slope;
    result.push(
      (2 * t3 - 3 * t2 + 1) * from
      + (t3 - 2 * t2 + fraction) * tangent(incoming, slope) * step
      + (-2 * t3 + 3 * t2) * to
      + (t3 - t2) * tangent(slope, outgoing) * step,
    );
  }
  return result;
}

// Rings have height, half-width, half-depth, center Z, and optional center X.
function loft(group, material, rings, power = 1, sides = 26, smoothness = 2) {
  const vertices = [];
  const uv = [];
  const triangles = [];
  const height = rings.at(-1)[0] - rings[0][0];
  const rounded = rings.flatMap((ring, row) => row === rings.length - 1
    ? [ring]
    : Array.from({ length: smoothness }, (_, fraction) => ringAt(rings, row, fraction / smoothness)));
  rounded.forEach(([y, width, depth, centerZ = 0, centerX = 0], row) => {
    for (let side = 0; side <= sides; side++) {
      const u = side / sides;
      const phi = PI - TWO_PI * u;
      const sine = sin(phi);
      const cosine = cos(phi);
      vertices.push(
        centerX + width * Math.sign(sine) * Math.abs(sine) ** power,
        y,
        centerZ + depth * Math.sign(cosine) * Math.abs(cosine) ** power,
      );
      uv.push(u, (y - rings[0][0]) / height);
      if (row > 0 && side > 0) {
        const a = (row - 1) * (sides + 1) + side - 1;
        const b = row * (sides + 1) + side - 1;
        triangles.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  });
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shape.setIndex(triangles);
  shape.computeVertexNormals();
  return mesh(group, shape, material);
}

function collarPanel(group, mat, edge, points, surface) {
  const contour = points.map(([x, y]) => new THREE.Vector2(x, y));
  const faces = THREE.ShapeUtils.triangulateShape(contour, []);
  const positions = [];
  const uv = [];
  const normals = [];
  const divisions = 7;
  const add = (a, b, c, u, v) => {
    const x = a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v;
    const y = a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v;
    const z = a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v;
    const depth = surface(x, y, z);
    positions.push(x, y, depth);
    const determinant = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    const baseX = ((b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1])) / determinant;
    const baseY = ((b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])) / determinant;
    const sample = 0.001;
    const nx = surface(x - sample, y, z - sample * baseX) - surface(x + sample, y, z + sample * baseX);
    const ny = surface(x, y - sample, z - sample * baseY) - surface(x, y + sample, z + sample * baseY);
    const norm = Math.hypot(nx, ny, 2 * sample);
    normals.push(nx / norm, ny / norm, 2 * sample / norm);
    uv.push(x + 0.5, y);
  };
  for (const face of faces) {
    const [a, b, c] = face.map((index) => points[index]);
    for (let j = 0; j < divisions; j++) {
      for (let i = 0; i < divisions - j; i++) {
        add(a, b, c, i / divisions, j / divisions);
        add(a, b, c, (i + 1) / divisions, j / divisions);
        add(a, b, c, i / divisions, (j + 1) / divisions);
        if (i + j + 1 < divisions) {
          add(a, b, c, (i + 1) / divisions, j / divisions);
          add(a, b, c, (i + 1) / divisions, (j + 1) / divisions);
          add(a, b, c, i / divisions, (j + 1) / divisions);
        }
      }
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  const panel = mesh(group, shape, mat);
  panel.castShadow = false;
  panel.receiveShadow = false;
  if (edge) {
    const seam = points.flatMap((point, index) => {
      const next = points[(index + 1) % points.length];
      return Array.from({ length: 8 }, (_, subdivision) => {
        const t = subdivision / 8;
        const [x, y, z] = point.map((value, dimension) => lerp(value, next[dimension], t));
        return [x, y, surface(x, y, z) + 0.0014];
      });
    });
    curve(group, edge, [...seam, seam[0]], 0.0022, seam.length * 2);
  }
}

function taperedLock(group, material, controls, radius, height = 0.68) {
  const path = new THREE.CatmullRomCurve3(controls.map(v3));
  const length = 16;
  const sides = 10;
  const frames = path.computeFrenetFrames(length, false);
  const vertices = [];
  const uv = [];
  const indices = [];
  for (let i = 0; i <= length; i++) {
    const t = i / length;
    const point = path.getPointAt(t);
    const taper = 0.07 + 0.93 * sin(PI * t) ** 0.65;
    for (let j = 0; j <= sides; j++) {
      const phi = TWO_PI * j / sides;
      const vertex = point.clone()
        .addScaledVector(frames.normals[i], cos(phi) * taper * radius)
        .addScaledVector(frames.binormals[i], sin(phi) * taper * radius * height);
      vertices.push(...vertex.toArray());
      uv.push(j / sides, t);
      if (i > 0 && j > 0) {
        const a = (i - 1) * (sides + 1) + j - 1;
        const b = i * (sides + 1) + j - 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return mesh(group, geometry, material);
}

function joinStatic(group) {
  group.updateMatrixWorld(true);
  const batches = new Map();
  for (const child of group.children) {
    if (!child.isMesh) continue;
    const key = child.material.uuid + ':' + child.castShadow + ':' + child.receiveShadow;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(child);
  }
  for (const objects of batches.values()) {
    if (objects.length < 2) continue;
    const parts = objects.map((object) => {
      const part = object.geometry.index ? object.geometry.clone() : mergeVertices(object.geometry);
      part.applyMatrix4(object.matrix);
      return part;
    });
    const combined = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    group.remove(...objects);
    const merged = mesh(group, combined, objects[0].material);
    merged.castShadow = objects[0].castShadow;
    merged.receiveShadow = objects[0].receiveShadow;
  }
}

function makeMaterials(role, cfg) {
  return {
    face: finish(cfg.skin, 0.64),
    blush: finish(cfg.skinShadow, 0.78),
    lip: finish(cfg.lip, 0.65),
    mouth: finish(0x391d1e),
    teeth: finish(0xebd9b8, 0.46),
    hair: finish(cfg.hair, 0.57),
    strands: finish(cfg.hairLight, 0.57),
    eye: finish(0xf5e5c6, 0.42),
    iris: finish(cfg.iris, 0.42),
    dark: finish(0x201b1b, 0.48),
    gleam: finish(0xffedd1, 0.36),
    coat: fabric(role),
    lapel: finish(cfg.lapel, 0.83, 0, { side: THREE.DoubleSide }),
    edging: finish(cfg.edging, 0.75),
    shirt: finish(cfg.shirt, 0.87, 0, { side: THREE.DoubleSide }),
    pants: finish(cfg.pants, 0.86),
    brass: finish(cfg.brass, 0.39, 0.54),
    leather: finish(role === 'expert' ? 0x392c33 : 0x392523, 0.59),
    thread: finish(0xa17e58, 0.79),
  };
}

function makeBody(group, role, cfg, mat) {
  const boss = role === 'boss';
  const host = role === 'host';
  const expert = role === 'expert';
  const { shoulder: s, waist: w } = cfg;
  const coatDepth = boss ? 0.151 : host ? 0.126 : 0.115;
  loft(group, mat.pants, [
    [0.743, w * 0.68, 0.049, -0.024], [0.776, w * 0.96, 0.076], [0.81, w * 1.04, 0.103],
    [0.90, w, 0.108], [0.96, w * 0.86, 0.09], [0.962, 0.02, 0.03],
  ], 0.82);
  for (const side of [-1, 1]) {
    loft(group, mat.pants, [
      [0.115, 0.04, 0.041, 0.02, side * w * 0.56],
      [0.17, w * 0.37, 0.073, 0.005, side * w * 0.56],
      [0.41, w * 0.42, 0.076, -0.018, side * w * 0.54],
      [0.61, w * 0.46, 0.09, -0.002, side * w * 0.55],
      [0.78, w * 0.52, 0.111, 0, side * w * 0.48],
      [0.85, w * 0.34, 0.08, 0, side * w * 0.43],
    ]);
    ball(group, mat.leather, [side * w * 0.56, 0.068, 0.069], [w * 0.48, 0.061, 0.151], side * 0.03);
    ball(group, mat.dark, [side * w * 0.56, 0.032, 0.069], [w * 0.49, 0.03, 0.153]);
    ball(group, mat.leather, [side * w * 0.56, 0.104, -0.005], [w * 0.42, 0.089, 0.086]);
    curve(group, mat.thread, [[side * w * 0.56 - 0.046, 0.099, 0.157], [side * w * 0.56, 0.113, 0.166], [side * w * 0.56 + 0.046, 0.099, 0.157]], 0.002);
  }

  const bodyRings = [
    [0.787, w * 0.81, coatDepth * 0.63, -0.009],
    [0.804, w * 1.14, coatDepth * 0.82, -0.004],
    [0.855, w * 1.17, coatDepth * 0.96, 0.002],
    [0.96, w, coatDepth, 0.007],
    [1.03, w * 0.96, coatDepth * 1.01, 0.009],
    [1.115, lerp(w, s, 0.43), coatDepth * 1.06, 0.012],
    [1.20, s * 0.94, coatDepth * 1.11, 0.012],
    [1.285, s, coatDepth * 0.96, 0.001],
    [1.338, s * 0.97, coatDepth * 0.82, -0.012],
    [1.39, s * 0.57, coatDepth * 0.69, -0.013],
    [1.411, cfg.neck * 1.10, coatDepth * 0.63, -0.013],
    [1.416, 0.025, 0.025, -0.01],
  ];
  loft(group, mat.coat, bodyRings, 0.74, 30, 3);
  loft(group, mat.face, [
    [1.326, cfg.neck * 1.25, 0.071, -0.002], [1.365, cfg.neck, 0.079, -0.008],
    [1.43, cfg.neck * 0.84, 0.071, -0.008], [1.503, cfg.neck * 0.95, 0.073, 0.004],
  ]);
  const profileAt = (x, y) => {
    const row = bodyRings.findIndex(([height]) => height >= y);
    const first = bodyRings[Math.max(0, row - 1)];
    const last = bodyRings[row < 0 ? bodyRings.length - 1 : row];
    const step = row <= 0 ? 0 : THREE.MathUtils.clamp((y - first[0]) / (last[0] - first[0]), 0, 1);
    const [, width, depth, mid] = row <= 0 ? last : ringAt(bodyRings, row - 1, step);
    const contour = Math.max(0, 1 - (Math.abs(x) / width) ** (2 / 0.74)) ** (0.74 / 2);
    return mid + depth * contour;
  };
  const bodyPanel = (material, edge, points, offset = 0.009) => collarPanel(
    group, material, edge, points, (x, y, z) => Math.max(z, profileAt(x, y) + offset),
  );
  const z = coatDepth + 0.025;
  const low = boss ? 1.015 : host ? 1.147 : 1.168;
  const shoulderOpening = expert ? 0.071 : 0.095;
  bodyPanel(mat.shirt, null, [
    [0, low, z - 0.006], [-shoulderOpening, 1.33, z - 0.021],
    [-cfg.neck * 0.88, 1.389, 0.086], [0, 1.353, 0.12],
    [cfg.neck * 0.88, 1.389, 0.086], [shoulderOpening, 1.33, z - 0.021],
  ], 0.004);
  for (const side of [-1, 1]) {
    const reach = host ? 0.101 : boss ? 0.16 : 0.133;
    const lapel = [
      [side * 0.019, low + 0.018, z + 0.004],
      [side * reach * 0.83, 1.224, z - 0.011],
      [side * reach, 1.282, z - 0.022],
      [side * reach * 0.65, 1.305, z - 0.004],
      [side * reach, 1.328, z - 0.045],
      [side * cfg.neck * 1.12, expert ? 1.412 : 1.384, 0.082],
      [side * shoulderOpening * 0.77, 1.329, z - 0.02],
    ];
    bodyPanel(mat.lapel, mat.edging, lapel, host ? 0.012 : 0.016);
    if (boss || host) {
      bodyPanel(mat.shirt, mat.edging, [
        [side * 0.028, 1.287, z - 0.002], [side * cfg.neck * 1.04, 1.37, 0.105],
        [side * cfg.neck * 0.82, 1.396, 0.069], [side * 0.021, 1.346, 0.116],
      ], 0.022);
    }
    if (expert || boss) {
      const outer = w * 0.77;
      bodyPanel(mat.lapel, mat.edging, [
        [side * (outer - 0.084), 0.932, coatDepth + 0.016],
        [side * (outer + 0.03), 0.957, coatDepth - 0.007],
        [side * (outer + 0.033), 0.925, coatDepth - 0.008],
        [side * (outer - 0.08), 0.908, coatDepth + 0.012],
      ]);
    }
    curve(group, mat.edging, [
      [side * s * 0.88, 1.343, 0.038], [side * s * 0.81, 1.334, 0.092],
      [side * s * 0.72, 1.298, coatDepth * 0.87],
    ], 0.0026);
  }
  if (expert) {
    const brooch = [0.1, 1.257, profileAt(0.1, 1.257) + 0.026];
    ball(group, mat.brass, brooch, [0.013, 0.017, 0.004], -0.34);
    ball(group, mat.edging, [brooch[0], brooch[1], brooch[2] + 0.004], [0.007, 0.010, 0.003], -0.34);
  }
  if (boss) {
    for (let i = 0; i < 13; i++) {
      const angle = (i / 12 - 0.5) * PI;
      ball(group, mat.brass, [sin(angle) * 0.076, 1.367 - cos(angle) * 0.069, z - 0.045 + cos(angle) * 0.034], [0.009, 0.006, 0.005], angle);
    }
    ball(group, mat.brass, [0, 1.289, z - 0.012], [0.017, 0.024, 0.008]);
    bodyPanel(mat.shirt, mat.edging, [
      [0.166, 1.187, 0.144], [0.173, 1.218, 0.149],
      [0.189, 1.205, 0.143], [0.20, 1.212, 0.139], [0.218, 1.179, 0.130],
    ]);
    curve(group, mat.lapel, [[0.156, 1.186, 0.157], [0.192, 1.18, 0.149], [0.222, 1.176, 0.136]], 0.007);
  }
  if (host) {
    for (const side of [-1, 1]) {
      curve(group, mat.lapel, [
        [side * 0.112, 1.125, 0.128], [side * 0.143, 1.13, 0.122], [side * 0.177, 1.14, 0.108],
      ], 0.006);
    }
  }
  const rowXs = expert ? [-0.061, 0.061] : [0.017];
  for (const x of rowXs) {
    for (let i = 0; i < 3; i++) {
      const y = (host ? 1.105 : expert ? 1.121 : 1.029) - i * 0.081;
      const depth = coatDepth + 0.018 - i * 0.005;
      const r = expert ? 0.013 : 0.012;
      cylinder(group, mat.brass, [x, y, depth], r, r, 0.009, 'z');
      ball(group, mat.lapel, [x, y, depth + 0.006], [r * 0.45, r * 0.45, 0.002]);
    }
  }
}

function makeHair(head, role, cfg, mat) {
  const expert = role === 'expert';
  if (role === 'host') {
    ball(head, mat.hair, [0, 0.065, -0.039], [0.142, 0.108, 0.113]);
    for (const side of [-1, 1]) {
      taperedLock(head, mat.strands, [
        [side * 0.129, 0.089, -0.017], [side * 0.139, 0.036, 0.024], [side * 0.122, -0.040, 0.059],
      ], 0.020);
    }
    const cap = finish(0x8e7561, 0.92);
    const capSeam = finish(0xae9173, 0.92);
    const brim = finish(0x604c3f, 0.88);
    loft(head, cap, [
      [0.088, 0.107, 0.098, 0.005], [0.098, 0.163, 0.132, 0.001],
      [0.128, 0.172, 0.141, -0.005], [0.161, 0.144, 0.121, -0.014],
      [0.187, 0.107, 0.096, -0.02], [0.199, 0.066, 0.064, -0.017],
      [0.205, 0.006, 0.008, -0.012],
    ], 0.84, 40);
    ball(head, brim, [0, 0.086, 0.116], [0.145, 0.024, 0.107]);
    ball(head, cap, [0, 0.100, 0.115], [0.141, 0.022, 0.107]);
    curve(head, capSeam, [[-0.133, 0.106, 0.137], [-0.087, 0.103, 0.197], [0, 0.101, 0.219], [0.087, 0.103, 0.197], [0.133, 0.106, 0.137]], 0.003);
    for (let i = 0; i < 6; i++) {
      const angle = i * TWO_PI / 6;
      curve(head, capSeam, [
        [0, 0.205, -0.016], [sin(angle) * 0.096, 0.186, -0.015 + cos(angle) * 0.094],
        [sin(angle) * 0.153, 0.145, -0.011 + cos(angle) * 0.13],
        [sin(angle) * 0.161, 0.117, -0.004 + cos(angle) * 0.126],
      ], 0.0024);
    }
    ball(head, capSeam, [0, 0.208, -0.016], [0.018, 0.009, 0.017]);
    return;
  }

  const width = cfg.faceWidth * (expert ? 1.125 : 1.135);
  const depth = expert ? 0.150 : 0.183;
  const height = expert ? 0.151 : 0.156;
  const vertices = [];
  const uv = [];
  const indices = [];
  const resolution = 36;
  for (let row = 0; row <= 14; row++) {
    for (let i = 0; i <= resolution; i++) {
      const p = i / resolution;
      const phi = PI - TWO_PI * p;
      const front = Math.max(0, cos(phi));
      const hairline = (expert ? 1.04 : 1.12) + (1 - front) * 0.92 + sin(phi + 0.5) * 0.11 * front;
      const theta = Math.max(0.002, row * hairline / 14);
      vertices.push(sin(phi) * sin(theta) * width, 0.031 + cos(theta) * height, cos(phi) * sin(theta) * depth - 0.012);
      uv.push(p, row / 14);
      if (row && i) {
        const a = (row - 1) * (resolution + 1) + i - 1;
        const b = row * (resolution + 1) + i - 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const cap = new THREE.BufferGeometry();
  cap.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  cap.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  cap.setIndex(indices);
  cap.computeVertexNormals();
  mesh(head, cap, mat.hair);

  if (expert) {
    ball(head, mat.hair, [0.043, 0.171, -0.103], [0.090, 0.080, 0.076], 0.31);
    ball(head, mat.hair, [0.071, 0.19, -0.102], [0.057, 0.054, 0.058], 0.51);
    for (let i = 0; i < 5; i++) {
      const horizontal = i * 0.016;
      taperedLock(head, mat.hair, [
        [-0.116 + horizontal * 0.42, 0.021 + horizontal, 0.088],
        [-0.139 + horizontal * 0.92, 0.100 + horizontal, 0.09],
        [-0.095 + horizontal, 0.17 + horizontal * 0.46, 0.059],
        [-0.030 + horizontal, 0.192, -0.015],
        [0.045 + horizontal * 0.47, 0.209, -0.096],
      ], 0.028, 0.79);
      curve(head, mat.strands, [
        [-0.123 + horizontal * 0.4, 0.060 + horizontal, 0.101],
        [-0.115 + horizontal, 0.144 + horizontal * 0.71, 0.098 - horizontal * 0.27],
        [-0.050 + horizontal, 0.192 + horizontal * 0.29, 0.030],
        [0.037 + horizontal * 0.47, 0.211, -0.065],
      ], 0.0034);
    }
    for (const side of [-1, 1]) {
      taperedLock(head, mat.hair, [
        [side * 0.041, 0.151, 0.14], [side * 0.098, 0.117, 0.126],
        [side * 0.129, 0.060, 0.104], [side * 0.141, 0.008, 0.054],
        [side * 0.118, -0.056, 0.053],
      ], side === 1 ? 0.025 : 0.013, 0.68);
      curve(head, mat.strands, [
        [side * 0.044, 0.156, 0.145], [side * 0.096, 0.129, 0.137],
        [side * 0.127, 0.082, 0.109], [side * 0.143, 0.033, 0.072],
      ], 0.003);
    }
    curve(head, mat.brass, [[-0.005, 0.180, -0.079], [0.081, 0.199, -0.05], [0.135, 0.207, -0.117]], 0.004);
  } else {
    for (let i = 0; i < 6; i++) {
      const offset = i * 0.033;
      taperedLock(head, mat.hair, [
        [-0.132 + offset * 0.51, 0.072 + offset * 0.05, 0.119],
        [-0.103 + offset * 0.81, 0.154 + sin(i / 6 * PI) * 0.029, 0.135],
        [-0.034 + offset * 0.85, 0.190 + sin(i / 6 * PI) * 0.022, 0.066],
        [0.037 + offset * 0.59, 0.174 - offset * 0.18, -0.063],
        [0.071 + offset * 0.38, 0.112 - offset * 0.25, -0.132],
      ], 0.024, 1.0);
      curve(head, mat.strands, [
        [-0.129 + offset * 0.53, 0.087 + offset * 0.11, 0.129],
        [-0.100 + offset * 0.8, 0.164 + sin(i / 6 * PI) * 0.032, 0.142],
        [-0.034 + offset * 0.86, 0.211 + sin(i / 6 * PI) * 0.021, 0.070],
        [0.048 + offset * 0.59, 0.193 - offset * 0.22, -0.057],
      ], i === 0 ? 0.005 : 0.0027);
    }
    for (const side of [-1, 1]) {
      taperedLock(head, mat.hair, [
        [side * 0.128, 0.096, 0.085], [side * 0.160, 0.036, 0.062],
        [side * 0.154, -0.039, 0.076], [side * 0.117, -0.08, 0.106],
      ], 0.026, 0.92);
      curve(head, mat.strands, [
        [side * 0.139, 0.066, 0.076], [side * 0.162, 0.024, 0.067], [side * 0.145, -0.04, 0.091],
      ], 0.0039);
    }
  }
}

function makeGlasses(head, role, y, z, spacing, mat) {
  const boss = role === 'boss';
  const rim = mat.brass;
  const lens = finish(boss ? 0x7c411e : 0xd2e2d8, 0.26, 0.07, {
    transparent: true, opacity: boss ? 0.79 : 0.12, depthWrite: false,
  });
  for (const side of [-1, 1]) {
    const x = side * (spacing + (boss ? 0.003 : 0.005));
    const rx = boss ? 0.060 : 0.052;
    const ry = boss ? 0.042 : 0.049;
    const bezel = mesh(head, new THREE.TorusGeometry(1, boss ? 0.059 : 0.049, 10, 46), rim, [x, y, z]);
    bezel.scale.set(rx, ry, 0.05);
    bezel.rotation.z = side * 0.10;
    bezel.castShadow = false;
    const glass = ball(head, lens, [x, y, z], [rx * 0.98, ry * 0.97, 0.006], side * 0.10);
    glass.castShadow = false;
    glass.receiveShadow = false;
    curve(head, rim, [
      [side * (Math.abs(x) + rx - 0.006), y + 0.015, z - 0.003],
      [side * (Math.abs(x) + rx + 0.011), y + 0.019, z - 0.02],
      [side * (boss ? 0.177 : 0.142), y + 0.011, 0.038],
      [side * (boss ? 0.172 : 0.139), y + 0.002, 0.019],
    ], 0.003);
  }
  curve(head, rim, [[-0.021, y + 0.009, z], [0, y + 0.019, z + 0.005], [0.021, y + 0.009, z]], 0.0035);
  if (boss) curve(head, rim, [[-0.032, y + 0.037, z + 0.003], [0, y + 0.040, z + 0.003], [0.032, y + 0.037, z + 0.003]], 0.003);
}

function makeFace(head, role, cfg, mat) {
  const boss = role === 'boss';
  const host = role === 'host';
  const expert = role === 'expert';
  const w = cfg.faceWidth;
  const length = cfg.faceLength;
  const depth = cfg.faceDepth;
  const base = expert ? 0.62 : host ? 0.66 : 0.79;
  loft(head, mat.face, [
    [-0.153 * length, w * 0.34, 0.036, 0.039],
    [-0.143 * length, w * base * 0.74, 0.061, 0.035],
    [-0.122 * length, w * base, 0.088 * depth, 0.025],
    [-0.089 * length, w * (expert ? 0.78 : host ? 0.84 : 0.95), 0.104 * depth, 0.016],
    [-0.049 * length, w * (expert ? 0.95 : 0.99), 0.112 * depth, 0.009],
    [-0.008 * length, w, 0.115 * depth, 0.006],
    [0.028 * length, w * 0.95, 0.114 * depth, 0.004],
    [0.066 * length, w * 0.94, 0.114 * depth, -0.001],
    [0.106 * length, w * 0.91, 0.104 * depth, -0.004],
    [0.139 * length, w * 0.69, 0.081 * depth, -0.011],
    [0.151 * length, w * 0.36, 0.044 * depth, -0.017],
    [0.153 * length, 0.008, 0.017, -0.018],
  ], boss ? 0.70 : 0.86, 36, 3);
  for (const side of [-1, 1]) {
    const ear = boss ? 0.039 : host ? 0.036 : 0.026;
    ball(head, mat.face, [side * w * 0.955, -0.018, 0.011], [ear, 0.049, 0.029], side * -0.42);
    ball(head, mat.blush, [side * w * 1.04, -0.014, 0.036], [ear * 0.47, 0.027, 0.005], side * -0.33);
    ball(head, mat.face, [side * w * 0.99, -0.029, 0.04], [ear * 0.37, 0.014, 0.005], side * -0.40);
    if (expert) {
      ball(head, mat.brass, [side * w * 1.12, -0.048, 0.045], [0.010, 0.011, 0.009]);
      ball(head, mat.brass, [side * w * 1.14, -0.065, 0.043], [0.007, 0.013, 0.007]);
    }
  }

  const nose = boss ? 1.2 : host ? 1.15 : 0.89;
  loft(head, mat.face, [
    [-0.066 * nose, 0.012, 0.01, 0.143],
    [-0.056 * nose, 0.03 * nose, 0.02, 0.151],
    [-0.042 * nose, 0.033 * nose, 0.034 * nose, 0.159 + (boss ? 0.009 : 0)],
    [-0.027 * nose, 0.025 * nose, 0.033 * nose, 0.156 + (boss ? 0.012 : 0)],
    [-0.005, 0.019 * nose, 0.021 * nose, 0.148],
    [0.027, 0.017 * nose, 0.017, 0.132],
    [0.052, 0.012 * nose, 0.012, 0.114],
  ], 0.9);
  for (const side of [-1, 1]) {
    ball(head, mat.face, [side * 0.024 * nose, -0.046 * nose, 0.150 + (boss ? 0.008 : 0)], [0.016 * nose, 0.012, 0.025 * nose]);
    ball(head, mat.blush, [side * 0.027 * nose, -0.054 * nose, 0.169 + (boss ? 0.01 : 0)], [0.009, 0.004, 0.007], side * 0.33);
  }

  const spacing = boss ? 0.072 : host ? 0.061 : 0.060;
  const eyeY = host ? 0.015 : 0.022;
  const eyeZ = boss ? 0.116 : 0.103;
  const eyes = [];
  const brows = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    head.add(eye);
    eye.position.set(side * spacing, eyeY, eyeZ);
    eye.rotation.y = side * 0.23;
    eye.rotation.z = side * (expert ? 0.14 : 0.055);
    const ey = expert ? 0.017 : host ? 0.016 : 0.015;
    const ex = expert ? 0.037 : host ? 0.036 : 0.039;
    ball(eye, mat.blush, [0, 0, 0.006], [ex * 1.06, ey * 1.10, 0.010]);
    ball(eye, mat.eye, [0, 0, 0.012], [ex, ey, 0.013]);
    const pupilX = boss ? 0.006 : expert ? -0.012 : 0;
    ball(eye, mat.iris, [pupilX, 0, 0.024], [0.013, ey * 0.93, 0.005]);
    ball(eye, mat.dark, [pupilX, 0, 0.028], [0.0064, ey * 0.55, 0.003]);
    ball(eye, mat.gleam, [pupilX - 0.004, 0.006, 0.031], [0.0031, 0.0031, 0.002]);
    curve(eye, expert ? mat.hair : mat.blush, [[-ex, -0.001, 0.012], [-ex * 0.46, ey * 0.88, 0.025], [ex * 0.37, ey, 0.025], [ex, 0.002, 0.013]], expert ? 0.0028 : 0.0034);
    eyes.push(eye);

    const brow = new THREE.Group();
    head.add(brow);
    brow.position.set(side * spacing, eyeY + 0.043, eyeZ - 0.003);
    taperedLock(brow, mat.hair, [
      [-side * 0.039, -0.009, 0.019], [-side * 0.017, 0.001, 0.024],
      [side * 0.008, 0.007, 0.023], [side * 0.033, 0.003, 0.01], [side * 0.044, -0.005, -0.001],
    ], host ? 0.013 : boss ? 0.011 : 0.006, 1);
    if (host) {
      curve(head, mat.blush, [
        [side * 0.041, -0.011, 0.119], [side * 0.067, -0.016, 0.116], [side * 0.093, -0.010, 0.100],
      ], 0.003);
    }
    brows.push(brow);
  }

  if (host) {
    loft(head, mat.hair, [
      [-0.181, 0.012, 0.021, 0.057], [-0.163, 0.051, 0.055, 0.054],
      [-0.131, 0.085, 0.068, 0.049], [-0.103, 0.105, 0.068, 0.046],
      [-0.079, 0.103, 0.055, 0.041], [-0.062, 0.081, 0.051, 0.036],
    ], 0.79);
    for (const side of [-1, 1]) {
      taperedLock(head, mat.hair, [
        [side * 0.128, 0.011, 0.054], [side * 0.139, -0.054, 0.063],
        [side * 0.111, -0.107, 0.089], [side * 0.062, -0.149, 0.103],
      ], 0.033, 0.9);
      taperedLock(head, mat.hair, [
        [side * 0.002, -0.067, 0.145], [side * 0.035, -0.065, 0.139],
        [side * 0.064, -0.077, 0.126], [side * 0.087, -0.085, 0.11],
      ], 0.013, 1);
      for (let i = 0; i < 4; i++) {
        const x = i * 0.010;
        curve(head, mat.strands, [
          [side * (0.046 + x), -0.098 - x, 0.113 - x / 4],
          [side * (0.047 + x / 2), -0.124 - x, 0.113 - x / 4],
          [side * (0.018 + x), -0.152 + x / 5, 0.106 - x / 4],
        ], 0.0016);
      }
    }
  }

  const mouth = new THREE.Group();
  head.add(mouth);
  const mouthY = host ? -0.095 : boss ? -0.098 : -0.091;
  const mouthZ = host ? 0.140 : boss ? 0.142 : 0.125;
  mouth.position.set(0, mouthY, mouthZ);
  const mw = boss ? 0.061 : host ? 0.046 : 0.041;
  const open = ball(mouth, mat.mouth, [0, 0, 0], [mw * 0.95, 0.020, 0.008]);
  const teeth = ball(mouth, mat.teeth, [0, 0.009, 0.004], [mw * 0.74, 0.006, 0.006]);
  const topLip = curve(mouth, mat.lip, [[-mw, -0.002, -0.004], [-mw * 0.48, 0.007, 0.009], [0, 0.007, 0.011], [mw * 0.45, 0.008, 0.009], [mw, 0.004, -0.004]], expert ? 0.0031 : 0.0035);
  const lowerLip = curve(mouth, mat.lip, [[-mw, -0.002, -0.006], [-mw * 0.48, -0.011, 0.005], [0, -0.013, 0.009], [mw * 0.48, -0.010, 0.005], [mw, 0.004, -0.006]], expert ? 0.0029 : 0.0036);
  if (boss) {
    curve(head, mat.blush, [[-0.065, -0.085, 0.119], [-0.071, -0.101, 0.116], [-0.064, -0.113, 0.113]], 0.0028);
    curve(head, mat.blush, [[0.064, -0.080, 0.121], [0.075, -0.090, 0.120], [0.069, -0.103, 0.119]], 0.0028);
  }

  makeHair(head, role, cfg, mat);
  if (!host) makeGlasses(head, role, eyeY + (boss ? -0.004 : 0.0), eyeZ + 0.045, spacing, mat);
  const texturedGlass = head.children.filter((object) => object.isMesh && object.material.transparent);
  if (texturedGlass.length) {
    const glassGroup = new THREE.Group();
    head.add(glassGroup);
    glassGroup.add(...texturedGlass);
  }
  joinStatic(head);
  for (const eye of eyes) joinStatic(eye);

  return (time, talk, mood) => {
    const phase = (time + (host ? 1.87 : boss ? 0.43 : 2.52)) % 4.19;
    const blink = 1 - Math.max(0, 1 - Math.abs(phase - 3.25) / 0.115) * 0.94;
    const winning = mood === 'win';
    const upset = mood === 'out';
    eyes.forEach((eye, index) => { eye.scale.y = blink * (winning ? 0.86 : upset ? 0.76 : expert ? 0.87 : 1) * (boss && index === 1 ? 0.88 : 1); });
    brows.forEach((brow, index) => {
      const side = index === 0 ? -1 : 1;
      brow.rotation.z = side * (upset ? 0.24 : host ? 0.15 + talk * 0.13 : boss ? -0.03 : -0.11);
      brow.position.y = eyeY + 0.043 + (winning ? 0.005 : 0) + (boss && index === 1 ? 0.007 : 0) + sin(time * 8.4) * talk * 0.004;
    });
    const voice = talk * (0.24 + 0.76 * Math.abs(sin(time * (host ? 16.0 : 13.0))));
    const opening = (host ? 0.23 : 0.085) + (host ? 1.10 : 0.77) * voice + (winning ? 0.21 : 0);
    open.scale.y = 0.019 * opening;
    teeth.visible = opening > 0.55;
    teeth.position.y = 0.007 + opening * 0.003;
    topLip.scale.y = 0.43 + opening * 0.37;
    lowerLip.scale.y = 0.37 + opening * 0.52;
    topLip.position.y = opening * 0.004;
    lowerLip.position.y = -opening * 0.009;
    mouth.scale.x = winning ? 1.09 : upset ? 0.79 : 1;
    mouth.rotation.z = winning || (boss && !upset) ? 0.17 : upset ? -0.11 : expert ? -0.04 : 0;
  };
}

function roundedRectangle(width, height, radius) {
  const x = -width / 2;
  const y = -height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + radius, y);
  shape.lineTo(-x - radius, y);
  shape.quadraticCurveTo(-x, y, -x, y + radius);
  shape.lineTo(-x, -y - radius);
  shape.quadraticCurveTo(-x, -y, -x - radius, -y);
  shape.lineTo(x + radius, -y);
  shape.quadraticCurveTo(x, -y, x, -y - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function boardFace(group, shape, material, width, height, position) {
  const surface = new THREE.ShapeGeometry(shape, 12);
  const positions = surface.getAttribute('position');
  const uv = surface.getAttribute('uv');
  for (let i = 0; i < positions.count; i++) {
    uv.setXY(i, positions.getX(i) / width + 0.5, positions.getY(i) / height + 0.5);
  }
  mesh(group, surface, material, position);
}

function makePaddle(hand, role, mat, tag) {
  const boss = role === 'boss';
  const group = new THREE.Group();
  hand.add(group);
  group.position.set(boss ? -0.015 : 0.016, 0.05, -0.012);
  const wood = finish(boss ? 0x966344 : 0x725340, 0.73);
  const width = boss ? 0.231 : 0.194;
  const height = boss ? 0.268 : 0.232;
  const y = height / 2 + 0.079;
  cylinder(group, wood, [0, 0.016, -0.005], 0.016, 0.019, 0.243);
  cylinder(group, mat.brass, [0, -0.099, -0.005], 0.018, 0.017, 0.014);
  const shape = roundedRectangle(width, height, 0.025);
  const slab = new THREE.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelThickness: 0.005, bevelSize: 0.004, curveSegments: 8 });
  mesh(group, slab, wood, [0, y, -0.016]);
  const map = canvasTexture(384, 448, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, boss ? '#e8bf8b' : '#e1c4a0');
    gradient.addColorStop(0.59, boss ? '#c99c65' : '#c5a680');
    gradient.addColorStop(1, boss ? '#b07e4b' : '#a9865f');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 195; i++) {
      const x = noise(i * 3) * w;
      const y = noise(i * 3 + 1) * h;
      const length = 10 + noise(i * 3 + 2) * 132;
      ctx.strokeStyle = i % 2 ? 'rgba(97,53,35,.12)' : 'rgba(255,218,163,.28)';
      ctx.lineWidth = 1 + noise(i) * 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 4, y + length / 3, x - 3, y + length / 2, x + 2, y + length);
      ctx.stroke();
    }
    ctx.strokeStyle = boss ? '#744638' : '#42766b';
    ctx.lineWidth = 7;
    ctx.strokeRect(19, 21, w - 38, h - 42);
    ctx.strokeStyle = 'rgba(255,230,187,.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 28, w - 52, h - 56);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 214px Georgia';
    ctx.fillStyle = boss ? '#522c24' : '#28574e';
    ctx.fillText(tag ?? (boss ? '88' : '07'), w / 2, h * 0.52);
  });
  boardFace(group, shape, finish(map ? 0xffffff : 0xcea477, 0.75, 0, { map }), width, height, [0, y, 0.012]);
  for (const side of [-1, 1]) ball(group, mat.brass, [side * (width / 2 - 0.015), y + height / 2 - 0.018, 0.014], [0.005, 0.005, 0.003]);
  joinStatic(group);
  return group;
}

export function handProp(hand,role,tag){
  const mat={brass:finish(0xdaa655,.33,.53)}
  return role==='host'?makeGavel(hand,mat):makePaddle(hand,role,mat,tag)
}

function makeGavel(hand, mat) {
  const group = new THREE.Group();
  hand.add(group);
  group.position.set(0, 0.046, 0.012);
  const wood = finish(0x6e3b26, 0.52);
  const highlight = finish(0xab6339, 0.52);
  loft(group, wood, [
    [-0.104, 0.007, 0.007], [-0.096, 0.019, 0.019], [-0.078, 0.020, 0.020],
    [0.001, 0.018, 0.018], [0.07, 0.014, 0.014], [0.18, 0.013, 0.013],
    [0.236, 0.018, 0.018], [0.249, 0.018, 0.018],
  ]);
  const head = new THREE.Group();
  group.add(head);
  head.position.y = 0.239;
  head.rotation.set(0.14, 0, PI / 2);
  loft(head, wood, [
    [-0.108, 0.046, 0.046], [-0.101, 0.060, 0.060], [-0.088, 0.064, 0.064],
    [-0.071, 0.058, 0.058], [-0.052, 0.044, 0.044], [0.052, 0.044, 0.044],
    [0.071, 0.058, 0.058], [0.088, 0.064, 0.064], [0.101, 0.060, 0.060],
    [0.108, 0.046, 0.046],
  ]);
  cylinder(head, mat.brass, [0, 0, 0], 0.047, 0.047, 0.075);
  for (const side of [-1, 1]) {
    cylinder(head, highlight, [0, side * 0.106, 0], 0.05, 0.05, 0.006);
    cylinder(head, wood, [0, side * 0.112, 0], 0.037, 0.037, 0.007);
    cylinder(head, highlight, [0, side * 0.075, 0], 0.059, 0.059, 0.005);
    cylinder(head, mat.brass, [0, side * 0.043, 0], 0.048, 0.048, 0.005);
  }
  joinStatic(head);
  return group;
}

function makeHand(group, role, side, grip, mat) {
  const hand = new THREE.Group();
  group.add(hand);
  const expert = role === 'expert';
  const boss = role === 'boss';
  const skin = expert ? mat.leather : mat.face;
  const size = boss ? 1.18 : expert ? 0.92 : 1.05;
  const width = grip ? 0.042 : 0.037;
  ball(hand, skin, [0, 0.035 * size, 0], [width * size, 0.047 * size, 0.024 * size]);
  for (let finger = 0; finger < 4; finger++) {
    const y = (0.025 + finger * 0.017) * size;
    if (grip) {
      ball(hand, skin, [side * 0.006, y, 0.016 * size], [0.034 * size, 0.010 * size, 0.015 * size], -side * 0.07);
      if (boss && (finger === 1 || finger === 3)) {
        ball(hand, mat.brass, [side * 0.014, y + 0.001, 0.030 * size], [0.011, 0.009, 0.004]);
        ball(hand, finger === 1 ? mat.lapel : mat.edging, [side * 0.014, y + 0.001, 0.035 * size], [0.006, 0.005, 0.002]);
      }
    } else {
      const x = (finger - 1.5) * 0.018 * size;
      ball(hand, skin, [x, (0.072 + (finger === 1 || finger === 2 ? 0.011 : 0)) * size, 0.001], [0.011 * size, 0.029 * size, 0.015 * size], -x * 3);
    }
  }
  ball(hand, skin, [-side * 0.031 * size, 0.049 * size, 0.017 * size], [0.015 * size, 0.031 * size, 0.017 * size], -side * 0.49);
  if (expert) {
    curve(hand, mat.lapel, [[-0.023, 0.034, 0.022], [0, 0.047, 0.028], [0.016, 0.054, 0.019]], 0.0018);
  }
  joinStatic(hand);
  return hand;
}

function putBetween(group, from, to) {
  direction.subVectors(to, from);
  const length = direction.length();
  group.position.copy(from);
  group.quaternion.setFromUnitVectors(up, direction.multiplyScalar(1 / length));
  group.scale.y = length;
}

function makeArm(group, role, side, cfg, mat) {
  const boss = role === 'boss';
  const host = role === 'host';
  const expert = role === 'expert';
  const grips = expert ? side === 1 : side === -1;
  const upper = new THREE.Group();
  const lower = new THREE.Group();
  group.add(upper, lower);
  const sleeve = host ? mat.shirt : mat.coat;
  const muscle = cfg.shoulder * (boss ? 0.363 : expert ? 0.32 : 0.33);
  loft(upper, sleeve, [
    [-0.16, muscle * 0.35, muscle * 0.38],
    [-0.06, muscle * 0.86, muscle * 0.92],
    [0.12, muscle, muscle * 1.01],
    [0.29, muscle * 0.95, muscle * 0.97],
    [0.55, muscle * 0.80, muscle * 0.84, 0.002],
    [0.80, muscle * 0.69, muscle * 0.72, 0.002],
    [1.00, muscle * 0.66, muscle * 0.66],
    [1.10, muscle * 0.48, muscle * 0.53],
    [1.20, muscle * 0.26, muscle * 0.31],
  ], 0.85);
  const forearm = muscle * (host ? 0.73 : 0.67);
  loft(lower, host ? mat.face : sleeve, [
    [-0.20, forearm * 0.15, forearm * 0.17],
    [-0.09, forearm * 0.71, forearm * 0.79],
    [0.12, forearm * 1.00, forearm * 0.97],
    [0.32, forearm * 0.92, forearm * 0.93],
    [0.55, forearm * 0.79, forearm * 0.81],
    [0.82, forearm * 0.60, forearm * 0.65],
    [1.017, forearm * 0.52, forearm * 0.59],
  ], 0.94);
  const wristBridge = ball(lower, host ? mat.face : mat.lapel, [0, 0.981, 0], [forearm * 0.46, 0.113, forearm * 0.51]);
  wristBridge.castShadow = false;
  const cuff = host ? 0.12 : 0.87;
  loft(lower, host ? mat.shirt : mat.lapel, [
    [cuff - 0.14, forearm * (host ? 1.03 : 0.71), forearm * (host ? 1.05 : 0.72)],
    [cuff - 0.105, forearm * (host ? 1.17 : 0.78), forearm * (host ? 1.17 : 0.81)],
    [cuff + 0.105, forearm * (host ? 1.12 : 0.72), forearm * (host ? 1.09 : 0.76)],
    [cuff + 0.14, forearm * (host ? 0.99 : 0.59), forearm * (host ? 0.99 : 0.62)],
  ], 0.84);
  const ring = mesh(lower, new THREE.TorusGeometry(forearm * (host ? 1.095 : 0.735), 0.003, 8, 26), mat.edging, [0, cuff + 0.10, 0]);
  ring.rotation.x = PI / 2;
  if (!host) {
    for (let i = 0; i < 2; i++) {
      ball(lower, mat.brass, [side * forearm * 0.24, cuff - 0.08 + i * 0.09, forearm * 0.72], [0.008, 0.019, 0.004]);
    }
  }
  joinStatic(lower);
  const hand = makeHand(group, role, side, grips, mat);
  if (grips && !host) makePaddle(hand, role, mat);
  const gavel = grips && host ? makeGavel(hand, mat) : null;

  const shoulder = new THREE.Vector3(side * cfg.shoulder * 0.9, host ? 1.292 : 1.307, 0.008);
  const elbow = new THREE.Vector3();
  const wrist = new THREE.Vector3();
  // Align the hammer face with the block at the bottom of the swing.
  const impactPose = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.836, -PI / 2, 'YXZ'));

  return (time, raise, strike, mood) => {
    const breathe = sin(time * 1.9 + side * 0.6) * 0.008;
    const upAmount = grips ? ease(raise) : 0;
    const tall = mood === 'win' ? 0.025 : mood === 'out' ? -0.017 : 0;
    if (boss) {
      if (grips) {
        elbow.set(-0.404 - upAmount * 0.077, 0.975 + upAmount * 0.128, 0.081 + upAmount * 0.026);
        wrist.set(-0.377 - upAmount * 0.145, 1.006 + upAmount * 0.391 + breathe + tall, 0.300 - upAmount * 0.083);
        hand.rotation.set(0.05 - upAmount * 0.14, -0.11, 0.13 + upAmount * 0.13);
      } else {
        elbow.set(0.398, 1.003, 0.018);
        wrist.set(0.343, 0.923 + breathe + tall, 0.181);
        hand.rotation.set(0.42, 0.15, 2.89);
      }
    } else if (expert) {
      if (grips) {
        elbow.set(0.315 + upAmount * 0.071, 0.994 + upAmount * 0.103, 0.087);
        wrist.set(0.256 + upAmount * 0.190, 1.024 + upAmount * 0.382 + breathe + tall, 0.275 - upAmount * 0.088);
        hand.rotation.set(0.09, 0.08, -0.23 - upAmount * 0.1);
      } else {
        elbow.set(-0.302, 1.027, 0.060);
        wrist.set(-0.100, 0.963 + breathe + tall, 0.188);
        hand.rotation.set(0.18, -0.24, -1.19);
      }
    } else if (grips) {
      const windup = span(strike, 0, 0.41) * (1 - span(strike, 0.43, 0.73));
      const hit = span(strike, 0.58, 0.76) * (1 - span(strike, 0.79, 1));
      elbow.set(-0.313 - windup * 0.052, 1.068 + windup * 0.19 + hit * 0.019, 0.096 + hit * 0.082);
      wrist.set(-0.211 - windup * 0.115 - hit * 0.011, 1.075 + windup * 0.418 + hit * 0.034 + breathe * (1 - hit), 0.342 - windup * 0.187 + hit * 0.032);
      hand.rotation.set(0.51 - windup * 0.76, -0.11, -0.21 + windup * 0.43);
      hand.quaternion.slerp(impactPose, hit);
      gavel.rotation.set(0, 0.11 * (1 - hit), -0.13 * (1 - hit));
    } else {
      elbow.set(0.318, 1.075, 0.051);
      wrist.set(0.222, 1.039 + breathe, 0.324);
      hand.rotation.set(1.87, -0.19, 0.27);
    }
    putBetween(upper, shoulder, elbow);
    putBetween(lower, elbow, wrist);
    hand.position.copy(wrist);
  };
}

/**
 * Builds one auction character. +Y is vertical, +Z is forward, and the root sits at shoe level.
 * pose() takes elapsed seconds and absolute auction animation controls.
 */
export function createPerson(role) {
  const cfg = configs[role];
  if (!cfg) throw new RangeError('Expected auction role boss, host, or expert');
  const mat = makeMaterials(role, cfg);
  const root = new THREE.Group();
  root.name = 'Auction ' + role;
  const body = new THREE.Group();
  const head = new THREE.Group();
  root.add(body);
  body.add(head);
  head.position.set(0, cfg.headY, 0.007);
  makeBody(body, role, cfg, mat);
  joinStatic(body);
  const express = makeFace(head, role, cfg, mat);
  const arms = [-1, 1].map((side) => makeArm(body, role, side, cfg, mat));
  const clamp = THREE.MathUtils.clamp;
  root.userData.pose = (time = 0, { raise = 0, strike = 0, talk = 0, mood = 'neutral' } = {}) => {
    const voice = clamp(talk, 0, 1);
    const lift = clamp(raise, 0, 1);
    const impact = clamp(strike, 0, 1);
    const nod = role === 'host' ? span(impact, 0.44, 0.76) * (1 - span(impact, 0.79, 1)) : 0;
    body.position.y = sin(time * 1.85) * 0.004;
    head.rotation.set(
      sin(time * 1.73) * 0.019 + sin(time * 6.95) * voice * 0.021 + nod * 0.19,
      (role === 'boss' ? 0.055 : role === 'expert' ? -0.047 : 0) + sin(time * 1.17) * 0.032,
      (role === 'boss' ? -0.035 : role === 'expert' ? 0.044 : 0) + sin(time * 1.3) * 0.019 + (mood === 'win' ? -0.044 : mood === 'out' ? 0.034 : 0),
    );
    express(time, voice, mood);
    for (const poseArm of arms) poseArm(time, lift, impact, mood);
  };
  root.userData.pose();
  return root;
}
