import { describe, it, expect } from 'vitest'
import { bestChain, noiseFromDevice } from './calibration.js'
import { simulate, sampleShots, isNoisy } from './simulator.js'
import { emptyCircuit, placeNewGate } from './circuitModel.js'

// A five-qubit line where qubit 2 is bad and the 3–4 coupler is best.
const device = {
  name: 'test_dev',
  calibration_at: '2026-09-19T00:00:00Z',
  qubit_props: [
    { t1_us: 200, t2_us: 100, readout_error: 0.01, sx_error: 0.0003 },
    { t1_us: 210, t2_us: 120, readout_error: 0.012, sx_error: 0.0003 },
    { t1_us: 30, t2_us: 20, readout_error: 0.15, sx_error: 0.002 },
    { t1_us: 220, t2_us: 150, readout_error: 0.008, sx_error: 0.0002 },
    { t1_us: 190, t2_us: 90, readout_error: 0.009, sx_error: 0.0003 },
  ],
  couplers: [
    { pair: [0, 1], error: 0.010 },
    { pair: [1, 2], error: 0.030 },
    { pair: [2, 3], error: 0.025 },
    { pair: [3, 4], error: 0.006 },
  ],
}

describe('bestChain', () => {
  it('starts on the lowest-error coupler and avoids the bad qubit while it can', () => {
    expect(bestChain(device, 2).sort()).toEqual([3, 4])
    expect(bestChain(device, 1)).toEqual([3])
  })
  it('grows a connected chain', () => {
    const chain = bestChain(device, 3)
    expect(chain).toHaveLength(3)
    for (let i = 0; i < chain.length - 1; i++) {
      const k = [chain[i], chain[i + 1]].sort().join('-')
      expect(device.couplers.map(c => c.pair.join('-'))).toContain(k)
    }
  })
})

describe('noiseFromDevice', () => {
  it('carries per-qubit readout and per-pair gate error, and reads as noisy', () => {
    const noise = noiseFromDevice(device, 2)
    expect(isNoisy(noise)).toBe(true)
    expect(noise.perQubit[0].readout).toBe(device.qubit_props[noise.perQubit[0].phys].readout_error)
    expect(noise.perPair['0-1']).toBe(0.006)
    expect(noise.device).toBe('test_dev')
  })

  it('makes a Bell pair leak into |01> and |10> on hardware but not ideally', () => {
    let c = emptyCircuit(2)
    c = placeNewGate(c, 'H', 0, 0)
    c = placeNewGate(c, 'CX', 0, 1)
    expect(Object.keys(simulate(c).probs).sort()).toEqual(['00', '11'])

    let seed = 7
    const rng = () => { seed = (seed * 1103515245 + 12345) % 2 ** 31; return seed / 2 ** 31 }
    const noise = { ...noiseFromDevice(device, 2), perPair: { '0-1': 0.2 }, p2: 0.2 }
    const run = sampleShots(c, 2000, { rng, noise })
    const leak = (run.counts['01'] || 0) + (run.counts['10'] || 0)
    expect(leak).toBeGreaterThan(50)
  })
})
