/**
 * @vitest-environment jsdom
 *
 * The pulse lab must mount, and every number its guided experiments ask the
 * reader to read must be what the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import PulseLab from './PulseLab.jsx'

vi.setConfig({ testTimeout: 60000 })

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'hardware', 'pulse_level_control.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)
const set = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })
const dial = (label) => slider(label).nextElementSibling.textContent
const click = (text) => fireEvent.click(screen.getByText(text))

describe('PulseLab', () => {
  afterEach(cleanup)

  it('experiment 1: same peak is not the same area; the Gaussian leaks about 180 times less', () => {
    render(<PulseLab lesson={lesson} />)
    expect(dial('Peak Rabi frequency')).toBe('25.00 MHz')
    expect(read('P1')).toBe('0.9927')
    expect(read('Leakage')).toBe('0.0049')
    click('Gaussian')
    expect(read('Pulse area')).toBe('0.535 π')
    expect(read('P1')).toBe('0.5537')
    click('Find π amplitude')
    expect(dial('Peak Rabi frequency')).toBe('46.69 MHz')
    expect(read('P1')).toBe('0.9935')
    expect(read('Leakage')).toBe('2.75e-5')
    const ex = lesson.guided_experiments[0]
    expect(ex.steps.join(' ')).toContain('0.535 π')
    expect(ex.predict.answer).toBe(ex.predict.options[0])
  })

  it('experiment 2: β = −0.5 lifts 0.99566 to 0.99998; at 10 ns Find β gives about −0.49 and 0.99970', () => {
    render(<PulseLab lesson={lesson} />)
    click('Gaussian')
    click('Find π amplitude')
    expect(read('Fidelity to X')).toBe('0.99566')
    set('DRAG beta', -0.5)
    expect(read('P1')).toBe('1.0000')
    expect(read('Fidelity to X')).toBe('0.99998')
    expect(read('Leakage')).toBe('6.79e-6')
    set('DRAG beta', 0)
    set('Pulse length', 10)
    click('Find π amplitude')
    expect(read('Fidelity to X')).toBe('0.98281')
    expect(read('Leakage')).toBe('3.08e-4')
    click('Find β')
    const beta = Number(dial('DRAG beta').replace('−', '-'))
    expect(Math.abs(beta + 0.49)).toBeLessThan(0.01)
    expect(read('Fidelity to X')).toBe('0.99970')
  })

  it('experiment 3: 2 MHz detuning costs 0.99815, 5 MHz 0.98827, and back to 0.99998', () => {
    render(<PulseLab lesson={lesson} />)
    click('Gaussian')
    click('Find π amplitude')
    set('DRAG beta', -0.5)
    set('Detuning', 2)
    expect(read('P1')).toBe('0.9972')
    expect(read('Fidelity to X')).toBe('0.99815')
    set('Detuning', 5)
    expect(read('P1')).toBe('0.9824')
    expect(read('Fidelity to X')).toBe('0.98827')
    set('Detuning', 0)
    expect(read('Fidelity to X')).toBe('0.99998')
  })

  it('a larger anharmonicity cuts the leakage of a fast pulse; β does nothing to a square pulse', () => {
    render(<PulseLab lesson={lesson} />)
    const before = read('Fidelity to X')
    set('DRAG beta', -0.5)
    expect(read('Fidelity to X')).toBe(before)
    click('Gaussian')
    set('DRAG beta', 0)
    set('Pulse length', 10)
    click('Find π amplitude')
    const leak250 = Number(read('Leakage'))
    click('−340 MHz')
    expect(Number(read('Leakage'))).toBeLessThan(leak250 / 2)
  })
})
