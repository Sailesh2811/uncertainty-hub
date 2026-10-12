import type { StageId } from "./schema";

/**
 * The simulation tabs, as data: which stage each belongs to and what it is
 * called. The dock shows the tabs of the current stage; the glossary, search
 * and sequences refer to a tab by id.
 */
export type SimTab = {
  id: string;
  label: string;
  /** One line shown under the tab when it is open. */
  blurb: string;
  stages: StageId[];
};

export const SIM_TABS: SimTab[] = [
  { id: "circuit", label: "Circuit", blurb: "Compose a circuit, compile it to native gates and run it with the current error budget.", stages: ["lab", "chain", "qccd"] },
  { id: "budget", label: "Error budget", blurb: "What limits a two-qubit gate, with every noise source on a slider.", stages: ["lab", "chain", "atom"] },
  { id: "readout", label: "Readout", blurb: "Photon counts for a bright and a dark ion, the threshold and the detection error.", stages: ["lab", "chain", "atom"] },
  { id: "pressure", label: "Vacuum", blurb: "Collision rate against pressure, and the optional cryogenic variant.", stages: ["lab", "vacuum"] },
  { id: "trap", label: "Paul trap", blurb: "The Mathieu stability diagram, the secular frequency and the ion's trajectory.", stages: ["vacuum", "trap"] },
  { id: "potential", label: "Potentials", blurb: "The pseudopotential and the axial well from the electrode voltages.", stages: ["trap", "qccd"] },
  { id: "shuttle", label: "Shuttling", blurb: "DC waveforms, transport heating and sympathetic cooling.", stages: ["trap", "qccd"] },
  { id: "chain", label: "Chain modes", blurb: "Crystal positions, normal modes and the zigzag transition.", stages: ["chain"] },
  { id: "cooling", label: "Cooling", blurb: "Doppler, sideband and EIT cooling of the chain.", stages: ["chain", "atom"] },
  { id: "gate", label: "MS gate", blurb: "The Molmer-Sorensen gate on two ions: phase-space loops, populations and fidelity.", stages: ["chain"] },
  { id: "qubit", label: "Qubit control", blurb: "Rabi oscillations on the Bloch sphere, Ramsey fringes and spin echo.", stages: ["chain", "atom"] },
  { id: "levels", label: "Levels", blurb: "The energy levels and laser transitions of the chosen species.", stages: ["atom", "chain"] },
];

export const simTab = (id: string | null) => SIM_TABS.find((t) => t.id === id) ?? null;

/** The tab a stage opens on. */
export const defaultTab = (stage: StageId): string => {
  switch (stage) {
    case "lab":
      return "circuit";
    case "vacuum":
      return "pressure";
    case "trap":
      return "trap";
    case "qccd":
      return "shuttle";
    case "chain":
      return "chain";
    case "atom":
      return "levels";
  }
};
