/**
 * The Deutsch-Jozsa problem, written down once.
 *
 * Ten figures in chapter 9 need to agree about what an oracle is, which
 * functions are legal, what the sign pattern after one query looks like, and
 * what a classical algorithm would have to pay. A figure that used a different
 * oracle table from the one in the prose would be teaching a different problem
 * while looking correct, so the table lives here and every figure imports it.
 *
 * Two ways of computing the same thing live side by side, on purpose.
 *
 * `stepsFor` gives a circuit the project's own simulator can run, which is how
 * most figures get their numbers: a reader who rebuilds that circuit in the
 * sandbox gets the same answer. But a circuit can only express an oracle
 * somebody has written gates for, and part 08 needs a function that is neither
 * constant nor balanced, which is exactly the case nobody writes a neat gate
 * sequence for.
 *
 * So `outcome` computes the same distribution straight from the truth table.
 * After the input Hadamards the register is an equal sum over every x, the
 * oracle writes f(x) into the sign of each term, and the closing Hadamards
 * turn that sign pattern into
 *
 *     amp(y) = (1 / 2^n) * sum over x of (-1)^(f(x) + x.y)
 *
 * which is a Walsh-Hadamard transform and needs no gate model at all. The two
 * routes are asserted to agree in the chapter test, on every oracle that has
 * both. That agreement is worth having twice over: it checks the analytic
 * shortcut against the engine, and it checks that the gate sequences in this
 * file really do implement the truth tables written next to them.
 *
 * Bit order is the engine's, as everywhere in the intermediate track: qubit q
 * is bit q of the index, so qubit 0 is the rightmost character of a label.
 * Inputs are q0 to q(n-1) and the kickback target is qn, which is the register
 * layout the lesson lab already uses.
 */

/** Parity of the bitwise AND, which is the x.y in the transform above. */
export function dot(x, y) {
  let v = x & y
  let p = 0
  while (v) { p ^= v & 1; v >>= 1 }
  return p
}

/** Parity of a whole integer's bits. */
export function parity(x) {
  let v = x
  let p = 0
  while (v) { p ^= v & 1; v >>= 1 }
  return p
}

/**
 * The oracles the chapter uses.
 *
 * `f` is the truth table, and it is the definition. `steps` is a gate sequence
 * implementing it, in the compact form registerMath.circuitOf takes, and is
 * null where no small one exists. `kind` is what the algorithm is being asked
 * to discover, with 'neither' reserved for part 08's illegal case.
 */
export const ORACLES = [
  {
    id: 'constant_0',
    label: 'Constant 0',
    kind: 'constant',
    formula: 'f(x) = 0',
    detail: 'Returns 0 for every input. The oracle applies no gates at all.',
    f: () => 0,
    steps: () => [],
  },
  {
    id: 'constant_1',
    label: 'Constant 1',
    kind: 'constant',
    formula: 'f(x) = 1',
    detail: 'Returns 1 for every input. It flips the target on every branch, which is a global phase and so cannot be seen.',
    f: () => 1,
    steps: (n) => [['X', n]],
  },
  {
    id: 'balanced_first',
    label: 'Balanced, first bit',
    kind: 'balanced',
    formula: 'f(x) = x0',
    detail: 'Returns the first input bit. Half the inputs give 0 and half give 1, whatever n is.',
    f: (x) => x & 1,
    steps: (n) => [['CX', [n], [0]]],
  },
  {
    id: 'balanced_second',
    label: 'Balanced, second bit',
    kind: 'balanced',
    formula: 'f(x) = x1',
    detail: 'Balanced in the same way, but it depends on a different bit. The measured register says which.',
    minInputs: 2,
    f: (x) => (x >> 1) & 1,
    steps: (n) => [['CX', [n], [1]]],
  },
  {
    id: 'balanced_parity',
    label: 'Balanced, parity',
    kind: 'balanced',
    formula: 'f(x) = x0 + x1 + ... mod 2',
    detail: 'Returns 1 when an odd number of input bits are 1. Every input bit matters, and the measured register says so.',
    f: (x) => parity(x),
    steps: (n) => Array.from({ length: n }, (_, q) => ['CX', [n], [q]]),
  },
  {
    id: 'neither',
    label: 'Neither, one input',
    kind: 'neither',
    formula: 'f(x) = 1 at x = 0, else 0',
    detail: 'Returns 1 on a single input and 0 on all the rest. Neither constant nor balanced, so it breaks the promise the algorithm rests on.',
    minInputs: 2,
    illegal: true,
    f: (x) => (x === 0 ? 1 : 0),
    steps: null,
  },
  {
    id: 'neither_quarter',
    label: 'Neither, a quarter',
    kind: 'neither',
    formula: 'f(x) = 1 when x < 2, else 0',
    detail: 'Returns 1 on a quarter of the inputs at n = 3. Nearer to balanced than the last one, and the verdict degrades smoothly rather than flipping.',
    minInputs: 3,
    illegal: true,
    f: (x) => (x < 2 ? 1 : 0),
    steps: null,
  },
]

/** The oracles that make sense at a given input count. */
export const oraclesFor = (n) => ORACLES.filter((o) => (o.minInputs ?? 1) <= n)

/** Look one up, falling back to the first legal one. */
export const oracleById = (id) => ORACLES.find((o) => o.id === id) ?? ORACLES[0]

/** Every input, with the value f gives it. */
export const truthTable = (oracle, n) =>
  Array.from({ length: 2 ** n }, (_, x) => ({ x, fx: oracle.f(x, n) }))

/** How many inputs return 1. Balanced means exactly half. */
export const onesCount = (oracle, n) =>
  truthTable(oracle, n).reduce((total, row) => total + row.fx, 0)

/** What the function actually is, computed rather than trusted. */
export function classify(oracle, n) {
  const ones = onesCount(oracle, n)
  if (ones === 0 || ones === 2 ** n) return 'constant'
  if (ones === 2 ** (n - 1)) return 'balanced'
  return 'neither'
}

/**
 * The signs the oracle writes onto the inputs, before the closing Hadamards.
 *
 * Every input still carries the same size of amplitude and only the signs have
 * changed. This is the state part 05 is about, and drawing it is what lets the
 * chapter say the query happened over every input at once without hand waving.
 */
export const signPattern = (oracle, n) =>
  Array.from({ length: 2 ** n }, (_, x) => (oracle.f(x, n) ? -1 : 1))

/**
 * The distribution over the input register at the end, from the truth table
 * alone. One entry per basis state, with its signed amplitude.
 */
export function outcome(oracle, n) {
  const size = 2 ** n
  const signs = signPattern(oracle, n)
  return Array.from({ length: size }, (_, y) => {
    let total = 0
    for (let x = 0; x < size; x += 1) total += signs[x] * (dot(x, y) ? -1 : 1)
    const amp = total / size
    return { y, amp, prob: amp * amp }
  })
}

/** The chance the register reads all zeros, which is the verdict. */
export const allZeroProb = (oracle, n) => outcome(oracle, n)[0].prob

/**
 * The circuit, in the compact form registerMath.circuitOf takes.
 *
 * X then H on the target puts it in |−⟩, which is what turns the oracle's
 * write into a sign. Null for an oracle with no gate sequence.
 */
export function stepsFor(oracle, n) {
  const body = oracle.steps?.(n)
  if (!body) return null
  const inputs = Array.from({ length: n }, (_, q) => q)
  return [
    ['X', n],
    ...inputs.map((q) => ['H', q]),
    ['H', n],
    ...body,
    ...inputs.map((q) => ['H', q]),
  ]
}

/* ── What it would cost classically ──────────────────────────────────────── */

/**
 * Queries a deterministic classical algorithm needs in the worst case.
 *
 * Exactly half the inputs can come back identical and the function still be
 * balanced, so nothing is settled until one more than half have been checked.
 * One past half is 2^(n-1) + 1, and that is a lower bound as well as an upper
 * one: no cleverer classical algorithm exists.
 */
export const classicalWorst = (n) => 2 ** (n - 1) + 1

/** And in the best case: two answers that disagree settle it at once. */
export const classicalBest = () => 2

/**
 * The chance a randomized classical algorithm is wrong after k distinct
 * queries that all came back the same.
 *
 * It guesses constant, and it is wrong only if the function was balanced and
 * all k inputs happened to land on the same side. There are two sides, so the
 * probability is 2 * C(2^(n-1), k) / C(2^n, k). That is close to 2^(1-k) and,
 * which is the part that matters, it does not depend on n. Part 09 is built on
 * this number.
 */
export function randomizedError(k, n) {
  const size = 2 ** n
  const half = size / 2
  if (k > half) return 0
  let ratio = 1
  for (let i = 0; i < k; i += 1) ratio *= (half - i) / (size - i)
  return Math.min(1, 2 * ratio)
}

/** The fewest queries that push the error below a target, at large n. */
export function randomizedQueries(epsilon, n = 24) {
  for (let k = 1; k <= 64; k += 1) {
    if (randomizedError(k, n) <= epsilon) return k
  }
  return null
}
