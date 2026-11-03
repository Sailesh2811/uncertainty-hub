import { describe, it, expect } from 'vitest'
import { distanceForTarget, patchQubits } from './quantum/ftScaling'
import {
  CHEMICAL_ACCURACY,
  ESTIMATES,
  H2_BOND,
  KT_ROOM,
  WORKSPACE_2021,
  bondCurve,
  chemicalWindow,
  cleanRun,
  curveAt,
  curveMinimum,
  dialEnergy,
  energyFromAverages,
  foldFactor,
  foldFactorKcal,
  groundPhi,
  h2Terms,
  halfLifeGates,
  kcal,
  logicalQubits,
  machineBill,
  pairState,
  patternCount,
  runSeconds,
  sampleAverages,
  sayCount,
  sayDuration,
} from './qpathMolecules'

const near = (a, b, tol) => Math.abs(a - b) <= tol

describe('qpathMolecules: the H2 numbers', () => {
  const terms = h2Terms(H2_BOND)

  it('pins the H2 terms at 0.735 angstrom', () => {
    expect(near(terms.hf, -1.117, 5e-5)).toBe(true)
    expect(near(terms.exact, -1.13731, 5e-5)).toBe(true)
    expect(near(terms.correlation, 0.02031, 5e-5)).toBe(true)
    expect(near(terms.gI, -0.3211, 5e-4)).toBe(true)
    expect(near(terms.gZ, -0.7959, 5e-4)).toBe(true)
    expect(near(terms.gX, 0.1809, 5e-4)).toBe(true)
  })

  it('finds the ground dial angle and its pair state', () => {
    expect(near(groundPhi(terms), -6.4, 0.01)).toBe(true)
    const s = pairState(-6.4)
    expect(near(s[0], 0, 1e-12)).toBe(true)
    expect(near(s[1], -0.1115, 5e-4)).toBe(true)
    expect(near(s[2], 0.9938, 5e-4)).toBe(true)
    expect(near(s[3], 0, 1e-12)).toBe(true)
    expect(near(s[1] ** 2 + s[2] ** 2, 1, 1e-12)).toBe(true)
  })

  it('reads the dial energy: Hartree-Fock at 0, near exact at -6, the top at 90', () => {
    expect(near(dialEnergy(terms, -6), -1.13722, 5e-5)).toBe(true)
    expect(near(dialEnergy(terms, 0), -1.117, 5e-5)).toBe(true)
    expect(near(dialEnergy(terms, 0), terms.hf, 1e-12)).toBe(true)
    expect(near(dialEnergy(terms, 90), 0.47475, 5e-5)).toBe(true)
    expect(dialEnergy(terms, groundPhi(terms))).toBeLessThanOrEqual(terms.exact + 1e-9)
  })

  it('has a chemical window of whole degrees from -8 to -5', () => {
    expect(chemicalWindow(terms)).toEqual([-8, -7, -6, -5])
    expect(CHEMICAL_ACCURACY).toBe(1.6e-3)
  })

  it('no dial setting scores below the exact energy', () => {
    for (let phi = -89; phi <= 90; phi++) expect(dialEnergy(terms, phi)).toBeGreaterThanOrEqual(terms.exact - 1e-9)
  })

  it('rebuilds the energy from the two averages', () => {
    expect(near(energyFromAverages(terms, 1, 0), terms.hf, 1e-12)).toBe(true)
    const avg = sampleAverages(-6.4, 200, () => 0.5)
    expect(avg.z.plus + avg.z.minus).toBe(200)
    expect(avg.x.plus + avg.x.minus).toBe(200)
    const perfect = sampleAverages(-6.4, 100000, mulberry32(3))
    expect(near(energyFromAverages(terms, perfect.z.average, perfect.x.average), terms.exact, 5e-3)).toBe(true)
  })
})

describe('qpathMolecules: the bond curve', () => {
  const curve = bondCurve()

  it('runs from 0.3 to 2.5 in steps of 0.05 and bottoms out at 0.75', () => {
    expect(curve.length).toBe(45)
    expect(curve[0].R).toBe(0.3)
    expect(curve.at(-1).R).toBe(2.5)
    const min = curveMinimum(curve)
    expect(min.R).toBe(0.75)
    expect(near(min.exact, -1.13712, 5e-5)).toBe(true)
  })

  it('pins the far end and the binding', () => {
    const far = curve.at(-1)
    expect(near(far.hf, -0.70294, 5e-5)).toBe(true)
    expect(near(far.exact, -0.93605, 5e-5)).toBe(true)
    expect(near(far.binding, 0, 1e-12)).toBe(true)
    expect(near(far.hf - far.exact, 0.2331, 5e-4)).toBe(true)
    const at = curveAt(curve, 0.75)
    expect(near(at.binding, -0.20106, 5e-5)).toBe(true)
    expect(near(kcal(at.binding), -126.2, 0.1)).toBe(true)
    expect(near(curveAt(curve, 1.1).exact - curveMinimum(curve).exact, 0.05792, 5e-5)).toBe(true)
  })

  it('picks the nearest row', () => {
    expect(curveAt(curve, 0.76).R).toBe(0.75)
    expect(curveAt(curve, 1.12).R).toBe(1.1)
  })
})

describe('qpathMolecules: the fold factor', () => {
  it('pins kT and the factors', () => {
    expect(KT_ROOM).toBe(9.44e-4)
    expect(near(kcal(KT_ROOM), 0.593, 1e-3)).toBe(true)
    expect(near(foldFactor(CHEMICAL_ACCURACY), 5.45, 0.01)).toBe(true)
    expect(near(foldFactorKcal(2.7), 95.5, 0.2)).toBe(true)
    expect(near(foldFactorKcal(3), 158, 0.5)).toBe(true)
    expect(foldFactor(0)).toBe(1)
  })

  it('counts patterns as a doubling', () => {
    expect(patternCount(3)).toBe(8)
    expect(patternCount(10)).toBe(1024)
    expect(patternCount(54)).toBe(2 ** 54)
  })
})

describe('qpathMolecules: the machine', () => {
  it('pins the code distances and the qubit bill', () => {
    expect(distanceForTarget(1e-3, 1e-12)).toBe(23)
    expect(patchQubits(23)).toBe(1058)
    expect(machineBill(2000, 1e-3, 1e-12)).toEqual({ d: 23, each: 1058, total: 2116000 })
    expect(distanceForTarget(1e-4, 1e-12)).toBe(11)
    expect(patchQubits(11)).toBe(242)
    expect(machineBill(2000, 1e-4, 1e-12).total).toBe(484000)
    expect(machineBill(2000, 2e-2, 1e-12).d).toBeNull()
    expect(patchQubits(ESTIMATES.today.distance)).toBe(98)
  })

  it('counts logical qubits as two per orbital plus the 2021 workspace', () => {
    expect(WORKSPACE_2021).toBe(2044)
    expect(logicalQubits(76)).toEqual({ register: 152, workspace: 2044, total: 2196 })
    expect(logicalQubits(ESTIMATES.lee2021.orbitals).total).toBe(ESTIMATES.lee2021.logical)
    const bill = machineBill(ESTIMATES.lee2021.logical, 1e-3, 1e-12).total
    expect(bill).toBeGreaterThan(2e6)
    expect(bill).toBeLessThan(4e6)
  })

  it('pins the clean-run half-life and the run times', () => {
    expect(near(cleanRun(1e-3, 693), 0.5, 1e-3)).toBe(true)
    expect(near(halfLifeGates(1e-3), 692.8, 0.1)).toBe(true)
    expect(cleanRun(1e-3, 0)).toBe(1)
    expect(sayDuration(runSeconds(1e10))).toBe('2.8 hours')
    expect(sayDuration(runSeconds(1e14))).toBe('3.2 years')
    expect(sayDuration(runSeconds(1e6))).toBe('1 second')
  })

  it('says counts in short words', () => {
    expect(sayCount(1058)).toBe('1,058')
    expect(sayCount(2116000)).toBe('2.1 million')
    expect(sayCount(1e7)).toBe('10.0 million')
  })
})

/** mulberry32, as lib/quantum/qpeChemistry.js has it, so the sample test is deterministic. */
function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let x = t
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}
