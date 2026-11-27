/**
 * World dimensions in metres. The lot is centred on the origin,
 * +Y is up, the street runs east–west along +Z (towards the hero camera).
 * Camera keyframes (cameraPath.js) are written against these numbers.
 */
export const FLOOR_H = 3.6;
export const SLAB = 0.32;

/** Mass A — the glass shaft. */
export const A = { x0: -13, x1: 5, z0: -10, z1: 10, floors: 30 };
/** The stone spine (the seam). Runs past the roof of A. */
export const SPINE = { x0: 5, x1: 9, z0: -11, z1: 12, height: 30 * FLOOR_H + 7.2 };
/** Mass B — the low east wing with balconies. */
export const B = { x0: 9, x1: 15.5, z0: -8, z1: 8.5, floors: 21 };

/** The residence the camera enters: floor index and its recessed loggia. */
export const UNIT_FLOOR = 12;
export const UNIT_Y = UNIT_FLOOR * FLOOR_H + SLAB / 2; // finished floor level
export const UNIT = {
  x0: -12.9,
  x1: 4.9,
  z0: -2.9, // back wall
  zGlass: 6.5, // interior glazing between room and loggia
  zEdge: 10, // loggia balustrade line (= facade of A)
  height: 3.2,
};

export const STREET = { z: 44, width: 14 };
export const LOT = { x0: -34, x1: 34, z0: -26, z1: 32 };
export const TOWER_TOP = SPINE.height;
