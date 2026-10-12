import { describe, it, expect, vi } from 'vitest'
import {
  CODES, codeFor, cssHolds, syndromeOf, bp, osd, decodeSector, judge, batch, shot,
  createComparison, stepComparison, overhead, budgetSplit, mulberry32,
} from './qldpc.js'
import { createSweep, stepSweep, sweepPoints, crossingsOf, lightestOf, sweepCSV } from './qldpcBench.js'

vi.setConfig({ testTimeout: 60000 })

const onlyOne = (n, q) => { const e = new Uint8Array(n); e[q] = 1; return e }
const se = (k, n) => Math.sqrt((k / n) * (1 - k / n) / n)

describe('construction', () => {
  it('reproduces k for every code (Bravyi et al. Table 3; toric k = 2) and the CSS condition', () => {
    const want = { toric5: [50, 2, 4], toric7: [98, 2, 4], toric9: [162, 2, 4], bb72: [72, 12, 6], bb108: [108, 8, 6], bb144: [144, 12, 6] }
    for (const [key, [n, k, w]] of Object.entries(want)) {
      const c = codeFor(key)
      expect([c.n, c.k, c.checkWeight]).toEqual([n, k, w])
      expect(cssHolds(c)).toBe(true)
    }
  })

  it('uses the paper\'s shift convention: x^a y^b sends row (i, j) to column (i + a, j + b)', () => {
    // [[72,12,6]], row 0: A = x^3 + y + y^2 -> columns 18, 1, 2; B = y^3 + x + x^2 -> 3, 6, 12, shifted by lm = 36.
    // Matches numpy: np.hstack([A, B]) with x = kron(roll(eye(6), 1, axis=1), eye(6)) (scratch ref.py, all six codes equal).
    expect(codeFor('bb72').Hx[0]).toEqual([1, 2, 18, 39, 42, 48])
  })
})

describe('decoders', () => {
  it('every decoder corrects every single-qubit error on codes with d >= 3', () => {
    for (const key of ['toric5', 'bb72']) {
      const c = codeFor(key)
      for (let q = 0; q < c.n; q++) {
        const e = onlyOne(c.n, q)
        for (const dec of ['bp', 'osd0', 'osdcs']) {
          const r = decodeSector(c.z, syndromeOf(c.z, e), 0.05, dec)
          expect(judge(c.z, e, r.ehat).fail).toBe(false)
        }
      }
    }
  })

  it('OSD always reproduces the syndrome, and the combination sweep never raises the weight', () => {
    const c = codeFor('bb144')
    const rng = mulberry32(4)
    let osdCalls = 0
    for (let t = 0; t < 150; t++) {
      const e = new Uint8Array(c.n).map(() => (rng() < 0.07 ? 1 : 0))
      const s = syndromeOf(c.z, e)
      const r = bp(c.z, s, 0.07)
      if (r.converged) continue
      osdCalls++
      const o0 = osd(c.z, s, r.post, 0)
      const cs = osd(c.z, s, r.post, 20)
      expect([...syndromeOf(c.z, o0.ehat)]).toEqual([...s])
      expect([...syndromeOf(c.z, cs.ehat)]).toEqual([...s])
      expect(cs.weight).toBeLessThanOrEqual(o0.weight0)
      expect(o0.ehat.reduce((a, v) => a + v, 0)).toBe(o0.weight0)
    }
    expect(osdCalls).toBeGreaterThan(20)
  })

  it('a stabiliser is harmless and a string around the torus is a logical of weight L', () => {
    const c = codeFor('toric5')
    const stab = new Uint8Array(c.n)
    for (const q of c.Hz[3]) stab[q] = 1
    expect(judge(c.z, stab, new Uint8Array(c.n))).toEqual({ fail: false, logical: false, weight: 0 })
    // Z on left-block qubits (i, 0), i = 0..4: each X check sees two or none.
    const str = new Uint8Array(c.n)
    for (let i = 0; i < 5; i++) str[i * 5] = 1
    expect(judge(c.z, str, new Uint8Array(c.n))).toEqual({ fail: true, logical: true, weight: 5 })
  })

  it('no noise, no failures', () => {
    const r = batch(codeFor('bb72'), 0, 'depolarizing', 'osdcs', 50, mulberry32(1))
    expect(r.fails).toBe(0)
    expect(r.converged).toBe(50)
  })
})

// The same rates from the reference decoder: ldpc 2.4.1 BpOsdDecoder with
// bp_method 'minimum_sum', ms_scaling_factor 0 (alpha = 1 - 2^-iter),
// max_iter = n, osd_method 'osd0' or 'osd_cs' (osd_order 20), one error type
// decoded with Hx (scratch rs21/ref.py, numpy seed 1):
//   toric L=5,  p = 8%: 0.1310 +- 0.0024 (20,000 shots)
//   toric L=7,  p = 8%: 0.1136 +- 0.0018 (30,000 shots; this module 0.1136 +- 0.0018)
//   [[72,12,6]], p = 5%: 0.1633 +- 0.0026 (20,000)
//   [[144,12,12]], p = 5%, OSD-CS: 0.0403 +- 0.0022 (8,000)
describe('independent reference (ldpc)', () => {
  const agree = (key, p, dec, shots, ref, refErr) => {
    const r = batch(codeFor(key), p, 'bitflip', dec, shots, mulberry32(11), { lambda: 20 })
    expect(Math.abs(r.fails / shots - ref)).toBeLessThan(4 * Math.hypot(se(r.fails, shots), refErr))
  }
  it('toric L = 5, BP+OSD-0', () => agree('toric5', 0.08, 'osd0', 8000, 0.131, 0.0024))
  it('[[72,12,6]], BP+OSD-0', () => agree('bb72', 0.05, 'osd0', 8000, 0.1633, 0.0026))
  it('[[144,12,12]], BP+OSD-CS', () => agree('bb144', 0.05, 'osdcs', 4000, 0.0403, 0.0022))
})

// The studio's comparison rows.
describe('reproduction', () => {
  it('BP+OSD-0 on toric codes has a threshold between 8% and 11% (Roffe et al.: 9.2%)', () => {
    const at = (L, p) => batch(codeFor(`toric${L}`), p, 'bitflip', 'osd0', 2500, mulberry32(L * 100 + p * 1000)).fails / 2500
    expect(at(9, 0.08)).toBeLessThan(at(5, 0.08))
    expect(at(9, 0.11)).toBeGreaterThan(at(5, 0.11))
  })

  it('BP alone has none: a bigger toric code fails more (Roffe et al., Fig. 3)', () => {
    const at = (L) => batch(codeFor(`toric${L}`), 0.06, 'bitflip', 'bp', 600, mulberry32(3)).fails / 600
    expect(at(7)).toBeGreaterThan(at(5) + 0.1)
  })

  it('the lightest logical residual seen matches the distance in Table 3', () => {
    const light = (key, p) => batch(codeFor(key), p, 'bitflip', 'osd0', 1500, mulberry32(1)).lightest
    expect(light('bb72', 0.06)).toBe(6)
    expect(light('bb108', 0.08)).toBe(10)
  })

  it('like for like, the gross code saves 12x at matched distance, not 24x', () => {
    const o = overhead(codeFor('bb144'))
    expect(o.bb).toBe(288)
    expect(o.surface).toBe(12 * 287)
    expect(o.saving).toBeCloseTo(3444 / 288, 10)
    expect(o.dataOnly).toBeCloseTo(287 / 12, 10)
    expect(budgetSplit(1000, codeFor('bb144'))).toMatchObject({ blocks: 3, bbLogical: 36, patches: 3, surfaceLogical: 3 })
  })
})

describe('paired decoder comparison', () => {
  it('BP alone never beats BP+OSD on the same errors, and chunking does not change the result', () => {
    const cfg = { key: 'bb72', p: 0.05, model: 'depolarizing', lambda: 8, seed: 3, shots: 300 }
    let t = 0
    const whole = stepComparison(createComparison(cfg), 1e9)
    const parts = createComparison(cfg)
    while (!parts.finished) stepComparison(parts, 5, () => (t += 2))
    expect(parts.fails).toEqual(whole.fails)
    expect(whole.fails.bp).toBeGreaterThanOrEqual(whole.fails.osd0)
    expect(whole.fails.bp).toBeGreaterThanOrEqual(whole.fails.osdcs)
    expect(whole.done).toBe(300)
  })
})

describe('sweep runner', () => {
  it('is chunk independent and records the lightest logical', () => {
    const settings = { family: 'bb', decoder: 'osd0', model: 'bitflip', range: 'wide', precision: 'quick', lambda: 20, seed: 2 }
    const a = createSweep(settings)
    a.jobs = a.jobs.filter((j) => j.key === 'bb72' && j.p >= 0.06)
    stepSweep(a, 1e9)
    const b = createSweep(settings)
    b.jobs = b.jobs.filter((j) => j.key === 'bb72' && j.p >= 0.06)
    let t = 0
    while (!b.done) stepSweep(b, 3, () => (t += 1))
    const strip = (pts) => pts.map(({ ms, ...rest }) => rest) // eslint-disable-line no-unused-vars
    expect(strip(sweepPoints(b))).toEqual(strip(sweepPoints(a)))
    expect(lightestOf(sweepPoints(a), ['bb72'])[0]).toEqual({ key: 'bb72', seen: 6, d: 6 })
    const csv = sweepCSV(a.config, sweepPoints(a)).split('\n')
    expect(csv[0].split(',')).toHaveLength(18)
    expect(csv[1].startsWith('bb,bitflip,osd0,,2,bb72,72,12,6,0.06,')).toBe(true)
  })

  it('finds a crossing between two planted series', () => {
    const pts = [0.08, 0.1].flatMap((p) => [
      { key: 'toric5', p, fails: p < 0.09 ? 200 : 300, shots: 1000 },
      { key: 'toric9', p, fails: p < 0.09 ? 100 : 400, shots: 1000 },
    ])
    const [c] = crossingsOf(pts, ['toric5', 'toric9'])
    expect(c.p).toBeCloseTo(0.09, 10)
  })
})

it('every code in the roster builds', () => {
  for (const key of Object.keys(CODES)) expect(shot(codeFor(key), 0.01, 'bitflip', 'osd0', mulberry32(1)).fail).toBeDefined()
})
