/**
 * The admin portal's client — a thin layer over /api/admin/*, plus the pure
 * helpers the five screens shape their data with.
 *
 * ERROR POLICY: nothing here swallows a failure, for the same reason
 * savedCode.js does not. Every screen in this portal is an operator deciding
 * something on the strength of a number, and a fetch that quietly fell back to
 * zeroes would not look like an outage. It would look like a platform with no
 * users on it. Callers get the rejection and render it.
 *
 * NONE OF THIS IS THE AUTHORIZATION. The role check that matters is
 * `public.is_admin()` in supabase/migrations/0008_admin.sql, which every admin
 * policy consults, and `require_admin` in backend/app/routes/admin.py, which
 * re-reads the profile on every request. The portal hides itself from a
 * non-admin so as not to advertise a door they cannot open; it is not what
 * keeps the door shut.
 */

import axios from 'axios'
import { authHeaders } from './auth.js'
import { friendlyError } from './apiError.js'

// The server's own `detail` sentence is kept; axios's transport text
// ("Network Error", "Request failed with status code 502") is not shown to
// anyone. It is logged instead, because it is still what a developer needs.
function apiMessage(err, fallback) {
  if (!err?.response?.data?.detail && err?.message) console.warn('[admin api]', err.message)
  return friendlyError(err, fallback)
}

async function get(path, params, fallback) {
  try {
    const res = await axios.get(path, { params, headers: await authHeaders() })
    return res.data
  } catch (err) {
    throw new Error(apiMessage(err, fallback))
  }
}

// ── dashboard ──────────────────────────────────────────────────────────────

/** Platform totals, a recent-activity feed, and the catalogue denominators. */
export function fetchOverview() {
  return get('/api/admin/overview', undefined, 'Could not load the admin overview.')
}

// ── users ──────────────────────────────────────────────────────────────────

export const USER_ROLES = ['learner', 'admin']
export const USER_STATUSES = ['all', 'active', 'suspended']

/** One page of the users list. `total` is the unpaged count. */
export function fetchUsers({ q = '', role = 'all', status = 'all', limit = 50, offset = 0 } = {}) {
  return get('/api/admin/users', { q, role, status, limit, offset },
    'Could not load the user list.')
}

/** One account: overview row, lesson history, quiz history, projects, login days. */
export function fetchUser(userId) {
  return get(`/api/admin/users/${userId}`, undefined, 'Could not load this user.')
}

/** Promote or demote an account. Rejects if you aim it at yourself. */
export async function setUserRole(userId, role) {
  try {
    const res = await axios.post(`/api/admin/users/${userId}/role`, { role },
      { headers: await authHeaders() })
    return res.data
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not change this role.'))
  }
}

/** Suspend or restore an account. See the route for what a suspension does. */
export async function setUserSuspension(userId, suspended, reason) {
  try {
    const res = await axios.post(`/api/admin/users/${userId}/suspend`,
      { suspended, reason: reason || null },
      { headers: await authHeaders() })
    return res.data
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not update this suspension.'))
  }
}

// ── lessons and projects ───────────────────────────────────────────────────

/** Every lesson in the roster with its completion counts, plus any orphan ids. */
export function fetchLessonReport() {
  return get('/api/admin/lessons', undefined, 'Could not load the lesson report.')
}

/** Every project on the roadmap with its progress counts, plus any orphan slugs. */
export function fetchProjectReport() {
  return get('/api/admin/projects', undefined, 'Could not load the project report.')
}

// ── project submissions (0023) ─────────────────────────────────────────────

/** Project files learners handed in from the assessment page, newest first. */
export function fetchSubmissions({ limit = 50, offset = 0 } = {}) {
  return get('/api/admin/submissions', { limit, offset }, 'Could not load the project submissions.')
}

// ── content ────────────────────────────────────────────────────────────────

/** Published note shares, newest first. */
export function fetchShares({ limit = 50, offset = 0 } = {}) {
  return get('/api/admin/content/shares', { limit, offset },
    'Could not load the published shares.')
}

/** Unpublish a share. Removes the public URL, never the author's note. */
export async function revokeShare(slug) {
  try {
    const res = await axios.delete(`/api/admin/content/shares/${slug}`,
      { headers: await authHeaders() })
    return res.data
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not revoke this share.'))
  }
}

// ── pure helpers ───────────────────────────────────────────────────────────
// Everything below is arithmetic and formatting over rows the API returned.
// It lives here rather than inside the components so the rules the screens
// present as facts can be tested without mounting anything.

/**
 * A completion rate as a fraction in 0..1, or null when there is nothing to
 * divide.
 *
 * Null rather than 0 is the whole point. A lesson nobody has reached and a
 * lesson everybody failed both have zero passes, and rendering both as "0%"
 * tells the operator the second story about the first one. The screens print a
 * dash for null.
 */
export function rate(part, whole) {
  if (!Number.isFinite(part) || !Number.isFinite(whole) || whole <= 0) return null
  return Math.max(0, Math.min(1, part / whole))
}

/** A 0..1 fraction as a rounded percentage string, or a dash for null. */
export function percent(value, digits = 0) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '·'
  return `${(value * 100).toFixed(digits)}%`
}

/**
 * Split the lesson report into one bucket per track, in curriculum order.
 *
 * Levels come from the API (which reads them off the content folder) rather
 * than from a constant here, so a new track appears without a frontend change.
 * A lesson whose level is not in that list still gets a bucket, at the end:
 * dropping it would hide the very lesson whose metadata is wrong.
 */
export function groupByLevel(lessons, levels = []) {
  const buckets = new Map(levels.map(level => [level, []]))
  for (const lesson of lessons || []) {
    const key = lesson.level || 'unknown'
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key).push(lesson)
  }
  return [...buckets.entries()].map(([level, items]) => ({ level, lessons: items }))
}

/**
 * Rank lessons by how badly they are going, worst first.
 *
 * "Badly" is a low quiz pass rate, and only among lessons with enough attempts
 * for a rate to mean anything — one learner failing once is not a signal about
 * a lesson, and without the floor it would top this list every time. Lessons
 * with no quiz at all (the research track) are excluded rather than ranked at
 * zero: they have no pass rate to be bad.
 */
export const MIN_ATTEMPTS_FOR_SIGNAL = 5

export function strugglingLessons(lessons, { minAttempts = MIN_ATTEMPTS_FOR_SIGNAL, limit = 5 } = {}) {
  return (lessons || [])
    .filter(lesson => (lesson.quiz_attempts || 0) >= minAttempts)
    .map(lesson => ({ ...lesson, passRate: rate(lesson.quiz_passes, lesson.quiz_attempts) }))
    .filter(lesson => lesson.passRate !== null)
    .sort((a, b) => a.passRate - b.passRate || b.quiz_attempts - a.quiz_attempts)
    .slice(0, limit)
}

/**
 * Projects worth an operator's attention, most stalled first.
 *
 * `stalled` is the API's proxy for a blocked learner: started, validated at
 * least one step, untouched for a fortnight. It is a proxy and not a
 * measurement, because a validator that refuses a step writes nothing, so
 * there is no failure record anywhere to count.
 */
export function stalledProjects(projects, { limit = 5 } = {}) {
  return (projects || [])
    .filter(project => (project.stalled || 0) > 0)
    .sort((a, b) => b.stalled - a.stalled)
    .slice(0, limit)
}

/** A project slug as its display title: "qaoa-maxcut" → "Qaoa maxcut". */
export function slugToTitle(slug) {
  const words = String(slug || '').split('-').filter(Boolean)
  if (!words.length) return ''
  return words.join(' ').replace(/^./, c => c.toUpperCase())
}

/** A lesson id as its display title, for an orphan with no roster entry. */
export function idToTitle(id) {
  return slugToTitle(String(id || '').replace(/_/g, '-'))
}

/**
 * A timestamp as a short relative phrase.
 *
 * Relative rather than absolute because every use of it on these screens is
 * "how stale is this", and an operator reading a table of dates has to
 * subtract each one from today by hand to answer that.
 */
export function timeAgo(value, now = Date.now()) {
  if (!value) return '·'
  const then = new Date(value).getTime()
  if (!Number.isFinite(then)) return '·'
  const seconds = Math.max(0, Math.round((now - then) / 1000))
  if (seconds < 60) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.round(days / 30)
  if (months < 12) return `${months}mo ago`
  return `${Math.round(months / 12)}y ago`
}

/** A whole number with thousands separators, and a dash for nothing at all. */
export function count(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '·'
  return Number(value).toLocaleString()
}

/** The initials shown in a user row's avatar when there is no picture. */
export function initialsOf(name, email) {
  const source = String(name || '').trim() || String(email || '').split('@')[0] || '?'
  const parts = source.split(/[\s._-]+/).filter(Boolean)
  const letters = parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`
    : source.slice(0, 2)
  return letters.toUpperCase()
}
