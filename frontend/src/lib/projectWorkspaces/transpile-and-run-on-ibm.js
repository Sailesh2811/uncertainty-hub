// The checks for one project's code track, one per step in order. The brief
// itself (prose, steps, starter code and solutions) is not in the bundle:
// /api/projects/transpile-and-run-on-ibm/brief serves it to accounts that
// have the project, and ../projectWorkspaces.js merges the two.

const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const near = (a, b, tol) => a !== null && Math.abs(a - b) <= tol
const failed = (stderr) => stderr && stderr.trim() && !/non-interactive|UserWarning/.test(stderr)

export default [
  ({ stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const dH = num(stdout, /H: max \|U - V\| = [\d.]+, distance up to global phase = ([\d.e+-]+)/)
    const dR = num(stdout, /random: max \|U - V\| = [\d.]+, distance up to global phase = ([\d.e+-]+)/)
    if (dH === null || dR === null) return { pass: false, message: 'Print the distance up to global phase for H and for the random unitary.' }
    if (dH > 1e-9) return { pass: false, message: `The rebuilt H is ${dH} away from H. Write zyz: divide U by the square root of its determinant, then read theta, phi and lam off a and b.` }
    if (dR > 1e-9) return { pass: false, message: `H works, but the random unitary is ${dR} away. Check the signs: phi = angle(b) - angle(a), lam = -angle(a) - angle(b).` }
    const gap = num(stdout, /random: max \|U - V\| = ([\d.]+)/)
    return {
      pass: true,
      message: `Both rebuilt to within rounding. For the random unitary the matrices still differ by ${gap} entry by entry: that is a global phase, which no measurement can see. Next, the whole circuit.`,
    }
  },

  ({ stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const count = (k) => num(stdout, new RegExp(`\\b${k} = (\\d+)`))
    if (count('h') === null) return { pass: false, message: 'Print the basis gate counts.' }
    if (count('h') > 0 || count('cp') > 0) return { pass: false, message: 'There is still an h or a cp in the output. to_basis must replace each one with rz, sx and cx.' }
    if (count('cx') !== 5) return { pass: false, message: `There are ${count('cx')} cx gates; there should be 5: three for the fan-out and two for the controlled phase.` }
    if (count('sx') !== 1 || count('rz') !== 5) return { pass: false, message: `Expected 1 sx and 5 rz, got ${count('sx')} and ${count('rz')}. h is rz(pi/2), sx, rz(pi/2).` }
    const d = num(stdout, /distance up to global phase = ([\d.e+-]+)/)
    if (d === null || d > 1e-9) return { pass: false, message: `The rewritten circuit is ${d} away from the original. Check the angles in the cp rule: t/2 on a, then -t/2 and t/2 on b.` }
    return { pass: true, message: 'Five CNOTs, one sx and five rz, and the same unitary up to a global phase. On an Eagle chip each cx becomes one ECR plus one-qubit gates. Now put it on the chip.' }
  },

  ({ stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const row = (name) => {
      const m = stdout.match(new RegExp(`${name}: swaps = (\\d+), cnots = (\\d+), on non-neighbours = (\\d+)`))
      return m ? { swaps: +m[1], cnots: +m[2], bad: +m[3] } : null
    }
    const line = row('line'); const hub = row('hub1')
    if (!line || !hub) return { pass: false, message: 'Print the line and hub1 reports.' }
    if (line.bad || hub.bad) return { pass: false, message: `${line.bad + hub.bad} gates sit on qubits that are not coupled. The router must insert SWAPs until the two qubits of each cx are neighbours.` }
    if (line.swaps !== 4 || line.cnots !== 17) return { pass: false, message: `The line layout gave ${line.swaps} swaps and ${line.cnots} CNOTs; the greedy router gives 4 and 17. Move the control one step along the path each time, and update both qubits' places.` }
    if (hub.swaps !== 1 || hub.cnots !== 8) return { pass: false, message: `hub1 gave ${hub.swaps} swaps; it should need exactly 1.` }
    return { pass: true, message: 'The line needs 4 SWAPs and 17 CNOTs, the hub 1 SWAP and 8. No layout can do with none: q0, q1 and q3 form a triangle, and a heavy hex lattice has no triangles. Next, what those CNOTs cost.' }
  },

  ({ stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const esp = (name) => num(stdout, new RegExp(`${name}: esp = ([\\d.]+)`))
    const succ = (name) => num(stdout, new RegExp(`${name}: esp = [\\d.]+, predicted P\\(0000\\) \\+ P\\(1111\\) = ([\\d.]+)`))
    if (esp('hub7') === null) return { pass: false, message: 'Print the three layout lines.' }
    if (esp('hub7') >= 0.999) return { pass: false, message: 'The estimate is 1. Write esp: multiply (1 - error) over every cx, the cube over every swap, and (1 - mean readout error) over the final qubits.' }
    if (!near(esp('line'), 0.8345, 2e-4) || !near(esp('hub1'), 0.8805, 2e-4) || !near(esp('hub7'), 0.8879, 2e-4)) {
      return { pass: false, message: `The estimates are ${esp('line')}, ${esp('hub1')} and ${esp('hub7')}; they should be 0.8345, 0.8805 and 0.8879. A SWAP counts as three cx on its edge.` }
    }
    const s = succ('hub7')
    if (s === null || s > 0.93) return { pass: false, message: `The simulated success for hub7 is ${s}, which is readout loss only. Write depolarize_pair so each cx adds its error.` }
    if (!near(succ('line'), 0.8643, 5e-4) || !near(s, 0.8985, 5e-4)) return { pass: false, message: `The simulation gives ${succ('line')} and ${s}; it should give 0.8643 and 0.8985. The channel is (1 - p) rho plus p/15 of each of the fifteen Paulis.` }
    return { pass: true, message: 'hub7 wins, 0.8985 against 0.8947 for hub1 with the same single SWAP, because its edges are quieter. The simulation sits above the estimate: a Z error on a GHZ state flips a sign the counts never see. Next, the readout.' }
  },

  ({ stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    if (/columns of A sum to 1: False/.test(stdout)) return { pass: false, message: 'A column of the confusion matrix does not add to 1. Each 2 x 2 block is [[1 - P(1|0), P(0|1)], [P(1|0), 1 - P(0|1)]].' }
    const m = stdout.match(/measured = ([\d.]+), mitigated = ([\d.]+)\s*\n.*TVD to ideal: measured = ([\d.]+), mitigated = ([\d.]+)/)
    if (!m) return { pass: false, message: 'Print the success and the TVD lines.' }
    const [sm, sf, tm, tf] = m.slice(1).map(Number)
    if (Math.abs(sf - sm) < 1e-4) return { pass: false, message: 'Mitigation changed nothing. Build the confusion matrix from READOUT, then solve A x = freqs.' }
    if (!near(sf, 0.942, 1e-3) || !near(tf, 0.058, 1e-3)) return { pass: false, message: `Mitigated success ${sf} and TVD ${tf}; they should be 0.9420 and 0.0580. Check the Kronecker order: q3 is the leftmost factor.` }
    return { pass: true, message: `The TVD to the ideal halved, from ${tm} to ${tf}. What is left is gate error, which no readout correction can reach. Last, judge the run.` }
  },

  ({ stdout, stderr, imageCount }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const z = num(stdout, /success: predicted [\d.]+, measured [\d.]+, sigma [\d.]+, z = ([+-]?[\d.]+)/)
    if (z === null) return { pass: false, message: 'Print the success line.' }
    if (z === 0) return { pass: false, message: 'Every z is 0. Write z_score: sigma = sqrt(p (1 - p) / shots), z = (f - p) / sigma.' }
    if (!near(z, -3.92, 0.05)) return { pass: false, message: `The success z is ${z}; it should be about -3.92.` }
    const out = num(stdout, /outcomes outside 3 sigma: (\d+)/)
    if (out !== 1) return { pass: false, message: `${out} outcomes are outside the bands; there should be 1 (1000). Use the absolute value of z.` }
    if (!/worse than the calibration predicts/.test(stdout)) return { pass: false, message: 'The verdict should say the run is worse than the calibration predicts.' }
    if (!imageCount) return { pass: false, message: 'Chart the prediction against the run with plt.bar.' }
    return { pass: true, message: 'Project done. The run lost about four standard deviations more than the calibration predicted. That is the usual finding: calibrations drift, and the model leaves out idle decoherence and crosstalk. Read the last step to send it to a real chip.' }
  },
]
