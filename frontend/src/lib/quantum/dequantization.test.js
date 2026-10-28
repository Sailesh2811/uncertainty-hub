import { describe, it, expect } from 'vitest'
import {
  mulberry32, rowProbabilities, entryProbabilities, frobenius2, tallyEntries, SMALL_MATRIX,
  tasteCounts, preferenceMatrix, projectionErrors, meanErrorCurve, symmetricEigen, bestRankTail, fkvBound,
  recommendationRun, topItems, costReadAll, costQuantumRec, costTang, tangCrossover, costQsvt,
  costBakshiTang, costPreviousClassical, endToEnd, LANDSCAPE,
} from './dequantization.js'

describe('seeded randomness', () => {
  it('repeats for a seed and differs across seeds', () => {
    const a = mulberry32(5); const b = mulberry32(5); const c = mulberry32(6)
    const xa = [a(), a(), a()]
    expect([b(), b(), b()]).toEqual(xa)
    expect(c()).not.toBe(xa[0])
  })
})

describe('length-squared sampling', () => {
  it('row and entry probabilities of the small matrix', () => {
    expect(frobenius2(SMALL_MATRIX)).toBe(64)
    expect(rowProbabilities(SMALL_MATRIX).map((p) => p * 64)).toEqual([25, 1, 9, 9, 20])
    expect(entryProbabilities(SMALL_MATRIX[0])).toEqual([9 / 25, 16 / 25, 0, 0])
    expect((25 / 64) * (16 / 25)).toBe(0.25)
  })

  it('a seeded tally of 1,000 draws: row 1 drawn 406 times, entry (1, 2) 267, zeros never', () => {
    const t = tallyEntries(SMALL_MATRIX, 1000, 1)
    expect(t[0][0] + t[0][1]).toBe(406)
    expect(t[0][1]).toBe(267)
    SMALL_MATRIX.forEach((row, i) => row.forEach((x, j) => { if (x === 0) expect(t[i][j]).toBe(0) }))
    expect(t.flat().reduce((s, x) => s + x, 0)).toBe(1000)
  })

  it('draws close to the predicted frequencies over many draws', () => {
    const t = tallyEntries(SMALL_MATRIX, 64000, 9)
    SMALL_MATRIX.forEach((row, i) => row.forEach((x, j) => {
      expect(Math.abs(t[i][j] - 1000 * x * x)).toBeLessThan(5 * Math.sqrt(1000 * x * x + 1) + 1)
    }))
  })
})

describe('preference matrices', () => {
  it('taste counts halve and sum to the users', () => {
    expect(tasteCounts(200, 5)).toEqual([104, 52, 26, 12, 6])
    expect(tasteCounts(24, 3).reduce((s, x) => s + x, 0)).toBe(24)
  })

  it('the noiseless matrix has rank r: projecting onto r rows of different tastes leaves nothing', () => {
    const { T, taste } = preferenceMatrix({ noise: 0 })
    const rows = [0, 1, 2, 3, 4].map((t) => taste.indexOf(t))
    const err = projectionErrors(T, rows)
    expect(err[4]).toBeLessThan(1e-12)
    expect(err[3]).toBeGreaterThan(0.1)
  })

  it('symmetric eigen solves a 3 by 3 example', () => {
    const { values } = symmetricEigen([[4, 1, 0], [1, 3, 1], [0, 1, 2]])
    expect(values.reduce((s, x) => s + x, 0)).toBeCloseTo(9, 10)
    expect(values[1]).toBeCloseTo(3, 10)
  })
})

describe('the numbers the chapter and lab quote', () => {
  const { A } = preferenceMatrix({})
  const { A: F } = preferenceMatrix({ fullRank: true })
  const ls = meanErrorCurve(A, { scheme: 'ls', K: 40, trials: 40, seed: 1 })
  const un = meanErrorCurve(A, { scheme: 'uniform', K: 40, trials: 40, seed: 1 })
  const fls = meanErrorCurve(F, { scheme: 'ls', K: 40, trials: 40, seed: 1 })
  const fun = meanErrorCurve(F, { scheme: 'uniform', K: 40, trials: 40, seed: 1 })

  it('part 04: rank 5, k = 10 and 30; full rank k = 30; best rank-5 errors; the FKV bound', () => {
    expect(ls[9].toFixed(3)).toBe('0.124')
    expect(un[9].toFixed(3)).toBe('0.313')
    expect(ls[29].toFixed(3)).toBe('0.027')
    expect(un[29].toFixed(3)).toBe('0.096')
    expect(fls[29].toFixed(3)).toBe('0.410')
    expect(fun[29].toFixed(3)).toBe('0.454')
    const tail = bestRankTail(A, 5)
    expect(tail.toFixed(3)).toBe('0.043')
    expect(fkvBound(tail, 5, 10).toFixed(3)).toBe('0.543')
    expect(bestRankTail(F, 5).toFixed(3)).toBe('0.727')
    expect(6 / 200).toBe(0.03)
    // The bound holds at every k on the low-rank matrix.
    ls.forEach((e, i) => expect(e).toBeLessThanOrEqual(fkvBound(tail, 5, i + 1)))
  })

  it('the toy recommender: 4.46 hits against 2.65; uniform 3.87 with 3 tastes; 30% and 70% observed', () => {
    const r = recommendationRun({ p: 0.5, k: 20, scheme: 'ls' })
    expect(r.meanHits.toFixed(2)).toBe('4.46')
    expect(r.meanNaive.toFixed(2)).toBe('2.65')
    expect(r.tastesSampled).toBe(5)
    const u = recommendationRun({ p: 0.5, k: 20, scheme: 'uniform' })
    expect(u.meanHits.toFixed(2)).toBe('3.87')
    expect(u.tastesSampled).toBe(3)
    expect(recommendationRun({ p: 0.3, k: 20 }).meanHits.toFixed(2)).toBe('2.27')
    expect(recommendationRun({ p: 0.7, k: 20 }).meanHits.toFixed(2)).toBe('4.96')
    expect(topItems([0, 3, 1, 3, 2], 2)).toEqual([1, 3])
  })

  it('parts 01 and 02: 10^12 entries, log2 = 39.86, stand-in 15,891, Tang 10^25.6, crossover 10^25.9', () => {
    const c = { m: 1e6, n: 1e6, k: 10, eps: 0.1 }
    expect(costReadAll(c)).toBe(12)
    expect(Math.log2(1e12).toFixed(2)).toBe('39.86')
    expect(Math.round(10 * Math.log2(1e12) ** 2)).toBe(15891)
    expect(costQuantumRec(c).toFixed(1)).toBe('4.2')
    expect(costTang(c).toFixed(1)).toBe('25.6')
    expect(tangCrossover(10, 0.1).toFixed(1)).toBe('25.9')
    expect(costTang({ ...c, k: 2 }).toFixed(1)).toBe('17.2')
    expect(tangCrossover(2, 0.1).toFixed(1)).toBe('17.4')
    expect(costTang({ ...c, k: 2, eps: 0.5 }).toFixed(1)).toBe('8.8')
  })

  it('part 05: 316, 10^15 and 10^31 at d = k = 10, ε = 0.1', () => {
    const p = { d: 10, k: 10, eps: 0.1 }
    expect(Math.round(10 ** costQsvt(p))).toBe(316)
    expect(costQsvt(p).toFixed(1)).toBe('2.5')
    expect(costBakshiTang(p)).toBeCloseTo(15, 10)
    expect(costPreviousClassical(p)).toBeCloseTo(31, 10)
    expect((costBakshiTang(p) - costQsvt(p)).toFixed(1)).toBe('12.5')
  })

  it('part 06: 6.6 × 10^8 classical, 1.3 × 10^5 per solve, 1.4 × 10^7 for one number, 1.3 × 10^15 for all', () => {
    const one = endToEnd({ N: 1e6, s: 10, kappa: 100, eps: 0.01 })
    expect((one.classical / 1e8).toFixed(1)).toBe('6.6')
    expect((one.run / 1e5).toFixed(1)).toBe('1.3')
    expect(one.reps).toBeCloseTo(100, 10)
    expect((one.quantum / 1e7).toFixed(1)).toBe('1.4')
    expect(Math.round(one.classical / one.quantum)).toBe(47)
    const all = endToEnd({ N: 1e6, s: 10, kappa: 100, eps: 0.01, readout: 'all' })
    expect((all.quantum / 1e15).toFixed(1)).toBe('1.3')
    expect(Math.round(all.quantum / all.classical / 1e6)).toBe(2)
  })

  it('the landscape lists three dequantized problems and three that are not', () => {
    expect(LANDSCAPE.filter((x) => x.status === 'dequantized')).toHaveLength(3)
    expect(LANDSCAPE.filter((x) => x.status === 'not')).toHaveLength(3)
  })
})
