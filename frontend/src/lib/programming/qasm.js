/**
 * OpenQASM and Qiskit: the small module behind the second lesson of QTM 05,
 * Programming for Quantum Technologies.
 *
 * It does in the browser what the chapter's programs do on the server, for
 * the small circuits the chapter shows, so the figures can be interactive and
 * the chapter test can pin every number the prose quotes:
 *
 *  - parseQasm2 / printQasm2: the OpenQASM 2 subset the chapter writes
 *    (header, include, qreg, creg, h x y z s t rx ry rz cx, barrier,
 *    measure), printed the way qiskit.qasm2.dumps prints it.
 *  - statevector / probabilities: exact simulation with Qiskit's bit order.
 *    Qubit k is bit k of the basis index, so the label of a basis state is
 *    written with qubit n − 1 on the left and qubit 0 on the right
 *    (little-endian). X on qubit 0 of two qubits gives the label "01".
 *  - depth, countOps: the numbers Qiskit reports for a circuit.
 *  - routeOnLine: what a router must add when a CX acts on qubits that are
 *    not neighbours on a line of qubits: one SWAP, three CX, per step apart.
 *
 * The program outputs the chapter prints are real runs, kept in
 * qasmListings.json and re-run against the sandbox by
 * backend/tests/test_qasm_listings.py.
 */

const ONE_QUBIT = new Set(['h', 'x', 'y', 'z', 's', 't', 'rx', 'ry', 'rz'])

// ── OpenQASM 2: parse and print ─────────────────────────────────────────────

const num = (text) => {
  // Angles appear as numbers or as multiples of pi: pi, pi/2, 2*pi/3, -pi/4.
  const t = text.replace(/\s+/g, '')
  const m = t.match(/^(-?)(?:(\d*\.?\d+)\*)?pi(?:\/(\d*\.?\d+))?$/)
  if (m) return (m[1] ? -1 : 1) * (m[2] ? Number(m[2]) : 1) * Math.PI / (m[3] ? Number(m[3]) : 1)
  const v = Number(t)
  if (!Number.isFinite(v)) throw new Error(`Cannot read the angle "${text}".`)
  return v
}

const ref = (text) => {
  const m = text.trim().match(/^([a-z]\w*)\[(\d+)\]$/)
  if (!m) throw new Error(`Expected a register reference like q[0], got "${text.trim()}".`)
  return { reg: m[1], index: Number(m[2]) }
}

/**
 * Read the OpenQASM 2 subset the chapter uses into
 * { qubits, clbits, qreg, creg, ops: [{ name, params, qubits, clbits }] }.
 * One quantum and one classical register, as in every program here.
 */
export function parseQasm2(text) {
  const lines = String(text)
    .split('\n')
    .map((l) => l.replace(/\/\/.*$/, '').trim())
    .filter(Boolean)
  const statements = lines.join(' ').split(';').map((s) => s.trim()).filter(Boolean)
  if (!/^OPENQASM 2\.0$/.test(statements[0] || '')) throw new Error('An OpenQASM 2 program starts with OPENQASM 2.0;')

  const out = { qubits: 0, clbits: 0, qreg: 'q', creg: 'c', ops: [] }
  for (const st of statements.slice(1)) {
    if (/^include\s+"[^"]+"$/.test(st)) continue
    let m = st.match(/^qreg\s+([a-z]\w*)\[(\d+)\]$/)
    if (m) { out.qreg = m[1]; out.qubits = Number(m[2]); continue }
    m = st.match(/^creg\s+([a-z]\w*)\[(\d+)\]$/)
    if (m) { out.creg = m[1]; out.clbits = Number(m[2]); continue }
    m = st.match(/^measure\s+(.+?)\s*->\s*(.+)$/)
    if (m) {
      out.ops.push({ name: 'measure', params: [], qubits: [ref(m[1]).index], clbits: [ref(m[2]).index] })
      continue
    }
    m = st.match(/^barrier\s+(.+)$/)
    if (m) {
      out.ops.push({ name: 'barrier', params: [], qubits: m[1].split(',').map((x) => ref(x).index), clbits: [] })
      continue
    }
    m = st.match(/^([a-z]+)(?:\(([^)]*)\))?\s+(.+)$/)
    if (m && (ONE_QUBIT.has(m[1]) || m[1] === 'cx')) {
      const qs = m[3].split(',').map((x) => ref(x).index)
      if (m[1] === 'cx' ? qs.length !== 2 : qs.length !== 1) throw new Error(`Wrong number of qubits for ${m[1]}.`)
      out.ops.push({ name: m[1], params: m[2] ? m[2].split(',').map(num) : [], qubits: qs, clbits: [] })
      continue
    }
    throw new Error(`This lesson's reader does not know the statement "${st}".`)
  }
  return out
}

const fmtParam = (v) => {
  // Qiskit prints a multiple of pi as pi/2, 2*pi/3 and so on.
  for (const d of [1, 2, 3, 4, 6, 8]) {
    const k = (v * d) / Math.PI
    if (Math.abs(k - Math.round(k)) < 1e-12 && Math.round(k) !== 0) {
      const n = Math.round(k)
      const head = n === 1 ? 'pi' : n === -1 ? '-pi' : `${n}*pi`
      return d === 1 ? head : `${head}/${d}`
    }
  }
  return String(v)
}

/** Print a circuit the way qiskit.qasm2.dumps does for this subset. */
export function printQasm2(circ) {
  const q = (i) => `${circ.qreg || 'q'}[${i}]`
  const c = (i) => `${circ.creg || 'c'}[${i}]`
  const lines = ['OPENQASM 2.0;', 'include "qelib1.inc";', `qreg ${circ.qreg || 'q'}[${circ.qubits}];`]
  if (circ.clbits) lines.push(`creg ${circ.creg || 'c'}[${circ.clbits}];`)
  for (const op of circ.ops) {
    if (op.name === 'measure') lines.push(`measure ${q(op.qubits[0])} -> ${c(op.clbits[0])};`)
    else if (op.name === 'barrier') lines.push(`barrier ${op.qubits.map(q).join(',')};`)
    else {
      const p = op.params.length ? `(${op.params.map(fmtParam).join(',')})` : ''
      lines.push(`${op.name}${p} ${op.qubits.map(q).join(',')};`)
    }
  }
  return lines.join('\n')
}

// ── exact simulation, Qiskit's bit order ────────────────────────────────────

const c = (re, im = 0) => ({ re, im })
const mul = (a, b) => c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
const add = (a, b) => c(a.re + b.re, a.im + b.im)
const S2 = Math.SQRT1_2

function matrixOf(name, params) {
  const t = params[0] || 0
  const co = Math.cos(t / 2)
  const si = Math.sin(t / 2)
  switch (name) {
    case 'h': return [[c(S2), c(S2)], [c(S2), c(-S2)]]
    case 'x': return [[c(0), c(1)], [c(1), c(0)]]
    case 'y': return [[c(0), c(0, -1)], [c(0, 1), c(0)]]
    case 'z': return [[c(1), c(0)], [c(0), c(-1)]]
    case 's': return [[c(1), c(0)], [c(0), c(0, 1)]]
    case 't': return [[c(1), c(0)], [c(0), c(S2, S2)]]
    case 'rx': return [[c(co), c(0, -si)], [c(0, -si), c(co)]]
    case 'ry': return [[c(co), c(-si)], [c(si), c(co)]]
    case 'rz': return [[c(Math.cos(t / 2), -Math.sin(t / 2)), c(0)], [c(0), c(Math.cos(t / 2), Math.sin(t / 2))]]
    default: throw new Error(`No matrix for ${name}.`)
  }
}

/**
 * The statevector after every gate, starting from all zeros. Measurements and
 * barriers are skipped: this is the state just before the measurements, as
 * Statevector.from_instruction gives for a circuit without them.
 */
export function statevector(circ) {
  const n = circ.qubits
  let psi = Array.from({ length: 2 ** n }, (_, i) => c(i === 0 ? 1 : 0))
  for (const op of circ.ops) {
    if (op.name === 'measure' || op.name === 'barrier') continue
    if (op.name === 'cx') {
      const [ctl, tgt] = op.qubits
      const next = psi.slice()
      for (let i = 0; i < psi.length; i += 1) {
        if ((i >> ctl) & 1) next[i] = psi[i ^ (1 << tgt)]
      }
      psi = next
      continue
    }
    const m = matrixOf(op.name, op.params)
    const k = op.qubits[0]
    const next = psi.slice()
    for (let i = 0; i < psi.length; i += 1) {
      if ((i >> k) & 1) continue
      const j = i | (1 << k)
      next[i] = add(mul(m[0][0], psi[i]), mul(m[0][1], psi[j]))
      next[j] = add(mul(m[1][0], psi[i]), mul(m[1][1], psi[j]))
    }
    psi = next
  }
  return psi
}

/** Qiskit's label for basis index i of n qubits: qubit n − 1 first, qubit 0 last. */
export const labelOf = (i, n) => i.toString(2).padStart(n, '0')

/** { label: probability } for the outcomes with probability above 1e-12. */
export function probabilities(circ) {
  const psi = statevector(circ)
  const out = {}
  psi.forEach((a, i) => {
    const p = a.re * a.re + a.im * a.im
    if (p > 1e-12) out[labelOf(i, circ.qubits)] = p
  })
  return out
}

/** The value of qubit k in a label written Qiskit's way. */
export const bitOfQubit = (label, k) => Number(label[label.length - 1 - k])

// ── circuit numbers ─────────────────────────────────────────────────────────

/** { name: count } over every operation, barriers included, as Qiskit counts. */
export function countOps(circ) {
  const out = {}
  for (const op of circ.ops) out[op.name] = (out[op.name] || 0) + 1
  return out
}

/**
 * Depth: the number of layers when each operation starts as soon as its
 * qubits and classical bits are free. Barriers do not add a layer.
 */
export function depth(circ) {
  const q = new Array(circ.qubits).fill(0)
  const b = new Array(circ.clbits || 0).fill(0)
  let d = 0
  for (const op of circ.ops) {
    if (op.name === 'barrier') continue
    const start = Math.max(0, ...op.qubits.map((i) => q[i]), ...op.clbits.map((i) => b[i]))
    for (const i of op.qubits) q[i] = start + 1
    for (const i of op.clbits) b[i] = start + 1
    d = Math.max(d, start + 1)
  }
  return d
}

/**
 * The CX count after routing on a line of qubits 0, 1, 2, … in the simplest
 * case: a CX between qubits d apart needs d − 1 SWAPs to make them
 * neighbours, the SWAPs are left in place, and each SWAP costs three CX. It is
 * exact for the chapter's two circuits (the fan needs one SWAP, 5 CX in all,
 * which is what Qiskit's transpile printed; the chain needs none). A real
 * router also tracks where each qubit has moved, which this does not.
 */
export function routeOnLine(circ) {
  let cx = 0
  let swaps = 0
  for (const op of circ.ops) {
    if (op.name !== 'cx') continue
    const gap = Math.abs(op.qubits[0] - op.qubits[1])
    swaps += gap - 1
    cx += 1
  }
  return { cx, swaps, totalCx: cx + 3 * swaps }
}

// ── the numbers part 06 and part 07 use ─────────────────────────────────────

/** P(0) after Rx(θ) on |0⟩: cos²(θ/2). */
export const rxP0 = (theta) => Math.cos(theta / 2) ** 2

/** The angle with P(0) = p after Rx: θ = 2 arccos(√p). */
export const rxAngleFor = (p) => 2 * Math.acos(Math.sqrt(p))

/** The "seed count" lines shots_noise.py prints, as [{ seed, count }]. */
export const parseSeedCounts = (text) => String(text).trim().split(/\r?\n/).map((line) => {
  const [seed, count] = line.trim().split(/\s+/).map(Number)
  return { seed, count }
})

/** Standard error of a count of N shots at probability p: √(N p (1 − p)). */
export const countSpread = (p, n) => Math.sqrt(n * p * (1 - p))

// ── the chapter's circuits ──────────────────────────────────────────────────

export const BELL_QASM2 = `OPENQASM 2.0;
include "qelib1.inc";
qreg q[2];
creg c[2];
h q[0];
cx q[0],q[1];
barrier q[0],q[1];
measure q[0] -> c[0];
measure q[1] -> c[1];`

export const BELL = parseQasm2(BELL_QASM2)

export const GHZ_FAN = {
  qubits: 3, clbits: 0, qreg: 'q', creg: 'c',
  ops: [
    { name: 'h', params: [], qubits: [0], clbits: [] },
    { name: 'cx', params: [], qubits: [0, 1], clbits: [] },
    { name: 'cx', params: [], qubits: [0, 2], clbits: [] },
  ],
}

export const GHZ_CHAIN = {
  ...GHZ_FAN,
  ops: [
    { name: 'h', params: [], qubits: [0], clbits: [] },
    { name: 'cx', params: [], qubits: [0, 1], clbits: [] },
    { name: 'cx', params: [], qubits: [1, 2], clbits: [] },
  ],
}

/** One gate on a fresh two-qubit circuit, for the bit-order figure. */
export const oneGate = (name, qubit, qubits = 2) => ({
  qubits, clbits: 0, qreg: 'q', creg: 'c',
  ops: [{ name, params: [], qubits: [qubit], clbits: [] }],
})
