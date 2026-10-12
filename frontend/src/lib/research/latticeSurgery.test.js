import { describe, it, expect } from 'vitest'
import { logicalCNOTfromState, branchTable, idealCNOT, fidelity, randomState } from './latticeSurgery.js'
import { mulberry32 } from './surfaceCode.js'

const H = Math.SQRT1_2
const PLUS_ZERO = { re: [H, H, 0, 0], im: [0, 0, 0, 0] } // control |+>, target |0>

describe('lattice-surgery CNOT', () => {
  it('maps the four basis states like CNOT on every branch', () => {
    // k = c | (t << 1); CNOT sends k = 1 (c = 1, t = 0) to k = 3 and back
    const expectK = [0, 3, 2, 1]
    for (let k = 0; k < 4; k++) {
      const re = [0, 0, 0, 0]
      re[k] = 1
      for (const row of branchTable(re, [0, 0, 0, 0])) {
        if (!row.prob) continue
        expect(row.fCorrected).toBeCloseTo(1, 12)
      }
      const { out } = logicalCNOTfromState(re, [0, 0, 0, 0], { rng: mulberry32(k) })
      expect(out.re[expectK[k]] ** 2 + out.im[expectK[k]] ** 2).toBeCloseTo(1, 12)
    }
  })

  it('is exact, phases included, for random inputs and every branch', () => {
    const rng = mulberry32(19)
    for (let t = 0; t < 25; t++) {
      const s = randomState(rng)
      const rows = branchTable(s.re, s.im)
      let total = 0
      for (const row of rows) {
        total += row.prob
        if (row.prob > 1e-12) expect(row.fCorrected).toBeCloseTo(1, 10)
      }
      expect(total).toBeCloseTo(1, 12)
    }
  })

  it('each merge outcome is a fair coin, whatever the input', () => {
    // m1 and m2 are each 50/50 and m3 too: the outcomes carry no
    // information about the logical state, which is why measuring them is safe.
    const rows = branchTable(PLUS_ZERO.re, PLUS_ZERO.im)
    for (const row of rows) expect(row.prob).toBeCloseTo(1 / 8, 12)
  })

  it('without corrections, |+>|0> gives the wrong Bell state on half the branches', () => {
    // m2 = 1 leaves a Z on the control: (|00> - |11>)/sqrt2. Same probabilities
    // as the right answer, fidelity 0. A probability check cannot see it.
    const rows = branchTable(PLUS_ZERO.re, PLUS_ZERO.im)
    const ideal = idealCNOT(PLUS_ZERO.re, PLUS_ZERO.im)
    expect(ideal.re).toEqual([H, 0, 0, H])
    const zeros = rows.filter((r) => r.fRaw < 1e-12).length
    expect(zeros).toBe(8 - rows.filter((r) => r.fRaw > 1 - 1e-12).length)
    for (const row of rows) {
      const [m1, m2, m3] = row.m
      const wrongSign = m2 === 1
      const flipped = (m1 ^ m3) === 1
      expect(row.fRaw).toBeCloseTo(!wrongSign && !flipped ? 1 : 0, 12)
    }
  })

  it('fidelity ignores global phase and sees relative phase', () => {
    const a = { re: [H, 0, 0, H], im: [0, 0, 0, 0] }
    expect(fidelity(a, { re: [0, 0, 0, 0], im: [H, 0, 0, H] })).toBeCloseTo(1, 12)
    expect(fidelity(a, { re: [H, 0, 0, -H], im: [0, 0, 0, 0] })).toBeCloseTo(0, 12)
  })
})
