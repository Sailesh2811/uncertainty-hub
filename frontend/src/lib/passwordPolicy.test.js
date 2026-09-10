/**
 * The signup/reset password policy.
 *
 * The module is explicit that it is a usability check, not a security
 * boundary — Supabase enforces the real rules server-side. What these tests
 * protect is the part that *is* this module's job: that the rule checklist,
 * the error message and the strength meter all agree with each other. A meter
 * reading "Strong" for a password the submit handler then rejects is the
 * failure mode users report as "the form is broken".
 */

import { describe, expect, it } from 'vitest'
import {
  MAX_LENGTH,
  MIN_LENGTH,
  RULES,
  STRENGTH_LABELS,
  strengthScore,
  validatePassword,
} from './passwordPolicy.js'

// Passes every rule and is not in the predictable list.
const GOOD = 'Trellis-Vault-92'

describe('the rule checklist', () => {
  it('accepts a password that satisfies every rule', () => {
    const { ok, error, met } = validatePassword(GOOD)

    expect(ok).toBe(true)
    expect(error).toBeNull()
    expect(met.size).toBe(RULES.length)
  })

  it('reports exactly which rules a partial password met', () => {
    // The signup form ticks these off live, so a wrong id silently freezes a
    // row of the checklist.
    const { met } = validatePassword('short1')

    expect([...met].sort()).toEqual(['letter', 'number'])
  })

  it('accepts mixed case in place of a symbol', () => {
    expect(validatePassword('TrellisVault92').ok).toBe(true)
  })

  it('accepts a symbol in place of mixed case', () => {
    expect(validatePassword('trellis-vault-92').ok).toBe(true)
  })

  it('rejects an all-lowercase password with no symbol', () => {
    const { ok, met } = validatePassword('trellisvault92')

    expect(ok).toBe(false)
    expect(met.has('symbol')).toBe(false)
  })

  it('counts a non-ASCII letter as a letter', () => {
    // The rule uses \p{L}, so a name-based password in another script must not
    // be told it contains no letters.
    expect(validatePassword('Ωμέγα-Σειρά-92').ok).toBe(true)
  })
})

describe('length', () => {
  it(`rejects anything under ${MIN_LENGTH} characters`, () => {
    expect(validatePassword('Ab1!x').ok).toBe(false)
  })

  it('accepts exactly the minimum', () => {
    const atMinimum = 'Trellis9!'.padEnd(MIN_LENGTH, 'z')
    expect(atMinimum.length).toBe(MIN_LENGTH)
    expect(validatePassword(atMinimum).ok).toBe(true)
  })

  it('rejects past the bcrypt limit rather than accepting a truncated password', () => {
    // bcrypt hashes only the first 72 bytes; accepting more would let a user
    // set a password whose tail is silently ignored at sign-in.
    const tooLong = `Trellis9!${'z'.repeat(MAX_LENGTH)}`
    const { ok, error } = validatePassword(tooLong)

    expect(ok).toBe(false)
    expect(error).toMatch(new RegExp(String(MAX_LENGTH)))
  })

  it('accepts exactly the maximum', () => {
    const atMaximum = 'Trellis9!'.padEnd(MAX_LENGTH, 'z')
    expect(atMaximum.length).toBe(MAX_LENGTH)
    expect(validatePassword(atMaximum).ok).toBe(true)
  })
})

describe('predictable passwords', () => {
  it.each([
    ['Password123!', 'appended digits do not disguise the word'],
    ['P@ssw0rd2024', 'leet substitutions do not either'],
    ['Qwerty!2345', 'a keyboard run is not a password'],
    ['Quantum--92!', 'the product name is the first thing anyone tries'],
  ])('rejects %s — %s', password => {
    const { ok, error } = validatePassword(password)

    expect(ok).toBe(false)
    expect(error).toMatch(/predictable/)
  })

  it('catches only a single core word, not a phrase built from two', () => {
    // Documenting the limit rather than pretending it is not there:
    // "quantumcodebook" is not in COMMON_CORES, so the heuristic lets it
    // through. Supabase's leaked-password protection is what catches this
    // class; this list only covers the single-word cases.
    expect(validatePassword('Quantum-Codebook1').ok).toBe(true)
  })

  it('rejects a decorated keyboard run through the core-word list, not the run check', () => {
    // Worth being precise about, because it is easy to assume otherwise: the
    // straight-run / all-digits / single-repeat branches of isPredictable only
    // fire when the password is *nothing but* the run, and such a password has
    // already failed the letter/number/symbol rules by then. Everything real
    // that gets caught here is caught by COMMON_CORES.
    expect(validatePassword('Qwerty!2345').error).toMatch(/predictable/)
    expect(validatePassword('asdfghjkl').error).not.toMatch(/predictable/)
  })

  it('does not reject a strong password that merely contains a common word', () => {
    // The heuristic normalises to a *core word*; a longer passphrase built
    // around one is not the same thing as the word itself.
    expect(validatePassword('Admin-Trellis-Vault-92').ok).toBe(true)
  })
})

describe('the email check', () => {
  it('rejects a password containing the local part of the email', () => {
    const { ok, error } = validatePassword('Janakiram-92!x', { email: 'janakiram@example.com' })

    expect(ok).toBe(false)
    expect(error).toMatch(/email/)
  })

  it('ignores case when comparing', () => {
    expect(validatePassword('JANAKIRAM-92!x', { email: 'janakiram@example.com' }).ok).toBe(false)
  })

  it('does not reject on a two-character local part', () => {
    // "jo" would match half the dictionary; the floor keeps the rule useful.
    expect(validatePassword(GOOD, { email: 'jo@example.com' }).ok).toBe(true)
  })

  it('ignores the domain', () => {
    expect(validatePassword('Example-Vault-92', { email: 'janakiram@example.com' }).ok).toBe(true)
  })

  it('works with no email supplied at all', () => {
    // The reset screen has no email in hand.
    expect(validatePassword(GOOD).ok).toBe(true)
    expect(validatePassword(GOOD, {}).ok).toBe(true)
  })
})

describe('strengthScore', () => {
  it('scores an empty password at zero', () => {
    expect(strengthScore('')).toBe(0)
  })

  it('stays within the label range', () => {
    for (const password of ['', 'a', 'abc123', GOOD, `${GOOD}-and-more-besides`]) {
      const score = strengthScore(password)
      expect(score).toBeGreaterThanOrEqual(0)
      expect(score).toBeLessThan(STRENGTH_LABELS.length)
    }
  })

  it('never reads above "Fair" for a password the form will reject', () => {
    // The contract the module states: the meter must not promise a password
    // the submit handler is about to refuse.
    for (const rejected of ['Password123!', 'short1', 'Qwerty!2345']) {
      expect(validatePassword(rejected).ok).toBe(false)
      expect(strengthScore(rejected)).toBeLessThanOrEqual(2)
    }
  })

  it('reads "Strong" for any valid password, long or merely long enough', () => {
    // The four rules already saturate the scale, so the >= 16 bonus can only
    // ever fire on a password that some other cap has already pulled down.
    // The meter is therefore binary in practice: rejected reads at most Fair,
    // accepted reads Strong.
    expect(strengthScore('Trellis-V9!')).toBe(4)
    expect(strengthScore('Trellis-Vault-92-Harbour')).toBe(4)
  })

  it('tops out at 4 rather than running past the label list', () => {
    expect(strengthScore('Trellis-Vault-92-Harbour-Lantern')).toBe(4)
    expect(STRENGTH_LABELS[4]).toBe('Strong')
  })

  it('applies the email option the same way validation does', () => {
    const options = { email: 'janakiram@example.com' }
    expect(validatePassword('Janakiram-92!x', options).ok).toBe(false)
    expect(strengthScore('Janakiram-92!x', options)).toBeLessThanOrEqual(2)
  })
})
