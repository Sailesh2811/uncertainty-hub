/**
 * @vitest-environment jsdom
 *
 * Error-correction chapter 3 of Q-Path, played through its figures the way a
 * reader would, holding `complete` to each step's own rule and the copy to
 * the plain-voice rule (no em or en dash), and pinning the grid, syndromes
 * and decoder choices the chapter prints.
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './ASurfaceOfQubits'
import { DecoderDemo, FlipAndLook, FoolIt, MatchGame } from './ASurfaceOfQubitsWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { buildGraph, buildSurfaceCode, codeDistance, decode, isLogicalFailure, syndromeOf } from '../../../lib/quantum/surfaceCode'
import { mulberry32 } from '../../../lib/quantum/qpeChemistry'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const tap = (c, q) => fireEvent.click([...c.querySelectorAll('[role="button"]')].find((g) => g.getAttribute('aria-label').startsWith(`Qubit ${q},`)))
const grid = (c) => c.querySelector('.qpc-qgrid').getAttribute('aria-label')
const litOf = (c, n) => {
  const m = grid(c).match(/checks ([\d, ]+) lit/)
  const on = m ? m[1].split(', ').map(Number) : []
  return Array.from({ length: n }, (_, i) => (on.includes(i + 1) ? 1 : 0))
}

const code = buildSurfaceCode(3)
const graph = buildGraph(code)
const syn = (qs) => syndromeOf(code, new Set(qs)).join('')
const fix = (qs) => [...decode(code, graph, syndromeOf(code, new Set(qs))).correction]

describe('Q-Path error correction, chapter 3', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('a-surface-of-qubits')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('pins the 3 by 3 grid, its syndromes and the decoder choices', () => {
    expect(code.nData).toBe(9)
    expect(code.stabs.map((s) => [s.pos, s.qubits])).toEqual([
      [[0.5, 0.5], [0, 1, 3, 4]],
      [[1.5, 1.5], [4, 5, 7, 8]],
      [[-0.5, 1.5], [1, 2]],
      [[2.5, 0.5], [6, 7]],
    ])
    expect(syn([4])).toBe('1100')
    expect(syn([0])).toBe('1000')
    expect(syn([1])).toBe('1010')
    expect(syn([1, 2])).toBe('1000')
    expect(fix([1, 2])).toEqual([0])
    expect(isLogicalFailure(code, new Set([1, 2]), new Set([0]))).toBe(true)
    expect(syn([3, 4])).toBe('0100')
    expect(fix([3, 4])).toEqual([5])
    expect(isLogicalFailure(code, new Set([3, 4]), new Set([5]))).toBe(true)
    expect(codeDistance(3)).toBe(3)
    expect(codeDistance(5)).toBe(5)
  })

  it('step 1: flipping the centre lights two checks and completes it', () => {
    const complete = vi.fn()
    const { container } = render(<FlipAndLook complete={complete} goal={STEPS[0].render({ complete }).props.goal} goalText="x" />)
    tap(container, 0)
    expect(complete).not.toHaveBeenCalled()
    tap(container, 0)
    tap(container, 4)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(grid(container)).toContain('checks 1, 2 lit')
  })

  it('step 2: a single flip on a side lights one check', () => {
    const complete = vi.fn()
    const goal = STEPS[1].render({ complete }).props.goal
    const { container } = render(<FlipAndLook complete={complete} goal={goal} goalText="x" />)
    tap(container, 1)
    expect(complete).not.toHaveBeenCalled() // the top middle is watched twice
    tap(container, 1)
    tap(container, 0)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(grid(container)).toContain('checks 1 lit')
  })

  it('step 4: three rounds won by the shortest explanation complete it', () => {
    const complete = vi.fn()
    const { container } = render(<MatchGame complete={complete} random={mulberry32(4)} />)
    for (let r = 0; r < 3; r++) {
      expect(complete).not.toHaveBeenCalled()
      const lit = litOf(container, 4)
      expect(lit.some(Boolean)).toBe(true)
      for (const q of decode(code, graph, lit).correction) tap(container, q)
      expect(container.textContent).toContain('Fixed.')
      if (r < 2) press(container, 'Next round')
    }
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 4: lights out with a chain across the grid is not a win', () => {
    const complete = vi.fn()
    const { container } = render(<MatchGame complete={complete} random={mulberry32(4)} />)
    const lit = litOf(container, 4)
    const right = [...decode(code, graph, lit).correction]
    // the top row, then the right fix: the same lights go out, with a chain across the grid
    for (const q of [0, 1, 2, ...right]) tap(container, q)
    expect(container.textContent).toContain('Lights out, but wrong.')
    expect(complete).not.toHaveBeenCalled()
  })

  it('steps 5 and 8: three decoded rounds with flips complete it', () => {
    for (const [d, p] of [[3, 0.12], [5, 0.08]]) {
      const complete = vi.fn()
      const { container } = render(<DecoderDemo complete={complete} d={d} p={p} random={mulberry32(2)} />)
      let decoded = 0
      for (let i = 0; i < 40 && decoded < 3; i++) {
        const hasFlips = /flipped\./.test(container.querySelector('.qpc-caption').textContent)
        press(container, 'Decode')
        if (hasFlips) decoded++
        if (decoded < 3) expect(complete).not.toHaveBeenCalled()
        press(container, 'New round')
      }
      expect(decoded).toBe(3)
      expect(complete).toHaveBeenCalledTimes(1)
      const said = container.querySelector('.qpc-counts').getAttribute('aria-label')
      expect(said).toMatch(/out of 3$/)
      cleanup()
    }
  })

  it('step 6: flips 1 and 2 make the decoder choose qubit 0, a logical error', () => {
    const complete = vi.fn()
    const { container } = render(<FoolIt complete={complete} />)
    tap(container, 4)
    press(container, 'Decode')
    expect(complete).not.toHaveBeenCalled()
    tap(container, 4)
    tap(container, 1)
    tap(container, 2)
    expect(grid(container)).toContain('checks 1 lit')
    press(container, 'Decode')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('The decoder chose qubit 0.')
    expect(grid(container)).toContain('flipped: 0, 1, 2')
  })
})
