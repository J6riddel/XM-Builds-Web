/**
 * THE CAMERA FLIGHT — one keyframe list, evaluated at the master progress.
 * p    : master scroll progress (0 → 1) where the camera reaches this key
 * pos  : camera position (metres)
 * look : point the camera looks at
 * fov  : vertical field of view
 * Positions are interpolated with a time-aware cubic Hermite spline, so the
 * camera keeps its momentum through keys instead of stopping at each one.
 * The camera is then damped toward the evaluated point by the caller.
 */
import { Vector3 } from 'three';
import { UNIT_Y, UNIT } from './dims.js';

const eye = UNIT_Y + 1.5; // standing eye height inside the residence

export const KEYS = [
  // 01 THE SITE — across the street at sunset, the vacant lot, palms and fence
  { p: 0.0, pos: [5, 4.6, 66], look: [-3, 6.5, 0], fov: 42 },
  { p: 0.07, pos: [2, 3.6, 49], look: [-1, 8, 0], fov: 41 },
  // 02 THE TOWER — pull back and look up as it rises; then wide against the skyline
  { p: 0.15, pos: [-20, 5, 66], look: [0, 36, 0], fov: 44 },
  { p: 0.25, pos: [-58, 16, 98], look: [2, 54, 0], fov: 38 },
  { p: 0.36, pos: [-125, 32, 165], look: [14, 56, -16], fov: 34 },
  // 03 THE SEAM — fly up alongside and orbit the stone spine
  { p: 0.46, pos: [44, 44, 56], look: [7, 60, 9], fov: 38 },
  { p: 0.54, pos: [22, 84, 36], look: [6.5, 78, 10], fov: 40 },
  // 04 THE LOGGIA — orbit round to the recessed room, then approach
  { p: 0.62, pos: [-38, 58, 50], look: [-6, UNIT_Y + 1, 8], fov: 40 },
  { p: 0.7, pos: [-23, UNIT_Y + 3.2, 25], look: [-5, UNIT_Y + 1.2, 7], fov: 42 },
  // 05 THE INTERIOR — over the balustrade, through the glass, living room → kitchen
  { p: 0.76, pos: [-2.8, eye + 0.05, UNIT.zEdge + 0.9], look: [-2.2, eye - 0.25, 3], fov: 46 },
  { p: 0.81, pos: [-1.6, eye, UNIT.zGlass - 1.2], look: [0.2, eye - 0.55, -1], fov: 50 },
  { p: 0.88, pos: [0.4, eye - 0.05, 3.4], look: [-5.5, eye - 0.6, -0.4], fov: 50 },
  { p: 0.94, pos: [-4.6, eye, 3.9], look: [-8.6, eye - 0.75, 0.6], fov: 50 },
  { p: 1.0, pos: [-8.4, eye - 0.05, 3.1], look: [-3.5, eye + 0.1, 14], fov: 52 },
];

const keys = KEYS.map((k) => ({ p: k.p, pos: new Vector3(...k.pos), look: new Vector3(...k.look), fov: k.fov }));

// finite-difference tangents (per unit of progress); zero at the ends so the flight eases in/out
function tangents(field) {
  return keys.map((k, i) => {
    if (i === 0 || i === keys.length - 1) return new Vector3();
    const a = keys[i - 1];
    const b = keys[i + 1];
    return b[field].clone().sub(a[field]).divideScalar(b.p - a.p);
  });
}
const tPos = tangents('pos');
const tLook = tangents('look');

function hermite(out, p0, m0, p1, m1, u, dt) {
  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;
  return out
    .copy(p0).multiplyScalar(h00)
    .addScaledVector(m0, h10 * dt)
    .addScaledVector(p1, h01)
    .addScaledVector(m1, h11 * dt);
}

/** Evaluate the path at progress p into { pos, look, fov }. */
export function sampleCamera(p, out) {
  p = Math.min(1, Math.max(0, p));
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1].p) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const dt = b.p - a.p;
  const u = dt > 0 ? (p - a.p) / dt : 0;
  hermite(out.pos, a.pos, tPos[i], b.pos, tPos[i + 1], u, dt);
  hermite(out.look, a.look, tLook[i], b.look, tLook[i + 1], u, dt);
  const s = u * u * (3 - 2 * u);
  out.fov = a.fov + (b.fov - a.fov) * s;
  return out;
}
