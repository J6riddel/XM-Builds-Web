import {
  AdditiveBlending, BoxGeometry, Color, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, Object3D,
} from 'three';
import { riseHeight } from './rise.js';
import { tex } from './textures.js';
import { withWindows } from './windows.js';
import { A, B, SPINE, FLOOR_H, SLAB, UNIT_FLOOR, UNIT, TOWER_TOP } from './dims.js';

const dummy = new Object3D();

/** Box from min/max corners. */
function boxMesh(mat, x0, x1, y0, y1, z0, z1, { cast = true, receive = true } = {}) {
  const m = new Mesh(new BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

function instancedBoxes(mat, boxes, { cast = true, receive = true } = {}) {
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), mat, boxes.length);
  boxes.forEach(([x0, x1, y0, y1, z0, z1], i) => {
    dummy.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    dummy.scale.set(x1 - x0, y1 - y0, z1 - z0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  mesh.computeBoundingSphere();
  return mesh;
}

export function buildTower() {
  const group = new Group();
  group.name = 'tower';

  const bronze = () =>
    new MeshPhysicalMaterial({
      color: '#6c5034', metalness: 0.6, roughness: 0.16, envMapIntensity: 1.45,
      clearcoat: 1, clearcoatRoughness: 0.03,
    });
  const glassA = withWindows(bronze(), { ratio: 0.2, bay: 1.5, strength: 1.25, seed: 1, color: '#ffa458', key: 'A' });
  const glassB = withWindows(bronze(), { ratio: 0.42, bay: 1.5, strength: 1.35, seed: 7, color: '#ffa458', key: 'B' });
  const lobby = withWindows(bronze(), { ratio: 1.0, bay: 3, room: 1, strength: 2.0, seed: 2, mullion: 0.03, color: '#ffb36b', key: 'L' });

  const stoneMap = tex.stone([1, 16], { joints: 2, seed: 4 });
  const spineMat = new MeshStandardMaterial({ map: stoneMap, color: '#eee9e0', roughness: 0.62 });
  const slabMat = new MeshStandardMaterial({ map: tex.stone([8, 1], { seed: 8 }), color: '#efe7d9', roughness: 0.6 });
  const darkGlass = new MeshPhysicalMaterial({ color: '#1f1a16', metalness: 0.9, roughness: 0.08, envMapIntensity: 1.2 });
  const railMat = new MeshPhysicalMaterial({
    color: '#a9b8bb', metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.22, depthWrite: false, envMapIntensity: 1.5,
  });
  const roofMat = new MeshStandardMaterial({ color: '#4a4540', roughness: 0.8 });

  const yU0 = UNIT_FLOOR * FLOOR_H;
  const yU1 = yU0 + FLOOR_H;
  const topA = A.floors * FLOOR_H;
  const topB = B.floors * FLOOR_H;

  // --- Gesture 1: the bronze glass shaft (split around the residence floor)
  group.add(boxMesh(lobby, A.x0 + 0.4, A.x1, 0, FLOOR_H, A.z0 + 0.4, A.z1 - 0.4));
  group.add(boxMesh(glassA, A.x0, A.x1, FLOOR_H, yU0, A.z0, A.z1));
  group.add(boxMesh(glassA, A.x0, A.x1, yU0, yU1, A.z0, UNIT.z0 - 0.05)); // behind the residence
  group.add(boxMesh(glassA, A.x0, A.x0 + 0.08, yU0, yU1, UNIT.z0, UNIT.zGlass)); // west skin of residence
  group.add(boxMesh(glassA, A.x0, A.x1, yU1, topA, A.z0, A.z1));

  // --- Gesture 2: the stone spine (the seam), with a slot of dark glass
  group.add(boxMesh(spineMat, SPINE.x0, SPINE.x1, 0, SPINE.height, SPINE.z0, SPINE.z1));
  const slotW = 0.22;
  const cx = (SPINE.x0 + SPINE.x1) / 2;
  group.add(boxMesh(darkGlass, cx - slotW / 2, cx + slotW / 2, FLOOR_H, SPINE.height - 3, SPINE.z1 - 0.15, SPINE.z1 + 0.03));
  group.add(boxMesh(darkGlass, cx - slotW / 2, cx + slotW / 2, FLOOR_H, SPINE.height - 3, SPINE.z0 - 0.03, SPINE.z0 + 0.15));

  // slim slot windows cut into the spine's exposed east face, above the wing
  const topWing = B.floors * FLOOR_H;
  for (const z of [-6.5, -2.2, 2.2, 6.5]) {
    group.add(boxMesh(darkGlass, SPINE.x1 - 0.03, SPINE.x1 + 0.12, topWing + 2, SPINE.height - 4, z - 0.16, z + 0.16, { cast: false }));
  }
  for (const z of [-9.5, 10.5]) {
    group.add(boxMesh(darkGlass, SPINE.x1 - 0.03, SPINE.x1 + 0.12, FLOOR_H, SPINE.height - 4, z - 0.16, z + 0.16, { cast: false }));
  }

  // --- Gesture 3: the low east wing
  group.add(boxMesh(lobby, B.x0, B.x1 - 0.4, 0, FLOOR_H, B.z0 + 0.4, B.z1 - 0.4));
  group.add(boxMesh(glassB, B.x0, B.x1, FLOOR_H, topB, B.z0, B.z1));

  // --- slab edges: pale stone bands at every floor
  const bands = [];
  const inset = 0.12;
  for (let k = 1; k <= A.floors; k++) {
    const y = k * FLOOR_H;
    const h = k === A.floors ? 1.3 : SLAB;
    bands.push([A.x0 - inset, A.x1, y - SLAB / 2, y - SLAB / 2 + h, A.z0 - inset, A.z1 + inset]);
  }
  for (let k = 1; k <= B.floors; k++) {
    const y = k * FLOOR_H;
    const h = k === B.floors ? 1.3 : SLAB;
    bands.push([B.x0, B.x1 + inset, y - SLAB / 2, y - SLAB / 2 + h, B.z0 - inset, B.z1 + inset]);
  }

  // --- warm-lit glass balconies either side of the spine
  const balc = [];
  const rails = [];
  for (let k = 1; k < A.floors; k++) {
    if (k === UNIT_FLOOR) continue;
    const y = k * FLOOR_H;
    balc.push([0.3, SPINE.x0, y - SLAB / 2, y + 0.1, A.z1, A.z1 + 1.8]);
    rails.push([0.3, SPINE.x0, y + 0.1, y + 1.15, A.z1 + 1.76, A.z1 + 1.8]);
  }
  for (let k = 1; k < B.floors; k++) {
    const y = k * FLOOR_H;
    balc.push([SPINE.x1, B.x1 - 0.3, y - SLAB / 2, y + 0.1, B.z1, B.z1 + 1.7]);
    rails.push([SPINE.x1, B.x1 - 0.3, y + 0.1, y + 1.15, B.z1 + 1.66, B.z1 + 1.7]);
  }
  group.add(instancedBoxes(slabMat, [...bands, ...balc]));
  const railMesh = instancedBoxes(railMat, rails, { cast: false, receive: false });
  railMesh.renderOrder = 2;
  group.add(railMesh);

  // --- rooftop plant, set back
  group.add(boxMesh(roofMat, A.x0 + 3, A.x1 - 3, topA + 1, topA + 4.2, A.z0 + 3, A.z1 - 5));
  group.add(boxMesh(roofMat, B.x0 + 1.5, B.x1 - 1.5, topB + 1, topB + 2.8, B.z0 + 3, B.z1 - 4));

  // --- the "from nothing" construction line: a warm ring that rides the clip height
  const ringMat = new MeshBasicMaterial({ color: new Color(3.2, 1.9, 0.9), transparent: true, blending: AdditiveBlending, depthWrite: false });
  const ring = new Group();
  const t = 0.12;
  const x0 = A.x0 - 0.3, x1 = B.x1 + 0.3, z0 = A.z0 - 0.3, z1 = SPINE.z1 + 0.3;
  ring.add(boxMesh(ringMat, x0, x1, -t, t, z1 - t, z1 + t, { cast: false, receive: false }));
  ring.add(boxMesh(ringMat, x0, x1, -t, t, z0 - t, z0 + t, { cast: false, receive: false }));
  ring.add(boxMesh(ringMat, x0 - t, x0 + t, -t, t, z0, z1, { cast: false, receive: false }));
  ring.add(boxMesh(ringMat, x1 - t, x1 + t, -t, t, z0, z1, { cast: false, receive: false }));
  ring.visible = false;
  ring.traverse((o) => (o.userData.noRise = true));
  group.add(ring);

  return {
    group,
    railMat,
    windowMats: [glassA, glassB, lobby],
    /** 0 = empty lot, 1 = complete. */
    setRise(k) {
      const done = k >= 0.999;
      const h = k * (TOWER_TOP + 1);
      riseHeight.value = done ? 1e5 : h;
      ring.visible = k > 0.001 && !done;
      ring.position.y = h;
      ringMat.opacity = Math.min(1, k * 8) * Math.min(1, (1 - k) * 6);
    },
  };
}
