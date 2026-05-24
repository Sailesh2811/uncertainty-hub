/**
 * Auth — Supabase Google OAuth + localStorage fallback.
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://pavavwmzrdpneohmzvum.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_8ruW5kbIVW8jlxteOdjBkA_M1kTFMkn'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

const STORAGE_KEY = 'quantum-codebook-user'

/** Get stored user from localStorage */
export function getUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/** Save user to localStorage */
function saveUser(user) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  return user
}

/** Build user object from Supabase session */
function userFromSession(session) {
  const meta = session.user.user_metadata
  const email = session.user.email
  const name = meta?.full_name || meta?.name || email.split('@')[0]
  const avatar = meta?.avatar_url || null

  return saveUser({
    name,
    email,
    initials: name.split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2),
    avatar,
    provider: 'google',
    signedInAt: Date.now(),
  })
}

/** Sign in with name + email (local, no password) */
export function signIn({ name, email }) {
  return saveUser({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    initials: name.trim().split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2),
    avatar: null,
    provider: 'local',
    signedInAt: Date.now(),
  })
}

/** Sign in with Google via Supabase OAuth */
export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  })
  if (error) throw error
}

/** Sign out */
export async function signOut() {
  localStorage.removeItem(STORAGE_KEY)
  try {
    await supabase.auth.signOut()
  } catch { /* silent */ }
}

/** Check for existing Supabase session (on page load / after redirect) */
export async function checkSession() {
  const { data: { session } } = await supabase.auth.getSession()
  if (session) {
    return userFromSession(session)
  }
  return getUser() // fall back to localStorage
}

/** Listen for auth state changes */
export function onAuthChange(callback) {
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' && session) {
      const user = userFromSession(session)
      callback(user)
    } else if (event === 'SIGNED_OUT') {
      localStorage.removeItem(STORAGE_KEY)
      callback(null)
    }
  })
  return subscription
}
