/**
 * @vitest-environment jsdom
 *
 * The query lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the ones the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import QueryLab from './QueryLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'query_complexity.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const group = (label) => within(document.querySelector(`[aria-label="${label}"]`))
const click = (text) => fireEvent.click(screen.getByText(text))
const outcomes = () => [...document.querySelectorAll('[aria-label="Outcomes"] li')].map((li) => li.textContent.slice(0, li.textContent.indexOf(' ')))

describe('QueryLab', () => {
  afterEach(cleanup)

  it('experiment 1: three bits, s = 110, seed 1: 110, 000, 110, 111 and solved in 4', () => {
    render(<QueryLab lesson={lesson} />)
    group('Number of bits').getByText('3').click()
    click('Seed 1')
    const left = []
    for (let i = 0; i < 4; i++) {
      click('Run one shot')
      left.push(read('Candidates left'))
    }
    expect(outcomes()).toEqual(['110', '000', '110', '111'])
    expect(left).toEqual(['3', '3', '3', '1'])
    expect(read('Solved s')).toBe('110')
    expect(read('Queries used')).toBe('4')
    expect(read('Expected quantum queries')).toBe('3.333')
  })

  it('experiment 2: five bits, seed 1: 00000 second, solved in 6; classical 10 with 01000, 11110', () => {
    render(<QueryLab lesson={lesson} />)
    fireEvent.click(group('Number of bits').getByText('5'))
    click('Seed 1')
    expect(group('Hidden string s').getAllByRole('button').slice(0, 5).map((b) => b.textContent).join('')).toBe('10110')
    click('Run one shot')
    click('Run one shot')
    expect(outcomes()[1]).toBe('00000')
    expect(read('Candidates left')).toBe('15')
    click('Run until solved')
    expect(read('Solved s')).toBe('10110')
    expect(read('Queries used')).toBe('6')
    click('Run classical search')
    expect(read('Classical search queries')).toBe('10')
    expect(read('Classical pair found')).toBe('01000, 11110')
    expect(read('Expected quantum queries')).toBe('5.543')
    expect(read('Expected classical queries')).toBe('7.145')
  })

  it('experiment 3: Bernstein-Vazirani, five bits: one query reads 10110, classical takes 5', () => {
    render(<QueryLab lesson={lesson} />)
    fireEvent.click(group('Problem').getByText('Bernstein-Vazirani'))
    fireEvent.click(group('Number of bits').getByText('5'))
    click('Run the quantum query')
    expect(read('Measured')).toBe('10110 (probability 1.000)')
    expect(read('Quantum queries')).toBe('1')
    expect(read('Classical queries')).toBe('5')
    expect(read('Classical answers')).toBe('f(10000) = 1, f(01000) = 0, f(00100) = 1, f(00010) = 1, f(00001) = 0')
  })

  it('Simon refuses s = 0, and every seed finds the s that was set', () => {
    render(<QueryLab lesson={lesson} />)
    fireEvent.click(group('Number of bits').getByText('2'))
    const bitsGroup = group('Hidden string s')
    fireEvent.click(bitsGroup.getByLabelText('Bit 1 of s'))
    fireEvent.click(bitsGroup.getByLabelText('Bit 2 of s'))
    expect(bitsGroup.getByLabelText('Bit 2 of s').textContent).toBe('1')
    for (let k = 0; k < 5; k++) {
      click('Next seed')
      click('Run until solved')
      expect(read('Solved s')).toBe('01')
    }
  })
})
