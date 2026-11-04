/**
 * @vitest-environment jsdom
 *
 * The repeater lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import RepeaterLab from './RepeaterLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'quantum_repeaters.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const pick = (group, text) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(text))

describe('RepeaterLab', () => {
  afterEach(cleanup)

  it('experiment 1: swapping alone stays usable to 0.681, then falls through 1/2', () => {
    render(<RepeaterLab lesson={lesson} />)
    set('Purification rounds per level', 0)
    set('Swap levels', 1)
    expect(read('Final fidelity')).toBe('0.903')
    set('Swap levels', 3)
    expect(read('Final fidelity')).toBe('0.681')
    // A pair at 0.681 teleports at (2F + 1)/3 = 0.787, past the classical 2/3:
    // the pair's own bar is 1/2, not 2/3.
    expect(read('Teleports at, (2F + 1)/3')).toBe('0.787')
    expect(read('Verdict')).toBe('Above 1/2: usable')
    set('Swap levels', 4)
    expect(read('Final fidelity')).toBe('0.497')
    expect(read('Verdict')).toBe('Below 1/2: lost')
    expect(read('Teleports at, (2F + 1)/3')).toBe('0.665')
    set('Swap levels', 5)
    expect(read('Final fidelity')).toBe('0.332')
    expect(read('Raw pairs per delivered pair')).toBe('32.0')
  })

  it('experiment 2: DEJMPS beats BBPSSW for fewer pairs', () => {
    render(<RepeaterLab lesson={lesson} />)
    expect(read('Final fidelity')).toBe('0.845')
    expect(read('Raw pairs per delivered pair')).toBe('112.3')
    pick('Protocol', 'DEJMPS')
    expect(read('Final fidelity')).toBe('0.989')
    expect(read('Raw pairs per delivered pair')).toBe('105.4')
    set('Swap levels', 5)
    expect(read('Final fidelity')).toBe('0.999')
    expect(read('Raw pairs per delivered pair')).toBe('1801.3')
    pick('Protocol', 'BBPSSW')
    expect(read('Final fidelity')).toBe('0.616')
    expect(read('Teleports at, (2F + 1)/3')).toBe('0.744')
    expect(read('Verdict')).toBe('Above 1/2: usable')
    expect(read('Raw pairs per delivered pair')).toBe('4242.5')
  })

  it('experiment 3: a short memory ruins 100 km segments', () => {
    render(<RepeaterLab lesson={lesson} />)
    set('Segment length in km', 100)
    pick('Memory time', '10000 ms')
    expect(read('Final fidelity')).toBe('0.833')
    expect(read('Two links ready, mean')).toBe('149.75 ms')
    pick('Memory time', '1000 ms')
    expect(read('Final fidelity')).toBe('0.710')
    pick('Memory time', '100 ms')
    expect(read('Stored pair keeps')).toBe('0.501')
    expect(read('Final fidelity')).toBe('0.269')
    expect(read('Verdict')).toBe('Below 1/2: lost')
  })

  it('every step that quotes a number quotes one the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const n of ['0.903', '0.681', '0.787', '0.744', '0.497', '0.332', '32.0', '0.845', '112.3', '0.989', '105.4', '0.999', '1801.3', '0.616', '4242.5', '0.833', '149.75 ms', '0.710', '0.501', '0.269']) {
      expect(steps).toContain(n)
    }
  })
})
