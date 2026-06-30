import { lazy, Suspense } from 'react'

// Simulators are code-split so visiting a single lesson only downloads the lab
// that lesson actually uses, instead of pulling every simulator (Shor, QML,
// surface codes, etc.) into the Lesson chunk. Each entry below becomes its own
// async chunk that loads on demand when its lesson is opened.
const MultiQubitSimulator = lazy(() => import('./MultiQubitSimulator'))
const StandardCircuitSimulation = lazy(() => import('./StandardCircuitSimulation'))
const StateVisualizationLab = lazy(() => import('./StateVisualizationLab'))
const GroverExplorer = lazy(() => import('./topic_simulators/GroverExplorer'))
const NoiseModelExplorer = lazy(() => import('./topic_simulators/NoiseModelExplorer'))
const QAOAExplorer = lazy(() => import('./topic_simulators/QAOAExplorer'))
const SuperpositionExplorer = lazy(() => import('./topic_simulators/SuperpositionExplorer'))
const MeasurementExplorer = lazy(() => import('./topic_simulators/MeasurementExplorer'))
const EntanglementExplorer = lazy(() => import('./topic_simulators/EntanglementExplorer'))
const QubitLab = lazy(() => import('./topic_simulators/QubitLab'))
const QftLab = lazy(() => import('./topic_simulators/QftLab'))
const PhaseEstimationLab = lazy(() => import('./topic_simulators/PhaseEstimationLab'))
const QecLab = lazy(() => import('./topic_simulators/QecLab'))
const VqeLab = lazy(() => import('./topic_simulators/VqeLab'))
const HamiltonianLab = lazy(() => import('./topic_simulators/HamiltonianLab'))
const QuantumWalkLab = lazy(() => import('./topic_simulators/QuantumWalkLab'))
const ShorLab = lazy(() => import('./topic_simulators/ShorLab'))
const SurfaceCodeLab = lazy(() => import('./topic_simulators/SurfaceCodeLab'))

const QMLSimulator = lazy(() => import('./research_simulators/QMLSimulator'))
const TopologicalSimulator = lazy(() => import('./research_simulators/TopologicalSimulator'))
const QuantumChemistrySimulator = lazy(() => import('./research_simulators/QuantumChemistrySimulator'))
const FaultTolerantSimulator = lazy(() => import('./research_simulators/FaultTolerantSimulator'))
const QuantumNetworkSimulator = lazy(() => import('./research_simulators/QuantumNetworkSimulator'))
const VQASimulator = lazy(() => import('./research_simulators/VQASimulator'))

const RESEARCH_SIMULATORS = {
  quantum_machine_learning: QMLSimulator,
  topological_quantum_computing: TopologicalSimulator,
  quantum_chemistry: QuantumChemistrySimulator,
  fault_tolerant_quantum_computing: FaultTolerantSimulator,
  quantum_networking: QuantumNetworkSimulator,
  variational_quantum_algorithms: VQASimulator,
}

const TOPIC_LABS = {
  grovers_algorithm: {
    Component: GroverExplorer,
    includeStandard: true,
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
}

function SimulationFallback() {
  return (
    <div className="soft-panel" aria-busy="true" aria-label="Loading simulator">
      <div className="skeleton-line skeleton-text" />
      <div className="skeleton-line skeleton-text" />
      <div className="skeleton-line skeleton-text-mid" />
    </div>
  )
}

export default function SimulationSection({ topic, simulation, theory, lesson }) {
  if (!simulation) return null

  return (
    <Suspense fallback={<SimulationFallback />}>
      {renderSimulator({ topic, simulation, theory, lesson })}
    </Suspense>
  )
}

function renderSimulator({ topic, simulation, theory, lesson }) {
  if (simulation.type === 'multi_qubit_interactive') {
    return <MultiQubitSimulator simulation={simulation} />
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
    return <StandardCircuitSimulation key={topic} simulation={simulation} theory={theory} />
  }

  const TopicComponent = topicLab.Component

  if (topicLab.includeStandard === false) {
    return <TopicComponent />
  }

  return (
    <div className="space-y-6">
      <TopicComponent />
      <StandardCircuitSimulation key={`${topic}-standard`} simulation={simulation} theory={theory} />
    </div>
  )
}
