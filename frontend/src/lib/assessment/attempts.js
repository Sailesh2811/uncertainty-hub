/**
 * Assessment/Challenge attempts — thin client over /api/assessment/*.
 *
 * Same contract as lib/savedCircuits.js and for the same reason: nothing here
 * swallows a failure. An attempt is a completed result, not a best-effort
 * sync — a submission that silently did nothing would tell the user their
 * score is recorded when it never reached the database. The reads follow the
 * same rule: "you have not tried this" and "we could not ask" must not look
 * the same on the Assessment index.
 */

import axios from 'axios'
import { authHeaders } from '../auth.js'
import { friendlyError } from '../apiError.js'

// The server's `detail` is kept; axios's transport text is logged, not shown.
function apiMessage(err, fallback) {
  if (!err?.response?.data?.detail && err?.message) console.warn('[assessment api]', err.message)
  return friendlyError(err, fallback)
}

/** Record a test attempt. Returns `{ passed }` as the server computed it. */
export async function submitAssessmentAttempt(testId, score, total, answers) {
  try {
    const res = await axios.post(
      '/api/assessment/attempts',
      { test_id: testId, score, total, answers },
      { headers: await authHeaders() },
    )
    return res.data
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not save your test result.'))
  }
}

/** Record a challenge attempt (circuit, code or hardware). */
export async function submitChallengeAttempt(challengeId, challengeType, score, passed) {
  try {
    await axios.post(
      '/api/assessment/challenge-attempts',
      { challenge_id: challengeId, challenge_type: challengeType, score, passed },
      { headers: await authHeaders() },
    )
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not save your challenge result.'))
  }
}

/** Every test attempt of the signed-in user, newest first. */
export async function fetchAssessmentAttempts() {
  try {
    const res = await axios.get('/api/assessment/attempts', { headers: await authHeaders() })
    return res.data?.attempts || []
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not load your test results.'))
  }
}

/** Every challenge attempt of the signed-in user, newest first. */
export async function fetchChallengeAttempts() {
  try {
    const res = await axios.get('/api/assessment/challenge-attempts', { headers: await authHeaders() })
    return res.data?.attempts || []
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not load your challenge results.'))
  }
}

/**
 * Reduce a list of test attempts to one record per test:
 * `{ [test_id]: { best, total, passed, attempts } }`. `best` is the highest
 * score, `passed` is true if any attempt passed.
 */
export function summariseTestAttempts(attempts = []) {
  const out = {}
  for (const a of attempts) {
    if (!a?.test_id) continue
    const prev = out[a.test_id]
    const score = Number(a.score) || 0
    if (!prev) {
      out[a.test_id] = { best: score, total: a.total, passed: Boolean(a.passed), attempts: 1 }
    } else {
      prev.attempts += 1
      prev.passed = prev.passed || Boolean(a.passed)
      if (score > prev.best) { prev.best = score; prev.total = a.total }
    }
  }
  return out
}

/**
 * Reduce challenge attempts to `{ [type:id]: { best, passed, attempts } }`,
 * keyed by kind and id because two kinds could share an id. `best` is the
 * highest stored score (0..1).
 */
export function summariseChallengeAttempts(attempts = []) {
  const out = {}
  for (const a of attempts) {
    if (!a?.challenge_id) continue
    const key = `${a.challenge_type}:${a.challenge_id}`
    const prev = out[key]
    const score = Number(a.score) || 0
    if (!prev) {
      out[key] = { best: score, passed: Boolean(a.passed), attempts: 1 }
    } else {
      prev.attempts += 1
      prev.passed = prev.passed || Boolean(a.passed)
      prev.best = Math.max(prev.best, score)
    }
  }
  return out
}
