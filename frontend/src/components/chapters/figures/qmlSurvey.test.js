import { describe, it, expect } from 'vitest'
import {
  fourierMagnitudes, fixedWeights, reuploadExpZ,
  toyDataset, quantumKernel, classicalKernel, gramMatrix, classSeparation, kernelAlignment,
  qmlPlateauPoint, QML_PLATEAU_WIDTH, QML_PLATEAU_LAYER_STEPS,
  QML_CLAIMS,
} from './qmlSurvey.js'

describe('data re-uploading and its Fourier spectrum', () => {
  it('gives a single encoding layer no frequency above 1, and a nonzero frequency-1 component', () => {
    const weights = fixedWeights(2 * 1)
    const mags = fourierMagnitudes(weights, 1, 4)
    for (const { freq, mag } of mags) {
      if (freq > 1) expect(mag).toBeLessThan(1e-9)
    }
    expect(mags.find((m) => m.freq === 1).mag).toBeCloseTo(0.4896, 3)
  })

  it('bounds the spectrum at the number of re-uploading layers, for several layer counts', () => {
    for (const layers of [1, 2, 3, 4]) {
      const weights = fixedWeights(2 * layers)
      const mags = fourierMagnitudes(weights, layers, layers + 3)
      for (const { freq, mag } of mags) {
        if (freq > layers) expect(mag).toBeLessThan(1e-9)
      }
    }
  })

  it('is a real, bounded signal: |<Z>| never exceeds 1', () => {
    const weights = fixedWeights(2 * 4)
    for (let k = 0; k < 32; k += 1) {
      const x = (2 * Math.PI * k) / 32
      const z = reuploadExpZ(x, weights, 4)
      expect(Math.abs(z)).toBeLessThanOrEqual(1 + 1e-9)
    }
  })
})

describe('kernels on an ordinary, non-adversarial dataset', () => {
  const { xs, labels } = toyDataset()
  const Kq = gramMatrix(quantumKernel, xs)
  const Kc = gramMatrix((a, b) => classicalKernel(a, b, 1), xs)

  it('gives every kernel a diagonal of 1: a state always overlaps itself completely', () => {
    for (let i = 0; i < xs.length; i += 1) {
      expect(Kq[i][i]).toBeCloseTo(1, 9)
      expect(Kc[i][i]).toBeCloseTo(1, 9)
    }
  })

  it('is symmetric for both kernels', () => {
    for (let i = 0; i < xs.length; i += 1) {
      for (let j = 0; j < xs.length; j += 1) {
        expect(Kq[i][j]).toBeCloseTo(Kq[j][i], 9)
        expect(Kc[i][j]).toBeCloseTo(Kc[j][i], 9)
      }
    }
  })

  it('separates the two classes with both kernels, and lets the plain classical kernel separate them more cleanly', () => {
    const sepQ = classSeparation(Kq, labels)
    const sepC = classSeparation(Kc, labels)
    expect(sepQ.within).toBeGreaterThan(sepQ.between)
    expect(sepC.within).toBeGreaterThan(sepC.between)
    // On this ordinary, non-adversarial dataset the classical kernel's gap
    // is not just present, it is clearly larger than the quantum feature
    // map's own gap: no automatic advantage here, and if anything the
    // reverse.
    const gapQ = sepQ.within - sepQ.between
    const gapC = sepC.within - sepC.between
    expect(gapC).toBeGreaterThan(gapQ)
    expect(gapQ).toBeCloseTo(0.262, 2)
    expect(gapC).toBeCloseTo(0.945, 2)
  })

  it('scores lower kernel-target alignment for the quantum feature map than for the classical kernel, on this dataset', () => {
    const aQ = kernelAlignment(Kq, labels)
    const aC = kernelAlignment(Kc, labels)
    expect(aQ).toBeGreaterThan(0)
    expect(aC).toBeGreaterThan(aQ)
    expect(aQ).toBeCloseTo(0.159, 2)
    expect(aC).toBeCloseTo(0.703, 2)
  })
})

describe('trainability of a re-uploading circuit', () => {
  it('gives the local readout more gradient variance than the global one at shallow depth', () => {
    const p = qmlPlateauPoint(QML_PLATEAU_WIDTH, QML_PLATEAU_LAYER_STEPS[0], { samples: 40 })
    expect(p.localVar).toBeGreaterThan(p.globalVar)
  })

  it('lets the local advantage shrink toward 1 as re-upload depth grows at fixed width', () => {
    const shallow = qmlPlateauPoint(QML_PLATEAU_WIDTH, QML_PLATEAU_LAYER_STEPS[0], { samples: 60 })
    const deep = qmlPlateauPoint(QML_PLATEAU_WIDTH, QML_PLATEAU_LAYER_STEPS[QML_PLATEAU_LAYER_STEPS.length - 1], { samples: 60 })
    const ratioShallow = shallow.localVar / shallow.globalVar
    const ratioDeep = deep.localVar / deep.globalVar
    expect(ratioDeep).toBeLessThan(ratioShallow)
  })
})

describe('reference data', () => {
  it('gives every claim a reason', () => {
    for (const c of QML_CLAIMS) {
      expect(typeof c.holds).toBe('boolean')
      expect(c.why.length).toBeGreaterThan(20)
    }
  })
})
