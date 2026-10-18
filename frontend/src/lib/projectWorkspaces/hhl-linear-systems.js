// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/hhl-linear-systems/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const near = (a, b, tol) => a !== null && Math.abs(a - b) <= tol
const stderrMessage = (stderr) => {
  if (/invalid value encountered in (arcsin|sqrt)/.test(stderr)) return 'arcsin was given a number above 1: the turn C / lam_hat must be capped at 1 with np.minimum, because a sine cannot exceed 1.'
  if (/divide by zero/.test(stderr)) return 'A division by zero: clock value y = 0 reads lam_hat = 0, so leave f(0) = 0 and compute C / lam_hat only for y >= 1.'
  return 'Fix the error above first.'
}

export default [
  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: stderrMessage(stderr) }
    const k1 = num(stdout, /textbook: .*kappa = ([\d.]+)/)
    const z1 = num(stdout, /textbook: .*<Z> = (-?[\d.]+)/)
    const k2 = num(stdout, /off-grid: .*kappa = ([\d.]+)/)
    const g1 = num(stdout, /textbook clock.*largest gap to Qiskit ([\d.e+-]+)/)
    const g2 = num(stdout, /off-grid clock.*largest gap to Qiskit ([\d.e+-]+)/)
    if (k1 === null || k2 === null || g1 === null || g2 === null) return { pass: false, message: 'Print both systems and both clock lines.' }
    if (k1 === 1) return { pass: false, message: 'classical still returns placeholders. Diagonalise A with np.linalg.eigh and divide each part of b by its eigenvalue.' }
    if (!near(k1, 2, 1e-4) || !near(z1, 0.8, 1e-4)) return { pass: false, message: `The textbook system has kappa = 2 and <Z> = 0.8; you have ${k1} and ${z1}. Normalise x before taking x0^2 - x1^2.` }
    if (!near(k2, 3.3337, 2e-3)) return { pass: false, message: `The off-grid system has kappa = 3.3337; you have ${k2}.` }
    if (/textbook clock, n = 2: \[0\.\s+0\.\s+0\.5\s+0\.5\]/.test(stdout)) return { pass: false, message: 'Your clock peaks at y = 2 and 3 instead of 1 and 2: the phase is phi - y/N, not phi + y/N.' }
    if (g1 > 1e-10 || g2 > 1e-10) return { pass: false, message: `Your clock distribution is off from Qiskit's by ${Math.max(g1, g2)}. The amplitude on y is the mean over k of exp(2 pi i k (phi - y/N)), with phi = lam t / (2 pi).` }
    return { pass: true, message: 'The textbook clock reads 1 and 2 exactly, half the time each; the off-grid eigenvalues spread over neighbouring values. Your formula matches Qiskit. Next, the whole circuit.' }
  },

  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: stderrMessage(stderr) }
    const gap = num(stdout, /Largest gap to the Qiskit circuit: ([\d.e+-]+)/)
    const pk = num(stdout, /textbook, n = 2: .*P\(kept\) = ([\d.]+)/)
    const rows = Object.fromEntries([...stdout.matchAll(/^\s*([2-6])\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+(-?[\d.]+)\s*$/gm)]
      .map((m) => [m[1], { fid: parseFloat(m[4]), z: parseFloat(m[5]) }]))
    const clip = num(stdout, /n = 6: fidelity ([\d.]+)/)
    if (gap === null || pk === null || clip === null || Object.keys(rows).length < 5) return { pass: false, message: 'Print the Qiskit gap, the textbook line, the off-grid table for n = 2 to 6 and the C = 0.67 line.' }
    if (pk === 0) return { pass: false, message: 'Nothing is kept yet. Write rotation (f(y) = min(1, C / lam_hat(y)), zero at y = 0) and hhl.' }
    if (gap > 1e-10) return { pass: false, message: `Your simulator is off from Qiskit's statevector by ${gap}. The clock-0 amplitude of eigencomponent j is beta_j times sum_y P_j(y) f(y) on the ancilla-1 branch and beta_j times sum_y P_j(y) sqrt(1 - f(y)^2) on the ancilla-0 branch; P(ancilla 1) uses f(y)^2.` }
    if (!near(pk, 0.625, 1e-4)) return { pass: false, message: `The textbook system should be kept with probability 0.625; you have ${pk}.` }
    if (!near(rows[3].fid, 0.99, 2e-4) || !near(rows[3].z, 0.608, 2e-4) || !near(rows[6].z, 0.4365, 2e-4)) return { pass: false, message: 'The off-grid table should show fidelity 0.9900 and <Z> 0.6080 at n = 3, and <Z> 0.4365 at n = 6.' }
    if (!near(clip, 0.9771, 2e-4)) return { pass: false, message: `With C = 0.67 the n = 6 fidelity should be held at 0.9771 by the cap; you have ${clip}.` }
    return { pass: true, message: 'Your simulator matches Qiskit to rounding error. Note the off-grid table: fidelity 0.990 at n = 3 while <Z> still reads 0.608 against 0.438, and a C above the smallest eigenvalue caps the fidelity at 0.977 however fine the clock. Next, read the answer the way hardware must.' }
  },

  ({ stdout, stderr, imageCount }) => {
    if (stderr && stderr.trim()) return { pass: false, message: stderrMessage(stderr) }
    const big = stdout.match(/100000 shots: kept\s+(\d+), <Z> = (-?[\d.]+) \+- ([\d.inf]+)/)
    const need = num(stdout, /Shots for \+-0\.01 on the textbook system: ([\d.]+)/)
    const k99 = stdout.match(/^\s*99\.0\s+[\d.]+\s+([\d,]+)\s*$/m)
    if (!big || need === null || !k99) return { pass: false, message: 'Print the three shot lines, the textbook shot count and the kappa table.' }
    const kept = Number(big[1])
    const z = parseFloat(big[2])
    const se = parseFloat(big[3])
    if (kept === 0) return { pass: false, message: 'measure still keeps nothing. Draw the shots with rng.multinomial over (kept with bit 0, kept with bit 1, thrown away).' }
    if (Math.abs(kept - 62500) > 800) return { pass: false, message: `About 62,500 of 100,000 shots should be kept (P = 0.625); you kept ${kept}.` }
    if (Math.abs(z - 0.8) > 0.01) return { pass: false, message: `From 100,000 shots <Z> should be within 0.01 of 0.8; you have ${z}. It is (kept with 0 minus kept with 1) over the number kept.` }
    if (near(se, Math.sqrt((1 - z * z) / 100000), 2e-5)) return { pass: false, message: 'Your standard error divides by all the shots. Only the kept runs carry information: divide by the number kept.' }
    if (!near(se, Math.sqrt((1 - z * z) / kept), 2e-4)) return { pass: false, message: `The standard error should be sqrt((1 - z^2) / kept) = ${Math.sqrt((1 - z * z) / kept).toFixed(4)}; you have ${se}.` }
    if (near(need, 3600, 1)) return { pass: false, message: 'shots_needed gives 3600, the count for keeping every run. Divide by P(kept) too.' }
    if (!near(need, 5760, 1)) return { pass: false, message: `The textbook system needs (1 - 0.64) / (0.01^2 x 0.625) = 5760 shots; you have ${need}.` }
    if (Number(k99[1].replace(/,/g, '')) !== 98010000) return { pass: false, message: 'At kappa = 99 the table should need 98,010,000 shots.' }
    if (!imageCount) return { pass: false, message: 'No chart was made. Leave the plotting lines at the end as they are.' }
    return { pass: true, message: `${kept.toLocaleString()} of 100,000 runs kept give <Z> = ${z} +- ${se}. At kappa = 99 the same +-0.01 costs 98 million runs: the kappa^2 cost of post-selection. Next, what a run costs in gates, and what noise does to it.` }
  },

  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: stderrMessage(stderr) }
    const cx = [...stdout.matchAll(/^\s*([2-5])\s+(\d+)\s+(\d+)\s*$/gm)].map((m) => m.slice(1, 4).map(Number))
    const rows = [...stdout.matchAll(/^\s*([2-5])\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+([\d.]+)\s+([\d.]+)\s*$/gm)]
      .map((m) => ({ n: Number(m[1]), ideal: parseFloat(m[2]), model: parseFloat(m[3]), aer: parseFloat(m[4]), em: parseFloat(m[5]), ea: parseFloat(m[6]) }))
    if (cx.length < 4 || rows.length < 4) return { pass: false, message: 'Print the CNOT table and the noise table for n = 2 to 5.' }
    if (cx.every((r) => r[1] === 0)) return { pass: false, message: 'cx_model still returns 0. Count the phase estimation twice (2n + n(n - 1) + 3 (n // 2) CNOTs each way) and add 2^n for the rotation.' }
    const bad = cx.find((r) => r[1] !== r[2])
    if (bad) return { pass: false, message: `At n = ${bad[0]} your count is ${bad[1]} and Qiskit's is ${bad[2]}. Each way, phase estimation has n controlled powers at 2, n(n - 1)/2 controlled phases at 2 and n // 2 swaps at 3; the rotation costs 2^n once.` }
    if (rows.every((r) => r.model === r.ideal)) return { pass: false, message: 'flip_model still returns the ideal <Z>. Write the three kinds of flip: clock (run thrown away), system (random answer) and ancilla (the ancilla-0 branch passes as kept).' }
    const by = Object.fromEntries(rows.map((r) => [r.n, r]))
    if (!near(by[2].model, 0.7854, 2e-3) || !near(by[5].model, 0.4878, 2e-3)) return { pass: false, message: `The flip model should give <Z> = 0.7854 at n = 2 and 0.4878 at n = 5; you have ${by[2].model} and ${by[5].model}. Check the exponents: 12 eps/15 per clock-clock CNOT, 8 eps/15 per CNOT with one clock qubit, 4 eps/15 for a system or ancilla flip that leaves the clock alone, and only an odd number of ancilla flips counts.` }
    const pickM = rows.reduce((b, r) => (r.em < b.em ? r : b)).n
    const pickA = rows.reduce((b, r) => (r.ea < b.ea ? r : b)).n
    return { pass: true, message: `Project done. Your count matches Qiskit at every size. The model agrees with Aer at n = 2 and reads ${(by[5].model - by[5].aer).toFixed(3)} too high at n = 5, because a real error spreads through the gates after it. For 10,000 shots the model picks n = ${pickM} and Aer picks n = ${pickA}.` }
  },
]
