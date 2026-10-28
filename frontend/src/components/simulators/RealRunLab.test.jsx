/**
 * @vitest-environment jsdom
 *
 * The real-run lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the ones on screen for run 1.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import RealRunLab from './RealRunLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'hardware', 'running_on_hardware.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const pick = (group, label) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(label))
const cell = (outcome, col) => {
  const rowEl = [...document.querySelectorAll('tbody tr')].find((tr) => tr.querySelector('th')?.textContent === outcome)
  return rowEl.querySelectorAll('td')[col].textContent
}

describe('RealRunLab', () => {
  afterEach(cleanup)

  it('experiment 1: 492 shots of 00, 0.4805 ± 0.0156 at 1,024 shots, ±0.0078 at 4,096', () => {
    render(<RealRunLab lesson={lesson} />)
    expect(screen.getByText(/Run 1 on qubits q130, q131/)).toBeTruthy()
    expect(cell('00', 0)).toBe('492')
    expect(cell('00', 1)).toBe('0.4805 ± 0.0156')
    expect(read('Error bar on 00')).toBe('±0.0156')
    pick('Shots', '4,096')
    expect(read('Error bar on 00')).toBe('±0.0078')
  })

  it('experiment 2: ibm_fez reads 0.0283 raw and 0.0046 mitigated; ibm_torino 0.0195 and 0.0117', () => {
    render(<RealRunLab lesson={lesson} />)
    pick('Device', 'ibm_fez')
    expect(screen.getByText(/qubit 1 on q96, readout 2\.71%/)).toBeTruthy()
    expect(read('TVD to ideal, raw')).toBe('0.0283')
    expect(read('TVD to ideal, mitigated')).toBe('0.0046')
    expect(read('Shot noise alone')).toBe('0.0125')
    pick('Device', 'ibm_torino')
    expect(read('TVD to ideal, raw')).toBe('0.0195')
    expect(read('TVD to ideal, mitigated')).toBe('0.0117')
  })

  it('experiment 3: a one-qubit rotation on q15 sits at the shot-noise level', () => {
    render(<RealRunLab lesson={lesson} />)
    pick('Circuit', 'RY(π/3) on one qubit')
    expect(screen.getByText(/qubit 0 on q15, readout 0\.29%/)).toBeTruthy()
    expect(read('TVD to ideal, raw')).toBe('0.0098')
    expect(read('TVD to ideal, mitigated')).toBe('0.0113')
    expect(read('Shot noise alone')).toBe('0.0108')
    pick('Shots', '4,096')
    expect(read('TVD to ideal, raw')).toBe('0.0042')
    expect(read('TVD to ideal, mitigated')).toBe('0.0027')
    expect(read('Shot noise alone')).toBe('0.0054')
  })

  it('Run again draws a new run, and a change of set-up returns to run 1', () => {
    render(<RealRunLab lesson={lesson} />)
    fireEvent.click(screen.getByText('Run again'))
    expect(screen.getByText(/Run 2 on qubits/)).toBeTruthy()
    pick('Circuit', 'GHZ, 3 qubits')
    expect(screen.getByText(/Run 1 on qubits q130, q131, q132/)).toBeTruthy()
    expect(screen.getByText(/8 × 8/)).toBeTruthy()
  })

  it('the guided steps quote the numbers pinned above', () => {
    const text = JSON.stringify(lesson.guided_experiments)
    for (const s of ['492', '0.4805', '±0.0156', '±0.0078', '0.0283', '0.0046', '0.0125', '0.0195', '0.0117', '2.71%', '0.0098', '0.0113', '0.0108', '0.0042', '0.0027', '0.0054']) {
      expect(text).toContain(s)
    }
  })
})
