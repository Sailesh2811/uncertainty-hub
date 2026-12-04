/**
 * Contests — a thin client over /api/contests/* and /api/admin/contests/*,
 * plus the pure helpers the runner and the admin screen draw with.
 *
 * WHAT THIS FILE DOES NOT DO: grade anything. Practice tests grade in the
 * browser (components/assessment/grading.js) against keys that ship with the
 * build. A contest never sees its key — the server strips it before sending a
 * question and grades the raw answers at submit (backend/app/routes/contests.py).
 * So there is no `correct` anywhere in here, and the runner cannot tell a
 * participant how they are doing, because it does not know.
 *
 * ERROR POLICY: nothing swallows a failure, same as savedCode.js and admin.js.
 * A contest submission that quietly did nothing would tell the participant
 * their paper is in when it is not.
 *
 * THE CLOCK: the countdown is a rendering of the server's `expires_at`, not the
 * thing being enforced. `secondsLeft` corrects for the browser's clock being
 * wrong by anchoring to the server's own `seconds_remaining` at the moment the
 * response arrived, rather than trusting `Date.now()` against a timestamp. A
 * participant whose system clock is ten minutes fast would otherwise see a
 * paper that had already expired.
 */

import axios from 'axios'
import { authHeaders } from './auth.js'
import { friendlyError } from './apiError.js'

// The server's `detail` is kept; axios's transport text is logged, not shown.
function apiMessage(err, fallback) {
  if (!err?.response?.data?.detail && err?.message) console.warn('[contests api]', err.message)
  return friendlyError(err, fallback)
}

async function call(method, path, body, fallback, params) {
  try {
    const res = await axios({ method, url: path, data: body, params, headers: await authHeaders() })
    return res.data
  } catch (err) {
    const wrapped = new Error(apiMessage(err, fallback))
    wrapped.status = err?.response?.status
    throw wrapped
  }
}

// ── participant ────────────────────────────────────────────────────────────

/** Contests the signed-in user is invited to. Drafts never appear. */
export function fetchMyContests() {
  return call('get', '/api/contests', undefined, 'Could not load your contests.')
}

/** One contest's briefing and where the caller stands. No questions. */
export function fetchContest(slug) {
  return call('get', `/api/contests/${encodeURIComponent(slug)}`, undefined, 'Could not load this contest.')
}

/** Start the attempt, or resume the one already open. Returns the paper. */
export function startContest(slug) {
  return call('post', `/api/contests/${encodeURIComponent(slug)}/start`, {}, 'Could not start this contest.')
}

/** The open attempt: stripped questions, saved answers, time left. */
export function resumeContest(slug) {
  return call('get', `/api/contests/${encodeURIComponent(slug)}/session`, undefined, 'Could not load your attempt.')
}

/** Autosave the draft. Refused by the server once the clock has run out. */
export function saveContestAnswers(slug, answers) {
  return call('post', `/api/contests/${encodeURIComponent(slug)}/answers`, { answers: toWire(answers) },
    'Could not save your answers.')
}

/** Submit for grading. One shot; a second call is refused. */
export function submitContest(slug, answers) {
  return call('post', `/api/contests/${encodeURIComponent(slug)}/submit`, { answers: toWire(answers) },
    'Could not submit your answers.')
}

/**
 * Tell the server a proctored runner saw the participant leave the paper.
 * Resolves to `{ recorded, count }`; refused (409) once the attempt is closed.
 */
export function reportProctorEvent(slug, kind) {
  return call('post', `/api/contests/${encodeURIComponent(slug)}/proctor`, { kind },
    'Could not record that event.')
}

/** The released leaderboard. 409 until an admin releases results. */
export function fetchLeaderboard(slug) {
  return call('get', `/api/contests/${encodeURIComponent(slug)}/leaderboard`, undefined,
    'Could not load the leaderboard.')
}

// ── admin ──────────────────────────────────────────────────────────────────

export function fetchAssessmentTests() {
  return call('get', '/api/admin/assessment-tests', undefined, 'Could not load the test list.')
}

export function fetchAdminContests() {
  return call('get', '/api/admin/contests', undefined, 'Could not load the contests.')
}

export function fetchAdminContest(id) {
  return call('get', `/api/admin/contests/${id}`, undefined, 'Could not load this contest.')
}

export function createContest(body) {
  return call('post', '/api/admin/contests', body, 'Could not create this contest.')
}

export function updateContest(id, patch) {
  return call('patch', `/api/admin/contests/${id}`, patch, 'Could not update this contest.')
}

export function deleteContest(id) {
  return call('delete', `/api/admin/contests/${id}`, undefined, 'Could not delete this contest.')
}

export function inviteToContest(id, emails) {
  return call('post', `/api/admin/contests/${id}/invites`, { emails }, 'Could not add these invites.')
}

export function removeContestInvite(id, email) {
  return call('delete', `/api/admin/contests/${id}/invites`, undefined, 'Could not remove this invite.', { email })
}

export function startContestNow(id, windowMinutes) {
  return call('post', `/api/admin/contests/${id}/start`, { window_minutes: windowMinutes },
    'Could not start this contest.')
}

export function endContestNow(id) {
  return call('post', `/api/admin/contests/${id}/end`, {}, 'Could not end this contest.')
}

export function releaseContestResults(id) {
  return call('post', `/api/admin/contests/${id}/release`, {}, 'Could not release the results.')
}

// ── pure helpers ───────────────────────────────────────────────────────────

/**
 * How each derived phase reads on the admin screens, and in what tone.
 * `phase` rather than `status` for the reason in
 * backend/app/services/contests.py: a live contest whose window has passed is
 * closed, whether or not anyone pressed End.
 */
export const CONTEST_PHASE_META = {
  draft: { label: 'Draft', tone: 'neutral' },
  // Cobalt is "what next", so it marks the upcoming contest, not a finished one.
  scheduled: { label: 'Scheduled', tone: 'accent' },
  open: { label: 'Live', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
}

/**
 * The answers as the server wants them.
 *
 * A code answer is sent as its program only. The runner keeps `stdout`,
 * `hasRun` and a null `correct` alongside it so the participant can see what
 * their own run printed, but none of that is evidence the server looks at — it
 * re-runs the code itself — and sending it would only invite the question of
 * whether it does.
 */
export function toWire(answers) {
  const out = {}
  for (const [id, value] of Object.entries(answers || {})) {
    if (value && typeof value === 'object' && 'code' in value && !('gates' in value)) {
      out[id] = { code: value.code }
    } else if (value !== undefined) {
      out[id] = value
    }
  }
  return out
}

/**
 * Has this question been answered, as far as the participant can tell?
 *
 * Deliberately weaker than practice mode's `gradeItem().answered`: a code answer
 * counts once the program differs from the starter, not once it has been run,
 * because the server runs it at submit regardless. Requiring a Run first would
 * make "answered" mean "used a server round-trip", which a participant short on
 * time should not have to spend.
 */
export function isAnswered(question, answer) {
  if (answer === undefined || answer === null) return false
  switch (question?.type) {
    case 'mcq':
      return typeof answer === 'string' && answer.length > 0
    case 'circuit':
      return Array.isArray(answer?.gates) && answer.gates.length > 0
    case 'code': {
      const code = typeof answer === 'string' ? answer : answer?.code
      return typeof code === 'string' && code.trim() !== '' && code !== question.starterCode
    }
    default:
      return false
  }
}

/**
 * Seconds left, from the server's own count and how long ago it said so.
 *
 * `anchor` is `{ seconds, at }`: the `seconds_remaining` the server returned and
 * the `performance.now()`-style timestamp at which the response landed. Using a
 * monotonic clock for the elapsed half is what makes this immune to the system
 * clock being wrong or being changed mid-contest.
 */
export function secondsLeft(anchor, nowMs) {
  if (!anchor || !Number.isFinite(anchor.seconds)) return 0
  const elapsed = Math.max(0, (nowMs - anchor.at) / 1000)
  return Math.max(0, Math.floor(anchor.seconds - elapsed))
}

/** 3725 → "1:02:05"; 125 → "02:05". Hours only when there are any. */
export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(Number(totalSeconds) || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = n => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}

/**
 * How urgent the clock is, for its colour. Thresholds are absolute, not a
 * fraction of the paper: "five minutes left" is the same emergency on a
 * twenty-minute contest as on a two-hour one.
 */
export function clockTone(seconds) {
  if (seconds <= 60) return 'critical'
  if (seconds <= 300) return 'warning'
  return 'calm'
}

/** The points at which a screen reader is told the time, in seconds left. */
export const CLOCK_ANNOUNCE_AT = [600, 300, 60, 30]

/**
 * What to announce when the clock moves from `prev` to `next` seconds left:
 * a sentence when it crosses one of CLOCK_ANNOUNCE_AT, otherwise null. The
 * visible clock changes every second; speaking it every second would make a
 * screen reader unusable for the whole contest.
 */
export function clockAnnouncement(prev, next) {
  if (!Number.isFinite(prev) || !Number.isFinite(next) || next >= prev) return null
  const crossed = CLOCK_ANNOUNCE_AT.filter(t => prev > t && next <= t)
  if (crossed.length === 0) return null
  const t = Math.min(...crossed)
  if (t >= 60) {
    const m = t / 60
    return `${m} ${m === 1 ? 'minute' : 'minutes'} left.`
  }
  return `${t} seconds left.`
}

/**
 * What the participant can do with a contest right now, as one word the list
 * and the briefing both switch on.
 *
 *   upcoming   invited, the admin has not opened it
 *   open       the door is open and they have not started
 *   running    they have an attempt with time on it
 *   submitted  they are done; results may or may not be out
 *   missed     the door shut and they never went in
 *   expired    they went in, and the clock ran out before they submitted
 */
/**
 * Are this contest's results out? Released by an admin, or a public contest
 * whose window has closed. Mirrors `_results_out` in routes/contests.py and the
 * gate on the contest_leaderboard view (0011).
 */
export function resultsOut(contest, nowMs = Date.now()) {
  if (contest?.results_released_at) return true
  if (contest?.visibility !== 'public') return false
  if (contest.status === 'ended') return true
  const ends = contest.ends_at ? new Date(contest.ends_at).getTime() : 0
  return ends > 0 && ends <= nowMs
}

export function participantState(contest, nowMs = Date.now()) {
  const session = contest?.session || { status: 'none' }
  if (session.status === 'submitted') return 'submitted'
  if (session.status === 'active') {
    const expires = session.expires_at ? new Date(session.expires_at).getTime() : 0
    return expires > nowMs ? 'running' : 'expired'
  }
  if (session.status === 'expired') return 'expired'
  if (contest?.phase === 'open') return 'open'
  if (contest?.phase === 'closed') return 'missed'
  return 'upcoming'
}

/**
 * Split a pasted block of addresses into a list. Commas, semicolons, spaces
 * and newlines all separate, because an admin pastes from whatever they have:
 * a spreadsheet column, an email's To: line, a chat message. Validation is the
 * server's — this only has to not glue two addresses together.
 */
export function parseEmailList(text) {
  const seen = new Set()
  const out = []
  for (const part of String(text || '').split(/[\s,;<>]+/)) {
    const email = part.trim().toLowerCase().replace(/^mailto:/, '')
    if (!email || !email.includes('@') || seen.has(email)) continue
    seen.add(email)
    out.push(email)
  }
  return out
}

/** A title as a URL slug, for prefilling the admin form. */
export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/** 754 → "12m 34s"; null → "—". For the results table. */
export function formatDuration(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '·'
  const s = Math.max(0, Math.round(seconds))
  const m = Math.floor(s / 60)
  const rest = s % 60
  if (m === 0) return `${rest}s`
  if (m < 60) return `${m}m ${String(rest).padStart(2, '0')}s`
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`
}
