import * as THREE from "three";

/**
 * Dimensioned layout of the lab, in scene units (1 unit is 0.4 m).
 *
 * This file is the one source for where things are. The builders draw from
 * it and the animated signal routes in `data/sequences/paths.ts` are built
 * from the same cable runs and fibre paths, so a pulse rides the drawn cable
 * rather than a line near it, and moving a rack or a collimator moves the
 * route with it.
 *
 * The layout follows a typical glass-cell tweezer lab: a laser table with an
 * equipment shelf over it, an experiment table carrying the vacuum system,
 * the coils, the beam optics round the cell and a raised breadboard with the
 * objective, dichroic and cameras, full-height racks behind, an overhead
 * cable tray joining them, and a control desk. The room shares its floor,
 * table height, racks and tray with the trapped-ion lab. The glass cell and
 * the objective are drawn about two and a half times life size so they read
 * from across the room; everything else is close to real proportions.
 */

function v3(x: number, y: number, z: number) {
  return new THREE.Vector3(x, y, z);
}

export const FLOOR_Y = -2.9;
/** Optical table surface: 0.8 m above the floor. */
export const TABLE_TOP = -0.9;
export const TABLE_THICKNESS = 0.6;
/** Beam height on both tables: about 8 cm above the surface. */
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

// --------------------------------------------------------------- the cell

/**
 * The glass cell: a rectangular fused-silica cuvette lying along x. Its
 * closed end is at -x; the open end narrows through a graded glass-to-metal
 * seal into a steel flange and the pumping cross. The atoms sit at the
 * centre of the cell, a few hundred micrometres under the objective's focus.
 */
export const CELL = {
  centre: v3(2.4, -0.25, -0.2),
  /** Outer length along x, and the square cross-section. */
  length: 0.6,
  width: 0.22,
  wall: 0.012,
  /** The graded seal and its steel flange at the +x end. */
  neckLength: 0.3,
  neckRadius: 0.055,
  flangeRadius: 0.13,
  flangeThickness: 0.05,
} as const;

export const CELL_TOP = CELL.centre.y + CELL.width / 2;
export const CELL_BOTTOM = CELL.centre.y - CELL.width / 2;
export const CELL_END_X = CELL.centre.x + CELL.length / 2;
/** The face of the cell's own flange, where the steel begins. */
export const CELL_FLANGE_X = CELL_END_X + CELL.neckLength + CELL.flangeThickness;

/** The pumping cross the cell hangs from: ion pump below, gauge above, getter outboard. */
export const PUMP = {
  cross: v3(CELL_FLANGE_X + 0.3, CELL.centre.y, CELL.centre.z),
  crossRadius: 0.075,
  body: { width: 0.34, height: 0.42, depth: 0.56 },
} as const;
export const PUMP_TOP = TABLE_TOP + 0.05 + PUMP.body.height;

/** The anti-Helmholtz pair: water-cooled coils above and below the cell. */
export const MOT_COILS = {
  inner: 0.2,
  outer: 0.33,
  thickness: 0.07,
  /** Centre of each coil above and below the cell's centre. */
  gap: 0.2,
} as const;

/** Rectangular bias (shim) coil frames, one pair per axis, centred on the cell. */
export const BIAS = {
  x: { offset: 0.52, size: [0.62, 0.62] as const },
  y: { offset: 0.42, size: [0.96, 0.78] as const },
  z: { offset: 0.5, size: [0.8, 0.62] as const },
} as const;

// ------------------------------------------------------- objective and imaging

/** The objective looks down into the cell from just above its top face. */
export const OBJECTIVE = {
  bottom: CELL_TOP + 0.03,
  length: 0.32,
  radius: 0.1,
  noseRadius: 0.065,
} as const;
export const OBJECTIVE_TOP = OBJECTIVE.bottom + OBJECTIVE.length;

/** The raised breadboard over the cell, on four posts from the table. */
export const IMAGING = {
  boardY: 0.75,
  thickness: 0.06,
  minX: 1.35,
  maxX: 3.3,
  minZ: -0.95,
  maxZ: 0.4,
} as const;
export const BOARD_TOP = IMAGING.boardY + IMAGING.thickness / 2;
/** Height of the dichroic, the camera path and everything on the breadboard. */
export const OPTIC_Y = BOARD_TOP + 0.12;
/** The dichroic sits directly over the objective. */
export const DICHROIC = v3(CELL.centre.x, OPTIC_Y, CELL.centre.z);
/** The fluorescence goes -x from the dichroic to a 50:50 cube that feeds both cameras. */
export const SPLITTER = v3(CELL.centre.x - 0.45, OPTIC_Y, CELL.centre.z);
export const SCMOS = v3(SPLITTER.x - 0.38, OPTIC_Y, CELL.centre.z);
export const EMCCD = v3(SPLITTER.x, OPTIC_Y, CELL.centre.z + 0.42);
/** The top mirror of the tweezer path, on a cage over the dichroic; the periscope rises to the same height. */
export const TOP_MIRROR_Y = OPTIC_Y + 0.48;

export function boardPosts(): [number, number][] {
  const inset = 0.06;
  return [
    [IMAGING.minX + inset, IMAGING.minZ + inset],
    [IMAGING.maxX - inset, IMAGING.minZ + inset],
    [IMAGING.minX + inset, IMAGING.maxZ - inset],
    [IMAGING.maxX - inset, IMAGING.maxZ - inset],
  ];
}

// --------------------------------------------------------- beams at the cell

/**
 * MOT beams: two horizontal pairs at 45 degrees to the cell's axis, through
 * its long side faces, and one pair tilted 30 degrees off vertical in the x-y
 * plane, through the top and bottom faces beside the objective. Each beam
 * comes from a fibre collimator on a post.
 */
export const MOT_DISTANCE = 0.8;
export function motDirections(): THREE.Vector3[] {
  const s = Math.SQRT1_2;
  const t = Math.PI / 6;
  return [
    v3(s, 0, s),
    v3(-s, 0, -s),
    v3(s, 0, -s),
    v3(-s, 0, s),
    v3(Math.sin(t), Math.cos(t), 0),
    v3(-Math.sin(t), -Math.cos(t), 0),
  ];
}
/** Where MOT beam k is launched from (a collimator looking at the atoms). */
export function motCollimator(k: number): THREE.Vector3 {
  const dir = motDirections()[k]!;
  const reach = Math.abs(dir.y) > 0.5 ? 0.62 : MOT_DISTANCE;
  return CELL.centre.clone().addScaledVector(dir, reach);
}

/** The Rydberg beams counter-propagate along z through the cell's side faces. */
export const RYDBERG_DISTANCE = 0.72;
export function rydbergLauncher(side: 1 | -1): THREE.Vector3 {
  return CELL.centre.clone().add(v3(0, 0, side * RYDBERG_DISTANCE));
}

/** The microwave horn looks into the cell's closed end. */
export const HORN = v3(CELL.centre.x - CELL.length / 2 - 0.45, CELL.centre.y, CELL.centre.z);

/** The fibre splitter that shares the cooling and D1 light between the six MOT collimators. */
export const SPLITTER_BOX = v3(1.15, TABLE_TOP, 0.75);

// ------------------------------------------------------------ tweezer path

/**
 * The tweezer light arrives by a high-power fibre at the back of the
 * experiment table and runs +x along `TWEEZER_Z`: collimator, the SLM at near
 * normal incidence (a narrow V), a lens, the crossed AODs, a second lens, then
 * a periscope up to the breadboard and the top mirror, which sends it down
 * through the dichroic into the objective.
 */
export const TWEEZER_Z = -1.2;
export const TWEEZER = {
  collimator: v3(0.75, BEAM_Y, -1.55),
  slm: v3(1.45, BEAM_Y, -1.5),
  foldMirror: v3(0.78, BEAM_Y, TWEEZER_Z),
  lensA: 1.08,
  aodA: 1.35,
  aodB: 1.62,
  lensB: 1.95,
  periscope: v3(CELL.centre.x, BEAM_Y, TWEEZER_Z),
} as const;

export function tweezerPath(): THREE.Vector3[] {
  const T = TWEEZER;
  return [
    T.collimator.clone().add(v3(0.08, 0, 0)),
    T.slm.clone().add(v3(-0.03, 0, 0)),
    T.foldMirror.clone(),
    T.periscope.clone(),
    v3(T.periscope.x, TOP_MIRROR_Y, T.periscope.z),
    v3(DICHROIC.x, TOP_MIRROR_Y, DICHROIC.z),
    DICHROIC.clone(),
    v3(CELL.centre.x, OBJECTIVE_TOP, CELL.centre.z),
    CELL.centre.clone(),
  ];
}

// ------------------------------------------------------------- laser table

export type LaneId = "tweezer" | "rydbergUpper" | "rydbergLower" | "cooling" | "d1";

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
  /** Where the fibre goes on the experiment table. */
  to: "tweezer" | "rydberg+" | "rydberg-" | "splitter";
  /** Locked to the ultrastable cavity through a pickoff fibre. */
  cavity?: boolean;
};

/**
 * One lane per laser, all running +x to the fibre couplers at the table's
 * right edge. The tweezer laser is the long high-power head at the back; the
 * 480 nm light is a 960 nm diode and tapered amplifier followed by a
 * frequency-doubling cavity; the cooling laser has a tapered amplifier and an
 * EOM that adds the repump sideband.
 */
export const LANES: Lane[] = [
  {
    id: "tweezer",
    laser: "laser-tweezer",
    beam: "tweezer-850",
    z: -1.45,
    head: { x: -7.95, length: 2.0, width: 0.62, height: 0.44 },
    label: "850 nm",
    aom: -4.95,
    to: "tweezer",
  },
  {
    id: "rydbergUpper",
    laser: "laser-rydberg-upper",
    beam: "ryd-480",
    z: -0.72,
    head: { x: -7.95, length: 1.45, width: 0.4, height: 0.32 },
    label: "480 nm",
    aom: -4.95,
    eom: -4.2,
    to: "rydberg+",
    cavity: true,
  },
  {
    id: "rydbergLower",
    laser: "laser-rydberg-lower",
    beam: "ryd-780",
    z: -0.16,
    head: { x: -7.95, length: 0.62, width: 0.34, height: 0.3 },
    label: "780 nm",
    aom: -4.95,
    to: "rydberg-",
    cavity: true,
  },
  {
    id: "cooling",
    laser: "laser-cooling",
    beam: "cool-780",
    z: 0.4,
    head: { x: -7.95, length: 1.25, width: 0.4, height: 0.32 },
    label: "780 nm",
    aom: -4.95,
    eom: -4.2,
    to: "splitter",
  },
  {
    id: "d1",
    laser: "laser-d1",
    beam: "d1-795",
    z: 0.96,
    head: { x: -7.95, length: 0.62, width: 0.34, height: 0.3 },
    label: "795 nm",
    aom: -4.95,
    to: "splitter",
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

/** The ultrastable cavity on the front of the laser table, and the end its fibres reach. */
export const CAVITY = { centre: v3(-3.3, TABLE_TOP + 0.24, 1.38), length: 0.85 } as const;

/** Where a lane's fibre ends on the experiment table. */
export function fibreEnd(lane: Lane): THREE.Vector3 {
  switch (lane.to) {
    case "tweezer":
      return TWEEZER.collimator.clone().add(v3(-0.08, 0, 0));
    case "rydberg+":
      return rydbergLauncher(1).add(v3(0, 0, 0.08));
    case "rydberg-":
      return rydbergLauncher(-1).add(v3(0, 0, -0.08));
    default:
      return SPLITTER_BOX.clone().add(v3(-0.16, 0.08, lane.id === "d1" ? 0.05 : -0.05));
  }
}

/**
 * A lane's fibre, from its coupler on the laser table, sagging across the
 * gap between the tables, then along the experiment table to its end.
 */
export function fibrePath(lane: Lane): THREE.Vector3[] {
  const start = couplerPoint(lane).add(v3(0.08, 0, 0));
  const end = fibreEnd(lane);
  const pts = [
    start,
    start.clone().add(v3(0.22, 0.14, 0)),
    v3(-0.55, TABLE_TOP + 0.34, start.z),
    v3(-0.12, TABLE_TOP - 0.45, (start.z + end.z) / 2),
    v3(0.55, TABLE_TOP + 0.03, end.z * 0.6 + start.z * 0.4),
  ];
  if (lane.to === "rydberg+" || lane.to === "rydberg-") {
    // Along the table edge of the cell's front or back, then up to the launcher.
    const side = lane.to === "rydberg+" ? 1 : -1;
    pts.push(v3(end.x - 0.1, TABLE_TOP + 0.03, end.z + side * 0.25), v3(end.x, end.y - 0.12, end.z + side * 0.06));
  } else {
    pts.push(v3(end.x - 0.25, TABLE_TOP + 0.03, end.z));
  }
  pts.push(end);
  return pts;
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
/** Rack fronts face +z, along this line behind the experiment table. */
export const RACK_FRONT_Z = -3.25;
export const RACK_X = [1.15, 2.85, 4.55] as const;
export const RACK_TOP_Y = FLOOR_Y + RACK.height;
export const RACK_INDEX = { coil: 0, rf: 1, control: 2 } as const;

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

export function rackRoof(rack: number): THREE.Vector3 {
  return v3(RACK_X[rack]!, RACK_TOP_Y, RACK_FRONT_Z - RACK.depth * 0.55);
}

/** Up out of a rack's roof into the tray. */
function rackRiser(rack: number, lane: number) {
  const roof = rackRoof(rack);
  return [roof.clone().add(v3(lane * 0.12, 0.02, 0)), v3(roof.x + lane * 0.12, TRAY_Y - 0.06, TRAY_Z + lane * 0.06)];
}

/** The coil leads' terminal block on the experiment table, behind the pump. */
export const COIL_TERMINAL = v3(3.75, TABLE_TOP, -0.95);
/** The AOD drivers' RF lands on the second AOD. */
export const AOD_INPUT = v3(TWEEZER.aodB, BEAM_Y + 0.16, TWEEZER_Z);
/** Where the sCMOS's data cable leaves it. */
export const SCMOS_BACK = v3(SCMOS.x - 0.22, OPTIC_Y + 0.02, SCMOS.z);

export const CABLE_RUNS = {
  /** Coil supplies to the terminal block, then to the coils. */
  coil: (): THREE.Vector3[] => [
    ...rackRiser(RACK_INDEX.coil, 0),
    v3(SPUR_CHAMBER_X + 0.06, TRAY_Y - 0.06, TRAY_Z + 0.06),
    v3(SPUR_CHAMBER_X + 0.06, TRAY_Y - 0.06, SPUR_END_Z),
    v3(SPUR_CHAMBER_X + 0.06, TABLE_TOP + 0.05, SPUR_END_Z),
    v3(COIL_TERMINAL.x + 0.3, TABLE_TOP + 0.05, COIL_TERMINAL.z - 0.1),
    COIL_TERMINAL.clone().add(v3(0.12, 0.08, 0)),
  ],
  /** AOD drivers in the RF rack, along the tray, down the experiment table's back edge to the AODs. */
  aod: (): THREE.Vector3[] => [
    ...rackRiser(RACK_INDEX.rf, 0),
    v3(SPUR_CHAMBER_X - 0.06, TRAY_Y - 0.06, TRAY_Z),
    v3(SPUR_CHAMBER_X - 0.06, TRAY_Y - 0.06, SPUR_END_Z + 0.1),
    v3(SPUR_CHAMBER_X - 0.06, TABLE_TOP + 0.04, SPUR_END_Z + 0.1),
    v3(SPUR_CHAMBER_X - 0.4, TABLE_TOP + 0.04, -1.78),
    v3(AOD_INPUT.x + 0.2, TABLE_TOP + 0.04, -1.78),
    v3(AOD_INPUT.x + 0.05, TABLE_TOP + 0.25, TWEEZER_Z - 0.15),
    AOD_INPUT.clone(),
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
  /** The sCMOS frames to the control crate's frame grabber. */
  camera: (): THREE.Vector3[] => [
    SCMOS_BACK.clone(),
    SCMOS_BACK.clone().add(v3(-0.15, 0.1, 0)),
    v3(IMAGING.minX - 0.1, TRAY_Y - 0.5, SCMOS.z - 0.3),
    v3(IMAGING.minX - 0.1, TRAY_Y - 0.06, SPUR_END_Z + 0.2),
    v3(SPUR_CHAMBER_X, TRAY_Y - 0.06, SPUR_END_Z + 0.2),
    v3(SPUR_CHAMBER_X, TRAY_Y - 0.06, TRAY_Z + 0.12),
    v3(RACK_X[RACK_INDEX.control] + 0.24, TRAY_Y - 0.06, TRAY_Z + 0.12),
    rackRoof(RACK_INDEX.control).add(v3(0.24, 0.02, 0)),
  ],
};
