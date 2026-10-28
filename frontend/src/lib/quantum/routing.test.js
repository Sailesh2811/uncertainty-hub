import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import {
  lineMap, ringMap, gridMap, heavyHexMap, allToAllMap, fromCouplers, graphStats, shortestPath, distances,
  swapCost, ghzCircuit, qftCircuit, randomCircuit, qaoaTriangle, unroll, unrollGate, routeGreedy, routeSabre,
  sabreLayout, routeLesson, countGates, successEstimate, ILLUSTRATIVE, cancelInverses, mergeRotations,
  resynthesize, zsx, runMatrix, optimize, transpile, simulate, overlap, toLogical, LESSON_MAPS, CIRCUITS,
} from './routing.js'

const snapshot = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'devices', 'snapshot.json',
), 'utf8'))

/** A routed circuit must touch only coupled pairs and, read back through its
 *  final layout, prepare the same state as the original. */
function expectFaithful(circuit, map, routed) {
  const D = distances(map)
  for (const g of routed.gates) if (g.qubits.length === 2) expect(D[g.qubits[0]][g.qubits[1]]).toBe(1)
  const ref = simulate(unroll(circuit.gates), circuit.n)
  const phys = simulate(unroll(routed.gates), map.n)
  expect(overlap(ref, toLogical(phys, routed.finalLayout, circuit.n))).toBeCloseTo(1, 9)
}

const flat = (c) => ({ ...c, gates: unroll(c.gates) })

describe('coupling maps', () => {
  it('degree and diameter of the 27-qubit maps', () => {
    const s = (m) => graphStats(m)
    expect(s(lineMap(27))).toMatchObject({ maxDegree: 2, diameter: 26, edges: 26 })
    expect(s(ringMap(27))).toMatchObject({ maxDegree: 2, diameter: 13, edges: 27 })
    expect(s(gridMap(27))).toMatchObject({ maxDegree: 4, diameter: 9, edges: 43 })
    expect(s(heavyHexMap())).toMatchObject({ maxDegree: 3, minDegree: 1, diameter: 12, edges: 28 })
    expect(s(heavyHexMap()).degreeCounts).toEqual({ 1: 6, 2: 13, 3: 8 })
    expect(s(heavyHexMap()).meanDegree).toBeCloseTo(2.07, 2)
    expect(s(gridMap(27)).meanDegree).toBeCloseTo(3.19, 2)
    expect(s(allToAllMap(27))).toMatchObject({ maxDegree: 26, diameter: 1, edges: 351 })
    expect(s(gridMap(121)).diameter).toBe(20)
  })

  it('the saved ibm_brisbane snapshot is heavy hex: degree at most 3, diameter 39', () => {
    const dev = snapshot.devices.find((d) => d.name === 'ibm_brisbane')
    const st = graphStats(fromCouplers(dev.qubits, dev.couplers))
    expect(st).toMatchObject({ n: 127, edges: 141, maxDegree: 3, diameter: 39 })
  })

  it('shortest paths', () => {
    expect(shortestPath(lineMap(6), 0, 5)).toEqual([0, 1, 2, 3, 4, 5])
    expect(shortestPath(ringMap(27), 0, 20)).toHaveLength(8)
    expect(shortestPath(heavyHexMap(), 0, 26)).toHaveLength(13)
  })
})

describe('SWAP cost', () => {
  it('a CNOT d apart costs d − 1 SWAPs and 3(d − 1) + 1 CNOTs', () => {
    expect(swapCost(1)).toEqual({ swaps: 0, cnots: 1 })
    expect(swapCost(5)).toEqual({ swaps: 4, cnots: 13 })
    expect(0.995 ** 13).toBeCloseTo(0.937, 3)
    const c = { n: 6, gates: [{ name: 'h', qubits: [0] }, { name: 'cx', qubits: [0, 5] }] }
    const r = routeGreedy(c, lineMap(6))
    expect(r.swaps).toBe(4)
    expect(r.twoQ).toBe(13)
    expectFaithful(c, lineMap(6), r)
  })
})

describe('circuits and unrolling', () => {
  it('counts of the lesson circuits', () => {
    expect(countGates(unroll(ghzCircuit(6).gates)).twoQ).toBe(5)
    expect(countGates(unroll(qftCircuit(6).gates)).twoQ).toBe(30)
    expect(countGates(unroll(randomCircuit(6, 6, 1).gates)).twoQ).toBe(18)
  })

  it('unrolled gates do what the originals do', () => {
    for (const name of ['h', 's', 't', 'sdg', 'tdg', 'z']) {
      const g = { name, qubits: [0] }
      const pre = [{ name: 'sx', qubits: [0] }, { name: 'rz', qubits: [0], theta: 0.3 }]
      expect(overlap(simulate([...pre, ...unroll([g])], 1), simulate(unroll([...pre, g]), 1))).toBeCloseTo(1, 9)
    }
    const prep = [{ name: 'sx', qubits: [0] }, { name: 'rz', qubits: [0], theta: 0.7 }, { name: 'sx', qubits: [1] }]
    for (const g of [
      { name: 'cp', qubits: [0, 1], theta: 0.9 }, { name: 'cz', qubits: [0, 1] }, { name: 'swap', qubits: [0, 1] },
      { name: 'rzz', qubits: [0, 1], theta: 0.6 },
    ]) {
      expect(overlap(simulate([...prep, g].flatMap((x) => (x.name === 'rzz' ? unrollGate(x) : [x])), 2), simulate([...prep, ...unrollGate(g)], 2))).toBeCloseTo(1, 9)
    }
  })
})

describe('routers', () => {
  it('both routers are faithful on small maps', () => {
    for (const c of [ghzCircuit(5), qftCircuit(5), randomCircuit(5, 5, 1), qaoaTriangle()]) {
      for (const m of [lineMap(6), ringMap(7), gridMap(9)]) {
        const f = flat(c)
        expectFaithful(f, m, routeGreedy(f, m))
        expectFaithful(f, m, routeSabre(f, m))
        expectFaithful(f, m, routeSabre(f, m, sabreLayout(f, m)))
      }
    }
  })

  it('part 03: a scrambled path costs 7 SWAPs from the trivial layout and none from the right one', () => {
    const path = { n: 5, gates: [[0, 2], [2, 4], [4, 1], [1, 3]].map((q) => ({ name: 'cx', qubits: q })) }
    const line = lineMap(5)
    expect(routeGreedy(path, line).swaps).toBe(7)
    expect(routeSabre(path, line).swaps).toBe(3)
    expect(routeGreedy(path, line, [0, 3, 1, 4, 2]).swaps).toBe(0)
    expect(sabreLayout(path, line)).toEqual([0, 3, 1, 4, 2])
    expect(routeLesson(ghzCircuit(5), heavyHexMap(), { layout: 'trivial', router: 'greedy' }).swaps).toBe(2)
    expect(routeLesson(ghzCircuit(5), heavyHexMap()).swaps).toBe(0)
  })

  it('part 04: QFT 6, greedy then SABRE then SABRE with the reverse-pass layout', () => {
    const q = qftCircuit(6)
    const sw = (m, layout, router) => routeLesson(q, m, { layout, router }).swaps
    expect([sw(lineMap(27), 'trivial', 'greedy'), sw(lineMap(27), 'trivial', 'sabre'), sw(lineMap(27), 'sabre', 'sabre')]).toEqual([20, 16, 11])
    expect([sw(heavyHexMap(), 'trivial', 'greedy'), sw(heavyHexMap(), 'trivial', 'sabre'), sw(heavyHexMap(), 'sabre', 'sabre')]).toEqual([19, 14, 8])
  })

  it('part 05: six-qubit circuits on four maps (SABRE layout and router)', () => {
    const table = {}
    for (const c of ['ghz', 'qft', 'random']) {
      table[c] = ['line', 'grid', 'heavyhex', 'all'].map((k) => {
        const r = routeLesson(CIRCUITS[c](6), LESSON_MAPS[k]())
        return [r.swaps, r.twoQ]
      })
    }
    expect(table.ghz).toEqual([[0, 5], [0, 5], [0, 5], [0, 5]])
    expect(table.qft).toEqual([[11, 63], [5, 45], [8, 54], [0, 30]])
    expect(table.random).toEqual([[10, 48], [6, 36], [9, 45], [0, 18]])
    expect(routeLesson(ghzCircuit(6), heavyHexMap(), { layout: 'trivial', router: 'greedy' }).swaps).toBe(5)
    expect(routeLesson(ghzCircuit(6), heavyHexMap(), { layout: 'trivial', router: 'sabre' }).swaps).toBe(3)
  })
})

describe('success estimate', () => {
  it('part 06: QFT 6 on heavy hex against all to all', () => {
    const hh = routeLesson(qftCircuit(6), heavyHexMap())
    expect(hh).toMatchObject({ twoQ: 54, oneQ: 63, depth: 68 })
    const e = successEstimate(hh, ILLUSTRATIVE)
    expect(e.gate).toBeCloseTo(0.7486, 4)
    expect(e.idle).toBeCloseTo(0.8155, 4)
    expect(e.total).toBeCloseTo(0.6104, 4)
    const all = routeLesson(qftCircuit(6), allToAllMap(27))
    expect(all).toMatchObject({ twoQ: 30, depth: 41 })
    expect(successEstimate(all, ILLUSTRATIVE).total).toBeCloseTo(0.7466, 4)
    const greedy = routeLesson(qftCircuit(6), heavyHexMap(), { layout: 'trivial', router: 'greedy' })
    expect(greedy).toMatchObject({ twoQ: 87, depth: 78 })
    expect(successEstimate(greedy, ILLUSTRATIVE).total).toBeCloseTo(0.5021, 4)
    const sabreT = routeLesson(qftCircuit(6), heavyHexMap(), { layout: 'trivial', router: 'sabre' })
    expect(sabreT).toMatchObject({ twoQ: 72, depth: 96 })
    expect(successEstimate(sabreT, ILLUSTRATIVE).total).toBeCloseTo(0.5128, 4)
    expect(successEstimate(hh, { ...ILLUSTRATIVE, e2: 0.01 }).total).toBeCloseTo(0.4650, 4)
  })
})

describe('optimisation passes', () => {
  it('cancels inverse pairs only when nothing sits between them', () => {
    const cx = (a, b) => ({ name: 'cx', qubits: [a, b] })
    expect(cancelInverses([cx(0, 1), cx(0, 1)])).toEqual([])
    expect(cancelInverses([cx(0, 1), cx(1, 0)])).toHaveLength(2)
    expect(cancelInverses([cx(0, 1), { name: 'x', qubits: [1] }, cx(0, 1)])).toHaveLength(3)
    expect(cancelInverses([{ name: 'h', qubits: [0] }, cx(1, 2), { name: 'h', qubits: [0] }])).toEqual([cx(1, 2)])
  })

  it('merges rotations and drops full turns', () => {
    const rz = (t) => ({ name: 'rz', qubits: [0], theta: t })
    expect(mergeRotations([rz(0.2), rz(0.3)])).toEqual([rz(0.5)])
    expect(mergeRotations([rz(Math.PI), rz(Math.PI)])).toEqual([])
  })

  it('ZSX resynthesis reproduces any one-qubit run', () => {
    const runs = [
      [{ name: 'h', qubits: [0] }, { name: 't', qubits: [0] }, { name: 'h', qubits: [0] }, { name: 's', qubits: [0] }, { name: 'h', qubits: [0] }],
      [{ name: 'rz', qubits: [0], theta: 0.4 }, { name: 'sx', qubits: [0] }, { name: 'sx', qubits: [0] }],
      [{ name: 'x', qubits: [0] }],
      [{ name: 't', qubits: [0] }, { name: 's', qubits: [0] }],
    ]
    for (const run of runs) {
      const syn = zsx(runMatrix(run), 0)
      expect(syn.length).toBeLessThanOrEqual(5)
      const prep = [{ name: 'sx', qubits: [0] }, { name: 'rz', qubits: [0], theta: 1.1 }]
      expect(overlap(simulate([...prep, ...unroll(run)], 1), simulate([...prep, ...syn], 1))).toBeCloseTo(1, 9)
    }
    const long = unroll([{ name: 'h', qubits: [0] }, { name: 't', qubits: [0] }, { name: 'h', qubits: [0] }])
    expect(long).toHaveLength(7)
    expect(resynthesize(long).length).toBeLessThanOrEqual(5)
  })

  it('part 07: QAOA on a triangle through the pipeline on a line of three', () => {
    const t = transpile(qaoaTriangle(), lineMap(3), { layout: 'trivial', router: 'greedy' })
    const rows = t.stages.map((s) => [s.stage, s.total, s.twoQ, s.depth])
    expect(rows).toEqual([
      ['Input', 9, 3, 5],
      ['Unroll to basis', 39, 6, 19],
      ['Layout and routing', 42, 9, 22],
      ['Cancel inverse pairs', 40, 7, 20],
      ['Merge rotations', 34, 7, 18],
      ['Resynthesize one-qubit runs', 34, 7, 18],
    ])
    const ref = simulate(unroll(qaoaTriangle().gates), 3)
    expect(overlap(ref, toLogical(simulate(t.gates, 3), t.finalLayout, 3))).toBeCloseTo(1, 9)
    expect(optimize(t.gates)).toHaveLength(34)
  })
})
