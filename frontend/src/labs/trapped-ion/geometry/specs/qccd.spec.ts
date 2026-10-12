import * as THREE from "three";

/**
 * The multi-zone chip layout, as a graph. One scene unit is a millimetre. A
 * lane is a row of DC segments between two nodes; the ions are moved along the
 * lanes by changing the segment voltages in sequence. Junctions are drawn as
 * a cross or a tee of electrodes where lanes meet.
 */

export type ZoneKind = "loading" | "storage" | "gate" | "x-junction" | "y-junction";

export type ZoneNode = {
  id: string;
  kind: ZoneKind;
  /** Position in the chip plane, x and z. */
  at: [number, number];
  /** Component this zone belongs to. */
  component: "loading-zone" | "storage-zone" | "gate-zone" | "x-junction" | "y-junction";
};

export const ZONES: ZoneNode[] = [
  { id: "L", kind: "loading", at: [-5.4, 0], component: "loading-zone" },
  { id: "X", kind: "x-junction", at: [-1.8, 0], component: "x-junction" },
  { id: "S1", kind: "storage", at: [-1.8, -3.6], component: "storage-zone" },
  { id: "S2", kind: "storage", at: [-1.8, 3.6], component: "storage-zone" },
  { id: "Y", kind: "y-junction", at: [2.2, 0], component: "y-junction" },
  { id: "G1", kind: "gate", at: [5.2, -2.2], component: "gate-zone" },
  { id: "G2", kind: "gate", at: [5.2, 2.2], component: "gate-zone" },
];

/** Lanes between nodes. */
export const LANES: [string, string][] = [
  ["L", "X"],
  ["X", "S1"],
  ["X", "S2"],
  ["X", "Y"],
  ["Y", "G1"],
  ["Y", "G2"],
];

export const zone = (id: string) => ZONES.find((z) => z.id === id)!;

export const zonePoint = (id: string, y = 0.12) => {
  const z = zone(id);
  return new THREE.Vector3(z.at[0], y, z.at[1]);
};

/** The route a crystal takes in the demonstration: load, store, move to a gate zone and back. */
export const DEMO_ROUTE = ["L", "X", "Y", "G1", "Y", "X", "S1"];

export const CHIP = { width: 16.5, depth: 10.5 };
export const SEGMENT = { pitch: 0.34, length: 0.28, width: 0.36 };
