import { describe, it, expect } from 'vitest'
import {
  parseQasm2, printQasm2, statevector, probabilities, labelOf, bitOfQubit, countOps, depth, routeOnLine,
  rxP0, rxAngleFor, countSpread, parseSeedCounts, BELL, BELL_QASM2, GHZ_FAN, GHZ_CHAIN, oneGate,
} from './qasm.js'
import LISTINGS from './qasmListings.json'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('OpenQASM 2 reader and printer', () => {
  it('reads the Bell program into registers and five operations', () => {
    expect(BELL.qubits).toBe(2)
    expect(BELL.clbits).toBe(2)
    expect(BELL.ops.map((o) => o.name)).toEqual(['h', 'cx', 'barrier', 'measure', 'measure'])
    expect(BELL.ops[1].qubits).toEqual([0, 1])
    expect(BELL.ops[4]).toMatchObject({ qubits: [1], clbits: [1] })
  })

  it('prints exactly what qasm2.dumps printed for the same circuit', () => {
    expect(printQasm2(BELL)).toBe(BELL_QASM2)
    expect(printQasm2(BELL)).toBe(LISTINGS.bell_qiskit.output.trim())
  })

  it('round trips its own output, angles included', () => {
    const text = 'OPENQASM 2.0;\ninclude "qelib1.inc";\nqreg q[1];\nrx(pi/2) q[0];\nry(2*pi/3) q[0];\nrz(-pi/4) q[0];'
    const circ = parseQasm2(text)
    close(circ.ops[0].params[0], Math.PI / 2)
    close(circ.ops[1].params[0], (2 * Math.PI) / 3)
    close(circ.ops[2].params[0], -Math.PI / 4)
    expect(printQasm2(circ)).toBe(text)
  })

  it('refuses what it does not know', () => {
    expect(() => parseQasm2('qreg q[1];')).toThrow(/OPENQASM 2\.0/)
    expect(() => parseQasm2('OPENQASM 2.0;\nqreg q[2];\nccx q[0],q[1];')).toThrow(/does not know/)
    expect(() => parseQasm2('OPENQASM 2.0;\nqreg q[2];\ncx q[0];')).toThrow(/Wrong number/)
  })
})

describe('exact simulation in Qiskit order', () => {
  it('gives the Bell state 00 and 11 at 0.5 each, as statevector.py printed', () => {
    const p = probabilities(BELL)
    expect(Object.keys(p).sort()).toEqual(['00', '11'])
    close(p['00'], 0.5)
    close(p['11'], 0.5)
    expect(LISTINGS.statevector.output).toContain('00 0.5')
    expect(LISTINGS.statevector.output).toContain('11 0.5')
  })

  it('writes qubit 0 as the rightmost digit', () => {
    expect(Object.keys(probabilities(oneGate('x', 0)))).toEqual(['01'])
    expect(Object.keys(probabilities(oneGate('x', 1)))).toEqual(['10'])
    expect(Object.keys(probabilities(oneGate('x', 2, 3)))).toEqual(['100'])
    expect(Object.keys(probabilities(oneGate('x', 1, 3)))).toEqual(['010'])
    expect(LISTINGS.endian.output.trim()).toBe('01 1.0')
    expect(labelOf(5, 3)).toBe('101')
    expect([0, 1, 2].map((k) => bitOfQubit('110', k))).toEqual([0, 1, 1])
  })

  it('keeps the state normalised and gives the GHZ outcomes', () => {
    const psi = statevector(GHZ_CHAIN)
    close(psi.reduce((s, a) => s + a.re * a.re + a.im * a.im, 0), 1)
    expect(Object.keys(probabilities(GHZ_FAN)).sort()).toEqual(['000', '111'])
    expect(probabilities(GHZ_CHAIN)).toEqual(probabilities(GHZ_FAN))
  })
})

describe('circuit numbers', () => {
  it('counts and layers the Bell circuit as Qiskit does', () => {
    expect(countOps(BELL)).toEqual({ h: 1, cx: 1, barrier: 1, measure: 2 })
    expect(LISTINGS.bell_qasm2.output).toContain("{'measure': 2, 'h': 1, 'cx': 1, 'barrier': 1}")
    expect(depth(BELL)).toBe(3)
    expect(LISTINGS.bell_draw.output).toContain('depth 3 size 4')
  })

  it('routes the fan with one SWAP (5 CX) and the chain with none, as transpile.py printed', () => {
    expect(routeOnLine(GHZ_FAN)).toEqual({ cx: 2, swaps: 1, totalCx: 5 })
    expect(routeOnLine(GHZ_CHAIN)).toEqual({ cx: 2, swaps: 0, totalCx: 2 })
    expect(depth(GHZ_FAN)).toBe(3)
    expect(LISTINGS.transpile.output).toContain("before 3 {'cx': 2, 'h': 1}")
    expect(LISTINGS.transpile.output).toContain("'cx': 5")
  })
})

describe('parameters and shots', () => {
  it('gives cos²(θ/2): 1, 0.75, 0.5, 0, the values sweep.py printed', () => {
    const want = [1, 0.75, 0.5, 0]
    ;[0, Math.PI / 3, Math.PI / 2, Math.PI].forEach((t, i) => close(rxP0(t), want[i]))
    const printed = LISTINGS.sweep.output.trim().split('\n').map((l) => l.split(' ').map(Number))
    printed.forEach(([t, p]) => close(rxP0(t), p, 3))
    close(rxAngleFor(0.25), (2 * Math.PI) / 3)
  })

  it('spreads a count of 1,000 fair shots by 15.8, and the seeded runs sit inside two spreads', () => {
    close(countSpread(0.5, 1000), 15.811, 3)
    const seeds = parseSeedCounts(LISTINGS.shots_noise.output)
    expect(seeds.map((r) => r.seed)).toEqual([1, 2, 3])
    for (const { count } of seeds) expect(Math.abs(count - 500)).toBeLessThanOrEqual(2 * countSpread(0.5, 1000))
  })
})
