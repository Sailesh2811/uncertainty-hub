/**
 * @vitest-environment jsdom
 *
 * The branch-and-bound lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, screen, cleanup, within } from '@testing-library/react'
import BranchBoundLab from './BranchBoundLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'integer_programming.json',
), 'utf8'))

afterEach(cleanup)

const press = (group, name) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('BranchBoundLab', () => {
  it('experiment 1: the roundings of the LP optimum, and the integer optimum', () => {
    render(<BranchBoundLab lesson={lesson} />)
    press('Show', 'Roundings')
    expect(fact('lp')).toBe('(2.25, 3.75)')
    expect(fact('lpz')).toBe('41.25')
    expect(fact('round-2-4')).toBe('infeasible: 5x + 9y = 46 > 45')
    expect(fact('round-2-3')).toBe('feasible, z = 34')
    expect(fact('round-3-3')).toBe('feasible, z = 39')
    expect(fact('round-3-4')).toBe('infeasible: 5x + 9y = 51 > 45')
    expect(fact('best')).toBe('(0, 5), z = 40')
    for (const s of ['(2.25, 3.75)', '41.25', '(2, 4): infeasible', '5 · 2 + 9 · 4 = 46', '(2, 3) worth 34', '(3, 3) worth 39', '(0, 5), worth 40']) expect(steps(0)).toContain(s)
  })

  it('the plane bench steps through branch and bound', () => {
    render(<BranchBoundLab lesson={lesson} />)
    press('Show', 'Branch and bound')
    expect(fact('node')).toBe('root')
    expect(fact('nodez')).toBe('41.25')
    fireEvent.change(screen.getByRole('slider', { name: 'Nodes solved' }), { target: { value: '9' } })
    expect(fact('node')).toBe('x ≥ 3')
    expect(fact('nodez')).toBe('39')
    expect(fact('nodestatus')).toBe('Pruned by bound')
  })

  it('experiment 2: depth-first against best-first', () => {
    render(<BranchBoundLab lesson={lesson} />)
    press('Bench', 'Tree')
    press('Problem', 'Knapsack')
    press('Node order', 'Depth-first')
    expect(fact('count')).toBe('23')
    expect(fact('foundat')).toBe('23')
    expect(fact('incumbents')).toBe('19, 25, 27')
    press('Node order', 'Best-first')
    expect(fact('count')).toBe('5')
    expect(fact('foundat')).toBe('3')
    press('Problem', 'Running example')
    expect(fact('count')).toBe('9')
    press('Node order', 'Depth-first')
    expect(fact('count')).toBe('9')
    for (const s of ['nodes solved: 23', 'node 23', '19 and 25', 'nodes solved: 5', 'node 3', '9 nodes for Depth-first and 9 for Best-first']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: three cuts to the integer optimum', () => {
    render(<BranchBoundLab lesson={lesson} />)
    press('Bench', 'Cuts')
    expect(fact('cutlp')).toBe('(2.25, 3.75)')
    expect(fact('cutz')).toBe('41.25')
    const add = screen.getByRole('button', { name: 'Add a cut' })
    fireEvent.click(add)
    expect(fact('lastcut')).toBe('4x + 7y ≤ 35')
    expect(fact('cutlp')).toBe('(2.33, 3.67)')
    expect(fact('cutz')).toBe('41')
    fireEvent.click(add)
    expect(fact('lastcut')).toBe('3x + 5y ≤ 25')
    expect(fact('cutlp')).toBe('(2.5, 3.5)')
    expect(fact('cutz')).toBe('40.5')
    fireEvent.click(add)
    expect(fact('lastcut')).toBe('2x + 3y ≤ 15')
    expect(fact('cutlp')).toBe('(0, 5)')
    expect(fact('cutz')).toBe('40')
    expect(fact('whole')).toBe('yes')
    expect(add.disabled).toBe(true)
    for (const s of ['(2.25, 3.75)', '41.25', '4x + 7y ≤ 35', '(2.33, 3.67)', 'value 41', '3x + 5y ≤ 25', '(2.5, 3.5)', '40.5', '2x + 3y ≤ 15', '(0, 5)', 'Whole numbers: yes']) expect(steps(2)).toContain(s)
  })
})
