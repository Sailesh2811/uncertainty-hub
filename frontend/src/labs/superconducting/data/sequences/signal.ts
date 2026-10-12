import type { Sequence } from "./types";

/**
 * "Follow the signal" — one quantum operation, traced through the hardware
 * that actually performs it.
 *
 * The point of this sequence is a single idea: a quantum gate is not an
 * abstraction that happens somewhere. It is a shaped microwave pulse produced
 * by a specific instrument, carried down a specific cable, attenuated at
 * specific stages, and answered by a specific resonator. Every step names the
 * physical component doing the work.
 */
export const SIGNAL: Sequence = {
  id: "signal",
  title: "Follow the signal",
  subtitle: "One operation, from circuit to measurement",
  steps: [
    {
      id: "s01",
      stage: "machine",
      component: "classical-compute",
      title: "Circuit",
      body: "A quantum circuit arrives as a program. It is still entirely abstract: gates on qubits, with no reference to frequencies, cables or hardware.",
    },
    {
      id: "s02",
      stage: "machine",
      component: "control-server",
      title: "Compiler",
      body: "The compiler maps the circuit onto this processor: its real connectivity, its native gate set, and the calibrated parameters of these particular qubits today.",
    },
    {
      id: "s03",
      stage: "machine",
      component: "awg-dac",
      title: "Pulse generation",
      body: "Each gate becomes a waveform. Envelopes are shaped rather than square: a transmon's second transition sits only a few hundred megahertz away, and a spectrally broad pulse would drive it too.",
    },
    {
      id: "s04",
      stage: "machine",
      component: "microwave-source",
      title: "Up-conversion",
      body: "The envelope is mixed onto a microwave carrier near the qubit's transition frequency. Controlling both quadratures is what lets the pulse phase, and therefore the rotation axis, be set at will.",
    },
    {
      id: "s05",
      signalSegment: "machine-inbound",
      stage: "machine",
      component: "signal-trunk",
      title: "Into the refrigerator",
      body: "The pulse leaves the rack as an ordinary microwave signal on coaxial cable, and enters the cryostat through the room-temperature top flange.",
    },
    {
      id: "s06",
      signalSegment: "machine-inbound",
      stage: "machine",
      component: "cryogenic-wiring",
      title: "Attenuation and filtering",
      body: "On the way down the signal is deliberately weakened at every stage. This looks wasteful and is essential: each attenuator replaces 300 K noise with noise at its own, much colder, stage temperature.",
    },
    {
      id: "s07",
      signalSegment: "machine-inbound",
      stage: "machine",
      component: "qpu-package",
      title: "Arrival at the processor",
      body: "What reaches the chip is a very weak, very cold microwave pulse, often at the level of a handful of photons.",
    },
    {
      id: "s08",
      stage: "transmon",
      component: "drive-line",
      signalSegment: "drive",
      title: "Driving the qubit",
      body: "The pulse drives Rabi oscillation between the qubit's two lowest levels. The rotation angle is the integral of the envelope: a π pulse is simply an envelope with the right area.",
    },
    {
      id: "s09",
      stage: "transmon",
      component: "josephson-junction",
      title: "Why it works at all",
      body: "The junction's nonlinearity makes the energy ladder uneven, so a pulse resonant with 0→1 does not also drive 1→2. Without it there would be no two-level system to rotate.",
    },
    {
      id: "s10",
      stage: "transmon",
      component: "readout-resonator",
      signalSegment: "readout",
      title: "Readout",
      body: "A separate probe tone interrogates the resonator beside the qubit. Because the two are dispersively coupled, the resonator's frequency (and so the returning tone's phase) depends on the qubit's state.",
    },
    {
      id: "s11",
      signalSegment: "machine-outbound",
      stage: "machine",
      component: "stage-4k",
      title: "Cryogenic amplification",
      body: "The returning signal is far too weak to survive the trip out. It is amplified in stages: often a near-quantum-limited parametric amplifier first, then a HEMT at 4 K, then again at room temperature.",
    },
    {
      id: "s12",
      signalSegment: "machine-outbound",
      stage: "machine",
      component: "adc-digitiser",
      title: "Digitisation",
      body: "Back at 300 K the signal is down-converted and sampled. Both quadratures are kept, because the state information lives in phase as much as amplitude.",
    },
    {
      id: "s13",
      stage: "machine",
      component: "readout-fpga",
      title: "State assignment",
      body: "The integrated trace lands in one of two clusters in the IQ plane. Choosing between them is a classification problem, and its fidelity is quoted separately from gate fidelity.",
    },
    {
      id: "s14",
      stage: "machine",
      component: "classical-compute",
      title: "Measurement result",
      body: "One classical bit. Quantum computation is statistical, so the whole circuit is run many times and the distribution of these bits is the actual result.",
    },
  ],
};
