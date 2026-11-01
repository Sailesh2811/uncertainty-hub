/**
 * @vitest-environment jsdom
 *
 * The descent lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import DescentLab from './DescentLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'nonlinear_optimisation.json',
), 'utf8'))

afterEach(cleanup)

// Groups are found by their label rather than by getByRole: the guided
// experiments above the benches typeset κ and μ with KaTeX, and jsdom's
// <math> elements have no style object, which crashes the accessible-name
// walk getByRole('group', { name }) does over every group on the page.
const group = (label) => document.querySelector(`[role="group"][aria-label="${label}"]`)
const press = (label, name) => fireEvent.click(within(group(label)).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')
const slide = (label, value) => fireEvent.change(document.querySelector(`input[type="range"][aria-label="${label}"]`), { target: { value: String(value) } })

describe('DescentLab', () => {
  it('experiment 1: steps by condition number and method', () => {
    render(<DescentLab lesson={lesson} />)
    press('Problem', 'Bowl, κ = 10')
    press('Method', 'Gradient')
    expect(fact('steps')).toBe('132')
    press('Problem', 'Bowl, κ = 100')
    expect(fact('steps')).toBe('1,375')
    press('Method', 'Momentum')
    expect(fact('steps')).toBe('95')
    press('Method', 'Line search')
    expect(fact('steps')).toBe('620')
    expect(fact('evals')).toBe('4,705')
    press('Method', 'Newton')
    expect(fact('steps')).toBe('1')
    press('Problem', 'Rosenbrock')
    const rosen = {}
    for (const m of ['Gradient', 'Line search', 'Momentum', 'Newton']) {
      press('Method', m)
      rosen[m] = fact('steps')
    }
    expect(rosen).toEqual({ Gradient: '34,374', 'Line search': '14,446', Momentum: '3,241', Newton: '21' })
    for (const s of ['132', '1,375', '95 steps', '620 steps', '4,705', 'Gradient 34,374, Line search 14,446, Momentum 3,241, Newton 21']) expect(steps(0)).toContain(s)
  }, 30000)

  it('experiment 2: KKT at three points, then penalty against augmented Lagrangian', () => {
    render(<DescentLab lesson={lesson} />)
    press('Bench', 'Constraints')
    expect(fact('f')).toBe('0.500')
    expect(fact('mu')).toBe('(1.00, 0.00, 0.00)')
    expect(fact('kkt')).toBe('KKT holds: the minimum')
    slide('x', 2)
    slide('y', 0)
    expect(fact('active')).toBe('x + y ≤ 2 and y ≥ 0')
    expect(fact('mu')).toBe('(0.00, 0.00, −2.00)')
    expect(fact('sign')).toBe('no')
    slide('x', 1)
    slide('y', 0.5)
    expect(fact('active')).toBe('none')
    expect(fact('stationary')).toBe('no')
    expect(fact('penmiss')).toBe('0.118')
    expect(fact('cond')).toBe('7.8')
    expect(fact('augmiss')).toBe('0.118, 1.38 × 10⁻², 1.63 × 10⁻³, 1.92 × 10⁻⁴, 2.25 × 10⁻⁵, 2.65 × 10⁻⁶')
    press('ρ', 'ρ = 1000')
    expect(fact('penmiss')).toBe('1.33 × 10⁻³')
    expect(fact('cond')).toBe('667.8')
    for (const s of ['f = 0.500', '(1.00, 0.00, 0.00)', '(0.00, 0.00, −2.00)', 'Every μ ≥ 0: no', 'Stationary: no',
      '0.118, 1.38 × 10⁻², 1.63 × 10⁻³, 1.92 × 10⁻⁴, 2.25 × 10⁻⁵, 2.65 × 10⁻⁶', '1.33 × 10⁻³', '667.8']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: ten evaluations, then six', () => {
    render(<DescentLab lesson={lesson} />)
    press('Bench', 'Bayesian optimisation')
    expect(fact('truemin')).toBe('−0.779 at x = 1.826')
    expect(fact('bobest')).toBe('−0.776')
    expect(fact('rsbest')).toBe('−0.715')
    expect(fact('rate')).toBe('Bayesian 20 of 20, random 3 of 20')
    slide('Budget', 6)
    expect(fact('bobest')).toBe('−0.180')
    expect(fact('rate')).toBe('Bayesian 1 of 20, random 2 of 20')
    for (const s of ['−0.779 at x = 1.826', '−0.776', '−0.715', 'Bayesian 20 of 20, random 3 of 20', '−0.180', 'Bayesian 1 of 20, random 2 of 20']) expect(steps(2)).toContain(s)
  }, 30000)
})
