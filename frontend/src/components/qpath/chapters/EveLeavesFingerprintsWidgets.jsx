import { useId, useMemo, useState } from 'react'
import { checkKey, measure, prepare, runBB84 } from '../../../lib/quantum/bb84'
import {
  ABORT_QBER,
  bitsToCatch,
  interceptError,
  maxHiddenFraction,
  predictedQber,
  secretFraction,
  undetected,
} from '../../../lib/quantum/qkdAttacks'
import Plot from '../player/Plot'

// The interactive figures of the cryptography track, chapter 2 (Eve leaves
// fingerprints). The steps are in EveLeavesFingerprints.jsx. Every qubit is
// prepared, intercepted, resent and read by lib/quantum/bb84.js; the curves
// (how many compared bits catch her, how much key survives a given error
// rate, how much she can hide under channel noise) are
// lib/quantum/qkdAttacks.js. Measured bits take --signal; curves are ink.

const NAME = { Z: 'Up or down', X: 'Front or back' }
const SHORT = { Z: 'up/down', X: 'front/back' }
const pct = (v, d = 0) => `${(v * 100).toFixed(d)}%`

/* ── 1. Be Eve for eight qubits ──────────────────────────── */
export function BeEve({ complete, n = 8, random = Math.random }) {
  // Eight qubits that Alice and Bob will keep: Bob asks Alice's question.
  const [qubits] = useState(() => Array.from({ length: n }, () => ({
    aBit: random() < 0.5 ? 0 : 1,
    aBasis: random() < 0.5 ? 'Z' : 'X',
  })))
  const [guess, setGuess] = useState('Z')
  const [rows, setRows] = useState([])
  const i = rows.length
  function intercept() {
    if (i >= n) return
    const q = qubits[i]
    const eBit = measure(prepare(q.aBit, q.aBasis), guess, random)
    const bBit = measure(prepare(eBit, guess), q.aBasis, random)
    const next = [...rows, { ...q, eBasis: guess, eBit, bBit }]
    setRows(next)
    if (next.length === n) complete()
  }
  const errors = rows.filter((r) => r.bBit !== r.aBit).length
  return (
    <div className="qpc-stack">
      <div className="qpc-panel">
        <p className="qpc-goal">Qubit <b>{Math.min(i + 1, n)}</b> of {n}. Pick your question, read the qubit, send on what you read.</p>
        <div className="qpc-picker" role="group" aria-label="Eve's question">
          {['Z', 'X'].map((b) => (
            <button key={b} type="button" className={`qpc-gate-btn${guess === b ? ' is-on' : ''}`} aria-pressed={guess === b} onClick={() => setGuess(b)}>
              {NAME[b]}
            </button>
          ))}
        </div>
        <div className="qpc-actions">
          <button type="button" className="btn-primary" onClick={intercept} disabled={i >= n}>Intercept and resend</button>
        </div>
      </div>
      {rows.length > 0 && (
        <table className="qpc-table" aria-label="What Eve did and what Bob read">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Alice sent</th>
              <th scope="col">Eve asked</th>
              <th scope="col">Eve read</th>
              <th scope="col">Bob read</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, k) => (
              <tr key={k} className={r.bBit !== r.aBit ? 'is-error' : 'is-kept'}>
                <td>{k + 1}</td>
                <td>{r.aBit}, {SHORT[r.aBasis]}</td>
                <td>{SHORT[r.eBasis]}</td>
                <td>{r.eBit}</td>
                <td className="is-measured">{r.bBit}{r.bBit !== r.aBit ? ' (wrong)' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {i >= n && (
        <p className="qpc-caption" aria-live="polite">
          Bob read {errors} of {n} bits wrong. Every wrong one is a row where your question was not Alice's.
        </p>
      )}
    </div>
  )
}

/* ── 3. The error rate she leaves ────────────────────────── */
const FRACTIONS = Array.from({ length: 11 }, (_, k) => k / 10)

export function ErrorRate({ complete, n = 200, tolerance = 0.08, random = Math.random }) {
  const uid = useId().replace(/:/g, '')
  const run = (f) => {
    const c = checkKey(runBB84(n, { intercept: f }, random), 1)
    return { f, qber: c.qber ?? 0, sifted: c.sifted }
  }
  const [res, setRes] = useState(() => run(0))
  function show(r) {
    setRes(r)
    if (r.f === 1 && Math.abs(r.qber - interceptError(1)) <= tolerance) complete()
  }
  const predicted = useMemo(() => FRACTIONS.map((f) => predictedQber(f, 0) * 100), [])
  return (
    <div className="qpc-stack">
      <div className="qpc-panel">
        <div className="qpc-range">
          <label htmlFor={`f-${uid}`}>Share of qubits Eve reads: <output>{pct(res.f)}</output></label>
          <input id={`f-${uid}`} type="range" min={0} max={1} step={0.1} value={res.f} onChange={(e) => show(run(Number(e.target.value)))} />
        </div>
        <div className="qpc-actions">
          <button type="button" className="btn-secondary" onClick={() => show(run(res.f))}>Send {n} again</button>
        </div>
        <p className="qpc-readout" aria-live="polite">
          <span>Kept bits <b>{res.sifted}</b></span>
          <span>Wrong <b>{pct(res.qber, 1)}</b></span>
          <span>Predicted <b>{pct(predictedQber(res.f, 0), 1)}</b></span>
        </p>
        <Plot xs={FRACTIONS.map((f) => f * 100)} ys={predicted} here={res.f * 100} xLabel="% read" yLabel="predicted wrong, %" yMin={0} yMax={30} label="The predicted error rate against the share Eve reads" />
        <p className="qpc-caption">
          {res.f === 1 ? 'Reading every qubit leaves about a quarter of the kept bits wrong.' : 'Slide to the right and watch the wrong share grow. Go all the way.'}
        </p>
      </div>
    </div>
  )
}

/* ── 4. How many compared bits catch her ─────────────────── */
const KS = Array.from({ length: 40 }, (_, k) => k + 1)

export function CatchCurve({ complete, target = 0.01 }) {
  const uid = useId().replace(/:/g, '')
  const need = bitsToCatch(1, target)
  const [k, setK] = useState(1)
  const ys = useMemo(() => KS.map((x) => undetected(1, x) * 100), [])
  function change(v) {
    setK(v)
    if (v >= need) complete()
  }
  const slip = undetected(1, k)
  return (
    <div className="qpc-stack">
      <div className="qpc-panel">
        <p className="qpc-goal">Goal: compare enough bits that Eve slips through less than <b>1 time in {Math.round(1 / target)}</b></p>
        <div className="qpc-range">
          <label htmlFor={`k-${uid}`}>Bits compared: <output>{k}</output></label>
          <input id={`k-${uid}`} type="range" min={1} max={40} step={1} value={k} onChange={(e) => change(Number(e.target.value))} />
        </div>
        <p className="qpc-readout" aria-live="polite">
          <span>Chance every compared bit still agrees <b>{pct(slip, slip < 0.1 ? 2 : 1)}</b></span>
        </p>
        <Plot xs={KS} ys={ys} here={k} xLabel="bits" yLabel="Eve unseen, %" yMin={0} yMax={100} marks={[{ x: need, label: `${need}` }]} label="The chance Eve goes unseen against the bits compared" />
        <p className="qpc-caption">
          {k >= need
            ? `${need} compared bits catch her 99 times in 100. Each bit is a three in four chance of letting her through, and those chances multiply.`
            : 'Each compared bit lets her through three times in four. Keep going.'}
        </p>
      </div>
    </div>
  )
}

/* ── 6. How much key survives an error rate ──────────────── */
const QS = Array.from({ length: 21 }, (_, k) => k / 100)

export function SecretShare({ complete }) {
  const uid = useId().replace(/:/g, '')
  const [q, setQ] = useState(0)
  const [sides, setSides] = useState({ below: false, above: false })
  const ys = useMemo(() => QS.map((x) => secretFraction(x) * 100), [])
  function change(v) {
    setQ(v)
    const next = { ...sides, [v < ABORT_QBER ? 'below' : 'above']: true }
    setSides(next)
    if (next.below && next.above && !(sides.below && sides.above)) complete()
  }
  const left = secretFraction(q)
  return (
    <div className="qpc-stack">
      <div className="qpc-panel">
        <p className="qpc-goal">Goal: try an error rate <b>below</b> the line and one <b>above</b> it</p>
        <div className="qpc-range">
          <label htmlFor={`q-${uid}`}>Kept bits that are wrong: <output>{pct(q)}</output></label>
          <input id={`q-${uid}`} type="range" min={0} max={0.2} step={0.01} value={q} onChange={(e) => change(Number(e.target.value))} />
        </div>
        <p className="qpc-readout" aria-live="polite">
          <span>Share of the key still secret <b>{pct(left)}</b></span>
        </p>
        <Plot xs={QS.map((x) => x * 100)} ys={ys} here={q * 100} xLabel="% wrong" yLabel="key left, %" yMin={0} yMax={100} marks={[{ x: ABORT_QBER * 100, label: `${(ABORT_QBER * 100).toFixed(0)}%` }]} label="The share of key left against the error rate" />
        <p className="qpc-caption">
          {q < ABORT_QBER
            ? 'Below the line: fix the errors, shorten the key, and keep what is left.'
            : 'Past the line nothing is left. Alice and Bob throw the key away and start again.'}
        </p>
      </div>
    </div>
  )
}

/* ── 8. The noise budget ─────────────────────────────────── */
const NOISES = Array.from({ length: 11 }, (_, k) => k / 100)

export function NoiseBudget({ complete, want = 0.02 }) {
  const uid = useId().replace(/:/g, '')
  const [p, setP] = useState(0)
  const ys = useMemo(() => NOISES.map((x) => (maxHiddenFraction(x) ?? 0) * 100), [])
  function change(v) {
    setP(v)
    if (Math.abs(v - want) < 1e-9) complete()
  }
  const hide = maxHiddenFraction(p)
  return (
    <div className="qpc-stack">
      <div className="qpc-panel">
        <p className="qpc-goal">Goal: set the fibre's own error rate to <b>{Math.round(want * 100)}%</b></p>
        <div className="qpc-range">
          <label htmlFor={`p-${uid}`}>Errors the fibre makes on its own: <output>{pct(p)}</output></label>
          <input id={`p-${uid}`} type="range" min={0} max={0.1} step={0.01} value={p} onChange={(e) => change(Number(e.target.value))} />
        </div>
        <p className="qpc-readout" aria-live="polite">
          <span>Share Eve could read while staying under the line <b>{hide === null ? 'none, the noise is over it' : pct(hide)}</b></span>
        </p>
        <Plot xs={NOISES.map((x) => x * 100)} ys={ys} here={p * 100} xLabel="% noise" yLabel="Eve could read, %" yMin={0} yMax={50} label="How much Eve could read against the fibre's own noise" />
        <p className="qpc-caption">
          Alice and Bob cannot tell her errors from the fibre's, so they count every error as hers. The key-shortening step already pays for that.
        </p>
      </div>
    </div>
  )
}
