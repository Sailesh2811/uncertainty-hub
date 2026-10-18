// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/quantum-gan-financial-distributions/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const near = (a, b, tol) => a !== null && Math.abs(a - b) <= tol

export default [
  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const gap = num(stdout, /largest gap to Qiskit ([\d.e+-]+)/)
    const tv0 = num(stdout, /Initial TV distance = ([\d.]+)/)
    const sg = num(stdout, /Parameter shift vs finite difference: largest gap ([\d.e+-]+)/)
    if (gap === null || tv0 === null || sg === null) return { pass: false, message: 'Print the Qiskit gap, the initial TV distance and the gradient check.' }
    if (near(tv0, 0.8909, 2e-4)) return { pass: false, message: 'The generator still returns |000>: write the rotation columns and the CZ rings in generator_amps.' }
    if (gap > 1e-10) return { pass: false, message: `Your probabilities differ from Qiskit's by ${gap}. Check the angle order (qubit 0, 1, 2 within each column) and that CZ rings sit only between columns.` }
    if (!near(tv0, 0.835, 2e-4)) return { pass: false, message: `The initial TV distance should be 0.8351; you have ${tv0}.` }
    if (/Gradient: \[ ?0\.? +0\.? /.test(stdout) && sg > 1e-3) return { pass: false, message: 'shift_grad still returns zeros. Shift each angle by +pi/2 and -pi/2 and take half the difference.' }
    if (sg > 1e-8) return { pass: false, message: `The parameter-shift gradient is off from the finite difference by ${sg}. Use a shift of pi/2 and a factor of 1/2: a shift of pi/4 or a missing 1/2 gives the wrong size.` }
    return { pass: true, message: `Your simulator matches Qiskit to ${gap.toExponential(0)} and the shift rule matches the finite difference to ${sg.toExponential(0)}. Next, the adversarial loop.` }
  },

  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const last = num(stdout, /epoch 300: TV ([\d.]+)/)
    const dr = stdout.match(/D ranges from ([\d.]+) to ([\d.]+); circuits run (\d+)/)
    const n1 = num(stdout, /normal target, 1 layer\(s\): final TV ([\d.]+)/)
    const n2 = num(stdout, /normal target, 2 layer\(s\): final TV ([\d.]+)/)
    if (last === null || !dr || n1 === null || n2 === null) return { pass: false, message: 'Print the TV at epochs 1, 100, 200, 300, the range of D, and the two normal-target lines.' }
    if (near(last, 0.835, 0.01)) return { pass: false, message: 'Nothing trained: the loop body is still empty. Step the discriminator, then the generator, every epoch.' }
    if (Number(dr[3]) !== 5700) return { pass: false, message: `300 epochs of 1 + 2 x 9 circuits is 5700; you counted ${dr[3]}.` }
    if (parseFloat(dr[1]) === 0.5 && parseFloat(dr[2]) === 0.5) return { pass: false, message: 'D is exactly 0.5 everywhere: discriminator_step never changes w.' }
    if (!near(last, 0.003545, 1e-4)) return { pass: false, message: `From this start the log-normal should reach TV 0.0035 after 300 epochs; you have ${last}. Check the signs: the discriminator ascends, the generator descends, both with step 0.5.` }
    if (!near(n1, 0.159, 1e-3) || !(n2 < 0.02)) return { pass: false, message: `On the normal target one layer should stall near 0.1590 and two should go below 0.02; you have ${n1} and ${n2}.` }
    return { pass: true, message: `TV 0.8351 to ${last}, with D between ${dr[1]} and ${dr[2]}: the discriminator can no longer tell. One layer stalls at ${n1} on the symmetric target, two reach ${n2}. Next, train the way hardware must.` }
  },

  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const exact = num(stdout, /exact\s+: final TV ([\d.]+)/)
    const rows = [...stdout.matchAll(/^\s*(\d+) shots : final TV ([\d.]+)\s+circuits (\d+)\s+shots spent ([\d,]+)/gm)]
      .map((m) => ({ s: Number(m[1]), tv: parseFloat(m[2]), c: Number(m[3]) }))
    if (exact === null || rows.length < 4) return { pass: false, message: 'Print the exact line and one line for each shot count.' }
    if (rows.every((r) => near(r.tv, exact, 1e-9))) return { pass: false, message: 'Every shot count gives the exact result: sampled_probs still returns exact probabilities. Draw a multinomial histogram.' }
    const by = Object.fromEntries(rows.map((r) => [r.s, r.tv]))
    if (!(by[64] > by[1024] && by[64] > 3 * exact)) return { pass: false, message: `Fewer shots should leave a higher floor: you have ${by[1024]} at 1024 and ${by[64]} at 64.` }
    if (rows.some((r) => r.c !== 5700)) return { pass: false, message: 'Every run should still use 5700 circuits.' }
    return { pass: true, message: `Exact training reaches ${exact}; 64 shots stop at ${by[64]}. Each run spent 5700 circuits. Next, ask whether all this beats loading exactly.` }
  },

  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const top = num(stdout, /Top angle: \[([\d.]+)\]/)
    const err = num(stdout, /Exact loader TV to target: ([\d.e+-]+)/)
    if (top === null || err === null) return { pass: false, message: 'Print the top angle and the TV of the exact loader.' }
    if (top === 0) return { pass: false, message: 'The angles are still zero. At level k split each block of the distribution in half and take 2 arccos sqrt(lower / total).' }
    if (!near(top, 0.7787, 2e-4)) return { pass: false, message: `The top angle should be 2 arccos sqrt(P(bins 0 to 3)) = 0.7787; you have ${top}.` }
    if (err > 1e-12) return { pass: false, message: `The exact loader is off by TV ${err}. Check that the angle at level k is chosen by the bits above (x >> (q + 1)), and that a 1 bit takes sin and a 0 bit cos.` }
    const rows = [...stdout.matchAll(/^\s*([3-6])\s+(\d+)\s+(\d+)\s+(\d+)\s*$/gm)].map((m) => m.slice(1, 5).map(Number))
    if (rows.length < 4) return { pass: false, message: 'Print the cost table for 3 to 6 qubits.' }
    if (rows[0][1] !== 6 || rows[0][2] !== 4) return { pass: false, message: 'At 3 qubits the formula gives 6 CNOTs and Qiskit 4. Leave the table code as it is.' }
    return { pass: true, message: 'Exact to rounding error with a 4-CNOT circuit, against 6 CZ for the qGAN: at 3 qubits the qGAN saves nothing. Its case is the 2^n growth, if a shallow circuit can still express the target. Last, price the option.' }
  },

  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const pt = num(stdout, /price from the target\s+= ([\d.]+)/)
    const pgen = num(stdout, /price from the generator = ([\d.]+)/)
    const gap = num(stdout, /m = 0\.\.4: largest gap ([\d.e+-]+)/)
    if (pt === null || pgen === null || gap === null) return { pass: false, message: 'Print both prices and the circuit check.' }
    if (!near(pt, 7.9415, 1e-3) || !near(pgen, 7.9839, 1e-3)) return { pass: false, message: `The prices should be 7.9415 from the target and 7.9839 from the trained generator; you have ${pt} and ${pgen}.` }
    if (gap > 1e-9) return { pass: false, message: `After m Grover iterates the ancilla should read 1 with probability sin^2((2m+1) theta); yours is off by ${gap}. Apply the m Grover iterates, each in the order S_chi, A dagger, S0, A.` }
    const rows = [...stdout.matchAll(/^\s*(\d+)\s+(\d+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*$/gm)]
      .map((m) => m.slice(1, 7).map(Number))
    if (rows.length < 6) return { pass: false, message: 'Print the comparison table for powers up to 0, 1, 2, 4, 8 and 16.' }
    const deep = rows[5]
    if (deep[1] !== 6800) return { pass: false, message: `Powers up to 16 with 100 shots each should cost 6800 oracle calls; you have ${deep[1]}.` }
    if (!(deep[2] < 0.5 * deep[3])) return { pass: false, message: `On an ideal device the deepest schedule should beat sampling by a wide margin; you have ${deep[2]} against ${deep[3]}. mlae must fit every schedule entry at once, not just the first.` }
    if (!(deep[4] > 2 * deep[2])) return { pass: false, message: 'At 0.5% CNOT error the deep schedule should lose most of its accuracy. Leave the noise model in the main block as it is.' }
    return { pass: true, message: `Project done. At 6800 calls amplitude estimation prices to ${deep[2]} where sampling gets ${deep[3]}, until 0.5% CNOT error takes it to ${deep[4]}. And both estimate the generator's ${pgen}, not the target's ${pt}.` }
  },
]
