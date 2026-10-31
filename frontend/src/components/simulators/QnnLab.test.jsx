/**
 * @vitest-environment jsdom
 *
 * The QNN lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import QnnLab from './QnnLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'quantum_neural_networks.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const pick = (group, name) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(name))
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('QnnLab', () => {
  afterEach(cleanup)

  it('experiment 1: uploads set the frequencies', () => {
    render(<QnnLab lesson={lesson} />)
    pick('Bench', 'Fit')
    pick('Target', '0.8 cos 2x')
    pick('Uploads L', '1')
    pick('Training steps', '150')
    expect(read('Angles')).toBe('6')
    expect(read('Circuit runs per step')).toBe('192')
    expect(read('Loss after')).toBe('0.320')
    expect(read('Frequency 2')).toBe('0.000')
    pick('Uploads L', '2')
    expect(read('Angles')).toBe('9')
    expect(read('Circuit runs per step')).toBe('288')
    expect(read('Loss after')).toBe('0.000')
    expect(read('Frequency 2')).toBe('0.800')
    pick('Training steps', '25')
    expect(read('Loss after')).toBe('0.003')
    pick('Training steps', '150')
    pick('Target', '0.8 cos 3x')
    expect(read('Loss after')).toBe('0.320')
    pick('Uploads L', '3')
    expect(read('Loss after')).toBe('0.000')
    for (const v of ['6 angles', '192', '0.320', '0.000', '9 angles', '288', '0.800', '0.003']) expect(steps(0)).toContain(v)
  }, 30000)

  it('experiment 2: a QNN beside a classical network', () => {
    render(<QnnLab lesson={lesson} />)
    pick('Bench', 'Classifier')
    pick('QNN layers L', '3')
    pick('Hidden units H', '4')
    expect(read('QNN angles')).toBe('18')
    expect(read('QNN train accuracy')).toBe('1.000')
    expect(read('QNN test accuracy')).toBe('0.890')
    expect(read('QNN circuit runs per step')).toBe('1440')
    expect(read('Classical weights')).toBe('17')
    expect(read('Classical train accuracy')).toBe('0.875')
    expect(read('Classical test accuracy')).toBe('0.910')
    expect(read('Standard error of a test score')).toBe('0.020')
    pick('QNN layers L', '1')
    pick('Hidden units H', '2')
    expect(read('QNN test accuracy')).toBe('0.755')
    expect(read('Classical test accuracy')).toBe('0.790')
    for (const v of ['18 QNN angles', '1.000', '0.890', '1440', '17 classical weights', '0.875', '0.910', '0.020', '0.755', '0.790']) expect(steps(1)).toContain(v)
  }, 60000)

  it('experiment 3: when the gradient fades', () => {
    render(<QnnLab lesson={lesson} />)
    pick('Bench', 'Trainability')
    pick('Depth', 'Deep (3n layers)')
    pick('Cost', 'Global')
    pick('Qubits n', '2')
    expect(read('Gradient variance')).toBe('0.2771')
    pick('Qubits n', '6')
    expect(read('Gradient variance')).toBe('0.0158')
    expect(read('Ratio to 2 qubits')).toBe('0.057')
    pick('Cost', 'Local')
    expect(read('Gradient variance')).toBe('0.0691')
    pick('Depth', 'Shallow (2 layers)')
    expect(read('Gradient variance')).toBe('0.3804')
    pick('Qubits n', '2')
    expect(read('Gradient variance')).toBe('0.3448')
    for (const v of ['0.2771', '0.0158', '0.057', '0.0691', '0.3448', '0.3804']) expect(steps(2)).toContain(v)
  }, 30000)

  it('every experiment names a bench the lab has', () => {
    const all = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const b of ['Fit', 'Classifier', 'Trainability']) expect(all).toContain(b)
  })
})
