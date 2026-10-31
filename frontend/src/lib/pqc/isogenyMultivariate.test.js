import { describe, it, expect } from 'vitest'
import {
  invMod, primeField, fp2, curve, onCurve, addPoints, mulPoint, negPoint, samePoint, pointOrder, allPoints,
  groupOrder, jInvariant, toyCurve, toyEcdh, bruteLog, veluIsogeny, supersingularCount, GRAPH_431_J,
  GRAPH_431_ADJ, phi2, graphIndex, graphDistances, graphDiameter, shortestPath, walkSpread, sidhStart,
  sidhBases, toySidh, startNeighbours, secretScan, jText, ovKeygen, ovSign, ovVerify, ovPublic, ovForge,
  oilInvariance, bruteForceBits, solveQ, rankQ, invertQ, matMulQ,
} from './isogenyMultivariate.js'

const pt = (x, y) => ({ x, y })

describe('fields', () => {
  it('inverts mod p and in F_(p²)', () => {
    expect((invMod(29, 97) * 29) % 97).toBe(1)
    const F = fp2(431)
    const z = [123, 45]
    expect(F.mul(z, F.inv(z))).toEqual([1, 0])
    expect(F.mul([0, 1], [0, 1])).toEqual([430, 0]) // i² = −1
    const r = F.sqrt(z)
    if (r) expect(F.mul(r, r)).toEqual(z)
    // Every element of F_p is a square in F_(p²).
    expect(F.sqrt([7, 0])).not.toBeNull()
    // F_p(i) needs −1 to be a non-square, so p ≡ 3 (mod 4); 97 ≡ 1 is refused.
    expect(() => fp2(97)).toThrow()
  })
})

describe('the toy curve y² = x³ + 3x + 2 over F₉₇', () => {
  const E = toyCurve()

  it('has 103 points, a prime, inside the Hasse bound, and j = 88', () => {
    expect(groupOrder(E)).toBe(103)
    expect(Math.abs(103 - 98)).toBeLessThanOrEqual(2 * Math.sqrt(97))
    expect(jInvariant(E)).toBe(88)
    expect(allPoints(E).every((P) => onCurve(E, P))).toBe(true)
  })

  it('adds G = (0, 14) and H = (1, 43) to (64, 70), doubles G to (86, 53), and G has order 103', () => {
    const G = pt(0, 14)
    const H = pt(1, 43)
    expect(onCurve(E, G) && onCurve(E, H)).toBe(true)
    expect(addPoints(E, G, H)).toEqual(pt(64, 70))
    expect(addPoints(E, G, G)).toEqual(pt(86, 53))
    expect(mulPoint(E, 3, G)).toEqual(pt(38, 59))
    expect(pointOrder(E, G)).toBe(103)
    expect(mulPoint(E, 102, G)).toEqual(negPoint(E, G))
    expect(negPoint(E, G)).toEqual(pt(0, 83))
    expect(mulPoint(E, 103, G)).toBeNull()
    // The slope of the chord: λ = (43 − 14)/(1 − 0) = 29.
    expect((29 * 29 - 0 - 1) % 97).toBe(64)
  })

  it('the group law is associative on a sample', () => {
    const pts = allPoints(E).slice(0, 12)
    for (const P of pts.slice(0, 4)) for (const Q of pts.slice(4, 8)) for (const R of pts.slice(8, 12)) {
      expect(samePoint(E, addPoints(E, addPoints(E, P, Q), R), addPoints(E, P, addPoints(E, Q, R)))).toBe(true)
    }
  })

  it('a toy ECDH with secrets 17 and 42 agrees on (61, 63), and brute force finds 17 in 17 tries', () => {
    const G = pt(0, 14)
    const d = toyEcdh(E, G, 17, 42)
    expect(d.pubA).toEqual(pt(8, 76))
    expect(d.pubB).toEqual(pt(88, 64))
    expect(d.sharedA).toEqual(pt(61, 63))
    expect(d.sharedB).toEqual(pt(61, 63))
    expect(bruteLog(E, G, d.pubA)).toEqual({ k: 17, tries: 17 })
  })

  it('refuses a singular curve', () => {
    expect(() => curve(primeField(97), 0, 0)).toThrow()
  })
})

describe('Vélu', () => {
  const { E, A: bA, B: bB } = sidhBases()

  it('pushes points onto the new curve and respects addition, for kernels of order 2 and 3', () => {
    for (const [K, ell, P, Q] of [
      [mulPoint(E, 8, bA.P), 2, bB.P, bB.Q],
      [mulPoint(E, 8, bA.Q), 2, bB.P, addPoints(E, bB.P, bB.Q)],
      [mulPoint(E, 9, bB.P), 3, bA.P, bA.Q],
      [mulPoint(E, 9, bB.Q), 3, bA.P, addPoints(E, bA.P, bA.Q)],
    ]) {
      const { E: E2, push } = veluIsogeny(E, K, ell)
      expect(onCurve(E2, push(P))).toBe(true)
      expect(onCurve(E2, push(Q))).toBe(true)
      expect(samePoint(E2, push(addPoints(E, P, Q)), addPoints(E2, push(P), push(Q)))).toBe(true)
    }
  })

  it('the three 2-isogenies out of j = 1728 reach 1728, 19 and 19: the edges of vertex 0', () => {
    const n = startNeighbours()
    expect(n.map((x) => jText(x.j))).toEqual(['4', '19', '19'])
    expect(n.map((x) => x.vertex)).toEqual(GRAPH_431_ADJ[0])
    expect(jText(jInvariant(sidhStart()))).toBe('4') // 1728 mod 431
    expect(1728 % 431).toBe(4)
    expect(jText(n[0].A)).toBe('427') // y² = x³ − 4x
  })
})

describe('the supersingular 2-isogeny graph for p = 431 (precomputed, checked here)', () => {
  const F = fp2(431)

  it('has 37 vertices, as ⌊p/12⌋ + 2 predicts for p ≡ 11 (mod 12)', () => {
    expect(431 % 12).toBe(11)
    expect(supersingularCount(431)).toBe(37)
    expect(GRAPH_431_J).toHaveLength(37)
    expect(new Set(GRAPH_431_J.map((j) => j.join(','))).size).toBe(37)
    expect(431).toBe(2 ** 4 * 3 ** 3 - 1)
  })

  it('every vertex has three neighbours that are exactly the roots of Φ₂(j, Y), with multiplicity', () => {
    GRAPH_431_ADJ.forEach((ns, v) => {
      expect(ns).toHaveLength(3)
      const J = GRAPH_431_J[v]
      // Φ₂(j, Y) − (Y − n₁)(Y − n₂)(Y − n₃) has degree at most 2; zero at three points means zero.
      for (const y of [[1, 0], [2, 0], [5, 7]]) {
        const prod = ns.reduce((acc, n) => F.mul(acc, F.sub(y, GRAPH_431_J[n])), F.one)
        expect(phi2(F, J, y)).toEqual(prod)
      }
    })
  })

  it('has diameter 7, and a random walk from 1728 spreads towards uniform', () => {
    expect(graphDiameter()).toBe(7)
    expect(Math.max(...graphDistances(0))).toBe(7)
    expect(walkSpread(0, 5).tv).toBeCloseTo(0.619, 3)
    expect(walkSpread(0, 10).tv).toBeCloseTo(0.324, 3)
    expect(walkSpread(0, 20).tv).toBeCloseTo(0.096, 3)
    const p = walkSpread(0, 20).probs
    expect(p.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 12)
  })

  it('a shortest path from 1728 to 0 takes 7 steps through 19, 234, 189, 150, 143, 125', () => {
    const path = shortestPath(0, graphIndex([0, 0]))
    expect(path.map((v) => jText(GRAPH_431_J[v]))).toEqual(['4', '19', '234', '189', '150', '143', '125', '0'])
  })
})

describe('toy SIDH on y² = x³ + x over F_(431²)', () => {
  it('finds bases of order 16 and 27', () => {
    const { E, A, B } = sidhBases()
    expect([A.P, A.Q, B.P, B.Q].map((P) => pointOrder(E, P))).toEqual([16, 16, 27, 27])
    expect(samePoint(E, mulPoint(E, 8, A.P), mulPoint(E, 8, A.Q))).toBe(false)
  })

  it('both parties reach the same j for every secret pair tried', () => {
    for (let a = 0; a < 16; a += 1) {
      for (const b of [0, 2, 11, 26]) {
        const r = toySidh(a, b)
        expect(jText(r.aliceKey)).toBe(jText(r.bobKey))
      }
    }
  })

  it('the default exchange, a = 7 and b = 2', () => {
    const r = toySidh(7, 2)
    expect(r.alicePath.map(jText)).toEqual(['4', '19', '234', '189', '150'])
    expect(r.bobPath.map(jText)).toEqual(['4', '102', '143', '234'])
    expect(jText(r.aliceKey)).toBe('304 + 67i')
    expect(jText(r.bobKey)).toBe('304 + 67i')
  })

  it("Alice's walk follows edges of the 2-isogeny graph", () => {
    for (const a of [0, 5, 7, 13]) {
      const path = toySidh(a, 2).alicePath.map((j) => graphIndex(j))
      for (let k = 1; k < path.length; k += 1) expect(GRAPH_431_ADJ[path[k - 1]]).toContain(path[k])
    }
  })

  it('secrets 7 and 15 share j = 150, but only 7 reproduces the published images', () => {
    const scan = secretScan(7)
    expect(scan.filter((r) => r.sameJ).map((r) => r.secret)).toEqual([7, 15])
    expect(scan.filter((r) => r.sameImages).map((r) => r.secret)).toEqual([7])
    expect(jText(scan[15].j)).toBe('150')
  })
})

describe('oil and vinegar over GF(31)', () => {
  const key = ovKeygen({ q: 31, v: 4, o: 2, seed: 1 })

  it('hides the trapdoor: no oil times oil terms in the secret forms, a full public form', () => {
    for (const Fk of key.secret.F) for (let i = 4; i < 6; i += 1) for (let j = 4; j < 6; j += 1) expect(Fk[i][j]).toBe(0)
    expect(key.public[0][4][5] + key.public[0][5][4] + key.public[0][4][4]).toBeGreaterThan(0)
    expect(matMulQ(key.secret.T, key.secret.Tinv, 31)).toEqual(Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (__, j) => (i === j ? 1 : 0))))
  })

  it('signs t = (7, 19): vinegar (19, 0, 16, 30), the system [[3, 14], [14, 11]] = (16, 24), oil (20, 19)', () => {
    const sg = ovSign(key, [7, 19], 1)
    expect(sg.vinegar).toEqual([19, 0, 16, 30])
    expect(sg.system).toEqual([[3, 14], [14, 11]])
    expect(sg.rhs).toEqual([16, 24])
    expect(sg.oil).toEqual([20, 19])
    expect((3 * 20 + 14 * 19) % 31).toBe(16)
    expect((14 * 20 + 11 * 19) % 31).toBe(24)
    expect(sg.s).toEqual([2, 25, 30, 1, 28, 7])
    expect(ovVerify(key, sg.s, [7, 19])).toBe(true)
    expect(ovPublic(key, sg.s)).toEqual([7, 19])
    expect(ovVerify(key, sg.s, [7, 20])).toBe(false)
  })

  it('signs every target, and a brute-force forger needs about 31² = 961 tries (455 here)', () => {
    for (let a = 0; a < 31; a += 5) for (let b = 0; b < 31; b += 7) {
      const sg = ovSign(key, [a, b], 3)
      expect(ovVerify(key, sg.s, [a, b])).toBe(true)
    }
    expect(ovForge(key, [7, 19], 1).tries).toBe(455)
    expect(bruteForceBits(31, 2)).toBeCloseTo(Math.log2(961), 12)
    expect(bruteForceBits(256, 44)).toBe(352)
  })

  it('the oil space is invariant under S₁⁻¹S₂ for balanced keys and not for unbalanced ones', () => {
    for (let seed = 1; seed <= 6; seed += 1) {
      const bal = oilInvariance(ovKeygen({ q: 31, v: 2, o: 2, seed }))
      const unb = oilInvariance(ovKeygen({ q: 31, v: 4, o: 2, seed }))
      expect(bal).toEqual({ oilDim: 2, spanRank: 2, vanishes: true, invariant: true })
      expect(unb).toEqual({ oilDim: 2, spanRank: 4, vanishes: true, invariant: false })
    }
  })

  it('linear algebra mod q', () => {
    expect(solveQ([[2, 1], [1, 3]], [5, 10], 31)).toEqual([1, 3])
    expect(solveQ([[1, 2], [2, 4]], [1, 2], 31)).toBeNull()
    expect(rankQ([[1, 2], [2, 4]], 31)).toBe(1)
    expect(invertQ([[1, 2], [2, 4]], 31)).toBeNull()
  })
})
