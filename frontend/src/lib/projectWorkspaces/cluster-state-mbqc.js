// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/cluster-state-mbqc/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

import { wireFidelity, flipBit, pairCorrection, resources, bondProbability, DEFAULT_ANGLES } from '../quantum/mbqcProject.js'

// Starters carry hints as comments; only live lines count as written code.
const live = (code) => (code || '').split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }
const near = (v, want, tol) => v !== null && Number.isFinite(v) && Math.abs(v - want) <= tol
const failed = (stderr) => stderr && stderr.trim() && /Error|Traceback/.test(stderr)
const bitsOf = (s) => s.split('').map(Number)
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Each name must be defined with `def` and called somewhere else in the live
 * code, so a program that only prints the expected lines does not pass.
 * Returns the first missing name, or null.
 */
function missingFunction(code, names) {
  for (const name of names) {
    if (!new RegExp(`^\\s*def\\s+${esc(name)}\\s*\\(`, 'm').test(code)) return { name, why: 'define' }
    const uses = code.match(new RegExp(`(?<![\\w.])${esc(name)}\\s*\\(`, 'g')) || []
    if (uses.length < 2) return { name, why: 'call' }
  }
  return null
}
const needFunctions = (source, names) => {
  const miss = missingFunction(live(source), names)
  if (!miss) return null
  return {
    pass: false,
    message: miss.why === 'define'
      ? `Define the function ${miss.name}. The check reads its output, so the numbers have to come from it.`
      : `Call ${miss.name} to produce the printed numbers; it is defined but never used.`,
  }
}

export default [
  ({ code, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const missing = needFunctions(code, ['cz', 'cluster'])
    if (missing) return missing
    const rows = [...stdout.matchAll(/^\|([01]{3})> ([+-][\d.]+)/gm)].map((m) => ({ bits: m[1], amp: Number(m[2]) }))
    if (rows.length !== 8) return { pass: false, message: 'Print one line per basis state of the three-qubit cluster, as |000> +0.3536.' }
    if (rows.some((r) => !near(Math.abs(r.amp), 0.3536, 1e-3))) return { pass: false, message: 'Every amplitude should have size 1/(2 sqrt 2) = 0.3536. CZ only changes signs.' }
    const neg = rows.filter((r) => r.amp < 0).map((r) => r.bits).join(' ')
    if (!neg) return { pass: false, message: 'Every amplitude is still positive, so CZ did nothing. Write cz: multiply the amplitudes whose bits a and b are both 1 by -1.' }
    if (neg !== '011 110') return { pass: false, message: `The negative amplitudes are ${neg}; they should be 011 and 110, where exactly one neighbouring pair is 11.` }
    const counts = [3, 4, 5].map((n) => num(stdout, new RegExp(`n = ${n}: (\\d+) of`)))
    if (counts.join() !== '2,6,12') return { pass: false, message: `The negative counts for n = 3, 4, 5 are ${counts.join(', ')}; they should be 2, 6 and 12.` }
    return { pass: true, message: 'The cluster is |+> on every qubit with a minus sign wherever an odd number of neighbouring pairs read 11. Next, the property that defines it.' }
  },

  ({ code, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const missing = needFunctions(code, ['stabilizer', 'expect'])
    if (missing) return missing
    const ks = [0, 1, 2, 3, 4].map((a) => num(stdout, new RegExp(`K${a} = ([+-]?[\\d.]+)`)))
    if (ks.some((k) => k === null)) return { pass: false, message: 'Print K0 to K4 for the five-qubit cluster.' }
    if (ks.every((k) => near(k, 0, 1e-3))) return { pass: false, message: 'Every K comes out 0, which is the average of X alone. Add Z on each neighbour that exists.' }
    const bad = ks.findIndex((k) => !near(k, 1, 1e-3))
    if (bad >= 0) return { pass: false, message: `K${bad} = ${ks[bad]}; it should be +1. The end qubits have one neighbour, the others two.` }
    if (!near(num(stdout, /<X2> = ([+-]?[\d.]+)/), 0, 1e-3) || !near(num(stdout, /<Z2> = ([+-]?[\d.]+)/), 0, 1e-3)) return { pass: false, message: 'X and Z on one qubit alone should average to 0.' }
    if (!near(num(stdout, /K1 K2 = Z0 Y1 Y2 Z3: ([+-]?[\d.]+)/), 1, 1e-3)) return { pass: false, message: 'The product K1 K2 = Z0 Y1 Y2 Z3 should also give +1: a product of stabilizers is a stabilizer.' }
    return { pass: true, message: 'Each K_a gives +1 while X or Z alone gives 0: the stabilizers fix the state, and no single qubit carries information on its own. Next, use the entanglement to move a qubit.' }
  },

  ({ code, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const missing = needFunctions(code, ['measure'])
    if (missing) return missing
    const rows = [...stdout.matchAll(/m = ([01]): probability ([\d.]+), fidelity with X\^m H Rz\(theta\) psi = ([\d.]+), with Rz\(-theta\) = ([\d.]+)/g)]
      .map((m) => ({ m: +m[1], p: +m[2], f: +m[3], wrong: +m[4] }))
    if (rows.length !== 2) return { pass: false, message: 'Print one line for each outcome, m = 0 and m = 1.' }
    if (rows.some((r) => !near(r.p, 0.5, 1e-3))) return { pass: false, message: `The probabilities are ${rows.map((r) => r.p).join(' and ')}; in the rotated basis each outcome has probability 1/2. Use the bra (1, (-1)^m e^(i theta)) / sqrt 2.` }
    if (rows.every((r) => r.f < 0.9999 && r.wrong > 0.9999)) return { pass: false, message: 'Your output matches Rz(-theta), not Rz(theta): the bra has the wrong sign of the phase. The basis vector has e^(-i theta), so its conjugate, the bra, has e^(+i theta).' }
    if (rows.some((r) => r.f < 0.9999)) return { pass: false, message: `The fidelities are ${rows.map((r) => r.f).join(' and ')}. Check the sign of the phase: the basis vector has e^(-i theta), so its conjugate, the bra, has e^(+i theta).` }
    return { pass: true, message: 'Both outcomes leave X^m H Rz(theta)|psi> on qubit 1, each with probability 1/2. The angle chose the gate, the outcome chose the byproduct. Next, chain four of these.' }
  },

  ({ code, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const missing = needFunctions(code, ['run_wire', 'correct'])
    if (missing) return missing
    const zero = stdout.match(/outcomes 0000: probability ([\d.]+), fidelity ([\d.]+)/)
    if (!zero) return { pass: false, message: 'Print the run with outcomes forced to 0000.' }
    if (!near(Number(zero[2]), 1, 1e-4)) return { pass: false, message: `With every outcome 0 the fidelity is ${zero[2]}; it should be 1. Build psi and four |+>, CZ along the line, then measure qubits 0 to 3 at the angles given.` }
    if (!near(Number(zero[1]), 0.0625, 1e-4)) return { pass: false, message: `The pattern 0000 has probability ${zero[1]}; it should be 1/16 = 0.0625. Multiply the probabilities of the four outcomes.` }
    const runs = [...stdout.matchAll(/run \d+: outcomes ([01]{4}), fidelity ([\d.]+)/g)].map((m) => ({ bits: m[1], f: +m[2] }))
    if (runs.length !== 8) return { pass: false, message: 'Print eight seeded runs.' }
    for (const r of runs) {
      const want = wireFidelity(bitsOf(r.bits), false)
      if (!near(r.f, want, 2e-3)) return { pass: false, message: `Outcomes ${r.bits} gave fidelity ${r.f}; without adapting the angles it should be ${want.toFixed(4)}. Measure in order and keep the outcome drawn for each qubit.` }
    }
    if (runs.every((r) => r.f > 0.999)) return { pass: false, message: 'Every run came out right, which needs every early outcome to be 0. Draw each outcome with its Born probability from the seeded generator.' }
    const wrong = runs.filter((r) => r.f < 0.999).length
    return { pass: true, message: `${wrong} of 8 runs gave the wrong rotation even after the final Pauli correction. A random outcome early in the wire changed what the later angles did. Next, fix that.` }
  },

  ({ code, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const missing = needFunctions(code, ['adapted', 'run_adaptive'])
    if (missing) return missing
    const rows = [...stdout.matchAll(/outcomes ([01]{4}): probability ([\d.]+), angles ([+\-\d. ]+), fidelity ([\d.]+)/g)]
      .map((m) => ({ bits: m[1], p: +m[2], used: m[3].trim().split(/\s+/).map(Number), f: +m[4] }))
    if (rows.length !== 16) return { pass: false, message: 'Print one line for each of the 16 outcome patterns.' }
    const base = [0, DEFAULT_ANGLES.alpha, DEFAULT_ANGLES.beta, DEFAULT_ANGLES.gamma]
    for (const r of rows) {
      const ms = bitsOf(r.bits)
      for (let k = 1; k < 4; k++) {
        const want = flipBit(k, ms) ? -base[k] : base[k]
        if (!near(r.used[k], want, 1e-3)) return { pass: false, message: `For outcomes ${r.bits}, qubit ${k} used ${r.used[k]}; it should use ${want.toFixed(4)}. Qubit 1 flips on m0, qubit 2 on m1, qubit 3 on m0 xor m2.` }
      }
      if (r.f < 0.99999) return { pass: false, message: `Outcomes ${r.bits} still give fidelity ${r.f}.` }
    }
    const without = num(stdout, /without adaptation: minimum fidelity ([\d.]+)/)
    if (!near(without, 0.1547, 2e-3)) return { pass: false, message: `Without adaptation the worst fidelity is ${without}; it should be 0.1547.` }
    return { pass: true, message: 'Fidelity 1 for all 16 patterns. Each sign depends only on outcomes already in, so the wire can run in order: measure, update the frame, choose the next angle. Next, two qubits.' }
  },

  ({ code, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const missing = needFunctions(code, ['correction', 'run_pair'])
    if (missing) return missing
    const rows = [...stdout.matchAll(/a1 b1 a2 b2 = ([01]{4}): byproduct X\^(\d) Z\^(\d) on A, X\^(\d) Z\^(\d) on B, fidelity ([\d.]+)/g)]
    if (rows.length !== 16) return { pass: false, message: 'Print one line for each of the 16 outcome patterns.' }
    for (const m of rows) {
      const [a1, b1, a2, b2] = bitsOf(m[1])
      const c = pairCorrection(a1, b1, a2, b2)
      const got = [m[2], m[3], m[4], m[5]].map(Number)
      if (got.join() !== [c.xa, c.za, c.xb, c.zb].join()) return { pass: false, message: `For outcomes ${m[1]} the byproduct should be X^${c.xa} Z^${c.za} on A and X^${c.xb} Z^${c.zb} on B. The rung's CZ turns an X on one wire into an extra Z on the other, and H swaps X and Z.` }
      if (Number(m[6]) < 0.99999) return { pass: false, message: `Outcomes ${m[1]} give fidelity ${m[6]}.` }
    }
    if (!near(num(stdout, /purity of wire A's output = ([\d.]+)/), 0.8545, 2e-3)) return { pass: false, message: 'The purity of wire A should be 0.8545 for these inputs.' }
    if (!near(num(stdout, /without the rung, fidelity with the circuit = ([\d.]+)/), 0.8912, 2e-3)) return { pass: false, message: 'Without the rung the fidelity with the circuit should be 0.8912: the wires then apply H H = identity each.' }
    return { pass: true, message: 'All 16 patterns reproduce the circuit, and the outputs are entangled (purity 0.8545, below 1). One extra bond between the wires made a two-qubit gate. Last, count what a real computation needs and what loss does to it.' }
  },

  ({ code, stdout, stderr }) => {
    if (failed(stderr)) return { pass: false, message: 'Fix the error above first.' }
    const missing = needFunctions(code, ['resources', 'bond_probability', 'spans'])
    if (missing) return missing
    const rows = [...stdout.matchAll(/width (\d+), depth (\d+): (\d+) qubits, (\d+) bonds, rungs (\d+)/g)]
    if (rows.length < 5) return { pass: false, message: 'Print one line for each width and depth.' }
    for (const m of rows) {
      const want = resources(Number(m[1]), Number(m[2]))
      const got = { qubits: Number(m[3]), bonds: Number(m[4]), rungs: Number(m[5]) }
      if (got.qubits !== want.qubits) return { pass: false, message: `Width ${m[1]}, depth ${m[2]}: ${got.qubits} qubits; it should be ${want.qubits}, six per wire per layer plus one output per wire.` }
      if (got.rungs !== want.rungs) return { pass: false, message: `Width ${m[1]}, depth ${m[2]}: ${got.rungs} rungs; it should be ${want.rungs}. Pairs 0-1, 2-3 on even layers and 1-2, 3-4 on odd ones.` }
      if (got.bonds !== want.bonds) return { pass: false, message: `Width ${m[1]}, depth ${m[2]}: ${got.bonds} bonds; it should be ${want.bonds}, the bonds along the wires plus the rungs.` }
    }
    const half = num(stdout, /fusion success 0\.5: (\d+) attempts/)
    if (half !== 510) return { pass: false, message: `At success probability 1/2 the 255 bonds need ${half} attempts on average if every failure could be retried; it should be 255 / 0.5 = 510.` }
    const loss = [...stdout.matchAll(/fusion ([\d.]+), photon survival ([\d.]+): bond probability ([\d.]+)/g)]
    if (loss.length < 4) return { pass: false, message: 'Print the bond probability for each pair of fusion success and photon survival.' }
    for (const m of loss) {
      const want = bondProbability(Number(m[1]), Number(m[2]))
      if (!near(Number(m[3]), want, 2e-4)) return { pass: false, message: `Fusion ${m[1]} with photon survival ${m[2]} gives bond probability ${m[3]}; it should be ${want.toFixed(4)}. Both photons must arrive, so the survival enters squared.` }
    }
    const frac = (L, p) => num(stdout, new RegExp(`L = ${L}, bond probability ${p}: spans in ([\\d.]+)`))
    const f = { a: frac(8, '0.40'), b: frac(32, '0.40'), c: frac(8, '0.60'), d: frac(32, '0.60'), h: frac(32, '0.50') }
    if (Object.values(f).some((v) => v === null)) return { pass: false, message: 'Print the spanning fraction for L = 8 and 32 at bond probability 0.40, 0.50 and 0.60.' }
    if (f.d < 0.5) return { pass: false, message: `At bond probability 0.60 a 32 by 32 grid spans in only ${f.d} of the trials; it should span almost always. Check that spans joins kept bonds and compares the left and right columns.` }
    if (f.b > 0.2) return { pass: false, message: `At bond probability 0.40 a 32 by 32 grid spans in ${f.b} of the trials; it should almost never span. Keep a bond only when the draw is below p.` }
    if (!(f.b <= f.a && f.d >= f.c)) return { pass: false, message: 'The larger grid should span less often below the threshold and more often above it. Check spans on both sizes.' }
    if (f.h < 0.3 || f.h > 0.7) return { pass: false, message: `At bond probability 0.50 the 32 by 32 grid spans in ${f.h} of the trials; at the threshold it should be near one half.` }
    return { pass: true, message: `Project done. Four wires ten layers deep need 244 qubits and 255 bonds. Below a bond probability of 1/2 large grids stop spanning (${f.b.toFixed(3)} of grids at L = 32 and 0.40), above it they almost always do (${f.d.toFixed(3)} at 0.60), so fusion at 1/2 with any photon loss cannot grow a large square cluster.` }
  },
]
