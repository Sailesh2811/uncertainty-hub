/**
 * Courses: the AICTE Model Curriculum for the M.Tech in Quantum Technologies,
 * as a table of contents over our lessons (2026-10-29, AICTE_CURRICULUM_PLAN.md).
 *
 * Each course is one AICTE course, carrying its code (QTM 01), semester, kind
 * (core, lab or specialisation elective), L:T:P hours, credits, the syllabus
 * items it is responsible for and the reference books the curriculum names.
 * QTM 10, Introduction to Quantum Computation, is our deepest subject and is
 * five courses, QTM 10.1 to 10.5 (owner's decision), each with a certificate.
 * The courses an institution runs itself (seminars, technical communication,
 * the projects) have no lessons and are listed in INSTITUTION_COURSES.
 *
 * `outline` is the course in reading order and may name lessons that are not
 * written yet. Those are PLANNED_LESSONS: shown on /learn as "In preparation",
 * never in the roster, never opened, counted toward nothing. Writing one means
 * adding it to lib/lessons.js; it then moves from `planned` to `lessons` here
 * on its own. A course with anything planned issues no certificate, so the
 * first new lesson of a course cannot certify it.
 *
 * Nothing below the frontend moves. `level` stays the key for everything the
 * server owns: content lives in backend/content/<level>/, progress keys and
 * completion rules read it. A course is a view over lesson ids, so a course
 * spans levels and each lesson keeps its own level badge (`courseSpan()`).
 *
 * Mirrors: course_certificates.py (key, code, title, lessons, planned; held by
 * certificate.test.js), entitlements.py LEGACY_COURSES (held by
 * entitlements.test.js), CourseArt.jsx (one figure per key). courses.test.js
 * holds this table to the roster: every lesson is in exactly one course.
 *
 * Several keys are older courses reused for the AICTE course that took over
 * their lessons (foundations, fourier, crypto, compiling and others), so a
 * course bought under that key still opens a course. The retired keys and
 * their old lesson lists are LEGACY_COURSES, which the paywall still honours.
 */

import { TRACKS, LESSON_TITLES, findLessonContext } from './lessons.js'

export const PROGRAMME = {
  title: 'M.Tech in Quantum Technologies',
  body: 'AICTE Model Curriculum, with DST',
  credits: 80,
  semesters: 4,
}

/** The groups /learn draws, in order. */
export const SECTIONS = [
  { key: 1, title: 'Semester 1', blurb: 'The core: mathematics, quantum mechanics, information theory, programming and the first lab.' },
  { key: 2, title: 'Semester 2', blurb: 'The four verticals: sensing, materials, computation and communication, and the second lab.' },
  { key: 'elective', title: 'Specialisation electives', blurb: 'At least twelve credits, taken in Semesters 2 and 3. Choose by the vertical you want to work in.' },
  { key: 'project', title: 'Semesters 3 and 4', blurb: 'The industry seminar and a twenty-credit project, run by your institution.' },
]

/** Syllabus items with no lesson yet: id to title and what it will cover. */
export const PLANNED_LESSONS = {




  band_theory: { title: 'Band Theory', covers: 'Metals, semiconductors and insulators, band structure, and semiconductor devices for quantum technologies.' },
  correlated_systems_and_magnetism: { title: 'Correlated Systems and Magnetism', covers: 'Para- and ferromagnetism, Hall effect, magnetoresistance, Faraday and Kerr effects.' },
  superconductivity: { title: 'Superconductivity', covers: 'BCS theory, Ginzburg-Landau, the DC and AC Josephson effects and superconducting devices.' },
  two_dimensional_materials: { title: 'Two-Dimensional Materials', covers: 'Graphene in single and few layers, and transition metal dichalcogenides.' },
  topological_matter: { title: 'Topological Matter', covers: 'Topology basics, the Berry phase, the Aharonov-Bohm effect and topological phases.' },
  material_growth: { title: 'Growing Quantum Materials', covers: 'Molecular beam epitaxy, CVD and MOVPE, pulsed laser deposition and crystal growth.' },

  turing_machines_and_reversibility: { title: 'Turing Machines and Reversible Computing', covers: 'Turing machines, P, NP and PSPACE, and reversible computation.' },
  nisq_and_roadmap: { title: 'NISQ Processors and the Roadmap', covers: 'Today\'s processors, quantum advantage claims and the roadmap to fault tolerance.' },

  polarisation_optics_and_detectors: { title: 'Polarisation Optics and Detectors', covers: 'Wave plates, polarising beam splitters, QAM, homodyne and heterodyne detection, photomultipliers and APDs.' },
  more_qkd_protocols: { title: 'B92, COW and DPS', covers: 'The B92, coherent one-way and differential phase shift protocols.' },
  quantum_memories: { title: 'Quantum Memories', covers: 'Storing a photon\'s state in matter and reading it back.' },
  quantum_links: { title: 'Fibre, Free Space and Satellite Links', covers: 'Hardware implementations, and the quantum internet.' },

  rf_and_noise_lab: { title: 'RF, IQ and Noise Measurements', covers: 'IQ modulation and demodulation, noise spectra, and FPGA correlation and coherence measurements.' },
  photon_experiments_lab: { title: 'Single and Entangled Photon Experiments', covers: 'Heralded and entangled photons, Hong-Ou-Mandel, Grangier, a Bell test, tomography, a QRNG and BB84 on the bench.' },

  classical_ml_basics: { title: 'Statistical Learning Basics', covers: 'Regression, classification, support vector machines and backpropagation.' },
  neural_networks: { title: 'Neural Networks', covers: 'CNN, RNN, GNN and KNN, deep and reinforcement learning, generative and agentic AI.' },
  quantum_kernels_and_qsvm: { title: 'Quantum Kernels and the QSVM', covers: 'The quantum support vector machine and kernel methods.' },
  quantum_neural_networks: { title: 'Quantum Neural Networks', covers: 'Quantum backpropagation, QCNN and QRNN, and image, voice and satellite use cases.' },

  rsa_and_the_quantum_threat: { title: 'RSA and the Quantum Threat', covers: 'RSA, and how Shor\'s algorithm breaks it.' },
  lattice_cryptography: { title: 'Lattice-Based Cryptography', covers: 'Learning with errors, Kyber and Dilithium.' },
  code_and_hash_cryptography: { title: 'Code- and Hash-Based Cryptography', covers: 'McEliece, and hash-based signatures.' },
  isogeny_and_multivariate: { title: 'Isogeny and Multivariate Cryptography', covers: 'Isogeny-based and multivariate schemes, and the attacks that broke some.' },
  nist_standards_and_attacks: { title: 'NIST Standards in Use', covers: 'The NIST recommendations, security analysis, and use in key exchange and authentication.' },

  field_quantisation: { title: 'Quantising the Field', covers: 'Number, coherent and squeezed states of a field mode.' },
  optical_coherence: { title: 'Optical Coherence', covers: 'First and higher order coherence, operator ordering, Hanbury Brown and Twiss, bunching and antibunching, Hong-Ou-Mandel.' },
  light_matter_interaction: { title: 'Light and Matter', covers: 'Classical, semiclassical and quantum models; the Rabi and Jaynes-Cummings models.' },
  master_equation: { title: 'The Master Equation', covers: 'Fermi\'s golden rule and the Born-Markov Lindblad master equation.' },

  crystal_structure: { title: 'Crystal Structure', covers: 'Bravais lattices, unit cells, Wigner-Seitz cells, reciprocal space and Brillouin zones.' },
  phonons: { title: 'Phonons', covers: 'The 1D lattice and its dispersion, lattices with a basis, optical and acoustic modes.' },
  electrons_in_solids: { title: 'Electrons in Solids', covers: 'The Drude model, Bloch\'s theorem, density of states and band theory.' },

  linear_programming: { title: 'Linear Programming', covers: 'Modelling, the graphical method, simplex, dual and revised simplex, Big M and two-phase.' },
  integer_programming: { title: 'Integer Programming', covers: 'Branch and bound, and branch and cut.' },
  nonlinear_optimisation: { title: 'Nonlinear Optimisation', covers: 'KKT conditions, gradient descent, Newton-Raphson, dual ascent, augmented Lagrangian and Bayesian optimisation.' },
  optimisation_applications: { title: 'Optimisation in Practice', covers: 'Portfolio optimisation, the travelling salesman and capacity planning, and where QAOA and annealing fit.' },

  optical_links: { title: 'Optical Links', covers: 'Free space and fibre links, the O, C and L bands and the ITU grid, and a power budget.' },
  transmitters_and_modulation: { title: 'Transmitters and Modulation', covers: 'Lasers and LEDs, rate equations, linewidth, direct and external modulation, ASK, PSK and QAM.' },
  receivers_and_noise: { title: 'Receivers and Noise', covers: 'Photodetectors, noise equivalent power and transimpedance amplifiers.' },
  fibres_and_multiplexing: { title: 'Fibres and Multiplexing', covers: 'Wave equations, single and multimode fibre, attenuation, dispersion, and polarisation, wavelength and time multiplexing.' },
}

const RAW_COURSES = [
  /* ── Semester 1 ─────────────────────────────────────────────────────── */
  {
    // Free, read on demand, never a reader's "next lesson" (PRELUDE_LESSONS
    // in lessons.js), and never what a stale ?level= link opens.
    key: 'toolkit',
    prelude: true,
    code: 'QTM 01',
    semester: 1,
    kind: 'core',
    ltp: '3:1:0',
    credits: 4,
    short: 'Mathematical Methods',
    title: 'Mathematical Methods for Quantum Technologies',
    subtitle: 'The mathematics every other course uses',
    intro:
      'Complex numbers, vectors, matrices, tensor products and probability, each taught from the beginning with the quantum use in view, then the differential equations, waves and statistics that physics and noise need. The whole course is free.',
    needs: 'Undergraduate engineering mathematics. School algebra is enough to start.',
    after: 'You can multiply a gate by a state, solve an oscillator, and turn counts into an estimate with an error bar.',
    figure: 'A complex amplitude as an arrow on the plane, its squared length a probability.',
    syllabus: [
      'Complex algebra: real and imaginary parts, the Argand plane, polar form',
      'Linear algebra and matrix techniques, applied to quantum mechanics',
      'ODEs and initial value problems: free, driven and damped oscillators',
      'PDEs and boundary value problems: the wave equation, EM waves',
      'Probability and statistics: random variables, distributions, Gaussian variables, law of large numbers, central limit theorem',
      'Applications: Gibbs averages, thermal fluctuations, noise characterisation',
    ],
    outline: [
      'complex_numbers',
      'vectors_and_kets',
      'matrices_and_operators',
      'tensor_products',
      'probability_for_quantum',
      'differential_equations',
      'wave_equation',
      'statistics_and_noise',
    ],
    references: [
      'Erwin Kreyszig, Advanced Engineering Mathematics',
      'G. B. Arfken and H. J. Weber, Mathematical Methods for Physicists',
    ],
    capstone: 'statevector-simulator-from-scratch',
    capstoneTitle: 'Write a quantum computer simulator in numpy, and check it on a Bell pair.',
  },
  {
    key: 'mechanics',
    code: 'QTM 02',
    semester: 1,
    kind: 'core',
    ltp: '3:1:0',
    credits: 4,
    short: 'Quantum Mechanics',
    title: 'Principles of Quantum Mechanics',
    subtitle: 'The theory itself, with the techniques to use it',
    intro:
      'The postulates in Dirac notation, the one-dimensional problems that build intuition, the oscillator, the approximation methods used when nothing can be solved exactly, angular momentum and spin, identical particles, mixed states and open systems, and the foundational questions entanglement raises.',
    needs: 'QTM 01, and Maxwell\'s equations at undergraduate level.',
    after: 'You can set up and solve a textbook quantum problem, approximate one you cannot solve, and describe a system that is not isolated.',
    figure: 'A potential well with its lowest energy levels and their wavefunctions.',
    syllabus: [
      'Postulates of quantum mechanics',
      'Dirac bra-ket notation',
      '1D potential problems',
      'Approximation techniques: perturbation theory, variational methods',
      'Angular momentum algebra; identical particles, bosons and fermions',
      'Density operator and mixed states; limits of closed systems and basic open systems',
      'Foundational issues: quantum foundations, entanglement',
    ],
    outline: [
      'postulates_and_dirac',
      'one_dimensional_potentials',
      'quantum_harmonic_oscillator',
      'approximation_methods',
      'angular_momentum_and_spin',
      'identical_particles',
      'density_matrices',
      'open_quantum_systems',
      'bell_inequalities',
    ],
    seeAlso: ['entanglement', 'measurement'],
    references: [
      'D. J. Griffiths, Introduction to Quantum Mechanics, 3rd ed., Cambridge University Press (2024)',
      'R. Shankar, Principles of Quantum Mechanics, 2nd ed., Springer (2014)',
      'R. Manenti and M. Motta, Quantum Information Science, Oxford University Press (2023)',
      'M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Cambridge University Press (2010)',
      'A. Pathak, Elements of Quantum Computation and Quantum Communication, CRC Press (2015)',
    ],
    capstone: 'bell-state-entanglement-chsh',
    capstoneTitle: 'Prepare a Bell pair, run the CHSH test and beat the classical bound.',
  },
  {
    key: 'information',
    code: 'QTM 04',
    semester: 1,
    kind: 'core',
    ltp: '3:1:0',
    credits: 4,
    short: 'Information Theory',
    title: 'Classical and Quantum Information Theory',
    subtitle: 'How much a message, a state or a channel can carry',
    intro:
      'Start with Shannon: entropy and the two coding theorems. Then the quantum versions: von Neumann entropy, how far apart two states are, every noise process as a channel, how to measure entanglement, and what a quantum channel can carry. The networks, repeaters and protocols the syllabus ends on are taught in QTM 11.',
    needs: 'QTM 01, and density matrices from QTM 02.',
    after: 'You can compute the entropy of a source or a state, say how well two states can be told apart, and bound what a channel can send.',
    figure: 'A mixed state inside the Bloch ball, beside its density matrix.',
    syllabus: [
      'Classical information theory: Shannon entropy',
      'Noiseless channel encoding; noisy channel encoding',
      'von Neumann entropy',
      'Entanglement and its measures',
      'Quantum channel capacity',
      'Classical networks; quantum networks and repeaters; quantum communication protocols',
    ],
    outline: [
      'shannon_entropy',
      'channel_coding',
      // Channels, then distance, then entropy: the chapters build in that
      // order (entropy's Holevo proof uses Helstrom and measurement as a channel).
      'quantum_channels',
      'distance_measures',
      'quantum_entropy',
      'entanglement_measures',
      'quantum_channel_capacity',
    ],
    seeAlso: ['quantum_networking', 'quantum_repeaters', 'quantum_key_distribution'],
    references: [
      'R. Manenti and M. Motta, Quantum Information Science, Oxford University Press (2023)',
      'M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Cambridge University Press (2010)',
      'A. Pathak, Elements of Quantum Computation and Quantum Communication, CRC Press (2015)',
    ],
    capstone: 'quantum-state-tomography',
    capstoneTitle: 'Rebuild a state from its measurements, and predict what a noisy device reports.',
  },
  {
    key: 'programming',
    code: 'QTM 05',
    semester: 1,
    kind: 'lab',
    ltp: '0:0:4',
    credits: 2,
    short: 'Programming',
    title: 'Programming for Quantum Technologies',
    subtitle: 'Python, QASM and the frameworks people use',
    intro:
      'Programming from the ground up for quantum work: data structures and algorithms in Python, circuits in OpenQASM and Qiskit, closed and open systems in QuTiP, and the same circuits in Cirq and PennyLane. Every lesson runs in the Compiler.',
    needs: 'Basic programming: arithmetic, loops and a simple sort.',
    after: 'You can write, simulate and run a circuit in more than one framework, and simulate a noisy system.',
    figure: 'A short program beside the circuit it builds.',
    syllabus: [
      'Basics of programming: data structures',
      'Basics of algorithms: sorting, searching',
      'Python, Julia and QASM',
      'Toolboxes for quantum technologies in these languages',
      'Simulating closed and open quantum systems in QuTiP',
      'Frameworks: Cirq, PennyLane, Qiskit',
    ],
    outline: [
      'python_and_algorithms',
      'qasm_and_qiskit',
      'qutip_simulations',
      'cirq_and_pennylane',
    ],
    references: [
      'NVIDIA CUDA-Q documentation, nvidia.github.io/cuda-quantum',
      'Qiskit Textbook, github.com/Qiskit/textbook (2023)',
      'The Python Tutorial, docs.python.org/3/tutorial',
      'A. B. Downey, Think Python, 2nd ed., O\'Reilly (2015)',
    ],
    capstone: null,
  },
  {
    key: 'labone',
    code: 'QTM 06',
    semester: 1,
    kind: 'lab',
    ltp: '0:0:4',
    credits: 2,
    short: 'Lab 1',
    title: 'Quantum Technology Lab 1',
    subtitle: 'Electronics, the classic quantum experiments and the optical bench',
    intro:
      'The bench skills the later labs assume, as virtual experiments you can run here and repeat in your institution\'s lab: digital and analog electronics, the experiments that first showed light and matter are quantum, and interferometers built from beam splitters and wave plates.',
    needs: 'School physics: optics, and a little circuit theory.',
    after: 'You can build and read the electronics and optics that quantum experiments sit on.',
    figure: 'A Mach-Zehnder interferometer: two beam splitters, two mirrors and two detectors.',
    syllabus: [
      'Digital electronics: adders, encoders, flip-flops and shift registers',
      'Analog electronics: RLC filters and Q factor, diode circuits, op amps',
      'Experiments that show quantum nature: Franck-Hertz, photoelectric effect, Balmer lines, Compton scattering, band gap',
      'The optical bench and linear optical elements',
      'Michelson and Mach-Zehnder interferometers',
    ],
    outline: [
      'electronics_for_quantum',
      'experiments_showing_quantum',
      'optical_bench',
    ],
    references: [
      'R. L. Boylestad and L. Nashelsky, Electronic Devices and Circuit Theory, Pearson',
      'S. G. Lipson, Optics Experiments and Demonstrations for Student Laboratories, IOP',
      'B. E. A. Saleh and M. C. Teich, Fundamentals of Photonics, 3rd ed., Wiley',
    ],
    capstone: null,
  },

  /* ── Semester 2 ─────────────────────────────────────────────────────── */
  {
    key: 'sensing',
    code: 'QTM 08',
    semester: 2,
    kind: 'core',
    ltp: '3:1:0',
    credits: 4,
    short: 'Sensing',
    title: 'Introduction to Quantum Sensing',
    subtitle: 'Measuring fields, time and gravity with quantum states',
    intro:
      'Begin with classical sensing and the noise that limits it, and the statistics that set the smallest change any measurement can see. Then quantum measurement, the states of light and how they are drawn and detected, Ramsey interferometry, and the entangled probes and atomic and spin sensors already in use.',
    needs: 'QTM 01 and QTM 02. The density matrix lesson helps.',
    after: 'You can compute the smallest signal a measurement can resolve, classical or quantum, and say when a quantum state would help.',
    figure: 'A Ramsey fringe: probability against phase, with the steepest point marked.',
    syllabus: [
      'Classical sensing: photodetection',
      'Classical noise: Johnson, telegraph and 1/f noise',
      'Sensitivity: classical Fisher information, Cramér-Rao bounds',
      'Quantum measurements: projective, non-orthogonal, weak continuous, error-disturbance, standard quantum limit, QND',
      'States of light: Fock, coherent, squeezed; tomography; Wigner, P and Husimi Q functions',
      'Quantum photodetection: square-law and linear detectors',
      'Quantum Cramér-Rao bounds',
      'Single-photon, entanglement, atomic and solid-state spin sensing: gravimetry, magnetometry',
    ],
    outline: [
      'classical_sensing_and_noise',
      // Ramsey before Limits: the limits chapter opens with Ramsey's 1/(C√N).
      'ramsey_interferometry',
      'quantum_limits',
      'quantum_measurement_theory',
      'states_of_light',
      'phase_space_and_tomography',
      'quantum_photodetection',
      'entangled_probes',
      'sensors_in_the_field',
    ],
    references: [
      'H. M. Wiseman and G. J. Milburn, Quantum Measurement and Control, Cambridge University Press (2014)',
      'V. B. Braginsky and F. Ya. Khalili, Quantum Measurement, Cambridge University Press (1995)',
      'R. Manenti and M. Motta, Quantum Information Science, Oxford University Press (2023)',
    ],
    capstone: 'ramsey-magnetometer',
    capstoneTitle: 'Build a diamond spin magnetometer: fringes, the best wait time, a fitted field and its sensitivity.',
  },
  {
    key: 'materials',
    code: 'QTM 09',
    semester: 2,
    kind: 'core',
    ltp: '3:1:0',
    credits: 4,
    short: 'Materials',
    title: 'Introduction to Quantum Materials',
    subtitle: 'The solids quantum devices are made of',
    intro:
      'Bands and why some solids conduct, correlated electrons and magnetism, superconductivity from BCS to the Josephson junction inside every superconducting qubit, graphene and the other two-dimensional materials, topological phases and the Berry phase, and how these materials are grown.',
    needs: 'QTM 02. Some solid state physics helps; the Solid State Physics elective covers it.',
    after: 'You can explain what makes a material useful for a quantum device, and read a paper on a new one.',
    figure: 'Two energy bands and the gap between them, filled up to the Fermi level.',
    syllabus: [
      'Band theory: metals, semiconductors, insulators; band structure; semiconductor devices for QT',
      'Correlated systems',
      'Magnetism: para and ferro; Hall effect, magnetoresistance; Faraday and Kerr effects',
      'Superconductivity: BCS, Ginzburg-Landau, DC and AC Josephson effects, superconducting devices',
      '2D materials: graphene, transition metal dichalcogenides',
      'Topological phases: topology, Berry phase, Aharonov-Bohm effect',
      'Material growth: MBE, CVD and MOVPE, pulsed laser deposition, crystal growth',
    ],
    outline: [
      'band_theory',
      'correlated_systems_and_magnetism',
      'superconductivity',
      'two_dimensional_materials',
      'topological_matter',
      'material_growth',
    ],
    seeAlso: ['superconducting_chip', 'diamond_and_spin_qubits', 'topological_quantum_computing'],
    references: [
      'M. P. Marder, Condensed Matter Physics, 2nd ed., Wiley (2010)',
      'M. Tinkham, Introduction to Superconductivity, Medtech (2017)',
    ],
    capstone: null,
  },
  {
    key: 'foundations',
    code: 'QTM 10.1',
    semester: 2,
    kind: 'core',
    ltp: '3:1:0',
    credits: 4,
    creditsNote: 'QTM 10 is one 4-credit course, taught here in five parts.',
    short: 'Qubits and Gates',
    title: 'Quantum Computation 1: Qubits, Gates and Correlations',
    subtitle: 'One qubit, everything you can do to it, then many',
    intro:
      'Start with a single qubit: how its state is written, how gates move it, what superposition means and what measuring costs you. Then two qubits sharing one state, registers of many, and why a small set of gates is enough for any computation.',
    needs: 'Basic algebra. No physics needed.',
    after: 'You can read a small circuit, predict what it will measure, and compile it to a universal gate set.',
    figure: 'A state on the Bloch sphere, and the odds of reading 0 or 1.',
    syllabus: [
      'Qubits versus classical bits: spin half and photon polarisation',
      'Single and two qubit gates; the Solovay-Kitaev theorem',
      'Quantum correlations: entanglement and Bell\'s theorems',
      'Universal quantum logic gates and circuits',
    ],
    outline: [
      'qubits_states',
      'single_gates',
      'superposition',
      'measurement',
      'entanglement',
      'multi_qubit_system',
      'gate_decomposition',
    ],
    seeAlso: ['bell_inequalities'],
    references: [
      'M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Cambridge University Press (2010)',
      'R. Manenti and M. Motta, Quantum Information Science, Oxford University Press (2023)',
      'H. Y. Wong, Introduction to Quantum Computing, Springer (2022)',
    ],
    capstone: 'quantum-random-number-generator',
    capstoneTitle: 'Build a quantum random number generator and test it for bias.',
  },
  {
    key: 'hardware',
    code: 'QTM 10.2',
    semester: 2,
    kind: 'core',
    ltp: '3:1:0',
    credits: 4,
    creditsNote: 'QTM 10 is one 4-credit course, taught here in five parts.',
    short: 'Physical Qubits',
    title: 'Quantum Computation 2: Physical Qubits',
    subtitle: 'The machine under the circuit',
    intro:
      'Every circuit assumed a qubit that behaves. This course opens the box: compare the platforms people build, take a superconducting chip apart, see how trapped ions and neutral atoms hold a state for seconds, meet spin qubits in diamond and semiconductor quantum dots, and follow the wiring from a control rack down to millikelvin.',
    needs: 'QTM 10.1 for what a qubit and a gate are.',
    after: 'You can read a device calibration page and say what its numbers mean for your circuit.',
    figure: 'A dilution refrigerator, plate by plate, down to the chip at 10 mK.',
    syllabus: [
      'Trapped atoms and ions',
      'Artificial atoms using circuits',
      'Semiconducting quantum dots',
    ],
    outline: [
      'qubit_modalities',
      'superconducting_chip',
      'trapped_ions_and_atoms',
      'diamond_and_spin_qubits',
      'cryogenics_and_control',
    ],
    references: [
      'R. Manenti and M. Motta, Quantum Information Science, Oxford University Press (2023)',
      'M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Cambridge University Press (2010)',
    ],
    capstone: 'error-mitigation-zne-pec',
    capstoneTitle: 'Mitigate the noise of a real device and recover the answer underneath it.',
  },
  {
    key: 'complexity',
    code: 'QTM 10.3',
    semester: 2,
    kind: 'core',
    ltp: '3:1:0',
    credits: 4,
    creditsNote: 'QTM 10 is one 4-credit course, taught here in five parts.',
    short: 'Algorithms and Complexity',
    title: 'Quantum Computation 3: Oracles, Search and Complexity',
    subtitle: 'The first speedups, and how far they can go',
    intro:
      'Review Turing machines and the classical complexity classes, then meet the algorithms that ask a question in superposition: Deutsch and Deutsch-Jozsa, Bernstein-Vazirani and Simon, and Grover\'s search. Prove Grover cannot be beaten, and place quantum computing among P, NP, BPP, BQP and QMA.',
    needs: 'QTM 10.1, and big-O notation, which the first lesson defines.',
    after: 'You can explain where a quantum speedup comes from, whether it is proved, and where it stops.',
    figure: 'A map of complexity classes, with BQP drawn between P and PSPACE.',
    syllabus: [
      'Turing machines and classical complexity: P, NP, PSPACE',
      'Reversible computation',
      'Deutsch, Deutsch-Jozsa, Bernstein-Vazirani and Simon\'s algorithms',
      'Database search: Grover\'s algorithm',
      'Quantum complexity classes: EQP, BQP, BPP, QMA',
    ],
    outline: [
      'turing_machines_and_reversibility',
      'deutsch_jozsa',
      'query_complexity',
      'grovers_algorithm',
      'optimality_of_grover',
      'complexity_classes',
    ],
    references: [
      'M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Cambridge University Press (2010)',
      'A. Pathak, Elements of Quantum Computation and Quantum Communication, CRC Press (2015)',
      'D. McMahon, Quantum Computing Explained, Wiley (2008)',
    ],
    capstone: 'grovers-search-unstructured-database',
    capstoneTitle: 'Implement Grover\'s oracle and diffuser on a small database.',
  },
  {
    key: 'fourier',
    code: 'QTM 10.4',
    semester: 2,
    kind: 'core',
    ltp: '3:1:0',
    credits: 4,
    creditsNote: 'QTM 10 is one 4-credit course, taught here in five parts.',
    short: 'Fourier and Variational',
    title: 'Quantum Computation 4: Fourier, Factoring and Variational Algorithms',
    subtitle: 'Shor\'s algorithm, and what runs on today\'s machines',
    intro:
      'Build the quantum Fourier transform, use it to read a hidden phase, and combine the two into Shor\'s algorithm for prime factorisation. Then the additional algorithms the syllabus names: VQE, QAOA and HHL, with the conditions each needs to be useful.',
    needs: 'QTM 10.3, and comfort with phase from QTM 10.1.',
    after: 'You can follow Shor\'s algorithm end to end and judge a claim about a variational or linear-systems algorithm on its merits.',
    figure: 'The Fourier basis, and the phase it lets you read off a dial.',
    syllabus: [
      'Quantum Fourier transform and prime factorisation: Shor\'s algorithm',
      'Additional topics: VQE, HHL, QAOA',
    ],
    outline: [
      'qft',
      'phase_estimation',
      'shors_algorithm',
      'vqe',
      'qaoa',
      'hhl_algorithm',
    ],
    references: [
      'M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Cambridge University Press (2010)',
      'R. Manenti and M. Motta, Quantum Information Science, Oxford University Press (2023)',
    ],
    capstone: 'shor-factoring-rsa',
    capstoneTitle: 'Factor 15 and 21 with Shor, and see what it means for RSA.',
  },
  {
    key: 'faulttolerance',
    code: 'QTM 10.5',
    semester: 2,
    kind: 'core',
    ltp: '3:1:0',
    credits: 4,
    creditsNote: 'QTM 10 is one 4-credit course, taught here in five parts.',
    short: 'Error Correction',
    title: 'Quantum Computation 5: Error Correction and the Road Ahead',
    subtitle: 'Making a machine that finishes the job',
    intro:
      'Real qubits make mistakes. Describe them precisely, spread one qubit over many so errors can be caught, see what the surface code needs, and what fault tolerance takes. Finish with where the field stands: NISQ processors, the quantum advantage claims and the roadmap.',
    needs: 'QTM 10.1, and a sense of circuit depth from QTM 10.4.',
    after: 'You can read an error rate and say whether an algorithm could finish, and weigh an advantage claim.',
    figure: 'A distance 3 surface code patch, with one stabilizer flagging an error.',
    syllabus: [
      'Introduction to error correction: simple error correcting codes',
      'Fault tolerance',
      'Current status: NISQ processors, quantum advantage claims, roadmap',
    ],
    outline: [
      'noise_model',
      'quantum_error_correction',
      'surface_code',
      'fault_tolerant_quantum_computing',
      'topological_quantum_computing',
      'nisq_and_roadmap',
    ],
    seeAlso: ['benchmarking'],
    references: [
      'F. Gaitan, Quantum Error Correction and Fault Tolerant Quantum Computing, CRC Press (2008)',
      'M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Cambridge University Press (2010)',
    ],
    capstone: 'surface-code-logical-qubit',
    capstoneTitle: 'Build a logical qubit and measure its logical error rate.',
  },
  {
    key: 'crypto',
    code: 'QTM 11',
    semester: 2,
    kind: 'core',
    ltp: '3:1:0',
    credits: 4,
    short: 'Communication',
    title: 'Introduction to Quantum Communication',
    subtitle: 'Sending states and keys, from the bench to a satellite',
    intro:
      'The optics and detectors a link is built from, then what entanglement buys: dense coding and teleportation. Then quantum key distribution, from BB84 and E91 to B92, COW and DPS, and from raw detections to a secret key. Finish with memories, repeaters, networks and the fibre, free space and satellite links running today.',
    needs: 'QTM 10.1, and QTM 04 for the information theory.',
    after: 'You can say what a QKD link guarantees and assumes, compute its key rate, and sketch a quantum network.',
    figure: 'Two parties joined by a fibre, photons in two bases between them, the same key at each end.',
    syllabus: [
      'Polarisation optics: quarter and half wave plates, polarising beam splitters',
      'Linear and square-law detectors: QAM, homodyne and heterodyne, photomultipliers, APDs',
      'Digital communication: information entropy, channel encoding',
      'No-cloning theorem; quantum memories; quantum repeaters',
      'Entanglement, Bell theorems, Bell measurements and tests',
      'Quantum teleportation; quantum dense coding',
      'QKD: BB84, E91, BBM92, B92, COW, DPS',
      'Quantum networks and the quantum internet',
      'Hardware: free space, satellite and fibre based communication',
    ],
    outline: [
      'polarisation_optics_and_detectors',
      'superdense_coding',
      'quantum_teleportation',
      'quantum_key_distribution',
      'entanglement_based_qkd',
      'more_qkd_protocols',
      'qkd_in_practice',
      'quantum_memories',
      'quantum_repeaters',
      'quantum_networking',
      'quantum_links',
    ],
    seeAlso: ['shannon_entropy', 'bell_inequalities'],
    references: [
      'M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Cambridge University Press (2010)',
      'A. Pathak, Elements of Quantum Computation and Quantum Communication, CRC Press (2015)',
    ],
    capstone: 'bb84-quantum-key-distribution',
    capstoneTitle: 'Run BB84 end to end, attack it, and decide from the error rate whether to keep the key.',
  },
  {
    key: 'compiling',
    code: 'QTM 12',
    semester: 2,
    kind: 'lab',
    ltp: '0:0:4',
    credits: 2,
    short: 'Lab 2',
    title: 'Quantum Technology Lab 2',
    subtitle: 'Real devices, RF and microwave work, and photons',
    intro:
      'Take circuits to real processors: routing onto a chip, shots and readout correction, the microwave pulses under every gate, and benchmarks. Then the RF and photon experiments of the syllabus as virtual labs: IQ modulation and noise spectra, and single and entangled photon experiments.',
    needs: 'QTM 10.1 and QTM 10.2. QTM 05 for the code.',
    after: 'You can run an algorithm on a cloud processor, predict what it returns from its calibration, and plan a photon experiment.',
    figure: 'A circuit on the left, a heavy hex chip on the right, and the circuit mapped onto it.',
    syllabus: [
      'RF electronics: IQ modulation and demodulation',
      'Noise spectral measurements; correlation and coherence with FPGA electronics',
      'Optics: Mach-Zehnder, coherence of light sources, single photon detection',
      'Free space experiments: heralded and entangled photons, HOM, tomography, Grangier, Bell test, optical gates, QRNG, BB84',
      'Simulations of open quantum systems',
      'Running algorithms on simulators and cloud quantum processors',
    ],
    outline: [
      'running_on_hardware',
      'transpilation_and_routing',
      'pulse_level_control',
      'benchmarking',
      'rf_and_noise_lab',
      'photon_experiments_lab',
    ],
    seeAlso: ['qutip_simulations'],
    references: [
      'H.-A. Bachor and T. C. Ralph, A Guide to Experiments in Quantum Optics, 2nd ed., Wiley-VCH',
    ],
    capstone: 'transpile-and-run-on-ibm',
    capstoneTitle: 'Decompose, route and run a circuit on IBM hardware, and compare it with your prediction.',
  },

  /* ── Specialisation electives ───────────────────────────────────────── */
  {
    key: 'applied',
    code: 'Elective',
    semester: 'elective',
    kind: 'elective',
    ltp: '3:1:0',
    credits: 4,
    short: 'Advanced Algorithms',
    title: 'Advanced Quantum Algorithms',
    subtitle: 'Variational methods, simulation, walks and other models',
    intro:
      'Past the textbook algorithms: the variational family and why it is hard to train, simulating a Hamiltonian, quantum chemistry, quantum walks, computing by slow change and by measurement, and the classical algorithms that caught up with claimed speedups.',
    needs: 'QTM 10.3 and QTM 10.4.',
    after: 'You can choose an algorithm for a problem, and say what a fair classical comparison would be.',
    figure: 'A tunable circuit and a classical optimiser, looping to the lowest energy.',
    syllabus: [
      'Review: Deutsch-Jozsa, Bernstein-Vazirani, Grover, Shor',
      'Variational quantum algorithms: VQE, QAOA, use cases',
      'Quantum walks',
      'Machine learning approaches and their quantum counterparts (taught in the ML elective)',
    ],
    outline: [
      'variational_quantum_algorithms',
      'hamiltonian_simulation',
      'quantum_chemistry',
      'quantum_walks',
      'adiabatic_computing',
      'measurement_based_computing',
      'dequantization',
    ],
    seeAlso: ['vqe', 'qaoa', 'quantum_machine_learning'],
    references: [
      'M. A. Nielsen and I. L. Chuang, Quantum Computation and Quantum Information, Cambridge University Press (2011)',
      'R. J. Lipton and K. W. Regan, Introduction to Quantum Algorithms via Linear Algebra, MIT Press (2021)',
      'N. D. Mermin, Quantum Computer Science: An Introduction, Cambridge University Press (2007)',
      'P. Wittek, Quantum Machine Learning, Academic Press (2014)',
    ],
    capstone: 'vqe-ground-state-chemistry',
    capstoneTitle: 'Find the ground state energy of H2 and LiH with VQE.',
  },
  {
    key: 'qml',
    code: 'Elective',
    semester: 'elective',
    kind: 'elective',
    ltp: '3:1:0',
    credits: 4,
    short: 'Machine Learning',
    title: 'Classical and Quantum-Assisted Machine Learning',
    subtitle: 'Learning from data, and where a quantum computer could help',
    intro:
      'The statistical and neural models machine learning is built on, then their quantum counterparts: quantum kernels and the QSVM, quantum neural networks and how they are trained, and honest use cases in images, voice and satellite data.',
    needs: 'QTM 01 and QTM 10.1.',
    after: 'You can train a classical model, build its quantum counterpart, and compare the two fairly.',
    figure: 'Two classes of points, separated by a curved boundary a kernel draws.',
    syllabus: [
      'Statistical approaches: regression, classification',
      'Deep learning and reinforcement learning',
      'Supervised and unsupervised learning; SVMs; backpropagation; generative and agentic AI',
      'Neural networks: RNN, CNN, GNN, KNN',
      'Quantum counterparts: QSVM, quantum backpropagation, QRNN, QCNN',
      'Use cases: image, face, voice and character recognition, weather, satellite imaging',
    ],
    outline: [
      'classical_ml_basics',
      'neural_networks',
      'quantum_machine_learning',
      'quantum_kernels_and_qsvm',
      'quantum_neural_networks',
    ],
    references: [
      'C. M. Bishop, Pattern Recognition and Machine Learning, Springer (2006)',
      'M. Schuld and F. Petruccione, Supervised Learning with Quantum Computers, Springer (2018)',
    ],
    capstone: 'quantum-kernel-svm',
    capstoneTitle: 'Train a quantum kernel SVM and compare it with a classical kernel.',
  },
  {
    key: 'pqc',
    code: 'Elective',
    semester: 'elective',
    kind: 'elective',
    ltp: '3:1:0',
    credits: 4,
    short: 'Post-Quantum Crypto',
    title: 'Post-Quantum Cryptography',
    subtitle: 'The classical cryptography that survives Shor',
    intro:
      'Why RSA falls to a quantum computer, and the families of classical schemes built to resist one: lattices, codes, hashes, isogenies and multivariate systems. Then the NIST standards, the attacks that broke some candidates, and where post-quantum cryptography is deployed.',
    needs: 'QTM 10.4 for Shor\'s algorithm. Modular arithmetic helps.',
    after: 'You can explain why each family is believed hard, and choose a scheme for a use case.',
    figure: 'A lattice of points, with a short vector that is hard to find.',
    syllabus: [
      'Classical cryptography: RSA',
      'Vulnerabilities: Shor\'s algorithm',
      'Hardware requirements and the need for PQC',
      'Lattice, code, hash, isogeny and multivariate cryptography',
      'NIST recommendations',
      'Security analysis and attacks',
      'Use cases: key distribution, meetings, authentication',
    ],
    outline: [
      'rsa_and_the_quantum_threat',
      'post_quantum_cryptography',
      'lattice_cryptography',
      'code_and_hash_cryptography',
      'isogeny_and_multivariate',
      'nist_standards_and_attacks',
    ],
    seeAlso: ['shors_algorithm'],
    references: [
      'D. J. Bernstein, J. Buchmann and E. Dahmen (eds.), Post-Quantum Cryptography, Springer (2010)',
      'D. R. Stinson and M. B. Paterson, Cryptography: Theory and Practice, 4th ed., CRC Press (2018)',
      'W. Stallings, Cryptography and Network Security, 5th ed., Pearson (2012)',
    ],
    capstone: null,
  },
  {
    key: 'optics',
    code: 'Elective',
    semester: 'elective',
    kind: 'elective',
    ltp: '3:1:0',
    credits: 4,
    short: 'Quantum Optics',
    title: 'Quantum Optics',
    subtitle: 'Light as a quantum field, and how it meets matter',
    intro:
      'Quantise the electromagnetic field, then measure it: coherence of every order, bunching and antibunching, Hong-Ou-Mandel interference, and the phase-space pictures of light. Model light meeting an atom classically, semiclassically and fully quantum, derive the master equation, and see light compute.',
    needs: 'QTM 02. QTM 08 shares the states of light.',
    after: 'You can quantise a field mode, say whether a state of light is nonclassical, and model decoherence with a master equation.',
    figure: 'A squeezed state in phase space: an ellipse narrower than the vacuum circle.',
    syllabus: [
      'Quantising the EM field: number, coherent and squeezed states',
      'Hanbury Brown and Twiss, bunching and antibunching; Hong-Ou-Mandel interference',
      'Optical coherence: first and higher order, operator ordering, interferometry',
      'Phase space: Wigner, P and Husimi Q functions, nonclassical states',
      'Light-matter interaction: classical, semiclassical, quantum, Rabi and Jaynes-Cummings models',
      'Open systems: Fermi\'s golden rule, Born-Markov Lindblad master equation',
    ],
    outline: [
      'field_quantisation',
      'optical_coherence',
      'light_matter_interaction',
      'master_equation',
      'photonic_computing',
      'bosonic_codes',
    ],
    seeAlso: ['states_of_light', 'phase_space_and_tomography'],
    references: [
      'C. Gerry and P. Knight, Introductory Quantum Optics, Cambridge University Press (2004)',
      'D. F. Walls and G. J. Milburn, Quantum Optics, 2nd ed., Springer (2008)',
      'M. Fox, Quantum Optics: An Introduction, Oxford University Press (2006)',
      'Z. Ficek and M. R. Wahiddin, Quantum Optics for Beginners, Jenny Stanford (2014)',
      'G. S. Agarwal, Quantum Optics, Cambridge University Press (2012)',
    ],
    capstone: null,
  },
  {
    key: 'solidstate',
    code: 'Elective',
    semester: 'elective',
    kind: 'elective',
    ltp: '3:1:0',
    credits: 4,
    short: 'Solid State',
    title: 'Solid State Physics',
    subtitle: 'Crystals, their vibrations and their electrons',
    intro:
      'What makes a solid a solid: crystal lattices and reciprocal space, the vibrations of a lattice, and electrons moving through it, from the Drude model to Bloch\'s theorem and bands.',
    needs: 'QTM 02.',
    after: 'You can draw a Brillouin zone, a phonon dispersion and a band structure, and say what each predicts.',
    figure: 'A square crystal lattice with its unit cell outlined.',
    syllabus: [
      'The solid phase: typical properties, crystalline and amorphous structure',
      'Crystal structure: Bravais lattices, unit cells, Wigner-Seitz cell',
      'Real and k-space: Brillouin zones',
      'Phonons: 1D lattice dispersion, lattices with a basis, optical and acoustic modes',
      'Electrons in solids: Drude model, Bloch theorem, density of states, band theory',
    ],
    outline: ['crystal_structure', 'phonons', 'electrons_in_solids'],
    references: [
      'C. Kittel, Introduction to Solid State Physics, Wiley India (2019)',
      'N. W. Ashcroft and N. D. Mermin, Solid State Physics',
      'M. P. Marder, Condensed Matter Physics, 2nd ed., Wiley (2010)',
    ],
    capstone: null,
  },
  {
    key: 'optimisation',
    code: 'Elective',
    semester: 'elective',
    kind: 'elective',
    ltp: '3:1:0',
    credits: 4,
    short: 'Optimisation',
    title: 'Optimization Problems',
    subtitle: 'Linear, integer and nonlinear optimisation',
    intro:
      'Formulate a decision as an optimisation problem and solve it: linear programming by simplex and its variants, integer programs by branch and bound, nonlinear problems by gradient and Newton methods and their duals, and Bayesian optimisation. Finish where quantum optimisers are being tried.',
    needs: 'QTM 01.',
    after: 'You can formulate and solve linear, integer and nonlinear programs, and judge a quantum optimiser against them.',
    figure: 'A feasible region with the objective line touching its best corner.',
    syllabus: [
      'Modelling for LPP and integer programs; the graphical method',
      'Simplex, dual simplex, revised simplex; Big M and two-phase',
      'Branch and bound; branch and cut',
      'KKT conditions; gradient descent; Newton-Raphson',
      'Dual ascent and decomposition; augmented Lagrangian; Bayesian optimisation',
      'Applications: portfolio optimisation, TSP, capacity planning',
    ],
    outline: ['linear_programming', 'integer_programming', 'nonlinear_optimisation', 'optimisation_applications'],
    seeAlso: ['qaoa', 'adiabatic_computing'],
    references: [],
    capstone: 'portfolio-optimization-quantum-finance',
    capstoneTitle: 'Optimise a portfolio classically and with a quantum optimiser, and compare.',
  },
  {
    key: 'opticalcomm',
    code: 'Elective',
    semester: 'elective',
    kind: 'elective',
    ltp: '3:1:0',
    credits: 4,
    short: 'Optical Comms',
    title: 'Optical Communication',
    subtitle: 'The fibre and free space links quantum networks share',
    intro:
      'The classical optical link from end to end: transmitters and lasers, modulation formats, receivers and their noise, fibres and their losses, and multiplexing. Quantum links run over the same hardware, so this is the engineering QTM 11 builds on.',
    needs: 'Electromagnetic theory at undergraduate level.',
    after: 'You can do a power budget for a fibre link, design a free space experiment and model a modulation format.',
    figure: 'A pulse train entering a fibre and leaving it spread and weaker.',
    syllabus: [
      'Free space and fibre communication: O, C and L bands, the ITU grid',
      'Transmitters: lasers and LEDs, direct and indirect modulation',
      'Digital modulation: ASK, PSK, QAM, simulation and optical implementation',
      'Receivers: photodetectors, noise, NEP, transimpedance amplifiers',
      'Lasers: rate equations, linewidth and coherence',
      'EM theory: wave equations, reflection and transmission, beam divergence',
      'Fibres: single and multimode, attenuation and dispersion',
      'Multiplexing: polarisation, wavelength, time; WDM components',
    ],
    outline: ['optical_links', 'transmitters_and_modulation', 'receivers_and_noise', 'fibres_and_multiplexing'],
    seeAlso: ['quantum_links'],
    references: [
      'G. Keiser, Optical Fiber Communications, 5th ed., Wiley (2019)',
      'J. M. Senior, Optical Fiber Communications, 3rd ed., Prentice Hall (2009)',
      'NPTEL, onlinecourses.nptel.ac.in/noc21_ee42 and noc20_ee79',
    ],
    capstone: null,
  },
]

/**
 * The AICTE courses an institution runs itself. They have no lessons here;
 * /learn lists them so the programme reads whole, and says what to use.
 */
export const INSTITUTION_COURSES = [
  { code: 'QTM 03', semester: 1, ltp: '1:1:0', credits: 2, title: 'Overview of Quantum Technologies', note: 'Weekly seminars on the four verticals. The Labs and the course list here are a tour of the same ground.', to: '/labs', cta: 'Open the 3D labs' },
  { code: 'QTM 07', semester: 1, ltp: '1:1:0', credits: 2, title: 'Technical Communication', note: 'Seminars, term papers and paper analysis. Write them in the Notebook.', to: '/tools', cta: 'Open the tools' },
  { code: 'QTM 13', semester: 'project', ltp: '1:0:0', credits: 1, title: 'Industry Seminar', note: 'Talks by people building quantum technology.' },
  { code: 'QTM 14', semester: 'project', ltp: '0:0:10', credits: 5, title: 'Project 1', note: 'Semester 3. The guided projects are a place to start.', to: '/projects', cta: 'Browse projects' },
  { code: 'QTM 15', semester: 'project', ltp: '0:0:30', credits: 15, title: 'Project 2', note: 'Semester 4. The research studios reproduce published results.', to: '/projects', cta: 'Browse projects' },
]

/**
 * Courses retired in the AICTE reorganisation, with the lessons each held.
 * A course unlock is stored by key, so a reader who bought one of these keeps
 * those lessons open. Mirrors LEGACY_COURSES in services/entitlements.py.
 */
export const LEGACY_COURSES = {
  protocols: ['multi_qubit_system', 'superdense_coding', 'quantum_teleportation', 'quantum_networking'],
  search: ['deutsch_jozsa', 'grovers_algorithm', 'quantum_walks'],
  models: ['measurement_based_computing', 'adiabatic_computing', 'photonic_computing', 'bosonic_codes'],
  // Reused keys whose old lessons moved elsewhere. The new course under the
  // key opens too; these are the lessons the purchase covered at the time.
  foundations: ['qubits_states', 'single_gates', 'superposition', 'measurement', 'entanglement'],
  fourier: ['qft', 'phase_estimation', 'shors_algorithm'],
  applied: ['vqe', 'qaoa', 'hamiltonian_simulation', 'variational_quantum_algorithms', 'quantum_chemistry', 'quantum_machine_learning'],
  faulttolerance: ['noise_model', 'quantum_error_correction', 'surface_code', 'fault_tolerant_quantum_computing', 'topological_quantum_computing'],
  information: ['density_matrices', 'quantum_channels', 'distance_measures', 'quantum_entropy', 'bell_inequalities'],
  crypto: ['quantum_key_distribution', 'entanglement_based_qkd', 'qkd_in_practice', 'quantum_repeaters', 'post_quantum_cryptography'],
  compiling: ['gate_decomposition', 'transpilation_and_routing', 'running_on_hardware', 'pulse_level_control', 'benchmarking'],
  complexity: ['query_complexity', 'optimality_of_grover', 'complexity_classes', 'hhl_algorithm', 'dequantization'],
}

/** The course table, with `lessons` (written) and `planned` (not yet) split out of `outline`. */
export const COURSES = RAW_COURSES.map((course, number) => ({
  ...course,
  number,
  seeAlso: course.seeAlso ?? [],
  lessons: course.outline.filter((id) => id in LESSON_TITLES),
  planned: course.outline.filter((id) => !(id in LESSON_TITLES)),
}))

/** Lesson id to the course that holds it. Every lesson is in exactly one. */
export const COURSE_OF = Object.fromEntries(
  COURSES.flatMap((course) => course.lessons.map((id) => [id, course]))
)

/** The course holding a lesson, or null for an id not in the roster. */
export function courseFor(lessonId) {
  return COURSE_OF[lessonId] ?? null
}

/** The courses in one /learn section, in table order. */
export function coursesIn(section) {
  return COURSES.filter((c) => c.semester === section)
}

/** "QTM 02, Core, 3:1:0, 4 credits": how the curriculum bills a course. */
export function courseBilling(course) {
  const kind = course.kind === 'lab' ? 'Lab' : course.kind === 'elective' ? 'Specialisation elective' : 'Core'
  return `${kind} · L:T:P ${course.ltp} · ${course.credits} credits`
}

/**
 * A course's lessons as objects, in course order, each tagged with the track
 * it came from so the caller can draw the level badge and build the href.
 */
export function courseLessons(course) {
  return course.lessons.map((id) => {
    const context = findLessonContext(id)
    return {
      id,
      label: LESSON_TITLES[id],
      track: context?.track ?? null,
      level: context?.track.key ?? null,
    }
  })
}

/**
 * The whole outline, written and planned, in reading order. A planned row
 * carries `planned: true`, its title and what it will cover, and no track.
 */
export function courseOutline(course) {
  const written = new Map(courseLessons(course).map((l) => [l.id, l]))
  return course.outline.map((id) =>
    written.get(id) ?? { id, label: PLANNED_LESSONS[id]?.title ?? id, covers: PLANNED_LESSONS[id]?.covers ?? '', planned: true, track: null, level: null },
  )
}

/**
 * The levels a course draws on, in curriculum order.
 *
 * A course is a subject, not a difficulty, so most of them span two or three
 * levels. The UI states the span rather than picking one.
 */
export function courseSpan(course) {
  const order = TRACKS.map((t) => t.key)
  const keys = new Set(courseLessons(course).map((l) => l.level).filter(Boolean))
  return order.filter((key) => keys.has(key))
}

/** Progress within one course, counting only what the reader can open. */
export function courseProgress(course, completed, { isReachable }) {
  const lessons = courseLessons(course)
  const reachable = lessons.filter((l) => isReachable(l.id))
  return {
    total: lessons.length,
    planned: course.planned.length,
    reachable: reachable.length,
    done: reachable.filter((l) => completed.has(l.id)).length,
    next: reachable.find((l) => !completed.has(l.id)) ?? null,
  }
}
