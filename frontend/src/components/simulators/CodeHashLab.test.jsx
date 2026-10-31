/**
 * @vitest-environment jsdom
 *
 * The code- and hash-based cryptography lab shows the numbers its guided
 * experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, screen, cleanup, within } from '@testing-library/react'
import CodeHashLab from './CodeHashLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'advance', 'code_and_hash_cryptography.json',
), 'utf8'))

afterEach(cleanup)

const press = (group, name) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('CodeHashLab', () => {
  it('experiment 1: decrypt with the secret, break the toy in 6 tries, and keys grow with the code', () => {
    render(<CodeHashLab lesson={lesson} />)
    expect(fact('pkbits')).toBe('28 bits')
    expect(fact('message')).toBe('1011')
    expect(fact('cipher')).toBe('0110001')
    expect(fact('plain')).toBe('1011')
    fireEvent.click(screen.getByRole('button', { name: 'Attack without the key' }))
    expect(fact('attack-tries')).toBe('6')
    expect(fact('attack-msg')).toBe('1011')
    press('Code', '[15,11]')
    expect(fact('pkbits')).toBe('165 bits')
    press('Code', '[63,57]')
    expect(fact('pkbits')).toBe('3,591 bits')
    for (const v of ['28 bits', '0110001', '1011', '6 candidate words', '165 bits', '3,591 bits']) expect(steps(0)).toContain(v)
  })

  it('experiment 2: one signature, a rejected message, a second signature and a forgery', () => {
    render(<CodeHashLab lesson={lesson} />)
    press('Bench', 'Lamport')
    expect(fact('digest1')).toBe('01011111')
    expect(fact('verify-own')).toBe('yes')
    expect(fact('verify-other')).toBe('no')
    expect(fact('both')).toBe('0 of 8')
    expect(fact('fraction')).toBe('1/256')
    fireEvent.click(screen.getByRole('button', { name: 'Also sign Pay Bob 20 with the same key' }))
    expect(fact('both')).toBe('4 of 8')
    expect(fact('fraction')).toBe('1/16')
    fireEvent.click(screen.getByRole('button', { name: 'Try to forge' }))
    expect(fact('forged')).toBe('Pay Mallory 41')
    expect(fact('forge-tries')).toBe('41')
    expect(fact('forge-verifies')).toBe('yes')
    for (const v of ['01011111', '0 of 8', '1/256', '4 of 8', '1/16', 'Pay Mallory 41', '41 messages']) expect(steps(1)).toContain(v)
  })

  it('experiment 3: the path climbs, the wrong leaf fails, and a taller tree signs more for a few more bytes', () => {
    render(<CodeHashLab lesson={lesson} />)
    press('Bench', 'Merkle')
    expect(fact('root')).toBe('72305523')
    expect(fact('path')).toBe('984a2755 14ad473a 25976b81')
    expect(fact('verify')).toBe('yes')
    fireEvent.click(screen.getByRole('button', { name: 'Present the wrong leaf' }))
    expect(fact('verify')).toBe('no')
    fireEvent.click(screen.getByRole('button', { name: 'Present the wrong leaf' }))
    expect(fact('verify')).toBe('yes')
    expect(fact('capacity')).toBe('8')
    expect(fact('sigbytes')).toBe('2,244 bytes')
    press('Tree height', 'h = 10')
    expect(fact('path-len')).toBe('10')
    expect(fact('capacity')).toBe('1,024')
    expect(fact('sigbytes')).toBe('2,468 bytes')
    for (const v of ['72305523', '984a2755 14ad473a 25976b81', '2,244 bytes', '10 hashes', '1,024 signatures', '2,468 bytes']) expect(steps(2)).toContain(v)
  })
})
