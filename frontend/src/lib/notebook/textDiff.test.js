import { describe, it, expect } from 'vitest'
import { noteToLines, diffLines, diffStats, withContext, MAX_LINES } from './textDiff.js'

describe('diffLines', () => {
  it('marks kept, removed and added lines in order', () => {
    const d = diffLines(['a', 'b', 'c'], ['a', 'x', 'c', 'd'])
    expect(d).toEqual([
      { type: 'same', text: 'a' },
      { type: 'del', text: 'b' },
      { type: 'add', text: 'x' },
      { type: 'same', text: 'c' },
      { type: 'add', text: 'd' },
    ])
    expect(diffStats(d)).toEqual({ added: 2, removed: 1 })
  })

  it('handles empty sides', () => {
    expect(diffLines([], ['a'])).toEqual([{ type: 'add', text: 'a' }])
    expect(diffLines(['a'], [])).toEqual([{ type: 'del', text: 'a' }])
    expect(diffLines([], [])).toEqual([])
  })

  it('refuses inputs too long to compare quickly', () => {
    expect(diffLines(new Array(MAX_LINES + 1).fill('x'), ['x'])).toBeNull()
  })
})

describe('noteToLines', () => {
  it('flattens every block type a reader would recognise', () => {
    const lines = noteToLines([
      { type: 'text', markdown: '# Title\nbody' },
      { type: 'code', framework: 'qiskit', code: 'qc.h(0)' },
      { type: 'circuit', name: 'Bell' },
      { type: 'plot', title: 'F', data: '1, 0.9' },
      { type: 'sketch', src: 'x' },
    ])
    expect(lines).toEqual(['# Title', 'body', '```qiskit', 'qc.h(0)', '```', '[Circuit: Bell]', '[Plot: F]', '1, 0.9', '[Sketch]'])
  })
})

describe('withContext', () => {
  it('keeps changes with context and folds long unchanged runs', () => {
    const before = ['1', '2', '3', '4', '5', '6', '7', '8']
    const after = ['1', '2', '3', '4', 'X', '6', '7', '8']
    const view = withContext(diffLines(before, after), 1)
    expect(view[0]).toEqual({ type: 'skip', count: 3 })
    expect(view.filter((d) => d.type !== 'skip').map((d) => d.text)).toEqual(['4', '5', 'X', '6'])
    expect(view.at(-1)).toEqual({ type: 'skip', count: 2 })
  })
})
