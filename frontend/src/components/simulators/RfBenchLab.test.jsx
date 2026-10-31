/**
 * @vitest-environment jsdom
 *
 * The RF bench lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within, screen } from '@testing-library/react'
import RfBenchLab from './RfBenchLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'hardware', 'rf_and_noise_lab.json',
), 'utf8'))

afterEach(cleanup)

// Groups and sliders are found by aria-label rather than getByRole: guided
// experiment text may be typeset by KaTeX, and jsdom's <math> elements break
// the accessible-name walk getByRole does.
const group = (label) => document.querySelector(`[role="group"][aria-label="${label}"]`)
const press = (label, name) => fireEvent.click(within(group(label)).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const slider = (label) => document.querySelector(`input[type="range"][aria-label="${label}"]`)
const slide = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('RfBenchLab', () => {
  it('experiment 1: calibrate the image out of an IQ mixer', () => {
    render(<RfBenchLab lesson={lesson} />)
    expect([fact('wanted'), fact('image'), fact('irr'), fact('dbc')]).toEqual(['6.000 GHz', '5.800 GHz', '26.9 dB', '−26.9 dBc'])
    slide('Phase skew', 0)
    expect(fact('irr')).toBe('30.8 dB')
    slide('Phase skew', 4)
    slide('Gain imbalance', 0)
    expect(fact('irr')).toBe('29.1 dB')
    slide('Gain imbalance', 0.5)
    slide('Correction gain', 0.95)
    slide('Correction phase', -4)
    expect(fact('irr')).toBe('50.1 dB')
    fireEvent.click(screen.getByRole('button', { name: 'Calibrate' }))
    expect([slider('Correction gain').getAttribute('aria-valuetext'), slider('Correction phase').getAttribute('aria-valuetext'), fact('irr')])
      .toEqual(['0.94', '−4.0°', '53.3 dB'])
    for (const s of ['the wanted tone 6.000 GHz, the image tone 5.800 GHz, the image rejection 26.9 dB and the image level −26.9 dBc',
      'Set the phase skew to 0° and read the image rejection 30.8 dB', 'gain imbalance to 0 dB, and read the image rejection 29.1 dB',
      'correction gain to 0.95 and the correction phase to −4°, and read the image rejection 50.1 dB',
      'Read the correction gain 0.94, the correction phase −4.0° and the image rejection 53.3 dB']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: choose the integration time of a qubit readout', () => {
    render(<RfBenchLab lesson={lesson} />)
    press('Bench', 'Readout')
    press('T1', '50 µs')
    slide('Integration time', 1)
    expect([fact('chi'), fact('sep'), fact('sigma'), fact('predicted'), fact('wrong0'), fact('wrong1'), fact('measured')])
      .toEqual(['0.653 MHz', '0.965', '0.250', '96.85%', '30 of 1000', '33 of 1000', '96.85%'])
    slide('Integration time', 2)
    expect([fact('sigma'), fact('predicted'), fact('wrong1'), fact('measured')]).toEqual(['0.177', '98.71%', '16 of 1000', '98.95%'])
    slide('Integration time', 8)
    expect([fact('predicted'), fact('wrong0'), fact('wrong1')]).toEqual(['96.30%', '0 of 1000', '76 of 1000'])
    expect(fact('best')).toBe('2.14 µs, 98.72%')
    press('T1', '200 µs')
    expect(fact('best')).toBe('2.80 µs, 99.59%')
    for (const s of ['the dispersive shift χ 0.653 MHz, the separation of the points 0.965, the blob width σ 0.250 and the predicted fidelity 96.85%',
      'state 0 called 1: 30 of 1000, state 1 called 0: 33 of 1000, and the measured fidelity 96.85%',
      'the blob width σ 0.177, the predicted fidelity 98.71%, state 1 called 0: 16 of 1000 and the measured fidelity 98.95%',
      'the predicted fidelity 96.30%, state 0 called 1: 0 of 1000 and state 1 called 0: 76 of 1000',
      'best integration time 2.14 µs, 98.72%', 'best integration time 2.80 µs, 99.59%']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: measure noise, and find a signal under it', () => {
    render(<RfBenchLab lesson={lesson} />)
    press('Bench', 'Noise')
    press('Noise', 'White')
    press('Segments', '1')
    expect([fact('floor'), fact('scatter')]).toEqual(['2.07', '1.00'])
    press('Segments', '64')
    expect([fact('floor'), fact('scatter')]).toEqual(['1.99', '0.14'])
    press('Segments', '16')
    press('Noise', 'White and 1/f')
    expect([fact('low'), fact('slope')]).toEqual(['9.04', '−0.64'])
    expect([fact('adev1'), fact('adevmin'), fact('adevlast'), fact('model')]).toEqual(['0.989 Hz', '0.143 Hz at 64 s', '0.301 Hz', '86.6 s'])
    press('50 Ω line at', '300 K')
    expect([fact('thermal'), fact('johnson')]).toEqual(['−173.8 dBm/Hz', '0.910 nV/√Hz'])
    press('50 Ω line at', '4 K')
    expect([fact('thermal'), fact('johnson')]).toEqual(['−192.6 dBm/Hz', '0.105 nV/√Hz'])
    press('Bench', 'Correlation')
    press('Samples', '1,000')
    expect([fact('cross'), fact('stderr'), fact('ratio')]).toEqual(['−0.0523', '0.0319', '−1.6'])
    press('Samples', '1,000,000')
    expect([fact('auto'), fact('cross'), fact('stderr'), fact('ratio')]).toEqual(['1.0108', '0.0098', '0.0010', '9.7'])
    for (const s of ['With 1 segment read the white floor 2.07 and the scatter of the floor 1.00', 'read the white floor 1.99 and the scatter of the floor 0.14',
      'below 10 kHz, times the floor 9.04, and the slope, 1 to 10 kHz −0.64',
      'the Allan deviation at 1 s 0.989 Hz, the smallest Allan deviation 0.143 Hz at 64 s, at 512 s 0.301 Hz, and the model best averaging time 86.6 s',
      'read the cross-correlation −0.0523, the standard error 0.0319 and the cross over its error −1.6',
      'the auto-correlation of channel 1 1.0108, the cross-correlation 0.0098, the standard error 0.0010 and the cross over its error 9.7']) expect(steps(2)).toContain(s)
  }, 30000)
})
