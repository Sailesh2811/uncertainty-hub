/**
 * @vitest-environment jsdom
 *
 * The capacity lab must mount, and the numbers the guided experiments ask
 * the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import CapacityLab from './CapacityLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'quantum_channel_capacity.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))

describe('CapacityLab', () => {
  afterEach(cleanup)

  it('experiment 1: erasure C, Q and CE, the no-cloning zero, and the damping code', () => {
    render(<CapacityLab lesson={lesson} />)
    fireEvent.click(group('Channel').getByText('Erasure'))
    set('Channel strength', 0.25)
    expect(read('C, bits per use')).toBe('0.750')
    expect(read('Q, qubits per use')).toBe('0.500')
    expect(read('Assisted CE, bits per use')).toBe('1.500')
    set('Channel strength', 0.5)
    expect(read('C, bits per use')).toBe('0.500')
    expect(read('Q, qubits per use')).toBe('0.000')
    expect(read('Status of Q')).toBe('Exact: zero by no-cloning')
    set('Channel strength', 0.6)
    expect(read('C, bits per use')).toBe('0.400')
    expect(read('Q, qubits per use')).toBe('0.000')
    fireEvent.click(group('Channel').getByText('Amplitude damping'))
    set('Channel strength', 0.5)
    expect(read('C, bits per use')).toBe('0.472')
    expect(read('Q, qubits per use')).toBe('0.000')
    expect(read('Code that reaches C')).toBe('±78.9° from |0⟩')
  })

  it('experiment 2: the depolarising Q goes from a lower bound to an exact zero', () => {
    render(<CapacityLab lesson={lesson} />)
    fireEvent.click(group('Channel').getByText('Depolarising'))
    set('Channel strength', 0.2)
    expect(read('C, bits per use')).toBe('0.531')
    expect(read('Q, qubits per use')).toBe('0.152')
    expect(read('Assisted CE, bits per use')).toBe('1.152')
    expect(read('Status of Q')).toBe('Lower bound (hashing)')
    set('Channel strength', 0.25)
    expect(read('Q, qubits per use')).toBe('0.007')
    set('Channel strength', 0.3)
    expect(read('Q, qubits per use')).toBe('0.000')
    expect(read('Status of Q')).toBe('Lower bound (hashing)')
    set('Channel strength', 0.35)
    expect(read('Q, qubits per use')).toBe('0.000')
    expect(read('Status of Q')).toBe('Exact: zero by no-cloning')
    expect(read('C, bits per use')).toBe('0.331')
  })

  it('experiment 3: the repeaterless bound falls a hundredfold per 100 km', () => {
    render(<CapacityLab lesson={lesson} />)
    set('Fibre length in kilometres', 100)
    expect(read('Transmission η')).toBe('0.0100')
    expect(read('Bound per use')).toBe('0.0145')
    set('Fibre length in kilometres', 200)
    expect(read('Transmission η')).toBe('1.00 × 10⁻⁴')
    expect(read('Bound per use')).toBe('1.44 × 10⁻⁴')
    expect(read('Bound per second')).toBe('144,277')
    set('Fibre length in kilometres', 300)
    expect(read('Loss (dB)')).toBe('60.0')
    expect(read('Bound per second')).toBe('1,443')
    fireEvent.click(group('Attenuation').getByText('0.16'))
    expect(read('Loss (dB)')).toBe('48.0')
    expect(read('Transmission η')).toBe('1.58 × 10⁻⁵')
    expect(read('Bound per second')).toBe('22,865')
  })

  it('the guided experiments quote the values the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const v of [
      '0.750', '0.500', '1.500', '0.400', '0.472', '±78.9° from |0⟩', '0.531', '0.152', '1.152', '0.007', '0.331',
      'Exact: zero by no-cloning', 'Lower bound (hashing)', '0.0100', '0.0145', '1.00 × 10⁻⁴', '1.44 × 10⁻⁴',
      '144,277', '60.0 dB', '1,443', '48.0 dB', '1.58 × 10⁻⁵', '22,865',
    ]) {
      expect(steps).toContain(v)
    }
  })
})
