/**
 * @vitest-environment jsdom
 *
 * The quantum channels lab offers the two settings the chapter teaches. Each
 * must mount, and the numbers the guided experiments ask the reader to read
 * must say what the experiments claim.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import ChannelLab from './ChannelLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'quantum_channels.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
// Queried by attribute and text rather than by role and name: computing an
// accessible name next to the Bloch sphere SVG trips a jsdom getComputedStyle bug.
const inGroup = (group, label) => within(document.querySelector(`[aria-label="${group}"]`)).getByText(label)
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)

describe('ChannelLab', () => {
  afterEach(cleanup)

  it('opens on the chapter\'s worked example: a phase flip at 0.1 on |+⟩', () => {
    render(<ChannelLab lesson={lesson} />)
    expect(read('Bloch vector out')).toBe('(0.800, 0.000, 0.000)')
    expect(read('Purity: start')).toBe('1.000')
  })

  it('experiment 1: depolarizing leaves I/2 at 0.500, damping lifts it to 0.625 and then 1.000', () => {
    render(<ChannelLab lesson={lesson} />)
    fireEvent.click(inGroup('Start state', 'I/2'))
    fireEvent.click(inGroup('Channel 1', 'Depolarizing'))
    fireEvent.change(slider('Strength 1'), { target: { value: '1' } })
    expect(read('Purity: after 1')).toBe('0.500')
    fireEvent.click(inGroup('Channel 1', 'Amplitude damping'))
    fireEvent.change(slider('Strength 1'), { target: { value: '0.5' } })
    expect(read('Purity: after 1')).toBe('0.625')
    fireEvent.change(slider('Strength 1'), { target: { value: '1' } })
    expect(read('Purity: after 1')).toBe('1.000')
    expect(read('Bloch vector out')).toBe('(0.000, 0.000, 1.000)')
  })

  it('experiment 2: depolarizing at 0.20 twice equals once at 0.36, not 0.40', () => {
    render(<ChannelLab lesson={lesson} />)
    fireEvent.click(inGroup('Channel 1', 'Depolarizing'))
    fireEvent.change(slider('Strength 1'), { target: { value: '0.2' } })
    fireEvent.click(inGroup('Channel 2', 'Depolarizing'))
    fireEvent.change(slider('Strength 2'), { target: { value: '0.2' } })
    expect(read('Bloch vector out')).toBe('(0.640, 0.000, 0.000)')
    fireEvent.click(inGroup('Channel 2', 'None'))
    fireEvent.change(slider('Strength 1'), { target: { value: '0.36' } })
    expect(read('Bloch vector out')).toBe('(0.640, 0.000, 0.000)')
    fireEvent.change(slider('Strength 1'), { target: { value: '0.4' } })
    expect(read('Bloch vector out')).toBe('(0.600, 0.000, 0.000)')
  })

  it('experiment 3: channels keep half of Φ+ a state, the transpose does not', () => {
    render(<ChannelLab lesson={lesson} />)
    fireEvent.click(screen.getByText('Half of a pair: test a map'))
    expect(read('Eigenvalue 4')).toBe('−0.500')
    expect(read('Verdict')).toBe('Not a state')
    fireEvent.click(inGroup('Map on qubit A', 'Do nothing'))
    expect(read('Eigenvalue 1')).toBe('1.000')
    expect(read('Eigenvalue 4')).toBe('0.000')
    fireEvent.click(inGroup('Map on qubit A', 'Depolarizing'))
    fireEvent.change(slider('Strength p'), { target: { value: '1' } })
    expect(read('Eigenvalue 1')).toBe('0.250')
    expect(read('Eigenvalue 4')).toBe('0.250')
    expect(read('Verdict')).toBe('A state')
  })
})
