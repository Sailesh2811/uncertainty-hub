/**
 * @vitest-environment jsdom
 *
 * The project workspace's step ids and its browser copy of the code. The ids
 * are what /api/projects/:slug/progress stores, so a change to their shape
 * would orphan every saved row.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { autoDoneSteps, stepIds, parseStepIds, readCodes, writeCodes, readLocalSteps, writeLocalSteps } from './projectProgress.js'

describe('steps that tick themselves off', () => {
  const steps = [
    { title: 'read' },
    { title: 'c1', workbench: 'code' },
    { title: 'l1', workbench: 'lab' },
    { title: 'l2', workbench: 'lab' },
    { title: 'c2', workbench: 'code' },
    { title: 'wrap up' },
  ]

  it('marks nothing before any work is done', () => {
    expect(autoDoneSteps(steps)).toEqual([false, false, false, false, false, false])
  })

  it('spreads the code track evenly over the code steps', () => {
    expect(autoDoneSteps(steps, { codeFraction: 0.5 })).toEqual([true, true, false, false, false, false])
    expect(autoDoneSteps(steps, { codeFraction: 0.49 })[1]).toBe(false)
  })

  it('reads lab steps from the lab, and closes a reading step once the reader is past it', () => {
    expect(autoDoneSteps(steps, { labFraction: 1 })).toEqual([false, false, true, true, false, false])
    expect(autoDoneSteps(steps, { codeFraction: 1, labFraction: 1 })).toEqual([true, true, true, true, true, true])
  })

  it('treats a lab step as reading when the project has no lab', () => {
    expect(autoDoneSteps(steps, { codeFraction: 1, hasLab: false })).toEqual([true, true, true, true, true, true])
  })

  it('lets a brief say exactly what finishes a step', () => {
    const exact = [
      { title: 'c', workbench: 'code', done: 'code:2' },
      { title: 'l', workbench: 'lab', done: 'lab:fault-run' },
      { title: 'read' },
      { title: 'l2', workbench: 'lab', done: 'lab:attack' },
    ]
    // One of two code checks is half the track, but the step waits for check 2.
    expect(autoDoneSteps(exact, { codeFraction: 0.5, codePassed: [true, false] })[0]).toBe(false)
    expect(autoDoneSteps(exact, { codePassed: [true, true], labTasks: new Set(['attack']) }))
      .toEqual([true, false, true, true])
    // The lab's rail being full does not finish a step that names a milestone.
    expect(autoDoneSteps(exact, { labFraction: 1 })[1]).toBe(false)
  })

  it('handles thirds without a rounding miss', () => {
    const three = [1, 2, 3].map(() => ({ workbench: 'code' }))
    expect(autoDoneSteps(three, { codeFraction: 2 / 3 })).toEqual([true, true, false])
  })
})

describe('project step ids', () => {
  it('round-trips guide marks and passed code steps', () => {
    const ids = stepIds({ 2: true, 0: true, 1: false }, [true, false, true])
    expect(ids).toEqual(['guide-0', 'guide-2', 'code-0', 'code-2'])
    const back = parseStepIds(ids)
    expect(back.guide).toEqual({ 0: true, 2: true })
    expect([...back.code]).toEqual([0, 2])
  })

  it('ignores ids it does not know', () => {
    const back = parseStepIds(['a', 'b', 'code-x', 'guide-3'])
    expect(back.guide).toEqual({ 3: true })
    expect(back.code.size).toBe(0)
  })
})

describe('the browser copy', () => {
  beforeEach(() => localStorage.clear())

  it('keeps the code buffers per project, and drops a set of the wrong length', () => {
    expect(writeCodes('qrng', ['a', 'b'])).toBe(true)
    expect(readCodes('qrng', 2)).toEqual(['a', 'b'])
    expect(readCodes('qrng', 3)).toBeNull()
    expect(readCodes('bell', 2)).toBeNull()
  })

  it('keeps finished steps', () => {
    writeLocalSteps('qrng', ['guide-1'])
    expect(readLocalSteps('qrng')).toEqual(['guide-1'])
  })

  it('says when the browser refuses to store', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota') })
    expect(writeCodes('qrng', ['a'])).toBe(false)
    spy.mockRestore()
  })
})
