// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/quantum-random-number-generator/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

export default [
  ({ code, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (!/\.h\s*\(\s*0/.test(code)) {
      return { pass: false, message: 'No Hadamard on qubit 0 yet. Add qc.h(0).' }
    }
    return { pass: true, message: 'Qubit 0 is in superposition. Now on to measurement.' }
  },

  ({ code, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (!/\.measure\s*\(/.test(code)) return { pass: false, message: 'Add a measurement: qc.measure(0, 0).' }
    const pcts = [...stdout.matchAll(/([\d.]+)%/g)].map((m) => parseFloat(m[1]))
    const balanced = pcts.length >= 2 && pcts.every((p) => p > 35 && p < 65)
    if (!balanced) return { pass: false, message: 'Not about 50/50 yet. Make sure both 0 and 1 show up.' }
    return { pass: true, message: 'A fair quantum coin. Each shot gives one random bit.' }
  },

  ({ code, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (!/\.h\s*\(/.test(code) || !/\.measure\s*\(/.test(code)) {
      return { pass: false, message: 'Apply H and measure to all qubits.' }
    }
    const m = stdout.match(/to\s+(\d+)\s*\(max possible/)
    if (!m || Number(m[1]) < 2) return { pass: false, message: 'Use 2 or more qubits so you get numbers bigger than 1.' }
    return { pass: true, message: `Making numbers up to ${m[1]}. Now check the spread.` }
  },

  ({ code, stderr, imageCount }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (!/plot_histogram/.test(code)) return { pass: false, message: 'Call plot_histogram(counts) to draw the spread.' }
    if (!imageCount) return { pass: false, message: 'No chart was made. Make sure plot_histogram runs.' }
    return { pass: true, message: 'The spread is even. Two steps left: repair a biased device, then make a fair die roll.' }
  },

  ({ code, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (/pass\s*#\s*TODO/.test(code)) return { pass: false, message: 'The extractor is still empty. Fill in the loop body.' }
    const m = stdout.match(/Extracted\s+P\(1\)\s*=\s*([\d.]+)/)
    if (!m) return { pass: false, message: 'No extracted bits yet. Make von_neumann return the kept bits.' }
    const p1 = parseFloat(m[1])
    if (p1 < 0.47 || p1 > 0.53) {
      return { pass: false, message: `Extracted P(1) = ${p1.toFixed(3)}, still not fair. Output one bit only for pairs whose two bits differ.` }
    }
    const t = stdout.match(/Throughput:.*?=\s*([\d.]+)%/)
    if (t && parseFloat(t[1]) > 30) {
      return { pass: false, message: 'More than 30% of the bits survived, so some matching pairs were kept. Discard 00 and 11.' }
    }
    return { pass: true, message: `A 35/65 device now gives fair bits, at ${t ? t[1] : 'about 23'}% of the raw rate. Every real QRNG makes this trade.` }
  },

  ({ code, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (!/Fair rejection/.test(stdout)) return { pass: false, message: 'fair is still empty. Build it from the draws below 6.' }
    if (!/<\s*limit|<\s*6|!=\s*6|not in \(6, 7\)/.test(code)) {
      return { pass: false, message: 'No rejection step yet. Skip the draws that land on 6 or 7 instead of folding them back with %.' }
    }
    const m = stdout.match(/Worst face ratio:\s*([\d.]+)/)
    if (!m) return { pass: false, message: 'Print the worst face ratio so the fairness can be checked.' }
    const ratio = parseFloat(m[1])
    if (ratio > 1.12) {
      return { pass: false, message: `Worst face ratio ${ratio.toFixed(3)}, still uneven. Make sure 6 and 7 are discarded, not remapped.` }
    }
    return { pass: true, message: 'Fair die rolls, and the output shows the modulo version was not fair. Project complete: you built a QRNG, repaired a biased one and used its bits correctly.' }
  },
]
