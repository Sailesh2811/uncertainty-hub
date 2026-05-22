/**
 * Auth — localStorage-based user session.
 * Stores user profile (name, email) locally.
 * No real backend — this is a client-side learning platform.
 */

const STORAGE_KEY = 'quantum-codebook-user'

export function getUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function signIn({ name, email }) {
  const user = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    initials: name.trim().split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2),
    signedInAt: Date.now(),
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  return user
}

export function signOut() {
  localStorage.removeItem(STORAGE_KEY)
}
