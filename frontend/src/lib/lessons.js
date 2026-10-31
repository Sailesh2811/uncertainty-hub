import { KetIcon, CnotIcon, ChipIcon, PlaquetteIcon, FrontierIcon } from '../components/LevelIcons.jsx'
import { TRACK_COLORS } from './theme.js'

// ── Single source of truth for all lesson/track data ──

export const BEGINNER_LESSONS = [
  { id: 'qubits_states', label: 'Qubits and Quantum States' },
  { id: 'single_gates', label: 'Single Qubit Gates' },
  // Superposition precedes measurement: the measurement lesson opens by assuming
  // the learner already knows what a superposition is.
  { id: 'superposition', label: 'Superposition' },
  { id: 'measurement', label: 'Measurement' },
  { id: 'entanglement', label: 'Entanglement' },
  // The Mathematical Toolkit (Course 0). Appended so a reader's next lesson
  // does not move, and listed in PRELUDE_LESSONS so it never becomes one.
  { id: 'complex_numbers', label: 'Complex Numbers' },
  { id: 'vectors_and_kets', label: 'Vectors and Kets' },
  { id: 'matrices_and_operators', label: 'Matrices and Operators' },
  { id: 'tensor_products', label: 'Tensor Products' },
  { id: 'probability_for_quantum', label: 'Probability for Quantum' },
  { id: 'differential_equations', label: 'Differential Equations' },
  { id: 'wave_equation', label: 'The Wave Equation' },
  { id: 'statistics_and_noise', label: 'Statistics and Noise' },
]

/**
 * The Mathematical Toolkit's lessons: Course 0, read on demand rather than in
 * sequence. They sit in the beginner track because that is their level, but
 * they are never a reader's "next lesson" and the lesson pager steps over
 * them, so a reader who finishes Entanglement goes on to Multi-Qubit Systems.
 * courses.test.js holds this set equal to the course marked `prelude`.
 */
export const PRELUDE_LESSONS = new Set([
  'complex_numbers',
  'vectors_and_kets',
  'matrices_and_operators',
  'tensor_products',
  'probability_for_quantum',
  'differential_equations',
  'wave_equation',
  'statistics_and_noise',
])

export const INTERMEDIATE_LESSONS = [
  { id: 'multi_qubit_system', label: 'Multi Qubit System' },
  { id: 'superdense_coding', label: 'Superdense Coding' },
  { id: 'quantum_teleportation', label: 'Quantum Teleportation' },
  { id: 'deutsch_jozsa', label: 'Deutsch-Jozsa Algorithm' },
  { id: 'qft', label: 'Quantum Fourier Transform' },
  { id: 'phase_estimation', label: 'Quantum Phase Estimation' },
  { id: 'grovers_algorithm', label: "Grover's Algorithm" },
  { id: 'vqe', label: 'Variational Quantum Eigen Solver' },
  { id: 'noise_model', label: 'Noise Model' },
  { id: 'quantum_error_correction', label: 'Quantum Error Correction' },
  // Quantum Information Theory (Course 8). Appended, not interleaved, so a
  // reader's next lesson in this track does not move under them.
  { id: 'density_matrices', label: 'Density Matrices' },
  { id: 'quantum_channels', label: 'Quantum Channels' },
  // Quantum Cryptography and Communication (Course 9), appended likewise.
  { id: 'quantum_key_distribution', label: 'BB84 and Catching an Eavesdropper' },
  // Compiling and Running on Real Hardware (Course 10).
  { id: 'gate_decomposition', label: 'Gate Sets and Decomposition' },
  // Quantum Sensing and Metrology (Course 11).
  { id: 'ramsey_interferometry', label: 'Ramsey Interferometry' },
  // Quantum Complexity (Course 12).
  { id: 'query_complexity', label: 'Query Complexity' },
  // Principles of Quantum Mechanics (QTM 02, 2026-10-29), appended likewise.
  { id: 'postulates_and_dirac', label: 'The Postulates in Dirac Notation' },
  { id: 'one_dimensional_potentials', label: 'Potentials in One Dimension' },
  { id: 'quantum_harmonic_oscillator', label: 'The Quantum Harmonic Oscillator' },
  { id: 'angular_momentum_and_spin', label: 'Angular Momentum and Spin' },
  { id: 'identical_particles', label: 'Identical Particles' },
  // Classical and Quantum Information Theory (QTM 04, 2026-10-29).
  { id: 'shannon_entropy', label: 'Shannon Entropy' },
  { id: 'channel_coding', label: 'Channel Coding' },
  // Programming for Quantum Technologies (QTM 05, 2026-10-29). Code labs.
  { id: 'python_and_algorithms', label: 'Python, Data Structures and Algorithms' },
  { id: 'qasm_and_qiskit', label: 'OpenQASM and Qiskit' },
  { id: 'qutip_simulations', label: 'Simulating Quantum Systems in QuTiP' },
  { id: 'cirq_and_pennylane', label: 'Cirq, PennyLane and Other Frameworks' },
  // Introduction to Quantum Sensing (QTM 08, 2026-10-29).
  { id: 'classical_sensing_and_noise', label: 'Classical Sensing and Noise' },
  { id: 'states_of_light', label: 'States of Light' },
  // Quantum Technology Lab 1 (QTM 06, 2026-10-29).
  { id: 'electronics_for_quantum', label: 'Electronics for the Lab' },
  { id: 'experiments_showing_quantum', label: 'Experiments That Show Quantum Nature' },
  { id: 'optical_bench', label: 'The Optical Bench' },
  // Classical and Quantum-Assisted Machine Learning (Elective, 2026-10-29).
  { id: 'classical_ml_basics', label: 'Statistical Learning Basics' },
  { id: 'neural_networks', label: 'Neural Networks' },
  // Post-Quantum Cryptography (Elective, 2026-10-29).
  { id: 'rsa_and_the_quantum_threat', label: 'RSA and the Quantum Threat' },
  // Optimization Problems (Elective, 2026-10-29).
  { id: 'linear_programming', label: 'Linear Programming' },
  { id: 'integer_programming', label: 'Integer Programming' },
  { id: 'nonlinear_optimisation', label: 'Nonlinear Optimisation' },
  // Solid State Physics (Elective, 2026-10-29).
  { id: 'crystal_structure', label: 'Crystal Structure' },
  { id: 'phonons', label: 'Phonons' },
  { id: 'electrons_in_solids', label: 'Electrons in Solids' },
  // Optical Communication (Elective, 2026-10-29).
  { id: 'optical_links', label: 'Optical Links' },
  { id: 'transmitters_and_modulation', label: 'Transmitters and Modulation' },
  { id: 'receivers_and_noise', label: 'Receivers and Noise' },
  { id: 'fibres_and_multiplexing', label: 'Fibres and Multiplexing' },
  // Introduction to Quantum Materials (QTM 09, 2026-10-29).
  { id: 'band_theory', label: 'Band Theory' },
  { id: 'correlated_systems_and_magnetism', label: 'Correlated Systems and Magnetism' },
  { id: 'material_growth', label: 'Growing Quantum Materials' },
  // Quantum Computation 3 (QTM 10.3, 2026-10-29).
  { id: 'turing_machines_and_reversibility', label: 'Turing Machines and Reversible Computing' },
  // Introduction to Quantum Communication (QTM 11, 2026-10-29).
  { id: 'polarisation_optics_and_detectors', label: 'Polarisation Optics and Detectors' },
]

// The hardware track sits between algorithms and scaling: a reader who can run
// Grover should meet the machine before asking what it costs to run Shor on it.
export const HARDWARE_LESSONS = [
  { id: 'qubit_modalities', label: 'Kinds of Qubits' },
  { id: 'superconducting_chip', label: 'Superconducting Chip' },
  { id: 'trapped_ions_and_atoms', label: 'Ions and Atoms' },
  { id: 'diamond_and_spin_qubits', label: 'Diamond and Spins' },
  { id: 'cryogenics_and_control', label: 'The Room Around the Qubit' },
  // Compiling and Running on Real Hardware (Course 10).
  { id: 'running_on_hardware', label: 'Shots, Readout Mitigation, a Real Run' },
  { id: 'pulse_level_control', label: 'Pulses and DRAG' },
  // Quantum Sensing and Metrology (Course 11).
  { id: 'sensors_in_the_field', label: 'Sensors in the Field' },
  // Alternative Models of Computation (Course 13).
  { id: 'photonic_computing', label: 'Linear Optics, KLM and Boson Sampling' },
  // Quantum Technology Lab 2 (QTM 12, 2026-10-29).
  { id: 'rf_and_noise_lab', label: 'RF, IQ and Noise Measurements' },
  { id: 'photon_experiments_lab', label: 'Single and Entangled Photon Experiments' },
]

export const ADVANCED_LESSONS = [
  { id: 'shors_algorithm', label: "Shor's Algorithm" },
  { id: 'hamiltonian_simulation', label: 'Hamiltonian Simulation' },
  { id: 'qaoa', label: 'QAOA' },
  { id: 'quantum_walks', label: 'Quantum Walks' },
  { id: 'surface_code', label: 'Surface Codes' },
  // Quantum Information Theory (Course 8), appended like its intermediate lessons.
  { id: 'distance_measures', label: 'Telling States Apart' },
  { id: 'quantum_entropy', label: 'Quantum Entropy' },
  { id: 'bell_inequalities', label: 'Beyond the CHSH Game' },
  // Quantum Cryptography and Communication (Course 9).
  { id: 'entanglement_based_qkd', label: 'E91 and Device Independence' },
  { id: 'qkd_in_practice', label: 'From Raw Bits to a Secret Key' },
  { id: 'quantum_repeaters', label: 'Entanglement Swapping and Purification' },
  // Compiling and Running on Real Hardware (Course 10).
  { id: 'transpilation_and_routing', label: 'Coupling Maps, SWAPs and Heavy Hex' },
  { id: 'benchmarking', label: 'RB, XEB and Quantum Volume' },
  // Quantum Sensing and Metrology (Course 11).
  { id: 'quantum_limits', label: 'The Limits of Measurement' },
  { id: 'entangled_probes', label: 'GHZ Probes and Spin Squeezing' },
  // Quantum Complexity (Course 12).
  { id: 'optimality_of_grover', label: 'Lower Bounds and Why Grover Is Optimal' },
  { id: 'complexity_classes', label: 'BQP, NP and Sampling Hardness' },
  { id: 'hhl_algorithm', label: 'HHL and Its Fine Print' },
  // Alternative Models of Computation (Course 13).
  { id: 'measurement_based_computing', label: 'Cluster States and MBQC' },
  { id: 'adiabatic_computing', label: 'Adiabatic Computing and Annealing' },
  // Principles of Quantum Mechanics (QTM 02, 2026-10-29).
  { id: 'approximation_methods', label: 'Perturbation and Variational Methods' },
  { id: 'open_quantum_systems', label: 'Open Quantum Systems' },
  // Classical and Quantum Information Theory (QTM 04, 2026-10-29).
  { id: 'entanglement_measures', label: 'Measuring Entanglement' },
  { id: 'quantum_channel_capacity', label: 'Quantum Channel Capacity' },
  // Introduction to Quantum Sensing (QTM 08, 2026-10-29).
  { id: 'quantum_measurement_theory', label: 'Quantum Measurement Theory' },
  { id: 'phase_space_and_tomography', label: 'Phase Space and Tomography' },
  { id: 'quantum_photodetection', label: 'Quantum Photodetection' },
  // Quantum Optics (Elective, 2026-10-29).
  { id: 'field_quantisation', label: 'Quantising the Field' },
  { id: 'optical_coherence', label: 'Optical Coherence' },
  { id: 'light_matter_interaction', label: 'Light and Matter' },
  { id: 'master_equation', label: 'The Master Equation' },
  // Classical and Quantum-Assisted Machine Learning (Elective, 2026-10-29).
  { id: 'quantum_kernels_and_qsvm', label: 'Quantum Kernels and the QSVM' },
  { id: 'quantum_neural_networks', label: 'Quantum Neural Networks' },
  // Post-Quantum Cryptography (Elective, 2026-10-29).
  { id: 'lattice_cryptography', label: 'Lattice-Based Cryptography' },
  { id: 'code_and_hash_cryptography', label: 'Code- and Hash-Based Cryptography' },
  { id: 'isogeny_and_multivariate', label: 'Isogeny and Multivariate Cryptography' },
  { id: 'nist_standards_and_attacks', label: 'NIST Standards in Use' },
  // Optimization Problems (Elective, 2026-10-29).
  { id: 'optimisation_applications', label: 'Optimisation in Practice' },
  // Introduction to Quantum Materials (QTM 09, 2026-10-29).
  { id: 'superconductivity', label: 'Superconductivity' },
  { id: 'two_dimensional_materials', label: 'Two-Dimensional Materials' },
  { id: 'topological_matter', label: 'Topological Matter' },
  // Quantum Computation 5 (QTM 10.5, 2026-10-29).
  { id: 'nisq_and_roadmap', label: 'NISQ Processors and the Roadmap' },
  // Introduction to Quantum Communication (QTM 11, 2026-10-29).
  { id: 'more_qkd_protocols', label: 'B92, COW and DPS' },
  { id: 'quantum_memories', label: 'Quantum Memories' },
  { id: 'quantum_links', label: 'Fibre, Free Space and Satellite Links' },
]

export const RESEARCH_LESSONS = [
  { id: 'variational_quantum_algorithms', label: 'Variational Quantum Algorithms' },
  { id: 'quantum_machine_learning', label: 'Quantum Machine Learning' },
  { id: 'topological_quantum_computing', label: 'Topological Quantum Computing' },
  { id: 'quantum_chemistry', label: 'Quantum Chemistry' },
  { id: 'fault_tolerant_quantum_computing', label: 'Fault Tolerant Quantum Computing' },
  { id: 'quantum_networking', label: 'Quantum Networking' },
  { id: 'post_quantum_cryptography', label: 'Post-Quantum Cryptography' },
  { id: 'dequantization', label: 'Dequantization and Honest Baselines' },
  { id: 'bosonic_codes', label: 'Cat and GKP Codes' },
]

/**
 * `topic` names a track by what it is *about*, which is what a reader choosing
 * where to start actually needs — "Intermediate" describes a person, not a
 * subject. It replaced a `label` field carrying the difficulty word, and no
 * ordering is lost by that: tracks display in array order, are numbered Level
 * 1–4 on the syllabus, and each one states what it assumes.
 *
 * `key` is a stable identifier — progress keys, access gating, CSS track
 * colours and the content folders all use it, so it keeps the old spelling
 * (including 'advance', which the content directory is named after).
 */
export const TRACKS = [
  {
    key: 'beginner',
    topic: 'Qubits & Gates',
    icon: KetIcon,
    lessons: BEGINNER_LESSONS,
    linkPrefix: '/lesson/',
    ...TRACK_COLORS.beginner,
  },
  {
    key: 'intermediate',
    topic: 'Algorithms & Protocols',
    icon: CnotIcon,
    lessons: INTERMEDIATE_LESSONS,
    linkPrefix: '/lesson/',
    ...TRACK_COLORS.intermediate,
  },
  {
    key: 'hardware',
    topic: 'Hardware & Devices',
    icon: ChipIcon,
    lessons: HARDWARE_LESSONS,
    linkPrefix: '/lesson/',
    ...TRACK_COLORS.hardware,
  },
  {
    key: 'advance',
    topic: 'Scaling & Error Correction',
    icon: PlaquetteIcon,
    lessons: ADVANCED_LESSONS,
    linkPrefix: '/lesson/',
    ...TRACK_COLORS.advanced,
  },
  {
    key: 'research',
    topic: 'Research Frontiers',
    icon: FrontierIcon,
    lessons: RESEARCH_LESSONS,
    linkPrefix: '/lesson/',
    suffix: '?level=research',
    ...TRACK_COLORS.research,
  },
]

/** Map from lesson id → label */
export const LESSON_TITLES = Object.fromEntries(
  TRACKS.flatMap(t => t.lessons.map(l => [l.id, l.label]))
)

/** Find which track a lesson belongs to, and its index within that track */
export function findLessonContext(lessonId) {
  for (const track of TRACKS) {
    const index = track.lessons.findIndex(l => l.id === lessonId)
    if (index !== -1) {
      return { track, index, lesson: track.lessons[index] }
    }
  }
  return null
}
