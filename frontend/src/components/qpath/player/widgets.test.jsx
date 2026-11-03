/**
 * @vitest-environment jsdom
 *
 * The shared figures units 3 to 6 and the tracks are built from, mounted
 * and driven the way a chapter would: a gate lab reaches a goal, a diagram
 * names its parts, a checklist completes, the bars take a mark and a mean,
 * the grid lights the right checks, the ladder reveals, and none of them
 * prints an em or en dash.
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { buildSurfaceCode, syndromeOf } from '../../../lib/quantum/surfaceCode'
import { uniformN, signFlip, zerosN } from '../../../lib/qpathMany'
import { FRONT } from '../../../lib/qpathBloch'
import { shrink } from '../../../lib/qpathNoise'
import BarsN from './BarsN'
import Checklist from './Checklist'
import CircuitDiagram from './CircuitDiagram'
import { partsOf } from '../../../lib/qpathGates'
import GateLabN from './GateLabN'
import Globe from './Globe'
import Heatmap from './Heatmap'
import Ladder from './Ladder'
import LevelBars from './LevelBars'
import Lights from './Lights'
import Plot from './Plot'
import QubitGrid from './QubitGrid'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button, [role="button"]')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])

describe('the shared Q-Path figures', () => {
  it('GateLabN builds the agreeing pair and the three-way agreement, with a limit', () => {
    const complete = vi.fn()
    const goal = (p) => Math.abs(p[0] - 0.5) < 0.02 && Math.abs(p[3] - 0.5) < 0.02
    const { container } = render(<GateLabN complete={complete} goal={goal} goalText="00 and 11 half each" n={2} />)
    press(container, 'H on the first qubit')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'CNOT from the first qubit to the second')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Done.')
    expect(container.textContent).not.toMatch(/[–—]/)
    cleanup()
    const three = vi.fn()
    const c3 = render(<GateLabN complete={three} goal={(p) => Math.abs(p[0] - 0.5) < 0.02 && Math.abs(p[7] - 0.5) < 0.02} n={3} maxGates={3} />).container
    press(c3, 'H on the first qubit')
    press(c3, 'CNOT from the first qubit to the second')
    press(c3, 'CNOT from the second qubit to the third')
    expect(three).toHaveBeenCalledTimes(1)
    expect(buttons(c3, 'H on the first qubit')[0].disabled).toBe(true)
    press(c3, 'Clear')
    expect(buttons(c3, 'H on the first qubit')[0].disabled).toBe(false)
  })

  it('GateLabN runs extras as chips and reports the state', () => {
    const onChange = vi.fn()
    const extras = [{ kind: 'oracle', label: 'Ask the box', apply: (s) => signFlip(s, ['101']) }]
    const { container } = render(<GateLabN n={3} start={uniformN(3)} extras={extras} onChange={onChange} single={[]} cnot={false} />)
    press(container, 'Ask the box')
    expect(onChange).toHaveBeenCalledTimes(1)
    const [gates, state] = onChange.mock.calls[0]
    expect(gates[0].label).toBe('Ask the box')
    expect(state[5]).toBeLessThan(0)
    expect(container.querySelector('.qpc-chip').textContent).toBe('Ask the box')
  })

  it('BarsN outlines the marked bar and draws the mean line', () => {
    const { container } = render(<BarsN state={signFlip(uniformN(3), ['101'])} marked={['101']} mean measured="000" />)
    expect(container.querySelectorAll('.qpc-bars-bar.is-marked').length).toBe(1)
    expect(container.querySelectorAll('.qpc-bars-bar.is-measured').length).toBe(1)
    expect(container.querySelector('.qpc-bars-mean')).not.toBeNull()
    expect(container.querySelector('.qpc-bars').getAttribute('aria-label')).toContain('average')
    const wide = render(<BarsN state={zerosN(4)} />).container
    expect(wide.querySelector('.qpc-bars.is-wide')).not.toBeNull()
  })

  it('CircuitDiagram names every part and lets each be selected', () => {
    const gates = [{ kind: 'H', on: 0 }, { kind: 'CNOT', control: 0, target: 1 }]
    expect(partsOf(2, gates, true).map((p) => p.kind)).toEqual(['wire', 'wire', 'gate', 'cnot', 'meter', 'meter'])
    const onSelect = vi.fn()
    const { container } = render(<CircuitDiagram n={2} gates={gates} measure onSelect={onSelect} />)
    press(container, 'CNOT, control q0, target q1')
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ kind: 'cnot', index: 1 }))
    press(container, 'H gate on q0')
    press(container, 'Measurement of q1')
    press(container, 'Wire q0')
    expect(onSelect).toHaveBeenCalledTimes(4)
    const plain = render(<CircuitDiagram n={2} gates={gates} />).container
    expect(plain.querySelector('[role="img"]').getAttribute('aria-label')).toContain('CNOT')
  })

  it('Checklist completes when every box is ticked', () => {
    const complete = vi.fn()
    const { container } = render(<Checklist items={['One', 'Two']} complete={complete} />)
    const boxes = container.querySelectorAll('input[type="checkbox"]')
    fireEvent.click(boxes[0])
    expect(complete).not.toHaveBeenCalled()
    fireEvent.click(boxes[1])
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('Plot, LevelBars, Lights and Heatmap render their values into the description', () => {
    const xs = [0, 1, 2, 3]
    const { container } = render(<Plot xs={xs} ys={[1, 0.5, 0.25, 0.125]} here={2} visited={new Set([0, 2])} xLabel="rounds" yLabel="chance" />)
    expect(container.querySelector('.qpc-plot').getAttribute('aria-label')).toContain('0.25 at 2')
    expect(container.querySelectorAll('.traced').length).toBe(2)
    const log = render(<Plot xs={xs} series={[{ ys: [1e-3, 1e-4, 1e-5, 1e-6] }, { ys: [1e-2, 1e-2, 1e-2, 1e-2], dashed: true }]} logY />).container
    expect(log.querySelectorAll('.curve').length).toBe(2)
    const onSelect = vi.fn()
    const levels = render(<LevelBars items={[{ key: '00', value: 4 }, { key: '01', value: 0, state: 'best' }]} onSelect={onSelect} />).container
    press(levels, '01: 0')
    expect(onSelect).toHaveBeenCalledWith('01')
    const lights = render(<Lights lights={[1, 0]} labels={['1 and 2', '2 and 3']} />).container
    expect(lights.querySelectorAll('.qpc-light.is-on').length).toBe(1)
    expect(lights.querySelector('.qpc-lights').getAttribute('aria-label')).toContain('1 and 2 on')
    const heat = render(<Heatmap grid={[[0, 1], [2, 3]]} point={{ col: 1, row: 1 }} xLabel="gamma" yLabel="beta" />).container
    expect(heat.querySelectorAll('rect').length).toBe(4)
    expect(heat.querySelector('.qpc-heatmap').getAttribute('aria-label')).toContain('3.00')
  })

  it('QubitGrid lights the checks a flip touches and lets a qubit be tapped', () => {
    const code = buildSurfaceCode(3)
    const errors = new Set([4])
    const onTap = vi.fn()
    const { container } = render(<QubitGrid code={code} errors={errors} lit={syndromeOf(code, errors)} onTap={onTap} />)
    expect(container.querySelectorAll('.qpc-qgrid-check.is-lit').length).toBe(2)
    expect(container.querySelectorAll('.qpc-qgrid-data.is-flipped').length).toBe(1)
    press(container, 'Qubit 1, row 0 column 1')
    expect(onTap).toHaveBeenCalledWith(1)
    expect(container.querySelector('.qpc-qgrid').getAttribute('aria-label')).toContain('checks 1, 2 lit')
  })

  it('Ladder reveals one bar at a time and reports the count', () => {
    const onReveal = vi.fn()
    const items = [{ key: 'a', label: 'Today', value: 1000 }, { key: 'b', label: 'Needed', value: 2e6, note: 'an estimate' }]
    const { container } = render(<Ladder items={items} onReveal={onReveal} />)
    expect(container.querySelectorAll('.qpc-ladder-bar').length).toBe(0)
    press(container, 'Reveal Needed')
    expect(onReveal).toHaveBeenLastCalledWith(1, 'b')
    press(container, 'Reveal Today')
    expect(onReveal).toHaveBeenLastCalledWith(2, 'a')
    expect(container.querySelectorAll('.qpc-ladder-bar').length).toBe(2)
    expect(container.textContent).toContain('an estimate')
  })

  it('Globe describes a point that has shrunk inside the sphere', () => {
    const { container } = render(<Globe point={shrink(FRONT, 2, 1e9, 2)} />)
    expect(container.querySelector('[role="img"]').getAttribute('aria-label')).toContain('37 per cent of the way out')
    const full = render(<Globe point={FRONT} />).container
    expect(full.querySelector('[role="img"]').getAttribute('aria-label')).not.toContain('of the way out')
  })
})
