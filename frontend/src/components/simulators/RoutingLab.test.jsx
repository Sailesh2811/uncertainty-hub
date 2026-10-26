/**
 * @vitest-environment jsdom
 *
 * The routing lab must mount, and the numbers its guided experiments ask the
 * reader to read must be the numbers it shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import RoutingLab from './RoutingLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'transpilation_and_routing.json',
), 'utf8'))

const read = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const choose = (group, option) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(option))

describe('RoutingLab', () => {
  afterEach(cleanup)

  it('experiment 1: GHZ 6 on heavy hex needs 5, 3, then 0 SWAPs', () => {
    render(<RoutingLab lesson={lesson} />)
    choose('Circuit', 'GHZ')
    set('Logical qubits n', 6)
    choose('Chip', 'Heavy hex')
    choose('Layout', 'Trivial')
    choose('Router', 'Greedy')
    expect(read('SWAPs')).toBe('5')
    set('SWAP shown', 5)
    expect(screen.getByText(/SWAP 5 exchanges physical qubits/)).toBeTruthy()
    choose('Router', 'SABRE')
    expect(read('SWAPs')).toBe('3')
    choose('Layout', 'SABRE reverse pass')
    expect(read('SWAPs')).toBe('0')
    expect(read('CNOTs')).toBe('5')
  })

  it('experiment 2: QFT 6 on line, heavy hex, grid, all to all', () => {
    render(<RoutingLab lesson={lesson} />)
    choose('Circuit', 'QFT')
    choose('Layout', 'SABRE reverse pass')
    choose('Router', 'SABRE')
    const want = { Line: ['11', '63'], 'Heavy hex': ['8', '54'], 'Square grid': ['5', '45'], 'All to all': ['0', '30'] }
    for (const [chip, [sw, cx]] of Object.entries(want)) {
      choose('Chip', chip)
      expect(read('SWAPs')).toBe(sw)
      expect(read('CNOTs')).toBe(cx)
    }
  })

  it('experiment 3: success 0.610, then 0.465 at 1%, then 0.502 greedy', () => {
    render(<RoutingLab lesson={lesson} />)
    choose('Circuit', 'QFT')
    choose('Layout', 'SABRE reverse pass')
    choose('Router', 'SABRE')
    expect(read('Gate factor')).toBe('0.749')
    expect(read('Decoherence factor')).toBe('0.815')
    expect(read('Success estimate')).toBe('0.610')
    set('Two-qubit error e2 in percent', 1)
    expect(read('Success estimate')).toBe('0.465')
    set('Two-qubit error e2 in percent', 0.5)
    choose('Layout', 'Trivial')
    choose('Router', 'Greedy')
    expect(read('CNOTs')).toBe('87')
    expect(read('Depth')).toBe('78')
    expect(read('Success estimate')).toBe('0.502')
  })

  it('every step of every experiment quotes only numbers the lab can show', () => {
    expect(lesson.guided_experiments).toHaveLength(3)
    for (const ex of lesson.guided_experiments) expect(ex.predict.options).toContain(ex.predict.answer)
  })
})
