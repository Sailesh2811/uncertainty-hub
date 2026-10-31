import * as THREE from "three";
import { tagPart } from "@lab-ti/engine/PartRegistry";
import { material } from "../materials";
import { cable, cutaway, labelSprite, member, plate, rod, slab } from "../primitives";
import { makeBeam } from "../beams";
import type { LaserId } from "@lab-ti/data/lasers";
import { CHAMBER as LAB_CHAMBER, PORTS, PUMP as LAB_PUMP, TABLE_TOP, portDirection } from "../specs/lab.spec";

/**
 * Inside the vacuum chamber, cut open.
 *
 * This is the same chamber the lab stage draws, from the same spec, at eight
 * times the scale (one unit here is 5 cm against 40 cm there), so every port,
 * flange and pump sits where it did a stage up. The ring of ports is
 * horizontal, as on the table, and a vertical plane through the centre takes
 * away the front half of the body, the three front ports and half of each
 * re-entrant window, so the inside reads like a technical section drawing.
 *
 * Inside: the surface-electrode trap chip on its ceramic carrier, in a socket
 * on a mount, a few centimetres below the objective that reaches down in the
 * top window. Kapton-insulated wires run from the socket to the DC and RF
 * feedthroughs on the back ports, the atom oven points at the loading zone,
 * and the laser beams cross over the chip where the ions are held. Outside
 * the wall, the pumping cross carries the ion pump, the getter, the gauge and
 * the valve, and the whole assembly stands on the optical table.
 */

/** Lab units to vacuum-stage units: 0.4 m against 0.05 m. */
const K = 8;
const R = LAB_CHAMBER.radius * K;
const PORT_LENGTH = LAB_CHAMBER.portLength * K;
const PORT_RADIUS = LAB_CHAMBER.portRadius * K;
const FLANGE_RADIUS = LAB_CHAMBER.flangeRadius * K;
const FLANGE_THICKNESS = 0.3;
const BIG_FLANGE_RADIUS = LAB_CHAMBER.bigFlangeRadius * K;
const TOP_Y = R + LAB_CHAMBER.bigFlangeOffset * K;
const WELL_RADIUS = 0.17 * K;
const WELL_DEPTH = 0.2 * K;
/** The optical table, in this stage's frame (the chamber centre is the origin). */
const TABLE_Y = (TABLE_TOP - LAB_CHAMBER.centre.y) * K;

/** Keeps the back half: points with z > 0 are clipped. */
const CUT = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.0);

const UP = new THREE.Vector3(0, 1, 0);
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Where the face of port k is, `extra` beyond the flange. */
function portFace(k: number, extra = 0) {
  return portDirection(k).multiplyScalar(R + PORT_LENGTH + extra);
}

/** The height of the trapped ions above the chip, drawn larger than life. */
const ION_Y = 0.05;

export function VACUUM_HOME() {
  return { position: new THREE.Vector3(1.5, 7.5, 34), target: new THREE.Vector3(-2.6, -0.8, -1.0) };
}

export function buildVacuum(options: { cryoLayer: boolean }): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "vacuum-chamber", false);
  root.add(buildTable());
  root.add(buildBody());
  root.add(buildViewports());
  root.add(buildFeedthroughs());
  root.add(buildPumpingCross());
  root.add(buildIonPump());
  root.add(buildGetter());
  root.add(buildGauge());
  root.add(buildJacket());
  root.add(buildTrapAssembly());
  root.add(buildOven());
  root.add(buildObjective());
  root.add(buildBeams());
  root.add(buildPressureScale());
  const cryo = buildColdHead();
  cryo.visible = options.cryoLayer;
  root.add(cryo);
  return root;
}

// ------------------------------------------------------------------- table

/** A patch of the optical table the chamber stands on, for scale and ground. */
function buildTable(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "table";
  const w = 30;
  const d = 16;
  const geometry = new THREE.BoxGeometry(w, 1.2, d);
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  // The hole grid is one 0.2 m tile: four units at this scale.
  for (let i = 8; i < 12; i += 1) uv.setXY(i, uv.getX(i) * (w / 4), uv.getY(i) * (d / 4));
  const side = material("tableSide");
  const top = new THREE.Mesh(geometry, [side, side, material("tableTop"), side, side, side]);
  top.position.set(2.5, TABLE_Y - 0.6, -3);
  g.add(top);
  return g;
}

// -------------------------------------------------------------------- body

function bolts(centre: THREE.Vector3, normal: THREE.Vector3, radius: number, count: number, target: THREE.Matrix4[]) {
  const q = new THREE.Quaternion().setFromUnitVectors(UP, normal);
  const a = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
  const b = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  for (let i = 0; i < count; i += 1) {
    const t = (i / count) * Math.PI * 2;
    const p = centre.clone().addScaledVector(a, Math.cos(t) * radius).addScaledVector(b, Math.sin(t) * radius);
    // Bolts on the cut-away half would hang in the air.
    if (p.z > 0.05) continue;
    target.push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)));
  }
}

function boltMesh(matrices: THREE.Matrix4[]): THREE.InstancedMesh {
  const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 6), material("steel"), matrices.length);
  matrices.forEach((matrix, i) => m.setMatrixAt(i, matrix));
  m.instanceMatrix.needsUpdate = true;
  return m;
}

function buildBody(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "chamber-body", true);
  const boltList: THREE.Matrix4[] = [];

  // The eight-sided body, its flats square to the ports, open top and bottom
  // where the big flanges close it.
  const vertexRadius = R / Math.cos(Math.PI / 8);
  const height = 2 * TOP_Y - 0.96;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(vertexRadius, vertexRadius, height, 8, 1, true), material("stainless"));
  body.rotation.y = Math.PI / 8;
  g.add(cutaway(body, CUT));

  // Wall thickness drawn along the cut, so the section reads as solid steel.
  for (const s of [-1, 1]) {
    const lip = slab({ width: 0.25, height, depth: 0.08, material: "stainless" });
    lip.position.set(s * (vertexRadius - 0.12), 0, 0.0);
    g.add(lip);
  }

  // Port openings on the inner wall: a dark ring where each tube joins.
  for (let k = 0; k < 8; k += 1) {
    const dir = portDirection(k);
    if (dir.z > 0.3) continue;
    const opening = new THREE.Mesh(
      new THREE.RingGeometry(PORT_RADIUS * 0.82, PORT_RADIUS, 32),
      new THREE.MeshStandardMaterial({ color: 0x5a6068, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide, clippingPlanes: [CUT] }),
    );
    (opening.material as THREE.Material).userData.shared = false;
    opening.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    opening.position.copy(dir).multiplyScalar(R - 0.02);
    g.add(opening);
  }

  // The port tubes and their flanges, sectioned where the cut passes.
  for (let k = 0; k < 8; k += 1) {
    const dir = portDirection(k);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(PORT_RADIUS, PORT_RADIUS, PORT_LENGTH, 32, 1, true), material("stainless"));
    tube.quaternion.setFromUnitVectors(UP, dir);
    tube.position.copy(dir).multiplyScalar(R + PORT_LENGTH / 2 - 0.05);
    g.add(cutaway(tube, CUT, { outline: false }));
    const flange = plate({ radius: FLANGE_RADIUS, thickness: FLANGE_THICKNESS, material: "stainless" });
    flange.quaternion.setFromUnitVectors(UP, dir);
    flange.position.copy(portFace(k, -FLANGE_THICKNESS / 2));
    g.add(cutaway(flange, CUT, { outline: false, liner: false }));
    bolts(portFace(k, 0.02), dir, FLANGE_RADIUS * 0.78, 6, boltList);
  }

  // Top and bottom: big flanges with re-entrant windows reaching in.
  for (const s of [1, -1]) {
    const y = s * TOP_Y;
    const flange = plate({ radius: BIG_FLANGE_RADIUS, thickness: 0.56, material: "stainless" });
    flange.position.set(0, y, 0);
    g.add(cutaway(flange, CUT, { outline: false, liner: false }));
    bolts(v(0, y + s * 0.3, 0), v(0, s, 0), BIG_FLANGE_RADIUS * 0.86, 16, boltList);
    const well = new THREE.Mesh(new THREE.CylinderGeometry(WELL_RADIUS, WELL_RADIUS, WELL_DEPTH, 40, 1, true), material("stainless"));
    well.position.set(0, y - s * (WELL_DEPTH / 2 - 0.28), 0);
    g.add(cutaway(well, CUT, { outline: false }));
  }

  // The stand: three posts from the bottom flange to a base on the table.
  const base = plate({ radius: 2.5, thickness: 0.2, material: "stainless" });
  base.position.set(0, TABLE_Y + 0.12, 0);
  g.add(base);
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(a) * 1.9;
    const pz = Math.sin(a) * 1.9;
    g.add(member(v(px, TABLE_Y + 0.24, pz), v(px, -TOP_Y - 0.28, pz), { size: 0.48, material: "stainless", round: true }));
  }

  g.add(boltMesh(boltList));
  return g;
}

function glassMaterial() {
  const mat = new THREE.MeshStandardMaterial({
    color: 0x9fbfe0,
    metalness: 0.1,
    roughness: 0.04,
    transparent: true,
    opacity: 0.55,
    envMapIntensity: 1.7,
    clippingPlanes: [CUT],
    side: THREE.DoubleSide,
  });
  mat.userData.shared = false;
  return mat;
}

function buildViewports(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "viewports", true);
  // The glass in each optical port, with its anti-reflection tint at the rim.
  for (const k of [PORTS.microwave, PORTS.view, PORTS.cooling, PORTS.addressing, PORTS.photoionization]) {
    const dir = portDirection(k);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(PORT_RADIUS * 0.86, PORT_RADIUS * 0.86, 0.08, 40), glassMaterial());
    glass.quaternion.setFromUnitVectors(UP, dir);
    glass.position.copy(portFace(k, 0.05));
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(PORT_RADIUS * 0.86, 0.06, 8, 40),
      new THREE.MeshStandardMaterial({ color: 0x7a5cc9, metalness: 0.2, roughness: 0.3, transparent: true, opacity: 0.6, clippingPlanes: [CUT] }),
    );
    (ring.material as THREE.Material).userData.shared = false;
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    ring.position.copy(glass.position);
    g.add(glass, ring);
  }
  // The re-entrant windows' glass, at the bottom of each well.
  for (const s of [1, -1]) {
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(WELL_RADIUS * 0.94, WELL_RADIUS * 0.94, 0.1, 48), glassMaterial());
    glass.position.set(0, s * (TOP_Y - WELL_DEPTH + 0.28), 0);
    g.add(glass);
  }
  return g;
}

// ----------------------------------------------------- feedthroughs and wires

/** Where the trap socket's wiring leaves it, on its back edge. */
const SOCKET_BACK = v(0, -0.62, -1.0);

function buildFeedthroughs(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "feedthroughs", true);

  // DC: a multi-pin feedthrough on the back port. Its pins come through a
  // ceramic insulator; a Kapton-insulated wire runs from each to the socket.
  const dcDir = portDirection(PORTS.dc);
  const dcFace = portFace(PORTS.dc, -FLANGE_THICKNESS);
  const insulator = plate({ radius: PORT_RADIUS * 0.7, thickness: 0.18, material: "ceramic" });
  insulator.quaternion.setFromUnitVectors(UP, dcDir);
  insulator.position.copy(dcFace);
  g.add(insulator);
  const side = new THREE.Vector3(1, 0, 0);
  const pins: THREE.Vector3[] = [];
  for (let row = 0; row < 2; row += 1) {
    for (let i = 0; i < 6; i += 1) {
      const p = dcFace
        .clone()
        .addScaledVector(side, (i - 2.5) * 0.18)
        .add(v(0, row === 0 ? 0.12 : -0.12, 0));
      const pin = rod({ radius: 0.025, length: 0.4, material: "gold" });
      pin.quaternion.setFromUnitVectors(UP, dcDir);
      pin.position.copy(p).addScaledVector(dcDir, -0.2);
      g.add(pin);
      pins.push(p.clone().addScaledVector(dcDir, -0.4));
    }
  }
  // The wires gather into a tight bundle, drop to run along under the mount,
  // and fan out only over the last few millimetres to the socket's back edge.
  pins.forEach((pin, i) => {
    const col = (i % 6) - 2.5;
    const row = i < 6 ? 1 : -1;
    const end = SOCKET_BACK.clone().add(v(col * 0.12, row * 0.05, 0));
    const lane = v(col * 0.035, row * 0.035, 0);
    g.add(
      cable({
        points: [
          pin,
          pin.clone().addScaledVector(dcDir, -0.5),
          v(0, -0.55, -3.6).add(lane),
          v(0, -1.0, -2.4).add(lane),
          v(col * 0.05, -1.0, -1.45).add(v(0, row * 0.035, 0)),
          end.clone().add(v(0, -0.2, -0.25)),
          end,
        ],
        radius: 0.018,
        material: "fibre",
        segments: 48,
      }),
    );
  });

  // RF: a single high-voltage pin on the back-right port, and a bare copper
  // lead to the trap's RF pad, kept short and clear of the DC bundle.
  const rfDir = portDirection(PORTS.rf);
  const rfFace = portFace(PORTS.rf, -FLANGE_THICKNESS);
  const rfInsulator = plate({ radius: PORT_RADIUS * 0.45, thickness: 0.25, material: "ceramic" });
  rfInsulator.quaternion.setFromUnitVectors(UP, rfDir);
  rfInsulator.position.copy(rfFace);
  const rfPin = rod({ radius: 0.06, length: 0.6, material: "copper" });
  rfPin.quaternion.setFromUnitVectors(UP, rfDir);
  rfPin.position.copy(rfFace).addScaledVector(rfDir, -0.3);
  g.add(rfInsulator, rfPin);
  const rfStart = rfFace.clone().addScaledVector(rfDir, -0.6);
  g.add(
    cable({
      points: [rfStart, rfStart.clone().addScaledVector(rfDir, -1.0), v(1.6, -0.4, -1.2), v(0.95, -0.42, -0.35), v(0.78, -0.38, 0)],
      radius: 0.06,
      material: "copper",
      segments: 40,
    }),
  );
  return g;
}

// ------------------------------------------------------------ the trap

/**
 * The trap chip on its carrier, in a socket on a mount. Drawn about twice
 * life size so it reads at chamber scale; the card says so.
 */
function buildTrapAssembly(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "trap-assembly", true);

  // Mount: a stainless plate on two posts from the bottom flange.
  // The posts stand outside the bottom window's well.
  const mount = slab({ width: 3.8, height: 0.16, depth: 2.2, material: "stainless" });
  mount.position.set(0, -0.86, -0.1);
  g.add(mount);
  for (const sx of [-1, 1]) {
    g.add(member(v(sx * 1.7, -0.94, -0.1), v(sx * 1.7, -TOP_Y + 0.28, -0.1), { size: 0.22, material: "stainless", round: true }));
  }

  // Socket and ceramic pin-grid carrier.
  const socket = slab({ width: 1.9, height: 0.3, depth: 1.9, material: "cabinetDark" });
  socket.position.set(0, -0.63, 0);
  const carrier = slab({ width: 1.6, height: 0.14, depth: 1.6, material: "ceramic" });
  carrier.position.set(0, -0.41, 0);
  // The gold seal ring and bond pads round the cavity.
  const ring = slab({ width: 1.12, height: 0.02, depth: 1.12, material: "gold" });
  ring.position.set(0, -0.335, 0);
  const cavity = slab({ width: 0.96, height: 0.03, depth: 0.96, material: "ceramic" });
  cavity.position.set(0, -0.33, 0);
  g.add(socket, carrier, ring, cavity);

  // The chip: a silicon die with gold electrodes, the RF rails along its
  // length and the segmented DC electrodes either side.
  const die = slab({ width: 0.8, height: 0.06, depth: 0.42, material: "silicon" });
  die.position.set(0, -0.29, 0);
  g.add(die);
  const top = -0.255;
  for (const s of [-1, 1]) {
    const rail = slab({ width: 0.74, height: 0.012, depth: 0.03, material: "electrode" });
    rail.position.set(0, top, s * 0.03);
    g.add(rail);
    for (let i = 0; i < 9; i += 1) {
      const seg = slab({ width: 0.07, height: 0.012, depth: 0.1, material: "electrode" });
      seg.position.set(-0.32 + i * 0.08, top, s * 0.115);
      g.add(seg);
    }
    const ground = slab({ width: 0.74, height: 0.012, depth: 0.04, material: "gold" });
    ground.position.set(0, top, s * 0.19);
    g.add(ground);
  }
  // Wire bonds from the die's edge pads to the carrier's.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i += 1) {
      const x = -0.34 + i * 0.075;
      g.add(
        cable({
          points: [v(x, top, s * 0.2), v(x, top + 0.06, s * 0.3), v(x * 1.15, -0.33, s * 0.5)],
          radius: 0.006,
          material: "gold",
          segments: 8,
        }),
      );
    }
  }
  return g;
}

/** The atom oven: a thin heated tube aimed at the loading zone. */
function buildOven(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "oven";
  const from = v(-2.6, -0.1, -1.4);
  const to = v(-0.3, ION_Y, -0.05);
  const dir = to.clone().sub(from).normalize();
  const tube = rod({ radius: 0.07, length: 0.9, material: "oven" });
  tube.quaternion.setFromUnitVectors(UP, dir);
  tube.position.copy(from).addScaledVector(dir, 0.45);
  const clamp = slab({ width: 0.3, height: 0.3, depth: 0.3, material: "ceramic" });
  clamp.position.copy(from).addScaledVector(dir, 0.1);
  g.add(tube, clamp);
  // Two current leads back to the DC feedthrough.
  for (const dz of [-0.06, 0.06]) {
    g.add(
      cable({
        points: [from.clone().add(v(0, -0.1, dz)), v(-2.2, -0.9, -2.4 + dz), v(-0.6, -0.9, -3.8), portFace(PORTS.dc, -FLANGE_THICKNESS - 0.4).add(v(-0.6 + dz, -0.3, 0))],
        radius: 0.04,
        material: "fibre",
      }),
    );
  }
  return g;
}

/**
 * The imaging objective in the top window, outside the vacuum. It belongs to
 * the lab stage; here it is context, showing how close the optics come.
 */
function buildObjective(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "objective-context";
  const glassY = TOP_Y - WELL_DEPTH + 0.28;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 2.2, 40), material("anodised").clone());
  const mat = barrel.material as THREE.MeshStandardMaterial;
  mat.clippingPlanes = [CUT];
  mat.side = THREE.DoubleSide;
  mat.userData = { ...mat.userData, shared: false };
  barrel.position.set(0, glassY + 0.1 + 1.1, 0);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 40), glassMaterial());
  lens.position.set(0, glassY + 0.14, 0);
  g.add(barrel, lens);
  const label = labelSprite("imaging objective, in air", { color: "#4a5160", height: 0.42, align: "left" });
  label.position.set(1.6, glassY + 2.6, 0.4);
  g.add(label);
  return g;
}

// ------------------------------------------------------------ pumping

const CROSS = v((LAB_PUMP.cross.x - LAB_CHAMBER.centre.x) * K, 0, 0);
const PUMP_BODY = { width: LAB_PUMP.body.width * K, height: LAB_PUMP.body.height * K, depth: LAB_PUMP.body.depth * K };
const PUMP_TOP = TABLE_Y + 0.4 + PUMP_BODY.height;

/** A tube with a flange at its far end, along `dir`. Not sectioned: it is outside the chamber. */
function nipple(from: THREE.Vector3, dir: THREE.Vector3, length: number, radius: number, flangeRadius: number, boltList: THREE.Matrix4[]): THREE.Object3D {
  const g = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 28), material("stainless"));
  tube.quaternion.setFromUnitVectors(UP, dir);
  tube.position.copy(from).addScaledVector(dir, length / 2);
  const flange = plate({ radius: flangeRadius, thickness: FLANGE_THICKNESS, material: "stainless" });
  flange.quaternion.setFromUnitVectors(UP, dir);
  flange.position.copy(from).addScaledVector(dir, length - FLANGE_THICKNESS / 2);
  bolts(from.clone().addScaledVector(dir, length + 0.02), dir, flangeRadius * 0.78, 6, boltList);
  g.add(tube, flange);
  return g;
}

function buildPumpingCross(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "pumping-cross";
  const boltList: THREE.Matrix4[] = [];
  const start = portFace(PORTS.pumps, 0);
  g.add(nipple(start, v(1, 0, 0), CROSS.x - start.x - 0.8, 0.75, FLANGE_RADIUS, boltList));
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.4, 32), material("stainless"));
  body.rotation.z = Math.PI / 2;
  body.position.copy(CROSS);
  const vertical = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.4, 32), material("stainless"));
  vertical.position.copy(CROSS);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.4, 32), material("stainless"));
  back.rotation.x = Math.PI / 2;
  back.position.copy(CROSS);
  g.add(body, vertical, back);
  // Down to the ion pump.
  g.add(nipple(CROSS.clone().add(v(0, -1.2, 0)), v(0, -1, 0), CROSS.y - 1.2 - PUMP_TOP, 0.75, FLANGE_RADIUS, boltList));
  // Outboard: the all-metal valve used once at pump-down, now closed.
  g.add(nipple(CROSS.clone().add(v(1.2, 0, 0)), v(1, 0, 0), 0.6, 0.6, 0.95, boltList));
  const valve = slab({ width: 1.5, height: 1.5, depth: 1.5, material: "stainless" });
  valve.position.copy(CROSS).add(v(2.6, 0, 0));
  const stem = rod({ radius: 0.18, length: 1.5, material: "steel" });
  stem.position.copy(CROSS).add(v(2.6, 1.5, 0));
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 8, 24), material("darkSteel"));
  wheel.rotation.x = Math.PI / 2;
  wheel.position.copy(CROSS).add(v(2.6, 2.25, 0));
  g.add(valve, stem, wheel, boltMesh(boltList));
  return g;
}

function buildIonPump(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "ion-pump", true);
  const y = TABLE_Y + 0.4 + PUMP_BODY.height / 2;
  const shell = slab({ width: PUMP_BODY.width, height: PUMP_BODY.height, depth: PUMP_BODY.depth * 0.8, material: "stainless" });
  shell.position.set(CROSS.x, y, CROSS.z);
  g.add(shell);
  // Ferrite magnets either side of the pumping cells, in their steel yokes.
  for (const s of [-1, 1]) {
    const magnet = slab({ width: PUMP_BODY.width * 1.1, height: PUMP_BODY.height * 0.9, depth: 0.45, material: "cabinetDark" });
    magnet.position.set(CROSS.x, y, CROSS.z + s * (PUMP_BODY.depth * 0.4 + 0.22));
    g.add(magnet);
  }
  // The high-voltage connector, and the stand it sits on.
  const hv = rod({ radius: 0.28, length: 0.9, material: "steel" });
  hv.rotation.z = Math.PI / 2;
  hv.position.set(CROSS.x + PUMP_BODY.width / 2 + 0.45, y - 0.6, CROSS.z);
  const stand = slab({ width: PUMP_BODY.width + 0.4, height: 0.4, depth: PUMP_BODY.depth, material: "anodised" });
  stand.position.set(CROSS.x, TABLE_Y + 0.2, CROSS.z);
  g.add(hv, stand);
  return g;
}

function buildGetter(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "getter-pump", true);
  // A non-evaporable getter cartridge on the back arm of the cross.
  const flange = plate({ radius: 1.1, thickness: FLANGE_THICKNESS, material: "stainless" });
  flange.rotation.x = Math.PI / 2;
  flange.position.copy(CROSS).add(v(0, 0, -1.35));
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.2, 28), material("stainless"));
  can.rotation.x = Math.PI / 2;
  can.position.copy(CROSS).add(v(0, 0, -2.6));
  const cap = plate({ radius: 0.85, thickness: 0.2, material: "steel" });
  cap.rotation.x = Math.PI / 2;
  cap.position.copy(CROSS).add(v(0, 0, -3.75));
  const feed = rod({ radius: 0.08, length: 0.7, material: "gold" });
  feed.rotation.x = Math.PI / 2;
  feed.position.copy(CROSS).add(v(0, 0, -4.15));
  g.add(flange, can, cap, feed);
  return g;
}

function buildGauge(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "ion-gauge", true);
  const boltList: THREE.Matrix4[] = [];
  g.add(nipple(CROSS.clone().add(v(0, 1.2, 0)), UP, 1.4, 0.5, 0.85, boltList));
  // A nude ionisation gauge: its filament and grid stand in a glass envelope.
  const base = 1.2 + 1.4;
  const envelope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 1.6, 24),
    new THREE.MeshStandardMaterial({ color: 0xbcd6e4, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.45 }),
  );
  (envelope.material as THREE.Material).userData.shared = false;
  envelope.position.copy(CROSS).add(v(0, base + 0.8, 0));
  const grid = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.1, 12, 4, true), material("gold").clone());
  (grid.material as THREE.MeshStandardMaterial).wireframe = true;
  (grid.material as THREE.Material).userData.shared = false;
  grid.position.copy(envelope.position);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 0.4, 24), material("cabinetDark"));
  head.position.copy(CROSS).add(v(0, base + 1.8, 0));
  g.add(envelope, grid, head, boltMesh(boltList));
  return g;
}

/**
 * The bakeout jacket: heater tape and a foil wrap, put on for the bake and
 * taken off afterwards. Shown only while it is selected.
 */
function buildJacket(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "bakeout-jacket", true);
  g.visible = false;
  const foil = new THREE.Mesh(
    new THREE.CylinderGeometry(R / Math.cos(Math.PI / 8) + 0.3, R / Math.cos(Math.PI / 8) + 0.3, 2 * TOP_Y + 0.6, 8, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xd8dde3, metalness: 0.7, roughness: 0.55, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: [CUT] }),
  );
  foil.rotation.y = Math.PI / 8;
  (foil.material as THREE.Material).userData.shared = false;
  g.add(foil);
  for (let i = -4; i <= 4; i += 1) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(R / Math.cos(Math.PI / 8) + 0.12, 0.08, 6, 8),
      new THREE.MeshStandardMaterial({ color: 0xb5651d, roughness: 0.6, clippingPlanes: [CUT] }),
    );
    (band.material as THREE.Material).userData.shared = false;
    band.rotation.x = Math.PI / 2;
    band.rotation.z = Math.PI / 8;
    band.position.y = i * 0.8;
    g.add(band);
  }
  return g;
}

// -------------------------------------------------------------------- beams

function buildBeams(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "beams";
  const ion = v(0, ION_Y, 0);
  const add = (id: string, laser: LaserId, from: THREE.Vector3, opts: { radius?: number; level?: number; to?: THREE.Vector3 } = {}) =>
    g.add(makeBeam({ id, laser, points: [from, opts.to ?? ion], radius: opts.radius ?? 0.07, level: opts.level }));
  // Cooling and repump through the front-left window, at 45 degrees to the trap axis.
  add("cooling", "cool-369", portFace(PORTS.cooling, 0.4));
  add("repump", "repump-935", portFace(PORTS.cooling, 0.4).add(v(0, 0.2, 0)), { radius: 0.05 });
  // Loading light through the back-left window.
  add("pi", "pi-399", portFace(PORTS.photoionization, 0.4));
  // The Raman pair: the focused arm from the addressing objective's window and
  // the wide arm through the cooling window, crossing at 90 degrees so their
  // difference lies along the trap axis (x). Nothing comes along the axis.
  add("raman", "raman-355", portFace(PORTS.addressing, 0.4), { radius: 0.05 });
  add("raman-global", "raman-355", portFace(PORTS.cooling, 0.4).add(v(0, -0.2, 0)), { radius: 0.08, level: 0.6 });
  // Fluorescence up to the objective.
  add("fluorescence", "cool-369", ion, { to: v(0, TOP_Y - WELL_DEPTH + 0.3, 0), radius: 0.12, level: 0.5 });
  return g;
}

// ------------------------------------------------------------ pressure scale

/** Pressure (mbar) to a height on the scale. */
export const pressureToY = (mbar: number) => 3.4 - ((3 - Math.log10(Math.max(mbar, 1e-13))) / 15) * 6.8;

function buildPressureScale(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "pressure-scale", true);
  const X = -13.5;
  const bands: [number, number, string, string][] = [
    [3, 0, "#d9c9a5", "Atmosphere"],
    [0, -3, "#c6d3dc", "Rough vacuum"],
    [-3, -9, "#a9c3d4", "High vacuum"],
    [-9, -12, "#6f9bbd", "Ultra-high vacuum"],
  ];
  for (const [hi, lo, color, label] of bands) {
    const yHi = pressureToY(10 ** hi);
    const yLo = pressureToY(10 ** lo);
    const band = slab({ width: 0.5, height: yHi - yLo, depth: 0.2, material: "ceramic" });
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.05 });
    mat.userData.shared = false;
    band.material = mat;
    band.position.set(X, (yHi + yLo) / 2, 0);
    g.add(band);
    const text = labelSprite(label, { color: "#4a4338", height: 0.38, align: "left" });
    text.position.set(X + 0.5, (yHi + yLo) / 2, 0.1);
    g.add(text);
  }
  for (const e of [3, 0, -3, -6, -9, -11]) {
    const y = pressureToY(10 ** e);
    const tick = slab({ width: 0.8, height: 0.04, depth: 0.22, material: "darkSteel" });
    tick.position.set(X - 0.05, y, 0.02);
    g.add(tick);
    const text = labelSprite(e === 3 ? "1000 mbar" : e === 0 ? "1 mbar" : `1e${e < 0 ? "-" : ""}${Math.abs(e)} mbar`, { color: "#141008", height: 0.4, align: "right" });
    text.position.set(X - 0.55, y, 0.1);
    g.add(text);
  }
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 3), new THREE.MeshBasicMaterial({ color: 0xb02f7d, toneMapped: false }));
  marker.name = "pressure-marker";
  marker.rotation.z = -Math.PI / 2;
  marker.position.set(X + 0.3, pressureToY(1e-11), 0.15);
  g.add(marker);
  return g;
}

/**
 * The optional cryogenic layer: a copper radiation shield round the trap and
 * a cold finger up from below, as in cryogenic ion traps. A variant, off by
 * default.
 */
function buildColdHead(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "cold-head-variant", true);
  const shield = new THREE.Mesh(
    new THREE.CylinderGeometry(2.0, 2.0, 2.6, 32, 1, false),
    new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 1, roughness: 0.4, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: [CUT] }),
  );
  (shield.material as THREE.Material).userData.shared = false;
  shield.position.set(0, -0.2, 0);
  const finger = rod({ radius: 0.32, length: 2.6, material: "copper" });
  finger.position.set(0, -2.8, -0.9);
  const strap = cable({ points: [v(0, -1.6, -0.9), v(0.2, -1.2, -0.6), v(0, -0.95, -0.2)], radius: 0.14, material: "copper" });
  g.add(shield, finger, strap);
  return g;
}
