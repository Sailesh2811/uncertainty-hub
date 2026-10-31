/**
 * @vitest-environment jsdom
 *
 * The crystal lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import CrystalLab from './CrystalLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'crystal_structure.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const pick = (group, name) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(name))
const slide = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } })
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('CrystalLab', () => {
  afterEach(cleanup)

  it('experiment 1: square, hexagonal and rectangular cells and zones', () => {
    render(<CrystalLab lesson={lesson} />)
    pick('Bench', 'Lattice')
    pick('Lattice', 'Square')
    expect([read('Wigner-Seitz sides'), read('Primitive cell area'), read('Brillouin zone area')]).toEqual(['4', '1.000', '39.48'])
    pick('Lattice', 'Hexagonal')
    expect([read('Wigner-Seitz sides'), read('Primitive cell area'), read('Brillouin zone area')]).toEqual(['6', '0.866', '45.59'])
    pick('Lattice', 'Rectangular')
    expect([read('Primitive cell area'), read('Brillouin zone area')]).toEqual(['1.500', '26.32'])
    slide('Side ratio b/a', 2)
    expect([read('Primitive cell area'), read('Brillouin zone area'), read('Cell area × zone area')]).toEqual(['2.000', '19.74', '39.48'])
    for (const v of ['Wigner-Seitz sides: 4', 'Primitive cell area: 1.000', 'Brillouin zone area: 39.48', 'Wigner-Seitz sides: 6',
      'Primitive cell area: 0.866', 'Brillouin zone area: 45.59', 'Primitive cell area: 1.500', 'Brillouin zone area: 26.32',
      'Primitive cell area: 2.000', 'Brillouin zone area: 19.74', 'stays at 39.48']) {
      expect(steps(0)).toContain(v)
    }
  })

  it('experiment 2: copper as FCC, BCC and simple cubic', () => {
    render(<CrystalLab lesson={lesson} />)
    pick('Bench', 'Diffraction')
    pick('Material', 'Copper')
    pick('X-rays', 'Cu Kα')
    expect([read('First line'), read('First line at 2θ'), read('Missing before it')]).toEqual(['(111)', '43.32°', '(100), (110)'])
    pick('Structure', 'BCC')
    expect([read('First line'), read('First line at 2θ'), read('Missing before it')]).toEqual(['(110)', '35.08°', '(100)'])
    pick('Structure', 'Simple cubic')
    expect([read('First line'), read('First line at 2θ'), read('Missing before it')]).toEqual(['(100)', '24.61°', 'none'])
    pick('Structure', 'FCC')
    expect(read('a from the first line')).toBe('3.615 Å')
    for (const v of ['First line: (111)', 'First line at 2θ: 43.32°', 'Missing before it: (100), (110)', '(110) at 35.08°',
      'Missing before it: (100).', '(100) at 24.61°', 'Missing before it: none', 'a from the first line: 3.615 Å']) {
      expect(steps(1)).toContain(v)
    }
  })

  it('experiment 3: silicon loses (200), and Mo Kα moves the pattern', () => {
    const { container } = render(<CrystalLab lesson={lesson} />)
    pick('Bench', 'Diffraction')
    pick('Material', 'Silicon')
    expect([read('First line'), read('First line at 2θ'), read('Lines below 150°')]).toEqual(['(111)', '28.44°', '8'])
    const table = () => [...container.querySelectorAll('table[aria-label="Powder lines"] tbody tr')].map((r) => r.textContent)
    expect(table()[1]).toContain('(220)')
    expect(table()[1]).toContain('47.30°')
    expect(table().some((r) => r.startsWith('(200)'))).toBe(false)
    pick('Structure', 'FCC')
    expect(table().find((r) => r.startsWith('(200)'))).toContain('32.96°')
    pick('Structure', 'Diamond')
    pick('X-rays', 'Mo Kα')
    expect([read('First line at 2θ'), read('Lines below 150°'), read('a from the first line')]).toEqual(['13.01°', '9', '5.431 Å'])
    for (const v of ['(111) at 28.44°', 'Lines below 150°: 8', '(220) at 47.30°', '(200) appears at 32.96°',
      'First line at 2θ: 13.01°', 'Lines below 150°: 9', 'a from the first line: 5.431 Å']) {
      expect(steps(2)).toContain(v)
    }
  })

  it('the Ewald bench finds (1, 0) at 104.88° and nothing at 100°', () => {
    render(<CrystalLab lesson={lesson} />)
    pick('Bench', 'Ewald')
    expect(read('Angle that meets (1, 0)')).toBe('104.88°')
    expect(read('Reflections')).toBe('none')
    slide('Incidence angle', 104.88)
    expect(read('Reflections')).toBe('(1, 0)')
  })
})
