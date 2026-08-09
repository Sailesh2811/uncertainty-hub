// Grover's algorithm as a scrubbable timeline over any register size.
//
// The lab this feeds was hardwired to N = 4 with exactly one iteration. At that
// size one iteration is *exact*, so the reader saw a 100% hit every time and
// came away believing Grover is deterministic and needs a single pass. Both are
// wrong, and both only become visible once N and the iteration count can move:
// the success probability is sin²((2k+1)·asin(1/√N)), which peaks near
// (π/4)·√N and then falls again if you keep going.

/** Reflect every amplitude about the mean — the diffusion operator, verbatim. */
function reflectAboutMean(amplitudes) {
  const mean = amplitudes.reduce((sum, a) => sum + a, 0) / amplitudes.length
  return { mean, next: amplitudes.map(a => 2 * mean - a) }
}

/** Flip the sign of the marked amplitude — the oracle, verbatim. */
function markTarget(amplitudes, target) {
  return amplitudes.map((a, i) => (i === target ? -a : a))
}

/**
 * Iterations that maximise the hit probability: floor((π/4)·√N).
 *
 * Floor, not round — at N = 4 the exact optimum is 1.57 iterations and you can
 * only do whole ones, so 1 is right and 2 overshoots all the way back down to
 * 25%.
 */
export function optimalIterations(n) {
  const N = 2 ** n
  return Math.max(1, Math.floor((Math.PI / 4) * Math.sqrt(N)))
}

/**
 * Every half-step of the algorithm, in order:
 *   step 0        — equal superposition
 *   step 2k+1     — after the oracle of iteration k+1
 *   step 2k+2     — after the diffusion of iteration k+1
 */
export function groverTimeline(n, target, iterations) {
  const N = 2 ** n
  let amplitudes = Array.from({ length: N }, () => 1 / Math.sqrt(N))

  const steps = [{
    kind: 'superposition',
    iteration: 0,
    title: 'Equal superposition',
    subtitle: `Hadamards give all ${N} candidates the same amplitude, 1/√${N}.`,
    amplitudes,
    mean: amplitudes[0],
    oracleActive: false,
  }]

  for (let k = 1; k <= iterations; k += 1) {
    amplitudes = markTarget(amplitudes, target)
    steps.push({
      kind: 'oracle',
      iteration: k,
      title: `Oracle, iteration ${k}`,
      subtitle: 'The marked amplitude changes sign. No probability has moved yet.',
      amplitudes,
      mean: amplitudes.reduce((sum, a) => sum + a, 0) / N,
      oracleActive: true,
    })

    const { mean, next } = reflectAboutMean(amplitudes)
    amplitudes = next
    steps.push({
      kind: 'diffusion',
      iteration: k,
      title: `Diffusion, iteration ${k}`,
      subtitle: 'Every amplitude reflects about the mean. The one below it climbs furthest.',
      amplitudes,
      mean,
      oracleActive: false,
    })
  }

  return steps
}

/** Hit probability after each completed iteration, for the over-rotation curve. */
export function successCurve(n, maxIterations) {
  const N = 2 ** n
  const angle = Math.asin(1 / Math.sqrt(N))
  return Array.from({ length: maxIterations + 1 }, (_, k) => ({
    k,
    p: Math.sin((2 * k + 1) * angle) ** 2,
  }))
}

/** The circuit for one iteration, as a diagram rather than a runnable list. */
export function iterationOutline(n) {
  return [
    ...Array.from({ length: n }, (_, q) => ({ gate: 'H', target: q, label: 'H' })),
    { gate: 'CZ', control: 0, target: n - 1, label: 'Oracle' },
    ...Array.from({ length: n }, (_, q) => ({ gate: 'H', target: q, label: 'H' })),
    ...Array.from({ length: n }, (_, q) => ({ gate: 'X', target: q, label: 'X' })),
    { gate: 'CZ', control: 0, target: n - 1, label: 'CZ' },
    ...Array.from({ length: n }, (_, q) => ({ gate: 'X', target: q, label: 'X' })),
    ...Array.from({ length: n }, (_, q) => ({ gate: 'H', target: q, label: 'H' })),
  ]
}
