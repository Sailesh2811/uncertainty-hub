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
import { simulate } from './simulator.js'

let seq = 0
/** A gate with an auto id; column defaults to 0 so ordering is explicit. */
function gate(type, targets, { controls = [], params, column = 0 } = {}) {
  seq += 1
  return { id: `t${seq}`, type, targets, controls, params, column }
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
