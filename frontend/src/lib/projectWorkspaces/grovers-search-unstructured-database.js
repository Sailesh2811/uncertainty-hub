// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/grovers-search-unstructured-database/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

export default [
  ({ code, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (!/\.h\s*\(/.test(code)) return { pass: false, message: 'Add Hadamards to every qubit: qc.h(range(N_QUBITS)).' }
    const m = stdout.match(/Distinct items seen:\s*(\d+)/)
    if (!m || Number(m[1]) < 6) return { pass: false, message: 'You should see close to all 8 items. Make sure every qubit gets a Hadamard.' }
    return { pass: true, message: 'The whole database is in superposition. Now mark the target.' }
  },

  ({ code, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (!/oracle\s*\(\s*qc\s*\)/.test(code)) return { pass: false, message: 'Call oracle(qc) where the TODO is.' }
    if (!/marked/.test(stdout)) return { pass: false, message: 'No marked item. The target amplitude should be negative.' }
    return { pass: true, message: 'The target amplitude is negative and every probability is still 0.125. Measuring now would find nothing. Next, amplify it.' }
  },

  ({ code, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (!/oracle\s*\(\s*qc\s*\)/.test(code) || !/diffuser\s*\(\s*qc\s*\)/.test(code)) {
      return { pass: false, message: 'Run both oracle(qc) and diffuser(qc).' }
    }
    const m = stdout.match(/probability:\s*([\d.]+)%/)
    if (!m || parseFloat(m[1]) < 40) return { pass: false, message: 'Target probability should rise well above 12.5%. Check the order: oracle then diffuser.' }
    return { pass: true, message: `Target is up to ${m[1]}% after one iteration. Now find the best number of iterations.` }
  },

  ({ code, stdout, stderr, imageCount }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (!/plot_histogram/.test(code)) return { pass: false, message: 'Call plot_histogram(counts) to draw the result.' }
    if (!imageCount) return { pass: false, message: 'No chart was made. Make sure plot_histogram runs.' }
    const m = stdout.match(/found in\s*([\d.]+)%/)
    if (!m || parseFloat(m[1]) < 85) return { pass: false, message: 'The target should come up in about 94.5% of shots. Check that the loop runs oracle then diffuser the printed number of times.' }
    return { pass: true, message: `Search complete: the target came up in ${m[1]}% of shots after 2 iterations. Try the challenges in Go further.` }
  },
]
