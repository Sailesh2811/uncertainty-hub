// Pure helpers for studio 24 (PulseStudio.jsx, LeakageBenchmarkLab.jsx):
// presets, export and notebook text. The physics is in pulseControl.js.

import { decoherenceError, RB_LENGTHS } from './pulseControl.js'

export const PULSES = {
  gaussian: { label: 'Gaussian', blurb: 'No quadrature drive (β = 0).' },
  drag: { label: 'DRAG, β = −1/2', blurb: 'First-order DRAG (Motzoi et al.): Q = −İ/(2Δ).' },
  calibrated: { label: 'Calibrated DRAG', blurb: 'Amplitude and β tuned numerically for this gate, as a calibration loop would.' },
}

export const T1_VALUES = [20, 60, 200] // µs
export const T2_RATIO = 1.3
export const SEQUENCES = { quick: { label: 'Quick', n: 10 }, careful: { label: 'Careful', n: 30 } }

// Motzoi et al. setting: a 20 ns pi pulse on a -270 MHz transmon; Chen et
// al. (2016) report gate errors below 1e-3 and leakage near 1e-5 per gate.
export const REPRO = { mhz: -270, tg: 20, t1us: 60 }

export const fmt = (x) => (x === 0 ? '0' : x < 1e-3 ? x.toExponential(1) : x.toFixed(4))
export const pauliProb = (tg, t1us) => 1.5 * decoherenceError(tg, t1us * 1000, t1us * 1000 * T2_RATIO)

export function tradeoffCSV(config, rows) {
  const head = 'anharmonicity_mhz,t1_us,t2_us,gate_ns,decoherence,gaussian_coherent,gaussian_leak,drag_half_coherent,drag_half_leak,best_beta,best_beta_coherent,calibrated_coherent,calibrated_leak,calibrated_amp_scale'
  return [head, ...rows.map((r) => [config.mhz, config.t1us, config.t1us * T2_RATIO, r.tg, r.decoherence, r.gaussian, r.gaussianLeak, r.drag, r.dragLeak, r.bestBeta.toFixed(4), r.optimal, r.calibrated, r.calibratedLeak, r.ampScale.toFixed(5)].map((v) => (typeof v === 'number' ? v.toPrecision(5) : v)).join(','))].join('\n')
}

export function rbCSV(config, summary) {
  const head = 'pulse,anharmonicity_mhz,gate_ns,t1_us,pauli_prob_per_pulse,sequences,seed,m,survival,survival_se,leaked_population'
  return [head, ...summary.points.map((x) => [config.kind, config.mhz, config.tg, config.t1us, config.q.toPrecision(4), config.sequences, config.seed, x.m, x.survival.toFixed(6), x.se.toExponential(3), x.leak.toExponential(3)].join(','))].join('\n')
}

export function rbSummaryText(config, s, predicted) {
  if (!s.fit) return 'Not enough lengths finished for a fit.'
  return `Randomized benchmarking, ${PULSES[config.kind].label} X90 at ${config.tg} ns, Δ/2π = ${config.mhz} MHz, T1 = ${config.t1us} µs (Pauli channel ${config.q.toExponential(2)} per pulse), ${config.sequences} sequences per length over m = ${RB_LENGTHS[0]} to ${RB_LENGTHS[RB_LENGTHS.length - 1]}, seed ${config.seed}. Fit A p^m + B: p = ${s.fit.p.toFixed(6)}, B = ${s.fit.B.toFixed(3)}, error per Clifford ${s.fit.epc.toExponential(2)} ± ${s.fit.epcSe.toExponential(1)}; two pulses' simulated error predicts ${predicted.toExponential(2)}. Leaked population grows ${s.leakPerClifford.toExponential(2)} per Clifford.`
}
