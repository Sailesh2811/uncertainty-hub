/**
 * The client-side statevector simulator.
 *
 * Every lesson lab and the sandbox read their numbers from here, so a wrong
 * amplitude does not throw — it teaches the learner something false. These
 * tests check the physics against hand-computable cases, and pin the two
 * conventions the rest of the codebase assumes: little-endian bit order, and
 * measurement as a real collapse rather than a cosmetic marker.
 */

import { describe, expect, it } from 'vitest'
import {
  simulate, sampleShots, needsTrajectorySampling, trajectoryShotCap, MAX_SHOTS,
  isNoisy, NOISE_PRESETS,
} from './simulator.js'
import { MAX_QUBITS } from './circuitModel.js'

let seq = 0
/** A gate with an auto id; column defaults to 0 so ordering is explicit. */
function gate(type, targets, { controls = [], params, column = 0, condition } = {}) {
  seq += 1
  return { id: `t${seq}`, type, targets, controls, params, column, ...(condition ? { condition } : {}) }
}

function circuit(numQubits, gates, inits) {
  return { numQubits, gates, inits }
}

/** Probability of a labelled basis state, 0 when the label was pruned. */
const p = (sim, label) => sim.probs[label] ?? 0

const SQRT1_2 = Math.SQRT1_2

describe('single-qubit gates', () => {
  it('puts |0> into an equal superposition under H', () => {
    const sim = simulate(circuit(1, [gate('H', [0])]))

    expect(p(sim, '0')).toBeCloseTo(0.5, 12)
    expect(p(sim, '1')).toBeCloseTo(0.5, 12)
    expect(sim.amplitudes['1'].real).toBeCloseTo(SQRT1_2, 12)
    expect(sim.amplitudes['1'].imag).toBeCloseTo(0, 12)
  })

  it('returns to |0> when H is applied twice — H is its own inverse', () => {
    const sim = simulate(circuit(1, [gate('H', [0], { column: 0 }), gate('H', [0], { column: 1 })]))

    expect(p(sim, '0')).toBeCloseTo(1, 12)
    expect(p(sim, '1')).toBeCloseTo(0, 12)
  })

  it('gives Z no observable effect on |0> but flips the sign of |1>', () => {
    const onZero = simulate(circuit(1, [gate('Z', [0])]))
    expect(onZero.amplitudes['0'].real).toBeCloseTo(1, 12)

    const onOne = simulate(circuit(1, [gate('Z', [0])], ['|1>']))
    expect(onOne.amplitudes['1'].real).toBeCloseTo(-1, 12)
  })

  it('applies T as a pi/4 phase on the |1> branch only', () => {
    const sim = simulate(circuit(1, [gate('H', [0], { column: 0 }), gate('T', [0], { column: 1 })]))

    // |0> keeps its real amplitude; |1> picks up e^{i pi/4}.
    expect(sim.amplitudes['0'].imag).toBeCloseTo(0, 12)
    expect(sim.amplitudes['1'].real).toBeCloseTo(SQRT1_2 * Math.cos(Math.PI / 4), 12)
    expect(sim.amplitudes['1'].imag).toBeCloseTo(SQRT1_2 * Math.sin(Math.PI / 4), 12)
  })

  it('treats RX(pi) as X up to a global phase', () => {
    const rotated = simulate(circuit(1, [gate('RX', [0], { params: [Math.PI] })]))

    expect(p(rotated, '1')).toBeCloseTo(1, 12)
    // Up to phase, not equal to it: the amplitude is -i, not 1.
    expect(rotated.amplitudes['1'].imag).toBeCloseTo(-1, 12)
  })

  it('defaults a rotation with no angle to pi/2 rather than crashing', () => {
    const sim = simulate(circuit(1, [gate('RY', [0], { params: undefined })]))

    expect(p(sim, '0')).toBeCloseTo(0.5, 12)
    expect(p(sim, '1')).toBeCloseTo(0.5, 12)
  })
})

describe('bit ordering', () => {
  it('labels qubit 0 as the rightmost bit (little-endian, Qiskit convention)', () => {
    // X on qubit 0 of a 3-qubit register must read "001", not "100". Getting
    // this backwards would mirror every multi-qubit lesson diagram.
    const sim = simulate(circuit(3, [gate('X', [0])]))

    expect(p(sim, '001')).toBeCloseTo(1, 12)
    expect(p(sim, '100')).toBeCloseTo(0, 12)
  })

  it('orders init presets the same way', () => {
    const sim = simulate(circuit(2, [], ['|1>', '|0>']))
    expect(p(sim, '01')).toBeCloseTo(1, 12)
  })
})

describe('entangling gates', () => {
  const bellPair = [
    gate('H', [0], { column: 0 }),
    gate('CX', [1], { controls: [0], column: 1 }),
  ]

  it('builds the Bell state from H then CX', () => {
    const sim = simulate(circuit(2, bellPair))

    expect(p(sim, '00')).toBeCloseTo(0.5, 12)
    expect(p(sim, '11')).toBeCloseTo(0.5, 12)
    expect(p(sim, '01')).toBe(0)
    expect(p(sim, '10')).toBe(0)
  })

  it('leaves both Bell qubits maximally mixed — the signature of entanglement', () => {
    const sim = simulate(circuit(2, bellPair))

    // A product state would leave each Bloch vector on the unit sphere. Here
    // both collapse to the origin: neither qubit has a state of its own.
    for (const bloch of sim.reducedStates) {
      expect(Math.hypot(bloch.x, bloch.y, bloch.z)).toBeCloseTo(0, 12)
    }
  })

  it('leaves a product state with unit-length Bloch vectors', () => {
    const sim = simulate(circuit(2, [gate('H', [0])]))

    const q0 = sim.reducedStates[0]
    expect(Math.hypot(q0.x, q0.y, q0.z)).toBeCloseTo(1, 12)
    expect(q0.x).toBeCloseTo(1, 12)                   // |+> points along +X
    expect(sim.reducedStates[1].z).toBeCloseTo(1, 12) // |0> points along +Z
  })

  it('does nothing when a control is |0>', () => {
    const sim = simulate(circuit(2, [gate('CX', [1], { controls: [0] })]))
    expect(p(sim, '00')).toBeCloseTo(1, 12)
  })

  it('requires both controls for a Toffoli', () => {
    const oneControl = simulate(circuit(3, [gate('CCX', [2], { controls: [0, 1] })], ['|1>', '|0>', '|0>']))
    expect(p(oneControl, '001')).toBeCloseTo(1, 12)

    const bothControls = simulate(circuit(3, [gate('CCX', [2], { controls: [0, 1] })], ['|1>', '|1>', '|0>']))
    expect(p(bothControls, '111')).toBeCloseTo(1, 12)
  })

  it('exchanges two wires with SWAP', () => {
    const sim = simulate(circuit(2, [gate('SWAP', [0, 1])], ['|1>', '|0>']))
    expect(p(sim, '10')).toBeCloseTo(1, 12)
  })

  it('applies the controlled phase to |11> only', () => {
    const sim = simulate(circuit(2, [gate('CP', [1], { controls: [0], params: [Math.PI / 2] })], ['|1>', '|1>']))

    expect(sim.amplitudes['11'].real).toBeCloseTo(0, 12)
    expect(sim.amplitudes['11'].imag).toBeCloseTo(1, 12)
  })
})

describe('gate ordering', () => {
  it('applies gates by column, not by array position', () => {
    // The array is deliberately out of order: X sits later in `gates` but
    // earlier in the circuit. Applying in array order would give |0>.
    const sim = simulate(circuit(1, [
      gate('H', [0], { column: 1 }),
      gate('X', [0], { column: 0 }),
    ]))

    // H|1> = |-> : the |1> amplitude is negative.
    expect(sim.amplitudes['1'].real).toBeCloseTo(-SQRT1_2, 12)
  })

  it('treats BARRIER and I as no-ops', () => {
    const sim = simulate(circuit(1, [
      gate('BARRIER', [0], { column: 0 }),
      gate('I', [0], { column: 1 }),
    ]))

    expect(p(sim, '0')).toBeCloseTo(1, 12)
  })

  it('falls back to identity for an unknown gate type instead of throwing', () => {
    // Circuits arrive from saved JSON and shared URLs, so an unrecognised type
    // is reachable input, not a programming error.
    const sim = simulate(circuit(1, [gate('NOT_A_GATE', [0])]))
    expect(p(sim, '0')).toBeCloseTo(1, 12)
  })
})

describe('measurement', () => {
  it('collapses the state rather than just recording an outcome', () => {
    // rng() = 0.9 > p1 = 0.5, so the sampled outcome is 0.
    const sim = simulate(circuit(1, [
      gate('H', [0], { column: 0 }),
      gate('MEASURE', [0], { column: 1 }),
    ]), { rng: () => 0.9 })

    expect(sim.measurements).toHaveLength(1)
    expect(sim.measurements[0]).toMatchObject({ qubit: 0, outcome: 0 })
    expect(sim.measurements[0].probability).toBeCloseTo(0.5, 12)
    // The superposition is gone — not merely annotated.
    expect(p(sim, '0')).toBeCloseTo(1, 12)
    expect(p(sim, '1')).toBe(0)
  })

  it('samples the other branch when the rng falls below p(1)', () => {
    const sim = simulate(circuit(1, [
      gate('H', [0], { column: 0 }),
      gate('MEASURE', [0], { column: 1 }),
    ]), { rng: () => 0.1 })

    expect(sim.measurements[0].outcome).toBe(1)
    expect(p(sim, '1')).toBeCloseTo(1, 12)
  })

  it('collapses the partner qubit too when the pair is entangled', () => {
    // The lesson claim being pinned: measuring one half of a Bell pair fixes
    // the other, even though no gate touched it.
    const sim = simulate(circuit(2, [
      gate('H', [0], { column: 0 }),
      gate('CX', [1], { controls: [0], column: 1 }),
      gate('MEASURE', [0], { column: 2 }),
    ]), { rng: () => 0.1 })

    expect(sim.measurements[0].outcome).toBe(1)
    expect(p(sim, '11')).toBeCloseTo(1, 12)
    expect(p(sim, '00')).toBe(0)
  })

  it('leaves a state that gates after the measurement act on', () => {
    const sim = simulate(circuit(1, [
      gate('H', [0], { column: 0 }),
      gate('MEASURE', [0], { column: 1 }),
      gate('X', [0], { column: 2 }),
    ]), { rng: () => 0.9 })

    expect(sim.measurements[0].outcome).toBe(0)
    expect(p(sim, '1')).toBeCloseTo(1, 12)   // X ran after the collapse
  })

  it('never reports the impossible branch of a certain measurement', () => {
    // p(1) = 0 here, so no rng value may yield outcome 1.
    for (const value of [0, 0.5, 0.999999]) {
      const sim = simulate(circuit(1, [gate('MEASURE', [0])]), { rng: () => value })
      expect(sim.measurements[0].outcome).toBe(0)
      expect(sim.measurements[0].probability).toBeCloseTo(1, 12)
    }
  })
})

describe('normalisation', () => {
  const total = sim => Object.values(sim.probs).reduce((a, b) => a + b, 0)

  it('keeps total probability at 1 through a mixed circuit', () => {
    const sim = simulate(circuit(3, [
      gate('H', [0], { column: 0 }),
      gate('RY', [1], { params: [0.7], column: 0 }),
      gate('CX', [2], { controls: [0], column: 1 }),
      gate('T', [1], { column: 2 }),
      gate('CCX', [2], { controls: [0, 1], column: 3 }),
    ], ['|+>', '|i>', '|0>']))

    expect(total(sim)).toBeCloseTo(1, 12)
  })

  it('stays normalised after a collapse', () => {
    const sim = simulate(circuit(2, [
      gate('H', [0], { column: 0 }),
      gate('H', [1], { column: 0 }),
      gate('MEASURE', [1], { column: 1 }),
    ]), { rng: () => 0.1 })

    expect(total(sim)).toBeCloseTo(1, 12)
  })
})

// ── Shot sampling ────────────────────────────────────────────────────────────

/** Deterministic PRNG so shot tests assert real numbers, not loose ranges. */
function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const totalCounts = run => Object.values(run.counts).reduce((a, b) => a + b, 0)

describe('trajectory-sampling detection', () => {
  it('does not flag a measurement at the end of its wire', () => {
    expect(needsTrajectorySampling(circuit(2, [
      gate('H', [0], { column: 0 }),
      gate('CX', [1], { controls: [0], column: 1 }),
      gate('MEASURE', [0], { column: 2 }),
      gate('MEASURE', [1], { column: 2 }),
    ]))).toBe(false)
  })

  it('flags a gate acting on a wire that was already measured', () => {
    expect(needsTrajectorySampling(circuit(1, [
      gate('H', [0], { column: 0 }),
      gate('MEASURE', [0], { column: 1 }),
      gate('H', [0], { column: 2 }),
    ]))).toBe(true)
  })

  it('flags a measured wire reused as the control of a later gate', () => {
    expect(needsTrajectorySampling(circuit(2, [
      gate('MEASURE', [0], { column: 0 }),
      gate('CX', [1], { controls: [0], column: 1 }),
    ]))).toBe(true)
  })

  it('does not flag a barrier after a measurement — it acts on nothing', () => {
    expect(needsTrajectorySampling(circuit(1, [
      gate('MEASURE', [0], { column: 0 }),
      gate('BARRIER', [0], { column: 1 }),
    ]))).toBe(false)
  })
})

describe('shot sampling', () => {
  it('returns exactly the requested number of shots', () => {
    const run = sampleShots(circuit(2, [gate('H', [0])]), 1000, { rng: seeded(7) })

    expect(run.shots).toBe(1000)
    expect(totalCounts(run)).toBe(1000)
    expect(run.truncated).toBe(false)
  })

  it('samples a Bell pair onto |00> and |11> only, near half each', () => {
    const run = sampleShots(circuit(2, [
      gate('H', [0], { column: 0 }),
      gate('CX', [1], { controls: [0], column: 1 }),
    ]), 4000, { rng: seeded(11) })

    expect(Object.keys(run.counts).sort()).toEqual(['00', '11'])
    expect(run.counts['00'] / 4000).toBeCloseTo(0.5, 1)
    expect(run.mode).toBe('exact')
  })

  // The bug this whole feature exists to fix: a single run collapses, so the
  // probability panel reported one outcome at 100% and superposition looked
  // like it had vanished. Shots report the distribution the circuit actually has.
  it('reports the full distribution despite a terminal measurement', () => {
    const measured = circuit(2, [
      gate('H', [0], { column: 0 }),
      gate('CX', [1], { controls: [0], column: 1 }),
      gate('MEASURE', [0], { column: 2 }),
      gate('MEASURE', [1], { column: 2 }),
    ])

    // One run collapses to a single outcome...
    expect(Object.keys(simulate(measured, { rng: () => 0.1 }).probs)).toHaveLength(1)

    // ...but the shot distribution keeps both branches.
    const run = sampleShots(measured, 4000, { rng: seeded(3) })
    expect(run.mode).toBe('exact')
    expect(Object.keys(run.counts).sort()).toEqual(['00', '11'])
    expect(run.counts['11'] / 4000).toBeCloseTo(0.5, 1)
  })

  it('carries the exact distribution alongside the counts as a reference', () => {
    const run = sampleShots(circuit(1, [gate('H', [0])]), 512, { rng: seeded(5) })

    expect(run.exact['0']).toBeCloseTo(0.5, 12)
    expect(run.exact['1']).toBeCloseTo(0.5, 12)
  })

  it('is reproducible for a fixed rng seed', () => {
    const c = circuit(3, [
      gate('H', [0], { column: 0 }),
      gate('H', [1], { column: 0 }),
      gate('CCX', [2], { controls: [0, 1], column: 1 }),
    ])

    expect(sampleShots(c, 800, { rng: seeded(42) }).counts)
      .toEqual(sampleShots(c, 800, { rng: seeded(42) }).counts)
  })

  it('leaves an empty circuit at its initial state', () => {
    const run = sampleShots(circuit(2, []), 100, { rng: seeded(1) })

    expect(run.counts).toEqual({ '00': 100 })
  })
})

describe('shot sampling with mid-circuit measurement', () => {
  // H·H is the identity, so without the measurement every shot reads 0. The
  // measurement in between destroys the phase relationship and the result is a
  // coin flip — dephasing made visible, which a single collapsed run cannot show.
  const dephased = circuit(1, [
    gate('H', [0], { column: 0 }),
    gate('MEASURE', [0], { column: 1 }),
    gate('H', [0], { column: 2 }),
  ])

  it('uses the trajectory path', () => {
    expect(sampleShots(dephased, 400, { rng: seeded(9) }).mode).toBe('trajectory')
  })

  it('splits 50/50 where the unmeasured circuit is deterministic', () => {
    const clean = sampleShots(circuit(1, [
      gate('H', [0], { column: 0 }),
      gate('H', [0], { column: 1 }),
    ]), 1000, { rng: seeded(9) })
    expect(clean.counts).toEqual({ '0': 1000 })

    const run = sampleShots(dephased, 1500, { rng: seeded(9) })
    expect(run.counts['0'] / run.shots).toBeCloseTo(0.5, 1)
    expect(run.counts['1'] / run.shots).toBeCloseTo(0.5, 1)
    expect(run.exact['0']).toBeCloseTo(0.5, 1)
  })

  it('has no statevector to report for a mixed register', () => {
    expect(sampleShots(dephased, 200, { rng: seeded(2) }).amplitudes).toBeNull()
    expect(sampleShots(circuit(1, [gate('H', [0])]), 200, { rng: seeded(2) }).amplitudes)
      .not.toBeNull()
  })

  it('runs every requested shot when the circuit is cheap enough', () => {
    // One qubit, three gates: thousands of re-runs cost nothing, and an
    // arbitrary flat cap here would only add sampling noise for no reason.
    const run = sampleShots(dephased, MAX_SHOTS, { rng: seeded(4) })

    expect(run.shots).toBe(MAX_SHOTS)
    expect(totalCounts(run)).toBe(MAX_SHOTS)
    expect(run.truncated).toBe(false)
  })

  it('caps an expensive circuit and says so', () => {
    const wide = circuit(8, [
      ...Array.from({ length: 30 }, (_, k) => gate('H', [k % 8], { column: k })),
      gate('MEASURE', [0], { column: 30 }),
      gate('H', [0], { column: 31 }),
    ])
    const cap = trajectoryShotCap(wide)
    const run = sampleShots(wide, MAX_SHOTS, { rng: seeded(4) })

    expect(cap).toBeLessThan(MAX_SHOTS)
    expect(run.shots).toBe(cap)
    expect(totalCounts(run)).toBe(cap)
    expect(run.truncated).toBe(true)
  })

  it('never drops below a floor worth plotting', () => {
    // Widest register the model allows, deep enough that the work budget alone
    // would allow only a couple of dozen runs — too few to plot anything from.
    const huge = circuit(MAX_QUBITS, Array.from(
      { length: 600 },
      (_, k) => gate('H', [k % MAX_QUBITS], { column: k }),
    ))

    expect(trajectoryShotCap(huge)).toBe(256)
  })

  it('scales the cap with the cost of one run', () => {
    const cheap = circuit(2, [gate('H', [0], { column: 0 })])
    const middling = circuit(10, Array.from({ length: 60 }, (_, k) => gate('H', [k % 10], { column: k })))
    const dear = circuit(MAX_QUBITS, Array.from(
      { length: 600 },
      (_, k) => gate('H', [k % MAX_QUBITS], { column: k }),
    ))

    // Cheap enough to afford every preset, dear enough to sit on the floor,
    // and something in between that is neither.
    expect(trajectoryShotCap(cheap)).toBe(MAX_SHOTS)
    expect(trajectoryShotCap(dear)).toBe(256)
    expect(trajectoryShotCap(middling)).toBeGreaterThan(256)
    expect(trajectoryShotCap(middling)).toBeLessThan(MAX_SHOTS)
  })
})

// ── Classical register and feed-forward ──────────────────────────────────────

describe('classical register', () => {
  it('records each measurement into the bit named by its wire', () => {
    const sim = simulate(circuit(3, [
      gate('X', [0], { column: 0 }),
      gate('X', [2], { column: 0 }),
      gate('MEASURE', [0], { column: 1 }),
      gate('MEASURE', [2], { column: 1 }),
    ]))

    // q1 was never measured, so c1 stays unwritten rather than defaulting to 0.
    expect(sim.clbits).toEqual([1, null, 1])
  })

  it('leaves every bit unwritten when nothing measures', () => {
    expect(simulate(circuit(2, [gate('H', [0])])).clbits).toEqual([null, null])
  })
})

describe('conditional gates', () => {
  /** X on q1, gated on c0, after a Measure of q0 that is forced by `rng`. */
  const feedForward = (value) => circuit(2, [
    gate('X', [0], { column: 0 }),
    gate('MEASURE', [0], { column: 1 }),
    gate('X', [1], { column: 2, condition: { bit: 0, value } }),
  ])

  it('applies the gate when the classical bit matches', () => {
    // q0 is flipped to 1, so c0 == 1 and the conditional X fires.
    const sim = simulate(feedForward(1))

    expect(p(sim, '11')).toBeCloseTo(1, 12)
    expect(sim.skipped).toHaveLength(0)
  })

  it('skips the gate when the classical bit does not match', () => {
    const sim = simulate(feedForward(0))

    expect(p(sim, '01')).toBeCloseTo(1, 12)
    expect(sim.skipped).toHaveLength(1)
    expect(sim.skipped[0]).toMatchObject({ bit: 0, value: 0, actual: 1 })
  })

  it('skips a gate conditioned on a bit nothing has written', () => {
    const sim = simulate(circuit(2, [
      gate('X', [1], { column: 0, condition: { bit: 0, value: 0 } }),
    ]))

    // An unwritten bit is null, which matches neither 0 nor 1 — the gate must
    // not fire just because the value happens to look falsy.
    expect(p(sim, '00')).toBeCloseTo(1, 12)
    expect(sim.skipped[0]).toMatchObject({ actual: null })
  })

  it('reads the bit as it stood when the gate runs, not at the end', () => {
    const sim = simulate(circuit(2, [
      gate('X', [0], { column: 0 }),
      gate('MEASURE', [0], { column: 1 }),      // c0 = 1
      gate('X', [1], { column: 2, condition: { bit: 0, value: 1 } }),  // fires
      gate('X', [0], { column: 3 }),            // q0 back to 0
      gate('MEASURE', [0], { column: 4 }),      // c0 = 0, overwriting
    ]))

    expect(sim.clbits[0]).toBe(0)
    expect(p(sim, '10')).toBeCloseTo(1, 12)     // q1 kept the flip
  })

  it('forces trajectory sampling even with no mid-circuit measurement', () => {
    expect(needsTrajectorySampling(feedForward(1))).toBe(true)
  })
})

describe('teleportation', () => {
  // The protocol's whole claim is that q2 ends up holding q0's state whichever
  // of the four measurement outcomes came up. Nothing else in the sandbox tests
  // that a *conditional* correction restores a state rather than scrambling it.
  const teleport = () => circuit(3, [
    gate('H', [1], { column: 0 }),
    gate('CX', [2], { controls: [1], column: 1 }),
    gate('CX', [1], { controls: [0], column: 2 }),
    gate('H', [0], { column: 3 }),
    gate('MEASURE', [0], { column: 4 }),
    gate('MEASURE', [1], { column: 4 }),
    gate('X', [2], { column: 5, condition: { bit: 1, value: 1 } }),
    gate('Z', [2], { column: 6, condition: { bit: 0, value: 1 } }),
  ], ['|i>', '|0>', '|0>'])

  it('lands q2 in |i> for every measurement outcome', () => {
    const seen = new Set()
    for (const u of [0.05, 0.3, 0.55, 0.8, 0.95]) {
      const sim = simulate(teleport(), { rng: () => u })
      const v = sim.reducedStates[2]

      // |i> is the +y pole of the Bloch sphere.
      expect(v.x).toBeCloseTo(0, 10)
      expect(v.y).toBeCloseTo(1, 10)
      expect(v.z).toBeCloseTo(0, 10)
      seen.add(`${sim.clbits[0]}${sim.clbits[1]}`)
    }
    // The corrections are doing real work, not passing by luck on one branch.
    expect(seen.size).toBeGreaterThan(1)
  })

  it('leaves q0 and q1 with no trace of the state that moved', () => {
    const sim = simulate(teleport(), { rng: () => 0.3 })

    // Both are collapsed to a definite classical bit: |z| = 1 on each.
    expect(Math.abs(sim.reducedStates[0].z)).toBeCloseTo(1, 10)
    expect(Math.abs(sim.reducedStates[1].z)).toBeCloseTo(1, 10)
  })
})

// ── Multi-bit conditions ─────────────────────────────────────────────────────

describe('conditions over several bits', () => {
  /** Prepare c0=1, c1=0, then X on q2 gated on the given clauses. */
  const gated = (bits) => circuit(3, [
    gate('X', [0], { column: 0 }),
    gate('MEASURE', [0], { column: 1 }),   // c0 = 1
    gate('MEASURE', [1], { column: 1 }),   // c1 = 0
    gate('X', [2], { column: 2, condition: { bits } }),
  ])

  it('fires only when every clause holds', () => {
    const sim = simulate(gated([{ bit: 0, value: 1 }, { bit: 1, value: 0 }]))

    expect(p(sim, '101')).toBeCloseTo(1, 12)
    expect(sim.skipped).toHaveLength(0)
  })

  it('skips when one clause of two fails', () => {
    // c0 matches, c1 does not — an AND, not an OR.
    const sim = simulate(gated([{ bit: 0, value: 1 }, { bit: 1, value: 1 }]))

    expect(p(sim, '001')).toBeCloseTo(1, 12)
    expect(sim.skipped[0]).toMatchObject({ bit: 1, value: 1, actual: 0 })
  })

  it('skips when any clause reads an unwritten bit', () => {
    const sim = simulate(gated([{ bit: 0, value: 1 }, { bit: 2, value: 0 }]))

    expect(sim.skipped[0]).toMatchObject({ bit: 2, actual: null })
  })

  it('reports the whole clause list on a skip, not just the failing bit', () => {
    const sim = simulate(gated([{ bit: 0, value: 0 }, { bit: 1, value: 0 }]))

    expect(sim.skipped[0].clauses).toHaveLength(2)
  })
})

describe('three-qubit bit-flip code', () => {
  // The point of a two-bit syndrome: c3=1 alone cannot tell a q0 flip from a
  // q1 flip, so single-bit conditions can only ever repair one of the three.
  const withErrorOn = (wire) => circuit(5, [
    gate('CX', [1], { controls: [0], column: 0 }),
    gate('CX', [2], { controls: [0], column: 1 }),
    gate('X', [wire], { column: 2 }),
    gate('CX', [3], { controls: [0], column: 3 }),
    gate('CX', [3], { controls: [1], column: 4 }),
    gate('CX', [4], { controls: [1], column: 5 }),
    gate('CX', [4], { controls: [2], column: 6 }),
    gate('MEASURE', [3], { column: 7 }),
    gate('MEASURE', [4], { column: 7 }),
    gate('X', [0], { column: 8, condition: { bits: [{ bit: 3, value: 1 }, { bit: 4, value: 0 }] } }),
    gate('X', [1], { column: 8, condition: { bits: [{ bit: 3, value: 1 }, { bit: 4, value: 1 }] } }),
    gate('X', [2], { column: 8, condition: { bits: [{ bit: 3, value: 0 }, { bit: 4, value: 1 }] } }),
  ], ['|+>', '|0>', '|0>', '|0>', '|0>'])

  it.each([0, 1, 2])('recovers the encoded state after an X error on q%i', (wire) => {
    const sim = simulate(withErrorOn(wire))
    // Data qubits are the low three bits of the label (q4 q3 | q2 q1 q0).
    const data = {}
    for (const [label, prob] of Object.entries(sim.probs)) {
      const key = label.slice(2)
      data[key] = (data[key] || 0) + prob
    }

    expect(Object.keys(data).sort()).toEqual(['000', '111'])
    expect(data['000']).toBeCloseTo(0.5, 10)
    expect(data['111']).toBeCloseTo(0.5, 10)
  })

  it('fires exactly one correction per syndrome', () => {
    // Three corrections are drawn; two of them must always sit out.
    const sim = simulate(withErrorOn(1))

    expect(sim.skipped).toHaveLength(2)
  })
})

// ── Ensemble reduced states ──────────────────────────────────────────────────
//
// The Bloch view is the one amplitude-free reading, so it stays meaningful in
// trajectory mode where the Statevector and Q-sphere views have nothing honest
// to draw. That only holds if the vector really is the mixture's reduced state.

const length = v => Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)

describe('reduced states from sampling', () => {
  it('matches the pure state exactly when no measurement intervenes', () => {
    const c = circuit(2, [
      gate('H', [0], { column: 0 }),
      gate('CX', [1], { controls: [0], column: 1 }),
    ])
    const run = sampleShots(c, 100, { rng: seeded(1) })

    // Both halves of a Bell pair are maximally mixed: the vector is at the origin.
    run.reducedStates.forEach(v => expect(length(v)).toBeCloseTo(0, 10))
  })

  it('reports a mixed state for a dephased qubit rather than a pure one', () => {
    // H then measure then H: every trajectory leaves q0 pure (on the equator),
    // but the two branches point opposite ways, so the mixture is the origin.
    const dephased = circuit(1, [
      gate('H', [0], { column: 0 }),
      gate('MEASURE', [0], { column: 1 }),
      gate('H', [0], { column: 2 }),
    ])
    const run = sampleShots(dephased, 1200, { rng: seeded(8) })

    expect(run.mode).toBe('trajectory')
    expect(length(run.reducedStates[0])).toBeLessThan(0.15)
  })

  it('keeps a qubit the measurement never touched pure', () => {
    const c = circuit(2, [
      gate('H', [0], { column: 0 }),
      gate('MEASURE', [0], { column: 1 }),
      gate('H', [0], { column: 2 }),   // forces trajectory mode
      gate('X', [1], { column: 0 }),   // q1 is untouched by any of it
    ])
    const run = sampleShots(c, 400, { rng: seeded(6) })

    expect(run.reducedStates[1].z).toBeCloseTo(-1, 10)
    expect(length(run.reducedStates[1])).toBeCloseTo(1, 10)
  })

  it('recovers a pure teleported state from a mixed register', () => {
    // q0 and q1 are collapsed junk, but q2 carries |i> on every branch — so the
    // ensemble average for q2 is still a unit vector on the +y pole.
    const teleport = circuit(3, [
      gate('H', [1], { column: 0 }),
      gate('CX', [2], { controls: [1], column: 1 }),
      gate('CX', [1], { controls: [0], column: 2 }),
      gate('H', [0], { column: 3 }),
      gate('MEASURE', [0], { column: 4 }),
      gate('MEASURE', [1], { column: 4 }),
      gate('X', [2], { column: 5, condition: { bits: [{ bit: 1, value: 1 }] } }),
      gate('Z', [2], { column: 6, condition: { bits: [{ bit: 0, value: 1 }] } }),
    ], ['|i>', '|0>', '|0>'])
    const run = sampleShots(teleport, 300, { rng: seeded(12) })

    expect(run.mode).toBe('trajectory')
    expect(run.amplitudes).toBeNull()
    expect(run.reducedStates[2].y).toBeCloseTo(1, 10)
  })
})

// ── Noise ────────────────────────────────────────────────────────────────────
//
// Noise is a simulation setting, never part of the circuit: it must not change
// a single ideal result, and it must reach the sampler only through its option.

const chain = (n, type, count) => circuit(n, Array.from({ length: count }, (_, k) => gate(type, [0], { column: k })))
const noiseOf = (over) => ({ p1: 0, p2: 0, readout: 0, channel: 'depolarizing', ...over })

describe('noise is opt-in', () => {
  it('leaves the ideal path untouched when every rate is zero', () => {
    const c = circuit(2, [
      gate('H', [0], { column: 0 }),
      gate('CX', [1], { controls: [0], column: 1 }),
    ])
    const ideal = sampleShots(c, 500, { rng: seeded(3) })
    const zeroed = sampleShots(c, 500, { rng: seeded(3), noise: noiseOf({}) })

    expect(isNoisy(noiseOf({}))).toBe(false)
    expect(zeroed.mode).toBe('exact')
    expect(zeroed.counts).toEqual(ideal.counts)
  })

  it('forces trajectory sampling once any rate is non-zero', () => {
    // A plain Bell pair has no mid-circuit measurement and no condition, so
    // only the noise can push it off the one-simulation fast path.
    const c = circuit(2, [
      gate('H', [0], { column: 0 }),
      gate('CX', [1], { controls: [0], column: 1 }),
    ])

    expect(needsTrajectorySampling(c)).toBe(false)
    expect(sampleShots(c, 300, { rng: seeded(1), noise: noiseOf({ p1: 0.1 }) }).mode)
      .toBe('trajectory')
  })

  it('every preset but Off reports as noisy', () => {
    for (const preset of NOISE_PRESETS) {
      expect(isNoisy(preset)).toBe(preset.id !== 'off')
    }
  })

  it('is reproducible for a fixed seed', () => {
    const c = chain(1, 'X', 6)
    const noise = noiseOf({ p1: 0.2 })

    expect(sampleShots(c, 400, { rng: seeded(9), noise }).counts)
      .toEqual(sampleShots(c, 400, { rng: seeded(9), noise }).counts)
  })
})

describe('depolarizing channel', () => {
  const blochLen = v => Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)

  it('drives the qubit to the centre of the Bloch sphere as p rises', () => {
    const c = chain(1, 'X', 8)
    const lengths = [0, 0.05, 0.5].map(p1 =>
      blochLen(sampleShots(c, 1500, { rng: seeded(2), noise: noiseOf({ p1 }) }).reducedStates[0]))

    expect(lengths[0]).toBeCloseTo(1, 6)      // noiseless: still pure
    expect(lengths[1]).toBeLessThan(0.9)
    expect(lengths[2]).toBeLessThan(0.15)     // fully mixed
    expect(lengths[0]).toBeGreaterThan(lengths[1])
    expect(lengths[1]).toBeGreaterThan(lengths[2])
  })

  it('charges a two-qubit gate the two-qubit rate, not the one-qubit rate', () => {
    const c = circuit(2, [gate('CX', [1], { controls: [0], column: 0 })])
    // p1 is irrelevant to a CX; only p2 can disturb it.
    const onlyP1 = sampleShots(c, 800, { rng: seeded(4), noise: noiseOf({ p1: 0.5 }) })
    const onlyP2 = sampleShots(c, 800, { rng: seeded(4), noise: noiseOf({ p2: 0.5 }) })

    expect(onlyP1.counts).toEqual({ '00': 800 })
    expect(Object.keys(onlyP2.counts).length).toBeGreaterThan(1)
  })

  it('leaves barriers alone', () => {
    const c = circuit(1, Array.from({ length: 10 }, (_, k) => gate('BARRIER', [0], { column: k })))

    expect(sampleShots(c, 300, { rng: seeded(5), noise: noiseOf({ p1: 0.9 }) }).counts)
      .toEqual({ '0': 300 })
  })
})

describe('bit-flip channel', () => {
  it('only ever applies X, so |0> never acquires a phase or a superposition', () => {
    // A Z or Y error would put weight on both outcomes within a single run.
    // Under X errors alone every trajectory stays on a basis state.
    const c = chain(1, 'X', 6)
    for (let seed = 0; seed < 25; seed++) {
      const sim = simulate(c, { rng: seeded(seed), noise: noiseOf({ p1: 0.4, channel: 'bitflip' }) })
      const populated = Object.values(sim.probs)

      expect(populated).toHaveLength(1)
      expect(populated[0]).toBeCloseTo(1, 10)
    }
  })

  it('never fully mixes a qubit the way depolarizing does', () => {
    // X errors commute with Z measurement, so the Z component survives; only
    // depolarizing kills all three axes.
    const c = chain(1, 'X', 8)
    const bit = sampleShots(c, 1200, { rng: seeded(7), noise: noiseOf({ p1: 0.5, channel: 'bitflip' }) })

    expect(Math.abs(bit.reducedStates[0].z)).toBeLessThan(0.3)
    expect(bit.reducedStates[0].x).toBeCloseTo(0, 6)
    expect(bit.reducedStates[0].y).toBeCloseTo(0, 6)
  })
})

describe('readout error', () => {
  const measured = circuit(1, [gate('MEASURE', [0], { column: 0 })])

  it('misreports |0> at about the configured rate', () => {
    const run = sampleShots(measured, 4000, { rng: seeded(11), noise: noiseOf({ readout: 0.2 }) })

    expect((run.counts['1'] || 0) / run.shots).toBeCloseTo(0.2, 1)
  })

  it('flags the misread on the measurement it belongs to', () => {
    let misreads = 0
    for (let seed = 0; seed < 60; seed++) {
      const sim = simulate(measured, { rng: seeded(seed), noise: noiseOf({ readout: 0.5 }) })
      if (sim.measurements[0].misread) {
        misreads += 1
        // The recorded bit and the state agree — a misread is not a bookkeeping
        // trick, the register really reads the other value.
        expect(sim.clbits[0]).toBe(1)
        expect(sim.probs['1']).toBeCloseTo(1, 10)
      }
    }
    expect(misreads).toBeGreaterThan(10)
  })

  it('lets a conditional gate act on the misread bit', () => {
    // The failure error correction has to survive: a correction fired by a
    // syndrome that was never really there.
    const c = circuit(2, [
      gate('MEASURE', [0], { column: 0 }),
      gate('X', [1], { column: 1, condition: { bits: [{ bit: 0, value: 1 }] } }),
    ])
    const run = sampleShots(c, 2000, { rng: seeded(13), noise: noiseOf({ readout: 0.25 }) })

    // q0 is |0>, so without readout error the correction never fires and every
    // shot reads 00. A misread takes q0 to 1 (see the model note in
    // simulator.js) and fires the X on q1, giving 11 — never 10.
    expect((run.counts['11'] || 0) / run.shots).toBeCloseTo(0.25, 1)
    expect(run.counts['10']).toBeUndefined()
  })
})
