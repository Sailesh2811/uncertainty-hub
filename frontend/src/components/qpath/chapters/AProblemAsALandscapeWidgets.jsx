import { useId, useState } from 'react'
import {
  DECISIONS,
  PILE_COSTS,
  TERRAIN,
  bestChange,
  neighboursOf,
  patternCount,
  pileScores,
  pileSum,
  scoreOf,
  timeToList,
} from '../../../lib/qpathOptimise'
import LevelBars from '../player/LevelBars'

// The interactive figures of Optimisation and finance, chapter 1, one per
// step that needs one. The steps (copy, order, tasks) are in
// AProblemAsALandscape.jsx. The running problem of the track is the piles
// game: 5, 2, 3, 4 into two piles of equal sum, the 5 nailed to pile A, so
// three yes-or-no decisions, and the score is (A minus B) squared, read
// from lib/quantum/adiabatic.js::partitionCosts through the pattern-order
// bridge in lib/qpathOptimise.js. Every score a figure prints comes from
// that table.

/* ── 1. The piles game ───────────────────────────────────── */
export function PilesGame({ complete, start = '000' }) {
  const [pattern, setPattern] = useState(start)
  const score = scoreOf(pattern)
  const a = pileSum(pattern, 'A')
  const b = pileSum(pattern, 'B')
  function move(i) {
    const next = pattern.slice(0, i) + (pattern[i] === '0' ? '1' : '0') + pattern.slice(i + 1)
    setPattern(next)
    if (scoreOf(next) === 0) complete()
  }
  const chip = (i, side) => (
    <button key={DECISIONS[i]} type="button" className="qpc-chip-btn" onClick={() => move(i)} aria-label={`${DECISIONS[i]} in pile ${side}. Press to move it to the other pile.`}>
      {DECISIONS[i]}
    </button>
  )
  return (
    <div className="qpc-stack">
      <div className="qpc-piles" role="group" aria-label={`Pile A holds ${a}, pile B holds ${b}, score ${score}`}>
        <div className="qpc-pile">
          <p className="qpc-pile-name">Pile A: {a}</p>
          <span className="qpc-chip-btn is-fixed" aria-label="5, fixed in pile A">5</span>
          {DECISIONS.map((_, i) => (pattern[i] === '0' ? chip(i, 'A') : null))}
        </div>
        <div className="qpc-pile">
          <p className="qpc-pile-name">Pile B: {b}</p>
          {DECISIONS.map((_, i) => (pattern[i] === '1' ? chip(i, 'B') : null))}
        </div>
      </div>
      <p className="qpc-readout" aria-live="polite">
        Score (A minus B) squared: <b>{score}</b>{score === 0 ? '. The two piles are equal.' : '.'}
      </p>
    </div>
  )
}

/* ── 3. A one-dimensional terrain ────────────────────────── */
const T_W = 400
const T_H = 150
const T_PAD = 20
const tx = (i) => T_PAD + (i * (T_W - 2 * T_PAD)) / (TERRAIN.length - 1)
const ty = (h) => T_H - 24 - (h / Math.max(...TERRAIN)) * (T_H - 44)

export function Terrain({ ball, heights = TERRAIN, label = 'The terrain' }) {
  const bottom = heights.indexOf(Math.min(...heights))
  const ground = heights.map((h, i) => `${i ? 'L' : 'M'} ${tx(i)} ${ty(h)}`).join(' ')
  return (
    <div className="qpc-terrain" role="img" aria-label={`${label}: the ball at position ${ball}, height ${heights[ball]}; the bottom is position ${bottom} at height ${heights[bottom]}`}>
      <svg viewBox={`0 0 ${T_W} ${T_H}`}>
        <path className="fill" d={`${ground} L ${tx(heights.length - 1)} ${T_H - 20} L ${tx(0)} ${T_H - 20} Z`} />
        <path className="ground" d={ground} />
        <circle className="bottom" cx={tx(bottom)} cy={ty(heights[bottom])} r="4" />
        <circle className="ball" cx={tx(ball)} cy={ty(heights[ball]) - 9} r="8" />
        {heights.map((h, i) => (
          <text key={i} x={tx(i)} y={T_H - 6} textAnchor="middle">{i}</text>
        ))}
      </svg>
    </div>
  )
}

export function TerrainWalk({ complete, start = 1 }) {
  const [ball, setBall] = useState(start)
  const lower = (i) => i >= 0 && i < TERRAIN.length && TERRAIN[i] < TERRAIN[ball]
  const canLeft = lower(ball - 1)
  const canRight = lower(ball + 1)
  const stuck = !canLeft && !canRight
  const atBottom = TERRAIN[ball] === Math.min(...TERRAIN)
  function step(to) {
    setBall(to)
    if (!lower(to - 1) && !lower(to + 1)) complete()
  }
  return (
    <div className="qpc-stack">
      <Terrain ball={ball} />
      <p className="qpc-goal">Rule: a step is allowed only if the ground there is <b>lower</b></p>
      <div className="qpc-actions">
        <button type="button" className="btn-secondary" onClick={() => step(ball - 1)} disabled={!canLeft}>Step left</button>
        <button type="button" className="btn-secondary" onClick={() => step(ball + 1)} disabled={!canRight}>Step right</button>
        <button type="button" className="btn-quiet" onClick={() => setBall(start)} disabled={ball === start}>Start again</button>
      </div>
      <p className="qpc-readout" aria-live="polite">
        Position <b>{ball}</b>, height <b>{TERRAIN[ball]}</b>.
        {stuck && !atBottom && ' Stuck: both neighbours are higher, and the rule allows no step.'}
        {stuck && atBottom && ' The bottom.'}
      </p>
    </div>
  )
}

/* ── 5. The same walk over patterns ──────────────────────── */
export function PatternWalk({ complete, start = '100' }) {
  const [pattern, setPattern] = useState(start)
  const score = scoreOf(pattern)
  const best = bestChange(pattern)
  const stuck = best === null
  const items = pileScores().map((it) => ({ ...it, state: it.value === 0 ? 'best' : it.key === pattern ? undefined : 'dim' }))
  function go(next) {
    setPattern(next)
    if (bestChange(next) === null) complete()
  }
  return (
    <div className="qpc-stack">
      <LevelBars items={items} label="The eight scores, the one you are at in full ink" max={PILE_COSTS.reduce((m, c) => Math.max(m, c), 0)} />
      <p className="qpc-goal">Rule: a change is allowed only if the score it reaches is <b>lower</b></p>
      <div className="qpc-actions">
        {DECISIONS.map((a, i) => {
          const next = neighboursOf(pattern)[i]
          return (
            <button key={a} type="button" className="btn-secondary" onClick={() => go(next)} disabled={scoreOf(next) >= score} aria-label={`Move the ${a}: pattern ${next}, score ${scoreOf(next)}`}>
              Move the {a}
            </button>
          )
        })}
        <button type="button" className="btn-primary" onClick={() => best && go(best)} disabled={stuck}>Best single change</button>
        <button type="button" className="btn-quiet" onClick={() => setPattern(start)} disabled={pattern === start}>Start again</button>
      </div>
      <p className="qpc-readout" aria-live="polite">
        At <b>{pattern}</b>, score <b>{score}</b>.
        {stuck && score > 0 && ` Stuck: every single change scores higher (${neighboursOf(pattern).map((q) => `${q} is ${scoreOf(q)}`).join(', ')}).`}
        {stuck && score === 0 && ' The lowest score there is.'}
      </p>
    </div>
  )
}

/* ── 7. Doubling ─────────────────────────────────────────── */
export function Doubling({ complete, start = 3, target = 40, min = 3, max = 60 }) {
  const id = useId()
  const [n, setN] = useState(start)
  function onChange(e) {
    const v = Number(e.target.value)
    setN(v)
    if (v >= target) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor={`${id}-n`}>Decisions: <output>{n}</output></label>
        <input id={`${id}-n`} type="range" min={min} max={max} step={1} value={n} onChange={onChange} />
      </div>
      <p className="qpc-readout" aria-live="polite">
        Patterns to list: <b>{patternCount(n)}</b>. Checking a billion a second: <b>{timeToList(n)}</b>.
      </p>
      <p className="qpc-caption">Each extra decision doubles the list. Listing is fine at 20 and hopeless at 60.</p>
    </div>
  )
}
