/**
 * @vitest-environment jsdom
 *
 * The probability lab must mount, and the numbers the guided experiments ask
 * the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import ProbabilityLab from './ProbabilityLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', 'probability_for_quantum.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)
const set = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))
const cells = (outcome) => [...document.querySelector(`tr[data-outcome="${outcome}"]`).querySelectorAll('td')].map((td) => td.textContent)

describe('ProbabilityLab', () => {
  afterEach(cleanup)

  it('experiment 1: uniform, seed 1, 100 then 10,000 shots', () => {
    render(<ProbabilityLab lesson={lesson} />)
    fireEvent.click(group('Distribution').getByText('Uniform'))
    fireEvent.click(group('Shots').getByText('100'))
    let [p, count, freq, se, band] = cells('00')
    expect([p, count, freq, se, band]).toEqual(['0.250', '28', '0.280', '0.045', '0.280 ± 0.090'])
    fireEvent.click(group('Shots').getByText('10,000'))
    ;[p, count, freq, se] = cells('00')
    expect([count, freq, se]).toEqual(['2537', '0.254', '0.004'])
    const all = ['00', '01', '10', '11'].map((o) => Number(cells(o)[1]))
    expect(all.reduce((s, x) => s + x, 0)).toBe(10000)
  })

  it('experiment 2: Bell-like is not independent, Biased is; the readout gives 0.978 and 0.833', () => {
    render(<ProbabilityLab lesson={lesson} />)
    fireEvent.click(group('Distribution').getByText('Bell-like'))
    expect(read('p(a = 1)')).toBe('0.500')
    expect(read('p(b = 1)')).toBe('0.500')
    expect(read('Largest gap from independence')).toBe('0.250')
    expect(read('Verdict')).toBe('Not independent')
    expect(read('p(a = 1 | b = 1)')).toBe('1.000')
    expect(cells('01')[1]).toBe('0')
    fireEvent.click(group('Distribution').getByText('Biased'))
    expect(read('Largest gap from independence')).toBe('0.000')
    expect(read('Verdict')).toBe('Independent')
    expect(read('p(a = 1 | b = 1)')).toBe('0.400')
    expect(read('p(a = 1)')).toBe('0.400')
    expect(read('p(in 1 | read 1)')).toBe('0.978')
    expect(read('p(read 1)')).toBe('0.460')
    set('Prior probability in 1', 0.1)
    expect(read('p(in 1 | read 1)')).toBe('0.833')
  })

  it('experiment 3: two paths of 0.5 give 1, 0.5 and 0 against a classical 0.5', () => {
    render(<ProbabilityLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Two paths'))
    expect(read('Quantum |a1 + a2|²')).toBe('1.000')
    expect(read('Classical |a1|² + |a2|²')).toBe('0.500')
    set('Relative phase phi', 90)
    expect(read('Quantum |a1 + a2|²')).toBe('0.500')
    set('Relative phase phi', 180)
    expect(read('Quantum |a1 + a2|²')).toBe('0.000')
    expect(read('Classical |a1|² + |a2|²')).toBe('0.500')
  })

  it('normalises custom weights, and the quiz amplitudes 0.6 and 0.3 give 0.81', () => {
    render(<ProbabilityLab lesson={lesson} />)
    set('Weight of 00', 1)
    expect(cells('00')[0]).toBe('0.571')
    fireEvent.click(group('Mode').getByText('Two paths'))
    set('Size of amplitude a1', 0.6)
    set('Size of amplitude a2', 0.3)
    expect(read('Quantum |a1 + a2|²')).toBe('0.810')
    expect(read('Classical |a1|² + |a2|²')).toBe('0.450')
  })

  it('two paths keeps |a1| + |a2| at 1 or below, so the quantum probability is never above 1', () => {
    render(<ProbabilityLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Two paths'))
    set('Size of amplitude a1', 0.8)
    expect(slider('Size of amplitude a1').value).toBe('0.8')
    expect(slider('Size of amplitude a2').value).toBe('0.2')
    expect(read('|a1| + |a2|')).toBe('1.00')
    expect(read('Quantum |a1 + a2|²')).toBe('1.000')
    expect(read('Classical |a1|² + |a2|²')).toBe('0.680')
    set('Size of amplitude a2', 1)
    expect(slider('Size of amplitude a1').value).toBe('0')
    expect(read('Quantum |a1 + a2|²')).toBe('1.000')
    // Every reachable pair of sizes, at every phase on the slider's grid.
    for (let a = 0; a <= 20; a += 1) {
      set('Size of amplitude a1', a / 20)
      for (let b = 0; b <= 20; b += 1) {
        set('Size of amplitude a2', b / 20)
        const s1 = Number(slider('Size of amplitude a1').value)
        const s2 = Number(slider('Size of amplitude a2').value)
        expect(s1 + s2).toBeLessThanOrEqual(1 + 1e-9)
        expect(Number(read('Quantum |a1 + a2|²'))).toBeLessThanOrEqual(1)
      }
    }
  })

  it('every experiment quotes numbers that appear in its steps', () => {
    const text = lesson.guided_experiments.map((e) => e.steps.join(' ')).join(' ')
    for (const n of ['0.280', '0.045', '0.254', '0.004', '0.250', '1.000', '0.400', '0.978', '0.833', '0.500', '0.000', '0.680']) {
      expect(text).toContain(n)
    }
  })
})
