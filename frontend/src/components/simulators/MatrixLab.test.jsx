/**
 * @vitest-environment jsdom
 *
 * The matrix lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import MatrixLab from './MatrixLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', 'matrices_and_operators.json',
), 'utf8'))

const read = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling.textContent
const pick = (group, name) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(name))
const type = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const cells = (title) => [...screen.getByRole('table', { name: title }).querySelectorAll('td')].map((td) => td.textContent)

describe('MatrixLab', () => {
  afterEach(cleanup)

  it('has three guided experiments, each with a prediction', () => {
    expect(lesson.guided_experiments).toHaveLength(3)
    for (const e of lesson.guided_experiments) expect(e.predict.options).toContain(e.predict.answer)
  })

  it('experiment 1: XZ and ZX differ by a sign; X with X and Z with S commute', () => {
    render(<MatrixLab lesson={lesson} />)
    pick('Matrix A', 'X')
    pick('Matrix B', 'Z')
    expect(read('AB top right')).toBe('−1.000')
    expect(read('BA top right')).toBe('1.000')
    expect(read('AB = BA?')).toBe('No')
    expect(cells('AB')).toEqual(['0.000', '−1.000', '1.000', '0.000'])
    expect(cells('BA')).toEqual(['0.000', '1.000', '−1.000', '0.000'])
    pick('Matrix B', 'X')
    expect(cells('AB')).toEqual(['1.000', '0.000', '0.000', '1.000'])
    expect(read('AB = BA?')).toBe('Yes')
    pick('Matrix A', 'Z')
    pick('Matrix B', 'S')
    expect(read('AB = BA?')).toBe('Yes')
  })

  it('experiment 2: S, X, R(90°) and a typed matrix', () => {
    render(<MatrixLab lesson={lesson} />)
    pick('Matrix A', 'S')
    expect(read('Hermitian')).toBe('No')
    expect(read('Unitary')).toBe('Yes')
    expect(read('Eigenvalue 1')).toBe('1.000')
    expect(read('Eigenvalue 2')).toBe('1.000i')
    pick('Matrix A', 'X')
    expect(read('Hermitian')).toBe('Yes')
    expect(read('Unitary')).toBe('Yes')
    expect(read('Eigenvalue 1')).toBe('1.000')
    expect(read('Eigenvalue 2')).toBe('−1.000')
    expect(read('Eigenvector 1')).toBe('(0.707, 0.707)')
    expect(read('Eigenvector 2')).toBe('(0.707, −0.707)')
    pick('Matrix A', 'R(θ)')
    type('A turn angle', 90)
    expect(read('Unitary')).toBe('Yes')
    expect(read('Hermitian')).toBe('No')
    expect(read('Eigenvalue 1')).toBe('1.000i')
    expect(read('Eigenvalue 2')).toBe('−1.000i')
    pick('Matrix A', 'Custom')
    type('A row 1 column 1 real part', 2)
    type('A row 1 column 2 real part', 1)
    type('A row 2 column 1 real part', 1)
    type('A row 2 column 2 real part', 2)
    expect(read('Hermitian')).toBe('Yes')
    expect(read('Unitary')).toBe('No')
    expect(read('Trace')).toBe('4.000')
    expect(read('Determinant')).toBe('3.000')
    expect(read('Eigenvalue 1')).toBe('3.000')
    expect(read('Eigenvalue 2')).toBe('1.000')
  })

  it('experiment 3: ⟨Z⟩ and ⟨X⟩ on |+⟩, |0⟩ and 0.6|0⟩ + 0.8|1⟩; S gives a complex value', () => {
    render(<MatrixLab lesson={lesson} />)
    pick('Matrix A', 'Z')
    pick('State', '|+⟩')
    expect(read('⟨ψ|A|ψ⟩')).toBe('0.000')
    pick('State', '|0⟩')
    expect(read('⟨ψ|A|ψ⟩')).toBe('1.000')
    pick('State', 'Custom')
    type('alpha real part', 0.6)
    type('beta real part', 0.8)
    expect(read('⟨ψ|A|ψ⟩')).toBe('−0.280')
    pick('Matrix A', 'X')
    expect(read('⟨ψ|A|ψ⟩')).toBe('0.960')
    expect(read('A|ψ⟩')).toBe('(0.800, 0.600)')
    pick('Matrix A', 'S')
    expect(read('Hermitian')).toBe('No')
    expect(read('⟨ψ|A|ψ⟩')).toBe('0.360 + 0.640i')
  })

  it('normalises a typed state and keeps lengths under a unitary only', () => {
    render(<MatrixLab lesson={lesson} />)
    pick('State', 'Custom')
    type('alpha real part', 3)
    type('beta real part', 4)
    pick('Matrix A', 'H')
    expect(read('Length of A|ψ⟩')).toBe('1.000')
    expect(read('A|ψ⟩')).toBe('(0.990, −0.141)')
    pick('Matrix A', 'Custom')
    expect(read('Length of A|ψ⟩')).toBe('1.000')
    type('A row 1 column 1 real part', 2)
    expect(read('Unitary')).toBe('No')
    expect(read('Length of A|ψ⟩')).toBe('1.442')
  })
})
