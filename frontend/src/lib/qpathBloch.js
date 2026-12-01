// The numbers behind Q-Path unit 2 (chapters 6 to 9): the whole arrow.
//
// Units 1 used real amplitudes on a half circle. A real qubit carries one
// more number, the phase, and the picture that holds both is a point on a
// globe: the Bloch sphere. This module keeps a state as that point, a unit
// vector [x, y, z], because every gate is then a turn of the globe about an
// axis and every measurement is a question about one axis. The test holds
// each turn to the 2 by 2 complex matrix it stands for.
//
// Conventions (the standard ones):
//   north pole [0, 0, 1] is |0>, south pole [0, 0, -1] is |1>;
//   the front [1, 0, 0] is |+> (the 45 arrow of unit 1), the back [-1, 0, 0]
//   is |-> (the -45 arrow); east [0, 1, 0] and west [0, -1, 0] are the two
//   states unit 1 could not draw (|+i> and |-i>).
//   The chance of 0 is (1 + z) / 2, and the chance of the + end of any axis
//   is (1 + the point's component along that axis) / 2.
//   lean is the angle from the north pole, 0 to 180 (the polar angle); dial
//   is the angle round the pole axis from the front, 0 to 360 (the phase).

const RAD = Math.PI / 180

export const NORTH = Object.freeze([0, 0, 1])
export const SOUTH = Object.freeze([0, 0, -1])
export const FRONT = Object.freeze([1, 0, 0])
export const BACK = Object.freeze([-1, 0, 0])
export const EAST = Object.freeze([0, 1, 0])
export const WEST = Object.freeze([0, -1, 0])

/** The six named points, with the glyph each one is usually written as. */
export const NAMED = Object.freeze([
  { key: 'north', glyph: '|0⟩', point: NORTH },
  { key: 'south', glyph: '|1⟩', point: SOUTH },
  { key: 'front', glyph: '|+⟩', point: FRONT },
  { key: 'back', glyph: '|−⟩', point: BACK },
  { key: 'east', glyph: '|+i⟩', point: EAST },
  { key: 'west', glyph: '|−i⟩', point: WEST },
])

/** The point at `lean` degrees from the north pole, `dial` degrees round from the front. */
export function point(lean, dial = 0) {
  const s = Math.sin(lean * RAD)
  return [s * Math.cos(dial * RAD), s * Math.sin(dial * RAD), Math.cos(lean * RAD)]
}

/** The lean and dial of a point. At a pole the dial is 0 (it means nothing there). */
export function angles(p) {
  const z = Math.max(-1, Math.min(1, p[2]))
  const lean = Math.acos(z) / RAD
  const dial = Math.hypot(p[0], p[1]) < 1e-9 ? 0 : ((Math.atan2(p[1], p[0]) / RAD) + 360) % 360
  return { lean, dial }
}

/**
 * The unit 1 arrow at `a` degrees on the half circle, as a point. The arrow
 * cos a |0> + sin a |1> sits at lean 2a on the front meridian: every angle
 * doubles, and a negative angle goes round the back (dial 180).
 */
export function fromHalfCircle(a) {
  return [Math.sin(2 * a * RAD), 0, Math.cos(2 * a * RAD)]
}

/** The amplitudes a point stands for: shadow a on |0>, shadow b on |1>, and the phase between them. */
export function amplitudesB(p) {
  const { lean, dial } = angles(p)
  return { a: Math.cos((lean / 2) * RAD), b: Math.sin((lean / 2) * RAD), phase: dial }
}

export function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}

export function unit(v) {
  const n = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / n, v[1] / n, v[2] / n]
}

/** Chance of the + end when `axis` is the question asked. */
export function probAlong(p, axis) {
  return Math.max(0, Math.min(1, (1 + dot(p, unit(axis))) / 2))
}

/** Chance of 0: the pole axis question. */
export function probZeroB(p) {
  return probAlong(p, NORTH)
}

/** The angle between two points, in degrees. */
export function angleBetween(a, b) {
  return Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b))))) / RAD
}

export function samePoint(a, b, tolerance = 1) {
  return angleBetween(a, b) <= tolerance
}

/** Turn a point about `axis` by `angle` degrees (Rodrigues' formula). */
export function rotateAbout(p, axis, angle) {
  const k = unit(axis)
  const c = Math.cos(angle * RAD)
  const s = Math.sin(angle * RAD)
  const kxp = cross(k, p)
  const kd = dot(k, p)
  return [0, 1, 2].map((i) => p[i] * c + kxp[i] * s + k[i] * kd * (1 - c))
}

/** The axis H is a half turn about: halfway between the north pole and the front. */
export const H_AXIS = Object.freeze(unit([1, 0, 1]))

/**
 * Every gate is { axis, angle }. The named gates are half turns (X, Y, Z, H)
 * or part turns about the pole axis (S a quarter, T an eighth); RX, RY and
 * RZ take their angle. Unit 1's "turn by theta" is RY by 2 theta, because
 * every half-circle angle doubles on the globe.
 */
export function gateTurn(gate) {
  switch (gate.kind) {
    case 'X':
      return { axis: FRONT, angle: 180 }
    case 'Y':
      return { axis: EAST, angle: 180 }
    case 'Z':
      return { axis: NORTH, angle: 180 }
    case 'H':
      return { axis: H_AXIS, angle: 180 }
    case 'S':
      return { axis: NORTH, angle: 90 }
    case 'T':
      return { axis: NORTH, angle: 45 }
    case 'RX':
      return { axis: FRONT, angle: gate.theta ?? 0 }
    case 'RY':
      return { axis: EAST, angle: gate.theta ?? 0 }
    case 'RZ':
    case 'PHASE':
      return { axis: NORTH, angle: gate.theta ?? 0 }
    default:
      throw new Error(`Unknown gate ${gate.kind}`)
  }
}

export function applyGateB(p, gate) {
  const { axis, angle } = gateTurn(gate)
  return rotateAbout(p, axis, angle)
}

/** Every point a program visits, the start first and the final point last. */
export function runProgramB(start, gates) {
  const path = [start.slice()]
  for (const g of gates) path.push(applyGateB(path[path.length - 1], g))
  return path
}

/**
 * Where the point is `t` gates into a program, with a fraction of a gate
 * drawn as a partial turn: t = 1.5 is the first gate done and the second
 * half done. This is what an animated turn draws.
 */
export function pointAlong(start, gates, t) {
  const whole = Math.max(0, Math.min(gates.length, Math.floor(t)))
  let p = runProgramB(start, gates.slice(0, whole)).at(-1)
  const frac = t - whole
  if (frac > 0 && whole < gates.length) {
    const { axis, angle } = gateTurn(gates[whole])
    p = rotateAbout(p, axis, angle * frac)
  }
  return p
}

/** The label a chip shows for a gate. */
export function gateLabelB(gate) {
  const sign = (t) => `${t > 0 ? '+' : ''}${t}°`
  switch (gate.kind) {
    case 'RX':
      return `Turn about front ${sign(gate.theta)}`
    case 'RY':
      return `Turn about side ${sign(gate.theta)}`
    case 'RZ':
    case 'PHASE':
      return `Dial ${sign(gate.theta)}`
    default:
      return gate.kind
  }
}

/**
 * Ask the `axis` question of one copy: outcome 0 is the + end, 1 the - end,
 * and the point jumps to the end it answered.
 */
export function measureAlong(p, axis, random = Math.random) {
  const k = unit(axis)
  const outcome = random() < probAlong(p, k) ? 0 : 1
  return { outcome, after: outcome === 0 ? k : k.map((x) => -x) }
}

/** Ask the same question of `shots` fresh copies and count the answers. */
export function sampleAlong(p, axis, shots, random = Math.random) {
  const pr = probAlong(p, axis)
  let plus = 0
  for (let i = 0; i < shots; i++) if (random() < pr) plus++
  return { plus, minus: shots - plus }
}

/** The three questions a machine can be asked, as the chapters name them. */
export const QUESTIONS = Object.freeze([
  { key: 'z', name: 'Up or down', axis: NORTH, plus: '0', minus: '1' },
  { key: 'x', name: 'Front or back', axis: FRONT, plus: '+', minus: '−' },
  { key: 'y', name: 'East or west', axis: EAST, plus: '+i', minus: '−i' },
])
