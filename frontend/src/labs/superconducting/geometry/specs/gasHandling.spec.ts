/**
 * The room-temperature gas handling system.
 *
 * CONCEPTUAL PROPORTIONS. What is faithful is that this exists, that it is
 * large, and that it is at 300 K. The ³He circuit does not begin and end at the
 * cryostat: the mixture spends most of its cycle as a gas in a rack full of
 * pumps and valves standing next to the machine, and the storage vessels hold
 * the entire charge whenever the refrigerator is warm.
 *
 * Omitting it and letting the two lines vanish into the top flange would leave
 * the loop looking open, which is the one thing a reader must not conclude.
 *
 * Scene units match the machine stage: 1 unit ≈ 0.3 m, floor at y = −3.15.
 */

import { FLOOR_Y } from "./cryostat.spec";

export const GHS = {
  id: "gas-handling-system",
  /** Standing to the right of the cryostat, turned to face the room. */
  x: 4.15,
  z: -0.1,
  rotationY: -0.45,
  frame: { width: 2.0, depth: 1.25, height: 3.7 },
  floorY: FLOOR_Y,
};

export type GhsUnit = {
  id: string;
  /** Height of this unit's slot in the frame. */
  height: number;
  kind: "pump" | "turbo" | "trap" | "manifold";
};

/**
 * Bottom to top. Heavy rotating machinery at the bottom, valve panel at
 * the top where it can be reached; the storage tanks stand beside the cabinet.
 */
export const GHS_UNITS: GhsUnit[] = [
  { id: "he3-circulation-pump", height: 0.9, kind: "pump" },
  { id: "still-pump-turbo", height: 0.85, kind: "turbo" },
  { id: "cold-trap", height: 0.85, kind: "trap" },
  { id: "ghs-manifold", height: 0.9, kind: "manifold" },
];

/** The storage vessels holding the mixture when the machine is warm. */
export const STORAGE_DUMPS = {
  id: "storage-dumps",
  count: 3,
  radius: 0.24,
  height: 2.2,
  /** Distance from the cabinet's side to the first tank's centre. */
  gap: 0.45,
  spacing: 0.56,
};

/** Where the two lines cross from the panel into the top of the cryostat. */
export const GHS_LINES = {
  /** ³He going down, to be condensed. */
  condensing: { id: "condensing-line", radius: 0.042 },
  /** ³He coming back as vapour, to be compressed. */
  return: { id: "still-pump-line", radius: 0.075 },
  /** The top surface of the flange the lines land on. */
  flangeY: 3.045,
};
