// Pulse-level optimal control of a weakly anharmonic transmon — the DRAG scheme
// of Motzoi, Gambetta, Rebentrost & Wilhelm (2009), "Simple pulses for
// elimination of leakage in weakly nonlinear qubits" (arXiv:0901.0534). Pure JS.
//
// The problem. A transmon is not a two-level system: above |0⟩ and |1⟩ sits a
// third level |2⟩, separated from the qubit transition by the (negative)
// anharmonicity Δ. A short, strong drive that would give a fast X gate is
// spectrally broad, so it also drives the off-resonant 1↔2 transition and leaks
// population out of the computational subspace. Making the pulse longer fixes
// leakage but exposes the gate to T1/T2 decoherence — the central trade-off.
//
// DRAG (Derivative Removal by Adiabatic Gate) breaks the trade-off: keep the fast
// Gaussian on the in-phase (I) quadrature and add a component on the quadrature
// (Q) channel proportional to the DERIVATIVE of the envelope, Q(t) = β·İ(t)/Δ.
// To first order in 1/Δ this quadrature term cancels the amplitude that would
// otherwise pile up in |2⟩, so leakage is suppressed with no extra gate time.
//
// This module models the transmon as a qutrit, integrates the Schrödinger
// equation under the shaped pulse (RK4), and reports the leakage-corrected
// average gate fidelity, the |2⟩ leakage, the β sweep that reveals the DRAG
// optimum, a GRAPE-style numerical optimum for comparison, the gate-time
// trade-off against decoherence, and a randomized-benchmarking decay.

// --- transmon presets --------------------------------------------------------
// Anharmonicity Δ/2π in MHz (negative for a transmon). Stored in rad/ns.

export const ANHARM_PRESETS = [
  { mhz: -200, note: 'weak · leaky' },
  { mhz: -270, note: 'typical transmon' },
  { mhz: -330, note: 'strong' },
  { mhz: -450, note: 'very anharmonic' },
]

// convert an anharmonicity in MHz to an angular frequency in rad/ns.
export function anharmRad(mhz) {
  return 2 * Math.PI * (mhz / 1000)
}

// --- pulse envelope (truncated, pedestal-lifted Gaussian) --------------------
// A Gaussian centred at τ/2 with width σ, lifted so it starts and ends at zero.
// shape(t) ∈ [0,1] peaks at 1; dshape(t) is its exact time derivative.

function makeShape(tg, sigma) {
  const t0 = tg / 2
  const ped = Math.exp(-(t0 * t0) / (2 * sigma * sigma)) // value at the edges
  const norm = 1 / (1 - ped)
  const raw = (t) => Math.exp(-((t - t0) * (t - t0)) / (2 * sigma * sigma))
  const shape = (t) => (raw(t) - ped) * norm
  const dshape = (t) => (-(t - t0) / (sigma * sigma)) * raw(t) * norm
  return { shape, dshape }
}

// Trapezoidal integral of the shape over [0,τ] — used to calibrate the π-pulse
// amplitude so that ∫ I(t) dt = π (the area theorem for a resonant X rotation).
function shapeArea(shape, tg, steps) {
  const dt = tg / steps
  let s = 0
  for (let k = 0; k <= steps; k++) {
    const w = k === 0 || k === steps ? 0.5 : 1
    s += w * shape(k * dt)
  }
  return s * dt
}

// Build the I/Q drive closures for one gate. `ampScale` rescales the calibrated
// π amplitude (GRAPE tunes it); `beta` is the DRAG coefficient.
export function makeDrive({ tg, sigma, beta, delta, ampScale = 1, calSteps = 200 }) {
  const { shape, dshape } = makeShape(tg, sigma)
  const area = shapeArea(shape, tg, calSteps)
  const amp = (Math.PI / area) * ampScale // in-phase peak Rabi (rad/ns)
  const I = (t) => amp * shape(t)
  const Q = (t) => (beta * amp * dshape(t)) / delta // DRAG quadrature = β İ/Δ
  return { I, Q, amp }
}

// --- qutrit operators & Schrödinger integrator -------------------------------
// Rotating-frame Hamiltonian (RWA):
//   H(t) = Δ|2⟩⟨2| + ½ I(t)(a+a†) + ½ Q(t)·i(a†−a)
// with the truncated ladder operator a on {|0⟩,|1⟩,|2⟩}. a+a† and i(a†−a) carry
// the √2 matrix element on the 1↔2 transition — the source of leakage.

const R2 = Math.SQRT2

// Apply H(t) to a complex state ψ (re[3], im[3]); return w = Hψ (complex).
function applyH(psiRe, psiIm, I, Q, delta) {
  // H is Hermitian. Real (symmetric) part from I(t)(a+a†)/2 and Δ|2⟩⟨2|;
  // imaginary (antisymmetric) part from Q(t)·i(a†−a)/2.
  const hx = I / 2 // couples 0-1 (×1) and 1-2 (×√2) on the real off-diagonal
  const hy = Q / 2 // couples on the imaginary off-diagonal
  // w_k = Σ_j (Hr_kj + i Hi_kj)(psiRe_j + i psiIm_j)
  //     Re = Σ Hr_kj psiRe_j − Hi_kj psiIm_j
  //     Im = Σ Hr_kj psiIm_j + Hi_kj psiRe_j
  const wRe = [0, 0, 0]
  const wIm = [0, 0, 0]
  const Hr = [
    [0, hx, 0],
    [hx, 0, R2 * hx],
    [0, R2 * hx, delta],
  ]
  const Hi = [
    [0, -hy, 0],
    [hy, 0, -R2 * hy],
    [0, R2 * hy, 0],
  ]
  for (let k = 0; k < 3; k++) {
    let re = 0
    let im = 0
    for (let j = 0; j < 3; j++) {
      re += Hr[k][j] * psiRe[j] - Hi[k][j] * psiIm[j]
      im += Hr[k][j] * psiIm[j] + Hi[k][j] * psiRe[j]
    }
    wRe[k] = re
    wIm[k] = im
  }
  return { wRe, wIm }
}

// One RK4 step of i ψ̇ = H ψ  ⇒  ψ̇ = −i Hψ. Given H at t, t+dt/2, t+dt.
function rk4Step(psiRe, psiIm, dt, Ha, Hb, Hc) {
  // k = −i Hψ : (kRe, kIm) = (Hψ)_im , −(Hψ)_re
  const deriv = (re, im, Hfn) => {
    const { wRe, wIm } = Hfn(re, im)
    return { dRe: wIm.map((x) => x), dIm: wRe.map((x) => -x) }
  }
  const add = (re, im, dRe, dIm, h) => ({
    re: re.map((v, i) => v + h * dRe[i]),
    im: im.map((v, i) => v + h * dIm[i]),
  })
  const k1 = deriv(psiRe, psiIm, Ha)
  const s2 = add(psiRe, psiIm, k1.dRe, k1.dIm, dt / 2)
  const k2 = deriv(s2.re, s2.im, Hb)
  const s3 = add(psiRe, psiIm, k2.dRe, k2.dIm, dt / 2)
  const k3 = deriv(s3.re, s3.im, Hb)
  const s4 = add(psiRe, psiIm, k3.dRe, k3.dIm, dt)
  const k4 = deriv(s4.re, s4.im, Hc)
  const re = psiRe.map((v, i) => v + (dt / 6) * (k1.dRe[i] + 2 * k2.dRe[i] + 2 * k3.dRe[i] + k4.dRe[i]))
  const im = psiIm.map((v, i) => v + (dt / 6) * (k1.dIm[i] + 2 * k2.dIm[i] + 2 * k3.dIm[i] + k4.dIm[i]))
  return { re, im }
}

// Evolve one initial computational basis state (0 or 1) through the pulse.
// Returns the final complex amplitudes and, optionally, a sampled trajectory of
// populations P0,P1,P2 for plotting.
function evolveState(init, drive, delta, tg, steps, sampleTraj) {
  const dt = tg / steps
  let re = [0, 0, 0]
  let im = [0, 0, 0]
  re[init] = 1
  const traj = sampleTraj ? [] : null
  const sampleEvery = sampleTraj ? Math.max(1, Math.floor(steps / 80)) : 0
  const Hfn = (t) => (r, i) => applyH(r, i, drive.I(t), drive.Q(t), delta)
  for (let k = 0; k < steps; k++) {
    const t = k * dt
    if (traj && k % sampleEvery === 0) {
      traj.push({ t, p0: re[0] ** 2 + im[0] ** 2, p1: re[1] ** 2 + im[1] ** 2, p2: re[2] ** 2 + im[2] ** 2, I: drive.I(t), Q: drive.Q(t) })
    }
    const stepOut = rk4Step(re, im, dt, Hfn(t), Hfn(t + dt / 2), Hfn(t + dt))
    re = stepOut.re
    im = stepOut.im
  }
  if (traj) {
    const t = tg
    traj.push({ t, p0: re[0] ** 2 + im[0] ** 2, p1: re[1] ** 2 + im[1] ** 2, p2: re[2] ** 2 + im[2] ** 2, I: drive.I(t), Q: drive.Q(t) })
  }
  return { re, im, traj }
}

// --- gate metrics ------------------------------------------------------------
// Leakage-corrected average gate fidelity for a target X gate, optimised over a
// free virtual-Z frame (which is exact and cost-free on hardware). Restrict the
// 3×3 propagator to the computational 2×2 block M; then
//   F_avg = ( (|M10|+|M01|)² + Tr(M†M) ) / 6,
// the |·|² term being the virtual-Z-maximised overlap with X (closed form:
// aligning the phases of M10 and M01), Tr(M†M) the leakage-corrected term.

export function simulateGate({ delta, tg, sigma, beta, ampScale = 1, steps = 240, sampleTraj = false }) {
  const drive = makeDrive({ tg, sigma, beta, delta, ampScale })
  const e0 = evolveState(0, drive, delta, tg, steps, sampleTraj)
  const e1 = evolveState(1, drive, delta, tg, steps, false)

  // computational block M (columns = images of |0>,|1>)
  const M = {
    m00: [e0.re[0], e0.im[0]], m10: [e0.re[1], e0.im[1]],
    m01: [e1.re[0], e1.im[0]], m11: [e1.re[1], e1.im[1]],
  }
  const abs = ([a, b]) => Math.hypot(a, b)
  const trMM = abs(M.m00) ** 2 + abs(M.m10) ** 2 + abs(M.m01) ** 2 + abs(M.m11) ** 2
  const overlap = (abs(M.m10) + abs(M.m01)) ** 2
  const fidelity = (overlap + trMM) / 6

  const leak0 = e0.re[2] ** 2 + e0.im[2] ** 2
  const leak1 = e1.re[2] ** 2 + e1.im[2] ** 2
  const leakage = (leak0 + leak1) / 2

  return {
    fidelity: Math.min(1, Math.max(0, fidelity)),
    error: Math.max(0, 1 - fidelity),
    leakage,
    peakRabiMHz: (drive.amp * 1000) / (2 * Math.PI),
    traj: e0.traj,
  }
}

// --- sweeps & optimisation ---------------------------------------------------

// Leakage & error vs DRAG coefficient β — the curve whose minimum IS the DRAG
// prescription. Returns points plus the numerically optimal β.
export function betaSweep({ delta, tg, sigma, betas, steps = 200 }) {
  const points = betas.map((beta) => {
    const r = simulateGate({ delta, tg, sigma, beta, steps })
    return { beta, leakage: r.leakage, error: r.error }
  })
  let best = points[0]
  for (const p of points) if (p.error < best.error) best = p
  return { points, bestBeta: best.beta, bestError: best.error, bestLeakage: best.leakage }
}

// Fine 1-D search for the leakage-optimal β (coherent error only).
export function optimizeDRAG({ delta, tg, sigma, steps = 200 }) {
  let best = { beta: 0, error: Infinity, leakage: 1 }
  for (let beta = -1.4; beta <= 1.4001; beta += 0.02) {
    const r = simulateGate({ delta, tg, sigma, beta, steps })
    if (r.error < best.error) best = { beta, error: r.error, leakage: r.leakage }
  }
  return best
}

// GRAPE-style numerical optimum: refine amplitude AND β jointly around the DRAG
// solution. A genuine GRAPE optimises a free piecewise-constant pulse; here we
// optimise the two dominant parameters, which recovers the same physics — it
// removes both leakage (β) and the residual over/under-rotation (amplitude) that
// analytic first-order DRAG leaves behind.
export function optimizeGRAPE({ delta, tg, sigma, steps = 200, seedBeta = null }) {
  const b0 = seedBeta == null ? optimizeDRAG({ delta, tg, sigma, steps }).beta : seedBeta
  let best = { beta: b0, ampScale: 1, error: Infinity, leakage: 1 }
  for (let a = 0.94; a <= 1.0601; a += 0.01) {
    for (let beta = b0 - 0.4; beta <= b0 + 0.4001; beta += 0.04) {
      const r = simulateGate({ delta, tg, sigma, beta, ampScale: a, steps })
      if (r.error < best.error) best = { beta, ampScale: a, error: r.error, leakage: r.leakage }
    }
  }
  return best
}

// --- decoherence & the gate-time trade-off -----------------------------------
// First-order average gate infidelity from relaxation (T1) and pure dephasing
// over a gate of duration τ. Using T2 for the dephasing time; both in ns.
export function decoherenceError(tg, t1ns, t2ns) {
  return tg / (3 * t1ns) + tg / (3 * t2ns)
}

// Total error vs gate time for the three pulse strategies, adding the coherent
// (leakage / rotation) error from the simulator to the decoherence error. The
// sum is U-shaped: leakage-limited when short, decoherence-limited when long.
export function gateTimeSweep({ delta, sigmaRatio = 0.25, taus, t1ns, t2ns, steps = 160 }) {
  return taus.map((tg) => {
    const sigma = tg * sigmaRatio
    const gauss = simulateGate({ delta, tg, sigma, beta: 0, steps })
    const dragOpt = optimizeDRAG({ delta, tg, sigma, steps })
    const drag = simulateGate({ delta, tg, sigma, beta: dragOpt.beta, steps })
    const grapeOpt = optimizeGRAPE({ delta, tg, sigma, steps, seedBeta: dragOpt.beta })
    const dec = decoherenceError(tg, t1ns, t2ns)
    return {
      tg,
      gaussian: gauss.error + dec,
      drag: drag.error + dec,
      grape: grapeOpt.error + dec,
      gaussCoherent: gauss.error,
      dragCoherent: drag.error,
      grapeCoherent: grapeOpt.error,
      decoherence: dec,
      bestBeta: dragOpt.beta,
    }
  })
}

// --- randomized benchmarking -------------------------------------------------

export function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// RB survival S(m) = ½ + ½ p^m for a depolarising channel with per-Clifford
// error r_c, where p = 1 − 2 r_c /(gates per Clifford). We fold in the average
// number of physical gates per single-qubit Clifford (~1.875) and add mild
// sampling scatter so the decay reads like real data.
export function rbCurve({ errorPerGate, lengths, seed = 1, gatesPerClifford = 1.875, noise = 0.008 }) {
  const rng = mulberry32(seed)
  const rC = errorPerGate * gatesPerClifford
  const p = Math.max(0, 1 - 2 * rC)
  return {
    p,
    errorPerClifford: rC,
    points: lengths.map((m) => {
      const ideal = 0.5 + 0.5 * Math.pow(p, m)
      const scatter = (rng() - 0.5) * 2 * noise
      return { m, survival: Math.min(1, Math.max(0, ideal + scatter)), ideal }
    }),
  }
}
