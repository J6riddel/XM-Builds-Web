/**
 * THE BLUEPRINT — the floor plan drawn on the ground in glowing brand-gold
 * lines, generated from floorplan.js: wall faces with poché, windows, door
 * swings, the sliding patio door, the stair, dimension strings and room labels.
 *
 * Each line carries its own start/end "pen time", so the plan draws itself as
 * the master progress advances (and un-draws when scrolling back). The main
 * plan rides up on the slab as the foundation is poured; the upper plan draws
 * itself on the second-floor deck before those walls go up.
 */
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Group, LinearFilter, MathUtils, Mesh,
  MeshBasicMaterial, PlaneGeometry, ShaderMaterial, SRGBColorSpace,
} from 'three';
import { FLOORS, GARAGE_PLAN, DECK, DIMENSIONS, LEVELS, FRAMING, HOUSE } from './floorplan.js';
import { GOLD, stageK, STAGES } from './rise.js';
import { wallFrame, outSign } from './geom.js';

const LINE_COLOR = GOLD.clone().multiplyScalar(2.4);
const FILL_COLOR = GOLD.clone().multiplyScalar(0.55);

/* ---------------------------------------------------------- line shader */
const vertexShader = /* glsl */ `
  attribute float aU;
  attribute vec2 aT;
  attribute vec2 aDash;
  varying float vU;
  varying vec2 vT;
  varying vec2 vDash;
  void main() {
    vU = aU; vT = aT; vDash = aDash;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const fragmentShader = /* glsl */ `
  uniform float uDraw;
  uniform float uFade;
  uniform vec3 uColor;
  varying float vU;
  varying vec2 vT;
  varying vec2 vDash;
  void main() {
    float local = clamp((uDraw - vT.x) / max(vT.y - vT.x, 1e-4), 0.0, 1.0);
    if (local <= 0.0 || vU > local) discard;
    if (vDash.x > 0.0 && fract(vU * vDash.y / vDash.x) > 0.55) discard;
    // the pen tip glows brighter while it is still moving
    float tip = (1.0 - smoothstep(0.0, 0.08, local - vU)) * step(local, 0.999);
    gl_FragColor = vec4(uColor * (1.0 + 2.5 * tip), uFade);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function lineMaterial(color) {
  return new ShaderMaterial({
    uniforms: { uDraw: { value: 0 }, uFade: { value: 1 }, uColor: { value: color.clone() } },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    fog: false,
  });
}

/** Collects flat quads: strokes along a → b (with pen timing) or filled rectangles. */
class Strokes {
  constructor() {
    this.pos = [];
    this.u = [];
    this.t = [];
    this.dash = [];
    this.idx = [];
  }
  quad(c, us, t, dash) {
    const base = this.pos.length / 3;
    for (const [x, z] of c) this.pos.push(x, 0, z);
    this.u.push(...us);
    for (let i = 0; i < 4; i++) {
      this.t.push(t[0], t[1]);
      this.dash.push(dash[0], dash[1]);
    }
    this.idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  }
  /** a stroke of width w from a to b, drawn between pen times t0 → t1 */
  line(a, b, w, t0, t1, dashPeriod = 0) {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 1e-4) return;
    const nx = (-dz / len) * (w / 2);
    const nz = (dx / len) * (w / 2);
    // extend by half the width so corners close
    const ex = (dx / len) * (w / 2);
    const ez = (dz / len) * (w / 2);
    const A = [a[0] - ex, a[1] - ez];
    const B = [b[0] + ex, b[1] + ez];
    this.quad([[A[0] + nx, A[1] + nz], [A[0] - nx, A[1] - nz], [B[0] + nx, B[1] + nz], [B[0] - nx, B[1] - nz]], [0, 0, 1, 1], [t0, t1], [dashPeriod, len]);
  }
  /** polyline with pen time spread along it */
  poly(pts, w, t0, t1) {
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      this.line(pts[i - 1], pts[i], w, t0 + ((t1 - t0) * acc) / total, t0 + ((t1 - t0) * (acc + l)) / total);
      acc += l;
    }
  }
  /** a filled quad given 4 corners (a0 a1 along one edge, b0 b1 the opposite), revealed along a → b */
  fill(a0, a1, b0, b1, t0, t1) {
    this.quad([a0, a1, b0, b1], [0, 0, 1, 1], [t0, t1], [0, 1]);
  }
  mesh(mat) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('aU', new Float32BufferAttribute(this.u, 1));
    g.setAttribute('aT', new Float32BufferAttribute(this.t, 2));
    g.setAttribute('aDash', new Float32BufferAttribute(this.dash, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    const m = new Mesh(g, mat);
    m.frustumCulled = false;
    m.renderOrder = 4;
    return m;
  }
}

/* ---------------------------------------------------------- labels */
function labelTexture(text, { size = 96, weight = 600, spacing = 0.14 } = {}) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const font = `${weight} ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  g.font = font;
  if ('letterSpacing' in g) g.letterSpacing = `${size * spacing}px`;
  const w = Math.ceil(g.measureText(text).width + size * 0.6);
  c.width = w;
  c.height = Math.ceil(size * 1.3);
  g.font = font;
  if ('letterSpacing' in g) g.letterSpacing = `${size * spacing}px`;
  g.fillStyle = '#fff';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.fillText(text, w / 2 + size * spacing * 0.5, c.height / 2);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearFilter;
  t.generateMipmaps = false;
  return { tex: t, aspect: c.width / c.height };
}

function label(text, x, z, h, rotY = 0, color = GOLD.clone().multiplyScalar(1.7)) {
  const { tex, aspect } = labelTexture(text);
  const mat = new MeshBasicMaterial({
    map: tex, color, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, fog: false,
  });
  const m = new Mesh(new PlaneGeometry(h * aspect, h).rotateX(-Math.PI / 2), mat);
  m.rotation.y = rotY;
  m.position.set(x, 0.002, z);
  m.renderOrder = 5;
  return m;
}

/* ---------------------------------------------------------- plan drawing */
const fmt = (m) => `${m.toFixed(2)} m`;

function drawWalls(S, F, centre, { tExt = [0, 0.42], tInt = [0.42, 0.62], tSym = [0.6, 0.82], fills }) {
  const ext = FRAMING.ext;
  const int = FRAMING.int;
  const wFace = 0.045;
  const wInt = 0.032;
  const wSym = 0.022;

  const walls = [
    ...F.exterior.map((W, i) => ({ W, t: ext, exterior: true, i, n: F.exterior.length })),
    ...(F.interior ?? []).map((W, i) => ({ W, t: int, exterior: false, i, n: F.interior.length })),
  ];
  for (const { W, t, exterior, i, n } of walls) {
    const f = wallFrame(W.a, W.b);
    const range = exterior ? tExt : tInt;
    const span = range[1] - range[0];
    const t0 = range[0] + (span * i) / n;
    const t1 = t0 + (span / n) * (exterior ? 1.25 : 1.6);
    const s = exterior ? outSign(f, centre) : 1;
    const onExt = (p) => Math.abs(p[0] - HOUSE.x0) < 1e-3 || Math.abs(p[0] - HOUSE.x1) < 1e-3 || Math.abs(p[1] - HOUSE.z0) < 1e-3 || Math.abs(p[1] - HOUSE.z1) < 1e-3;
    const trimA = !exterior && onExt(W.a) ? ext / 2 : 0;
    const trimB = !exterior && onExt(W.b) ? ext / 2 : 0;
    const ops = [...W.openings].sort((p, q) => p.at - q.at);
    for (const side of [-1, 1]) {
      const v = (side * t) / 2;
      const outer = exterior && side === s;
      // exterior: outer face runs past the corner, inner face stops short of it
      const u0 = exterior ? (outer ? -t / 2 : t / 2) : trimA;
      const u1 = exterior ? f.len + (outer ? t / 2 : -t / 2) : f.len - trimB;
      let u = u0;
      const segs = [];
      for (const o of ops) {
        segs.push([u, o.at - o.w / 2]);
        u = o.at + o.w / 2;
      }
      segs.push([u, u1]);
      for (const [a, b] of segs) {
        if (b - a < 1e-3) continue;
        const ta = t0 + (t1 - t0) * ((a - u0) / (u1 - u0));
        const tb = t0 + (t1 - t0) * ((b - u0) / (u1 - u0));
        S.line(f.at(a, v), f.at(b, v), exterior ? wFace : wInt, ta, tb);
      }
    }
    // poché fill between the faces
    if (fills) {
      let u = exterior ? -t / 2 : trimA;
      const uEnd = exterior ? f.len + t / 2 : f.len - trimB;
      const solid = [];
      for (const o of ops) {
        solid.push([u, o.at - o.w / 2]);
        u = o.at + o.w / 2;
      }
      solid.push([u, uEnd]);
      for (const [a, b] of solid) {
        if (b - a < 1e-3) continue;
        fills.fill(f.at(a, -t / 2), f.at(a, t / 2), f.at(b, -t / 2), f.at(b, t / 2), t0, t1);
      }
    }
    // opening symbols
    for (const o of ops) {
      const L = o.at - o.w / 2;
      const R = o.at + o.w / 2;
      const ts = tSym[0] + (tSym[1] - tSym[0]) * ((i + o.at / f.len) / n) * 0.7;
      const te = ts + (tSym[1] - tSym[0]) * 0.3;
      // jambs
      S.line(f.at(L, -t / 2), f.at(L, t / 2), wSym, ts, ts + 0.02);
      S.line(f.at(R, -t / 2), f.at(R, t / 2), wSym, ts, ts + 0.02);
      if (o.type === 'window') {
        for (const v of [-t / 2, 0, t / 2]) S.line(f.at(L, v), f.at(R, v), wSym * (v === 0 ? 1 : 0.7), ts, te);
      } else if (o.type === 'patio') {
        S.line(f.at(L, -0.02), f.at(o.at + 0.05, -0.02), wSym, ts, te);
        S.line(f.at(o.at - 0.05, 0.02), f.at(R, 0.02), wSym, ts, te);
      } else if (o.type === 'garage') {
        S.line(f.at(L, 0), f.at(R, 0), wSym, ts, te, 0.25);
      } else if (o.type === 'door') {
        // leaf + quarter-circle swing; exterior doors swing in
        const dir = exterior ? -s : o.swing ?? 1;
        const hinge = f.at(L, (dir * t) / 2);
        const tip = f.at(L, (dir * t) / 2 + dir * o.w);
        S.line(hinge, tip, wSym, ts, ts + (te - ts) * 0.35);
        const arc = [];
        for (let k = 0; k <= 16; k++) {
          const ang = (k / 16) * (Math.PI / 2);
          arc.push(f.at(L + Math.sin(ang) * o.w, (dir * t) / 2 + dir * Math.cos(ang) * o.w));
        }
        S.poly(arc, wSym * 0.8, ts + (te - ts) * 0.35, te);
      }
    }
  }
  for (const G of F.guards ?? []) {
    const f = wallFrame(G.a, G.b);
    S.line(f.at(0, -int / 2), f.at(f.len, -int / 2), wSym, tInt[0], tInt[1]);
    S.line(f.at(0, int / 2), f.at(f.len, int / 2), wSym, tInt[0], tInt[1]);
  }
}

function drawStair(S, st, [t0, t1], arrow) {
  const n = 16;
  const run = (st.z1 - st.z0) / n;
  const w = 0.02;
  S.line([st.x0, st.z0], [st.x0, st.z1], w, t0, t1);
  for (let i = 0; i <= n; i++) {
    const z = st.z0 + i * run;
    const tt = t0 + ((t1 - t0) * i) / n;
    S.line([st.x0 + 0.05, z], [st.x1 - 0.05, z], w * 0.8, tt, tt + (t1 - t0) * 0.15);
  }
  if (arrow) {
    const cx = (st.x0 + st.x1) / 2;
    const zA = st.up < 0 ? st.z1 - 0.2 : st.z0 + 0.2;
    const zB = st.up < 0 ? st.z0 + 0.4 : st.z1 - 0.4;
    S.line([cx, zA], [cx, zB], w * 1.2, t0, t1);
    const d = st.up < 0 ? 1 : -1;
    S.line([cx, zB], [cx - 0.18, zB + d * 0.28], w * 1.2, t1 - 0.02, t1);
    S.line([cx, zB], [cx + 0.18, zB + d * 0.28], w * 1.2, t1 - 0.02, t1);
  }
}

function drawDimension(S, labels, D, [t0, t1]) {
  const f = wallFrame(D.a, D.b);
  const o = D.offset;
  const sg = Math.sign(o);
  const w = 0.022;
  const a = f.at(0, o);
  const b = f.at(f.len, o);
  // extension lines from just off the wall to past the dimension line
  S.line(f.at(0, sg * 0.35), f.at(0, o + sg * 0.25), w * 0.8, t0, t0 + 0.04);
  S.line(f.at(f.len, sg * 0.35), f.at(f.len, o + sg * 0.25), w * 0.8, t0, t0 + 0.04);
  S.line(a, b, w, t0 + 0.02, t1);
  // architectural ticks
  for (const u of [0, f.len]) {
    const p = f.at(u, o);
    const k = 0.16;
    S.line([p[0] - (f.ux + f.nx) * k, p[1] - (f.uz + f.nz) * k], [p[0] + (f.ux + f.nx) * k, p[1] + (f.uz + f.nz) * k], w * 1.3, t1 - 0.03, t1);
  }
  const mid = f.at(f.len / 2, o + sg * 0.32);
  const along = Math.abs(f.ux) > Math.abs(f.uz);
  labels.push(label(fmt(f.len), mid[0], mid[1], 0.36, along ? 0 : Math.PI / 2));
}

function rectLines(S, x0, x1, z0, z1, w, t0, t1, dash = 0) {
  const pts = [[x0, z1], [x1, z1], [x1, z0], [x0, z0], [x0, z1]];
  for (let i = 0; i < 4; i++) S.line(pts[i], pts[i + 1], w, t0 + ((t1 - t0) * i) / 4, t0 + ((t1 - t0) * (i + 1)) / 4, dash);
}

/* ---------------------------------------------------------- build */
export function buildBlueprint() {
  const group = new Group();
  group.name = 'blueprint';
  const centre = [(HOUSE.x0 + HOUSE.x1) / 2, (HOUSE.z0 + HOUSE.z1) / 2];
  const gCentre = [(GARAGE_PLAN.x0 + GARAGE_PLAN.x1) / 2, (GARAGE_PLAN.z0 + GARAGE_PLAN.z1) / 2];

  // main floor plan: rides up onto the slab
  const mainG = new Group();
  const mainS = new Strokes();
  const mainF = new Strokes();
  drawWalls(mainS, FLOORS[0], centre, { fills: mainF });
  drawStair(mainS, FLOORS[0].stair, [0.66, 0.84], true);
  const mainMat = lineMaterial(LINE_COLOR);
  const mainFill = lineMaterial(FILL_COLOR);
  mainG.add(mainF.mesh(mainFill), mainS.mesh(mainMat));
  const mainLabels = FLOORS[0].rooms.filter((r) => r.name !== 'GARAGE').map((r) => label(r.name, r.at[0], r.at[1], r.small ? 0.26 : 0.4));
  mainLabels.forEach((l) => mainG.add(l));
  group.add(mainG);

  // site: garage outline, deck (dashed), dimension strings — stays near grade
  const siteG = new Group();
  const siteS = new Strokes();
  const siteF = new Strokes();
  drawWalls(siteS, { exterior: GARAGE_PLAN.exterior }, gCentre, { tExt: [0.3, 0.55], tSym: [0.55, 0.75], fills: siteF });
  const dimLabels = [];
  DIMENSIONS.forEach((D, i) => drawDimension(siteS, dimLabels, D, [0.78 + i * 0.04, 0.9 + i * 0.03]));
  const siteMat = lineMaterial(LINE_COLOR);
  const siteFill = lineMaterial(FILL_COLOR);
  siteG.add(siteF.mesh(siteFill), siteS.mesh(siteMat));
  const garageRoom = FLOORS[0].rooms.find((r) => r.name === 'GARAGE');
  const siteLabels = [...dimLabels];
  if (garageRoom) siteLabels.push(label('GARAGE', garageRoom.at[0], garageRoom.at[1], 0.4));
  siteLabels.forEach((l) => siteG.add(l));
  group.add(siteG);

  // the deck: dashed outline + label; drawn with the plan, and again before the deck is built
  const deckG = new Group();
  const deckS = new Strokes();
  rectLines(deckS, DECK.x0, DECK.x1, DECK.z1, DECK.z0, 0.03, 0.0, 1.0, 0.35);
  const st = DECK.stairs;
  const nR = Math.round(DECK.top / st.riser);
  rectLines(deckS, st.at - st.w / 2, st.at + st.w / 2, DECK.z1 - (nR - 1) * st.run, DECK.z1, 0.025, 0.5, 1.0, 0.3);
  const deckMat = lineMaterial(LINE_COLOR);
  deckG.add(deckS.mesh(deckMat));
  const deckLabel = label('DECK', (DECK.x0 + DECK.x1) / 2, (DECK.z0 + DECK.z1) / 2, 0.4);
  const deckDims = label(`${(DECK.x1 - DECK.x0).toFixed(2)} × ${(DECK.z0 - DECK.z1).toFixed(2)} m`, (DECK.x0 + DECK.x1) / 2, (DECK.z0 + DECK.z1) / 2 + 0.55, 0.26);
  deckG.add(deckLabel, deckDims);
  deckG.position.y = 0.03;
  group.add(deckG);

  // upper floor plan: drawn on the second-floor deck
  const upG = new Group();
  const upS = new Strokes();
  const upF = new Strokes();
  drawWalls(upS, FLOORS[1], centre, { tExt: [0, 0.45], tInt: [0.35, 0.75], tSym: [0.6, 0.9], fills: upF });
  for (const h of FLOORS[1].floorOpenings ?? []) {
    rectLines(upS, h.x0, h.x1, h.z0, h.z1, 0.022, 0.6, 0.9);
    upS.line([h.x0, h.z0], [h.x1, h.z1], 0.018, 0.8, 0.95);
    upS.line([h.x1, h.z0], [h.x0, h.z1], 0.018, 0.8, 0.95);
  }
  const upMat = lineMaterial(LINE_COLOR);
  const upFill = lineMaterial(FILL_COLOR);
  upG.add(upF.mesh(upFill), upS.mesh(upMat));
  const upLabels = FLOORS[1].rooms.map((r) => label(r.name, r.at[0], r.at[1], r.small ? 0.26 : 0.38));
  upLabels.forEach((l) => upG.add(l));
  upG.position.y = LEVELS.upper + 0.006;
  group.add(upG);

  const setLabels = (list, o) => list.forEach((l) => {
    l.material.opacity = o;
    l.visible = o > 0.001;
  });
  const lin = (p, a, b) => MathUtils.clamp((p - a) / (b - a), 0, 1);
  const fadeOut = (p, a, b) => 1 - MathUtils.smoothstep(p, a, b);

  return {
    group,
    update(p) {
      const draw = lin(p, STAGES.plan.p[0], STAGES.plan.p[1]);
      const labelsIn = stageK('planLabels', p);
      // the plan rides up with the foundation and slab
      const rideMain = MathUtils.smoothstep(p, STAGES.foundation.p[0], STAGES.slab.p[1]);
      const rideSite = stageK('slab', p);
      mainG.position.y = 0.03 + (LEVELS.main + 0.006 - 0.03) * rideMain;
      siteG.position.y = 0.03 + (LEVELS.garage + 0.006 - 0.03) * rideSite;

      // main plan fades as the walls rise out of it
      const mainFade = fadeOut(p, STAGES.frameMain.p[0] + 0.02, STAGES.frameMainInt.p[1]);
      mainMat.uniforms.uDraw.value = draw;
      mainFill.uniforms.uDraw.value = draw;
      mainMat.uniforms.uFade.value = mainFade;
      mainFill.uniforms.uFade.value = mainFade * 0.35;
      mainG.visible = draw > 0 && mainFade > 0;
      setLabels(mainLabels, labelsIn * fadeOut(p, STAGES.footings.p[0] + 0.01, STAGES.slab.p[1] + 0.01));

      const siteFade = fadeOut(p, STAGES.frameGarage.p[0], STAGES.frameGarage.p[1]);
      siteMat.uniforms.uDraw.value = draw;
      siteFill.uniforms.uDraw.value = draw;
      // dimension strings go once the footings are in; the garage outline stays until its walls rise
      siteMat.uniforms.uFade.value = siteFade;
      siteFill.uniforms.uFade.value = siteFade * 0.35;
      siteG.visible = draw > 0 && siteFade > 0;
      setLabels(siteLabels, labelsIn * fadeOut(p, STAGES.footings.p[0] + 0.01, STAGES.slab.p[1]));

      // deck outline: with the plan, then fades; redrawn just before the deck is built
      const deckDraw = Math.max(draw, lin(p, STAGES.deckFootings.p[0] - 0.02, STAGES.deckFootings.p[0]));
      const deckFade = p < 0.4 ? fadeOut(p, STAGES.footings.p[1], STAGES.slab.p[1] + 0.02) : fadeOut(p, STAGES.deckJoists.p[1], STAGES.decking.p[1]);
      deckMat.uniforms.uDraw.value = deckDraw;
      deckMat.uniforms.uFade.value = deckFade;
      deckG.visible = deckDraw > 0 && deckFade > 0;
      const deckLabelsIn = p < 0.4 ? labelsIn : lin(p, STAGES.deckFootings.p[0] - 0.015, STAGES.deckFootings.p[0]);
      setLabels([deckLabel, deckDims], deckLabelsIn * deckFade);

      // upper floor plan
      const up = lin(p, STAGES.upperPlan.p[0], STAGES.upperPlan.p[1]);
      const upFade = fadeOut(p, STAGES.frameUpper.p[0] + 0.012, STAGES.frameUpperInt.p[1]);
      upMat.uniforms.uDraw.value = up;
      upFill.uniforms.uDraw.value = up;
      upMat.uniforms.uFade.value = upFade;
      upFill.uniforms.uFade.value = upFade * 0.35;
      upG.visible = up > 0 && upFade > 0;
      setLabels(upLabels, MathUtils.smoothstep(up, 0.5, 1) * upFade);
    },
  };
}
