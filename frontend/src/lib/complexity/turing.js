/**
 * Turing Machines and Reversible Computing: the teaching module behind the
 * first lesson of QTM 10.3 (AICTE: "Turing machines and classical
 * complexity: P, NP, PSPACE; reversible computation").
 *
 * Small and self-contained, plain JS. Four pieces:
 *
 *  - a deterministic one-tape Turing machine, with three example machines
 *    (binary increment, palindrome check, unary addition) and a machine that
 *    never halts, run under a step cap;
 *  - operation counts for the growth rates of big-O notation;
 *  - CNF satisfiability by brute force, and the reduction from graph
 *    3-colouring to SAT;
 *  - Landauer's bound, information lost by an irreversible gate, reversible
 *    gates (NOT, CNOT, Toffoli, Fredkin) as permutations of bit strings, a
 *    reversible full adder and Bennett's compute, copy, uncompute.
 *
 * Follows Sipser, Introduction to the Theory of Computation (machines,
 * decidability, P, NP, PSPACE), Nielsen and Chuang section 3 (Turing
 * machines, reversible computation), Landauer (1961) and Bennett (1973).
 *
 * Every number the chapter, the figures, the lab and the quiz quote comes
 * from here, and TuringMachinesChapter.test.jsx / TuringMachineLab.test.jsx
 * pin them.
 */

export const KB = 1.380649e-23
export const QE = 1.602176634e-19

// ── Turing machines ────────────────────────────────────────────────────────

export const BLANK = '_'

/**
 * A machine is { name, start, halt: { state: 'accept' | 'reject' | 'done' },
 * rules: { 'state,symbol': [write, move, next] } } with move 'L', 'R' or
 * 'N' (stay). A missing rule halts in reject.
 */
export function initial(machine, input) {
  const tape = new Map()
  ;[...input].forEach((c, i) => tape.set(i, c))
  return { tape, head: 0, state: machine.start, steps: 0, halted: machine.halt[machine.start] !== undefined }
}

export const read = (cfg, i = cfg.head) => cfg.tape.get(i) ?? BLANK

/** One step. Returns a new configuration; a halted one is returned as is. */
export function step(machine, cfg) {
  if (cfg.halted) return cfg
  const rule = machine.rules[`${cfg.state},${read(cfg)}`]
  const tape = new Map(cfg.tape)
  if (!rule) return { ...cfg, tape, state: 'reject', halted: true }
  const [write, move, next] = rule
  if (write === BLANK) tape.delete(cfg.head)
  else tape.set(cfg.head, write)
  const head = cfg.head + (move === 'R' ? 1 : move === 'L' ? -1 : 0)
  return { tape, head, state: next, steps: cfg.steps + 1, halted: machine.halt[next] !== undefined }
}

/** The written part of the tape, leftmost to rightmost non-blank cell. */
export function tapeString(cfg) {
  const keys = [...cfg.tape.keys()]
  if (!keys.length) return ''
  const lo = Math.min(...keys)
  const hi = Math.max(...keys)
  let s = ''
  for (let i = lo; i <= hi; i += 1) s += read(cfg, i)
  return s
}

/** Run until the machine halts or `cap` steps have been taken. */
export function run(machine, input, cap = 10000) {
  let cfg = initial(machine, input)
  while (!cfg.halted && cfg.steps < cap) cfg = step(machine, cfg)
  const result = cfg.halted ? machine.halt[cfg.state] ?? 'reject' : 'running'
  return { ...cfg, output: tapeString(cfg), result }
}

const same = (sym, move, next) => [sym, move, next]

/** Add one to a binary number written most significant bit first. */
export const INCREMENT = {
  name: 'Binary increment',
  start: 'right',
  halt: { done: 'done' },
  rules: {
    'right,0': same('0', 'R', 'right'),
    'right,1': same('1', 'R', 'right'),
    'right,_': same(BLANK, 'L', 'carry'),
    'carry,1': ['0', 'L', 'carry'],
    'carry,0': ['1', 'N', 'done'],
    'carry,_': ['1', 'N', 'done'],
  },
}

/**
 * Accept a string of 0s and 1s that reads the same both ways. Erase the
 * first symbol, remember it in the state, run to the end, check and erase
 * the last, run back, repeat.
 */
export const PALINDROME = {
  name: 'Palindrome check',
  start: 'start',
  halt: { accept: 'accept', reject: 'reject' },
  rules: {
    'start,0': [BLANK, 'R', 'seek0'],
    'start,1': [BLANK, 'R', 'seek1'],
    'start,_': [BLANK, 'N', 'accept'],
    'seek0,0': same('0', 'R', 'seek0'),
    'seek0,1': same('1', 'R', 'seek0'),
    'seek0,_': [BLANK, 'L', 'check0'],
    'seek1,0': same('0', 'R', 'seek1'),
    'seek1,1': same('1', 'R', 'seek1'),
    'seek1,_': [BLANK, 'L', 'check1'],
    'check0,0': [BLANK, 'L', 'back'],
    'check0,1': ['1', 'N', 'reject'],
    'check0,_': [BLANK, 'N', 'accept'],
    'check1,1': [BLANK, 'L', 'back'],
    'check1,0': ['0', 'N', 'reject'],
    'check1,_': [BLANK, 'N', 'accept'],
    'back,0': same('0', 'L', 'back'),
    'back,1': same('1', 'L', 'back'),
    'back,_': [BLANK, 'R', 'start'],
  },
}

/** Unary addition: 111+11 becomes 11111. */
export const UNARY_ADD = {
  name: 'Unary addition',
  start: 'scan',
  halt: { done: 'done' },
  rules: {
    'scan,1': same('1', 'R', 'scan'),
    'scan,+': ['1', 'R', 'tail'],
    'tail,1': same('1', 'R', 'tail'),
    'tail,_': [BLANK, 'L', 'erase'],
    'erase,1': [BLANK, 'N', 'done'],
  },
}

/** A machine that walks right for ever: it never halts. */
export const RUNAWAY = {
  name: 'Runs for ever',
  start: 'walk',
  halt: { done: 'done' },
  rules: {
    'walk,0': same('0', 'R', 'walk'),
    'walk,1': same('1', 'R', 'walk'),
    'walk,_': [BLANK, 'R', 'walk'],
  },
}

export const MACHINES = { increment: INCREMENT, palindrome: PALINDROME, unary: UNARY_ADD, runaway: RUNAWAY }

/** The number of states a machine uses, halting states included. */
export function stateCount(machine) {
  const s = new Set([machine.start, ...Object.keys(machine.halt)])
  for (const [k, [, , next]] of Object.entries(machine.rules)) {
    s.add(k.split(',')[0])
    s.add(next)
  }
  return s.size
}

/** Steps the palindrome machine takes on a string of n zeros. */
export const palindromeSteps = (n) => run(PALINDROME, '0'.repeat(n), 1e6).steps

// ── growth rates ───────────────────────────────────────────────────────────

export const GROWTH = {
  n: (n) => n,
  nlogn: (n) => n * Math.log2(n),
  n2: (n) => n * n,
  n3: (n) => n * n * n,
  exp: (n) => 2 ** n,
}

export const OPS_PER_SECOND = 1e9

/** Seconds to do f(n) operations at 10⁹ a second. */
export const seconds = (f, n, rate = OPS_PER_SECOND) => GROWTH[f](n) / rate

export const YEAR = 365.25 * 24 * 3600

// ── satisfiability ─────────────────────────────────────────────────────────

/**
 * A CNF formula is a list of clauses; a clause is a list of literals, +k
 * for variable k and −k for its negation (variables count from 1).
 */
export function satisfies(cnf, assignment) {
  return cnf.every((clause) => clause.some((lit) => assignment[Math.abs(lit) - 1] === lit > 0))
}

/**
 * Literal reads to check one assignment, stopping each clause at its first
 * true literal and the formula at its first false clause.
 */
export function checkCost(cnf, assignment) {
  let reads = 0
  for (const clause of cnf) {
    let ok = false
    for (const lit of clause) {
      reads += 1
      if (assignment[Math.abs(lit) - 1] === lit > 0) { ok = true; break }
    }
    if (!ok) return { ok: false, reads }
  }
  return { ok: true, reads }
}

export const variableCount = (cnf) => Math.max(0, ...cnf.flat().map(Math.abs))

/** The assignment numbered i, variable 1 as the most significant bit. */
export const assignmentOf = (i, n) => Array.from({ length: n }, (_, k) => Math.floor(i / 2 ** (n - 1 - k)) % 2 === 1)

/**
 * Try every assignment in order. Returns the first satisfying one (or
 * null), how many were tried and the literal reads spent to find it, and the
 * count of all satisfying assignments.
 */
export function bruteForce(cnf, n = variableCount(cnf)) {
  let found = null
  let tried = 0
  let reads = 0
  let count = 0
  for (let i = 0; i < 2 ** n; i += 1) {
    const a = assignmentOf(i, n)
    const c = checkCost(cnf, a)
    if (!found) { tried += 1; reads += c.reads }
    if (c.ok) {
      count += 1
      if (!found) found = a
    }
  }
  return { found, tried, reads, count, total: 2 ** n }
}

/** The example formula of the chapter: (x1 ∨ x2) ∧ (¬x1 ∨ x3) ∧ (¬x2 ∨ ¬x3) ∧ (x1 ∨ ¬x3). */
export const EXAMPLE_CNF = [[1, 2], [-1, 3], [-2, -3], [1, -3]]

/**
 * Graph 3-colouring as SAT. Variable 3v + c + 1 says "vertex v has colour
 * c". Clauses: each vertex has a colour, no vertex has two, and the two ends
 * of an edge differ.
 */
export function colouringToSat(vertices, edges, colours = 3) {
  const x = (v, c) => v * colours + c + 1
  const cnf = []
  for (let v = 0; v < vertices; v += 1) cnf.push(Array.from({ length: colours }, (_, c) => x(v, c)))
  for (let v = 0; v < vertices; v += 1) {
    for (let c = 0; c < colours; c += 1) for (let d = c + 1; d < colours; d += 1) cnf.push([-x(v, c), -x(v, d)])
  }
  for (const [u, v] of edges) for (let c = 0; c < colours; c += 1) cnf.push([-x(u, c), -x(v, c)])
  return { cnf, variables: vertices * colours }
}

/** Clause count of the reduction for three colours: V + 3V + 3E. */
export const reductionClauses = (V, E) => V + 3 * V + 3 * E

export const GRAPHS = {
  triangle: { name: 'Triangle', vertices: 3, edges: [[0, 1], [1, 2], [0, 2]] },
  kite: { name: 'Square with a diagonal', vertices: 4, edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]] },
  k4: { name: 'Complete graph on four', vertices: 4, edges: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] },
}

/** Read the colours back out of a satisfying assignment. */
export function coloursOf(assignment, vertices, colours = 3) {
  return Array.from({ length: vertices }, (_, v) => {
    for (let c = 0; c < colours; c += 1) if (assignment[v * colours + c]) return c
    return -1
  })
}

/** Proper colourings of a graph counted directly, to check the reduction. */
export function countColourings(vertices, edges, colours = 3) {
  let n = 0
  for (let i = 0; i < colours ** vertices; i += 1) {
    const col = Array.from({ length: vertices }, (_, v) => Math.floor(i / colours ** v) % colours)
    if (edges.every(([u, v]) => col[u] !== col[v])) n += 1
  }
  return n
}

// ── Landauer and information ───────────────────────────────────────────────

/** The least heat to erase one bit at temperature T, in joules: kT ln 2. */
export const landauer = (T) => KB * T * Math.log(2)

export const joulesToEv = (J) => J / QE

/** Shannon entropy in bits of a probability list. */
export const entropy = (ps) => -ps.filter((p) => p > 0).reduce((s, p) => s + p * Math.log2(p), 0)

/**
 * Bits a gate destroys on uniformly random inputs: the entropy of the
 * inputs minus the entropy of the outputs. `table` lists the output for each
 * input.
 */
export function bitsLost(table) {
  const n = table.length
  const counts = new Map()
  for (const out of table) counts.set(out, (counts.get(out) ?? 0) + 1)
  return Math.log2(n) - entropy([...counts.values()].map((c) => c / n))
}

export const AND_TABLE = [0, 0, 0, 1]
export const XOR_TABLE = [0, 1, 1, 0]

// ── reversible circuits ────────────────────────────────────────────────────

/**
 * A gate is { kind, controls: [wire...], target } for NOT, CNOT and
 * Toffoli, or { kind: 'fredkin', controls: [c], swap: [i, j] }. Wires are
 * indices into a bit array.
 */
export function apply(gate, bits) {
  const b = bits.slice()
  const on = gate.controls.every((c) => b[c] === 1)
  if (!on) return b
  if (gate.kind === 'fredkin') {
    const [i, j] = gate.swap
    ;[b[i], b[j]] = [b[j], b[i]]
  } else {
    b[gate.target] ^= 1
  }
  return b
}

export const runCircuit = (gates, bits) => gates.reduce((b, g) => apply(g, b), bits)

export const NOT = (t) => ({ kind: 'not', controls: [], target: t })
export const CNOT = (c, t) => ({ kind: 'cnot', controls: [c], target: t })
export const TOFFOLI = (a, b, t) => ({ kind: 'toffoli', controls: [a, b], target: t })
export const FREDKIN = (c, i, j) => ({ kind: 'fredkin', controls: [c], swap: [i, j] })

export const bitsOf = (i, n) => Array.from({ length: n }, (_, k) => Math.floor(i / 2 ** (n - 1 - k)) % 2)
const indexOf = (bits) => bits.reduce((s, b) => s * 2 + b, 0)

/** The permutation a circuit on n wires applies to the 2ⁿ basis strings. */
export function permutation(gates, n) {
  return Array.from({ length: 2 ** n }, (_, i) => indexOf(runCircuit(gates, bitsOf(i, n))))
}

/** True when a table of outputs is a permutation, that is, reversible. */
export const isReversible = (table) => new Set(table).size === table.length

/** The inputs a permutation moves, as [from, to] pairs. */
export const moved = (perm) => perm.map((p, i) => [i, p]).filter(([i, p]) => i !== p)

/** NAND from a Toffoli with its target preset to 1: c ⊕ ab with c = 1. */
export const toffoliNand = (a, b) => runCircuit([TOFFOLI(0, 1, 2)], [a, b, 1])[2]

/** Fan-out from a Toffoli: (a, 1, 0) goes to (a, 1, a). */
export const toffoliCopy = (a) => runCircuit([TOFFOLI(0, 1, 2)], [a, 1, 0])[2]

/**
 * The reversible full adder on six wires: a, b, c (carry in), d, s, co,
 * the last three starting at 0. Compute puts the carry on d and the sum on
 * c, leaving a ⊕ b on b; copy moves sum and carry to s and co; uncompute
 * runs compute backwards, which returns b, c and d to their start.
 */
export const WIRES = ['a', 'b', 'c', 'd', 's', 'co']
export const ADDER_COMPUTE = [TOFFOLI(0, 1, 3), CNOT(0, 1), TOFFOLI(1, 2, 3), CNOT(1, 2)]
export const ADDER_COPY = [CNOT(2, 4), CNOT(3, 5)]
export const uncompute = (gates) => gates.slice().reverse()
export const ADDER_BENNETT = [...ADDER_COMPUTE, ...ADDER_COPY, ...uncompute(ADDER_COMPUTE)]

export const ADDER_PRESETS = {
  compute: { name: 'Compute', gates: ADDER_COMPUTE },
  copy: { name: 'Compute and copy', gates: [...ADDER_COMPUTE, ...ADDER_COPY] },
  bennett: { name: 'Compute, copy, uncompute', gates: ADDER_BENNETT },
}

/**
 * Score a circuit on the six adder wires over all eight inputs (a, b, c):
 * whether s and co end holding the sum and the carry, how many of the
 * other wires end anywhere but where they started (garbage), and the gate
 * counts.
 */
export function adderReport(gates) {
  let correct = true
  const dirty = new Set()
  for (let i = 0; i < 8; i += 1) {
    const [a, b, c] = bitsOf(i, 3)
    const start = [a, b, c, 0, 0, 0]
    const out = runCircuit(gates, start)
    const total = a + b + c
    if (out[4] !== total % 2 || out[5] !== Math.floor(total / 2)) correct = false
    for (let w = 0; w < 4; w += 1) if (out[w] !== start[w]) dirty.add(w)
  }
  return {
    correct,
    garbage: dirty.size,
    garbageWires: [...dirty].sort().map((w) => WIRES[w]),
    gates: gates.length,
    toffolis: gates.filter((g) => g.kind === 'toffoli').length,
  }
}

/** Wire values after a circuit, for one input. */
export const adderRun = (gates, a, b, c) => runCircuit(gates, [a, b, c, 0, 0, 0])
