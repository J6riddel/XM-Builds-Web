/**
 * The residence the camera flies into: loggia + open living room and kitchen.
 * Built in local space (y = 0 is the finished floor) and lifted to UNIT_Y.
 * Dark walnut, pale travertine, indirect cove light, lit lamps.
 */
import {
  BoxGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh,
  MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, RectAreaLight, SphereGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { tex } from './textures.js';
import { UNIT, UNIT_Y, FLOOR_H, SLAB } from './dims.js';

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
  group.position.y = UNIT_Y;

  const W = UNIT.x1 - UNIT.x0;
  const H = UNIT.height;
  const D = UNIT.zGlass - UNIT.z0;
  const { x0, x1, z0, zGlass, zEdge } = UNIT;

  // ---------------------------------------------------------------- materials
  const env = 0.35;
  const floorStone = new MeshStandardMaterial({ map: tex.stone([9, 5], { joints: 2, seed: 12 }), color: '#cbbfae', roughness: 0.28, envMapIntensity: env });
  const loggiaStone = new MeshStandardMaterial({ map: tex.stone([9, 2], { joints: 2, seed: 14 }), roughness: 0.55, color: '#e9e1d4' });
  const counterStone = new MeshStandardMaterial({ map: tex.stone([1.5, 1], { seed: 15 }), roughness: 0.22, color: '#f1ebe0', envMapIntensity: env });
  const walnutWall = new MeshStandardMaterial({ map: tex.walnut([6, 1], { panels: 2 }), roughness: 0.48, envMapIntensity: env });
  const walnut = new MeshStandardMaterial({ map: tex.walnut([1, 1], { seed: 3 }), roughness: 0.42, envMapIntensity: env });
  const walnutSlats = new MeshStandardMaterial({ map: tex.walnut([10, 2], { panels: 6, seed: 5 }), roughness: 0.6 });
  const plaster = new MeshStandardMaterial({ color: '#e7e1d7', roughness: 0.92, envMapIntensity: 0.3 });
  const ceiling = new MeshStandardMaterial({ color: '#efebe4', roughness: 0.95, envMapIntensity: 0.2 });
  const sofaFabric = new MeshStandardMaterial({ map: tex.fabric([3, 3]), roughness: 0.95, envMapIntensity: 0.3 });
  const linen = new MeshStandardMaterial({ map: tex.fabric([6, 6], '#e4dccd'), roughness: 1 });
  const leather = new MeshStandardMaterial({ color: '#7d4f30', roughness: 0.55, envMapIntensity: env });
  const bronzeMetal = new MeshStandardMaterial({ color: '#6b5238', metalness: 0.85, roughness: 0.35 });
  const brass = new MeshStandardMaterial({ color: '#b48a52', metalness: 1, roughness: 0.28, side: DoubleSide });
  const black = new MeshStandardMaterial({ color: '#16130f', roughness: 0.5, metalness: 0.4 });
  const ceramic = new MeshStandardMaterial({ color: '#d9cdb8', roughness: 0.4 });
  const leaf = new MeshStandardMaterial({ color: '#3f4a2e', roughness: 0.95 });
  const glass = new MeshPhysicalMaterial({
    color: '#cfd8da', metalness: 0, roughness: 0.03, transparent: true, opacity: 0.1, depthWrite: false,
    envMapIntensity: 1.6, side: DoubleSide,
  });
  const shadeMat = new MeshStandardMaterial({
    color: '#f2e6d0', emissive: new Color('#ffb466'), emissiveIntensity: 0.9, roughness: 1, side: DoubleSide,
  });
  const glow = (c, i) => new MeshStandardMaterial({ color: '#000', emissive: new Color(c), emissiveIntensity: i });
  const coveGlow = glow('#ffb46e', 3.2);
  const downGlow = glow('#ffe2bd', 5);
  const art = new MeshStandardMaterial({ map: tex.art(), roughness: 0.9 });

  // ---------------------------------------------------------------- shell
  group.add(hplane(floorStone, x0, x1, z0, zGlass, 0.004));
  group.add(hplane(ceiling, x0, x1, z0, zGlass, H, true));
  // walls (thin boxes so they cast sun shadow)
  const back = box(walnutWall, x0, x1, 0, H, z0 - 0.1, z0);
  group.add(back);
  group.add(box(plaster, x0 - 0.1, x0, 0, H, z0, zGlass));
  group.add(box(walnutWall, x1, x1 + 0.1, 0, H, z0, zGlass));
  // drop the slab gap above the ceiling and below the floor
  group.add(box(plaster, x0, x1, H, FLOOR_H - SLAB, z0, zGlass + 0.02, { receive: false }));

  // cove: a slot of light along the walnut wall
  group.add(box(ceiling, x0, x1, H - 0.22, H, z0 + 0.32, z0 + 0.42));
  group.add(hplane(coveGlow, x0, x1, z0 + 0.02, z0 + 0.32, H - 0.01, true));
  // a second cove at the window head
  group.add(box(ceiling, x0, x1, H - 0.22, H, zGlass - 0.5, zGlass - 0.4));
  group.add(hplane(coveGlow, x0, x1, zGlass - 0.4, zGlass - 0.05, H - 0.01, true));

  // recessed downlights
  const dl = new CircleGeometry(0.055, 16);
  for (let x = x0 + 1.8; x < x1; x += 2.9) {
    for (const z of [1.2, 3.8]) {
      const m = new Mesh(dl, downGlow);
      m.rotation.x = Math.PI / 2;
      m.position.set(x, H - 0.005, z);
      group.add(m);
    }
  }

  // window wall: glass + slim bronze mullions
  const glassWall = box(glass, x0, x1, 0, H, zGlass - 0.01, zGlass + 0.01, { cast: false, receive: false });
  glassWall.renderOrder = 3;
  group.add(glassWall);
  for (let x = x0; x <= x1 + 0.01; x += W / 6) group.add(box(bronzeMetal, x - 0.035, x + 0.035, 0, H, zGlass - 0.04, zGlass + 0.04));
  group.add(box(bronzeMetal, x0, x1, H - 0.06, H, zGlass - 0.05, zGlass + 0.05));
  group.add(box(bronzeMetal, x0, x1, 0, 0.05, zGlass - 0.05, zGlass + 0.05));

  // ---------------------------------------------------------------- loggia
  group.add(hplane(loggiaStone, x0 - 0.1, x1 + 0.1, zGlass, zEdge + 0.1, 0.006));
  group.add(hplane(walnutSlats, x0 - 0.1, x1 + 0.1, zGlass, zEdge + 0.12, H + 0.02, true));
  group.add(box(plaster, x0 - 0.1, x1 + 0.1, H + 0.02, FLOOR_H - SLAB, zGlass, zEdge + 0.12, { receive: false }));
  group.add(box(loggiaStone, x0 - 0.5, x0, 0, FLOOR_H - SLAB, zGlass, zEdge + 0.12)); // west end wall
  for (const x of [-8.6, 1.6]) group.add(box(loggiaStone, x - 0.22, x + 0.22, 0, H + 0.02, zEdge - 0.5, zEdge - 0.06));
  const rail = box(glass, x0, x1, 0, 1.1, zEdge - 0.04, zEdge, { cast: false, receive: false });
  rail.renderOrder = 3;
  group.add(rail);
  group.add(box(bronzeMetal, x0, x1, 1.1, 1.14, zEdge - 0.05, zEdge + 0.01));
  for (let x = x0 + 1.4; x < x1; x += 2.4) {
    // loggia downlights
    const m = new Mesh(dl, downGlow);
    m.rotation.x = Math.PI / 2;
    m.position.set(x, H + 0.015, 8.3);
    group.add(m);
  }
  // loggia furniture: two lounge chairs, low table, an olive tree in a stone planter
  for (const [x, ry] of [[-10.6, 0.25], [-9.0, -0.15]]) {
    const c = new Group();
    c.add(rbox(walnut, 0.8, 0.12, 1.6, 0, 0.3, 0, 0.03));
    c.add(rbox(linen, 0.74, 0.1, 1.2, 0, 0.41, 0.15, 0.04));
    const backrest = rbox(linen, 0.74, 0.1, 0.6, 0, 0.62, -0.62, 0.04);
    backrest.rotation.x = 0.9;
    c.add(backrest);
    c.position.set(x, 0, 8.1);
    c.rotation.y = ry;
    group.add(c);
  }
  group.add(rbox(loggiaStone, 0.7, 0.36, 0.7, -9.8, 0.18, 9.1, 0.04));
  group.add(box(loggiaStone, 2.4, 4.4, 0, 0.6, 8.6, 9.6));
  const olive = (x, z, s) => {
    const t = new Group();
    t.add(box(walnut, -0.05, 0.05, 0.4, 1.4, -0.05, 0.05));
    for (let i = 0; i < 16; i++) {
      const b = new Mesh(new IcosahedronGeometry(0.2 + (i % 3) * 0.05, 2), leaf);
      const a = i * 2.4;
      const rr = 0.15 + (i % 4) * 0.12;
      b.position.set(Math.cos(a) * rr, 1.35 + ((i * 7) % 5) * 0.11, Math.sin(a) * rr);
      b.scale.set(1, 0.75, 1);
      b.castShadow = true;
      t.add(b);
    }
    t.position.set(x, 0, z);
    t.scale.setScalar(s);
    group.add(t);
  };
  olive(3.4, 9.1, 1.25);

  // ---------------------------------------------------------------- kitchen
  const kx1 = -5.4;
  group.add(box(walnutWall, x0, -10.4, 0, H, z0, z0 + 0.65)); // tall pantry wall
  group.add(box(walnut, -10.4, kx1, 0.08, 0.88, z0, z0 + 0.62));
  group.add(box(black, -10.4, kx1, 0, 0.08, z0, z0 + 0.56));
  group.add(box(counterStone, -10.4, kx1, 0.88, 0.92, z0, z0 + 0.66));
  group.add(box(counterStone, -10.4, kx1, 0.92, 1.95, z0, z0 + 0.02)); // backsplash
  group.add(box(walnut, -10.4, kx1, 1.95, 2.0, z0, z0 + 0.32)); // floating shelf
  group.add(hplane(glow('#ffb46e', 2.4), -10.4, kx1, z0 + 0.03, z0 + 0.1, 1.945, true));
  // island: a single travertine monolith on a dark recessed plinth
  group.add(box(counterStone, -10.4, -6.2, 0.1, 0.93, 0.35, 1.45));
  group.add(box(black, -10.25, -6.35, 0, 0.1, 0.45, 1.35));
  // pendants
  for (const x of [-9.3, -8.3, -7.3]) {
    group.add(box(black, x - 0.006, x + 0.006, 2.35, H, 0.894, 0.906, { cast: false }));
    const shade = new Mesh(new CylinderGeometry(0.11, 0.14, 0.3, 24, 1, true), brass);
    shade.position.set(x, 2.2, 0.9);
    group.add(shade);
    const bulb = new Mesh(new CircleGeometry(0.11, 20), glow('#ffd09a', 8));
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(x, 2.08, 0.9);
    group.add(bulb);
  }
  // stools
  for (const x of [-9.4, -8.3, -7.2]) {
    group.add(new Mesh(new CylinderGeometry(0.2, 0.2, 0.06, 20), walnut).translateX(x).translateY(0.74).translateZ(1.95));
    for (const [dx, dz] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) {
      group.add(box(black, x + dx - 0.012, x + dx + 0.012, 0, 0.72, 1.95 + dz - 0.012, 1.95 + dz + 0.012, { cast: false }));
    }
  }

  // ---------------------------------------------------------------- living room
  const sx = 0.6;
  const sz = -1.3;
  group.add(hplane(linen, -3.0, 4.3, -2.4, 2.2, 0.01));
  // white sofa
  group.add(rbox(sofaFabric, 4.6, 0.3, 1.05, sx, 0.25, sz, 0.05));
  group.add(rbox(sofaFabric, 4.6, 0.55, 0.26, sx, 0.62, sz - 0.4, 0.08));
  for (const dx of [-2.3, 2.3]) group.add(rbox(sofaFabric, 0.26, 0.55, 1.05, sx + dx, 0.42, sz, 0.08));
  for (const dx of [-1.43, 0, 1.43]) {
    group.add(rbox(sofaFabric, 1.4, 0.16, 0.8, sx + dx, 0.47, sz + 0.1, 0.07));
    const bc = rbox(sofaFabric, 1.38, 0.46, 0.2, sx + dx, 0.78, sz - 0.24, 0.08);
    bc.rotation.x = -0.18;
    group.add(bc);
  }
  group.add(box(black, sx - 2.3, sx + 2.3, 0, 0.1, sz - 0.4, sz + 0.4, { cast: false }));
  // coffee table: walnut drum, travertine top
  group.add(new Mesh(new CylinderGeometry(0.48, 0.48, 0.3, 40), walnut).translateX(sx).translateY(0.15).translateZ(0.5));
  group.add(new Mesh(new CylinderGeometry(0.7, 0.7, 0.05, 48), counterStone).translateX(sx).translateY(0.33).translateZ(0.5));
  group.add(new Mesh(new SphereGeometry(0.12, 20, 12), ceramic).translateX(sx + 0.25).translateY(0.42).translateZ(0.45));
  // leather lounge chair
  const lc = new Group();
  lc.add(rbox(leather, 0.85, 0.2, 0.85, 0, 0.38, 0, 0.06));
  lc.add(rbox(leather, 0.85, 0.65, 0.16, 0, 0.7, -0.38, 0.06));
  lc.add(box(black, -0.38, 0.38, 0, 0.28, -0.35, 0.35, { cast: false }));
  lc.position.set(3.9, 0, 1.1);
  lc.rotation.y = -2.3;
  group.add(lc);
  // art over the sofa
  const artM = new Mesh(new PlaneGeometry(2.4, 1.5), art);
  artM.position.set(sx, 1.85, z0 + 0.02);
  group.add(artM);
  // floor lamp (lit) at the sofa's end
  const fl = { x: 3.35, z: -1.55 };
  group.add(new Mesh(new CylinderGeometry(0.16, 0.18, 0.03, 24), black).translateX(fl.x).translateY(0.015).translateZ(fl.z));
  group.add(box(black, fl.x - 0.012, fl.x + 0.012, 0, 1.45, fl.z - 0.012, fl.z + 0.012, { cast: false }));
  group.add(new Mesh(new CylinderGeometry(0.2, 0.28, 0.34, 28, 1, true), shadeMat).translateX(fl.x).translateY(1.55).translateZ(fl.z));
  // side table + table lamp (lit)
  const tl = { x: -2.15, z: -1.45 };
  group.add(box(walnut, tl.x - 0.27, tl.x + 0.27, 0, 0.55, tl.z - 0.27, tl.z + 0.27));
  group.add(new Mesh(new SphereGeometry(0.13, 20, 14), ceramic).translateX(tl.x).translateY(0.68).translateZ(tl.z));
  group.add(new Mesh(new CylinderGeometry(0.15, 0.2, 0.24, 24, 1, true), shadeMat).translateX(tl.x).translateY(0.9).translateZ(tl.z));
  // olive in a tall pot near the glass
  group.add(new Mesh(new CylinderGeometry(0.32, 0.26, 0.6, 24), ceramic).translateX(-4.4).translateY(0.3).translateZ(5.4));
  olive(-4.4, 5.4, 1.2);

  group.traverse((o) => {
    if (o.isMesh && !o.material.transparent) o.receiveShadow = true;
  });

  // ---------------------------------------------------------------- lights
  const lights = [];
  const add = (light, base) => {
    light.userData.base = base;
    lights.push(light);
    group.add(light);
    return light;
  };
  const cove = add(new RectAreaLight('#ffb978', 7, W, 0.3), 7);
  cove.position.set((x0 + x1) / 2, H - 0.05, z0 + 0.25);
  cove.lookAt((x0 + x1) / 2, 0, z0 - 0.6);
  const fill = add(new RectAreaLight('#ffd6ae', 0.45, W - 2, D - 3), 0.45);
  fill.position.set((x0 + x1) / 2, H - 0.02, 1.8);
  fill.lookAt((x0 + x1) / 2, 0, 1.8);
  const lamp = add(new PointLight('#ffad5c', 9, 9, 2), 9);
  lamp.position.set(fl.x, 1.55, fl.z);
  const table = add(new PointLight('#ffad5c', 4, 6, 2), 4);
  table.position.set(tl.x, 0.95, tl.z);
  const pend = add(new PointLight('#ffc388', 7, 6, 2), 7);
  pend.position.set(-8.3, 1.9, 0.9);
  const logL = add(new PointLight('#ffc288', 6, 7, 2), 6);
  logL.position.set(-8, H - 0.9, 8.6);
  const logR = add(new PointLight('#ffc288', 6, 7, 2), 6);
  logR.position.set(-0.5, H - 0.9, 8.6);

  const glows = [coveGlow, downGlow, shadeMat];
  glows.forEach((m) => (m.userData.base = m.emissiveIntensity));

  return {
    group,
    glassMat: glass,
    /** 0 = lights off, 1 = full. */
    setLevel(k) {
      for (const l of lights) l.intensity = l.userData.base * k;
      for (const m of glows) m.emissiveIntensity = m.userData.base * (0.15 + 0.85 * k);
    },
  };
}
