/**
 * Search metadata for every route: title, description, canonical URL and
 * whether a crawler should index the page.
 *
 * One table, read two ways. `RouteMeta.jsx` applies it to the document on
 * every navigation, and `scripts/generate-sitemap.mjs` walks it at build time
 * to write `public/sitemap.xml`, so the sitemap cannot list a page the app
 * does not describe, or miss one it does.
 *
 * Deliberately plain data with no JSX in its import graph, because the sitemap
 * script runs in bare Node. That is why the lesson and project copy lives here
 * rather than being read off `lessons.js` (which imports icon components) or
 * `Projects.jsx`; `seo.test.js` holds both rosters to this table, so a lesson
 * added without search copy fails the suite instead of shipping untitled.
 *
 * The copy is written for the phrase a person would type ("grover's algorithm
 * explained", "online quantum circuit simulator"), and follows the content
 * voice: no em dashes. Titles here exclude the brand; `withBrand` adds it.
 */

import { chapterPagesFor } from '../components/chapters/chapterPages.js'
import { HARDWARE_LABS, labForKey } from './hardwareLabs.js'

export const SITE_URL = 'https://uncertainty.qauliumai.com'
export const SITE_NAME = 'Qaulium AI'

const HOME_TITLE = 'Learn Quantum Computing & Quantum Mechanics Online'
export const DEFAULT_DESCRIPTION =
  'Learn quantum computing from the ground up. Understand quantum mechanics, qubits, quantum hardware and algorithms like Grover and Shor with interactive simulations, a Qiskit compiler and 24 hands-on quantum projects. Free to start.'

// ── Lessons, keyed by canonical lesson id (the content file name) ──
export const LESSON_SEO = {
  // Track 1
  qubits_states: {
    name: 'Qubits and Quantum States',
    title: 'What Is a Qubit? Qubits and Quantum States Explained',
    description: 'Learn what a qubit is, how a quantum state is written with amplitudes and phase, and how the Bloch sphere shows every state. Interactive beginner lesson.',
  },
  single_gates: {
    name: 'Single Qubit Gates',
    title: 'Single-Qubit Quantum Gates: X, Y, Z, H, S and T',
    description: 'Understand single-qubit quantum gates (Pauli X, Y, Z, Hadamard, S, T) as turns on the Bloch sphere, with a live simulator you can drive yourself.',
  },
  superposition: {
    name: 'Superposition',
    title: 'Quantum Superposition Explained, with a Simulation',
    description: 'What quantum superposition really is, why it is not randomness, and how phase and interference change measurement results. Try it in a live simulator.',
  },
  measurement: {
    name: 'Measurement',
    title: 'Quantum Measurement and Collapse Explained',
    description: 'Learn how measuring a qubit works: the Born rule, measurement bases, collapse, and why repeated shots build a probability distribution. Beginner lesson.',
  },
  entanglement: {
    name: 'Entanglement',
    title: 'Quantum Entanglement Explained: Bell States',
    description: 'Understand quantum entanglement from the math up: Bell states, correlated measurements, and why entangled qubits cannot be described one at a time.',
  },
  // Track 2
  multi_qubit_system: {
    name: 'Multi-Qubit Systems',
    title: 'Multi-Qubit Systems: Tensor Products, CNOT and GHZ',
    description: 'Learn how qubits combine into registers: tensor products, the CNOT gate, Bell and GHZ states, and how to tell superposition from entanglement.',
  },
  superdense_coding: {
    name: 'Superdense Coding',
    title: 'Superdense Coding: Send Two Bits with One Qubit',
    description: 'Learn the superdense coding protocol step by step: how one shared entangled pair lets a single qubit carry two classical bits. Interactive circuit.',
  },
  quantum_teleportation: {
    name: 'Quantum Teleportation',
    title: 'Quantum Teleportation Protocol, Step by Step',
    description: "Understand quantum teleportation: the Bell measurement, classical communication and corrections that move a qubit's state without moving the qubit.",
  },
  deutsch_jozsa: {
    name: 'Deutsch-Jozsa Algorithm',
    title: 'Deutsch-Jozsa Algorithm Explained',
    description: 'Learn the Deutsch-Jozsa algorithm: quantum oracles, phase kickback, and how a single query tells a constant function from a balanced one.',
  },
  qft: {
    name: 'Quantum Fourier Transform',
    title: 'Quantum Fourier Transform (QFT) Explained',
    description: "Learn the quantum Fourier transform: how phase encodes frequency, the QFT circuit of Hadamards and controlled rotations, and why Shor's algorithm needs it.",
  },
  phase_estimation: {
    name: 'Quantum Phase Estimation',
    title: 'Quantum Phase Estimation (QPE) Algorithm Explained',
    description: "Understand quantum phase estimation: reading an eigenvalue's phase with controlled unitaries and the inverse QFT, the engine inside Shor's algorithm.",
  },
  grovers_algorithm: {
    name: "Grover's Algorithm",
    title: "Grover's Algorithm Explained: Quantum Search",
    description: "Learn Grover's search algorithm: the oracle, amplitude amplification, the diffusion operator, and why it finds a marked item in about √N steps.",
  },
  vqe: {
    name: 'Variational Quantum Eigensolver',
    title: 'Variational Quantum Eigensolver (VQE) Tutorial',
    description: 'Learn how the variational quantum eigensolver finds ground-state energies: ansatz circuits, expectation values and a classical optimizer in the loop.',
  },
  density_matrices: {
    name: 'Density Matrices',
    title: 'Density Matrices: Mixed States and the Partial Trace',
    description: 'Learn the density matrix: pure and mixed states, populations and coherences, the Bloch ball, eigenvalues as probabilities, and the partial trace of an entangled pair.',
  },
  quantum_channels: {
    name: 'Quantum Channels',
    title: 'Quantum Channels: Kraus Operators and No-Cloning',
    description: 'Learn quantum channels: the Kraus form, the Bloch ellipsoid, noise as a unitary on the qubit and its environment, complete positivity, and no-cloning from linearity.',
  },
  noise_model: {
    name: 'Noise Models',
    title: 'Quantum Noise Models: Why Real Qubits Make Errors',
    description: 'Understand where quantum noise comes from: bit flips, phase flips, depolarizing noise and amplitude damping, and how each one changes a circuit.',
  },
  quantum_error_correction: {
    name: 'Quantum Error Correction',
    title: 'Quantum Error Correction Explained',
    description: 'Learn quantum error correction from the start: the bit-flip and phase-flip codes, syndrome measurement, and fixing errors without reading the data.',
  },
  // Track 3
  shors_algorithm: {
    name: "Shor's Algorithm",
    title: "Shor's Algorithm Explained: Quantum Factoring",
    description: "Learn Shor's algorithm: turning factoring into period finding, modular exponentiation, the quantum Fourier transform, and what it means for RSA.",
  },
  hamiltonian_simulation: {
    name: 'Hamiltonian Simulation',
    title: 'Hamiltonian Simulation and Trotterization Explained',
    description: 'Learn how quantum computers simulate physics: Hamiltonians, time evolution, Trotter product formulas, and how the error shrinks with more steps.',
  },
  qaoa: {
    name: 'QAOA',
    title: 'QAOA: Quantum Approximate Optimization Algorithm',
    description: 'Learn QAOA for combinatorial optimization: cost and mixer Hamiltonians, layered circuits, and solving Max-Cut with a variational quantum algorithm.',
  },
  quantum_walks: {
    name: 'Quantum Walks',
    title: 'Quantum Walks Explained: Coins, Spread and Search',
    description: 'Understand quantum walks: coin and shift operators, interference that spreads faster than a random walk, and walks that search for a marked node.',
  },
  quantum_key_distribution: {
    name: 'BB84 and Catching an Eavesdropper',
    title: 'Quantum Key Distribution: BB84 Step by Step',
    description: 'Learn BB84 quantum key distribution: the one-time pad, four states in two bases, sifting, the 25% error an intercept-and-resend attack leaves, and how sampling catches it.',
  },
  entanglement_based_qkd: {
    name: 'E91 and Device Independence',
    title: 'Entanglement-Based QKD: BBM92, E91 and Device Independence',
    description: 'Learn entanglement-based key distribution: BBM92 and its equivalence to BB84, untrusted sources, monogamy of entanglement, E91 with the CHSH test, and device-independent key rates.',
  },
  qkd_in_practice: {
    name: 'From Raw Bits to a Secret Key',
    title: 'QKD in Practice: Error Correction and Decoy States',
    description: 'Learn how a real QKD link makes its key: Cascade error correction and its leakage, privacy amplification by hashing, finite-key effects, the photon-number-splitting attack and decoy states.',
  },
  quantum_repeaters: {
    name: 'Entanglement Swapping and Purification',
    title: 'Quantum Repeaters: Swapping, Purification and Nesting',
    description: 'Learn how quantum repeaters work: entanglement swapping derived gate by gate, the BBPSSW and DEJMPS purification maps, heralded links and waiting time, nested repeaters and the three generations.',
  },
  post_quantum_cryptography: {
    name: 'Post-Quantum Cryptography',
    title: 'Post-Quantum Cryptography: Why Shor Forces It',
    description: 'Learn why Shor’s algorithm breaks RSA and elliptic curves, what Grover does to symmetric keys, harvest now and decrypt later, learning with errors, ML-KEM and the NIST standards, and hybrid migration.',
  },
  gate_decomposition: {
    name: 'Gate Sets and Decomposition',
    title: 'Gate Decomposition: ZYZ, CNOT Counts and Solovay-Kitaev',
    description: 'Learn how any quantum gate is built from a machine’s native gates: ZYZ Euler angles, virtual Z, three CNOTs for any two-qubit gate, the Toffoli, gate counting, and Clifford plus T with Solovay-Kitaev.',
  },
  transpilation_and_routing: {
    name: 'Coupling Maps, SWAPs and Heavy Hex',
    title: 'Transpilation and Routing: Coupling Maps and SWAPs',
    description: 'Learn how a transpiler fits a circuit to a real chip: coupling maps, SWAPs as three CNOTs, initial layout, routing by search and SABRE, heavy hex lattices, and the optimisation passes that follow.',
  },
  running_on_hardware: {
    name: 'Shots, Readout Mitigation, a Real Run',
    title: 'Running on Quantum Hardware: Shots and Readout Errors',
    description: 'Learn what happens when a circuit runs on a real quantum computer: shots and shot noise, error bars on expectation values, the readout confusion matrix and its inversion, reading a calibration, and a real run.',
  },
  pulse_level_control: {
    name: 'Pulses and DRAG',
    title: 'Pulse-Level Control: Rabi, Leakage and DRAG Explained',
    description: 'Learn how a gate becomes a microwave pulse: the rotating frame, Rabi oscillations and detuning, pulse envelopes and calibration, leakage to the transmon’s third level, DRAG derived, and cross-resonance gates.',
  },
  benchmarking: {
    name: 'RB, XEB and Quantum Volume',
    title: 'Quantum Benchmarking: RB, XEB and Quantum Volume',
    description: 'Learn how quantum computers are benchmarked: why state preparation and measurement errors hide gate errors, twirling, randomised benchmarking and its decay, interleaved RB, cross-entropy benchmarking and quantum volume.',
  },
  ramsey_interferometry: {
    name: 'Ramsey Interferometry',
    title: 'Ramsey Interferometry: How a Qubit Measures a Field',
    description: 'Learn Ramsey interferometry: a field as a precession phase, two π/2 pulses that turn phase into probability, fringes, shot-noise precision, T2* dephasing, spin echo for AC fields and the best wait time.',
  },
  quantum_limits: {
    name: 'The Limits of Measurement',
    title: 'Quantum Metrology: Fisher Information and the Heisenberg Limit',
    description: 'Learn the limits of quantum measurement: estimators, classical Fisher information, the Cramér-Rao bound, quantum Fisher information, the standard quantum limit, the Heisenberg limit and what noise does to both.',
  },
  entangled_probes: {
    name: 'GHZ Probes and Spin Squeezing',
    title: 'Entangled Sensors: GHZ States and Spin Squeezing',
    description: 'Learn how entanglement improves sensing: GHZ states that gather N times the phase, parity readout and its ambiguity, why dephasing removes the gain, collective spins, one-axis twisting and the Wineland squeezing parameter.',
  },
  sensors_in_the_field: {
    name: 'Sensors in the Field',
    title: 'Quantum Sensors: NV Magnetometers, Clocks and Gravimeters',
    description: 'Learn how quantum sensors work in practice: NV magnetometry by Ramsey and echo, ensembles against SQUIDs, atomic clocks and the Allan deviation, atom-interferometer gravimeters, and where quantum sensing wins today.',
  },
  complex_numbers: {
    name: 'Complex Numbers',
    title: 'Complex Numbers for Quantum Computing',
    description: 'Learn the complex numbers quantum computing uses: the complex plane, adding and multiplying, magnitude and angle, Euler’s formula, conjugates and |z|², global and relative phase, and why amplitudes interfere.',
  },
  vectors_and_kets: {
    name: 'Vectors and Kets',
    title: 'Vectors and Dirac Notation: Kets, Bras and Bases',
    description: 'Learn the vectors behind quantum states: kets as columns, the inner product with its conjugate, length and normalisation, bases and coordinates, changing basis, and projection as the source of the Born rule.',
  },
  matrices_and_operators: {
    name: 'Matrices and Operators',
    title: 'Matrices for Quantum Computing: Unitaries and Eigenvalues',
    description: 'Learn the matrices behind quantum gates and observables: a matrix acting on a vector, matrix products and order, the conjugate transpose, Hermitian and unitary matrices, eigenvalues and eigenvectors, and commutators.',
  },
  tensor_products: {
    name: 'Tensor Products',
    title: 'Tensor Products for Quantum Computing',
    description: 'Learn how qubits combine: the tensor product of vectors and matrices, why dimensions multiply, applying a gate to one qubit of many, the mixed product rule, product against entangled states, and qubit ordering.',
  },
  probability_for_quantum: {
    name: 'Probability for Quantum',
    title: 'Probability for Quantum Computing: Shots and Error Bars',
    description: 'Learn the probability quantum computing needs: distributions, mean and variance, sampling and the law of large numbers, binomial error bars, joint, marginal and conditional probability, and how amplitudes become probabilities.',
  },
  differential_equations: {
    name: 'Differential Equations',
    title: 'Differential Equations for Quantum Technologies: Oscillators',
    description: 'Learn ordinary differential equations from the start: initial value problems, exponential growth and decay, the free, damped and driven harmonic oscillator, resonance and Q factor, and how qubit control rests on them.',
  },
  wave_equation: {
    name: 'The Wave Equation',
    title: 'The Wave Equation: PDEs, Boundary Conditions and EM Waves',
    description: 'Learn partial differential equations through the wave equation: separation of variables, boundary value problems, standing waves and normal modes, travelling waves, and light as an electromagnetic wave from Maxwell’s equations.',
  },
  statistics_and_noise: {
    name: 'Statistics and Noise',
    title: 'Statistics and Noise: Gaussians, the CLT and Thermal Noise',
    description: 'Learn the statistics of measurement: Gaussian variables, the law of large numbers, the central limit theorem, Boltzmann and Gibbs averages, thermal fluctuations, Johnson noise, and characterising noise with Allan deviation and spectra.',
  },
  query_complexity: {
    name: 'Query Complexity',
    title: 'Query Complexity: Bernstein-Vazirani and Simon’s Algorithm',
    description: 'Learn query complexity: the black-box model, classical deterministic and randomised bounds, Bernstein-Vazirani, phase oracles, Simon’s algorithm and its exponential separation, and what such separations do and do not show.',
  },
  optimality_of_grover: {
    name: 'Lower Bounds and Why Grover Is Optimal',
    title: 'Why Grover Is Optimal: Quantum Query Lower Bounds',
    description: 'Learn why no quantum algorithm searches faster than Grover: the hybrid argument of Bennett, Bernstein, Brassard and Vazirani, the polynomial method, parity needing N/2 queries, and what lower bounds say about NP.',
  },
  complexity_classes: {
    name: 'BQP, NP and Sampling Hardness',
    title: 'Quantum Complexity Classes: BQP, NP and Sampling',
    description: 'Learn quantum complexity theory: P, NP and reductions, BPP and BQP, why BQP sits inside PSPACE, factoring and NP, postselection, the hardness of sampling from random circuits and boson sampling, and what is proved.',
  },
  hhl_algorithm: {
    name: 'HHL and Its Fine Print',
    title: 'The HHL Algorithm and Its Fine Print',
    description: 'Learn the HHL quantum linear systems algorithm: amplitude encoding, phase estimation on e^iAt, the controlled rotation that inverts eigenvalues, condition number and success probability, later improvements, and the fine print.',
  },
  dequantization: {
    name: 'Dequantization and Honest Baselines',
    title: 'Dequantization: When Quantum Speedups Disappear',
    description: 'Learn how claimed quantum machine learning speedups were dequantized: the recommendation system algorithm, Tang’s classical algorithm, length-squared sampling access, why low rank matters, which speedups survive, and honest baselines.',
  },
  measurement_based_computing: {
    name: 'Cluster States and MBQC',
    title: 'Measurement-Based Quantum Computing: Cluster States',
    description: 'Learn measurement-based quantum computing: graph and cluster states, their stabilizers, one-bit teleportation, Pauli byproducts and adaptive measurement angles, rotations along a wire, two-qubit gates, and why photonic machines use it.',
  },
  adiabatic_computing: {
    name: 'Adiabatic Computing and Annealing',
    title: 'Adiabatic Quantum Computing and Quantum Annealing',
    description: 'Learn adiabatic quantum computing: the adiabatic theorem, interpolating Hamiltonians, the minimum gap and the run time it sets, adiabatic search, quantum annealing hardware, QUBO and Ising encodings, and equivalence with circuits.',
  },
  postulates_and_dirac: {
    name: 'The Postulates in Dirac Notation',
    title: 'The Postulates of Quantum Mechanics in Dirac Notation',
    description: 'Learn the postulates of quantum mechanics with bras and kets: states in Hilbert space, observables as Hermitian operators, the Born rule and collapse, expectation values, commutators and uncertainty, and the Schrödinger equation.',
  },
  one_dimensional_potentials: {
    name: 'Potentials in One Dimension',
    title: 'Potentials in One Dimension: Wells, Barriers and Tunnelling',
    description: 'Learn one-dimensional quantum mechanics: the time-independent Schrödinger equation, the infinite and finite square well, bound states and quantised energies, steps and barriers, reflection and transmission, and quantum tunnelling.',
  },
  quantum_harmonic_oscillator: {
    name: 'The Quantum Harmonic Oscillator',
    title: 'The Quantum Harmonic Oscillator and Ladder Operators',
    description: 'Learn the quantum harmonic oscillator: energy levels ħω(n + ½), ladder operators and the number basis, the zero-point energy, Hermite wavefunctions, coherent states, and why resonators and transmons are oscillators.',
  },
  approximation_methods: {
    name: 'Perturbation and Variational Methods',
    title: 'Perturbation Theory and the Variational Method',
    description: 'Learn the approximation methods of quantum mechanics: first and second order non-degenerate perturbation theory, degenerate perturbation theory, the variational principle and its upper bound, and how VQE uses it.',
  },
  angular_momentum_and_spin: {
    name: 'Angular Momentum and Spin',
    title: 'Angular Momentum and Spin in Quantum Mechanics',
    description: 'Learn angular momentum in quantum mechanics: commutation relations, ladder operators, the allowed values of j and m, spin one half and the Pauli matrices, Stern-Gerlach, Larmor precession, and adding two spins into singlet and triplet.',
  },
  identical_particles: {
    name: 'Identical Particles',
    title: 'Identical Particles: Bosons, Fermions and Exchange',
    description: 'Learn identical particles in quantum mechanics: exchange symmetry, bosons and fermions, Slater determinants and the Pauli exclusion principle, exchange forces, Bose-Einstein and Fermi-Dirac statistics, and Hong-Ou-Mandel interference.',
  },
  open_quantum_systems: {
    name: 'Open Quantum Systems',
    title: 'Open Quantum Systems: Decoherence and the Lindblad Equation',
    description: 'Learn open quantum systems: why closed-system unitary evolution fails, system and environment, decoherence, amplitude damping and dephasing, T1 and T2, and the Lindblad master equation solved for a qubit.',
  },
  shannon_entropy: {
    name: 'Shannon Entropy',
    title: 'Shannon Entropy: Information, Surprise and Mutual Information',
    description: 'Learn classical information theory from the start: surprise and the bit, Shannon entropy, joint and conditional entropy, mutual information, relative entropy, and why entropy measures how far data can be compressed.',
  },
  channel_coding: {
    name: 'Channel Coding',
    title: 'Channel Coding: Shannon’s Source and Noisy Channel Theorems',
    description: 'Learn Shannon’s coding theorems: typical sequences, Huffman codes and source compression, the binary symmetric and erasure channels, channel capacity, repetition and Hamming codes, and reliable communication below capacity.',
  },
  entanglement_measures: {
    name: 'Measuring Entanglement',
    title: 'Measuring Entanglement: Entropy, Concurrence and Negativity',
    description: 'Learn how entanglement is quantified: LOCC and what a measure must satisfy, entanglement entropy for pure states, the PPT test and negativity, Wootters concurrence and entanglement of formation, Werner states, and entanglement distillation.',
  },
  quantum_channel_capacity: {
    name: 'Quantum Channel Capacity',
    title: 'Quantum Channel Capacity: Holevo, Coherent Information and Q',
    description: 'Learn the capacities of quantum channels: the Holevo bound and the HSW theorem, classical capacity of depolarising and erasure channels, coherent information and quantum capacity, entanglement-assisted capacity.',
  },
  python_and_algorithms: {
    name: 'Python, Data Structures and Algorithms',
    title: 'Python, Data Structures and Algorithms for Quantum Computing',
    description: 'Learn the Python quantum work needs: lists, tuples, dictionaries and sets, numpy arrays, functions, sorting and searching algorithms, big O cost, and writing a small statevector simulator in numpy.',
  },
  qasm_and_qiskit: {
    name: 'OpenQASM and Qiskit',
    title: 'OpenQASM and Qiskit: Writing and Running Quantum Circuits',
    description: 'Learn to program quantum circuits: OpenQASM 2 and 3 syntax, building circuits in Qiskit, statevector and shot simulation with Aer, parameters, transpiling to a device’s gate set, and reading counts.',
  },
  qutip_simulations: {
    name: 'Simulating Quantum Systems in QuTiP',
    title: 'QuTiP: Simulating Closed and Open Quantum Systems',
    description: 'Learn QuTiP for quantum simulation: Qobj states and operators, tensor products, Hamiltonians, closed-system evolution with sesolve, Rabi oscillations, open systems with collapse operators and mesolve, and a damped cavity.',
  },
  cirq_and_pennylane: {
    name: 'Cirq, PennyLane and Other Frameworks',
    title: 'Cirq and PennyLane: One Circuit in Several Frameworks',
    description: 'Learn to write the same quantum circuit in Cirq and PennyLane, compare them with Qiskit, take gradients of a circuit with the parameter-shift rule, train a small variational circuit, and see where Julia and CUDA-Q fit.',
  },
  classical_sensing_and_noise: {
    name: 'Classical Sensing and Noise',
    title: 'Classical Sensing and Noise: Photodetection and Noise Sources',
    description: 'Learn classical sensing: photodiodes, responsivity and quantum efficiency, signal to noise ratio, shot noise, Johnson noise, telegraph noise and 1/f noise, noise equivalent power, and lock-in detection.',
  },
  quantum_measurement_theory: {
    name: 'Quantum Measurement Theory',
    title: 'Quantum Measurement Theory: POVMs, Weak Measurement and QND',
    description: 'Learn quantum measurement theory: projective and non-orthogonal measurements, POVMs and Kraus operators, weak and continuous measurement, error and disturbance, the standard quantum limit, and quantum non-demolition measurement.',
  },
  states_of_light: {
    name: 'States of Light',
    title: 'States of Light: Fock, Coherent, Thermal and Squeezed States',
    description: 'Learn the quantum states of light: the field as an oscillator, Fock states, coherent states and Poisson statistics, thermal light, quadratures and vacuum noise, squeezed states, and squeezed light in LIGO.',
  },
  phase_space_and_tomography: {
    name: 'Phase Space and Tomography',
    title: 'Phase Space: Wigner, Husimi Q and P Functions, and Tomography',
    description: 'Learn quantum phase space: the Wigner function and its negativity, the Husimi Q and Glauber-Sudarshan P functions, how they relate, and optical homodyne tomography that reconstructs a state from quadrature data.',
  },
  quantum_photodetection: {
    name: 'Quantum Photodetection',
    title: 'Quantum Photodetection: Photon Counting, Homodyne, Heterodyne',
    description: 'Learn quantum photodetection: square-law detectors and photon counting, single-photon detectors and dark counts, linear detection with homodyne and heterodyne, how loss and efficiency limit squeezing, and the detectors in sensors.',
  },
  electronics_for_quantum: {
    name: 'Electronics for the Lab',
    title: 'Electronics for Quantum Labs: Logic, RLC Filters and Op Amps',
    description: 'Learn the electronics quantum labs are built on: logic gates, adders, encoders, flip-flops and shift registers, RLC filters and resonance, Q factor, diode circuits, and op amp amplifiers and filters, as virtual bench experiments.',
  },
  experiments_showing_quantum: {
    name: 'Experiments That Show Quantum Nature',
    title: 'Experiments That Show Quantum Nature: Five Classic Results',
    description: 'Run the experiments that forced quantum theory, as virtual bench labs: the photoelectric effect and Planck’s constant, Franck-Hertz, the Balmer lines of hydrogen, Compton scattering, and measuring a semiconductor band gap.',
  },
  optical_bench: {
    name: 'The Optical Bench',
    title: 'The Optical Bench: Polarisation Optics and Interferometers',
    description: 'Learn the optical bench: lasers and alignment, beam splitters, polarisers and Malus’s law, half and quarter wave plates with Jones matrices, diffraction gratings, and Michelson and Mach-Zehnder interferometers with fringe visibility.',
  },
  field_quantisation: {
    name: 'Quantising the Field',
    title: 'Quantising the Electromagnetic Field: Modes and Photons',
    description: 'Learn how the electromagnetic field is quantised: modes of a cavity from Maxwell’s equations, one quantum oscillator per mode, the field operators, photons, vacuum fluctuations, mode density, and the Casimir force.',
  },
  optical_coherence: {
    name: 'Optical Coherence',
    title: 'Optical Coherence: g1, g2, Bunching and Antibunching',
    description: 'Learn optical coherence: the first order function g1 and fringe visibility, coherence time and spectrum, normal ordering, the second order function g2 with delay, bunching, antibunching from one emitter, and Hong-Ou-Mandel interference.',
  },
  light_matter_interaction: {
    name: 'Light and Matter',
    title: 'Light and Matter: Rabi Oscillations and Jaynes-Cummings',
    description: 'Learn how light and matter interact: the classical Lorentz oscillator, the semiclassical Rabi model and rotating wave approximation, the optical Bloch equations, and the Jaynes-Cummings model with dressed states, collapse and revival.',
  },
  master_equation: {
    name: 'The Master Equation',
    title: 'The Master Equation: Golden Rule to Lindblad',
    description: 'Learn where the master equation comes from: Fermi’s golden rule, the spontaneous emission rate and the Einstein A coefficient, the Born and Markov approximations, deriving the Lindblad form, and a damped cavity and atom.',
  },
  classical_ml_basics: {
    name: 'Statistical Learning Basics',
    title: 'Statistical Learning Basics: Regression, Classification, SVMs',
    description: 'Learn the foundations of machine learning: linear and logistic regression, loss functions and gradient descent, overfitting and validation, supervised and unsupervised learning, k-means, support vector machines and the kernel trick.',
  },
  neural_networks: {
    name: 'Neural Networks',
    title: 'Neural Networks: Backpropagation, CNNs, RNNs and GNNs',
    description: 'Learn neural networks: neurons and activations, backpropagation derived and run, training and regularisation, convolutional, recurrent and graph networks, nearest neighbours, reinforcement learning, and generative and agentic AI.',
  },
  quantum_kernels_and_qsvm: {
    name: 'Quantum Kernels and the QSVM',
    title: 'Quantum Kernels and the Quantum Support Vector Machine',
    description: 'Learn quantum kernel methods: encoding data with a feature-map circuit, the kernel as a state overlap estimated by shots, the quantum SVM, kernel concentration and exponential concentration, and honest comparisons with classical kernels.',
  },
  quantum_neural_networks: {
    name: 'Quantum Neural Networks',
    title: 'Quantum Neural Networks: QCNN, QRNN and Their Training',
    description: 'Learn quantum neural networks: parameterised circuits as models, data re-uploading, parameter-shift training, quantum convolutional and recurrent networks, barren plateaus, and honest use cases in images, voice and satellite data.',
  },
  rsa_and_the_quantum_threat: {
    name: 'RSA and the Quantum Threat',
    title: 'RSA and the Quantum Threat: From Modular Arithmetic to Shor',
    description: 'Learn RSA from the start: modular arithmetic, Euler’s theorem, key generation, encryption and signatures, why factoring is hard classically, how Shor’s algorithm factors, the resources needed, and harvest now, decrypt later.',
  },
  lattice_cryptography: {
    name: 'Lattice-Based Cryptography',
    title: 'Lattice Cryptography: Learning With Errors, Kyber, Dilithium',
    description: 'Learn lattice-based cryptography: lattices and bases, the shortest vector problem, LLL reduction, learning with errors, Regev encryption, module LWE, and how ML-KEM (Kyber) and ML-DSA (Dilithium) build on them.',
  },
  code_and_hash_cryptography: {
    name: 'Code- and Hash-Based Cryptography',
    title: 'Code- and Hash-Based Cryptography: McEliece and SPHINCS+',
    description: 'Learn code-based and hash-based cryptography: decoding random codes, the McEliece and Niederreiter schemes, Lamport one-time signatures, Winternitz chains, Merkle trees, and stateless SLH-DSA (SPHINCS+).',
  },
  isogeny_and_multivariate: {
    name: 'Isogeny and Multivariate Cryptography',
    title: 'Isogeny and Multivariate Cryptography, and How SIDH Fell',
    description: 'Learn isogeny-based and multivariate cryptography: elliptic curves and isogeny graphs, SIDH and its 2022 break, CSIDH and SQIsign, multivariate quadratic systems, oil and vinegar, and the attack that broke Rainbow.',
  },
  nist_standards_and_attacks: {
    name: 'NIST Standards in Use',
    title: 'Post-Quantum Standards: FIPS 203, 204, 205 and Migration',
    description: 'Learn the NIST post-quantum standards FIPS 203, 204 and 205, security levels, side-channel and implementation attacks, hybrid key exchange in TLS, certificates and authentication, sizes and speeds, and planning a migration.',
  },
  linear_programming: {
    name: 'Linear Programming',
    title: 'Linear Programming: Modelling, Simplex and Duality',
    description: 'Learn linear programming: modelling decisions as an LP, the graphical method and corner points, the simplex method step by step, Big M and two-phase starts, duality and shadow prices, the dual and revised simplex, and sensitivity.',
  },
  integer_programming: {
    name: 'Integer Programming',
    title: 'Integer Programming: Branch and Bound and Cutting Planes',
    description: 'Learn integer programming: modelling with integer and binary variables, why rounding an LP fails, LP relaxations and bounds, branch and bound as a tree, Gomory cutting planes, branch and cut, and the knapsack problem.',
  },
  nonlinear_optimisation: {
    name: 'Nonlinear Optimisation',
    title: 'Nonlinear Optimisation: Gradients, Newton, KKT and Beyond',
    description: 'Learn nonlinear optimisation: convexity, gradient descent and step size, Newton-Raphson, constraints and the KKT conditions, Lagrange duality and dual ascent, the augmented Lagrangian, and Bayesian optimisation for expensive functions.',
  },
  optimisation_applications: {
    name: 'Optimisation in Practice',
    title: 'Optimisation in Practice: Portfolios, TSP and Quantum Solvers',
    description: 'Apply optimisation to portfolio selection, the travelling salesman and capacity planning, write each as a QUBO, and test QAOA and quantum annealing honestly against classical solvers on the same instances.',
  },
  crystal_structure: {
    name: 'Crystal Structure',
    title: 'Crystal Structure: Bravais Lattices and Reciprocal Space',
    description: 'Learn crystal structure: crystalline and amorphous solids, Bravais lattices and unit cells, the Wigner-Seitz cell, Miller indices, the reciprocal lattice, Bragg and Laue diffraction, and Brillouin zones.',
  },
  phonons: {
    name: 'Phonons',
    title: 'Phonons: Lattice Vibrations, Dispersion and Heat Capacity',
    description: 'Learn phonons: atoms on springs, the monatomic chain and its dispersion relation, group velocity and the speed of sound, the diatomic chain with acoustic and optical branches, quantised vibrations, and Einstein and Debye heat capacities.',
  },
  electrons_in_solids: {
    name: 'Electrons in Solids',
    title: 'Electrons in Solids: Drude, Bloch and Band Theory',
    description: 'Learn how electrons move in solids: the Drude model and conductivity, the free electron gas and Fermi energy, the density of states, Bloch’s theorem, the Kronig-Penney model, band gaps, and metals, semiconductors and insulators.',
  },
  optical_links: {
    name: 'Optical Links',
    title: 'Optical Links: Bands, the ITU Grid and the Power Budget',
    description: 'Learn optical links end to end: free space and fibre, the O, C and L bands, the ITU wavelength grid, decibels and dBm, a link power budget with losses and margin, and free space beam spread and geometric loss.',
  },
  transmitters_and_modulation: {
    name: 'Transmitters and Modulation',
    title: 'Optical Transmitters: Lasers, Modulation and QAM',
    description: 'Learn optical transmitters: LEDs and semiconductor lasers, threshold and the LI curve, rate equations, linewidth and chirp, direct and external modulation with a Mach-Zehnder modulator, and ASK, PSK and QAM constellations.',
  },
  receivers_and_noise: {
    name: 'Receivers and Noise',
    title: 'Optical Receivers: Noise, Bit Error Rate and Sensitivity',
    description: 'Learn optical receivers: PIN photodiodes and avalanche photodiodes, noise equivalent power, transimpedance amplifiers, the Q factor and bit error rate, receiver sensitivity, eye diagrams, and coherent detection.',
  },
  fibres_and_multiplexing: {
    name: 'Fibres and Multiplexing',
    title: 'Optical Fibres: Modes, Dispersion and Multiplexing',
    description: 'Learn optical fibres: total internal reflection, the wave equation in a fibre, single and multimode fibre and the V number, attenuation, chromatic and modal dispersion, and polarisation, wavelength and time division multiplexing.',
  },
  band_theory: {
    name: 'Band Theory',
    title: 'Band Theory: Metals, Semiconductors and Quantum Devices',
    description: 'Learn band theory for quantum technologies: tight binding bands, metals, semiconductors and insulators, effective mass, doping and carriers, the p-n junction, heterostructures and quantum wells, and devices quantum labs rely on.',
  },
  correlated_systems_and_magnetism: {
    name: 'Correlated Systems and Magnetism',
    title: 'Magnetism and Correlated Electrons: Hall, MR, Faraday, Kerr',
    description: 'Learn magnetism and correlated electrons: Curie paramagnetism, exchange and mean field ferromagnetism, the Hall effect and carrier density, magnetoresistance, Faraday and Kerr rotation, and the Hubbard model and Mott insulators.',
  },
  superconductivity: {
    name: 'Superconductivity',
    title: 'Superconductivity: BCS, Ginzburg-Landau, Josephson Junctions',
    description: 'Learn superconductivity: zero resistance and the Meissner effect, London penetration depth, Cooper pairs and the BCS gap, Ginzburg-Landau theory, flux quantisation, the DC and AC Josephson effects, SQUIDs and the junction in every transmon.',
  },
  two_dimensional_materials: {
    name: 'Two-Dimensional Materials',
    title: 'Two-Dimensional Materials: Graphene and TMDs',
    description: 'Learn two-dimensional materials: the honeycomb lattice and tight binding bands, Dirac cones and massless electrons, bilayer and twisted graphene, transition metal dichalcogenides, valleys and excitons, and quantum emitters in 2D hosts.',
  },
  topological_matter: {
    name: 'Topological Matter',
    title: 'Topological Matter: Berry Phase, Chern Numbers and Edge States',
    description: 'Learn topological matter: topological invariants, the Berry phase and curvature, the Aharonov-Bohm effect, the SSH chain and its edge states, Chern insulators and the quantum Hall effect, topological insulators and Majorana modes.',
  },
  material_growth: {
    name: 'Growing Quantum Materials',
    title: 'Growing Quantum Materials: MBE, CVD, MOVPE, PLD and Crystals',
    description: 'Learn how quantum materials are made: vacuum and flux, molecular beam epitaxy with RHEED oscillations, CVD and MOVPE, pulsed laser deposition, Czochralski and float zone crystal growth, lattice mismatch, defects and isotopic purification.',
  },
  turing_machines_and_reversibility: {
    name: 'Turing Machines and Reversible Computing',
    title: 'Turing Machines, P vs NP and Reversible Computing',
    description: 'Learn the classical theory quantum computing builds on: Turing machines, decidability, big-O, the classes P, NP and PSPACE with SAT and reductions, Landauer’s bound, and reversible computing with Toffoli and Fredkin gates.',
  },
  nisq_and_roadmap: {
    name: 'NISQ Processors and the Roadmap',
    title: 'NISQ, Quantum Advantage Claims and the Fault Tolerance Roadmap',
    description: 'Learn where quantum computing stands: NISQ processors and their error budgets, quantum advantage claims and their classical replies, the first logical qubits below threshold, and resource estimates for useful fault tolerant algorithms.',
  },
  polarisation_optics_and_detectors: {
    name: 'Polarisation Optics and Detectors',
    title: 'Polarisation Optics and Detectors for Quantum Communication',
    description: 'Learn the hardware of a quantum link: polarisation qubits on the Poincare sphere, wave plates and polarising beam splitters, QAM, homodyne and heterodyne detection, and photomultiplier and avalanche photodiode statistics.',
  },
  more_qkd_protocols: {
    name: 'B92, COW and DPS',
    title: 'B92, COW and DPS: More Quantum Key Distribution Protocols',
    description: 'Learn three QKD protocols beyond BB84: B92 with two nonorthogonal states and unambiguous discrimination, coherent one-way with its time-bin monitor, and differential phase shift, with key rates against distance and their security proofs.',
  },
  quantum_memories: {
    name: 'Quantum Memories',
    title: 'Quantum Memories: EIT, Atomic Frequency Combs and DLCZ',
    description: 'Learn how a photon is stored in matter and read back: efficiency, storage time, bandwidth and multimode capacity, electromagnetically induced transparency and slow light, photon echoes and atomic frequency combs, and DLCZ for repeaters.',
  },
  quantum_links: {
    name: 'Fibre, Free Space and Satellite Links',
    title: 'Quantum Links: Fibre, Free Space, Satellites and the Internet',
    description: 'Learn how quantum signals travel: fibre loss and the PLOB bound on repeaterless key rates, twin-field QKD, free space link budgets and turbulence, satellite downlinks and uplinks from Micius, and the stages of a quantum internet.',
  },
  rf_and_noise_lab: {
    name: 'RF, IQ and Noise Measurements',
    title: 'RF Lab: IQ Modulation, Noise Spectra and Correlation',
    description: 'A virtual RF and microwave bench for quantum hardware: IQ modulation and demodulation, image rejection and IQ imbalance, resonator readout in the IQ plane, noise spectral density and Allan deviation, and FPGA cross-correlation.',
  },
  photon_experiments_lab: {
    name: 'Single and Entangled Photon Experiments',
    title: 'Photon Lab: Heralding, HOM, Bell Tests, Tomography and QRNG',
    description: 'Virtual single and entangled photon experiments: heralded photons from SPDC and the Grangier test, the Hong-Ou-Mandel dip, a CHSH Bell test with accidentals, polarisation tomography, a quantum random number generator and BB84.',
  },
  photonic_computing: {
    name: 'Linear Optics, KLM and Boson Sampling',
    title: 'Photonic Quantum Computing: Linear Optics and Boson Sampling',
    description: 'Learn photonic quantum computing: modes, beam splitters and phase shifters, Hong-Ou-Mandel interference, dual-rail qubits, probabilistic KLM gates, permanents and boson sampling, and fusion-based architectures.',
  },
  bosonic_codes: {
    name: 'Cat and GKP Codes',
    title: 'Bosonic Codes: Cat Qubits and GKP Codes',
    description: 'Learn bosonic quantum error correction: a qubit in an oscillator, photon loss, cat codes and their exponentially biased noise, GKP grid codes and correcting small shifts, experiments, and concatenation with outer codes.',
  },
  bell_inequalities: {
    name: 'Beyond the CHSH Game',
    title: 'Bell Inequalities: CHSH, Tsirelson and GHZ',
    description: 'Learn Bell inequalities: the CHSH bound proved, the angles that reach 2√2, Tsirelson’s bound, noise thresholds, the GHZ argument and the loopholes the 2015 tests closed.',
  },
  quantum_entropy: {
    name: 'Quantum Entropy',
    title: 'Quantum Entropy and the Holevo Bound',
    description: 'Learn von Neumann entropy: Shannon entropy of eigenvalues, the Schmidt form, entanglement entropy, negative conditional entropy, and a proof that one qubit carries one bit.',
  },
  distance_measures: {
    name: 'Telling States Apart',
    title: 'Trace Distance and Fidelity: Telling States Apart',
    description: 'Learn trace distance and fidelity: the best measurement for telling two quantum states apart, the bounds between the two measures, why noise only blurs, and gate fidelity.',
  },
  surface_code: {
    name: 'Surface Codes',
    title: 'Surface Code Explained: Scalable Error Correction',
    description: 'Learn the surface code: stabilizers on a 2D lattice, syndrome extraction, code distance, decoding, and the threshold behind fault-tolerant quantum computers.',
  },
  // Track 4
  variational_quantum_algorithms: {
    name: 'Variational Quantum Algorithms',
    title: 'Variational Quantum Algorithms: VQE, QAOA, Barren Plateaus',
    description: 'Explore variational quantum algorithms at research level: parameterized circuits, VQE and QAOA, barren plateaus, and the open questions of near-term quantum computing.',
  },
  quantum_machine_learning: {
    name: 'Quantum Machine Learning',
    title: 'Quantum Machine Learning (QML) Explained',
    description: 'Explore quantum machine learning: data encoding, quantum kernels, variational classifiers, and where a quantum advantage in learning is and is not proven.',
  },
  topological_quantum_computing: {
    name: 'Topological Quantum Computing',
    title: 'Topological Quantum Computing: Anyons and Braiding',
    description: 'Explore topological quantum computing: anyons, braiding as a quantum gate, Majorana modes, and why topology could protect qubits from noise.',
  },
  quantum_chemistry: {
    name: 'Quantum Chemistry',
    title: 'Quantum Chemistry on Quantum Computers',
    description: 'Explore quantum computational chemistry: molecular Hamiltonians, qubit mappings, VQE and phase estimation for the ground-state energies of molecules.',
  },
  fault_tolerant_quantum_computing: {
    name: 'Fault-Tolerant Quantum Computing',
    title: 'Fault-Tolerant Quantum Computing Explained',
    description: 'Explore fault-tolerant quantum computing: logical qubits, the threshold theorem, transversal gates, magic state distillation, and the real cost of scaling up.',
  },
  quantum_networking: {
    name: 'Quantum Networking',
    title: 'Quantum Networking and the Quantum Internet',
    description: 'Explore quantum networks: entanglement distribution, purification, quantum repeaters, BB84 key distribution, and what a quantum internet needs.',
  },
  cryogenics_and_control: {
    name: 'The Room Around the Qubit',
    title: 'Cryogenics and Control for Superconducting Qubits',
    description: 'Why 15 millikelvin, the dilution refrigerator as five heat budgets and the wiring wall, attenuation down the line, a microwave pulse as a Rabi rotation with leakage and DRAG, and the readout amplifier chain.',
  },
  diamond_and_spin_qubits: {
    name: 'Diamond and Spins',
    title: 'NV Centres in Diamond and Silicon Spin Qubits',
    description: 'The nitrogen vacancy centre: structure, fabrication, optical readout and ODMR, coherence from the carbon 13 bath to hours at 4 K, nanoscale magnetometry and quantum networking, then spin qubits in silicon and the other solid state spins.',
  },
  trapped_ions_and_atoms: {
    name: 'Ions and Atoms',
    title: 'Trapped Ion and Neutral Atom Quantum Computers',
    description: 'How a Paul trap holds a charge by shaking the field, fluorescence readout, Mølmer Sørensen gates through shared motion, why ion chains stop at a few dozen, optical tweezers and the Rydberg blockade.',
  },
  superconducting_chip: {
    name: 'Superconducting Chip',
    title: 'How a Superconducting Quantum Chip Is Made',
    description: 'Josephson junction fabrication by shadow evaporation, dispersive readout and the Purcell effect, why IBM uses a heavy hex lattice, and the T1 budget of a transmon, with a live calibration map of a real chip.',
  },
  qubit_modalities: {
    name: 'Kinds of Qubits',
    title: 'Kinds of Qubits: Transmons, Ions, Atoms, Photons and Spins',
    description: 'What physically holds a qubit. Design a transmon from its Josephson and charging energies, then compare superconducting, trapped ion, neutral atom, photonic and spin qubits on speed, coherence and fidelity.',
  },
}

// ── Projects and research studios, keyed by slug ──
export const PROJECT_SEO = {
  'quantum-random-number-generator': {
    title: 'Build a Quantum Random Number Generator (QRNG)',
    description: 'Build a quantum random number generator with Hadamard gates and measurement, then test the output for bias. Guided beginner quantum project.',
  },
  'bell-state-entanglement-chsh': {
    title: 'Bell States and the CHSH Game: Entanglement Project',
    description: 'Create Bell states, measure their correlations, and win the CHSH game more often than any classical strategy can. Hands-on quantum entanglement project.',
  },
  'grovers-search-unstructured-database': {
    title: "Grover's Search Project: Quantum Database Search",
    description: "Implement Grover's algorithm on a small unstructured database: build the oracle and diffuser, then watch the marked item's probability grow.",
  },
  'deutsch-jozsa-bernstein-vazirani': {
    title: 'Deutsch-Jozsa and Bernstein-Vazirani Project',
    description: 'Build quantum oracles and run the Deutsch-Jozsa and Bernstein-Vazirani algorithms to see a one-query quantum speedup. Guided quantum project.',
  },
  'quantum-teleportation-protocol': {
    title: 'Quantum Teleportation Project',
    description: 'Build the quantum teleportation circuit: a Bell pair, a Bell measurement and classical corrections, then verify the state arrived. Guided project.',
  },
  'bb84-quantum-key-distribution': {
    title: 'BB84 Quantum Key Distribution Simulation',
    description: 'Simulate the BB84 quantum key distribution protocol, add an eavesdropper, and catch them through the error rate. Hands-on quantum cryptography project.',
  },
  'qaoa-maxcut-network-partitioning': {
    title: 'QAOA Max-Cut Project: Network Partitioning',
    description: 'Solve Max-Cut graph partitioning with QAOA: encode the cost Hamiltonian, tune the circuit parameters, and compare with the best classical cut.',
  },
  'vqe-ground-state-chemistry': {
    title: 'VQE Project: Ground-State Energy of H2 and LiH',
    description: 'Use the variational quantum eigensolver to compute the ground-state energies of H2 and LiH molecules. Guided quantum chemistry project.',
  },
  'quantum-kernel-svm': {
    title: 'Quantum Kernel SVM: Quantum Machine Learning Project',
    description: 'Build a quantum support vector machine with a quantum kernel, encode data into circuits, and compare it with a classical SVM. Guided QML project.',
  },
  'shor-factoring-rsa': {
    title: "Shor's Algorithm Project: Factoring 15 and 21",
    description: "Implement Shor's algorithm to factor 15 and 21 with period finding and the quantum Fourier transform, and see why it threatens RSA encryption.",
  },
  'quantum-phase-estimation-chemistry': {
    title: 'Quantum Phase Estimation Project for Chemistry',
    description: 'Build quantum phase estimation and use it to estimate energies, the building block of quantum chemistry on fault-tolerant quantum computers.',
  },
  'portfolio-optimization-quantum-finance': {
    title: 'Quantum Portfolio Optimization with QAOA and VQE',
    description: 'Formulate portfolio optimization as a quantum problem and solve it with QAOA and VQE. Hands-on quantum finance project.',
  },
  'transpile-and-run-on-ibm': {
    title: 'Transpile and Run on IBM Quantum Hardware',
    description: 'Decompose a circuit into native gates, route it onto a heavy hex chip, predict its result from the calibration, mitigate readout errors and check the prediction against Qiskit and Aer.',
  },
  'ramsey-magnetometer': {
    title: 'Build a Ramsey Magnetometer from a Diamond Spin',
    description: 'Simulate a nitrogen vacancy magnetometer: Ramsey fringes, dephasing, the best wait time, a spin echo for AC fields, fitting a field from counts and its sensitivity.',
  },
  'statevector-simulator-from-scratch': {
    title: 'Build a Statevector Simulator from Scratch',
    description: 'Write a quantum computer simulator in a few dozen lines of numpy: complex state vectors, gates as matrices, tensor products, applying a gate to one qubit, measurement and sampling.',
  },
  'cluster-state-mbqc': {
    title: 'Compute by Measurement on a Cluster State',
    description: 'Build a cluster state from CZ gates, check its stabilizers, teleport a rotated qubit along a wire by measurement, track the Pauli byproducts, and run a small algorithm with adaptive measurement angles.',
  },
  'quantum-state-tomography': {
    title: 'Quantum State Tomography Project: Rebuild a Density Matrix',
    description: 'Rebuild one- and two-qubit density matrices from measurement counts, repair unphysical estimates, and predict the fidelity a noisy device reports.',
  },
  'surface-code-logical-qubit': {
    title: 'Surface Code Project: Build a Logical Qubit',
    description: 'Build a surface-code logical qubit, inject noise, decode the syndromes, and measure the logical error rate as the code distance grows.',
  },
  'error-mitigation-zne-pec': {
    title: 'Quantum Error Mitigation Project: ZNE and PEC',
    description: 'Apply zero-noise extrapolation and probabilistic error cancellation to noisy circuits and recover accurate results on NISQ hardware models.',
  },
  'quantum-gan-financial-distributions': {
    title: 'Quantum GAN Project: Generating Financial Data',
    description: 'Train a quantum generative adversarial network to load and generate financial probability distributions. Hands-on quantum machine learning project.',
  },
  'hhl-linear-systems': {
    title: 'HHL Algorithm Project: Solving Linear Systems',
    description: 'Implement the HHL quantum algorithm for small systems of linear equations, from phase estimation to eigenvalue inversion.',
  },
  'barren-plateaus-trainability': {
    title: 'Barren Plateaus in Variational Quantum Circuits',
    description: 'Investigate barren plateaus: measure how gradients vanish as variational circuits grow, and test strategies that keep them trainable.',
  },
  'qaoa-logistics-scheduling': {
    title: 'QAOA for Logistics: Vehicle Routing and Scheduling',
    description: 'Apply QAOA to a real logistics problem such as vehicle routing or job-shop scheduling, from encoding the problem to judging the solutions.',
  },
  // Research studios: each reproduces a published result.
  'fault-tolerant-surface-code-lattice-surgery': {
    title: 'Surface Code Lattice Surgery: Research Studio',
    description: 'Reproduce fault-tolerant logical qubit operations with surface codes and lattice surgery in an interactive quantum research studio.',
  },
  'random-circuit-sampling-xeb': {
    title: 'Random Circuit Sampling and XEB: Quantum Advantage',
    description: 'Reproduce a quantum advantage experiment: random circuit sampling and cross-entropy benchmarking (XEB), run interactively in your browser.',
  },
  'qldpc-low-overhead-decoding': {
    title: 'qLDPC Codes and BP+OSD Decoding: Research Studio',
    description: 'Explore low-overhead fault tolerance with quantum LDPC bivariate bicycle codes and BP+OSD decoding in an interactive research studio.',
  },
  'utility-scale-trotter-pec': {
    title: 'Utility-Scale Ising Dynamics with Error Mitigation',
    description: 'Reproduce a utility-scale quantum experiment: Trotterized Ising dynamics with zero-noise extrapolation and probabilistic error cancellation.',
  },
  'provable-quantum-kernel-speedup': {
    title: 'Provable Quantum Kernel Speedup: QML Research Studio',
    description: 'Reproduce a provable quantum machine learning speedup: a discrete-log quantum kernel SVM, with generalization and shot-count studies.',
  },
  'pulse-level-drag-control': {
    title: 'DRAG Pulse Control for High-Fidelity Qubit Gates',
    description: 'Shape microwave pulses with DRAG to suppress leakage out of the qubit, and study the trade-off between gate time and fidelity with randomized benchmarking.',
  },
}

const LESSON_COUNT = Object.keys(LESSON_SEO).length
const PROJECT_COUNT = Object.keys(PROJECT_SEO).length

// ── Fixed routes. `index: false` keeps a page out of search and the sitemap. ──
export const STATIC_SEO = {
  '/': {
    title: HOME_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  '/explore': {
    title: 'Explore: Quantum Computing for Complete Beginners',
    description: 'Learn quantum computing from zero with short, visual chapters. Drag a qubit, measure it, and build intuition one idea at a time. No maths needed to start.',
  },
  '/learn': {
    title: 'Quantum Technologies Courses',
    description: `Quantum technologies, course by course: maths, quantum mechanics, sensing, materials, computation, communication and labs. ${LESSON_COUNT} lessons.`,
  },
  '/projects': {
    title: 'Quantum Computing Projects with Guided Code',
    description: `${PROJECT_COUNT} hands-on quantum projects, beginner to research: random number generators, Grover's search, BB84, VQE, QAOA, Shor's algorithm and surface codes.`,
  },
  '/tools': {
    title: 'Quantum Computing Tools: Simulator, Compiler, Notebook',
    description: 'Free quantum computing tools in your browser: a drag-and-drop quantum circuit simulator, a Python and Qiskit compiler, and a research notebook.',
  },
  '/pricing': {
    title: 'Pricing: Free, Pro and Credit Packs',
    description: 'Start free with the first quantum computing lessons and projects. Pro opens every lesson, project and 3D hardware lab, or unlock one piece at a time with credits.',
  },
  '/labs': {
    title: 'Quantum Hardware in 3D: Interactive Quantum Computer Labs',
    description: 'Take a quantum computer apart in 3D. Interactive models of superconducting, trapped-ion and neutral atom machines, from the whole installation down to the qubit.',
  },
  '/sandbox': {
    title: 'Online Quantum Circuit Simulator (Drag and Drop)',
    description: 'Build quantum circuits by dragging gates onto qubits. See the state vector, Bloch spheres and measurement results live, add noise, and export to Qiskit, Cirq or QASM.',
  },
  '/compiler': {
    title: 'Online Qiskit Compiler: Run Quantum Python Code',
    description: 'Write and run real Qiskit, PennyLane and Cirq code online. See printed output, error tracebacks and Matplotlib plots, and save your programs to your account.',
  },
  '/notebook': {
    title: 'Quantum Research Notebook',
    description: 'A research notebook for quantum computing: notes, equations, runnable code and circuit diagrams in one document, synced to your account.',
  },
  '/assessment': {
    title: 'Quantum Computing Quizzes, Practice Tests and Challenges',
    description: 'Test your quantum computing knowledge with practice tests, circuit-building challenges, coding problems and quantum hardware puzzles.',
  },
  '/login': { title: 'Sign In', description: DEFAULT_DESCRIPTION, index: false },
  '/reset-password': { title: 'Reset Password', description: DEFAULT_DESCRIPTION, index: false },
  '/dashboard': { title: 'Your Dashboard', description: DEFAULT_DESCRIPTION, index: false },
  '/settings': { title: 'Settings', description: DEFAULT_DESCRIPTION, index: false },
  '/certificate': { title: 'Certificates', description: DEFAULT_DESCRIPTION, index: false },
  '/credits': { title: 'Credits', description: DEFAULT_DESCRIPTION, index: false },
}

const NOT_FOUND = { title: 'Page Not Found', description: DEFAULT_DESCRIPTION, index: false }

export function withBrand(title) {
  return `${title} | ${SITE_NAME}`
}

function trimSlash(pathname) {
  const p = (pathname || '/').split(/[?#]/)[0]
  return p.length > 1 ? p.replace(/\/+$/, '') : '/'
}

/**
 * Everything the document head should say for one path.
 *
 * Returns `{ title, description, canonical, index }`, where `title` already
 * carries the brand and `canonical` is absolute. The query string never
 * reaches the canonical: `/learn?course=fourier` is the same page as `/learn`
 * to a search engine, and indexing both would split its ranking between them.
 */
export function metaForPath(pathname) {
  const path = trimSlash(pathname)
  const seg = path.split('/').filter(Boolean)
  const build = (meta, canonicalPath = path) => ({
    title: withBrand(meta.title),
    description: meta.description,
    canonical: SITE_URL + (canonicalPath === '/' ? '/' : canonicalPath),
    index: meta.index !== false,
  })

  if (STATIC_SEO[path]) return build(STATIC_SEO[path])

  if (seg[0] === 'about' && seg.length === 1) return build(STATIC_SEO['/'], '/')
  if (seg[0] === 'track') return build(STATIC_SEO['/learn'], '/learn')
  // An Explore chapter is an interactive player with no prose to index.
  if (seg[0] === 'explore' && seg.length === 2) {
    return build({ title: 'Explore chapter', description: STATIC_SEO['/explore'].description, index: false })
  }

  if (seg[0] === 'lesson' && (seg.length === 2 || seg.length === 3)) {
    const lesson = LESSON_SEO[seg[1]]
    if (!lesson) return build(NOT_FOUND)
    const pages = chapterPagesFor(seg[1])
    const index = seg[2] && pages ? pages.findIndex((p) => p.slug === seg[2]) : -1
    // Page one of a chapter is the lesson's own address; an unknown part
    // opens page one too (see chapterPageIndex), so both point there.
    if (index <= 0) return build(lesson, `/lesson/${seg[1]}`)
    return build(
      { title: `${pages[index].title} | ${lesson.name}`, description: lesson.description },
      `/lesson/${seg[1]}/${pages[index].slug}`,
    )
  }

  // A lab is its own page entry with its own head; this is what the SPA says
  // in the moment before LabHandoff loads it, and what the sitemap lists.
  if (seg[0] === 'labs' && seg.length === 2) {
    const lab = labForKey(seg[1])
    return lab
      ? build({ title: lab.seoTitle, description: lab.seoDescription }, lab.path)
      : build(NOT_FOUND)
  }

  if (seg[0] === 'projects' && seg.length === 2) {
    return PROJECT_SEO[seg[1]] ? build(PROJECT_SEO[seg[1]]) : build(NOT_FOUND)
  }

  if (seg[0] === 'assessment') {
    if (seg[1] === 'test' && seg.length === 3) {
      return build({
        title: 'Quantum Computing Practice Test',
        description: 'A timed practice test on quantum computing concepts, with explanations for every answer.',
      })
    }
    if (seg[1] === 'challenge' && seg.length === 4) {
      return build({
        title: 'Quantum Computing Challenge',
        description: 'A hands-on quantum computing challenge: build the circuit, write the code or assemble the hardware, then check your answer.',
      })
    }
    // Invite-only, and meaningless to anyone who was not invited.
    if (seg[1] === 'contest') return build({ title: 'Contest', description: DEFAULT_DESCRIPTION, index: false })
  }

  // A note is someone's own work, and a shared note is still theirs.
  if (seg[0] === 'notebook' && seg.length >= 2) {
    return build({ title: 'Notebook', description: STATIC_SEO['/notebook'].description, index: false })
  }

  // A certificate carries a person's name: theirs to share, not ours to index.
  if (seg[0] === 'certificate' && seg.length === 2) {
    return build({ title: 'Course Certificate', description: DEFAULT_DESCRIPTION, index: false })
  }

  if (seg[0] === 'admin') return build({ title: 'Admin', description: DEFAULT_DESCRIPTION, index: false })

  return build(NOT_FOUND)
}

/**
 * Every indexable URL, for the sitemap. Chapter pages after the first get
 * their own entries because each is a different page of content; the first
 * is the lesson's own address.
 */
export function sitemapPaths() {
  const paths = Object.entries(STATIC_SEO)
    .filter(([, meta]) => meta.index !== false)
    .map(([path]) => path)
  for (const id of Object.keys(LESSON_SEO)) {
    paths.push(`/lesson/${id}`)
    const pages = chapterPagesFor(id) ?? []
    // The practice page is the lab and the check, nothing a search result
    // could stand on, so only the reading pages are listed.
    for (const page of pages.slice(1)) if (!page.practice) paths.push(`/lesson/${id}/${page.slug}`)
  }
  for (const slug of Object.keys(PROJECT_SEO)) paths.push(`/projects/${slug}`)
  for (const lab of HARDWARE_LABS) paths.push(lab.path)
  return paths
}
