import * as THREE from "three";
import { tagPart } from "@lab-sc/engine/PartRegistry";
import { glowMaterial, material } from "../materials";
import { slab, trace } from "../primitives";
import { TRANSMON_SPEC as S } from "../specs/quantum.spec";

/**
 * A single transmon qubit, magnified.
 *
 * The layout says the physics: two large superconducting pads form the shunt
 * capacitance that sets the charging energy E_C, and the whole quantum
 * behaviour hangs on the almost invisible junction bridging them, which sets
 * the Josephson energy E_J. The visual disproportion — enormous pads, a
 * speck of a junction — is not a drawing artefact. It is the design.
 */
export function buildTransmon(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "transmon-assembly", false);

  const substrate = slab({ ...S.substrate, material: "silicon" });
  tagPart(substrate, "transmon-substrate", true);
  root.add(substrate);

  const surface = S.substrate.height / 2 + 0.006;

  // The two shunt pads. Together they are the capacitor that makes this a
  // transmon rather than a charge qubit.
  const pads = new THREE.Group();
  tagPart(pads, "shunt-capacitor", true);
  for (const sign of [-1, 1]) {
    const pad = trace({
      width: S.pad.width,
      depth: S.pad.depth,
      material: "aluminiumFilm",
      y: surface,
    });
    pad.position.x = sign * (S.pad.width / 2 + S.pad.gap / 2);
    pads.add(pad);
  }
  root.add(pads);

  // The junction: two thin leads reaching in, bridged by an oxide-coloured
  // island. Deliberately tiny relative to the pads.
  const junction = new THREE.Group();
  tagPart(junction, "josephson-junction", true);
  junction.userData.descentProxy = "junction";
  for (const sign of [-1, 1]) {
    const lead = trace({
      width: S.pad.gap * 0.45,
      depth: S.junctionSize * 0.55,
      material: "aluminiumFilm",
      y: surface + 0.002,
    });
    lead.position.x = sign * S.pad.gap * 0.28;
    junction.add(lead);
  }
  const barrier = new THREE.Mesh(
    new THREE.BoxGeometry(S.junctionSize * 0.45, 0.02, S.junctionSize * 0.7),
    material("oxide"),
  );
  barrier.position.y = surface + 0.006;
  junction.add(barrier);

  // A faint marker so a feature this small is findable at this magnification.
  const flag = new THREE.Mesh(
    new THREE.RingGeometry(S.junctionSize * 1.5, S.junctionSize * 1.8, 24),
    glowMaterial("#9d8cf5", 0.5),
  );
  flag.rotation.x = -Math.PI / 2;
  flag.position.y = surface + 0.01;
  junction.add(flag);
  root.add(junction);

  root.add(buildResonator(surface));
  root.add(buildDriveLine(surface));
  return root;
}

/**
 * The readout resonator, capacitively coupled to one pad. Its frequency shifts
 * with the qubit state — that shift is the entire readout mechanism.
 */
function buildResonator(surface: number): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "readout-resonator", true);
  // Runs along z, folded alternately top and bottom — a continuous path, not
  // a stack of disconnected bars.
  const span = S.resonator.length;
  const pitch = S.resonator.trace * 4;

  for (let i = 0; i < S.resonator.turns; i += 1) {
    const run = trace({
      width: S.resonator.trace,
      depth: span,
      material: "niobium",
      y: surface,
    });
    run.position.set(S.resonator.x + i * pitch, 0, 0);
    group.add(run);

    if (i === S.resonator.turns - 1) continue;
    const link = trace({
      width: pitch,
      depth: S.resonator.trace,
      material: "niobium",
      y: surface,
    });
    link.position.set(
      S.resonator.x + i * pitch + pitch / 2,
      0,
      (i % 2 === 0 ? 1 : -1) * (span / 2 - S.resonator.trace / 2),
    );
    group.add(link);
  }

  // The coupling capacitor: a deliberate small gap, not a connection.
  const couplingPad = trace({
    width: S.resonator.trace * 3,
    depth: S.pad.depth * 0.5,
    material: "niobium",
    y: surface,
  });
  couplingPad.position.set(S.resonator.x - S.resonator.trace * 4, 0, 0);
  group.add(couplingPad);

  return group;
}

/** The line that delivers the control pulse. */
function buildDriveLine(surface: number): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "drive-line", true);
  const line = trace({
    width: S.driveLine.trace,
    depth: S.substrate.depth * 0.8,
    material: "aluminiumFilm",
    y: surface,
  });
  line.position.x = S.driveLine.x;
  group.add(line);

  const coupler = trace({
    width: S.driveLine.trace * 6,
    depth: S.driveLine.trace,
    material: "aluminiumFilm",
    y: surface,
  });
  coupler.position.set(S.driveLine.x + S.driveLine.trace * 3, 0, 0);
  group.add(coupler);
  return group;
}

export function TRANSMON_HOME() {
  return {
    position: new THREE.Vector3(2.6, 7.4, 8.2),
    target: new THREE.Vector3(0, 0, 0),
  };
}
