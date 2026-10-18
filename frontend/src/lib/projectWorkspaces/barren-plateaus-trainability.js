// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/barren-plateaus-trainability/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const near = (a, b, tol) => a !== null && Math.abs(a - b) <= tol
const fail = (message) => ({ pass: false, message })
const errored = (stderr) => stderr && stderr.trim()

export default [
  ({ stdout, stderr }) => {
    if (errored(stderr)) return fail('Fix the error above first.')
    const gap = num(stdout, /largest gap to Qiskit ([\d.e+-]+)/)
    const g = num(stdout, /global cost = (-?[\d.]+)/)
    const loc = num(stdout, /local cost = (-?[\d.]+)/)
    if (gap === null || g === null || loc === null) return fail('Print the gap to Qiskit and both costs.')
    if (g === 1 && loc === 1) return fail('Both costs are exactly 1: the state is still |0000>, so apply_rot does nothing yet. Write the rotation.')
    if (gap > 1e-10) return fail(`Your state differs from Qiskit's by ${gap}. Check each axis's 2 x 2 matrix (RX has -i s off the diagonal, RZ is a pair of phases) and that ladder_signs puts -1 on an odd number of neighbouring 1 pairs.`)
    if (!near(g, 0.37032, 1e-4) || !near(loc, -0.36817, 1e-4)) return fail(`The costs should be 0.37032 and -0.36817; you have ${g} and ${loc}. Leave the seeded circuit as it is.`)
    return { pass: true, message: `Your simulator matches Qiskit to ${gap.toExponential(0)}. Global cost ${g}, local cost ${loc}. Next, the exact gradient.` }
  },

  ({ stdout, stderr }) => {
    if (errored(stderr)) return fail('Fix the error above first.')
    const g = num(stdout, /gradient: global ([+-][\d.]+)/)
    const loc = num(stdout, /local ([+-][\d.]+)\s*$/m)
    const fd = num(stdout, /finite difference vs shift rule: gap ([\d.e+-]+)/)
    const fit = num(stdout, /largest gap over 64 angles ([\d.e+-]+)/)
    if (g === null || fd === null || fit === null) return fail('Print the shift-rule gradient, the finite-difference gap and the sinusoid gap.')
    if (g === 0) return fail('shift_grad still returns zeros. Shift theta[0, 0] by +pi/2 and -pi/2 and take half the difference of the costs.')
    if (near(g, 0.021619, 2e-5)) return fail('Your gradient is twice the right size: the rule has a factor of 1/2 in front of the difference.')
    if (fd > 1e-8) return fail(`The shift rule is off from the finite difference by ${fd}. Use a shift of exactly pi/2 and a factor of 1/2.`)
    if (!near(loc, -0.217524, 1e-5)) return fail(`The local gradient should be -0.217524; you have ${loc}. Return the global and the local gradient, in that order.`)
    if (fit > 1e-12) return fail(`A + B cos t + C sin t misses the cost by ${fit}. From the cost at 0, pi/2 and pi: A = (f0 + f2) / 2, B = (f0 - f2) / 2, C = f1 - A.`)
    return { pass: true, message: `Gradient ${g}, matching the finite difference to ${fd.toExponential(0)}, and the cost is exactly a sinusoid in the angle (gap ${fit.toExponential(0)}). Next, the statistics over many circuits.` }
  },

  ({ stdout, stderr }) => {
    if (errored(stderr)) return fail('Fix the error above first.')
    const rows = [...stdout.matchAll(/^\s*(\d)\s+([\d.]+) \+- ([\d.]+)\s+([\d.]+) \+- ([\d.]+)\s+([\d.]+)\s*$/gm)]
      .map((m) => m.slice(1, 7).map(Number))
    if (rows.length < 7) return fail('Print one row for each n from 2 to 8.')
    const meanG = num(stdout, /mean global gradient at n = 8: ([+-][\d.]+)/)
    if (meanG === 0 && rows.every((r) => r[1] === 0 && r[3] === 0)) return fail('Every gradient is 0: grad_samples still returns zeros. Draw a random circuit per sample and take its gradient.')
    if (rows.every((r) => r[1] === 0)) return fail('The variances are printed as 0: write var_with_error.')
    if (rows.every((r) => r[2] === 0)) return fail('The standard errors are all 0: var_with_error should return sqrt((m4 - var^2) / N) as its second value.')
    if (rows.every((r) => r[5] === 0)) return fail('The 2-design column is 0: write haar_variance as 2^n / (3 (4^n - 1)).')
    if (!near(rows[2][5], 0.02092, 1e-5)) return fail(`At n = 4 the 2-design value is 16/765 = 0.02092; you have ${rows[2][5]}.`)
    const off = rows.find((r) => Math.abs(r[1] - r[5]) > 4 * r[2] + 0.15 * r[5])
    if (off) return fail(`At n = ${off[0]} the global variance ${off[1]} is far from the formula's ${off[5]}. Draw angles uniformly on [0, 2 pi) and axes uniformly from 0, 1, 2.`)
    const hg = num(stdout, /halvings per qubit: global ([\d.-]+)/)
    const hl = num(stdout, /halvings per qubit: global [\d.-]+, local ([\d.-]+)/)
    if (hg === null || hl === null) return fail('Print the halvings per qubit.')
    if (!(hg > 0.85 && hg < 1.2)) return fail(`The global variance should halve about once per qubit; yours halves ${hg} times.`)
    if (!(hl < 0.35)) return fail(`At L = 12 the local variance should stay roughly flat; yours halves ${hl} times per qubit. Check that the local cost reads only qubit 0.`)
    return { pass: true, message: `The global variance halves ${hg} times per qubit and matches 2^n / 3(4^n - 1) within error at every n. The local one halves only ${hl} times at L = 12. Next, find out why, and whether it lasts.` }
  },

  ({ code: source, stdout, stderr, imageCount }) => {
    if (errored(stderr)) return fail('Fix the error above first.')
    const code = live(source)
    const depth = [...stdout.matchAll(/^\s*(\d+)\s+([\d.]+)\s+([\d.]+)\s*$/gm)].map((m) => m.slice(1, 4).map(Number))
    const d = Object.fromEntries(depth.filter((r) => [1, 2, 4, 8, 16, 32].includes(r[0]) && r[1] < 1 && r[0] >= 1).slice(0, 6).map((r) => [r[0], r]))
    if (!d[1] || !d[32]) return fail('Print the depth sweep for L = 1 to 32.')
    if (!(d[1][2] > 0.15)) return fail(`At L = 1 the local variance should be near 1/4; you have ${d[1][2]}.`)
    if (!(d[32][2] < d[1][2] / 5)) return fail(`The local variance should fall with depth; it goes from ${d[1][2]} at L = 1 to ${d[32][2]} at L = 32.`)
    if (!(Math.abs(d[1][1] - 0.00055) < 0.0003)) return fail(`At L = 1 the global variance should be near (1/4)(5/12)^7 = 0.00055; you have ${d[1][1]}.`)
    const mean = num(stdout, /mean small-angle local gradient at n = 8: ([+-][\d.]+)/)
    const hs = num(stdout, /small-angle: global ([\d.-]+)/)
    if (mean === null || hs === null) return fail('Print the small-angle table, the mean local gradient and the halvings.')
    if (Math.abs(mean) < 0.1) return fail(`With small angles the local gradient should average near -0.236; yours is ${mean}, so the angles are still uniform. Draw normal angles with spread SIGMA when init is "small".`)
    if (!(hs > 0.7 && hs < 1.3)) return fail(`With small angles the global variance should still halve about once per qubit; yours halves ${hs} times.`)
    if (!/plt\.\w+/.test(code.replace(/^import matplotlib.*$/m, ''))) return fail('Plot both sweeps with matplotlib.')
    if (!imageCount) return fail('No chart was produced. Make sure the figure is drawn.')
    return { pass: true, message: `The local variance falls from ${d[1][2]} at L = 1 to ${d[32][2]} at L = 32, and a small start keeps it near 1/9 while the global still halves ${hs} times per qubit. Last, what a gradient costs on a device.` }
  },

  ({ stdout, stderr }) => {
    if (errored(stderr)) return fail('Fix the error above first.')
    const s50 = num(stdout, /^\s*50\s+[\d.e+-]+\s+([\d.e+-]+)/m)
    const signs = [...stdout.matchAll(/(\d+) shots: sign right ([\d.]+)/g)].map((m) => [Number(m[1]), parseFloat(m[2])])
    const kg = num(stdout, /gradient kept, global ([\d.-]+)/)
    const kl = num(stdout, /gradient kept, global [\d.-]+, local ([\d.-]+)/)
    const model = num(stdout, /model \(1 - eps\)\^\(CZ count\) = ([\d.]+)/)
    const cz = num(stdout, /CZ after routing onto a line: (\d+)/)
    if (s50 === null || signs.length < 3 || kg === null || model === null || cz === null) return fail('Print the shot table, the three sign lines, the Aer comparison and the routing count.')
    if (s50 === 0) return fail('shots_needed returns 0: it should be 2 / Var.')
    if (!near(s50, 6.76e15, 0.05e15)) return fail(`At 50 qubits the 2-design needs about 6.76e15 shots per run; you have ${s50}.`)
    if (signs.every(([, r]) => r === 1)) return fail('Every sign is right: shot_estimate still returns the exact value. Draw a binomial count of +1 readings.')
    const [r100, r1k, r10k] = signs.map(([, r]) => r)
    if (!(r100 < r1k && r1k < r10k && r100 < 0.7)) return fail(`More shots should get more signs right; you have ${r100}, ${r1k}, ${r10k}.`)
    if (model === 1) return fail('noise_factor returns 1: it should be (1 - eps) to the power of the CZ count, L(n - 1).')
    if (!near(model, 0.786, 2e-3)) return fail(`For 24 CZ at eps = 0.01 the model gives 0.786; you have ${model}.`)
    if (!(Math.abs(kg - model) < 0.05 && kl > model)) return fail(`Aer should keep about the model's share of the global gradient and more of the local one; it kept ${kg} and ${kl}. Leave the Aer block as it is.`)
    if (cz !== 24) return fail(`A nearest-neighbour ladder needs no SWAPs on a line: expect 24 CZ, you have ${cz}.`)
    return { pass: true, message: `Project done. One gradient at 50 qubits needs about ${s50.toExponential(1)} shots per run. At n = 8, 100 shots get the sign right only ${(r100 * 100).toFixed(0)}% of the time. Aer keeps ${kg} of the global gradient against the model's ${model}, and ${kl} of the local one, because errors outside its light cone never reach it.` }
  },
]
