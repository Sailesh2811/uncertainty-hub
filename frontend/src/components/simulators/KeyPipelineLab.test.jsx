/**
 * @vitest-environment jsdom
 *
 * The key pipeline lab must mount, and the numbers the guided experiments
 * ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import KeyPipelineLab from './KeyPipelineLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'qkd_in_practice.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)
const set = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('KeyPipelineLab', () => {
  afterEach(cleanup)

  it('experiment 1: 10,000 bits at 3% reveal 2,239 parities against a limit of 1,944', () => {
    render(<KeyPipelineLab lesson={lesson} />)
    expect(slider('Error rate Q in percent').value).toBe('3')
    const pass1 = document.querySelector('tr[data-pass="1"]').textContent
    expect(pass1).toContain('24')
    expect(document.querySelector('tr[data-pass="1"] td:last-child').textContent).toBe('136')
    expect(read('Parities revealed')).toBe('2,239')
    expect(read('Shannon limit n h(Q)')).toBe('1,944')
    expect(read('Efficiency f')).toBe('1.152')
    expect(read('Errors left at the end')).toBe('0')
    for (const s of ['2,239', '1,944', '1.152', '136', '24']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: the final length is 4,232 at 3%, 331 at 7.5% and 0 at 8%', () => {
    render(<KeyPipelineLab lesson={lesson} />)
    expect(read('Final key length')).toBe('4,232')
    expect(screen.getByText(/First 32 bits of the Toeplitz hash: [01]{32}$/)).toBeTruthy()
    set('Error rate Q in percent', 7.5)
    expect(read('Final key length')).toBe('331')
    set('Error rate Q in percent', 8)
    expect(read('Final key length')).toBe('0')
    expect(screen.getByText(/No key: the subtractions use up the whole block/)).toBeTruthy()
    for (const s of ['4,232', '331']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: at 50 km decoys give 2.23 × 10⁻⁴ at μ = 0.479, no decoys give no key', () => {
    render(<KeyPipelineLab lesson={lesson} />)
    fireEvent.click(within(document.querySelector('[aria-label="Lab mode"]')).getByText('The link'))
    expect(slider('Distance in km').value).toBe('50')
    fireEvent.click(screen.getByText('Use the best μ'))
    expect(read('Best μ here')).toBe('0.479')
    expect(read('Rate at the best μ')).toBe('2.23 × 10⁻⁴')
    expect(read('Rate per pulse')).toBe('2.23 × 10⁻⁴')
    expect(read('Range')).toBe('142.2 km')
    fireEvent.click(within(document.querySelector('[aria-label="Decoy states"]')).getByText('Off'))
    expect(read('Rate at the best μ')).toBe('no key')
    expect(read('Range')).toBe('40.2 km')
    for (const s of ['0.479', '2.23 × 10⁻⁴', 'no key', '40.2 km', '142.2 km']) expect(steps(2)).toContain(s)
  })

  it('without decoys a short link works only at small μ', () => {
    render(<KeyPipelineLab lesson={lesson} />)
    fireEvent.click(within(document.querySelector('[aria-label="Lab mode"]')).getByText('The link'))
    fireEvent.click(within(document.querySelector('[aria-label="Decoy states"]')).getByText('Off'))
    set('Distance in km', 0)
    expect(read('Rate per pulse')).toBe('no key')
    fireEvent.click(screen.getByText('Use the best μ'))
    expect(read('Best μ here')).toBe('0.026')
    expect(read('Rate per pulse')).toBe('1.53 × 10⁻⁴')
  })
})
