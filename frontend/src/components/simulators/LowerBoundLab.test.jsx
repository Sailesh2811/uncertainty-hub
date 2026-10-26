/**
 * @vitest-environment jsdom
 *
 * The lower bound lab must mount, and the numbers the guided experiments ask
 * the reader to read must be the numbers it shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import LowerBoundLab from './LowerBoundLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'optimality_of_grover.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const mode = (name) => fireEvent.click(within(document.querySelector('[aria-label="Mode"]')).getByText(name))

describe('LowerBoundLab', () => {
  afterEach(cleanup)

  it('experiment 1: N = 16 sums to 8 at T = 1 and 22 against 24 at T = 3', () => {
    render(<LowerBoundLab lesson={lesson} />)
    set('Items N', 16)
    set('Queries T', 1)
    expect(read('Each distance')).toBe('0.500')
    expect(read('Summed distance')).toBe('8.000')
    expect(read('Bound 2T√N')).toBe('8.000')
    expect(read('Needed for 2/3')).toBe('9.667')
    set('Queries T', 3)
    expect(read('Summed distance')).toBe('22.000')
    expect(read('Bound 2T√N')).toBe('24.000')
    expect(read('Success probability')).toBe('0.961')
  })

  it('experiment 2: N = 256 is forbidden below 6, Grover reaches 2/3 at 8 and peaks at 12', () => {
    render(<LowerBoundLab lesson={lesson} />)
    mode('Success curve')
    set('Items N', 256)
    expect(read('Forbidden below T')).toBe('6')
    expect(read('Grover first reaches 2/3')).toBe('8')
    expect(read('Grover iterations')).toBe('12')
    expect(read('Peak success')).toBe('0.9999')
    set('Queries T', 6)
    expect(read('Success at T')).toBe('0.528')
    expect(read('Ceiling at T')).toBe('0.754')
    set('Queries T', 5)
    expect(read('Ceiling at T')).toBe('0.629')
  })

  it('experiment 3: parity of 4 bits is a coin flip below 2 queries', () => {
    render(<LowerBoundLab lesson={lesson} />)
    mode('Parity')
    fireEvent.click(within(document.querySelector('[aria-label="Bits N"]')).getByText('N = 4'))
    set('Parity queries T', 0)
    expect(read('Worst input')).toBe('0.500')
    expect(read('Average')).toBe('0.500')
    set('Parity queries T', 1)
    expect(read('Worst input')).toBe('0.500')
    expect(read('Average')).toBe('0.500')
    set('Parity queries T', 2)
    expect(read('Worst input')).toBe('1.000')
    fireEvent.click(within(document.querySelector('[aria-label="Bits N"]')).getByText('N = 2'))
    set('Parity queries T', 1)
    expect(read('Worst input')).toBe('1.000')
    expect(read('Queries needed')).toBe('1')
  })

  it('the summed distance never passes the bound for any N it offers', () => {
    render(<LowerBoundLab lesson={lesson} />)
    for (const N of [4, 37, 100, 256]) {
      set('Items N', N)
      for (const T of [1, 5, 13]) {
        set('Queries T', T)
        expect(Number(read('Summed distance'))).toBeLessThanOrEqual(Number(read('Bound 2T√N')) + 1e-3)
      }
    }
  })
})
