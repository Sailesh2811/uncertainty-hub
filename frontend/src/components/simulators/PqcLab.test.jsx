/**
 * @vitest-environment jsdom
 *
 * The post-quantum cryptography lab must mount in all three modes, and every
 * number the guided experiments tell the reader to read must be what the lab
 * shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import PqcLab from './PqcLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'research', 'post_quantum_cryptography.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const mode = (label) => fireEvent.click(within(document.querySelector('[aria-label="Lab mode"]')).getByText(label))
const trials = () => {
  fireEvent.click(screen.getByText('Run 1,000 trials'))
  return read('Failures in 1,000')
}

describe('PqcLab', () => {
  afterEach(cleanup)

  it('the default encryption decrypts correctly and shows its vectors', () => {
    render(<PqcLab lesson={lesson} />)
    expect(read('Result')).toBe('Correct')
    expect(read('Decrypted')).toBe('1')
    expect(read('Worst-case noise m·w')).toBe('16')
    expect(read('q/4')).toBe('24.25')
    expect(read('Failures in 1,000')).toBe('not yet')
  })

  it('says plainly that the toy parameters are insecure', () => {
    render(<PqcLab lesson={lesson} />)
    expect(screen.getByText('Toy parameters, insecure on purpose.')).toBeTruthy()
  })

  it('experiment 1: 0, 13, 102 and 388 failures; q = 193 gives 0; m = 16 gives 87', () => {
    render(<PqcLab lesson={lesson} />)
    expect(trials()).toBe('0')
    set('Noise width w', 8)
    expect(read('Failures in 1,000')).toBe('not yet')
    expect(trials()).toBe('13')
    set('Noise width w', 12)
    expect(trials()).toBe('102')
    set('Noise width w', 24)
    expect(trials()).toBe('388')
    set('Noise width w', 12)
    fireEvent.click(within(document.querySelector('[aria-label="Modulus q"]')).getByText('q = 193'))
    expect(trials()).toBe('0')
    fireEvent.click(within(document.querySelector('[aria-label="Modulus q"]')).getByText('q = 97'))
    set('Noise width w', 8)
    set('Rows m', 16)
    expect(trials()).toBe('87')
  })

  it('experiment 2: 10 + 5 against 12 is late by 3; y = 2 is in time; x = 25 is 13 late', () => {
    render(<PqcLab lesson={lesson} />)
    mode('Mosca')
    expect(read('x + y')).toBe('15')
    expect(read('Margin z − (x + y)')).toBe('−3')
    expect(read('Verdict')).toBe('Already late')
    set('y, years to migrate', 3)
    expect(read('Verdict')).toBe('Already late')
    set('y, years to migrate', 2)
    expect(read('Margin z − (x + y)')).toBe('0')
    expect(read('Verdict')).toBe('In time')
    set('y, years to migrate', 0)
    set('x, years the data must stay secret', 25)
    expect(read('Margin z − (x + y)')).toBe('−13')
  })

  it('experiment 3: 64, 2,272 and 2,336 bytes, ratios 35.5, 51.7 and 122.8', () => {
    render(<PqcLab lesson={lesson} />)
    mode('Sizes')
    expect(read('X25519 exchange')).toBe('64 bytes')
    expect(read('ML-KEM-768 exchange')).toBe('2,272 bytes')
    expect(read('Hybrid exchange')).toBe('2,336 bytes')
    expect(read('ML-KEM / X25519')).toBe('35.5×')
    expect(read('ML-DSA-65 / Ed25519 signature')).toBe('51.7×')
    expect(read('SLH-DSA / Ed25519 signature')).toBe('122.8×')
  })

  it('a decryption fails visibly when the noise is large', () => {
    render(<PqcLab lesson={lesson} />)
    set('Noise width w', 24)
    let failed = false
    for (let i = 0; i < 20 && !failed; i += 1) {
      failed = read('Result') === 'Failed'
      if (!failed) fireEvent.click(screen.getByText('New key and encryption'))
    }
    expect(failed).toBe(true)
  })
})
