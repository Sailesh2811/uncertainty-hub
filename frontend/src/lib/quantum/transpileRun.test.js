// Pins the numbers the transpile-and-run project quotes. Each one is also
// printed by the Python code track (backend/content/projects/
// transpile-and-run-on-ibm.json), so a change here is a change to the brief.

import { describe, expect, it } from 'vitest'
import {
  H, SX, RZ, mul2, rzSxAngles, rebuild, phaseDistance, toBasis, gateCounts, COUPLING, POSITIONS, READOUT,
  CX_ERROR, shortestPath, route, cnotTotal, LAYOUTS, predict, exampleRun, mitigate, tvd, idealProbs,
  successOf, judge, LABELS, sampleCounts, EXAMPLE_SHOTS, scoreLayoutsFrom, bestLayouts,
} from './transpileRun.js'

const layout = (id) => LAYOUTS.find((l) => l.id === id).layout

/** The example run printed in code steps 5 and 6. */
const EXAMPLE = [1799, 48, 40, 14, 35, 16, 14, 41, 49, 9, 17, 61, 10, 51, 76, 1720]

describe('decomposition into rz and sx', () => {
  it('writes H as rz(−π) sx rz(−π/2) sx rz(−π), exactly', () => {
    const a = rzSxAngles(H)
    expect(a.map((x) => x / Math.PI)).toEqual([-1, -0.5, -1].map((v) => expect.closeTo(v, 12)))
    expect(phaseDistance(H, rebuild(a))).toBeLessThan(1e-12)
  })

  it('rebuilds any unitary up to a global phase', () => {
    // A unitary with every Euler angle and a global phase nonzero.
    const U = mul2(RZ(0.7), mul2(SX, mul2(RZ(-1.9), mul2(SX, RZ(2.4))))).map((row) => row.map((z) => ({
      re: z.re * Math.cos(0.3) - z.im * Math.sin(0.3), im: z.re * Math.sin(0.3) + z.im * Math.cos(0.3),
    })))
    expect(phaseDistance(U, rebuild(rzSxAngles(U)))).toBeLessThan(1e-12)
    expect(phaseDistance(U, H)).toBeGreaterThan(0.01)
  })
})

describe('the circuit in the basis', () => {
  it('costs 5 rz, 1 sx and 5 cx', () => {
    expect(gateCounts(toBasis())).toEqual({ rz: 5, sx: 1, cx: 5, swap: 0 })
  })
})

describe('the chip and the router', () => {
  it('is a heavy hex patch: 16 qubits, degree at most 3, one twelve-qubit cycle', () => {
    expect(POSITIONS).toHaveLength(16)
    expect(READOUT).toHaveLength(16)
    expect(Object.keys(CX_ERROR)).toHaveLength(COUPLING.length)
    const deg = new Array(16).fill(0)
    for (const [a, b] of COUPLING) { deg[a]++; deg[b]++ }
    expect(Math.max(...deg)).toBe(3)
    expect(deg.filter((d) => d === 3)).toHaveLength(4)
    // 16 nodes, 16 edges, connected: exactly one cycle.
    expect(COUPLING).toHaveLength(16)
    expect(shortestPath(0, 9)).toEqual([0, 1, 2, 3, 5, 8, 9])
  })

  it('routes the line with 4 SWAPs and 17 CNOTs, and the hubs with 1 SWAP and 8', () => {
    const line = route(toBasis(), layout('line'))
    expect(line.gates.filter((g) => g[0] === 'swap')).toHaveLength(4)
    expect(cnotTotal(line.gates)).toBe(17)
    expect(line.final).toEqual([1, 2, 0, 3])
    for (const id of ['hub1', 'hub7']) {
      const r = route(toBasis(), layout(id))
      expect(r.gates.filter((g) => g[0] === 'swap')).toHaveLength(1)
      expect(cnotTotal(r.gates)).toBe(8)
    }
    expect(route(toBasis(), layout('hub7')).final).toEqual([6, 7, 4, 10])
  })

  // Qiskit 2.4.1, transpile(qc, coupling_map=<COUPLING, symmetric>, basis_gates=[rz, sx, x, cx],
  // initial_layout=[7, 6, 4, 10], routing_method="basic", optimization_level=0, seed_transpiler=11)
  // gives these cx gates on physical qubits, the SWAP on 6-7 written as three:
  //   (7,6) (7,4) (7,10) (6,7) (7,6) (6,7) (7,10) (7,10)
  // and 17 cx for the line. SABRE at level 1 gives 6 for hub at 7 (code step 7).
  it('places the same SWAPs as the Qiskit basic router at level 0', () => {
    const flat = route(toBasis(), layout('hub7')).gates.flatMap((g) => {
      if (g[0] === 'cx') return [[g[1], g[2]]]
      if (g[0] === 'swap') return [[g[1], g[2]], [g[2], g[1]], [g[1], g[2]]]
      return []
    })
    expect(flat).toEqual([[7, 6], [7, 4], [7, 10], [6, 7], [7, 6], [6, 7], [7, 10], [7, 10]])
  })

  it('only ever puts a two-qubit gate on a coupler', () => {
    const edges = new Set(COUPLING.map(([a, b]) => `${a}-${b}`))
    for (const l of [...LAYOUTS.map((x) => x.layout), [12, 13, 10, 15], [0, 9, 15, 6]]) {
      for (const g of route(toBasis(), l).gates) {
        if (g[0] === 'cx' || g[0] === 'swap') expect(edges.has(`${Math.min(g[1], g[2])}-${Math.max(g[1], g[2])}`)).toBe(true)
      }
    }
  })
})

describe('prediction from the calibration', () => {
  it('gives the ESP and simulated success of code step 4', () => {
    const want = { line: [0.8345, 0.8643, 0.9147], hub1: [0.8805, 0.8947, 0.9514], hub7: [0.8879, 0.8985, 0.9624] }
    for (const [id, [e, s, b]] of Object.entries(want)) {
      const p = predict(layout(id))
      expect(p.esp).toBeCloseTo(e, 4)
      expect(p.success).toBeCloseTo(s, 4)
      expect(successOf(p.beforeReadout)).toBeCloseTo(b, 4)
      expect(p.probs.reduce((a, x) => a + x, 0)).toBeCloseTo(1, 10)
    }
  })

  it('prints the hub7 histogram of code step 4', () => {
    const p = predict(layout('hub7')).probs
    expect(p[0]).toBeCloseTo(0.4582, 4)
    expect(p[15]).toBeCloseTo(0.4403, 4)
    expect(p[parseInt('1110', 2)]).toBeCloseTo(0.0173, 4)
  })

  it('handles a layout whose SWAPs pass through empty qubits', () => {
    const p = predict([12, 13, 10, 15])
    expect(p.swaps).toBeGreaterThan(0)
    expect(p.probs.reduce((a, x) => a + x, 0)).toBeCloseTo(1, 10)
    expect(p.success).toBeLessThan(1)
  })
})

describe('the layout search', () => {
  it('scores every placement and finds one that beats hub at 7', () => {
    expect(scoreLayoutsFrom(0)).toHaveLength(15 * 14 * 13)
    const [best] = bestLayouts(1)
    expect(best.layout).toEqual([12, 15, 7, 10])
    expect(best.esp).toBeCloseTo(0.9086, 4)
    expect(best.cnots).toBe(8)
    expect(predict(best.layout).success).toBeCloseTo(0.9197, 4)
    expect(predict(best.layout).success).toBeGreaterThan(predict(layout('hub7')).success)
  })

  it('shows ESP charging for an error the counts cannot see', () => {
    // q0 starts on 13 and is swapped onto 12 while it is still |+>: X does
    // nothing to |+>, and Y or Z only flip the sign of |1111>.
    const far = predict([13, 15, 7, 10])
    const best = predict([12, 15, 7, 10])
    expect(far.esp).toBeLessThan(best.esp - 0.02)
    expect(far.success).toBeCloseTo(best.success, 10)
  })
})

describe('the example run, mitigation and the verdict', () => {
  it('is the example run in the code track', () => {
    expect(exampleRun(layout('hub7'))).toEqual(EXAMPLE)
    expect(EXAMPLE.reduce((a, c) => a + c, 0)).toBe(EXAMPLE_SHOTS)
  })

  it('mitigates to 0.9420 and halves the TVD, as in code step 5', () => {
    const f = EXAMPLE.map((c) => c / EXAMPLE_SHOTS)
    const m = mitigate(f, [6, 7, 4, 10]).probs
    expect(successOf(f)).toBeCloseTo(0.8798, 4)
    expect(successOf(m)).toBeCloseTo(0.942, 4)
    expect(tvd(f, idealProbs())).toBeCloseTo(0.1203, 4)
    expect(tvd(m, idealProbs())).toBeCloseTo(0.058, 4)
  })

  it('finds the run worse than predicted, z = −3.92, as in code step 6', () => {
    const v = judge(EXAMPLE, predict(layout('hub7')).probs)
    expect(v.success.p).toBeCloseTo(0.8985, 4)
    expect(v.success.sigma).toBeCloseTo(0.0048, 4)
    expect(v.success.z).toBeCloseTo(-3.92, 2)
    expect(v.outside).toBe(1)
    expect(v.rows.find((r) => r.outside).label).toBe('1000')
    expect(v.rows[8].z).toBeCloseTo(4.06, 2)
  })

  it('samples a prediction without bias', () => {
    const p = predict(layout('hub7')).probs
    const c = sampleCounts(p, 20000, 5)
    expect(c[0] / 20000).toBeCloseTo(p[0], 1)
    expect(LABELS[15]).toBe('1111')
  })
})
