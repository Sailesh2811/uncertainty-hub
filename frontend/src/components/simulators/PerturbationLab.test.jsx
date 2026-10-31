/**
 * @vitest-environment jsdom
 *
 * The approximation lab must mount, and the numbers the guided experiments
 * ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import PerturbationLab from './PerturbationLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'approximation_methods.json',
), 'utf8'))

// Read a fact by its label in the lab's readout; the guided-experiment
// buttons repeat some of the same words.
const read = (label) => [...document.querySelectorAll('dt')].find((dt) => dt.textContent === label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))

describe('PerturbationLab', () => {
  afterEach(cleanup)

  it('experiment 1: second order helps, until it does not', () => {
    render(<PerturbationLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Quartic oscillator'))
    set('Strength of the quartic term lambda', 0.01)
    expect(read('Exact')).toBe('0.507256')
    expect(read('First order')).toBe('0.507500')
    expect(read('Second order')).toBe('0.507237')
    expect(read('Closer to exact')).toBe('Second')
    set('Strength of the quartic term lambda', 0.1)
    expect(read('Exact')).toBe('0.559146')
    expect(read('First order')).toBe('0.575000')
    expect(read('Second order')).toBe('0.548750')
    expect(read('Closer to exact')).toBe('Second')
    set('Strength of the quartic term lambda', 0.3)
    expect(read('Exact')).toBe('0.637992')
    expect(read('First order')).toBe('0.725000')
    expect(read('Second order')).toBe('0.488750')
    expect(read('Closer to exact')).toBe('First')
    set('Strength of the quartic term lambda', 0.1)
    fireEvent.click(group('Level').getByText('n = 1'))
    expect(read('Exact')).toBe('1.769503')
    expect(read('Second order')).toBe('1.668750')
  })

  it('experiment 2: two levels and a near degeneracy', () => {
    render(<PerturbationLab lesson={lesson} />)
    expect(read('Exact lower level')).toBe('−0.0099')
    expect(read('Second order')).toBe('−0.0100')
    expect(read('g/|Δ|')).toBe('0.10')
    set('Gap Delta', 0.05)
    expect(read('Exact lower level')).toBe('−0.0781')
    expect(read('Second order')).toBe('−0.2000')
    expect(read('g/|Δ|')).toBe('2.00')
    set('Gap Delta', 0)
    expect(read('Second order')).toBe('diverges')
    expect(read('Exact lower level')).toBe('−0.1000')
    expect(read('Gap between levels')).toBe('0.200')
  })

  it('experiment 3: the variational bound', () => {
    render(<PerturbationLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Variational'))
    expect(read('⟨H⟩ at this b')).toBe('1.0000')
    set('Trial width b', 0.74)
    expect(read('⟨H⟩ at this b')).toBe('0.6814')
    expect(read('Best width')).toBe('0.742')
    expect(read('Best ⟨H⟩')).toBe('0.6814')
    expect(read('Exact E0')).toBe('0.6680')
    expect(read('Best is above exact by')).toBe('2.0%')
    fireEvent.click(group('Potential').getByText('x²/2 + 0.1x⁴'))
    expect(read('Best ⟨H⟩')).toBe('0.5603')
    expect(read('Exact E0')).toBe('0.5591')
    expect(read('Best is above exact by')).toBe('0.2%')
    fireEvent.click(group('Potential').getByText('x²/2'))
    expect(read('Best width')).toBe('1.000')
    expect(read('Best ⟨H⟩')).toBe('0.5000')
    expect(read('Exact E0')).toBe('0.5000')
  })

  it('the guided experiments quote the values the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const v of ['0.507256', '0.507500', '0.507237', '0.559146', '0.575000', '0.548750', '0.637992', '0.725000', '0.488750',
      '1.769503', '1.668750', '−0.0099', '−0.0100', '−0.0781', '−0.2000', '−0.1000', '0.200', '2.00', '1.0000', '0.6814',
      '0.742', '0.6680', '2.0%', '0.5603', '0.5591', '0.2%', '1.000', '0.5000']) {
      expect(steps).toContain(v)
    }
  })
})
