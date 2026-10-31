import { describe, it, expect } from 'vitest'
import { simulate } from '../quantum/simulator.js'
import {
  run, expZ, output, shiftGradient, finiteGradient, initTheta, paramCount, runsPerStep,
  fitModel, fitData, fitRun, frequencyAmplitudes, FIT,
  classifierModel, classifierRun, circleData, CIRCLE_R, mlpParamCount,
  isingHamiltonian, symmetricEigen, isingGround, endCorrelator, qcnnModel, qcnnRun, correlatorRule, QCNN_TEST_H,
  qrnnTrace, qrnnTraceCircuit, plateauPoint, PLATEAU_NS,
} from './qnn.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

// The same circuit on lib/quantum/simulator.js, for the cross-check.
function toSim(model, theta, input) {
  return {
    numQubits: model.n,
    gates: model.ops.map((op, i) => {
      if (op.g === 'cx') return { id: `g${i}`, type: 'CX', targets: [op.t], controls: [op.q], column: i }
      if (op.g === 'cz') return { id: `g${i}`, type: 'CZ', targets: [op.t], controls: [op.q], column: i }
      let a = 0
      if (op.p != null) a += theta[op.p]
      if (op.x != null) a += (op.k ?? 1) * input[op.x]
      return { id: `g${i}`, type: op.g.toUpperCase(), targets: [op.q], params: [a], column: i }
    }),
  }
}

describe('the engine', () => {
  it('agrees with lib/quantum/simulator.js on single-qubit expectation values', () => {
    for (const [model, input] of [[fitModel(2), [0.7]], [classifierModel(2), [0.3, -0.6]], [qcnnModel(), []]]) {
      const theta = initTheta(paramCount(model.ops), 9)
      const s = run(model.n, model.ops, theta, input)
      const sim = simulate(toSim(model, theta, input), { lean: true })
      for (let q = 0; q < model.n; q += 1) close(expZ(s, [q]), sim.reducedStates[q].z, 9)
    }
  })

  it('stays normalised', () => {
    const m = classifierModel(3)
    const s = run(2, m.ops, initTheta(18, 4), [0.2, 0.9])
    let norm = 0
    for (let i = 0; i < 4; i += 1) norm += s.re[i] ** 2 + s.im[i] ** 2
    close(norm, 1, 12)
  })

  it('gives cos θ cos x for RX(x) then RY(θ) on |0⟩ (Fig. 1)', () => {
    const m = { n: 1, ops: [{ g: 'rx', q: 0, x: 0 }, { g: 'ry', q: 0, p: 0 }], readout: [0] }
    for (const [t, x] of [[0.3, 1.1], [0.6435, -2], [2.5, 0.4]]) close(output(m, [t], [x]), Math.cos(t) * Math.cos(x))
    expect(Math.acos(0.8)).toBeCloseTo(0.644, 3)
    close(output(m, [Math.PI / 2], [0.9]), 0)
  })
})

describe('the parameter-shift rule', () => {
  it('matches finite differences on every model, including shared angles', () => {
    for (const [model, input, init] of [
      [fitModel(3), [0.4], null],
      [classifierModel(2), [0.5, -0.2], null],
      [qcnnModel(), [], isingGround(0.7).state],
    ]) {
      const theta = initTheta(paramCount(model.ops), 6)
      const a = shiftGradient(model, theta, input, init)
      const b = finiteGradient(model, theta, input, init)
      a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 6))
    }
  })

  it('is exact for cos θ: −0.597 at θ = 0.64 (Fig. 3)', () => {
    const shift = (Math.cos(0.64 + Math.PI / 2) - Math.cos(0.64 - Math.PI / 2)) / 2
    close(shift, -Math.sin(0.64), 12)
    expect(shift).toBeCloseTo(-0.597, 3)
  })

  it('costs 2 runs per angle per point', () => {
    expect(runsPerStep(fitModel(1), 16)).toBe(192)
    expect(runsPerStep(fitModel(2), 16)).toBe(288)
    expect(runsPerStep(classifierModel(3), 40)).toBe(1440)
    expect(1440 * 120).toBe(172800)
  })
})

describe('fitting with re-uploads (Fig. 2)', () => {
  it('has 3(L + 1) angles', () => {
    expect([1, 2, 3].map((L) => paramCount(fitModel(L).ops))).toEqual([6, 9, 12])
  })

  it('never holds a frequency above L, at any angles', () => {
    for (const L of [1, 2, 3]) {
      const m = fitModel(L)
      const theta = initTheta(paramCount(m.ops), 21 + L)
      const amps = frequencyAmplitudes((x) => output(m, theta, [x]), 5)
      for (let w = L + 1; w <= 5; w += 1) expect(amps[w]).toBeLessThan(1e-12)
    }
  })

  it('reaches the numbers the chapter quotes', () => {
    const f3 = (v) => Number(v.toFixed(3))
    expect(f3(fitRun(1, 1).loss.at(-1))).toBe(0)
    const k2L1 = fitRun(2, 1)
    expect(f3(k2L1.loss.at(-1))).toBe(0.32)
    k2L1.amps.forEach((a) => expect(a).toBeLessThan(5e-4))
    const k2L2 = fitRun(2, 2)
    expect(f3(k2L2.loss.at(-1))).toBe(0)
    expect(f3(k2L2.amps[2])).toBe(0.8)
    expect(f3(fitRun(2, 2, 25).loss.at(-1))).toBe(0.003)
    expect(f3(fitRun(3, 2).loss.at(-1))).toBe(0.32)
    expect(f3(fitRun(3, 3).loss.at(-1))).toBe(0)
    expect(f3(fitRun(3, 3).amps[3])).toBe(0.786)
    // The mean of (0.8 cos 2x)² over the 16 points is exactly 0.32.
    const d = fitData(2, FIT.N)
    close(d.reduce((s, p) => s + p.y * p.y, 0) / d.length, 0.32, 12)
  })
})

describe('the classifier and its baseline (Fig. 4)', () => {
  it('builds the circle so it holds half the square', () => {
    close(Math.PI * CIRCLE_R * CIRCLE_R, 2, 12)
    expect(circleData(40, 11).filter((d) => d.y > 0)).toHaveLength(25)
    expect(circleData(200, 12).filter((d) => d.y > 0)).toHaveLength(104)
  })

  it('reaches a tie at matched size', () => {
    const r = classifierRun(3, 4)
    expect(r.qnn.params).toBe(18)
    expect(r.mlp.params).toBe(17)
    expect(mlpParamCount(4)).toBe(17)
    expect(r.qnn.train).toBe(1)
    expect(r.qnn.test).toBeCloseTo(0.89, 9)
    expect(r.mlp.train).toBeCloseTo(0.875, 9)
    expect(r.mlp.test).toBeCloseTo(0.91, 9)
    expect(r.qnn.runs).toBe(1440)
    expect(Math.sqrt(0.9 * 0.1 / 200)).toBeCloseTo(0.021, 3)
    expect(Math.sqrt(0.91 * 0.09 / 200)).toBeCloseTo(0.020, 3)
  }, 30000)

  it('is too small at one layer, on both sides', () => {
    const r = classifierRun(1, 2)
    expect(r.qnn.params).toBe(6)
    expect(r.mlp.params).toBe(9)
    expect(r.qnn.test).toBeCloseTo(0.755, 9)
    expect(r.mlp.test).toBeCloseTo(0.79, 9)
    expect(Math.sqrt(0.77 * 0.23 / 200)).toBeCloseTo(0.03, 2)
  }, 30000)
})

describe('the QCNN on the Ising chain (Fig. 5)', () => {
  it('diagonalises the chain correctly', () => {
    const H = isingHamiltonian(4, 0.5)
    const { values, vectors } = symmetricEigen(H)
    const v = vectors[0]
    const Hv = H.map((row) => row.reduce((s, a, j) => s + a * v[j], 0))
    Hv.forEach((x, i) => expect(x).toBeCloseTo(values[0] * v[i], 9))
    // h = 0: the two aligned states, energy −3, degenerate.
    const zero = symmetricEigen(isingHamiltonian(4, 0)).values
    close(zero[0], -3, 9)
    close(zero[1], -3, 9)
    expect(isingGround(0.2).gap).toBeCloseTo(0.0031, 4)
  })

  it('reaches the numbers the chapter quotes', () => {
    const q = qcnnRun()
    expect(q.params).toBe(14)
    expect(q.train).toBe(1)
    expect(QCNN_TEST_H.filter((h) => Math.abs(h - 1) > 1e-9)).toHaveLength(19)
    expect(q.test).toBeCloseTo(18 / 19, 9)
    expect(q.crossing).toBeCloseTo(0.81, 2)
    expect(q.f(0.9)).toBeLessThan(0)
    const r = correlatorRule()
    expect(r.threshold).toBeCloseTo(0.257, 3)
    expect(r.test).toBe(1)
    expect(r.crossing).toBeCloseTo(0.95, 2)
    expect(endCorrelator(0.2)).toBeCloseTo(0.957, 3)
    // Sharing saves 6 of 20 angles.
    expect(4 + 4 + 4 + 2 + 2 + 4).toBe(20)
  }, 30000)
})

describe('the QRNN cell (Fig. 6)', () => {
  it('runs on the engine exactly as cos(kα)', () => {
    const bits = [1, 0, 1, 1, 0, 1]
    for (const a of [Math.PI, Math.PI / 2, Math.PI / 4, 0.3]) {
      qrnnTraceCircuit(bits, a).forEach((v, i) => close(v, qrnnTrace(bits, a)[i], 9))
    }
    expect(qrnnTrace(bits, Math.PI).map((v) => Math.round(v))).toEqual([-1, -1, 1, -1, -1, 1])
    expect(qrnnTrace(bits, Math.PI / 4).map((v) => Number(v.toFixed(2)))).toEqual([0.71, 0.71, 0, -0.71, -0.71, -1])
    expect(qrnnTrace([1, 0, 1, 1], Math.PI / 2).map((v) => Number(v.toFixed(2)) + 0)).toEqual([0, 0, -1, 0])
    expect(Math.round(qrnnTrace([1, 1, 0, 1], Math.PI)[3])).toBe(-1)
  })
})

describe('trainability (Fig. 7)', () => {
  it('reaches the numbers the chapter quotes', () => {
    const v = (n, d, c) => Number(plateauPoint(n, d, c).toFixed(4))
    expect(v(2, 'deep', 'global')).toBe(0.2771)
    expect(v(6, 'deep', 'global')).toBe(0.0158)
    expect(v(2, 'deep', 'local')).toBe(0.254)
    expect(v(6, 'deep', 'local')).toBe(0.0691)
    expect(v(2, 'shallow', 'local')).toBe(0.3448)
    expect(v(6, 'shallow', 'local')).toBe(0.3804)
    expect(plateauPoint(2, 'deep', 'global') / plateauPoint(6, 'deep', 'global')).toBeCloseTo(17.5, 1)
    expect(plateauPoint(6, 'deep', 'global') / plateauPoint(2, 'deep', 'global')).toBeCloseTo(0.057, 3)
    // Deep and global falls at every step.
    const deep = PLATEAU_NS.map((n) => plateauPoint(n, 'deep', 'global'))
    for (let i = 1; i < deep.length; i += 1) expect(deep[i]).toBeLessThan(deep[i - 1])
    // Shots for a tenth of the gradient's spread: about 3,150 at 6 qubits and 180 at 2.
    expect(1 / (2 * (Math.sqrt(0.0158) / 10) ** 2)).toBeCloseTo(3165, -2)
    expect(Math.round(1 / (2 * 0.0126 ** 2))).toBe(3149)
    expect(Math.round(1 / (2 * (Math.sqrt(0.2771) / 10) ** 2))).toBe(180)
  })
})
