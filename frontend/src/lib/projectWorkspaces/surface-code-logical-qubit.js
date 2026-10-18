// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/surface-code-logical-qubit/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }

export default [
  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const rows = [...stdout.matchAll(/d=(\d): (\d+) data, (\d+) Z-checks, (\d+) X-checks, (\d+) ancilla, clashing pairs (\d+)/g)]
    if (rows.length < 3) return { pass: false, message: 'Print one line for d = 3, 5 and 7.' }
    const want = { 3: [9, 4, 4, 8], 5: [25, 12, 12, 24], 7: [49, 24, 24, 48] }
    for (const r of rows) {
      const d = r[1]
      const got = [Number(r[2]), Number(r[3]), Number(r[4]), Number(r[5])]
      if (!want[d]) continue
      if (got[1] === 0) return { pass: false, message: `No Z checks at d = ${d}. Build the interior faces where r + c is even, then the weight-2 caps.` }
      if (got[1] !== want[d][1] || got[2] !== want[d][2]) {
        return { pass: false, message: `At d = ${d} there should be ${want[d][1]} Z checks and ${want[d][2]} X checks; you have ${got[1]} and ${got[2]}. Check the ranges on the weight-2 caps.` }
      }
      if (got[3] !== want[d][3]) return { pass: false, message: `At d = ${d} the two families should total ${want[d][3]} checks, one per ancilla, for ${d * d} data qubits.` }
      if (Number(r[6]) !== 0) return { pass: false, message: `At d = ${d}, ${r[6]} pairs of checks share an odd number of qubits, so they do not commute and cannot be measured together. The caps are on the wrong edges or the wrong parity.` }
    }
    const lone = stdout.match(/d=5 lone qubits: (\d+), columns \[([^\]]*)\]/)
    if (!lone) return { pass: false, message: 'Print the count of qubits owned by exactly one Z check at d = 5, and which columns they sit in.' }
    if (Number(lone[1]) !== 10 || lone[2].replace(/\s/g, '') !== '0,4') {
      return { pass: false, message: `Expected 10 lone qubits at d = 5, in columns 0 and 4; got ${lone[1]} in columns ${lone[2]}. Those two columns are the open boundaries.` }
    }
    return { pass: true, message: 'A real code: 49 qubits for one logical qubit at d = 5, every check commuting with every other, and two open columns. Now read a syndrome.' }
  },

  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const rows = [...stdout.matchAll(/d=(\d): distance (\d+), chain \[([^\]]*)\], checks lit (\d+)/g)]
    if (rows.length < 3) return { pass: false, message: 'Print a distance for d = 3, 5 and 7.' }
    for (const r of rows) {
      const d = Number(r[1])
      const dist = Number(r[2])
      if (dist === 0) return { pass: false, message: 'shortest_logical returned an empty chain. Start the search at the checks that touch the left boundary.' }
      if (dist < d) return { pass: false, message: `A chain of weight ${dist} at d = ${d} would mean the distance is below ${d}. Every crossing chain needs at least one qubit in each of the ${d} columns, so the search has gone wrong.` }
      if (dist > d) return { pass: false, message: `The lightest crossing chain at d = ${d} has weight ${d}, not ${dist}. Remember to count the two boundary qubits at the ends.` }
      if (Number(r[4]) !== 0) return { pass: false, message: `The crossing chain at d = ${d} lights ${r[4]} checks, so it is not a silent one. A chain lights only its ends, and both ends must be on an open boundary.` }
    }
    const loud = stdout.match(/d=5 single errors lighting one check: (\d+), two checks: (\d+), none: (\d+)/)
    if (!loud) return { pass: false, message: 'Print how many single errors light one check, two checks and none, at d = 5.' }
    if (Number(loud[3]) !== 0) return { pass: false, message: 'Some single error lights no check at all, which cannot happen: every data qubit is owned by at least one Z check.' }
    if (Number(loud[1]) !== 10 || Number(loud[2]) !== 15) {
      return { pass: false, message: `Expected 10 single errors lighting one check and 15 lighting two; got ${loud[1]} and ${loud[2]}.` }
    }
    return { pass: true, message: 'Distance found by search, not assumed: d = 3, 5 and 7 each need exactly d errors to cross unseen. Now write the decoder.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/max_weight_matching/.test(code)) return { pass: false, message: 'Use networkx.max_weight_matching to pair the defects.' }
    const rows = [...stdout.matchAll(/d=(\d): (\d+) sets of (\d+) errors, still lit (\d+), logical errors (\d+)/g)]
    if (rows.length < 2) return { pass: false, message: 'Print the exhaustive result for d = 3 and d = 5.' }
    const counts = { 3: 9, 5: 300 }
    for (const r of rows) {
      if (Number(r[2]) !== counts[r[1]]) return { pass: false, message: `At d = ${r[1]} there are ${counts[r[1]]} error sets of that size, not ${r[2]}.` }
      if (Number(r[4]) !== 0) return { pass: false, message: `At d = ${r[1]}, ${r[4]} residuals still light a check, so the correction does not match the syndrome. Each matched pair contributes the qubits on its route.` }
      if (Number(r[5]) !== 0) return { pass: false, message: `At d = ${r[1]} the decoder lost ${r[5]} of the ${r[2]} cases, and a distance-${r[1]} code must correct every one of them. A common cause is matching every defect to another defect: some of them belong on the boundary.` }
    }
    const fails = [...stdout.matchAll(/d=(\d): (\d+) errors, correction weight (\d+), residual weight (\d+), logical error (\w+)/g)]
    if (fails.length < 3) return { pass: false, message: 'Print the half-chain result for d = 3, 5 and 7.' }
    for (const f of fails) {
      const d = Number(f[1])
      if (Number(f[4]) !== d) return { pass: false, message: `At d = ${d} the half chain plus its correction should leave a residual of weight ${d}, the logical operator; it left ${f[4]}.` }
      if (f[5] !== 'True') return { pass: false, message: `At d = ${d} half a crossing chain should defeat the decoder. Check logical_flipped: Z_L is column 0.` }
    }
    return { pass: true, message: 'Every set of (d-1)/2 errors corrected, and exactly (d+1)/2 needed to break it. That is the distance, proved rather than quoted. Now measure the threshold.' }
  },

  ({ stdout, stderr, imageCount }) => {
    const curves = {}
    for (const m of stdout.matchAll(/d=(\d): ([\d.e+\- ]+)/g)) {
      curves[m[1]] = m[2].trim().split(/\s+/).map(Number)
    }
    if (!curves['3'] || !curves['5']) return { pass: false, message: 'Print a row of rates for d = 3 and d = 5.' }
    if (curves['3'].every((v) => v === 0)) return { pass: false, message: 'Every rate is zero, so logical_error_rate never counted a failure. It still returns the placeholder.' }
    // The stderr check sits below the zero test on purpose: an all-zero
    // run makes matplotlib warn about the log axis, and that warning
    // must not hide what is actually missing.
    if (stderr && stderr.trim() && !/UserWarning/.test(stderr)) return { pass: false, message: 'Fix the error above first.' }
    if (!(curves['3'][0] > 3e-4 && curves['3'][0] < 6e-3)) {
      return { pass: false, message: `At p = 1% the d = 3 rate should be around one in a thousand; you have ${curves['3'][0]}. Each qubit flips independently with probability p, and a failure is a residual that crosses.` }
    }
    if (!(curves['5'][1] < curves['3'][1])) {
      return { pass: false, message: 'At p = 2%, well below the crossing, d = 5 should beat d = 3. It does not, so the decoder or the failure test is wrong.' }
    }
    if (!(curves['5'].at(-1) > curves['3'].at(-1))) {
      return { pass: false, message: 'At p = 16%, above the crossing, d = 5 should be worse than d = 3. That reversal is the threshold, and without it the sweep has not found one.' }
    }
    const lam = num(stdout, /Lambda from d=3 to d=5 at p=2%:\s*([\d.]+)/)
    const high = num(stdout, /Lambda from d=3 to d=5 at p=16%:\s*([\d.]+)/)
    if (lam === null || high === null) return { pass: false, message: 'Print Lambda at p = 2% and at p = 16%.' }
    if (lam < 2) return { pass: false, message: `Lambda at p = 2% came out ${lam}; it should be around 3.5. Buy more trials at the low rates, where failures are rare.` }
    if (high > 1.1) return { pass: false, message: `Lambda at p = 16% came out ${high}; above the crossing it should be below 1.` }
    if (!imageCount) return { pass: false, message: 'Plot both curves on a log y axis.' }
    return { pass: true, message: `Lambda is about ${lam.toFixed(1)} at p = 2% and about ${high.toFixed(1)} at p = 16%: the same code, the same decoder, and distance goes from an asset to a liability. Last step: pay for reading the syndrome.` }
  },

  ({ code: source, stdout, stderr }) => {
    // The code check comes first here: the starter leaves circuit as
    // None, so the traceback would otherwise hide what is missing.
    const code = live(source)
    if (!/stim\.Circuit\.generated/.test(code)) return { pass: false, message: 'Build the circuit with stim.Circuit.generated, and pass distance=d, rounds=d and the three noise arguments.' }
    if (!/rotated_memory_z/.test(code)) return { pass: false, message: 'Use the rotated_memory_z experiment, the same code the Lab draws.' }
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const rows = [...stdout.matchAll(/P=([\d.]+) d=(\d): (\d+) detectors, (\d+) logical errors in (\d+) shots, rate ([\d.e+-]+)/g)]
    if (rows.length < 4) return { pass: false, message: 'Print a line for each of the two noise levels at d = 3 and d = 5.' }
    const at = (p, d) => rows.find((r) => Math.abs(Number(r[1]) - p) < 1e-9 && Number(r[2]) === d)
    const d3 = at(0.001, 3)
    const d5 = at(0.001, 5)
    if (!d3 || !d5) return { pass: false, message: 'Print both distances at P = 0.001.' }
    if (Number(d3[3]) !== 24) return { pass: false, message: `A distance-3 memory over 3 rounds has 24 detectors; the circuit reports ${d3[3]}. Pass rounds=d.` }
    if (Number(d5[3]) !== 120) return { pass: false, message: `A distance-5 memory over 5 rounds has 120 detectors; the circuit reports ${d5[3]}.` }
    const r3 = Number(d3[6])
    if (!(r3 > 2e-4 && r3 < 1e-2)) return { pass: false, message: `The d = 3 rate at P = 0.001 came out ${r3}. Near 0.5 means the matching is not using the observable flips; near 0 means no noise reached the circuit.` }
    if (!(Number(d5[6]) <= r3)) return { pass: false, message: 'At P = 0.001, well below the circuit-level threshold, d = 5 must beat d = 3.' }
    const lam = num(stdout, /P=0\.003: Lambda from d=3 to d=5 is ([\d.]+)/)
    if (lam === null) return { pass: false, message: 'Print Lambda at each noise level.' }
    if (lam < 1.5) return { pass: false, message: `Lambda at P = 0.003 came out ${lam}; a working circuit-level decoder gets around 3 here.` }
    return { pass: true, message: `Project done. At 0.3% gate error the real circuit gives Lambda about ${lam.toFixed(1)}, the same suppression the friendly model needed a physical rate near 2% to reach. Paying for syndrome extraction costs you roughly a factor of seven in p, and that gap is what every hardware roadmap is chasing.` }
  },
]
