import { useMemo, useState } from 'react'
import { basisN, bestRounds, diffusion, groverChance, measureAllN, patternsN, probsN, productN, sampleN, signFlip, uniformN } from '../../../lib/qpathMany'
import BarsN from '../player/BarsN'
import Counts from '../player/Counts'
import Plot from '../player/Plot'

// The interactive figures of Q-Path chapter 17, one per step that needs one.
// The steps themselves (copy, order, tasks) are in WhatItIsBadAt.jsx. The
// state is lib/qpathMany.js (productN, measureAllN, sampleN); the search is
// signFlip, diffusion and groverChance, and its length bestRounds. Measured
// answers go through Counts (--signal); everything else is ink. No number
// here is typed in.

const N = 3
const NAMES = patternsN(N)
const pct = (p) => `${Math.round(p * 1000) / 10} per cent`

/* ── 1. Ten looks at eight bars ──────────────────────────── */
export function TenLooks({ complete, angles = [25, 50, 70], looks = 10, random = Math.random }) {
  const state = useMemo(() => productN(angles), [angles])
  const [seen, setSeen] = useState([])
  function look() {
    if (seen.length >= looks) return
    const next = [...seen, measureAllN(state, random).pattern]
    setSeen(next)
    if (next.length === looks) complete()
  }
  const counts = Object.fromEntries(NAMES.map((p) => [p, seen.filter((s) => s === p).length]))
  return (
    <div className="qpc-stack">
      <BarsN state={state} label="The eight bars the qubits hold, drawn here because this is a simulation" />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={look} disabled={seen.length >= looks}>Measure a fresh copy</button>
      </div>
      <div className="qpc-strip" role="img" aria-label={`Answers so far: ${seen.join(', ') || 'none'}`}>
        {seen.map((p, i) => (
          <span key={i} className="qpc-strip-cell">{p}</span>
        ))}
      </div>
      <Counts rows={NAMES.map((p) => ({ key: p, n: counts[p] }))} label={`${seen.length} answers`} />
      <p className="qpc-readout" aria-live="polite">
        <span>Measurements: <b>{seen.length}</b> of {looks}</span>
        <span>Bits per answer: <b>{N}</b></span>
      </p>
      {seen.length >= looks && (
        <p className="qpc-caption">
          Ten answers, three bits each. The heights and signs of the bars never came out: only patterns did, and
          ten patterns give at best a rough guess at eight chances, and nothing about the signs.
        </p>
      )}
    </div>
  )
}

/* ── 3. No peeking ───────────────────────────────────────── */

/** The search with a measurement right after the first ask of the box: the
    chance of the prize at the end, averaged over what the peek could show. */
function peekedChance(marked, rounds) {
  const index = parseInt(marked, 2)
  const asked = signFlip(uniformN(N), [marked])
  return probsN(asked).reduce((total, p, i) => {
    let s = diffusion(basisN(N, NAMES[i]))
    for (let k = 1; k < rounds; k++) s = diffusion(signFlip(s, [marked]))
    return total + p * probsN(s)[index]
  }, 0)
}

/** One shot of the peeked search: peek (collapse), then finish the rounds. */
function peekedShot(marked, rounds, random) {
  const { pattern } = measureAllN(signFlip(uniformN(N), [marked]), random)
  let s = diffusion(basisN(N, pattern))
  for (let k = 1; k < rounds; k++) s = diffusion(signFlip(s, [marked]))
  return measureAllN(s, random).pattern
}

export function NoPeeking({ complete, marked = '101', rounds = 2, shots = 100, random = Math.random }) {
  const clean = groverChance(N, marked, rounds)
  const peeked = useMemo(() => peekedChance(marked, rounds), [marked, rounds])
  const cleanState = useMemo(() => {
    let s = uniformN(N)
    for (let k = 0; k < rounds; k++) s = diffusion(signFlip(s, [marked]))
    return s
  }, [marked, rounds])
  const [hits, setHits] = useState({ clean: null, peeked: null })
  function run(which) {
    let n = 0
    if (which === 'clean') n = sampleN(cleanState, shots, random)[marked]
    else for (let i = 0; i < shots; i++) if (peekedShot(marked, rounds, random) === marked) n++
    const next = { ...hits, [which]: n }
    setHits(next)
    if ((hits.clean === null || hits.peeked === null) && next.clean !== null && next.peeked !== null) complete()
  }
  const side = (which, name, chance) => (
    <div className="qpc-twin">
      <p className="qpc-twin-name">{name}</p>
      <p className="qpc-readout"><span>Chance of {marked}: <b>{pct(chance)}</b></span></p>
      <button type="button" className="btn-primary" onClick={() => run(which)}>
        Run {shots} {which === 'clean' ? 'without peeking' : 'with a peek'}
      </button>
      <Counts
        rows={hits[which] === null ? [] : [{ key: 'prize', n: hits[which] }, { key: 'other', n: shots - hits[which] }]}
        label={`${name}, ${shots} runs`}
      />
    </div>
  )
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">Goal: run the search both ways, {rounds} rounds each</p>
      <div className="qpc-twins">
        {side('clean', 'Ask, reflect, ask, reflect', clean)}
        {side('peeked', 'Ask, peek, reflect, ask, reflect', peeked)}
      </div>
      {hits.clean !== null && hits.peeked !== null && (
        <p className="qpc-caption" aria-live="polite">
          {hits.clean} prizes without the peek, {hits.peeked} with it. One look after the box turned the bars into a
          single pattern, and the rounds after it had nothing left to swing: {pct(peeked)}, the same as opening one box
          blind.
        </p>
      )}
    </div>
  )
}

/* ── 5. Loading the data ─────────────────────────────────── */
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹'
/** 1, 10³, 10⁶ and so on, for the log-scale axis. */
const powerOfTen = (v) => {
  const k = Math.round(Math.log10(v))
  return k === 0 ? '1' : `10${String(k).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`
}

const SIZES = Array.from({ length: 28 }, (_, i) => i + 3)

export function LoadingCost({ complete, start = 10 }) {
  const [n, setN] = useState(start)
  const [seen, setSeen] = useState(() => new Set([start]))
  const load = useMemo(() => SIZES.map((k) => 2 ** k), [])
  const search = useMemo(() => SIZES.map((k) => bestRounds(k)), [])
  const ends = [SIZES[0], SIZES[SIZES.length - 1]]
  function onChange(e) {
    const v = Number(e.target.value)
    setN(v)
    const next = new Set(seen).add(v)
    setSeen(next)
    const has = (s) => ends.every((x) => s.has(x))
    if (!has(seen) && has(next)) complete()
  }
  const points = 2 ** n
  const rounds = bestRounds(n)
  const fmt = (v) => Math.round(v).toLocaleString('en-GB')
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor="qpc-bad-load">Data points (a power of 2)</label>
        <input id="qpc-bad-load" type="range" min={SIZES[0]} max={ends[1]} step={1} value={n} onChange={onChange} />
        <output htmlFor="qpc-bad-load">{fmt(points)} points on {n} qubits</output>
      </div>
      <Plot
        xs={SIZES}
        series={[{ ys: load, name: 'loading' }, { ys: search, name: 'search', dashed: true }]}
        here={n}
        visited={seen}
        logY
        xLabel="qubits"
        yLabel="steps (log scale)"
        yMin={1}
        yMax={1e12}
        xTicks={[SIZES[0], 10, 20, ends[1]]}
        xFormat={(v) => String(v)}
        yFormat={powerOfTen}
        label="Steps to load the data, solid, and search rounds, dashed"
      />
      <p className="qpc-readout" aria-live="polite">
        <span>Steps to load: at least <b>{fmt(points)}</b></span>
        <span>Search rounds: <b>{fmt(rounds)}</b></span>
      </p>
      <p className="qpc-caption">
        {ends.every((x) => seen.has(x))
          ? 'At every size, loading the list costs far more than the search saves. If the data has to be written in first, the square root is gone before the search begins.'
          : `Each point must be written into the machine at least once. Slide to both ends, ${ends[0]} and ${ends[1]} qubits.`}
      </p>
    </div>
  )
}
