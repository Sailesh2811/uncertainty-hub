// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/bell-state-entanglement-chsh/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

export default [
  ({ code, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (!/\.cx\s*\(/.test(code)) return { pass: false, message: 'Add the CNOT: qc.cx(0, 1).' }
    const has00 = /['"]00['"]/.test(stdout)
    const has11 = /['"]11['"]/.test(stdout)
    const hasSplit = /['"]01['"]/.test(stdout) || /['"]10['"]/.test(stdout)
    if (!has00 || !has11 || hasSplit) {
      return { pass: false, message: 'You should see only 00 and 11. Check the H and CNOT.' }
    }
    return { pass: true, message: 'Entangled. The two qubits always agree.' }
  },

  ({ code, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (!/\.x\s*\(\s*1/.test(code)) return { pass: false, message: 'Add qc.x(1) after the CNOT.' }
    const has01 = /['"]01['"]/.test(stdout)
    const has10 = /['"]10['"]/.test(stdout)
    const hasSame = /['"]00['"]/.test(stdout) || /['"]11['"]/.test(stdout)
    if (!has01 || !has10 || hasSame) {
      return { pass: false, message: 'You should see only 01 and 10 now. Check the X gate.' }
    }
    return { pass: true, message: 'Anti-correlated. The qubits always disagree now.' }
  },

  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const m = stdout.match(/S\s*=\s*(-?[\d.]+)/)
    if (!m) return { pass: false, message: 'Print the CHSH score so it can be checked.' }
    const s = Math.abs(parseFloat(m[1]))
    if (s <= 2.1) return { pass: false, message: `Score is ${m[1]}, not clearly above 2. Change the angles to beat the classical limit.` }
    return { pass: true, message: `Score ${m[1]}. No plan agreed in advance can score above 2, so these correlations need entanglement.` }
  },
]
