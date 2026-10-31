/**
 * @vitest-environment jsdom
 *
 * The Lindblad lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import LindbladLab from './LindbladLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'open_quantum_systems.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))

describe('LindbladLab', () => {
  afterEach(cleanup)

  it('experiment 1: T2 = 2T1, then pure dephasing halves it', () => {
    render(<LindbladLab lesson={lesson} />)
    expect(read('T2 = 1/(1/2T1 + 1/Tφ)')).toBe('100.0 µs')
    set('Read time in microseconds', 100)
    expect(read('ρ11 at t')).toBe('0.068')
    expect(read('|ρ01| at t')).toBe('0.184')
    expect(read('Purity at t')).toBe('0.941')
    set('Pure dephasing time in microseconds', 100)
    expect(read('T2 = 1/(1/2T1 + 1/Tφ)')).toBe('50.0 µs')
    expect(read('|ρ01| at t')).toBe('0.068')
    expect(read('ρ11 at t')).toBe('0.068')
  })

  it('experiment 2: fits from shots approach the true times', () => {
    render(<LindbladLab lesson={lesson} />)
    set('Pure dephasing time in microseconds', 100)
    expect(read('True T2')).toBe('50.0 µs')
    expect(read('Fitted T1')).toBe('50.8 µs')
    expect(read('Fitted T2')).toBe('52.5 µs')
    fireEvent.click(group('Shots per point').getByText('50'))
    expect(read('Fitted T1')).toBe('53.4 µs')
    expect(read('Fitted T2')).toBe('76.6 µs')
    fireEvent.click(group('Shots per point').getByText('5,000'))
    expect(read('Fitted T1')).toBe('50.2 µs')
    expect(read('Fitted T2')).toBe('49.7 µs')
  })

  it('experiment 3: a strong drive leaves at most one half in |1⟩', () => {
    render(<LindbladLab lesson={lesson} />)
    fireEvent.click(screen.getByText('Reset'))
    set('T1 in microseconds', 20)
    fireEvent.click(group('Starting state').getByText('|0⟩'))
    set('Rabi frequency in kilohertz', 10)
    expect(read('Steady ρ11')).toBe('0.380')
    set('Rabi frequency in kilohertz', 50)
    expect(read('Steady ρ11')).toBe('0.494')
    expect(read('ρ11 at t')).toBe('0.569')
    set('Rabi frequency in kilohertz', 200)
    expect(read('Steady ρ11')).toBe('0.500')
  })

  it('the guided experiments quote the values the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const v of ['100.0 µs', '0.068', '0.184', '0.941', '50.0 µs', '50.8 µs', '52.5 µs', '53.4 µs', '76.6 µs', '50.2 µs', '49.7 µs', '0.380', '0.494', '0.569', '0.500']) {
      expect(steps).toContain(v)
    }
  })
})
