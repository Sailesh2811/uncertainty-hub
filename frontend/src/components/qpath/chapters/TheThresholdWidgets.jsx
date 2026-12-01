import { useMemo, useRef, useState } from 'react'
import { buildGraph, buildSurfaceCode, decode, isLogicalFailure, lambdaOf, logicalErrorRate, residualOf, syndromeOf } from '../../../lib/quantum/surfaceCode'
import { mulberry32 } from '../../../lib/quantum/qpeChemistry'
import Counts from '../player/Counts'
import LevelBars from '../player/LevelBars'
import Plot from '../player/Plot'
import QubitGrid from '../player/QubitGrid'

// The interactive figures of Q-Path error-correction chapter 4, one per step
// that needs one. The steps are in TheThreshold.jsx. Every rate is
// lib/quantum/surfaceCode.js::logicalErrorRate: each data qubit flips with
// chance p, the checks are read once and perfectly, and the matching decoder
// gets one go (code-capacity noise). A race runs 3000 rounds with a fresh
// mulberry32(7) stream for each grid, so a race at one rate always gives the
// same numbers, the ones the chapter's test pins. Rounds the reader runs one
// at a time are measured outcomes and go through Counts; rates are computed
// and drawn in ink.

const RATES = [0.02, 0.05, 0.08, 0.1, 0.12, 0.15, 0.2]
const ROUNDS = 3000
const SEED = 7
const pct = (p) => `${Math.round(p * 1000) / 10}%`
const pctFine = (r) => `${(r * 100).toFixed(1)}%`

/** Calls `complete` once, however often the predicate holds afterwards. */
function useOnce(complete) {
  const fired = useRef(false)
  return () => {
    if (fired.current) return
    fired.current = true
    complete?.()
  }
}

function RatePicker({ value, onChange, rates = RATES, label = 'Error rate per qubit' }) {
  return (
    <div className="qpc-picker" role="group" aria-label={label}>
      {rates.map((p) => (
        <button key={p} type="button" className={`qpc-gate-btn${value === p ? ' is-on' : ''}`} aria-pressed={value === p} onClick={() => onChange(p)}>
          {pct(p)}
        </button>
      ))}
    </div>
  )
}

/** The loss rate of a d by d grid at p over 3000 rounds, seeded as the test pins it. */
const raceRate = (d, p) => logicalErrorRate(d, p, ROUNDS, mulberry32(SEED)).rate

/* ── 1. Error rain on the 3 by 3 ─────────────────────────── */
export function ErrorRain({ complete, want = 0.1, need = 10, random = Math.random }) {
  const once = useOnce(complete)
  const { code, graph } = useMemo(() => {
    const c = buildSurfaceCode(3)
    return { code: c, graph: buildGraph(c) }
  }, [])
  const [p, setP] = useState(0.05)
  const [tally, setTally] = useState({})
  const [last, setLast] = useState(null)
  function rounds(k) {
    let kept = 0
    let lost = 0
    let shown = null
    for (let i = 0; i < k; i++) {
      const errors = new Set()
      for (let q = 0; q < code.nData; q++) if (random() < p) errors.add(q)
      const res = decode(code, graph, syndromeOf(code, errors))
      const failure = isLogicalFailure(code, errors, res.correction)
      if (failure) lost++
      else kept++
      shown = { errors, correction: res.correction, matches: res.matches, failure }
    }
    const before = tally[p] ?? { kept: 0, lost: 0 }
    const now = { kept: before.kept + kept, lost: before.lost + lost }
    setTally({ ...tally, [p]: now })
    setLast(shown)
    if (p === want && now.kept + now.lost >= need) once()
  }
  const here = tally[p] ?? { kept: 0, lost: 0 }
  return (
    <div className="qpc-stack">
      <RatePicker value={p} onChange={(v) => { setP(v); setLast(null) }} />
      <div className="qpc-center">
        <QubitGrid
          code={code}
          errors={last?.errors ?? new Set()}
          marks={last?.correction ?? new Set()}
          chains={last?.matches ?? []}
          lit={last ? syndromeOf(code, residualOf(last.errors, last.correction)) : code.stabs.map(() => 0)}
          label="The last round, decoded"
        />
      </div>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={() => rounds(1)}>Run one round</button>
        <button type="button" className="btn-secondary" onClick={() => rounds(10)}>Run ten rounds</button>
      </div>
      <Counts rows={[{ key: 'kept', n: here.kept }, { key: 'lost', n: here.lost }]} label={`Rounds at ${pct(p)}`} />
      <p className="qpc-caption" aria-live="polite">
        {!last ? `Each qubit flips with a chance of ${pct(p)} per round.` : last.failure ? 'The last round was lost: the flips and the fix run from side to side.' : 'The last round was kept.'}
      </p>
    </div>
  )
}

/* ── 3, 4. Race the 3 by 3 against the 5 by 5 ────────────── */
export function GridRace({ complete, goal = 'wins', start = 0.05 }) {
  const once = useOnce(complete)
  const [p, setP] = useState(start)
  const [results, setResults] = useState({})
  const here = results[p]
  function race() {
    if (here) return
    const r3 = raceRate(3, p)
    const r5 = raceRate(5, p)
    setResults({ ...results, [p]: { r3, r5 } })
    if ((goal === 'wins' && p <= 0.08 && r5 < r3) || (goal === 'loses' && p >= 0.12 && r5 > r3)) once()
  }
  const curve = (key) => RATES.map((x) => (results[x] ? results[x][key] : NaN))
  const raced = new Set(Object.keys(results).map(Number))
  return (
    <div className="qpc-stack">
      <RatePicker value={p} onChange={setP} />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={race} disabled={!!here}>Race {ROUNDS} rounds each</button>
      </div>
      {here ? (
        <LevelBars
          items={[
            { key: 'bare', label: 'one qubit', value: p },
            { key: 'd3', label: '3 by 3', value: here.r3, state: here.r3 < here.r5 ? 'best' : undefined },
            { key: 'd5', label: '5 by 5', value: here.r5, state: here.r5 < here.r3 ? 'best' : undefined },
          ]}
          format={pctFine}
          label={`Share of rounds lost at ${pct(p)}`}
        />
      ) : (
        <p className="qpc-caption">Press Race to run both grids at {pct(p)}.</p>
      )}
      <Plot
        xs={RATES}
        series={[{ ys: curve('r3') }, { ys: curve('r5'), dashed: true }]}
        here={here ? p : null}
        visited={raced}
        xLabel="per qubit"
        yLabel="rounds lost"
        yMin={0}
        yMax={0.4}
        xFormat={pct}
        yFormat={(v) => `${Math.round(v * 100)}%`}
        label="Rounds lost by the 3 by 3 (solid) and the 5 by 5 (dashed)"
      />
      {here && (
        <p className="qpc-caption" aria-live="polite">
          {here.r5 < here.r3
            ? `At ${pct(p)} the 5 by 5 loses ${pctFine(here.r5)} of rounds against ${pctFine(here.r3)}: the bigger grid wins.`
            : `At ${pct(p)} the 5 by 5 loses ${pctFine(here.r5)} of rounds against ${pctFine(here.r3)}: the bigger grid loses.`}
          {Math.abs(here.r5 - here.r3) < 0.01 ? ' The two are too close to call at this many rounds.' : ''}
        </p>
      )}
    </div>
  )
}

/* ── 6. What one step of width buys ──────────────────────── */
export function LambdaLadder({ complete, p = 0.05, widths = [3, 5, 7] }) {
  const once = useOnce(complete)
  const [rates, setRates] = useState({})
  function run(d) {
    if (rates[d] !== undefined) return
    const next = { ...rates, [d]: raceRate(d, p) }
    setRates(next)
    if (widths.every((w) => next[w] !== undefined)) once()
  }
  const steps = widths.slice(1).map((d, i) => {
    const a = rates[widths[i]]
    const b = rates[d]
    return { from: widths[i], to: d, lambda: a !== undefined && b !== undefined ? lambdaOf(a, b) : null }
  })
  return (
    <div className="qpc-stack">
      <div className="qpc-actions">
        {widths.map((d) => (
          <button key={d} type="button" className="btn-secondary" onClick={() => run(d)} disabled={rates[d] !== undefined}>
            Run {d} by {d}
          </button>
        ))}
      </div>
      <LevelBars
        items={widths.map((d) => ({ key: `d${d}`, label: `${d} by ${d}`, value: rates[d] ?? 0 }))}
        format={(v) => (v ? pctFine(v) : '·')}
        max={p}
        label={`Share of rounds lost at ${pct(p)}, ${ROUNDS} rounds each`}
      />
      <p className="qpc-readout" aria-label={steps.map((s) => `${s.from} to ${s.to}: ${s.lambda ? `divides by ${s.lambda.toFixed(1)}` : 'not run yet'}`).join('; ')}>
        {steps.map((s) => (
          <span key={s.to}>{s.from} by {s.from} to {s.to} by {s.to}: <b>{s.lambda ? `÷ ${s.lambda.toFixed(1)}` : '·'}</b></span>
        ))}
      </p>
    </div>
  )
}
