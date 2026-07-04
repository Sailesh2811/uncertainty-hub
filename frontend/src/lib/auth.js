/**
 * Auth — real Supabase authentication.
 *
 * Email/password + Google OAuth, backed by Supabase Auth (secure password
 * hashing, sessions, password reset). A lightweight copy of the signed-in
 * user is mirrored to localStorage so the UI can render an initial value
 * synchronously before the async session check resolves.
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://ijvdvtdcyanoroeysaxt.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_XngStRQ2gbe6eVBZUqPsIQ_DBsDkI0l'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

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

// ── auth actions ────────────────────────────────────────────────────────────

/** Create a new account with email + password. Returns a user (session) when
 *  email confirmation is disabled, or null when a confirmation email was sent. */
export async function signUpWithPassword({ email, password, fullName }) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: { data: { full_name: (fullName || '').trim() } },
  })
  if (error) throw error
  if (data.session) return userFromSession(data.session)
  return null // awaiting email confirmation
}

/** Sign in with email + password. */
export async function signInWithPassword({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  })
  if (error) throw error
  return userFromSession(data.session)
}

/** Sign in with Google via Supabase OAuth (redirect flow). */
export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin },
  })
  if (error) throw error
}

/** Email a password-reset link that returns the user to /reset-password. */
export async function sendPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    { redirectTo: `${window.location.origin}/reset-password` },
  )
  if (error) throw error
}

/** Set a new password for the currently authenticated user. */
export async function updatePassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) throw error
}

/** Sign out and clear the local cache. */
export async function signOut() {
  clearUser()
  try { await supabase.auth.signOut() } catch { /* silent */ }
}

/** Resolve the current session on load / after an OAuth redirect. */
export async function checkSession() {
  const { data: { session } } = await supabase.auth.getSession()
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

// ── profile (public.profiles, RLS-protected) ────────────────────────────────

/** Fetch the signed-in user's profile row. */
export async function getProfile() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, bio, avatar_url, created_at')
    .eq('id', user.id)
    .maybeSingle()
  if (error) throw error
  return data
}

/** Update the signed-in user's profile; keeps the auth metadata + cache in sync. */
export async function updateProfile({ full_name, bio, avatar_url }) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')

  const patch = {}
  if (full_name !== undefined) patch.full_name = full_name
  if (bio !== undefined) patch.bio = bio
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
