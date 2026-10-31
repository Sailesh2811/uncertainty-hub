/**
 * @vitest-environment jsdom
 *
 * The graphene lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import GrapheneLab from './GrapheneLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'advance', 'two_dimensional_materials.json',
), 'utf8'))

afterEach(cleanup)

// Groups and sliders are found by aria-label rather than getByRole: guided
// experiment text may be typeset by KaTeX, and jsdom's <math> elements break
// the accessible-name walk getByRole does.
const group = (label) => document.querySelector(`[role="group"][aria-label="${label}"]`)
const press = (label, name) => fireEvent.click(within(group(label)).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const slide = (label, value) => fireEvent.change(document.querySelector(`input[type="range"][aria-label="${label}"]`), { target: { value: String(value) } })
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('GrapheneLab', () => {
  it('experiment 1: the bands at Γ, M and K, and a mass that opens a gap', () => {
    render(<GrapheneLab lesson={lesson} />)
    slide('Hopping t', 2.7)
    slide('Mass Δ', 0)
    expect([fact('eg'), fact('em'), fact('gap'), fact('v')]).toEqual(['±8.10', '±2.70', '0.00', '8.74'])
    slide('Hopping t', 3)
    expect([fact('eg'), fact('em'), fact('gap'), fact('v')]).toEqual(['±9.00', '±3.00', '0.00', '9.71'])
    slide('Hopping t', 2.7)
    slide('Mass Δ', 1)
    expect([fact('gap'), fact('eg'), fact('em')]).toEqual(['2.00', '±8.16', '±2.88'])
    slide('Mass Δ', 3)
    expect(fact('gap')).toBe('6.00')
    for (const s of ['E at Γ = ±8.10, E at M = ±2.70 and the gap at K = 0.00', '8.74 × 10⁵ m/s', 'E at Γ = ±9.00 and E at M = ±3.00',
      'velocity rises to 9.71', 'gap at K = 2.00, E at Γ = ±8.16 and E at M = ±2.88', 'gap at K = 6.00']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: the twist towards the magic angle', () => {
    render(<GrapheneLab lesson={lesson} />)
    press('Bench', 'Twist')
    slide('Twist θ', 5)
    expect([fact('L'), fact('atoms'), fact('alpha'), fact('verdict')]).toEqual(['2.82', '526', '0.129', 'Bands still dispersive'])
    slide('Twist θ', 2)
    expect([fact('L'), fact('atoms'), fact('alpha')]).toEqual(['7.05', '3,283', '0.322'])
    slide('Twist θ', 1.1)
    expect([fact('L'), fact('atoms'), fact('alpha'), fact('verdict')]).toEqual(['12.81', '10,853', '0.585', 'Near the first magic angle: flat bands'])
    slide('Twist θ', 0.8)
    expect([fact('alpha'), fact('verdict')]).toEqual(['0.804', 'Past the first magic angle'])
    for (const s of ['L = 2.82 nm, 526 atoms per moiré cell and α = 0.129, with the verdict Bands still dispersive', 'L = 7.05 nm, 3,283 atoms and α = 0.322',
      'L = 12.81 nm, 10,853 atoms and α = 0.585, with the verdict Near the first magic angle: flat bands', 'α = 0.804 and the verdict Past the first magic angle']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: excitons in three and two dimensions', () => {
    render(<GrapheneLab lesson={lesson} />)
    press('Bench', 'Excitons')
    press('Material', 'GaAs, bulk')
    expect([fact('mu'), fact('R'), fact('a3'), fact('E2'), fact('ratio')]).toEqual(['0.058', '4.74 meV', '11.77', '18.97 meV', '0.7'])
    press('Material', 'Monolayer TMD in hBN')
    expect([fact('mu'), fact('R'), fact('E2'), fact('ratio')]).toEqual(['0.250', '0.168 eV', '0.672 eV', '26.0'])
    slide('Dielectric ε', 9)
    expect([fact('R'), fact('E2')]).toEqual(['41.99 meV', '0.168 eV'])
    for (const s of ['μ = 0.058, ε = 12.9, R = 4.74 meV, the 3D radius 11.77 nm and the 2D binding 4R = 18.97 meV', '4R / kT at 300 K = 0.7',
      'μ = 0.250, ε = 4.5, R = 0.168 eV and 4R = 0.672 eV, with 4R / kT = 26.0', 'R = 41.99 meV and 4R = 0.168 eV']) expect(steps(2)).toContain(s)
  })

  it('the gating bench turns a Fermi level into carriers and volts', () => {
    render(<GrapheneLab lesson={lesson} />)
    press('Bench', 'Gating')
    slide('Fermi level', 0.1)
    press('Oxide', '300 nm')
    expect([fact('n'), fact('volts'), fact('dos')]).toEqual(['0.73', '10.2', '1.47'])
    press('Oxide', '90 nm')
    expect(fact('volts')).toBe('3.1')
    slide('Fermi level', 0.2)
    expect(fact('n')).toBe('2.94')
  })
})
