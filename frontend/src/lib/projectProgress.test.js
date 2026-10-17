/**
 * @vitest-environment jsdom
 *
 * The project workspace's step ids and its browser copy of the code. The ids
 * are what /api/projects/:slug/progress stores, so a change to their shape
 * would orphan every saved row.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { stepIds, parseStepIds, readCodes, writeCodes, readLocalSteps, writeLocalSteps } from './projectProgress.js'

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
