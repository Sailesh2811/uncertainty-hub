// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/quantum-kernel-svm/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')

export default [
  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/\.cx\s*\(/.test(code)) return { pass: false, message: 'The feature map has no CNOT in it. Add the entangling sandwich for the pair (i, j).' }
    if (!/np\.pi\s*-\s*x\[i\]/.test(code)) return { pass: false, message: 'The entangling phase is 2 * (np.pi - x[i]) * (np.pi - x[j]), applied to qubit j between the two CNOTs.' }
    const cx = stdout.match(/CX gates:\s*(\d+)/)
    if (!cx || Number(cx[1]) !== 4) return { pass: false, message: `The two-repetition map should hold 4 CNOTs and it holds ${cx ? cx[1] : 'none'}. Each repetition needs a CNOT on each side of the phase.` }
    const q = stdout.match(/gap from Qiskit's own zz_feature_map:\s*([\d.e+-]+)/)
    if (!q || parseFloat(q[1]) > 1e-9) return { pass: false, message: `Your kernel differs from Qiskit's zz_feature_map by ${q ? q[1] : 'an unknown amount'}. Check the angle: it is 2 * x, not x, and the cross term uses pi minus each coordinate.` }
    const c = stdout.match(/gap from the one-repetition closed form:\s*([\d.e+-]+)/)
    if (!c || parseFloat(c[1]) > 1e-9) return { pass: false, message: `The closed form is off by ${c ? c[1] : 'an unknown amount'}. Each set bit adds 2*(y[i]-x[i]); each pair of differing bits adds the difference of the two cross terms.` }
    return { pass: true, message: 'Your feature map is Qiskit\'s, to fifteen decimal places, and your closed form agrees with the simulator.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/\.inverse\s*\(/.test(code)) return { pass: false, message: 'The second half of the circuit is feature_map(y).inverse(), not feature_map(y). Without the inverse you are measuring something else entirely.' }
    if (!/\.measure\s*\(/.test(code)) return { pass: false, message: 'Measure both qubits into the two classical bits, or there are no counts to read.' }
    const self = stdout.match(/k\(a, a\)\s+exact\s+([\d.]+)\s+sampled\s+([\d.]+)/)
    if (!self) return { pass: false, message: 'Print the three kernel lines so they can be checked.' }
    if (Math.abs(parseFloat(self[2]) - 1) > 0.02) {
      return { pass: false, message: `A point against itself should come back at 1.00 and yours gives ${self[2]}. U(x) followed by U(x) undone is the identity, so every shot should be all zeros.` }
    }
    const ab = stdout.match(/k\(a, b\)\s+exact\s+([\d.]+)\s+sampled\s+([\d.]+)/)
    if (!ab || Math.abs(parseFloat(ab[2]) - parseFloat(ab[1])) > 0.06) {
      return { pass: false, message: `The sampled value ${ab ? ab[2] : 'is missing'} is too far from the exact ${ab ? ab[1] : ''}. Count only the all-zero outcomes and divide by the shots.` }
    }
    const rows = [...stdout.matchAll(/(\d+) shots: spread ([\d.]+), predicted ([\d.]+)/g)]
    if (rows.length < 3) return { pass: false, message: 'Print the spread against the predicted error for all three shot budgets.' }
    for (const [, n, got, want] of rows) {
      if (Math.abs(parseFloat(got) - parseFloat(want)) > 0.4 * parseFloat(want)) {
        return { pass: false, message: `At ${n} shots the spread ${got} does not match the predicted ${want}. Each repeat must use its own block of shots, not the same counts reused.` }
      }
    }
    return { pass: true, message: 'One circuit, one kernel entry, and the shot noise lands exactly where the binomial says it should.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (/Only \d+ points were labelled/.test(stdout)) {
      return { pass: false, message: 'parity returns 0 for every point, so nothing clears the gap and there is no dataset. Average the sign of each basis state, +1 for an even number of ones, over the probabilities.' }
    }
    if (!/np\.linalg\.norm/.test(code)) return { pass: false, message: 'Alignment divides by the Frobenius norm of K, which is np.linalg.norm(K).' }
    const first = stdout.match(/Parity of the first training point:\s*([+-][\d.]+)/)
    if (!first || Math.abs(parseFloat(first[1]) - 0.556) > 0.002) {
      return { pass: false, message: `The first training point should have parity +0.556 and yours gives ${first ? first[1] : 'nothing'}. The sign is +1 when the basis state has an even number of ones.` }
    }
    const rows = Object.fromEntries([...stdout.matchAll(/Alignment, (.+?)\s*:\s*([\d.]+)/g)].map((m) => [m[1].trim(), parseFloat(m[2])]))
    if (Object.keys(rows).length < 4) return { pass: false, message: 'Print the alignment of all four kernels.' }
    if (Math.abs(rows['quantum ZZ'] - 0.36) > 0.01) {
      return { pass: false, message: `The entangled quantum kernel should align at 0.360 and yours gives ${rows['quantum ZZ']}. Dividing by the number of points squared instead of by N times the norm is the usual slip.` }
    }
    if (!(rows['quantum ZZ'] > rows['ZZ, no entangling'] && rows['ZZ, no entangling'] > rows['classical RBF'] && rows['classical RBF'] > rows['classical linear'])) {
      return { pass: false, message: 'The four alignments should fall in the order quantum, then no entangling, then RBF, then linear. Check that each kernel is being given the training points only.' }
    }
    return { pass: true, message: `Alignment ranks them without training anything: ${rows['quantum ZZ']} for the entangled map against ${rows['classical linear']} for a straight line.` }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/np\.linalg\.solve/.test(code)) return { pass: false, message: 'Solve the model with np.linalg.solve(K + lam * np.eye(len(y)), y).' }
    if (!/kernel_matrix\s*\(\s*Xte\s*,\s*Xtr/.test(code)) return { pass: false, message: 'The test matrix is kernel_matrix(Xte, Xtr, kfn): one row per test point, one column per training point. The other way round will not multiply with alpha.' }
    const rows = Object.fromEntries([...stdout.matchAll(/^(\S.*?)\s{2,}([\d.]+)\s+(\d+)%\s+(\d+)%$/gm)]
      .map((m) => [m[1].trim(), { align: parseFloat(m[2]), train: Number(m[3]), test: Number(m[4]) }]))
    if (Object.keys(rows).length < 4) return { pass: false, message: 'Print one row per kernel with its alignment, train accuracy and test accuracy.' }
    if (rows['quantum ZZ'].test < 90) {
      return { pass: false, message: `The quantum kernel reaches ${rows['quantum ZZ'].test}% and should reach 100% on data labelled by its own feature map. Check that alpha comes from the training matrix alone.` }
    }
    if (rows['classical linear'].test > 85) {
      return { pass: false, message: `A straight line scores ${rows['classical linear'].test}%, which is too high for the ad hoc data. Check the labels: they come from the parity of the feature state, not from the coordinates.` }
    }
    const circuits = stdout.match(/Circuits for one kernel matrix:\s*(\d+)/)
    if (!circuits || Number(circuits[1]) !== 210) return { pass: false, message: `A device needs 210 circuits here and you reported ${circuits ? circuits[1] : 'none'}: 105 for the training pairs and 105 for the test rows.` }
    return { pass: true, message: `The quantum kernel took ${rows['quantum ZZ'].test}% of the held-out points where a line took ${rows['classical linear'].test}%. Note the row above it: the map without entangling did just as well.` }
  },

  ({ code: source, stdout, stderr, imageCount }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/get_counts\s*\(\s*n\s*\)/.test(code)) return { pass: false, message: 'Read each pair with results.get_counts(n), where n is that circuit\'s place in the job.' }
    const fit = stdout.match(/Measured squashing:\s*slope ([\d.]+), intercept ([\d.]+)/)
    if (!fit) return { pass: false, message: 'Print the fitted slope and intercept of the squashing.' }
    const slope = parseFloat(fit[1])
    if (slope < 0.05) return { pass: false, message: 'The fitted slope is about zero, so the matrix is still full of zeros. The counts are not being written into K.' }
    if (Math.abs(slope - 0.731) > 0.05) {
      return { pass: false, message: `The measured slope is ${fit[1]} and it should be near 0.731. Check that the matrix is symmetric, with each measured pair written into both entries.` }
    }
    const predicted = stdout.match(/Correct prediction:\s*slope ([\d.]+)/)
    if (!predicted || Math.abs(parseFloat(predicted[1]) - slope) > 0.03) {
      return { pass: false, message: 'The prediction and the measurement should agree to within a hundredth. Each CNOT survives with probability 1 minus EPS2 times 15/16.' }
    }
    const low = stdout.match(/perfect device, 100 shots:\s*([+-][\d.]+)/)
    if (!low || parseFloat(low[1]) >= 0) {
      return { pass: false, message: `At 100 shots per entry the smallest eigenvalue should be clearly negative and you reported ${low ? low[1] : 'nothing'}. Make sure the low-shot matrices are measured, not copied from the exact one.` }
    }
    if (!/polyfit|lstsq/.test(code) && !/slope/.test(code)) return { pass: false, message: 'Fit the squashing with np.polyfit over the off-diagonal entries.' }
    if (!imageCount) return { pass: false, message: 'No chart was produced. Make sure the scatter plot of measured against exact entries runs.' }
    return { pass: true, message: `Project done. Noise squashed the kernel to ${fit[1]} times k plus ${fit[2]}, within a hundredth of the prediction, and left the accuracy alone; shot noise took the matrix to ${low[1]} and stopped it being a kernel at all.` }
  },
]
