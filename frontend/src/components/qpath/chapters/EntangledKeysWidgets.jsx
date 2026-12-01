import { useId, useMemo, useState } from 'react'
import { CHSH_ANGLES, chsh, noisyBell, winRate } from '../../../lib/quantum/bellInequality'
import { CLASSICAL_SOURCE, DI_WERNER_V, TSIRELSON, diRate, playE91, siftedError, wernerPoint } from '../../../lib/quantum/e91'
import { measureAll, runProgram2 } from '../../../lib/qpathTwoQubits'
import LevelBars from '../player/LevelBars'
import Plot from '../player/Plot'
import { PatternCounts } from './TwoQubitsWidgets'

// The interactive figures of the cryptography track, chapter 3 (entangled
// keys). The steps are in EntangledKeys.jsx. A pair is two qubits in
// lib/qpathTwoQubits.js (the Bell pair is its BELL); the source that only
// writes 00 or 11 is lib/quantum/e91.js::CLASSICAL_SOURCE played as two
// separate arrows; the Bell game is e91.js::playE91 with every round a test
// round, and the worn pair is e91.js::wernerPoint with the
// device-independent rate diRate. Pattern counts are measured, so they take
// --signal; scores and rates are ink.

const H_BOTH = [{ kind: 'H', on: 0 }, { kind: 'H', on: 1 }]
const pct = (v, d = 0) => `${(v * 100).toFixed(d)}%`

/* ── 3. A source that writes its pairs down ──────────────── */
export function FakeSource({ complete, shots = 100, random = Math.random }) {
  const [up, setUp] = useState(null)
  const [side, setSide] = useState(null)
  function ask(sideways) {
    const counts = { '00': 0, '01': 0, '10': 0, '11': 0 }
    for (let i = 0; i < shots; i++) {
      // The source writes 00 or 11 at random: two separate arrows, both up or both down.
      const written = random() < 0.5 ? [1, 0, 0, 0] : [0, 0, 0, 1]
      const state = sideways ? runProgram2(written, H_BOTH).at(-1) : written
      counts[measureAll(state, random).pattern]++
    }
    if (sideways) {
      setSide(counts)
      if (counts['01'] + counts['10'] > 0) complete()
    } else setUp(counts)
  }
  const disagree = (c) => c['01'] + c['10']
  return (
    <div className="qpc-twins">
      <div className="qpc-twin">
        <p className="qpc-twin-name">Both ask up or down</p>
        <div className="qpc-actions">
          <button type="button" className="btn-primary" onClick={() => ask(false)}>Ask up or down</button>
        </div>
        <PatternCounts counts={up ?? { '00': 0, '01': 0, '10': 0, '11': 0 }} label={`Written pairs, up or down, ${shots} pairs`} />
      </div>
      <div className="qpc-twin">
        <p className="qpc-twin-name">Both ask front or back</p>
        <div className="qpc-actions">
          <button type="button" className="btn-primary" onClick={() => ask(true)}>Ask front or back</button>
        </div>
        <PatternCounts counts={side ?? { '00': 0, '01': 0, '10': 0, '11': 0 }} label={`Written pairs, front or back, ${shots} pairs`} />
        {side && (
          <p className="qpc-caption">
            {disagree(side)} of {shots} disagree. The expected share is {pct(siftedError(CLASSICAL_SOURCE, 90))}.
          </p>
        )}
      </div>
    </div>
  )
}

/* ── 5. The Bell game ────────────────────────────────────── */
const SOURCES = [
  { key: 'real', name: 'Entangled pairs', rho: () => noisyBell(1) },
  { key: 'written', name: 'Written pairs', rho: () => CLASSICAL_SOURCE },
]

export function BellGame({ complete, rounds = 400, random = Math.random }) {
  const [scores, setScores] = useState({})
  function play(src) {
    const r = playE91(src.rho(), { rounds, bobKey: 0, rng: random })
    const next = { ...scores, [src.key]: r.S }
    setScores(next)
    if (next.real !== undefined && next.written !== undefined && !(scores.real !== undefined && scores.written !== undefined)) complete()
  }
  const items = [
    ...SOURCES.filter((s) => scores[s.key] !== undefined).map((s) => ({ key: s.key, label: s.name, value: Math.max(0, scores[s.key]) })),
    { key: 'limit', label: 'Best any list', value: 2, state: 'dim' },
  ]
  return (
    <div className="qpc-stack">
      <div className="qpc-actions">
        {SOURCES.map((s) => (
          <button key={s.key} type="button" className="btn-primary" onClick={() => play(s)}>Play {rounds} rounds: {s.name.toLowerCase()}</button>
        ))}
      </div>
      <LevelBars items={items} max={3} format={(v) => v.toFixed(2)} label="Bell score" />
      <p className="qpc-readout" aria-live="polite">
        {SOURCES.map((s) => (
          <span key={s.key}>{s.name}: score <b>{scores[s.key] === undefined ? '·' : scores[s.key].toFixed(2)}</b>, wins <b>{scores[s.key] === undefined ? '·' : pct(winRate(scores[s.key]))}</b></span>
        ))}
      </p>
      <p className="qpc-caption">
        No list of answers written in advance scores above 2 (wins {pct(winRate(2))}). Entangled pairs aim for {TSIRELSON.toFixed(2)} (wins {pct(winRate(TSIRELSON))}); written ones for {chsh(CLASSICAL_SOURCE, CHSH_ANGLES).toFixed(2)}.
      </p>
    </div>
  )
}

/* ── 7. Worn pairs ───────────────────────────────────────── */
const VS = Array.from({ length: 41 }, (_, k) => Math.round((0.6 + k * 0.01) * 100) / 100)

export function WornPairs({ complete }) {
  const uid = useId().replace(/:/g, '')
  const [v, setV] = useState(1)
  const ys = useMemo(() => VS.map((x) => {
    const w = wernerPoint(x)
    return diRate(w.S, w.Q) * 100
  }), [])
  const w = wernerPoint(v)
  const rate = diRate(w.S, w.Q)
  function change(x) {
    setV(x)
    const p = wernerPoint(x)
    if (p.S > 2 && diRate(p.S, p.Q) === 0) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-panel">
        <p className="qpc-goal">Goal: find pairs whose score still <b>beats 2</b> but whose key is <b>gone</b></p>
        <div className="qpc-range">
          <label htmlFor={`v-${uid}`}>How good the pairs are: <output>{pct(v)}</output></label>
          <input id={`v-${uid}`} type="range" min={0.6} max={1} step={0.01} value={v} onChange={(e) => change(Number(e.target.value))} />
        </div>
        <p className="qpc-readout" aria-live="polite">
          <span>Score <b>{w.S.toFixed(2)}</b></span>
          <span>Key bits wrong <b>{pct(w.Q, 1)}</b></span>
          <span>Key left <b>{pct(rate, 1)}</b></span>
        </p>
        <Plot xs={VS.map((x) => x * 100)} ys={ys} here={Math.round(v * 100)} xLabel="% good" yLabel="key left, %" yMin={0} yMax={100} marks={[{ x: DI_WERNER_V * 100, label: `${(DI_WERNER_V * 100).toFixed(1)}%` }]} label="The key left against how good the pairs are" />
        <p className="qpc-caption">
          {w.S > 2 && rate === 0
            ? 'The score still beats any written list, but it no longer rules out enough of what Eve could know.'
            : w.S <= 2
              ? 'At this score a written list could do as well. No key.'
              : 'Good pairs: a high score and few wrong bits leave a key.'}
        </p>
      </div>
    </div>
  )
}
