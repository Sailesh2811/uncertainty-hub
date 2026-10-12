/**
 * Dimensioned specs for the stages below the machine.
 *
 * Each stage is authored in its own normalised space rather than at true
 * relative scale. That is a deliberate, necessary choice: the span from the
 * cryostat (~2 m) to a tunnel barrier (~1 nm) is about 10⁹, and float32 depth
 * precision fails long before that. Stages are joined by a match-cut instead —
 * see StageManager — and the real ratio is reported honestly in the scale
 * ladder rather than faked in the geometry.
 *
 * What one scene unit means in each stage lives in `data/stages.ts` alongside
 * the rest of the ladder, so the magnification readout and the stage tree
 * cannot drift apart.
 */

/** Processor package: lid, body, PCB interposer, chip well, connectors. */
export const PACKAGE_SPEC = {
  body: { width: 3.2, depth: 3.2, height: 0.42 },
  lid: { width: 3.2, depth: 3.2, height: 0.28, y: 0.66 },
  interposer: { width: 2.4, depth: 2.4, height: 0.09, y: 0.28 },
  chipWell: { width: 1.5, depth: 1.5, height: 0.05, y: 0.36 },
  connectors: { count: 8, radius: 1.72, length: 0.5, bore: 0.09 },
  wirebonds: { perSide: 5, rise: 0.14 },
};

/**
 * Quantum chip. A square lattice is the clearest teaching layout and matches
 * several real surface-code processors, but connectivity is very much a design
 * choice — heavy-hex and other topologies are equally real, and the UI says so.
 */
export const CHIP_SPEC = {
  substrate: { width: 4.4, depth: 4.4, height: 0.12 },
  lattice: { columns: 4, rows: 4, pitch: 0.92 },
  qubitPad: 0.3,
  resonatorLength: 0.62,
  feedline: { width: 0.055, y: 0.075 },
};

/**
 * A single transmon: two large shunt capacitor pads bridged by a tiny junction,
 * with a readout resonator coupled alongside and a drive line approaching.
 */
export const TRANSMON_SPEC = {
  substrate: { width: 6.2, depth: 6.2, height: 0.2 },
  pad: { width: 1.9, depth: 2.4, gap: 0.5, y: 0.115 },
  junctionSize: 0.13,
  resonator: { turns: 5, length: 3.4, x: 2.1, trace: 0.075 },
  driveLine: { x: -2.5, trace: 0.09 },
};

/**
 * The junction, magnified until the tunnel barrier is visible.
 *
 * Superconductor / insulator / superconductor. In aluminium junctions the
 * barrier is amorphous AlOx, on the order of one to two nanometres — thin
 * enough that Cooper pairs tunnel coherently across it.
 */
export const JUNCTION_SPEC = {
  electrode: { width: 5.0, depth: 3.0, height: 0.9 },
  /** Exaggerated relative to the electrodes so the barrier is visible at all. */
  barrier: { height: 0.34 },
  barrierTrueThickness: "~1 to 2 nm",
  latticePoints: 340,
};
