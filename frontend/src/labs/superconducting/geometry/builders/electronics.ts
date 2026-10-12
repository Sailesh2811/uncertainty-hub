import * as THREE from "three";
import { tagPart } from "@lab-sc/engine/PartRegistry";
import { material } from "../materials";
import { coaxRun, member, outline, slab } from "../primitives";
import { faceplate, type FaceKind } from "../textures";
import { CRYOSTAT_PLATES, FLOOR_Y, FRAME, WIRING, spanRadius } from "../specs/cryostat.spec";

/**
 * The room-temperature half of the machine.
 *
 * A quantum computer is not a QPU. Roughly speaking, for every qubit in the
 * cryostat there is a control channel, a readout channel and a slice of
 * classical compute at 300 K, and the racks are usually the larger, heavier,
 * more power-hungry part of the installation. They are drawn full height here
 * (a 42U rack stands about as tall as the refrigerator's frame) because
 * showing them small would undersell exactly that point.
 */

/** One rack unit: 44.45 mm, at 0.3 m per scene unit. */
const U = 0.148;
const RACK_WIDTH = 2.0;
const RACK_DEPTH = 2.2;
const RACK_HEIGHT = 42 * U + 0.3;
/** Distance of the rack fronts' centres from the cryostat axis. */
const ARC_RADIUS = 5.3;

export type RackUnit = {
  /** Component id, or a structural id for unselectable filler. */
  id: string;
  /** Height in rack units. */
  u: number;
  kind: FaceKind;
  selectable?: boolean;
};

export type RackSpec = {
  id: string;
  label: string;
  /** Position on the arc, radians from +x towards +z. */
  angle: number;
  /** Units listed top to bottom; gaps are left as the rack's open space. */
  units: RackUnit[];
};

/**
 * Three racks on an arc behind and to the left of the refrigerator, each
 * turned to face it, with cable runs short enough to matter: every metre of
 * coax between instrument and cryostat is phase drift and loss.
 */
export const RACKS: RackSpec[] = [
  {
    id: "control-electronics",
    label: "Control electronics",
    angle: Math.PI * 0.86,
    units: [
      { id: "control-patch", u: 1, kind: "patch", selectable: false },
      { id: "clock-distribution", u: 1, kind: "instrument" },
      { id: "control-blank-a", u: 1, kind: "blank", selectable: false },
      { id: "awg-dac", u: 4, kind: "instrument" },
      { id: "awg-dac-b", u: 4, kind: "instrument", selectable: false },
      { id: "microwave-source", u: 2, kind: "instrument" },
      { id: "microwave-source-b", u: 2, kind: "instrument", selectable: false },
      { id: "control-blank-b", u: 2, kind: "blank", selectable: false },
      { id: "control-fpga", u: 3, kind: "instrument" },
      { id: "control-blank-c", u: 1, kind: "blank", selectable: false },
      { id: "control-pdu", u: 1, kind: "pdu", selectable: false },
    ],
  },
  {
    id: "readout-electronics",
    label: "Readout electronics",
    angle: Math.PI * 1.0,
    units: [
      { id: "readout-patch", u: 1, kind: "patch", selectable: false },
      { id: "readout-downconverter", u: 2, kind: "instrument" },
      { id: "adc-digitiser", u: 4, kind: "instrument" },
      { id: "readout-blank-a", u: 1, kind: "blank", selectable: false },
      { id: "readout-fpga", u: 3, kind: "instrument" },
      { id: "readout-blank-b", u: 2, kind: "blank", selectable: false },
      { id: "hemt-bias", u: 2, kind: "instrument" },
      { id: "readout-aux", u: 2, kind: "instrument", selectable: false },
      { id: "readout-pdu", u: 1, kind: "pdu", selectable: false },
    ],
  },
  {
    id: "classical-compute",
    label: "Classical compute",
    angle: Math.PI * 1.14,
    units: [
      { id: "network-switch", u: 1, kind: "switch" },
      { id: "compute-patch", u: 1, kind: "patch", selectable: false },
      { id: "control-server", u: 2, kind: "server" },
      { id: "hpc-node-a", u: 2, kind: "server" },
      { id: "hpc-node-b", u: 2, kind: "server" },
      { id: "hpc-node-c", u: 2, kind: "server" },
      { id: "compute-blank-a", u: 2, kind: "blank", selectable: false },
      { id: "storage-node", u: 2, kind: "server", selectable: false },
      { id: "compute-pdu", u: 1, kind: "pdu", selectable: false },
    ],
  },
];

/** Where a rack stands and which way it faces (its local +z points at the axis). */
export function rackPlacement(spec: RackSpec) {
  const x = Math.cos(spec.angle) * ARC_RADIUS;
  const z = Math.sin(spec.angle) * ARC_RADIUS;
  // Front face on the arc, so the body sits behind it.
  const inward = new THREE.Vector3(-x, 0, -z).normalize();
  const centre = new THREE.Vector3(x, FLOOR_Y, z).addScaledVector(inward, -RACK_DEPTH / 2);
  return { position: centre, rotationY: Math.atan2(inward.x, inward.z) };
}

/** The overhead cable tray: height and the points it runs between. */
const TRAY_Y = 3.95;

export function buildElectronics(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "room-temperature-systems", false);
  RACKS.forEach((spec, index) => root.add(buildRack(spec, index)));
  root.add(buildTrunk());
  return root;
}

function buildRack(spec: RackSpec, rackIndex: number): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, spec.id, true);
  const placement = rackPlacement(spec);
  group.position.copy(placement.position);
  group.rotation.y = placement.rotationY;

  const w = RACK_WIDTH;
  const d = RACK_DEPTH;
  const h = RACK_HEIGHT;
  const front = d / 2;

  // Plinth with levelling feet.
  const plinth = slab({ width: w, depth: d, height: 0.12, material: "rubber" });
  plinth.position.y = 0.06;
  group.add(plinth);

  // Four corner posts, the top and the side and back panels. The sides are
  // perforated steel: racks breathe front to back.
  const post = 0.09;
  for (const [x, z] of [
    [-w / 2 + post / 2, front - post / 2],
    [w / 2 - post / 2, front - post / 2],
    [-w / 2 + post / 2, -front + post / 2],
    [w / 2 - post / 2, -front + post / 2],
  ] as const) {
    const upright = slab({ width: post, depth: post, height: h - 0.12, material: "rack" });
    upright.position.set(x, 0.12 + (h - 0.12) / 2, z);
    group.add(upright);
  }
  const top = slab({ width: w, depth: d, height: 0.08, material: "rack" });
  top.position.y = h - 0.04;
  outline(top, { opacity: 0.25 });
  group.add(top);
  for (const side of [-1, 1]) {
    const panel = slab({ width: 0.03, depth: d - post * 2, height: h - 0.3, material: "rackDoor" });
    panel.position.set(side * (w / 2 - 0.015), 0.12 + (h - 0.3) / 2 + 0.05, 0);
    group.add(panel);
  }
  const back = slab({ width: w - post * 2, depth: 0.03, height: h - 0.3, material: "rack" });
  back.position.set(0, 0.12 + (h - 0.3) / 2 + 0.05, -front + 0.015);
  group.add(back);
  // A cable entry brush in the roof, where the trunk drops in.
  const brush = slab({ width: 0.5, depth: 0.3, height: 0.02, material: "rubber" });
  brush.position.set(0, h + 0.01, -0.3);
  group.add(brush);

  // Rails: the mounting columns the instruments are screwed to.
  const railW = 0.07;
  for (const side of [-1, 1]) {
    const rail = slab({ width: railW, depth: 0.03, height: h - 0.3, material: "steel" });
    rail.position.set(side * (w / 2 - post - railW / 2), 0.12 + (h - 0.3) / 2 + 0.05, front - 0.12);
    group.add(rail);
  }

  // Instruments, top down, from just under the roof.
  const faceWidth = w - post * 2 - 0.02;
  let y = h - 0.22;
  spec.units.forEach((unit, index) => {
    const height = unit.u * U;
    y -= height;
    const aspect = faceWidth / (height * 0.94);
    const face = new THREE.Mesh(
      new THREE.BoxGeometry(faceWidth, height * 0.94, unit.kind === "blank" || unit.kind === "patch" ? 0.04 : d * 0.8),
      [
        material("panel"),
        material("panel"),
        material("panel"),
        material("panel"),
        faceMaterial(unit.kind, aspect, rackIndex * 20 + index),
        material("panel"),
      ],
    );
    const depth = unit.kind === "blank" || unit.kind === "patch" ? 0.04 : d * 0.8;
    face.position.set(0, y + height / 2, front - 0.1 - depth / 2 + 0.04);
    // Filler (spare channels, patch panels, power) is part of the rack, not
    // a component of its own: tagging it would put it outside every
    // highlight scope, so it would stay solid while its rack faded.
    if (unit.selectable !== false) tagPart(face, unit.id, true);
    else face.name = unit.id;
    if (unit.kind === "instrument" || unit.kind === "server" || unit.kind === "switch") {
      addLeds(face, unit, faceWidth, height, depth);
    }
    if (unit.kind === "instrument" && unit.u >= 2) addKnob(face, faceWidth, height, depth);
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

/** Status LEDs: unlit dots that read as powered hardware. */
function addLeds(face: THREE.Mesh, unit: RackUnit, width: number, height: number, depth: number) {
  const count = unit.kind === "server" ? 3 : 2;
  const colour = unit.kind === "server" ? 0x7fe3c0 : unit.kind === "switch" ? 0xe2c15f : 0x5ec5d6;
  for (let i = 0; i < count; i += 1) {
    const led = new THREE.Mesh(
      new THREE.CircleGeometry(0.018, 10),
      new THREE.MeshBasicMaterial({ color: colour, toneMapped: false }),
    );
    led.position.set(width / 2 - 0.12 - i * 0.06, height * 0.28, depth / 2 + 0.003);
    face.add(led);
  }
}

/** A real rotary knob, because a drawn one goes flat as soon as you orbit. */
function addKnob(face: THREE.Mesh, width: number, height: number, depth: number) {
  const radius = Math.min(height * 0.2, 0.06);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.1, 0.05, 20), material("darkSteel"));
  knob.rotation.x = Math.PI / 2;
  // Matches the drawn knob position on the faceplate.
  knob.position.set(-width / 2 + width * 0.066 + width * 0.26 + width * 0.121, 0, depth / 2 + 0.025);
  face.add(knob);
}

/** Which rack feeds which top-flange feedthrough (indices into WIRING.bundles). */
export const TRUNK_ROUTES: { rack: number; landing: number; lift: number }[] = [
  { rack: 0, landing: 0, lift: 0.06 },
  { rack: 0, landing: 1, lift: 0.12 },
  { rack: 1, landing: 2, lift: 0.0 },
  { rack: 1, landing: 3, lift: 0.18 },
  { rack: 1, landing: 4, lift: 0.24 },
  { rack: 2, landing: 3, lift: 0.3 },
];

function trayGeometry() {
  const mid = rackPlacement(RACKS[1]!).position;
  const a = rackPlacement(RACKS[0]!).position;
  const c = rackPlacement(RACKS[2]!).position;
  return {
    mid,
    a,
    c,
    start: new THREE.Vector3(mid.x - 0.4, TRAY_Y, mid.z),
    end: new THREE.Vector3(-0.25, TRAY_Y, mid.z),
    // Over the outer racks' roof brushes, so their posts meet the tray.
    crossX: (rackRoof(0).x + rackRoof(2).x) / 2,
  };
}

/** The point on a rack's roof where its cable bundle leaves, in world space. */
export function rackRoof(rackIndex: number): THREE.Vector3 {
  const placement = rackPlacement(RACKS[rackIndex]!);
  return placement.position
    .clone()
    .add(new THREE.Vector3(0, RACK_HEIGHT + 0.02, 0))
    .add(new THREE.Vector3(0, 0, -0.3).applyAxisAngle(new THREE.Vector3(0, 1, 0), placement.rotationY));
}

/**
 * The control points of one trunk cable, roof to feedthrough. Exported so the
 * signal animation rides on the cable that is drawn, not near it.
 */
export function trunkCablePoints(index: number): THREE.Vector3[] {
  const route = TRUNK_ROUTES[index]!;
  const { mid, end, crossX } = trayGeometry();
  const roof = rackRoof(route.rack);
  const lane = (index - TRUNK_ROUTES.length / 2) * 0.09;
  const trayZ = mid.z + lane;
  const bundle = WIRING.bundles[route.landing]!;
  const r = spanRadius(0);
  const flangeTop = CRYOSTAT_PLATES[0]!.y + CRYOSTAT_PLATES[0]!.thickness / 2;
  const landing = new THREE.Vector3(Math.cos(bundle.angle) * r, flangeTop + 0.14, Math.sin(bundle.angle) * r);
  const y = TRAY_Y + 0.07 + route.lift * 0.3;
  const middle = route.rack === 1;
  return [
    roof,
    roof.clone().setY(TRAY_Y - 0.4),
    new THREE.Vector3(middle ? roof.x : crossX, y, middle ? trayZ : roof.z),
    new THREE.Vector3(middle ? roof.x + 0.6 : crossX, y, trayZ),
    new THREE.Vector3(end.x - 0.2, y, trayZ),
    new THREE.Vector3(landing.x * 0.6 + end.x * 0.4, TRAY_Y - 0.5, landing.z * 0.6 + trayZ * 0.4),
    landing.clone().setY(landing.y + 0.45),
    landing,
  ];
}

/**
 * The trunk: a ladder tray at ceiling height from above the racks to above
 * the refrigerator, and the cables in it. Each rack's bundle rises out of the
 * roof brush into the tray, runs along it, and drops onto a hermetic
 * feedthrough on the top flange. This is the physical path a control pulse
 * takes, so "follow the signal" animates along it.
 */
function buildTrunk(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "signal-trunk", true);

  // Tray: from above the middle rack to just past the cryostat axis, and a
  // cross run over the other two racks.
  const { a, c, start, end, crossX, mid } = trayGeometry();
  group.add(buildLadder(start, end, 0.9));
  group.add(buildLadder(new THREE.Vector3(crossX, TRAY_Y, c.z - 0.2), new THREE.Vector3(crossX, TRAY_Y, a.z + 0.2), 0.7));
  // Supports: short posts from each rack roof up to the tray, and one from
  // the frame's deck beam where the tray reaches the refrigerator.
  const roofPosts = RACKS.map((_, index) => rackRoof(index));
  for (const roof of roofPosts) {
    for (const side of [-0.35, 0.35]) {
      const base = roof.clone().add(new THREE.Vector3(0, -0.02, side));
      group.add(member(base, base.clone().setY(TRAY_Y - 0.08), { size: 0.05, material: "extrusion" }));
    }
  }
  const deck = new THREE.Vector3(-FRAME.half, FRAME.deckY, mid.z);
  for (const side of [-0.35, 0.35]) {
    const base = deck.clone().add(new THREE.Vector3(0, 0, side));
    group.add(member(base, base.clone().setY(TRAY_Y - 0.08), { size: 0.05, material: "extrusion" }));
  }
  // Cables. Each rack sends a bundle; each bundle lands on one feedthrough.
  TRUNK_ROUTES.forEach((route, index) => {
    const cable = coaxRun({ points: trunkCablePoints(index), radius: 0.045, material: "cableJacket", segments: 110 });
    cable.name = `trunk-${RACKS[route.rack]!.id}-${index}`;
    group.add(cable);
  });

  return group;
}

/** A ladder cable tray: two side rails and rungs. */
function buildLadder(from: THREE.Vector3, to: THREE.Vector3, width: number): THREE.Object3D {
  const group = new THREE.Group();
  const direction = to.clone().sub(from);
  const length = direction.length();
  direction.normalize();
  const side = new THREE.Vector3().crossVectors(direction, new THREE.Vector3(0, 1, 0)).normalize();
  for (const s of [-1, 1]) {
    const offset = side.clone().multiplyScalar((s * width) / 2);
    group.add(member(from.clone().add(offset), to.clone().add(offset), { size: 0.12, depth: 0.03, material: "steel" }));
  }
  const rungs = Math.max(2, Math.round(length / 0.45));
  for (let i = 0; i <= rungs; i += 1) {
    const centre = from.clone().lerp(to, i / rungs).add(new THREE.Vector3(0, -0.05, 0));
    group.add(
      member(centre.clone().addScaledVector(side, -width / 2), centre.clone().addScaledVector(side, width / 2), {
        size: 0.03,
        material: "steel",
      }),
    );
  }
  return group;
}
