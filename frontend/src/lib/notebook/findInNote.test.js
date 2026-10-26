/**
 * Finding text inside one note.
 *
 * The contract worth pinning is coverage: the whole reason this exists is that
 * the browser's own find cannot see inside a Monaco code cell or its output
 * pane, so a find that also misses them would be an elaborate way to add a
 * second broken search. Every kind of block that holds text is checked here.
 *
 * Pure over a ProseMirror doc, so the doc is a stand-in: `descendants` walking
 * a tree depth first, text nodes carrying `isText`, atom nodes carrying
 * `type.name`, `attrs` and `nodeSize`. That is the whole of the surface
 * findMatches touches.
 */

import { describe, expect, it } from 'vitest'
import { findMatches, stepIndex, describeMatches, MATCH_LABEL } from './findInNote.js'

// ── a stand-in document ──────────────────────────────────────────────────────
// Positions are assigned the way ProseMirror does: a node occupies its own
// position plus its content, so walking is enough to reproduce the arithmetic
// the real editor would do.
function text(str) {
  return { isText: true, text: str, nodeSize: str.length }
}

function atom(name, attrs) {
  return { isText: false, type: { name }, attrs, nodeSize: 1, content: [] }
}

function para(...children) {
  return { isText: false, type: { name: 'paragraph' }, attrs: {}, content: children }
}

function doc(...children) {
  const root = { isText: false, type: { name: 'doc' }, attrs: {}, content: children }

  function walk(node, pos, fn) {
    let at = pos
    for (const child of node.content || []) {
      if (fn(child, at) !== false && !child.isText) walk(child, at + 1, fn)
      at += child.isText ? child.nodeSize : (child.nodeSize || sizeOf(child))
    }
  }
  function sizeOf(node) {
    let n = 2
    for (const child of node.content || []) n += child.isText ? child.nodeSize : sizeOf(child)
    return n
  }

  root.descendants = (fn) => walk(root, 0, fn)
  return root
}

describe('findMatches', () => {
  it('finds every occurrence in prose, in document order', () => {
    const d = doc(para(text('the oracle marks the state')), para(text('a second oracle')))
    const hits = findMatches(d, 'oracle')
    expect(hits).toHaveLength(2)
    expect(hits.every((h) => h.kind === 'text')).toBe(true)
    expect(hits[0].from).toBeLessThan(hits[1].from)
    // The range is the term itself, so selecting it highlights the word.
    expect(hits[0].to - hits[0].from).toBe('oracle'.length)
  })

  it('finds repeats inside one text node without looping', () => {
    const hits = findMatches(doc(para(text('ababab'))), 'ab')
    expect(hits).toHaveLength(3)
  })

  it('reaches inside a code cell, which is the whole point', () => {
    // Monaco keeps off-screen lines out of the DOM, so the browser's find
    // cannot see this and neither can a DOM-based search.
    const d = doc(atom('runnableCode', { code: 'qc.save_statevector()', lastResult: null }))
    const hits = findMatches(d, 'statevector')
    expect(hits).toHaveLength(1)
    expect(hits[0]).toMatchObject({ kind: 'code', node: true })
  })

  it('reaches what a cell printed', () => {
    const d = doc(atom('runnableCode', { code: 'print(counts)', lastResult: { output: "{'00': 512}" } }))
    expect(findMatches(d, '512')[0].kind).toBe('output')
  })

  it('reports a cell once however many times the term is inside it', () => {
    // The reader cannot put a caret in a node view, so the smallest thing a
    // "next" button can move to is the cell. Counting occurrences would promise
    // steps that do not exist.
    const d = doc(atom('runnableCode', { code: 'h h h h h', lastResult: { output: 'h' } }))
    expect(findMatches(d, 'h')).toHaveLength(1)
  })

  it('prefers the source over the output when the term is in both', () => {
    const d = doc(atom('runnableCode', { code: 'counts', lastResult: { output: 'counts' } }))
    expect(findMatches(d, 'counts')[0].kind).toBe('code')
  })

  it('finds circuit names and plot data', () => {
    expect(findMatches(doc(atom('circuitNode', { name: 'Bell pair' })), 'bell')[0].kind).toBe('circuit')
    expect(findMatches(doc(atom('dataPlot', { title: 'Fidelity', data: '' })), 'fidelity')[0].kind).toBe('plot')
  })

  it('keeps prose and cells in one ordered list', () => {
    const d = doc(
      para(text('setup')),
      atom('runnableCode', { code: 'setup()' }),
      para(text('setup again')),
    )
    expect(findMatches(d, 'setup').map((h) => h.kind)).toEqual(['text', 'code', 'text'])
  })

  it('is case insensitive and ignores surrounding whitespace in the query', () => {
    const d = doc(para(text('Hadamard')))
    expect(findMatches(d, '  hadaMARD ')).toHaveLength(1)
  })

  it('returns nothing for an empty query or a missing doc', () => {
    expect(findMatches(doc(para(text('x'))), '')).toEqual([])
    expect(findMatches(doc(para(text('x'))), '   ')).toEqual([])
    expect(findMatches(null, 'x')).toEqual([])
  })

  it('names every kind it can report', () => {
    // A kind with no label would render a blank chip in the find bar.
    const kinds = ['text', 'code', 'output', 'circuit', 'plot']
    for (const k of kinds) expect(MATCH_LABEL[k]).toBeTruthy()
  })
})

describe('stepIndex', () => {
  it('wraps at both ends', () => {
    expect(stepIndex(2, 3, 1)).toBe(0)
    expect(stepIndex(0, 3, -1)).toBe(2)
  })

  it('stays at zero with nothing to step through', () => {
    expect(stepIndex(0, 0, 1)).toBe(0)
  })
})

describe('describeMatches', () => {
  it('counts from one, the way the reader does', () => {
    expect(describeMatches(0, 12, 'q')).toBe('1 of 12')
  })

  it('separates "no matches" from "not searching yet"', () => {
    expect(describeMatches(0, 0, 'q')).toBe('No matches')
    expect(describeMatches(0, 0, '')).toBe('')
  })
})
