// The numbers behind Q-Path chapter 1, kept apart from the widgets so a test
// can hold them.
//
// The chapter draws a qubit as an arrow on a half circle: angle phi in
// degrees, 0 pointing right (|0>) and 90 pointing up (|1>). The arrow is the
// state cos(phi)|0> + sin(phi)|1> with real amplitudes, which is exact for
// every real state. Angles are kept in (-90, 90] because an arrow and its
// opposite are the same physical state (a global sign), so the half circle is
// every real state exactly once.

const RAD = Math.PI / 180

/** Fold any angle into (-90, 90], the one representative of each state. */
export function normalize(phi) {
  let a = ((phi % 180) + 180) % 180 // [0, 180)
  if (a > 90) a -= 180
  if (a === -90) a = 90
  return a
}

/** The two shadows (amplitudes) of the arrow on the |0> and |1> axes. */
export function amplitudes(phi) {
  return { a: Math.cos(phi * RAD), b: Math.sin(phi * RAD) }
}

/** Chance of reading 0, the squared shadow on the |0> axis. */
export function probZero(phi) {
  const { a } = amplitudes(phi)
  return a * a
}

export function probOne(phi) {
  return 1 - probZero(phi)
}

/**
 * The Hadamard gate on a real state is a reflection in the line at 22.5
 * degrees: phi goes to 45 - phi. It sends |0> to |+> (45), |1> to |-> (-45)
 * and back again.
 */
export const MIRROR_ANGLE = 22.5
export function applyH(phi) {
  return normalize(2 * MIRROR_ANGLE - phi)
}

/** One measurement: the answer, and where the arrow points afterwards. */
export function measure(phi, random = Math.random) {
  const outcome = random() < probZero(phi) ? 0 : 1
  return { outcome, after: outcome === 0 ? 0 : 90 }
}

/** Measure `shots` fresh copies of the same arrow and count the answers. */
export function sample(phi, shots, random = Math.random) {
  const p0 = probZero(phi)
  let zeros = 0
  for (let i = 0; i < shots; i++) if (random() < p0) zeros++
  return { zeros, ones: shots - zeros }
}

/** Every pattern n switches can make, as strings like '010'. */
export function bitPatterns(n) {
  return Array.from({ length: 2 ** n }, (_, i) => i.toString(2).padStart(n, '0'))
}

/* ── Chapter 2: gates ───────────────────────────────────── */

/**
 * X swaps the two shadows: cos|0> + sin|1> becomes sin|0> + cos|1>, which is
 * the reflection in the line at 45 degrees. On |0> and |1> it is the bit flip.
 */
export const X_MIRROR_ANGLE = 45
export function applyX(phi) {
  return normalize(2 * X_MIRROR_ANGLE - phi)
}

/**
 * Z flips the sign of the |1> shadow, the reflection in the |0> axis. It
 * leaves |0> alone and sends |1> to minus |1>, the same state, so it moves no
 * measurement odds: that is the whole point of the step that introduces it.
 */
export const Z_MIRROR_ANGLE = 0
export function applyZ(phi) {
  return normalize(-phi)
}

/** A rotation by theta degrees (the RY gate on a real state). */
export function rotate(phi, theta) {
  return normalize(phi + theta)
}

/**
 * A gate is { kind: 'X' | 'Z' | 'H' | 'RY', theta? }. One name for the chip
 * the strip draws and one rule for the arrow, so a program is a list of these.
 */
export function applyGate(phi, gate) {
  switch (gate.kind) {
    case 'X':
      return applyX(phi)
    case 'Z':
      return applyZ(phi)
    case 'H':
      return applyH(phi)
    case 'RY':
      return rotate(phi, gate.theta ?? 0)
    default:
      throw new Error(`Unknown gate ${gate.kind}`)
  }
}

/** Every angle a program visits, the start first and the final arrow last. */
export function runProgram(start, gates) {
  const path = [normalize(start)]
  for (const g of gates) path.push(applyGate(path[path.length - 1], g))
  return path
}

/** The label a chip shows for a gate. */
export function gateLabel(gate) {
  return gate.kind === 'RY' ? `Turn ${gate.theta > 0 ? '+' : ''}${gate.theta}°` : gate.kind
}

/** Two angles name the same arrow (the half circle has no seam at 90). */
export function sameArrow(a, b, tolerance = 0.5) {
  const d = Math.abs(normalize(a) - normalize(b))
  return d <= tolerance || Math.abs(d - 180) <= tolerance
}

/* ── Chapter 3: the pieces H sends to each answer ───────── */

/**
 * H sends each shadow of the arrow to both answers: the |0> shadow a goes to
 * |0> as +a/√2 and to |1> as +a/√2; the |1> shadow b goes to |0> as +b/√2
 * and to |1> as −b/√2. The sum of the two pieces at each answer is that
 * answer's amplitude after H, so this is applyH written as two paths.
 */
export function hPieces(phi) {
  const { a, b } = amplitudes(phi)
  const r = Math.SQRT1_2
  return {
    to0: { fromZero: a * r, fromOne: b * r, sum: (a + b) * r },
    to1: { fromZero: a * r, fromOne: -b * r, sum: (a - b) * r },
  }
}

/** The chance of 0 after H, a turn by theta, H, from |0>: the fringe, cos squared theta. */
export function fringe(theta) {
  return probZero(runProgram(0, [{ kind: 'H' }, { kind: 'RY', theta }, { kind: 'H' }]).at(-1))
}
