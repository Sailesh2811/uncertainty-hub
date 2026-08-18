/**
 * Lesson progress — uses Supabase via backend API when signed in,
 * falls back to localStorage when not.
 *
 * These functions take no user argument: the backend identifies the user from
 * the bearer token in `authHeaders()` and keys rows by auth uid. Passing an
 * email here would be decorative at best and misleading at worst, since it is
 * no longer what the rows are keyed on.
 */

import axios from 'axios'
import { authHeaders } from './auth.js'

const STORAGE_KEY = 'qlearn-progress'

/**
 * Report a sync failure without breaking the page.
 *
 * Every catch below is a deliberate fallback, not an ignored error — but a
 * silent fallback is indistinguishable from working, which is how a broken
 * sync survives to production. Warn on the way past.
 */
function warn(what, err) {
  console.warn(`[progress] ${what} failed:`, err?.message || err)
}

// ── localStorage fallback ──

function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch (err) {
    // Private browsing, a disabled storage setting, or corrupt JSON. Treating
    // it as "no progress recorded" is right; the page must still render.
    warn('reading local progress', err)
    return {}
  }
}

function saveLocal(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch (err) {
    warn('writing local progress', err)
  }
}

/** Mark a lesson as visited (localStorage) */
export function markVisited(lessonId) {
  if (!lessonId) return
  const data = loadLocal()
  if (!data[lessonId]) {
    data[lessonId] = { visitedAt: Date.now() }
    saveLocal(data)
  }
}

/** Get all visited lesson IDs (localStorage) */
export function getVisitedLessons() {
  return new Set(Object.keys(loadLocal()))
}

// ── Database API (when signed in) ──

/** Mark lesson in database */
export async function markLessonDB(lessonId) {
  try {
    await axios.post('/api/progress/mark', {
      lesson_id: lessonId,
    }, { headers: await authHeaders() })
  } catch (err) {
    // markVisited() has already recorded this locally, so the lesson still
    // shows as complete on this device — it just will not follow the user to
    // another one.
    warn('lesson sync', err)
  }
}

/** Get progress from database */
export async function getProgressDB() {
  try {
    const res = await axios.get('/api/progress', { headers: await authHeaders() })
    return new Set(res.data.lessons.map(l => l.lesson_id))
  } catch (err) {
    warn('progress fetch', err)
    return getVisitedLessons()
  }
}

/** Submit quiz score to database */
export async function submitQuizDB(lessonId, score, total) {
  try {
    await axios.post('/api/quiz/submit', {
      lesson_id: lessonId,
      score,
      total,
    }, { headers: await authHeaders() })
  } catch (err) {
    warn('quiz sync', err)
  }
}

/** Get quiz scores from database */
export async function getQuizScoresDB() {
  try {
    const res = await axios.get('/api/quiz', { headers: await authHeaders() })
    return res.data.scores
  } catch (err) {
    // Note this returns the same [] as a user who has genuinely taken no
    // quizzes, so the dashboard cannot tell the two apart. Distinguishing them
    // needs an error state in the UI; the warning is what makes the difference
    // visible in the meantime.
    warn('quiz score fetch', err)
    return []
  }
}
