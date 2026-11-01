/**
 * @vitest-environment jsdom
 *
 * The electronics bench must mount, and the numbers the guided experiments
 * ask the reader to read must be the numbers the bench shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import ElectronicsBenchLab from './ElectronicsBenchLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'electronics_for_quantum.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))
const mode = (name) => fireEvent.click(group('Mode').getByText(name))

describe('ElectronicsBenchLab', () => {
  afterEach(cleanup)

  it('experiment 1: 3 + 2 is 101, 3 + 3 is 110, and 1, 0, 1, 1 clocks in as 1011', () => {
    render(<ElectronicsBenchLab lesson={lesson} />)
    expect(read('A in binary')).toBe('11')
    expect(read('B in binary')).toBe('10')
    expect(read('Bit 0 sum, carry')).toBe('1, 0')
    expect(read('Bit 1 sum, carry')).toBe('0, 1')
    expect(read('Result')).toBe('101')
    expect(read('Result in decimal')).toBe('5')
    fireEvent.click(group('B').getByText('3'))
    expect(read('Result')).toBe('110')
    expect(read('Result in decimal')).toBe('6')

    const clock = () => fireEvent.click(screen.getByRole('button', { name: 'Clock' }))
    const setD = (v) => fireEvent.click(group('D input').getByText(String(v)))
    setD(1); clock()
    setD(0); clock()
    setD(1); clock(); clock()
    expect(read('Clock edges')).toBe('4')
    expect(read('Register Q3 Q2 Q1 Q0')).toBe('1 0 1 1')
    const rows = [...document.querySelectorAll('table[aria-label="Shift register record"] tbody tr')].map((r) => r.lastChild.textContent)
    expect(rows).toEqual(['0001', '0010', '0101', '1011'])
    fireEvent.click(screen.getByRole('button', { name: 'Copy as CSV' }))
    expect(screen.getByText(/cannot copy here|Copied/)).toBeTruthy()
  })

  it('experiment 2: the RLC fit against theory for three resistors and two seeds', () => {
    render(<ElectronicsBenchLab lesson={lesson} />)
    mode('RLC')
    expect(read('Fitted f0')).toBe('1.592 MHz')
    expect(read('Theory f0')).toBe('1.592 MHz')
    expect(read('Fitted Q')).toBe('10.01')
    expect(read('Theory Q')).toBe('10.00')
    expect(read('Q off by')).toBe('0.1%')
    expect(read('Fitted bandwidth')).toBe('159.0 kHz')
    fireEvent.click(screen.getByText('New seed'))
    expect(read('Fitted Q')).toBe('9.82')
    expect(read('Q off by')).toBe('−1.8%')
    fireEvent.click(screen.getByText('Back to seed 1'))
    fireEvent.click(group('Resistance R').getByText('20 Ω'))
    expect(read('Fitted Q')).toBe('4.99')
    expect(read('Fitted bandwidth')).toBe('319.0 kHz')
    fireEvent.click(group('Resistance R').getByText('50 Ω'))
    expect(read('Fitted Q')).toBe('1.98')
    expect(document.querySelectorAll('table[aria-label="RLC sweep readings"] tbody tr')).toHaveLength(31)
  })

  it('experiment 3: gain against bandwidth', () => {
    render(<ElectronicsBenchLab lesson={lesson} />)
    mode('Op amp')
    expect(read('Gain, theory')).toBe('−10')
    expect(read('Gain in dB')).toBe('20.0 dB')
    expect(read('Bandwidth, theory')).toBe('909 kHz')
    expect(read('−3 dB point, from readings')).toBe('879 kHz')
    fireEvent.click(group('Feedback Rf').getByText('100 kΩ'))
    expect(read('Gain, theory')).toBe('−100')
    expect(read('Gain in dB')).toBe('40.0 dB')
    expect(read('Bandwidth, theory')).toBe('99.0 kHz')
    expect(read('−3 dB point, from readings')).toBe('98.8 kHz')
    expect(read('Gain × bandwidth')).toBe('9.90 MHz')
    fireEvent.click(group('Feedback Rf').getByText('1 MΩ'))
    expect(read('Bandwidth, theory')).toBe('9.99 kHz')
    expect(read('−3 dB point, from readings')).toBe('9.96 kHz')
    expect(read('Gain × bandwidth')).toBe('9.99 MHz')
    fireEvent.click(group('Feedback Rf').getByText('10 kΩ'))
    expect(read('Gain × bandwidth')).toBe('9.09 MHz')
    fireEvent.click(group('Circuit').getByText('Non-inverting'))
    expect(read('Gain, theory')).toBe('11')
    expect(read('Gain × bandwidth')).toBe('10.0 MHz')
  })

  it('every number in the guided steps appears in this test', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const n of ['101', '110', '1 0 1 1', '0001', '1011', '1.592 MHz', '10.01', '10.00', '0.1%', '159.0 kHz', '9.82', '−1.8%', '4.99', '319.0 kHz', '1.98',
      '909 kHz', '879 kHz', '40.0 dB', '99.0 kHz', '98.8 kHz', '9.99 kHz', '9.96 kHz', '9.09 MHz', '9.90 MHz', '10.0 MHz']) {
      expect(steps).toContain(n)
    }
  })
})
