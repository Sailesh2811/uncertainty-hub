import { describe, expect, it } from 'vitest'
import {
  GAMMA_MHZ_PER_UT, ramseyPhase, ramseyP, fieldPeriod, slopeP, dephasedContrast, bathSpread,
  fringeScan, fitField, sensitivity, bestWait, echoPhase, echoPeak, echoT2, echoContrast,
  recoverAmplitude, readoutSigmaR, TYPICAL_PHOTONS, ensembleSize, seededRng, binomial, fmtEta,
} from './magnetometer.js'

const close = (a, b, tol) => expect(Math.abs(a - b)).toBeLessThan(tol)

// These are the numbers the code track prints (backend/content/projects/ramsey-magnetometer.json).
describe('Ramsey fringe (code steps 1 and 2)', () => {
  it('uses the NV gyromagnetic ratio, 28.02 GHz/T', () => {
    close(GAMMA_MHZ_PER_UT, 0.02802, 1e-12)
  })

  it('gives phase 1.7605 rad and P = 0.5943 at 10 µT and 1 µs', () => {
    close(ramseyPhase(10, 1), 1.7605, 1e-4)
    close(ramseyP(10, 1), 0.5943, 1e-4)
    close(ramseyP(10, 1, { c0: 0.6 }), 0.5566, 1e-4)
    close(ramseyP(0, 1), 0, 1e-12)
  })

  it('cannot tell fields one period (35.69 µT at 1 µs) apart', () => {
    close(fieldPeriod(1), 35.69, 0.005)
    close(ramseyP(10 + fieldPeriod(1), 1), ramseyP(10, 1), 1e-12)
  })

  it('has slope 0.08645 per µT at 10 µT and 1 µs', () => {
    close(slopeP(10, 1), 0.08645, 1e-5)
  })
})

describe('dephasing (code step 3)', () => {
  it('a 4.016 µT Gaussian bath gives T2* = 2 µs, contrast 1/e at T2*', () => {
    close(bathSpread(2), 4.016, 1e-3)
    close(dephasedContrast(2, 2), Math.exp(-1), 1e-12)
    // Monte Carlo average of the spin over the bath matches the closed form.
    const rng = seededRng(3)
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng())
    const fields = Array.from({ length: 40000 }, () => 10 + bathSpread(2) * gauss())
    for (const tau of [0.5, 1, 2]) {
      let re = 0
      let im = 0
      for (const b of fields) { re += Math.cos(ramseyPhase(b, tau)); im += Math.sin(ramseyPhase(b, tau)) }
      close(Math.hypot(re, im) / fields.length, dephasedContrast(tau, 2), 0.01)
    }
  })
})

describe('best wait (code steps 4 and 7)', () => {
  it('is T2*/2 = 1.000 µs at 7.29 nT/√Hz with no overhead', () => {
    const b = bestWait({ t2Star: 2, overhead: 0 })
    close(b.tau, 1.0, 0.002)
    close(b.eta * 1e9, 7.29, 0.01)
  })

  it('moves to 1.270 µs at 12.10 nT/√Hz with 2 µs overhead', () => {
    const b = bestWait({ t2Star: 2, overhead: 2 })
    close(b.tau, 1.27, 0.002)
    close(b.eta * 1e9, 12.10, 0.01)
  })

  it('gives σR = 35.5, a single NV at 430 nT/√Hz, and 1.85e11 NVs for 1 pT/√Hz', () => {
    const s = readoutSigmaR(TYPICAL_PHOTONS.a0, TYPICAL_PHOTONS.a1)
    close(s, 35.5, 0.05)
    const single = sensitivity(1.27, { t2Star: 2, overhead: 2, sigmaR: s })
    close(single * 1e9, 430, 1)
    const n = ensembleSize(single, 1e-12)
    expect(n).toBeGreaterThan(1.84e11)
    expect(n).toBeLessThan(1.86e11)
    expect(fmtEta(single)).toBe('430 nT/√Hz')
  })
})

describe('fitting a field (code step 5)', () => {
  it('brackets the true field about as often as a one-sigma bar should', () => {
    const z = []
    for (let seed = 1; seed <= 40; seed++) {
      const pts = fringeScan({ b: 17.3, t2Star: 2, shots: 500, seed })
      const fit = fitField(pts, { t2Star: 2, shots: 500, bMax: 30 })
      expect(fit.sigma).toBeGreaterThan(0.02)
      expect(fit.sigma).toBeLessThan(0.3)
      z.push((fit.b - 17.3) / fit.sigma)
    }
    const within2 = z.filter((v) => Math.abs(v) < 2).length
    expect(within2).toBeGreaterThanOrEqual(34)
    const rms = Math.sqrt(z.reduce((a, v) => a + v * v, 0) / z.length)
    expect(rms).toBeLessThan(1.6)
  })

  it('draws counts with the right mean', () => {
    const rng = seededRng(9)
    close(binomial(rng, 20000, 0.3) / 20000, 0.3, 0.015)
  })
})

describe('echo (code step 6)', () => {
  it('peaks at 0.928/τ and gives 4γbτ = 1.3450 rad at f = 1/τ', () => {
    close(echoPeak(10).fTimesTau, 0.928, 0.002)
    close(echoPhase(1.2, 0.1, 10), 1.345, 1e-3)
    close(Math.abs(echoPeak(10).phasePerUT) * 1.2, 1.3944, 2e-3)
  })

  it('cancels a steady field and is 30 T2* long', () => {
    close(echoPhase(10, 1e-9, 10), 0, 1e-6)
    expect(echoT2(2)).toBe(60)
    close(echoContrast(10, 60), 0.9954, 1e-4)
  })

  it('recovers the amplitude from the probability', () => {
    const C = echoContrast(10, 60)
    const p = (1 - C * Math.cos(echoPhase(1.2, 0.1, 10))) / 2
    close(recoverAmplitude(p, { fMHz: 0.1, tauUs: 10, C }), 1.2, 1e-9)
  })
})
