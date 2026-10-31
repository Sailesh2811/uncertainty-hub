/**
 * Shannon entropy: the teaching module behind the first lesson of QTM 04,
 * Classical and Quantum Information Theory.
 *
 * Everything is in bits (log base 2). A distribution is an array of
 * probabilities; a joint distribution of X and Y is a table with one row per
 * value of X and one column per value of Y. A term with p = 0 contributes 0,
 * the limit of p log p as p goes to 0.
 *
 * Every number the chapter, its figures, the lab and the quiz quote comes
 * from here, and ShannonEntropyChapter.test.jsx / EntropySourceLab.test.jsx
 * pin them.
 */

const EPS = 1e-12

export const log2 = (x) => Math.log(x) / Math.LN2
export const sum = (xs) => xs.reduce((s, x) => s + x, 0)

/** Scale non-negative weights to add to 1. All zero gives uniform. */
export function normalise(weights) {
  const w = weights.map((x) => Math.max(0, x))
  const s = sum(w)
  if (s <= EPS) return w.map(() => 1 / w.length)
  return w.map((x) => x / s)
}

// ── surprise and entropy ────────────────────────────────────────────────────

/** The surprise of an outcome of probability p, in bits: −log₂ p. */
export const surprise = (p) => (p <= 0 ? Infinity : -log2(p))

/** H(p) = −Σ p log₂ p, in bits. */
export function entropy(ps) {
  return sum(ps.map((p) => (p > EPS ? -p * log2(p) : 0)))
}

/** The binary entropy h(p) = −p log₂ p − (1 − p) log₂ (1 − p). */
export const binaryEntropy = (p) => entropy([p, 1 - p])

/** The presets the figures and the lab share. */
export const SOURCES = {
  fair: { label: 'Fair four', p: [0.25, 0.25, 0.25, 0.25] },
  dyadic: { label: 'Halves', p: [0.5, 0.25, 0.125, 0.125] },
  skewed: { label: 'Skewed', p: [0.7, 0.1, 0.1, 0.1] },
  certain: { label: 'Certain', p: [1, 0, 0, 0] },
}

export const SYMBOLS = ['a', 'b', 'c', 'd']

// ── questions: the Huffman tree ─────────────────────────────────────────────

/**
 * The best yes or no question tree for a distribution (Huffman, 1952).
 * Repeatedly merge the two least likely groups; each merge is one question.
 * Ties break toward the lower index, so the tree is the same on every run.
 * Returns the root node: a leaf is { symbol, p }, an inner node { p, yes, no }.
 */
export function huffmanTree(ps) {
  let nodes = ps.map((p, i) => ({ symbol: i, p, order: i })).filter((n) => n.p > EPS)
  if (nodes.length === 0) return null
  if (nodes.length === 1) return nodes[0]
  let next = ps.length
  while (nodes.length > 1) {
    nodes.sort((a, b) => a.p - b.p || a.order - b.order)
    const [a, b] = nodes
    nodes = [{ p: a.p + b.p, yes: a, no: b, order: next }, ...nodes.slice(2)]
    next += 1
  }
  return nodes[0]
}

/** Each symbol's code: the yes (1) and no (0) answers from the root. */
export function huffmanCodes(ps) {
  const codes = ps.map(() => null)
  const root = huffmanTree(ps)
  if (!root) return codes
  if (root.symbol != null) {
    codes[root.symbol] = ''
    return codes
  }
  const walk = (n, prefix) => {
    if (n.symbol != null) codes[n.symbol] = prefix
    else {
      walk(n.yes, `${prefix}1`)
      walk(n.no, `${prefix}0`)
    }
  }
  walk(root, '')
  return codes
}

/** The number of questions each symbol needs: its code length. */
export const huffmanLengths = (ps) => huffmanCodes(ps).map((c) => (c == null ? 0 : c.length))

/** The average number of questions, Σ p ℓ. */
export function averageQuestions(ps) {
  const lengths = huffmanLengths(ps)
  return sum(ps.map((p, i) => p * lengths[i]))
}

// ── two variables ───────────────────────────────────────────────────────────

/** Marginals of a joint table: rows give X, columns give Y. */
export function marginals(table) {
  const x = table.map((row) => sum(row))
  const y = table[0].map((_, j) => sum(table.map((row) => row[j])))
  return { x, y }
}

export const jointEntropy = (table) => entropy(table.flat())

/** H(X | Y) = H(X, Y) − H(Y). */
export function conditionalEntropy(table) {
  return jointEntropy(table) - entropy(marginals(table).y)
}

/** H(Y | X) = H(X, Y) − H(X). */
export function conditionalEntropyYX(table) {
  return jointEntropy(table) - entropy(marginals(table).x)
}

/** I(X:Y) = H(X) + H(Y) − H(X, Y). */
export function mutualInformation(table) {
  const { x, y } = marginals(table)
  return entropy(x) + entropy(y) - jointEntropy(table)
}

/** All five numbers of a joint table at once. */
export function infoSummary(table) {
  const { x, y } = marginals(table)
  const hx = entropy(x)
  const hy = entropy(y)
  const hxy = jointEntropy(table)
  return { hx, hy, hxy, hxGivenY: hxy - hy, hyGivenX: hxy - hx, mutual: hx + hy - hxy }
}

/** A fair bit X sent through a channel that flips it with probability ε. */
export const noisyCopy = (eps) => [[(1 - eps) / 2, eps / 2], [eps / 2, (1 - eps) / 2]]

/** The joint table of two independent variables. */
export const productTable = (px, py) => px.map((a) => py.map((b) => a * b))

export const JOINTS = {
  independent: { label: 'Independent', table: productTable([0.5, 0.5], [0.5, 0.5]) },
  copy: { label: 'Copy', table: [[0.5, 0], [0, 0.5]] },
  noisy: { label: 'Noisy copy', table: noisyCopy(0.1) },
  weather: { label: 'Weather', table: [[0.4, 0.1], [0.1, 0.4]] },
}

// ── relative entropy ────────────────────────────────────────────────────────

/** D(p ‖ q) = Σ p log₂ (p/q). Infinite when q = 0 where p > 0. */
export function relativeEntropy(p, q) {
  let d = 0
  for (let i = 0; i < p.length; i += 1) {
    if (p[i] <= EPS) continue
    if (q[i] <= EPS) return Infinity
    d += p[i] * log2(p[i] / q[i])
  }
  return d
}

/** The average number of questions when the tree was built for q but the source is p. */
export function crossEntropy(p, q) {
  return entropy(p) + relativeEntropy(p, q)
}

/** I(X:Y) as a relative entropy: D(p(x, y) ‖ p(x) p(y)). */
export function mutualAsRelative(table) {
  const { x, y } = marginals(table)
  return relativeEntropy(table.flat(), productTable(x, y).flat())
}

// ── a qubit's measurement outcomes ──────────────────────────────────────────

/** The entropy of the outcome of measuring cos(θ/2)|0⟩ + sin(θ/2)|1⟩ in Z. */
export const qubitOutcomeEntropy = (theta) => binaryEntropy(Math.cos(theta / 2) ** 2)

// ── data processing ─────────────────────────────────────────────────────────

/** Two flips in a row with probabilities a and b: one flip of probability a(1 − b) + b(1 − a). */
export const compose = (a, b) => a * (1 - b) + b * (1 - a)

/**
 * A fair bit X goes through a flip of probability e1 to give Y, and Y through
 * a flip of probability e2 to give Z. I(X:Z) can never exceed I(X:Y).
 */
export function processingChain(e1, e2) {
  return {
    ixy: 1 - binaryEntropy(e1),
    ixz: 1 - binaryEntropy(compose(e1, e2)),
  }
}

// ── text ────────────────────────────────────────────────────────────────────

/** Counts of the letters a to z in a text, ignoring case and anything else. */
export function letterCounts(text) {
  const counts = {}
  for (const ch of text.toLowerCase()) {
    if (ch >= 'a' && ch <= 'z') counts[ch] = (counts[ch] || 0) + 1
  }
  return counts
}

/** The entropy of the letter frequencies of a text, in bits per letter. */
export function textEntropy(text) {
  const counts = Object.values(letterCounts(text))
  const n = sum(counts)
  if (n === 0) return { letters: 0, distinct: 0, entropy: 0, ceiling: 0 }
  return {
    letters: n,
    distinct: counts.length,
    entropy: entropy(counts.map((c) => c / n)),
    ceiling: log2(counts.length),
  }
}

export const TEXTS = {
  english: {
    label: 'English',
    text: 'Information is the resolution of uncertainty. A message tells you something only when you could not have guessed it in advance. Claude Shannon turned this idea into a number in 1948, and every phone, modem and hard drive built since then is designed around it.',
  },
  alternating: { label: 'abab', text: 'abababababababababababababababababababab' },
  vowels: { label: 'Vowels', text: 'aeiouaeiouaeiouaeiouaeiouaeiouaeiouaeiou' },
}
