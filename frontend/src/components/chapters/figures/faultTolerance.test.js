/**
 * The Fault Tolerant Quantum Computing chapter's arithmetic, pinned.
 *
 * The chapter's whole argument rests on one computed claim, made in its first
 * figure: the textbook stabiliser measurement circuit is not fault tolerant,
 * because one X fault on its shared ancilla comes out as four data errors. If
 * the propagation were wrong the chapter would be teaching a falsehood on its
 * opening page, so it is checked here against the CNOT conjugation rules
 * directly, in both directions and on both circuits.
 *
 * The resource model gets the same kind of independent check the chemistry
 * chapter's calculation got. Given only Gidney and Ekera's logical qubit and
 * Toffoli counts, and nothing else from their paper, it has to pick the code
 * distance they picked. A model that reproduces a published d = 27 from two
 * inputs is doing arithmetic rather than remembering an answer, and no
 * distance appears anywhere in the module.
 */
import { describe, it, expect } from 'vitest'
import {
  SHARED_ANCILLA,
  CAT_ANCILLA,
  EXTRACTION_CIRCUITS,
  propagateFault,
  faultLocations,
  worstSingleFault,
  correctableWeight,
  concatLogicalRate,
  concatQubits,
  levelsNeeded,
  concatLadder,
  CONCAT_THRESHOLD,
  CODE_GATE_SETS,
  TRANSVERSAL_GATES,
  isUniversal,
  missingGates,
  noCodeIsUniversal,
  distillOnce,
  distillLadder,
  distillRoundsNeeded,
  DISTILL_INPUTS,
  DISTILL_FIXED_POINT,
  patchErrorRate,
  patchQubits,
  chooseDistance,
  priceAlgorithm,
  resourceRows,
  ALGORITHMS,
  SURFACE_THRESHOLD,
  FT_CLAIMS,
} from './faultTolerance.js'

describe('one fault, propagated through the real gate list', () => {
  it('turns a single X on the shared ancilla into four data errors', () => {
    const out = propagateFault(SHARED_ANCILLA, { wire: 'a', pauli: 'X', after: -1 })
    expect(out.dataWeight).toBe(4)
    expect(out.dataErrors.map((e) => e.wire)).toEqual(['d0', 'd1', 'd2', 'd3'])
    expect(out.dataErrors.every((e) => e.pauli === 'X')).toBe(true)
  })

  it('counts down as the fault happens later, because fewer gates are left', () => {
    const weights = [-1, 0, 1, 2, 3].map(
      (after) => propagateFault(SHARED_ANCILLA, { wire: 'a', pauli: 'X', after }).dataWeight,
    )
    expect(weights).toEqual([4, 3, 2, 1, 0])
  })

  it('lets a Z fault on the same wire spread to nothing at all', () => {
    // Z travels from target back to control, and nothing targets the ancilla.
    const out = propagateFault(SHARED_ANCILLA, { wire: 'a', pauli: 'Z', after: -1 })
    expect(out.dataWeight).toBe(0)
    expect(worstSingleFault(SHARED_ANCILLA, 'Z').dataWeight).toBe(1)
  })

  it('keeps a fault on a data wire to that one wire', () => {
    for (const after of [-1, 0, 1, 2, 3]) {
      const out = propagateFault(SHARED_ANCILLA, { wire: 'd2', pauli: 'X', after })
      expect(out.dataWeight).toBe(1)
    }
  })

  it('holds every single X fault to one data error once the ancilla is a cat state', () => {
    expect(worstSingleFault(CAT_ANCILLA, 'X').dataWeight).toBe(1)
    expect(worstSingleFault(CAT_ANCILLA, 'Z').dataWeight).toBe(1)
  })

  it('is the difference between surviving the code and not', () => {
    // This is the chapter's opening claim, in one assertion.
    const tolerated = correctableWeight()
    expect(tolerated).toBe(1)
    expect(worstSingleFault(SHARED_ANCILLA, 'X').dataWeight).toBeGreaterThan(tolerated)
    expect(worstSingleFault(CAT_ANCILLA, 'X').dataWeight).toBeLessThanOrEqual(tolerated)
  })

  it('enumerates a fault location for every wire at every moment', () => {
    for (const circuit of EXTRACTION_CIRCUITS) {
      const spots = faultLocations(circuit)
      expect(spots).toHaveLength(circuit.wires.length * (circuit.gates.length + 1))
    }
  })

  it('leaves the frame untouched by a fault placed after the last gate', () => {
    const out = propagateFault(SHARED_ANCILLA, { wire: 'a', pauli: 'X', after: 3 })
    expect(out.dataWeight).toBe(0)
    expect(out.result.find((r) => r.wire === 'a').pauli).toBe('X')
  })
})

describe('concatenation and the threshold', () => {
  it('squares the error ratio at every level', () => {
    const p = 1e-5
    // p_L = p_th (p/p_th)^(2^L), so the ratio 0.1 becomes 0.01, 1e-4, 1e-8.
    expect(concatLogicalRate(p, 0)).toBeCloseTo(1e-5, 20)
    expect(concatLogicalRate(p, 1)).toBeCloseTo(1e-6, 20)
    expect(concatLogicalRate(p, 2)).toBeCloseTo(1e-8, 20)
    expect(concatLogicalRate(p, 3)).toBeCloseTo(1e-12, 20)
  })

  it('runs the wrong way at and above threshold', () => {
    const above = 5e-4
    const ladder = concatLadder(above, 3)
    for (let i = 1; i < ladder.length; i += 1) {
      expect(ladder[i].rate).toBeGreaterThan(ladder[i - 1].rate)
    }
    expect(levelsNeeded(above, 1e-15)).toBeNull()
    expect(levelsNeeded(CONCAT_THRESHOLD, 1e-15)).toBeNull()
  })

  it('charges seven physical qubits per qubit per level', () => {
    expect([0, 1, 2, 3, 4].map(concatQubits)).toEqual([1, 7, 49, 343, 2401])
  })

  it('reaches a hard target in a small number of levels below threshold', () => {
    const needed = levelsNeeded(1e-5, 1e-15)
    expect(needed).toBe(4)
    expect(concatLogicalRate(1e-5, needed)).toBeLessThanOrEqual(1e-15)
    expect(concatLogicalRate(1e-5, needed - 1)).toBeGreaterThan(1e-15)
  })
})

describe('Eastin-Knill, read off the table rather than asserted beside it', () => {
  it('has no code with a universal transversal set', () => {
    expect(noCodeIsUniversal()).toBe(true)
    for (const code of CODE_GATE_SETS) {
      expect(isUniversal(code.transversal)).toBe(false)
      expect(missingGates(code.transversal).length).toBeGreaterThan(0)
    }
  })

  it('gives Steane and Reed-Muller complementary holes', () => {
    const steane = CODE_GATE_SETS.find((c) => c.id === 'steane')
    const rm = CODE_GATE_SETS.find((c) => c.id === 'reedmuller')
    expect(missingGates(steane.transversal)).toEqual(['T'])
    expect(missingGates(rm.transversal)).toEqual(['H'])
    // Between them they hold every gate, which is why code switching exists.
    const union = Object.fromEntries(
      TRANSVERSAL_GATES.map((g) => [g, steane.transversal[g] || rm.transversal[g]]),
    )
    expect(isUniversal(union)).toBe(true)
  })

  it('scores every gate for every code, with no gaps in the data', () => {
    for (const code of CODE_GATE_SETS) {
      for (const gate of TRANSVERSAL_GATES) {
        expect(typeof code.transversal[gate]).toBe('boolean')
      }
    }
  })
})

describe('magic state distillation', () => {
  it('cubes the error rate, times thirty five', () => {
    expect(distillOnce(1e-3)).toBeCloseTo(3.5e-8, 12)
    expect(distillOnce(distillOnce(1e-3))).toBeCloseTo(1.5006e-21, 25)
  })

  it('costs fifteen inputs per output per round', () => {
    const rows = distillLadder(1e-3, 3)
    expect(rows.map((r) => r.cost)).toEqual([1, 15, 225, 3375])
    expect(rows[0].rate).toBe(1e-3)
    expect(DISTILL_INPUTS).toBe(15)
  })

  it('has a fixed point at one over root thirty five, past which it runs backwards', () => {
    expect(DISTILL_FIXED_POINT).toBeCloseTo(0.169, 3)
    expect(distillOnce(DISTILL_FIXED_POINT)).toBeCloseTo(DISTILL_FIXED_POINT, 12)
    expect(distillOnce(0.25)).toBeGreaterThan(0.25)
    expect(distillRoundsNeeded(0.25, 1e-12)).toBeNull()
  })

  it('needs one more round from a noisier raw state, which is the chapter\'s self check', () => {
    expect(distillRoundsNeeded(1e-3, 1e-12)).toBe(2)
    expect(distillRoundsNeeded(0.05, 1e-12)).toBe(3)
  })
})

describe('the resource model, checked against a published estimate', () => {
  it('picks Gidney and Ekera\'s code distance from only their logical counts', () => {
    const rsa = ALGORITHMS.find((a) => a.id === 'rsa')
    const priced = priceAlgorithm(rsa, 1e-3)
    expect(priced.distance).toBe(27)
    expect(priced.distance).toBe(rsa.published.distance)
  })

  it('lands within a factor of three of their physical qubit total', () => {
    // The model charges 2d^2 per logical qubit, which pays for the patch and
    // not for the factories or the routing space beside it, so it has to come
    // out under the published figure and not wildly under.
    const rsa = priceAlgorithm(ALGORITHMS.find((a) => a.id === 'rsa'), 1e-3)
    expect(rsa.qubits).toBeLessThan(rsa.published.qubits)
    expect(rsa.qubits * 3).toBeGreaterThan(rsa.published.qubits)
  })

  it('needs a larger distance as the physical error rate worsens', () => {
    const rsa = ALGORITHMS.find((a) => a.id === 'rsa')
    const clean = priceAlgorithm(rsa, 1e-4)
    const noisy = priceAlgorithm(rsa, 5e-3)
    expect(clean.distance).toBeLessThan(27)
    expect(noisy.distance).toBeGreaterThan(27)
    expect(noisy.qubits).toBeGreaterThan(clean.qubits)
  })

  it('separates the two budgets, which is the point of the whole table', () => {
    const rows = resourceRows(1e-3)
    const rsa = rows.find((r) => r.id === 'rsa')
    const aes = rows.find((r) => r.id === 'aes')
    // Comparable width, sixteen orders of magnitude apart in time.
    expect(aes.qubits / rsa.qubits).toBeLessThan(3)
    expect(Math.log10(aes.seconds / rsa.seconds)).toBeGreaterThan(14)
  })

  it('always chooses an odd distance that clears the failure budget, and no smaller one', () => {
    for (const algorithm of ALGORITHMS) {
      const d = chooseDistance(algorithm.logicalQubits, algorithm.toffolis, 1e-3)
      expect(d % 2).toBe(1)
      const volume = (dd) => algorithm.logicalQubits * algorithm.toffolis * dd
      expect(volume(d) * patchErrorRate(1e-3, d)).toBeLessThan(0.5)
      expect(volume(d - 2) * patchErrorRate(1e-3, d - 2)).toBeGreaterThanOrEqual(0.5)
    }
  })

  it('uses the surface code chapter\'s own error model', () => {
    expect(SURFACE_THRESHOLD).toBe(1e-2)
    expect(patchErrorRate(1e-2, 11)).toBeCloseTo(0.1, 12)
    expect(patchQubits(27)).toBe(1458)
  })
})

describe('the claims table', () => {
  it('gives every claim a verdict and a reason', () => {
    expect(FT_CLAIMS.length).toBeGreaterThanOrEqual(6)
    for (const claim of FT_CLAIMS) {
      expect(typeof claim.holds).toBe('boolean')
      expect(claim.why.length).toBeGreaterThan(80)
    }
  })

  it('writes its rows in the chapter\'s plain voice', () => {
    for (const claim of FT_CLAIMS) {
      expect(claim.claim).not.toContain('—')
      expect(claim.why).not.toContain('—')
    }
  })
})
