import * as THREE from "three";
import { tagPart } from "@lab-na/engine/PartRegistry";
import { material, housing } from "@lab-na/geometry/materials";
import { cable, plate, rod, shieldCan, slab } from "@lab-na/geometry/primitives";
import { makeBeam } from "@lab-na/geometry/beams";
import type { LaserId } from "@lab-na/data/lasers";
import { buildRacks } from "./electronics";
import { BEAM_Y, CAMERA_Y, CELL, DICHROIC_Y, FLOOR_Y, LASER_HEADS, TABLES, TABLE_TOP } from "../specs/lab.spec";

/**
 * The lab at rack-and-table scale.
 *
 * Two optical tables: one carries the lasers and the modulators that shape
 * them, the other carries the glass cell, the objective above it and the
 * imaging path. Beams run between them through fibres and in free space.
 * Racks of electronics stand to one side. Every object the user can select is
 * tagged with its component id here.
 */
export function buildLab(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "atom-computer", false);
  root.add(buildCellTable());
  root.add(buildCell());
  root.add(buildLaserTable());
  root.add(buildImaging());
  root.add(buildRacks());
  root.add(buildControlComputer());
  root.add(buildAntenna());
  root.add(buildCabling());
  root.add(buildBeams());
  return root;
}

/** The establishing view: the whole installation from the front, above eye level. */
export function LAB_HOME() {
  return {
    position: new THREE.Vector3(2.4, 5.4, 22),
    target: new THREE.Vector3(0.2, 0.2, 0.2),
  };
}

// ------------------------------------------------------------------ tables

function tableSlab(centre: THREE.Vector3, size: readonly [number, number, number]) {
  const group = new THREE.Group();
  const top = slab({ width: size[0], height: size[1], depth: size[2], material: "breadboard" });
  top.position.copy(centre);
  group.add(top);
  // A grid of tapped holes reads as an optical table at any distance and costs
  // one instanced mesh.
  const holes = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.01, 6),
    material("darkSteel"),
    Math.floor(size[0] / 0.25) * Math.floor(size[2] / 0.25),
  );
  const m = new THREE.Matrix4();
  let i = 0;
  for (let x = -size[0] / 2 + 0.2; x < size[0] / 2 - 0.1; x += 0.25) {
    for (let z = -size[2] / 2 + 0.2; z < size[2] / 2 - 0.1; z += 0.25) {
      if (i >= holes.count) break;
      m.setPosition(centre.x + x, centre.y + size[1] / 2 + 0.006, centre.z + z);
      holes.setMatrixAt(i, m);
      i += 1;
    }
  }
  holes.count = i;
  group.add(holes);
  return group;
}

function legs(centre: THREE.Vector3, size: readonly [number, number, number]) {
  const group = new THREE.Group();
  tagPart(group, "vibration-isolation", true);
  const topY = centre.y - size[1] / 2;
  const height = topY - FLOOR_Y;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Group();
      const post = rod({ radius: 0.12, length: height * 0.82, material: "steel" });
      post.position.y = -height * 0.41;
      // The pneumatic bellows: a ribbed rubber cylinder near the top.
      const bellows = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, height * 0.14, 14), material("rubber"));
      bellows.position.y = -height * 0.07;
      const foot = plate({ radius: 0.2, thickness: 0.05, material: "darkSteel" });
      foot.position.y = -height + 0.025;
      leg.add(post, bellows, foot);
      leg.position.set(centre.x + sx * (size[0] / 2 - 0.35), topY, centre.z + sz * (size[2] / 2 - 0.35));
      group.add(leg);
    }
  }
  return group;
}

function buildCellTable(): THREE.Object3D {
  const { centre, size } = TABLES.chamber;
  const group = new THREE.Group();
  tagPart(group, "optical-table", true);
  group.add(tableSlab(centre, size));
  group.add(legs(centre, size));
  return group;
}

function box(w: number, h: number, d: number, mat: THREE.Material): THREE.Mesh {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
}

function glassMaterial(opacity = 0.32, color = 0xb7d6e8): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color, metalness: 0.05, roughness: 0.04, transparent: true, opacity, depthWrite: false, envMapIntensity: 1.7 });
  m.userData.shared = false;
  return m;
}

// ------------------------------------------------------------- the glass cell

function buildCell(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "glass-cell", true);
  const C = CELL.centre;

  // A post lifts the cell off the table.
  const postLen = C.y - CELL.height / 2 - TABLE_TOP;
  const post = rod({ radius: 0.18, length: postLen, material: "steel" });
  post.position.set(C.x, TABLE_TOP + postLen / 2, C.z);
  group.add(post);

  // The cell: a box of translucent glass with an edge frame.
  const body = new THREE.Mesh(new THREE.BoxGeometry(CELL.width, CELL.height, CELL.width), glassMaterial(0.28));
  body.position.copy(C);
  group.add(body);
  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(CELL.width, CELL.height, CELL.width)),
    new THREE.LineBasicMaterial({ color: 0x3d3428, transparent: true, opacity: 0.55, toneMapped: false }),
  );
  frame.position.copy(C);
  group.add(frame);

  // The metal stem to the pumps, out the back, with a flange.
  const stem = rod({ radius: 0.13, length: 0.8, material: "stainless" });
  stem.rotation.x = Math.PI / 2;
  stem.position.set(C.x, C.y - 0.1, C.z - CELL.width / 2 - 0.4);
  const flange = plate({ radius: 0.22, thickness: 0.06, material: "steel" });
  flange.rotation.x = Math.PI / 2;
  flange.position.set(C.x, C.y - 0.1, C.z - CELL.width / 2 - 0.8);
  group.add(stem, flange);
  // A tee carrying the pump stack.
  const tee = rod({ radius: 0.13, length: 0.9, material: "stainless" });
  tee.position.set(C.x, C.y - 0.1 + 0.05, C.z - CELL.width / 2 - 0.8);
  const pumpBody = slab({ width: 0.5, height: 0.6, depth: 0.5, material: "anodised" });
  pumpBody.position.set(C.x, C.y + 0.5, C.z - CELL.width / 2 - 0.8);
  const pumpMagnet = slab({ width: 0.56, height: 0.2, depth: 0.56, material: "darkSteel" });
  pumpMagnet.position.set(C.x, C.y + 0.9, C.z - CELL.width / 2 - 0.8);
  group.add(tee, pumpBody, pumpMagnet);

  group.add(buildShield(C));
  group.add(buildCoils(C));
  group.add(buildObjective(C));
  return group;
}

function buildShield(C: THREE.Vector3): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "magnetic-shield", true);
  const shell = shieldCan({ radius: 1.6, height: 2.2, material: "muMetal", opacity: 0.2, closedTop: false });
  shell.position.set(C.x, C.y, C.z);
  group.add(shell);
  // Rolled edge rings so the translucent shell keeps a visible outline.
  for (const dy of [-1.1, 1.1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.02, 8, 48), material("muMetal"));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(C.x, C.y + dy, C.z);
    group.add(ring);
  }
  return group;
}

function buildCoils(C: THREE.Vector3): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "magnetic-coils", true);
  // The anti-Helmholtz pair: two thick copper coils above and below the cell,
  // with opposite currents.
  for (const s of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.11, 12, 56), material("copper"));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(C.x, C.y + s * 0.82, C.z);
    group.add(ring);
  }
  // Three Helmholtz pairs, one per axis, set the field direction and cancel the Earth's.
  const pair = (axis: "x" | "y" | "z", radius: number) => {
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.03, 10, 56), material("gold"));
      const off = radius * 0.5 * s;
      if (axis === "x") {
        ring.rotation.y = Math.PI / 2;
        ring.position.set(C.x + off, C.y, C.z);
      } else if (axis === "y") {
        ring.rotation.x = Math.PI / 2;
        ring.position.set(C.x, C.y + off, C.z);
      } else {
        ring.position.set(C.x, C.y, C.z + off);
      }
      group.add(ring);
    }
  };
  pair("x", 1.18);
  pair("y", 1.34);
  pair("z", 1.26);
  return group;
}

function buildObjective(C: THREE.Vector3): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "tweezer-objective", true);
  const top = C.y + CELL.height / 2;
  // Barrel: wide at the top, narrow nose near the cell window.
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.2, 0.9, 28), material("anodised"));
  barrel.position.set(C.x, top + 0.58, C.z);
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.12, 0.3, 24), material("darkSteel"));
  nose.position.set(C.x, top + 0.07, C.z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.025, 8, 28), material("gold"));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(C.x, top + 1.0, C.z);
  const mount = slab({ width: 0.9, height: 0.08, depth: 0.9, material: "steel" });
  mount.position.set(C.x, top + 1.1, C.z);
  group.add(barrel, nose, ring, mount);
  return group;
}

function buildAntenna(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "microwave-antenna", true);
  const C = CELL.centre;
  const flare = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.09, 0.45, 4, 1, true), material("aluminium"));
  const m = (flare.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
  m.side = THREE.DoubleSide;
  m.userData.shared = false;
  flare.material = m;
  flare.rotation.z = -Math.PI / 2;
  flare.rotation.x = Math.PI / 4;
  flare.position.set(C.x + CELL.width / 2 + 0.95, C.y - 0.35, C.z + 0.3);
  const throat = slab({ width: 0.4, height: 0.12, depth: 0.12, material: "aluminium" });
  throat.position.set(C.x + CELL.width / 2 + 1.38, C.y - 0.35, C.z + 0.3);
  g.add(flare, throat);
  return g;
}

// -------------------------------------------------------------- laser table

function buildLaserTable(): THREE.Object3D {
  const { centre, size } = TABLES.laser;
  const group = new THREE.Group();
  tagPart(group, "laser-table", false);
  group.add(tableSlab(centre, size));
  group.add(legs(centre, size));

  // Laser heads, coloured by the light they make.
  for (const head of LASER_HEADS) {
    const g = new THREE.Group();
    tagPart(g, head.id, true);
    const body = box(head.size[0], head.size[1], head.size[2], housing(head.color));
    body.position.set(head.x, TABLE_TOP + head.size[1] / 2, head.z);
    g.add(body);
    // An output aperture and a status lamp.
    const aperture = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 14), material("darkSteel"));
    aperture.rotation.x = Math.PI / 2;
    aperture.position.set(head.x, BEAM_Y, head.z + (head.z > 0 ? -1 : 1) * (head.size[2] / 2 + 0.01));
    g.add(aperture);
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.02, 10), new THREE.MeshBasicMaterial({ color: 0x1a8163, toneMapped: false }));
    lamp.position.set(head.x - head.size[0] * 0.3, TABLE_TOP + head.size[1] + 0.003, head.z);
    lamp.rotation.x = -Math.PI / 2;
    g.add(lamp);
    if (head.id === "laser-cooling" || head.id === "laser-rydberg-upper") {
      // The amplifier or doubling cavity on top.
      const cavity = box(0.5, 0.18, 0.3, material("anodised"));
      cavity.position.set(head.x + 0.1, TABLE_TOP + head.size[1] + 0.09, head.z);
      g.add(cavity);
    }
    if (head.id === "laser-tweezer") {
      // A high-power head: a heat sink on top.
      const sink = box(1.0, 0.16, 0.5, material("aluminium"));
      sink.position.set(head.x, TABLE_TOP + head.size[1] + 0.08, head.z);
      g.add(sink);
    }
    group.add(g);
  }

  // Acousto-optic modulators: a row of small boxes in the beam path.
  const aom = new THREE.Group();
  tagPart(aom, "aom-bank", true);
  [-6.0, -5.4, -4.8, -4.2].forEach((x) => {
    const b = box(0.3, 0.2, 0.3, material("anodised"));
    b.position.set(x, TABLE_TOP + 0.1, 0.1);
    const crystal = box(0.12, 0.08, 0.1, material("glass"));
    crystal.position.set(x, BEAM_Y, 0.1);
    aom.add(b, crystal);
  });
  group.add(aom);

  // Electro-optic modulators: short cylinders with RF connectors.
  const eom = new THREE.Group();
  tagPart(eom, "eom-unit", true);
  [-3.3, -2.8, -2.3].forEach((x) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 14), material("aluminium"));
    b.rotation.x = Math.PI / 2;
    b.position.set(x, BEAM_Y, 0.8);
    const conn = rod({ radius: 0.025, length: 0.12, material: "gold" });
    conn.position.set(x, BEAM_Y + 0.13, 0.8);
    eom.add(b, conn);
  });
  group.add(eom);

  // The spatial light modulator: a flat panel with a screen, facing up.
  const slm = new THREE.Group();
  tagPart(slm, "slm-unit", true);
  const slmBase = box(0.8, 0.14, 0.8, material("anodised"));
  slmBase.position.set(-2.4, TABLE_TOP + 0.07, -0.55);
  const slmScreen = box(0.5, 0.02, 0.4, material("screen"));
  slmScreen.position.set(-2.4, TABLE_TOP + 0.15, -0.55);
  const slmGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.36), new THREE.MeshBasicMaterial({ color: 0x6a7fa0, toneMapped: false, transparent: true, opacity: 0.55 }));
  slmGlow.rotation.x = -Math.PI / 2;
  slmGlow.position.set(-2.4, TABLE_TOP + 0.165, -0.55);
  slm.add(slmBase, slmScreen, slmGlow);
  group.add(slm);

  // Crossed acousto-optic deflectors: two boxes with a 90 degree turn.
  const aod = new THREE.Group();
  tagPart(aod, "aod-unit", true);
  const aodA = box(0.5, 0.26, 0.3, material("anodised"));
  aodA.position.set(-1.5, TABLE_TOP + 0.13, -1.1);
  const aodB = box(0.3, 0.26, 0.5, material("anodised"));
  aodB.position.set(-1.0, TABLE_TOP + 0.13, -1.1);
  const aodCrystalA = box(0.2, 0.1, 0.1, material("glass"));
  aodCrystalA.position.set(-1.5, BEAM_Y, -1.1);
  const aodCrystalB = box(0.1, 0.1, 0.2, material("glass"));
  aodCrystalB.position.set(-1.0, BEAM_Y, -1.1);
  aod.add(aodA, aodB, aodCrystalA, aodCrystalB);
  group.add(aod);

  // Ultrastable cavity and its lock electronics.
  const cav = new THREE.Group();
  tagPart(cav, "ule-cavity", true);
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.8, 20), material("stainless"));
  can.rotation.z = Math.PI / 2;
  can.position.set(-2.5, TABLE_TOP + 0.2, -1.75);
  const shieldRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.02, 8, 24), material("gold"));
  shieldRing.rotation.y = Math.PI / 2;
  shieldRing.position.set(-2.5 - 0.3, TABLE_TOP + 0.2, -1.75);
  const lockBox = box(0.4, 0.2, 0.3, housing(0x4b5563));
  lockBox.position.set(-3.15, TABLE_TOP + 0.1, -1.75);
  cav.add(can, shieldRing, lockBox);
  group.add(cav);

  // The wavemeter.
  const wm = new THREE.Group();
  tagPart(wm, "wavemeter", true);
  const wmBody = box(0.55, 0.3, 0.4, housing(0x4b5563));
  wmBody.position.set(-1.45, TABLE_TOP + 0.15, -1.75);
  const wmScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.14), new THREE.MeshBasicMaterial({ color: 0x1d2a33, toneMapped: false }));
  wmScreen.position.set(-1.45, TABLE_TOP + 0.16, -1.55);
  wm.add(wmBody, wmScreen);
  group.add(wm);

  // Fibre couplers at the table edge.
  const fibre = new THREE.Group();
  tagPart(fibre, "fiber-coupling", true);
  [0.2, 0.55, 0.9].forEach((z) => {
    const b = box(0.2, 0.22, 0.2, material("anodised"));
    b.position.set(-0.8, TABLE_TOP + 0.11, z);
    fibre.add(b);
  });
  group.add(fibre);

  // Mirrors, lenses and a periscope: small posts in the beam paths.
  const optics = new THREE.Group();
  tagPart(optics, "beam-optics", true);
  const mirrorSpots: [number, number][] = [
    [-0.4, -1.1],
    [-0.4, -0.5],
    [-2.0, -1.1],
    [-0.6, 0.62],
    [-0.15, -0.5],
    [-3.1, -0.55],
  ];
  mirrorSpots.forEach(([x, z]) => {
    const post = rod({ radius: 0.025, length: 0.5, material: "steel" });
    post.position.set(x, BEAM_Y - 0.15, z);
    const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20), material("glass"));
    mirror.rotation.z = Math.PI / 2;
    mirror.rotation.y = Math.PI / 4;
    mirror.position.set(x, BEAM_Y, z);
    optics.add(post, mirror);
  });
  // Two lenses of the telescope on the tweezer path.
  [-0.95, -0.6].forEach((x) => {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 22), material("glass"));
    lens.rotation.z = Math.PI / 2;
    lens.position.set(x, BEAM_Y, -1.1);
    const mount = rod({ radius: 0.03, length: 0.5, material: "steel" });
    mount.position.set(x, BEAM_Y - 0.15, -1.1);
    optics.add(lens, mount);
  });
  group.add(optics);

  return group;
}

// ----------------------------------------------------------------- imaging

function buildImaging(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "imaging-system", false);
  const C = CELL.centre;

  // The imaging path: a tube up from the objective to a dichroic cube, a
  // filter and a turning mirror.
  const path = new THREE.Group();
  tagPart(path, "imaging-path", true);
  const tubeTop = DICHROIC_Y - 0.2;
  const objTop = C.y + CELL.height / 2 + 1.15;
  const tube = rod({ radius: 0.1, length: tubeTop - objTop, material: "darkSteel" });
  tube.position.set(C.x, objTop + (tubeTop - objTop) / 2, C.z);
  const cube = box(0.5, 0.5, 0.5, glassMaterial(0.5, 0xc3d8e6));
  cube.position.set(C.x, DICHROIC_Y, C.z);
  const diag = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.5), new THREE.MeshBasicMaterial({ color: 0xe8c9a0, transparent: true, opacity: 0.8, side: THREE.DoubleSide, toneMapped: false }));
  diag.rotation.y = Math.PI / 4;
  diag.rotation.x = 0;
  diag.position.set(C.x, DICHROIC_Y, C.z);
  const filterTube = rod({ radius: 0.1, length: CAMERA_Y - DICHROIC_Y - 0.9, material: "darkSteel" });
  filterTube.position.set(C.x, DICHROIC_Y + 0.25 + (CAMERA_Y - DICHROIC_Y - 0.9) / 2, C.z);
  const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 22), new THREE.MeshStandardMaterial({ color: 0xb3141d, transparent: true, opacity: 0.5, metalness: 0.2, roughness: 0.2 }));
  (filter.material as THREE.Material).userData.shared = false;
  filter.position.set(C.x, CAMERA_Y - 0.55, C.z);
  const turn = box(0.38, 0.38, 0.38, material("aluminium"));
  turn.position.set(C.x, CAMERA_Y - 0.1, C.z);
  const relay = rod({ radius: 0.09, length: 1.0, material: "darkSteel" });
  relay.rotation.z = Math.PI / 2;
  relay.position.set(C.x + 0.7, CAMERA_Y - 0.1, C.z);
  path.add(tube, cube, diag, filterTube, filter, turn, relay);
  group.add(path);

  // The sCMOS camera: a boxy head with a lens mount, at the end of the relay.
  const sc = new THREE.Group();
  tagPart(sc, "scmos-camera", true);
  const scHead = box(0.5, 0.42, 0.55, housing(0x1f4d44));
  scHead.position.set(C.x + 1.55, CAMERA_Y - 0.1, C.z);
  const scLens = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 18), material("darkSteel"));
  scLens.rotation.z = Math.PI / 2;
  scLens.position.set(C.x + 1.2, CAMERA_Y - 0.1, C.z);
  const scFins = box(0.38, 0.08, 0.5, material("aluminium"));
  scFins.position.set(C.x + 1.55, CAMERA_Y + 0.15, C.z);
  sc.add(scHead, scLens, scFins);
  group.add(sc);

  // The EMCCD: a second camera on the flip-mirror branch, to the side.
  const em = new THREE.Group();
  tagPart(em, "emccd-camera", true);
  const emHead = box(0.55, 0.45, 0.7, housing(0x3b4a1f));
  emHead.position.set(C.x - 0.1, CAMERA_Y - 0.1, C.z + 1.35);
  const emLens = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 18), material("darkSteel"));
  emLens.rotation.x = Math.PI / 2;
  emLens.position.set(C.x - 0.1, CAMERA_Y - 0.1, C.z + 0.9);
  const emRelay = rod({ radius: 0.09, length: 0.8, material: "darkSteel" });
  emRelay.rotation.x = Math.PI / 2;
  emRelay.position.set(C.x, CAMERA_Y - 0.1, C.z + 0.55);
  em.add(emHead, emLens, emRelay);
  group.add(em);
  return group;
}

// ------------------------------------------------- electronics around it

function buildControlComputer(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "control-computer", true);
  const desk = slab({ width: 1.6, height: 0.06, depth: 0.9, material: "breadboard" });
  desk.position.set(4.4, FLOOR_Y + 1.15, 3.8);
  g.add(desk);
  for (const sx of [-1, 1]) {
    const leg = slab({ width: 0.06, height: 1.1, depth: 0.8, material: "steel" });
    leg.position.set(4.4 + sx * 0.7, FLOOR_Y + 0.55, 3.8);
    g.add(leg);
  }
  const monitor = slab({ width: 0.9, height: 0.55, depth: 0.04, material: "darkSteel" });
  monitor.position.set(4.3, FLOOR_Y + 1.5, 3.65);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.47), new THREE.MeshBasicMaterial({ color: 0x1d2a33, toneMapped: false }));
  screen.position.set(4.3, FLOOR_Y + 1.5, 3.675);
  const tower = slab({ width: 0.3, height: 0.7, depth: 0.5, material: "rack" });
  tower.position.set(5.0, FLOOR_Y + 0.35, 3.8);
  g.add(monitor, screen, tower);
  return g;
}

function buildCabling(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "cabling";
  const C = CELL.centre;
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  // Coil current from its rack to the coils around the cell.
  g.add(
    cable({ points: [v(6.5, FLOOR_Y + 1.7, -0.4), v(5.0, TABLE_TOP + 0.6, -0.9), v(C.x + 1.0, C.y - 0.6, C.z - 0.9), v(C.x + 0.8, C.y - 0.85, C.z)], radius: 0.04, material: "cable" }),
    cable({ points: [v(6.2, FLOOR_Y + 1.9, -2.1), v(C.x + 1.6, TABLE_TOP + 0.4, C.z - 1.9), v(C.x + CELL.width / 2 + 1.4, C.y - 0.35, C.z + 0.3)], radius: 0.03, material: "cable" }),
    cable({ points: [v(6.2, FLOOR_Y + 1.6, 1.7), v(4.6, FLOOR_Y + 1.6, 3.2), v(4.4, FLOOR_Y + 1.2, 3.7)], radius: 0.035, material: "cable" }),
  );
  // Fibres from the laser table to the cell table.
  const outs: [number, THREE.Vector3][] = [
    [0.2, v(1.0, 0.05, 1.15)],
    [0.55, v(0.95, 0.05, 1.55)],
    [0.9, v(0.9, 0.05, 1.95)],
  ];
  for (const [z, out] of outs) {
    g.add(
      cable({
        points: [v(-0.7, TABLE_TOP + 0.12, z), v(-0.2, TABLE_TOP + 0.02, z + 0.3), v(0.5, TABLE_TOP + 0.05, out.z), v(out.x - 0.1, out.y - 0.2, out.z), out],
        radius: 0.012,
        material: "fibre",
        segments: 40,
      }),
    );
    const port = box(0.12, 0.12, 0.12, material("anodised"));
    port.position.copy(out);
    g.add(port);
  }
  return g;
}

// -------------------------------------------------------------------- beams

function buildBeams(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "beams";
  const C = CELL.centre;
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const add = (id: string, laser: LaserId, points: THREE.Vector3[], opts: { radius?: number; part?: string; level?: number } = {}) =>
    g.add(makeBeam({ id, laser, points, radius: opts.radius ?? 0.018, part: opts.part, level: opts.level }));
  const cy = C.y;

  // Cooling and repump: head, through an AOM, to a fibre coupler, then by fibre
  // to a port at the cell, where the six MOT beams are made.
  add("cool-table", "cool-780", [v(-6.6, BEAM_Y, 0.99), v(-6.6, BEAM_Y, 0.1), v(-1.5, BEAM_Y, 0.1), v(-1.5, BEAM_Y, 0.2), v(-0.8, BEAM_Y, 0.2)], { part: "laser-cooling" });
  add("repump-table", "repump-780", [v(-6.5, BEAM_Y + 0.04, 0.99), v(-6.5, BEAM_Y + 0.04, 0.3), v(-1.3, BEAM_Y + 0.04, 0.3), v(-1.3, BEAM_Y + 0.04, 0.55), v(-0.8, BEAM_Y + 0.04, 0.55)], { part: "laser-cooling", level: 0.7 });
  // The six MOT beams, drawn short around the cell.
  const motPart = "laser-cooling";
  add("mot-xm", "cool-780", [v(1.0, cy, 1.15), v(1.0, cy, 0.0), v(C.x, cy, 0.0)], { part: motPart });
  add("mot-xp", "cool-780", [v(C.x + 1.9, cy, 0.0), v(C.x, cy, 0.0)], { part: motPart });
  add("mot-zm", "cool-780", [v(C.x, cy, -1.5), v(C.x, cy, 0.0)], { part: motPart });
  add("mot-zp", "cool-780", [v(C.x, cy, 1.5), v(C.x, cy, 0.0)], { part: motPart });
  add("mot-ym", "cool-780", [v(C.x - 0.7, cy - 1.1, 0.35), v(C.x, cy, 0.0)], { part: motPart });
  add("mot-yp", "cool-780", [v(C.x + 0.7, cy + 1.0, -0.35), v(C.x, cy, 0.0)], { part: motPart });

  // D1: through the same fibre path, drawn faint along the cooling beam.
  add("d1-table", "d1-795", [v(-5.3, BEAM_Y, 0.99), v(-5.3, BEAM_Y, 0.4), v(-1.1, BEAM_Y, 0.4), v(-1.1, BEAM_Y, 0.9), v(-0.8, BEAM_Y, 0.9)], { part: "laser-d1" });
  add("d1-cell", "d1-795", [v(0.9, cy, 1.95), v(0.9, cy, 0.0), v(C.x, cy, 0.0)], { part: "laser-d1", level: 0.5 });

  // Tweezer: head, through the SLM and AODs, a telescope, up a periscope and
  // into the objective through the dichroic.
  add("tweezer-table", "tweezer-850", [v(-6.4 + 0.76, BEAM_Y, -1.3), v(-2.4, BEAM_Y, -1.3), v(-2.4, BEAM_Y, -0.55), v(-1.5, BEAM_Y, -0.55), v(-1.5, BEAM_Y, -1.1), v(-0.4, BEAM_Y, -1.1), v(-0.4, DICHROIC_Y, -1.1)], { radius: 0.02, part: "laser-tweezer" });
  add("tweezer-cell", "tweezer-850", [v(-0.4, DICHROIC_Y, -1.1), v(C.x, DICHROIC_Y, C.z), v(C.x, C.y + CELL.height / 2 + 0.2, C.z), v(C.x, C.y, C.z)], { radius: 0.025, part: "tweezer-objective" });

  // Rydberg lasers: free-space beams that cross the cell on a diagonal in opposite directions.
  const d = v(1, 0, 1).normalize();
  const from = (s: number, dy = 0) => v(C.x - d.x * s, cy + dy, C.z - d.z * s);
  add("ryd-lower-table", "ryd-780", [v(-3.9, BEAM_Y, 0.99), v(-3.9, BEAM_Y, 0.66), v(-0.2, BEAM_Y, 0.66), v(-0.2, cy + 0.04, 0.66), v(-0.2, cy + 0.04, -1.9)], { part: "laser-rydberg-lower" });
  add("ryd-lower-cell", "ryd-780", [from(2.1, 0.04), from(-2.1, 0.04)], { part: "laser-rydberg-lower" });
  add("ryd-upper-table", "ryd-480", [v(-4.3 + 0.6, BEAM_Y, -1.3), v(-0.3, BEAM_Y, -1.3), v(-0.3, cy - 0.04, -1.3), v(-0.3, cy - 0.04, 2.3)], { part: "laser-rydberg-upper" });
  add("ryd-upper-cell", "ryd-480", [from(-2.1, -0.04), from(2.1, -0.04)], { part: "laser-rydberg-upper" });

  // Microwave field from the antenna, a ribbon into the cell.
  add("microwave", "microwave", [v(C.x + CELL.width / 2 + 0.9, C.y - 0.35, C.z + 0.3), v(C.x, C.y, C.z)], { radius: 0.12, part: "microwave-antenna" });

  // The RF drive of the AODs: a ribbon from the rack to the deflectors.
  add("rf-aod", "rf-aod", [v(6.2, FLOOR_Y + 1.0, -2.1), v(2.0, TABLE_TOP + 0.5, -2.2), v(-1.2, TABLE_TOP + 0.4, -1.5)], { radius: 0.06, part: "rf-drivers", level: 0.7 });

  // Fluorescence on its way up to the cameras.
  add("fluor", "image-780", [v(C.x, C.y, C.z), v(C.x, CAMERA_Y - 0.1, C.z), v(C.x + 1.55, CAMERA_Y - 0.1, C.z)], { radius: 0.03, part: "imaging-path", level: 0.55 });
  return g;
}
