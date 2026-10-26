/**
 * @vitest-environment jsdom
 *
 * The bosonic code lab must mount in all three modes, and every number the
 * guided experiments tell the reader to read must be what the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import BosonicCodeLab from './BosonicCodeLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'research', 'bosonic_codes.json',
), 'utf8'))

// Labels may carry <sup>/<sub>, so match a dt on its whole text.
const read = (label) => {
  const dt = [...document.querySelectorAll('dt')].find((d) => d.textContent === label)
  if (!dt) throw new Error(`no fact labelled ${label}`)
  return dt.nextElementSibling.textContent
}
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const mode = (label) => fireEvent.click(within(document.querySelector('[aria-label="Lab mode"]')).getByText(label))

describe('BosonicCodeLab', () => {
  afterEach(cleanup)

  it('experiment 1: parity 1.000 then 0.677, P(phase flip) 0.1614, fidelities 0.837 and 0.998, W(0, 0) −0.318', () => {
    render(<BosonicCodeLab lesson={lesson} />)
    expect(read('Parity ⟨Π⟩')).toBe('1.000')
    expect(read('Mean photon number')).toBe('4.00')
    set('Loss κt', 0.05)
    expect(read('Parity ⟨Π⟩')).toBe('0.677')
    expect(read('P(phase flip)')).toBe('0.1614')
    expect(read('Fidelity of the cat')).toBe('0.837')
    expect(read('Fidelity of |α⟩ alone')).toBe('0.998')
    mode('Wigner')
    fireEvent.click(within(document.querySelector('[aria-label="Wigner state"]')).getByText('Odd cat'))
    set('Wigner |α|²', 4)
    expect(read('W(0, 0)')).toBe('−0.318')
  })

  it('experiment 2: phase flips 0.0188, 0.0382, 0.0736; bit-flip scale 0.0183, 3.35e−4, 1.13e−7', () => {
    render(<BosonicCodeLab lesson={lesson} />)
    set('Loss κt', 0.01)
    set('Mean photon number |α|²', 2)
    expect(read('P(phase flip)')).toBe('0.0188')
    expect(read('Bit-flip scale e−2|α|²')).toBe('0.0183')
    set('Mean photon number |α|²', 4)
    expect(read('P(phase flip)')).toBe('0.0382')
    expect(read('Bit-flip scale e−2|α|²')).toBe('3.35e−4')
    set('Mean photon number |α|²', 8)
    expect(read('P(phase flip)')).toBe('0.0736')
    expect(read('Bit-flip scale e−2|α|²')).toBe('1.13e−7')
  })

  it('experiment 3: 30, 181 and 522 errors; 551 at 6 dB and 60 at 15 dB', () => {
    render(<BosonicCodeLab lesson={lesson} />)
    mode('GKP')
    expect(read('Effective width σeff')).toBe('0.300')
    expect(read('Logical errors in 5,000')).toBe('30')
    expect(read('Formula expects')).toBe('31')
    set('Noise width σ', 0.3)
    expect(read('Logical errors in 5,000')).toBe('181')
    set('Noise width σ', 0.4)
    expect(read('Effective width σeff')).toBe('0.458')
    expect(read('Logical errors in 5,000')).toBe('522')
    set('Noise width σ', 0.3)
    set('Squeezing in decibels', 6)
    expect(read('Logical errors in 5,000')).toBe('551')
    set('Squeezing in decibels', 15)
    expect(read('Logical errors in 5,000')).toBe('60')
  })

  it('the Wigner view: even cat +0.318 at the origin, a coherent state has no negative value', () => {
    render(<BosonicCodeLab lesson={lesson} />)
    mode('Wigner')
    expect(read('W(0, 0)')).toBe('0.318')
    fireEvent.click(within(document.querySelector('[aria-label="Wigner state"]')).getByText('Coherent'))
    expect(read('Most negative W')).toBe('0.000')
    fireEvent.click(within(document.querySelector('[aria-label="Wigner state"]')).getByText('GKP |0⟩ (10 dB)'))
    expect(Number(read('Most negative W').replace('−', '-'))).toBeLessThan(-0.1)
  })

  it('the experiments quote the numbers this test pins', () => {
    const text = JSON.stringify(lesson.guided_experiments)
    for (const n of ['0.677', '0.1614', '0.837', '0.998', '−0.318', '0.0188', '0.0382', '0.0736', '0.0183', '3.35e−4', '1.13e−7', '0.300', '0.458', '522', '551', '60']) {
      expect(text).toContain(n)
    }
  })
})
