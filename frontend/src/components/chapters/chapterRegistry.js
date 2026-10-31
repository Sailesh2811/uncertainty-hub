import { lazy } from 'react'

/**
 * Lesson id → long-form chapter.
 *
 * Most lessons are rendered generically: the JSON in backend/content is walked
 * into MDX by lib/lessonContent.js and poured into a single column. That is a
 * good way to keep twenty-six lessons consistent and a poor way to teach a
 * hard idea, because a generated document cannot say "read this paragraph
 * while looking at that figure", and it cannot put the interactive lab after
 * the vocabulary the lab's controls assume.
 *
 * A lesson listed here opts out of that pipeline and supplies a hand-built
 * chapter instead — numbered parts, purpose-built figures, a section rail, and
 * the lab and knowledge check moved to the end. The JSON for such a lesson
 * keeps its `simulation`, `guided_experiments` and `quiz` (which the chapter
 * does not replace) and drops its `theory` (which it does).
 *
 * Two consequences worth knowing before adding an entry:
 *
 *  - `lessonContent.test.js` asserts every lesson renders non-empty MDX. That
 *    invariant does not apply to a chapter-backed lesson, so the corpus test
 *    reads CHAPTER_LESSON_IDS to exempt it. Adding a chapter without removing
 *    the JSON theory is fine; removing the theory without adding the chapter
 *    will correctly fail the suite.
 *  - Chapters are heavy (bespoke SVG figures, continuous animation) and are
 *    therefore lazy — Lesson.jsx renders them inside a Suspense boundary.
 */
const CHAPTERS = {
  qubits_states: lazy(() => import('./QubitsStates.jsx')),
  single_gates: lazy(() => import('./SingleGates.jsx')),
  superposition: lazy(() => import('./Superposition.jsx')),
  measurement: lazy(() => import('./Measurement.jsx')),
  entanglement: lazy(() => import('./Entanglement.jsx')),
  multi_qubit_system: lazy(() => import('./MultiQubitSystem.jsx')),
  superdense_coding: lazy(() => import('./SuperdenseCodingChapter.jsx')),
  quantum_teleportation: lazy(() => import('./TeleportationChapter.jsx')),
  deutsch_jozsa: lazy(() => import('./DeutschJozsaChapter.jsx')),
  qft: lazy(() => import('./QftChapter.jsx')),
  phase_estimation: lazy(() => import('./PhaseEstimationChapter.jsx')),
  grovers_algorithm: lazy(() => import('./GroversChapter.jsx')),
  vqe: lazy(() => import('./VqeChapter.jsx')),
  noise_model: lazy(() => import('./NoiseModelChapter.jsx')),
  quantum_error_correction: lazy(() => import('./QecChapter.jsx')),
  shors_algorithm: lazy(() => import('./ShorsChapter.jsx')),
  hamiltonian_simulation: lazy(() => import('./HamiltonianSimulationChapter.jsx')),
  qaoa: lazy(() => import('./QaoaChapter.jsx')),
  quantum_walks: lazy(() => import('./QuantumWalksChapter.jsx')),
  surface_code: lazy(() => import('./SurfaceCodeChapter.jsx')),
  variational_quantum_algorithms: lazy(() => import('./VariationalQuantumAlgorithmsChapter.jsx')),
  quantum_machine_learning: lazy(() => import('./QuantumMachineLearningChapter.jsx')),
  topological_quantum_computing: lazy(() => import('./TopologicalQuantumComputingChapter.jsx')),
  quantum_chemistry: lazy(() => import('./QuantumChemistryChapter.jsx')),
  fault_tolerant_quantum_computing: lazy(() => import('./FaultTolerantQuantumComputingChapter.jsx')),
  quantum_networking: lazy(() => import('./QuantumNetworkingChapter.jsx')),
  qubit_modalities: lazy(() => import('./QubitModalities.jsx')),
  superconducting_chip: lazy(() => import('./SuperconductingChip.jsx')),
  trapped_ions_and_atoms: lazy(() => import('./TrappedIonsAndAtoms.jsx')),
  diamond_and_spin_qubits: lazy(() => import('./DiamondAndSpinQubits.jsx')),
  cryogenics_and_control: lazy(() => import('./CryogenicsAndControl.jsx')),
  density_matrices: lazy(() => import('./DensityMatricesChapter.jsx')),
  quantum_channels: lazy(() => import('./QuantumChannelsChapter.jsx')),
  distance_measures: lazy(() => import('./DistanceMeasuresChapter.jsx')),
  quantum_entropy: lazy(() => import('./QuantumEntropyChapter.jsx')),
  bell_inequalities: lazy(() => import('./BellInequalitiesChapter.jsx')),
  quantum_key_distribution: lazy(() => import('./QuantumKeyDistributionChapter.jsx')),
  entanglement_based_qkd: lazy(() => import('./EntanglementBasedQkdChapter.jsx')),
  qkd_in_practice: lazy(() => import('./QkdInPracticeChapter.jsx')),
  quantum_repeaters: lazy(() => import('./QuantumRepeatersChapter.jsx')),
  post_quantum_cryptography: lazy(() => import('./PostQuantumCryptographyChapter.jsx')),
  gate_decomposition: lazy(() => import('./GateDecompositionChapter.jsx')),
  transpilation_and_routing: lazy(() => import('./TranspilationChapter.jsx')),
  running_on_hardware: lazy(() => import('./RunningOnHardwareChapter.jsx')),
  pulse_level_control: lazy(() => import('./PulseLevelControlChapter.jsx')),
  benchmarking: lazy(() => import('./BenchmarkingChapter.jsx')),
  ramsey_interferometry: lazy(() => import('./RamseyInterferometryChapter.jsx')),
  quantum_limits: lazy(() => import('./QuantumLimitsChapter.jsx')),
  entangled_probes: lazy(() => import('./EntangledProbesChapter.jsx')),
  sensors_in_the_field: lazy(() => import('./SensorsInTheFieldChapter.jsx')),
  complex_numbers: lazy(() => import('./ComplexNumbersChapter.jsx')),
  vectors_and_kets: lazy(() => import('./VectorsAndKetsChapter.jsx')),
  matrices_and_operators: lazy(() => import('./MatricesAndOperatorsChapter.jsx')),
  tensor_products: lazy(() => import('./TensorProductsChapter.jsx')),
  probability_for_quantum: lazy(() => import('./ProbabilityChapter.jsx')),
  differential_equations: lazy(() => import('./DifferentialEquationsChapter.jsx')),
  wave_equation: lazy(() => import('./WaveEquationChapter.jsx')),
  statistics_and_noise: lazy(() => import('./StatisticsNoiseChapter.jsx')),
  query_complexity: lazy(() => import('./QueryComplexityChapter.jsx')),
  optimality_of_grover: lazy(() => import('./OptimalityOfGroverChapter.jsx')),
  complexity_classes: lazy(() => import('./ComplexityClassesChapter.jsx')),
  hhl_algorithm: lazy(() => import('./HhlAlgorithmChapter.jsx')),
  dequantization: lazy(() => import('./DequantizationChapter.jsx')),
  measurement_based_computing: lazy(() => import('./MeasurementBasedChapter.jsx')),
  adiabatic_computing: lazy(() => import('./AdiabaticComputingChapter.jsx')),
  postulates_and_dirac: lazy(() => import('./PostulatesChapter.jsx')),
  one_dimensional_potentials: lazy(() => import('./OneDimensionalPotentialsChapter.jsx')),
  quantum_harmonic_oscillator: lazy(() => import('./HarmonicOscillatorChapter.jsx')),
  approximation_methods: lazy(() => import('./ApproximationMethodsChapter.jsx')),
  angular_momentum_and_spin: lazy(() => import('./AngularMomentumChapter.jsx')),
  identical_particles: lazy(() => import('./IdenticalParticlesChapter.jsx')),
  open_quantum_systems: lazy(() => import('./OpenQuantumSystemsChapter.jsx')),
  shannon_entropy: lazy(() => import('./ShannonEntropyChapter.jsx')),
  channel_coding: lazy(() => import('./ChannelCodingChapter.jsx')),
  entanglement_measures: lazy(() => import('./EntanglementMeasuresChapter.jsx')),
  quantum_channel_capacity: lazy(() => import('./ChannelCapacityChapter.jsx')),
  python_and_algorithms: lazy(() => import('./PythonAlgorithmsChapter.jsx')),
  qasm_and_qiskit: lazy(() => import('./QasmQiskitChapter.jsx')),
  qutip_simulations: lazy(() => import('./QutipChapter.jsx')),
  cirq_and_pennylane: lazy(() => import('./CirqPennylaneChapter.jsx')),
  classical_sensing_and_noise: lazy(() => import('./ClassicalSensingChapter.jsx')),
  quantum_measurement_theory: lazy(() => import('./MeasurementTheoryChapter.jsx')),
  states_of_light: lazy(() => import('./StatesOfLightChapter.jsx')),
  phase_space_and_tomography: lazy(() => import('./PhaseSpaceChapter.jsx')),
  quantum_photodetection: lazy(() => import('./PhotodetectionChapter.jsx')),
  electronics_for_quantum: lazy(() => import('./ElectronicsChapter.jsx')),
  experiments_showing_quantum: lazy(() => import('./QuantumExperimentsChapter.jsx')),
  optical_bench: lazy(() => import('./OpticalBenchChapter.jsx')),
  field_quantisation: lazy(() => import('./FieldQuantisationChapter.jsx')),
  optical_coherence: lazy(() => import('./OpticalCoherenceChapter.jsx')),
  light_matter_interaction: lazy(() => import('./LightMatterChapter.jsx')),
  master_equation: lazy(() => import('./MasterEquationChapter.jsx')),
  classical_ml_basics: lazy(() => import('./StatisticalLearningChapter.jsx')),
  neural_networks: lazy(() => import('./NeuralNetworksChapter.jsx')),
  quantum_kernels_and_qsvm: lazy(() => import('./QuantumKernelsChapter.jsx')),
  quantum_neural_networks: lazy(() => import('./QuantumNeuralNetworksChapter.jsx')),
  rsa_and_the_quantum_threat: lazy(() => import('./RsaThreatChapter.jsx')),
  lattice_cryptography: lazy(() => import('./LatticeCryptoChapter.jsx')),
  code_and_hash_cryptography: lazy(() => import('./CodeHashCryptoChapter.jsx')),
  isogeny_and_multivariate: lazy(() => import('./IsogenyMultivariateChapter.jsx')),
  nist_standards_and_attacks: lazy(() => import('./NistStandardsChapter.jsx')),
  linear_programming: lazy(() => import('./LinearProgrammingChapter.jsx')),
  integer_programming: lazy(() => import('./IntegerProgrammingChapter.jsx')),
  nonlinear_optimisation: lazy(() => import('./NonlinearOptimisationChapter.jsx')),
  optimisation_applications: lazy(() => import('./OptimisationApplicationsChapter.jsx')),
  crystal_structure: lazy(() => import('./CrystalStructureChapter.jsx')),
  phonons: lazy(() => import('./PhononsChapter.jsx')),
  electrons_in_solids: lazy(() => import('./ElectronsInSolidsChapter.jsx')),
  optical_links: lazy(() => import('./OpticalLinksChapter.jsx')),
  transmitters_and_modulation: lazy(() => import('./TransmittersChapter.jsx')),
  receivers_and_noise: lazy(() => import('./ReceiversChapter.jsx')),
  fibres_and_multiplexing: lazy(() => import('./FibresChapter.jsx')),
  band_theory: lazy(() => import('./BandTheoryChapter.jsx')),
  correlated_systems_and_magnetism: lazy(() => import('./MagnetismChapter.jsx')),
  superconductivity: lazy(() => import('./SuperconductivityChapter.jsx')),
  two_dimensional_materials: lazy(() => import('./TwoDMaterialsChapter.jsx')),
  topological_matter: lazy(() => import('./TopologicalMatterChapter.jsx')),
  material_growth: lazy(() => import('./MaterialGrowthChapter.jsx')),
  turing_machines_and_reversibility: lazy(() => import('./TuringMachinesChapter.jsx')),
  nisq_and_roadmap: lazy(() => import('./NisqRoadmapChapter.jsx')),
  polarisation_optics_and_detectors: lazy(() => import('./PolarisationDetectorsChapter.jsx')),
  more_qkd_protocols: lazy(() => import('./MoreQkdProtocolsChapter.jsx')),
  quantum_memories: lazy(() => import('./QuantumMemoriesChapter.jsx')),
  quantum_links: lazy(() => import('./QuantumLinksChapter.jsx')),
  rf_and_noise_lab: lazy(() => import('./RfNoiseLabChapter.jsx')),
  photon_experiments_lab: lazy(() => import('./PhotonExperimentsChapter.jsx')),
  photonic_computing: lazy(() => import('./PhotonicComputingChapter.jsx')),
  bosonic_codes: lazy(() => import('./BosonicCodesChapter.jsx')),
}

/** The ids that have a chapter. Exported for the content test. */
export const CHAPTER_LESSON_IDS = Object.freeze(Object.keys(CHAPTERS))

export function hasChapter(lessonId) {
  return Object.hasOwn(CHAPTERS, lessonId)
}

/** The lazy component for a lesson's chapter, or null. */
export function chapterFor(lessonId) {
  return CHAPTERS[lessonId] ?? null
}
