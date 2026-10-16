/**
 * Signed-out content access, from before the paid tier.
 *
 * **Superseded (2026-10, migration 0017).** Every route past the overview and
 * pricing now sits behind RequireAuth, and what a signed-in account may open
 * is lib/entitlements.js (padlocks) and app/services/entitlements.py (the
 * refusal). This module keeps the signed-out table and canAccessCompiler for
 * the tool rail; nothing gates a lesson on it any more.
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
