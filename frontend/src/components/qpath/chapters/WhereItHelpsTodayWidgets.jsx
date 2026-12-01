import { useId, useState } from 'react'
import {
  ASSETS,
  GUESS_SCORE,
  NOISE_STEPS,
  PILE_COSTS,
  SQUARE_ANSWERS,
  SQUARE_PATTERNS,
  basketNames,
  basketScore,
  basketStats,
  bestBasket,
  bestChange,
  gatesFor,
  greedyBasket,
  noisyScores,
  pileScores,
  randomPattern,
  scoreOf,
  shotsAtBest,
  signed,
  tune,
} from '../../../lib/qpathOptimise'
import Counts from '../player/Counts'
import LevelBars from '../player/LevelBars'

// The interactive figures of Optimisation and finance, chapter 5, one per
// step that needs one. The steps (copy, order, tasks) are in
// WhereItHelpsToday.jsx. The race and the noise tax run on the square of
// chapter 4 (lib/quantum/qaoa.js), the basket on four assets of
// lib/quantum/portfolio.js (a basket is a pattern string, asset 0 first,
// 1 for held), and the restart walk on the piles game of chapter 1
// (lib/quantum/adiabatic.js), all through lib/qpathOptimise.js. Counts of
// measured shots go through Counts; everything else is ink.

const four = (x) => signed(x, 4)
const pct = (x) => `${(x * 100).toFixed(1)}%`

/* ── 1. The race ─────────────────────────────────────────── */
export function Race({ complete, shots = 20, random = Math.random }) {
  const [listed, setListed] = useState(false)
  const [hits, setHits] = useState(null)
  const tries = tune().evals
  const calls = { list: SQUARE_PATTERNS.length, qaoa: tries + shots }
  const top = Math.max(calls.list, calls.qaoa)
  function list() {
    setListed(true)
    if (hits !== null) complete()
  }
  function run() {
    setHits(shotsAtBest(shots, random))
    if (listed) complete()
  }
  const row = (name, n, ran) => (
    <div className="qpc-race-row" key={name}>
      <span className="qpc-race-label">{name}</span>
      <span className="qpc-race-track"><span className="qpc-race-bar" style={{ width: `${ran ? (n / top) * 100 : 0}%` }} /></span>
      <span className="qpc-race-value">{ran ? n : '·'}</span>
    </div>
  )
  return (
    <div className="qpc-stack">
      <div className="qpc-twins">
        <div className="qpc-twin">
          <p className="qpc-twin-name">List all 16</p>
          <div className="qpc-actions">
            <button type="button" className="btn-secondary" onClick={list} disabled={listed}>List every colouring</button>
          </div>
          <p className="qpc-readout" aria-live="polite">
            {listed ? `${calls.list} colourings scored. Best score 0: ${SQUARE_ANSWERS.join(' and ')}, for certain.` : 'Not run yet.'}
          </p>
        </div>
        <div className="qpc-twin">
          <p className="qpc-twin-name">QAOA, one round</p>
          <div className="qpc-actions">
            <button type="button" className="btn-secondary" onClick={run} disabled={hits !== null}>Tune, then {shots} shots</button>
          </div>
          <Counts rows={[{ key: 'answer', n: hits ?? 0 }, { key: 'not an answer', n: hits === null ? 0 : shots - hits }]} label={`${shots} shots at the tuned turns`} />
        </div>
      </div>
      <div className="qpc-race" role="img" aria-label={`Times the score was asked for: listing ${listed ? calls.list : 'not run'}, QAOA ${hits !== null ? calls.qaoa : 'not run'}`}>
        {row('Listing', calls.list, listed)}
        {row('QAOA', calls.qaoa, hits !== null)}
      </div>
      <p className="qpc-caption">QAOA's count is {tries} tuning tries (each a batch of runs on the machine) plus {shots} shots.</p>
    </div>
  )
}

/* ── 3. The basket ───────────────────────────────────────── */
export function Basket({ complete }) {
  const [held, setHeld] = useState('0000')
  const s = basketStats(held)
  const best = bestBasket()
  function toggle(i) {
    const next = held.slice(0, i) + (held[i] === '1' ? '0' : '1') + held.slice(i + 1)
    setHeld(next)
    if (next === best) complete()
  }
  const names = basketNames(held)
  return (
    <div className="qpc-stack">
      <div className="qpc-picker" role="group" aria-label="The four assets: press to hold or drop">
        {ASSETS.map((a, i) => (
          <button key={a} type="button" className={`qpc-chip-btn${held[i] === '1' ? ' is-on' : ''}`} aria-pressed={held[i] === '1'} onClick={() => toggle(i)}>
            {a}
          </button>
        ))}
      </div>
      <p className="qpc-goal">Hold two assets, with the lowest score you can find</p>
      <p className="qpc-readout" aria-live="polite">
        Held: <b>{names.length ? names.join(' and ') : 'nothing'}</b>. Return {pct(s.ret)}, risk {pct(s.risk)}, score <b>{four(basketScore(held))}</b>.
      </p>
    </div>
  )
}

/* ── 4. Greedy against checking all ──────────────────────── */
export function GreedyVsAll({ complete }) {
  const [ran, setRan] = useState({ greedy: false, all: false })
  function run(kind) {
    const next = { ...ran, [kind]: true }
    setRan(next)
    if (next.greedy && next.all) complete()
  }
  const rows = [
    { kind: 'greedy', name: 'Greedy', pattern: greedyBasket() },
    { kind: 'all', name: 'Check all 16', pattern: bestBasket() },
  ]
  return (
    <div className="qpc-stack">
      <div className="qpc-actions">
        <button type="button" className="btn-secondary" onClick={() => run('greedy')} disabled={ran.greedy}>Greedy</button>
        <button type="button" className="btn-secondary" onClick={() => run('all')} disabled={ran.all}>Check all 16</button>
      </div>
      <table className="qpc-table">
        <thead>
          <tr><th scope="col">Method</th><th scope="col">Basket</th><th scope="col">Score</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.kind} className={ran[r.kind] && r.pattern === bestBasket() ? 'is-kept' : undefined}>
              <td>{r.name}</td>
              <td>{ran[r.kind] ? basketNames(r.pattern).join(' and ') : '·'}</td>
              <td>{ran[r.kind] ? four(basketScore(r.pattern)) : '·'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ── 5. The noise tax ────────────────────────────────────── */
export function NoiseTax({ complete, target = 0.02 }) {
  const id = useId()
  const [k, setK] = useState(0)
  const eps = NOISE_STEPS[k]
  const { one, two } = noisyScores(eps)
  function onChange(e) {
    const v = Number(e.target.value)
    setK(v)
    if (Math.abs(NOISE_STEPS[v] - target) < 1e-9) complete()
  }
  const items = [
    { key: 'one', label: 'One round', value: one },
    { key: 'two', label: 'Two rounds', value: two },
    { key: 'guess', label: 'Guessing', value: GUESS_SCORE, state: 'dim' },
  ]
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor={`${id}-e`}>Chance each two-qubit gate fails: <output>{(eps * 100).toFixed(0)} per cent</output></label>
        <input id={`${id}-e`} type="range" min={0} max={NOISE_STEPS.length - 1} step={1} value={k} onChange={onChange} />
      </div>
      <LevelBars items={items} max={GUESS_SCORE} format={(v) => v.toFixed(2)} label="Average score, lower is better" />
      <p className="qpc-caption">
        One round uses {gatesFor(1).cx} two-qubit gates, two rounds use {gatesFor(2).cx}. A failed run gives a random colouring.
      </p>
    </div>
  )
}

/* ── 7. Restart the walk ─────────────────────────────────── */
export function RestartWalk({ complete, start = '100', random = Math.random }) {
  const [pattern, setPattern] = useState(start)
  const [starts, setStarts] = useState(1)
  const best = bestChange(pattern)
  const score = scoreOf(pattern)
  const items = pileScores().map((it) => ({ ...it, state: it.value === 0 ? 'best' : it.key === pattern ? undefined : 'dim' }))
  function go(next) {
    setPattern(next)
    if (scoreOf(next) === 0) complete()
  }
  function restart() {
    setStarts((n) => n + 1)
    go(randomPattern(random))
  }
  return (
    <div className="qpc-stack">
      <LevelBars items={items} label="The eight scores of the piles game, the one you are at in full ink" max={Math.max(...PILE_COSTS)} />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={() => best && go(best)} disabled={best === null}>Best single change</button>
        <button type="button" className="btn-secondary" onClick={restart} disabled={score === 0}>Start somewhere new</button>
      </div>
      <p className="qpc-readout" aria-live="polite">
        At <b>{pattern}</b>, score <b>{score}</b>. Starts so far: {starts}.
        {best === null && score > 0 && ' Stuck: every single change scores higher.'}
        {score === 0 && ' The lowest score there is.'}
      </p>
    </div>
  )
}

