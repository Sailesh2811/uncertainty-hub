/**
 * @vitest-environment jsdom
 *
 * The learning basics lab must mount, and the numbers the guided experiments
 * ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import LearningBasicsLab from './LearningBasicsLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'classical_ml_basics.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const pick = (group, name) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(name))

describe('LearningBasicsLab', () => {
  afterEach(cleanup)

  it('experiment 1: overfitting and ridge', () => {
    render(<LearningBasicsLab lesson={lesson} />)
    set('Polynomial degree', 1)
    expect([read('Training error'), read('Validation error')]).toEqual(['0.390', '0.291'])
    set('Polynomial degree', 3)
    expect([read('Training error'), read('Validation error')]).toEqual(['0.061', '0.060'])
    set('Polynomial degree', 9)
    expect([read('Training error'), read('Validation error')]).toEqual(['0.000', '2.238'])
    pick('Ridge λ', '0.01')
    expect([read('Training error'), read('Validation error')]).toEqual(['0.047', '0.053'])
  })

  it('experiment 2: a kernel separates the circles', () => {
    render(<LearningBasicsLab lesson={lesson} />)
    pick('Bench', 'Classification')
    pick('Dataset', 'Circles')
    expect(read('Test accuracy')).toBe('50.0%')
    pick('Model', 'Linear SVM')
    expect([read('Test accuracy'), read('Support vectors')]).toEqual(['51.2%', '76'])
    pick('Model', 'RBF SVM')
    expect([read('Test accuracy'), read('Support vectors')]).toEqual(['100.0%', '25'])
  })

  it('experiment 3: k-means on blobs and moons', () => {
    render(<LearningBasicsLab lesson={lesson} />)
    pick('Bench', 'Classification')
    pick('Model', 'k-means')
    expect([read('Cluster purity (training)'), read('Test accuracy'), read('Support vectors')]).toEqual(['93.8%', '98.8%', '·'])
    pick('Dataset', 'Moons')
    expect([read('Cluster purity (training)'), read('Test accuracy')]).toEqual(['85.0%', '73.8%'])
    pick('Model', 'RBF SVM')
    expect(read('Test accuracy')).toBe('100.0%')
  })

  it('the guided experiments quote the values the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const v of ['0.390', '0.291', '0.061', '0.060', '0.000', '2.238', '0.047', '0.053', '50.0%', '51.2%', '76', '100.0%', '25',
      '93.8%', '98.8%', '85.0%', '73.8%']) {
      expect(steps).toContain(v)
    }
  })
})
