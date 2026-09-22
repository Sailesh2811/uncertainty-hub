/**
 * Content access control.
 *
 * **Every lesson is currently free.** `ALL_LESSONS_FREE` is the switch, and it
 * is a flag over the table rather than an edit to it: the per-track counts are
 * still here and still tested, so restoring the free tier is one line on this
 * side and one line in `app/services/access.py`. Both sides have to move
 * together, since the server is the one that enforces it.
 *
 * The server is the authority (`app/services/access.py` refuses a gated lesson
 * at the route). This table is the mirror the UI draws padlocks from, and it is
 * built synchronously from the roster so the first paint is already correct:
 * a set that starts empty and fills in after a fetch renders every lesson as
 * locked for the moment before it lands, and forever if the fetch fails.
 */

import { TRACKS } from './lessons.js'

// While this is true every lesson opens without an account, and FREE_LESSONS
// is not consulted. Mirrors ALL_LESSONS_FREE in app/services/access.py.
export const ALL_LESSONS_FREE = true

// Number of free lessons per track (counted from the top of the track, in
// curriculum order). Mirrored from backend/app/services/access.py, and only
// consulted when ALL_LESSONS_FREE is false.
const FREE_LESSONS = {
  beginner: 3,      // qubits_states, single_gates, superposition
  intermediate: 2,  // multi_qubit_system, superdense_coding
  hardware: 1,      // qubit_modalities
  advance: 2,       // shors_algorithm, hamiltonian_simulation
  research: 2,      // variational_quantum_algorithms, quantum_machine_learning
}

function localFreeLessonIds() {
  const ids = new Set()
  for (const track of TRACKS) {
    const count = getFreeCount(track.key)
    track.lessons.slice(0, count).forEach(lesson => ids.add(lesson.id))
  }
  return ids
}

let freeLessonIds = localFreeLessonIds()

/**
 * Refresh the free list from the backend, which is the side that enforces it.
 *
 * Called once on app startup. A failure keeps the local table rather than
 * clearing it: the server still gates the content, so the worst case of a
 * stale mirror is a padlock drawn on the wrong card, while an empty mirror
 * locks the whole free tier out of the signup funnel.
 */
export async function initAccess() {
  try {
    const response = await fetch('/api/lessons/access')
    if (!response.ok) throw new Error(`Access config failed: ${response.status}`)

    const { free_lessons } = await response.json()
    if (Array.isArray(free_lessons) && free_lessons.length > 0) {
      freeLessonIds = new Set(free_lessons)
    }
  } catch (err) {
    console.warn('[access] Falling back to the built-in free list:', err)
  }
}

/** Check if a lesson is free (accessible without sign-in) */
export function isLessonFree(lessonId) {
  return freeLessonIds.has(lessonId)
}

/** Check if a lesson is accessible for the current user */
// Dev only: `VITE_UNLOCK_ALL=true` in frontend/.env opens every lesson to a
// signed-out browser, for reviewing content when sign-in is unavailable
// locally. `import.meta.env.DEV` is false in a production build, so the flag
// cannot leak past `npm run dev` even if someone sets it on the host.
const UNLOCK_ALL = import.meta.env.DEV && import.meta.env.MODE !== 'test' && import.meta.env.VITE_UNLOCK_ALL === 'true'

export function canAccessLesson(lessonId, user) {
  if (user || UNLOCK_ALL) return true   // signed in (or dev unlock) = full access
  return isLessonFree(lessonId)         // not signed in = free lessons only
}

/** Check if compiler is accessible */
export function canAccessCompiler(user) {
  return Boolean(user)
}

/** Get the free count for a track */
export function getFreeCount(trackKey) {
  const track = TRACKS.find(t => t.key === trackKey)
  if (!track) return 0
  return ALL_LESSONS_FREE ? track.lessons.length : (FREE_LESSONS[trackKey] || 0)
}
