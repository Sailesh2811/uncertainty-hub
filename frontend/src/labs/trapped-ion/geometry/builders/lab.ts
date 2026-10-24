import * as THREE from "three";
import { tagPart } from "@lab-ti/engine/PartRegistry";
import { material } from "../materials";
import { cable, hose, member, outline, plate, rod, slab } from "../primitives";
import { faceplate, laserLabel } from "../textures";
import { makeBeam } from "../beams";
import { laser as laserInfo, type LaserId } from "@lab-ti/data/lasers";
import { buildElectronics, polyline } from "./electronics";
import {
  AOM_DRIVERS,
  BEAM_Y,
  BOTTOM_FLANGE_Y,
  CABLE_RUNS,
  CHAMBER,
  DC_FILTER,
  DESK,
  FLOOR_Y,
  IMAGING,
  LANES,
  LANE_X,
  PORTS,
  PUMP,
  RESONATOR,
  RESONATOR_INPUT,
  SHELF,
  SHELF_TOP,
  SPUR_CHAMBER_X,
  SPUR_END_Z,
  TABLES,
  TABLE_THICKNESS,
  TABLE_TOP,
  TOP_FLANGE_Y,
  TRAY_MAX_X,
  TRAY_Y,
  TRAY_Z,
  WAVEMETER,
  collimatorPoint,
  controllerSlot,
  couplerPoint,
  fibrePath,
  portDirection,
  portTip,
  tableBounds,
  type Lane,
  type TableSpec,
} from "../specs/lab.spec";

/**
 * The lab at table-and-rack scale.
 *
 * Two optical tables on air legs: the laser table, with a shelf of
 * controllers over it and one lane of optics per laser ending in a fibre
 * coupler, and the chamber table, with the vacuum system, its coils, the
 * fibre collimators and the imaging column. Racks, the cable tray and the
 * desk are in `electronics.ts`. Every position comes from `lab.spec.ts`, so
 * each fibre, cable and beam starts and ends on hardware.
 *
 * Beams are drawn untagged on purpose. A beam tagged with its laser's id used
 * to replace the laser head in the part registry, so selecting the laser
 * selected a line of light.
 */
let fibreParts: THREE.Group | null = null;

/** The one group tagged "fiber-coupling": couplers on the laser table, collimators and fibres on the chamber table. */
function fiberGroup(): THREE.Group {
  if (!fibreParts) {
    fibreParts = new THREE.Group();
    tagPart(fibreParts, "fiber-coupling", true);
  }
  return fibreParts;
}

export function buildLab(): THREE.Group {
  fibreParts = null;
  const root = new THREE.Group();
  tagPart(root, "ion-computer", false);
  root.add(buildLaserTable());
  root.add(buildChamberTable());
  root.add(buildChamber());
  root.add(buildChamberOptics());
  root.add(buildImaging());
  root.add(buildResonator());
  root.add(buildMicrowaveHorn());
  root.add(buildElectronics());
  root.add(buildChamberCables());
  root.add(buildBeams());
  return root;
}

/** The establishing view: the whole lab from the front, a little above eye level. */
export function LAB_HOME() {
  return {
    position: new THREE.Vector3(3.0, 6.6, 19.5),
    target: new THREE.Vector3(-1.5, -0.5, -1.3),
  };
}

const UP = new THREE.Vector3(0, 1, 0);
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ tables

/**
 * A table top with the hole grid on its upper face only. The texture is one
 * 0.2 m tile, so the UVs of the top face are scaled to the table's size and
 * the pitch is the same on every table.
 */
function tableTop(spec: TableSpec): THREE.Mesh {
  const mesh = breadboard(spec.size[0], TABLE_THICKNESS, spec.size[1], "tableSide");
  mesh.position.set(spec.centre.x, TABLE_TOP - TABLE_THICKNESS / 2, spec.centre.z);
  return mesh;
}

/** A box with the hole grid on its top face at the real 25 mm pitch. */
function breadboard(w: number, h: number, d: number, sideMaterial: "tableSide" | "aluminium"): THREE.Mesh {
  const geometry = new THREE.BoxGeometry(w, h, d);
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  // BoxGeometry face order is +x, -x, +y, -y, +z, -z with four vertices each.
  for (let i = 8; i < 12; i += 1) uv.setXY(i, uv.getX(i) * (w / 0.5), uv.getY(i) * (d / 0.5));
  const side = material(sideMaterial);
  return new THREE.Mesh(geometry, [side, side, material("tableTop"), side, side, side]);
}

/** Pneumatic isolator legs, tied together low down. */
function tableLegs(spec: TableSpec): THREE.Group {
  const g = new THREE.Group();
  const b = tableBounds(spec);
  const bottom = TABLE_TOP - TABLE_THICKNESS;
  const height = bottom - FLOOR_Y;
  const xs = [b.minX + spec.legInset, b.maxX - spec.legInset];
  const zs = [b.minZ + spec.legInset, b.maxZ - spec.legInset];
  for (const x of xs) {
    for (const z of zs) {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, height * 0.78, 24), material("cabinetDark"));
      body.position.set(x, FLOOR_Y + height * 0.39, z);
      // The air chamber at the top, and the load disc the table rests on.
      const chamber = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, height * 0.16, 24), material("rubber"));
      chamber.position.set(x, FLOOR_Y + height * 0.86, z);
      const disc = plate({ radius: 0.16, thickness: height * 0.06, material: "steel" });
      disc.position.set(x, bottom - height * 0.03, z);
      const foot = plate({ radius: 0.26, thickness: 0.04, material: "darkSteel" });
      foot.position.set(x, FLOOR_Y + 0.02, z);
      g.add(body, chamber, disc, foot);
    }
  }
  // Tie bars between the legs, the way the frames are sold.
  const tieY = FLOOR_Y + 0.35;
  for (const z of zs) g.add(member(v(xs[0]!, tieY, z), v(xs[1]!, tieY, z), { size: 0.09, material: "cabinetDark" }));
  for (const x of xs) g.add(member(v(x, tieY, zs[0]!), v(x, tieY, zs[1]!), { size: 0.09, material: "cabinetDark" }));
  return g;
}

/** Black hardboard beam walls round a table's edge, with a gap where fibres leave. */
function beamWalls(spec: TableSpec, gap?: { side: "maxX"; from: number; to: number }): THREE.Group {
  const g = new THREE.Group();
  const b = tableBounds(spec);
  const h = 0.26;
  const y = TABLE_TOP + h / 2;
  const t = 0.025;
  const add = (x0: number, z0: number, x1: number, z1: number) => {
    const w = Math.abs(x1 - x0) || t;
    const d = Math.abs(z1 - z0) || t;
    const wall = slab({ width: w, depth: d, height: h, material: "hardboard" });
    wall.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    g.add(wall);
  };
  const inset = 0.04;
  add(b.minX + inset, b.minZ + inset, b.maxX - inset, b.minZ + inset);
  add(b.minX + inset, b.maxZ - inset, b.maxX - inset, b.maxZ - inset);
  add(b.minX + inset, b.minZ + inset, b.minX + inset, b.maxZ - inset);
  if (gap) {
    add(b.maxX - inset, b.minZ + inset, b.maxX - inset, gap.from);
    add(b.maxX - inset, gap.to, b.maxX - inset, b.maxZ - inset);
  } else {
    add(b.maxX - inset, b.minZ + inset, b.maxX - inset, b.maxZ - inset);
  }
  return g;
}

/** A post in a post holder, from the table to `topY`. */
function post(x: number, z: number, topY: number, radius = 0.022): THREE.Group {
  const g = new THREE.Group();
  const holderH = Math.min(0.12, (topY - TABLE_TOP) * 0.5);
  const holder = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.6, radius * 1.6, holderH, 12), material("anodised"));
  holder.position.set(x, TABLE_TOP + holderH / 2, z);
  const fork = slab({ width: radius * 4, depth: radius * 4, height: 0.012, material: "anodised" });
  fork.position.set(x, TABLE_TOP + 0.006, z);
  const shaft = rod({ radius, length: topY - TABLE_TOP - holderH, material: "stainless" });
  shaft.position.set(x, TABLE_TOP + holderH + (topY - TABLE_TOP - holderH) / 2, z);
  g.add(fork, holder, shaft);
  return g;
}

/** A kinematic mirror mount on a post, its face turned by `yaw` about y. */
function mirrorMount(x: number, z: number, yaw: number): THREE.Group {
  const g = post(x, z, BEAM_Y - 0.055);
  const mount = new THREE.Group();
  const plateMesh = slab({ width: 0.11, depth: 0.025, height: 0.11, material: "anodised" });
  const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 20), material("glass"));
  optic.rotation.x = Math.PI / 2;
  optic.position.z = 0.016;
  const knobs = [-1, 1].map((s) => {
    const k = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 8), material("steel"));
    k.rotation.x = Math.PI / 2;
    k.position.set(s * 0.04, 0.04, -0.03);
    return k;
  });
  mount.add(plateMesh, optic, ...knobs);
  mount.position.set(x, BEAM_Y, z);
  mount.rotation.y = yaw;
  g.add(mount);
  return g;
}

/** A small box optic on the beam line (AOM, AOD), on a post. */
function boxOptic(x: number, z: number, size: [number, number, number]): THREE.Group {
  const g = post(x, z, BEAM_Y - size[1] / 2);
  const body = slab({ width: size[0], depth: size[2], height: size[1], material: "anodised" });
  body.position.set(x, BEAM_Y, z);
  const sma = rod({ radius: 0.014, length: 0.05, material: "gold" });
  sma.position.set(x, BEAM_Y + size[1] / 2 + 0.025, z);
  // Apertures on the beam axis.
  for (const s of [-1, 1]) {
    const ap = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), material("glass"));
    ap.rotation.y = (s * Math.PI) / 2;
    ap.position.set(x + (s * size[0]) / 2 + s * 0.001, BEAM_Y, z);
    g.add(ap);
  }
  g.add(body, sma);
  return g;
}

/** A cylinder on the beam axis (isolator, EOM, collimator), on a post. */
function tubeOptic(at: THREE.Vector3, dir: THREE.Vector3, radius: number, length: number, mat: "anodised" | "aluminium" | "steel" = "anodised"): THREE.Group {
  const g = post(at.x, at.z, at.y - radius);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 20), material(mat));
  body.quaternion.setFromUnitVectors(UP, dir);
  body.position.copy(at);
  g.add(body);
  for (const s of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.12, 6, 20), material("darkSteel"));
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    ring.position.copy(at).addScaledVector(dir, (s * length) / 2);
    g.add(ring);
  }
  return g;
}

// ------------------------------------------------------------- laser table

function buildLaserTable(): THREE.Object3D {
  const spec = TABLES.laser;
  const group = new THREE.Group();
  tagPart(group, "laser-table", false);
  group.add(tableTop(spec));
  group.add(tableLegs(spec));
  const walls = beamWalls(spec, { side: "maxX", from: -1.45, to: 1.4 });
  group.add(walls);

  // The wavemeter on the shelf, the pickoff fibres that feed it and the
  // reference cavity are one component: the frequency references.
  const lock = new THREE.Group();
  tagPart(lock, "laser-lock", true);
  for (const lane of LANES) group.add(buildLaserHead(lane));
  group.add(buildLaneOptics(lock));
  group.add(buildShelf(lock));
  group.add(lock);
  group.add(buildChiller());
  return group;
}

/** End of a lane's head, where its light leaves. */
function headEnd(lane: Lane) {
  return lane.head.x + lane.head.length;
}

const labelMaterials = new Map<string, THREE.MeshStandardMaterial>();
function labelMaterial(text: string, colour: string) {
  let existing = labelMaterials.get(text);
  if (!existing) {
    existing = new THREE.MeshStandardMaterial({ map: laserLabel(text, colour), metalness: 0.1, roughness: 0.5 });
    existing.userData.shared = true;
    labelMaterials.set(text, existing);
  }
  return existing;
}

function buildLaserHead(lane: Lane): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, lane.laser, true);
  const { x, length, width, height } = lane.head;
  const colour = laserInfo(lane.beam as LaserId).color;

  // Base plate the head is clamped to.
  const base = slab({ width: length + 0.08, depth: width + 0.1, height: 0.03, material: "darkSteel" });
  base.position.set(x + length / 2, TABLE_TOP + 0.015, lane.z);
  g.add(base);

  const box = (x0: number, len: number, h: number, w: number, labelled: boolean) => {
    const housing = material("laserHousing");
    const front = labelled ? labelMaterial(lane.label, colour) : housing;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, h, w), [housing, housing, housing, housing, front, housing]);
    mesh.position.set(x0 + len / 2, TABLE_TOP + 0.03 + h / 2, lane.z);
    outline(mesh, { opacity: 0.18 });
    g.add(mesh);
    return mesh;
  };

  if (lane.id === "raman") {
    // A mode-locked, frequency-tripled pulsed laser: one long sealed head
    // with cooling fins along its top.
    box(x, length, height, width, true);
    for (let i = 0; i < 9; i += 1) {
      const fin = slab({ width: 0.03, depth: width * 0.8, height: 0.06, material: "aluminium" });
      fin.position.set(x + 0.3 + i * 0.16, TABLE_TOP + 0.03 + height + 0.03, lane.z);
      g.add(fin);
    }
  } else if (lane.id === "cooling") {
    // A diode laser followed by its frequency-doubling module: 739 nm in,
    // 369.5 nm out.
    box(x, 0.62, height, width - 0.06, true);
    box(x + 0.66, length - 0.66, height + 0.04, width, false);
  } else {
    box(x, length, height, width, true);
  }

  // The output aperture on the beam axis.
  const aperture = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 16), material("darkSteel"));
  aperture.rotation.z = Math.PI / 2;
  aperture.position.set(headEnd(lane) + 0.015, BEAM_Y, lane.z);
  g.add(aperture);

  // Control cable up to this laser's controller on the shelf.
  const index = LANES.indexOf(lane);
  const slot = controllerSlot(index);
  g.add(
    cable({
      points: [
        v(x + 0.12, TABLE_TOP + 0.03 + height, lane.z),
        v(x + 0.12, TABLE_TOP + height + 0.35, lane.z - 0.1),
        v(slot.x, SHELF_TOP - 0.25, SHELF.maxZ + 0.12),
        v(slot.x, SHELF_TOP + 0.05, SHELF.maxZ - 0.02),
      ],
      radius: 0.016,
      material: "cableJacket",
    }),
  );
  return g;
}

/** Isolators, pickoffs, modulators, the mirror pairs and the fibre couplers. */
function buildLaneOptics(lock: THREE.Group): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "lane-optics";
  const aom = new THREE.Group();
  tagPart(aom, "aom-bank", true);
  const eom = new THREE.Group();
  tagPart(eom, "eom-unit", true);
  const aod = new THREE.Group();
  tagPart(aod, "aod-unit", true);
  const couplers = fiberGroup();
  const xDir = v(1, 0, 0);

  for (const lane of LANES) {
    const z = lane.z;
    // Optical isolator right after the head: no light may return into it.
    g.add(tubeOptic(v(headEnd(lane) + 0.28, BEAM_Y, z), xDir, 0.05, 0.2, "aluminium"));

    // Pickoff: a thin glass plate sends a little light into a fibre for the
    // wavemeter on the shelf.
    const pick = post(LANE_X.pickoff, z, BEAM_Y - 0.04);
    const glassPlate = slab({ width: 0.008, depth: 0.07, height: 0.07, material: "glass" });
    glassPlate.position.set(LANE_X.pickoff, BEAM_Y, z);
    glassPlate.rotation.y = Math.PI / 4;
    pick.add(glassPlate);
    g.add(pick);
    const sampler = tubeOptic(v(LANE_X.pickoff, BEAM_Y, z + 0.16), v(0, 0, 1), 0.025, 0.1, "steel");
    lock.add(sampler);
    lock.add(
      cable({
        points: [
          v(LANE_X.pickoff, BEAM_Y, z + 0.21),
          v(LANE_X.pickoff + 0.05, BEAM_Y + 0.08, z + 0.32),
          v(LANE_X.pickoff + 0.12, -0.3, Math.min(z + 0.3, SHELF.maxZ + 0.3)),
          v(LANE_X.pickoff + 0.15, SHELF_TOP + 0.02, SHELF.maxZ + 0.03),
          v(WAVEMETER.x - 0.4, SHELF_TOP + 0.02, SHELF.maxZ - 0.05 - LANES.indexOf(lane) * 0.02),
          v(WAVEMETER.x - 0.32, SHELF_TOP + 0.1, WAVEMETER.z + 0.1),
        ],
        radius: 0.006,
        material: "fibre",
        segments: 70,
      }),
    );

    if (lane.aom !== undefined) {
      aom.add(boxOptic(lane.aom, z, [0.24, 0.15, 0.2]));
      aom.add(rfLead(v(lane.aom, BEAM_Y + 0.13, z), AOM_DRIVERS, LANES.indexOf(lane)));
    }
    if (lane.eom !== undefined) {
      eom.add(tubeOptic(v(lane.eom, BEAM_Y, z), xDir, 0.07, 0.3, "aluminium"));
      const conn = rod({ radius: 0.014, length: 0.06, material: "gold" });
      conn.position.set(lane.eom, BEAM_Y + 0.1, z);
      eom.add(conn);
    }
    if (lane.aod !== undefined) {
      aod.add(boxOptic(lane.aod, z, [0.32, 0.18, 0.26]));
      aod.add(rfLead(v(lane.aod, BEAM_Y + 0.14, z), AOM_DRIVERS, 6));
    }

    // Two mirrors walk the beam sideways onto the coupler: the pair is how a
    // beam is steered into a fibre's few-micrometre core.
    g.add(mirrorMount(LANE_X.mirrorA, z, -Math.PI / 4));
    g.add(mirrorMount(LANE_X.mirrorA, z + LANE_X.walk, -Math.PI / 4));

    const at = couplerPoint(lane);
    const coupler = tubeOptic(at, xDir, 0.04, 0.14, "steel");
    const knob = slab({ width: 0.04, depth: 0.12, height: 0.12, material: "anodised" });
    knob.position.set(at.x - 0.09, at.y, at.z);
    coupler.add(knob);
    couplers.add(coupler);
  }

  // The reference cavity for the narrow-line 729 nm laser: a glass spacer in
  // its own small vacuum can, with a pump on top.
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.85, 28), material("stainless"));
  can.rotation.z = Math.PI / 2;
  can.position.set(-3.3, TABLE_TOP + 0.24, 1.38);
  const caps = [-1, 1].map((s) => {
    const cap = plate({ radius: 0.19, thickness: 0.04, material: "steel" });
    cap.rotation.z = Math.PI / 2;
    cap.position.set(-3.3 + s * 0.44, TABLE_TOP + 0.24, 1.38);
    return cap;
  });
  const pump = slab({ width: 0.2, depth: 0.16, height: 0.14, material: "cabinetDark" });
  pump.position.set(-3.3, TABLE_TOP + 0.46, 1.38);
  const vblocks = [-0.25, 0.25].map((dx) => {
    const b = slab({ width: 0.08, depth: 0.3, height: 0.09, material: "anodised" });
    b.position.set(-3.3 + dx, TABLE_TOP + 0.045, 1.38);
    return b;
  });
  lock.add(can, ...caps, pump, ...vblocks);
  // The 729 nm light reaches the cavity by fibre from its pickoff.
  const q = LANES.find((lane) => lane.id === "qubit729")!;
  lock.add(
    cable({
      points: [v(LANE_X.pickoff, BEAM_Y, q.z + 0.21), v(LANE_X.pickoff + 0.3, TABLE_TOP + 0.02, q.z + 0.5), v(-4.1, TABLE_TOP + 0.02, 1.3), v(-3.78, TABLE_TOP + 0.24, 1.38)],
      radius: 0.006,
      material: "fibre",
    }),
  );

  g.add(aom, eom, aod, couplers);
  return g;
}

/** A thin coax from a modulator up to its driver on the shelf. */
function rfLead(from: THREE.Vector3, driver: THREE.Vector3, index: number): THREE.Mesh {
  return cable({
    points: [
      from.clone(),
      from.clone().add(v(0, 0.18, 0.05)),
      v(from.x + 0.1, SHELF_TOP - 0.3, Math.min(from.z + 0.1, SHELF.maxZ + 0.25)),
      v(driver.x + 0.1 + index * 0.03, SHELF_TOP + 0.02, SHELF.maxZ - 0.03),
      v(driver.x + 0.05 + index * 0.03, SHELF_TOP + 0.06, driver.z + 0.18),
    ],
    radius: 0.008,
    material: "cableJacket",
  });
}

/** The equipment shelf over the back of the laser table and what stands on it. */
function buildShelf(lock: THREE.Group): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "shelf";
  for (const x of SHELF.postsX) {
    for (const z of [SHELF.minZ + 0.04, SHELF.maxZ - 0.04]) {
      g.add(member(v(x, TABLE_TOP, z), v(x, SHELF.y - SHELF.thickness / 2, z), { size: 0.07, material: "extrusion" }));
    }
  }
  const board = slab({ width: SHELF.maxX - SHELF.minX + 0.1, depth: SHELF.maxZ - SHELF.minZ, height: SHELF.thickness, material: "tableSide" });
  board.position.set((SHELF.minX + SHELF.maxX) / 2, SHELF.y, (SHELF.minZ + SHELF.maxZ) / 2);
  outline(board, { opacity: 0.2 });
  g.add(board);

  const instrument = (at: THREE.Vector3, size: [number, number, number], seed: number, kind: "instrument" | "server" = "instrument") => {
    const panel = material("panel");
    const face = faceMaterial(kind, size[0] / size[1], seed);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), [panel, panel, panel, panel, face, panel]);
    mesh.position.set(at.x, at.y + size[1] / 2, at.z);
    return mesh;
  };

  // One controller per laser: current and temperature for the diode, the
  // piezo for the grating, and the lock electronics.
  const controllers = new THREE.Group();
  tagPart(controllers, "laser-controllers", true);
  LANES.forEach((_, i) => controllers.add(instrument(controllerSlot(i), [0.52, 0.26, 0.72], 40 + i)));
  g.add(controllers);

  // The wavemeter reads every laser's frequency through the pickoff fibres.
  lock.add(instrument(WAVEMETER, [0.6, 0.3, 0.62], 61));
  lock.add(instrument(WAVEMETER.clone().add(v(-0.55, 0, 0)), [0.36, 0.14, 0.5], 62));

  // RF drivers for the modulators belong with them.
  const drivers = new THREE.Group();
  drivers.name = "aom-drivers";
  drivers.add(instrument(AOM_DRIVERS, [0.7, 0.2, 0.6], 63));
  g.add(drivers);

  // A scope for watching the lock signals.
  g.add(instrument(v(-1.55, SHELF_TOP, -1.45), [0.62, 0.36, 0.4], 64));
  return g;
}

const faceCache = new Map<string, THREE.MeshStandardMaterial>();
function faceMaterial(kind: "instrument" | "server", aspect: number, seed: number) {
  const key = `${kind}-${aspect.toFixed(2)}-${seed}`;
  let existing = faceCache.get(key);
  if (!existing) {
    existing = new THREE.MeshStandardMaterial({ map: faceplate(kind, aspect, seed), metalness: 0.35, roughness: 0.55, envMapIntensity: 0.6 });
    existing.userData.shared = true;
    faceCache.set(key, existing);
  }
  return existing;
}

/** The water chiller for the pulsed laser, on the floor under the table. */
function buildChiller(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "chiller";
  const body = slab({ width: 0.75, depth: 0.9, height: 0.95, material: "cabinet" });
  body.position.set(-6.9, FLOOR_Y + 0.475, -1.0);
  outline(body, { opacity: 0.2 });
  const panel = slab({ width: 0.4, depth: 0.02, height: 0.2, material: "screenBezel" });
  panel.position.set(-6.9, FLOOR_Y + 0.78, -0.54);
  g.add(body, panel);
  const raman = LANES.find((lane) => lane.id === "raman")!;
  for (const dz of [-0.1, 0.1]) {
    g.add(
      hose({
        points: [
          v(-6.9 - dz, FLOOR_Y + 0.95, -1.25),
          v(-6.9 - dz, FLOOR_Y + 1.2, -2.15),
          v(-7.7, TABLE_TOP - 0.2, -2.15),
          v(-8.15, TABLE_TOP + 0.2, -1.7),
          v(raman.head.x - 0.03, TABLE_TOP + 0.2, raman.z + dz),
        ],
        radius: 0.028,
        segments: 80,
      }),
    );
  }
  return g;
}

// ------------------------------------------------------------ chamber table

function buildChamberTable(): THREE.Object3D {
  const spec = TABLES.chamber;
  const group = new THREE.Group();
  tagPart(group, "optical-table", true);
  group.add(tableTop(spec));
  const legs = tableLegs(spec);
  tagPart(legs, "vibration-isolation", true);
  group.add(legs);
  return group;
}

// -------------------------------------------------------------- the chamber

/** Bolt heads round every flange, gathered into one instanced mesh. */
class Bolts {
  private matrices: THREE.Matrix4[] = [];
  circle(centre: THREE.Vector3, normal: THREE.Vector3, radius: number, count: number) {
    const q = new THREE.Quaternion().setFromUnitVectors(UP, normal);
    const a = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const b = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    for (let i = 0; i < count; i += 1) {
      const t = (i / count) * Math.PI * 2;
      const p = centre.clone().addScaledVector(a, Math.cos(t) * radius).addScaledVector(b, Math.sin(t) * radius);
      this.matrices.push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)));
    }
  }
  mesh(): THREE.InstancedMesh {
    const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 6), material("steel"), this.matrices.length);
    this.matrices.forEach((matrix, i) => m.setMatrixAt(i, matrix));
    m.instanceMatrix.needsUpdate = true;
    return m;
  }
}

/** A tube with a CF flange at its far end, along `dir` from `from`. */
function nipple(from: THREE.Vector3, dir: THREE.Vector3, length: number, radius: number, flangeRadius: number, bolts: Bolts, flangeAtStart = false): THREE.Group {
  const g = new THREE.Group();
  const tube = rod({ radius, length, material: "stainless" });
  tube.geometry.dispose();
  tube.geometry = new THREE.CylinderGeometry(radius, radius, length, 28);
  tube.quaternion.setFromUnitVectors(UP, dir);
  tube.position.copy(from).addScaledVector(dir, length / 2);
  g.add(tube);
  const ends = flangeAtStart ? [0, length] : [length];
  for (const d of ends) {
    const flange = plate({ radius: flangeRadius, thickness: CHAMBER.flangeThickness, material: "stainless" });
    flange.quaternion.setFromUnitVectors(UP, dir);
    const at = from.clone().addScaledVector(dir, d - (d === 0 ? -CHAMBER.flangeThickness / 2 : CHAMBER.flangeThickness / 2));
    flange.position.copy(at);
    g.add(flange);
    bolts.circle(at.clone().addScaledVector(dir, d === 0 ? -CHAMBER.flangeThickness / 2 : CHAMBER.flangeThickness / 2), dir, flangeRadius * 0.78, 6);
  }
  return g;
}

function viewportGlass(centre: THREE.Vector3, dir: THREE.Vector3, radius: number): THREE.Mesh {
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.012, 32),
    new THREE.MeshStandardMaterial({ color: 0x9fbfe0, metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.62, envMapIntensity: 1.7 }),
  );
  glass.userData.shared = false;
  glass.quaternion.setFromUnitVectors(UP, dir);
  glass.position.copy(centre);
  return glass;
}

function buildChamber(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "vacuum-chamber", true);
  const C = CHAMBER.centre;
  const R = CHAMBER.radius;
  const bolts = new Bolts();

  // The spherical octagon: an eight-sided body, its flat faces square to the
  // ports, closed top and bottom by the large re-entrant viewports.
  const vertexRadius = R / Math.cos(Math.PI / 8);
  const bodyHeight = 2 * (R + CHAMBER.bigFlangeOffset) - 0.12;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(vertexRadius, vertexRadius, bodyHeight, 8), material("stainless"));
  body.rotation.y = Math.PI / 8;
  body.position.copy(C);
  group.add(body);

  for (let k = 0; k < 8; k += 1) {
    const dir = portDirection(k);
    const from = C.clone().addScaledVector(dir, R - 0.02);
    group.add(nipple(from, dir, CHAMBER.portLength + 0.02 + CHAMBER.flangeThickness / 2, CHAMBER.portRadius, CHAMBER.flangeRadius, bolts));
    const face = portTip(k, CHAMBER.flangeThickness / 2 + 0.006);
    if (k === PORTS.microwave || k === PORTS.view || k === PORTS.cooling || k === PORTS.addressing || k === PORTS.photoionization) {
      group.add(viewportGlass(face, dir, CHAMBER.portRadius * 0.85));
      // The viewport's own flange ring holding the glass.
      const ring = new THREE.Mesh(new THREE.TorusGeometry(CHAMBER.portRadius * 0.92, 0.012, 6, 28), material("steel"));
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
      ring.position.copy(face);
      group.add(ring);
    }
  }

  // Re-entrant viewports top and bottom.
  for (const s of [1, -1]) {
    const y = s > 0 ? TOP_FLANGE_Y : BOTTOM_FLANGE_Y;
    const flange = plate({ radius: CHAMBER.bigFlangeRadius, thickness: 0.07, material: "stainless" });
    flange.position.set(C.x, y, C.z);
    group.add(flange);
    bolts.circle(v(C.x, y + s * 0.035, C.z), v(0, s, 0), CHAMBER.bigFlangeRadius * 0.86, 16);
    // The re-entrant well: glass at the bottom of a short tube that reaches
    // in towards the trap, so the objective can sit close to the ions.
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 32, 1, true), material("darkSteel"));
    (well.material as THREE.Material) = (well.material as THREE.Material).clone();
    (well.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    well.position.set(C.x, y - s * 0.1 + s * 0.036, C.z);
    group.add(well);
    group.add(viewportGlass(v(C.x, y - s * 0.16, C.z), UP, 0.16));
  }

  // The stand: three posts from the bottom flange to a base plate.
  const baseY = TABLE_TOP + 0.015;
  const base = plate({ radius: 0.4, thickness: 0.03, material: "anodised" });
  base.position.set(C.x, baseY, C.z);
  group.add(base);
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const px = C.x + Math.cos(a) * 0.24;
    const pz = C.z + Math.sin(a) * 0.24;
    const top = BOTTOM_FLANGE_Y - 0.035;
    group.add(member(v(px, baseY, pz), v(px, top, pz), { size: 0.06, material: "stainless", round: true }));
  }

  group.add(buildPumping(bolts));
  group.add(buildFeedthroughs(bolts));
  group.add(buildCoils());
  group.add(buildShield());
  group.add(bolts.mesh());
  return group;
}

/** The pumping cross on port 0: ion pump below, gauge above, valve outboard. */
function buildPumping(bolts: Bolts): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "pumping";
  const X = PUMP.cross;
  const x = v(1, 0, 0);
  const start = portTip(PORTS.pumps, CHAMBER.flangeThickness / 2);
  g.add(nipple(start, x, X.x - start.x - 0.08, 0.1, CHAMBER.flangeRadius, bolts));
  // The cross itself.
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 28), material("stainless"));
  body.rotation.z = Math.PI / 2;
  body.position.copy(X);
  g.add(body);
  // Down to the ion pump.
  const pumpTop = TABLE_TOP + 0.05 + PUMP.body.height;
  g.add(nipple(X, v(0, -1, 0), X.y - pumpTop, 0.1, CHAMBER.flangeRadius, bolts));
  const pump = new THREE.Group();
  pump.name = "ion-pump-body";
  const shell = slab({ width: PUMP.body.width, depth: PUMP.body.depth * 0.82, height: PUMP.body.height, material: "stainless" });
  shell.position.set(X.x, TABLE_TOP + 0.05 + PUMP.body.height / 2, X.z);
  // Ferrite magnets clamp the pumping cells from both sides.
  for (const s of [-1, 1]) {
    const magnet = slab({ width: PUMP.body.width * 1.08, depth: 0.06, height: PUMP.body.height * 0.9, material: "cabinetDark" });
    magnet.position.set(X.x, shell.position.y, X.z + s * (PUMP.body.depth * 0.41 + 0.03));
    pump.add(magnet);
  }
  const hv = rod({ radius: 0.035, length: 0.12, material: "steel" });
  hv.rotation.z = Math.PI / 2;
  hv.position.set(X.x + PUMP.body.width / 2 + 0.06, shell.position.y - 0.08, X.z);
  const stand = slab({ width: PUMP.body.width + 0.06, depth: PUMP.body.depth, height: 0.05, material: "anodised" });
  stand.position.set(X.x, TABLE_TOP + 0.025, X.z);
  pump.add(shell, hv, stand);
  g.add(pump);
  // Up to the ion gauge.
  g.add(nipple(X, UP, 0.34, 0.07, 0.11, bolts));
  const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.22, 24), material("cabinetDark"));
  gauge.position.set(X.x, X.y + 0.34 + 0.13, X.z);
  const gaugeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.06, 24), material("cabinetDark"));
  gaugeCap.position.set(X.x, X.y + 0.34 + 0.27, X.z);
  g.add(gauge, gaugeCap);
  // Outboard: an all-metal angle valve, closed, used once at pump-down.
  g.add(nipple(X.clone().add(v(0.15, 0, 0)), x, 0.1, 0.08, 0.12, bolts, false));
  const valve = slab({ width: 0.2, depth: 0.2, height: 0.2, material: "stainless" });
  valve.position.set(X.x + 0.38, X.y, X.z);
  const handle = rod({ radius: 0.025, length: 0.22, material: "steel" });
  handle.position.set(X.x + 0.38, X.y + 0.21, X.z);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 8, 20), material("darkSteel"));
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(X.x + 0.38, X.y + 0.32, X.z);
  g.add(valve, handle, wheel);
  return g;
}

/** The RF and DC feedthroughs on the back ports. */
function buildFeedthroughs(bolts: Bolts): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "feedthroughs";
  // DC: a multi-pin feedthrough with a D-sub, and a low-pass filter box.
  const dcDir = portDirection(PORTS.dc);
  const dcFace = portTip(PORTS.dc, CHAMBER.flangeThickness / 2);
  const insulator = plate({ radius: 0.08, thickness: 0.04, material: "ceramic" });
  insulator.quaternion.setFromUnitVectors(UP, dcDir);
  insulator.position.copy(dcFace).addScaledVector(dcDir, 0.02);
  const dsub = slab({ width: 0.16, depth: 0.08, height: 0.06, material: "steel" });
  dsub.position.copy(dcFace).addScaledVector(dcDir, 0.07);
  const filter = slab({ width: 0.3, depth: 0.12, height: 0.18, material: "aluminium" });
  filter.position.copy(DC_FILTER);
  g.add(insulator, dsub, filter);
  void bolts;
  return g;
}

/**
 * Bias coils: a pair on the vertical axis round the big flanges, and smaller
 * ones round the side ports. Each is copper wound on a black bobbin.
 */
function coil(innerRadius: number, outerRadius: number, width: number): THREE.Group {
  const g = new THREE.Group();
  const profile = [
    new THREE.Vector2(innerRadius, -width / 2),
    new THREE.Vector2(outerRadius, -width / 2),
    new THREE.Vector2(outerRadius, width / 2),
    new THREE.Vector2(innerRadius, width / 2),
    new THREE.Vector2(innerRadius, -width / 2),
  ];
  const winding = new THREE.Mesh(new THREE.LatheGeometry(profile, 48), material("copper"));
  g.add(winding);
  for (const s of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.RingGeometry(innerRadius - 0.01, outerRadius + 0.02, 48), material("anodised"));
    (cheek.material as THREE.Material) = (cheek.material as THREE.Material).clone();
    (cheek.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    cheek.rotation.x = -Math.PI / 2;
    cheek.position.y = (s * width) / 2 + s * 0.004;
    g.add(cheek);
  }
  return g;
}

function buildCoils(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "magnetic-coils", true);
  const C = CHAMBER.centre;
  for (const s of [1, -1]) {
    const c = coil(CHAMBER.bigFlangeRadius + 0.03, CHAMBER.bigFlangeRadius + 0.11, 0.07);
    c.position.set(C.x, (s > 0 ? TOP_FLANGE_Y : BOTTOM_FLANGE_Y) - s * 0.075, C.z);
    group.add(c);
  }
  // Bias coils on the four orthogonal ports (0, 2, 4, 6).
  for (const k of [PORTS.view, PORTS.dc, PORTS.microwave, PORTS.pumps]) {
    const dir = portDirection(k);
    const c = coil(CHAMBER.portRadius + 0.02, CHAMBER.portRadius + 0.09, 0.07);
    c.quaternion.setFromUnitVectors(UP, dir);
    c.position.copy(C).addScaledVector(dir, CHAMBER.radius + 0.13);
    group.add(c);
  }
  return group;
}

/**
 * The mu-metal shield. Real ones enclose the whole chamber, which would hide
 * everything this view is for, so it is shown only on request.
 */
function buildShield(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "magnetic-shield", true);
  group.visible = false;
  const C = CHAMBER.centre;
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(1.0, 1.0, 1.45, 48, 1, false),
    new THREE.MeshStandardMaterial({ color: 0x6b7480, metalness: 0.75, roughness: 0.45, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }),
  );
  (shell.material as THREE.Material).userData.shared = false;
  shell.position.set(C.x, C.y + 0.05, C.z);
  group.add(shell);
  for (const dy of [-0.725, 0.725]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.018, 8, 64), material("muMetal"));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(C.x, C.y + 0.05 + dy, C.z);
    group.add(ring);
  }
  return group;
}

// --------------------------------------------------- optics on the chamber table

function buildChamberOptics(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "chamber-optics";
  // The collimators and fibres join the couplers' group: one id is tagged on
  // one object, or the registry keeps only the last and selecting the part
  // lights half of it.
  const fibres = fiberGroup();

  // Fibre collimators for the cooling, repump and loading light.
  for (const lane of LANES) {
    if (lane.port === PORTS.addressing) continue;
    const at = collimatorPoint(lane);
    const dir = portDirection(lane.port).negate();
    const col = tubeOptic(at, dir, 0.032, 0.14, "steel");
    fibres.add(col);
  }

  // The individual-addressing objective on its 45 degree port, fed by the Raman and 729 nm fibres.
  const addr = new THREE.Group();
  tagPart(addr, "addressing-optics", true);
  const adir = portDirection(PORTS.addressing);
  const tip = portTip(PORTS.addressing, 0.04);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.36, 28), material("anodised"));
  barrel.quaternion.setFromUnitVectors(UP, adir.clone().negate());
  barrel.position.copy(tip).addScaledVector(adir, 0.2);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 8, 28), material("gold"));
  ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), adir);
  ring.position.copy(tip).addScaledVector(adir, 0.06);
  const mount = slab({ width: 0.2, depth: 0.26, height: 0.26, material: "anodised" });
  mount.position.copy(tip).addScaledVector(adir, 0.47);
  addr.add(barrel, ring, mount);
  addr.add(post(mount.position.x, mount.position.z, mount.position.y - 0.13, 0.03));
  g.add(addr);

  // Fibres from the laser table couplers, sagging across the gap.
  for (const lane of LANES) {
    fibres.add(cable({ points: fibrePath(lane), radius: 0.008, material: "fibre", segments: 90 }));
  }
  return g;
}

// ----------------------------------------------------------------- imaging

/** Where the PMT's signal cable leaves it. */
function pmtEnd(): THREE.Vector3 {
  const C = CHAMBER.centre;
  return v(C.x + 0.92, IMAGING.cubeY, C.z);
}

function buildImaging(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "imaging-system", false);
  const C = CHAMBER.centre;

  // The objective sits in the top re-entrant viewport, a few centimetres
  // from the ions; a lens tube carries the light up to the breadboard.
  const objective = new THREE.Group();
  tagPart(objective, "imaging-objective", true);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.26, 32), material("anodised"));
  barrel.position.set(C.x, TOP_FLANGE_Y + 0.02, C.z);
  const gold = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.012, 8, 32), material("gold"));
  gold.rotation.x = Math.PI / 2;
  gold.position.set(C.x, TOP_FLANGE_Y + 0.12, C.z);
  objective.add(barrel, gold);
  group.add(objective);

  const tubeBottom = TOP_FLANGE_Y + 0.15;
  const tubeTop = IMAGING.boardY - IMAGING.board.thickness / 2;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, tubeTop - tubeBottom, 20), material("anodised"));
  tube.position.set(C.x, (tubeTop + tubeBottom) / 2, C.z);
  group.add(tube);
  for (let y = tubeBottom + 0.12; y < tubeTop; y += 0.3) {
    const joint = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.03, 20), material("darkSteel"));
    joint.position.set(C.x, y, C.z);
    group.add(joint);
  }

  // The breadboard on four posts, set between the ports so nothing collides.
  const board = breadboard(2.2, IMAGING.board.thickness, 1.0, "aluminium");
  board.position.set(C.x, IMAGING.boardY, C.z);
  outline(board, { opacity: 0.25 });
  group.add(board);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = C.x + sx * 0.97;
      const pz = C.z + sz * 0.4;
      group.add(member(v(px, TABLE_TOP, pz), v(px, IMAGING.boardY - IMAGING.board.thickness / 2, pz), { size: 0.08, material: "stainless", round: true }));
      const clamp = plate({ radius: 0.07, thickness: 0.03, material: "anodised" });
      clamp.position.set(px, TABLE_TOP + 0.015, pz);
      group.add(clamp);
    }
  }

  // A beam splitter over the tube divides the light between the two detectors.
  const cube = slab({ width: 0.16, depth: 0.16, height: 0.16, material: "anodised" });
  cube.position.set(C.x, IMAGING.cubeY, C.z);
  group.add(cube);

  const pmt = new THREE.Group();
  tagPart(pmt, "pmt-array", true);
  const pmtTube = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 16), material("anodised"));
  pmtTube.rotation.z = Math.PI / 2;
  pmtTube.position.set(C.x + 0.19, IMAGING.cubeY, C.z);
  const pmtBody = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.44, 24), material("cabinetDark"));
  pmtBody.rotation.z = Math.PI / 2;
  pmtBody.position.set(C.x + 0.52, IMAGING.cubeY, C.z);
  const pmtBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 24), material("steel"));
  pmtBase.rotation.z = Math.PI / 2;
  pmtBase.position.set(C.x + 0.78, IMAGING.cubeY, C.z);
  pmt.add(pmtTube, pmtBody, pmtBase, cable({ points: polyline(CABLE_RUNS.pmt(pmtEnd())), radius: 0.018, material: "cableJacket", segments: 140 }));
  group.add(pmt);

  const ccd = new THREE.Group();
  tagPart(ccd, "emccd-camera", true);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 20), material("anodised"));
  lens.rotation.z = Math.PI / 2;
  lens.position.set(C.x - 0.21, IMAGING.cubeY, C.z);
  const head = slab({ width: 0.42, depth: 0.38, height: 0.36, material: "cabinetDark" });
  head.position.set(C.x - 0.55, IMAGING.cubeY + 0.08, C.z);
  outline(head, { opacity: 0.2 });
  // Cooling fins: the sensor runs at about minus 80 C.
  for (let i = 0; i < 6; i += 1) {
    const fin = slab({ width: 0.02, depth: 0.32, height: 0.08, material: "aluminium" });
    fin.position.set(C.x - 0.7 + i * 0.05, IMAGING.cubeY + 0.3, C.z);
    ccd.add(fin);
  }
  const camBack = v(C.x - 0.76, IMAGING.cubeY + 0.08, C.z);
  const deskTop = DESK.centre.y + DESK.height;
  ccd.add(
    lens,
    head,
    cable({
      points: polyline([
        camBack,
        camBack.clone().add(v(-0.15, 0.1, 0)),
        v(camBack.x - 0.2, TRAY_Y - 0.4, SPUR_END_Z + 0.25),
        v(SPUR_CHAMBER_X - 0.12, TRAY_Y - 0.06, SPUR_END_Z + 0.25),
        v(SPUR_CHAMBER_X - 0.12, TRAY_Y - 0.06, TRAY_Z + 0.16),
        v(TRAY_MAX_X - 0.16, TRAY_Y - 0.06, TRAY_Z + 0.16),
        v(TRAY_MAX_X - 0.16, FLOOR_Y + 0.05, TRAY_Z + 0.16),
        v(TRAY_MAX_X - 0.16, FLOOR_Y + 0.05, DESK.centre.z - 0.35),
        v(DESK.centre.x + 0.55, FLOOR_Y + 0.05, DESK.centre.z - 0.35),
        v(DESK.centre.x + 0.62, deskTop - 0.9, DESK.centre.z - 0.2),
      ]),
      radius: 0.016,
      material: "cable",
      segments: 160,
    }),
  );
  group.add(ccd);
  return group;
}

// ------------------------------------------------- RF, microwave and cables

function buildResonator(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "helical-resonator", true);
  const dir = portDirection(PORTS.rf);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
  const mid = RESONATOR.base.clone().addScaledVector(dir, RESONATOR.length / 2);

  // A copper can with a helix inside: a quarter-wave resonator that steps the
  // RF up to a few hundred volts at the trap. Drawn translucent so the helix shows.
  const can = new THREE.Mesh(
    new THREE.CylinderGeometry(RESONATOR.radius, RESONATOR.radius, RESONATOR.length, 36, 1, true),
    material("copper").clone(),
  );
  const canMat = can.material as THREE.MeshStandardMaterial;
  canMat.transparent = true;
  canMat.opacity = 0.42;
  canMat.depthWrite = false;
  canMat.side = THREE.DoubleSide;
  can.quaternion.copy(q);
  can.position.copy(mid);
  g.add(can);
  for (const d of [0, RESONATOR.length]) {
    const cap = plate({ radius: RESONATOR.radius + 0.015, thickness: 0.03, material: "copper" });
    cap.quaternion.copy(q);
    cap.position.copy(RESONATOR.base).addScaledVector(dir, d);
    g.add(cap);
  }
  const side = new THREE.Vector3().crossVectors(dir, UP).normalize();
  const helix = Array.from({ length: 80 }, (_, i) => {
    const t = i / 79;
    const a = t * Math.PI * 14;
    return RESONATOR.base
      .clone()
      .addScaledVector(dir, 0.06 + t * (RESONATOR.length - 0.12))
      .addScaledVector(side, Math.cos(a) * RESONATOR.radius * 0.55)
      .add(v(0, Math.sin(a) * RESONATOR.radius * 0.55, 0));
  });
  g.add(cable({ points: helix, radius: 0.01, material: "copper", segments: 240 }));
  // The input connector, and a post under the far end.
  const conn = rod({ radius: 0.03, length: 0.08, material: "steel" });
  conn.quaternion.copy(q);
  conn.position.copy(RESONATOR_INPUT).addScaledVector(dir, -0.03);
  g.add(conn);
  const far = RESONATOR.base.clone().addScaledVector(dir, RESONATOR.length * 0.75);
  g.add(post(far.x, far.z, far.y - RESONATOR.radius, 0.03));
  return g;
}

/** Where the horn sits: on the axial port's axis, looking in. */
function hornPoint() {
  return portTip(PORTS.microwave, 0.62);
}

function buildMicrowaveHorn(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "microwave-horn", true);
  const dir = portDirection(PORTS.microwave);
  const inward = dir.clone().negate();
  const at = hornPoint();
  const flare = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.05, 0.3, 4, 1, true), material("aluminium").clone());
  (flare.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  flare.quaternion.setFromUnitVectors(UP, dir);
  flare.rotateY(Math.PI / 4);
  flare.position.copy(at).addScaledVector(inward, 0.1);
  const guide = slab({ width: 0.1, depth: 0.1, height: 0.22, material: "aluminium" });
  guide.quaternion.setFromUnitVectors(UP, dir);
  guide.position.copy(at).addScaledVector(dir, 0.15);
  const adapter = rod({ radius: 0.025, length: 0.06, material: "gold" });
  adapter.position.copy(at).addScaledVector(dir, 0.28);
  adapter.quaternion.setFromUnitVectors(UP, dir);
  g.add(flare, guide, adapter);
  g.add(post(at.x + dir.x * 0.15, at.z + dir.z * 0.15, at.y - 0.06, 0.03));
  // Its coax runs back along the table to the tray, and up to the microwave source.
  const from = at.clone().addScaledVector(dir, 0.31);
  g.add(
    cable({
      points: polyline([
        from,
        from.clone().add(v(0.06, -0.2, 0.05)),
        v(from.x + 0.1, TABLE_TOP + 0.03, from.z + 0.1),
        // Behind the chamber and its pump, not under them.
        v(from.x + 0.1, TABLE_TOP + 0.03, SPUR_END_Z + 0.05),
        v(SPUR_CHAMBER_X + 0.3, TABLE_TOP + 0.03, SPUR_END_Z + 0.05),
        v(SPUR_CHAMBER_X + 0.12, TABLE_TOP + 0.4, SPUR_END_Z + 0.05),
        v(SPUR_CHAMBER_X + 0.12, TRAY_Y - 0.06, SPUR_END_Z + 0.05),
        v(SPUR_CHAMBER_X + 0.12, TRAY_Y - 0.06, TRAY_Z - 0.12),
        v(4.55 - 0.2, TRAY_Y - 0.06, TRAY_Z - 0.12),
        v(4.55 - 0.2, 2.0 + 0.02, TRAY_Z - 0.12),
      ]),
      radius: 0.016,
      material: "cableJacket",
      segments: 160,
    }),
  );
  return g;
}

/** The ion pump's HV cable and the gauge cable, up to the tray and back to the racks. */
function buildChamberCables(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "chamber-cables";
  const X = PUMP.cross;
  const hvFrom = v(X.x + PUMP.body.width / 2 + 0.12, TABLE_TOP + 0.05 + PUMP.body.height / 2 - 0.08, X.z);
  g.add(
    cable({
      points: polyline([
        hvFrom,
        hvFrom.clone().add(v(0.15, -0.1, 0)),
        v(SPUR_CHAMBER_X - 0.2, TABLE_TOP + 0.03, X.z - 0.2),
        v(SPUR_CHAMBER_X - 0.2, TABLE_TOP + 0.03, SPUR_END_Z + 0.15),
        v(SPUR_CHAMBER_X - 0.2, TRAY_Y - 0.06, SPUR_END_Z + 0.15),
        v(SPUR_CHAMBER_X - 0.2, TRAY_Y - 0.06, TRAY_Z + 0.1),
        v(1.15 + 0.2, TRAY_Y - 0.06, TRAY_Z + 0.1),
        v(1.15 + 0.2, 2.0 + 0.02, TRAY_Z + 0.1),
      ]),
      radius: 0.02,
      material: "cable",
      segments: 160,
    }),
  );
  const gaugeTop = v(X.x, X.y + 0.34 + 0.3, X.z);
  g.add(
    cable({
      points: [gaugeTop, gaugeTop.clone().add(v(0.05, 0.25, -0.1)), v(SPUR_CHAMBER_X - 0.1, TRAY_Y - 0.4, SPUR_END_Z + 0.35), v(SPUR_CHAMBER_X - 0.1, TRAY_Y - 0.08, SPUR_END_Z + 0.4)],
      radius: 0.014,
      material: "cable",
    }),
  );
  return g;
}

// -------------------------------------------------------------------- beams

function buildBeams(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "beams";
  const C = CHAMBER.centre;
  const add = (id: string, laser: LaserId, points: THREE.Vector3[], opts: { radius?: number; level?: number } = {}) =>
    g.add(makeBeam({ id, laser, points, radius: opts.radius ?? 0.014, level: opts.level }));

  for (const lane of LANES) {
    const z = lane.z;
    const laser = lane.beam as LaserId;
    const level = lane.id === "qubit729" ? 0.3 : undefined;
    // Head, through its optics, round the mirror pair, into the coupler.
    add(`${lane.id}-table`, laser, [v(headEnd(lane) + 0.03, BEAM_Y, z), v(LANE_X.mirrorA, BEAM_Y, z), v(LANE_X.mirrorA, BEAM_Y, z + LANE_X.walk), couplerPoint(lane).add(v(-0.07, 0, 0))], { level });
    // Out of the fibre and into the chamber.
    if (lane.port === PORTS.addressing) {
      add(`${lane.id}-chamber`, laser, [portTip(PORTS.addressing, 0.02).add(v(0, lane.stack * 0.3, 0)), C.clone()], { level, radius: 0.012 });
    } else {
      add(`${lane.id}-chamber`, laser, [collimatorPoint(lane).addScaledVector(portDirection(lane.port), -0.07), C.clone()], { level });
    }
  }
  // The microwave field from the horn into its viewport.
  add("microwave", "microwave", [hornPoint().addScaledVector(portDirection(PORTS.microwave), -0.2), portTip(PORTS.microwave, 0.02)], { radius: 0.07 });
  // Trap RF: along the resonator into the feedthrough.
  add("rf-trap", "rf-trap", [RESONATOR_INPUT.clone(), portTip(PORTS.rf, 0.02)], { radius: 0.05 });
  // Fluorescence up the imaging column to the beam splitter and the detectors.
  add("fluor", "cool-369", [C.clone(), v(C.x, IMAGING.cubeY, C.z)], { radius: 0.022, level: 0.55 });
  add("fluor-pmt", "cool-369", [v(C.x, IMAGING.cubeY, C.z), v(C.x + 0.3, IMAGING.cubeY, C.z)], { radius: 0.016, level: 0.4 });
  add("fluor-ccd", "cool-369", [v(C.x, IMAGING.cubeY, C.z), v(C.x - 0.34, IMAGING.cubeY, C.z)], { radius: 0.016, level: 0.4 });
  return g;
}
