/**
 * @vitest-environment jsdom
 *
 * The identical particles lab must mount, and the numbers the guided
 * experiments ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import IdenticalParticlesLab from './IdenticalParticlesLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'identical_particles.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))
const tableRow = (kind) => [...document.querySelector(`tr[data-kind="${kind}"]`).querySelectorAll('td')].map((td) => td.textContent)

describe('IdenticalParticlesLab', () => {
  afterEach(cleanup)

  it('experiment 1: bunching and anti-bunching in levels 1 and 2, nothing in 1 and 3', () => {
    render(<IdenticalParticlesLab lesson={lesson} />)
    expect(tableRow('dist')).toEqual(['0.321', '0.500'])
    expect(tableRow('boson')).toEqual(['0.196', '0.860'])
    expect(tableRow('fermion')).toEqual(['0.410', '0.140'])
    expect(read('Exchange term')).toBe('0.0649')
    fireEvent.click(group('Level b').getByText('3'))
    expect(read('Exchange term')).toBe('0.0000')
    for (const k of ['dist', 'boson', 'fermion']) expect(tableRow(k)[0]).toBe('0.332')
    fireEvent.click(group('Level b').getByText('1'))
    fireEvent.click(group('Particle type').getByText('Fermions'))
    expect(read('rms separation')).toBe('·')
    expect(screen.getByText(/Two fermions cannot share a level/)).toBeTruthy()
  })

  it('experiment 2: the three occupation laws', () => {
    render(<IdenticalParticlesLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Occupation'))
    expect(read('Bose-Einstein')).toBe('0.582')
    expect(read('Fermi-Dirac')).toBe('0.269')
    expect(read('Maxwell-Boltzmann')).toBe('0.368')
    set('u, the energy above mu in units of kT', 0.1)
    expect(read('Bose-Einstein')).toBe('9.508')
    expect(read('Fermi-Dirac')).toBe('0.475')
    expect(read('Maxwell-Boltzmann')).toBe('0.905')
    set('u, the energy above mu in units of kT', 4)
    expect([read('Bose-Einstein'), read('Fermi-Dirac'), read('Maxwell-Boltzmann')]).toEqual(['0.019', '0.018', '0.018'])
  })

  it('experiment 3: the Hong-Ou-Mandel dip', () => {
    render(<IdenticalParticlesLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Hong-Ou-Mandel'))
    expect(read('Coincidence probability')).toBe('0.000')
    expect(read('Both at one output')).toBe('1.000')
    set('Delay tau in units of tau c', 1)
    expect(read('Overlap M')).toBe('0.368')
    expect(read('Coincidence probability')).toBe('0.316')
    set('Delay tau in units of tau c', 0)
    set('Angle theta between the polarisations', 45)
    expect(read('Overlap M')).toBe('0.500')
    expect(read('Coincidence probability')).toBe('0.250')
    set('Angle theta between the polarisations', 0)
    fireEvent.click(group('Particles').getByText('Fermions'))
    expect(read('Coincidence probability')).toBe('1.000')
    fireEvent.click(group('Particles').getByText('Distinguishable'))
    expect(read('Coincidence probability')).toBe('0.500')
  })

  it('the guided experiments quote the values the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const v of ['0.321', '0.196', '0.410', '0.500, 0.860 and 0.140', '0.0649', '0.0000', '0.332',
      '0.582', '0.269', '0.368', '9.508', '0.475', '0.905', '0.019, 0.018 and 0.018', '0.000', '1.000', '0.316', '0.250']) {
      expect(steps).toContain(v)
    }
  })
})
