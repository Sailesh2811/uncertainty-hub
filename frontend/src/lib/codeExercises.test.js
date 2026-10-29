import { describe, it, expect } from 'vitest'
import { outputMatches, verdictFor, sdkOf } from './codeExercises.js'

describe('code exercise checks', () => {
  it('matches every expected string, in order', () => {
    expect(outputMatches('a = 1\nb = 2\n', ['a = 1', 'b = 2'])).toBe(true)
    expect(outputMatches('b = 2\na = 1\n', ['a = 1', 'b = 2'])).toBe(false)
    expect(outputMatches('a = 1\n', ['a = 1', 'b = 2'])).toBe(false)
    expect(outputMatches('anything', [])).toBe(true)
  })

  it('calls a failed or erroring run an error, whatever it printed', () => {
    expect(verdictFor({ ok: false, failed: false, stdout: 'a = 1' }, ['a = 1'])).toBe('error')
    expect(verdictFor({ ok: false, failed: true, stdout: '' }, [])).toBe('error')
    expect(verdictFor(null, [])).toBe('error')
    expect(verdictFor({ ok: true, stdout: 'a = 1' }, ['a = 1'])).toBe('pass')
    expect(verdictFor({ ok: true, stdout: 'a = 2' }, ['a = 1'])).toBe('differs')
  })

  it('opens a program in the Compiler under the framework it imports', () => {
    expect(sdkOf('import cirq\n')).toBe('cirq')
    expect(sdkOf('import numpy as np\nimport pennylane as qml\n')).toBe('pennylane')
    expect(sdkOf('from qiskit import QuantumCircuit\n')).toBe('qiskit')
    expect(sdkOf('import qutip as qt\n')).toBe('qiskit')
  })
})
