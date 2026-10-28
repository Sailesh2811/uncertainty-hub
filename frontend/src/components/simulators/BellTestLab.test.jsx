/**
 * @vitest-environment jsdom
 *
 * The Bell test lab must mount, the numbers the guided experiments ask the
 * reader to read must say what the experiments claim, and a played game must
 * land near ½ + S/8.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import BellTestLab from './BellTestLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'bell_inequalities.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)
const set = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })

describe('BellTestLab', () => {
  afterEach(cleanup)

  it('experiment 1: all angles at 0° give 2, the standard angles 2√2, and play lands near 854', () => {
    render(<BellTestLab lesson={lesson} />)
    for (const k of ['Alice a0 angle', 'Alice a1 angle', 'Bob b0 angle', 'Bob b1 angle']) set(k, 0)
    expect(read('S')).toBe('2.000')
    set('Alice a1 angle', 90)
    expect(read('E(a1, b0)')).toBe('0.000')
    set('Bob b0 angle', 45)
    set('Bob b1 angle', -45)
    expect(read('S')).toBe('2.828')
    expect(read('Verdict')).toBe('Violates')
    fireEvent.click(screen.getByText('Play 1,000 rounds'))
    expect(Math.abs(Number(read('Wins in 1,000 rounds')) - 854)).toBeLessThan(60)
  })

  it('experiment 2: visibility 0.71 still violates, 0.70 does not', () => {
    render(<BellTestLab lesson={lesson} />)
    set('Visibility v', 0.71)
    expect(read('S')).toBe('2.008')
    set('Visibility v', 0.7)
    expect(read('S')).toBe('1.980')
    expect(read('Verdict')).toBe('Within 2')
  })

  it('experiment 3: detectors at 0.90 give 2.311, at 0.80 give 1.890', () => {
    render(<BellTestLab lesson={lesson} />)
    set('Detector efficiency eta', 0.9)
    expect(read('S')).toBe('2.311')
    set('Detector efficiency eta', 0.8)
    expect(read('S')).toBe('1.890')
    set('Detector efficiency eta', 0.82)
    expect(read('Verdict')).toBe('Within 2')
    set('Detector efficiency eta', 0.84)
    expect(read('Verdict')).toBe('Violates')
  })

  it('the product state never violates, and Ψ− violates with a negative S', () => {
    render(<BellTestLab lesson={lesson} />)
    fireEvent.click(within(document.querySelector('[aria-label="Shared state"]')).getByText('|0⟩|+⟩'))
    expect(read('Verdict')).toBe('Within 2')
    fireEvent.click(within(document.querySelector('[aria-label="Shared state"]')).getByText('Ψ−'))
    expect(read('S')).toBe('−2.828')
    expect(read('Verdict')).toBe('Violates')
  })
})
