/**
 * @vitest-environment jsdom
 *
 * The quantum entropy lab offers the two settings the chapter teaches. Each
 * must mount, and the numbers the guided experiments ask the reader to read
 * must say what the experiments claim.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import EntropyLab from './EntropyLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'quantum_entropy.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)

describe('EntropyLab', () => {
  afterEach(cleanup)

  it('experiment 1: from a product to Φ+, S(A|B) falls from 0 to −1', () => {
    render(<EntropyLab lesson={lesson} />)
    expect(read('S(A|B)')).toBe('−1.000')
    expect(read('I(A:B)')).toBe('2.000')
    fireEvent.change(slider('Entangling angle theta'), { target: { value: '0' } })
    expect(read('S(A)')).toBe('0.000')
    expect(read('S(A|B)')).toBe('0.000')
    fireEvent.change(slider('Entangling angle theta'), { target: { value: '60' } })
    expect(read('S(A)')).toBe('0.811')
    expect(read('S(AB)')).toBe('0.000')
  })

  it('experiment 2: noise turns S(A|B) positive near 0.25, entanglement lasts until 2/3', () => {
    render(<EntropyLab lesson={lesson} />)
    fireEvent.change(slider('Noise fraction q'), { target: { value: '0.25' } })
    expect(read('S(A|B)').startsWith('−')).toBe(true)
    fireEvent.change(slider('Noise fraction q'), { target: { value: '0.3' } })
    expect(read('S(A|B)').startsWith('−')).toBe(false)
    expect(read('Entangled?')).toBe('Yes')
    fireEvent.change(slider('Noise fraction q'), { target: { value: '0.66' } })
    expect(read('Entangled?')).toBe('Yes')
    fireEvent.change(slider('Noise fraction q'), { target: { value: '0.67' } })
    expect(read('Entangled?')).toBe('No')
  })

  it('experiment 3: |0⟩ or |+⟩ has χ = 0.601, the measurement learns 0.399, and 1,000 sends land near it', () => {
    render(<EntropyLab lesson={lesson} />)
    fireEvent.click(screen.getByText('Sending bits through a qubit'))
    expect(read('Holevo χ')).toBe('0.601')
    expect(read('Best measurement learns')).toBe('0.399')
    fireEvent.click(screen.getByText('Send 1,000 times'))
    expect(Math.abs(Number(read('Learned in 1,000 sends')) - 0.399)).toBeLessThan(0.06)
    fireEvent.change(slider('Angle between the two states'), { target: { value: '180' } })
    expect(read('Holevo χ')).toBe('1.000')
    expect(read('Best measurement learns')).toBe('1.000')
  })
})
