import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import {
  standardError, shotsForError, expectationError, parityExpectation, expectationWithError,
  confusion, tensorConfusion, invert, invert2, mitigate, mitigateP0, projectToSimplex,
  mitigateCounts, propagatedErrors, tvd, expectedShotTvd, countBand, kron, matVec, labelOf, bitOf,
  CIRCUITS, idealVector, predictDistribution, predictRun, simulateRun, deviceSetup, deviceSummary,
  countsToVector, distToVector,
} from './readoutMitigation.js'
import { SNAPSHOT_DEVICES, snapshotDevice, SNAPSHOT_FETCHED_AT } from './deviceSnapshot.js'
import { bestChain, noiseFromDevice } from './calibration.js'
import { sampleShots } from './simulator.js'
import { seededRng } from './densityMatrix.js'

const snapshot = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'devices', 'snapshot.json',
), 'utf8'))

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('shots and error bars', () => {
  it('the binomial standard error and the four-times rule', () => {
    expect(standardError(0.5, 1000)).toBeCloseTo(0.0158, 4)
    close(standardError(0.5, 4000), standardError(0.5, 1000) / 2)
    expect(shotsForError(0.5, 0.01)).toBe(2500)
    expect(shotsForError(0.1, 0.01)).toBe(900)
  })

  it('⟨Z⟩ and ⟨ZZ⟩ from counts, with errors', () => {
    const z = expectationWithError({ 0: 880, 1: 120 })
    close(z.value, 0.76)
    expect(z.error).toBeCloseTo(0.0206, 4)
    const zz = expectationWithError({ '00': 470, '11': 455, '01': 40, '10': 35 }, [0, 1])
    close(zz.value, 0.85)
    expect(zz.error).toBeCloseTo(0.0167, 4)
    close(expectationError(1, 100), 0)
    close(parityExpectation({ '01': 10 }, [1]), 1)
    close(parityExpectation({ '01': 10 }, [0]), -1)
  })

  it('labels are little-endian', () => {
    expect(labelOf(1, 2)).toBe('01')
    expect(bitOf('01', 0)).toBe(1)
    expect(countsToVector({ '01': 3, '10': 1 }, 2)).toEqual([0, 0.75, 0.25, 0])
  })
})

describe('confusion matrices and mitigation', () => {
  it('builds M column-stochastic and inverts it in closed form', () => {
    const M = confusion(0.02, 0.05)
    expect(M).toEqual([[0.98, 0.05], [0.02, 0.95]])
    const inv = invert2(0.02, 0.05)
    const gen = invert(M)
    for (let i = 0; i < 2; i += 1) for (let j = 0; j < 2; j += 1) close(inv[i][j], gen[i][j])
    expect(matVec(M, [0.5, 0.5])).toEqual([0.515, 0.485])
    close(mitigate([0.515, 0.485], M)[0], 0.5)
  })

  it('worked example: 600 of 1,000 read 0 becomes 0.5914, and the error bar grows by 1/0.93', () => {
    close(mitigateP0(0.6, 0.02, 0.05), 0.55 / 0.93)
    expect(mitigateP0(0.6, 0.02, 0.05)).toBeCloseTo(0.5914, 4)
    const m = mitigateCounts({ 0: 600, 1: 400 }, confusion(0.02, 0.05))
    expect(m.rawError[0]).toBeCloseTo(0.0155, 4)
    expect(m.mitigatedError[0]).toBeCloseTo(0.0167, 4)
    close(m.mitigatedError[0], m.rawError[0] / 0.93)
  })

  it('worked example: 985 of 1,000 gives a negative entry, and the projection clips it', () => {
    const m = mitigateCounts({ 0: 985, 1: 15 }, confusion(0.02, 0.05))
    expect(m.mitigated[0]).toBeCloseTo(1.0054, 4)
    expect(m.mitigated[1]).toBeCloseTo(-0.0054, 4)
    expect(m.clipped).toEqual([1, 0])
  })

  it('projection onto the simplex is the nearest probability vector', () => {
    const v = [0.6, 0.5, -0.1, 0]
    const p = projectToSimplex(v)
    close(p.reduce((s, x) => s + x, 0), 1)
    expect(p.every((x) => x >= 0)).toBe(true)
    expect(projectToSimplex([0.2, 0.3, 0.5])).toEqual([0.2, 0.3, 0.5])
    close(p[0], 0.55)
    close(p[1], 0.45)
  })

  it('the tensor product orders qubit 0 as the least significant index', () => {
    const M = tensorConfusion([{ p10: 0.1, p01: 0 }, { p10: 0, p01: 0 }])
    // Prepared |00⟩ (index 0) reads 01 (qubit 0 flipped, index 1) with 0.1.
    close(M[1][0], 0.1)
    close(M[2][0], 0)
    expect(kron([[1]], [[2]])).toEqual([[2]])
    // Two snapshot qubits: P(read 00 | 00) = (1 − r130)(1 − r131).
    const dev = snapshotDevice('ibm_torino')
    const { M: M2 } = deviceSetup(dev, 2)
    close(M2[0][0], (1 - 0.0069) * (1 - 0.0114))
    expect(M2[0][0]).toBeCloseTo(0.9818, 4)
  })

  it('mitigated error bars are never smaller than the raw ones for a single qubit', () => {
    const p = [0.7, 0.3]
    const raw = propagatedErrors(p, 1000)
    const mit = propagatedErrors(p, 1000, invert(confusion(0.03, 0.03)))
    expect(mit[0]).toBeGreaterThan(raw[0])
  })
})

describe('judging a run', () => {
  it('TVD, the shot-noise floor and the two-sigma band', () => {
    close(tvd([0.5, 0, 0, 0.5], [0.48, 0.014, 0.006, 0.5]), 0.02)
    expect(expectedShotTvd([0.5, 0, 0, 0.5], 1024)).toBeCloseTo(0.0125, 4)
    const band = countBand(0.4905, 1024)
    expect(Math.round(band.low)).toBe(470)
    expect(Math.round(band.high)).toBe(534)
  })
})

describe('the snapshot and the prediction', () => {
  it('deviceSnapshot.js is the full snapshot, trimmed, with bestChain recomputed', () => {
    expect(SNAPSHOT_FETCHED_AT).toBe(snapshot.fetched_at)
    expect(SNAPSHOT_DEVICES.map((d) => d.name)).toEqual(snapshot.devices.map((d) => d.name))
    for (const full of snapshot.devices) {
      const mini = snapshotDevice(full.name)
      expect(mini.calibration_at).toBe(full.calibration_at)
      const s = deviceSummary(full)
      for (const k of Object.keys(s)) expect(mini.summary[k]).toBeCloseTo(s[k], 6)
      for (const n of [1, 2, 3]) {
        const chain = bestChain(full, n)
        expect(mini.chains[n]).toEqual(chain)
        for (const p of chain) expect(mini.qubit_props[p]).toEqual(full.qubit_props[p])
        // The trimmed device yields the same noise as the full one.
        expect(deviceSetup(mini, n).noise).toEqual(noiseFromDevice(full, n, chain))
      }
    }
  })

  it('names the chains the chapter quotes', () => {
    expect(snapshotDevice('ibm_torino').chains[2]).toEqual([130, 131])
    expect(snapshotDevice('ibm_fez').chains[3]).toEqual([95, 96, 97])
    expect(snapshotDevice('ibm_fez').qubit_props[96].readout_error).toBe(0.0271)
    expect(snapshotDevice('ibm_torino').summary.readout).toBe(0.0139)
    expect(snapshotDevice('ibm_torino').summary.worstReadout).toBe(0.1744)
  })

  it('the exact prediction is what the trajectory sampler converges to', () => {
    const dev = snapshotDevice('ibm_torino')
    const { noise } = deviceSetup(dev, 3)
    const pred = predictDistribution(CIRCUITS.ghz3, noise)
    close(pred.reduce((s, x) => s + x, 0), 1)
    const runs = sampleShots(CIRCUITS.ghz3, 8192, { rng: seededRng(3), noise })
    expect(tvd(distToVector(runs.exact, 3), pred)).toBeLessThan(0.01)
    const noiseless = predictDistribution(CIRCUITS.bell, null)
    expect(noiseless).toEqual(idealVector(CIRCUITS.bell))
  })

  it('part 06: the Bell pair on ibm_torino', () => {
    const r = predictRun(CIRCUITS.bell, snapshotDevice('ibm_torino'))
    expect(r.layout).toEqual([130, 131])
    r.ideal.forEach((x, i) => close(x, [0.5, 0, 0, 0.5][i]))
    expect(r.predicted[0]).toBeCloseTo(0.4905, 4)
    expect(r.predicted[1]).toBeCloseTo(0.0095, 4)
    expect(r.beforeReadout[0]).toBeCloseTo(0.4996, 4)
    expect(r.mitigated[0]).toBeCloseTo(0.4996, 4)
    expect(tvd(r.predicted, r.ideal)).toBeCloseTo(0.0189, 4)
    expect(tvd(r.mitigated, r.ideal)).toBeCloseTo(0.0008, 4)
  })

  it('a seeded run is reproducible and mitigation lowers its TVD', () => {
    const a = simulateRun(CIRCUITS.bell, snapshotDevice('ibm_fez'), 1024, seededRng(1))
    const b = simulateRun(CIRCUITS.bell, snapshotDevice('ibm_fez'), 1024, seededRng(1))
    expect(a.counts).toEqual(b.counts)
    expect(a.tvdRaw).toBeCloseTo(0.0283, 4)
    expect(a.tvdMitigated).toBeCloseTo(0.0046, 4)
  })
})
