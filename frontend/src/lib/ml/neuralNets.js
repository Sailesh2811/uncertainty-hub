/**
 * Neural Networks: the teaching module behind the Neural Networks lesson of
 * the Classical and Quantum-Assisted Machine Learning elective.
 *
 * Everything trains in the browser, deterministically: a seeded generator
 * (seededRng from lib/quantum/densityMatrix.js) sets the data noise and the
 * initial weights, and training is full-batch, so the same settings give the
 * same loss curve every time. Small on purpose: networks of a few dozen
 * weights, datasets of a hundred points, enough to show every idea the
 * chapter teaches and fast enough for a test to run.
 *
 * Contents: activations; a dense network with a forward pass,
 * backpropagation and a finite-difference gradient check; SGD and Adam;
 * XOR, moons and spirals; 1D and 2D convolution and max pooling; a scalar
 * recurrent cell and its vanishing gradient; one message-passing step of a
 * graph network; k-nearest neighbours; and Q-learning on a small grid.
 *
 * NeuralNetworksChapter.test.jsx and NeuralNetLab.test.jsx pin every number
 * the chapter and the lab quote against this file.
 */
import { seededRng } from '../quantum/densityMatrix.js'

export { seededRng }

// ── activations ─────────────────────────────────────────────────────────────

export const sigmoid = (z) => 1 / (1 + Math.exp(-z))
export const relu = (z) => (z > 0 ? z : 0)

/** Each activation with its derivative written in terms of z. */
export const ACTIVATIONS = {
  sigmoid: { label: 'Sigmoid', f: sigmoid, df: (z) => { const s = sigmoid(z); return s * (1 - s) } },
  tanh: { label: 'tanh', f: Math.tanh, df: (z) => 1 - Math.tanh(z) ** 2 },
  relu: { label: 'ReLU', f: relu, df: (z) => (z > 0 ? 1 : 0) },
}

/** Softmax of a list of scores, shifted by the largest for stability. */
export function softmax(zs) {
  const m = Math.max(...zs)
  const e = zs.map((z) => Math.exp(z - m))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((v) => v / s)
}

/** One neuron: weighted sum plus bias, then the activation. */
export function neuron(w, b, x, act = 'sigmoid') {
  const z = w.reduce((s, wi, i) => s + wi * x[i], b)
  return { z, a: ACTIVATIONS[act].f(z) }
}

// ── random numbers ──────────────────────────────────────────────────────────

/** A standard normal sampler built on seededRng (Box-Muller). */
export function gaussianRng(seed) {
  const u = seededRng(seed)
  let spare = null
  return () => {
    if (spare !== null) { const s = spare; spare = null; return s }
    const r = Math.sqrt(-2 * Math.log(1 - u()))
    const t = 2 * Math.PI * u()
    spare = r * Math.sin(t)
    return r * Math.cos(t)
  }
}

// ── datasets (labels 0 and 1) ───────────────────────────────────────────────

export function xorData() {
  return { X: [[0, 0], [0, 1], [1, 0], [1, 1]], Y: [0, 1, 1, 0] }
}

/** Two interleaved half circles, `n` points in all, with Gaussian noise. */
export function moonsData(n = 100, noise = 0.1, seed = 1) {
  const g = gaussianRng(seed)
  const X = []
  const Y = []
  const half = Math.floor(n / 2)
  for (let i = 0; i < n; i += 1) {
    const k = i < half ? 0 : 1
    const j = k ? i - half : i
    const m = k ? n - half : half
    const t = (Math.PI * j) / Math.max(1, m - 1)
    const x = k ? 1 - Math.cos(t) : Math.cos(t)
    const y = k ? 0.5 - Math.sin(t) : Math.sin(t)
    X.push([x + noise * g(), y + noise * g()])
    Y.push(k)
  }
  return { X, Y }
}

/** Two spirals wound around each other, `n` points in all. */
export function spiralsData(n = 100, noise = 0.05, seed = 1) {
  const g = gaussianRng(seed)
  const X = []
  const Y = []
  const half = Math.floor(n / 2)
  for (let i = 0; i < n; i += 1) {
    const k = i < half ? 0 : 1
    const j = k ? i - half : i
    const m = k ? n - half : half
    const r = 0.15 + (0.85 * j) / Math.max(1, m - 1)
    const th = 3 * Math.PI * (j / Math.max(1, m - 1)) + k * Math.PI
    X.push([r * Math.cos(th) + noise * g(), r * Math.sin(th) + noise * g()])
    Y.push(k)
  }
  return { X, Y }
}

export const DATASETS = {
  xor: { label: 'XOR', make: () => xorData() },
  moons: { label: 'Moons', make: () => moonsData(100, 0.1, 1) },
  spirals: { label: 'Spirals', make: () => spiralsData(100, 0.05, 1) },
}

// ── a dense network ─────────────────────────────────────────────────────────

/**
 * Layer sizes such as [2, 4, 1]. Weights are drawn from a normal of spread
 * 1/√(fan in), times √2 for ReLU (He initialisation), from a seeded
 * generator. The output is one sigmoid unit: the probability of class 1.
 */
export function initNet(sizes, { seed = 1, act = 'tanh' } = {}) {
  const g = gaussianRng(seed)
  const gain = act === 'relu' ? Math.SQRT2 : 1
  const layers = []
  for (let l = 1; l < sizes.length; l += 1) {
    const nIn = sizes[l - 1]
    const nOut = sizes[l]
    const s = gain / Math.sqrt(nIn)
    layers.push({
      W: Array.from({ length: nOut }, () => Array.from({ length: nIn }, () => s * g())),
      b: Array.from({ length: nOut }, () => 0),
    })
  }
  return { sizes: [...sizes], act, layers }
}

/** A network from explicit weights: [{ W, b }, ...]. */
export function netFrom(layers, act = 'sigmoid') {
  const sizes = [layers[0].W[0].length, ...layers.map((L) => L.W.length)]
  return { sizes, act, layers: layers.map((L) => ({ W: L.W.map((r) => [...r]), b: [...L.b] })) }
}

export const countParams = (sizes) => sizes.slice(1).reduce((s, n, i) => s + n * sizes[i] + n, 0)

/** Forward pass for one input. Hidden layers use net.act; the output is sigmoid. */
export function forward(net, x) {
  const zs = []
  const as = [x]
  let a = x
  net.layers.forEach((L, l) => {
    const last = l === net.layers.length - 1
    const z = L.W.map((row, i) => row.reduce((s, w, j) => s + w * a[j], L.b[i]))
    a = z.map((v) => (last ? sigmoid(v) : ACTIVATIONS[net.act].f(v)))
    zs.push(z)
    as.push(a)
  })
  return { zs, as, out: a[0] }
}

export const predict = (net, x) => forward(net, x).out

/** Mean binary cross-entropy, −[y ln p + (1 − y) ln(1 − p)]. */
export function loss(net, X, Y) {
  let s = 0
  X.forEach((x, n) => {
    const p = Math.min(1 - 1e-12, Math.max(1e-12, predict(net, x)))
    s -= Y[n] * Math.log(p) + (1 - Y[n]) * Math.log(1 - p)
  })
  return s / X.length
}

export const accuracy = (net, X, Y) => X.reduce((s, x, n) => s + ((predict(net, x) >= 0.5 ? 1 : 0) === Y[n] ? 1 : 0), 0) / X.length

/**
 * Backpropagation. With a sigmoid output and cross-entropy loss the output
 * error is δ = a − y; each earlier layer's error is (Wᵀδ) times f′(z). The
 * gradient of a weight is (its layer's δ) times (the activation feeding it).
 * Returns gradients averaged over the batch, shaped like the layers.
 */
export function gradients(net, X, Y) {
  const grads = net.layers.map((L) => ({ W: L.W.map((r) => r.map(() => 0)), b: L.b.map(() => 0) }))
  const df = ACTIVATIONS[net.act].df
  X.forEach((x, n) => {
    const { zs, as } = forward(net, x)
    let delta = [as[as.length - 1][0] - Y[n]]
    for (let l = net.layers.length - 1; l >= 0; l -= 1) {
      const aIn = as[l]
      delta.forEach((d, i) => {
        grads[l].b[i] += d
        aIn.forEach((v, j) => { grads[l].W[i][j] += d * v })
      })
      if (l > 0) {
        const W = net.layers[l].W
        delta = zs[l - 1].map((z, j) => df(z) * delta.reduce((s, d, i) => s + W[i][j] * d, 0))
      }
    }
  })
  const k = 1 / X.length
  grads.forEach((G) => { G.b = G.b.map((v) => v * k); G.W = G.W.map((r) => r.map((v) => v * k)) })
  return grads
}

/** Central finite differences of the loss, for checking backpropagation. */
export function numericalGradients(net, X, Y, h = 1e-5) {
  return net.layers.map((L) => {
    const one = (get, set) => {
      const v = get()
      set(v + h)
      const up = loss(net, X, Y)
      set(v - h)
      const down = loss(net, X, Y)
      set(v)
      return (up - down) / (2 * h)
    }
    return {
      W: L.W.map((row, i) => row.map((_, j) => one(() => L.W[i][j], (v) => { L.W[i][j] = v }))),
      b: L.b.map((_, i) => one(() => L.b[i], (v) => { L.b[i] = v })),
    }
  })
}

/** Largest |analytic − numeric| / max(1e-8, |analytic| + |numeric|). */
export function gradientCheck(net, X, Y) {
  const a = gradients(net, X, Y)
  const n = numericalGradients(net, X, Y)
  let worst = 0
  a.forEach((G, l) => {
    G.W.forEach((row, i) => row.forEach((g, j) => {
      const m = n[l].W[i][j]
      worst = Math.max(worst, Math.abs(g - m) / Math.max(1e-8, Math.abs(g) + Math.abs(m)))
    }))
    G.b.forEach((g, i) => {
      const m = n[l].b[i]
      worst = Math.max(worst, Math.abs(g - m) / Math.max(1e-8, Math.abs(g) + Math.abs(m)))
    })
  })
  return worst
}

const cloneNet = (net) => ({ ...net, layers: net.layers.map((L) => ({ W: L.W.map((r) => [...r]), b: [...L.b] })) })

/**
 * Full-batch training. `optimizer` is 'sgd' (w ← w − η g) or 'adam'
 * (β1 = 0.9, β2 = 0.999, ε = 1e−8). Returns the trained copy and the loss
 * before each epoch plus the final one: history has epochs + 1 entries.
 */
export function train(net0, X, Y, { epochs = 300, lr = 0.5, optimizer = 'sgd' } = {}) {
  const net = cloneNet(net0)
  const history = [loss(net, X, Y)]
  const m = net.layers.map((L) => ({ W: L.W.map((r) => r.map(() => 0)), b: L.b.map(() => 0) }))
  const v = net.layers.map((L) => ({ W: L.W.map((r) => r.map(() => 0)), b: L.b.map(() => 0) }))
  const b1 = 0.9
  const b2 = 0.999
  const eps = 1e-8
  for (let t = 1; t <= epochs; t += 1) {
    const g = gradients(net, X, Y)
    net.layers.forEach((L, l) => {
      const step = (gv, ml, vl, i, j) => {
        if (optimizer === 'adam') {
          const mm = b1 * ml[i][j] + (1 - b1) * gv
          const vv = b2 * vl[i][j] + (1 - b2) * gv * gv
          ml[i][j] = mm
          vl[i][j] = vv
          return lr * (mm / (1 - b1 ** t)) / (Math.sqrt(vv / (1 - b2 ** t)) + eps)
        }
        return lr * gv
      }
      L.W.forEach((row, i) => row.forEach((_, j) => { row[j] -= step(g[l].W[i][j], m[l].W, v[l].W, i, j) }))
      const mb = [m[l].b]
      const vb = [v[l].b]
      L.b.forEach((_, i) => { L.b[i] -= step(g[l].b[i], mb, vb, 0, i) })
    })
    history.push(loss(net, X, Y))
  }
  return { net, history }
}

/** Probability of class 1 on a grid over [x0, x1] × [y0, y1], rows from the top. */
export function decisionGrid(net, { x0 = -1.5, x1 = 2.5, y0 = -1.5, y1 = 1.5, n = 24 } = {}) {
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => {
    const x = x0 + ((c + 0.5) * (x1 - x0)) / n
    const y = y1 - ((r + 0.5) * (y1 - y0)) / n
    return predict(net, [x, y])
  }))
}

/** The bounding box of a dataset, padded, for plotting and the decision grid. */
export function dataBox(X, pad = 0.3) {
  const xs = X.map((p) => p[0])
  const ys = X.map((p) => p[1])
  return { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, y0: Math.min(...ys) - pad, y1: Math.max(...ys) + pad }
}

// ── a hand-built XOR network ────────────────────────────────────────────────

const step = (z) => (z > 0 ? 1 : 0)

/** OR and AND as two hidden step units, then "OR and not AND". */
export function xorByHand(x) {
  const h1 = step(x[0] + x[1] - 0.5)
  const h2 = step(x[0] + x[1] - 1.5)
  return { h1, h2, out: step(h1 - h2 - 0.5) }
}

/**
 * Whether one line w1 x1 + w2 x2 + b = 0 separates the four XOR points, by
 * search over a grid of lines. It never does; a test confirms none of the
 * grid separates them, and the chapter gives the four-line proof.
 */
export function anyLineSeparatesXor(steps = 41) {
  return bestLineOnXor(steps) === 4
}

/** The most XOR points any line on the search grid classifies correctly (3). */
export function bestLineOnXor(steps = 41) {
  const { X, Y } = xorData()
  let best = 0
  for (let i = 0; i < steps; i += 1) {
    for (let j = 0; j < steps; j += 1) {
      for (let k = 0; k < steps; k += 1) {
        const w1 = -2 + (4 * i) / (steps - 1)
        const w2 = -2 + (4 * j) / (steps - 1)
        const b = -2 + (4 * k) / (steps - 1)
        best = Math.max(best, X.reduce((s, x, n) => s + ((w1 * x[0] + w2 * x[1] + b > 0 ? 1 : 0) === Y[n] ? 1 : 0), 0))
      }
    }
  }
  return best
}

/** The moons comparison the chapter draws: SGD at 0.5 against Adam at 0.05, both 2-4-1 tanh. */
let moonsRuns = null
export function moonsComparison() {
  if (!moonsRuns) {
    const { X, Y } = DATASETS.moons.make()
    const net = initNet([2, 4, 1], { seed: 1, act: 'tanh' })
    const sgd = train(net, X, Y, { epochs: 300, lr: 0.5, optimizer: 'sgd' })
    const adam = train(net, X, Y, { epochs: 300, lr: 0.05, optimizer: 'adam' })
    const line = train(initNet([2, 1], { seed: 1, act: 'tanh' }), X, Y, { epochs: 300, lr: 0.5, optimizer: 'sgd' })
    moonsRuns = {
      sgd: { history: sgd.history, acc: accuracy(sgd.net, X, Y) },
      adam: { history: adam.history, acc: accuracy(adam.net, X, Y) },
      line: { history: line.history, acc: accuracy(line.net, X, Y) },
    }
  }
  return moonsRuns
}

// ── the 2-2-1 network the chapter backpropagates by hand ────────────────────

export const HAND_NET = netFrom([
  { W: [[0.5, -0.5], [0.3, 0.8]], b: [0, 0] },
  { W: [[1.0, -1.0]], b: [0] },
], 'sigmoid')
export const HAND_X = [1, 0]
export const HAND_Y = 1

// ── convolution and pooling ─────────────────────────────────────────────────

/** "Valid" 1D cross-correlation: out[i] = Σ k[j] s[i + j]. */
export function conv1d(signal, kernel) {
  const out = []
  for (let i = 0; i + kernel.length <= signal.length; i += 1) {
    out.push(kernel.reduce((s, k, j) => s + k * signal[i + j], 0))
  }
  return out
}

/** "Valid" 2D cross-correlation of an image with a small kernel. */
export function conv2d(image, kernel) {
  const kh = kernel.length
  const kw = kernel[0].length
  const out = []
  for (let r = 0; r + kh <= image.length; r += 1) {
    const row = []
    for (let c = 0; c + kw <= image[0].length; c += 1) {
      let s = 0
      for (let i = 0; i < kh; i += 1) for (let j = 0; j < kw; j += 1) s += kernel[i][j] * image[r + i][c + j]
      row.push(s)
    }
    out.push(row)
  }
  return out
}

/** Max pooling over non-overlapping size × size blocks (a ragged edge is dropped). */
export function maxPool(map, size = 2) {
  const out = []
  for (let r = 0; r + size <= map.length; r += size) {
    const row = []
    for (let c = 0; c + size <= map[0].length; c += size) {
      let m = -Infinity
      for (let i = 0; i < size; i += 1) for (let j = 0; j < size; j += 1) m = Math.max(m, map[r + i][c + j])
      row.push(m)
    }
    out.push(row)
  }
  return out
}

/** A 6 × 6 picture: dark on the left, bright from column 3, plus a bright bar along row 4. */
export const IMAGE = [
  [0, 0, 0, 1, 1, 1],
  [0, 0, 0, 1, 1, 1],
  [0, 0, 0, 1, 1, 1],
  [0, 0, 0, 1, 1, 1],
  [1, 1, 1, 1, 1, 1],
  [0, 0, 0, 1, 1, 1],
]

export const KERNELS = {
  vertical: { label: 'Vertical edge', k: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]] },
  horizontal: { label: 'Horizontal edge', k: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]] },
  blur: { label: 'Blur', k: [[1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9]] },
  identity: { label: 'Identity', k: [[0, 0, 0], [0, 1, 0], [0, 0, 0]] },
}

/** Weights in a dense layer against a convolutional layer over the same image. */
export function denseVsConvParams({ side = 28, hidden = 100, filters = 8, k = 3 } = {}) {
  return { dense: side * side * hidden + hidden, conv: filters * (k * k + 1) }
}

// ── a scalar recurrent cell ─────────────────────────────────────────────────

/** h_t = tanh(w h_{t−1} + u x_t), from h_0 = 0. Returns h_1 … h_T. */
export function rnnRun(xs, { w = 0.5, u = 1 } = {}) {
  const hs = []
  let h = 0
  xs.forEach((x) => { h = Math.tanh(w * h + u * x); hs.push(h) })
  return hs
}

/**
 * ∂h_T/∂h_1 for the cell above: the product over t = 2…T of w (1 − h_t²).
 * Each factor is at most |w|, so for |w| < 1 it shrinks geometrically.
 */
export function rnnGradient(xs, opts = {}) {
  const { w = 0.5 } = opts
  const hs = rnnRun(xs, opts)
  return hs.slice(1).reduce((p, h) => p * w * (1 - h * h), 1)
}

// ── one message-passing step on a graph ─────────────────────────────────────

/** A small molecule-like graph: a ring of three atoms with one atom attached. */
export const GRAPH = {
  nodes: ['A', 'B', 'C', 'D'],
  edges: [[0, 1], [1, 2], [2, 0], [2, 3]],
  features: [1, 0, 0, 2],
}

export function neighbours(graph, i) {
  return graph.edges.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : []))
}

/** h_i′ = ReLU(a h_i + c × mean of the neighbours' h). Defaults a = c = 1. */
export function messagePass(graph, h = graph.features, { self = 1, nb = 1 } = {}) {
  return graph.nodes.map((_, i) => {
    const ns = neighbours(graph, i)
    const mean = ns.reduce((s, j) => s + h[j], 0) / ns.length
    return relu(self * h[i] + nb * mean)
  })
}

// ── k-nearest neighbours ────────────────────────────────────────────────────

export const KNN_TRAIN = {
  X: [[1, 1], [2, 1], [1, 2], [4, 4], [5, 4], [4, 5], [3, 2]],
  Y: [0, 0, 0, 1, 1, 1, 1],
}

/** Distances from x to every training point, nearest first, with the vote. */
export function knn(train, x, k = 3) {
  const ranked = train.X
    .map((p, i) => ({ i, d: Math.hypot(p[0] - x[0], p[1] - x[1]), y: train.Y[i] }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
  const near = ranked.slice(0, k)
  const ones = near.filter((r) => r.y === 1).length
  return { near, ones, label: ones * 2 > k ? 1 : 0 }
}

// ── Q-learning on a grid ────────────────────────────────────────────────────

/**
 * A 4 × 4 grid. Start top left (0, 0), goal bottom right (3, 3), two walls.
 * Reaching the goal pays 1 and ends the episode; every other move pays 0.
 * Moving into a wall or off the grid leaves the agent where it is.
 */
export const GRID = { rows: 4, cols: 4, start: [0, 0], goal: [3, 3], walls: [[1, 1], [2, 1]] }
export const MOVES = [[-1, 0], [0, 1], [1, 0], [0, -1]]
export const MOVE_ARROWS = ['↑', '→', '↓', '←']

const isWall = (r, c) => GRID.walls.some(([wr, wc]) => wr === r && wc === c)

export function stepGrid([r, c], a) {
  const nr = r + MOVES[a][0]
  const nc = c + MOVES[a][1]
  const blocked = nr < 0 || nc < 0 || nr >= GRID.rows || nc >= GRID.cols || isWall(nr, nc)
  const next = blocked ? [r, c] : [nr, nc]
  const done = next[0] === GRID.goal[0] && next[1] === GRID.goal[1]
  return { next, reward: done ? 1 : 0, done }
}

/** Fewest moves from each cell to the goal (breadth-first), Infinity for walls. */
export function distances() {
  const d = Array.from({ length: GRID.rows }, () => Array(GRID.cols).fill(Infinity))
  d[GRID.goal[0]][GRID.goal[1]] = 0
  const queue = [GRID.goal]
  while (queue.length) {
    const [r, c] = queue.shift()
    MOVES.forEach(([dr, dc]) => {
      const nr = r + dr
      const nc = c + dc
      if (nr < 0 || nc < 0 || nr >= GRID.rows || nc >= GRID.cols || isWall(nr, nc)) return
      if (d[nr][nc] > d[r][c] + 1) { d[nr][nc] = d[r][c] + 1; queue.push([nr, nc]) }
    })
  }
  return d
}

/** The optimal value of a cell: γ^(d − 1) for a cell d moves from the goal. */
export const optimalValue = (d, gamma = 0.9) => (d === 0 ? 0 : gamma ** (d - 1))

/**
 * Tabular Q-learning: Q(s, a) ← Q + α [r + γ max Q(s′, ·) − Q], ε-greedy
 * with a seeded generator, ties broken at random. Each episode starts at
 * the start cell and stops at the goal or after `maxSteps` moves.
 */
export function qLearn({ episodes = 200, alpha = 0.5, gamma = 0.9, epsilon = 0.2, seed = 1, maxSteps = 50 } = {}) {
  const u = seededRng(seed)
  const Q = Array.from({ length: GRID.rows }, () => Array.from({ length: GRID.cols }, () => [0, 0, 0, 0]))
  const greedy = (q) => {
    const best = Math.max(...q)
    const ties = q.map((v, a) => (v === best ? a : -1)).filter((a) => a >= 0)
    return ties[Math.floor(u() * ties.length)]
  }
  const lengths = []
  for (let e = 0; e < episodes; e += 1) {
    let s = [...GRID.start]
    let n = 0
    for (; n < maxSteps; n += 1) {
      const q = Q[s[0]][s[1]]
      const a = u() < epsilon ? Math.floor(u() * 4) : greedy(q)
      const { next, reward, done } = stepGrid(s, a)
      const target = reward + (done ? 0 : gamma * Math.max(...Q[next[0]][next[1]]))
      q[a] += alpha * (target - q[a])
      s = next
      if (done) { n += 1; break }
    }
    lengths.push(n)
  }
  return { Q, lengths }
}

/** The greedy move from each cell (null for walls and the goal) and its value. */
export function policyOf(Q) {
  return Q.map((row, r) => row.map((q, c) => {
    if (isWall(r, c) || (r === GRID.goal[0] && c === GRID.goal[1])) return null
    const best = Math.max(...q)
    return { a: q.indexOf(best), v: best }
  }))
}

/** Walk the greedy policy from the start; the number of moves, or null if it loops. */
export function greedyPathLength(Q) {
  let s = [...GRID.start]
  for (let n = 1; n <= 30; n += 1) {
    const q = Q[s[0]][s[1]]
    const { next, done } = stepGrid(s, q.indexOf(Math.max(...q)))
    if (done) return n
    s = next
  }
  return null
}
