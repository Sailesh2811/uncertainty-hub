import type { LearningModule } from "./types";

/**
 * The curriculum.
 *
 * Sixteen modules, each anchored to a component that exists in the 3D model.
 * Depth is concentrated on the spine — refrigeration, the processor, the
 * transmon, the junction, control and readout — because those are the topics
 * the machine itself can teach. The remaining modules are solid but shorter,
 * and say what they leave out rather than implying completeness.
 */
export const MODULES: LearningModule[] = [
  {
    id: "m01-the-quantum-computer",
    number: "01",
    title: "The quantum computer",
    summary: "What the whole machine is, and how little of it is quantum.",
    anchor: "quantum-computer",
    alsoSee: ["cryostat", "control-electronics", "classical-compute"],
    sections: [
      {
        heading: "A processor inside an installation",
        level: "concept",
        body: "The quantum processor is a chip a few millimetres across. Everything else in the room (the refrigerator, the racks, the compute) exists to keep it cold, talk to it, and interpret what it says. Judging a quantum computer by the size of its QPU is like judging a telescope by the diameter of its sensor.",
      },
      {
        heading: "Three coupled subsystems",
        level: "engineering",
        body: "Cryogenics carries the processor from 300 K to about 10 mK. Control and readout electronics generate the microwave pulses that operate the qubits and digitise the answers. Classical compute compiles circuits into pulse schedules and processes measurement records. They are not layers stacked politely on top of each other; a gate is a pulse, and a pulse is an instrument doing something physical at a specific instant.",
      },
      {
        heading: "Why superconducting circuits",
        level: "physics",
        body: "These qubits are electrical circuits hundreds of micrometres across, containing billions of atoms. They behave quantum mechanically because superconductivity makes the entire condensate move as a single degree of freedom, and because a Josephson junction makes that degree of freedom anharmonic. Neither property survives without the cold.",
      },
    ],
    caveat:
      "This platform covers superconducting qubits. Trapped-ion, neutral-atom, photonic and spin-qubit machines share the software stack but almost none of this hardware.",
  },

  {
    id: "m02-dilution-refrigeration",
    number: "02",
    title: "Dilution refrigeration",
    summary: "How a mixture of two helium isotopes reaches ten thousandths of a kelvin.",
    anchor: "mixing-chamber-pot",
    alsoSee: ["still-pot", "heat-exchangers", "stage-mixing-chamber"],
    sections: [
      {
        heading: "The part that is not obvious",
        level: "concept",
        body: "Most cooling methods run out of room as they get colder. Evaporative cooling stops working because the vapour pressure vanishes. Dilution refrigeration keeps working into the millikelvin range, and understanding why is the whole subject.",
      },
      {
        heading: "Two phases, one boundary",
        level: "physics",
        body: "Below about 870 mK a helium-3 / helium-4 mixture separates into two liquid phases: a helium-3-rich concentrated phase floating on a helium-4-rich dilute phase. Moving helium-3 across that boundary, from concentrated to dilute, costs energy (the enthalpy of mixing), which is drawn from the surroundings. That is the cooling.",
      },
      {
        heading: "Why it does not shut off",
        level: "physics",
        body: "The crucial fact is that helium-3 remains soluble in helium-4 at about 6.6 % even as temperature approaches absolute zero. The dilute phase therefore always has room for more helium-3, so the process never runs out of driving force the way evaporation does.",
      },
      {
        heading: "Driving the circulation",
        level: "engineering",
        body: "The still, held near 0.7 to 1 K, is pumped continuously. At that temperature the vapour above the dilute phase is overwhelmingly helium-3, because helium-3 has the much higher vapour pressure. Removing it keeps the dilute phase below its equilibrium concentration, which keeps pulling helium-3 across the boundary in the mixing chamber. The removed helium-3 is condensed, pre-cooled through counterflow heat exchangers and returned: a closed loop.",
      },
      {
        heading: "What sets the base temperature",
        level: "mathematics",
        body: "Cooling power scales roughly as Q̇ ≈ 84 · ṅ₃ · T² watts, with ṅ₃ the helium-3 circulation rate in mol/s. The T² dependence is decisive: halving the temperature quarters the available cooling power. Base temperature is therefore set by the balance against residual heat leaks (wiring, radiation, vibration), not by pumping harder.",
      },
    ],
    caveat:
      "Circulation rates, cooling powers and base temperatures differ substantially between systems. The mechanism is universal; the numbers are not.",
  },

  {
    id: "m03-cryogenic-architecture",
    number: "03",
    title: "Cryogenic architecture",
    summary: "Why the machine is built as nested stages, and what lives at each one.",
    anchor: "stage-50k",
    alsoSee: ["stage-4k", "stage-still", "stage-cold-plate"],
    sections: [
      {
        heading: "Cooling in steps",
        level: "concept",
        body: "Each stage only has to remove the heat the stage above it failed to intercept. Shields hang from the warmer plates and enclose everything colder, so the coldest stage never sees room temperature at all.",
      },
      {
        heading: "Why the steps are where they are",
        level: "physics",
        body: "Radiative exchange between surfaces goes as the difference of fourth powers of temperature. Putting a shield at 50 K between a 300 K wall and a 4 K stage cuts the radiative load on that stage by roughly three orders of magnitude, because it now sees 50 K instead of 300 K.",
      },
      {
        heading: "The placement rule",
        level: "engineering",
        body: "Cooling power collapses as temperature falls, so every component is mounted at the warmest stage where it will still work. HEMT amplifiers dissipate milliwatts and live at 4 K. Attenuators are distributed so each one throws away noise at its own stage temperature. Almost the entire vertical layout of the machine follows from this one principle.",
      },
      {
        heading: "Vacuum first",
        level: "engineering",
        body: "None of this works in air: conduction and convection would deliver heat far faster than any refrigerator could remove it. The outer can holds high vacuum, leaving only radiation and solid conduction through supports and wiring, which is exactly what the shields and thermalisation hardware are designed to control.",
      },
    ],
  },

  {
    id: "m04-quantum-processor",
    number: "04",
    title: "The quantum processor",
    summary: "The package, the chip, and why the enclosure is part of the circuit.",
    anchor: "qpu-package",
    alsoSee: ["package-body", "package-lid", "wirebonds", "quantum-chip"],
    sections: [
      {
        heading: "A box that is also a resonator",
        level: "concept",
        body: "The processor package looks like a machined housing, and it is, but it is also an electromagnetic cavity with its own modes. Package design is a coherence problem, not just a mechanical one.",
      },
      {
        heading: "What goes wrong",
        level: "physics",
        body: "A box mode landing near a qubit frequency gives that qubit a new, lossy channel to decay into. Gaps in the lid seam behave as slot antennas. Poorly distributed ground wirebonds allow slotline modes to propagate between ground planes. Each of these appears as unexplained coherence loss rather than as an obvious fault.",
      },
      {
        heading: "Getting signals onto the chip",
        level: "engineering",
        body: "Connectors bring coax into the package; an interposer routes each line at a controlled 50 Ω to the chip's edge; wirebonds make the final hop. Every transition is a potential impedance discontinuity, and each one reflects part of the signal.",
      },
    ],
  },

  {
    id: "m05-superconducting-qubits",
    number: "05",
    title: "Superconducting qubits",
    summary: "How a circuit big enough to see behaves as a quantum object.",
    anchor: "quantum-chip",
    alsoSee: ["chip-substrate", "chip-qubits", "junction-electrode-top"],
    sections: [
      {
        heading: "Not microscopic",
        level: "concept",
        body: "These are not atoms. A transmon is hundreds of micrometres across and contains billions of atoms. What makes it quantum is not smallness but coherence: superconductivity collapses an enormous number of electrons into one collective state with a single macroscopic phase.",
      },
      {
        heading: "Cooper pairs and the condensate",
        level: "physics",
        body: "Below its critical temperature, electrons in a superconductor bind into Cooper pairs through a phonon-mediated attraction and condense into a single quantum state, described by one wavefunction ψ = √n e^(iθ). Because the whole condensate shares one phase, a macroscopic circuit acquires a single quantum degree of freedom that can be put into superposition.",
      },
      {
        heading: "Designed, not found",
        level: "engineering",
        body: "Unlike an atom, whose levels are fixed by nature, a superconducting qubit's frequency and anharmonicity are chosen by the designer through geometry. That is the platform's greatest strength, and the source of its hardest problem, since every device must then be fabricated to hit its target and calibrated when it does not.",
      },
    ],
  },

  {
    id: "m06-transmon-qubits",
    number: "06",
    title: "Transmon qubits",
    summary: "The trade that made superconducting qubits practical.",
    anchor: "transmon-cell",
    alsoSee: ["shunt-capacitor", "josephson-junction"],
    sections: [
      {
        heading: "Why an oscillator is not enough",
        level: "concept",
        body: "An ordinary LC circuit has evenly spaced energy levels. A pulse tuned to drive 0→1 drives 1→2 exactly as well, so the system cannot be confined to two levels. Something has to make the ladder uneven.",
      },
      {
        heading: "The junction supplies the nonlinearity",
        level: "engineering",
        body: "A Josephson junction is a nonlinear inductor: its inductance depends on the current through it. Replacing the linear inductor with a junction turns an oscillator into an anharmonic system whose lowest two levels can be addressed on their own.",
      },
      {
        heading: "The transmon trade",
        level: "physics",
        body: "Earlier charge qubits were extremely sensitive to stray charges drifting in the substrate. Shunting the junction with a large capacitor raises E_J/E_C and suppresses that sensitivity, but it also reduces the anharmonicity, which forces gates to be slower or more carefully shaped. This is a genuine trade, not a free improvement.",
      },
      {
        heading: "Why the trade is worth taking",
        level: "mathematics",
        body: "H = 4E_C(n − n_g)² − E_J cos φ. In the transmon regime E_J/E_C ≫ 1, charge dispersion falls off exponentially in √(E_J/E_C) while anharmonicity falls only as a weak power law, roughly (E_J/E_C)^(−1/2). A modest increase in the ratio therefore buys an enormous reduction in charge sensitivity for a small loss of anharmonicity. Expanding the cosine gives ℏω₀₁ ≈ √(8E_J E_C) − E_C and α ≈ −E_C.",
      },
    ],
    caveat:
      "The transmon is the most widely used superconducting qubit, not the only one. Fluxonium, flux and other designs make different trades.",
  },

  {
    id: "m07-josephson-junctions",
    number: "07",
    title: "Josephson junctions",
    summary: "A supercurrent through an insulator, and why a qubit needs one.",
    anchor: "josephson-junction",
    alsoSee: ["tunnel-barrier", "junction-electrode-top", "junction-electrode-bottom"],
    sections: [
      {
        heading: "Superconductor, insulator, superconductor",
        level: "concept",
        body: "Two superconducting electrodes separated by a nanometre or two of oxide. Classically nothing crosses. Quantum mechanically, Cooper pairs tunnel through coherently, and a current flows with no voltage across the barrier at all.",
      },
      {
        heading: "The two Josephson relations",
        level: "mathematics",
        body: "I = I_c sin φ and V = (ℏ/2e) dφ/dt, where φ is the difference in macroscopic phase between the two condensates. Together they give an effective inductance L_J = ℏ / (2e I_c cos φ), which depends on φ. That dependence is the nonlinearity everything else rests on.",
      },
      {
        heading: "The only element that will do",
        level: "physics",
        body: "A qubit needs a circuit element that is nonlinear and does not dissipate. Capacitors and ordinary inductors are linear. Resistors dissipate and destroy coherence. At millikelvin temperatures the Josephson junction is essentially the only nonlinear, non-dissipative element available, which is why every superconducting qubit contains one.",
      },
      {
        heading: "Made by oxidising aluminium",
        level: "engineering",
        body: "Deposit aluminium, oxidise the surface under controlled pressure and time, deposit a second layer at a different angle. Because tunnelling probability depends exponentially on barrier thickness, sub-nanometre variation produces large spreads in critical current: the root cause of qubit frequency scatter across a wafer, and a live reproducibility problem.",
      },
    ],
  },

  {
    id: "m08-microwave-control",
    number: "08",
    title: "Microwave control",
    summary: "What a quantum gate physically is.",
    anchor: "control-electronics",
    alsoSee: ["awg-dac", "microwave-source", "drive-line", "cryogenic-wiring"],
    sections: [
      {
        heading: "A gate is a pulse",
        level: "concept",
        body: "An X gate is not an abstract operation. It is a burst of microwaves at the qubit's transition frequency, of a particular duration, amplitude and phase, produced by an instrument in a rack.",
      },
      {
        heading: "Angle and axis",
        level: "physics",
        body: "A resonant drive causes Rabi oscillation between |0⟩ and |1⟩. The rotation angle is the integral of the pulse envelope, θ = ∫Ω(t)dt; the rotation axis is set by the pulse's phase relative to the qubit. An X gate and a Y gate are the same pulse, ninety degrees apart in phase.",
      },
      {
        heading: "Why pulses are shaped",
        level: "engineering",
        body: "A transmon's 1→2 transition sits only a few hundred megahertz from 0→1. A short square pulse is spectrally broad enough to drive it and leak population out of the qubit subspace, so envelopes are smoothed and corrected (DRAG being the standard technique) to suppress that leakage.",
      },
      {
        heading: "Attenuating on the way in",
        level: "physics",
        body: "A room-temperature cable carries 300 K thermal noise. Delivered unattenuated to a 10 mK qubit it would excite and dephase it. Attenuators at 4 K, the still and the mixing chamber each reduce the signal and replace the discarded noise with noise at their own stage temperature. The pulse is simply generated strong enough to survive.",
      },
    ],
  },

  {
    id: "m09-quantum-readout",
    number: "09",
    title: "Quantum readout",
    summary: "Measuring the qubit without ever touching it.",
    anchor: "readout-resonator",
    alsoSee: ["chip-resonators", "chip-feedline", "readout-electronics", "readout-fpga"],
    sections: [
      {
        heading: "Ask the resonator, not the qubit",
        level: "concept",
        body: "Nothing measures the qubit directly. A small resonator sits beside it, and the resonator's frequency depends on which state the qubit is in. Probing the resonator therefore reveals the qubit.",
      },
      {
        heading: "The dispersive regime",
        level: "physics",
        body: "Qubit and resonator are detuned far enough that they cannot exchange energy, but close enough that they still interact. The result is a state-dependent frequency shift of ±χ. A probe tone at a fixed frequency returns with a phase that depends on the qubit's state: a measurement that never populates the qubit.",
      },
      {
        heading: "Two clusters and a threshold",
        level: "engineering",
        body: "The digitised, integrated response lands in one of two clusters in the IQ plane. Assigning a state is a classification problem, and readout fidelity is quoted separately from gate fidelity because its error sources and remedies are different. Longer integration separates the clusters better but risks the qubit decaying mid-measurement.",
      },
      {
        heading: "Reading many qubits at once",
        level: "engineering",
        body: "Each resonator is given a distinct frequency, so one feedline carrying a comb of tones probes many qubits simultaneously and the responses are separated in software. This is what stops the cryogenic cable count scaling directly with qubit count.",
      },
      {
        heading: "The dispersive shift",
        level: "mathematics",
        body: "H ≈ ℏ(ω_r + χσ_z)a†a, with χ ≈ g²/Δ · (α/(Δ + α)) for a transmon, where g is the coupling, Δ = ω_q − ω_r the detuning and α the anharmonicity. The measurement distinguishes two resonator frequencies separated by 2χ.",
      },
    ],
  },

  {
    id: "m10-cryogenic-amplification",
    number: "10",
    title: "Cryogenic amplification",
    summary: "Rescuing a signal of a few photons without burying it in noise.",
    anchor: "stage-4k",
    alsoSee: ["hemt-bias", "readout-electronics"],
    sections: [
      {
        heading: "The returning signal is tiny",
        level: "concept",
        body: "What comes back from the resonator is at the level of a handful of microwave photons. It cannot survive the trip to room temperature without amplification, and any noise the amplifier adds is added to a signal that small.",
      },
      {
        heading: "A chain, not one amplifier",
        level: "engineering",
        body: "Typically a near-quantum-limited parametric amplifier first, at the mixing chamber, then a HEMT at 4 K, then further amplification at room temperature. The order matters enormously: in a cascade, the first stage's noise dominates the whole chain, so the quietest amplifier must come first.",
      },
      {
        heading: "The quantum limit",
        level: "physics",
        body: "A phase-preserving amplifier cannot add less than half a photon of noise. This is a consequence of the uncertainty principle, not an engineering shortcoming. Parametric amplifiers approach that bound; phase-sensitive amplification can beat it for one quadrature at the cost of the other.",
      },
    ],
  },

  {
    id: "m11-classical-control-electronics",
    number: "11",
    title: "Classical control electronics",
    summary: "The instruments in the racks, and why latency matters.",
    anchor: "control-fpga",
    alsoSee: ["awg-dac", "clock-distribution", "readout-fpga"],
    sections: [
      {
        heading: "Racks of ordinary instruments",
        level: "concept",
        body: "Waveform generators, microwave sources, mixers, digitisers, FPGAs and a shared clock. Nothing here is exotic; what is demanding is the precision, the channel count and the timing.",
      },
      {
        heading: "Phase coherence",
        level: "physics",
        body: "Rotation axes are defined by phase. If two instruments drift apart in phase, gates from them stop composing correctly, and the symptom is a slow, mysterious fidelity loss rather than an obvious timing fault. A shared reference ties everything together.",
      },
      {
        heading: "Why an FPGA",
        level: "engineering",
        body: "Mid-circuit measurement, conditional reset and error correction all require a decision made and acted on within a small fraction of the coherence time: microseconds. That rules out a round trip through a host operating system, so the decision lives in programmable logic beside the instruments.",
      },
      {
        heading: "The wiring problem",
        level: "engineering",
        body: "Line count scales with qubit count, and every line is a thermal load. This is a recognised obstacle to very large processors, and the motivation behind cryogenic control electronics and further multiplexing.",
      },
    ],
  },

  {
    id: "m12-hpc-and-classical-compute",
    number: "12",
    title: "HPC and classical compute",
    summary: "Classical computers are inside the loop, on both sides of it.",
    anchor: "classical-compute",
    alsoSee: ["control-server", "hpc-node-a"],
    sections: [
      {
        heading: "Not an accessory",
        level: "concept",
        body: "Classical compute does not sit beside the quantum processor waiting for answers. It compiles the circuit before, and processes the results after, and in error-corrected operation it participates continuously while the circuit runs.",
      },
      {
        heading: "Statistics, not a single answer",
        level: "physics",
        body: "A circuit is executed many times and the distribution of measurement outcomes is the result. Shot counts in the thousands are routine, so the classical side handles far more data than the word 'result' suggests.",
      },
      {
        heading: "Decoding under a deadline",
        level: "engineering",
        body: "Error correction produces syndrome data continuously, and it must be decoded faster than it accumulates or the backlog grows without bound. That makes real-time decoding a hard classical computing problem in its own right.",
      },
    ],
  },

  {
    id: "m13-quantum-software-stack",
    number: "13",
    title: "The quantum software stack",
    summary: "From an abstract circuit to a calibrated pulse schedule.",
    anchor: "control-server",
    alsoSee: ["classical-compute", "control-fpga"],
    sections: [
      {
        heading: "Layers, and where they touch hardware",
        level: "concept",
        body: "Application, algorithm, circuit, compiler, pulse schedule, instrument. The interesting boundary is between circuit and pulse: above it everything is abstract, below it everything is analogue engineering on this specific device today.",
      },
      {
        heading: "Compilation is device-specific",
        level: "engineering",
        body: "A compiler maps the circuit onto the processor's actual connectivity and native gate set. A two-qubit gate between non-adjacent qubits must be routed, usually with SWAP operations, and each one costs fidelity, so the physical layout of the chip changes what a program costs to run.",
      },
      {
        heading: "Calibration drifts",
        level: "engineering",
        body: "Qubit frequencies, pulse amplitudes and readout thresholds all move over hours. The stack holds a calibration database and recalibrates on a schedule; a stale calibration shows up as silent fidelity loss, not as an error.",
      },
    ],
  },

  {
    id: "m14-noise-and-decoherence",
    number: "14",
    title: "Noise and decoherence",
    summary: "The ways a qubit forgets, and what each one is called.",
    anchor: "transmon-substrate",
    alsoSee: ["qpu-shield", "chip-substrate", "stage-mixing-chamber"],
    sections: [
      {
        heading: "Two ways to lose information",
        level: "concept",
        body: "Energy relaxation (the qubit decays from |1⟩ to |0⟩) is characterised by T₁. Dephasing (the qubit keeps its populations but loses the phase relationship in a superposition) contributes to T₂. They have different causes and different fixes.",
      },
      {
        heading: "Where the energy goes",
        level: "physics",
        body: "Dominant T₁ channels include two-level-system defects in the amorphous oxides at the metal and substrate interfaces, quasiparticles created when Cooper pairs are broken by stray infrared photons, and coupling to lossy modes in the package or the control lines. Note how many are materials and packaging problems rather than circuit design problems.",
      },
      {
        heading: "Where the phase goes",
        level: "physics",
        body: "Anything that makes the qubit frequency wander dephases it: flux noise threading a loop, residual charge noise, thermal photons in the readout resonator shifting its frequency shot to shot. Echo sequences recover coherence lost to slow drift, which is why T₂-echo generally exceeds T₂*.",
      },
      {
        heading: "Why the numbers move",
        level: "engineering",
        body: "Coherence times are quoted as ranges because they depend on fabrication, materials, shielding, and even which day it is: individual defects drift in and out of resonance over hours. Treat any single quoted T₁ as a snapshot of one device, not a property of the technology.",
      },
    ],
    caveat:
      "T₁ and T₂ figures in the literature vary by more than an order of magnitude between labs and generations, and the state of the art keeps moving.",
  },

  {
    id: "m15-error-correction",
    number: "15",
    title: "Error correction",
    summary: "Why many physical qubits are needed to make one reliable qubit.",
    anchor: "readout-fpga",
    alsoSee: ["chip-couplers", "control-fpga", "hpc-node-a"],
    sections: [
      {
        heading: "The problem",
        level: "concept",
        body: "Physical qubits make errors far too often for long computations. Quantum error correction encodes one logical qubit across many physical qubits so that errors can be detected and corrected without measuring (and therefore destroying) the encoded state.",
      },
      {
        heading: "Measuring the error, not the state",
        level: "physics",
        body: "Ancilla qubits are measured to reveal parity information (whether an error occurred and where) while leaving the encoded logical state untouched. This is the central trick, and it is why the coupling and readout hardware matter so much: the code runs continuously, in hardware, during the computation.",
      },
      {
        heading: "What it demands of the machine",
        level: "engineering",
        body: "Physical error rates below a threshold, fast and non-destructive mid-circuit measurement, fast conditional feedback, and a classical decoder that keeps up with the syndrome stream in real time. Each of these is a hardware requirement visible in this machine.",
      },
    ],
    caveat:
      "Overheads depend heavily on the code, the physical error rate and the target logical error rate. Quoting a single physical-to-logical ratio would be misleading.",
  },

  {
    id: "m16-from-circuit-to-physical-qubit",
    number: "16",
    title: "From circuit to physical qubit",
    summary: "Following one gate all the way down, and the answer back up.",
    anchor: "chip-qubits",
    alsoSee: ["awg-dac", "drive-line", "readout-resonator", "readout-fpga"],
    sections: [
      {
        heading: "The whole path",
        level: "concept",
        body: "Circuit → compiler → pulse schedule → waveform generator → up-conversion → cable → attenuation at each stage → chip → drive line → qubit. Then back: resonator → parametric amplifier → HEMT at 4 K → room temperature → down-conversion → digitiser → threshold → one classical bit.",
      },
      {
        heading: "Where the abstraction ends",
        level: "engineering",
        body: "Above the pulse schedule, a gate is a symbol. Below it, a gate is a specific envelope at a specific frequency with a specific phase, calibrated for one qubit on one chip today. Almost every practical difficulty in operating these machines lives at that boundary.",
      },
      {
        heading: "See it run",
        level: "concept",
        body: "The Follow the signal mode animates exactly this path through the model, one leg at a time.",
      },
    ],
  },

  {
    id: "m17-phase-separation",
    number: "17",
    title: "Phase separation and the dilution process",
    summary: "Why a mixture of two heliums gets cold when you let one cross into the other.",
    anchor: "phase-boundary",
    alsoSee: [
      "concentrated-phase",
      "dilute-phase",
      "mixing-chamber-vessel",
      "counterflow-exchangers",
    ],
    sections: [
      {
        heading: "Two liquids that will not mix",
        level: "concept",
        body: "Cool a mixture of helium-3 and helium-4 below about 867 mK and it stops being one liquid. It separates into a concentrated phase that is nearly pure helium-3, and a dilute phase that is helium-3 dissolved in helium-4. The concentrated phase floats, because it is the lighter of the two, and a visible surface forms between them.",
      },
      {
        heading: "Crossing the surface absorbs heat",
        level: "physics",
        body: "A helium-3 atom in the dilute phase has a higher enthalpy than one in the concentrated phase. So an atom crossing downward through the boundary has to take that energy from somewhere, and it takes it from its surroundings. This is exactly evaporation, but with the dilute phase, rather than a vapour, as the thing being evaporated into.",
      },
      {
        heading: "The 6.6 % that makes it work at absolute zero",
        level: "physics",
        body: "Ordinary evaporative cooling dies out at low temperature because the vapour pressure collapses: there is eventually nowhere for an atom to evaporate to. Helium-3 remains about 6.6 % soluble in helium-4 all the way to absolute zero. The dilute phase never empties, so there is always somewhere to cross into, and the cooling never switches off. This single number is the reason the method exists.",
      },
      {
        heading: "Cooling power goes as T²",
        level: "mathematics",
        body: "Q̇ = ṅ₃(95 T_mix² − 11 T_in²) watts, with the circulation rate in mol/s and temperatures in kelvin; in the ideal limit that is 84·ṅ₃·T². Halving the temperature quarters the available power. At 10 mK a machine has a hundredth of the cooling power it had at 100 mK, which is why heat leaks that are trivially small higher up become the thing that decides base temperature.",
      },
      {
        heading: "Why the heat exchangers matter so much",
        level: "engineering",
        body: "Helium-3 arriving at the mixing chamber warmer than the chamber costs cooling power that the T² law makes very expensive. So the incoming stream is run against the outgoing one through a stack of counterflow exchangers packed with sintered silver. The obstacle is Kapitza resistance, the thermal boundary resistance between helium and metal, which rises roughly as 1/T³, and the only available answer to it is surface area.",
      },
      {
        heading: "Go and look",
        level: "concept",
        body: "Descend into the refrigerator and then into the mixing chamber. The boundary is there, with the two populations either side of it drawn at their real relative densities, and the console lets you load the chamber until the two phases merge.",
      },
    ],
    caveat:
      "This module covers the cooling mechanism, not the engineering of a whole machine: nothing here about cool-down procedure, thermometry, vibration isolation, or the magnet systems many of these cryostats also carry.",
  },
  {
    id: "m18-the-still",
    number: "18",
    title: "The still, and what actually drives circulation",
    summary: "No pump touches the mixing chamber. So why does helium-3 keep crossing?",
    anchor: "still-liquid",
    alsoSee: ["still-vapour", "still-surface", "still-heater", "dilute-return-line", "film-burner"],
    sections: [
      {
        heading: "The question the mixing chamber does not answer",
        level: "concept",
        body: "Helium-3 crossing the phase boundary produces cooling, but only while it keeps crossing. Nothing in the mixing chamber pushes it. The force that keeps the process running is generated somewhere else entirely: a metre or so above, in a pot of liquid held at about 0.7 K and continuously pumped.",
      },
      {
        heading: "One species leaves, the other stays",
        level: "physics",
        body: "At 0.7 K the vapour pressure of helium-4 has collapsed to almost nothing, while helium-3's is still substantial, a ratio of somewhere between a hundred and a thousand. So although the liquid in the still is roughly 99 % helium-4, the vapour above it is over 90 % helium-3. Pumping that vapour removes helium-3 and leaves the helium-4 behind. There is no membrane and no filter; the selection is purely thermodynamic.",
      },
      {
        heading: "Osmotic pressure does the pulling",
        level: "physics",
        body: "Stripping helium-3 out at the still leaves the dilute phase there unsaturated, while the dilute phase in the mixing chamber sits at its saturation value of 6.6 %. That concentration difference, across a shared helium-4 background, is a real pressure difference, and it is what drives helium-3 up the return line and across the boundary below. The helium-4 itself is superfluid: no viscosity, carrying no entropy, taking no part in the cooling. It behaves as a mechanical vacuum that the helium-3 moves through almost as a gas would.",
      },
      {
        heading: "The heater is the throttle",
        level: "engineering",
        body: "Circulation rate is roughly the still heater power divided by the latent heat of helium-3 at the still temperature. More heat means more flow and more cooling power, but also a warmer still, a warmer returning stream, and heat exchangers that start to fall behind. Every machine has an optimum heater setting, found by trimming it and watching the mixing chamber thermometer, and past that optimum turning it up makes base temperature worse.",
      },
      {
        heading: "A small part that decides whether it works",
        level: "engineering",
        body: "Superfluid helium-4 has no viscosity, so nothing stops it creeping up any wall it touches as a film about thirty nanometres thick. Left alone it climbs out of the still, reaches the warm pumping line, evaporates there, and both removes helium the machine needs and dumps heat where it can least afford it. A narrow orifice at the pumping line (or a small deliberate heater) reduces the perimeter the film can travel along, and that is the whole fix.",
      },
    ],
    caveat:
      "Still design varies considerably between manufacturers, particularly in how the film flow is handled and in whether the still is fed directly or through a separate heat exchanger.",
  },
  {
    id: "m19-the-helium-supply",
    number: "19",
    title: "The helium supply and the closed circuit",
    summary: "Where the helium-3 lives, why the loop is sealed, and what breaks it.",
    anchor: "gas-handling-system",
    alsoSee: ["storage-dumps", "cold-trap", "flow-impedance", "he3-circulation-pump"],
    sections: [
      {
        heading: "The circuit does not end at the cryostat",
        level: "concept",
        body: "Most of the helium-3 in a running dilution refrigerator is not cold. It is a gas at room temperature, in a rack of pumps and valves standing beside the machine: drawn off the still, cleaned, compressed, and sent back down the condensing line. Drawing the refrigerator on its own makes the helium look like a supply being consumed, which is the one conclusion a reader must not reach.",
      },
      {
        heading: "Helium-3 is scarce for a specific reason",
        level: "physics",
        body: "Helium-3 is about one part in ten million of natural helium, far too rare to extract from gas wells at any useful rate. Essentially the entire world supply is a decay product of tritium held in nuclear weapons stockpiles, which makes it a limited resource with an unusual supply chain. A machine's charge is worth a substantial fraction of the machine, and that, rather than any physical necessity, is why the circuit is sealed rather than vented.",
      },
      {
        heading: "The impedance, and what blocks it",
        level: "engineering",
        body: "A capillary a few tens of micrometres across sits below the condenser, holding the upstream pressure high enough that the helium-3 stays liquid. It is the narrowest passage in the circuit, and a trace of air or pump oil freezing in it stops circulation entirely. A liquid-nitrogen cold trap on the return path is what prevents that, and a blocked impedance remains the most common practical failure of these machines: it forces a warm-up, and costs days.",
      },
      {
        heading: "Cool-down is a sequence, not a switch",
        level: "engineering",
        body: "The pulse tube precools the machine to about 4 K over many hours. Only then is the mixture condensed in from the storage vessels, and only once there is liquid in the circuit does circulation start. Doing it in the wrong order at best wastes a day and at worst blocks the impedance. Warming up runs the sequence backwards, recovering the whole charge into the vessels before the machine is allowed to reach room temperature.",
      },
    ],
    caveat:
      "Gas handling systems vary enormously in layout and degree of automation, and are often in a neighbouring room. Nothing here covers leak detection or purification procedure, both of which are substantial subjects of their own.",
  },
];

export const MODULE_BY_ID = new Map(MODULES.map((entry) => [entry.id, entry]));
