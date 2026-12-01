import { useMemo, useState } from 'react'
import { kernelEstimates, kernelPair, kernelValues, race } from '../../../lib/qpathLearn'
import { DATASETS } from '../../../lib/quantum/quantumKernel'

// The interactive figures of the machine-learning track, chapter 5. The
// steps themselves are in WhatIsHonestlyFaster.jsx. The kernels, datasets
// and estimates are lib/quantum/quantumKernel.js (through lib/qpathLearn.js):
// a race of the classical RBF kernel against the two-qubit ZZ quantum
// kernel on three datasets, one kernel value estimated from shots, the
// kernel values of random pairs as the features grow, and a sorter for
// claims. Accuracies and kernel values are computed numbers, so they are ink.

const pct = (v) => `${Math.round(v * 100)}%`
const KEYS = ['blobs', 'rings', 'adhoc']

/* ── 1. The race board ───────────────────────────────────── */
export function RaceBoard({ complete, keys = KEYS }) {
  const [results, setResults] = useState({})
  function run(key) {
    if (results[key]) return
    const next = { ...results, [key]: race(key) }
    setResults(next)
    if (keys.every((k) => next[k])) complete()
  }
  const said = keys
    .filter((k) => results[k])
    .map((k) => `${DATASETS[k].label}: classical ${pct(results[k].rbf)}, quantum ${pct(results[k].quantum)}`)
    .join('; ')
  return (
    <div className="qpc-stack">
      <div className="qpc-picker" role="group" aria-label="Datasets to race on">
        {keys.map((k) => (
          <button key={k} type="button" className={`qpc-gate-btn${results[k] ? ' is-on' : ''}`} aria-pressed={Boolean(results[k])} onClick={() => run(k)}>
            Race on {DATASETS[k].label}
          </button>
        ))}
      </div>
      <div className="qpc-race" role="img" aria-label={`Test accuracy: ${said || 'nothing raced yet'}`}>
        {keys.map((k) => (
          <div key={k} className="qpc-stack">
            <p className="qpc-twin-name">{DATASETS[k].label}</p>
            {[
              ['Classical', results[k]?.rbf],
              ['Quantum', results[k]?.quantum],
            ].map(([name, v]) => (
              <div key={name} className="qpc-race-row">
                <span className="qpc-race-label">{name}</span>
                <span className="qpc-race-track" aria-hidden="true">
                  <span className="qpc-race-bar" style={{ width: `${(v ?? 0) * 100}%` }} />
                </span>
                <span className="qpc-race-value">{v === undefined ? '·' : pct(v)}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <p className="qpc-caption">
        {keys.every((k) => results[k])
          ? 'The classical kernel wins on blobs and rings. The quantum kernel wins only on the ad hoc set.'
          : 'Each race trains both kernels on 70 per cent of the points and scores them on the 30 per cent they never saw.'}
      </p>
    </div>
  )
}

/** Values as dots on a line from `lo` to `hi`. */
function Dots({ values, lo = 0, hi = 1, label }) {
  const pos = (v) => `${Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * 100}%`
  return (
    <div role="img" aria-label={label}>
      <div className="qpc-dots">
        {values.map((v, i) => (
          <span key={i} className="qpc-dot" style={{ left: pos(v) }} />
        ))}
      </div>
      <div className="qpc-dots-labels" aria-hidden="true">
        <span>{lo}</span>
        <span>{hi}</span>
      </div>
    </div>
  )
}

/* ── 3. A kernel estimated from shots ────────────────────── */
export function NoisyKernel({ complete, shotOptions = [100, 1000, 10000], count = 12, random = Math.random }) {
  const k = useMemo(() => kernelPair(), [])
  const [runs, setRuns] = useState({})
  const [shots, setShots] = useState(null)
  function measure(s) {
    setShots(s)
    if (runs[s]) return
    const next = { ...runs, [s]: kernelEstimates(k, s, count, random) }
    setRuns(next)
    if (shotOptions.every((o) => next[o])) complete()
  }
  const est = shots ? runs[shots] : null
  const spread = est ? Math.max(...est.map((v) => Math.abs(v - k))) : null
  return (
    <div className="qpc-stack">
      <div className="qpc-picker" role="group" aria-label="Shots per estimate">
        {shotOptions.map((s) => (
          <button key={s} type="button" className={`qpc-gate-btn${shots === s ? ' is-on' : ''}`} aria-pressed={shots === s} onClick={() => measure(s)}>
            {s} shots
          </button>
        ))}
      </div>
      <p className="qpc-readout">
        <span>Exact similarity <b>{k.toFixed(3)}</b></span>
      </p>
      <Dots
        values={est ?? []}
        hi={0.5}
        label={est ? `${count} estimates at ${shots} shots, the furthest ${spread.toFixed(3)} from the exact value` : 'No estimates yet'}
      />
      <p className="qpc-caption" aria-live="polite">
        {est
          ? `${count} estimates at ${shots} shots each; the furthest is ${spread.toFixed(3)} from ${k.toFixed(3)}.`
          : 'Pick a number of shots to estimate the same similarity twelve times.'}
      </p>
    </div>
  )
}

/* ── 4. The concentration ladder ─────────────────────────── */
export function ConcentrationLadder({ complete, sizes = [2, 3, 4, 5, 6], samples = 40, random = Math.random }) {
  const [rows, setRows] = useState({})
  function reveal(n) {
    if (rows[n]) return
    const next = { ...rows, [n]: kernelValues(n, samples, random) }
    setRows(next)
    if (sizes.every((s) => next[s])) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-picker" role="group" aria-label="Features, one qubit each">
        {sizes.map((n) => (
          <button key={n} type="button" className={`qpc-gate-btn${rows[n] ? ' is-on' : ''}`} aria-pressed={Boolean(rows[n])} onClick={() => reveal(n)}>
            {n} features
          </button>
        ))}
      </div>
      {sizes
        .filter((n) => rows[n])
        .map((n) => (
          <div key={n}>
            <p className="qpc-twin-name">
              {n} features: average {rows[n].mean.toFixed(3)}
            </p>
            <Dots values={rows[n].values} label={`${samples} similarities of random pairs on ${n} qubits, average ${rows[n].mean.toFixed(3)}`} />
          </div>
        ))}
      <p className="qpc-caption">
        {sizes.every((s) => rows[s])
          ? 'Every two features more, the dots crowd four times closer to zero. Unrelated points all look equally unlike.'
          : `Each row is the similarity of ${samples} random pairs of points. Reveal all five rows.`}
      </p>
    </div>
  )
}

/* ── 6. Sort the claims ──────────────────────────────────── */
const CLAIMS = [
  {
    key: 'dlog',
    short: 'Discrete logarithm',
    text: 'For a learning problem built on the discrete logarithm, a quantum kernel learns what no classical learner can, unless a famous hard problem is easy.',
    shown: true,
  },
  { key: 'images', short: 'Images', text: 'Quantum kernels classify everyday images better than classical methods.', shown: false },
  { key: 'cheaper', short: 'Cheaper', text: 'Quantum machine learning is cheaper to run than classical machine learning.', shown: false },
  {
    key: 'encodings',
    short: 'Hard encodings',
    text: 'Some feature maps have similarities that no known classical method can compute quickly.',
    shown: true,
  },
]

export function ClaimSorter({ complete, claims = CLAIMS }) {
  const [placed, setPlaced] = useState({})
  const [wrong, setWrong] = useState({})
  function sort(c, said) {
    if (placed[c.key]) return
    if (said !== c.shown) {
      setWrong({ ...wrong, [c.key]: said })
      return
    }
    const next = { ...placed, [c.key]: true }
    setPlaced(next)
    setWrong({ ...wrong, [c.key]: undefined })
    if (claims.every((d) => next[d.key])) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-cards" role="group" aria-label="Claims to sort">
        {claims.map((c, i) => (
          <div key={c.key} className={`qpc-card${placed[c.key] ? ' is-placed' : ''}${wrong[c.key] !== undefined ? ' is-wrong' : ''}`}>
            <span className="qpc-card-num" aria-hidden="true">{i + 1}</span>
            <span>
              {c.text}
              {placed[c.key] && <b> {c.shown ? 'Shown.' : 'Not shown.'}</b>}
            </span>
            <span className="qpc-card-actions">
              <button type="button" className="btn-secondary" aria-label={`${c.short}: shown`} disabled={placed[c.key]} onClick={() => sort(c, true)}>
                Shown
              </button>
              <button type="button" className="btn-secondary" aria-label={`${c.short}: not shown`} disabled={placed[c.key]} onClick={() => sort(c, false)}>
                Not shown
              </button>
            </span>
          </div>
        ))}
      </div>
      <div aria-live="polite">
        {Object.values(wrong).some((v) => v !== undefined) && (
          <p className="qpc-feedback is-wrong">
            <b>Not quite.</b> Shown means a proof or a careful experiment exists, not that someone said it.
          </p>
        )}
      </div>
    </div>
  )
}
