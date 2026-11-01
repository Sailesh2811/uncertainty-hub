/**
 * @vitest-environment jsdom
 *
 * The isogeny and multivariate lab shows the numbers its guided experiments
 * quote, and every quoted number appears in a step.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, screen, cleanup, within } from '@testing-library/react'
import IsogenyMultivariateLab from './IsogenyMultivariateLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'advance', 'isogeny_and_multivariate.json',
), 'utf8'))

afterEach(cleanup)

const press = (group, name) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const slide = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } })
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('IsogenyMultivariateLab', () => {
  it('experiment 1: the toy ECDH agrees, and counting finds the secret', () => {
    render(<IsogenyMultivariateLab lesson={lesson} />)
    expect(fact('pubA')).toBe('(8, 76)')
    expect(fact('pubB')).toBe('(88, 64)')
    expect(fact('sharedA')).toBe('(61, 63)')
    expect(fact('sharedB')).toBe('(61, 63)')
    expect(fact('tries')).toBe('17 tries')
    slide("Alice's secret a", 90)
    expect(fact('pubA')).toBe('(74, 45)')
    expect(fact('sharedA')).toBe('(50, 64)')
    expect(fact('tries')).toBe('90 tries')
    for (const s of ['(8, 76)', '(88, 64)', '(61, 63)', '17 tries', '(74, 45)', '(50, 64)', '90 tries']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: toy SIDH keys match, and only the true secret reproduces the images', () => {
    render(<IsogenyMultivariateLab lesson={lesson} />)
    press('Bench', 'SIDH')
    expect(fact('alicePath')).toBe('4 → 19 → 234 → 189 → 150')
    expect(fact('bobPath')).toBe('4 → 102 → 143 → 234')
    expect(fact('aliceKey')).toBe('304 + 67i')
    expect(fact('bobKey')).toBe('304 + 67i')
    expect(fact('sameJ')).toBe('7, 15')
    expect(fact('sameImg')).toBe('7')
    slide("Alice's secret a", 15)
    expect(fact('alicePath')).toBe('4 → 19 → 234 → 189 → 150')
    expect(fact('aliceKey')).toBe('304 + 364i')
    expect(fact('bobKey')).toBe('304 + 364i')
    expect(fact('sameImg')).toBe('15')
    for (const s of ['4 → 19 → 234 → 189 → 150', '4 → 102 → 143 → 234', '304 + 67i', '7, 15', '304 + 364i']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: oil and vinegar signs, verifies, and the balanced key leaks its oil space', () => {
    render(<IsogenyMultivariateLab lesson={lesson} />)
    press('Bench', 'Oil and vinegar')
    expect(fact('vinegar')).toBe('(19, 0, 16, 30)')
    expect(fact('system')).toBe('[3, 14] [14, 11] = (16, 24)')
    expect(fact('oil')).toBe('(20, 19)')
    expect(fact('sig')).toBe('(2, 25, 30, 1, 28, 7)')
    expect(fact('verify')).toBe('yes')
    expect(fact('forge')).toBe('455')
    expect(fact('span')).toBe('4')
    expect(fact('invariant')).toBe('no')
    press('Key shape', 'Balanced, v = 2')
    expect(fact('sig')).toBe('(15, 4, 30, 3)')
    expect(fact('verify')).toBe('yes')
    expect(fact('span')).toBe('2')
    expect(fact('invariant')).toBe('yes')
    for (const s of ['(19, 0, 16, 30)', '[3, 14] [14, 11] = (16, 24)', '(20, 19)', '(2, 25, 30, 1, 28, 7)', '455', '(15, 4, 30, 3)']) expect(steps(2)).toContain(s)
  })

  it('says on every bench that it is a toy and not secure', () => {
    render(<IsogenyMultivariateLab lesson={lesson} />)
    for (const b of ['Curve', 'SIDH', 'Oil and vinegar']) {
      press('Bench', b)
      expect(document.body.textContent).toContain('not secure')
    }
  })
})
