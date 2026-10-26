import { describe, it, expect } from 'vitest'
import {
  beamSplitter, phaseShifter, reflectivity, angleFor, embed, chain, matMul, unitarityError, diffUpToPhase,
  permanent, permanentBySum, determinant, ryserCost, determinantCost,
  transitionProbability, distinguishableProbability, fermionProbability, transitionAmplitude,
  outputPatterns, patternCount, collisionFreeCount, hom, homCoincidence, homVisibility, overlapForDelay,
  haarUnitary, fourierUnitary, decompose, meshSplitters, reckDepth, clementsDepth,
  bosonDistribution, samplePatterns, totalVariation, collisionFreeProbability,
  applyGate, blochVector, machZehnder, dualRailGate, rx, ry, rz,
  KLM_NS_SUCCESS, KLM_CZ_SUCCESS, teleportSuccess, boostedCzSuccess, postselectedCz, bellMeasurement,
  FUSION_SUCCESS, FUSION_BOOSTED, fusionWithLoss, chainSuccess,
} from './photonics.js'

const ZERO = [[1, 0], [0, 0]]

describe('optical elements', () => {
  it('a beam splitter is unitary, with R = sin²θ, and is R_y(2θ) on a dual-rail qubit', () => {
    for (const t of [0, 0.3, Math.PI / 4, 1.2]) {
      expect(unitarityError(beamSplitter(t))).toBeLessThan(1e-12)
      expect(diffUpToPhase(beamSplitter(t), ry(2 * t))).toBeLessThan(1e-12)
    }
    expect(reflectivity(Math.PI / 4)).toBeCloseTo(0.5, 12)
    expect(reflectivity(angleFor(0.3))).toBeCloseTo(0.3, 12)
  })

  it('a phase shifter is R_z(φ) up to a global phase', () => {
    expect(diffUpToPhase(phaseShifter(0.7), rz(0.7))).toBeLessThan(1e-12)
  })

  it('a Mach-Zehnder is R_x(φ) after a fixed R_y(π), and sends |0⟩ to (0, sin φ, −cos φ)', () => {
    for (const phi of [0, 0.4, Math.PI / 2, 2]) {
      expect(diffUpToPhase(machZehnder(phi), matMul(rx(phi), ry(Math.PI)))).toBeLessThan(1e-12)
      const b = blochVector(applyGate(machZehnder(phi), ZERO))
      expect(b.x).toBeCloseTo(0, 12)
      expect(b.y).toBeCloseTo(Math.sin(phi), 12)
      expect(b.z).toBeCloseTo(-Math.cos(phi), 12)
    }
  })

  it('a single splitter at θ = 30° sends |0⟩ to P(|0⟩) = 0.75 and Bloch (0.866, 0, 0.5)', () => {
    const psi = applyGate(dualRailGate(Math.PI / 6, 0, 0), ZERO)
    const b = blochVector(psi)
    expect((1 + b.z) / 2).toBeCloseTo(0.75, 12)
    expect(b.x).toBeCloseTo(0.866, 3)
    expect(b.z).toBeCloseTo(0.5, 12)
  })
})

describe('permanents', () => {
  it('Ryser agrees with the sum over permutations', () => {
    const U = haarUnitary(5, 3)
    const a = permanent(U)
    const b = permanentBySum(U)
    expect(a[0]).toBeCloseTo(b[0], 10)
    expect(a[1]).toBeCloseTo(b[1], 10)
    expect(permanent([[1, 2], [3, 4]])[0]).toBe(10)
    expect(determinant([[1, 2], [3, 4]])[0]).toBeCloseTo(-2, 12)
    expect(permanent([[1, 1, 1], [1, 1, 1], [1, 1, 1]])[0]).toBe(6)
    expect(determinant([[1, 1, 1], [1, 1, 1], [1, 1, 1]])[0]).toBeCloseTo(0, 12)
  })

  it('the 3-mode Fourier interferometer: Perm = −1/√3, so P(1,1,1) = 1/3 against 2/9', () => {
    const F = fourierUnitary(3)
    expect(permanent(F)[0]).toBeCloseTo(-1 / Math.sqrt(3), 12)
    expect(transitionProbability(F, [1, 1, 1], [1, 1, 1])).toBeCloseTo(1 / 3, 12)
    expect(distinguishableProbability(F, [1, 1, 1], [1, 1, 1])).toBeCloseTo(2 / 9, 12)
    const d = bosonDistribution(F, 3)
    expect(d.filter((x) => x.p < 1e-12)).toHaveLength(6)
    expect(transitionProbability(F, [1, 1, 1], [3, 0, 0])).toBeCloseTo(2 / 9, 12)
  })

  it('costs: Ryser n2ⁿ against n³; at n = 30 and 50', () => {
    expect(ryserCost(30) / 1e10).toBeCloseTo(3.22, 2)
    expect(ryserCost(50) / 1e16).toBeCloseTo(5.63, 2)
    expect(determinantCost(50)).toBe(125000)
  })

  it('counts patterns: C(m + n − 1, n) and C(m, n)', () => {
    expect(patternCount(2, 2)).toBe(3)
    expect(patternCount(3, 5)).toBe(35)
    expect(patternCount(3, 6)).toBe(56)
    expect(collisionFreeCount(3, 6)).toBe(20)
    expect(patternCount(4, 8)).toBe(330)
    expect(collisionFreeCount(4, 8)).toBe(70)
    expect(outputPatterns(3, 6)).toHaveLength(56)
  })
})

describe('Hong-Ou-Mandel', () => {
  it('50:50: Perm = 0, coincidences 0 identical, 1/2 distinguishable, 0.1 at x = 0.8', () => {
    expect(Math.abs(hom(0.5, 1).perm)).toBeLessThan(1e-12)
    expect(hom(0.5, 1).coincidence).toBeCloseTo(0, 12)
    expect(hom(0.5, 1).bothTop).toBeCloseTo(0.5, 12)
    expect(hom(0.5, 0).coincidence).toBeCloseTo(0.5, 12)
    expect(hom(0.5, 0.8).coincidence).toBeCloseTo(0.1, 12)
    expect(hom(0.5, 0.8).bothTop).toBeCloseTo(0.45, 12)
  })

  it('R = 0.3: Perm = T − R = 0.4, coincidence 0.16 identical, 0.58 distinguishable; visibility 0.724', () => {
    expect(hom(0.3, 1).perm).toBeCloseTo(0.4, 12)
    expect(hom(0.3, 1).coincidence).toBeCloseTo(0.16, 12)
    expect(hom(0.3, 0).coincidence).toBeCloseTo(0.58, 12)
    expect(homVisibility(0.3)).toBeCloseTo(0.724, 3)
    expect(homVisibility(0.5)).toBeCloseTo(1, 12)
  })

  it('the closed form matches the permanents, and fermions never bunch', () => {
    for (const R of [0.1, 0.3, 0.5, 0.8]) {
      for (const x of [0, 0.4, 1]) expect(hom(R, x).coincidence).toBeCloseTo(homCoincidence(R, x), 12)
      expect(hom(R, 1).fermions).toBeCloseTo(1, 12)
    }
  })

  it('a delay of one coherence time leaves x = e⁻¹, coincidence 0.316', () => {
    expect(overlapForDelay(1)).toBeCloseTo(0.368, 3)
    expect(homCoincidence(0.5, overlapForDelay(1))).toBeCloseTo(0.316, 3)
  })
})

describe('meshes and random interferometers', () => {
  it('a Haar unitary is unitary, and decomposes into m(m − 1)/2 cells', () => {
    for (const m of [3, 4, 6, 8]) {
      const U = haarUnitary(m, 1)
      expect(unitarityError(U)).toBeLessThan(1e-12)
      const d = decompose(U)
      expect(d.cells).toHaveLength(meshSplitters(m))
      expect(d.error).toBeLessThan(1e-10)
      expect(d.offDiagonal).toBeLessThan(1e-10)
    }
    expect(meshSplitters(6)).toBe(15)
    expect(reckDepth(6)).toBe(9)
    expect(clementsDepth(6)).toBe(6)
  })

  it('embedding and chaining build a mode unitary', () => {
    const U = chain(embed(3, beamSplitter(0.3), 0, 1), embed(3, beamSplitter(0.5), 1, 2))
    expect(unitarityError(U)).toBeLessThan(1e-12)
  })
})

describe('boson sampling', () => {
  it('Haar m = 6, n = 3, seed 1: 56 patterns, collision free 0.314 against 0.581, distance 0.364', () => {
    const d = bosonDistribution(haarUnitary(6, 1), 3)
    expect(d).toHaveLength(56)
    expect(d.reduce((s, x) => s + x.p, 0)).toBeCloseTo(1, 10)
    expect(d.reduce((s, x) => s + x.pDist, 0)).toBeCloseTo(1, 10)
    expect(collisionFreeProbability(d)).toBeCloseTo(0.314, 3)
    expect(collisionFreeProbability(d, 'pDist')).toBeCloseTo(0.581, 3)
    expect(totalVariation(d.map((x) => x.p), d.map((x) => x.pDist))).toBeCloseTo(0.364, 3)
    const counts = samplePatterns(d, 1000, 1)
    expect(counts.reduce((a, b) => a + b, 0)).toBe(1000)
  })

  it('fermions in the Fourier tritter: |det|² = 1 on (1,1,1)', () => {
    expect(fermionProbability(fourierUnitary(3), [1, 1, 1], [1, 1, 1])).toBeCloseTo(1, 10)
  })
})

describe('two-qubit gates and fusion', () => {
  it('KLM: 1/4 per sign gate, 1/16 for the basic CZ; teleportation n/(n + 1)', () => {
    expect(KLM_NS_SUCCESS).toBe(0.25)
    expect(KLM_CZ_SUCCESS).toBe(0.0625)
    expect(teleportSuccess(1)).toBe(0.5)
    expect(boostedCzSuccess(1)).toBe(0.25)
    expect(boostedCzSuccess(9)).toBeCloseTo(0.81, 12)
  })

  it('the post-selected CZ is (1/3) diag(1, 1, 1, −1), succeeding with 1/9 for every input', () => {
    const { matrix, success } = postselectedCz()
    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        const want = i === j ? (i === 3 ? -1 / 3 : 1 / 3) : 0
        expect(matrix[i][j][0]).toBeCloseTo(want, 12)
        expect(matrix[i][j][1]).toBeCloseTo(0, 12)
      }
      expect(success[i]).toBeCloseTo(1 / 9, 12)
    }
  })

  it('a linear-optics Bell measurement identifies Ψ+ and Ψ− and never Φ±: success 1/2', () => {
    const b = bellMeasurement()
    expect(b.success).toBeCloseTo(0.5, 12)
    expect(b.perState['Ψ+']).toBeCloseTo(1, 12)
    expect(b.perState['Ψ−']).toBeCloseTo(1, 12)
    expect(b.perState['Φ+']).toBe(0)
    expect(FUSION_SUCCESS).toBe(0.5)
    expect(FUSION_BOOSTED).toBe(0.75)
  })

  it('loss: η = 0.9 lets both photons arrive with 0.81, a fusion succeed with 0.405; ten in a row 1.2 × 10⁻⁴', () => {
    expect(fusionWithLoss(0.9).bothArrive).toBeCloseTo(0.81, 12)
    expect(fusionWithLoss(0.9).success).toBeCloseTo(0.405, 12)
    expect(fusionWithLoss(0.9, FUSION_BOOSTED).success).toBeCloseTo(0.6075, 12)
    expect(chainSuccess(10, 0.9) * 1e4).toBeCloseTo(1.2, 1)
  })

  it('amplitudes divide by the factorials', () => {
    const U = beamSplitter(Math.PI / 4)
    const a = transitionAmplitude(U, [1, 1], [2, 0])
    expect(a[0] ** 2 + a[1] ** 2).toBeCloseTo(0.5, 12)
  })
})
