import { Component, Fragment, lazy, Suspense } from 'react'
import StatusMessage from './ui/StatusMessage.jsx'

// Simulators are code-split so visiting a single lesson only downloads the lab
// that lesson actually uses, instead of pulling every simulator (Shor, QML,
// surface codes, etc.) into the Lesson chunk. Each entry below becomes its own
// async chunk that loads on demand when its lesson is opened.
// All lesson simulators live under ./simulators/ (single home). Research
// "studios" (components/research/) and project "labs" (components/projects/)
// are separate features with their own registries and are NOT dispatched here.
const MultiQubitSimulator = lazy(() => import('./simulators/MultiQubitSimulator'))
const StandardCircuitSimulation = lazy(() => import('./simulators/StandardCircuitSimulation'))
const StateVisualizationLab = lazy(() => import('./simulators/StateVisualizationLab'))
const GroverExplorer = lazy(() => import('./simulators/GroverExplorer'))
const NoiseModelExplorer = lazy(() => import('./simulators/NoiseModelExplorer'))
const QAOAExplorer = lazy(() => import('./simulators/QAOAExplorer'))
const SuperpositionExplorer = lazy(() => import('./simulators/SuperpositionExplorer'))
const SuperdenseCodingLab = lazy(() => import('./simulators/SuperdenseCodingLab'))
const TeleportationLab = lazy(() => import('./simulators/TeleportationLab'))
const DeutschJozsaLab = lazy(() => import('./simulators/DeutschJozsaLab'))
const MeasurementExplorer = lazy(() => import('./simulators/MeasurementExplorer'))
const EntanglementExplorer = lazy(() => import('./simulators/EntanglementExplorer'))
const QubitLab = lazy(() => import('./simulators/QubitLab'))
const QftLab = lazy(() => import('./simulators/QftLab'))
const PhaseEstimationLab = lazy(() => import('./simulators/PhaseEstimationLab'))
const QecLab = lazy(() => import('./simulators/QecLab'))
const VqeLab = lazy(() => import('./simulators/VqeLab'))
const HamiltonianLab = lazy(() => import('./simulators/HamiltonianLab'))
const QuantumWalkLab = lazy(() => import('./simulators/QuantumWalkLab'))
const ShorLab = lazy(() => import('./simulators/ShorLab'))
const SurfaceCodeLab = lazy(() => import('./simulators/SurfaceCodeLab'))

const QMLSimulator = lazy(() => import('./simulators/QMLSimulator'))
const TopologicalSimulator = lazy(() => import('./simulators/TopologicalSimulator'))
const QuantumChemistrySimulator = lazy(() => import('./simulators/QuantumChemistrySimulator'))
const FaultTolerantSimulator = lazy(() => import('./simulators/FaultTolerantSimulator'))
const QuantumNetworkSimulator = lazy(() => import('./simulators/QuantumNetworkSimulator'))
const VQASimulator = lazy(() => import('./simulators/VQASimulator'))
const TransmonDesignLab = lazy(() => import('./simulators/TransmonDesignLab'))
const ChipWeatherMap = lazy(() => import('./simulators/ChipWeatherMap'))
const IonTrapLab = lazy(() => import('./simulators/IonTrapLab'))
const NvSensorLab = lazy(() => import('./simulators/NvSensorLab'))
const CryoSystemLab = lazy(() => import('./simulators/CryoSystemLab'))
const DensityMatrixLab = lazy(() => import('./simulators/DensityMatrixLab'))
const ChannelLab = lazy(() => import('./simulators/ChannelLab'))
const DistinguishLab = lazy(() => import('./simulators/DistinguishLab'))
const EntropyLab = lazy(() => import('./simulators/EntropyLab'))
const BellTestLab = lazy(() => import('./simulators/BellTestLab'))
const QkdLab = lazy(() => import('./simulators/QkdLab'))
const E91Lab = lazy(() => import('./simulators/E91Lab'))
const KeyPipelineLab = lazy(() => import('./simulators/KeyPipelineLab'))
const RepeaterLab = lazy(() => import('./simulators/RepeaterLab'))
const PqcLab = lazy(() => import('./simulators/PqcLab'))
const DecompositionLab = lazy(() => import('./simulators/DecompositionLab'))
const RoutingLab = lazy(() => import('./simulators/RoutingLab'))
const RealRunLab = lazy(() => import('./simulators/RealRunLab'))
const PulseLab = lazy(() => import('./simulators/PulseLab'))
const BenchmarkLab = lazy(() => import('./simulators/BenchmarkLab'))
const RamseyLab = lazy(() => import('./simulators/RamseyLab'))
const LimitsLab = lazy(() => import('./simulators/LimitsLab'))
const EntangledProbeLab = lazy(() => import('./simulators/EntangledProbeLab'))
const FieldSensorLab = lazy(() => import('./simulators/FieldSensorLab'))
const ComplexLab = lazy(() => import('./simulators/ComplexLab'))
const KetLab = lazy(() => import('./simulators/KetLab'))
const MatrixLab = lazy(() => import('./simulators/MatrixLab'))
const TensorLab = lazy(() => import('./simulators/TensorLab'))
const ProbabilityLab = lazy(() => import('./simulators/ProbabilityLab'))
const OscillatorLab = lazy(() => import('./simulators/OscillatorLab'))
const WaveLab = lazy(() => import('./simulators/WaveLab'))
const NoiseLab = lazy(() => import('./simulators/NoiseLab'))
const PostulatesLab = lazy(() => import('./simulators/PostulatesLab'))
const PotentialWellLab = lazy(() => import('./simulators/PotentialWellLab'))
const QuantumOscillatorLab = lazy(() => import('./simulators/QuantumOscillatorLab'))
const PerturbationLab = lazy(() => import('./simulators/PerturbationLab'))
const SpinLab = lazy(() => import('./simulators/SpinLab'))
const IdenticalParticlesLab = lazy(() => import('./simulators/IdenticalParticlesLab'))
const LindbladLab = lazy(() => import('./simulators/LindbladLab'))
const EntropySourceLab = lazy(() => import('./simulators/EntropySourceLab'))
const ChannelCodingLab = lazy(() => import('./simulators/ChannelCodingLab'))
const EntanglementMeasureLab = lazy(() => import('./simulators/EntanglementMeasureLab'))
const CapacityLab = lazy(() => import('./simulators/CapacityLab'))
const CodeExerciseLab = lazy(() => import('./simulators/CodeExerciseLab'))
const PhotodetectorNoiseLab = lazy(() => import('./simulators/PhotodetectorNoiseLab'))
const MeasurementTheoryLab = lazy(() => import('./simulators/MeasurementTheoryLab'))
const LightStatesLab = lazy(() => import('./simulators/LightStatesLab'))
const WignerLab = lazy(() => import('./simulators/WignerLab'))
const PhotodetectionLab = lazy(() => import('./simulators/PhotodetectionLab'))
const ElectronicsBenchLab = lazy(() => import('./simulators/ElectronicsBenchLab'))
const QuantumExperimentsLab = lazy(() => import('./simulators/QuantumExperimentsLab'))
const OpticalBenchLab = lazy(() => import('./simulators/OpticalBenchLab'))
const FieldModesLab = lazy(() => import('./simulators/FieldModesLab'))
const CoherenceLab = lazy(() => import('./simulators/CoherenceLab'))
const LightMatterLab = lazy(() => import('./simulators/LightMatterLab'))
const MasterEquationLab = lazy(() => import('./simulators/MasterEquationLab'))
const LearningBasicsLab = lazy(() => import('./simulators/LearningBasicsLab'))
const NeuralNetLab = lazy(() => import('./simulators/NeuralNetLab'))
const QuantumKernelLab = lazy(() => import('./simulators/QuantumKernelLab'))
const QnnLab = lazy(() => import('./simulators/QnnLab'))
const RsaLab = lazy(() => import('./simulators/RsaLab'))
const LatticeLab = lazy(() => import('./simulators/LatticeLab'))
const CodeHashLab = lazy(() => import('./simulators/CodeHashLab'))
const IsogenyMultivariateLab = lazy(() => import('./simulators/IsogenyMultivariateLab'))
const PqcDeploymentLab = lazy(() => import('./simulators/PqcDeploymentLab'))
const SimplexLab = lazy(() => import('./simulators/SimplexLab'))
const BranchBoundLab = lazy(() => import('./simulators/BranchBoundLab'))
const DescentLab = lazy(() => import('./simulators/DescentLab'))
const OptimisationCaseLab = lazy(() => import('./simulators/OptimisationCaseLab'))
const CrystalLab = lazy(() => import('./simulators/CrystalLab'))
const PhononLab = lazy(() => import('./simulators/PhononLab'))
const BandLab = lazy(() => import('./simulators/BandLab'))
const LinkBudgetLab = lazy(() => import('./simulators/LinkBudgetLab'))
const TransmitterLab = lazy(() => import('./simulators/TransmitterLab'))
const ReceiverLab = lazy(() => import('./simulators/ReceiverLab'))
const FibreLab = lazy(() => import('./simulators/FibreLab'))
const BandStructureLab = lazy(() => import('./simulators/BandStructureLab'))
const MagnetotransportLab = lazy(() => import('./simulators/MagnetotransportLab'))
const JosephsonLab = lazy(() => import('./simulators/JosephsonLab'))
const GrapheneLab = lazy(() => import('./simulators/GrapheneLab'))
const BerryPhaseLab = lazy(() => import('./simulators/BerryPhaseLab'))
const GrowthLab = lazy(() => import('./simulators/GrowthLab'))
const TuringMachineLab = lazy(() => import('./simulators/TuringMachineLab'))
const NisqBudgetLab = lazy(() => import('./simulators/NisqBudgetLab'))
const PolarisationQubitLab = lazy(() => import('./simulators/PolarisationQubitLab'))
const QkdProtocolsLab = lazy(() => import('./simulators/QkdProtocolsLab'))
const QuantumMemoryLab = lazy(() => import('./simulators/QuantumMemoryLab'))
const QuantumLinkLab = lazy(() => import('./simulators/QuantumLinkLab'))
const RfBenchLab = lazy(() => import('./simulators/RfBenchLab'))
const PhotonBenchLab = lazy(() => import('./simulators/PhotonBenchLab'))
const QueryLab = lazy(() => import('./simulators/QueryLab'))
const LowerBoundLab = lazy(() => import('./simulators/LowerBoundLab'))
const ComplexityLab = lazy(() => import('./simulators/ComplexityLab'))
const LinearSystemLab = lazy(() => import('./simulators/LinearSystemLab'))
const DequantizationLab = lazy(() => import('./simulators/DequantizationLab'))
const ClusterStateLab = lazy(() => import('./simulators/ClusterStateLab'))
const AdiabaticLab = lazy(() => import('./simulators/AdiabaticLab'))
const PhotonicLab = lazy(() => import('./simulators/PhotonicLab'))
const BosonicCodeLab = lazy(() => import('./simulators/BosonicCodeLab'))

const RESEARCH_SIMULATORS = {
  quantum_machine_learning: QMLSimulator,
  topological_quantum_computing: TopologicalSimulator,
  quantum_chemistry: QuantumChemistrySimulator,
  fault_tolerant_quantum_computing: FaultTolerantSimulator,
  quantum_networking: QuantumNetworkSimulator,
  variational_quantum_algorithms: VQASimulator,
}

const TOPIC_LABS = {
  density_matrices: {
    Component: DensityMatrixLab,
    includeStandard: false,
  },
  quantum_channels: {
    Component: ChannelLab,
    includeStandard: false,
  },
  distance_measures: {
    Component: DistinguishLab,
    includeStandard: false,
  },
  quantum_entropy: {
    Component: EntropyLab,
    includeStandard: false,
  },
  bell_inequalities: {
    Component: BellTestLab,
    includeStandard: false,
  },
  quantum_key_distribution: {
    Component: QkdLab,
    includeStandard: false,
  },
  entanglement_based_qkd: {
    Component: E91Lab,
    includeStandard: false,
  },
  qkd_in_practice: {
    Component: KeyPipelineLab,
    includeStandard: false,
  },
  quantum_repeaters: {
    Component: RepeaterLab,
    includeStandard: false,
  },
  post_quantum_cryptography: {
    Component: PqcLab,
    includeStandard: false,
  },
  gate_decomposition: {
    Component: DecompositionLab,
    includeStandard: false,
  },
  transpilation_and_routing: {
    Component: RoutingLab,
    includeStandard: false,
  },
  running_on_hardware: {
    Component: RealRunLab,
    includeStandard: false,
  },
  pulse_level_control: {
    Component: PulseLab,
    includeStandard: false,
  },
  benchmarking: {
    Component: BenchmarkLab,
    includeStandard: false,
  },
  ramsey_interferometry: {
    Component: RamseyLab,
    includeStandard: false,
  },
  quantum_limits: {
    Component: LimitsLab,
    includeStandard: false,
  },
  entangled_probes: {
    Component: EntangledProbeLab,
    includeStandard: false,
  },
  sensors_in_the_field: {
    Component: FieldSensorLab,
    includeStandard: false,
  },
  complex_numbers: {
    Component: ComplexLab,
    includeStandard: false,
  },
  vectors_and_kets: {
    Component: KetLab,
    includeStandard: false,
  },
  matrices_and_operators: {
    Component: MatrixLab,
    includeStandard: false,
  },
  tensor_products: {
    Component: TensorLab,
    includeStandard: false,
  },
  probability_for_quantum: {
    Component: ProbabilityLab,
    includeStandard: false,
  },
  differential_equations: {
    Component: OscillatorLab,
    includeStandard: false,
  },
  wave_equation: {
    Component: WaveLab,
    includeStandard: false,
  },
  statistics_and_noise: {
    Component: NoiseLab,
    includeStandard: false,
  },
  postulates_and_dirac: {
    Component: PostulatesLab,
    includeStandard: false,
  },
  one_dimensional_potentials: {
    Component: PotentialWellLab,
    includeStandard: false,
  },
  quantum_harmonic_oscillator: {
    Component: QuantumOscillatorLab,
    includeStandard: false,
  },
  approximation_methods: {
    Component: PerturbationLab,
    includeStandard: false,
  },
  angular_momentum_and_spin: {
    Component: SpinLab,
    includeStandard: false,
  },
  identical_particles: {
    Component: IdenticalParticlesLab,
    includeStandard: false,
  },
  open_quantum_systems: {
    Component: LindbladLab,
    includeStandard: false,
  },
  shannon_entropy: {
    Component: EntropySourceLab,
    includeStandard: false,
  },
  channel_coding: {
    Component: ChannelCodingLab,
    includeStandard: false,
  },
  entanglement_measures: {
    Component: EntanglementMeasureLab,
    includeStandard: false,
  },
  quantum_channel_capacity: {
    Component: CapacityLab,
    includeStandard: false,
  },
  // QTM 05: every Programming lesson runs its exercises in the shared code lab.
  python_and_algorithms: {
    Component: CodeExerciseLab,
    includeStandard: false,
  },
  qasm_and_qiskit: {
    Component: CodeExerciseLab,
    includeStandard: false,
  },
  qutip_simulations: {
    Component: CodeExerciseLab,
    includeStandard: false,
  },
  cirq_and_pennylane: {
    Component: CodeExerciseLab,
    includeStandard: false,
  },
  classical_sensing_and_noise: {
    Component: PhotodetectorNoiseLab,
    includeStandard: false,
  },
  quantum_measurement_theory: {
    Component: MeasurementTheoryLab,
    includeStandard: false,
  },
  states_of_light: {
    Component: LightStatesLab,
    includeStandard: false,
  },
  phase_space_and_tomography: {
    Component: WignerLab,
    includeStandard: false,
  },
  quantum_photodetection: {
    Component: PhotodetectionLab,
    includeStandard: false,
  },
  electronics_for_quantum: {
    Component: ElectronicsBenchLab,
    includeStandard: false,
  },
  experiments_showing_quantum: {
    Component: QuantumExperimentsLab,
    includeStandard: false,
  },
  optical_bench: {
    Component: OpticalBenchLab,
    includeStandard: false,
  },
  field_quantisation: {
    Component: FieldModesLab,
    includeStandard: false,
  },
  optical_coherence: {
    Component: CoherenceLab,
    includeStandard: false,
  },
  light_matter_interaction: {
    Component: LightMatterLab,
    includeStandard: false,
  },
  master_equation: {
    Component: MasterEquationLab,
    includeStandard: false,
  },
  classical_ml_basics: {
    Component: LearningBasicsLab,
    includeStandard: false,
  },
  neural_networks: {
    Component: NeuralNetLab,
    includeStandard: false,
  },
  quantum_kernels_and_qsvm: {
    Component: QuantumKernelLab,
    includeStandard: false,
  },
  quantum_neural_networks: {
    Component: QnnLab,
    includeStandard: false,
  },
  rsa_and_the_quantum_threat: {
    Component: RsaLab,
    includeStandard: false,
  },
  lattice_cryptography: {
    Component: LatticeLab,
    includeStandard: false,
  },
  code_and_hash_cryptography: {
    Component: CodeHashLab,
    includeStandard: false,
  },
  isogeny_and_multivariate: {
    Component: IsogenyMultivariateLab,
    includeStandard: false,
  },
  nist_standards_and_attacks: {
    Component: PqcDeploymentLab,
    includeStandard: false,
  },
  linear_programming: {
    Component: SimplexLab,
    includeStandard: false,
  },
  integer_programming: {
    Component: BranchBoundLab,
    includeStandard: false,
  },
  nonlinear_optimisation: {
    Component: DescentLab,
    includeStandard: false,
  },
  optimisation_applications: {
    Component: OptimisationCaseLab,
    includeStandard: false,
  },
  crystal_structure: {
    Component: CrystalLab,
    includeStandard: false,
  },
  phonons: {
    Component: PhononLab,
    includeStandard: false,
  },
  electrons_in_solids: {
    Component: BandLab,
    includeStandard: false,
  },
  optical_links: {
    Component: LinkBudgetLab,
    includeStandard: false,
  },
  transmitters_and_modulation: {
    Component: TransmitterLab,
    includeStandard: false,
  },
  receivers_and_noise: {
    Component: ReceiverLab,
    includeStandard: false,
  },
  fibres_and_multiplexing: {
    Component: FibreLab,
    includeStandard: false,
  },
  band_theory: {
    Component: BandStructureLab,
    includeStandard: false,
  },
  correlated_systems_and_magnetism: {
    Component: MagnetotransportLab,
    includeStandard: false,
  },
  superconductivity: {
    Component: JosephsonLab,
    includeStandard: false,
  },
  two_dimensional_materials: {
    Component: GrapheneLab,
    includeStandard: false,
  },
  topological_matter: {
    Component: BerryPhaseLab,
    includeStandard: false,
  },
  material_growth: {
    Component: GrowthLab,
    includeStandard: false,
  },
  turing_machines_and_reversibility: {
    Component: TuringMachineLab,
    includeStandard: false,
  },
  nisq_and_roadmap: {
    Component: NisqBudgetLab,
    includeStandard: false,
  },
  polarisation_optics_and_detectors: {
    Component: PolarisationQubitLab,
    includeStandard: false,
  },
  more_qkd_protocols: {
    Component: QkdProtocolsLab,
    includeStandard: false,
  },
  quantum_memories: {
    Component: QuantumMemoryLab,
    includeStandard: false,
  },
  quantum_links: {
    Component: QuantumLinkLab,
    includeStandard: false,
  },
  rf_and_noise_lab: {
    Component: RfBenchLab,
    includeStandard: false,
  },
  photon_experiments_lab: {
    Component: PhotonBenchLab,
    includeStandard: false,
  },
  query_complexity: {
    Component: QueryLab,
    includeStandard: false,
  },
  optimality_of_grover: {
    Component: LowerBoundLab,
    includeStandard: false,
  },
  complexity_classes: {
    Component: ComplexityLab,
    includeStandard: false,
  },
  hhl_algorithm: {
    Component: LinearSystemLab,
    includeStandard: false,
  },
  dequantization: {
    Component: DequantizationLab,
    includeStandard: false,
  },
  measurement_based_computing: {
    Component: ClusterStateLab,
    includeStandard: false,
  },
  adiabatic_computing: {
    Component: AdiabaticLab,
    includeStandard: false,
  },
  photonic_computing: {
    Component: PhotonicLab,
    includeStandard: false,
  },
  bosonic_codes: {
    Component: BosonicCodeLab,
    includeStandard: false,
  },
  grovers_algorithm: {
    Component: GroverExplorer,
    // The explorer now draws the iteration circuit itself, so the extra
    // StandardCircuitSimulation underneath was a second, fixed copy of the same
    // twelve gates that could not be varied.
    includeStandard: false,
  },
  qaoa: {
    Component: QAOAExplorer,
    includeStandard: false,
  },
  noise_model: {
    Component: NoiseModelExplorer,
    includeStandard: false,
  },
  superposition: {
    Component: SuperpositionExplorer,
    includeStandard: false,
  },
  measurement: {
    Component: MeasurementExplorer,
    includeStandard: false,
  },
  entanglement: {
    Component: EntanglementExplorer,
    includeStandard: false,
  },
  // These three used to fall through to StandardCircuitSimulation, which shows
  // one fixed circuit and a Run button. Each protocol has exactly one thing a
  // reader needs to vary — Alice's message, the oracle, the state being sent —
  // and none of them could be varied.
  superdense_coding: {
    Component: SuperdenseCodingLab,
    includeStandard: false,
  },
  quantum_teleportation: {
    Component: TeleportationLab,
    includeStandard: false,
  },
  deutsch_jozsa: {
    Component: DeutschJozsaLab,
    includeStandard: false,
  },
  qft: {
    Component: QftLab,
    includeStandard: false,
  },
  phase_estimation: {
    Component: PhaseEstimationLab,
    includeStandard: false,
  },
  quantum_error_correction: {
    Component: QecLab,
    includeStandard: false,
  },
  vqe: {
    Component: VqeLab,
    includeStandard: false,
  },
  hamiltonian_simulation: {
    Component: HamiltonianLab,
    includeStandard: false,
  },
  quantum_walks: {
    Component: QuantumWalkLab,
    includeStandard: false,
  },
  shors_algorithm: {
    Component: ShorLab,
    includeStandard: false,
  },
  surface_code: {
    Component: SurfaceCodeLab,
    includeStandard: false,
  },
  qubit_modalities: {
    Component: TransmonDesignLab,
    includeStandard: false,
  },
  superconducting_chip: {
    Component: ChipWeatherMap,
    includeStandard: false,
  },
  trapped_ions_and_atoms: {
    Component: IonTrapLab,
    includeStandard: false,
  },
  diamond_and_spin_qubits: {
    Component: NvSensorLab,
    includeStandard: false,
  },
  cryogenics_and_control: {
    Component: CryoSystemLab,
    includeStandard: false,
  },
}

function SimulationFallback() {
  return (
    <div className="soft-panel lesson-sim-loading" role="status" aria-busy="true">
      <span className="sr-only">Loading the lab.</span>
      <div className="skeleton-line skeleton-text" aria-hidden="true" />
      <div className="skeleton-line skeleton-text" aria-hidden="true" />
      <div className="skeleton-line skeleton-text-mid" aria-hidden="true" />
    </div>
  )
}

/**
 * A lab chunk that fails to download (a deploy replaced it, the network
 * dropped) throws from React.lazy. Without a boundary that takes the whole
 * lesson page down with it; with one, only the lab says it failed, and the
 * reading and the knowledge check stay usable.
 *
 * Retry remounts the lab (a new key on its subtree) instead of reloading the
 * page, which would throw away the reader's place, an open quiz and the
 * tutor thread. That recovers a render error. A chunk that failed to download
 * stays failed inside React.lazy, so a second failure offers the reload.
 */
class LabBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false, tries: 0 }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.warn('[SimulationSection] lab failed:', error)
  }

  render() {
    const { failed, tries } = this.state
    if (failed) {
      const again = tries === 0
      return (
        <StatusMessage
          kind="error"
          title="The lab did not load. "
          onRetry={again
            ? () => this.setState({ failed: false, tries: tries + 1 })
            : () => window.location.reload()}
        >
          {again
            ? 'Try again to reload just the lab. The reading and the knowledge check still work.'
            : 'It failed again. Reload the page to fetch it fresh. The reading and the knowledge check still work.'}
        </StatusMessage>
      )
    }
    return <Fragment key={tries}>{this.props.children}</Fragment>
  }
}

export default function SimulationSection({ topic, simulation, theory, lesson }) {
  if (!simulation) return null

  return (
    <LabBoundary key={topic}>
      <Suspense fallback={<SimulationFallback />}>
        {renderSimulator({ topic, simulation, theory, lesson })}
      </Suspense>
    </LabBoundary>
  )
}

function renderSimulator({ topic, simulation, theory, lesson }) {
  if (simulation.type === 'multi_qubit_interactive') {
    return <MultiQubitSimulator simulation={simulation} lesson={lesson} />
  }

  if (simulation.type === 'quantum_learning_lab') {
    return <QubitLab key={topic} simulation={simulation} lesson={lesson} />
  }

  const ResearchComponent = RESEARCH_SIMULATORS[topic]
  if (ResearchComponent) {
    return <ResearchComponent simulation={simulation} lesson={lesson} />
  }

  if (simulation.type === 'state_visualization') {
    return <StateVisualizationLab key={topic} simulation={simulation} />
  }

  const topicLab = TOPIC_LABS[topic]
  if (!topicLab) {
    return <StandardCircuitSimulation key={topic} simulation={simulation} theory={theory} lesson={lesson} />
  }

  const TopicComponent = topicLab.Component

  // Topic labs used to be mounted with no props at all, so a lesson's
  // `guided_experiments` could only ever reach QubitLab. Passing `lesson`
  // through lets any lab render its own mission list.
  if (topicLab.includeStandard === false) {
    return <TopicComponent lesson={lesson} simulation={simulation} />
  }

  return (
    <div className="lesson-sim-stack">
      <TopicComponent lesson={lesson} simulation={simulation} />
      <StandardCircuitSimulation key={`${topic}-standard`} simulation={simulation} theory={theory} lesson={lesson} />
    </div>
  )
}
