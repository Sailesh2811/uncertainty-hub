/**
 * @vitest-environment jsdom
 *
 * The limits lab must mount, and the numbers the guided experiments ask the
 * reader to read must be what the lab shows (seed 1, 500 experiments).
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import LimitsLab from './LimitsLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'quantum_limits.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)
const set = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })
const shots = (n) => fireEvent.click(within(document.querySelector('[aria-label="Shots per experiment"]')).getByText(String(n)))
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('LimitsLab', () => {
  afterEach(cleanup)

  it('experiment 1: width 0.100 and spread 0.102, then 0.200 and 0.208 at half contrast', () => {
    render(<LimitsLab lesson={lesson} />)
    expect(read('Cramér-Rao width')).toBe('0.100')
    expect(read('Spread of estimates')).toBe('0.102')
    set('Contrast C', 0.5)
    expect(read('Cramér-Rao width')).toBe('0.200')
    expect(read('Spread of estimates')).toBe('0.208')
    for (const n of ['0.100', '0.102', '0.200', '0.208']) expect(steps(0)).toContain(n)
  })

  it('experiment 2: the phase matters below C = 1, and 10 shots give a biased estimate under the bound', () => {
    render(<LimitsLab lesson={lesson} />)
    set('Contrast C', 0.8)
    expect(read('Cramér-Rao width')).toBe('0.125')
    expect(read('Spread of estimates')).toBe('0.128')
    set('True phase phi', 30)
    expect(read('Fisher information F')).toBe('0.308')
    expect(read('Cramér-Rao width')).toBe('0.180')
    expect(read('Spread of estimates')).toBe('0.214')
    shots(1000)
    expect(read('Cramér-Rao width')).toBe('0.057')
    expect(read('Spread of estimates')).toBe('0.059')
    shots(10)
    expect(read('Cramér-Rao width')).toBe('0.570')
    expect(read('Spread of estimates')).toBe('0.470')
    expect(read('Bias')).toBe('−0.127')
    for (const n of ['0.125', '0.128', '0.180', '0.214', '0.057', '0.059', '0.470', '0.570', '−0.127']) expect(steps(1)).toContain(n)
  })

  it('experiment 3: GHZ wins without noise, is best at N = 100 with γt = 0.01, and loses at 1000', () => {
    render(<LimitsLab lesson={lesson} />)
    expect(read('δφ, product')).toBe('0.1000')
    expect(read('δφ, entangled (GHZ)')).toBe('0.0100')
    expect(read('Best N for GHZ')).toBe('no limit')
    set('Dephasing rate gamma', 0.1)
    set('Probe time t', 0.1)
    expect(read('γt')).toBe('0.0100')
    expect(read('δφ, product')).toBe('0.1010')
    expect(read('δφ, entangled (GHZ)')).toBe('0.0272')
    expect(read('Best N for GHZ')).toBe('100')
    expect(read('Smaller error')).toBe('Entangled')
    set('Probes N', 1000)
    expect(read('δφ, product')).toBe('0.0319')
    expect(read('δφ, entangled (GHZ)')).toBe('22.0265')
    expect(read('Smaller error')).toBe('Product')
    for (const n of ['0.1000', '0.0100', '0.1010', '0.0272', '0.0319', '22.0265']) expect(steps(2)).toContain(n)
  })

  it('a new seed gives a new run', () => {
    render(<LimitsLab lesson={lesson} />)
    const first = read('Spread of estimates')
    fireEvent.click(screen.getByText('Run 500 new experiments'))
    expect(read('Spread of estimates')).not.toBe(first)
  })
})
