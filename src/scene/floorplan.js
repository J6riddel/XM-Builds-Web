/**
 * THE FLOOR PLAN — the house is plain data in metres. Every 3D part of the
 * build (blueprint lines, footings, slab, stud framing, joists, trusses,
 * sheathing, brick, siding, trim, glazing, the deck and the interior walls)
 * is generated from this file, so editing the plan changes the house.
 *
 * Coordinates: x runs east (+) / west (−), z runs towards the street (+),
 * y is up. The house is centred on the origin with its front wall facing the
 * street; the backyard is −z.
 *
 * Walls are centreline segments { a: [x, z], b: [x, z] }.
 * Openings sit on a wall:
 *   at    distance along the wall from `a` to the opening's centre
 *   w     opening width
 *   sill  sill height above that floor (0 for doors)
 *   head  head height above that floor
 *   type  'window' | 'door' | 'patio' | 'garage' | 'opening' (cased, no door)
 *   glass 'clear' = see-through into the furnished rooms; otherwise the pane
 *         glows warm at dusk (rooms the camera never enters)
 *   swing +1 / −1 picks which side an interior door swings to (plan symbol only)
 *
 * A typical York Region two-storey: ~12 m × 10 m with an attached 2-car garage.
 */

/** Vertical datums (metres above grade). */
export const LEVELS = {
  footing: 0.2, // top of the strip footings (shown just proud of grade)
  foundation: 0.97, // top of the poured foundation walls
  main: 1.25, // finished main floor (top of the slab / floor deck)
  mainWall: 2.75, // main-floor wall height, plate to plate (9 ft)
  joist: 0.286, // second-floor joists (2×12)
  subfloor: 0.016,
  upperWall: 2.45, // upper-floor wall height (8 ft)
  garage: 0.15, // garage slab
  garageWall: 2.75,
};
LEVELS.upper = LEVELS.main + LEVELS.mainWall + LEVELS.joist + LEVELS.subfloor; // 4.30
LEVELS.eave = LEVELS.upper + LEVELS.upperWall; // 6.75 — top plate under the trusses
LEVELS.brickTop = LEVELS.upper; // brick to the second-floor line, siding above

/** Framing sizes (metres). Exterior 2×6, interior 2×4, studs at 400 mm centres. */
export const FRAMING = {
  ext: 0.14,
  int: 0.089,
  stud: 0.038,
  spacing: 0.4,
  header: 0.235, // 2-ply 2×10 over openings
  garageHeader: 0.3, // LVL over the garage door
  joistSpacing: 0.4,
  trussSpacing: 0.6,
  sheathing: 0.011,
};

/** Footprint corners (for dimensions, the slab and the roof). */
export const HOUSE = { x0: -6, x1: 6, z0: -5, z1: 5 };
export const GARAGE = { x0: 6, x1: 12.2, z0: -4.4, z1: 2.4 };

export const FLOORS = [
  {
    id: 'main',
    y: LEVELS.main,
    height: LEVELS.mainWall,
    exterior: [
      {
        id: 'front', a: [-6, 5], b: [6, 5],
        openings: [
          { type: 'window', at: 2.4, w: 2.0, sill: 0.55, head: 2.3, glass: 'clear' }, // living
          { type: 'window', at: 6.6, w: 1.6, sill: 0.55, head: 2.3, glass: 'clear' }, // dining
          { type: 'door', at: 10.3, w: 1.0, sill: 0, head: 2.3 }, // front door
        ],
      },
      {
        id: 'east', a: [6, 5], b: [6, -5],
        openings: [
          { type: 'door', at: 8.4, w: 0.86, sill: 0, head: 2.05 }, // mudroom → garage
        ],
      },
      {
        id: 'back', a: [6, -5], b: [-6, -5],
        openings: [
          { type: 'window', at: 1.7, w: 0.8, sill: 1.2, head: 2.1 }, // mudroom
          { type: 'window', at: 5.7, w: 1.4, sill: 1.05, head: 2.1, glass: 'clear' }, // kitchen sink
          { type: 'patio', at: 9.4, w: 1.8, sill: 0, head: 2.1, glass: 'clear' }, // patio door to the deck
        ],
      },
      {
        id: 'west', a: [-6, -5], b: [-6, 5],
        openings: [
          { type: 'window', at: 2.2, w: 1.0, sill: 1.05, head: 2.1, glass: 'clear' }, // kitchen
          { type: 'window', at: 5.3, w: 0.9, sill: 0.55, head: 2.3, glass: 'clear' }, // living, left of the fireplace
          { type: 'window', at: 9.0, w: 0.9, sill: 0.55, head: 2.3, glass: 'clear' }, // living, right of the fireplace
        ],
      },
    ],
    interior: [
      {
        a: [2.6, -5], b: [2.6, 5],
        openings: [
          { type: 'door', at: 1.2, w: 0.86, sill: 0, head: 2.05, swing: 1 }, // kitchen → mudroom
          { type: 'opening', at: 8.6, w: 1.6, sill: 0, head: 2.3 }, // foyer → dining
        ],
      },
      { a: [2.6, -2.6], b: [6, -2.6], openings: [] }, // mudroom | powder + under-stair
      { a: [2.6, -0.6], b: [4.9, -0.6], openings: [{ type: 'door', at: 1.15, w: 0.76, sill: 0, head: 2.05, swing: -1 }] }, // powder
      { a: [4.9, -2.6], b: [4.9, 1.6], openings: [] }, // stair wall
    ],
    rooms: [
      { name: 'KITCHEN', at: [-1.6, -3.0] },
      { name: 'LIVING', at: [-3.6, 2.3] },
      { name: 'DINING', at: [0.8, 2.3] },
      { name: 'FOYER', at: [3.9, 3.4] },
      { name: 'POWDER', at: [3.75, -1.6], small: true },
      { name: 'MUDROOM', at: [4.3, -3.9], small: true },
      { name: 'GARAGE', at: [9.1, -1.0] },
    ],
    stair: { x0: 4.9, x1: 6.0, z0: -2.3, z1: 1.6, up: -1 }, // rises towards −z, from the foyer
  },
  {
    id: 'upper',
    y: LEVELS.upper,
    height: LEVELS.upperWall,
    exterior: [
      {
        id: 'front', a: [-6, 5], b: [6, 5],
        openings: [
          { type: 'window', at: 2.3, w: 1.5, sill: 0.75, head: 2.15 }, // bedroom 2
          { type: 'window', at: 7.2, w: 1.5, sill: 0.75, head: 2.15 }, // bedroom 3
          { type: 'window', at: 10.9, w: 0.8, sill: 1.2, head: 2.15 }, // laundry
        ],
      },
      {
        id: 'east', a: [6, 5], b: [6, -5],
        openings: [
          { type: 'window', at: 1.7, w: 0.6, sill: 1.2, head: 2.15 }, // laundry
          { type: 'window', at: 9.1, w: 0.6, sill: 1.3, head: 2.15 }, // main bath
        ],
      },
      {
        id: 'back', a: [6, -5], b: [-6, -5],
        openings: [
          { type: 'window', at: 1.7, w: 0.8, sill: 1.3, head: 2.15 }, // main bath
          { type: 'window', at: 4.6, w: 0.9, sill: 1.3, head: 2.15 }, // ensuite
          { type: 'window', at: 8.8, w: 2.0, sill: 0.75, head: 2.15 }, // primary bedroom
        ],
      },
      {
        id: 'west', a: [-6, -5], b: [-6, 5],
        openings: [
          { type: 'window', at: 2.3, w: 1.2, sill: 0.75, head: 2.15 }, // primary bedroom
          { type: 'window', at: 7.6, w: 1.2, sill: 0.75, head: 2.15 }, // bedroom 2
        ],
      },
    ],
    interior: [
      { a: [-6, -0.4], b: [2.6, -0.4], openings: [{ type: 'door', at: 5.3, w: 0.86, sill: 0, head: 2.05, swing: -1 }] }, // primary
      {
        a: [0.2, -5], b: [0.2, -0.4],
        openings: [
          { type: 'door', at: 1.5, w: 0.76, sill: 0, head: 2.05, swing: 1 }, // ensuite
          { type: 'door', at: 3.6, w: 0.76, sill: 0, head: 2.05, swing: 1 }, // walk-in closet
        ],
      },
      { a: [0.2, -2.4], b: [2.6, -2.4], openings: [] },
      { a: [2.6, -5], b: [2.6, -0.4], openings: [] },
      { a: [2.6, -3.3], b: [6, -3.3], openings: [{ type: 'door', at: 1.0, w: 0.76, sill: 0, head: 2.05, swing: 1 }] }, // main bath
      { a: [-1.4, -0.4], b: [-1.4, 5], openings: [{ type: 'door', at: 0.55, w: 0.86, sill: 0, head: 2.05, swing: 1 }] }, // bedroom 2
      { a: [-1.4, 0.7], b: [3.8, 0.7], openings: [{ type: 'door', at: 2.4, w: 0.86, sill: 0, head: 2.05, swing: -1 }] }, // bedroom 3
      { a: [3.8, 0.7], b: [3.8, 5], openings: [] },
      { a: [3.8, 1.6], b: [6, 1.6], openings: [{ type: 'door', at: 0.55, w: 0.76, sill: 0, head: 2.05, swing: -1 }] }, // laundry
    ],
    /** Half-height guard walls (around the stair opening). */
    guards: [{ a: [4.9, -2.3], b: [4.9, 1.6], h: 0.92 }],
    rooms: [
      { name: 'PRIMARY BEDROOM', at: [-2.9, -2.7] },
      { name: 'ENSUITE', at: [1.4, -3.7], small: true },
      { name: 'W.I.C.', at: [1.4, -1.4], small: true },
      { name: 'BATH', at: [4.3, -4.15], small: true },
      { name: 'BEDROOM 2', at: [-3.7, 2.4] },
      { name: 'BEDROOM 3', at: [1.2, 2.9] },
      { name: 'LAUNDRY', at: [4.9, 3.3], small: true },
    ],
    /** Holes in this floor's deck (joists are headered off around them). */
    floorOpenings: [{ x0: 4.9, x1: 6.0, z0: -2.3, z1: 1.6 }],
  },
];

/** The attached garage: single storey, its own slab and front-gable roof. */
export const GARAGE_PLAN = {
  ...GARAGE,
  y: LEVELS.garage,
  height: LEVELS.garageWall,
  exterior: [
    { id: 'g-front', a: [6, 2.4], b: [12.2, 2.4], openings: [{ type: 'garage', at: 3.1, w: 4.9, sill: 0, head: 2.15 }] },
    { id: 'g-east', a: [12.2, 2.4], b: [12.2, -4.4], openings: [{ type: 'window', at: 3.4, w: 1.0, sill: 1.2, head: 2.1 }] },
    { id: 'g-back', a: [12.2, -4.4], b: [6, -4.4], openings: [{ type: 'door', at: 1.6, w: 0.86, sill: 0, head: 2.05 }] },
  ],
};

/** Roofs: gable, 6/12 pitch, trusses at 600 mm centres. */
export const ROOFS = [
  { id: 'house', x0: -6, x1: 6, z0: -5, z1: 5, base: LEVELS.eave, ridge: 'x', pitch: 0.5, eave: 0.45, rake: 0.3 },
  // the garage's west side dies into the house wall, so it has no eave there
  { id: 'garage', x0: 6, x1: 12.2, z0: -4.4, z1: 2.4, base: LEVELS.garage + LEVELS.garageWall, ridge: 'z', pitch: 0.5, eave: 0.35, rake: 0.3, noEave: 'x0' },
];

/** Front porch: a poured landing with steps down to the walk. */
export const PORCH = { x0: 3.3, x1: 5.5, z0: 5.07, z1: 6.4, top: LEVELS.main - 0.03, stepRun: 0.28 };

/**
 * The raised deck off the kitchen patio door.
 * Ledger on the back wall (z0), outer edge at z1. Boards run along x.
 */
export const DECK = {
  x0: -6.0,
  x1: -0.6,
  z0: -5.2, // ledger line: the face of the brick
  z1: -8.8,
  top: 1.07, // top of the decking: one step below the patio door sill
  material: 'cedar', // 'cedar' | 'composite' — changes the board colour
  footing: { dia: 0.3, spacing: 1.8, top: 0.12 }, // sonotube piers, below frost
  post: 0.14, // 6×6
  beam: { inset: 0.5, w: 0.114, d: 0.235 }, // 3-ply 2×10, set back from the edge
  joist: { spacing: 0.4, w: 0.038, d: 0.184 }, // 2×8 at 400 mm centres
  board: { w: 0.14, gap: 0.006, t: 0.025 },
  railing: { h: 0.92, postSpacing: 1.8, baluster: 0.12 },
  stairs: { at: -3.6, w: 1.3, riser: 0.18, run: 0.27 }, // on the outer edge, centred on x = at (in line with the patio door)
};

/** Overall dimension strings drawn with the blueprint. `offset` is measured to the left of a → b. */
export const DIMENSIONS = [
  { a: [-6, 5], b: [6, 5], offset: 2.2 }, // house width along the front
  { a: [6, 2.4], b: [12.2, 2.4], offset: 4.8 }, // garage width
  { a: [-6, -5], b: [-6, 5], offset: 2.0 }, // house depth along the west side
  { a: [12.2, 2.4], b: [12.2, -4.4], offset: 1.6 }, // garage depth
];
