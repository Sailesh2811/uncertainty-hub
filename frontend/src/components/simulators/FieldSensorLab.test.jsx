/**
 * @vitest-environment jsdom
 *
 * The field sensor lab must mount in each mode, and every number the guided
 * experiments ask the reader to read must be the number the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import FieldSensorLab from './FieldSensorLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'hardware', 'sensors_in_the_field.json',
), 'utf8'))

// A label may hold a <sub>, so match on the whole dt text rather than one text node.
const read = (label) => [...document.querySelectorAll('dt')].find((dt) => dt.textContent === label).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)
const set = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })
const press = (group, name) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(name))
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('FieldSensorLab', () => {
  afterEach(cleanup)

  it('experiment 1: Ramsey 312 nT, CW 376 nT, ensemble 312 pT, echo 89.5 pT', () => {
    render(<FieldSensorLab lesson={lesson} />)
    fireEvent.click(screen.getByText('Best τ', { selector: 'button' }))
    expect(read('Best τ')).toBe('1.00 µs')
    expect(read('Sensitivity η')).toBe('312 nT/√Hz')
    expect(read('CW ODMR figure')).toBe('376 nT/√Hz')
    set('Number of NV centres, power of ten', 6)
    expect(read('Sensitivity η')).toBe('312 pT/√Hz')
    expect(read('Per NV')).toBe('312 nT/√Hz')
    press('Sequence', 'Echo')
    fireEvent.click(screen.getByText('Best τ', { selector: 'button' }))
    expect(read('Decay time used')).toBe('60.0 µs')
    expect(read('Best τ')).toBe('30.0 µs')
    expect(read('Sensitivity η')).toBe('89.5 pT/√Hz')
    for (const n of ['1.00 µs', '312 nT/√Hz', '376 nT/√Hz', '312 pT/√Hz', '60.0 µs', '30.0 µs', '89.5 pT/√Hz']) expect(steps(0)).toContain(n)
    expect(lesson.guided_experiments[0].predict.answer).toContain('312 pT/√Hz')
  })

  it('experiment 2: caesium 4.24 × 10⁻¹⁴, strontium 2.35 × 10⁻¹⁷, a floor stops the averaging', () => {
    render(<FieldSensorLab lesson={lesson} />)
    press('Instrument', 'Clock')
    expect(read('Projection limit at 1 s')).toBe('4.24 × 10⁻¹⁴')
    expect(Number(read('Short-τ slope'))).toBeCloseTo(-0.49, 2)
    press('Clock atom', 'Strontium')
    expect(read('Projection limit at 1 s')).toBe('2.35 × 10⁻¹⁷')
    expect(read('Lowest σy')).toBe('5.92 × 10⁻¹⁹ at 1024 s')
    set('Local oscillator flicker floor, power of ten', -17)
    expect(read('Lowest σy')).toBe('7.28 × 10⁻¹⁸ at 256 s')
    for (const n of ['4.24 × 10⁻¹⁴', '0.49', '2.35 × 10⁻¹⁷', '5.92 × 10⁻¹⁹ at 1024 s', '7.28 × 10⁻¹⁸ at 256 s']) expect(steps(1)).toContain(n)
  })

  it('experiment 3: 1.58 × 10⁶ rad and 1.24 µGal; T doubled gives 6.32 × 10⁶ and 0.310; 10⁴ atoms give 12.4', () => {
    render(<FieldSensorLab lesson={lesson} />)
    press('Instrument', 'Gravimeter')
    expect(read('Phase φ')).toBe('1.58 × 10⁶ rad')
    expect(read('δg per shot')).toBe('1.24 µGal')
    expect(read('Shots in an hour')).toBe('3,600')
    expect(read('δg after an hour')).toBe('0.0207 µGal')
    set('Pulse separation T', 0.2)
    expect(read('Phase φ')).toBe('6.32 × 10⁶ rad')
    expect(read('δg per shot')).toBe('0.310 µGal')
    set('Pulse separation T', 0.1)
    set('Atoms per shot, power of ten', 4)
    expect(read('δg per shot')).toBe('12.4 µGal')
    for (const n of ['1.58 × 10⁶ rad', '1.24 µGal', '0.0207 µGal', '3,600', '6.32 × 10⁶ rad', '0.310 µGal', '12.4 µGal']) expect(steps(2)).toContain(n)
  })

  it('every prediction answer is one of its options', () => {
    for (const e of lesson.guided_experiments) expect(e.predict.options).toContain(e.predict.answer)
  })
})
