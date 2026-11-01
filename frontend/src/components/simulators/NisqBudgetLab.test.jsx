/**
 * @vitest-environment jsdom
 *
 * The NISQ budget lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import NisqBudgetLab from './NisqBudgetLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'advance', 'nisq_and_roadmap.json',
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

describe('NisqBudgetLab', () => {
  it('experiment 1: the error budget', () => {
    render(<NisqBudgetLab lesson={lesson} />)
    press('Width', '20')
    slide('Depth', 20)
    press('Two-qubit error', '0.5%')
    expect([fact('n1'), fact('n2'), fact('faults'), fact('F'), fact('verdict'), fact('shots')])
      .toEqual(['400', '200', '1.40', '0.246', 'Needs mitigation', '16.6'])
    press('Width', '10')
    slide('Depth', 10)
    expect([fact('faults'), fact('F'), fact('verdict')]).toEqual(['0.40', '0.670', 'Runs directly'])
    press('Width', '100')
    slide('Depth', 20)
    expect([fact('faults'), fact('F'), fact('verdict')]).toEqual(['7.00', '0.000896', 'Lost in noise'])
    for (const s of ['Read 400 one-qubit gates, 200 two-qubit gates, expected faults 1.40 and circuit fidelity 0.246', 'Needs mitigation and the mitigation shots read 16.6 times',
      'expected faults 0.40, fidelity 0.670 and the verdict Runs directly', 'expected faults 7.00, fidelity 0.000896 and the verdict Lost in noise']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: the depth limit at width 50', () => {
    render(<NisqBudgetLab lesson={lesson} />)
    press('Width', '50')
    press('Two-qubit error', '0.5%')
    expect([fact('d50'), fact('d01')]).toEqual(['1', '27'])
    press('Two-qubit error', '0.2%')
    expect(fact('d01')).toBe('54')
    press('Two-qubit error', '0.1%')
    expect(fact('d01')).toBe('82')
    press('Two-qubit error', '1%')
    expect(fact('d01')).toBe('14')
    for (const s of ['F ≥ 0.5: 1, and the largest depth with F ≥ 0.01: 27', 'F ≥ 0.01: 54', 'F ≥ 0.01: 82', 'F ≥ 0.01: 14']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: what a better Λ buys', () => {
    render(<NisqBudgetLab lesson={lesson} />)
    press('Bench', 'Fault tolerance')
    press('Λ', '2.14')
    press('Target per cycle', '10⁻⁶')
    expect([fact('d'), fact('perLogical'), fact('eps'), fact('hundred')]).toEqual(['27', '1,458', '7.10 × 10⁻⁷', '145,800'])
    press('Λ', '4')
    expect([fact('d'), fact('perLogical'), fact('eps')]).toEqual(['19', '722', '3.49 × 10⁻⁷'])
    press('Target per cycle', '10⁻⁹')
    expect([fact('d'), fact('perLogical')]).toEqual(['29', '1,682'])
    press('Λ', '2.14')
    expect([fact('d'), fact('perLogical')]).toEqual(['45', '4,050'])
    for (const s of ['code distance 27, physical qubits per logical 1,458, projected error per cycle 7.10 × 10⁻⁷ and qubits for 100 logical 145,800',
      'code distance 19, physical qubits per logical 722 and projected error per cycle 3.49 × 10⁻⁷', 'code distance 29 and physical qubits per logical 1,682',
      'code distance 45 and physical qubits per logical 4,050']) expect(steps(2)).toContain(s)
  })
})
