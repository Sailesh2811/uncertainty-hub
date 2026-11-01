/**
 * @vitest-environment jsdom
 *
 * The wave lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import WaveLab from './WaveLab.jsx'

window.matchMedia = window.matchMedia || ((q) => ({
  matches: false,
  media: q,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
}))

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', 'wave_equation.json',
), 'utf8'))

const read = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)
const set = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))

describe('WaveLab', () => {
  afterEach(cleanup)

  it('experiment 1: a middle pluck has no even modes, and the sum approaches the triangle', () => {
    render(<WaveLab lesson={lesson} />)
    fireEvent.click(group('Starting shape').getByText('Pluck'))
    set('Pluck position as a fraction of the length', 0.5)
    expect(read('b1')).toBe('0.811')
    expect(read('b2')).toBe('0.000')
    expect(read('b3')).toBe('−0.090')
    expect(read('b4')).toBe('0.000')
    expect(read('Energy in mode 1')).toBe('0.811')
    const mids = ['1', '3', '10', '30'].map((n) => {
      fireEvent.click(group('Modes in the sum').getByText(n))
      return read('Middle displacement')
    })
    expect(mids).toEqual(['0.811', '0.901', '0.960', '0.986'])
    expect(read('Fundamental f1')).toBe('250 Hz')
  })

  it('experiment 2: inverted at half a period; a quarter pluck loses mode 4', () => {
    render(<WaveLab lesson={lesson} />)
    fireEvent.click(group('Modes in the sum').getByText('30'))
    expect(read('Middle displacement')).toBe('0.986')
    set('Time as a fraction of the fundamental period', 0.5)
    expect(read('Middle displacement')).toBe('−0.986')
    set('Time as a fraction of the fundamental period', 1)
    expect(read('Middle displacement')).toBe('0.986')
    set('Time as a fraction of the fundamental period', 0)
    set('Pluck position as a fraction of the length', 0.25)
    expect(read('b4')).toBe('0.000')
    expect(read('b1')).toBe('0.764')
    expect(read('b2')).toBe('0.270')
    expect(read('Energy in mode 1')).toBe('0.540')
  })

  it('experiment 3: 10 mm on silicon is 5.95 GHz, vacuum 14.99, 8.5 mm gives 7.00', () => {
    render(<WaveLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Resonator'))
    fireEvent.click(group('Substrate').getByText('Silicon line'))
    set('Resonator length in millimetres', 10)
    expect(read('εeff')).toBe('6.35')
    expect(read('f1')).toBe('5.95 GHz')
    expect(read('f2')).toBe('11.90 GHz')
    fireEvent.click(group('Substrate').getByText('Vacuum'))
    expect(read('f1')).toBe('14.99 GHz')
    fireEvent.click(group('Substrate').getByText('Silicon line'))
    set('Resonator length in millimetres', 8.5)
    expect(read('f1')).toBe('7.00 GHz')
  })

  it('a mode mix of mode 1 alone puts all the energy in mode 1', () => {
    render(<WaveLab lesson={lesson} />)
    fireEvent.click(group('Starting shape').getByText('Mode mix'))
    expect(read('Energy in mode 1')).toBe('1.000')
    set('Amplitude of mode 2', 0.5)
    // (1 × 1)² : (2 × 0.5)² is 1 : 1.
    expect(read('Energy in mode 1')).toBe('0.500')
  })
})
