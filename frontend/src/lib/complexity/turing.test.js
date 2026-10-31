import { describe, it, expect } from 'vitest'
import {
  run, step, initial, tapeString, INCREMENT, PALINDROME, UNARY_ADD, RUNAWAY, MACHINES, stateCount, palindromeSteps,
  seconds, YEAR, satisfies, checkCost, bruteForce, EXAMPLE_CNF, colouringToSat, reductionClauses, GRAPHS, coloursOf,
  countColourings, landauer, joulesToEv, bitsLost, AND_TABLE, XOR_TABLE, entropy, permutation, isReversible, moved,
  TOFFOLI, FREDKIN, CNOT, NOT, toffoliNand, toffoliCopy, ADDER_PRESETS, ADDER_COMPUTE, ADDER_BENNETT, adderReport,
  adderRun, uncompute,
} from './turing.js'

describe('Turing machines', () => {
  it('increments binary numbers, carrying through trailing ones', () => {
    expect([run(INCREMENT, '1011').output, run(INCREMENT, '1011').steps]).toEqual(['1100', 8])
    expect([run(INCREMENT, '111').output, run(INCREMENT, '111').steps]).toEqual(['1000', 8])
    expect(run(INCREMENT, '0').output).toBe('1')
    for (let k = 0; k < 64; k += 1) expect(parseInt(run(INCREMENT, k.toString(2)).output, 2)).toBe(k + 1)
  })

  it('checks palindromes in (n + 1)(n + 2)/2 steps on n zeros', () => {
    expect(run(PALINDROME, '0110').result).toBe('accept')
    expect(run(PALINDROME, '10101').result).toBe('accept')
    expect([run(PALINDROME, '0100').result, run(PALINDROME, '0100').steps]).toEqual(['reject', 13])
    expect([4, 8, 16, 32].map(palindromeSteps)).toEqual([15, 45, 153, 561])
    for (const n of [1, 5, 50]) expect(palindromeSteps(n)).toBe(((n + 1) * (n + 2)) / 2)
    for (let k = 0; k < 64; k += 1) {
      const s = k.toString(2)
      expect(run(PALINDROME, s).result).toBe(s === [...s].reverse().join('') ? 'accept' : 'reject')
    }
  })

  it('adds in unary, and the runaway machine is still running at the cap', () => {
    expect([run(UNARY_ADD, '111+11').output, run(UNARY_ADD, '111+11').steps]).toEqual(['11111', 8])
    const r = run(RUNAWAY, '1', 1000)
    expect([r.result, r.steps]).toEqual(['running', 1000])
  })

  it('steps one rule at a time and counts states', () => {
    const c = step(INCREMENT, initial(INCREMENT, '10'))
    expect([c.head, c.state, c.steps, tapeString(c)]).toEqual([1, 'right', 1, '10'])
    expect(Object.values(MACHINES).map(stateCount)).toEqual([3, 8, 4, 2])
  })
})

describe('growth rates', () => {
  it('times the five growth rates at 10⁹ operations a second', () => {
    expect(seconds('exp', 40)).toBeCloseTo(1099.5, 1)
    expect((seconds('exp', 60) / YEAR).toFixed(1)).toBe('36.5')
    expect((seconds('exp', 100) / YEAR).toExponential(2)).toBe('4.02e+13')
    expect(seconds('n3', 100)).toBeCloseTo(1e-3, 12)
    expect(seconds('nlogn', 1024)).toBeCloseTo(1.024e-5, 12)
  })
})

describe('satisfiability', () => {
  it('brute forces the example formula', () => {
    const b = bruteForce(EXAMPLE_CNF)
    expect(b).toEqual({ found: [false, true, false], tried: 3, reads: 11, count: 2, total: 8 })
    expect(satisfies(EXAMPLE_CNF, [true, false, true])).toBe(true)
    expect(checkCost(EXAMPLE_CNF, [true, false, true])).toEqual({ ok: true, reads: 5 })
  })

  it('reduces 3-colouring to SAT with V + 3V + 3E clauses, and agrees with direct counting', () => {
    const rows = Object.values(GRAPHS).map((g) => {
      const { cnf, variables } = colouringToSat(g.vertices, g.edges)
      const b = bruteForce(cnf, variables)
      expect(cnf.length).toBe(reductionClauses(g.vertices, g.edges.length))
      expect(b.count).toBe(countColourings(g.vertices, g.edges))
      return [variables, cnf.length, b.count, b.tried, b.found && coloursOf(b.found, g.vertices)]
    })
    expect(rows).toEqual([
      [9, 21, 6, 85, [2, 1, 0]],
      [12, 31, 6, 675, [2, 1, 0, 1]],
      [12, 34, 0, 4096, null],
    ])
  })
})

describe('Landauer and information', () => {
  it('kT ln 2 at 300 K and 20 mK', () => {
    expect(landauer(300).toExponential(2)).toBe('2.87e-21')
    expect(joulesToEv(landauer(300)).toFixed(4)).toBe('0.0179')
    expect(landauer(0.02).toExponential(2)).toBe('1.91e-25')
    expect(landauer(300) / landauer(0.02)).toBeCloseTo(15000, 6)
    expect((8e9 * landauer(300)).toExponential(2)).toBe('2.30e-11')
  })

  it('AND destroys 1.19 bits, XOR one, a permutation none', () => {
    expect(bitsLost(AND_TABLE).toFixed(3)).toBe('1.189')
    expect(entropy([0.75, 0.25]).toFixed(3)).toBe('0.811')
    expect(bitsLost(XOR_TABLE)).toBeCloseTo(1, 12)
    expect((bitsLost(AND_TABLE) * landauer(300)).toExponential(2)).toBe('3.41e-21')
    expect(bitsLost(permutation([TOFFOLI(0, 1, 2)], 3))).toBeCloseTo(0, 12)
  })
})

describe('reversible gates', () => {
  it('Toffoli and Fredkin are permutations that move two strings each', () => {
    expect(moved(permutation([TOFFOLI(0, 1, 2)], 3))).toEqual([[6, 7], [7, 6]])
    expect(moved(permutation([FREDKIN(0, 1, 2)], 3))).toEqual([[5, 6], [6, 5]])
    expect(isReversible(permutation([NOT(0), CNOT(0, 1), TOFFOLI(0, 1, 2), FREDKIN(2, 0, 1)], 3))).toBe(true)
    expect(isReversible(AND_TABLE)).toBe(false)
    // Each is its own inverse.
    for (const g of [TOFFOLI(0, 1, 2), FREDKIN(0, 1, 2)]) expect(permutation([g, g], 3)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
  })

  it('the Toffoli makes NAND and fan-out', () => {
    expect([[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => toffoliNand(a, b))).toEqual([1, 1, 1, 0])
    expect([0, 1].map(toffoliCopy)).toEqual([0, 1])
  })

  it('the adder: compute leaves three garbage wires, Bennett leaves none', () => {
    expect(adderReport(ADDER_PRESETS.compute.gates)).toEqual({ correct: false, garbage: 3, garbageWires: ['b', 'c', 'd'], gates: 4, toffolis: 2 })
    expect(adderReport(ADDER_PRESETS.copy.gates)).toEqual({ correct: true, garbage: 3, garbageWires: ['b', 'c', 'd'], gates: 6, toffolis: 2 })
    expect(adderReport(ADDER_BENNETT)).toEqual({ correct: true, garbage: 0, garbageWires: [], gates: 10, toffolis: 4 })
    expect(adderRun(ADDER_COMPUTE, 1, 1, 0)).toEqual([1, 0, 0, 1, 0, 0])
    expect(adderRun(ADDER_BENNETT, 1, 1, 1)).toEqual([1, 1, 1, 0, 1, 1])
    expect(permutation([...ADDER_COMPUTE, ...uncompute(ADDER_COMPUTE)], 6)).toEqual(Array.from({ length: 64 }, (_, i) => i))
  })
})
