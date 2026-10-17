/**
 * Turn a failed request into a sentence a reader can act on.
 *
 * The server's own `detail` is written for readers and is kept. What is not
 * kept is axios's transport text ("Network Error", "Request failed with
 * status code 502"): it names the plumbing, not the problem, so it is
 * replaced with the caller's fallback sentence.
 */
const TRANSPORT = /^(Network Error|timeout of \d+ms exceeded|Request failed with status code \d+|Request aborted|canceled)$/i

export function friendlyError(err, fallback = 'Something went wrong on our side. Please try again.') {
  const detail = err?.response?.data?.detail
  if (typeof detail === 'string' && detail.trim()) return detail
  if (err?.response?.status === 401) return 'Your session has ended. Sign in again to continue.'
  if (err?.response?.status === 429) return 'Too many requests just now. Wait a moment and try again.'
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'You are offline. Reconnect and try again.'
  }
  const msg = typeof err === 'string' ? err : err?.message
  if (msg && !TRANSPORT.test(msg.trim())) return msg
  return fallback
}
