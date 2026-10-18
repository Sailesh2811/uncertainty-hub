// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/qaoa-logistics-scheduling/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const fail = (message) => ({ pass: false, message })
const stderrFail = (stderr) => (stderr && stderr.trim() ? fail('Fix the error above first.') : null)

export default [
  ({ stdout, stderr }) => {
    const e = stderrFail(stderr); if (e) return e
    const legal = stdout.match(/legal schedules: (\d+) of (\d+)/)
    if (!legal || legal[1] !== '8') return fail(`Found ${legal ? legal[1] : 'no'} legal schedules; there are 8 of 64. Check that analyse adds (on_a + on_b - 1) ** 2 for every job.`)
    const best = stdout.match(/best makespan: (\d+) h, reached by (\d+)/)
    if (!best || best[1] !== '5' || best[2] !== '2') return fail('The best makespan is 5 h, reached by 2 schedules (one and its mirror). Check the loads in analyse.')
    const im = num(stdout, /lambda\* imbalance = ([\d.]+)/)
    if (im === null || Math.abs(im - 1 / 3) > 1e-3) return fail(`lambda* for the imbalance is ${im}; it should be 1/3, set by the empty schedule (objective 0, penalty 3).`)
    const sq = num(stdout, /lambda\* squares = ([\d.]+)/)
    if (sq === null || Math.abs(sq - 28) > 1e-3) return fail(`lambda* for the sum of squares is ${sq}; it should be 28. Check the 'squares' branch of objective.`)
    if (!/P\(legal\) = 0\.1250, P\(optimal\) = 0\.0312/.test(stdout) || !/random legal schedule: P\(optimal\) = 0\.2500/.test(stdout)) return fail('The baselines should be 0.1250 and 0.0312 for random bits and 0.2500 for a random legal schedule.')
    return { pass: true, message: '8 legal schedules of 64, a best makespan of 5, and lambda* = 1/3 against 28. Next, turn the cost into a circuit.' }
  },

  ({ code: source, stdout, stderr }) => {
    const e = stderrFail(stderr); if (e) return e
    const code = live(source)
    if (!/\.rzz\s*\(/.test(code) || !/\.rx\s*\(/.test(code)) return fail('Build the circuit from rz and rzz for the cost and rx for the mixer.')
    for (const kind of ['imbalance', 'squares']) {
      const m = stdout.match(new RegExp(`${kind}: max \\|Ising - f\\| = ([\\d.e+-]+), (\\d+) ZZ terms`))
      if (!m || !(parseFloat(m[1]) < 1e-6)) {
        if (kind === 'imbalance' && m && /imbalance: [^\n]*largest \|h\| = 13\.00/.test(stdout)) return fail('The imbalance should have no single-Z fields, but yours has |h| up to 13: that is h = -a/2 alone. Each coupling w also subtracts w/4 from h[u] and from h[v], and here those cancel the linear part exactly.')
        return fail(`The Ising form of the ${kind} does not reproduce f (max error ${m ? m[1] : 'missing'}). Check build_qubo first, then the offset and fields in qubo_to_ising.`)
      }
      if (kind === 'imbalance' && m[2] !== '15') return fail(`The imbalance at lambda = 30 should have 15 ZZ terms, one per pair of qubits; found ${m[2]}.`)
    }
    if (!/imbalance: [^\n]*largest \|h\| = 0\.00/.test(stdout)) return fail('Every field of the imbalance should be 0: swapping A and B everywhere leaves f unchanged.')
    const imQ = num(stdout, /imbalance lambda=30: Qiskit <f> = ([\d.]+)/)
    const imY = num(stdout, /imbalance lambda=30: Qiskit <f> = [\d.]+, yours <f> = ([\d.]+)/)
    const sqQ = num(stdout, /squares lambda=30: Qiskit <f> = ([\d.]+)/)
    const sqY = num(stdout, /squares lambda=30: Qiskit <f> = [\d.]+, yours <f> = ([\d.]+)/)
    if (imQ === null || Math.abs(imQ - 19.189933) > 1e-5 || sqQ === null || Math.abs(sqQ - 59.115552) > 1e-5) return fail(`The Qiskit circuit gives ${imQ} and ${sqQ}; expected 19.189933 and 59.115552. Check rz(2*g*h), rzz(2*g*J) and rx(2*b).`)
    if (imY === null || Math.abs(imY - imQ) > 1e-6 || sqY === null || Math.abs(sqY - sqQ) > 1e-6) {
      const flipped = imY !== null && Math.abs(imY - 74.213841) < 1e-4
      return fail(`Your simulator gives ${imY} and ${sqY}; it should match Qiskit.${flipped ? ' 74.213841 is the value for the opposite phase: the cost layer is exp(-1j * g * cost).' : ''}`)
    }
    return { pass: true, message: 'The Ising form matches f on every bitstring, and your simulator matches Qiskit for both objectives (19.189933 and 59.115552). Next, the penalty sweep.' }
  },

  ({ code: source, stdout, stderr, imageCount }) => {
    const e = stderrFail(stderr); if (e) return e
    const code = live(source)
    if (!/minimize\s*\(/.test(code)) return fail('Polish the best grid cell with scipy.optimize.minimize.')
    const rows = [...stdout.matchAll(/lambda =\s*(\d+): P\(legal\) = ([\d.]+), P\(optimal\) = ([\d.]+)/g)].map((m) => ({ lam: +m[1], legal: +m[2], opt: +m[3] }))
    if (rows.length < 8) return fail('Print one line per lambda.')
    const at = (l) => rows.find((r) => r.lam === l)
    if (at(30).opt < 0.31) return fail(`At lambda = 30 the tuned circuit is optimal ${at(30).opt} of the time; it should reach about 0.33. The grid may be too coarse, or Nelder-Mead was not run.`)
    if (at(1).legal > 0.125) return fail(`At lambda = 1 the circuit is legal ${at(1).legal} of the time; tuned for <f> it should be below 0.125. Check that you minimise <f>, not maximise it.`)
    if (!(at(120).legal > 0.9 && at(120).opt < at(30).opt - 0.02)) return fail('At lambda = 120 the circuit should be legal over 90% of the time but optimal less often than at lambda = 30.')
    if (!imageCount) return fail('Chart P(legal) and P(optimal) against lambda.')
    return { pass: true, message: `Legal climbs from ${at(0).legal} to ${at(120).legal}, but optimal peaks at ${at(30).opt} near lambda = 30 and slides back toward 0.25. A penalty buys legality, not optimality. Next, a mixer that needs no penalty.` }
  },

  ({ stdout, stderr }) => {
    const e = stderrFail(stderr); if (e) return e
    const rows = [...stdout.matchAll(/XY p=(\d): <f> = ([\d.]+), P\(legal\) = ([\d.]+), P\(optimal\) = ([\d.]+)/g)].map((m) => ({ p: +m[1], cost: +m[2], legal: +m[3], opt: +m[4] }))
    if (rows.length < 3) return fail('Print one line per depth.')
    if (rows.some((r) => Math.abs(r.legal - 1) > 1e-4)) return fail('P(legal) should be 1.0000 at every depth: the XY mixer only swaps a job between machines. Check the starting state (only LEGAL indices) and that apply_xy updates s[x] and s[y] in one assignment.')
    if (rows[0].opt < 0.9) return fail(`At p = 1 the XY circuit is optimal ${rows[0].opt} of the time; it should exceed 0.9. Search gamma over a whole period, [0, pi/4).`)
    if (rows[2].cost > rows[0].cost + 1e-6) return fail('p = 3 did worse than p = 1. A deeper circuit can copy a shallower one (zero angles), so start each depth from the previous angles.')
    const eq = num(stdout, /one qubit per job, same angles: P\(optimal\) = ([\d.]+)/)
    if (eq === null || Math.abs(eq - rows[0].opt) > 1e-4) return fail(`One qubit per job gives ${eq}; it should equal the XY value ${rows[0].opt} at the same angles.`)
    return { pass: true, message: `Always legal, optimal ${rows[0].opt} at p = 1 and ${rows[2].opt} at p = 3, and identical to one qubit per job. Last step: hardware.` }
  },

  ({ stdout, stderr, imageCount }) => {
    const e = stderrFail(stderr); if (e) return e
    const rows = Object.fromEntries([...stdout.matchAll(/(XY|X): cx all-to-all = (\d+), cx line = (\d+), ideal P\(optimal\) = ([\d.]+), noisy P\(legal\) = ([\d.]+), noisy P\(optimal\) = ([\d.]+), of legal = ([\d.]+), model P\(optimal\) = ([\d.]+)/g)]
      .map((m) => [m[1], { full: +m[2], cx: +m[3], ideal: +m[4], legal: +m[5], opt: +m[6], ofLegal: +m[7], model: +m[8] }]))
    if (!rows.X || !rows.XY) return fail('Print one line for the X circuit and one for the XY circuit.')
    if (rows.X.full !== 30 || rows.XY.full !== 39) return fail(`All-to-all the circuits need 30 and 39 CNOTs; found ${rows.X.full} and ${rows.XY.full}.`)
    if (Math.abs(rows.XY.model - rows.XY.ideal) < 1e-3) return fail('The model equals the ideal value: model_probs has not mixed in the noise yet.')
    if (!(rows.XY.model < rows.XY.ideal && rows.XY.model > 0.25)) return fail(`The XY model value ${rows.XY.model} should fall between the random legal guess (0.25) and the ideal ${rows.XY.ideal}.`)
    if (!(rows.XY.legal < 0.95)) return fail('With noise the XY circuit should no longer be legal every time.')
    if (!(rows.XY.opt > rows.X.opt)) return fail('On this device the XY circuit should give an optimal schedule more often than the penalty circuit.')
    if (!imageCount) return fail('Chart the ideal, noisy and model values.')
    return { pass: true, message: `Project done. On a line the penalty circuit needs ${rows.X.cx} CNOTs and the XY circuit ${rows.XY.cx}. With noise the XY circuit is legal ${rows.XY.legal} of the time and optimal ${rows.XY.opt} (model ${rows.XY.model}), against ${rows.X.opt} for the penalty. Keeping only legal shots, XY is optimal ${rows.XY.ofLegal} of the time.` }
  },
]
