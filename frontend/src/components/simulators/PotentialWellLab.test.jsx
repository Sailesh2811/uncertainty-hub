/**
 * @vitest-environment jsdom
 *
 * The potential well lab must mount, and the numbers the guided experiments
 * ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import PotentialWellLab from './PotentialWellLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'one_dimensional_potentials.json',
), 'utf8'))

const read = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))

describe('PotentialWellLab', () => {
  afterEach(cleanup)

  it('experiment 1: the infinite well, grid against exact', () => {
    render(<PotentialWellLab lesson={lesson} />)
    expect(read('Exact E1')).toBe('0.376 eV')
    expect(read('Grid E1')).toBe('0.376 eV')
    fireEvent.click(group('State').getByText('2'))
    expect(read('Exact E2')).toBe('1.504 eV')
    fireEvent.click(group('State').getByText('1'))
    set('Well width L in nanometres', 2)
    expect(read('Exact E1')).toBe('0.094 eV')
  })

  it('experiment 2: the finite well at three depths', () => {
    render(<PotentialWellLab lesson={lesson} />)
    fireEvent.click(group('Well').getByText('Finite'))
    expect(read('Bound states')).toBe('2')
    expect(read('Exact E1')).toBe('0.191 eV')
    expect(read('Grid E1')).toBe('0.191 eV')
    expect(read('Decay length')).toBe('0.217 nm')
    expect(read('Outside the well')).toBe('5.8%')
    set('Well depth V0 in electronvolts', 2)
    expect(read('Bound states')).toBe('3')
    set('Well depth V0 in electronvolts', 0.1)
    expect(read('Bound states')).toBe('1')
    expect(read('Exact E1')).toBe('0.064 eV')
    expect(read('Outside the well')).toBe('42.8%')
  })

  it('experiment 3: tunnelling through a barrier', () => {
    render(<PotentialWellLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Barrier'))
    expect(read('κ')).toBe('5.12 per nm')
    expect(read('T exact')).toBe('0.0235')
    expect(read('T thick barrier')).toBe('0.0238')
    set('Barrier width w in nanometres', 1)
    expect(read('T exact')).toBe('1.42 × 10⁻⁴')
    set('Barrier width w in nanometres', 0.5)
    set('Electron energy E in electronvolts', 3)
    expect(read('T exact')).toBe('0.909')
    expect(read('T thick barrier')).toBe('·')
    set('Electron energy E in electronvolts', 3.5)
    expect(read('T exact')).toBe('1.000')
  })

  it('the guided experiments name the controls and the values the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const v of ['0.376 eV', '1.504 eV', '0.094 eV', '0.191 eV', '0.217 nm', '5.8%', 'Bound states = 3', '0.064 eV', '42.8%',
      '5.12 per nm', '0.0235', '0.0238', '1.42 × 10⁻⁴', '0.909', '1.000']) {
      expect(steps).toContain(v)
    }
  })
})
