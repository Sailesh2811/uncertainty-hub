import { useId, useState } from 'react'
import { applyGateN, zerosN, patternsN } from '../../../lib/qpathMany'
import {
  N_PILES,
  PILE_ANSWER,
  RUN_TIMES,
  blendChances,
  easyScore,
  narrowest,
  pilesSpectrum,
  runChances,
  scheduleShares,
  signed,
} from '../../../lib/qpathOptimise'
import BarsN from '../player/BarsN'
import LevelBars from '../player/LevelBars'
import Plot from '../player/Plot'

// The interactive figures of Optimisation and finance, chapter 3, one per
// step that needs one. The steps (copy, order, tasks) are in
// RollingDownhillSlowly.jsx. The blend is lib/quantum/adiabatic.js on the
// piles game: H(s) = (1 − s) times the easy score (minus X on each qubit)
// plus s times the piles score scaled by a tenth, as lib/qpathOptimise.js
// builds it (PILES). Every chance is laid out in Q-Path order through the
// pattern string, so the bar under 011 is the answer. Chances and energies
// are computed values, so they are drawn in ink.

const ANSWER_INDEX = parseInt(PILE_ANSWER, 2)
const pct = (p) => `${Math.round(p * 100)} per cent`
const chanceItems = (chances) =>
  patternsN(N_PILES).map((p, i) => ({ key: p, value: chances[i], state: p === PILE_ANSWER ? 'best' : undefined }))

/* ── 1. The easy score's lowest state ────────────────────── */
export function EasyStart({ complete }) {
  const [state, setState] = useState(() => zerosN(N_PILES))
  const score = easyScore(state)
  function h(q) {
    const next = applyGateN(state, { kind: 'H', on: q })
    setState(next)
    if (easyScore(next) <= -N_PILES + 1e-9) complete()
  }
  return (
    <div className="qpc-stack">
      <BarsN state={state} label="The three qubits" />
      <div className="qpc-actions">
        {[0, 1, 2].map((q) => (
          <button key={q} type="button" className="btn-secondary" onClick={() => h(q)}>H on qubit {q + 1}</button>
        ))}
        <button type="button" className="btn-quiet" onClick={() => setState(zerosN(N_PILES))}>Start again</button>
      </div>
      <p className="qpc-goal">Goal: the easy score at its lowest, {signed(-N_PILES, 0)}</p>
      <p className="qpc-readout" aria-live="polite">
        Easy score: <b>{signed(Math.round(score) + 0, 0)}</b>.
      </p>
    </div>
  )
}

/* ── 2. The blend dial ───────────────────────────────────── */
export function BlendDial({ complete }) {
  const id = useId()
  const [k, setK] = useState(0)
  const s = k / 20
  const chances = blendChances(k)
  function onChange(e) {
    const v = Number(e.target.value)
    setK(v)
    if (v === 20) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor={`${id}-s`}>Blend s: <output>{s.toFixed(2)}</output></label>
        <input id={`${id}-s`} type="range" min={0} max={20} step={1} value={k} onChange={onChange} />
      </div>
      <LevelBars items={chanceItems(chances)} max={1} format={(v) => `${Math.round(v * 100)}`} unit="%" label={`The lowest state of the blend at s ${s.toFixed(2)}, chance of each pattern`} />
      <p className="qpc-readout" aria-live="polite">
        Score: <b>{(1 - s).toFixed(2)}</b> of the easy score plus <b>{s.toFixed(2)}</b> of the piles score. Chance of 011 in its lowest state: <b>{pct(chances[ANSWER_INDEX])}</b>.
      </p>
    </div>
  )
}

/* ── 4. The narrow point ─────────────────────────────────── */
export function GapPlot({ complete }) {
  const id = useId()
  const sp = pilesSpectrum(101)
  const [k, setK] = useState(20)
  const s = sp.s[k]
  const target = narrowest().s
  function onChange(e) {
    const v = Number(e.target.value)
    setK(v)
    if (Math.abs(sp.s[v] - target) <= 0.05) complete()
  }
  const lowest = sp.levels.map((l) => l[0])
  const next = sp.levels.map((l) => l[1])
  return (
    <div className="qpc-stack">
      <Plot
        xs={sp.s}
        series={[{ ys: lowest }, { ys: next, dashed: true }]}
        here={s}
        xLabel="s"
        yLabel="energy"
        label="The two lowest levels of the blend"
      />
      <div className="qpc-range">
        <label htmlFor={`${id}-s`}>Blend s: <output>{s.toFixed(2)}</output></label>
        <input id={`${id}-s`} type="range" min={0} max={100} step={1} value={k} onChange={onChange} />
      </div>
      <p className="qpc-readout" aria-live="polite">
        At s {s.toFixed(2)}: lowest level {signed(lowest[k])}, next level {signed(next[k])}, gap <b>{sp.gap[k].toFixed(2)}</b>.
      </p>
      <p className="qpc-caption">Solid: the lowest level. Dashed: the next one up. The gap is the distance between them.</p>
    </div>
  )
}

/* ── 5. Run it at different speeds ───────────────────────── */
export function RunAtSpeed({ complete, target = 0.9 }) {
  const [T, setT] = useState(null)
  const chances = T === null ? null : runChances(T)
  function pick(t) {
    setT(t)
    if (runChances(t)[ANSWER_INDEX] >= target) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-picker" role="group" aria-label="The run time">
        {RUN_TIMES.map((t) => (
          <button key={t} type="button" className={`qpc-gate-btn${T === t ? ' is-on' : ''}`} aria-pressed={T === t} onClick={() => pick(t)}>
            T = {t}
          </button>
        ))}
      </div>
      {chances && (
        <LevelBars items={chanceItems(chances)} max={1} format={(v) => `${Math.round(v * 100)}`} unit="%" label={`Chances after a run of time ${T}`} />
      )}
      <p className="qpc-goal">Goal: 011 with a chance of {Math.round(target * 100)} per cent or more</p>
      <p className="qpc-readout" aria-live="polite">
        {chances ? <>Run time {T}: chance of 011 <b>{pct(chances[ANSWER_INDEX])}</b>.</> : 'Pick a run time.'}
      </p>
    </div>
  )
}

/* ── 7. Steady against slow at the narrow point ──────────── */
export function TwoSchedules({ complete, T = 16 }) {
  const [ran, setRan] = useState({ linear: false, adapted: false })
  const sp = pilesSpectrum(101)
  const shares = { linear: scheduleShares('linear'), adapted: scheduleShares('adapted') }
  function run(kind) {
    const next = { ...ran, [kind]: true }
    setRan(next)
    if (next.linear && next.adapted) complete()
  }
  const row = (kind, name) => {
    const p = runChances(T, kind)[ANSWER_INDEX]
    return (
      <div className="qpc-race-row" key={kind}>
        <span className="qpc-race-label">{name}</span>
        <span className="qpc-race-track"><span className="qpc-race-bar" style={{ width: `${ran[kind] ? p * 100 : 0}%` }} /></span>
        <span className="qpc-race-value">{ran[kind] ? pct(p).replace(' per cent', '%') : '·'}</span>
      </div>
    )
  }
  return (
    <div className="qpc-stack">
      <Plot
        xs={sp.s}
        series={[{ ys: shares.linear }, { ys: shares.adapted, dashed: true }]}
        yMin={0}
        yMax={1}
        xLabel="s"
        yLabel="share of time used"
        marks={[{ x: Math.round(narrowest().s * 100) / 100, label: 'narrowest' }]}
        label="Two schedules: steady (solid) and slow at the narrow point (dashed)"
      />
      <div className="qpc-actions">
        <button type="button" className="btn-secondary" onClick={() => run('linear')} disabled={ran.linear}>Run steady</button>
        <button type="button" className="btn-secondary" onClick={() => run('adapted')} disabled={ran.adapted}>Run slow at the narrow point</button>
      </div>
      <div className="qpc-race" role="img" aria-label={`Chance of 011 after a run of time ${T}: steady ${ran.linear ? pct(runChances(T, 'linear')[ANSWER_INDEX]) : 'not run'}, slow at the narrow point ${ran.adapted ? pct(runChances(T, 'adapted')[ANSWER_INDEX]) : 'not run'}`}>
        {row('linear', 'Steady')}
        {row('adapted', 'Slow at narrow')}
      </div>
      <p className="qpc-caption">Both runs take the same total time, {T}. Only the speed along the way differs.</p>
    </div>
  )
}
