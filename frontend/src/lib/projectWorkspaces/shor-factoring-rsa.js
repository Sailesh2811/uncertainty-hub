// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/shor-factoring-rsa/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')

export default [
  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/pow\s*\(\s*a\s*,\s*r\s*\/\/\s*2/.test(code)) {
      return { pass: false, message: 'factors_from_order still has no half-order step. Compute half = pow(a, r // 2, N).' }
    }
    const rows = [...stdout.matchAll(/a\s*=\s*(\d+)\s+r\s*=\s*(\S+)/g)].map((m) => [Number(m[1]), m[2]])
    const seven = rows.find(([a]) => a === 7)
    if (!seven || seven[1] !== '4') return { pass: false, message: 'The order of 7 mod 15 is 4, and the survey does not say so. Check the loop in order().' }
    const counts = [...stdout.matchAll(/(\d+) of (\d+) bases give factors/g)].map((m) => [Number(m[1]), Number(m[2])])
    if (counts.length < 2) return { pass: false, message: 'Print the count line for both 15 and 21.' }
    if (counts[0][0] !== 6 || counts[0][1] !== 7) {
      return { pass: false, message: `For 15, 6 of the 7 coprime bases give factors, and you reported ${counts[0][0]} of ${counts[0][1]}. Both failures must be rejected: an odd order, and a half equal to N - 1.` }
    }
    if (counts[1][0] !== 6 || counts[1][1] !== 11) {
      return { pass: false, message: `For 21, 6 of the 11 coprime bases give factors, and you reported ${counts[1][0]} of ${counts[1][1]}.` }
    }
    return { pass: true, message: 'The reduction works, and it throws away one base of 15 and five of 21. Now build the circuit that finds r.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/pow\s*\(\s*a\s*,\s*2\s*\*\*\s*q/.test(code)) {
      return { pass: false, message: 'The ladder still uses a itself on every rung. Reduce the exponent first: b = pow(a, 2 ** q, N).' }
    }
    const lists = [...stdout.matchAll(/multipliers\s*\[([^\]]*)\]/g)].map((m) => m[1].split(',').map((v) => Number(v.trim())))
    if (lists.length < 2) return { pass: false, message: 'Print the multiplier list for both 15 and 21.' }
    const want15 = [7, 4, 1, 1, 1, 1, 1, 1]
    if (lists[0].length !== 8 || lists[0].some((v, i) => v !== want15[i])) {
      return { pass: false, message: `For 15 with base 7 the multipliers are 7, 4, 1, 1, 1, 1, 1, 1, and you printed ${lists[0].join(', ')}.` }
    }
    const trivials = [...stdout.matchAll(/(\d+) of (\d+) are the identity/g)].map((m) => Number(m[1]))
    if (trivials[0] !== 6) return { pass: false, message: `Six of the eight rungs for 15 are the identity, and you counted ${trivials[0]}.` }
    if (trivials[1] !== 0) return { pass: false, message: `None of the rungs for 21 with base 2 are the identity, and you counted ${trivials[1]}. The order 6 is divisible by no power of two.` }
    if (!/permutation matches y -> 7y mod 15:\s*True/.test(stdout)) {
      return { pass: false, message: 'The gate you built is not multiplication by 7 mod 15. Each column y needs its 1 in row (y * b) % N.' }
    }
    return { pass: true, message: 'The ladder is right, and six of its eight rungs for 15 vanish only because the order is already known. Now run the circuit.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/append\s*\(\s*qft_dagger/.test(code)) {
      return { pass: false, message: 'The counting register is never transformed. Add qc.append(qft_dagger(n), range(n)) after the ladder.' }
    }
    const m = stdout.match(/share of shots landing on them:\s*([\d.]+)/)
    if (!m) return { pass: false, message: 'Print the share of shots that land on the peaks.' }
    const share = Number(m[1])
    if (share < 0.99) {
      return { pass: false, message: `Only ${(share * 100).toFixed(1)}% of the shots land on 0, 64, 128 and 192, and it should be every one of them. A uniform spread near 1.6% means the inverse QFT is missing; anything else means the ladder is wrong.` }
    }
    const top = stdout.match(/most common outcomes:\s*\[([^\]]*)\]/)
    if (!top || !/\b64\b/.test(top[1]) || !/\b192\b/.test(top[1])) {
      return { pass: false, message: 'The four most common outcomes should be 0, 64, 128 and 192. Check the peak list you printed.' }
    }
    return { pass: true, message: 'Every shot lands on a peak, each about a quarter of the time. Now turn one of those integers into the period.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/def period_from_outcome/.test(code)) return { pass: false, message: 'Keep the period_from_outcome function; the checks below call it.' }
    const hit = stdout.match(/k = 192 gives r =\s*(\S+)/)
    const miss = stdout.match(/k = 128 gives r =\s*(\S+)/)
    const zero = stdout.match(/k =\s+0 gives r =\s*(\S+)/)
    if (!hit || hit[1] !== '4') return { pass: false, message: 'period_from_outcome does not return a period yet: the outcome 192 should give r = 4, because 192 over 256 is 3/4. Expand k over 2**n and test each convergent denominator.' }
    if (!miss || miss[1] !== 'None') return { pass: false, message: 'The outcome 128 gives the denominator 2, and 7 squared is 4 rather than 1, so it must come back as None. Do not accept a denominator that fails the check.' }
    if (!zero || zero[1] !== 'None') return { pass: false, message: 'The outcome 0 carries no period at all and must come back as None.' }
    const rates = [...stdout.matchAll(/one shot works ([\d.]+) of the time/g)].map((m) => Number(m[1]))
    if (rates.length < 2) return { pass: false, message: 'Print the success rate for both 15 and 21.' }
    if (Math.abs(rates[0] - 0.5) > 0.002) {
      return { pass: false, message: `For 15 with base 7 exactly half the outcomes carry the order, and you got ${rates[0].toFixed(4)}. If you got 1.0 you are searching multiples; if you got 0.25 you are counting only one peak.` }
    }
    if (Math.abs(rates[1] - 0.3229) > 0.002) {
      return { pass: false, message: `For 21 with base 2 the rate is 0.3229, and you got ${rates[1].toFixed(4)}.` }
    }
    const greedy = [...stdout.matchAll(/would claim ([\d.]+)/g)].map((m) => Number(m[1]))
    if (!greedy.length || greedy[0] < 0.999) {
      return { pass: false, message: 'The multiple search should claim 1.0000, which is the point: it succeeds even on the outcome 0.' }
    }
    return { pass: true, message: 'Half the shots for 15, a third for 21, and the flattering version claims all of them. One step left: what this costs on hardware.' }
  },

  ({ code: source, stdout, stderr, imageCount }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/add_quantum_error/.test(code)) {
      return { pass: false, message: 'The ladder-only noise model is still empty. Add the error to the work-register qubit pairs with add_quantum_error.' }
    }
    if (!imageCount) return { pass: false, message: 'No chart was made. Make sure the plot runs.' }
    const costs = [...stdout.matchAll(/:\s*(\d+) two-qubit gates/g)].map((m) => Number(m[1]))
    if (costs.length < 2) return { pass: false, message: 'Print the transpiled gate count for both 15 and 21.' }
    if (Math.abs(costs[0] - 540) > 60) return { pass: false, message: `Factoring 15 with base 7 transpiles to about 540 two-qubit gates, and you got ${costs[0]}. Check that the identity rungs are being skipped.` }
    if (costs[1] < costs[0] * 8) return { pass: false, message: `Factoring 21 should cost more than ten times as much as 15, because none of its rungs are the identity. You got ${costs[1]} against ${costs[0]}.` }
    const rows = [...stdout.matchAll(/p = ([\d.]+): whole circuit ([\d.]+) on peak, ([\d.]+) works\s*\|\s*ladder only ([\d.]+) on peak, ([\d.]+) works/g)]
    if (rows.length < 3) return { pass: false, message: 'Print a line for each of the three error rates.' }
    const worst = rows[rows.length - 1]
    if (Number(worst[2]) > 0.9) return { pass: false, message: `At 1% per gate the whole circuit should lose about a fifth of the peak mass, and you measured ${worst[2]}. Check that the error is on every qubit in the first model.` }
    if (Number(worst[4]) < 0.98) return { pass: false, message: `With the noise on the ladder alone the peaks should stay put, near 1.000, and you measured ${worst[4]}. Check that the error is only on work-register pairs.` }
    if (Number(worst[5]) > Number(rows[0][5]) - 0.05) return { pass: false, message: `The ladder-only run still recovers the period ${worst[5]} of the time, as often as a perfect device. The noise is not reaching the work register: add it to every ordered pair of work qubits.` }
    return { pass: true, message: 'Project done. The peaks survive a scrambled work register untouched and blur only when the transform is damaged, and factoring 21 costs fifteen times what factoring 15 does. That gap, not the algorithm, is what stands between here and RSA.' }
  },
]
