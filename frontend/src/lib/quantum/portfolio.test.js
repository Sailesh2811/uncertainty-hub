import { describe, expect, it } from 'vitest'
import {
  marketOf, stats, energies, bruteForce, greedy, minimalPenalty, binomial, weight,
  ising, isingEnergy, scaleOf, qaoaProbs, expectation, tune, circuitCost, noisyProbs, xyPairs,
} from './portfolio.js'

// The code track's market: TECH, BANK, ENRG, GOLD, BOND.
const FIVE = marketOf([0, 1, 2, 3, 4])
const DEFAULT = { q: 2.5, lam: 0.05, B: 2 }
const sum = (xs) => xs.reduce((s, v) => s + v, 0)
const feasibleMass = (probs, B) => sum([...probs].filter((_, k) => weight(k) === B))

describe('the market and the QUBO', () => {
  it('computes return and risk from the covariance', () => {
    // TECH and GOLD: 0.12 + 0.05, variance 0.2^2 + 0.12^2 + 2(-0.2)(0.2)(0.12).
    const s = stats(0b01001, FIVE)
    expect(s.ret).toBeCloseTo(0.17, 12)
    expect(s.variance).toBeCloseTo(0.04 + 0.0144 - 0.0096, 12)
    expect(s.held).toBe(2)
  })

  it('finds the optimum by brute force, and greedy happens to find it too', () => {
    const bf = bruteForce(FIVE, DEFAULT)
    expect(bf.bestFeasible).toBe(0b10010)          // BANK and BOND
    expect(bf.best).toBe(bf.bestFeasible)
    expect(bf.feasibleCount).toBe(10)
    expect(greedy(FIVE, DEFAULT)).toBe(0b10010)
    // On four assets greedy misses: it takes BANK and GOLD, 1.2 milli-units
    // worse than TECH and GOLD.
    const four = marketOf([0, 1, 2, 3])
    expect(greedy(four, { q: 2.5, B: 2 })).toBe(0b1010)
    expect(bruteForce(four, { q: 2.5, lam: 0.3, B: 2 }).bestFeasible).toBe(0b1001)
  })

  it('needs a penalty above a threshold, and no more', () => {
    const lam = minimalPenalty(FIVE, DEFAULT)
    expect(lam).toBeCloseTo(0.0243, 4)
    expect(weight(bruteForce(FIVE, { ...DEFAULT, lam: 0.01 }).best)).not.toBe(2)
    expect(weight(bruteForce(FIVE, { ...DEFAULT, lam: lam * 1.01 }).best)).toBe(2)
    expect(binomial(5, 2)).toBe(10)
  })

  it('maps to an Ising Hamiltonian exactly', () => {
    // Qiskit's SparsePauliOp built from the same c, h and J has this diagonal
    // to 6e-16 on the four-asset market.
    for (const params of [DEFAULT, { q: 0.5, lam: 1, B: 3 }]) {
      const model = ising(FIVE, params)
      const E = energies(FIVE, params)
      for (let k = 0; k < 32; k += 1) expect(isingEnergy(model, k)).toBeCloseTo(E[k], 12)
    }
  })
})

describe('QAOA', () => {
  const bf = bruteForce(FIVE, DEFAULT)
  const model = ising(FIVE, DEFAULT)

  it('starts the XY mixer at the random-feasible baseline and keeps every shot on budget', () => {
    const start = qaoaProbs(model, [], [], { mixer: 'xy', B: 2 })
    expect(start[bf.bestFeasible]).toBeCloseTo(0.1, 12)
    const tuned = tune(model, bf.E, 2, { mixer: 'xy', B: 2 })
    expect(feasibleMass(qaoaProbs(model, tuned.gammas, tuned.betas, { mixer: 'xy', B: 2 }), 2)).toBeCloseTo(1, 12)
  })

  it('beats random guessing with the XY mixer and not with the penalty', () => {
    const at = (p, mixer) => {
      const t = tune(model, bf.E, p, { mixer, B: 2 })
      return qaoaProbs(model, t.gammas, t.betas, { mixer, B: 2 })[bf.bestFeasible]
    }
    expect(at(1, 'xy')).toBeCloseTo(0.147, 3)
    expect(at(3, 'xy')).toBeCloseTo(0.311, 3)
    for (const p of [1, 2, 3]) expect(at(p, 'x')).toBeLessThan(0.1)
  })

  it('never gets a worse expected energy from an extra layer', () => {
    for (const mixer of ['x', 'xy']) {
      const values = [1, 2, 3].map((p) => tune(model, bf.E, p, { mixer, B: 2 }).value)
      expect(values[1]).toBeLessThanOrEqual(values[0] + 1e-12)
      expect(values[2]).toBeLessThanOrEqual(values[1] + 1e-12)
    }
  })

  it('learns nothing once the penalty swamps the landscape', () => {
    // Four assets, hold three: the right penalty is about 0.05, and by 0.3
    // the tuned circuit is the uniform superposition.
    const four = marketOf([0, 1, 2, 3])
    const run = (lam) => {
      const params = { q: 2.5, lam, B: 3 }
      const b = bruteForce(four, params)
      const m = ising(four, params)
      const t = tune(m, b.E, 2)
      return qaoaProbs(m, t.gammas, t.betas)[b.bestFeasible]
    }
    expect(run(0.05)).toBeCloseTo(0.237, 3)
    expect(run(0.3)).toBeCloseTo(1 / 16, 6)
  })

  it('matches Qiskit’s gate conventions', () => {
    // Four assets, q = 2.5, lam = 0.3: Qiskit's RZ, RZZ, RX and XXPlusYYGate
    // circuits give these distributions to 4e-16 at the tuned depth-2 angles.
    const four = marketOf([0, 1, 2, 3])
    const params = { q: 2.5, lam: 0.3, B: 2 }
    const b = bruteForce(four, params)
    const m = ising(four, params)
    const tx = tune(m, b.E, 2)
    const ty = tune(m, b.E, 2, { mixer: 'xy', B: 2 })
    expect(qaoaProbs(m, tx.gammas, tx.betas)[b.bestFeasible]).toBeCloseTo(0.1697, 4)
    expect(qaoaProbs(m, ty.gammas, ty.betas, { mixer: 'xy', B: 2 })[b.bestFeasible]).toBeCloseTo(0.1797, 4)
    expect(scaleOf(m)).toBeGreaterThan(0)
    expect(expectation(qaoaProbs(m, [], []), b.E)).toBeCloseTo(sum([...b.E]) / 16, 12)
  })
})

describe('what it costs, and what noise does', () => {
  it('counts CNOTs as Qiskit transpiles them', () => {
    const m = ising(marketOf([0, 1, 2, 3]), { q: 2.5, lam: 0.3, B: 2 })
    // Qiskit: 24 CNOTs for two penalty layers, 51 for two XY layers plus the
    // Dicke preparation; 17 for one layer routed onto a line.
    expect(circuitCost(m, { p: 2 }).cx).toBe(24)
    expect(circuitCost(m, { mixer: 'xy', p: 2 }).cx).toBe(51)
    expect(circuitCost(m).lineLayerCx).toBe(17)
    expect(xyPairs(4)).toHaveLength(4)
    expect(circuitCost(ising(FIVE, DEFAULT)).couplings).toBe(10)
  })

  it('squashes toward uniform, and errs pessimistically against Aer', () => {
    // Aer, depolarizing_error(p, 2) on every cx, depth-2 penalty circuit on
    // four assets (24 CNOTs): P(opt) = 0.1529 at 1% and 0.1258 at 3%.
    const four = marketOf([0, 1, 2, 3])
    const params = { q: 2.5, lam: 0.3, B: 2 }
    const b = bruteForce(four, params)
    const m = ising(four, params)
    const t = tune(m, b.E, 2)
    const ideal = qaoaProbs(m, t.gammas, t.betas)
    const one = noisyProbs(ideal, 24, 0.01).probs[b.bestFeasible]
    const three = noisyProbs(ideal, 24, 0.03).probs[b.bestFeasible]
    expect(one).toBeCloseTo(0.1480, 3)
    expect(three).toBeCloseTo(0.1166, 3)
    expect(one).toBeLessThan(0.1529)
    expect(three).toBeLessThan(0.1258)
    expect(sum([...noisyProbs(ideal, 24, 0.03).probs])).toBeCloseTo(1, 12)
  })
})
