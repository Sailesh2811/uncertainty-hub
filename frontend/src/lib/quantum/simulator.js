// Pure client-side state-vector simulator.
// A Circuit -> { statevector, probs, reducedStates }.
// Convention: little-endian (Qiskit). Qubit q == bit q of the state index.
//
// There is also a classical register: one bit per qubit wire, where c[q] is
// written by a Measure on qubit q and starts unwritten. A gate carrying a
// condition runs only when every one of its clauses already holds — feed-
// forward, which is what makes teleportation and error correction real circuits
// here rather than animations.

import { STATIC_MATRICES, rotationMatrix, phaseMatrix, INIT_PRESETS } from './gates.js'
import { conditionClauses } from './circuitModel.js'

// The state is two Float64Arrays, not an array of {re, im} objects. Gates ran
// hot enough to allocate one object per amplitude per gate, which trajectory
// sampling then multiplied by the shot count; split arrays remove the
// allocation entirely and keep each component contiguous. The {re, im} shape
// still exists, but only once, materialised at the boundary for callers.

function buildInitialState(numQubits, inits) {
  const dim = 1 << numQubits
  const re = new Float64Array(dim)
  const im = new Float64Array(dim)
  const presets = Array.from(
    { length: numQubits },
    (_, q) => INIT_PRESETS[inits?.[q]] || INIT_PRESETS['|0>'],
  )

  // Tensor product of the per-qubit presets.
  for (let i = 0; i < dim; i++) {
    let ar = 1
    let ai = 0
    for (let q = 0; q < numQubits; q++) {
      const p = presets[q][(i >> q) & 1]
      const nr = ar * p.re - ai * p.im
      ai = ar * p.im + ai * p.re
      ar = nr
    }
    re[i] = ar
    im[i] = ai
  }
  return { re, im }
}

// Apply a 2x2 matrix to `target`, gated on all `controls` being 1.
function applyControlled(state, numQubits, matrix, target, controls = []) {
  const { re, im } = state
  const dim = re.length
  const tBit = 1 << target
  let controlMask = 0
  for (const c of controls) controlMask |= 1 << c

  // Hoisted out of the loop: these are read 2^n times each.
  const m00r = matrix[0][0].re, m00i = matrix[0][0].im
  const m01r = matrix[0][1].re, m01i = matrix[0][1].im
  const m10r = matrix[1][0].re, m10i = matrix[1][0].im
  const m11r = matrix[1][1].re, m11i = matrix[1][1].im

  for (let i = 0; i < dim; i++) {
    // Only process each pair once (target bit = 0 side)
    if (i & tBit) continue
    if ((i & controlMask) !== controlMask) continue

    const j = i | tBit
    const a0r = re[i], a0i = im[i]
    const a1r = re[j], a1i = im[j]

    re[i] = m00r * a0r - m00i * a0i + m01r * a1r - m01i * a1i
    im[i] = m00r * a0i + m00i * a0r + m01r * a1i + m01i * a1r
    re[j] = m10r * a0r - m10i * a0i + m11r * a1r - m11i * a1i
    im[j] = m10r * a0i + m10i * a0r + m11r * a1i + m11i * a1r
  }
}

function applySwap(state, a, b) {
  const { re, im } = state
  const dim = re.length
  const aBit = 1 << a
  const bBit = 1 << b
  for (let i = 0; i < dim; i++) {
    if (!(i & aBit) || (i & bBit)) continue
    const j = (i & ~aBit) | bBit
    const tr = re[i]; re[i] = re[j]; re[j] = tr
    const ti = im[i]; im[i] = im[j]; im[j] = ti
  }
}

function gateMatrix(gate) {
  if (gate.type === 'RX' || gate.type === 'RY' || gate.type === 'RZ') {
    return rotationMatrix(gate.type, gate.params?.[0] ?? Math.PI / 2)
  }
  if (gate.type === 'CP') return phaseMatrix(gate.params?.[0] ?? Math.PI / 2)
  if (gate.type === 'CX') return STATIC_MATRICES.X
  if (gate.type === 'CY') return STATIC_MATRICES.Y
  if (gate.type === 'CZ') return STATIC_MATRICES.Z
  if (gate.type === 'CCX') return STATIC_MATRICES.X
  return STATIC_MATRICES[gate.type] || STATIC_MATRICES.I
}

function applyGate(state, numQubits, gate) {
  switch (gate.type) {
    case 'BARRIER':
    case 'I':
      return
    case 'SWAP':
      applySwap(state, gate.targets[0], gate.targets[1])
      return
    default:
      applyControlled(state, numQubits, gateMatrix(gate), gate.targets[0], gate.controls || [])
  }
}

// Sample a computational-basis outcome for `qubit`, then project the state
// onto that outcome and renormalize — a real collapse, not a cosmetic marker.
function measureQubit(state, numQubits, qubit, rng) {
  const { re, im } = state
  const dim = re.length
  const qBit = 1 << qubit

  let p1 = 0
  for (let i = 0; i < dim; i++) {
    if (i & qBit) p1 += re[i] * re[i] + im[i] * im[i]
  }

  const outcome = rng() < p1 ? 1 : 0
  const probability = outcome ? p1 : 1 - p1
  const norm = probability > 1e-12 ? 1 / Math.sqrt(probability) : 0

  for (let i = 0; i < dim; i++) {
    if (((i & qBit) ? 1 : 0) === outcome) {
      re[i] *= norm
      im[i] *= norm
    } else {
      re[i] = 0
      im[i] = 0
    }
  }
  return { outcome, probability }
}

// Per-qubit reduced Bloch vector via partial trace.
function reducedBloch(state, numQubits, q) {
  const { re, im } = state
  const dim = re.length
  const qBit = 1 << q
  let rho00 = 0
  let rho11 = 0
  let rho01re = 0
  let rho01im = 0

  for (let i = 0; i < dim; i++) {
    if (i & qBit) continue
    const j = i | qBit
    const a0r = re[i], a0i = im[i]
    const a1r = re[j], a1i = im[j]
    rho00 += a0r * a0r + a0i * a0i
    rho11 += a1r * a1r + a1i * a1i
    // rho01 = a0 * conj(a1)
    rho01re += a0r * a1r + a0i * a1i
    rho01im += a0i * a1r - a0r * a1i
  }

  return { x: 2 * rho01re, y: -2 * rho01im, z: rho00 - rho11 }
}

function labelOf(i, numQubits) {
  let s = ''
  for (let q = numQubits - 1; q >= 0; q--) s += (i >> q) & 1
  return s
}

/**
 * Run the simulation. `circuit` = { numQubits, gates: [...], inits: [...] }.
 * Gates are applied in (column, then min-row) order. A Measure gate samples
 * a real outcome (via `rng`, default Math.random) and collapses the state —
 * pass a fixed `rng` to reproduce a specific shot.
 *
 * `lean` skips the labelled `amplitudes` map and the indexable `statevector`,
 * leaving `probs`, `reducedStates`, `clbits` and the measurement log. Both of
 * those are O(2^n) objects built for the caller's convenience, and trajectory
 * sampling calls this thousands of times and reads neither — building them
 * anyway cost more than the simulation itself.
 *
 * `noise` applies one sampled error history: a depolarizing kick after each
 * gate and a chance of misreading each measurement. One run is a single
 * trajectory, so a noisy circuit is only meaningful over many shots.
 *
 * `ignoreMeasurement` runs the unitary part alone, leaving the pre-measurement
 * state intact. Shot sampling needs it: a Measure sitting at the end of a wire
 * does not change what repeated runs of the circuit report, so sampling the
 * uncollapsed distribution N times is exact and costs one simulation instead
 * of N. It is not a "disable measurement" switch — the collapse is real, and
 * every caller that shows the state to a learner wants it.
 */
export function simulate(circuit, { rng = Math.random, ignoreMeasurement = false, noise = null, lean = false } = {}) {
  const { numQubits, gates = [], inits } = circuit
  const state = buildInitialState(numQubits, inits)

  const ordered = orderedGates(gates)

  // null = never measured. A gate conditioned on an unwritten bit cannot fire;
  // validateCircuit flags that as an error rather than letting it pass silently.
  const clbits = new Array(numQubits).fill(null)
  const measurements = []
  const skipped = []

  for (const gate of ordered) {
    if (gate.type === 'MEASURE') {
      if (ignoreMeasurement) continue
      const qubit = gate.targets[0]
      const { outcome, probability } = measureQubit(state, numQubits, qubit, rng)

      // Readout error, modelled as a flip of the qubit as well as the bit.
      //
      // Strictly, a misread leaves the qubit where it collapsed and only the
      // classical bit lies. But a shot here is read off the final statevector,
      // not off the classical register, so under the strict model readout error
      // would be invisible in the very histogram it is meant to explain.
      // Flipping the qubit keeps the state, the bit and the sampled register
      // telling one story, and lets a conditional gate act on the misread bit —
      // the failure error correction actually has to survive.
      //
      // The cost: a measured qubit that is then reused carries the flip, which
      // the strict model would not. Every measured wire in the templates is an
      // ancilla that is never touched again, so this does not bite in practice.
      let recorded = outcome
      // Hardware Weather hands in per-qubit rates; presets are one scalar.
      const readoutP = noise?.perQubit?.[qubit]?.readout ?? noise?.readout ?? 0
      if (readoutP > 0 && rng() < readoutP) {
        recorded = outcome ^ 1
        applyControlled(state, numQubits, STATIC_MATRICES.X, qubit, [])
      }

      clbits[qubit] = recorded
      measurements.push({
        id: gate.id, qubit, column: gate.column, outcome: recorded, probability,
        ...(recorded !== outcome ? { misread: true } : {}),
      })
      continue
    }

    const clauses = conditionClauses(gate)
    if (clauses.length) {
      // ignoreMeasurement leaves the register unwritten, so a conditional gate
      // has nothing to read. Callers that pass it want the unitary alone, and
      // needsTrajectorySampling keeps them away from conditional circuits.
      const failed = clauses.find(c => clbits[c.bit] !== c.value)
      if (failed) {
        skipped.push({
          id: gate.id,
          bit: failed.bit,
          value: failed.value,
          actual: clbits[failed.bit],
          clauses,
        })
        continue
      }
    }

    applyGate(state, numQubits, gate)

    // A barrier and an identity are drawings, not operations, so nothing to
    // kick. A gate that was skipped by its condition never ran either — it
    // `continue`d above.
    if (noise && gate.type !== 'BARRIER' && gate.type !== 'I') {
      const wires = spanRows(gate)
      const p = wires.length > 1
        ? (noise.perPair?.[pairKey(wires[0], wires[1])] ?? noise.p2)
        : (noise.perQubit?.[wires[0]]?.p1 ?? noise.p1)
      applyGateNoise(state, numQubits, wires, p, rng, noise.channel)
    }
  }

  const { re, im } = state
  const dim = re.length

  // Probabilities
  const probs = {}
  for (let i = 0; i < dim; i++) {
    const p = re[i] * re[i] + im[i] * im[i]
    if (p > 1e-12) probs[labelOf(i, numQubits)] = p
  }

  // Reduced single-qubit states
  const reducedStates = []
  for (let q = 0; q < numQubits; q++) reducedStates.push(reducedBloch(state, numQubits, q))

  // Labelled amplitudes, and the indexable {re, im} form the lesson modules
  // read. Both are built once here rather than being the working
  // representation, and skipped entirely when the caller has said it wants
  // neither.
  let amplitudes
  let statevector
  if (!lean) {
    amplitudes = {}
    statevector = new Array(dim)
    for (let i = 0; i < dim; i++) {
      amplitudes[labelOf(i, numQubits)] = { real: re[i], imag: im[i] }
      statevector[i] = { re: re[i], im: im[i] }
    }
  }

  return { statevector, amplitudes, probs, reducedStates, measurements, clbits, skipped }
}

function spanRows(gate) {
  return [...(gate.targets || []), ...(gate.controls || [])]
}

// Execution order: column first, then top wire, matching how the canvas reads.
function orderedGates(gates) {
  return [...gates].sort((a, b) => {
    if (a.column !== b.column) return a.column - b.column
    return Math.min(...spanRows(a)) - Math.min(...spanRows(b))
  })
}

// ── Noise ────────────────────────────────────────────────────────────────────
//
// Monte-Carlo trajectories, not a density matrix: one sampled error history per
// shot, averaged over many. That keeps the engine a statevector engine (a
// density matrix is O(4^n) and a second implementation of every gate) and it
// reuses the trajectory sampling shots already needed.
//
// Noise is a simulation setting, never part of the circuit. A saved project
// stays a pure circuit, exports stay exact, and a lesson lab is unaffected.

// Two channels, because which one you pick changes the conclusion. Depolarizing
// is what real hardware does and the honest default. Bit-flip is the textbook
// channel the three-qubit code is built for: under depolarizing that code is
// strictly *worse* than a bare qubit — it cannot touch a Z error, and its
// syndrome CNOTs inject more noise than the correction removes — so the classic
// "error correction wins below threshold" demonstration needs this channel to
// be the honest one rather than a rigged one.
export const NOISE_CHANNELS = [
  { id: 'depolarizing', label: 'Depolarizing', blurb: 'Random X, Y or Z — what real hardware does.' },
  { id: 'bitflip', label: 'Bit-flip', blurb: 'X errors only — the channel the 3-qubit code corrects.' },
]

// Two-qubit error dominates on real hardware and is the number people quote, so
// presets are named for it. Idling/T1-T2 is deliberately absent: it needs gate
// durations, which the circuit model does not carry.
export const NOISE_PRESETS = [
  { id: 'off', label: 'Off', p1: 0, p2: 0, readout: 0 },
  { id: 'low', label: '1%', p1: 0.001, p2: 0.01, readout: 0.01 },
  { id: 'mid', label: '3%', p1: 0.005, p2: 0.03, readout: 0.03 },
  { id: 'high', label: '10%', p1: 0.02, p2: 0.10, readout: 0.08 },
]

export const isNoisy = noise =>
  !!noise && ((noise.p1 > 0) || (noise.p2 > 0) || (noise.readout > 0))

const PAULI_ORDER = ['I', 'X', 'Y', 'Z']

// Coupler key, orientation-free: a CX from 0→1 and 1→0 share the same hardware pair.
const pairKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`)

/**
 * Sample one gate error on `wires` with strength p.
 *
 * Depolarizing is the joint channel: with probability p, one of the 4^k - 1
 * non-identity Pauli strings, uniformly. Sampling an integer in [1, 4^k - 1]
 * and reading it in base 4 gives exactly that, with the all-identity string
 * excluded because it is the "no error" branch.
 *
 * Bit-flip is the textbook independent channel: each wire takes an X with
 * probability p on its own, so a two-qubit gate can flip both.
 */
function applyGateNoise(state, numQubits, wires, p, rng, channel) {
  if (!(p > 0)) return

  if (channel === 'bitflip') {
    for (const wire of wires) {
      if (rng() < p) applyControlled(state, numQubits, STATIC_MATRICES.X, wire, [])
    }
    return
  }

  if (rng() >= p) return
  let pick = 1 + Math.floor(rng() * (4 ** wires.length - 1))
  for (const wire of wires) {
    const which = pick % 4
    pick = Math.floor(pick / 4)
    if (which === 0) continue
    applyControlled(state, numQubits, STATIC_MATRICES[PAULI_ORDER[which]], wire, [])
  }
}

// ── Shot sampling ────────────────────────────────────────────────────────────
//
// "Run it 1024 times and plot what came back" is how every real device reports
// a circuit, and it is the only view in which sampling noise — the reason
// shot count matters at all — is visible. The exact distribution stays on the
// chart as a reference line so the learner watches the bars converge onto it.
//
// A shot here means: run the circuit, then read every wire. Explicit Measure
// gates are about *when* a wire collapses, not about which wires get reported.

export const SHOT_PRESETS = [128, 1024, 8192]

// Trajectory sampling re-runs the whole simulation per shot, so its ceiling is
// a work budget rather than a fixed count: one run costs O(2^n · gates), which
// a two-qubit circuit can afford thousands of times over and an eight-qubit one
// cannot. A flat cap throttled the cheap circuits — the common case once noise
// is on, since any noise forces this path — to protect the expensive ones.
// ~300k amplitude-updates per millisecond measured on the typed-array core, so
// this budget is roughly 200ms of work for the most expensive circuit. It was
// set an order of magnitude lower against the old object-per-amplitude engine.
const TRAJECTORY_OP_BUDGET = 6e7
const MIN_TRAJECTORY_SHOTS = 256

export const MAX_SHOTS = 8192

export function trajectoryShotCap(circuit) {
  const n = circuit.numQubits
  const gates = (circuit.gates || []).length
  // Gates are not the only per-run cost: building the initial state is one
  // sweep, the probabilities another, and the reduced state of every qubit is
  // n more. A gateless 12-qubit circuit is 14 sweeps, not the ~1 that counting
  // gates alone implies, and costing it as ~1 let the sampler take seconds.
  const perRun = (1 << n) * (gates + n + 2)
  const affordable = Math.floor(TRAJECTORY_OP_BUDGET / perRun)
  return Math.max(MIN_TRAJECTORY_SHOTS, Math.min(MAX_SHOTS, affordable))
}

/**
 * True when the circuit's behaviour depends on a measurement outcome, so the
 * shot distribution has to be built one trajectory at a time.
 *
 * This is the line between the two sampling strategies. Measurements that sit
 * at the end of their wire commute with reading the register, so the shot
 * distribution is exactly |amplitude|² of the uncollapsed state — one
 * simulation, sampled N times. Two things break that:
 *
 *   - a gate acting on an already-measured wire, which dephases the register
 *     partway through and leaves a mixed state no single statevector describes;
 *   - a conditional gate, which by definition does something different
 *     depending on what the measurement returned.
 *
 * Either way the run has to be replayed per shot.
 */
export function needsTrajectorySampling(circuit) {
  const measured = new Set()
  for (const gate of orderedGates(circuit.gates || [])) {
    if (gate.type === 'MEASURE') {
      measured.add(gate.targets[0])
      continue
    }
    if (conditionClauses(gate).length) return true
    // Barriers and identities touch a wire without acting on it.
    if (gate.type === 'BARRIER' || gate.type === 'I') continue
    if (spanRows(gate).some(w => measured.has(w))) return true
  }
  return false
}

// Inverse-CDF sampler over a { label: probability } map. Builds the cumulative
// table once, then each draw is a binary search — O(2^n + shots) overall
// rather than O(2^n · shots).
function makeSampler(probs) {
  const labels = Object.keys(probs)
  if (labels.length === 0) return null
  const cum = new Float64Array(labels.length)
  let acc = 0
  for (let i = 0; i < labels.length; i++) {
    acc += probs[labels[i]]
    cum[i] = acc
  }
  if (acc <= 0) return null
  return u => {
    const x = u * acc
    let lo = 0
    let hi = labels.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (cum[mid] < x) lo = mid + 1
      else hi = mid
    }
    return labels[lo]
  }
}

/**
 * Run `shots` repetitions of `circuit` and tally the basis state read off the
 * full register each time.
 *
 * Returns { counts, shots, mode, exact, amplitudes, truncated }:
 *   counts     — label → number of times it came up
 *   shots      — repetitions actually run (see `truncated`)
 *   mode       — 'exact' | 'trajectory', see needsTrajectorySampling. Any
 *                noise forces 'trajectory': every run has its own error history,
 *                so there is no single distribution to draw from
 *   exact      — the distribution the counts are converging to, for the
 *                reference overlay
 *   amplitudes — the underlying statevector in 'exact' mode; null in
 *                'trajectory' mode, where the register is in a mixed state and
 *                there is no statevector to show
 *   reducedStates — per-qubit Bloch vectors of the ensemble. A Bloch vector is
 *                linear in the density matrix, so averaging it across
 *                trajectories gives the reduced state of the mixture exactly.
 *                That is what keeps the Bloch view correct in the one mode
 *                where the statevector and Q-sphere views cannot be
 *   truncated  — true when the requested shot count exceeded the trajectory cap
 */
export function sampleShots(circuit, shots, { rng = Math.random, noise = null } = {}) {
  const requested = Math.max(1, Math.floor(shots))
  const counts = {}
  const bump = label => { counts[label] = (counts[label] || 0) + 1 }

  if (!isNoisy(noise) && !needsTrajectorySampling(circuit)) {
    const sim = simulate(circuit, { ignoreMeasurement: true })
    const draw = makeSampler(sim.probs)
    if (!draw) {
      return { counts, shots: 0, mode: 'exact', exact: {}, amplitudes: {},
        reducedStates: sim.reducedStates, truncated: false }
    }
    for (let i = 0; i < requested; i++) bump(draw(rng()))
    return {
      counts,
      shots: requested,
      mode: 'exact',
      exact: sim.probs,
      amplitudes: sim.amplitudes,
      reducedStates: sim.reducedStates,
      truncated: false,
    }
  }

  const runs = Math.min(requested, trajectoryShotCap(circuit))
  // The reference curve is the trajectory-averaged distribution — the diagonal
  // of the mixed state. Averaging the per-run probabilities converges on it far
  // faster than the counts do, which is the point of drawing them apart.
  const totals = {}
  const blochSums = Array.from({ length: circuit.numQubits }, () => ({ x: 0, y: 0, z: 0 }))
  for (let i = 0; i < runs; i++) {
    const sim = simulate(circuit, { rng, noise, lean: true })
    const draw = makeSampler(sim.probs)
    if (draw) bump(draw(rng()))
    for (const label of Object.keys(sim.probs)) {
      totals[label] = (totals[label] || 0) + sim.probs[label]
    }
    sim.reducedStates.forEach((v, q) => {
      blochSums[q].x += v.x
      blochSums[q].y += v.y
      blochSums[q].z += v.z
    })
  }
  const exact = {}
  for (const label of Object.keys(totals)) exact[label] = totals[label] / runs

  return {
    counts,
    shots: runs,
    mode: 'trajectory',
    exact,
    amplitudes: null,
    reducedStates: blochSums.map(v => ({ x: v.x / runs, y: v.y / runs, z: v.z / runs })),
    truncated: runs < requested,
  }
}
