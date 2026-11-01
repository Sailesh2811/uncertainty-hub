/**
 * @vitest-environment jsdom
 *
 * The channel coding lab must mount, and the numbers the guided experiments
 * ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import ChannelCodingLab from './ChannelCodingLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'channel_coding.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))
const cells = (sel) => [...document.querySelector(sel).querySelectorAll('td')].map((td) => td.textContent)
const setP = (v) => fireEvent.change(document.querySelector('input[aria-label="Flip probability"]'), { target: { value: String(v) } })

describe('ChannelCodingLab', () => {
  afterEach(cleanup)

  it('experiment 1: Huffman against the entropy', () => {
    render(<ChannelCodingLab lesson={lesson} />)
    expect(cells('[data-symbol="A"]')[1]).toBe('0')
    expect(read('Average length L')).toBe('1.750 bits')
    expect(read('Entropy H')).toBe('1.750 bits')
    fireEvent.click(group('Source').getByText('Skewed'))
    expect(['A', 'B', 'C', 'D'].map((s) => cells(`[data-symbol="${s}"]`)[1])).toEqual(['1', '01', '000', '001'])
    expect(read('Average length L')).toBe('1.900 bits')
    expect(read('Entropy H')).toBe('1.846 bits')
    fireEvent.click(group('Source').getByText('Peaked'))
    expect(read('Average length L')).toBe('1.250 bits')
    expect(read('Entropy H')).toBe('0.848 bits')
    expect(read('L − H')).toBe('0.402 bits')
    for (const k of ['Dyadic', 'Skewed', 'Uniform', 'Peaked']) {
      fireEvent.click(group('Source').getByText(k))
      expect(read('Kraft sum')).toBe('1.000')
    }
  })

  it('experiment 2: repetition at p = 0.1', () => {
    render(<ChannelCodingLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Channel'))
    expect(cells('[data-code="raw"]').slice(1, 3)).toEqual(['0.1000', '0.1018'])
    expect(cells('[data-code="rep3"]').slice(0, 3)).toEqual(['0.333', '0.0280', '0.0283'])
    fireEvent.click(group('Data bits').getByText('100,000'))
    expect(cells('[data-code="rep3"]')[2]).toBe('0.0276')
    expect(read('Capacity 1 − h(p)')).toBe('0.531 bits')
  })

  it('experiment 3: the Hamming code against capacity', () => {
    render(<ChannelCodingLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Channel'))
    fireEvent.click(group('Data bits').getByText('100,000'))
    setP(0.01)
    expect(cells('[data-code="hamming"]').slice(0, 3)).toEqual(['0.571', '0.0009', '0.0009'])
    expect(cells('[data-code="raw"]')[2]).toBe('0.0101')
    expect(read('Capacity 1 − h(p)')).toBe('0.919 bits')
    expect(read('Hamming against capacity')).toBe('Below capacity')
    setP(0.1)
    expect(cells('[data-code="hamming"]').slice(1, 3)).toEqual(['0.0669', '0.0680'])
    expect(read('Hamming against capacity')).toBe('Above capacity')
    expect(cells('[data-code="rep3"]')[1]).toBe('0.0280')
  })

  it('the guided experiments quote the values the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const v of ['1.750', '1.900', '1.846', '1.250', '0.848', '0.402', '1.000', '0.1000', '0.1018', '0.333', '0.0280', '0.0283',
      '0.0276', '0.531', '0.571', '0.0009', '0.0101', '0.919', '0.0669', '0.0680']) {
      expect(steps).toContain(v)
    }
  })
})
