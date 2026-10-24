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
]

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
]

// The hardware track sits between algorithms and scaling: a reader who can run
// Grover should meet the machine before asking what it costs to run Shor on it.
export const HARDWARE_LESSONS = [
  { id: 'qubit_modalities', label: 'Kinds of Qubits' },
  { id: 'superconducting_chip', label: 'Superconducting Chip' },
  { id: 'trapped_ions_and_atoms', label: 'Ions and Atoms' },
  { id: 'diamond_and_spin_qubits', label: 'Diamond and Spins' },
  { id: 'cryogenics_and_control', label: 'The Room Around the Qubit' },
]

export const ADVANCED_LESSONS = [
  { id: 'shors_algorithm', label: "Shor's Algorithm" },
  { id: 'hamiltonian_simulation', label: 'Hamiltonian Simulation' },
  { id: 'qaoa', label: 'QAOA' },
  { id: 'quantum_walks', label: 'Quantum Walks' },
  { id: 'surface_code', label: 'Surface Codes' },
]

export const RESEARCH_LESSONS = [
  { id: 'variational_quantum_algorithms', label: 'Variational Quantum Algorithms' },
  { id: 'quantum_machine_learning', label: 'Quantum Machine Learning' },
  { id: 'topological_quantum_computing', label: 'Topological Quantum Computing' },
  { id: 'quantum_chemistry', label: 'Quantum Chemistry' },
  { id: 'fault_tolerant_quantum_computing', label: 'Fault Tolerant Quantum Computing' },
  { id: 'quantum_networking', label: 'Quantum Networking' },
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
