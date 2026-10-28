/**
 * @vitest-environment jsdom
 *
 * The dequantization lab must mount in all three modes, and every number the
 * guided experiments tell the reader to read must be what the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import DequantizationLab from './DequantizationLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'research', 'dequantization.json',
), 'utf8'))

// A power of ten renders as 10<sup>x</sup>; read it back as 10^x.
const read = (label) => {
  const dd = screen.getByText(label).nextElementSibling.cloneNode(true)
  dd.querySelectorAll('sup').forEach((s) => s.replaceWith(`^${s.textContent}`))
  return dd.textContent
}
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const mode = (label) => fireEvent.click(within(document.querySelector('[aria-label="Lab mode"]')).getByText(label))
const choose = (group, label) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(label))

describe('DequantizationLab', () => {
  afterEach(cleanup)

  it('experiment 1: 0.124 against 0.313, bound 0.543, then 0.027 against 0.096, full rank 0.410 and 0.454', () => {
    render(<DequantizationLab lesson={lesson} />)
    expect(read('Size')).toBe('200 × 60')
    set('Rows sampled k', 10)
    expect(read('Length-squared error')).toBe('0.124')
    expect(read('Uniform error')).toBe('0.313')
    expect(read('Best rank-5 error')).toBe('0.043')
    expect(read('FKV bound')).toBe('0.543')
    set('Rows sampled k', 30)
    expect(read('Length-squared error')).toBe('0.027')
    expect(read('Uniform error')).toBe('0.096')
    choose('Matrix', 'Full rank')
    expect(read('Length-squared error')).toBe('0.410')
    expect(read('Uniform error')).toBe('0.454')
    expect(read('Best rank-5 error')).toBe('0.727')
  })

  it('experiment 2: 4.46 against 2.65 with 5 tastes; uniform 3.87 with 3; 30% gives 2.27, 70% 4.96', () => {
    render(<DequantizationLab lesson={lesson} />)
    mode('Recommend')
    expect(read('Hits per user, of 5')).toBe('4.46')
    expect(read('Own ratings only, of 5')).toBe('2.65')
    expect(read('Tastes in the sample')).toBe('5 of 5')
    choose('Sampling', 'Uniform')
    expect(read('Hits per user, of 5')).toBe('3.87')
    expect(read('Tastes in the sample')).toBe('3 of 5')
    choose('Sampling', 'Length-squared')
    choose('Observed', '30%')
    expect(read('Hits per user, of 5')).toBe('2.27')
    choose('Observed', '70%')
    expect(read('Hits per user, of 5')).toBe('4.96')
  })

  it('experiment 3: 10^12.0 against 10^25.6, crossover 10^25.9; k = 2 and ε = 0.5; the SVT rows', () => {
    render(<DequantizationLab lesson={lesson} />)
    mode('Costs')
    expect(read('Read every entry, mn')).toBe('10^12.0')
    expect(read('Tang 2019, k¹²ε⁻¹²log₂(mn)')).toBe('10^25.6')
    expect(read('Tang beats reading above')).toBe('10^25.9 entries')
    expect(read('Quantum recommendation (stand-in k·log₂(mn)²)')).toBe('10^4.2')
    expect(read('Quantum SVT, d√k/ε')).toBe('10^2.5')
    expect(read('Bakshi and Tang 2024, d¹¹k²/ε²')).toBe('10^15.0')
    expect(read('Previous classical, d²²k³/ε⁶')).toBe('10^31.0')
    set('Rank k', 2)
    expect(read('Tang 2019, k¹²ε⁻¹²log₂(mn)')).toBe('10^17.2')
    expect(read('Tang beats reading above')).toBe('10^17.4 entries')
    choose('Precision', 'ε = 0.5')
    expect(read('Tang 2019, k¹²ε⁻¹²log₂(mn)')).toBe('10^8.8')
  })

  it('the guided experiments quote the numbers the lab shows', () => {
    const text = JSON.stringify(lesson.guided_experiments)
    for (const n of ['0.124', '0.313', '0.543', '0.027', '0.096', '0.410', '0.454', '0.727', '4.46', '2.65', '3.87', '2.27', '4.96', '10^{25.6}', '10^{25.9}', '10^{17.2}', '10^{17.4}', '10^{8.8}', '10^{2.5}', '10^{15.0}', '10^{31.0}']) {
      expect(text).toContain(n)
    }
  })
})
