import { useMemo, useRef, useState } from 'react'
import { buildGraph, buildSurfaceCode, decode, isLogicalFailure, residualOf, syndromeOf } from '../../../lib/quantum/surfaceCode'
import Counts from '../player/Counts'
import QubitGrid from '../player/QubitGrid'

// The interactive figures of Q-Path error-correction chapter 3, one per step
// that needs one. The steps are in ASurfaceOfQubits.jsx. The grid, its
// straight checks, the decoder and the test for a logical error are all
// lib/quantum/surfaceCode.js (the rotated surface code with a minimum-weight
// matching decoder, bit flips only); the figure is player/QubitGrid.jsx,
// where a lit check is a measured answer and takes --signal.

function useCode(d) {
  return useMemo(() => {
    const code = buildSurfaceCode(d)
    return { code, graph: buildGraph(code) }
  }, [d])
}

/** Calls `complete` once, however often the predicate holds afterwards. */
function useOnce(complete) {
  const fired = useRef(false)
  return () => {
    if (fired.current) return
    fired.current = true
    complete?.()
  }
}

const toggled = (set, q) => {
  const s = new Set(set)
  if (s.has(q)) s.delete(q)
  else s.add(q)
  return s
}
const litNames = (lit) => lit.map((v, i) => (v ? i + 1 : 0)).filter(Boolean)
const listWords = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
function sayLit(lit) {
  const names = litNames(lit)
  if (names.length === 0) return 'No check is lit.'
  return names.length === 1 ? `Check ${names[0]} is lit.` : `Checks ${listWords(names)} are lit.`
}

/** Each qubit flips by itself with chance p. */
function rain(code, p, random) {
  const s = new Set()
  for (let q = 0; q < code.nData; q++) if (random() < p) s.add(q)
  return s
}

/** `count` hidden flips that light something and that the shortest explanation undoes. */
function hiddenFlips(code, graph, count, random) {
  for (let tries = 0; tries < 500; tries++) {
    const s = new Set()
    while (s.size < count) s.add(Math.floor(random() * code.nData))
    const syn = syndromeOf(code, s)
    if (!syn.some(Boolean)) continue
    if (isLogicalFailure(code, s, decode(code, graph, syn).correction)) continue
    return s
  }
  return new Set([Math.floor(code.nData / 2)])
}

/* ── 1, 2. Flip a qubit and watch the checks ─────────────── */
export function FlipAndLook({ complete, d = 3, goal, goalText }) {
  const once = useOnce(complete)
  const { code } = useCode(d)
  const [errors, setErrors] = useState(() => new Set())
  const lit = syndromeOf(code, errors)
  function tap(q) {
    const next = toggled(errors, q)
    setErrors(next)
    if (goal(next, syndromeOf(code, next))) once()
  }
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">Goal: {goalText}</p>
      <div className="qpc-center">
        <QubitGrid code={code} errors={errors} lit={lit} onTap={tap} label="The grid, tap a qubit to flip it" />
      </div>
      <div className="qpc-actions">
        <button type="button" className="btn-secondary" onClick={() => setErrors(new Set())} disabled={errors.size === 0}>Clear the flips</button>
      </div>
      <p className="qpc-caption">{sayLit(lit)}</p>
    </div>
  )
}

/* ── 4. Find the hidden flips ────────────────────────────── */
export function MatchGame({ complete, d = 3, rounds = [1, 2, 2], random = Math.random }) {
  const once = useOnce(complete)
  const { code, graph } = useCode(d)
  const [round, setRound] = useState(0)
  const [errors, setErrors] = useState(() => hiddenFlips(code, graph, rounds[0], random))
  const [marks, setMarks] = useState(() => new Set())
  const [won, setWon] = useState(0)
  const [state, setState] = useState('playing') // 'playing' | 'won' | 'wrong'
  const lit = syndromeOf(code, residualOf(errors, marks))
  function tap(q) {
    if (state === 'won') return
    const next = toggled(marks, q)
    setMarks(next)
    const out = !syndromeOf(code, residualOf(errors, next)).some(Boolean)
    if (!out) {
      setState('playing')
      return
    }
    if (isLogicalFailure(code, errors, next)) {
      setState('wrong')
      return
    }
    setState('won')
    const total = won + 1
    setWon(total)
    if (total >= rounds.length) once()
  }
  function nextRound() {
    const r = round + 1
    setRound(r)
    setErrors(hiddenFlips(code, graph, rounds[r], random))
    setMarks(new Set())
    setState('playing')
  }
  const hidden = [...errors].sort((a, b) => a - b)
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">
        Round {round + 1} of {rounds.length}: {rounds[round]} hidden {rounds[round] === 1 ? 'flip' : 'flips'}. Rounds won: <b>{won}</b>
      </p>
      <div className="qpc-center">
        <QubitGrid code={code} errors={state === 'won' ? errors : new Set()} marks={marks} lit={lit} onTap={tap} label="The grid, tap a qubit to mark it" />
      </div>
      <div className="qpc-actions">
        <button type="button" className="btn-secondary" onClick={() => { setMarks(new Set()); setState('playing') }} disabled={marks.size === 0 || state === 'won'}>Clear the marks</button>
        {state === 'won' && round < rounds.length - 1 && (
          <button type="button" className="btn-primary" onClick={nextRound}>Next round</button>
        )}
      </div>
      <div aria-live="polite">
        {state === 'playing' && <p className="qpc-caption">{sayLit(lit)} Mark the qubits you think flipped.</p>}
        {state === 'wrong' && (
          <p className="qpc-feedback is-wrong">
            <b>Lights out, but wrong.</b> Your marks and the hidden flips together run from the left side to the right: every
            check is dark and the stored qubit is flipped. Clear and try fewer marks.
          </p>
        )}
        {state === 'won' && (
          <p className="qpc-feedback is-right">
            <b>Fixed.</b> The hidden {hidden.length === 1 ? 'flip was on qubit' : 'flips were on qubits'} {listWords(hidden)}.
          </p>
        )}
      </div>
    </div>
  )
}

/* ── 5, 8. Let the decoder guess ─────────────────────────── */
export function DecoderDemo({ complete, d = 3, p = 0.12, need = 3, random = Math.random }) {
  const once = useOnce(complete)
  const { code, graph } = useCode(d)
  const [errors, setErrors] = useState(() => rain(code, p, random))
  const [result, setResult] = useState(null)
  const [tally, setTally] = useState({ fixed: 0, lost: 0 })
  const lit = syndromeOf(code, result ? residualOf(errors, result.correction) : errors)
  function newRound() {
    setErrors(rain(code, p, random))
    setResult(null)
  }
  function decodeNow() {
    if (result) return
    const res = decode(code, graph, syndromeOf(code, errors))
    const failure = isLogicalFailure(code, errors, res.correction)
    setResult({ correction: res.correction, matches: res.matches, failure })
    if (errors.size === 0) return
    const next = { fixed: tally.fixed + (failure ? 0 : 1), lost: tally.lost + (failure ? 1 : 0) }
    setTally(next)
    if (next.fixed + next.lost >= need) once()
  }
  const flips = [...errors].sort((a, b) => a - b)
  return (
    <div className="qpc-stack">
      <div className="qpc-center">
        <QubitGrid code={code} errors={errors} marks={result?.correction ?? new Set()} lit={lit} chains={result?.matches ?? []} label={`The ${d} by ${d} grid`} />
      </div>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={decodeNow} disabled={!!result}>Decode</button>
        <button type="button" className="btn-secondary" onClick={newRound}>New round</button>
      </div>
      <p className="qpc-caption" aria-live="polite">
        {!result
          ? flips.length === 0
            ? 'No qubit flipped this round. Press New round.'
            : `${flips.length} ${flips.length === 1 ? 'qubit' : 'qubits'} flipped. ${sayLit(lit)}`
          : flips.length === 0
            ? 'Nothing to fix. Press New round.'
            : result.failure
              ? 'Every check is dark, but the flips and the fix together run from side to side: a logical error.'
              : 'Every check is dark and nothing runs from side to side: fixed.'}
      </p>
      <Counts rows={[{ key: 'fixed', n: tally.fixed }, { key: 'lost', n: tally.lost }]} label="Decoded rounds" />
    </div>
  )
}

/* ── 6. Fool the decoder ─────────────────────────────────── */
export function FoolIt({ complete, d = 3 }) {
  const once = useOnce(complete)
  const { code, graph } = useCode(d)
  const [errors, setErrors] = useState(() => new Set())
  const [result, setResult] = useState(null)
  const lit = syndromeOf(code, result ? residualOf(errors, result.correction) : errors)
  function tap(q) {
    setErrors(toggled(errors, q))
    setResult(null)
  }
  function decodeNow() {
    const res = decode(code, graph, syndromeOf(code, errors))
    const failure = isLogicalFailure(code, errors, res.correction)
    setResult({ correction: res.correction, matches: res.matches, failure })
    if (failure) once()
  }
  const chosen = result ? [...result.correction].sort((a, b) => a - b) : []
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">Goal: flips that the decoder <b>undoes the wrong way</b></p>
      <div className="qpc-center">
        <QubitGrid code={code} errors={errors} marks={result?.correction ?? new Set()} lit={lit} chains={result?.matches ?? []} onTap={tap} label="The grid, tap a qubit to flip it" />
      </div>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={decodeNow} disabled={errors.size === 0 || !!result}>Decode</button>
        <button type="button" className="btn-secondary" onClick={() => { setErrors(new Set()); setResult(null) }} disabled={errors.size === 0}>Clear the flips</button>
      </div>
      <p className="qpc-caption" aria-live="polite">
        {!result
          ? sayLit(lit)
          : `The decoder chose ${chosen.length ? `qubit${chosen.length === 1 ? '' : 's'} ${listWords(chosen)}` : 'nothing'}. ${result.failure ? 'Every check is dark, and the flips and the fix together run from side to side: a logical error.' : 'Every check is dark and nothing runs from side to side: fixed. Try flips it explains another way.'}`}
      </p>
    </div>
  )
}
