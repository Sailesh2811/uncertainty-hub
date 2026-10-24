import * as THREE from "three";
import { tagPart } from "@lab-na/engine/PartRegistry";
import { material } from "../materials";
import { cable, hose, member, outline, plate, rod, slab } from "../primitives";
import { faceplate, laserLabel } from "../textures";
import { makeBeam } from "../beams";
import { COIL_CAGE } from "../specs/inner.spec";
import { laser as laserInfo, type LaserId } from "@lab-na/data/lasers";
import { buildElectronics, polyline } from "./electronics";
import {
  AOM_DRIVERS,
  BEAM_Y,
  BIAS,
  BOARD_TOP,
  CABLE_RUNS,
  CAVITY,
  CELL,
  CELL_END_X,
  CELL_FLANGE_X,
  COIL_TERMINAL,
  DICHROIC,
  EMCCD,
  FLOOR_Y,
  HORN,
  IMAGING,
  LANES,
  LANE_X,
  MOT_COILS,
  OBJECTIVE,
  OBJECTIVE_TOP,
  OPTIC_Y,
  PUMP,
  PUMP_TOP,
  RACK_X,
  RACK_INDEX,
  SCMOS,
  SHELF,
  SHELF_TOP,
  SPLITTER,
  SPLITTER_BOX,
  SPUR_CHAMBER_X,
  SPUR_END_Z,
  TABLES,
  TABLE_THICKNESS,
  TABLE_TOP,
  TOP_MIRROR_Y,
  TRAY_Y,
  TRAY_Z,
  TWEEZER,
  TWEEZER_Z,
  WAVEMETER,
  boardPosts,
  controllerSlot,
  couplerPoint,
  fibrePath,
  motCollimator,
  motDirections,
  rydbergLauncher,
  tableBounds,
  tweezerPath,
  type Lane,
  type TableSpec,
} from "../specs/lab.spec";

/**
 * The lab at table-and-rack scale.
 *
 * Two optical tables on air legs. The laser table carries one lane of optics
 * per laser, each ending in a fibre coupler, with a shelf of controllers over
 * it. The experiment table carries the glass cell on its pumping cross, the
 * coil cage round the cell, the MOT and Rydberg optics, the tweezer path
 * (SLM, crossed deflectors, periscope) and a raised breadboard with the
 * objective's dichroic and the two cameras. Racks, the cable tray and the desk
 * are in `electronics.ts`. Every position comes from `lab.spec.ts`, so each
 * fibre, cable and beam starts and ends on hardware.
 *
 * Beams are drawn untagged on purpose: a beam tagged with its laser's id
 * replaced the laser head in the part registry, so selecting the laser
 * selected a line of light. For the same reason each component id is tagged
 * on exactly one object; parts that live on both tables (the fibres and
 * their couplers) share one group.
 */
export function buildLab(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "atom-computer", false);
  const shared = sharedGroups();
  root.add(buildLaserTable(shared));
  root.add(buildChamberTable());
  root.add(buildCell());
  root.add(buildMotOptics(shared));
  root.add(buildTweezerPath(shared));
  root.add(buildImaging());
  root.add(buildMicrowaveHorn());
  root.add(buildElectronics());
  root.add(buildCellCables());
  root.add(shared.fibres, shared.optics, shared.aom, shared.aod);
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

type Shared = {
  fibres: THREE.Group;
  optics: THREE.Group;
  aom: THREE.Group;
  aod: THREE.Group;
};

/** Components with hardware on both tables, built into one group each. */
function sharedGroups(): Shared {
  const fibres = new THREE.Group();
  tagPart(fibres, "fiber-coupling", true);
  const optics = new THREE.Group();
  tagPart(optics, "beam-optics", true);
  const aom = new THREE.Group();
  tagPart(aom, "aom-bank", true);
  const aod = new THREE.Group();
  tagPart(aod, "aod-unit", true);
  return { fibres, optics, aom, aod };
}

// ------------------------------------------------------------------ tables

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
      const chamber = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, height * 0.16, 24), material("rubber"));
      chamber.position.set(x, FLOOR_Y + height * 0.86, z);
      const disc = plate({ radius: 0.16, thickness: height * 0.06, material: "steel" });
      disc.position.set(x, bottom - height * 0.03, z);
      const foot = plate({ radius: 0.26, thickness: 0.04, material: "darkSteel" });
      foot.position.set(x, FLOOR_Y + 0.02, z);
      g.add(body, chamber, disc, foot);
    }
  }
  const tieY = FLOOR_Y + 0.35;
  for (const z of zs) g.add(member(v(xs[0]!, tieY, z), v(xs[1]!, tieY, z), { size: 0.09, material: "cabinetDark" }));
  for (const x of xs) g.add(member(v(x, tieY, zs[0]!), v(x, tieY, zs[1]!), { size: 0.09, material: "cabinetDark" }));
  return g;
}

/** Black hardboard beam walls round a table's edge, with a gap where fibres leave. */
function beamWalls(spec: TableSpec, gap?: { from: number; to: number }): THREE.Group {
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

/** A post hanging from the underside of the imaging breadboard down to `bottomY`. */
function hangingPost(x: number, z: number, bottomY: number, radius = 0.02): THREE.Group {
  const g = new THREE.Group();
  const top = IMAGING.boardY - IMAGING.thickness / 2;
  g.add(member(v(x, top, z), v(x, bottomY, z), { size: radius * 2, material: "stainless", round: true }));
  const clamp = plate({ radius: radius * 2.2, thickness: 0.02, material: "anodised" });
  clamp.position.set(x, top - 0.01, z);
  g.add(clamp);
  return g;
}

/** A kinematic mirror mount at `at`, its face turned by `yaw` about y. */
function mirrorHead(at: THREE.Vector3, yaw: number, pitch = 0): THREE.Group {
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
  mount.position.copy(at);
  mount.rotation.set(pitch, yaw, 0, "YXZ");
  return mount;
}

function mirrorMount(x: number, z: number, yaw: number, y = BEAM_Y): THREE.Group {
  const g = post(x, z, y - 0.055);
  g.add(mirrorHead(v(x, y, z), yaw));
  return g;
}

/** A small box optic on the beam line (AOM, AOD), on a post. */
function boxOptic(x: number, z: number, size: [number, number, number]): THREE.Group {
  const g = post(x, z, BEAM_Y - size[1] / 2);
  const body = slab({ width: size[0], depth: size[2], height: size[1], material: "anodised" });
  body.position.set(x, BEAM_Y, z);
  const sma = rod({ radius: 0.014, length: 0.05, material: "gold" });
  sma.position.set(x, BEAM_Y + size[1] / 2 + 0.025, z);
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
function tubeOptic(at: THREE.Vector3, dir: THREE.Vector3, radius: number, length: number, mat: "anodised" | "aluminium" | "steel" = "anodised", mount = true): THREE.Group {
  const g = mount ? post(at.x, at.z, at.y - radius) : new THREE.Group();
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

/** A lens in a ring mount on a post, its axis along `dir`. */
function lens(at: THREE.Vector3, dir: THREE.Vector3, radius = 0.06): THREE.Group {
  const g = post(at.x, at.z, at.y - radius - 0.01);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.85, radius * 0.85, 0.014, 24), material("glass"));
  glass.quaternion.setFromUnitVectors(UP, dir);
  glass.position.copy(at);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.9, 0.012, 8, 24), material("anodised"));
  ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  ring.position.copy(at);
  g.add(glass, ring);
  return g;
}

// ------------------------------------------------------------- laser table

function buildLaserTable(shared: Shared): THREE.Object3D {
  const spec = TABLES.laser;
  const group = new THREE.Group();
  tagPart(group, "laser-table", false);
  group.add(tableTop(spec));
  group.add(tableLegs(spec));
  group.add(beamWalls(spec, { from: -1.45, to: 1.4 }));
  for (const lane of LANES) group.add(buildLaserHead(lane));
  const wavemeter = new THREE.Group();
  tagPart(wavemeter, "wavemeter", true);
  const cavity = new THREE.Group();
  tagPart(cavity, "ule-cavity", true);
  group.add(buildLaneOptics(shared, wavemeter, cavity));
  group.add(buildCavity(cavity));
  group.add(buildShelf(wavemeter));
  group.add(wavemeter, cavity);
  group.add(buildChiller());
  return group;
}

function headEnd(lane: Lane) {
  return lane.head.x + lane.head.length;
}

const labelMaterials = new Map<string, THREE.MeshStandardMaterial>();
function labelMaterial(text: string, colour: string) {
  const key = `${text}-${colour}`;
  let existing = labelMaterials.get(key);
  if (!existing) {
    existing = new THREE.MeshStandardMaterial({ map: laserLabel(text, colour), metalness: 0.1, roughness: 0.5 });
    existing.userData.shared = true;
    labelMaterials.set(key, existing);
  }
  return existing;
}

function buildLaserHead(lane: Lane): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, lane.laser, true);
  const { x, length, width, height } = lane.head;
  const colour = laserInfo(lane.beam as LaserId).color;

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

  if (lane.id === "tweezer") {
    // A high-power continuous laser (a fibre amplifier or Ti:sapphire): one
    // long sealed head with cooling fins, water-cooled from the chiller.
    box(x, length, height, width, true);
    for (let i = 0; i < 9; i += 1) {
      const fin = slab({ width: 0.03, depth: width * 0.8, height: 0.06, material: "aluminium" });
      fin.position.set(x + 0.3 + i * 0.16, TABLE_TOP + 0.03 + height + 0.03, lane.z);
      g.add(fin);
    }
  } else if (lane.id === "rydbergUpper") {
    // 960 nm diode, tapered amplifier, then a doubling cavity: 480 nm out.
    box(x, 0.45, height - 0.04, width - 0.08, true);
    box(x + 0.48, 0.4, height - 0.04, width - 0.04, false);
    box(x + 0.92, length - 0.92, height + 0.06, width, false);
  } else if (lane.id === "cooling") {
    // A diode laser followed by its tapered amplifier.
    box(x, 0.55, height, width - 0.06, true);
    box(x + 0.59, length - 0.59, height - 0.04, width, false);
  } else {
    box(x, length, height, width, true);
  }

  const aperture = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 16), material("darkSteel"));
  aperture.rotation.z = Math.PI / 2;
  aperture.position.set(headEnd(lane) + 0.015, BEAM_Y, lane.z);
  g.add(aperture);

  // Control cable up to this laser's controller on the shelf.
  const slot = controllerSlot(LANES.indexOf(lane));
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
function buildLaneOptics(shared: Shared, wavemeter: THREE.Group, cavity: THREE.Group): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "lane-optics";
  const eom = new THREE.Group();
  tagPart(eom, "eom-unit", true);
  const xDir = v(1, 0, 0);

  for (const lane of LANES) {
    const z = lane.z;
    g.add(tubeOptic(v(headEnd(lane) + 0.28, BEAM_Y, z), xDir, 0.05, 0.2, "aluminium"));

    // Pickoff: a thin glass plate sends a little light into a fibre for the
    // wavemeter on the shelf.
    const pick = post(LANE_X.pickoff, z, BEAM_Y - 0.04);
    const glassPlate = slab({ width: 0.008, depth: 0.07, height: 0.07, material: "glass" });
    glassPlate.position.set(LANE_X.pickoff, BEAM_Y, z);
    glassPlate.rotation.y = Math.PI / 4;
    pick.add(glassPlate);
    g.add(pick);
    wavemeter.add(tubeOptic(v(LANE_X.pickoff, BEAM_Y, z + 0.16), v(0, 0, 1), 0.025, 0.1, "steel"));
    wavemeter.add(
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
    if (lane.cavity) {
      // The Rydberg lasers are locked to the ultrastable cavity: a second
      // pickoff fibre runs forward to it.
      cavity.add(
        cable({
          points: [
            v(LANE_X.pickoff + 0.08, BEAM_Y, z + 0.21),
            v(LANE_X.pickoff + 0.35, TABLE_TOP + 0.02, z + 0.5),
            v(CAVITY.centre.x - 0.9, TABLE_TOP + 0.02, CAVITY.centre.z - 0.05 + LANES.indexOf(lane) * 0.04),
            v(CAVITY.centre.x - CAVITY.length / 2 - 0.05, CAVITY.centre.y, CAVITY.centre.z),
          ],
          radius: 0.006,
          material: "fibre",
          segments: 60,
        }),
      );
    }

    if (lane.aom !== undefined) {
      shared.aom.add(boxOptic(lane.aom, z, [0.24, 0.15, 0.2]));
      shared.aom.add(rfLead(v(lane.aom, BEAM_Y + 0.13, z), AOM_DRIVERS, LANES.indexOf(lane)));
    }
    if (lane.eom !== undefined) {
      eom.add(tubeOptic(v(lane.eom, BEAM_Y, z), xDir, 0.07, 0.3, "aluminium"));
      const conn = rod({ radius: 0.014, length: 0.06, material: "gold" });
      conn.position.set(lane.eom, BEAM_Y + 0.1, z);
      eom.add(conn);
    }

    // Two mirrors walk the beam sideways onto the coupler.
    shared.optics.add(mirrorMount(LANE_X.mirrorA, z, -Math.PI / 4));
    shared.optics.add(mirrorMount(LANE_X.mirrorA, z + LANE_X.walk, -Math.PI / 4));

    const at = couplerPoint(lane);
    const coupler = tubeOptic(at, xDir, 0.04, 0.14, "steel");
    const knob = slab({ width: 0.04, depth: 0.12, height: 0.12, material: "anodised" });
    knob.position.set(at.x - 0.09, at.y, at.z);
    coupler.add(knob);
    shared.fibres.add(coupler);
  }
  g.add(eom);
  return g;
}

/** The ultrastable reference cavity: a glass spacer in its own small vacuum can. */
function buildCavity(cavity: THREE.Group): THREE.Object3D {
  const { centre, length } = CAVITY;
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, length, 28), material("stainless"));
  can.rotation.z = Math.PI / 2;
  can.position.copy(centre);
  const caps = [-1, 1].map((s) => {
    const cap = plate({ radius: 0.19, thickness: 0.04, material: "steel" });
    cap.rotation.z = Math.PI / 2;
    cap.position.set(centre.x + (s * length) / 2, centre.y, centre.z);
    return cap;
  });
  const pump = slab({ width: 0.2, depth: 0.16, height: 0.14, material: "cabinetDark" });
  pump.position.set(centre.x, centre.y + 0.22, centre.z);
  const vblocks = [-0.25, 0.25].map((dx) => {
    const b = slab({ width: 0.08, depth: 0.3, height: 0.09, material: "anodised" });
    b.position.set(centre.x + dx, TABLE_TOP + 0.045, centre.z);
    return b;
  });
  // The lock electronics beside it: a Pound-Drever-Hall box and a photodiode.
  const lock = slab({ width: 0.42, depth: 0.28, height: 0.18, material: "cabinetDark" });
  lock.position.set(centre.x + 0.75, TABLE_TOP + 0.09, centre.z);
  outline(lock, { opacity: 0.2 });
  cavity.add(can, ...caps, pump, ...vblocks, lock);
  return new THREE.Group();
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

function instrument(at: THREE.Vector3, size: [number, number, number], seed: number) {
  const panel = material("panel");
  const face = faceMaterial("instrument", size[0] / size[1], seed);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), [panel, panel, panel, panel, face, panel]);
  mesh.position.set(at.x, at.y + size[1] / 2, at.z);
  return mesh;
}

/** The equipment shelf over the back of the laser table and what stands on it. */
function buildShelf(wavemeter: THREE.Group): THREE.Object3D {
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

  const controllers = new THREE.Group();
  tagPart(controllers, "laser-controllers", true);
  LANES.forEach((_, i) => controllers.add(instrument(controllerSlot(i), [0.52, 0.26, 0.72], 40 + i)));
  g.add(controllers);

  wavemeter.add(instrument(WAVEMETER, [0.6, 0.3, 0.62], 61));
  wavemeter.add(instrument(WAVEMETER.clone().add(v(-0.55, 0, 0)), [0.36, 0.14, 0.5], 62));

  const drivers = new THREE.Group();
  drivers.name = "aom-drivers";
  drivers.add(instrument(AOM_DRIVERS, [0.7, 0.2, 0.6], 63));
  g.add(drivers);
  g.add(instrument(v(-1.55, SHELF_TOP, -1.45), [0.62, 0.36, 0.4], 64));
  return g;
}

/** The water chiller for the tweezer laser, on the floor under the table. */
function buildChiller(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "chiller";
  const body = slab({ width: 0.75, depth: 0.9, height: 0.95, material: "cabinet" });
  body.position.set(-6.9, FLOOR_Y + 0.475, -1.0);
  outline(body, { opacity: 0.2 });
  const panel = slab({ width: 0.4, depth: 0.02, height: 0.2, material: "screenBezel" });
  panel.position.set(-6.9, FLOOR_Y + 0.78, -0.54);
  g.add(body, panel);
  const tweezer = LANES.find((lane) => lane.id === "tweezer")!;
  for (const dz of [-0.1, 0.1]) {
    g.add(
      hose({
        points: [
          v(-6.9 - dz, FLOOR_Y + 0.95, -1.25),
          v(-6.9 - dz, FLOOR_Y + 1.2, -2.15),
          v(-7.7, TABLE_TOP - 0.2, -2.15),
          v(-8.15, TABLE_TOP + 0.2, -1.7),
          v(tweezer.head.x - 0.03, TABLE_TOP + 0.2, tweezer.z + dz),
        ],
        radius: 0.028,
        segments: 80,
      }),
    );
  }
  return g;
}

// ------------------------------------------------------- experiment table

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

// ------------------------------------------------------------- the cell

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
    const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.026, 6), material("steel"), this.matrices.length);
    this.matrices.forEach((matrix, i) => m.setMatrixAt(i, matrix));
    m.instanceMatrix.needsUpdate = true;
    return m;
  }
}

/** A tube with a CF flange at its far end (and optionally its near end), along `dir` from `from`. */
function nipple(from: THREE.Vector3, dir: THREE.Vector3, length: number, radius: number, flangeRadius: number, bolts: Bolts, flangeAtStart = false): THREE.Group {
  const g = new THREE.Group();
  const thickness = 0.045;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 28), material("stainless"));
  tube.quaternion.setFromUnitVectors(UP, dir);
  tube.position.copy(from).addScaledVector(dir, length / 2);
  g.add(tube);
  const ends = flangeAtStart ? [0, length] : [length];
  for (const d of ends) {
    const flange = plate({ radius: flangeRadius, thickness, material: "stainless" });
    flange.quaternion.setFromUnitVectors(UP, dir);
    const inward = d === 0 ? thickness / 2 : -thickness / 2;
    const at = from.clone().addScaledVector(dir, d + inward);
    flange.position.copy(at);
    g.add(flange);
    bolts.circle(at.clone().addScaledVector(dir, d === 0 ? -thickness / 2 : thickness / 2), dir, flangeRadius * 0.78, 6);
  }
  return g;
}

function glassMaterial(opacity: number, colour = 0xc6dfee): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: colour, metalness: 0.05, roughness: 0.04, transparent: true, opacity, depthWrite: false, envMapIntensity: 1.8 });
  m.userData.shared = false;
  return m;
}

function buildCell(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "glass-cell", true);
  const C = CELL.centre;
  const bolts = new Bolts();

  // The cuvette: fused silica, polished on all faces, its edges catching the
  // light. The inner surface is drawn too, so the wall thickness reads.
  const outer = new THREE.Mesh(new THREE.BoxGeometry(CELL.length, CELL.width, CELL.width), glassMaterial(0.22));
  outer.position.copy(C);
  outline(outer, { colour: 0x5a7f96, opacity: 0.75 });
  const inner = new THREE.Mesh(
    new THREE.BoxGeometry(CELL.length - CELL.wall * 2, CELL.width - CELL.wall * 2, CELL.width - CELL.wall * 2),
    glassMaterial(0.08),
  );
  inner.position.copy(C);
  outline(inner, { colour: 0x6f93a8, opacity: 0.35 });
  group.add(outer, inner);

  // The closed end narrows into the tube the cell was blown onto, then the
  // graded seal: glass, through intermediate glasses, to a Kovar sleeve.
  const along = v(1, 0, 0);
  const taper = new THREE.Mesh(new THREE.CylinderGeometry(CELL.neckRadius, CELL.width * 0.42, 0.08, 28), glassMaterial(0.32));
  taper.quaternion.setFromUnitVectors(UP, along);
  taper.position.set(CELL_END_X + 0.04, C.y, C.z);
  group.add(taper);
  const stages: [number, number, THREE.Material][] = [
    [0.08, 0.1, glassMaterial(0.35)],
    [0.18, 0.06, glassMaterial(0.55, 0xd8c79a)],
    [0.24, 0.06, glassMaterial(0.75, 0x9c8a6a)],
  ];
  for (const [from, len, mat] of stages) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(CELL.neckRadius, CELL.neckRadius, len, 28), mat);
    s.quaternion.setFromUnitVectors(UP, along);
    s.position.set(CELL_END_X + from + len / 2, C.y, C.z);
    group.add(s);
  }
  const kovar = new THREE.Mesh(new THREE.CylinderGeometry(CELL.neckRadius * 1.08, CELL.neckRadius * 1.08, CELL.neckLength - 0.3 + 0.06, 28), material("steel"));
  kovar.quaternion.setFromUnitVectors(UP, along);
  kovar.position.set(CELL_END_X + CELL.neckLength - 0.03, C.y, C.z);
  group.add(kovar);
  const flange = plate({ radius: CELL.flangeRadius, thickness: CELL.flangeThickness, material: "stainless" });
  flange.quaternion.setFromUnitVectors(UP, along);
  flange.position.set(CELL_FLANGE_X - CELL.flangeThickness / 2, C.y, C.z);
  group.add(flange);
  bolts.circle(v(CELL_FLANGE_X - CELL.flangeThickness, C.y, C.z), along.clone().negate(), CELL.flangeRadius * 0.78, 6);

  group.add(buildPumping(bolts));
  group.add(buildCoils());
  group.add(buildShield());
  group.add(buildObjective());
  group.add(bolts.mesh());
  return group;
}

/**
 * The pumping cross the cell hangs from: an ion pump below it, a getter on
 * the far arm, an ion gauge on top, the dispenser's current feedthrough on
 * the front arm and an angle valve on the back arm.
 */
function buildPumping(bolts: Bolts): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "pumping";
  const X = PUMP.cross;
  const r = PUMP.crossRadius;
  const along = v(1, 0, 0);
  g.add(nipple(v(CELL_FLANGE_X, X.y, X.z), along, X.x - CELL_FLANGE_X - r, 0.06, CELL.flangeRadius, bolts, true));
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 2.6, 28), material("stainless"));
  body.rotation.z = Math.PI / 2;
  body.position.copy(X);
  const bodyY = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 2.6, 28), material("stainless"));
  bodyY.position.copy(X);
  const bodyZ = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 2.6, 28), material("stainless"));
  bodyZ.rotation.x = Math.PI / 2;
  bodyZ.position.copy(X);
  g.add(body, bodyY, bodyZ);

  // Down to the ion pump.
  g.add(nipple(X.clone().add(v(0, -r, 0)), v(0, -1, 0), X.y - r - PUMP_TOP, 0.06, 0.12, bolts));
  const shell = slab({ width: PUMP.body.width, depth: PUMP.body.depth * 0.82, height: PUMP.body.height, material: "stainless" });
  shell.position.set(X.x, TABLE_TOP + 0.05 + PUMP.body.height / 2, X.z);
  for (const s of [-1, 1]) {
    const magnet = slab({ width: PUMP.body.width * 1.08, depth: 0.06, height: PUMP.body.height * 0.9, material: "cabinetDark" });
    magnet.position.set(X.x, shell.position.y, X.z + s * (PUMP.body.depth * 0.41 + 0.03));
    g.add(magnet);
  }
  const hv = rod({ radius: 0.035, length: 0.12, material: "steel" });
  hv.rotation.z = Math.PI / 2;
  hv.position.set(X.x + PUMP.body.width / 2 + 0.06, shell.position.y - 0.08, X.z);
  const stand = slab({ width: PUMP.body.width + 0.06, depth: PUMP.body.depth, height: 0.05, material: "anodised" });
  stand.position.set(X.x, TABLE_TOP + 0.025, X.z);
  g.add(shell, hv, stand);

  // Up to a nude ion gauge in a glass envelope.
  g.add(nipple(X.clone().add(v(0, r, 0)), UP, 0.14, 0.045, 0.09, bolts));
  const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 24), glassMaterial(0.4, 0xdfe8ee));
  gauge.position.set(X.x, X.y + r + 0.14 + 0.1, X.z);
  const gaugeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 24), material("cabinetDark"));
  gaugeCap.position.set(X.x, X.y + r + 0.14 + 0.225, X.z);
  const filament = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 6, 20), material("gold"));
  filament.rotation.x = Math.PI / 2;
  filament.position.set(X.x, X.y + r + 0.24, X.z);
  g.add(gauge, gaugeCap, filament);

  // Outboard: the getter cartridge and its current connector.
  g.add(nipple(X.clone().add(v(r, 0, 0)), along, 0.12, 0.05, 0.1, bolts));
  const getter = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 16), material("darkSteel"));
  getter.rotation.z = Math.PI / 2;
  getter.position.set(X.x + r + 0.12 + 0.07, X.y, X.z);
  g.add(getter);

  // Front arm: the dispenser feedthrough, ceramic with pins.
  g.add(nipple(X.clone().add(v(0, 0, r)), v(0, 0, 1), 0.1, 0.045, 0.09, bolts));
  const ceramic = plate({ radius: 0.06, thickness: 0.035, material: "ceramic" });
  ceramic.rotation.x = Math.PI / 2;
  ceramic.position.set(X.x, X.y, X.z + r + 0.1 + 0.018);
  g.add(ceramic);
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pin = rod({ radius: 0.006, length: 0.05, material: "gold" });
    pin.rotation.x = Math.PI / 2;
    pin.position.set(X.x + Math.cos(a) * 0.03, X.y + Math.sin(a) * 0.03, X.z + r + 0.16);
    g.add(pin);
  }

  // Back arm: an all-metal angle valve, closed, used once at pump-down.
  g.add(nipple(X.clone().add(v(0, 0, -r)), v(0, 0, -1), 0.1, 0.05, 0.1, bolts));
  const valve = slab({ width: 0.17, depth: 0.17, height: 0.17, material: "stainless" });
  valve.position.set(X.x, X.y, X.z - r - 0.1 - 0.1);
  const handle = rod({ radius: 0.022, length: 0.18, material: "steel" });
  handle.position.set(X.x, X.y + 0.17, X.z - r - 0.2);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 20), material("darkSteel"));
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(X.x, X.y + 0.26, X.z - r - 0.2);
  g.add(valve, handle, wheel);
  return g;
}

/** A winding on a black bobbin: copper between two anodised cheeks. */
function coil(innerRadius: number, outerRadius: number, width: number): THREE.Group {
  const g = new THREE.Group();
  const profile = [
    new THREE.Vector2(innerRadius, -width / 2),
    new THREE.Vector2(outerRadius, -width / 2),
    new THREE.Vector2(outerRadius, width / 2),
    new THREE.Vector2(innerRadius, width / 2),
    new THREE.Vector2(innerRadius, -width / 2),
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 56), material("copper")));
  for (const s of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.RingGeometry(innerRadius - 0.01, outerRadius + 0.02, 56), material("anodised").clone());
    (cheek.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    cheek.rotation.x = -Math.PI / 2;
    cheek.position.y = (s * width) / 2 + s * 0.004;
    g.add(cheek);
  }
  return g;
}

/** Half-extents of the coil cage, which carries every coil round the cell. */
// The coil cage is shared with the vacuum and MOT stages, so its numbers live in one place.
const CAGE = COIL_CAGE;

/**
 * The coils: the anti-Helmholtz pair above and below the cell, and three
 * pairs of rectangular bias frames, all carried on one cage of extrusion
 * standing on the table round the cell.
 */
function buildCoils(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "magnetic-coils", true);
  const C = CELL.centre;
  const top = C.y + CAGE.top;

  // The cage: four uprights and a ring at the top.
  const corners: [number, number][] = [
    [-CAGE.x, -CAGE.z],
    [CAGE.x, -CAGE.z],
    [CAGE.x, CAGE.z],
    [-CAGE.x, CAGE.z],
  ];
  for (const [dx, dz] of corners) {
    group.add(member(v(C.x + dx, TABLE_TOP, C.z + dz), v(C.x + dx, top, C.z + dz), { size: 0.045, material: "extrusion" }));
    const foot = slab({ width: 0.12, depth: 0.12, height: 0.015, material: "anodised" });
    foot.position.set(C.x + dx, TABLE_TOP + 0.008, C.z + dz);
    group.add(foot);
  }
  for (let i = 0; i < 4; i += 1) {
    const [ax, az] = corners[i]!;
    const [bx, bz] = corners[(i + 1) % 4]!;
    group.add(member(v(C.x + ax, top, C.z + az), v(C.x + bx, top, C.z + bz), { size: 0.04, material: "extrusion" }));
  }

  // The MOT coils, water-cooled, held by an arm from each upright.
  for (const s of [1, -1]) {
    const y = C.y + s * MOT_COILS.gap;
    const c = coil(MOT_COILS.inner, MOT_COILS.outer, MOT_COILS.thickness);
    c.position.set(C.x, y, C.z);
    group.add(c);
    for (const [dx, dz] of corners) {
      const a = Math.atan2(dz, dx);
      group.add(member(v(C.x + dx, y, C.z + dz), v(C.x + Math.cos(a) * (MOT_COILS.outer - 0.01), y, C.z + Math.sin(a) * (MOT_COILS.outer - 0.01)), { size: 0.03, material: "extrusion" }));
    }
    // Water in and out, to the manifold under the table edge.
    for (const dz of [-0.04, 0.04]) {
      group.add(
        hose({
          points: [
            v(C.x - MOT_COILS.outer + 0.02, y, C.z - 0.2 + dz),
            v(C.x - MOT_COILS.outer - 0.12, y, C.z - CAGE.z - 0.05 + dz),
            v(C.x - CAGE.x - 0.2, TABLE_TOP + 0.08, C.z - CAGE.z - 0.25 + dz),
            v(C.x - CAGE.x - 0.25, TABLE_TOP + 0.02, C.z - 0.95 + dz),
          ],
          radius: 0.012,
          material: "rubber",
          segments: 40,
        }),
      );
    }
  }

  // Bias frames: square copper windings on the cage's faces.
  const frame = (centre: THREE.Vector3, u: THREE.Vector3, w: THREE.Vector3, size: readonly [number, number]) => {
    const a = u.clone().multiplyScalar(size[0] / 2);
    const b = w.clone().multiplyScalar(size[1] / 2);
    const pts = [a.clone().add(b), a.clone().sub(b), a.clone().negate().sub(b), a.clone().negate().add(b)].map((p) => p.add(centre));
    for (let i = 0; i < 4; i += 1) group.add(member(pts[i]!, pts[(i + 1) % 4]!, { size: 0.026, material: "copper" }));
    return pts;
  };
  for (const s of [-1, 1]) {
    // x pair, on the cage's end faces.
    frame(v(C.x + s * CAGE.x, C.y, C.z), v(0, 0, 1), UP, [CAGE.z * 2, BIAS.x.size[1]]);
    // y pair, its corners on the uprights.
    frame(v(C.x, C.y + s * BIAS.y.offset, C.z), v(1, 0, 0), v(0, 0, 1), [CAGE.x * 2, CAGE.z * 2]);
    // z pair on the long faces, narrow enough that the diagonal MOT beams pass beside them.
    const zc = v(C.x, C.y, C.z + s * CAGE.z);
    const zs = frame(zc, v(1, 0, 0), UP, [0.56, BIAS.z.size[1]]);
    for (const p of zs) group.add(member(p, v(C.x + Math.sign(p.x - C.x) * CAGE.x, p.y, p.z), { size: 0.022, material: "extrusion" }));
  }
  return group;
}

/**
 * The mu-metal shield. Real ones enclose the cell and coils, which would hide
 * everything this view is for, so it is shown only on request.
 */
function buildShield(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "magnetic-shield", true);
  group.visible = false;
  const C = CELL.centre;
  const bottom = TABLE_TOP + 0.02;
  const top = C.y + CAGE.top + 0.08;
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, top - bottom, 48, 1, false),
    new THREE.MeshStandardMaterial({ color: 0x6b7480, metalness: 0.75, roughness: 0.45, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }),
  );
  (shell.material as THREE.Material).userData.shared = false;
  shell.position.set(C.x, (top + bottom) / 2, C.z);
  group.add(shell);
  for (const y of [bottom, top]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.018, 8, 64), material("muMetal"));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(C.x, y, C.z);
    group.add(ring);
  }
  return group;
}

/**
 * The objective: a long-working-distance, high-NA lens looking down through
 * the top coil's bore into the cell. Its lens tube carries on up through the
 * breadboard to the dichroic.
 */
function buildObjective(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "tweezer-objective", true);
  const C = CELL.centre;
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(OBJECTIVE.radius * 0.85, OBJECTIVE.noseRadius, 0.08, 32), material("darkSteel"));
  nose.position.set(C.x, OBJECTIVE.bottom + 0.04, C.z);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(OBJECTIVE.radius, OBJECTIVE.radius, OBJECTIVE.length - 0.08, 32), material("anodised"));
  barrel.position.set(C.x, OBJECTIVE.bottom + 0.08 + (OBJECTIVE.length - 0.08) / 2, C.z);
  const front = new THREE.Mesh(new THREE.CircleGeometry(OBJECTIVE.noseRadius * 0.8, 24), glassMaterial(0.7, 0x9fbfe0));
  front.rotation.x = Math.PI / 2;
  front.position.set(C.x, OBJECTIVE.bottom - 0.001, C.z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(OBJECTIVE.radius + 0.002, 0.01, 8, 32), material("gold"));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(C.x, OBJECTIVE.bottom + 0.2, C.z);
  group.add(nose, barrel, front, ring);
  // Lens tube to the breadboard, with joints every few centimetres.
  const tubeTop = BOARD_TOP;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, tubeTop - OBJECTIVE_TOP, 20), material("anodised"));
  tube.position.set(C.x, (tubeTop + OBJECTIVE_TOP) / 2, C.z);
  group.add(tube);
  for (let y = OBJECTIVE_TOP + 0.1; y < tubeTop - 0.05; y += 0.18) {
    const joint = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.025, 20), material("darkSteel"));
    joint.position.set(C.x, y, C.z);
    group.add(joint);
  }
  return group;
}

// ----------------------------------------------------- MOT and Rydberg optics

/**
 * Six MOT collimators, fed by fibre from the splitter, and the two Rydberg
 * launchers. The upper tilted MOT collimator hangs from the breadboard,
 * because a post from the table there would run into the cell's neck.
 */
function buildMotOptics(shared: Shared): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "mot-optics";
  const dirs = motDirections();
  const splitterOut = (k: number) => SPLITTER_BOX.clone().add(v(0.16, 0.06, -0.12 + k * 0.05));

  // The fibre splitter: one box sharing the cooling, repump and D1 light
  // between six outputs.
  const box = slab({ width: 0.3, depth: 0.36, height: 0.12, material: "cabinetDark" });
  box.position.set(SPLITTER_BOX.x, TABLE_TOP + 0.06, SPLITTER_BOX.z);
  outline(box, { opacity: 0.2 });
  shared.fibres.add(box);

  dirs.forEach((dir, k) => {
    const at = motCollimator(k);
    const inward = dir.clone().negate();
    const upper = dir.y > 0.5;
    const col = tubeOptic(at, inward, 0.034, 0.15, "steel", !upper);
    if (upper) col.add(hangingPost(at.x, at.z, at.y + 0.04));
    // A quarter-wave plate in front of each collimator sets the circular polarisation.
    const wave = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 20), glassMaterial(0.6, 0xb8c7d6));
    wave.quaternion.setFromUnitVectors(UP, inward);
    wave.position.copy(at).addScaledVector(inward, 0.11);
    col.add(wave);
    shared.fibres.add(col);
    // Its fibre from the splitter.
    const back = at.clone().addScaledVector(dir, 0.08);
    const out = splitterOut(k);
    // The upper collimator's fibre climbs a breadboard post and runs along
    // the board's underside to it.
    const [postX, postZ] = boardPosts()[2]!;
    const under = IMAGING.boardY - IMAGING.thickness / 2 - 0.03;
    const points = upper
      ? polyline([out, v(postX + 0.06, TABLE_TOP + 0.03, postZ), v(postX + 0.06, under, postZ), v(back.x + 0.06, under, back.z + 0.06), back.clone().add(v(0.06, 0.04, 0.03))], 0.08)
      : [out, out.clone().add(v(0.2, 0.03, 0)), v(back.x + dir.x * 0.25, TABLE_TOP + 0.03, back.z + dir.z * 0.25), back.clone().addScaledVector(dir, 0.08).setY(Math.max(back.y - 0.1, TABLE_TOP + 0.03)), back];
    shared.fibres.add(cable({ points, radius: 0.007, material: "fibre", segments: upper ? 120 : 80 }));
  });

  // Rydberg launchers: a fibre collimator and a focusing lens each side.
  for (const s of [1, -1] as const) {
    const at = rydbergLauncher(s);
    const inward = v(0, 0, -s);
    shared.fibres.add(tubeOptic(at, inward, 0.034, 0.15, "aluminium"));
    shared.optics.add(lens(at.clone().addScaledVector(inward, 0.24), inward, 0.055));
  }
  return g;
}

// ------------------------------------------------------------ tweezer path

function buildTweezerPath(shared: Shared): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "tweezer-path";
  const T = TWEEZER;
  const xDir = v(1, 0, 0);

  // The high-power fibre's collimator.
  shared.fibres.add(tubeOptic(T.collimator, xDir, 0.04, 0.16, "steel"));

  // The SLM: a reflective liquid-crystal panel at near normal incidence, so
  // the beam comes back in a narrow V. Its driver box sits behind it.
  const slm = new THREE.Group();
  tagPart(slm, "slm-unit", true);
  const inDir = T.slm.clone().sub(T.collimator).normalize();
  const outDir = T.foldMirror.clone().sub(T.slm).normalize();
  const normal = outDir.clone().sub(inDir).normalize();
  const panel = new THREE.Group();
  const chassis = slab({ width: 0.2, depth: 0.05, height: 0.18, material: "cabinetDark" });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.11), new THREE.MeshStandardMaterial({ color: 0x3a4a6a, metalness: 0.6, roughness: 0.15, envMapIntensity: 1.4 }));
  (screen.material as THREE.Material).userData.shared = false;
  screen.position.z = 0.026;
  panel.add(chassis, screen);
  panel.position.copy(T.slm).addScaledVector(normal, -0.01);
  panel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  slm.add(panel, post(T.slm.x, T.slm.z, BEAM_Y - 0.09, 0.03));
  const driver = slab({ width: 0.26, depth: 0.2, height: 0.08, material: "cabinetDark" });
  driver.position.set(T.slm.x + 0.25, TABLE_TOP + 0.04, T.slm.z - 0.12);
  slm.add(driver, cable({ points: [driver.position.clone().add(v(-0.1, 0.04, 0)), v(T.slm.x + 0.08, TABLE_TOP + 0.08, T.slm.z - 0.06), T.slm.clone().addScaledVector(normal, -0.04).add(v(0, -0.06, 0))], radius: 0.01, material: "cableJacket" }));
  g.add(slm);

  // The fold mirror sends the shaped light +x along the tweezer line.
  const foldNormal = xDir.clone().sub(outDir).normalize();
  shared.optics.add(mirrorMount(T.foldMirror.x, T.foldMirror.z, Math.atan2(foldNormal.x, foldNormal.z)));

  // Lens, crossed AODs, lens: the 4f relays that image the SLM and the
  // deflectors onto the objective's back aperture.
  shared.optics.add(lens(v(T.lensA, BEAM_Y, TWEEZER_Z), xDir));
  shared.aod.add(boxOptic(T.aodA, TWEEZER_Z, [0.2, 0.15, 0.24]));
  shared.aod.add(boxOptic(T.aodB, TWEEZER_Z, [0.2, 0.15, 0.24]));
  // The second deflector is turned a quarter turn: one steers x, the other y.
  const turned = slab({ width: 0.05, depth: 0.05, height: 0.05, material: "gold" });
  turned.position.set(T.aodB + 0.06, BEAM_Y + 0.1, TWEEZER_Z);
  shared.aod.add(turned);
  shared.optics.add(lens(v(T.lensB, BEAM_Y, TWEEZER_Z), xDir));

  // The periscope: a tall post with a mirror at the bottom (+x to up) and
  // one at the top (up to +z), then the top mirror over the dichroic (+z to down).
  const P = T.periscope;
  const periscope = new THREE.Group();
  periscope.add(post(P.x + 0.08, P.z, TOP_MIRROR_Y + 0.08, 0.03));
  periscope.add(mirrorHead(v(P.x, BEAM_Y, P.z), -Math.PI / 2, -Math.PI / 4));
  periscope.add(mirrorHead(v(P.x, TOP_MIRROR_Y, P.z), 0, Math.PI / 4));
  for (const y of [BEAM_Y, TOP_MIRROR_Y]) periscope.add(member(v(P.x + 0.08, y, P.z), v(P.x + 0.02, y, P.z), { size: 0.03, material: "anodised" }));
  shared.optics.add(periscope);
  return g;
}

// ----------------------------------------------------------------- imaging

/**
 * The raised breadboard over the cell: the dichroic over the objective, the
 * cage carrying the tweezer path's top mirror, the filter and 50:50 cube on
 * the camera path, and the two cameras.
 */
function buildImaging(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "imaging-system", false);

  const board = breadboard(IMAGING.maxX - IMAGING.minX, IMAGING.thickness, IMAGING.maxZ - IMAGING.minZ, "aluminium");
  board.position.set((IMAGING.minX + IMAGING.maxX) / 2, IMAGING.boardY, (IMAGING.minZ + IMAGING.maxZ) / 2);
  outline(board, { opacity: 0.25 });
  group.add(board);
  for (const [px, pz] of boardPosts()) {
    group.add(member(v(px, TABLE_TOP, pz), v(px, IMAGING.boardY - IMAGING.thickness / 2, pz), { size: 0.08, material: "stainless", round: true }));
    const clamp = plate({ radius: 0.07, thickness: 0.03, material: "anodised" });
    clamp.position.set(px, TABLE_TOP + 0.015, pz);
    group.add(clamp);
  }

  const path = new THREE.Group();
  tagPart(path, "imaging-path", true);
  const D = DICHROIC;
  // The dichroic cube: the 850 nm tweezer light from the top mirror passes
  // straight down into the objective, and the atoms' 780 nm light coming up
  // is reflected sideways towards the cameras.
  const cube = slab({ width: 0.17, depth: 0.17, height: 0.17, material: "anodised" });
  cube.position.copy(D);
  path.add(cube);
  // The cage over the dichroic and the top mirror on it.
  for (const [dx, dz] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]] as const) {
    path.add(member(v(D.x + dx, D.y + 0.085, D.z + dz), v(D.x + dx, TOP_MIRROR_Y + 0.06, D.z + dz), { size: 0.012, material: "steel", round: true }));
  }
  const topCube = slab({ width: 0.15, depth: 0.15, height: 0.15, material: "anodised" });
  topCube.position.set(D.x, TOP_MIRROR_Y, D.z);
  path.add(topCube);
  // Filter tube to the 50:50 cube, which shares the light between the cameras.
  const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, D.x - SPLITTER.x - 0.17, 18), material("anodised"));
  filter.rotation.z = Math.PI / 2;
  filter.position.set((D.x + SPLITTER.x) / 2, OPTIC_Y, D.z);
  const splitter = slab({ width: 0.15, depth: 0.15, height: 0.15, material: "anodised" });
  splitter.position.copy(SPLITTER);
  path.add(filter, splitter);
  // The cubes stand on pedestals; the dichroic's sits round the lens tube.
  for (const at of [D, SPLITTER]) {
    const pedestal = slab({ width: 0.13, depth: 0.13, height: OPTIC_Y - 0.085 - BOARD_TOP, material: "anodised" });
    pedestal.position.set(at.x, BOARD_TOP + (OPTIC_Y - 0.085 - BOARD_TOP) / 2, at.z);
    path.add(pedestal);
  }
  group.add(path);

  const sc = new THREE.Group();
  tagPart(sc, "scmos-camera", true);
  const scHead = slab({ width: 0.3, depth: 0.32, height: 0.3, material: "cabinetDark" });
  scHead.position.set(SCMOS.x - 0.06, OPTIC_Y + 0.02, SCMOS.z);
  outline(scHead, { opacity: 0.2 });
  const scLens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 18), material("anodised"));
  scLens.rotation.z = Math.PI / 2;
  scLens.position.set(SCMOS.x + 0.17, OPTIC_Y, SCMOS.z);
  const scBase = slab({ width: 0.26, depth: 0.26, height: OPTIC_Y - 0.13 - BOARD_TOP, material: "anodised" });
  scBase.position.set(SCMOS.x - 0.06, BOARD_TOP + (OPTIC_Y - 0.13 - BOARD_TOP) / 2, SCMOS.z);
  sc.add(scHead, scLens, scBase, cable({ points: polyline(CABLE_RUNS.camera()), radius: 0.018, material: "cable", segments: 160 }));
  group.add(sc);

  const em = new THREE.Group();
  tagPart(em, "emccd-camera", true);
  const emHead = slab({ width: 0.34, depth: 0.32, height: 0.32, material: "cabinetDark" });
  emHead.position.set(EMCCD.x, OPTIC_Y + 0.03, EMCCD.z + 0.06);
  outline(emHead, { opacity: 0.2 });
  for (let i = 0; i < 6; i += 1) {
    const fin = slab({ width: 0.28, depth: 0.02, height: 0.06, material: "aluminium" });
    fin.position.set(EMCCD.x, OPTIC_Y + 0.22, EMCCD.z - 0.06 + i * 0.045);
    em.add(fin);
  }
  const emLens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 18), material("anodised"));
  emLens.rotation.x = Math.PI / 2;
  emLens.position.set(EMCCD.x, OPTIC_Y, SPLITTER.z + 0.16);
  const emBase = slab({ width: 0.28, depth: 0.28, height: OPTIC_Y - 0.13 - BOARD_TOP, material: "anodised" });
  emBase.position.set(EMCCD.x, BOARD_TOP + (OPTIC_Y - 0.13 - BOARD_TOP) / 2, EMCCD.z + 0.06);
  em.add(emHead, emLens, emBase);
  group.add(em);
  return group;
}

// ------------------------------------------------- microwave and cables

function buildMicrowaveHorn(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "microwave-antenna", true);
  const dir = v(-1, 0, 0);
  const flare = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.045, 0.28, 4, 1, true), material("aluminium").clone());
  (flare.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  flare.quaternion.setFromUnitVectors(UP, dir);
  flare.rotateY(Math.PI / 4);
  flare.position.copy(HORN).addScaledVector(dir, -0.12);
  const guide = slab({ width: 0.2, depth: 0.08, height: 0.08, material: "aluminium" });
  guide.position.copy(HORN).addScaledVector(dir, 0.12);
  const adapter = rod({ radius: 0.022, length: 0.06, material: "gold" });
  adapter.rotation.z = Math.PI / 2;
  adapter.position.copy(HORN).addScaledVector(dir, 0.25);
  g.add(flare, guide, adapter);
  g.add(post(HORN.x + 0.12, HORN.z, HORN.y - 0.04, 0.025));
  // Its coax back along the table, up the spur and along the tray to the microwave source.
  const from = HORN.clone().addScaledVector(dir, 0.28);
  g.add(
    cable({
      points: polyline([
        from,
        from.clone().add(v(-0.06, -0.15, 0)),
        v(from.x - 0.1, TABLE_TOP + 0.03, from.z - 0.2),
        v(from.x - 0.1, TABLE_TOP + 0.03, -1.82),
        v(SPUR_CHAMBER_X + 0.3, TABLE_TOP + 0.03, -1.82),
        v(SPUR_CHAMBER_X + 0.3, TABLE_TOP + 0.03, SPUR_END_Z + 0.05),
        v(SPUR_CHAMBER_X + 0.12, TABLE_TOP + 0.4, SPUR_END_Z + 0.05),
        v(SPUR_CHAMBER_X + 0.12, TRAY_Y - 0.06, SPUR_END_Z + 0.05),
        v(SPUR_CHAMBER_X + 0.12, TRAY_Y - 0.06, TRAY_Z - 0.12),
        v(RACK_X[RACK_INDEX.rf]! - 0.2, TRAY_Y - 0.06, TRAY_Z - 0.12),
        v(RACK_X[RACK_INDEX.rf]! - 0.2, 2.0 + 0.02, TRAY_Z - 0.12),
      ]),
      radius: 0.016,
      material: "cableJacket",
      segments: 180,
    }),
  );
  return g;
}

/** The ion pump's HV cable, the coil leads and the dispenser's current lead. */
function buildCellCables(): THREE.Object3D {
  const group = new THREE.Group();
  group.name = "cell-cables";
  const X = PUMP.cross;
  const C = CELL.centre;
  const hvFrom = v(X.x + PUMP.body.width / 2 + 0.12, TABLE_TOP + 0.05 + PUMP.body.height / 2 - 0.08, X.z);
  group.add(
    cable({
      points: polyline([
        hvFrom,
        hvFrom.clone().add(v(0.15, -0.1, 0)),
        v(SPUR_CHAMBER_X - 0.2, TABLE_TOP + 0.03, X.z - 0.2),
        v(SPUR_CHAMBER_X - 0.2, TABLE_TOP + 0.03, SPUR_END_Z + 0.15),
        v(SPUR_CHAMBER_X - 0.2, TRAY_Y - 0.06, SPUR_END_Z + 0.15),
        v(SPUR_CHAMBER_X - 0.2, TRAY_Y - 0.06, TRAY_Z + 0.1),
        v(RACK_X[RACK_INDEX.coil]! + 0.2, TRAY_Y - 0.06, TRAY_Z + 0.1),
        v(RACK_X[RACK_INDEX.coil]! + 0.2, 2.0 + 0.02, TRAY_Z + 0.1),
      ]),
      radius: 0.02,
      material: "cable",
      segments: 160,
    }),
  );
  // The coil terminal block, and heavy leads from it to each MOT coil.
  const block = slab({ width: 0.24, depth: 0.16, height: 0.12, material: "cabinetDark" });
  block.position.set(COIL_TERMINAL.x, TABLE_TOP + 0.06, COIL_TERMINAL.z);
  outline(block, { opacity: 0.2 });
  group.add(block);
  for (const s of [1, -1]) {
    const y = C.y + s * MOT_COILS.gap;
    group.add(
      cable({
        points: [
          COIL_TERMINAL.clone().add(v(-0.12, 0.06, 0.02 * s)),
          v(COIL_TERMINAL.x - 0.4, TABLE_TOP + 0.05, COIL_TERMINAL.z + 0.1),
          v(C.x + CAGE.x + 0.08, y, C.z - CAGE.z - 0.08),
          v(C.x + MOT_COILS.outer * 0.8, y, C.z - MOT_COILS.outer * 0.6),
        ],
        radius: 0.018,
        material: "cable",
        segments: 50,
      }),
    );
  }
  // Dispenser current: a twin lead from the front feedthrough to the terminal block.
  const pins = v(X.x, X.y, X.z + PUMP.crossRadius + 0.19);
  group.add(
    cable({
      points: [pins, pins.clone().add(v(0, -0.05, 0.12)), v(X.x + 0.35, TABLE_TOP + 0.03, X.z + 0.45), v(COIL_TERMINAL.x + 0.15, TABLE_TOP + 0.03, -0.4), COIL_TERMINAL.clone().add(v(0.05, 0.08, 0.08))],
      radius: 0.012,
      material: "cableJacket",
      segments: 50,
    }),
  );
  // The gauge cable up to the tray.
  const gaugeTop = v(X.x, X.y + PUMP.crossRadius + 0.14 + 0.25, X.z);
  group.add(
    cable({
      points: [gaugeTop, gaugeTop.clone().add(v(0.05, 0.25, -0.1)), v(SPUR_CHAMBER_X - 0.1, TRAY_Y - 0.4, SPUR_END_Z + 0.35), v(SPUR_CHAMBER_X - 0.1, TRAY_Y - 0.08, SPUR_END_Z + 0.4)],
      radius: 0.014,
      material: "cable",
    }),
  );
  return group;
}

// -------------------------------------------------------------------- beams

function buildBeams(): THREE.Object3D {
  const group = new THREE.Group();
  group.name = "beams";
  const C = CELL.centre;
  const add = (id: string, laser: LaserId, points: THREE.Vector3[], opts: { radius?: number; level?: number } = {}) =>
    group.add(makeBeam({ id, laser, points, radius: opts.radius ?? 0.014, level: opts.level }));

  for (const lane of LANES) {
    const z = lane.z;
    const laser = lane.beam as LaserId;
    add(`${lane.id}-table`, laser, [v(headEnd(lane) + 0.03, BEAM_Y, z), v(LANE_X.mirrorA, BEAM_Y, z), v(LANE_X.mirrorA, BEAM_Y, z + LANE_X.walk), couplerPoint(lane).add(v(-0.07, 0, 0))]);
  }

  // The six MOT beams, from each collimator to the atoms; repump rides along
  // two of them and the D1 light shares the same fibres.
  motDirections().forEach((dir, k) => {
    const from = motCollimator(k).addScaledVector(dir, -0.19);
    add(`mot-${k}`, "cool-780", [from, C.clone()], { radius: 0.018 });
    if (k < 2) add(`repump-${k}`, "repump-780", [from.clone().add(v(0, 0.012, 0)), C.clone()], { radius: 0.008, level: 0.6 });
    if (k >= 2 && k < 4) add(`d1-${k}`, "d1-795", [from.clone().add(v(0, -0.012, 0)), C.clone()], { radius: 0.01, level: 0.5 });
  });

  // Rydberg light, counter-propagating along z: 780 nm from the back, 480 nm from the front.
  add("ryd-lower", "ryd-780", [rydbergLauncher(-1).add(v(0, 0, 0.08)), C.clone()], { radius: 0.012 });
  add("ryd-upper", "ryd-480", [rydbergLauncher(1).add(v(0, 0, -0.08)), C.clone()], { radius: 0.012 });

  // Tweezer light: fibre, SLM, deflectors, periscope, top mirror, dichroic, objective, atoms.
  add("tweezer", "tweezer-850", tweezerPath(), { radius: 0.02 });

  // Microwaves from the horn into the cell's closed end.
  add("microwave", "microwave", [HORN.clone().add(v(0.12, 0, 0)), v(C.x - CELL.length / 2, C.y, C.z)], { radius: 0.06 });

  // Fluorescence up the objective, off the dichroic, through the 50:50 cube to both cameras.
  add("fluor", "image-780", [C.clone(), DICHROIC.clone(), SPLITTER.clone(), v(SCMOS.x + 0.25, OPTIC_Y, SCMOS.z)], { radius: 0.02, level: 0.55 });
  add("fluor-em", "image-780", [SPLITTER.clone(), v(EMCCD.x, OPTIC_Y, SPLITTER.z + 0.25)], { radius: 0.014, level: 0.45 });
  return group;
}
