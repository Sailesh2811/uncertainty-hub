// A tiny statevector simulator, the one the capstone of the Mathematical
// Toolkit course asks a reader to write in numpy, written again for the lab.
//
// The conventions are the code track's, so a number read in the lab is the
// number the reader's program prints:
//
//   * a state of n qubits is 2^n complex amplitudes, starting at |0...0>;
//   * qubit 0 is the LEFTMOST factor of every tensor product, so it is the
//     leftmost bit of a label and the most significant bit of an index
//     (big-endian; Qiskit is the reverse, see qiskitLabel);
//   * a gate on qubit k is I (x) ... (x) gate (x) ... (x) I, built with kron;
//   * CNOT is built column by column: flip the target bit when the control
//     bit is 1;
//   * shots are drawn from |a_i|^2 with a seeded generator.
//
// Complex numbers are [re, im] pairs. Plain and self-contained on purpose:
// it is a teaching module, and the lab draws every intermediate it builds.

const R = Math.SQRT1_2

/** Complex helpers on [re, im] pairs. */
export const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
export const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]]
export const cabs2 = (a) => a[0] * a[0] + a[1] * a[1]

/** The one-qubit gates of the code track, as rows of complex entries. */
export const GATES = {
  I: [[[1, 0], [0, 0]], [[0, 0], [1, 0]]],
  X: [[[0, 0], [1, 0]], [[1, 0], [0, 0]]],
  H: [[[R, 0], [R, 0]], [[R, 0], [-R, 0]]],
  Z: [[[1, 0], [0, 0]], [[0, 0], [-1, 0]]],
  S: [[[1, 0], [0, 0]], [[0, 0], [0, 1]]],
}

/** Gate names the lab's palette offers, in order. CX is the two-qubit CNOT. */
export const PALETTE = ['H', 'X', 'Z', 'S', 'CX']

export const MAX_QUBITS = 3

/** |0...0> of n qubits. */
export function zeroState(n) {
  const psi = Array.from({ length: 2 ** n }, () => [0, 0])
  psi[0] = [1, 0]
  return psi
}

/** The label of basis state i: n bits, qubit 0 on the left. */
export const label = (i, n) => i.toString(2).padStart(n, '0')

/** The label Qiskit prints for the same basis state: qubit 0 on the right. */
export const qiskitLabel = (i, n) => label(i, n).split('').reverse().join('')

/** Tensor product of two complex matrices: every entry of A times the whole of B. */
export function kron(A, B) {
  const ra = A.length
  const rb = B.length
  const ca = A[0].length
  const cb = B[0].length
  const out = Array.from({ length: ra * rb }, () => Array.from({ length: ca * cb }, () => [0, 0]))
  for (let i = 0; i < ra; i++) {
    for (let j = 0; j < ca; j++) {
      for (let k = 0; k < rb; k++) {
        for (let l = 0; l < cb; l++) out[i * rb + k][j * cb + l] = cmul(A[i][j], B[k][l])
      }
    }
  }
  return out
}

/** The factors of the tensor product for a one-qubit gate on qubit k of n, e.g. ['H', 'I', 'I']. */
export const liftFactors = (gate, k, n) => Array.from({ length: n }, (_, q) => (q === k ? gate : 'I'))

/** The 2^n by 2^n matrix that applies a one-qubit gate to qubit k of n. */
export function lift(gate, k, n) {
  let M = [[[1, 0]]]
  for (const name of liftFactors(gate, k, n)) M = kron(M, GATES[name])
  return M
}

/** CNOT with control c and target t on n qubits, column by column. */
export function cnot(c, t, n) {
  const dim = 2 ** n
  const M = Array.from({ length: dim }, () => Array.from({ length: dim }, () => [0, 0]))
  for (let i = 0; i < dim; i++) {
    const bits = label(i, n).split('')
    if (bits[c] === '1') bits[t] = bits[t] === '1' ? '0' : '1'
    M[parseInt(bits.join(''), 2)][i] = [1, 0]
  }
  return M
}

/** The matrix of one circuit operation {gate, qubits} on n qubits. */
export const opMatrix = (op, n) => (op.gate === 'CX' ? cnot(op.qubits[0], op.qubits[1], n) : lift(op.gate, op.qubits[0], n))

/** A short name for an operation: "H on 0", "CX 0 to 1". */
export const opName = (op) => (op.gate === 'CX' ? `CX ${op.qubits[0]} to ${op.qubits[1]}` : `${op.gate} on ${op.qubits[0]}`)

/** Matrix times vector. */
export function apply(M, psi) {
  return M.map((row) => row.reduce((acc, m, j) => cadd(acc, cmul(m, psi[j])), [0, 0]))
}

/** Every state of a run: index 0 is |0...0>, index k the state after k gates. */
export function runCircuit(n, ops) {
  const states = [zeroState(n)]
  for (const op of ops) states.push(apply(opMatrix(op, n), states[states.length - 1]))
  return states
}

/** The length of a state, sqrt(sum |a_i|^2). */
export const norm = (psi) => Math.sqrt(psi.reduce((s, a) => s + cabs2(a), 0))

/** Outcome probabilities |a_i|^2. */
export const probabilities = (psi) => psi.map(cabs2)

/** Mulberry32: a small seeded generator, the same numbers for the same seed. */
export function seededRng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Draw `shots` outcomes from the probabilities; returns a count per index. */
export function sampleShots(probs, shots, seed) {
  const rng = seededRng(seed)
  const cum = []
  probs.reduce((s, p, i) => { cum[i] = s + p; return cum[i] }, 0)
  const counts = probs.map(() => 0)
  for (let s = 0; s < shots; s++) {
    const u = rng() * cum[cum.length - 1]
    let i = cum.findIndex((c) => u < c)
    if (i < 0) i = cum.length - 1
    counts[i] += 1
  }
  return counts
}

/** Largest gap between observed frequencies and the probabilities. */
export const largestGap = (counts, probs) => {
  const total = counts.reduce((a, b) => a + b, 0)
  return Math.max(...probs.map((p, i) => Math.abs(counts[i] / total - p)))
}

/** Bytes to hold the state of n qubits: 2^n amplitudes of 16 bytes each. */
export const memoryBytes = (n) => 16 * 2 ** n

/** A byte count in bytes, KiB, MiB, GiB or TiB (each 1024 times the last). */
export function readableBytes(b) {
  const units = ['bytes', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB']
  let v = b
  let u = 0
  while (v >= 1024 && u < units.length - 1) { v /= 1024; u += 1 }
  return `${Number(v.toPrecision(4))} ${units[u]}`
}

/** One number for display, rounded, with a real minus sign and no "-0". */
function part(v, digits) {
  const r = Number(v.toFixed(digits))
  if (r === 0) return '0'
  return `${r < 0 ? '−' : ''}${Math.abs(r)}`
}

/** An amplitude for display: "0.7071", "0.5i", "−0.5i", "0.5 + 0.5i". */
export function formatAmp(a, digits = 4) {
  const re = Number(a[0].toFixed(digits))
  const im = Number(a[1].toFixed(digits))
  if (im === 0) return part(re, digits)
  const imText = Math.abs(im) === 1 ? 'i' : `${Math.abs(im)}i`
  if (re === 0) return `${im < 0 ? '−' : ''}${imText}`
  return `${part(re, digits)} ${im < 0 ? '−' : '+'} ${imText}`
}

/**
 * The nonzero amplitudes of a state with their labels, e.g. "0.7071|00> + 0.7071|11>".
 * An amplitude with both a real and an imaginary part is bracketed,
 * "(0.5 + 0.5i)|0>", so it cannot be read as two terms.
 */
export function formatState(psi, n) {
  const terms = psi
    .map((a, i) => ({ a, i }))
    .filter(({ a }) => cabs2(a) > 1e-12)
    .map(({ a, i }) => {
      const text = formatAmp(a)
      return `${text.includes(' ') ? `(${text})` : text}|${label(i, n)}⟩`
    })
  return terms.reduce((out, t, k) => {
    if (k === 0) return t
    return t.startsWith('−') ? `${out} − ${t.slice(1)}` : `${out} + ${t}`
  }, '')
}

/** The phase of an amplitude in degrees, 0 to 360, or null when it is zero. */
export const phaseDeg = (a) => (cabs2(a) < 1e-12 ? null : ((Math.atan2(a[1], a[0]) * 180) / Math.PI + 360) % 360)

/** Ready-made circuits for the lab. The reference is the one code step 7 checks by hand. */
export const PRESETS = [
  { id: 'bell', label: 'Bell pair', n: 2, ops: [{ gate: 'H', qubits: [0] }, { gate: 'CX', qubits: [0, 1] }],
    blurb: 'H then CNOT: (|00⟩ + |11⟩)/√2' },
  { id: 'ghz', label: 'GHZ', n: 3, ops: [{ gate: 'H', qubits: [0] }, { gate: 'CX', qubits: [0, 1] }, { gate: 'CX', qubits: [1, 2] }],
    blurb: 'Three qubits that always agree' },
  { id: 'reference', label: 'Reference', n: 2, ops: [{ gate: 'H', qubits: [0] }, { gate: 'CX', qubits: [0, 1] }, { gate: 'S', qubits: [1] }, { gate: 'H', qubits: [1] }],
    blurb: 'Code step 7: (|00⟩ + |01⟩ + i|10⟩ − i|11⟩)/2' },
  { id: 'interference', label: 'Interference', n: 1, ops: [{ gate: 'H', qubits: [0] }, { gate: 'S', qubits: [0] }, { gate: 'S', qubits: [0] }, { gate: 'H', qubits: [0] }],
    blurb: 'H, S, S, H: two phases add up to a bit flip' },
]
