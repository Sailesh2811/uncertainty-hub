// Numerics for the Bell State / CHSH project lab (components/projects/BellLab.jsx).
//
// Two qubits are small enough to write out by hand, and every gate the lab
// offers (H, Z, CNOT, X, and the RY rotations that choose a measurement angle)
// has real matrix entries, so the state is four real amplitudes. That keeps
// this file readable next to the physics it implements.
//
// Conventions, chosen to match the project's Qiskit code track exactly:
//   * basis order |q0 q1⟩ = 00, 01, 10, 11, with q0 the high bit;
//   * Alice holds q0 and Bob holds q1;
//   * "measure at angle θ" means apply RY(−2θ) and then measure in Z, which is
//     measuring along the direction 2θ in the x–z plane of the Bloch sphere.
//     For Φ+ this gives E(θa, θb) = cos 2(θa − θb).

const INV_SQRT2 = 1 / Math.SQRT2

export const BASIS = ['00', '01', '10', '11']

/** The value a pre-agreed classical strategy can never beat. */
export const CLASSICAL_LIMIT = 2
/** Tsirelson's bound: the largest |S| quantum mechanics allows, 2√2. */
export const TSIRELSON = 2 * Math.SQRT2

const DEG = Math.PI / 180

function applySingle(state, qubit, m) {
  const mask = qubit === 0 ? 2 : 1
  const out = state.slice()
  for (let i = 0; i < 4; i++) {
    if ((i & mask) === 0) {
      const i1 = i | mask
      out[i] = m[0] * state[i] + m[1] * state[i1]
      out[i1] = m[2] * state[i] + m[3] * state[i1]
    }
  }
  return out
}

function applyCNOT(state) {
  // Control q0 (high bit), target q1 (low bit): swap |10⟩ and |11⟩.
  return [state[0], state[1], state[3], state[2]]
}

const H = [INV_SQRT2, INV_SQRT2, INV_SQRT2, -INV_SQRT2]
const Z = [1, 0, 0, -1]
const X = [0, 1, 1, 0]
const ry = (phi) => [Math.cos(phi / 2), -Math.sin(phi / 2), Math.sin(phi / 2), Math.cos(phi / 2)]

/**
 * The circuit the lab draws, in order: H on q0, Z on q0, CNOT q0→q1, X on q1.
 * Any subset can be switched on; those four together reach all four Bell states.
 */
export function buildState({ h, phase, cnot, flip }) {
  let s = [1, 0, 0, 0]
  if (h) s = applySingle(s, 0, H)
  if (phase) s = applySingle(s, 0, Z)
  if (cnot) s = applyCNOT(s)
  if (flip) s = applySingle(s, 1, X)
  return s
}

export const probabilities = (state) => state.map((a) => a * a)

/**
 * Concurrence of a real two-qubit pure state: 2|ad − bc|. It is 0 for a
 * product state and 1 for a maximally entangled one.
 */
export const concurrence = ([a, b, c, d]) => 2 * Math.abs(a * d - b * c)

const BELL_STATES = [
  { id: 'phi+', name: 'Φ+', ket: '(|00⟩ + |11⟩)/√2', amps: [INV_SQRT2, 0, 0, INV_SQRT2] },
  { id: 'phi-', name: 'Φ−', ket: '(|00⟩ − |11⟩)/√2', amps: [INV_SQRT2, 0, 0, -INV_SQRT2] },
  { id: 'psi+', name: 'Ψ+', ket: '(|01⟩ + |10⟩)/√2', amps: [0, INV_SQRT2, INV_SQRT2, 0] },
  { id: 'psi-', name: 'Ψ−', ket: '(|01⟩ − |10⟩)/√2', amps: [0, INV_SQRT2, -INV_SQRT2, 0] },
]

/** The Bell state this is, up to a global sign, or null. */
export function bellStateOf(state) {
  const near = (u, v) => u.every((x, i) => Math.abs(x - v[i]) < 1e-9)
  return BELL_STATES.find((b) => near(state, b.amps) || near(state, b.amps.map((x) => -x))) || null
}

/** Rotate each qubit to its measurement angle (degrees), ready for a Z readout. */
export function rotateForMeasurement(state, thetaAliceDeg, thetaBobDeg) {
  let s = applySingle(state, 0, ry(-2 * thetaAliceDeg * DEG))
  s = applySingle(s, 1, ry(-2 * thetaBobDeg * DEG))
  return s
}

/** Exact correlation E = P(same) − P(different) at the given angles. */
export function correlation(state, thetaAliceDeg, thetaBobDeg) {
  const p = probabilities(rotateForMeasurement(state, thetaAliceDeg, thetaBobDeg))
  return p[0] + p[3] - p[1] - p[2]
}

/**
 * The four setting pairs of one CHSH experiment, in the order they enter
 * S = E(a, b) + E(a, b′) + E(a′, b) − E(a′, b′). `x` and `y` are the
 * referee's question bits: the round is won when a ⊕ b = x ∧ y.
 */
export const CHSH_PAIRS = [
  { key: 'ab', x: 0, y: 0, sign: 1, label: 'a, b' },
  { key: 'abp', x: 0, y: 1, sign: 1, label: 'a, b′' },
  { key: 'apb', x: 1, y: 0, sign: 1, label: 'a′, b' },
  { key: 'apbp', x: 1, y: 1, sign: -1, label: 'a′, b′' },
]

const angleFor = (angles, x, y) => [x ? angles.ap : angles.a, y ? angles.bp : angles.b]

/** Exact S for a state and a set of angles { a, ap, b, bp } in degrees. */
export function exactS(state, angles) {
  return CHSH_PAIRS.reduce((sum, pr) => {
    const [ta, tb] = angleFor(angles, pr.x, pr.y)
    return sum + pr.sign * correlation(state, ta, tb)
  }, 0)
}

/** The textbook optimum for Φ+, in the code track's convention. */
export const STANDARD_ANGLES = { a: 0, ap: 45, b: 22.5, bp: -22.5 }

/**
 * The best of the standard angle sets for this state. Φ+ and Ψ− reach 2√2 at
 * the textbook angles; Φ− and Ψ+ correlate along mirrored directions and
 * score 0 there, so they need Bob's angles reflected. Choosing among the four
 * reflections covers all four Bell states.
 */
export function bestAngles(state) {
  const candidates = [
    STANDARD_ANGLES,
    { a: 0, ap: 45, b: -22.5, bp: 22.5 },
    { a: 0, ap: -45, b: 22.5, bp: -22.5 },
    { a: 0, ap: -45, b: -22.5, bp: 22.5 },
  ]
  return candidates.reduce((best, c) => (
    Math.abs(exactS(state, c)) > Math.abs(exactS(state, best)) + 1e-9 ? c : best
  ), candidates[0])
}

function sampleIndex(p, rng) {
  const r = rng()
  let acc = 0
  for (let i = 0; i < 3; i++) {
    acc += p[i]
    if (r < acc) return i
  }
  return 3
}

/** Sample `shots` standard-basis readouts of both qubits. Returns counts by BASIS index. */
export function sampleCounts(state, shots, rng = Math.random) {
  const p = probabilities(state)
  const counts = [0, 0, 0, 0]
  for (let s = 0; s < shots; s++) counts[sampleIndex(p, rng)]++
  return counts
}

/** One readout as [aliceBit, bobBit]. */
export function sampleOnce(state, rng = Math.random) {
  const i = sampleIndex(probabilities(state), rng)
  return [i >> 1, i & 1]
}

export const CHSH_SOURCES = [
  {
    id: 'quantum',
    label: 'Entangled pair',
    blurb: 'Alice and Bob each hold one qubit of the state you built.',
  },
  {
    id: 'classical',
    label: 'Pre-agreed answers',
    blurb: 'No qubits. Both players always answer 0. This is the best any fixed plan can do.',
  },
  {
    id: 'random',
    label: 'Independent coins',
    blurb: 'No qubits, no plan. Each player flips a fair coin.',
  },
]

/**
 * Play `rounds` CHSH rounds. Each round the referee picks x and y at random,
 * the players answer with one bit each, and the tallies are kept per setting
 * pair. Real experiments pick the settings at random for the same reason:
 * the players must not know in advance which question they will get.
 *
 * `flipBob` lets Bob invert his answer. That is a legitimate strategy, and it
 * is how a pair that always disagrees (negative S) still wins the game.
 */
export function playChsh({ state, angles, rounds, source = 'quantum', flipBob = false, rng = Math.random }) {
  const tally = Object.fromEntries(CHSH_PAIRS.map((p) => [p.key, { n: 0, same: 0, bobOnes: 0 }]))
  const aliceBobOnes = { a: { n: 0, bobOnes: 0 }, ap: { n: 0, bobOnes: 0 } }
  const probsByPair = {}
  if (source === 'quantum') {
    for (const pr of CHSH_PAIRS) {
      const [ta, tb] = angleFor(angles, pr.x, pr.y)
      probsByPair[pr.key] = probabilities(rotateForMeasurement(state, ta, tb))
    }
  }

  let wins = 0
  for (let r = 0; r < rounds; r++) {
    const x = rng() < 0.5 ? 0 : 1
    const y = rng() < 0.5 ? 0 : 1
    const pr = CHSH_PAIRS.find((p) => p.x === x && p.y === y)
    let a
    let b
    if (source === 'quantum') {
      const i = sampleIndex(probsByPair[pr.key], rng)
      a = i >> 1
      b = i & 1
    } else if (source === 'classical') {
      a = 0
      b = 0
    } else {
      a = rng() < 0.5 ? 0 : 1
      b = rng() < 0.5 ? 0 : 1
    }
    if (flipBob) b ^= 1
    const t = tally[pr.key]
    t.n++
    if (a === b) t.same++
    t.bobOnes += b
    const side = x ? aliceBobOnes.ap : aliceBobOnes.a
    side.n++
    side.bobOnes += b
    if ((a ^ b) === (x & y)) wins++
  }

  const pairs = CHSH_PAIRS.map((p) => {
    const t = tally[p.key]
    const E = t.n ? (2 * t.same - t.n) / t.n : 0
    return { ...p, n: t.n, E }
  })
  const S = pairs.reduce((sum, p) => sum + p.sign * p.E, 0)
  // Standard error of S: each E is a mean of ±1 outcomes with variance 1 − E².
  const sigma = Math.sqrt(pairs.reduce((v, p) => v + (p.n ? (1 - p.E * p.E) / p.n : 0), 0))
  return {
    rounds,
    pairs,
    S,
    sigma,
    winRate: rounds ? wins / rounds : 0,
    // No-signalling check: how often Bob sees 1, split by Alice's setting.
    bobOnesGivenA: aliceBobOnes.a.n ? aliceBobOnes.a.bobOnes / aliceBobOnes.a.n : null,
    bobOnesGivenAp: aliceBobOnes.ap.n ? aliceBobOnes.ap.bobOnes / aliceBobOnes.ap.n : null,
  }
}

/** Win probability implied by S when the four questions are equally likely. */
export const winRateFromS = (S) => 0.5 + S / 8
