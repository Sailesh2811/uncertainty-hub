import type { ComponentId } from "./schema";

/**
 * The system stack, from a person to a qubit and back.
 *
 * A trapped-ion computer is not a trap. This is the compact statement of
 * that: every layer of the abstraction has a physical address in the machine,
 * and clicking one takes you to the hardware that implements it.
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
  domain: "software" | "electronics" | "optics" | "ion";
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
    note: "The problem becomes a list of gates on named qubits. On an ion chain any qubit can interact with any other.",
    component: "control-computer",
    domain: "software",
  },
  {
    id: "compiler",
    label: "Compiler",
    note: "Gates are rewritten into the native set: single-qubit rotations, free virtual Z rotations and the two-qubit Molmer-Sorensen gate.",
    component: "control-computer",
    domain: "software",
  },
  {
    id: "schedule",
    label: "Pulse schedule",
    note: "Each native gate becomes a pulse with a start time, a duration, a frequency and a phase, and the beam that carries it.",
    component: "fpga-control",
    domain: "electronics",
  },
  {
    id: "waveforms",
    label: "Waveform generators",
    note: "The FPGA releases timed commands. Arbitrary waveform generators turn them into RF tones of a few tens to a few hundred MHz.",
    component: "awg",
    domain: "electronics",
  },
  {
    id: "modulators",
    label: "Modulators and deflectors",
    note: "The RF tones switch, shift and steer the laser light in acousto-optic devices, one tone per addressed ion.",
    component: "aod-unit",
    domain: "optics",
  },
  {
    id: "delivery",
    label: "Beam delivery",
    note: "Fibers carry the light to the chamber. A lens focuses it to a spot of a micrometer or two on one ion.",
    component: "addressing-optics",
    domain: "optics",
  },
  {
    id: "ions",
    label: "The ion chain",
    note: "The light changes the internal state of one ion and, for two-qubit gates, kicks the shared motion of the chain.",
    component: "ion-chain",
    domain: "ion",
  },
  {
    id: "fluorescence",
    label: "Fluorescence",
    note: "To read out, detection light makes the bright state scatter photons and leaves the dark state dark.",
    component: "collection-optics",
    domain: "ion",
    returns: true,
  },
  {
    id: "detection",
    label: "Photon counting",
    note: "An objective collects a few percent of the photons onto a photomultiplier or a camera, which counts them.",
    component: "pmt-array",
    domain: "optics",
    returns: true,
  },
  {
    id: "threshold",
    label: "Threshold",
    note: "Counts above a threshold are called bright, below it dark. Overlap of the two count distributions sets the readout error.",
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
