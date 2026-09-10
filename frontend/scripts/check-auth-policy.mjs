/**
 * Guards the pure-logic pieces of the auth flow that are decisions rather than
 * UI: which redirect targets are accepted, which passwords are accepted, and
 * how a provider callback URL is read.
 *
 * Runs under plain node (no test runner), matching check-roster.mjs.
 * Usage: npm run check:auth
 */

import assert from 'node:assert/strict'
import { safeNext } from '../src/lib/redirects.js'
import { validatePassword, strengthScore, MIN_LENGTH, MAX_LENGTH } from '../src/lib/passwordPolicy.js'
import {
  callbackError, hasPendingGrant, withoutCallbackParams,
  OAUTH_CANCELLED, OAUTH_FAILED,
} from '../src/lib/authCallback.js'

let failures = 0
function check(name, fn) {
  try {
    fn()
    console.log(`  ok  ${name}`)
  } catch (err) {
    failures++
    console.error(`  FAIL ${name}\n       ${err.message}`)
  }
}

console.log('\nRedirect targets')

check('keeps an in-app path', () => {
  assert.equal(safeNext('/compiler'), '/compiler')
  assert.equal(safeNext('/lesson/qft?tab=lab'), '/lesson/qft?tab=lab')
})

check('rejects absolute URLs', () => {
  assert.equal(safeNext('https://evil.example/steal'), '/dashboard')
  assert.equal(safeNext('javascript:alert(1)'), '/dashboard')
})

check('rejects protocol-relative URLs', () => {
  assert.equal(safeNext('//evil.example'), '/dashboard')
  assert.equal(safeNext('/\\evil.example'), '/dashboard')
})

check('rejects control-character smuggling', () => {
  assert.equal(safeNext('/\tjavascript:alert(1)'), '/dashboard')
  assert.equal(safeNext('/\nhttps://evil.example'), '/dashboard')
})

check('rejects non-strings and empties', () => {
  for (const bad of [undefined, null, '', 0, {}, []]) {
    assert.equal(safeNext(bad), '/dashboard')
  }
})

check('honours an explicit fallback', () => {
  assert.equal(safeNext('//evil.example', '/learn'), '/learn')
})

console.log('\nPassword policy')

check('accepts a password meeting every rule', () => {
  const r = validatePassword('Entangle7!bell')
  assert.equal(r.ok, true, r.error ?? '')
  assert.equal(r.error, null)
})

check(`rejects anything under ${MIN_LENGTH} characters`, () => {
  assert.equal(validatePassword('Ab3!xy').ok, false)
  // The old policy accepted this; it must not any more.
  assert.equal(validatePassword('abc123').ok, false)
})

check(`rejects over ${MAX_LENGTH} characters (bcrypt truncates silently)`, () => {
  const tooLong = 'Aa1!'.repeat(20) // 80 chars
  const r = validatePassword(tooLong)
  assert.equal(r.ok, false)
  assert.match(r.error, /or fewer/)
})

check('rejects a password missing a character class', () => {
  assert.equal(validatePassword('entanglement').ok, false)   // no digit/symbol
  assert.equal(validatePassword('1234567890123').ok, false)  // no letter
})

check('rejects predictable passwords that satisfy every class rule', () => {
  // Each of these passes length + letter + number + symbol/mixed-case and is
  // still among the first things an attacker tries.
  for (const bad of ['Password123!', 'P@ssw0rd2024', 'Letmein123!', 'Qwerty12345!', 'Quantum123!']) {
    assert.equal(validatePassword(bad).ok, false, `${bad} should be rejected`)
  }
})

check('does not reject a passphrase that merely contains a common word', () => {
  // The core-word check must match the whole normalised password, not a
  // substring, or it would reject far too much.
  assert.equal(validatePassword('MyDragonflyRuns7!').ok, true)
})

check('rejects a password containing the email local-part', () => {
  const r = validatePassword('janakiram2008!X', { email: 'janakiram@example.com' })
  assert.equal(r.ok, false)
  assert.match(r.error, /email/)
})

check('short local-parts do not trigger the email rule', () => {
  // A 2-char local part would otherwise reject far too much.
  assert.equal(validatePassword('Entangle7!bell', { email: 'jv@example.com' }).ok, true)
})

check('strength score is monotonic and bounded', () => {
  assert.equal(strengthScore(''), 0)
  assert.ok(strengthScore('abc') <= 2)
  assert.ok(strengthScore('Entangle7!bell') >= 3)
  assert.ok(strengthScore('Entangle7!bellSuperposition') <= 4)
})

check('the meter never flatters a password the form will reject', () => {
  // Every class rule satisfied and 16+ chars, so the raw score would top out
  // — but it is predictable, so the meter must not read "Strong".
  assert.ok(strengthScore('Password12345678!') <= 2)
  // Same for the email rule, which only applies when the option is passed.
  const opts = { email: 'janakiram@example.com' }
  assert.ok(strengthScore('janakiram2008!Xy', opts) <= 2)
  assert.ok(strengthScore('janakiram2008!Xy') > 2, 'unchanged without the email')
})

console.log('\nCallback URLs')

check('reports nothing for an ordinary /login visit', () => {
  assert.equal(callbackError('', ''), null)
  assert.equal(callbackError('?next=%2Fcompiler', ''), null)
})

check('reads a cancelled consent screen as cancelled, not broken', () => {
  const r = callbackError('?error=access_denied&error_description=The+user+denied', '')
  assert.equal(r.reason, OAUTH_CANCELLED)
  assert.equal(r.description, 'The user denied')
})

check('treats any other provider error as a failure', () => {
  assert.equal(callbackError('?error=server_error', '').reason, OAUTH_FAILED)
  assert.equal(callbackError('?error_code=validation_failed', '').reason, OAUTH_FAILED)
})

check('reads errors out of the hash for implicit-flow links', () => {
  assert.equal(callbackError('', '#error=access_denied&error_code=access_denied').reason, OAUTH_CANCELLED)
})

check('a pending grant is a credential and nothing else', () => {
  assert.equal(hasPendingGrant('?code=abc123', ''), true)
  assert.equal(hasPendingGrant('?token_hash=abc123', ''), true)
  assert.equal(hasPendingGrant('', '#access_token=abc123'), true)
  assert.equal(hasPendingGrant('?next=%2Fdashboard', ''), false)
  // An error settles it: there is no exchange left to wait for.
  assert.equal(hasPendingGrant('?code=abc&error=access_denied', ''), false)
})

check('stripping callback params keeps the destination', () => {
  const { search, hash } = withoutCallbackParams(
    '?next=%2Fcompiler&error=access_denied&error_description=nope&state=xyz',
    '#access_token=abc&error=access_denied',
  )
  assert.equal(search, '?next=%2Fcompiler')
  assert.equal(hash, '#access_token=abc')
  assert.deepEqual(withoutCallbackParams('?error=server_error', ''), { search: '', hash: '' })
})

if (failures) {
  console.error(`\n${failures} check(s) failed.\n`)
  process.exit(1)
}
console.log('\nAll auth policy checks passed.\n')
