// What the signed-in reader may open (migration 0017, backend
// app/services/entitlements.py). The server is the one that refuses: a lesson
// past the free two answers 402, a locked project refuses to save, and the 3D
// labs are served by the API only with a pass. This module is what the UI
// draws padlocks and unlock cards from.
//
// Swallows nothing, the savedCode.js policy: an entitlement read that failed
// must not pass for "everything is locked" (or "everything is open").
import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { authHeaders } from './auth.js'
import { COURSES, LEGACY_COURSES } from './courses.js'
import { setNoteAllowance } from './notebook/noteAllowance.js'
import { notifyCreditsChanged } from './credits.js'

// Mirrors FREE_LESSONS and FREE_PROJECTS in app/services/entitlements.py;
// entitlements.test.js reads the Python and holds them equal.
export const FREE_LESSONS = [
  'qubits_states', 'single_gates',
  // The Mathematical Toolkit (Course 0) is free, as on the server.
  'complex_numbers',
  'vectors_and_kets',
  'matrices_and_operators',
  'tensor_products',
  'probability_for_quantum',
  'differential_equations',
  'wave_equation',
  'statistics_and_noise',
]
export const FREE_PROJECTS = [
  'quantum-random-number-generator',
  'bell-state-entanglement-chsh',
  'qaoa-maxcut-network-partitioning',
  'vqe-ground-state-chemistry',
  'surface-code-logical-qubit',
  'error-mitigation-zne-pec',
  'fault-tolerant-surface-code-lattice-surgery',
]

// What each kind is called on an unlock card.
export const KIND_NAMES = {
  course: 'course',
  project: 'project',
  lab: '3D lab',
  'note-slot': 'notebook note',
}

export function courseOfLesson(lessonId) {
  return COURSES.find((c) => c.lessons.includes(lessonId)) ?? null
}

let cached = null
let cachedFor = null
const listeners = new Set()

export async function getEntitlements({ fresh = false } = {}) {
  if (!cached || fresh) {
    const request = axios.get('/api/entitlements', { headers: await authHeaders() }).then((r) => r.data)
    cached = request
    request.then(
      (data) => {
        setNoteAllowance(data?.notes?.allowance)
        listeners.forEach((fn) => fn(data))
      },
      () => { if (cached === request) cached = null },
    )
  }
  return cached
}

export function forgetEntitlements() {
  cached = null
}

export async function unlockContent(kind, item = '') {
  const res = await axios.post('/api/entitlements/unlock', { kind, item }, { headers: await authHeaders() })
  await getEntitlements({ fresh: true })
  notifyCreditsChanged()
  return res.data
}

/**
 * The reader's entitlements, or null while loading. `error` is set when the
 * read failed; the caller decides what to draw, since the server still gates.
 */
export function useEntitlements(user) {
  const [ent, setEnt] = useState(null)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => { setError(null); setAttempt((n) => n + 1) }, [])

  useEffect(() => {
    if (!user) return undefined
    let alive = true
    const onChange = (data) => { if (alive) { setEnt(data); setError(null) } }
    listeners.add(onChange)
    // A cache filled for another account (sign out, sign in as someone else
    // in the same tab) is not this reader's; a retry is always fresh.
    const fresh = cachedFor !== user.id || attempt > 0
    cachedFor = user.id
    getEntitlements({ fresh })
      .then((data) => { if (alive) { setEnt(data); setError(null) } })
      .catch((err) => { if (alive) setError(err) })
    return () => { alive = false; listeners.delete(onChange) }
  }, [user?.id, attempt]) // eslint-disable-line react-hooks/exhaustive-deps

  // Signed out there is no plan, whatever an earlier account loaded.
  return user ? { ent, error, retry } : { ent: null, error: null, retry }
}

/** Whether `ent` (from /api/entitlements) opens a lesson. Null while unknown. */
export function opensLesson(ent, lessonId) {
  if (FREE_LESSONS.includes(lessonId)) return true
  if (!ent) return null
  if (ent.all_access) return true
  const bought = ent.unlocks?.course ?? []
  const course = courseOfLesson(lessonId)
  if (course && bought.includes(course.key)) return true
  // A course bought before the AICTE reorganisation opens what it held then.
  return bought.some((key) => LEGACY_COURSES[key]?.includes(lessonId))
}

export function opensProject(ent, slug) {
  if (FREE_PROJECTS.includes(slug)) return true
  if (!ent) return null
  return Boolean(ent.all_access || ent.unlocks?.project?.includes(slug))
}

export function opensLab(ent, key) {
  if (!ent) return null
  return Boolean(ent.all_access || ent.unlocks?.lab?.includes(key))
}

/** The 402 body a gated route sends ({code: 'locked', kind, item}), or null. */
export function lockOf(err) {
  const detail = err?.response?.status === 402 ? err.response.data?.detail : null
  return detail && typeof detail === 'object' && detail.code === 'locked' ? detail : null
}
