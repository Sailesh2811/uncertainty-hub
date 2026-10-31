/**
 * @vitest-environment jsdom
 *
 * The postulates lab must mount, and the numbers the guided experiments ask
 * the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import PostulatesLab from './PostulatesLab.jsx'
import { A_OBS, KETS, outcomes, pickOutcome, seededRng } from '../../lib/qm/postulates.js'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'postulates_and_dirac.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))
const outcome = (label) => {
  const tr = document.querySelector(`tr[data-outcome="${label}"]`)
  const [p, post] = [...tr.querySelectorAll('td')].map((td) => td.textContent)
  return { p, post }
}

describe('PostulatesLab', () => {
  afterEach(cleanup)

  it('experiment 1: A on |0⟩, collapse, and a repeated eigenvalue', () => {
    render(<PostulatesLab lesson={lesson} />)
    fireEvent.click(group('Observable').getByText('A'))
    expect(outcome('2').p).toBe('0.800')
    expect(outcome('−3').p).toBe('0.200')
    expect(read('⟨A⟩')).toBe('1.000')
    expect(read('ΔA')).toBe('2.000')

    fireEvent.click(screen.getByText('Measure'))
    const first = read('Last result')
    expect(['2', '−3']).toContain(first)
    expect(outcome(first).p).toBe('1.000')
    fireEvent.click(screen.getByText('Measure'))
    expect(read('Last result')).toBe(first)
    expect(outcome(first).p).toBe('1.000')

    fireEvent.click(screen.getByText('Reset'))
    fireEvent.click(group('System').getByText('Three levels'))
    fireEvent.click(group('State').getByText('(|0⟩ + |1⟩ + √2|2⟩)/2'))
    fireEvent.click(group('Observable').getByText('D'))
    expect(outcome('+1')).toEqual({ p: '0.500', post: '(0.707, 0.707, 0.000)' })
    expect(outcome('−1')).toEqual({ p: '0.500', post: '(0.000, 0.000, 1.000)' })
  })

  it('a measured outcome follows the Born probabilities over many seeds', () => {
    // The lab draws its outcome as pickOutcome(outs, seededRng(seed)()) and
    // moves the seed on by one each press; the same rule over 400 seeds.
    const outs = outcomes(A_OBS, KETS.zero)
    let twos = 0
    for (let seed = 1; seed <= 400; seed += 1) if (pickOutcome(outs, seededRng(seed)()) === 0) twos += 1
    expect(twos / 400).toBeGreaterThan(0.75)
    expect(twos / 400).toBeLessThan(0.85)
  })

  it('experiment 2: Robertson for X and Y, and commuting observables', () => {
    render(<PostulatesLab lesson={lesson} />)
    fireEvent.click(group('Observable').getByText('X'))
    fireEvent.click(group('Second observable').getByText('Y'))
    expect(read('ΔA')).toBe('1.000')
    expect(read('ΔB')).toBe('1.000')
    expect(read('ΔA ΔB')).toBe('1.000')
    expect(read('Bound ½|⟨[A, B]⟩|')).toBe('1.000')
    set('Polar angle theta', 60)
    set('Azimuth phi', 45)
    expect(read('ΔA ΔB')).toBe('0.625')
    expect(read('Bound ½|⟨[A, B]⟩|')).toBe('0.500')
    set('Polar angle theta', 90)
    set('Azimuth phi', 0)
    expect(read('ΔA')).toBe('0.000')
    expect(read('ΔA ΔB')).toBe('0.000')
    expect(read('Bound ½|⟨[A, B]⟩|')).toBe('0.000')
    fireEvent.click(group('Second observable').getByText('Z'))
    expect(read('Commute?')).toBe('no')
    fireEvent.click(group('Observable').getByText('Z'))
    expect(read('Commute?')).toBe('yes')
    expect(read('Bound ½|⟨[A, B]⟩|')).toBe('0.000')
  })

  it('experiment 3: precession under Z and a π pulse under X', () => {
    render(<PostulatesLab lesson={lesson} />)
    set('Polar angle theta', 90)
    set('Azimuth phi', 0)
    fireEvent.click(group('Observable').getByText('X'))
    fireEvent.click(group('Hamiltonian').getByText('Z'))
    expect(read('p(+1) at t')).toBe('1.000')
    set('Time t in microseconds', 0.25)
    expect(read('p(+1) at t')).toBe('0.500')
    set('Time t in microseconds', 0.5)
    expect(read('p(+1) at t')).toBe('0.000')
    fireEvent.click(group('Observable').getByText('Z'))
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      set('Time t in microseconds', t)
      expect(read('p(+1) at t')).toBe('0.500')
      expect(read('p(−1) at t')).toBe('0.500')
    }
    set('Polar angle theta', 0)
    fireEvent.click(group('Hamiltonian').getByText('X'))
    set('Time t in microseconds', 0.5)
    expect(read('p(−1) at t')).toBe('1.000')
  })
})
