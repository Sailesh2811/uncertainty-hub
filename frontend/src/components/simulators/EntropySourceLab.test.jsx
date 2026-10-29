/**
 * @vitest-environment jsdom
 *
 * The entropy lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import EntropySourceLab from './EntropySourceLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'shannon_entropy.json',
), 'utf8'))

const read = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling.textContent
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))
const codeword = (sym) => document.querySelector(`tr[data-symbol="${sym}"]`).querySelectorAll('td')[2].textContent

describe('EntropySourceLab', () => {
  afterEach(cleanup)

  it('experiment 1: questions against entropy', () => {
    render(<EntropySourceLab lesson={lesson} />)
    fireEvent.click(group('Source').getByText('Halves'))
    expect(read('Entropy H')).toBe('1.750')
    expect(read('Average questions')).toBe('1.750')
    expect(['a', 'b', 'c', 'd'].map(codeword)).toEqual(['1', '01', '001', '000'])
    fireEvent.click(group('Source').getByText('Skewed'))
    expect(read('Entropy H')).toBe('1.357')
    expect(read('Average questions')).toBe('1.500')
    expect(read('Extra over H')).toBe('0.143')
    fireEvent.click(group('Source').getByText('Fair four'))
    expect(read('Entropy H')).toBe('2.000')
    expect(read('Average questions')).toBe('2.000')
    fireEvent.click(group('Source').getByText('Certain'))
    expect(read('Entropy H')).toBe('0.000')
    expect(read('Average questions')).toBe('0.000')
  })

  it('experiment 2: taking a joint table apart', () => {
    render(<EntropySourceLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Two variables'))
    fireEvent.click(group('Table').getByText('Independent'))
    expect(read('H(X, Y)')).toBe('2.000')
    expect(read('I(X:Y)')).toBe('0.000')
    fireEvent.click(group('Table').getByText('Weather'))
    expect(read('H(X, Y)')).toBe('1.722')
    expect(read('H(Y)')).toBe('1.000')
    expect(read('H(X | Y)')).toBe('0.722')
    expect(read('I(X:Y)')).toBe('0.278')
    fireEvent.click(group('Table').getByText('Noisy copy'))
    expect(read('H(X | Y)')).toBe('0.469')
    expect(read('I(X:Y)')).toBe('0.531')
    fireEvent.click(group('Table').getByText('Copy'))
    expect(read('H(X | Y)')).toBe('0.000')
    expect(read('I(X:Y)')).toBe('1.000')
  })

  it('experiment 3: the entropy of a text', () => {
    render(<EntropySourceLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Text'))
    fireEvent.click(group('Sample').getByText('English'))
    expect(read('Letters')).toBe('207')
    expect(read('Distinct letters')).toBe('21')
    expect(read('Bits per letter')).toBe('4.01')
    expect(read('log₂ of distinct')).toBe('4.39')
    expect(read('log₂ 26')).toBe('4.70')
    fireEvent.click(group('Sample').getByText('abab'))
    expect(read('Bits per letter')).toBe('1.00')
    fireEvent.click(group('Sample').getByText('Vowels'))
    expect(read('Bits per letter')).toBe('2.32')
    expect(read('log₂ of distinct')).toBe('2.32')
    fireEvent.change(screen.getByLabelText('Text to measure'), { target: { value: 'aaaa' } })
    expect(read('Bits per letter')).toBe('0.00')
  })

  it('the guided steps quote the numbers the tests above read', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const n of ['1.750', '1.357', '1.500', '0.143', '2.000', '0.000', '1.722', '0.722', '0.278', '0.469', '0.531', '1.000', '207', '21', '4.01', '4.39', '4.70', '1.00', '2.32', '0.00']) {
      expect(steps).toContain(n)
    }
  })
})
