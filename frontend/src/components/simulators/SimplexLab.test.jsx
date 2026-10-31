/**
 * @vitest-environment jsdom
 *
 * The simplex lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import SimplexLab from './SimplexLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'linear_programming.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const pick = (group, name) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(name))
const slide = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } })
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('SimplexLab', () => {
  afterEach(cleanup)

  it('experiment 1: the factory optimum, a tie, and more plant 2 hours', () => {
    render(<SimplexLab lesson={lesson} />)
    pick('Bench', 'Graphical')
    pick('Problem', 'Factory')
    expect(read('Simplex reports')).toBe('Optimal')
    expect(read('Corner points')).toBe('5')
    expect(read('Best Z')).toBe('36')
    expect(read('Best corners')).toBe('(2, 6)')
    slide('Objective coefficient c2', 2)
    expect(read('Best Z')).toBe('18')
    expect(read('Best corners')).toBe('(4, 3) and (2, 6)')
    slide('Objective coefficient c2', 5)
    slide('Right-hand side b2', 20)
    expect(read('Best Z')).toBe('45')
    expect(read('Best corners')).toBe('(0, 9)')
    for (const v of ['Optimal', 'Corner points: 5', 'Best Z: 36', '(2, 6)', 'Best Z: 18', '(4, 3) and (2, 6)', 'Best Z: 45', '(0, 9)']) {
      expect(steps(0)).toContain(v)
    }
  })

  it('experiment 2: the factory by the largest coefficient and by Bland', () => {
    const { container } = render(<SimplexLab lesson={lesson} />)
    pick('Bench', 'Tableau')
    pick('Problem', 'Factory')
    pick('Entering rule', 'Largest coefficient')
    pick('Start', 'Big M')
    expect(container.textContent).toContain('Entering: x2. Leaving: s2.')
    fireEvent.click(screen.getByText('Next tableau'))
    expect(read('Point (decision variables)')).toBe('(0, 6)')
    expect(read('Z row value')).toBe('30')
    fireEvent.click(screen.getByText('Next tableau'))
    expect(read('Point (decision variables)')).toBe('(2, 6)')
    expect(read('Z row value')).toBe('36')
    expect(read('Pivots in all')).toBe('2')
    pick('Entering rule', 'Bland')
    expect(read('Pivots in all')).toBe('3')
    for (let i = 0; i < 3; i += 1) fireEvent.click(screen.getByText('Next tableau'))
    expect(read('Point (decision variables)')).toBe('(2, 6)')
    for (const v of ['Entering: x2. Leaving: s2.', '(0, 6)', 'Z row value: 30', '(2, 6)', 'Z row value: 36', 'Pivots in all: 2', 'Pivots in all: 3']) {
      expect(steps(1)).toContain(v)
    }
  })

  it('experiment 3: shadow prices and their range', () => {
    render(<SimplexLab lesson={lesson} />)
    pick('Bench', 'Duality')
    expect(read('Primal optimum Z')).toBe('36')
    expect(read('Dual optimum W')).toBe('36')
    expect(read('Shadow prices')).toBe('(0, 3/2, 1)')
    expect(read('Range for b2')).toBe('6 to 18')
    slide('Plant 2 hours b2', 14)
    expect(read('Primal optimum Z')).toBe('39')
    expect(read('Dual optimum W')).toBe('39')
    slide('Plant 2 hours b2', 20)
    expect(read('Primal optimum Z')).toBe('45')
    expect(read('Shadow prices')).toBe('(0, 0, 5/2)')
    for (const v of ['Primal optimum Z: 36', 'Dual optimum W: 36', 'Shadow prices: (0, 3/2, 1)', 'Range for b2: 6 to 18', 'Primal optimum Z: 39', 'Dual optimum W: 39', 'Primal optimum Z: 45', 'Shadow prices: (0, 0, 5/2)']) {
      expect(steps(2)).toContain(v)
    }
  })

  it('reports infeasible, unbounded and cycling problems honestly', () => {
    const { container } = render(<SimplexLab lesson={lesson} />)
    pick('Bench', 'Tableau')
    pick('Problem', 'Infeasible')
    expect(read('Simplex reports')).toMatch(/^Infeasible/)
    for (let i = 0; i < 3; i += 1) fireEvent.click(screen.getByText('Next tableau'))
    expect(container.textContent).toContain('the problem is infeasible')
    expect(container.textContent).not.toContain('this tableau is optimal')
    pick('Problem', 'Unbounded')
    expect(read('Simplex reports')).toMatch(/^Unbounded/)
    pick('Problem', 'Beale')
    expect(read('Simplex reports')).toMatch(/^Cycling/)
    pick('Entering rule', 'Bland')
    expect(read('Simplex reports')).toBe('Optimal')
  })
})
