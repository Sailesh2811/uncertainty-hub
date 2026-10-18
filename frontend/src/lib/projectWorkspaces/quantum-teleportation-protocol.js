// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/quantum-teleportation-protocol/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')

export default [
  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/\.h\s*\(\s*1/.test(code) || !/\.cx\s*\(\s*1\s*,\s*2/.test(code)) {
      return { pass: false, message: 'Build the Bell pair: qc.h(1) then qc.cx(1, 2).' }
    }
    if (!/P\(0\)=0\.500/.test(stdout)) return { pass: false, message: 'q2 should read 0 half the time once it is half of a Bell pair. Check the two gates.' }
    return { pass: true, message: 'The Bell pair is shared: q2 alone is a fair coin. Next, Alice measures.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/\.cx\s*\(\s*0\s*,\s*1/.test(code) || !/\.h\s*\(\s*0/.test(code)) {
      return { pass: false, message: 'Rotate into the Bell basis: qc.cx(0, 1) then qc.h(0).' }
    }
    if (!/bits Alice will send to Bob:\s*2/.test(stdout)) return { pass: false, message: 'Measure q0 into bit 0 and q1 into bit 1: two classical bits.' }
    return { pass: true, message: 'Alice has her two bits, m0 and m1. Next, Bob uses them.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/if_test/.test(code)) return { pass: false, message: 'Add the conditional corrections with qc.if_test(...).' }
    if (!/\.x\s*\(\s*2/.test(code) || !/\.z\s*\(\s*2/.test(code)) {
      return { pass: false, message: 'Bob needs both an X and a Z correction on q2.' }
    }
    if (!/Has conditional ops:\s*True/.test(stdout)) return { pass: false, message: 'The corrections are not conditioned on the bits yet.' }
    return { pass: true, message: 'Bob\'s corrections are in. One step left: check that the state arrived.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/ry\s*\(\s*-\s*THETA\s*,\s*2/.test(code)) return { pass: false, message: 'Undo the preparation on q2 with qc.ry(-THETA, 2) before measuring it.' }
    const m = stdout.match(/\(([\d.]+)%\)/)
    if (!m) return { pass: false, message: 'Measure q2 into bit 2 with qc.measure(2, 2).' }
    if (parseFloat(m[1]) < 99) return { pass: false, message: 'q2 should read 0 in every shot. Check the corrections: X for bit 1, then Z for bit 0.' }
    return { pass: true, message: 'Project done. q2 reads 0 every time, so Bob holds the exact state, and Alice is left with only two bits.' }
  },
]
