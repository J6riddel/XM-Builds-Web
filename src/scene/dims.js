/**
 * Site dimensions in metres. The house is centred on the origin, +Y is up,
 * the street runs east–west along +Z (towards the hero camera).
 * The house itself is defined in floorplan.js; camera keyframes
 * (cameraPath.js) are written against these numbers.
 */
import { LEVELS } from './floorplan.js';

/** Our lot: ~74 ft frontage, 115 ft deep. Neighbouring lots repeat every LOT_W. */
export const LOT = { x0: -8.5, x1: 14.0, z0: -24, z1: 11 };
export const LOT_W = LOT.x1 - LOT.x0;

/** Residential street, curb to curb, with boulevards and sidewalks either side. */
export const STREET = { z: 18.8, width: 8.4 };
export const CURB_NEAR = STREET.z - STREET.width / 2; // 14.6
export const CURB_FAR = STREET.z + STREET.width / 2; // 23.0
export const SIDEWALK_NEAR = [11.4, 12.9];
export const SIDEWALK_FAR = [24.7, 26.2];

/** Houses across the street are centred here, rotated 180° (mirrored about the street's centre line). */
export const ACROSS_Z = 2 * STREET.z;
/** Houses behind (back-to-back yards) are centred here, rotated 180°. */
export const BEHIND_Z = -48;

/** Eye height for the walk-through (main floor + 1.6 m). */
export const EYE = LEVELS.main + 1.6;
