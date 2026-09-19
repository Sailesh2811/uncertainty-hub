// Numerics for the Deutsch–Jozsa / Bernstein–Vazirani project lab
// (components/projects/OracleLab.jsx).
//
// A one-bit function f on n input bits is stored as its truth table: an array
// of N = 2^n zeros and ones, indexed by the input x.
//
// Conventions, chosen to match the project's Qiskit code track exactly:
//   * input x is an integer whose bit i is qubit i, written q(n−1) … q0, the
//     way Qiskit prints counts, so the secret "101" is s = 5;
//   * the output qubit starts in |−⟩, so the oracle |x⟩|y⟩ → |x⟩|y ⊕ f(x)⟩
//     multiplies |x⟩ by (−1)^f(x) and leaves the output qubit alone (phase
//     kickback). The output qubit then factors out and is never measured, so
//     the input register is all we simulate.
//
// After the final Hadamards the amplitude of result y is
//     a(y) = (1/N) Σ_x (−1)^(f(x) ⊕ x·y),
// where x·y is the parity of the bits x and y share. For a constant f only
// y = 0 survives; for a balanced f, a(0) = 0; for f(x) = s·x only y = s survives.

export const MIN_INPUTS = 1
export const MAX_INPUTS = 4

export const toBits = (x, n) => x.toString(2).padStart(n, '0')

/** Parity of the bits x and y share: the bitwise dot product mod 2. */
export function dot(x, y) {
  let v = x & y
  let p = 0
  while (v) {
    p ^= v & 1
    v >>= 1
  }
  return p
}

export const constantTable = (n, value) => new Array(2 ** n).fill(value)
export const linearTable = (n, s, b = 0) => Array.from({ length: 2 ** n }, (_, x) => dot(s, x) ^ b)

/** A balanced table with the ones in random places. */
export function randomBalanced(n, rng = Math.random) {
  const N = 2 ** n
  const table = Array.from({ length: N }, (_, i) => (i < N / 2 ? 1 : 0))
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[table[i], table[j]] = [table[j], table[i]]
  }
  return table
}

export function presets(n) {
  const all = 2 ** n - 1
  return [
    { id: 'zero', label: 'Constant 0', table: constantTable(n, 0) },
    { id: 'one', label: 'Constant 1', table: constantTable(n, 1) },
    { id: 'first', label: `First bit (q${n - 1})`, table: linearTable(n, 1 << (n - 1)) },
    { id: 'parity', label: 'Parity of all bits', table: linearTable(n, all) },
  ]
}

export const countOnes = (table) => table.reduce((sum, v) => sum + v, 0)

export function classify(table) {
  const ones = countOnes(table)
  if (ones === 0 || ones === table.length) return 'constant'
  if (ones * 2 === table.length) return 'balanced'
  return 'neither'
}

/** { s, b } when f(x) = s·x ⊕ b for every x, otherwise null. */
export function linearForm(table, n) {
  const b = table[0]
  let s = 0
  for (let i = 0; i < n; i++) if (table[1 << i] ^ b) s |= 1 << i
  return table.every((v, x) => v === (dot(s, x) ^ b)) ? { s, b } : null
}

/** Input amplitudes right after the oracle: (−1)^f(x) / √N. */
export function kickback(table) {
  const amp = 1 / Math.sqrt(table.length)
  return table.map((v) => (v ? -amp : amp))
}

/** Input amplitudes after the final Hadamards. */
export function finalAmplitudes(table) {
  const N = table.length
  return Array.from({ length: N }, (_, y) => {
    let sum = 0
    for (let x = 0; x < N; x++) sum += (table[x] ^ dot(x, y)) ? -1 : 1
    return sum / N
  })
}

export const probabilities = (table) => finalAmplitudes(table).map((a) => a * a)

export function sampleOnce(probs, rng = Math.random) {
  let r = rng()
  for (let i = 0; i < probs.length - 1; i++) {
    if (r < probs[i]) return i
    r -= probs[i]
  }
  return probs.length - 1
}

export function sampleCounts(probs, shots, rng = Math.random) {
  const counts = new Array(probs.length).fill(0)
  for (let s = 0; s < shots; s++) counts[sampleOnce(probs, rng)]++
  return counts
}

/**
 * A hidden oracle for the student to test: constant, balanced at random, or a
 * Bernstein–Vazirani oracle s·x with a nonzero secret, one third each.
 */
export function mysteryOracle(n, rng = Math.random) {
  const pick = rng()
  if (pick < 1 / 3) return constantTable(n, rng() < 0.5 ? 0 : 1)
  if (pick < 2 / 3) return randomBalanced(n, rng)
  const s = 1 + Math.floor(rng() * (2 ** n - 1))
  return linearTable(n, s)
}

/**
 * The inputs a classical program asks about, in order, and when it can stop.
 *   'dj': ask x = 0, 1, 2, … and stop at the first answer that differs from
 *         f(0) (not constant, so balanced under the promise) or after
 *         2^(n−1) + 1 equal answers (constant).
 *   'bv': ask x = 1, 2, 4, …, one input with a single 1 bit per position;
 *         f(2^i) is bit i of s. Always n queries.
 */
export function classicalPlan(question, n) {
  const N = 2 ** n
  return question === 'bv'
    ? Array.from({ length: n }, (_, i) => 1 << i)
    : Array.from({ length: N / 2 + 1 }, (_, x) => x)
}

/** What a classical program knows after the first `k` queries of its plan. */
export function classicalVerdict(question, table, n, k) {
  const plan = classicalPlan(question, n)
  const asked = plan.slice(0, k)
  if (question === 'bv') {
    const s = asked.reduce((acc, x, i) => acc | (table[x] << i), 0)
    return { asked, done: k >= n, answer: k >= n ? toBits(s, n) : null }
  }
  const first = table[0]
  const differs = asked.some((x) => table[x] !== first)
  if (differs) return { asked, done: true, answer: 'balanced' }
  if (k >= plan.length) return { asked, done: true, answer: 'constant' }
  return { asked, done: false, answer: null }
}

/** Queries until certain for the DJ plan on this table. */
export function classicalQueriesToDecide(table, n) {
  for (let k = 1; k <= 2 ** (n - 1) + 1; k++) {
    if (classicalVerdict('dj', table, n, k).done) return k
  }
  return 2 ** (n - 1) + 1
}

/**
 * Chance that k random distinct queries of a balanced function all agree, so a
 * program that guesses "constant" after k matching answers is wrong.
 */
export function randomGuessError(n, k) {
  const N = 2 ** n
  const half = N / 2
  if (k > half) return 0
  let p = 1
  for (let i = 0; i < k; i++) p *= (half - i) / (N - i)
  return 2 * p
}
