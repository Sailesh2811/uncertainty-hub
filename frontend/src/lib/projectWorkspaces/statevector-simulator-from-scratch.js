// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/statevector-simulator-from-scratch/brief
// serves it to accounts that have the project, and ../projectWorkspaces.js
// merges the two.
//
// Each check reads the lines the step's program prints. Amplitudes are printed
// as "+0.7071+0.0000i|10>", one per nonzero entry, qubit 0 on the left. Each
// check also looks for the step's function in the live code (comment lines
// removed, because the starters carry their hints as comments), so a program
// that only prints the expected lines does not pass.

const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const near = (v, want, tol) => v !== null && Number.isFinite(v) && Math.abs(v - want) <= tol
const failed = (stderr) => stderr && stderr.trim() && /Error|Traceback/.test(stderr)
const R = Math.SQRT1_2
const live = (code) => (code ?? '').split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const defines = (code, name) => new RegExp(`^def ${name}\\(`, 'm').test(code)
/** A message when one of the named functions is missing from the live code, else null. */
const missingDef = (code, names) => {
  const gone = names.find((name) => !defines(code, name))
  return gone ? { pass: false, message: `Keep the function ${gone} defined: the check reads what it computes.` } : null
}

/** The text after `prefix` on its line, or null. */
const lineAfter = (stdout, prefix) => {
  const line = stdout.split('\n').find((l) => l.startsWith(prefix))
  return line === undefined ? null : line.slice(prefix.length)
}

/** Amplitudes in printed order: [[re, im], ...]. */
const amps = (text) => [...(text ?? '').matchAll(/([+-]\d+\.\d+)([+-]\d+\.\d+)i/g)].map((m) => [+m[1], +m[2]])

/** Labelled amplitudes: { '10': [re, im], ... }. */
const labelled = (text) => Object.fromEntries(
  [...(text ?? '').matchAll(/([+-]\d+\.\d+)([+-]\d+\.\d+)i\|([01]+)>/g)].map((m) => [m[3], [+m[1], +m[2]]]),
)

/** True when `got` has exactly the labels of `want`, each amplitude within 1e-3. */
const sameState = (got, want) => {
  const keys = Object.keys(want)
  if (Object.keys(got).length !== keys.length) return false
  return keys.every((k) => got[k] && near(got[k][0], want[k][0], 1e-3) && near(got[k][1], want[k][1], 1e-3))
}

const sameAmps = (got, want) => got.length === want.length
  && want.every(([re, im], i) => near(got[i][0], re, 1e-3) && near(got[i][1], im, 1e-3))

/** Counts printed as a Python dict: { '00': 503, ... }. */
const counts = (text) => Object.fromEntries([...(text ?? '').matchAll(/'([01]+)': (\d+)/g)].map((m) => [m[1], +m[2]]))

export default [
  ({ code: source, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    const gone = missingDef(code, ['zero', 'norm'])
    if (gone) return gone
    const rows = [...stdout.matchAll(/n = (\d): (\d+) amplitudes, psi\[0\] = (-?\d+), norm = ([\d.]+)/g)]
      .map((m) => ({ n: +m[1], len: +m[2], first: +m[3], norm: +m[4] }))
    if (rows.length !== 4) return { pass: false, message: 'Print one line for each of n = 1, 2, 3 and 4.' }
    for (const r of rows) {
      if (r.len !== 2 ** r.n) return { pass: false, message: `For n = ${r.n} the state has ${r.len} amplitudes; it should have 2 ** ${r.n} = ${2 ** r.n}. Make the array with np.zeros(2 ** n, dtype=complex).` }
      if (r.first !== 1) return { pass: false, message: 'The first amplitude should be 1, because the state starts as |0...0>. Set psi[0] = 1.' }
    }
    if (rows.some((r) => !near(r.norm, 1, 1e-4))) return { pass: false, message: 'The norm of |0...0> should be 1.0000. Write norm: np.sqrt(np.sum(np.abs(psi) ** 2)).' }
    if (!near(num(stdout, /\(\|0> \+ \|1>\)\/sqrt\(2\) has norm ([\d.]+)/), 1, 1e-4)) return { pass: false, message: 'The norm of (|0> + |1>)/sqrt(2) should be 1.0000.' }
    if (!near(num(stdout, /0\.8i\|1> has norm ([\d.]+)/), 1, 1e-4)) return { pass: false, message: 'The norm of 0.6|0> + 0.8i|1> should be 1.0000: square the size of each amplitude with np.abs before adding, so 0.36 + 0.64 = 1.' }
    if (!near(num(stdout, /^\|0> \+ \|1> has norm ([\d.]+)/m), Math.SQRT2, 1e-3)) return { pass: false, message: 'The norm of |0> + |1> should be 1.4142, the square root of 2.' }
    return { pass: true, message: 'A state of n qubits is 2 ** n complex numbers whose squared sizes add to 1. |0> + |1> has norm 1.4142, so it needs dividing by sqrt(2). Next, gates.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    const gone = missingDef(code, ['apply'])
    if (gone) return gone
    const want = {
      'X|0>  =': [[0, 0], [1, 0]],
      'H|0>  =': [[R, 0], [R, 0]],
      'HH|0> =': [[1, 0], [0, 0]],
      'ZH|0> =': [[R, 0], [-R, 0]],
      'SH|0> =': [[R, 0], [0, R]],
    }
    if (!sameAmps(amps(lineAfter(stdout, 'X|0>  =')), want['X|0>  ='])) return { pass: false, message: 'X|0> should be |1>, that is 0 and 1. Write apply: return gate @ psi.' }
    if (!sameAmps(amps(lineAfter(stdout, 'H|0>  =')), want['H|0>  ='])) return { pass: false, message: 'H|0> should be 0.7071 and 0.7071. Write H with rows [r, r] and [r, -r].' }
    if (!sameAmps(amps(lineAfter(stdout, 'HH|0> =')), want['HH|0> ='])) return { pass: false, message: 'H twice should give |0> back. Check the minus sign in the second row of H.' }
    if (!sameAmps(amps(lineAfter(stdout, 'ZH|0> =')), want['ZH|0> ='])) return { pass: false, message: 'ZH|0> should be 0.7071 and -0.7071.' }
    if (!sameAmps(amps(lineAfter(stdout, 'SH|0> =')), want['SH|0> ='])) return { pass: false, message: 'SH|0> should be 0.7071 and 0.7071i. Write S with rows [1, 0] and [0, 1j].' }
    if ((stdout.match(/is unitary: True/g) ?? []).length !== 4) return { pass: false, message: 'All four gates should be unitary. Check the entries of H and S.' }
    if (!/def apply[\s\S]*?return[^\n]*(@|dot|matmul)/.test(code)) return { pass: false, message: 'apply should multiply the gate into the state: return gate @ psi.' }
    return { pass: true, message: 'Gates are 2 by 2 matrices and applying one is a matrix times a vector. Z and S change only the phase of |1>, which no measurement of this one qubit can see yet. Next, a gate on one qubit of many.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const gone = missingDef(live(source), ['lift'])
    if (gone) return gone
    if (!/shape of lift\(H, 1, 3\): \(8, 8\)/.test(stdout)) return { pass: false, message: 'lift(H, 1, 3) should be an 8 by 8 matrix: start from [[1]] and kron once per qubit.' }
    const x0 = labelled(lineAfter(stdout, 'X on qubit 0 of |00>:'))
    if (sameState(x0, { '01': [1, 0] })) return { pass: false, message: 'X on qubit 0 gave |01>, the opposite order. Here qubit 0 is the leftmost factor, so kron with the gate when q == k, going q = 0, 1, 2 from the left.' }
    if (!sameState(x0, { '10': [1, 0] })) return { pass: false, message: 'X on qubit 0 of |00> should give |10>. Kron with the gate when q == k and with I2 otherwise.' }
    if (!sameState(labelled(lineAfter(stdout, 'X on qubit 1 of |00>:')), { '01': [1, 0] })) return { pass: false, message: 'X on qubit 1 of |00> should give |01>.' }
    if (!sameState(labelled(lineAfter(stdout, 'H on qubit 2 of |000>:')), { '000': [R, 0], '001': [R, 0] })) return { pass: false, message: 'H on qubit 2 of |000> should give 0.7071 on |000> and on |001>.' }
    if (!/equals np\.kron\(X, H\): True/.test(stdout)) return { pass: false, message: 'Two lifted gates on different qubits should multiply to np.kron(X, H).' }
    if (!/index 4, our label 100, Qiskit's label 001/.test(stdout)) return { pass: false, message: 'X on qubit 0 of 3 should land on index 4, label 100 here and 001 in Qiskit.' }
    return { pass: true, message: 'One gate on qubit k is I (x) ... (x) gate (x) ... (x) I. Here qubit 0 is the leftmost bit, so X on qubit 0 of 3 gives |100>; Qiskit writes qubit 0 on the right and prints 001. Next, a gate on two qubits.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const gone = missingDef(live(source), ['cnot'])
    if (gone) return gone
    const table = { '00': '00', '01': '01', '10': '11', '11': '10' }
    for (const [from, to] of Object.entries(table)) {
      if (!sameState(labelled(lineAfter(stdout, `CNOT|${from}> =`)), { [to]: [1, 0] })) {
        return { pass: false, message: `CNOT|${from}> should be |${to}>. The control is qubit 0, the left bit: when it is 1, the right bit flips. So the last two rows of the matrix are [0, 0, 0, 1] and [0, 0, 1, 0].` }
      }
    }
    if (!/cnot\(0, 1, 2\) equals the 4 by 4: True/.test(stdout)) return { pass: false, message: 'cnot(0, 1, 2) should equal your 4 by 4 CNOT.' }
    if (!sameState(labelled(lineAfter(stdout, 'cnot(1, 0, 2) on |01>:')), { 11: [1, 0] })) return { pass: false, message: 'cnot(1, 0, 2) on |01> should give |11>: qubit 1 is 1, so qubit 0 flips. In cnot, if bits[c] == "1", flip bits[t].' }
    if (!sameState(labelled(lineAfter(stdout, 'cnot(0, 2, 3) on |100>:')), { 101: [1, 0] })) return { pass: false, message: 'cnot(0, 2, 3) on |100> should give |101>.' }
    if (!sameState(labelled(lineAfter(stdout, 'Bell pair:')), { '00': [R, 0], 11: [R, 0] })) return { pass: false, message: 'The Bell pair should be 0.7071 on |00> and on |11>.' }
    return { pass: true, message: 'H then CNOT makes (|00> + |11>)/sqrt(2), a state that is not a tensor product of two one-qubit states. Next, measure it.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const gone = missingDef(live(source), ['probs', 'sample'])
    if (gone) return gone
    const p = ['00', '01', '10', '11'].map((l) => num(stdout, new RegExp(`P\\(${l}\\) = ([\\d.]+)`)))
    if (!near(p[0], 0.5, 1e-4) || !near(p[1], 0, 1e-4) || !near(p[2], 0, 1e-4) || !near(p[3], 0.5, 1e-4)) {
      return { pass: false, message: `The probabilities are ${p.join(', ')}; they should be 0.5, 0, 0, 0.5. Write probs: np.abs(psi) ** 2.` }
    }
    const bell = counts(lineAfter(stdout, 'Bell pair, 1000 shots:'))
    const total = Object.values(bell).reduce((a, b) => a + b, 0)
    if (total !== 1000) return { pass: false, message: 'Print the counts of 1000 shots.' }
    if (Object.keys(bell).some((k) => k !== '00' && k !== '11') || !/only 00 and 11: True/.test(stdout)) return { pass: false, message: 'A Bell pair should only ever give 00 or 11.' }
    if (!near(bell['00'] ?? 0, 500, 60)) return { pass: false, message: `00 came up ${bell['00'] ?? 0} times in 1000; it should be near 500.` }
    const tilted = counts(lineAfter(stdout, '0.6|0> + 0.8i|1>, 1000 shots:'))
    if (!near(tilted['1'] ?? 0, 640, 60)) return { pass: false, message: `0.6|0> + 0.8i|1> gave 1 in ${tilted['1'] ?? 0} of 1000 shots; it should be near 640, because |0.8i| squared is 0.64.` }
    return { pass: true, message: `${bell['00']} times 00 and ${bell['11']} times 11, never 01 or 10: the two qubits always agree. The i in 0.8i does not change the odds, only the size of the amplitude does. Next, run a whole circuit.` }
  },

  ({ code: source, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    const gone = missingDef(code, ['run'])
    if (gone) return gone
    if (!/def run[\s\S]*?psi = [^\n]*(@|dot|matmul)/.test(code)) return { pass: false, message: 'In run, multiply each gate matrix into the state: psi = M @ psi.' }
    if (!sameState(labelled(lineAfter(stdout, 'Bell:')), { '00': [R, 0], 11: [R, 0] })) return { pass: false, message: 'run should turn H on 0 then CX from 0 to 1 into the Bell pair. Build M for each gate, then psi = M @ psi.' }
    if (!sameState(labelled(lineAfter(stdout, 'GHZ:')), { '000': [R, 0], 111: [R, 0] })) return { pass: false, message: 'GHZ should be 0.7071 on |000> and on |111>. Apply the gates in the order of the list.' }
    if (!/equals \(\|000> \+ \|111>\)\/sqrt\(2\): True/.test(stdout)) return { pass: false, message: 'The GHZ state should equal the expected array.' }
    const ghz = counts(lineAfter(stdout, 'GHZ, 1000 shots:'))
    if (Object.keys(ghz).some((k) => k !== '000' && k !== '111') || !near(ghz['000'] ?? 0, 500, 60)) return { pass: false, message: 'GHZ should give only 000 and 111, about half each.' }
    return { pass: true, message: `Three qubits that always agree: ${ghz['000']} times 000, ${ghz['111']} times 111. That is a working simulator. Last step, check it against a hand calculation and count its cost.` }
  },

  ({ code: source, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const gone = missingDef(live(source), ['run', 'memory'])
    if (gone) return gone
    const gap = num(stdout, /hand calculation = ([\d.e+-]+)/)
    if (gap === null || gap > 1e-9) return { pass: false, message: `The largest gap is ${gap}; it should be about 1e-16, rounding only. Write gap = np.max(np.abs(psi - expected)).` }
    const want = { 10: 16384, 20: 16777216, 30: 17179869184, 40: 17592186044416 }
    for (const [n, bytes] of Object.entries(want)) {
      const got = num(stdout.replace(/,/g, ''), new RegExp(`n = ${n}: (\\d+) bytes`))
      if (got !== bytes) return { pass: false, message: `memory(${n}) is ${got}; it should be 16 * 2 ** ${n} = ${bytes.toLocaleString('en-US')} bytes.` }
    }
    if (num(stdout, /fits in 16 GiB: (\d+)/) !== 30) return { pass: false, message: 'The largest state that fits in 16 GiB should be n = 30.' }
    return { pass: true, message: 'Project done. Your simulator agrees with the hand calculation to 1e-16, and you can see why nobody simulates 50 qubits this way: every extra qubit doubles the memory, from 16 KiB at 10 qubits to 16 GiB at 30 and 16 TiB at 40.' }
  },
]
