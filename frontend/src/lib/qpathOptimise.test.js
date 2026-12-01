// The numbers of the Q-Path track "Optimisation and finance", pinned to the
// lib/quantum modules through the pattern-order bridge.

import { describe, it, expect } from 'vitest'
import { partitionCosts } from './quantum/adiabatic'
import { uniformN, applyGateN, zerosN } from './qpathMany'
import {
  PILE_ANSWER,
  RUN_TIMES,
  SQUARE_ANSWERS,
  answerChance,
  basketNames,
  basketScore,
  bestBasket,
  bestChange,
  blendChances,
  dialAfterScoreTurn,
  easyScore,
  gatesFor,
  greedyBasket,
  narrowest,
  noisyScores,
  pileScores,
  qaoaChances,
  averageScore,
  runChances,
  scoreLandscape,
  scoreOf,
  squareScore,
  timeToList,
  toQpathOrder,
  tune,
  tunedDepths,
} from './qpathOptimise'

describe('the piles game', () => {
  it('routes the little-endian table through the pattern string', () => {
    expect(scoreOf('011')).toBe(0)
    expect(scoreOf('101')).toBe(4)
    expect(PILE_ANSWER).toBe('011')
    expect(pileScores().map((it) => `${it.key}:${it.value}`).join(' ')).toBe('000:196 001:36 010:64 011:0 100:100 101:4 110:16 111:16')
    const laid = toQpathOrder(partitionCosts([5, 2, 3, 4]), 3)
    expect(laid[parseInt('011', 2)]).toBe(0)
    expect(bestChange('100')).toBe('101')
    expect(bestChange('101')).toBe(null)
    expect(bestChange('000')).toBe('001')
    expect(bestChange('001')).toBe('011')
  })

  it('times a list of patterns', () => {
    expect(timeToList(40)).toBe('18 minutes')
    expect(timeToList(60)).toBe('37 years')
  })
})

describe('the blend', () => {
  it('starts on the easy score and ends on 011', () => {
    expect(easyScore(zerosN(3))).toBeCloseTo(0, 9)
    expect(easyScore(applyGateN(zerosN(3), { kind: 'H', on: 0 }))).toBeCloseTo(-1, 9)
    expect(easyScore(uniformN(3))).toBeCloseTo(-3, 9)
    expect(blendChances(0)[3]).toBeCloseTo(1 / 8, 6)
    expect(blendChances(20)[3]).toBeCloseTo(1, 6)
    const { gap, s } = narrowest()
    expect(gap).toBeCloseTo(0.324, 3)
    expect(s).toBeCloseTo(0.775, 2)
  })

  it('reaches 011 with the chances the plan lists', () => {
    const want = [0.16, 0.22, 0.29, 0.51, 0.64, 0.79, 0.94]
    RUN_TIMES.forEach((T, i) => expect(Math.abs(runChances(T)[3] - want[i])).toBeLessThan(0.02))
    expect(runChances(16, 'adapted')[3]).toBeCloseTo(0.807, 2)
    expect(runChances(16, 'adapted')[3]).toBeGreaterThan(runChances(16)[3])
    expect(runChances(8, 'adapted')[3]).toBeCloseTo(0.543, 2)
  })
})

describe('the square', () => {
  it('has two answers and the plan\'s one-round numbers', () => {
    expect(SQUARE_ANSWERS).toEqual(['0101', '1010'])
    expect(squareScore('0000')).toBe(4)
    expect(squareScore('0001')).toBe(2)
    expect(averageScore(0, 0)).toBeCloseTo(2, 9)
    expect(averageScore(67.5, 22.5)).toBeCloseTo(1, 6)
    expect(answerChance(qaoaChances([67.5], [22.5]))).toBeCloseTo(0.5313, 4)
    expect(answerChance(qaoaChances([67.5], [15]))).toBeCloseTo(0.443, 3)
    expect(answerChance(qaoaChances([67.5], [30]))).toBeCloseTo(0.506, 3)
    expect(dialAfterScoreTurn('0000', 67.5)).toBeCloseTo(0, 6)
    expect(dialAfterScoreTurn('0001', 67.5)).toBeCloseTo(270, 6)
    expect(dialAfterScoreTurn('0101', 67.5)).toBeCloseTo(180, 6)
    const ls = scoreLandscape()
    expect(ls.best).toBeCloseTo(1, 6)
    expect(ls.worst).toBeCloseTo(4 - 1.009, 3)
  })

  it('tunes to the top in 77 tries, and two rounds reach an answer for certain', () => {
    const t = tune()
    expect(t.evals).toBe(77)
    expect(t.path.length).toBe(77)
    expect(t.gamma).toBeCloseTo(22.5, 1)
    expect(t.beta).toBeCloseTo(67.5, 1)
    expect(t.score).toBeCloseTo(1, 6)
    const [one, two] = tunedDepths()
    expect(answerChance(qaoaChances(one.gammas, one.betas))).toBeCloseTo(0.5313, 3)
    expect(answerChance(qaoaChances(two.gammas, two.betas))).toBeGreaterThan(0.999)
  })

  it('pays a noise tax per two-qubit gate', () => {
    expect(gatesFor(1).cx).toBe(8)
    expect(gatesFor(2).cx).toBe(16)
    expect(4 - noisyScores(0.02).one).toBeCloseTo(2.851, 3)
    expect(4 - noisyScores(0.02).two).toBeCloseTo(3.448, 3)
    expect(4 - noisyScores(0.05).one).toBeCloseTo(2.663, 3)
    expect(4 - noisyScores(0.05).two).toBeCloseTo(2.88, 3)
  })
})

describe('the basket', () => {
  it('greedy holds BANK and BOND, the best is TECH and GOLD', () => {
    expect(greedyBasket()).toBe('0101')
    expect(basketNames(greedyBasket())).toEqual(['BANK', 'BOND'])
    expect(basketScore('0101')).toBeCloseTo(-0.076, 4)
    expect(bestBasket()).toBe('1010')
    expect(basketNames(bestBasket())).toEqual(['TECH', 'GOLD'])
    expect(basketScore('1010')).toBeCloseTo(-0.0804, 4)
  })
})
