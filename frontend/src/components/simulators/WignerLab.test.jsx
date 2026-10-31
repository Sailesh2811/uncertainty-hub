/**
 * @vitest-environment jsdom
 *
 * The Wigner lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import WignerLab from './WignerLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'phase_space_and_tomography.json',
), 'utf8'))

const read = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling.textContent
const pick = (group, name) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(name))
const setEta = (v) => fireEvent.change(document.querySelector('input[aria-label="Transmission eta"]'), { target: { value: String(v) } })
const runTomo = () => fireEvent.click(screen.getByRole('button', { name: 'Run tomography' }))

describe('WignerLab', () => {
  afterEach(cleanup)

  it('experiment 1: negative Wigner values and positive Gaussians', () => {
    render(<WignerLab lesson={lesson} />)
    pick('State', 'Vacuum')
    expect(read('W(0, 0)')).toBe('0.318')
    expect(read('Lowest W')).toBe('0.000')
    pick('State', 'Fock |1⟩')
    expect(read('W(0, 0)')).toBe('−0.318')
    expect(read('Lowest W')).toBe('−0.318')
    pick('State', 'Fock |2⟩')
    expect(read('W(0, 0)')).toBe('0.318')
    expect(read('Mean photons')).toBe('2.000')
    pick('State', 'Squeezed r = 0.5')
    expect(read('Var(x)')).toBe('0.184')
    expect(read('Var(p)')).toBe('1.359')
    expect(read('Lowest W')).toBe('0.000')
  })

  it('experiment 2: a cat state and loss', () => {
    render(<WignerLab lesson={lesson} />)
    pick('State', 'Even cat α = 2')
    expect(read('W(0, 0)')).toBe('0.318')
    expect(read('Purity')).toBe('1.000')
    setEta(0.9)
    expect(read('W(0, 0)')).toBe('0.143')
    expect(read('Purity')).toBe('0.601')
    setEta(0.5)
    expect(read('W(0, 0)')).toBe('0.012')
  })

  it('experiment 3: shots and phases in tomography', () => {
    render(<WignerLab lesson={lesson} />)
    fireEvent.click(within(document.querySelector('[aria-label="Mode"]')).getByText('Tomography'))
    pick('State', 'Fock |1⟩')
    pick('Phases', '6')
    pick('Shots per phase', '100')
    runTomo()
    expect(read('Fidelity')).toBe('0.968')
    pick('Shots per phase', '1,000')
    expect(screen.getByText(/Settings changed since this rebuild/)).toBeTruthy()
    runTomo()
    expect(read('Fidelity')).toBe('0.988')
    expect(read('Rebuilt W(0, 0)')).toBe('−0.311')
    pick('Shots per phase', '10,000')
    runTomo()
    expect(read('Fidelity')).toBe('0.996')
    pick('State', 'Even cat α = 2')
    pick('Phases', '1')
    pick('Shots per phase', '1,000')
    runTomo()
    expect(read('Fidelity')).toBe('0.191')
    pick('Phases', '3')
    runTomo()
    expect(read('Fidelity')).toBe('0.619')
    pick('Phases', '6')
    runTomo()
    expect(read('Fidelity')).toBe('0.974')
  }, 60000)

  it('the guided steps quote these same numbers', () => {
    const text = JSON.stringify(lesson.guided_experiments)
    for (const n of ['0.318', '−0.318', '2.000', '0.184', '1.359', '0.143', '0.601', '0.012', '0.968', '0.988', '−0.311', '0.996', '0.191', '0.619', '0.974']) {
      expect(text).toContain(n)
    }
  })
})
