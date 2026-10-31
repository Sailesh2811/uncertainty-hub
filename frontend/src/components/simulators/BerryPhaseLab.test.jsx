/**
 * @vitest-environment jsdom
 *
 * The Berry phase lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import BerryPhaseLab from './BerryPhaseLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'advance', 'topological_matter.json',
), 'utf8'))

afterEach(cleanup)

// Groups and sliders are found by aria-label rather than getByRole: guided
// experiment text may be typeset by KaTeX, and jsdom's <math> elements break
// the accessible-name walk getByRole does.
const group = (label) => document.querySelector(`[role="group"][aria-label="${label}"]`)
const press = (label, name) => fireEvent.click(within(group(label)).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const slide = (label, value) => fireEvent.change(document.querySelector(`input[type="range"][aria-label="${label}"]`), { target: { value: String(value) } })
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('BerryPhaseLab', () => {
  it('experiment 1: the product of overlaps converges to −Ω/2', () => {
    render(<BerryPhaseLab lesson={lesson} />)
    slide('Cone angle θ', 60)
    expect([fact('omega'), fact('exact')]).toEqual(['1.000', '−90.0'])
    press('Points', 'N = 3')
    expect(fact('discrete')).toBe('−57.3')
    press('Points', 'N = 8')
    expect(fact('discrete')).toBe('−86.4')
    press('Points', 'N = 32')
    expect(fact('discrete')).toBe('−89.8')
    slide('Cone angle θ', 90)
    expect(fact('discrete')).toBe('−180.0')
    press('Points', 'N = 3')
    expect(fact('discrete')).toBe('−180.0')
    slide('Cone angle θ', 30)
    expect(fact('exact')).toBe('−24.1')
    for (const s of ['Ω = 1.000 and the exact phase −90.0°', 'N = 3 and read the product of overlaps: −57.3°', 'N = 8: −86.4°',
      'N = 32: −89.8°', 'read −180.0° both times', 'exact phase −24.1°']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: edge states exist only while the chain winds', () => {
    render(<BerryPhaseLab lesson={lesson} />)
    press('Bench', 'SSH chain')
    slide('Intracell v', 0.5)
    expect([fact('winding'), fact('gap'), fact('lowest'), fact('site1'), fact('decay')])
      .toEqual(['1', '1.00', '7.32 × 10⁻⁴', '0.375', '1.44'])
    slide('Intracell v', 0.75)
    expect(fact('lowest')).toBe('0.0249')
    slide('Intracell v', 1)
    expect([fact('winding'), fact('gap')]).toEqual(['undefined', '0.00'])
    slide('Intracell v', 1.5)
    expect([fact('winding'), fact('gap'), fact('lowest'), fact('decay')]).toEqual(['0', '1.00', '0.584', '·'])
    for (const s of ['winding number 1, the bulk gap 1.00, the smallest |E| 7.32 × 10⁻⁴, the weight on site 1 0.375 and the edge decay length 1.44 cells',
      'smallest |E| 0.0249', 'winding number undefined and the bulk gap 0.00', 'winding number 0, the bulk gap 1.00 and the smallest |E| 0.584'])
      expect(steps(1)).toContain(s)
  })

  it('experiment 3: the Chern number and the strip', () => {
    render(<BerryPhaseLab lesson={lesson} />)
    press('Bench', 'Chern insulator')
    slide('Mass m', 1)
    expect([fact('chern'), fact('gap'), fact('strip')]).toEqual(['1', '2.00', '0.000'])
    slide('Mass m', -1)
    expect([fact('chern'), fact('strip')]).toEqual(['−1', '0.000'])
    slide('Mass m', 2)
    expect([fact('chern'), fact('gap')]).toEqual(['undefined, gap closed', '0.00'])
    slide('Mass m', 3)
    expect([fact('chern'), fact('gap'), fact('strip')]).toEqual(['0', '2.00', '1.049'])
    for (const s of ['Chern number 1, the bulk gap 2.00 and the smallest |E| on the strip 0.000', 'Chern number −1 and the smallest |E| 0.000',
      'Chern number undefined, gap closed, and the bulk gap 0.00', 'Chern number 0, the bulk gap 2.00 and the smallest |E| on the strip 1.049'])
      expect(steps(2)).toContain(s)
  }, 20000)
})
