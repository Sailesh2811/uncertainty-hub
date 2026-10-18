// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/bb84-quantum-key-distribution/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')

export default [
  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/if\s+bob_basis\s*==\s*["']X["']/.test(code)) return { pass: false, message: 'Let Bob measure in his basis: apply H when bob_basis == "X".' }
    if (!/match\s+\(bit 1, X\/X\):\s*1/.test(stdout) || !/match\s+\(bit 0, Z\/Z\):\s*0/.test(stdout)) {
      return { pass: false, message: 'With matching bases Bob should read the exact bit (1 then 0).' }
    }
    const m = stdout.match(/Bob read 1 in (\d+)\/100/)
    if (!m || +m[1] < 25 || +m[1] > 75) return { pass: false, message: 'With different bases Bob should read 1 about half the time.' }
    return { pass: true, message: `Matching bases agree every time, and different bases gave 1 in ${m[1]} of 100. Now run the full protocol.` }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/a_bases\s*\[\s*i\s*\]\s*==\s*b_bases\s*\[\s*i\s*\]/.test(code)) {
      return { pass: false, message: 'Sift by keeping only positions where the bases match.' }
    }
    const m = stdout.match(/QBER\s*=\s*([\d.]+)%/)
    if (!m) return { pass: false, message: 'Print the sifted key length and QBER.' }
    if (parseFloat(m[1]) > 2) return { pass: false, message: `QBER is ${m[1]}%, too high for a clean channel. Check the sifting.` }
    return { pass: true, message: `Clean channel: QBER ${m[1]}%. Now add an eavesdropper.` }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/EVE\s*=\s*True/.test(code)) return { pass: false, message: 'Keep EVE = True for this step.' }
    const m = stdout.match(/QBER\s*=\s*([\d.]+)%/)
    if (!m) return { pass: false, message: 'Print the QBER after sifting.' }
    if (parseFloat(m[1]) < 12) return { pass: false, message: `QBER is only ${m[1]}%. With Eve on every qubit it should be near 25%. Check that Eve re-sends in her basis.` }
    return { pass: true, message: `QBER rose to ${m[1]}%: Eve's wrong-basis guesses disturbed the qubits. One step left.` }
  },

  ({ code: source, stdout, stderr, imageCount }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/plt\.bar\s*\(/.test(code)) return { pass: false, message: 'Bar-chart the two QBER values with plt.bar(...).' }
    if (!/plt\.axhline\s*\(/.test(code)) return { pass: false, message: 'Draw the 11% abort line with plt.axhline(...).' }
    if (!imageCount) return { pass: false, message: 'No chart was made. Make sure the plot runs.' }
    if (!/No Eve: keep/.test(stdout) || !/With Eve: abort/.test(stdout)) return { pass: false, message: 'The clean run should say keep and the eavesdropped run abort. Check the two runs.' }
    return { pass: true, message: 'Project done. The clean channel gives a key, and Eve is caught by the errors she leaves.' }
  },
]
