import { describe, it, expect } from 'vitest'
import { simulate } from '../../lib/quantum/simulator.js'
import { presetCircuit } from './multiQubitPresets.js'

function probs(key) {
  return simulate(presetCircuit(key), { ignoreMeasurement: true }).probs
}

describe('multi qubit lab presets', () => {
  it('the Bell preset is (|00⟩ + |11⟩)/√2', () => {
    const p = probs('bell')
    expect(p['00']).toBeCloseTo(0.5, 9)
    expect(p['11']).toBeCloseTo(0.5, 9)
  })

  it('the GHZ preset is (|000⟩ + |111⟩)/√2', () => {
    const p = probs('ghz')
    expect(p['000']).toBeCloseTo(0.5, 9)
    expect(p['111']).toBeCloseTo(0.5, 9)
  })

  it('the W preset puts a third on each single 1, all with the same sign', () => {
    const { amplitudes } = simulate(presetCircuit('w'), { ignoreMeasurement: true })
    for (const label of ['001', '010', '100']) {
      expect(amplitudes[label].real).toBeCloseTo(1 / Math.sqrt(3), 9)
      expect(amplitudes[label].imag).toBeCloseTo(0, 9)
    }
    for (const label of ['000', '011', '101', '110', '111']) {
      expect(Math.hypot(amplitudes[label].real, amplitudes[label].imag)).toBeCloseTo(0, 9)
    }
  })
})
