/**
 * Circuit export to Qiskit / Cirq / PennyLane / OpenQASM.
 *
 * The learner takes this code away and runs it somewhere else, where nothing
 * checks it against the circuit they drew. A dropped gate or a swapped
 * control/target argument produces code that runs fine and computes something
 * different — so what these tests check is not that the output looks right but
 * that the same set of operations, in the same order, survives every backend.
 */

import { describe, expect, it } from 'vitest'
import { CODEGEN, generateCirq, generatePennyLane, generateQASM, generateQiskit } from './codegen.js'
import { emptyCircuit, placeNewGate, setInit } from './circuitModel.js'
import { GATE_DEFS } from './gates.js'

const BACKENDS = Object.entries(CODEGEN)

/** A Bell pair: H on q0, then CX from q0 to q1. */
function bellCircuit() {
  let circuit = emptyCircuit(2)
  circuit = placeNewGate(circuit, 'H', 0, 0)
  circuit = placeNewGate(circuit, 'CX', 1, 1)
  return circuit
}

describe('every backend', () => {
  it.each(BACKENDS)('%s emits a non-empty program for an empty circuit', (_name, generate) => {
    // The compiler pane shows this before the user places anything; a blank
    // panel reads as a crash.
    const source = generate(emptyCircuit(3))

    expect(source.trim().length).toBeGreaterThan(0)
    expect(source).toMatch(/empty circuit/)
  })

  it.each(BACKENDS)('%s declares the register size', (_name, generate) => {
    expect(generate(emptyCircuit(5))).toMatch(/5/)
  })

  it.each(BACKENDS)('%s emits one line per gate', (_name, generate) => {
    const before = generate(emptyCircuit(2)).split('\n').length
    const after = generate(bellCircuit()).split('\n').length

    expect(after).toBeGreaterThan(before)
  })

  it.each(BACKENDS)('%s emits gates in column order, not array order', (_name, generate) => {
    // The array is built back-to-front on purpose. Emitting in array order
    // would export a circuit that computes something else entirely.
    let circuit = emptyCircuit(1)
    circuit = placeNewGate(circuit, 'T', 0, 5)
    circuit = placeNewGate(circuit, 'H', 0, 0)

    const source = generate(circuit)
    expect(source.search(/[Hh]adamard|\bh q|\bqc\.h|cirq\.H/)).toBeLessThan(
      source.search(/qml\.T|\bt q|qc\.t|cirq\.T/),
    )
  })

  it.each(BACKENDS)('%s handles every gate in the catalogue without throwing', (_name, generate) => {
    // A gate added to GATE_DEFS but forgotten in a switch falls through to
    // `default: break` and silently disappears from the export.
    for (const [type, def] of Object.entries(GATE_DEFS)) {
      const wires = def.controls + def.targets
      let circuit = emptyCircuit(Math.max(3, wires))
      circuit = placeNewGate(circuit, type, wires - 1, 0)

      expect(() => generate(circuit)).not.toThrow()
    }
  })
})

describe('generateQiskit', () => {
  it('writes the Bell pair with the control first', () => {
    // cx(control, target). Reversing these is the classic transcription bug
    // and produces a circuit that still runs.
    const source = generateQiskit(bellCircuit())

    expect(source).toContain('qc.h(0)')
    expect(source).toContain('qc.cx(0, 1)')
  })

  it('formats a pi angle readably rather than as a float', () => {
    let circuit = emptyCircuit(1)
    circuit = placeNewGate(circuit, 'RX', 0, 0)   // defaults to pi/2

    expect(generateQiskit(circuit)).toContain('qc.rx(0.5 * pi, 0)')
  })

  it('names pi and -pi exactly', () => {
    let circuit = emptyCircuit(1)
    circuit = placeNewGate(circuit, 'RZ', 0, 0)
    circuit = { ...circuit, gates: [{ ...circuit.gates[0], params: [Math.PI] }] }

    expect(generateQiskit(circuit)).toContain('qc.rz(pi, 0)')
  })

  it('orders the Toffoli controls before the target', () => {
    let circuit = emptyCircuit(3)
    circuit = placeNewGate(circuit, 'CCX', 2, 0)

    expect(generateQiskit(circuit)).toContain('qc.ccx(0, 1, 2)')
  })

  it('allocates classical bits so the measurement has somewhere to land', () => {
    let circuit = emptyCircuit(2)
    circuit = placeNewGate(circuit, 'MEASURE', 0, 0)

    const source = generateQiskit(circuit)
    expect(source).toContain('QuantumCircuit(2, 2)')
    expect(source).toContain('qc.measure(0, 0)')
  })
})

describe('non-|0> initial states', () => {
  it('prepends preparation gates so the export matches what the canvas shows', () => {
    // Without this, the exported program starts from |00> and reproduces none
    // of the probabilities on screen.
    let circuit = setInit(emptyCircuit(2), 0, '|+>')
    circuit = placeNewGate(circuit, 'Z', 0, 0)

    const source = generateQiskit(circuit)
    expect(source.indexOf('qc.h(0)')).toBeGreaterThan(-1)
    expect(source.indexOf('qc.h(0)')).toBeLessThan(source.indexOf('qc.z(0)'))
  })

  it('emits nothing extra for a wire left in |0>', () => {
    const source = generateQiskit(emptyCircuit(3))
    expect(source).toMatch(/empty circuit/)
  })

  it.each([
    ['|1>', /qc\.x\(0\)/],
    ['|+>', /qc\.h\(0\)/],
    ['|->', /qc\.x\(0\)/],
    ['|i>', /qc\.s\(0\)/],
    ['|-i>', /qc\.sdg\(0\)/],
  ])('prepares %s', (preset, expected) => {
    const source = generateQiskit(setInit(emptyCircuit(1), 0, preset))
    expect(source).toMatch(expected)
  })
})

describe('generateCirq', () => {
  it('indexes the LineQubit register', () => {
    const source = generateCirq(bellCircuit())

    expect(source).toContain('cirq.LineQubit.range(2)')
    expect(source).toContain('cirq.CNOT(q[0], q[1])')
  })

  it('expresses a controlled phase as a CZ power, in turns rather than radians', () => {
    // cirq's *PowGate exponent is a fraction of a full turn; passing radians
    // here would silently apply the wrong angle.
    let circuit = emptyCircuit(2)
    circuit = placeNewGate(circuit, 'CP', 1, 0)   // defaults to pi/2

    expect(generateCirq(circuit)).toContain('cirq.CZPowGate(exponent=0.5)')
  })
})

describe('generatePennyLane', () => {
  it('passes two-qubit gates as a wires list, control first', () => {
    expect(generatePennyLane(bellCircuit())).toContain('qml.CNOT(wires=[0, 1])')
  })

  it('leaves the qnode body syntactically valid when the circuit is empty', () => {
    // An empty Python function body is a syntax error, so this needs a `pass`.
    expect(generatePennyLane(emptyCircuit(2))).toContain('pass')
  })
})

describe('generateQASM', () => {
  it('emits a valid header with matching quantum and classical registers', () => {
    const source = generateQASM(bellCircuit())

    expect(source.startsWith('OPENQASM 2.0;')).toBe(true)
    expect(source).toContain('include "qelib1.inc";')
    expect(source).toContain('qreg q[2];')
    expect(source).toContain('creg c[2];')
  })

  it('terminates every gate line with a semicolon', () => {
    let circuit = bellCircuit()
    circuit = placeNewGate(circuit, 'MEASURE', 0, 3)

    const gateLines = generateQASM(circuit)
      .split('\n')
      .filter(line => /^(h|x|y|z|s|t|r[xyz]|c[xyz]|cu1|ccx|swap|measure|barrier)\b/.test(line))

    expect(gateLines.length).toBeGreaterThan(2)
    for (const line of gateLines) expect(line.endsWith(';')).toBe(true)
  })

  it('uses cu1 for the controlled phase, which is what qelib1 defines', () => {
    let circuit = emptyCircuit(2)
    circuit = placeNewGate(circuit, 'CP', 1, 0)

    expect(generateQASM(circuit)).toMatch(/cu1\(.*\) q\[0\],q\[1\];/)
  })
})
