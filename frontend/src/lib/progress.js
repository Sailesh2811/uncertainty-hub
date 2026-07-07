/**
 * Lesson progress — uses Supabase via backend API when signed in,
 * falls back to localStorage when not.
 */

import axios from 'axios'
import { supabase } from './auth.js'

const STORAGE_KEY = 'qlearn-progress'

// ── localStorage fallback ──

function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveLocal(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch { /* silent */ }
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
async function authHeaders() {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}
}

export async function markLessonDB(_userEmail, lessonId) {
  try {
    await axios.post('/api/progress/mark', {
      lesson_id: lessonId,
    }, { headers: await authHeaders() })
  } catch { /* silent — localStorage is the fallback */ }
}

/** Get progress from database */
export async function getProgressDB(_userEmail) {
  try {
    const res = await axios.get('/api/progress', { headers: await authHeaders() })
    return new Set(res.data.lessons.map(l => l.lesson_id))
  } catch {
    return getVisitedLessons()
  }
}

/** Submit quiz score to database */
export async function submitQuizDB(_userEmail, lessonId, score, total) {
  try {
    await axios.post('/api/quiz/submit', {
      lesson_id: lessonId,
      score,
      total,
    }, { headers: await authHeaders() })
  } catch (err) { console.warn('[progress] quiz sync failed:', err?.message) }
}

/** Get quiz scores from database */
export async function getQuizScoresDB(_userEmail) {
  try {
    const res = await axios.get('/api/quiz', { headers: await authHeaders() })
    return res.data.scores
  } catch {
    return []
  }
}
