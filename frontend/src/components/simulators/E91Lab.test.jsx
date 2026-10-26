/**
 * @vitest-environment jsdom
 *
 * The E91 lab must mount, the numbers the guided experiments ask the reader
 * to read must say what the experiments claim, and a played batch must land
 * near the exact S and Q.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import E91Lab from './E91Lab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'entanglement_based_qkd.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)
const set = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })
const num = (s) => Number(s.replace('−', '-').replace('%', ''))

describe('E91Lab', () => {
  afterEach(cleanup)

  it('experiment 1: a perfect pair, bad test angles, then v = 0.90', () => {
    render(<E91Lab lesson={lesson} />)
    expect(read('S')).toBe('2.828')
    expect(read('Key error Q')).toBe('0.00%')
    expect(read('DI rate')).toBe('1.000')
    expect(read('BB84 rate')).toBe('1.000')
    set('Bob b1 angle', 45)
    expect(read('S')).toBe('1.414')
    expect(read('DI rate')).toBe('0.000')
    expect(read('Key error Q')).toBe('0.00%')
    fireEvent.click(screen.getByText('Set 0°, 90°, 45°, −45°'))
    set('Visibility v', 0.9)
    expect(read('S')).toBe('2.546')
    expect(read('Key error Q')).toBe('5.00%')
    expect(read('DI rate')).toBe('0.225')
    expect(read('BB84 rate')).toBe('0.427')

    fireEvent.click(screen.getByText('Play 10,000 rounds'))
    const keyRounds = Number(read('Key rounds'))
    const tests = Number(read('Test rounds'))
    const dropped = Number(read('Discarded'))
    expect(keyRounds + tests + dropped).toBe(10000)
    expect(Math.abs(keyRounds - 10000 / 6)).toBeLessThan(150)
    expect(Math.abs(num(read('Estimated S')) - 2.546)).toBeLessThan(0.12)
    expect(Math.abs(num(read('Estimated Q')) - 5)).toBeLessThan(1.5)
  })

  it('experiment 2: the DI rate ends between v = 0.86 and 0.85, BB84 goes on', () => {
    render(<E91Lab lesson={lesson} />)
    set('Visibility v', 0.87)
    expect(read('DI rate')).toBe('0.065')
    expect(read('BB84 rate')).toBe('0.306')
    set('Visibility v', 0.86)
    expect(read('Key error Q')).toBe('7.00%')
    expect(read('DI rate')).toBe('0.015')
    set('Visibility v', 0.85)
    expect(read('Key error Q')).toBe('7.50%')
    expect(read('DI rate')).toBe('0.000')
    expect(read('BB84 rate')).toBe('0.231')
    set('Visibility v', 0.8)
    expect(read('Key error Q')).toBe('10.00%')
    expect(read('BB84 rate')).toBe('0.062')
  })

  it('experiment 3: detectors at 0.95, 0.93, 0.92 and 0.90', () => {
    render(<E91Lab lesson={lesson} />)
    set('Detector efficiency eta', 0.95)
    expect(read('S')).toBe('2.558')
    expect(read('Key error Q')).toBe('4.75%')
    expect(read('DI rate')).toBe('0.251')
    set('Detector efficiency eta', 0.93)
    expect(read('DI rate')).toBe('0.059')
    set('Detector efficiency eta', 0.92)
    expect(read('S')).toBe('2.407')
    expect(read('DI rate')).toBe('0.000')
    set('Detector efficiency eta', 0.9)
    expect(read('S')).toBe('2.311')
    expect(read('Key error Q')).toBe('9.00%')
    expect(read('DI rate')).toBe('0.000')
    expect(read('BB84 rate')).toBe('0.127')
  })

  it('a changed dial marks the played batch stale', () => {
    render(<E91Lab lesson={lesson} />)
    fireEvent.click(screen.getByText('Play 10,000 rounds'))
    expect(read('Estimated Q')).toBe('0.00%')
    set('Visibility v', 0.95)
    expect(read('Estimated S')).toBe('not yet')
  })
})
