// Pulse-level control of a transmon treated as a qutrit, for studio 24
// (PulseStudio.jsx and LeakageBenchmarkLab.jsx). Pure JS, seeded.
//
// Model. Rotating frame at the qubit frequency, rotating-wave approximation:
//   H(t) = Delta |2><2| + (I(t)/2)(a + a^dag) + (Q(t)/2) i(a^dag - a)
// on {|0>, |1>, |2>}, with the sqrt(2) matrix element on 1 <-> 2 that makes
// leakage. Delta is the anharmonicity (negative for a transmon), in rad/ns.
// The in-phase envelope is a Gaussian of width sigma = t_g / 4, lifted so it
// starts and ends at zero, with its area set to the target angle. DRAG adds
// Q(t) = beta * I'(t) / Delta. In this convention first-order DRAG
// (Motzoi et al. 2009) is beta = -lambda^2 / 4 = -1/2 with lambda = sqrt(2).
// The Schrodinger equation is integrated with RK4, with a step chosen so that
// dt * max(|Delta|, 2 * peak Rabi) <= 0.05.
//
// Gate quality is the leakage-aware average gate fidelity of the 2 x 2
// computational block M against the target V, after the best virtual-Z
// frames before and after (free and exact on hardware):
//   F = (|Tr(V^dag M)|^2 + Tr(M^dag M)) / 6.
// Leakage is the population left in |2>, averaged over inputs |0>, |1>.
//
// Randomized benchmarking is simulated, not drawn: each single-qubit
// Clifford is Z(a) X90 Z(b) X90 Z(c) with virtual Z rotations in multiples of
// pi/2, so every Clifford is two simulated X90 pulses. A sequence of m random
// Cliffords plus the inverting one is applied to the qutrit, leaked
// population included; decoherence, if on, is a Pauli channel after each
// pulse (a twirled approximation to T1 and T2). The survival curve is fitted
// to A p^m + B and the error per Clifford is (1 - p) / 2.

export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function mixSeed(...xs) {
  let h = 2166136261 >>> 0
  for (const x of xs) {
    h ^= x >>> 0
    h = Math.imul(h, 16777619) >>> 0
    h ^= h >>> 13
  }
  return h >>> 0
}

export const ANHARM_PRESETS = [
  { mhz: -200, note: 'weak' },
  { mhz: -270, note: 'typical transmon' },
  { mhz: -330, note: 'strong' },
  { mhz: -450, note: 'very anharmonic' },
]

export const anharmRad = (mhz) => 2 * Math.PI * (mhz / 1000)
export const FIRST_ORDER_BETA = -0.5

// --- pulse --------------------------------------------------------------------------------

function envelope(tg, sigma) {
  const t0 = tg / 2
  const ped = Math.exp(-(t0 * t0) / (2 * sigma * sigma))
  const norm = 1 / (1 - ped)
  const raw = (t) => Math.exp(-((t - t0) ** 2) / (2 * sigma * sigma))
  return {
    shape: (t) => (raw(t) - ped) * norm,
    dshape: (t) => (-(t - t0) / (sigma * sigma)) * raw(t) * norm,
    // exact area of the lifted Gaussian on [0, tg]
    area: norm * (sigma * Math.sqrt(2 * Math.PI) * erf(t0 / (sigma * Math.SQRT2)) - ped * tg),
  }
}

function erf(x) {
  // Abramowitz and Stegun 7.1.26 is too coarse for calibration; use a series/continued fraction.
  const s = Math.sign(x)
  const z = Math.abs(x)
  if (z < 3) {
    let sum = z, term = z
    for (let n = 1; n < 60; n++) { term *= (-z * z) / n; sum += term / (2 * n + 1) }
    return (s * 2 * sum) / Math.sqrt(Math.PI)
  }
  let f = 0
  for (let n = 60; n >= 1; n--) f = n / 2 / (z + f)
  return s * (1 - Math.exp(-z * z) / Math.sqrt(Math.PI) / (z + f))
}

export function makeDrive({ tg, sigma = tg / 4, beta = 0, delta, theta = Math.PI, ampScale = 1 }) {
  const env = envelope(tg, sigma)
  const amp = (theta / env.area) * ampScale
  return {
    amp,
    I: (t) => amp * env.shape(t),
    Q: (t) => (beta * amp * env.dshape(t)) / delta,
  }
}

// --- propagation ----------------------------------------------------------------------------
// A 3 x 3 complex matrix is a Float64Array(18), row-major, [re, im] pairs.

const R2 = Math.SQRT2

// d(psi)/dt = -i H psi for one column (6 numbers), written into out.
function deriv(p, I, Q, delta, out) {
  const hx = I / 2, hy = Q / 2
  // H01 = hx - i hy, H10 = hx + i hy, H12 = R2 (hx - i hy), H21 = R2 (hx + i hy), H22 = delta
  const h0r = hx * p[2] + hy * p[3], h0i = hx * p[3] - hy * p[2]
  const h1r = hx * p[0] - hy * p[1] + R2 * (hx * p[4] + hy * p[5])
  const h1i = hx * p[1] + hy * p[0] + R2 * (hx * p[5] - hy * p[4])
  const h2r = R2 * (hx * p[2] - hy * p[3]) + delta * p[4]
  const h2i = R2 * (hx * p[3] + hy * p[2]) + delta * p[5]
  out[0] = h0i; out[1] = -h0r
  out[2] = h1i; out[3] = -h1r
  out[4] = h2i; out[5] = -h2r
}

export function stepsFor(tg, amp, delta) {
  return Math.max(80, Math.ceil((tg * Math.max(Math.abs(delta), 2 * amp, 0.5)) / 0.05))
}

// Full 3 x 3 propagator of one pulse; optional populations of the |0>
// column over time for plotting.
export function propagator({ tg, sigma = tg / 4, beta = 0, delta, theta = Math.PI, ampScale = 1, sampleTraj = false, steps }) {
  const drive = makeDrive({ tg, sigma, beta, delta, theta, ampScale })
  const n = steps ?? stepsFor(tg, drive.amp, delta)
  const dt = tg / n
  const U = new Float64Array(18)
  const traj = sampleTraj ? [] : null
  const every = Math.max(1, Math.floor(n / 100))
  const k1 = new Float64Array(6), k2 = new Float64Array(6), k3 = new Float64Array(6), k4 = new Float64Array(6), tmp = new Float64Array(6)
  for (let col = 0; col < 3; col++) {
    const p = new Float64Array(6)
    p[2 * col] = 1
    for (let s = 0; s < n; s++) {
      const t = s * dt
      if (traj && col === 0 && s % every === 0) traj.push({ t, p0: p[0] ** 2 + p[1] ** 2, p1: p[2] ** 2 + p[3] ** 2, p2: p[4] ** 2 + p[5] ** 2, I: drive.I(t), Q: drive.Q(t) })
      const Ia = drive.I(t), Qa = drive.Q(t), Ib = drive.I(t + dt / 2), Qb = drive.Q(t + dt / 2), Ic = drive.I(t + dt), Qc = drive.Q(t + dt)
      deriv(p, Ia, Qa, delta, k1)
      for (let i = 0; i < 6; i++) tmp[i] = p[i] + (dt / 2) * k1[i]
      deriv(tmp, Ib, Qb, delta, k2)
      for (let i = 0; i < 6; i++) tmp[i] = p[i] + (dt / 2) * k2[i]
      deriv(tmp, Ib, Qb, delta, k3)
      for (let i = 0; i < 6; i++) tmp[i] = p[i] + dt * k3[i]
      deriv(tmp, Ic, Qc, delta, k4)
      for (let i = 0; i < 6; i++) p[i] += (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])
    }
    if (traj && col === 0) traj.push({ t: tg, p0: p[0] ** 2 + p[1] ** 2, p1: p[2] ** 2 + p[3] ** 2, p2: p[4] ** 2 + p[5] ** 2, I: drive.I(tg), Q: drive.Q(tg) })
    for (let r = 0; r < 3; r++) { U[(r * 3 + col) * 2] = p[2 * r]; U[(r * 3 + col) * 2 + 1] = p[2 * r + 1] }
  }
  return { U, traj, amp: drive.amp, steps: n }
}

// --- fidelity with virtual-Z frames -----------------------------------------------------------

const X180 = [[0, 0], [1, 0], [1, 0], [0, 0]] // [V00, V01, V10, V11] as [re, im]
const X90 = [[Math.SQRT1_2, 0], [0, -Math.SQRT1_2], [0, -Math.SQRT1_2], [Math.SQRT1_2, 0]]
export const TARGETS = { x180: X180, x90: X90 }

// conj(V_jk) * M_jk
function cterm(U, V, j, k) {
  const mr = U[(j * 3 + k) * 2], mi = U[(j * 3 + k) * 2 + 1]
  const [vr, vi] = V[j * 2 + k]
  return [vr * mr + vi * mi, vr * mi - vi * mr]
}

// F with the best frames: M' = Z(b) M Z(a), Z(phi) = diag(1, e^{i phi}).
// For fixed b the best a is closed form, so only b is searched.
export function frameFidelity(U, V) {
  const c00 = cterm(U, V, 0, 0), c01 = cterm(U, V, 0, 1), c10 = cterm(U, V, 1, 0), c11 = cterm(U, V, 1, 1)
  const f = (b) => {
    const cb = Math.cos(b), sb = Math.sin(b)
    const Ar = c00[0] + c10[0] * cb - c10[1] * sb, Ai = c00[1] + c10[0] * sb + c10[1] * cb
    const Br = c01[0] + c11[0] * cb - c11[1] * sb, Bi = c01[1] + c11[0] * sb + c11[1] * cb
    return { v: Math.hypot(Ar, Ai) + Math.hypot(Br, Bi), a: Math.atan2(Ai, Ar) - Math.atan2(Bi, Br) }
  }
  let best = { b: 0, ...f(0) }
  for (let k = 1; k < 360; k++) { const b = (k / 360) * 2 * Math.PI; const r = f(b); if (r.v > best.v) best = { b, ...r } }
  let lo = best.b - (2 * Math.PI) / 360, hi = best.b + (2 * Math.PI) / 360
  for (let it = 0; it < 40; it++) {
    const m1 = lo + (hi - lo) * 0.382, m2 = lo + (hi - lo) * 0.618
    if (f(m1).v > f(m2).v) hi = m2; else lo = m1
  }
  const b = (lo + hi) / 2
  const r = f(b)
  let tr = 0
  for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) tr += U[(j * 3 + k) * 2] ** 2 + U[(j * 3 + k) * 2 + 1] ** 2
  const F = (r.v * r.v + tr) / 6
  return { fidelity: F, error: Math.max(0, 1 - F), a: r.a, b }
}

export function leakageOf(U) {
  return ((U[12] ** 2 + U[13] ** 2) + (U[14] ** 2 + U[15] ** 2)) / 2 // |U20|^2, |U21|^2
}

export function simulateGate({ delta, tg, sigma = tg / 4, beta = 0, ampScale = 1, target = 'x180', sampleTraj = false }) {
  const theta = target === 'x90' ? Math.PI / 2 : Math.PI
  const pr = propagator({ tg, sigma, beta, delta, theta, ampScale, sampleTraj })
  const fid = frameFidelity(pr.U, TARGETS[target])
  return { ...fid, leakage: leakageOf(pr.U), U: pr.U, traj: pr.traj, peakRabiMHz: (pr.amp * 1000) / (2 * Math.PI), frames: { a: fid.a, b: fid.b } }
}

// --- calibration ----------------------------------------------------------------------------

export function betaSweep({ delta, tg, betas, target = 'x180' }) {
  return betas.map((beta) => {
    const r = simulateGate({ delta, tg, beta, target })
    return { beta, error: r.error, leakage: r.leakage }
  })
}

// beta minimising the gate error: coarse grid, then golden section.
export function optimizeBeta({ delta, tg, target = 'x180' }) {
  const err = (beta) => simulateGate({ delta, tg, beta, target }).error
  let best = -1.5, bestE = Infinity
  for (let b = -1.5; b <= 1.0001; b += 0.25) { const e = err(b); if (e < bestE) { bestE = e; best = b } }
  let lo = best - 0.25, hi = best + 0.25
  for (let it = 0; it < 22; it++) {
    const m1 = lo + (hi - lo) * 0.382, m2 = lo + (hi - lo) * 0.618
    if (err(m1) < err(m2)) hi = m2; else lo = m1
  }
  const beta = (lo + hi) / 2
  const r = simulateGate({ delta, tg, beta, target })
  return { beta, error: r.error, leakage: r.leakage }
}

// Numerical calibration of amplitude and beta together (Nelder-Mead from
// first-order DRAG). This is what a calibration loop on hardware does; it is
// not GRAPE, which optimises a free piecewise-constant pulse.
export function calibrate({ delta, tg, target = 'x180', start }) {
  const s0 = start ?? optimizeBeta({ delta, tg, target })
  const f = ([amp, beta]) => simulateGate({ delta, tg, beta, ampScale: amp, target }).error
  let simplex = [[1, s0.beta], [1.01, s0.beta], [1, s0.beta + 0.05]].map((x) => ({ x, v: f(x) }))
  for (let it = 0; it < 45; it++) {
    simplex.sort((p, q) => p.v - q.v)
    const [b, g, w] = simplex
    const c = [(b.x[0] + g.x[0]) / 2, (b.x[1] + g.x[1]) / 2]
    const at = (k) => [c[0] + k * (w.x[0] - c[0]), c[1] + k * (w.x[1] - c[1])]
    const r = { x: at(-1) }; r.v = f(r.x)
    if (r.v < b.v) { const e = { x: at(-2) }; e.v = f(e.x); simplex = [b, g, e.v < r.v ? e : r]; continue }
    if (r.v < g.v) { simplex = [b, g, r]; continue }
    const k = { x: at(0.5) }; k.v = f(k.x)
    if (k.v < w.v) { simplex = [b, g, k]; continue }
    simplex = [b, ...[g, w].map((p) => { const x = [(p.x[0] + b.x[0]) / 2, (p.x[1] + b.x[1]) / 2]; return { x, v: f(x) } })]
  }
  simplex.sort((p, q) => p.v - q.v)
  const [ampScale, beta] = simplex[0].x
  const r = simulateGate({ delta, tg, beta, ampScale, target })
  return { ampScale, beta, error: r.error, leakage: r.leakage }
}

// --- decoherence ---------------------------------------------------------------------------
// First-order average gate infidelity over time t from T1 and T2 (qubit):
// amplitude damping gives t / (3 T1), pure dephasing t / (3 T_phi) with
// 1/T_phi = 1/T2 - 1/(2 T1); together t / (6 T1) + t / (3 T2).
export const decoherenceError = (tg, t1ns, t2ns) => tg / (6 * t1ns) + tg / (3 * t2ns)

// --- the gate-time trade-off, chunked ----------------------------------------------------------

export const GATE_TIMES = [4, 6, 8, 10, 12, 15, 20, 25, 30, 40, 55, 75]

export function createTradeoff({ delta, t1ns, t2ns, taus = GATE_TIMES }) {
  return { config: { delta, t1ns, t2ns, taus }, cursor: 0, rows: [], done: false }
}

export function stepTradeoff(tr, budgetMs = 30, now = () => performance.now()) {
  const { delta, t1ns, t2ns, taus } = tr.config
  const t0 = now()
  while (!tr.done) {
    const tg = taus[tr.cursor]
    const gauss = simulateGate({ delta, tg, beta: 0 })
    const drag = simulateGate({ delta, tg, beta: FIRST_ORDER_BETA })
    const best = optimizeBeta({ delta, tg })
    const cal = calibrate({ delta, tg, start: best })
    const dec = decoherenceError(tg, t1ns, t2ns)
    tr.rows.push({
      tg, decoherence: dec,
      gaussian: gauss.error, gaussianLeak: gauss.leakage,
      drag: drag.error, dragLeak: drag.leakage,
      bestBeta: best.beta, optimal: best.error, optimalLeak: best.leakage,
      calibrated: cal.error, calibratedLeak: cal.leakage, ampScale: cal.ampScale,
    })
    tr.cursor++
    if (tr.cursor >= taus.length) tr.done = true
    if (now() - t0 >= budgetMs) break
  }
  return tr
}

// Shortest-error point of a curve (coherent plus decoherence).
export function optimumOf(rows, key) {
  let best = null
  for (const r of rows) { const e = r[key] + r.decoherence; if (!best || e < best.total) best = { tg: r.tg, total: e } }
  return best
}

// --- single-qubit Cliffords from X90 and virtual Z --------------------------------------------
// 2 x 2 complex as [a, b, c, d] each [re, im].

const cmul = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c]
const mm2 = (A, B) => [
  [cmul(A[0], B[0]), cmul(A[1], B[2])], [cmul(A[0], B[1]), cmul(A[1], B[3])],
  [cmul(A[2], B[0]), cmul(A[3], B[2])], [cmul(A[2], B[1]), cmul(A[3], B[3])],
].map(([x, y]) => [x[0] + y[0], x[1] + y[1]])
const z2 = (k) => [[1, 0], [0, 0], [0, 0], [Math.cos((k * Math.PI) / 2), Math.sin((k * Math.PI) / 2)]]

function keyOf(U) {
  // remove the global phase: make the largest-modulus entry real positive
  let idx = 0
  for (let i = 1; i < 4; i++) if (Math.hypot(...U[i]) > Math.hypot(...U[idx]) + 1e-9) idx = i
  const [r, i0] = U[idx]
  const m = Math.hypot(r, i0)
  const ph = [r / m, -i0 / m]
  return U.map((z) => cmul(z, ph).map((v) => (Math.abs(v) < 1e-9 ? 0 : v.toFixed(6))).join(',')).join(';')
}

let CLIFFORDS = null
export function cliffords() {
  if (CLIFFORDS) return CLIFFORDS
  const seen = new Map()
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) {
    // first Z(a), then X90, Z(b), X90, Z(c)
    const U = mm2(z2(c), mm2(X90, mm2(z2(b), mm2(X90, z2(a)))))
    const k = keyOf(U)
    if (!seen.has(k)) seen.set(k, { zs: [a, b, c], U })
  }
  CLIFFORDS = [...seen.values()]
  CLIFFORDS.forEach((cl, i) => { cl.index = i })
  return CLIFFORDS
}

function indexOf(U) {
  const k = keyOf(U)
  return cliffords().findIndex((c) => keyOf(c.U) === k)
}

function inverse2(U) { // U^dagger
  return [[U[0][0], -U[0][1]], [U[2][0], -U[2][1]], [U[1][0], -U[1][1]], [U[3][0], -U[3][1]]]
}

// --- randomized benchmarking ---------------------------------------------------------------------

export const RB_LENGTHS = [1, 4, 16, 64, 128, 256, 512, 1024, 2048]

// pulse: a calibrated 3 x 3 X90 (frames applied); q: Pauli probability per pulse.
export function createRB({ pulse, q = 0, lengths = RB_LENGTHS, sequences = 30, seed = 1 }) {
  return { config: { lengths, sequences, q, seed }, pulse, rng: mulberry32(mixSeed(seed, 4242)), cursor: 0, seq: 0, survival: lengths.map(() => []), leak: lengths.map(() => []), done: false }
}

// The sequence is run on the qutrit density matrix (3 x 3, [re, im]
// pairs), so the Pauli channel is applied exactly and each sequence is
// deterministic given its Cliffords.
function rhoZ(rho, k) { // frame: level n gets phase n k pi / 2, so rho_rc picks up (r - c) k pi / 2
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (r === c) continue
      const ph = ((r - c) * k * Math.PI) / 2
      const cs = Math.cos(ph), sn = Math.sin(ph)
      const i = (r * 3 + c) * 2
      const re = rho[i], im = rho[i + 1]
      rho[i] = cs * re - sn * im
      rho[i + 1] = sn * re + cs * im
    }
  }
}

function mul3(A, B, adjB = false) {
  const out = new Float64Array(18)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      let re = 0, im = 0
      for (let k = 0; k < 3; k++) {
        const ar = A[(r * 3 + k) * 2], ai = A[(r * 3 + k) * 2 + 1]
        const br = adjB ? B[(c * 3 + k) * 2] : B[(k * 3 + c) * 2]
        const bi = adjB ? -B[(c * 3 + k) * 2 + 1] : B[(k * 3 + c) * 2 + 1]
        re += ar * br - ai * bi
        im += ar * bi + ai * br
      }
      out[(r * 3 + c) * 2] = re
      out[(r * 3 + c) * 2 + 1] = im
    }
  }
  return out
}

const rhoU = (rho, U) => mul3(mul3(U, rho), U, true)

// (1 - q) rho + (q/3)(X rho X + Y rho Y + Z rho Z), each Pauli acting on
// {|0>, |1>} and leaving |2> alone. On the qubit block this is the
// depolarizing channel with average infidelity 2q/3.
function pauliChannel(rho, q) {
  if (!q) return rho
  const P = [
    [[0, 0], [1, 0], [0, 0], [1, 0], [0, 0], [0, 0], [0, 0], [0, 0], [1, 0]], // X (+) 1
    [[0, 0], [0, -1], [0, 0], [0, 1], [0, 0], [0, 0], [0, 0], [0, 0], [1, 0]], // Y (+) 1
    [[1, 0], [0, 0], [0, 0], [0, 0], [-1, 0], [0, 0], [0, 0], [0, 0], [1, 0]], // Z (+) 1
  ].map((m) => Float64Array.from(m.flat()))
  const out = rho.map((v) => (1 - q) * v)
  for (const M of P) {
    const t = rhoU(rho, M)
    for (let i = 0; i < 18; i++) out[i] += (q / 3) * t[i]
  }
  return out
}

export function stepRB(rb, budgetMs = 30, now = () => performance.now()) {
  const { lengths, sequences, q } = rb.config
  const C = cliffords()
  const t0 = now()
  while (!rb.done) {
    const m = lengths[rb.cursor]
    let rho = new Float64Array(18)
    rho[0] = 1
    let ideal = [[1, 0], [0, 0], [0, 0], [1, 0]]
    const run = (cl) => {
      const [a, b, c] = cl.zs
      rhoZ(rho, a)
      rho = pauliChannel(rhoU(rho, rb.pulse), q)
      rhoZ(rho, b)
      rho = pauliChannel(rhoU(rho, rb.pulse), q)
      rhoZ(rho, c)
    }
    for (let i = 0; i < m; i++) {
      const cl = C[Math.floor(rb.rng() * C.length)]
      run(cl)
      ideal = mm2(cl.U, ideal)
    }
    run(C[indexOf(inverse2(ideal))])
    rb.survival[rb.cursor].push(rho[0])
    rb.leak[rb.cursor].push(rho[16])
    rb.seq++
    if (rb.seq >= sequences) { rb.seq = 0; rb.cursor++; if (rb.cursor >= lengths.length) rb.done = true }
    if (now() - t0 >= budgetMs) break
  }
  return rb
}

export const rbProgress = (rb) => (rb.done ? 1 : (rb.cursor + rb.seq / rb.config.sequences) / rb.config.lengths.length)

const mean = (xs) => xs.reduce((a, v) => a + v, 0) / xs.length

// Least squares S = A p^m + B with 0 <= B <= 1: for each p the best (A, B)
// is linear (B clamped if it leaves the range); p by grid then golden section.
export function fitDecay(ms, ys) {
  const sse = (p) => {
    const xs = ms.map((m) => p ** m)
    const mx = mean(xs), my = mean(ys)
    let sxy = 0, sxx = 0
    xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2 })
    let A = sxx > 1e-15 ? sxy / sxx : 0
    let B = my - A * mx
    if (B < 0 || B > 1 || sxx <= 1e-15) {
      B = Math.min(1, Math.max(0, B))
      const sx2 = xs.reduce((s2, x) => s2 + x * x, 0)
      A = xs.reduce((s2, x, i) => s2 + x * (ys[i] - B), 0) / sx2
    }
    return { e: xs.reduce((s2, x, i) => s2 + (A * x + B - ys[i]) ** 2, 0), A, B }
  }
  let bestP = 0.5, bestE = Infinity
  for (let k = 0; k <= 2000; k++) { const p = 1 - 10 ** (-0.5 - (6 * k) / 2000); const e = sse(p).e; if (e < bestE) { bestE = e; bestP = p } }
  const step = (1 - bestP) * 0.02
  let lo = bestP - step, hi = Math.min(1 - 1e-9, bestP + step)
  for (let it = 0; it < 40; it++) {
    const m1 = lo + (hi - lo) * 0.382, m2 = lo + (hi - lo) * 0.618
    if (sse(m1).e < sse(m2).e) hi = m2; else lo = m1
  }
  const p = (lo + hi) / 2
  return { p, ...sse(p) }
}

// Fit and a bootstrap over sequences for the error bar.
export function summariseRB(rb, draws = 100) {
  const { lengths } = rb.config
  const done = lengths.map((m, i) => ({ m, s: rb.survival[i], l: rb.leak[i] })).filter((r) => r.s.length)
  const pts = done.map((r) => ({ m: r.m, survival: mean(r.s), se: Math.sqrt(r.s.reduce((a, v) => a + (v - mean(r.s)) ** 2, 0) / Math.max(1, r.s.length - 1) / r.s.length), leak: mean(r.l) }))
  if (pts.length < 3) return { points: pts, fit: null }
  const fit = fitDecay(pts.map((x) => x.m), pts.map((x) => x.survival))
  const rng = mulberry32(mixSeed(rb.config.seed, 77))
  const ps = []
  for (let d = 0; d < draws; d++) {
    const ys = done.map((r) => mean(Array.from({ length: r.s.length }, () => r.s[Math.floor(rng() * r.s.length)])))
    ps.push(fitDecay(pts.map((x) => x.m), ys).p)
  }
  const pm = mean(ps)
  const pse = Math.sqrt(ps.reduce((a, v) => a + (v - pm) ** 2, 0) / (ps.length - 1))
  // leakage per Clifford: slope of the leaked population through the origin over m <= 16
  const early = pts.filter((x) => x.m <= 16)
  const leakPerClifford = early.reduce((a, x) => a + x.m * x.leak, 0) / early.reduce((a, x) => a + x.m * x.m, 0)
  return { points: pts, fit: { ...fit, pSe: pse, epc: (1 - fit.p) / 2, epcSe: pse / 2 }, leakPerClifford }
}

// Pulse for RB: an X90 of the given kind at gate time tg, with its best
// virtual-Z frames folded in (as a calibrated device would).
export function rbPulse({ delta, tg, kind }) {
  let beta = 0, ampScale = 1
  if (kind === 'drag') beta = FIRST_ORDER_BETA
  if (kind === 'calibrated') { const c = calibrate({ delta, tg, target: 'x90' }); beta = c.beta; ampScale = c.ampScale }
  const g = simulateGate({ delta, tg, beta, ampScale, target: 'x90' })
  const { a, b } = g.frames
  // U_cal = Zq(b) U Zq(a), Zq(phi) = diag(1, e^{i phi}, e^{2 i phi})
  const U = new Float64Array(18)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const ph = r * b + c * a
      const ur = g.U[(r * 3 + c) * 2], ui = g.U[(r * 3 + c) * 2 + 1]
      U[(r * 3 + c) * 2] = ur * Math.cos(ph) - ui * Math.sin(ph)
      U[(r * 3 + c) * 2 + 1] = ur * Math.sin(ph) + ui * Math.cos(ph)
    }
  }
  return { U, error: g.error, leakage: g.leakage, beta, ampScale }
}

// The ideal X90 on the qutrit (no leakage, no error), for checking the RB machinery.
export function idealX90() {
  const U = new Float64Array(18)
  U[0] = Math.SQRT1_2; U[3] = -Math.SQRT1_2 // row 0: [c, -i s, 0]
  U[7] = -Math.SQRT1_2; U[8] = Math.SQRT1_2 // row 1: [-i s, c, 0]
  U[16] = 1 // |2> untouched
  return U
}
