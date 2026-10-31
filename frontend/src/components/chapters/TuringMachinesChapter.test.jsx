/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Turing Machines and Reversible Computing.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/complexity/turing.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TuringMachinesChapter from './TuringMachinesChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  run, INCREMENT, PALINDROME, UNARY_ADD, RUNAWAY, stateCount, palindromeSteps, seconds, YEAR,
  bruteForce, checkCost, EXAMPLE_CNF, GRAPHS, colouringToSat, reductionClauses, countColourings,
  landauer, joulesToEv, bitsLost, AND_TABLE, XOR_TABLE, entropy, KB, permutation, moved, TOFFOLI, FREDKIN,
  toffoliNand, ADDER_PRESETS, adderReport, adderRun, ADDER_COMPUTE,
} from '../../lib/complexity/turing.js'
import { duration } from './figures/tuShared.js'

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

const LESSON = 'turing_machines_and_reversibility'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)

let cached = null
function allText() {
  if (cached) return cached
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<TuringMachinesChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  cached = text
  return text
}
// Self check answers render only after "Show the answer", so the source is
// searched as well as the rendered pages.
const SOURCE = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'TuringMachinesChapter.jsx'), 'utf8')
const has = (s) => expect(`${allText()} ${SOURCE}`).toContain(s)

describe('TuringMachinesChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<TuringMachinesChapter page={i} />)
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
      const { container, unmount } = render(<TuringMachinesChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  }, 30000)

  it('puts the cover first and the exit on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<TuringMachinesChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    for (const id of ['electronics_for_quantum', 'multi_qubit_system', 'gate_decomposition']) {
      expect(first.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    first.unmount()

    const last = render(<TuringMachinesChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('Further reading')
    for (const id of ['deutsch_jozsa', 'complexity_classes']) {
      expect(last.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(11)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/TuringMachinesChapter\.jsx/)
    expect(json.simulation.type).toBe('turing_machine_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 02: increment 1011 to 1100 in 8 steps, 111 to 1000 in 8, three states; unary in 8', () => {
    expect([run(INCREMENT, '1011').output, run(INCREMENT, '1011').steps]).toEqual(['1100', 8])
    expect([run(INCREMENT, '111').output, run(INCREMENT, '111').steps]).toEqual(['1000', 8])
    expect(stateCount(INCREMENT)).toBe(3)
    expect([run(UNARY_ADD, '111+11').output, run(UNARY_ADD, '111+11').steps]).toEqual(['11111', 8])
    for (const s of ['1011 becomes 1100 in 8 steps', 'Three states are enough', 'writes 1000', '111+11 into 11111', 'Three moves over 111']) has(s)
  })

  it('part 03: the runaway machine is still running at 1,000 steps', () => {
    expect(run(RUNAWAY, '1', 1000).result).toBe('running')
    has('still running at 1,000 steps')
  })

  it('part 04: (n + 1)(n + 2)/2 steps; 45, 153, 561; ratios 3.40 and 3.67', () => {
    expect([8, 16, 32].map(palindromeSteps)).toEqual([45, 153, 561])
    expect(fix(palindromeSteps(16) / palindromeSteps(8), 2)).toBe('3.40')
    expect(fix(palindromeSteps(32) / palindromeSteps(16), 2)).toBe('3.67')
    expect(100 * 50).toBe(5000)
    for (const s of ['(n + 1)(n + 2)/2', '45 at n = 8', '153 at n = 16', '561 at n = 32', '3.40, then 3.67', '9 × 10 / 2 = 45', '5,000 steps', '2,500']) has(s)
  })

  it('part 05: growth times, SAT brute force and its check', () => {
    expect(duration(seconds('exp', 20))).toBe('1.05 ms')
    expect(duration(seconds('exp', 40))).toBe('18.3 min')
    expect(duration(seconds('exp', 60))).toBe('36.5 years')
    expect(duration(seconds('exp', 100))).toBe('4.02 × 10¹³ years')
    expect(duration(seconds('n3', 100))).toBe('1.00 ms')
    expect(fix(2 ** 60 / 1e18, 2)).toBe('1.15')
    expect(fix(seconds('exp', 60) / YEAR, 1)).toBe('36.5')
    const b = bruteForce(EXAMPLE_CNF)
    expect([b.tried, b.count, b.total]).toEqual([3, 2, 8])
    expect(b.found).toEqual([false, true, false])
    expect(checkCost(EXAMPLE_CNF, [true, false, true]).reads).toBe(5)
    for (const s of ['1.05 ms at n = 20', '18.3 min at n = 40', '36.5 years at n = 60', '4.02 × 10¹³ years at n = 100',
      'tried 3 of the 8', '2 of the 8 satisfy', '1 + 2 + 1 + 1 = 5 reads', '1.15 × 10¹⁸', '1.15 × 10⁹ s']) has(s)
  })

  it('part 06: the reduction, 21, 31 and 34 clauses, 85 and 675 tries, 6 colourings', () => {
    const rows = ['triangle', 'kite', 'k4'].map((k) => {
      const g = GRAPHS[k]
      const { cnf, variables } = colouringToSat(g.vertices, g.edges)
      return [variables, cnf.length, bruteForce(cnf, variables).tried]
    })
    expect(rows).toEqual([[9, 21, 85], [12, 31, 675], [12, 34, 4096]])
    expect(reductionClauses(4, 6)).toBe(34)
    expect(countColourings(3, GRAPHS.triangle.edges)).toBe(6)
    for (const s of ['9 variables, 21 clauses, found after 85 of 512', '12 variables, 31 clauses, found after 675 of 4,096',
      '34 clauses and no colouring', '4 + 12 + 18 = 34', 'has 6 proper 3-colourings', 'Also 6']) has(s)
  })

  it('part 07: Landauer 2.87 × 10⁻²¹ J, 0.0179 eV, 1.91 × 10⁻²⁵ J, 15,000, a gigabyte, AND 1.19 bits', () => {
    expect(KB).toBe(1.380649e-23)
    expect(landauer(300).toExponential(2)).toBe('2.87e-21')
    expect(fix(joulesToEv(landauer(300)), 4)).toBe('0.0179')
    expect(landauer(0.02).toExponential(2)).toBe('1.91e-25')
    expect(Math.round(landauer(300) / landauer(0.02))).toBe(15000)
    expect((8e9 * landauer(300)).toExponential(2)).toBe('2.30e-11')
    expect(fix(entropy([0.75, 0.25]), 3)).toBe('0.811')
    expect(fix(bitsLost(AND_TABLE), 2)).toBe('1.19')
    expect(fix(bitsLost(XOR_TABLE), 2)).toBe('1.00')
    expect((bitsLost(AND_TABLE) * landauer(300)).toExponential(2)).toBe('3.41e-21')
    for (const s of ['2.87 × 10⁻²¹ J', '0.0179 eV', '1.91 × 10⁻²⁵ J', '15,000 times less', '2.30 × 10⁻¹¹ J', '0.811 bits',
      'AND destroys 1.19 bits', '3.41 × 10⁻²¹ J', '1.380649 ×']) has(s)
  })

  it('part 08: Toffoli swaps 110 and 111, Fredkin 101 and 110, NAND 1, 1, 1, 0', () => {
    expect(moved(permutation([TOFFOLI(0, 1, 2)], 3))).toEqual([[6, 7], [7, 6]])
    expect(moved(permutation([FREDKIN(0, 1, 2)], 3))).toEqual([[5, 6], [6, 5]])
    expect([[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => toffoliNand(a, b))).toEqual([1, 1, 1, 0])
    for (const s of ['swaps 110 and 111', 'swaps 101 and 110', 'it gives 1, 1, 1, 0', 'six CNOTs and seven T gates']) has(s)
  })

  it('part 09: 4, 6 and 10 gates, 3, 3 and 0 garbage wires, the worked input', () => {
    expect(adderReport(ADDER_PRESETS.compute.gates)).toMatchObject({ gates: 4, garbage: 3, toffolis: 2 })
    expect(adderReport(ADDER_PRESETS.copy.gates)).toMatchObject({ gates: 6, garbage: 3, correct: true })
    expect(adderReport(ADDER_PRESETS.bennett.gates)).toMatchObject({ gates: 10, garbage: 0, toffolis: 4, correct: true })
    expect(adderRun(ADDER_COMPUTE, 1, 1, 0).slice(0, 4)).toEqual([1, 0, 0, 1])
    expect(adderRun(ADDER_PRESETS.bennett.gates, 1, 1, 0).slice(0, 4)).toEqual([1, 1, 0, 0])
    for (const s of ['Compute: 4 gates, 3 garbage wires', 'Compute and copy: 6 gates', '10 gates, 4 of them Toffolis, and no garbage',
      'a, b, c, d = 1, 0, 0, 1', '4 gates leave 3 garbage wires; 10 gates leave none']) has(s)
  })

  it('the quiz keys agree with the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[0].answer).toBe(`${run(INCREMENT, '1011').output}, after ${run(INCREMENT, '1011').steps} steps`)
    expect(quiz[4].answer).toBe('2.87 × 10⁻²¹ J')
    expect((KB * 300).toExponential(2)).toBe('4.14e-21')
    expect(quiz[4].options).toContain('4.14 × 10⁻²¹ J')
    expect(quiz[4].options).toContain('1.91 × 10⁻²⁵ J')
    expect(quiz[5].answer).toBe(String(reductionClauses(4, 6)))
    expect(run(PALINDROME, '0110').steps).toBe(15)
  })
})
