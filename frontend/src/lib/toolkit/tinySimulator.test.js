import { describe, expect, it } from 'vitest'
import {
  GATES, PRESETS, apply, cnot, formatAmp, formatState, kron, label, largestGap, lift, liftFactors, memoryBytes,
  norm, phaseDeg, probabilities, qiskitLabel, readableBytes, runCircuit, sampleShots, zeroState,
} from './tinySimulator.js'

const R = Math.SQRT1_2
const close = (got, want) => {
  expect(got).toHaveLength(want.length)
  want.forEach(([re, im], i) => {
    expect(got[i][0]).toBeCloseTo(re, 12)
    expect(got[i][1]).toBeCloseTo(im, 12)
  })
}
const preset = (id) => PRESETS.find((p) => p.id === id)
const finalState = (id) => { const p = preset(id); return runCircuit(p.n, p.ops).at(-1) }

describe('tinySimulator: the numbers the code track prints', () => {
  it('starts in |0...0> with 2^n amplitudes and length 1 (step 1)', () => {
    for (const n of [1, 2, 3, 4]) {
      const psi = zeroState(n)
      expect(psi).toHaveLength(2 ** n)
      expect(norm(psi)).toBe(1)
    }
    expect(norm([[1, 0], [1, 0]])).toBeCloseTo(Math.SQRT2, 12)
    expect(norm([[0.6, 0], [0, 0.8]])).toBeCloseTo(1, 12)
  })

  it('applies one-qubit gates (step 2)', () => {
    close(apply(GATES.X, zeroState(1)), [[0, 0], [1, 0]])
    close(apply(GATES.H, zeroState(1)), [[R, 0], [R, 0]])
    close(apply(GATES.H, apply(GATES.H, zeroState(1))), [[1, 0], [0, 0]])
    close(apply(GATES.S, apply(GATES.H, zeroState(1))), [[R, 0], [0, R]])
  })

  it('lifts a gate with qubit 0 on the left, the reverse of Qiskit (step 3)', () => {
    expect(lift('H', 1, 3)).toHaveLength(8)
    expect(liftFactors('H', 0, 3)).toEqual(['H', 'I', 'I'])
    const x0 = apply(lift('X', 0, 2), zeroState(2))
    expect(x0.findIndex((a) => a[0] === 1)).toBe(2)
    expect(label(2, 2)).toBe('10')
    expect(label(4, 3)).toBe('100')
    expect(qiskitLabel(4, 3)).toBe('001')
    close(apply(lift('H', 2, 3), zeroState(3)), [[R, 0], [R, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]])
  })

  it('kron(X, H) equals X on qubit 0 times H on qubit 1', () => {
    const a = kron(GATES.X, GATES.H)
    const L = lift('X', 0, 2)
    const Rm = lift('H', 1, 2)
    const prod = L.map((row) => Rm[0].map((_, j) => row.reduce((s, m, k) => [s[0] + m[0] * Rm[k][j][0] - m[1] * Rm[k][j][1], s[1] + m[0] * Rm[k][j][1] + m[1] * Rm[k][j][0]], [0, 0])))
    prod.forEach((row, i) => row.forEach((v, j) => { expect(v[0]).toBeCloseTo(a[i][j][0], 12); expect(v[1]).toBeCloseTo(a[i][j][1], 12) }))
  })

  it('builds CNOT for any pair (step 4)', () => {
    const M = cnot(0, 1, 2)
    // |10> (index 2) goes to |11> (index 3)
    expect(M[3][2]).toEqual([1, 0])
    expect(M[2][3]).toEqual([1, 0])
    expect(cnot(1, 0, 2)[3][1]).toEqual([1, 0])
    expect(cnot(0, 2, 3)[5][4]).toEqual([1, 0])
  })

  it('makes the Bell, GHZ and reference states (steps 4, 6, 7)', () => {
    close(finalState('bell'), [[R, 0], [0, 0], [0, 0], [R, 0]])
    close(finalState('ghz'), [[R, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [R, 0]])
    close(finalState('reference'), [[0.5, 0], [0.5, 0], [0, 0.5], [0, -0.5]])
    close(finalState('interference'), [[0, 0], [1, 0]])
    expect(formatState(finalState('ghz'), 3)).toBe('0.7071|000⟩ + 0.7071|111⟩')
    expect(formatState(finalState('reference'), 2)).toBe('0.5|00⟩ + 0.5|01⟩ + 0.5i|10⟩ − 0.5i|11⟩')
  })

  it('agrees with the code track and with Qiskit on a mixed circuit', () => {
    // X 0, H 1, CX 1->2, S 2, CX 0->2, H 2. The code track's run() printed
    // 0.5|100> - 0.5|101> + 0.5i|110> + 0.5i|111> (backend venv, numpy), and
    // Qiskit's Statevector gave the same amplitudes at the bit-reversed labels.
    const ops = [['X', [0]], ['H', [1]], ['CX', [1, 2]], ['S', [2]], ['CX', [0, 2]], ['H', [2]]].map(([gate, qubits]) => ({ gate, qubits }))
    const psi = runCircuit(3, ops).at(-1)
    close(psi, [[0, 0], [0, 0], [0, 0], [0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, 0.5]])
    expect(formatState(psi, 3)).toBe('0.5|100⟩ − 0.5|101⟩ + 0.5i|110⟩ + 0.5i|111⟩')
    expect([4, 5, 6, 7].map((i) => qiskitLabel(i, 3))).toEqual(['001', '101', '011', '111'])
  })

  it('samples only the possible outcomes, repeatably (step 5)', () => {
    const p = probabilities(finalState('bell'))
    expect(p.map((x) => Number(x.toFixed(4)))).toEqual([0.5, 0, 0, 0.5])
    const a = sampleShots(p, 1000, 42)
    expect(a).toEqual(sampleShots(p, 1000, 42))
    expect(a[1] + a[2]).toBe(0)
    expect(a[0] + a[3]).toBe(1000)
    expect(largestGap(a, p)).toBeLessThan(0.06)
    const tilted = sampleShots([0.36, 0.64], 10000, 3)
    expect(Math.abs(tilted[1] / 10000 - 0.64)).toBeLessThan(0.02)
  })

  it('counts memory as 16 bytes per amplitude (step 7)', () => {
    expect(memoryBytes(3)).toBe(128)
    expect(memoryBytes(10)).toBe(16384)
    expect(memoryBytes(30)).toBe(17179869184)
    expect(readableBytes(memoryBytes(10))).toBe('16 KiB')
    expect(readableBytes(memoryBytes(20))).toBe('16 MiB')
    expect(readableBytes(memoryBytes(30))).toBe('16 GiB')
    expect(readableBytes(memoryBytes(40))).toBe('16 TiB')
    expect(readableBytes(128)).toBe('128 bytes')
  })

  it('formats amplitudes and phases for display', () => {
    expect(formatAmp([R, 0])).toBe('0.7071')
    expect(formatAmp([0, -0.5])).toBe('−0.5i')
    expect(formatAmp([0, 1])).toBe('i')
    // H, S, H on one qubit: (1 + i)/2 and (1 − i)/2, bracketed so each reads as one amplitude
    const hsh = runCircuit(1, [{ gate: 'H', qubits: [0] }, { gate: 'S', qubits: [0] }, { gate: 'H', qubits: [0] }]).at(-1)
    expect(formatState(hsh, 1)).toBe('(0.5 + 0.5i)|0⟩ + (0.5 − 0.5i)|1⟩')
    expect(formatAmp([-1e-17, 0])).toBe('0')
    expect(phaseDeg([0, 0.5])).toBeCloseTo(90, 9)
    expect(phaseDeg([0, -0.5])).toBeCloseTo(270, 9)
    expect(phaseDeg([0, 0])).toBeNull()
  })
})
