import type { ContentRecord } from "@lab-na/data/schema";

/**
 * Explanations for the zoned architecture stage. Numbers come from
 * `config/defaults.ts` (the `CIRCUIT` block) and `physics/schedule.ts`.
 */
export const ZONES_CONTENT: Record<string, ContentRecord> = {
  "zoned-array": {
    tagline: "Storage, entangling and readout zones, with atoms moved between them on AOD tweezers.",
    summary:
      "A zoned machine splits the array by function. Atoms rest in a storage zone, 6 micrometers apart and shielded from the Rydberg light. For a gate, an AOD tweezer pair brings two atoms into a slot in the entangling zone, 3 micrometers apart, where a single global Rydberg pulse acts on all slots at once. A readout zone images chosen atoms in the middle of a circuit. The circuit panel runs a circuit through this layout and lights the beams as it goes.",
    why: "A single array cannot both store atoms safely and gate them in parallel: a global Rydberg laser would excite every atom within reach, and the scattered imaging light would disturb all the others. Zones solve both by keeping the operations apart in space.",
    whatBreaks:
      "The zone transfers cost time and atoms. Each move takes about 200 microseconds, far longer than the gate, and loses an atom with a probability of 0.2 percent, so a circuit with many layers spends most of its time and most of its loss on moves.",
    engineering:
      "The zones are regions of one field of view, tens to hundreds of micrometers apart, served by the same objective. A set of AOD tweezers moves atoms between them, and the control computer compiles the circuit into layers, rounds of parallel gates, moves and measurements, and sends the timeline to the FPGA.",
    conceptualNote:
      "The zones are drawn as schematic blocks, not to scale. Real zones are hundreds of micrometers across and the atoms in them are only a few micrometers apart, so the true picture would show the atoms as dots too small to see.",
    quantities: [
      { label: "Move between zones", value: "about 200", unit: "µs", class: "approximate" },
      { label: "Pairs entangled in one pulse", value: "tens", class: "architecture-dependent", note: "About 30 in a 400 µm zone in this model" },
    ],
  },

  "storage-zone": {
    tagline: "Where atoms wait between operations, far apart and out of the way of the lasers.",
    summary:
      "The storage zone holds the qubits at 6 micrometers spacing, outside the reach of the Rydberg and imaging light. Atoms keep their quantum state here, with a coherence time of 6 milliseconds without echo and about half a second with it, so the time spent waiting for other atoms to move costs little.",
    why: "The idle qubits of a circuit must be untouched by the lasers that act on the others, and the zone makes that a matter of geometry and not of perfectly aimed light.",
    whatBreaks:
      "Light scattered from the other zones reaches the storage atoms and dephases them. A stray field gradient across the zone makes the qubit frequency position dependent.",
    engineering:
      "The storage array is made by the SLM, so it is static and uniform, and the other zones are served by the AODs. Atoms are shielded from imaging light by the geometry of the beams and by the dichroic and the filters.",
    quantities: [
      { label: "Spacing", value: "6", unit: "µm", class: "typical", note: "Stored atoms stay outside the Rydberg light, so their spacing does not need to exceed the blockade radius" },
      { label: "Coherence with echo", value: "about 0.5", unit: "s", class: "approximate", note: "Computed in the app" },
    ],
  },

  "entangling-zone": {
    tagline: "Slots where pairs of atoms are brought within the blockade radius for a Rydberg gate.",
    summary:
      "The entangling zone is a row of slots. In each, two atoms sit 3 micrometers apart, well inside the blockade radius of 7.7 micrometers, so V is about 300 times the Rabi frequency. Neighboring slots are far enough apart, the blockade radius times 1.1 plus the pair spacing, that atoms of different pairs do not interact. One global pulse of the 780 nm and 480 nm light then does a CZ gate in every slot, in 0.30 microseconds.",
    why: "Parallelism is what makes a neutral atom machine fast: a pulse that acts on thirty pairs does thirty gates in the time of one. The geometry guarantees that the pairs do not disturb each other.",
    whatBreaks:
      "If two pairs are too close, an atom of one pair is blockaded by the other and the gate turns into a three-body process with the wrong phase. If the Rydberg beam is not uniform across the zone, the pairs at the edge see a different Rabi frequency and a worse fidelity.",
    engineering:
      "The Rydberg beams are shaped to a flat top 400 micrometers wide in one direction, the slots are made by AOD tweezers that bring atoms in pairs, and the pulse is the time-optimal single pulse with its smooth phase profile, applied to all atoms globally. The tweezers are switched off during the pulse.",
    physics:
      "A CZ gate needs a conditional phase of pi. With perfect blockade the |11> state couples to the collective Rydberg state at sqrt(2) Omega, and the single-atom |01> and |10> states at Omega, so a single pulse of 7.6 / Omega with a modulated phase returns all three with the right relative phase. The remaining errors are scattering from the intermediate level, which at 1 GHz detuning is 2 percent, Rydberg decay, 9e-4, Doppler dephasing, 1e-4 and finite blockade, 7e-6. The panel simulates the pulse and plots the populations, the Bloch vector and the conditional phase.",
    mathematics:
      "H = (Omega / 2) sum_i (e^{i phi(t)} |r><1|_i + h.c.) - Delta sum n_i + V n_1 n_2, with phi(t) = A cos(omega t - phi0) + delta0 t. Conditional phase = arg(a_11) - arg(a_01) - arg(a_10) + arg(a_00).",
    simplifiedModel:
      "Each atom has three levels, |0>, |1> and the Rydberg state, and noise is quasi-static. For V larger than 30 Omega the doubly excited state is eliminated adiabatically. Atomic motion and hyperfine structure are not modeled.",
    quantities: [
      { label: "CZ gate time, time-optimal pulse", value: "0.30", unit: "µs", class: "approximate", note: "7.6 over Omega at 4 MHz" },
      { label: "CZ fidelity", value: "about 97.7", unit: "percent", class: "approximate", note: "Computed for the default settings" },
      { label: "Reported two-qubit fidelity", value: "about 99.5", unit: "percent", class: "typical", source: "Evered et al., Nature 622, 268 (2023)" },
    ],
  },

  "readout-zone": {
    tagline: "A region where chosen atoms are imaged during a circuit without lighting up the others.",
    summary:
      "To measure an atom in the middle of a circuit, it is moved to the readout zone, imaged for about 1 millisecond and either left there or sent back. The imaging light only reaches this zone, so the atoms in storage do not scatter any photons and keep their states. This is what mid-circuit measurement needs.",
    why: "Error correction measures ancilla qubits many times during a computation, and each measurement must leave the data qubits intact.",
    whatBreaks:
      "Imaging light leaking into storage dephases the data qubits. The imaging heats and sometimes loses the measured atom, which is why the atoms are replaced between cycles in most machines.",
    engineering:
      "The imaging beam is a thin sheet that covers only this zone and the camera has a region of interest around it for a short readout. The zone sits at least 30 micrometers from storage.",
    physics:
      "The count distributions are Poisson with the mean of 300 in 20 milliseconds, so a 1 millisecond exposure gives 15 counts, and the readout fidelity is about 99.6 percent. Faster imaging uses a stronger beam or a better collection efficiency, or a camera with lower noise.",
    quantities: [
      { label: "Measurement time", value: "about 1", unit: "ms", class: "typical" },
      { label: "Fidelity of a 1 ms image", value: "about 99.6", unit: "percent", class: "approximate", note: "At 5 percent collection efficiency; computed in the app" },
    ],
  },

  "transport-lanes": {
    tagline: "The paths along which AOD tweezers carry atoms between zones.",
    summary:
      "Lanes are the straight corridors between sites that atoms travel along. A move from storage to an entangling slot takes about 200 microseconds, which is a distance of tens of micrometers at a speed of 0.1 micrometer per microsecond. Several atoms with the same displacement move at once in parallel batches.",
    why: "Atoms must pass from one zone to another without hitting other atoms. A set of lanes between the rows keeps the paths free.",
    whatBreaks:
      "A tweezer that crosses a site with an atom picks it up and moves it, which is an error the planner prevents by checking the intersections of the selected rows and columns.",
    engineering:
      "Lanes are the gaps between the rows and columns of the storage grid, and the AWG streams the swept tones that move the tweezers along them with minimum-jerk ramps.",
    quantities: [
      { label: "Speed", value: "about 0.1", unit: "µm/µs", class: "typical" },
      { label: "Loss per move", value: "about 0.2", unit: "percent", class: "typical" },
    ],
  },

  "global-rydberg-beam": {
    tagline: "A wide beam of 780 nm and 480 nm light that excites every atom in the entangling zone.",
    summary:
      "The two Rydberg beams are shaped to cover the whole entangling zone with the same intensity, and they are pulsed together for 0.3 microseconds. Because the beam is global, a single pulse does the gates in all slots. The beams are drawn in deep red and blue, entering from opposite sides.",
    why: "Addressing each pair with its own beam would cost thirty beams of watts of power each. A global beam costs one, and the geometry makes sure that only the atoms in the zone are excited.",
    whatBreaks:
      "An intensity gradient across the zone gives the edge pairs a different Rabi frequency, and their gates have a lower fidelity. The edges must be sharp so that storage atoms are not excited.",
    engineering:
      "The beams are focused to an elliptical shape with a flat top across the zone and a few micrometers across the other axis, and sent through AOMs for the pulse. Their power is hundreds of milliwatts to watts, and the 480 nm beam is the hardest.",
    quantities: [
      { label: "Pulse length", value: "0.30", unit: "µs", class: "approximate" },
      { label: "Zone width", value: "about 400", unit: "µm", class: "architecture-dependent" },
    ],
  },

  "readout-light": {
    tagline: "A sheet of 780 nm light that images the atoms in the readout zone.",
    summary:
      "The imaging light is a pair of beams, detuned below resonance, that illuminate the readout zone only. They make a molasses so the atom is cooled while it scatters, and they are on for about a millisecond during a mid-circuit measurement and for tens of milliseconds for the final image.",
    why: "Only atoms in the readout zone may scatter light during a measurement.",
    whatBreaks:
      "Scattered photons that reach the storage zone dephase the stored atoms. A slow switch lets light through between exposures.",
    engineering:
      "A fast AOM switches the imaging light, and the beams are shaped to cover only the zone. A shutter blocks leakage when the AOM is off.",
    quantities: [
      { label: "Detuning below the line", value: "a few", unit: "linewidths", class: "typical" },
    ],
  },

  "circuit-timeline": {
    tagline: "A timeline of moves, gates and readout for the current circuit, with the beams lit as it runs.",
    summary:
      "The compiler turns a circuit into events on a timeline: initialization, global and local single-qubit pulses, moves into the entangling zone, a global Rydberg pulse, moves back, measurements. The timeline shows how long each part takes: moving usually dominates, and the gating is a small part. Playing it lights the beams and moves the atoms in the 3D scene.",
    why: "The time of a circuit decides how much of the atoms' coherence and lifetime it uses, and the split between moving and gating shows where the machine can be made faster.",
    whatBreaks:
      "If the planner puts too many gates in a round, they do not fit in the zone and are split into more rounds, so the time increases.",
    engineering:
      "The FPGA stores the timeline as timestamped commands, and the AWG streams the waveforms for the moves. The control computer receives the camera result between rounds if the circuit needs it.",
    quantities: [
      { label: "Typical split", value: "moving over gating", class: "approximate", note: "Moves take hundreds of microseconds and a CZ pulse 0.3 µs" },
    ],
  },
};
