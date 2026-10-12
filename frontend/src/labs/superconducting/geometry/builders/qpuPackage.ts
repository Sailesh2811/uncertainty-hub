import * as THREE from "three";
import { tagPart } from "@lab-sc/engine/PartRegistry";
import { material } from "../materials";
import { inlineBlock, ringArray, slab, wirebond } from "../primitives";
import { PACKAGE_SPEC as S } from "../specs/quantum.spec";

/**
 * The processor package stage.
 *
 * This is what the user arrives at after descending from the machine: the
 * gold-plated enclosure that was a small proxy hanging under the mixing
 * chamber plate, now filling the frame. Its lid lifts, its interposer lifts,
 * and the chip is revealed in its well — which is the moment the next descent
 * grows out of.
 */
export function buildPackage(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "package-assembly", false);

  const body = slab({ ...S.body, material: "goldCopper" });
  tagPart(body, "package-body", true);
  root.add(body);

  // A recessed cavity, so the chip visibly sits inside the box rather than
  // on top of it.
  const cavity = slab({
    width: S.body.width * 0.62,
    depth: S.body.depth * 0.62,
    height: 0.24,
    material: "copper",
  });
  cavity.position.y = S.body.height / 2 - 0.06;
  cavity.name = "package-cavity";
  root.add(cavity);

  const lid = slab({ width: S.lid.width, depth: S.lid.depth, height: S.lid.height, material: "goldCopper" });
  lid.position.y = S.lid.y;
  tagPart(lid, "package-lid", true);
  root.add(lid);

  const interposer = slab({ ...S.interposer, material: "pcb" });
  interposer.position.y = S.interposer.y;
  tagPart(interposer, "package-interposer", true);
  root.add(interposer);

  // Launcher pads around the interposer edge — where coax meets the board.
  for (const pad of ringArray(12, S.interposer.width * 0.42, () =>
    inlineBlock({ length: 0.05, radius: 0.07, material: "aluminiumFilm" }),
  )) {
    pad.position.y += S.interposer.y + 0.07;
    interposer.parent?.add(pad);
  }

  const chip = slab({ ...S.chipWell, material: "silicon" });
  chip.position.y = S.chipWell.y;
  tagPart(chip, "quantum-chip", true);
  // The proxy the next descent match-cuts out of.
  chip.userData.descentProxy = "chip";
  root.add(chip);

  root.add(buildWirebonds());
  root.add(buildConnectors());

  return root;
}

/**
 * Wirebonds from the chip's edge pads to the interposer.
 *
 * They are not decoration: bond placement controls the ground return path,
 * and poorly bonded chips develop spurious modes that degrade coherence.
 */
function buildWirebonds(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "wirebonds", true);
  const half = S.chipWell.width / 2;
  const outer = S.interposer.width / 2 - 0.12;
  const top = S.chipWell.y + S.chipWell.height / 2;
  const land = S.interposer.y + S.interposer.height / 2;

  for (let side = 0; side < 4; side += 1) {
    const angle = (side / 4) * Math.PI * 2;
    const nx = Math.cos(angle);
    const nz = Math.sin(angle);
    for (let i = 0; i < S.wirebonds.perSide; i += 1) {
      const t = (i + 0.5) / S.wirebonds.perSide - 0.5;
      const tx = -nz * t * S.chipWell.width * 0.8;
      const tz = nx * t * S.chipWell.width * 0.8;
      const from = new THREE.Vector3(nx * half + tx, top, nz * half + tz);
      const to = new THREE.Vector3(nx * outer + tx, land, nz * outer + tz);
      group.add(wirebond(from, to, S.wirebonds.rise));
    }
  }
  return group;
}

/** Coaxial connectors entering the package wall. */
function buildConnectors(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "package-connectors", true);

  for (let i = 0; i < S.connectors.count; i += 1) {
    const angle = (i / S.connectors.count) * Math.PI * 2 + Math.PI / 8;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(S.connectors.bore * 1.7, S.connectors.bore * 1.7, S.connectors.length, 14),
      material("steel"),
    );
    body.rotation.z = Math.PI / 2;
    body.rotation.y = -angle;
    body.position.set(
      Math.cos(angle) * S.connectors.radius,
      0.05,
      Math.sin(angle) * S.connectors.radius,
    );
    group.add(body);
  }
  return group;
}

/** Establishing view for this stage. */
export function PACKAGE_HOME() {
  return {
    position: new THREE.Vector3(4.2, 3.4, 5.6),
    target: new THREE.Vector3(0, 0.2, 0),
  };
}
