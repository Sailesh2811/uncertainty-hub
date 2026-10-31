import { describe, it, expect } from 'vitest'
import {
  BRAVAIS_2D, BRAVAIS_3D, lattice2D, lattice2DReport, latticePoints, wignerSeitz2D, polygonArea, cellArea, cellVolume,
  reciprocal2D, reciprocal3D, brillouinZone2D, zone1D, CUBIC, BASES, atomsPerCell, packingFromBasis, cubicPrimitive,
  density, dSpacing, dSpacing2D, braggTheta, structureFactor, allowed, multiplicity, powderPattern, visibleLines,
  aFromPeak, MATERIALS, CU_KALPHA, MO_KALPHA, ewald2D, laueAngle10, chain1D, neighbourSpread, expectedSpread, length,
} from './crystal.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0)

describe('Bravais lattices', () => {
  it('lists 5 in 2D and 14 in 3D, in 7 crystal systems', () => {
    expect(BRAVAIS_2D).toHaveLength(5)
    expect(BRAVAIS_3D).toHaveLength(14)
    expect(new Set(BRAVAIS_3D.map((b) => b.system)).size).toBe(7)
    expect(BRAVAIS_3D.filter((b) => b.system === 'Cubic').map((b) => b.centring)).toEqual(['P', 'I', 'F'])
  })

  it('a centred square lattice is a square lattice of side a/√2, so it is not a sixth 2D lattice', () => {
    // Points of a square of side a plus the centres: primitive vectors (a/2, a/2) and (a/2, −a/2).
    const p1 = [0.5, 0.5]
    const p2 = [0.5, -0.5]
    close(length(p1), 1 / Math.SQRT2)
    close(length(p2), 1 / Math.SQRT2)
    close(dot(p1, p2), 0)
    close(cellArea(p1, p2), 0.5)
  })

  it('generates lattice points inside a disc', () => {
    const { a1, a2 } = lattice2D('square')
    expect(latticePoints(a1, a2, 1).length).toBe(5)
    expect(latticePoints(a1, a2, Math.SQRT2).length).toBe(9)
  })
})

describe('Wigner-Seitz cells and Brillouin zones', () => {
  it('each cell has the area of the primitive cell, and the zone has (2π)² over it', () => {
    for (const t of ['square', 'rectangular', 'centred', 'hexagonal', 'oblique']) {
      for (const opts of [{ ratio: 1.5, gamma: 70 }, { ratio: 1.3, gamma: 80 }, { ratio: 2, gamma: 65 }]) {
        const r = lattice2DReport(t, opts)
        close(r.wsArea, r.area, 6)
        close(r.bzArea * r.area, (2 * Math.PI) ** 2, 6)
      }
    }
  })

  it('square and rectangular cells are 4-sided; hexagonal, centred and oblique are 6-sided', () => {
    const sides = (t) => lattice2DReport(t, { ratio: 1.5, gamma: 70 }).wsSides
    expect(['square', 'rectangular', 'centred', 'hexagonal', 'oblique'].map(sides)).toEqual([4, 4, 6, 6, 6])
  })

  it('pins the square and hexagonal numbers the chapter and lab quote', () => {
    const sq = lattice2DReport('square')
    close(sq.area, 1)
    close(sq.bzArea, 4 * Math.PI ** 2, 6)
    expect(sq.bzArea.toFixed(2)).toBe('39.48')
    expect(sq.bzSides).toBe(4)
    const hx = lattice2DReport('hexagonal')
    expect(hx.area.toFixed(3)).toBe('0.866')
    expect(hx.bzArea.toFixed(2)).toBe('45.59')
    expect(hx.bzSides).toBe(6)
    // The hexagonal Wigner-Seitz cell is a regular hexagon: every vertex 1/√3 from the centre.
    for (const v of hx.ws) close(length(v), 1 / Math.sqrt(3), 6)
    // The square zone runs from −π/a to π/a on each axis.
    for (const v of sq.bz) close(Math.abs(v[0]), Math.PI, 6)
  })

  it('the Brillouin zone is the Wigner-Seitz cell of the reciprocal lattice', () => {
    const { a1, a2 } = lattice2D('oblique', { ratio: 1.4, gamma: 75 })
    const { b1, b2 } = reciprocal2D(a1, a2)
    close(polygonArea(brillouinZone2D(a1, a2)), polygonArea(wignerSeitz2D(b1, b2)))
  })

  it('a 1D chain of spacing a has its zone from −π/a to π/a', () => {
    const [lo, hi] = zone1D(2)
    close(lo, -Math.PI / 2)
    close(hi, Math.PI / 2)
  })
})

describe('reciprocal lattices', () => {
  it('a_i · b_j = 2π δ_ij in 2D and 3D', () => {
    const { a1, a2 } = lattice2D('oblique', { ratio: 1.7, gamma: 63 })
    const { b1, b2 } = reciprocal2D(a1, a2)
    close(dot(a1, b1), 2 * Math.PI)
    close(dot(a2, b2), 2 * Math.PI)
    close(dot(a1, b2), 0)
    close(dot(a2, b1), 0)
    const A = cubicPrimitive('fcc', 2)
    const B = reciprocal3D(...A)
    const bs = [B.b1, B.b2, B.b3]
    for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) close(dot(A[i], bs[j]), i === j ? 2 * Math.PI : 0)
  })

  it('the reciprocal of FCC is BCC, and of BCC is FCC, with constant 4π/a', () => {
    const a = 1
    const fccRecip = reciprocal3D(...cubicPrimitive('fcc', a))
    // BCC primitive vectors of a lattice with constant 4π/a: (2π/a)(−1, 1, 1) and so on.
    const bcc = cubicPrimitive('bcc', (4 * Math.PI) / a)
    for (let i = 0; i < 3; i += 1) {
      const got = [fccRecip.b1, fccRecip.b2, fccRecip.b3][i]
      for (let c = 0; c < 3; c += 1) close(got[c], bcc[i][c])
    }
    const bccRecip = reciprocal3D(...cubicPrimitive('bcc', a))
    const fcc = cubicPrimitive('fcc', (4 * Math.PI) / a)
    for (let i = 0; i < 3; i += 1) {
      const got = [bccRecip.b1, bccRecip.b2, bccRecip.b3][i]
      for (let c = 0; c < 3; c += 1) close(got[c], fcc[i][c])
    }
  })

  it('primitive cells hold one lattice point: volumes a³, a³/2, a³/4', () => {
    close(cellVolume(...cubicPrimitive('sc', 1)), 1)
    close(cellVolume(...cubicPrimitive('bcc', 1)), 0.5)
    close(cellVolume(...cubicPrimitive('fcc', 1)), 0.25)
  })
})

describe('cubic cells', () => {
  it('counts atoms per cell from the shares', () => {
    expect(atomsPerCell({ corners: 8 })).toBe(1)
    expect(atomsPerCell({ corners: 8, body: 1 })).toBe(2)
    expect(atomsPerCell({ corners: 8, faces: 6 })).toBe(4)
    for (const s of ['sc', 'bcc', 'fcc', 'diamond']) expect(BASES[s].length).toBe(CUBIC[s].atoms)
  })

  it('packing fractions 0.524, 0.680, 0.740 and 0.340, and coordination 6, 8, 12, 4', () => {
    expect(['sc', 'bcc', 'fcc', 'diamond'].map((s) => CUBIC[s].packing.toFixed(3))).toEqual(['0.524', '0.680', '0.740', '0.340'])
    for (const s of ['sc', 'bcc', 'fcc', 'diamond']) close(packingFromBasis(s), CUBIC[s].packing)
    expect(['sc', 'bcc', 'fcc', 'diamond'].map((s) => CUBIC[s].coordination)).toEqual([6, 8, 12, 4])
  })

  it('the nearest-neighbour distance is the shortest distance in the basis and its images', () => {
    for (const s of ['sc', 'bcc', 'fcc', 'diamond']) {
      let best = Infinity
      for (const p of BASES[s]) {
        for (let i = -1; i <= 1; i += 1) for (let j = -1; j <= 1; j += 1) for (let k = -1; k <= 1; k += 1) {
          const d = Math.hypot(p[0] + i, p[1] + j, p[2] + k)
          if (d > 1e-9) best = Math.min(best, d)
        }
      }
      close(best, CUBIC[s].nn)
    }
  })

  it('copper and silicon densities from a, atoms per cell and atomic mass', () => {
    expect(density(3.615, 4, 63.546).toFixed(2)).toBe('8.93')
    expect(density(5.431, 8, 28.0855).toFixed(2)).toBe('2.33')
  })
})

describe('planes and diffraction', () => {
  it('d-spacings and Bragg angles for copper with Cu Kα', () => {
    expect(dSpacing(3.615, 1, 1, 1).toFixed(3)).toBe('2.087')
    expect(dSpacing(3.615, 2, 0, 0).toFixed(4)).toBe('1.8075')
    expect(braggTheta(dSpacing(3.615, 1, 1, 1), CU_KALPHA).toFixed(2)).toBe('21.66')
    expect(braggTheta(0.5, CU_KALPHA)).toBeNull()
    expect(dSpacing2D(1, 1, 1).toFixed(3)).toBe('0.707')
    expect(dSpacing2D(1, 2, 1).toFixed(3)).toBe('0.447')
  })

  it('the structure factor agrees with the written selection rules for every (hkl) up to 4', () => {
    for (const s of ['sc', 'bcc', 'fcc', 'diamond']) {
      for (let h = 0; h <= 4; h += 1) for (let k = 0; k <= 4; k += 1) for (let l = 0; l <= 4; l += 1) {
        if (h + k + l === 0) continue
        expect(structureFactor(s, h, k, l) > 1e-6).toBe(allowed(s, h, k, l))
      }
    }
    close(structureFactor('fcc', 1, 1, 1), 4)
    close(structureFactor('bcc', 1, 1, 0), 2)
    close(structureFactor('diamond', 1, 1, 1), 4 * Math.SQRT2)
    close(structureFactor('diamond', 2, 2, 0), 8)
    close(structureFactor('diamond', 2, 0, 0), 0)
  })

  it('multiplicities of the cubic families', () => {
    expect([[1, 0, 0], [1, 1, 0], [1, 1, 1], [2, 1, 0], [2, 1, 1], [3, 2, 1]].map((x) => multiplicity(...x))).toEqual([6, 12, 8, 24, 24, 48])
  })

  it('copper (FCC) shows (111), (200), (220), (311), (222), the first at 2θ = 43.32°', () => {
    const L = visibleLines('fcc', 3.615, CU_KALPHA)
    expect(L.slice(0, 5).map((x) => x.label)).toEqual(['(111)', '(200)', '(220)', '(311)', '(222)'])
    expect(L.slice(0, 5).map((x) => x.twoTheta.toFixed(2))).toEqual(['43.32', '50.45', '74.13', '89.94', '95.15'])
    expect(L[0].I).toBe(100)
    const all = powderPattern('fcc', 3.615, CU_KALPHA)
    expect(all.slice(0, 2).map((x) => [x.label, x.allowed])).toEqual([['(100)', false], ['(110)', false]])
  })

  it('the same lattice constant as SC and BCC starts at (100) and (110)', () => {
    expect(visibleLines('sc', 3.615, CU_KALPHA)[0]).toMatchObject({ label: '(100)' })
    expect(visibleLines('sc', 3.615, CU_KALPHA)[0].twoTheta.toFixed(2)).toBe('24.61')
    expect(visibleLines('bcc', 3.615, CU_KALPHA)[0]).toMatchObject({ label: '(110)' })
    expect(visibleLines('bcc', 3.615, CU_KALPHA)[0].twoTheta.toFixed(2)).toBe('35.08')
  })

  it('silicon (diamond) has no (200) line, and its first three are 28.44°, 47.30°, 56.12°', () => {
    const L = visibleLines('diamond', MATERIALS.silicon.a, CU_KALPHA)
    expect(L.slice(0, 4).map((x) => x.label)).toEqual(['(111)', '(220)', '(311)', '(400)'])
    expect(L.slice(0, 3).map((x) => x.twoTheta.toFixed(2))).toEqual(['28.44', '47.30', '56.12'])
    expect(L.some((x) => x.label === '(200)')).toBe(false)
    expect(L.length).toBe(8)
  })

  it('iron (BCC) opens at (110), 44.67°; Mo Kα squeezes copper into smaller angles', () => {
    const fe = visibleLines('bcc', MATERIALS.iron.a, CU_KALPHA)
    expect(fe[0].label).toBe('(110)')
    expect(fe[0].twoTheta.toFixed(2)).toBe('44.67')
    expect(visibleLines('fcc', 3.615, MO_KALPHA)[0].twoTheta.toFixed(2)).toBe('19.61')
  })

  it('recovers a from an indexed peak', () => {
    expect(aFromPeak(43.32, CU_KALPHA, 1, 1, 1).toFixed(3)).toBe('3.615')
    expect(aFromPeak(28.44, CU_KALPHA, 1, 1, 1).toFixed(2)).toBe('5.43')
  })

  it('every line is inside the 150° scan, and lines past λ > 2d are not shown', () => {
    for (const [, m] of Object.entries(MATERIALS)) {
      for (const x of visibleLines(m.structure, m.a, CU_KALPHA)) expect(x.twoTheta).toBeLessThanOrEqual(150)
    }
    expect(powderPattern('fcc', 3.615, CU_KALPHA).some((x) => x.theta === null)).toBe(true)
  })
})

describe('the Laue condition and the Ewald construction', () => {
  it('a = 3 Å with Cu Kα meets (1, 0) at 104.88°, which is Bragg at θ = 14.88°', () => {
    const phi = laueAngle10(3, CU_KALPHA)
    expect(phi.toFixed(2)).toBe('104.88')
    expect((phi - 90).toFixed(2)).toBe(braggTheta(3, CU_KALPHA).toFixed(2))
    const e = ewald2D(3, CU_KALPHA, phi)
    expect(e.hits.map((h) => `${h.h},${h.l}`)).toEqual(['1,0'])
    expect(e.kmag.toFixed(3)).toBe('4.078')
    expect(e.b.toFixed(3)).toBe('2.094')
    // The scattered beam has the same length as the incident one.
    close(length(e.hits[0].kOut), e.kmag, 6)
  })

  it('a slightly wrong angle meets nothing', () => {
    expect(ewald2D(3, CU_KALPHA, 100).hits).toHaveLength(0)
    expect(ewald2D(3, CU_KALPHA, 104.9).hits.map((h) => `${h.h},${h.l}`)).toEqual(['1,0'])
  })

  it('a wavelength longer than 2a reaches nothing', () => {
    expect(laueAngle10(1, 2.5)).toBeNull()
  })
})

describe('order: crystal against glass', () => {
  it('a perfect chain has every n-th neighbour at exactly n a', () => {
    const x = chain1D(12, 1, 0)
    x.forEach((v, i) => close(v, i))
  })

  it('in the model glass the n-th neighbour spreads as sigma √n', () => {
    const one = neighbourSpread(1, 1, 0.05)
    const ten = neighbourSpread(10, 1, 0.05)
    expect(one.sd.toFixed(3)).toBe('0.053')
    expect(ten.sd.toFixed(3)).toBe('0.166')
    expect(expectedSpread(10, 0.05).toFixed(3)).toBe('0.158')
    close(one.mean, 1, 1)
    close(ten.mean, 10, 0)
  })
})
