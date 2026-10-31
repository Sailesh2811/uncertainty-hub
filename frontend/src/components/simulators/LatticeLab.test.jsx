/**
 * @vitest-environment jsdom
 *
 * The lattice lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, screen, cleanup, within } from '@testing-library/react'
import LatticeLab from './LatticeLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'advance', 'lattice_cryptography.json',
), 'utf8'))

afterEach(cleanup)

const press = (group, name) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('LatticeLab', () => {
  it('says it is a toy', () => {
    render(<LatticeLab lesson={lesson} />)
    expect(document.body.textContent).toContain('none of it is secure')
  })

  it('experiment 1: the bad basis sends Babai astray and Gauss repairs it', () => {
    render(<LatticeLab lesson={lesson} />)
    expect(fact('babai')).toBe('(8, 11), distance 0.64')
    expect(fact('closest')).toBe('(8, 11), distance 0.64')
    expect(fact('verdict')).toBe('Babai found it')
    expect(fact('sine')).toBe('0.935')
    press('Basis', 'Bad basis')
    expect(fact('babai')).toBe('(15, 17), distance 9.22')
    expect(fact('closest')).toBe('(8, 11), distance 0.64')
    expect(fact('verdict')).toBe('Babai missed')
    expect(fact('sine')).toBe('0.037')
    press('Basis', 'Bad, after Gauss')
    expect(fact('basis')).toBe('(−1, −5), (6, 1)')
    expect(fact('steps')).toContain('3 steps, subtracting 1, then 3, then −1 times')
    expect(fact('babai')).toBe('(8, 11), distance 0.64')
    for (const s of ['(8, 11), distance 0.64', '(15, 17), distance 9.22', '0.935', '0.037', '(−1, −5), (6, 1)']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: the noise budget and the seed-1 exchange', () => {
    render(<LatticeLab lesson={lesson} />)
    press('Bench', 'Module LWE')
    expect(fact('spread')).toBe('5.74')
    expect(fact('budget')).toBe('832.25')
    expect(fact('maxnoise')).toBe('24')
    expect(fact('wrong')).toBe('0 of 1,600')
    press('Modulus', 'q = 97')
    expect(fact('budget')).toBe('24.25')
    expect(fact('maxnoise')).toBe('24')
    expect(fact('wrong')).toBe('0 of 1,600')
    press('Noise', 'η = 3')
    expect(fact('spread')).toBe('8.57')
    expect(fact('wrong')).toBe('6 of 1,600')
    expect(fact('estimate')).toBe('7.5')
    press('Module rank', 'k = 3')
    expect(fact('spread')).toBe('10.46')
    expect(fact('wrong')).toBe('30 of 1,600')
    press('Modulus', 'q = 257')
    expect(fact('budget')).toBe('64.25')
    expect(fact('wrong')).toBe('0 of 1,600')
    press('Modulus', 'q = 3329')
    press('Module rank', 'k = 2')
    press('Noise', 'η = 2')
    expect(fact('message')).toBe('00110001')
    expect(fact('decrypted')).toBe('00110001')
    expect(fact('keys')).toBe('79eb7b1c, 79eb7b1c')
    for (const s of ['5.74', '832.25', '24.25', '8.57', '6 of 1,600', '7.5', '10.46', '30 of 1,600', '64.25', '00110001', '79eb7b1c']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: the signer leaks without rejection and not with it', () => {
    render(<LatticeLab lesson={lesson} />)
    press('Bench', 'Signatures')
    expect(fact('averages')).toBe('0.98, −0.89, 0.01, 1.02')
    expect(fact('guess')).toBe('(1, −1, 0, 1)')
    expect(fact('matches')).toBe('4 of 4')
    press('Signatures seen', '1,000')
    expect(fact('matches')).toBe('4 of 4')
    press('Signatures seen', '20,000')
    press('Signer', 'Rejection')
    expect(fact('averages')).toBe('0.01, 0.13, −0.08, −0.01')
    expect(fact('matches')).toBe('1 of 4')
    expect(fact('attempts')).toBe('1.217')
    expect(fact('predicted')).toBe('1.221')
    expect(fact('verify')).toBe('Valid')
    press('Verify against', 'hellp')
    expect(fact('verify')).toBe('Invalid')
    for (const s of ['0.98, −0.89, 0.01, 1.02', '(1, −1, 0, 1)', '4 of 4', '0.01, 0.13, −0.08, −0.01', '1 of 4', '1.217', '1.221']) expect(steps(2)).toContain(s)
  })
})
