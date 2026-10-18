// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/vqe-ground-state-chemistry/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }

export default [
  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const gI = num(stdout, /gI = (-?[\d.]+)/)
    const gZ = num(stdout, /gZ = (-?[\d.]+)/)
    const gX = num(stdout, /gX = (-?[\d.]+)/)
    if (gI === null || Math.abs(gI + 0.328717) > 2e-4) return { pass: false, message: `gI is ${gI}; it should be -0.328717. Remember the nuclear repulsion 1/R in both a and b.` }
    if (gZ === null || Math.abs(gZ + 0.787967) > 2e-4) return { pass: false, message: `gZ is ${gZ}; it should be -0.787967, which is (a - b)/2.` }
    if (gX === null || Math.abs(gX - 0.181289) > 2e-4) {
      const hint = gX !== null && Math.abs(gX - 0.663471) < 0.05 ? ' That looks like mo2(g, g, u, u); the coupling is mo2(g, u, g, u).' : ''
      return { pass: false, message: `gX is ${gX}; it should be 0.181289.${hint}` }
    }
    const corr = num(stdout, /correlation = ([\d.]+) mHa/)
    if (corr === null || Math.abs(corr - 20.586) > 0.05) return { pass: false, message: 'The correlation energy should be 20.586 mHa: Hartree-Fock minus the exact ground energy.' }
    return { pass: true, message: 'The molecule is one qubit now: exact ground -1.137270 Ha, and 20.586 mHa of correlation for VQE to recover. Next, measure it.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/\.ry\s*\(/.test(code)) return { pass: false, message: 'The ansatz needs the rotation: qc.ry(theta, 0).' }
    if (!/\.h\s*\(/.test(code)) return { pass: false, message: 'The X term needs a Hadamard before the measurement.' }
    const e0 = num(stdout, /E\(0\) = (-?[\d.]+)/)
    if (e0 === null || Math.abs(e0 + 1.116684) > 1e-4) return { pass: false, message: `E(0) is ${e0}; at theta = 0 the state is |0>, so the energy should be the Hartree-Fock value -1.116684.` }
    const rows = [...stdout.matchAll(/theta=([-+][\d.]+): circuits (-?[\d.]+), closed form (-?[\d.]+), shift ([-+][\d.]+), derivative ([-+][\d.]+)/g)]
    if (rows.length < 3) return { pass: false, message: 'Print the three comparison rows.' }
    for (const r of rows) {
      if (Math.abs(parseFloat(r[2]) - parseFloat(r[3])) > 1e-6) return { pass: false, message: `At theta = ${r[1]} the circuits give ${r[2]} but the closed form gives ${r[3]}. Check the basis change for X.` }
      if (Math.abs(parseFloat(r[4]) - parseFloat(r[5])) > 1e-6) return { pass: false, message: `At theta = ${r[1]} the parameter shift gives ${r[4]} but the derivative is ${r[5]}. The shift is plus and minus pi/2, divided by 2.` }
    }
    const emin = num(stdout, /E at the exact minimum = (-?[\d.]+)/)
    if (emin === null || Math.abs(emin + 1.137270) > 1e-5) return { pass: false, message: 'At the optimal angle the energy should be the exact ground state, -1.137270 Ha.' }
    return { pass: true, message: 'Two circuits give the same energy as the closed form, and the parameter shift is exact to the last digit. Now optimise.' }
  },

  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const gd = stdout.match(/descent: E = (-?[\d.]+) Ha, theta = ([-+][\d.]+), (\d+) steps, (\d+) circuits/)
    if (!gd) return { pass: false, message: 'Print the descent line: energy, angle, steps and circuits.' }
    if (Math.abs(parseFloat(gd[1]) + 1.137270) > 1e-5) return { pass: false, message: `Descent reached ${gd[1]} Ha, not -1.137270. Step against the gradient: theta -= rate * grad.` }
    if (Math.abs(parseFloat(gd[2]) + 0.2261) > 2e-3) return { pass: false, message: `Descent ended at theta = ${gd[2]}; the minimum is at -0.2261.` }
    if (Number(gd[3]) < 2) return { pass: false, message: 'Descent should take several steps from theta = 0.' }
    if (Number(gd[4]) < 6 * Number(gd[3])) return { pass: false, message: 'Count the circuits: 2 per energy and 4 per parameter-shift gradient.' }
    const cob = stdout.match(/COBYLA: {2}E = (-?[\d.]+) Ha, theta = ([-+][\d.]+), (\d+) energies/)
    if (!cob || Math.abs(parseFloat(cob[1]) + 1.137270) > 1e-4) return { pass: false, message: 'COBYLA should also reach -1.137270 Ha.' }
    const err = num(stdout, /error ([\d.]+) mHa/)
    if (err === null || err > 1.6) return { pass: false, message: 'The descent should finish inside chemical accuracy, 1.6 mHa.' }
    return { pass: true, message: `Both reach the ground state: descent in ${gd[3]} steps and ${gd[4]} circuits, COBYLA in ${cob[3]} energies. Next, pay for those energies in shots.` }
  },

  ({ code: source, stdout, stderr, imageCount }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    const rows = [...stdout.matchAll(/(\d+) shots: mean ([-+][\d.]+) Ha, spread\s+([\d.]+) mHa, predicted\s+([\d.]+) mHa/g)]
    if (rows.length < 3) return { pass: false, message: 'Print one line per shot budget: mean, measured spread and prediction.' }
    for (const r of rows) {
      if (Math.abs(parseFloat(r[2]) + 1.13727) > 0.02) return { pass: false, message: `At ${r[1]} shots the mean is ${r[2]}, too far from -1.13727. Check that each basis gets half the shots.` }
      const ratio = parseFloat(r[3]) / parseFloat(r[4])
      if (!(ratio > 0.6 && ratio < 1.6)) return { pass: false, message: `At ${r[1]} shots the measured spread (${r[3]} mHa) and the prediction (${r[4]} mHa) disagree. Check the variance formula.` }
    }
    const first = parseFloat(rows[0][4]); const last = parseFloat(rows[2][4])
    if (!(first / last > 7)) return { pass: false, message: 'A hundred times the shots should cut the predicted error by about ten.' }
    if (!/loglog|plot/.test(code) || !imageCount) return { pass: false, message: 'Chart the error against the shot budget.' }
    return { pass: true, message: `Shot noise follows the prediction: ${rows[0][3]} mHa at ${rows[0][1]} shots down to ${rows[2][3]} mHa at ${rows[2][1]}. Last step: a noisy device.` }
  },

  ({ stdout, stderr, imageCount }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const runs = [...stdout.matchAll(/noisy,\s*(\d+) shots: ([-+][\d.]+) Ha/g)].map((m) => ({ shots: +m[1], e: parseFloat(m[2]) }))
    if (runs.length < 2) return { pass: false, message: 'Print the noisy energy at both shot budgets.' }
    if (!runs.every((r) => r.e > -1.13)) return { pass: false, message: 'The noisy energy should sit clearly above the exact -1.13727: check that the noise model is attached.' }
    const pred = num(stdout, /predicted with F: ([-+][\d.]+) Ha/)
    if (pred === null || Math.abs(pred + 1.0661) > 5e-3) return { pass: false, message: 'The prediction should be gI + F(E - gI) with F = (1 - 0.05) * (1 - 2 * 0.02) = 0.912, which is about -1.0661 Ha.' }
    const bias = num(stdout, /bias ([\d.]+) mHa/)
    if (bias === null || bias < 50) return { pass: false, message: 'Report the bias in mHa: the predicted energy minus the exact one.' }
    if (Math.abs(runs[1].e - pred) > 0.02) return { pass: false, message: `At ${runs[1].shots} shots the measured ${runs[1].e} should be close to the predicted ${pred}: a bias does not average away.` }
    const far = stdout.match(/at 2\.5 A: Hartree-Fock ([-+][\d.]+), exact ([-+][\d.]+), correlation ([\d.]+) mHa/)
    if (!far) return { pass: false, message: 'Build the dissociation curve and print the values at 2.5 angstrom.' }
    if (parseFloat(far[3]) < 150) return { pass: false, message: `The correlation energy at 2.5 A is ${far[3]} mHa; it should be over 200. Check that the curve uses h2_terms at each R.` }
    if (!imageCount) return { pass: false, message: 'Chart the two curves.' }
    return { pass: true, message: `Project done. Noise biases the energy to about ${runs[1].e} Ha whatever the shots, and at 2.5 A correlation has grown to ${far[3]} mHa, ten times its value at equilibrium.` }
  },
]
