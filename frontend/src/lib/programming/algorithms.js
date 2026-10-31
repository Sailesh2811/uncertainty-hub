/**
 * Python, Data Structures and Algorithms: the module behind the first lesson
 * of QTM 05 Programming for Quantum Technologies.
 *
 * The chapter teaches Python, but its figures run in the browser, so every
 * algorithm the chapter shows in Python is mirrored here line for line, with
 * the same counting rule. A "probe" is one look at an element during a search;
 * a "comparison" is one evaluation of `a[j] <= key` (insertion sort) or
 * `left[i] <= right[j]` (merge sort). PythonAlgorithmsChapter.test.jsx pins
 * every number the chapter quotes against this file, and the chapter's code
 * listings print the same numbers when run in the sandbox.
 */

// ── values ─────────────────────────────────────────────────────────────────

/** abs(z) for z = re + im·j, as Python's abs() of a complex. */
export const cabs = (re, im) => Math.hypot(re, im)

/** cmath.phase(z): the angle in radians, in (−π, π]. */
export const cphase = (re, im) => Math.atan2(im, re)

// ── containers ─────────────────────────────────────────────────────────────

/** The counts dictionary the chapter uses throughout: 1,024 shots of a Bell pair with readout errors. */
export const COUNTS = { '00': 512, '01': 6, '10': 3, '11': 503 }

/**
 * The order Python keeps those keys in (insertion order). A JavaScript object
 * cannot hold it: keys that look like integers ('10', '11') are listed before
 * the rest, so Object.keys(COUNTS) is ['10', '11', '00', '01']. Anything that
 * shows "the dictionary's own order" reads this list instead.
 */
export const COUNTS_ORDER = ['00', '01', '10', '11']

export const total = (counts) => Object.values(counts).reduce((s, v) => s + v, 0)

/** {k: v / total} */
export function probabilities(counts) {
  const t = total(counts)
  return Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, v / t]))
}

/** sorted(counts): keys in order. */
export const sortedKeys = (counts) => Object.keys(counts).sort()

/**
 * sorted(counts, key=counts.get, reverse=True). Python's sort is stable, and
 * reverse=True keeps equal keys in their original order, so ties keep the
 * dictionary's own order here too.
 */
export function byFrequency(counts, order = COUNTS_ORDER.filter((k) => k in counts)) {
  return (order.length === Object.keys(counts).length ? order : Object.keys(counts))
    .map((k, i) => ({ k, v: counts[k], i }))
    .sort((a, b) => b.v - a.v || a.i - b.i)
    .map((x) => x.k)
}

/** Count a list of outcomes into a dictionary, as counts.get(s, 0) + 1 does. */
export function countOutcomes(shots) {
  const out = {}
  for (const s of shots) out[s] = (out[s] || 0) + 1
  return out
}

// ── cost ───────────────────────────────────────────────────────────────────

/** Python's int.bit_length(): the number of binary digits of n ≥ 1. */
export const bitLength = (n) => (n <= 0 ? 0 : Math.floor(Math.log2(n)) + 1)

/** Worst-case probes and comparisons for the algorithms in the chapter. */
export function worstSteps(n) {
  return {
    linear: n,
    binary: bitLength(n),
    insertion: (n * (n - 1)) / 2,
    // Merge sort's worst case is n⌈log2 n⌉ − 2^⌈log2 n⌉ + 1 comparisons.
    merge: n <= 1 ? 0 : n * Math.ceil(Math.log2(n)) - 2 ** Math.ceil(Math.log2(n)) + 1,
    quadratic: n * n,
  }
}

// ── search ─────────────────────────────────────────────────────────────────

/** list(range(start, stop, step)) */
export function range(start, stop, step = 1) {
  const out = []
  for (let x = start; step > 0 ? x < stop : x > stop; x += step) out.push(x)
  return out
}

/** The sorted list the chapter searches: list(range(0, 100, 3)), 34 items. */
export const ITEMS = range(0, 100, 3)

/** (index, probes); index −1 when absent. */
export function linearSearch(items, target) {
  for (let i = 0; i < items.length; i += 1) if (items[i] === target) return { index: i, probes: i + 1 }
  return { index: -1, probes: items.length }
}

/** (index, probes) and the list of indices looked at, in order. */
export function binarySearch(items, target) {
  let lo = 0
  let hi = items.length - 1
  const looked = []
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2)
    looked.push(mid)
    if (items[mid] === target) return { index: mid, probes: looked.length, looked }
    if (items[mid] < target) lo = mid + 1
    else hi = mid - 1
  }
  return { index: -1, probes: looked.length, looked }
}

// ── sorting ────────────────────────────────────────────────────────────────

/** Insertion sort, counting each evaluation of a[j] <= key. */
export function insertionSort(input) {
  const a = [...input]
  let comparisons = 0
  for (let i = 1; i < a.length; i += 1) {
    const key = a[i]
    let j = i - 1
    while (j >= 0) {
      comparisons += 1
      if (a[j] <= key) break
      a[j + 1] = a[j]
      j -= 1
    }
    a[j + 1] = key
  }
  return { sorted: a, comparisons }
}

/** Merge sort, counting each evaluation of left[i] <= right[j]. */
export function mergeSort(input) {
  const a = [...input]
  if (a.length <= 1) return { sorted: a, comparisons: 0 }
  const mid = Math.floor(a.length / 2)
  const L = mergeSort(a.slice(0, mid))
  const R = mergeSort(a.slice(mid))
  const out = []
  let i = 0
  let j = 0
  let comparisons = L.comparisons + R.comparisons
  while (i < L.sorted.length && j < R.sorted.length) {
    comparisons += 1
    if (L.sorted[i] <= R.sorted[j]) out.push(L.sorted[i++])
    else out.push(R.sorted[j++])
  }
  return { sorted: [...out, ...L.sorted.slice(i), ...R.sorted.slice(j)], comparisons }
}

/** The inputs the sorting figure offers. Shuffled lists are fixed, not random. */
export const SORT_INPUTS = {
  8: {
    sorted: range(1, 9),
    reversed: range(8, 0, -1),
    shuffled: [5, 2, 8, 1, 7, 3, 6, 4],
  },
  16: {
    sorted: range(1, 17),
    reversed: range(16, 0, -1),
    shuffled: [11, 3, 14, 7, 1, 16, 9, 5, 12, 2, 15, 8, 4, 13, 6, 10],
  },
}

// ── statevector ────────────────────────────────────────────────────────────

const S = Math.SQRT1_2

/** The three states of the Bell circuit in the chapter's order, |q0 q1⟩: |00⟩, after H on q0, after CNOT. */
export const BELL_STEPS = [
  { label: 'Start', code: 'psi[0] = 1', amps: [1, 0, 0, 0] },
  { label: 'H on the left qubit', code: 'psi = np.kron(H, I) @ psi', amps: [S, 0, S, 0] },
  { label: 'CNOT', code: 'psi = CNOT @ psi', amps: [S, 0, 0, S] },
]

/** np.kron for two real vectors or matrices given as nested arrays. */
export function kron(A, B) {
  const a = Array.isArray(A[0]) ? A : [A]
  const b = Array.isArray(B[0]) ? B : [B]
  const rows = []
  for (const ra of a) for (const rb of b) rows.push(ra.flatMap((x) => rb.map((y) => x * y)))
  return Array.isArray(A[0]) || Array.isArray(B[0]) ? rows : rows[0]
}

/** M @ v for a real matrix and vector. */
export const matVec = (M, v) => M.map((row) => row.reduce((s, x, i) => s + x * v[i], 0))

export const H = [[S, S], [S, -S]]
export const I2 = [[1, 0], [0, 1]]
export const CNOT = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 1], [0, 0, 1, 0]]

/** Run the chapter's Bell circuit with kron and matVec. */
export function bellState() {
  const psi0 = [1, 0, 0, 0]
  const psi1 = matVec(kron(H, I2), psi0)
  return matVec(CNOT, psi1)
}
