/**
 * THE HOUSE — generated entirely from floorplan.js.
 *
 * buildHouse()                      the house under construction: every part
 *                                   belongs to a stage in rise.js and sweeps in
 *                                   with the master progress.
 * buildHouse({ finished: true })    a completed neighbour: exterior finishes
 *                                   only, no stages, opaque glowing windows.
 */
import {
  BoxGeometry, Color, DoubleSide, Group, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
} from 'three';
import { FLOORS, GARAGE_PLAN, ROOFS, LEVELS, FRAMING, HOUSE, PORCH } from './floorplan.js';
import { Stage, stageK, setAll } from './rise.js';
import { wallFrame, outSign, wallPieces, wallBox, aaBox, boxes, member, slabUV, merge, prism, worldUV } from './geom.js';
import { tex } from './textures.js';

const S = FRAMING.stud;
const SH = FRAMING.sheathing;
const BRICK_GAP = 0.025;
const BRICK = 0.09;
const SIDING = 0.022;
const GYP = 0.013;

export const PALETTES = {
  // ours: smoked brown-grey brick, pale stone siding, black windows
  xm: {
    brick: ['#6f5a4c', '#5e4b40', '#7a6455', '#54443a', '#806a5a'], mortar: '#a59d92',
    siding: '#d6cfc1', trim: '#eeebe4', frame: '#1b1b1d', roof: '#7a736c', door: '#2b1f17', garage: '#3a3b3d', stone: '#d3cdc1',
  },
  red: {
    brick: ['#8a4b36', '#7a3f2e', '#94553d', '#6e3a2b', '#9c5f45'], mortar: '#b9ae9e',
    siding: '#cdbfa6', trim: '#f2efe8', frame: '#f0ede6', roof: '#6a5f57', door: '#5a1f1c', garage: '#ece8e0', stone: '#d8cfbd',
  },
  buff: {
    brick: ['#b89a74', '#a88a66', '#c4a77f', '#9e8261', '#b3946c'], mortar: '#cfc5b4',
    siding: '#8c8f8a', trim: '#f2efe8', frame: '#2a2a2b', roof: '#5f5d5b', door: '#243a3a', garage: '#f0ede6', stone: '#e0d8c8',
  },
  grey: {
    brick: ['#6e6c69', '#5f5d5b', '#7b7975', '#55524f', '#86837e'], mortar: '#b5b0a8',
    siding: '#e9e6df', trim: '#f4f2ee', frame: '#202022', roof: '#535356', door: '#1d1d1f', garage: '#2c2c2e', stone: '#cfcac1',
  },
};

function makeMaterials(pal, finished) {
  const std = (o) => new MeshStandardMaterial(o);
  const brickMap = tex.brick(pal.brick, pal.mortar, finished ? 77 : 51);
  const sidingMap = tex.siding();
  const shingleMap = tex.shingles();
  const curtain = tex.curtain();
  return {
    concrete: std({ map: tex.concrete([0.5, 0.5]), color: '#c8c1b6', roughness: 0.9 }),
    lumber: std({ map: tex.lumber(), color: '#f2dcb4', roughness: 0.82 }),
    lvl: std({ map: tex.lumber(), color: '#d9b27a', roughness: 0.8 }),
    osb: std({ map: tex.osb([0.82, 0.82]), color: '#e6cfa6', roughness: 0.9 }),
    shingle: std({ map: shingleMap, color: pal.roof, roughness: 0.8, envMapIntensity: 1.6 }),
    brick: std({ map: brickMap, roughness: 0.92 }),
    siding: std({ map: sidingMap, color: pal.siding, roughness: 0.7 }),
    trim: std({ color: pal.trim, roughness: 0.55 }),
    frame: std({ color: pal.frame, roughness: 0.4, metalness: 0.3 }),
    stone: std({ map: tex.stone([0.5, 0.5], { seed: 6 }), color: pal.stone, roughness: 0.75 }),
    gutter: std({ color: '#2b2c2e', roughness: 0.45, metalness: 0.4 }),
    door: std({ map: tex.walnut([1, 1], { seed: 11, panels: 3 }), color: '#a08070', roughness: 0.45 }),
    whiteDoor: std({ color: '#e9e6df', roughness: 0.5 }),
    garageDoor: std({ map: tex.garageDoor(), color: pal.garage, roughness: 0.5, metalness: 0.15 }),
    drywall: std({ color: '#ece7de', roughness: 0.95, envMapIntensity: 0.3 }),
    oak: std({ map: tex.oak(), roughness: 0.42, envMapIntensity: 0.35 }),
    pavers: std({ map: tex.pavers(), roughness: 0.85 }),
    brass: std({ color: '#b48a52', metalness: 1, roughness: 0.3 }),
    coach: std({ color: '#000', emissive: new Color('#ffc27a'), emissiveIntensity: 0 }),
    glassClear: new MeshPhysicalMaterial({
      color: '#cfd8da', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.0, depthWrite: false,
      envMapIntensity: 1.4, side: DoubleSide,
    }),
    glassGlow: std({ color: '#20232a', roughness: 0.12, metalness: 0.6, emissive: new Color('#ffb46a'), emissiveMap: curtain, emissiveIntensity: 0, envMapIntensity: 1.2 }),
    glassDim: std({ color: '#20232a', roughness: 0.12, metalness: 0.6, emissive: new Color('#ff9f58'), emissiveMap: curtain, emissiveIntensity: 0, envMapIntensity: 1.2 }),
    glassDark: std({ color: '#1a1d24', roughness: 0.08, metalness: 0.7, envMapIntensity: 1.3 }),
  };
}

/**
 * Collects parts by (stage, material, kind) so each bucket becomes one mesh.
 *   kind 'inst'   instanced unit boxes (lumber: UVs per face are fine)
 *   kind 'world'  merged boxes with world-space UVs in metres (cladding)
 *   kind 'geo'    pre-built geometries merged as they are
 */
class Parts {
  constructor() {
    this.buckets = new Map();
  }
  push(stage, mat, kind, item, { cast = true, receive = true, order } = {}) {
    const key = `${stage}|${mat}|${kind}|${cast}|${order ?? ''}`;
    let b = this.buckets.get(key);
    if (!b) this.buckets.set(key, (b = { stage, mat, kind, cast, receive, order, items: [] }));
    b.items.push(item);
  }
  inst(stage, mat, rec, o) { this.push(stage, mat, 'inst', rec, o); }
  world(stage, mat, rec, o) { this.push(stage, mat, 'world', rec, o); }
  geo(stage, mat, g, o) { this.push(stage, mat, 'geo', g, o); }
}

function recGeometry(t) {
  const g = new BoxGeometry(...t.s);
  if (t.ry) g.rotateY(t.ry);
  g.translate(...t.p);
  return worldUV(g);
}

/* ------------------------------------------------------------ framing */

/** Stud framing for one wall: plates, studs at 400 centres, kings, jacks, headers, sills, cripples. */
function frameWall(f, ops, y0, H, t, { ext0 = 0, ext1 = 0 } = {}) {
  const out = [];
  const v0 = -t / 2;
  const v1 = t / 2;
  const u0 = -ext0;
  const u1 = f.len + ext1;
  const top = y0 + H;
  const add = (a, b, ya, yb) => b - a > 1e-3 && yb - ya > 1e-3 && out.push({ rec: wallBox(f, a, b, ya, yb, v0, v1), header: false });
  const addHeader = (a, b, ya, yb) => out.push({ rec: wallBox(f, a, b, ya, yb, v0, v1), header: true });

  // bottom plate, cut at door openings
  const doors = ops.filter((o) => o.sill === 0).map((o) => [o.at - o.w / 2, o.at + o.w / 2]).sort((p, q) => p[0] - q[0]);
  let u = u0;
  for (const [s, e] of doors) {
    add(u, s, y0, y0 + S);
    u = e;
  }
  add(u, u1, y0, y0 + S);
  // double top plate
  add(u0, u1, top - 2 * S, top - S);
  add(u0, u1, top - S, top);

  const zones = ops.map((o) => [o.at - o.w / 2 - 2 * S, o.at + o.w / 2 + 2 * S]);
  const inZone = (a) => zones.some(([s, e]) => a + S > s && a < e);
  const studs = [];
  for (let a = u0; a <= u1 - S + 1e-6; a += FRAMING.spacing) studs.push(a);
  if (u1 - S - studs[studs.length - 1] > 0.05) studs.push(u1 - S);
  for (const a of studs) if (!inZone(a)) add(a, a + S, y0 + S, top - 2 * S);

  for (const o of ops) {
    const L = o.at - o.w / 2;
    const R = o.at + o.w / 2;
    const head = y0 + o.head;
    const hd = o.type === 'garage' ? FRAMING.garageHeader : FRAMING.header;
    const hTop = Math.min(head + hd, top - 2 * S);
    add(L - 2 * S, L - S, y0 + S, top - 2 * S); // kings
    add(R + S, R + 2 * S, y0 + S, top - 2 * S);
    add(L - S, L, y0 + S, head); // jacks
    add(R, R + S, y0 + S, head);
    addHeader(L - S, R + S, head, hTop);
    const grid = studs.filter((a) => a > L + 0.02 && a + S < R - 0.02);
    if (top - 2 * S - hTop > 0.04) for (const a of grid) add(a, a + S, hTop, top - 2 * S);
    if (o.sill > 0) {
      add(L, R, y0 + o.sill - S, y0 + o.sill); // rough sill
      for (const a of grid) add(a, a + S, y0 + S, y0 + o.sill - S);
    }
  }
  return out;
}

/* ------------------------------------------------------------ the builder */

export function buildHouse({ finished = false, palette = 'xm', variant = 0 } = {}) {
  const group = new Group();
  group.name = finished ? 'neighbour' : 'house';
  const pal = typeof palette === 'string' ? PALETTES[palette] : palette;
  const M = makeMaterials(pal, finished);
  const parts = new Parts();
  const centre = [(HOUSE.x0 + HOUSE.x1) / 2, (HOUSE.z0 + HOUSE.z1) / 2];
  const gCentre = [(GARAGE_PLAN.x0 + GARAGE_PLAN.x1) / 2, (GARAGE_PLAN.z0 + GARAGE_PLAN.z1) / 2];
  const extT = FRAMING.ext;
  const intT = FRAMING.int;
  let winIndex = 0;

  // which glass material a neighbour's window gets: mostly lit, some dim, a few dark
  const pickGlass = () => {
    const h = Math.abs(Math.sin((winIndex++ + variant * 13.7) * 12.9898) * 43758.5453) % 1;
    return h < 0.45 ? 'glassGlow' : h < 0.75 ? 'glassDim' : 'glassDark';
  };

  /* ---------------- foundation: footings, walls, slab */
  if (!finished) {
    for (const W of FLOORS[0].exterior) {
      const f = wallFrame(W.a, W.b);
      parts.inst('footings', 'concrete', wallBox(f, -0.35, f.len + 0.35, -0.06, LEVELS.footing, -0.3, 0.3));
    }
    for (const W of GARAGE_PLAN.exterior) {
      const f = wallFrame(W.a, W.b);
      parts.inst('footings', 'concrete', wallBox(f, -0.25, f.len + 0.25, -0.06, 0.1, -0.22, 0.22));
    }
  }
  for (const W of FLOORS[0].exterior) {
    const f = wallFrame(W.a, W.b);
    const s = outSign(f, centre);
    const e = extT / 2 + SH;
    const vc = s * (extT / 2 + SH - 0.1);
    parts.world(finished ? null : 'foundation', 'concrete', wallBox(f, -e, f.len + e, 0, LEVELS.foundation, vc - 0.1, vc + 0.1));
  }
  const slabE = extT / 2 + SH;
  parts.world(finished ? null : 'slab', 'concrete', aaBox(HOUSE.x0 - slabE, HOUSE.x1 + slabE, LEVELS.foundation, LEVELS.main, HOUSE.z0 - slabE, HOUSE.z1 + slabE));
  parts.world(finished ? null : 'slab', 'concrete',
    aaBox(GARAGE_PLAN.x0 + extT / 2, GARAGE_PLAN.x1 - extT / 2, -0.02, LEVELS.garage, GARAGE_PLAN.z0 + extT / 2, GARAGE_PLAN.z1 + extT / 2 + SH));

  /* ---------------- walls, floor by floor (and the garage) */
  const wallSets = [
    { F: FLOORS[0], stageExt: 'frameMain', stageInt: 'frameMainInt', centre, bottom: LEVELS.foundation, clad: 'brick', cladTop: LEVELS.brickTop, sheathTop: LEVELS.upper },
    { F: FLOORS[1], stageExt: 'frameUpper', stageInt: 'frameUpperInt', centre, bottom: LEVELS.upper, clad: 'siding', cladTop: LEVELS.eave + 0.06, sheathTop: LEVELS.eave },
    { F: GARAGE_PLAN, stageExt: 'frameGarage', stageInt: null, centre: gCentre, bottom: LEVELS.garage, clad: 'brick', cladTop: GARAGE_PLAN.y + GARAGE_PLAN.height + 0.06, sheathTop: GARAGE_PLAN.y + GARAGE_PLAN.height, garage: true },
  ];

  for (const set of wallSets) {
    const { F } = set;
    const y0 = F.y;
    const H = F.height;
    const ceiling = y0 + H - GYP;

    for (const W of F.exterior) {
      const f = wallFrame(W.a, W.b);
      const s = outSign(f, set.centre);
      const ops = W.openings;
      const e = extT / 2;
      // framing
      if (!finished) {
        for (const m of frameWall(f, ops, y0, H, extT, { ext0: e, ext1: e })) parts.inst(set.stageExt, m.header ? 'lvl' : 'lumber', m.rec);
      }
      // sheathing (outer face)
      const vS0 = s * e;
      const vS1 = s * (e + SH);
      if (!finished) {
        for (const [a, b, ya, yb] of wallPieces(f.len, ops, set.bottom, set.sheathTop, y0, { ext: e + SH })) {
          parts.world('sheathing', 'osb', wallBox(f, a, b, ya, yb, Math.min(vS0, vS1), Math.max(vS0, vS1)));
        }
      }
      // cladding
      const brick = set.clad === 'brick';
      const cIn = e + SH + (brick ? BRICK_GAP : 0);
      const cOut = cIn + (brick ? BRICK : SIDING);
      const cy0 = brick ? 0.2 : LEVELS.brickTop;
      for (const [a, b, ya, yb] of wallPieces(f.len, ops, cy0, set.cladTop, y0, { ext: cOut })) {
        parts.world(finished ? null : set.clad, set.clad, wallBox(f, a, b, ya, yb, Math.min(s * cIn, s * cOut), Math.max(s * cIn, s * cOut)));
      }
      // drywall (inner face)
      if (!finished) {
        for (const [a, b, ya, yb] of wallPieces(f.len, ops, y0, ceiling, y0, { ext: -e })) {
          parts.world('finish', 'drywall', wallBox(f, a, b, ya, yb, Math.min(-s * e, -s * (e + GYP)), Math.max(-s * e, -s * (e + GYP))));
        }
      }
      // openings: frames, glass, doors, sills, lintels, trim
      for (const o of ops) addOpening(f, s, o, y0, { brick, cIn, cOut, e, garage: set.garage });
    }

    // interior partitions
    if (F.interior) {
      for (const W of F.interior) {
        const f = wallFrame(W.a, W.b);
        const onExt = (p) => Math.abs(p[0] - HOUSE.x0) < 1e-3 || Math.abs(p[0] - HOUSE.x1) < 1e-3 || Math.abs(p[1] - HOUSE.z0) < 1e-3 || Math.abs(p[1] - HOUSE.z1) < 1e-3;
        const t0 = onExt(W.a) ? extT / 2 + GYP : 0;
        const t1 = onExt(W.b) ? extT / 2 + GYP : 0;
        if (finished) continue;
        for (const m of frameWall(f, W.openings, y0, H, intT, { ext0: -t0, ext1: -t1 })) parts.inst(set.stageInt, m.header ? 'lvl' : 'lumber', m.rec);
        const e = intT / 2;
        for (const side of [-1, 1]) {
          for (const [a, b, ya, yb] of wallPieces(f.len, W.openings, y0, ceiling, y0, { ext0: -t0, ext1: -t1 })) {
            parts.world('finish', 'drywall', wallBox(f, a, b, ya, yb, Math.min(side * e, side * (e + GYP)), Math.max(side * e, side * (e + GYP))));
          }
        }
        // drywall returns inside door openings
        for (const o of W.openings) {
          const L = o.at - o.w / 2;
          const R = o.at + o.w / 2;
          const v = e + GYP;
          parts.world('finish', 'drywall', wallBox(f, L, L + GYP, y0, y0 + o.head, -v, v));
          parts.world('finish', 'drywall', wallBox(f, R - GYP, R, y0, y0 + o.head, -v, v));
          parts.world('finish', 'drywall', wallBox(f, L, R, y0 + o.head - GYP, y0 + o.head, -v, v));
        }
      }
    }
    if (F.guards && !finished) {
      for (const G of F.guards) {
        const f = wallFrame(G.a, G.b);
        const e = intT / 2;
        parts.inst(set.stageInt, 'lumber', wallBox(f, 0, f.len, y0, y0 + S, -e, e));
        for (let a = 0; a <= f.len - S; a += FRAMING.spacing) parts.inst(set.stageInt, 'lumber', wallBox(f, a, a + S, y0 + S, y0 + G.h - S, -e, e));
        parts.inst(set.stageInt, 'lumber', wallBox(f, 0, f.len, y0 + G.h - S, y0 + G.h, -e, e));
        parts.world('finish', 'drywall', wallBox(f, 0, f.len, y0, y0 + G.h, -e - GYP, e + GYP));
        parts.world('finish', 'oak', wallBox(f, -0.02, f.len, y0 + G.h, y0 + G.h + 0.04, -e - 0.04, e + 0.04));
      }
    }
  }

  function addOpening(f, s, o, y0, { brick, cIn, cOut, e, garage }) {
    const L = o.at - o.w / 2;
    const R = o.at + o.w / 2;
    const ys = y0 + o.sill;
    const yh = y0 + o.head;
    const fw = 0.06; // frame member width
    const fv0 = s * (e - 0.06);
    const fv1 = s * (e + SH + 0.04);
    const fv = [Math.min(fv0, fv1), Math.max(fv0, fv1)];
    const stageTrim = finished ? null : 'trim';
    const stageGlaze = finished ? null : 'glaze';
    const frame = (a, b, ya, yb) => parts.world(stageTrim, 'frame', wallBox(f, a, b, ya, yb, fv[0], fv[1]));
    const gv = s * (e - 0.01);
    const glass = (a, b, ya, yb, kind, dv = 0) => {
      const g = finished ? pickGlass() : kind === 'clear' ? 'glassClear' : 'glassGlow';
      parts.world(stageGlaze, g, wallBox(f, a, b, ya, yb, gv + dv - 0.006, gv + dv + 0.006), { cast: false, receive: g !== 'glassClear', order: g === 'glassClear' ? 3 : undefined });
    };

    if (o.type === 'window') {
      frame(L, L + fw, ys, yh);
      frame(R - fw, R, ys, yh);
      frame(L, R, yh - fw, yh);
      frame(L, R, ys, ys + fw);
      if (o.w >= 1.35) frame(o.at - 0.025, o.at + 0.025, ys, yh);
      glass(L + fw, R - fw, ys + fw, yh - fw, finished ? 'glow' : o.glass);
    } else if (o.type === 'patio') {
      frame(L, L + fw, ys, yh);
      frame(R - fw, R, ys, yh);
      frame(L, R, yh - fw, yh);
      frame(L, R, ys, ys + 0.03);
      // fixed panel + the sliding panel parked over it (open), each with its own stile
      frame(o.at - 0.035, o.at + 0.035, ys, yh);
      glass(L + fw, o.at - 0.035, ys + 0.03, yh - fw, finished ? 'glow' : o.glass, s * 0.02);
      if (finished) glass(o.at + 0.035, R - fw, ys + 0.03, yh - fw, 'glow', -s * 0.02);
      else {
        const pv = -s * 0.03;
        parts.world(stageTrim, 'frame', wallBox(f, o.at - 0.1, o.at - 0.03, ys, yh, Math.min(fv[0], fv[0] + pv), Math.max(fv[1], fv[1] + pv) - 0.05));
        glass(L + fw + 0.04, o.at - 0.1, ys + 0.03, yh - fw, o.glass, pv);
      }
    } else if (o.type === 'door') {
      frame(L, L + 0.05, ys, yh);
      frame(R - 0.05, R, ys, yh);
      frame(L, R, yh - 0.05, yh);
      const front = !garage && o.w >= 0.95;
      const dv = s * (e - 0.02);
      parts.world(stageTrim, front ? 'door' : 'whiteDoor', wallBox(f, L + 0.05, R - 0.05, ys, yh - 0.05, dv - 0.022, dv + 0.022));
      if (front) {
        // a tall glass lite in the door, and a brass pull
        glass(o.at + 0.06, R - 0.2, ys + 0.5, yh - 0.35, 'glow', s * 0.03);
        parts.world(stageTrim, 'brass', wallBox(f, L + 0.14, L + 0.17, ys + 0.75, ys + 1.35, dv + s * 0.03 - 0.02, dv + s * 0.03 + 0.02));
        // coach lights either side
        for (const u of [L - 0.32, R + 0.32]) parts.world(stageTrim, 'coach', wallBox(f, u - 0.07, u + 0.07, y0 + 1.6, y0 + 1.92, Math.min(s * cOut, s * (cOut + 0.12)), Math.max(s * cOut, s * (cOut + 0.12))), { cast: false });
      }
    } else if (o.type === 'garage') {
      const dv = s * (e - 0.03);
      const door = new Mesh(new BoxGeometry(o.w, o.head - o.sill, 0.05), M.garageDoor);
      const [x, z] = f.at(o.at, dv);
      door.position.set(x, (ys + yh) / 2, z);
      door.rotation.y = f.ry;
      door.castShadow = door.receiveShadow = true;
      parts.geo(stageTrim, 'garageDoor', door, {});
      frame(L - 0.02, L + 0.04, ys, yh);
      frame(R - 0.04, R + 0.02, ys, yh);
      frame(L - 0.02, R + 0.02, yh - 0.04, yh + 0.02);
      for (const u of [L - 0.35, R + 0.35]) parts.world(stageTrim, 'coach', wallBox(f, u - 0.07, u + 0.07, ys + 1.75, ys + 2.05, Math.min(s * cOut, s * (cOut + 0.12)), Math.max(s * cOut, s * (cOut + 0.12))), { cast: false });
    }

    // drywall returns (jamb liners) so the wall cavity never shows from inside
    if (!finished && o.type !== 'garage') {
      const a0 = -s * (e + GYP);
      const a1 = s * (e - 0.06);
      const v = [Math.min(a0, a1), Math.max(a0, a1)];
      parts.world('finish', 'drywall', wallBox(f, L - GYP, L, ys, yh, v[0], v[1]));
      parts.world('finish', 'drywall', wallBox(f, R, R + GYP, ys, yh, v[0], v[1]));
      parts.world('finish', 'drywall', wallBox(f, L, R, yh, yh + GYP, v[0], v[1]));
      if (o.sill > 0) parts.world('finish', 'drywall', wallBox(f, L - 0.03, R + 0.03, ys - 0.02, ys, Math.min(-s * (e + GYP + 0.03), a1), Math.max(-s * (e + GYP + 0.03), a1)));
    }

    // exterior trim: precast sills + lintels in brick, flat trim boards on siding
    const cs = finished ? null : brick ? 'brick' : 'siding';
    if (brick) {
      const out = s * (cOut + 0.04);
      const inn = s * (e + SH);
      const sv = [Math.min(out, inn), Math.max(out, inn)];
      if (o.sill > 0) parts.world(cs, 'stone', wallBox(f, L - 0.06, R + 0.06, ys - 0.07, ys, sv[0], sv[1]));
      const lo = s * (cOut + 0.012);
      const lv = [Math.min(lo, inn), Math.max(lo, inn)];
      parts.world(cs, 'stone', wallBox(f, L - 0.12, R + 0.12, yh, yh + (o.type === 'garage' ? 0.24 : 0.2), lv[0], lv[1]));
    } else {
      const out = s * (cOut + 0.016);
      const inn = s * (e + SH);
      const tv = [Math.min(out, inn), Math.max(out, inn)];
      const tw = 0.09;
      parts.world(cs, 'trim', wallBox(f, L - tw, L, ys - 0.02, yh, tv[0], tv[1]));
      parts.world(cs, 'trim', wallBox(f, R, R + tw, ys - 0.02, yh, tv[0], tv[1]));
      parts.world(cs, 'trim', wallBox(f, L - tw - 0.02, R + tw + 0.02, yh, yh + 0.11, tv[0], tv[1]));
      if (o.sill > 0) parts.world(cs, 'trim', wallBox(f, L - tw - 0.04, R + tw + 0.04, ys - 0.07, ys, tv[0], tv[1] + (s > 0 ? 0.02 : 0)));
    }
  }

  /* ---------------- second floor system: rims, joists at 400, headers, subfloor */
  {
    const yJ0 = LEVELS.main + LEVELS.mainWall;
    const yJ1 = yJ0 + LEVELS.joist;
    const ox0 = HOUSE.x0 - extT / 2;
    const ox1 = HOUSE.x1 + extT / 2;
    const oz0 = HOUSE.z0 - extT / 2;
    const oz1 = HOUSE.z1 + extT / 2;
    const st = finished ? null : 'joists';
    if (!finished) {
      parts.inst(st, 'lumber', aaBox(ox0, ox1, yJ0, yJ1, oz1 - S, oz1));
      parts.inst(st, 'lumber', aaBox(ox0, ox1, yJ0, yJ1, oz0, oz0 + S));
      parts.inst(st, 'lumber', aaBox(ox0, ox0 + S, yJ0, yJ1, oz0, oz1));
      parts.inst(st, 'lumber', aaBox(ox1 - S, ox1, yJ0, yJ1, oz0, oz1));
      const holes = FLOORS[1].floorOpenings ?? [];
      for (let x = ox0 + S + FRAMING.joistSpacing; x < ox1 - S - 0.05; x += FRAMING.joistSpacing) {
        const cut = holes.find((h) => x + S > h.x0 && x < h.x1);
        if (cut) {
          parts.inst(st, 'lumber', aaBox(x, x + S, yJ0, yJ1, oz0 + S, cut.z0 - 2 * S));
          parts.inst(st, 'lumber', aaBox(x, x + S, yJ0, yJ1, cut.z1 + 2 * S, oz1 - S));
        } else {
          parts.inst(st, 'lumber', aaBox(x, x + S, yJ0, yJ1, oz0 + S, oz1 - S));
        }
      }
      for (const h of holes) {
        parts.inst(st, 'lvl', aaBox(h.x0 - 2 * S, Math.min(h.x1, ox1 - S), yJ0, yJ1, h.z0 - 2 * S, h.z0));
        parts.inst(st, 'lvl', aaBox(h.x0 - 2 * S, Math.min(h.x1, ox1 - S), yJ0, yJ1, h.z1, h.z1 + 2 * S));
        parts.inst(st, 'lvl', aaBox(h.x0 - 2 * S, h.x0, yJ0, yJ1, oz0 + S, oz1 - S));
      }
      // subfloor, minus the floor openings
      for (const r of rectMinus([ox0, ox1, oz0, oz1], holes.map((h) => [h.x0, h.x1, h.z0, h.z1]))) {
        parts.world('subfloor', 'osb', aaBox(r[0], r[1], yJ1, yJ1 + LEVELS.subfloor, r[2], r[3]));
      }
    }
  }

  /* ---------------- interior finishes: floors, ceilings, the stair */
  if (!finished) {
    const ix0 = HOUSE.x0 + extT / 2 + GYP;
    const ix1 = HOUSE.x1 - extT / 2 - GYP;
    const iz0 = HOUSE.z0 + extT / 2 + GYP;
    const iz1 = HOUSE.z1 - extT / 2 - GYP;
    const holes = (FLOORS[1].floorOpenings ?? []).map((h) => [h.x0, h.x1, h.z0, h.z1]);
    parts.world('finish', 'oak', aaBox(ix0, ix1, LEVELS.main, LEVELS.main + 0.004, iz0, iz1), { cast: false });
    for (const r of rectMinus([ix0, ix1, iz0, iz1], holes)) {
      parts.world('finish', 'drywall', aaBox(r[0], r[1], LEVELS.main + LEVELS.mainWall - GYP, LEVELS.main + LEVELS.mainWall, r[2], r[3]));
      parts.world('finish', 'oak', aaBox(r[0], r[1], LEVELS.upper, LEVELS.upper + 0.004, r[2], r[3]), { cast: false });
    }
    parts.world('finish', 'drywall', aaBox(ix0, ix1, LEVELS.eave - GYP, LEVELS.eave, iz0, iz1));
    // the stair: 17 risers from the main floor to the upper floor
    const st = FLOORS[0].stair;
    const rise = LEVELS.upper - LEVELS.main;
    const n = Math.round(rise / 0.18);
    const r = rise / n;
    const run = (st.z1 - st.z0) / (n - 1);
    const sx0 = st.x0 + intT / 2 + GYP;
    const sx1 = st.x1 - extT / 2 - GYP;
    for (let i = 1; i < n; i++) {
      const zA = st.up < 0 ? st.z1 - i * run : st.z0 + (i - 1) * run;
      parts.world('finish', 'oak', aaBox(sx0, sx1, LEVELS.main + (i - 1) * r, LEVELS.main + i * r, zA, zA + run + 0.02));
    }
  }

  /* ---------------- roofs */
  for (const R of ROOFS) buildRoof(R);

  function buildRoof(R) {
    const ridgeX = R.ridge === 'x';
    const r0 = ridgeX ? R.x0 : R.z0;
    const r1 = ridgeX ? R.x1 : R.z1;
    const s0 = ridgeX ? R.z0 : R.x0;
    const s1 = ridgeX ? R.z1 : R.x1;
    const cs = (s0 + s1) / 2;
    const W = (s1 - s0) / 2 + extT / 2;
    const P = R.pitch;
    const cos = 1 / Math.sqrt(1 + P * P);
    const heel = 0.09;
    const map = (r, s, y) => (ridgeX ? [r, y, cs + s] : [cs - s, y, r]);
    const sideName = (sg) => (ridgeX ? (sg < 0 ? 'z0' : 'z1') : sg > 0 ? 'x0' : 'x1');
    const eave = (sg) => (R.noEave === sideName(sg) ? 0 : R.eave);
    const yc = (s) => R.base + heel + (W - Math.abs(s)) * P;
    const ridgeAxis = ridgeX ? [1, 0, 0] : [0, 0, 1];
    const spanAxis = ridgeX ? [0, 0, 1] : [1, 0, 0];
    const house = R.id === 'house';
    const trussStage = finished ? null : house ? 'trusses' : 'garageTrusses';
    const rA = r0 - extT / 2 - SH - R.rake;
    const rB = r1 + extT / 2 + SH + R.rake;
    const rm = (rA + rB) / 2;
    const rw = rB - rA;
    const topOff = 0.07 / cos; // top chord: half depth, measured vertically

    // trusses (Fink), and gable-end studs on the end trusses
    if (!finished) {
      const geos = [];
      const L = r1 - r0;
      const n = Math.round(L / FRAMING.trussSpacing);
      const yb = R.base + 0.045;
      for (let i = 0; i <= n; i++) {
        const r = r0 + 0.04 + ((L - 0.08) * i) / n;
        const eL = eave(-1);
        const eR = eave(1);
        geos.push(member(map(r, -(W + eL), yc(W + eL)), map(r, 0, yc(0)), S, 0.14, ridgeAxis, { extend: 0.03 }));
        geos.push(member(map(r, 0, yc(0)), map(r, W + eR, yc(W + eR)), S, 0.14, ridgeAxis, { extend: 0.03 }));
        geos.push(member(map(r, -W, yb), map(r, W, yb), S, 0.089, ridgeAxis));
        const T1 = [-W / 2, yc(W / 2) - 0.06];
        const T2 = [W / 2, yc(W / 2) - 0.06];
        const T0 = [0, yc(0) - 0.1];
        const B1 = [-W / 3, yb];
        const B2 = [W / 3, yb];
        for (const [p, q] of [[T1, B1], [B1, T0], [T0, B2], [B2, T2]]) geos.push(member(map(r, p[0], p[1]), map(r, q[0], q[1]), S, 0.089, ridgeAxis));
        if (i === 0 || i === n) {
          for (let s = -W + 0.4; s < W - 0.25; s += 0.4) geos.push(member(map(r, s, yb), map(r, s, yc(s) - 0.07), S, 0.089, ridgeAxis));
        }
      }
      parts.geo(trussStage, 'lumber', merge(geos));
    }

    for (const sg of [-1, 1]) {
      const e = eave(sg);
      const se = sg * (W + e);
      // roof deck (OSB) and shingles, UVs along ridge / down the slope
      const ys = (s) => yc(s) + topOff + 0.008 / cos;
      if (!finished) parts.geo('roofDeck', 'osb', slabUV(map(rm, 0, ys(0)), map(rm, se, ys(se)), rw, 0.016, ridgeAxis, { extend: 0.02 }));
      const ysh = (s) => yc(s) + topOff + 0.024 / cos;
      parts.geo(finished ? null : 'shingles', 'shingle', slabUV(map(rm, 0, ysh(0)), map(rm, se + sg * 0.03, ysh(se + sg * 0.03)), rw + 0.06, 0.014, ridgeAxis, { extend: 0.03 }));
      if (e > 0.05) {
        const tr = finished ? null : 'trim';
        // fascia + gutter along the eave
        const fy = ys(se) - 0.09;
        parts.geo(tr, 'trim', member(map(rA - 0.02, se + sg * 0.012, fy), map(rB + 0.02, se + sg * 0.012, fy), 0.025, 0.2, spanAxis));
        parts.geo(tr, 'gutter', member(map(rA, se + sg * 0.09, fy - 0.01), map(rB, se + sg * 0.09, fy - 0.01), 0.12, 0.12, spanAxis), { cast: false });
        // soffit from the cladding to the fascia
        const sIn = W + 0.14;
        if (e > 0.16) {
          const sy = yc(W + e) - topOff - 0.012;
          parts.geo(tr, 'trim', member(map(rA, sg * (sIn + W + e) / 2, sy), map(rB, sg * (sIn + W + e) / 2, sy), e - 0.14 + 0.02, 0.016, spanAxis));
        }
        // downspouts at both ends of the gutter
        for (const r of [r0 + 0.3, r1 - 0.3]) {
          const sx = sg * (W + 0.19);
          parts.geo(tr, 'gutter', member(map(r, sx, fy - 0.05), map(r, sx, 0.05), 0.07, 0.09, spanAxis), { cast: false });
          parts.geo(tr, 'gutter', member(map(r, sx, fy - 0.03), map(r, se + sg * 0.09, fy - 0.03), 0.07, 0.07, ridgeAxis), { cast: false });
        }
      }
      // rake boards up the gable edges
      for (const r of [rA - 0.012, rB + 0.012]) {
        parts.geo(finished ? null : 'trim', 'trim', member(map(r, 0, ys(0) - 0.05), map(r, se, ys(se) - 0.05), 0.025, 0.2, ridgeAxis, { extend: 0.02 }));
      }
    }
    // ridge cap
    const yr = yc(0) + topOff + 0.04 / cos;
    parts.geo(finished ? null : 'shingles', 'shingle', member(map(rA, 0, yr), map(rB, 0, yr), 0.32, 0.035, spanAxis));

    // gable ends: sheathing, then siding, as a pentagon up to the underside of the roof deck
    const yTop = (s) => yc(s) + topOff;
    const pent = [[-W, R.base], [W, R.base], [W, yTop(W)], [0, yTop(0)], [-W, yTop(W)]];
    const toWorld = new Matrix4();
    if (ridgeX) toWorld.makeTranslation(0, 0, cs);
    else toWorld.makeRotationY(-Math.PI / 2).premultiply(new Matrix4().makeTranslation(cs, 0, 0));
    for (const [rEnd, dir] of [[r0 - extT / 2, -1], [r1 + extT / 2, 1]]) {
      if (!finished) {
        const gS = prism(pent, dir > 0 ? rEnd : rEnd - SH, SH).applyMatrix4(toWorld);
        parts.geo('sheathing', 'osb', gS);
      }
      const inset = 0.02;
      const pentS = pent.map(([s, y]) => [s * (1 + (SH + SIDING) / W), y]);
      pentS[0][1] = pentS[1][1] = R.base - (house ? 0.02 : 0);
      const gC = prism(pentS.map(([s, y]) => [s, y - inset]), dir > 0 ? rEnd + SH : rEnd - SH - SIDING, SIDING).applyMatrix4(toWorld);
      parts.geo(finished ? null : 'siding', 'siding', worldUVGable(gC, ridgeX));
    }
  }

  function worldUVGable(g, ridgeX) {
    // siding courses horizontal: u along the face, v = height
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, ridgeX ? pos.getZ(i) : pos.getX(i), pos.getY(i));
    uv.needsUpdate = true;
    return g;
  }

  /* ---------------- trim bands: frieze at the brick line, corner boards on the siding */
  {
    const tr = finished ? null : 'siding';
    const o = extT / 2 + SH;
    const out = o + BRICK_GAP + BRICK + 0.03;
    const y = LEVELS.brickTop;
    parts.world(tr, 'trim', aaBox(HOUSE.x0 - out, HOUSE.x1 + out, y - 0.05, y + 0.1, HOUSE.z1 + o, HOUSE.z1 + out));
    parts.world(tr, 'trim', aaBox(HOUSE.x0 - out, HOUSE.x1 + out, y - 0.05, y + 0.1, HOUSE.z0 - out, HOUSE.z0 - o));
    parts.world(tr, 'trim', aaBox(HOUSE.x0 - out, HOUSE.x0 - o, y - 0.05, y + 0.1, HOUSE.z0 - o, HOUSE.z1 + o));
    parts.world(tr, 'trim', aaBox(HOUSE.x1 + o, HOUSE.x1 + out, y - 0.05, y + 0.1, HOUSE.z0 - o, HOUSE.z1 + o));
    const c = o + SIDING;
    for (const [x, z] of [[HOUSE.x0, HOUSE.z0], [HOUSE.x1, HOUSE.z0], [HOUSE.x0, HOUSE.z1], [HOUSE.x1, HOUSE.z1]]) {
      const sx = Math.sign(x);
      const sz = Math.sign(z);
      parts.world(tr, 'trim', aaBox(x + sx * c - 0.06, x + sx * c + 0.06, y, LEVELS.eave + 0.06, z + sz * c - 0.06, z + sz * c + 0.06));
    }
  }

  /* ---------------- front porch + walk + driveway (landscape stage) */
  {
    const ls = finished ? null : 'landscape';
    const P = PORCH;
    parts.world(ls, 'concrete', aaBox(P.x0, P.x1, 0, P.top, P.z0, P.z1));
    const n = Math.ceil(P.top / 0.19);
    const r = P.top / n;
    for (let i = 1; i < n; i++) {
      parts.world(ls, 'concrete', aaBox(P.x0 + 0.15, P.x1 - 0.15, 0, P.top - i * r, P.z1, P.z1 + i * P.stepRun));
    }
    const zWalk0 = P.z1 + (n - 1) * P.stepRun;
    parts.world(ls, 'pavers', aaBox(P.x0 + 0.15, GARAGE_PLAN.x0 + 0.35, 0, 0.03, zWalk0, zWalk0 + 1.3), { cast: false });
    parts.world(ls, 'pavers', aaBox(GARAGE_PLAN.x0 + 0.35, GARAGE_PLAN.x1 - 0.3, 0, 0.03, GARAGE_PLAN.z1 + 0.1, 14.6), { cast: false });
  }

  /* ---------------- turn the buckets into meshes */
  const stages = new Map();
  const getStage = (name) => {
    if (!stages.has(name)) stages.set(name, new Stage(name));
    return stages.get(name);
  };
  for (const b of parts.buckets.values()) {
    const mat = M[b.mat];
    let mesh;
    if (b.kind === 'inst') {
      mesh = boxes(mat, b.items, { cast: b.cast, receive: b.receive });
    } else if (b.kind === 'world') {
      mesh = new Mesh(merge(b.items.map(recGeometry)), mat);
    } else {
      const meshesIn = b.items.filter((g) => g.isMesh);
      const geos = b.items.filter((g) => !g.isMesh);
      if (meshesIn.length) {
        mesh = new Group();
        meshesIn.forEach((m) => mesh.add(m));
      } else {
        mesh = new Mesh(merge(geos), mat);
      }
    }
    if (mesh.isMesh) {
      mesh.castShadow = b.cast && !mat.transparent;
      mesh.receiveShadow = b.receive;
      if (b.order) mesh.renderOrder = b.order;
    }
    if (b.stage && !finished) getStage(b.stage).add(mesh);
    group.add(mesh);
  }

  const stageList = [...stages.values()];
  const glazeK = { value: 0 };

  return {
    group,
    materials: M,
    stages: stageList,
    /** Progress the build to master progress p; `light` = interior light level 0..1. */
    update(p, light = 1) {
      for (const s of stageList) s.update(p);
      const g = stageK('glaze', p);
      glazeK.value = g;
      const glassIn = Math.min(1, g * 2);
      const lit = Math.max(0, g * 2 - 1);
      M.glassClear.opacity = 0.16 * glassIn;
      M.glassGlow.emissiveIntensity = lit * (0.3 + 1.1 * light);
      setAll(M.coach, 'emissiveIntensity', lit * (1.5 + 5 * light));
      return g;
    },
    /** Neighbours: windows follow the street's lit-window level. */
    setGlow(k) {
      M.glassGlow.emissiveIntensity = 0.3 + 1.0 * k;
      M.glassDim.emissiveIntensity = 0.12 + 0.4 * k;
      M.coach.emissiveIntensity = 1 + 4 * k;
    },
    glazeK,
  };
}

/** Axis-aligned rectangle [x0, x1, z0, z1] minus holes (each fully inside or clipped to it). */
export function rectMinus(r, holes) {
  let rects = [r];
  for (const h of holes) {
    const next = [];
    for (const q of rects) {
      const hx0 = Math.max(q[0], h[0]);
      const hx1 = Math.min(q[1], h[1]);
      const hz0 = Math.max(q[2], h[2]);
      const hz1 = Math.min(q[3], h[3]);
      if (hx0 >= hx1 || hz0 >= hz1) { next.push(q); continue; }
      if (hx0 > q[0]) next.push([q[0], hx0, q[2], q[3]]);
      if (hx1 < q[1]) next.push([hx1, q[1], q[2], q[3]]);
      if (hz0 > q[2]) next.push([hx0, hx1, q[2], hz0]);
      if (hz1 < q[3]) next.push([hx0, hx1, hz1, q[3]]);
    }
    rects = next;
  }
  return rects;
}
