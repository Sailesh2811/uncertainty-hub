import { describe, expect, it } from 'vitest'
import { toProbabilities, topLabels } from './hardware.js'

describe('hardware run helpers', () => {
  it('turns counts into probabilities and survives empty input', () => {
    expect(toProbabilities({ '00': 3, '11': 1 })).toEqual({ '00': 0.75, '11': 0.25 })
    expect(toProbabilities({})).toEqual({})
    expect(toProbabilities(null)).toEqual({})
  })
  it('draws the labels either side made large, biggest first', () => {
    const predicted = { '00': 0.5, '11': 0.5 }
    const real = { '00': 0.46, '11': 0.44, '01': 0.06, '10': 0.04 }
    expect(topLabels(predicted, real, 3)).toEqual(['00', '11', '01'])
  })
})
