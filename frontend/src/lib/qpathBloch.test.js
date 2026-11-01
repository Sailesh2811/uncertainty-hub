import { describe, expect, it } from 'vitest'
import {
  BACK,
  EAST,
  FRONT,
  H_AXIS,
  NAMED,
  NORTH,
  QUESTIONS,
  SOUTH,
  WEST,
  amplitudesB,
  angleBetween,
  angles,
  applyGateB,
  fromHalfCircle,
  gateLabelB,
  gateTurn,
  measureAlong,
  point,
  pointAlong,
  probAlong,
  probZeroB,
  rotateAbout,
  runProgramB,
  samePoint,
  sampleAlong,
} from './qpathBloch'
import { applyGate, probZero } from './qpathQubit'

// A tiny complex-number kit, so the Bloch turns can be held to the matrices
// they stand for without the module itself ever touching a complex number.
const c = (re, im = 0) => ({ re, im })
const add = (a, b) => c(a.re + b.re, a.im + b.im)
const mul = (a, b) => c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
const conj = (a) => c(a.re, -a.im)
const expi = (deg) => c(Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180))
const R2 = Math.SQRT1_2

/** The point a state a|0> + b|1> stands for. */
function bloch([a, b]) {
  const ab = mul(conj(a), b)
  return [2 * ab.re, 2 * ab.im, a.re ** 2 + a.im ** 2 - (b.re ** 2 + b.im ** 2)]
}

/** The state at lean and dial: cos(lean/2)|0> + e^{i dial} sin(lean/2)|1>. */
function stateAt(lean, dial) {
  const h = (lean / 2) * (Math.PI / 180)
  return [c(Math.cos(h)), mul(expi(dial), c(Math.sin(h)))]
}

const MATRICES = {
  X: [[c(0), c(1)], [c(1), c(0)]],
  Y: [[c(0), c(0, -1)], [c(0, 1), c(0)]],
  Z: [[c(1), c(0)], [c(0), c(-1)]],
  H: [[c(R2), c(R2)], [c(R2), c(-R2)]],
  S: [[c(1), c(0)], [c(0), c(0, 1)]],
  T: [[c(1), c(0)], [c(0), expi(45)]],
  RX: (t) => {
    const h = (t * Math.PI) / 360
    return [[c(Math.cos(h)), c(0, -Math.sin(h))], [c(0, -Math.sin(h)), c(Math.cos(h))]]
  },
  RY: (t) => {
    const h = (t * Math.PI) / 360
    return [[c(Math.cos(h)), c(-Math.sin(h))], [c(Math.sin(h)), c(Math.cos(h))]]
  },
  RZ: (t) => [[expi(-t / 2), c(0)], [c(0), expi(t / 2)]],
}

function applyMatrix(m, [a, b]) {
  return [add(mul(m[0][0], a), mul(m[0][1], b)), add(mul(m[1][0], a), mul(m[1][1], b))]
}

const close = (p, q, digits = 6) => p.forEach((x, i) => expect(x).toBeCloseTo(q[i], digits))

describe('Q-Path unit 2 maths: the globe', () => {
  it('names the six points where the chapters put them', () => {
    close(point(0, 0), NORTH)
    close(point(180, 0), SOUTH)
    close(point(90, 0), FRONT)
    close(point(90, 180), BACK)
    close(point(90, 90), EAST)
    close(point(90, 270), WEST)
    for (const n of NAMED) close(bloch(stateAt(angles(n.point).lean, angles(n.point).dial)), n.point)
    expect(angles(point(60, 240)).lean).toBeCloseTo(60)
    expect(angles(point(60, 240)).dial).toBeCloseTo(240)
    expect(angles(NORTH).dial).toBe(0)
  })

  it('gives the odds from the height alone, so the dial changes nothing (chapter 6)', () => {
    for (const lean of [0, 30, 60, 90, 120, 180]) {
      const p0 = probZeroB(point(lean, 0))
      for (const dial of [0, 45, 90, 180, 300]) expect(probZeroB(point(lean, dial))).toBeCloseTo(p0)
      expect(p0).toBeCloseTo(Math.cos((lean / 2) * (Math.PI / 180)) ** 2)
    }
    expect(probZeroB(point(120, 10))).toBeCloseTo(0.25) // chapter 7, the 75 per cent latitude
    expect(probAlong(NORTH, FRONT)).toBeCloseTo(0.5) // chapter 9: a pole asked front or back
    expect(probAlong(point(90, 60), FRONT)).toBeCloseTo(0.75) // chapter 9's prediction
    expect(probAlong(EAST, EAST)).toBeCloseTo(1)
    expect(probAlong(EAST, NORTH)).toBeCloseTo(0.5)
  })

  it('doubles every half-circle angle onto the front meridian and agrees with unit 1', () => {
    close(fromHalfCircle(0), NORTH)
    close(fromHalfCircle(45), FRONT)
    close(fromHalfCircle(-45), BACK)
    close(fromHalfCircle(90), SOUTH)
    for (const a of [-70, -30, 0, 20, 45, 80, 90]) {
      expect(probZeroB(fromHalfCircle(a))).toBeCloseTo(probZero(a))
      for (const g of [{ kind: 'X' }, { kind: 'Z' }, { kind: 'H' }]) close(applyGateB(fromHalfCircle(a), g), fromHalfCircle(applyGate(a, g)))
      // Unit 1's turn by theta is a turn of the globe by 2 theta about the side axis.
      close(applyGateB(fromHalfCircle(a), { kind: 'RY', theta: 50 }), fromHalfCircle(applyGate(a, { kind: 'RY', theta: 25 })))
    }
    const { a, b, phase } = amplitudesB(point(60, 200))
    expect(a).toBeCloseTo(Math.cos(Math.PI / 6))
    expect(b).toBeCloseTo(0.5)
    expect(phase).toBeCloseTo(200)
  })

  it('holds every gate to its matrix', () => {
    const starts = [[0, 0], [60, 0], [90, 30], [120, 200], [150, 315], [180, 0]]
    const gates = [
      { kind: 'X' }, { kind: 'Y' }, { kind: 'Z' }, { kind: 'H' }, { kind: 'S' }, { kind: 'T' },
      { kind: 'RX', theta: 70 }, { kind: 'RY', theta: -110 }, { kind: 'RZ', theta: 130 }, { kind: 'PHASE', theta: 130 },
    ]
    for (const [lean, dial] of starts) for (const g of gates) {
      const m = MATRICES[g.kind === 'PHASE' ? 'RZ' : g.kind]
      const matrix = typeof m === 'function' ? m(g.theta) : m
      close(applyGateB(point(lean, dial), g), bloch(applyMatrix(matrix, stateAt(lean, dial))))
    }
    expect(() => gateTurn({ kind: 'CNOT' })).toThrow()
  })

  it('fixes the two ends of each axis and nothing else (chapter 8)', () => {
    close(applyGateB(FRONT, { kind: 'X' }), FRONT)
    close(applyGateB(BACK, { kind: 'X' }), BACK)
    close(applyGateB(NORTH, { kind: 'X' }), SOUTH)
    close(applyGateB(NORTH, { kind: 'Z' }), NORTH)
    close(applyGateB(EAST, { kind: 'Z' }), WEST)
    close(applyGateB(NORTH, { kind: 'H' }), FRONT)
    close(applyGateB(SOUTH, { kind: 'H' }), BACK)
    close(applyGateB(H_AXIS, { kind: 'H' }), H_AXIS)
    close(rotateAbout(NORTH, FRONT, -90), EAST) // a quarter turn about the front puts the pole on the east
    close(runProgramB(NORTH, [{ kind: 'H' }, { kind: 'S' }]).at(-1), EAST) // chapter 8's two-gate puzzle
    close(runProgramB(NORTH, [{ kind: 'H' }, { kind: 'S' }, { kind: 'Z' }]).at(-1), WEST)
    close(runProgramB(NORTH, [{ kind: 'S' }, { kind: 'S' }]).at(-1), applyGateB(NORTH, { kind: 'Z' }))
    for (const [lean, dial] of [[0, 0], [90, 0], [90, 90], [45, 200]]) {
      const p = point(lean, dial)
      close(runProgramB(p, [{ kind: 'H' }, { kind: 'X' }, { kind: 'H' }]).at(-1), applyGateB(p, { kind: 'Z' })) // H X H is Z
      close(runProgramB(p, [{ kind: 'H' }, { kind: 'Z' }, { kind: 'H' }]).at(-1), applyGateB(p, { kind: 'X' }))
      close(runProgramB(p, [{ kind: 'S' }, { kind: 'S' }, { kind: 'H' }]).at(-1), runProgramB(p, [{ kind: 'Z' }, { kind: 'H' }]).at(-1))
    }
    expect(samePoint(runProgramB(FRONT, [{ kind: 'S' }, { kind: 'S' }, { kind: 'H' }]).at(-1), SOUTH)).toBe(true) // chapter 6's puzzle
  })

  it('draws a partial turn along the arc and lands on the gate result', () => {
    const gates = [{ kind: 'H' }, { kind: 'S' }]
    close(pointAlong(NORTH, gates, 0), NORTH)
    close(pointAlong(NORTH, gates, 1), FRONT)
    close(pointAlong(NORTH, gates, 2), EAST)
    const mid = pointAlong(NORTH, gates, 1.5)
    expect(angleBetween(mid, FRONT)).toBeCloseTo(45)
    expect(angleBetween(mid, EAST)).toBeCloseTo(45)
    expect(Math.hypot(...pointAlong(NORTH, gates, 0.3))).toBeCloseTo(1)
    expect(gateLabelB({ kind: 'H' })).toBe('H')
    expect(gateLabelB({ kind: 'RZ', theta: 90 })).toBe('Dial +90°')
    expect(gateLabelB({ kind: 'RY', theta: -30 })).toBe('Turn about side -30°')
  })

  it('answers along any axis and jumps to the end it answered (chapter 9)', () => {
    expect(measureAlong(point(60, 0), NORTH, () => 0.1)).toEqual({ outcome: 0, after: NORTH })
    const down = measureAlong(point(60, 0), NORTH, () => 0.9)
    expect(down.outcome).toBe(1)
    close(down.after, SOUTH)
    const side = measureAlong(FRONT, FRONT, () => 0.999)
    expect(side.outcome).toBe(0)
    const { plus, minus } = sampleAlong(FRONT, FRONT, 50)
    expect(plus).toBe(50)
    expect(minus).toBe(0)
    const fair = sampleAlong(FRONT, NORTH, 200)
    expect(fair.plus + fair.minus).toBe(200)
    expect(QUESTIONS.map((q) => q.key)).toEqual(['z', 'x', 'y'])
    for (const q of QUESTIONS) expect(probAlong(q.axis, q.axis)).toBeCloseTo(1)
    // No single question separates the north pole from the front every time.
    for (const q of QUESTIONS) {
      const certainBoth = [NORTH, FRONT].every((p) => probAlong(p, q.axis) > 0.999 || probAlong(p, q.axis) < 0.001)
      expect(certainBoth).toBe(false)
    }
  })
})
