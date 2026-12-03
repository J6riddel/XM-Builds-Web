/**
 * The main floor the camera walks into: kitchen, living room and dining room.
 * The walls, floor, ceiling and stair are generated from the floor plan by
 * house.js (finish stage); this module furnishes the rooms and lights them.
 * Coordinates are world metres; furniture sits on LEVELS.main.
 */
import {
  BoxGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh,
  MeshStandardMaterial, PlaneGeometry, PointLight, SphereGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { tex } from './textures.js';
import { LEVELS, FLOORS, FRAMING } from './floorplan.js';

function box(mat, x0, x1, y0, y1, z0, z1, { cast = true, receive = true } = {}) {
  const m = new Mesh(new BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

function rbox(mat, w, h, d, x, y, z, r = 0.06) {
  const m = new Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function hplane(mat, x0, x1, z0, z1, y, down = false) {
  const m = new Mesh(new PlaneGeometry(x1 - x0, z1 - z0), mat);
  m.rotation.x = down ? Math.PI / 2 : -Math.PI / 2;
  m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  m.receiveShadow = true;
  return m;
}

export function buildInterior() {
  const group = new Group();
  group.name = 'interior';
  const F = FLOORS[0];
  const H = F.height - 0.013; // finished ceiling
  // the room inside the drywall
  const gyp = FRAMING.ext / 2 + 0.013;
  const x0 = -6 + gyp;
  const xWall = 2.6 - FRAMING.int / 2 - 0.013; // face of the kitchen / dining partition
  const z0 = -5 + gyp;
  const z1 = 5 - gyp;
  // everything below is built with y = 0 on the finished floor
  const room = new Group();
  room.position.y = LEVELS.main;
  group.add(room);

  // ---------------------------------------------------------------- materials
  const env = 0.35;
  const counterStone = new MeshStandardMaterial({ map: tex.stone([1.5, 1], { seed: 15 }), roughness: 0.22, color: '#f1ebe0', envMapIntensity: env });
  const travertine = new MeshStandardMaterial({ map: tex.stone([1, 2], { joints: 3, seed: 12 }), roughness: 0.6, color: '#e3d8c6', envMapIntensity: env });
  const walnut = new MeshStandardMaterial({ map: tex.walnut([1, 1], { seed: 3 }), roughness: 0.42, envMapIntensity: env });
  const walnutPanel = new MeshStandardMaterial({ map: tex.walnut([2, 1], { panels: 4, seed: 5 }), roughness: 0.48, envMapIntensity: env });
  const whiteCab = new MeshStandardMaterial({ color: '#ebe6dd', roughness: 0.55, envMapIntensity: env });
  const plaster = new MeshStandardMaterial({ color: '#e7e1d7', roughness: 0.92, envMapIntensity: 0.3 });
  const sofaFabric = new MeshStandardMaterial({ map: tex.fabric([3, 3]), roughness: 0.95, envMapIntensity: 0.3 });
  const linen = new MeshStandardMaterial({ map: tex.fabric([6, 6], '#d8cdb9'), roughness: 1 });
  const leather = new MeshStandardMaterial({ color: '#7d4f30', roughness: 0.55, envMapIntensity: env });
  const brass = new MeshStandardMaterial({ color: '#b48a52', metalness: 1, roughness: 0.28, side: DoubleSide });
  const black = new MeshStandardMaterial({ color: '#16130f', roughness: 0.5, metalness: 0.4 });
  const steel = new MeshStandardMaterial({ color: '#8d8c88', roughness: 0.3, metalness: 0.9 });
  const ceramic = new MeshStandardMaterial({ color: '#d9cdb8', roughness: 0.4 });
  const leaf = new MeshStandardMaterial({ color: '#3f4a2e', roughness: 0.95 });
  const shadeMat = new MeshStandardMaterial({
    color: '#f2e6d0', emissive: new Color('#ffb466'), emissiveIntensity: 0.9, roughness: 1, side: DoubleSide,
  });
  const glow = (c, i) => new MeshStandardMaterial({ color: '#000', emissive: new Color(c), emissiveIntensity: i });
  const downGlow = glow('#ffe2bd', 5);
  const fireGlow = glow('#ff8a3a', 6);
  const art = new MeshStandardMaterial({ map: tex.art(), roughness: 0.9 });
  const add = (o) => room.add(o);

  // recessed downlights over kitchen, dining and living
  const dl = new CircleGeometry(0.05, 16);
  for (const [x, z] of [[-4.6, -3.6], [-2.6, -3.6], [-0.6, -3.6], [1.4, -3.6], [-4.6, -1.6], [1.4, -1.6], [-4.6, 0.6], [-4.6, 3.8], [-2.6, 0.6], [-2.6, 3.8], [0.7, 4.2], [1.8, 0.4]]) {
    const m = new Mesh(dl, downGlow);
    m.rotation.x = Math.PI / 2;
    m.position.set(x, H - 0.004, z);
    add(m);
  }

  // ---------------------------------------------------------------- kitchen
  // base run along the back wall, sink under the window, range under a plaster hood
  const kx0 = -2.25;
  const kx1 = xWall;
  const bz1 = z0 + 0.6;
  add(box(walnutPanel, kx0, kx1, 0.1, 0.88, z0, bz1 - 0.02));
  add(box(black, kx0, kx1, 0, 0.1, z0, bz1 - 0.08));
  add(box(counterStone, kx0 - 0.02, kx1, 0.88, 0.92, z0, bz1 + 0.02));
  add(box(black, -0.25, 0.85, 0.915, 0.925, z0 + 0.12, bz1 - 0.1, { cast: false })); // undermount sink
  add(box(steel, 0.28, 0.32, 0.92, 1.2, z0 + 0.05, z0 + 0.09)); // faucet
  add(box(black, -1.85, -0.95, 0.92, 0.935, z0 + 0.06, bz1 - 0.06, { cast: false })); // cooktop
  add(box(plaster, -1.9, -0.9, 1.78, H, z0, z0 + 0.5)); // hood
  add(box(counterStone, kx0, -0.4, 0.92, 1.78, z0, z0 + 0.02)); // backsplash
  add(box(counterStone, 1.0, kx1, 0.92, 1.45, z0, z0 + 0.02));
  add(box(counterStone, -0.4, 1.0, 0.92, 1.03, z0, z0 + 0.02));
  add(box(whiteCab, 1.05, kx1, 1.45, 2.35, z0, z0 + 0.36)); // uppers
  add(hplane(glow('#ffb46e', 2.2), 1.05, kx1, z0 + 0.03, z0 + 0.3, 1.448, true)); // under-cabinet light
  // tall panel-ready fridge + pantry on the partition, clear of the mudroom door
  add(box(walnutPanel, kx1 - 0.66, kx1, 0, 2.4, -3.2, -1.45));
  add(box(black, kx1 - 0.672, kx1 - 0.66, 0, 2.4, -2.33, -2.31, { cast: false }));
  // island: walnut base, quartz top with waterfall ends, seating on the living side
  const ix0 = -1.7;
  const ix1 = 0.9;
  const iz0 = -3.1;
  const iz1 = -2.15;
  add(box(walnutPanel, ix0 + 0.04, ix1 - 0.04, 0.1, 0.9, iz0, iz1 - 0.05));
  add(box(black, ix0 + 0.1, ix1 - 0.1, 0, 0.1, iz0 + 0.06, iz1 - 0.12));
  add(box(counterStone, ix0, ix1, 0.9, 0.94, iz0, iz1 + 0.3));
  add(box(counterStone, ix0, ix0 + 0.04, 0, 0.9, iz0, iz1 + 0.3));
  add(box(counterStone, ix1 - 0.04, ix1, 0, 0.9, iz0, iz1 + 0.3));
  for (const x of [-1.15, -0.4, 0.35]) {
    add(new Mesh(new CylinderGeometry(0.19, 0.19, 0.06, 20), leather).translateX(x).translateY(0.68).translateZ(-1.5));
    add(box(walnut, x - 0.17, x + 0.17, 0.71, 0.95, -1.3, -1.27));
    for (const [dx, dz] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) {
      add(box(black, x + dx - 0.012, x + dx + 0.012, 0, 0.66, -1.5 + dz - 0.012, -1.5 + dz + 0.012, { cast: false }));
    }
  }
  // pendants over the island
  const pendants = [-1.15, -0.4, 0.35];
  for (const x of pendants) {
    add(box(black, x - 0.005, x + 0.005, 2.0, H, -2.63, -2.62, { cast: false }));
    const shade = new Mesh(new SphereGeometry(0.17, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), brass);
    shade.position.set(x, 1.86, -2.625);
    add(shade);
    const bulb = new Mesh(new CircleGeometry(0.15, 20), glow('#ffd09a', 7));
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(x, 1.862, -2.625);
    add(bulb);
  }
  // breakfast table by the patio door
  const bt = { x: -4.85, z: -2.3 };
  add(new Mesh(new CylinderGeometry(0.6, 0.6, 0.04, 40), walnut).translateX(bt.x).translateY(0.74).translateZ(bt.z));
  add(new Mesh(new CylinderGeometry(0.08, 0.22, 0.72, 20), black).translateX(bt.x).translateY(0.36).translateZ(bt.z));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    const c = new Group();
    c.add(rbox(linen, 0.44, 0.06, 0.44, 0, 0.46, 0, 0.03));
    c.add(rbox(linen, 0.44, 0.4, 0.05, 0, 0.7, -0.2, 0.02));
    c.add(box(black, -0.2, 0.2, 0, 0.44, -0.2, 0.2, { cast: false }));
    c.position.set(bt.x + Math.cos(a) * 0.78, 0, bt.z + Math.sin(a) * 0.78);
    c.lookAt(bt.x, 0, bt.z);
    c.rotateY(Math.PI);
    add(c);
  }

  // ---------------------------------------------------------------- living room: fireplace wall
  const fz = 2.2;
  add(box(travertine, x0, x0 + 0.32, 0, H, fz - 1.2, fz + 1.2));
  add(box(black, x0 + 0.2, x0 + 0.33, 0.42, 0.98, fz - 0.75, fz + 0.75, { cast: false }));
  // glow face sits 1 cm proud of the surround: coplanar faces z-fight and flash as the camera moves
  add(box(fireGlow, x0 + 0.25, x0 + 0.34, 0.47, 0.62, fz - 0.65, fz + 0.65, { cast: false }));
  add(box(travertine, x0 + 0.32, x0 + 0.62, 0, 0.36, fz - 1.4, fz + 1.4)); // hearth bench
  // rug, sofa facing the fire, coffee table, chairs, lamps
  add(hplane(linen, -5.0, -1.55, 0.55, 3.85, 0.008));
  const sofa = new Group();
  sofa.add(rbox(sofaFabric, 2.7, 0.3, 1.0, 0, 0.25, 0, 0.05));
  sofa.add(rbox(sofaFabric, 2.7, 0.55, 0.24, 0, 0.62, -0.38, 0.08));
  for (const dx of [-1.35, 1.35]) sofa.add(rbox(sofaFabric, 0.24, 0.52, 1.0, dx, 0.4, 0, 0.08));
  for (const dx of [-0.6, 0.6]) {
    sofa.add(rbox(sofaFabric, 1.18, 0.16, 0.78, dx, 0.47, 0.08, 0.07));
    const bc = rbox(sofaFabric, 1.16, 0.44, 0.2, dx, 0.77, -0.24, 0.08);
    bc.rotation.x = -0.18;
    sofa.add(bc);
  }
  sofa.add(box(black, -1.35, 1.35, 0, 0.1, -0.4, 0.4, { cast: false }));
  sofa.position.set(-2.35, 0, fz);
  sofa.rotation.y = -Math.PI / 2;
  add(sofa);
  add(new Mesh(new CylinderGeometry(0.45, 0.45, 0.3, 40), walnut).translateX(-3.75).translateY(0.15).translateZ(fz));
  add(new Mesh(new CylinderGeometry(0.62, 0.62, 0.05, 48), counterStone).translateX(-3.75).translateY(0.33).translateZ(fz));
  add(new Mesh(new SphereGeometry(0.11, 20, 12), ceramic).translateX(-3.6).translateY(0.42).translateZ(fz + 0.2));
  for (const [x, z, ry] of [[-4.55, 4.15, 0.6], [-4.55, 0.25, Math.PI - 0.6]]) {
    const lc = new Group();
    lc.add(rbox(leather, 0.8, 0.2, 0.8, 0, 0.38, 0, 0.06));
    lc.add(rbox(leather, 0.8, 0.6, 0.15, 0, 0.68, -0.34, 0.06));
    lc.add(box(black, -0.36, 0.36, 0, 0.28, -0.33, 0.33, { cast: false }));
    lc.position.set(x, 0, z);
    lc.rotation.y = ry;
    add(lc);
  }
  const fl = { x: x0 + 0.55, z: z1 - 0.5 }; // in the corner, washing the fireplace wall
  add(new Mesh(new CylinderGeometry(0.15, 0.17, 0.03, 24), black).translateX(fl.x).translateY(0.015).translateZ(fl.z));
  add(box(black, fl.x - 0.012, fl.x + 0.012, 0, 1.45, fl.z - 0.012, fl.z + 0.012, { cast: false }));
  add(new Mesh(new CylinderGeometry(0.2, 0.27, 0.34, 28, 1, true), shadeMat).translateX(fl.x).translateY(1.55).translateZ(fl.z));
  const tl = { x: -1.85, z: 3.9 };
  add(box(walnut, tl.x - 0.25, tl.x + 0.25, 0, 0.55, tl.z - 0.25, tl.z + 0.25));
  add(new Mesh(new SphereGeometry(0.12, 20, 14), ceramic).translateX(tl.x).translateY(0.67).translateZ(tl.z));
  add(new Mesh(new CylinderGeometry(0.14, 0.19, 0.24, 24, 1, true), shadeMat).translateX(tl.x).translateY(0.88).translateZ(tl.z));

  // ---------------------------------------------------------------- dining room
  const dt = { x: 0.75, z: 2.35 };
  add(box(walnut, dt.x - 0.5, dt.x + 0.5, 0.72, 0.76, dt.z - 1.1, dt.z + 1.1));
  for (const dz of [-0.95, 0.95]) add(box(black, dt.x - 0.4, dt.x + 0.4, 0, 0.72, dt.z + dz - 0.03, dt.z + dz + 0.03));
  for (const [dx, dz, ry] of [[-0.75, -0.6, Math.PI / 2], [-0.75, 0, Math.PI / 2], [-0.75, 0.6, Math.PI / 2], [0.75, -0.6, -Math.PI / 2], [0.75, 0, -Math.PI / 2], [0.75, 0.6, -Math.PI / 2]]) {
    const c = new Group();
    c.add(rbox(linen, 0.46, 0.07, 0.46, 0, 0.47, 0, 0.03));
    c.add(rbox(linen, 0.46, 0.44, 0.06, 0, 0.72, -0.21, 0.025));
    c.add(box(walnut, -0.2, 0.2, 0, 0.44, -0.2, 0.2, { cast: false }));
    c.position.set(dt.x + dx, 0, dt.z + dz);
    c.rotation.y = ry;
    add(c);
  }
  add(box(brass, dt.x - 0.02, dt.x + 0.02, 1.9, 1.93, dt.z - 0.7, dt.z + 0.7, { cast: false }));
  add(box(glow('#ffd09a', 5), dt.x - 0.015, dt.x + 0.015, 1.885, 1.9, dt.z - 0.68, dt.z + 0.68, { cast: false }));
  for (const dz of [-0.6, 0.6]) add(box(black, dt.x - 0.004, dt.x + 0.004, 1.93, H, dt.z + dz - 0.004, dt.z + dz + 0.004, { cast: false }));
  // sideboard + art on the partition wall
  add(box(walnutPanel, xWall - 0.45, xWall, 0.12, 0.8, -0.35, 1.45));
  add(box(black, xWall - 0.4, xWall, 0, 0.12, -0.3, 1.4, { cast: false }));
  const artM = new Mesh(new PlaneGeometry(1.5, 1.05), art);
  artM.rotation.y = -Math.PI / 2;
  artM.position.set(xWall - 0.01, 1.62, 0.55);
  add(artM);
  add(new Mesh(new SphereGeometry(0.14, 20, 14), ceramic).translateX(xWall - 0.22).translateY(0.95).translateZ(0.1));

  // olive trees in tall pots: by the patio door and in the living-room corner
  const olive = (x, z, s) => {
    const t = new Group();
    t.add(new Mesh(new CylinderGeometry(0.3, 0.24, 0.55, 24), ceramic).translateY(0.275));
    t.add(box(walnut, -0.04, 0.04, 0.5, 1.45, -0.04, 0.04));
    for (let i = 0; i < 16; i++) {
      const b = new Mesh(new IcosahedronGeometry(0.2 + (i % 3) * 0.05, 2), leaf);
      const a = i * 2.4;
      const rr = 0.15 + (i % 4) * 0.12;
      b.position.set(Math.cos(a) * rr, 1.4 + ((i * 7) % 5) * 0.11, Math.sin(a) * rr);
      b.scale.set(1, 0.75, 1);
      b.castShadow = true;
      t.add(b);
    }
    t.position.set(x, 0, z);
    t.scale.setScalar(s);
    add(t);
  };
  olive(x0 + 0.45, z0 + 0.5, 1.15);

  room.traverse((o) => {
    if (o.isMesh && !o.material.transparent) o.receiveShadow = true;
  });

  // ---------------------------------------------------------------- lights (short ranges, so they don't leak outside)
  const lights = [];
  const light = (color, base, dist, x, y, z) => {
    const l = new PointLight(color, base, dist, 2);
    l.userData.base = base;
    l.position.set(x, y, z);
    lights.push(l);
    room.add(l);
    return l;
  };
  light('#ffc388', 6, 3.2, -0.4, 1.7, -2.6);
  light('#ff9a4a', 5, 4.5, x0 + 0.9, 0.75, fz);
  light('#ffad5c', 7, 4.5, fl.x, 1.55, fl.z);
  light('#ffad5c', 3, 3.5, tl.x, 0.95, tl.z);
  light('#ffc388', 5, 3.8, dt.x, 1.75, dt.z);
  light('#ffd6ae', 2.5, 4.2, -3.4, H - 0.3, 1.3);
  light('#ffd6ae', 2.2, 3.6, 0.2, H - 0.3, -3.0);

  // (fireGlow is left out on purpose: the fire burns at a constant intensity)
  const glows = [downGlow, shadeMat];
  glows.forEach((m) => (m.userData.base = m.emissiveIntensity));

  return {
    group,
    /** 0 = lights off, 1 = full. */
    setLevel(k) {
      // (intensity only: toggling visibility would change the light count and recompile every shader)
      for (const l of lights) l.intensity = l.userData.base * k;
      for (const m of glows) m.emissiveIntensity = m.userData.base * (0.15 + 0.85 * k);
    },
  };
}
