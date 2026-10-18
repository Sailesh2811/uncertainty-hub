/**
 * Lesson progress — uses Supabase via backend API when signed in,
 * falls back to localStorage when not.
 *
 * A lesson is completed one of two ways, and the server decides which applies:
 *
 *   * tracks 1-3 — score at least 70% on the knowledge check. There is no
 *     "mark complete" call for these; `submitQuizDB` sends the chosen options and
 *     the API grades them and answers with whether it passed.
 *   * research   — read to the end of the lesson, via `markLessonExplored`.
 *     The API refuses that call for any lesson that has a quiz.
 *
 * Opening a lesson no longer completes it. It used to, which meant the
 * dashboard was really counting lessons opened once and calling them learned.
 *
 * These functions take no user argument: the backend identifies the user from
 * the bearer token in `authHeaders()` and keys rows by auth uid. Passing an
 * email here would be decorative at best and misleading at worst, since it is
 * no longer what the rows are keyed on.
 */

import axios from 'axios'
import { authHeaders } from './auth.js'

const STORAGE_KEY = 'qlearn-progress'

/** Matches PASS_MARK in backend/app/routes/progress.py. */
export const PASS_MARK = 0.7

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

/**
 * Record a completed lesson locally (signed-out users).
 *
 * `source` mirrors the column of the same name in lesson_progress, so a local
 * record and a synced one describe the completion the same way.
 */
export function markCompletedLocal(lessonId, source = 'quiz') {
  if (!lessonId) return
  const data = loadLocal()
  if (!data[lessonId]) {
    data[lessonId] = { completedAt: Date.now(), source }
    saveLocal(data)
  }
}

/** Completed lesson IDs from localStorage. */
export function getCompletedLessons() {
  return new Set(Object.keys(loadLocal()))
}

/** Local completions with their timestamps, for the dashboard calendar. */
export function getLocalCompletions() {
  return Object.entries(loadLocal()).map(([lessonId, entry]) => ({
    lesson_id: lessonId,
    completed_at: new Date(entry?.completedAt || Date.now()).toISOString(),
    source: entry?.source || 'quiz',
  }))
}

// ── Database API (when signed in) ──

/**
 * Complete a research lesson the user has read to the end of.
 *
 * Resolves to true when the completion was recorded. A 409 means the lesson
 * has a knowledge check and this was the wrong route — a bug in the caller,
 * not something to retry, so it is warned about like any other failure.
 */
export async function markLessonExplored(lessonId) {
  try {
    const res = await axios.post('/api/progress/explored', {
      lesson_id: lessonId,
    }, { headers: await authHeaders() })
    return Boolean(res.data?.completed)
  } catch (err) {
    // markCompletedLocal() has already recorded this on the device, so the
    // lesson still shows as complete here — it just will not follow the user
    // to another one.
    warn('lesson completion sync', err)
    return false
  }
}

/** Get progress from database. Rows carry lesson_id, completed_at and source. */
export async function getProgressDB() {
  try {
    const res = await axios.get('/api/progress', { headers: await authHeaders() })
    return new Set(res.data.lessons.map(l => l.lesson_id))
  } catch (err) {
    warn('progress fetch', err)
    return getCompletedLessons()
  }
}

/** Completed lessons with their timestamps, for the dashboard calendar. */
export async function getCompletionsDB() {
  try {
    const res = await axios.get('/api/progress', { headers: await authHeaders() })
    return res.data.lessons || []
  } catch (err) {
    warn('completion fetch', err)
    return getLocalCompletions()
  }
}

/**
 * Submit a knowledge-check attempt for the server to grade.
 *
 * `answers` is the option text chosen for each question, by index (null for
 * one left blank). The lesson payload carries no answers (0018), so the
 * server is the only thing that can grade: it resolves to
 * { graded: true, passed, completed, score, total, results } with each
 * result's `correct`, `answer` and `explanation`. When the request fails
 * there is nothing to relay and nothing to grade with, so it resolves to
 * { graded: false, offline: true, passed: false, completed: false, error }
 * and the caller offers to send the same answers again.
 */
export async function submitQuizDB(lessonId, answers) {
  try {
    const res = await axios.post('/api/quiz/submit', {
      lesson_id: lessonId,
      answers,
    }, { headers: await authHeaders() })
    const data = res.data || {}
    return {
      graded: true,
      offline: false,
      passed: Boolean(data.passed),
      completed: Boolean(data.completed),
      score: data.score,
      total: data.total,
      results: data.results || [],
    }
  } catch (err) {
    warn('quiz submit', err)
    return {
      graded: false,
      offline: true,
      passed: false,
      completed: false,
      error: err?.response?.data?.detail || null,
    }
  }
}

/**
 * Get quiz scores from database.
 *
 * Resolves to the list (possibly empty) when the API answered, and to null
 * when it did not. The two used to be the same [], so the dashboard could not
 * tell "no quizzes taken" from "could not ask"; null is what lets it say
 * "could not load" instead of hiding the section as if it were empty. Still
 * never rejects, and still warns, the rest of this module's policy.
 */
export async function getQuizScoresDB() {
  try {
    const res = await axios.get('/api/quiz', { headers: await authHeaders() })
    return res.data?.scores || []
  } catch (err) {
    warn('quiz score fetch', err)
    return null
  }
}
