import type { StageId } from "@lab-na/data/schema";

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
  { id: "circuit", label: "Circuit", blurb: "Compose a circuit, compile it to a zone-aware schedule and run it with the current error budget.", stages: ["lab", "array", "zones"] },
  { id: "budget", label: "Error budget", blurb: "What limits a CZ gate and a circuit: gate, loss and readout terms with every noise source on a slider.", stages: ["lab", "zones", "array", "atom"] },
  { id: "scaling", label: "Scaling", blurb: "Array size against laser power, field of view, SLM and AOD limits, and rearrangement time.", stages: ["lab", "zones"] },
  { id: "pressure", label: "Vacuum", blurb: "Atom lifetime against pressure and trap depth, and the optional 4 K cell.", stages: ["lab", "vacuum"] },
  { id: "mot", label: "MOT and cooling", blurb: "Capture velocity, loading, cloud size and the temperature through MOT, compressed MOT and sub-Doppler cooling.", stages: ["vacuum", "mot"] },
  { id: "tweezer", label: "Tweezer optics", blurb: "The Gaussian focus, trap depth, frequencies, scattering and the SLM or AOD that makes the array.", stages: ["mot", "array"] },
  { id: "loading", label: "Loading", blurb: "Stochastic loading with collisional blockade, and the fill fraction it converges to.", stages: ["mot", "array"] },
  { id: "rearrange", label: "Rearrangement", blurb: "Plan, move and count: greedy, Hungarian and auction planners, move counts, time and defect-free probability.", stages: ["array", "zones"] },
  { id: "rydberg", label: "Rydberg physics", blurb: "C6, the blockade radius, the lifetime and the two-photon drive, against n and the Rabi frequency.", stages: ["array", "atom"] },
  { id: "blockade", label: "Many-body", blurb: "Collective Rabi oscillations, blockade against antiblockade and the Rydberg density over the array.", stages: ["array"] },
  { id: "gate", label: "CZ gate", blurb: "Time-optimal and three-pulse CZ gates: populations, conditional phase and fidelity against finite blockade, decay and noise.", stages: ["array", "zones", "atom"] },
  { id: "analog", label: "Analog mode", blurb: "Programmable Omega(t) and Delta(t) sweeps: Z2 order and maximum independent set, with the measured bitstrings.", stages: ["array"] },
  { id: "qubit", label: "Qubit control", blurb: "Rabi oscillations on the Bloch sphere, Ramsey fringes and spin echo, with the light shift and field noise.", stages: ["array", "atom"] },
  { id: "readout", label: "Imaging", blurb: "Photon counts for an atom and an empty site, the threshold, survival and state-selective readout.", stages: ["lab", "array", "zones", "atom"] },
  { id: "levels", label: "Levels", blurb: "The energy levels and laser transitions of the chosen species, with the Rydberg ladder.", stages: ["atom", "mot"] },
];

export const simTab = (id: string | null) => SIM_TABS.find((t) => t.id === id) ?? null;

/** The tab a stage opens on. */
export const defaultTab = (stage: StageId): string => {
  switch (stage) {
    case "lab":
      return "circuit";
    case "vacuum":
      return "pressure";
    case "mot":
      return "mot";
    case "array":
      return "tweezer";
    case "zones":
      return "circuit";
    case "atom":
      return "levels";
  }
};
