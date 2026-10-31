/**
 * @vitest-environment jsdom
 *
 * The spin lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import SpinLab from './SpinLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'angular_momentum_and_spin.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))
const ladderColumn = () => [...document.querySelectorAll('table[aria-label="Ladder of states"] tbody tr')]
  .map((tr) => tr.querySelectorAll('td')[1].textContent)

describe('SpinLab', () => {
  afterEach(cleanup)

  it('experiment 1: the j = 1 and j = 3/2 ladders', () => {
    render(<SpinLab lesson={lesson} />)
    fireEvent.click(group('Choose j').getByText('j = 1'))
    expect(read('States')).toBe('3')
    expect(read('J² (ħ²)')).toBe('2.000')
    expect(ladderColumn()).toEqual(['0.000', '1.414', '1.414'])
    fireEvent.click(group('Choose j').getByText('j = 3/2'))
    expect(read('States')).toBe('4')
    expect(ladderColumn().reverse()).toEqual(['1.732', '2.000', '1.732', '0.000'])
    expect(read('Largest miss in [Jx, Jy] = iħJz')).toBe('0.000')
  })

  it('experiment 2: cos²(α/2) along a tilted magnet', () => {
    render(<SpinLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Stern-Gerlach'))
    expect(read('P(up along α)')).toBe('1.000')
    set('Magnet angle alpha', 60)
    expect(read('P(up along α)')).toBe('0.750')
    set('Magnet angle alpha', 90)
    expect(read('P(up along α)')).toBe('0.500')
    set('Magnet angle alpha', 180)
    expect(read('P(up along α)')).toBe('0.000')
    set('Prepared angle theta', 90)
    expect(read('P(up along α)')).toBe('0.500')
  })

  it('experiment 3: ↑↓ against the singlet', () => {
    render(<SpinLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Two spins'))
    expect(read('P(S = 1)')).toBe('0.500')
    expect(read('P(S = 0)')).toBe('0.500')
    expect(read('⟨S²⟩ (ħ²)')).toBe('1.000')
    expect(read('P(opposite along β)')).toBe('1.000')
    set('Common analyser angle beta', 90)
    expect(read('P(opposite along β)')).toBe('0.500')
    fireEvent.click(group('State').getByText('Singlet |0, 0⟩'))
    expect(read('P(S = 0)')).toBe('1.000')
    expect(read('⟨S²⟩ (ħ²)')).toBe('0.000')
    expect(read('P(opposite along β)')).toBe('1.000')
    set('Common analyser angle beta', 45)
    expect(read('P(opposite along β)')).toBe('1.000')
  })

  it('precession: the try-this numbers', () => {
    render(<SpinLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Precession'))
    expect(read('Larmor frequency')).toBe('42.58 MHz')
    fireEvent.click(group('Particle').getByText('Electron'))
    set('Magnetic field in tesla', 0.1)
    expect(read('Larmor frequency')).toBe('2.80 GHz')
    set('Time in turns', 0.25)
    expect(read('⟨Sx⟩ (ħ)')).toBe('0.000')
    expect(read('⟨Sy⟩ (ħ)')).toBe('0.500')
  })

  it('every guided experiment carries a prediction', () => {
    for (const e of lesson.guided_experiments) {
      expect(e.predict.options).toContain(e.predict.answer)
    }
  })
})
