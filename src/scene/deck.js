/**
 * THE DECK — built in chapter 04 from the DECK data in floorplan.js:
 * sonotube footings → posts + beam → ledger + joists at 400 → decking →
 * stairs → railing with lit post caps.
 */
import { BoxGeometry, Color, CylinderGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { DECK } from './floorplan.js';
import { Stage, setAll } from './rise.js';
import { aaBox, boxes, member, merge, worldUV } from './geom.js';
import { tex } from './textures.js';

const BOARD_COLOURS = { cedar: '#b9805a', composite: '#7b6a5c' };

function mergedBoxes(list) {
  return merge(
    list.map((t) => {
      const g = new BoxGeometry(...t.s);
      if (t.ry) g.rotateY(t.ry);
      g.translate(...t.p);
      return worldUV(g);
    })
  );
}

export function buildDeck() {
  const D = DECK;
  const group = new Group();
  group.name = 'deck';

  const boardColour = BOARD_COLOURS[D.material] ?? BOARD_COLOURS.cedar;
  const M = {
    concrete: new MeshStandardMaterial({ map: tex.concrete([0.5, 0.5]), color: '#c8c1b6', roughness: 0.9 }),
    pt: new MeshStandardMaterial({ map: tex.lumber(), color: '#c9c09a', roughness: 0.85 }), // pressure-treated framing
    board: new MeshStandardMaterial({ map: tex.deckBoard(), color: boardColour, roughness: 0.7 }),
    metal: new MeshStandardMaterial({ color: '#17171a', roughness: 0.45, metalness: 0.5 }),
    cap: new MeshStandardMaterial({ color: '#000', emissive: new Color('#ffc58a'), emissiveIntensity: 0 }),
    pavers: new MeshStandardMaterial({ map: tex.pavers('#9a9186'), roughness: 0.85 }),
  };

  const top = D.top;
  const jTop = top - D.board.t;
  const jBot = jTop - D.joist.d;
  const bTop = jBot;
  const bBot = bTop - D.beam.d;
  const zBeam = D.z1 + D.beam.inset;
  const L = D.x1 - D.x0;
  const S = D.joist.w;

  // ---- footings + posts under the beam
  const nPosts = Math.max(2, Math.ceil((L - 0.6) / D.footing.spacing) + 1);
  const postX = Array.from({ length: nPosts }, (_, i) => D.x0 + 0.3 + ((L - 0.6) * i) / (nPosts - 1));
  const foot = new Group();
  const tube = new CylinderGeometry(D.footing.dia / 2, D.footing.dia / 2, D.footing.top + 0.05, 20);
  postX.forEach((x) => {
    const m = new Mesh(tube, M.concrete);
    m.position.set(x, (D.footing.top - 0.05) / 2, zBeam);
    m.castShadow = m.receiveShadow = true;
    foot.add(m);
  });
  // stair landing pad
  const nR = Math.round(top / D.stairs.riser);
  const riser = top / nR;
  const run = D.stairs.run;
  const sz1 = D.z1 - (nR - 1) * run;
  const pad = new Mesh(mergedBoxes([aaBox(D.stairs.at - D.stairs.w / 2 - 0.3, D.stairs.at + D.stairs.w / 2 + 0.3, -0.02, 0.04, sz1 - 1.0, sz1 + 0.02)]), M.pavers);
  pad.receiveShadow = true;
  foot.add(pad);

  const frame = [];
  const p = D.post;
  for (const x of postX) frame.push(aaBox(x - p / 2, x + p / 2, D.footing.top, bBot, zBeam - p / 2, zBeam + p / 2));
  frame.push(aaBox(D.x0 + 0.04, D.x1 - 0.04, bBot, bTop, zBeam - D.beam.w / 2, zBeam + D.beam.w / 2));

  // ---- ledger, rims and joists at 400 centres
  const joists = [];
  joists.push(aaBox(D.x0, D.x1, jBot, jTop, D.z0 - S, D.z0)); // ledger
  joists.push(aaBox(D.x0, D.x1, jBot, jTop, D.z1, D.z1 + S)); // outer rim
  for (let x = D.x0; x <= D.x1 - S + 1e-6; x += D.joist.spacing) joists.push(aaBox(x, x + S, jBot, jTop, D.z1 + S, D.z0 - S));
  joists.push(aaBox(D.x1 - S, D.x1, jBot, jTop, D.z1 + S, D.z0 - S));

  // ---- decking boards (run along x, laid from the house outwards) + fascia
  const boards = [];
  const pitch = D.board.w + D.board.gap;
  for (let z = D.z0 - 0.003; z - D.board.w > D.z1 - 0.03; z -= pitch) {
    boards.push(aaBox(D.x0 - 0.03, D.x1 + 0.03, jTop, top, z - D.board.w, z));
  }
  const fasciaT = 0.02;
  boards.push(aaBox(D.x0 - 0.03, D.x1 + 0.03, jBot - 0.02, jTop, D.z1 - 0.03 - fasciaT, D.z1 - 0.03)); // outer fascia
  boards.push(aaBox(D.x0 - 0.03 - fasciaT, D.x0 - 0.03, jBot - 0.02, jTop, D.z1 - 0.05, D.z0)); // side fascia
  boards.push(aaBox(D.x1 + 0.03, D.x1 + 0.03 + fasciaT, jBot - 0.02, jTop, D.z1 - 0.05, D.z0));

  // ---- stairs: three stringers, treads of two boards
  const sx0 = D.stairs.at - D.stairs.w / 2;
  const sx1 = D.stairs.at + D.stairs.w / 2;
  const stringers = [];
  for (const x of [sx0 + 0.02, D.stairs.at, sx1 - 0.02]) {
    stringers.push(member([x, top - 0.12, D.z1 - 0.02], [x, 0.02, sz1 - run * 0.6], 0.038, 0.235, [1, 0, 0]));
  }
  const treads = [];
  for (let i = 1; i < nR; i++) {
    const y = top - i * riser;
    const z = D.z1 - (i - 1) * run;
    treads.push(aaBox(sx0 - 0.02, sx1 + 0.02, y - D.board.t, y, z - run - 0.01, z - run / 2 - 0.002));
    treads.push(aaBox(sx0 - 0.02, sx1 + 0.02, y - D.board.t, y, z - run / 2, z + 0.01));
  }

  // ---- railing: posts, caps with lights, rails, black balusters
  const R = D.railing;
  const rails = [];
  const caps = [];
  const balusters = [];
  const postS = 0.09;
  const edges = [
    { a: [D.x0 + 0.05, D.z0 - 0.06], b: [D.x0 + 0.05, D.z1 + 0.05] },
    { a: [D.x1 - 0.05, D.z0 - 0.06], b: [D.x1 - 0.05, D.z1 + 0.05] },
    { a: [D.x0 + 0.05, D.z1 + 0.05], b: [sx0 - 0.05, D.z1 + 0.05] },
    { a: [sx1 + 0.05, D.z1 + 0.05], b: [D.x1 - 0.05, D.z1 + 0.05] },
  ];
  const yTop = top + R.h;
  for (const { a, b } of edges) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(len / R.postSpacing));
    const alongX = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
    for (let i = 0; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n;
      const z = a[1] + ((b[1] - a[1]) * i) / n;
      rails.push(aaBox(x - postS / 2, x + postS / 2, jBot, yTop, z - postS / 2, z + postS / 2));
      caps.push(aaBox(x - 0.06, x + 0.06, yTop, yTop + 0.03, z - 0.06, z + 0.06));
    }
    // top cap rail + bottom rail
    const [x0, x1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])];
    const [z0, z1] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])];
    if (alongX) {
      rails.push(aaBox(x0, x1, yTop - 0.038, yTop, z0 - 0.07, z0 + 0.07));
      rails.push(aaBox(x0, x1, top + 0.08, top + 0.12, z0 - 0.025, z0 + 0.025));
    } else {
      rails.push(aaBox(x0 - 0.07, x0 + 0.07, yTop - 0.038, yTop, z0, z1));
      rails.push(aaBox(x0 - 0.025, x0 + 0.025, top + 0.08, top + 0.12, z0, z1));
    }
    const nb = Math.floor(len / R.baluster);
    for (let i = 1; i < nb; i++) {
      const t = i / nb;
      const x = a[0] + (b[0] - a[0]) * t;
      const z = a[1] + (b[1] - a[1]) * t;
      balusters.push(aaBox(x - 0.0095, x + 0.0095, top + 0.12, yTop - 0.038, z - 0.0095, z + 0.0095));
    }
  }
  // stair handrails: sloped rail and balusters each side
  const stairRail = [];
  for (const x of [sx0 - 0.02, sx1 + 0.02]) {
    const zA = D.z1 + 0.05;
    const zB = sz1 - run * 0.4;
    stairRail.push(member([x, yTop, zA], [x, R.h + 0.05, zB], 0.07, 0.038, [1, 0, 0]));
    rails.push(aaBox(x - postS / 2, x + postS / 2, 0, R.h + 0.05, zB - postS / 2, zB + postS / 2));
    caps.push(aaBox(x - 0.06, x + 0.06, R.h + 0.05, R.h + 0.08, zB - 0.06, zB + 0.06));
    const n = Math.floor((zA - zB) / R.baluster);
    for (let i = 1; i < n; i++) {
      const z = zA - i * R.baluster;
      const tt = (zA - z) / (zA - zB);
      const yRail = yTop + (R.h + 0.05 - yTop) * tt;
      const k = Math.min(nR - 1, Math.max(0, Math.floor((D.z1 - z) / run) + 1));
      const yTread = top - k * riser;
      balusters.push(aaBox(x - 0.0095, x + 0.0095, yTread, yRail - 0.02, z - 0.0095, z + 0.0095));
    }
  }

  // ---- meshes, one per stage
  const mk = (geoOrList, mat, { inst = false, cast = true } = {}) => {
    const m = inst ? boxes(mat, geoOrList, { cast }) : new Mesh(Array.isArray(geoOrList) ? mergedBoxes(geoOrList) : geoOrList, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    return m;
  };
  const stages = {
    deckFootings: [foot],
    deckFrame: [mk(frame, M.pt, { inst: true })],
    deckJoists: [mk(joists, M.pt, { inst: true })],
    decking: [mk(boards, M.board)],
    deckStairs: [mk(merge(stringers), M.pt), mk(treads, M.board)],
    railing: [mk(rails, M.board), mk(merge(stairRail), M.board), mk(balusters, M.metal, { inst: true }), mk(caps, M.cap, { cast: false })],
  };
  const list = [];
  for (const [name, objs] of Object.entries(stages)) {
    const st = new Stage(name);
    objs.forEach((o) => {
      st.add(o);
      group.add(o);
    });
    list.push(st);
  }

  return {
    group,
    update(p, light = 1) {
      for (const s of list) s.update(p);
      setAll(M.cap, 'emissiveIntensity', 2 + 6 * light);
    },
  };
}
