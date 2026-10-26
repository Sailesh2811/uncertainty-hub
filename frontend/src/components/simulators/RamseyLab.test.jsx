/**
 * @vitest-environment jsdom
 *
 * The Ramsey lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the numbers the lab shows on a fresh mount (the first
 * scan always uses seed 1).
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import RamseyLab from './RamseyLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'ramsey_interferometry.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)
const set = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })
const scan = () => fireEvent.click(screen.getByText('Run scan'))
const errorOf = () => parseFloat(read('Fitted field').split('±')[1])
const etaOf = () => parseFloat(read('Sensitivity'))

describe('RamseyLab', () => {
  afterEach(cleanup)

  it('experiment 1: 280.2 kHz, period 3.569 µs, fit 10.011 ± 0.037 µT; 1000 shots gives about 0.017', () => {
    render(<RamseyLab lesson={lesson} />)
    expect(read('Detuning δ = γB')).toBe('280.2 kHz')
    expect(read('Fringe period 1/δ')).toBe('3.569 µs')
    expect(read('Fitted field')).toBe('not yet')
    scan()
    expect(read('Fitted field')).toBe('10.011 ± 0.037 µT')
    expect(read('Fit off by')).toBe('0.28 σ')
    fireEvent.click(screen.getByText('1000 per point'))
    scan()
    expect(errorOf()).toBeCloseTo(0.017, 3)
  })

  it('experiment 2: T2* = 2 µs leaves 0.018, best wait 1.00 µs; τ max 2 µs shrinks the error and improves η', () => {
    render(<RamseyLab lesson={lesson} />)
    set('T2 star in microseconds', 2)
    expect(read('Contrast at τ max')).toBe('0.018')
    expect(read('Best Ramsey wait T2*/2')).toBe('1.00 µs')
    scan()
    expect(read('Fitted field')).toBe('10.115 ± 0.150 µT')
    expect(etaOf()).toBeCloseTo(19.2, 1)
  })

  it('experiment 2, second half: τ max 2 µs from a fresh lab gives 0.124 µT and 11.2 nT/√Hz', () => {
    render(<RamseyLab lesson={lesson} />)
    set('T2 star in microseconds', 2)
    set('Longest wait in microseconds', 2)
    expect(read('Contrast at τ max')).toBe('0.368')
    scan()
    expect(read('Fitted field')).toBe('9.940 ± 0.124 µT')
    expect(etaOf()).toBeCloseTo(11.2, 1)
  })

  it('experiment 3: the echo is blind to a static field and reads 0.448 rad from 1 µT at 250 kHz', () => {
    render(<RamseyLab lesson={lesson} />)
    set('T2 star in microseconds', 2)
    fireEvent.click(screen.getByText('Hahn echo'))
    expect(read('Phase at τ max')).toBe('0.000 rad')
    expect(read('Echo T2')).toBe('60 µs')
    scan()
    expect(read('Fitted field')).toBe('no information')
    set('Field B in microtesla', 1)
    set('Field frequency in kilohertz', 250)
    expect(read('Phase at τ max')).toBe('0.448 rad')
    cleanup()
    render(<RamseyLab lesson={lesson} />)
    set('T2 star in microseconds', 2)
    fireEvent.click(screen.getByText('Hahn echo'))
    set('Field B in microtesla', 1)
    set('Field frequency in kilohertz', 250)
    scan()
    expect(read('Fitted field')).toBe('0.996 ± 0.073 µT')
  })

  it('plain Ramsey on 10 µT for 4 µs collects the 7.04 rad the predict block quotes', () => {
    render(<RamseyLab lesson={lesson} />)
    expect(read('Phase at τ max')).toBe('7.042 rad')
  })
})
