/**
 * Lesson progress — persisted to localStorage.
 * Tracks which lessons the user has visited.
 */

const STORAGE_KEY = 'quantum-codebook-progress'

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function save(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch { /* quota exceeded — silent fail */ }
}

/** Mark a lesson as visited */
export function markVisited(lessonId) {
  if (!lessonId) return
  const data = load()
  if (!data[lessonId]) {
    data[lessonId] = { visitedAt: Date.now() }
    save(data)
  }
}

/** Check if a lesson has been visited */
export function isVisited(lessonId) {
  return Boolean(load()[lessonId])
}

/** Get all visited lesson IDs */
export function getVisitedLessons() {
  return new Set(Object.keys(load()))
}
