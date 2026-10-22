/**
 * @vitest-environment jsdom
 *
 * The quantum walks lab offers the three walks the chapter teaches. Each mode
 * must mount, and the numbers the guided experiments ask the reader to read
 * must say what the experiments claim.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import QuantumWalkLab from './QuantumWalkLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'quantum_walks.json',
), 'utf8'))

const readNumber = (label) => {
  const dt = screen.getByText(label)
  return Number(dt.nextElementSibling.textContent.match(/-?\d+(\.\d+)?/)[0])
}

describe('QuantumWalkLab', () => {
  afterEach(cleanup)

  it('runs the coined walk, with unequal peaks from coin |0⟩ that swap sides from |1⟩', () => {
    render(<QuantumWalkLab lesson={lesson} />)
    const fromZero = readNumber('Tallest quantum bar')
    fireEvent.click(screen.getByRole('button', { name: '|1⟩' }))
    const fromOne = readNumber('Tallest quantum bar')
    expect(Math.sign(fromZero)).toBe(-Math.sign(fromOne))
    expect(readNumber('Quantum standard deviation')).toBeGreaterThan(readNumber('Classical standard deviation'))
  })

  it('runs the continuous-time walk, about three times wider than the classical one at t = 8', () => {
    render(<QuantumWalkLab lesson={lesson} />)
    fireEvent.click(screen.getByRole('button', { name: 'Continuous time' }))
    const q = readNumber('Quantum standard deviation')
    const c = readNumber('Classical standard deviation')
    expect(q).toBeCloseTo(8 * Math.SQRT2, 0)
    expect(c).toBeCloseTo(4, 0)
  })

  it('runs the search, whose first peak nearly reaches 1 and comes about twice as late at four times the size', () => {
    render(<QuantumWalkLab lesson={lesson} />)
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    fireEvent.click(screen.getByRole('button', { name: 'n = 8' }))
    const peak8 = screen.getByText('First peak').nextElementSibling.textContent
    fireEvent.click(screen.getByRole('button', { name: 'n = 32' }))
    const peak32 = screen.getByText('First peak').nextElementSibling.textContent
    const [p8, t8] = peak8.match(/\d+(\.\d+)?/g).map(Number)
    const [p32, t32] = peak32.match(/\d+(\.\d+)?/g).map(Number)
    expect(p8).toBeGreaterThan(80)
    expect(p32).toBeGreaterThan(80)
    expect(t32 / t8).toBeGreaterThan(1.7)
    expect(t32 / t8).toBeLessThan(2.3)
  })
})
