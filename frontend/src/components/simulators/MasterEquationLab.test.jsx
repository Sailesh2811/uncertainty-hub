/**
 * @vitest-environment jsdom
 *
 * The master equation lab must mount, and the numbers the guided experiments
 * ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import MasterEquationLab from './MasterEquationLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'master_equation.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const bench = (name) => fireEvent.click(within(document.querySelector('[aria-label="Bench"]')).getByText(name))

describe('MasterEquationLab', () => {
  afterEach(cleanup)

  it('experiment 1: Γ scales as g² and as 1/δ', () => {
    render(<MasterEquationLab lesson={lesson} />)
    expect(read('Γ = 2πg²ρ')).toBe('0.0790 per ns')
    expect(read('Lifetime 1/Γ')).toBe('12.7 ns')
    set('Coupling in megahertz', 20)
    expect(read('Γ = 2πg²ρ')).toBe('0.3158 per ns')
    expect(read('Lifetime 1/Γ')).toBe('3.2 ns')
    set('Coupling in megahertz', 10)
    set('Mode spacing in megahertz', 25)
    expect(read('Γ = 2πg²ρ')).toBe('0.1579 per ns')
    expect(read('Lifetime 1/Γ')).toBe('6.3 ns')
  })

  it('experiment 2: exact against Lindblad, before and after the revival', () => {
    render(<MasterEquationLab lesson={lesson} />)
    bench('System and bath')
    expect(read('Exact P(e) at t')).toBe('0.456')
    expect(read('Lindblad at t')).toBe('0.454')
    set('Read time in nanoseconds', 50)
    expect(read('Exact P(e) at t')).toBe('0.831')
    expect(read('Lindblad at t')).toBe('0.019')
    expect(read('Revival time 2π/δ')).toBe('20.0 ns')
    expect(read('Memory time 2π/(Nδ)')).toBe('0.49 ns')
    set('Number of bath modes', 1)
    set('Read time in nanoseconds', 25)
    expect(read('Exact P(e) at t')).toBe('0.000')
  })

  it('experiment 3: F depends on Q/V only', () => {
    render(<MasterEquationLab lesson={lesson} />)
    bench('Purcell')
    expect(read('Purcell factor F')).toBe('76.0')
    expect(read('New lifetime')).toBe('13.0 ps')
    expect(read('Into the cavity mode')).toBe('98.7%')
    set('Quality factor, as a power of ten', 4)
    expect(read('Purcell factor F')).toBe('759.9')
    expect(read('New lifetime')).toBe('1.3 ps')
    set('Mode volume in cubic wavelengths', 10)
    expect(read('Purcell factor F')).toBe('76.0')
  })

  it('the guided experiments quote the values the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const v of ['0.0790', '12.7 ns', '0.3158', '3.2 ns', '0.1579', '6.3 ns', '0.456', '0.454', '0.831', '0.019', '20.0 ns', '0.49 ns',
      '0.000', '76.0', '13.0 ps', '98.7%', '759.9', '1.3 ps']) {
      expect(steps).toContain(v)
    }
  })
})
