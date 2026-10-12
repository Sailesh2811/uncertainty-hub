import * as THREE from "three";

/**
 * Dimensioned layout of the lab, in scene units (1 unit is about 0.4 m).
 *
 * The cell is drawn about ten times larger than life so it reads next to the
 * tables, and the objective above it is drawn to match. The tables hold a few
 * square metres of optics and the racks are as tall as a person. Proportions
 * are conceptual: real labs differ in layout, and the beams are routed to read
 * clearly rather than to match a particular room.
 */

export const FLOOR_Y = -2.45;
export const TABLE_TOP = -0.9;
export const BEAM_Y = -0.6;

/** The cell's centre and size. */
export const CELL = {
  centre: new THREE.Vector3(2.6, 0.05, 0),
  /** Outer width (x and z) and height (y). */
  width: 1.1,
  height: 1.3,
  wall: 0.07,
} as const;

/** The objective sits on top of the cell. */
export const OBJECTIVE_AXIS_Y = CELL.centre.y + CELL.height / 2;
/** Height of the dichroic and the horizontal tweezer path. */
export const DICHROIC_Y = 2.55;
/** Height of the camera path. */
export const CAMERA_Y = 3.5;

export const TABLES = {
  chamber: { centre: new THREE.Vector3(2.6, TABLE_TOP - 0.11, 0.3), size: [4.4, 0.22, 5.0] as const },
  laser: { centre: new THREE.Vector3(-3.9, TABLE_TOP - 0.11, -0.1), size: [7.0, 0.22, 4.2] as const },
} as const;

export type LaserHead = {
  id: string;
  x: number;
  z: number;
  size: [number, number, number];
  color: number;
};

/** Laser heads on the laser table, coloured by the light they make. */
export const LASER_HEADS: LaserHead[] = [
  { id: "laser-cooling", x: -6.6, z: 1.3, size: [1.0, 0.4, 0.55], color: 0xb3141d },
  { id: "laser-d1", x: -5.3, z: 1.3, size: [0.9, 0.4, 0.55], color: 0x8f1f4e },
  { id: "laser-rydberg-lower", x: -3.9, z: 1.3, size: [0.9, 0.4, 0.55], color: 0xb3141d },
  { id: "laser-tweezer", x: -6.4, z: -1.3, size: [1.5, 0.45, 0.8], color: 0xd9480f },
  { id: "laser-rydberg-upper", x: -4.3, z: -1.3, size: [1.2, 0.45, 0.7], color: 0x1565d8 },
];

/** Hardware racks on the right, and the control computer. */
export const RACK_BASE_Y = FLOOR_Y;
