/**
 * The reader-facing copy for /learn: what each level is about, what it
 * assumes, what it leaves you able to do, and one plain line per lesson.
 *
 * It replaces the captions that lived in conceptMap.js beside the atlas
 * geometry. Those were written to sit on a figure, in a figure's compressed
 * voice ("period finding wearing a number-theory hat"); these are written to be
 * read by someone deciding where to start, so they follow the content voice in
 * CLAUDE.md: short sentences, no em dash. learningPath.test.js holds this table
 * to the roster, so a lesson added to lib/lessons.js without a line here fails.
 */

export const LEVELS = {
  beginner: {
    part: 1,
    title: 'Qubits and gates',
    intro:
      'Start with one qubit. Learn what its state is, how gates change it, what superposition means, what happens when you measure, and how two qubits become entangled.',
    needs: 'Basic algebra. No physics needed.',
    after: 'You can read and build small circuits and predict what they will measure.',
  },
  intermediate: {
    part: 2,
    title: 'Algorithms and protocols',
    intro:
      'Move from one qubit to many. Send information with entanglement, run the famous quantum algorithms step by step, and see how noise and error correction change the picture.',
    needs: 'Level 1, or you are comfortable with Dirac notation and simple gates.',
    after: 'You understand how the main quantum algorithms work and why noise limits them.',
  },
  hardware: {
    part: 3,
    title: 'Hardware and devices',
    intro:
      'Meet the machine. See what physical object holds a qubit, design a transmon from its two energies, and follow seven technologies from the chip to the refrigerator around it.',
    needs: 'Level 1. Level 2 helps but is not required.',
    after: 'You can read a hardware announcement and say which trade the team made, design a transmon by hand, and name every part of the machine around it.',
  },
  advance: {
    part: 4,
    title: 'Scaling and error correction',
    intro:
      'Ask what it takes to run an algorithm for real. Factor numbers with Shor, simulate physical systems, solve optimisation problems, and protect qubits with surface codes.',
    needs: 'Level 2, especially the Fourier transform, phase estimation and error correction.',
    after: 'You can judge whether an algorithm could run on real hardware, and at what cost.',
  },
  research: {
    part: 5,
    title: 'Research frontiers',
    intro:
      'Explore the questions scientists are still working on. Each lesson explains an open problem and comes with a simulator so you can test the ideas yourself.',
    needs: 'Level 4, or a solid background in quantum algorithms and error correction.',
    after: 'You are ready to read current papers and rebuild their results in a project.',
  },
}

// Grouped by the level each lesson is filed under (see LEVELS above).
export const LESSON_BLURBS = {
  // Level 3 (hardware)
  qubit_modalities: 'What physically holds a qubit, why a transmon is two numbers, and the trade every platform makes.',
  superconducting_chip: 'The junction, the readout resonator, the heavy hex lattice, and where a transmon lifetime goes.',
  trapped_ions_and_atoms: 'The Paul trap, photon counting readout, gates through shared motion, and the Rydberg blockade.',
  diamond_and_spin_qubits: 'The NV centre in diamond: made, read with light, sensing a proton, networking. Then silicon spins.',
  cryogenics_and_control: 'Why 15 mK, the fridge as five heat budgets, a pulse as an angle, and the amplifier chain.',
  running_on_hardware: 'Shot noise, error bars, readout errors and their correction, and a circuit sent to a real chip.',
  pulse_level_control: 'Gates as microwave pulses: Rabi, detuning, calibration, leakage, DRAG and cross-resonance.',
  sensors_in_the_field: 'Quantum sensors at work: NV magnetometers, atomic clocks and atom-interferometer gravimeters.',
  photonic_computing: 'Computing with light: beam splitters, two-photon interference, KLM gates, boson sampling and fusion.',
  // Level 1
  qubits_states: 'What a qubit is, how its state is written, and the Bloch sphere that pictures it.',
  single_gates: 'The gates that rotate one qubit, and what each one does to its state.',
  superposition: 'What a superposition is, why it is not a hidden coin, and how phase and interference use it.',
  measurement: 'What happens when you read a qubit, and how to predict the result.',
  entanglement: 'Two qubits that share one state, so neither has a state of its own.',
  complex_numbers: 'What amplitudes are made of: the complex plane, polar form, Euler’s formula, conjugates and phase.',
  vectors_and_kets: 'States as lists of complex numbers: kets, inner products, length, bases and projection.',
  matrices_and_operators: 'Gates and observables as matrices: products, adjoints, unitaries, eigenvalues and commutators.',
  tensor_products: 'How qubits combine: the tensor product of states and gates, and the test for entanglement.',
  probability_for_quantum: 'Distributions, averages, sampling error, joint and conditional probability, and the Born rule.',
  differential_equations: 'How a quantity changes in time: initial value problems and the free, damped and driven oscillator.',
  wave_equation: 'PDEs and boundary conditions: standing and travelling waves, and light as an electromagnetic wave.',
  statistics_and_noise: 'Gaussians, the central limit theorem, thermal averages, and how noise is measured.',

  // Level 2
  multi_qubit_system: 'How several qubits combine into one state, and why that state grows so fast.',
  superdense_coding: 'Send two classical bits by moving only one qubit.',
  quantum_teleportation: 'Move an unknown qubit state to another place using entanglement.',
  deutsch_jozsa: 'Your first quantum speedup: answer a question with a single query.',
  qft: 'The quantum version of the Fourier transform, used inside many algorithms.',
  phase_estimation: 'Measure a hidden phase precisely. The engine behind Shor and chemistry.',
  grovers_algorithm: 'Search an unsorted list with quadratically fewer queries than any classical method.',
  vqe: 'Find a molecule\'s lowest energy with a short circuit and a classical optimiser.',
  noise_model: 'How real hardware makes mistakes: decoherence, gate errors and readout errors.',
  density_matrices: 'The matrix that describes any state, mixtures and halves of pairs included.',
  quantum_channels: 'Every physical process as one map on ρ: Kraus operators, the environment, and no-cloning.',
  quantum_key_distribution: 'Share a secret key with single qubits, and catch anyone who listens from the errors they leave.',
  gate_decomposition: 'Any gate from a few native ones: Euler angles, CNOT counts, Toffoli, and Clifford plus T.',
  ramsey_interferometry: 'Turn a field into a phase and a phase into a probability: fringes, dephasing, echo, best wait time.',
  query_complexity: 'Counting oracle calls: Bernstein-Vazirani, Simon’s algorithm, and what a query separation proves.',
  quantum_error_correction: 'Spread one qubit over several so errors can be found and fixed.',

  // Level 4 (advance)
  shors_algorithm: 'Factor large numbers fast, and why that threatens today\'s encryption.',
  hamiltonian_simulation: 'Simulate how a physical system changes over time on a quantum computer.',
  qaoa: 'Tackle optimisation problems by alternating two simple circuits and tuning them.',
  quantum_walks: 'The quantum version of a random walk, which spreads quadratically faster.',
  surface_code: 'The leading error correcting code, and the error rate it needs to work.',
  distance_measures: 'How well any experiment can tell two states apart: trace distance and fidelity.',
  quantum_entropy: 'Entropy in bits, entanglement measured by it, and why a qubit carries one bit at most.',
  bell_inequalities: 'The CHSH inequality and its quantum ceiling, GHZ, and the loopholes a real test must close.',
  entanglement_based_qkd: 'Keys from entangled pairs, a source nobody has to trust, and security read off a Bell test.',
  qkd_in_practice: 'Error correction, privacy amplification and decoy states: how raw detections become a secret key.',
  quantum_repeaters: 'Entanglement swapping and purification derived, nested into a repeater, and its three generations.',
  transpilation_and_routing: 'Fit a circuit to a chip: layout, SWAP routing, heavy hex, and the passes a transpiler runs.',
  benchmarking: 'How good is a quantum computer: randomised benchmarking, cross-entropy and quantum volume.',
  quantum_limits: 'Fisher information, the Cramér-Rao bound, and the standard quantum and Heisenberg limits.',
  entangled_probes: 'GHZ states that gather N times the phase, why noise undoes them, and squeezed spins that survive it.',
  optimality_of_grover: 'Proofs that search needs √N queries: the hybrid argument, the polynomial method, and what follows.',
  complexity_classes: 'Where quantum computers sit among complexity classes, and why sampling is believed hard classically.',
  hhl_algorithm: 'The quantum linear systems algorithm step by step, what it outputs, and when its speedup holds.',
  measurement_based_computing: 'Computing by measuring an entangled resource state: cluster states, byproducts and adaptive angles.',
  adiabatic_computing: 'Slowly changing a Hamiltonian to its answer: the gap, the run time, annealers and QUBO.',
  postulates_and_dirac: 'The rules of quantum mechanics in bra-ket form: states, observables, measurement and time evolution.',
  one_dimensional_potentials: 'Wells, steps and barriers: bound states, quantised energies and tunnelling.',
  quantum_harmonic_oscillator: 'Ladder operators, evenly spaced energies, the ground state and coherent states.',
  approximation_methods: 'What to do when nothing solves exactly: perturbation theory and the variational principle.',
  angular_momentum_and_spin: 'Angular momentum algebra, spin one half, Pauli matrices and adding two spins.',
  identical_particles: 'Bosons and fermions: exchange symmetry, the Pauli principle and Hong-Ou-Mandel.',
  open_quantum_systems: 'When a system is not alone: decoherence, T1 and T2, and the Lindblad equation.',
  shannon_entropy: 'Measuring information in bits: entropy, joint and conditional entropy, and mutual information.',
  channel_coding: 'Shannon’s two coding theorems: compressing a source, and sending reliably over a noisy channel.',
  entanglement_measures: 'How much entanglement a state holds: entanglement entropy, concurrence, negativity and distillation.',
  quantum_channel_capacity: 'What a noisy quantum channel can carry: the Holevo bound, classical and quantum capacity.',
  python_and_algorithms: 'Python for quantum work: lists, dictionaries and arrays, sorting, searching and counting cost.',
  qasm_and_qiskit: 'Circuits as OpenQASM text and as Qiskit programs: simulating, transpiling and counting shots.',
  qutip_simulations: 'States, operators and Hamiltonians in QuTiP: closed systems with sesolve, open systems with mesolve.',
  cirq_and_pennylane: 'The same circuits in Cirq and PennyLane, circuit gradients, and where Julia and CUDA-Q fit.',
  classical_sensing_and_noise: 'How a detector turns light into a signal, and the shot, Johnson, telegraph and 1/f noise in it.',
  quantum_measurement_theory: 'Beyond projective measurement: POVMs, weak measurement, back-action, the SQL and QND.',
  states_of_light: 'Fock, coherent, thermal and squeezed states of light, their photon statistics and quadrature noise.',
  phase_space_and_tomography: 'Drawing a state of light: Wigner, Husimi Q and P functions, and rebuilding a state from data.',
  quantum_photodetection: 'Detectors as quantum measurements: photon counting, homodyne and heterodyne, and efficiency.',
  electronics_for_quantum: 'Logic, adders and flip-flops, then RLC filters, Q factor, diodes and op amps for the quantum lab.',
  experiments_showing_quantum: 'Five experiments that forced quantum theory: photoelectric, Franck-Hertz, Balmer, Compton, band gap.',
  optical_bench: 'Beam splitters, polarisers, wave plates and gratings, then the Michelson and Mach-Zehnder.',

  // Level 5 (research)
  variational_quantum_algorithms: 'Hybrid quantum and classical algorithms, and why they can be hard to train.',
  quantum_machine_learning: 'Quantum models for learning from data, and where they really help.',
  topological_quantum_computing: 'Qubits protected by their shape, built by braiding exotic particles.',
  quantum_chemistry: 'Using quantum computers to calculate molecular energies, and what it costs.',
  fault_tolerant_quantum_computing: 'Running long, reliable computations on qubits that make errors.',
  quantum_networking: 'Linking quantum computers with entanglement to build a quantum internet.',
  post_quantum_cryptography: 'Why Shor forces new public-key cryptography, the lattice schemes replacing it, and how to migrate.',
  dequantization: 'When a classical algorithm matches a claimed quantum speedup, and how to compare the two fairly.',
  bosonic_codes: 'Qubits encoded in an oscillator: cat codes with biased noise, GKP grids, and their experiments.',
}
