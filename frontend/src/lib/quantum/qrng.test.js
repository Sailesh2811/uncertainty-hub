/**
 * QRNG sources, extractors and the certification battery.
 *
 * The three claims these tests pin are the three the lab is built to teach, and
 * every one of them is a claim a plausible-looking implementation gets wrong:
 *
 *   - the quantum source really runs through the statevector engine, so
 *     miscalibrating the rotation moves P(1) to sin²(θ/2) and nowhere else;
 *   - von Neumann debiasing is *exactly* unbiased for any fixed bias, which is
 *     the whole reason to pay its throughput cost;
 *   - the statistical battery cannot tell a seeded PRNG from a quantum source —
 *     if a test here ever "caught" the PRNG, the battery would be broken, not
 *     clever.
 */

import { describe, expect, it } from 'vitest'
import {
  ALPHA,
  DEVICE_PRESETS,
  FAIR_THETA,
  GOLD_BITS,
  MAX_QUBITS,
  bitsToHex,
  bitsToValue,
  certify,
  chi2SF,
  chiSquareUniform,
  chunk,
  entropyFloor,
  erfc,
  extract,
  flatten,
  harvest,
  idealP1,
  makeLcg,
  makeQrngCircuit,
  minEntropyMCV,
  monobit,
  predict,
  rollDice,
  runsTest,
  serialCorrelation,
  shotsForBits,
} from './qrng.js'

/** A repeatable stream so no test in this file can flake. */
const seeded = (seed = 12345) => makeLcg(seed)

function biasedBits(n, p1, rng = seeded()) {
  return Array.from({ length: n }, () => (rng() < p1 ? 1 : 0))
}

describe('the source circuit', () => {
  it('emits a literal H when the device is perfectly calibrated', () => {
    const { gates } = makeQrngCircuit([true, true], FAIR_THETA)
    expect(gates.filter(g => g.type === 'H')).toHaveLength(2)
    expect(gates.some(g => g.type === 'RY')).toBe(false)
  })

  it('emits RY(θ) once the calibration drifts', () => {
    const { gates } = makeQrngCircuit([true], 1.2)
    const ry = gates.find(g => g.type === 'RY')
    expect(ry.params).toEqual([1.2])
  })

  it('measures every wire, including the ones with no gate', () => {
    const { gates, numQubits } = makeQrngCircuit([true, false, true])
    expect(numQubits).toBe(3)
    expect(gates.filter(g => g.type === 'MEASURE')).toHaveLength(3)
  })
})

describe('the quantum source', () => {
  it('is a fair coin at θ = π/2', () => {
    const shots = harvest({ hadamards: [true], shots: 4000, rng: seeded(7) })
    const ones = shots.filter(b => b[0] === 1).length
    expect(ones / 4000).toBeGreaterThan(0.47)
    expect(ones / 4000).toBeLessThan(0.53)
  })

  it('lands on sin²(θ/2) when miscalibrated — the engine, not a fudge factor', () => {
    const theta = 1.0
    const shots = harvest({ hadamards: [true], theta, shots: 6000, rng: seeded(11) })
    const measured = shots.filter(b => b[0] === 1).length / 6000
    expect(measured).toBeCloseTo(idealP1(theta), 1)
    expect(idealP1(theta)).toBeCloseTo(Math.sin(0.5) ** 2, 12)
  })

  it('pins a wire with no Hadamard to 0', () => {
    const shots = harvest({ hadamards: [true, false], shots: 500, rng: seeded(3) })
    expect(shots.every(b => b[1] === 0)).toBe(true)
    expect(shots.some(b => b[0] === 1)).toBe(true)
  })

  it('skews toward 0 under detector relaxation, and never toward 1', () => {
    const shots = harvest({ hadamards: [true], relax: 0.5, shots: 4000, rng: seeded(5) })
    const ones = shots.filter(b => b[0] === 1).length / 4000
    // A true 1 survives readout half the time: 0.5 × 0.5 = 0.25.
    expect(ones).toBeGreaterThan(0.21)
    expect(ones).toBeLessThan(0.29)
  })

  it('cannot be predicted', () => {
    expect(predict({ source: 'quantum', hadamards: [true], count: 4 })).toBeNull()
  })
})

describe('the dishonest sources', () => {
  it.each(['prng', 'vendor'])('replays %s byte for byte across runs', source => {
    const opts = { source, hadamards: [true, true, true], shots: 64 }
    const a = harvest(opts).map(bitsToValue)
    const b = harvest(opts).map(bitsToValue)
    expect(a).toEqual(b)
  })

  it('lets an attacker who knows the seed call the shots in advance', () => {
    const opts = { source: 'prng', hadamards: [true, true, true], shots: 8 }
    const guessed = predict({ ...opts, count: 8 })
    expect(harvest(opts).map(bitsToValue)).toEqual(guessed)
  })

  it('ships a different tape than the PRNG, so the two are distinguishable from each other', () => {
    const opts = { hadamards: [true, true, true], shots: 32 }
    const prng = harvest({ ...opts, source: 'prng' }).map(bitsToValue)
    const tape = harvest({ ...opts, source: 'vendor' }).map(bitsToValue)
    expect(tape).not.toEqual(prng)
  })

  it('ignores calibration and detector faults — there is no physics in it to degrade', () => {
    const opts = { source: 'vendor', hadamards: [true, true], shots: 40 }
    const clean = harvest(opts).map(bitsToValue)
    const abused = harvest({ ...opts, theta: 0.3, relax: 0.9 }).map(bitsToValue)
    expect(abused).toEqual(clean)
  })
})

describe('von Neumann debiasing', () => {
  it('removes any fixed bias exactly, not approximately', () => {
    const raw = biasedBits(200000, 0.8, seeded(21))
    expect(monobit(raw).fraction).toBeGreaterThan(0.75)

    const { bits } = extract(raw, 'vonneumann')
    expect(monobit(bits).fraction).toBeCloseTo(0.5, 2)
    expect(monobit(bits).p).toBeGreaterThan(ALPHA)
  })

  it('charges for it in throughput — at best a quarter of the input', () => {
    // 2p(1-p) of the pairs survive, one bit each: 25% at p = 0.5 and never
    // better, up to sampling noise on the pair count.
    const fair = extract(biasedBits(40000, 0.5, seeded(22)), 'vonneumann')
    expect(fair.yield).toBeCloseTo(0.25, 2)

    // The worse the source, the more of it you throw away.
    const bad = extract(biasedBits(40000, 0.9, seeded(23)), 'vonneumann')
    expect(bad.yield).toBeLessThan(fair.yield)
  })

  it('maps the unequal pairs the documented way round', () => {
    expect(extract([0, 1, 1, 0, 0, 0, 1, 1], 'vonneumann').bits).toEqual([0, 1])
  })
})

describe('parity folding', () => {
  it('squares the bias — much cheaper than von Neumann, and much less honest', () => {
    const raw = biasedBits(80000, 0.7, seeded(31))
    const { bits, yield: y } = extract(raw, 'xor')
    expect(y).toBeCloseTo(0.5, 2)
    // ε = 0.2 going in, 2ε² = 0.08 coming out.
    expect(Math.abs(monobit(bits).fraction - 0.5)).toBeLessThan(0.1)
    expect(Math.abs(monobit(bits).fraction - 0.5)).toBeGreaterThan(0.05)
  })

  it('is defeated by a source with memory, which is the assumption it hides', () => {
    // Every bit repeated: perfectly balanced overall, and parity folding turns
    // the whole stream into zeros. Von Neumann discards it instead of shipping
    // it, which is the difference between the two.
    const correlated = []
    const rng = seeded(32)
    for (let i = 0; i < 2000; i++) { const b = rng() < 0.5 ? 0 : 1; correlated.push(b, b) }
    expect(monobit(correlated).fraction).toBeCloseTo(0.5, 1)

    expect(extract(correlated, 'xor').bits.every(b => b === 0)).toBe(true)
    expect(extract(correlated, 'vonneumann').bits).toHaveLength(0)
  })
})

describe('Toeplitz hashing', () => {
  it('emits only what the measured min-entropy pays for, minus the security margin', () => {
    const raw = biasedBits(4096, 0.5, seeded(41))
    const { bits } = extract(raw, 'toeplitz', { entropyPerBit: 1 })
    expect(bits).toHaveLength(4096 - 64)
  })

  it('shrinks the output as the source degrades', () => {
    const raw = biasedBits(4096, 0.5, seeded(42))
    const half = extract(raw, 'toeplitz', { entropyPerBit: 0.5 }).bits
    expect(half).toHaveLength(2048 - 64)
  })

  it('refuses to emit anything from a source with no entropy to spend', () => {
    expect(extract(biasedBits(512, 0.5, seeded(43)), 'toeplitz', { entropyPerBit: 0.05 }).bits)
      .toHaveLength(0)
  })

  it('produces balanced output from a badly biased source', () => {
    const raw = biasedBits(20000, 0.85, seeded(44))
    const h = minEntropyMCV(raw)
    const { bits } = extract(raw, 'toeplitz', { entropyPerBit: h })
    expect(bits.length).toBeGreaterThan(1000)
    expect(monobit(bits).p).toBeGreaterThan(ALPHA)
  })

  it('is deterministic for a given seed and different for another', () => {
    const raw = biasedBits(1024, 0.5, seeded(45))
    const a = extract(raw, 'toeplitz', { entropyPerBit: 1, seed: 1 }).bits
    const b = extract(raw, 'toeplitz', { entropyPerBit: 1, seed: 1 }).bits
    const c = extract(raw, 'toeplitz', { entropyPerBit: 1, seed: 2 }).bits
    expect(a).toEqual(b)
    expect(c).not.toEqual(a)
  })
})

describe('statistics', () => {
  it('erfc matches known values', () => {
    expect(erfc(0)).toBeCloseTo(1, 6)
    expect(erfc(1)).toBeCloseTo(0.157299, 5)
    expect(erfc(-1)).toBeCloseTo(1.842701, 5)
  })

  it('chi2SF matches a table', () => {
    // The 5% critical value for df = 1 is 3.841.
    expect(chi2SF(3.841, 1)).toBeCloseTo(0.05, 3)
    expect(chi2SF(11.070, 5)).toBeCloseTo(0.05, 3)
    expect(chi2SF(0, 3)).toBe(1)
  })

  it('min-entropy is near-ideal for a fair source and collapses for a stuck one', () => {
    // "Near-ideal" is the most a 90B bound can ever say: at 20000 bits the
    // ceiling is entropyFloor + the slack, not 1.0.
    const fair = biasedBits(20000, 0.5, seeded(51))
    expect(minEntropyMCV(fair)).toBeGreaterThan(entropyFloor(fair.length))
    expect(minEntropyMCV(fair)).toBeLessThan(1)
    expect(minEntropyMCV(new Array(500).fill(1))).toBeCloseTo(0, 6)
  })

  it('min-entropy refuses to certify a tiny sample — the old estimator would', () => {
    // 40 fair bits. The naive −log₂(p̂) says ~0.99; the 90B bound knows better.
    const short = biasedBits(40, 0.5, seeded(52))
    expect(minEntropyMCV(short)).toBeLessThan(0.8)
  })

  it('monobit catches an imbalance and clears a fair stream', () => {
    expect(monobit(biasedBits(5000, 0.5, seeded(53))).p).toBeGreaterThan(ALPHA)
    expect(monobit(biasedBits(5000, 0.56, seeded(54))).p).toBeLessThan(ALPHA)
  })

  it('the runs test catches a balanced but predictable stream', () => {
    const alternating = Array.from({ length: 2000 }, (_, i) => i % 2)
    expect(monobit(alternating).p).toBeGreaterThan(ALPHA) // perfectly balanced
    expect(runsTest(alternating).p).toBeLessThan(ALPHA)   // and perfectly predictable
    expect(runsTest(biasedBits(2000, 0.5, seeded(55))).p).toBeGreaterThan(ALPHA)
  })

  it('lag-1 correlation separates a repeating stream from a fair one', () => {
    const repeated = []
    const rng = seeded(56)
    for (let i = 0; i < 1000; i++) { const b = rng() < 0.5 ? 0 : 1; repeated.push(b, b) }
    expect(serialCorrelation(repeated).r).toBeGreaterThan(0.4)
    expect(serialCorrelation(repeated).p).toBeLessThan(ALPHA)
    expect(Math.abs(serialCorrelation(biasedBits(4000, 0.5, seeded(57))).r)).toBeLessThan(0.05)
  })

  it('chi-square flags a lumpy histogram', () => {
    const flat = chiSquareUniform(chunk(biasedBits(30000, 0.5, seeded(58)), 3), 8)
    expect(flat.p).toBeGreaterThan(ALPHA)

    const lumpy = chiSquareUniform([...new Array(400).fill(0), ...new Array(100).fill(1)], 2)
    expect(lumpy.p).toBeLessThan(ALPHA)
  })
})

describe('bit plumbing', () => {
  it('reads wire 0 as the most significant bit', () => {
    expect(bitsToValue([1, 0, 0])).toBe(4)
    expect(bitsToValue([0, 1, 1])).toBe(3)
  })

  it('flatten drops the pinned wires rather than padding the stream with zeros', () => {
    const shots = [[1, 0, 1], [0, 0, 0]]
    expect(flatten(shots, [true, false, true])).toEqual([1, 1, 0, 0])
  })

  it('chunk drops a short tail instead of zero-padding it', () => {
    expect(chunk([1, 0, 1, 1, 0], 2)).toEqual([2, 3])
  })

  it('hex encodes four bits at a time', () => {
    expect(bitsToHex([1, 1, 1, 1, 0, 0, 0, 1])).toBe('f1')
    expect(bitsToHex([1, 0])).toBe('')
  })
})

describe('dice — the modulo-bias trap', () => {
  it('mod 6 on three bits over-rolls two faces, from perfect input', () => {
    const bits = biasedBits(60000, 0.5, seeded(61))
    const { rolls } = rollDice(bits, 6, 'modulo')
    const counts = {}
    for (const r of rolls) counts[r] = (counts[r] || 0) + 1
    // 0..7 mod 6 sends 6→0 and 7→1, so faces 1 and 2 arrive twice as often.
    expect(counts[1] / counts[3]).toBeGreaterThan(1.7)
    expect(chiSquareUniform(rolls.map(r => r - 1), 6).p).toBeLessThan(ALPHA)
  })

  it('rejection sampling is fair, and the discards are the price', () => {
    const bits = biasedBits(60000, 0.5, seeded(62))
    const { rolls, discarded, consumed } = rollDice(bits, 6, 'rejection')
    expect(chiSquareUniform(rolls.map(r => r - 1), 6).p).toBeGreaterThan(ALPHA)
    // Two of the eight 3-bit values are out of range.
    expect(discarded / consumed).toBeCloseTo(0.25, 1)
  })
})

describe('certification', () => {
  const gradeOf = (bits, { outcomes = 2, coverage = 1 } = {}) => certify({
    bits,
    values: chunk(bits, Math.log2(outcomes)),
    outcomes,
    coverage,
  }).tier

  it('awards gold only on a sample big enough to mean it', () => {
    const rng = seeded(71)
    expect(gradeOf(biasedBits(GOLD_BITS, 0.5, rng))).toBe('gold')
    expect(gradeOf(biasedBits(1024, 0.5, rng))).toBe('silver')
  })

  it('refuses gold to a partially wired register even when the bits are perfect', () => {
    const bits = biasedBits(GOLD_BITS, 0.5, seeded(72))
    expect(gradeOf(bits, { coverage: 0.5 })).toBe('bronze')
  })

  it('fails a biased source outright', () => {
    expect(gradeOf(biasedBits(GOLD_BITS, 0.75, seeded(73)))).toBe('fail')
  })

  it('fails a balanced but correlated source, which the histogram alone would pass', () => {
    const alternating = Array.from({ length: GOLD_BITS }, (_, i) => i % 2)
    const report = certify({ bits: alternating, values: chunk(alternating, 1), outcomes: 2, coverage: 1 })
    expect(report.mono.p).toBeGreaterThan(ALPHA)
    expect(report.tier).toBe('fail')
    expect(report.failures.map(f => f.id)).toContain('runs')
  })

  it('cannot tell a seeded PRNG from the quantum source — which is the point', () => {
    const hadamards = [true, true, true]
    const shots = 4096
    const grade = source => {
      const raw = harvest({ source, hadamards, shots, rng: seeded(74) })
      const bits = flatten(raw, hadamards)
      return certify({ bits, values: raw.map(bitsToValue), outcomes: 8, coverage: 1 })
    }
    expect(grade('quantum').tier).toBe('gold')
    expect(grade('prng').tier).toBe('gold')
    expect(grade('vendor').tier).toBe('gold')
  })

  it('rescues a failing detector through the extractor, at a cost in sample size', () => {
    const hadamards = [true, true, true]
    const raw = flatten(harvest({ hadamards, relax: 0.35, shots: 8000, rng: seeded(75) }), hadamards)
    expect(certify({ bits: raw, values: chunk(raw, 1), outcomes: 2, coverage: 1 }).tier).toBe('fail')

    const fixed = extract(raw, 'vonneumann').bits
    const after = certify({ bits: fixed, values: chunk(fixed, 1), outcomes: 2, coverage: 1 })
    expect(after.failures).toHaveLength(0)
    expect(fixed.length).toBeLessThan(raw.length / 3)
  })
})

describe('a dishonest tape can be drawn one shot at a time', () => {
  // The lab's "Measure once" button draws a single shot and appends it. Without
  // an offset, a deterministic source restarts at its seed on every call and
  // hands back the same number forever, which reads on screen as a dead button
  // rather than as the point being made.
  for (const source of ['prng', 'vendor']) {
    it(`walks the ${source} tape instead of replaying its first shot`, () => {
      const hadamards = [true, true, true]
      const whole = harvest({ source, hadamards, shots: 6 }).map(bitsToValue)
      const oneAtATime = Array.from({ length: 6 }, (_, i) => (
        bitsToValue(harvest({ source, hadamards, shots: 1, skip: i })[0])
      ))
      expect(oneAtATime).toEqual(whole)
      // And the tape is genuinely moving, not just deterministic.
      expect(new Set(whole).size).toBeGreaterThan(1)
    })
  }

  it('leaves the quantum source alone, which has no tape to advance', () => {
    const drawn = harvest({ source: 'quantum', hadamards: [true], shots: 1, skip: 99 })
    expect(drawn).toHaveLength(1)
    expect([0, 1]).toContain(drawn[0][0])
  })
})

describe('shotsForBits forecasts the shots a target needs', () => {
  it('needs one shot per bit per wire with no extractor', () => {
    expect(shotsForBits(GOLD_BITS, 4, 'none')).toBe(GOLD_BITS / 4)
  })

  it('charges roughly four times as many shots for von Neumann', () => {
    const raw = shotsForBits(GOLD_BITS, 4, 'none')
    const vn = shotsForBits(GOLD_BITS, 4, 'vonneumann')
    expect(vn).toBe(raw * 4)
  })

  it('reports no answer when nothing is wired', () => {
    expect(shotsForBits(GOLD_BITS, 0, 'none')).toBeNull()
  })

  // The forecast is what the lab prints next to the shot slider, so a build it
  // recommends has to actually clear the bar when run.
  it('recommends a shot count that really does certify', () => {
    const hadamards = [true, true, true]
    const need = shotsForBits(GOLD_BITS, 3, 'none')
    const bits = flatten(harvest({ source: 'quantum', hadamards, shots: need }), hadamards)
    const report = certify({ bits, values: chunk(bits, 3), outcomes: 8, coverage: 1 })
    expect(report.n).toBeGreaterThanOrEqual(GOLD_BITS)
  })
})

describe('device presets', () => {
  it('describes devices the lab can actually build', () => {
    for (const p of DEVICE_PRESETS) {
      expect(p.qubits).toBeGreaterThanOrEqual(1)
      expect(p.qubits).toBeLessThanOrEqual(MAX_QUBITS)
      expect(p.relax).toBeGreaterThanOrEqual(0)
      // Every preset theta has to survive the round trip through the degree
      // slider the lab dials it on, or loading a preset would land beside it.
      const deg = Math.round((p.theta * 180) / Math.PI)
      expect(Math.abs(deg - (p.theta * 180) / Math.PI)).toBeLessThan(1e-9)
    }
  })

  it('ships a device that certifies and a device that lies', () => {
    const perfect = DEVICE_PRESETS.find(p => p.id === 'perfect')
    const hadamards = Array.from({ length: perfect.qubits }, () => true)
    const bits = flatten(
      harvest({ source: perfect.source, hadamards, theta: perfect.theta, shots: perfect.shots }),
      hadamards,
    )
    const report = certify({
      bits, values: chunk(bits, perfect.qubits), outcomes: 1 << perfect.qubits, coverage: 1,
    })
    expect(report.n).toBeGreaterThanOrEqual(GOLD_BITS)

    // The vendor's box is the whole lesson: a source with no physics in it that
    // an attacker reads perfectly.
    const fake = DEVICE_PRESETS.find(p => p.id === 'fake')
    const wires = Array.from({ length: fake.qubits }, () => true)
    const guessed = predict({ source: fake.source, hadamards: wires, count: 8 })
    const actual = harvest({ source: fake.source, hadamards: wires, shots: 8 }).map(bitsToValue)
    expect(guessed).toEqual(actual)
  })
})
