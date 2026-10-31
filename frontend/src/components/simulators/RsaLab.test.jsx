/**
 * @vitest-environment jsdom
 *
 * The RSA lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import RsaLab from './RsaLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'rsa_and_the_quantum_threat.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const pick = (group, name) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(name))
const choose = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } })
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('RsaLab', () => {
  afterEach(cleanup)

  it('experiment 1: build and use the textbook key', () => {
    render(<RsaLab lesson={lesson} />)
    pick('Bench', 'Keys')
    choose('Prime p', 61)
    choose('Prime q', 53)
    choose('Exponent e', 17)
    choose('Message m', 65)
    expect(read('Modulus N')).toBe('3,233')
    expect(read('φ(N)')).toBe('3,120')
    expect(read('Private exponent d')).toBe('2,753')
    expect(read('Ciphertext c')).toBe('2,790')
    expect(read('Decrypted')).toBe('65')
    expect(read('Signature s')).toBe('588')
    expect(read('Signature verifies')).toBe('Yes')
    choose('Exponent e', 3)
    expect(read('No key')).toMatch(/shares a factor with φ\(N\)/)
    for (const v of ['3,233', '3,120', '2,753', '2,790', '65', '588', 'Yes', 'No key']) expect(steps(0)).toContain(v)
  })

  it('experiment 2: factor 3233 three ways', () => {
    render(<RsaLab lesson={lesson} />)
    pick('Bench', 'Attack')
    pick('Modulus N', '3233 = 61 × 53')
    expect(read('Trial divisions')).toBe('27')
    expect(read('Pollard rho steps')).toBe('6')
    expect(read('Factor found')).toBe('53')
    pick('Base a', 'a = 2')
    expect(read('Order r')).toBe('780')
    expect(read('a to the r/2 mod N')).toBe('3232')
    expect(read('Factors from the gcds')).toBe('none')
    pick('Base a', 'a = 3')
    expect(read('Order r')).toBe('260')
    expect(read('a to the r/2 mod N')).toBe('794')
    expect(read('Factors from the gcds')).toBe('53 × 61')
    expect(read('Bases that work')).toBe('1950 of 3119')
    pick('Modulus N', '1,000,036,000,099')
    expect(read('Trial divisions')).toBe('500,002')
    expect(read('Pollard rho steps')).toBe('478')
    expect(document.querySelector('[aria-label="Base a"]')).toBeNull()
    for (const v of ['27 trial divisions', '6 Pollard rho', '53', '780', '3232', '260', '794', '53 × 61', '1950 of 3119', '500,002', '478']) expect(steps(1)).toContain(v)
  }, 30000)

  it('experiment 3: attack textbook RSA', () => {
    render(<RsaLab lesson={lesson} />)
    pick('Bench', 'Flaws')
    pick('Secret message', 'Yes (1)')
    expect(read('Ciphertext seen')).toBe('1')
    expect(read("Attacker's matching guess")).toBe('1')
    pick('Secret message', 'Bid 42')
    expect(read('Ciphertext seen')).toBe('2,557')
    expect(read("Attacker's matching guess")).toBe('42')
    fireEvent.change(screen.getByLabelText('Multiplier k'), { target: { value: '2' } })
    expect(read('Original ciphertext of 65')).toBe('2,790')
    expect(read('Tampered ciphertext')).toBe('3,017')
    expect(read('Receiver decrypts')).toBe('130')
    fireEvent.change(screen.getByLabelText('Multiplier k'), { target: { value: '10' } })
    expect(read('Tampered ciphertext')).toBe('2,655')
    expect(read('Receiver decrypts')).toBe('650')
    for (const v of ['1', '2,557', '42', '2,790', '3,017', '130', '2,655', '650']) expect(steps(2)).toContain(v)
  })

  it('every experiment names a bench the lab has', () => {
    const all = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const b of ['Keys', 'Attack', 'Flaws']) expect(all).toContain(b)
  })
})
