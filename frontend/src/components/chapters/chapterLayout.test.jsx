/**
 * @vitest-environment jsdom
 *
 * The margin-rail rule, checked on what the chapters actually render.
 *
 * A wide lesson page is two columns: prose on the left, and beside it the
 * figure it talks about or the cards that go with it (Rail). A block that
 * stands alone under a Part instead is a 42rem to 78ch column, left aligned
 * in a 92rem page, and 151 of those are what made the lessons read as one
 * full side and one empty side. So, on every page of every chapter:
 *
 *  - no Prose directly under a Part, unless it is `solo` (centred on purpose);
 *  - no Takeaway, RealWorld or Trap directly under a Part: they go in a Rail,
 *    or in a Row beside another card;
 *  - no Row with one child, and no `cols={n}` Row whose children do not fill
 *    whole rows, which leaves an empty cell at the end.
 *
 * Figures, worked examples and self-checks may run at full width: each one
 * lays itself out across the page.
 *
 * The roster is read from chapterRegistry.js, so a new chapter is checked
 * without anyone remembering to list it here.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { chapterPagesFor } from './chapterPages.js'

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

const here = dirname(fileURLToPath(import.meta.url))
const registry = readFileSync(join(here, 'chapterRegistry.js'), 'utf-8')
const CHAPTERS = [...registry.matchAll(/^\s*(\w+): lazy\(\(\) => import\('\.\/(\w+)\.jsx'\)\)/gm)]
  .map(([, id, file]) => ({ id, file }))

const render = (ui) => renderBare(ui, { wrapper: MemoryRouter })

const LONE = [
  ['.chapter-prose:not(.is-solo)', 'Prose on its own'],
  ['.chapter-takeaway', 'Takeaway on its own'],
  ['.chapter-real', 'RealWorld on its own'],
  ['.chapter-trap', 'Trap on its own'],
]

/**
 * Maths written as plain text: `2^n`, `e^(iθ)`, `p_k`, `k_eff`. JSX text and
 * string props are not typeset, so these print with a literal caret or
 * underscore. Write `<sup>`/`<sub>`, Unicode (2ⁿ, pₖ), words, or MathText.
 * KaTeX's hidden TeX source, code and IBM device names (ibm_fez) are skipped.
 */
const RAW_MATH = /[A-Za-z0-9)\]}⟩|]\^[-−{(A-Za-z0-9]|[A-Za-zα-ωΑ-Ω]_[{A-Za-z0-9]/g

/**
 * Chapters written before the check existed that still print raw maths
 * (2026-10). The list only shrinks: a chapter that comes clean fails until it
 * is taken off, and a chapter not on it must stay clean.
 */
const RAW_MATH_DEBT = new Set([
  'phase_estimation', 'fault_tolerant_quantum_computing', 'qft', 'hamiltonian_simulation',
  'shors_algorithm', 'quantum_networking', 'grovers_algorithm', 'deutsch_jozsa', 'surface_code',
  'qaoa', 'qubit_modalities', 'cryogenics_and_control', 'vqe', 'quantum_chemistry', 'quantum_walks',
  'quantum_machine_learning', 'variational_quantum_algorithms', 'trapped_ions_and_atoms',
  'quantum_error_correction', 'multi_qubit_system', 'diamond_and_spin_qubits',
])

function rawMathIn(container) {
  const copy = container.cloneNode(true)
  copy.querySelectorAll('.katex-mathml, code, pre, script, style').forEach((n) => n.remove())
  const text = copy.textContent.replaceAll('ibm_', 'ibm-')
  return [...text.matchAll(RAW_MATH)].map((m) => text.slice(Math.max(0, m.index - 20), m.index + 12).replace(/\s+/g, ' '))
}

function offendersIn(container) {
  const out = []
  for (const part of container.querySelectorAll('.chapter-part')) {
    for (const [selector, what] of LONE) {
      const n = part.querySelectorAll(`:scope > ${selector}`).length
      if (n) out.push(`${part.id}: ${what}${n > 1 ? ` x${n}` : ''}`)
    }
    for (const row of part.querySelectorAll('.chapter-row')) {
      const n = row.children.length
      const cols = Number((row.className.match(/is-cols-(\d)/) || [])[1])
      if (n < 2) out.push(`${part.id}: Row with ${n} child`)
      else if (cols && n % cols !== 0) out.push(`${part.id}: Row cols=${cols} with ${n} children`)
    }
  }
  return out
}

describe('chapter layout: nothing stands alone beside half a page of nothing', () => {
  it('reads the whole roster', () => {
    expect(CHAPTERS.length).toBeGreaterThanOrEqual(31)
  })

  for (const { id, file } of CHAPTERS) {
    it(id, async () => {
      const { default: Chapter } = await import(`./${file}.jsx`)
      const pages = chapterPagesFor(id)
      const found = []
      const raw = []
      for (let i = 0; i < pages.length; i += 1) {
        if (pages[i].practice) continue
        const { container, unmount } = render(<Chapter page={i} />)
        for (const o of offendersIn(container)) found.push(`${pages[i].slug} ${o}`)
        for (const r of rawMathIn(container)) raw.push(`${pages[i].slug}: …${r}…`)
        unmount()
      }
      expect(found).toEqual([])
      if (RAW_MATH_DEBT.has(id)) {
        expect(raw.length, `${id} prints no raw maths now: take it off RAW_MATH_DEBT`).toBeGreaterThan(0)
      } else {
        expect(raw, 'raw ^ or _ maths printed as text').toEqual([])
      }
      // Mounting every page of a chapter takes a few seconds on its own, and
      // more when the full suite is running beside it.
    }, 60_000)
  }
})
