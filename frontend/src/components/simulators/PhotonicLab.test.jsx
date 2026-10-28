/**
 * @vitest-environment jsdom
 *
 * The photonic lab must mount, and every number the guided experiments ask
 * the reader to read must be what the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import PhotonicLab from './PhotonicLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'hardware', 'photonic_computing.json',
), 'utf8'))

const read = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const bench = (name) => fireEvent.click(screen.getByText(name, { selector: 'button' }))

describe('PhotonicLab', () => {
  afterEach(cleanup)

  it('experiment 1: 0.000 and 0.500 at 50:50, 0.500 at x = 0, 0.100 at x = 0.8, 0.160 at R = 0.3', () => {
    render(<PhotonicLab lesson={lesson} />)
    bench('Beam splitter')
    set('Reflectivity R', 0.5)
    set('Overlap x', 1)
    expect(read('P(one in each output)')).toBe('0.000')
    expect(read('P(both in a)')).toBe('0.500')
    set('Overlap x', 0)
    expect(read('P(one in each output)')).toBe('0.500')
    expect(read('Distinguishable photons')).toBe('0.500')
    set('Overlap x', 0.8)
    expect(read('P(one in each output)')).toBe('0.100')
    set('Overlap x', 1)
    set('Reflectivity R', 0.3)
    expect(read('Perm (T − R)')).toBe('0.400')
    expect(read('P(one in each output)')).toBe('0.160')
    expect(read('Identical fermions')).toBe('1.000')
  })

  it('experiment 2: Fourier 0.333 against 0.222 with 6 suppressed; random 56, 20, 0.314, 0.581, 0.364; 310 sampled', () => {
    render(<PhotonicLab lesson={lesson} />)
    bench('Boson sampler')
    fireEvent.click(screen.getByText('Fourier', { selector: 'button' }))
    set('Modes m', 3)
    set('Photons n', 3)
    expect(read('No shared mode, identical')).toBe('0.333')
    expect(read('No shared mode, distinguishable')).toBe('0.222')
    expect(read('Suppressed patterns')).toBe('6')
    expect(read('Patterns')).toBe('10')
    fireEvent.click(screen.getByText('Random', { selector: 'button' }))
    set('Modes m', 6)
    set('Interferometer seed', 1)
    expect(read('Patterns')).toBe('56')
    expect(read('Collision-free patterns')).toBe('20')
    expect(read('No shared mode, identical')).toBe('0.314')
    expect(read('No shared mode, distinguishable')).toBe('0.581')
    expect(read('Distance between them')).toBe('0.364')
    expect(read('Sampled, no shared mode')).toBe('not yet')
    fireEvent.click(screen.getByText('Sample 1,000 runs'))
    expect(read('Sampled, no shared mode')).toBe('310 of 1,000')
  })

  it('experiment 3: Mach-Zehnder at 0°, 90°, 180°, then one splitter at 30°', () => {
    render(<PhotonicLab lesson={lesson} />)
    bench('Dual-rail gate')
    fireEvent.click(screen.getByText('Set Mach-Zehnder (45°, 45°)'))
    set('Phase phi', 0)
    expect(read('P(mode 0)')).toBe('0.000')
    expect(read('Bloch z')).toBe('−1.000')
    set('Phase phi', 90)
    expect(read('P(mode 0)')).toBe('0.500')
    expect(read('Bloch y')).toBe('1.000')
    set('Phase phi', 180)
    expect(read('P(mode 0)')).toBe('1.000')
    set('Splitter angle theta 2', 0)
    set('Phase phi', 0)
    set('Splitter angle theta 1', 30)
    expect(read('P(mode 0)')).toBe('0.750')
    expect(read('Bloch x')).toBe('0.866')
  })

  it('the experiments quote the numbers this test pins', () => {
    const text = JSON.stringify(lesson.guided_experiments)
    for (const n of ['0.000', '0.500', '0.100', '0.400', '0.160', '0.333', '0.222', '0.314', '0.581', '0.364', '310 of 1,000', '0.750', '0.866']) {
      expect(text).toContain(n)
    }
  })
})
