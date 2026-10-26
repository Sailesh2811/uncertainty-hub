/**
 * @vitest-environment jsdom
 *
 * The BB84 link bench must mount, and run 1 must show the numbers the guided
 * experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import QkdLab from './QkdLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'quantum_key_distribution.json',
), 'utf8'))

const read = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })

describe('QkdLab', () => {
  afterEach(cleanup)

  it('experiment 1: an honest link keeps 502 of 1000 with no errors', () => {
    render(<QkdLab lesson={lesson} />)
    expect(read('Sifted length')).toBe('502')
    expect(read('Sampled error rate')).toBe('0.0%')
    expect(read('Decision')).toBe('Keep')
    expect(read('Secret fraction')).toBe('1.000')
    expect(document.querySelectorAll('tbody tr')).toHaveLength(12)
  })

  it('experiment 2: Eve on every qubit, predicted 25.0%, sampled 30.0%, abort', () => {
    render(<QkdLab lesson={lesson} />)
    set('Eve intercepts f', 1)
    expect(read('Predicted error rate')).toBe('25.0%')
    expect(read('Sampled bits')).toBe('100')
    expect(read('Errors in the sample')).toBe('30')
    expect(read('Sampled error rate')).toBe('30.0%')
    expect(read('Decision')).toBe('Abort')
    expect(read('Secret fraction')).toBe('0.000')
  })

  it('experiment 3: an attack under 5% noise passes at f = 0.2 and fails at 0.4', () => {
    render(<QkdLab lesson={lesson} />)
    set('Rounds sent', 2000)
    set('Channel noise p', 0.05)
    expect(read('Predicted error rate')).toBe('5.0%')
    expect(read('Sampled error rate')).toBe('3.4%')
    expect(read('Decision')).toBe('Keep')
    expect(read('Secret fraction')).toBe('0.575')
    set('Eve intercepts f', 0.2)
    expect(read('Predicted error rate')).toBe('9.5%')
    expect(read('Sampled error rate')).toBe('7.4%')
    expect(read('Decision')).toBe('Keep')
    expect(read('Secret fraction')).toBe('0.242')
    set('Eve intercepts f', 0.4)
    expect(read('Predicted error rate')).toBe('14.0%')
    expect(read('Sampled error rate')).toBe('14.4%')
    expect(read('Decision')).toBe('Abort')
  })

  it('a new run changes the draw, and reset brings run 1 back', () => {
    render(<QkdLab lesson={lesson} />)
    fireEvent.click(screen.getByText('New run'))
    expect(screen.getByText('Run 2')).toBeTruthy()
    fireEvent.click(screen.getByText('Reset to run 1'))
    expect(read('Sifted length')).toBe('502')
  })
})
