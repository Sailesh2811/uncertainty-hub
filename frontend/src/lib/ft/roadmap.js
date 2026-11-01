/**
 * NISQ Processors and the Roadmap: the numbers behind the last lesson of
 * QTM 10.5 (AICTE: "Current status: NISQ processors, quantum advantage
 * claims, roadmap").
 *
 * Four small models, each labelled as a model in the chapter:
 *
 *  - Error budget. A brickwork circuit of width n and depth D has n one-qubit
 *    gates and floor(n/2) two-qubit gates per layer and n readouts. If every
 *    operation fails independently, the circuit fidelity is the product of
 *    the survival probabilities, F = (1 − e1)^N1 (1 − e2)^N2 (1 − em)^n,
 *    close to exp(−Σ e) when every e is small. Linear XEB estimates this F.
 *  - Depth limit. The largest depth whose F stays above a floor, and the
 *    sampling cost of error mitigation, which grows as 1/F².
 *  - Below threshold. The surface code heuristic of the fault tolerance
 *    lesson, p_L = 0.1 (p/p_th)^((d+1)/2) with p_th = 0.01, imported from
 *    figures/faultTolerance.js so the two lessons cannot disagree. Its
 *    suppression factor per distance step is Λ = p_th/p. A measured Λ and
 *    one measured logical error rate project the distance a target needs.
 *  - Resources. RSA-2048 priced by that same model from published logical
 *    counts, set beside two published estimates, which are quoted, not
 *    derived.
 *
 * Experimental figures (Sycamore 2019, the 2024 below-threshold experiment)
 * are quoted from the papers as recalled and flagged for checking in the
 * lesson report. Every number the chapter, the lab and the quiz quote comes
 * from here, and NisqRoadmapChapter.test.jsx / NisqBudgetLab.test.jsx pin
 * them.
 */
import {
  SURFACE_THRESHOLD,
  CYCLE_SECONDS,
  patchErrorRate,
  patchQubits,
  ALGORITHMS,
  priceAlgorithm,
} from '../../components/chapters/figures/faultTolerance.js'
import { distanceForTarget } from '../quantum/ftScaling.js'

export { SURFACE_THRESHOLD, CYCLE_SECONDS, patchErrorRate, patchQubits, distanceForTarget }

// ── the error budget ───────────────────────────────────────────────────────

/** Gate and readout counts of a brickwork circuit. */
export function circuitCounts(width, depth) {
  return { one: width * depth, two: Math.floor(width / 2) * depth, meas: width }
}

/** Product of survival probabilities. `counts` from circuitCounts or by hand. */
export function circuitFidelity(counts, { e1, e2, em }) {
  return (1 - e1) ** counts.one * (1 - e2) ** counts.two * (1 - em) ** counts.meas
}

/** The small-error approximation exp(−Σ e). */
export function fidelityApprox(counts, { e1, e2, em }) {
  return Math.exp(-(counts.one * e1 + counts.two * e2 + counts.meas * em))
}

/** Expected number of faults in one run, Σ e. */
export function expectedFaults(counts, { e1, e2, em }) {
  return counts.one * e1 + counts.two * e2 + counts.meas * em
}

/**
 * The largest depth at which a width-n brickwork circuit keeps F ≥ floor,
 * or 0 when the readout alone already falls below it.
 */
export function maxDepth(width, errs, floor) {
  const perLayer = -(width * Math.log(1 - errs.e1) + Math.floor(width / 2) * Math.log(1 - errs.e2))
  const room = Math.log(floor) - width * Math.log(1 - errs.em)
  if (room > 0) return 0
  return Math.max(0, Math.floor(-room / perLayer + 1e-9))
}

/**
 * What to expect when the circuit runs. Error mitigation recovers an
 * expectation value at a sampling cost that grows roughly as 1/F², so a
 * fidelity of 1% already asks for ten thousand times the shots.
 */
export function verdict(F) {
  if (F >= 0.5) return 'Runs directly'
  if (F >= 0.01) return 'Needs mitigation'
  return 'Lost in noise'
}

/** Sampling overhead of mitigation, about 1/F². */
export const mitigationOverhead = (F) => 1 / (F * F)

/**
 * Samples needed to see F_XEB at k standard deviations. For Porter-Thomas
 * output each sample's 2ⁿ p − 1 has variance about 1, so σ = 1/√N.
 */
export const samplesForSigma = (F, k = 5) => (k / F) ** 2

/**
 * Sycamore, 2019 (Arute et al., Nature 574, 505): 53 qubits, 20 cycles.
 * Gate counts and average simultaneous errors as recalled from the paper;
 * measured F_XEB about 0.224%.
 */
export const SYCAMORE = {
  qubits: 53,
  cycles: 20,
  counts: { one: 1113, two: 430, meas: 53 },
  errs: { e1: 0.0016, e2: 0.0062, em: 0.038 },
  measured: 0.00224,
}

/** The lab's starting device, a good 2024-era superconducting chip. */
export const LAB_DEVICE = { e1: 0.0005, e2: 0.005, em: 0.01 }

// ── below threshold ───────────────────────────────────────────────────────

/** Suppression per distance step in the heuristic: p_L(d)/p_L(d+2) = p_th/p. */
export const modelLambda = (p) => SURFACE_THRESHOLD / p

/** The physical error rate at which the heuristic gives a measured Λ. */
export const pForLambda = (lambda) => SURFACE_THRESHOLD / lambda

/**
 * Google Quantum AI, below threshold (Nature 2025, preprint August 2024):
 * distance 3, 5 and 7 memories, Λ = 2.14, logical error 0.143% per cycle at
 * distance 7. As recalled; flagged for checking.
 */
export const BELOW_2024 = { lambda: 2.14, d: 7, eps: 1.43e-3 }

/** Logical error per cycle at distance d, projected from one anchor. */
export function projectEps(d, anchor = BELOW_2024) {
  return anchor.eps / anchor.lambda ** ((d - anchor.d) / 2)
}

/** Smallest odd distance whose projected error per cycle meets the target. */
export function distanceFromAnchor(target, anchor = BELOW_2024, maxD = 301) {
  if (anchor.lambda <= 1) return null
  for (let d = 3; d <= maxD; d += 2) {
    if (projectEps(d, anchor) <= target) return d
  }
  return null
}

// ── resources ─────────────────────────────────────────────────────────────

export const RSA = ALGORITHMS.find((a) => a.id === 'rsa')

/** RSA-2048 priced by the fault tolerance lesson's model. */
export const rsaModel = (p = 1e-3) => priceAlgorithm(RSA, p)

/** Two published estimates, quoted, not derived. Upper bounds where the paper gives one. */
export const RSA_PUBLISHED = [
  { id: 'ge2019', source: 'Gidney and Ekerå (2019)', qubits: 2e7, seconds: 8 * 3600, label: 'about 20 million qubits, about 8 hours' },
  { id: 'g2025', source: 'Gidney (2025)', qubits: 1e6, seconds: 7 * 86400, label: 'under a million qubits, under a week' },
]

/** The four bars of the resources figure: two model rows, two quoted rows. */
export function rsaRows() {
  const a = rsaModel(1e-3)
  const b = rsaModel(pForLambda(BELOW_2024.lambda))
  return [
    { id: 'model3', label: 'Model, p = 10⁻³', qubits: a.qubits, note: `d = ${a.distance}`, published: false },
    { id: 'model214', label: 'Model, Λ = 2.14', qubits: b.qubits, note: `d = ${b.distance}`, published: false },
    { id: 'ge2019', label: RSA_PUBLISHED[0].source, qubits: RSA_PUBLISHED[0].qubits, note: 'published', published: true },
    { id: 'g2025', label: RSA_PUBLISHED[1].source, qubits: RSA_PUBLISHED[1].qubits, note: 'published, upper bound', published: true },
  ]
}

// ── claims and roadmaps, as data the figures draw ─────────────────────────

/** Advantage claims and the classical replies, dated. */
export const CLAIMS = [
  {
    year: 2019, who: 'Google, Sycamore', task: 'Random circuit sampling, 53 qubits',
    claim: 'About 200 s on the chip, an estimated 10,000 years on a supercomputer.',
    reply: 'IBM estimated days using disk storage (2019); tensor network methods later produced comparable samples in hours on GPUs (Pan, Chen and Zhang, 2022).',
  },
  {
    year: 2020, who: 'USTC, Jiuzhang', task: 'Gaussian boson sampling, photons',
    claim: 'Samples far beyond classical reach, by the authors\' estimate.',
    reply: 'Photon loss and imperfect sources make such samplers easier to imitate; later classical methods matched the tests used to check them.',
  },
  {
    year: 2023, who: 'IBM, Eagle', task: 'Expectation values, 127 qubits, error mitigated',
    claim: 'Accurate results where brute force simulation fails ("utility").',
    reply: 'Within weeks several groups reproduced the values with tensor network and Pauli path methods on ordinary computers.',
  },
  {
    year: 2024, who: 'Google, Willow', task: 'Random circuit sampling, 105 qubits',
    claim: 'About 5 minutes on the chip against an estimated 10²⁵ years classically.',
    reply: 'Open at the time of writing; earlier claims of this kind were cut down by better algorithms, so treat the number as a moving target.',
  },
]

/** Roadmap statements, as each company announced them (2025). Claims, not facts. */
export const ROADMAPS = [
  { who: 'IBM', said: 'Starling: about 200 logical qubits running 100 million gates, by 2029.', when: 'announced 2025' },
  { who: 'Google Quantum AI', said: 'Six milestones; the next is a long-lived logical qubit, about one error in a million operations.', when: 'roadmap of 2020, updated 2024' },
  { who: 'Quantinuum', said: 'Apollo: a universal fault tolerant machine by 2029.', when: 'announced 2024' },
  { who: 'PsiQuantum', said: 'Photonic machines of about a million qubits, at sites under construction.', when: 'announced 2024' },
]
