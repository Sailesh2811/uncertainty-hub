import { describe, it, expect, beforeEach, vi } from 'vitest'

const store = new Map()
let refuseCreate = false
vi.mock('./notebookStore.js', () => {
  let n = 0
  const block = (type, extra) => ({ id: `b${++n}`, type, ...extra })
  return {
    textBlock: (markdown = '') => block('text', { markdown }),
    codeBlock: ({ framework = 'qiskit', code = '' } = {}) => block('code', { framework, code, lastResult: null }),
    circuitBlock: ({ data = null, source = 'manual', name = '' } = {}) => block('circuit', { format: 'qcircuit.json@1', data, source, name }),
    plotBlock: (o = {}) => block('plot', { kind: 'bar', ...o }),
    createNote: (fields) => {
      if (refuseCreate) return null
      const note = { id: `note-${store.size + 1}`, ...fields }
      store.set(note.id, note)
      return note
    },
    getNote: (id) => store.get(id) || null,
    updateNote: (id, patch) => {
      const next = { ...store.get(id), ...patch }
      store.set(id, next)
      return next
    },
  }
})

const { appendBlocks, sandboxBlocks, compilerBlocks, hardwareBlocks } = await import('./appendToNote.js')
const { emptyCircuit, placeNewGate } = await import('../quantum/circuitModel.js')
const { circuitOutcomes } = await import('../quantum/outcomes.js')
const { parsePlotData } = await import('./plotData.js')

beforeEach(() => { store.clear(); refuseCreate = false })

describe('appendBlocks', () => {
  it('creates a note with a heading when no note is picked', () => {
    const res = appendBlocks(null, [{ id: 'x', type: 'text', markdown: 'hi' }], { title: 'Bell run' })
    expect(res.created).toBe(true)
    expect(res.note.content[0].markdown).toBe('# Bell run')
    expect(res.note.content[1].markdown).toBe('hi')
  })

  it('appends to the end of an existing note', () => {
    store.set('n1', { id: 'n1', content: [{ id: 'a', type: 'text', markdown: 'before' }] })
    const res = appendBlocks('n1', [{ id: 'b', type: 'text', markdown: 'after' }])
    expect(res.note.content.map((b) => b.markdown)).toEqual(['before', 'after'])
  })

  it('reports the note limit and a missing note', () => {
    refuseCreate = true
    expect(appendBlocks(null, [])).toEqual({ limit: true })
    expect(appendBlocks('gone', [])).toEqual({ missing: true })
  })
})

describe('sandboxBlocks', () => {
  it('writes the circuit and its exact distribution as a plot', () => {
    let c = emptyCircuit(2)
    c = placeNewGate(c, 'H', 0, 0)
    c = placeNewGate(c, 'CX', 1, 1)
    const blocks = sandboxBlocks(c, { name: 'Bell', outcomes: circuitOutcomes(c) })
    expect(blocks.map((b) => b.type)).toEqual(['text', 'circuit', 'plot'])
    expect(blocks[1].data.n).toBe(2)
    const parsed = parsePlotData(blocks[2].data)
    expect(parsed.labels).toEqual(['00', '11'])
    expect(parsed.series[0].points.map((p) => p.y)).toEqual([0.5, 0.5])
  })

  it('samples a circuit whose outcome changes what runs next', () => {
    let c = emptyCircuit(1)
    c = placeNewGate(c, 'H', 0, 0)
    c = placeNewGate(c, 'MEASURE', 0, 1)
    c = placeNewGate(c, 'X', 0, 2)
    const out = circuitOutcomes(c, { shots: 200 })
    expect(out.kind).toBe('counts')
    const [, , plot] = sandboxBlocks(c, { outcomes: out })
    expect(plot.yLabel).toBe('count')
  })
})

describe('compilerBlocks', () => {
  it('keeps the run with the code, hashed so it can go stale', () => {
    const [, code] = compilerBlocks({ code: 'print(1)', sdk: 'qiskit', result: { ok: true, stdout: '1\n', images: ['AAA'] } })
    expect(code.lastResult.output).toBe('1\n')
    expect(code.lastResult.images).toEqual(['AAA'])
    expect(code.lastResult.codeHash).toMatch(/^[0-9a-f]{8}$/)
  })
})

describe('hardwareBlocks', () => {
  it('plots predicted against measured probabilities', () => {
    const [text, plot] = hardwareBlocks({
      id: 'j1', device: 'ibm_test', shots: 100, created_at: '2026-10-20T10:00:00Z',
      counts: { '00': 48, '11': 46, '01': 6 }, predicted: { '00': 0.5, '11': 0.5 },
    })
    expect(text.markdown).toMatch(/ibm_test/)
    const parsed = parsePlotData(plot.data)
    expect(parsed.series.map((s) => s.name)).toEqual(['predicted', 'measured'])
    expect(parsed.labels).toEqual(['00', '01', '11'])
    expect(parsed.series[1].points.find((p) => p.x === 1).y).toBeCloseTo(0.06)
  })
})
