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
import { EYE } from './dims.js';
import { DECK, FLOORS } from './floorplan.js';

const deckEye = DECK.top + 1.6;
// the patio door's open half (house.js parks the sliding panel over the fixed one)
const back = FLOORS[0].exterior.find((w) => w.id === 'back');
const patio = back.openings.find((o) => o.type === 'patio');
const doorX = back.a[0] - (patio.at + patio.w / 4); // the back wall runs from x = 6 towards x = −6

// Every height stays under ~25 m: this is a house, not a tower.
export const KEYS = [
  // 01 THE SITE — opens behind the black logo screen (config.js hero beat), already
  // high over the lot looking down, so the black lifts straight onto the floor plan
  // as it draws itself; the camera settles slowly while the plan completes
  { p: 0.0, pos: [3.0, 31, 6.2], look: [3.0, 0, -1.2], fov: 44 },
  { p: 0.15, pos: [3.0, 24, 5.0], look: [3.0, 0, -1.0], fov: 46 },
  // footings and slab come up; the camera drops and starts to circle
  { p: 0.19, pos: [0.5, 17, 11.5], look: [2.0, 0.6, -1.5], fov: 43 },
  // 02 THE BUILD — orbit low around the framing
  // (side yards are ~4 m wide, so the camera crosses them above the neighbours' garage roofs)
  { p: 0.235, pos: [-10.5, 5.0, 15.5], look: [1.0, 2.4, -0.8], fov: 42 },
  { p: 0.285, pos: [-12.5, 7.0, 1.5], look: [0.0, 2.8, -1.2], fov: 44 },
  { p: 0.335, pos: [-11.5, 9.5, -16], look: [1.0, 4.6, -1.0], fov: 42 },
  { p: 0.38, pos: [1.5, 11.5, -20.5], look: [2.0, 5.6, -1.0], fov: 42 },
  { p: 0.42, pos: [12.5, 11.5, -16.5], look: [2.5, 5.0, -1.0], fov: 42 },
  { p: 0.445, pos: [15.5, 15.0, 9.5], look: [1.5, 4.0, 0.0], fov: 44 },
  // 03 THE DETAIL — over the garage side to the front, then low and close to the brick and trim
  { p: 0.47, pos: [15.0, 6.0, 15.5], look: [4.0, 3.6, 1.0], fov: 42 },
  { p: 0.53, pos: [7.5, 1.9, 13.5], look: [2.0, 4.4, 4.0], fov: 44 },
  { p: 0.58, pos: [-7.6, 2.6, 8.0], look: [-6.2, 2.0, -6.0], fov: 46 },
  // 04 THE OUTDOOR ROOM — down the side yard into the backyard, and watch the deck go in
  { p: 0.61, pos: [-8.0, 3.4, -11.8], look: [-3.3, 1.1, -7.5], fov: 46 },
  { p: 0.645, pos: [-11.5, 5.0, -17.5], look: [-3.3, 0.9, -7.0], fov: 42 },
  { p: 0.685, pos: [-5.0, 4.0, -17.5], look: [-3.3, 1.1, -7.0], fov: 42 },
  { p: 0.725, pos: [0.8, 3.0, -15.0], look: [-3.0, 1.7, -6.5], fov: 44 },
  // 05 THE FINISH — up the deck stairs, through the patio door, kitchen → living room
  { p: 0.775, pos: [DECK.stairs.at, deckEye - 0.6, -11.6], look: [doorX, 2.4, -5], fov: 46 },
  { p: 0.815, pos: [doorX, deckEye, -7.4], look: [doorX, EYE - 0.2, -3], fov: 48 },
  { p: 0.855, pos: [doorX, EYE, -4.25], look: [-0.6, EYE - 0.55, -2.6], fov: 50 },
  { p: 0.91, pos: [doorX + 0.2, EYE, -1.7], look: [-5.6, EYE - 0.85, 2.3], fov: 50 },
  { p: 1.0, pos: [-1.0, EYE, -0.9], look: [-4.6, EYE - 0.7, 3.8], fov: 52 },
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
