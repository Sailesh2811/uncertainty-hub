import { describe, it, expect } from 'vitest'
import { chainFidelity } from '../../components/chapters/figures/quantumNetworking.js'
import { repeaterChain, swapTrace, qberFromFidelity, wernerDecay } from './repeaterChain.js'

describe('repeater chain toy model', () => {
  it('lowers fidelity at every swap, strictly', () => {
    for (const f of [0.6, 0.9, 0.99]) {
      const trace = swapTrace(f, 16)
      for (let i = 1; i < trace.length; i += 1) expect(trace[i]).toBeLessThan(trace[i - 1])
    }
  })

  it('agrees with the chapter: eight segments at 0.95 arrive at 0.682, sixteen at 0.499', () => {
    expect(swapTrace(0.95, 8).at(-1)).toBeCloseTo(chainFidelity(0.95, 8), 10)
    expect(swapTrace(0.95, 8).at(-1)).toBeCloseTo(0.682, 3)
    expect(swapTrace(0.95, 16).at(-1)).toBeCloseTo(0.499, 3)
  })

  it('never lets a repeater raise end to end fidelity at fixed link quality', () => {
    // Perfect memory, so only the swaps act.
    let last = 1
    for (let r = 0; r <= 10; r += 1) {
      const { fidelity } = repeaterChain({ km: 400, repeaters: r, f0: 0.98, memoryMs: Infinity })
      expect(fidelity).toBeLessThan(last + 1e-12)
      last = fidelity
    }
  })

  it('raises the pair rate with more segments when the swap is deterministic', () => {
    const rates = [0, 1, 3, 7].map((r) => repeaterChain({ km: 600, repeaters: r, swapP: 1 }).pairRate)
    for (let i = 1; i < rates.length; i += 1) expect(rates[i]).toBeGreaterThan(rates[i - 1])
  })

  it('needs no memory without a repeater, and a short memory hurts with one', () => {
    expect(repeaterChain({ km: 200, repeaters: 0, memoryMs: 10 }).waitSeconds).toBe(0)
    const short = repeaterChain({ km: 200, repeaters: 3, memoryMs: 10 }).linkFidelity
    const long = repeaterChain({ km: 200, repeaters: 3, memoryMs: 10000 }).linkFidelity
    expect(short).toBeLessThan(long)
    expect(wernerDecay(0.9, 1e9, 1)).toBeCloseTo(0.25, 10)
  })

  it('takes QBER from fidelity and clamps the key at zero past 11 percent', () => {
    expect(qberFromFidelity(1)).toBe(0)
    expect(qberFromFidelity(0.25)).toBeCloseTo(0.5, 10)
    const noisy = repeaterChain({ km: 800, repeaters: 15, f0: 0.9, memoryMs: 10 })
    expect(noisy.qber).toBeGreaterThan(0.11)
    expect(noisy.fraction).toBe(0)
    expect(noisy.keyRate).toBe(0)
  })
})
