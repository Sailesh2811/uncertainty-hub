/**
 * @vitest-environment jsdom
 *
 * The band lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import BandLab from './BandLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'electrons_in_solids.json',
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

describe('BandLab', () => {
  it('experiment 1: barriers open gaps and narrow bands', () => {
    render(<BandLab lesson={lesson} />)
    press('Barrier width', '0.1 nm')
    slide('Barrier V0', 1)
    expect([fact('gap1'), fact('b1-width')]).toEqual(['0.363', '1.330'])
    slide('Barrier V0', 4)
    expect([fact('b1-bottom'), fact('b1-top'), fact('b1-width'), fact('gap1')]).toEqual(['0.612', '1.552', '0.940', '1.318'])
    slide('Barrier V0', 8)
    expect([fact('gap1'), fact('b1-width')]).toEqual(['2.311', '0.623'])
    slide('Barrier V0', 4)
    press('Barrier width', '0.2 nm')
    expect([fact('b1-bottom'), fact('b1-top'), fact('b1-width')]).toEqual(['1.162', '1.833', '0.671'])
    for (const s of ['gap 1 = 0.363 eV and band 1 width = 1.330 eV', 'from 0.612 to 1.552 eV, width 0.940 eV, and gap 1 = 1.318 eV',
      'gap 1 = 2.311 eV and band 1 width = 0.623 eV', 'from 1.162 to 1.833 eV, width 0.671 eV']) expect(steps(0)).toContain(s)
  })

  it('experiment 1, no barrier: one open band and no gap', () => {
    render(<BandLab lesson={lesson} />)
    slide('Barrier V0', 0)
    expect(fact('gap1')).toBe('none')
    expect(fact('b1-top')).toBe('no gap below 9 eV')
  })

  it('experiment 2: filling decides metal or insulator', () => {
    render(<BandLab lesson={lesson} />)
    press('Bench', 'Tight binding')
    slide('Hopping t', 1)
    expect([fact('width'), fact('mass')]).toEqual(['4.00', '0.423'])
    press('Electrons per atom', 'ν = 1')
    expect([fact('ef'), fact('verdict')]).toEqual(['0.000', 'Partly filled band: metal'])
    press('Electrons per atom', 'ν = 0.5')
    expect(fact('ef')).toBe('−1.414')
    press('Electrons per atom', 'ν = 2')
    expect([fact('ef'), fact('verdict')]).toEqual(['band full', 'Full band: insulator'])
    slide('Hopping t', 0.5)
    expect([fact('width'), fact('mass')]).toEqual(['2.00', '0.847'])
    for (const s of ['4t = 4.00 eV and the effective mass 0.423 m', 'Fermi level 0.000 eV and the verdict Partly filled band: metal',
      'Fermi level −1.414 eV', 'Fermi level band full and the verdict Full band: insulator', 'bandwidth 2.00 eV and the effective mass 0.847 m']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: the Fermi gas of three metals', () => {
    render(<BandLab lesson={lesson} />)
    press('Bench', 'Fermi gas')
    press('Metal', 'Copper')
    press('Temperature', '300 K')
    expect([fact('kf'), fact('ef'), fact('vf'), fact('tf')]).toEqual(['13.6', '7.03', '1.57', '81,600'])
    expect([fact('kt'), fact('heat')]).toEqual(['0.0259', '0.0181'])
    press('Temperature', '3,000 K')
    expect([fact('kt'), fact('heat')]).toEqual(['0.2585', '0.1814'])
    press('Temperature', '300 K')
    press('Metal', 'Sodium')
    expect(fact('ef')).toBe('3.24')
    press('Metal', 'Aluminium')
    expect(fact('ef')).toBe('11.67')
    for (const s of ['kF = 13.6 per nm, EF = 7.03 eV, vF = 1.57 and TF = 81,600 K', 'kT = 0.0259 eV and the heat capacity per electron 0.0181',
      'kT = 0.2585 eV and the heat capacity 0.1814', 'EF = 3.24 eV', 'EF = 11.67 eV']) expect(steps(2)).toContain(s)
  })
})
