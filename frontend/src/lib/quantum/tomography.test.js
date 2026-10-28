import { describe, expect, it } from 'vitest'
import {
  TARGETS, targetById, densityOf, exactExpectations, linearInversion, pauliMatrix, pauliLabels,
  settingLabels, settingProbabilities, pauliExpectations, hermitianEigen, eigenvalues, makePhysical,
  fidelityToPure, purity, traceDistance, depolarize, predictedFidelity, reconstruct, seededRng,
  shotSweep, matMul, dagger, maximumLikelihood, pauliStandardErrors, customTarget, logSlope, measureAll,
} from './tomography.js'

const close = (a, b, tol = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(tol)
const trace = (m) => m.reduce((a, row, i) => a + row[i][0], 0)

describe('Pauli bookkeeping', () => {
  it('counts 4 and 16 Paulis, 3 and 9 settings', () => {
    expect(pauliLabels(1)).toEqual(['I', 'X', 'Y', 'Z'])
    expect(pauliLabels(2)).toHaveLength(16)
    expect(settingLabels(1)).toEqual(['X', 'Y', 'Z'])
    expect(settingLabels(2)).toHaveLength(9)
  })

  it('uses Qiskit order: in "ZI" the Z acts on q1, the high bit', () => {
    const ZI = pauliMatrix('ZI')
    expect(ZI.map((row, i) => row[i][0])).toEqual([1, 1, -1, -1])
  })
})

describe('worked examples (code steps 1 to 3)', () => {
  it('the tilted state has Bloch vector (0.6124, 0.6124, 0.5)', () => {
    const E = exactExpectations(densityOf(targetById('tilted').psi))
    close(E.X, Math.sin(Math.PI / 3) * Math.cos(Math.PI / 4))
    close(E.Y, 0.612372, 1e-6)
    close(E.Z, 0.5)
  })

  it('linear inversion of exact expectations gives the state back', () => {
    for (const t of TARGETS) {
      const rho = linearInversion(exactExpectations(densityOf(t.psi)), t.n)
      close(fidelityToPure(rho, t.psi), 1)
      close(purity(rho), 1)
    }
  })

  it('Φ+ has ⟨XX⟩ = 1, ⟨YY⟩ = −1, ⟨ZZ⟩ = 1 and nothing else', () => {
    const E = exactExpectations(densityOf(targetById('phiplus').psi))
    const nonzero = Object.entries(E).filter(([, v]) => Math.abs(v) > 1e-9)
    expect(Object.fromEntries(nonzero.map(([k, v]) => [k, Math.round(v)]))).toEqual({ II: 1, XX: 1, YY: -1, ZZ: 1 })
  })

  it('|1⟩|+⟩ shows ⟨ZI⟩ = −1 and ⟨IX⟩ = 1 in Qiskit order', () => {
    const E = exactExpectations(densityOf(targetById('product').psi))
    close(E.ZI, -1)
    close(E.IX, 1)
    close(E.ZX, -1)
  })
})

describe('measurement', () => {
  it('measuring |+i⟩ in Y always reads 0, in X is a fair coin', () => {
    const rho = densityOf(targetById('plusi').psi)
    close(settingProbabilities(rho, 'Y')[0], 1)
    close(settingProbabilities(rho, 'X')[0], 0.5)
  })

  it('a readout error r shrinks a weight-w Pauli by (1 − 2r)^w', () => {
    const rho = densityOf(targetById('phiplus').psi)
    const r = 0.1
    const probs = settingProbabilities(rho, 'ZZ', r)
    const zz = probs[0] - probs[1] - probs[2] + probs[3]
    close(zz, (1 - 2 * r) ** 2)
  })

  it('averages a Pauli with an I over every setting that measures it', () => {
    // Counts made up so the three settings disagree: ⟨XI⟩ is their mean.
    const counts = { XX: [10, 0, 0, 0], XY: [0, 0, 10, 0], XZ: [5, 0, 5, 0] }
    const E = pauliExpectations(counts, 2)
    close(E.XI, (1 - 1 + 0) / 3)
  })
})

describe('Hermitian eigen-decomposition', () => {
  it('rebuilds a complex Hermitian matrix from its eigenvectors', () => {
    const v = [[0.3, 0.1], [0.2, -0.5], [0.1, 0.4], [-0.6, 0.2]]
    const w = [[0.5, 0], [0, 0.5], [0.5, 0], [0, -0.5]]
    const A = densityOf(v).map((row, i) => row.map((x, j) => [x[0] + 0.5 * densityOf(w)[i][j][0], x[1] + 0.5 * densityOf(w)[i][j][1]]))
    const { values, vectors } = hermitianEigen(A)
    const D = values.map((val, i) => values.map((_, j) => [i === j ? val : 0, 0]))
    const back = matMul(matMul(vectors, D), dagger(vectors))
    back.forEach((row, i) => row.forEach((x, j) => { close(x[0], A[i][j][0], 1e-9); close(x[1], A[i][j][1], 1e-9) }))
    expect(values).toEqual([...values].sort((a, b) => b - a))
  })

  it('finds trace distance 1/√2 between |0⟩ and |+⟩, and 1 between |0⟩ and |1⟩', () => {
    const zero = densityOf(targetById('zero').psi)
    close(traceDistance(zero, densityOf(targetById('plus').psi)), Math.SQRT1_2)
    close(traceDistance(zero, densityOf([[0, 0], [1, 0]])), 1)
  })
})

describe('making an estimate physical', () => {
  it('leaves a physical state alone', () => {
    const rho = depolarize(densityOf(targetById('tilted').psi), 0.2)
    const fixed = makePhysical(rho)
    rho.forEach((row, i) => row.forEach((x, j) => close(fixed[i][j][0], x[0], 1e-9)))
  })

  it('matches the worked example of Smolin, Gambetta and Smith', () => {
    // Their eigenvalues (3/5, 1/2, 7/20, 1/10, −11/20) become (9/20, 7/20, 1/5, 0, 0).
    const mu = [3 / 5, 1 / 2, 7 / 20, 1 / 10, -11 / 20]
    const diag = mu.map((m, i) => mu.map((_, j) => [i === j ? m : 0, 0]))
    expect(eigenvalues(makePhysical(diag)).map((v) => Math.round(v * 1000) / 1000)).toEqual([0.45, 0.35, 0.2, 0, 0])
  })

  it('turns a few-shot estimate with negative eigenvalues into a state', () => {
    const { raw, rho } = reconstruct(targetById('phiplus'), { shots: 200, physical: true, rng: seededRng(1) })
    expect(Math.min(...eigenvalues(raw))).toBeLessThan(-0.01)
    expect(Math.min(...eigenvalues(rho))).toBeGreaterThan(-1e-12)
    close(trace(rho), 1, 1e-9)
  })
})

describe('the device model (code step 5)', () => {
  const psi = targetById('phiplus').psi

  it('predicts 0.8994 for λ = 2%, r = 3%, and 0.985 with the readout mitigated', () => {
    close(predictedFidelity(psi, { lambda: 0.02, readout: 0.03 }), 0.25 * (1 + 3 * 0.98 * 0.94 ** 2))
    close(predictedFidelity(psi, { lambda: 0.02, readout: 0.03, mitigate: true }), 0.985)
  })

  it('agrees with a long simulated run', () => {
    const rng = seededRng(3)
    const noisy = reconstruct(targetById('phiplus'), { shots: 20000, lambda: 0.02, readout: 0.03, rng })
    expect(Math.abs(fidelityToPure(noisy.rho, psi) - 0.8994)).toBeLessThan(0.01)
    const mit = reconstruct(targetById('phiplus'), { shots: 20000, lambda: 0.02, readout: 0.03, mitigate: true, rng })
    expect(Math.abs(fidelityToPure(mit.rho, psi) - 0.985)).toBeLessThan(0.01)
  })
})

describe('error against shots', () => {
  it('falls as about 1/√N: 256 times the shots, about 16 times smaller', () => {
    const s = shotSweep(targetById('phiplus'))
    const slope = Math.log(s.at(-1).distance / s[0].distance) / Math.log(s.at(-1).shots / s[0].shots)
    expect(slope).toBeGreaterThan(-0.6)
    expect(slope).toBeLessThan(-0.4)
  })

  it('is the same chart every time, because the sweep is seeded', () => {
    expect(shotSweep(targetById('tilted'))).toEqual(shotSweep(targetById('tilted')))
  })
})

describe('standard errors', () => {
  it('one setting: √((1 − e²)/N), so 3000 zeros and 1000 ones give 0.0137', () => {
    const se = pauliStandardErrors({ X: [3000, 1000], Y: [2000, 2000], Z: [4000, 0] }, 1)
    close(se.X, Math.sqrt(0.75 / 4000))
    close(se.Y, Math.sqrt(1 / 4000))
    close(se.Z, 0) // read as exactly +1: no spread
  })

  it('a Pauli measured by three settings has √(Σ var)/3, and mitigation widens it by (1 − 2r)^w', () => {
    const counts = { XX: [50, 0, 0, 50], XY: [50, 0, 0, 50], XZ: [50, 0, 0, 50] }
    const se = pauliStandardErrors(counts, 2)
    close(se.XI, Math.sqrt(3 * (1 / 100)) / 3) // each setting has e = 0 for XI
    close(se.XX, 0)
    close(pauliStandardErrors(counts, 2, { mitigateReadout: 0.1 }).XI, se.XI / 0.8)
  })
})

describe('maximum likelihood (Hradil 1997)', () => {
  // Qiskit Aer counts for Φ+, 2000 shots per setting, seed_simulator=5: the
  // run of code steps 3 and 4. Outcome order 00, 01, 10, 11.
  const QISKIT = {
    XX: [990, 0, 0, 1010], XY: [536, 487, 482, 495], XZ: [503, 497, 509, 491],
    YX: [452, 496, 523, 529], YY: [0, 1005, 995, 0], YZ: [482, 517, 499, 502],
    ZX: [504, 495, 503, 498], ZY: [524, 506, 457, 513], ZZ: [983, 0, 0, 1017],
  }
  const psi = targetById('phiplus').psi

  it('matches the code track: fidelity 0.999967, against 0.9911 for the closest state', () => {
    // numpy RρR iteration on the same counts (scratch ml.py, 200 to 2000
    // iterations all give F = 0.999967, eigenvalues 1, 0, 0, 0).
    const ml = maximumLikelihood(QISKIT, 2)
    close(fidelityToPure(ml, psi), 0.999967, 2e-6)
    close(trace(ml), 1, 1e-9)
    expect(Math.min(...eigenvalues(ml))).toBeGreaterThan(-1e-9)
    const closest = makePhysical(linearInversion(pauliExpectations(QISKIT, 2), 2))
    close(fidelityToPure(closest, psi), 0.9911, 1e-4)
  })

  it('folds a known readout error into the fit', () => {
    const t = targetById('tilted')
    const counts = measureAll(densityOf(t.psi), { shots: 200000, readout: 0.1, rng: seededRng(3) })
    expect(fidelityToPure(maximumLikelihood(counts, 1), t.psi)).toBeLessThan(0.92)
    expect(fidelityToPure(maximumLikelihood(counts, 1, { readout: 0.1 }), t.psi)).toBeGreaterThan(0.998)
  })
})

describe('how the infidelity scales', () => {
  it('reads a slope off a power law', () => {
    const pts = [16, 64, 256].map((shots) => ({ shots, d: 3 / Math.sqrt(shots) }))
    close(logSlope(pts, 'd'), -0.5)
  })

  it('on Φ+: about 1/√N for the closest state, about 1/N for maximum likelihood', () => {
    const t = targetById('phiplus')
    const closest = shotSweep(t, { estimator: 'closest' })
    const ml = shotSweep(t, { estimator: 'ml' })
    expect(logSlope(closest, 'infidelity')).toBeGreaterThan(-0.7)
    expect(logSlope(ml, 'infidelity')).toBeLessThan(-0.85)
    // The trace distance is 1/√N for both.
    for (const s of [closest, ml]) expect(Math.abs(logSlope(s, 'distance') + 0.5)).toBeLessThan(0.1)
  })

  it('on Tilted, between the measurement axes, maximum likelihood is stuck near 1/√N too', () => {
    expect(logSlope(shotSweep(targetById('tilted'), { estimator: 'ml' }), 'infidelity')).toBeGreaterThan(-0.7)
  })
})

describe('a custom qubit', () => {
  it('has Bloch vector (sin θ cos φ, sin θ sin φ, cos θ)', () => {
    const E = exactExpectations(densityOf(customTarget(Math.PI / 3, Math.PI / 4).psi))
    close(E.X, 0.612372, 1e-6)
    close(E.Y, 0.612372, 1e-6)
    close(E.Z, 0.5)
  })
})
