// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/portfolio-optimization-quantum-finance/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => {
  const m = stdout.match(re)
  return m ? Number(m[1]) : null
}

export default [
  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/product\s*\(\s*\[\s*0\s*,\s*1\s*\]/.test(code)) return { pass: false, message: 'brute_force still returns a placeholder. Take the min over product([0, 1], repeat=N).' }
    if (!/optimum: BANK \+ BOND/.test(stdout)) return { pass: false, message: 'The optimum at lam = 0.05 should be BANK and BOND. Check brute_force.' }
    const t = num(stdout, /penalty threshold: ([\d.]+)/)
    if (t === 1) return { pass: false, message: 'threshold still returns its starting value. Bisect: if feasible(mid) then hi = mid, else lo = mid.' }
    if (t == null || Math.abs(t - 0.0243) > 5e-4) return { pass: false, message: `The penalty threshold should be 0.0243, and you got ${t}.` }
    if (!/at lam = 0\.01 the optimum holds [013-9]/.test(stdout)) return { pass: false, message: 'Below the threshold the optimum should break the budget.' }
    return { pass: true, message: 'BANK and BOND, found three ways, and a penalty threshold of 0.0243. Now turn the QUBO into a Hamiltonian.' }
  },

  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const d = num(stdout, /largest difference from the QUBO: ([\d.e+-]+)/)
    if (d == null) return { pass: false, message: 'Print the largest difference between the Hamiltonian’s diagonal and the QUBO.' }
    if (d > 1e-9) return { pass: false, message: `The diagonal differs from the QUBO by ${d}. to_ising still misses terms: every i needs its (Q[i,i] + L[i]) / 2, and every pair its w / 4 in c, h[i], h[j] and J[i,j].` }
    if (!/ground state: BANK \+ BOND/.test(stdout)) return { pass: false, message: 'The ground state should be BANK and BOND.' }
    if (!/couplings that are not zero: 10 of 10/.test(stdout)) return { pass: false, message: 'Every pair should be coupled: the penalty touches all of them.' }
    return { pass: true, message: 'The Hamiltonian is the QUBO, term for term, and every pair is coupled. Now search it with QAOA.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/cost_layer\s*\(\s*qc/.test(code) || !/\.rx\s*\(/.test(code)) return { pass: false, message: 'The circuit is still just Hadamards. Add cost_layer(qc, h, J, s) and an RX(2 beta) on every qubit.' }
    const opt = num(stdout, /penalty QAOA: optimum ([\d.]+)/)
    if (opt == null) return { pass: false, message: 'Print the chance of the optimum.' }
    if (opt >= 0.1) return { pass: false, message: `Penalty QAOA at depth 1 should come out below random guessing, and you got ${opt}. Check the angles use gamma / s and 2 * beta.` }
    if (Math.abs(opt - 1 / 32) < 1e-4) return { pass: false, message: 'Exactly 1/32 is the even superposition untouched: the cost layer or the mixer is not reaching the circuit.' }
    return { pass: true, message: `Penalty QAOA gives the optimum ${(opt * 100).toFixed(1)}% of the time, below the 10% of a random guess on budget. Next, a mixer that never leaves the budget.` }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/XXPlusYYGate\s*\(/.test(code) || !/Statevector\s*\(\s*dicke/.test(code)) return { pass: false, message: 'The circuit still starts in every basket and mixes with RX. Start from Statevector(dicke()) and use XXPlusYYGate(2 * beta) on the ring pairs.' }
    const budget = num(stdout, /on budget ([\d.]+)/)
    const opt = num(stdout, /XY QAOA: optimum ([\d.]+)/)
    if (budget == null || budget < 0.9999) return { pass: false, message: `Every shot should meet the budget, and ${budget} of them do. Something in the circuit does not conserve the number held: X or RX gates, or a Hadamard.` }
    if (opt == null || opt <= 0.1) return { pass: false, message: `XY QAOA should beat the random 10%, and you got ${opt}. Check the cost layer sits between the Dicke state and the mixer.` }
    return { pass: true, message: `Every shot on budget, and the optimum ${(opt * 100).toFixed(1)}% of the time against 10% for random guessing. Last step: the cost, and noise.` }
  },

  ({ code: source, stdout, stderr, imageCount }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/count_ops\s*\(\s*\)/.test(code)) return { pass: false, message: 'cx_count still returns 0. Transpile the circuit and read count_ops()["cx"].' }
    if (!imageCount) return { pass: false, message: 'No chart was made. Make sure the plot runs.' }
    const all = num(stdout, /penalty circuit: (\d+) CNOTs all-to-all/)
    const line = num(stdout, /all-to-all, (\d+) on a line/)
    if (all !== 20) return { pass: false, message: `One penalty layer on five assets is 20 CNOTs, ten pairs at two each, and you counted ${all}.` }
    if (line == null || line <= all) return { pass: false, message: 'Routing onto a line should cost more CNOTs than all-to-all. Pass coupling_map=CouplingMap.from_line(N).' }
    const rows = [...stdout.matchAll(/p = ([\d.]+): optimum ([\d.]+), on budget ([\d.]+)/g)].map((m) => m.slice(1).map(Number))
    if (rows.length < 3) return { pass: false, message: 'Print a line for each of the three error rates.' }
    if (rows[0][2] < 0.999) return { pass: false, message: 'On perfect gates every shot should meet the budget.' }
    if (rows[2][2] > rows[0][2] - 0.05) return { pass: false, message: 'At 3% per CNOT noticeably fewer shots should meet the budget. Check the noise model is on every cx.' }
    return { pass: true, message: 'Project done. The circuit costs more once routed, and noise breaks the budget the mixer was meant to guarantee. On this market a few lines of classical code still win, and the checks above are how you would know if that ever changed.' }
  },
]
