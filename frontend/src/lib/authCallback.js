/**
 * Auth callback URLs.
 *
 * Supabase returns the browser to /login for both outcomes of a redirect
 * flow: on success with a credential to exchange (`?code=` under PKCE), on
 * failure with `?error=` and a prose description. The failure case is easy to
 * miss — without reading it, a cancelled Google sign-in looks like the button
 * simply did nothing.
 *
 * Pure string parsing with no Supabase or browser dependency, kept out of
 * auth.js so scripts/check-auth-policy.mjs can exercise it under plain node.
 */

/** Reasons, mirrored into AuthError so the UI switches on one enum. */
export const OAUTH_CANCELLED = 'oauth_cancelled'
export const OAUTH_FAILED = 'oauth_failed'

// The user turned the consent screen down (or the provider needs an
// interactive login we did not ask for). Not an error worth alarming them
// about — they just chose not to continue.
const CANCELLED_CODES = new Set([
  'access_denied', 'user_cancelled', 'user_cancelled_login',
  'consent_required', 'login_required', 'interaction_required',
])

/** Params live in the query string for PKCE and in the hash for implicit links. */
function paramsOf(search, hash) {
  return [
    new URLSearchParams((search || '').replace(/^\?/, '')),
    new URLSearchParams((hash || '').replace(/^#/, '')),
  ]
}

const firstOf = (sets, ...keys) => {
  for (const set of sets) for (const key of keys) {
    const value = set.get(key)
    if (value) return value
  }
  return null
}

/**
 * Read a provider error out of a callback URL.
 *
 * @returns {{ reason: string, code: string, description: string } | null}
 */
export function callbackError(search = '', hash = '') {
  const sets = paramsOf(search, hash)
  const code = firstOf(sets, 'error_code', 'error')
  if (!code) return null
  return {
    reason: CANCELLED_CODES.has(code) ? OAUTH_CANCELLED : OAUTH_FAILED,
    code,
    // Server prose: useful in a console warning, never rendered — the UI owns
    // its own copy so a Supabase release cannot reword the interface.
    description: firstOf(sets, 'error_description') || '',
  }
}

/**
 * Does this URL still carry a credential the Supabase client has to exchange?
 *
 * True means a session is moments away, so a caller deciding what to paint
 * must keep waiting rather than render a signed-out view it will immediately
 * replace. An error in the URL settles the question the other way.
 */
export function hasPendingGrant(search = '', hash = '') {
  if (callbackError(search, hash)) return false
  const [query, fragment] = paramsOf(search, hash)
  return query.has('code') || query.has('token_hash') || fragment.has('access_token')
}

/** The same URL with every auth-callback param stripped, as `{ search, hash }`. */
export function withoutCallbackParams(search = '', hash = '') {
  const [query, fragment] = paramsOf(search, hash)
  for (const key of ['error', 'error_code', 'error_description', 'state', 'code', 'token_hash']) {
    query.delete(key)
    fragment.delete(key)
  }
  const q = query.toString()
  const h = fragment.toString()
  return { search: q ? `?${q}` : '', hash: h ? `#${h}` : '' }
}
