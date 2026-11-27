import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry,
  DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshDepthMaterial,
  MeshStandardMaterial, Object3D, PlaneGeometry, Points, PointsMaterial, Quaternion, RGBADepthPacking, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tex, rng } from './textures.js';
import { withWindows, cityGlow } from './windows.js';
import { LOT, STREET } from './dims.js';

const dummy = new Object3D();

function instanced(geo, mat, transforms, { cast = false, receive = false } = {}) {
  const mesh = new InstancedMesh(geo, mat, transforms.length);
  transforms.forEach((t, i) => {
    dummy.position.set(...t.p);
    dummy.rotation.set(0, t.ry ?? 0, 0);
    dummy.scale.set(...(t.s ?? [1, 1, 1]));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

function plane(w, d, mat, x, y, z) {
  const m = new Mesh(new PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.receiveShadow = true;
  return m;
}

/* ------------------------------------------------------------------ ground */
function buildGround(g) {
  const far = new MeshStandardMaterial({ color: '#2b2724', roughness: 0.95 });
  g.add(plane(6000, 6000, far, 0, -0.05, 0));

  const lotW = LOT.x1 - LOT.x0;
  const lotD = LOT.z1 - LOT.z0;
  const dirt = new MeshStandardMaterial({ map: tex.dirt([lotW / 8, lotD / 8]), roughness: 1, color: '#d8c6b0' });
  g.add(plane(lotW + 30, lotD + 10, dirt, 0, 0, (LOT.z0 + LOT.z1) / 2 - 2));

  // sidewalks
  const conc = new MeshStandardMaterial({ map: tex.concrete([60, 1]), roughness: 0.85 });
  const sw = 4.5;
  const zNear = STREET.z - STREET.width / 2 - sw / 2;
  const zFar = STREET.z + STREET.width / 2 + sw / 2;
  for (const z of [zNear, zFar]) {
    const s = new Mesh(new BoxGeometry(800, 0.16, sw), conc);
    s.position.set(0, 0.08, z);
    s.receiveShadow = true;
    g.add(s);
  }

  // street + markings
  const asphalt = new MeshStandardMaterial({ map: tex.asphalt([100, 2]), roughness: 0.78, metalness: 0.05 });
  g.add(plane(800, STREET.width, asphalt, 0, 0.02, STREET.z));
  const yellow = new MeshStandardMaterial({ color: '#c9a64a', roughness: 0.6 });
  for (const dz of [-0.12, 0.12]) g.add(plane(800, 0.1, yellow, 0, 0.035, STREET.z + dz));
  const white = new MeshStandardMaterial({ color: '#cfccc4', roughness: 0.6 });
  const dashes = [];
  for (let x = -400; x < 400; x += 9) {
    for (const dz of [-3.5, 3.5]) dashes.push({ p: [x, 0.035, STREET.z + dz], s: [3, 1, 1] });
  }
  const dashGeo = new PlaneGeometry(1, 0.12).rotateX(-Math.PI / 2);
  g.add(instanced(dashGeo, white, dashes, { receive: true }));

  // cross street on the far side gives the grid some depth
  g.add(plane(STREET.width, 900, asphalt, -95, 0.015, -400));
  g.add(plane(STREET.width, 900, asphalt, 110, 0.015, -400));
}

/* ------------------------------------------------------------------- fence */
function buildFence(g) {
  const mat = new MeshStandardMaterial({ color: '#ebe7df', roughness: 0.55 });
  const H = 1.7;
  const posts = [];
  const sides = [
    { a: [LOT.x0, LOT.z1], b: [LOT.x1, LOT.z1] },
    { a: [LOT.x0, LOT.z0], b: [LOT.x0, LOT.z1] },
    { a: [LOT.x1, LOT.z0], b: [LOT.x1, LOT.z1] },
  ];
  const slats = [];
  for (const { a, b } of sides) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.round(len / 2.4);
    const ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      posts.push({ p: [a[0] + (b[0] - a[0]) * t, H / 2, a[1] + (b[1] - a[1]) * t], ry });
    }
    const mx = (a[0] + b[0]) / 2;
    const mz = (a[1] + b[1]) / 2;
    for (let k = 0; k < 9; k++) {
      slats.push({ p: [mx, 0.22 + k * 0.17, mz], ry, s: [len, 1, 1] });
    }
  }
  g.add(instanced(new BoxGeometry(0.1, H, 0.1), mat, posts, { cast: true, receive: true }));
  g.add(instanced(new BoxGeometry(1, 0.11, 0.035), mat, slats, { cast: true, receive: true }));
}

/* ------------------------------------------------------------------- palms */
function palmPrototype(seed) {
  const r = rng(seed);
  const H = 1; // unit height, scaled per instance
  const bend = (r() - 0.5) * 0.08;
  const trunk = new CylinderGeometry(0.0085, 0.014, H, 7, 20, true);
  trunk.translate(0, H / 2, 0);
  const pos = trunk.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setX(i, pos.getX(i) + bend * y * y);
  }
  trunk.computeVertexNormals();
  const top = new Vector3(bend, H, 0);

  // drooping fronds, merged into one geometry
  const fronds = [];
  const n = 20;
  for (let i = 0; i < n; i++) {
    const len = 0.13 + r() * 0.04;
    const geo = new PlaneGeometry(len, 0.075, 10, 2);
    geo.translate(len / 2, 0, 0);
    geo.rotateX(-Math.PI / 2); // lay flat: length along +X, width along Z
    const p = geo.attributes.position;
    const droop = 2.5 + r() * 3.5;
    const rise = 0.35 + r() * 0.35;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k);
      const z = p.getZ(k);
      p.setY(k, x * rise - droop * x * x - Math.abs(z) * 0.35); // arc up then droop, slight V fold
    }
    geo.computeVertexNormals();
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (i / n) * Math.PI * 2 + r() * 0.3);
    const tilt = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (r() - 0.3) * 0.5);
    geo.applyQuaternion(tilt).applyQuaternion(q);
    geo.translate(top.x, top.y - 0.005, top.z);
    fronds.push(geo);
  }
  // dead-frond "skirt" beneath the crown
  const skirt = new CylinderGeometry(0.02, 0.016, 0.06, 8, 1, true);
  skirt.translate(top.x, top.y - 0.035, top.z);
  return { trunk, crown: mergeGeometries(fronds), skirt };
}

function buildPalms(g) {
  const frondAlpha = tex.frond();
  const crownMat = new MeshStandardMaterial({
    color: '#3b4a2c', roughness: 0.8, alphaMap: frondAlpha, alphaTest: 0.45, side: DoubleSide,
  });
  const crownDepth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, alphaMap: frondAlpha, alphaTest: 0.45, side: DoubleSide });
  const trunkMat = new MeshStandardMaterial({ map: tex.bark(), roughness: 0.95, color: '#a89888' });
  const skirtMat = new MeshStandardMaterial({ color: '#5b4632', roughness: 1, side: DoubleSide });

  const r = rng(99);
  const spots = [];
  // the iconic avenue: palms along both sidewalks
  for (let x = -300; x <= 300; x += 17 + r() * 6) {
    if (Math.abs(x - 6) < 9) continue; // keep the hero view open
    spots.push([x, STREET.z - STREET.width / 2 - 2.2]);
    if (Math.abs(x) > 26) spots.push([x + 8, STREET.z + STREET.width / 2 + 2.2]);
  }
  // a few inside the lot's back corners
  spots.push([-29, -20], [-24, -23], [28, -18], [31, -22], [-31, 24]);
  // the city: scattered palms along the grid
  for (let i = 0; i < 260; i++) {
    const a = r() * Math.PI * 2;
    const d = 90 + r() * 700;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (Math.abs(x) < 60 && z > -40 && z < 80) continue;
    spots.push([x, z]);
  }

  const protos = [palmPrototype(1), palmPrototype(2), palmPrototype(3)];
  const buckets = protos.map(() => []);
  spots.forEach(([x, z], i) => {
    const h = 15 + r() * 11;
    buckets[i % 3].push({ p: [x, 0, z], ry: r() * Math.PI * 2, s: [h, h, h] });
  });
  protos.forEach((p, i) => {
    const list = buckets[i];
    g.add(instanced(p.trunk, trunkMat, list, { cast: true }));
    g.add(instanced(p.skirt, skirtMat, list, { cast: true }));
    const crown = instanced(p.crown, crownMat, list, { cast: true });
    crown.customDepthMaterial = crownDepth;
    g.add(crown);
  });
}

/* ------------------------------------------------------------ streetlights */
function buildStreetLights(g) {
  const pole = new MeshStandardMaterial({ color: '#3a3a3c', roughness: 0.6, metalness: 0.4 });
  const lamp = new MeshStandardMaterial({ color: '#000', emissive: new Color('#ffbf7a'), emissiveIntensity: 6 });
  const poles = [];
  const heads = [];
  for (let x = -280; x <= 280; x += 36) {
    for (const side of [-1, 1]) {
      const z = STREET.z + side * (STREET.width / 2 + 0.8);
      const xx = x + (side > 0 ? 18 : 0);
      if (Math.abs(xx) < (side < 0 ? 16 : 26)) continue; // keep the hero push-in clear
      poles.push({ p: [xx, 4.5, z] });
      heads.push({ p: [xx, 8.9, z - side * 1.2] });
    }
  }
  g.add(instanced(new CylinderGeometry(0.07, 0.1, 9, 6), pole, poles, { cast: true }));
  g.add(instanced(new BoxGeometry(0.5, 0.12, 0.25), lamp, heads));
  return lamp;
}

/* -------------------------------------------------------------------- city */
function buildCity(g) {
  const r = rng(42);
  const low = [];
  const towers = [];
  // low-rise sprawl in a loose grid
  for (let i = 0; i < 1100; i++) {
    const gx = Math.round(((r() - 0.5) * 3000) / 40) * 40 + (r() - 0.5) * 14;
    const gz = Math.round(((r() - 0.5) * 3000) / 40) * 40 + (r() - 0.5) * 14;
    const d = Math.hypot(gx, gz);
    if (d < 95 || d > 1500) continue;
    if (Math.abs(gz - STREET.z) < 14) continue;
    const h = 5 + r() * r() * 26;
    low.push({ p: [gx, 0, gz], s: [10 + r() * 18, h, 10 + r() * 18], ry: 0 });
  }
  // a downtown cluster beyond the tower (seen from the wide shot)
  const dc = new Vector3(900, 0, -1180);
  for (let i = 0; i < 60; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 230;
    const h = 45 + Math.pow(r(), 1.7) * 200;
    towers.push({ p: [dc.x + Math.cos(a) * d, 0, dc.z + Math.sin(a) * d], s: [18 + r() * 22, h, 18 + r() * 22], ry: 0 });
  }
  // a second, smaller cluster to the west (Century City feel)
  for (let i = 0; i < 22; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 90;
    towers.push({ p: [-260 + Math.cos(a) * d, 0, -1350 + Math.sin(a) * d], s: [20 + r() * 16, 50 + r() * 110, 20 + r() * 16], ry: 0 });
  }
  const box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const lowMat = withWindows(new MeshStandardMaterial({ color: '#1f2228', roughness: 0.8, metalness: 0.1 }), {
    floorH: 3.4, bay: 2.6, ratio: 0.26, room: 2, strength: 1.1, seed: 4, shade: 0.7, key: 'low',
  });
  const towerMat = withWindows(new MeshStandardMaterial({ color: '#2a303b', roughness: 0.22, metalness: 0.75 }), {
    floorH: 3.8, bay: 1.8, ratio: 0.3, room: 3, strength: 1.2, seed: 9, color: '#ffd29a', shade: 0.55, key: 'tow',
  });
  g.add(instanced(box, lowMat, low, { receive: true }));
  g.add(instanced(box, towerMat, towers));

  // red aircraft beacons on the tallest towers
  const beaconMat = new MeshBasicMaterial({ color: new Color(4, 0.4, 0.3) });
  const beacons = towers.filter((t) => t.s[1] > 160).map((t) => ({ p: [t.p[0], t.s[1] + 1, t.p[2]] }));
  if (beacons.length) g.add(instanced(new IcosahedronGeometry(1.2, 0), beaconMat, beacons));

  // the LA grid at dusk: street lights as points
  const pts = [];
  const cols = [];
  const warm = new Color('#ffc27a');
  const white = new Color('#fff1dc');
  const cool = new Color('#bcd2ff');
  for (let i = 0; i < 9000; i++) {
    let x, z;
    if (r() > 0.5) {
      x = Math.round(((r() - 0.5) * 3400) / 80) * 80;
      z = (r() - 0.5) * 3400;
    } else {
      z = Math.round(((r() - 0.5) * 3400) / 80) * 80;
      x = (r() - 0.5) * 3400;
    }
    if (Math.hypot(x, z) < 120) continue;
    pts.push(x, 0.6 + r() * 1.5, z);
    const c = r() > 0.85 ? cool : r() > 0.4 ? warm : white;
    cols.push(c.r, c.g, c.b);
  }
  const pg = new BufferGeometry();
  pg.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
  pg.setAttribute('color', new BufferAttribute(new Float32Array(cols), 3));
  const pm = new PointsMaterial({
    size: 2.4, map: tex.sprite(), vertexColors: true, transparent: true, depthWrite: false,
    blending: AdditiveBlending, opacity: 0.8, sizeAttenuation: true,
  });
  const points = new Points(pg, pm);
  points.frustumCulled = false;
  g.add(points);
  return { points, pointsMat: pm };
}

/* ------------------------------------------------------------------- hills */
function buildHills(g) {
  const geo = new PlaneGeometry(5200, 700, 260, 24);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i); // -350..350, back edge is negative
    const depth = (350 - z) / 700; // 0 front → 1 back
    const ridge =
      Math.sin(x * 0.0021 + 1.3) * 0.5 + Math.sin(x * 0.0057) * 0.3 + Math.sin(x * 0.013 + 2) * 0.15 + 1.2;
    p.setY(i, Math.max(0, ridge * 130 * Math.pow(depth, 0.8) * Math.sin(depth * Math.PI * 0.9)));
  }
  geo.computeVertexNormals();
  const m = new Mesh(geo, new MeshStandardMaterial({ color: '#3b3330', roughness: 1 }));
  m.position.set(0, -2, -1650);
  g.add(m);
}

/* -------------------------------------------------------------- lot props */
function buildLotProps(g) {
  const r = rng(5);
  const scrub = [];
  for (let i = 0; i < 120; i++) {
    const x = LOT.x0 + 2 + r() * (LOT.x1 - LOT.x0 - 4);
    const z = LOT.z0 + 2 + r() * (LOT.z1 - LOT.z0 - 4);
    if (Math.abs(x) < 16 && Math.abs(z) < 13) continue; // footprint stays clear
    const s = 0.3 + r() * 0.8;
    scrub.push({ p: [x, s * 0.25, z], s: [s, s * 0.55, s], ry: r() * 6 });
  }
  const mat = new MeshStandardMaterial({ color: '#56573c', roughness: 1, flatShading: true });
  g.add(instanced(new IcosahedronGeometry(1, 1), mat, scrub, { cast: true, receive: true }));

  // survey stakes marking the footprint, with orange flagging
  const stake = new MeshStandardMaterial({ color: '#c9b79a', roughness: 0.9 });
  const flag = new MeshStandardMaterial({ color: '#e0662f', roughness: 0.7 });
  const st = [];
  const fl = [];
  for (const [x, z] of [[-13, -10], [15, -10], [-13, 10], [15, 10], [5, 11], [8.5, 11]]) {
    st.push({ p: [x, 0.5, z] });
    fl.push({ p: [x, 0.95, z] });
  }
  g.add(instanced(new BoxGeometry(0.05, 1, 0.05), stake, st, { cast: true }));
  g.add(instanced(new BoxGeometry(0.06, 0.08, 0.06), flag, fl));
}

export function buildWorld() {
  const group = new Group();
  group.name = 'world';
  buildGround(group);
  buildFence(group);
  buildLotProps(group);
  buildPalms(group);
  const lampMat = buildStreetLights(group);
  const city = buildCity(group);
  buildHills(group);
  return { group, lampMat, city, cityGlow };
}
