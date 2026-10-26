/**
 * @vitest-environment jsdom
 *
 * The ket lab must mount, and the numbers the guided experiments ask the
 * reader to read must say what the experiments claim.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import KetLab from './KetLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', 'vectors_and_kets.json',
), 'utf8'))

const read = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const pick = (group, text) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(text))

describe('KetLab', () => {
  afterEach(cleanup)

  it('experiment 1: (1, 1) has length 1.414, and Normalise makes it (0.707, 0.707)', () => {
    render(<KetLab lesson={lesson} />)
    set('β real part', 1)
    expect(read('Length')).toBe('1.414')
    expect(read('Sum of P')).toBe('2.000')
    expect(read('State?')).toBe('No, normalise it')
    fireEvent.click(screen.getByText('Normalise'))
    expect(read('α')).toBe('0.707')
    expect(read('β')).toBe('0.707')
    expect(read('Length')).toBe('1.000')
    expect(read('P(0)')).toBe('0.500')
    expect(read('P(1)')).toBe('0.500')
  })

  it('experiment 2: |0⟩ in Z, X and turned by 30°', () => {
    render(<KetLab lesson={lesson} />)
    expect(read('⟨0|ψ⟩')).toBe('1.000')
    expect(read('⟨1|ψ⟩')).toBe('0.000')
    expect(read('P(0)')).toBe('1.000')
    pick('Basis', 'X: |+⟩, |−⟩')
    expect(read('⟨+|ψ⟩')).toBe('0.707')
    expect(read('⟨−|ψ⟩')).toBe('0.707')
    expect(read('P(+)')).toBe('0.500')
    pick('Basis', 'Turned by t')
    expect(read('⟨b0|ψ⟩')).toBe('0.866')
    expect(read('⟨b1|ψ⟩')).toBe('−0.500')
    expect(read('P(b0)')).toBe('0.750')
    expect(read('⟨φ|ψ⟩')).toBe('0.707')
    expect(read('Length')).toBe('1.000')
  })

  it('experiment 3: θ = 60° is certain in the basis turned by 30°, and a phase moves only X', () => {
    render(<KetLab lesson={lesson} />)
    pick('Set by', 'Angles')
    set('θ', 60)
    expect(read('α')).toBe('0.866')
    expect(read('β')).toBe('0.500')
    expect(read('P(0)')).toBe('0.750')
    expect(read('P(1)')).toBe('0.250')
    pick('Basis', 'X: |+⟩, |−⟩')
    expect(read('P(+)')).toBe('0.933')
    expect(read('P(−)')).toBe('0.067')
    pick('Basis', 'Turned by t')
    set('Basis turn t', 30)
    expect(read('P(b0)')).toBe('1.000')
    set('φ', 90)
    expect(read('β')).toBe('0.500i')
    pick('Basis', 'X: |+⟩, |−⟩')
    expect(read('P(+)')).toBe('0.500')
    pick('Basis', 'Z: |0⟩, |1⟩')
    expect(read('P(0)')).toBe('0.750')
  })

  it('takes the conjugate in the overlap with |+i⟩', () => {
    render(<KetLab lesson={lesson} />)
    pick('Set by', 'Angles')
    set('θ', 90)
    set('φ', 90)
    pick('Other state φ', '|+i⟩')
    expect(read('⟨φ|ψ⟩')).toBe('1.000')
    expect(read('|⟨φ|ψ⟩|²')).toBe('1.000')
  })
})
