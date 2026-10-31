/**
 * Quantum neural networks: the teaching module behind the last lesson of the
 * Classical and Quantum-Assisted Machine Learning elective.
 *
 * A small statevector engine of its own (Pauli rotations, CNOT and CZ on up
 * to eight qubits), fast enough to train in the browser, cross-checked
 * against lib/quantum/simulator.js in the test. On it:
 *
 *  - a one-qubit re-uploading model for fitting a function of x, its
 *    parameter-shift gradient, training, and the Fourier view of what it can
 *    represent (Schuld, Sweke and Meyer 2021);
 *  - a two-qubit re-uploading classifier on a 2D dataset, beside a classical
 *    multilayer perceptron of about the same size trained the same way;
 *  - a four-qubit QCNN trained to tell the two phases of the transverse-field
 *    Ising chain apart, beside a one-number classical rule;
 *  - a QRNN cell as a sketch: one memory qubit turned by each input;
 *  - gradient variance against qubit number for random circuits, global and
 *    local costs (McClean et al. 2018, Cerezo et al. 2021).
 *
 * Every number the chapter, its figures, the lab and the quiz quote comes
 * from here, and QuantumNeuralNetworksChapter.test.jsx pins them.
 */
import { seededRng } from '../quantum/densityMatrix.js'

export { seededRng }

const HALF_PI = Math.PI / 2

// ── the engine ──────────────────────────────────────────────────────────────
//
// A state is { n, re, im } with bit q of the index holding qubit q, the same
// little-endian order as lib/quantum/simulator.js. An op is
//   { g: 'rx' | 'ry' | 'rz', q, p?, x?, k? }  a rotation whose angle is
//        theta[p] (if p is set) plus k * input[x] (if x is set), or
//   { g: 'cx', q: control, t: target } / { g: 'cz', q, t }.

export function zeroState(n) {
  const re = new Float64Array(1 << n)
  re[0] = 1
  return { n, re, im: new Float64Array(1 << n) }
}

/** A state from a real amplitude vector (the Ising ground states). */
export function realState(amps) {
  const n = Math.round(Math.log2(amps.length))
  return { n, re: Float64Array.from(amps), im: new Float64Array(amps.length) }
}

function rot(s, g, q, a) {
  const c = Math.cos(a / 2)
  const sn = Math.sin(a / 2)
  const bit = 1 << q
  const { re, im } = s
  for (let i = 0; i < re.length; i += 1) {
    if (i & bit) continue
    const j = i | bit
    const ar = re[i], ai = im[i], br = re[j], bi = im[j]
    if (g === 'ry') {
      re[i] = c * ar - sn * br; im[i] = c * ai - sn * bi
      re[j] = sn * ar + c * br; im[j] = sn * ai + c * bi
    } else if (g === 'rx') {
      // [[c, −i s], [−i s, c]]
      re[i] = c * ar + sn * bi; im[i] = c * ai - sn * br
      re[j] = sn * ai + c * br; im[j] = -sn * ar + c * bi
    } else {
      // rz: diag(e^(−ia/2), e^(ia/2))
      re[i] = c * ar + sn * ai; im[i] = c * ai - sn * ar
      re[j] = c * br - sn * bi; im[j] = c * bi + sn * br
    }
  }
}

function cx(s, c, t) {
  const cb = 1 << c
  const tb = 1 << t
  const { re, im } = s
  for (let i = 0; i < re.length; i += 1) {
    if (!(i & cb) || (i & tb)) continue
    const j = i | tb
    let tmp = re[i]; re[i] = re[j]; re[j] = tmp
    tmp = im[i]; im[i] = im[j]; im[j] = tmp
  }
}

function cz(s, a, b) {
  const m = (1 << a) | (1 << b)
  for (let i = 0; i < s.re.length; i += 1) {
    if ((i & m) === m) { s.re[i] = -s.re[i]; s.im[i] = -s.im[i] }
  }
}

/**
 * Run `ops` on a copy of `init` (default |0...0⟩). `shift` = [opIndex, δ]
 * adds δ to one op's angle, which is how the parameter-shift rule is run.
 */
export function run(n, ops, theta = [], input = [], init = null, shift = null) {
  const s = init ? { n, re: Float64Array.from(init.re), im: Float64Array.from(init.im) } : zeroState(n)
  for (let o = 0; o < ops.length; o += 1) {
    const op = ops[o]
    if (op.g === 'cx') cx(s, op.q, op.t)
    else if (op.g === 'cz') cz(s, op.q, op.t)
    else {
      let a = 0
      if (op.p != null) a += theta[op.p]
      if (op.x != null) a += (op.k ?? 1) * input[op.x]
      if (shift && shift[0] === o) a += shift[1]
      rot(s, op.g, op.q, a)
    }
  }
  return s
}

/** ⟨Z_q1 Z_q2 ...⟩ for the listed qubits. */
export function expZ(s, qubits) {
  let mask = 0
  for (const q of qubits) mask |= 1 << q
  let v = 0
  for (let i = 0; i < s.re.length; i += 1) {
    const p = s.re[i] * s.re[i] + s.im[i] * s.im[i]
    let b = i & mask
    let par = 0
    while (b) { par ^= 1; b &= b - 1 }
    v += par ? -p : p
  }
  return v
}

/** How many trainable angles a list of ops uses. */
export const paramCount = (ops) => ops.reduce((m, op) => (op.p != null ? Math.max(m, op.p + 1) : m), 0)

/** Model output: ⟨Z...⟩ on `readout` after running the circuit. */
export function output(model, theta, input, init = null, shift = null) {
  return expZ(run(model.n, model.ops, theta, input, init, shift), model.readout)
}

/**
 * The parameter-shift gradient of the output with respect to every angle.
 * Each rotation's derivative is [f(+π/2) − f(−π/2)] / 2; a shared angle
 * sums over every op that uses it. Two circuit runs per op.
 */
export function shiftGradient(model, theta, input, init = null) {
  const g = new Array(theta.length).fill(0)
  model.ops.forEach((op, o) => {
    if (op.p == null) return
    const plus = output(model, theta, input, init, [o, HALF_PI])
    const minus = output(model, theta, input, init, [o, -HALF_PI])
    g[op.p] += (plus - minus) / 2
  })
  return g
}

/** Central finite differences, to check the shift rule against. */
export function finiteGradient(model, theta, input, init = null, h = 1e-5) {
  return theta.map((_, p) => {
    const up = theta.slice(); up[p] += h
    const dn = theta.slice(); dn[p] -= h
    return (output(model, up, input, init) - output(model, dn, input, init)) / (2 * h)
  })
}

/** Circuit runs one gradient step costs: 2 per rotation per data point. */
export function runsPerStep(model, points) {
  return 2 * model.ops.filter((op) => op.p != null).length * points
}

/** Initial angles, uniform in [−π, π), from a seed. */
export function initTheta(count, seed) {
  const rng = seededRng(seed)
  return Array.from({ length: count }, () => (rng() * 2 - 1) * Math.PI)
}

/**
 * Full-batch gradient descent on the mean squared error between the model
 * output and the label. `data` is [{ input, init?, y }]. Returns the final
 * angles and the loss after every step (index 0 is before training).
 */
export function train(model, data, { steps, lr, seed = 1, theta0 = null }) {
  let theta = theta0 ? theta0.slice() : initTheta(paramCount(model.ops), seed)
  const loss = [mse(model, theta, data)]
  for (let s = 0; s < steps; s += 1) {
    const grad = new Array(theta.length).fill(0)
    for (const d of data) {
      const f = output(model, theta, d.input, d.init)
      const g = shiftGradient(model, theta, d.input, d.init)
      for (let p = 0; p < theta.length; p += 1) grad[p] += (2 * (f - d.y) * g[p]) / data.length
    }
    theta = theta.map((t, p) => t - lr * grad[p])
    loss.push(mse(model, theta, data))
  }
  return { theta, loss }
}

export function mse(model, theta, data) {
  let e = 0
  for (const d of data) e += (output(model, theta, d.input, d.init) - d.y) ** 2
  return e / data.length
}

/** Fraction of points whose output has the sign of the label. */
export function accuracy(model, theta, data) {
  let ok = 0
  for (const d of data) if (Math.sign(output(model, theta, d.input, d.init)) === Math.sign(d.y)) ok += 1
  return ok / data.length
}

// ── 1. fitting a function of x with a one-qubit model ───────────────────────

/**
 * |0⟩, then a trainable rotation W, then L times: encode RX(x), rotate W.
 * W = RY · RZ · RY, so every layer has 3 angles and the model has 3(L + 1).
 */
export function fitModel(L) {
  const ops = []
  let p = 0
  const W = () => { ops.push({ g: 'ry', q: 0, p: p++ }, { g: 'rz', q: 0, p: p++ }, { g: 'ry', q: 0, p: p++ }) }
  W()
  for (let l = 0; l < L; l += 1) {
    ops.push({ g: 'rx', q: 0, x: 0 })
    W()
  }
  return { n: 1, ops, readout: [0] }
}

/** The targets the fitting bench offers: a cosine of frequency k. */
export const FIT_AMPLITUDE = 0.8
export const fitTarget = (k) => (x) => FIT_AMPLITUDE * Math.cos(k * x)

/** N evenly spaced inputs on [−π, π). */
export function fitData(k, N = 16) {
  const t = fitTarget(k)
  return Array.from({ length: N }, (_, i) => {
    const x = -Math.PI + (2 * Math.PI * i) / N
    return { input: [x], y: t(x) }
  })
}

/**
 * Amplitude of each frequency ω = 0..maxW in f(x), sampled over one period:
 * f(x) = a0 + Σ aω cos(ωx + φω). aω = 2|cω| for ω ≥ 1.
 */
export function frequencyAmplitudes(f, maxW = 4, M = 64) {
  const out = []
  for (let w = 0; w <= maxW; w += 1) {
    let cr = 0
    let ci = 0
    for (let j = 0; j < M; j += 1) {
      const x = (2 * Math.PI * j) / M
      const v = f(x)
      cr += v * Math.cos(w * x)
      ci -= v * Math.sin(w * x)
    }
    const mag = Math.hypot(cr, ci) / M
    out.push(w === 0 ? mag : 2 * mag)
  }
  return out
}

/** The defaults the chapter and the fitting bench share. */
export const FIT = { N: 16, steps: 150, lr: 0.3, seed: 3 }

const fitCache = new Map()
/** Train the L-layer model on cos(kx) with the shared defaults (cached). */
export function fitRun(k, L, steps = FIT.steps, seed = FIT.seed) {
  const key = `${k}|${L}|${steps}|${seed}`
  if (!fitCache.has(key)) {
    const model = fitModel(L)
    const r = train(model, fitData(k, FIT.N), { steps, lr: FIT.lr, seed })
    const f = (x) => output(model, r.theta, [x])
    fitCache.set(key, { model, ...r, f, params: paramCount(model.ops), amps: frequencyAmplitudes(f) })
  }
  return fitCache.get(key)
}

// ── 2. a two-qubit classifier, and a classical network beside it ─────────────

/** Points uniform in [−1, 1]², labelled +1 inside a circle of area 2 (half the square). */
export const CIRCLE_R = Math.sqrt(2 / Math.PI)
export function circleData(N, seed) {
  const rng = seededRng(seed)
  return Array.from({ length: N }, () => {
    const a = rng() * 2 - 1
    const b = rng() * 2 - 1
    return { input: [a, b], y: a * a + b * b < CIRCLE_R * CIRCLE_R ? 1 : -1 }
  })
}

/**
 * Two qubits. Each layer: encode RY(π x1) on qubit 0 and RY(π x2) on
 * qubit 1, rotate each qubit by RY · RZ · RY, then CNOT from 0 to 1. The
 * label is read from ⟨Z0 Z1⟩: 6 angles a layer.
 */
export function classifierModel(L) {
  const ops = []
  let p = 0
  for (let l = 0; l < L; l += 1) {
    ops.push({ g: 'ry', q: 0, x: 0, k: Math.PI }, { g: 'ry', q: 1, x: 1, k: Math.PI })
    for (const q of [0, 1]) ops.push({ g: 'ry', q, p: p++ }, { g: 'rz', q, p: p++ }, { g: 'ry', q, p: p++ })
    ops.push({ g: 'cx', q: 0, t: 1 })
  }
  return { n: 2, ops, readout: [0, 1] }
}

/** The classical baseline: inputs, H tanh units, one tanh output. */
export const mlpParamCount = (H) => 2 * H + H + H + 1

export function mlpInit(H, seed) {
  const rng = seededRng(seed)
  const g = () => (rng() * 2 - 1)
  return {
    H,
    w1: Array.from({ length: H }, () => [g(), g()]),
    b1: Array.from({ length: H }, () => 0),
    w2: Array.from({ length: H }, () => g()),
    b2: 0,
  }
}

function mlpForward(m, x) {
  const h = m.w1.map((w, j) => Math.tanh(w[0] * x[0] + w[1] * x[1] + m.b1[j]))
  const z = h.reduce((s, v, j) => s + m.w2[j] * v, m.b2)
  return { h, out: Math.tanh(z) }
}

export const mlpOutput = (m, x) => mlpForward(m, x).out

/** Full-batch gradient descent on the same squared error, by backpropagation. */
export function mlpTrain(H, data, { steps, lr, seed }) {
  const m = mlpInit(H, seed)
  const loss = [mlpLoss(m, data)]
  for (let s = 0; s < steps; s += 1) {
    const gw1 = m.w1.map(() => [0, 0])
    const gb1 = m.b1.map(() => 0)
    const gw2 = m.w2.map(() => 0)
    let gb2 = 0
    for (const d of data) {
      const { h, out } = mlpForward(m, d.input)
      const dz = (2 * (out - d.y) * (1 - out * out)) / data.length
      gb2 += dz
      for (let j = 0; j < H; j += 1) {
        gw2[j] += dz * h[j]
        const dh = dz * m.w2[j] * (1 - h[j] * h[j])
        gb1[j] += dh
        gw1[j][0] += dh * d.input[0]
        gw1[j][1] += dh * d.input[1]
      }
    }
    for (let j = 0; j < H; j += 1) {
      m.w1[j][0] -= lr * gw1[j][0]; m.w1[j][1] -= lr * gw1[j][1]
      m.b1[j] -= lr * gb1[j]; m.w2[j] -= lr * gw2[j]
    }
    m.b2 -= lr * gb2
    loss.push(mlpLoss(m, data))
  }
  return { model: m, loss }
}

function mlpLoss(m, data) {
  let e = 0
  for (const d of data) e += (mlpOutput(m, d.input) - d.y) ** 2
  return e / data.length
}

export function mlpAccuracy(m, data) {
  let ok = 0
  for (const d of data) if (Math.sign(mlpOutput(m, d.input)) === Math.sign(d.y)) ok += 1
  return ok / data.length
}

/** The defaults the chapter and the classifier bench share. */
export const CLS = { train: 40, test: 200, trainSeed: 11, testSeed: 12, steps: 120, lr: 0.3, mlpLr: 0.5, seed: 5 }

const clsCache = new Map()
/** Train the L-layer QNN and an H-unit MLP on the circle data (cached). */
export function classifierRun(L, H, steps = CLS.steps) {
  const key = `${L}|${H}|${steps}`
  if (!clsCache.has(key)) {
    const trainSet = circleData(CLS.train, CLS.trainSeed)
    const testSet = circleData(CLS.test, CLS.testSeed)
    const model = classifierModel(L)
    const q = train(model, trainSet, { steps, lr: CLS.lr, seed: CLS.seed })
    const c = mlpTrain(H, trainSet, { steps, lr: CLS.mlpLr, seed: CLS.seed })
    clsCache.set(key, {
      trainSet,
      testSet,
      model,
      qnn: {
        theta: q.theta,
        loss: q.loss,
        params: paramCount(model.ops),
        train: accuracy(model, q.theta, trainSet),
        test: accuracy(model, q.theta, testSet),
        f: (x) => output(model, q.theta, x),
        runs: runsPerStep(model, CLS.train),
      },
      mlp: {
        model: c.model,
        loss: c.loss,
        params: mlpParamCount(H),
        train: mlpAccuracy(c.model, trainSet),
        test: mlpAccuracy(c.model, testSet),
        f: (x) => mlpOutput(c.model, x),
      },
    })
  }
  return clsCache.get(key)
}

// ── 3. a QCNN on the Ising chain ─────────────────────────────────────────────

/** H = −Σ Z_i Z_(i+1) − h Σ X_i on an open chain of n spins, as a real matrix. */
export function isingHamiltonian(n, h) {
  const d = 1 << n
  const H = Array.from({ length: d }, () => new Float64Array(d))
  for (let i = 0; i < d; i += 1) {
    for (let q = 0; q + 1 < n; q += 1) {
      const a = (i >> q) & 1
      const b = (i >> (q + 1)) & 1
      H[i][i] += a === b ? -1 : 1
    }
    for (let q = 0; q < n; q += 1) H[i][i ^ (1 << q)] += -h
  }
  return H
}

/** Eigenvalues and eigenvectors of a real symmetric matrix (cyclic Jacobi). */
export function symmetricEigen(Ain) {
  const n = Ain.length
  const A = Ain.map((r) => Float64Array.from(r))
  const V = Array.from({ length: n }, (_, i) => { const r = new Float64Array(n); r[i] = 1; return r })
  for (let sweep = 0; sweep < 100; sweep += 1) {
    let off = 0
    for (let p = 0; p < n; p += 1) for (let q = p + 1; q < n; q += 1) off += A[p][q] * A[p][q]
    if (off < 1e-24) break
    for (let p = 0; p < n; p += 1) {
      for (let q = p + 1; q < n; q += 1) {
        if (Math.abs(A[p][q]) < 1e-300) continue
        const th = (A[q][q] - A[p][p]) / (2 * A[p][q])
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1))
        const c = 1 / Math.sqrt(t * t + 1)
        const s = t * c
        for (let k = 0; k < n; k += 1) {
          const akp = A[k][p], akq = A[k][q]
          A[k][p] = c * akp - s * akq
          A[k][q] = s * akp + c * akq
        }
        for (let k = 0; k < n; k += 1) {
          const apk = A[p][k], aqk = A[q][k]
          A[p][k] = c * apk - s * aqk
          A[q][k] = s * apk + c * aqk
        }
        for (let k = 0; k < n; k += 1) {
          const vkp = V[k][p], vkq = V[k][q]
          V[k][p] = c * vkp - s * vkq
          V[k][q] = s * vkp + c * vkq
        }
      }
    }
  }
  const order = [...A.keys()].sort((a, b) => A[a][a] - A[b][b])
  return { values: order.map((i) => A[i][i]), vectors: order.map((i) => V.map((r) => r[i])) }
}

export const QCNN_N = 4

const groundCache = new Map()
/** The ground state of the four-spin chain at field h, and its energy and gap. */
export function isingGround(h) {
  const key = h.toFixed(6)
  if (!groundCache.has(key)) {
    const { values, vectors } = symmetricEigen(isingHamiltonian(QCNN_N, h))
    groundCache.set(key, { energy: values[0], gap: values[1] - values[0], amps: vectors[0], state: realState(vectors[0]) })
  }
  return groundCache.get(key)
}

/** The end-to-end correlator ⟨Z0 Z3⟩ in the ground state at field h. */
export const endCorrelator = (h) => expZ(isingGround(h).state, [0, QCNN_N - 1])

/**
 * The QCNN. A convolution block C on two qubits (a, b): RY on each, CNOT a to
 * b, RY on each, 4 angles. A pooling block P (source to sink): RY on the
 * source, CNOT source to sink, RY on the sink, 2 angles; the source is then
 * never used again, which is what discarding it means.
 *
 * Layer 1: C on (0, 1) and (2, 3) with the same angles, then C on (1, 2).
 * Pool: P from 0 into 1 and from 3 into 2, same angles. Layer 2: C on
 * (1, 2). Read ⟨Z2⟩. 14 angles; the shared angles are the "convolution".
 */
export function qcnnModel() {
  const ops = []
  const C = (a, b, p0) => {
    ops.push({ g: 'ry', q: a, p: p0 }, { g: 'ry', q: b, p: p0 + 1 }, { g: 'cx', q: a, t: b },
      { g: 'ry', q: a, p: p0 + 2 }, { g: 'ry', q: b, p: p0 + 3 })
  }
  const P = (src, sink, p0) => {
    ops.push({ g: 'ry', q: src, p: p0 }, { g: 'cx', q: src, t: sink }, { g: 'ry', q: sink, p: p0 + 1 })
  }
  C(0, 1, 0)
  C(2, 3, 0)
  C(1, 2, 4)
  P(0, 1, 8)
  P(3, 2, 8)
  C(1, 2, 10)
  return { n: QCNN_N, ops, readout: [2] }
}

/** Labelled ground states: +1 in the ordered phase (h < 1), −1 in the disordered one. */
export const QCNN_TRAIN_H = [0.2, 0.4, 0.6, 0.8, 1.2, 1.4, 1.6, 1.8]
export const QCNN_TEST_H = Array.from({ length: 20 }, (_, i) => 0.1 * (i + 1))
export const phaseLabel = (h) => (h < 1 ? 1 : -1)
export const qcnnData = (hs) => hs.map((h) => ({ input: [], init: isingGround(h).state, y: phaseLabel(h), h }))

export const QCNN = { steps: 80, lr: 0.4, seed: 2 }

let qcnnCache = null
export function qcnnRun() {
  if (!qcnnCache) {
    const model = qcnnModel()
    const trainSet = qcnnData(QCNN_TRAIN_H)
    const testSet = qcnnData(QCNN_TEST_H.filter((h) => Math.abs(h - 1) > 1e-9))
    const r = train(model, trainSet, { steps: QCNN.steps, lr: QCNN.lr, seed: QCNN.seed })
    const f = (h) => output(model, r.theta, [], isingGround(h).state)
    qcnnCache = {
      model,
      theta: r.theta,
      loss: r.loss,
      params: paramCount(model.ops),
      train: accuracy(model, r.theta, trainSet),
      test: accuracy(model, r.theta, testSet),
      f,
      crossing: bisect(f, 0.2, 1.8),
    }
  }
  return qcnnCache
}

/** The classical rule: call it ordered when ⟨Z0 Z3⟩ is above the midpoint of the training values. */
export function correlatorRule() {
  const lo = Math.min(...QCNN_TRAIN_H.filter((h) => h < 1).map(endCorrelator))
  const hi = Math.max(...QCNN_TRAIN_H.filter((h) => h > 1).map(endCorrelator))
  const threshold = (lo + hi) / 2
  const testH = QCNN_TEST_H.filter((h) => Math.abs(h - 1) > 1e-9)
  const ok = testH.filter((h) => (endCorrelator(h) > threshold ? 1 : -1) === phaseLabel(h)).length
  return { threshold, test: ok / testH.length, crossing: bisect((h) => endCorrelator(h) - threshold, 0.2, 1.8) }
}

function bisect(f, a, b) {
  let fa = f(a)
  if (fa * f(b) > 0) return null
  for (let i = 0; i < 60; i += 1) {
    const m = (a + b) / 2
    const fm = f(m)
    if (fa * fm <= 0) b = m
    else { a = m; fa = fm }
  }
  return (a + b) / 2
}

// ── 4. a QRNN cell, as a sketch ──────────────────────────────────────────────

/**
 * One memory qubit, read as ⟨Z⟩. At each step the input bit b sets an input
 * qubit to |b⟩, a controlled RY(α) turns the memory if the input is 1, and
 * the input qubit is reset for the next bit. After k ones the memory reads
 * cos(kα): α = π gives the parity of the bits so far, a smaller α counts them.
 * Training a QRNN means choosing angles like α from data.
 */
export function qrnnTrace(bits, alpha) {
  let ones = 0
  return bits.map((b) => {
    ones += b
    return Math.cos(ones * alpha)
  })
}

/** The same cell run on the engine, step by step: CRY(α) = RY(α/2), CX, RY(−α/2), CX. */
export function qrnnTraceCircuit(bits, alpha) {
  let mem = zeroState(1)
  const out = []
  for (const b of bits) {
    // Two qubits: memory 0, input 1 prepared in |b⟩.
    const s = { n: 2, re: new Float64Array(4), im: new Float64Array(4) }
    for (let i = 0; i < 2; i += 1) {
      s.re[i | (b << 1)] = mem.re[i]
      s.im[i | (b << 1)] = mem.im[i]
    }
    const ops = [{ g: 'ry', q: 0, p: 0 }, { g: 'cx', q: 1, t: 0 }, { g: 'ry', q: 0, p: 1 }, { g: 'cx', q: 1, t: 0 }]
    const after = run(2, ops, [alpha / 2, -alpha / 2], [], s)
    // Reset the input: it is |b⟩ throughout, so the memory is the b slice.
    mem = { n: 1, re: Float64Array.from([after.re[b << 1], after.re[1 | (b << 1)]]), im: Float64Array.from([after.im[b << 1], after.im[1 | (b << 1)]]) }
    out.push(expZ(mem, [0]))
  }
  return out
}

// ── 5. trainability: gradient variance against qubits ────────────────────────

/**
 * `layers` layers of RY on every qubit then CZ between neighbours. The cost
 * is ⟨Z0⟩ (local) or ⟨Z0 Z1 ... Z(n−1)⟩ (global). Returns the variance over
 * `samples` random angle sets of ∂C/∂θ for the first angle.
 */
export function gradientVariance(n, layers, cost, samples, seed) {
  const ops = []
  let p = 0
  for (let l = 0; l < layers; l += 1) {
    for (let q = 0; q < n; q += 1) ops.push({ g: 'ry', q, p: p++ })
    for (let q = 0; q + 1 < n; q += 1) ops.push({ g: 'cz', q, t: q + 1 })
  }
  const model = { n, ops, readout: cost === 'global' ? [...Array(n).keys()] : [0] }
  const rng = seededRng(seed)
  let sum = 0
  let sum2 = 0
  for (let s = 0; s < samples; s += 1) {
    const theta = Array.from({ length: p }, () => rng() * 2 * Math.PI)
    const plus = output(model, theta, [], null, [0, HALF_PI])
    const minus = output(model, theta, [], null, [0, -HALF_PI])
    const g = (plus - minus) / 2
    sum += g
    sum2 += g * g
  }
  const mean = sum / samples
  return sum2 / samples - mean * mean
}

/** The trainability defaults the chapter and the lab share. */
export const PLATEAU = { samples: 200, seed: 7, deep: (n) => 3 * n, shallow: 2 }
export const PLATEAU_NS = [2, 3, 4, 5, 6]

const plateauCache = new Map()
export function plateauPoint(n, depth, cost) {
  const layers = depth === 'deep' ? PLATEAU.deep(n) : PLATEAU.shallow
  const key = `${n}|${layers}|${cost}`
  if (!plateauCache.has(key)) plateauCache.set(key, gradientVariance(n, layers, cost, PLATEAU.samples, PLATEAU.seed))
  return plateauCache.get(key)
}
