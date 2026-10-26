/**
 * @vitest-environment jsdom
 *
 * The complex numbers lab must mount, and every number its guided
 * experiments ask the reader to read must be what the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import ComplexLab from './ComplexLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', 'complex_numbers.json',
), 'utf8'))

// Matched on the dt's whole text, because a label may carry a <sup>.
const read = (label) => [...document.querySelectorAll('dt')].find((el) => el.textContent === label).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)
const set = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })

describe('ComplexLab', () => {
  afterEach(cleanup)

  it('mounts with its three guided experiments', () => {
    render(<ComplexLab lesson={lesson} />)
    expect(lesson.guided_experiments).toHaveLength(3)
    expect(read('|z₁ + z₂|²')).toBe('1.000')
  })

  it('experiment 1: opposite arrows give 0, right angles 2, aligned 4', () => {
    render(<ComplexLab lesson={lesson} />)
    set('Length of z1', 1)
    set('Angle of z1', 0)
    set('Length of z2', 1)
    set('Angle of z2', 180)
    expect(read('|z₁ + z₂|²')).toBe('0.000')
    set('Angle of z2', 90)
    expect(read('|z₁ + z₂|²')).toBe('2.000')
    expect(Number(read('|z₁|²')) + Number(read('|z₂|²'))).toBe(2)
    set('Angle of z2', 0)
    expect(read('|z₁ + z₂|²')).toBe('4.000')
  })

  it('experiment 2: 2 at 30° times 3 at 60° is 6i; the conjugate of z₁ is 1.732 − 1.000i', () => {
    render(<ComplexLab lesson={lesson} />)
    set('Length of z1', 2)
    set('Angle of z1', 30)
    set('Length of z2', 3)
    set('Angle of z2', 60)
    expect(read('z₁ z₂')).toBe('0.000 + 6.000i')
    expect(read('|z₁ z₂|')).toBe('6.000')
    expect(read('Angle of z₁ z₂')).toBe('90.0°')
    expect(read('z̄₁')).toBe('1.732 − 1.000i')
    expect(read('|z₁|²')).toBe('4.000')
  })

  it('experiment 3: four turns of 45° take 1 to −1, eight bring it home, length 2 stays 2', () => {
    render(<ComplexLab lesson={lesson} />)
    fireEvent.click(screen.getByText('Turn mode'))
    set('Length of z1', 1)
    set('Angle of z1', 0)
    set('Turn angle phi', 45)
    const press = () => fireEvent.click(screen.getByRole('button', { name: 'Multiply by e to the i phi' }))
    for (let k = 0; k < 4; k += 1) press()
    expect(read('w = z₁ × (eiφ)n')).toBe('−1.000 + 0.000i')
    expect(read('|w|')).toBe('1.000')
    for (let k = 0; k < 4; k += 1) press()
    expect(read('w = z₁ × (eiφ)n')).toBe('1.000 + 0.000i')
    set('Length of z1', 2)
    fireEvent.click(screen.getByText('Reset turns'))
    press()
    press()
    expect(read('w = z₁ × (eiφ)n')).toBe('0.000 + 2.000i')
    expect(read('|w|')).toBe('2.000')
  })

  it('the guided steps quote the numbers the tests read', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const n of ['0.000', '2.000', '4.000', '0.000 + 6.000i', '6.000', '90.0°', '1.732 − 1.000i', '−1.000 + 0.000i', '1.000 + 0.000i', '0.000 + 2.000i']) {
      expect(steps).toContain(n)
    }
  })
})
