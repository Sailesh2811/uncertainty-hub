/**
 * Auth — real Supabase authentication.
 *
 * Email/password + Google OAuth, backed by Supabase Auth (secure password
 * hashing, sessions, password reset). A lightweight copy of the signed-in
 * user is mirrored to localStorage so the UI can render an initial value
 * synchronously before the async session check resolves.
 *
 * Configuration comes from Vite env vars so dev, staging, and production can
 * point at different Supabase projects and the key can be rotated without a
 * code change. See frontend/.env.example.
 */

import { createClient } from '@supabase/supabase-js'
import { safeNext } from './redirects.js'
import { OAUTH_CANCELLED, OAUTH_FAILED } from './authCallback.js'

export { safeNext }

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * Whether this build has credentials at all.
 *
 * A missing key used to throw here, at module scope — which white-screened the
 * entire app, lessons and sandbox included, over a misconfigured deploy that
 * only breaks accounts. Now the failure stays inside auth: every action
 * rejects with AuthError.CONFIG, and the rest of the platform still runs.
 */
export const isAuthConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

if (!isAuthConfigured) {
  console.error(
    '[auth] VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not set, so ' +
    'sign-in is disabled. Copy frontend/.env.example to frontend/.env for local ' +
    'development, and set both variables in your hosting provider for deployed builds.',
  )
}

// createClient rejects empty arguments, so an unconfigured build gets a client
// pointed at nothing. It is never reached: requireConfig() short-circuits
// every path that would use it.
export const supabase = createClient(
  SUPABASE_URL || 'http://unconfigured.invalid',
  SUPABASE_ANON_KEY || 'unconfigured',
  {
    auth: {
      // PKCE keeps the authorization code exchange off the URL fragment, so a
      // token is never exposed in browser history, Referer headers, or logs.
      flowType: 'pkce',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
)

const STORAGE_KEY = 'qlearn-user'

// ── local cache (for synchronous first paint) ──────────────────────────────

function initialsOf(name) {
  return (name || '')
    .trim()
    .split(/\s+/)
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'U'
}

function saveUser(user) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(user)) } catch { /* ignore */ }
  return user
}

function clearUser() {
  try { localStorage.removeItem(STORAGE_KEY) } catch { /* ignore */ }
}

/** Synchronously read the cached user (may be stale until checkSession runs). */
export function getUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/** Build (and cache) a UI user object from a Supabase session. */
function userFromSession(session) {
  const u = session.user
  const meta = u.user_metadata || {}
  const email = u.email || ''
  const name = meta.full_name || meta.name || (email ? email.split('@')[0] : 'User')
  return saveUser({
    id: u.id,
    name,
    email,
    initials: initialsOf(name),
    avatar: meta.avatar_url || null,
    provider: u.app_metadata?.provider || 'email',
    signedInAt: Date.now(),
  })
}

// ── error normalisation ─────────────────────────────────────────────────────

/**
 * Supabase error *messages* are English prose that changes between releases;
 * `error.code` (and the HTTP status) is the stable contract. Map to our own
 * symbolic reasons so the UI never string-matches on server copy.
 *
 * Note `user_already_exists` is deliberately absent: signup must not reveal
 * whether an address is registered. See signUpWithPassword.
 */
export const AuthError = {
  INVALID_CREDENTIALS: 'invalid_credentials',
  EMAIL_NOT_CONFIRMED: 'email_not_confirmed',
  WEAK_PASSWORD: 'weak_password',
  RATE_LIMITED: 'rate_limited',
  SAME_PASSWORD: 'same_password',
  NETWORK: 'network',
  // Redirect-flow outcomes, produced by authCallback.js rather than by a
  // supabase-js call, but surfaced through the same enum so the UI has one
  // switch over every way authentication can fail.
  OAUTH_CANCELLED,
  OAUTH_FAILED,
  // Supabase reachable-but-silent: no response inside the budget below.
  TIMEOUT: 'timeout',
  // This build shipped without Supabase credentials.
  CONFIG: 'config',
  UNKNOWN: 'unknown',
}

const CODE_MAP = {
  invalid_credentials: AuthError.INVALID_CREDENTIALS,
  email_not_confirmed: AuthError.EMAIL_NOT_CONFIRMED,
  weak_password: AuthError.WEAK_PASSWORD,
  over_request_rate_limit: AuthError.RATE_LIMITED,
  over_email_send_rate_limit: AuthError.RATE_LIMITED,
  same_password: AuthError.SAME_PASSWORD,
}

/** An auth failure with a stable `reason` the UI can switch on. */
export class AuthFailure extends Error {
  constructor(reason, cause) {
    super(cause?.message || reason)
    this.name = 'AuthFailure'
    this.reason = reason
    this.cause = cause
  }
}

function toAuthFailure(error) {
  if (!error) return new AuthFailure(AuthError.UNKNOWN)
  if (CODE_MAP[error.code]) return new AuthFailure(CODE_MAP[error.code], error)
  if (error.status === 429) return new AuthFailure(AuthError.RATE_LIMITED, error)
  // supabase-js surfaces transport failures with no status at all.
  if (error.status === 0 || error.status === undefined) {
    return new AuthFailure(AuthError.NETWORK, error)
  }
  return new AuthFailure(AuthError.UNKNOWN, error)
}

/** Fail fast, and in the UI's own vocabulary, when there are no credentials. */
function requireConfig() {
  if (!isAuthConfigured) throw new AuthFailure(AuthError.CONFIG)
}

// ── auth actions ────────────────────────────────────────────────────────────

/**
 * Create a new account with email + password.
 *
 * Returns `{ user }` when a session was issued (email confirmation disabled),
 * or `{ user: null }` when a confirmation email was sent. An address that is
 * already registered takes the *same* `{ user: null }` path rather than
 * throwing, so the response cannot be used to enumerate accounts — Supabase
 * mails the existing owner instead of creating a duplicate.
 */
export async function signUpWithPassword({ email, password, fullName }) {
  requireConfig()
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      data: { full_name: (fullName || '').trim() },
      emailRedirectTo: `${window.location.origin}/login`,
    },
  })
  if (error) {
    // Not an enumeration leak: this only fires for genuine policy failures.
    if (error.code === 'user_already_exists') return { user: null }
    throw toAuthFailure(error)
  }
  if (data.session) return { user: userFromSession(data.session) }
  return { user: null } // awaiting email confirmation
}

/** Sign in with email + password. */
export async function signInWithPassword({ email, password }) {
  requireConfig()
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  })
  if (error) throw toAuthFailure(error)
  return userFromSession(data.session)
}

/**
 * Sign in with Google via Supabase OAuth (redirect flow).
 *
 * `next` rides back on the callback URL so a user who was deep-linked to a
 * gated page lands there rather than on the dashboard.
 */
export async function signInWithGoogle(next) {
  requireConfig()
  const target = safeNext(next)
  const redirectTo = `${window.location.origin}/login?next=${encodeURIComponent(target)}`
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  })
  if (error) throw toAuthFailure(error)
}

/** Email a password-reset link that returns the user to /reset-password. */
export async function sendPasswordReset(email) {
  requireConfig()
  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    { redirectTo: `${window.location.origin}/reset-password` },
  )
  if (error) throw toAuthFailure(error)
}

/** Re-send the signup confirmation email. */
export async function resendConfirmation(email) {
  requireConfig()
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
    options: { emailRedirectTo: `${window.location.origin}/login` },
  })
  if (error) throw toAuthFailure(error)
}

/** Set a new password for the currently authenticated user. */
export async function updatePassword(newPassword) {
  requireConfig()
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) throw toAuthFailure(error)
}

/**
 * Sign out of this browser.
 *
 * Defaults to `local` because that is what the header's "Sign out" means to a
 * user — killing their session on a phone because they closed a laptop tab
 * would be surprising. Pass 'global' to revoke every refresh token on the
 * account; ResetPassword does exactly that, since a reset may be a response to
 * a compromise and leaving an attacker's token alive would defeat it.
 */
export async function signOut(scope = 'local') {
  clearUser()
  try { await supabase.auth.signOut({ scope }) } catch { /* silent */ }
}

/**
 * How long to wait for `getSession()` before giving up on it.
 *
 * supabase-js puts no deadline on its fetch, so an unreachable host (captive
 * portal, DNS blackhole, a paused project) leaves the promise pending forever
 * — and any screen gating its first paint on the result spins forever with it.
 * Failing at 8s turns that into a form the user can still act on.
 */
const SESSION_TIMEOUT_MS = 8000

/**
 * Resolve the current session on load / after an OAuth redirect.
 *
 * Rejects with AuthError.TIMEOUT rather than hanging; callers that just need
 * to know "signed in or not" should treat a rejection as signed out.
 */
export async function checkSession({ timeoutMs = SESSION_TIMEOUT_MS } = {}) {
  // Signed out, definitively — no point spending the timeout on a host that
  // does not exist.
  if (!isAuthConfigured) { clearUser(); return null }
  let timer
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new AuthFailure(AuthError.TIMEOUT)), timeoutMs)
  })
  let session
  try {
    ({ data: { session } } = await Promise.race([supabase.auth.getSession(), deadline]))
  } finally {
    clearTimeout(timer)
  }
  if (session) return userFromSession(session)
  clearUser()
  return null
}

/** Subscribe to auth state changes. Callback receives a user or null. */
export function onAuthChange(callback) {
  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
    if (session) callback(userFromSession(session))
    else { clearUser(); callback(null) }
  })
  return subscription
}

// ── API authorization ───────────────────────────────────────────────────────

/**
 * Bearer header for backend calls. Reads through `getSession()` so an expired
 * access token is refreshed before the request rather than after a 401.
 * Returns `{}` when signed out, letting callers hit public endpoints unchanged.
 */
export async function authHeaders() {
  if (!isAuthConfigured) return {}
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token
    ? { Authorization: `Bearer ${session.access_token}` }
    : {}
}

// ── profile (public.profiles, RLS-protected) ────────────────────────────────

/** Fetch the signed-in user's profile row. */
export async function getProfile() {
  if (!isAuthConfigured) return null
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, bio, interests, avatar_url, created_at')
    .eq('id', user.id)
    .maybeSingle()
  if (error) throw error
  return data
}

// profiles.interests is bounded by a CHECK constraint in migration 006. These
// limits mirror it so the user gets a message from the form instead of a
// Postgres constraint violation from three layers down.
export const MAX_INTERESTS = 8
export const MAX_INTEREST_LENGTH = 40

/**
 * Tidy a list of interests into what the column will accept: trimmed, no
 * blanks, no case-insensitive duplicates, capped in length and in count.
 */
export function normalizeInterests(list) {
  const seen = new Set()
  const out = []
  for (const raw of Array.isArray(list) ? list : []) {
    const value = String(raw ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_INTEREST_LENGTH)
    if (!value) continue
    const key = value.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(value)
    if (out.length >= MAX_INTERESTS) break
  }
  return out
}

/** Update the signed-in user's profile; keeps the auth metadata + cache in sync. */
export async function updateProfile({ full_name, bio, interests, avatar_url }) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')

  const patch = {}
  if (full_name !== undefined) patch.full_name = full_name
  if (bio !== undefined) patch.bio = bio
  if (interests !== undefined) patch.interests = normalizeInterests(interests)
  if (avatar_url !== undefined) patch.avatar_url = avatar_url

  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', user.id)
    .select()
    .single()
  if (error) throw error

  // Mirror name/avatar into auth metadata so future sessions match.
  const metaPatch = {}
  if (full_name !== undefined) metaPatch.full_name = full_name
  if (avatar_url !== undefined) metaPatch.avatar_url = avatar_url
  if (Object.keys(metaPatch).length) {
    try { await supabase.auth.updateUser({ data: metaPatch }) } catch { /* non-fatal */ }
  }

  // Refresh the synchronous cache.
  const cached = getUser()
  if (cached) {
    const name = full_name ?? cached.name
    saveUser({
      ...cached,
      name,
      initials: initialsOf(name),
      avatar: avatar_url !== undefined ? avatar_url : cached.avatar,
    })
  }
  return data
}

// ── account status (role and suspension) ────────────────────────────────────

/**
 * The caller's own role and suspension state, read from their profile row.
 *
 * Two facts, one query, because the two callers need them together: the app
 * shell asks "is this account suspended?" on every load, and the admin gate
 * asks "is this an admin?" — and an admin is by definition not suspended, so
 * splitting them would mean two round-trips to answer one question.
 *
 * It is not read from the JWT. Supabase can stamp a custom claim, but then a
 * demotion or a suspension only lands when the access token next refreshes,
 * which is up to an hour of an ex-admin still holding the portal. This is one
 * primary-key read and it is right the moment the row changes.
 *
 * NOTHING HERE IS A SECURITY BOUNDARY. It decides what the chrome shows. The
 * database decides what can actually be read: `public.is_admin()` gates every
 * admin policy in migration 0008, and the admin API re-checks on every request.
 * A user who edits this value in devtools gets an empty admin portal.
 *
 * Returns null when signed out or when the profile row is missing — the latter
 * is an account whose signup trigger did not fire, and treating it as "not an
 * admin, not suspended" is right for both callers.
 */
export async function getAccountStatus() {
  if (!isAuthConfigured) return null
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('role, suspended_at, suspended_reason')
    .eq('id', user.id)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return {
    role: data.role || 'learner',
    isAdmin: data.role === 'admin' && !data.suspended_at,
    isSuspended: Boolean(data.suspended_at),
    suspendedAt: data.suspended_at || null,
    suspendedReason: data.suspended_reason || null,
  }
}
