import * as THREE from "three";
import { tagPart } from "@lab-sc/engine/PartRegistry";
import { slab, trace } from "../primitives";
import { CHIP_SPEC as S } from "../specs/quantum.spec";

/**
 * The quantum chip stage: a lattice of transmons on a silicon substrate, each
 * with its own readout resonator, tied together by couplers and read out
 * through a shared feedline.
 *
 * Connectivity is a design choice, not a law. A square lattice is used here
 * because it is the clearest way to show nearest-neighbour coupling and maps
 * onto surface-code style layouts; heavy-hex and other topologies are equally
 * real, and the accompanying text says so.
 */
export function buildChip(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "chip-assembly", false);

  const substrate = slab({ ...S.substrate, material: "silicon" });
  tagPart(substrate, "chip-substrate", true);
  root.add(substrate);

  const surface = S.substrate.height / 2;
  const span = (S.lattice.columns - 1) * S.lattice.pitch;
  const originX = -span / 2;
  const originZ = -((S.lattice.rows - 1) * S.lattice.pitch) / 2;

  const qubits = new THREE.Group();
  tagPart(qubits, "chip-qubits", true);
  const resonators = new THREE.Group();
  tagPart(resonators, "chip-resonators", true);
  const couplers = new THREE.Group();
  tagPart(couplers, "chip-couplers", true);

  for (let row = 0; row < S.lattice.rows; row += 1) {
    for (let col = 0; col < S.lattice.columns; col += 1) {
      const x = originX + col * S.lattice.pitch;
      const z = originZ + row * S.lattice.pitch;
      const index = row * S.lattice.columns + col;

      // The transmon's shunt capacitor, seen from above as a cross-shaped pad.
      const qubit = crossPad(S.qubitPad, surface + 0.004);
      qubit.position.set(x, 0, z);
      qubit.name = `qubit-${index}`;
      // One qubit is the descent target — the transmon stage grows out of it.
      if (index === 5) {
        tagPart(qubit, "transmon-cell", true);
        qubit.userData.descentProxy = "transmon";
      }
      qubits.add(qubit);

      // Readout resonator: a meandered line whose length sets its frequency.
      const resonator = meander({
        length: S.resonatorLength,
        width: 0.038,
        turns: 4,
        y: surface,
      });
      resonator.position.set(x + S.qubitPad * 0.95, 0, z - S.qubitPad * 0.62);
      resonators.add(resonator);

      // Couplers to the right and below, giving nearest-neighbour connectivity.
      if (col < S.lattice.columns - 1) {
        couplers.add(link(x, z, x + S.lattice.pitch, z, surface));
      }
      if (row < S.lattice.rows - 1) {
        couplers.add(link(x, z, x, z + S.lattice.pitch, surface));
      }
    }
  }

  root.add(qubits, resonators, couplers);
  root.add(buildFeedline(surface));
  return root;
}

/** A cross-shaped shunt pad, the familiar transmon footprint. */
function crossPad(size: number, y: number): THREE.Group {
  const group = new THREE.Group();
  const arm = size * 0.34;
  const horizontal = trace({ width: size, depth: arm, material: "niobium", y });
  const vertical = trace({ width: arm, depth: size, material: "niobium", y });
  group.add(horizontal, vertical);
  return group;
}

/**
 * A meandered coplanar line — long electrical length in a small footprint.
 *
 * Straight runs stacked along z, joined alternately at the right and left ends
 * so the path is genuinely continuous. The folding is not decorative: resonant
 * frequency is set by electrical length, and this is how several millimetres
 * of line fits beside the qubit it reads.
 */
function meander(options: { length: number; width: number; turns: number; y: number }): THREE.Group {
  const group = new THREE.Group();
  const pitch = options.width * 3;
  for (let i = 0; i < options.turns; i += 1) {
    const run = trace({
      width: options.length,
      depth: options.width,
      material: "niobium",
      y: options.y,
    });
    run.position.z = i * pitch;
    group.add(run);

    if (i === options.turns - 1) continue;
    const link = trace({
      width: options.width,
      depth: pitch,
      material: "niobium",
      y: options.y,
    });
    link.position.set(
      (i % 2 === 0 ? 1 : -1) * (options.length / 2 - options.width / 2),
      0,
      i * pitch + pitch / 2,
    );
    group.add(link);
  }
  return group;
}

/** A coupling element between two lattice sites. */
function link(x1: number, z1: number, x2: number, z2: number, y: number): THREE.Mesh {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const length = Math.hypot(dx, dz) * 0.52;
  const bar = trace({ width: length, depth: 0.045, material: "niobium", y: y + 0.002 });
  bar.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
  bar.rotation.y = -Math.atan2(dz, dx);
  return bar;
}

/** The shared readout feedline every resonator couples to. */
function buildFeedline(surface: number): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "chip-feedline", true);
  const line = trace({
    width: S.substrate.width * 0.92,
    depth: S.feedline.width,
    material: "aluminiumFilm",
    y: surface + 0.005,
  });
  line.position.z = S.substrate.depth * 0.42;
  group.add(line);

  // Launch pads at each end, where wirebonds land.
  for (const sign of [-1, 1]) {
    const pad = slab({ width: 0.24, depth: 0.24, height: 0.02, material: "aluminiumFilm" });
    pad.position.set(sign * S.substrate.width * 0.45, surface + 0.01, S.substrate.depth * 0.42);
    group.add(pad);
  }
  return group;
}

export function CHIP_HOME() {
  return {
    position: new THREE.Vector3(3.2, 5.8, 5.6),
    target: new THREE.Vector3(0, 0, 0),
  };
}

