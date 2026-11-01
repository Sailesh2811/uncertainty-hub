/**
 * @vitest-environment jsdom
 *
 * The QKD protocols lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import QkdProtocolsLab from './QkdProtocolsLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'advance', 'more_qkd_protocols.json',
), 'utf8'))

afterEach(cleanup)

// Groups are found by aria-label rather than getByRole: guided experiment
// text may be typeset by KaTeX, and jsdom's <math> elements break the
// accessible-name walk getByRole does.
const group = (label) => document.querySelector(`[role="group"][aria-label="${label}"]`)
const press = (label, name) => fireEvent.click(within(group(label)).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('QkdProtocolsLab', () => {
  it('experiment 1: B92 over 20 and 30 km, with and without the USD attack', () => {
    render(<QkdProtocolsLab lesson={lesson} />)
    press('Angle', '45°')
    press('Distance', '20 km')
    press('Eve', 'Off')
    expect([fact('expected'), fact('received'), fact('conclusive'), fact('qber')]).toEqual(['3,802', '3,842', '1,042', '5.2%'])
    press('Eve', 'USD attack')
    expect([fact('received'), fact('conclusive'), fact('qber'), fact('eve-knows'), fact('verdict')])
      .toEqual(['2,915', '802', '6.2%', '802', 'caught by the count'])
    press('Distance', '30 km')
    expect([fact('expected'), fact('verdict'), fact('received')]).toEqual(['2,344', 'invisible', '2,915'])
    expect(fact('threshold')).toBe('25.4 km')
    press('Angle', '22.5°')
    expect(fact('threshold')).toBe('53.3 km')
    for (const s of ['Bob expects 3,802, Received 3,842, Conclusive 1,042 and QBER 5.2%',
      'Received 2,915, Conclusive 802, QBER 6.2%, Bits Eve knows 802 and the verdict caught by the count',
      'Bob expects 2,344 and the verdict invisible', 'delivers 2,915', 'beyond 25.4 km', 'read 53.3 km']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: COW visibility falls while the data QBER stays near 1%', () => {
    render(<QkdProtocolsLab lesson={lesson} />)
    press('Bench', 'COW')
    expect([fact('cow-clicks'), fact('cow-qber'), fact('visibility')]).toEqual(['23,232', '0.93%', '0.970'])
    press('Eve reads', '25%')
    expect(fact('visibility')).toBe('0.767')
    press('Eve reads', '50%')
    expect(fact('visibility')).toBe('0.562')
    press('Eve reads', 'All')
    expect([fact('cow-qber'), fact('visibility'), fact('cow-clicks')]).toEqual(['0.96%', '0.024', '9,384'])
    for (const s of ['Data clicks 23,232, Data QBER 0.93% and Visibility 0.970', 'Visibility 0.767', 'Visibility 0.562',
      'Data QBER 0.96%, Visibility 0.024 and Data clicks 9,384']) expect(steps(1)).toContain(s)
  }, 20000)

  it('experiment 3: DPS intercept and resend, then the four rates', () => {
    render(<QkdProtocolsLab lesson={lesson} />)
    press('Bench', 'DPS')
    expect([fact('dps-clicks'), fact('dps-qber')]).toEqual(['3,965', '0.98%'])
    press('Eve attacks', '50%')
    expect(fact('dps-qber')).toBe('13.75%')
    press('Eve attacks', 'All')
    expect(fact('dps-qber')).toBe('24.47%')
    press('Bench', 'Rates')
    press('Distance', '50 km')
    expect(['bb84', 'dps', 'cow', 'b92'].map((k) => fact(`rate-${k}`))).toEqual(['2.23 × 10⁻⁴', '7.38 × 10⁻⁵', '3.06 × 10⁻⁴', 'no key'])
    expect(['bb84', 'dps', 'cow', 'b92'].map((k) => fact(`reach-${k}`))).toEqual(['142 km', '95 km', '160 km', '25 km'])
    for (const s of ['Clicks, all kept 3,965 and QBER 0.98%', 'QBER 13.75%', 'QBER 24.47%',
      'Decoy BB84 2.23 × 10⁻⁴, DPS 7.38 × 10⁻⁵, COW 3.06 × 10⁻⁴ and B92 no key',
      'Decoy BB84 142 km, DPS 95 km, COW 160 km, B92 25 km']) expect(steps(2)).toContain(s)
  }, 30000)
})
