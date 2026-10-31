/**
 * Open Quantum Systems: the teaching module behind the QTM 02 lesson of that
 * name.
 *
 * One qubit, one environment, one master equation. Conventions follow the
 * rest of the site:
 *   * complex numbers are [re, im] pairs, matrices are arrays of rows;
 *   * |0⟩ is the ground state and |1⟩ the excited state, so amplitude damping
 *     takes |1⟩ to |0⟩ (as in noise_model and quantum_channels);
 *   * the Bloch vector is (Tr ρX, Tr ρY, Tr ρZ), so the ground state is
 *     z = +1 and ρ01 = (x − iy)/2;
 *   * ħ = 1, times are in microseconds and angular rates in rad/µs. A
 *     frequency f in MHz is the angular rate 2πf.
 *
 * The model is the Lindblad (GKSL) master equation
 *   dρ/dt = −i[H, ρ] + Σk (Lk ρ Lk† − ½{Lk†Lk, ρ})
 * with H = (Δ/2)Z + (Ω/2)X in the frame rotating with the drive, the
 * relaxation jump √Γ1 σ− (σ− = |0⟩⟨1|), and the dephasing jump √(Γφ/2) Z,
 * which damps the coherence at exactly Γφ. A warm environment adds an upward
 * jump √(Γ1 p) σ+ and weakens the downward one to √(Γ1 (1 − p)), so the
 * qubit relaxes to the Gibbs state with excited population p.
 *
 * Every number the chapter, its figures, the lab and the quiz quote comes
 * from here; OpenQuantumSystemsChapter.test.jsx and LindbladLab.test.jsx pin
 * them, and openSystems.test.js checks the closed forms against an RK4
 * integration of the master equation itself.
 */
import {
  densityOf, partialTrace, withEnvironment, dephasingUnitary, purity, KETS, seededRng,
} from '../quantum/densityMatrix.js'
import { excitedPopulation, ratio as ratioOf } from '../toolkit/statisticsNoise.js'

// hf/kT and the Gibbs excited population, from the Statistics and Noise lesson.
export { purity, excitedPopulation, ratioOf, seededRng }

export const TAU = 2 * Math.PI
export const deg = (d) => (d * Math.PI) / 180
/** A frequency in MHz as an angular rate in rad/µs. */
export const angular = (fMHz) => TAU * fMHz

// ── 2 × 2 complex matrices ─────────────────────────────────────────────────

const c = (re, im = 0) => [re, im]
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]]
const csub = (a, b) => [a[0] - b[0], a[1] - b[1]]
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const cscale = (a, s) => [a[0] * s, a[1] * s]
const cconj = (a) => [a[0], -a[1]]

const mmul = (A, B) => A.map((row) => B[0].map((_, j) => row.reduce((s, a, k) => cadd(s, cmul(a, B[k][j])), c(0))))
const madd = (A, B) => A.map((row, i) => row.map((v, j) => cadd(v, B[i][j])))
const msub = (A, B) => A.map((row, i) => row.map((v, j) => csub(v, B[i][j])))
const mscale = (A, s) => A.map((row) => row.map((v) => cscale(v, s)))
const dag = (A) => A.map((row, i) => row.map((_, j) => cconj(A[j][i])))
/** Multiply by −i: (a + ib)(−i) = b − ia. */
const mMinusI = (A) => A.map((row) => row.map(([a, b]) => [b, -a]))
const trProd = (A, B) => mmul(A, B).reduce((s, row, i) => s + row[i][0], 0)

export const SX = [[c(0), c(1)], [c(1), c(0)]]
export const SY = [[c(0), c(0, -1)], [c(0, 1), c(0)]]
export const SZ = [[c(1), c(0)], [c(0), c(-1)]]
export const SIGMA_MINUS = [[c(0), c(1)], [c(0), c(0)]]
export const SIGMA_PLUS = [[c(0), c(0)], [c(1), c(0)]]
const ID = [[c(1), c(0)], [c(0), c(1)]]

// ── states ─────────────────────────────────────────────────────────────────

/** ρ = (I + xX + yY + zZ)/2. */
export function rhoOf({ x = 0, y = 0, z = 0 }) {
  return [
    [c((1 + z) / 2), c(x / 2, -y / 2)],
    [c(x / 2, y / 2), c((1 - z) / 2)],
  ]
}

export function blochOfRho(rho) {
  return { x: trProd(rho, SX), y: trProd(rho, SY), z: trProd(rho, SZ) }
}

/** The starting states the figures and the lab offer. */
export const STARTS = {
  one: { label: '|1⟩', bloch: { x: 0, y: 0, z: -1 } },
  plus: { label: '|+⟩', bloch: { x: 1, y: 0, z: 0 } },
  zero: { label: '|0⟩', bloch: { x: 0, y: 0, z: 1 } },
}

/** Tr ρ² from a Bloch vector: (1 + |r|²)/2. */
export const purityOfBloch = ({ x, y, z }) => (1 + x * x + y * y + z * z) / 2

/** ρ11, the excited population. */
export const excitedOf = (r) => (1 - r.z) / 2

/** |ρ01|, the size of the coherence. */
export const coherenceOf = (r) => Math.hypot(r.x, r.y) / 2

// ── part 01: what a unitary cannot do ──────────────────────────────────────

/**
 * Purity after a closed (unitary) evolution: unchanged. Purity after a qubit
 * in |1⟩ relaxes for a time t: populations e^(−t/T1) and 1 − e^(−t/T1), no
 * coherence.
 */
export function relaxedPurity(t, T1) {
  const p1 = Math.exp(-t / T1)
  return p1 * p1 + (1 - p1) * (1 - p1)
}

// ── part 02 and 03: the environment and the partial trace ──────────────────

/**
 * The system starts in |+⟩ and the environment qubit in |0⟩. The environment
 * turns by θ only when the system is |1⟩ (dephasingUnitary in
 * densityMatrix.js). Returns the system's reduced ρ, its coherence |ρ01|,
 * its purity, and the overlap ⟨E0|E1⟩ = cos θ of the two environment states.
 */
export function entangleWithEnvironment(theta) {
  const pair = withEnvironment(densityOf(KETS['|+>']), dephasingUnitary(theta))
  const rho = partialTrace(pair, 'A')
  return {
    rho,
    coherence: Math.hypot(rho[0][1][0], rho[0][1][1]),
    purity: purity(rho),
    overlap: Math.cos(theta),
  }
}

/**
 * n environment qubits, each turned by θ when the system is |1⟩. Each one
 * multiplies the coherence by cos θ, so |ρ01| = ½ cosⁿ θ for |+⟩, and a
 * pointer state (|0⟩ or |1⟩) is left alone.
 */
export const coherenceAfter = (n, theta) => 0.5 * Math.cos(theta) ** n

/** For small θ, cosⁿ θ ≈ exp(−nθ²/2): decay exponential in the number of kicks. */
export const coherenceSmallAngle = (n, theta) => 0.5 * Math.exp((-n * theta * theta) / 2)

export const purityFromCoherence = (coh, pop1 = 0.5) => pop1 * pop1 + (1 - pop1) * (1 - pop1) + 2 * coh * coh

// ── part 04: the Lindblad equation ─────────────────────────────────────────

/** dρ/dt for H and a list of jump operators. Returns the parts as well. */
export function lindbladParts(rho, { H, jumps }) {
  const comm = msub(mmul(H, rho), mmul(rho, H))
  const unitary = mMinusI(comm)
  let jump = rho.map((row) => row.map(() => c(0)))
  let noJump = rho.map((row) => row.map(() => c(0)))
  for (const L of jumps) {
    const Ld = dag(L)
    const LdL = mmul(Ld, L)
    jump = madd(jump, mmul(mmul(L, rho), Ld))
    noJump = msub(noJump, mscale(madd(mmul(LdL, rho), mmul(rho, LdL)), 0.5))
  }
  return { unitary, jump, noJump, total: madd(madd(unitary, jump), noJump) }
}

export const lindbladRhs = (rho, model) => lindbladParts(rho, model).total

/** Rates from times; Infinity means "no such process". */
export const rateOf = (T) => (Number.isFinite(T) && T > 0 ? 1 / T : 0)

/** 1/T2 = 1/(2T1) + 1/Tφ. */
export const t2Of = (T1, Tphi) => 1 / (rateOf(T1) / 2 + rateOf(Tphi))

/** The pure dephasing time that, with T1, gives T2. Infinity when T2 = 2T1. */
export function tphiOf(T1, T2) {
  const r = 1 / T2 - rateOf(T1) / 2
  return r <= 1e-15 ? Infinity : 1 / r
}

/**
 * The qubit's master equation. T1 and Tphi in µs (Infinity switches a
 * process off); omega and delta in rad/µs; pth the thermal excited
 * population the environment would leave on its own.
 */
export function qubitModel({ T1 = Infinity, Tphi = Infinity, omega = 0, delta = 0, pth = 0 } = {}) {
  const g1 = rateOf(T1)
  const gp = rateOf(Tphi)
  const H = madd(mscale(SZ, delta / 2), mscale(SX, omega / 2))
  const jumps = []
  if (g1 > 0) {
    jumps.push(mscale(SIGMA_MINUS, Math.sqrt(g1 * (1 - pth))))
    if (pth > 0) jumps.push(mscale(SIGMA_PLUS, Math.sqrt(g1 * pth)))
  }
  if (gp > 0) jumps.push(mscale(SZ, Math.sqrt(gp / 2)))
  return { H, jumps }
}

// ── part 05: the closed form with no drive ─────────────────────────────────

/**
 * The undriven qubit at time t, from the Bloch vector r0:
 *   z(t) = zeq + (z0 − zeq) e^(−t/T1), zeq = 1 − 2 pth;
 *   ρ01(t) = ρ01(0) e^(−t/T2) e^(−iΔt).
 */
export function freeDecay(r0, t, { T1 = Infinity, Tphi = Infinity, delta = 0, pth = 0 } = {}) {
  const zeq = 1 - 2 * pth
  const z = zeq + (r0.z - zeq) * Math.exp(-t * rateOf(T1))
  const env = Math.exp(-t / t2Of(T1, Tphi))
  // ρ01 = (x − iy)/2 rotates as e^(−iΔt): x + iy rotates as e^(+iΔt).
  const cs = Math.cos(delta * t)
  const sn = Math.sin(delta * t)
  return { x: env * (r0.x * cs - r0.y * sn), y: env * (r0.x * sn + r0.y * cs), z }
}

// ── numerical integration ──────────────────────────────────────────────────

/** One RK4 step of the master equation. */
export function rk4Step(rho, model, h) {
  const k1 = lindbladRhs(rho, model)
  const k2 = lindbladRhs(madd(rho, mscale(k1, h / 2)), model)
  const k3 = lindbladRhs(madd(rho, mscale(k2, h / 2)), model)
  const k4 = lindbladRhs(madd(rho, mscale(k3, h)), model)
  return madd(rho, mscale(madd(madd(k1, mscale(k2, 2)), madd(mscale(k3, 2), k4)), h / 6))
}

/**
 * Integrate from the Bloch vector r0 for tEnd µs in steps of h, keeping every
 * `every`-th sample. Returns [{ t, r }].
 */
export function evolve(r0, model, tEnd, h, every = 1) {
  let rho = rhoOf(r0)
  const n = Math.round(tEnd / h)
  const out = [{ t: 0, r: blochOfRho(rho) }]
  for (let i = 1; i <= n; i += 1) {
    rho = rk4Step(rho, model, h)
    if (i % every === 0 || i === n) out.push({ t: i * h, r: blochOfRho(rho) })
  }
  return out
}

// ── part 07: the Bloch equations and the steady state ──────────────────────

/**
 * The master equation for one qubit is linear in r: dr/dt = M r + b. Read M
 * and b off the right-hand side by applying it to I/2 and σk/2.
 */
export function blochEquations(model) {
  const half = (A) => mscale(A, 0.5)
  const paulis = [SX, SY, SZ]
  const comp = (rho) => paulis.map((P) => trProd(lindbladRhs(rho, model), P))
  const b = comp(half(ID))
  const cols = paulis.map((P) => comp(half(P)))
  const M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => cols[j][i]))
  return { M, b }
}

function solve3(M, rhs) {
  const det = (A) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1])
    - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0])
    + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0])
  const D = det(M)
  return [0, 1, 2].map((k) => det(M.map((row, i) => row.map((v, j) => (j === k ? rhs[i] : v)))) / D)
}

/** The state the master equation settles to: M r + b = 0. */
export function steadyState(model) {
  const { M, b } = blochEquations(model)
  const [x, y, z] = solve3(M, b.map((v) => -v))
  return { x, y, z }
}

/**
 * The textbook closed form for the steady excited population of a driven,
 * damped qubit (Γ1 = 1/T1, Γ2 = 1/T2, no thermal excitation):
 *   ρ11 = (Ω² Γ2 / 2Γ1) / (Δ² + Γ2² + Ω² Γ2/Γ1).
 * It saturates at ½ for a strong drive.
 */
export function steadyExcited({ T1, Tphi = Infinity, omega, delta = 0 }) {
  const g1 = rateOf(T1)
  const g2 = 1 / t2Of(T1, Tphi)
  const s = (omega * omega * g2) / g1
  return s / 2 / (delta * delta + g2 * g2 + s)
}

// ── part 06: how T1 and T2 are measured ────────────────────────────────────

/**
 * Ramsey on resonance or detuned: π/2 about y, a free wait t, π/2 about y,
 * then read P1. The wait's relaxation of z ends up on x and is not read, so
 *   P1 = ½ (1 + e^(−t/T2) e^(−σ²t²/2) cos Δt),
 * where σ is the standard deviation of a static, shot-to-shot spread of the
 * detuning (Gaussian), which an echo would remove.
 */
export const ramseyP1 = (t, { T2, delta = 0, sigma = 0 }) =>
  0.5 * (1 + Math.exp(-t / T2) * Math.exp((-sigma * sigma * t * t) / 2) * Math.cos(delta * t))

/** The Ramsey envelope, e^(−t/T2) e^(−σ²t²/2), and the echo envelope, e^(−t/T2). */
export const ramseyEnvelope = (t, T2, sigma = 0) => Math.exp(-t / T2) * Math.exp((-sigma * sigma * t * t) / 2)
export const echoEnvelope = (t, T2) => Math.exp(-t / T2)

/** T2*: the wait at which the Ramsey envelope falls to 1/e. */
export function t2Star(T2, sigma) {
  if (sigma === 0) return T2
  const a = (sigma * sigma) / 2
  const b = 1 / T2
  return (-b + Math.sqrt(b * b + 4 * a)) / (2 * a)
}

/** Rotate a Bloch vector by π/2 about y: (x, y, z) → (z, y, −x). */
export const ry90 = ({ x, y, z }) => ({ x: z, y, z: -x })

/** The same Ramsey sequence run on the model, for checking ramseyP1. */
export function ramseySimulated(t, opts) {
  const r = ry90(freeDecay(ry90(STARTS.zero.bloch), t, opts))
  return excitedOf(r)
}

/** Times 0, step, …, (n − 1) step. */
export const grid = (n, step) => Array.from({ length: n }, (_, i) => i * step)

/** Count successes in `shots` tries at probability p. */
function binomial(p, shots, rng) {
  let k = 0
  for (let i = 0; i < shots; i += 1) if (rng() < p) k += 1
  return k
}

/**
 * Inversion recovery: prepare |1⟩, wait t, read P1 with `shots` shots. The
 * signal is P1 = e^(−t/T1). Returns [{ t, y }] with y the measured P1.
 */
export function measureT1({ T1, times, shots, seed }) {
  const rng = seededRng(seed)
  return times.map((t) => ({ t, y: binomial(Math.exp(-t / T1), shots, rng) / shots }))
}

/**
 * Ramsey on resonance: P1 = ½(1 + e^(−t/T2)), so y = 2 P1 − 1 = e^(−t/T2) is
 * the coherence left. Returns [{ t, y }] with y from `shots` shots.
 */
export function measureT2({ T2, times, shots, seed }) {
  const rng = seededRng(seed)
  return times.map((t) => ({ t, y: (2 * binomial(ramseyP1(t, { T2 }), shots, rng)) / shots - 1 }))
}

/**
 * Fit y = A e^(−t/τ) by a straight line through ln y, each point weighted by
 * y² (the shot noise on ln y grows as y shrinks). Points with y below
 * `floor` are dropped, because their logarithm is mostly noise.
 */
export function fitDecay(points, floor = 0.05) {
  const use = points.filter((p) => p.y > floor)
  let sw = 0
  let st = 0
  let sl = 0
  let stt = 0
  let stl = 0
  for (const { t, y } of use) {
    const w = y * y
    const l = Math.log(y)
    sw += w
    st += w * t
    sl += w * l
    stt += w * t * t
    stl += w * t * l
  }
  const slope = (sw * stl - st * sl) / (sw * stt - st * st)
  const icpt = (sl - slope * st) / sw
  return { tau: -1 / slope, amplitude: Math.exp(icpt), used: use.length }
}

/** The lab's two measurements and their fits, for one setting. */
export function fitExperiments({ T1, Tphi, shots = 500, seed = 1, points = 20 }) {
  const T2 = t2Of(T1, Tphi)
  const t1Data = measureT1({ T1, times: grid(points, (3 * T1) / (points - 1)), shots, seed })
  const t2Data = measureT2({ T2, times: grid(points, (3 * T2) / (points - 1)), shots, seed: seed + 1000 })
  return { T2, t1Data, t2Data, t1Fit: fitDecay(t1Data), t2Fit: fitDecay(t2Data) }
}
