import type { ComponentId, ContentRecord } from "../schema";

/**
 * Explanations for the stages below the machine.
 *
 * This is where the physics has to be right rather than merely evocative. Two
 * standards apply throughout: an equation never appears without the physical
 * intuition it encodes, and a picture that exaggerates a dimension says so.
 */
export const QUANTUM_CONTENT: Record<ComponentId, ContentRecord> = {
  // ------------------------------------------------------------ package
  "package-body": {
    tagline: "A machined microwave enclosure, not just a box.",
    summary:
      "The body holds the chip in a shallow cavity and provides the electrical ground it sits against.",
    engineering:
      "Usually oxygen-free copper or aluminium, gold-plated for surface conductivity and to resist oxidation. The cavity dimensions are chosen deliberately: an enclosure is a resonator, and its box modes must be pushed well clear of the qubit and resonator frequencies.",
    physics:
      "The package sets the electromagnetic boundary conditions the on-chip circuits see. A box mode landing near a qubit frequency gives that qubit a new, lossy channel to decay into, so packaging is a coherence problem, not just a mechanical one.",
  },
  "package-lid": {
    tagline: "Closes the cavity and completes the shielding.",
    summary: "The lid seals the package, keeping stray light and fields away from the chip.",
    engineering:
      "Bolted down with many fasteners around the perimeter, not for pressure, but for continuous electrical contact. A gap in that seam is a slot antenna, letting radiation in and letting the cavity's fields leak out.",
    physics:
      "Infrared photons that reach the chip break Cooper pairs and create quasiparticles, which dissipate energy and shorten T₁. Light-tight construction is one of the cheapest coherence improvements available.",
  },
  "package-interposer": {
    tagline: "Routes microwave signals from connector to chip.",
    summary:
      "A small circuit board that carries each signal from the package's connectors to the edge of the chip.",
    engineering:
      "Impedance is held at 50 Ω the whole way. Any discontinuity (a bad transition, a stub, an unmatched launch) reflects part of the signal, which shows up as ripple in the readout response and as distortion in the control pulses.",
  },
  wirebonds: {
    tagline: "Short wires carrying signals and ground onto the chip.",
    summary:
      "Fine aluminium wires arcing from the board to pads on the chip's edge, connecting the two.",
    engineering:
      "Placement is not arbitrary. Ground bonds are distributed around the perimeter to suppress slotline modes that would otherwise propagate between ground planes. A bond is also an inductor, so its length is kept short.",
    physics:
      "Poorly bonded chips develop spurious modes that couple to qubits and degrade coherence. This is a routine, and routinely underestimated, source of unexplained performance loss.",
  },
  "package-connectors": {
    tagline: "Where the cryogenic coax meets the package.",
    summary: "Microwave connectors bringing each control and readout line into the enclosure.",
    engineering:
      "Connector count is the practical limit on how many lines can reach a chip in a given package, and one of the reasons multiplexed readout matters so much.",
  },
  "quantum-chip": {
    tagline: "Superconducting circuits patterned on a bare substrate.",
    summary:
      "A few millimetres across. Every qubit, resonator and coupler in the processor is a pattern in a thin superconducting film on this chip.",
    engineering:
      "A thin film (typically aluminium, niobium or tantalum) deposited on silicon or sapphire and patterned lithographically. Qubits, resonators, couplers and feedlines are all the same kind of object: coplanar superconducting structures whose geometry sets their electrical properties.",
    physics:
      "There is nothing microscopic about these circuits in the usual sense. They are hundreds of micrometres across, containing billions of atoms. They behave quantum mechanically because superconductivity makes the whole condensate move as one degree of freedom, and because the junction makes that degree of freedom anharmonic.",
    conceptualNote:
      "The lattice shown is a small square array chosen for clarity. Real processors use various connectivity graphs (square, heavy-hex and others) and have far more qubits.",
  },

  // --------------------------------------------------------------- chip
  "chip-substrate": {
    tagline: "The surface the circuits live on, and a source of loss.",
    summary:
      "High-purity silicon or sapphire. Its quality matters as much as the metal patterned on it.",
    engineering:
      "Surface preparation is a major research effort: much of the loss in these devices lives in a few nanometres at the interfaces, not in the bulk. Substrate choice, etching and cleaning steps are all levers on coherence.",
    physics:
      "Amorphous oxides on the surfaces host two-level-system defects that couple to the qubit's electric field and absorb energy. Reducing participation of these interfaces, by geometry or by materials, is one of the main routes to longer T₁.",
  },
  "chip-qubits": {
    tagline: "Each cross-shaped pad is one transmon.",
    summary:
      "The array of qubits. Each is a superconducting circuit with its own frequency, its own control line and its own resonator.",
    engineering:
      "Frequencies are deliberately staggered across the array so that neighbours do not collide. Frequency crowding (too many qubits needing distinct, well-separated frequencies) is a genuine scaling constraint, and one reason tunable couplers are attractive.",
    physics:
      "Each qubit is an independent anharmonic oscillator. What makes the array a processor rather than a collection is the controlled coupling between neighbours.",
  },
  "chip-resonators": {
    tagline: "One per qubit, each at its own frequency.",
    summary:
      "Meandered lines that act as small microwave resonators. Each is coupled to one qubit and used to read it out.",
    engineering:
      "The meander is a packaging trick: resonant frequency is set by electrical length, and folding a long line into a small area is how a several-millimetre resonator fits beside its qubit.",
    physics:
      "Coupling is dispersive: the resonator is detuned far enough from the qubit that they do not exchange energy, but close enough that the resonator's frequency depends on the qubit's state. That state-dependent shift is what a measurement actually detects.",
  },
  "chip-couplers": {
    tagline: "How neighbouring qubits interact, and how they stop.",
    summary:
      "Structures linking adjacent qubits, which is what makes two-qubit gates possible.",
    engineering:
      "Couplers may be fixed or tunable. Tunable couplers add control lines and complexity but allow the interaction to be turned nearly off when idle, which suppresses the residual always-on coupling that otherwise causes correlated errors.",
    physics:
      "A two-qubit gate needs an interaction that can be switched on for a controlled duration. Always-on coupling means qubits are always slightly entangling, whether or not a gate was requested: a systematic error source that grows with circuit depth.",
    conceptualNote:
      "Nearest-neighbour connectivity on a square grid is shown. Connectivity is an architectural choice and differs between platforms.",
  },
  "chip-feedline": {
    tagline: "One line reads many qubits.",
    summary:
      "A single transmission line running past all the resonators, carrying every readout signal at once.",
    engineering:
      "Each resonator is given a distinct frequency, so a comb of tones sent down one line probes them all simultaneously and the returning signal is separated in software. This frequency multiplexing is what keeps the cryogenic cable count from scaling with qubit count.",
    physics:
      "Multiplexing works because the resonators are narrowband and well separated in frequency. Its limits are set by the amplifier's bandwidth and dynamic range.",
  },
  "transmon-cell": {
    tagline: "One qubit: two big pads and one tiny junction.",
    summary:
      "A single transmon. Nearly all of what you see is a capacitor; the quantum behaviour comes from a junction too small to make out at this magnification.",
    engineering:
      "The large pads set the capacitance, and therefore the charging energy E_C. The junction sets the Josephson energy E_J. The designer chooses both, and the ratio between them is what defines the qubit's character.",
    physics:
      "An ordinary LC circuit is a harmonic oscillator: its energy levels are evenly spaced, so a pulse tuned to the 0→1 transition drives 1→2 just as strongly and the system cannot be confined to two levels. The junction is a nonlinear inductor, which makes the ladder uneven. That unevenness is what allows two levels to be addressed as a qubit.",
    mathematics:
      "The transmon Hamiltonian is H = 4E_C(n − n_g)² − E_J cos φ. In the transmon regime E_J/E_C ≫ 1 the transition frequency is approximately ℏω₀₁ ≈ √(8E_J E_C) − E_C, and the anharmonicity is approximately α ≈ −E_C. Both follow from expanding the cosine: the quadratic term gives an oscillator, and the quartic term gives the anharmonicity.",
  },

  // ----------------------------------------------------------- transmon
  "shunt-capacitor": {
    tagline: "Large on purpose: it is what tames charge noise.",
    summary:
      "The two big pads form a capacitor. Making it large is the single design decision that turns a fragile charge qubit into a robust transmon.",
    engineering:
      "A large capacitance means a small charging energy E_C, which pushes the ratio E_J/E_C high. The cost is a smaller anharmonicity, so gates must be slower or more carefully shaped. This is the central trade-off in transmon design, and it is a trade-off, not a free win.",
    physics:
      "Earlier charge qubits were exquisitely sensitive to stray charges moving in the substrate, because their energy levels depended strongly on the offset charge n_g. Increasing E_J/E_C suppresses that dependence (the charge dispersion) dramatically.",
    mathematics:
      "The asymmetry is what makes the transmon work: charge dispersion falls off exponentially in √(E_J/E_C), while anharmonicity falls only as a weak power law, roughly (E_J/E_C)^(−1/2). So a modest increase in the ratio buys an enormous reduction in charge sensitivity for a small loss of anharmonicity. E_C = e²/2C_Σ, so a bigger capacitor means a smaller E_C.",
  },
  "josephson-junction": {
    tagline: "The nonlinear element the whole qubit is built around.",
    summary:
      "A gap of a nanometre or two between two superconductors. Everything quantum about this circuit comes from here.",
    engineering:
      "Typically aluminium / aluminium oxide / aluminium, made by depositing aluminium, oxidising the surface under controlled conditions, then depositing a second layer. The barrier thickness sets the critical current exponentially, which is why junction fabrication reproducibility directly limits how tightly qubit frequencies can be targeted.",
    physics:
      "A junction behaves as a nonlinear inductor: its inductance depends on the current flowing through it. That is what an LC oscillator lacks and what a qubit needs. It is the only nonlinear, non-dissipative circuit element available at these temperatures: capacitors and ordinary inductors are linear, and resistors would destroy coherence.",
    mathematics:
      "The current-phase relation is I = I_c sin φ, and the voltage across the junction is V = (ℏ/2e) dφ/dt. Together these give an effective inductance L_J = ℏ / (2e I_c cos φ), which depends on φ. That is the nonlinearity. The associated Josephson energy is E_J = Φ₀I_c/2π = ℏI_c/2e.",
  },
  "readout-resonator": {
    tagline: "Its frequency shifts depending on the qubit's state.",
    summary:
      "A small resonator beside the qubit. Measuring it, rather than the qubit, is how the state is read.",
    engineering:
      "Deliberately detuned from the qubit by far more than their coupling strength. Getting this wrong in either direction is costly: too close and the resonator becomes a decay channel for the qubit; too far and the state-dependent shift becomes too small to measure quickly.",
    physics:
      "In the dispersive regime the qubit and resonator cannot exchange energy, but the resonator's frequency is pulled by ±χ depending on whether the qubit is in |0⟩ or |1⟩. Probing at a fixed frequency therefore returns a signal whose phase encodes the qubit state: a measurement of the qubit that never directly touches it.",
    mathematics:
      "Dispersive coupling gives H ≈ ℏ(ω_r + χσ_z)a†a, with χ ≈ g²/Δ · (α/(Δ + α)) for a transmon, where g is the coupling strength, Δ = ω_q − ω_r the detuning and α the anharmonicity. The measurement distinguishes two resonator frequencies separated by 2χ.",
  },
  "drive-line": {
    tagline: "Delivers the microwave pulse that performs a gate.",
    summary:
      "A line running close to the qubit, capacitively coupled to it, carrying the control pulse.",
    engineering:
      "Coupling strength is a compromise: strong enough to drive the qubit with reasonable power, weak enough that the line does not become a significant decay channel. That trade-off is set by geometry at design time.",
    physics:
      "A resonant microwave drive causes Rabi oscillation between |0⟩ and |1⟩. The rotation angle is set by the integral of the pulse envelope, and the rotation axis by the pulse's phase relative to the qubit. A π pulse is simply an envelope whose area drives exactly half a Rabi cycle.",
    mathematics:
      "For a resonant drive of amplitude Ω(t), the rotation angle is θ = ∫Ω(t)dt. Choosing the phase of the drive selects the axis in the equatorial plane. An X gate and a Y gate differ only by 90° of phase on the same pulse.",
  },
  "transmon-substrate": {
    tagline: "The interfaces here host the defects that limit lifetimes.",
    summary:
      "The bare surface between and beneath the metal. It looks like empty space and is anything but.",
    physics:
      "Two-level-system defects in the amorphous oxides at the metal-substrate, metal-air and substrate-air interfaces couple to the qubit's electric field. They absorb energy and, because individual defects drift, they make coherence fluctuate over hours. Modern designs reduce how much of the qubit's field sits in these regions.",
    engineering:
      "This is why materials work (tantalum films, improved etches, surface treatments) has produced some of the largest recent coherence gains, rather than circuit design changes.",
  },

  // ----------------------------------------------------------- junction
  "junction-electrode-top": {
    tagline: "Superconducting aluminium: charge moves in pairs.",
    summary:
      "One side of the junction. Below its transition temperature the electrons here pair up and move without resistance.",
    engineering:
      "Aluminium is the usual choice for the junction electrodes: it oxidises to form a well-behaved, self-limiting barrier, which is exactly what is needed to make a reproducible tunnel junction.",
    physics:
      "Below its critical temperature (about 1.2 K for aluminium), electrons bind into Cooper pairs through a phonon-mediated attraction. The pairs condense into a single collective quantum state described by one macroscopic wavefunction with a well-defined phase. That single shared phase is what makes a circuit this large behave as one quantum degree of freedom.",
    mathematics:
      "The condensate is described by ψ = √n e^(iθ), with n the pair density and θ the macroscopic phase. It is the difference in θ across the barrier that appears as φ in the junction relations.",
    conceptualNote:
      "Shown as a cutaway: the electrodes are drawn translucent so the paired carriers inside are visible. The paired dots illustrate that charge moves in pairs. They are not a depiction of the pair wavefunction, which is delocalised over a distance far larger than the spacing drawn here.",
  },
  "tunnel-barrier": {
    tagline: "A nanometre of oxide that Cooper pairs cross coherently.",
    summary:
      "A thin insulating layer between the two superconductors. Classically nothing should cross it. Quantum mechanically, pairs tunnel through, and that is the Josephson effect.",
    engineering:
      "Grown by exposing the first aluminium layer to oxygen under controlled pressure and time. Because the tunnelling probability depends exponentially on thickness, sub-nanometre variation produces large spreads in critical current, which is the root cause of qubit frequency scatter across a wafer.",
    physics:
      "Single-electron tunnelling through an insulator is ordinary. What is remarkable here is that *pairs* tunnel coherently, carrying the condensate's phase with them, so a supercurrent flows across the barrier with no voltage across it. The size of that current depends on the phase difference between the two condensates.",
    mathematics:
      "I = I_c sin φ, where φ = θ₁ − θ₂ is the phase difference across the barrier. With no voltage applied, a current up to I_c flows for a static φ: a DC supercurrent through an insulator. Apply a voltage and φ winds at dφ/dt = 2eV/ℏ, producing an oscillating current: the AC Josephson effect.",
    conceptualNote:
      "The barrier is drawn far thicker than it is. At true proportion (roughly 1 to 2 nm between electrodes hundreds of nanometres wide) it would be thinner than a pixel. The exaggeration is deliberate so the layer can be seen at all.",
  },
  "junction-electrode-bottom": {
    tagline: "The second condensate, with its own phase.",
    summary:
      "The other side of the junction. It has its own macroscopic phase, and the difference between the two phases is the qubit's coordinate.",
    physics:
      "The variable φ in the transmon Hamiltonian is exactly this phase difference. It is not a metaphor or a bookkeeping device: the qubit's quantum coordinate is the relative phase between two superconducting condensates separated by a nanometre of oxide.",
    engineering:
      "Deposited at a different angle from the first electrode in the standard shadow-evaporation process, which is how a junction is formed without breaking vacuum between the two depositions.",
  },
};
