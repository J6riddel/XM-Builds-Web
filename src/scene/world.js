/**
 * THE NEIGHBOURHOOD — a York Region street at sunset: lawns, boulevards with
 * street maples, sidewalks, a residential street, driveways, cedar privacy
 * fences, neighbouring two-storeys (the near ones built from the same plan,
 * the rest simple massing with lit windows), spruce and maple yards, and a
 * soft tree line on the horizon.
 */
import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry,
  InstancedMesh, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tex, rng } from './textures.js';
import { withWindows, cityGlow } from './windows.js';
import { LOT, LOT_W, STREET, CURB_NEAR, CURB_FAR, SIDEWALK_NEAR, SIDEWALK_FAR, ACROSS_Z, BEHIND_Z } from './dims.js';
import { HOUSE, GARAGE, LEVELS } from './floorplan.js';
import { buildHouse } from './house.js';
import { Stage, STAGES } from './rise.js';
import { worldUV } from './geom.js';

const dummy = new Object3D();

function instanced(geo, mat, transforms, { cast = false, receive = false, colors } = {}) {
  const mesh = new InstancedMesh(geo, mat, Math.max(1, transforms.length));
  mesh.count = transforms.length;
  transforms.forEach((t, i) => {
    dummy.position.set(...t.p);
    dummy.rotation.set(0, t.ry ?? 0, 0);
    dummy.scale.set(...(t.s ?? [1, 1, 1]));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (colors) mesh.setColorAt(i, colors[i]);
  });
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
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

/** Merged boxes [x0, x1, y0, y1, z0, z1] with world UVs. */
function slabs(list, mat, { cast = false } = {}) {
  const geos = list.map(([x0, x1, y0, y1, z0, z1]) => {
    const g = new BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return worldUV(g);
  });
  const m = new Mesh(mergeGeometries(geos), mat);
  m.receiveShadow = true;
  m.castShadow = cast;
  return m;
}

const lotX = (k) => k * LOT_W; // centre of the house on lot k (ours is k = 0)

/**
 * Rows of lots (house centre z). Rows facing −z are rotated 180°.
 * A ours · B across the street · C backs onto B · E backs onto ours · F, G beyond.
 */
const ROWS = { A: 0, B: ACROSS_Z, E: BEHIND_Z };
ROWS.C = ROWS.B - ROWS.E; // back-to-back with B, facing +z
ROWS.D = ROWS.C + ROWS.B; // across C's street, facing −z
ROWS.F = ROWS.E - ROWS.B; // across E's street, facing +z
ROWS.G = ROWS.F + ROWS.E; // back-to-back with F, facing −z

/* ------------------------------------------------------------------ ground */
function buildGround(g) {
  const lawn = new MeshStandardMaterial({ map: tex.grass([1 / 5, 1 / 5]), color: '#e4ecd2', roughness: 0.95 });
  const ground = new Mesh(new PlaneGeometry(3000, 3000), lawn);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  ground.receiveShadow = true;
  // world UVs for the big lawn so the grass tiles at 5 m
  const uv = ground.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3000, uv.getY(i) * 3000);
  g.add(ground);

  const asphalt = new MeshStandardMaterial({ map: tex.asphalt([1 / 6, 1 / 6]), roughness: 0.82, metalness: 0.02, color: '#9a9a9a' });
  const conc = new MeshStandardMaterial({ map: tex.concrete([1 / 1.5, 1 / 1.5]), color: '#d6cfc4', roughness: 0.85 });
  const curb = new MeshStandardMaterial({ color: '#b9b2a7', roughness: 0.8 });

  // our street + the parallel streets behind, and two cross streets
  const roads = [
    [-700, 700, 0, 0.012, CURB_NEAR, CURB_FAR],
    [-700, 700, 0, 0.012, ROWS.C + CURB_NEAR, ROWS.C + CURB_FAR],
    [-700, 700, 0, 0.012, ROWS.E - CURB_FAR, ROWS.E - CURB_NEAR],
    [-700, 700, 0, 0.012, ROWS.G - CURB_FAR, ROWS.G - CURB_NEAR],
    [lotX(-7.5) - 4.2, lotX(-7.5) + 4.2, 0, 0.011, -700, 700],
    [lotX(8.5) - 4.2, lotX(8.5) + 4.2, 0, 0.011, -700, 700],
  ];
  g.add(slabs(roads, asphalt));
  // sidewalks + curbs along our street
  g.add(slabs([
    [-700, 700, 0, 0.1, SIDEWALK_NEAR[0], SIDEWALK_NEAR[1]],
    [-700, 700, 0, 0.1, SIDEWALK_FAR[0], SIDEWALK_FAR[1]],
  ], conc));
  g.add(slabs([
    [-700, 700, 0, 0.14, CURB_NEAR - 0.15, CURB_NEAR],
    [-700, 700, 0, 0.14, CURB_FAR, CURB_FAR + 0.15],
  ], curb));
  // a faint centre seam + patched cracks
  const seam = new MeshStandardMaterial({ color: '#3b3b3d', roughness: 0.6 });
  g.add(plane(1400, 0.05, seam, 0, 0.014, STREET.z));
}

/* ------------------------------------------------------------- our lot */
function buildLot(g) {
  // bare graded soil until the sod goes down
  const dirt = new MeshStandardMaterial({ map: tex.dirt([1 / 8, 1 / 8]), roughness: 1, color: '#ffeedd' });
  const w = LOT.x1 - LOT.x0;
  const d = SIDEWALK_NEAR[0] - LOT.z0;
  const lot = plane(w, d, dirt, (LOT.x0 + LOT.x1) / 2, 0.004, (LOT.z0 + SIDEWALK_NEAR[0]) / 2);
  const uv = lot.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
  g.add(lot);
  // ...and the new sod, rolled out from the back of the lot to the street
  const sodMat = new MeshStandardMaterial({ map: tex.grass([1 / 5, 1 / 5]), color: '#f0f6de', roughness: 0.95 });
  const sod = plane(w, d, sodMat, (LOT.x0 + LOT.x1) / 2, 0.008, (LOT.z0 + SIDEWALK_NEAR[0]) / 2);
  const uv2 = sod.geometry.attributes.uv;
  for (let i = 0; i < uv2.count; i++) uv2.setXY(i, uv2.getX(i) * w, uv2.getY(i) * d);
  g.add(sod);
  const landscape = new Stage('landscape');
  landscape.add(sod);

  // survey stakes + flagging at the footprint corners
  const stake = new MeshStandardMaterial({ color: '#c9b79a', roughness: 0.9 });
  const flag = new MeshStandardMaterial({ color: '#e0662f', roughness: 0.7 });
  const corners = [
    [HOUSE.x0, HOUSE.z0], [HOUSE.x1, HOUSE.z0], [HOUSE.x0, HOUSE.z1], [HOUSE.x1, HOUSE.z1],
    [GARAGE.x1, GARAGE.z0], [GARAGE.x1, GARAGE.z1],
  ].map(([x, z]) => [x + Math.sign(x || 1) * 1.2, z + Math.sign(z) * 1.2]);
  const stakes = new Group();
  stakes.add(instanced(new BoxGeometry(0.05, 1, 0.05), stake, corners.map(([x, z]) => ({ p: [x, 0.5, z] })), { cast: true }));
  stakes.add(instanced(new BoxGeometry(0.06, 0.08, 0.06), flag, corners.map(([x, z]) => ({ p: [x, 0.95, z] }))));
  g.add(stakes);
  return { landscape, stakes };
}

/* ------------------------------------------------------------- fences */
function buildFences(g) {
  const board = new MeshStandardMaterial({ map: tex.fence(), color: '#b8a690', roughness: 0.9 });
  const H = 1.8;
  const runs = [];
  for (let k = -3; k <= 3; k++) {
    const x0 = LOT.x0 + k * LOT_W;
    // side line from the back corner of the houses to the back lot line, and the back line itself
    runs.push([[x0, -6.5], [x0, LOT.z0]]);
    runs.push([[x0, LOT.z0], [x0 + LOT_W, LOT.z0]]);
  }
  const panels = [];
  const posts = [];
  for (const [a, b] of runs) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(len / 2.4));
    const alongX = Math.abs(b[0] - a[0]) > 0.1;
    for (let i = 0; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n;
      const z = a[1] + ((b[1] - a[1]) * i) / n;
      posts.push([x - 0.06, x + 0.06, 0, H + 0.1, z - 0.06, z + 0.06]);
    }
    const t = 0.04;
    panels.push(alongX ? [Math.min(a[0], b[0]), Math.max(a[0], b[0]), 0.05, H, a[1] - t, a[1] + t] : [a[0] - t, a[0] + t, 0.05, H, Math.min(a[1], b[1]), Math.max(a[1], b[1])]);
    panels.push(alongX ? [Math.min(a[0], b[0]), Math.max(a[0], b[0]), H, H + 0.04, a[1] - 0.07, a[1] + 0.07] : [a[0] - 0.07, a[0] + 0.07, H, H + 0.04, Math.min(a[1], b[1]), Math.max(a[1], b[1])]);
  }
  g.add(slabs(panels, board, { cast: true }));
  g.add(slabs(posts, board, { cast: true }));
}

/* ------------------------------------------------------------- trees */
function lumpy(geo, seed, amt) {
  // displacement is a function of position, so the duplicated vertices of
  // neighbouring faces move together and the crown stays closed
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const h = Math.abs(Math.sin(p.getX(i) * 12.99 + p.getY(i) * 78.23 + p.getZ(i) * 37.71 + seed) * 43758.55) % 1;
    const k = 1 + (h - 0.5) * amt;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Vertex colours: darker towards the bottom and the inside of a crown (fake occlusion). */
function shadeCrown(geo, cy, h, cx = 0, cz = 0, rad = 3) {
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const up = Math.min(1, Math.max(0, (p.getY(i) - (cy - h / 2)) / h));
    const out = Math.min(1, Math.hypot(p.getX(i) - cx, p.getZ(i) - cz) / rad);
    const k = 0.42 + 0.4 * up + 0.25 * out;
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = Math.min(1.05, k);
  }
  geo.setAttribute('color', new Float32BufferAttribute(col, 3));
  return geo;
}

/** A sugar maple, ~11 m tall at scale 1: trunk, limbs and a full crown of merged leaf clumps. */
function maple(seed, detail) {
  const r = rng(seed);
  const trunk = new CylinderGeometry(0.14, 0.24, 5.2, 7);
  trunk.translate(0, 2.6, 0);
  const blobs = [];
  const n = detail ? 22 : 7;
  for (let i = 0; i < n; i++) {
    // fill an ellipsoid crown, bigger clumps inside, smaller at the edge
    const u = r() * Math.PI * 2;
    const v = Math.acos(2 * r() - 1);
    const d = Math.pow(r(), 0.6);
    const x = Math.cos(u) * Math.sin(v) * 2.6 * d;
    const z = Math.sin(u) * Math.sin(v) * 2.6 * d;
    const y = 6.6 + Math.cos(v) * 2.2 * d;
    const rad = (detail ? 1.05 : 1.7) * (1.15 - 0.45 * d) + r() * 0.35;
    const b = lumpy(new IcosahedronGeometry(rad, detail ? 1 : 0), seed * 31 + i, detail ? 0.35 : 0.2);
    b.scale(1, 0.85, 1);
    b.translate(x, y, z);
    blobs.push(b);
  }
  const crown = mergeGeometries(blobs);
  shadeCrown(crown, 6.6, 5.2);
  return { trunk, crown };
}

/** A white / Colorado spruce, ~12 m at scale 1: stacked cones. */
function spruce(detail) {
  const trunk = new CylinderGeometry(0.08, 0.18, 2.2, 6);
  trunk.translate(0, 1.1, 0);
  const cones = [];
  const tiers = detail ? 6 : 3;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const rad = 2.4 * (1 - t * 0.82);
    const h = (12 / tiers) * 1.45;
    const c = new ConeGeometry(rad, h, detail ? 11 : 6, 2, false).toNonIndexed();
    // ragged tier edges
    const pp = c.attributes.position;
    for (let k = 0; k < pp.count; k++) {
      const yy = pp.getY(k);
      if (yy < -h / 2 + 0.01) pp.setY(k, yy - 0.25 * (Math.abs(Math.sin(pp.getX(k) * 9.1 + pp.getZ(k) * 5.3)) ));
    }
    c.computeVertexNormals();
    c.translate(0, 1.2 + i * (10.4 / tiers) + h / 2, 0);
    cones.push(c);
  }
  const crown = mergeGeometries(cones);
  shadeCrown(crown, 6.5, 11, 0, 0, 2.4);
  return { trunk, crown };
}

function buildTrees(g) {
  const r = rng(77);
  const near = [];
  const far = [];
  const clearOfHero = (x, z) => !(x > LOT.x0 - 2 && x < LOT.x1 + 2 && z > LOT.z0 - 1 && z < SIDEWALK_FAR[1] + 3);
  // street maples on both boulevards, one per lot
  for (let k = -12; k <= 12; k++) {
    const xNear = lotX(k) - 2.5 + (r() - 0.5) * 2;
    const xFar = lotX(k) + 4 + (r() - 0.5) * 2;
    if (k !== 0) near.push({ kind: 'maple', x: xNear, z: (SIDEWALK_NEAR[1] + CURB_NEAR) / 2, s: 0.75 + r() * 0.35 });
    if (Math.abs(xFar - 3) > 14) near.push({ kind: 'maple', x: xFar, z: (CURB_FAR + SIDEWALK_FAR[0]) / 2, s: 0.75 + r() * 0.35 });
  }
  // yards: a couple of trees per lot, front and back, on all three rows
  for (let k = -9; k <= 9; k++) {
    const cx = lotX(k);
    for (const [row, zs] of [['ours', [-21, -16, 8]], ['across', [ROWS.B + 16, ROWS.B + 21, ROWS.B - 8]], ['behind', [ROWS.E + 16, ROWS.E + 21, ROWS.E - 8]]]) {
      for (const z of zs) {
        if (r() < 0.35) continue;
        const x = cx + LOT.x0 + 1.5 + r() * (LOT_W - 3);
        if (row === 'ours' && !clearOfHero(x, z) && !(k === 0 && z < -15 && x < -3)) continue;
        if (row === 'ours' && z > 0 && Math.abs(x - cx - 9) < 4) continue; // not on driveways
        const kind = r() < 0.45 ? 'spruce' : 'maple';
        const list = Math.abs(k) <= 4 && row !== 'behind' ? near : far;
        list.push({ kind, x, z, s: 0.8 + r() * 0.5 });
      }
    }
  }
  // the mature maple kept at the back corner of our lot
  near.push({ kind: 'maple', x: -6.6, z: -21.6, s: 1.2 });
  near.push({ kind: 'spruce', x: 11.5, z: -21.5, s: 1.05 });
  // the tree line: a ring of woodlots and ravines beyond the subdivision
  for (let i = 0; i < 1300; i++) {
    const a = r() * Math.PI * 2;
    const d = 140 + Math.pow(r(), 0.7) * 420;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (Math.abs(z - STREET.z) < 8) continue;
    far.push({ kind: r() < 0.5 ? 'spruce' : 'maple', x, z, s: 0.9 + r() * 0.8 });
  }

  const bark = new MeshStandardMaterial({ map: tex.bark(), color: '#8a7a6a', roughness: 0.95 });
  const leaf = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, vertexColors: true });
  const needles = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, vertexColors: true });
  const mapleCols = ['#5d7c36', '#6a863c', '#527030', '#72893f', '#7f7a35', '#8a5530', '#61803a'].map((c) => new Color(c));
  const spruceCols = ['#34503a', '#3a573d', '#3f5a48', '#476152'].map((c) => new Color(c));

  const addSet = (list, detail, cast) => {
    const protos = {
      maple: [maple(3, detail), maple(8, detail)],
      spruce: [spruce(detail)],
    };
    for (const kind of ['maple', 'spruce']) {
      protos[kind].forEach((proto, pi) => {
        const items = list.filter((t, i) => t.kind === kind && (kind === 'spruce' || i % 2 === pi));
        if (!items.length) return;
        const tf = items.map((t) => ({ p: [t.x, 0, t.z], ry: (t.x * 13.1 + t.z * 7.7) % 6.28, s: [t.s, t.s * (0.9 + ((t.x * 3.3) % 0.2)), t.s] }));
        const cols = items.map((t) => {
          const set = kind === 'maple' ? mapleCols : spruceCols;
          return set[Math.abs(Math.floor(t.x * 7.1 + t.z * 3.7)) % set.length];
        });
        g.add(instanced(proto.trunk, bark, tf, { cast }));
        g.add(instanced(proto.crown, kind === 'maple' ? leaf : needles, tf, { cast, receive: detail, colors: cols }));
      });
    }
  };
  addSet(near, true, true);
  addSet(far, false, false);
}

/* ------------------------------------------------------- neighbours */
function gablePrismGeo() {
  // unit gable prism: ridge along x, span z ∈ [−0.5, 0.5], height 1
  const v = [
    [-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 1, 0], [-0.5, 1, 0], // back slope
    [-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0], [-0.5, 1, 0], // front slope
  ];
  const pos = [];
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  quad(v[1], v[0], v[3], v[2]);
  quad(v[4], v[5], v[6], v[7]);
  pos.push(-0.5, 0, 0.5, -0.5, 1, 0, -0.5, 0, -0.5); // west gable
  pos.push(0.5, 0, -0.5, 0.5, 1, 0, 0.5, 0, 0.5); // east gable
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function buildNeighbours(g) {
  // the five closest houses are built from the same plan, finished
  const detailed = [
    { k: -1, side: 'ours', palette: 'red' },
    { k: 1, side: 'ours', palette: 'grey' },
    { k: -1, side: 'across', palette: 'grey' },
    { k: 0, side: 'across', palette: 'buff' },
    { k: 1, side: 'across', palette: 'red' },
  ];
  const houses = [];
  detailed.forEach((d, i) => {
    const h = buildHouse({ finished: true, palette: d.palette, variant: i + 1 });
    if (d.side === 'ours') h.group.position.set(lotX(d.k), 0, 0);
    else {
      h.group.position.set(lotX(d.k) + 6.2, 0, ROWS.B);
      h.group.rotation.y = Math.PI;
    }
    g.add(h.group);
    houses.push(h);
  });
  // their driveways
  const drive = new MeshStandardMaterial({ map: tex.concrete([1 / 2, 1 / 2]), color: '#cbc4b8', roughness: 0.85 });
  const drives = [];
  for (let k = -12; k <= 12; k++) {
    // the detailed houses bring their own driveways
    if (Math.abs(k) > 1) drives.push([lotX(k) + GARAGE.x0 + 0.35, lotX(k) + GARAGE.x1 - 0.3, 0, 0.025, GARAGE.z1 + 0.1, CURB_NEAR]);
    const ax = lotX(k) + 6.2;
    if (Math.abs(k) > 1) drives.push([ax - GARAGE.x1 + 0.3, ax - GARAGE.x0 - 0.35, 0, 0.025, CURB_FAR, ROWS.B - GARAGE.z1 - 0.1]);
    drives.push([ax - GARAGE.x1 + 0.3, ax - GARAGE.x0 - 0.35, 0, 0.025, ROWS.E - CURB_NEAR, ROWS.E - GARAGE.z1 - 0.1]);
  }
  g.add(slabs(drives, drive));

  // everything further away: simple massing, lit windows
  const box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const roof = gablePrismGeo();
  const walls = withWindows(new MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }), {
    floorH: 3.05, bay: 2.3, ratio: 0.42, room: 2, strength: 1.4, seed: 3, shade: 0.22, key: 'house',
    pane: [0.28, 0.72, 0.22, 0.75], yOffset: LEVELS.main - 0.2, maxFloors: 2, darkGlass: 1,
  });
  const garageWalls = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 });
  const roofMat = new MeshStandardMaterial({ color: '#3d3a38', roughness: 0.9 });
  const r = rng(13);
  const bodies = [];
  const garages = [];
  const roofs = [];
  const gRoofs = [];
  const bodyCols = [];
  const garCols = [];
  const tints = ['#8a5a46', '#9c8468', '#6d6a66', '#a88d70', '#7b4a3a', '#b9ab95', '#585654'].map((c) => new Color(c));
  const place = (cx, cz, flip, scaleZ = 1) => {
    const f = flip ? -1 : 1;
    const hw = HOUSE.x1 - HOUSE.x0;
    const hd = (HOUSE.z1 - HOUSE.z0) * scaleZ;
    const H = LEVELS.eave + 0.05;
    const tint = tints[(r() * tints.length) | 0];
    bodies.push({ p: [cx, 0, cz], s: [hw + 0.4, H, hd + 0.4] });
    bodyCols.push(tint);
    roofs.push({ p: [cx, H, cz], s: [hw + 0.9, 2.7, hd + 1.3] });
    const gx = cx + f * ((GARAGE.x0 + GARAGE.x1) / 2);
    const gz = cz + f * ((GARAGE.z0 + GARAGE.z1) / 2);
    const gw = GARAGE.x1 - GARAGE.x0;
    const gd = GARAGE.z1 - GARAGE.z0;
    garages.push({ p: [gx, 0, gz], s: [gw + 0.3, 3.0, gd] });
    garCols.push(tint);
    gRoofs.push({ p: [gx, 3.0, gz], s: [gd + 0.6, 1.6, gw + 0.6], ry: Math.PI / 2 });
  };
  const lots = [];
  for (let k = -16; k <= 16; k++) if (Math.abs(lotX(k) + 3 + 168.75) > 14 && Math.abs(lotX(k) + 3 - 191.25) > 14) lots.push(k);
  for (const k of lots) {
    if (Math.abs(k) > 1) place(lotX(k), ROWS.A, false);
    if (Math.abs(k) > 1) place(lotX(k) + 6.2, ROWS.B, true);
    place(lotX(k) + 6.2, ROWS.E, true);
    // further rows, glimpsed between the trees
    if (r() < 0.9) place(lotX(k), ROWS.C, false);
    if (r() < 0.8) place(lotX(k) + 6.2, ROWS.D, true);
    if (r() < 0.9) place(lotX(k), ROWS.F, false);
    if (r() < 0.8) place(lotX(k) + 6.2, ROWS.G, true);
  }
  g.add(instanced(box, walls, bodies, { receive: true, colors: bodyCols }));
  g.add(instanced(box, garageWalls, garages, { receive: true, colors: garCols }));
  g.add(instanced(roof, roofMat, [...roofs, ...gRoofs]));
  return houses;
}

/* ------------------------------------------------------------ streetlights */
function buildStreetLights(g) {
  const pole = new MeshStandardMaterial({ color: '#4a4846', roughness: 0.7, metalness: 0.2 });
  const lamp = new MeshStandardMaterial({ color: '#000', emissive: new Color('#ffc98a'), emissiveIntensity: 4 });
  const poles = [];
  const arms = [];
  const heads = [];
  for (let k = -12; k <= 12; k += 2) {
    const x = lotX(k) + 8.8;
    if (k === 0) continue;
    const z = CURB_NEAR - 0.6;
    poles.push({ p: [x, 4, z] });
    arms.push({ p: [x, 7.85, z + 0.9] });
    heads.push({ p: [x, 7.75, z + 1.8] });
  }
  g.add(instanced(new CylinderGeometry(0.07, 0.11, 8, 6), pole, poles, { cast: true }));
  g.add(instanced(new BoxGeometry(0.06, 0.06, 1.8), pole, arms));
  g.add(instanced(new BoxGeometry(0.28, 0.1, 0.55), lamp, heads));
  return lamp;
}

export function buildWorld() {
  const group = new Group();
  group.name = 'world';
  buildGround(group);
  const lot = buildLot(group);
  buildFences(group);
  buildTrees(group);
  const neighbours = buildNeighbours(group);
  const lampMat = buildStreetLights(group);
  return {
    group,
    lampMat,
    cityGlow,
    neighbours,
    update(p, glow) {
      lot.landscape.update(p);
      lot.stakes.visible = p < STAGES.footings.p[0];
      for (const h of neighbours) h.setGlow(glow);
    },
  };
}
