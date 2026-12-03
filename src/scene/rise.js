/**
 * THE BUILD SEQUENCE — every construction stage is revealed by a sweep:
 * fragments past a moving plane (world space, along `axis`) are discarded,
 * and a thin band of brand gold glows at the sweep front, so walls read as
 * extruding up out of the plan lines and joists / trusses / boards as being
 * laid one after another.
 *
 * Everything is a pure function of the master progress, so scrolling back up
 * un-builds the house smoothly.
 *
 * (Material clipping planes would do the same, but three's compile() can't
 * pre-compile them. A uniform keeps every program identical at all times,
 * so the whole build compiles once, up front.)
 */
import { Color, MathUtils, MeshDepthMaterial, RGBADepthPacking, Vector3 } from 'three';
import { LEVELS, FRAMING, HOUSE, GARAGE, ROOFS, DECK } from './floorplan.js';

export const GOLD = new Color('#c9a46e'); // the brand gold (--gold in main.css)

// sweep extents come from the plan, so editing floorplan.js keeps every sweep in step
const L = LEVELS;
const roofTop = Math.max(...ROOFS.map((r) => {
  const half = ((r.ridge === 'x' ? r.z1 - r.z0 : r.x1 - r.x0) / 2) + FRAMING.ext / 2;
  return r.base + 0.09 + half * r.pitch + 0.2;
}));
const garageTop = L.garage + L.garageWall;
const deckBeamTop = DECK.top - DECK.board.t - DECK.joist.d;

/**
 * Stage timings on master progress. `p` = [start, end]; the sweep runs from
 * `from` to `to` (metres along `axis`) with smoothstep easing in between.
 * `glow` scales the gold band at the sweep front. Edit `p` to retime the build;
 * chapter ranges live in src/config.js.
 */
export const STAGES = {
  // 0.07–0.15  the plan draws itself (blueprint.js has its own sub-timing)
  plan: { p: [0.08, 0.142] },
  planLabels: { p: [0.118, 0.15] },
  // 0.15–0.20  footings and foundation rise out of the plan lines, then the slab is poured
  footings: { p: [0.15, 0.166], axis: [0, 1, 0], from: -0.06, to: L.footing + 0.02 },
  foundation: { p: [0.162, 0.184], axis: [0, 1, 0], from: L.footing, to: L.foundation + 0.02 },
  slab: { p: [0.18, 0.2], axis: [1, 0, 0], from: HOUSE.x0 - 0.4, to: GARAGE.x1 + 0.4 },
  // 0.20–0.30  main-floor walls extrude as stud framing, then the garage
  frameMain: { p: [0.203, 0.255], axis: [0, 1, 0], from: L.main - 0.02, to: L.main + L.mainWall + 0.03 },
  frameMainInt: { p: [0.228, 0.274], axis: [0, 1, 0], from: L.main - 0.02, to: L.main + L.mainWall + 0.03 },
  frameGarage: { p: [0.25, 0.292], axis: [0, 1, 0], from: L.garage - 0.03, to: garageTop + 0.05 },
  // 0.30–0.38  second-floor joists, subfloor, upper plan + walls, roof trusses
  joists: { p: [0.298, 0.318], axis: [1, 0, 0], from: HOUSE.x0 - 0.3, to: HOUSE.x1 + 0.3, glow: 0.8 },
  subfloor: { p: [0.31, 0.326], axis: [1, 0, 0], from: HOUSE.x0 - 0.3, to: HOUSE.x1 + 0.3 },
  upperPlan: { p: [0.318, 0.33] },
  frameUpper: { p: [0.326, 0.35], axis: [0, 1, 0], from: L.upper - 0.02, to: L.eave + 0.05 },
  frameUpperInt: { p: [0.334, 0.356], axis: [0, 1, 0], from: L.upper - 0.02, to: L.eave + 0.05 },
  trusses: { p: [0.352, 0.378], axis: [1, 0, 0], from: HOUSE.x0 - 0.5, to: HOUSE.x1 + 0.5, glow: 0.7 },
  garageTrusses: { p: [0.36, 0.38], axis: [0, 0, -1], from: -(GARAGE.z1 + 0.4), to: -(GARAGE.z0 - 0.4), glow: 0.7 },
  // 0.38–0.45  sheathing, shingles, brick, siding, trim, glazing
  sheathing: { p: [0.38, 0.396], axis: [0, 1, 0], from: 0.1, to: roofTop + 0.3 },
  roofDeck: { p: [0.388, 0.402], axis: [1, 0, 0], from: HOUSE.x0 - 0.6, to: GARAGE.x1 + 0.6 },
  shingles: { p: [0.398, 0.416], axis: [0, 1, 0], from: garageTop - 0.3, to: roofTop + 0.4 },
  brick: { p: [0.405, 0.425], axis: [0, 1, 0], from: 0.0, to: L.brickTop + 0.15 },
  siding: { p: [0.417, 0.433], axis: [0, 1, 0], from: L.brickTop - 0.1, to: roofTop + 0.2 },
  trim: { p: [0.424, 0.438], axis: [0, 1, 0], from: -0.1, to: roofTop + 0.5 },
  finish: { p: [0.42, 0.44], axis: [0, 1, 0], from: L.main - 0.1, to: L.eave + 0.1 }, // drywall, floors, ceilings, stair
  glaze: { p: [0.432, 0.45] }, // windows fade in, then light up warm
  landscape: { p: [0.44, 0.475], axis: [0, 0, 1], from: -25, to: 15 }, // sod rolls out, porch + driveway go in
  // chapter 04  the deck
  deckFootings: { p: [0.6, 0.615], axis: [0, 1, 0], from: -0.05, to: DECK.footing.top + 0.02 },
  deckFrame: { p: [0.613, 0.634], axis: [0, 1, 0], from: 0.1, to: deckBeamTop + 0.01 }, // posts + beam
  deckJoists: { p: [0.632, 0.655], axis: [1, 0, 0], from: DECK.x0 - 0.1, to: DECK.x1 + 0.1, glow: 0.8 },
  decking: { p: [0.655, 0.69], axis: [0, 0, -1], from: -(DECK.z0 + 0.05), to: -(DECK.z1 - 0.1) },
  deckStairs: { p: [0.676, 0.696], axis: [0, 1, 0], from: -0.05, to: DECK.top + 0.03 },
  railing: { p: [0.69, 0.722], axis: [0, 1, 0], from: DECK.top - 0.02, to: DECK.top + DECK.railing.h + 0.1 },
};

/** Smoothstep progress (0 → 1) of a stage at master progress p. */
export function stageK(name, p) {
  const s = STAGES[name];
  return MathUtils.smoothstep(p, s.p[0], s.p[1]);
}

/**
 * Patch a material so fragments past `u.uRev` along `u.uRevAxis` are discarded,
 * with a gold glow band at the front. Works with instancing and shadow depth.
 */
export function withReveal(material, u) {
  material.userData.reveal = u;
  const prev = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    prev.call(material, shader, renderer);
    shader.uniforms.uRev = u.uRev;
    shader.uniforms.uRevAxis = u.uRevAxis;
    shader.uniforms.uRevGlow = u.uRevGlow;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRevPos;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        {
          vec4 rp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            rp = instanceMatrix * rp;
          #endif
          vRevPos = (modelMatrix * rp).xyz;
        }`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vRevPos;\nuniform float uRev;\nuniform vec3 uRevAxis;\nuniform vec3 uRevGlow;'
      )
      .replace('void main() {', 'void main() {\n  float revD = uRev - dot(vRevPos, uRevAxis);\n  if (revD < 0.0) discard;')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n  totalEmissiveRadiance += uRevGlow * (1.0 - smoothstep(0.0, 0.14, revD));'
      );
  };
  material.customProgramCacheKey = () => prevKey() + '|reveal';
  return material;
}

/** Set a property on a material and on every stage copy made of it. */
const variants = new WeakMap();
export function setAll(base, prop, value) {
  for (const m of variants.get(base) ?? [base]) m[prop] = value;
}

const depthProto = () => new MeshDepthMaterial({ depthPacking: RGBADepthPacking });

/**
 * One construction stage: owns the sweep uniforms, patches the materials
 * handed to it, and shows/hides its meshes as the sweep passes.
 */
export class Stage {
  constructor(name) {
    const s = STAGES[name];
    if (!s) throw new Error(`unknown stage ${name}`);
    this.name = name;
    this.def = s;
    this.u = {
      uRev: { value: 1e5 },
      uRevAxis: { value: new Vector3(...(s.axis ?? [0, 1, 0])) },
      uRevGlow: { value: new Color(0, 0, 0) },
    };
    this.depth = s.axis ? withReveal(depthProto(), this.u) : null;
    this.objects = [];
    this.mats = new Map();
    this.k = -1;
  }

  /** A stage-local copy of a material, patched with this stage's sweep. */
  mat(base) {
    if (!this.def.axis) return base;
    let m = this.mats.get(base);
    if (!m) {
      m = base.clone();
      withReveal(m, this.u);
      this.mats.set(base, m);
      if (!variants.has(base)) variants.set(base, [base]);
      variants.get(base).push(m);
    }
    return m;
  }

  /** Register a mesh (or group of meshes): their materials become stage materials. */
  add(obj) {
    obj.traverse((o) => {
      if (!o.isMesh) return;
      if (this.def.axis) {
        o.material = Array.isArray(o.material) ? o.material.map((m) => this.mat(m)) : this.mat(o.material);
        if (o.castShadow) o.customDepthMaterial = this.depth;
      }
    });
    this.objects.push(obj);
    return obj;
  }

  update(p) {
    const k = stageK(this.name, p);
    if (k === this.k) return k;
    this.k = k;
    const s = this.def;
    const vis = k > 0;
    for (const o of this.objects) o.visible = vis;
    if (s.axis) {
      const done = k >= 1;
      this.u.uRev.value = done ? 1e5 : s.from + (s.to - s.from) * k;
      // glow peaks mid-sweep and dies out as the stage completes
      const g = done ? 0 : Math.min(1, k * 6) * Math.min(1, (1 - k) * 5) * (this.def.glow ?? 1.6);
      this.u.uRevGlow.value.copy(GOLD).multiplyScalar(g);
    }
    return k;
  }
}
