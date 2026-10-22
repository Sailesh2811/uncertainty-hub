// The distance 3 rotated surface code, decoded by lookup table.
//
// The lattice is the chapter's own (components/chapters/figures/surfaceCode.js):
// nine data qubits, four X-type and four Z-type checks, two of each weight 2
// on the boundary. This module adds only what the lab needs on top of it.
//
//   * A decoder. The code is CSS, so X errors and Z errors are decoded
//     separately: the four Z-type checks see the X part of an error, the four
//     X-type checks see the Z part. Each side has 2^4 = 16 syndromes, and the
//     table maps each one to the lowest-weight pattern of flips that produces
//     it, found by trying all 2^9 patterns. A Y error is an X and a Z on the
//     same qubit, so it is fixed by both halves. Ties are broken by the
//     smallest bitmask, so the table is deterministic.
//   * A logical test. After correction the residual (error times correction)
//     has a silent syndrome, so it is either a stabiliser, which does nothing,
//     or a logical operator. Its X part is a logical X exactly when it
//     overlaps the logical Z (a column) an odd number of times, and its Z part
//     is a logical Z exactly when it overlaps the logical X (a row) oddly.
//
// Plain voice: strings here reach the page, so no em dashes.

import {
  N,
  STABILISERS,
  LOGICAL_X_OPTIONS,
  LOGICAL_Z_OPTIONS,
} from '../../components/chapters/figures/surfaceCode.js'

export { N }

export const PAULI_CYCLE = ['I', 'X', 'Z', 'Y']

/** The checks of each type, in the chapter's ANCILLAS order. */
export const Z_CHECKS = STABILISERS.filter((s) => s.type === 'Z')
export const X_CHECKS = STABILISERS.filter((s) => s.type === 'X')

const LOGICAL_X_ROW = LOGICAL_X_OPTIONS[0].qubits // top row, X on each
const LOGICAL_Z_COL = LOGICAL_Z_OPTIONS[0].qubits // left column, Z on each

const popcount = (m) => {
  let c = 0
  for (let x = m; x; x &= x - 1) c += 1
  return c
}

const maskOf = (qubits) => qubits.reduce((m, q) => m | (1 << q), 0)

/** Syndrome bits (one per check, in order) that a set of flips lights up. */
function syndromeBits(checks, flipMask) {
  return checks.map((c) => popcount(maskOf(c.qubits) & flipMask) % 2)
}

const keyOf = (bits) => bits.join('')

/**
 * The lookup table for one side: syndrome string -> lowest-weight flip mask.
 * Built once, by brute force, because 512 patterns is nothing.
 */
function buildTable(checks) {
  const table = new Map()
  for (let mask = 0; mask < 1 << N; mask += 1) {
    const key = keyOf(syndromeBits(checks, mask))
    const best = table.get(key)
    if (best === undefined || popcount(mask) < popcount(best)) table.set(key, mask)
  }
  return table
}

/** X flips are seen by Z checks; Z flips are seen by X checks. */
export const X_TABLE = buildTable(Z_CHECKS)
export const Z_TABLE = buildTable(X_CHECKS)

/** Split a length 9 Pauli array into its X mask and its Z mask. */
export function masksOf(paulis) {
  let x = 0
  let z = 0
  paulis.forEach((p, q) => {
    if (p === 'X' || p === 'Y') x |= 1 << q
    if (p === 'Z' || p === 'Y') z |= 1 << q
  })
  return { x, z }
}

/** Join an X mask and a Z mask back into a length 9 Pauli array. */
export function paulisOf(x, z) {
  return Array.from({ length: N }, (_, q) => {
    const hx = (x >> q) & 1
    const hz = (z >> q) & 1
    if (hx && hz) return 'Y'
    if (hx) return 'X'
    if (hz) return 'Z'
    return 'I'
  })
}

/**
 * Which of the eight checks fire, as a set of check ids. A check fires when
 * it anticommutes with the error: a Z check on an odd number of X or Y, an X
 * check on an odd number of Z or Y.
 */
export function firedChecks(paulis) {
  const { x, z } = masksOf(paulis)
  const fired = new Set()
  const zBits = syndromeBits(Z_CHECKS, x)
  const xBits = syndromeBits(X_CHECKS, z)
  Z_CHECKS.forEach((c, i) => { if (zBits[i]) fired.add(c.id) })
  X_CHECKS.forEach((c, i) => { if (xBits[i]) fired.add(c.id) })
  return fired
}

/**
 * Decode an error and report what happened.
 *
 * Returns the correction the table proposes, the residual after applying
 * it, and whether that residual is a logical X, a logical Z, both (a logical
 * Y) or nothing at all.
 */
export function decode(paulis) {
  const { x, z } = masksOf(paulis)
  const cx = X_TABLE.get(keyOf(syndromeBits(Z_CHECKS, x)))
  const cz = Z_TABLE.get(keyOf(syndromeBits(X_CHECKS, z)))
  const rx = x ^ cx
  const rz = z ^ cz
  const logicalX = popcount(rx & maskOf(LOGICAL_Z_COL)) % 2 === 1
  const logicalZ = popcount(rz & maskOf(LOGICAL_X_ROW)) % 2 === 1
  const residual = paulisOf(rx, rz)
  const residualSilent = syndromeBits(Z_CHECKS, rx).every((b) => b === 0)
    && syndromeBits(X_CHECKS, rz).every((b) => b === 0)
  return {
    correction: paulisOf(cx, cz),
    residual,
    residualSilent,
    logicalX,
    logicalZ,
    logical: logicalX || logicalZ,
    verdict: logicalX && logicalZ ? 'Y' : logicalX ? 'X' : logicalZ ? 'Z' : null,
  }
}

/** Number of non-identity Paulis in an error. */
export function weightOf(paulis) {
  return paulis.filter((p) => p !== 'I').length
}

/**
 * Over every error of a given weight with Paulis drawn from `alphabet`,
 * how many does the table decode without a logical error? Used by the lab
 * to state, rather than claim, what distance 3 buys.
 */
export function decodeCensus(weight, alphabet = ['X']) {
  let total = 0
  let ok = 0
  const walk = (start, chosen) => {
    if (chosen.length === weight) {
      const combos = alphabet.length ** weight
      for (let k = 0; k < combos; k += 1) {
        const paulis = new Array(N).fill('I')
        let rest = k
        chosen.forEach((q) => {
          paulis[q] = alphabet[rest % alphabet.length]
          rest = Math.floor(rest / alphabet.length)
        })
        total += 1
        if (!decode(paulis).logical) ok += 1
      }
      return
    }
    for (let q = start; q < N; q += 1) walk(q + 1, [...chosen, q])
  }
  walk(0, [])
  return { total, ok }
}
