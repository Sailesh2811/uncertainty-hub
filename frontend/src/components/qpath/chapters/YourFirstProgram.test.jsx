/**
 * @vitest-environment jsdom
 *
 * Chapter 23 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash). The Compiler link is held to lib/codeShare.js's
 * contract (a fragment, or an error with the program shown to paste), with
 * the encoder and the router's navigate mocked so no CompressionStream is
 * needed under jsdom.
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './YourFirstProgram'
import { OpenCompiler, RunHere, TapLines, TurnInstead } from './YourFirstProgramWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { BELL_PROGRAM, PROGRAM_LINES, SHOTS } from '../../../lib/qpathProgram'

const share = vi.hoisted(() => ({ result: { fragment: 'code=abc&sdk=qiskit' }, navigate: vi.fn() }))

vi.mock('../../../lib/codeShare', () => ({
  encodeProgram: vi.fn(async () => share.result),
}))

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => share.navigate,
}))

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button, [role="button"]')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const lineLabel = (part) => {
  const line = PROGRAM_LINES.find((l) => l.part === part)
  return `Line ${line.number}, ${line.text}`
}

describe('Q-Path chapter 23', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('your-first-program')
    expect(chapter).not.toBeNull()
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
    expect(BELL_PROGRAM).not.toMatch(/[–—]/)
  })

  it('the program is the Bell pair with 1,024 seeded shots, and its lines map to the drawing', () => {
    expect(BELL_PROGRAM).toContain('QuantumCircuit(2, 2)')
    expect(BELL_PROGRAM).toContain('qc.h(0)\nqc.cx(0, 1)\nqc.measure([0, 1], [0, 1])')
    expect(BELL_PROGRAM).toContain('AerSimulator(seed_simulator=7).run(qc, shots=1024)')
    expect(SHOTS).toBe(1024)
    expect(PROGRAM_LINES.map((l) => l.text).join('\n')).toBe(BELL_PROGRAM.trimEnd())
    expect(PROGRAM_LINES.filter((l) => l.part).map((l) => l.part)).toEqual(['h', 'cx', 'measure', 'run'])
  })

  it('step 1: each tapped line lights its part of the drawing, and all four complete it', () => {
    const complete = vi.fn()
    const { container } = render(<TapLines complete={complete} />)
    const selected = () => container.querySelector('.qpc-circuit-part.is-selected')
    expect(selected()).toBeNull()
    press(container, lineLabel('h'))
    expect(selected().getAttribute('aria-label')).toBe('H gate on q0')
    expect(container.querySelector('.qpc-readout').textContent).toContain('The H box')
    press(container, lineLabel('cx'))
    expect(selected().getAttribute('aria-label')).toContain('CNOT')
    press(container, lineLabel('measure'))
    expect(selected().getAttribute('aria-label')).toContain('Measurement')
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('.qpc-levels')).toBeNull()
    press(container, lineLabel('run'))
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-levels').getAttribute('aria-label')).toContain('00 512')
    expect(container.querySelector('.qpc-levels').getAttribute('aria-label')).toContain('11 512')
    press(container, lineLabel('h'))
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 4: the run completes it and prints only 00 and 11, near half each', () => {
    const complete = vi.fn()
    const { container } = render(<RunHere complete={complete} />)
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Run 1,024 shots here')
    expect(complete).toHaveBeenCalledTimes(1)
    const said = container.querySelector('.qpc-counts').getAttribute('aria-label')
    expect(said).toContain('out of 1024')
    expect(said).toContain('0 of 01, 0 of 10')
    const printed = container.querySelector('[aria-label="The printed output"]').textContent.split('\n')
    expect(printed.length).toBe(2)
    const [a, b] = printed.map((line) => Number(line.split(' ')[1]))
    expect(a + b).toBe(1024)
    expect(a).toBeGreaterThan(440)
    expect(a).toBeLessThan(584)
  })

  it('step 5: the button navigates to the Compiler with the encoded program, and the checklist completes it', async () => {
    const complete = vi.fn()
    share.result = { fragment: 'code=abc&sdk=qiskit' }
    const { container } = render(
      <MemoryRouter>
        <OpenCompiler complete={complete} />
      </MemoryRouter>,
    )
    press(container, 'Open in the Compiler')
    await waitFor(() => expect(share.navigate).toHaveBeenCalledWith('/compiler#code=abc&sdk=qiskit'))
    const step = STEPS.find((s) => s.id === 'compiler')
    const { container: copy } = render(<MemoryRouter>{step.body}</MemoryRouter>)
    expect(copy.textContent).toContain('signed in')
    expect(copy.textContent).toContain('10 runs a day')
    const boxes = container.querySelectorAll('input[type="checkbox"]')
    expect(boxes.length).toBe(3)
    fireEvent.click(boxes[0])
    fireEvent.click(boxes[1])
    expect(complete).not.toHaveBeenCalled()
    fireEvent.click(boxes[2])
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 5: with no link possible, the program is shown to paste and a plain Compiler link offered', async () => {
    share.result = { error: 'This browser cannot build share links.' }
    share.navigate.mockClear()
    const { container } = render(
      <MemoryRouter>
        <OpenCompiler complete={vi.fn()} />
      </MemoryRouter>,
    )
    press(container, 'Open in the Compiler')
    await waitFor(() => expect(container.textContent).toContain('No link this time.'))
    expect(share.navigate).not.toHaveBeenCalled()
    expect(container.querySelector('a[href="/compiler"]')).not.toBeNull()
    expect(container.querySelector('[aria-label="The program to paste"]').textContent).toBe(BELL_PROGRAM.trimEnd())
  })

  it('step 6: the counts follow the turn and three quarters on 11 completes it once', () => {
    const complete = vi.fn()
    const { container } = render(<TurnInstead complete={complete} />)
    const levels = () => container.querySelector('.qpc-levels').getAttribute('aria-label')
    expect(levels()).toContain('00 512')
    expect(levels()).toContain('11 512')
    const [slider] = sliders(container)
    set(slider, 30)
    expect(complete).not.toHaveBeenCalled()
    expect(levels()).toContain('00 768')
    expect(levels()).toContain('11 256')
    expect(levels()).toContain('01 0')
    set(slider, 60)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(levels()).toContain('11 768')
    expect(container.textContent).toContain('qc.ry(2.094, 0)')
    expect(container.textContent).toContain('Found.')
    set(slider, 61)
    expect(complete).toHaveBeenCalledTimes(1)
  })
})
