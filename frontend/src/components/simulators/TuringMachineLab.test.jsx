/**
 * @vitest-environment jsdom
 *
 * The Turing machine lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import TuringMachineLab from './TuringMachineLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'turing_machines_and_reversibility.json',
), 'utf8'))

afterEach(cleanup)

// Groups are found by aria-label rather than getByRole: guided experiment
// text may be typeset by KaTeX, and jsdom's <math> elements break the
// accessible-name walk getByRole does.
const group = (label) => document.querySelector(`[role="group"][aria-label="${label}"]`)
const press = (label, name) => fireEvent.click(within(group(label)).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('TuringMachineLab', () => {
  it('experiment 1: increment and palindrome step counts', () => {
    render(<TuringMachineLab lesson={lesson} />)
    press('Machine', 'Binary increment')
    press('Input', '1011')
    press('Run', 'Run')
    expect([fact('tape'), fact('steps'), fact('result')]).toEqual(['1100', '8', 'done'])
    press('Input', '111')
    press('Run', 'Run')
    expect([fact('tape'), fact('steps')]).toEqual(['1000', '8'])
    press('Machine', 'Palindrome check')
    press('Input', '0110')
    press('Run', 'Run')
    expect([fact('result'), fact('steps')]).toEqual(['accept', '15'])
    press('Input', '0100')
    press('Run', 'Run')
    expect([fact('result'), fact('steps')]).toEqual(['reject', '13'])
    press('Input', '00000000')
    press('Run', 'Run')
    expect([fact('result'), fact('steps')]).toEqual(['accept', '45'])
    for (const s of ['tape 1100, steps 8 and result done', 'tape 1000 and steps 8', 'result accept after 15 steps',
      'result reject after 13 steps', 'result accept after 45 steps']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: unary addition and a machine that never halts', () => {
    render(<TuringMachineLab lesson={lesson} />)
    press('Machine', 'Unary addition')
    press('Input', '111+11')
    press('Run', 'Run')
    expect([fact('tape'), fact('steps'), fact('result')]).toEqual(['11111', '8', 'done'])
    press('Input', '1+1')
    press('Run', 'Run')
    expect([fact('tape'), fact('steps')]).toEqual(['11', '5'])
    press('Machine', 'Runs for ever')
    press('Run', 'Run')
    expect([fact('steps'), fact('result')]).toEqual(['1,000', 'running'])
    press('Run', 'Run')
    expect([fact('steps'), fact('result')]).toEqual(['2,000', 'running'])
    for (const s of ['tape 11111, steps 8 and result done', 'tape 11 after 5 steps', 'steps 1,000 and result running',
      'steps 2,000 and result running']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: compute, copy, uncompute', () => {
    render(<TuringMachineLab lesson={lesson} />)
    press('Bench', 'Reversible adder')
    press('Preset', 'Compute')
    expect([fact('gates'), fact('toffolis'), fact('correct'), fact('garbage'), fact('which')]).toEqual(['4', '2', 'no', '3', 'b, c, d'])
    press('Preset', 'Compute and copy')
    expect([fact('gates'), fact('correct'), fact('garbage')]).toEqual(['6', 'yes', '3'])
    for (const g of ['CNOT b → c', 'Toffoli b, c → d', 'CNOT a → b', 'Toffoli a, b → d']) press('Add gate', g)
    expect([fact('gates'), fact('toffolis'), fact('garbage'), fact('which')]).toEqual(['10', '4', '0', 'none'])
    press('Input a', '1')
    press('Input b', '1')
    press('Input c', '1')
    expect(fact('wires')).toBe('1 1 1 0 1 1')
    press('Preset', 'Compute, copy, uncompute')
    expect([fact('gates'), fact('garbage')]).toEqual(['10', '0'])
    for (const s of ['gates 4, Toffolis 2, sum and carry on s, co no, and garbage wires 3 (b, c, d)',
      'gates 6, sum and carry on s, co yes, and garbage wires still 3', 'gates 10, Toffolis 4, garbage wires 0 and which none',
      'a b c d s co as 1 1 1 0 1 1', '10 gates and 0 garbage wires']) expect(steps(2)).toContain(s)
  })
})
