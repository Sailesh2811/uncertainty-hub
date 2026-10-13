import * as THREE from "three";
import { tagPart } from "@lab-na/engine/PartRegistry";
import { material } from "../materials";
import { cable, member, outline, slab } from "../primitives";
import { faceplate, screenImage, type FaceKind, type ScreenKind } from "../textures";
import {
  CABLE_RUNS,
  DESK,
  FLOOR_Y,
  RACK,
  RACK_FRONT_Z,
  RACK_X,
  SPUR_CHAMBER_X,
  SPUR_END_Z,
  SPUR_LASER_X,
  TRAY_MAX_X,
  TRAY_MIN_X,
  TRAY_Y,
  TRAY_Z,
  U,
} from "../specs/lab.spec";

/**
 * The electronics: three full-height racks, the overhead tray that carries
 * their cables to the tables, and the desk the experiment is run from.
 *
 * A neutral-atom quantum computer is more than a glass cell. The coil
 * supplies, the RF drivers for the deflectors, the microwave source, the
 * real-time controller and the computers are usually the larger and more
 * power-hungry part of the installation, which is why the racks are drawn at
 * their real 42U height.
 */

export type RackUnit = {
  /** Component id, or a structural id for unselectable filler. */
  id: string;
  /** Height in rack units. */
  u: number;
  kind: FaceKind;
  selectable?: boolean;
};

export type RackSpec = { id: string; label: string; units: RackUnit[] };

/** Racks left to right, matching `RACK_X`. Units are listed top down. */
export const RACKS: RackSpec[] = [
  {
    id: "coil-electronics",
    label: "Coil electronics",
    units: [
      { id: "coil-patch", u: 1, kind: "patch", selectable: false },
      { id: "coil-blank-a", u: 1, kind: "blank", selectable: false },
      { id: "coil-drivers", u: 4, kind: "instrument" },
      { id: "coil-drivers-b", u: 3, kind: "instrument", selectable: false },
      { id: "coil-blank-b", u: 2, kind: "blank", selectable: false },
      { id: "coil-interlock", u: 2, kind: "instrument", selectable: false },
      { id: "coil-blank-c", u: 2, kind: "blank", selectable: false },
      { id: "coil-chiller-control", u: 2, kind: "instrument", selectable: false },
      { id: "coil-blank-d", u: 2, kind: "blank", selectable: false },
      { id: "coil-pump-controller", u: 2, kind: "instrument", selectable: false },
      { id: "coil-gauge-controller", u: 1, kind: "instrument", selectable: false },
      { id: "coil-blank-e", u: 3, kind: "blank", selectable: false },
      { id: "coil-supply", u: 4, kind: "server", selectable: false },
      { id: "coil-ups", u: 4, kind: "server", selectable: false },
      { id: "coil-pdu", u: 1, kind: "pdu", selectable: false },
    ],
  },
  {
    id: "rf-electronics",
    label: "RF and microwave electronics",
    units: [
      { id: "rf-patch", u: 1, kind: "patch", selectable: false },
      { id: "rf-blank-a", u: 1, kind: "blank", selectable: false },
      { id: "rf-drivers", u: 3, kind: "instrument" },
      { id: "rf-amplifiers", u: 3, kind: "instrument", selectable: false },
      { id: "microwave-source", u: 2, kind: "instrument" },
      { id: "rf-blank-b", u: 2, kind: "blank", selectable: false },
      { id: "rf-scope", u: 4, kind: "instrument", selectable: false },
      { id: "rf-blank-c", u: 2, kind: "blank", selectable: false },
      { id: "rf-spectrum", u: 3, kind: "instrument", selectable: false },
      { id: "rf-blank-d", u: 2, kind: "blank", selectable: false },
      { id: "rf-clock", u: 1, kind: "instrument", selectable: false },
      { id: "rf-blank-e", u: 3, kind: "blank", selectable: false },
      { id: "rf-ups", u: 4, kind: "server", selectable: false },
      { id: "rf-pdu", u: 1, kind: "pdu", selectable: false },
    ],
  },
  {
    id: "control-system",
    label: "Control system",
    units: [
      { id: "control-switch", u: 1, kind: "switch", selectable: false },
      { id: "control-patch", u: 1, kind: "patch", selectable: false },
      { id: "fpga-control", u: 3, kind: "instrument" },
      { id: "awg", u: 4, kind: "instrument" },
      { id: "control-blank-a", u: 2, kind: "blank", selectable: false },
      { id: "control-grabber", u: 2, kind: "server", selectable: false },
      { id: "control-server-a", u: 2, kind: "server", selectable: false },
      { id: "control-server-b", u: 2, kind: "server", selectable: false },
      { id: "control-blank-b", u: 1, kind: "blank", selectable: false },
      { id: "control-storage", u: 2, kind: "server", selectable: false },
      { id: "control-blank-c", u: 2, kind: "blank", selectable: false },
      { id: "control-dds", u: 3, kind: "instrument", selectable: false },
      { id: "control-blank-d", u: 3, kind: "blank", selectable: false },
      { id: "control-ups", u: 4, kind: "server", selectable: false },
      { id: "control-pdu", u: 1, kind: "pdu", selectable: false },
    ],
  },
];

/** Depth of a full instrument chassis inside the rack. */
export const INSTRUMENT_DEPTH = RACK.depth * 0.8;

export function buildElectronics(): THREE.Group {
  const root = new THREE.Group();
  root.name = "electronics";
  RACKS.forEach((spec, index) => root.add(buildRack(spec, index)));
  root.add(buildTray());
  root.add(buildRuns());
  root.add(buildDesk());
  return root;
}

// -------------------------------------------------------------------- racks

function buildRack(spec: RackSpec, rackIndex: number): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, spec.id, false);
  group.position.set(RACK_X[rackIndex]!, FLOOR_Y, RACK_FRONT_Z - RACK.depth / 2);

  const w = RACK.width;
  const d = RACK.depth;
  const h = RACK.height;
  const front = d / 2;

  const plinth = slab({ width: w, depth: d, height: 0.1, material: "rubber" });
  plinth.position.y = 0.05;
  group.add(plinth);

  const post = 0.07;
  for (const [x, z] of [
    [-w / 2 + post / 2, front - post / 2],
    [w / 2 - post / 2, front - post / 2],
    [-w / 2 + post / 2, -front + post / 2],
    [w / 2 - post / 2, -front + post / 2],
  ] as const) {
    const upright = slab({ width: post, depth: post, height: h - 0.1, material: "rack" });
    upright.position.set(x, 0.1 + (h - 0.1) / 2, z);
    group.add(upright);
  }
  const top = slab({ width: w, depth: d, height: 0.06, material: "rack" });
  top.position.y = h - 0.03;
  outline(top, { opacity: 0.25 });
  group.add(top);
  // Sides are perforated: racks breathe front to back.
  for (const side of [-1, 1]) {
    const panel = slab({ width: 0.025, depth: d - post * 2, height: h - 0.25, material: "rackDoor" });
    panel.position.set(side * (w / 2 - 0.0125), 0.1 + (h - 0.25) / 2 + 0.04, 0);
    group.add(panel);
  }
  const back = slab({ width: w - post * 2, depth: 0.025, height: h - 0.25, material: "rack" });
  back.position.set(0, 0.1 + (h - 0.25) / 2 + 0.04, -front + 0.0125);
  group.add(back);
  // A brush grommet in the roof, where the cables rise to the tray.
  const brush = slab({ width: 0.5, depth: 0.25, height: 0.02, material: "rubber" });
  brush.position.set(0.12, h + 0.01, -d * 0.05);
  group.add(brush);
  // Mounting rails the instruments are screwed to.
  for (const side of [-1, 1]) {
    const rail = slab({ width: 0.05, depth: 0.025, height: h - 0.25, material: "steel" });
    rail.position.set(side * (w / 2 - post - 0.025), 0.1 + (h - 0.25) / 2 + 0.04, front - 0.09);
    group.add(rail);
  }

  const faceWidth = w - post * 2 - 0.02;
  let y = h - 0.16;
  spec.units.forEach((unit, index) => {
    const height = unit.u * U;
    y -= height;
    const shallow = unit.kind === "blank" || unit.kind === "patch";
    const depth = shallow ? 0.03 : INSTRUMENT_DEPTH;
    const aspect = faceWidth / (height * 0.94);
    const face = new THREE.Mesh(new THREE.BoxGeometry(faceWidth, height * 0.94, depth), [
      material("panel"),
      material("panel"),
      material("panel"),
      material("panel"),
      faceMaterial(unit.kind, aspect, rackIndex * 20 + index + 3),
      material("panel"),
    ]);
    face.position.set(0, y + height / 2, front - 0.08 - depth / 2 + 0.03);
    // Filler (spare channels, patch panels, power) is part of the rack, not a
    // component of its own: tagging it would put it outside every highlight
    // scope, so it would stay solid while its rack faded.
    if (unit.selectable !== false) tagPart(face, unit.id, true);
    else face.name = unit.id;
    if (unit.kind === "instrument" || unit.kind === "server" || unit.kind === "switch") {
      addLeds(face, unit, faceWidth, height, depth);
    }
    if (unit.kind === "instrument" && unit.u >= 2) addKnob(face, faceWidth, depth);
    group.add(face);
  });
  return group;
}

const faceCache = new Map<string, THREE.MeshStandardMaterial>();

/** The front face carries the drawn faceplate; every other face is plain panel. */
function faceMaterial(kind: FaceKind, aspect: number, seed: number) {
  const key = `${kind}-${aspect.toFixed(1)}-${seed}`;
  let existing = faceCache.get(key);
  if (!existing) {
    existing = new THREE.MeshStandardMaterial({
      map: faceplate(kind, aspect, seed),
      metalness: 0.35,
      roughness: 0.55,
      envMapIntensity: 0.6,
    });
    existing.userData.shared = true;
    faceCache.set(key, existing);
  }
  return existing;
}

function addLeds(face: THREE.Mesh, unit: RackUnit, width: number, height: number, depth: number) {
  const count = unit.kind === "server" ? 3 : 2;
  const colour = unit.kind === "server" ? 0x7fe3c0 : unit.kind === "switch" ? 0xe2c15f : 0x9b8cf5;
  for (let i = 0; i < count; i += 1) {
    const led = new THREE.Mesh(
      new THREE.CircleGeometry(0.014, 10),
      new THREE.MeshBasicMaterial({ color: colour, toneMapped: false }),
    );
    led.position.set(width / 2 - 0.1 - i * 0.05, height * 0.28, depth / 2 + 0.003);
    face.add(led);
  }
}

/** A real rotary knob, because a drawn one goes flat as soon as you orbit. */
function addKnob(face: THREE.Mesh, width: number, depth: number) {
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.04, 20), material("darkSteel"));
  knob.rotation.x = Math.PI / 2;
  // Matches the knob drawn on the faceplate.
  knob.position.set(-width / 2 + width * 0.066 + width * 0.26 + width * 0.121, 0, depth / 2 + 0.02);
  face.add(knob);
}

/** Where an instrument's front panel is, for markers: half a chassis forward of its centre. */
export const INSTRUMENT_FACE_OFFSET: [number, number, number] = [0, 0, INSTRUMENT_DEPTH / 2 + 0.02];

// --------------------------------------------------------------------- tray

/**
 * A ladder tray: two side rails and rungs. Cables lie in it; supports come up
 * from the rack roofs and from floor uprights behind the tables.
 */
function ladder(from: THREE.Vector3, to: THREE.Vector3, width: number): THREE.Group {
  const g = new THREE.Group();
  const dir = to.clone().sub(from).normalize();
  const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(width / 2);
  for (const s of [-1, 1]) {
    g.add(member(from.clone().addScaledVector(side, s), to.clone().addScaledVector(side, s), { size: 0.035, depth: 0.1, material: "steel" }));
  }
  const length = from.distanceTo(to);
  for (let t = 0.15; t < length; t += 0.32) {
    const at = from.clone().addScaledVector(dir, t).add(new THREE.Vector3(0, -0.04, 0));
    g.add(member(at.clone().addScaledVector(side, -1), at.clone().addScaledVector(side, 1), { size: 0.025, material: "steel" }));
  }
  return g;
}

function buildTray(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "cable-tray", true);
  const y = TRAY_Y;
  g.add(ladder(new THREE.Vector3(TRAY_MIN_X, y, TRAY_Z), new THREE.Vector3(TRAY_MAX_X, y, TRAY_Z), 0.46));
  for (const x of [SPUR_CHAMBER_X, SPUR_LASER_X]) {
    g.add(ladder(new THREE.Vector3(x, y, TRAY_Z + 0.23), new THREE.Vector3(x, y, SPUR_END_Z), 0.4));
    // A floor upright just behind the table carries the spur, with an arm.
    const upright = new THREE.Vector3(x, FLOOR_Y, -2.2);
    g.add(member(upright, new THREE.Vector3(x, y - 0.06, -2.2), { size: 0.07, material: "extrusion" }));
    const foot = slab({ width: 0.4, depth: 0.4, height: 0.03, material: "darkSteel" });
    foot.position.set(x, FLOOR_Y + 0.015, -2.2);
    g.add(foot);
  }
  // Threaded-rod hangers from each rack roof.
  for (const x of RACK_X) {
    for (const s of [-1, 1]) {
      const at = new THREE.Vector3(x + s * 0.5, 0, TRAY_Z);
      g.add(member(new THREE.Vector3(at.x, FLOOR_Y + RACK.height, at.z), new THREE.Vector3(at.x, y - 0.06, at.z), { size: 0.022, material: "steel", round: true }));
    }
  }
  // Floor uprights where the run continues behind the laser table, and at the
  // far end where the desk cable comes down.
  for (const x of [-6.2, -3.8, -0.4, TRAY_MAX_X]) {
    g.add(member(new THREE.Vector3(x, FLOOR_Y, TRAY_Z - 0.3), new THREE.Vector3(x, y - 0.06, TRAY_Z - 0.3), { size: 0.07, material: "extrusion" }));
    g.add(member(new THREE.Vector3(x, y - 0.06, TRAY_Z - 0.3), new THREE.Vector3(x, y - 0.06, TRAY_Z), { size: 0.05, material: "extrusion" }));
    const foot = slab({ width: 0.4, depth: 0.4, height: 0.03, material: "darkSteel" });
    foot.position.set(x, FLOOR_Y + 0.015, TRAY_Z - 0.3);
    g.add(foot);
  }
  return g;
}

/** The cable runs in the tray: each from an instrument to the hardware it drives. */
function buildRuns(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "cable-runs";
  const runs: [THREE.Vector3[], number, "cableJacket" | "cable"][] = [
    [CABLE_RUNS.coil(), 0.05, "cable"],
    [CABLE_RUNS.aod(), 0.03, "cableJacket"],
    [CABLE_RUNS.aom(), 0.03, "cableJacket"],
    [CABLE_RUNS.desk(), 0.025, "cable"],
  ];
  for (const [points, radius, mat] of runs) {
    g.add(cable({ points: polyline(points), radius, material: mat, segments: 160 }));
  }
  return g;
}

/**
 * Densifies a polyline so a Catmull-Rom spline through it keeps straight runs
 * straight and turns tight, the way a cable lies in a tray.
 */
export function polyline(points: THREE.Vector3[], bend = 0.12): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < points.length; i += 1) {
    const p = points[i]!;
    if (i === 0 || i === points.length - 1) {
      out.push(p.clone());
      continue;
    }
    const prev = points[i - 1]!;
    const next = points[i + 1]!;
    const a = Math.min(bend, prev.distanceTo(p) / 2);
    const b = Math.min(bend, next.distanceTo(p) / 2);
    out.push(p.clone().lerp(prev, a / Math.max(prev.distanceTo(p), 1e-6)));
    out.push(p.clone().lerp(next, b / Math.max(next.distanceTo(p), 1e-6)));
  }
  return out;
}

// --------------------------------------------------------------------- desk

function buildDesk(): THREE.Object3D {
  // The desk, its screens and the workstation under it are the control
  // computer: where a circuit is compiled and the results come back.
  const g = new THREE.Group();
  tagPart(g, "control-computer", true);
  const { centre, width, depth, height } = DESK;
  const topY = centre.y + height;

  const top = slab({ width, depth, height: 0.05, material: "cabinet" });
  top.position.set(centre.x, topY - 0.025, centre.z);
  outline(top, { opacity: 0.2 });
  g.add(top);
  for (const sx of [-1, 1]) {
    const leg = slab({ width: 0.06, depth: depth * 0.9, height: height - 0.05, material: "darkSteel" });
    leg.position.set(centre.x + sx * (width / 2 - 0.08), centre.y + (height - 0.05) / 2, centre.z);
    g.add(leg);
  }
  const modesty = slab({ width: width - 0.2, depth: 0.03, height: height * 0.45, material: "darkSteel" });
  modesty.position.set(centre.x, topY - 0.05 - height * 0.225, centre.z - depth / 2 + 0.08);
  g.add(modesty);

  // Two monitors, facing the room: the camera view of the atom array, and the
  // live counts.
  const screens: [number, ScreenKind][] = [
    [-0.55, "atoms"],
    [0.55, "scope"],
  ];
  for (const [dx, kind] of screens) {
    const monitor = new THREE.Group();
    const bezel = slab({ width: 1.0, depth: 0.05, height: 0.6, material: "screenBezel" });
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.94, 0.54),
      new THREE.MeshBasicMaterial({ map: screenImage(kind), toneMapped: false }),
    );
    screen.position.z = 0.026;
    const neck = slab({ width: 0.06, depth: 0.04, height: 0.3, material: "screenBezel" });
    neck.position.set(0, -0.42, -0.04);
    const foot = slab({ width: 0.34, depth: 0.24, height: 0.02, material: "screenBezel" });
    foot.position.set(0, -0.57, 0.0);
    monitor.add(bezel, screen, neck, foot);
    monitor.position.set(centre.x + dx, topY + 0.58, centre.z - 0.2);
    monitor.rotation.y = -dx * 0.25;
    g.add(monitor);
  }
  const keyboard = slab({ width: 0.7, depth: 0.22, height: 0.025, material: "screenBezel" });
  keyboard.position.set(centre.x - 0.1, topY + 0.012, centre.z + 0.22);
  g.add(keyboard);
  const mouse = slab({ width: 0.07, depth: 0.11, height: 0.03, material: "screenBezel" });
  mouse.position.set(centre.x + 0.45, topY + 0.015, centre.z + 0.24);
  g.add(mouse);

  // The workstation itself, under the desk.
  const pc = new THREE.Group();
  pc.name = "workstation";
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 1.0), [
    material("cabinetDark"),
    material("cabinetDark"),
    material("cabinetDark"),
    material("cabinetDark"),
    faceMaterial("server", 0.42 / 1.0, 77),
    material("cabinetDark"),
  ]);
  tower.position.set(centre.x + 0.75, centre.y + 0.55, centre.z - 0.05);
  pc.add(tower);
  g.add(pc);

  // A lab chair, pushed back from the desk.
  const chair = new THREE.Group();
  const seat = slab({ width: 0.95, depth: 0.95, height: 0.12, material: "cabinetDark" });
  seat.position.y = 1.15;
  const back = slab({ width: 0.95, depth: 0.1, height: 1.0, material: "cabinetDark" });
  back.position.set(0, 1.75, 0.45);
  const column = member(new THREE.Vector3(0, 0.2, 0), new THREE.Vector3(0, 1.1, 0), { size: 0.1, material: "darkSteel", round: true });
  chair.add(seat, back, column);
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    chair.add(member(new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(Math.cos(a) * 0.5, 0.06, Math.sin(a) * 0.5), { size: 0.06, material: "darkSteel" }));
    const wheel = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), material("rubber"));
    wheel.position.set(Math.cos(a) * 0.5, 0.06, Math.sin(a) * 0.5);
    chair.add(wheel);
  }
  chair.position.set(centre.x - 0.3, FLOOR_Y, centre.z + 1.2);
  chair.rotation.y = 0.3;
  g.add(chair);
  return g;
}
