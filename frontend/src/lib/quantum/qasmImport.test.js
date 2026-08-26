/**
 * OpenQASM 2 import.
 *
 * The text comes from outside the app — a paper, another tool, a person typing
 * — so the parser's contract is that it never silently shortens a circuit. A
 * gate it cannot represent must surface as a warning, and a file it cannot use
 * at all must throw rather than hand back something half-built.
 *
 * The round-trip tests compare what the circuits *do*, not how they are
 * spelled: QASM has no notion of an initial-state preset, so a |+> init comes
 * back as a real H gate. Same circuit, different representation.
 */

import { describe, expect, it } from 'vitest'
import { circuitFromQASM, evalAngle, looksLikeQASM } from './qasmImport.js'
import { generateQASM } from './codegen.js'
import { simulate } from './simulator.js'
import { TEMPLATES } from './templates.js'
import { MAX_QUBITS } from './circuitModel.js'

/** Outcome distribution, rounded so two spellings of one circuit compare equal. */
function dist(circuit) {
  const probs = simulate(circuit, { rng: () => 0.5 }).probs
  return Object.fromEntries(
    Object.entries(probs)
      .filter(([, p]) => p > 1e-9)
      .map(([label, p]) => [label, Math.round(p * 1000) / 1000]),
  )
}

const parse = src => circuitFromQASM(src).circuit

describe('round-tripping the sandbox own export', () => {
  it.each(TEMPLATES.map(t => [t.id, t]))('%s survives export and re-import', (_id, template) => {
    const original = template.make()
    const { circuit, warnings } = circuitFromQASM(generateQASM(original))

    expect(warnings).toEqual([])
    expect(circuit.numQubits).toBe(original.numQubits)
    expect(dist(circuit)).toEqual(dist(original))
  })

  it('rebuilds a multi-bit condition from the register comment', () => {
    // generateQASM packs the bits into k0 and names them in a comment; without
    // reading that back, a syndrome condition could not survive the trip.
    const bitFlip = TEMPLATES.find(t => t.id === 'bit-flip-code').make()
    const circuit = parse(generateQASM(bitFlip))
    const conditions = circuit.gates.filter(g => g.condition).map(g => g.condition)

    expect(conditions).toHaveLength(3)
    expect(conditions).toContainEqual({ bits: [{ bit: 3, value: 1 }, { bit: 4, value: 0 }] })
    expect(conditions).toContainEqual({ bits: [{ bit: 3, value: 1 }, { bit: 4, value: 1 }] })
    expect(conditions).toContainEqual({ bits: [{ bit: 3, value: 0 }, { bit: 4, value: 1 }] })
  })

  it('does not mistake a condition-register copy for a second measurement', () => {
    const bitFlip = TEMPLATES.find(t => t.id === 'bit-flip-code').make()
    const circuit = parse(generateQASM(bitFlip))

    expect(circuit.gates.filter(g => g.type === 'MEASURE')).toHaveLength(2)
  })
})

describe('parsing hand-written QASM', () => {
  const bell = `
    OPENQASM 2.0;
    include "qelib1.inc";
    qreg q[2];
    creg c[2];
    h q[0];
    cx q[0],q[1];
    measure q[0] -> c[0];
  `

  it('reads a plain circuit', () => {
    const circuit = parse(bell)

    expect(circuit.numQubits).toBe(2)
    expect(circuit.gates.map(g => g.type)).toEqual(['H', 'CX', 'MEASURE'])
    expect(circuit.gates[1]).toMatchObject({ controls: [0], targets: [1] })
  })

  it('tolerates comments, blank lines and several statements per line', () => {
    const messy = 'OPENQASM 2.0; qreg q[2]; // a register\n\nh q[0]; cx q[0],q[1];\n// trailing note'

    expect(parse(messy).gates.map(g => g.type)).toEqual(['H', 'CX'])
  })

  it('keeps source order on each wire', () => {
    const circuit = parse('qreg q[1]; x q[0]; h q[0]; z q[0];')
    const order = [...circuit.gates].sort((a, b) => a.column - b.column).map(g => g.type)

    expect(order).toEqual(['X', 'H', 'Z'])
  })

  it('accepts the aliases other tools emit', () => {
    const circuit = parse('qreg q[3]; cnot q[0],q[1]; cu1(pi/2) q[0],q[1]; toffoli q[0],q[1],q[2];')

    expect(circuit.gates.map(g => g.type)).toEqual(['CX', 'CP', 'CCX'])
  })

  it('reads a single-bit condition from a one-wide register', () => {
    const src = 'qreg q[2]; creg c0[1]; measure q[0] -> c0[0]; if (c0==1) x q[1];'

    expect(parse(src).gates.find(g => g.condition).condition)
      .toEqual({ bits: [{ bit: 0, value: 1 }] })
  })
})

describe('angle expressions', () => {
  it.each([
    ['pi', Math.PI],
    ['-pi', -Math.PI],
    ['pi/2', Math.PI / 2],
    ['-pi/4', -Math.PI / 4],
    ['0.5*pi', Math.PI / 2],
    ['2*pi/3', (2 * Math.PI) / 3],
    ['(pi + pi)/4', Math.PI / 2],
    ['1.5', 1.5],
    ['0', 0],
  ])('evaluates %s', (text, expected) => {
    expect(evalAngle(text)).toBeCloseTo(expected, 12)
  })

  it('carries the angle onto the gate', () => {
    const circuit = parse('qreg q[1]; rx(pi/2) q[0];')

    expect(circuit.gates[0].params[0]).toBeCloseTo(Math.PI / 2, 12)
  })

  it('rejects nonsense rather than guessing a value', () => {
    expect(() => evalAngle('pi/')).toThrow()
    expect(() => evalAngle('((pi)')).toThrow()
    expect(() => evalAngle('')).toThrow()
  })

  it('reports a bad angle as a warning and drops only that gate', () => {
    const { circuit, warnings } = circuitFromQASM('qreg q[1]; h q[0]; rx(wobble) q[0]; z q[0];')

    expect(circuit.gates.map(g => g.type)).toEqual(['H', 'Z'])
    expect(warnings).toHaveLength(1)
  })
})

describe('what it refuses, and how', () => {
  it('throws when there is no register to build on', () => {
    expect(() => circuitFromQASM('h q[0];')).toThrow(/qreg/)
  })

  it('throws when the circuit is wider than the simulator', () => {
    expect(() => circuitFromQASM(`qreg q[${MAX_QUBITS + 1}];`)).toThrow(/at most/)
  })

  it('warns about a gate it cannot represent instead of dropping it silently', () => {
    const { circuit, warnings } = circuitFromQASM('qreg q[1]; h q[0]; u3(0,0,0) q[0];')

    expect(circuit.gates.map(g => g.type)).toEqual(['H'])
    expect(warnings[0]).toMatch(/u3/)
  })

  it('warns when a gate is given the wrong number of qubits', () => {
    const { warnings } = circuitFromQASM('qreg q[2]; cx q[0];')

    expect(warnings[0]).toMatch(/takes 2/)
  })

  it('warns about a qubit outside the register', () => {
    const { circuit, warnings } = circuitFromQASM('qreg q[2]; h q[0]; h q[5];')

    expect(circuit.gates).toHaveLength(1)
    expect(warnings[0]).toMatch(/outside/)
  })

  it('warns about a condition on an undeclared register', () => {
    const { circuit, warnings } = circuitFromQASM('qreg q[2]; if (zz==1) x q[1];')

    expect(circuit.gates).toHaveLength(0)
    expect(warnings[0]).toMatch(/zz/)
  })

  it('ignores gate and opaque declarations rather than choking on them', () => {
    const src = 'qreg q[1];\ngate mygate a { h a; }\nh q[0];'

    expect(circuitFromQASM(src).warnings).toEqual([])
  })
})

describe('barriers', () => {
  it('reads the whole-register form other tools emit', () => {
    const { circuit, warnings } = circuitFromQASM('qreg q[3]; h q[0]; barrier q; h q[1];')
    const barrier = circuit.gates.find(g => g.type === 'BARRIER')

    expect(warnings).toEqual([])
    expect(barrier.targets).toEqual([0, 1, 2])
  })

  it('spans the register even when the source named one qubit', () => {
    const { circuit } = circuitFromQASM('qreg q[3]; barrier q[0];')

    expect(circuit.gates[0].targets).toEqual([0, 1, 2])
  })

  it('reads a bare barrier with no qubit list at all', () => {
    const { circuit } = circuitFromQASM('qreg q[2]; barrier;')

    expect(circuit.gates[0].targets).toEqual([0, 1])
  })
})

describe('looksLikeQASM', () => {
  it('recognises QASM and rejects the sandbox JSON format', () => {
    expect(looksLikeQASM('OPENQASM 2.0;')).toBe(true)
    expect(looksLikeQASM('qreg q[2];')).toBe(true)
    expect(looksLikeQASM('{"n":2,"i":["|0>"],"g":[]}')).toBe(false)
  })
})
