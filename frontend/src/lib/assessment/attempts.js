/**
 * Assessment/Challenge attempts — thin client over /api/assessment/*.
 *
 * Same contract as lib/savedCircuits.js and for the same reason: nothing here
 * swallows a failure. An attempt is a completed result, not a best-effort
 * sync — a submission that silently did nothing would tell the user their
 * score is recorded when it never reached the database.
 *
 * Signed-out users can still take a test or challenge; there is simply
 * nothing to persist. Callers check getUser() themselves before calling, the
 * same way QuizSection does for lesson quizzes.
 */

import axios from 'axios'
import { authHeaders } from '../auth.js'

function apiMessage(err, fallback) {
  return err?.response?.data?.detail || err?.message || fallback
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
