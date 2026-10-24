import { describe, it, expect } from 'vitest'
import { parsePlotData, pointCount, countsToPlotData, probsToPlotData } from './plotData.js'

describe('parsePlotData, the old formats', () => {
  it('reads a single column as y over the row number', () => {
    const p = parsePlotData('0.1\n0.4\n0.9')
    expect(p.series).toHaveLength(1)
    expect(p.series[0].points).toEqual([{ x: 0, y: 0.1 }, { x: 1, y: 0.4 }, { x: 2, y: 0.9 }])
  })

  it('reads x, y pairs and skips comments and an x, y header', () => {
    const p = parsePlotData('# run 3\nx, y\n0, 0.10\n1, 0.42')
    expect(p.series[0].name).toBe('y')
    expect(p.series[0].points).toEqual([{ x: 0, y: 0.1 }, { x: 1, y: 0.42 }])
    expect(p.errors).toEqual([])
  })

  it('reports a bad line and keeps the rest', () => {
    const p = parsePlotData('0, 1\n1, oops\n2, 3')
    expect(pointCount(p)).toBe(2)
    expect(p.errors[0]).toMatch(/Line 2/)
  })
})

describe('parsePlotData, series, errors and categories', () => {
  it('reads named series from a header', () => {
    const p = parsePlotData('depth, ideal, noisy\n1, 1.0, 0.95\n2, 1.0, 0.90')
    expect(p.series.map((s) => s.name)).toEqual(['ideal', 'noisy'])
    expect(p.series[1].points[1]).toEqual({ x: 2, y: 0.9 })
  })

  it('attaches an _err column to its series as an error bar', () => {
    const p = parsePlotData('x, fidelity, fidelity_err\n1, 0.95, 0.02\n2, 0.91, -0.03')
    expect(p.series).toHaveLength(1)
    expect(p.series[0].points).toEqual([{ x: 1, y: 0.95, err: 0.02 }, { x: 2, y: 0.91, err: 0.03 }])
  })

  it('treats a non-numeric first column as category labels', () => {
    const p = parsePlotData('outcome, count\n00, 512\n11, 498\n01, 7')
    // "00" is numeric-looking, but "outcome" made a header, and a label that
    // is not a number anywhere makes the axis categorical.
    const q = parsePlotData('state, n\n|00>, 512\n|11>, 498')
    expect(q.categorical).toBe(true)
    expect(q.labels).toEqual(['|00>', '|11>'])
    expect(q.series[0].points).toEqual([{ x: 0, y: 512 }, { x: 1, y: 498 }])
    expect(p.categorical).toBe(true)
    expect(p.labels).toEqual(['00', '11', '01'])
    expect(p.series[0].points).toHaveLength(3)
  })

  it('keeps plain numbers numeric', () => {
    expect(parsePlotData('0, 1\n10, 2\n0.5, 3').categorical).toBe(false)
  })
})

describe('countsToPlotData / probsToPlotData', () => {
  it('writes a counts histogram that parses back as categories', () => {
    const text = countsToPlotData([{ name: 'predicted', counts: { '00': 500, '11': 524 } }, { name: 'measured', counts: { '00': 480, '01': 30, '11': 514 } }])
    expect(text.split('\n')[0]).toBe('outcome, predicted, measured')
    const p = parsePlotData(text)
    expect(p.series.map((s) => s.name)).toEqual(['predicted', 'measured'])
    expect(p.series[0].points.find((pt) => pt.x === 1).y).toBe(0) // 01 never predicted
  })

  it('rounds probabilities for reading', () => {
    expect(probsToPlotData({ '1': 0.5, '0': 0.5 })).toBe('outcome, probability\n0, 0.5000\n1, 0.5000')
  })
})
