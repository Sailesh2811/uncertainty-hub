import { describe, expect, it } from 'vitest'
import {
  molecule, normBound, safeTau, phaseOf, energyOf, binWidth, aliases, bitsForAccuracy,
  dirichlet, inputWeights, idealDistribution, nearestBin, successWithin, qftCX,
  circuitCost, qpeGates, circuitDistribution, noisyCounts, mulberry32, CHEMICAL_ACCURACY,
} from './qpeChemistry.js'

const EQ = 0.7414
const sum = (xs) => xs.reduce((s, v) => s + v, 0)
const maxDiff = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0)

describe('the molecule', () => {
  it('has the spectrum of the VQE project, and a Hartree-Fock state that is mostly ground state', () => {
    const m = molecule(EQ)
    // numpy.linalg.eigvalsh on the same 2x2 matrix: -1.13727017, 0.4798361
    expect(m.E0).toBeCloseTo(-1.13727017, 7)
    expect(m.E1).toBeCloseTo(0.4798361, 7)
    expect(m.hfGround).toBeCloseTo(0.9873, 4)
    // Stretch the bond and Hartree-Fock stops being a good guess.
    expect(molecule(1.5).hfGround).toBeCloseTo(0.8737, 4)
    expect(molecule(2.5).hfGround).toBeCloseTo(0.5944, 4)
  })

  it('chooses the window from a bound that needs no diagonalisation', () => {
    for (const R of [0.3, 0.5, EQ, 1.5, 2.5]) {
      const m = molecule(R)
      expect(normBound(m)).toBeGreaterThanOrEqual(Math.max(Math.abs(m.E0), Math.abs(m.E1)))
      expect(aliases(m, safeTau(m))).toBe(false)
    }
    // Twice the time halves the window, and the excited state at 0.5 A falls out.
    const m = molecule(0.5)
    expect(aliases(m, 2 * safeTau(m))).toBe(true)
  })

  it('maps energy to phase and back without being told the answer', () => {
    const tau = 2
    for (const E of [-1.5, -1.137, -0.2, 0, 0.3, 1.5]) {
      expect(energyOf(phaseOf(E, tau), tau)).toBeCloseTo(E, 12)
    }
  })
})

describe('the ideal distribution', () => {
  it('is one spike on a dyadic phase and leaks otherwise', () => {
    expect(dirichlet(0.125, 2, 4)).toBeCloseTo(1, 12)
    expect(dirichlet(0.125, 3, 4)).toBeCloseTo(0, 12)
    // 0.34 x 16 = 5.44 sits between two outcomes, so the peak spreads. (0.31,
    // the value the old brief suggested, is 4.96 x 16ths and spreads hardly at all.)
    const leaky = Array.from({ length: 16 }, (_, k) => dirichlet(0.34, k, 4))
    expect(sum(leaky)).toBeCloseTo(1, 12)
    expect(Math.max(...leaky)).toBeCloseTo(0.506, 3)
    expect(dirichlet(0.31, 5, 4)).toBeGreaterThan(0.99)
  })

  it('matches a gate-by-gate run of the circuit, compressed or not', () => {
    // And both match Qiskit's Statevector on the same circuit to 8e-15.
    const m = molecule(EQ)
    const tau = safeTau(m)
    for (const n of [3, 5, 6]) {
      for (const theta of [0, m.groundAngle, 1.1]) {
        const formula = idealDistribution(m, tau, n, theta)
        expect(maxDiff(circuitDistribution(m, tau, n, { theta }), formula)).toBeLessThan(1e-12)
        expect(maxDiff(circuitDistribution(m, tau, n, { theta, compressed: false }), formula)).toBeLessThan(1e-12)
      }
    }
  })

  it('reads the ground energy to within the bin, and only as often as the input allows', () => {
    const m = molecule(EQ)
    const tau = safeTau(m)
    const six = nearestBin(m, tau, 6)
    expect(six.k).toBe(27)
    expect(six.energy).toBeCloseTo(-1.1499231273, 9)   // Qiskit, same circuit
    expect(Math.abs(six.energy - m.E0)).toBeLessThanOrEqual(binWidth(tau, 6) / 2)
    expect(idealDistribution(m, tau, 6)[27]).toBeCloseTo(0.7320, 4)
    // Ten bits reach chemical accuracy at this window.
    expect(bitsForAccuracy(tau)).toBe(10)
    expect(Math.abs(nearestBin(m, tau, 10).energy - m.E0)).toBeLessThan(CHEMICAL_ACCURACY)
    // At 2.5 A the Hartree-Fock input is 59% ground state, so even a perfect
    // run finds the ground energy at most 59% of the time.
    const far = molecule(2.5)
    const ft = safeTau(far)
    const hf = successWithin(idealDistribution(far, ft, 12, 0), far, ft, 12, 0.005)
    expect(hf).toBeLessThan(far.hfGround + 1e-9)
    const exact = successWithin(idealDistribution(far, ft, 12, far.groundAngle), far, ft, 12, 0.005)
    expect(exact).toBeGreaterThan(hf + 0.3)
    expect(inputWeights(far, far.groundAngle).ground).toBeCloseTo(1, 12)
  })
})

describe('what it costs, and what noise does', () => {
  it('counts CNOTs the way Qiskit transpiles the circuit', () => {
    // Qiskit 2.4, basis ["cx","rz","sx","x"]: 51 CNOTs at optimisation levels
    // 0 and 1 for six counting qubits (42 at level 2).
    expect(qftCX(6)).toBe(39)
    expect(circuitCost(6).cx).toBe(51)
    const gates = qpeGates(molecule(EQ), 1, 6)
    expect(sum(gates.map((g) => g.cx || 0))).toBe(51)
    // Without the classical shortcut, U^(2^j) is 2^j runs of U.
    expect(circuitCost(6, { compressed: false })).toMatchObject({ uses: 63, cx: 165 })
    expect(circuitCost(10, { compressed: false }).uses).toBe(1023)
  })

  it('reproduces Aer’s depolarising noise model', () => {
    // Aer, depolarizing_error(p, 2) on every cx, 200000 shots, density matrix:
    // P(k = 27) = 0.5126 at p = 1% and 0.2603 at p = 3%.
    const m = molecule(EQ)
    const tau = safeTau(m)
    const at = (p2) => {
      const c = noisyCounts(m, tau, 6, { shots: 40000, p2, rng: mulberry32(5) })
      return c[27] / sum(c)
    }
    expect(Math.abs(at(0.01) - 0.5126)).toBeLessThan(0.008)
    expect(Math.abs(at(0.03) - 0.2603)).toBeLessThan(0.008)
  })

  it('draws from the ideal distribution on a perfect device, and flips bits on readout', () => {
    const m = molecule(EQ)
    const tau = safeTau(m)
    const c = noisyCounts(m, tau, 4, { shots: 20000, rng: mulberry32(9) })
    const ideal = idealDistribution(m, tau, 4)
    expect(maxDiff([...c].map((v) => v / 20000), [...ideal])).toBeLessThan(0.015)
    const r = noisyCounts(m, tau, 4, { shots: 20000, readout: 0.05, rng: mulberry32(9) })
    const peak = nearestBin(m, tau, 4).k
    expect(r[peak] / 20000).toBeLessThan(c[peak] / 20000 - 0.1)
  })
})
