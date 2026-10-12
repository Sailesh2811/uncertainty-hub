import type { ComponentId } from "@lab-na/data/schema";

/**
 * The system stack, from a person to a qubit and back.
 *
 * A neutral atom computer is not a tweezer array. This is the compact
 * statement of that: every layer of the abstraction has a physical address in
 * the machine, and clicking one takes you to the hardware that implements it.
 *
 * `returns` marks the layers on the measurement path back out, so the stack
 * reads as a loop rather than a one-way descent.
 */
export type StackLayer = {
  id: string;
  label: string;
  note: string;
  /** The component in the model that implements this layer. */
  component: ComponentId | null;
  domain: "software" | "electronics" | "optics" | "atom";
  returns?: boolean;
};

export const STACK: StackLayer[] = [
  {
    id: "user",
    label: "User",
    note: "Someone with a problem, who mostly should not have to think about any of this.",
    component: null,
    domain: "software",
  },
  {
    id: "circuit",
    label: "Circuit",
    note: "The problem becomes a list of gates on named qubits. On a neutral atom machine any two qubits can interact, because atoms can be moved next to each other.",
    component: "control-computer",
    domain: "software",
  },
  {
    id: "compiler",
    label: "Compiler",
    note: "Gates become the native set: single-qubit rotations, CZ and CCZ. Then a zone-aware schedule: which atoms move to the entangling zone, which pairs run in parallel, and when to measure.",
    component: "control-computer",
    domain: "software",
  },
  {
    id: "schedule",
    label: "Pulse schedule",
    note: "Each event gets a start time, a duration, a beam or a tone, and a place. The FPGA releases them with nanosecond timing.",
    component: "fpga-control",
    domain: "electronics",
  },
  {
    id: "waveforms",
    label: "Waveform generators",
    note: "The arbitrary waveform generator makes sums of tens of RF tones near 80 MHz. Each tone is one tweezer, and sweeping it moves the atom.",
    component: "awg",
    domain: "electronics",
  },
  {
    id: "modulators",
    label: "Modulators and deflectors",
    note: "Acousto-optic devices switch, shift and steer the light: AOMs for pulses, AODs for moving tweezers and steering a beam to one atom.",
    component: "aod-unit",
    domain: "optics",
  },
  {
    id: "delivery",
    label: "Beam delivery",
    note: "Fibers and free-space paths carry the light to the cell. A high-NA objective focuses the tweezers to under a micrometer and the Rydberg beams cover the entangling zone.",
    component: "tweezer-objective",
    domain: "optics",
  },
  {
    id: "atoms",
    label: "The atom array",
    note: "The light changes the internal state of the atoms, and a global Rydberg pulse entangles the pairs that are inside the blockade radius.",
    component: "trapped-atoms",
    domain: "atom",
  },
  {
    id: "fluorescence",
    label: "Fluorescence",
    note: "To read out, imaging light makes each atom that is present scatter photons. An atom that was pushed out or lost scatters none.",
    component: "fluorescence-light",
    domain: "atom",
    returns: true,
  },
  {
    id: "detection",
    label: "Photon counting",
    note: "The objective collects a few percent of the photons onto a camera, which counts them at every site at once.",
    component: "scmos-camera",
    domain: "optics",
    returns: true,
  },
  {
    id: "threshold",
    label: "Threshold",
    note: "Counts above a threshold mean an atom is present, below it the site is empty. The overlap of the two count distributions sets the readout error.",
    component: "fpga-control",
    domain: "electronics",
    returns: true,
  },
  {
    id: "result",
    label: "Result",
    note: "Many repeated runs build a histogram of bitstrings, which the application turns back into an answer.",
    component: "control-computer",
    domain: "software",
    returns: true,
  },
];
