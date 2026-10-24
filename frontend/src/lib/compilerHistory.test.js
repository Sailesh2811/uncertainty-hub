import { describe, it, expect, beforeEach } from 'vitest'
import { readHistory, recordRun, clearHistory, HISTORY_MAX, HISTORY_KEY } from './compilerHistory.js'

function memoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }
}

describe('compilerHistory', () => {
  beforeEach(() => {
    globalThis.sessionStorage = memoryStorage()
  })

  it('records newest first and caps the list', () => {
    for (let i = 0; i < HISTORY_MAX + 3; i++) {
      recordRun({ code: `print(${i})`, title: `t${i}`, sdk: 'qiskit', outcome: 'ok', at: 1000 + i })
    }
    const rows = readHistory()
    expect(rows).toHaveLength(HISTORY_MAX)
    expect(rows[0].code).toBe(`print(${HISTORY_MAX + 2})`)
  })

  it('trims long output so a chatty run cannot fill the quota', () => {
    recordRun({ code: 'x', outcome: 'ok', stdout: 'y'.repeat(50_000) })
    expect(readHistory()[0].stdout.length).toBeLessThanOrEqual(4000)
  })

  it('survives damaged storage and a storage that throws', () => {
    globalThis.sessionStorage.setItem(HISTORY_KEY, '{not json')
    expect(readHistory()).toEqual([])
    globalThis.sessionStorage = {
      getItem: () => { throw new Error('blocked') },
      setItem: () => { throw new Error('blocked') },
      removeItem: () => { throw new Error('blocked') },
    }
    expect(readHistory()).toEqual([])
    expect(recordRun({ code: 'x', outcome: 'ok' })).toHaveLength(1)
    expect(() => clearHistory()).not.toThrow()
  })
})
