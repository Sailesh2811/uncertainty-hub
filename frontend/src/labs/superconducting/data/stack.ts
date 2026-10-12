import type { ComponentId } from "./schema";

/**
 * The system stack, from a person to a qubit and back.
 *
 * The brief this platform answers makes one point repeatedly: a quantum
 * computer is not a QPU. This is the compact statement of that — every layer
 * of the abstraction has a physical address in the machine, and clicking one
 * takes you to the hardware that implements it.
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
  domain: "software" | "electronics" | "cryogenic" | "quantum";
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
    id: "application",
    label: "Application",
    note: "A chemistry, optimisation or simulation problem expressed in its own terms.",
    component: null,
    domain: "software",
  },
  {
    id: "software",
    label: "Quantum software",
    note: "The problem becomes an algorithm and then a circuit: gates acting on qubits.",
    component: "control-server",
    domain: "software",
  },
  {
    id: "compiler",
    label: "Compiler",
    note: "The circuit is mapped onto this processor's real connectivity and native gate set.",
    component: "control-server",
    domain: "software",
  },
  {
    id: "pulse",
    label: "Pulse / control layer",
    note: "Each gate becomes a shaped waveform with a calibrated amplitude, duration and phase.",
    component: "awg-dac",
    domain: "electronics",
  },
  {
    id: "instruments",
    label: "Control electronics",
    note: "Waveform generators, mixers and an FPGA turn that schedule into real microwaves.",
    component: "control-electronics",
    domain: "electronics",
  },
  {
    id: "wiring",
    label: "Cryogenic wiring",
    note: "Coaxial lines carry the pulse down, attenuated and thermalised at every stage.",
    component: "cryogenic-wiring",
    domain: "cryogenic",
  },
  {
    id: "cryogenics",
    label: "Cryogenic system",
    note: "The refrigerator holds the processor near 10 mK so the circuit is superconducting and quiet.",
    component: "cryostat",
    domain: "cryogenic",
  },
  {
    id: "qpu",
    label: "Quantum processor",
    note: "The pulse drives a transmon. This is the only layer where anything quantum happens.",
    component: "transmon-cell",
    domain: "quantum",
  },
  {
    id: "readout",
    label: "Readout",
    note: "A resonator beside the qubit is probed; its frequency shift carries the state.",
    component: "readout-resonator",
    domain: "quantum",
    returns: true,
  },
  {
    id: "amplification",
    label: "Cryogenic amplification",
    note: "A signal of a few photons is amplified (quietest stage first) on its way out.",
    component: "stage-4k",
    domain: "cryogenic",
    returns: true,
  },
  {
    id: "digitisation",
    label: "Readout electronics",
    note: "Down-converted, sampled, integrated and thresholded into one classical bit.",
    component: "readout-electronics",
    domain: "electronics",
    returns: true,
  },
  {
    id: "classical",
    label: "Classical compute",
    note: "Many shots are aggregated into a distribution, which is the actual result.",
    component: "classical-compute",
    domain: "software",
    returns: true,
  },
];
