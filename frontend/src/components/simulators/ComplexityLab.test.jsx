/**
 * @vitest-environment jsdom
 *
 * The complexity lab must mount, and every number the guided experiments ask
 * the reader to read must be the number the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import ComplexityLab from './ComplexityLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'complexity_classes.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)
const set = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })
const mode = (label) => fireEvent.click(within(document.querySelector('[aria-label="Lab mode"]')).getByText(label))

describe('ComplexityLab', () => {
  afterEach(cleanup)

  it('experiment 1: p = 1/3 gives 0.3333, 0.2593, 0.2099, then under 1% at 47 runs', () => {
    render(<ComplexityLab lesson={lesson} />)
    fireEvent.click(screen.getByText('Set p = 1/3'))
    set('Number of runs k', 1)
    expect(read('Majority error')).toBe('0.3333')
    set('Number of runs k', 3)
    expect(read('Majority error')).toBe('0.2593')
    set('Number of runs k', 5)
    expect(read('Majority error')).toBe('0.2099')
    set('Number of runs k', 45)
    expect(read('Majority error')).toBe('0.0103')
    set('Number of runs k', 47)
    expect(read('Majority error')).toBe('0.0090')
    expect(read('Runs for 1%')).toBe('47')
    expect(read('Hoeffding bound')).toBe('0.0735')
  })

  it('experiment 2: seed 5 doubles its paths with each Hadamard, and the paths cancel at depth 6', () => {
    render(<ComplexityLab lesson={lesson} />)
    mode('Path sum')
    set('Qubits n', 4)
    set('Circuit seed', 5)
    set('Output y', 0)
    const want = [[1, 1, 2], [2, 3, 8], [3, 6, 64], [4, 7, 128], [5, 9, 512], [6, 11, 2048]]
    for (const [d, h, paths] of want) {
      set('Circuit depth', d)
      expect(read('Hadamards h')).toBe(String(h))
      expect(read('Paths 2^h')).toBe(String(paths))
    }
    expect(read('Paths ending on y')).toBe('128')
    expect(read('Amplitude by path sum')).toBe('0.000 + 0.000i')
    expect(read('Amplitude by statevector')).toBe('0.000 + 0.000i')
    set('Circuit seed', 3)
    expect(read('Amplitude by path sum')).toBe('0.177 − 0.073i')
    expect(read('Amplitude by statevector')).toBe('0.177 − 0.073i')
    expect(read('Path sum holds')).toBe('26 levels')
    expect(read('Statevector holds')).toBe('16 amplitudes')
  })

  it('experiment 3: 12 qubits at depth 1 and depth 20 against Porter-Thomas', () => {
    render(<ComplexityLab lesson={lesson} />)
    mode('Porter-Thomas')
    fireEvent.click(screen.getByText('n = 12'))
    set('Random circuit depth', 1)
    expect(read('Fraction 2^n p > 1')).toBe('0.197')
    expect(read('Second moment 2^n Σp²')).toBe('9.110')
    set('Random circuit depth', 20)
    expect(read('Fraction 2^n p > 1')).toBe('0.354')
    expect(read('Law e^(−1)')).toBe('0.368')
    expect(read('Fraction 2^n p > 2')).toBe('0.134')
    expect(read('Law e^(−2)')).toBe('0.135')
    expect(read('Second moment 2^n Σp²')).toBe('2.152')
  })

  it('the predictions name an option as their answer', () => {
    for (const ex of lesson.guided_experiments) expect(ex.predict.options).toContain(ex.predict.answer)
  })
})
