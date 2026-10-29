/**
 * @vitest-environment jsdom
 *
 * The light states lab must mount, and the numbers the guided experiments
 * ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import LightStatesLab from './LightStatesLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'states_of_light.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const kind = (name) => fireEvent.click(within(document.querySelector('[aria-label="Kind of light"]')).getByText(name))

describe('LightStatesLab', () => {
  afterEach(cleanup)

  it('experiment 1: same mean, three kinds of light', () => {
    render(<LightStatesLab lesson={lesson} />)
    kind('Fock')
    set('Photon number n', 4)
    expect(read('Mean photon number')).toBe('4.000')
    expect(read('Photon-number variance')).toBe('0.00')
    expect(read('g2(0)')).toBe('0.75')
    expect(read('Var(x)')).toBe('4.500')
    kind('Coherent')
    set('Size of alpha', 2)
    expect(read('Mean photon number')).toBe('4.000')
    expect(read('Photon-number variance')).toBe('4.00')
    expect(read('g2(0)')).toBe('1.00')
    expect(read('Var(x)')).toBe('0.500')
    kind('Thermal')
    set('Mean thermal photon number', 4)
    expect(read('Mean photon number')).toBe('4.000')
    expect(read('Photon-number variance')).toBe('20.00')
    expect(read('g2(0)')).toBe('2.00')
    expect(read('Var(x)')).toBe('4.500')
  })

  it('experiment 2: turning a squeezed ellipse', () => {
    render(<LightStatesLab lesson={lesson} />)
    kind('Squeezed')
    set('Squeezing in decibels', 6)
    set('Squeeze angle theta in degrees', 0)
    expect(read('Var(x)')).toBe('0.126')
    expect(read('Var(p)')).toBe('1.991')
    expect(read('Quietest quadrature (dB)')).toBe('6.00')
    expect(read('Mean photon number')).toBe('0.558')
    expect(read('g2(0)')).toBe('4.79')
    set('Squeeze angle theta in degrees', 90)
    expect(read('Var(x)')).toBe('1.991')
    expect(read('Var(p)')).toBe('0.126')
    set('Squeeze angle theta in degrees', 45)
    expect(read('Var(x)')).toBe('1.058')
    expect(read('Var(p)')).toBe('1.058')
    expect(read('Quietest quadrature (dB)')).toBe('6.00')
  })

  it('experiment 3: loss lowers squeezing and keeps g2(0)', () => {
    render(<LightStatesLab lesson={lesson} />)
    kind('Squeezed')
    set('Squeezing in decibels', 6)
    expect(read('Quietest quadrature (dB)')).toBe('6.00')
    set('Efficiency eta', 0.9)
    expect(read('Quietest quadrature (dB)')).toBe('4.87')
    expect(read('Var(x)')).toBe('0.163')
    set('Efficiency eta', 0.6)
    expect(read('Quietest quadrature (dB)')).toBe('2.59')
    expect(read('Var(x)')).toBe('0.275')
    set('Squeezing in decibels', 12)
    expect(read('Quietest quadrature (dB)')).toBe('3.59')
    kind('Thermal')
    set('Mean thermal photon number', 4)
    set('Efficiency eta', 0.5)
    expect(read('Mean photon number')).toBe('2.000')
    expect(read('g2(0)')).toBe('2.00')
  })

  it('every experiment step names a kind of light the lab has', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const k of ['Fock', 'Coherent', 'Thermal', 'Squeezed']) expect(steps).toContain(k)
  })
})
