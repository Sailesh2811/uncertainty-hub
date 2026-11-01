/**
 * @vitest-environment jsdom
 *
 * The photodetector noise lab must mount, and the numbers the guided
 * experiments ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import PhotodetectorNoiseLab from './PhotodetectorNoiseLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'classical_sensing_and_noise.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))
const mode = (name) => fireEvent.click(group('Mode').getByText(name))

describe('PhotodetectorNoiseLab', () => {
  afterEach(cleanup)

  it('experiment 1: Johnson limited on 1 kΩ, shot limited on 1 MΩ or at 4 K', () => {
    render(<PhotodetectorNoiseLab lesson={lesson} />)
    expect(read('Photocurrent')).toBe('1 µA')
    expect(read('Shot noise, rms')).toBe('566 pA')
    expect(read('Johnson noise, rms')).toBe('4.07 nA')
    expect(read('SNR')).toBe('47.7 dB')
    expect(read('Dominant noise')).toBe('Johnson')
    expect(read('Crossover current')).toBe('51.7 µA')
    fireEvent.click(group('Load resistance').getByText('1 MΩ'))
    expect(read('Johnson noise, rms')).toBe('129 pA')
    expect(read('SNR')).toBe('64.7 dB')
    expect(read('Dominant noise')).toBe('Shot')
    fireEvent.click(group('Load resistance').getByText('1 kΩ'))
    fireEvent.click(group('Temperature').getByText('4 K'))
    expect(read('Dominant noise')).toBe('Shot')
    expect(read('Crossover current')).toBe('689 nA')
  })

  it('experiment 2: one trap, then many', () => {
    render(<PhotodetectorNoiseLab lesson={lesson} />)
    mode('Telegraph')
    expect(read('Corner γ/2π')).toBe('63.7 Hz')
    expect(read('Fraction up, expected')).toBe('0.250')
    expect(read('Fraction up, in 2 s')).toBe('0.239')
    expect(read('Switches in 2 s')).toBe('284')
    expect(read('Switches expected')).toBe('300')
    expect(read('Largest over smallest f·S(f)')).toBe('5.05')
    fireEvent.click(group('Traps, 1 to 10⁴ per s').getByText('5'))
    expect(read('Largest over smallest f·S(f)')).toBe('1.12')
    fireEvent.click(group('Traps, 1 to 10⁴ per s').getByText('9'))
    expect(read('Largest over smallest f·S(f)')).toBe('1.03')
    fireEvent.click(screen.getByText('New seed'))
    expect(screen.getByText('seed 2')).toBeTruthy()
  })

  it('experiment 3: a lock-in above the corner', () => {
    render(<PhotodetectorNoiseLab lesson={lesson} />)
    mode('Lock-in')
    expect(read('Lock-in bandwidth')).toBe('2.5 Hz')
    expect(read('Noise near 1 Hz')).toBe('500 nV')
    expect(read('Noise at fm')).toBe('16.6 nV')
    expect(read('Noise lower by')).toBe('30.17×')
    set('Modulation frequency as a power of ten in hertz', 3)
    expect(read('Noise lower by')).toBe('22.37×')
    set('Modulation frequency as a power of ten in hertz', 2)
    expect(read('Noise lower by')).toBe('9.54×')
    fireEvent.click(group('1/f corner').getByText('100 Hz'))
    expect(read('Noise lower by')).toBe('7.11×')
  })

  it('every number in the guided steps appears in this test', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const n of ['566 pA', '4.07 nA', '47.7 dB', '51.7 µA', '129 pA', '64.7 dB', '689 nA', '63.7 Hz', '0.250', '0.239', '284', '5.05', '1.12', '1.03', '2.5 Hz', '500 nV', '16.6 nV', '30.17×', '22.37×', '9.54×']) {
      expect(steps).toContain(n)
    }
  })
})
