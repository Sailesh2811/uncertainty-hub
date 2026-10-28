// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/ramsey-magnetometer/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.
//
// Convention shared with MagnetometerLab and lib/quantum/magnetometer.js:
// fields in µT, times in µs, γ = 0.02802 MHz/µT, φ = 2πγBτ, and the Ramsey
// readout P(1) = (1 − C cos φ)/2 (second π/2 turned back, so φ = 0 gives |0⟩).

// Lines the program actually runs: the starters carry hints as comments.
const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const near = (v, want, tol) => v !== null && Number.isFinite(v) && Math.abs(v - want) <= tol
const failed = (stderr, allow) => stderr && stderr.trim() && !(allow && allow.test(stderr)) && /Error|Traceback/.test(stderr)

/** The live statements of a function body, docstring dropped; null if it is not defined. */
function bodyOf(code, name) {
  const lines = code.split('\n')
  const at = lines.findIndex((l) => new RegExp(`^\\s*def\\s+${name}\\s*\\(`).test(l))
  if (at < 0) return null
  const indent = lines[at].match(/^\s*/)[0].length
  const out = []
  let inDoc = false
  for (const l of lines.slice(at + 1)) {
    if (l.trim() && l.match(/^\s*/)[0].length <= indent) break
    const t = l.trim()
    if (!t) continue
    const quotes = (t.match(/"""|'''/g) || []).length
    if (inDoc || quotes) { if (quotes % 2 === 1) inDoc = !inDoc; continue }
    out.push(t)
  }
  return out
}

// A function the step asks for must exist and do more than return its placeholder,
// so a program that only prints the expected lines does not pass.
function needs(source, fns) {
  const code = live(source || '')
  for (const [name, placeholder, what] of fns) {
    const body = bodyOf(code, name)
    if (!body) return `Define ${name}: ${what}.`
    if (body.length === 0 || (body.length === 1 && body[0] === placeholder)) return `${name} still returns its placeholder. Write it: ${what}.`
  }
  return null
}

export default [
  ({ code, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const missing = needs(code, [
      ['phase', 'return 0.0', 'return 2 * np.pi * GAMMA * B * tau'],
      ['ramsey_p', 'return 0.5', 'return (1 - C * np.cos(phase(B, tau))) / 2'],
    ])
    if (missing) return { pass: false, message: missing }
    const ph = num(stdout, /phase = (-?[\d.]+) rad/)
    if (!near(ph, 1.7605, 1e-3)) return { pass: false, message: `The phase is ${ph}; it should be 1.7605 rad. Write phase: 2 * np.pi * GAMMA * B * tau.` }
    const p1 = num(stdout, /P\(C = 1\.0\) = ([\d.]+)/)
    const p6 = num(stdout, /P\(C = 0\.6\) = ([\d.]+)/)
    if (near(p1, 0.4057, 1e-3)) return { pass: false, message: 'P came out 0.4057, the probability of |0>. P(1) is (1 - C cos(phase)) / 2, with a minus sign.' }
    if (!near(p1, 0.5943, 1e-3) || !near(p6, 0.5566, 1e-3)) return { pass: false, message: `P came out ${p1} and ${p6}; it should be 0.5943 and 0.5566. Write ramsey_p: (1 - C * np.cos(phase(B, tau))) / 2.` }
    if (!near(num(stdout, /P at B \+ period = ([\d.]+)/), 0.5943, 1e-3)) return { pass: false, message: 'P one field period higher should equal P at 10 uT, 0.5943. Print ramsey_p(B + period, tau).' }
    if (!near(num(stdout, /P at zero field = ([\d.]+)/), 0, 1e-4)) return { pass: false, message: 'With no field the spin should come back to |0>, so P(1) = 0.' }
    return { pass: true, message: 'P = 0.5943 at 10 µT, and the same at 45.69 µT: one wait cannot tell fields one period (35.69 µT) apart. Next, a readout gives bits, not probabilities.' }
  },

  ({ code, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const missing = needs(code, [
      ['estimate', 'return p, 0.0', 'draw k = rng.binomial(N, p), then return k / N and sqrt(p_hat (1 - p_hat) / N)'],
      ['slope', 'return 0.0', 'return (C / 2) * np.sin(phase(B, tau)) * 2 * np.pi * GAMMA * tau'],
    ])
    if (missing) return { pass: false, message: missing }
    if (!/binomial\s*\(/.test(live(code))) return { pass: false, message: 'Draw the counts with rng.binomial(N, p) inside estimate.' }
    const slope = num(stdout, /slope = (-?[\d.]+) per uT/)
    if (!near(Math.abs(slope ?? NaN), 0.08645, 2e-4)) return { pass: false, message: `The slope is ${slope}; it should be 0.08645 per µT. dP/dB = (C / 2) sin(phase) times 2 pi GAMMA tau.` }
    const rows = [...stdout.matchAll(/N = +(\d+): P = ([\d.]+) \+\/- ([\d.]+), field error ([\d.]+|inf) uT/g)]
      .map((m) => ({ n: +m[1], p: +m[2], err: +m[3], dB: +m[4] }))
    if (rows.length !== 3) return { pass: false, message: 'Print one line for each of N = 100, 1000 and 10000.' }
    if (rows.some((r) => r.err === 0)) return { pass: false, message: 'Every error bar is 0. Write estimate: draw the counts with rng.binomial, then sqrt(p_hat (1 - p_hat) / N).' }
    for (const r of rows) {
      const want = Math.sqrt((0.5943 * 0.4057) / r.n)
      if (Math.abs(r.err - want) > 0.25 * want) return { pass: false, message: `At N = ${r.n} the error bar is ${r.err}; it should be near ${want.toFixed(4)}. Divide by N inside the square root.` }
      if (Math.abs(r.p - 0.5943) > 4 * want) return { pass: false, message: `At N = ${r.n}, P = ${r.p} is far from 0.5943. Divide the count by N.` }
    }
    const cover = num(stdout, /covers the truth in ([\d.]+) of/)
    if (!near(cover, 0.683, 0.06)) return { pass: false, message: `The bar covered the truth in ${cover} of the runs; a one-sigma bar should cover about 0.68.` }
    return { pass: true, message: `The error bar covers the truth ${cover} of the time, and a hundred times the shots made the field error ten times smaller (${rows[0].dB} to ${rows[2].dB} µT). Next, why real fringes fade.` }
  },

  ({ code, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const missing = needs(code, [
      ['measured_contrast', 'return 1.0', 'return abs(np.mean(np.exp(1j * phase(fields, tau))))'],
      ['model_contrast', 'return 1.0', 'return np.exp(-(tau / T2STAR) ** 2)'],
    ])
    if (missing) return { pass: false, message: missing }
    const rows = [...stdout.matchAll(/tau = ([\d.]+) us: contrast ([\d.]+), model ([\d.]+)/g)].map((m) => [+m[1], +m[2], +m[3]])
    if (rows.length < 5) return { pass: false, message: 'Print one line per wait time.' }
    const at2 = rows.find((r) => r[0] === 2)
    if (!at2 || near(at2[1], 1, 1e-3)) return { pass: false, message: 'The measured contrast stays 1. Write measured_contrast: abs(np.mean(np.exp(1j * phase(fields, tau)))).' }
    if (!near(at2[2], 0.3679, 1e-3)) return { pass: false, message: `The model gives ${at2[2]} at tau = T2*; it should be 1/e = 0.3679. Write exp(-(tau / T2STAR) ** 2).` }
    const worst = Math.max(...rows.map((r) => Math.abs(r[1] - r[2])))
    if (worst > 0.01) return { pass: false, message: `The average and the model differ by up to ${worst.toFixed(4)}. Average exp(i phase) over every field, then take its length.` }
    return { pass: true, message: `Averaging over a 4.016 µT bath reproduces exp(-(tau/T2*)^2) to within ${worst.toFixed(4)}. Longer waits give more phase but less contrast. Next, find the balance.` }
  },

  ({ code, stdout, stderr, imageCount }) => {
    if (failed(stderr, /non-interactive/)) return { pass: false, message: 'Fix the error above first.' }
    const missing = needs(code, [
      ['eta', 'return np.ones_like(tau)', 'sqrt((tau + t_dead) * 1e-6) / (2 pi GAMMA_SI tau * 1e-6 * C), with C = exp(-(tau / T2STAR) ** 2)'],
    ])
    if (missing) return { pass: false, message: missing }
    const m0 = stdout.match(/dead time 0\.0 us: best tau = ([\d.]+) us, eta = ([\d.]+) nT/)
    const m2 = stdout.match(/dead time 2\.0 us: best tau = ([\d.]+) us, eta = ([\d.]+) nT/)
    if (!m0 || !m2) return { pass: false, message: 'Print the best wait for each dead time, 0 and 2 us.' }
    const [t0, e0, t2, e2] = [m0[1], m0[2], m2[1], m2[2]].map(Number)
    if (!near(t0, 1.0, 0.005)) return { pass: false, message: `With no dead time the best wait is ${t0} µs; it should be T2*/2 = 1.000 µs. Check eta: the square root of (tau + t_dead) over tau times the contrast.` }
    if (!near(e0, 7.29, 0.05)) return { pass: false, message: `eta comes out ${e0} nT/√Hz; it should be 7.29. Convert tau to seconds (times 1e-6) both inside the root and below.` }
    if (!near(t2, 1.27, 0.005) || !near(e2, 12.1, 0.05)) return { pass: false, message: `With 2 µs of dead time you have ${t2} µs and ${e2} nT/√Hz; it should be 1.270 µs and 12.10. Add the dead time inside the square root only.` }
    if (!imageCount) return { pass: false, message: 'Plot both curves with plt.plot and call plt.show().' }
    return { pass: true, message: 'Dead time pushes the best wait from 1.000 to 1.270 µs: when each shot costs dead time, it pays to spend longer on the useful part. Next, measure a field you do not know.' }
  },

  ({ code, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const missing = needs(code, [
      ['chi2_of', 'return 0.0', 'model = ramsey_p(B, taus), var = model (1 - model) / SHOTS, and the sum of (p_hat - model)^2 / var'],
    ])
    if (missing) return { pass: false, message: missing }
    const fit = stdout.match(/fitted field = ([\d.]+) \+\/- ([\d.]+) uT/)
    const truth = num(stdout, /true field = ([\d.]+) uT/)
    if (!fit || truth === null) return { pass: false, message: 'Print the fitted field and the true field.' }
    const [b, sigma] = [Number(fit[1]), Number(fit[2])]
    if (sigma > 1) return { pass: false, message: `The uncertainty is ${sigma} µT, as wide as the grid. Write chi2_of: the sum of (p_hat - model)^2 / var over the 30 points.` }
    if (sigma < 0.01) return { pass: false, message: `An uncertainty of ${sigma} µT is too small for 500 shots per point. Take half the width where chi2 <= min + 1.` }
    if (Math.abs(b - truth) > 3 * sigma) return { pass: false, message: `The fit gives ${b} ± ${sigma} µT, more than 3 sigma from the truth (${truth}). Weight each point by the model's binomial variance.` }
    const chi = num(stdout, /chi2 at the best fit = ([\d.]+)/)
    if (chi !== null && (chi < 10 || chi > 60)) return { pass: false, message: `chi2 at the best fit is ${chi}; with 30 points it should be near 29. Divide by the variance P(1 - P) / SHOTS, not by its square root.` }
    return { pass: true, message: `${b.toFixed(3)} ± ${sigma.toFixed(3)} µT against a true ${truth} µT. The fringe pins the field to about a tenth of a µT from 15,000 shots. Next, a field that oscillates.` }
  },

  ({ code, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const missing = needs(code, [
      ['echo_phase', 'return 0.0', 'weight the field by +1 before TAU / 2 and -1 after, sum it, and multiply by 2 pi GAMMA dt'],
    ])
    if (missing) return { pass: false, message: missing }
    if (!/arccos\s*\(/.test(live(code))) return { pass: false, message: 'Recover b from the counts: phi = np.arccos((1 - 2 * p_hat) / C), then b_est = phi / (4 * GAMMA * TAU).' }
    const peak = num(stdout, /= ([\d.]+) \/ tau, phase/)
    if (!near(peak, 0.93, 0.01)) return { pass: false, message: `The response peaks at ${peak}/tau; it should be near 0.93/tau. Write echo_phase: +1 before the pi pulse, -1 after.` }
    const on = num(stdout, /at f = 1\/tau: phase ([\d.]+) rad/)
    if (!near(on, 1.345, 2e-3)) return { pass: false, message: `At f = 1/tau the phase is ${on}; it should equal 4 GAMMA b tau = 1.3450 rad.` }
    const steady = num(stdout, /steady 10 uT field: phase (-?[\d.e+-]+) rad/)
    if (steady === null || Math.abs(steady) > 1e-6) return { pass: false, message: `A steady field left ${steady} rad. The echo should cancel it exactly.` }
    const rec = stdout.match(/recovered b = ([\d.]+) \+\/- ([\d.]+) uT/)
    if (!rec || Number(rec[1]) === 0) return { pass: false, message: 'Invert the probability: phi = arccos((1 - 2 p_hat) / C), then b = phi / (4 GAMMA TAU).' }
    const [b, eb] = [Number(rec[1]), Number(rec[2])]
    if (Math.abs(b - 1.2) > Math.max(4 * eb, 0.03)) return { pass: false, message: `You recovered ${b} µT; it should be near 1.2. Divide arccos by 4 * GAMMA * TAU.` }
    return { pass: true, message: `The echo ignores 10 µT of steady field and recovers ${b} ± ${eb} µT of AC field. Last step: what a real NV can do.` }
  },

  ({ code, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const missing = needs(code, [
      ['sigma_r', 'return 1.0', 'return np.sqrt(1 + 2 * (a0 + a1) / (a0 - a1) ** 2)'],
    ])
    if (missing) return { pass: false, message: missing }
    if (!/n_needed\s*=.*eta_single.*target/.test(live(code))) return { pass: false, message: 'Compute n_needed from eta_single and target: the ensemble reaches eta_single / sqrt(N), so N = ceil((eta_single / target) ** 2).' }
    const s = num(stdout, /sigma_R = ([\d.]+)/)
    if (!near(s, 35.5, 0.1)) return { pass: false, message: `sigma_R is ${s}; with 0.030 and 0.021 photons it should be 35.5. Write sqrt(1 + 2 (a0 + a1) / (a0 - a1)^2).` }
    const single = num(stdout, /single NV: eta = ([\d.]+) nT/)
    if (!near(single, 430, 2)) return { pass: false, message: `A single NV comes out ${single} nT/√Hz; it should be 430.` }
    const n = num(stdout, /N = ([\d.e+]+) NVs/)
    if (n === null || n < 1.8e11 || n > 1.9e11) return { pass: false, message: `You need ${n} NVs; it should be about 1.85e11. Sensitivity improves as 1/sqrt(N), so N = (eta_single / target)^2.` }
    return { pass: true, message: 'Project done. Photon counting costs a factor of 35 over a perfect readout, so one NV gives 430 nT/√Hz, and reaching 1 pT/√Hz takes about 1.85e11 NVs read together. That is why sensitive diamond magnetometers use dense ensembles, and imaging ones trade sensitivity for resolution.' }
  },
]
