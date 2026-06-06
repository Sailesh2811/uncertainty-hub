import MultiQubitSimulator from './MultiQubitSimulator'
import StandardCircuitSimulation from './StandardCircuitSimulation'
import StateVisualizationLab from './StateVisualizationLab'
import GroverExplorer from './topic_simulators/GroverExplorer'
import NoiseModelExplorer from './topic_simulators/NoiseModelExplorer'
import QAOAExplorer from './topic_simulators/QAOAExplorer'
import SuperpositionExplorer from './topic_simulators/SuperpositionExplorer'
import MeasurementExplorer from './topic_simulators/MeasurementExplorer'
import QubitLab from './topic_simulators/QubitLab'
import QftLab from './topic_simulators/QftLab'
import PhaseEstimationLab from './topic_simulators/PhaseEstimationLab'
import QecLab from './topic_simulators/QecLab'
import VqeLab from './topic_simulators/VqeLab'
import HamiltonianLab from './topic_simulators/HamiltonianLab'
import QuantumWalkLab from './topic_simulators/QuantumWalkLab'
import ShorLab from './topic_simulators/ShorLab'
import SurfaceCodeLab from './topic_simulators/SurfaceCodeLab'

import QMLSimulator from './research_simulators/QMLSimulator'
import TopologicalSimulator from './research_simulators/TopologicalSimulator'
import QuantumChemistrySimulator from './research_simulators/QuantumChemistrySimulator'
import FaultTolerantSimulator from './research_simulators/FaultTolerantSimulator'
import QuantumNetworkSimulator from './research_simulators/QuantumNetworkSimulator'
import VQASimulator from './research_simulators/VQASimulator'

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

export default function SimulationSection({ topic, simulation, theory, lesson }) {
  if (!simulation) return null

  if (simulation.type === 'multi_qubit_interactive') {
    return <MultiQubitSimulator simulation={simulation} />
  }

  if (simulation.type === 'quantum_learning_lab') {
    return <QubitLab key={topic} simulation={simulation} />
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
