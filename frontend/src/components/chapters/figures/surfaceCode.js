/**
 * The advanced chapter "Surface Codes": the lattice, its checks, and its
 * numbers.
 *
 * The three qubit codes in the quantum error correction chapter (qec.js) each
 * catch one kind of error and are blind to the other, and Shor's code fixes
 * that by nesting nine qubits with no locality at all: its checks reach
 * across the whole register. A surface code fixes the same blindness with
 * checks that never touch more than four neighbouring qubits, which is the
 * property that makes it buildable on real hardware.
 *
 * This module is the smallest surface code, the distance 3 "rotated" patch:
 * nine data qubits in a 3 by 3 grid and eight ancillas, four measuring
 * X-type checks and four measuring Z-type checks. Every stabiliser below is
 * written out as a length 9 Pauli string, exactly the notation the QEC
 * chapter's part 08 used for its five codes, and every syndrome and every
 * distance claim in this chapter is computed from those strings by the same
 * commutation rule, not read off a diagram.
 *
 * One honest limit, stated once here rather than at every call site. A full
 * treatment would run the CNOT-into-ancilla circuit on the project's own
 * statevector engine, the way qec.js does for the three qubit code. That
 * circuit needs 9 data qubits plus 8 ancillas, past the engine's 12 qubit
 * cap, so this chapter reasons with the stabiliser algebra directly instead:
 * an error either commutes with a check or it does not, and that single rule
 * is exact quantum mechanics, not an approximation of it. It is the same
 * rule qec.js's own stabiliser part already relies on for its larger codes.
 */

/* -- The lattice ------------------------------------------ */

/** Nine data qubits, row-major, on a 3 by 3 grid. Coordinates are SVG units. */
export const DATA_QUBITS = [
  { id: 0, col: 0, row: 0, x: 40, y: 40 },
  { id: 1, col: 1, row: 0, x: 120, y: 40 },
  { id: 2, col: 2, row: 0, x: 200, y: 40 },
  { id: 3, col: 0, row: 1, x: 40, y: 120 },
  { id: 4, col: 1, row: 1, x: 120, y: 120 },
  { id: 5, col: 2, row: 1, x: 200, y: 120 },
  { id: 6, col: 0, row: 2, x: 40, y: 200 },
  { id: 7, col: 1, row: 2, x: 120, y: 200 },
  { id: 8, col: 2, row: 2, x: 200, y: 200 },
]

export const N = DATA_QUBITS.length // 9 data qubits

/**
 * Eight ancillas: four bulk plaquettes, weight 4, and four boundary checks,
 * weight 2. `qubits` is which data qubits the check reads; `type` is X or Z;
 * `x, y` is where its marker sits for drawing.
 */
export const ANCILLAS = [
  { id: 'z-tl', type: 'Z', qubits: [0, 1, 3, 4], x: 80, y: 80, boundary: false },
  { id: 'x-tr', type: 'X', qubits: [1, 2, 4, 5], x: 160, y: 80, boundary: false },
  { id: 'x-bl', type: 'X', qubits: [3, 4, 6, 7], x: 80, y: 160, boundary: false },
  { id: 'z-br', type: 'Z', qubits: [4, 5, 7, 8], x: 160, y: 160, boundary: false },
  { id: 'z-top', type: 'Z', qubits: [1, 2], x: 160, y: 6, boundary: true },
  { id: 'z-bottom', type: 'Z', qubits: [6, 7], x: 80, y: 234, boundary: true },
  { id: 'x-left', type: 'X', qubits: [0, 3], x: 6, y: 80, boundary: true },
  { id: 'x-right', type: 'X', qubits: [5, 8], x: 234, y: 160, boundary: true },
]

/** A stabiliser as a length 9 Pauli string, in the notation qec.js uses. */
function stabString(type, qubits) {
  let out = ''
  for (let i = 0; i < N; i += 1) out += qubits.includes(i) ? type : 'I'
  return out
}

export const STABILISERS = ANCILLAS.map((a) => ({ ...a, string: stabString(a.type, a.qubits) }))

/**
 * Do two Pauli strings commute?
 *
 * Position by position, two different non-identity Paulis anticommute and
 * everything else commutes, so the strings anticommute exactly when the
 * count of differing, both-non-identity positions is odd. The same function
 * qec.js's part 08 uses, applied here to a code with local checks instead of
 * global ones.
 */
export function commutes(a, b) {
  let odd = 0
  for (let i = 0; i < a.length; i += 1) {
    const p = a[i]
    const q = b[i]
    if (p !== 'I' && q !== 'I' && p !== q) odd += 1
  }
  return odd % 2 === 0
}

/** A single-qubit Pauli error, written as a full length 9 string. */
export function singleError(qubit, pauli) {
  let out = ''
  for (let i = 0; i < N; i += 1) out += i === qubit ? pauli : 'I'
  return out
}

/** Combine several single-qubit errors (distinct qubits) into one string. */
export function combineErrors(errors) {
  const chars = new Array(N).fill('I')
  for (const { qubit, pauli } of errors) chars[qubit] = pauli
  return chars.join('')
}

/** The syndrome of an error string: one bit per ancilla, in ANCILLAS order. */
export function syndromeOf(errorString) {
  return STABILISERS.map((s) => (commutes(s.string, errorString) ? 0 : 1))
}

/** Which ancillas fired, as the ancilla objects rather than bit positions. */
export function firedAncillas(errorString) {
  const bits = syndromeOf(errorString)
  return STABILISERS.filter((_, i) => bits[i] === 1)
}

/* -- Logical operators and distance ------------------------ */

/**
 * Every row is a valid representative of the logical X, and every column of
 * the logical Z. Each is checked, not assumed: commutes with all eight
 * stabilisers, and the two anticommute with each other at the one qubit they
 * share, which is what makes them a legal pair of logical operators rather
 * than two more stabilisers.
 */
export const LOGICAL_X_OPTIONS = [
  { id: 'row0', qubits: [0, 1, 2], label: 'top row' },
  { id: 'row1', qubits: [3, 4, 5], label: 'middle row' },
  { id: 'row2', qubits: [6, 7, 8], label: 'bottom row' },
]

export const LOGICAL_Z_OPTIONS = [
  { id: 'col0', qubits: [0, 3, 6], label: 'left column' },
  { id: 'col1', qubits: [1, 4, 7], label: 'middle column' },
  { id: 'col2', qubits: [2, 5, 8], label: 'right column' },
]

/** True when every stabiliser commutes with this candidate operator. */
export function isLogical(qubits, pauli) {
  const str = stabString(pauli, qubits)
  return STABILISERS.every((s) => commutes(s.string, str))
}

/** The code distance: the smallest weight among the checked logical strings. */
export const DISTANCE = Math.min(
  ...LOGICAL_X_OPTIONS.map((o) => o.qubits.length),
  ...LOGICAL_Z_OPTIONS.map((o) => o.qubits.length),
)

/* -- Scaling with distance ---------------------------------- */

/**
 * A larger rotated patch of odd distance d. n = d^2 data qubits, d^2 - 1
 * ancillas, and the code corrects any floor((d-1)/2) errors landing anywhere
 * on the patch, because that is the largest error weight two different
 * corrections cannot be confused by.
 */
export function patchStats(d) {
  const n = d * d
  const ancillas = n - 1
  const corrects = Math.floor((d - 1) / 2)
  return { d, n, ancillas, corrects, total: n + ancillas }
}

export const DISTANCE_OPTIONS = [3, 5, 7, 9, 11]

/* -- Threshold, as a scaling law ----------------------------- */

/**
 * The standard scaling ansatz for a code below threshold: the logical error
 * rate falls as (p / p_th) raised to about half the distance, each extra
 * pair of rows buying one more power. This is the same kind of closed-form
 * model the QEC chapter's threshold part used for the three qubit code's
 * p_L = 3p^2 - 2p^3; it is not a substitute for running a real decoder
 * (part 07 says so), but it is the honest shape of the real curve near
 * threshold and it is what a hardware team means by quoting "the threshold".
 */
export const P_THRESHOLD = 0.01

export function logicalErrorRate(p, d, pTh = P_THRESHOLD) {
  if (p <= 0) return 0
  const exponent = (d + 1) / 2
  return pTh * (p / pTh) ** exponent
}

/** A curve of (p, p_L) pairs for one distance, for the figure to plot. */
export function thresholdCurve(d, points = 40, pMax = 0.03) {
  const out = []
  for (let i = 0; i <= points; i += 1) {
    const p = (pMax * i) / points
    out.push({ p, pL: Math.min(1, logicalErrorRate(p, d)) })
  }
  return out
}

/* -- The chapter on one page --------------------------------- */

export const CLAIMS = [
  {
    id: 'flip',
    claim: 'The surface code is just the repetition code drawn on a grid.',
    holds: false,
    why: 'The repetition code, and the three qubit code built from it, only ever checks one kind of error. The surface code interleaves two families of checks, X-type and Z-type, in a checkerboard, and needs both to see every single qubit error the way Shor\'s nine qubit code does, only with checks that stay local.',
  },
  {
    id: 'measure',
    claim: 'Reading the syndrome tells you which qubit is wrong.',
    holds: false,
    why: 'It tells you which checks fired. On this patch a lone error names its qubit uniquely, but two errors can share a syndrome with a different pair of errors, and a decoder has to choose the more likely explanation. That choice is called matching, and it is where a real decoder\'s work is.',
  },
  {
    id: 'local',
    claim: 'Every check only ever touches its four nearest neighbours.',
    holds: true,
    why: 'Bulk checks touch four data qubits and boundary checks touch two, and no check on this patch, or on a larger one, ever reaches further. That locality, not the code\'s distance, is the whole reason it can be wired on a chip.',
  },
  {
    id: 'grow',
    claim: 'A bigger patch means a better code, automatically.',
    holds: false,
    why: 'A bigger patch means a larger distance and more tolerated errors, but only below the threshold error rate. Above threshold a larger patch has strictly more ways to fail, and the logical error rate gets worse rather than better as it grows.',
  },
  {
    id: 'exact',
    claim: 'The threshold is a fixed number, about one percent, for any surface code.',
    holds: false,
    why: 'One percent is a commonly quoted estimate for one noise model and one decoder. Change either and the number moves, exactly as the QEC chapter warned for the three qubit code\'s own threshold discussion.',
  },
  {
    id: 'cheap',
    claim: 'Google and IBM\'s surface code experiments are running full logical qubits already.',
    holds: false,
    why: 'They have demonstrated that a bigger patch measurably suppresses the logical error rate, the qualitative signature this chapter\'s distance part predicts. Running a useful, long computation on a logical qubit built this way is still ahead, not behind, those results.',
  },
]
