/**
 * @vitest-environment jsdom
 *
 * The optimisation case lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, screen, cleanup, within } from '@testing-library/react'
import OptimisationCaseLab from './OptimisationCaseLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'advance', 'optimisation_applications.json',
), 'utf8'))

afterEach(cleanup)

const press = (group, name) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')
const solver = (label) => [...document.querySelector(`[data-solver="${label}"]`).querySelectorAll('td')].map((td) => td.textContent)

describe('OptimisationCaseLab', () => {
  it('experiment 1: risk aversion moves BOND; a weak penalty prefers an invalid basket', () => {
    render(<OptimisationCaseLab lesson={lesson} />)
    press('Risk aversion', 'q = 1')
    expect(fact('bond')).toBe('−1.173')
    press('Risk aversion', 'q = 10')
    expect(fact('bond')).toBe('0.575')
    press('Penalty', 'λ = 0.01')
    expect(fact('qubo-best')).toBe('TECH + GOLD + BOND')
    expect(fact('qubo-size')).toBe('3 (breaks the budget)')
    press('Penalty', 'λ = 0.03')
    expect(fact('qubo-best')).toBe('BANK + BOND')
    expect(fact('valid-best')).toBe('BANK + BOND')
    for (const s of ['−1.173', '0.575', 'TECH + GOLD + BOND, 3 assets', 'BANK + BOND']) expect(steps(0)).toContain(s)
  }, 30000)

  it('experiment 2: the TSP penalty weight sweep', () => {
    render(<OptimisationCaseLab lesson={lesson} />)
    press('Bench', 'TSP')
    expect(fact('exact')).toBe('13.48, tour 03124')
    expect(fact('tours')).toBe('12')
    expect(fact('vars')).toBe('25')
    const sweep = [['A = 0.5', '0 of 40', '0 of 40'], ['A = 0.75', '34 of 40', '13 of 40'], ['A = 1', '40 of 40', '6 of 40'], ['A = 4', '40 of 40', '2 of 40']]
    for (const [btn, valid, shortest] of sweep) {
      press('Penalty weight', btn)
      expect(fact('valid')).toBe(valid)
      expect(fact('shortest')).toBe(shortest)
    }
    for (const s of ['13.48, from 12 distinct tours', 'valid runs: 0 of 40', '34 of 40 valid and 13 of 40 shortest', '40 of 40 valid and 6 of 40 shortest', '40 of 40 valid and 2 of 40 shortest']) {
      expect(steps(1)).toContain(s)
    }
  }, 60000)

  it('experiment 3: every solver on the same portfolio, then the capacity switch', () => {
    render(<OptimisationCaseLab lesson={lesson} />)
    press('Penalty', 'λ = 0.1')
    expect(solver('Random valid basket').slice(0, 2)).toEqual(['0.100', '44'])
    expect(solver('QAOA X, p = 1').slice(0, 2)).toEqual(['0.028', '162'])
    expect(solver('QAOA XY, p = 2').slice(0, 2)).toEqual(['0.195', '22'])
    expect(solver('One annealing run').slice(0, 2)).toEqual(['0.290', '14'])
    expect(solver('QAOA XY, p = 2')[2]).toBe('1.000')
    for (const s of ['0.100, 44 samples', '0.028, 162 samples', '0.195, 22 samples', '0.290, 14 samples']) expect(steps(2)).toContain(s)

    press('Bench', 'Capacity')
    expect(fact('open')).toBe('North and South')
    expect(fact('cost')).toBe('82.20')
    expect(fact('checked')).toBe('1,701, 210')
    press('Fixed costs', '× 2')
    expect(fact('open')).toBe('Centre')
    expect(fact('cost')).toBe('138.82')
    for (const s of ['North and South, total 82.20', 'Centre, total 138.82']) expect(steps(2)).toContain(s)
  }, 60000)

  it('six cities with a heavy penalty: every run valid, none the shortest', () => {
    render(<OptimisationCaseLab lesson={lesson} />)
    press('Bench', 'TSP')
    press('Cities', '6 cities')
    press('Penalty weight', 'A = 4')
    expect(fact('exact')).toBe('22.62, tour 032154')
    expect(fact('tours')).toBe('60')
    expect(fact('valid')).toBe('40 of 40')
    expect(fact('shortest')).toBe('0 of 40')
    expect(fact('best-valid')).toBe('24.33')
  }, 60000)
})
