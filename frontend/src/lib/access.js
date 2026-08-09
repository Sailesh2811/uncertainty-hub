/**
 * Content access control.
 * Free users get limited lessons per track.
 * Signed-in users get everything.
 */

// Number of free lessons per track (counted from the top)
const FREE_LESSONS = {
  beginner: 3,      // qubits_states, single_gates, superposition
  intermediate: 2,  // multi_qubit_system, superdense_coding
  advance: 2,       // shors_algorithm, hamiltonian_simulation
  research: 2,      // variational_quantum_algorithms, quantum_machine_learning
}

import { TRACKS } from './lessons.js'

// Build a Set of free lesson IDs
const FREE_LESSON_IDS = new Set()
for (const track of TRACKS) {
  const count = FREE_LESSONS[track.key] || 0
  track.lessons.slice(0, count).forEach(l => FREE_LESSON_IDS.add(l.id))
}

/** Check if a lesson is free (accessible without sign-in) */
export function isLessonFree(lessonId) {
  return FREE_LESSON_IDS.has(lessonId)
}

/** Check if a lesson is accessible for the current user */
export function canAccessLesson(lessonId, user) {
  if (user) return true          // signed in = full access
  return isLessonFree(lessonId)  // not signed in = free lessons only
}

/** Check if compiler is accessible */
export function canAccessCompiler(user) {
  return Boolean(user)
}

/** Get the free count for a track */
export function getFreeCount(trackKey) {
  return FREE_LESSONS[trackKey] || 0
}
