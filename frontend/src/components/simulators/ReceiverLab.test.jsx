/**
 * @vitest-environment jsdom
 *
 * The receiver lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import ReceiverLab from './ReceiverLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'receivers_and_noise.json',
), 'utf8'))

afterEach(cleanup)

// Groups and sliders are found by aria-label rather than getByRole: guided
// experiment text may be typeset by KaTeX, and jsdom's <math> elements break
// the accessible-name walk getByRole does.
const group = (label) => document.querySelector(`[role="group"][aria-label="${label}"]`)
const press = (label, name) => fireEvent.click(within(group(label)).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const slide = (label, value) => fireEvent.change(document.querySelector(`input[type="range"][aria-label="${label}"]`), { target: { value: String(value) } })
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('ReceiverLab', () => {
  it('experiment 1: thermal noise sets the sensitivity', () => {
    render(<ReceiverLab lesson={lesson} />)
    slide('Average power', -25)
    expect([fact('q'), fact('ber'), fact('dominant'), fact('sens')]).toEqual(['5.45', '2.48 × 10⁻⁸', 'thermal', '−24.58'])
    press('Bit rate', '40 Gb/s')
    expect(fact('sens')).toBe('−21.54')
    press('Bit rate', '10 Gb/s')
    press('Feedback resistor', '1,000 Ω')
    expect(fact('sens')).toBe('−26.07')
    press('Temperature', '77 K')
    expect(fact('sens')).toBe('−28.98')
    for (const s of ['Q = 5.45 and the bit error rate 2.48 × 10⁻⁸', 'Read the largest noise: thermal', '−24.58 dBm', '−21.54 dBm', '−26.07 dBm', '−28.98 dBm']) {
      expect(steps(0)).toContain(s)
    }
  })

  it('experiment 2: the best avalanche gain', () => {
    render(<ReceiverLab lesson={lesson} />)
    press('Bench', 'APD')
    expect(fact('q')).toBe('1.73')
    slide('Gain M', 10)
    expect([fact('f'), fact('q')]).toEqual(['7.57', '8.89'])
    slide('Gain M', 60)
    expect(fact('q')).toBe('5.02')
    expect([fact('best-m'), fact('best-q')]).toEqual(['10.5', '8.90'])
    press('Material', 'kA = 0.2')
    expect([fact('best-m'), fact('best-q')]).toEqual(['16.7', '12.07'])
    for (const s of ['Read Q at this gain: 1.73', 'excess noise 7.57 and Q 8.89', 'Read Q 5.02', 'best gain 10.5 and Q at the best gain 8.90', 'best gain 16.7 and Q 12.07']) {
      expect(steps(1)).toContain(s)
    }
  })

  it('experiment 3: bandwidth closes the eye', () => {
    render(<ReceiverLab lesson={lesson} />)
    press('Bench', 'Eye')
    expect([fact('opening'), fact('errors'), fact('measured'), fact('predicted')]).toEqual(['0.975', '19', '4.75 × 10⁻⁴', '5.01 × 10⁻⁴'])
    press('Bandwidth', '0.25 B')
    expect([fact('opening'), fact('errors'), fact('measured'), fact('predicted')]).toEqual(['0.584', '380', '9.50 × 10⁻³', '9.80 × 10⁻³'])
    press('Bandwidth', '0.7 B')
    press('Noise', 'σ = 0.1')
    expect([fact('errors'), fact('predicted')]).toEqual(['0', '4.12 × 10⁻⁷'])
    for (const s of ['eye opening 0.975, 19 errors, measured BER 4.75 × 10⁻⁴ and predicted 5.01 × 10⁻⁴', 'opening 0.584 and 380 errors',
      'measured BER 9.50 × 10⁻³ beside the predicted 9.80 × 10⁻³', '0 errors and the predicted BER 4.12 × 10⁻⁷']) {
      expect(steps(2)).toContain(s)
    }
  })

  it('a new seed redraws the noise', () => {
    render(<ReceiverLab lesson={lesson} />)
    press('Bench', 'Eye')
    const before = fact('errors')
    fireEvent.click(document.querySelector('button.btn-secondary'))
    expect(fact('errors')).not.toBe(before)
  })
})
