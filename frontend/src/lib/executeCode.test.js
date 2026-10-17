/**
 * Server-side code execution — the auth contract, mainly.
 *
 * The bug this file exists to prevent: /api/execute authenticates every request
 * (`get_authenticated_user` in backend/app/routes/execute.py), and two of the
 * three surfaces that called it posted without an Authorization header. So Run
 * inside a note, and Run inside a project lab, returned 401 for *every* user —
 * signed in or not — and rendered as "Server error (401)", which points the
 * reader at a backend problem that does not exist.
 *
 * It survived review because the call site looked complete on its own. The
 * defence is structural — one helper owns the request, so there is no second
 * call site left to forget — and the first test below is what keeps it that way.
 *
 * Node environment: this is pure request/response logic with no DOM.
 */

import axios from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('axios', () => ({ default: { post: vi.fn() } }))
vi.mock('./auth.js', () => ({
  authHeaders: vi.fn(async () => ({ Authorization: 'Bearer test-token' })),
}))

const { authHeaders } = await import('./auth.js')
const { executeCode, describeExecuteError, SIGNED_OUT_RUN_MESSAGE } = await import('./executeCode.js')

const okResponse = (data = {}) => ({
  data: { success: true, stdout: 'out', stderr: '', images: [], duration_ms: 12, ...data },
})

// axios rejects with an object carrying `response`; mirror that shape exactly.
const httpError = (status, detail) => ({ response: { status, data: detail ? { detail } : {} } })

beforeEach(() => {
  vi.clearAllMocks()
  authHeaders.mockResolvedValue({ Authorization: 'Bearer test-token' })
})

describe('executeCode', () => {
  it('sends the Authorization header — the whole point of this module', async () => {
    axios.post.mockResolvedValue(okResponse())

    await executeCode('print(1)')

    expect(axios.post).toHaveBeenCalledWith(
      '/api/execute',
      { code: 'print(1)', surface: 'compiler' },
      { headers: { Authorization: 'Bearer test-token' } },
    )
  })

  it('names the surface so the server knows which runs are metered', async () => {
    axios.post.mockResolvedValue(okResponse())
    await executeCode('x', { surface: 'project' })
    expect(axios.post.mock.calls.at(-1)[1]).toEqual({ code: 'x', surface: 'project' })
  })

  it('says how to keep going when the daily allowance is spent', () => {
    const detail = 'Your 20 free uses today are used up. Buy credits or go Pro on the Pricing page.'
    expect(describeExecuteError({ response: { status: 402, data: { detail } } })).toBe(detail)
  })

  it('resolves the token per call rather than capturing it once', async () => {
    // authHeaders() reads through getSession(), which refreshes an access token
    // that is about to expire. A header hoisted to module load would go stale in
    // a long-lived tab and 401 exactly when someone is mid-session.
    axios.post.mockResolvedValue(okResponse())

    await executeCode('a')
    authHeaders.mockResolvedValue({ Authorization: 'Bearer refreshed-token' })
    await executeCode('b')

    expect(axios.post).toHaveBeenLastCalledWith(
      '/api/execute',
      { code: 'b', surface: 'compiler' },
      { headers: { Authorization: 'Bearer refreshed-token' } },
    )
  })

  it('normalises a successful run', async () => {
    axios.post.mockResolvedValue(okResponse({ stdout: '42\n', images: ['b64'], duration_ms: 340 }))

    const result = await executeCode('print(42)')

    expect(result).toMatchObject({
      ok: true,
      failed: false,
      stdout: '42\n',
      stderr: '',
      images: ['b64'],
      durationMs: 340,
    })
  })

  it('treats a Python traceback as a completed request, not a failure', async () => {
    // The distinction callers act on: `failed` means the request didn't
    // complete. A crashing script is a perfectly successful round trip, and a
    // project lab still has to validate against its stderr.
    axios.post.mockResolvedValue(okResponse({ success: false, stdout: '', stderr: 'NameError: x' }))

    const result = await executeCode('x')

    expect(result.ok).toBe(false)
    expect(result.failed).toBe(false)
    expect(result.stderr).toBe('NameError: x')
  })

  it('supplies a stderr when the server reports failure without one', async () => {
    axios.post.mockResolvedValue(okResponse({ success: false, stdout: '', stderr: '' }))
    expect((await executeCode('x')).stderr).toBe('Execution failed')
  })

  it('never throws, so a bad request cannot take the page down with it', async () => {
    axios.post.mockRejectedValue(httpError(500))

    const result = await executeCode('print(1)')

    expect(result.failed).toBe(true)
    expect(result.ok).toBe(false)
    expect(result.status).toBe(500)
  })

  it('reports a 401 as an expired session rather than a server error', async () => {
    axios.post.mockRejectedValue(httpError(401))

    const result = await executeCode('print(1)')

    expect(result.failed).toBe(true)
    expect(result.stderr).toMatch(/session has expired/i)
    // The old message. Seeing it again means the mapping regressed.
    expect(result.stderr).not.toMatch(/Server error/)
  })

  it('still sends the (empty) headers object when signed out', async () => {
    // authHeaders() returns {} with no session. The request goes out and the
    // server answers 401 — callers gate on the user first, but the transport
    // must not special-case it or the two paths drift apart again.
    authHeaders.mockResolvedValue({})
    axios.post.mockRejectedValue(httpError(401))

    const result = await executeCode('print(1)')

    expect(axios.post).toHaveBeenCalledWith('/api/execute', { code: 'print(1)', surface: 'compiler' }, { headers: {} })
    expect(result.stderr).toMatch(/session has expired/i)
  })
})

describe('describeExecuteError', () => {
  it('names a dead backend instead of blaming the code', () => {
    expect(describeExecuteError({ code: 'ERR_NETWORK', surface: 'compiler' })).toMatch(/Could not reach the server/)
  })

  it('passes the server’s own sentence through for 429 and 400', () => {
    expect(describeExecuteError(httpError(429, 'Too many executions. Wait a moment.')))
      .toBe('Too many executions. Wait a moment.')
    expect(describeExecuteError(httpError(400, 'Code too large (max 100KB)')))
      .toBe('Code too large (max 100KB)')
  })

  it('falls back to a usable sentence when a status carries no detail', () => {
    // execute.py's 429 sets a detail, but the rate limiter can be fronted by a
    // proxy that doesn't — an empty error box is the one outcome to avoid.
    expect(describeExecuteError(httpError(429))).toMatch(/Rate limit reached/)
    expect(describeExecuteError(httpError(400))).toMatch(/rejected that code/)
    expect(describeExecuteError(httpError(503))).toMatch(/could not run your code just now \(error 503\)/)
    expect(describeExecuteError({})).toMatch(/did not reach the server/)
  })
})

describe('SIGNED_OUT_RUN_MESSAGE', () => {
  it('explains why signing in is required, not just that it is', () => {
    // "Sign in to run code" alone reads as an arbitrary gate on a page that is
    // otherwise fully usable signed out. The reason — it runs on the server —
    // is what makes it make sense.
    expect(SIGNED_OUT_RUN_MESSAGE).toMatch(/sign in/i)
    expect(SIGNED_OUT_RUN_MESSAGE).toMatch(/server/i)
  })
})
