/**
 * @vitest-environment jsdom
 *
 * The quantum memory lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import QuantumMemoryLab from './QuantumMemoryLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'advance', 'quantum_memories.json',
), 'utf8'))

afterEach(cleanup)

const group = (label) => document.querySelector(`[role="group"][aria-label="${label}"]`)
const press = (label, name) => fireEvent.click(within(group(label)).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('QuantumMemoryLab', () => {
  it('experiment 1: delay against window', () => {
    render(<QuantumMemoryLab lesson={lesson} />)
    press('Control Ωc / 2π', '10 MHz')
    press('γ21 / 2π', '0')
    expect([fact('window'), fact('delay')]).toEqual(['3.07 MHz', '0.193 µs'])
    press('Control Ωc / 2π', '5 MHz')
    expect([fact('window'), fact('delay'), fact('speed')]).toEqual(['0.767 MHz', '0.772 µs', '12.9 km/s'])
    press('Control Ωc / 2π', '2 MHz')
    expect([fact('window'), fact('delay'), fact('peak')]).toEqual(['0.123 MHz', '4.83 µs', '1.00'])
    press('γ21 / 2π', '10 kHz')
    expect(fact('peak')).toBe('0.56')
    press('Control Ωc / 2π', '5 MHz')
    expect(fact('peak')).toBe('0.91')
    for (const s of ['window width 3.07 MHz and the group delay 0.193 µs', 'window width 0.767 MHz, the group delay 0.772 µs and the group velocity 12.9 km/s',
      'window width 0.123 MHz and the group delay 4.83 µs', 'peak transmission is 1.00', 'peak transmission 0.56 at 2 MHz', 'read 0.91']) {
      expect(steps(0)).toContain(s)
    }
  })

  it('experiment 2: forward and backward recall', () => {
    render(<QuantumMemoryLab lesson={lesson} />)
    press('Bench', 'Frequency comb')
    press('Finesse', 'F = 4')
    press('Optical depth', 'd = 8')
    expect([fact('forward'), fact('backward')]).toEqual(['0.350', '0.483'])
    press('Optical depth', 'd = 20')
    expect([fact('forward'), fact('backward')]).toEqual(['0.109', '0.637'])
    press('Finesse', 'F = 10')
    expect([fact('forward'), fact('backward')]).toEqual(['0.505', '0.697'])
    press('Tooth spacing', '1 MHz')
    expect(fact('echo')).toBe('1.00 µs')
    press('Tooth spacing', '200 kHz')
    expect(fact('echo')).toBe('5.00 µs')
    for (const s of ['forward recall 0.350 and backward recall 0.483', 'forward recall 0.109 and backward recall 0.637',
      'forward recall 0.505 and backward recall 0.697', 'echo time 1.00 µs', 'read 5.00 µs']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: what a repeater asks of a memory', () => {
    render(<QuantumMemoryLab lesson={lesson} />)
    press('Bench', 'Repeater link')
    press('Link length', '100 km')
    press('Modes', '1')
    press('Memory lifetime', '100 ms')
    expect([fact('round'), fact('p'), fact('wait'), fact('kept')]).toEqual(['500 µs', '0.0500', '14.9 ms', '0.86'])
    press('Memory lifetime', '10 ms')
    expect(fact('kept')).toBe('0.23')
    press('Modes', '10')
    expect([fact('wait'), fact('kept')]).toEqual(['1.71 ms', '0.84'])
    press('Modes', '100')
    expect([fact('wait'), fact('kept')]).toEqual(['506 µs', '0.95'])
    press('Link length', '200 km')
    press('Modes', '1')
    press('Memory lifetime', '100 ms')
    expect([fact('wait'), fact('kept')]).toEqual(['300 ms', '0.05'])
    for (const s of ['one round 500 µs, success per mode 0.0500, both links herald 14.9 ms and kept 0.86', 'Read kept 0.23',
      'both links herald 1.71 ms and kept 0.84', 'both links herald 506 µs and kept 0.95', 'both links herald 300 ms and kept 0.05']) {
      expect(steps(2)).toContain(s)
    }
  })
})
