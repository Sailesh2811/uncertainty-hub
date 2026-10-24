import * as THREE from "three";

/**
 * Dimensioned layout of the lab, in scene units (1 unit is 0.4 m).
 *
 * This file is the one source for where things are. The builders draw from
 * it and the animated signal routes in `data/sequences/paths.ts` are built
 * from the same cable runs, so a pulse rides the drawn cable rather than a
 * line near it, and moving a rack or a port moves the route with it.
 *
 * The layout follows a typical single-chamber ion-trap lab: a long laser
 * table with an equipment shelf over it, a second table carrying the vacuum
 * chamber and its optics, full-height racks behind, an overhead cable tray
 * joining them, and a control desk. Proportions are close to real ones; the
 * chamber is drawn a little large so its ports read from across the room.
 */

function v3(x: number, y: number, z: number) {
  return new THREE.Vector3(x, y, z);
}

export const FLOOR_Y = -2.9;
/** Optical table surface: 0.8 m above the floor. */
export const TABLE_TOP = -0.9;
export const TABLE_THICKNESS = 0.6;
/** Beam height on the laser table: about 8 cm above the surface. */
export const BEAM_Y = -0.7;

export type TableSpec = { centre: THREE.Vector3; size: readonly [number, number]; legInset: number };

export const TABLES = {
  laser: { centre: v3(-4.45, TABLE_TOP, -0.15), size: [7.5, 3.6] as const, legInset: 0.55 },
  chamber: { centre: v3(2.95, TABLE_TOP, -0.15), size: [5.0, 3.6] as const, legInset: 0.55 },
} satisfies Record<string, TableSpec>;

export function tableBounds(t: TableSpec) {
  return {
    minX: t.centre.x - t.size[0] / 2,
    maxX: t.centre.x + t.size[0] / 2,
    minZ: t.centre.z - t.size[1] / 2,
    maxZ: t.centre.z + t.size[1] / 2,
  };
}

// ------------------------------------------------------------------ chamber

/**
 * A spherical-octagon chamber: eight horizontal ports at 45 degree steps,
 * port 0 along +x, port 2 towards the viewer, and a large re-entrant viewport
 * top and bottom.
 */
export const CHAMBER = {
  centre: v3(2.7, -0.2, -0.25),
  radius: 0.42,
  /** From the sphere's surface to the flange face. */
  portLength: 0.28,
  portRadius: 0.1,
  flangeRadius: 0.16,
  flangeThickness: 0.06,
  /** Re-entrant viewports on the vertical axis. */
  bigFlangeRadius: 0.3,
  bigFlangeOffset: 0.1,
} as const;

/** What each port carries. */
/**
 * The trap axis runs along x (the vacuum, trap and chain stages all draw it
 * so), which puts ports 0 and 4 on the axis. Light that must reach one ion
 * cannot come along the axis, where it would cross every ion in the chain, so
 * the addressing objective sits on a 45 degree window (port 1) and the Raman
 * light pairs it with the cooling window (port 3): the two cross at 90
 * degrees with their difference along the axis, as the MS gate needs. The
 * microwave horn, which drives every ion at once, takes the axial port.
 */
export const PORTS = {
  pumps: 0, // +x: the pumping cross, ion pump below, gauge above, valve
  addressing: 1, // front right: the individual-addressing objective, fed from the laser table
  view: 2, // front: a plain viewport, for looking at the ions by eye or camera
  cooling: 3, // front left: cooling, repump and the global Raman arm, at 45 degrees to the trap axis
  microwave: 4, // -x, on the axis: the microwave horn looks in here
  photoionization: 5, // back left: the loading beams
  dc: 6, // back: the DC electrode feedthrough
  rf: 7, // back right: the RF feedthrough and the helical resonator
} as const;

export function portDirection(k: number): THREE.Vector3 {
  const a = (k * Math.PI) / 4;
  return v3(Math.cos(a), 0, Math.sin(a));
}

/** The flange face of port k, where light enters or a feedthrough sits. */
export function portTip(k: number, extra = 0): THREE.Vector3 {
  return CHAMBER.centre
    .clone()
    .addScaledVector(portDirection(k), CHAMBER.radius + CHAMBER.portLength + CHAMBER.flangeThickness / 2 + extra);
}

export const TOP_FLANGE_Y = CHAMBER.centre.y + CHAMBER.radius + CHAMBER.bigFlangeOffset;
export const BOTTOM_FLANGE_Y = CHAMBER.centre.y - CHAMBER.radius - CHAMBER.bigFlangeOffset;

/** The pumping cross on port 0, and the ion pump that stands under it. */
export const PUMP = {
  cross: portTip(PORTS.pumps, 0.34),
  crossArm: 0.2,
  body: { width: 0.34, height: 0.5, depth: 0.62 },
} as const;

/** The imaging breadboard over the chamber, on four posts from the table. */
export const IMAGING = {
  boardY: 1.2,
  board: { width: 1.3, depth: 0.95, thickness: 0.06 },
  boardCentre: v3(CHAMBER.centre.x + 0.2, 1.2, CHAMBER.centre.z - 0.1),
  /** The beam splitter cube sits directly over the objective. */
  cubeY: 1.2 + 0.03 + 0.09,
} as const;

/** Fibre collimators on the chamber table, set back from their ports. */
export const COLLIMATOR_STANDOFF = 0.42;

// ------------------------------------------------------------- laser table

export type LaneId = "raman" | "qubit729" | "pi" | "cooling" | "repump";

export type Lane = {
  id: LaneId;
  /** Component id of the laser that makes this light. */
  laser: string;
  /** Laser id for the beam colour, from `data/lasers.ts`. */
  beam: string;
  z: number;
  /** Laser head box: start x, length, width, height. */
  head: { x: number; length: number; width: number; height: number };
  /** Wavelength label on the head. */
  label: string;
  aom?: number;
  eom?: number;
  aod?: number;
  /** Where the light goes on the chamber table. */
  port: number;
  /** Stacking offset at the destination, so two collimators can share a port. */
  stack: number;
};

/**
 * One lane per laser, all running +x towards the fibre couplers at the
 * table's right edge. The Raman laser is the long mode-locked head at the
 * back; the diode lasers are small heads along the left edge, the 369 nm one
 * with a frequency-doubling module after it.
 */
export const LANES: Lane[] = [
  {
    id: "raman",
    laser: "laser-raman",
    beam: "raman-355",
    z: -1.45,
    head: { x: -7.95, length: 2.0, width: 0.62, height: 0.46 },
    label: "355 nm",
    aom: -4.95,
    aod: -3.75,
    port: PORTS.addressing,
    stack: 0.03,
  },
  {
    id: "qubit729",
    laser: "laser-optical-qubit",
    beam: "qubit-729",
    z: -0.72,
    head: { x: -7.95, length: 0.62, width: 0.34, height: 0.3 },
    label: "729 nm",
    aom: -4.95,
    port: PORTS.addressing,
    stack: -0.03,
  },
  {
    id: "pi",
    laser: "laser-photoionization",
    beam: "pi-399",
    z: -0.16,
    head: { x: -7.95, length: 0.62, width: 0.34, height: 0.3 },
    label: "399 nm",
    port: PORTS.photoionization,
    stack: 0,
  },
  {
    id: "cooling",
    laser: "laser-cooling",
    beam: "cool-369",
    z: 0.4,
    head: { x: -7.95, length: 1.25, width: 0.4, height: 0.32 },
    label: "369.5 nm",
    aom: -4.95,
    eom: -4.2,
    port: PORTS.cooling,
    stack: 0.035,
  },
  {
    id: "repump",
    laser: "laser-repump",
    beam: "repump-935",
    z: 0.96,
    head: { x: -7.95, length: 0.62, width: 0.34, height: 0.3 },
    label: "935 nm",
    eom: -4.2,
    port: PORTS.cooling,
    stack: -0.035,
  },
];

/** The isolator after each head, the pickoff for the wavemeter, the mirror pair and the coupler. */
export const LANE_X = {
  pickoff: -5.75,
  mirrorA: -2.55,
  coupler: -1.12,
  /** The mirror pair walks each beam sideways by this much: two 90 degree turns. */
  walk: 0.2,
} as const;

/** Where a lane's beam enters its fibre coupler. */
export function couplerPoint(lane: Lane): THREE.Vector3 {
  return v3(LANE_X.coupler, BEAM_Y, lane.z + LANE_X.walk);
}

/** Where a lane's light is launched into the chamber from. */
export function collimatorPoint(lane: Lane): THREE.Vector3 {
  return portTip(lane.port, COLLIMATOR_STANDOFF).add(v3(0, lane.stack, 0));
}

/** The addressing objective's fibre input, on the back of its mount. */
export function addressingBack(): THREE.Vector3 {
  return portTip(PORTS.addressing, 0.62);
}

/**
 * A lane's fibre, from its coupler on the laser table, sagging across the
 * gap between the tables, to its collimator or to the addressing objective.
 */
export function fibrePath(lane: Lane): THREE.Vector3[] {
  const start = couplerPoint(lane).add(v3(0.08, 0, 0));
  const toAddressing = lane.port === PORTS.addressing;
  const end = toAddressing
    ? addressingBack().add(v3(0, lane.stack, lane.stack * 2))
    : collimatorPoint(lane).addScaledVector(portDirection(lane.port), 0.07);
  // Every fibre drops to the table behind its optic and rises into it along
  // the port's axis, so none crosses in front of a window.
  const approach = end.clone().addScaledVector(portDirection(lane.port), 0.25).setY(TABLE_TOP + 0.03);
  return [
    start,
    start.clone().add(v3(0.22, 0.14, 0)),
    v3(-0.55, TABLE_TOP + 0.34, start.z),
    v3(-0.12, TABLE_TOP - 0.45, (start.z + end.z) / 2),
    v3(0.62, TABLE_TOP + 0.04, end.z * 0.6 + start.z * 0.4),
    approach,
    end,
  ];
}

/** The equipment shelf over the back half of the laser table. */
export const SHELF = {
  y: 0.62,
  thickness: 0.05,
  minX: -8.0,
  maxX: -0.9,
  minZ: -1.92,
  maxZ: -0.98,
  postsX: [-8.0, -4.45, -0.9],
} as const;

export const SHELF_TOP = SHELF.y + SHELF.thickness / 2;

/** Laser controllers on the shelf, one over each laser's lane end. */
export function controllerSlot(index: number): THREE.Vector3 {
  return v3(-7.55 + index * 0.62, SHELF_TOP, -1.45);
}

export const WAVEMETER = v3(-3.1, SHELF_TOP, -1.45);
export const AOM_DRIVERS = v3(-4.6, SHELF_TOP, -1.45);

// --------------------------------------------------------------- racks

/** One rack unit: 44.45 mm. */
export const U = 0.111;
export const RACK = { width: 1.5, depth: 2.0, height: 42 * 0.111 + 0.25 } as const;
/** Rack fronts face +z, along this line behind the chamber table. */
export const RACK_FRONT_Z = -3.25;
export const RACK_X = [1.15, 2.85, 4.55] as const;
export const RACK_TOP_Y = FLOOR_Y + RACK.height;

// ----------------------------------------------------------- cable tray

export const TRAY_Y = 2.55;
/** The main run along x, over the rack fronts and on behind the laser table. */
export const TRAY_Z = -3.75;
export const TRAY_MIN_X = -7.4;
export const TRAY_MAX_X = 6.4;
/** Two spurs forward over the tables, where the cables drop. */
export const SPUR_CHAMBER_X = 4.35;
export const SPUR_LASER_X = -2.0;
export const SPUR_END_Z = -1.45;

/** The control desk, front right, with its monitors facing the room. */
export const DESK = { centre: v3(7.2, FLOOR_Y, 0.6), width: 2.4, depth: 1.1, height: 1.85 } as const;

// ----------------------------------------------------------- cable runs

/**
 * The cable runs, as polylines. Each starts at an instrument and ends at the
 * hardware it drives; the builder draws a cable along each one and the signal
 * routes reuse them.
 */
const drop = (x: number, z: number, toY: number) => [v3(x, TRAY_Y - 0.06, z), v3(x, toY, z)];

/** A rack instrument's rear connector at height `y` (a fraction of the rack). */
export function rackPort(rack: number, u: number): THREE.Vector3 {
  return v3(RACK_X[rack]!, FLOOR_Y + 0.15 + (42 - u) * U, RACK_FRONT_Z - RACK.depth * 0.5);
}

export function rackRoof(rack: number): THREE.Vector3 {
  return v3(RACK_X[rack]!, RACK_TOP_Y, RACK_FRONT_Z - RACK.depth * 0.55);
}

/** Up out of a rack's roof into the tray. */
function rackRiser(rack: number, lane: number) {
  const roof = rackRoof(rack);
  return [roof.clone().add(v3(lane * 0.12, 0.02, 0)), v3(roof.x + lane * 0.12, TRAY_Y - 0.06, TRAY_Z + lane * 0.06)];
}

export const RACK_INDEX = { dc: 0, rf: 1, control: 2 } as const;

/** The resonator's input end, where the RF coax lands. */
export const RESONATOR = {
  base: portTip(PORTS.rf, 0.02),
  length: 0.62,
  radius: 0.17,
} as const;
export const RESONATOR_INPUT = RESONATOR.base.clone().addScaledVector(portDirection(PORTS.rf), RESONATOR.length + 0.06);

/** The DC filter box on the back feedthrough. */
export const DC_FILTER = portTip(PORTS.dc, 0.2);

export const CABLE_RUNS = {
  /** RF source to the helical resonator. */
  rf: (): THREE.Vector3[] => [
    ...rackRiser(RACK_INDEX.rf, 0),
    v3(SPUR_CHAMBER_X - 0.06, TRAY_Y - 0.06, TRAY_Z),
    v3(SPUR_CHAMBER_X - 0.06, TRAY_Y - 0.06, SPUR_END_Z + 0.1),
    ...drop(SPUR_CHAMBER_X - 0.06, SPUR_END_Z + 0.1, TABLE_TOP + 0.06).slice(1),
    v3(RESONATOR_INPUT.x + 0.2, TABLE_TOP + 0.06, RESONATOR_INPUT.z - 0.1),
    v3(RESONATOR_INPUT.x + 0.05, TABLE_TOP + 0.2, RESONATOR_INPUT.z),
    RESONATOR_INPUT.clone(),
  ],
  /** DC DAC crate to the DC feedthrough. */
  dc: (): THREE.Vector3[] => [
    ...rackRiser(RACK_INDEX.dc, 0),
    v3(SPUR_CHAMBER_X + 0.06, TRAY_Y - 0.06, TRAY_Z + 0.06),
    v3(SPUR_CHAMBER_X + 0.06, TRAY_Y - 0.06, SPUR_END_Z),
    ...drop(SPUR_CHAMBER_X + 0.06, SPUR_END_Z, TABLE_TOP + 0.05).slice(1),
    v3(DC_FILTER.x + 0.9, TABLE_TOP + 0.05, DC_FILTER.z - 0.3),
    v3(DC_FILTER.x + 0.2, TABLE_TOP + 0.08, DC_FILTER.z - 0.35),
    v3(DC_FILTER.x, DC_FILTER.y - 0.12, DC_FILTER.z - 0.2),
    DC_FILTER.clone().add(v3(0, -0.06, -0.08)),
  ],
  /** Control crate to the AOM drivers on the laser shelf. */
  aom: (): THREE.Vector3[] => [
    ...rackRiser(RACK_INDEX.control, 0),
    v3(SPUR_LASER_X, TRAY_Y - 0.06, TRAY_Z),
    v3(SPUR_LASER_X, TRAY_Y - 0.06, SPUR_END_Z),
    v3(SPUR_LASER_X, SHELF_TOP + 0.35, SPUR_END_Z),
    v3(SPUR_LASER_X - 0.4, SHELF_TOP + 0.12, SPUR_END_Z),
    v3(AOM_DRIVERS.x + 0.5, SHELF_TOP + 0.1, AOM_DRIVERS.z),
    AOM_DRIVERS.clone().add(v3(0.3, 0.1, 0)),
  ],
  /** Control crate to the desk computer, along the tray and down the end post. */
  desk: (): THREE.Vector3[] => [
    ...rackRiser(RACK_INDEX.control, 1),
    v3(TRAY_MAX_X - 0.1, TRAY_Y - 0.06, TRAY_Z + 0.06),
    v3(TRAY_MAX_X - 0.1, FLOOR_Y + 0.04, TRAY_Z + 0.06),
    v3(TRAY_MAX_X - 0.1, FLOOR_Y + 0.04, DESK.centre.z - 0.4),
    v3(DESK.centre.x + 0.6, FLOOR_Y + 0.04, DESK.centre.z - 0.4),
    v3(DESK.centre.x + 0.75, FLOOR_Y + 0.6, DESK.centre.z - 0.15),
  ],
  /** The PMT's counts back to the control crate. */
  pmt: (pmtEnd: THREE.Vector3): THREE.Vector3[] => [
    pmtEnd.clone(),
    pmtEnd.clone().add(v3(0.2, 0.05, 0)),
    v3(SPUR_CHAMBER_X + 0.0, IMAGING.boardY + 0.4, pmtEnd.z),
    v3(SPUR_CHAMBER_X + 0.0, TRAY_Y - 0.06, SPUR_END_Z + 0.2),
    v3(SPUR_CHAMBER_X + 0.0, TRAY_Y - 0.06, TRAY_Z + 0.12),
    v3(RACK_X[RACK_INDEX.control] + 0.24, TRAY_Y - 0.06, TRAY_Z + 0.12),
    rackRoof(RACK_INDEX.control).add(v3(0.24, 0.02, 0)),
  ],
};
