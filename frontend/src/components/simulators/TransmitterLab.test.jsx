/**
 * @vitest-environment jsdom
 *
 * The transmitter lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import TransmitterLab from './TransmitterLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'transmitters_and_modulation.json',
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

describe('TransmitterLab', () => {
  it('experiment 1: threshold, delay and ringing', () => {
    render(<TransmitterLab lesson={lesson} />)
    slide('Current', 10)
    expect([fact('ith'), fact('power')]).toEqual(['14.29', '0.00'])
    slide('Current', 30)
    expect([fact('power'), fact('dbm')]).toEqual(['3.77', '5.76'])
    press('Step to', '30 mA')
    press('Bias', '0 mA')
    expect([fact('half'), fact('formula'), fact('peak')]).toEqual(['1.42', '1.29', '23.62'])
    press('Bias', '10 mA')
    expect([fact('half'), fact('formula')]).toEqual(['0.61', '0.48'])
    press('Bias', '28 mA')
    expect([fact('half'), fact('ring'), fact('fr')]).toEqual(['already lasing', '3.98', '3.98'])
    press('Step to', '40 mA')
    expect([fact('ring'), fact('fr')]).toEqual(['5.07', '5.09'])
    for (const s of ['power 0.00 mW', 'the threshold is 14.29 mA', 'power 3.77 mW, which is 5.76 dBm',
      'half power at 1.42 ns, threshold reached by formula at 1.29 ns, and peak power 23.62 mW', 'half power at 0.61 ns and the formula 0.48 ns',
      'already lasing, and ringing 3.98 GHz, equal to the small-signal fR of 3.98 GHz', 'ringing 5.07 GHz against the small-signal fR of 5.09 GHz']) {
      expect(steps(0)).toContain(s)
    }
  })

  it('experiment 2: biasing a modulator', () => {
    render(<TransmitterLab lesson={lesson} />)
    press('Bench', 'Modulator')
    slide('Bias', 2)
    slide('Swing', 2)
    press('Visibility', 'v = 1')
    expect([fact('hi'), fact('lo'), fact('er')]).toEqual(['0.854', '0.146', '7.7'])
    slide('Swing', 4)
    expect([fact('hi'), fact('lo'), fact('er')]).toEqual(['1.000', '0.000', 'infinite'])
    press('Visibility', 'v = 0.99')
    expect([fact('hi'), fact('lo'), fact('er')]).toEqual(['0.995', '0.005', '23.0'])
    press('Visibility', 'v = 0.95')
    expect(fact('er')).toBe('15.9')
    press('Visibility', 'v = 1')
    slide('Bias', 4)
    slide('Swing', 4)
    expect([fact('hi'), fact('lo'), fact('er')]).toEqual(['0.500', '0.500', '0.0'])
    for (const s of ['levels 0.854 and 0.146 and an extinction ratio of 7.7 dB', 'levels 1.000 and 0.000 and an infinite extinction ratio',
      'levels 0.995 and 0.005 and 23.0 dB', 'Read 15.9 dB', 'both levels 0.500 and 0.0 dB']) {
      expect(steps(1)).toContain(s)
    }
  })

  it('experiment 3: noise on a constellation', () => {
    render(<TransmitterLab lesson={lesson} />)
    press('Bench', 'Constellation')
    press('Format', '16-QAM')
    press('SNR', '14 dB')
    press('Seed', 'Seed 1')
    expect([fact('errors'), fact('ser'), fact('theory')]).toEqual(['138 of 4,000', '0.03450', '0.0372'])
    press('SNR', '18 dB')
    expect([fact('errors'), fact('ser'), fact('theory')]).toEqual(['3 of 4,000', '0.00075', '5.73 × 10⁻⁴'])
    press('Seed', 'Seed 3')
    expect(fact('errors')).toBe('4 of 4,000')
    press('Seed', 'Seed 1')
    press('Format', '64-QAM')
    expect([fact('errors'), fact('ser'), fact('theory')]).toEqual(['559 of 4,000', '0.13975', '0.140'])
    press('Format', 'QPSK')
    press('SNR', '8 dB')
    expect([fact('errors'), fact('ser'), fact('theory')]).toEqual(['48 of 4,000', '0.01200', '0.0120'])
    for (const s of ['138 of 4,000 wrong, a measured rate of 0.03450 against the theory 0.0372', '3 of 4,000 wrong, 0.00075 against 5.73 × 10⁻⁴',
      'Read 4 of 4,000', '559 of 4,000, 0.13975 against the theory 0.140', '48 of 4,000, 0.01200 against 0.0120']) {
      expect(steps(2)).toContain(s)
    }
  })

  it('the predictions agree with the benches', () => {
    expect(lesson.guided_experiments[2].predict.explanation).toContain('3 wrong for 16-QAM and 559 for 64-QAM')
    expect(lesson.guided_experiments[1].predict.explanation).toContain('23.0 dB')
  })
})
