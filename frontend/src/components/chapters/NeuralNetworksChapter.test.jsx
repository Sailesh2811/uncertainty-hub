/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Neural Networks.
 *
 * Two groups. The first pins every number the worked examples, self checks,
 * captions and recap quote, on the same lib/ml/neuralNets.js the figures and
 * the lab draw from. The second is the ordinary chapter invariants: every
 * page renders with no em dash, figures are numbered across the whole
 * chapter, the registry and the page list agree, and the JSON keeps what the
 * practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import NeuralNetworksChapter from './NeuralNetworksChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  ACTIVATIONS, softmax, neuron, bestLineOnXor, HAND_NET, HAND_X, HAND_Y, forward, loss, gradients, gradientCheck,
  moonsComparison, countParams, conv1d, conv2d, maxPool, IMAGE, KERNELS, denseVsConvParams, rnnGradient, GRAPH,
  messagePass, KNN_TRAIN, knn, qLearn, policyOf, greedyPathLength, distances, optimalValue, initNet, moonsData,
} from '../../lib/ml/neuralNets.js'

const render = (ui) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>)

window.matchMedia = window.matchMedia || ((q) => ({
  matches: false,
  media: q,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
}))

globalThis.IntersectionObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return [] }
}

globalThis.ResizeObserver = globalThis.ResizeObserver || class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const LESSON = 'neural_networks'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const to = (v, d) => Number(v.toFixed(d))
const pulse = (n) => [1, ...Array(n - 1).fill(0)]

describe('NeuralNetworksChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<NeuralNetworksChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      expect(container.textContent).not.toMatch(/&[a-z]+;/)
      unmount()
    }
  }, 20_000)

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<NeuralNetworksChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(7)
  }, 20_000)

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<NeuralNetworksChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<NeuralNetworksChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/quantum_machine_learning"]')).not.toBeNull()
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(9)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/NeuralNetworksChapter\.jsx/)
    expect(json.simulation.type).toBe('neural_net_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the module', () => {
    expect(to(neuron([2, -1], 0.5, [1, 3]).a, 3)).toBe(0.378)
    expect(bestLineOnXor()).toBe(3)
    expect(to(forward(HAND_NET, HAND_X).out - HAND_Y, 3)).toBe(-0.488)
    expect(denseVsConvParams().conv).toBe(80)
    expect(rnnGradient(pulse(10))).toBeLessThan(0.002)
    expect(knn(KNN_TRAIN, [2.5, 2.5], 1).label).toBe(1)
    expect(knn(KNN_TRAIN, [2.5, 2.5], 3).label).toBe(0)
    expect(to(optimalValue(6), 3)).toBe(0.59)
    expect(to(0.9 ** 6, 3)).toBe(0.531)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: z = −0.5 gives 0.378, −0.462, 0; softmax of 2, 1, 0', () => {
    expect(to(ACTIVATIONS.sigmoid.f(-0.5), 3)).toBe(0.378)
    expect(to(ACTIVATIONS.tanh.f(-0.5), 3)).toBe(-0.462)
    expect(ACTIVATIONS.relu.f(-0.5)).toBe(0)
    expect(softmax([2, 1, 0]).map((p) => to(p, 3))).toEqual([0.665, 0.245, 0.09])
    expect(ACTIVATIONS.sigmoid.df(0)).toBe(0.25)
  })

  it('part 03: the 2-2-1 example and the gradient check', () => {
    const { zs, as } = forward(HAND_NET, HAND_X)
    expect(zs[0]).toEqual([0.5, 0.3])
    expect(as[1].map((v) => to(v, 3))).toEqual([0.622, 0.574])
    expect(to(zs[1][0], 3)).toBe(0.048)
    expect(to(as[2][0], 3)).toBe(0.512)
    expect(to(loss(HAND_NET, [HAND_X], [HAND_Y]), 3)).toBe(0.669)
    const g = gradients(HAND_NET, [HAND_X], [HAND_Y])
    expect(g[1].W[0].map((v) => to(v, 3))).toEqual([-0.304, -0.28])
    expect(to(ACTIVATIONS.sigmoid.df(0.5), 3)).toBe(0.235)
    expect(to(g[0].W[0][0], 3)).toBe(-0.115)
    expect(to(g[0].W[1][0], 3)).toBe(0.119)
    expect(g[0].W[0][1]).toBe(0)
    expect(gradientCheck(HAND_NET, [HAND_X], [HAND_Y])).toBeLessThan(1e-8)
    const { X, Y } = moonsData(100, 0.1, 1)
    expect(gradientCheck(initNet([2, 4, 1], { seed: 1 }), X, Y)).toBeLessThan(1e-8)
  })

  it('part 04: the moons runs, the step-size example, 17 parameters', () => {
    const r = moonsComparison()
    expect(to(r.line.history[300], 3)).toBe(0.264)
    expect(to(r.sgd.history[300], 3)).toBe(0.266)
    expect(to(r.adam.history[300], 4)).toBe(0.0077)
    expect(r.adam.acc).toBe(1)
    const step = (w, eta) => w - eta * 2 * w
    expect(to(step(1, 0.1), 3)).toBe(0.8)
    expect(to(step(1, 0.1) ** 2, 3)).toBe(0.64)
    expect(to(step(1, 1.1), 3)).toBe(-1.2)
    expect(to(step(1, 1.1) ** 2, 3)).toBe(1.44)
    expect(countParams([2, 4, 1])).toBe(17)
  })

  it('part 05: the convolution numbers', () => {
    expect(conv1d([0, 0, 1, 1, 1, 0, 0], [-1, 0, 1])).toEqual([1, 1, 0, -1, -1])
    const map = conv2d(IMAGE, KERNELS.vertical.k)
    expect(map[0][1]).toBe(3)
    expect(map[2][1]).toBe(2)
    expect(maxPool(map)).toEqual([[3, 3], [2, 2]])
    expect(conv2d(IMAGE, KERNELS.horizontal.k)[2]).toEqual([3, 2, 1, 0])
    expect(denseVsConvParams()).toEqual({ dense: 78500, conv: 80 })
    expect(28 * 28 * 100).toBe(78400)
  })

  it('part 06: the gradient through ten steps, and the message-passing example', () => {
    expect(rnnGradient(pulse(10))).toBeCloseTo(1.62e-3, 5)
    expect(to(0.5 ** 9 * 1000, 2)).toBe(1.95)
    expect(rnnGradient(pulse(10), { w: 1.5 })).toBeLessThan(rnnGradient(pulse(10), { w: 1 }))
    expect(messagePass(GRAPH)).toEqual([1, 0.5, 1, 2])
    expect(messagePass(GRAPH, messagePass(GRAPH)).map((v) => to(v, 2))).toEqual([1.75, 1.5, 2.17, 3])
  })

  it('part 07: the vote, and the grid values', () => {
    const three = knn(KNN_TRAIN, [2.5, 2.5], 3)
    expect(three.near.map((r) => to(r.d, 3))).toEqual([0.707, 1.581, 1.581])
    expect(qLearn({ episodes: 10, seed: 1 }).Q[0][0].every((v) => v === 0)).toBe(true)
    const fifty = qLearn({ episodes: 50, seed: 1 })
    expect(to(policyOf(fifty.Q)[0][0].v, 3)).toBe(0.59)
    expect(to(policyOf(fifty.Q)[0][1].v, 3)).toBe(0.264)
    expect(to(optimalValue(distances()[0][1]), 3)).toBe(0.656)
    expect(greedyPathLength(fifty.Q)).toBe(6)
    expect(to(optimalValue(3), 2)).toBe(0.81)
  })

  it('part 09: a 2-8-8-1 network has 105 parameters', () => {
    expect(countParams([2, 8, 8, 1])).toBe(105)
  })
})
