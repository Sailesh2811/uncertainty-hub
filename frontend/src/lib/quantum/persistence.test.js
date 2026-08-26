/**
 * Circuit persistence — the portable interchange form.
 *
 * A saved project, a shared link and the notebook's embedded circuit all go
 * through `toPortable`. Anything the portable form forgets is lost silently:
 * the circuit still loads, it just quietly computes something else. That makes
 * round-tripping every field a correctness test, not a serialisation detail.
 */

import { describe, expect, it } from 'vitest'
import {
  circuitFromJSON,
  circuitToJSON,
  circuitToPortable,
  decodeShare,
  encodeShare,
  portableToCircuit,
} from './persistence.js'
import { emptyCircuit, placeNewGate } from './circuitModel.js'
import { GATE_DEFS } from './gates.js'

/** Measure q0, then a conditional X on q1 and an unconditional H on q1. */
function conditionalCircuit() {
  return {
    ...emptyCircuit(3),
    inits: ['|+>', '|0>', '|i>'],
    gates: [
      { id: 'a', type: 'MEASURE', targets: [0], controls: [], column: 0 },
      { id: 'b', type: 'X', targets: [1], controls: [], column: 1, condition: { bits: [{ bit: 0, value: 1 }] } },
      { id: 'c', type: 'RZ', targets: [1], controls: [], params: [Math.PI / 3], column: 2 },
      { id: 'd', type: 'Z', targets: [2], controls: [], column: 3,
        condition: { bits: [{ bit: 0, value: 0 }, { bit: 2, value: 1 }] } },
    ],
  }
}

const conditions = c => c.gates.map(g => g.condition ?? null)
const ONE_BIT = { bits: [{ bit: 0, value: 1 }] }
const TWO_BIT = { bits: [{ bit: 0, value: 0 }, { bit: 2, value: 1 }] }

describe('portable round-trip', () => {
  it('preserves conditions through the in-memory portable form', () => {
    const back = portableToCircuit(circuitToPortable(conditionalCircuit()))

    expect(conditions(back)).toEqual([null, ONE_BIT, null, TWO_BIT])
  })

  it('preserves conditions through JSON export and import', () => {
    const back = circuitFromJSON(circuitToJSON(conditionalCircuit()))

    expect(conditions(back)).toEqual([null, ONE_BIT, null, TWO_BIT])
    expect(back.gates[2].params[0]).toBeCloseTo(Math.PI / 3, 12)
    expect(back.inits).toEqual(['|+>', '|0>', '|i>'])
  })

  it('preserves conditions through a share link', () => {
    const back = decodeShare(encodeShare(conditionalCircuit()))

    expect(conditions(back)).toEqual([null, ONE_BIT, null, TWO_BIT])
  })

  it('regenerates ids rather than carrying stale ones', () => {
    const back = portableToCircuit(circuitToPortable(conditionalCircuit()))

    expect(back.gates.map(g => g.id)).not.toContain('a')
    expect(new Set(back.gates.map(g => g.id)).size).toBe(back.gates.length)
  })
})

describe('backward and forward compatibility', () => {
  it('omits the condition key entirely for an unconditional circuit', () => {
    // Files written before classical control must keep byte-identical output,
    // or every saved project shows as changed the first time it is re-saved.
    const plain = { ...emptyCircuit(2), gates: [{ id: 'x', type: 'H', targets: [0], controls: [], column: 0 }] }

    expect(circuitToPortable(plain).g[0]).not.toHaveProperty('cond')
  })

  it('reads a single-bit condition written before multi-bit support', () => {
    // Old files and share links wrote a bare [bit, value] pair.
    const legacy = '{"n":2,"i":["|0>","|0>"],"g":[{"t":"X","tg":[1],"c":[],"col":0,"cond":[0,1]}]}'

    expect(circuitFromJSON(legacy).gates[0].condition).toEqual({ bits: [{ bit: 0, value: 1 }] })
  })

  it('loads a pre-classical-control file without inventing conditions', () => {
    const legacy = '{"n":2,"i":["|0>","|0>"],"g":[{"t":"H","tg":[0],"c":[],"col":0}]}'

    expect(circuitFromJSON(legacy).gates[0].condition).toBeUndefined()
  })

  it('drops a condition pointing past the end of the register', () => {
    // The file may have been saved on a wider circuit; a gate that can never
    // fire is worse than an unconditional one.
    const wide = '{"n":2,"i":["|0>","|0>"],"g":[{"t":"X","tg":[0],"c":[],"col":0,"cond":[[5,1]]}]}'
    const back = circuitFromJSON(wide)

    expect(back.gates).toHaveLength(1)
    expect(back.gates[0].condition).toBeNull()
  })

  it('ignores a malformed condition rather than throwing', () => {
    const junk = '{"n":2,"i":["|0>","|0>"],"g":[{"t":"X","tg":[0],"c":[],"col":0,"cond":"yes"}]}'

    expect(circuitFromJSON(junk).gates[0].condition).toBeUndefined()
  })

  it('keeps the clauses that still fit when one falls off the register', () => {
    const mixed = '{"n":2,"i":["|0>","|0>"],"g":[{"t":"X","tg":[0],"c":[],"col":0,"cond":[[1,1],[7,0]]}]}'

    expect(circuitFromJSON(mixed).gates[0].condition).toEqual({ bits: [{ bit: 1, value: 1 }] })
  })

  it('rejects a file that is not a circuit at all', () => {
    expect(() => circuitFromJSON('{"hello":1}')).toThrow()
  })
})

describe('catalogue coverage', () => {
  it.each(Object.keys(GATE_DEFS))('%s survives a save and load', (type) => {
    // fromPortable drops any gate type it does not recognise. A gate that is
    // placeable but not loadable vanishes from a saved project in silence.
    const saved = placeNewGate(emptyCircuit(8), type, 0, 0)
    const back = circuitFromJSON(circuitToJSON(saved))

    expect(back.gates.map(g => g.type)).toEqual([type])
  })
})
