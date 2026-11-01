/**
 * The Quantum Networking chapter's arithmetic, pinned.
 *
 * Two numbers in this chapter are load-bearing and neither is written down in
 * the module: the distance at which arriving photons fall below the detector's
 * dark count rate, and the distance at which a key distribution link stops
 * producing a secret key. Both are computed from constants that came from
 * somewhere else entirely, and both land where the experimental records sit.
 * That agreement is what makes the chapter's opening claim checkable rather
 * than rhetorical, so it is asserted here.
 *
 * The fidelity arithmetic gets a different kind of check. Werner state
 * swapping and BBPSSW purification are both closed forms with fixed points
 * that follow from the physics rather than from the algebra, so the test
 * pins the fixed points: swapping two perfect pairs gives a perfect pair,
 * swapping two useless ones gives a useless one, and purification neither
 * improves nor degrades a pair at exactly F = 1/2.
 */
import { describe, it, expect } from 'vitest'
import {
  transmission,
  linkRates,
  darkCountWall,
  secondsPerPhoton,
  CHANNEL_OPTIONS,
  FIBRE_DB_PER_KM,
  SOURCE_RATE,
  DARK_RATE,
  harmonic,
  repeaterRate,
  repeaterLadder,
  SWAP_OPTIONS,
  SEGMENT_OPTIONS,
  swapFidelity,
  chainFidelity,
  purifyOnce,
  purifyLadder,
  PURIFY_THRESHOLD,
  CLASSICAL_TELEPORT_BOUND,
  teleportFidelity,
  binaryEntropy,
  keyFraction,
  qberAt,
  keyRateAt,
  qkdRange,
  plobBound,
  QBER_LIMIT,
  NETWORK_STAGES,
  NET_CLAIMS,
} from './quantumNetworking.js'

describe('the channel', () => {
  it('loses light exponentially, which is decibels being logarithmic', () => {
    // 0.2 dB/km over 50 km is 10 dB, which is exactly one order of magnitude.
    expect(transmission(50)).toBeCloseTo(0.1, 12)
    expect(transmission(100)).toBeCloseTo(0.01, 12)
    expect(transmission(0)).toBe(1)
  })

  it('passes one photon in 10^20 over a thousand kilometres', () => {
    expect(Math.log10(transmission(1000))).toBeCloseTo(-20, 9)
  })

  it('makes that one photon every three hundred years, which is the chapter\'s opening line', () => {
    const years = secondsPerPhoton(1000) / 3.156e7
    expect(years).toBeGreaterThan(250)
    expect(years).toBeLessThan(400)
  })

  it('puts the dark count wall at 400 km on telecom fibre', () => {
    // Solved in closed form from the source and dark rates, with no distance
    // written down anywhere in the module.
    expect(darkCountWall()).toBeCloseTo(400, 6)
    expect(linkRates(399).usable).toBe(true)
    expect(linkRates(401).usable).toBe(false)
    expect(linkRates(400).signal).toBeCloseTo(DARK_RATE, 6)
  })

  it('shows a better fibre buying a constant against an exponent', () => {
    const best = CHANNEL_OPTIONS.find((c) => c.id === 'ultralow')
    const standard = CHANNEL_OPTIONS.find((c) => c.id === 'telecom')
    const ratio = transmission(1000, best.db) / transmission(1000, standard.db)
    expect(Math.log10(ratio)).toBeCloseTo(6, 6)
    // A million times better, and still five minutes per photon.
    expect(secondsPerPhoton(1000, best.db)).toBeGreaterThan(60)
    expect(SOURCE_RATE).toBe(1e10)
    expect(FIBRE_DB_PER_KM).toBe(0.2)
  })
})

describe('cutting the link into segments', () => {
  it('sums the harmonic series, which is the price of waiting for the slowest', () => {
    expect(harmonic(1)).toBe(1)
    expect(harmonic(2)).toBeCloseTo(1.5, 12)
    expect(harmonic(4)).toBeCloseTo(1 + 1 / 2 + 1 / 3 + 1 / 4, 12)
    // Grows like ln n + gamma, which is why the cost is only polynomial.
    expect(harmonic(64) - (Math.log(64) + 0.5772)).toBeLessThan(0.02)
  })

  it('turns three hundred years into pairs per second with a perfect swap', () => {
    const one = repeaterRate(1000, 1, { swapP: 1 })
    const eight = repeaterRate(1000, 8, { swapP: 1 })
    expect(one.rate).toBeLessThan(1e-15)
    expect(eight.rate).toBeGreaterThan(1)
    expect(Math.log10(eight.rate / one.rate)).toBeGreaterThan(17)
  })

  it('has no maximum when the swap is deterministic', () => {
    const { rows, best } = repeaterLadder(1000, { swapP: 1 })
    for (let i = 1; i < rows.length; i += 1) {
      expect(rows[i].rate).toBeGreaterThan(rows[i - 1].rate)
    }
    expect(best.segments).toBe(SEGMENT_OPTIONS[SEGMENT_OPTIONS.length - 1])
  })

  it('grows a maximum as soon as the swap is realistic, which is the figure\'s point', () => {
    const linear = SWAP_OPTIONS.find((s) => s.id === 'linear')
    const { rows, best } = repeaterLadder(1000, { swapP: linear.p })
    // The optimum is strictly interior: the table rises to it and falls after.
    expect(best.segments).toBeGreaterThan(SEGMENT_OPTIONS[0])
    expect(best.segments).toBeLessThan(SEGMENT_OPTIONS[SEGMENT_OPTIONS.length - 1])
    const at = rows.findIndex((r) => r.segments === best.segments)
    expect(rows[at - 1].rate).toBeLessThan(best.rate)
    expect(rows[at + 1].rate).toBeLessThan(best.rate)
  })

  it('moves the optimum down as the swap gets worse', () => {
    const good = repeaterLadder(1000, { swapP: 0.5 }).best.segments
    const bad = repeaterLadder(1000, { swapP: 0.25 }).best.segments
    expect(bad).toBeLessThanOrEqual(good)
  })
})

describe('fidelity through a chain, and buying it back', () => {
  it('has swapping fixed at both ends', () => {
    expect(swapFidelity(1, 1)).toBeCloseTo(1, 12)
    expect(swapFidelity(0.25, 0.25)).toBeCloseTo(0.25, 12)
  })

  it('loses ground on every swap in between', () => {
    for (const f of [0.6, 0.8, 0.9, 0.99]) {
      expect(swapFidelity(f, f)).toBeLessThan(f)
    }
    expect(chainFidelity(1, 32)).toBeCloseTo(1, 12)
    expect(chainFidelity(0.95, 16)).toBeLessThan(chainFidelity(0.95, 8))
  })

  it('turns an excellent segment into a usable chain, then an unrepairable one', () => {
    // Both numbers are quoted in the part six self-check, so both are pinned.
    // Eight segments arrive at 0.682, which teleports at 0.788: usable.
    const eight = chainFidelity(0.95, 8)
    expect(eight).toBeGreaterThan(0.68)
    expect(eight).toBeLessThan(0.7)
    expect(teleportFidelity(eight)).toBeCloseTo(0.788, 3)
    expect(teleportFidelity(eight)).toBeGreaterThan(CLASSICAL_TELEPORT_BOUND)
    // Sixteen land under the purification threshold, which is the harder point:
    // not merely unusable, but past the reach of any amount of repair.
    const sixteen = chainFidelity(0.95, 16)
    expect(sixteen).toBeLessThan(PURIFY_THRESHOLD)
    expect(purifyOnce(sixteen).fidelity).toBeLessThan(sixteen)
    expect(teleportFidelity(sixteen)).toBeLessThan(CLASSICAL_TELEPORT_BOUND)
  })

  // The bar of 2/3 is for the teleported state. A Werner pair of fidelity F
  // teleports at (2F + 1)/3, so the pair's own bar is 1/2, the same line as
  // the purification fixed point. The chapter once compared F to 2/3 and
  // called pairs between 1/2 and 2/3 useless; this pins the correct relation.
  it('teleports through a Werner pair at (2F + 1)/3, crossing 2/3 at F = 1/2', () => {
    expect(teleportFidelity(1)).toBeCloseTo(1, 12)
    expect(teleportFidelity(0.25)).toBeCloseTo(0.5, 12)
    expect(teleportFidelity(PURIFY_THRESHOLD)).toBeCloseTo(CLASSICAL_TELEPORT_BOUND, 12)
    expect(teleportFidelity(0.6)).toBeGreaterThan(CLASSICAL_TELEPORT_BOUND)
  })

  it('has purification fixed at exactly one half', () => {
    const at = purifyOnce(PURIFY_THRESHOLD)
    expect(at.fidelity).toBeCloseTo(PURIFY_THRESHOLD, 12)
    expect(purifyOnce(1).fidelity).toBeCloseTo(1, 12)
    expect(purifyOnce(1).success).toBeCloseTo(1, 12)
  })

  it('improves above the threshold and degrades below it', () => {
    expect(purifyOnce(0.7).fidelity).toBeGreaterThan(0.7)
    expect(purifyOnce(0.45).fidelity).toBeLessThan(0.45)
  })

  it('charges a growing number of raw pairs for each round', () => {
    const ladder = purifyLadder(0.7, 4)
    expect(ladder[0].pairs).toBe(1)
    for (let i = 1; i < ladder.length; i += 1) {
      expect(ladder[i].fidelity).toBeGreaterThan(ladder[i - 1].fidelity)
      expect(ladder[i].pairs).toBeGreaterThan(2 * ladder[i - 1].pairs)
    }
  })
})

describe('key distribution', () => {
  it('has a binary entropy with the right endpoints and peak', () => {
    expect(binaryEntropy(0)).toBe(0)
    expect(binaryEntropy(1)).toBe(0)
    expect(binaryEntropy(0.5)).toBeCloseTo(1, 12)
  })

  it('runs the secret fraction to zero at about eleven percent', () => {
    expect(keyFraction(0)).toBe(1)
    expect(keyFraction(QBER_LIMIT)).toBeLessThan(0.001)
    expect(keyFraction(0.12)).toBe(0)
    expect(keyFraction(0.05)).toBeGreaterThan(0.4)
  })

  it('builds the error rate from misalignment near the source and dark counts far from it', () => {
    // Flat near the source, running away once the signal has faded.
    expect(qberAt(10)).toBeCloseTo(0.01, 3)
    expect(qberAt(100)).toBeCloseTo(0.01, 3)
    expect(qberAt(300)).toBeGreaterThan(0.02)
    expect(qberAt(500)).toBeGreaterThan(QBER_LIMIT)
  })

  it('puts the range at about 320 km, which is where the records sit', () => {
    const range = qkdRange()
    expect(range).toBeGreaterThan(280)
    expect(range).toBeLessThan(360)
    expect(qberAt(range - 1)).toBeLessThan(QBER_LIMIT)
    expect(qberAt(range + 1)).toBeGreaterThan(QBER_LIMIT)
  })

  it('never delivers more than the repeaterless bound allows', () => {
    for (let km = 20; km <= 500; km += 20) {
      const point = keyRateAt(km)
      expect(point.rate).toBeLessThan(point.ceiling)
    }
  })

  it('has a bound that is about 1.44 eta once the channel is lossy', () => {
    expect(plobBound(1e-4) / 1e-4).toBeCloseTo(1.4427, 3)
    expect(plobBound(0.5)).toBeCloseTo(1, 12)
    // No underflow at the far end of the figures: 1000 km of fibre is eta = 1e-20.
    expect(plobBound(1e-20) / 1e-20).toBeCloseTo(1.4427, 3)
  })
})

describe('the stage table and the claims table', () => {
  it('has the built stages at the bottom and the rest above, with no interleaving', () => {
    const built = NETWORK_STAGES.map((s) => s.built)
    const firstUnbuilt = built.indexOf(false)
    expect(firstUnbuilt).toBeGreaterThan(0)
    expect(built.slice(firstUnbuilt).every((b) => b === false)).toBe(true)
  })

  it('describes every stage and every claim', () => {
    for (const stage of NETWORK_STAGES) {
      expect(stage.enables.length).toBeGreaterThan(30)
      expect(stage.why.length).toBeGreaterThan(80)
    }
    expect(NET_CLAIMS.length).toBeGreaterThanOrEqual(6)
    for (const claim of NET_CLAIMS) {
      expect(typeof claim.holds).toBe('boolean')
      expect(claim.why.length).toBeGreaterThan(80)
    }
  })

  it('writes both tables in the chapter\'s plain voice', () => {
    const strings = [
      ...NETWORK_STAGES.flatMap((s) => [s.name, s.enables, s.why]),
      ...NET_CLAIMS.flatMap((c) => [c.claim, c.why]),
      ...CHANNEL_OPTIONS.flatMap((c) => [c.label, c.note]),
      ...SWAP_OPTIONS.flatMap((s) => [s.label, s.note]),
    ]
    for (const text of strings) expect(text).not.toContain('—')
  })
})
