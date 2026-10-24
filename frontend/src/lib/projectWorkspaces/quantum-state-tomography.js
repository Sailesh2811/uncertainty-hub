// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/quantum-state-tomography/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const triple = (stdout, re) => { const m = stdout.match(re); return m ? [m[1], m[2], m[3]].map(Number) : null }

export default [
  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const b = triple(stdout, /^bloch = \((-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\)/m)
    if (!b || b.every((v) => v === 0)) return { pass: false, message: 'The Bloch vector is (0, 0, 0). Write expectation: the real part of np.trace(rho @ P).' }
    if (Math.abs(b[0] - 0.6124) > 1e-3 || Math.abs(b[1] - 0.6124) > 1e-3 || Math.abs(b[2] - 0.5) > 1e-3) {
      return { pass: false, message: `The Bloch vector is (${b.join(', ')}); it should be (0.6124, 0.6124, 0.5000). Check the trace: Tr(rho P), not Tr(P).` }
    }
    const diff = num(stdout, /max \|rho - target\| = ([\d.e+-]+)/)
    if (diff === null || diff > 1e-9) return { pass: false, message: 'The rebuilt rho does not equal the target. from_expectations should return (I + <X>X + <Y>Y + <Z>Z) / 2.' }
    if (num(stdout, /purity = ([\d.]+)/) !== 1) return { pass: false, message: 'A pure state has purity 1.0000. Check from_expectations.' }
    return { pass: true, message: 'Three numbers rebuilt the whole state, and Z alone (P(0) = 0.75) could not have told you the phase. Next, measure them.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    const b = triple(stdout, /estimated bloch = \((-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\)/)
    if (!b || b.every((v) => v === 0)) return { pass: false, message: 'Every expectation is 0. Write expectation_from_counts: (N0 - N1) / (N0 + N1).' }
    if (!/\.h\s*\(/.test(code)) return { pass: false, message: 'Rotate before measuring: h(0) turns an X measurement into a Z measurement.' }
    if (Math.abs(b[0] - 0.6124) > 0.06) return { pass: false, message: `<X> came out ${b[0]}; it should be near 0.61. For X, apply h(0) before the measurement.` }
    if (b[1] < -0.4) return { pass: false, message: `<Y> came out ${b[1]}, the right size with the wrong sign. The Y rotation is sdg then h; s then h measures -Y.` }
    if (Math.abs(b[1] - 0.6124) > 0.06) return { pass: false, message: `<Y> came out ${b[1]}; it should be near 0.61. For Y, apply sdg(0) and then h(0).` }
    if (Math.abs(b[2] - 0.5) > 0.06) return { pass: false, message: `<Z> came out ${b[2]}; it should be near 0.50. A Z measurement needs no rotation.` }
    const F = num(stdout, /fidelity = ([\d.]+)/)
    if (F === null || F < 0.97) return { pass: false, message: `The fidelity is ${F}; with 4,000 shots it should be above 0.97.` }
    return { pass: true, message: `Fidelity ${F.toFixed(4)} from 12,000 shots. Each expectation is off by about 0.016, one over the square root of the shots. Now two qubits.` }
  },

  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const big = stdout.match(/large expectations: (\{.*\})/)
    if (!big || !/'XX'/.test(big[1])) return { pass: false, message: 'No correlations found. Write expectation: each shot adds +n or -n by the parity of the 1s where the label is not I.' }
    if (/'YY': 1\.0/.test(big[1])) return { pass: false, message: '<YY> came out +1; for Phi+ it is -1. Check the sign: (-1) to the number of 1s.' }
    if (!/'XX': 1\.0/.test(big[1]) || !/'YY': -1\.0/.test(big[1]) || !/'ZZ': 1\.0/.test(big[1])) return { pass: false, message: 'Phi+ should show <XX> = 1, <YY> = -1 and <ZZ> = 1.' }
    const F = num(stdout, /fidelity = ([\d.]+)/)
    if (F === null || F < 0.97) return { pass: false, message: `The fidelity is ${F}. Write linear_inversion: add value * kron(PAULI[label[0]], PAULI[label[1]]) and divide by 4.` }
    const minEig = num(stdout, /min eigenvalue = ([+-]?[\d.]+)/)
    if (minEig === null) return { pass: false, message: 'Print the smallest eigenvalue of rho.' }
    return {
      pass: true,
      message: minEig < 0
        ? `Fidelity ${F.toFixed(4)}, and a smallest eigenvalue of ${minEig}. A real state has no negative eigenvalues, so this estimate is not a state. That is the next step.`
        : `Fidelity ${F.toFixed(4)}. This run happened to give no negative eigenvalue; most do. Next, make the estimate physical.`,
    }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    const eigs = stdout.match(/physical eigenvalues:\s+(.+)/)
    const vals = eigs ? eigs[1].trim().split(/\s+/).map(Number) : []
    if (vals.length !== 4) return { pass: false, message: 'Print the four eigenvalues of the physical estimate.' }
    if (Math.min(...vals) < -1e-3) return { pass: false, message: `An eigenvalue is still ${Math.min(...vals)}. make_physical must set every negative eigenvalue to 0 and share its weight over the rest.` }
    if (Math.abs(vals.reduce((a, v) => a + v, 0) - 1) > 2e-3) return { pass: false, message: 'The eigenvalues no longer add to 1. Add a / (i + 1) to every eigenvalue you kept.' }
    if (!/eigh\s*\(/.test(code)) return { pass: false, message: 'Use np.linalg.eigh to get the eigenvalues and eigenvectors.' }
    const raw = num(stdout, /raw fidelity = ([\d.]+)/)
    const phys = num(stdout, /physical fidelity = ([\d.]+)/)
    if (raw === null || phys === null || phys > raw || phys < 0.95) return { pass: false, message: `The physical fidelity is ${phys}; it should sit a little below the raw ${raw}, near 0.99.` }
    const rows = [...stdout.matchAll(/^\s*(\d+)\s+([\d.]+)\s*$/gm)].map((m) => ({ shots: +m[1], d: +m[2] }))
    if (rows.length < 4 || rows.some((r) => r.d <= 0)) return { pass: false, message: 'The trace distances are 0. Write trace_distance: half the sum of the absolute eigenvalues of a - b.' }
    if (rows.some((r, i) => i > 0 && r.d >= rows[i - 1].d)) return { pass: false, message: 'The error should fall as the shots rise. Check that each run uses its own seed.' }
    const ratio = rows[0].d / rows.at(-1).d
    if (ratio < 4 || ratio > 14) return { pass: false, message: `64 times the shots made the error ${ratio.toFixed(1)} times smaller. Shot noise predicts about 8, the square root of 64.` }
    return { pass: true, message: `A physical state at last, and 64 times the shots cut the error by ${ratio.toFixed(1)}, close to the square root of 64. Last step: a noisy device.` }
  },

  ({ stdout, stderr, imageCount }) => {
    if (stderr && stderr.trim() && !/non-interactive/.test(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const noisy = stdout.match(/noisy: fidelity = ([\d.]+), model = ([\d.]+)/)
    const fixed = stdout.match(/mitigated: fidelity = ([\d.]+), model = ([\d.]+)/)
    if (!noisy || !fixed) return { pass: false, message: 'Print the noisy and the mitigated lines.' }
    const [Fn, Mn] = [noisy[1], noisy[2]].map(Number)
    const [Fm, Mm] = [fixed[1], fixed[2]].map(Number)
    if (Math.abs(Mn - 0.8994) > 1e-3 || Math.abs(Mm - 0.985) > 1e-3) return { pass: false, message: `The model gives ${Mn} and ${Mm}; it should give 0.8994 and 0.9850. Each of XX, YY, ZZ shrinks by (1 - LAM)(1 - 2r)^2.` }
    if (Math.abs(Fn - Mn) > 0.02) return { pass: false, message: `The noisy fidelity ${Fn} is far from the model's ${Mn}. Check that the noise model is attached to the simulator.` }
    if (Fm < Fn + 0.05) return { pass: false, message: `Mitigation moved the fidelity from ${Fn} to only ${Fm}. Divide each expectation by (1 - 2r) to the power of its weight.` }
    if (Math.abs(Fm - Mm) > 0.02) return { pass: false, message: `The mitigated fidelity ${Fm} should land near ${Mm}. Use the readout error R, not the CNOT error.` }
    if (!imageCount) return { pass: false, message: 'Chart the four fidelities with plt.bar.' }
    return { pass: true, message: `Project done. The device gives ${Fn}, the model predicted ${Mn}; undoing the readout error recovers ${Fm}. What is left is the CNOT's own error, which no readout trick can remove.` }
  },
]
