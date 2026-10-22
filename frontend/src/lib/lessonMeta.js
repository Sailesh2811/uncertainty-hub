/**
 * Reading time per lesson, in minutes, for the cover and for Learn.
 *
 * One number in one place: chapters used to hand-write their own on the
 * cover, and those had drifted to anything from half to twice the length of
 * the text (the densest beginner chapter claimed 25 minutes). These are
 * derived from each chapter's reader text at 160 words a minute, which is a
 * fair pace for technical prose with notation in it, plus a minute and a half
 * per live figure, rounded to five. The lab and the knowledge check are not
 * counted; the cover says so. lessonMeta.test.js recomputes the figure from
 * the chapter source and fails when a number falls more than a quarter out of
 * step, so a chapter that grows has to update its time here.
 */
export const READING_MINUTES = {
  qubits_states: 50,
  single_gates: 40,
  superposition: 40,
  measurement: 40,
  entanglement: 45,
  multi_qubit_system: 40,
  superdense_coding: 40,
  quantum_teleportation: 40,
  deutsch_jozsa: 45,
  qft: 40,
  phase_estimation: 45,
  grovers_algorithm: 40,
  vqe: 45,
  noise_model: 25,
  quantum_error_correction: 50,
  shors_algorithm: 50,
  hamiltonian_simulation: 40,
  qaoa: 40,
  quantum_walks: 35,
  surface_code: 35,
  variational_quantum_algorithms: 25,
  quantum_machine_learning: 25,
  topological_quantum_computing: 35,
  quantum_chemistry: 25,
  fault_tolerant_quantum_computing: 30,
  quantum_networking: 30,
  qubit_modalities: 20,
  superconducting_chip: 20,
  trapped_ions_and_atoms: 20,
  diamond_and_spin_qubits: 20,
  cryogenics_and_control: 25,
}

/** "about 35 minutes", or null for a lesson with no estimate. */
export function readingTime(lessonId) {
  const m = READING_MINUTES[lessonId]
  return m ? `about ${m} minutes` : null
}
