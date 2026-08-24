/**
 * @vitest-environment jsdom
 *
 * Interest-list normalisation.
 *
 * profiles.interests carries a CHECK constraint (migration 006): at most 12
 * entries, each 1-40 characters. This function is what keeps the form from
 * handing Postgres something it will reject — a constraint violation surfaces
 * three layers away from the input that caused it, with a message no user
 * should ever see.
 */

import { describe, expect, it, vi } from 'vitest'

// auth.js builds a Supabase client at module load; the test only needs the
// pure helper next to it.
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ auth: { getUser: vi.fn(), getSession: vi.fn() } }),
}))

const { MAX_INTERESTS, MAX_INTEREST_LENGTH, normalizeInterests } =
  await import('./auth.js')

describe('normalizeInterests', () => {
  it('keeps a clean list unchanged', () => {
    expect(normalizeInterests(['Error correction', 'Cryptography']))
      .toEqual(['Error correction', 'Cryptography'])
  })

  it('trims and collapses whitespace', () => {
    expect(normalizeInterests(['  Quantum   machine  learning ']))
      .toEqual(['Quantum machine learning'])
  })

  it('drops blanks rather than storing an empty tag', () => {
    // The column's CHECK requires length >= 1, so an empty string is a
    // constraint violation, not a harmless no-op.
    expect(normalizeInterests(['', '   ', 'Hardware'])).toEqual(['Hardware'])
  })

  it('removes duplicates case-insensitively', () => {
    expect(normalizeInterests(['Hardware', 'hardware', 'HARDWARE']))
      .toEqual(['Hardware'])
  })

  it('keeps the first spelling of a duplicate', () => {
    expect(normalizeInterests(['Qubits', 'QUBITS'])).toEqual(['Qubits'])
  })

  it('truncates an over-long entry instead of letting the insert fail', () => {
    const [only] = normalizeInterests(['x'.repeat(200)])
    expect(only).toHaveLength(MAX_INTEREST_LENGTH)
  })

  it('caps the count', () => {
    const many = Array.from({ length: 30 }, (_, i) => `Topic ${i}`)
    expect(normalizeInterests(many)).toHaveLength(MAX_INTERESTS)
  })

  it('stays inside the database constraint at every limit', () => {
    // The UI cap is deliberately below the column's 12, leaving headroom.
    expect(MAX_INTERESTS).toBeLessThanOrEqual(12)
    expect(MAX_INTEREST_LENGTH).toBeLessThanOrEqual(40)
  })

  it('handles non-array and nullish input without throwing', () => {
    // The profile column is nullable and an older row may have no value.
    expect(normalizeInterests(undefined)).toEqual([])
    expect(normalizeInterests(null)).toEqual([])
    expect(normalizeInterests('not a list')).toEqual([])
  })

  it('coerces non-string entries rather than storing them raw', () => {
    expect(normalizeInterests([42, null, undefined, 'Optics']))
      .toEqual(['42', 'Optics'])
  })
})
