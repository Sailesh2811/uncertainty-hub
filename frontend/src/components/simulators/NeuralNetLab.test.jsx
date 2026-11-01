/**
 * @vitest-environment jsdom
 *
 * The neural network lab must mount, and the numbers the guided experiments
 * ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import NeuralNetLab from './NeuralNetLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'neural_networks.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const pick = (group, name) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(name))
const trainNow = () => fireEvent.click(screen.getByRole('button', { name: /Train for 300 epochs/ }))

describe('NeuralNetLab', () => {
  afterEach(cleanup)

  it('experiment 1: XOR stalls at ln 2 without a hidden layer and is solved with one', () => {
    render(<NeuralNetLab lesson={lesson} />)
    trainNow()
    expect(read('Loss before')).toBe('0.7534')
    expect(read('Loss after')).toBe('0.6931')
    expect(read('Parameters')).toBe('3')
    pick('Hidden', '1 layer of 4')
    expect(screen.getByText(/settings changed since this run/)).toBeTruthy()
    trainNow()
    expect(read('Loss after')).toBe('0.0215')
    expect(read('Accuracy')).toBe('100%')
    expect(read('Parameters')).toBe('17')
  })

  it('experiment 2: the spirals need two layers', () => {
    render(<NeuralNetLab lesson={lesson} />)
    pick('Data', 'Spirals')
    pick('Hidden', '1 layer of 8')
    pick('Optimiser', 'Adam, η = 0.05')
    trainNow()
    expect(read('Loss after')).toBe('0.5300')
    expect(read('Accuracy')).toBe('69%')
    pick('Hidden', '2 layers of 8')
    trainNow()
    expect(read('Loss after')).toBe('0.0608')
    expect(read('Accuracy')).toBe('97%')
    expect(read('Parameters')).toBe('105')
    pick('Activation', 'ReLU')
    trainNow()
    expect(read('Loss after')).toBe('0.0560')
    expect(read('Accuracy')).toBe('100%')
  }, 20_000)

  it('experiment 3: Q-learning reaches the optimal start value by 50 episodes', () => {
    render(<NeuralNetLab lesson={lesson} />)
    pick('Bench', 'Q-learning')
    expect(read('Value of the start')).toBe('0.000')
    expect(read('Greedy path')).toBe('no path yet')
    fireEvent.change(document.querySelector('input[aria-label="Episodes"]'), { target: { value: '50' } })
    expect(read('Value of the start')).toBe('0.590')
    expect(read('Optimal value')).toBe('0.590')
    expect(read('Greedy path')).toBe('6 moves')
    expect(document.body.textContent).toContain('0.264')
  })

  it('the convolution bench shows the vertical edge map and takes a kernel of your own', () => {
    render(<NeuralNetLab lesson={lesson} />)
    pick('Bench', 'Convolution')
    expect(read('Largest response')).toBe('3')
    expect(read('After pooling')).toBe('3, 3 / 2, 2')
    pick('Kernel', 'Your own')
    expect(read('Largest response')).toBe('1')
    fireEvent.change(document.querySelector('input[aria-label="Kernel row 2 column 2"]'), { target: { value: '2' } })
    expect(read('Largest response')).toBe('2')
  })

  it('the guided experiments quote the values the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const v of ['0.7534', '0.6931', 'Parameters 3', '0.0215', 'Accuracy 100%', 'Parameters 17', '0.5300', '69%', '0.0608', '97%',
      'Parameters 105', '0.0560', '0.000', '0.590', '6 moves', '0.264']) {
      expect(steps).toContain(v)
    }
  })
})
