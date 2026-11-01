/**
 * @vitest-environment jsdom
 *
 * The quantum kernel lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, screen, cleanup, within } from '@testing-library/react'
import QuantumKernelLab from './QuantumKernelLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'advance', 'quantum_kernels_and_qsvm.json',
), 'utf8'))

afterEach(cleanup)

const press = (group, name) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }))
const row = (kernel) => document.querySelector(`tr[data-kernel="${kernel}"]`).textContent
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent

describe('QuantumKernelLab', () => {
  it('experiment 1: quantum wins on ad hoc only, and 100 shots break positivity but not the classifier', () => {
    render(<QuantumKernelLab lesson={lesson} />)
    expect(row('quantum')).toContain('100%')
    expect(row('quantum')).toContain('7 of 15')
    expect(row('rbf')).toContain('86%')
    expect(row('rbf')).toContain('13 of 15')
    expect(fact('verdict')).toBe('Quantum wins')
    press('Dataset', 'Rings')
    expect(row('quantum')).toMatch(/^Quantum86%/)
    expect(row('rbf')).toMatch(/100%/)
    expect(fact('verdict')).toBe('RBF wins')
    press('Dataset', 'Blobs')
    expect(row('quantum')).toMatch(/^Quantum67%/)
    press('Dataset', 'Ad hoc')
    press('Kernel entries', '100 shots')
    expect(fact('mineig')).toBe('−0.086')
    expect(row('quantum')).toMatch(/^Quantum100%/)
  })

  it('experiment 2: lowering the bandwidth on blobs ties RBF and brings g toward 1', () => {
    render(<QuantumKernelLab lesson={lesson} />)
    press('Dataset', 'Blobs')
    expect(fact('g')).toBe('4.13')
    press('Bandwidth c', 'c = 0.2')
    expect(fact('verdict')).toBe('Tie')
    expect(fact('g')).toBe('1.68')
    press('Feature map', 'Angle map')
    expect(row('quantum')).toMatch(/^Quantum100%/)
    expect(fact('g')).toBe('1.16')
    expect(screen.queryByRole('group', { name: 'Bandwidth c' })).toBeNull()
  })

  it('experiment 3: the spread collapses with qubits at c = 1 and holds at c = 0.02', () => {
    render(<QuantumKernelLab lesson={lesson} />)
    press('Bench', 'Concentration')
    const at = (n) => document.querySelector(`tr[data-qubits="${n}"]`).textContent
    expect(at(2)).toContain('0.2154')
    expect(at(8)).toContain('0.0051')
    expect(at(8)).toContain('0.0039')
    expect(at(8)).toContain('18,845')
    press('Bandwidth c', 'c = 0.02')
    expect(at(8)).toContain('0.1146')
    expect(at(8)).toContain('1,629')
  })
})
