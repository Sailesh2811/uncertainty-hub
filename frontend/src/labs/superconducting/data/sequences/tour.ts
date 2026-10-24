import type { Sequence } from "./types";

/**
 * The guided tour: the whole machine, from the room to the qubit and back.
 *
 * It walks the way a visitor would: the room first, then the electronics
 * where a gate begins, the cables to the refrigerator, the machinery that
 * makes it cold, down through the stages, into the processor and the
 * junction, and back out along the readout chain to a classical bit. Each
 * step names a real component, so the camera, the isolation and the text are
 * always describing the same object. It plays itself by default; every step
 * can also be taken by hand.
 */
export const TOUR: Sequence = {
  id: "tour",
  title: "Inside a superconducting quantum computer",
  subtitle: "Twenty stops, from the room to the qubit and back",
  steps: [
    {
      id: "01",
      stage: "machine",
      component: "quantum-computer",
      explode: 0,
      title: "Meet the machine",
      body: "Almost everything in this room is classical. The quantum processor is a chip a few millimetres across at the very bottom of the refrigerator in the middle; the racks, the plumbing and the refrigerator all exist to serve it.",
    },
    {
      id: "02",
      stage: "machine",
      component: "control-electronics",
      title: "Where a gate begins",
      body: "A quantum gate starts here, as a waveform. Arbitrary waveform generators and microwave sources shape a pulse a few tens of nanoseconds long for each operation on each qubit.",
    },
    {
      id: "03",
      stage: "machine",
      component: "signal-trunk",
      title: "Over to the refrigerator",
      body: "The pulses travel on ordinary coaxial cable, up out of the racks, along the overhead tray, and down onto hermetic feedthroughs on the refrigerator's top plate.",
    },
    {
      id: "04",
      stage: "machine",
      component: "cryostat",
      title: "The dilution refrigerator",
      body: "A stack of gold-plated plates hanging from a frame, each colder than the one above. In a running machine they are hidden inside nested cans; press Shields to see them, then Strip down to lower them off.",
    },
    {
      id: "05",
      stage: "machine",
      component: "pulse-tube",
      title: "The first cooling: a pulse tube",
      body: "Helium gas from the compressor on the floor is cycled through this cold head about once a second. Its two stages hold the upper plates at about 50 K and 4 K with no liquid cryogens at all.",
    },
    {
      id: "06",
      stage: "machine",
      component: "gas-handling-system",
      title: "The helium circuit",
      body: "This cabinet is the other half of the refrigerator: pumps, a cold trap and valves that circulate a helium-3 and helium-4 mixture down into the cryostat and back, in a sealed loop.",
    },
    {
      id: "07",
      stage: "machine",
      component: "stage-50k",
      explode: 0.35,
      title: "Down through the stages",
      body: "The 50 K stage intercepts almost all the heat radiating in from the room. Because radiation scales steeply with temperature, everything below it now sees 50 K instead of 300 K.",
    },
    {
      id: "08",
      stage: "machine",
      component: "dilution-unit",
      title: "The dilution unit",
      body: "Below 4 K the pulse tube can do no more. The still, the heat exchangers and the mixing chamber take over, cooling by dissolving helium-3 into helium-4 rather than by evaporating anything.",
    },
    {
      id: "09",
      stage: "machine",
      component: "stage-mixing-chamber",
      title: "The coldest plate",
      body: "Roughly 10 to 20 mK, colder than deep space. Helium-3 crossing a phase boundary in the mixing chamber absorbs heat, and keeps doing so where evaporation would have stopped long ago.",
    },
    {
      id: "10",
      stage: "machine",
      component: "cryogenic-wiring",
      sim: "photons",
      title: "Wiring, clamped at every stage",
      body: "Each line is clamped to every plate it passes, and the input lines carry an attenuator at 4 K, at the still and at the mixing chamber. Each one swaps warm noise for colder noise on the way down.",
    },
    {
      id: "11",
      stage: "machine",
      component: "qpu-package",
      explode: 0,
      title: "Find the quantum processor",
      body: "Hanging below the coldest plate on a copper cold finger, inside magnetic and infrared shielding. This is the object the rest of the room exists to serve.",
    },
    {
      id: "12",
      stage: "package",
      component: "package-lid",
      explode: 1,
      title: "Open the processor package",
      body: "A machined microwave enclosure. The lid is not just a cover: the cavity is a resonator, and its modes have to be kept clear of the qubit frequencies.",
    },
    {
      id: "13",
      stage: "chip",
      component: "chip-qubits",
      title: "See the chip",
      body: "Qubits, resonators and couplers are all the same kind of object: patterns in a thin superconducting film. Their geometry is their electrical behaviour.",
    },
    {
      id: "14",
      stage: "transmon",
      component: "shunt-capacitor",
      sim: "transmon",
      title: "Explore the transmon",
      body: "Nearly all of a transmon is capacitor. Making it large suppresses charge noise dramatically, at the cost of some anharmonicity: the central trade of the design.",
    },
    {
      id: "15",
      stage: "transmon",
      component: "josephson-junction",
      title: "Find the junction",
      body: "Everything quantum about this circuit comes from a feature almost too small to see: the only nonlinear element that dissipates nothing at these temperatures.",
    },
    {
      id: "16",
      stage: "junction",
      component: "tunnel-barrier",
      title: "Understand the physics",
      body: "A nanometre or two of oxide. Cooper pairs tunnel across it coherently, carrying the condensate's phase: a supercurrent flowing through an insulator with no voltage across it.",
    },
    {
      id: "17",
      stage: "transmon",
      component: "drive-line",
      signalSegment: "drive",
      title: "Send a quantum operation",
      body: "The pulse from the rack arrives on this line. Its area sets the rotation angle and its phase sets the rotation axis. That is all a single-qubit gate is.",
    },
    {
      id: "18",
      stage: "transmon",
      component: "readout-resonator",
      signalSegment: "readout",
      sim: "readout",
      title: "Read the result",
      body: "The resonator's frequency depends on the qubit's state, so a probe tone comes back with a state-dependent phase. A few photons carry the answer out.",
    },
    {
      id: "19",
      stage: "machine",
      component: "hemt-amplifier",
      title: "Amplified on the way out",
      body: "Those few photons pass isolators and a parametric amplifier at the mixing chamber, then this HEMT amplifier at 4 K, which lifts them far above the noise of everything warmer.",
    },
    {
      id: "20",
      stage: "machine",
      component: "classical-compute",
      title: "Back to a classical bit",
      body: "The readout rack digitises the signal and a threshold turns it into a 0 or a 1. The servers collect the bits, and the next circuit is already on its way down.",
    },
  ],
};
