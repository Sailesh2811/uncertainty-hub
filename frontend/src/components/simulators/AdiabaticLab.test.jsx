/**
 * @vitest-environment jsdom
 *
 * The adiabatic lab must mount, and the numbers the guided experiments ask
 * the reader to read must say what the experiments claim.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import AdiabaticLab from './AdiabaticLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'adiabatic_computing.json',
), 'utf8'))

const TIMES = [1, 2, 5, 10, 20, 40, 80, 100, 200, 400, 800]
const read = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling.textContent
const setT = (T) => fireEvent.change(document.querySelector('input[aria-label="Run time T"]'), { target: { value: String(TIMES.indexOf(T)) } })
const pick = (group, label) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(label))

describe('AdiabaticLab', () => {
  afterEach(cleanup)

  it('experiment 1: the two-level sweep matches Landau-Zener at T = 20, 40, 80', () => {
    render(<AdiabaticLab lesson={lesson} />)
    pick('Problem', 'Two-level sweep')
    pick('Schedule', 'Linear')
    setT(20)
    expect(read('Success')).toBe('0.544')
    expect(read('Landau-Zener formula')).toBe('0.544')
    setT(40)
    expect(read('Success')).toBe('0.792')
    expect(read('Landau-Zener formula')).toBe('0.792')
    setT(80)
    expect(read('Success')).toBe('0.957')
    expect(read('Minimum gap')).toBe('1.0000')
    expect(read('Gap is smallest at s')).toBe('0.500')
  })

  it('experiment 2: the Ising instance, gap 0.4809 at 0.665, scale 5.0, and the two schedules', () => {
    render(<AdiabaticLab lesson={lesson} />)
    pick('Problem', 'Ising, 3 qubits')
    pick('Schedule', 'Linear')
    expect(read('Minimum gap')).toBe('0.4809')
    expect(read('Gap is smallest at s')).toBe('0.665')
    expect(read('Time scale')).toBe('5.0')
    setT(5)
    expect(read('Success')).toBe('0.471')
    setT(10)
    expect(read('Success')).toBe('0.702')
    pick('Schedule', 'Gap-adapted')
    expect(read('Success')).toBe('0.949')
    pick('Schedule', 'Linear')
    setT(20)
    expect(read('Success')).toBe('0.946')
  })

  it('experiment 3: search at T = 100, N = 64 and N = 256', () => {
    render(<AdiabaticLab lesson={lesson} />)
    pick('Problem', 'Search')
    pick('Number of items N', 'N = 64')
    setT(100)
    pick('Schedule', 'Linear')
    expect(read('Success')).toBe('0.708')
    expect(read('Minimum gap')).toBe('0.1250')
    pick('Schedule', 'Gap-adapted')
    expect(read('Success')).toBe('1.000')
    pick('Number of items N', 'N = 256')
    expect(read('Minimum gap')).toBe('0.0625')
    expect(read('Success')).toBe('0.991')
    pick('Schedule', 'Linear')
    expect(read('Success')).toBe('0.264')
  })

  it('the partition instance has a small gap late in the path', () => {
    render(<AdiabaticLab lesson={lesson} />)
    pick('Problem', 'Partition, 4 qubits')
    expect(read('Minimum gap')).toMatch(/^0\.05[56]\d$/)
    expect(Number(read('Gap is smallest at s'))).toBeGreaterThan(0.85)
  })

  it('every guided step that quotes a number quotes one the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const n of ['0.544', '0.792', '0.957', '1.0000', '0.4809', '0.665', '5.0', '0.471', '0.702', '0.949', '0.946', '0.708', '0.1250', '1.000', '0.0625', '0.991', '0.264']) {
      expect(steps).toContain(n)
    }
  })
})
