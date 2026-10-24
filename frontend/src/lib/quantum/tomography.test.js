import { describe, expect, it } from 'vitest'
import {
  TARGETS, targetById, densityOf, exactExpectations, linearInversion, pauliMatrix, pauliLabels,
  settingLabels, settingProbabilities, pauliExpectations, hermitianEigen, eigenvalues, makePhysical,
  fidelityToPure, purity, traceDistance, depolarize, predictedFidelity, reconstruct, seededRng,
  shotSweep, matMul, dagger,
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
