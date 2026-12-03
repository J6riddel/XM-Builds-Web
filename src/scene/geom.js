/**
 * Geometry helpers shared by the house, deck and blueprint builders.
 * Everything here turns plan data (segments, openings) into boxes.
 */
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, Object3D, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const dummy = new Object3D();
const UNIT_BOX = new BoxGeometry(1, 1, 1);

/**
 * A wall's local frame: u runs along the wall from a (0) to b (len),
 * v across it (+v = left normal (−dz, dx)), y is world height.
 */
export function wallFrame(a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const ux = dx / len;
  const uz = dz / len;
  return {
    a, b, len, ux, uz,
    nx: -uz, nz: ux,
    ry: Math.atan2(-dz, dx),
    /** world [x, z] of local (u, v) */
    at(u, v = 0) {
      return [a[0] + ux * u + -uz * v, a[1] + uz * u + ux * v];
    },
  };
}

/** +1 if the wall's +v side faces away from `centre` (i.e. +v is outside). */
export function outSign(frame, centre) {
  const [mx, mz] = frame.at(frame.len / 2);
  return (mx - centre[0]) * frame.nx + (mz - centre[1]) * frame.nz >= 0 ? 1 : -1;
}

/**
 * Split a wall face into solid rectangles around its openings.
 * Returns [u0, u1, y0, y1] in wall-local u and absolute y.
 *   y0, y1   bottom / top of this layer
 *   floorY   the level the openings' sill/head are measured from
 *   ext      extend the layer past both ends (to wrap corners)
 */
export function wallPieces(len, openings, y0, y1, floorY, { ext = 0, ext0 = ext, ext1 = ext, pad = 0 } = {}) {
  const ops = [...openings].sort((p, q) => p.at - q.at);
  const out = [];
  let u = -ext0;
  for (const o of ops) {
    const s = o.at - o.w / 2 - pad;
    const e = o.at + o.w / 2 + pad;
    if (s > u + 1e-4) out.push([u, s, y0, y1]);
    const sill = floorY + o.sill - (o.sill > 0 ? pad : 0);
    const head = floorY + o.head + pad;
    if (sill > y0 + 1e-4) out.push([s, e, y0, Math.min(sill, y1)]);
    if (head < y1 - 1e-4) out.push([s, e, Math.max(head, y0), y1]);
    u = e;
  }
  if (len + ext1 > u + 1e-4) out.push([u, len + ext1, y0, y1]);
  return out.filter((r) => r[1] - r[0] > 1e-4 && r[3] - r[2] > 1e-4);
}

/**
 * A box in wall-local coordinates → transform record for instancing.
 * [u0, u1, y0, y1, v0, v1]
 */
export function wallBox(frame, u0, u1, y0, y1, v0, v1) {
  const uc = (u0 + u1) / 2;
  const vc = (v0 + v1) / 2;
  const [x, z] = frame.at(uc, vc);
  return { p: [x, (y0 + y1) / 2, z], s: [u1 - u0, y1 - y0, v1 - v0], ry: frame.ry };
}

/** An axis-aligned world box [x0, x1, y0, y1, z0, z1] → transform record. */
export function aaBox(x0, x1, y0, y1, z0, z1) {
  return { p: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], s: [x1 - x0, y1 - y0, z1 - z0], ry: 0 };
}

/** Instanced unit boxes from transform records {p, s, ry}. */
export function boxes(mat, list, { cast = true, receive = true, geo = UNIT_BOX } = {}) {
  const mesh = new InstancedMesh(geo, mat, Math.max(1, list.length));
  mesh.count = list.length;
  list.forEach((t, i) => {
    dummy.position.set(...t.p);
    dummy.rotation.set(t.rx ?? 0, t.ry ?? 0, 0);
    dummy.scale.set(...t.s);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();
  return mesh;
}

/** A plain mesh box from world min/max. */
export function box(mat, x0, x1, y0, y1, z0, z1, { cast = true, receive = true } = {}) {
  const m = new Mesh(new BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

const _m = new Matrix4();
const _q = new Quaternion();
const _a = new Vector3();
const _b = new Vector3();
const _x = new Vector3();
const _y = new Vector3();
const _z = new Vector3();

/**
 * A rectangular member from p0 to p1 (3D points), `w` thick along `side`
 * (a world direction roughly perpendicular to the member) and `d` deep in the
 * remaining direction. Returns a BoxGeometry already transformed.
 */
export function member(p0, p1, w, d, side = [1, 0, 0], { extend = 0 } = {}) {
  _a.set(...p0);
  _b.set(...p1);
  const len = _a.distanceTo(_b) + extend * 2;
  _x.subVectors(_b, _a).normalize(); // length axis
  _z.set(...side).normalize();
  _y.crossVectors(_z, _x).normalize(); // depth axis
  _z.crossVectors(_x, _y).normalize();
  const g = new BoxGeometry(len, d, w);
  _m.makeBasis(_x, _y, _z);
  _m.setPosition(_a.add(_b).multiplyScalar(0.5));
  g.applyMatrix4(_m);
  return g;
}

/** Merge geometries, dropping uv2 differences. */
export function merge(list) {
  return mergeGeometries(list, false);
}

/**
 * A flat prism from a convex polygon given as [s, y] points, counter-clockwise
 * (s to the right, y up). The polygon lies in the plane x = const with s along
 * z; it is extruded by t towards +x. Used for gable-end infill.
 */
export function prism(points, x, t) {
  const P = points.map(([s, y]) => [x, y, s]);
  const Q = points.map(([s, y]) => [x + t, y, s]);
  const tris = [];
  for (let i = 1; i < P.length - 1; i++) {
    tris.push(P[0], P[i], P[i + 1]); // faces −x
    tris.push(Q[0], Q[i + 1], Q[i]); // faces +x
  }
  for (let i = 0; i < P.length; i++) {
    const j = (i + 1) % P.length;
    tris.push(P[i], Q[j], P[j], P[i], Q[i], Q[j]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(new Float32Array(tris.flat()), 3));
  const uv = [];
  for (const p of tris) uv.push(p[2], p[1]);
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/**
 * Like member(), for thin slabs (roof deck, shingles): UVs in metres with
 * u across the slab (along `side`) and v along p0 → p1, so texture rows run
 * parallel to the ridge.
 */
export function slabUV(p0, p1, w, d, side, opts = {}) {
  const g = member(p0, p1, w, d, side, opts);
  // member() built the box in local space then transformed it; rebuild UVs from local coords
  const len = new Vector3(...p0).distanceTo(new Vector3(...p1)) + (opts.extend ?? 0) * 2;
  const local = new BoxGeometry(len, d, w);
  const lp = local.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < lp.count; i++) uv.setXY(i, lp.getZ(i) + w / 2, lp.getX(i) + len / 2);
  uv.needsUpdate = true;
  local.dispose();
  return g;
}

/** World-space box UVs: map textures in metres (repeat = texture tiles per metre). */
export function worldUV(geo, scale = 1) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nrm.getX(i));
    const ny = Math.abs(nrm.getY(i));
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    let u, v;
    if (ny > 0.7) { u = x; v = z; } else if (nx > 0.7) { u = z; v = y; } else { u = x; v = y; }
    uv[i * 2] = u * scale;
    uv[i * 2 + 1] = v * scale;
  }
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return geo;
}

export { _q as tmpQuat };
