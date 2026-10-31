import { describe, it, expect } from 'vitest'
import {
  ACTIVATIONS, softmax, neuron, xorData, xorByHand, anyLineSeparatesXor, bestLineOnXor, moonsData, spiralsData,
  initNet, forward, loss, gradients, gradientCheck, train, accuracy, countParams, HAND_NET, HAND_X, HAND_Y,
  conv1d, conv2d, maxPool, IMAGE, KERNELS, denseVsConvParams, rnnRun, rnnGradient, GRAPH, messagePass, neighbours,
  KNN_TRAIN, knn, distances, optimalValue, qLearn, policyOf, greedyPathLength, stepGrid, DATASETS, moonsComparison,
} from './neuralNets.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('activations and one neuron', () => {
  it('derivatives agree with finite differences', () => {
    for (const key of Object.keys(ACTIVATIONS)) {
      for (const z of [-2, -0.3, 0.4, 1.7]) {
        const h = 1e-6
        const fd = (ACTIVATIONS[key].f(z + h) - ACTIVATIONS[key].f(z - h)) / (2 * h)
        expect(ACTIVATIONS[key].df(z)).toBeCloseTo(fd, 5)
      }
    }
  })

  it('softmax adds to 1 and keeps the order', () => {
    const p = softmax([2, 1, 0])
    close(p.reduce((a, b) => a + b, 0), 1)
    expect(p.map((v) => Number(v.toFixed(3)))).toEqual([0.665, 0.245, 0.09])
  })

  it('the worked neuron: z = −0.5', () => {
    const { z, a } = neuron([2, -1], 0.5, [1, 3])
    close(z, -0.5)
    expect(a).toBeCloseTo(0.378, 3)
  })
})

describe('XOR', () => {
  it('no line separates it, and the best line gets 3 of 4', () => {
    expect(anyLineSeparatesXor()).toBe(false)
    expect(bestLineOnXor()).toBe(3)
  })

  it('the hand-built network computes it', () => {
    const { X, Y } = xorData()
    expect(X.map((x) => xorByHand(x).out)).toEqual(Y)
  })
})

describe('backpropagation', () => {
  it('matches finite differences on the hand network and on a trained-size network', () => {
    expect(gradientCheck(HAND_NET, [HAND_X], [HAND_Y])).toBeLessThan(1e-8)
    const { X, Y } = moonsData(100, 0.1, 1)
    expect(gradientCheck(initNet([2, 4, 1], { seed: 1 }), X, Y)).toBeLessThan(1e-8)
    expect(gradientCheck(initNet([2, 3, 3, 1], { seed: 2, act: 'sigmoid' }), X.slice(0, 20), Y.slice(0, 20))).toBeLessThan(1e-7)
  })

  it('the hand example: output 0.512, loss 0.669, output gradients −0.304 and −0.280', () => {
    const { as } = forward(HAND_NET, HAND_X)
    expect(as[1][0]).toBeCloseTo(0.622, 3)
    expect(as[1][1]).toBeCloseTo(0.574, 3)
    expect(as[2][0]).toBeCloseTo(0.512, 3)
    expect(loss(HAND_NET, [HAND_X], [HAND_Y])).toBeCloseTo(0.669, 3)
    const g = gradients(HAND_NET, [HAND_X], [HAND_Y])
    expect(g[1].b[0]).toBeCloseTo(-0.488, 3)
    expect(g[1].W[0][0]).toBeCloseTo(-0.304, 3)
    expect(g[1].W[0][1]).toBeCloseTo(-0.280, 3)
    expect(g[0].W[0][0]).toBeCloseTo(-0.115, 3)
    expect(g[0].W[1][0]).toBeCloseTo(0.119, 3)
    close(g[0].W[0][1], 0)
  })
})

describe('training', () => {
  it('is deterministic and the loss history has epochs + 1 entries', () => {
    const { X, Y } = xorData()
    const a = train(initNet([2, 4, 1], { seed: 1 }), X, Y, { epochs: 50 })
    const b = train(initNet([2, 4, 1], { seed: 1 }), X, Y, { epochs: 50 })
    expect(a.history).toHaveLength(51)
    expect(a.history).toEqual(b.history)
  })

  it('XOR: no hidden layer stalls at ln 2, one layer of 4 solves it', () => {
    const { X, Y } = xorData()
    const flat = train(initNet([2, 1], { seed: 1 }), X, Y, { epochs: 300, lr: 0.5 })
    expect(flat.history.at(-1)).toBeCloseTo(Math.log(2), 4)
    const deep = train(initNet([2, 4, 1], { seed: 1 }), X, Y, { epochs: 300, lr: 0.5 })
    expect(deep.history.at(-1).toFixed(4)).toBe('0.0215')
    expect(accuracy(deep.net, X, Y)).toBe(1)
  })

  it('the moons comparison of Fig. 4', () => {
    const r = moonsComparison()
    expect(r.line.history[300].toFixed(3)).toBe('0.264')
    expect(r.sgd.history[300].toFixed(3)).toBe('0.266')
    expect(r.adam.history[300].toFixed(4)).toBe('0.0077')
    expect(r.adam.acc).toBe(1)
    expect(r.sgd.acc).toBe(0.89)
  })

  it('a learning rate above 1 diverges on L = w², below 1 converges', () => {
    const step = (w, eta) => w - eta * 2 * w
    close(step(1, 0.1), 0.8)
    close(step(1, 1.1), -1.2)
  })

  it('counts parameters', () => {
    expect(countParams([2, 1])).toBe(3)
    expect(countParams([2, 4, 1])).toBe(17)
    expect(countParams([2, 8, 1])).toBe(33)
    expect(countParams([2, 8, 8, 1])).toBe(105)
  })

  it('makes the datasets it promises', () => {
    for (const k of Object.keys(DATASETS)) {
      const { X, Y } = DATASETS[k].make()
      expect(X).toHaveLength(Y.length)
      expect(new Set(Y)).toEqual(new Set([0, 1]))
    }
    expect(spiralsData(100).X).toHaveLength(100)
  })
})

describe('convolution', () => {
  it('the 1D edge detector', () => {
    expect(conv1d([0, 0, 1, 1, 1, 0, 0], [-1, 0, 1])).toEqual([1, 1, 0, -1, -1])
  })

  it('the 2D feature maps and pooling of Fig. 5', () => {
    const v = conv2d(IMAGE, KERNELS.vertical.k)
    expect(v).toEqual([[0, 3, 3, 0], [0, 3, 3, 0], [0, 2, 2, 0], [0, 2, 2, 0]])
    expect(maxPool(v)).toEqual([[3, 3], [2, 2]])
    expect(conv2d(IMAGE, KERNELS.horizontal.k)).toEqual([[0, 0, 0, 0], [0, 0, 0, 0], [3, 2, 1, 0], [0, 0, 0, 0]])
    expect(conv2d(IMAGE, KERNELS.identity.k)).toEqual(IMAGE.slice(1, 5).map((r) => r.slice(1, 5)))
  })

  it('80 weights against 78,500', () => {
    expect(denseVsConvParams()).toEqual({ dense: 78500, conv: 80 })
  })
})

describe('recurrent and graph networks', () => {
  const pulse = (n) => [1, ...Array(n - 1).fill(0)]

  it('the RNN states and the vanishing gradient', () => {
    expect(rnnRun([1, 0, 0, 0]).map((h) => Number(h.toFixed(3)))).toEqual([0.762, 0.363, 0.18, 0.09])
    const g = rnnGradient(pulse(10))
    expect(g).toBeCloseTo(1.62e-3, 5)
    expect(g).toBeLessThan(0.5 ** 9)
    expect(0.5 ** 9).toBeCloseTo(1.95e-3, 5)
    expect(rnnGradient(pulse(10), { w: 1.5 })).toBeLessThan(g)
    expect(rnnGradient(pulse(10), { w: 1 })).toBeCloseTo(0.0974, 4)
  })

  it('one and two message-passing steps', () => {
    expect(neighbours(GRAPH, 2).sort()).toEqual([0, 1, 3])
    expect(messagePass(GRAPH)).toEqual([1, 0.5, 1, 2])
    const two = messagePass(GRAPH, messagePass(GRAPH))
    expect(two.map((v) => Number(v.toFixed(2)))).toEqual([1.75, 1.5, 2.17, 3])
  })
})

describe('nearest neighbours and Q-learning', () => {
  it('the vote changes with k', () => {
    const one = knn(KNN_TRAIN, [2.5, 2.5], 1)
    const three = knn(KNN_TRAIN, [2.5, 2.5], 3)
    expect(one.label).toBe(1)
    expect(one.near[0].d).toBeCloseTo(0.707, 3)
    expect(three.near[1].d).toBeCloseTo(1.581, 3)
    expect(three.label).toBe(0)
  })

  it('the grid: distances, optimal values and walls', () => {
    const d = distances()
    expect(d[0][0]).toBe(6)
    expect(d[1][1]).toBe(Infinity)
    expect(optimalValue(6)).toBeCloseTo(0.590, 3)
    expect(optimalValue(1)).toBe(1)
    expect(optimalValue(3)).toBeCloseTo(0.81, 9)
    expect(stepGrid([0, 1], 2).next).toEqual([0, 1])
  })

  it('learns nothing at the start in 10 episodes and the optimum by 50', () => {
    const ten = qLearn({ episodes: 10, seed: 1 })
    expect(policyOf(ten.Q)[0][0].v).toBe(0)
    expect(greedyPathLength(ten.Q)).toBeNull()
    const fifty = qLearn({ episodes: 50, seed: 1 })
    const pol = policyOf(fifty.Q)
    expect(pol[0][0].v.toFixed(3)).toBe('0.590')
    expect(pol[0][1].v.toFixed(3)).toBe('0.264')
    expect(optimalValue(distances()[0][1]).toFixed(3)).toBe('0.656')
    expect(greedyPathLength(fifty.Q)).toBe(6)
  })

  it('never values a cell above its optimum', () => {
    const { Q } = qLearn({ episodes: 300, seed: 3 })
    const d = distances()
    policyOf(Q).forEach((row, r) => row.forEach((cell, c) => {
      if (cell) expect(cell.v).toBeLessThanOrEqual(optimalValue(d[r][c]) + 1e-12)
    }))
  })
})
