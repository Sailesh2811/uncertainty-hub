// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/qaoa-maxcut-network-partitioning/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }

export default [
  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const ring = stdout.match(/5-ring: Max-Cut = (\d+), reached by (\d+)/)
    if (!ring || ring[1] !== '4') return { pass: false, message: 'The 5-ring should have Max-Cut 4. Check cut_value and that brute_force returns the maximum.' }
    if (ring[2] !== '10') return { pass: false, message: `Found ${ring[2]} optimal assignments; there are 10. Count every assignment that reaches the maximum.` }
    const tri = stdout.match(/triangle: Max-Cut = (\d+), reached by (\d+)/)
    if (!tri || tri[1] !== '2' || tri[2] !== '6') return { pass: false, message: 'The triangle should give Max-Cut 2, reached by 6 assignments. Make sure the functions use the edges they are given.' }
    if (!/P\(optimal\) = 0\.3125/.test(stdout)) return { pass: false, message: 'Random guessing should find an optimum with probability 10/32 = 0.3125.' }
    return { pass: true, message: 'Max-Cut 4, ten optimal assignments, and a baseline of 2.5 and 0.3125 for QAOA to beat. Next, the circuit.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/\.rzz\s*\(/.test(code) || !/\.rx\s*\(/.test(code)) return { pass: false, message: 'Build the circuit with rzz(2g) on every edge and rx(2b) on every qubit, once per layer.' }
    const TARGET = 2.566349
    const q = num(stdout, /Qiskit\s+<C>\(0\.8, 0\.5\) = ([\d.]+)/)
    if (q === null || Math.abs(q - TARGET) > 1e-5) return { pass: false, message: `The Qiskit circuit gives ${q}; it should give 2.566349. Check that the cost layer is rzz(2*g) and the mixer rx(2*b).` }
    const y = num(stdout, /yours\s+<C>\(0\.8, 0\.5\) = ([\d.]+)/)
    if (y === null || Math.abs(y - TARGET) > 1e-5) {
      const hint = y !== null && Math.abs(y - 2.433651) < 1e-4 ? ' That is the value for the opposite phase: the cost layer is exp(+2i g C).' : ''
      return { pass: false, message: `Your simulator gives ${y}; it should match Qiskit's 2.566349.${hint}` }
    }
    const f = num(stdout, /formula <C>\(0\.8, 0\.5\) = ([\d.]+)/)
    if (f === null || Math.abs(f - TARGET) > 1e-5) return { pass: false, message: `The formula gives ${f}; it should give 2.566349. Each edge is 1/2 - 1/4 sin(4b) sin(4g).` }
    const p2 = stdout.match(/p=2: Qiskit ([\d.]+), yours ([\d.]+)/)
    if (!p2 || Math.abs(parseFloat(p2[1]) - parseFloat(p2[2])) > 1e-6) return { pass: false, message: 'At p = 2 your simulator and Qiskit disagree. Apply the phase and the mixer once per layer, in that order.' }
    return { pass: true, message: 'Three independent routes give 2.566349, and your simulator matches Qiskit at p = 2. Now optimise.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/minimize\s*\(/.test(code)) return { pass: false, message: 'Use scipy.optimize.minimize inside optimise.' }
    const ratio = (p) => num(stdout, new RegExp(`p=${p}: <C> = [\\d.]+, ratio = ([\\d.]+)`))
    const r1 = ratio(1); const r2 = ratio(2); const r3 = ratio(3)
    if (r1 === null || r1 < 0.935) return { pass: false, message: `The p = 1 ratio is ${r1}. The exact optimum is 0.9375; use several starts.` }
    if (r1 > 0.93751) return { pass: false, message: `A p = 1 ratio of ${r1} is above the proven maximum 0.9375. Check the simulator.` }
    if (r2 === null || r2 < 0.99) return { pass: false, message: `The p = 2 ratio is ${r2}. On the 5-ring p = 2 can reach 1.0; try more starts or iterations.` }
    if (r3 === null || r3 < r2 - 0.01) return { pass: false, message: 'p = 3 did worse than p = 2. More layers can always copy fewer, so the optimiser got stuck: add starts.' }
    const e = [...stdout.matchAll(/evaluations = (\d+)/g)].map((m) => Number(m[1]))
    if (e.length < 3 || e.some((v) => v <= 0)) return { pass: false, message: 'Report the total evaluations (sum of res.nfev) for each depth.' }
    return { pass: true, message: `p = 1 reaches ${r1}, p = 2 reaches ${r2}. The optimiser needed ${e.join(', ')} evaluations: going past p = 1 costs roughly ten times more. Now sample the answer.` }
  },

  ({ code: source, stdout, stderr, imageCount }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    const m = stdout.match(/sampled <C> = ([\d.]+) \+\/- ([\d.]+)/)
    if (!m) return { pass: false, message: 'Print the sampled mean and its standard error.' }
    const mean = parseFloat(m[1]); const se = parseFloat(m[2])
    if (se <= 0 || se > 0.05) return { pass: false, message: `A standard error of ${se} is off. With 2,000 shots it should be about 0.015: the standard deviation divided by the square root of the shots.` }
    if (Math.abs(mean - 3.75) > 5 * se) return { pass: false, message: `The sampled mean ${mean} is far from 3.75. Check that you reverse the bitstring before reading node k.` }
    const po = num(stdout, /P\(optimal\) sampled = ([\d.]+)/)
    if (po === null || Math.abs(po - 0.879) > 0.04) return { pass: false, message: `P(optimal) sampled is ${po}; it should be near 0.879.` }
    if (!/plt\.bar\s*\(/.test(code) || !imageCount) return { pass: false, message: 'Chart the shots per cut value with plt.bar.' }
    return { pass: true, message: `Sampled ${mean} +/- ${se}, and an optimal cut ${(po * 100).toFixed(0)}% of the time against 31% for guessing. Last step: hardware.` }
  },

  ({ code: source, stdout, stderr, imageCount }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/transpile\s*\(/.test(code)) return { pass: false, message: 'Transpile each circuit onto the line before counting CNOTs.' }
    const rows = [...stdout.matchAll(/p=(\d): cx=(\d+), ideal=([\d.]+), noisy=([\d.]+), model=([\d.]+)/g)]
      .map((m) => ({ p: +m[1], cx: +m[2], ideal: +m[3], noisy: +m[4], model: +m[5] }))
    if (rows.length < 2) return { pass: false, message: 'Print one line per depth: cx, ideal, noisy and model.' }
    const [a, b] = rows
    if (a.cx < 10) return { pass: false, message: `p = 1 needs at least 10 CNOTs (two per edge), and more on a line; found ${a.cx}.` }
    if (b.cx <= a.cx) return { pass: false, message: 'p = 2 should need more CNOTs than p = 1.' }
    if (a.ideal < 3.6) return { pass: false, message: `The ideal p = 1 value is ${a.ideal}; it should be near 3.75. Check the reversed bitstrings in the cut.` }
    if (!(a.noisy < a.ideal - 0.05 && b.noisy < b.ideal - 0.05)) return { pass: false, message: 'The noisy runs should score below the ideal ones. Check that the noise model is attached to the noisy simulator.' }
    if (!(a.model > 2.5 && a.model < a.ideal)) return { pass: false, message: 'The model should land between random guessing (2.5) and the ideal value.' }
    if (!imageCount) return { pass: false, message: 'Chart ideal, noisy and model values for each depth.' }
    return { pass: true, message: `Project done. p = 1 needs ${a.cx} CNOTs on a line and scores ${a.noisy} with noise; p = 2 needs ${b.cx} and scores ${b.noisy}. The model predicts ${a.model} and ${b.model}: pessimistic, because a local error does not scramble every qubit.` }
  },
]
