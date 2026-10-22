/**
 * @vitest-environment jsdom
 *
 * The fault tolerance and networking labs mount, react to their controls,
 * and keep dashes out of what they print.
 */
import { afterEach, describe, it, expect } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import FaultTolerantSimulator from './FaultTolerantSimulator.jsx'
import QuantumNetworkSimulator from './QuantumNetworkSimulator.jsx'

afterEach(cleanup)

describe('FaultTolerantSimulator', () => {
  it('says bigger patches help below threshold and hurt above it', () => {
    const { container } = render(<FaultTolerantSimulator />)
    expect(container.textContent).toContain('Below the surface code threshold')
    const slider = screen.getByLabelText(/Physical error rate per operation/)
    fireEvent.change(slider, { target: { value: String(Number(slider.max)) } })
    expect(container.textContent).toContain('rises with distance')
    expect(container.textContent).not.toMatch(/[–—]/)
  })
})

describe('QuantumNetworkSimulator', () => {
  it('lowers end to end fidelity as repeaters are added, once memory is not the limit', () => {
    const { container } = render(<QuantumNetworkSimulator />)
    const read = () => Number(
      [...container.querySelectorAll('.vqa-lab-status-tile')]
        .find((t) => t.textContent.startsWith('End to end fidelity'))
        .querySelector('strong').textContent,
    )
    // With the longest memory the wait barely matters and only the swaps act.
    const mem = screen.getByLabelText(/Memory coherence time/)
    fireEvent.change(mem, { target: { value: mem.max } })
    const rep = screen.getByLabelText(/Repeater nodes/)
    fireEvent.change(rep, { target: { value: '1' } })
    const one = read()
    fireEvent.change(rep, { target: { value: '7' } })
    expect(read()).toBeLessThan(one)
    expect(container.textContent).toContain('toy model')
    expect(container.textContent).not.toMatch(/[–—]/)
  })
})
