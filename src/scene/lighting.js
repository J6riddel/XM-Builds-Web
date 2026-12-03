/**
 * LIGHTING SCRIPT — the time of day follows the master progress.
 * Sunset on the empty lot → blue dusk while the house goes up → warm amber inside.
 * Each key is blended into the next with smoothstep.
 */
import { Color, MathUtils, Vector3 } from 'three';

export const LIGHT_KEYS = [
  {
    p: 0.0, // sunset over the lot
    sunAz: -8, sunEl: 7.0, sun: '#ffa060', sunI: 3.0,
    top: '#1d3466', mid: '#55709f', horizon: '#f29a66', glow: '#ff8a48', glowK: 0.8,
    hemiSky: '#8fa4cc', hemiGround: '#4a3426', hemiI: 0.6,
    fill: '#6f8dcc', fillI: 0.15, fog: '#b28a82', fogD: 0.0042,
    exposure: 0.9, env: 1.0, city: 0.35, interior: 0.25, bloom: 0.5, envMap: 'sunset',
  },
  {
    p: 0.24, // framing against the sky
    sunAz: -38, sunEl: 7.5, sun: '#ffa060', sunI: 3.2,
    top: '#1f4180', mid: '#6584b6', horizon: '#f3a678', glow: '#ff8a4c', glowK: 0.9,
    hemiSky: '#8ea7d0', hemiGround: '#4a3426', hemiI: 0.6,
    fill: '#6f8dcc', fillI: 0.2, fog: '#b19088', fogD: 0.004,
    exposure: 0.95, env: 1.05, city: 0.5, interior: 0.35, bloom: 0.45, envMap: 'sunset',
  },
  {
    p: 0.36, // trusses and the roofline
    sunAz: -55, sunEl: 5.5, sun: '#ff9550', sunI: 3.4,
    top: '#1b3a72', mid: '#5874a8', horizon: '#f19564', glow: '#ff7f40', glowK: 1.0,
    hemiSky: '#839ccb', hemiGround: '#3f2c22', hemiI: 0.55,
    fill: '#6f8dcc', fillI: 0.25, fog: '#9c8084', fogD: 0.0038,
    exposure: 1.0, env: 1.05, city: 0.75, interior: 0.45, bloom: 0.45, envMap: 'sunset',
  },
  {
    p: 0.5, // blue hour on the finished house
    sunAz: 20, sunEl: 3.5, sun: '#ffa872', sunI: 1.5,
    top: '#152e5e', mid: '#3d5a90', horizon: '#d6957e', glow: '#f07a4a', glowK: 0.75,
    hemiSky: '#7189bd', hemiGround: '#2c2228', hemiI: 0.5,
    fill: '#6f8dcc', fillI: 0.35, fog: '#6f7090', fogD: 0.004,
    exposure: 1.0, env: 1.0, city: 1.0, interior: 0.6, bloom: 0.45, envMap: 'dusk',
  },
  {
    p: 0.68, // dusk on the deck
    sunAz: -40, sunEl: 1.6, sun: '#ff8448', sunI: 0.8,
    top: '#0f2454', mid: '#2b4682', horizon: '#9c7d8c', glow: '#d0643e', glowK: 0.55,
    hemiSky: '#5f78b0', hemiGround: '#261d22', hemiI: 0.35,
    fill: '#5f7fc4', fillI: 0.35, fog: '#4c5677', fogD: 0.0042,
    exposure: 1.0, env: 0.7, city: 1.25, interior: 1.0, bloom: 0.4, envMap: 'dusk',
  },
  {
    p: 0.8, // inside: amber against blue
    sunAz: -40, sunEl: 0.3, sun: '#ff7a40', sunI: 0.15,
    top: '#0a1b44', mid: '#18346c', horizon: '#3e5486', glow: '#a85a46', glowK: 0.35,
    hemiSky: '#4d68a6', hemiGround: '#2b2018', hemiI: 0.08,
    fill: '#4f70bd', fillI: 0.3, fog: '#27345a', fogD: 0.0035,
    exposure: 1.0, env: 0.14, city: 1.4, interior: 1.0, bloom: 0.28, envMap: 'interior',
  },
  {
    p: 1.0,
    sunAz: -40, sunEl: 0.0, sun: '#ff7a40', sunI: 0.05,
    top: '#081840', mid: '#152f66', horizon: '#34497c', glow: '#984f40', glowK: 0.3,
    hemiSky: '#4a64a0', hemiGround: '#2b2018', hemiI: 0.07,
    fill: '#4f70bd', fillI: 0.32, fog: '#24315a', fogD: 0.0035,
    exposure: 1.0, env: 0.14, city: 1.5, interior: 1.0, bloom: 0.28, envMap: 'interior',
  },
];

const colorKeys = ['sun', 'top', 'mid', 'horizon', 'glow', 'hemiSky', 'hemiGround', 'fill', 'fog'];
const numKeys = ['sunAz', 'sunEl', 'sunI', 'glowK', 'hemiI', 'fillI', 'fogD', 'exposure', 'env', 'city', 'interior', 'bloom'];

const parsed = LIGHT_KEYS.map((k) => {
  const o = { ...k };
  for (const c of colorKeys) o[c] = new Color(k[c]);
  return o;
});

const state = {};
for (const c of colorKeys) state[c] = new Color();

/** Returns the interpolated lighting state (shared object — don't keep references). */
export function sampleLighting(p) {
  let i = 0;
  while (i < parsed.length - 2 && p > parsed[i + 1].p) i++;
  const a = parsed[i];
  const b = parsed[i + 1];
  const u = MathUtils.smoothstep(p, a.p, b.p);
  for (const c of colorKeys) state[c].copy(a[c]).lerp(b[c], u);
  for (const n of numKeys) state[n] = a[n] + (b[n] - a[n]) * u;
  state.envMap = u < 0.5 ? a.envMap : b.envMap;
  return state;
}

export function sunDirection(azDeg, elDeg, out = new Vector3()) {
  // azimuth 0 = towards -Z (behind the lot, seen from the street); positive = east (+X)
  const az = MathUtils.degToRad(azDeg);
  const el = MathUtils.degToRad(elDeg);
  return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
}
