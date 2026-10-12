import type { Sequence } from "./types";

/**
 * "Go deeper" — the scale ladder as a guided descent.
 *
 * The same journey is available by pressing "Go inside" on any component that
 * declares a stage below it. This exists because the descent is the least
 * discoverable thing in the product: nothing about a machine tells you that
 * you can travel nine orders of magnitude into it.
 */
export const DEEPER: Sequence = {
  id: "deeper",
  title: "Go deeper",
  subtitle: "Nine orders of magnitude, one continuous journey",
  steps: [
    {
      id: "d1",
      stage: "machine",
      component: "cryostat",
      title: "The machine · ~2 m",
      body: "Start with the whole installation. From here every step magnifies the view, and the scale readout on the left states by how much.",
    },
    {
      id: "d2",
      stage: "package",
      component: "package-body",
      title: "The package · ~4 cm · ×30",
      body: "Inside the shield beneath the coldest plate: a machined microwave enclosure holding the chip. The proxy you were looking at a moment ago is now the whole frame.",
    },
    {
      id: "d3",
      stage: "chip",
      component: "chip-qubits",
      title: "The chip · ~8 mm · ×150",
      body: "A lattice of transmons on a silicon substrate, each with its own readout resonator, tied together by couplers.",
    },
    {
      id: "d4",
      stage: "transmon",
      component: "shunt-capacitor",
      title: "One transmon · ~300 µm · ×6 000",
      body: "Nearly all capacitor. The two large pads set the charging energy; everything quantum depends on the speck bridging them.",
    },
    {
      id: "d5",
      stage: "junction",
      component: "tunnel-barrier",
      title: "The junction · ~100 nm · ×15 000 000",
      body: "Superconductor, a nanometre or two of oxide, superconductor. Cooper pairs tunnel across coherently, and that is where the qubit comes from.",
    },
  ],
};
