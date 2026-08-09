/**
 * Guards the two pure-logic pieces of the auth flow that are security
 * decisions rather than UI: which redirect targets are accepted, and which
 * passwords are accepted.
 *
 * Runs under plain node (no test runner), matching check-roster.mjs.
 * Usage: npm run check:auth
 */

import assert from 'node:assert/strict'
import { safeNext } from '../src/lib/redirects.js'
import { validatePassword, strengthScore, MIN_LENGTH, MAX_LENGTH } from '../src/lib/passwordPolicy.js'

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

if (failures) {
  console.error(`\n${failures} check(s) failed.\n`)
  process.exit(1)
}
console.log('\nAll auth policy checks passed.\n')
