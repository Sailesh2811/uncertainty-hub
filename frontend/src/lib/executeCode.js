// The one way to reach POST /api/execute.
//
// Three surfaces run server-side Python — the Compiler, notebook code blocks,
// and project labs — and each had its own copy of "post the code, then map the
// error". Two of those copies forgot the Authorization header entirely, so
// every run from a note or a project lab returned 401 for *all* users, signed
// in or not, and surfaced as `Server error (401)`. That is not a mistake a
// reviewer catches by reading a diff; the call looks complete on its own.
//
// So the header is not a parameter here. Anything that wants to execute code
// goes through executeCode(), and the token comes along with it.
//
// authHeaders() reads through getSession(), which refreshes an access token
// that is about to expire *before* the request rather than after a 401 comes
// back. It returns {} when signed out, which the server answers with a 401 —
// hence the explicit signed-out check at the call sites, so the user is told to
// sign in rather than shown a server error for a thing they never could have done.

import axios from 'axios'
import { authHeaders } from './auth.js'
import { friendlyError } from './apiError.js'

/** Shown where a signed-out user would otherwise be offered a Run button. */
export const SIGNED_OUT_RUN_MESSAGE = 'Sign in to run code, execution happens on the server.'

/**
 * Turn a failed /api/execute call into a sentence worth showing a learner.
 *
 * The 401 case is called out separately from the generic fallback: a session
 * that quietly expired in a long-lived tab is the single most likely failure
 * here, and "Server error (401)" sends the user looking for a backend problem
 * that does not exist.
 */
export function describeExecuteError(err) {
  if (err?.code === 'ERR_NETWORK') {
    return 'Could not reach the server, so your code did not run. Check your connection and try again.'
  }

  const status = err?.response?.status
  const detail = err?.response?.data?.detail

  if (status === 401) return 'Your session has expired. Sign in again to run code.'
  if (status === 402) return detail || 'Your free runs today are used up. Buy credits or go Pro on the Pricing page.'
  if (status === 429) return detail || 'Rate limit reached. Wait a moment and try again.'
  if (status === 400) return detail || 'The server rejected that code.'
  // Anything else is plumbing ("Request failed with status code 503"), which
  // says nothing a reader can act on: keep the server's own sentence when it
  // sent one, otherwise say what happened to the run.
  return friendlyError(
    err,
    status
      ? `The server could not run your code just now (error ${status}). Try again in a moment.`
      : 'The run did not reach the server. Try again in a moment.',
  )
}

/**
 * Run `code` on the server and normalise the outcome.
 *
 * Never throws: callers render results, and an exception escaping into a
 * notebook block or a lesson lab would take the surrounding page with it. The
 * distinction callers need is `failed` — false means the server ran the code
 * and reported on it (a Python traceback is a *successful* request), true means
 * the request itself did not complete, so `stderr` holds our sentence rather
 * than the interpreter's.
 *
 * `surface` tells the server which meter applies (backend/app/routes/execute.py):
 * the Compiler and notebook count against the daily code-run allowance, a
 * project's code track and an assessment's code question against the larger
 * coursework-run allowance. Every run is metered; the surface only picks which.
 */
export async function executeCode(code, { surface = 'compiler' } = {}) {
  try {
    const { data } = await axios.post('/api/execute', { code, surface }, { headers: await authHeaders() })
    const ok = Boolean(data?.success)
    return {
      ok,
      failed: false,
      stdout: data?.stdout || '',
      stderr: data?.stderr || (ok ? '' : 'Execution failed'),
      images: data?.images || [],
      durationMs: typeof data?.duration_ms === 'number' ? data.duration_ms : null,
    }
  } catch (err) {
    return {
      ok: false,
      failed: true,
      stdout: '',
      stderr: describeExecuteError(err),
      images: [],
      durationMs: null,
      status: err?.response?.status ?? null,
    }
  }
}
