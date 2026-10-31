/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Statistical Learning Basics.
 *
 * Two groups. The first pins every number the worked examples, self checks,
 * captions and recap quote, on the same lib/ml/statLearning.js the figures
 * and the lab draw from. The second is the ordinary chapter invariants:
 * every page renders with no em dash, figures are numbered across the whole
 * chapter, the registry and the page list agree, and the JSON keeps what the
 * practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import StatisticalLearningChapter from './StatisticalLearningChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  TOY, fitLine, lineLoss, lineDescent, stepsToReach, polyErrors, crossValidatePoly, REG_TRAIN, sigmoid, crossEntropy,
  splitSets, trainLogistic, logisticPredict, accuracy, confusion, scores, kmeans, clusterPurity, trainSVM, linearMargin,
  hinge, quadFeatures, runModel,
} from '../../lib/ml/statLearning.js'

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

const LESSON = 'classical_ml_basics'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const to = (v, d) => Number(v.toFixed(d))
const pct = (v) => (100 * v).toFixed(1)

describe('StatisticalLearningChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<StatisticalLearningChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<StatisticalLearningChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(8)
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<StatisticalLearningChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<StatisticalLearningChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/neural_networks"]')).not.toBeNull()
    expect(last.container.querySelector('a[href="/projects/quantum-kernel-svm"]')).not.toBeNull()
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
    expect(json.chapter).toMatch(/StatisticalLearningChapter\.jsx/)
    expect(json.simulation.type).toBe('learning_basics_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the module', () => {
    close(lineLoss(1, 1, TOY.xs, TOY.ys), 0.25)
    expect(polyErrors(3).valid).toBeLessThan(polyErrors(9).valid)
    close(sigmoid(0), 0.5)
    close(scores({ tp: 40, fp: 5, tn: 45, fn: 10 }).recall, 0.8)
    const f = quadFeatures([1, 2])
    const g = quadFeatures([3, 1])
    close(f.reduce((s, v, i) => s + v * g[i], 0), 25)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: ŷ = 1 + x gives 0.250, ŷ = 2 gives 1.25', () => {
    close(lineLoss(1, 1, TOY.xs, TOY.ys), 0.25)
    close(lineLoss(2, 0, TOY.xs, TOY.ys), 1.25)
  })

  it('part 02: a = b = 0.9, MSE 0.175; one step to (0.45, 0.9) and 0.3775; 29 and 14 steps; 0.238', () => {
    const L = fitLine(TOY.xs, TOY.ys)
    close(L.a, 0.9)
    close(L.b, 0.9)
    close(lineLoss(L.a, L.b, TOY.xs, TOY.ys), 0.175)
    const p1 = lineDescent(TOY.xs, TOY.ys, { lr: 0.1, steps: 60 })
    close(p1[0].loss, 6.25)
    close(p1[1].a, 0.45)
    close(p1[1].b, 0.9)
    expect(p1[1].loss.toFixed(4)).toBe('0.3775')
    expect(stepsToReach(p1, 0.175)).toBe(29)
    expect(stepsToReach(lineDescent(TOY.xs, TOY.ys, { lr: 0.2, steps: 60 }), 0.175)).toBe(14)
    expect(lineDescent(TOY.xs, TOY.ys, { lr: 0.25, steps: 60 })[60].loss).toBeGreaterThan(1e3)
    expect((2 / ((9 + Math.sqrt(61)) / 2)).toFixed(3)).toBe('0.238')
    expect(((9 + Math.sqrt(61)) / 2).toFixed(3)).toBe('8.405')
  })

  it('part 03: degree 1, 3, 9 and ridge 0.01 errors', () => {
    const e1 = polyErrors(1)
    const e3 = polyErrors(3)
    const e9 = polyErrors(9)
    const r9 = polyErrors(9, 0.01)
    expect([e1.train.toFixed(3), e1.valid.toFixed(3)]).toEqual(['0.390', '0.291'])
    expect([e3.train.toFixed(3), e3.valid.toFixed(3)]).toEqual(['0.061', '0.060'])
    expect([e9.train.toFixed(3), e9.valid.toFixed(3)]).toEqual(['0.000', '2.238'])
    expect([r9.train.toFixed(3), r9.valid.toFixed(3)]).toEqual(['0.047', '0.053'])
    expect(r9.valid).toBeLessThan(e3.valid)
  })

  it('part 04: 0.881, 0.127, 2.127; losses 0.693, 0.511, 0.103; 96.3% and 97.5%', () => {
    expect(sigmoid(2).toFixed(3)).toBe('0.881')
    expect(crossEntropy(sigmoid(2), 1).toFixed(3)).toBe('0.127')
    expect(crossEntropy(sigmoid(2), 0).toFixed(3)).toBe('2.127')
    expect(to(crossEntropy(sigmoid(2), 0) / crossEntropy(sigmoid(2), 1), 0)).toBe(17)
    const { train, test } = splitSets('blobs')
    const r = trainLogistic(train.X, train.y, { epochs: 300 })
    expect(r.losses[0].toFixed(3)).toBe('0.693')
    expect(r.losses[1].toFixed(3)).toBe('0.511')
    expect(r.losses[300].toFixed(3)).toBe('0.103')
    expect(pct(accuracy(logisticPredict(r.w, train.X), train.y))).toBe('96.3')
    expect(pct(accuracy(logisticPredict(r.w, test.X), test.y))).toBe('97.5')
  })

  it('part 05: the moons confusion matrix at 0.5 and 0.9; 0.85, 0.889, 0.8; 5-fold errors', () => {
    const { train, test } = splitSets('moons')
    const w = trainLogistic(train.X, train.y).w
    const c5 = confusion(logisticPredict(w, test.X, 0.5), test.y)
    expect(c5).toEqual({ tp: 36, fp: 7, tn: 33, fn: 4 })
    const s5 = scores(c5)
    expect([s5.accuracy.toFixed(3), s5.precision.toFixed(3), s5.recall.toFixed(3)]).toEqual(['0.863', '0.837', '0.900'])
    const c9 = confusion(logisticPredict(w, test.X, 0.9), test.y)
    const s9 = scores(c9)
    expect([s9.precision.toFixed(3), s9.recall.toFixed(3)]).toEqual(['1.000', '0.625'])
    expect(c9.fn).toBe(15)
    const hand = scores({ tp: 40, fp: 5, tn: 45, fn: 10 })
    expect([hand.accuracy.toFixed(2), hand.precision.toFixed(3), hand.recall.toFixed(1)]).toEqual(['0.85', '0.889', '0.8'])
    expect(crossValidatePoly(REG_TRAIN, 1, 0, 5).toFixed(3)).toBe('0.699')
    expect(crossValidatePoly(REG_TRAIN, 3, 0, 5).toFixed(3)).toBe('0.239')
    expect(crossValidatePoly(REG_TRAIN, 5, 0, 5).toFixed(3)).toBe('0.230')
    close(scores({ tp: 0, fp: 0, tn: 990, fn: 10 }).accuracy, 0.99)
  })

  it('part 06: 1, 2, 3, 8, 9, 10 to centres 2 and 9 with inertia 4; blobs in 5, 93.8%; moons 85.0%', () => {
    const r = kmeans([[1], [2], [3], [8], [9], [10]], 2, { init: [[1], [2]] })
    close(r.history[1].centres[1][0], 6.4)
    expect(r.centres).toEqual([[2], [9]])
    expect(r.iterations).toBe(3)
    close(r.inertia, 4)
    const alt = kmeans([[1], [2], [3], [8], [9], [10]], 2, { init: [[9], [10]] })
    close(alt.history[1].centres[0][0], 4.6)
    expect(alt.centres).toEqual([[2], [9]])
    const { train } = splitSets('blobs')
    const km = kmeans(train.X, 2, { seed: 1 })
    expect(km.iterations).toBe(5)
    expect(pct(clusterPurity(km.assign, train.y))).toBe('93.8')
    expect(km.centres.map((c) => c.map((v) => v.toFixed(2)))).toEqual([['-0.95', '-0.95'], ['1.01', '0.83']])
    expect(pct(runModel('moons', 'kmeans').trainAcc)).toBe('85.0')
  })

  it('part 07: margin 2.828 and hinge 0.6, 0, 0.7; C sweep 22, 12, 10 and 2.005, 1.300, 0.701; 97.5%', () => {
    const X = [[1, 1], [-1, -1]]
    const two = trainSVM(X, [1, 0], { C: 100 })
    expect(linearMargin(two, X, [1, 0]).width.toFixed(3)).toBe('2.828')
    close(hinge(1, 0.4), 0.6)
    expect(hinge(1, 1.5)).toBe(0)
    close(hinge(-1, -0.3), 0.7)
    const { train, test } = splitSets('blobs')
    const out = [0.1, 1, 10].map((C) => {
      const m = trainSVM(train.X, train.y, { C, seed: 1 })
      return [m.support.length, linearMargin(m, train.X, train.y).width.toFixed(3), pct(accuracy(m.predict(test.X), test.y))]
    })
    expect(out).toEqual([[22, '2.005', '97.5'], [12, '1.300', '97.5'], [10, '0.701', '97.5']])
  })

  it('part 08: 25 two ways; (1, 0)·(2, 3) gives 4; circles 51.2% with 76, RBF 100.0% with 25', () => {
    const f = quadFeatures([1, 0])
    const g = quadFeatures([2, 3])
    close(f.reduce((s, v, i) => s + v * g[i], 0), 4)
    const lin = runModel('circles', 'linear')
    const rbf = runModel('circles', 'rbf')
    expect([pct(lin.testAcc), lin.supportCount]).toEqual(['51.2', 76])
    expect([pct(rbf.testAcc), rbf.supportCount]).toEqual(['100.0', 25])
  })
})
