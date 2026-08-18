/**
 * Password policy — shared by signup and password reset so the two screens
 * cannot drift apart.
 *
 * This is a *usability* check, not a security boundary: Supabase enforces the
 * real minimum server-side (Dashboard → Authentication → Policies, where
 * "leaked password protection" should also be on). Validating here just avoids
 * a pointless round-trip and gives the user actionable feedback.
 */

export const MIN_LENGTH = 10
// bcrypt only hashes the first 72 *bytes*; anything past that is silently
// ignored, so reject it rather than accept a password that is quietly truncated.
export const MAX_LENGTH = 72

/*
 * Base words behind the overwhelming majority of predictable passwords.
 *
 * Matching on exact strings is close to useless — "Password123!" satisfies
 * every character-class rule and is still the first thing an attacker tries.
 * So the candidate is normalised first (leet substitutions reversed, then
 * everything but letters dropped) and the *core word* is what gets compared.
 * That catches P@ssw0rd, Password123!, and qwerty!2345 with one entry each.
 *
 * This is a cheap local heuristic, not a breach corpus. Turn on Supabase's
 * leaked-password protection (Dashboard → Authentication → Policies) for the
 * real HaveIBeenPwned check — it runs server-side, where it cannot be skipped.
 */
const COMMON_CORES = new Set([
  'password', 'pass', 'passwd', 'qwerty', 'qwertyuiop', 'asdfgh', 'zxcvbn',
  'letmein', 'iloveyou', 'welcome', 'admin', 'administrator', 'root',
  'changeme', 'default', 'secret', 'login', 'user', 'test', 'guest',
  'monkey', 'dragon', 'sunshine', 'princess', 'football', 'baseball',
  'superman', 'batman', 'master', 'shadow', 'michael', 'jordan',
  'quantum', 'qubit', 'entangle', 'codebook', 'qualium',
])

const LEET = { '@': 'a', '4': 'a', '8': 'b', '3': 'e', '1': 'l', '!': 'i', '0': 'o', '$': 's', '5': 's', '7': 't', '+': 't' }

const lettersOnly = s => s.replace(/[^a-z]/g, '')
const unleet = s => s.replace(/[@48310!$5+7]/g, ch => LEET[ch] ?? ch)

/**
 * Candidate cores, because the two substitutions conflict: appended digits
 * ("Password123") must be *dropped*, while embedded ones ("P@ssw0rd") must be
 * *translated*. Translating a suffix corrupts the word ("P@ssw0rd2024" would
 * unleet to "passwordoa"), so the decorated tail is trimmed before unleeting
 * as a third candidate. Any match is a rejection.
 */
function coreWords(password) {
  const lower = password.toLowerCase()
  const trimmed = lower.replace(/[^a-z@$+!]+$/, '')
  return [
    lettersOnly(lower),
    lettersOnly(unleet(lower)),
    lettersOnly(unleet(trimmed)),
  ]
}

function isPredictable(password) {
  if (coreWords(password).some(core => core.length >= 3 && COMMON_CORES.has(core))) return true
  // A pure digit or single-character run has no core word to catch.
  if (/^\d+$/.test(password)) return true
  if (/^(.)\1+$/.test(password)) return true
  // Straight keyboard/alphabet runs, in either direction.
  const runs = ['abcdefghijklmnopqrstuvwxyz', '01234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm']
  const lower = password.toLowerCase()
  return runs.some(run => {
    if (lower.length < 6) return false
    return run.includes(lower) || [...run].reverse().join('').includes(lower)
  })
}

/** Rules shown to the user before they type, and checked off as they do. */
export const RULES = [
  { id: 'length', label: `At least ${MIN_LENGTH} characters`, test: p => p.length >= MIN_LENGTH },
  { id: 'letter', label: 'A letter', test: p => /\p{L}/u.test(p) },
  { id: 'number', label: 'A number', test: p => /\d/.test(p) },
  { id: 'symbol', label: 'A symbol or a second letter case', test: p => /[^\p{L}\d]/u.test(p) || (/\p{Ll}/u.test(p) && /\p{Lu}/u.test(p)) },
]

/**
 * Validate a candidate password.
 * @returns {{ ok: boolean, error: string|null, met: Set<string> }}
 */
export function validatePassword(password, { email } = {}) {
  const met = new Set(RULES.filter(r => r.test(password)).map(r => r.id))

  let error = null
  if (password.length > MAX_LENGTH) {
    error = `Password must be ${MAX_LENGTH} characters or fewer`
  } else if (met.size < RULES.length) {
    error = `Password must be at least ${MIN_LENGTH} characters and include a letter, a number, and a symbol or mixed case`
  } else if (isPredictable(password)) {
    error = 'That password is too predictable — pick something less guessable'
  } else if (email) {
    const local = email.split('@')[0]?.toLowerCase()
    if (local && local.length >= 3 && password.toLowerCase().includes(local)) {
      error = 'Password must not contain your email address'
    }
  }

  return { ok: error === null, error, met }
}

/**
 * 0–4 coarse strength score, for the meter only. Never gates submission.
 *
 * Takes the same options as validatePassword: a meter reading "Strong" for a
 * password the submit handler is about to reject reads as a bug, so anything
 * that fails validation outright is capped below the top of the scale.
 */
export function strengthScore(password, options = {}) {
  if (!password) return 0
  const { met, ok } = validatePassword(password, options)
  let score = met.size
  if (password.length >= 16) score = Math.min(4, score + 1)
  // Caps come last, so a long-but-rejected password cannot bonus past them.
  if (password.length < MIN_LENGTH) score = Math.min(score, 2)
  if (!ok) score = Math.min(score, 2)
  return score
}

export const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong']
