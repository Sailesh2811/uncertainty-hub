import { KetIcon, PlaquetteIcon } from '../components/LevelIcons.jsx'
import {
  GateIcon, MeasureIcon, InterferenceIcon, EntangleIcon, RegisterIcon,
  OracleIcon, AmplitudeIcon, FourierIcon, PhaseIcon, VariationalIcon,
  MoleculeIcon, NoiseIcon, SpinChainIcon, WalkIcon, NeuralIcon,
  BraidIcon, NetworkIcon,
} from '../components/LessonIcons.jsx'

/**
 * lesson id → mark. Every id in lib/lessons.js is covered; anything added
 * later falls back to the ket, which is true of every lesson anyway.
 */
const LESSON_ICONS = {
  // Beginner
  qubits_states: KetIcon,
  single_gates: GateIcon,
  measurement: MeasureIcon,
  superposition: InterferenceIcon,
  entanglement: EntangleIcon,

  // Intermediate
  multi_qubit_system: RegisterIcon,
  superdense_coding: EntangleIcon,
  quantum_teleportation: EntangleIcon,
  deutsch_jozsa: OracleIcon,
  qft: FourierIcon,
  phase_estimation: PhaseIcon,
  grovers_algorithm: AmplitudeIcon,
  vqe: VariationalIcon,
  noise_model: NoiseIcon,
  quantum_error_correction: PlaquetteIcon,

  // Advanced
  shors_algorithm: PhaseIcon,
  hamiltonian_simulation: SpinChainIcon,
  qaoa: VariationalIcon,
  quantum_walks: WalkIcon,
  surface_code: PlaquetteIcon,

  // Research
  variational_quantum_algorithms: VariationalIcon,
  quantum_machine_learning: NeuralIcon,
  topological_quantum_computing: BraidIcon,
  quantum_chemistry: MoleculeIcon,
  fault_tolerant_quantum_computing: PlaquetteIcon,
  quantum_networking: NetworkIcon,
}

export function lessonIcon(id) {
  return LESSON_ICONS[id] || KetIcon
}
