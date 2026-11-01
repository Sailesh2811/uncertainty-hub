/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Quantum Kernels and the QSVM.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, captions, the recap and the quiz quote, on the same
 * lib/ml/quantumKernels.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QuantumKernelsChapter from './QuantumKernelsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import { circuitCost } from '../../lib/quantum/quantumKernel.js'
import {
  angleKernel, rbfKernel, featureDimension, swapP0, qubitsFor, kernelSE, shotsFor, gramCost, kernelMatrix, trainSVM,
  svmDecide, compareOn, geometricDifference, concentrationTable, haarMean,
} from '../../lib/ml/quantumKernels.js'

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

const LESSON = 'quantum_kernels_and_qsvm'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const pct = (v) => `${Math.round(v * 100)}%`
const gOf = (d, opts) => { const r = compareOn(d, opts); return geometricDifference(r.Kq, r.Kc) }

describe('QuantumKernelsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QuantumKernelsChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  }, 30000)

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QuantumKernelsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  }, 30000)

  it('puts the cover first and the exit, pointing on to quantum neural networks, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<QuantumKernelsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<QuantumKernelsChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/quantum_neural_networks"]')).not.toBeNull()
    expect(last.container.querySelector('a[href="/projects/quantum-kernel-svm"]')).not.toBeNull()
    expect(last.container.querySelector('a[href="/projects/provable-quantum-kernel-speedup"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Further reading')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(8)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('advance')
    expect(json.chapter).toMatch(/QuantumKernelsChapter\.jsx/)
    expect(json.simulation.type).toBe('quantum_kernel_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(q[0].answer).toBe(String(swapP0(0.25)))
    expect(q[1].answer).toBe(shotsFor(0.25, 0.01, 'cu').toLocaleString('en-US'))
    expect(q[1].options).toContain(shotsFor(0.25, 0.01, 'swap').toLocaleString('en-US'))
    expect(q[2].answer).toMatch(/n multiplications/)
    expect(q[3].answer).toBe(`${compareOn('adhoc').quantum.support}, one per support vector`)
    expect(q[3].options).toContain(`${gramCost(15, 0, 1).train}, one per training pair`)
    expect(q[4].answer).toBe('Estimating the kernel entries')
    expect(q[5].answer).toMatch(/^The classical kernel can do about as well/)
    expect(q[6].explanation).toContain('0.215')
    expect(q[6].explanation).toContain('0.0051')
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 0.770 against 0.607 at a gap of 1; 0.848 × 0.961 = 0.815; 1,024 amplitudes at 10 qubits; 0 at π', () => {
    expect(angleKernel([0], [1])).toBeCloseTo(0.770, 3)
    expect(rbfKernel([0], [1], 0.5)).toBeCloseTo(0.607, 3)
    expect(Math.cos(0.4) ** 2).toBeCloseTo(0.848, 3)
    expect(Math.cos(0.2) ** 2).toBeCloseTo(0.961, 3)
    expect(angleKernel([0.4, 1.0], [1.2, 0.6])).toBeCloseTo(0.815, 3)
    expect(featureDimension(10)).toBe(1024)
    close(angleKernel([0], [Math.PI]), 0)
  })

  it('part 02: the two-qubit ZZ measuring circuit has 8 CX, 6 after compiling', () => {
    const cost = circuitCost(2, { reps: 2, entangle: true })
    expect(cost.cx).toBe(8)
    expect(cost.cx2).toBe(6)
  })

  it('part 03: ±0.0137 against ±0.0306, 1,875 against 9,375, 5 qubits, 210 circuits, 2.1 times at k = 0.9', () => {
    expect(kernelSE(0.25, 1000, 'cu')).toBeCloseTo(0.0137, 4)
    expect(kernelSE(0.25, 1000, 'swap')).toBeCloseTo(0.0306, 4)
    expect(shotsFor(0.25, 0.01, 'cu')).toBe(1875)
    expect(shotsFor(0.25, 0.01, 'swap')).toBe(9375)
    expect(qubitsFor(2, 'swap')).toBe(5)
    expect(gramCost(15, 7, 1000)).toEqual({ train: 105, test: 105, circuits: 210, shots: 210000 })
    expect(gramCost(1000, 0, 1).train).toBe(499500)
    expect(1.9 / 0.9).toBeCloseTo(2.1, 1)
    const s100 = compareOn('adhoc', { shots: 100, seed: 1 })
    expect(s100.quantum.minEig).toBeCloseTo(-0.086, 3)
    expect(s100.quantum.testAcc).toBe(1)
  })

  it('part 04: support vectors at 1 and 3 on a line; 7 of 15 for ZZ, 13 for RBF; 7 of 7 against 6 of 7', () => {
    const X = [[0], [1], [3], [4]]
    const y = [-1, -1, 1, 1]
    const K = kernelMatrix(X, X, (a, b) => a[0] * b[0] + 1)
    const m = trainSVM(K, y, { C: 100 })
    expect([...m.support].sort()).toEqual([1, 2])
    const f = svmDecide(K, m, y)
    expect(f[1]).toBeCloseTo(-1, 4)
    expect(f[2]).toBeCloseTo(1, 4)
    const mid = svmDecide([[2 * 0 + 1, 2 * 1 + 1, 2 * 3 + 1, 2 * 4 + 1]], m, y)[0]
    expect(mid).toBeCloseTo(0, 4)
    const a = compareOn('adhoc')
    expect([a.quantum.support, a.classical.support, a.nTrain]).toEqual([7, 13, 15])
    expect(Math.round(a.quantum.testAcc * a.nTest)).toBe(7)
    expect(Math.round(a.classical.testAcc * a.nTest)).toBe(6)
  })

  it('part 05: 100/86, 86/100, 67/100; alignment 0.360 and 0.118, rings 0.147 and 0.360; angle map 4 of 7', () => {
    const a = compareOn('adhoc')
    const r = compareOn('rings')
    const b = compareOn('blobs')
    expect([pct(a.quantum.testAcc), pct(a.classical.testAcc)]).toEqual(['100%', '86%'])
    expect([pct(r.quantum.testAcc), pct(r.classical.testAcc)]).toEqual(['86%', '100%'])
    expect([pct(b.quantum.testAcc), pct(b.classical.testAcc)]).toEqual(['67%', '100%'])
    expect(Math.round(b.quantum.testAcc * b.nTest)).toBe(4)
    expect(b.nTest).toBe(6)
    for (const x of [a, r, b]) {
      expect(x.quantum.trainAcc).toBe(1)
      expect(x.classical.trainAcc).toBe(1)
    }
    expect(a.quantum.alignment.toFixed(3)).toBe('0.360')
    expect(a.classical.alignment.toFixed(3)).toBe('0.118')
    expect(r.quantum.alignment.toFixed(3)).toBe('0.147')
    expect(r.classical.alignment.toFixed(3)).toBe('0.360')
    const angle = compareOn('adhoc', { map: 'angle' })
    expect(Math.round(angle.quantum.testAcc * angle.nTest)).toBe(4)
    for (const d of ['rings', 'blobs']) {
      const x = compareOn(d, { map: 'angle' })
      expect(x.quantum.testAcc).toBe(x.classical.testAcc)
    }
    for (const d of ['adhoc', 'rings', 'blobs']) {
      const x = compareOn(d, { c: 0.2 })
      expect(x.quantum.testAcc).toBe(x.classical.testAcc)
    }
  })

  it('part 06: g is 4.76, 5.16, 4.13 for ZZ; 1.44, 1.19, 1.16 for the angle map; 1.90, 1.80, 1.68 at c = 0.2', () => {
    expect(['adhoc', 'rings', 'blobs'].map((d) => gOf(d).toFixed(2))).toEqual(['4.76', '5.16', '4.13'])
    expect(['adhoc', 'rings', 'blobs'].map((d) => gOf(d, { map: 'angle' }).toFixed(2))).toEqual(['1.44', '1.19', '1.16'])
    expect(['adhoc', 'rings', 'blobs'].map((d) => gOf(d, { c: 0.2 }).toFixed(2))).toEqual(['1.90', '1.80', '1.68'])
    const r = compareOn('rings')
    expect(geometricDifference(r.Kc, r.Kc)).toBeCloseTo(1, 1)
  })

  it('part 07: 0.215 to 0.0051, about 40 times; 18,845 and 447 shots; c = 0.02 gives 0.115, 22 times, 1,629 shots', () => {
    const wide = concentrationTable(1)
    const at = (t, n) => t.find((x) => x.n === n)
    expect(at(wide, 2).sd.toFixed(3)).toBe('0.215')
    expect(at(wide, 8).sd.toFixed(4)).toBe('0.0051')
    expect(at(wide, 8).mean.toFixed(4)).toBe('0.0050')
    expect(Math.round(at(wide, 2).sd / at(wide, 8).sd)).toBe(42)
    expect(at(wide, 8).shotsToResolve).toBe(18845)
    expect(at(wide, 2).shotsToResolve).toBe(447)
    // A 100-point training set needs 4,950 entries.
    expect(Math.round((gramCost(100, 0, 1).train * 18845) / 1e6)).toBe(93)
    const narrow = concentrationTable(0.02)
    expect(at(narrow, 8).sd.toFixed(3)).toBe('0.115')
    expect(Math.round(at(narrow, 8).sd / at(wide, 8).sd)).toBe(22)
    expect(at(narrow, 8).shotsToResolve).toBe(1629)
    expect(haarMean(20)).toBeCloseTo(9.5e-7, 8)
  })

  it('the guided experiments quote the lab', () => {
    const steps = JSON.parse(readFileSync(contentPath(), 'utf8')).guided_experiments.map((e) => e.steps.join(' '))
    expect(steps[0]).toContain('7 of 15')
    expect(steps[0]).toContain('13 of 15')
    expect(steps[0]).toContain('−0.086')
    expect(steps[1]).toContain(`g = ${gOf('blobs').toFixed(2)}`)
    expect(steps[1]).toContain(`g = ${gOf('blobs', { c: 0.2 }).toFixed(2)}`)
    expect(steps[1]).toContain(`g = ${gOf('blobs', { map: 'angle' }).toFixed(2)}`)
    const conc = concentrationTable(1)
    expect(steps[2]).toContain(conc[0].sd.toFixed(4))
    expect(steps[2]).toContain(conc[6].sd.toFixed(4))
    expect(steps[2]).toContain(conc[6].shotsToResolve.toLocaleString('en-US'))
    expect(steps[2]).toContain(concentrationTable(0.02)[6].sd.toFixed(4))
    expect(steps[2]).toContain(concentrationTable(0.02)[6].shotsToResolve.toLocaleString('en-US'))
  })
})
