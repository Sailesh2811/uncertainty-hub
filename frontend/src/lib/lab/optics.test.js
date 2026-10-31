import { describe, it, expect } from 'vitest'
import {
  H, V, linear, apply, intensity, polariser, halfWave, quarterWave, through, transmitted, stokes,
  describePolarisation, beamSplitter, variableSplit, rayleighRange, beamRadius, divergence, spacing,
  gratingAngle, maxOrder, wavelengthFromAngle, resolvingPower, linesToResolve, coherenceLength,
  visibilityAt, SOURCES, sourceLc, michelson, fringesFor, wavelengthFromFringes, travelFromFringes,
  mzVisibility, machZehnder, visibilityOf, balanceVisibility, photonCounts, sweep, range, fitCosine,
  fitCoherence, toCsv, deg, malus, matmul,
} from './optics.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('Jones calculus', () => {
  it('polarisers obey Malus and are projectors', () => {
    for (const a of [0, 17, 30, 45, 60, 90, 133]) {
      close(intensity(apply(polariser(deg(a)), H)), malus(deg(a)))
      const P = polariser(deg(a))
      const PP = matmul(P, P)
      for (let i = 0; i < 2; i += 1) for (let j = 0; j < 2; j += 1) close(PP[i][j][0], P[i][j][0])
    }
  })

  it('wave plates conserve power and a half wave plate turns linear light by 2θ', () => {
    for (const a of [0, 10, 22.5, 30, 45, 70]) {
      for (const v of [H, V, linear(deg(25))]) {
        close(intensity(apply(halfWave(deg(a)), v)), 1)
        close(intensity(apply(quarterWave(deg(a)), v)), 1)
      }
      const out = describePolarisation(apply(halfWave(deg(a)), H))
      expect(out.kind).toBe('linear')
      close(out.angle, (2 * a) % 180, 6)
    }
  })

  it('a quarter wave plate at ±45° makes circular light, with s3 = ±1', () => {
    expect(describePolarisation(through(H, [{ type: 'qwp', angle: 45 }]))).toEqual({ kind: 'circular', angle: null, s3: expect.any(Number) })
    close(stokes(through(H, [{ type: 'qwp', angle: 45 }])).s3, 1)
    close(stokes(through(H, [{ type: 'qwp', angle: -45 }])).s3, -1)
    // Circular light passes half through a polariser at any angle.
    for (const a of [0, 30, 60, 90, 137]) close(transmitted('H', [{ type: 'qwp', angle: 45 }, { type: 'polariser', angle: a }]), 0.5)
    // Two quarter wave plates make a half wave plate: H comes out V.
    close(transmitted('H', [{ type: 'qwp', angle: 45 }, { type: 'qwp', angle: 45 }, { type: 'polariser', angle: 90 }]), 1)
    // At 30° the light is elliptical, with s3 = sin 60°.
    const e = describePolarisation(through(H, [{ type: 'qwp', angle: 30 }]))
    expect(e.kind).toBe('elliptical')
    close(e.s3, Math.sin(deg(60)))
  })

  it('unpolarised light: two crossed polarisers pass nothing, a third at 45° passes one eighth', () => {
    close(transmitted('unpolarised', [{ type: 'polariser', angle: 0 }]), 0.5)
    close(transmitted('unpolarised', [{ type: 'polariser', angle: 0 }, { type: 'polariser', angle: 90 }]), 0)
    close(transmitted('unpolarised', [{ type: 'polariser', angle: 0 }, { type: 'polariser', angle: 45 }, { type: 'polariser', angle: 90 }]), 0.125)
    close(transmitted('unpolarised', [{ type: 'polariser', angle: 0 }, { type: 'polariser', angle: 30 }, { type: 'polariser', angle: 90 }]), 0.09375)
    close(transmitted('V', []), 1)
  })
})

describe('beam splitters', () => {
  it('a lossless splitter conserves power and a 50:50 one splits one input evenly', () => {
    for (const R of [0.1, 0.5, 0.7]) {
      const [a, b] = beamSplitter([1, 0], [0, 0], R)
      close(a[0] ** 2 + a[1] ** 2, 1 - R)
      close(b[0] ** 2 + b[1] ** 2, R)
      const [c1, c2] = beamSplitter([0.6, 0], [0, 0.8], R)
      close(c1[0] ** 2 + c1[1] ** 2 + c2[0] ** 2 + c2[1] ** 2, 1)
    }
  })

  it('a half wave plate before a polarising splitter is a variable splitter, cos² 2θ', () => {
    close(variableSplit(0), 1)
    close(variableSplit(22.5), 0.5)
    close(variableSplit(30), 0.25)
    close(variableSplit(45), 0)
    close(variableSplit(10), 0.883022221559489)
  })
})

describe('beams and gratings', () => {
  it('a 0.5 mm waist at 632.8 nm has a 1.24 m Rayleigh range', () => {
    close(rayleighRange(0.5e-3, 632.8e-9), 1.2411475, 6)
    close(beamRadius(0, 0.5e-3, 632.8e-9), 0.5e-3)
    close(beamRadius(rayleighRange(0.5e-3, 632.8e-9), 0.5e-3, 632.8e-9), 0.5e-3 * Math.SQRT2)
    expect(beamRadius(5, 0.5e-3, 632.8e-9) * 1e3).toBeCloseTo(2.075, 3)
    expect(divergence(0.5e-3, 632.8e-9) * 1e3).toBeCloseTo(0.403, 3)
  })

  it('a 600 line per mm grating sends 632.8 nm to 22.3° and 49.4°, with no third order', () => {
    const d = spacing(600)
    close(d, 1.6666666666e-6, 12)
    expect(gratingAngle(1, 632.8e-9, d)).toBeCloseTo(22.31, 2)
    expect(gratingAngle(2, 632.8e-9, d)).toBeCloseTo(49.41, 2)
    expect(gratingAngle(3, 632.8e-9, d)).toBeNull()
    expect(maxOrder(632.8e-9, d)).toBe(2)
    close(wavelengthFromAngle(gratingAngle(1, 532e-9, d), 1, d), 532e-9, 15)
    expect(resolvingPower(1, 3000)).toBe(3000)
    expect(linesToResolve(589e-9, 0.6e-9, 1)).toBe(982)
    expect(linesToResolve(589e-9, 0.6e-9, 2)).toBe(491)
  })
})

describe('interferometers', () => {
  it('coherence lengths of the three sources: 0.20 m, 1.01 mm and 19.8 µm', () => {
    close(coherenceLength(SOURCES.hene.lambda, SOURCES.hene.dLambda), 0.20021792, 8)
    expect(sourceLc('diode') * 1e3).toBeCloseTo(1.014, 3)
    expect(sourceLc('led') * 1e6).toBeCloseTo(19.845, 3)
    close(visibilityAt(sourceLc('led'), sourceLc('led')), Math.exp(-1))
  })

  it('the Michelson: two arms in step give full brightness, half a wavelength gives dark', () => {
    close(michelson(0, 632.8e-9), 1)
    close(michelson(632.8e-9 / 2, 632.8e-9), 0)
    close(michelson(632.8e-9 / 4, 632.8e-9), 0.5)
    // With a short coherence length the fringes fade around the half level.
    const Lc = sourceLc('led')
    close(michelson(5 * 630e-9, 630e-9, Lc), 0.5 * (1 + visibilityAt(5 * 630e-9, Lc)))
  })

  it('counting fringes: 25 µm of travel passes 79 fringes of 632.8 nm, giving 632.9 nm', () => {
    expect(fringesFor(25e-6, 632.8e-9)).toBe(79)
    expect(wavelengthFromFringes(25e-6, 79) * 1e9).toBeCloseTo(632.9, 1)
    close(travelFromFringes(100, 632.8e-9), 31.64e-6, 12)
    close(wavelengthFromFringes(31.6e-6, 100), 632e-9, 15)
  })

  it('the Mach-Zehnder outputs add to 1, and visibility falls with polarisation and imbalance', () => {
    for (const phi of [0, 45, 90, 180, 270]) {
      for (const Vv of [1, 0.5, 0]) {
        const { a, b } = machZehnder(phi, Vv)
        close(a + b, 1)
      }
    }
    close(machZehnder(60, 1).a, 0.75)
    close(mzVisibility(0, 1, 60), 0.5)
    close(mzVisibility(0, 1, 90), 0, 12)
    expect(mzVisibility(10e-6, sourceLc('led'), 0)).toBeCloseTo(0.604, 3)
    expect(mzVisibility(10e-6, sourceLc('led'), 30)).toBeCloseTo(0.523, 3)
    close(visibilityOf(0.75, 0.25), 0.5)
    close(balanceVisibility(0.9, 0.1), 0.6)
    close(balanceVisibility(0.8, 0.2), 0.8)
  })

  it('single photons follow the same probabilities, one click at a time', () => {
    const r = photonCounts(1000, 60, 1, 1)
    expect(r).toEqual({ a: 764, b: 236, pA: expect.any(Number) })
    close(r.pA, 0.75)
    expect(photonCounts(1000, 90, 1, 1)).toEqual({ a: 505, b: 495, pA: expect.any(Number) })
    expect(photonCounts(1000, 0, 1, 7).a).toBe(1000)
  })
})

describe('readings and fits', () => {
  it('a seeded sweep is repeatable and close to the truth', () => {
    const xs = range(0, 180, 15)
    expect(xs).toHaveLength(13)
    const f = (x) => 0.5 * malus(deg(x))
    const a = sweep(xs, f, 1)
    const b = sweep(xs, f, 1)
    expect(a).toEqual(b)
    for (const r of a) expect(Math.abs(r.reading - r.truth)).toBeLessThan(0.01)
    expect(a.map((r) => r.reading.toFixed(3))).toEqual(['0.507', '0.466', '0.377', '0.248', '0.127', '0.029', '0.001', '0.034', '0.125', '0.248', '0.374', '0.473', '0.507'])
  })

  it('the cosine fit recovers Malus and fringe parameters from noisy readings', () => {
    const xs = range(0, 180, 15)
    const fit = fitCosine(xs, sweep(xs, (x) => 0.5 * malus(deg(x)), 1).map((r) => r.reading), 2)
    expect(fit.max).toBeCloseTo(0.504, 3)
    expect(fit.min).toBeCloseTo(-0.002, 3)
    expect(Math.abs(fit.peak)).toBeLessThan(0.1)
    const xs2 = range(0, 360, 30)
    const mz = fitCosine(xs2, sweep(xs2, (x) => machZehnder(x, 0.5).a, 1).map((r) => r.reading), 1)
    expect(mz.visibility).toBeCloseTo(0.506, 3)
    // Exact data fit exactly.
    const exact = fitCosine(xs2, xs2.map((x) => machZehnder(x, 0.3).a), 1)
    close(exact.visibility, 0.3)
    close(exact.peak, 0, 6)
  })

  it('the coherence fit recovers Lc from exact visibilities', () => {
    const Lc = sourceLc('led')
    const ds = [5e-6, 10e-6, 20e-6, 40e-6]
    close(fitCoherence(ds, ds.map((d) => visibilityAt(d, Lc))) * 1e6, Lc * 1e6, 6)
  })

  it('writes CSV with a header line', () => {
    expect(toCsv(['angle', 'mW'], [[0, 0.5], [15, 0.466]])).toBe('angle,mW\n0,0.5\n15,0.466')
  })
})
