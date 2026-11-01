/**
 * @vitest-environment jsdom
 *
 * The deployment lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, screen, cleanup, within } from '@testing-library/react'
import PqcDeploymentLab from './PqcDeploymentLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'advance', 'nist_standards_and_attacks.json',
), 'utf8'))

afterEach(cleanup)

const press = (group, name) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const sys = (id) => document.querySelector(`tr[data-system="${id}"]`).textContent
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('PqcDeploymentLab', () => {
  it('experiment 1: the ML-DSA-44 chain pushes the flight past ten segments', () => {
    render(<PqcDeploymentLab lesson={lesson} />)
    expect(fact('server')).toBe('480 bytes')
    press('Key exchange', 'X25519MLKEM768')
    expect(fact('server')).toBe('1,568 bytes')
    expect(fact('client')).toBe('1,216 bytes')
    press('Signatures', 'ML-DSA-44')
    expect(fact('server')).toBe('15,844 bytes')
    expect(fact('verdict')).toBe('One extra round trip')
    press('Timestamps', 'None')
    expect(fact('server')).toBe('11,004 bytes')
    expect(fact('verdict')).toBe('Fits in ten segments')
    press('Timestamps', 'Two timestamps')
    press('Signatures', 'FN-DSA-512')
    expect(fact('server')).toBe('6,244 bytes')
    for (const v of ['480', '1,568', '1,216', '15,844', '11,004', '6,244']) expect(steps(0)).toContain(v)
  })

  it('experiment 2: 100 samples recover the secret, constant time stops the attack', () => {
    render(<PqcDeploymentLab lesson={lesson} />)
    press('Bench', 'Timing attack')
    expect(fact('recovered')).toBe('3f9a1c')
    expect(fact('right')).toBe('6 of 6')
    expect(fact('queries')).toBe('8,013')
    expect(fact('rate')).toBe('70%')
    expect(fact('brute')).toBe('8,388,608')
    press('Samples per guess', '300')
    expect(fact('rate')).toBe('100%')
    expect(fact('queries')).toBe('24,013')
    press('Samples per guess', '30')
    expect(fact('rate')).toBe('2%')
    press('Samples per guess', '300')
    press('Comparison', 'Constant time')
    expect(fact('rate')).toBe('0%')
    for (const v of ['3f9a1c', '8,013', '70%', '8,388,608', '24,013', '2%', '0%']) expect(steps(1)).toContain(v)
  }, 30000)

  it('experiment 3: three systems late at z = 15, five at 10, two at 20, none at 30', () => {
    render(<PqcDeploymentLab lesson={lesson} />)
    press('Bench', 'Migration')
    const slider = screen.getByRole('slider', { name: 'Years to a quantum computer z' })
    expect(fact('late')).toBe('3 of 7')
    expect(fact('first')).toBe('Hospital records archive')
    expect(sys('records')).toContain('−15')
    expect(sys('rootca')).toContain('−11')
    expect(sys('meters')).toContain('−4')
    expect(sys('vpn')).toMatch(/On time$/)
    fireEvent.change(slider, { target: { value: '10' } })
    expect(fact('late')).toBe('5 of 7')
    fireEvent.change(slider, { target: { value: '20' } })
    expect(fact('late')).toBe('2 of 7')
    fireEvent.change(slider, { target: { value: '30' } })
    expect(fact('late')).toBe('0 of 7')
    expect(sys('records')).toMatch(/On time$/)
    for (const v of ['3 of 7', '−15', '−11', '−4', '5 of 7', '2 of 7', '0 of 7']) expect(steps(2)).toContain(v)
  })
})
