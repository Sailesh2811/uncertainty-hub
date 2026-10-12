// Pure helpers for studio 23 (ProvableKernelStudio.jsx, GeneralizationLab.jsx):
// sweep settings, the chunked runner and export. The learning problem is in
// provableQML.js; nothing here draws a number that module did not compute.

import { PRIMES, LEARNERS, ESTIMATORS, runTrial, summariseTrials, mixSeed, bsgsOps } from './provableQML.js'

export const TRAIN_SIZES = [4, 8, 16, 32, 64, 128]
export const SHOT_VALUES = [4, 16, 64, 256, 1024, 0] // 0 = exact
export const AXES = {
  train: { label: 'Training points', note: '4 to 128' },
  shots: { label: 'Shots per entry', note: '4 to 1,024, then exact' },
  prime: { label: 'Group size p', note: '127 to 2,053' },
}
export const TRIALS = {
  quick: { label: 'Quick', trials: 10, blurb: '10 trials a point' },
  careful: { label: 'Careful', trials: 30, blurb: '30 trials a point' },
}

// Liu et al.'s claim structure at the largest prime the studio tabulates
// quickly: the quantum learner succeeds from few samples and few shots, a
// generic classical learner stays at chance.
export const REPRO = { p: 1031, nTrain: 64, shots: 64, estimator: 'inversion', trials: 20 }
export const SWEEP_REPRO = { axis: 'train', p: 1031, nTrain: 32, shots: 0, estimator: 'inversion', precision: 'careful' }

export const pct = (x, digits = 1) => `${(x * 100).toFixed(digits)}%`
export const shotLabel = (s) => (s ? s.toLocaleString() : 'exact')

export function createSweep(settings) {
  const values = settings.axis === 'train' ? TRAIN_SIZES : settings.axis === 'shots' ? SHOT_VALUES : PRIMES
  const trials = TRIALS[settings.precision].trials
  return { config: { ...settings, values, trials }, cursor: 0, trial: 0, buffer: [], points: [], done: false }
}

export function stepSweep(sweep, budgetMs = 30, now = () => performance.now()) {
  const c = sweep.config
  const t0 = now()
  while (!sweep.done) {
    const x = c.values[sweep.cursor]
    const cfg = {
      p: c.axis === 'prime' ? x : c.p,
      nTrain: c.axis === 'train' ? x : c.nTrain,
      shots: c.axis === 'shots' ? x : c.shots,
      estimator: c.estimator,
      seed: mixSeed(c.seed, sweep.trial + 1),
    }
    sweep.buffer.push(runTrial(cfg))
    sweep.trial++
    if (sweep.trial >= c.trials) {
      sweep.points.push({ x, ...summariseTrials(sweep.buffer) })
      sweep.buffer = []
      sweep.trial = 0
      sweep.cursor++
      if (sweep.cursor >= c.values.length) sweep.done = true
    }
    if (now() - t0 >= budgetMs) break
  }
  return sweep
}

export const sweepProgress = (sweep) => (sweep.done ? 1 : (sweep.cursor + sweep.trial / sweep.config.trials) / sweep.config.values.length)

// First training size whose mean quantum accuracy reaches `level`.
export function samplesTo(points, level = 0.95, learner = 'quantum') {
  const hit = points.find((pt) => pt[learner].mean >= level)
  return hit ? hit.x : null
}

export function configLabel(c) {
  const parts = [
    c.axis !== 'prime' ? `p = ${c.p}` : 'p from 127 to 2,053',
    c.axis !== 'train' ? `${c.nTrain} training points` : '4 to 128 training points',
    c.axis !== 'shots' ? `${shotLabel(c.shots)} shots` : '4 shots to exact',
  ]
  return `${parts.join(', ')}, ${ESTIMATORS[c.estimator].label.toLowerCase()}, ${TRIALS[c.precision].label.toLowerCase()}, seed ${c.seed}`
}

export function sweepCSV(config, points) {
  const head = 'axis,x,p,n_train,shots,estimator,trials,seed,test_size,quantum_mean,quantum_se,rbf_mean,rbf_se,dlog_mean,dlog_se'
  const rows = points.map((pt) => [
    config.axis, pt.x, config.axis === 'prime' ? pt.x : config.p, config.axis === 'train' ? pt.x : config.nTrain,
    config.axis === 'shots' ? pt.x : config.shots, config.estimator, config.trials, config.seed, pt.testSize,
    ...Object.keys(LEARNERS).flatMap((k) => [pt[k].mean.toFixed(4), pt[k].se.toFixed(4)]),
  ].join(','))
  return [head, ...rows].join('\n')
}

export function notebookSummary(config, points) {
  const lines = [`Setup: discrete-log concept class (Liu, Arunachalam and Temme), feature interval d = (p − 1)/4, kernel ridge classifier, ${configLabel(config)}; each trial draws a new concept shift and a new sample.`]
  for (const pt of points) {
    lines.push(`${config.axis === 'train' ? `${pt.x} points` : config.axis === 'shots' ? `${shotLabel(pt.x)} shots` : `p = ${pt.x}`}: ${Object.keys(LEARNERS).map((k) => `${LEARNERS[k].label} ${pct(pt[k].mean)} ± ${pct(pt[k].se)}`).join(', ')}.`)
  }
  if (config.axis === 'prime') lines.push(`A classical learner can tabulate logs here; baby-step giant-step needs about ${bsgsOps(2053)} operations at p = 2053 and about 2^1024 at a 2048-bit p.`)
  return lines.join(' ')
}
