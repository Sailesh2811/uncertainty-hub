/**
 * Quantum Channel Capacity: the teaching module behind the last lesson of
 * QTM 04, Classical and Quantum Information Theory.
 *
 * Four qubit channels, in the conventions of lib/quantum/densityMatrix.js
 * (and so of the quantum_channels lesson):
 *
 *   depolarizing  replace the state with I/2 with probability p, so the
 *                 Bloch vector shrinks, r → (1 − p) r. As a Pauli channel it
 *                 applies X, Y or Z each with probability p/4.
 *   dephasing     apply Z with probability p: x and y shrink by (1 − 2p).
 *   erasure       with probability ε the qubit is lost and Bob is told so
 *                 (a flag state |e⟩ outside the qubit).
 *   amp_damping   |1⟩ decays to |0⟩ with probability γ: x and y shrink by
 *                 √(1 − γ), z → (1 − γ) z + γ.
 *
 * For each, three numbers, all in bits per use of the channel:
 *
 *   C   classical capacity. holevoCapacity() is χ, the best Holevo quantity
 *       over input ensembles, which is the capacity with product inputs
 *       (Holevo, Schumacher and Westmoreland). For the depolarizing and
 *       dephasing channels (unital qubit channels, King 2002) and the
 *       erasure channel it is the full C. For amplitude damping it is
 *       computed numerically over pairs of pure input states (two states
 *       suffice for this channel; Giovannetti and Fazio 2005).
 *   Q   quantum capacity. Exact for dephasing (1 − h(p)), erasure
 *       (1 − 2ε) and amplitude damping (Giovannetti and Fazio 2005), all
 *       degradable in the range where Q > 0. For the depolarizing channel
 *       only bounds are known: the one-use coherent information (the
 *       hashing bound) from below, and Q = 0 for p ≥ 1/3, where the channel
 *       could be cloned. quantumCapacity() reports which (`exact`).
 *   CE  entanglement-assisted classical capacity (Bennett, Shor, Smolin and
 *       Thapliyal 2002), max I(A:B) over inputs: one letter, always exact.
 *
 * Plus the repeaterless bound for a lossy line (Pirandola, Laurenza,
 * Ottaviani and Banchi 2017), −log₂(1 − η).
 *
 * Every number the chapter, its figures, the lab and the quiz quote comes
 * from here; ChannelCapacityChapter.test.jsx and CapacityLab.test.jsx pin
 * them, and capacity.test.js checks the closed forms against density
 * matrices built by lib/quantum/densityMatrix.js.
 */

// ── entropies, in bits ──────────────────────────────────────────────────────

/** Shannon entropy of a probability list. */
export function shannon(ps) {
  return ps.reduce((s, p) => (p > 1e-15 ? s - p * Math.log2(p) : s), 0)
}

/** h(p) = −p log₂ p − (1 − p) log₂(1 − p). */
export const h = (p) => shannon([p, 1 - p])

/** Entropy of a qubit state with Bloch vector length r: h((1 − r)/2). */
export const blochEntropy = (r) => h((1 - Math.min(1, r)) / 2)

// ── classical channels ──────────────────────────────────────────────────────

/** Capacity of a binary symmetric channel that flips with probability f. */
export const bscCapacity = (f) => 1 - h(f)

/** Mutual information of a binary symmetric channel with input P(1) = q. */
export function bscMutual(f, q) {
  const y1 = q * (1 - f) + (1 - q) * f
  return h(y1) - h(f)
}

// ── the four channels ───────────────────────────────────────────────────────

export const CHANNELS = {
  depolarizing: { label: 'Depolarising', symbol: 'p', name: 'p' },
  dephasing: { label: 'Dephasing', symbol: 'p', name: 'p' },
  erasure: { label: 'Erasure', symbol: 'ε', name: 'epsilon' },
  amp_damping: { label: 'Amplitude damping', symbol: 'γ', name: 'gamma' },
}

export const CHANNEL_IDS = Object.keys(CHANNELS)

/** The Bloch vector a channel returns (erasure is not a qubit map: null). */
export function blochOut(channel, p, { x, y, z }) {
  switch (channel) {
    case 'depolarizing':
      return { x: (1 - p) * x, y: (1 - p) * y, z: (1 - p) * z }
    case 'dephasing':
      return { x: (1 - 2 * p) * x, y: (1 - 2 * p) * y, z }
    case 'amp_damping': {
      const s = Math.sqrt(1 - p)
      return { x: s * x, y: s * y, z: (1 - p) * z + p }
    }
    default:
      return null
  }
}

const len = (r) => Math.hypot(r.x, r.y, r.z)

/** A pure state in the x-z plane at polar angle θ from |0⟩. */
export const onCircle = (theta) => ({ x: Math.sin(theta), y: 0, z: Math.cos(theta) })

/**
 * The Holevo quantity of the outputs, χ = S(Σ wᵢ N(ρᵢ)) − Σ wᵢ S(N(ρᵢ)), for
 * an input ensemble [{ w, r }] of Bloch vectors. Erasure: the flag tells Bob
 * which outcome he has, so χ = (1 − ε) χ of the noiseless outputs.
 */
export function holevoOf(channel, p, ensemble) {
  const total = ensemble.reduce((s, e) => s + e.w, 0)
  const ws = ensemble.map((e) => e.w / total)
  if (channel === 'erasure') {
    const avg = ensemble.reduce((a, e, i) => ({ x: a.x + ws[i] * e.r.x, y: a.y + ws[i] * e.r.y, z: a.z + ws[i] * e.r.z }), { x: 0, y: 0, z: 0 })
    const chi0 = blochEntropy(len(avg)) - ensemble.reduce((s, e, i) => s + ws[i] * blochEntropy(len(e.r)), 0)
    return (1 - p) * chi0
  }
  const outs = ensemble.map((e) => blochOut(channel, p, e.r))
  const avg = outs.reduce((a, r, i) => ({ x: a.x + ws[i] * r.x, y: a.y + ws[i] * r.y, z: a.z + ws[i] * r.z }), { x: 0, y: 0, z: 0 })
  return blochEntropy(len(avg)) - outs.reduce((s, r, i) => s + ws[i] * blochEntropy(len(r)), 0)
}

/** The basis ensemble: |0⟩ and |1⟩ with equal weight. */
export const BASIS_PAIR = [{ w: 0.5, r: { x: 0, y: 0, z: 1 } }, { w: 0.5, r: { x: 0, y: 0, z: -1 } }]

/**
 * The best χ over ensembles of two pure states in the x-z plane, with any
 * angles and weight: a coarse grid, then a shrinking coordinate search.
 * Returns { chi, theta1, theta2, w }.
 */
export function bestPairHolevo(channel, p) {
  const f = (a, b, w) => holevoOf(channel, p, [{ w, r: onCircle(a) }, { w: 1 - w, r: onCircle(b) }])
  let best = { chi: -1, a: 0, b: Math.PI, w: 0.5 }
  const N = 36
  for (let i = 0; i <= N; i += 1) {
    for (let j = 0; j <= N; j += 1) {
      for (let k = 1; k < 10; k += 1) {
        const a = (Math.PI * i) / N
        const b = -(Math.PI * j) / N
        const w = k / 10
        const v = f(a, b, w)
        if (v > best.chi) best = { chi: v, a, b, w }
      }
    }
  }
  let step = Math.PI / N
  let wStep = 0.1
  while (step > 1e-7) {
    let moved = false
    for (const [da, db, dw] of [[step, 0, 0], [-step, 0, 0], [0, step, 0], [0, -step, 0], [0, 0, wStep], [0, 0, -wStep]]) {
      const a = best.a + da
      const b = best.b + db
      const w = Math.min(1 - 1e-9, Math.max(1e-9, best.w + dw))
      const v = f(a, b, w)
      if (v > best.chi + 1e-15) {
        best = { chi: v, a, b, w }
        moved = true
      }
    }
    if (!moved) {
      step /= 2
      wStep /= 2
    }
  }
  return { chi: best.chi, theta1: best.a, theta2: best.b, w: best.w }
}

/**
 * χ of the symmetric pair (±sin θ, 0, cos θ) with equal weights. For
 * amplitude damping the best two-state code has this shape (the full search
 * above finds it; capacity.test.js checks the two agree), so χ needs only a
 * one-dimensional search over θ.
 */
export const symmetricPairHolevo = (channel, p, theta) => holevoOf(channel, p, [
  { w: 0.5, r: { x: Math.sin(theta), y: 0, z: Math.cos(theta) } },
  { w: 0.5, r: { x: -Math.sin(theta), y: 0, z: Math.cos(theta) } },
])

const memo = new Map()

/** The best symmetric pair for amplitude damping: { chi, theta }. */
export function dampingHolevo(gamma) {
  const key = gamma.toFixed(9)
  if (!memo.has(key)) {
    const r = maxOn01((u) => symmetricPairHolevo('amp_damping', gamma, u * Math.PI))
    memo.set(key, { chi: r.value, theta: r.x * Math.PI })
  }
  return memo.get(key)
}

/** χ, the classical capacity with product inputs (see the header). */
export function holevoCapacity(channel, p) {
  switch (channel) {
    case 'depolarizing':
      // Basis states come out with eigenvalues p/2 and 1 − p/2; the average is I/2.
      return 1 - h(p / 2)
    case 'dephasing':
      // Z-basis states pass untouched.
      return 1
    case 'erasure':
      return 1 - p
    case 'amp_damping':
      return dampingHolevo(p).chi
    default:
      return NaN
  }
}

// ── quantum capacity ────────────────────────────────────────────────────────

/** The Pauli probabilities of the depolarizing channel: I, X, Y, Z. */
export const depolarizingPaulis = (p) => [1 - (3 * p) / 4, p / 4, p / 4, p / 4]

/** One-use coherent information of a Pauli channel with a maximally mixed input. */
export const hashingBound = (paulis) => 1 - shannon(paulis)

/** Maximise f on [0, 1] (unimodal), by golden-section search. */
function maxOn01(f) {
  let a = 0
  let b = 1
  const g = (Math.sqrt(5) - 1) / 2
  let c = b - g * (b - a)
  let d = a + g * (b - a)
  for (let i = 0; i < 80; i += 1) {
    if (f(c) > f(d)) b = d
    else a = c
    c = b - g * (b - a)
    d = a + g * (b - a)
  }
  const x = (a + b) / 2
  return { x, value: f(x) }
}

/**
 * Amplitude damping fed a state with excited population q: the output has
 * S(B) = h((1 − γ) q), and the environment holds the lost photon, S(E) = h(γ q).
 */
export const dampingCoherent = (gamma, q) => h((1 - gamma) * q) - h(gamma * q)

/** The excited population that maximises the coherent information, and the value. */
export function dampingQ(gamma) {
  if (gamma >= 0.5) return { q: NaN, value: 0 }
  const r = maxOn01((q) => dampingCoherent(gamma, q))
  return { q: r.x, value: Math.max(0, r.value) }
}

/** Erasure fed a state of entropy S: I_c = S(B) − S(E) = (1 − 2ε) S. */
export function erasureEntropies(eps, S = 1) {
  const SB = h(eps) + (1 - eps) * S
  const SE = h(eps) + eps * S
  return { SB, SE, Ic: SB - SE }
}

/** The depolarizing p above which the channel is antidegradable: Q = 0. */
export const DEPOLARIZING_CLONING_P = 1 / 3

/** Where the hashing bound for the depolarizing channel reaches zero. */
export function hashingZero() {
  let a = 0.1
  let b = 0.3
  for (let i = 0; i < 80; i += 1) {
    const m = (a + b) / 2
    if (hashingBound(depolarizingPaulis(m)) > 0) a = m
    else b = m
  }
  return (a + b) / 2
}

/**
 * Q in bits per use, with `exact` false where the number is only a lower
 * bound (the depolarizing channel between the hashing zero and p = 1/3).
 */
export function quantumCapacity(channel, p) {
  switch (channel) {
    case 'depolarizing': {
      if (p >= DEPOLARIZING_CLONING_P) return { value: 0, exact: true }
      return { value: Math.max(0, hashingBound(depolarizingPaulis(p))), exact: p === 0 }
    }
    case 'dephasing':
      return { value: 1 - h(p), exact: true }
    case 'erasure':
      return { value: Math.max(0, 1 - 2 * p), exact: true }
    case 'amp_damping':
      return { value: dampingQ(p).value, exact: true }
    default:
      return { value: NaN, exact: false }
  }
}

// ── entanglement-assisted ───────────────────────────────────────────────────

/** C_E = max I(A:B) over inputs, in bits per use. */
export function assistedCapacity(channel, p) {
  switch (channel) {
    case 'depolarizing':
      return 2 - shannon(depolarizingPaulis(p))
    case 'dephasing':
      return 2 - h(p)
    case 'erasure':
      return 2 * (1 - p)
    case 'amp_damping':
      return maxOn01((q) => h(q) + h((1 - p) * q) - h(p * q)).value
    default:
      return NaN
  }
}

/** All three numbers for one channel and strength. */
export function capacities(channel, p) {
  const Q = quantumCapacity(channel, p)
  return { C: holevoCapacity(channel, p), Q: Q.value, Qexact: Q.exact, CE: assistedCapacity(channel, p) }
}

// ── loss ────────────────────────────────────────────────────────────────────

export const FIBRE_DB_PER_KM = 0.2

/** Transmission of a fibre of length km: 10^(−dB/10). */
export const transmission = (km, dbPerKm = FIBRE_DB_PER_KM) => 10 ** (-(dbPerKm * km) / 10)

/**
 * The repeaterless bound, −log₂(1 − η) bits per use. log1p keeps it right
 * when η is tiny and 1 − η would round to 1.
 */
export const plob = (eta) => -Math.log1p(-eta) / Math.LN2

/** For small η the bound is about 1.44 η: η / ln 2. */
export const plobSmall = (eta) => eta / Math.LN2
