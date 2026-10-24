/**
 * Why a note matched.
 *
 * The failure this exists to prevent is silent: a search that returns the right
 * note and shows a line with the term nowhere in it. So the contracts are about
 * what the excerpt points at, not about how it is worded.
 *
 * Pure module, so no DOM.
 */

import { describe, expect, it } from 'vitest'
import { matchExcerpt, whereLabel, windowAround } from './searchExcerpt.js'

const note = (content, over = {}) => ({
  id: 'n1',
  title: 'Grover walkthrough',
  folder: 'Algorithms',
  tags: ['search'],
  content,
  ...over,
})

const text = (markdown) => ({ id: 'b1', type: 'text', markdown })
const code = (code, output) => ({
  id: 'b2', type: 'code', code, lastResult: output ? { output } : null,
})

describe('matchExcerpt', () => {
  it('finds the passage in prose, not the opening line', () => {
    const n = note([
      text('An opening paragraph that says nothing about the query.'),
      text('The diffusion operator reflects about the mean amplitude.'),
    ])
    const hit = matchExcerpt(n, 'diffusion')
    expect(hit.where).toBe('text')
    expect(hit.text).toContain('diffusion')
  })

  it('reaches into code', () => {
    const n = note([text('Setup notes.'), code('qc.save_statevector()')])
    const hit = matchExcerpt(n, 'statevector')
    expect(hit).toEqual({ where: 'code', text: 'qc.save_statevector()' })
  })

  it('reaches into what a cell printed', () => {
    // Output is in the search haystack, so it has to be in the excerpt too, or
    // the one surface that can explain the match is the one that cannot.
    const n = note([code('print(counts)', "{'00': 512, '11': 512}")])
    const hit = matchExcerpt(n, '512')
    expect(hit.where).toBe('output')
    expect(hit.text).toContain('512')
  })

  it('names a plot and a circuit by what they are', () => {
    expect(matchExcerpt(note([{ id: 'c', type: 'circuit', name: 'Bell pair' }]), 'bell').where)
      .toBe('circuit')
    expect(matchExcerpt(note([{ id: 'p', type: 'plot', title: 'Success rate', data: '' }]), 'success').where)
      .toBe('plot')
  })

  it('says nothing when the match is already visible on the card', () => {
    // The title, folder and tags are drawn and highlighted in place. Repeating
    // one under itself is noise, not an answer.
    expect(matchExcerpt(note([text('body')]), 'grover')).toBeNull()
    expect(matchExcerpt(note([text('body')]), 'algorithms')).toBeNull()
    expect(matchExcerpt(note([text('body')]), 'search')).toBeNull()
  })

  it('still answers a multi-term query the card only half covers', () => {
    const n = note([text('The oracle marks one basis state.')])
    // "grover" is the title, "oracle" is not, so the reader still needs to be
    // shown where the second half came from.
    const hit = matchExcerpt(n, 'grover oracle')
    expect(hit.where).toBe('text')
    expect(hit.text).toContain('oracle')
  })

  it('returns null with no query and with no match', () => {
    const n = note([text('Something.')])
    expect(matchExcerpt(n, '')).toBeNull()
    expect(matchExcerpt(n, '   ')).toBeNull()
    expect(matchExcerpt(n, 'tensorflow')).toBeNull()
  })

  it('skips an empty block rather than reporting an empty excerpt', () => {
    const n = note([text(''), code(''), text('amplitude amplification')])
    expect(matchExcerpt(n, 'amplification').text).toContain('amplification')
  })

  it('does not leak a fenced code block out of prose', () => {
    // Prose keeps its own fences; the code cell beside it is the real code.
    // Matching inside a fence would report "in the text" for a line of Python.
    const n = note([text('Intro.\n```python\nmeasure_all()\n```\n'), code('measure_all()')])
    expect(matchExcerpt(n, 'measure_all').where).toBe('code')
  })
})

describe('windowAround', () => {
  it('leaves a short passage whole', () => {
    expect(windowAround('a short line', 2, 5)).toBe('a short line')
  })

  it('centres a long passage on the match and marks both cuts', () => {
    const long = `${'word '.repeat(60)}needle${' word'.repeat(60)}`
    const out = windowAround(long, long.indexOf('needle'), 6)
    expect(out).toContain('needle')
    expect(out.startsWith('…')).toBe(true)
    expect(out.endsWith('…')).toBe(true)
    expect(out.length).toBeLessThan(long.length)
  })

  it('does not cut the match itself off the end', () => {
    const long = `${'x '.repeat(200)}needle`
    const out = windowAround(long, long.indexOf('needle'), 6)
    expect(out).toContain('needle')
    expect(out.endsWith('…')).toBe(false)
  })
})

describe('whereLabel', () => {
  it('names the places a reader would not guess from the card', () => {
    expect(whereLabel('code')).toBe('in code')
    expect(whereLabel('output')).toBe('in output')
  })

  it('is empty for anything unknown, so nothing renders', () => {
    expect(whereLabel('nonsense')).toBe('')
  })
})
