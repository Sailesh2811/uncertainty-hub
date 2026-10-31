/**
 * @vitest-environment jsdom
 *
 * The link budget lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import LinkBudgetLab from './LinkBudgetLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'optical_links.json',
), 'utf8'))

afterEach(cleanup)

// Groups and sliders are found by aria-label rather than getByRole: KaTeX in
// the guided text can put <math> elements in jsdom, which have no style
// object and crash the accessible-name walk.
const group = (label) => document.querySelector(`[role="group"][aria-label="${label}"]`)
const press = (label, name) => fireEvent.click(within(group(label)).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')
const slide = (label, value) => fireEvent.change(document.querySelector(`input[type="range"][aria-label="${label}"]`), { target: { value: String(value) } })

describe('LinkBudgetLab', () => {
  it('experiment 1: the 80 km budget, its limit, the receiver and the wavelength', () => {
    render(<LinkBudgetLab lesson={lesson} />)
    expect(fact('total')).toBe('18.5 dB')
    expect(fact('rx')).toBe('−18.5 dBm')
    expect(fact('margin')).toBe('5.5 dB')
    expect(fact('verdict')).toBe('closes, 2.5 dB to spare')
    expect(fact('longest')).toBe('91.0 km')
    slide('Span', 100)
    expect(fact('margin')).toBe('1.1 dB')
    expect(fact('verdict')).toBe('short of the 3 dB margin by 1.9 dB')
    slide('Span', 80)
    press('Receiver', 'PIN, −18 dBm')
    expect(fact('margin')).toBe('−0.5 dB')
    expect(fact('longest')).toBe('64.0 km')
    press('Receiver', 'APD, −24 dBm')
    press('Wavelength', '1310 nm, 0.35 dB/km')
    expect(fact('longest')).toBe('54.2 km')
    press('Wavelength', '1550 nm, 0.2 dB/km')
    slide('Launch', 5)
    expect(fact('longest')).toBe('114.0 km')
    for (const s of ['total loss of 18.5 dB', 'received power of −18.5 dBm', 'margin of 5.5 dB', 'closes, 2.5 dB to spare', '91.0 km',
      'margin of 1.1 dB', 'short of the 3 dB margin by 1.9 dB', 'margin of −0.5 dB', '64.0 km', '54.2 km', '114.0 km']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: channels and counts on the grid', () => {
    render(<LinkBudgetLab lesson={lesson} />)
    press('Bench', 'Grid')
    expect(fact('freq')).toBe('193.1000 THz')
    expect(fact('wavelength')).toBe('1552.52 nm')
    expect(fact('band')).toBe('C')
    expect(fact('count')).toBe('44')
    expect(fact('spacingnm')).toBe('0.801 nm')
    slide('Channel n', 10)
    expect(fact('freq')).toBe('194.1000 THz')
    expect(fact('wavelength')).toBe('1544.53 nm')
    press('Spacing', '50 GHz')
    expect(fact('count')).toBe('87')
    expect(fact('spacingnm')).toBe('0.401 nm')
    expect(fact('freq')).toBe('193.6000 THz')
    expect(fact('wavelength')).toBe('1548.51 nm')
    press('Spacing', '12.5 GHz')
    expect(fact('count')).toBe('351')
    expect(fact('spacingnm')).toBe('0.100 nm')
    for (const s of ['193.1000 THz', '1552.52 nm', '44 channels', '0.801 nm', '194.1000 THz', '1544.53 nm', '87 channels', '0.401 nm',
      '193.6000 THz', '1548.51 nm', '351 channels', '0.100 nm']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: free space against fibre, and a bigger receiver', () => {
    render(<LinkBudgetLab lesson={lesson} />)
    press('Bench', 'Free space')
    expect(fact('theta')).toBe('9.87 µrad')
    expect(fact('radius')).toBe('11.1 cm')
    expect(fact('geometric')).toBe('4.7 dB')
    expect(fact('air')).toBe('2.0 dB')
    expect(fact('total')).toBe('6.7 dB')
    expect(fact('fibreloss')).toBe('2.0 dB')
    expect(fact('lower')).toBe('fibre')
    press('Air loss', 'None')
    slide('Range', 150)
    expect(fact('radius')).toBe('1.48 m')
    expect(fact('geometric')).toBe('26.4 dB')
    expect(fact('fibreloss')).toBe('30.0 dB')
    expect(fact('lower')).toBe('free space')
    press('Receiver', '10 cm')
    expect(fact('geometric')).toBe('20.4 dB')
    press('Receiver', '20 cm')
    expect(fact('geometric')).toBe('14.5 dB')
    for (const s of ['9.87 µrad', '11.1 cm', 'geometric loss of 4.7 dB', 'air loss of 2.0 dB', 'total of 6.7 dB', '2.0 dB for fibre', 'Lower loss: fibre',
      '1.48 m', '26.4 dB', '30.0 dB', 'Lower loss: free space', '20.4 dB', '14.5 dB']) expect(steps(2)).toContain(s)
  })
})
