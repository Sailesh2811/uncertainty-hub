import { useMemo, useState } from 'react'
import {
  coprimes,
  countingProbabilities,
  factorsFromOrder,
  multiplicativeOrder,
  orbit,
  periodFindingState,
  sampleOutcome,
} from '../../../lib/quantum/shor'
import Counts from '../player/Counts'
import Ladder from '../player/Ladder'
import LevelBars from '../player/LevelBars'

// The interactive figures of the cryptography track, chapter 4 (what Shor
// breaks). The steps are in WhatShorBreaks.jsx. Every number is
// lib/quantum/shor.js: the repeating list a^x mod 15 is its `orbit`, the
// peaks are `countingProbabilities` of the real period-finding statevector
// (four counting qubits, so 16 outcomes), and the factors come from
// `factorsFromOrder`, failures included. Measured outcomes take --signal
// through Counts; the chances are ink.

const N = 15
const COUNTING = 4
const SIZE = 2 ** COUNTING

/* ── 1. Divide by hand ───────────────────────────────────── */
const CANDIDATES = Array.from({ length: N - 2 }, (_, k) => k + 2)

export function Divisors({ complete }) {
  const [tried, setTried] = useState([])
  const found = tried.filter((d) => N % d === 0)
  function attempt(d) {
    if (tried.includes(d)) return
    const next = [...tried, d]
    setTried(next)
    const hits = next.filter((x) => N % x === 0)
    if (hits.length === 2 && found.length < 2) complete()
  }
  const last = tried.at(-1)
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">Goal: find the two numbers that divide <b>{N}</b> exactly. Found {found.length} of 2.</p>
      <div className="qpc-picker" role="group" aria-label="Try a divisor">
        {CANDIDATES.map((d) => (
          <button key={d} type="button" className={`qpc-gate-btn${tried.includes(d) && N % d === 0 ? ' is-on' : ''}`} aria-pressed={tried.includes(d)} disabled={tried.includes(d)} onClick={() => attempt(d)}>
            {d}
          </button>
        ))}
      </div>
      {last !== undefined && (
        <p className="qpc-caption" aria-live="polite">
          {N} ÷ {last} = {Math.floor(N / last)}, remainder {N % last}. {N % last === 0 ? 'It divides.' : 'It does not divide.'}
        </p>
      )}
      {found.length === 2 && <p className="qpc-caption">{N} = {found[0]} × {found[1]}.</p>}
    </div>
  )
}

/* ── 2. The repeating list ───────────────────────────────── */
const PERIOD_OPTIONS = [2, 3, 4, 5, 6]

export function OrbitStrip({ complete, ask = 7, length = 12 }) {
  const bases = coprimes(N)
  const [a, setA] = useState(2)
  const [answer, setAnswer] = useState(null)
  const values = orbit(a, N, length)
  const truth = multiplicativeOrder(ask, N)
  function pick(r) {
    setAnswer(r)
    if (r === truth) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-picker" role="group" aria-label="The number to multiply by">
        {bases.map((b) => (
          <button key={b} type="button" className={`qpc-gate-btn${a === b ? ' is-on' : ''}`} aria-pressed={a === b} onClick={() => setA(b)}>
            {b}
          </button>
        ))}
      </div>
      <div className="qpc-strip" role="img" aria-label={`Powers of ${a}, remainder after dividing by ${N}: ${values.join(', ')}`}>
        {values.map((v, x) => (
          <span key={x} className={`qpc-strip-cell${v === 1 ? ' is-period' : ''}`}>{v}</span>
        ))}
      </div>
      <p className="qpc-caption">Start at 1, multiply by {a}, keep the remainder after dividing by {N}. The boxed cells are where the list returns to 1.</p>
      <fieldset className="qpc-choice">
        <legend className="qpc-choice-q">How many steps does the list for {ask} take to repeat?</legend>
        <div className="qpc-picker" role="group" aria-label={`The period of ${ask}`}>
          {PERIOD_OPTIONS.map((r) => (
            <button key={r} type="button" className={`qpc-gate-btn${answer === r && r === truth ? ' is-on' : ''}`} aria-pressed={answer === r} onClick={() => pick(r)} aria-label={`Period ${r}`}>
              {r}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          {answer !== null && answer === truth && <p className="qpc-feedback is-right"><b>Right.</b> The list for {ask} goes {orbit(ask, N, truth + 1).join(', ')}: back to 1 after {truth} steps.</p>}
          {answer !== null && answer !== truth && <p className="qpc-feedback is-wrong"><b>Not quite.</b> Pick {ask} above and count the cells from one 1 to the next.</p>}
        </div>
      </fieldset>
    </div>
  )
}

/* ── 3. Read the period off the peaks ────────────────────── */
const SPACINGS = [2, 4, 8]

export function PeakReader({ complete, a = 7, shots = 10, random = Math.random }) {
  const probs = useMemo(() => countingProbabilities(periodFindingState(N, a, COUNTING)), [a])
  const [seen, setSeen] = useState(null)
  const [spacing, setSpacing] = useState(null)
  const period = multiplicativeOrder(a, N)
  const truth = SIZE / period
  function measure() {
    const tally = new Map()
    for (let i = 0; i < shots; i++) {
      const k = sampleOutcome(probs, random)
      tally.set(k, (tally.get(k) ?? 0) + 1)
    }
    setSeen([...tally.entries()].sort((x, y) => x[0] - y[0]))
  }
  function pick(s) {
    setSpacing(s)
    if (s === truth) complete()
  }
  return (
    <div className="qpc-stack">
      <LevelBars
        items={Array.from(probs, (p, k) => ({ key: String(k), value: p }))}
        max={0.5}
        format={(v) => `${Math.round(v * 100)}`}
        unit="%"
        label={`Chance of each reading after the Fourier step, for ${a}`}
      />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={measure}>Measure {shots} times</button>
      </div>
      <Counts rows={(seen ?? []).map(([k, c]) => ({ key: String(k), n: c }))} label={`${shots} readings`} />
      {seen && (
        <fieldset className="qpc-choice">
          <legend className="qpc-choice-q">How far apart are the readings?</legend>
          <div className="qpc-picker" role="group" aria-label="The spacing">
            {SPACINGS.map((s) => (
              <button key={s} type="button" className={`qpc-gate-btn${spacing === s && s === truth ? ' is-on' : ''}`} aria-pressed={spacing === s} onClick={() => pick(s)} aria-label={`Spacing ${s}`}>
                {s}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            {spacing === truth && <p className="qpc-feedback is-right"><b>Right.</b> {SIZE} ÷ {truth} = {period}: the period, read off the machine without walking the list.</p>}
            {spacing !== null && spacing !== truth && <p className="qpc-feedback is-wrong"><b>Not quite.</b> Look at the readings that came up: what is the gap between neighbours?</p>}
          </div>
        </fieldset>
      )}
    </div>
  )
}

/* ── 5. Try other bases ──────────────────────────────────── */
const REASON = {
  ok: 'factors found',
  'minus-one': 'halfway is 14, one short of 15: no luck',
  'odd-order': 'odd period: no luck',
  trivial: 'only 1 and 15: no luck',
}

export function BaseTable({ complete, must = [7, 14], need = 4 }) {
  const bases = coprimes(N)
  const [rows, setRows] = useState([])
  const ok = (rs) => rs.length >= need && must.every((m) => rs.some((r) => r.a === m))
  function attempt(a) {
    if (rows.some((r) => r.a === a)) return
    const r = multiplicativeOrder(a, N)
    const res = factorsFromOrder(N, a, r)
    const next = [...rows, { a, r, ...res }]
    setRows(next)
    if (ok(next) && !ok(rows)) complete()
  }
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">Goal: try <b>7</b>, <b>14</b> and at least two more. Tried {rows.length}.</p>
      <div className="qpc-picker" role="group" aria-label="The number to try">
        {bases.map((b) => (
          <button key={b} type="button" className="qpc-gate-btn" disabled={rows.some((r) => r.a === b)} onClick={() => attempt(b)} aria-label={`Try ${b}`}>
            {b}
          </button>
        ))}
      </div>
      {rows.length > 0 && (
        <table className="qpc-table" aria-label="Each number tried">
          <thead>
            <tr>
              <th scope="col">Number</th>
              <th scope="col">Period</th>
              <th scope="col">Halfway value</th>
              <th scope="col">Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.a} className={r.reason === 'ok' ? 'is-kept' : 'is-error'}>
                <td>{r.a}</td>
                <td>{r.r}</td>
                <td>{r.half ?? '·'}</td>
                <td>{r.reason === 'ok' ? `${r.factors.join(' × ')}` : REASON[r.reason] ?? r.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

/* ── 7. How big a machine ────────────────────────────────── */
const MACHINES = [
  { key: 'demo', label: 'Factored 15 by Shor, 2001', value: 7, note: 'with the answer partly built in' },
  { key: 'today', label: 'Largest chips today', value: 1000, note: 'roughly, and noisy' },
  { key: 'gidney-2025', label: 'RSA-2048, estimate of 2025', value: 1e6, note: 'under a million, under a week' },
  { key: 'gidney-2021', label: 'RSA-2048, estimate of 2021', value: 2e7, note: '20 million, about 8 hours' },
]

export function MachineLadder({ complete }) {
  return (
    <div className="qpc-stack">
      <Ladder
        items={MACHINES}
        min={1}
        unit=" qubits"
        label="Qubits needed, on a log scale"
        onReveal={(count) => {
          if (count === MACHINES.length) complete()
        }}
      />
    </div>
  )
}
