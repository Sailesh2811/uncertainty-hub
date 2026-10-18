// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/error-mitigation-zne-pec/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const near = (a, b, tol) => a !== null && Math.abs(a - b) <= tol

export default [
  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const ideal = num(stdout, /Ideal\s+<Z0Z1> = ([+-][\d.]+)/)
    const gates = num(stdout, /Gate noise <Z0Z1> = ([+-][\d.]+)/)
    const dev = num(stdout, /Device\s+<Z0Z1> = ([+-][\d.]+)/)
    const diff = num(stdout, /difference ([\d.e+-]+)/)
    if (ideal === null || gates === null || dev === null) return { pass: false, message: 'Print the ideal, gate-noise and device lines.' }
    if (!near(ideal, 0.70711, 2e-5)) return { pass: false, message: `The ideal value should be +0.70711 (cos pi/4); you printed ${ideal}. Do not change the circuit or run().` }
    if (near(gates, ideal, 1e-5)) return { pass: false, message: 'Gate noise changed nothing: depolarize_1q and depolarize_2q still return rho unchanged.' }
    if (near(gates, 0.57917, 3e-4) || (!near(gates, 0.58281, 2e-5) && diff !== null && diff > 1e-3 && diff < 0.02)) {
      return { pass: false, message: `Gate noise gives ${gates}, Aer gives 0.58281. If you weighted each Pauli by p/3, that is a Pauli-error channel: depolarizing keeps 1 - 3p/4 and adds p/4 per Pauli.` }
    }
    if (!near(gates, 0.58281, 2e-5)) return { pass: false, message: `Gate noise should give +0.58281; you have ${gates}. Check both channels against their docstrings.` }
    if (near(dev, gates, 1e-5)) return { pass: false, message: 'Readout changed nothing: read_out still returns probs unchanged.' }
    if (!near(dev, 0.51497, 2e-5)) return { pass: false, message: `With readout the device should give +0.51497, which is 0.8836 times the gate-noise value; you have ${dev}.` }
    if (diff === null || diff > 1e-9) return { pass: false, message: 'Your gate-noise value should agree with Aer to about 1e-16. Check the depolarizing channels.' }
    return { pass: true, message: `Your device matches Aer${diff === 0 ? ' exactly' : ` to ${diff.toExponential(0)}`}. Noise took 0.192 off the answer, 0.124 from gates and 0.068 from readout. Next, amplify the gate noise on purpose.` }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const rows = [...stdout.matchAll(/lambda = (\d): +(\d+) gates +ideal ([+-][\d.]+) +device ([+-][\d.]+)/g)]
      .map((m) => ({ s: Number(m[1]), n: Number(m[2]), ideal: parseFloat(m[3]), dev: parseFloat(m[4]) }))
    if (rows.length < 4) return { pass: false, message: 'Print one line for lambda = 1, 3, 5 and 7.' }
    const want = { 1: 0.51497, 3: 0.34981, 5: 0.23759, 7: 0.16136 }
    for (const r of rows) {
      if (r.n !== 12 * r.s) return { pass: false, message: `At lambda = ${r.s} the folded circuit should have ${12 * r.s} gates; yours has ${r.n}. fold() must append inverse(ops) + ops (scale - 1) / 2 times.` }
      if (!near(r.ideal, 0.70711, 2e-5)) return { pass: false, message: `At lambda = ${r.s} the ideal value changed to ${r.ideal}. U dagger must reverse the order of the gates and negate every RY angle, or the fold is not the identity.` }
      if (!near(r.dev, want[r.s], 2e-5)) return { pass: false, message: `At lambda = ${r.s} the device should read +${want[r.s].toFixed(5)}; you have ${r.dev}.` }
    }
    if (!/reversed\(|\[::-1\]|\.reverse\(\)/.test(live(source))) {
      return { pass: false, message: 'The numbers match, but inverse() must reverse the order of the gates: (AB)^dagger = B^dagger A^dagger. On this circuit the wrong order happens to give the same values; on most circuits it does not.' }
    }
    return { pass: true, message: 'The ideal value held at 0.70711 while the device decayed to 0.161: the noise axis, with the answer you want at lambda = 0. Next, extrapolate.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    const w = stdout.match(/Richardson weights: ([+-][\d.]+) ([+-][\d.]+) ([+-][\d.]+)/)
    if (!w) return { pass: false, message: 'Print the Richardson weights.' }
    const ws = w.slice(1, 4).map(parseFloat)
    if (!near(ws[0], 1.875, 1e-4) || !near(ws[1], -1.25, 1e-4) || !near(ws[2], 0.375, 1e-4)) {
      return { pass: false, message: `The weights for lambda = 1, 3, 5 are 15/8, -5/4, 3/8; you have ${ws.join(', ')}. Each is a product over the other points of x_j / (x_j - x_i).` }
    }
    const w4 = stdout.match(/weights at 1, 3, 5, 7: ([+-][\d.]+) ([+-][\d.]+) ([+-][\d.]+) ([+-][\d.]+)/)
    if (!w4) return { pass: false, message: 'Print the Richardson weights for 1, 3, 5, 7 as well.' }
    const want4 = [2.1875, -2.1875, 1.3125, -0.3125]
    if (w4.slice(1, 5).some((v, i) => !near(parseFloat(v), want4[i], 1e-4))) {
      return { pass: false, message: `For 1, 3, 5, 7 the weights are +2.1875 -2.1875 +1.3125 -0.3125; you have ${w4.slice(1, 5).join(' ')}. With three points a sign error in x_j / (x_j - x_i) cancels out; with four it shows.` }
    }
    const rows = {}
    for (const m of stdout.matchAll(/^(linear|richardson|exp)\s+(raw|corrected)\s+([+-][\d.]+)\s+([\d.]+)/gm)) {
      rows[`${m[1]} ${m[2]}`] = { bias: parseFloat(m[3]), spread: parseFloat(m[4]) }
    }
    if (Object.keys(rows).length < 6) return { pass: false, message: 'Print the bias and spread for all three models, raw and corrected.' }
    const want = {
      'linear corrected': -0.0558, 'richardson corrected': -0.0084, 'exp corrected': 0.0001,
      'linear raw': -0.1316, 'richardson raw': -0.0897, 'exp raw': -0.0823,
    }
    if (near(rows['linear corrected'].bias, rows['exp corrected'].bias, 1e-6)) return { pass: false, message: 'Every model gives the same answer: extrapolate() still returns the first value. Write all three branches.' }
    for (const [k, b] of Object.entries(want)) {
      if (!near(rows[k].bias, b, 3e-4)) return { pass: false, message: `${k}: the bias should be ${b >= 0 ? '+' : ''}${b.toFixed(4)}; you have ${rows[k].bias}. Check that branch of extrapolate().` }
    }
    if (!(rows['richardson corrected'].spread > rows['linear corrected'].spread * 1.5)) return { pass: false, message: 'Richardson should spread much more than the line: its weights amplify shot noise. Check the trial loop is unchanged.' }
    if (!/polyfit/.test(code)) return { pass: false, message: 'Use np.polyfit for the linear and exponential fits.' }
    return { pass: true, message: `Richardson with calibration: bias ${rows['richardson corrected'].bias}, spread ${rows['richardson corrected'].spread}, against bias -0.1921 for no mitigation. Without calibration no fit gets close, because readout does not fold. Next, cancel the noise instead of extrapolating it.` }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const w1 = stdout.match(/1-qubit weights: I ([+-][\d.]+)\s+X ([+-][\d.]+)/)
    const w2 = stdout.match(/2-qubit weights: II ([+-][\d.]+)\s+each of the 15 others ([+-][\d.]+)/)
    if (!w1 || !w2) return { pass: false, message: 'Print the 1-qubit and 2-qubit weights.' }
    if (parseFloat(w1[2]) === 0 && parseFloat(w2[2]) === 0) return { pass: false, message: 'The weights are still the identity. Solve qI + 3q = 1 and qI - q = 1/(1-p).' }
    if (!near(parseFloat(w1[1]), 1.00301, 2e-5) || !near(parseFloat(w1[2]), -0.00100, 2e-5)) return { pass: false, message: `For p1 = 0.004 the 1-qubit weights are I +1.00301 and X, Y, Z -0.00100 each; you have ${w1[1]} and ${w1[2]}.` }
    if (!near(parseFloat(w2[1]), 1.02899, 2e-5) || !near(parseFloat(w2[2]), -0.00193, 2e-5)) return { pass: false, message: `For p2 = 0.03 the 2-qubit weights are II +1.02899 and -0.00193 for each other Pauli; you have ${w2[1]} and ${w2[2]}.` }
    const g = num(stdout, /circuit = ([\d.]+)/)
    if (!near(g, 1.4539, 2e-4)) return { pass: false, message: `gamma for the circuit should be 1.00602^6 x 1.05799^6 = 1.4539; you have ${g}. gamma_of multiplies sum|q| over every gate.` }
    const ex = num(stdout, /Exact PEC mean = ([+-][\d.]+)/)
    if (!near(ex, 0.70711, 2e-5)) return { pass: false, message: `The exact PEC mean should equal the ideal +0.70711; you have ${ex}. The quasi-probabilities do not invert the channel.` }
    const pm = stdout.match(/PEC sampled\s+= ([+-][\d.]+) \+- ([\d.]+)/)
    if (!pm) return { pass: false, message: 'Print the sampled PEC estimate with its error.' }
    const est = parseFloat(pm[1])
    const err = parseFloat(pm[2])
    if (near(est, 0.51497 / 0.8836 * 1.4539, 0.03) && err > 0) return { pass: false, message: 'The estimate is gamma times the noisy value: no Paulis were inserted. Rebuild sampled gate by gate and draw a term after each gate.' }
    if (!(err > 0.004 && err < 0.02) || Math.abs(est - 0.70711) > 4 * err) return { pass: false, message: `PEC gave ${est} +- ${err}, more than four error bars from 0.70711. Check the sign bookkeeping: multiply by np.sign of the drawn weight.` }
    if (!/sign\s*\*=/.test(live(source))) {
      return { pass: false, message: 'Multiply sign by the sign of each drawn weight (sign *= np.sign(w[k])). Here the negative weights are small enough that leaving it out hides inside the error bar, but the estimator is then biased.' }
    }
    return { pass: true, message: `PEC: ${est} +- ${err}, unbiased, with 6000 circuits of 5 shots. Next, break its model and price a deeper circuit.` }
  },

  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const bias = (name) => num(stdout, new RegExp(`ZNE ${name}\\s+bias ([+-][\\d.]+)`))
    const pec = num(stdout, /PEC depolarizing model bias ([+-][\d.]+)/)
    if (!near(bias('exp'), -0.0344, 3e-4) || !near(bias('richardson'), -0.0093, 3e-4) || !near(pec, 0.0225, 3e-4)) {
      return { pass: false, message: 'With T1 0.02 the biases should be about: exponential ZNE -0.0344, Richardson -0.0093, PEC +0.0225. Leave the main block as it is.' }
    }
    const zs = stdout.match(/ZNE Richardson, 6 layers: ([\d,]+)/)
    if (!zs || zs[1] === '0') return { pass: false, message: 'zne_shots still returns 0. The estimate\'s variance is k sum w_i^2 (1 - v_i^2) / (cal^2 N); solve it for N.' }
    const rows = [...stdout.matchAll(/PEC\s+(\d+) layers: gamma\^2 =\s+([\d.]+)\s+shots ([\d,]+)/g)]
      .map((m) => ({ L: Number(m[1]), g2: parseFloat(m[2]), shots: Number(m[3].replace(/,/g, '')) }))
    if (rows.length < 5) return { pass: false, message: 'Print the PEC row for 6, 12, 25, 50 and 100 layers.' }
    if (rows.some((r) => r.shots === 0)) return { pass: false, message: 'pec_shots still returns 0. Each value is plus or minus gamma/cal, so N = (gamma / cal / eps)^2.' }
    const r6 = rows.find((r) => r.L === 6)
    const r100 = rows.find((r) => r.L === 100)
    if (!near(r6.g2, 2.114, 2e-3) || !(r100.g2 > 1e5)) return { pass: false, message: `gamma^2 should be 2.114 at 6 layers and about 2.6e5 at 100; you have ${r6.g2} and ${r100.g2}.` }
    if (Math.abs(r6.shots - 27075) > 30) return { pass: false, message: `At 6 layers PEC needs (1.4539 / 0.8836 / 0.01)^2, about 27,075 shots; you have ${r6.shots}.` }
    const zn = Number(zs[1].replace(/,/g, ''))
    if (Math.abs(zn - 157053) > 200) return { pass: false, message: `Richardson ZNE at 6 layers should need about 157,053 shots; you have ${zn}. Check zne_shots.` }
    return { pass: true, message: `Project done. Each method is honest only about the noise it models, and PEC's bill grows from ${r6.shots.toLocaleString()} shots at 6 layers to ${r100.shots.toLocaleString()} at 100.` }
  },
]
