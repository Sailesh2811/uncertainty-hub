import { describe, expect, it } from 'vitest'
import {
  DEG_PER_UT_US,
  FULL_TURN_UT_US,
  QUARTER_TURN_UT_US,
  afterWait,
  bestWait,
  crossoverTime,
  errorAgainstWait,
  errorBar,
  fieldErrorUT,
  fieldFromFraction,
  frontChance,
  linkedChance,
  linkedError,
  periodUT,
  ramseyPath,
  ramseyProgram,
  sampleFront,
  separateError,
  shrunkPoint,
  spreadOf,
  turnDegrees,
  waitGrid,
  waveHeight,
} from './qpathSensing'
import { FRONT, NORTH, probAlong, probZeroB, runProgramB } from './qpathBloch'
import { fieldPeriod } from './quantum/magnetometer'
import { bestFrequencyError, fringePeriod, ghzVisibility, productDeltaPhi, qubitCoherence } from './quantum/entangledProbes'

describe('the qubit clock', () => {
  it('turns about ten degrees per microtesla per microsecond', () => {
    expect(DEG_PER_UT_US).toBeCloseTo(10.087, 3)
    expect(turnDegrees(10, 0.5)).toBeCloseTo(50.4, 1)
    expect(turnDegrees(10, 1)).toBeCloseTo(100.87, 2)
    expect(turnDegrees(5, 2)).toBeCloseTo(100.87, 2)
  })

  it('makes a quarter turn at 8.92 and a full turn at 35.69 microtesla microseconds', () => {
    expect(QUARTER_TURN_UT_US).toBeCloseTo(8.92, 2)
    expect(FULL_TURN_UT_US).toBeCloseTo(35.69, 2)
    expect(FULL_TURN_UT_US).toBeCloseTo(fieldPeriod(1), 9)
    expect(turnDegrees(QUARTER_TURN_UT_US, 1)).toBeCloseTo(90, 9)
    expect(periodUT(1)).toBeCloseTo(35.69, 2)
    expect(periodUT(2)).toBeCloseTo(17.84, 2)
    expect(periodUT(1, 2)).toBeCloseTo(17.84, 2)
  })

  it('reads the angle as the front chance, equal to H, dial, H from the north pole', () => {
    expect(frontChance(10, 1)).toBeCloseTo(0.4057, 4)
    expect(frontChance(6, 1)).toBeCloseTo(0.7461, 3)
    expect(frontChance(0, 1)).toBeCloseTo(1, 9)
    for (const [B, tau] of [[10, 1], [6, 1], [3, 0.5], [20, 1.3], [38.7, 1]]) {
      const after = afterWait(B, tau)
      expect(probAlong(after, FRONT)).toBeCloseTo(frontChance(B, tau), 9)
      const end = runProgramB(NORTH, ramseyProgram(B, tau)).at(-1)
      expect(probZeroB(end)).toBeCloseTo(frontChance(B, tau), 9)
      expect(ramseyPath(B, tau)).toHaveLength(4)
      expect(ramseyPath(B, tau).at(-1)).toEqual(end)
    }
    expect(afterWait(0, 1)).toEqual(FRONT)
    expect(afterWait(3, 1)).toEqual(afterWait(3 + FULL_TURN_UT_US, 1).map((x) => expect.closeTo(x, 9)))
  })

  it('inverts a fraction into the field on the first slope', () => {
    expect(fieldFromFraction(0.7461, 1)).toBeCloseTo(6.0, 1)
    expect(fieldFromFraction(frontChance(10, 1), 1)).toBeCloseTo(10, 6)
    expect(fieldFromFraction(1, 1)).toBe(0)
    expect(fieldFromFraction(1.2, 1)).toBe(0)
    expect(fieldFromFraction(0, 2)).toBeCloseTo(180 / (DEG_PER_UT_US * 2), 9)
  })

  it('samples the front question of fresh copies with the right odds', () => {
    let seed = 7
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    const { plus, minus } = sampleFront(QUARTER_TURN_UT_US, 1, 2000, random)
    expect(plus + minus).toBe(2000)
    expect(plus / 2000).toBeGreaterThan(0.45)
    expect(plus / 2000).toBeLessThan(0.55)
    expect(sampleFront(0, 1, 50, random)).toEqual({ plus: 50, minus: 0 })
  })
})

describe('shots, fading and the best wait', () => {
  it('has the field error fall as the square root of the shots', () => {
    expect(fieldErrorUT(1, 1)).toBeCloseTo(5.68, 2)
    expect(fieldErrorUT(100, 1)).toBeCloseTo(0.568, 3)
    expect(fieldErrorUT(1000, 1)).toBeCloseTo(0.1796, 4)
    expect(fieldErrorUT(10000, 1)).toBeCloseTo(0.0568, 4)
    expect(fieldErrorUT(100, 2)).toBeCloseTo(0.284, 3)
    expect(errorBar(0.5, 100)).toBeCloseTo(0.05, 9)
    expect(errorBar(0.5, 1600)).toBeCloseTo(0.0125, 9)
  })

  it('has the fringe fade with the square of the wait over the memory time', () => {
    expect(waveHeight(1)).toBeCloseTo(0.7788, 4)
    expect(waveHeight(2)).toBeCloseTo(0.3679, 4)
    expect(waveHeight(4)).toBeCloseTo(0.0183, 4)
    expect(waveHeight(2, 20)).toBeCloseTo(0.99, 2)
    const p = shrunkPoint(10, 2)
    expect(Math.hypot(...p)).toBeCloseTo(waveHeight(2), 9)
    expect(p[2]).toBeCloseTo(0, 9)
    expect(frontChance(10, 1, waveHeight(1))).toBeCloseTo(0.5 + (0.4057 - 0.5) * 0.7788, 3)
  })

  it('finds the best wait at T2* over root two', () => {
    const taus = waitGrid()
    expect(taus[0]).toBe(0.1)
    expect(taus.at(-1)).toBe(4)
    expect(taus).toHaveLength(40)
    const errors = errorAgainstWait(1000)
    const at = (tau) => errors[taus.indexOf(tau)]
    expect(at(0.5)).toBeCloseTo(0.38, 2)
    expect(at(1)).toBeCloseTo(0.23, 2)
    expect(at(1.4)).toBeCloseTo(0.209, 3)
    expect(at(2)).toBeCloseTo(0.24, 2)
    expect(bestWait(1000).tau).toBe(1.4)
    expect(bestWait(1000, 20).tau).toBeCloseTo(4, 9) // the grid ends before 14.1
    expect(bestWait(1000, 2, waitGrid(0.01, 3)).tau).toBeCloseTo(2 / Math.SQRT2, 1)
    // ten times the memory is about ten times finer
    expect(bestWait(1000, 2, waitGrid(0.1, 20)).error / bestWait(1000, 20, waitGrid(0.1, 40)).error).toBeCloseTo(10, 0)
  })

  it('measures a spread', () => {
    expect(spreadOf([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138, 3)
    expect(spreadOf([3])).toBe(0)
  })
})

describe('linked sensors', () => {
  it('has N linked qubits turn N times as fast with a fringe N times as short', () => {
    for (const N of [1, 2, 3, 4]) {
      for (const B of [0, 3, 8.92, 15]) {
        const angle = (turnDegrees(B, 1) * Math.PI) / 180
        expect(linkedChance(N, B, 1)).toBeCloseTo((1 + Math.cos(N * angle)) / 2, 9)
      }
      expect(linkedChance(N, periodUT(1, N), 1)).toBeCloseTo(1, 9)
      expect(periodUT(1, N)).toBeCloseTo((fringePeriod(N) * 180) / Math.PI / DEG_PER_UT_US, 9)
    }
    expect(linkedChance(1, 10, 1)).toBeCloseTo(frontChance(10, 1), 9)
    expect(linkedChance(2, 9, 1)).toBeCloseTo((1 + Math.cos((2 * 90.78 * Math.PI) / 180)) / 2, 3)
  })

  it('loses to separate qubits once the wait passes the crossover', () => {
    expect(qubitCoherence(0.5, 1)).toBeCloseTo(Math.exp(-0.5), 9)
    expect(ghzVisibility(4, 0.5, 1)).toBeCloseTo(Math.exp(-2), 9)
    expect(crossoverTime(4, 0.5)).toBeCloseTo(0.46, 2)
    expect(separateError(4, 0.5)).toBeCloseTo(0.642, 3)
    expect(linkedError(4, 0.5)).toBeCloseTo(0.680, 3)
    expect(linkedError(4, 0.5)).toBeGreaterThan(separateError(4, 0.5))
    expect(linkedError(4, 0.1)).toBeLessThan(separateError(4, 0.1))
    expect(linkedError(4, 0)).toBeCloseTo(0.25, 9)
    expect(separateError(4, 0)).toBeCloseTo(0.5, 9)
    expect(separateError(4, 0)).toBeCloseTo(productDeltaPhi(4), 9)
    // the Huelga tie: in a fixed total time, the best frequency error is the same either way
    expect(bestFrequencyError(4, 0.5, 100, true)).toBeCloseTo(bestFrequencyError(4, 0.5, 100, false), 12)
  })
})

describe('signals in the wild', () => {
  it('matches each signal to the sensors that reach it', async () => {
    const { SIGNALS, reaches } = await import('./qpathSensing')
    const { SENSOR_RANGES } = await import('./quantum/fieldSensors')
    const able = (id) => SENSOR_RANGES.filter((s) => reaches(s, SIGNALS.find((x) => x.id === id))).map((s) => s.id)
    expect(able('earth')).toEqual(['nv1', 'nvn', 'squid', 'serf'])
    expect(able('heart')).toEqual(['nvn', 'squid', 'serf'])
    expect(able('brain')).toEqual(['squid', 'serf'])
  })
})
