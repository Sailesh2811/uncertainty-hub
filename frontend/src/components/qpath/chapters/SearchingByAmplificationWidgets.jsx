import { useMemo, useState } from 'react'
import { bestRounds, diffusion, groverChance, groverRound, meanOf, patternsN, probsN, sampleN, signFlip, uniformN } from '../../../lib/qpathMany'
import BarsN from '../player/BarsN'
import Counts from '../player/Counts'
import { ProgramStripN } from '../player/GateLabN'
import Plot from '../player/Plot'

// The interactive figures of Q-Path chapter 15, one per step that needs one.
// The steps themselves (copy, order, tasks) are in SearchingByAmplification.jsx.
// Eight boxes are the eight patterns of three qubits; the box that knows the
// prize is lib/qpathMany.js::signFlip, the reflection about the average is
// diffusion, and the hit curve is groverChance. Counts are measured answers,
// so they take --signal through the Counts figure; everything else is ink.

const N = 3
const NAMES = patternsN(N)
const ROUNDS = [0, 1, 2, 3, 4, 5, 6]
const pct = (p) => `${Math.round(p * 1000) / 10} per cent`

function PatternPicker({ value, onChange, label, disabled = false }) {
  return (
    <div className="qpc-picker" role="group" aria-label={label}>
      {NAMES.map((p) => (
        <button key={p} type="button" className={`qpc-gate-btn${value === p ? ' is-on' : ''}`} aria-pressed={value === p} disabled={disabled} onClick={() => onChange(p)}>
          {p}
        </button>
      ))}
    </div>
  )
}

function PatternCountsN({ counts, label }) {
  return <Counts rows={NAMES.map((p) => ({ key: p, n: counts?.[p] ?? 0 }))} label={label} />
}

/* ── 1. Open the boxes one at a time ─────────────────────── */
export function OpenBoxes({ complete, prize = null }) {
  const [hidden] = useState(() => (prize !== null ? prize : Math.floor(Math.random() * NAMES.length)))
  const [opened, setOpened] = useState(() => new Set())
  const found = opened.has(hidden)
  function open(i) {
    if (found || opened.has(i)) return
    const next = new Set(opened).add(i)
    setOpened(next)
    if (i === hidden) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-boxes" role="group" aria-label="Eight closed boxes, one holds the prize">
        {NAMES.map((p, i) => {
          const isOpen = opened.has(i)
          const isPrize = isOpen && i === hidden
          return (
            <button
              key={p}
              type="button"
              className={`qpc-box${isOpen ? (isPrize ? ' is-prize' : ' is-open') : ''}`}
              aria-label={`Box ${p}, ${isPrize ? 'the prize' : isOpen ? 'empty' : 'closed'}`}
              disabled={found || isOpen}
              onClick={() => open(i)}
            >
              {isOpen ? (isPrize ? 'prize' : 'empty') : p}
            </button>
          )
        })}
      </div>
      <p className="qpc-readout" aria-live="polite">
        <span>Boxes opened: <b>{opened.size}</b></span>
        {found && <span>The prize was in box <b>{NAMES[hidden]}</b></span>}
      </p>
      <p className="qpc-caption">
        {found
          ? `Found after ${opened.size} ${opened.size === 1 ? 'open' : 'opens'}. With no clue, the average over many games is four and a half.`
          : 'There is no clue which box it is. Open them until you find it.'}
      </p>
    </div>
  )
}

/* ── 3. Mark the answer by its sign ──────────────────────── */
export function MarkBySign({ complete }) {
  const [marked, setMarked] = useState(null)
  const [asked, setAsked] = useState(false)
  const spread = uniformN(N)
  const state = asked && marked ? signFlip(spread, [marked]) : spread
  const p = probsN(state)
  function pick(m) {
    setMarked(m)
    setAsked(false)
  }
  function ask() {
    if (!marked || asked) return
    setAsked(true)
    complete()
  }
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">Goal: choose where the prize is, then <b>ask the box</b> once</p>
      <PatternPicker value={marked} onChange={pick} label="The box that holds the prize" />
      <BarsN state={state} marked={asked && marked ? [marked] : []} label={asked ? `The eight bars after asking the box about ${marked}` : 'The eight bars, all equal'} />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={ask} disabled={!marked || asked}>Ask the box</button>
      </div>
      <p className="qpc-caption" aria-live="polite">
        {asked
          ? `The box turned the bar for ${marked} negative and left the other seven alone. Every chance is still ${pct(p[0])}. A measurement now would be as blind as opening a box.`
          : 'Three qubits through H carry all eight patterns at once, with equal bars.'}
      </p>
    </div>
  )
}

/* ── 4. Reflect about the average ────────────────────────── */
export function ReflectStep({ complete, marked = '101' }) {
  const before = useMemo(() => signFlip(uniformN(N), [marked]), [marked])
  const [reflected, setReflected] = useState(false)
  const state = reflected ? diffusion(before) : before
  const index = parseInt(marked, 2)
  const chance = probsN(state)[index]
  const mean = meanOf(before)
  function reflect() {
    if (reflected) return
    setReflected(true)
    complete()
  }
  return (
    <div className="qpc-stack">
      <BarsN state={state} marked={[marked]} mean label={reflected ? 'The eight bars after the reflection' : 'The eight bars after asking the box, with their average'} />
      <p className="qpc-readout">
        <span>Average of the bars: <b>{mean.toFixed(2)}</b></span>
        <span>Chance of {marked}: <b>{pct(chance)}</b></span>
      </p>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={reflect} disabled={reflected}>Reflect about the average</button>
      </div>
      <p className="qpc-caption" aria-live="polite">
        {reflected
          ? `Every bar jumped to the other side of the average line, as far from it as it was before. Seven bars that sat a little above it now sit a little below. The marked bar sat far below it, so it now stands far above: ${pct(chance)}.`
          : `Seven bars at +${before[0].toFixed(2)} and one at ${before[index].toFixed(2)}: the average is pulled down to ${mean.toFixed(2)}, the line across the figure.`}
      </p>
    </div>
  )
}

/* ── 6. Repeat the round and watch the curve ─────────────── */
export function RepeatRounds({ complete, marked = '101', maxRounds = 6 }) {
  const [state, setState] = useState(() => uniformN(N))
  const [rounds, setRounds] = useState(0)
  const [askedThisRound, setAskedThisRound] = useState(false)
  const [gates, setGates] = useState([])
  const index = parseInt(marked, 2)
  const curve = useMemo(() => ROUNDS.map((k) => groverChance(N, marked, k)), [marked])
  const visited = useMemo(() => new Set(ROUNDS.filter((k) => k <= rounds)), [rounds])
  const chance = probsN(state)[index]
  const full = rounds >= maxRounds
  function ask() {
    if (askedThisRound || full) return
    setState(signFlip(state, [marked]))
    setAskedThisRound(true)
    setGates([...gates, { label: 'Ask the box' }])
  }
  function reflect() {
    if (!askedThisRound) return
    setState(diffusion(state))
    setAskedThisRound(false)
    const next = rounds + 1
    setRounds(next)
    setGates([...gates, { label: 'Reflect' }])
    if (rounds < 3 && next >= 3) complete()
  }
  function reset() {
    setState(uniformN(N))
    setRounds(0)
    setAskedThisRound(false)
    setGates([])
  }
  // The first peak, not the tallest point on the plot: the curve comes
  // back up after the first fall, and the reader is told about the first.
  const best = bestRounds(N)
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">Goal: keep going <b>past the peak</b> and watch what a round too many does</p>
      <BarsN state={state} marked={askedThisRound ? [marked] : []} mean label={`The eight bars after ${rounds} ${rounds === 1 ? 'round' : 'rounds'}${askedThisRound ? ', box asked' : ''}`} />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={ask} disabled={askedThisRound || full}>Ask the box</button>
        <button type="button" className="btn-primary" onClick={reflect} disabled={!askedThisRound}>Reflect</button>
        <button type="button" className="btn-secondary" onClick={reset} disabled={gates.length === 0}>Start again</button>
      </div>
      <ProgramStripN gates={gates} start="H on all three" label="The rounds so far" />
      <Plot
        xs={ROUNDS}
        ys={curve}
        here={rounds}
        visited={visited}
        yMin={0}
        yMax={1}
        xTicks={ROUNDS}
        xFormat={(v) => String(v)}
        yFormat={(v) => `${Math.round(v * 100)}%`}
        xLabel="rounds"
        yLabel="chance of the prize"
        label="The chance of the marked pattern against the number of rounds"
      />
      <p className="qpc-readout" aria-live="polite">
        <span>Rounds: <b>{rounds}</b></span>
        <span>Chance of {marked}: <b>{pct(chance)}</b></span>
      </p>
      <p className="qpc-caption">
        {rounds > best
          ? `Past the peak. The best was ${best} rounds at ${pct(curve[best])}; one more round reflected the tall bar back down. The number of rounds has to be chosen, and it is known in advance.`
          : rounds === best
            ? `The peak: ${pct(curve[best])} after ${best} rounds. Do one more and see.`
            : 'Each round: ask the box (a sign), then reflect (the swing). The curve is where the next rounds lead.'}
      </p>
    </div>
  )
}

/* ── 8. Measure a hundred copies at the peak ─────────────── */
export function MeasureShots({ complete, marked = '101', rounds = 2, shots = 100, random = Math.random }) {
  const state = useMemo(() => {
    let s = uniformN(N)
    for (let k = 0; k < rounds; k++) s = groverRound(s, [marked])
    return s
  }, [marked, rounds])
  const predicted = groverChance(N, marked, rounds)
  const [counts, setCounts] = useState(null)
  function run() {
    setCounts(sampleN(state, shots, random))
    if (!counts) complete()
  }
  const hits = counts?.[marked] ?? 0
  return (
    <div className="qpc-stack">
      <BarsN state={state} label={`The eight bars after ${rounds} rounds`} />
      <p className="qpc-goal">Predicted: about <b>{Math.round(predicted * shots)}</b> of {shots} land on {marked}</p>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={run}>Measure {shots} copies</button>
      </div>
      <PatternCountsN counts={counts} label={`${shots} answers after ${rounds} rounds`} />
      {counts && (
        <p className="qpc-caption">
          {hits} of {shots} on {marked}, against about {Math.round(predicted * shots)} predicted. One run finds the prize about {Math.round(predicted * 100)} times in a hundred; a classical opener needs four or five opens to do as well on average.
        </p>
      )}
    </div>
  )
}
