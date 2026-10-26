import { describe, it, expect } from 'vitest'
import {
  GATES, GATE_345, ONE_QUBIT_PRESETS, rz, ry, rotation, axisOf, zyz, fromZyz, euler, equalUpToPhase, globalPhase,
  phaseDistance, nativeSequence, rzSxForm, sequenceMatrix, pulseCount, ionForm, ionFormMatrix, cis, cscaleMat,
  matMul, kron, dagger, identity, maxDiff, CNOT, CZ, SWAP, ISWAP, SQRT_SWAP, ECR, MS, CH, TOFFOLI, controlled,
  circuitMatrix, cnotOn, CZ_CIRCUIT, SWAP_CIRCUIT, TOFFOLI_CIRCUIT, controlledCircuit, CH_ONE_CNOT, CONSTRUCTIONS,
  verifyConstruction, gateCounts, cnotCount, unitaryParameters, twoQubitGateLowerBound, cnotLowerBound,
  qftTwoQubitGates, SK_EXPONENT, rossSelingerT, searchHT, wordMatrix, rad, deg, wrap, fmtDeg, fmtSequence, eulerPath,
} from './decompose.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

// A seeded random one-qubit unitary: a random rotation with a random phase.
function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6D2B79F5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const randomU = (r) => cscaleMat(rotation(2 * Math.PI * r(), axisOf(Math.PI * r(), 2 * Math.PI * r())), cis(2 * Math.PI * r()))

describe('one-qubit gates', () => {
  it('sx squares to X and is unitary', () => {
    expect(maxDiff(matMul(GATES.SX, GATES.SX), GATES.X)).toBeLessThan(1e-12)
    expect(maxDiff(matMul(dagger(GATES.SX), GATES.SX), identity(2))).toBeLessThan(1e-12)
    expect(maxDiff(matMul(dagger(GATE_345), GATE_345), identity(2))).toBeLessThan(1e-12)
  })

  it('ZYZ rebuilds every preset and a hundred random gates exactly', () => {
    for (const p of ONE_QUBIT_PRESETS) expect(maxDiff(fromZyz(zyz(p.U)), p.U)).toBeLessThan(1e-12)
    const r = rng(7)
    for (let k = 0; k < 100; k++) {
      const U = randomU(r)
      expect(maxDiff(fromZyz(zyz(U)), U)).toBeLessThan(1e-10)
    }
  })

  it('H = e^{iπ/2} Rz(0) Ry(π/2) Rz(π)', () => {
    const a = zyz(GATES.H)
    close(a.alpha, Math.PI / 2)
    close(a.beta, 0)
    close(a.gamma, Math.PI / 2)
    close(Math.abs(a.delta), Math.PI)
    expect(maxDiff(cscaleMat(matMul(ry(Math.PI / 2), rz(Math.PI)), cis(Math.PI / 2)), GATES.H)).toBeLessThan(1e-12)
  })

  it('the (3, 4, 5) gate is e^{iπ/4} Rz(π/2) Ry(106.26°)', () => {
    const a = zyz(GATE_345)
    close(a.alpha, Math.PI / 4)
    close(a.beta, Math.PI / 2)
    close(deg(a.gamma), 106.26, 2)
    close(a.gamma, 2 * Math.atan2(4, 3))
    close(a.delta, 0)
  })

  it('T = e^{iπ/8} Rz(π/4)', () => {
    const a = zyz(GATES.T)
    close(a.gamma, 0)
    close(a.beta + a.delta, Math.PI / 4)
    close(a.alpha, Math.PI / 8)
  })

  it('equality up to phase ignores the phase and nothing else', () => {
    expect(equalUpToPhase(cscaleMat(GATES.H, cis(1.3)), GATES.H)).toBe(true)
    expect(equalUpToPhase(GATES.S, GATES.T)).toBe(false)
    close(globalPhase(cscaleMat(GATES.H, cis(0.7)), GATES.H).phi, 0.7)
    close(phaseDistance(cscaleMat(GATES.T, cis(2)), GATES.T), 0)
    // The closed form agrees with a direct minimisation over the phase.
    const U = rz(0.4)
    const V = GATES.T
    let best = Infinity
    for (let k = 0; k < 20000; k++) {
      const D = cscaleMat(V, cis((2 * Math.PI * k) / 20000))
      // ‖U − D‖ for diagonal matrices is the largest entry difference.
      const m = Math.max(...[0, 1].map((i) => Math.hypot(U[i][i][0] - D[i][i][0], U[i][i][1] - D[i][i][1])))
      best = Math.min(best, m)
    }
    expect(phaseDistance(U, V)).toBeCloseTo(best, 4)
  })

  it('the Bloch path of H takes |+⟩ to |0⟩', () => {
    const arcs = eulerPath([1, 0, 0], zyz(GATES.H))
    const end = arcs[2][arcs[2].length - 1]
    close(end[0], 0)
    close(end[2], 1)
  })
})

describe('native sequences', () => {
  it('H = e^{iπ/4} rz(π/2) sx rz(π/2): one pulse', () => {
    const seq = nativeSequence(GATES.H)
    expect(fmtSequence(seq)).toBe('rz(90.0°) sx rz(90.0°)')
    expect(pulseCount(seq)).toBe(1)
    const { phi, diff } = globalPhase(GATES.H, sequenceMatrix(seq))
    expect(diff).toBeLessThan(1e-12)
    close(phi, Math.PI / 4)
  })

  it('T and S cost no pulse, the (3, 4, 5) gate two, X one x', () => {
    expect(fmtSequence(nativeSequence(GATES.T))).toBe('rz(45.0°)')
    expect(pulseCount(nativeSequence(GATES.S))).toBe(0)
    expect(pulseCount(nativeSequence(GATE_345))).toBe(2)
    expect(nativeSequence(GATES.X).map((s) => s.g)).toEqual(['rz', 'x', 'rz'])
  })

  it('the five-gate form of the (3, 4, 5) gate is rz(0) sx rz(−73.74°) sx rz(−90°)', () => {
    const five = rzSxForm(GATE_345)
    close(five[0].t, 0)
    close(deg(five[2].t), -73.74, 2)
    close(deg(five[4].t), -90)
    expect(fmtSequence(five)).toBe('rz(0.0°) sx rz(−73.7°) sx rz(−90.0°)')
  })

  it('rz sx rz sx rz and the ion form rebuild every preset and random gates', () => {
    const r = rng(11)
    const gates = [...ONE_QUBIT_PRESETS.map((p) => p.U), ...Array.from({ length: 50 }, () => randomU(r))]
    for (const U of gates) {
      expect(globalPhase(U, sequenceMatrix(rzSxForm(U))).diff).toBeLessThan(1e-10)
      expect(globalPhase(U, sequenceMatrix(nativeSequence(U))).diff).toBeLessThan(1e-10)
      expect(globalPhase(U, ionFormMatrix(ionForm(U))).diff).toBeLessThan(1e-10)
    }
  })

  it('H on an ion is R(π/2, −π/2) then a virtual Rz(π)', () => {
    const f = ionForm(GATES.H)
    close(f.theta, Math.PI / 2)
    close(f.phi, -Math.PI / 2)
    close(Math.abs(f.z), Math.PI)
  })
})

describe('two and three qubits', () => {
  it('CZ, SWAP, controlled-S, controlled-H and the Toffoli are built exactly', () => {
    expect(maxDiff(circuitMatrix(2, CZ_CIRCUIT), CZ)).toBeLessThan(1e-12)
    expect(maxDiff(circuitMatrix(2, SWAP_CIRCUIT), SWAP)).toBeLessThan(1e-12)
    expect(maxDiff(circuitMatrix(2, CH_ONE_CNOT), CH)).toBeLessThan(1e-12)
    expect(maxDiff(circuitMatrix(3, TOFFOLI_CIRCUIT), TOFFOLI)).toBeLessThan(1e-12)
    for (const c of CONSTRUCTIONS) expect(verifyConstruction(c).ok).toBe(true)
  })

  it('the ABC construction makes controlled-U for random U with two CNOTs', () => {
    const r = rng(3)
    for (let k = 0; k < 30; k++) {
      const U = randomU(r)
      const { gates } = controlledCircuit(U)
      expect(gateCounts(gates).cnot).toBe(2)
      expect(maxDiff(circuitMatrix(2, gates), controlled(U))).toBeLessThan(1e-10)
    }
  })

  it('controlled-S by ABC: A = Rz(π/2), B = C = Rz(−π/4), P(π/4) on the control', () => {
    const { parts } = controlledCircuit(GATES.S)
    expect(maxDiff(parts.A, rz(Math.PI / 2))).toBeLessThan(1e-12)
    expect(maxDiff(parts.B, rz(-Math.PI / 4))).toBeLessThan(1e-12)
    expect(maxDiff(parts.C, rz(-Math.PI / 4))).toBeLessThan(1e-12)
    close(parts.alpha, Math.PI / 4)
    expect(gateCounts(controlledCircuit(GATES.S).gates)).toEqual({ cnot: 2, t: 0, oneQubit: 4, total: 6 })
  })

  it('the Toffoli has 6 CNOTs, 7 T or T† and 15 gates', () => {
    expect(gateCounts(TOFFOLI_CIRCUIT)).toEqual({ cnot: 6, t: 7, oneQubit: 9, total: 15 })
    expect(verifyConstruction(CONSTRUCTIONS.find((c) => c.id === 'toffoli')).phase).toBeCloseTo(0, 12)
  })

  it('H on both sides reverses a CNOT', () => {
    const HH = kron(GATES.H, GATES.H)
    expect(maxDiff(matMul(HH, matMul(CNOT, HH)), cnotOn(1, 0, 2))).toBeLessThan(1e-12)
  })

  it('T† = S† T', () => {
    expect(maxDiff(GATES.Tdg, matMul(GATES.Sdg, GATES.T))).toBeLessThan(1e-12)
  })
})

describe('the CNOT count test', () => {
  it('sorts the presets: CNOT, CZ, ECR, MS, CH need 1; iSWAP 2; SWAP and √SWAP 3', () => {
    expect(cnotCount(kron(GATES.H, GATES.T))).toBe(0)
    for (const U of [CNOT, CZ, ECR, MS, CH]) expect(cnotCount(U)).toBe(1)
    expect(cnotCount(ISWAP)).toBe(2)
    expect(cnotCount(controlled(GATES.S))).toBe(2)
    expect(cnotCount(SWAP)).toBe(3)
    expect(cnotCount(SQRT_SWAP)).toBe(3)
  })

  it('finds k for random circuits built with exactly k CNOTs', () => {
    const r = rng(5)
    const layer = () => kron(randomU(r), randomU(r))
    for (let trial = 0; trial < 20; trial++) {
      for (const k of [0, 1, 2, 3]) {
        let U = layer()
        for (let j = 0; j < k; j++) U = matMul(layer(), matMul(CNOT, U))
        expect(cnotCount(U)).toBe(k)
      }
    }
  })
})

describe('counting', () => {
  it('4^n − 1 parameters and the lower bounds', () => {
    expect(unitaryParameters(1)).toBe(3)
    expect(unitaryParameters(2)).toBe(15)
    expect(unitaryParameters(3)).toBe(63)
    expect(unitaryParameters(10)).toBe(1048575)
    expect(twoQubitGateLowerBound(10)).toBe(69905)
    expect(cnotLowerBound(2)).toBe(3)
    expect(cnotLowerBound(3)).toBe(14)
    expect(cnotLowerBound(10)).toBe(262137)
    expect(qftTwoQubitGates(10)).toBe(45)
  })
})

describe('finite gate sets', () => {
  it('Solovay-Kitaev exponent 3.97, Ross-Selinger about 100 T at 10⁻¹⁰', () => {
    expect(SK_EXPONENT).toBeCloseTo(3.97, 2)
    expect(rossSelingerT(1e-10)).toBeCloseTo(99.7, 1)
    expect(Math.log2(1e10)).toBeCloseTo(33.2, 1)
    expect(Math.log2(1e10) ** SK_EXPONENT / 1e6).toBeCloseTo(1.1, 1)
  })

  it('brute force for Rz(22.5°): nothing beats the empty word up to 10; 0.158 at 11; 0.056 at 19', () => {
    const rows = searchHT(rz(rad(22.5)), 20)
    expect(rows[10].err).toBeCloseTo(0.196, 3)
    expect(rows[10].word).toBe('')
    expect(rows[11].err).toBeCloseTo(0.158, 3)
    expect(rows[11].tCount).toBe(6)
    expect(rows[19].err).toBeCloseTo(0.056, 3)
    expect(rows[19].tCount).toBe(11)
    expect(rows[20].tried).toBe(15309)
    expect(phaseDistance(rz(rad(22.5)), wordMatrix(rows[19].word))).toBeCloseTo(rows[19].err, 12)
  })

  it('Rz(45°) is the one-letter word T', () => {
    const rows = searchHT(rz(rad(45)), 5)
    expect(rows[5].word).toBe('T')
    expect(rows[5].err).toBeLessThan(1e-7)
  })

  it('the cached word list gives the same answer whatever length was searched first', () => {
    const target = rz(rad(30))
    const short = searchHT(target, 9)
    const long = searchHT(target, 20)
    expect(searchHT(target, 9)).toEqual(short)
    expect(long.slice(0, 10)).toEqual(short)
  })
})

describe('formatting', () => {
  it('wraps and prints angles with the minus sign', () => {
    close(wrap(3 * Math.PI), Math.PI)
    close(wrap(-Math.PI), Math.PI)
    expect(fmtDeg(-Math.PI / 2)).toBe('−90.0°')
    expect(fmtDeg(1e-12)).toBe('0.0°')
    expect(maxDiff(euler(0, 0, 0), identity(2))).toBe(0)
  })
})
